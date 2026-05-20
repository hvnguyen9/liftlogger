import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Epley formula — estimated 1-rep max */
export function estimatedOneRepMax(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export function formatWeight(weight: number, unit: "lb" | "kg" = "lb"): string {
  const rounded = Math.round(weight * 10) / 10;
  return `${rounded.toString().replace(/\.0$/, "")} ${unit}`;
}

export function formatVolume(volume: number): string {
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}k`;
  return Math.round(volume).toString();
}
