import summary from "../data/summary.json";
import two from "../data/two-piles.json";

// Every number on the results page comes from these two files, copied from the benchmark repo.

export const METHODS = [
  { key: "normal_plan_ft", ci: "normal_plan_ci", share: "normal", name: "Normal plan", how: "The usual Fink truss. Each piece takes the first old board that fits." },
  { key: "best_fixed_ft", ci: "best_fixed_ci", share: "best_fixed", name: "Best single shape", how: "The one shape that does best over all the piles, with every board matched as well as it can be." },
  { key: "pile_picks_ft", ci: "pile_picks_ci", share: "pile_picks", name: "The pile picks", how: "This app. Every pile gets its own shape." },
] as const;

export type TypeKey = keyof typeof summary.types;
const ORDER: TypeKey[] = ["n04", "n06", "n08", "n10", "n12", "n16", "n20", "n24", "short10", "even10"];
export const TYPES = ORDER.map((key) => ({ key, ...summary.types[key] }));
export const MAIN = summary.types.n10;
export const TWO_PILES = two.piles;

export const ft2 = (n: number) => n.toFixed(2);
export const range = ([a, b]: number[]) => `${ft2(a!)} to ${ft2(b!)}`;

/** The benchmark's own verdict, in short words. The cut-off (0.1 ft) was written down before the run. */
export function gainWords(t: { verdict: string; gain_vs_best_fixed_ft: number }): string {
  if (t.verdict === "gain") return `Saves ${ft2(t.gain_vs_best_fixed_ft)} ft`;
  return t.verdict === "zero gain" ? "No gain" : "Too close to call";
}

export const pileLink = (lengths: number[]) => `/?span=16&b=${lengths.map((l, i) => String.fromCharCode(65 + i) + l).join("_")}`;
