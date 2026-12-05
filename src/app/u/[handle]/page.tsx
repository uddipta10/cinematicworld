import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { ratingsFor, tasteMatch } from "@/lib/insights";
import { Poster } from "@/components/Poster";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const me = await getCurrentUser();
  const user = await db.user.findUnique({
    where: { handle },
    include: {
      logs: { include: { title: true }, orderBy: { watchedOn: "desc" } },
      following: { include: { following: true } },
    },
  });
  if (!user) notFound();

  const films = user.logs.filter((l) => l.title.kind === "FILM" && !l.episodeId);
  const episodes = user.logs.filter((l) => l.episodeId);
  const minutes = user.logs.reduce((sum, l) => sum + (l.title.runtimeMin ?? 0), 0);
  const stubs = user.logs.filter((l) => l.cinema);
  const topSlugs = (user.topFour ?? "").split(",").filter(Boolean);
  const top = (await db.title.findMany({ where: { slug: { in: topSlugs } } })).sort((a, b) => topSlugs.indexOf(a.slug) - topSlugs.indexOf(b.slug));

  // Taste match: on your own profile, against everyone you follow; on someone else's, against you.
  const isMe = me?.id === user.id;
  const mine = await ratingsFor(user.id);
  const others = isMe ? user.following.map((f) => f.following) : me ? [me] : [];
  const matches = await Promise.all(others.map(async (o) => ({ user: o, m: tasteMatch(mine, await ratingsFor(o.id)) })));
  matches.sort((a, b) => (b.m?.percent ?? -1) - (a.m?.percent ?? -1));

  return (
    <div className="grid">
      <section>
        <h1>{isMe ? "Your year in film" : `${user.name}'s year in film`}</h1>
        {user.bio && <p className="muted">{user.bio}</p>}
        <div className="stats" style={{ marginTop: 16 }}>
          <div><b>{films.length}</b>films logged</div>
          <div><b>{episodes.length}</b>episodes</div>
          <div><b>{Math.round(minutes / 60)}</b>hours watched</div>
        </div>

        {top.length > 0 && (
          <>
            <h2 style={{ margin: "30px 0 12px" }}>Top four</h2>
            <div className="shelf" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>{top.map((t) => <Poster key={t.id} t={t} />)}</div>
          </>
        )}

        <h2 style={{ margin: "30px 0 12px" }}>Ticket stubs</h2>
        {stubs.length === 0 ? <p className="empty">Log a film you saw in a cinema to collect the first stub.</p> : (
          <div className="shelf" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
            {stubs.map((l) => (
              <div className="stub" key={l.id}>
                <div><b>{l.title.name}</b><span className="small">{l.cinema}</span></div>
                <div>{l.watchedOn.getDate()}<br /><span style={{ fontSize: 13 }}>{l.watchedOn.toLocaleString("en-IN", { month: "short" })}</span></div>
              </div>
            ))}
          </div>
        )}
      </section>
      <aside className="card">
        <h3>Taste match</h3>
        <p className="small muted" style={{ margin: "4px 0 10px" }}>How closely ratings line up on titles you have both rated.</p>
        {matches.length === 0 && <p className="small muted">Follow people to compare tastes.</p>}
        {matches.map(({ user: o, m }) => (
          <div key={o.id} style={{ margin: "12px 0" }}>
            <div className="row" style={{ justifyContent: "space-between" }}><b>{o.name}</b><span>{m ? `${m.percent}%` : "Rate more to compare"}</span></div>
            {m && <><div className="bar"><i style={{ width: `${m.percent}%` }} /></div><div className="small muted">{m.shared} shared title{m.shared > 1 ? "s" : ""}</div></>}
          </div>
        ))}
      </aside>
    </div>
  );
}
