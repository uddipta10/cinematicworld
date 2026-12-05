import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

const Body = z.object({
  titleId: z.string(),
  // For series: either an episodeId, or season + episode numbers.
  episodeId: z.string().optional(),
  season: z.number().int().positive().optional(),
  episode: z.number().int().positive().optional(),
  rating: z.number().min(0.5).max(5).multipleOf(0.5).nullable().optional(),
  watchedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  review: z.string().max(5000).optional(),
  rewatch: z.boolean().optional(),
  cinema: z.string().max(120).optional(),
});

// POST /api/logs  -> creates a log (a "watch")
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const b = Body.parse(await req.json());
  const title = await db.title.findUnique({ where: { id: b.titleId } });
  if (!title) throw new HttpError(404, "That title doesn't exist");

  let episodeId = b.episodeId ?? null;
  if (!episodeId && title.kind === "SERIES" && b.season && b.episode) {
    const ep = await db.episode.findFirst({ where: { number: b.episode, season: { number: b.season, titleId: title.id } } });
    if (!ep) throw new HttpError(404, `Season ${b.season}, episode ${b.episode} doesn't exist`);
    episodeId = ep.id;
  }
  if (episodeId) {
    const ep = await db.episode.findUnique({ where: { id: episodeId }, include: { season: true } });
    if (!ep || ep.season.titleId !== title.id) throw new HttpError(400, "That episode belongs to another title");
  }

  const log = await db.logEntry.create({
    data: {
      userId: user.id,
      titleId: title.id,
      episodeId,
      rating: b.rating ?? null,
      watchedOn: b.watchedOn ? new Date(`${b.watchedOn}T12:00:00`) : new Date(),
      review: b.review?.trim() || null,
      rewatch: b.rewatch ?? false,
      cinema: b.cinema?.trim() || null,
    },
  });
  return { id: log.id };
});

// DELETE /api/logs?id=...  (own logs only)
export const DELETE = route(async (req: Request) => {
  const user = await requireUser();
  const id = new URL(req.url).searchParams.get("id");
  if (!id) throw new HttpError(400, "Pass ?id=");
  const { count } = await db.logEntry.deleteMany({ where: { id, userId: user.id } });
  if (!count) throw new HttpError(404, "Log not found");
  return { ok: true };
});
