"""Engine against my own checker on the 200 cases. Lists every disagreement in results/agreement.json."""
import collections, json, sys
import numpy as np
import mine

E = dict(shapes={}, checks={}, results=[])
for path in sys.argv[1:]:                              # the engine's answers, one file per part
    part = json.load(open(path))
    E["shapes"] |= part["shapes"]; E["checks"] |= part["checks"]; E["results"] += part["results"]
E["results"].sort(key=lambda r: r["id"])
assert len(E["results"]) == 200
cases = json.load(open("results/agree-cases.json"))
bad, n, worst = [], collections.Counter(), collections.defaultdict(float)


def note(kind, gap, limit, **where):
    n[kind] += 1
    worst[kind] = max(worst[kind], gap)
    if not gap <= limit:
        bad.append(dict(kind=kind, gap=gap, **where))


passing = {}
for key, ks in E["checks"].items():
    span, psf, sp = key.split(",")
    ok = []
    for s, k in zip(E["shapes"][span], ks):
        m = mine.check(s, float(psf), float(sp))
        tops = {b["id"] for b in s["bars"] if b["role"] == "top"}
        for b, (N, use, good) in zip(k["bars"], m):
            at = dict(load=key, shape=s["id"], bar=b["barId"])
            note("force, lb", abs(N - b["forceLb"]), 0.01, **at, engine=b["forceLb"], mine=N)
            # Two known differences in how "use" is REPORTED (not in pass/fail), written up in docs/AGREEMENT.md:
            # the engine shows length/50 when slenderness decides, and never shows less than the plain push share.
            if b["governs"] == "slender":
                note("too-slender boards: length / side / 50", abs(b["use"] - b["lengthIn"] / (3.5 if b["barId"] in tops else 1.5) / 50), 1e-9, **at)
            elif 0 < b["use"] - use and use <= 1 and b["use"] <= 1 and N < 0 and abs(b["use"] + N / mine.A / mine.column_limit(b["lengthIn"], 3.5)) < 1e-9:
                n["use skipped: engine shows the plain push share"] += 1
            elif b["use"] is not None and np.isfinite(use):
                note("how hard a board works (share of limit)", abs(use - b["use"]), 1e-6, **at, engine=b["use"], mine=use, governs=b["governs"])
            note("board pass/fail", float(good != b["ok"]), 0, **at, engine=b["ok"], mine=good)
        ok.append(all(x[2] for x in m))
        note("shape pass/fail", float(ok[-1] != k["ok"]), 0, load=key, shape=s["id"])
    passing[key] = ok


def fills_legal(c, need, match):
    """Is the engine's own cut plan possible with this pile, and is its total right?"""
    by, new = collections.defaultdict(list), 0
    for f, L in zip(match["fills"], need):
        if abs(f["cutIn"] - L) > 1e-6: return False
        if f["boardId"] is None: new += L
        else: by[int(f["boardId"][1:])].append(L)
    return abs(new - match["newIn"]) < 1e-6 and all(
        len(v) <= c["maxPieces"] and sum(v) + c["kerfIn"] * (len(v) - 1) <= c["boards"][b] + 1e-6 for b, v in by.items())


for c, r in zip(cases, E["results"]):
    S = E["shapes"][str(c["spanIn"])]
    needs = [mine.pieces(s) for s in S]
    M = mine.matrix([c["boards"]], needs, c["maxPieces"], c["kerfIn"])[0]
    for s, a, lo, b in zip(S, r["each"], r["floor"], M):
        note("engine's quick lower bound is never too high, in", max(0, lo - b), 0.001, case=c["id"], shape=s["id"])
        if a is not None: note("new wood for one shape, in", abs(a - b), 0.001, case=c["id"], shape=s["id"], engine=a, mine=b)
    p = r["pick"]
    note("matchBoards total, in", abs(r["pickMatch"]["newIn"] - M[p]), 0.001, case=c["id"], shape=S[p]["id"])
    note("matchBoards cut plan possible", float(not fills_legal(c, needs[p], r["pickMatch"])), 0, case=c["id"], shape=S[p]["id"])
    ok = passing[f"{c['spanIn']},{c['psf']},{c['spacingIn']}"]
    note("number of passing shapes", abs(sum(ok) - r["passed"]), 0, case=c["id"], engine=r["passed"], mine=sum(ok))
    best = min((m for m, o in zip(M, ok) if o), default=None)
    if r["kind"] == "roof":
        i = next(i for i, s in enumerate(S) if s["id"] == r["shape"])
        note("best roof, in", abs(r["match"]["newIn"] - best) if best is not None else np.inf, 0.001, case=c["id"], engine=r["match"]["newIn"], mine=best)
        note("best roof cut plan possible", float(not fills_legal(c, needs[i], r["match"])), 0, case=c["id"], shape=r["shape"])
    elif r["reason"] == "no-shape-passes":
        note("cant: no shape passes", float(best is not None), 0, case=c["id"])
    else:
        note("cant: missing wood, in", abs(sum(x["cutIn"] for x in r["missing"]) - best), 0.001, case=c["id"], reason=r["reason"], engine=sum(x["cutIn"] for x in r["missing"]), mine=best)

out = dict(cases=len(cases), compared=dict(n), worst_gap=dict(worst), disagreements=len(bad), list=bad)
json.dump(out, open("results/agreement.json", "w"), indent=1)
for k in n: print(f"{n[k]:7d}  worst {worst[k]:.3g}  {k}")
print("DISAGREEMENTS", len(bad), collections.Counter(b["kind"] for b in bad)); print(*bad[:12], sep="\n")
print(collections.Counter((r["kind"], r.get("reason")) for r in E["results"]))
