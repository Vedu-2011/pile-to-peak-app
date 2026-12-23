"""If the reduced stiffness (580,000 psi) were wrong, would the n10 result move? Needs results/parts/mine-n10.npz."""
import json, pathlib
import numpy as np
import mine
R = pathlib.Path(__file__).parent.parent
S = json.load(open(R / "data/shapes-192.json")); z = np.load(R / "results/parts/mine-n10.npz")
base = list(z["shapes"])
for e in (400000, 470000, 510000, 580000, 640000):
    mine.EMIN = float(e)
    ok = [i for i, s in enumerate(S) if all(b[2] for b in mine.check(s))]
    M = z["main"][:, [base.index(i) for i in ok if i in base]] / 12
    print(e, "psi:", len(ok), "shapes pass, new to the set:", len(set(ok) - set(base)), "| best fixed %.2f, pile picks %.2f, gain %.2f ft" % (M.mean(0).min(), M.min(1).mean(), M.mean(0).min() - M.min(1).mean()))
