"""Compares the app with PyNite and anaStruct, then rebuilds the board check from the cited tables. Writes results.json."""
import csv, json, math, pathlib, statistics as st, sys
HERE = pathlib.Path(__file__).parent
app = json.load(open(HERE / "parts/app-shapes.json"))
got = {(r["span"], r["id"]): r for i in (0, 1) for r in json.load(open(HERE / f"parts/solved-{i}-2.json"))}
assert len(got) == len(app) == 3744

# --- board limits, typed in from the sources, not from the app -------------------------------------------------
# Oregon State grading manual, Table 2.1 (p. 17), No. 2, "2 to 4 in wide" row, single member.
MANUAL = dict(Fb=1350, Ft=860, Fc=1550, Emin=580_000)
# NDS 2018 Supplement, Table 4A, Douglas Fir-Larch No. 2 (900 / 575 / 1350) x size factors for 4 in wide (1.5 / 1.5 / 1.15).
EXACT = dict(Fb=900 * 1.5, Ft=575 * 1.5, Fc=1350 * 1.15, Emin=580_000)
B, D = 1.5, 3.5


def limit(push, moment, length, top, v):
    """(share, passes) by NDS 2018. push is the axial force: minus = pushed."""
    area, fb = B * D, moment * 6 / (B * D * D)
    if push > -0.01:                                                     # pulled, or nothing in it
        ft = max(push, 0) / area
        share = max(ft / v["Ft"] + fb / v["Fb"], (fb - ft) / v["Fb"])      # 3.9-1 and 3.9-2
        return share, share <= 1
    d = D if top else B                                                  # the deck holds top boards the thin way
    slim, fc = length / d, -push / area
    FcE = 0.822 * v["Emin"] / slim**2                                    # 3.7.1.5
    a, k = FcE / v["Fc"], 1.6
    Cp = (1 + a) / k - math.sqrt(((1 + a) / k) ** 2 - a / 0.8)           # 3.7-1
    share = fc / (v["Fc"] * Cp)
    if fb:                                                               # 3.9-3, and 3.9.2 also wants fc < FcE
        share = max(share, share**2 + fb / (v["Fb"] * (1 - fc / FcE))) if fc < FcE else math.inf
    return share, share <= 1 and slim <= v.get("slim", 50)                              # 3.7.1.4


def gaps(name, pairs):
    g = [abs(a - b) for a, b in pairs]
    rel = [abs(a - b) / abs(b) for a, b in pairs if abs(b) > 1]
    return dict(compared=len(g), largest_lb=max(g), middle_lb=st.median(g), largest_share=max(rel), middle_share=st.median(rel),
                sign_flips=sum(a * b < 0 and max(abs(a), abs(b)) > 0.01 for a, b in pairs), what=name)


def walk(rows):
    for a in rows:
        r = got[a["span"], a["shape"]["id"]]
        for k, (bar, c) in enumerate(zip(a["shape"]["bars"], a["check"]["bars"])):
            yield a, bar, c, r["pynite"][k], r["anastruct"][k]


def forces(rows):
    w = list(walk(rows))
    return dict(shapes=len(rows), pynite=gaps("PyNite", [(p[0], c["forceLb"]) for _, _, c, p, _ in w]),
                anastruct=gaps("anaStruct", [(s, c["forceLb"]) for _, _, c, _, s in w]),
                bending_largest_inlb=max(abs(p[2] - c["momentInLb"]) for _, _, c, p, _ in w),
                biggest_force_lb=max(abs(c["forceLb"]) for _, _, c, _, _ in w),
                idle_pieces=sum(abs(c["forceLb"]) < 0.01 for _, _, c, _, _ in w))


def limits(rows, v, end=False):
    """Every pass or fail that differs. Forces come from PyNite. end=True uses the biggest push anywhere in the board."""
    out, near, n, worst, app_pass, my_pass, by_length = [], 0, 0, 0, 0, 0, 0
    for a in rows:
        mine = []
        for _, bar, c, p, _ in walk([a]):
            share, ok = limit(min(p[1], p[0]) if end else p[0], p[2] if bar["role"] == "top" else 0, c["lengthIn"], bar["role"] == "top", v)
            mine.append(ok); n += 1; near += abs(share - 1) < 0.01
            if c["governs"] == "slender": by_length += 1       # the app shows length / 50 here, so shares can't be compared
            elif math.isfinite(share):
                worst = max(worst, abs(share - c["use"]))
            if ok != c["ok"]:
                out.append(dict(width_ft=a["span"] // 12, shape=a["shape"]["id"], piece=bar["id"], role=bar["role"], force_lb=round(p[0], 1),
                                app_share=round(c["use"], 5), my_share=round(share, 5), app="pass" if c["ok"] else "fail", mine="pass" if ok else "fail"))
        app_pass += a["check"]["ok"]; my_pass += all(mine)
    return dict(boards=n, boards_within_1pct_of_limit=near, board_differences=out, largest_share_gap=worst, boards_decided_by_length=by_length, shapes_pass_app=app_pass, shapes_pass_mine=my_pass)


main = [a for a in app if a["span"] == 192]
res = dict(note="Done after the main test.", forces_16ft=forces(main), forces_all_widths=forces(app))
for name, rows in (("16ft", main), ("all_widths", app)):
    res[f"limits_{name}"] = {"manual_values": limits(rows, MANUAL), "nds_unrounded": limits(rows, EXACT), "manual_values_lower_end_push": limits(rows, MANUAL, True)}

