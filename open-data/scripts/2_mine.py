"""My matcher: every pile against every passing shape. Usage: 2_mine.py <type>... Finished parts are kept, so it can resume."""
import csv, sys, time
import numpy as np
from common import ROOT, SHAPES, TYPES
import mine

ok = [i for i, s in enumerate(SHAPES) if all(b[2] for b in mine.check(s))]
needs = [mine.pieces(SHAPES[i]) for i in ok]
parts = ROOT / "results/parts"; parts.mkdir(exist_ok=True)


def load(name, t):
    return np.array([[float(x) for x in r["lengths_in"].split()] for r in csv.DictReader(open(ROOT / "data" / name)) if r["type"] == t])


for t in sys.argv[1:] or TYPES:
    out = parts / f"mine-{t}.npz"
    if out.exists(): print(t, "already done"); continue
    t0, P, Q = time.time(), load("piles.csv", t), load("piles-pick.csv", t)
    d = dict(shapes=ok, main=mine.matrix(P, needs), pick=mine.matrix(Q, needs),
             first=[[mine.one("first_fit", b, mine.pieces(s)) for s in SHAPES if s["id"] == "fink-p5-t50-b33"][0] for b in P])
    if t == "n10":
        d["nocut"] = mine.matrix(P, needs, 1, 0.0)
        d["nocut_first"] = [mine.one("first_fit", b, mine.pieces(next(s for s in SHAPES if s["id"] == "fink-p5-t50-b33")), 1, 0.0) for b in P]
    tmp = parts / f"tmp-{t}.npz"; np.savez_compressed(tmp, **d); tmp.rename(out)
    print(t, "done", round(time.time() - t0, 1), "s", flush=True)
