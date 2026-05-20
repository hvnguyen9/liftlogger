import Link from "next/link";
import { Mail } from "lucide-react";

export default function VerifyRequestPage() {
  return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="max-w-md text-center space-y-4">
        <div className="mx-auto size-14 rounded-full bg-primary/10 text-primary grid place-items-center">
          <Mail className="size-7" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
        <p className="text-muted-foreground">
          We sent you a sign-in link. Click it to continue. (Dev: link is in the server console.)
        </p>
        <Link href="/signin" className="text-sm text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
