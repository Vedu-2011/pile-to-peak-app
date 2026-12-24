"""Checks the edge-case piles with the benchmark's second matcher (check/match.c), which shares no code with the app."""
import collections, json, pathlib, sys
HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "check"))
import mine
E = json.load(open(HERE / "parts/edges.json"))
NEEDS = json.load(open(HERE / "parts/my-needs.json"))      # from 3_compare.py: passing shapes and cut lengths, not the app's
rows, wrong = collections.defaultdict(lambda: collections.Counter()), []
odd = 0
for p in E["piles"]:
    needs = NEEDS[str(p["span"])]
    r = rows[p["why"]]; r["piles"] += 1; r[p["kind"] if p["kind"] == "roof" else p["reason"]] += 1
    least = mine.matrix([p["boards"]], needs)[0] if p["boards"] else [sum(n) for n in needs]
    best = float(min(least))
    if abs(best - p["newIn"]) > 1e-6: wrong.append(("new wood", p["why"], p["span"], p["boards"], best, p["newIn"]))
    fits = any(min(n) <= max(p["boards"], default=0) + 1e-9 for n in needs)
    if p["kind"] == "cant" and p["reason"] == "pile-too-short" and fits: odd += 1; r["short, yet some shape could use a board"] += 1
    if p["old"] and best > 1e-6 and p["kind"] == "roof": wrong.append(("old wood only, yet a roof", p["why"], p["span"]))
    if best < 1e-6 and p["kind"] != "roof": wrong.append(("needs nothing, yet can't", p["why"], p["span"], p["boards"]))
    if p["pieces"]:
        for i, b in enumerate(p["boards"]):
            q = sorted((q for q in p["pieces"] if q["boardId"] == f"B{i}"), key=lambda q: q["startIn"])
            if len(q) > 2 or (q and q[-1]["startIn"] + q[-1]["cutIn"] > b + 1e-9) or (len(q) == 2 and q[1]["startIn"] - q[0]["startIn"] - q[0]["cutIn"] < 0.125 - 1e-9): wrong.append(("cut plan", p["why"], b))
res = dict(piles=len(E["piles"]), wrong=wrong, rows={k: dict(v) for k, v in rows.items()}, app_seconds=E["seconds"],
           text={k: E[k] for k in ("eighths read back exactly", "sixteenths round down", "after 'add them', the pile makes the truss", "idle pieces pass")}, typed=E["typed"],
           idle=E["idle"], slenderIdle=E["slenderIdle"], shortestPieceIn=E["shortestPieceIn"], passing=E["passing"])
json.dump(res, open(HERE / "edges.json", "w"), indent=1, ensure_ascii=False)
print(json.dumps(res["rows"], indent=0), len(res["wrong"]), res["wrong"][:4], odd)
