import { describe, expect, it } from "vitest";
import { design } from "../lib/design";
import means from "../data/means.json";
import summary from "../data/summary.json";
import { METHODS, TWO_PILES, TYPES, gainWords, pileLink } from "../lib/results";
import { addBoards } from "../lib/words";

describe("results", () => {
  it("the engine in this app gives the benchmark's answer on both linked piles", () => {
    for (const p of TWO_PILES) {
      const r = design({ boards: addBoards([], p.lengths_in), spanIn: 192 });
      if (r.kind !== "roof") throw new Error("must be a roof");
      expect(r.shape.id).toBe(p.shape_picked);
      expect(r.match.newIn / 12).toBeCloseTo(p.pile_picks_ft, 3);
    }
  });
  it("the bars, the gain and the verdict agree, and zero is shown as zero", () => {
    expect(TYPES).toHaveLength(10);
    for (const t of TYPES) {
      expect(t.best_fixed_ft - t.pile_picks_ft).toBeCloseTo(t.gain_vs_best_fixed_ft, 2);
      expect(gainWords(t).startsWith("Saves")).toBe(t.gain_vs_best_fixed_ci[0]! > 0.1);
      expect(METHODS.map((m) => t[m.key]).every((v, i, a) => i === 0 || v <= a[i - 1]!)).toBe(true);
    }
    expect(TYPES.filter((t) => gainWords(t) === "No gain").map((t) => t.key)).toEqual(["n16", "n20", "n24", "short10", "even10"]);
  });
  it("the headline is true of the numbers", () => {
    for (const t of TYPES.filter((t) => t.boards <= 8)) expect(Math.round(t.gain_vs_best_fixed_ft)).toBe(1);
    for (const t of TYPES.filter((t) => t.boards >= 16)) expect(t.gain_vs_best_fixed_ft).toBeLessThan(0.01);
  });
  it("the full averages are the summary's averages, before rounding", () => {
    for (const { key } of TYPES) {
      const { fink_perfect_match_ft, ...full } = means[key], t = summary.types[key];
      for (const m of METHODS) expect(Math.abs(full[m.key] - t[m.key])).toBeLessThanOrEqual(0.000501);
      expect(Math.abs(fink_perfect_match_ft - t.side.fink_perfect_match_ft)).toBeLessThanOrEqual(0.000501);
    }
  });
  it("links carry the exact lengths", () => expect(pileLink([26.5, 113.5])).toBe("/?span=16&b=A26.5_B113.5"));
});
