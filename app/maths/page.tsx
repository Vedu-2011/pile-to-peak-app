import type { Metadata } from "next";
import Link from "next/link";
import { DEFAULT_LOAD, DF_L_NO2_2X4 as W, SOURCES } from "@/lib/lumber";
import { allShapes, kingPost } from "@/lib/shapes";
import { roofLoads, solveShape } from "@/lib/solve";
import { SSLL11_BARS, SSLL11_SOURCE, solveSsll11 } from "@/lib/ssll11";
import { LIMITS } from "@/lib/words";

export const metadata: Metadata = { title: "Check my maths: Pile to Peak" };

export default function Maths() {
  const king = kingPost(192, 6);
  const f = Object.fromEntries(solveShape(king, roofLoads(king, DEFAULT_LOAD))!.forces.map((v, i) => [king.bars[i]!.id, v]));
  const hand = [["Roof edge", "AP", -280 * Math.sqrt(5)], ["Bottom tie", "AM", 560], ["Post", "MP", 0]] as const;
  const pub = solveSsll11();
  const say = (v: number) => (Math.abs(v) < 0.05 ? "0 lb" : `${Math.abs(v).toFixed(1)} lb ${v > 0 ? "pulled" : "pushed"}`);
  return (
    <div className="page">
      <header className="bar"><Link href="/" className="name">Pile to Peak</Link><Link href="/">Back to the pile</Link></header>
      <main className="prose">
        <h1>Check my maths.</h1>
        <p className="limits">{LIMITS}</p>

        <h2>How a pile becomes a truss</h2>
        <ol>
          <li>I draw {allShapes(192).length} truss shapes at the width you pick: king post, queen post and Fink, at different heights and joint positions.</li>
          <li>At every joint, pushes and pulls must cancel. Solving those equations gives the force in each board.</li>
          <li>A pulled board must stay under its pull limit. A pushed board can bow, so a longer one gets a lower limit. Roof-edge boards also bend between joints.</li>
          <li>Each piece gets an old board at least as long. One board may be cut into two pieces, losing 1/8 in to the saw.</li>
          <li>The shape that needs the least new wood wins. If two tie, the one with fewer cut boards wins.</li>
        </ol>
        <p>No AI model decides anything here. The same pile always gives the same truss.</p>

        <h2>One truss by hand</h2>
        <p>Take a plain king post, 16 ft wide and 4 ft tall. This one is only for checking forces: its roof-edge boards are too long to pass the bending check.</p>
        <p className="sum">35 lb per sq ft × 2 ft between trusses = 70 lb per ft<br />Each side covers 8 ft: 560 lb, half to each end<br />So 280 lb lands on each end, and 560 lb on the peak</p>
        <p>Half the peak load goes down each side, 280 lb. The roof edge rises 1 for every √5 of its length.</p>
        <p className="sum">Roof edge = 280 × √5 = 626.1 lb, pushed<br />Bottom tie = 280 × 2 = 560 lb, pulled<br />Post = 0, because nothing hangs from the tie</p>
        <div className="scroll"><table className="cuts">
          <thead><tr><th scope="col">Board</th><th scope="col">By hand</th><th scope="col">My solver</th></tr></thead>
          <tbody>{hand.map(([n, id, v]) => <tr key={id}><th scope="row">{n}</th><td>{say(v)}</td><td>{say(f[id]!)}</td></tr>)}</tbody>
        </table></div>

        <h2>Against a published case</h2>
        <p>SSLL11 is a small steel truss used to test engineering software. The reference stresses are the ones <a href={SSLL11_SOURCE}>SimScale’s page</a> prints.</p>
        <div className="scroll"><table className="cuts">
          <thead><tr><th scope="col">Bar</th><th scope="col">Published, MPa</th><th scope="col">My solver, MPa</th></tr></thead>
          <tbody>{SSLL11_BARS.map((b, i) => <tr key={b.name}><th scope="row">{b.name}</th><td>{Math.abs(b.mpa).toFixed(3)}</td><td>{Math.abs(pub.mpa[i]!).toFixed(3)}</td></tr>)}</tbody>
        </table></div>

        <h2>What I assume about the wood</h2>
        <ul>
          <li>Every board is a full, sound 2x4, treated as Douglas Fir-Larch No. 2: bending {W.bendPsi.toLocaleString("en-US")}, pull {W.pullPsi}, push {W.pushPsi.toLocaleString("en-US")} psi. Source: <a href={SOURCES.MANUAL}>Oregon State’s grading manual</a>, Table 2.1.</li>
          <li><a href={SOURCES.PORTLAND}>Portland</a> lets salvaged lumber in good condition into home structures if the design treats it as no better than that grade. Its page doesn’t mention trusses, so ask first.</li>
          <li>For bowing I use a reduced stiffness of {W.bowStiffPsi.toLocaleString("en-US")} psi, the figure in a <a href={SOURCES.COLUMN}>Missouri S&amp;T problem</a> about bigger, No. 1 posts of the same wood. I haven’t confirmed it for No. 2 2x4s.</li>
          <li>The load is my assumption: {DEFAULT_LOAD.psf} lb per sq ft for roof and snow together, spread evenly, with trusses {DEFAULT_LOAD.spacingIn} in apart. Your area may need more.</li>
        </ul>

        <h2>What I don’t check</h2>
        <ul>
          <li>The joints. They do a lot of the work, and I don’t design them.</li>
          <li>Wind, uplift, snow drift, or snow on one side only.</li>
          <li>A ceiling, or anything stored up there. I put no load on the bottom tie.</li>
          <li>Sag, old nail holes, rot, or the bracing between trusses.</li>
        </ul>
      </main>
    </div>
  );
}
