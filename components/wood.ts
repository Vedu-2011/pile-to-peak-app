/** Pale wood is barely working, dark wood is near its limit. */
export function woodColor(use: number): string {
  const a = [240, 205, 150], b = [122, 46, 16], t = Math.min(1, Math.max(0, use));
  return `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(" ")})`;
}

/** Three lines of wood grain along a piece. */
export function grain(len: number, thick: number): string {
  return [0.22, 0.45, 0.74].map((k, n) => `M${(-len / 2 + 6 + n * 17).toFixed(1)} ${((k - 0.5) * thick).toFixed(1)}H${(len / 2 - 9 - n * 11).toFixed(1)}`).join("");
}
