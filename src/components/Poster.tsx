import Link from "next/link";
import { posterUrl } from "@/lib/format";

export type PosterTitle = {
  slug: string;
  name: string;
  year?: number | null;
  kind: string;
  language?: string | null;
  hueA: number;
  hueB: number;
  posterPath?: string | null;
};

/**
 * Real TMDB poster when we have one; otherwise a generated typographic poster
 * from the title's two hues, so the UI never shows a broken image.
 */
export function Poster({ t, mini = false, tag = true, link = true }: { t: PosterTitle; mini?: boolean; tag?: boolean; link?: boolean }) {
  const img = posterUrl(t.posterPath);
  const style = img
    ? { backgroundImage: `url(${img})` }
    : { background: `linear-gradient(160deg, hsl(${t.hueA} 55% 42%), hsl(${t.hueB} 60% 22%))` };
  const className = `poster${mini ? " mini" : ""}${img ? " img" : ""}`;
  const inner = (
    <>
      {tag && !mini && <span className="tag">{t.kind === "SERIES" ? "Series" : (t.language ?? "").split(",")[0]}</span>}
      <b>{t.name}</b>
      {t.year && <i>{t.year}</i>}
    </>
  );
  return link ? (
    <Link className={className} style={style} href={`/title/${t.slug}`} aria-label={t.name}>
      {inner}
    </Link>
  ) : (
    <span className={className} style={style} aria-label={t.name}>
      {inner}
    </span>
  );
}
