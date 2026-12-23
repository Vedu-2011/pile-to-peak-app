import type { CutRule, Load } from "./types";

const MANUAL = "https://owic.oregonstate.edu/sites/default/files/OR%20Lumber-grading-manual.pdf";
const COLUMN = "https://web.mst.edu/jthomas/classes/5260/problem/07/020/index.html";
const PORTLAND = "https://www.portland.gov/ppd/residential-permitting/news/2026/6/16/learn-more-about-using-salvaged-lumber-residential";

// The American Wood Council's own books, free to read. Cite the numbers, never copy the tables.
const WOOD_VALUES = "https://awc.org/wp-content/uploads/2026/08/AWC_NDS2018-Supplement_20240204_AWCWebsite-Chapter-4-Reference-Design-Values.pdf";
const WOOD_SIZES = "https://web-media.awc.org/wp-content/uploads/2021/10/17210839/AWC_NDS2018-Supplement_20200827_AWCWebsite_Chapter03.pdf";
const WOOD_RULES = "https://web-media.awc.org/wp-content/uploads/2021/10/17210834/AWC_NDS2018-withCommentary_20200827_AWCWebsite_Chapter03.pdf";

export const SOURCES = { MANUAL, COLUMN, PORTLAND, WOOD_VALUES, WOOD_SIZES, WOOD_RULES } as const;

/**
 * A 2x4 treated as Douglas Fir-Larch No. 2, the most Portland lets a plan claim for salvaged boards.
 * Strengths are the size-adjusted, single-member row of Table 2.1 in the Oregon grading manual.
 * No bonus is taken for short snow loads or for boards sharing load.
 */
export const DF_L_NO2_2X4 = {
  thickIn: 1.5,
  deepIn: 3.5,
  areaIn2: 5.25,
  /** Section modulus standing on edge: 1.5 x 3.5 x 3.5 / 6. */
  sectionIn3: 3.0625,
  bendPsi: 1350,
  pullPsi: 860,
  pushPsi: 1550,
  stiffPsi: 1_600_000,
  /** Reduced stiffness (Emin) for boards that bow: NDS 2018 Supplement, Table 4A, Douglas Fir-Larch No. 2. */
  bowStiffPsi: 580_000,
  /** Longest length-to-thickness ratio allowed for a pushed board: NDS 2018, 3.7.1.4. */
  maxSlender: 50,
  /** Column constant for sawn lumber: NDS 2018, 3.7.1.5. */
  c: 0.8,
} as const;

/** Assumption: roof weight and snow together, on level ground. */
export const DEFAULT_LOAD: Load = { psf: 35, spacingIn: 24 };

/** One old board may be cut into two truss pieces; the saw takes an eighth of an inch. */
export const DEFAULT_CUT: CutRule = { maxPieces: 2, kerfIn: 0.125 };

/** Assumption: every piece is cut 3 inches longer than its line, so the ends can be trimmed to fit. */
export const DEFAULT_TRIM_IN = 3;

export const MIN_SPAN_IN = 96;
/** At 35 lb/sq ft no shape in the set passes in 2x4s at 22 ft, so the app stops at 20. */
export const MAX_SPAN_IN = 240;
