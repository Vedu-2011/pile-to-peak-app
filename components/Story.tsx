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

/** Every shape it draws for a 16 ft truss, with the one this pile picked held up in front. */
function Shapes({ picked }: { picked: Shape }) {
  const all = allShapes(picked.spanIn), across = 18, w = 40, h = 25, tall = Math.ceil(all.length / across) * h;
  return (
    <svg className="shapes" viewBox={`0 0 ${across * w - 4} ${tall}`} role="img" aria-label={`All ${all.length} roof shapes, with the one the example pile picked held up in front.`}>
      <path d={all.map((s, i) => outline(s, (i % across) * w, Math.floor(i / across) * h + 21, 36)).join("")} fill="none" stroke="#17324a" strokeOpacity={0.85} strokeWidth={1.5} />
      <g transform={`translate(188 ${tall / 2 - 72})`}>
        <rect y="8" width="340" height="144" rx="10" fill="#3a1a08" opacity=".22" /><rect width="340" height="144" rx="10" fill="#c2330c" />
        <path d={outline(picked, 30, 106, 280)} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** An old board with a tape measure hooked on its end. */
function Tape() {
  const inch = 12;
  return (
    <svg className="tape" viewBox="10 20 390 210" role="img" aria-label="A tape measure along an old board, reading 2 ft 6 in.">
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
    <svg className="cut" viewBox="4 0 366 232" role="img" aria-label="Pieces from the example, cut and labelled.">
      {old.map((p, i) => {
        const w = p.cutIn * 2.9, y = i * 60;
        return (
          <g key={p.barId}>
            <rect x="4" y={y + 42} width={w} height="9" fill="#5b2a10" opacity=".8" />
            <rect x="4" y={y} width={w} height="44" rx="2" fill={woodColor(p.check.use)} /><image href={grain(i)} x="4" y={y} width={w} height="44" preserveAspectRatio="xMidYMid slice" />
            <rect x="16" y={y + 6} width="46" height="32" rx="3" fill="#17324a" /><text x="39" y={y + 29} textAnchor="middle" fill="#fff" fontSize="20" fontWeight="800">{p.tag}</text>
            <text x={w + 16} y={y + 28} fontSize="19" fontWeight="700" fill="#17324a">{feetInches(p.cutIn)}</text>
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
        <p className="big"><b>{IMPACT.app} ft</b> <span>on average, for one 16 ft truss from ten old boards. The usual truss, cut longest boards first, takes {IMPACT.longest} ft.</span></p>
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

/** The example's truss with the force in every board. On a phone the "lb" moves to the words under it. */
function Forces({ roof, wide }: { roof: Roof; wide?: boolean }) {
  const W = wide ? 1200 : 343, size = wide ? 23 : 15, tall = wide ? 32 : 20;
  const pieces = piecesOf(roof), { height, poses, joints, thick } = layout(roof.shape, pieces, W);
  // A small truss has no room on the outside boards, so their numbers sit just off them.
  const off = poses.map((p, i) => { const role = roof.shape.bars[i]!.role, a = (p.turn * Math.PI) / 180, d = wide || role === "web" ? 0 : role === "top" ? -19 : 19; return { x: p.x - Math.sin(a) * d, y: p.y + Math.cos(a) * d }; });
  const top = wide ? 0 : 6;
  return (
    <svg className={wide ? "forces wide" : "forces small"} viewBox={`0 ${-top} ${W} ${(height + top + (wide ? tall / 2 : 20)).toFixed(0)}`} role="img" aria-label="The example truss with the force in each board, in pounds.">
      <g>
        {poses.map((p, i) => <rect key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.turn.toFixed(2)})`} x={-p.len / 2} y={-thick / 2} width={p.len} height={thick} rx={2} fill={pieces[i]!.check.forceLb > 1 ? "#4f7fa6" : pieces[i]!.check.forceLb < -1 ? "#c2330c" : "#8b98a3"} />)}
        {joints.map((j, i) => <circle key={i} cx={j.x} cy={j.y} r={thick * 0.32} fill="#17324a" />)}
        {poses.map((p, i) => {
          const t = `${Math.round(Math.abs(pieces[i]!.check.forceLb)).toLocaleString("en-US")}${wide ? " lb" : ""}`, w = t.length * size * 0.5 + size * 0.7;
          return <g key={i} transform={`translate(${off[i]!.x.toFixed(1)} ${off[i]!.y.toFixed(1)})`}>{(wide || off[i]!.y === p.y) && <rect x={-w / 2} y={-tall / 2} width={w} height={tall} rx={4} fill="#fff" />}<text textAnchor="middle" y={size * 0.35} fontSize={size} fontWeight={700} fill="#17324a">{t}</text></g>;
        })}
      </g>
    </svg>
  );
}

const board = (x: number, y: number, w: number, h: number, n: number, turn = 0) => (
  <g key={`${x} ${y}`} transform={`rotate(${turn} ${x} ${y})`}><rect x={x} y={y} width={w} height={h} rx={2} fill={woodColor(0.12 + n * 0.12)} /><image href={grain(n)} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" /></g>
);
/** A small drawing of each thing the app leaves out. */
const LEFT_OUT = {
  joint: <>{board(8, 88, 206, 24, 1)}{board(26, 92, 124, 24, 2, -38)}<path d="M52 66h62v50H52z" fill="#8fa3b3" /><path d="M62 77h.1M83 77h.1M104 77h.1M62 105h.1M83 105h.1M104 105h.1" stroke="#17324a" strokeWidth="8" strokeLinecap="round" /></>,
  wind: <>{board(100, 106, 78, 16, 2, -48)}{board(150, 47, 84, 16, 1, 48)}<path d="M4 38h62c18 0 18-24 2-24M4 62h84c20 0 20 27 2 27M4 86h48" fill="none" stroke="#17324a" strokeWidth="7" strokeLinecap="round" /></>,
  wood: <>{board(8, 40, 204, 58, 3)}<path d="M212 40v58h-52c10-9-6-13 6-22s-8-13 5-20-3-9 1-16z" fill="#4b2411" /><path d="M42 58h.1M72 80h.1M112 56h.1" stroke="#17324a" strokeWidth="9" strokeLinecap="round" /></>,
  pile: <>{board(20, 94, 190, 20, 0)}{board(12, 70, 150, 20, 2, 3)}{board(52, 50, 128, 20, 1, -4)}{board(40, 14, 96, 20, 3, 14)}</>,
};
const Limit = ({ of }: { of: keyof typeof LEFT_OUT }) => <svg viewBox="0 0 220 124" aria-hidden="true">{LEFT_OUT[of]}</svg>;

export function Checked({ roof }: { roof: Roof }) {
  return (
    <section className="checked" aria-labelledby="check"><div className="wrap">
      <h2 id="check">Two other programs get the same forces</h2>
      <div className="agree">
        <p>I ran all {roof.tried} shapes through <a href="https://github.com/JWock82/Pynite">PyNite</a> and <a href="https://github.com/ritchie46/anaStruct">anaStruct</a>, which other people wrote. Every force matched mine to within a thousandth of a pound.</p>
        <p>That is not an engineer’s review. You can <Link href="/maths/">redo one truss by hand</Link>.</p>
      </div>
      <figure><Forces roof={roof} wide /><Forces roof={roof} /><figcaption><span data-c="push">Pushed</span> <span data-c="pull">Pulled</span> <em>The example truss, in pounds.</em></figcaption></figure>
      <div className="not">
        <h3>What it doesn’t check</h3>
        <ul>
          <li><Limit of="joint" /><p><b>The joints.</b> They do a lot of the work, and I don’t design them.</p></li>
          <li><Limit of="wind" /><p><b>Wind and drift.</b> No wind, uplift, or snow on one side only.</p></li>
          <li><Limit of="wood" /><p><b>The wood itself.</b> No rot, old nail holes or sag.</p></li>
          <li><Limit of="pile" /><p><b>Real piles.</b> My test piles are computer-made.</p></li>
        </ul>
      </div>
    </div></section>
  );
}

/** One small house for each building: 765, in rows of 45, or of 30 on a phone. */
function Street({ across }: { across: 45 | 30 }) {
  const rows = Math.ceil(BUILDINGS / across);
  const all = Array.from({ length: rows }, (_, r) => Array.from({ length: Math.min(across, BUILDINGS - r * across) }, (_, c) => {
    const x = c * 26 + 2, y = r * 27 + 25, k = (c * 7 + r * 13 + ((c * r) % 5)) % 4, h = [10, 13, 8, 11][k]!, w = [19, 17, 21, 18][k]!, p = [8, 7, 7, 10][k]!;
    return `M${x} ${y}v${-h}h-1.5l${w / 2 + 1.5} ${-p}l${w / 2 + 1.5} ${p}h-1.5v${h}z`;
  }).join(""));
  return <svg className={across === 45 ? "street wide" : "street small"} viewBox={`0 0 ${across * 26} ${rows * 27 + 3}`} role="img" aria-label="765 small houses, one for each building taken apart.">{all.map((d, r) => <path key={r} d={d} fill="#ffd9b8" fillOpacity={(0.7 + r * 0.018).toFixed(2)} />)}</svg>;
}

const BUILDINGS = 765;

export function Why() {
  return (
    <section className="why" aria-label="Where old boards come from">
      <div className="wrap">
        <h2>765 old buildings</h2>
        <p>They were taken apart piece by piece in Portland, Oregon, and more than 4.8 million pounds of lumber was kept for reuse. (<a href={PORTLAND_TEN_YEARS}>City of Portland, October 2026</a>) Those boards come in odd lengths. This app is for the small, awkward piles.</p>
        <Street across={45} /><Street across={30} />
      </div>
    </section>
  );
}
