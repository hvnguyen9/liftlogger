import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WorkoutSessionClient } from "./session-client";

export default async function WorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const workout = await prisma.workoutSession.findUnique({
    where: { id },
    include: {
      sets: {
        orderBy: [{ createdAt: "asc" }, { setNumber: "asc" }],
        include: { exercise: true },
      },
    },
  });
  if (!workout || workout.userId !== session.user.id) notFound();

  const exercises = await prisma.exercise.findMany({
    where: { OR: [{ ownerId: null }, { ownerId: session.user.id }] },
    orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
  });
  const exerciseById = Object.fromEntries(exercises.map((e) => [e.id, e]));

  return (
    <WorkoutSessionClient
      workout={workout}
      exercises={exercises}
      exerciseById={exerciseById}
    />
  );
}
