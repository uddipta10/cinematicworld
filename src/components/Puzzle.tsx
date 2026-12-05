"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type View = { date: string; clues: string[]; wrongGuesses: string[]; guessesLeft: number; solved: boolean; done: boolean; answer: { slug: string; name: string } | null };
type Option = { slug: string; name: string };

export function Puzzle({ options }: { options: Option[] }) {
  const [view, setView] = useState<View | null>(null);
  const [guess, setGuess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/puzzle").then(async (r) => {
      const d = await r.json();
      if (r.ok) setView(d); else setError(d.error);
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const match = options.find((o) => o.name.toLowerCase() === guess.trim().toLowerCase());
    if (!match) return setError("Pick a title from the suggestions");
    const res = await fetch("/api/puzzle", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ guess: match.slug }) });
    const d = await res.json();
    if (!res.ok) return setError(d.error);
    setError(""); setGuess(""); setView(d);
  }

  if (!view) return <div className="card"><h2>Daily film puzzle</h2><p className="muted">{error || "Loading today's clues…"}</p></div>;
  return (
    <div className="card">
      <h2>Daily film puzzle</h2>
      <p className="muted" style={{ margin: "4px 0 12px" }}>Guess today&apos;s film. A new clue appears after each wrong guess.</p>
      {view.clues.map((c) => <p key={c} className="clue">{c}</p>)}
      {view.wrongGuesses.map((g) => <p key={g} className="small" style={{ color: "var(--wow)", margin: "4px 0" }}>Not {g}</p>)}
      {view.done && view.answer ? (
        <p style={{ fontWeight: 700 }}>
          {view.solved ? `Solved: ${view.answer.name}. See you tomorrow.` : `It was ${view.answer.name}.`}{" "}
          <Link href={`/title/${view.answer.slug}`}>Go to {view.answer.name}</Link>
        </p>
      ) : (
        <form className="row" onSubmit={submit}>
          <input type="text" list="puzzle-titles" value={guess} onChange={(e) => setGuess(e.target.value)} placeholder={`Your guess (${view.guessesLeft} left)`} style={{ flex: 1 }} aria-label="Your guess" />
          <datalist id="puzzle-titles">{options.map((o) => <option key={o.slug} value={o.name} />)}</datalist>
          <button className="btn">Guess</button>
        </form>
      )}
      {error && <p className="error" style={{ marginTop: 8 }}>{error}</p>}
    </div>
  );
}
