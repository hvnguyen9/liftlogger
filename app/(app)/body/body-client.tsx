"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Plus, Trash2, TrendingDown, TrendingUp, Minus } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { WeightUnit } from "@/lib/preferences";
import { displayBodyWeight, round } from "@/lib/units";
import { cn } from "@/lib/utils";

type Metric = { id: string; weightLb: number; recordedAt: string };

export function BodyWeightClient({ initial, unit }: { initial: Metric[]; unit: WeightUnit }) {
  const router = useRouter();
  const [metrics, setMetrics] = useState<Metric[]>(initial);
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sorted = useMemo(
    () => [...metrics].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()),
    [metrics]
  );
  const latest = sorted[sorted.length - 1] ?? null;
  const sevenDaysAgo = Date.now() - 7 * 86400_000;
  const last7 = sorted.filter((m) => new Date(m.recordedAt).getTime() >= sevenDaysAgo);
  const previous = sorted[sorted.length - 2] ?? null;

  const trend7 = useMemo(() => {
    if (last7.length < 2) return null;
    const first = last7[0];
    const last = last7[last7.length - 1];
    const delta = last.weightLb - first.weightLb;
    return delta;
  }, [last7]);

  const chartPoints = sorted.map((m) => ({
    t: new Date(m.recordedAt).getTime(),
    w: round(displayBodyWeight(m.weightLb, unit), 1),
  }));

  async function logWeight(e: React.FormEvent) {
    e.preventDefault();
    const value = parseFloat(input);
    if (!isFinite(value) || value <= 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/body-metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weight: value }),
      });
      if (!res.ok) return;
      const { metric } = (await res.json()) as { metric: Metric };
      setMetrics((m) => [
        { id: metric.id, weightLb: metric.weightLb, recordedAt: metric.recordedAt },
        ...m,
      ]);
      setInput("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteMetric(id: string) {
    if (!confirm("Delete this entry?")) return;
    const res = await fetch(`/api/body-metrics/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setMetrics((m) => m.filter((x) => x.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {/* Quick log */}
      <Card className="p-5">
        <form onSubmit={logWeight} className="flex items-end gap-2">
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">
              Log weight ({unit})
            </div>
            <Input
              inputMode="decimal"
              type="number"
              step="0.1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={latest ? String(displayBodyWeight(latest.weightLb, unit)) : "0"}
              className="h-12 text-lg font-mono tabular-nums text-center"
            />
          </div>
          <Button type="submit" size="lg" className="h-12 px-5" disabled={!input || submitting}>
            <Plus className="size-5" /> Log
          </Button>
        </form>
      </Card>

      {/* Current weight + trend */}
      {latest && (
        <Card className="p-5">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Current</div>
              <div className="font-bold text-3xl tabular-nums mt-1">
                {displayBodyWeight(latest.weightLb, unit)}
                <span className="text-base text-muted-foreground ml-1.5">{unit}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {format(new Date(latest.recordedAt), "EEE, MMM d, h:mm a")}
              </div>
            </div>
            {trend7 !== null && (
              <TrendBadge deltaLb={trend7} unit={unit} label="7d" />
            )}
            {previous && trend7 === null && (
              <TrendBadge
                deltaLb={latest.weightLb - previous.weightLb}
                unit={unit}
                label="last"
              />
            )}
          </div>
        </Card>
      )}

      {/* Trend chart */}
      {chartPoints.length >= 2 && (
        <Card className="p-5">
          <div className="font-semibold mb-1">Trend</div>
          <div className="text-xs text-muted-foreground mb-3">{chartPoints.length} entries</div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartPoints} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="bwFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.78 0.15 205)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="oklch(0.78 0.15 205)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.34 0.022 250)" />
                <XAxis
                  dataKey="t"
                  tickFormatter={(v) => format(new Date(v), "MMM d")}
                  tick={{ fontSize: 11, fill: "oklch(0.72 0.013 250)" }}
                  stroke="oklch(0.34 0.022 250)"
                />
                <YAxis
                  domain={["dataMin - 1", "dataMax + 1"]}
                  tick={{ fontSize: 11, fill: "oklch(0.72 0.013 250)" }}
                  stroke="oklch(0.34 0.022 250)"
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    background: "oklch(0.26 0.015 250)",
                    border: "1px solid oklch(0.34 0.022 250)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  labelFormatter={(v) => format(new Date(v as number), "EEE, MMM d, yyyy")}
                  formatter={(value) => [`${value} ${unit}`, "Weight"]}
                />
                <Area
                  type="monotone"
                  dataKey="w"
                  stroke="oklch(0.78 0.15 205)"
                  strokeWidth={2}
                  fill="url(#bwFill)"
                  dot={{ r: 2.5, fill: "oklch(0.78 0.15 205)", stroke: "transparent" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* History list */}
      <Card className="p-5">
        <div className="font-semibold mb-3">History</div>
        {metrics.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">No entries yet.</div>
        ) : (
          <div className="space-y-1 -mx-2">
            {metrics.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-accent/30"
              >
                <div>
                  <div className="font-mono tabular-nums font-semibold">
                    {displayBodyWeight(m.weightLb, unit)}
                    <span className="text-xs text-muted-foreground ml-1">{unit}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {format(new Date(m.recordedAt), "EEE, MMM d, h:mm a")}
                  </div>
                </div>
                <button
                  onClick={() => deleteMetric(m.id)}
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

function TrendBadge({
  deltaLb,
  unit,
  label,
}: {
  deltaLb: number;
  unit: WeightUnit;
  label: string;
}) {
  const display = round(unit === "kg" ? deltaLb * 0.453592 : deltaLb, 1);
  const Icon = display > 0 ? TrendingUp : display < 0 ? TrendingDown : Minus;
  const color =
    display === 0
      ? "text-muted-foreground"
      : "text-foreground";
  return (
    <div className={cn("text-right", color)}>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="flex items-center gap-1 font-mono tabular-nums font-semibold">
        <Icon className="size-3.5" />
        {display > 0 ? "+" : ""}
        {display}
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}
