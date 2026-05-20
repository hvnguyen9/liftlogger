import Link from "next/link";
import {
  ChevronRight,
  Dumbbell,
  Flame,
  LayoutTemplate,
  Scale,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getLatestBodyWeightLb, getOrCreatePreferences } from "@/lib/preferences";
import { displayBodyWeight, displayHeight } from "@/lib/units";
import { ageFromBirthYear, computeTdee, dailyCalorieTarget } from "@/lib/tdee";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "./profile-form";
import { SignOutButton } from "./sign-out-button";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) return null;
  const [preferences, latestWeightLb] = await Promise.all([
    getOrCreatePreferences(session.user.id!),
    getLatestBodyWeightLb(session.user.id!),
  ]);

  const tdee = computeTdee(preferences, latestWeightLb);
  const target = dailyCalorieTarget(preferences, latestWeightLb);
  const initials = (preferences.name || preferences.email || "?")
    .split(/[\s@]/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const age = preferences.birthYear ? ageFromBirthYear(preferences.birthYear) : null;

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto pb-24 md:pb-12">
      {/* Identity header */}
      <Card className="p-5 mb-4">
        <div className="flex items-center gap-4">
          <div className="size-16 rounded-full bg-primary/15 text-primary grid place-items-center text-xl font-bold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight truncate">
              {preferences.name || "Add your name"}
            </h1>
            <div className="text-sm text-muted-foreground truncate">{preferences.email}</div>
          </div>
        </div>

        {/* Quick body stats summary */}
        {(latestWeightLb !== null || age !== null || preferences.heightCm) && (
          <div className="grid grid-cols-3 gap-2 mt-5 pt-5 border-t border-border">
            <StatChip
              label="Weight"
              value={
                latestWeightLb !== null
                  ? `${displayBodyWeight(latestWeightLb, preferences.weightUnit)} ${preferences.weightUnit}`
                  : "—"
              }
            />
            <StatChip
              label="Height"
              value={
                preferences.heightCm ? displayHeight(preferences.heightCm, preferences.weightUnit) : "—"
              }
            />
            <StatChip label="Age" value={age !== null ? age.toString() : "—"} />
          </div>
        )}

        {tdee !== null && (
          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Daily target
              </div>
              <div className="font-mono font-bold tabular-nums text-2xl">
                {target?.toLocaleString()}{" "}
                <span className="text-sm text-muted-foreground">kcal</span>
              </div>
              {preferences.dailyCalorieGoal && (
                <div className="text-[11px] text-muted-foreground">
                  (TDEE est. {tdee.toLocaleString()})
                </div>
              )}
            </div>
            {preferences.activityLevel && (
              <Badge variant="secondary" className="capitalize">
                {preferences.activityLevel.replace("_", " ")}
              </Badge>
            )}
          </div>
        )}
      </Card>

      {/* Tracking quick-links */}
      <section className="mb-6">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          Tracking
        </h2>
        <div className="space-y-2">
          <ProfileLink
            href="/body"
            icon={<Scale className="size-5" />}
            title="Body weight"
            desc="Log weight, see your trend."
          />
          <ProfileLink
            href="/calories"
            icon={<Flame className="size-5" />}
            title="Calories"
            desc="Today's intake vs your TDEE."
          />
          <ProfileLink
            href="/templates"
            icon={<LayoutTemplate className="size-5" />}
            title="Templates"
            desc="Built-in programs + your saved routines."
          />
          <ProfileLink
            href="/exercises"
            icon={<Dumbbell className="size-5" />}
            title="Exercise library"
            desc="Browse the seeded lifts or add your own."
          />
        </div>
      </section>

      {/* Edit form */}
      <section className="mb-6">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          Edit profile
        </h2>
        <ProfileForm initial={preferences} latestWeightLb={latestWeightLb} />
      </section>

      {/* Sign out */}
      <SignOutButton />
    </div>
  );
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="font-mono font-semibold tabular-nums text-sm mt-0.5">{value}</div>
    </div>
  );
}

function ProfileLink({
  href,
  icon,
  title,
  desc,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Link href={href}>
      <Card className="p-4 flex items-center justify-between hover:bg-accent/40 transition-colors">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-lg bg-accent grid place-items-center text-primary">
            {icon}
          </div>
          <div>
            <div className="font-semibold leading-tight">{title}</div>
            <div className="text-xs text-muted-foreground">{desc}</div>
          </div>
        </div>
        <ChevronRight className="size-5 text-muted-foreground" />
      </Card>
    </Link>
  );
}
