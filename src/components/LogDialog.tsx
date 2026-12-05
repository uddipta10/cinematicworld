"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { localDate } from "@/lib/format";

type Season = { number: number; episodes: number };
type Choice = { source: "local" | "tmdb"; id?: string; tmdbId?: number; name: string; year: number | null; kind: "FILM" | "SERIES"; seasons?: Season[] };

export type LogPreset = { id: string; name: string; year: number | null; kind: "FILM" | "SERIES"; seasons?: Season[] };

/** Opens the log dialog from anywhere, optionally pre-filled with a title. */
export function openLog(title?: LogPreset) {
  window.dispatchEvent(new CustomEvent("rr:log", { detail: { title } }));
}

export function LogButton({ title, label = "Log it", className = "btn" }: { title?: LogPreset; label?: string; className?: string }) {
  return <button type="button" className={className} onClick={() => openLog(title)}>{label}</button>;
}

export function LogDialog() {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<Choice[]>([]);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [rating, setRating] = useState(0);
  const [date, setDate] = useState(localDate());
  const [review, setReview] = useState("");
  const [rewatch, setRewatch] = useState(false);
  const [inCinema, setInCinema] = useState(false);
  const [cinema, setCinema] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  // Open on "rr:log" events, optionally pre-filled with a title.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const preset = (e as CustomEvent<{ title?: LogPreset }>).detail?.title;
      setOptions([]); setRating(0); setDate(localDate()); setReview("");
      setRewatch(false); setInCinema(false); setCinema(""); setError(""); setSeason(1); setEpisode(1);
      setChoice(preset ? { ...preset, source: "local" } : null);
      setQuery(preset?.name ?? "");
      ref.current?.showModal();
    };
    window.addEventListener("rr:log", onOpen);
    return () => window.removeEventListener("rr:log", onOpen);
  }, []);

  useEffect(() => {
    if (choice || query.trim().length < 2) return setOptions([]);
    const t = setTimeout(async () => {
      const res = await fetch(`/api/titles/search?q=${encodeURIComponent(query)}`);
      if (res.ok) setOptions((await res.json()).results);
    }, 200);
    return () => clearTimeout(t);
  }, [query, choice]);

  async function pick(c: Choice) {
    setError("");
    if (c.source === "tmdb") {
      const res = await fetch("/api/titles/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tmdbId: c.tmdbId, kind: c.kind }) });
      const data = await res.json();
      if (!res.ok) return setError(data.error);
      c = { ...c, source: "local", id: data.id, seasons: data.seasons };
    }
    setChoice(c);
    setQuery(c.name);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!choice?.id) return setError("Choose a title from the suggestions");
    setBusy(true);
    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        titleId: choice.id,
        ...(choice.kind === "SERIES" ? { season, episode } : {}),
        rating: rating || null, watchedOn: date, review, rewatch,
        cinema: inCinema ? cinema || "A cinema" : undefined,
      }),
    });
    setBusy(false);
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Couldn't save the log");
    ref.current?.close();
    setToast(`Logged ${choice.name}${inCinema ? " · ticket stub added" : ""}`);
    setTimeout(() => setToast(""), 2400);
    router.refresh();
  }

  const seasons = choice?.seasons ?? [];
  const epCount = seasons.find((s) => s.number === season)?.episodes ?? 0;

  return (
    <>
      <dialog ref={ref} aria-labelledby="log-title">
        <form onSubmit={save}>
          <div className="dhead"><h2 id="log-title">Log a watch</h2></div>
          <div className="dbody">
            <label>
              Film or series
              <input type="text" value={query} autoFocus placeholder="Start typing a title"
                onChange={(e) => { setQuery(e.target.value); setChoice(null); }} />
            </label>
            {!choice && options.length > 0 && (
              <div className="card" style={{ padding: 6 }}>
                {options.map((o) => (
                  <button type="button" key={`${o.source}-${o.id ?? o.tmdbId}`} className="pill" style={{ margin: 4 }} onClick={() => pick(o)}>
                    {o.name} {o.year ? `(${o.year})` : ""} {o.kind === "SERIES" ? "· series" : ""}
                  </button>
                ))}
              </div>
            )}
            {choice?.kind === "SERIES" && seasons.length > 0 && (
              <div className="row">
                <label style={{ flex: 1 }}>Season
                  <select value={season} onChange={(e) => { setSeason(+e.target.value); setEpisode(1); }}>
                    {seasons.map((s) => <option key={s.number} value={s.number}>Season {s.number}</option>)}
                  </select>
                </label>
                <label style={{ flex: 1 }}>Episode
                  <select value={episode} onChange={(e) => setEpisode(+e.target.value)}>
                    {Array.from({ length: epCount }, (_, i) => <option key={i} value={i + 1}>Episode {i + 1}</option>)}
                  </select>
                </label>
              </div>
            )}
            <div>
              <div className="small muted">Your rating</div>
              <div className="rate">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} className={n <= rating ? "on" : ""} aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    onClick={() => setRating(n === rating ? 0 : n)}>★</button>
                ))}
              </div>
            </div>
            <label>Watched on<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label>Review (optional)<textarea value={review} onChange={(e) => setReview(e.target.value)} placeholder="What stayed with you?" /></label>
            <label className="check"><input type="checkbox" checked={rewatch} onChange={(e) => setRewatch(e.target.checked)} /> Rewatch</label>
            <label className="check"><input type="checkbox" checked={inCinema} onChange={(e) => setInCinema(e.target.checked)} /> Watched in a cinema (adds a ticket stub)</label>
            {inCinema && <label>Cinema<input type="text" value={cinema} onChange={(e) => setCinema(e.target.value)} placeholder="e.g. PVR Phoenix, Mumbai" /></label>}
            {error && <p className="error">{error}</p>}
            <div className="row">
              <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save log"}</button>
              <button type="button" className="btn ghost" onClick={() => ref.current?.close()}>Cancel</button>
            </div>
          </div>
        </form>
      </dialog>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
