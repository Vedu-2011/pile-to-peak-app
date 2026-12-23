"""A second, separate truss solver, board check and matcher. Written from docs/ENGINE.md's stated rules and
textbook formulas, without reading the engine's solver, check or matcher.
Forces: stiffness method (how far does every joint move?), not the engine's equations."""
import ctypes, math, pathlib, subprocess
import numpy as np

HERE = pathlib.Path(__file__).parent
A, S = 1.5 * 3.5, 1.5 * 3.5**2 / 6                     # 2x4 area and section modulus
FB, FT, FC, EMIN = 1350.0, 860.0, 1550.0, 580000.0     # psi, Douglas Fir-Larch No. 2, size-adjusted


def forces(shape, psf=35.0, spacing=24.0):
    J, B = shape["joints"], shape["bars"]
    n = len(J)
    K, f = np.zeros((2 * n, 2 * n)), np.zeros(2 * n)
    w = psf / 144 * spacing                            # lb per inch of level run
    geo = []
    for b in B:
        i, j = b["a"], b["b"]
        dx, dy = J[j]["x"] - J[i]["x"], J[j]["y"] - J[i]["y"]
        L = math.hypot(dx, dy)
        v = np.array([-dx / L, -dy / L, dx / L, dy / L])
        d = [2 * i, 2 * i + 1, 2 * j, 2 * j + 1]
        K[np.ix_(d, d)] += np.outer(v, v) * 1000 / L
        geo.append((v, d, L, abs(dx)))
        if b["role"] == "top":
            f[d[1]] -= w * abs(dx) / 2
            f[d[3]] -= w * abs(dx) / 2
    held = {2 * shape["pin"], 2 * shape["pin"] + 1, 2 * shape["roller"] + 1}
    free = [k for k in range(2 * n) if k not in held]
    u = np.zeros(2 * n)
    u[free] = np.linalg.solve(K[np.ix_(free, free)], f[free])
    return [(float(v @ u[d]) * 1000 / L, L, run) for v, d, L, run in geo], w


def column_limit(length, side):
    r = length / side
    e = 0.822 * EMIN / r**2 / FC
    t = (1 + e) / 1.6
    return FC * (t - math.sqrt(t * t - e / 0.8))


def check(shape, psf=35.0, spacing=24.0):
    """(force, use, ok) for every bar."""
    F, w = forces(shape, psf, spacing)
    out = []
    for b, (N, L, run) in zip(shape["bars"], F):
        top = b["role"] == "top"
        bend = w * run**2 / 8 / S / FB if top else 0.0
        if N > -0.01:                                  # an unloaded board can leave rounding dust: not a push
            use, slim = max(N, 0) / A / FT + bend, 0
        else:
            side = 3.5 if top else 1.5
            fc, slim = -N / A, L / side
            use = fc / column_limit(L, side)
            if bend:
                use = use**2 + bend / (1 - fc / (0.822 * EMIN / slim**2)) if fc < 0.822 * EMIN / slim**2 else math.inf
        out.append((N, use, use <= 1 and slim <= 50))
    return out


def pieces(shape, trim=3.0):
    J = shape["joints"]
    return [math.hypot(J[b["b"]]["x"] - J[b["a"]]["x"], J[b["b"]]["y"] - J[b["a"]]["y"]) + trim for b in shape["bars"]]


def _lib():
    so, src = HERE / "match.so", HERE / "match.c"
    if not so.exists() or so.stat().st_mtime < src.stat().st_mtime:
        subprocess.run(["cc", "-O3", "-shared", "-fPIC", "-o", str(so), str(src)], check=True)
    return ctypes.CDLL(str(so))


lib = _lib()
_d, _i = ctypes.c_double, ctypes.c_int
_p = np.ctypeslib.ndpointer(np.float64, flags="C")
for _f in (lib.least_new, lib.first_fit):
    _f.restype, _f.argtypes = _d, [_p, _i, _p, _i, _i, _d]
lib.matrix.restype = None
lib.matrix.argtypes = [_p, _i, _i, _p, np.ctypeslib.ndpointer(np.int32), _i, _i, _d, _p]


def one(fn, boards, need, max_pieces=2, kerf=0.125):
    b, p = np.array(boards, float), np.array(need, float)
    return getattr(lib, fn)(b, len(b), p, len(p), max_pieces, kerf)


def matrix(piles, needs, max_pieces=2, kerf=0.125):
    """New wood in inches, one row per pile and one column per shape."""
    piles = np.ascontiguousarray(piles, float)
    P, k = np.zeros((len(needs), 16)), np.array([len(x) for x in needs], np.int32)
    for s, x in enumerate(needs):
        P[s, : len(x)] = x
    out = np.zeros((len(piles), len(needs)))
    lib.matrix(piles, len(piles), piles.shape[1], P, k, len(needs), max_pieces, kerf, out)
    return out
