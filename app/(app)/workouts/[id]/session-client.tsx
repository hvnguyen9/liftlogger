"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Dumbbell,
  Flame,
  MoreVertical,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import type { Exercise, SetEntry, WorkoutSession } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useWeightUnit } from "@/components/preferences-provider";
import { cn, estimatedOneRepMax } from "@/lib/utils";

// Slim projection — the full Exercise row (description text etc.) would bloat
// the RSC payload for every set.
export type SlimExercise = Pick<
  Exercise,
  "id" | "slug" | "name" | "muscleGroup" | "equipment"
>;
type FullSet = SetEntry & { exercise: SlimExercise };
type Workout = WorkoutSession & { sets: FullSet[] };

export type LastPerformance = { weight: number; reps: number; performedAt: Date };

// Client-only ids for optimistic sets, replaced by the server id on save.
let tempSeq = 0;
function nextTempId() {
  tempSeq += 1;
  return `temp-${tempSeq}`;
}

const MUSCLE_LABELS: Record<string, string> = {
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

export function WorkoutSessionClient({
  workout: initial,
  exercises,
  lastPerformance = {},
}: {
  workout: Workout;
  exercises: SlimExercise[];
  lastPerformance?: Record<string, LastPerformance>;
}) {
  const router = useRouter();
  const unit = useWeightUnit();
  const [workout, setWorkout] = useState<Workout>(initial);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [, startTransition] = useTransition();

  const completedSet = useMemo(
    () => new Set(workout.completedExerciseIds ?? []),
    [workout.completedExerciseIds]
  );

  const exerciseById = useMemo(
    () => Object.fromEntries(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const groups = useMemo(() => {
    const map = new Map<string, { exercise: SlimExercise; sets: FullSet[] }>();
    // First, seed groups from planned exercises (preserves template order, shows even before sets exist)
    for (const planId of workout.plannedExerciseIds ?? []) {
      const exercise = exerciseById[planId];
      if (exercise) map.set(planId, { exercise, sets: [] });
    }
    // Then merge in actual sets
    for (const s of workout.sets) {
      if (!map.has(s.exerciseId)) {
        map.set(s.exerciseId, { exercise: s.exercise, sets: [] });
      }
      map.get(s.exerciseId)!.sets.push(s);
    }
    return Array.from(map.values()).map((g) => ({
      ...g,
      sets: [...g.sets].sort((a, b) => a.setNumber - b.setNumber),
    }));
  }, [workout.sets, workout.plannedExerciseIds, exerciseById]);

  const totals = useMemo(() => {
    const working = workout.sets.filter((s) => !s.isWarmup);
    const volume = working.reduce((acc, s) => acc + s.weight * s.reps, 0);
    const uniqueExercises = new Set(working.map((s) => s.exerciseId)).size;
    return { volume, setCount: working.length, exerciseCount: uniqueExercises };
  }, [workout.sets]);

  function addSet(exerciseId: string, weight: number, reps: number) {
    const exercise = exerciseById[exerciseId];
    if (!exercise) return;
    // Optimistic: show the set immediately, reconcile with the server response.
    const tempId = nextTempId();
    setWorkout((w) => {
      const setNumber =
        w.sets
          .filter((s) => s.exerciseId === exerciseId && !s.id.startsWith("__placeholder"))
          .reduce((max, s) => Math.max(max, s.setNumber), 0) + 1;
      const optimistic: FullSet = {
        id: tempId,
        sessionId: w.id,
        exerciseId,
        setNumber,
        weight,
        reps,
        rpe: null,
        isWarmup: false,
        notes: null,
        createdAt: new Date(),
        exercise,
      };
      return { ...w, sets: [...w.sets, optimistic] };
    });
    fetch(`/api/workouts/${workout.id}/sets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId, weight, reps }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("save failed");
        const { set } = (await res.json()) as { set: SetEntry };
        setWorkout((w) => ({
          ...w,
          sets: w.sets.map((s) => (s.id === tempId ? { ...set, exercise } : s)),
        }));
      })
      .catch(() => {
        setWorkout((w) => ({ ...w, sets: w.sets.filter((s) => s.id !== tempId) }));
        alert("Could not save set — check your connection and try again.");
      });
  }

  function deleteSet(id: string) {
    // In-flight optimistic sets have no server row to delete yet.
    if (id.startsWith("temp-")) return;
    let removed: FullSet | undefined;
    setWorkout((w) => {
      removed = w.sets.find((s) => s.id === id);
      return { ...w, sets: w.sets.filter((s) => s.id !== id) };
    });
    fetch(`/api/sets/${id}`, { method: "DELETE" })
      .then((res) => {
        if (!res.ok) throw new Error("delete failed");
      })
      .catch(() => {
        if (removed) {
          const restore = removed;
          setWorkout((w) => ({ ...w, sets: [...w.sets, restore] }));
        }
        alert("Could not delete set — check your connection.");
      });
  }

  async function setExerciseComplete(exerciseId: string, complete: boolean) {
    // Optimistic update
    setWorkout((w) => {
      const next = new Set(w.completedExerciseIds ?? []);
      if (complete) next.add(exerciseId);
      else next.delete(exerciseId);
      return { ...w, completedExerciseIds: Array.from(next) };
    });
    const res = await fetch(`/api/workouts/${workout.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        complete ? { completeExerciseId: exerciseId } : { uncompleteExerciseId: exerciseId }
      ),
    });
    if (!res.ok) {
      // Roll back on failure
      setWorkout((w) => {
        const next = new Set(w.completedExerciseIds ?? []);
        if (complete) next.delete(exerciseId);
        else next.add(exerciseId);
        return { ...w, completedExerciseIds: Array.from(next) };
      });
    }
  }

  async function finishWorkout() {
    const res = await fetch(`/api/workouts/${workout.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ finish: true }),
    });
    if (!res.ok) return;
    startTransition(() => router.push("/workouts"));
  }

  function repeatWorkout() {
    setMenuOpen(false);
    startTransition(() => router.push(`/workouts/new?from=${workout.id}`));
  }

  function startRename() {
    setMenuOpen(false);
    setNameDraft(workout.name ?? "");
    setRenaming(true);
  }

  async function saveName() {
    const trimmed = nameDraft.trim();
    const next = trimmed.length > 0 ? trimmed : null;
    setRenaming(false);
    if (next === (workout.name ?? null)) return;
    const prevName = workout.name;
    setWorkout((w) => ({ ...w, name: next })); // optimistic
    const res = await fetch(`/api/workouts/${workout.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    });
    if (!res.ok) {
      setWorkout((w) => ({ ...w, name: prevName })); // roll back
      alert("Could not rename workout.");
    }
  }

  async function deleteWorkout() {
    setMenuOpen(false);
    const label = workout.name || format(workout.startedAt, "EEE, MMM d");
    if (!confirm(`Delete "${label}"? All sets in this session will be lost. This cannot be undone.`)) {
      return;
    }
    const res = await fetch(`/api/workouts/${workout.id}`, { method: "DELETE" });
    if (!res.ok) {
      alert("Could not delete workout.");
      return;
    }
    startTransition(() => router.push("/workouts"));
  }

  function addExercise(exercise: SlimExercise) {
    setPickerOpen(false);
    if (groups.find((g) => g.exercise.id === exercise.id)) return;
    setWorkout((w) => ({
      ...w,
      sets: [
        ...w.sets,
        {
          id: `__placeholder-${exercise.id}`,
          sessionId: w.id,
          exerciseId: exercise.id,
          setNumber: 0,
          weight: 0,
          reps: 0,
          rpe: null,
          isWarmup: false,
          notes: null,
          createdAt: new Date(),
          exercise,
        } as unknown as FullSet,
      ],
    }));
  }

  return (
    <div className="pb-24 md:pb-12">
      <header className="sticky top-14 z-20 bg-background/95 backdrop-blur-xl border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          {renaming ? (
            <div className="flex items-center gap-1.5 w-full">
              <Input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveName();
                  if (e.key === "Escape") setRenaming(false);
                }}
                placeholder="Name this workout…"
                maxLength={80}
                className="h-9"
              />
              <Button size="sm" onClick={saveName}>
                <Check className="size-4" />
              </Button>
              <button
                onClick={() => setRenaming(false)}
                className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/40"
                aria-label="Cancel rename"
              >
                <X className="size-5" />
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/workouts"
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground -ml-1 p-1"
              >
                <ArrowLeft className="size-4" /> Back
              </Link>
              <button
                onClick={startRename}
                className="text-center min-w-0 group rounded-md px-2 py-0.5 hover:bg-accent/40 transition-colors"
                aria-label="Rename workout"
              >
                <div className="font-semibold truncate text-sm flex items-center justify-center gap-1.5">
                  {workout.name || format(workout.startedAt, "EEE, MMM d")}
                  <Pencil className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 [@media(pointer:coarse)]:opacity-60 transition-opacity shrink-0" />
                </div>
                <div className="text-[11px] text-muted-foreground tabular-nums truncate">
                  {format(workout.startedAt, "MMM d")} · {totals.exerciseCount} ex ·{" "}
                  {totals.setCount} sets · {Math.round(totals.volume).toLocaleString()} {unit}
                </div>
              </button>
              <div className="flex items-center gap-1">
            {!workout.endedAt ? (
              <Button size="sm" onClick={finishWorkout}>
                <Check className="size-4" /> Finish
              </Button>
            ) : (
              <Badge variant="success">Done</Badge>
            )}
            <div className="relative">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/40"
                aria-label="More options"
              >
                <MoreVertical className="size-5" />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 z-30 min-w-48 rounded-md border border-border bg-popover shadow-md py-1">
                    <button
                      onClick={startRename}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent/60"
                    >
                      <Pencil className="size-4 text-muted-foreground" /> Rename workout
                    </button>
                    <button
                      onClick={repeatWorkout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent/60"
                    >
                      <RotateCcw className="size-4 text-muted-foreground" /> Repeat workout
                    </button>
                    <button
                      onClick={deleteWorkout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4" /> Delete workout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
            </>
          )}
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-3 md:p-4 space-y-3">
        {workout.endedAt && (
          <FinishedSummaryBanner
            startedAt={workout.startedAt}
            endedAt={workout.endedAt}
            volume={totals.volume}
            setCount={totals.setCount}
            exerciseCount={totals.exerciseCount}
            unit={unit}
          />
        )}

        {groups.length === 0 && (
          <Card className="p-10 text-center">
            <h3 className="font-semibold text-lg">No exercises yet</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-5">
              Add your first lift to start logging sets.
            </p>
            <Button size="lg" onClick={() => setPickerOpen(true)}>
              <Plus className="size-4" /> Add exercise
            </Button>
          </Card>
        )}

        {groups.map((g) => (
          <ExerciseBlock
            key={g.exercise.id}
            exercise={g.exercise}
            sets={g.sets.filter((s) => !s.id.startsWith("__placeholder"))}
            completed={completedSet.has(g.exercise.id)}
            prev={lastPerformance[g.exercise.id] ?? null}
            onAddSet={(w, r) => addSet(g.exercise.id, w, r)}
            onDeleteSet={deleteSet}
            onToggleComplete={(done) => setExerciseComplete(g.exercise.id, done)}
            readonly={!!workout.endedAt}
            unit={unit}
          />
        ))}

        {groups.length > 0 && !workout.endedAt && (
          <Button
            variant="outline"
            size="lg"
            className="w-full h-12"
            onClick={() => setPickerOpen(true)}
          >
            <Plus className="size-5" /> Add exercise
          </Button>
        )}
      </div>

      {pickerOpen && (
        <ExercisePicker
          exercises={exercises.filter((e) => !groups.find((g) => g.exercise.id === e.id))}
          onPick={addExercise}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}

function ExerciseBlock({
  exercise,
  sets,
  completed,
  prev,
  onAddSet,
  onDeleteSet,
  onToggleComplete,
  readonly,
  unit,
}: {
  exercise: SlimExercise;
  sets: FullSet[];
  completed: boolean;
  prev: LastPerformance | null;
  onAddSet: (weight: number, reps: number) => void;
  onDeleteSet: (id: string) => void;
  onToggleComplete: (done: boolean) => Promise<void>;
  readonly: boolean;
  unit: "lb" | "kg";
}) {
  const last = sets.length > 0 ? sets[sets.length - 1] : null;
  // Seed the inputs from this session's last set, falling back to what was
  // logged for this exercise last time — so you can add a rep or some weight.
  const seed = last ?? prev;
  const [weight, setWeight] = useState<string>(seed ? String(seed.weight) : "");
  const [reps, setReps] = useState<string>(seed ? String(seed.reps) : "");

  function submit() {
    const w = parseFloat(weight);
    const r = parseInt(reps, 10);
    if (!isFinite(w) || w < 0 || !isFinite(r) || r < 0) return;
    onAddSet(w, r);
  }

  const topSet = sets.reduce<FullSet | null>(
    (best, s) => (!best || s.weight * s.reps > best.weight * best.reps ? s : best),
    null
  );
  const top1RM = topSet ? estimatedOneRepMax(topSet.weight, topSet.reps) : 0;
  const workingSets = sets.filter((s) => !s.isWarmup);

  const volume = workingSets.reduce((acc, s) => acc + s.weight * s.reps, 0);

  // Summary view — used when the exercise is marked complete mid-session,
  // OR when the whole workout is finished. Shows all sets compactly.
  if (completed || readonly) {
    return (
      <Card className={cn("p-4", completed && !readonly && "border-primary/30 bg-primary/[0.04]")}>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div
              className={cn(
                "size-9 rounded-full grid place-items-center shrink-0 mt-0.5",
                completed
                  ? "bg-primary/15 text-primary"
                  : "bg-accent text-muted-foreground"
              )}
            >
              {completed ? (
                <CheckCircle2 className="size-5" strokeWidth={2.5} />
              ) : (
                <Dumbbell className="size-4" strokeWidth={2.5} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold leading-tight">{exercise.name}</div>
              <div className="text-xs text-muted-foreground">
                {MUSCLE_LABELS[exercise.muscleGroup] ?? exercise.muscleGroup} ·{" "}
                {exercise.equipment.toLowerCase()}
              </div>
            </div>
          </div>
          {!readonly && completed && (
            <button
              onClick={() => onToggleComplete(false)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 px-2.5 py-1.5 rounded-md hover:bg-accent/50 shrink-0"
            >
              <RotateCcw className="size-3.5" /> Reopen
            </button>
          )}
        </div>

        {workingSets.length > 0 && (
          <>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {sets.map((s) => {
                const isTop = topSet && s.id === topSet.id && !s.isWarmup;
                return (
                  <span
                    key={s.id}
                    className={cn(
                      "font-mono text-xs tabular-nums px-2 py-1 rounded-md inline-flex items-center gap-1",
                      s.isWarmup
                        ? "bg-muted/40 text-muted-foreground"
                        : isTop
                          ? "bg-primary/15 text-primary font-semibold"
                          : "bg-accent text-foreground"
                    )}
                  >
                    {isTop && <Trophy className="size-3" />}
                    {s.weight}
                    <span className="text-muted-foreground">×</span>
                    {s.reps}
                    {s.isWarmup && <span className="text-[10px] opacity-70">w</span>}
                  </span>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-3 border-t border-border">
              <SummaryStat label="Sets" value={workingSets.length.toString()} />
              <SummaryStat
                label="Volume"
                value={`${Math.round(volume).toLocaleString()}`}
                unit={unit}
              />
              <SummaryStat label="Est. 1RM" value={Math.round(top1RM).toString()} unit={unit} />
            </div>
          </>
        )}
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between mb-3 gap-2">
        <div className="min-w-0">
          <div className="font-semibold text-base">{exercise.name}</div>
          <div className="text-xs text-muted-foreground">
            {MUSCLE_LABELS[exercise.muscleGroup] ?? exercise.muscleGroup} ·{" "}
            {exercise.equipment.toLowerCase()}
          </div>
        </div>
        {topSet && (
          <div className="text-right shrink-0">
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Est. 1RM</div>
            <div className="font-mono font-semibold tabular-nums">{Math.round(top1RM)}</div>
          </div>
        )}
      </div>

      {sets.length > 0 && (
        <div className="space-y-1 mb-3">
          {sets.map((s) => (
            <div
              key={s.id}
              className={cn(
                "flex items-center justify-between rounded-lg px-3 py-2 text-sm",
                s.isWarmup ? "bg-muted/30" : "bg-accent/40"
              )}
            >
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground font-mono w-6 tabular-nums">#{s.setNumber}</span>
                <span className="font-mono tabular-nums">
                  {s.weight} <span className="text-muted-foreground text-xs">{unit}</span> × {s.reps}
                </span>
                {s.isWarmup && <Badge variant="muted">warmup</Badge>}
              </div>
              {!readonly && (
                <button
                  className="text-muted-foreground hover:text-destructive p-1 -mr-1"
                  onClick={() => onDeleteSet(s.id)}
                  aria-label="Delete set"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {!readonly && prev && (
        <button
          type="button"
          onClick={() => {
            setWeight(String(prev.weight));
            setReps(String(prev.reps));
          }}
          className="w-full mb-2 flex items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-left text-xs hover:bg-muted/50 active:scale-[0.99] transition"
        >
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <RotateCcw className="size-3.5" />
            Last time · {format(prev.performedAt, "MMM d")}
          </span>
          <span className="font-mono tabular-nums font-medium text-foreground">
            {prev.weight} {unit} × {prev.reps}
          </span>
        </button>
      )}

      {!readonly && (
        <>
          <div className="flex items-end gap-2 mb-2">
            <div className="flex-1">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">
                Weight ({unit})
              </div>
              <Input
                inputMode="decimal"
                type="number"
                step="0.5"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0"
                className="h-12 text-lg font-mono tabular-nums text-center"
              />
            </div>
            <div className="flex-1">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">
                Reps
              </div>
              <Input
                inputMode="numeric"
                type="number"
                step="1"
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                placeholder="0"
                className="h-12 text-lg font-mono tabular-nums text-center"
              />
            </div>
            <Button
              onClick={submit}
              disabled={!weight || !reps}
              size="lg"
              className="h-12 px-5"
            >
              <Plus className="size-5" /> Set
            </Button>
          </div>

          {sets.length > 0 && (
            <button
              onClick={() => onToggleComplete(true)}
              className="w-full h-10 mt-1 rounded-md border border-primary/30 bg-primary/10 text-primary text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary/15 active:scale-[0.99] transition"
            >
              <Check className="size-4" strokeWidth={2.5} /> Mark complete
            </button>
          )}
        </>
      )}
    </Card>
  );
}

function SummaryStat({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="font-mono font-semibold tabular-nums text-sm leading-tight mt-0.5">
        {value}
        {unit && <span className="text-muted-foreground text-[10px] ml-0.5">{unit}</span>}
      </div>
    </div>
  );
}

function FinishedSummaryBanner({
  startedAt,
  endedAt,
  volume,
  setCount,
  exerciseCount,
  unit,
}: {
  startedAt: Date;
  endedAt: Date;
  volume: number;
  setCount: number;
  exerciseCount: number;
  unit: "lb" | "kg";
}) {
  const durationMin = Math.max(1, Math.round((endedAt.getTime() - startedAt.getTime()) / 60000));
  const durationLabel =
    durationMin >= 60
      ? `${Math.floor(durationMin / 60)}h ${durationMin % 60}m`
      : `${durationMin}m`;

  return (
    <Card className="p-5 bg-primary/[0.06] border-primary/25">
      <div className="flex items-center gap-2 text-primary mb-3">
        <CheckCircle2 className="size-4" strokeWidth={2.5} />
        <div className="text-xs font-semibold uppercase tracking-wider">Workout complete</div>
      </div>
      <div className="text-xs text-muted-foreground mb-4 tabular-nums">
        {format(startedAt, "EEE, MMM d · h:mm a")} → {format(endedAt, "h:mm a")}
      </div>
      <div className="grid grid-cols-4 gap-3">
        <BannerStat icon={<Clock className="size-4" />} label="Duration" value={durationLabel} />
        <BannerStat icon={<Dumbbell className="size-4" />} label="Exercises" value={exerciseCount.toString()} />
        <BannerStat icon={<Trophy className="size-4" />} label="Sets" value={setCount.toString()} />
        <BannerStat
          icon={<Flame className="size-4" />}
          label="Volume"
          value={`${Math.round(volume).toLocaleString()}`}
          unit={unit}
        />
      </div>
    </Card>
  );
}

function BannerStat({
  icon,
  label,
  value,
  unit,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
        <span className="text-primary/70">{icon}</span>
        {label}
      </div>
      <div className="font-mono font-bold tabular-nums text-base leading-none">
        {value}
        {unit && <span className="text-muted-foreground text-[10px] ml-0.5">{unit}</span>}
      </div>
    </div>
  );
}

function ExercisePicker({
  exercises,
  onPick,
  onClose,
}: {
  exercises: SlimExercise[];
  onPick: (e: SlimExercise) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return exercises;
    return exercises.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.muscleGroup.toLowerCase().includes(q) ||
        e.equipment.toLowerCase().includes(q)
    );
  }, [exercises, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Mobile: a full-height sheet anchored to the TOP with the search pinned, so
  // the on-screen keyboard (which rises from the bottom) never covers the search
  // box or the top results. Desktop: a centered modal.
  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col md:items-center md:justify-center md:p-4"
      onClick={onClose}
    >
      <div
        className="flex w-full flex-col bg-card border-border h-[100dvh] md:h-auto md:max-h-[85vh] md:max-w-lg md:rounded-xl md:border"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <h2 className="font-semibold">Add exercise</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 -mr-1">
            <X className="size-5" />
          </button>
        </div>
        <div className="p-3 border-b border-border shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search exercises..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 h-11"
              autoFocus
            />
          </div>
        </div>
        <div className="overflow-y-auto flex-1 p-2 overscroll-contain">
          {filtered.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-8">No matches.</div>
          )}
          {filtered.map((e) => (
            <button
              key={e.id}
              onClick={() => onPick(e)}
              className="w-full text-left px-3 py-3 rounded-md hover:bg-accent flex items-center justify-between active:bg-accent/80"
            >
              <div>
                <div className="font-medium">{e.name}</div>
                <div className="text-xs text-muted-foreground">
                  {MUSCLE_LABELS[e.muscleGroup] ?? e.muscleGroup} · {e.equipment.toLowerCase()}
                </div>
              </div>
              <ChevronDown className="size-4 text-muted-foreground -rotate-90" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
