"""Why is anaStruct up to 0.0003 lb off? It keeps joint positions as 32-bit numbers. Round the positions the same way
for PyNite, and the two should then agree. Writes rounding.json. Run after 1_app_side.mjs."""
import copy, json, pathlib, sys
import numpy as np
HERE = pathlib.Path(__file__).parent
code = (HERE / "2_solve.py").read_text().split("\njobs = ")[0]
sys.argv = ["2_solve.py", "0", "1"]
exec(compile(code, str(HERE / "2_solve.py"), "exec"))
was = now = 0
S = [j["shape"] for j in json.load(open(HERE / "parts/app-shapes.json")) if j["span"] in (192, 240)][::2]
for s in S:
    r = copy.deepcopy(s)
    for j in r["joints"]:
        j["x"], j["y"] = float(np.float32(j["x"])), float(np.float32(j["y"]))
    a, b = anastruct(s), anastruct(r)      # b: the load widths use the rounded positions too
    was = max([was] + [abs(p[0] - q) for p, q in zip(pynite(s), a)])
    now = max([now] + [abs(p[0] - q) for p, q in zip(pynite(r), b)])
out = dict(shapes=len(S), widths_ft=[16, 20], note='every other shape', largest_gap_lb=float(was), largest_gap_lb_with_pynite_given_32_bit_positions=float(now))
json.dump(out, open(HERE / "rounding.json", "w"), indent=1); print(out)
