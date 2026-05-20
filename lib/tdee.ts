import { LB_TO_KG } from "./units";

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; description: string }[] = [
  { value: "sedentary", label: "Sedentary", description: "Little or no exercise; desk job." },
  { value: "light", label: "Light", description: "Light exercise 1–3 days / week." },
  { value: "moderate", label: "Moderate", description: "Moderate exercise 3–5 days / week." },
  { value: "active", label: "Active", description: "Hard exercise 6–7 days / week." },
  { value: "very_active", label: "Very Active", description: "Very hard exercise + physical job." },
];

const MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export type TdeeInputs = {
  sex: "male" | "female";
  weightLb: number;
  heightCm: number;
  birthYear: number;
  activity: ActivityLevel;
  asOfDate?: Date;
};

export function ageFromBirthYear(birthYear: number, asOf = new Date()): number {
  return Math.max(0, asOf.getFullYear() - birthYear);
}

/** Mifflin-St Jeor BMR (kcal/day). */
export function bmr({
  sex,
  weightLb,
  heightCm,
  birthYear,
  asOfDate,
}: Omit<TdeeInputs, "activity">): number {
  const weightKg = weightLb * LB_TO_KG;
  const age = ageFromBirthYear(birthYear, asOfDate);
  const sBase = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "male" ? sBase + 5 : sBase - 161;
}

export function tdee(inputs: TdeeInputs): number {
  return Math.round(bmr(inputs) * MULTIPLIERS[inputs.activity]);
}

export type TdeeProfile = {
  sex: string | null;
  birthYear: number | null;
  heightCm: number | null;
  activityLevel: string | null;
  dailyCalorieGoal: number | null;
};

/** Returns TDEE if all inputs are present, otherwise null. */
export function computeTdee(
  profile: TdeeProfile,
  latestWeightLb: number | null
): number | null {
  if (!profile.sex || !profile.birthYear || !profile.heightCm || !profile.activityLevel) return null;
  if (latestWeightLb == null) return null;
  if (profile.sex !== "male" && profile.sex !== "female") return null;
  const lvl = profile.activityLevel as ActivityLevel;
  if (!(lvl in MULTIPLIERS)) return null;
  return tdee({
    sex: profile.sex,
    weightLb: latestWeightLb,
    heightCm: profile.heightCm,
    birthYear: profile.birthYear,
    activity: lvl,
  });
}

/** The user's effective daily calorie target: explicit goal if set, else computed TDEE. */
export function dailyCalorieTarget(
  profile: TdeeProfile,
  latestWeightLb: number | null
): number | null {
  if (profile.dailyCalorieGoal && profile.dailyCalorieGoal > 0) return profile.dailyCalorieGoal;
  return computeTdee(profile, latestWeightLb);
}
