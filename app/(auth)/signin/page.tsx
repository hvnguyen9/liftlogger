"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="relative hidden md:flex flex-col justify-between p-10 bg-gradient-to-br from-primary/30 via-primary/10 to-transparent border-r border-border">
        <div className="flex items-center gap-2">
          <div className="size-9 rounded-md bg-primary text-primary-foreground grid place-items-center">
            <Dumbbell className="size-5" />
          </div>
          <div className="font-semibold text-lg">Lift Logger</div>
        </div>
        <div className="space-y-3">
          <h2 className="text-3xl font-semibold leading-tight">Progressive overload, logged.</h2>
          <p className="text-muted-foreground max-w-sm">
            Track every set. Watch the numbers climb. Stop guessing whether you're getting stronger.
          </p>
        </div>
        <div className="text-xs text-muted-foreground">© Lift Logger</div>
      </div>

      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
            <p className="text-sm text-muted-foreground">
              Enter your email and we'll send you a magic sign-in link.
            </p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Sending..." : "Send sign-in link"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
