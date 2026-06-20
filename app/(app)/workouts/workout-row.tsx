"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, isToday, isYesterday } from "date-fns";
import { ChevronRight, RotateCcw, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Props = {
  id: string;
  name: string | null;
  startedAt: Date;
  endedAt: Date | null;
  workingSetCount: number;
  uniqueExercises: number;
  volume: number;
  unit: "lb" | "kg";
};

function formatDate(d: Date) {
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "EEE, MMM d");
}

export function WorkoutRow({
  id,
  name,
  startedAt,
  endedAt,
  workingSetCount,
  uniqueExercises,
  volume,
  unit,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [hidden, setHidden] = useState(false);
  const active = !endedAt;

  function onRepeat(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    startTransition(() => router.push(`/workouts/new?from=${id}`));
  }

  async function onDelete(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const label = name || formatDate(startedAt);
    if (!confirm(`Delete "${label}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/workouts/${id}`, { method: "DELETE" });
    if (!res.ok) {
      alert("Could not delete workout.");
      return;
    }
    setHidden(true);
    startTransition(() => router.refresh());
  }

  if (hidden) return null;

  return (
    <Link href={`/workouts/${id}`}>
      <Card className="p-4 flex items-center justify-between hover:bg-accent/30 transition-colors group">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium truncate">{name || formatDate(startedAt)}</span>
            {active && <Badge variant="default">Active</Badge>}
          </div>
          <div className="text-xs text-muted-foreground">
            {format(startedAt, "MMM d, h:mm a")} · {uniqueExercises} exercises · {workingSetCount} sets ·{" "}
            {Math.round(volume).toLocaleString()} {unit}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!active && (
            <button
              onClick={onRepeat}
              disabled={pending}
              className="p-2 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 md:opacity-0 [@media(pointer:coarse)]:opacity-100 disabled:opacity-30"
              aria-label="Start a new workout from this one"
              title="Repeat this workout"
            >
              <RotateCcw className="size-4" />
            </button>
          )}
          <button
            onClick={onDelete}
            disabled={pending}
            className="p-2 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 md:opacity-0 [@media(pointer:coarse)]:opacity-100 disabled:opacity-30"
            aria-label="Delete workout"
          >
            <Trash2 className="size-4" />
          </button>
          <ChevronRight className="size-5 text-muted-foreground" />
        </div>
      </Card>
    </Link>
  );
}
