import { db } from "@/lib/db";
import { Poster } from "@/components/Poster";

export const dynamic = "force-dynamic";

const INDIAN = ["Malayalam", "Assamese", "Telugu", "Hindi", "Tamil", "Bengali", "Kannada", "Marathi"];

export default async function DiscoverPage() {
  const titles = await db.title.findMany({ orderBy: { year: "desc" } });
  const shelves = [
    { name: "Indian cinema", items: titles.filter((t) => INDIAN.includes(t.language ?? "")) },
    { name: "Series to start", items: titles.filter((t) => t.kind === "SERIES") },
    { name: "World cinema", items: titles.filter((t) => t.kind === "FILM" && !INDIAN.includes(t.language ?? "")) },
  ];
  return (
    <>
      <h1>Discover</h1>
      {shelves.filter((s) => s.items.length).map((s) => (
        <section key={s.name}>
          <h2 style={{ margin: "28px 0 12px" }}>{s.name}</h2>
          <div className="shelf">{s.items.map((t) => <Poster key={t.id} t={t} />)}</div>
        </section>
      ))}
    </>
  );
}
