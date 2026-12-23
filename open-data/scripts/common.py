import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "check"))
SEED = "20261226"
# type: (boards, shortest ft, longest ft)
TYPES = {f"n{n:02d}": (n, 2, 10) for n in (4, 6, 8, 10, 12, 16, 20, 24)} | {"short10": (10, 4, 8), "even10": (10, 6, 9)}
SHAPES = json.load(open(ROOT / "data/shapes-192.json"))
FINK = "fink-p5-t50-b33"
