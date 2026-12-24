"""The Python side: longest first, closest fit and the shopping worked out again without the app's code, every matching checked,
then the averages. Needs numpy and a C compiler. From open-data/: python impact/check.py  -> impact/results.json, impact/piles.csv"""
import csv, functools, json, pathlib, sys
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
from common import ROOT, SEED, SHAPES, TYPES, FINK
import mine

HERE, KERF = ROOT / "impact", 0.125
WAYS = ["allNew", "longest", "closest", "fixed", "app"]
SHAPE = {s["id"]: s for s in SHAPES}
USUAL = mine.pieces(SHAPE[FINK])


@functools.lru_cache(None)
def shop(cuts):
    """Least feet of shop boards. Own method: fill one board at a time with the longest cut left, plus any others."""
    if not cuts:
        return 0
    first, rest, best = cuts[0], cuts[1:], 10**9

    def extend(i, used, left):
        nonlocal best
        length = next((f for f in (8, 10, 12, 14, 16) if used <= f * 12 + 1e-6), None)
        if length is None:
            return
        best = min(best, length + shop(left))
        for k in range(i, len(left)):
            if k > i and left[k] == left[k - 1]:
                continue
            extend(k, used + KERF + left[k], left[:k] + left[k + 1:])
    extend(0, first, rest)
    return best


def by_hand(boards, longest):
    left, count, new = list(boards), [0] * len(boards), []
    for p in sorted(USUAL, reverse=True):
        fits = [(left[i], i) for i in range(len(left)) if count[i] < 2 and left[i] + 1e-6 >= p + (KERF if count[i] else 0)]
        if not fits:
            new.append(p); continue
        size = max(f[0] for f in fits) if longest else min(f[0] for f in fits)
        i = next(i for l, i in fits if l == size)
        left[i] -= p + (KERF if count[i] else 0); count[i] += 1
    return new


def allowed(boards, w):
    on = {}
    for need, b in zip(w["need"], w["from"]):
        if b >= 0:
            on.setdefault(b, []).append(need)
    return all(len(v) <= 2 and sum(v) + KERF * (len(v) - 1) <= boards[b] + 1e-6 for b, v in on.items())


js = json.load(open(HERE / "ways.json"))
piles = {t: [] for t in TYPES}
for r in csv.DictReader(open(ROOT / "data/piles.csv")):
    piles[r["type"]].append([float(x) for x in r["lengths_in"].split()])
old = {(r["type"], int(r["pile"])): r for r in csv.DictReader(open(ROOT / "data/results.csv"))}
fixed_id = {t: s["best_fixed_shape"] for t, s in json.load(open(ROOT / "results/summary.json"))["types"].items()}
key = lambda cuts: tuple(sorted((round(c, 6) for c in cuts), reverse=True))
bad, worst, compared, table = [], 0.0, 0, {}
for t in TYPES:
    buy, piece = np.zeros((1000, 5)), np.zeros((1000, 5))
    assert [r["pile"] for r in js[t]] == list(range(1000))
    for i, (boards, r) in enumerate(zip(piles[t], js[t])):
        mine_new = dict(allNew=USUAL, longest=by_hand(boards, True), closest=by_hand(boards, False))
        for k, w in enumerate(WAYS):
            theirs = [n for n, b in zip(r[w]["need"], r[w]["from"]) if b < 0]
            cuts = mine_new.get(w, theirs)
            buy[i, k], piece[i, k] = shop(key(cuts)), sum(cuts) / 12
            if w in ("fixed", "app"):  # least new wood, on my own matcher and in the published results
                shape = fixed_id[t] if w == "fixed" else r["shape"]
                need = mine.pieces(SHAPE[shape]) if shape else r[w]["need"]
                want = mine.one("least_new", boards, need) / 12
                pub = float(old[t, i]["best_fixed_ft" if w == "fixed" else "pile_picks_ft"])
                if abs(want - piece[i, k]) > 1e-3 or abs(pub - piece[i, k]) > 1e-3 or not np.allclose(sorted(need), sorted(r[w]["need"]), atol=1e-6):
                    bad.append((t, i, w, "not the least new wood"))
            if not allowed(boards, r[w]):
                bad.append((t, i, w, "matching not allowed"))
            gap = max(abs(buy[i, k] - r[w]["buyFt"]), abs(piece[i, k] - r[w]["newIn"] / 12))
            worst = max(worst, gap); compared += 2
            if gap > 1e-3:
                bad.append((t, i, w, f"differs by {gap:.4f} ft"))
    table[t] = (buy, piece)
