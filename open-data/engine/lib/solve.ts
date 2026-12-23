import type { Joint, JointForce, Load, Shape } from "./types";
import { barLength } from "./shapes";

export interface Frame {
  joints: Pick<Joint, "x" | "y">[];
  bars: { a: number; b: number; ea: number }[];
  /** Directions that cannot move. */
  held: { joint: number; x: boolean; y: boolean }[];
}

export interface Solved {
  /** One per bar. Positive = pulled. */
  forces: number[];
  moves: { x: number; y: number }[];
}

/**
 * Pushes and pulls must cancel at every joint. Each bar pulls back in proportion to how much it
 * stretches, which gives two equations per joint. Returns null when the frame can fold.
 */
export function solveFrame(f: Frame, loads: JointForce[]): Solved | null {
  const n = f.joints.length * 2;
  const k = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  const geo = f.bars.map((b) => {
    const dx = f.joints[b.b]!.x - f.joints[b.a]!.x, dy = f.joints[b.b]!.y - f.joints[b.a]!.y;
    const len = Math.hypot(dx, dy);
    return { c: dx / len, s: dy / len, k: b.ea / len, dofs: [b.a * 2, b.a * 2 + 1, b.b * 2, b.b * 2 + 1] };
  });
  for (const g of geo) {
    const v = [-g.c, -g.s, g.c, g.s];
    g.dofs.forEach((r, i) => g.dofs.forEach((c, j) => { k[r]![c]! += g.k * v[i]! * v[j]!; }));
  }
  for (const l of loads) { k[l.joint * 2]![n]! += l.fx; k[l.joint * 2 + 1]![n]! += l.fy; }

  const held = new Set<number>();
  for (const h of f.held) { if (h.x) held.add(h.joint * 2); if (h.y) held.add(h.joint * 2 + 1); }
  const free = Array.from({ length: n }, (_, i) => i).filter((i) => !held.has(i));
  const m = free.map((r) => [...free.map((c) => k[r]![c]!), k[r]![n]!]);
  const x = gauss(m);
  if (!x) return null;

  const u = new Array<number>(n).fill(0);
  free.forEach((d, i) => { u[d] = x[i]!; });
  return {
    forces: geo.map((g) => {
      const [ax, ay, bx, by] = g.dofs.map((d) => u[d]!) as [number, number, number, number];
      return g.k * ((bx - ax) * g.c + (by - ay) * g.s);
    }),
    moves: f.joints.map((_, i) => ({ x: u[i * 2]!, y: u[i * 2 + 1]! })),
  };
}

function gauss(m: number[][]): number[] | null {
  const n = m.length;
  const scale = Math.max(...m.flatMap((r) => r.slice(0, n).map(Math.abs)));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[p]![c]!)) p = r;
    if (!(Math.abs(m[p]![c]!) > scale * 1e-10)) return null;
    [m[c], m[p]] = [m[p]!, m[c]!];
    for (let r = c + 1; r < n; r++) {
      const q = m[r]![c]! / m[c]![c]!;
      if (q) for (let j = c; j <= n; j++) m[r]![j]! -= q * m[c]![j]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = m[r]![n]!;
    for (let j = r + 1; j < n; j++) s -= m[r]![j]! * x[j]!;
    x[r] = s / m[r]![r]!;
  }
  return x;
}

/** Pounds on each inch of level ground that one truss carries. */
export const lineLoad = (load: Load) => (load.psf / 144) * load.spacingIn;

/** The roof rests on the top boards. Each one hands half its load to the joint at each end. */
export function roofLoads(s: Shape, load: Load): JointForce[] {
  const w = lineLoad(load);
  const out = s.joints.map((_, joint): JointForce => ({ joint, fx: 0, fy: 0 }));
  for (const b of s.bars) {
    if (b.role !== "top") continue;
    const half = (w * Math.abs(s.joints[b.b]!.x - s.joints[b.a]!.x)) / 2;
    out[b.a]!.fy -= half;
    out[b.b]!.fy -= half;
  }
  return out;
}

export function solveShape(s: Shape, loads: JointForce[], ea = 1.6e6 * 5.25): Solved | null {
  return solveFrame({
    joints: s.joints,
    bars: s.bars.map((b) => ({ a: b.a, b: b.b, ea })),
    held: [{ joint: s.pin, x: true, y: true }, { joint: s.roller, x: false, y: true }],
  }, loads);
}

/** What is left over at each joint once loads and bar forces are added up. Supports are skipped where they push back. */
export function imbalance(s: Shape, loads: JointForce[], forces: number[]): number {
  const r = s.joints.map(() => ({ x: 0, y: 0 }));
  for (const l of loads) { r[l.joint]!.x += l.fx; r[l.joint]!.y += l.fy; }
  s.bars.forEach((b, i) => {
    const a = s.joints[b.a]!, e = s.joints[b.b]!, len = barLength(s, b);
    const fx = (forces[i]! * (e.x - a.x)) / len, fy = (forces[i]! * (e.y - a.y)) / len;
    r[b.a]!.x += fx; r[b.a]!.y += fy; r[b.b]!.x -= fx; r[b.b]!.y -= fy;
  });
  return Math.max(...r.flatMap((v, i) => [i === s.pin ? 0 : Math.abs(v.x), i === s.pin || i === s.roller ? 0 : Math.abs(v.y)]));
}
