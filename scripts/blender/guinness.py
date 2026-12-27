"""The Guinness Tower ( 1969 ) on West Hastings Street for City Drive: a slab of sea-green glass and grey-green panels in thin silver bars, a bay down
the middle of each end that stands taller between two dark piers.
  python guinness.py OUT id [preview]    ( x 23.7 degrees from north )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, beam, curtain, edge, gravel, lid, np, parapet, picture, plain, rect, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise  # noqa: E402

X0, X1, Z0, Z1 = -13.9, 13.9, -21.4, 21.4
C0, C1 = -4.5, 4.4                  # the taller bay
FOOT, N, FLOOR = 6.5, 23, 3.66
ROOF, HIGH, LOUVRE = FOOT + N * FLOOR, 99.0, 11


def panes(name, seed=3, floors=8, bays=8, px=96, wide=48, brown=False):
    """Each storey a row of green panes over a row of grey-green panels, thin bright bars between."""
    H, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    own = rnd.uniform(0.80, 1.22, (floors, bays))[row, col]
    c = (rgb(0x7a9f9f) + (rgb(0x486b6c) - rgb(0x7a9f9f)) * np.clip(fy / 0.55, 0, 1)[..., None]) * (own * (1 + 0.14 * noise((H, W), 40, 90, rnd)))[..., None]
    # ( a pale ceiling with its lamps shows in some panes )
    lit = (rnd.random((floors, bays)) < 0.14)[row, col] & (fy < 0.16)
    c[lit] = rgb(0xc9d6cc)
    panel = fy > 0.56
    c[panel] = (rgb(0x5b534a if brown else 0x6d7d77) * (0.97 + 0.06 * noise((H, W), 60, 60, rnd))[..., None])[panel]
    if brown:
        c[~panel] = rgb(0x4a413a) * (0.85 + 0.3 * ((y[~panel] // 5) % 2))[..., None]
    c[(np.abs(fy - 0.56) < 0.016) | (fy < 0.018)] = rgb(0xaab6b3)
    c[(fx < 0.055) | (fx > 0.945)] = rgb(0xb9c4c2)
    return picture(name, np.clip(c, 0, 1), 0.2)


def build(name):
    wall, brown = Skin(panes("gnt_wall"), 1.0), Skin(panes("gnt_louvre", 4, 1, 8, brown=True), 1.0)
    lobby = Skin(curtain("gnt_lobby", 0x748a8a, 0x3f5051, 0x8f9a99, 1, 6, bar_=0.035, blinds=0.0, lamps=0.45, seed=5), 1.0)
    dark, silver = Even(plain("gnt_pier", 0x4a4240, 0.5), 4.0), Even(plain("gnt_bar", 0xb9c4c2, 0.4), 4.0)
    pale, top = Skin(plain("gnt_cast", 0xaaa79f, 0.8), 4.0), Even(gravel("gnt_roof"), 8.0)

    def side(a, b, y0, y1, bars=True):
        F = edge(a, b)
        n = round(F.long / 1.47)
        rows = round((y1 - y0) / FLOOR)
        for f0, f1, skin in ((0, LOUVRE, wall), (LOUVRE, LOUVRE + 1, brown), (LOUVRE + 1, rows, wall)):
            ya, yb = y0 + f0 * FLOOR, (y1 if f1 == rows else y0 + f1 * FLOOR)
            tall = FLOOR if skin is brown else 8 * FLOOR
            wrap(skin, [a, b], [a, b], ya, yb, 8 * F.long / n, tall, False, 0, 0)
        if bars:
            for i in range(0, n + 1, 1):
                s = F.long * (i / n - 0.5)
                silver.poly(F(s + 0.05, y0, 0.14), F(s - 0.05, y0, 0.14), F(s - 0.05, y1, 0.14), F(s + 0.05, y1, 0.14))
                silver.poly(F(s - 0.05, y0, 0.14), F(s - 0.05, y0, 0), F(s - 0.05, y1, 0), F(s - 0.05, y1, 0.14))
                silver.poly(F(s + 0.05, y0, 0), F(s + 0.05, y0, 0.14), F(s + 0.05, y1, 0.14), F(s + 0.05, y1, 0))

    ring = right(rect(X0, X1, Z0, Z1))
    for a, b in zip(ring, ring[1:] + ring[:1]):
        if abs(a[0] - b[0]) < 0.1:
            side(a, b, FOOT, ROOF)
        else:
            z, way = a[1], 1 if b[0] > a[0] else -1
            e = 1 if z > 0 else -1
            stops = sorted((X0, C0, C1, X1), reverse=way < 0)
            for i, (p, q) in enumerate(zip(stops, stops[1:])):
                side((p, z), (q, z), FOOT, HIGH if i == 1 else ROOF)
            for x in (C0, C1):
                beam(dark, (x, -3, z + e * 0.45), (x, HIGH + 1.2, z + e * 0.45), 1.3, 1.5)
    # The taller bay runs from end to end over the roof.
    for x, e in ((C0, -1), (C1, 1)):
        line = [(x, Z0), (x, Z1)] if e < 0 else [(x, Z1), (x, Z0)]
        line = line[::-1]
        wrap(dark, line, line, ROOF, HIGH, 4, 4, False)
        wrap(dark, line[::-1], line[::-1], ROOF, HIGH, 4, 4, False)
    lid(top, rect(C0, C1, Z0, Z1), HIGH)
    for z in (Z0, Z1):
        beam(silver, (C0, HIGH, z), (C1, HIGH, z), 0.3, 0.5)
    for r in (rect(X0, C0, Z0, Z1), rect(C1, X1, Z0, Z1)):
        parapet(silver, top, r, ROOF, 0.35, 0.25)
    beam(silver, (0, HIGH, 12), (0, HIGH + 11, 12), 0.18)
    # Its foot: glass set in behind stone columns, on a low terrace.
    small = right(rect(X0 + 2.4, X1 - 2.4, Z0 + 2.4, Z1 - 2.4))
    wrap(lobby, small, small, -3, FOOT, 9, 9.5)
    lid(pale, ring, FOOT, False)
    for i in range(7):
        z = Z0 + 0.7 + (Z1 - Z0 - 1.4) * i / 6
        for x in (X0 + 0.7, X1 - 0.7):
            beam(pale, (x, -3, z), (x, FOOT, z), 0.9)
    slab(pale, right(rect(X0 - 0.12, X1 + 0.12, Z0 - 0.12, Z1 + 0.12)), FOOT - 0.55, FOOT, True, True)
    o = join([s.solid("gnt" + str(i)) for i, s in enumerate((wall, brown, lobby, dark, silver, pale, top))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 50, 0), 165, ((195, -8), (150, 6), (20, 6), (225, 30)), 900)
        look(sys.argv[3] + "-low", (0, 12, -10), 60, ((195, 4),), 900)
