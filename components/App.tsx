"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { design } from "@/lib/design";
import { MAX_SPAN_IN, MIN_SPAN_IN } from "@/lib/lumber";
import type { Board, Cant, DesignResult } from "@/lib/types";
import { EXAMPLE_IN, EXAMPLE_SPAN_IN, FAMILY_NAME, LIMITS, MAX_BOARDS, MAX_BOARD_IN, MIN_BOARD_IN, addBoards, atLeast, feet, feetInches, piecesOf, readLengths, type Piece } from "@/lib/words";
import { CutTable, PrintKit } from "./PrintKit";
import { Truss, woodColor, type Pose } from "./Truss";

const EXAMPLE = addBoards([], EXAMPLE_IN);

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

export function App() {
  const [pile, setPile] = useState<Board[]>(EXAMPLE);
  const [span, setSpan] = useState(EXAMPLE_SPAN_IN);
  const [oldOnly, setOldOnly] = useState(false);
  const [built, setBuilt] = useState(false);
  const [mine, setMine] = useState(false);
  const [gone, setGone] = useState<{ board: Board; at: number } | null>(null);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [loaded, setLoaded] = useState(false);
  const top = useRef<HTMLElement>(null);
  const bars = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    const saved = fromAddress();
    if (saved) { setPile(saved.pile); setSpan(saved.span); setOldOnly(saved.oldOnly); setMine(true); }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || (!mine && span === EXAMPLE_SPAN_IN && !oldOnly)) return;
    const q = `?span=${span / 12}&b=${pile.map((b) => b.id + b.lengthIn).join("_")}${oldOnly ? "&old=1" : ""}`;
    history.replaceState(null, "", q);
  }, [loaded, mine, pile, span, oldOnly]);

  const result: DesignResult | null = useMemo(
    () => (built ? design({ boards: pile, spanIn: span, maxNewIn: oldOnly ? 0 : undefined }) : null),
    [built, pile, span, oldOnly],
  );
  const pieces = useMemo(() => (result?.kind === "roof" ? piecesOf(result) : []), [result]);
  const longest = Math.max(120, ...pile.map((b) => b.lengthIn));

  // Where a piece lies in the pile right now, in the drawing's own coordinates.
  const from = useRef<((p: Piece, svg: SVGSVGElement) => Pose | null) | null>(null);
  from.current = useCallback((p: Piece, svg: SVGSVGElement) => {
    const el = bars.current.get(p.boardId!), board = pile.find((b) => b.id === p.boardId);
    if (!el || !board) return null;
    const r = el.getBoundingClientRect(), s = svg.getBoundingClientRect(), scale = r.width / board.lengthIn;
    const len = p.cutIn * scale;
    return { x: r.left - s.left + p.startIn * scale + len / 2, y: r.top - s.top + r.height / 2, len, thick: r.height, turn: 0 };
  }, [pile]);

  const change = (next: Board[]) => { setPile(next); setMine(true); setGone(null); setNote(""); };
  const build = () => { setBuilt(true); requestAnimationFrame(() => top.current?.focus({ preventScroll: true })); scrollTo({ top: 0 }); };
  const remove = (b: Board) => { const at = pile.indexOf(b); change(pile.filter((o) => o !== b)); setGone({ board: b, at }); };
  const putBack = () => { if (gone) change([...pile.slice(0, gone.at), gone.board, ...pile.slice(gone.at)]); };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const { inches, bad } = readLengths(typed);
    if (!inches.length && !bad.length) { setNote("Type a length first, like 8 or 3 ft 4 in."); return; }
    const next = addBoards(pile, inches), left = inches.length - (next.length - pile.length);
    if (inches.length) change(next);
    setTyped(bad.join(", "));
    setNote([bad.length ? `I couldn’t use “${bad.join(", ")}”. Boards can be 6 in to 20 ft long, like 8 or 3 ft 4 in.` : "",
      left ? `The pile holds ${MAX_BOARDS} boards, so ${left} didn’t fit.` : ""].filter(Boolean).join(" "));
  };

  return (
    <>
      <div className="screen page" data-built={built}>
        <header className="bar">
          <Link href="/" className="name">Pile to Peak</Link>
          <Link href="/maths/">Check my maths</Link>
        </header>
        <main>
          <h1>Old boards pick the roof.</h1>

          {!result && (
            <div className="start">
              <button className="go" onClick={build}>Build a roof from this pile</button>
            </div>
          )}

          {result && (
            <section className="result" ref={top} tabIndex={-1} aria-label="Result">
              <div aria-live="polite">
                {result.kind === "roof" ? (
                  <p className="need" data-testid="need">
                    {result.match.newIn < 1e-6 ? <><b>No new wood</b> needed. The pile makes the whole {span / 12} ft truss.</>
                      : <><b>{feet(result.match.newIn)} ft</b> of new wood still needed for a {span / 12} ft truss</>}
                  </p>
                ) : <CantWords result={result} span={span} />}
              </div>
              {result.kind === "roof" && (
                <>
                  <Truss shape={result.shape} pieces={pieces} from={from} />
                  <p className="limits" data-testid="limits">{LIMITS}</p>
                  <div className="acts"><button className="go" onClick={() => print()}>Print the cut list</button></div>
                  <p className="key"><span className="ramp" style={{ background: `linear-gradient(90deg, ${woodColor(0)}, ${woodColor(1)})` }} />
                    Darker boards work harder. The hardest is at {Math.round(result.check.maxUse * 100)}% of its limit. This is a {FAMILY_NAME[result.shape.family]} shape, picked from {result.tried} I tried.</p>
                </>
              )}
              {result.kind === "cant" && result.missing.length > 0 && pile.length + result.missing.length <= MAX_BOARDS && (
                <div className="acts"><button className="go" onClick={() => change(addBoards(pile, result.missing.map((m) => Math.ceil(m.cutIn))))}>
                  {result.missing.length === 1 ? "I found one, add it" : "I found them, add them"}</button></div>
              )}
              {result.kind === "cant" && <p className="limits">{LIMITS}</p>}
            </section>
          )}

          <div className="side">
          <section className="pile" aria-label="The pile">
            <h2>{mine ? "Your pile" : "An example pile"}{built && pile.length > 0 && <small>Take a board out and the roof changes.</small>}</h2>
            {gone && <p className="undo" role="status">Took out board {gone.board.id}. <button onClick={putBack}>Put it back</button></p>}
            {!pile.length && <p>The pile is empty. Add your boards below.</p>}
            <ul>
              {pile.map((b) => {
                const cuts = pieces.filter((p) => p.boardId === b.id);
                return (
                  <li key={b.id} data-idle={result?.kind === "roof" && !cuts.length}>
                    <span className="letter">{b.id}</span>
                    <span className="lane">
                      <span className="board" ref={(n) => { if (n) bars.current.set(b.id, n); else bars.current.delete(b.id); }} style={{ width: `${(b.lengthIn / longest) * 100}%` }}>
                        {cuts.map((p) => <span key={p.barId} className="piece" style={{ left: `${(p.startIn / b.lengthIn) * 100}%`, width: `${(p.cutIn / b.lengthIn) * 100}%`, background: woodColor(p.check.use) }} />)}
                        <span className="len">{feetInches(b.lengthIn)}</span>
                      </span>
                    </span>
                    <button className="out" onClick={() => remove(b)} aria-label={`Take out board ${b.id}, ${feetInches(b.lengthIn)}`}>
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
              <label htmlFor="len">Lengths of your old 2x4s, in feet</label>
              <div className="row">
                <input id="len" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="8, 6.5, 3 ft 4 in" autoComplete="off" aria-describedby="note" />
                <button className="plain" type="submit">Add</button>
              </div>
              <p id="note" role="status">{note}</p>
            </form>
            <div className="row">
              <button className="plain" onClick={() => change([])}>Empty the pile</button>
              <button className="plain" onClick={() => { change(EXAMPLE); setMine(false); setSpan(EXAMPLE_SPAN_IN); setOldOnly(false); history.replaceState(null, "", location.pathname); }}>Example pile</button>
            </div>
            <label className="pick">Truss width
              <select value={span} onChange={(e) => setSpan(Number(e.target.value))}>
                {Array.from({ length: (MAX_SPAN_IN - MIN_SPAN_IN) / 12 + 1 }, (_, i) => MIN_SPAN_IN + i * 12).map((s) => <option key={s} value={s}>{s / 12} ft</option>)}
              </select>
            </label>
            <label className="tick"><input type="checkbox" checked={oldOnly} onChange={(e) => setOldOnly(e.target.checked)} /> Old wood only, nothing new</label>
          </section>
          </div>

          {result?.kind === "roof" && (
            <section className="list" aria-label="Cut list">
              <h2>Cut list</h2>
              <CutTable roof={result} pieces={pieces} boards={pile} />
            </section>
          )}
        </main>
      </div>
      {result?.kind === "roof" && <PrintKit roof={result} pieces={pieces} boards={pile} />}
    </>
  );
}

function CantWords({ result, span }: { result: Cant; span: number }) {
  const [first, ...rest] = result.missing;
  return (
    <div className="need" data-testid="cant">
      <p><b>This pile can’t make a {span / 12} ft truss.</b></p>
      {first ? <p>{result.reason === "pile-too-short" ? "No board here fits any piece of it. " : ""}
        {rest.length ? "Missing boards" : "Missing board"}: {result.missing.map((m) => atLeast(m.cutIn)).join(", ")}{rest.length ? ", or longer each." : ", or longer."}</p>
        : <p>None of the {result.tried} shapes I tried holds up in 2x4s at this width.</p>}
    </div>
  );
}
