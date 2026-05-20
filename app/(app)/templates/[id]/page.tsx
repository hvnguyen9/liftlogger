import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { TemplateDetailClient } from "./template-client";

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) return null;

  const template = await prisma.workoutTemplate.findUnique({
    where: { id },
    include: { items: { orderBy: { order: "asc" }, include: { exercise: true } } },
  });
  if (!template) notFound();
  if (template.ownerId && template.ownerId !== session.user.id) notFound();

  const exercises = await prisma.exercise.findMany({
    where: { OR: [{ ownerId: null }, { ownerId: session.user.id }] },
    orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
  });

  const isOwner = template.ownerId === session.user.id;

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto pb-24 md:pb-12">
      <Link
        href="/templates"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="size-4" /> Templates
      </Link>

      <header className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{template.name}</h1>
          {!isOwner && <Badge variant="muted">built-in</Badge>}
        </div>
        {template.description && (
          <p className="text-sm text-muted-foreground mt-2">{template.description}</p>
        )}
      </header>

      <TemplateDetailClient
        templateId={template.id}
        initialItems={template.items.map((i) => ({
          id: i.id,
          exercise: { id: i.exercise.id, name: i.exercise.name, muscleGroup: i.exercise.muscleGroup, equipment: i.exercise.equipment },
          targetSets: i.targetSets,
          targetReps: i.targetReps,
          notes: i.notes,
        }))}
        exercises={exercises}
        isOwner={isOwner}
      />
    </div>
  );
}
