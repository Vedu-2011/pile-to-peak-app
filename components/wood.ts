/** Pale wood is barely working, dark wood is near its limit. */
export function woodColor(use: number): string {
  const a = [240, 205, 150], b = [122, 46, 16], t = Math.min(1, Math.max(0, use));
  return `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(" ")})`;
}

/** One of four see-through pictures of grain, knots and nail holes, laid over the wood colour. */
export const grain = (n: number) => `/grain-${(n % 4) + 1}.webp`;
