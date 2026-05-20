import type { WeightUnit } from "./preferences";

export const LB_TO_KG = 0.453592;
export const KG_TO_LB = 2.20462;
export const CM_TO_IN = 0.393701;
export const IN_TO_CM = 2.54;

/** Round to N decimal places. */
export function round(n: number, decimals = 1): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

/** Convert canonical lb to the user's display unit. */
export function displayBodyWeight(lbValue: number, unit: WeightUnit): number {
  return unit === "kg" ? round(lbValue * LB_TO_KG, 1) : round(lbValue, 1);
}

/** Convert a user-entered weight (in their display unit) back to canonical lb. */
export function inputToCanonicalLb(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value * KG_TO_LB : value;
}

/** Format height for display. cm if user is in kg, ft/in if lb. */
export function displayHeight(heightCm: number, unit: WeightUnit): string {
  if (unit === "kg") return `${round(heightCm, 1)} cm`;
  const totalInches = heightCm * CM_TO_IN;
  const ft = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches - ft * 12);
  return `${ft}′${inches}″`;
}
