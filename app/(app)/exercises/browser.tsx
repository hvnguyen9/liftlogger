"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Exercise } from "@prisma/client";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const MUSCLES = [
  "All",
  "CHEST",
  "BACK",
  "SHOULDERS",
  "BICEPS",
  "TRICEPS",
  "QUADS",
  "HAMSTRINGS",
  "GLUTES",
  "CALVES",
  "CORE",
  "FOREARMS",
  "FULL_BODY",
] as const;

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
  All: "All",
};

export function ExerciseBrowser({ exercises }: { exercises: Exercise[] }) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<(typeof MUSCLES)[number]>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((e) => {
      const matchesMuscle = muscle === "All" || e.muscleGroup === muscle;
      const matchesQuery =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.equipment.toLowerCase().includes(q);
      return matchesMuscle && matchesQuery;
    });
  }, [exercises, query, muscle]);

  return (
    <>
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search exercises…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {MUSCLES.map((m) => (
          <button
            key={m}
            onClick={() => setMuscle(m)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium border transition-colors",
              muscle === m
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
            )}
          >
            {LABEL[m] ?? m}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">No exercises match.</Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {filtered.map((e) => (
            <Link key={e.id} href={`/exercises/${e.slug}`}>
              <Card className="p-4 hover:bg-accent/30 transition-colors h-full">
                <div className="font-medium mb-1">{e.name}</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">{LABEL[e.muscleGroup] ?? e.muscleGroup}</Badge>
                  <Badge variant="outline">{e.equipment.toLowerCase()}</Badge>
                  {e.isCompound && <Badge variant="muted">compound</Badge>}
                  {e.ownerId && <Badge variant="muted">custom</Badge>}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
