import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewWorkoutPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const { template: templateId } = await searchParams;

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
