import Link from "next/link";
import { ChevronRight, Dumbbell, LayoutTemplate } from "lucide-react";
import { auth } from "@/lib/auth";
import { getOrCreatePreferences } from "@/lib/preferences";
import { Card } from "@/components/ui/card";
import { ProfileForm } from "./profile-form";
import { SignOutButton } from "./sign-out-button";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) return null;
  const preferences = await getOrCreatePreferences(session.user.id!);

  const initials = (preferences.name || preferences.email || "?")
    .split(/[\s@]/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto pb-24 md:pb-12">
      {/* Identity header */}
      <Card className="p-5 mb-4">
        <div className="flex items-center gap-4">
          <div className="size-16 rounded-full bg-primary/15 text-primary grid place-items-center text-xl font-bold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight truncate">
              {preferences.name || "Add your name"}
            </h1>
            <div className="text-sm text-muted-foreground truncate">{preferences.email}</div>
          </div>
        </div>
      </Card>

      {/* Training quick-links */}
      <section className="mb-6">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          Training
        </h2>
        <div className="space-y-2">
          <ProfileLink
            href="/templates"
            icon={<LayoutTemplate className="size-5" />}
            title="Templates"
            desc="Built-in programs + your saved routines."
          />
          <ProfileLink
            href="/exercises"
            icon={<Dumbbell className="size-5" />}
            title="Exercise library"
            desc="Browse the seeded lifts or add your own."
          />
        </div>
      </section>

      {/* Edit form */}
      <section className="mb-6">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          Edit profile
        </h2>
        <ProfileForm initial={preferences} />
      </section>

      {/* Sign out */}
      <SignOutButton />
    </div>
  );
}

function ProfileLink({
  href,
  icon,
  title,
  desc,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Link href={href}>
      <Card className="p-4 flex items-center justify-between hover:bg-accent/40 transition-colors">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-lg bg-accent grid place-items-center text-primary">
            {icon}
          </div>
          <div>
            <div className="font-semibold leading-tight">{title}</div>
            <div className="text-xs text-muted-foreground">{desc}</div>
          </div>
        </div>
        <ChevronRight className="size-5 text-muted-foreground" />
      </Card>
    </Link>
  );
}
