"use client";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Shape } from "@/lib/types";
import { feetInches, type Piece } from "@/lib/words";

export interface Pose { x: number; y: number; len: number; thick: number; turn: number }

/** Pale wood is barely working, dark wood is near its limit. */
export function woodColor(use: number): string {
  const a = [240, 205, 150], b = [122, 46, 16], t = Math.min(1, Math.max(0, use));
  return `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(" ")})`;
}

const PAD = 14;
const MOVE_MS = 700, LAG_MS = 90;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
/** The order a truss goes up in: the tie, the insides, the roof edges, and new wood last. */
const TURN = { bottom: 0, web: 1, top: 2 } as const;

/** Three lines of wood grain along a piece. */
export function grain(len: number, thick: number): string {
  return [0.22, 0.45, 0.74].map((k, n) => `M${(-len / 2 + 6 + n * 17).toFixed(1)} ${((k - 0.5) * thick).toFixed(1)}H${(len / 2 - 9 - n * 11).toFixed(1)}`).join("");
}

export interface Tag { x: number; y: number; w: number; tall: number; text: string }

export function layout(shape: Shape, pieces: Piece[], width: number, long = false) {
  const scale = (width - PAD * 2) / shape.spanIn;
  const thick = Math.max(10, 3.5 * scale);
  const height = shape.riseIn * scale + thick * 2 + 8;
  const px = (j: number) => ({ x: PAD + shape.joints[j]!.x * scale, y: height - thick - 2 - shape.joints[j]!.y * scale });
  const poses = pieces.map((_, i): Pose => {
    const bar = shape.bars[i]!, a = px(bar.a), b = px(bar.b);
    let turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    if (turn > 90) turn -= 180; else if (turn < -90) turn += 180;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, len: Math.hypot(b.x - a.x, b.y - a.y), thick, turn };
  });
  return { height, poses, joints: shape.joints.map((_, i) => px(i)), thick, tags: (long && placeTags(poses, pieces, "long")) || placeTags(poses, pieces, width < 500 ? "tiny" : "short")! };
}

/**
 * Slides a tag along its own piece when it would cover another tag. On a phone "NEW 3" is written "3".
 * Long tags carry the length too. When they can't all fit, there are none, and the short ones are used.
 */
function placeTags(poses: Pose[], pieces: Piece[], size: "tiny" | "short" | "long"): Tag[] | null {
  const done: Tag[] = [], long = size === "long", tall = long ? 26 : 18;
  for (const [i, p] of poses.entries()) {
    const { tag, cutIn } = pieces[i]!, a = (p.turn * Math.PI) / 180;
    const text = long ? `${tag}: ${feetInches(cutIn)}` : size === "tiny" ? tag.replace("NEW ", "") : tag, w = long ? text.length * 8.4 + 14 : text.length * 7.6 + 8;
    const spots = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3].map((k) => ({ x: p.x + Math.cos(a) * p.len * k, y: p.y + Math.sin(a) * p.len * k, w, tall, text }));
    const spot = spots.find((s) => done.every((d) => Math.abs(d.x - s.x) >= (d.w + w) / 2 + 1 || Math.abs(d.y - s.y) >= tall + 1));
    if (!spot && long) return null;
    done.push(spot ?? spots[0]!);
  }
  return done;
}

const place = (p: Pose) => `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.turn.toFixed(2)})`;

