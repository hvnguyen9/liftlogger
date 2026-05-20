import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const templates = await prisma.workoutTemplate.findMany({
    where: { OR: [{ ownerId: null }, { ownerId: session.user.id }] },
    orderBy: [{ ownerId: "asc" }, { name: "asc" }],
    include: {
      items: {
        orderBy: { order: "asc" },
        include: { exercise: true },
      },
    },
  });
  return NextResponse.json({ templates });
}

const PostSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullable().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const template = await prisma.workoutTemplate.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      ownerId: session.user.id,
    },
  });
  return NextResponse.json({ template });
}
