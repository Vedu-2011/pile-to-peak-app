// Makes the link picture and the phone icon from the built site. node scripts/share-pictures.mjs [base url]
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const url = process.argv[2] ?? "http://localhost:3170";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(url);
await p.addStyleTag({ content: `.bar nav, .hero .go, .sketchy { display: none !important; } .page { padding: 0 48px !important; }
  .hero { min-height: 0 !important; height: 578px; justify-content: space-between !important; padding: 0 0 30px !important; gap: 0 !important; }
  .hero h1 { font-size: 132px !important; padding: 0 !important; } .what { display: none; } .ready svg { max-height: 330px !important; }` });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: "app/opengraph-image.png" });
await p.setViewportSize({ width: 180, height: 180 });
await p.setContent(`<body style="margin:0">${readFileSync("app/icon.svg", "utf8").replace("<svg ", '<svg width="180" height="180" ').replace('rx="12"', "")}`);
await p.screenshot({ path: "app/apple-icon.png" });
await b.close();
