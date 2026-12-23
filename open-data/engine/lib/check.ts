import type { Bar, BarCheck, Load, Shape, ShapeCheck } from "./types";
import { DF_L_NO2_2X4 as W } from "./lumber";
import { barLength } from "./shapes";
import { lineLoad, roofLoads, solveShape } from "./solve";

/** Stress at which a pushed board bows out (Euler), psi. */
export const bowPsi = (lengthIn: number, sideIn: number) => (0.822 * W.bowStiffPsi) / (lengthIn / sideIn) ** 2;

/** Most push a board may carry, psi. Falls as the board gets longer. */
export function pushLimitPsi(lengthIn: number, sideIn: number): number {
  const r = bowPsi(lengthIn, sideIn) / W.pushPsi;
  const h = (1 + r) / (2 * W.c);
  return W.pushPsi * (h - Math.sqrt(h * h - r / W.c));
}

export function checkBar(s: Shape, bar: Bar, forceLb: number, load: Load): BarCheck {
  const lengthIn = barLength(s, bar);
  const top = bar.role === "top";
  // The roof deck stops top boards bowing sideways, so they can only bow the deep way. The rest bow the thin way.
  const side = top ? W.deepIn : W.thickIn;
  const run = Math.abs(s.joints[bar.b]!.x - s.joints[bar.a]!.x);
  const momentInLb = top ? (lineLoad(load) * run * run) / 8 : 0;
  const bend = momentInLb / W.sectionIn3 / W.bendPsi;
  const psi = Math.abs(forceLb) / W.areaIn2;

  let use: number, governs: BarCheck["governs"];
  if (forceLb >= 0) {
    use = psi / W.pullPsi + bend;
    governs = bend > psi / W.pullPsi ? "bend" : "pull";
  } else {
    const push = psi / pushLimitPsi(lengthIn, side);
    const bow = bowPsi(lengthIn, side);
    // A pushed board that also bends: the push makes the bend worse.
    use = psi >= bow ? Math.max(push, psi / bow) : bend ? push ** 2 + bend / (1 - psi / bow) : push;
    use = Math.max(use, push);
    governs = bend > push ? "bend" : "push";
    // A joint with nothing on it leaves rounding dust, which is not a push.
    const slender = lengthIn / side;
    if (forceLb < -0.01 && slender > W.maxSlender && slender / W.maxSlender > use) {
      use = slender / W.maxSlender;
      governs = "slender";
    }
  }
  return { barId: bar.id, lengthIn, forceLb, momentInLb, use, ok: use <= 1, governs };
}

/** Works out every force in a shape and checks every board. Null when the shape can fold. */
export function checkShape(s: Shape, load: Load): ShapeCheck | null {
  const solved = solveShape(s, roofLoads(s, load));
  if (!solved) return null;
  const bars = s.bars.map((b, i) => checkBar(s, b, solved.forces[i]!, load));
  return { shapeId: s.id, ok: bars.every((b) => b.ok), maxUse: Math.max(...bars.map((b) => b.use)), bars };
}
