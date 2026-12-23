import { solveFrame } from "./solve";

/** Pin-jointed truss SSLL11, with the reference numbers as SimScale's validation page gives them. */
export const SSLL11_SOURCE = "https://www.simscale.com/docs/validation-cases/pin-jointed-plane-truss/";
const E = 196.2e9;
/** The page prints stress sizes only. The signs come from balancing joints D and C. */
export const SSLL11_BARS = [
  { name: "AC", a: 0, b: 2, area: 2e-4, mpa: 69.365 },
  { name: "BC", a: 1, b: 2, area: 2e-4, mpa: -34.685 },
  { name: "CD", a: 2, b: 3, area: 1e-4, mpa: 155.11 },
  { name: "BD", a: 1, b: 3, area: 1e-4, mpa: -208.1 },
] as const;
export const SSLL11_MOVES_MM = [[2, "x", 0.26517], [2, "y", 0.08839], [3, "x", 3.47902], [3, "y", -5.60084]] as const;

export function solveSsll11() {
  const r = solveFrame({
    joints: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0.5, y: 0.5 }, { x: 2, y: 1 }],
    bars: SSLL11_BARS.map((b) => ({ a: b.a, b: b.b, ea: E * b.area })),
    held: [{ joint: 0, x: true, y: true }, { joint: 1, x: true, y: true }],
  }, [{ joint: 3, fx: 0, fy: -9810 }])!;
  return { mpa: r.forces.map((f, i) => f / SSLL11_BARS[i]!.area / 1e6), moves: r.moves };
}
