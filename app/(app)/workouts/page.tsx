import Link from "next/link";
import { LayoutTemplate, Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreatePreferences } from "@/lib/preferences";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WorkoutRow } from "./workout-row";

export default async function WorkoutsListPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const { weightUnit } = await getOrCreatePreferences(session.user.id);

  const workouts = await prisma.workoutSession.findMany({
    where: { userId: session.user.id },
    orderBy: { startedAt: "desc" },
    take: 50,
    include: {
      sets: {
        select: { weight: true, reps: true, exerciseId: true, isWarmup: true },
      },
    },
  });

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Workouts</h1>
          <p className="text-sm text-muted-foreground mt-1">Your training history</p>
        </div>
        <div className="hidden md:flex items-center gap-2">
          <Link href="/templates">
            <Button size="lg" variant="outline">
              <LayoutTemplate className="size-4" /> Templates
            </Button>
          </Link>
          <Link href="/workouts/new">
            <Button size="lg">
              <Plus className="size-4" /> New
            </Button>
          </Link>
        </div>
      </div>

      {workouts.length === 0 ? (
        <Card className="p-10 text-center">
          <h3 className="font-semibold">No workouts yet</h3>
          <p className="text-sm text-muted-foreground mt-1">Tap "New" to log your first session.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {workouts.map((w) => {
            const workingSets = w.sets.filter((s) => !s.isWarmup);
            const volume = workingSets.reduce((acc, s) => acc + s.weight * s.reps, 0);
            return (
              <WorkoutRow
                key={w.id}
                id={w.id}
                name={w.name}
                startedAt={w.startedAt}
                endedAt={w.endedAt}
                workingSetCount={workingSets.length}
                uniqueExercises={new Set(workingSets.map((s) => s.exerciseId)).size}
                volume={volume}
                unit={weightUnit}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
