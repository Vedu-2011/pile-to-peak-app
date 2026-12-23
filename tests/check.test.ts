import { describe, expect, it } from "vitest";
import { checkShape, pushLimitPsi } from "../lib/check";
import { allShapes, fink, kingPost } from "../lib/shapes";

const load = { psf: 35, spacingIn: 24 };

describe("test 4: board limits", () => {
  it("a longer pushed board always has a lower limit", () => {
    for (const side of [1.5, 3.5]) for (let l = 6; l < 200; l++) expect(pushLimitPsi(l + 1, side)).toBeLessThan(pushLimitPsi(l, side));
  });
  it("never goes above the wood's own limit, and approaches the bowing limit when long", () => {
    expect(pushLimitPsi(1, 1.5)).toBeLessThanOrEqual(1550);
    // By hand, 72 in on the thin side: ratio 48, bowing stress 0.822 x 580000 / 2304 = 206.93 psi.
    // r = 206.93 / 1550 = 0.13350; h = 1.13350 / 1.6 = 0.70844; limit = 1550 x (h - sqrt(h^2 - r / 0.8)) = 201.1 psi.
    expect(pushLimitPsi(72, 1.5)).toBeCloseTo(201.1, 0);
  });
  it("double the load, double the force", () => {
    for (const s of allShapes(192)) {
      const one = checkShape(s, load)!, two = checkShape(s, { ...load, psf: 70 })!;
      one.bars.forEach((b, i) => expect(two.bars[i]!.forceLb).toBeCloseTo(2 * b.forceLb, 5));
    }
  });
  it("bending by hand: a 16 ft plain king post has 8 ft top boards, too far for a 2x4", () => {
    // 70 lb/ft x 8 ft x 8 ft / 8 = 560 ft-lb = 6720 in-lb. / 3.0625 = 2194 psi, over 1350.
    const c = checkShape(kingPost(192, 6), load)!;
    expect(c.bars[0]!.momentInLb).toBeCloseTo(6720, 6);
    expect(c.bars[0]!.governs).toBe("bend");
    expect(c.ok).toBe(false);
  });
  it("a usual 16 ft Fink passes, and huge loads fail", () => {
    expect(checkShape(fink(192, 5), load)!.ok).toBe(true);
    expect(checkShape(fink(192, 5), { ...load, psf: 200 })!.ok).toBe(false);
  });
});
