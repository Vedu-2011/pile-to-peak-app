// The app's own engine on the same piles. Usage: node scripts/3_engine.mjs <worker> <workers>
// Works in parts of 250 piles; finished parts are kept, so it can resume.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { allShapes, checkShape, design, fink, matchBoards, needsOf } from "../engine/engine.mjs";
const [me, of] = process.argv.slice(2).map(Number);
const pauseFile = `${process.env.HOME}/Hackathons/_coord/CONTROL.md`; // only on my own Macs
const load = { psf: 35, spacingIn: 24 }, cut = { maxPieces: 2, kerfIn: 0.125 };
const best = JSON.parse(readFileSync("results/parts/best-fixed.json")); // method 2's shape per type
const shapes = allShapes(192).filter((s) => checkShape(s, load).ok);
const plan = fink(192, 5), planNeeds = needsOf(plan, 3);

// Method 1, written again on purpose so it can be compared with check/match.c.
function firstFit(boards) {
  const pile = boards.map((b) => ({ left: b.lengthIn, pieces: 0 }));
  let fresh = 0;
  for (const { cutIn } of [...planNeeds].sort((a, b) => b.cutIn - a.cutIn)) {
    const b = pile.find((p) => p.pieces < cut.maxPieces && cutIn + (p.pieces ? cut.kerfIn : 0) <= p.left + 1e-9);
    if (!b) { fresh += cutIn; continue; }
    b.left -= cutIn + (b.pieces ? cut.kerfIn : 0); b.pieces++;
  }
  return fresh;
}

const rows = readFileSync("data/piles.csv", "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
const jobs = [...new Set(rows.map((r) => r[0]))].flatMap((t) => [0, 250, 500, 750].map((from) => ({ t, from })));
for (const [i, { t, from }] of jobs.entries()) {
  const out = `results/parts/engine-${t}-${from}.json`;
  if (i % of !== me || existsSync(out)) continue;
  if (existsSync(pauseFile) && readFileSync(pauseFile, "utf8").startsWith("STATE: PAUSE")) { console.log("paused"); break; }
  const fixed = needsOf(shapes.find((s) => s.id === best[t]), 3);
  const res = rows.filter((r) => r[0] === t && +r[1] >= from && +r[1] < from + 250).map(([, pile, ls]) => {
    const boards = ls.split(" ").map((x, k) => ({ id: `B${k}`, lengthIn: +x }));
    const d = design({ boards, spanIn: 192, load, cut, trimIn: 3, shapes });
    return { pile: +pile, first: firstFit(boards), fixed: matchBoards(boards, fixed, cut).newIn, fink: matchBoards(boards, planNeeds, cut).newIn,
      picks: d.kind === "roof" ? d.match.newIn : d.missing.reduce((a, m) => a + m.cutIn, 0), kind: d.kind === "roof" ? "roof" : d.reason, shape: d.shape?.id ?? "" };
  });
  writeFileSync(out + ".tmp", JSON.stringify(res)); renameSync(out + ".tmp", out);
}
