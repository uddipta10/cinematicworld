export const REACTIONS = [
  { key: "gasp", label: "Gasp" },
  { key: "laugh", label: "Laugh" },
  { key: "cry", label: "Cry" },
  { key: "wow", label: "Wow" },
  { key: "ugh", label: "Ugh" },
] as const;

export type ReactionKey = (typeof REACTIONS)[number]["key"];
export const REACTION_KEYS = REACTIONS.map((r) => r.key) as [ReactionKey, ...ReactionKey[]];

export const posterUrl = (path: string | null | undefined) =>
  path ? `https://image.tmdb.org/t/p/w342${path}` : null;

export function stars(rating: number | null | undefined) {
  if (!rating) return "";
  return "★".repeat(Math.floor(rating)) + (rating % 1 ? "½" : "");
}

export function timecode(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .slice(0, 60);
}

/** Local calendar date as YYYY-MM-DD (never toISOString, which is UTC). */
export function localDate(d = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function timeAgo(date: Date) {
  const mins = Math.round((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
