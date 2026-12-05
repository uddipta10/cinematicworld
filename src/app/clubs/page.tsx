import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { Poster } from "@/components/Poster";
import { JoinButton } from "@/components/Buttons";

export const dynamic = "force-dynamic";

export default async function ClubsPage() {
  const me = await getCurrentUser();
  const clubs = await db.club.findMany({
    include: {
      _count: { select: { members: true } },
      members: { where: { userId: me?.id ?? "" }, select: { userId: true } },
      picks: { orderBy: { discussAt: "desc" }, take: 1, include: { title: true } },
    },
  });
  return (
    <>
      <h1>Clubs</h1>
      <p className="muted" style={{ margin: "8px 0 20px" }}>Watch the same film each week, then talk about it at the same time.</p>
      <div className="shelf" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
        {clubs.map((c) => {
          const pick = c.picks[0];
          return (
            <div className="card" key={c.id}>
              <div className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
                {pick && <Poster t={pick.title} mini tag={false} />}
                <div>
                  <h3><Link href={`/clubs/${c.slug}`} style={{ color: "inherit" }}>{c.name}</Link></h3>
                  <p className="small muted" style={{ margin: "4px 0" }}>{c.about}</p>
                  <p className="small" style={{ margin: 0 }}>{c._count.members} members{pick ? ` · this week: ${pick.title.name}` : ""}</p>
                </div>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <JoinButton slug={c.slug} joined={c.members.length > 0} />
                <Link href={`/clubs/${c.slug}`}>Open</Link>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
