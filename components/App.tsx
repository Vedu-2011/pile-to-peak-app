"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_TRIM_IN, MAX_SPAN_IN, MIN_SPAN_IN } from "@/lib/lumber";
import { search, warmUp } from "@/lib/search";
import { shopping } from "@/lib/shopping";
import type { Board, Cant, DesignInput, DesignResult } from "@/lib/types";
import { EXAMPLE_HINT, EXAMPLE_IN, EXAMPLE_SPAN_IN, FAMILY_NAME, LIMITS, PORTLAND_TEN_YEARS, MAX_BOARDS, MAX_BOARD_IN, MIN_BOARD_IN, aFt, aSlope, addBoards, atLeast, feet, feetInches, piecesOf, readLengths, roofSlope, whyNot, type Piece } from "@/lib/words";
import { Bar } from "./Bar";
import { Foot } from "./Foot";
import { Now } from "./Now";
import { HeroTruss, type Example } from "./HeroTruss";
import { CutTable, PrintKit } from "./PrintKit";
import { Shop, shopLine } from "./Shop";
import { IMPACT } from "@/lib/impact";
import { Truss, type Pose } from "./Truss";
import { woodColor } from "./wood";

/** A missing board this long, 10 ft, fills the width. */
const MISSING_FULL_IN = 120;

const EXAMPLE = addBoards([], EXAMPLE_IN);
const write = (pile: Board[]) => pile.map((b) => b.id + b.lengthIn).join("_");

function fromAddress(): { pile: Board[]; span: number; oldOnly: boolean } | null {
  const q = new URLSearchParams(location.search);
  if (!q.has("b")) return null;
  const pile = (q.get("b") ?? "").split("_").flatMap((t): Board[] => {
    const m = /^([A-Z])(\d+(?:\.\d+)?)$/.exec(t);
    const lengthIn = Number(m?.[2]);
    return m && lengthIn >= MIN_BOARD_IN && lengthIn <= MAX_BOARD_IN ? [{ id: m[1]!, lengthIn }] : [];
  }).filter((b, i, all) => all.findIndex((o) => o.id === b.id) === i);
  const ft = Math.round(Number(q.get("span")));
  const span = ft * 12 >= MIN_SPAN_IN && ft * 12 <= MAX_SPAN_IN ? ft * 12 : EXAMPLE_SPAN_IN;
  return { pile, span, oldOnly: q.get("old") === "1" };
}

