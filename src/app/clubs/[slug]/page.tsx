import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { Poster } from "@/components/Poster";
import { JoinButton, PostForm, StartRoomButton } from "@/components/Buttons";
import { LogButton } from "@/components/LogDialog";

export const dynamic = "force-dynamic";

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getCurrentUser();
  const club = await db.club.findUnique({
    where: { slug },
    include: {
      members: { select: { userId: true } },
      picks: { orderBy: { discussAt: "desc" }, include: { title: true } },
      posts: { orderBy: { createdAt: "asc" }, include: { user: { select: { name: true } } } },
    },
  });
  if (!club) notFound();
  const memberIds = club.members.map((m) => m.userId);
  const joined = me ? memberIds.includes(me.id) : false;
  const [pick, ...past] = club.picks;

  // Club ranking: members' average rating for each past pick.
  const ratings = await db.logEntry.groupBy({
    by: ["titleId"],
    where: { titleId: { in: past.map((p) => p.titleId) }, userId: { in: memberIds }, rating: { not: null } },
    _avg: { rating: true },
  });
  const ranking = past
    .map((p) => ({ title: p.title, avg: ratings.find((r) => r.titleId === p.titleId)?._avg.rating ?? null }))
    .filter((r) => r.avg !== null)
    .sort((a, b) => b.avg! - a.avg!);
  const posts = club.posts.filter((p) => !pick || p.pickId === pick.id);

  return (
    <>
      {pick ? (
        <div className="thero">
          <Poster t={pick.title} />
          <div>
            <div className="small muted">{club.name} · this week&apos;s pick</div>
            <h1>{pick.title.name}</h1>
            <p className="muted">
              Discussion on {pick.discussAt.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })} at{" "}
              {pick.discussAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.
            </p>
            <div className="row">
              <JoinButton slug={club.slug} joined={joined} />
              <LogButton title={{ id: pick.title.id, name: pick.title.name, year: pick.title.year, kind: pick.title.kind as "FILM" | "SERIES" }} label="Log it" />
              <StartRoomButton titleId={pick.title.id} />
            </div>
          </div>
        </div>
      ) : (
        <h1>{club.name}</h1>
      )}

      <div className="grid" style={{ marginTop: 34 }}>
        <section>
          <h2>Discussion</h2>
          {posts.length === 0 && <p className="empty">No posts yet for this pick.</p>}
          {posts.map((p) => (
            <div className="item" key={p.id}><div><span className="who">{p.user.name}</span><p style={{ margin: "4px 0 0" }}>{p.body}</p></div></div>
          ))}
          {joined ? <PostForm url={`/api/clubs/${club.slug}/posts`} placeholder={`Share a thought${pick ? ` about ${pick.title.name}` : ""}`} /> : <p className="muted">Join the club to post.</p>}
        </section>
        <aside className="card">
          <h3>Club ranking so far</h3>
          {ranking.length === 0 && <p className="small muted">Rankings appear after the first pick is rated.</p>}
          {ranking.map((r, i) => (
            <div className="item" key={r.title.id}>
              <b style={{ width: 22 }}>{i + 1}</b>
              <Link href={`/title/${r.title.slug}`} style={{ flex: 1 }}>{r.title.name}</Link>
              <span>{r.avg!.toFixed(1)}</span>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}
