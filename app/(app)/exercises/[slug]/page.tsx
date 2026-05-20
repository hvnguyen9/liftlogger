import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreatePreferences } from "@/lib/preferences";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { estimatedOneRepMax } from "@/lib/utils";
import { ExerciseHistoryChart } from "./chart";

const LABEL: Record<string, string> = {
  CHEST: "Chest",
  BACK: "Back",
  SHOULDERS: "Shoulders",
  BICEPS: "Biceps",
  TRICEPS: "Triceps",
  QUADS: "Quads",
  HAMSTRINGS: "Hamstrings",
  GLUTES: "Glutes",
  CALVES: "Calves",
  CORE: "Core",
  FOREARMS: "Forearms",
  FULL_BODY: "Full Body",
};

export default async function ExerciseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;
  const { weightUnit: unit } = await getOrCreatePreferences(session.user.id);

  const exercise = await prisma.exercise.findUnique({ where: { slug } });
  if (!exercise) notFound();
  if (exercise.ownerId && exercise.ownerId !== session.user.id) notFound();

  const sets = await prisma.setEntry.findMany({
    where: {
      exerciseId: exercise.id,
      session: { userId: session.user.id },
      isWarmup: false,
    },
    include: { session: { select: { id: true, startedAt: true } } },
    orderBy: { createdAt: "asc" },
  });

  // Group sets per session (top-set per session for progression)
  const bySession = new Map<string, typeof sets>();
  for (const s of sets) {
    const arr = bySession.get(s.sessionId) ?? [];
    arr.push(s);
    bySession.set(s.sessionId, arr);
  }
  const chartPoints = Array.from(bySession.entries())
    .map(([sessionId, sessSets]) => {
      const top = sessSets.reduce((b, s) => (s.weight * s.reps > b.weight * b.reps ? s : b), sessSets[0]);
      const oneRm = estimatedOneRepMax(top.weight, top.reps);
      return {
        sessionId,
        date: top.session.startedAt.getTime(),
        weight: top.weight,
        reps: top.reps,
        oneRm: Math.round(oneRm * 10) / 10,
      };
    })
    .sort((a, b) => a.date - b.date);

  // PRs
  const prHeaviestSet = sets.reduce<typeof sets[0] | null>(
    (b, s) => (!b || s.weight > b.weight ? s : b),
    null
  );
  const prTopVolume = sets.reduce<typeof sets[0] | null>(
    (b, s) => (!b || s.weight * s.reps > b.weight * b.reps ? s : b),
    null
  );
  const prTop1RM = sets.reduce<{ value: number; set: typeof sets[0] } | null>((best, s) => {
    const v = estimatedOneRepMax(s.weight, s.reps);
    if (!best || v > best.value) return { value: v, set: s };
    return best;
  }, null);

  return (
    <div className="p-6 pb-24 md:pb-6 max-w-3xl mx-auto">
      <Link href="/exercises" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="size-4" /> Back
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">{exercise.name}</h1>
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          <Badge variant="secondary">{LABEL[exercise.muscleGroup] ?? exercise.muscleGroup}</Badge>
          <Badge variant="outline">{exercise.equipment.toLowerCase()}</Badge>
          {exercise.isCompound && <Badge variant="muted">compound</Badge>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <Stat
          label="Heaviest"
          value={prHeaviestSet ? `${prHeaviestSet.weight} ${unit} × ${prHeaviestSet.reps}` : "—"}
        />
        <Stat
          label="Top Volume"
          value={
            prTopVolume
              ? `${Math.round(prTopVolume.weight * prTopVolume.reps).toLocaleString()} ${unit}`
              : "—"
          }
        />
        <Stat label="Est. 1RM" value={prTop1RM ? `${Math.round(prTop1RM.value)} ${unit}` : "—"} />
      </div>

      <Card className="p-5 mb-6">
        <div className="font-semibold mb-1">Progression</div>
        <div className="text-xs text-muted-foreground mb-3">Estimated 1RM per session (Epley)</div>
        {chartPoints.length < 2 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">
            Log at least two sessions to see your trend.
          </div>
        ) : (
          <ExerciseHistoryChart points={chartPoints} unit={unit} />
        )}
      </Card>

      <Card className="p-5">
        <div className="font-semibold mb-3">History</div>
        {sets.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">No sets logged yet.</div>
        ) : (
          <div className="space-y-3">
            {Array.from(bySession.entries())
              .map(([id, sessSets]) => ({
                id,
                date: sessSets[0].session.startedAt,
                sets: sessSets,
              }))
              .sort((a, b) => b.date.getTime() - a.date.getTime())
              .map((s) => (
                <Link href={`/workouts/${s.id}`} key={s.id} className="block">
                  <div className="rounded-md border border-border p-3 hover:bg-accent/30 transition-colors">
                    <div className="text-xs text-muted-foreground mb-1.5">
                      {format(s.date, "EEE, MMM d, yyyy")}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {s.sets.map((set) => (
                        <span
                          key={set.id}
                          className="font-mono text-xs px-2 py-0.5 rounded bg-secondary/60"
                        >
                          {set.weight}×{set.reps}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-semibold tabular-nums">{value}</div>
    </Card>
  );
}
