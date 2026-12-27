"""1177 West Hastings Street ( 1969 ) for City Drive: a dark tower of cast concrete, every window at the bottom of a deep slanting hole, a solid band
with short slits round its top, on a heavy low hall.
  python hastings1177.py OUT id [preview]    ( x 23.7 degrees from north )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, beam, curtain, edge, gravel, lid, noise, np, out, parapet, picture, plain, rect, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

BOX = (-14.8, 14.8, -19.3, 19.3)
FOOT, FLOOR, N, ROOF = 13.0, 3.75, 22, 100.0


def build(name):
    rnd = np.random.default_rng(77)
    t = 1 + 0.09 * noise((256, 256), 50, 30, rnd) + 0.05 * noise((256, 256), 3, 3, rnd)
    cast = Skin(picture("w77_cast", np.clip(rgb(0x74716f) * t[..., None], 0, 1), 0.9), 9.0)
    face, sill, jamb, under = (Even(plain("w77_" + n, c, 0.9), 4.0) for n, c in (("face", 0x72706e), ("sill", 0x8b8885), ("jamb", 0x5d5a59), ("under", 0x444241)))
    glass = Skin(curtain("w77_glass", 0x5c6a76, 0x2a323a, 0x2e2d2d, 4, 4, bar_=0.03, blinds=0.12, blind=0x9b9a95, vary=0.3, seed=7, gleam=0.4), 1.0)
    doors = Skin(curtain("w77_doors", 0x56626a, 0x2a3136, 0x3a3838, 1, 4, bar_=0.05, blinds=0.0, lamps=0.35, seed=8), 1.0)
    top = Even(gravel("w77_roof"), 8.0)
    ring = right(rect(*BOX))
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        h, n = F.long / 2, round(F.long / 2.4)
        step = F.long / n
        w, g = 0.27, -0.95
        for k in range(N):
            lo = FOOT + k * FLOOR
            y1, y2 = lo + 0.55, lo + FLOOR - 0.18
            face.poly(F(h, lo - 0.18, 0), F(-h, lo - 0.18, 0), F(-h, y1, 0), F(h, y1, 0))
            for i in range(n):
                s0, s1 = -h + step * i + w, -h + step * (i + 1) - w
                # ( the hole narrows inward: its sill slopes up, one cheek is steep and one slants )
                i0, i1, j1, j2 = s0 + 0.12, s1 - 0.55, y1 + 0.75, y2 - 0.12
                sill.poly(F(s1, y1, 0), F(s0, y1, 0), F(i0, j1, g), F(i1, j1, g))
                under.poly(F(s0, y2, 0), F(s1, y2, 0), F(i1, j2, g), F(i0, j2, g))
                jamb.poly(F(s0, y1, 0), F(s0, y2, 0), F(i0, j2, g), F(i0, j1, g))
                face.poly(F(s1, y2, 0), F(s1, y1, 0), F(i1, j1, g), F(i1, j2, g))
                q, u, v = len(glass.pts), int(rnd.integers(4)) / 4, int(rnd.integers(4)) / 4
                glass.pts += [F(i0, j1, g), F(i1, j1, g), F(i1, j2, g), F(i0, j2, g)]
                glass.at += [(u, v), (u + 0.25, v), (u + 0.25, v + 0.25), (u, v + 0.25)]
                glass.faces.append((q, q + 1, q + 2, q + 3))
        for i in range(n + 1):
            s = -h + step * i
            l, r = max(-h, s - w), min(h, s + w)
            for k in range(N):
                y1, y2 = FOOT + k * FLOOR + 0.55, FOOT + (k + 1) * FLOOR - 0.18
                face.poly(F(r, y1, 0), F(l, y1, 0), F(l, y2, 0), F(r, y2, 0))
        # The band at the top, with its slits.
        y = FOOT + N * FLOOR - 0.18
        cast.poly(F(h, y, 0), F(-h, y, 0), F(-h, ROOF, 0), F(h, ROOF, 0))
        for i in range(n):
            s = -h + step * (i + 0.5)
            under.poly(F(s + 0.22, y + 1.4, 0.03), F(s - 0.22, y + 1.4, 0.03), F(s - 0.22, y + 3.2, 0.03), F(s + 0.22, y + 3.2, 0.03))
    parapet(cast, top, ring, ROOF, 0.5, 0.5)
    pent = right(rect(-9.3, 9.2, -7.2, 7.6))
    wrap(cast, pent, pent, ROOF, 107.0, 9, 9)
    parapet(cast, top, pent, 107.0, 0.4)
    # Three tall storeys at its foot, and the hall beside it: piers, long windows between them, thick bands over.
    for box, high in ((BOX, FOOT - 0.18), ((-14.8, 11.8, 19.3, 41.0), 18.0)):
        r = right(rect(*box))
        inner = out(r, -1.1)
        wrap(doors, inner, inner, -3, high, 9, 5.4)
        for a, b in zip(r, r[1:] + r[:1]):
            F = edge(a, b)
            m = round(F.long / 7.2)
            for i in range(m):                        # ( the next wall puts up the far corner's )
                s = -F.long / 2 + 0.66 + (F.long - 1.32) * i / m
                p, q = F(s, -3, -0.66), F(s, high - 0.1, -0.66)
                beam(cast, p, q, 1.2)
        for y in ((4.6, 5.9), (high - 2.0, high)):
            slab(cast, r, y[0], y[1], True, y[1] == high)
        if high > 15:
            slab(cast, r, 10.4, 11.6, True, True)
            parapet(cast, top, r, high, 0.7)
    o = join([s.solid("w77" + str(i)) for i, s in enumerate((cast, face, sill, jamb, under, glass, doors, top))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 50, 6), 170, ((225, -8), (30, 6), (315, 30)), 900)
        look(sys.argv[3] + "-low", (0, 16, -6), 60, ((225, 4), (225, 60)), 900)
