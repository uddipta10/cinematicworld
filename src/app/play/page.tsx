import { db } from "@/lib/db";
import { Puzzle } from "@/components/Puzzle";

export const dynamic = "force-dynamic";

export default async function PlayPage() {
  const options = await db.title.findMany({ select: { slug: true, name: true }, orderBy: { name: "asc" } });
  return (
    <>
      <h1>Play</h1>
      <div className="grid" style={{ marginTop: 16 }}>
        <section className="stackgap">
          <Puzzle options={options} />
        </section>
        <aside className="card">
          <h3>Coming next</h3>
          <p className="small muted">Head-to-head ranking and group pick are in the clickable prototype. See the roadmap in the README for how to build them on this schema.</p>
        </aside>
      </div>
    </>
  );
}
