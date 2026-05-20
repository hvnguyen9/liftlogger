"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Dumbbell, LayoutDashboard, ListChecks, LogOut, Plus, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/workouts", label: "Workouts", icon: ListChecks },
];

const MOBILE_NAV = [
  ...PRIMARY_NAV,
  { href: "/profile", label: "Profile", icon: UserIcon },
];

export function AppShell({
  user,
  children,
}: {
  user: { name?: string | null; email?: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const initials = (user.name || user.email || "?")
    .split(/[\s@]/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto h-14 px-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary text-primary-foreground grid place-items-center shadow-sm">
              <Dumbbell className="size-4" strokeWidth={2.5} />
            </div>
            <div className="font-bold tracking-tight text-lg">Lift Logger</div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
            {PRIMARY_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors",
                    active
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="relative flex items-center gap-2">
            <Link href="/workouts/new" className="hidden sm:block">
              <Button size="sm">
                <Plus className="size-4" /> Start
              </Button>
            </Link>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="size-9 rounded-full bg-accent text-foreground font-semibold text-sm grid place-items-center hover:ring-2 hover:ring-ring transition-shadow"
              aria-label="Open menu"
            >
              {initials}
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-2 z-40 min-w-56 rounded-xl border border-border bg-popover shadow-lg py-1.5">
                  <div className="px-3 py-2 border-b border-border mb-1">
                    <div className="text-xs text-muted-foreground">Signed in as</div>
                    <div className="text-sm font-medium truncate">{user.name || user.email}</div>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-accent/60"
                  >
                    <UserIcon className="size-4 text-muted-foreground" /> My profile
                  </Link>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      signOut({ callbackUrl: "/signin" });
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-accent/60 text-left"
                  >
                    <LogOut className="size-4 text-muted-foreground" /> Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-background/95 backdrop-blur-xl grid grid-cols-3 safe-bottom">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className={cn("size-5", active && "stroke-[2.5]")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Mobile floating Start button (only on workouts list / dashboard) */}
      {(pathname === "/dashboard" || pathname === "/workouts") && (
        <Link
          href="/workouts/new"
          className="md:hidden fixed bottom-20 right-4 z-30 size-14 rounded-full bg-primary text-primary-foreground shadow-lg grid place-items-center active:scale-95 transition-transform"
          aria-label="Start workout"
        >
          <Plus className="size-7" strokeWidth={2.5} />
        </Link>
      )}
    </div>
  );
}
