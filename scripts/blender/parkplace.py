"""Park Place ( 1984 ) on Burrard Street for City Drive: a square tower of rosy stone and square windows, its west corner cut off and stepping out
three times on the way down, with a V-shaped slot starting under each step; a sloping glass garden round its foot.
  python parkplace.py OUT id [preview]    ( x 44.8 degrees from north )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, beam, curtain, gravel, lid, np, parapet, picture, plain, rect, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise  # noqa: E402

FLOOR, ROOF = 4.0, 140.0
CORNER, SLOT, RIB = (-22.2, 0.3), 6.0, 1.3
# From how high each step starts: where the cut corner ends there, and how many slots it has.
STEPS = ((122.0, ROOF, (-9.8, -12.2), 0), (106.0, 122.0, (-6.7, -15.2), 1), (90.0, 106.0, (-3.9, -18.0), 2), (-3.0, 90.0, (-0.9, -21.2), 3))


def punched(name, seed=1, floors=4, bays=4, tall=(0.24, 0.80), wide=0.29, px=128):
    """Square windows in stone: one in the middle of each bay, and half of one at each end, so that they go round corners."""
    H, W = floors * px, bays * 96
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, fy = y // px, (y % px) / px
    at = x / 96
    col, fx = np.round(at).astype(int) % bays, np.abs(at - np.round(at))
    c = rgb(0xb1a89d) * (1 + 0.05 * noise((H, W), 30, 30, rnd) + 0.05 * noise((H, W), 2, 2, rnd))[..., None]
    c[(np.abs(fx - 0.5) < 0.012) | (np.abs(fy - 0.02) < 0.011) | (np.abs(fy - 0.52) < 0.008)] *= 0.80
    own = rnd.uniform(0.82, 1.15, (floors, bays))[row, col]
    pane = (rgb(0x8f9dbd) + (rgb(0x5a637e) - rgb(0x8f9dbd)) * np.clip((fy - tall[0]) / (tall[1] - tall[0]), 0, 1)[..., None]) * own[..., None]
    pane *= (1 + 0.12 * noise((H, W), 50, 60, rnd))[..., None]
    hole = (fy > tall[0]) & (fy < tall[1]) & (fx < wide)
    c[hole] = pane[hole]
    c[hole & ((fy < tall[0] + 0.05) | (fx > wide - 0.022))] = rgb(0x4a423c)
    c[hole & (fx < 0.012)] *= 0.72
    return picture(name, np.clip(c, 0, 1), 0.42)


def along(s, d=0.0):
    """A spot s metres along the cut corner's line and d in from it."""
    k = math.sqrt(0.5)
    return (CORNER[0] + (s + d) * k, CORNER[1] + (d - s) * k)


