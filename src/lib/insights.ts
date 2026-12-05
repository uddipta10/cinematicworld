import { db } from "./db";
import { REACTIONS, type ReactionKey } from "./format";

export type Bin = Record<ReactionKey, number>;

/** Buckets every reaction ever dropped on a title into `bins` slices of its runtime. */
export async function reactionTimeline(titleId: string, runtimeMin: number, bins = 60): Promise<Bin[]> {
  const events = await db.roomEvent.findMany({
    where: { titleId, kind: "REACTION" },
    select: { atSecond: true, reaction: true },
  });
  const runtimeSec = Math.max(60, runtimeMin * 60);
  const out: Bin[] = Array.from({ length: bins }, () =>
    Object.fromEntries(REACTIONS.map((r) => [r.key, 0])) as Bin,
  );
  for (const e of events) {
    if (!e.reaction || !(e.reaction in out[0])) continue;
    const i = Math.min(bins - 1, Math.floor((e.atSecond / runtimeSec) * bins));
    out[i][e.reaction as ReactionKey] += 1;
  }
  return out;
}

/**
 * How far the user has got in a series: the highest season/episode they have logged.
 * Threads for later episodes stay locked.
 */
export async function seriesProgress(userId: string, titleId: string) {
  const logs = await db.logEntry.findMany({
    where: { userId, titleId, episodeId: { not: null } },
    select: { episode: { select: { number: true, season: { select: { number: true } } } } },
  });
  let season = 0;
  let episode = 0;
  for (const l of logs) {
    if (!l.episode) continue;
    const s = l.episode.season.number;
    const e = l.episode.number;
    if (s > season || (s === season && e > episode)) {
      season = s;
      episode = e;
    }
  }
  return { season, episode };
}

export function isUnlocked(progress: { season: number; episode: number }, season: number, episode: number) {
  return season < progress.season || (season === progress.season && episode <= progress.episode);
}

/** Latest rating per title for a user. */
export async function ratingsFor(userId: string) {
  const logs = await db.logEntry.findMany({
    where: { userId, rating: { not: null } },
    orderBy: { createdAt: "asc" },
    select: { titleId: true, rating: true },
  });
  return new Map(logs.map((l) => [l.titleId, l.rating as number]));
}

/**
 * Taste match: 100% minus the average rating gap on titles both people rated,
 * scaled so a 5-star gap is 0%. Simple and explainable; swap in cosine
 * similarity or a model later.
 */
export function tasteMatch(a: Map<string, number>, b: Map<string, number>) {
  const shared = [...a.keys()].filter((k) => b.has(k));
  if (!shared.length) return null;
  const gap = shared.reduce((sum, k) => sum + Math.abs(a.get(k)! - b.get(k)!), 0) / shared.length;
  return { percent: Math.round(100 - gap * 20), shared: shared.length };
}
