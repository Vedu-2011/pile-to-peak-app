// Screenshots and one-tap frames. node scripts/look.mjs <out dir> [base url]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const out = process.argv[2], url = process.argv[3] ?? "http://localhost:3170";
const only = process.argv[4];
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
for (const [w, h] of [[375, 812], [1440, 900]]) {
  if (only && only !== String(w)) continue;
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 });
  const snap = (name, full) => p.screenshot({ path: `${out}/${w}-${name}.jpg`, type: "jpeg", quality: 82, fullPage: !!full });
  await p.goto(url); await p.waitForTimeout(700); await snap("home"); await snap("home-full", true);
  await p.getByRole("button", { name: /^Build a roof/ }).click();
  await p.waitForTimeout(350); await snap("fly1"); await p.waitForTimeout(500); await snap("fly2");
  await p.waitForTimeout(4000); await snap("result"); await snap("result-full", true);
  await p.getByRole("button", { name: /^Take out board A/ }).click(); await p.waitForTimeout(4000); await snap("out-full", true);
  await p.goto(`${url}/?span=16&b=A20`); await p.getByRole("button", { name: /^Build a roof/ }).click(); await p.waitForTimeout(2500); await snap("cant");
  for (const r of ["results", "maths"]) {
    await p.goto(`${url}/${r}/`); await p.waitForTimeout(600); await snap(r);
    const H = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < H; y += h) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(120); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200); await snap(`${r}-full`, true);
  }
  await p.close();
}
const p = await b.newPage({ viewport: { width: 1000, height: 900 } });
if (!only) { await p.goto(url); await p.getByRole("button", { name: /^Build a roof/ }).click(); await p.waitForTimeout(3500);
await p.pdf({ path: `${out}/print.pdf`, format: "Letter" }); }
await b.close();
