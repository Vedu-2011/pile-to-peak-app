// Edge cases, asked of the app's own code (parts/../app-lib.mjs from step 1). Writes parts/edges.json for 5_edges.py.
import { writeFileSync } from "node:fs";
import * as L from "./app-lib.mjs";
let x = 77; const roll = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32), pick = (a) => a[Math.floor(roll() * a.length)];
const out = {}, fails = [];
const say = (name, ok, more) => { (out[name] ??= { tried: 0, wrong: 0, first: [] }).tried++; if (!ok) { out[name].wrong++; if (out[name].first.length < 5) out[name].first.push(more); } };

// 1. Inch fractions. Every eighth from 6 to 240 in, written seven ways, must come back as the same length.
const FR = ["", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8"];
for (let e = 48; e <= 1920; e++) {
  const inches = e / 8, ft = Math.floor(e / 96), rest = e - ft * 96, whole = Math.floor(rest / 8), f = FR[rest % 8];
  const mixed = [whole || !f ? whole : "", f].filter((t) => t !== "").join(" "), all = [Math.floor(e / 8), f].filter(Boolean).join(" ");
  const ways = [`${all} in`, `${all}"`, `${inches} in`, L.feetInches(inches), all.replace(" ", "-") + " in", ...(ft ? [`${ft} ft ${mixed} in`, `${ft}'-${mixed}"`, `${ft}’ ${mixed}”`] : [])];
  for (const w of ways) { const r = L.readLengths(w); say("eighths read back exactly", r.inches.length === 1 && r.inches[0] === inches && !r.bad.length, [w, inches, r]); }
  // Sixteenths must round down, never up.
  const s = L.readLengths(`${inches + 1 / 16} in`); if (e < 1920) say("sixteenths round down", s.inches[0] === inches, [inches + 1 / 16, s]);
}
out.typed = ["8½", "8 ½ in", "3ft4", "3 ft 11 15/16 in", "3 ft 12 in", "42 1/2", "11 1/2", "8 ft, 3 in", "8,5", "2.44 m", "8/2", "7 8/8", "5 15/16 in", "6 in", "20 ft", "20 ft 1/8 in", "1 1/2 ft 3 in", "7 ft 6¾ in", "8 1/2'", "8 foot 6", "3 ft 4 in x 2", "2 x 8 ft", "8 ft 1/0 in", "1e3"]
  .map((t) => ({ t, ...L.readLengths(t), says: L.readLengths(t).bad.map(L.whyNot) }));

// 2. Zero-force and nearly idle pieces, all widths.
const spans = Array.from({ length: 13 }, (_, i) => 96 + 12 * i), sets = {};
out.idle = {}; out.slenderIdle = [];
for (const s of spans) sets[s] = L.allShapes(s).map((shape) => ({ shape, check: L.checkShape(shape, L.DEFAULT_LOAD), needs: L.needsOf(shape) }));
for (const s of spans) for (const { shape, check } of sets[s]) for (const b of check.bars) if (Math.abs(b.forceLb) < 1) {
  const k = `${shape.family} ${b.barId}`, label = `${L.jobInWords(b)} | governs ${b.governs} | ${L.percent(b.use)}`;
  (out.idle[k] ??= {})[label] = (out.idle[k][label] ?? 0) + 1;
  say("idle pieces pass", b.ok, [s, shape.id, b]);
  if (b.lengthIn / 1.5 > 50) out.slenderIdle.push(`${s / 12} ft ${shape.id}: ${(b.lengthIn / 1.5).toFixed(1)}, shape ${check.ok ? "passes" : "fails"}`);
}

// 3. Very short boards, saw-cut widths and piles that can't. design() is checked against a second matcher in 5_edges.py.
const passing = Object.fromEntries(spans.map((s) => [s, sets[s].filter((c) => c.check.ok)]));
out.shortestPieceIn = Object.fromEntries(spans.map((s) => [s / 12, +Math.min(...passing[s].flatMap((c) => c.needs.map((n) => n.cutIn))).toFixed(3)]));
out.passing = Object.fromEntries(spans.map((s) => [s / 12, passing[s].length]));
const piles = [], add = (why, span, boards, old = false) => piles.push({ why, span, boards, old });
for (const s of spans) {
  const short = Math.min(...passing[s].flatMap((c) => c.needs.map((n) => n.cutIn)));
  add("empty", s, []); add("one 6 in board", s, [6]); add("26 boards of 6 in", s, Array(26).fill(6));
  add("ten boards just too short", s, Array(10).fill(Math.floor(short * 8) / 8)); add("ten boards just long enough", s, Array(10).fill(Math.ceil(short * 8) / 8));
  add("ten boards of 12 in", s, Array(10).fill(12)); add("ten boards of 20 in", s, Array(10).fill(20)); add("one 20 ft board", s, [240]); add("26 boards of 20 ft", s, Array(26).fill(240));
  for (const old of [false, true]) for (let i = 0; i < 2; i++) add("random, some very short", s, Array.from({ length: 3 + Math.floor(roll() * 10) }, () => Math.round((6 + roll() * 90) * 8) / 8), old);
}
// Boards made to hold exactly two pieces of a real shape plus the 1/8 in cut, then nudged.
for (const nudge of [0, 0.001, -0.001, -1 / 16, -1 / 8, 1 / 8]) for (let i = 0; i < 45; i++) {
  const s = spans[i % 13], left = [...pick(passing[s]).needs.map((n) => n.cutIn)], boards = [];
  while (left.length) { const a = left.splice(Math.floor(roll() * left.length), 1)[0], b = left.length ? left.splice(Math.floor(roll() * left.length), 1)[0] : null;
    boards.push(b === null ? a : a + b + 0.125 + nudge); }
  add(`two pieces and a cut, ${nudge} in`, s, boards, i % 2 === 0);
}
out.minutes = Date.now();
out.piles = piles.map((p) => {
  const boards = p.boards.map((lengthIn, i) => ({ id: `B${i}`, lengthIn })), maxNewIn = p.old ? 0 : undefined;
  const r = L.design({ boards, spanIn: p.span, maxNewIn });
  const o = { ...p, kind: r.kind, reason: r.reason, shape: r.shape?.id, newIn: r.kind === "roof" ? r.match.newIn : r.missing.reduce((t, m) => t + m.cutIn, 0),
    pieces: r.kind === "roof" ? L.piecesOf(r).map((q) => ({ boardId: q.boardId, cutIn: q.cutIn, startIn: q.startIn })) : null, printed: r.kind === "roof" ? L.piecesOf(r).map((q) => L.feetInches(q.cutIn)) : null };
  // The button "I found them, add them": whole inches, rounded up. After it, nothing new may be needed.
  if (r.kind === "cant" && r.missing.length && boards.length + r.missing.length <= L.MAX_BOARDS) {
    const again = L.design({ boards: [...boards, ...r.missing.map((m, i) => ({ id: `X${i}`, lengthIn: Math.ceil(m.cutIn - 1e-6) }))], spanIn: p.span, maxNewIn });
    say("after 'add them', the pile makes the truss", again.kind === "roof" && again.match.newIn < 1e-6, [p.why, p.span, p.boards, again.kind]);
  }
  return o;
});
out.seconds = (Date.now() - out.minutes) / 1000; delete out.minutes;
out.shapesBySpan = Object.fromEntries(spans.map((s) => [s, passing[s].map((c) => c.needs.map((n) => n.cutIn))]));
writeFileSync("parts/edges.json", JSON.stringify(out));
const { piles: _p, shapesBySpan: _s, ...show } = out; console.log(JSON.stringify(show, null, 1));
