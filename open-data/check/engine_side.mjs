// Runs the app's engine on the 200 cases and writes everything it says.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { allShapes, checkShape, design, leastNewIn, matchBoards, needsOf } from "../engine/engine.mjs";
// Usage: node check/engine_side.mjs <part> <parts>. Each case tries every 4th shape with the exact matcher, shifted
// case by case so every shape gets 50 turns; design() still searches all of them.
const [part, parts] = process.argv.slice(2).map(Number);
mkdirSync("results/parts", { recursive: true });
const shapes = {}, checks = {}, results = [];
for (const c of JSON.parse(readFileSync("results/agree-cases.json"))) {
  if (c.id % parts !== part) continue;
  const load = { psf: c.psf, spacingIn: c.spacingIn }, cut = { maxPieces: c.maxPieces, kerfIn: c.kerfIn };
  const S = (shapes[c.spanIn] ??= allShapes(c.spanIn));
  const K = (checks[[c.spanIn, c.psf, c.spacingIn]] ??= S.map((s) => checkShape(s, load)));
  const boards = c.boards.map((lengthIn, i) => ({ id: `B${i}`, lengthIn }));
  const floor = S.map((s) => leastNewIn(boards, needsOf(s, 3), cut));
  const each = S.map((s, i) => ((i + (c.id >> 2)) % 4 === c.id % 4 ? matchBoards(boards, needsOf(s, 3), cut).newIn : null));
  const d = design({ boards, spanIn: c.spanIn, load, cut, trimIn: 3 });
  const pick = S[c.id % S.length];
  results.push({ id: c.id, each, floor, kind: d.kind, reason: d.reason, passed: d.passed, shape: d.shape?.id, missing: d.missing,
    match: d.match, pick: c.id % S.length, pickMatch: matchBoards(boards, needsOf(pick, 3), cut) });
}
writeFileSync(`results/parts/agree-${part}.json`, JSON.stringify({ shapes, checks, results }));
