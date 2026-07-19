import Link from "next/link";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, LayoutTemplate, Plus, RotateCcw } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreatePreferences } from "@/lib/preferences";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WorkoutRow } from "./workout-row";

const RECENT_COUNT = 3;
const PAGE_SIZE = 15;

export default async function WorkoutsListPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);

  const [{ weightUnit }, recent, earlier, totalCount] = await Promise.all([
    getOrCreatePreferences(userId),
    prisma.workoutSession.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      take: RECENT_COUNT,
      select: {
        id: true,
        name: true,
        startedAt: true,
        endedAt: true,
        sets: {
          select: {
            weight: true,
            reps: true,
            isWarmup: true,
            exerciseId: true,
            exercise: { select: { name: true } },
          },
        },
      },
    }),
    prisma.workoutSession.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      skip: RECENT_COUNT + (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        startedAt: true,
        endedAt: true,
        sets: { select: { weight: true, reps: true, exerciseId: true, isWarmup: true } },
      },
    }),
    prisma.workoutSession.count({ where: { userId } }),
  ]);

  const earlierCount = Math.max(0, totalCount - RECENT_COUNT);
  const pageCount = Math.max(1, Math.ceil(earlierCount / PAGE_SIZE));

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

      {totalCount === 0 ? (
        <Card className="p-10 text-center">
          <h3 className="font-semibold">No workouts yet</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Tap &ldquo;New&rdquo; to log your first session.
          </p>
        </Card>
      ) : (
        <>
          {/* Recent — the sessions you'll want to repeat next time */}
          <section className="mb-8">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
              Recent
            </h2>
            <div className="space-y-2">
              {recent.map((w) => (
                <RecentWorkoutCard key={w.id} workout={w} unit={weightUnit} />
              ))}
            </div>
          </section>

          {/* Earlier — compact, paginated */}
          {earlierCount > 0 && (
            <section>
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                Earlier
              </h2>
              <div className="space-y-2">
                {earlier.map((w) => {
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

              {pageCount > 1 && (
                <div className="flex items-center justify-center gap-3 mt-4 text-sm">
                  <PageLink page={page - 1} disabled={page <= 1}>
                    <ChevronLeft className="size-4" /> Newer
                  </PageLink>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Page {page} of {pageCount}
                  </span>
                  <PageLink page={page + 1} disabled={page >= pageCount}>
                    Older <ChevronRight className="size-4" />
                  </PageLink>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function RecentWorkoutCard({
  workout: w,
  unit,
}: {
  workout: {
    id: string;
    name: string | null;
    startedAt: Date;
    endedAt: Date | null;
    sets: {
      weight: number;
      reps: number;
      isWarmup: boolean;
      exerciseId: string;
      exercise: { name: string };
    }[];
  };
  unit: "lb" | "kg";
}) {
  const working = w.sets.filter((s) => !s.isWarmup);
  const volume = working.reduce((a, s) => a + s.weight * s.reps, 0);
  const exerciseNames: string[] = [];
  const seen = new Set<string>();
  for (const s of w.sets) {
    if (!seen.has(s.exerciseId)) {
      seen.add(s.exerciseId);
      exerciseNames.push(s.exercise.name);
    }
  }
  const active = !w.endedAt;

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/workouts/${w.id}`} className="min-w-0 flex-1 group">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-semibold truncate group-hover:text-primary transition-colors">
              {w.name || format(w.startedAt, "EEE, MMM d")}
            </span>
            {active && <Badge variant="default">Active</Badge>}
          </div>
          <div className="text-xs text-muted-foreground tabular-nums">
            {format(w.startedAt, "MMM d, h:mm a")} · {seen.size} exercises · {working.length} sets ·{" "}
            {Math.round(volume).toLocaleString()} {unit}
          </div>
          {exerciseNames.length > 0 && (
            <div className="text-xs text-muted-foreground mt-1.5 truncate">
              {exerciseNames.slice(0, 4).join(" · ")}
              {exerciseNames.length > 4 && ` · +${exerciseNames.length - 4} more`}
            </div>
          )}
        </Link>
        {active ? (
          <Link href={`/workouts/${w.id}`} className="shrink-0">
            <Button size="sm">Resume</Button>
          </Link>
        ) : (
          <Link href={`/workouts/new?from=${w.id}`} className="shrink-0">
            <Button size="sm" variant="outline">
              <RotateCcw className="size-3.5" /> Repeat
            </Button>
          </Link>
        )}
      </div>
    </Card>
  );
}

function PageLink({
  page,
  disabled,
  children,
}: {
  page: number;
  disabled: boolean;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span className="flex items-center gap-1 px-3 py-1.5 rounded-md text-muted-foreground/40">
        {children}
      </span>
    );
  }
  return (
    <Link
      href={page <= 1 ? "/workouts" : `/workouts?page=${page}`}
      className="flex items-center gap-1 px-3 py-1.5 rounded-md text-foreground hover:bg-accent/50 font-medium"
    >
      {children}
    </Link>
  );
}
