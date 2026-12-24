// One picture: this app beside three winning sites and the house reference, at laptop and phone size.
// node scripts/side-by-side.mjs <folder with our pictures> <out file>
import { chromium } from "playwright";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";

const [ours, out] = process.argv.slice(2);
const win = "docs/look-craft/winners";
const juan = homedir() + "/Hackathons/_coord/design/juanmora";
const pic = (f) => (existsSync(f) ? '<img src="data:image/jpeg;base64,' + readFileSync(f).toString("base64") + '">' : "");
const cols = [
  ["Pile to Peak, result", ours + "/1440-result.jpg", ours + "/375-result.jpg"],
  ["Pile to Peak, first screen", ours + "/1440-home.jpg", ours + "/375-home.jpg"],
  ["Watersource", win + "/watersource-1440.jpg", win + "/watersource-375.jpg"],
  ["GhostTouch", win + "/ghosttouch-1440.jpg", win + "/ghosttouch-375.jpg"],
  ["AppealPath", win + "/appealpath-1440.jpg", win + "/appealpath-375.jpg"],
  ["juanmora, house reference", juan + "/scroll-00.jpg", win + "/juanmora-375.jpg"],
];
const css = "body{margin:24px;font:700 22px sans-serif;background:#ddd}main{display:grid;grid-template-columns:repeat(3,700px);gap:28px 24px}section{display:grid;grid-template-columns:518px 166px;gap:16px;align-items:start}p{grid-column:1/-1;margin:0}img{width:100%;display:block}";
const body = cols.map(([name, a, b]) => "<section><p>" + name + "</p>" + pic(a) + pic(b) + "</section>").join("");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2200, height: 900 } });
await page.setContent("<style>" + css + "</style><main>" + body + "</main>");
await page.screenshot({ path: out, fullPage: true });
await browser.close();
