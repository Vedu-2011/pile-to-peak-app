import type { CutRule, Load } from "./types";

const MANUAL = "https://owic.oregonstate.edu/sites/default/files/OR%20Lumber-grading-manual.pdf";
const COLUMN = "https://web.mst.edu/jthomas/classes/5260/problem/07/020/index.html";
const PORTLAND = "https://www.portland.gov/ppd/residential-permitting/news/2026/6/16/learn-more-about-using-salvaged-lumber-residential";

export const SOURCES = { MANUAL, COLUMN, PORTLAND } as const;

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
  /**
   * Reduced stiffness for boards that bow. The official table for No. 2 was not reachable, so this is the
   * figure used in a Missouri S&T worked column problem for Douglas Fir-Larch.
   */
  bowStiffPsi: 580_000,
  /** Longest length-to-thickness ratio allowed for a pushed board. */
  maxSlender: 50,
  /** Column constant for sawn lumber. */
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
