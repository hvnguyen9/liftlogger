import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreatePreferences } from "@/lib/preferences";
import { BodyWeightClient } from "./body-client";

export default async function BodyPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const prefs = await getOrCreatePreferences(session.user.id);
  const metrics = await prisma.bodyMetric.findMany({
    where: { userId: session.user.id },
    orderBy: { recordedAt: "desc" },
    take: 365,
  });

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <header className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Body weight</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Log your weight to track trend and feed your TDEE estimate.
        </p>
      </header>
      <BodyWeightClient
        initial={metrics.map((m) => ({
          id: m.id,
          weightLb: m.weightLb,
          recordedAt: m.recordedAt.toISOString(),
        }))}
        unit={prefs.weightUnit}
      />
    </div>
  );
}
