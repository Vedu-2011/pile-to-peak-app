import type { Board, CutRule, Fill, Load, Roof } from "./types";
import { checkShape } from "./check";
import { needsOf } from "./design";
import { DEFAULT_CUT, DEFAULT_LOAD } from "./lumber";
import { fink } from "./shapes";
import { SHOP_FT, byHand, feetBought, toBuy, type ShopBoard } from "./shop";

/** The usual truss: a Fink with a 5-in-12 slope, the same one the benchmark uses. */
export const USUAL_PITCH = 5;

export interface Shopping {
  buy: ShopBoard[];
  buyFt: number;
  /** Feet to buy for the usual truss, cut longest boards first. Null when that truss fails the board checks at this width. */
  usualFt: number | null;
}

/** What to buy for this roof, and what the plain way of working would buy for the same pile. */
export function shopping(roof: Roof, boards: Board[], load: Load = DEFAULT_LOAD, cut: CutRule = DEFAULT_CUT): Shopping | null {
  // Saw cuts and board lengths as in the study in open-data/impact.
  const buyFor = (fills: Fill[]) => toBuy(fills.filter((f) => f.boardId === null).map((f) => f.cutIn), cut.kerfIn);
  const buy = buyFor(roof.match.fills);
  if (!buy) return null;
  const usual = fink(roof.shape.spanIn, USUAL_PITCH);
  const plain = checkShape(usual, load)?.ok ? buyFor(byHand(boards, needsOf(usual), cut, "longest")) : null;
  return { buy, buyFt: feetBought(buy), usualFt: plain && feetBought(plain) };
}

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];

/** "one 8 ft 2x4", "two 8 ft 2x4s", "one 12 ft and two 8 ft 2x4s". */
export function shopWords(buy: ShopBoard[]): string {
  const each = SHOP_FT.toReversed().map((ft) => ({ ft, n: buy.filter((b) => b.lengthFt === ft).length })).filter((x) => x.n);
  const parts = each.map((x) => `${COUNT[x.n] ?? x.n} ${x.ft} ft`);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "nothing";
  return buy.length ? `${list} 2x4${buy.length > 1 ? "s" : ""}` : list;
}

/** The names, from the cut list, of the pieces each shop board gives. `fresh` is the new pieces in the roof's own order. */
export const shopNames = (buy: ShopBoard[], fresh: { tag: string }[]) => buy.map((b) => ({ lengthFt: b.lengthFt, tags: b.cuts.map((i) => fresh[i]!.tag) }));
