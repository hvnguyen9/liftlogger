import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExerciseBrowser } from "./browser";

export default async function ExercisesPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const exercises = await prisma.exercise.findMany({
    where: { OR: [{ ownerId: null }, { ownerId: session.user.id }] },
    orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
  });

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto pb-24 md:pb-12">
      <Link
        href="/profile"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="size-4" /> Profile
      </Link>
      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Exercise library</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Browse all available lifts, see your history per exercise.
        </p>
      </div>
      <ExerciseBrowser exercises={exercises} />
    </div>
  );
}
