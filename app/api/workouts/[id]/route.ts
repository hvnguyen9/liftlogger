import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function loadOwned(id: string, userId: string) {
  const workout = await prisma.workoutSession.findUnique({ where: { id } });
  if (!workout || workout.userId !== userId) return null;
  return workout;
}

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/workouts/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;

  const workout = await prisma.workoutSession.findUnique({
    where: { id },
    include: {
      sets: {
        orderBy: [{ exerciseId: "asc" }, { setNumber: "asc" }],
        include: { exercise: true },
      },
    },
  });
  if (!workout || workout.userId !== session.user.id) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ workout });
}

const PatchSchema = z.object({
  name: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  finish: z.boolean().optional(),
  // Toggle an exercise's "completed in this session" flag.
  completeExerciseId: z.string().optional(),
  uncompleteExerciseId: z.string().optional(),
});

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/workouts/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;

  const owned = await loadOwned(id, session.user.id);
  if (!owned) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  let completedExerciseIds: string[] | undefined;
  if (parsed.data.completeExerciseId || parsed.data.uncompleteExerciseId) {
    const current = new Set(owned.completedExerciseIds);
    if (parsed.data.completeExerciseId) current.add(parsed.data.completeExerciseId);
    if (parsed.data.uncompleteExerciseId) current.delete(parsed.data.uncompleteExerciseId);
    completedExerciseIds = Array.from(current);
  }

  const workout = await prisma.workoutSession.update({
    where: { id },
    data: {
      name: parsed.data.name === undefined ? undefined : parsed.data.name,
      notes: parsed.data.notes === undefined ? undefined : parsed.data.notes,
      endedAt: parsed.data.finish ? new Date() : undefined,
      completedExerciseIds,
    },
  });
  return NextResponse.json({ workout });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/workouts/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;
  const owned = await loadOwned(id, session.user.id);
  if (!owned) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  await prisma.workoutSession.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
