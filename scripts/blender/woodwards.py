"""Woodward's W43 ( 2009, Henriquez Partners ) for City Drive: a flatiron of pale slabs and blue glass with round balconies at its prows, red steel up them for
vines to climb, two garden floors let into it, and a red trellis for a cornice with trees behind.
  python woodwards.py OUT id [preview]    ( x 106 degrees from north; its prows to z minus and to x minus, z plus )
Its plan and height are OpenStreetMap's and the public lidar's; its look is from photos looked at only. The side to the court is partly a guess."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, bar, beam, clump, curtain, edge, gravel, lid, np, out, parapet, plain, rect, right, slab, wrap  # noqa: E402,F401
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

RING = right([(1.1, -27.8), (-18.4, 6.9), (-18.6, 9.0), (-18.4, 13.6), (-18.0, 15.8), (-17.0, 17.1), (-15.6, 17.6), (-14.0, 17.3), (-2.6, 14.3), (13.4, 10.0), (13.4, -11.1), (13.4, -30.6),
              (13.1, -32.4), (12.1, -33.6), (10.7, -34.0), (9.2, -33.4), (2.4, -29.1)])
FLOOR, N = 2.85, 40
NOTCH = (9, 10, 28, 29)


def build(name):
    rnd = np.random.default_rng(43)
    glass = Skin(curtain("wdw_glass", 0xa9c4d6, 0x5f7f98, 0x3f464c, 4, 6, bar_=0.05, blinds=0.12, blind=0xd6d6d0, vary=0.16, band=0x2e3338, deep=0.12, thin=0.68, seed=43, gleam=0.5), 1.0)
    dark = Skin(curtain("wdw_dark", 0x5a6c78, 0x222a30, 0x2c3034, 1, 4, bar_=0.05, blinds=0, vary=0.2, seed=44), 1.0)
    stone, red = Even(plain("wdw_slabs", 0xcabda5, 0.85), 4.0), Even(plain("wdw_red", 0xa4452f, 0.6), 4.0)
    panel, rail = Even(plain("wdw_panel", 0x34383c, 0.7), 4.0), Even(plain("wdw_rail", 0x93a6ae, 0.3), 4.0)
    top, bark = Even(gravel("wdw_roof"), 8.0), Even(plain("wdw_bark", 0x5b4a3b, 0.95), 1.0)
    leaf, gold = Even(plain("wdw_leaf", 0x5f7f35, 0.95), 1.0), Even(plain("wdw_gold", 0x9a9a3c, 0.95), 1.0)
    inner, big, frame = out(RING, -1.5), out(RING, 0.15), out(RING, 0.75)
    roof = FLOOR * N
    mids = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, math.dist(a, b)) for a, b in zip(RING, RING[1:] + RING[:1])]
    # A prow is where its sides are short.
    prow = [w < 6 for *_, w in mids]
    for k in range(N):
        y = k * FLOOR
        if k in NOTCH:
            wrap(dark, inner, inner, y, y + FLOOR, 8, FLOOR)
            if k in (9, 28):
                for _ in range(16):
                    i = int(rnd.integers(len(RING)))
                    a, b, t = out(RING, -0.8)[i], out(RING, -0.8)[(i + 1) % len(RING)], rnd.random()
                    clump(leaf, rnd, a[0] + (b[0] - a[0]) * t, y + 0.8, a[1] + (b[1] - a[1]) * t, rnd.uniform(0.5, 0.9), 0.9, 6, 3)
        else:
            for i in range(len(RING)):
                j = (i + 1) % len(RING)
                ring = inner if prow[i] else RING
                a, b = ring[i], ring[j]
                wrap(glass, [a, b], [a, b], y, y + FLOOR, 7.8, 4 * FLOOR, False, u=rnd.integers(6) / 6, v=(k % 4) / 4)
                if not prow[i] and k:
                    F = edge(a, b)
                    for c, d in ((a, inner[i]), (inner[j], b)):  # ( the ends of the wall, where the balconies begin )
                        panel.poly((d[0], y, d[1]), (c[0], y, c[1]), (c[0], y + FLOOR, c[1]), (d[0], y + FLOOR, d[1]))
                        panel.poly((c[0], y, c[1]), (d[0], y, d[1]), (d[0], y + FLOOR, d[1]), (c[0], y + FLOOR, c[1]))
                    for s in np.arange(-F.long / 2 + 3.9, F.long / 2 - 2, 7.8):
                        bar(panel, F, s - 0.85, s + 0.85, y + 0.25, y + FLOOR - 0.02, 0, 0.10, False)
        slab(stone, big, y - 0.12, y + 0.16)
        if k > 1:
            for i in range(len(RING)):
                if prow[i]:                                    # ( clear rails round the balconies )
                    a, b = big[i], big[(i + 1) % len(RING)]
                    for p, q in ((a, b), (b, a)):
                        rail.poly((p[0], y + 0.16, p[1]), (p[0], y + 1.15, p[1]), (q[0], y + 1.15, q[1]), (q[0], y + 0.16, q[1])) if p is b else rail.poly((q[0], y + 0.16, q[1]), (p[0], y + 0.16, p[1]), (p[0], y + 1.15, p[1]), (q[0], y + 1.15, q[1]))
        if k and (k % 2 == 0):                                 # a red beam round it every second floor, like a creeper's ladder
            for i in range(len(RING)):
                F = edge(frame[i], frame[(i + 1) % len(RING)])
                bar(red, F, -F.long / 2, F.long / 2, y - 0.1, y + 0.22, -0.18, 0.05)
    # Red posts up the two prows and their first bays.
    for i in range(len(RING)):
        a, b = frame[i], frame[(i + 1) % len(RING)]
        if prow[i] or prow[i - 1]:
            beam(red, (a[0], 0, a[1]), (a[0], roof - 4, a[1]), 0.24)
        if not prow[i]:
            w = math.dist(a, b)
            for t in (4.0 / w, 1 - 4.0 / w):
                beam(red, (a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t), (a[0] + (b[0] - a[0]) * t, roof - 4, a[1] + (b[1] - a[1]) * t), 0.2)
    slab(stone, big, roof - 0.15, roof + 0.2)
    lid(top, RING, roof + 0.22)
    # The cornice: two red rings and laths between, over the last floor.
    o1, o2 = out(RING, 0.3), out(RING, 2.0)
    y = roof - 1.0
    for ring in (o1, o2):
        for i in range(len(ring)):
            F = edge(ring[i], ring[(i + 1) % len(ring)])
            bar(red, F, -F.long / 2, F.long / 2, y, y + 0.55, -0.15, 0.15)
    for i in range(len(o1)):
        a, b, c, d = o1[i], o1[(i + 1) % len(o1)], o2[(i + 1) % len(o1)], o2[i]
        n = max(1, round(math.dist(d, c) / 1.1))
        for j in range(n):
            p, q = [(m[0] + (w[0] - m[0]) * j / n, y + 0.3, m[1] + (w[1] - m[1]) * j / n) for m, w in ((a, b), (d, c))]
            beam(red, p, q, 0.16, 0.3)
    ring = out(RING, -0.5)
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        for p, q in ((a, b), (b, a)):
            rail.poly((q[0], roof + 0.2, q[1]), (p[0], roof + 0.2, p[1]), (p[0], roof + 1.4, p[1]), (q[0], roof + 1.4, q[1]))
    house = rect(-2.6, 11.0, -11.0, 9.0)
    wrap(dark, house, house, roof, roof + 5.6, 8, 5.6)
    parapet(panel, top, house, roof + 5.6, 0.6)
    for x, z in ((9.5, -28), (6.5, -24.5), (10.5, -23.5), (3.2, -20), (8.6, -18.5), (-0.5, -14.5), (5, -14.5), (-5, -7), (-9, -1), (-14.5, 7.5), (-14.5, 13.0), (-10.0, 12.5), (-10.5, 5.5), (-6.0, 11.0)):
        t = rnd.uniform(3.4, 5.4)
        beam(bark, (x, roof, z), (x, roof + t * 0.7, z), 0.18)
        for _ in range(5):
            r = rnd.uniform(0.7, 1.25)
            clump(gold if rnd.random() < 0.55 else leaf, rnd, x + rnd.uniform(-1, 1), roof + t * rnd.uniform(0.6, 1.0), z + rnd.uniform(-1, 1), r, 0.8, 6, 3)
    o = join([s.solid("wdw" + str(i)) for i, s in enumerate((glass, dark, stone, red, panel, rail, top, bark, leaf, gold))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-2, 58, -8), 185, ((190, 0), (255, 0), (30, 8), (330, 30)), 900)
        look(sys.argv[3] + "-low", (0, 100, -8), 80, ((200, -8), (250, 10)), 900)
