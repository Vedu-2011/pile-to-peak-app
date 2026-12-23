# Pile to Peak
**Old boards pick the roof.** Type the lengths of your old 2x4s. The app picks the roof truss that needs the least new wood, shows which board goes where, and prints a cut list with board labels.

A design sketch, not a permit. Joints, wind, uplift and snow drift are not checked. Take it to your plan reviewer or an engineer.

## How it works
1. Draws 288 truss shapes at the width you pick.
2. Works out the push or pull in every board (`lib/solve.ts`).
3. Drops shapes where a board would be overworked (`lib/check.ts`).
4. Matches pieces to old boards, up to two pieces per board, with the least new wood (`lib/match.ts`).
5. If the pile can't do it, says so and names the missing board.

Everything runs in your browser. No account, no server, no AI model.

## Run it
```
npm install
npm run build && npm start   # http://localhost:3170
npm test                     # the maths
npm run lint                 # code style
npm run e2e                  # the screens: phone, laptop, projector
```
The engine is described in `docs/ENGINE.md`. Sources, licences and AI use are in `docs/CREDITS.md`.
