import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function loadOwnedSet(id: string, userId: string) {
  const set = await prisma.setEntry.findUnique({
    where: { id },
    include: { session: true },
  });
  if (!set || set.session.userId !== userId) return null;
  return set;
}

const PatchSchema = z.object({
  weight: z.number().nonnegative().optional(),
  reps: z.number().int().min(0).optional(),
  rpe: z.number().min(0).max(10).nullable().optional(),
  isWarmup: z.boolean().optional(),
  notes: z.string().nullable().optional(),
});

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/sets/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;
  const owned = await loadOwnedSet(id, session.user.id);
  if (!owned) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const set = await prisma.setEntry.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ set });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/sets/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;
  const owned = await loadOwnedSet(id, session.user.id);
  if (!owned) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  await prisma.setEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
