# How much new wood would you have to buy? The plan, written before the run
Written Thu Dec 24, 2026 (PT), before any number in this folder was worked out. Later changes go under "Changes" at the bottom, never by editing the plan.

## What I already knew (not a blind plan)
- The main benchmark is done. For ten boards, average new wood by the piece is 8.32 ft (normal plan), 1.71 ft (best fixed shape) and 1.04 ft (the pile picks). So I already know the app will beat a plain builder on ten boards. I do not know by how much once whole boards are bought.
- From 12 or 16 boards up, there is little new wood left to save. I expect no help there.
- The app picks the least new wood **by the piece**. It does not try to buy fewer boards. So it can lose on the new measure, and I will count how often it does.

## Question
A person has a pile of old 2x4s and needs one 16 ft roof truss. How many feet of NEW 2x4 do they have to **buy at a shop**, with each way of working?

## Same as the main benchmark
The same 10 pile types and the same 1,000 frozen piles each (`data/piles.csv`), 16 ft span, 24 in apart, 35 lb per sq ft, the same board checks, 3 in trim on each piece, at most 2 pieces from one old board, 1/8 in lost per cut.

## Ways of working
1. **All new.** The usual Fink truss (`fink-p5-t50-b33`), every piece from new boards. The pile is not used.
2. **Longest first.** The plain way. The same Fink. Take the pieces longest first. Cut each from the old board with the most length left, if it fits. If it doesn't fit, that piece is new.
3. **Closest fit.** A more careful builder. The same, but cut each piece from the old board with the least length left that still fits.
4. **Best fixed shape.** The one shape that did best over all the piles of that type in the main benchmark (chosen with hindsight, in its favour), with perfect matching.
5. **The app.** What the app's own engine answers for that pile: its shape and its matching.

Ties between boards of equal length go to the one that comes first in the pile.

## The new measure: feet bought
- Shop lengths: 8, 10, 12, 14 and 16 ft. This is my assumption about a usual lumber yard.
- The new pieces are cut from new boards. A new board may give any number of pieces, 1/8 in lost between two pieces.
- Feet bought = the least total length of shop boards that gives all the new pieces. Exact, not a rule of thumb. All five ways get this same perfect shopper.
- Feet by the piece (the old measure) is reported beside it.

## Main number and target
- **Main number:** ten boards of 2 to 10 ft (`n10`), average feet bought, longest first against the app.
- **Target:** the app buys **at most half as much**: the saving is 50% or more, and the low end of its 95% interval is also 50% or more. If not, I say it missed.
- It must never be shown without the best fixed shape beside it. If the app does not beat the best fixed shape on feet bought (low end of the interval above 0), I say that too.

## Also reported, whatever it shows
- All ten types, all five ways: average, 95% interval, and the middle 80% of piles (10th to 90th percentile).
- For each type, how many of the 1,000 piles buy less, the same, and **more** with the app than with longest first, closest fit and best fixed shape.
- "No real help" for a type means the app saves under 0.5 ft bought per truss on average against longest first.
- Intervals: percentile bootstrap over piles, 10,000 resamples, seed 20261226. The best fixed shape is not chosen again inside a resample.

## Carbon
Only one published factor: the 2020 industry average for North American softwood lumber, 63.12 kg CO2e per cubic metre, cradle to gate ([American Wood Council and Canadian Wood Council EPD, Table 9](https://awc.org/wp-content/uploads/2021/11/AWC_EPD_NorthAmericanSoftwoodLumber_20200605.pdf)). A 2x4 is 1.5 by 3.5 in, so 1 ft is 0.00103 cubic metres and about 0.065 kg. I expect a small number and will say it is small. It leaves out carbon stored in the wood, taking the old building apart, hauling, metal plates and what else would have happened to the old boards.

## Check
Two programs. One in JavaScript uses the app's engine. One in Python does not: it works out longest first, closest fit and the shopping on its own, and checks that every matching the engine gave is allowed and needs the least new wood. They must agree on every pile within 0.001 ft. If they don't, I fix the bug, run again, and keep both sets of numbers under "Changes".

## What this cannot show
Real piles, real shopping, or a roof that may be built. One truss is not a roof: over many trusses, offcuts of new boards get used up, so the gap in feet bought would move towards the gap by the piece. The usual Fink here has a 5-in-12 slope and the other ways may pick another slope.

## Changes
Dec 24, 10:29 AM PT, before any result was seen: the first run was stopped because it was too slow. It searched all the shapes again for every pile. The published results already name the shape the app picks for each pile, so the program now matches the pile to that shape, and repeats the full search on every 50th pile (200 in all) to check. The ways, the measure and the target did not change.
