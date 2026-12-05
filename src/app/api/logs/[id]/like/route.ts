import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/logs/:id/like  -> toggles your like
export const POST = route(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const key = { userId_logId: { userId: user.id, logId: id } };
  const existing = await db.like.findUnique({ where: key });
  if (existing) await db.like.delete({ where: key });
  else await db.like.create({ data: { userId: user.id, logId: id } });
  const count = await db.like.count({ where: { logId: id } });
  return { liked: !existing, count };
});
