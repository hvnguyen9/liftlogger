import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const SetSchema = z.object({
  exerciseId: z.string(),
  weight: z.number().nonnegative(),
  reps: z.number().int().min(0),
  rpe: z.number().min(0).max(10).optional().nullable(),
  isWarmup: z.boolean().optional().default(false),
  notes: z.string().optional().nullable(),
});

export async function POST(req: NextRequest, ctx: RouteContext<"/api/workouts/[id]/sets">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id: sessionId } = await ctx.params;

  const workout = await prisma.workoutSession.findUnique({ where: { id: sessionId } });
  if (!workout || workout.userId !== session.user.id) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = SetSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", issues: parsed.error.flatten() }, { status: 400 });

  // setNumber = (count of existing sets for this exercise in this session) + 1
  const existing = await prisma.setEntry.count({
    where: { sessionId, exerciseId: parsed.data.exerciseId },
  });

  const set = await prisma.setEntry.create({
    data: {
      sessionId,
      exerciseId: parsed.data.exerciseId,
      setNumber: existing + 1,
      weight: parsed.data.weight,
      reps: parsed.data.reps,
      rpe: parsed.data.rpe ?? null,
      isWarmup: parsed.data.isWarmup ?? false,
      notes: parsed.data.notes ?? null,
    },
    include: { exercise: true },
  });

  return NextResponse.json({ set });
}
