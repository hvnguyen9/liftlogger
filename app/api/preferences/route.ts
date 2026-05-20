import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreatePreferences } from "@/lib/preferences";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const prefs = await getOrCreatePreferences(session.user.id);
  return NextResponse.json({ preferences: prefs });
}

const PatchSchema = z.object({
  name: z.string().trim().max(80).optional().nullable(),
  weightUnit: z.enum(["lb", "kg"]).optional(),
  timezone: z.string().min(1).max(64).optional(),
  sex: z.enum(["male", "female"]).nullable().optional(),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).nullable().optional(),
  heightCm: z.number().min(50).max(280).nullable().optional(),
  activityLevel: z
    .enum(["sedentary", "light", "moderate", "active", "very_active"])
    .nullable()
    .optional(),
  dailyCalorieGoal: z.number().int().min(0).max(20000).nullable().optional(),
});

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT", issues: parsed.error.flatten() }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    if (parsed.data.name !== undefined) {
      await tx.user.update({
        where: { id: session.user.id },
        data: { name: parsed.data.name?.trim() || null },
      });
    }
    const prefsFields = {
      weightUnit: parsed.data.weightUnit,
      timezone: parsed.data.timezone,
      sex: parsed.data.sex,
      birthYear: parsed.data.birthYear,
      heightCm: parsed.data.heightCm,
      activityLevel: parsed.data.activityLevel,
      dailyCalorieGoal: parsed.data.dailyCalorieGoal,
    };
    const hasPrefChange = Object.values(prefsFields).some((v) => v !== undefined);
    if (hasPrefChange) {
      await tx.userPreferences.upsert({
        where: { userId: session.user.id },
        create: {
          userId: session.user.id,
          weightUnit: parsed.data.weightUnit ?? "lb",
          timezone: parsed.data.timezone ?? "America/Los_Angeles",
          sex: parsed.data.sex ?? null,
          birthYear: parsed.data.birthYear ?? null,
          heightCm: parsed.data.heightCm ?? null,
          activityLevel: parsed.data.activityLevel ?? null,
          dailyCalorieGoal: parsed.data.dailyCalorieGoal ?? null,
        },
        update: prefsFields,
      });
    }
  });

  const updated = await getOrCreatePreferences(session.user.id);
  return NextResponse.json({ preferences: updated });
}
