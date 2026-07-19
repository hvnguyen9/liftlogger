import Link from "next/link";
import { format, startOfWeek, subDays } from "date-fns";
import {
  Activity,
  Dumbbell,
  LayoutTemplate,
  Minus,
  Plus,
  TrendingDown,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreatePreferences } from "@/lib/preferences";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Epley e1RM in SQL: weight for singles, weight * (1 + reps/30) otherwise.
const ONE_RM_SQL = `s."weight" * (CASE WHEN s."reps" <= 1 THEN 1 ELSE 1 + s."reps" / 30.0 END)`;

type MainLiftRow = {
  exerciseId: string;
  name: string;
  slug: string;
  sessionRank: number; // 1 = latest session, 2 = previous
  startedAt: Date;
  weight: number;
  reps: number;
  oneRm: number;
};

type BestRow = {
  exerciseId: string;
  weight: number;
  reps: number;
  oneRm: number;
  performedAt: Date;
};

type PrRow = {
  exerciseId: string;
  name: string;
  slug: string;
  weight: number;
  reps: number;
  oneRm: number;
  prevBest: number;
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const prefs = await getOrCreatePreferences(userId);
  const { weightUnit: unit, name: displayName } = prefs;

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const sevenDaysAgo = subDays(now, 7);

  const [
    recentWorkouts,
    activeWorkout,
    weekWorkoutCount,
    weekSetCount,
    mainLiftSessions,
    mainLiftBests,
    recentPrs,
  ] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      take: 3,
      select: {
        id: true,
        name: true,
        startedAt: true,
        endedAt: true,
        sets: { select: { weight: true, reps: true, isWarmup: true } },
      },
    }),
    prisma.workoutSession.findFirst({
      where: { userId, endedAt: null },
      orderBy: { startedAt: "desc" },
      select: { id: true },
    }),
    prisma.workoutSession.count({
      where: { userId, startedAt: { gte: weekStart } },
    }),
    prisma.setEntry.count({
      where: { session: { userId }, createdAt: { gte: weekStart }, isWarmup: false },
    }),
    // Top set of the latest and previous session for each compound lift.
    prisma.$queryRawUnsafe<MainLiftRow[]>(
      `
      WITH session_tops AS (
        SELECT DISTINCT ON (s."exerciseId", s."sessionId")
          s."exerciseId" AS "exerciseId",
          s."sessionId",
          ws."startedAt" AS "startedAt",
          s."weight"::float8 AS "weight",
          s."reps"::int AS "reps",
          (${ONE_RM_SQL})::float8 AS "oneRm"
        FROM "SetEntry" s
        JOIN "WorkoutSession" ws ON ws."id" = s."sessionId"
        JOIN "Exercise" e ON e."id" = s."exerciseId"
        WHERE ws."userId" = $1 AND e."isCompound" = true
          AND s."isWarmup" = false AND s."weight" > 0 AND s."reps" > 0
        ORDER BY s."exerciseId", s."sessionId", ${ONE_RM_SQL} DESC
      ),
      ranked AS (
        SELECT st.*, e."name", e."slug",
          DENSE_RANK() OVER (PARTITION BY st."exerciseId" ORDER BY st."startedAt" DESC)::int AS "sessionRank"
        FROM session_tops st
        JOIN "Exercise" e ON e."id" = st."exerciseId"
      )
      SELECT "exerciseId", "name", "slug", "sessionRank", "startedAt", "weight", "reps", "oneRm"
      FROM ranked WHERE "sessionRank" <= 2
      `,
      userId
    ),
    // All-time best set (by e1RM) per compound lift.
    prisma.$queryRawUnsafe<BestRow[]>(
      `
      SELECT DISTINCT ON (s."exerciseId")
        s."exerciseId" AS "exerciseId",
        s."weight"::float8 AS "weight",
        s."reps"::int AS "reps",
        (${ONE_RM_SQL})::float8 AS "oneRm",
        ws."startedAt" AS "performedAt"
      FROM "SetEntry" s
      JOIN "WorkoutSession" ws ON ws."id" = s."sessionId"
      JOIN "Exercise" e ON e."id" = s."exerciseId"
      WHERE ws."userId" = $1 AND e."isCompound" = true
        AND s."isWarmup" = false AND s."weight" > 0 AND s."reps" > 0
      ORDER BY s."exerciseId", ${ONE_RM_SQL} DESC
      `,
      userId
    ),
    // PRs in the last 7 days: best recent e1RM per exercise that beats the
    // lifetime best from before the window.
    prisma.$queryRawUnsafe<PrRow[]>(
      `
      WITH working AS (
        SELECT s."exerciseId", s."weight", s."reps", s."createdAt",
          (${ONE_RM_SQL})::float8 AS one_rm
        FROM "SetEntry" s
        JOIN "WorkoutSession" ws ON ws."id" = s."sessionId"
        WHERE ws."userId" = $1 AND s."isWarmup" = false AND s."weight" > 0 AND s."reps" > 0
      ),
      recent AS (
        SELECT DISTINCT ON ("exerciseId") "exerciseId", "weight", "reps", one_rm
        FROM working WHERE "createdAt" >= $2
        ORDER BY "exerciseId", one_rm DESC
      ),
      previous AS (
        SELECT "exerciseId", MAX(one_rm) AS best
        FROM working WHERE "createdAt" < $2
        GROUP BY "exerciseId"
      )
      SELECT r."exerciseId" AS "exerciseId", e."name", e."slug",
        r."weight"::float8 AS "weight", r."reps"::int AS "reps",
        r.one_rm AS "oneRm", COALESCE(p.best, 0)::float8 AS "prevBest"
      FROM recent r
      JOIN "Exercise" e ON e."id" = r."exerciseId"
      LEFT JOIN previous p ON p."exerciseId" = r."exerciseId"
      WHERE r.one_rm > COALESCE(p.best, 0)
      ORDER BY r.one_rm - COALESCE(p.best, 0) DESC
      `,
      userId,
      sevenDaysAgo
    ),
  ]);

  // Assemble main-lift cards: latest + previous session top sets, all-time best.
  const bestByExercise = new Map(mainLiftBests.map((b) => [b.exerciseId, b]));
  const liftMap = new Map<
    string,
    { name: string; slug: string; latest?: MainLiftRow; previous?: MainLiftRow }
  >();
  for (const row of mainLiftSessions) {
    let entry = liftMap.get(row.exerciseId);
    if (!entry) {
      entry = { name: row.name, slug: row.slug };
      liftMap.set(row.exerciseId, entry);
    }
    if (row.sessionRank === 1) entry.latest = row;
    else entry.previous = row;
  }
  const mainLifts = Array.from(liftMap.entries())
    .map(([exerciseId, l]) => ({ exerciseId, ...l, best: bestByExercise.get(exerciseId) }))
    .filter((l) => l.latest)
    .sort((a, b) => b.latest!.startedAt.getTime() - a.latest!.startedAt.getTime())
    .slice(0, 4);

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

      {activeWorkout && (
        <Link href={`/workouts/${activeWorkout.id}`} className="md:hidden block mb-4">
          <Card className="p-4 border-primary/30 bg-primary/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Activity className="size-4" /> Workout in progress
            </div>
            <span className="text-xs text-primary font-medium">Resume →</span>
          </Card>
        </Link>
      )}

      {/* Week strip */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <KpiCard
          icon={<Activity className="size-4" />}
          label="Workouts this week"
          value={weekWorkoutCount.toString()}
        />
        <KpiCard
          icon={<Dumbbell className="size-4" />}
          label="Sets this week"
          value={weekSetCount.toString()}
        />
        <KpiCard
          icon={<Trophy className="size-4" />}
          label="PRs this week"
          value={recentPrs.length.toString()}
        />
      </div>

      {/* Main lifts */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Main lifts</h2>
          <Link href="/exercises" className="text-xs text-primary hover:underline">
            All exercises
          </Link>
        </div>
        {mainLifts.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground text-center">
            Log some compound lifts (squat, bench, deadlift…) and your progress will show up here.
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {mainLifts.map((lift) => (
              <MainLiftCard key={lift.exerciseId} lift={lift} unit={unit} />
            ))}
          </div>
        )}
      </section>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Recent PRs */}
        <Card className="p-5">
          <div className="font-semibold mb-3 flex items-center gap-2">
            <Trophy className="size-4 text-primary" /> PRs — last 7 days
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
                  href={`/exercises/${pr.slug}`}
                  className="flex items-center justify-between rounded-md p-2 hover:bg-accent/40"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{pr.name}</div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      {pr.weight} {unit} × {pr.reps} · est 1RM {Math.round(pr.oneRm)} {unit}
                    </div>
                  </div>
                  <div className="text-xs text-emerald-500 font-medium tabular-nums shrink-0">
                    {pr.prevBest > 0 ? `+${Math.round(pr.oneRm - pr.prevBest)} ${unit}` : "first!"}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Recent workouts */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold">Recent workouts</div>
            <Link href="/workouts" className="text-xs text-primary hover:underline">
              View all
            </Link>
          </div>
          {recentWorkouts.length === 0 ? (
            <div className="text-sm text-muted-foreground py-6 text-center">
              No workouts yet. Tap &ldquo;Start workout&rdquo; to begin.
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
                        {!w.endedAt && <span className="ml-2 text-xs text-primary">· active</span>}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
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
    </div>
  );
}

