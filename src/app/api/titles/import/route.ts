import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { importFromTmdb, tmdbEnabled } from "@/lib/tmdb";

const Body = z.object({ tmdbId: z.number().int().positive(), kind: z.enum(["FILM", "SERIES"]) });

// POST /api/titles/import  { tmdbId, kind }  -> the Title row (created if new)
export const POST = route(async (req: Request) => {
  await requireUser();
  if (!tmdbEnabled()) throw new HttpError(400, "Add TMDB_READ_TOKEN to .env to import titles");
  const { tmdbId, kind } = Body.parse(await req.json());
  const t = await importFromTmdb(tmdbId, kind);
  const full = await db.title.findUniqueOrThrow({
    where: { id: t.id },
    include: { seasons: { select: { number: true, _count: { select: { episodes: true } } }, orderBy: { number: "asc" } } },
  });
  return {
    id: full.id, slug: full.slug, name: full.name, kind: full.kind,
    seasons: full.seasons.map((s) => ({ number: s.number, episodes: s._count.episodes })),
  };
});
