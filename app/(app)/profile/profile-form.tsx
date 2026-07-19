"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePreferences } from "@/components/preferences-provider";
import { TIMEZONES, type Preferences, type WeightUnit } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export function ProfileForm({ initial }: { initial: Preferences }) {
  const router = useRouter();
  const { setPreferences } = usePreferences();
  const [name, setName] = useState(initial.name ?? "");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(initial.weightUnit);
  const [timezone, setTimezone] = useState(initial.timezone);

  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dirty =
    (name || "") !== (initial.name ?? "") ||
    weightUnit !== initial.weightUnit ||
    timezone !== initial.timezone;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || null,
          weightUnit,
          timezone,
        }),
      });
      if (!res.ok) {
        setError("Could not save changes.");
        return;
      }
      const { preferences } = (await res.json()) as { preferences: Preferences };
      setPreferences(preferences);
      setSavedAt(Date.now());
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Card className="p-5 space-y-5">
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Profile
        </div>
        <div className="space-y-2">
          <Label htmlFor="name">Display name</Label>
          <Input
            id="name"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label>Weight unit</Label>
          <div className="grid grid-cols-2 gap-2">
            {(["lb", "kg"] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setWeightUnit(u)}
                className={cn(
                  "h-11 rounded-md border font-medium text-sm transition-colors",
                  weightUnit === u
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground hover:border-foreground/30"
                )}
              >
                {u.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <select
            id="timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="text-xs text-muted-foreground">
          {error ? (
            <span className="text-destructive">{error}</span>
          ) : savedAt ? (
            <span className="text-primary inline-flex items-center gap-1">
              <Check className="size-3.5" /> Saved
            </span>
          ) : dirty ? (
            <span>Unsaved changes</span>
          ) : (
            <span>&nbsp;</span>
          )}
        </div>
        <Button type="submit" disabled={!dirty || saving}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