function MainLiftCard({
  lift,
  unit,
}: {
  lift: {
    exerciseId: string;
    name: string;
    slug: string;
    latest?: MainLiftRow;
    previous?: MainLiftRow;
    best?: BestRow;
  };
  unit: "lb" | "kg";
}) {
  const { latest, previous, best } = lift;
  if (!latest) return null;
  const delta = previous ? latest.oneRm - previous.oneRm : null;
  const isAllTimeBest = best && latest.oneRm >= best.oneRm - 0.001;

  return (
    <Link href={`/exercises/${lift.slug}`}>
      <Card className="p-4 h-full hover:bg-accent/30 transition-colors">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="font-semibold truncate">{lift.name}</div>
          {isAllTimeBest ? (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-primary bg-primary/10 rounded-full px-2 py-0.5 shrink-0">
              At PR
            </span>
          ) : delta !== null ? (
            <span
              className={cn(
                "flex items-center gap-1 text-xs font-medium tabular-nums shrink-0",
                delta > 0 ? "text-emerald-500" : delta < 0 ? "text-rose-500" : "text-muted-foreground"
              )}
            >
              {delta > 0 ? (
                <TrendingUp className="size-3.5" />
              ) : delta < 0 ? (
                <TrendingDown className="size-3.5" />
              ) : (
                <Minus className="size-3.5" />
              )}
              {delta > 0 ? "+" : ""}
              {Math.round(delta)} {unit}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Last session · {format(latest.startedAt, "MMM d")}
            </div>
            <div className="font-mono font-bold tabular-nums text-lg leading-tight mt-0.5">
              {latest.weight}
              <span className="text-muted-foreground text-xs mx-0.5">×</span>
              {latest.reps}
            </div>
            <div className="text-[11px] text-muted-foreground tabular-nums">
              e1RM {Math.round(latest.oneRm)} {unit}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {previous ? `Previous · ${format(previous.startedAt, "MMM d")}` : "All-time best"}
            </div>
            {previous ? (
              <>
                <div className="font-mono font-semibold tabular-nums text-lg leading-tight mt-0.5 text-muted-foreground">
                  {previous.weight}
                  <span className="text-xs mx-0.5">×</span>
                  {previous.reps}
                </div>
                <div className="text-[11px] text-muted-foreground tabular-nums">
                  e1RM {Math.round(previous.oneRm)} {unit}
                </div>
              </>
            ) : best ? (
              <div className="font-mono font-semibold tabular-nums text-lg leading-tight mt-0.5 text-muted-foreground">
                {best.weight}
                <span className="text-xs mx-0.5">×</span>
                {best.reps}
              </div>
            ) : null}
          </div>
        </div>

        {best && previous && (
          <div className="mt-3 pt-2.5 border-t border-border text-[11px] text-muted-foreground tabular-nums flex items-center justify-between">
            <span>
              All-time best · {best.weight} × {best.reps}
            </span>
            <span className="font-medium text-foreground">
              e1RM {Math.round(best.oneRm)} {unit}
            </span>
          </div>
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
        <span className="truncate">{label}</span>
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
