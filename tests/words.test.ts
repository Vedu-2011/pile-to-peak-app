import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { design } from "../lib/design";
import { MAX_SPAN_IN, MIN_SPAN_IN } from "../lib/lumber";
import { allShapes } from "../lib/shapes";
import { EXAMPLE_HINT, EXAMPLE_IN, EXAMPLE_SPAN_IN, aFt, addBoards, atLeast, feetInches, limitInWords, piecesOf, readLengths, whyNot } from "../lib/words";

describe("words", () => {
  it("lengths", () => {
    expect(feetInches(99)).toBe("8 ft 3 in");
    expect(feetInches(96)).toBe("8 ft");
    expect(feetInches(53.67)).toBe("4 ft 5 5/8 in");
    expect(feetInches(12.5)).toBe("1 ft 1/2 in");
    expect(atLeast(98.2)).toBe("8 ft 3 in");
  });
  it("an 8 ft, a 16 ft: every width in the menu", () => {
    const an = Array.from({ length: (MAX_SPAN_IN - MIN_SPAN_IN) / 12 + 1 }, (_, i) => aFt(MIN_SPAN_IN / 12 + i)).filter((t) => t.startsWith("an "));
    expect(an).toEqual(["an 8 ft", "an 11 ft", "an 18 ft"]);
    expect(aFt(16)).toBe("a 16 ft");
  });
  it("reads what people type", () => {
    expect(readLengths(`8, 6.5, 3 ft 4 in, 3'4", 40 in, 5 ft`)).toEqual({ inches: [96, 78, 40, 40, 40, 60], bad: [] });
    expect(readLengths("8, plank, 0, 900, -4").bad).toEqual(["plank", "0", "900", "-4"]);
    expect(readLengths("").inches).toEqual([]);
    expect(readLengths(`8., 8 ft 3 1/4 in, 6 1/2, 3'-4", 8' 1/2", 10.5 in, 5 ft. 2 in.`)).toEqual({ inches: [96, 99.25, 78, 40, 96.5, 10.5, 62], bad: [] });
    expect(readLengths("3-4, 1/0, ft, 6 in 6 in").bad).toEqual(["3-4", "1/0", "ft", "6 in 6 in"]);
  });
  it("reads the fraction signs phones put in, and never runs them into the next digit", () => {
    expect(readLengths(`8½, 8 ½ in, 7 ft 6¾ in, 7' 6¼", 6⅛ in, 6⅜in, 6⅝", 6⅞ in, ½ ft, 3'-4½", 8-½`))
      .toEqual({ inches: [102, 8.5, 90.75, 90.25, 6.125, 6.375, 6.625, 6.875, 6, 40.5, 102], bad: [] });
    expect(readLengths("5½8, 8½½, -½, 8⅓, ½/2, 8.5½, 8.5 1/2").bad).toEqual(["5½8", "8½½", "-½", "8⅓", "½/2", "8.5½", "8.5 1/2"]);
    expect(whyNot("96½")).toBe("“96½” means 96½ feet here. For inches, write 96½ in.");
  });
  it("a piece that carries nothing is close to no limit", () => {
    const c = { barId: "x", lengthIn: 60, forceLb: 0, momentInLb: 0, use: 0, ok: true, governs: "pull" } as const;
    expect(limitInWords(c)).toBe("none");
    expect(limitInWords({ ...c, forceLb: -0.9, governs: "push" })).toBe("none");
    expect(limitInWords({ ...c, forceLb: 40 })).toBe("pulling");
    expect(limitInWords({ ...c, momentInLb: 500, governs: "bend" })).toBe("bending");
  });
  it("says what is wrong, and how to write it", () => {
    expect(readLengths("5 ft 14 in, 96, 0.4, 8 6 5, plank").inches).toEqual([]);
    expect(whyNot("5 ft 14 in")).toBe("“5 ft 14 in” has 12 inches or more after the feet. Did you mean 6 ft 2 in?");
    expect(whyNot("96")).toBe("“96” means 96 feet here. For inches, write 96 in.");
    expect(whyNot("25 ft")).toContain("longest board I take is 20 ft");
    expect(whyNot("900")).toContain("too long");
    expect(whyNot("3 in")).toContain("shortest board I take is 6 in");
    expect(whyNot("0")).toContain("too short");
    expect(whyNot("8 6 5")).toBe("Put a comma between boards: 8, 6, 5.");
    for (const t of ["plank", "-4", "1/0", "ft", "2x4x8", "8' 6'"]) expect(whyNot(t).length).toBeGreaterThan(20);
    expect(whyNot("plank")).toContain("can’t read “plank”");
    expect(readLengths("8\n6 ft\n40 in").inches).toEqual([96, 72, 40]);
  });
  it("never guesses at 1,200 or 8/6", () => {
    expect(readLengths("1,200 mm, 8")).toEqual({ inches: [96], bad: ["1,200 mm"] });
    expect(readLengths("8,6,10.5,4").inches).toEqual([96, 72, 126, 48]);
    expect(readLengths("8, 100 in").inches).toEqual([96, 100]);
    expect(whyNot("1,200")).toContain("space after each comma");
    expect(readLengths("8/6, 8/2, 8 6/1, 8 3/2")).toEqual({ inches: [], bad: ["8/6", "8/2", "8 6/1", "8 3/2"] });
    expect(whyNot("8/6")).toContain("can’t read");
  });
  it("asks when feet, a comma and inches could be one board or two", () => {
    for (const t of ["8 ft, 6 in", "8 foot, 6 inches", `8', 6"`, `8’,6”`, "8ft,6in", "8 ft , 6 in.", "8 FT, 6 IN", "8 ft, 6-½ in", "8 ft, 6 1/2 in", "8½ ft, 6 in", "8 ft, 4 in", "8 ft, 11.9 in"])
      expect(readLengths(t), t).toMatchObject({ inches: [], bad: [expect.stringContaining(",")] });
    expect(readLengths("7, 8 ft, 6 in, 5 ft, 3 in, 40 in")).toEqual({ inches: [84, 40], bad: ["8 ft, 6 in", "5 ft, 3 in"] });
    expect(whyNot("7 ft, 9 in")).toBe("“7 ft, 9 in” could be one board or two. For one board, write 7 ft 9 in. For two, write 7 ft; 9 in.");
    expect(readLengths("7 ft 9 in; 7 ft; 9 in")).toEqual({ inches: [93, 84, 9], bad: [] });
  });
  it("offers two boards only when the short one is long enough to take", () => {
    expect(whyNot("8 ft, 3 in")).toBe("“8 ft, 3 in” could be one board. If so, write 8 ft 3 in. On its own, 3 in is too short. The shortest board I take is 6 in.");
    expect(whyNot("8 ft, 6 in")).toContain("For two, write");
    expect(whyNot("19 ft, 11 in.")).toContain("write 19 ft 11 in. For two");
  });
  it("still reads lists that can only be separate boards", () => {
    // Joined, these would be longer than the longest board, or aren't lengths at all.
    expect(readLengths("20 ft, 6 in, 19.5 ft, 7 in")).toEqual({ inches: [240, 6, 234, 7], bad: [] });
    expect(readLengths("30 ft, 6 in, 8/6 ft, 7 in")).toEqual({ inches: [6, 7], bad: ["30 ft", "8/6 ft"] });
    expect(readLengths("19.5 ft, 6 in").bad).toEqual(["19.5 ft, 6 in"]);
    expect(readLengths("8 ft, 12 in, 8 ft, 40 in, 6 in, 8 ft, 6 ft, 6, 6.5").bad).toEqual([]);
    expect(readLengths("8 ft 6 in, 7 in, 8, 9 in").inches).toEqual([102, 7, 96, 9]);
    expect(readLengths("8 ft\n6 in\n5 ft,\n7 in").inches).toEqual([96, 6, 60, 7]);
  });
  it("entries put back in the box read the same the next time", () => {
    for (const bad of [["8 ft, 6 in", "plank"], ["25 ft", "3 in"], ["1,200", "96"]]) expect(readLengths(bad.join(", "))).toEqual({ inches: [], bad });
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

it("the example's hint is true: only the longest board is promised to change the shape", () => {
  const pile = addBoards([], EXAMPLE_IN), longest = pile.reduce((a, b) => (b.lengthIn > a.lengthIn ? b : a));
  const shape = (boards: typeof pile) => { const r = design({ boards, spanIn: EXAMPLE_SPAN_IN }); return r.kind === "roof" ? r.shape.id : r.reason; };
  expect(EXAMPLE_HINT).toContain("the longest board");
  expect(pile.filter((b) => b.lengthIn === longest.lengthIn)).toHaveLength(1);
  expect(shape(pile.filter((b) => b !== longest))).not.toBe(shape(pile));
  // Why it can't say "any board": these four change nothing.
  for (const id of ["G", "H", "I", "J"]) expect(shape(pile.filter((b) => b.id !== id))).toBe(shape(pile));
});

describe("the joint in the bottom", () => {
  it("every shape at every width has at least two bottom boards", () => {
    for (let span = MIN_SPAN_IN; span <= MAX_SPAN_IN; span += 12)
      for (const s of allShapes(span)) expect(s.bars.filter((b) => b.role === "bottom").length).toBeGreaterThanOrEqual(2);
  });
  it("in the example it holds about 1,200 lb of pull", () => {
    const r = design({ boards: addBoards([], EXAMPLE_IN), spanIn: EXAMPLE_SPAN_IN });
    if (r.kind !== "roof") throw new Error("no roof");
    const pulls = r.shape.bars.flatMap((b, i) => (b.role === "bottom" ? [Math.round(r.check.bars[i]!.forceLb)] : []));
    expect(pulls).toEqual([1260, 1176]);
  });
});
