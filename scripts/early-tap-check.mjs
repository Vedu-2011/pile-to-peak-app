// Slow-line check: node scripts/early-tap-check.mjs <before url> <after url> <picture folder>
// Taps the main button as soon as it shows, on a slowed line and processor, then compares first-screen pictures.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const [before, after, dir] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
async function tap(url) {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, hasTouch: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto(url, { waitUntil: "commit" });
  const go = page.getByRole("button", { name: /^Build a roof/ });
  await go.waitFor();
  const t0 = Date.now();
  await go.tap();
  const ready = await page.evaluate(() => Object.keys(document.querySelector(".go") ?? {}).some((k) => k.startsWith("__react")));
  const ok = await page.locator('.screen [data-testid="truss"]').waitFor({ timeout: 15_000 }).then(() => true, () => false);
  const out = { codeReadyAtTap: ready, roof: ok, ms: Date.now() - t0 };
  await page.close();
  return out;
}
const taps = async (url) => { const all = []; for (let i = 0; i < 2; i++) all.push(await tap(url)); return all; };
const [b, a] = [await taps(before), await taps(after)];
console.log("before", JSON.stringify(b), "\nafter ", JSON.stringify(a));
for (const [width, height] of [[375, 667], [375, 812], [1440, 900], [1920, 1080]]) {
  const shots = [];
  for (const [name, url] of [["before", before], ["after", after]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const png = await page.screenshot();
    writeFileSync(`${dir}/${name}-${width}x${height}.png`, png);
    shots.push(png);
    await page.close();
  }
  console.log(`${width}x${height}`, shots[0].equals(shots[1]) ? "identical" : "DIFFERENT");
}
await browser.close();
