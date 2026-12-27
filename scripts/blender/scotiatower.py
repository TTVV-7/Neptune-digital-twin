"""The Scotia Tower ( 1977 ) over Vancouver Centre for City Drive: a square tower turned on its corner, its four broad sides bronze glass in thin level
bands, its cut corners tall white slabs with a ladder of windows up each, standing over the roof.
  python scotiatower.py OUT id [preview]    ( x 44.5 degrees from north )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only. The sign is left off."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, curtain, edge, gravel, lid, np, out, parapet, picture, plain, rect, rgb, right, slab, wrap  # noqa: E402,F401
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise  # noqa: E402

R, C, FOOT, N, ROOF, HIGH = 21.4, 5.4, 14.0, 34, 134.5, 141.5
FLOOR = (ROOF - FOOT) / N


def bands(name, high, low, band, line, deep, seed, floors=8, bays=8, px=80, wide=48, thin=0x2b2624, margin=0.0):
    H, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    own = rnd.uniform(0.75, 1.3, (floors, bays))[row, col]
    c = (rgb(high) + (rgb(low) - rgb(high)) * np.clip(fy, 0, 1)[..., None]) * (own * (1 + 0.14 * noise((H, W), 40, 90, rnd)))[..., None]
    lit = (rnd.random((floors, bays)) < 0.1)[row, col] & (fy > deep) & (fy < deep + 0.12) & (np.abs(fx - 0.5) < 0.25)
    c[lit] = rgb(0xc9a878)
    c[(fx < 0.03) | (fx > 0.97)] = rgb(thin)
    on = fy < deep
    c[on] = (rgb(band) * (0.96 + 0.08 * noise((H, W), 80, 40, rnd))[..., None])[on]
    c[(np.abs(fy - deep) < 0.02) | (fy < 0.025)] = rgb(line)
    if margin:
        t = x / W
        c[(t < margin) | (t > 1 - margin)] = rgb(band)
    return picture(name, np.clip(c, 0, 1), 0.3)


def build(name):
    broad = Skin(bands("sct_broad", 0x5a4a44, 0x403532, 0x5d524d, 0x9b918a, 0.42, 7), 1.0)
    ladder = Skin(bands("sct_ladder", 0x57555a, 0x36343a, 0xe2dfda, 0xb9b5af, 0.46, 8, 8, 6, 80, 56, margin=0.15), 1.0)
    white, vent = Skin(plain("sct_white", 0xe2dfda, 0.7), 8.0), Skin(curtain("sct_vent", 0x4b4441, 0x3a3432, 0x625853, 1, 12, bar_=0.09, blinds=0, vary=0.08, seed=9), 1.0)
    foot, top = Skin(curtain("sct_foot", 0x5a5350, 0x35302e, 0x8f8780, 2, 6, bar_=0.05, blinds=0, lamps=0.3, seed=10), 1.0), Even(gravel("sct_roof"), 8.0)
    r = right([(-C, -R), (C, -R), (R, -C), (R, C), (C, R), (-C, R), (-R, C), (-R, -C)])
    for a, b in zip(r, r[1:] + r[:1]):
        short = abs(a[0] - b[0]) + abs(a[1] - b[1]) < 2 * C + 0.1
        if short:
            F = edge(a, b)
            # ( the white slab stands a little proud, returns at both ends, and rises over the roof )
            h, d = F.long / 2, 0.7
            p, q = F(-h, 0, d), F(h, 0, d)
            p, q = (p[0], p[2]), (q[0], q[2])
            ends = [(F(-h, 0, 0)[0], F(-h, 0, 0)[2]), p, q, (F(h, 0, 0)[0], F(h, 0, 0)[2])]
            line = ends if (ends[0][0] - a[0]) ** 2 + (ends[0][1] - a[1]) ** 2 < 0.01 else ends[::-1]
            wrap(white, line[:2], line[:2], -3, ROOF - 1, 8, 8, False)
            wrap(white, line[2:], line[2:], -3, ROOF - 1, 8, 8, False)
            wrap(ladder, line[1:3], line[1:3], FOOT, ROOF - 1.6, F.long, 8 * FLOOR, False)
            wrap(white, line[1:3], line[1:3], ROOF - 1.6, ROOF - 1, 8, 8, False)
            wrap(foot, line[1:3], line[1:3], -3, FOOT, 9, 8.5, False)
            back = [(F(-h, 0, -2.2)[0], F(-h, 0, -2.2)[2]), (F(h, 0, -2.2)[0], F(h, 0, -2.2)[2])]
            back = back if line is ends else back[::-1]
            box = [line[1], line[2], back[1], back[0]]
            wrap(white, box, box, ROOF - 1, HIGH, 8, 8)
            lid(white, box, HIGH)
        else:
            wrap(broad, [a, b], [a, b], FOOT, ROOF - 0.01, 8 * 1.6, 8 * FLOOR, False)
            wrap(vent, [a, b], [a, b], ROOF - 0.01, ROOF + 4.0, 11.3, 4.01, False)
            wrap(foot, [a, b], [a, b], -3, FOOT, 9, 8.5, False)
    parapet(vent, top, out(r, -0.3), ROOF + 3.4, 0.6, 0.4)
    house = right(rect(-7, 7, -9, 9))
    wrap(vent, house, house, ROOF + 3.4, 143.0, 11, 6)
    lid(top, house, 143.0)
    o = join([s.solid("sct" + str(i)) for i, s in enumerate((broad, ladder, white, vent, foot, top))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 70, 0), 210, ((205, -8), (25, 6), (315, 30)), 900)
        look(sys.argv[3] + "-low", (0, 128, 0), 60, ((205, -8),), 900)
