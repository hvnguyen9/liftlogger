import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const PostSchema = z.object({
  exerciseId: z.string(),
  targetSets: z.number().int().min(1).max(20).nullable().optional(),
  targetReps: z.string().trim().max(20).nullable().optional(),
  notes: z.string().trim().max(200).nullable().optional(),
});

export async function POST(req: NextRequest, ctx: RouteContext<"/api/templates/[id]/items">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id: templateId } = await ctx.params;

  const template = await prisma.workoutTemplate.findUnique({ where: { id: templateId } });
  if (!template || template.ownerId !== session.user.id) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const count = await prisma.templateExercise.count({ where: { templateId } });
  const item = await prisma.templateExercise.create({
    data: {
      templateId,
      exerciseId: parsed.data.exerciseId,
      order: count,
      targetSets: parsed.data.targetSets ?? null,
      targetReps: parsed.data.targetReps ?? null,
      notes: parsed.data.notes ?? null,
    },
    include: { exercise: true },
  });
  return NextResponse.json({ item });
}