print(compared, "numbers compared, worst gap", worst, "ft; problems:", len(bad), bad[:5])
if bad:
    sys.exit(1)

W = np.random.default_rng(int(SEED)).multinomial(1000, np.full(1000, 1e-3), size=10_000) / 1000
ci = lambda x: [round(float(v), 4) for v in np.percentile(x, [2.5, 97.5])]
out = {}
for t, (buy, piece) in table.items():
    s = dict(boards=TYPES[t][0], lengths_ft=list(TYPES[t][1:]), ways={})
    B = W @ buy
    for k, w in enumerate(WAYS):
        s["ways"][w] = dict(bought_ft=round(float(buy[:, k].mean()), 4), bought_ci=ci(B[:, k]), bought_middle_80=[float(v) for v in np.percentile(buy[:, k], [10, 90])],
                            piece_ft=round(float(piece[:, k].mean()), 4), buys_nothing_piles=int((buy[:, k] == 0).sum()))
    s["app_against"] = {}
    for k, w in enumerate(WAYS[:4]):
        d, m = buy[:, k] - buy[:, 4], buy[:, k].mean()
        with np.errstate(divide="ignore", invalid="ignore"):
            share = 1 - B[:, 4] / B[:, k]
        s["app_against"][w] = dict(saves_ft=round(float(d.mean()), 4), saves_ci=ci(B[:, k] - B[:, 4]), saves_middle_80=[float(v) for v in np.percentile(d, [10, 90])],
                                   saves_share=round(float(1 - buy[:, 4].mean() / m), 4) if m else None, saves_share_ci=ci(share) if np.isfinite(share).all() else None,
                                   piles_less=int((d > 0).sum()), piles_same=int((d == 0).sum()), piles_more=int((d < 0).sum()))
    s["real_help_against_longest_first"] = s["app_against"]["longest"]["saves_ft"] >= 0.5
    out[t] = s
a = out["n10"]["app_against"]
target = dict(at_least_half_less=a["longest"]["saves_share"] >= 0.5 and a["longest"]["saves_share_ci"][0] >= 0.5, beats_best_fixed=a["fixed"]["saves_ci"][0] > 0)
m3 = 1.5 * 3.5 * 12 * 0.0254**3
carbon = dict(kg_co2e_per_m3=63.12, source="https://awc.org/wp-content/uploads/2021/11/AWC_EPD_NorthAmericanSoftwoodLumber_20200605.pdf", m3_per_ft=round(m3, 7), kg_per_ft=round(m3 * 63.12, 5),
              n10_saved_kg=round(m3 * 63.12 * a["longest"]["saves_ft"], 3))
json.dump(dict(unit="feet of new 2x4 bought per 16 ft truss", shop_lengths_ft=[8, 10, 12, 14, 16], numbers_compared=compared, worst_gap_ft=worst, target=target, carbon=carbon, types=out), open(HERE / "results.json", "w"), indent=1)
with open(HERE / "piles.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow(["type", "pile", *(f"{x}_bought_ft" for x in ("all_new", "longest_first", "closest_fit", "best_fixed", "app"))])
    for t, (buy, _) in table.items():
        w.writerows([t, i, *(int(v) for v in row)] for i, row in enumerate(buy))
print(target, carbon)
for t, s in out.items():
    print(t, *(f"{w}={v['bought_ft']:.2f}/{v['piece_ft']:.2f}" for w, v in s["ways"].items()), "| vs", {w: (v["saves_ft"], v["saves_ci"], v["saves_share"], v["piles_less"], v["piles_same"], v["piles_more"]) for w, v in s["app_against"].items() if w != "allNew"})
