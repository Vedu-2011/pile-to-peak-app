# Pile to Peak dataset, on one page
**The piles are computer-made.** Nobody measured them. They are random board lengths from a program, to test a method. They say nothing about how long real salvaged boards are.

**What it is for:** seeing how much new wood a 16 ft roof truss needs when the shape is fixed, and when the pile of old 2x4s picks the shape.

| File | One row is | Columns |
|---|---|---|
| `data/piles.csv` | one pile (10 types × 1,000) | type, pile number, board lengths in inches in the order they lie |
| `data/piles-pick.csv` | one extra pile, used only for side check b | same |
| `data/shapes.csv` | one truss shape (288) | family, rise in inches per 12 of run, rise, number of pieces, wood in ft, passes the board checks or not, average new wood for each pile type (passing shapes only) |
| `data/shapes-192.json` | one truss shape | every joint position and board |
| `data/forces.csv` | one piece of one shape | length, cut length, force in lb (minus = pushed), share of its limit, passes or not |
| `data/results.csv` | one pile | new wood in ft for: normal plan, best fixed shape, the pile picks, and the Fink with perfect matching; the shape picked; tied or not |
| `results/summary.json` | one pile type | averages, 95% intervals, ties, side checks |
| `results/slope.json` | one set of slopes (all, or only 5-in-12) | ten-board piles: best fixed shape, piles with no new wood, averages. Added after the main run |
| `results/agreement.json` | the 200-case check | what was compared, worst gaps, disagreements |

Pile types: `n04` to `n24` = that many boards, 2 to 10 ft. `short10` = ten boards, 4 to 8 ft. `even10` = ten boards, 6 to 9 ft. `n10` is the main type. Pile numbers start again at 0 in each type.

**Rules behind the numbers:** 16 ft span, trusses 24 in apart, 35 lb per sq ft, every board treated as a 2x4 Douglas Fir-Larch No. 2. One old board becomes at most 2 pieces, 1/8 in lost at the cut, 3 in of trim on every piece. Full plan: `docs/PREREG.md`.

**"Share of its limit"** comes from the second checker. For a pushed top board it is the combined push-and-bend score, not a plain percentage.

**Not in here:** joints, wind, uplift, snow drift, nails, rot, cracks, or the cost of anything. These shapes are design sketches, not permits.

**Make it again:** `npm i`, then `python3 scripts/1_piles.py`, `python3 scripts/2_mine.py`, `python3 scripts/best_fixed.py`, `node scripts/3_engine.mjs 0 1`, `python3 scripts/4_analyse.py`, `python3 scripts/slope.py`, `python3 scripts/5_results_page.py`. Needs Python 3 with NumPy, Node.js and a C compiler. Same seed, same files.

**Repeat the 200-case check:** `python3 check/selftest.py` (also needs SciPy), `python3 check/make_cases.py`, `node check/engine_side.mjs 0 1`, `python3 check/compare.py results/parts/agree-0.json`.

**Licence:** code MIT, data and results CC BY 4.0. See `README.md`.
