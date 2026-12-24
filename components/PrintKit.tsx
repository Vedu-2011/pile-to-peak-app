import { DF_L_NO2_2X4 as W, DEFAULT_LOAD, DEFAULT_TRIM_IN } from "@/lib/lumber";
import type { Board, Roof, Shape } from "@/lib/types";
import { FAMILY_NAME, LIMITS, ROLE_NAME, atLeast, feet, feetInches, jobInWords, limitInWords, percent, roofSlope, type Piece } from "@/lib/words";
import type { Shopping } from "@/lib/shopping";
import { YARD, shopLine, ShopCuts } from "./Shop";
import { Truss } from "./Truss";
import { woodColor } from "./wood";

export function CutTable({ roof, pieces, boards, tick }: { roof: Roof; pieces: Piece[]; boards: Board[]; tick?: boolean }) {
  const long = new Map(boards.map((b) => [b.id, b.lengthIn]));
  const order = [...pieces].sort((a, b) => Number(!a.boardId) - Number(!b.boardId) || a.tag.localeCompare(b.tag, "en", { numeric: true }));
  return (
    <table className="cuts saw">
      <thead><tr><th scope="col">Write on it</th><th scope="col">Cut to</th><th scope="col">Cut from</th><th scope="col">Goes</th><th scope="col">Working at</th>{tick && <th scope="col">Done</th>}</tr></thead>
      <tbody>
        {order.map((p) => (
          <tr key={p.barId} data-new={!p.boardId || undefined}>
            <th scope="row">{p.tag}</th>
            <td>{feetInches(p.cutIn)}</td>
            <td>{p.boardId ? `Board ${p.boardId}, ${feetInches(long.get(p.boardId)!)}` : "New 2x4"}</td>
            <td>{ROLE_NAME[roof.shape.bars.find((b) => b.id === p.barId)!.role]}, {p.tilt === 0 ? "level" : p.tilt === 90 ? "upright" : `${p.tilt}° from level`}</td>
            <td><span className="use"><i style={{ width: percent(p.check.use), background: woodColor(p.check.use) }} /></span>{percent(p.check.use)}</td>
            {tick && <td><span className="box" /></td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The whole truss in thin lines, with one piece filled in: this is where the board goes. */
function Spot({ shape, barId }: { shape: Shape; barId: string }) {
  const k = 200 / shape.spanIn, h = shape.riseIn * k;
  const line = (b: Shape["bars"][number]) => { const p = shape.joints[b.a]!, q = shape.joints[b.b]!; return `M${p.x * k} ${h - p.y * k}L${q.x * k} ${h - q.y * k}`; };
  return (
    <svg className="spot" viewBox={`-6 -6 212 ${h + 12}`} aria-hidden="true" fill="none" stroke="#000" strokeLinecap="round">
      <path d={shape.bars.map(line).join("")} strokeWidth={1.2} />
      <path d={line(shape.bars.find((b) => b.id === barId)!)} strokeWidth={8} />
    </svg>
  );
}

/** Three printed parts: the cut list, tags for the boards, and a page for the reviewer. */
export function PrintKit({ roof, pieces, boards, shop }: { roof: Roof; pieces: Piece[]; boards: Board[]; shop: Shopping | null }) {
  const old = pieces.filter((p) => p.boardId), fresh = pieces.filter((p) => !p.boardId);
  const span = roof.shape.spanIn / 12, slope = roofSlope(roof.shape);
  return (
    <div className="kit" data-testid="kit">
      <section>
        <h2>Cut list for one {span} ft truss</h2>
        <p className="limits">{LIMITS}</p>
        <Truss shape={roof.shape} pieces={pieces} print />
        <p>Shape: {FAMILY_NAME[roof.shape.family]}, {feetInches(roof.shape.riseIn)} tall. Roof slope: {slope.rise}, so it rises {roof.shape.pitch} in for every 12 in across, {slope.degrees} from level. {fresh.length ? `Dashed pieces are new wood: ${feet(roof.match.newIn)} ft in all (${fresh.map((p) => atLeast(p.cutIn)).join(", ")}).` : "No new wood needed."}</p>
        {shop && shop.buy.length > 0 && <><p>{shopLine(shop)} {YARD}</p><ShopCuts shop={shop} pieces={pieces} /></>}
        <CutTable roof={roof} pieces={pieces} boards={boards} tick />
        <p>Every length has {DEFAULT_TRIM_IN} in added to the line between its joints, so the ends can be trimmed to fit.</p>
      </section>
      <section className="newpage">
        <h2>Board labels</h2>
        <p>Cut these out, or write the same words on the wood in ink that won’t wash off. The thick line shows where each board goes.</p>
        <div className="labels">
          {old.map((p) => <div key={p.barId} className="label"><strong>{p.tag}</strong><span>SALVAGED<br />Cut to {feetInches(p.cutIn)}</span><Spot shape={roof.shape} barId={p.barId} /></div>)}
        </div>
      </section>
      <section className="newpage">
        <h2>For the plan reviewer</h2>
        <p className="limits">{LIMITS}</p>
        <ul>
          <li>Every board, old or new, is a 2x4 treated as Douglas Fir-Larch No. 2: bending {W.bendPsi.toLocaleString("en-US")}, tension {W.pullPsi}, compression {W.pushPsi.toLocaleString("en-US")}, stiffness {W.stiffPsi.toLocaleString("en-US")} psi (Oregon State lumber grading manual, Table 2.1). Bending, tension and compression already include the 2x4 size factors, 1.5, 1.5 and 1.15 (same NDS table as below).</li>
          <li>Reduced stiffness for bowing: {W.bowStiffPsi.toLocaleString("en-US")} psi (NDS 2018 Supplement, Table 4A). Bowing, slenderness and push-with-bending rules: NDS 2018, sections 3.7.1 and 3.9.2.</li>
          <li>Load, assumed: {DEFAULT_LOAD.psf} lb per sq ft on level ground, roof and snow together, even across the roof. Trusses {DEFAULT_LOAD.spacingIn} in apart. No ceiling or stored load on the bottom tie.</li>
          <li>Joints are treated as hinges on the centre lines. The roof deck is assumed to hold the top boards sideways.</li>
          <li>Sag, old nail holes and the condition of each board are not checked.</li>
        </ul>
        <table className="cuts">
          <thead><tr><th scope="col">Piece</th><th scope="col">Line length</th><th scope="col">Force</th><th scope="col">Closest limit</th><th scope="col">Share of limit</th></tr></thead>
          <tbody>
            {pieces.map((p) => (
              <tr key={p.barId}><th scope="row">{p.tag}</th><td>{feetInches(p.check.lengthIn)}</td><td>{jobInWords(p.check)}</td>
                <td>{limitInWords(p.check)}</td><td>{percent(p.check.use)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
