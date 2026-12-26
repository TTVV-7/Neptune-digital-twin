"""Telus Garden's offices ( 2015, Henriquez Partners ) on West Georgia Street for City Drive: a tower of aqua glass on leaning legs, white-framed boxes of glass
hung out of it, a wing of three floors on great steel trusses with a garden on top, a glass canopy that swoops down over the pavement, and a
raft of solar panels over the roof.
  python telusgarden.py OUT id [preview]    ( x 44.4 degrees from north: Georgia Street x plus, Seymour Street z minus )
Its plan and heights are off the public lidar; its look is from photos looked at only. Its sign is left off."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Skin, bar, beam, clump, curtain, edge, gravel, leaves, lid, np, out, parapet, plain, rect, right, slab, wrap  # noqa: E402,F401
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

FOOT, ROOF, FLOOR = 11.4, 85.4, 3.7


def build(name):
    rnd = np.random.default_rng(15)
    aqua = Skin(curtain("tel_aqua", 0x9dbfc4, 0x6590a0, 0xc3d3d4, 4, 6, bar_=0.045, blinds=0.05, vary=0.08, band=0x86aab2, deep=0.16, seed=41, gleam=0.5), 1.0)
    deep = Skin(curtain("tel_deep", 0x4a6a72, 0x1f3036, 0x63797e, 4, 6, bar_=0.035, blinds=0.12, blind=0xa9c0c0, vary=0.2, band=0x7fa0a4, deep=0.13, seed=42, gleam=0.35), 1.0)
    grid = Skin(curtain("tel_grid", 0x5f7f86, 0x2a3d43, 0xdbe3e2, 4, 6, bar_=0.10, blinds=0.12, lamps=0.05, band=0xd5dfde, deep=0.24, seed=43), 1.0)
    white, steel, under = Skin(plain("tel_white", 0xdfe4e3, 0.5), 4.0), Skin(plain("tel_steel", 0x868c92, 0.5), 4.0), Skin(plain("tel_under", 0x59626a, 0.8), 4.0)
    top, timber = Skin(gravel("tel_roof"), 8.0), Skin(plain("tel_timber", 0xb98d5e, 0.7, 0.1), 2.0)
    clear = Skin(curtain("tel_clear", 0xa9cdd0, 0x86b3ba, 0xd5e0e0, 4, 4, bar_=0.05, blinds=0, vary=0.1, seed=44), 1.0)
    shop = Skin(curtain("tel_shop", 0x5b7278, 0x20292d, 0x3c4448, 1, 5, bar_=0.04, blinds=0.05, lamps=0.35, seed=45), 1.0)
    panel = Skin(curtain("tel_solar", 0x2a3646, 0x1a222e, 0x8f9aa3, 2, 4, bar_=0.03, blinds=0, vary=0.1, thin=0.98, seed=46), 1.0)
    leaf, light, bark = Skin(leaves("tel_leaf", 0x5c7a35), 2.0), Skin(leaves("tel_light", 0x86a24a, 8), 2.0), Skin(plain("tel_bark", 0x5b4a3b, 0.95), 1.0)

    def face(skin, F, s0, s1, y0, y1, d=0.0, bay=9.0):
        k = len(skin.pts)
        skin.pts += [F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d)]
        u, v = (s1 - s0) / bay, (y1 - y0) / (4 * FLOOR)
        skin.at += [(0, 0), (u, 0), (u, v), (0, v)]
        skin.faces.append((k + 3, k + 2, k + 1, k))

    def hung(x0, x1, z0, z1, y0, y1, open_, frame=0.55, back=0.9):
        """A box of glass in a white frame: floor, lid and piers standing out, the glass set back in them. `open_` its open sides."""
        ring = rect(x0, x1, z0, z1)
        slab(white, ring, y0, y0 + frame)
        slab(white, ring, y1 - frame, y1)
        for i, side in enumerate("nesw"):
            if side not in open_:
                continue
            F = edge(ring[i], ring[(i + 1) % 4])
            h = F.long / 2
            face(clear if y0 > 60 else deep, F, -h, h, y0 + frame, y1 - frame, -back)
            for e, s in (("wnes"[i], -h), ("eswn"[i], h)):
                # ( No pier where the opening runs on round the corner. )
                if e not in open_:
                    bar(white, F, min(s, s - math.copysign(frame, s)), max(s, s - math.copysign(frame, s)), y0, y1, -back, 0.0, False)
            n = max(1, round(F.long / 3.4))
            for j in range(1, n):
                s = -h + F.long * j / n
                bar(steel, F, s - 0.06, s + 0.06, y0 + frame, y1 - frame, -back, -back + 0.15, False)

    # The tower. Its Georgia side is dark, its Seymour side pale over a white grid.
    x0, x1, z0, z1 = -34.6, 24.6, -15.2, 17.8
    ring = rect(x0, x1, z0, z1)
    N, E, S, W = (edge(ring[i], ring[(i + 1) % 4]) for i in range(4))
    h = N.long / 2
    seam = 7.0 - (x0 + x1) / 2
    face(aqua, N, -h, seam, FOOT, ROOF)
    face(grid, N, seam, h, FOOT, 62.0)
    face(aqua, N, seam, h, 62.0, ROOF)
    bar(steel, N, seam - 0.15, seam + 0.15, FOOT, ROOF, 0, 0.3, False)
    for F, skin in ((E, deep), (S, aqua), (W, deep)):
        face(skin, F, -F.long / 2, F.long / 2, FOOT, ROOF)
    lid(under, ring, FOOT, False)
    slab(white, out(ring, 0.12), FOOT - 0.1, FOOT + 0.5, False, False)
    parapet(white, top, ring, ROOF, 1.1, 0.35)
    # The boxes hung on it: the great one round the corner over Georgia and Seymour, others on the lane and on Richards Street.
    hung(5.0, 27.6, -18.6, -3.4, 62.0, 74.2, "ne", 0.8, 1.6)
    hung(-9.0, 7.6, 15.4, 25.0, 12.2, 30.0, "esw")
    hung(-7.0, 14.0, 15.4, 21.0, 36.0, 51.0, "s")
    hung(-31.0, -10.0, 15.4, 21.2, 50.0, 63.0, "sw")
    hung(-39.4, -32.0, -13.0, 2.0, 46.0, 61.0, "w")
    # The rooms on the roof, planting along its edges, and the raft of solar panels on a steel frame.
    room = rect(-24, 8, -6, 11.5)
    wrap(aqua, room, room, ROOF, ROOF + 4.6, 9.0, 4 * FLOOR)
    parapet(steel, top, room, ROOF + 4.6, 0.5)
    for a in range(4):
        for b in range(3):
            beam(steel, (9.4 + a * 5.3, ROOF, -13.2 + b * 14), (9.4 + a * 5.3, ROOF + 5.6 + a * 0.9, -13.2 + b * 14), 0.22)
    for b in range(5):
        z = -15.6 + b * 8.3
        beam(steel, (8.4, ROOF + 5.4, z), (28.4, ROOF + 8.8, z), 0.24)
    for i in range(7):
        x = 8.8 + i * 2.95
        y = ROOF + 5.7 + (x - 8.4) * 0.17
        for j in range(8):
            z = -16.4 + j * 4.35
            p = [(x, y, z), (x + 2.2, y + 1.3, z), (x + 2.2, y + 1.3, z + 4.1), (x, y, z + 4.1)]
            for q, flip in ((p, False), ([(a, b - 0.06, c) for a, b, c in p], True)):
                k, sk = len(panel.pts), panel if not flip else steel
                k = len(sk.pts)
                sk.pts += q
                sk.at += [(0, 0.5), (0, 0), (1, 0), (1, 0.5)]
                sk.faces.append((k, k + 1, k + 2, k + 3) if flip else (k + 3, k + 2, k + 1, k))
    for x, z in [(-32 + 4.2 * i, -13.6) for i in range(9)] + [(-32.6, -8 + 4.5 * i) for i in range(5)]:
        clump(leaf if rnd.random() < 0.6 else light, rnd, x, ROOF + 1.4, z, rnd.uniform(0.9, 1.6), 0.9, 6, 3)
    # Its legs, leaning in pairs, and the lobby set back under it.
    for x in (22.5, 9.0, -6.0, -20.0, -32.0):
        for z, t in ((-13.0, 2.6), (15.6, -2.6)):
            beam(steel, (x, -1, z + t), (x - 1.6, FOOT, z), 0.7)
            beam(steel, (x, -1, z + t), (x + 1.4, FOOT, z), 0.7)
    lobby = rect(-31, 18.5, -9.5, 12.5)
    wrap(shop, lobby, lobby, -2, FOOT, 9.0, FOOT + 2)

    # The wing on its trusses, over a dark storey of shops, a garden on its roof.
    wing = rect(-8.6, 7.8, -69.6, -15.0)
    low = rect(-7.4, 4.6, -68.2, -13.0)
    wrap(shop, low, low, -2, 6.0, 9.0, 6.0)
    wrap(deep, low, low, 6.0, 12.4, 9.0, 4 * FLOOR)
    slab(steel, wing, 12.0, 13.2)
    slab(steel, wing, 29.2, 30.4)
    for i, b in ((1, 4), (3, 4), (0, 2)):
        F = edge(wing[i], wing[(i + 1) % 4])
        h = F.long / 2
        face(deep, F, -h, h, 13.2, 29.2, -1.0)
        for y in (18.4, 23.8):
            bar(white, F, -h, h, y, y + 0.35, -1.0, -0.7)
        n = b if b == 2 else 7
        for j in range(n + 1):
            s = min(max(-h + F.long * j / n, -h + 0.4), h - 0.4)
            bar(steel, F, s - 0.4, s + 0.4, 13.0, 29.4, -0.9, 0.0, False)
        for j in range(n):
            a, c = -h + F.long * j / n, -h + F.long * (j + 1) / n
            a, c = (c, a) if i == 3 else (a, c)
            beam(steel, F(a, 13.4, -0.35), F(c, 29.0, -0.35), 0.75, 0.6)
    lid(top, wing, 30.45)
    for a, b in zip(wing, wing[1:] + wing[:1]):
        F = edge(a, b)
        bar(clear, F, -F.long / 2, F.long / 2, 30.4, 31.5, -0.12, 0)
        for j in range(int(F.long // 2.3)):
            s = -F.long / 2 + 1.4 + 2.3 * j
            clump(leaf if rnd.random() < 0.5 else light, rnd, *F(s, 31.1, -1.5), rnd.uniform(0.8, 1.35), 0.75, 6, 3)
    for i in range(11):
        x, z, t = rnd.uniform(-5.5, 4.5), -66.5 + i * 4.8 + rnd.uniform(-0.8, 0.8), rnd.uniform(3.8, 5.8)
        beam(bark, (x, 30, z), (x, 30 + t * 0.6, z), 0.22)
        for _ in range(3):
            clump(leaf if i % 3 else light, rnd, x + rnd.uniform(-0.9, 0.9), 30.4 + t * rnd.uniform(0.6, 0.95), z + rnd.uniform(-0.9, 0.9), t * 0.3, 0.85, 7, 4)

    # The canopy: a sheet of glass on timber ribs, high by the tower and low at Seymour Street, its outer edge sweeping down.
    def swoop(u, v):
        """u along it from the tower, v out over the pavement."""
        z = -12.0 - 57.0 * u
        rise = 12.6 - 7.4 * u ** 1.25
        return (7.8 + v * (13.5 - 5.0 * u), rise + 1.7 * math.sin(math.pi * (0.25 + 0.75 * v)) - 2.2 * v * v, z)
    U, L = 18, 6
    for i in range(U):
        for j in range(L):
            p = [swoop((i + a) / U, (j + b) / L) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))]
            k = len(clear.pts)
            clear.pts += p + [(x, y - 0.05, z) for x, y, z in p]
            clear.at += [(a / 4 * 2, b / 4) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))] * 2
            clear.faces += [(k, k + 1, k + 2, k + 3), (k + 7, k + 6, k + 5, k + 4)]
    for i in range(0, U + 1):
        line = [swoop(i / U, j / L) for j in range(L + 1)]
        for p, q in zip(line, line[1:]):
            beam(timber, (p[0], p[1] - 0.35, p[2]), (q[0], q[1] - 0.35, q[2]), 0.18, 0.5)
    for v in (0.0, 1.0):
        line = [swoop(i / 9, v) for i in range(10)]
        for p, q in zip(line, line[1:]):
            beam(white, (p[0], p[1] - 0.2, p[2]), (q[0], q[1] - 0.2, q[2]), 0.4, 0.55)
    for u in (0.08, 0.36, 0.66, 0.95):
        x, y, z = swoop(u, 0.8)
        beam(steel, (x - 1.2, -1, z), (x, y - 0.5, z), 0.35)
    skins = (aqua, deep, grid, white, steel, under, top, timber, clear, shop, panel, leaf, light, bark)
    o = join([s.solid("tel" + str(i)) for i, s in enumerate(skins)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 42, -15), 165, ((55, 14), (330, 12), (225, 14)), 900)
