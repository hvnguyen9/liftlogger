import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WorkoutSessionClient, type LastPerformance } from "./session-client";

const SLIM_EXERCISE_SELECT = {
  id: true,
  slug: true,
  name: true,
  muscleGroup: true,
  equipment: true,
} as const;

export default async function WorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;

  const [workout, exercises] = await Promise.all([
    prisma.workoutSession.findUnique({
      where: { id },
      include: {
        sets: {
          orderBy: [{ createdAt: "asc" }, { setNumber: "asc" }],
          include: { exercise: { select: SLIM_EXERCISE_SELECT } },
        },
      },
    }),
    prisma.exercise.findMany({
      where: { OR: [{ ownerId: null }, { ownerId: userId }] },
      orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
      select: SLIM_EXERCISE_SELECT,
    }),
  ]);
  if (!workout || workout.userId !== userId) notFound();

  // For each exercise in this session, find the most recent working set from a
  // *prior* session so we can show "last time" and pre-fill weight/reps for
  // progressive overload.
  const exerciseIds = Array.from(
    new Set([...(workout.plannedExerciseIds ?? []), ...workout.sets.map((s) => s.exerciseId)])
  );
  const lastPerformance: Record<string, LastPerformance> = {};
  if (exerciseIds.length > 0) {
    const prevSets = await prisma.setEntry.findMany({
      where: {
        exerciseId: { in: exerciseIds },
        isWarmup: false,
        sessionId: { not: workout.id },
        session: { userId, startedAt: { lte: workout.startedAt } },
      },
      orderBy: [{ exerciseId: "asc" }, { createdAt: "desc" }],
      distinct: ["exerciseId"],
      select: { exerciseId: true, weight: true, reps: true, createdAt: true },
    });
    for (const s of prevSets) {
      lastPerformance[s.exerciseId] = {
        weight: s.weight,
        reps: s.reps,
        performedAt: s.createdAt,
      };
    }
  }

  return (
    <WorkoutSessionClient
      workout={workout}
      exercises={exercises}
      lastPerformance={lastPerformance}
    />
  );
}
