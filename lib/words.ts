import type { BarCheck, Board, Family, Roof, Shape } from "./types";

export const LIMITS = "A design sketch, not a permit. Joints, wind, uplift and snow drift are not checked. Take it to your plan reviewer or an engineer.";

/** Portland's own page: 765 buildings, more than 4.8 million pounds of lumber kept. */
export const PORTLAND_TEN_YEARS = "https://www.portland.gov/bps/garbage-recycling/decon/news/2026/10/15/10-years-deconstruction-how-portland-turned-old";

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

/** "a 16 ft", but "an 8 ft". Good for every width up to 20 ft. */
export const aFt = (ft: number) => `${[8, 11, 18].includes(ft) ? "an" : "a"} ${ft} ft`;

/** The roof slope of a finished drawing: inches up for every 12 across, and whole degrees from level, as in the cut list. */
export function roofSlope(s: Shape): { rise: string; degrees: string } {
  return { rise: `${s.pitch}-in-12`, degrees: `${Math.round((Math.atan2(s.riseIn, s.spanIn / 2) * 180) / Math.PI)}°` };
}

/** "a 5-in-12", but "an 8-in-12". */
export const aSlope = (s: Shape) => `${s.pitch === 8 ? "an" : "a"} ${roofSlope(s).rise}`;

export const MIN_BOARD_IN = 6;
export const MAX_BOARD_IN = 240;
export const MAX_BOARDS = 26;

// A decimal and a fraction together, like 8.5 1/2, is a typing slip, not 9.
const NUM = String.raw`(\d+[ -]\d+\/\d+|\d+(?:\.\d*)?|\.\d+|\d+\/\d+)`;
const BARE = new RegExp(`^${NUM}$`);
const FEET_INCHES = new RegExp(String.raw`^(?:${NUM}\s*(?:feet|foot|ft\.?|')\s*-?\s*)?(?:${NUM}\s*(?:inches|inch|in\.?|"|'')?)?$`);

/** "6", "6.5", "6 1/2", "1/2". */
function amount(t = "0"): number {
  return t.split(/[ -]/).reduce((sum, part) => {
    const [a, b] = part.split("/");
    if (b === undefined) return sum + Number(a);
    // "8/6" is someone's 8 ft 6 in, not eight sixths of a foot, so only real fractions count.
    return Number(a) < Number(b) ? sum + Number(a) / Number(b) : NaN;
  }, 0);
}

const SIGNS: Record<string, string> = { "½": "1/2", "¼": "1/4", "¾": "3/4", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8" };

/** Phones turn 1/2 into ½. The spaces keep it apart from the digits beside it. */
const tidy = (raw: string) => raw.toLowerCase().replace(/(?:(?<=\d)-)?([½¼¾⅛⅜⅝⅞])/g, (_, c: string) => ` ${SIGNS[c]} `).replace(/[’′]/g, "'").replace(/[”″]/g, '"').replace(/\s+/g, " ").trim();

/** Inches, or null when it isn't a length at all. */
function toInches(raw: string): { v: number; bare: boolean; extra: number } | null {
  const t = tidy(raw);
  if (BARE.test(t)) return { v: amount(t) * 12, bare: true, extra: 0 };
  const m = FEET_INCHES.exec(t);
  if (!m || (!m[1] && !m[2])) return null;
  return { v: amount(m[1]) * 12 + amount(m[2]), bare: false, extra: m[1] ? amount(m[2]) : 0 };
}

/** Commas split boards, but "1,200" stays whole so it is turned down instead of becoming a 1 ft board. */
const BETWEEN = /((?<!\d),|,(?!\d{3}(?![\d.]))|[;\n]+)/;

/** "8 ft, 6 in": one board written with a comma, or two boards? Only the person knows. "20 ft, 6 in" is too long to be one. */
function oneOrTwo(a: string, b: string): boolean {
  const ft = FEET_INCHES.exec(tidy(a)), t = tidy(b), inch = FEET_INCHES.exec(t);
  if (!ft?.[1] || ft[2] || !inch?.[2] || inch[1] || BARE.test(t)) return false;
  return amount(inch[2]) < 12 && amount(ft[1]) * 12 + amount(inch[2]) <= MAX_BOARD_IN;
}

/** The entries as typed. A pair that could be one board or two stays together, so it is asked about. */
function entries(text: string): string[] {
  // The brackets in BETWEEN keep each separator, so entries sit at the even places.
  const parts = text.split(BETWEEN).map((t, i) => (i % 2 ? t : t.trim())), out: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    if (parts[i + 1] === "," && oneOrTwo(parts[i]!, parts[i + 2]!)) { out.push(`${parts[i]}, ${parts[i + 2]}`); i += 2; }
    else if (parts[i]) out.push(parts[i]!);
  }
  return out;
}

