import type { DesignInput, DesignResult, Match, Need, Shape, ShapeCheck } from "./types";
import { checkShape } from "./check";
import { DEFAULT_CUT, DEFAULT_LOAD, DEFAULT_TRIM_IN } from "./lumber";
import { leastNewIn, matchBoards } from "./match";
import { allShapes, barLength } from "./shapes";

export const needsOf = (s: Shape, trimIn = DEFAULT_TRIM_IN): Need[] =>
  s.bars.map((b) => ({ barId: b.id, cutIn: barLength(s, b) + trimIn }));

/** Tries every shape and keeps the one that needs the least new wood. */
export function design(input: DesignInput): DesignResult {
  const { boards, spanIn, load = DEFAULT_LOAD, cut = DEFAULT_CUT, trimIn = DEFAULT_TRIM_IN, maxNewIn = Infinity } = input;
  const shapes = input.shapes ?? allShapes(spanIn);
  const passing = shapes
    .map((shape) => ({ shape, check: checkShape(shape, load), needs: needsOf(shape, trimIn) }))
    .filter((c): c is { shape: Shape; check: ShapeCheck; needs: Need[] } => !!c.check?.ok)
    .map((c) => ({ ...c, floor: leastNewIn(boards, c.needs, cut) }))
    .sort((a, b) => (Math.abs(a.floor - b.floor) > 1e-6 ? a.floor - b.floor : a.check.maxUse - b.check.maxUse));
  const counts = { tried: shapes.length, passed: passing.length };

  let best: { shape: Shape; check: ShapeCheck; match: Match; needs: Need[] } | null = null;
  for (const c of passing) {
    if (best && c.floor > best.match.newIn + 1e-6) break;
    // It could only tie, and it would lose the tie.
    if (best && best.match.splits === 0 && c.floor > best.match.newIn - 1e-6 && c.check.maxUse >= best.check.maxUse - 1e-9) continue;
    const match = matchBoards(boards, c.needs, cut);
    if (!best || better(match, c.check, best.match, best.check)) best = { ...c, match };
  }
  if (!best) return { kind: "cant", reason: "no-shape-passes", missing: [], ...counts };

  const missing = best.match.fills.filter((f) => f.boardId === null)
    .map(({ barId, cutIn }) => ({ barId, cutIn })).sort((a, b) => b.cutIn - a.cutIn);
  if (missing.length === best.needs.length) return { kind: "cant", reason: "pile-too-short", missing, ...counts };
  if (best.match.newIn > maxNewIn + 1e-6) return { kind: "cant", reason: "needs-new-wood", missing, ...counts };
  return { kind: "roof", shape: best.shape, check: best.check, match: best.match, ...counts };
}

/** Less new wood, then fewer boards cut in two, then boards that work less hard. */
function better(m: Match, c: ShapeCheck, bm: Match, bc: ShapeCheck): boolean {
  if (Math.abs(m.newIn - bm.newIn) > 1e-6) return m.newIn < bm.newIn;
  if (m.splits !== bm.splits) return m.splits < bm.splits;
  return c.maxUse < bc.maxUse - 1e-9;
}
