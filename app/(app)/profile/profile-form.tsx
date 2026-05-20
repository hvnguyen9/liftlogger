"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePreferences } from "@/components/preferences-provider";
import { TIMEZONES, type Preferences, type WeightUnit } from "@/lib/preferences";
import { ACTIVITY_LEVELS, computeTdee, type ActivityLevel } from "@/lib/tdee";
import { IN_TO_CM } from "@/lib/units";
import { cn } from "@/lib/utils";

export function ProfileForm({
  initial,
  latestWeightLb,
}: {
  initial: Preferences;
  latestWeightLb: number | null;
}) {
  const router = useRouter();
  const { setPreferences } = usePreferences();
  const [name, setName] = useState(initial.name ?? "");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(initial.weightUnit);
  const [timezone, setTimezone] = useState(initial.timezone);

  // TDEE inputs
  const [sex, setSex] = useState<string | null>(initial.sex);
  const [birthYear, setBirthYear] = useState(initial.birthYear?.toString() ?? "");

  // Height: stored canonical cm; show as cm or ft+in based on unit
  const initialFeet = initial.heightCm
    ? Math.floor((initial.heightCm * 0.393701) / 12)
    : "";
  const initialInches = initial.heightCm
    ? Math.round(initial.heightCm * 0.393701 - Math.floor((initial.heightCm * 0.393701) / 12) * 12)
    : "";
  const [heightCm, setHeightCm] = useState(initial.heightCm?.toFixed(0) ?? "");
  const [heightFt, setHeightFt] = useState(initialFeet === "" ? "" : initialFeet.toString());
  const [heightIn, setHeightIn] = useState(initialInches === "" ? "" : initialInches.toString());

  const [activityLevel, setActivityLevel] = useState<string | null>(initial.activityLevel);
  const [goal, setGoal] = useState(initial.dailyCalorieGoal?.toString() ?? "");

  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const computedHeightCm = useMemo(() => {
    if (weightUnit === "kg") {
      const v = parseFloat(heightCm);
      return isFinite(v) && v > 0 ? v : null;
    }
    const ft = parseInt(heightFt, 10);
    const inch = parseInt(heightIn, 10);
    if (!isFinite(ft) && !isFinite(inch)) return null;
    const totalInches = (isFinite(ft) ? ft : 0) * 12 + (isFinite(inch) ? inch : 0);
    return totalInches > 0 ? totalInches * IN_TO_CM : null;
  }, [weightUnit, heightCm, heightFt, heightIn]);

  const projectedTdee = useMemo(() => {
    return computeTdee(
      {
        sex,
        birthYear: birthYear ? parseInt(birthYear, 10) : null,
        heightCm: computedHeightCm,
        activityLevel,
        dailyCalorieGoal: null,
      },
      latestWeightLb
    );
  }, [sex, birthYear, computedHeightCm, activityLevel, latestWeightLb]);

  const dirty =
    (name || "") !== (initial.name ?? "") ||
    weightUnit !== initial.weightUnit ||
    timezone !== initial.timezone ||
    sex !== initial.sex ||
    (birthYear ? parseInt(birthYear, 10) : null) !== initial.birthYear ||
    Math.round(computedHeightCm ?? -1) !== Math.round(initial.heightCm ?? -1) ||
    activityLevel !== initial.activityLevel ||
    (goal ? parseInt(goal, 10) : null) !== initial.dailyCalorieGoal;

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
          sex: sex || null,
          birthYear: birthYear ? parseInt(birthYear, 10) : null,
          heightCm: computedHeightCm,
          activityLevel: activityLevel || null,
          dailyCalorieGoal: goal ? parseInt(goal, 10) : null,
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
      {/* Profile */}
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

      {/* TDEE */}
      <Card className="p-5 space-y-5">
        <div>
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            TDEE inputs
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Used to estimate your Total Daily Energy Expenditure (Mifflin-St Jeor). Your latest
            body-weight entry is also used.
          </div>
        </div>

        <div className="space-y-2">
          <Label>Sex</Label>
          <div className="grid grid-cols-2 gap-2">
            {(["male", "female"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSex(s)}
                className={cn(
                  "h-11 rounded-md border font-medium text-sm transition-colors capitalize",
                  sex === s
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground hover:border-foreground/30"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="birthYear">Birth year</Label>
            <Input
              id="birthYear"
              inputMode="numeric"
              type="number"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              placeholder="1990"
              className="h-11"
            />
          </div>
          {weightUnit === "kg" ? (
            <div className="space-y-2">
              <Label htmlFor="heightCm">Height (cm)</Label>
              <Input
                id="heightCm"
                inputMode="numeric"
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="178"
                className="h-11"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Height</Label>
              <div className="flex gap-2">
                <Input
                  inputMode="numeric"
                  type="number"
                  value={heightFt}
                  onChange={(e) => setHeightFt(e.target.value)}
                  placeholder="5"
                  aria-label="Feet"
                  className="h-11 flex-1"
                />
                <span className="self-center text-sm text-muted-foreground">ft</span>
                <Input
                  inputMode="numeric"
                  type="number"
                  value={heightIn}
                  onChange={(e) => setHeightIn(e.target.value)}
                  placeholder="10"
                  aria-label="Inches"
                  className="h-11 flex-1"
                />
                <span className="self-center text-sm text-muted-foreground">in</span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>Activity level</Label>
          <div className="space-y-1.5">
            {ACTIVITY_LEVELS.map((lvl) => (
              <button
                key={lvl.value}
                type="button"
                onClick={() => setActivityLevel(lvl.value)}
                className={cn(
                  "w-full text-left rounded-md border p-3 transition-colors",
                  activityLevel === lvl.value
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:border-foreground/30"
                )}
              >
                <div
                  className={cn(
                    "font-medium text-sm",
                    activityLevel === lvl.value && "text-primary"
                  )}
                >
                  {lvl.label}
                </div>
                <div className="text-xs text-muted-foreground">{lvl.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="goal">Daily calorie goal (optional)</Label>
          <Input
            id="goal"
            inputMode="numeric"
            type="number"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Leave blank to use TDEE"
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">
            If you're cutting or bulking, set a target here. Otherwise the dashboard uses your
            computed TDEE.
          </p>
        </div>

        {projectedTdee && (
          <div className="rounded-md bg-primary/10 border border-primary/30 p-3 text-sm">
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Estimated TDEE</div>
            <div className="font-mono font-bold tabular-nums text-xl text-primary">
              {projectedTdee.toLocaleString()} <span className="text-sm">kcal/day</span>
            </div>
          </div>
        )}
        {!projectedTdee && (
          <div className="text-xs text-muted-foreground">
            {latestWeightLb == null
              ? "Log a body-weight entry to enable TDEE."
              : "Fill in all the fields above to see your TDEE estimate."}
          </div>
        )}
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
