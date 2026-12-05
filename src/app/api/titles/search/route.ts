import type { NextRequest } from "next/server";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { searchTmdb } from "@/lib/tmdb";

// GET /api/titles/search?q=dune
// Local catalogue first; tops up from TMDB when a token is configured.
export const GET = route(async (req: NextRequest) => {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return { results: [] };

  const local = await db.title.findMany({
    where: { OR: [{ name: { contains: q } }, { creator: { contains: q } }] },
    take: 8,
    orderBy: { year: "desc" },
    include: { seasons: { select: { number: true, _count: { select: { episodes: true } } }, orderBy: { number: "asc" } } },
  });
  const results = local.map((t) => ({
    source: "local" as const,
    id: t.id, slug: t.slug, name: t.name, year: t.year, kind: t.kind, creator: t.creator,
    hueA: t.hueA, hueB: t.hueB,
    seasons: t.seasons.map((s) => ({ number: s.number, episodes: s._count.episodes })),
  }));

  let remote: Awaited<ReturnType<typeof searchTmdb>> = [];
  if (results.length < 5) {
    try {
      remote = await searchTmdb(q);
    } catch (e) {
      console.warn("TMDB search failed", e);
    }
  }
  const known = new Set(local.map((t) => `${t.tmdbId}-${t.kind}`));
  return {
    results: [
      ...results,
      ...remote.filter((r) => !known.has(`${r.tmdbId}-${r.kind}`)).map((r) => ({ source: "tmdb" as const, ...r })),
    ],
  };
});
