"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Play, Search, Trash2, X } from "lucide-react";
import type { Exercise } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type Item = {
  id: string;
  exercise: {
    id: string;
    name: string;
    muscleGroup: string;
    equipment: string;
  };
  targetSets: number | null;
  targetReps: string | null;
  notes: string | null;
};

const MUSCLE_LABEL: Record<string, string> = {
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

export function TemplateDetailClient({
  templateId,
  initialItems,
  exercises,
  isOwner,
}: {
  templateId: string;
  initialItems: Item[];
  exercises: Exercise[];
  isOwner: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>(initialItems);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [starting, setStarting] = useState(false);

  async function addItem(exerciseId: string) {
    setPickerOpen(false);
    const res = await fetch(`/api/templates/${templateId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId, targetSets: 3, targetReps: "8-10" }),
    });
    if (!res.ok) return;
    const { item } = await res.json();
    setItems((arr) => [
      ...arr,
      {
        id: item.id,
        exercise: {
          id: item.exercise.id,
          name: item.exercise.name,
          muscleGroup: item.exercise.muscleGroup,
          equipment: item.exercise.equipment,
        },
        targetSets: item.targetSets,
        targetReps: item.targetReps,
        notes: item.notes,
      },
    ]);
  }

  async function removeItem(id: string) {
    if (!confirm("Remove this exercise from the template?")) return;
    const res = await fetch(`/api/template-items/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setItems((arr) => arr.filter((x) => x.id !== id));
  }

  async function startWorkout() {
    setStarting(true);
    router.push(`/workouts/new?template=${templateId}`);
  }

  return (
    <div className="space-y-3">
      <Button
        size="lg"
        className="w-full h-12 text-base"
        onClick={startWorkout}
        disabled={items.length === 0 || starting}
      >
        <Play className="size-5" /> Start workout from this template
      </Button>

      {items.length === 0 ? (
        <Card className="p-10 text-center">
          <h3 className="font-semibold">No exercises yet</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            {isOwner
              ? "Add some exercises to make this template usable."
              : "This template is empty."}
          </p>
          {isOwner && (
            <Button onClick={() => setPickerOpen(true)}>
              <Plus className="size-4" /> Add exercise
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <Card key={item.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="size-7 rounded-md bg-accent text-muted-foreground grid place-items-center text-xs font-mono shrink-0 mt-0.5">
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold">{item.exercise.name}</div>
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span>{MUSCLE_LABEL[item.exercise.muscleGroup] ?? item.exercise.muscleGroup}</span>
                    {item.targetSets && item.targetReps && (
                      <Badge variant="secondary">
                        {item.targetSets} × {item.targetReps}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              {isOwner && (
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-muted-foreground hover:text-destructive p-1"
                  aria-label="Remove"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </Card>
          ))}
        </div>
      )}

      {isOwner && items.length > 0 && (
        <Button
          variant="outline"
          size="lg"
          className="w-full h-12"
          onClick={() => setPickerOpen(true)}
        >
          <Plus className="size-5" /> Add exercise
        </Button>
      )}

      {pickerOpen && (
        <ExercisePicker
          exercises={exercises.filter((e) => !items.find((i) => i.exercise.id === e.id))}
          onPick={(e) => addItem(e.id)}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}

function ExercisePicker({
  exercises,
  onPick,
  onClose,
}: {
  exercises: Exercise[];
  onPick: (e: Exercise) => void;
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

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-end md:place-items-center">
      <div className="w-full md:max-w-lg md:rounded-xl bg-card border-t md:border border-border md:m-4 max-h-[85vh] flex flex-col rounded-t-2xl">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-semibold">Add exercise</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">
            <X className="size-5" />
          </button>
        </div>
        <div className="p-3 border-b border-border">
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
        <div className="overflow-y-auto flex-1 p-2">
          {filtered.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-8">No matches.</div>
          )}
          {filtered.map((e) => (
            <button
              key={e.id}
              onClick={() => onPick(e)}
              className="w-full text-left px-3 py-3 rounded-md hover:bg-accent active:bg-accent/80"
            >
              <div className="font-medium">{e.name}</div>
              <div className="text-xs text-muted-foreground">
                {MUSCLE_LABEL[e.muscleGroup] ?? e.muscleGroup} · {e.equipment.toLowerCase()}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
