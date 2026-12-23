import { describe, expect, it } from "vitest";
import { design, needsOf } from "../lib/design";
import { checkShape } from "../lib/check";
import { matchBoards } from "../lib/match";
import { allShapes } from "../lib/shapes";
import type { Board } from "../lib/types";
import { dice } from "./dice";

const pile = (l: number[]): Board[] => l.map((lengthIn, i) => ({ id: `b${i}`, lengthIn }));
const randomPile = (r: () => number, n: number) => pile(Array.from({ length: n }, () => Math.round(24 + r() * 96)));

describe("design", () => {
  it("skipping hopeless shapes never changes the answer", () => {
    const r = dice(11);
    const load = { psf: 35, spacingIn: 24 };
    for (let t = 0; t < 12; t++) {
      const boards = randomPile(r, 4 + (t % 6));
      const got = design({ boards, spanIn: 192 });
      const all = allShapes(192).filter((s) => checkShape(s, load)!.ok).map((s) => matchBoards(boards, needsOf(s)).newIn);
      if (got.kind !== "roof") throw new Error("expected a roof");
      expect(got.match.newIn).toBeCloseTo(Math.min(...all), 6);
      expect(got.check.ok).toBe(true);
    }
  });
  it("test 6: one more board never needs more new wood", () => {
    const r = dice(6);
    for (let t = 0; t < 8; t++) {
      const boards = randomPile(r, 11);
      let last = Infinity;
      for (let n = 1; n <= boards.length; n += 2) {
        const got = design({ boards: boards.slice(0, n), spanIn: 192 });
        const now = got.kind === "roof" ? got.match.newIn : Infinity;
        expect(now).toBeLessThanOrEqual(last + 1e-6);
        last = now;
      }
    }
  });
});

describe("test 7: a pile that can't", () => {
  it("empty or far too short: says so, names boards, returns no shape", () => {
    for (const boards of [[], pile([6, 9, 12])]) {
      const got = design({ boards, spanIn: 192 });
      expect(got).toMatchObject({ kind: "cant", reason: "pile-too-short" });
      expect(got).not.toHaveProperty("shape");
      if (got.kind === "cant") {
        expect(got.missing.length).toBeGreaterThan(0);
        expect(got.missing[0]!.cutIn).toBe(Math.max(...got.missing.map((m) => m.cutIn)));
      }
    }
  });
  it("old wood only: names the missing board, and adding what is missing fixes it", () => {
    const boards = pile([102, 60, 60, 60, 60, 50, 50, 50]);
    const got = design({ boards, spanIn: 192, maxNewIn: 0 });
    if (got.kind !== "cant") throw new Error("expected can't");
    expect(got.reason).toBe("needs-new-wood");
    expect(got).not.toHaveProperty("shape");
    const fixed = design({ boards: [...boards, ...got.missing.map((m, i) => ({ id: `x${i}`, lengthIn: m.cutIn }))], spanIn: 192, maxNewIn: 0 });
    expect(fixed.kind).toBe("roof");
  });
  it("a load no 2x4 can carry", () => {
    expect(design({ boards: pile([200, 200]), spanIn: 288, load: { psf: 300, spacingIn: 24 } })).toMatchObject({ kind: "cant", reason: "no-shape-passes" });
  });
});
