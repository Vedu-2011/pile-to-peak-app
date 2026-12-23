"""200 mixed cases, on their own seed. None of these piles is used in the benchmark."""
import json, random
r = random.Random("agree-20261226")
out = []
for i in range(200):
    n = r.choice([1, 2, 3, 4, 6, 8, 10, 10, 10, 12, 16, 20, 24])
    lo, hi = r.choice([(24, 120), (24, 120), (48, 96), (72, 108), (12, 240), (96, 96)])
    out.append(dict(id=i, spanIn=r.choice([192, 192, 192, 120, 144, 240]), psf=r.choice([35, 35, 50, 20]), spacingIn=r.choice([24, 24, 16]),
                    maxPieces=r.choice([2, 2, 2, 1]), kerfIn=r.choice([0.125, 0.125, 0]),
                    boards=[r.randint(lo * 4, hi * 4) / 4 for _ in range(n)]))
json.dump(out, open("results/agree-cases.json", "w"))
