import { describe, expect, it } from "vitest";
import { design } from "../lib/design";
import { SHOP_FT, byHand, feetBought, toBuy } from "../lib/shop";
import { shopNames, shopWords, shopping } from "../lib/shopping";
import { DEFAULT_CUT } from "../lib/lumber";
import { EXAMPLE_IN, addBoards, piecesOf } from "../lib/words";

const KERF = 0.125;
/** Every way to split the cuts into boards, the slow way. */
function slow(cuts: number[]): number {
  let best = Infinity;
  const go = (i: number, bins: number[][]) => {
    if (i === cuts.length) {
      const ft = bins.map((b) => SHOP_FT.find((f) => b.reduce((x, y) => x + y, 0) + KERF * (b.length - 1) <= f * 12 + 1e-6) ?? Infinity);
      best = Math.min(best, ft.reduce((a, b) => a + b, 0));
      return;
    }
    for (let k = 0; k < bins.length; k++) go(i + 1, bins.map((b, j) => (j === k ? [...b, cuts[i]!] : b)));
    go(i + 1, [...bins, [cuts[i]!]]);
  };
  go(0, []);
  return best;
}

describe("what to buy at the shop", () => {
  it("is the least feet of whole boards, checked the slow way", () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 150; t++) {
      const cuts = Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => 10 + Math.round(rnd() * 1000) / 8);
      const buy = toBuy(cuts)!;
      expect(feetBought(buy)).toBe(slow(cuts));
      expect(buy.flatMap((b) => b.cuts).sort((a, b) => a - b)).toEqual(cuts.map((_, i) => i));
      for (const b of buy) expect(b.cuts.reduce((x, i) => x + cuts[i]!, 0) + KERF * (b.cuts.length - 1)).toBeLessThanOrEqual(b.lengthFt * 12 + 1e-6);
    }
  });
  it("buys nothing for nothing, and says so when a piece is longer than any shop board", () => {
    expect(toBuy([])).toEqual([]);
    expect(toBuy([192])!.map((b) => b.lengthFt)).toEqual([16]);
    expect(toBuy([192.5])).toBeNull();
    // Two 4 ft pieces don't fit an 8 ft board once the saw has been through.
    expect(feetBought(toBuy([48, 48])!)).toBe(10);
  });
  it("says it in words", () => {
    const b = (lengthFt: number) => ({ lengthFt, cuts: [] });
    expect(shopWords([b(8)])).toBe("one 8 ft 2x4");
    expect(shopWords([b(8), b(8)])).toBe("two 8 ft 2x4s");
    expect(shopWords([b(8), b(12), b(8)])).toBe("one 12 ft and two 8 ft 2x4s");
  });
  it("longest first takes the longest board left, closest takes the shortest that fits", () => {
    const boards = addBoards([], [60, 100, 80]), needs = [{ barId: "a", cutIn: 70 }, { barId: "b", cutIn: 50 }];
    expect(byHand(boards, needs, DEFAULT_CUT, "longest").map((f) => f.boardId)).toEqual(["B", "C"]);
    expect(byHand(boards, needs, DEFAULT_CUT, "closest").map((f) => f.boardId)).toEqual(["C", "A"]);
  });
  it("lists every new piece of the example pile once, by its name in the cut list", () => {
    const boards = addBoards([], EXAMPLE_IN), roof = design({ boards, spanIn: 192 });
    if (roof.kind !== "roof") throw new Error("must be a roof");
    const s = shopping(roof, boards)!, fresh = piecesOf(roof).filter((p) => !p.boardId);
    expect(shopNames(s.buy, fresh).flatMap((b) => b.tags).sort()).toEqual(fresh.map((p) => p.tag).sort());
    console.log(JSON.stringify(s), shopWords(s.buy));
    expect(s.buyFt * 12).toBeGreaterThanOrEqual(roof.match.newIn);
  });
});
