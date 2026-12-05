import Link from "next/link";
import { db } from "@/lib/db";
import { circleIds, getCurrentUser } from "@/lib/session";
import { stars, timeAgo } from "@/lib/format";
import { Poster } from "@/components/Poster";
import { LikeButton } from "@/components/Buttons";

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  const me = await getCurrentUser();
  if (!me) return <p>No dev user found. Run <code>npm run setup</code> to create the database and sample data.</p>;

  const ids = await circleIds(me.id);
  const [logs, rooms, picks] = await Promise.all([
    db.logEntry.findMany({
      where: { userId: { in: ids } },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: { select: { name: true, handle: true } },
        title: true,
        episode: { select: { number: true, season: { select: { number: true } } } },
        _count: { select: { likes: true } },
        likes: { where: { userId: me.id }, select: { userId: true } },
      },
    }),
    db.watchRoom.findMany({
      where: { endedAt: null, hostId: { in: ids }, createdAt: { gt: new Date(Date.now() - 6 * 3600e3) } },
      include: { title: true, host: { select: { name: true } } },
      take: 3,
    }),
    db.clubPick.findMany({
      where: { discussAt: { gt: new Date() }, club: { members: { some: { userId: me.id } } } },
      orderBy: { discussAt: "asc" },
      include: { club: true, title: true },
      take: 4,
    }),
  ]);

  return (
    <div className="grid">
      <section>
        <h1>What your friends are watching</h1>
        <div style={{ marginTop: 12 }}>
          {logs.length === 0 && <p className="empty">Your feed is empty. Follow people or log something to get it going.</p>}
          {logs.map((l) => (
            <div className="item" key={l.id}>
              <Poster t={l.title} mini tag={false} />
              <div style={{ flex: 1 }}>
                <div>
                  <Link className="who" href={`/u/${l.user.handle}`} style={{ color: "inherit", textDecoration: "none" }}>{l.user.name}</Link>{" "}
                  {l.episode ? `watched S${l.episode.season.number} E${l.episode.number} of` : l.rewatch ? "rewatched" : "logged"}{" "}
                  <Link href={`/title/${l.title.slug}`}>{l.title.name}</Link>{" "}
                  {l.rating && <span className="stars">{stars(l.rating)}</span>}
                </div>
                {l.review && <p style={{ margin: "4px 0" }}>{l.review}</p>}
                {l.cinema && <p className="small muted" style={{ margin: "4px 0" }}>At {l.cinema}</p>}
                <div className="row small muted" style={{ marginTop: 6 }}>
                  <span>{timeAgo(l.createdAt)}</span>
                  <LikeButton logId={l.id} liked={l.likes.length > 0} count={l._count.likes} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <aside className="stackgap">
        {rooms.map((r) => (
          <div className="card" key={r.id}>
            <div className="live">Live now</div>
            <h3 style={{ margin: "6px 0" }}>{r.host.name} is watching {r.title.name}</h3>
            <p className="small muted" style={{ margin: "0 0 12px" }}>Drop reactions at the moment they happen.</p>
            <Link className="btn blue" href={`/room/${r.id}`}>Join the watch room</Link>
          </div>
        ))}
        <div className="card">
          <h3>Club deadlines</h3>
          {picks.length === 0 && <p className="small muted">Join a club to get a film to watch each week.</p>}
          {picks.map((p) => (
            <div className="item" key={p.id}>
              <div style={{ flex: 1 }}>
                <Link href={`/clubs/${p.club.slug}`}><b>{p.club.name}</b></Link>
                <div className="small muted">{p.title.name} · discussion {p.discussAt.toLocaleDateString("en-IN", { weekday: "long" })}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Daily film puzzle</h3>
          <p className="small muted" style={{ margin: "4px 0 12px" }}>Three clues, three guesses.</p>
          <Link className="btn" href="/play">Play today&apos;s puzzle</Link>
        </div>
      </aside>
    </div>
  );
}
