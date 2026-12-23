"""Does my own checker deserve trust? Hand-worked truss, try-everything matching, and a general solver (HiGHS)."""
import itertools, math, random
import numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds
import mine

# King post, 96 in half span, 72 in rise (a 3-4-5 triangle doubled). Top load W per side = 35/144*24*96 = 560 lb.
# Heel joint gets 280 up (560 reaction - 280 load): rafter = -280*120/72, tie = +280*96/72. Post = 0.
king = dict(pin=0, roller=1, joints=[dict(x=0, y=0), dict(x=192, y=0), dict(x=96, y=72), dict(x=96, y=0)],
            bars=[dict(a=a, b=b, role=r) for a, b, r in
                  [(0, 2, "top"), (2, 1, "top"), (0, 3, "bottom"), (3, 1, "bottom"), (3, 2, "web")]])
got = [x[0] for x in mine.check(king)]
want = [-280 * 120 / 72] * 2 + [280 * 96 / 72] * 2 + [0]
assert max(abs(g - w) for g, w in zip(got, want)) < 1e-6, (got, want)
print("PASS king post by hand", [round(g, 2) for g in got])


def brute(boards, need, mp, kerf):
    best = 1e9
    for pick in itertools.product(range(-1, len(boards)), repeat=len(need)):
        for b, L in enumerate(boards):
            mine_ = [need[i] for i, x in enumerate(pick) if x == b]
            if len(mine_) > mp or (mine_ and sum(mine_) + kerf * (len(mine_) - 1) > L + 1e-9):
                break
        else:
            best = min(best, sum(n for n, x in zip(need, pick) if x < 0))
    return best


def general(boards, need, mp, kerf):
    n, m = len(need), len(boards)
    A = np.zeros((n + 2 * m, n * m)); hi = np.zeros(n + 2 * m)
    for i in range(n):
        A[i, i * m : (i + 1) * m] = 1; hi[i] = 1
    for b in range(m):
        A[n + b, b::m] = 1; hi[n + b] = mp
        A[n + m + b, b::m] = np.array(need) + kerf; hi[n + m + b] = boards[b] + kerf + 1e-9
    r = milp(-np.repeat(need, m), integrality=np.ones(n * m), bounds=Bounds(0, 1),
             constraints=LinearConstraint(A, -np.inf, hi), options=dict(mip_rel_gap=0))
    return sum(need) + r.fun


rng, worst = random.Random("selftest"), 0
for _ in range(150):
    B = [rng.randint(80, 480) / 4 for _ in range(rng.randint(1, 4))]
    N = [rng.choice([30.5, 55.25, 67, rng.uniform(20, 110)]) for _ in range(rng.randint(2, 5))]
    mp = rng.choice([1, 2])
    a, b = mine.one("least_new", B, N, mp), brute(B, N, mp, 0.125)
    worst = max(worst, abs(a - b)); assert abs(a - b) < 1e-6, (B, N, mp, a, b)
print("PASS 150 small piles match trying every combination, worst gap", worst)
worst = 0
for _ in range(40):
    B = [rng.randint(96, 480) / 4 for _ in range(rng.randint(8, 14))]
    half = [rng.uniform(25, 110) for _ in range(5)]
    N = half + half + [rng.uniform(25, 90)] if rng.random() < .5 else [rng.uniform(25, 110) for _ in range(11)]
    a, b = mine.one("least_new", B, N), general(B, N, 2, 0.125)
    worst = max(worst, abs(a - b)); assert abs(a - b) < 1e-4, (B, N, a, b)
print("PASS 40 full-size piles match HiGHS, worst gap", worst)
# First fit by hand: 50 takes board 1 (60), 45 skips it (10 left) and takes 100, 40 takes the rest of 100, 30 is new.
assert mine.one("first_fit", [60, 100, 20], [30, 45, 50, 40]) == 30
print("PASS first fit by hand")
