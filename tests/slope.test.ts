import { describe, expect, it } from "vitest";
import { design } from "../lib/design";
import { PITCHES, kingPost } from "../lib/shapes";
import { aSlope, addBoards, feetInches, piecesOf, roofSlope } from "../lib/words";

/*
 * 20 piles worked by hand. Truss width in feet, board lengths in inches, height of the peak as printed, then the answer.
 * Slope: the height in inches, divided by half the width in inches, times 12. The sum is beside each row.
 * Degrees, from a table of tangents: 4/12 is 18.4, 5/12 is 22.6, 6/12 is 26.6, 7/12 is 30.3, 8/12 is 33.7, 9/12 is 36.9.
 * The first pile is the example. The other 19 are random, kept so that every slope on the menu comes up.
 */
const BY_HAND: [number, number[], string, string, string][] = [
  [16, [107, 105, 98, 61, 56, 49, 37, 36, 36, 30], "2 ft 8 in", "4-in-12", "18°"], // 32 / 96 x 12 = 4
  [12, [107, 113, 106, 50], "2 ft", "4-in-12", "18°"], // 24 / 72 x 12 = 4
  [17, [30, 111, 96, 42, 126, 54, 116, 131], "2 ft 10 in", "4-in-12", "18°"], // 34 / 102 x 12 = 4
  [17, [53, 45, 94, 102, 103, 94], "2 ft 10 in", "4-in-12", "18°"], // 34 / 102 x 12 = 4
  [15, [88, 34, 37, 100, 125, 35], "2 ft 6 in", "4-in-12", "18°"], // 30 / 90 x 12 = 4
  [10, [62, 51, 129, 91, 50, 36, 41, 28, 52, 106], "2 ft 6 in", "6-in-12", "27°"], // 30 / 60 x 12 = 6
  [10, [94, 101, 84, 82], "2 ft 6 in", "6-in-12", "27°"], // 30 / 60 x 12 = 6
  [12, [76, 107, 114, 112, 94, 88, 90, 125], "4 ft 6 in", "9-in-12", "37°"], // 54 / 72 x 12 = 9
  [14, [84, 100, 103, 49, 123, 65, 28, 101, 99, 56], "3 ft 6 in", "6-in-12", "27°"], // 42 / 84 x 12 = 6
  [9, [39, 120, 99, 30, 114, 126, 126, 109, 68], "2 ft 3 in", "6-in-12", "27°"], // 27 / 54 x 12 = 6
  [10, [68, 129, 121, 33], "2 ft 1 in", "5-in-12", "23°"], // 25 / 60 x 12 = 5
  [16, [107, 88, 27, 114, 70, 129, 60, 89, 78], "4 ft 8 in", "7-in-12", "30°"], // 56 / 96 x 12 = 7
  [10, [131, 104, 121, 104, 73, 68, 115], "3 ft 9 in", "9-in-12", "37°"], // 45 / 60 x 12 = 9
  [10, [33, 119, 114, 125, 86, 51, 80, 41, 114, 46], "3 ft 9 in", "9-in-12", "37°"], // 45 / 60 x 12 = 9
  [9, [64, 111, 92], "3 ft", "8-in-12", "34°"], // 36 / 54 x 12 = 8
  [12, [56, 85, 83, 95, 101, 90, 91], "4 ft", "8-in-12", "34°"], // 48 / 72 x 12 = 8
  [8, [110, 29, 29, 100, 116, 83, 43, 105, 56], "1 ft 8 in", "5-in-12", "23°"], // 20 / 48 x 12 = 5
  [12, [70, 116, 128, 33, 87, 113, 78, 66], "2 ft 6 in", "5-in-12", "23°"], // 30 / 72 x 12 = 5
  [16, [61, 51, 67, 90, 100, 100, 48, 73, 124, 49], "3 ft 4 in", "5-in-12", "23°"], // 40 / 96 x 12 = 5
  [14, [124, 94, 106, 125, 70, 127, 130, 70], "5 ft 3 in", "9-in-12", "37°"], // 63 / 84 x 12 = 9
];

describe("the roof slope", () => {
  it("covers every slope on the menu", () => {
    expect(BY_HAND).toHaveLength(20);
    expect(new Set(BY_HAND.map((r) => r[3])).size).toBe(6);
  });
  it("a 7-in-12, an 8-in-12", () => {
    expect(PITCHES.map((p) => aSlope(kingPost(192, p)))).toEqual(["a 4-in-12", "a 5-in-12", "a 6-in-12", "a 7-in-12", "an 8-in-12", "a 9-in-12"]);
  });
  it.each(BY_HAND)("%i ft truss from %j: %s tall is %s, %s", (ft, inches, tall, rise, degrees) => {
    const roof = design({ boards: addBoards([], inches), spanIn: ft * 12 });
    if (roof.kind !== "roof") throw new Error("expected a roof");
    expect(feetInches(roof.shape.riseIn)).toBe(tall);
    expect(roofSlope(roof.shape)).toEqual({ rise, degrees });
    // The drawing's own peak is that high, and every roof edge in the cut list leans by the same number.
    expect(feetInches(Math.max(...roof.shape.joints.map((j) => j.y)))).toBe(tall);
    const edges = piecesOf(roof).filter((_, i) => roof.shape.bars[i]!.role === "top");
    expect(edges.length).toBeGreaterThanOrEqual(2);
    for (const e of edges) expect(`${e.tilt}°`).toBe(degrees);
  });
});
