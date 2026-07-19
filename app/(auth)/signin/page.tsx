"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// NextAuth redirects back here with ?error=… when a magic link fails.
const AUTH_ERRORS: Record<string, string> = {
  Verification:
    "That sign-in link is invalid or was already used. Enter your email to get a fresh one.",
  AccessDenied: "That email isn't allowed to sign in.",
  Configuration: "Sign-in is misconfigured on the server. Try again later.",
};

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}

function SignInForm() {
  const searchParams = useSearchParams();
  const authError = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    authError ? (AUTH_ERRORS[authError] ?? "Could not sign you in. Try again.") : null
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await signIn("email", { email, redirect: false, callbackUrl: "/dashboard" });
      if (res?.error) {
        setError("Could not send sign-in link. Try again.");
      } else {
        window.location.href = "/verify-request";
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-12 overflow-hidden">
      {/* Subtle cyan glow accent — never blocks content */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 size-[420px] rounded-full bg-primary/20 blur-3xl"
      />

      <div className="relative w-full max-w-sm flex flex-col items-center">
        {/* Brand mark */}
        <div className="size-14 rounded-2xl bg-primary text-primary-foreground grid place-items-center shadow-lg shadow-primary/20 mb-5">
          <Dumbbell className="size-7" strokeWidth={2.5} />
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-center">Lift Logger</h1>
        <p className="text-sm text-muted-foreground text-center mt-1.5 mb-10">
          Progressive overload, logged.
        </p>

        {/* Form */}
        <form onSubmit={onSubmit} className="w-full space-y-3">
          <Input
            type="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
            autoComplete="email"
            className="h-12 text-center text-base"
            aria-label="Email"
          />
          <Button type="submit" className="w-full h-12 text-base" disabled={submitting}>
            {submitting ? "Sending link..." : "Send sign-in link"}
          </Button>
          {error && <p className="text-sm text-destructive text-center">{error}</p>}
        </form>

        <p className="text-xs text-muted-foreground text-center mt-8 max-w-[260px]">
          We&rsquo;ll email you a one-tap link. No password to remember.
        </p>
      </div>
    </div>
  );
}