def build(name):
    stone, tallw = Skin(punched("pp_wall"), 1.0), Skin(punched("pp_crown", 5, 1, 4, (0.10, 0.84)), 1.0)
    blank, under = Even(plain("pp_blank", 0xb1a89d, 0.75), 4.0), Even(plain("pp_under", 0x5d534b, 0.8), 4.0)
    glass = Skin(curtain("pp_garden", 0x93a9ac, 0x6d8489, 0xb4bfbe, 4, 6, bar_=0.045, blinds=0.0, band=0xb4bfbe, deep=0.05, seed=8), 1.0)
    doors = Skin(curtain("pp_doors", 0x6b757c, 0x3f484f, 0xa39382, 2, 6, bar_=0.09, blinds=0.0, lamps=0.35, seed=3), 1.0)
    top, metal = Even(gravel("pp_roof"), 8.0), Even(plain("pp_metal", 0x8f9698, 0.4), 4.0)

    def walls(skin, line, y0, y1, tall, closed):
        pairs = list(zip(line, line[1:] + line[:1])) if closed else list(zip(line, line[1:]))
        for a, b in pairs:
            long = math.dist(a, b)
            n = max(1, round(long / (2.85 if long > 6 else 2.15)))
            wrap(skin, [a, b], [a, b], y0, y1, 4 * long / n, tall, False, 0, 0)

    def plan(end, slots):
        line = [CORNER]
        for i in range(slots):
            s = i * (SLOT + RIB)
            line += ([along(s)] if i else []) + [along(s + SLOT / 2, SLOT / 2), along(s + SLOT)]
        return line + [end, (18.7, end[1]), (18.9, 20.4), (10.0, 29.2), (-22.2, 30.0)]

    for n, (y0, y1, end, slots) in enumerate(STEPS):
        # ( right() must not be asked to turn a plan that the slots are cut in: it's made the right way round. )
        ring = right(plan(end, slots))
        if n == 0:
            walls(stone, ring, y0, y1 - 10.0, 4 * FLOOR, True)
            walls(tallw, ring, y1 - 10.0, y1 - 0.8, 9.2, True)
            for a, b in zip(ring, ring[1:] + ring[:1]):
                wrap(blank, [a, b], [a, b], y1 - 0.8, y1, 4, 4, False)
            parapet(blank, top, ring, y1, 1.1, 0.6)
        else:
            low = 10.0 if n == 3 else y0
            walls(stone, ring, low, y1, 4 * FLOOR, True)
            if n == 3:
                walls(doors, ring, y0, 8.6, 11.6, True)
                for a, b in zip(ring, ring[1:] + ring[:1]):
                    wrap(blank, [a, b], [a, b], 8.6, 10.0, 4, 4, False)
            # The ledge where it steps out, and the dark three-cornered ceiling of the new slot.
            last = STEPS[n - 1][2]
            ledge = [last, (18.7, last[1]), (18.7, end[1]), end]
            lid(top, ledge, y1)
            for p, q in ((end, last), (end, (18.7, end[1]))):
                beam(blank, (p[0], y1 + 0.3, p[1]), (q[0], y1 + 0.3, q[1]), 0.4, 0.7)
            s = (slots - 1) * (SLOT + RIB)
            lid(under, [along(s), along(s + SLOT / 2, SLOT / 2), along(s + SLOT)], y1 - 0.01, False)

    # The crane that washes the windows.
    beam(metal, (-3, ROOF, 20), (-3, ROOF + 7.5, 20), 1.1)
    beam(metal, (-3, ROOF + 7.5, 20), (-9.5, ROOF + 11.0, 13.5), 0.7)
    for q in ((-13.0, 13.0), (-9.0, 9.0), (-12.5, 10.5)):
        beam(metal, (-9.5, ROOF + 11.0, 13.5), (q[0], ROOF + 10.6, q[1]), 0.3)
    slab(metal, rect(-12, 14, 2, 14), ROOF + 0.3, ROOF + 1.6, False)

    # The glass garden: low walls, a roof of glass climbing to the tower.
    low = [(-22.2, 0.1), (-22.2, -18.9), (-6.4, -35.0), (-6.4, -39.1), (12.7, -39.4), (22.1, -30.1), (22.1, -21.2)]
    high = [(-22.1, 0.2), along(11.0), along(27.0), (-0.4, -21.3), (9.0, -21.3), (15.0, -21.3), (18.6, -21.3)]
    up = [19.0, 19.0, 19.0, 19.5, 19.5, 11.0, 9.0]
    run = 0.0
    for i in range(6):
        a, b, c, d = low[i], low[i + 1], high[i + 1], high[i]
        long = math.dist(a, b)
        F = [(a[0], -3.0, a[1]), (b[0], -3.0, b[1]), (b[0], 5.5, b[1]), (a[0], 5.5, a[1])]
        for skin, pts, h0, h1 in ((doors, F, 0.0, 0.75), (glass, [(a[0], 5.5, a[1]), (b[0], 5.5, b[1]), (c[0], up[i + 1], c[1]), (d[0], up[i], d[1])], 0.0, 1.35)):
            k, w = len(skin.pts), long / 9.0
            skin.pts += pts
            skin.at += [(run, h0), (run + w, h0), (run + w, h1), (run, h1)]
            skin.faces.append((k + 3, k + 2, k + 1, k))
        beam(blank, (a[0], 5.5, a[1]), (b[0], 5.5, b[1]), 0.5, 0.6)
        beam(metal, (b[0], 5.6, b[1]), (c[0], up[i + 1] + 0.1, c[1]), 0.3)
        run += long / 9.0
    wrap(doors, [(22.1, -21.2), (18.7, -21.2)], [(22.1, -21.2), (18.7, -21.2)], -3, 5.5, 9, 11.4, False)
    # The low hall behind it.
    hall = right(rect(-6.0, 13.0, 29.6, 34.6))
    walls(stone, hall, 0.0, 12.0, 16.0, True)
    wrap(blank, hall, hall, -3.0, 0.0, 4, 4)
    parapet(blank, top, hall, 12.0, 0.7)

    o = join([s.solid("ppl" + str(i)) for i, s in enumerate((stone, tallw, blank, under, glass, doors, top, metal))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 72, -2), 230, ((235, -14), (225, 6), (45, 6), (225, 30)), 900)
        look(sys.argv[3] + "-low", (-8, 12, -14), 80, ((225, 8), (300, 6)), 900)
