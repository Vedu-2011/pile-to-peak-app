// engine/lib/lumber.ts
var MANUAL = "https://owic.oregonstate.edu/sites/default/files/OR%20Lumber-grading-manual.pdf";
var COLUMN = "https://web.mst.edu/jthomas/classes/5260/problem/07/020/index.html";
var PORTLAND = "https://www.portland.gov/ppd/residential-permitting/news/2026/6/16/learn-more-about-using-salvaged-lumber-residential";
var SOURCES = { MANUAL, COLUMN, PORTLAND };
var DF_L_NO2_2X4 = {
  thickIn: 1.5,
  deepIn: 3.5,
  areaIn2: 5.25,
  /** Section modulus standing on edge: 1.5 x 3.5 x 3.5 / 6. */
  sectionIn3: 3.0625,
  bendPsi: 1350,
  pullPsi: 860,
  pushPsi: 1550,
  stiffPsi: 16e5,
  /**
   * Reduced stiffness for boards that bow. The official table for No. 2 was not reachable, so this is the
   * figure used in a Missouri S&T worked column problem for Douglas Fir-Larch.
   */
  bowStiffPsi: 58e4,
  /** Longest length-to-thickness ratio allowed for a pushed board. */
  maxSlender: 50,
  /** Column constant for sawn lumber. */
  c: 0.8
};
var DEFAULT_LOAD = { psf: 35, spacingIn: 24 };
var DEFAULT_CUT = { maxPieces: 2, kerfIn: 0.125 };
var DEFAULT_TRIM_IN = 3;
var MIN_SPAN_IN = 96;
var MAX_SPAN_IN = 240;

// engine/lib/shapes.ts
var PITCHES = [4, 5, 6, 7, 8, 9];
var pct = (n) => String(Math.round(n * 100));
function build(id, family, spanIn, pitch, joints, bars) {
  return {
    id,
    family,
    spanIn,
    pitch,
    riseIn: spanIn / 2 * (pitch / 12),
    joints: joints.map(([jid, x, y]) => ({ id: jid, x, y })),
    bars: bars.map(([a, b, role]) => ({ id: `${joints[a][0]}${joints[b][0]}`, a, b, role })),
    pin: 0,
    roller: 1
  };
}
function kingPost(spanIn, pitch) {
  const half = spanIn / 2, rise = half * pitch / 12;
  return build(
    `king-p${pitch}`,
    "king",
    spanIn,
    pitch,
    [["A", 0, 0], ["B", spanIn, 0], ["P", half, rise], ["M", half, 0]],
    [[0, 2, "top"], [2, 1, "top"], [0, 3, "bottom"], [3, 1, "bottom"], [3, 2, "web"]]
  );
}
function kingStruts(spanIn, pitch, left, right) {
  const half = spanIn / 2, rise = half * pitch / 12;
  return build(
    `king-struts-p${pitch}-l${pct(left)}-r${pct(right)}`,
    "king-struts",
    spanIn,
    pitch,
    [
      ["A", 0, 0],
      ["B", spanIn, 0],
      ["P", half, rise],
      ["M", half, 0],
      ["C", half * left, rise * left],
      ["D", spanIn - half * right, rise * right]
    ],
    [
      [0, 4, "top"],
      [4, 2, "top"],
      [2, 5, "top"],
      [5, 1, "top"],
      [0, 3, "bottom"],
      [3, 1, "bottom"],
      [3, 2, "web"],
      [4, 3, "web"],
      [5, 3, "web"]
    ]
  );
}
function sevenJoints(id, family, spanIn, pitch, up, e) {
  const half = spanIn / 2, rise = half * pitch / 12;
  return build(
    id,
    family,
    spanIn,
    pitch,
    [
      ["A", 0, 0],
      ["B", spanIn, 0],
      ["P", half, rise],
      ["C", half * up, rise * up],
      ["D", spanIn - half * up, rise * up],
      ["E", e, 0],
      ["F", spanIn - e, 0]
    ],
    [
      [0, 3, "top"],
      [3, 2, "top"],
      [2, 4, "top"],
      [4, 1, "top"],
      [0, 5, "bottom"],
      [5, 6, "bottom"],
      [6, 1, "bottom"],
      [3, 5, "web"],
      [5, 2, "web"],
      [2, 6, "web"],
      [6, 4, "web"]
    ]
  );
}
function queenPost(spanIn, pitch, up) {
  return sevenJoints(`queen-p${pitch}-t${pct(up)}`, "queen", spanIn, pitch, up, spanIn / 2 * up);
}
function fink(spanIn, pitch, up = 0.5, foot = 1 / 3) {
  return sevenJoints(`fink-p${pitch}-t${pct(up)}-b${pct(foot)}`, "fink", spanIn, pitch, up, spanIn * foot);
}
function allShapes(spanIn) {
  const out = [];
  const ups = [0.4, 0.45, 0.5, 0.55, 0.6];
  for (const p of PITCHES) {
    out.push(kingPost(spanIn, p));
    ups.forEach((l, i) => ups.slice(i).forEach((r) => out.push(kingStruts(spanIn, p, l, r))));
    for (const t of [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7]) out.push(queenPost(spanIn, p, t));
    for (const t of [0.4, 0.45, 0.5, 0.55, 0.6]) for (const b of [0.28, 0.3, 1 / 3, 0.36, 0.4]) out.push(fink(spanIn, p, t, b));
  }
  return out;
}
function barLength(s, bar) {
  const a = s.joints[bar.a], b = s.joints[bar.b];
  return Math.hypot(b.x - a.x, b.y - a.y);
}

