/**
 * The 8 ft king post on the maths page, worked with a calculator's steps.
 * It must not import the engine: a test compares the two.
 */
const rafterLb = 140 * Math.sqrt(5);
const pushPsi = rafterLb / 5.25;
const rafterIn = 24 * Math.sqrt(5);
const slender = rafterIn / 3.5;
const bowPsi = (0.822 * 580_000) / slender ** 2;
const r = bowPsi / 1550;
const h = (1 + r) / 1.6;
const pushLimitPsi = 1550 * (h - Math.sqrt(h ** 2 - r / 0.8));
const bendPsi = 1680 / 3.0625;

export const HAND = {
  rafterLb, tieLb: 280, pushPsi, rafterIn, slender, bowPsi, r, h, pushLimitPsi, bendPsi,
  rafterUse: (pushPsi / pushLimitPsi) ** 2 + bendPsi / 1350 / (1 - pushPsi / bowPsi),
  tieUse: 280 / 5.25 / 860,
};
