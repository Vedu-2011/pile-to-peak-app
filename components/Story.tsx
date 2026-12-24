import Link from "next/link";
import { BOUGHT_10, IMPACT, WAYS, ft1 } from "@/lib/impact";
import { allShapes } from "@/lib/shapes";
import type { Roof, Shape } from "@/lib/types";
import { PORTLAND_TEN_YEARS, feetInches, piecesOf } from "@/lib/words";
import { Seen } from "./Seen";
import { layout } from "./layout";
import { grain, woodColor } from "./wood";

const outline = (s: Shape, x: number, y: number, w: number) => {
  const k = w / s.spanIn, at = (j: number) => `${(x + s.joints[j]!.x * k).toFixed(1)} ${(y - s.joints[j]!.y * k).toFixed(1)}`;
  return s.bars.map((b) => `M${at(b.a)}L${at(b.b)}`).join("");
};

/** Every shape it draws for a 16 ft truss, with the one this pile picked filled in. */
function Shapes({ picked }: { picked: Shape }) {
  const all = allShapes(picked.spanIn), across = 18, w = 44, h = 27;
  const spot = (i: number) => [(i % across) * w + 3, Math.floor(i / across) * h + 22] as const;
  const hit = all.findIndex((s) => s.id === picked.id), [x, y] = spot(hit);
  return (
    <svg className="shapes" viewBox={`0 0 ${across * w} ${Math.ceil(all.length / across) * h}`} role="img" aria-label={`All ${all.length} roof shapes, with the one the example pile picked marked.`}>
      <path d={all.filter((s) => s !== all[hit]).map((s) => outline(s, ...spot(all.indexOf(s)), 38)).join("")} fill="none" stroke="#17324a" strokeOpacity={0.5} strokeWidth={1} />
      <rect x={x - 11} y={y - 25} width={60} height={33} rx={4} fill="#c2330c" />
      <path d={outline(picked, x - 5, y + 1, 48)} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />
    </svg>
  );
}

/** An old board with a tape measure hooked on its end. */
function Tape() {
  const inch = 12;
  return (
    <svg className="tape" viewBox="0 0 400 270" role="img" aria-label="A tape measure along an old board, reading 2 ft 6 in.">
      <rect x="14" y="150" width="360" height="66" rx="2" fill={woodColor(0.12)} /><image href={grain(1)} x="14" y="150" width="360" height="66" preserveAspectRatio="xMidYMid slice" />
      <rect x="14" y="216" width="360" height="12" fill="#5b2a10" opacity=".85" />
      <path d="M14 118h372v30H14z" fill="#ffd23f" /><path d="M10 114h6v50h-6z" fill="#8fa3b3" />
      <path d={Array.from({ length: 31 }, (_, i) => `M${14 + i * inch} 148v${i % 6 === 0 ? -14 : -7}`).join("")} stroke="#17324a" strokeWidth="1.6" />
      <g fontWeight="800" fontSize="17" fill="#17324a" textAnchor="middle"><text x="86" y="133">6</text><text x="158" y="133" fill="#c2330c">1 ft</text><text x="230" y="133">6</text><text x="281" y="133" fill="#c2330c">2 ft</text></g>
      <g transform="translate(300 26)"><rect width="96" height="96" rx="14" fill="#c2330c" /><rect y="86" width="96" height="36" rx="6" fill="#9d2707" /><circle cx="48" cy="46" r="29" fill="#fff" /><text x="48" y="54" textAnchor="middle" fontSize="23" fontWeight="800" fill="#17324a">2’ 6”</text></g>
    </svg>
  );
}

