import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewWorkoutPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; from?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const { template: templateId, from: fromId } = await searchParams;

  let name: string | null = null;
  let plannedExerciseIds: string[] = [];

  if (templateId) {
    const template = await prisma.workoutTemplate.findUnique({
      where: { id: templateId },
      include: { items: { orderBy: { order: "asc" } } },
    });
    if (template && (template.ownerId === null || template.ownerId === session.user.id)) {
      name = template.name;
      plannedExerciseIds = template.items.map((i) => i.exerciseId);
    }
  } else if (fromId) {
    // Repeat a previous session: carry over its name and exercises (in order),
    // so the user can progressively overload against last time's numbers.
    const prev = await prisma.workoutSession.findUnique({
      where: { id: fromId },
      include: { sets: { orderBy: { createdAt: "asc" }, select: { exerciseId: true } } },
    });
    if (prev && prev.userId === session.user.id) {
      name = prev.name;
      const ordered: string[] = [];
      const seen = new Set<string>();
      for (const exId of [...(prev.plannedExerciseIds ?? []), ...prev.sets.map((s) => s.exerciseId)]) {
        if (!seen.has(exId)) {
          seen.add(exId);
          ordered.push(exId);
        }
      }
      plannedExerciseIds = ordered;
    }
  }

  const workout = await prisma.workoutSession.create({
    data: {
      userId: session.user.id,
      name,
      plannedExerciseIds,
    },
  });

  redirect(`/workouts/${workout.id}`);
}
