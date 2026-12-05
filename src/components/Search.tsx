"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Hit = { source: "local" | "tmdb"; slug?: string; name: string; year: number | null; kind: string; creator?: string | null };

export function Search() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) return setHits(null);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/titles/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = await res.json();
        setHits((data.results as Hit[]).filter((h) => h.source === "local"));
      } catch {}
    }, 200);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setHits(null); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  return (
    <div className="search" ref={box}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search films and series" aria-label="Search films and series" />
      {hits && (
        <div className="results">
          {hits.length ? hits.map((h) => (
            <Link key={h.slug} href={`/title/${h.slug}`} onClick={() => { setQ(""); setHits(null); }}>
              <span><b>{h.name}</b><br /><span className="small muted">{h.year} · {h.creator}</span></span>
            </Link>
          )) : <p className="muted" style={{ padding: "12px 14px", margin: 0 }}>No match yet. Log it to add it from TMDB.</p>}
        </div>
      )}
    </div>
  );
}
