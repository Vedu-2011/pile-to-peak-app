import type { Bar, Family, Joint, Role, Shape } from "./types";

export const PITCHES = [4, 5, 6, 7, 8, 9] as const;

const pct = (n: number) => String(Math.round(n * 100));

function build(id: string, family: Family, spanIn: number, pitch: number, joints: [string, number, number][], bars: [number, number, Role][]): Shape {
  return {
    id, family, spanIn, pitch,
    riseIn: (spanIn / 2) * (pitch / 12),
    joints: joints.map(([jid, x, y]): Joint => ({ id: jid, x, y })),
    bars: bars.map(([a, b, role]): Bar => ({ id: `${joints[a]![0]}${joints[b]![0]}`, a, b, role })),
    pin: 0,
    roller: 1,
  };
}

/** Two rafters, a tie in two pieces, and one post. */
export function kingPost(spanIn: number, pitch: number): Shape {
  const half = spanIn / 2, rise = (half * pitch) / 12;
  return build(`king-p${pitch}`, "king", spanIn, pitch,
    [["A", 0, 0], ["B", spanIn, 0], ["P", half, rise], ["M", half, 0]],
    [[0, 2, "top"], [2, 1, "top"], [0, 3, "bottom"], [3, 1, "bottom"], [3, 2, "web"]]);
}

/** King post with two struts. left and right = how far up each rafter its strut lands, 0 to 1. */
export function kingStruts(spanIn: number, pitch: number, left: number, right: number): Shape {
  const half = spanIn / 2, rise = (half * pitch) / 12;
  return build(`king-struts-p${pitch}-l${pct(left)}-r${pct(right)}`, "king-struts", spanIn, pitch,
    [["A", 0, 0], ["B", spanIn, 0], ["P", half, rise], ["M", half, 0],
      ["C", half * left, rise * left], ["D", spanIn - half * right, rise * right]],
    [[0, 4, "top"], [4, 2, "top"], [2, 5, "top"], [5, 1, "top"],
      [0, 3, "bottom"], [3, 1, "bottom"], [3, 2, "web"], [4, 3, "web"], [5, 3, "web"]]);
}

function sevenJoints(id: string, family: Family, spanIn: number, pitch: number, up: number, e: number): Shape {
  const half = spanIn / 2, rise = (half * pitch) / 12;
  return build(id, family, spanIn, pitch,
    [["A", 0, 0], ["B", spanIn, 0], ["P", half, rise],
      ["C", half * up, rise * up], ["D", spanIn - half * up, rise * up],
      ["E", e, 0], ["F", spanIn - e, 0]],
    [[0, 3, "top"], [3, 2, "top"], [2, 4, "top"], [4, 1, "top"],
      [0, 5, "bottom"], [5, 6, "bottom"], [6, 1, "bottom"],
      [3, 5, "web"], [5, 2, "web"], [2, 6, "web"], [6, 4, "web"]]);
}

/** Two upright posts under the rafter joints, with two boards from their feet to the peak. */
export function queenPost(spanIn: number, pitch: number, up: number): Shape {
  return sevenJoints(`queen-p${pitch}-t${pct(up)}`, "queen", spanIn, pitch, up, (spanIn / 2) * up);
}

/** The W-shaped truss in most new houses. foot = where the W touches the tie, as a share of the span. */
export function fink(spanIn: number, pitch: number, up = 0.5, foot = 1 / 3): Shape {
  return sevenJoints(`fink-p${pitch}-t${pct(up)}-b${pct(foot)}`, "fink", spanIn, pitch, up, spanIn * foot);
}

/** Every shape the app tries at one span. Order is fixed, so ties always break the same way. */
export function allShapes(spanIn: number): Shape[] {
  const out: Shape[] = [];
  const ups = [0.4, 0.45, 0.5, 0.55, 0.6];
  for (const p of PITCHES) {
    out.push(kingPost(spanIn, p));
    // Left and right mirror each other under an even load, so each pair is listed once.
    ups.forEach((l, i) => ups.slice(i).forEach((r) => out.push(kingStruts(spanIn, p, l, r))));
    for (const t of [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7]) out.push(queenPost(spanIn, p, t));
    for (const t of [0.4, 0.45, 0.5, 0.55, 0.6]) for (const b of [0.28, 0.3, 1 / 3, 0.36, 0.4]) out.push(fink(spanIn, p, t, b));
  }
  return out;
}

export function barLength(s: Shape, bar: Bar): number {
  const a = s.joints[bar.a]!, b = s.joints[bar.b]!;
  return Math.hypot(b.x - a.x, b.y - a.y);
}
