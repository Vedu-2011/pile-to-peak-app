# The forces, checked with other people's solvers
**Done after the main test** (Dec 23, 2026). Nothing in the plan, the results or the scores was changed. This is not an engineer's review.

App checked: commit 852708e (its `lib` folder is the same as in 215c716 on main).

## In short
- **Forces: no real difference.** All 288 shapes agree with PyNite within 0.0000000001 lb, at every width from 8 to 20 ft. anaStruct is up to about 0.0003 lb off, and that gap is anaStruct's own rounding.
- **Limits: 0 of 38,376 boards pass in one and fail in the other**, with the limits rebuilt from the sources.
- **Piles: 0 wrong** on the example pile, 300 random ones and 439 edge cases. A second matcher found the same least new wood each time.
- **No wrong answer found in the app.** Two small wording gaps, below.
- **Closest calls:** at 16 ft, `queen-p5-t70` passes at 99.5% of its limit. At any width, `fink-p5-t45-b33` at 20 ft passes at 99.97%.

## The other programs
| Program | Version | Licence | How I used it |
|---|---|---|---|
| [PyNite](https://github.com/JWock82/Pynite) | 3.3.0 | MIT | Boards with hinged ends. The roof load is spread along the top boards, so PyNite works out the joint loads and the bending itself. |
| [anaStruct](https://github.com/ritchie46/anaStruct) | 1.7.1 | GPL-3.0-or-later | Pin-jointed truss with loads on the joints. |

Both ran in a throwaway Python environment. None of their code is in this repo or in the app.

## 1. Forces
A force depends on the shape and the width, **not on the pile**. So 300 piles do not give 300 new force tests. They re-check the winning trusses and the cut plans. The other 12 widths are not new force tests either: they are the same 288 drawings, bigger or smaller, and the forces grow in step. They do test the limits, because bowing and bending don't grow in step.

| Set | Boards | PyNite: largest / middle gap (lb) | anaStruct: largest / middle gap (lb) |
|---|---|---|---|
| 288 shapes, 16 ft | 2,952 | 0.00000000005 / 0.000000000002 | 0.0003 / 0.00002 |
| 3,744 shapes, 8 to 20 ft | 38,376 | 0.0000000001 / 0.000000000001 | 0.0003 / 0.00001 |
| Winning truss for the example + 300 piles | 3,005 | 0.00000000004 / 0.000000000001 | 0.0002 / 0.000000000004 |

No board is pushed in one and pulled in the other. Bending matches PyNite too. The largest force is 1,417 lb at 16 ft and 1,771 lb over all widths.

**Why anaStruct is 0.0003 lb off:** it keeps joint positions as 32-bit numbers (57.6 in becomes 57.5999985). I gave both programs those rounded positions on 288 shapes (every other one at 16 and 20 ft), and the gap fell from 0.0002 to 0.00000000006 lb (`rounding.json`).

## 2. Limits
I read the sources again, then rebuilt the check:
- **Oregon State lumber grading manual, Table 2.1**, 2x4 Douglas Fir-Larch No. 2: bending 1,350, pull 860, push 1,550, stiffness 1,600,000 psi. The app uses the same.
- **NDS 2018 Supplement, Table 4A**: 900 / 575 / 1,350 psi and 580,000 psi for bowing. With the size factors 1.5 / 1.5 / 1.15 that is 1,350 / 862.5 / 1,552.5, which the manual rounds.
- **NDS 2018, 3.7.1 and 3.9**: bowing, the length limit of 50, and push with bending.

| Reading | Boards that differ, 16 ft | Boards that differ, all widths | Shapes that pass at 16 ft (app / mine) |
|---|---|---|---|
| Manual's values | 0 | 0 | 281 / 281 |
| NDS values, not rounded | 0 | 0 | 281 / 281 |
| Push and bending taken point by point along the board | 0 | 0 | 281 / 281 |
| Harsher than the rule: worst push and worst bending as if at the same spot | 2 (one shape) | 90 | 281 / 280 |

The last row is not a bug. The biggest push is at the low end of a top board, where bending is zero. The biggest bending is at the middle. The app uses the push at the middle. All 90 boards are in `limit-differences.csv`. The one 16 ft shape is `queen-p5-t70`: 0.995 of its limit in the app, 1.017 in this harsher reading. 45 of the 10,000 published piles picked it.

**Would this check notice a mistake?** I put wrong limits in on purpose. Wrong bowing stiffness flips 138 boards, wrong push limit 22, wrong bending limit 1,670, wrong length limit 42. A wrong **pull** limit flips **none**, because no board uses more than 38% of it. Only the comparison of shares catches that one (a gap of 0.18). Shares are not compared on 42 boards that are too long and thin, because the app shows length there; their pass or fail is.

**Never tested here:** a board that is pulled and bent at once (NDS 3.9.1). Every top board in these shapes is pushed.

## 3. Piles
Example pile + 300 random piles (30 of each of the 10 types, fixed seed). 47 different shapes won. 0 limit differences, 0 cut plans that can't be sawn. For least new wood, I worked out which shapes pass and every cut length from PyNite's forces and my own limits, then ran the benchmark's second matcher (`check/match.c`): 0 differences. Running the app again also gives the published results, which only shows that it repeats.

## 4. Edge cases
| Case | Tried | Wrong |
|---|---|---|
| Every eighth of an inch from 6 in to 20 ft, written in different ways | 14,840 | 0 |
| Sixteenths round down | 1,872 | 0 |
| Pieces that carry nothing (the middle post of a plain king post) all pass | 78 | 0 |
| Edge piles: least new wood (same second check as above) and cut plan | 439 | 0 |
| After "I found them, add them", the pile makes the truss | 94 | 0 |

The 439 edge piles include an empty pile, 26 boards of 6 in, boards just too short, and boards that are exactly two pieces plus the 1/8 in saw cut, then up to 1/8 in longer or shorter. The second matcher checks how much new wood is needed. It does not judge the words shown for a pile that can't make a truss.

In 19 of these piles the app's inside reason is `pile-too-short` though some passing shape could use a board. The words on screen are still true: the roof that needs the least wood would use none of these boards.

**Small gaps found (no wrong answers):**
1. **`8½`, `8 ½ in` and `7 ft 6¾ in` are refused.** To repeat: type `8½` as a board. The app says it can't read it. `8 1/2` works.
2. **A piece that carries nothing gets a random "Closest limit" on the printed page.** To repeat: print a plain king post. The middle post says "pulling" or "pushing or bowing" at 0%, from rounding dust. "Pushing" shows in 17 of the 78 cases.

**Note, added later on Dec 23, 2026:** both gaps are fixed in the app code in this repo. `8½` is read as 8 1/2 ft, and a piece that carries nothing says "none". The files here were made before that, from commit 852708e, so `edges.json` still shows the old answers for `8½` and for `8 ft, 3 in`, which the app now asks about: one board or two?

Good to know: `8,5` is read as two boards (8 ft and 5 ft), and `11 1/2` as 11.5 ft.

## What this does not show
- Both programs get the app's joint positions, hinges and load (35 lb per sq ft, 24 in apart). A mistake in those choices would not show here.
- Both checks assume the roof deck stops the top boards bowing sideways, use the full board length, and skip the length limit for a board that carries nothing (6 such boards are over 50, all in shapes that fail anyway).
- Not checked: joints and plates, shear, sag, wind, uplift, uneven snow, or old damaged wood.

## Run it again
Needs the app's code (run `npm install` in it first), Node, a C compiler and Python 3.11.
```
python3.11 -m venv /tmp/v && /tmp/v/bin/pip install -r requirements.txt
APP="path/to/app" node 1_app_side.mjs
/tmp/v/bin/python 2_solve.py 0 2 & /tmp/v/bin/python 2_solve.py 1 2 & wait
/tmp/v/bin/python 3_compare.py
node 4_edges.mjs && /tmp/v/bin/python 5_edges.py
/tmp/v/bin/python 6_extra.py && /tmp/v/bin/python 7_rounding.py
```
