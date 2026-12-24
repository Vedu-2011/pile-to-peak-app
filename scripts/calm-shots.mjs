// Old next to new. node scripts/calm-shots.mjs <old url> <new url> <out dir> [375|1440]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const [oldUrl, newUrl, out, only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
for (const [w, h] of [[375, 812], [1440, 900]].filter(([w]) => !only || only === String(w))) {
  const shots = {};
  for (const [side, url] of [["old", oldUrl], ["new", newUrl]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }), s = (shots[side] = {});
    const snap = async (name, o = {}) => { s[name] = await p.screenshot({ type: "png", ...o }); };
    const open = async (path) => { await p.goto(url + path); await p.evaluate(() => document.fonts.ready); };
    await open("/"); await snap("home");
    await p.getByRole("button", { name: /^Build a roof/ }).click();
    await p.locator('#result[data-up="true"]').waitFor(); await snap("result", { fullPage: true });
    // Two seconds after the roof stands, nothing may still be moving.
    const a = await p.screenshot({ type: "png" }); await p.waitForTimeout(2000);
    console.log(w, side, "still after landing:", a.equals(await p.screenshot({ type: "png" })), "running animations:", await p.evaluate(() => document.getAnimations().length));
    await open("/results/"); await snap("results", { fullPage: true });
    await open("/maths/"); await snap("maths", { fullPage: true });
    await open("/nope/"); await snap("404");
    await p.close();
  }
  for (const n of Object.keys(shots.old)) {
    const same = shots.old[n].equals(shots.new[n]);
    console.log(w, n, same ? "identical" : "changed");
    if (same && n !== "home") continue;
    const p = await b.newPage({ viewport: { width: w * 2 + 24, height: 800 } });
    await p.setContent(`<body style="margin:0;display:flex;gap:24px;background:#111;align-items:start">${["old", "new"].map((k) => `<img width="${w}" src="data:image/png;base64,${shots[k][n].toString("base64")}">`).join("")}`);
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${out}/${w}-${n}-old-new.jpg`, type: "jpeg", quality: 82, fullPage: true });
    await p.close();
  }
}
await b.close();