// engine/lib/solve.ts
function solveFrame(f, loads) {
  const n = f.joints.length * 2;
  const k = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  const geo = f.bars.map((b) => {
    const dx = f.joints[b.b].x - f.joints[b.a].x, dy = f.joints[b.b].y - f.joints[b.a].y;
    const len = Math.hypot(dx, dy);
    return { c: dx / len, s: dy / len, k: b.ea / len, dofs: [b.a * 2, b.a * 2 + 1, b.b * 2, b.b * 2 + 1] };
  });
  for (const g of geo) {
    const v = [-g.c, -g.s, g.c, g.s];
    g.dofs.forEach((r, i) => g.dofs.forEach((c, j) => {
      k[r][c] += g.k * v[i] * v[j];
    }));
  }
  for (const l of loads) {
    k[l.joint * 2][n] += l.fx;
    k[l.joint * 2 + 1][n] += l.fy;
  }
  const held = /* @__PURE__ */ new Set();
  for (const h of f.held) {
    if (h.x) held.add(h.joint * 2);
    if (h.y) held.add(h.joint * 2 + 1);
  }
  const free = Array.from({ length: n }, (_, i) => i).filter((i) => !held.has(i));
  const m = free.map((r) => [...free.map((c) => k[r][c]), k[r][n]]);
  const x = gauss(m);
  if (!x) return null;
  const u = new Array(n).fill(0);
  free.forEach((d, i) => {
    u[d] = x[i];
  });
  return {
    forces: geo.map((g) => {
      const [ax, ay, bx, by] = g.dofs.map((d) => u[d]);
      return g.k * ((bx - ax) * g.c + (by - ay) * g.s);
    }),
    moves: f.joints.map((_, i) => ({ x: u[i * 2], y: u[i * 2 + 1] }))
  };
}
function gauss(m) {
  const n = m.length;
  const scale = Math.max(...m.flatMap((r) => r.slice(0, n).map(Math.abs)));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (!(Math.abs(m[p][c]) > scale * 1e-10)) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = c + 1; r < n; r++) {
      const q = m[r][c] / m[c][c];
      if (q) for (let j = c; j <= n; j++) m[r][j] -= q * m[c][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = m[r][n];
    for (let j = r + 1; j < n; j++) s -= m[r][j] * x[j];
    x[r] = s / m[r][r];
  }
  return x;
}
var lineLoad = (load) => load.psf / 144 * load.spacingIn;
function roofLoads(s, load) {
  const w = lineLoad(load);
  const out = s.joints.map((_, joint) => ({ joint, fx: 0, fy: 0 }));
  for (const b of s.bars) {
    if (b.role !== "top") continue;
    const half = w * Math.abs(s.joints[b.b].x - s.joints[b.a].x) / 2;
    out[b.a].fy -= half;
    out[b.b].fy -= half;
  }
  return out;
}
function solveShape(s, loads, ea = 16e5 * 5.25) {
  return solveFrame({
    joints: s.joints,
    bars: s.bars.map((b) => ({ a: b.a, b: b.b, ea })),
    held: [{ joint: s.pin, x: true, y: true }, { joint: s.roller, x: false, y: true }]
  }, loads);
}
function imbalance(s, loads, forces) {
  const r = s.joints.map(() => ({ x: 0, y: 0 }));
  for (const l of loads) {
    r[l.joint].x += l.fx;
    r[l.joint].y += l.fy;
  }
  s.bars.forEach((b, i) => {
    const a = s.joints[b.a], e = s.joints[b.b], len = barLength(s, b);
    const fx = forces[i] * (e.x - a.x) / len, fy = forces[i] * (e.y - a.y) / len;
    r[b.a].x += fx;
    r[b.a].y += fy;
    r[b.b].x -= fx;
    r[b.b].y -= fy;
  });
  return Math.max(...r.flatMap((v, i) => [i === s.pin ? 0 : Math.abs(v.x), i === s.pin || i === s.roller ? 0 : Math.abs(v.y)]));
}

