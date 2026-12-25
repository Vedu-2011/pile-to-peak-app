import type { Metadata } from "next";
import { Bar } from "@/components/Bar";
import { Foot } from "@/components/Foot";
import { woodColor } from "@/components/wood";
import { checkShape } from "@/lib/check";
import { DEFAULT_CUT, DEFAULT_LOAD, DEFAULT_TRIM_IN, DF_L_NO2_2X4 as W, MAX_SPAN_IN, MIN_SPAN_IN, SOURCES } from "@/lib/lumber";
import { HAND } from "@/lib/hand";
import { allShapes, kingPost } from "@/lib/shapes";
import { SSLL11_BARS, SSLL11_SOURCE, solveSsll11 } from "@/lib/ssll11";
import { LIMITS } from "@/lib/words";

export const metadata: Metadata = { title: "Check my maths: Pile to Peak", alternates: { canonical: "/maths/" } };

const n = (v: number) => v.toLocaleString("en-US");
const say = (v: number) => (Math.abs(v) < 0.05 ? "0 lb" : `${Math.abs(v).toFixed(1)} lb ${v > 0 ? "pulled" : "pushed"}`);

function KingPost({ use }: { use: Record<string, number> }) {
  const bars = [["AM", 0, 96, 192, 96], ["MB", 192, 96, 384, 96], ["MP", 192, 96, 192, 0], ["AP", 0, 96, 192, 0], ["PB", 192, 0, 384, 96]] as const;
  // 96 in wide, 24 in tall, drawn at 4 units to the inch.
  return (
    <svg className="sketch" viewBox="-44 -66 472 206" role="img" aria-label="A king post truss 8 ft wide and 2 ft tall. 280 lb presses on the peak, 140 lb on each end.">
      {bars.map(([key, x1, y1, x2, y2]) => {
        const len = Math.hypot(x2 - x1, y2 - y1);
        return (
          <g key={key} transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`}>
            <rect x={-len / 2} y={-7} width={len} height={14} rx={1} fill={woodColor(use[key]!)} stroke="#5b2a10" strokeWidth={0.8} />
          </g>
        );
      })}
      {[[0, 96], [192, 96], [384, 96], [192, 0]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={3} fill="#17324a" />)}
      <g fill="#17324a"><path d="M192 -12l-8 -14h16z" /><path d="M0 84l-8 -14h16z" /><path d="M384 84l-8 -14h16z" /></g>
      <g fill="#17324a" fontWeight="700" fontSize="17" textAnchor="middle">
        <text x="192" y="-34">280 lb</text><text x="0" y="62">140 lb</text><text x="384" y="62">140 lb</text>
        <text x="96" y="126">4 ft</text><text x="288" y="126">4 ft</text><text x="222" y="62">2 ft</text>
      </g>
    </svg>
  );
}

export default function Maths() {
  const check = checkShape(kingPost(96, 6), DEFAULT_LOAD)!;
  const bar = Object.fromEntries(check.bars.map((b) => [b.barId, b]));
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  const hand = [
    ["Roof edge, force", say(-HAND.rafterLb), say(bar.AP!.forceLb)],
    ["Bottom tie, force", say(HAND.tieLb), say(bar.AM!.forceLb)],
    ["Post, force", say(0), say(bar.MP!.forceLb)],
    ["Roof edge, share of limit", pct(HAND.rafterUse), pct(bar.AP!.use)],
    ["Bottom tie, share of limit", pct(HAND.tieUse), pct(bar.AM!.use)],
  ] as const;
  const pub = solveSsll11();
  const manual = <a href={SOURCES.MANUAL}>Oregon State grading manual, Table 2.1</a>;
  const rules = (where: string) => <a href={SOURCES.WOOD_RULES}>NDS 2018, {where}</a>;
  const values: [string, string, React.ReactNode][] = [
    ["Real size of a 2x4", `${W.thickIn} x ${W.deepIn} in`, <a key="s" href={SOURCES.WOOD_SIZES}>NDS 2018 Supplement, Table 1A</a>],
    ["Bending limit", `${n(W.bendPsi)} psi`, manual],
    ["Pull limit", `${n(W.pullPsi)} psi`, manual],
    ["Push limit, before bowing", `${n(W.pushPsi)} psi`, manual],
    ["Stiffness", `${n(W.stiffPsi)} psi`, manual],
    ["Reduced stiffness, for bowing", `${n(W.bowStiffPsi)} psi`, <a key="v" href={SOURCES.WOOD_VALUES}>NDS 2018 Supplement, Table 4A</a>],
    ["Bowing constants", `0.822 and ${W.c}`, rules("3.7.1.5")],
    ["Longest a pushed board may be", `${W.maxSlender} times its thickness`, rules("3.7.1.4")],
    ["Push and bending together", "formula 3.9-3", rules("3.9.2")],
  ];
  return (
    <>
    <div className="page">
      <Bar here="/maths/" />
      <main className="prose">
        <h1>Check my maths.</h1>
        <p className="limits">{LIMITS}</p>

        <h2>One truss by hand</h2>
        <p>A small one: a king post, 8 ft wide and 2 ft tall. You can redo it with a calculator.</p>
        <KingPost use={Object.fromEntries(check.bars.map((b) => [b.barId, b.use]))} />
        <h3>The load</h3>
        <p className="sum">35 lb per sq ft × 2 ft between trusses = 70 lb per ft<br />Each side covers 4 ft: 280 lb, half to each end<br />So 140 lb on each end and 280 lb on the peak</p>
        <h3>The forces</h3>
        <p>Each side takes half the peak load, 140 lb. The roof edge rises 1 for every √5 of its length.</p>
        <p className="sum">Roof edge = 140 × √5 = {HAND.rafterLb.toFixed(1)} lb, pushed<br />Bottom tie = 140 × 2 = 280 lb, pulled<br />Post = 0, because nothing hangs from the tie</p>
        <h3>Is this one board under its limit?</h3>
        <p>The roof edge is pushed end to end and bent by the roof on top, so both count. I round only what I print, so your last digit may differ by one.</p>
        <p className="sum">
          Area = 1.5 × 3.5 = 5.25 sq in<br />
          Push = 313.0 ÷ 5.25 = {HAND.pushPsi.toFixed(1)} psi<br />
          Length = 24 × √5 = {HAND.rafterIn.toFixed(2)} in, or {HAND.slender.toFixed(2)} times its depth<br />
          Bows at 0.822 × 580,000 ÷ {HAND.slender.toFixed(2)}² = {n(Math.round(HAND.bowPsi))} psi
        </p>
        <p>That lowers its push limit. The rule book’s formula, in two steps:</p>
        <p className="sum">
          r = {n(Math.round(HAND.bowPsi))} ÷ 1,550 = {HAND.r.toFixed(3)}<br />
          h = (1 + r) ÷ 1.6 = {HAND.h.toFixed(3)}<br />
          Push limit = 1,550 × (h − √(h² − r ÷ 0.8)) = {n(Math.round(HAND.pushLimitPsi))} psi
        </p>
        <p>Then the bending, and both together:</p>
        <p className="sum">
          Bending = 5.833 lb per in × 48² ÷ 8 = 1,680 in-lb<br />
          ÷ 3.0625 cu in = {HAND.bendPsi.toFixed(1)} psi, out of 1,350
        </p>
        <p className="sum">
          ({HAND.pushPsi.toFixed(1)} ÷ {n(Math.round(HAND.pushLimitPsi))})² + ({HAND.bendPsi.toFixed(1)} ÷ 1,350) ÷ (1 − {HAND.pushPsi.toFixed(1)} ÷ {n(Math.round(HAND.bowPsi))})<br />
          = {HAND.rafterUse.toFixed(3)}, so it works at {pct(HAND.rafterUse)} of its limit
        </p>
        <div className="scroll"><table className="cuts">
          <thead><tr><th scope="col">Check</th><th scope="col">By hand</th><th scope="col">This app</th></tr></thead>
          <tbody>{hand.map(([name, a, b]) => <tr key={name}><td>{name}</td><td>{a}</td><td>{b}</td></tr>)}</tbody>
        </table></div>

        <h2>Against a published case</h2>
        <p>SSLL11 is a small steel truss used to test engineering software. The reference stresses are the ones <a href={SSLL11_SOURCE}>SimScale’s page</a> prints. It tests my forces, not my wood limits.</p>
        <div className="scroll"><table className="cuts">
          <thead><tr><th scope="col">Bar</th><th scope="col">Published, MPa</th><th scope="col">My solver, MPa</th></tr></thead>
          <tbody>{SSLL11_BARS.map((b, i) => <tr key={b.name}><th scope="row">{b.name}</th><td>{Math.abs(b.mpa).toFixed(3)}</td><td>{Math.abs(pub.mpa[i]!).toFixed(3)}</td></tr>)}</tbody>
        </table></div>

        <h2>Every wood number, and where it comes from</h2>
        <p>Every board, old or new, counts as a full, sound 2x4 of Douglas Fir-Larch No. 2. I take no bonus for short snow loads. The bending, pull and push limits already include the size factors for a 2x4 (1.5, 1.5 and 1.15), so don’t add them again.</p>
        <div className="scroll"><table className="cuts">
          <thead><tr><th scope="col">What</th><th scope="col">Number</th><th scope="col">Source</th></tr></thead>
          <tbody>{values.map(([what, v, src]) => <tr key={what}><td>{what}</td><td>{v}</td><td>{src}</td></tr>)}</tbody>
        </table></div>
        <p>NDS is the American Wood Council’s design book for wood. Why No. 2? <a href={SOURCES.PORTLAND}>Portland</a> lets salvaged lumber in good condition into home structures if the design treats it as no better than that grade. Its page doesn’t mention trusses, so ask first.</p>

        <h2>What I assume</h2>
        <ul>
          <li>{DEFAULT_LOAD.psf} lb per sq ft for roof and snow together, spread evenly, on level ground. Your area may need more.</li>
          <li>Trusses {DEFAULT_LOAD.spacingIn} in apart, from {MIN_SPAN_IN / 12} to {MAX_SPAN_IN / 12} ft wide.</li>
          <li>The roof deck stops the top boards bowing sideways. The other boards get no help.</li>
          <li>Joints turn like hinges, on the centre lines of the boards.</li>
          <li>Each piece is cut {DEFAULT_TRIM_IN} in long so its ends can be trimmed. One old board makes {DEFAULT_CUT.maxPieces} pieces at most, and the saw eats 1/8 in.</li>
        </ul>

        <h2>What I don’t check</h2>
        <ul>
          <li>The joints. They do a lot of the work, and I don’t design them. The bottom is at least two boards that meet at a joint. In the home page example that joint has to hold about 1,200 lb of pull.</li>
          <li>Wind, uplift, snow drift, or snow on one side only.</li>
          <li>A ceiling, or anything stored up there. I put no load on the bottom tie.</li>
          <li>Sag, old nail holes, rot, or the bracing between trusses.</li>
          <li>Shear, or the wood being crushed where boards and walls meet.</li>
        </ul>

        <h2>How a pile becomes a truss</h2>
        <ol>
          <li>For a 16 ft truss I draw {allShapes(192).length} shapes: king post, queen post and Fink, at different heights and joint positions.</li>
          <li>I work out the force in each board, as above, and drop every shape with a board past its limit.</li>
          <li>Each piece gets an old board at least as long.</li>
          <li>The shape that needs the least new wood wins. If two tie, the one with fewer cut boards wins.</li>
        </ol>
        <p>No AI model decides anything here. The same pile always gives the same truss.</p>
      </main>
    </div>
    <Foot links={[["/", "Try your own boards"], ["/results/", "How 1,000 piles did"]]} />
    </>
  );
}
