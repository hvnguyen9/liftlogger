import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function loadOwned(id: string, userId: string) {
  const t = await prisma.workoutTemplate.findUnique({ where: { id } });
  if (!t || t.ownerId !== userId) return null;
  return t;
}

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/templates/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;
  const template = await prisma.workoutTemplate.findUnique({
    where: { id },
    include: { items: { orderBy: { order: "asc" }, include: { exercise: true } } },
  });
  if (!template) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  // Built-ins (ownerId null) are readable by anyone signed in.
  if (template.ownerId && template.ownerId !== session.user.id) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ template });
}

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(500).nullable().optional(),
});

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/templates/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;
  const owned = await loadOwned(id, session.user.id);
  if (!owned) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const template = await prisma.workoutTemplate.update({
    where: { id },
    data: parsed.data,
  });
  return NextResponse.json({ template });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/templates/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;
  const owned = await loadOwned(id, session.user.id);
  if (!owned) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  await prisma.workoutTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