// engine/lib/check.ts
var bowPsi = (lengthIn, sideIn) => 0.822 * DF_L_NO2_2X4.bowStiffPsi / (lengthIn / sideIn) ** 2;
function pushLimitPsi(lengthIn, sideIn) {
  const r = bowPsi(lengthIn, sideIn) / DF_L_NO2_2X4.pushPsi;
  const h = (1 + r) / (2 * DF_L_NO2_2X4.c);
  return DF_L_NO2_2X4.pushPsi * (h - Math.sqrt(h * h - r / DF_L_NO2_2X4.c));
}
function checkBar(s, bar, forceLb, load) {
  const lengthIn = barLength(s, bar);
  const top = bar.role === "top";
  const side = top ? DF_L_NO2_2X4.deepIn : DF_L_NO2_2X4.thickIn;
  const run = Math.abs(s.joints[bar.b].x - s.joints[bar.a].x);
  const momentInLb = top ? lineLoad(load) * run * run / 8 : 0;
  const bend = momentInLb / DF_L_NO2_2X4.sectionIn3 / DF_L_NO2_2X4.bendPsi;
  const psi = Math.abs(forceLb) / DF_L_NO2_2X4.areaIn2;
  let use, governs;
  if (forceLb >= 0) {
    use = psi / DF_L_NO2_2X4.pullPsi + bend;
    governs = bend > psi / DF_L_NO2_2X4.pullPsi ? "bend" : "pull";
  } else {
    const push = psi / pushLimitPsi(lengthIn, side);
    const bow = bowPsi(lengthIn, side);
    use = psi >= bow ? Math.max(push, psi / bow) : bend ? push ** 2 + bend / (1 - psi / bow) : push;
    use = Math.max(use, push);
    governs = bend > push ? "bend" : "push";
    const slender = lengthIn / side;
    if (forceLb < -0.01 && slender > DF_L_NO2_2X4.maxSlender && slender / DF_L_NO2_2X4.maxSlender > use) {
      use = slender / DF_L_NO2_2X4.maxSlender;
      governs = "slender";
    }
  }
  return { barId: bar.id, lengthIn, forceLb, momentInLb, use, ok: use <= 1, governs };
}
function checkShape(s, load) {
  const solved = solveShape(s, roofLoads(s, load));
  if (!solved) return null;
  const bars = s.bars.map((b, i) => checkBar(s, b, solved.forces[i], load));
  return { shapeId: s.id, ok: bars.every((b) => b.ok), maxUse: Math.max(...bars.map((b) => b.use)), bars };
}

// engine/lib/match.ts
var SPLIT = 1e7;
function leastNewIn(boards, needs, cut = DEFAULT_CUT) {
  const longest = boards.reduce((m, b) => Math.max(m, b.lengthIn), 0);
  const total = needs.reduce((t, n) => t + n.cutIn, 0);
  const fits = needs.map((n) => n.cutIn).filter((n) => n <= longest).sort((a, b) => b - a);
  const slots = fits.slice(0, boards.length * cut.maxPieces).reduce((t, n) => t + n, 0);
  return total - Math.min(slots, boards.reduce((t, b) => t + b.lengthIn, 0));
}
function matchBoards(boards, needs, cut = DEFAULT_CUT) {
  const kinds = [];
  needs.forEach((need, i) => {
    const same = kinds.find((k) => Math.abs(k.len - need.cutIn) < 1e-7);
    if (same) same.at.push(i);
    else kinds.push({ len: need.cutIn, at: [i] });
  });
  const step = [];
  let size = 1;
  for (const k of kinds) {
    step.push(size);
    size *= k.at.length + 1;
  }
  if (size > 1 << 16) throw new Error("Too many pieces to match exactly");
  const have = (state2, k) => Math.floor(state2 / step[k]) % (kinds[k].at.length + 1);
  const sum = new Float64Array(size);
  for (let s = 0; s < size; s++) kinds.forEach((k, i) => {
    sum[s] += k.len * have(s, i);
  });
  const handfuls = [];
  for (let s = 1; s < size; s++) {
    let pieces = 0;
    for (let k = 0; k < kinds.length; k++) pieces += have(s, k);
    if (pieces > cut.maxPieces) continue;
    const from2 = [];
    for (let t = 0; t + s < size; t++) if (kinds.every((k, i) => have(t, i) + have(s, i) <= k.at.length)) from2.push(t);
    handfuls.push({ state: s, pieces, len: sum[s] + (pieces - 1) * cut.kerfIn, from: from2 });
  }
  let best = new Float64Array(size).fill(Infinity);
  best[0] = 0;
  const took = [];
  for (const board of boards) {
    const next = best.slice();
    const pick = new Uint16Array(size);
    for (const h of handfuls) {
      if (h.len > board.lengthIn + 1e-9) continue;
      const add = (h.pieces > 1 ? SPLIT : 0) + board.lengthIn;
      for (const t of h.from) {
        const cost = best[t] + add;
        if (cost < next[t + h.state] - 1e-9) {
          next[t + h.state] = cost;
          pick[t + h.state] = h.state;
        }
      }
    }
    took.push(pick);
    best = next;
  }
  let win = 0;
  for (let s = 1; s < size; s++) {
    if (best[s] === Infinity) continue;
    const gain = sum[s] - sum[win];
    if (gain > 1e-6 || gain > -1e-6 && best[s] < best[win] - 1e-9) win = s;
  }
  const from = new Array(needs.length).fill(null);
  const open = kinds.map((k) => [...k.at]);
  let state = win, splits = 0;
  for (let b = boards.length - 1; b >= 0; b--) {
    const used = took[b][state];
    if (!used) continue;
    let pieces = 0;
    for (let k = 0; k < kinds.length; k++) for (let j = have(used, k); j > 0; j--) {
      from[open[k].shift()] = boards[b].id;
      pieces++;
    }
    if (pieces > 1) splits++;
    state -= used;
  }
  const fills = needs.map((need, i) => ({ ...need, boardId: from[i] }));
  return { fills, newIn: fills.reduce((t, f) => t + (f.boardId === null ? f.cutIn : 0), 0), splits };
}

