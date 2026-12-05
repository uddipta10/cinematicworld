import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { isUnlocked, seriesProgress } from "@/lib/insights";

type Ctx = { params: Promise<{ id: string }> };

/** Spoiler lock, enforced on the server: you can only read or post in threads for episodes you have logged. */
async function gate(userId: string, episodeId: string) {
  const ep = await db.episode.findUnique({ where: { id: episodeId }, include: { season: true } });
  if (!ep) throw new HttpError(404, "Episode not found");
  const progress = await seriesProgress(userId, ep.season.titleId);
  if (!isUnlocked(progress, ep.season.number, ep.number)) {
    throw new HttpError(403, "Log this episode to open its thread");
  }
  return ep;
}

// GET /api/episodes/:id/posts
export const GET = route(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await gate(user.id, id);
  const posts = await db.episodePost.findMany({
    where: { episodeId: id },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { name: true, handle: true } } },
  });
  return { posts: posts.map((p) => ({ id: p.id, body: p.body, who: p.user.name, handle: p.user.handle, createdAt: p.createdAt })) };
});

const Body = z.object({ body: z.string().trim().min(1).max(2000) });

// POST /api/episodes/:id/posts  { body }
export const POST = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await gate(user.id, id);
  const { body } = Body.parse(await req.json());
  const p = await db.episodePost.create({ data: { episodeId: id, userId: user.id, body } });
  return { id: p.id };
});
