"""Works out every member force again with two open programs, from the drawing alone.
PyNite: a frame with hinged ends. The roof load is spread along each top board, as on a real roof, so PyNite
        works out the joint loads and the bending itself.
anaStruct: a pin-jointed truss with loads on the joints.
Neither gets the app's loads or forces. Usage: python 2_solve.py <part> <parts> [every nth shape]"""
import json, math, pathlib, sys, time
from anastruct import SystemElements
from Pynite import FEModel3D

HERE = pathlib.Path(__file__).parent
me, of = int(sys.argv[1]), int(sys.argv[2])
nth = int(sys.argv[3]) if len(sys.argv) > 3 else 1
PSF, APART_FT = 35, 2                      # stated in docs/PREREG.md
PER_IN = PSF * APART_FT / 12               # lb on each inch of level ground
E, A, I = 1.6e6, 1.5 * 3.5, 1.5 * 3.5**3 / 12


def pynite(s):
    J, B = s["joints"], s["bars"]
    m = FEModel3D()
    m.add_material("wood", E, E / 16, 0.3, 0)
    m.add_section("2x4", A, 3.5 * 1.5**3 / 12, I, 1)
    for i, j in enumerate(J):
        m.add_node(f"N{i}", j["x"], j["y"], 0)
        # Flat problem: nothing moves out of the page. Every board end is a hinge, so joints need no turning of their own.
        m.def_support(f"N{i}", i == s["pin"], i in (s["pin"], s["roller"]), True, True, True, True)
    for k, b in enumerate(B):
        m.add_member(f"M{k}", f"N{b['a']}", f"N{b['b']}", "wood", "2x4")
        m.def_releases(f"M{k}", Rzi=True, Rzj=True)
        if b["role"] == "top":
            p, q = J[b["a"]], J[b["b"]]
            w = -PER_IN * abs(q["x"] - p["x"]) / math.dist((p["x"], p["y"]), (q["x"], q["y"]))
            m.add_member_dist_load(f"M{k}", "FY", w, w)
    m.analyze_linear()
    out = []
    for k in range(len(B)):
        t = m.members[f"M{k}"]
        ends = -t.axial(0), -t.axial(t.L())           # PyNite counts a push as positive
        out.append([-t.axial(t.L() / 2), min(ends), max(abs(t.max_moment("Mz")), abs(t.min_moment("Mz")))])
    return out


def anastruct(s):
    J, B = s["joints"], s["bars"]
    m = SystemElements(EA=E * A)
    ids = [m.add_truss_element([[J[b["a"]]["x"], J[b["a"]]["y"]], [J[b["b"]]["x"], J[b["b"]]["y"]]]) for b in B]
    node = [m.find_node_id([j["x"], j["y"]]) for j in J]
    down = [0.0] * len(J)
    for b in B:
        if b["role"] == "top":
            for i in (b["a"], b["b"]):
                down[i] += PER_IN * abs(J[b["b"]]["x"] - J[b["a"]]["x"]) / 2
    m.add_support_hinged(node[s["pin"]])
    m.add_support_roll(node[s["roller"]], direction="x")
    for i, d in enumerate(down):
        if d:
            m.point_load(node[i], Fy=-d)
    m.solve()
    out = []
    for i in ids:
        r = m.get_element_results(i)
        assert abs(r["Nmax"] - r["Nmin"]) < 1e-6
        out.append(r["Nmax"])
    return out


jobs = json.load(open(HERE / "parts/app-shapes.json"))[me::of][::nth]
t0, res = time.time(), []
for j in jobs:
    s = j["shape"]
    res.append(dict(span=j["span"], id=s["id"], pynite=pynite(s), anastruct=anastruct(s)))
name = f"solved-{me}-{of}.json" if nth == 1 else f"trial-{me}.json"
json.dump(res, open(HERE / "parts" / name, "w"))
print(len(res), "shapes", round(time.time() - t0, 1), "s", res[0] if nth > 1 else "")
