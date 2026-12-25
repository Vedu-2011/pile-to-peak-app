# Pile to Peak
**Old boards pick the roof.** Type the lengths of your old 2x4s. The app picks the roof truss that needs the least new wood, shows which board goes where, and prints a cut list with board labels.

![A pile of ten old boards turned into a 16 ft truss](docs/screenshots/screens/home-built-1440.jpg)

A design sketch, not a permit. Joints, wind, uplift and snow drift are not checked. Take it to your plan reviewer or an engineer.

## Try it
Open [the app](https://pile-to-peak.vercel.app) and tap **Build a roof from 10 old boards**. Then take out the longest board: the roof changes shape. Or empty the pile and type your own lengths.

## How it works
1. Draws 288 truss shapes at the width you pick.
2. Works out the push or pull in every board (`lib/solve.ts`).
3. Drops shapes where a board would be overworked (`lib/check.ts`).
4. Matches pieces to old boards, up to two pieces per board, with the least new wood (`lib/match.ts`).
5. If you allow old wood only and the pile can't do it, says so and names the missing boards.

Everything runs in your browser. The search runs in a web worker, so the page stays quick while it works. No account, no server, no AI model.

## Does it help?
**For ten old boards and one 16 ft truss, you buy 1.6 ft of new 2x4 on average, not 11.2 ft.** The 11.2 ft is the usual truss, cut longest boards first. Taking the closest fit each time gets to 8.1 ft, and one good fixed shape to 2.4 ft. From 20 boards up, it saves almost nothing. The plan was written before the run: [`open-data/impact/`](open-data/impact/README.md).

That counts whole boards from the shop. Counted by the piece:

I ran 1,000 **computer-made** piles of each of ten kinds through three methods. For ten boards of 2 to 10 ft and one 16 ft truss, the average new wood was:

| Normal plan | Best fixed shape | The pile picks (this app) |
|---|---|---|
| 8.32 ft | 1.71 ft | 1.04 ft |

Out of 100 of those piles, 26 needed no new wood with the normal plan, 75 with the best fixed shape and 82 when the pile picks.

The fair saving is the last step, 0.67 ft, and it is nothing on 77% of those piles. With 16 boards or more it saves almost nothing: under 0.1 ft, which I count as zero. The piles, the results, the test plan and a second program that checks the first are in [`open-data/`](open-data/README.md).

## What is where
| Folder | What it holds |
|---|---|
| `app/`, `components/` | The pages: builder, results, maths, privacy |
| `lib/` | The engine, described in [`docs/ENGINE.md`](docs/ENGINE.md) |
| `tests/` | Maths tests and browser tests |
| `open-data/` | The benchmark: piles, results, plan, second checker |
| [`docs/CREDITS.md`](docs/CREDITS.md) | Sources, licences and AI use |

## Run it
Needs Node.js 22 or newer.
```
npm install
npm run build && npm start   # http://localhost:3170
npm test                     # the maths
npm run lint                 # code style
npx playwright install chromium && npm run e2e   # the screens: phone, laptop, projector
node open-data/copies.mjs    # the open data is unchanged
npx tsx scripts/worker-check.ts   # with npm start running: the worker against all 10,000 piles, takes a while
```

Check the 82 yourself. This needs Python with NumPy, and a C compiler:
```
cd open-data && python3 scripts/slope.py
```
It takes about a minute. Look for `pile_picks` under `all_slopes`: 819 of 1,000 piles needed no new wood, which is the 82 in 100 above.

## Licence
Code: [MIT](LICENSE). Data and results in `open-data/`: [CC BY 4.0](open-data/LICENSE-DATA.txt). Fonts: SIL Open Font License.

I used Claude Code to write the code, tests and text. No AI model runs in the app or decides a result.