export function App({ example }: { example: Example }) {
  const [pile, setPile] = useState<Board[]>(EXAMPLE);
  const [span, setSpan] = useState(EXAMPLE_SPAN_IN);
  const [oldOnly, setOldOnly] = useState(false);
  const [built, setBuilt] = useState(false);
  const [gone, setGone] = useState<{ board: Board; at: number } | null>(null);
  const [typed, setTyped] = useState("");
  const [answer, setAnswer] = useState<{ input: DesignInput; result: DesignResult } | null>(null);
  const [note, setNote] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  // The first answer is read out once the roof is standing. Later changes show theirs at once.
  const [up, setUp] = useState(false);
  const onUp = useCallback(() => setUp(true), []);
  const top = useRef<HTMLElement>(null);
  const bars = useRef(new Map<string, HTMLElement>());
  const used = useRef(new Set<string>());
  const focusNext = useRef<string | null>(null);
  const mine = write(pile) !== write(EXAMPLE);

  const build = () => { (window as { earlyTap?: boolean }).earlyTap = false; setBuilt(true); scrollTo({ top: 0 }); };

  useEffect(() => {
    const saved = fromAddress();
    // The page is built ahead of time, so the address can only be read once it is open.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) { setPile(saved.pile); setSpan(saved.span); setOldOnly(saved.oldOnly); }
    setLoaded(true);
    warmUp();
    if ((window as { earlyTap?: boolean }).earlyTap) build();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const plain = !mine && span === EXAMPLE_SPAN_IN && !oldOnly;
    history.replaceState(null, "", plain ? location.pathname : `?span=${span / 12}&b=${write(pile)}${oldOnly ? "&old=1" : ""}`);
  }, [loaded, mine, pile, span, oldOnly]);

  // The button that was pressed is gone after some changes, so move the keyboard to the next useful place.
  useEffect(() => {
    if (focusNext.current) document.getElementById(focusNext.current)?.focus({ preventScroll: true });
    focusNext.current = null;
  }, [pile]);

  const input = useMemo<DesignInput | null>(
    () => (built ? { boards: pile, spanIn: span, maxNewIn: oldOnly ? 0 : undefined } : null),
    [built, pile, span, oldOnly],
  );
  useEffect(() => (input ? search(input, (result) => setAnswer({ input, result })) : undefined), [input]);
  // While a new search runs, the last answer stays up, together with the pile and width it was worked out for.
  const result = answer?.result ?? null, busy = !!input && answer?.input !== input;
  const solvedPile = answer?.input.boards ?? pile, solvedSpan = answer?.input.spanIn ?? span;
  const answered = !!result;
  // The pressed button is gone once the first answer is in. Move the keyboard there, unless it has already moved on.
  useEffect(() => { if (answered && document.activeElement === document.body) top.current?.focus({ preventScroll: true }); }, [answered]);

  const pieces = useMemo(() => (result?.kind === "roof" ? piecesOf(result) : []), [result]);
  const shop = useMemo(() => (answer?.result.kind === "roof" ? shopping(answer.result, answer.input.boards) : null), [answer]);
  const oldIn = pieces.reduce((sum, p) => sum + (p.boardId ? p.cutIn : 0), 0);
  const heard = useMemo(() => readLengths(typed).inches, [typed]);
  const longest = Math.max(120, ...pile.map((b) => b.lengthIn));

  // Where a piece lies in the pile right now, in the drawing's own coordinates.
  const from = useRef<((p: Piece, svg: SVGSVGElement) => Pose | null) | null>(null);
  useLayoutEffect(() => { from.current = (p, svg) => {
    const el = bars.current.get(p.boardId!), board = pile.find((b) => b.id === p.boardId);
    if (!el || !board) return null;
    const r = el.getBoundingClientRect(), s = svg.getBoundingClientRect(), scale = r.width / board.lengthIn;
    const len = p.cutIn * scale;
    return { x: r.left - s.left + p.startIn * scale + len / 2, y: r.top - s.top + r.height / 2, len, thick: r.height, turn: 0 };
  }; }, [pile]);

  const change = (next: Board[]) => { for (const b of pile) used.current.add(b.id); setPile(next); setGone(null); setNote([]); };
  const remove = (b: Board) => { const at = pile.indexOf(b); change(pile.filter((o) => o !== b)); setGone({ board: b, at }); focusNext.current = "put-back"; };
  const putBack = () => { if (gone) { change([...pile.slice(0, gone.at), gone.board, ...pile.slice(gone.at)]); focusNext.current = `out-${gone.board.id}`; } };
  const startOver = (next: Board[]) => { change(next); used.current.clear(); };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const { inches, bad } = readLengths(typed);
    if (!inches.length && !bad.length) { setNote(["Type a length first, like 8 or 3 ft 4 in."]); return; }
    const next = addBoards(pile, inches, used.current), left = inches.length - (next.length - pile.length);
    if (inches.length) change(next);
    setTyped(bad.join(", "));
    const more = bad.length - 3;
    setNote([
      ...bad.slice(0, 3).map(whyNot),
      ...(more > 0 ? [`${more} more ${more === 1 ? "entry needs" : "entries need"} fixing too.`] : []),
      ...(left ? [`The pile holds ${MAX_BOARDS} boards, so ${left} didn’t fit.`] : []),
    ]);
  };

  return (
    <>
      <div className="screen page" data-built={!!result}>
        <Bar onName={(e) => { e.preventDefault(); scrollTo({ top: 0 }); }} />
        <main>
          <div className="hero">
            <h1>Old boards pick the roof.</h1>
            {!result && <p className="what">Got old 2x4s? Type their lengths and get a roof truss that needs the least new wood.</p>}
            {!result && <button className="go" onClick={build} aria-disabled={busy}>{busy ? "Trying the shapes…" : pile.length ? `Build a roof from ${pile.length} old ${pile.length === 1 ? "board" : "boards"}` : "Build a roof"}</button>}
            {/* A tap that lands before the page's code has loaded is remembered, not lost. */}
            {!result && <script dangerouslySetInnerHTML={{ __html: "document.currentScript.previousElementSibling.addEventListener('click',function(){window.earlyTap=true},{once:true})" }} />}
            {/* Only the example's own answer is known before the tap, so another pile or width shows no picture. */}
            {!result && !mine && span === EXAMPLE_SPAN_IN && !oldOnly && <HeroTruss {...example} />}
          </div>

          {result && (
            <section className="result" id="result" aria-busy={busy} data-up={up || result.kind === "cant"} ref={top} tabIndex={-1} aria-label="Result">
              <div aria-live="polite">
                {result.kind === "roof" ? (
                  <p className={result.match.newIn < 1e-6 ? "need none" : "need"} data-testid="need">
                    {result.match.newIn < 1e-6 ? <><b>No new wood</b> <span>needed. The pile makes the whole {solvedSpan / 12}{"\u00a0"}ft truss.</span></>
                      : <><b>{feet(result.match.newIn)} ft</b> <span>of new wood still needed for {aFt(solvedSpan / 12)} truss.{" "}
                        {oldIn ? <strong>Old boards make the other {feet(oldIn)} ft.</strong> : "None of these boards fit it."}{shop && <> {shopLine(shop)}</>}</span></>}
                  </p>
                ) : <CantWords result={result} span={solvedSpan} empty={!solvedPile.length} />}
              </div>
              {result.kind === "roof" && (
                <>
                  {/* While the boards fly, the shapes it chose between. The answer takes this spot when the last one lands. */}
                  {!up && <p className="trying" aria-hidden="true"><b>{result.tried}</b> <span>roof shapes tried. This one needs the least new wood.</span></p>}
                  <Truss shape={result.shape} pieces={pieces} from={from} onUp={onUp} />
                  <div className="under">
                  <p className="limits" data-testid="limits">{LIMITS}</p>
                  <div className="acts"><button className="go" disabled={busy} onClick={() => print()}>Print the cut list</button>
                    <button className="plain quiet own" onClick={() => document.getElementById("len")?.focus()}>Use my own boards</button></div>
                  <p className="key"><span className="scale">Idle <span className="ramp" style={{ background: `linear-gradient(90deg, ${woodColor(0)}, ${woodColor(1)})` }} /> At its limit</span>
                    Darker boards work harder. The hardest is at {Math.round(result.check.maxUse * 100)}%. This is a {FAMILY_NAME[result.shape.family]} shape at <span className="slope">{aSlope(result.shape)}</span> roof slope ({roofSlope(result.shape).degrees}), <b>picked from {result.tried} I tried.</b></p>
                  </div>
                </>
              )}
              {result.kind === "cant" && result.missing.length > 0 && pile.length + result.missing.length <= MAX_BOARDS && (
                <div className="acts"><button className="go" disabled={busy} onClick={() => { change(addBoards(pile, result.missing.map((m) => Math.ceil(m.cutIn - 1e-6)), used.current)); focusNext.current = "result"; }}>
                  {result.missing.length === 1 ? "I found one, add it" : "I found them, add them"}</button></div>
              )}
              {result.kind === "cant" && <p className="limits">{LIMITS}</p>}
            </section>
          )}

          <div className="side">
          {result && <Now result={result} pieces={pieces} busy={busy} />}
          <section className="pile" aria-label="The pile">
            <h2>{mine ? "Your pile" : "An example pile"}{result?.kind === "roof" && <small>{!mine && span === EXAMPLE_SPAN_IN ? EXAMPLE_HINT : "Take a board out and I’ll pick again."}</small>}</h2>
            {gone && <p className="undo" role="status">Took out board {gone.board.id}. <button id="put-back" onClick={putBack}>Put it back</button></p>}
            {!pile.length && <p>The pile is empty. Type in your boards to start.</p>}
            <ul>
              {pile.map((b) => {
                // A new pile can reuse the letters, so only mark boards the answer was worked out for.
                const known = solvedPile.includes(b), cuts = known ? pieces.filter((p) => p.boardId === b.id) : [];
                return (
                  <li key={b.id} data-idle={result?.kind === "roof" && known && !cuts.length}>
                    <span className="letter">{b.id}</span>
                    <span className="lane">
                      <span className="board" ref={(n) => { if (n) bars.current.set(b.id, n); else bars.current.delete(b.id); }} style={{ width: `${(b.lengthIn / longest) * 100}%` }}>
                        {cuts.map((p) => <span key={p.barId} className="piece" style={{ left: `${(p.startIn / b.lengthIn) * 100}%`, width: `${(p.cutIn / b.lengthIn) * 100}%`, background: woodColor(p.check.use) }}>{cuts.length > 1 && <i>{p.tag}</i>}</span>)}
                        <span className="len">{feetInches(b.lengthIn)}</span>
                        {result?.kind === "roof" && known && !cuts.length && <span className="spare">spare</span>}
                      </span>
                    </span>
                    <button className="out" id={`out-${b.id}`} onClick={() => remove(b)} aria-label={`Take out board ${b.id}, ${feetInches(b.lengthIn)}`}>
                      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2.4" /></svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="yours" aria-label="Change the pile">
            <h2>Make it your pile</h2>
            <form onSubmit={add}>
              <label htmlFor="len">Lengths of your old 2x4s, with a comma between boards</label>
              <p id="how">8 or 8 ft means feet. For inches write 40 in, or 3 ft 4 in.</p>
              <div className="row">
                <textarea id="len" rows={2} value={typed} placeholder="8, 6.5, 3 ft 4 in" autoComplete="off" spellCheck={false}
                  aria-describedby="how read" aria-invalid={note.length > 0 && !!typed.trim()} onChange={(e) => { setTyped(e.target.value); setNote([]); }}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form!.requestSubmit(); } }} />
                <button className="plain" type="submit">Add</button>
              </div>
              <p id="read">{heard.length > 0 && `I read ${heard.length} ${heard.length === 1 ? "board" : "boards"}: ${heard.map(feetInches).join(", ")}.`}</p>
              <div id="note" role="status">{note.map((line, i) => <p key={i}>{line}</p>)}</div>
            </form>
            <div className="row">
              <button className="plain quiet" onClick={() => startOver([])}>Empty the pile</button>
              <button className="plain quiet" onClick={() => { startOver(EXAMPLE); setSpan(EXAMPLE_SPAN_IN); setOldOnly(false); }}>Example pile</button>
            </div>
            <label className="pick">Truss width
              <select value={span} onChange={(e) => setSpan(Number(e.target.value))}>
                {Array.from({ length: (MAX_SPAN_IN - MIN_SPAN_IN) / 12 + 1 }, (_, i) => MIN_SPAN_IN + i * 12).map((s) => <option key={s} value={s}>{s / 12} ft</option>)}
              </select>
            </label>
            <label className="tick"><input type="checkbox" checked={oldOnly} onChange={(e) => setOldOnly(e.target.checked)} /> Old wood only, nothing new</label>
            {!result && <button className="go again" onClick={build} aria-disabled={busy}>Show me the roof</button>}
          </section>
          </div>

          {result?.kind === "roof" && (
            <section className="list" aria-label="Cut list">
              <h2>Cut list for {aSlope(result.shape)} roof ({roofSlope(result.shape).degrees})</h2>
              <CutTable roof={result} pieces={pieces} boards={solvedPile} />
              <p className="trim">Every length has {DEFAULT_TRIM_IN} in added, so you can trim the ends to fit.</p>
              {shop && <Shop shop={shop} pieces={pieces} />}
            </section>
          )}

          <section className="why" aria-label="What it saves">
            <p><b>{IMPACT.longest} ft or {IMPACT.app} ft</b> <span>of new 2x4 to buy for one 16 ft truss, starting from ten old boards. The first is the usual truss, cut longest boards first. The second is this app. In between, taking the closest fit each time gets to {IMPACT.closest} ft, and one good fixed shape gets to {IMPACT.fixed} ft. These are averages over 1,000 computer-made piles. <Link href="/results/">From 20 boards up, it saves almost nothing.</Link></span></p>
          </section>

          <section className="why" aria-label="Where old boards come from">
            <p><b>765 old buildings</b> <span>taken apart piece by piece in Portland, Oregon, and more than 4.8 million pounds of lumber kept for reuse. (<a href={PORTLAND_TEN_YEARS}>City of Portland, October 2026</a>) Those boards come in odd lengths. This app is for the small, awkward piles.</span></p>
          </section>
        </main>
      </div>
      <Foot links={[["/results/", "How 1,000 piles did"], ["/maths/", "One truss by hand"]]} />
      {result?.kind === "roof" && <PrintKit roof={result} pieces={pieces} boards={solvedPile} shop={shop} />}
    </>
  );
}

function CantWords({ result, span, empty }: { result: Cant; span: number; empty: boolean }) {
  const [first, ...rest] = result.missing;
  return (
    <div className="need" data-testid="cant">
      <p><b>{empty ? "No boards in the pile yet." : <>This pile can’t make {aFt(span / 12)} truss.</>}</b></p>
      {first ? <><p>{empty ? `This is what ${aFt(span / 12)} truss needs. ` : result.reason === "pile-too-short" ? "The roof that needs the least wood would use none of these boards. " : ""}
        {rest.length ? "Find these, or longer." : "Find this one, or longer."}</p>
        <div className="missing"><h3>{rest.length ? "Missing boards: " : "Missing board: "}</h3><ul>{result.missing.map((m) => <li key={m.barId} style={{ width: `${Math.min(100, (m.cutIn / MISSING_FULL_IN) * 100)}%` }}>{atLeast(m.cutIn)}</li>)}</ul></div></>
        : <p>None of the {result.tried} shapes I tried holds up in 2x4s at this width.</p>}
    </div>
  );
}
