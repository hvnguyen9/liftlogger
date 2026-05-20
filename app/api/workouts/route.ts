import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const workouts = await prisma.workoutSession.findMany({
    where: { userId: session.user.id },
    orderBy: { startedAt: "desc" },
    take: 50,
    include: {
      sets: {
        select: { id: true, weight: true, reps: true, exerciseId: true, isWarmup: true },
      },
    },
  });

  return NextResponse.json({ workouts });
}

const CreateSchema = z.object({ name: z.string().optional() });

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const workout = await prisma.workoutSession.create({
    data: {
      userId: session.user.id,
      name: parsed.data.name?.trim() || null,
    },
  });

  return NextResponse.json({ workout });
}
