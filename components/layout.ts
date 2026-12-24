import type { Shape } from "@/lib/types";
import { feetInches, type Piece } from "@/lib/words";

export interface Pose { x: number; y: number; len: number; thick: number; turn: number }
export interface Tag { x: number; y: number; w: number; tall: number; text: string }

const PAD = 14;
/** On a small truss an outside board's tag moves off it, straight out, far enough that a level tag clears a sloped board. */
const step = (p: Pose, role: Shape["bars"][number]["role"], small: boolean) => {
  const a = (p.turn * Math.PI) / 180, by = !small || role === "web" ? 0 : p.thick / 2 + 1 + 10 * Math.cos(a) + 18 * Math.abs(Math.sin(a)), d = role === "top" ? -by : by;
  return { x: -Math.sin(a) * d, y: Math.cos(a) * d };
};

/** Where every piece, joint and tag of a truss goes, in a drawing this many pixels wide. */
export function layout(shape: Shape, pieces: Piece[], width: number, long = false) {
  const scale = (width - PAD * 2) / shape.spanIn;
  const thick = Math.max(10, 3.5 * scale);
  // A small truss would vanish under its tags, so there the outside boards wear theirs outside.
  const small = width < 500, over = small ? 14 : 0, under = small ? 22 : 0;
  const height = shape.riseIn * scale + thick * 2 + 8 + over + under;
  const px = (j: number) => ({ x: PAD + shape.joints[j]!.x * scale, y: height - under - thick - 2 - shape.joints[j]!.y * scale });
  const poses = pieces.map((_, i): Pose => {
    const bar = shape.bars[i]!, a = px(bar.a), b = px(bar.b);
    let turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    if (turn > 90) turn -= 180; else if (turn < -90) turn += 180;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, len: Math.hypot(b.x - a.x, b.y - a.y), thick, turn };
  });
  const outs = poses.map((p, i) => step(p, shape.bars[i]!.role, small)), joints = shape.joints.map((_, i) => px(i));
  return { height, poses, joints, thick, outs, cap: capOf(shape, poses, joints, thick), tags: (long && placeTags(poses, outs, pieces, "long")) || placeTags(poses, outs, pieces, small ? "tiny" : "short")! };
}

/** Two square-cut boards leave a notch where they meet at the peak. This is the bit of wood that closes it. */
function capOf(shape: Shape, poses: Pose[], joints: { x: number; y: number }[], thick: number) {
  const joint = shape.joints.reduce((top, j, i, all) => (j.y > all[top]!.y ? i : top), 0), at = joints[joint]!;
  const bars = shape.bars.flatMap((b, i) => (b.role === "top" && (b.a === joint || b.b === joint) ? [i] : [])).sort((a, b) => poses[a]!.x - poses[b]!.x);
  if (bars.length !== 2) return null;
  const out = bars.map((i) => { const a = (poses[i]!.turn * Math.PI) / 180; return { x: Math.sin(a), y: -Math.cos(a) }; }), [l, r] = [out[0]!, out[1]!];
  const x = l.x + r.x, y = l.y + r.y, long = thick / (x * x + y * y);
  const spot = (vx: number, vy: number, k: number) => `${(at.x + vx * k).toFixed(1)} ${(at.y + vy * k).toFixed(1)}`;
  return { joint, bars, edge: `M${spot(l.x, l.y, thick / 2)}L${spot(x, y, long)}L${spot(r.x, r.y, thick / 2)}`, fill: `M${spot(0, 0, 0)}L${spot(l.x, l.y, thick / 2)}L${spot(x, y, long)}L${spot(r.x, r.y, thick / 2)}Z` };
}

/**
 * Slides a tag along its own piece when it would cover another tag. On a phone, when there are several new pieces, "NEW 3" is written "3".
 * Long tags carry the length too. When they can't all fit, there are none, and the short ones are used.
 */
function placeTags(poses: Pose[], outs: { x: number; y: number }[], pieces: Piece[], size: "tiny" | "short" | "long"): Tag[] | null {
  const done: Tag[] = [], long = size === "long", tall = long ? 26 : 20;
  for (const [i, p] of poses.entries()) {
    const { tag, cutIn } = pieces[i]!, only = pieces.filter((o) => !o.boardId).length === 1, a = (p.turn * Math.PI) / 180;
    const text = long ? `${tag}: ${feetInches(cutIn)}` : size !== "tiny" || only ? tag : tag.replace("NEW ", ""), w = long ? text.length * 8.4 + 14 : text.length * 8.6 + 9;
    const spots = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3].map((k) => ({ x: p.x + outs[i]!.x + Math.cos(a) * p.len * k, y: p.y + outs[i]!.y + Math.sin(a) * p.len * k, w, tall, text }));
    const spot = spots.find((s) => done.every((d) => Math.abs(d.x - s.x) >= (d.w + w) / 2 + 1 || Math.abs(d.y - s.y) >= tall + 1));
    if (!spot && long) return null;
    done.push(spot ?? spots[0]!);
  }
  return done;
}
