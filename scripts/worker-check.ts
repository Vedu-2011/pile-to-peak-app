// Does the web worker give exactly the engine's answer on every test pile?
// Build and serve first (npm run build && npm start), then: npx tsx scripts/worker-check.ts [part] [parts]
// It opens the built page, takes the page's own worker file, and sends it all 10,000 benchmark piles, the 200
// check cases at their own widths, and the old-wood-only setting. Each answer is compared whole with lib/design.ts here,
// and the 10,000 with the shape and new wood published in open-data/data/results.csv.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { chromium } from "@playwright/test";
import { design } from "../lib/design";
import type { DesignInput, DesignResult } from "../lib/types";

const [part = 0, parts = 1] = process.argv.slice(2).map(Number);
const csv = (f: string) => readFileSync(`open-data/data/${f}`, "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
const published = csv("results.csv"), piles = csv("piles.csv");
const name = (_: unknown, k: number) => ({ id: `B${k}` });
const jobs: { input: DesignInput; row?: string[] }[] = piles.map(([type, n, ls], i) => {
  if (published[i]![0] !== type || published[i]![1] !== n) throw new Error("piles.csv and results.csv are out of step");
  return { input: { boards: ls!.split(" ").map((x, k) => ({ ...name(x, k), lengthIn: Number(x) })), spanIn: 192 }, row: published[i] };
});
for (const c of JSON.parse(readFileSync("open-data/results/agree-cases.json", "utf8"))) {
  const boards = c.boards.map((lengthIn: number, k: number) => ({ ...name(0, k), lengthIn }));
  jobs.push({ input: { boards, spanIn: c.spanIn, load: { psf: c.psf, spacingIn: c.spacingIn }, cut: { maxPieces: c.maxPieces, kerfIn: c.kerfIn } } });
  jobs.push({ input: { boards, spanIn: c.spanIn, maxNewIn: 0 } });
}
const mine = jobs.filter((_, i) => i % parts === part);
if (!mine.length) throw new Error("Nothing to check. Parts count from 0: 0 2 and 1 2 are the two halves.");

const browser = await chromium.launch(), page = await browser.newPage();
await page.addInitScript(() => {
  const Real = Worker;
  window.Worker = class extends Real { constructor(u: string | URL, o?: WorkerOptions) { super(u, o); Object.assign(window, { made: [String(u), o] }); } } as typeof Worker;
});
await page.goto(process.env.BASE_URL ?? "http://localhost:3170/");
await page.waitForFunction(() => "made" in window);

let bad = 0, roofs = 0, done = 0;
for (let at = 0; at < mine.length; at += 100) {
  const some = mine.slice(at, at + 100);
  const got: DesignResult[] = await page.evaluate((inputs) => new Promise((ok, no) => {
    const w = window as unknown as { made: [string, WorkerOptions]; mine?: Worker }, out: DesignResult[] = [];
    const worker = (w.mine ??= new Worker(...w.made));
    worker.onerror = (e) => no(new Error(e.message));
    worker.onmessage = (e) => { out.push(e.data); if (out.length === inputs.length) ok(out); };
    for (const i of inputs) worker.postMessage(i);
  }), some.map((j) => j.input));
  some.forEach(({ input, row }, i) => {
    const g = got[i]!;
    const same = isDeepStrictEqual(g, design(input));
    const newIn = g.kind === "roof" ? g.match.newIn : g.missing.reduce((t, m) => t + m.cutIn, 0);
    // The CSV leaves the shape out when the answer is "can't", and rounds feet to 4 places.
    const asPublished = !row || (Math.abs(newIn / 12 - Number(row[4])) < 0.000051 && (g.kind !== "roof" || g.shape.id === row[6]));
    if (!same || !asPublished) { bad++; if (bad < 6) console.log("DIFFERENT", JSON.stringify(input), row?.join()); }
    if (g.kind === "roof") roofs++;
    done++;
  });
}
await browser.close();
console.log(`part ${part} of ${parts}: ${done} searches, ${roofs} roofs, ${done - roofs} can't, ${bad} different`);
process.exit(bad ? 1 : 0);
