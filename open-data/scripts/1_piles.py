"""Makes the piles exactly as docs/PREREG.md says."""
import csv, random
from common import ROOT, SEED, TYPES

for suffix, name in (("", "piles.csv"), (":pick", "piles-pick.csv")):
    with open(ROOT / "data" / name, "w", newline="") as f:
        w = csv.writer(f); w.writerow(["type", "pile", "lengths_in"])
        for t, (n, lo, hi) in TYPES.items():
            r = random.Random(f"{SEED}:{t}{suffix}")
            for i in range(1000):
                w.writerow([t, i, " ".join(f"{lo * 12 + int(r.random() * ((hi - lo) * 48 + 1)) / 4:g}" for _ in range(n))])
