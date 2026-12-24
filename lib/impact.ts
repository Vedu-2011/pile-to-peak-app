import impact from "../data/impact.json";

// data/impact.json is a copy of open-data/impact/results.json. A test keeps the two the same.
type Key = keyof typeof impact.types;
const ORDER: Key[] = ["n04", "n06", "n08", "n10", "n12", "n16", "n20", "n24", "short10", "even10"];

export const WAYS = [
  { key: "longest", name: "Longest boards first", how: "The usual Fink truss, 5-in-12 slope. Each piece comes from the longest old board left." },
  { key: "closest", name: "Closest fit", how: "The same truss. Each piece comes from the shortest old board that still fits." },
  { key: "fixed", name: "Best fixed shape", how: "The one shape that does best over all the piles, matched as well as it can be. It is a 4-in-12 Fink." },
  { key: "app", name: "This app", how: "Every pile gets its own shape." },
] as const;

export const BOUGHT = ORDER.map((key) => ({ key, ...impact.types[key] }));
export const BOUGHT_10 = impact.types.n10;
export const CARBON = impact.carbon;
export const ft1 = (n: number) => n.toFixed(1);
/** The averages the first page quotes: feet of new 2x4 bought, ten old boards, one 16 ft truss. */
export const IMPACT = { longest: ft1(BOUGHT_10.ways.longest.bought_ft), closest: ft1(BOUGHT_10.ways.closest.bought_ft), fixed: ft1(BOUGHT_10.ways.fixed.bought_ft), app: ft1(BOUGHT_10.ways.app.bought_ft) };
