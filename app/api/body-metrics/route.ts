import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreatePreferences } from "@/lib/preferences";
import { inputToCanonicalLb } from "@/lib/units";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const url = new URL(req.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "365", 10) || 365, 1000);
  const metrics = await prisma.bodyMetric.findMany({
    where: { userId: session.user.id },
    orderBy: { recordedAt: "desc" },
    take: limit,
  });
  return NextResponse.json({ metrics });
}

const PostSchema = z.object({
  weight: z.number().positive(),
  recordedAt: z.string().datetime().optional(),
  notes: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const prefs = await getOrCreatePreferences(session.user.id);
  const weightLb = inputToCanonicalLb(parsed.data.weight, prefs.weightUnit);

  const metric = await prisma.bodyMetric.create({
    data: {
      userId: session.user.id,
      weightLb,
      recordedAt: parsed.data.recordedAt ? new Date(parsed.data.recordedAt) : new Date(),
      notes: parsed.data.notes ?? null,
    },
  });
  return NextResponse.json({ metric });
}
