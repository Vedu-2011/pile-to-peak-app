// Asks the app's own engine for everything the other solvers will be compared with. Changes nothing in the app.
// Usage: APP="<app folder>" node 1_app_side.mjs   (run npm install in the app first, for esbuild)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), APP = resolve(process.env.APP);
execFileSync(join(APP, "node_modules/.bin/esbuild"), ["--bundle", "--format=esm", "--platform=node", `--outfile=${join(HERE, "app-lib.mjs")}`, "--loader=ts", "--log-level=error"],
  { input: `export * from "./lib/index"; export * from "./lib/words"; export * from "./lib/lumber"; export * from "./lib/check"; export * from "./lib/design"; export * from "./lib/shapes"; export * from "./lib/match";`, cwd: APP });
const L = await import("./app-lib.mjs");
mkdirSync(join(HERE, "parts"), { recursive: true });
const load = L.DEFAULT_LOAD;

// Every shape at every width the app offers: 8 to 20 ft.
const shapes = [];
for (let span = L.MIN_SPAN_IN; span <= L.MAX_SPAN_IN; span += 12)
  for (const s of L.allShapes(span)) shapes.push({ span, shape: s, check: L.checkShape(s, load) });
writeFileSync(join(HERE, "parts/app-shapes.json"), JSON.stringify(shapes));

// 300 piles from the published data, 30 of each type, picked by a fixed seed. Plus the example pile.
let x = 20261223;
const roll = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const rows = readFileSync(join(HERE, "../data/piles.csv"), "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
const types = [...new Set(rows.map((r) => r[0]))], picked = [];
for (const t of types) {
  const pool = rows.filter((r) => r[0] === t);
  for (let i = 0; i < 30; i++) picked.push(...pool.splice(Math.floor(roll() * pool.length), 1));
}
const run = (type, pile, inches) => {
  const boards = inches.map((lengthIn, i) => ({ id: `B${i}`, lengthIn }));
  const r = L.design({ boards, spanIn: 192 });
  return { type, pile, boards: inches, kind: r.kind, reason: r.reason ?? null, shape: r.shape ?? null, check: r.check ?? null, newIn: r.match?.newIn ?? null,
    missing: r.missing ?? null, pieces: r.kind === "roof" ? L.piecesOf(r).map(({ barId, boardId, cutIn, startIn }) => ({ barId, boardId, cutIn, startIn })) : null };
};
const piles = [run("example", 0, L.EXAMPLE_IN), ...picked.map(([t, p, ls]) => run(t, +p, ls.split(" ").map(Number)))];
writeFileSync(join(HERE, "parts/app-piles.json"), JSON.stringify(piles));
console.log(shapes.length, "shapes,", piles.length, "piles,", piles.filter((p) => p.kind === "roof").length, "roofs");
