"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { post } from "./Buttons";

export type EpisodeView = { id: string; number: number; posts: number; unlocked: boolean };
export type SeasonView = { number: number; episodes: EpisodeView[] };

type Post = { id: string; who: string; body: string };

/**
 * Episode checklist with spoiler-safe threads. The lock is enforced by the API
 * (/api/episodes/:id/posts returns 403 until you log the episode); the UI just mirrors it.
 */
export function EpisodeList({ titleId, seasons, progress }: { titleId: string; seasons: SeasonView[]; progress: { season: number; episode: number } }) {
  const router = useRouter();
  const [season, setSeason] = useState(progress.season || 1);
  const [open, setOpen] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const current = seasons.find((s) => s.number === season) ?? seasons[0];
  if (!current) return null;
  const nextLocked = current.episodes.find((e) => !e.unlocked);

  async function loadThread(id: string) {
    if (open === id) return setOpen(null);
    const res = await fetch(`/api/episodes/${id}/posts`);
    if (!res.ok) return;
    setPosts((await res.json()).posts);
    setOpen(id);
  }

  async function markWatched(ep: EpisodeView) {
    setBusy(ep.id);
    await post("/api/logs", { titleId, episodeId: ep.id });
    setBusy(null);
    router.refresh();
  }

  async function send(id: string) {
    if (!draft.trim()) return;
    await post(`/api/episodes/${id}/posts`, { body: draft });
    setDraft("");
    const res = await fetch(`/api/episodes/${id}/posts`);
    setPosts((await res.json()).posts);
  }

  return (
    <section style={{ marginTop: 34 }}>
      <h2>Episodes and spoiler-safe threads</h2>
      <p className="muted" style={{ margin: "6px 0 12px" }}>
        You are up to {progress.season ? `Season ${progress.season}, Episode ${progress.episode}` : "the start"}. Threads after that stay locked.
      </p>
      <div className="row">
        {seasons.map((s) => (
          <button key={s.number} className={`pill${s.number === season ? " on" : ""}`} onClick={() => { setSeason(s.number); setOpen(null); }}>
            Season {s.number}
          </button>
        ))}
      </div>
      <div style={{ marginTop: 8 }}>
        {current.episodes.map((ep) => (
          <div key={ep.id}>
            <div className="ep">
              <button className={`tick${ep.unlocked ? " on" : ""}`} disabled={ep.unlocked || busy === ep.id}
                onClick={() => markWatched(ep)} aria-label={`Mark season ${season} episode ${ep.number} watched`}>
                {ep.unlocked ? "✓" : ep.number}
              </button>
              <div><b>Season {season}, Episode {ep.number}</b><div className="small muted">{ep.posts} posts in the episode thread</div></div>
              {ep.unlocked
                ? <button className="pill" onClick={() => loadThread(ep.id)}>{open === ep.id ? "Close thread" : "Open thread"}</button>
                : <span className="small muted">Watch to unlock</span>}
            </div>
            {open === ep.id && (
              <div className="thread">
                {posts.length ? posts.map((p) => <p key={p.id} className="small" style={{ margin: "0 0 6px" }}><b>{p.who}</b>: {p.body}</p>)
                  : <p className="small muted" style={{ margin: "0 0 6px" }}>No posts yet. Start the thread.</p>}
                <form className="row" onSubmit={(e) => { e.preventDefault(); send(ep.id); }}>
                  <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add to the thread" style={{ flex: 1 }} maxLength={2000} aria-label="Your post" />
                  <button className="btn">Post</button>
                </form>
              </div>
            )}
            {nextLocked?.id === ep.id && (
              <div className="thread">
                <p className="small muted" style={{ margin: 0 }}>People are talking about this episode. Mark it watched to read along; nothing is shown before that.</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
