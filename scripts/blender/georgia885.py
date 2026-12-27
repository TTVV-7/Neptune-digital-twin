"""885 West Georgia Street ( 1987, the old HSBC Building ) for City Drive: a tower of pink stone and blue glass with a many-sided prow under a round glass
arch, and before it a stepped stone hall whose middle window is an arch too.
  python georgia885.py OUT id [preview]    ( x 44.5 degrees from north: Georgia Street x minus )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only. The sign is left off."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, bar, beam, curtain, edge, gravel, lid, noise, np, out, parapet, picture, plain, rect, rgb, right, slab, wrap  # noqa: E402,F401
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

FOOT, FLOOR = 18.4, 3.8
MAIN, SIDE = 98.2, 91.0
MID = -0.6                            # ( the arches' middle, z )
PINK = 0xb6958a


def storeys(name, seed=5, floors=8, bays=8, px=96, wide=56, deep=0.44):
    H, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    own = rnd.uniform(0.75, 1.3, (floors, bays))[row, col]
    c = (rgb(0x5c7f9e) + (rgb(0x33485c) - rgb(0x5c7f9e)) * np.clip((fy - deep) / (1 - deep), 0, 1)[..., None]) * (own * (1 + 0.12 * noise((H, W), 40, 90, rnd)))[..., None]
    c[(fx < 0.035) | (fx > 0.965) | (np.abs(fy - deep - 0.17) < 0.012)] = rgb(0x6f9aa6)
    on = fy < deep
    c[on] = (rgb(PINK) * (0.95 + 0.07 * noise((H, W), 60, 40, rnd) + 0.05 * noise((H, W), 3, 3, rnd))[..., None])[on]
    c[on & ((fx < 0.012) | (np.abs(fy - deep / 2) < 0.008))] = rgb(0x94705f)
    c[np.abs(fy - deep) < 0.014] = rgb(0x5d4a45)
    return picture(name, np.clip(c, 0, 1), 0.3)


def build(name):
    rnd = np.random.default_rng(8)
    c = rgb(PINK) * (0.98 + 0.08 * noise((256, 256), 40, 40, rnd) + 0.05 * noise((256, 256), 3, 3, rnd))[..., None]
    c[::64] = c[1::64] = rgb(0x94705f)
    c[:, ::128] = rgb(0x94705f)
    pink = Skin(picture("g85_pink", np.clip(c, 0, 1), 0.6), 6.0)
    wall = Skin(storeys("g85_wall"), 1.0)
    glass = Skin(curtain("g85_glass", 0x6f97b0, 0x3d5a70, 0x7fb0bd, 4, 4, bar_=0.05, blinds=0.0, vary=0.3, seed=9, gleam=0.5), 1.0)
    dark = Skin(curtain("g85_dark", 0x4d5a63, 0x2c343a, 0x5f7d86, 1, 6, bar_=0.045, blinds=0, lamps=0.4, seed=10), 1.0)
    blue, top = Even(plain("g85_bar", 0x7fb0bd, 0.4), 4.0), Even(gravel("g85_roof"), 8.0)
    under = Even(plain("g85_under", 0x7d6057, 0.8), 4.0)

    def tower(ring, y0, y1):
        r = right(ring)
        n = round((y1 - y0 - 1.7) / FLOOR)
        tall = (y1 - 1.7 - y0) / n
        wrap(wall, r, r, y0, y1 - 1.7, 8 * 1.5, 8 * tall)
        wrap(pink, r, r, y1 - 1.7, y1, 6, 6)
        parapet(pink, top, r, y1, 0.5, 0.5)
        for a, b in zip(r, r[1:] + r[:1]):                    # ( a stone pier either end of every facet )
            F = edge(a, b)
            for s in (-F.long / 2 + 0.42, F.long / 2 - 0.42):
                pink.poly(F(s + 0.42, y0, 0.05), F(s - 0.42, y0, 0.05), F(s - 0.42, y1 - 0.05, 0.05), F(s + 0.42, y1 - 0.05, 0.05))
    main = [(-31, MID - 5.6), (-31, MID + 5.6), (-24.5, 11.6), (22, 11.6), (28.5, 5), (28.5, -6), (22.5, -12.8), (-24.5, -12.8)]
    tower(main, 11, MAIN)
    tower([(-23.6, 11.6), (-16.5, 16.6), (16, 16.6), (21, 11.6)], 11, SIDE)
    tower([(-23.6, -12.8), (-17, -17.6), (15, -17.6), (21, -12.8)], 11, SIDE)

    def vault(x0, x1, z, r, y, skin, n=12, ends=(True, True)):
        """Half a barrel of glass along x, blue hoops over it, its ends glazed."""
        arc = [(z - r * math.cos(math.pi * i / n), y + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
        m = max(1, round((x1 - x0) / 3))
        for (za, ya), (zb, yb) in zip(arc, arc[1:]):
            skin.poly((x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb))
            skin.poly((x0, yb - 0.05, zb), (x1, yb - 0.05, zb), (x1, ya - 0.05, za), (x0, ya - 0.05, za))
            for i in range(m + 1):
                x = x0 + (x1 - x0) * i / m
                beam(blue, (x, ya + 0.05, za), (x, yb + 0.05, zb), 0.22)
        for on, x, turn in ((ends[0], x0, False), (ends[1], x1, True)):
            if on:
                ring = [(x, b, a) for a, b in arc]
                skin.poly(*(ring if turn else ring[::-1]))
                skin.poly(*[(a - 0.06 if turn else a + 0.06, b, c) for a, b, c in (ring[::-1] if turn else ring)])
                for a, b in arc[2:-1:2]:
                    beam(blue, (x + (0.08 if turn else -0.08), y, z), (x + (0.08 if turn else -0.08), b, a), 0.14)

    # The prow: a tall glazed bay under a round arch between two stone piers.
    arch = 4.2
    n = len(glass.pts)
    x = -31.09
    glass.pts += [(x, 92.4, MID - arch), (x, 92.4, MID + arch), (x, MAIN, MID + arch), (x, MAIN, MID - arch)]
    glass.at += [(0, 0), (1, 0), (1, 1), (0, 1)]
    glass.faces.append((n, n + 1, n + 2, n + 3))
    n = len(glass.pts)
    vault(-31.3, -14, MID, arch, MAIN, glass, ends=(True, False))
    for z in (MID - arch - 0.7, MID + arch + 0.7):
        beam(pink, (-30.6, 90, z), (-30.6, MAIN + 1.5, z), 1.35)
    for y in (92.4, 95.3, MAIN):
        beam(blue, (-31.2, y, MID - arch), (-31.2, y, MID + arch), 0.2)
    for i in range(1, 4):
        z = MID - arch + arch * i / 2
        beam(blue, (-31.2, 92.4, z), (-31.2, MAIN, z), 0.14)
    # The long glass roof over the plant.
    box = right(rect(-14, 20.5, MID - 7.3, MID + 7.3))
    wrap(pink, box, box, MAIN, 101.4, 6, 6)
    vault(-14, 20.5, MID, 7.0, 101.4, glass, 14)
    lid(top, box, 101.4)

    def windows(F, holes, y0, y1, depth=0.9, skin=glass):
        """A stone wall from y0 to y1 with tall openings ( from, to, low, high )."""
        h = F.long / 2
        stops = [-h]
        for a, b, lo, hi in holes:
            pink.poly(F(a, y0, 0), F(stops[-1], y0, 0), F(stops[-1], y1, 0), F(a, y1, 0))
            pink.poly(F(b, y0, 0), F(a, y0, 0), F(a, lo, 0), F(b, lo, 0))
            pink.poly(F(b, hi, 0), F(a, hi, 0), F(a, y1, 0), F(b, y1, 0))
            pink.poly(F(b, lo, 0), F(a, lo, 0), F(a, lo, -depth), F(b, lo, -depth))
            under.poly(F(b, hi, -depth), F(a, hi, -depth), F(a, hi, 0), F(b, hi, 0))
            under.poly(F(a, lo, 0), F(a, hi, 0), F(a, hi, -depth), F(a, lo, -depth))
            under.poly(F(b, lo, -depth), F(b, hi, -depth), F(b, hi, 0), F(b, lo, 0))
            k = len(skin.pts)
            skin.pts += [F(b, lo, -depth), F(a, lo, -depth), F(a, hi, -depth), F(b, hi, -depth)]
            skin.at += [(1, 0), (0, 0), (0, 1), (1, 1)]
            skin.faces.append((k, k + 1, k + 2, k + 3))
            for y in (lo + (hi - lo) / 3, lo + (hi - lo) * 2 / 3):
                bar(blue, F, a, b, y - 0.1, y + 0.1, -depth, -depth + 0.15, True)
            stops.append(b)
        pink.poly(F(h, y0, 0), F(stops[-1], y0, 0), F(stops[-1], y1, 0), F(h, y1, 0))

    def way(p, q, mid):
        F = edge(p, q)
        a, b = F(0, 0, 1), F(0, 0, 0)
        return F if (a[0] - b[0]) * (b[0] - mid[0]) + (a[2] - b[2]) * (b[2] - mid[1]) > 0 else edge(q, p)

    # The hall: an arcade on the street, five great windows over it.
    X0, X1, Z0, Z1 = -54.9, -12.0, -15.2, 21.4
    mid = ((X0 + X1) / 2, (Z0 + Z1) / 2)
    for p, q, k in (((X0, Z0), (X0, Z1), 5), ((X0, Z1), (X1, Z1), 5), ((X0, Z0), (X1, Z0), 5)):
        F = way(p, q, mid)
        step = F.long / k
        holes = [(-F.long / 2 + step * i + 1.0, -F.long / 2 + step * (i + 1) - 1.0) for i in range(k)]
        windows(F, [(a, b, 0.0, 5.0) for a, b in holes], -3, 8.0, 2.2, dark)
        windows(F, [(a, b, 9.0, 16.2) for a, b in holes], 8.0, FOOT)
        bar(pink, F, -F.long / 2 - 0.3, F.long / 2 + 0.3, 7.6, 8.3, 0, 0.35)
    parapet(pink, top, right(rect(X0, X1, Z0, Z1)), FOOT, 0.7, 0.6)
    # Its upper step: two great windows and the arch between them, corner stones on top.
    a0, a1 = MID - 12.2, MID + 12.2
    F = way((X0, a0), (X0, a1), mid)
    r, y0, y1, sp = 4.1, FOOT + 0.72, 32.0, 31.0
    holes = [(-10.6, -5.6, 20.2, 29.6), (5.6, 10.6, 20.2, 29.6)]
    for s0, s1, hs in ((-12.2, -r, holes[:1]), (r, 12.2, holes[1:])):
        A, B = F(s0, 0, 0), F(s1, 0, 0)
        G = edge((A[0], A[2]), (B[0], B[2]))
        if abs(G(0, 0, 1)[0] - F(0, 0, 1)[0]) > 0.1:
            G = edge((B[0], B[2]), (A[0], A[2]))
        m = (s0 + s1) / 2
        flip = 1 if abs(G(1, 0, 0)[2] - F(m + 1, 0, 0)[2]) < 0.01 else -1
        windows(G, [tuple(sorted((flip * (h[0] - m), flip * (h[1] - m)))) + h[2:] for h in hs], y0, y1, 0.9)
    k = len(glass.pts)
    glass.pts += [F(r, y0, -0.9), F(-r, y0, -0.9), F(-r, sp, -0.9), F(r, sp, -0.9)]
    glass.at += [(1, 0), (0, 0), (0, 1.5), (1, 1.5)]
    glass.faces.append((k, k + 1, k + 2, k + 3))
    arc = [(-r * math.cos(math.pi * i / 14), sp + r * math.sin(math.pi * i / 14)) for i in range(15)]
    k = len(glass.pts)
    glass.pts += [F(s, y, -0.9) for s, y in arc]
    glass.at += [((s + r) / (2 * r), (y - sp) / 8) for s, y in arc]
    glass.faces.append(tuple(range(k + 14, k - 1, -1)))
    for i in range(7, 0, -1):
        s = r * (i / 4 - 1)
        if i % 2 == 0:
            beam(blue, F(s, y0, -0.8), F(s, sp, -0.8), 0.13)
        beam(blue, F(0, sp, -0.8), F(-r * math.cos(math.pi * i / 8), sp + r * math.sin(math.pi * i / 8), -0.8), 0.13)
    for y in (22.4, 25.2, 28.1, sp):
        beam(blue, F(-r, y, -0.8), F(r, y, -0.8), 0.18)
    for (s0, u0), (s1, u1) in zip(arc, arc[1:]):               # ( the arch's glass hood runs back over the hall )
        beam(blue, F(s0 * 1.03, sp + (u0 - sp) * 1.03, 0), F(s1 * 1.03, sp + (u1 - sp) * 1.03, 0), 0.4)
    for s in (-r - 0.75, r + 0.75):
        beam(pink, F(s, y0, 0.1), F(s, y1 + 0.9, 0.1), 1.5)
    step2 = rect(X0, -49.0, a0, a1)
    for p, q in (((X0, a0), (-49.0, a0)), ((X0, a1), (-49.0, a1)), ((-49.0, a0), (-49.0, a1))):
        G = way(p, q, (-52, MID))
        pink.poly(G(G.long / 2, y0, 0), G(-G.long / 2, y0, 0), G(-G.long / 2, y1, 0), G(G.long / 2, y1, 0))
    lid(top, right(step2), y1 - 0.01)
    for z in (a0 + 0.9, MID - r - 0.75, MID + r + 0.75, a1 - 0.9):
        c0 = (X0 + 0.8, y1 + (0.9 if abs(z - MID) < 6 else 0), z)
        q = [(c0[0] + dx, c0[1], c0[2] + dz) for dx, dz in ((-0.8, -0.8), (-0.8, 0.8), (0.8, 0.8), (0.8, -0.8))]
        for i in range(4):
            pink.poly(q[i], q[(i + 1) % 4], (c0[0], c0[1] + 1.1, c0[2]))
    # The glass vault over the banking hall, back to the tower.
    hall = right(rect(-49.0, -30.5, MID - 9.6, MID + 9.6))
    wrap(glass, hall, hall, FOOT, 27.0, 9, 9)
    vault(-49.0, -30.5, MID, 9.4, 27.0, glass, 14, (True, False))
    vault(-54.6, -49.0, MID, r, sp, glass, 14, (False, True))
    lid(top, hall, 26.95)
    # The low back towards the lane.
    back = right(rect(20, 55.8, -15.0, 8.4))
    wrap(pink, back, back, -3, 12.4, 6, 6)
    parapet(pink, top, back, 12.4, 0.8, 0.4)
    base = right([(-20, 16.6), (16, 16.6), (24, 9), (24, -14.8), (15, -17.6), (-17, -17.6)])
    wrap(dark, base, base, -3, 11, 9, 14)
    o = join([s.solid("g85" + str(i)) for i, s in enumerate((pink, wall, glass, dark, blue, top, under))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-6, 52, 0), 180, ((285, -4), (90, 8), (225, 30)), 900)
        look(sys.argv[3] + "-low", (-40, 18, 0), 62, ((278, 3), (235, 40)), 900)
        look(sys.argv[3] + "-top", (-10, 92, 0), 62, ((290, 14),), 900)
