"use client";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Shape } from "@/lib/types";
import type { Piece } from "@/lib/words";
import { layout, type Pose } from "./layout";
import { Cap } from "./Cap";
import { grain, woodColor } from "./wood";

const MOVE_MS = 650, LAG_MS = 70;
/** After a tap on the first screen the page moves down to the workbench first. */
const WAIT_MS = 420;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
/** The order a truss goes up in: the tie, the insides, the roof edges, and new wood last. */
const TURN = { bottom: 0, web: 1, top: 2 } as const;

const place = (p: Pose) => `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.turn.toFixed(2)})`;

/** The truss, drawn to scale. `from` gives each piece its place in the pile, so it can fly up from there. */
export function Truss({ shape, pieces, from, print, play = 0, onUp }: {
  shape: Shape; pieces: Piece[]; from?: RefObject<((p: Piece, svg: SVGSVGElement) => Pose | null) | null>; print?: boolean;
  /** Goes up by one for each time the boards should fly out of the pile. */
  play?: number;
  /** Called once every piece is in its place. */
  onUp?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const groups = useRef<(SVGGElement | null)[]>([]);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const tags = useRef<(SVGGElement | null)[]>([]);
  const cap = useRef<SVGGElement>(null);
  /** Where each piece was last drawn, so a new shape is built out of the old one. */
  const last = useRef(new Map<string, Pose>());
  const played = useRef(0);
  const [room, setRoom] = useState({ width: 0, high: 0 });
  const wide = print || room.width >= 860;
  // A steep roof on a wide screen would push the pile off it, so there the height decides.
  const width = print ? 1000 : room.width >= 500 ? Math.min(room.width, Math.round((room.high * 0.42 * shape.spanIn) / shape.riseIn)) : room.width;

  useLayoutEffect(() => {
    if (print || !box.current) return;
    const el = box.current;
    const read = () => setRoom((r) => (r.width === el.clientWidth ? r : { width: el.clientWidth, high: innerHeight }));
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, [print]);

  const view = width ? layout(shape, pieces, width, wide) : null;
  const latest = useRef(view);
  useLayoutEffect(() => { latest.current = view; });
  const ready = !!view;

  useLayoutEffect(() => {
    if (print || !ready || !svg.current || !from?.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { onUp?.(); return; }
    const again = played.current !== play;
    played.current = play;
    if (again) last.current.clear();
    // The first answer is simply there. It is built out of the pile when someone asks for it.
    else if (!last.current.size) { pieces.forEach((p, i) => last.current.set(p.tag, latest.current!.poses[i]!)); onUp?.(); return; }
    const start = pieces.map((p) => last.current.get(p.tag) ?? (p.boardId ? from.current!(p, svg.current!) : null));
    const rank = (i: number) => (pieces[i]!.boardId ? TURN[shape.bars[i]!.role] : 3);
    const turn = pieces.map((_, i) => i).sort((a, b) => rank(a) - rank(b) || a - b).reduce<number[]>((all, i, n) => { all[i] = n; return all; }, []);
    last.current.clear();
    let t0 = 0, frame = 0; // the clock starts at the first frame
    const draw = (now: number) => {
      // Printing hides the drawing, so for a moment there is no layout to fly to.
      if (!latest.current) { frame = requestAnimationFrame(draw); return; }
      t0 ||= now && now + (again ? WAIT_MS : 0);
      const goal = latest.current.poses, landed: boolean[] = [];
      pieces.forEach((p, i) => {
        const g = groups.current[i], s = start[i], e = goal[i]!;
        const t = ease(Math.min(1, Math.max(0, (now - t0 - turn[i]! * LAG_MS) / MOVE_MS)));
        landed[i] = t >= 1;
        if (!g) return;
        const mix = (a: number, b: number) => a + (b - a) * t;
        const at = s ? { x: mix(s.x, e.x), y: mix(s.y, e.y), len: mix(s.len, e.len), thick: mix(s.thick, e.thick), turn: mix(s.turn, e.turn) } : e;
        last.current.set(p.tag, at);
        g.setAttribute("transform", place(at));
        g.style.opacity = s ? "1" : String(t);
        const [r, wood] = g.children;
        for (const part of [r, wood]) {
          part?.setAttribute("x", String(-at.len / 2)); part?.setAttribute("width", String(at.len));
          part?.setAttribute("y", String(-at.thick / 2)); part?.setAttribute("height", String(at.thick));
        }
        // A tag or a joint only shows once the wood is there.
        if (tags.current[i]) tags.current[i]!.style.visibility = landed[i] ? "" : "hidden";
      });
      dots.current.forEach((d, j) => { if (d) d.style.visibility = shape.bars.every((b, i) => landed[i] || (b.a !== j && b.b !== j)) ? "" : "hidden"; });
      if (cap.current) cap.current.style.visibility = latest.current.cap?.bars.every((i) => landed[i]) ? "" : "hidden";
      if (landed.includes(false)) frame = requestAnimationFrame(draw); else onUp?.();
    };
    draw(0);
    return () => cancelAnimationFrame(frame);
  }, [shape, pieces, from, ready, print, play, onUp]);

  const spanFt = shape.spanIn / 12;
  return (
    <div ref={box} className="truss">
      {view && (
        <svg ref={svg} width={width} height={view.height} viewBox={`0 0 ${width} ${view.height}`} role="img"
          aria-label={`Truss drawing, ${spanFt} ft wide, ${pieces.length} pieces. The cut list gives every piece.`} data-testid="truss" data-shape={shape.id}>
          {/* The shape that was picked, waiting for its boards. */}
          {!print && <path d={shape.bars.map((b) => `M${view.joints[b.a]!.x} ${view.joints[b.a]!.y}L${view.joints[b.b]!.x} ${view.joints[b.b]!.y}`).join("")} stroke="#17324a" strokeOpacity={0.07} strokeWidth={view.thick - 2} />}
          {pieces.map((p, i) => {
            const e = view.poses[i]!, fresh = p.boardId === null;
            return (
              <g key={p.barId} className={fresh ? undefined : "old"} ref={(n) => { groups.current[i] = n; }} transform={place(e)}>
                <rect x={-e.len / 2} y={-e.thick / 2} width={e.len} height={e.thick} rx={1.5}
                  fill={fresh || print ? "#fff" : woodColor(p.check.use)} stroke={fresh || print ? "#17324a" : "#5b2a10"}
                  strokeWidth={fresh ? 2 : 1.2} strokeDasharray={fresh ? "6 4" : undefined} />
                {!fresh && !print && <image href={grain(i)} x={-e.len / 2} y={-e.thick / 2} width={e.len} height={e.thick} preserveAspectRatio="xMidYMid slice" />}
              </g>
            );
          })}
          <g ref={cap} className="cap"><Cap cap={view.cap} pieces={pieces} bare={print} /></g>
          {view.joints.map((j, i) => <circle key={i} ref={(n) => { dots.current[i] = n; }} cx={j.x} cy={j.y} r={Math.max(3, view.thick * 0.2)} fill="#17324a" />)}
          {pieces.map((p, i) => {
            const { x, y, w, tall, text } = view.tags[i]!, big = tall > 20;
            return (
              <g key={p.barId} ref={(n) => { tags.current[i] = n; }} className="tag" transform={`translate(${x} ${y})`}>
                <rect x={-w / 2} y={-tall / 2} width={w} height={tall} rx={3} fill="#17324a" />
                <text textAnchor="middle" y={5.5} fill="#fff" fontSize={big ? 16 : 15} fontWeight={700}>{text}</text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
