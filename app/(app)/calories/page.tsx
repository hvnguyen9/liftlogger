import Link from "next/link";
import { Settings } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLatestBodyWeightLb, getOrCreatePreferences } from "@/lib/preferences";
import { todayInTz } from "@/lib/dates";
import { computeTdee, dailyCalorieTarget } from "@/lib/tdee";
import { Card } from "@/components/ui/card";
import { CaloriesClient } from "./calories-client";

export default async function CaloriesPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const prefs = await getOrCreatePreferences(session.user.id);
  const latestWeightLb = await getLatestBodyWeightLb(session.user.id);
  const today = todayInTz(prefs.timezone);

  const todayEntries = await prisma.calorieEntry.findMany({
    where: { userId: session.user.id, date: today },
    orderBy: { createdAt: "desc" },
  });

  const tdeeKcal = computeTdee(prefs, latestWeightLb);
  const target = dailyCalorieTarget(prefs, latestWeightLb);

  const profileComplete = !!tdeeKcal;

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto pb-24 md:pb-12">
      <header className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Calories</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track today's intake against your TDEE.
        </p>
      </header>

      {!profileComplete && (
        <Card className="p-5 mb-4 border-primary/30 bg-primary/[0.05]">
          <div className="font-semibold mb-1">Finish your profile to enable TDEE</div>
          <p className="text-sm text-muted-foreground mb-3">
            We need your sex, birth year, height, activity level, and a recent body-weight entry to
            compute your Total Daily Energy Expenditure.
          </p>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <Settings className="size-4" /> Open profile
          </Link>
        </Card>
      )}

      <CaloriesClient
        initial={todayEntries.map((e) => ({
          id: e.id,
          calories: e.calories,
          label: e.label,
          createdAt: e.createdAt.toISOString(),
        }))}
        target={target}
        tdeeKcal={tdeeKcal}
        explicitGoal={prefs.dailyCalorieGoal}
        date={today}
      />
    </div>
  );
}
