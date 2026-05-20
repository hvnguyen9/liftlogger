import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/template-items/[id]">) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await ctx.params;
  const item = await prisma.templateExercise.findUnique({
    where: { id },
    include: { template: true },
  });
  if (!item || item.template.ownerId !== session.user.id) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  await prisma.templateExercise.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
