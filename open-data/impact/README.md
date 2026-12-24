# How much new wood do you have to buy?
**For ten old boards and one 16 ft truss: 11.2 ft cutting the usual truss longest boards first, 8.1 ft taking the closest fit each time, 2.4 ft with the best fixed shape, 1.6 ft with the app.** Averages over 1,000 computer-made piles. The app buys 86% less than longest first (95% interval 84% to 87%). The target, written down before the run, was at least half less. It was met.

Most of that is not the pile picking its shape. It is a better shape and better matching: one good fixed shape gets from 11.2 to 2.4 ft by itself. Letting each pile pick saves another 0.8 ft (0.6 to 0.9), and on 860 of the 1,000 piles it saves nothing.

Feet of whole new 2x4s bought, on average. Shop boards are 8, 10, 12, 14 or 16 ft. All from new boards, the truss takes 50 ft.

| Old boards | Longest first | Closest fit | Best fixed shape | The app | Saved against longest first, middle 8 piles in 10 |
|---|---|---|---|---|---|
| 4, 2 to 10 ft | 32.0 | 31.9 | 26.1 | 25.3 | 6.7 ft (4 to 10) |
| 6, 2 to 10 ft | 24.5 | 23.2 | 15.7 | 14.6 | 10.0 ft (6 to 14) |
| 8, 2 to 10 ft | 17.0 | 14.0 | 6.8 | 5.7 | 11.4 ft (6 to 16) |
| 10, 2 to 10 ft | 11.2 | 8.1 | 2.4 | 1.6 | 9.6 ft (0 to 14) |
| 12, 2 to 10 ft | 5.7 | 3.3 | 0.4 | 0.3 | 5.5 ft (0 to 14) |
| 16, 2 to 10 ft | 0.8 | 0.4 | 0.0 | 0.0 | 0.8 ft (0 to 0) |
| 20, 2 to 10 ft | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 ft (0 to 0), no real help |
| 24, 2 to 10 ft | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 ft (0 to 0), no real help |
| 10, 4 to 8 ft | 6.3 | 3.8 | 0.2 | 0.1 | 6.2 ft (0 to 10) |
| 10, 6 to 9 ft | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 ft (0 to 0), no real help |

## Where it does not help
- 20 boards or more, or ten boards of 6 to 9 ft: the plain way already buys next to nothing.
- 16 boards: 0.8 ft on average, but 910 of 1,000 piles save nothing.
- 4 boards: the pile is too small. You still buy 25 ft.
- Against the best fixed shape, the app buys more on 28 of the 4-board piles and 6 of the 6-board piles. It picks the shape with the least new wood by the piece, and shops sell whole boards.

## Carbon
Small. The 9.6 ft saved on one truss is about 0.6 kg CO2e, at 63.12 kg per cubic metre ([softwood lumber EPD, 2020, Table 9](https://awc.org/wp-content/uploads/2021/11/AWC_EPD_NorthAmericanSoftwoodLumber_20200605.pdf)). What that leaves out is in the plan.

## Files
[PLAN.md](PLAN.md) was written and committed before the run. `run.mjs` uses the app's engine. `check.py` works out longest first, closest fit and the shopping again on its own, and checks every matching. They agreed on all 100,000 numbers. `results.json` holds the averages, `piles.csv` one row per pile.

From `open-data/`: `node impact/run.mjs` (Node 22.18 or newer), then `python3 impact/check.py` (numpy and a C compiler). The first writes `ways.json`, 10 MB, which is not in the repo.

One truss is not a roof, and the piles are not real ones. The usual truss has a 5-in-12 slope and the other shapes are often flatter, 4-in-12.
