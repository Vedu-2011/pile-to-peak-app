import { describe, expect, it } from "vitest";
import { allShapes, kingPost, fink } from "../lib/shapes";
import { imbalance, roofLoads, solveShape } from "../lib/solve";
import { SSLL11_BARS, SSLL11_MOVES_MM, solveSsll11 } from "../lib/ssll11";

const load = { psf: 35, spacingIn: 24 };

describe("test 1: king post worked by hand", () => {
  // 16 ft span, 6-in-12 roof: half span 96 in, rise 48 in, rafter = 48 * sqrt(5).
  // 35 lb/sq ft x 2 ft = 70 lb per foot. Each rafter covers 8 ft = 560 lb, half to each end.
  // Peak joint carries 560. Each support pushes up 280 beyond what lands straight on it.
  // Joint A up-down: rafter x (1 / sqrt 5) = 280, so rafter = 280 sqrt 5 = 626.099 pushed.
  // Joint A sideways: tie = rafter x (2 / sqrt 5) = 560 pulled. Nothing hangs from the middle, so post = 0.
  const s = kingPost(192, 6);
  const got = Object.fromEntries(solveShape(s, roofLoads(s, load))!.forces.map((f, i) => [s.bars[i]!.id, f]));
  it("matches to 0.1%", () => {
    const rafter = -280 * Math.sqrt(5);
    for (const id of ["AP", "PB"]) expect(Math.abs(got[id]! / rafter - 1)).toBeLessThan(0.001);
    for (const id of ["AM", "MB"]) expect(Math.abs(got[id]! / 560 - 1)).toBeLessThan(0.001);
    expect(Math.abs(got.MP!)).toBeLessThan(0.001);
  });
  it("lifts a load hung from the middle with the post", () => {
    // 100 lb hung at M: post = +100. Peak then carries 100, each side 50: rafter = -50 sqrt 5, tie = +100.
    const f = solveShape(s, [{ joint: 3, fx: 0, fy: -100 }])!.forces;
    expect(f[4]).toBeCloseTo(100, 6);
    expect(f[0]).toBeCloseTo(-50 * Math.sqrt(5), 6);
    expect(f[2]).toBeCloseTo(100, 6);
  });
});

describe("test 2: published pin-jointed truss SSLL11, as given by SimScale", () => {
  const r = solveSsll11();
  it.each(SSLL11_BARS.map((b, i) => [b.name, i, b.mpa] as const))("bar %s stress", (_n, i, mpa) => {
    expect(Math.abs(r.mpa[i]! / mpa - 1)).toBeLessThan(0.001);
  });
  it("joint movements, mm", () => {
    for (const [j, d, mm] of SSLL11_MOVES_MM) expect(Math.abs((r.moves[j]![d] * 1000) / mm - 1)).toBeLessThan(0.001);
  });
});

describe("test 3: every joint balances, for every shape", () => {
  it.each([96, 144, 192, 240])("span %i in", (span) => {
    const shapes = allShapes(span);
    expect(shapes.length).toBeGreaterThan(200);
    expect(new Set(shapes.map((s) => s.id)).size).toBe(shapes.length);
    for (const s of shapes) {
      expect(s.bars.length, s.id).toBe(2 * s.joints.length - 3);
      const loads = roofLoads(s, load);
      expect(-loads.reduce((t, l) => t + l.fy, 0), s.id).toBeCloseTo((35 * 2 * span) / 12, 6);
      const r = solveShape(s, loads);
      expect(r, s.id).not.toBeNull();
      expect(imbalance(s, loads, r!.forces), s.id).toBeLessThan(1e-5);
    }
  });
  it("notices a frame that can fold", () => {
    const s = fink(192, 5);
    expect(solveShape({ ...s, bars: s.bars.filter((b) => b.role !== "web") }, roofLoads(s, load))).toBeNull();
  });
});
