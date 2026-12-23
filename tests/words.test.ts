import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { design } from "../lib/design";
import { EXAMPLE_IN, addBoards, atLeast, feetInches, piecesOf, readLengths } from "../lib/words";

describe("words", () => {
  it("lengths", () => {
    expect(feetInches(99)).toBe("8 ft 3 in");
    expect(feetInches(96)).toBe("8 ft");
    expect(feetInches(53.67)).toBe("4 ft 5 5/8 in");
    expect(feetInches(12.5)).toBe("1 ft 1/2 in");
    expect(atLeast(98.2)).toBe("8 ft 3 in");
  });
  it("reads what people type", () => {
    expect(readLengths(`8, 6.5, 3 ft 4 in, 3'4", 40 in, 5 ft`)).toEqual({ inches: [96, 78, 40, 40, 40, 60], bad: [] });
    expect(readLengths("8, plank, 0, 900, -4").bad).toEqual(["plank", "0", "900", "-4"]);
    expect(readLengths("").inches).toEqual([]);
    expect(readLengths(`8., 8 ft 3 1/4 in, 6 1/2, 3'-4", 8' 1/2", 10.5 in, 5 ft. 2 in.`)).toEqual({ inches: [96, 99.25, 78, 40, 96.5, 10.5, 62], bad: [] });
    expect(readLengths("3-4, 1/0, ft, 6 in 6 in").bad).toEqual(["3-4", "1/0", "ft", "6 in 6 in"]);
  });
  it("a board keeps its letter; a new one takes a free letter; 26 at most", () => {
    const p = addBoards([], [90, 80, 70]);
    expect(addBoards(p.slice(1), [60]).map((b) => b.id)).toEqual(["B", "C", "A"]);
    expect(addBoards(p.slice(1), [60], new Set(["A"])).map((b) => b.id)).toEqual(["B", "C", "D"]);
    expect(addBoards([], Array(40).fill(50))).toHaveLength(26);
  });
  it("cut positions stay on the board and tags are unique", () => {
    const boards = addBoards([], EXAMPLE_IN);
    const r = design({ boards, spanIn: 192 });
    if (r.kind !== "roof") throw new Error("example must work");
    const pieces = piecesOf(r);
    expect(new Set(pieces.map((p) => p.tag)).size).toBe(pieces.length);
    for (const p of pieces) if (p.boardId) expect(p.startIn + p.cutIn).toBeLessThanOrEqual(boards.find((b) => b.id === p.boardId)!.lengthIn + 1e-6);
  });
  it("the app never uses the banned word", () => {
    for (const dir of ["app", "app/maths", "app/results", "components", "lib"])
      for (const f of readdirSync(dir).filter((n) => /\.tsx?$/.test(n))) expect(readFileSync(`${dir}/${f}`, "utf8"), `${dir}/${f}`).not.toMatch(/\b(un)?saf(e|er|ely|ety)\b/i);
  });
});
