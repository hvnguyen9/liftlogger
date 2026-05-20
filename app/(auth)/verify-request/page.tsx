import Link from "next/link";
import { Mail } from "lucide-react";

export default function VerifyRequestPage() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-12 overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 size-[420px] rounded-full bg-primary/20 blur-3xl"
      />

      <div className="relative w-full max-w-sm flex flex-col items-center text-center">
        <div className="size-14 rounded-2xl bg-primary/15 text-primary grid place-items-center mb-5">
          <Mail className="size-7" strokeWidth={2.5} />
        </div>

        <h1 className="text-3xl font-bold tracking-tight">Check your email</h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-[280px]">
          We sent you a one-tap sign-in link. Click it to continue.
        </p>

        <Link
          href="/signin"
          className="text-sm text-primary hover:underline mt-8 underline-offset-4"
        >
          Use a different email
        </Link>
      </div>
    </div>
  );
}
