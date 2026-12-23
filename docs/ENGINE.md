# The engine (lib/), for the benchmark lane
Types in `lib/types.ts` are frozen as of the commit that added this file. Import `design`, `matchBoards`, `checkShape`, `allShapes`, `fink`, `needsOf` from `lib/index.ts`.

- Units: inches, pounds, psi. Pulled = positive.
- Load: 35 lb/sq ft on level ground (assumption), trusses 24 in apart, all on the top boards. Each top board gives half its load to each end joint.
- Board: 2x4 as DF-L No. 2. Pull 860, push 1550, bend 1350, E 1,600,000, reduced E for bowing 580,000 psi (read in the NDS 2018 Supplement, Table 4A, p. 34). No short-load or shared-load bonus.
- Pushed boards: limit from the column formula with c = 0.8. Top boards bow the 3.5 in way (the deck holds them sideways); all others bow the 1.5 in way, joint to joint. Slenderness over 50 fails.
- Top boards: bending = load x run² / 8 between joints. Pushed and bent: (push share)² + bend share / (1 - push stress / bowing stress) ≤ 1.
- Cut length = joint-to-joint length + 3 in trim. New wood = sum of cut lengths no old board covers.
- Cutting rule, same for every method: one old board becomes at most 2 pieces, 1/8 in lost per cut. `cut: { maxPieces: 1, kerfIn: 0 }` turns cutting off.
- Shapes: `allShapes(span)` gives 288 per span. King post, king post with struts (left and right may differ), queen post, Fink; pitch 4 to 9.
- Fixed Fink baseline: `fink(192, 5)` = "fink-p5-t50-b33". `design({ boards, spanIn, shapes: [oneShape] })` gives perfect matching for one shape.
- `design` has no first-fit method. That baseline belongs to the benchmark.
- Results: `roof`, or `cant` with `missing`. For averages leave `maxNewIn` out. `cant / pile-too-short` means all wood is new: add up `missing`.
- `missing` names the pieces for the closest roof, longest first. `cant` never carries a shape.
