import type { Piece } from "@/lib/words";
import type { layout } from "./layout";
import { woodColor } from "./wood";

/** The bit of wood that closes the notch at the peak. */
export function Cap({ cap, pieces, bare }: { cap: ReturnType<typeof layout>["cap"]; pieces: Piece[]; bare?: boolean }) {
  if (!cap) return null;
  const old = cap.bars.map((i) => pieces[i]!).find((p) => p.boardId), line = old && !bare ? "#5b2a10" : "#17324a";
  return <><path d={cap.fill} fill={old && !bare ? woodColor(old.check.use) : "#fff"} /><path d={cap.edge} fill="none" stroke={line} strokeWidth={1.2} /></>;
}
