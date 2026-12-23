import { describe, expect, it } from "vitest";
import { leastNewIn, matchBoards } from "../lib/match";
import type { Board, CutRule, Need } from "../lib/types";
import { dice } from "./dice";

const need = (...l: number[]): Need[] => l.map((cutIn, i) => ({ barId: `n${i}`, cutIn }));
const pile = (...l: number[]): Board[] => l.map((lengthIn, i) => ({ id: `b${i}`, lengthIn }));
const rule: CutRule = { maxPieces: 2, kerfIn: 0.125 };

/** Tries every way to give each piece a board or new wood. */
function everyWay(boards: Board[], needs: Need[], cut: CutRule): number {
  const left = boards.map((b) => ({ len: b.lengthIn, n: 0 }));
  const go = (i: number): number => {
    if (i === needs.length) return 0;
    let best = needs[i]!.cutIn + go(i + 1);
    for (const b of left) {
      const take = needs[i]!.cutIn + (b.n ? cut.kerfIn : 0);
      if (b.n >= cut.maxPieces || take > b.len + 1e-9) continue;
      b.len -= take; b.n++;
      best = Math.min(best, go(i + 1));
      b.len += take; b.n--;
    }
    return best;
  };
  return go(0);
}

describe("test 5: matching", () => {
  it("equals trying every combination, and never overcuts a board", () => {
    const r = dice(5);
    for (let t = 0; t < 400; t++) {
      const cut = { maxPieces: 1 + (t % 3), kerfIn: 0.125 };
      const boards = pile(...Array.from({ length: 1 + Math.floor(r() * 4) }, () => Math.round(20 + r() * 100)));
      const needs = need(...Array.from({ length: 2 + Math.floor(r() * 4) }, () => Math.round(15 + r() * 80)));
      const m = matchBoards(boards, needs, cut);
      expect(m.newIn).toBeCloseTo(everyWay(boards, needs, cut), 6);
      expect(leastNewIn(boards, needs, cut)).toBeLessThanOrEqual(m.newIn + 1e-6);
      let splits = 0;
      for (const b of boards) {
        const mine = m.fills.filter((f) => f.boardId === b.id);
        if (mine.length > 1) splits++;
        expect(mine.length).toBeLessThanOrEqual(cut.maxPieces);
        expect(mine.reduce((s, f) => s + f.cutIn, 0) + Math.max(0, mine.length - 1) * cut.kerfIn).toBeLessThanOrEqual(b.lengthIn + 1e-9);
      }
      expect(m.splits).toBe(splits);
      expect(m.fills.map((f) => f.barId)).toEqual(needs.map((n) => n.barId));
    }
  });
  it("counts the saw cut", () => {
    expect(matchBoards(pile(100), need(50, 50), rule).newIn).toBe(50);
    expect(matchBoards(pile(100.125), need(50, 50), rule).newIn).toBe(0);
  });
  it("leaves a board whole when it can", () => {
    expect(matchBoards(pile(110, 50, 55), need(50, 50), rule).splits).toBe(0);
  });
  it("handles an empty pile", () => {
    expect(matchBoards([], need(10, 20), rule).newIn).toBe(30);
  });
});