/** Three of the example's own pieces, labelled and cut. */
function Cut({ roof }: { roof: Roof }) {
  const old = piecesOf(roof).filter((p) => p.boardId).sort((a, b) => b.cutIn - a.cutIn).slice(1, 5);
  return (
    <svg className="cut" viewBox="0 0 400 270" role="img" aria-label="Pieces from the example, cut and labelled.">
      {old.map((p, i) => {
        const w = p.cutIn * 3.55, y = 8 + i * 66;
        return (
          <g key={p.barId}>
            <rect x="4" y={y + 42} width={w} height="9" fill="#5b2a10" opacity=".8" />
            <rect x="4" y={y} width={w} height="44" rx="2" fill={woodColor(p.check.use)} /><image href={grain(i)} x="4" y={y} width={w} height="44" preserveAspectRatio="xMidYMid slice" />
            <rect x="16" y={y + 6} width="46" height="32" rx="3" fill="#17324a" /><text x="39" y={y + 29} textAnchor="middle" fill="#fff" fontSize="20" fontWeight="800">{p.tag}</text>
            <text x={w + 16} y={y + 28} fontSize="19" fontWeight="700" fill="#17324a">{w < 270 && feetInches(p.cutIn)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Steps({ roof }: { roof: Roof }) {
  return (
    <section className="wrap steps" aria-labelledby="steps">
      <h2 id="steps">How a pile becomes a roof</h2>
      <ol>
        <li><Tape /><h3>Measure your boards</h3><p>Any lengths from 6 in to 20 ft. Type them in, or start with the example.</p></li>
        <li><Shapes picked={roof.shape} /><h3>It tries {roof.tried} roof shapes</h3><p>Each one has to hold its load on paper. The one that needs the least new wood wins.</p></li>
        <li><Cut roof={roof} /><h3>Cut, label, build up</h3><p>Print the list. Every piece has a name, a length and a place.</p></li>
      </ol>
    </section>
  );
}

export function Proof() {
  const most = BOUGHT_10.ways.longest.bought_ft, fixed = BOUGHT_10.app_against.fixed;
  return (
    <section className="proof" aria-label="What it saves">
      <div className="wrap">
        <h2>New wood you still have to buy</h2>
        <p className="big"><b>{IMPACT.app} ft</b> <span>for one 16 ft truss from ten old boards. The usual truss, cut longest boards first, takes {IMPACT.longest} ft.</span></p>
        <div className="half">
          <h3>The honest half</h3>
          <p>One good fixed shape already gets to {IMPACT.fixed} ft. Letting each pile pick saves the last {ft1(fixed.saves_ft)} ft, and on {fixed.piles_same} of 1,000 piles it saves nothing more.</p>
          <p>From 20 boards up, it saves almost nothing. These are averages over 1,000 computer-made piles.</p>
        </div>
        <Seen className="ways">
          <ul>{WAYS.map((w) => (
            <li key={w.key} data-way={w.key}><span>{w.name}</span><i style={{ width: `${(BOUGHT_10.ways[w.key].bought_ft / most) * 100}%` }} /><b>{ft1(BOUGHT_10.ways[w.key].bought_ft)} ft</b></li>
          ))}</ul>
        </Seen>
        <p className="more"><Link href="/results/">See every kind of pile I tried</Link></p>
      </div>
    </section>
  );
}

/** The example's truss with the force in every board. */
function Forces({ roof }: { roof: Roof }) {
  const pieces = piecesOf(roof), { height, poses, joints, thick } = layout(roof.shape, pieces, 588);
  return (
    <svg className="forces" viewBox={`0 0 588 ${(height + 26).toFixed(0)}`} role="img" aria-label="The example truss with the force in each board, in pounds.">
      <g transform="translate(0 16)">
        {poses.map((p, i) => <rect key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.turn.toFixed(2)})`} x={-p.len / 2} y={-thick / 2} width={p.len} height={thick} rx={2} fill={pieces[i]!.check.forceLb > 1 ? "#4f7fa6" : pieces[i]!.check.forceLb < -1 ? "#c2330c" : "#8b98a3"} />)}
        {joints.map((j, i) => <circle key={i} cx={j.x} cy={j.y} r={4} fill="#17324a" />)}
        {poses.map((p, i) => { const t = `${Math.round(Math.abs(pieces[i]!.check.forceLb)).toLocaleString("en-US")} lb`, w = t.length * 8.2 + 12;
          return <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}><rect x={-w / 2} y={-11} width={w} height={22} rx={3} fill="#fff" /><text textAnchor="middle" y={5.5} fontSize={16} fontWeight={700} fill="#17324a">{t}</text></g>; })}
      </g>
    </svg>
  );
}

export function Checked({ roof }: { roof: Roof }) {
  return (
    <section className="wrap checked" aria-labelledby="check">
      <div className="agree">
        <h2 id="check">Two other programs get the same forces</h2>
        <p>I ran all {roof.tried} shapes through <a href="https://github.com/JWock82/Pynite">PyNite</a> and <a href="https://github.com/ritchie46/anaStruct">anaStruct</a>, which other people wrote. Every force matched mine to within a thousandth of a pound.</p>
        <p>That is not an engineer’s review. You can <Link href="/maths/">redo one truss by hand</Link>.</p>
      </div>
      <figure><Forces roof={roof} /><figcaption><span data-c="push">Pushed</span> <span data-c="pull">Pulled</span> The example truss, in pounds.</figcaption></figure>
      <div className="not">
        <h3>What it doesn’t check</h3>
        <ul>
          <li><b>The joints.</b> They do a lot of the work, and I don’t design them.</li>
          <li><b>Wind and drift.</b> No wind, uplift, or snow on one side only.</li>
          <li><b>The wood itself.</b> No rot, old nail holes or sag.</li>
          <li><b>Real piles.</b> My test piles are computer-made.</li>
        </ul>
      </div>
    </section>
  );
}

/** One small house for each building. 45 across, 17 down: 765. */
function Street() {
  const all = Array.from({ length: 17 }, (_, r) => Array.from({ length: 45 }, (_, c) => {
    const x = c * 26 + 2, y = r * 27 + 25, k = (c * 7 + r * 13 + ((c * r) % 5)) % 4, h = [10, 13, 8, 11][k]!, w = [19, 17, 21, 18][k]!, p = [8, 7, 7, 10][k]!;
    return `M${x} ${y}v${-h}h-1.5l${w / 2 + 1.5} ${-p}l${w / 2 + 1.5} ${p}h-1.5v${h}z`;
  }).join(""));
  return <svg className="street" viewBox="0 0 1170 462" role="img" aria-label="765 small houses, one for each building taken apart.">{all.map((d, r) => <path key={r} d={d} fill="#17324a" fillOpacity={(0.34 + r * 0.038).toFixed(2)} />)}</svg>;
}

export function Why() {
  return (
    <section className="why" aria-label="Where old boards come from">
      <div className="wrap">
        <h2>765 old buildings</h2>
        <p>taken apart piece by piece in Portland, Oregon, and more than 4.8 million pounds of lumber kept for reuse. (<a href={PORTLAND_TEN_YEARS}>City of Portland, October 2026</a>) Those boards come in odd lengths. This app is for the small, awkward piles.</p>
        <Street />
      </div>
    </section>
  );
}
