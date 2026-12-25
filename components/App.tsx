"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_TRIM_IN, MAX_SPAN_IN, MIN_SPAN_IN } from "@/lib/lumber";
import { search, warmUp } from "@/lib/search";
import { shopping } from "@/lib/shopping";
import type { Board, Cant, DesignInput, DesignResult, Roof } from "@/lib/types";
import { EXAMPLE_HINT, EXAMPLE_IN, EXAMPLE_SPAN_IN, FAMILY_NAME, LIMITS, MAX_BOARDS, MAX_BOARD_IN, MIN_BOARD_IN, aFt, aSlope, addBoards, atLeast, feet, feetInches, piecesOf, readLengths, roofSlope, whyNot, type Piece } from "@/lib/words";
import { Back } from "./Back";
import { Bar } from "./Bar";
import { Foot } from "./Foot";
import { Now } from "./Now";
import { HeroTruss } from "./HeroTruss";
import { CutTable, PrintKit } from "./PrintKit";
import { Shop, shopLine } from "./Shop";
import type { Pose } from "./layout";
import { Truss } from "./Truss";
import { grain, woodColor } from "./wood";

/** A missing board this long, 10 ft, fills the width. */
const MISSING_FULL_IN = 120;

const EXAMPLE = addBoards([], EXAMPLE_IN);
const EXAMPLE_INPUT: DesignInput = { boards: EXAMPLE, spanIn: EXAMPLE_SPAN_IN };
/** Under this width the roof sits below the pile instead of beside it. */
const isPhone = () => innerWidth < 960;
const glideTo = (id: string, block: ScrollLogicalPosition = "start") => document.getElementById(id)?.scrollIntoView({ block, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
const clock = () => performance.now();
/** The roof and its number are both whole on the screen. */
const roofShows = () => { const all = [...document.querySelectorAll("#result .need, #result .truss")]; return all.length > 0 && all.every((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }); };
const write = (pile: Board[]) => pile.map((b) => b.id + b.lengthIn).join("_");

function fromAddress(): { pile: Board[]; span: number; oldOnly: boolean } | null {
  const q = new URLSearchParams(location.search);
  if (!q.has("b")) return null;
  // 26 boards need far less than 2,000 characters. A made-up link can hold much more, and reading it all would stall the page.
  const pile = (q.get("b") ?? "").slice(0, 2000).split("_").flatMap((t): Board[] => {
    const m = /^([A-Z])(\d+(?:\.\d+)?)$/.exec(t);
    const lengthIn = Number(m?.[2]);
    return m && lengthIn >= MIN_BOARD_IN && lengthIn <= MAX_BOARD_IN ? [{ id: m[1]!, lengthIn }] : [];
  }).filter((b, i, all) => all.findIndex((o) => o.id === b.id) === i);
  const ft = Math.round(Number(q.get("span")));
  const span = ft * 12 >= MIN_SPAN_IN && ft * 12 <= MAX_SPAN_IN ? ft * 12 : EXAMPLE_SPAN_IN;
  return { pile, span, oldOnly: q.get("old") === "1" };
}

/** `example` is the example pile's own answer, worked out by the engine when the page is built. */
export function App({ example, children }: { example: Roof; children: React.ReactNode }) {
  const known = useMemo(() => ({ input: EXAMPLE_INPUT, result: example as DesignResult }), [example]);
  const [pile, setPile] = useState<Board[]>(EXAMPLE);
  const [span, setSpan] = useState(EXAMPLE_SPAN_IN);
  const [oldOnly, setOldOnly] = useState(false);
  const [play, setPlay] = useState(0);
  const [gone, setGone] = useState<{ board: Board; at: number } | null>(null);
  // On a phone, the board whose move took the page from the pile to the roof.
  const [moved, setMoved] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [last, setLast] = useState<{ input: DesignInput; result: DesignResult } | null>(known);
  const [note, setNote] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  // While the boards fly out of the pile, the answer waits until the roof is standing.
  const [up, setUp] = useState(true);
  const onUp = useCallback(() => setUp(true), []);
  const top = useRef<HTMLElement>(null);
  const widthBox = useRef<HTMLSelectElement>(null), oldBox = useRef<HTMLInputElement>(null), lengthBox = useRef<HTMLTextAreaElement>(null);
  const bars = useRef(new Map<string, HTMLElement>());
  const used = useRef(new Set<string>());
  const focusNext = useRef<string | null>(null), glide = useRef(false), left = useRef(-Infinity);
  const mine = write(pile) !== write(EXAMPLE), plain = !mine && span === EXAMPLE_SPAN_IN && !oldOnly;

  const build = () => { (window as { earlyTap?: boolean }).earlyTap = false; setUp(false); setPlay((n) => n + 1);
    glideTo(isPhone() ? "result" : "bench");
    top.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const saved = fromAddress();
    // The page is built ahead of time, so the address can only be read once it is open.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) { setPile(saved.pile); setSpan(saved.span); setOldOnly(saved.oldOnly); setLast(null); }
    // A width, tick or length entered before the code had loaded is kept too.
    const picked = Number(widthBox.current!.value), text = lengthBox.current!.value;
    if (picked !== EXAMPLE_SPAN_IN) { setSpan(picked); setLast(null); }
    if (oldBox.current!.checked) { setOldOnly(true); setLast(null); }
    if (text) setTyped(text);
    setLoaded(true);
    warmUp();
    if ((window as { earlyTap?: boolean }).earlyTap) build();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    history.replaceState(null, "", plain ? location.pathname : `?span=${span / 12}&b=${write(pile)}${oldOnly ? "&old=1" : ""}`);
  }, [loaded, plain, pile, span, oldOnly]);

  // The button that was pressed is gone after some changes, so move the keyboard to the next useful place.
  useEffect(() => {
    if (focusNext.current) document.getElementById(focusNext.current)?.focus({ preventScroll: true });
    focusNext.current = null;
    if (glide.current) glideTo("result");
    glide.current = false;
  }, [pile]);

  const input = useMemo<DesignInput>(() => (plain ? EXAMPLE_INPUT : { boards: pile, spanIn: span, maxNewIn: oldOnly ? 0 : undefined }), [plain, pile, span, oldOnly]);
  useEffect(() => {
    if (!loaded) return;
    if (input !== EXAMPLE_INPUT) return search(input, (result) => setLast({ input, result }));
    const t = setTimeout(() => setLast(known));
    return () => clearTimeout(t);
  }, [loaded, input, known]);
  const answer = plain ? known : last;
  // While a new search runs, the last answer stays up, together with the pile and width it was worked out for.
  const result = answer?.result ?? null, busy = answer?.input !== input;
  const solvedPile = answer?.input.boards ?? pile, solvedSpan = answer?.input.spanIn ?? span;
  const pieces = useMemo(() => (result?.kind === "roof" ? piecesOf(result) : []), [result]);
  // Mirror-image roofs have twins that work equally hard, so name them all.
  const hardest = result?.kind === "roof" ? pieces.filter((p) => Math.round(p.check.use * 100) === Math.round(result.check.maxUse * 100)).map((p) => p.tag).sort() : [];
  const shop = useMemo(() => (answer?.result.kind === "roof" ? shopping(answer.result, answer.input.boards) : null), [answer]);
  const oldIn = pieces.reduce((sum, p) => sum + (p.boardId ? p.cutIn : 0), 0);
  const heroPieces = useMemo(() => piecesOf(example), [example]);
  const heard = useMemo(() => readLengths(typed).inches, [typed]);
  const longest = Math.max(120, ...pile.map((b) => b.lengthIn));
  // Room after the longest boards for their lengths, so a long fraction still fits a small phone.
  const room = Math.max(88, ...pile.filter((b) => b.lengthIn > longest * 0.75).map((b) => 18 + 7 * (feetInches(b.lengthIn).length + 7 * Number(answer?.result.kind === "roof" && !pieces.some((p) => p.boardId === b.id)))));

  // Where a piece lies in the pile right now, in the drawing's own coordinates.
  const from = useRef<((p: Piece, svg: SVGSVGElement) => Pose | null) | null>(null);
  useLayoutEffect(() => { from.current = (p, svg) => {
    const el = bars.current.get(p.boardId!), board = pile.find((b) => b.id === p.boardId);
    if (!el || !board) return null;
    const r = el.getBoundingClientRect(), s = svg.getBoundingClientRect(), scale = r.width / board.lengthIn;
    const len = p.cutIn * scale;
    return { x: r.left - s.left + p.startIn * scale + len / 2, y: r.top - s.top + r.height / 2, len, thick: r.height, turn: 0 };
  }; }, [pile]);

  // The box grows with what is typed, so a second line never runs into its edge.
  useLayoutEffect(() => {
    const box = lengthBox.current!;
    const fit = () => { box.style.height = "auto"; box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`; };
    fit();
    document.fonts.ready.then(() => { if (box.isConnected) fit(); });
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [typed]);

  const change = (next: Board[]) => { for (const b of pile) used.current.add(b.id); setPile(next); setGone(null); setMoved(null); setNote([]); };
  // A board went out or back. On a phone the roof may be off the screen, so go and show it. If not, the keyboard stays in the pile.
  const move = (b: Board, stay: string) => {
    // Right after "Back to the pile" the roof can still be sliding away.
    const go = isPhone() && (!roofShows() || clock() - left.current < 1000);
    if (go) setMoved(b.id);
    glide.current = go;
    focusNext.current = go ? "result" : stay;
  };
  const remove = (b: Board) => { const at = pile.indexOf(b); change(pile.filter((o) => o !== b)); setGone({ board: b, at }); move(b, "put-back"); };
  const putBack = () => { if (gone) { change([...pile.slice(0, gone.at), gone.board, ...pile.slice(gone.at)]); move(gone.board, `out-${gone.board.id}`); } };
  // "Put it back" sits at the top of the pile. A board that is back in can be far down a long one, so go to the board itself.
  const backToPile = () => {
    left.current = clock();
    document.getElementById(gone ? "put-back" : `out-${moved}`)?.focus({ preventScroll: true });
    if (gone) glideTo("pile"); else glideTo(`out-${moved}`, "center");
  };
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

  const fresh = !mine && span === EXAMPLE_SPAN_IN;
  return (
    <>
      <main className="screen">
        <div className="sky">
          <div className="wrap">
            <Bar onName={(e) => { e.preventDefault(); scrollTo({ top: 0 }); }} />
            <div className="hero">
              <h1>Old boards pick the roof.</h1>
              <p className="what">Got old 2x4s? Type their lengths and get a roof truss that needs the least new wood.</p>
              <button className="go" onClick={build}>{pile.length ? `Build a roof from ${pile.length} old ${pile.length === 1 ? "board" : "boards"}` : "Build a roof"}</button>
              {/* A tap that lands before the page's code has loaded is remembered, not lost. */}
              <script dangerouslySetInnerHTML={{ __html: "document.currentScript.previousElementSibling.addEventListener('click',function(){window.earlyTap=true},{once:true})" }} />
              <HeroTruss shape={example.shape} pieces={heroPieces} />
            </div>
          </div>
        </div>
          <div className="wrap bench" id="bench">
            {result && <Now result={result} pieces={pieces} busy={busy} />}
            <div className="panel">
              <section className="pile" id="pile" aria-label="The pile">
                <h2>{mine ? "Your pile" : "An example pile"}</h2>
                {gone && <p className="undo" role="status">Took out board {gone.board.id}. <button id="put-back" onClick={putBack}>Put it back</button></p>}
                {!pile.length ? <><p>The pile is empty. Type in your boards to start.</p><div className="rack" aria-hidden="true"><i /><i /><i /><i /></div></> : !gone && <p className="hint">Tap a board to take it out. {fresh && <span>{EXAMPLE_HINT}</span>}</p>}
                <ul hidden={!pile.length}>
                  {pile.map((b, n) => {
                    // A new pile can reuse the letters, so only mark boards the answer was worked out for.
                    const solved = plain || solvedPile.includes(b), cuts = solved ? pieces.filter((p) => p.boardId === b.id) : [], spare = result?.kind === "roof" && solved && !cuts.length;
                    const wide = `calc((100% - ${room}px) * ${b.lengthIn / longest})`;
                    return (
                      <li key={b.id} data-far={pile.slice(n).some((o) => o.lengthIn > longest * 0.8) || undefined}>
                        <button className="out" id={`out-${b.id}`} onClick={() => remove(b)}>
                          <span className="hear">Take out board {b.id}, </span>
                          <span className="lane" style={{ marginLeft: [0, 9, 3, 12, 5, 0, 8][n % 7] }}>
                            <span className="board" aria-hidden="true" data-spare={spare || undefined} ref={(el) => { if (el) bars.current.set(b.id, el); else bars.current.delete(b.id); }} style={{ width: wide, marginRight: `max(0px, 36px - ${wide})`, "--grain": `url(${grain(n)})` } as React.CSSProperties}>
                              {cuts.map((p) => <span key={p.barId} className="piece" style={{ left: `${(p.startIn / b.lengthIn) * 100}%`, width: `${(p.cutIn / b.lengthIn) * 100}%`, background: woodColor(p.check.use) }}><i>{p.tag}</i></span>)}
                              {!cuts.length && <i>{b.id}</i>}
                            </span>
                            <span className="len">{feetInches(b.lengthIn)}</span>{spare && <span className="spare">spare</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="result" id="result" aria-busy={busy} data-up={up || result?.kind === "cant"} ref={top} tabIndex={-1} aria-label="Result">
                {moved && <Back onBack={backToPile}>Board {moved} is {gone ? "out" : "back in"}</Back>}
                <h2>{result?.kind === "cant" ? "No roof yet" : "The roof it picks"}</h2>
                <div className="answer" aria-live="polite">
                  {!result && <p>Trying the shapes…</p>}
                  {result?.kind === "roof" && (
                    <p className={result.match.newIn < 1e-6 ? "need none" : "need"} data-testid="need">
                      {result.match.newIn < 1e-6 ? <><b>No new wood</b> <span>needed. The pile makes the whole {solvedSpan / 12}{"\u00a0"}ft truss.</span></>
                        : <><b>{feet(result.match.newIn)} ft</b> <span>of new wood still needed for {aFt(solvedSpan / 12)} truss.{" "}
                          {oldIn ? <strong>Old boards make the other {feet(oldIn)} ft.</strong> : "None of these boards fit it."}{shop && <> {shopLine(shop)}</>}</span></>}
                    </p>
                  )}
                  {result?.kind === "cant" && <CantWords result={result} span={solvedSpan} empty={!solvedPile.length} />}
                  {/* While the boards fly, the shapes it chose between. The answer takes this spot when the last one lands. */}
                  {result?.kind === "roof" && !up && <p className="trying" aria-hidden="true"><b>{result.tried}</b> <span>roof shapes tried. This one needs the least new wood.</span></p>}
                </div>
                {result?.kind === "roof" && (
                  <>
                    <Truss shape={result.shape} pieces={pieces} from={from} play={play} onUp={onUp} />
                    <p className="key"><span className="scale">Idle <span className="ramp" style={{ background: `linear-gradient(90deg, ${woodColor(0)}, ${woodColor(1)})` }} /> At its limit</span>
                      The darker an old board, the harder it works. {hardest.length > 1 ? `${hardest.slice(0, -1).join(", ")} and ${hardest.at(-1)} work` : `${hardest[0]} works`} hardest, at {Math.round(result.check.maxUse * 100)}%. This is a {FAMILY_NAME[result.shape.family]} shape at <span className="slope">{aSlope(result.shape)}</span> roof slope ({roofSlope(result.shape).degrees}), <b>picked from {result.tried} I tried.</b></p>
                    <div className="acts"><button className="go" disabled={busy} onClick={() => print()}>Print the cut list</button>
                      <button className="plain quiet" onClick={() => document.getElementById("len")?.focus()}>Use my own boards</button></div>
                    <p className="limits" data-testid="limits">{LIMITS}</p>
                  </>
                )}
                {result?.kind === "cant" && result.missing.length > 0 && pile.length + result.missing.length <= MAX_BOARDS && (
                  <div className="acts"><button className="go" disabled={busy} onClick={() => { change(addBoards(pile, result.missing.map((m) => Math.ceil(m.cutIn - 1e-6)), used.current)); focusNext.current = "result"; }}>
                    {result.missing.length === 1 ? "I found one, add it" : "I found them, add them"}</button></div>
                )}
                {result?.kind === "cant" && <p className="limits">{LIMITS}</p>}
              </section>

              <section className="yours" aria-label="Change the pile">
                <h3>Make it your pile</h3>
                <form onSubmit={add}>
                  <label htmlFor="len">Lengths of your old 2x4s, with a comma between boards</label>
                  <div className="row next">
                    <span aria-hidden="true">+</span>
                    <textarea ref={lengthBox} id="len" rows={1} value={typed} placeholder="8, 6.5, 3 ft 4 in" autoComplete="off" spellCheck={false}
                      aria-describedby="how read" aria-invalid={note.length > 0 && !!typed.trim()} onChange={(e) => { setTyped(e.target.value); setNote([]); }}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form!.requestSubmit(); } }} />
                    <button className="plain" type="submit">Add</button>
                  </div>
                  <p id="how">8 or 8 ft means feet. For inches write 40 in, or 3 ft 4 in.</p>
                  <p id="read">{heard.length > 0 && `I read ${heard.length} ${heard.length === 1 ? "board" : "boards"}: ${heard.map(feetInches).join(", ")}.`}</p>
                  <div id="note" role="status">{note.map((line, i) => <p key={i}>{line}</p>)}</div>
                  <p className="row again">
                    <button type="button" onClick={() => startOver([])}>Empty the pile</button>
                    <button type="button" onClick={() => { startOver(EXAMPLE); setSpan(EXAMPLE_SPAN_IN); setOldOnly(false); }}>Example pile</button>
                  </p>
                </form>
                <div className="size">
                <h3>Pick the width</h3>
                <div className="row">
                  <label className="pick">Truss width
                    <select ref={widthBox} value={span} onChange={(e) => setSpan(Number(e.target.value))}>
                      {Array.from({ length: (MAX_SPAN_IN - MIN_SPAN_IN) / 12 + 1 }, (_, i) => MIN_SPAN_IN + i * 12).map((s) => <option key={s} value={s}>{s / 12} ft</option>)}
                    </select>
                  </label>
                  <label className="tick"><input ref={oldBox} type="checkbox" checked={oldOnly} onChange={(e) => setOldOnly(e.target.checked)} /> Old wood only, nothing new</label>
                </div>
                <Width span={span} />
                </div>
              </section>

              {result?.kind === "roof" && (
                <section className="list" aria-label="Cut list" aria-busy={busy}>
                  <div>
                    <h2>Cut list for {aSlope(result.shape)} roof ({roofSlope(result.shape).degrees})</h2>
                    <CutTable roof={result} pieces={pieces} boards={solvedPile} />
                    <p className="trim">Every length has {DEFAULT_TRIM_IN} in added, so you can trim the ends to fit.</p>
                  </div>
                  {shop && <Shop shop={shop} pieces={pieces} />}
                </section>
              )}
            </div>
          </div>
          {children}
      </main>
      <Foot build links={[["/results/", "How 1,000 piles did"], ["/maths/", "One truss by hand"]]} />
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

/** How wide the truss will be, held up against the widest one there is. */
function Width({ span }: { span: number }) {
  const board = { x: 0, y: -8, width: 317, height: 16 };
  return (
    <div className="wide-as" aria-hidden="true">
      <svg className="most" viewBox="0 -8 600 120"><path d="M2 110L300 0L598 110Z" /></svg>
      {span < MAX_SPAN_IN && <small>up to {MAX_SPAN_IN / 12} ft</small>}
      <div style={{ width: `${(span / MAX_SPAN_IN) * 100}%` }}>
        <svg viewBox="0 -8 600 120">
          <path d="M30 98L300 8L570 98Z" fill="#fffaf2" />
          {[[0, 1], [1, 2]].map(([side, n]) => <g key={side} transform={side ? "translate(600 104) scale(-1 1) rotate(-18.2)" : "translate(0 104) rotate(-18.2)"}><rect {...board} fill={woodColor(0.3)} stroke="#5b2a10" strokeWidth={1.2} /><image href={grain(n!)} {...board} preserveAspectRatio="xMidYMid slice" /></g>)}
          <rect y={95} width={600} height={16} fill={woodColor(0.2)} stroke="#5b2a10" strokeWidth={1.2} /><image href={grain(0)} y={95} width={600} height={16} preserveAspectRatio="xMidYMid slice" />
        </svg>
        <p>{span / 12} ft</p>
      </div>
    </div>
  );
}
