import { cache } from "react";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import EmailProvider from "next-auth/providers/email";
import { prisma } from "./prisma";
import { FROM_EMAIL, resend } from "./resend";

function getAllowedEmails(): string[] {
  return (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  session: { strategy: "database", maxAge: 60 * 60 * 24 * 365 },
  pages: {
    signIn: "/signin",
    verifyRequest: "/verify-request",
    error: "/signin",
  },
  providers: [
    EmailProvider({
      from: FROM_EMAIL,
      maxAge: 60 * 60 * 24,
      async sendVerificationRequest({ identifier, url }) {
        // Email the interstitial /signin/confirm page instead of the raw
        // verification URL. The verification token is single-use, and email
        // security scanners (Gmail, Outlook SafeLinks, …) prefetch links —
        // consuming the token before the user ever clicks. The interstitial
        // only hits the consuming endpoint on an explicit button press.
        const confirmUrl = new URL("/signin/confirm", url);
        confirmUrl.searchParams.set("url", url);
        if (!resend) {
          // Dev fallback: log magic link to the server console.
          console.log(`\n🔗 Magic sign-in link for ${identifier}:\n${confirmUrl.toString()}\n`);
          return;
        }
        const { error } = await resend.emails.send({
          from: FROM_EMAIL,
          to: identifier,
          subject: "Your Lift Logger sign-in link",
          html: signInEmailHtml({ url: confirmUrl.toString(), email: identifier }),
        });
        if (error) {
          throw new Error(`Resend email failed: ${error.message ?? error.name}`);
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      const allowlist = getAllowedEmails();
      if (allowlist.length === 0) return true;
      return !!user.email && allowlist.includes(user.email.toLowerCase());
    },
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
  },
};

// Memoized per request so the layout + page don't each re-run the DB session
// lookup on every navigation.
export const auth = cache(function auth() {
  return getServerSession(authOptions);
});

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("UNAUTHENTICATED");
  return session.user as { id: string; email: string; name?: string | null };
}

function signInEmailHtml({ url, email }: { url: string; email: string }) {
  return `<!doctype html>
<html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0a0a0a;color:#fafafa;margin:0;padding:32px;">
  <div style="max-width:480px;margin:0 auto;background:#171717;border-radius:12px;padding:32px;border:1px solid #262626;">
    <h1 style="margin:0 0 8px;font-size:24px;color:#22d3ee;">Lift Logger</h1>
    <p style="margin:0 0 24px;color:#a3a3a3;font-size:14px;">Signing in as ${email}</p>
    <a href="${url}" style="display:inline-block;padding:12px 24px;background:#0891b2;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Sign in</a>
    <p style="margin:24px 0 0;color:#737373;font-size:12px;">This link expires in 24 hours. If you didn't request it, you can ignore this email.</p>
  </div>
</body></html>`;
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}
