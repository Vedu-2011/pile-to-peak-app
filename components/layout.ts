import type { Shape } from "@/lib/types";
import { feetInches, type Piece } from "@/lib/words";

export interface Pose { x: number; y: number; len: number; thick: number; turn: number }
export interface Tag { x: number; y: number; w: number; tall: number; text: string }

const PAD = 14;

/** Where every piece, joint and tag of a truss goes, in a drawing this many pixels wide. */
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
  const done: Tag[] = [], long = size === "long", tall = long ? 26 : 20;
  for (const [i, p] of poses.entries()) {
    const { tag, cutIn } = pieces[i]!, only = pieces.filter((o) => !o.boardId).length === 1, a = (p.turn * Math.PI) / 180;
    const text = long ? `${tag}: ${feetInches(cutIn)}` : size !== "tiny" ? tag : only ? tag.replace(/^NEW .*/, "NEW") : tag.replace("NEW ", ""), w = long ? text.length * 8.4 + 14 : text.length * 8.6 + 9;
    const spots = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3].map((k) => ({ x: p.x + Math.cos(a) * p.len * k, y: p.y + Math.sin(a) * p.len * k, w, tall, text }));
    const spot = spots.find((s) => done.every((d) => Math.abs(d.x - s.x) >= (d.w + w) / 2 + 1 || Math.abs(d.y - s.y) >= tall + 1));
    if (!spot && long) return null;
    done.push(spot ?? spots[0]!);
  }
  return done;
}
