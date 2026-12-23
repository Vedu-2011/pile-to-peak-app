"""Averages, 95% intervals, ties, and the dataset files. Stops if the two programs differ on any pile."""
import csv, json
import numpy as np
from common import ROOT, SEED, SHAPES, TYPES, FINK
import mine

R, FT = ROOT / "results", 12.0
B = 10_000
summary, rows, means = {}, [], {}


def ci(x):
    return [round(float(v), 3) for v in np.percentile(x, [2.5, 97.5])]


def boot(first, M, W):
    """Resample piles; method 2 picks its shape again each time. Returns the four quantities, feet."""
    f = W @ first / FT
    b = (W @ M).min(1) / FT
    p = W @ M.min(1) / FT
    return f, b, p


def block(first, M, W):
    j = int(M.mean(0).argmin())
    m1, m2, m3 = first / FT, M[:, j] / FT, M.min(1) / FT
    f, b, p = boot(first, M, W)
    r = lambda x: round(float(x.mean()), 3)
    return j, dict(normal_plan_ft=r(m1), normal_plan_ci=ci(f), best_fixed_ft=r(m2), best_fixed_ci=ci(b), pile_picks_ft=r(m3), pile_picks_ci=ci(p),
                   gain_vs_best_fixed_ft=r(m2 - m3), gain_vs_best_fixed_ci=ci(b - p), gain_vs_normal_ft=r(m1 - m3), gain_vs_normal_ci=ci(f - p),
                   piles_tied_with_best_fixed_pct=round(float((m2 - m3 < 1e-6).mean() * 100), 1),
                   piles_no_new_wood_pct=dict(normal=round(float((m1 < 1e-6).mean() * 100), 1), best_fixed=round(float((m2 < 1e-6).mean() * 100), 1), pile_picks=round(float((m3 < 1e-6).mean() * 100), 1)))


rng = np.random.default_rng(int(SEED))
W = rng.multinomial(1000, np.full(1000, 1e-3), size=B) / 1000
checked = 0; worst = 0.0
for t, (n, lo, hi) in TYPES.items():
    z = np.load(R / f"parts/mine-{t}.npz")
    ids = [SHAPES[i]["id"] for i in z["shapes"]]
    M, first = z["main"], np.array(z["first"])
    assert M.shape == (1000, len(ids)) and len(first) == 1000
    j, s = block(first, M, W)
    fk = M[:, ids.index(FINK)]
    out_pick = int(z["pick"].mean(0).argmin())
    lo_, hi_ = s["gain_vs_best_fixed_ci"]
    s = dict(boards=n, lengths_ft=[lo, hi], piles=1000, best_fixed_shape=ids[j], **s,
             verdict="zero gain" if hi_ < 0.1 else "about zero, not settled" if lo_ < 0.1 else "gain",
             side=dict(fink_perfect_match_ft=round(float(fk.mean() / FT), 3),
                       best_fixed_chosen_on_other_piles=dict(shape=ids[out_pick], ft=round(float(M[:, out_pick].mean() / FT), 3)),
                       pick_family_pct={}))
    E = sorted((x for p in (0, 250, 500, 750) for x in json.load(open(R / f"parts/engine-{t}-{p}.json"))), key=lambda x: x["pile"])
    assert [e["pile"] for e in E] == list(range(1000))
    for a, b in ((first, "first"), (M[:, j], "fixed"), (M.min(1), "picks"), (fk, "fink")):
        gap = np.abs(a - np.array([e[b] for e in E])); worst = max(worst, float(gap.max())); checked += len(gap)
        assert gap.max() < 0.001, (t, b, int(gap.argmax()), float(gap.max()))
    fam = [e["shape"].rsplit("-p", 1)[0].split("-p")[0] for e in E if e["shape"]]
    s["side"]["pick_family_pct"] = {k: round(fam.count(k) / 10, 1) for k in sorted(set(fam))}
    s["side"]["different_shapes_picked"] = len({e["shape"] for e in E if e["shape"]})
    for e, a, b, c, d in zip(E, first, M[:, j], M.min(1), fk):
        rows.append([t, e["pile"], *(f"{v / FT:.4f}" for v in (a, b, c, d)), e["shape"], int(b - c < 1e-6)])
    means[t] = {i: round(float(v) / FT, 4) for i, v in zip(ids, M.mean(0))}
    if t == "n10":
        jn, side = block(np.array(z["nocut_first"]), z["nocut"], W)
        s["side"]["no_cutting"] = dict(best_fixed_shape=ids[jn], **side)
    summary[t] = s

json.dump(dict(seed=SEED, resamples=B, engine_commit="d8b4044", unit="feet of new 2x4 per 16 ft truss, trim included",
               programs_compared=dict(values=checked, worst_gap_in=worst), types=summary), open(R / "summary.json", "w"), indent=1)
with open(ROOT / "data/results.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow(["type", "pile", "normal_plan_ft", "best_fixed_ft", "pile_picks_ft", "fink_perfect_match_ft", "shape_picked", "tied"]); w.writerows(rows)
fs, fb = open(ROOT / "data/shapes.csv", "w", newline=""), open(ROOT / "data/forces.csv", "w", newline="")
ws, wb = csv.writer(fs), csv.writer(fb)
ws.writerow(["shape", "family", "pitch_in_12", "rise_in", "pieces", "wood_ft", "passes", *[f"avg_new_ft_{t}" for t in TYPES]])
wb.writerow(["shape", "piece", "role", "length_in", "cut_in", "force_lb", "share_of_limit", "passes"])
for s in SHAPES:
    c, p = mine.check(s), mine.pieces(s)
    good = all(x[2] for x in c)
    ws.writerow([s["id"], s["family"], s["pitch"], s["riseIn"], len(p), f"{sum(p) / FT:.3f}", int(good), *[means[t].get(s["id"], "") for t in TYPES]])
    for b, (N, use, k), L in zip(s["bars"], c, p):
        wb.writerow([s["id"], b["id"], b["role"], f"{L - 3:.3f}", f"{L:.3f}", f"{0 if abs(N) < 1e-6 else N:.1f}", f"{use:.4f}" if np.isfinite(use) else "over", int(k)])
fs.close(); fb.close()

print(f"both programs agree on {checked} values, worst gap {worst:.2g} in\n")
print("type      normal  fixed  picks | gain vs fixed      | gain vs normal      | tied%  shape")
for t, s in summary.items():
    print(f"{t:8} {s['normal_plan_ft']:7.2f}{s['best_fixed_ft']:7.2f}{s['pile_picks_ft']:7.2f} | {s['gain_vs_best_fixed_ft']:.2f} {s['gain_vs_best_fixed_ci']} | "
          f"{s['gain_vs_normal_ft']:.2f} {s['gain_vs_normal_ci']} | {s['piles_tied_with_best_fixed_pct']:5} {s['best_fixed_shape']} | {s['verdict']} | {s['side']}")
