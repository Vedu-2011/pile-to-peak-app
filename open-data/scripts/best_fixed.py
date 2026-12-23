"""Method 2's shape per type (lowest average on the same piles), for the engine to repeat."""
import json
import numpy as np
from common import ROOT, SHAPES, TYPES
b = {}
for t in TYPES:
    z = np.load(ROOT / f"results/parts/mine-{t}.npz")
    b[t] = SHAPES[z["shapes"][z["main"].mean(0).argmin()]]["id"]
json.dump(b, open(ROOT / "results/parts/best-fixed.json", "w"), indent=1)
