import type { BarCheck, Board, Family, Roof } from "./types";

export const LIMITS = "A design sketch, not a permit. Joints, wind, uplift and snow drift are not checked. Take it to your plan reviewer or an engineer.";

export const FAMILY_NAME: Record<Family, string> = {
  king: "king post", "king-struts": "king post with struts", queen: "queen post", fink: "Fink",
};

const EIGHTHS = ["", " 1/8", " 1/4", " 3/8", " 1/2", " 5/8", " 3/4", " 7/8"];

/** "8 ft 3 1/4 in". Rounds down to the eighth, so a piece never outgrows its board. */
export function feetInches(inches: number): string {
  const e = Math.floor(inches * 8 + 1e-6);
  const ft = Math.floor(e / 96), whole = Math.floor((e % 96) / 8), frac = EIGHTHS[e % 8]!;
  const rest = whole || frac ? `${whole || !frac ? whole : ""}${whole ? frac : frac.trim()} in` : "";
  return [ft ? `${ft} ft` : "", rest].filter(Boolean).join(" ") || "0 in";
}

/** Rounds up to a whole inch: for boards someone has to go and find. */
export const atLeast = (inches: number) => feetInches(Math.ceil(inches - 1e-6));

export const feet = (inches: number) => (inches / 12).toFixed(1);

export const MIN_BOARD_IN = 6;
export const MAX_BOARD_IN = 240;
export const MAX_BOARDS = 26;

/** Reads "8, 6.5, 3 ft 4 in, 40 in". A bare number means feet. */
export function readLengths(text: string): { inches: number[]; bad: string[] } {
  const inches: number[] = [], bad: string[] = [];
  for (const raw of text.split(/[,;\n]+/).map((t) => t.trim()).filter(Boolean)) {
    const t = raw.toLowerCase().replace(/[’′]/g, "'").replace(/[”″]/g, '"');
    const m = /^(?:(\d+(?:\.\d+)?)\s*(?:ft|feet|foot|'))?\s*(?:(\d+(?:\.\d+)?)\s*(?:in|inch|inches|"|'')?)?\.?$/.exec(t);
    const plain = /^\d+(?:\.\d+)?$/.exec(t);
    const v = plain ? Number(t) * 12 : m && (m[1] || m[2]) ? Number(m[1] ?? 0) * 12 + Number(m[2] ?? 0) : NaN;
    if (v >= MIN_BOARD_IN && v <= MAX_BOARD_IN) inches.push(Math.round(v * 8) / 8); else bad.push(raw);
  }
  return { inches, bad };
}

/** Letters are written on real boards, so a board keeps its letter for good. */
export function addBoards(pile: Board[], inches: number[]): Board[] {
  const out = [...pile];
  for (const lengthIn of inches) {
    const id = Array.from({ length: MAX_BOARDS }, (_, i) => String.fromCharCode(65 + i)).find((l) => !out.some((b) => b.id === l));
    if (!id) break;
    out.push({ id, lengthIn });
  }
  return out;
}

export interface Piece {
  /** What to write on the wood: "B", "B1", "B2", or "NEW 1". */
  tag: string;
  barId: string;
  boardId: string | null;
  cutIn: number;
  /** Where the piece starts along its old board. */
  startIn: number;
  /** Slope from level, degrees. */
  tilt: number;
  check: BarCheck;
}

export function piecesOf(roof: Roof, kerfIn = 0.125): Piece[] {
  const { shape, match, check } = roof;
  const total = new Map<string, number>();
  for (const f of match.fills) if (f.boardId) total.set(f.boardId, (total.get(f.boardId) ?? 0) + 1);
  const seen = new Map<string, { n: number; at: number }>();
  let fresh = 0;
  return match.fills.map((f, i) => {
    const bar = shape.bars[i]!, a = shape.joints[bar.a]!, b = shape.joints[bar.b]!;
    const tilt = Math.round((Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * 180) / Math.PI);
    let tag = "", startIn = 0;
    if (f.boardId === null) tag = `NEW ${++fresh}`;
    else {
      const s = seen.get(f.boardId) ?? { n: 0, at: 0 };
      tag = total.get(f.boardId)! > 1 ? `${f.boardId}${s.n + 1}` : f.boardId;
      startIn = s.at;
      seen.set(f.boardId, { n: s.n + 1, at: s.at + f.cutIn + kerfIn });
    }
    return { tag, barId: f.barId, boardId: f.boardId, cutIn: f.cutIn, startIn, tilt, check: check.bars[i]! };
  });
}

export const ROLE_NAME = { top: "roof edge", bottom: "bottom tie", web: "inside brace" } as const;

export function jobInWords(c: BarCheck): string {
  if (Math.abs(c.forceLb) < 1) return "Idle under an even load";
  return `${c.forceLb > 0 ? "Pulled" : "Pushed"} with ${Math.round(Math.abs(c.forceLb)).toLocaleString("en-US")} lb`;
}

export const percent = (use: number) => `${Math.max(use > 0.0001 ? 1 : 0, Math.round(use * 100))}%`;

export const EXAMPLE_IN = [107, 105, 98, 61, 56, 49, 37, 36, 36, 30];
export const EXAMPLE_SPAN_IN = 192;