/** The truss, drawn to scale. `from` gives each piece its place in the pile, so it can fly up from there. */
export function Truss({ shape, pieces, from, print }: {
  shape: Shape; pieces: Piece[]; from?: RefObject<((p: Piece, svg: SVGSVGElement) => Pose | null) | null>; print?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const groups = useRef<(SVGGElement | null)[]>([]);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const tags = useRef<(SVGGElement | null)[]>([]);
  /** Where each piece was last drawn, so a new shape is built out of the old one. */
  const last = useRef(new Map<string, Pose>());
  const [room, setRoom] = useState({ width: 0, high: 0 });
  const wide = print || room.width >= 860;
  // A steep roof on a wide screen would push the pile off it, so there the height decides.
  const width = print ? 1000 : wide ? Math.min(room.width, Math.round((room.high * 0.42 * shape.spanIn) / shape.riseIn)) : room.width;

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
    if (print || !ready || !svg.current || !from?.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = pieces.map((p) => last.current.get(p.tag) ?? (p.boardId ? from.current!(p, svg.current!) : null));
    const rank = (i: number) => (pieces[i]!.boardId ? TURN[shape.bars[i]!.role] : 3);
    const turn = pieces.map((_, i) => i).sort((a, b) => rank(a) - rank(b) || a - b).reduce<number[]>((all, i, n) => { all[i] = n; return all; }, []);
    last.current.clear();
    let t0 = 0, frame = 0; // the clock starts at the first frame
    const draw = (now: number) => {
      // Printing hides the drawing, so for a moment there is no layout to fly to.
      if (!latest.current) { frame = requestAnimationFrame(draw); return; }
      t0 ||= now;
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
        const [r, lines] = g.children;
        r!.setAttribute("x", String(-at.len / 2)); r!.setAttribute("width", String(at.len));
        r!.setAttribute("y", String(-at.thick / 2)); r!.setAttribute("height", String(at.thick));
        lines?.setAttribute("d", grain(at.len, at.thick));
        // A tag or a joint only shows once the wood is there.
        if (tags.current[i]) tags.current[i]!.style.visibility = landed[i] ? "" : "hidden";
      });
      dots.current.forEach((d, j) => { if (d) d.style.visibility = shape.bars.every((b, i) => landed[i] || (b.a !== j && b.b !== j)) ? "" : "hidden"; });
      if (landed.includes(false)) frame = requestAnimationFrame(draw);
    };
    draw(0);
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [shape, pieces, from, ready, print]);

  const spanFt = shape.spanIn / 12;
  return (
    <div ref={box} className="truss">
      {view && (
        <svg ref={svg} width={width} height={view.height} viewBox={`0 0 ${width} ${view.height}`} role="img"
          aria-label={`Truss drawing, ${spanFt} ft wide, ${pieces.length} pieces. The cut list gives every piece.`} data-testid="truss" data-shape={shape.id}>
          {/* The shape that was picked, waiting for its boards. */}
          {!print && <path d={shape.bars.map((b) => `M${view.joints[b.a]!.x} ${view.joints[b.a]!.y}L${view.joints[b.b]!.x} ${view.joints[b.b]!.y}`).join("")} stroke="#fff" strokeOpacity={0.5} strokeWidth={view.thick - 2} />}
          {pieces.map((p, i) => {
            const e = view.poses[i]!, fresh = p.boardId === null;
            return (
              <g key={p.barId} ref={(n) => { groups.current[i] = n; }} transform={place(e)}>
                <rect x={-e.len / 2} y={-e.thick / 2} width={e.len} height={e.thick} rx={1.5}
                  fill={fresh || print ? "#fff" : woodColor(p.check.use)} stroke={fresh || print ? "#17324a" : "#5b2a10"}
                  strokeWidth={fresh ? 2 : 1.2} strokeDasharray={fresh ? "6 4" : undefined} />
                {wide && !fresh && !print && <path d={grain(e.len, e.thick)} stroke="#5b2a10" strokeOpacity={0.28} />}
              </g>
            );
          })}
          {view.joints.map((j, i) => <circle key={i} ref={(n) => { dots.current[i] = n; }} cx={j.x} cy={j.y} r={Math.max(3, view.thick * 0.2)} fill="#17324a" />)}
          {pieces.map((p, i) => {
            const { x, y, w, tall, text } = view.tags[i]!, big = tall > 18;
            return (
              <g key={p.barId} ref={(n) => { tags.current[i] = n; }} className="tag" transform={`translate(${x} ${y})`}>
                <rect x={-w / 2} y={-tall / 2} width={w} height={tall} rx={3} fill="#17324a" />
                <text textAnchor="middle" y={big ? 5.5 : 4.5} fill="#fff" fontSize={big ? 16 : 13} fontWeight={700}>{text}</text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
