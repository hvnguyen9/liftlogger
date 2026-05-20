# Lift Logger

**Progressive overload, logged.** Track every set, watch your numbers climb. Personal strength-training tracker built solo-first.

## V1 — what works today

- Magic-link sign-in (Resend, with console fallback for local dev)
- Workout session logging — add exercises, log sets (weight × reps), finish session
- Exercise library (~60 seeded compound + isolation lifts, tagged by muscle group + equipment)
- Per-exercise history page with estimated-1RM progression chart (Epley) + PR stats
- Dashboard — weekly volume bars, PRs in the last 7 days, recent sessions
- Custom exercises (per-user, mixed in with seeded library)
- Mobile-friendly responsive shell (sidebar on desktop, bottom nav on mobile)

## Deferred backlog

1. Workout templates / programs (PPL, 5/3/1, Starting Strength)
2. Body weight + measurements tracking
3. Calorie + macro tracking (food DB integration)
4. Rest timer between sets
5. Exercise descriptions + video links
6. PWA install + offline workout logging
7. Wear OS / iOS Shortcut input

## Stack

Next.js 16 (App Router, Turbopack, React 19) · TypeScript strict · Prisma 6 · Railway PostgreSQL · NextAuth 4 (email magic-link via Resend) · Tailwind v4 · shadcn-style components (hand-rolled, orange primary, dark by default) · Recharts

## First-time setup

```bash
cp .env.example .env
# Fill in DATABASE_URL (Railway), NEXTAUTH_SECRET (`openssl rand -base64 32`),
# RESEND_API_KEY (optional — without it magic links log to the console).

pnpm install
pnpm prisma migrate dev --name init
pnpm db:seed
pnpm dev
```

Visit http://localhost:3000 → enter your email → check the server console for the magic link in dev, or your inbox if Resend is configured.

## Conventions

- This is **Next.js 16**, not the version in most LLM training data. Reference `node_modules/next/dist/docs/` before changing route handlers (`params` is async, `RouteContext<>` is a global helper).
- Stays on **Prisma 6** for now. Prisma 7 requires migrating `url` to `prisma.config.ts`.
- All commands run from `./liftlog`. No monorepo.

## Prisma schema (owned models)

User · Account · Session · VerificationToken (NextAuth) · Exercise · WorkoutSession · SetEntry · UserPreferences

## Brand

Vivid cyan primary `oklch(0.78 0.15 205)` on a neutral blue-gray base (`oklch(0.22 0.012 250)` dark / `oklch(0.985 0.003 240)` light), dark by default, geist sans/mono. Top-nav layout (no sidebar) to feel less corporate-dashboard than the HLF financial suite. Deliberately distinct from the HLF apps (amber/emerald/indigo/teal) and mediawatch (violet).
