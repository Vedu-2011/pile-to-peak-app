import type { Metadata } from "next";
import Link from "next/link";
import { Bar } from "@/components/Bar";
import { Foot } from "@/components/Foot";
import { MAIN, METHODS, TWO_PILES, TYPES, ft2, gainWords, pileLink, range } from "@/lib/results";
import { BOUGHT, BOUGHT_10, CARBON, IMPACT, WAYS, ft1 } from "@/lib/impact";
import { LIMITS, PORTLAND_TEN_YEARS } from "@/lib/words";

export const metadata: Metadata = { title: "Results: Pile to Peak", alternates: { canonical: "/results/" } };

const longest = Math.max(...TYPES.flatMap((t) => METHODS.map((m) => t[m.key])));
const wide = (ft: number, most: number) => ({ width: `${(ft / most) * 100}%` });

/** New wood against pile size. The pale band is what letting the pile pick saves over the best fixed shape. */
function Chart({ w, h, name }: { w: number; h: number; name: "wide" | "small" }) {
  const sizes = TYPES.filter((t) => t.key.startsWith("n")), big = name === "wide";
  const left = 8, right = 14, top = 30, foot = 58, most = sizes[0]!.boards, last = sizes[sizes.length - 1]!.boards;
  const x = (n: number) => left + ((n - most) / (last - most)) * (w - left - right), y = (ft: number) => h - foot - (ft / longest) * (h - top - foot);
  const line = (key: (typeof METHODS)[number]["key"]) => sizes.map((t) => `${x(t.boards).toFixed(1)} ${y(t[key]).toFixed(1)}`);
  const look = { normal_plan_ft: "#56748c", best_fixed_ft: "#17324a", pile_picks_ft: "#a4480f" } as const;
  // The names sit in the empty corner, in the same order as the lines.
  const keyX = big ? 700 : 150, keyY = big ? 70 : 58, step = big ? 34 : 28;
  return (
    <svg className={`chart ${name}`} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`New wood per truss falls as piles grow. ${sizes.map((t) => `${t.boards} boards: ${METHODS.map((m) => `${m.name.toLowerCase()} ${ft2(t[m.key])} ft`).join(", ")}`).join(". ")}.`}>
      <path d={`M${line("best_fixed_ft").join("L")}L${line("pile_picks_ft").reverse().join("L")}Z`} fill="#fff" />
      {METHODS.map((m) => <path key={m.key} d={`M${line(m.key).join("L")}`} fill="none" stroke={look[m.key]} strokeWidth={big ? 5 : 4} strokeLinejoin="round" strokeLinecap="round" />)}
      {METHODS.map((m, i) => (
        <g key={m.key}>
          <path d={`M${keyX} ${keyY + i * step - 5}h${big ? 40 : 26}`} stroke={look[m.key]} strokeWidth={big ? 5 : 4} strokeLinecap="round" />
          <text x={keyX + (big ? 56 : 38)} y={keyY + i * step} style={{ fontWeight: 700 }}>{m.name}</text>
        </g>
      ))}
      <rect x={keyX - 2} y={keyY + 3 * step - 13} width={big ? 44 : 30} height={14} fill="#fff" />
      <text x={keyX + (big ? 56 : 38)} y={keyY + 3 * step}>What picking saves</text>
      {sizes.filter((t) => big || t.boards !== 10 && t.boards !== 6).map((t) => <text key={t.key} x={x(t.boards)} y={h - 30} textAnchor={t.boards === most ? "start" : t.boards === last ? "end" : "middle"}>{t.boards}</text>)}
      <text x={left} y={h - 8}>old boards in the pile</text>
      <text x={left} y={18}>{ft2(longest)} ft of new wood</text>
    </svg>
  );
}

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
        <h1>Ten old boards: buy {IMPACT.app}{"\u00a0"}ft of new wood, not {IMPACT.longest}. <span>Big piles save almost nothing.</span></h1>
        <p className="lead">I ran {MAIN.piles.toLocaleString("en-US")} computer-made piles of each kind. The {IMPACT.longest} ft is the usual truss, cut longest boards first. Taking the closest fit each time gets to {IMPACT.closest} ft. One good fixed shape, the toughest rival I could set, gets to {IMPACT.fixed} ft. Against that, the app saves about a foot on average at best.</p>

        <section aria-labelledby="shop">
          <h2 id="shop">What you would buy at the shop</h2>
          <p>Average feet of whole new 2x4s for one 16 ft truss, from ten old boards of 2 to 10 ft. Made all from new boards, it takes {BOUGHT_10.ways.allNew.bought_ft} ft.</p>
          <ul className="planks" data-testid="bought">
            {WAYS.map((w) => (
              <li key={w.key}>
                <div><h3>{w.name}</h3><p>{w.how}</p></div>
                <p className="amount"><b>{ft1(BOUGHT_10.ways[w.key].bought_ft)} ft</b> <span>likely {BOUGHT_10.ways[w.key].bought_ci.map(ft1).join(" to ")}</span></p>
                <span className="fresh" style={wide(BOUGHT_10.ways[w.key].bought_ft, BOUGHT_10.ways.longest.bought_ft)} />
              </li>
            ))}
          </ul>
          <p className="lead"><b>That is {Math.round(BOUGHT_10.app_against.longest.saves_share * 100)}% less than longest boards first.</b> Most of it comes from a better shape and better matching. Letting each pile pick adds the last {ft1(BOUGHT_10.app_against.fixed.saves_ft)} ft, and on {BOUGHT_10.app_against.fixed.piles_same} of the 1,000 piles it adds nothing.</p>
          <div className="scroll bykind" tabIndex={0} role="region" aria-label="Feet bought for every kind of pile"><table className="cuts" data-testid="bought-kinds">
            <thead><tr><th scope="col">Old boards</th><th scope="col">Longest first</th><th scope="col">Closest fit</th><th scope="col">Best fixed shape</th><th scope="col">This app</th><th scope="col">Saved on most piles</th></tr></thead>
            <tbody>{BOUGHT.map((t) => { const [lo, hi] = t.app_against.longest.saves_middle_80; return (
              <tr key={t.key}><td>{t.boards} of {t.lengths_ft[0]} to {t.lengths_ft[1]} ft</td><td>{ft1(t.ways.longest.bought_ft)}</td><td>{ft1(t.ways.closest.bought_ft)}</td><td>{ft1(t.ways.fixed.bought_ft)}</td><td>{ft1(t.ways.app.bought_ft)}</td>
                <td>{t.real_help_against_longest_first ? hi ? `${lo} to ${hi} ft` : "0 ft" : "No real help"}</td></tr>); })}</tbody>
          </table></div>
          <p>The last column is against longest first, leaving out the best and worst tenth of the piles. I call a saving under half a foot “no real help”. With 20 boards or more, or boards of 6 to 9 ft, the plain way already buys next to nothing. With 4 boards you still buy {ft1(BOUGHT[0]!.ways.app.bought_ft)} ft, because the pile is too small.</p>
          <p>In carbon it is small. Making the {ft1(BOUGHT_10.app_against.longest.saves_ft)} ft saved on one truss gives off about {CARBON.n10_saved_kg.toFixed(1)} kg of CO2e, using the <a href={CARBON.source}>2020 average for North American softwood lumber</a> ({CARBON.kg_co2e_per_m3} kg per cubic metre). That leaves out hauling, metal plates and taking the old building apart.</p>
        </section>

        <section aria-labelledby="three">
          <h2 id="three">The same ten boards, counted by the piece</h2>
          <p>This was my first test. It counts only the new pieces, not the offcuts of the boards they come from. The normal plan here takes the first old board that fits.</p>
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
          <p className="lead"><b>From 16 boards up, letting the pile pick makes no real difference.</b> Average new wood per truss, for piles of boards 2 to 10 ft long.</p>
          <Chart w={1000} h={440} name="wide" />
          <Chart w={343} h={330} name="small" />
          <details className="every">
          <summary>See all ten kinds, with the numbers</summary>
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
          </details>
          <p>I call anything under 0.1 ft “no gain”. If the likely range crosses 0.1, I call it “too close to call”. I wrote both rules down before the run. My public repo can’t prove that order. Ten boards of 4 to 8 ft only just count as no gain.</p>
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

        <section aria-labelledby="others">
          <h2 id="others">Next to other people’s work</h2>
          <p>Designing from old parts is an active field, and these studies go further than this app.</p>
          <ul className="notes">
            <li><a href="https://infoscience.epfl.ch/record/255199">Brütting and others, 2019</a>, designed a train station roof from the steel of old power-line pylons, moving the joints to suit the parts. They found up to 63% less environmental impact than a new design.</li>
            <li><a href="https://doi.org/10.3389/fbuil.2020.00057">Brütting and others, 2020</a>, choose which old steel parts to use and how to cut them, with a proof that the answer is the best one. They found up to 35% less greenhouse gas.</li>
            <li><a href="https://doi.org/10.1088/2634-4505/ae7f4a">Mutale, Hingorani and Köhler, 2026</a>, design whole timber roofs from old stock under the European code. As the stock shrinks, their roofs get heavier. Their runs took one to six hours.</li>
            <li><a href="https://research.fs.usda.gov/treesearch/37173">Bergman and others, 2010</a>, measured that making new framing lumber takes about 11 times the energy of recovering old lumber.</li>
          </ul>
          <p>Mine is much smaller: one 2x4 truss, 288 shapes, lengths only. You can type in a pile and get a cut list in the browser.</p>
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
            <li>Counted by the piece, the pile can never lose to the best fixed shape, because it may pick that same shape. Counted in whole shop boards it can: the app bought more on {BOUGHT[0]!.app_against.fixed.piles_more} of the 1,000 piles of 4 boards and {BOUGHT[1]!.app_against.fixed.piles_more} of the 1,000 piles of 6.</li>
            <li>Feet bought are for one truss, with shop boards of 8, 10, 12, 14 and 16 ft. A whole roof would use up the offcuts, so the gap would shrink. The fixed shape and the app may also pick a flatter roof than the usual truss.</li>
            <li>One old board may be cut into two pieces. With no cutting at all, the three methods need {ft2(uncut.normal_plan_ft)}, {ft2(uncut.best_fixed_ft)} and {ft2(uncut.pile_picks_ft)} ft.</li>
            <li>“Likely” is a 95% interval from redrawing the piles 10,000 times.</li>
            <li>Two separately written programs worked out every method for every pile and agreed. They share the same rules, so a wrong rule would not show.</li>
          </ul>
          <p className="limits">{LIMITS}</p>
        </section>
      </main>
    </div>
    <Foot links={[["/", "Try your own boards"], ["/maths/", "One truss by hand"]]} />
    </>
  );
}
