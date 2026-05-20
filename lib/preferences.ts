import { cache } from "react";
import { prisma } from "./prisma";
import type { UserPreferences } from "@prisma/client";

export type WeightUnit = "lb" | "kg";

export type Preferences = {
  name: string | null;
  email: string | null;
  weightUnit: WeightUnit;
  timezone: string;
  // TDEE profile (all nullable)
  sex: string | null;
  birthYear: number | null;
  heightCm: number | null;
  activityLevel: string | null;
  dailyCalorieGoal: number | null;
};

export const getOrCreatePreferences = cache(async function getOrCreatePreferences(
  userId: string
): Promise<Preferences> {
  const [user, prefs] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    }),
    prisma.userPreferences.findUnique({ where: { userId } }),
  ]);

  let resolved: UserPreferences | null = prefs;
  if (!resolved) {
    resolved = await prisma.userPreferences.create({ data: { userId } });
  }

  return {
    name: user?.name ?? null,
    email: user?.email ?? null,
    weightUnit: (resolved.weightUnit as WeightUnit) === "kg" ? "kg" : "lb",
    timezone: resolved.timezone,
    sex: resolved.sex ?? null,
    birthYear: resolved.birthYear ?? null,
    heightCm: resolved.heightCm ?? null,
    activityLevel: resolved.activityLevel ?? null,
    dailyCalorieGoal: resolved.dailyCalorieGoal ?? null,
  };
});

/** Latest body weight in canonical lb, or null if none recorded. */
export const getLatestBodyWeightLb = cache(async function getLatestBodyWeightLb(
  userId: string
): Promise<number | null> {
  const latest = await prisma.bodyMetric.findFirst({
    where: { userId },
    orderBy: { recordedAt: "desc" },
    select: { weightLb: true },
  });
  return latest?.weightLb ?? null;
});

// IANA tz subset for the simple picker. Full list is huge — these cover ~99% of users.
export const TIMEZONES: { value: string; label: string }[] = [
  { value: "America/Los_Angeles", label: "Pacific — Los Angeles" },
  { value: "America/Denver", label: "Mountain — Denver" },
  { value: "America/Phoenix", label: "Mountain (no DST) — Phoenix" },
  { value: "America/Chicago", label: "Central — Chicago" },
  { value: "America/New_York", label: "Eastern — New York" },
  { value: "America/Anchorage", label: "Alaska — Anchorage" },
  { value: "Pacific/Honolulu", label: "Hawaii — Honolulu" },
  { value: "America/Toronto", label: "Eastern — Toronto" },
  { value: "America/Vancouver", label: "Pacific — Vancouver" },
  { value: "America/Mexico_City", label: "Central — Mexico City" },
  { value: "America/Sao_Paulo", label: "Brazil — São Paulo" },
  { value: "Europe/London", label: "UK — London" },
  { value: "Europe/Dublin", label: "Ireland — Dublin" },
  { value: "Europe/Paris", label: "France — Paris" },
  { value: "Europe/Berlin", label: "Germany — Berlin" },
  { value: "Europe/Madrid", label: "Spain — Madrid" },
  { value: "Europe/Amsterdam", label: "Netherlands — Amsterdam" },
  { value: "Europe/Stockholm", label: "Sweden — Stockholm" },
  { value: "Europe/Athens", label: "Greece — Athens" },
  { value: "Asia/Dubai", label: "UAE — Dubai" },
  { value: "Asia/Kolkata", label: "India — Kolkata" },
  { value: "Asia/Singapore", label: "Singapore" },
  { value: "Asia/Hong_Kong", label: "Hong Kong" },
  { value: "Asia/Tokyo", label: "Japan — Tokyo" },
  { value: "Asia/Seoul", label: "Korea — Seoul" },
  { value: "Asia/Shanghai", label: "China — Shanghai" },
  { value: "Australia/Sydney", label: "Australia — Sydney" },
  { value: "Australia/Perth", label: "Australia — Perth" },
  { value: "Pacific/Auckland", label: "New Zealand — Auckland" },
  { value: "UTC", label: "UTC" },
];
