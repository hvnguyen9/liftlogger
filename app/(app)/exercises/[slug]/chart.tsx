"use client";

import { format } from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Point = {
  sessionId: string;
  date: number;
  weight: number;
  reps: number;
  oneRm: number;
};

export function ExerciseHistoryChart({ points, unit }: { points: Point[]; unit: "lb" | "kg" }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="oneRmFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.78 0.15 205)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="oklch(0.78 0.15 205)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.34 0.022 250)" />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => format(new Date(v), "MMM d")}
            tick={{ fontSize: 11, fill: "oklch(0.72 0.013 250)" }}
            stroke="oklch(0.34 0.022 250)"
          />
          <YAxis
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
            formatter={(value, _name, item) => {
              const p = item?.payload as Point | undefined;
              const top = p ? ` (top: ${p.weight}×${p.reps})` : "";
              return [`${value} ${unit}${top}`, "Est. 1RM"];
            }}
          />
          <Area
            type="monotone"
            dataKey="oneRm"
            stroke="oklch(0.78 0.15 205)"
            strokeWidth={2}
            fill="url(#oneRmFill)"
            dot={{ r: 3, fill: "oklch(0.78 0.15 205)", stroke: "transparent" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
