"use client";
import { useEffect, useState } from "react";
import type { DesignResult } from "@/lib/types";
import { feet, type Piece } from "@/lib/words";
import { woodColor } from "./wood";

/** A small copy of the answer that stays in view while the pile is being changed. */
export function Now({ result, pieces, busy }: { result: DesignResult; pieces: Piece[]; busy: boolean }) {
  const [on, setOn] = useState(false);
  const roof = result.kind === "roof" ? result : null;

  useEffect(() => {
    const big = document.querySelector("#result .truss") ?? document.querySelector("#result .need");
    if (!big) return;
    // On once the pile or its form has reached the top part of the screen and the roof itself can't be seen.
    const inView = new Map<Element, boolean>();
    const read = (all: IntersectionObserverEntry[]) => {
      for (const e of all) inView.set(e.target, e.isIntersecting);
      setOn(!inView.get(big) && [...inView].some(([el, there]) => el !== big && there));
    };
    const roof = new IntersectionObserver(read), edit = new IntersectionObserver(read, { rootMargin: "0px 0px -70% 0px" });
    roof.observe(big);
    document.querySelectorAll(".pile, .yours").forEach((el) => edit.observe(el));
    return () => { roof.disconnect(); edit.disconnect(); };
  }, [result.kind]);

  const k = roof ? 170 / roof.shape.spanIn : 1, h = roof ? roof.shape.riseIn * k : 0;
  return (
    // The full answer is already read out from the result, so this copy is only for the eye.
    <div className="now" data-on={on} data-busy={busy} aria-hidden="true">
      <div>
        {roof ? <p><b>{roof.match.newIn < 1e-6 ? "No new wood" : `${feet(roof.match.newIn)} ft`}</b> {roof.match.newIn < 1e-6 ? "needed" : "of new wood"}</p> : <p><b>Can’t build it yet</b> See the missing boards above</p>}
        {roof && (
          <svg viewBox={`-5 -5 180 ${h + 10}`} strokeWidth={6} strokeLinecap="round">
            {roof.shape.bars.map((b, i) => {
              const p = roof.shape.joints[b.a]!, q = roof.shape.joints[b.b]!, old = pieces[i]?.boardId;
              return <line key={b.id} x1={p.x * k} y1={h - p.y * k} x2={q.x * k} y2={h - q.y * k} stroke={old ? woodColor(pieces[i]!.check.use) : "#fff"} strokeDasharray={old ? undefined : "1 9"} />;
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
