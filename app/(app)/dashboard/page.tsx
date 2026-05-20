import Link from "next/link";
import { format, startOfWeek, endOfWeek, subDays, isAfter, isBefore } from "date-fns";
import {
  Activity,
  Dumbbell,
  Flame,
  LayoutTemplate,
  Plus,
  Scale,
  TrendingDown,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLatestBodyWeightLb, getOrCreatePreferences } from "@/lib/preferences";
import { todayInTz } from "@/lib/dates";
import { dailyCalorieTarget } from "@/lib/tdee";
import { displayBodyWeight, round } from "@/lib/units";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { estimatedOneRepMax, cn } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const prefs = await getOrCreatePreferences(userId);
  const { weightUnit: unit, name: displayName, timezone } = prefs;
  const today = todayInTz(timezone);

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const sevenDaysAgo = subDays(now, 7);

  const [
    recentWorkouts,
    weekSets,
    activeWorkout,
    allTimeSets,
    bodyMetrics,
    latestBodyWeightLb,
    todayCalories,
  ] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      take: 5,
      include: { sets: { select: { weight: true, reps: true, isWarmup: true } } },
    }),
    prisma.setEntry.findMany({
      where: {
        session: { userId },
        createdAt: { gte: weekStart, lte: weekEnd },
        isWarmup: false,
      },
      select: { weight: true, reps: true, exerciseId: true, createdAt: true },
    }),
    prisma.workoutSession.findFirst({
      where: { userId, endedAt: null },
      orderBy: { startedAt: "desc" },
    }),
    prisma.setEntry.findMany({
      where: { session: { userId }, isWarmup: false },
      select: {
        id: true,
        weight: true,
        reps: true,
        exerciseId: true,
        createdAt: true,
        exercise: { select: { name: true, slug: true } },
      },
    }),
    prisma.bodyMetric.findMany({
      where: { userId, recordedAt: { gte: subDays(now, 30) } },
      orderBy: { recordedAt: "asc" },
      select: { weightLb: true, recordedAt: true },
    }),
    getLatestBodyWeightLb(userId),
    prisma.calorieEntry.findMany({
      where: { userId, date: today },
      select: { calories: true },
    }),
  ]);

  const calorieTarget = dailyCalorieTarget(prefs, latestBodyWeightLb);
  const caloriesToday = todayCalories.reduce((acc, e) => acc + e.calories, 0);
  const bodyWeight7dDelta = (() => {
    if (bodyMetrics.length < 2) return null;
    const first = bodyMetrics[0];
    const last = bodyMetrics[bodyMetrics.length - 1];
    return last.weightLb - first.weightLb;
  })();

  const weekVolume = weekSets.reduce((acc, s) => acc + s.weight * s.reps, 0);
  const weekWorkouts = new Set(
    recentWorkouts
      .filter((w) => isAfter(w.startedAt, weekStart) && isBefore(w.startedAt, weekEnd))
      .map((w) => w.id)
  ).size;

  // Recent PRs from last 7 days — group by exercise, take 1RM and compare to lifetime best before that date.
  const recentPrs = computeRecentPrs(allTimeSets, sevenDaysAgo);

  // Build volume-per-day for the last 7 days
  const volumeByDay = Array.from({ length: 7 }).map((_, i) => {
    const day = subDays(now, 6 - i);
    const dayKey = format(day, "yyyy-MM-dd");
    const total = weekSets
      .filter((s) => format(s.createdAt, "yyyy-MM-dd") === dayKey)
      .reduce((a, s) => a + s.weight * s.reps, 0);
    return { label: format(day, "EEEEE"), value: total };
  });
  const maxDay = Math.max(1, ...volumeByDay.map((d) => d.value));

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <header className="flex items-start justify-between mb-6 md:mb-8 gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            {greeting()}
            {displayName ? `, ${displayName.split(" ")[0]}` : ""}.
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{format(now, "EEEE, MMMM d")}</p>
        </div>
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <Link href="/templates">
            <Button size="lg" variant="outline">
              <LayoutTemplate className="size-4" /> Templates
            </Button>
          </Link>
          <Link href={activeWorkout ? `/workouts/${activeWorkout.id}` : "/workouts/new"}>
            <Button size="lg">
              <Plus className="size-4" />
              {activeWorkout ? "Resume" : "Start workout"}
            </Button>
          </Link>
        </div>
      </header>

      {/* Body + Calories row */}
      <div className="grid sm:grid-cols-2 gap-3 mb-6">
        <BodyWeightCard
          latestLb={latestBodyWeightLb}
          deltaLb={bodyWeight7dDelta}
          unit={unit}
        />
        <CaloriesCard total={caloriesToday} target={calorieTarget} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <KpiCard
          icon={<Activity className="size-4" />}
          label="Workouts this week"
          value={weekWorkouts.toString()}
        />
        <KpiCard
          icon={<Dumbbell className="size-4" />}
          label="Sets this week"
          value={weekSets.length.toString()}
        />
        <KpiCard
          icon={<TrendingUp className="size-4" />}
          label="Volume this week"
          value={`${Math.round(weekVolume).toLocaleString()} ${unit}`}
        />
        <KpiCard
          icon={<Trophy className="size-4" />}
          label="PRs this week"
          value={recentPrs.length.toString()}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card className="p-5">
          <div className="font-semibold mb-3">Volume — last 7 days</div>
          <div className="flex items-end justify-between gap-2 h-32">
            {volumeByDay.map((d, i) => (
              <div key={i} className="flex flex-col items-center gap-1 flex-1">
                <div
                  className="w-full rounded-t bg-primary/70"
                  style={{ height: `${(d.value / maxDay) * 100}%`, minHeight: 2 }}
                  title={`${Math.round(d.value).toLocaleString()} lb`}
                />
                <div className="text-xs text-muted-foreground">{d.label}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="font-semibold mb-3 flex items-center gap-2">
            <Trophy className="size-4 text-primary" /> Recent PRs
          </div>
          {recentPrs.length === 0 ? (
            <div className="text-sm text-muted-foreground py-6 text-center">
              No PRs in the last 7 days. Lift something heavy.
            </div>
          ) : (
            <div className="space-y-2">
              {recentPrs.slice(0, 5).map((pr) => (
                <Link
                  key={pr.exerciseId}
                  href={`/exercises/${pr.exerciseSlug}`}
                  className="flex items-center justify-between rounded-md p-2 hover:bg-accent/40"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{pr.exerciseName}</div>
                    <div className="text-xs text-muted-foreground">
                      {pr.weight} {unit} × {pr.reps} · est 1RM {Math.round(pr.oneRm)} {unit}
                    </div>
                  </div>
                  <div className="text-xs text-emerald-500 font-medium">
                    +{Math.round(pr.delta)} {unit}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="font-semibold">Recent workouts</div>
          <Link href="/workouts" className="text-xs text-primary hover:underline">
            View all
          </Link>
        </div>
        {recentWorkouts.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">
            No workouts yet. Tap "Start workout" to begin.
          </div>
        ) : (
          <div className="space-y-1">
            {recentWorkouts.map((w) => {
              const working = w.sets.filter((s) => !s.isWarmup);
              const volume = working.reduce((a, s) => a + s.weight * s.reps, 0);
              return (
                <Link
                  key={w.id}
                  href={`/workouts/${w.id}`}
                  className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-accent/40"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {w.name || format(w.startedAt, "EEE, MMM d")}
                      {!w.endedAt && (
                        <span className="ml-2 text-xs text-primary">· active</span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(w.startedAt, "MMM d, h:mm a")} · {working.length} sets ·{" "}
                      {Math.round(volume).toLocaleString()} {unit}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function BodyWeightCard({
  latestLb,
  deltaLb,
  unit,
}: {
  latestLb: number | null;
  deltaLb: number | null;
  unit: "lb" | "kg";
}) {
  if (latestLb == null) {
    return (
      <Link href="/body">
        <Card className="p-5 hover:bg-accent/30 transition-colors h-full">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
            <Scale className="size-4" /> Body weight
          </div>
          <div className="text-sm text-muted-foreground">
            No entries yet. Log your first weight →
          </div>
        </Card>
      </Link>
    );
  }
  const display = displayBodyWeight(latestLb, unit);
  const deltaDisplay = deltaLb !== null ? round(unit === "kg" ? deltaLb * 0.453592 : deltaLb, 1) : null;
  return (
    <Link href="/body">
      <Card className="p-5 hover:bg-accent/30 transition-colors h-full">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Scale className="size-4" /> Body weight
          </div>
          {deltaDisplay !== null && (
            <div
              className={cn(
                "flex items-center gap-1 text-xs font-mono tabular-nums",
                deltaDisplay === 0 && "text-muted-foreground"
              )}
            >
              {deltaDisplay > 0 ? (
                <TrendingUp className="size-3.5" />
              ) : deltaDisplay < 0 ? (
                <TrendingDown className="size-3.5" />
              ) : null}
              {deltaDisplay > 0 ? "+" : ""}
              {deltaDisplay} {unit} <span className="text-muted-foreground">30d</span>
            </div>
          )}
        </div>
        <div className="font-bold text-3xl tabular-nums">
          {display}
          <span className="text-base text-muted-foreground ml-1.5">{unit}</span>
        </div>
      </Card>
    </Link>
  );
}

function CaloriesCard({ total, target }: { total: number; target: number | null }) {
  const percent = target ? Math.min(100, (total / target) * 100) : 0;
  const remaining = target ? target - total : null;
  return (
    <Link href="/calories">
      <Card className="p-5 hover:bg-accent/30 transition-colors h-full">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Flame className="size-4" /> Calories today
          </div>
          {target && (
            <div className="text-xs text-muted-foreground tabular-nums">
              / {target.toLocaleString()}
            </div>
          )}
        </div>
        <div className="font-bold text-3xl tabular-nums mb-2">
          {total.toLocaleString()}
          <span className="text-base text-muted-foreground ml-1.5">kcal</span>
        </div>
        {target ? (
          <>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all",
                  total > target ? "bg-destructive" : "bg-primary"
                )}
                style={{ width: `${Math.min(100, percent)}%` }}
              />
            </div>
            {remaining !== null && (
              <div className="text-[11px] text-muted-foreground mt-1.5 tabular-nums">
                {remaining >= 0
                  ? `${remaining.toLocaleString()} remaining`
                  : `${Math.abs(remaining).toLocaleString()} over`}
              </div>
            )}
          </>
        ) : (
          <div className="text-xs text-muted-foreground">Set up TDEE in Settings →</div>
        )}
      </Card>
    </Link>
  );
}

function KpiCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
        {icon}
        {label}
      </div>
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
    </Card>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Morning";
  if (h < 18) return "Afternoon";
  return "Evening";
}

type SetWithExercise = {
  id: string;
  weight: number;
  reps: number;
  exerciseId: string;
  createdAt: Date;
  exercise: { name: string; slug: string };
};

function computeRecentPrs(allSets: SetWithExercise[], since: Date) {
  type Best = { oneRm: number; weight: number; reps: number };
  const lifetimeBefore = new Map<string, Best>();
  const recentBest = new Map<
    string,
    Best & { exerciseId: string; exerciseName: string; exerciseSlug: string }
  >();

  for (const s of allSets) {
    const oneRm = estimatedOneRepMax(s.weight, s.reps);
    if (s.createdAt < since) {
      const prev = lifetimeBefore.get(s.exerciseId);
      if (!prev || oneRm > prev.oneRm) {
        lifetimeBefore.set(s.exerciseId, { oneRm, weight: s.weight, reps: s.reps });
      }
    } else {
      const prev = recentBest.get(s.exerciseId);
      if (!prev || oneRm > prev.oneRm) {
        recentBest.set(s.exerciseId, {
          oneRm,
          weight: s.weight,
          reps: s.reps,
          exerciseId: s.exerciseId,
          exerciseName: s.exercise.name,
          exerciseSlug: s.exercise.slug,
        });
      }
    }
  }

  const prs: Array<{
    exerciseId: string;
    exerciseName: string;
    exerciseSlug: string;
    weight: number;
    reps: number;
    oneRm: number;
    delta: number;
  }> = [];
  for (const [exId, recent] of recentBest) {
    const before = lifetimeBefore.get(exId);
    const beforeOneRm = before?.oneRm ?? 0;
    if (recent.oneRm > beforeOneRm) {
      prs.push({
        exerciseId: exId,
        exerciseName: recent.exerciseName,
        exerciseSlug: recent.exerciseSlug,
        weight: recent.weight,
        reps: recent.reps,
        oneRm: recent.oneRm,
        delta: recent.oneRm - beforeOneRm,
      });
    }
  }
  return prs.sort((a, b) => b.delta - a.delta);
}
