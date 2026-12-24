import type { Board, CutRule, Fill, Need } from "./types";

/** Assumption: the 2x4 lengths a usual lumber yard sells, in feet. */
export const SHOP_FT = [8, 10, 12, 14, 16] as const;

export interface ShopBoard {
  lengthFt: number;
  /** Places in the list of cuts that was passed in. */
  cuts: number[];
}

/**
 * The shop boards that give all these cuts for the least total length, then the fewest boards. Exact: it
 * tries every way to group the cuts. A new board may give any number of pieces, with one saw cut between two.
 * Null when a cut is longer than anything on the shelf.
 */
export function toBuy(cutsIn: number[], kerfIn = 0.125): ShopBoard[] | null {
  const all = (1 << cutsIn.length) - 1, FEWER = 1e-3;
  const board = new Uint8Array(all + 1);
  for (let set = 1; set <= all; set++) {
    let need = -kerfIn;
    cutsIn.forEach((c, i) => { if (set & (1 << i)) need += c + kerfIn; });
    board[set] = SHOP_FT.find((ft) => need <= ft * 12 + 1e-9) ?? 0;
  }
  const best = new Float64Array(all + 1).fill(Infinity), last = new Int32Array(all + 1);
  best[0] = 0;
  for (let set = 1; set <= all; set++) {
    const first = set & -set; // the first cut has to come from some board, so only try boards that hold it
    for (let one = set; one; one = (one - 1) & set) {
      if (!(one & first) || !board[one]) continue;
      const cost = best[set ^ one]! + board[one]! + FEWER;
      if (cost < best[set]! - 1e-9) { best[set] = cost; last[set] = one; }
    }
  }
  if (best[all] === Infinity) return null;
  const out: ShopBoard[] = [];
  for (let set = all; set; set ^= last[set]!) out.push({ lengthFt: board[last[set]!]!, cuts: cutsIn.flatMap((_, i) => (last[set]! & (1 << i) ? [i] : [])) });
  return out.sort((a, b) => b.lengthFt - a.lengthFt || a.cuts[0]! - b.cuts[0]!);
}

export const feetBought = (boards: ShopBoard[]) => boards.reduce((t, b) => t + b.lengthFt, 0);

/**
 * How a person might cut one fixed plan from a pile. Pieces longest first; each comes from the old board with the most
 * length left ("longest"), or the least that still fits ("closest"). A piece that fits nowhere is new.
 */
export function byHand(boards: Board[], needs: Need[], cut: CutRule, take: "longest" | "closest"): Fill[] {
  const pile = boards.map((b) => ({ id: b.id, left: b.lengthIn, pieces: 0 })), sign = take === "longest" ? -1 : 1;
  const from = new Map<Need, string>();
  for (const need of [...needs].sort((a, b) => b.cutIn - a.cutIn)) {
    const takes = (p: (typeof pile)[number]) => need.cutIn + (p.pieces ? cut.kerfIn : 0);
    const b = pile.filter((p) => p.pieces < cut.maxPieces && takes(p) <= p.left + 1e-9).sort((p, q) => sign * (p.left - q.left))[0];
    if (!b) continue;
    b.left -= takes(b); b.pieces++;
    from.set(need, b.id);
  }
  return needs.map((need) => ({ ...need, boardId: from.get(need) ?? null }));
}
