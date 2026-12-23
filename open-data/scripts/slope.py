"""Side check added after the main run: what if every roof must rise 5 in per foot, like the normal plan?
Works from the frozen piles in data/piles.csv. It never reads the saved search grid in results/parts, so anyone can rerun it.
Stops if its all-slopes numbers differ from data/results.csv. Run: python scripts/slope.py  -> prints and writes results/slope.json"""
import csv, json
import numpy as np
from common import ROOT, SHAPES, FINK
import mine

rows = lambda f, t: [r for r in csv.DictReader(open(ROOT / "data" / f)) if r["type"] == t]
P = np.array([[float(x) for x in r["lengths_in"].split()] for r in rows("piles.csv", "n10")])
ok = [s for s in SHAPES if all(b[2] for b in mine.check(s))]
M = mine.matrix(P, [mine.pieces(s) for s in ok]) / 12
fink = mine.pieces(next(s for s in SHAPES if s["id"] == FINK))
first = np.array([mine.one("first_fit", b, fink) for b in P]) / 12
none = lambda x: int((x < 1e-6).sum())


def block(keep):
    m, ids = M[:, keep], [ok[i]["id"] for i in keep]
    j = int(m.mean(0).argmin())  # the benchmark's own rule: lowest average new wood
    return dict(shapes=len(ids), best_fixed_shape=ids[j], piles_no_new_wood=dict(normal=none(first), best_fixed=none(m[:, j]), pile_picks=none(m.min(1))),
                average_new_ft=dict(normal=round(float(first.mean()), 4), best_fixed=round(float(m[:, j].mean()), 4), pile_picks=round(float(m.min(1).mean()), 4))), m[:, j], m.min(1)


everything, fixed, picks = block(range(len(ok)))
R = rows("results.csv", "n10")
for a, k in ((first, "normal_plan_ft"), (fixed, "best_fixed_ft"), (picks, "pile_picks_ft")):
    assert np.abs(a - np.array([float(r[k]) for r in R])).max() < 1e-4, k
five = block([i for i, s in enumerate(ok) if s["pitch"] == 5])[0]
assert FINK.startswith("fink-p5-") and len(P) == 1000
out = dict(piles="n10, 1,000 computer-made piles of ten boards", all_slopes=everything, only_5_in_12=five)
(ROOT / "results/slope.json").write_text(json.dumps(out, indent=1) + "\n")
print(json.dumps(out, indent=1))
