// Screenshots and frames of the build. node scripts/look.mjs <out dir> [base url] [375|1440]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const [out, url = "http://localhost:3170", only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const start = (p) => p.getByRole("button", { name: /^Build a roof/ }).click();
const still = async (p) => { let was; for (;;) { const now = await p.evaluate(() => [...document.querySelectorAll(".screen .truss g")].map((g) => g.getAttribute("transform")).join() + document.querySelector("#result")?.getAttribute("aria-busy")); if (now === was && now.endsWith("false")) return; was = now; await p.waitForTimeout(150); } };
const look = async (w, h) => {
  const open = () => b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 });
  const snap = (p, name, full) => p.screenshot({ path: `${out}/${w}-${name}.jpg`, type: "jpeg", quality: 82, fullPage: !!full });
  const p = await open();
  await p.goto(url); await p.evaluate(() => document.fonts.ready); await snap(p, "home"); await snap(p, "home-full", true);
  await start(p); await p.waitForSelector("#result");
  for (const n of [1, 2, 3, 4]) { await snap(p, `fly${n}`); await p.waitForTimeout(250); }
  await still(p); await snap(p, "result"); await snap(p, "result-full", true);
  await p.getByRole("button", { name: /^Take out board A/ }).click(); await still(p); await snap(p, "out-full", true);
  await p.goto(`${url}/?span=16&b=A20`); await start(p); await p.waitForSelector("[data-testid=cant]"); await snap(p, "cant"); await snap(p, "cant-full", true);
  for (const r of ["results", "maths", "nope"]) { await p.goto(`${url}/${r}/`); await p.evaluate(() => document.fonts.ready); await snap(p, r); if (r !== "nope") await snap(p, `${r}-full`, true); }
  await p.close();
};
const paper = async () => {
  const p = await b.newPage({ viewport: { width: 1000, height: 900 } });
  await p.goto(url); await start(p); await p.waitForSelector("#result"); await still(p);
  await p.pdf({ path: `${out}/print.pdf`, format: "Letter" });
};
await Promise.all([[375, 812], [1440, 900]].filter(([w]) => !only || only === String(w)).map((s) => look(...s)).concat(only ? [] : paper()));
await b.close();
