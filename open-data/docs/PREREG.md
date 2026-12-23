# Pile to Peak benchmark: the plan, written before any result
Written Wed Dec 23, 2026 (PT), before any pile was run with the final engine. Later changes go under "Changes" at the bottom, never by editing the plan.

## What I already knew (not a blind plan)
- A rough check on Dec 22 (`AUTOPLAN.md` section 5: throwaway code, 400 piles per row, no cutting of boards) gave 15.4 / 3.7 / 2.6 ft for ten boards of 2 to 10 ft. I picked the main pile type knowing that.
- I also knew that 281 of the engine's 288 shapes at 16 ft pass the board checks, that the plain king post never passes, and that the baseline Fink passes.
- One result is true by construction: "the pile picks" can never need more new wood than "best fixed shape", because it may pick that same shape. The question is **how big** the gain is and **where it is zero**, not whether it is negative.

## Question
For a 16 ft roof truss, how many feet of NEW 2x4 are needed, on average, with each of three methods?

## Fixed settings, the same for every method
- Span 192 in (16 ft). Trusses 24 in apart. 35 lb per sq ft on level ground.
- Every board is treated as a 2x4, Douglas Fir-Larch No. 2. Limits as in the engine (`docs/ENGINE.md` of the app).
- Shapes: the engine's 288 shapes at this span, keeping those that pass the board checks. Engine copy in `engine/lib`, app commit d8b4044.
- Cut length of a piece = joint-to-joint length + 3 in trim.
- **Cutting rule, the same for all three:** one old board becomes at most 2 pieces, and each cut between two pieces loses 1/8 in. Two old boards are never joined into one piece.
- New wood = total cut length of the pieces no old board covers. It does not round up to lengths a shop sells.

## The three methods
1. **Normal plan (first fit).** Always the shape `fink-p5-t50-b33`. Take the pieces longest first. For each, walk the pile in the order it lies and take the first board that still fits. A board already used once still counts, with what is left after the cut. Pieces with no board are new.
2. **Best fixed shape, perfect matching.** One shape for all 1,000 piles of a type: the passing shape with the lowest average new wood **on those same piles**. Each pile then gets the matching that needs the least new wood. Choosing with hindsight favours this baseline on purpose.
3. **The pile picks.** For each pile, the passing shape with the least new wood under perfect matching.

## Piles (computer-made)
1,000 piles per type. Each length is drawn evenly, in quarter inches, both ends included. There is no public list of real salvaged pile lengths that I know of, so these are assumptions and not a survey.

| Type | Boards | Lengths | Why |
|---|---|---|---|
| n04, n06, n08 | 4, 6, 8 | 2 to 10 ft | small piles: too little wood |
| **n10 (main)** | 10 | 2 to 10 ft | about one truss worth of pieces (a Fink has 11) |
| n12, n16, n20, n24 | 12, 16, 20, 24 | 2 to 10 ft | growing piles: where does the gain reach zero? |
| short10 | 10 | 4 to 8 ft | no long boards |
| even10 | 10 | 6 to 9 ft | wall studs with damaged ends cut off |

Seed 20261226. Each type has its own Python stream, `random.Random("20261226:<type>")`. The piles are saved in `data/piles.csv` before the run.

## What I will report
- **Main number:** method 2 minus method 3, average feet per truss, type n10. Always shown with all three averages.
- Second: method 1 minus method 3, same type. It must never be shown without method 2 beside it.
- For all 10 types: the average for each method, both gains, and the share of piles where methods 2 and 3 tie.
- 95% intervals: percentile bootstrap over piles, 10,000 resamples, seed 20261226. Method 2's shape is chosen again inside every resample.
- **"Zero gain"** for a type means its average gain (2 minus 3) is under 0.1 ft. If the interval crosses 0.1, I say "about zero, not settled".
- Every type is published, whatever it shows.

## Side checks (labelled as side checks, never the headline)
a. The baseline Fink with perfect matching, to split the gain into "better matching" and "better shape".
b. Method 2 with its shape chosen on 1,000 other piles (stream `20261226:<type>:pick`), as a real planner would have to.
c. No cutting at all (one board, one piece) for all three methods, on n10.

## Checks before the main run
- A second force solver, board check and matcher, written without reading the engine's versions of them.
- 200 mixed cases (their own seed, not the benchmark piles) through both. They agree when forces match within 0.01 lb, pass/fail matches, and new wood matches within 0.001 in. Every disagreement is listed.
- The main run starts only when all 200 agree, or when each difference is explained and fixed.
- If a bug is found after the main run, everything is run again and both the bug and the old numbers are kept in "Changes".

## What this cannot show
Real piles, real savings, or a roof that may be built. Joints, wind, uplift and snow drift are not checked.

## Changes
- Dec 23, 2026, after the main run: one side check added, `scripts/slope.py`. It counts the ten-board piles again with every roof at the normal plan's 5-in-12 slope. The plan, the methods and the main numbers did not change.

## Note, added Dec 23, 2026
This is a note about the files. The plan above is not changed.
- `AUTOPLAN.md`, named under "What I already knew", is a private planning note. It is not in the public copy.
- This plan and the full results reached the public copy together, in one commit. The averages were already on the results page by then. So the public history can't show that the plan came first. Its dates come from my private benchmark repo, where the plan was saved on Dec 23, 2026 at 4:10 AM PT and the results at 4:25 AM PT.
