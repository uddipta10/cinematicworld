"use client";

import { useEffect, useRef, useState } from "react";
import { REACTIONS, timecode, type ReactionKey } from "@/lib/format";
import { post } from "./Buttons";

type RoomEvent = { id: string; kind: "REACTION" | "CHAT"; reaction: ReactionKey | null; text: string | null; atSecond: number; createdAt: string; who: string };
type Clock = { second: number; playing: boolean; ended: boolean };

const POLL_MS = 2000;

/**
 * Second-screen watch room. Everyone watches on their own service; the room
 * keeps a shared clock and streams reactions and chat. Uses polling so it
 * works anywhere; swap `poll` for a WebSocket subscription when you go real-time.
 */
export function WatchRoom({ roomId, runtimeMin, isHost, initial }: { roomId: string; runtimeMin: number; isHost: boolean; initial: Clock }) {
  const [clock, setClock] = useState(initial);
  const [shown, setShown] = useState(initial.second);
  const [events, setEvents] = useState<RoomEvent[]>([]);
  const [floats, setFloats] = useState<{ id: string; label: string; key: ReactionKey; left: number }[]>([]);
  const [msg, setMsg] = useState("");
  const last = useRef<string | null>(null);
  const synced = useRef({ second: initial.second, at: Date.now() });
  const chatBox = useRef<HTMLDivElement>(null);

  // Poll the server for the clock and new events.
  useEffect(() => {
    let alive = true;
    const prev = { current: false }; // skip the float animation for history loaded on first poll
    const poll = async () => {
      const q = last.current ? `?after=${encodeURIComponent(last.current)}` : "";
      const res = await fetch(`/api/rooms/${roomId}${q}`, { cache: "no-store" });
      if (!res.ok || !alive) return;
      const data: { clock: Clock; events: RoomEvent[] } = await res.json();
      setClock(data.clock);
      synced.current = { second: data.clock.second, at: Date.now() };
      if (data.events.length) {
        last.current = data.events[data.events.length - 1].createdAt;
        setEvents((prev) => [...prev, ...data.events].slice(-200));
        const fresh = data.events.filter((e) => e.kind === "REACTION" && e.reaction);
        if (fresh.length && prev.current) {
          setFloats((f) => [...f, ...fresh.map((e) => ({ id: e.id, key: e.reaction!, label: `${e.who}: ${REACTIONS.find((r) => r.key === e.reaction)?.label}`, left: 10 + Math.random() * 75 }))]);
        }
        prev.current = true;
      }
    };
    poll();
    const iv = setInterval(poll, POLL_MS);
    return () => { alive = false; clearInterval(iv); };
  }, [roomId]);

  // Tick the displayed clock smoothly between polls.
  useEffect(() => {
    const iv = setInterval(() => {
      const { second, at } = synced.current;
      setShown(clock.playing ? Math.min(runtimeMin * 60, second + (Date.now() - at) / 1000) : second);
    }, 250);
    return () => clearInterval(iv);
  }, [clock.playing, runtimeMin]);

  useEffect(() => { chatBox.current?.scrollTo(0, chatBox.current.scrollHeight); }, [events.length]);
  useEffect(() => {
    if (!floats.length) return;
    const t = setTimeout(() => setFloats((f) => f.slice(1)), 2700);
    return () => clearTimeout(t);
  }, [floats]);

  const react = (reaction: ReactionKey) => post(`/api/rooms/${roomId}/events`, { kind: "REACTION", reaction });
  const control = async (body: object) => {
    await fetch(`/api/rooms/${roomId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  };

  return (
    <div className="grid" style={{ marginTop: 16 }}>
      <section>
        <div className="screen">
          <div className="tc">{timecode(shown)}</div>
          {floats.map((f) => (
            <span key={f.id} className="float" style={{ background: `var(--${f.key})`, left: `${f.left}%` }}>{f.label}</span>
          ))}
        </div>
        {isHost ? (
          <div className="row" style={{ margin: "12px 0" }}>
            <button className="btn" onClick={() => control({ playing: !clock.playing })}>{clock.playing ? "Pause for everyone" : "Play for everyone"}</button>
            <input type="range" min={0} max={runtimeMin * 60} value={Math.floor(shown)} style={{ flex: 1, accentColor: "var(--pop)" }}
              aria-label="Playback position" onChange={(e) => control({ positionSec: +e.target.value })} />
          </div>
        ) : (
          <p className="small muted" style={{ margin: "12px 0" }}>{clock.ended ? "This room has ended." : clock.playing ? "The host controls playback. Press play on your own screen at the same timecode." : "Paused by the host."}</p>
        )}
        <div className="reacts">
          {REACTIONS.map((r) => (
            <button key={r.key} style={{ ["--c" as string]: `var(--${r.key})` }} disabled={clock.ended} onClick={() => react(r.key)}>{r.label}</button>
          ))}
        </div>
      </section>
      <aside className="card">
        <h3>In the room</h3>
        <div className="chat" ref={chatBox} style={{ marginTop: 10 }}>
          {events.length ? events.map((e) => (
            <p key={e.id}><time>{timecode(e.atSecond)}</time><b>{e.who}</b>{" "}
              {e.kind === "CHAT" ? e.text : `reacted ${REACTIONS.find((r) => r.key === e.reaction)?.label.toLowerCase()}`}</p>
          )) : <p className="muted">Nothing yet. React when something lands.</p>}
        </div>
        <form className="row" style={{ marginTop: 10 }}
          onSubmit={async (e) => { e.preventDefault(); if (!msg.trim()) return; await post(`/api/rooms/${roomId}/events`, { kind: "CHAT", text: msg }); setMsg(""); }}>
          <input type="text" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Say something" style={{ flex: 1 }} maxLength={300} aria-label="Chat message" disabled={clock.ended} />
          <button className="btn" disabled={clock.ended}>Send</button>
        </form>
      </aside>
    </div>
  );
}
