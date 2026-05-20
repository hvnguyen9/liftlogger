import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { MuscleGroup, Equipment, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  const muscle = url.searchParams.get("muscle") as MuscleGroup | null;
  const equipment = url.searchParams.get("equipment") as Equipment | null;

  const where: Prisma.ExerciseWhereInput = {
    AND: [
      { OR: [{ ownerId: null }, { ownerId: session.user.id }] },
      q ? { name: { contains: q, mode: "insensitive" as const } } : {},
      muscle ? { muscleGroup: muscle } : {},
      equipment ? { equipment } : {},
    ],
  };

  const exercises = await prisma.exercise.findMany({
    where,
    orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ exercises });
}

const CreateSchema = z.object({
  name: z.string().min(1),
  muscleGroup: z.string(),
  equipment: z.string(),
  isCompound: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const slugBase = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const slug = `${slugBase}-${session.user.id.slice(0, 6)}`;

  const exercise = await prisma.exercise.create({
    data: {
      slug,
      name: parsed.data.name.trim(),
      muscleGroup: parsed.data.muscleGroup as MuscleGroup,
      equipment: parsed.data.equipment as Equipment,
      isCompound: parsed.data.isCompound ?? false,
      ownerId: session.user.id,
    },
  });
  return NextResponse.json({ exercise });
}