# --- the drawing itself: right slope, flat tie, whole width covered, right number of boards and lengths? ----------------------------------------------------
bad = []
for a in app:
    s, J = a["shape"], a["shape"]["joints"]
    half, rise = a["span"] / 2, a["span"] / 2 * s["pitch"] / 12
    ends = [i for b in s["bars"] if b["role"] == "top" for i in (b["a"], b["b"])]
    on_roof = all(abs(J[i]["y"] - rise * (1 - abs(J[i]["x"] - half) / half)) < 1e-9 for i in ends)
    flat = all(abs(J[i]["y"]) < 1e-9 for b in s["bars"] if b["role"] == "bottom" for i in (b["a"], b["b"]))
    cover = sum(abs(J[b["b"]]["x"] - J[b["a"]]["x"]) for b in s["bars"] if b["role"] == "top")
    if not (on_roof and flat and abs(cover - a["span"]) < 1e-9 and 2 * len(J) == len(s["bars"]) + 3): bad.append((a["span"], s["id"]))
    for b, c in zip(s["bars"], a["check"]["bars"]):
        p, q = J[b["a"]], J[b["b"]]
        if abs(math.dist((p["x"], p["y"]), (q["x"], q["y"])) - c["lengthIn"]) > 1e-9: bad.append((a["span"], s["id"], b["id"]))
res["drawings_wrong"] = bad

# --- cut lengths of the shapes that pass, worked out here: PyNite's forces, my limits, joints 3 in longer -----------
needs = {}
for a in app:
    if all(limit(p[0], p[2] if bar["role"] == "top" else 0, c["lengthIn"], bar["role"] == "top", MANUAL)[1] for _, bar, c, p, _ in walk([a])):
        at = [(j["x"], j["y"]) for j in a["shape"]["joints"]]
        needs.setdefault(a["span"], []).append([math.dist(at[b["a"]], at[b["b"]]) + 3 for b in a["shape"]["bars"]])
json.dump(needs, open(HERE / "parts/my-needs.json", "w"))
sys.path.insert(0, str(HERE.parent / "check"))
import mine as second                                                   # the benchmark's own matcher, no app code

# --- the example pile and 300 published piles --------------------------------------------------------------------
piles = json.load(open(HERE / "parts/app-piles.json"))
pub = {(r["type"], int(r["pile"])): r for r in csv.DictReader(open(HERE / "../data/results.csv"))}
used, cut_bad, pub_bad, pairs, pairs2, lim_bad = {}, [], [], [], [], []
for p in piles:
    a = dict(span=192, shape=p["shape"], check=p["check"])
    used[p["shape"]["id"]] = used.get(p["shape"]["id"], 0) + 1
    for _, bar, c, py, an in walk([a]):
        pairs.append((py[0], c["forceLb"])); pairs2.append((an, c["forceLb"]))
        if limit(py[0], py[2] if bar["role"] == "top" else 0, c["lengthIn"], bar["role"] == "top", MANUAL)[1] != c["ok"]: lim_bad.append((p["type"], p["pile"], bar["id"]))
    # Can the cut plan really be sawn? At most two pieces a board, 1/8 in between them, nothing past the end.
    new = 0
    for i, board in enumerate(p["boards"]):
        mine = [q for q in p["pieces"] if q["boardId"] == f"B{i}"]
        if len(mine) > 2 or sum(q["cutIn"] for q in mine) + 0.125 * (len(mine) - 1) > board + 1e-9: cut_bad.append((p["type"], p["pile"], i))
    for q, bar, c in zip(p["pieces"], p["shape"]["bars"], p["check"]["bars"]):
        if abs(q["cutIn"] - c["lengthIn"] - 3) > 1e-9: cut_bad.append((p["type"], p["pile"], bar["id"]))
        new += q["cutIn"] if q["boardId"] is None else 0
    if abs(new - p["newIn"]) > 1e-6: cut_bad.append((p["type"], p["pile"], "sum"))
    if p["type"] != "example":
        r = pub[p["type"], p["pile"]]
        if abs(float(r["pile_picks_ft"]) - new / 12) > 6e-5 or r["shape_picked"] != p["shape"]["id"]: pub_bad.append((p["type"], p["pile"]))
least = [float(min(second.matrix([p["boards"]], needs[192])[0])) for p in piles]
res["piles"] = dict(not_the_least_new_wood=[(p["type"], p["pile"]) for p, l in zip(piles, least) if abs(l - p["newIn"]) > 1e-6],
                    example_shape=piles[0]["shape"]["id"], example_new_in=piles[0]["newIn"], random_piles=len(piles) - 1, different_shapes_picked=len(used),
                    pynite=gaps("PyNite", pairs), anastruct=gaps("anaStruct", pairs2), limit_differences=lim_bad, cut_plans_that_do_not_work=cut_bad, not_as_published=pub_bad)
json.dump(res, open(HERE / "results.json", "w"), indent=1)

with open(HERE / "limit-differences.csv", "w", newline="") as f:
    w = None
    for name, r in res["limits_all_widths"].items():
        for d in r["board_differences"]:
            row = dict(values=name, **d); w = w or csv.DictWriter(f, row); f.tell() or w.writeheader(); w.writerow(row)
short = lambda o: {k: (short(v) if isinstance(v, dict) else f"{len(v)} rows" if isinstance(v, list) else v) for k, v in o.items()}
print(json.dumps(short(res), indent=1))
