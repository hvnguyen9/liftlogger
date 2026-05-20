import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getOrCreatePreferences } from "@/lib/preferences";
import { AppShell } from "@/components/app-shell";
import { PreferencesProvider } from "@/components/preferences-provider";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const preferences = await getOrCreatePreferences(session.user.id);
  return (
    <PreferencesProvider initial={preferences}>
      <AppShell user={{ name: preferences.name, email: preferences.email }}>{children}</AppShell>
    </PreferencesProvider>
  );
}
