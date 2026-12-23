"use client";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Shape } from "@/lib/types";
import type { Piece } from "@/lib/words";

export interface Pose { x: number; y: number; len: number; thick: number; turn: number }

/** Pale wood is barely working, dark wood is near its limit. */
export function woodColor(use: number): string {
  const a = [240, 205, 150], b = [122, 46, 16], t = Math.min(1, Math.max(0, use));
  return `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(" ")})`;
}

const PAD = 14;
const MOVE_MS = 900, LAG_MS = 55;
const ease = (t: number) => 1 - (1 - t) ** 4;

export function layout(shape: Shape, pieces: Piece[], width: number) {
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
  return { height, poses, joints: shape.joints.map((_, i) => px(i)), thick, tags: placeTags(poses, pieces, width < 500) };
}

/** Slides a tag along its own piece when it would cover another tag. On a phone "NEW 3" is written "3". */
function placeTags(poses: Pose[], pieces: Piece[], small: boolean) {
  const done: { x: number; y: number; w: number; text: string }[] = [];
  poses.forEach((p, i) => {
    const text = small ? pieces[i]!.tag.replace("NEW ", "") : pieces[i]!.tag, w = text.length * 7.6 + 8, a = (p.turn * Math.PI) / 180;
    const spots = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3].map((k) => ({ x: p.x + Math.cos(a) * p.len * k, y: p.y + Math.sin(a) * p.len * k, w, text }));
    done.push(spots.find((s) => done.every((d) => Math.abs(d.x - s.x) >= (d.w + w) / 2 + 1 || Math.abs(d.y - s.y) >= 19)) ?? spots[0]!);
  });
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
  const [measured, setWidth] = useState(print ? 680 : 0);
  const width = print ? 680 : measured;

  useLayoutEffect(() => {
    if (print || !box.current) return;
    const el = box.current;
    const read = () => setWidth(el.clientWidth);
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, [print]);

  const view = width ? layout(shape, pieces, width) : null;
  const latest = useRef(view);
  useLayoutEffect(() => { latest.current = view; });
  const ready = !!view;

  useEffect(() => {
    if (print || !ready || !svg.current || !from?.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = pieces.map((p) => (p.boardId ? from.current!(p, svg.current!) : null));
    let t0 = 0, frame = 0; // the clock starts at the first frame
    const draw = (now: number) => {
      // Printing hides the drawing, so for a moment there is no layout to fly to.
      if (!latest.current) { frame = requestAnimationFrame(draw); return; }
      t0 ||= now;
      const goal = latest.current.poses;
      let busy = false;
      pieces.forEach((_, i) => {
        const g = groups.current[i], s = start[i], e = goal[i]!;
        if (!g) return;
        const t = ease(Math.min(1, Math.max(0, (now - t0 - i * LAG_MS) / MOVE_MS)));
        if (t < 1) busy = true;
        const mix = (a: number, b: number) => a + (b - a) * t;
        const at = s ? { x: mix(s.x, e.x), y: mix(s.y, e.y), len: mix(s.len, e.len), thick: mix(s.thick, e.thick), turn: mix(s.turn, e.turn) } : e;
        g.setAttribute("transform", place(at));
        g.style.opacity = s ? "1" : String(t);
        const r = g.firstElementChild!;
        r.setAttribute("x", String(-at.len / 2)); r.setAttribute("width", String(at.len));
        r.setAttribute("y", String(-at.thick / 2)); r.setAttribute("height", String(at.thick));
      });
      if (busy) frame = requestAnimationFrame(draw);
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
          {pieces.map((p, i) => {
            const e = view.poses[i]!, fresh = p.boardId === null;
            return (
              <g key={p.barId} ref={(n) => { groups.current[i] = n; }} transform={place(e)}>
                <rect x={-e.len / 2} y={-e.thick / 2} width={e.len} height={e.thick} rx={1.5}
                  fill={fresh || print ? "#fff" : woodColor(p.check.use)} stroke={fresh || print ? "#17324a" : "#5b2a10"}
                  strokeWidth={fresh ? 2 : 1.2} strokeDasharray={fresh ? "6 4" : undefined} />
              </g>
            );
          })}
          {view.joints.map((j, i) => <circle key={i} cx={j.x} cy={j.y} r={Math.max(3, view.thick * 0.2)} fill="#17324a" />)}
          {pieces.map((p, i) => {
            const { x, y, w, text } = view.tags[i]!;
            return (
              <g key={p.barId} className="tag" transform={`translate(${x} ${y})`}>
                <rect x={-w / 2} y={-9} width={w} height={18} rx={3} fill="#17324a" />
                <text textAnchor="middle" y={4.5} fill="#fff" fontSize={13} fontWeight={700}>{text}</text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
