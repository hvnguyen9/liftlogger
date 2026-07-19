import { cache } from "react";
import { prisma } from "./prisma";

export type WeightUnit = "lb" | "kg";

export type Preferences = {
  name: string | null;
  email: string | null;
  weightUnit: WeightUnit;
  timezone: string;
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

  let resolved = prefs;
  if (!resolved) {
    resolved = await prisma.userPreferences.create({ data: { userId } });
  }

  return {
    name: user?.name ?? null,
    email: user?.email ?? null,
    weightUnit: (resolved.weightUnit as WeightUnit) === "kg" ? "kg" : "lb",
    timezone: resolved.timezone,
  };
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
