"""The Wall Centre on Burrard Street for City Drive: One Wall Centre ( 2001, Busby and Associates ), a lens of blue glass that grows lighter at each of
two steel belts, its crown cut at a slant to a point with a mast; the two older towers of navy glass behind it, and the hall they share.
  python wallcentre.py OUT id [preview]    ( x 43.6 degrees from north: Burrard Street x plus )
Its plan and heights are off the public lidar and OpenStreetMap; its look is from photos looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Skin, bar, curtain, edge, gravel, lid, np, out, parapet, plain, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

LENS = right([(48.5, 16.3), (43.5, 15.6), (39.4, 14.2), (34.9, 11.6), (29.7, 6.8), (25.5, -0.5), (23.9, -5), (23.6, -10.5), (24.8, -15.6), (30.5, -14.9), (34.8, -12.9), (38.9, -10.1), (43, -6.4), (46.2, -1.9), (48, 2.3), (49.2, 10.2)])
HALL = right([(-28, -19.4), (-11, -17.9), (18.2, -18.8), (29.9, -23.5), (40.6, -19.1), (49.1, -11.2), (50.7, 13), (50.4, 17.1), (7.2, 18), (-29.7, 15.5), (-29.7, -8)])
WING = right([(-29.7, -8), (-29.7, 15.5), (-49.8, 15.3), (-43.5, 3.9)])
NORTH = right([(-86.2, -61.3), (-57, -61.1), (-53.8, -45.4), (-69, -29.8), (-75.4, -28.5), (-84.2, -28.8)])
SOUTH = right([(-84.2, 16.4), (-84.1, -12.8), (-71.1, -12.7), (-55.1, 4.1), (-55, 13.8), (-55.9, 16.2)])


def crown(x, z):
    return 151.5 - (z + 15.6) * 0.29


def rounded(ring, steps=3):
    """More corners along a bowed plan ( Chaikin's cut ), the two points of the lens kept."""
    n, got = len(ring), []
    for i in range(n):
        a, b, c = (np.array(ring[(i + j) % n], float) for j in (-1, 0, 1))
        t = (b - a) / np.linalg.norm(b - a) @ ((c - b) / np.linalg.norm(c - b))
        got += [tuple(b)] if t < 0.8 else [tuple(b + (a - b) * 0.25), tuple(b + (c - b) * 0.25)]
    return got


def build(name):
    tiers = []
    for i, (high, low, line) in enumerate(((0x4c6284, 0x25344f, 0x5a6f8c), (0x7092bd, 0x47699a, 0x86a2c2), (0xa2bbd0, 0x7698b6, 0xbccbd6))):
        tiers.append(Skin(curtain("wall_blue" + str(i), high, low, line, 4, 6, bar_=0.02, blinds=0, vary=0.07, thin=0.985, seed=20 + i, gleam=0.2), 1.0))
    navy = Skin(curtain("wall_navy", 0x47649a, 0x253a63, 0x33476a, 4, 6, bar_=0.035, blinds=0, vary=0.12, band=0x2c4270, deep=0.2, seed=31, gleam=0.5), 1.0)
    hall = Skin(curtain("wall_hall", 0x7d929c, 0x35444d, 0xb4bcbe, 2, 5, band=0xb9bfbf, deep=0.2, blinds=0.1, lamps=0.12, seed=32), 1.0)
    steel, top, pale = Skin(plain("wall_steel", 0xb3bcc4, 0.35), 5.0), Skin(gravel("wall_roof"), 8.0), Skin(plain("wall_pale", 0xc6c9c8, 0.7), 5.0)

    lens = rounded(LENS)
    FLOOR = 3.2
    for skin, y0, y1 in zip(tiers, (16, 58, 103), (58, 103, 138)):
        wrap(skin, lens, lens, y0, y1, 9.0, 4 * FLOOR)
    for y in (58, 103):
        slab(steel, out(lens, 0.22), y - 0.45, y + 0.45)
    # The crown: clear pale glass, cut at a slant, a steel rail along its cut, and the roof inside it.
    pale_glass = tiers[2]
    for ring, turn in ((lens, False), (out(lens, -0.4), True)):
        for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
            k = len(pale_glass.pts)
            pale_glass.pts += [(a[0], 138, a[1]), (b[0], 138, b[1]), (b[0], crown(*b), b[1]), (a[0], crown(*a), a[1])]
            pale_glass.at += [(i * 0.3, 0), (i * 0.3 + 0.3, 0), (i * 0.3 + 0.3, (crown(*b) - 138) / 12.8), (i * 0.3, (crown(*a) - 138) / 12.8)]
            pale_glass.faces.append((k, k + 1, k + 2, k + 3) if turn else (k + 3, k + 2, k + 1, k))
    wide, thin = out(lens, 0.15), out(lens, -0.6)
    for a, b, c, d in zip(wide, wide[1:] + wide[:1], thin[1:] + thin[:1], thin):
        A, B, C, D = ((p[0], crown(*p), p[1]) for p in (a, b, c, d))
        up = lambda p: (p[0], p[1] + 0.5, p[2])  # noqa: E731
        steel.poly(B, A, up(A), up(B))
        steel.poly(D, C, up(C), up(D))
        steel.poly(up(A), up(D), up(C), up(B))
        steel.poly(A, B, C, D)
    lid(top, out(lens, -0.4), 138.6)
    plant = [(sum(p[0] for p in lens) / len(lens) * 0.45 + x * 0.55, sum(p[1] for p in lens) / len(lens) * 0.45 + z * 0.55) for x, z in lens]
    wrap(steel, plant, plant, 138.6, 142.5, 5, 5)
    lid(top, plant, 142.5)
    F = edge((24.6, -14.4), (25.6, -14.4))
    bar(steel, F, -0.15, 0.15, 140, 160, -0.15, 0.15)

    # The two older towers: navy glass, their corners cut to look past one another, a stepped cap each.
    for ring, high in ((NORTH, 96.5), (SOUTH, 84.0)):
        wrap(navy, ring, ring, -2, high, 9.6, 12.0)
        parapet(navy, top, ring, high, 1.2)
        cap = out(ring, -3.2)
        wrap(navy, cap, cap, high, high + 5.4, 9.6, 12.0)
        parapet(steel, top, cap, high + 5.4, 0.5)

    # The hall and its lower wing, bands of pale stone and glass; a canopy over the drive; the walk between the older towers.
    for ring, high in ((HALL, 16.6), (WING, 12.6)):
        wrap(hall, ring, ring, -3, high, 14.0, 9.4)
        parapet(pale, top, ring, high, 0.9)
        for y in (3.4, high - 0.6):
            slab(pale, out(ring, 0.35), y, y + 0.6)
    for x0, z0, x1, z1, high in ((-20, -13, -1, 12, 19.0),):
        ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        wrap(pale, ring, ring, 16.6, high, 5, 5)
        lid(top, ring, high)
    ring = [(-84.2, -28.8), (-80.4, -28.7), (-80.8, -12.7), (-84.1, -12.8)]
    wrap(hall, right(ring), right(ring), -2, 12, 14, 9.4)
    lid(top, ring, 12)
    o = join([s.solid("wall" + str(i)) for i, s in enumerate(tiers + [navy, hall, steel, top, pale])], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-15, 72, -10), 250, ((225, 8), (45, 8), (130, 25)), 900)
