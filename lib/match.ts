import type { Board, CutRule, Fill, Match, Need } from "./types";
import { DEFAULT_CUT } from "./lumber";

const SPLIT = 1e7;

/** No match can need less new wood than this. Quick, used to skip shapes that cannot win. */
export function leastNewIn(boards: Board[], needs: Need[], cut: CutRule = DEFAULT_CUT): number {
  const longest = boards.reduce((m, b) => Math.max(m, b.lengthIn), 0);
  const total = needs.reduce((t, n) => t + n.cutIn, 0);
  const fits = needs.map((n) => n.cutIn).filter((n) => n <= longest).sort((a, b) => b - a);
  const slots = fits.slice(0, boards.length * cut.maxPieces).reduce((t, n) => t + n, 0);
  return total - Math.min(slots, boards.reduce((t, b) => t + b.lengthIn, 0));
}

/**
 * The best way to cut these boards into these pieces: least new wood, then fewest boards cut in two, then
 * the shortest boards that do the job. Exact: it steps through the boards and keeps the best way
 * to cover every possible set of pieces. Pieces of equal length are interchangeable, so a "set" is
 * how many of each length are covered. Most trusses are mirrored, which makes that a short list.
 */
export function matchBoards(boards: Board[], needs: Need[], cut: CutRule = DEFAULT_CUT): Match {
  const kinds: { len: number; at: number[] }[] = [];
  needs.forEach((need, i) => {
    const same = kinds.find((k) => Math.abs(k.len - need.cutIn) < 1e-7);
    if (same) same.at.push(i); else kinds.push({ len: need.cutIn, at: [i] });
  });
  const step: number[] = [];
  let size = 1;
  for (const k of kinds) { step.push(size); size *= k.at.length + 1; }
  if (size > 1 << 16) throw new Error("Too many pieces to match exactly");
  const have = (state: number, k: number) => Math.floor(state / step[k]!) % (kinds[k]!.at.length + 1);

  const sum = new Float64Array(size);
  for (let s = 0; s < size; s++) kinds.forEach((k, i) => { sum[s]! += k.len * have(s, i); });

  // Every handful of pieces one board might become, and the states it can still be added to.
  const handfuls: { state: number; pieces: number; len: number; from: number[] }[] = [];
  for (let s = 1; s < size; s++) {
    let pieces = 0;
    for (let k = 0; k < kinds.length; k++) pieces += have(s, k);
    if (pieces > cut.maxPieces) continue;
    const from: number[] = [];
    for (let t = 0; t + s < size; t++) if (kinds.every((k, i) => have(t, i) + have(s, i) <= k.at.length)) from.push(t);
    handfuls.push({ state: s, pieces, len: sum[s]! + (pieces - 1) * cut.kerfIn, from });
  }

  let best = new Float64Array(size).fill(Infinity);
  best[0] = 0;
  const took: Uint16Array[] = [];
  for (const board of boards) {
    const next = best.slice();
    const pick = new Uint16Array(size);
    for (const h of handfuls) {
      if (h.len > board.lengthIn + 1e-9) continue;
      const add = (h.pieces > 1 ? SPLIT : 0) + board.lengthIn;
      for (const t of h.from) {
        const cost = best[t]! + add;
        if (cost < next[t + h.state]! - 1e-9) { next[t + h.state] = cost; pick[t + h.state] = h.state; }
      }
    }
    took.push(pick);
    best = next;
  }

  let win = 0;
  for (let s = 1; s < size; s++) {
    if (best[s] === Infinity) continue;
    const gain = sum[s]! - sum[win]!;
    if (gain > 1e-6 || (gain > -1e-6 && best[s]! < best[win]! - 1e-9)) win = s;
  }
  const from = new Array<string | null>(needs.length).fill(null);
  const open = kinds.map((k) => [...k.at]);
  let state = win, splits = 0;
  for (let b = boards.length - 1; b >= 0; b--) {
    const used = took[b]![state]!;
    if (!used) continue;
    let pieces = 0;
    for (let k = 0; k < kinds.length; k++) for (let j = have(used, k); j > 0; j--) { from[open[k]!.shift()!] = boards[b]!.id; pieces++; }
    if (pieces > 1) splits++;
    state -= used;
  }
  const fills = needs.map((need, i): Fill => ({ ...need, boardId: from[i]! }));
  return { fills, newIn: fills.reduce((t, f) => t + (f.boardId === null ? f.cutIn : 0), 0), splits };
}
