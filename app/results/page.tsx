import type { Metadata } from "next";
import Link from "next/link";
import { Bar } from "@/components/Bar";
import { Foot } from "@/components/Foot";
import { MAIN, METHODS, TWO_PILES, TYPES, ft2, gainWords, pileLink, range } from "@/lib/results";
import { LIMITS, PORTLAND_TEN_YEARS } from "@/lib/words";

export const metadata: Metadata = { title: "Results: Pile to Peak" };

const longest = Math.max(...TYPES.flatMap((t) => METHODS.map((m) => t[m.key])));
const wide = (ft: number, most: number) => ({ width: `${(ft / most) * 100}%` });

export default function Results() {
  const steps = [
    ["Normal plan", MAIN.normal_plan_ft],
    ["Same Fink, boards matched as well as they can be", MAIN.side.fink_perfect_match_ft],
    ["Switch to the best fixed shape", MAIN.best_fixed_ft],
    ["Let each pile pick its own shape", MAIN.pile_picks_ft],
  ] as const;
  const uncut = MAIN.side.no_cutting;
  return (
    <>
    <div className="page">
      <Bar here="/results/" />
      <main className="results">
        <h1>Small piles save about a foot of new wood. <span>Big piles save almost nothing.</span></h1>
        <p className="lead">That is against the toughest rival I could set: the best fixed shape, used on every pile. I ran {MAIN.piles.toLocaleString("en-US")} computer-made piles of each kind through three methods.</p>

        <section aria-labelledby="three">
          <h2 id="three">Ten old boards, one 16 ft truss</h2>
          <p>Average new 2x4 you would still need. Shorter is better.</p>
          <ul className="planks" data-testid="three">
            {METHODS.map((m) => (
              <li key={m.key} data-method={m.share}>
                <div><h3>{m.name}</h3><p>{m.how}</p></div>
                <p className="amount"><b>{ft2(MAIN[m.key])} ft</b> <span>likely {range(MAIN[m.ci])}</span></p>
                <span className="fresh" style={wide(MAIN[m.key], MAIN.normal_plan_ft)} />
              </li>
            ))}
          </ul>
          <p className="lead"><b>Letting the pile pick saves {ft2(MAIN.gain_vs_best_fixed_ft)} ft</b> over the best fixed shape (likely {range(MAIN.gain_vs_best_fixed_ci)}). On {Math.round(MAIN.piles_tied_with_best_fixed_pct)}% of piles it saves nothing at all.</p>
        </section>

        <section aria-labelledby="kinds">
          <h2 id="kinds">Every kind of pile I tried</h2>
          <p>New wood per truss, in feet. The words on the right compare the last two bars.</p>
          <ul className="kinds" data-testid="kinds">
            {TYPES.map((t) => (
              <li key={t.key} data-gain={t.verdict === "gain"}>
                <div className="kind"><h3>{t.boards} boards</h3><p>{t.lengths_ft[0]} to {t.lengths_ft[1]} ft long</p></div>
                <dl>
                  {METHODS.map((m) => (
                    <div key={m.key} data-method={m.share}><dt>{m.name}</dt><dd><span className="mark" style={wide(t[m.key], longest)} />{ft2(t[m.key])}</dd></div>
                  ))}
                </dl>
                <p className="verdict"><b>{gainWords(t)}</b><span>likely {range(t.gain_vs_best_fixed_ci)}</span></p>
              </li>
            ))}
          </ul>
          <p>I call anything under 0.1 ft “no gain”. If the likely range crosses 0.1, I call it “too close to call”. I wrote both rules down before the run. Ten boards of 4 to 8 ft only just count as no gain.</p>
          <p>With a big pile, one good shape already fits. With boards of 6 to 9 ft, any method works.</p>
        </section>

        <section aria-labelledby="try">
          <h2 id="try">Open two of the test piles</h2>
          <ul className="open">
            {TWO_PILES.map((p) => (
              <li key={p.pile}>
                <h3><Link href={pileLink(p.lengths_in)}>{p.best_fixed_ft > p.pile_picks_ft ? "A pile where picking helps" : "A pile where it doesn’t"}</Link></h3>
                <p>New wood: {METHODS.map((m) => `${m.name.toLowerCase()} ${ft2(p[m.key])} ft`).join(", ")}.</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="steps">
          <h2 id="steps">Where the saving really comes from</h2>
          <p>Most of it is better matching and a better shape. Letting the pile pick is the last, smallest step.</p>
          <div className="scroll"><table className="cuts">
            <thead><tr><th scope="col">Ten boards, 2 to 10 ft</th><th scope="col">New wood left</th></tr></thead>
            <tbody>{steps.map(([name, ft]) => <tr key={name}><td>{name}</td><td>{ft2(ft)} ft</td></tr>)}</tbody>
          </table></div>
        </section>

        <section aria-labelledby="none">
          <h2 id="none">Piles that needed no new wood at all</h2>
          <div className="scroll"><table className="cuts">
            <thead><tr><th scope="col">Pile</th>{METHODS.map((m) => <th key={m.key} scope="col">{m.name}</th>)}</tr></thead>
            <tbody>{TYPES.map((t) => <tr key={t.key}><td>{t.boards} boards, {t.lengths_ft[0]} to {t.lengths_ft[1]} ft</td>{METHODS.map((m) => <td key={m.key}>{t.piles_no_new_wood_pct[m.share].toFixed(1)}%</td>)}</tr>)}</tbody>
          </table></div>
        </section>

        <section aria-labelledby="old">
          <h2 id="old">Where old boards come from</h2>
          <p>Portland, Oregon has had 765 old buildings taken apart piece by piece under its home program, and kept more than 4.8 million pounds of lumber for reuse. An average house gave about 2,656 board feet. (<a href={PORTLAND_TEN_YEARS}>City of Portland, October 2026</a>)</p>
          <p>Those boards come in odd lengths. This app is for the small, awkward piles: it finds the roof shape that needs the least new wood to finish.</p>
        </section>

        <section aria-labelledby="careful">
          <h2 id="careful">Read this before you quote me</h2>
          <ul className="notes">
            <li>The piles are computer-made. I don’t know of a public list of real ones, so a real yard could save more or less.</li>
            <li>The pile can never lose to the best fixed shape, because it is allowed to pick that same shape. Only the size of the saving is news.</li>
            <li>I count new wood by the piece. Shops sell whole boards, so a real shopping trip is lumpier.</li>
            <li>One old board may be cut into two pieces. With no cutting at all, the three methods need {ft2(uncut.normal_plan_ft)}, {ft2(uncut.best_fixed_ft)} and {ft2(uncut.pile_picks_ft)} ft.</li>
            <li>“Likely” is a 95% interval from redrawing the piles 10,000 times.</li>
            <li>Two separately written programs worked out these three methods for every pile and agreed. They share the same rules, so a wrong rule would not show.</li>
          </ul>
          <p className="limits">{LIMITS}</p>
        </section>
      </main>
    </div>
    <Foot links={[["/", "Try your own boards"], ["/maths/", "One truss by hand"]]} />
    </>
  );
}
