import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { circleIds, getCurrentUser } from "@/lib/session";
import { stars } from "@/lib/format";
import { isUnlocked, reactionTimeline, seriesProgress } from "@/lib/insights";
import { Poster } from "@/components/Poster";
import { LogButton } from "@/components/LogDialog";
import { StartRoomButton } from "@/components/Buttons";
import { ReactionTimeline } from "@/components/ReactionTimeline";
import { EpisodeList } from "@/components/EpisodeList";
import { DebateCard } from "@/components/DebateCard";

export const dynamic = "force-dynamic";

export default async function TitlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getCurrentUser();
  const t = await db.title.findUnique({
    where: { slug },
    include: {
      seasons: {
        orderBy: { number: "asc" },
        include: { episodes: { orderBy: { number: "asc" }, include: { _count: { select: { posts: true } } } } },
      },
    },
  });
  if (!t) notFound();

  const ids = me ? await circleIds(me.id) : [];
  const [reviews, friendRatings, myLast, debates, bins, progress] = await Promise.all([
    db.logEntry.findMany({
      where: { titleId: t.id, userId: { in: ids }, review: { not: null } },
      orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true } } },
    }),
    db.logEntry.findMany({
      where: { titleId: t.id, userId: { in: ids.filter((i) => i !== me?.id) }, rating: { not: null } },
      orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, name: true } } },
    }),
    me ? db.logEntry.findFirst({ where: { titleId: t.id, userId: me.id, rating: { not: null } }, orderBy: { createdAt: "desc" } }) : null,
    db.debate.findMany({
      where: { titleId: t.id }, take: 1, orderBy: { createdAt: "desc" },
      include: { votes: true, args: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" } } },
    }),
    reactionTimeline(t.id, t.runtimeMin ?? 120),
    me && t.kind === "SERIES" ? seriesProgress(me.id, t.id) : Promise.resolve({ season: 0, episode: 0 }),
  ]);

  // One rating per friend: their latest.
  const seen = new Set<string>();
  const friends = friendRatings.filter((l) => !seen.has(l.user.id) && seen.add(l.user.id));
  const runtime = t.runtimeMin ?? 120;
  const preset = {
    id: t.id, name: t.name, year: t.year, kind: t.kind as "FILM" | "SERIES",
    seasons: t.seasons.map((s) => ({ number: s.number, episodes: s.episodes.length })),
  };

  return (
    <>
      <div className="thero">
        <Poster t={t} link={false} />
        <div>
          <h1>{t.name}</h1>
          <div className="meta">
            {t.year && <span>{t.year}</span>}
            {t.creator && <span>{t.creator}</span>}
            {t.language && <span>{t.language}</span>}
            <span>{t.kind === "SERIES" ? `${t.seasons.length} seasons` : `${runtime} min`}</span>
            {t.genres && <span>{t.genres}</span>}
          </div>
          <div className="row">
            <LogButton title={preset} label={myLast ? "Log again" : "Log it"} />
            <StartRoomButton titleId={t.id} />
            {myLast?.rating && <span>Your rating <span className="stars">{stars(myLast.rating)}</span></span>}
          </div>
          {friends.length > 0 && (
            <div className="row" style={{ marginTop: 14 }}>
              <span className="small muted">Friends who rated it</span>
              {friends.map((f) => <span key={f.id} className="pill">{f.user.name} <span className="stars">{stars(f.rating)}</span></span>)}
            </div>
          )}
        </div>
      </div>

      <section style={{ marginTop: 34 }}>
        <h2>How audiences reacted, minute by minute</h2>
        <p className="muted" style={{ margin: "6px 0 10px" }}>Built from reactions people drop in watch rooms. No spoilers, only feelings.</p>
        <ReactionTimeline bins={bins} runtimeMin={runtime} label={`Reaction timeline for ${t.name}`} />
      </section>

      {t.kind === "SERIES" && (
        <EpisodeList
          titleId={t.id}
          progress={progress}
          seasons={t.seasons.map((s) => ({
            number: s.number,
            episodes: s.episodes.map((e) => ({ id: e.id, number: e.number, posts: e._count.posts, unlocked: isUnlocked(progress, s.number, e.number) })),
          }))}
        />
      )}

      <div className="grid" style={{ marginTop: 34 }}>
        <section>
          <h2>Reviews from people you follow</h2>
          {reviews.length === 0 && <p className="empty">No reviews from people you follow yet. Log it and write the first one.</p>}
          {reviews.map((r) => (
            <div className="item" key={r.id}>
              <div><span className="who">{r.user.name}</span> {r.rating && <span className="stars">{stars(r.rating)}</span>}<p style={{ margin: "4px 0 0" }}>{r.review}</p></div>
            </div>
          ))}
        </section>
        <aside>
          {debates[0] ? (
            <DebateCard d={{
              id: debates[0].id,
              claim: debates[0].claim,
              agree: debates[0].votes.filter((v) => v.side === "AGREE").length,
              disagree: debates[0].votes.filter((v) => v.side === "DISAGREE").length,
              myVote: (debates[0].votes.find((v) => v.userId === me?.id)?.side as "AGREE" | "DISAGREE") ?? null,
              args: debates[0].args.map((a) => ({ id: a.id, who: a.user.name, side: a.side, body: a.body })),
            }} />
          ) : (
            <div className="card"><h3>Defend your rating</h3><p className="small muted">No debate on this title yet.</p></div>
          )}
        </aside>
      </div>
    </>
  );
}
