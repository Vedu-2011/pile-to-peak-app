import { expect, it } from "vitest";
import { checkShape } from "../lib/check";
import { HAND } from "../lib/hand";
import { DEFAULT_LOAD } from "../lib/lumber";
import { kingPost } from "../lib/shapes";

it("the engine lands on the truss worked by hand", () => {
  // Typed in from a calculator, so a slip in lib/hand.ts shows too.
  expect(HAND.rafterLb).toBeCloseTo(313.05, 2);
  expect(HAND.pushPsi).toBeCloseTo(59.63, 2);
  expect(HAND.bowPsi).toBeCloseTo(2027.8, 0);
  expect(HAND.bendPsi).toBeCloseTo(548.57, 2);
  const c = checkShape(kingPost(96, 6), DEFAULT_LOAD)!;
  const bar = Object.fromEntries(c.bars.map((b) => [b.barId, b]));
  expect(c.ok).toBe(true);
  expect(bar.AP!.forceLb).toBeCloseTo(-HAND.rafterLb, 6);
  expect(bar.AM!.forceLb).toBeCloseTo(HAND.tieLb, 6);
  expect(bar.MP!.forceLb).toBeCloseTo(0, 6);
  expect(bar.AP!.use).toBeCloseTo(HAND.rafterUse, 9);
  expect(bar.AM!.use).toBeCloseTo(HAND.tieUse, 9);
});
