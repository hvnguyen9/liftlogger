import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NewTemplateButton } from "./new-template-button";

export default async function TemplatesPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const templates = await prisma.workoutTemplate.findMany({
    where: { OR: [{ ownerId: null }, { ownerId: session.user.id }] },
    orderBy: [{ ownerId: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { items: true } },
    },
  });

  const builtins = templates.filter((t) => t.ownerId === null);
  const mine = templates.filter((t) => t.ownerId === session.user.id);

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <header className="flex items-start justify-between mb-6 gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Templates</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Pre-built programs and your own saved routines.
          </p>
        </div>
        <NewTemplateButton />
      </header>

      {mine.length > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Your templates
          </h2>
          <div className="space-y-2">
            {mine.map((t) => (
              <TemplateRow
                key={t.id}
                id={t.id}
                name={t.name}
                description={t.description}
                count={t._count.items}
                mine
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Built-in programs
        </h2>
        <div className="space-y-2">
          {builtins.map((t) => (
            <TemplateRow
              key={t.id}
              id={t.id}
              name={t.name}
              description={t.description}
              count={t._count.items}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function TemplateRow({
  id,
  name,
  description,
  count,
  mine = false,
}: {
  id: string;
  name: string;
  description: string | null;
  count: number;
  mine?: boolean;
}) {
  return (
    <Link href={`/templates/${id}`}>
      <Card className="p-4 hover:bg-accent/30 transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold">{name}</span>
              {mine && <Badge variant="muted">custom</Badge>}
            </div>
            {description && (
              <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{description}</p>
            )}
            <div className="text-xs text-muted-foreground">{count} exercises</div>
          </div>
          <ChevronRight className="size-5 text-muted-foreground shrink-0 self-center" />
        </div>
      </Card>
    </Link>
  );
}