// engine/lib/design.ts
var needsOf = (s, trimIn = DEFAULT_TRIM_IN) => s.bars.map((b) => ({ barId: b.id, cutIn: barLength(s, b) + trimIn }));
function design(input) {
  const { boards, spanIn, load = DEFAULT_LOAD, cut = DEFAULT_CUT, trimIn = DEFAULT_TRIM_IN, maxNewIn = Infinity } = input;
  const shapes = input.shapes ?? allShapes(spanIn);
  const passing = shapes.map((shape) => ({ shape, check: checkShape(shape, load), needs: needsOf(shape, trimIn) })).filter((c) => !!c.check?.ok).map((c) => ({ ...c, floor: leastNewIn(boards, c.needs, cut) })).sort((a, b) => Math.abs(a.floor - b.floor) > 1e-6 ? a.floor - b.floor : a.check.maxUse - b.check.maxUse);
  const counts = { tried: shapes.length, passed: passing.length };
  let best = null;
  for (const c of passing) {
    if (best && c.floor > best.match.newIn + 1e-6) break;
    if (best && best.match.splits === 0 && c.floor > best.match.newIn - 1e-6 && c.check.maxUse >= best.check.maxUse - 1e-9) continue;
    const match = matchBoards(boards, c.needs, cut);
    if (!best || better(match, c.check, best.match, best.check)) best = { ...c, match };
  }
  if (!best) return { kind: "cant", reason: "no-shape-passes", missing: [], ...counts };
  const missing = best.match.fills.filter((f) => f.boardId === null).map(({ barId, cutIn }) => ({ barId, cutIn })).sort((a, b) => b.cutIn - a.cutIn);
  if (missing.length === best.needs.length) return { kind: "cant", reason: "pile-too-short", missing, ...counts };
  if (best.match.newIn > maxNewIn + 1e-6) return { kind: "cant", reason: "needs-new-wood", missing, ...counts };
  return { kind: "roof", shape: best.shape, check: best.check, match: best.match, ...counts };
}
function better(m, c, bm, bc) {
  if (Math.abs(m.newIn - bm.newIn) > 1e-6) return m.newIn < bm.newIn;
  if (m.splits !== bm.splits) return m.splits < bm.splits;
  return c.maxUse < bc.maxUse - 1e-9;
}
export {
  DEFAULT_CUT,
  DEFAULT_LOAD,
  DEFAULT_TRIM_IN,
  DF_L_NO2_2X4,
  MAX_SPAN_IN,
  MIN_SPAN_IN,
  PITCHES,
  SOURCES,
  allShapes,
  barLength,
  bowPsi,
  checkBar,
  checkShape,
  design,
  fink,
  imbalance,
  kingPost,
  kingStruts,
  leastNewIn,
  lineLoad,
  matchBoards,
  needsOf,
  pushLimitPsi,
  queenPost,
  roofLoads,
  solveFrame,
  solveShape
};
