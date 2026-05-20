"use client";

import { createContext, useContext, useState, useCallback } from "react";
import type { Preferences, WeightUnit } from "@/lib/preferences";

type Ctx = {
  preferences: Preferences;
  setPreferences: (next: Preferences) => void;
  weightUnit: WeightUnit;
};

const PreferencesCtx = createContext<Ctx | null>(null);

export function PreferencesProvider({
  initial,
  children,
}: {
  initial: Preferences;
  children: React.ReactNode;
}) {
  const [preferences, setPreferences] = useState<Preferences>(initial);
  return (
    <PreferencesCtx.Provider
      value={{
        preferences,
        setPreferences,
        weightUnit: preferences.weightUnit,
      }}
    >
      {children}
    </PreferencesCtx.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesCtx);
  if (!ctx) {
    // Safe default for cases where the provider isn't mounted (e.g. unauth routes).
    return {
      preferences: {
        name: null,
        email: null,
        weightUnit: "lb" as WeightUnit,
        timezone: "America/Los_Angeles",
      },
      setPreferences: () => {},
      weightUnit: "lb" as WeightUnit,
    };
  }
  return ctx;
}

export function useWeightUnit(): WeightUnit {
  return usePreferences().weightUnit;
}
