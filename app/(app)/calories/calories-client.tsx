"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Flame, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Entry = { id: string; calories: number; label: string | null; createdAt: string };

const QUICK = [200, 300, 500, 700];

export function CaloriesClient({
  initial,
  target,
  tdeeKcal,
  explicitGoal,
  date,
}: {
  initial: Entry[];
  target: number | null;
  tdeeKcal: number | null;
  explicitGoal: number | null;
  date: string;
}) {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>(initial);
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const total = useMemo(() => entries.reduce((acc, e) => acc + e.calories, 0), [entries]);
  const remaining = target ? target - total : null;
  const percent = target ? Math.min(100, (total / target) * 100) : 0;

  async function add(value: number, lbl?: string) {
    if (!value || value <= 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/calories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ calories: value, label: lbl?.trim() || null, date }),
      });
      if (!res.ok) return;
      const { entry } = (await res.json()) as { entry: Entry };
      setEntries((arr) => [entry, ...arr]);
      setAmount("");
      setLabel("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const v = parseInt(amount, 10);
    if (!isFinite(v) || v <= 0) return;
    await add(v, label || undefined);
  }

  async function deleteEntry(id: string) {
    const res = await fetch(`/api/calories/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setEntries((arr) => arr.filter((e) => e.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {/* Today summary */}
      <Card className="p-5">
        <div className="flex items-end justify-between mb-3">
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">
              Today · {format(new Date(date + "T12:00:00"), "EEE, MMM d")}
            </div>
            <div className="font-bold text-4xl tabular-nums mt-1">
              {total.toLocaleString()}
              <span className="text-lg text-muted-foreground ml-1.5">kcal</span>
            </div>
          </div>
          {target ? (
            <div className="text-right">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">
                {explicitGoal ? "Goal" : "TDEE"}
              </div>
              <div className="font-mono font-semibold tabular-nums text-lg">
                {target.toLocaleString()}
              </div>
              {tdeeKcal && explicitGoal && (
                <div className="text-[10px] text-muted-foreground">
                  TDEE est. {tdeeKcal.toLocaleString()}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {target ? (
          <>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all",
                  total > target ? "bg-destructive" : "bg-primary"
                )}
                style={{ width: `${Math.min(100, percent)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
              <span>{percent.toFixed(0)}% of target</span>
              <span
                className={cn(
                  "font-medium tabular-nums",
                  remaining !== null && remaining < 0 && "text-destructive"
                )}
              >
                {remaining !== null && remaining >= 0
                  ? `${remaining.toLocaleString()} remaining`
                  : `${Math.abs(remaining ?? 0).toLocaleString()} over`}
              </span>
            </div>
          </>
        ) : (
          <div className="text-xs text-muted-foreground">
            Set up your profile to see remaining calories vs your TDEE.
          </div>
        )}
      </Card>

      {/* Quick add */}
      <Card className="p-5">
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">
                Calories (kcal)
              </div>
              <Input
                inputMode="numeric"
                type="number"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="h-12 text-lg font-mono tabular-nums text-center"
              />
            </div>
            <div className="flex-1">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">
                Label (optional)
              </div>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="breakfast"
                className="h-12"
              />
            </div>
            <Button type="submit" size="lg" className="h-12 px-5" disabled={!amount || submitting}>
              <Plus className="size-5" /> Log
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => add(v)}
                disabled={submitting}
                className="text-xs font-mono px-2.5 py-1.5 rounded-md bg-accent text-foreground hover:bg-accent/80 disabled:opacity-50 tabular-nums"
              >
                +{v}
              </button>
            ))}
          </div>
        </form>
      </Card>

      {/* Entries */}
      <Card className="p-5">
        <div className="font-semibold mb-3">Today's entries</div>
        {entries.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">
            Nothing logged yet today.
          </div>
        ) : (
          <div className="space-y-1 -mx-2">
            {entries.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-accent/30"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-8 rounded-full bg-primary/15 text-primary grid place-items-center shrink-0">
                    <Flame className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono tabular-nums font-semibold">
                      {e.calories.toLocaleString()}
                      <span className="text-xs text-muted-foreground ml-1">kcal</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {e.label || format(new Date(e.createdAt), "h:mm a")}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => deleteEntry(e.id)}
                  className="text-muted-foreground hover:text-destructive p-1"
                  aria-label="Delete entry"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
