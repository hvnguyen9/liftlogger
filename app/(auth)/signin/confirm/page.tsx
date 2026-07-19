"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ConfirmSignInPage() {
  return (
    <Suspense>
      <ConfirmSignIn />
    </Suspense>
  );
}

function ConfirmSignIn() {
  const params = useSearchParams();
  const raw = params.get("url");

  // Reduce to a relative NextAuth callback path so this page can't be used as
  // an open redirect. Must not touch window here — this renders on the server
  // too, and a mismatch breaks hydration.
  const url = useMemo(() => {
    if (!raw) return null;
    try {
      const parsed = new URL(raw, "http://relative-base.invalid");
      if (parsed.pathname !== "/api/auth/callback/email") return null;
      return parsed.pathname + parsed.search;
    } catch {
      return null;
    }
  }, [raw]);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-12 overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 size-[420px] rounded-full bg-primary/20 blur-3xl"
      />

      <div className="relative w-full max-w-sm flex flex-col items-center">
        <div className="size-14 rounded-2xl bg-primary text-primary-foreground grid place-items-center shadow-lg shadow-primary/20 mb-5">
          <Dumbbell className="size-7" strokeWidth={2.5} />
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-center">Almost there</h1>
        <p className="text-sm text-muted-foreground text-center mt-1.5 mb-10">
          Tap the button below to finish signing in to Lift Logger.
        </p>

        {url ? (
          <Button
            className="w-full h-12 text-base"
            onClick={() => {
              window.location.href = url;
            }}
          >
            Sign in to Lift Logger
          </Button>
        ) : (
          <p className="text-sm text-destructive text-center">
            This sign-in link is malformed. Request a new one from the sign-in page.
          </p>
        )}
      </div>
    </div>
  );
}
