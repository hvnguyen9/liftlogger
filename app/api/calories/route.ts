import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreatePreferences } from "@/lib/preferences";
import { todayInTz } from "@/lib/dates";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const url = new URL(req.url);
  const date = url.searchParams.get("date");
  const where: { userId: string; date?: string } = { userId: session.user.id };
  if (date && DATE_RE.test(date)) where.date = date;
  const entries = await prisma.calorieEntry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ entries });
}

const PostSchema = z.object({
  calories: z.number().int().positive().max(20000),
  label: z.string().trim().max(40).nullable().optional(),
  date: z.string().regex(DATE_RE).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const prefs = await getOrCreatePreferences(session.user.id);
  const date = parsed.data.date ?? todayInTz(prefs.timezone);

  const entry = await prisma.calorieEntry.create({
    data: {
      userId: session.user.id,
      date,
      calories: parsed.data.calories,
      label: parsed.data.label ?? null,
    },
  });
  return NextResponse.json({ entry });
}
