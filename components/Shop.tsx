import { SHOP_FT } from "@/lib/shop";
import { shopNames, shopWords, type Shopping } from "@/lib/shopping";
import type { Piece } from "@/lib/words";

export const shopLine = (s: Shopping) => (s.buy.length ? `At the shop, that is ${shopWords(s.buy)}.` : "");

export const YARD = `That is if your yard sells 2x4s in ${SHOP_FT.slice(0, -1).join(", ")} and ${SHOP_FT.at(-1)} ft.`;

/** What to buy, which new pieces each shop board gives, and what the usual truss would take from the same pile. */
export function Shop({ shop, pieces }: { shop: Shopping; pieces: Piece[] }) {
  const { buy, buyFt, usualFt } = shop, usual = "The usual truss from this pile, cut longest boards first, would";
  return (
    <div className="shop" data-testid="shop">
      <h2>{buy.length ? `Buy ${shopWords(buy)}` : "Nothing to buy"}</h2>
      {buy.length > 0 && <ShopCuts shop={shop} pieces={pieces} />}
      {usualFt !== null && <p>{usualFt === buyFt ? `${usual} ${buyFt ? "take the same" : "need no new boards either"}.` : `${usual} take ${usualFt} ft of new boards. This one takes ${buyFt || "none"}${buyFt ? " ft" : ""}.`}</p>}
      {buy.length > 0 && <p>{YARD}</p>}
    </div>
  );
}

export function ShopCuts({ shop, pieces }: { shop: Shopping; pieces: Piece[] }) {
  return (
    <ul>
      {shopNames(shop.buy, pieces.filter((p) => !p.boardId)).map((b, i) => <li key={i}>Cut {b.tags.length > 1 ? `${b.tags.slice(0, -1).join(", ")} and ${b.tags.at(-1)}` : b.tags[0]} from {shop.buy.length > 1 ? `${b.lengthFt === 8 ? "an" : "a"} ${b.lengthFt} ft board` : "it"}.</li>)}
    </ul>
  );
}
