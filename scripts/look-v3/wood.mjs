// Draws the four see-through grain pictures laid over the wood colours: public/grain-1.webp to grain-4.webp.
// Run: node scripts/look-v3/wood.mjs
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
mkdirSync("public", { recursive: true });
const b = await chromium.launch(), p = await b.newPage();
for (const seed of [1, 2, 3, 4]) {
  const url = await p.evaluate((seed) => {
    const W = 1100, H = 70, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"), img = g.createImageData(W, H);
    const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
    const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v);
      return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - q) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * q; };
    const knots = Array.from({ length: 3 }, (_, k) => ({ x: 170 + k * 360 + hash(k, 9) * 220, y: 14 + hash(k, 5) * 42, r: 6 + hash(k, 3) * 6 }));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let d = 0, core = 0;
      for (const k of knots) { const dx = (x - k.x) / 3.4, dy = y - k.y, l = Math.hypot(dx, dy); d += Math.exp(-l / 15) * 5 * Math.sign(dy || 1); const s = Math.hypot((x - k.x) / 1.5, dy); core = Math.max(core, 1 - s / k.r); }
      const ring = (y - 35) * 0.12 + noise(x / 330, y / 60) * 5 + noise(x / 90, 7) * 0.5 - d;
      const line = Math.pow(0.5 + 0.5 * Math.sin(ring * 6.283), 3);
      const fibre = noise(x / 46, y * 0.9), pore = noise(x / 14, y * 1.7) > 0.86 ? 0.2 : 0;
      const stain = noise(x / 210 + 40, y / 90) ;
      let a = line * 0.3 + fibre * 0.2 + pore + Math.max(0, stain - 0.5) * 0.5;
      if (core > 0) a = Math.max(a, 0.35 + core * 0.55);
      const e = Math.min(y, H - 1 - y); if (e < 7) a += (7 - e) * 0.022;
      const i = (y * W + x) * 4; img.data[i] = 74; img.data[i + 1] = 32; img.data[i + 2] = 8; img.data[i + 3] = Math.min(235, a * 255);
    }
    g.putImageData(img, 0, 0);
    // Old nail holes, with the rust that runs from them.
    for (let k = 0; k < 7; k++) { const x = 40 + hash(k, 21) * (W - 80), y = 14 + hash(k, 22) * 42;
      g.fillStyle = "rgba(60,30,14,.35)"; g.beginPath(); g.ellipse(x + 5, y, 13, 3.4, 0, 0, 7); g.fill();
      g.fillStyle = "rgba(30,14,6,.9)"; g.beginPath(); g.arc(x, y, 3.1, 0, 7); g.fill(); }
    return c.toDataURL("image/webp", 0.6);
  }, seed);
  const buf = Buffer.from(url.split(",")[1], "base64"); writeFileSync(`public/grain-${seed}.webp`, buf); console.log(seed, buf.length);
}
await p.setContent(`<body style="margin:20px;background:#fff3e2">${[1, 2, 3, 4].map((s, i) => `<div style="margin:10px;width:${900 - i * 150}px;height:34px;background:linear-gradient(#fff5 0,#0000 20%,#0000 75%,#4a200855),url(data:image/webp;base64,${readFileSync(`public/grain-${s}.webp`).toString("base64")}) 0/auto 100%,${["#e2b478", "#d09a5e", "#b87a48", "#93502a"][i]};border-radius:2px;box-shadow:0 3px 5px #4a200855"></div>`).join("")}</body>`);
await p.setViewportSize({ width: 960, height: 220 }); await p.screenshot({ path: "/tmp/pp140-wood.png" });
await b.close();
