"use client";

import { useRouter } from "next/navigation";
import { post, PostForm } from "./Buttons";

export type DebateView = {
  id: string;
  claim: string;
  agree: number;
  disagree: number;
  myVote: "AGREE" | "DISAGREE" | null;
  args: { id: string; who: string; side: string; body: string }[];
};

export function DebateCard({ d }: { d: DebateView }) {
  const router = useRouter();
  const total = d.agree + d.disagree;
  const pct = total ? Math.round((d.agree / total) * 100) : 50;
  const vote = async (side: "AGREE" | "DISAGREE") => { await post(`/api/debates/${d.id}/vote`, { side }); router.refresh(); };

  return (
    <div className="card">
      <h3>Defend your rating</h3>
      <p style={{ margin: "6px 0 12px", fontWeight: 600 }}>&ldquo;{d.claim}&rdquo;</p>
      <div className="vote" aria-label={`${pct}% agree out of ${total} votes`}>
        <div style={{ width: `${pct}%`, background: "var(--laugh)" }}>Agree {pct}%</div>
        <div style={{ width: `${100 - pct}%`, background: "var(--wow)" }}>{100 - pct}%</div>
      </div>
      <div className="row" style={{ margin: "12px 0" }}>
        <button className={`pill${d.myVote === "AGREE" ? " on" : ""}`} onClick={() => vote("AGREE")}>I agree</button>
        <button className={`pill${d.myVote === "DISAGREE" ? " on" : ""}`} onClick={() => vote("DISAGREE")}>I disagree</button>
      </div>
      {d.args.map((a) => (
        <p key={a.id} className="small" style={{ margin: "8px 0" }}>
          <b>{a.who}</b> <span className="muted">{a.side === "AGREE" ? "agrees" : "disagrees"}</span>: {a.body}
        </p>
      ))}
      {d.myVote ? <PostForm url={`/api/debates/${d.id}/args`} placeholder="Make your case" /> : <p className="small muted">Vote to add your argument.</p>}
    </div>
  );
}
