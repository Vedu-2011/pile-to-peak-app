# Credits

## Who made it
Pile to Peak is a solo hackathon entry. The code, tests and page text were written by an AI coding tool (Claude Code) working from my plan. The running app has no AI model in it: every result comes from the fixed maths in `lib/`.

## Numbers and rules from other people
| What | Where it comes from | How sure |
|---|---|---|
| Strength of Douglas Fir-Larch No. 2 (1,350 / 860 / 1,550 / 1,600,000 psi) | Oregon State lumber grading manual, Table 2.1 | Read in the manual |
| Reduced stiffness for bowing, 580,000 psi | American Wood Council, NDS 2018 Supplement, Table 4A, p. 34 | Read on the official page, for Douglas Fir-Larch No. 2, 2 in and wider |
| Real size of a 2x4, 1.5 x 3.5 in, and its area and section modulus | NDS 2018 Supplement, Tables 1A and 1B, pp. 13 and 14 | Read on the official pages |
| Bowing formula, 0.822, c = 0.8, the limit of 50, and push with bending | NDS 2018, sections 3.7.1 and 3.9.2, pp. 21 and 22 | Read on the official pages. The bowing formula was also checked against a Missouri S&T worked problem |
| Salvaged lumber counts as no better than DF-L No. 2 | City of Portland page on salvaged lumber | Read on the page. It does not mention trusses |
| 765 buildings, 4.8 million pounds of lumber, about 2,656 board feet per house | City of Portland, "10 years of deconstruction" page, Oct 15 2026 | Read on the page Dec 23 2026. Totals for its home program to date |
| Test truss SSLL11 | SimScale's validation page | Sizes read on the page. Signs worked out from balance |
| 35 lb per sq ft, 24 in apart | My assumption | Not a local code value |
| Carbon from making new softwood lumber, 63.12 kg CO2e per cubic metre | American Wood Council and Canadian Wood Council, 2020 EPD, Table 9, p. 15 | Read in the document. Industry average, cradle to gate |
| Shop boards of 8, 10, 12, 14 and 16 ft | My assumption | Check your own yard |
| Other studies on the results page | Brütting 2019 and 2020, Mutale 2026, Bergman 2010, linked there | Read in part: summaries, conclusions and main tables |
| Every number on the results page | My own benchmark, in `open-data/`. `data/summary.json` is an exact copy; `data/means.json` is the averages of its `results.csv` before rounding; `data/two-piles.json` is two rows from its `piles.csv` and `results.csv` | A test reruns both piles in this app and gets the same answer |

The links are in `lib/lumber.ts`, `lib/ssll11.ts` and `app/results/page.tsx`.

The example pile is made up. It is not a survey of real salvaged wood.

## Outside code and fonts
| Thing | Licence |
|---|---|
| Next.js, React, serve-handler, vitest, tsx, ESLint, eslint-config-next | MIT |
| TypeScript, Playwright | Apache 2.0 |
| axe-core for Playwright | MPL 2.0 |
| Big Shoulders, Familjen Grotesk (through Fontsource) | SIL Open Font License |

No outside code was copied into `lib/`, and there are no stock pictures or icons.
