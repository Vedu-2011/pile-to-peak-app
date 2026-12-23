# Results: how much new wood does a 16 ft truss need?
Made by `scripts/5_results_page.py` from `results/summary.json`, `results/slope.json` and `data/results.csv`. **The piles are computer-made.** Plan written first: `docs/PREREG.md`.

## The main number
Ten old boards, 2 to 10 ft long, 1,000 piles. Average new 2x4 per truss:

| Normal plan (fixed Fink, first board that fits) | Best fixed shape, perfect matching | The pile picks the shape |
|---|---|---|
| 8.32 ft (7.89 to 8.77) | 1.71 ft (1.49 to 1.91) | 1.04 ft (0.89 to 1.21) |

- **Letting the pile pick saves 0.67 ft per truss** (95% interval 0.57 to 0.74) over the best fixed shape. On 77% of piles it saves nothing.
- Against the normal plan it saves 7.28 ft (6.92 to 7.64). Most of that is not from the pile picking. Step by step: 8.32 → 6.52 (match the same Fink perfectly) → 1.71 (use a better fixed shape, `fink-p4-t60-b36`) → 1.04 (let each pile pick).
- Piles that need no new wood at all: normal plan 26.1%, best fixed shape 74.9%, the pile picks 81.9%.
- Never show 7.28 ft without the middle column.

## Every pile type, and where the gain is zero
Feet of new wood per truss. "Gain" is best fixed shape minus the pile picks. Zero gain = under 0.1 ft, set before the run.

| Type | Boards | Lengths, ft | Normal | Best fixed | Pile picks | Gain (95% interval) | Piles tied | Verdict | Normal minus pile picks (95% interval) |
|---|---|---|---|---|---|---|---|---|---|
| n04 | 4 | 2 to 10 | 30.31 | 24.52 | 23.60 | 0.93 (0.87 to 0.98) | 18.4% | gain | 6.71 (6.58 to 6.84) |
| n06 | 6 | 2 to 10 | 22.52 | 14.07 | 12.95 | 1.12 (1.04 to 1.19) | 23.3% | gain | 9.57 (9.38 to 9.76) |
| n08 | 8 | 2 to 10 | 14.38 | 5.20 | 4.10 | 1.10 (1.01 to 1.20) | 48.7% | gain | 10.28 (10.01 to 10.54) |
| n10 | 10 | 2 to 10 | 8.32 | 1.71 | 1.04 | 0.67 (0.57 to 0.74) | 77.0% | gain | 7.28 (6.92 to 7.64) |
| n12 | 12 | 2 to 10 | 3.55 | 0.26 | 0.16 | 0.10 (0.06 to 0.13) | 96.7% | about zero, not settled | 3.38 (3.07 to 3.70) |
| n16 | 16 | 2 to 10 | 0.41 | 0.01 | 0.00 | 0.01 (0.00 to 0.02) | 99.9% | zero gain | 0.41 (0.30 to 0.53) |
| n20 | 20 | 2 to 10 | 0.02 | 0.00 | 0.00 | 0.00 (0.00 to 0.00) | 100.0% | zero gain | 0.02 (0.01 to 0.05) |
| n24 | 24 | 2 to 10 | 0.00 | 0.00 | 0.00 | 0.00 (0.00 to 0.00) | 100.0% | zero gain | 0.00 (0.00 to 0.00) |
| short10 | 10 | 4 to 8 | 2.72 | 0.11 | 0.04 | 0.06 (0.03 to 0.10) | 98.3% | zero gain (borderline) | 2.67 (2.46 to 2.90) |
| even10 | 10 | 6 to 9 | 0.00 | 0.00 | 0.00 | 0.00 (0.00 to 0.00) | 100.0% | zero gain | 0.00 (0.00 to 0.00) |

With 2 to 10 ft boards, the gain is largest around 6 to 8 boards, about zero at 12, and zero from 16 up: a big pile already fits one good shape. Ten boards of 6 to 9 ft show zero gain. Ten boards of 4 to 8 ft count as zero by the rule, but only just: a different random seed for the interval can tip it to "not settled".

## Side checks (not headlines)
- **Best fixed shape chosen on other piles** (no hindsight), n10: 1.73 ft instead of 1.71. Hindsight barely matters.
- **Every roof at the normal plan's slope** (added after the main run, `scripts/slope.py`), n10. The normal plan rises 5 in per foot and the best fixed shape rises 4. If all three must rise 5, the piles with no new wood are 26.1% / 64.5% / 73.8%, and the averages are 8.32 / 2.49 / 1.66 ft.
- **No cutting at all**, n10: 10.54 / 4.73 / 2.69 ft. The gain over the best fixed shape is then 2.04 ft (1.91 to 2.17). Being allowed to cut a board in two removes much of the benefit. These are not the Dec 22 rough numbers (15.4 / 3.7 / 2.6): that throwaway run had 113 passing shapes, this engine has 281. I did not trace the rest of the difference.

## Read this before quoting anything
- "The pile picks" can never lose to "best fixed shape": it may choose that same shape. Only the size of the gain is news.
- The pile lengths are my assumption. Real piles could give a bigger or smaller gain.
- New wood is counted by the cut piece. A shop sells whole boards, so real buying is lumpier.
- The interval picks the best fixed shape again in every resample. That makes the interval for the best fixed shape and for the gain lean slightly low.
- With big piles many shapes tie at zero, and the app's tie rule chooses. So the shape shares in `summary.json` do not show which shape is "best".
- Two programs, one set of rules: the three methods and the perfectly matched Fink were worked out twice on every main pile and matched (40,000 values). The no-cutting check, the other-piles check, the averages of all 281 shapes and the choice of best fixed shape come from the second program only. A mistake in the shared rules would not show.
- The reduced stiffness of 580,000 psi is confirmed: NDS 2018 Supplement, Table 4A, p. 34 (Douglas Fir-Larch No. 2). The result hardly depends on it: anywhere from 400,000 to 640,000 psi the main gain stays at 0.66 to 0.67 ft (`results/stiffness.txt`, added after the main run).
- These are design sketches, not permits. Joints, wind, uplift and snow drift are not checked.
