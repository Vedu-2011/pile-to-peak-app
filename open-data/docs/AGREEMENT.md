# Engine against a second, separate checker (for pp1)
Engine: app commit d8b4044. Second checker: `check/mine.py` + `check/match.c`, finished before the engine's solver, check or matcher was opened. I had read `docs/ENGINE.md` and `lib/types.ts`, so both share the same stated rules and the engine's joint positions. A mistake in those shared rules would not show up here.

**Result: 200 cases, 0 disagreements** (second pass; the first pass is below). Full counts: `results/agreement.json`.

| Compared | How many | Worst gap |
|---|---|---|
| Force in a board | 70,848 | 0.0000000002 lb |
| Board passes or fails | 70,848 | none |
| Shape passes or fails | 6,912 | none |
| New wood, one shape and one pile (`matchBoards`) | 14,400 | under 0.000001 in |
| Best roof (`design`), all shapes searched | 193 | under 0.000001 in |
| Cut plan really possible with that pile | 393 | all possible |
| "Can't": no shape passes | 7 | none |

Not reached by these cases: `cant / pile-too-short` and `cant / needs-new-wood`.

## How they differ inside
- Forces: mine moves the joints (stiffness method). Self-test: a king post worked by hand.
- Matching: mine tracks which pieces can be covered, board by board. After finishing I saw the engine's matcher works in a similar way, so I also checked mine against trying every combination (150 small piles) and a general solver, HiGHS (40 full-size piles). `check/selftest.py`.

## First pass: 23,625 differences, all explained, no engine bug
1. **23,284:** I compared against `leastNewIn`, thinking it was the answer. It is only a quick lower bound. Now I compare `matchBoards`, and separately confirm the bound is never too high (57,600 checks). *For pp1: the name reads like the answer; something like `newWoodFloorIn` would stop the next person making my mistake.*
2. **5:** my mistake. A king post's middle board carries nothing, and my checker called rounding dust a push. The engine was right.
3. **336:** `use` is reported differently, pass or fail is the same. The engine shows length ÷ 50 when slenderness decides, and never shows less than the plain push share. *For pp1: fine as it is, but the colour on the drawing can mean "too slender" and not only "working hard".*
