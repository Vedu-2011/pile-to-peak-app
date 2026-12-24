// The JavaScript side. Uses the frozen engine copy and the app's own lib/shop.ts. From open-data/: node impact/run.mjs
// Writes impact/ways.json: for every pile and way, the new pieces (inches), feet bought, and the matching for check.py.
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { allShapes, checkShape, design, fink, matchBoards, needsOf } from "../engine/engine.mjs";
import { byHand, feetBought, toBuy } from "../../lib/shop.ts";
const load = { psf: 35, spacingIn: 24 }, cut = { maxPieces: 2, kerfIn: 0.125 };
const best = JSON.parse(readFileSync("results/summary.json")).types;
const shapes = allShapes(192).filter((s) => checkShape(s, load).ok), usual = needsOf(fink(192, 5), 3);
const byId = new Map(shapes.map((s) => [s.id, s])), [head, ...rows] = readFileSync("data/results.csv", "utf8").trim().split(/\r?\n/).map((r) => r.split(","));
const picked = new Map(rows.map((r) => [`${r[head.indexOf("type")]} ${r[head.indexOf("pile")]}`, r[head.indexOf("shape_picked")]]));
const seen = new Map();
const buy = (cuts) => { const k = cuts.join(); if (!seen.has(k)) seen.set(k, feetBought(toBuy(cuts, cut.kerfIn))); return seen.get(k); };
const way = (fills) => {
  const fresh = fills.filter((f) => !f.boardId).map((f) => f.cutIn);
  return { need: fills.map((f) => f.cutIn), from: fills.map((f) => (f.boardId ? +f.boardId.slice(1) : -1)), newIn: fresh.reduce((a, b) => a + b, 0), buyFt: buy(fresh) };
};
const out = {}, t0 = Date.now();
for (const line of readFileSync("data/piles.csv", "utf8").trim().split(/\r?\n/).slice(1)) {
  const [t, pile, ls] = line.split(","), boards = ls.split(" ").map((x, k) => ({ id: `B${k}`, lengthIn: +x }));
  // The published results already name the shape the app picks, so match the pile to that one. Every 50th pile, search them all again.
  const shape = byId.get(picked.get(`${t} ${pile}`)), app = matchBoards(boards, needsOf(shape, 3), cut).fills;
  if (+pile % 50 === 0) {
    const d = design({ boards, spanIn: 192, load, cut, trimIn: 3, shapes });
    if (d.shape?.id !== shape.id || !isDeepStrictEqual(d.match.fills, app)) throw new Error(`${t} ${pile}: a full search picks something else`);
  }
  const none = (needs) => needs.map((n) => ({ ...n, boardId: null }));
  (out[t] ??= []).push({ pile: +pile, shape: shape.id, allNew: way(none(usual)), longest: way(byHand(boards, usual, cut, "longest")), closest: way(byHand(boards, usual, cut, "closest")),
    fixed: way(matchBoards(boards, needsOf(shapes.find((s) => s.id === best[t].best_fixed_shape), 3), cut).fills),
    app: way(app) });
  if (+pile === 999) console.log(t, ((Date.now() - t0) / 1000).toFixed(0) + " s");
}
writeFileSync("impact/ways.json", JSON.stringify(out));
