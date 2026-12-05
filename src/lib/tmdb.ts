import { db } from "./db";
import { slugify } from "./format";

/**
 * TMDB integration (https://developer.themoviedb.org).
 * Set TMDB_READ_TOKEN in .env to enable search beyond the seeded catalogue.
 * TMDB's terms require attribution, and commercial use needs their approval:
 * check https://www.themoviedb.org/api-terms-of-use before launch.
 */
const BASE = "https://api.themoviedb.org/3";

export const tmdbEnabled = () => Boolean(process.env.TMDB_READ_TOKEN);

async function tmdb<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${process.env.TMDB_READ_TOKEN}`, accept: "application/json" },
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) throw new Error(`TMDB ${res.status} on ${path}`);
  return res.json() as Promise<T>;
}

type SearchHit = {
  id: number;
  media_type: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
};

export async function searchTmdb(query: string) {
  if (!tmdbEnabled()) return [];
  const data = await tmdb<{ results: SearchHit[] }>(
    `/search/multi?query=${encodeURIComponent(query)}&include_adult=false&page=1`,
  );
  return data.results
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .slice(0, 8)
    .map((r) => ({
      tmdbId: r.id,
      kind: r.media_type === "tv" ? ("SERIES" as const) : ("FILM" as const),
      name: (r.title ?? r.name ?? "Untitled").trim(),
      year: Number((r.release_date ?? r.first_air_date ?? "").slice(0, 4)) || null,
      posterPath: r.poster_path ?? null,
    }));
}

/** Copies a TMDB film or series (with seasons and episodes) into our database. Idempotent. */
export async function importFromTmdb(tmdbId: number, kind: "FILM" | "SERIES") {
  const existing = await db.title.findUnique({ where: { tmdbId_kind: { tmdbId, kind } } });
  if (existing) return existing;

  const hue = (tmdbId * 47) % 360;
  if (kind === "FILM") {
    const m = await tmdb<{
      title: string; release_date?: string; runtime?: number; original_language?: string;
      poster_path?: string | null; genres?: { name: string }[];
      credits?: { crew?: { job: string; name: string }[] };
    }>(`/movie/${tmdbId}?append_to_response=credits`);
    const year = Number(m.release_date?.slice(0, 4)) || null;
    return db.title.create({
      data: {
        tmdbId, kind, name: m.title, year,
        slug: await uniqueSlug(`${m.title}-${year ?? tmdbId}`),
        creator: m.credits?.crew?.find((c) => c.job === "Director")?.name ?? null,
        language: m.original_language ?? null,
        runtimeMin: m.runtime ?? null,
        genres: m.genres?.map((g) => g.name).join(", ") ?? null,
        posterPath: m.poster_path ?? null,
        hueA: hue, hueB: (hue + 40) % 360,
      },
    });
  }

  const s = await tmdb<{
    name: string; first_air_date?: string; episode_run_time?: number[]; original_language?: string;
    poster_path?: string | null; genres?: { name: string }[]; networks?: { name: string }[];
    seasons: { season_number: number; episode_count: number }[];
  }>(`/tv/${tmdbId}`);
  const year = Number(s.first_air_date?.slice(0, 4)) || null;
  const seasons = s.seasons.filter((x) => x.season_number > 0 && x.episode_count > 0);
  return db.title.create({
    data: {
      tmdbId, kind, name: s.name, year,
      slug: await uniqueSlug(`${s.name}-${year ?? tmdbId}`),
      creator: s.networks?.[0]?.name ?? null,
      language: s.original_language ?? null,
      runtimeMin: s.episode_run_time?.[0] ?? null,
      genres: s.genres?.map((g) => g.name).join(", ") ?? null,
      posterPath: s.poster_path ?? null,
      hueA: hue, hueB: (hue + 40) % 360,
      seasons: {
        create: seasons.map((x) => ({
          number: x.season_number,
          episodes: { create: Array.from({ length: x.episode_count }, (_, i) => ({ number: i + 1 })) },
        })),
      },
    },
  });
}

async function uniqueSlug(base: string) {
  const slug = slugify(base);
  let candidate = slug;
  for (let i = 2; await db.title.findUnique({ where: { slug: candidate } }); i++) candidate = `${slug}-${i}`;
  return candidate;
}
