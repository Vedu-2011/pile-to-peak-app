"""Three follow-ups: is it fair to use the force at mid-board, why anaStruct is a hair off, and would this check notice a real mistake?"""
import collections, csv, importlib, json, math, pathlib
import numpy as np
from anastruct import SystemElements
HERE = pathlib.Path(__file__).parent
c3 = importlib.import_module("3_compare")
out = {}
# a. 3.9-3 at 401 points along every pushed top board, with the push and the bending that exist at that point.
x = np.linspace(0, 1, 401); flips = {16: [], "all": []}; worst = 0
for a in c3.app:
    for _, bar, c, p, _ in c3.walk([a]):
        if bar["role"] != "top" or p[0] > -0.01: continue
        N = -(p[0] + (p[1] - p[0]) * (1 - 2 * x)); M = p[2] * 4 * x * (1 - x)     # push falls evenly from the low end; ends mirror
        slim = c["lengthIn"] / 3.5; FcE = 0.822 * 580000 / slim**2; r = FcE / 1550; h = (1 + r) / 1.6
        Fc = 1550 * (h - math.sqrt(h * h - r / 0.8)); fc = N / 5.25
        if fc.max() >= FcE: continue
        share = float(np.max((fc / Fc) ** 2 + M / 3.0625 / 1350 / (1 - fc / FcE)))
        if c["use"] <= 1: worst = max(worst, share - c["use"])
        if (share <= 1) != c["ok"]:
            row = [a["span"] // 12, a["shape"]["id"], bar["id"], round(c["use"], 5), round(share, 5)]
            flips["all"].append(row); a["span"] == 192 and flips[16].append(row)
out["point_by_point"] = dict(flips_16ft=flips[16], flips_all_widths=flips["all"], most_the_share_rises_on_a_passing_board=worst)
strict = {d["shape"] for d in c3.res["limits_16ft"]["manual_values_lower_end_push"]["board_differences"]}
rows = list(csv.DictReader(open(HERE / "../data/results.csv")))
out["strict_reading_16ft_shapes"] = {s: sum(r["shape_picked"] == s for r in rows) for s in strict}
out["strict_note"] = "how many of the 10,000 published piles picked that shape"
# b. anaStruct: does its gap depend on how stiff the boards are? A pin-jointed truss like this must not care.
import sys; sys.argv = ["", "0", "1", "100000"]
solve = importlib.import_module("2_solve")
hard = max((a for a in c3.main), key=lambda a: max(abs(s - c["forceLb"]) for _, _, c, _, s in c3.walk([a])))
out["anastruct_worst_shape"] = hard["shape"]["id"]; out["anastruct_gap_by_stiffness"] = {}
for k in (1e-3, 1, 1e3):
    solve.A = 5.25 * k
    out["anastruct_gap_by_stiffness"][str(k)] = max(abs(s - c["forceLb"]) for s, c in zip(solve.anastruct(hard["shape"]), hard["check"]["bars"]))
# c. Planted mistakes. Each must be noticed.
planted = {}
for name, v in (("stiffness for bowing 510,000 (No. 3 row)", dict(Emin=510000)), ("pull limit 575 (no size factor)", dict(Ft=575)), ("push limit 1,350 (no size factor)", dict(Fc=1350)), ("bending limit 900 (no size factor)", dict(Fb=900)), ("length limit 60 instead of 50", dict(slim=60))):
    r = c3.limits(c3.app, {**c3.MANUAL, **v}); planted[name] = dict(boards_that_flip=len(r["board_differences"]), largest_share_gap=r["largest_share_gap"])
out["planted_mistakes"] = planted
json.dump(out, open(HERE / "extra.json", "w"), indent=1); print(json.dumps(out, indent=1)[:5000])
