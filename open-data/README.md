# Open data: how much new wood does a 16 ft roof truss need?
**The piles are computer-made.** They are 10,000 random piles of old 2x4s, made to test a method. They are not a survey of real salvaged wood.

Ten old boards, 2 to 10 ft long, 1,000 piles, average new 2x4 for one truss:

| Normal plan | Best fixed shape | The pile picks the shape |
|---|---|---|
| 8.32 ft | 1.71 ft | 1.04 ft |

Out of 100 of those piles, 26 needed no new wood with the normal plan, 75 with the best fixed shape and 82 when the pile picks.

Letting the pile pick saves 0.67 ft over the best fixed shape. On 77% of these piles it saves nothing. From 16 boards up, it saves almost nothing: under 0.1 ft, which I count as zero. All ten pile types are in [docs/RESULTS.md](docs/RESULTS.md).

## What is here
| Folder or file | What it is |
|---|---|
| [docs/PREREG.md](docs/PREREG.md) | The test plan, written before the main run. This public repo can’t prove that order, and a note at the end of the plan says so |
| [docs/RESULTS.md](docs/RESULTS.md) | Every result, and what not to claim from it |
| [docs/DATASET.md](docs/DATASET.md) | One page on the main data files and their columns |
| [docs/AGREEMENT.md](docs/AGREEMENT.md) | The app's engine against a second, separately written program: 200 cases, 0 disagreements |
| [second-solver/](second-solver/README.md) | Done after the main test: all 288 shapes run through two open-source programs other people wrote, PyNite and anaStruct. Forces match to within a thousandth of a pound. It is not an engineer's review |
| [impact/](impact/README.md) | Done after the main test: how many feet of whole new boards you would buy, against cutting the usual truss longest boards first |
| [docs/CREDITS.md](docs/CREDITS.md) | Credits and AI use |
| `data/` | The piles, the 288 shapes, the force in every piece, one result per pile |
| `results/` | Averages, 95% intervals and the agreement check |
| `check/` | The second program (Python and C) |
| `scripts/`, `engine/` | What made the numbers, and the copy of the app's engine it used |

Commands to make it all again are at the bottom of [docs/DATASET.md](docs/DATASET.md). Run them from this folder. Large working files (`results/parts/`) are left out; the scripts make them again.

The PyNite and anaStruct check has its own commands, at the bottom of [its page](second-solver/README.md). Run those from inside `second-solver/`, with `APP=../..`. They write over the result files there. `edges.json` will always differ a little, because it holds the run time, and because the app now reads `8½` and asks about `8 ft, 3 in`.

## Are these the original files?
They are copied from my benchmark repo. `node open-data/copies.mjs`, run from the top of this repo, checks each file against the SHA-256 list in `COPIES.json`. Three changes were made on purpose: the licence line in `docs/DATASET.md`, a dated note at the bottom of `docs/PREREG.md`, and a dated note in `second-solver/README.md`. The plan itself is unchanged.

## Licence
- **Code** (`check/`, `scripts/`, `engine/`, the scripts in `second-solver/`, `copies.mjs`): [MIT](LICENSE-CODE.txt).
- **Data and its pages** (`data/`, `results/`, `docs/`, the results and page in `second-solver/`): [CC BY 4.0](LICENSE-DATA.txt). Please say that the piles are computer-made.

These shapes are design sketches, not permits. Joints, wind, uplift and snow drift are not checked.