/** Reads "8, 6.5, 6 1/2, 3 ft 4 in, 3'-4", 40 in". A bare number means feet. */
export function readLengths(text: string): { inches: number[]; bad: string[] } {
  const inches: number[] = [], bad: string[] = [];
  for (const raw of entries(text)) {
    const r = toInches(raw);
    // Down to the eighth: never call a board longer than it was measured.
    if (r && r.extra < 12 && r.v >= MIN_BOARD_IN && r.v <= MAX_BOARD_IN) inches.push(Math.floor(r.v * 8 + 1e-6) / 8); else bad.push(raw);
  }
  return { inches, bad };
}

/** Says what is wrong with one entry readLengths turned down, and how to write it. */
export function whyNot(raw: string): string {
  const r = toInches(raw), said = `“${raw.length > 24 ? `${raw.slice(0, 24)}…` : raw}”`;
  if (r && Number.isFinite(r.v)) {
    if (r.extra >= 12 && r.v <= MAX_BOARD_IN) return `${said} has 12 inches or more after the feet. Did you mean ${feetInches(r.v)}?`;
    if (r.v > MAX_BOARD_IN) return r.bare && r.v / 12 <= MAX_BOARD_IN ? `${said} means ${raw.trim()} feet here. For inches, write ${raw.trim()} in.` : `${said} is too long. The longest board I take is ${MAX_BOARD_IN / 12} ft.`;
    return `${said} is too short. The shortest board I take is ${MIN_BOARD_IN} in.`;
  }
  if (/\d,\d{3}/.test(raw)) return `${said} could be one number or two boards. Use feet or inches, and put a space after each comma.`;
  const [a = "", b = ""] = raw.split(",").map((t) => t.trim().replace(/(in)\.$/i, "$1"));
  if (oneOrTwo(a, b) && toInches(b)!.v < MIN_BOARD_IN) return `${said} could be one board. If so, write ${a} ${b}. On its own, ${b} is too short. The shortest board I take is ${MIN_BOARD_IN} in.`;
  if (oneOrTwo(a, b)) return `${said} could be one board or two. For one board, write ${a} ${b}. For two, write ${a}; ${b}.`;
  const parts = tidy(raw).split(" ");
  if (parts.length > 1 && parts.every((p) => /^(\d+(\.\d+)?|\d+'(\d+")?|\d+")$/.test(p))) return `Put a comma between boards: ${parts.join(", ")}.`;
  return `I can’t read ${said}. Write a length like 8, 6.5 or 3 ft 4 in.`;
}

/** Letters are written on real boards, so letters in `used` come back only when no others are left. */
export function addBoards(pile: Board[], inches: number[], used: ReadonlySet<string> = new Set()): Board[] {
  const out = [...pile];
  for (const lengthIn of inches) {
    const free = Array.from({ length: MAX_BOARDS }, (_, i) => String.fromCharCode(65 + i)).filter((l) => !out.some((b) => b.id === l));
    const id = free.find((l) => !used.has(l)) ?? free[0];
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

/** Under 1 lb is rounding dust, not a job. */
const tiny = (c: BarCheck) => Math.abs(c.forceLb) < 1;

export function jobInWords(c: BarCheck): string {
  if (tiny(c)) return "Idle under an even load";
  return `${c.forceLb > 0 ? "Pulled" : "Pushed"} with ${Math.round(Math.abs(c.forceLb)).toLocaleString("en-US")} lb`;
}

/** The limit a piece is closest to. A piece that carries nothing isn't close to any. */
export function limitInWords(c: BarCheck): string {
  if (tiny(c) && !c.momentInLb && c.governs !== "slender") return "none";
  return { pull: "pulling", push: "pushing or bowing", bend: "bending", slender: "too thin for its length" }[c.governs];
}

export const percent = (use: number) => `${Math.max(use > 0.0001 ? 1 : 0, Math.round(use * 100))}%`;

export const EXAMPLE_IN = [107, 105, 98, 61, 56, 49, 37, 36, 36, 30];
export const EXAMPLE_SPAN_IN = 192;
/** True of the example pile at 16 ft, and tested. Not true of every pile. */
export const EXAMPLE_HINT = "Take out the longest board and the roof changes shape.";
