"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

async function post(url: string, body?: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data;
}

export function LikeButton({ logId, liked: initialLiked, count: initialCount }: { logId: string; liked: boolean; count: number }) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  return (
    <button className={`pill${liked ? " on" : ""}`} aria-pressed={liked}
      onClick={async () => {
        setLiked(!liked); setCount(count + (liked ? -1 : 1)); // optimistic
        try { const d = await post(`/api/logs/${logId}/like`); setLiked(d.liked); setCount(d.count); }
        catch { setLiked(liked); setCount(count); }
      }}>
      {liked ? "♥" : "♡"} {count || "Like"}
    </button>
  );
}

export function JoinButton({ slug, joined }: { slug: string; joined: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className={`btn${joined ? " ghost" : ""}`} disabled={busy}
      onClick={async () => { setBusy(true); try { await post(`/api/clubs/${slug}/join`); router.refresh(); } finally { setBusy(false); } }}>
      {joined ? "Joined" : "Join club"}
    </button>
  );
}

export function StartRoomButton({ titleId }: { titleId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn blue" disabled={busy}
      onClick={async () => { setBusy(true); try { const { id } = await post("/api/rooms", { titleId }); router.push(`/room/${id}`); } finally { setBusy(false); } }}>
      Start a watch room
    </button>
  );
}

/** A one-line composer that POSTs { body } to `url`, then refreshes the page. */
export function PostForm({ url, placeholder }: { url: string; placeholder: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  return (
    <form className="row" style={{ marginTop: 12 }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        try { await post(url, { body: text }); setText(""); setError(""); router.refresh(); }
        catch (err) { setError((err as Error).message); }
      }}>
      <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} style={{ flex: 1 }} maxLength={2000} aria-label={placeholder} />
      <button className="btn">Post</button>
      {error && <p className="error" style={{ width: "100%" }}>{error}</p>}
    </form>
  );
}

export { post };
