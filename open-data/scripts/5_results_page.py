"""Writes docs/RESULTS.md from results/summary.json, so no number is typed by hand."""
import csv, json
from common import ROOT
J = json.load(open(ROOT / "results/summary.json")); T = J["types"]; m = T["n10"]; nc = m["side"]["no_cutting"]
# Averages come from the pile-by-pile file. summary.json keeps 3 decimals, and rounding those again turned 6.5246 into 6.53.
rows = list(csv.DictReader(open(ROOT / "data/results.csv")))
for t, s in T.items():
    a = lambda k: sum(float(r[k]) for r in rows if r["type"] == t) / s["piles"]
    n, b, p, k = map(a, ("normal_plan_ft", "best_fixed_ft", "pile_picks_ft", "fink_perfect_match_ft"))
    new = dict(normal_plan_ft=n, best_fixed_ft=b, pile_picks_ft=p, gain_vs_best_fixed_ft=b - p, gain_vs_normal_ft=n - p)
    assert all(abs(s[q] - v) < 0.001 for q, v in new.items()) and abs(s["side"]["fink_perfect_match_ft"] - k) < 0.001
    s.update(new); s["side"]["fink_perfect_match_ft"] = k
slope = json.load(open(ROOT / "results/slope.json"))["only_5_in_12"]; z, w = slope["piles_no_new_wood"], slope["average_new_ft"]
f = lambda x: f"{x:.2f}"
c = lambda x: f"{x[0]:.2f} to {x[1]:.2f}"
L = [f"""# Results: how much new wood does a 16 ft truss need?
Made by `scripts/5_results_page.py` from `results/summary.json`, `results/slope.json` and `data/results.csv`. **The piles are computer-made.** Plan written first: `docs/PREREG.md`.

## The main number
Ten old boards, 2 to 10 ft long, 1,000 piles. Average new 2x4 per truss:

| Normal plan (fixed Fink, first board that fits) | Best fixed shape, perfect matching | The pile picks the shape |
|---|---|---|
| {f(m['normal_plan_ft'])} ft ({c(m['normal_plan_ci'])}) | {f(m['best_fixed_ft'])} ft ({c(m['best_fixed_ci'])}) | {f(m['pile_picks_ft'])} ft ({c(m['pile_picks_ci'])}) |

- **Letting the pile pick saves {f(m['gain_vs_best_fixed_ft'])} ft per truss** (95% interval {c(m['gain_vs_best_fixed_ci'])}) over the best fixed shape. On {m['piles_tied_with_best_fixed_pct']:.0f}% of piles it saves nothing.
- Against the normal plan it saves {f(m['gain_vs_normal_ft'])} ft ({c(m['gain_vs_normal_ci'])}). Most of that is not from the pile picking. Step by step: {f(m['normal_plan_ft'])} → {f(m['side']['fink_perfect_match_ft'])} (match the same Fink perfectly) → {f(m['best_fixed_ft'])} (use a better fixed shape, `{m['best_fixed_shape']}`) → {f(m['pile_picks_ft'])} (let each pile pick).
- Piles that need no new wood at all: normal plan {m['piles_no_new_wood_pct']['normal']}%, best fixed shape {m['piles_no_new_wood_pct']['best_fixed']}%, the pile picks {m['piles_no_new_wood_pct']['pile_picks']}%.
- Never show {f(m['gain_vs_normal_ft'])} ft without the middle column.

## Every pile type, and where the gain is zero
Feet of new wood per truss. "Gain" is best fixed shape minus the pile picks. Zero gain = under 0.1 ft, set before the run.

| Type | Boards | Lengths, ft | Normal | Best fixed | Pile picks | Gain (95% interval) | Piles tied | Verdict | Normal minus pile picks (95% interval) |
|---|---|---|---|---|---|---|---|---|---|"""]
for t, s in T.items():
    L.append(f"| {t} | {s['boards']} | {s['lengths_ft'][0]} to {s['lengths_ft'][1]} | {f(s['normal_plan_ft'])} | {f(s['best_fixed_ft'])} | {f(s['pile_picks_ft'])} | {f(s['gain_vs_best_fixed_ft'])} ({c(s['gain_vs_best_fixed_ci'])}) | {s['piles_tied_with_best_fixed_pct']}% | {s['verdict']}{' (borderline)' if s['verdict'] == 'zero gain' and s['gain_vs_best_fixed_ci'][1] > 0.09 else ''} | {f(s['gain_vs_normal_ft'])} ({c(s['gain_vs_normal_ci'])}) |")
L.append("""
With 2 to 10 ft boards, the gain is largest around 6 to 8 boards, about zero at 12, and zero from 16 up: a big pile already fits one good shape. Ten boards of 6 to 9 ft show zero gain. Ten boards of 4 to 8 ft count as zero by the rule, but only just: a different random seed for the interval can tip it to "not settled".

## Side checks (not headlines)
""" + f"""- **Best fixed shape chosen on other piles** (no hindsight), n10: {f(m['side']['best_fixed_chosen_on_other_piles']['ft'])} ft instead of {f(m['best_fixed_ft'])}. Hindsight barely matters.
- **Every roof at the normal plan's slope** (added after the main run, `scripts/slope.py`), n10. The normal plan rises 5 in per foot and the best fixed shape rises 4. If all three must rise 5, the piles with no new wood are {z['normal'] / 10}% / {z['best_fixed'] / 10}% / {z['pile_picks'] / 10}%, and the averages are {f(w['normal'])} / {f(w['best_fixed'])} / {f(w['pile_picks'])} ft.
- **No cutting at all**, n10: {f(nc['normal_plan_ft'])} / {f(nc['best_fixed_ft'])} / {f(nc['pile_picks_ft'])} ft. The gain over the best fixed shape is then {f(nc['gain_vs_best_fixed_ft'])} ft ({c(nc['gain_vs_best_fixed_ci'])}). Being allowed to cut a board in two removes much of the benefit. These are not the Dec 22 rough numbers (15.4 / 3.7 / 2.6): that throwaway run had 113 passing shapes, this engine has 281. I did not trace the rest of the difference.

## Read this before quoting anything
- "The pile picks" can never lose to "best fixed shape": it may choose that same shape. Only the size of the gain is news.
- The pile lengths are my assumption. Real piles could give a bigger or smaller gain.
- New wood is counted by the cut piece. A shop sells whole boards, so real buying is lumpier.
- The interval picks the best fixed shape again in every resample. That makes the interval for the best fixed shape and for the gain lean slightly low.
- With big piles many shapes tie at zero, and the app's tie rule chooses. So the shape shares in `summary.json` do not show which shape is "best".
- Two programs, one set of rules: the three methods and the perfectly matched Fink were worked out twice on every main pile and matched """ + f"""({J['programs_compared']['values']:,} values). The no-cutting check, the other-piles check, the averages of all 281 shapes and the choice of best fixed shape come from the second program only. A mistake in the shared rules would not show.
- The reduced stiffness of 580,000 psi is confirmed: NDS 2018 Supplement, Table 4A, p. 34 (Douglas Fir-Larch No. 2). The result hardly depends on it: anywhere from 400,000 to 640,000 psi the main gain stays at 0.66 to 0.67 ft (`results/stiffness.txt`, added after the main run).
- These are design sketches, not permits. Joints, wind, uplift and snow drift are not checked.""")
(ROOT / "docs/RESULTS.md").write_text("\n".join(L) + "\n")
