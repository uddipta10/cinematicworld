"use client";

import { useEffect, useRef } from "react";
import { REACTIONS, timecode, type ReactionKey } from "@/lib/format";

type Bin = Record<ReactionKey, number>;

/** Stacked bars of reactions across the runtime, redrawn at real pixel size on resize. */
export function ReactionTimeline({ bins, runtimeMin, label }: { bins: Bin[]; runtimeMin: number; label: string }) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const draw = () => {
      const W = el.clientWidth, H = el.clientHeight;
      if (!W) return;
      // Merge bins down on narrow screens.
      const factor = W < 520 && bins.length >= 60 ? 2 : 1;
      const data: Bin[] = [];
      for (let i = 0; i < bins.length; i += factor) {
        const merged = Object.fromEntries(REACTIONS.map((r) => [r.key, 0])) as Bin;
        for (let j = i; j < i + factor && j < bins.length; j++) REACTIONS.forEach((r) => (merged[r.key] += bins[j][r.key]));
        data.push(merged);
      }
      const totals = data.map((b) => REACTIONS.reduce((a, r) => a + b[r.key], 0));
      const max = Math.max(1, ...totals);
      const n = data.length, bw = W / n, base = H - 22, top = 26;
      let g = "";
      data.forEach((b, i) => {
        let y = base;
        REACTIONS.forEach((r) => {
          const h = (b[r.key] / max) * (base - top);
          y -= h;
          if (h > 0) g += `<rect x="${(i * bw + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="var(--${r.key})"/>`;
        });
      });
      const ticks = W < 520 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
      ticks.forEach((p) => {
        const x = Math.min(W - 30, Math.max(0, p * W - (p ? 15 : 0)));
        g += `<text x="${x}" y="${H - 4}" font-size="12" fill="var(--muted)">${timecode(p * runtimeMin * 60).slice(0, 4)}</text>`;
      });
      const peak = totals.indexOf(Math.max(...totals));
      if (totals[peak] > 0) {
        const kind = REACTIONS.slice().sort((a, b) => data[peak][b.key] - data[peak][a.key])[0];
        const px = (peak + 0.5) * bw;
        const text = `Biggest ${kind.label.toLowerCase()} at ${timecode((peak / n) * runtimeMin * 60).slice(0, 4)}`;
        g += `<line x1="${px}" x2="${px}" y1="16" y2="${base}" stroke="var(--ink)" stroke-dasharray="3 3" opacity=".5"/>`;
        g += `<text x="${Math.min(W - 150, Math.max(0, px - 70))}" y="12" font-size="13" font-weight="700" fill="var(--ink)">${text}</text>`;
      } else {
        g += `<text x="0" y="${H / 2}" font-size="15" fill="var(--muted)">No reactions yet. Start a watch room to add the first.</text>`;
      }
      el.innerHTML = g;
    };
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [bins, runtimeMin]);

  return (
    <>
      <div className="fig"><svg ref={svg} role="img" aria-label={label} /></div>
      <div className="legend" style={{ marginTop: 8 }}>
        {REACTIONS.map((r) => <span key={r.key} style={{ ["--c" as string]: `var(--${r.key})` }}>{r.label}</span>)}
      </div>
    </>
  );
}
