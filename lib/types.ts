// FROZEN: the benchmark lane imports these. Add optional fields only; never rename or remove one.
// Units everywhere in lib/: inches, pounds, psi. Tension is positive, compression is negative.

export interface Joint { id: string; x: number; y: number }

export type Role = "top" | "bottom" | "web";

/** One straight piece of wood between two joints. */
export interface Bar { id: string; a: number; b: number; role: Role }

export type Family = "king" | "king-struts" | "queen" | "fink";

export interface Shape {
  /** For example "fink-p5-t50-b33". Unique inside the shape set. */
  id: string;
  family: Family;
  spanIn: number;
  riseIn: number;
  /** Rise in inches for each 12 inches of run. */
  pitch: number;
  joints: Joint[];
  bars: Bar[];
  /** Joint numbers. The pin holds x and y, the roller holds y only. */
  pin: number;
  roller: number;
}

export interface Load {
  /** Pounds per square foot of level ground, roof weight and snow together. */
  psf: number;
  /** Distance between trusses. */
  spacingIn: number;
}

/** A force on one joint. y is up, so weight is negative. */
export interface JointForce { joint: number; fx: number; fy: number }

export interface BarCheck {
  barId: string;
  lengthIn: number;
  /** Pounds. Positive = pulled, negative = pushed. */
  forceLb: number;
  /** Largest bending moment between the joints, inch-pounds. Zero except in top boards. */
  momentInLb: number;
  /** 0 = idle, 1 = at the limit. Above 1 fails. */
  use: number;
  ok: boolean;
  /** Which limit is closest. */
  governs: "pull" | "push" | "bend" | "slender";
}

export interface ShapeCheck {
  shapeId: string;
  ok: boolean;
  maxUse: number;
  bars: BarCheck[];
}

/** An old board. */
export interface Board { id: string; lengthIn: number }

/** A piece the truss needs, with the trim allowance already added. */
export interface Need { barId: string; cutIn: number }

export interface CutRule {
  /** Most truss pieces one old board may become. */
  maxPieces: number;
  /** Wood lost to the saw at each cut between two pieces. */
  kerfIn: number;
}

export interface Fill {
  barId: string;
  cutIn: number;
  /** The old board used, or null when this piece must be new wood. */
  boardId: string | null;
}

export interface Match {
  /** Same order as the needs. */
  fills: Fill[];
  /** Total cut length of the pieces that must be new. */
  newIn: number;
  /** Boards turned into two or more pieces. */
  splits: number;
}

export interface DesignInput {
  boards: Board[];
  spanIn: number;
  load?: Load;
  cut?: CutRule;
  trimIn?: number;
  /** Most new wood allowed, in inches. 0 = old wood only. Leave out for no limit. */
  maxNewIn?: number;
  /** Shapes to try. Leave out for the full set at this span. */
  shapes?: Shape[];
}

export interface Roof {
  kind: "roof";
  shape: Shape;
  check: ShapeCheck;
  match: Match;
  /** How many shapes were tried and how many passed the board checks. */
  tried: number;
  passed: number;
}

export interface Cant {
  kind: "cant";
  reason: "no-shape-passes" | "pile-too-short" | "needs-new-wood";
  /** Boards that would make the closest roof possible, longest first. Empty when no shape passes. */
  missing: Need[];
  tried: number;
  passed: number;
}

export type DesignResult = Roof | Cant;
