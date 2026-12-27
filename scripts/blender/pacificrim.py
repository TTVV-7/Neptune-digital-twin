"""The Fairmont Pacific Rim ( 2010 ) for City Drive: a tall glass tower with a flat green prow to the water and long level balconies, pale at their edges, on its
two city sides, a dark plant floor two thirds up, bronze shades over the floors above, on a podium of stone and glass.
  python pacificrim.py OUT id [preview]    ( x 23.7 degrees from north )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only. The sign and the words on the balconies are left off."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, clump, curtain, gravel, leaves, lid, np, out, parapet, plain, rect, right, slab, wrap  # noqa: E402,F401
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

P, Q, B, C = (-20.5, 20.3), (-15.3, 7.0), (-19.4, 51.6), (24.0, 48.6)
RING = right([P, Q, (-7.4, 10.1), (25.3, 23.0), (22.9, 30.1), C, B])
FOOT, FLOOR, ROOF = 28.0, 3.08, 131.0
N = int((ROOF - FOOT) / FLOOR + 0.5)
FLOOR = (ROOF - FOOT) / N
DARK, SHADE = 21, 27  # ( the plant floor; the floors with bronze shades begin )


def off(p, q, d):
    """The line p to q let out by d away from the tower's middle."""
    n = np.array((q[1] - p[1], p[0] - q[0]), float)
    n /= np.linalg.norm(n)
    n = n if n @ (np.array(p) - np.array((2.0, 32.0))) > 0 else -n
    return tuple(np.array(p) + n * d), tuple(np.array(q) + n * d)


def path(d):
    """The balconies' edge, d out, round the corner from the prow to the far side."""
    a, b = off(P, B, d), off(B, C, d)
    u, v = np.array(a[1]) - np.array(a[0]), np.array(b[1]) - np.array(b[0])
    t = np.linalg.solve(np.stack((u, -v), 1), np.array(b[0]) - np.array(a[0]))[0]
    return [a[0], tuple(np.array(a[0]) + u * t), b[1]]


def build(name):
    green = Skin(curtain("rim_green", 0xa3c4c0, 0x7fa39f, 0xc4d2cf, 6, 6, 0x90aea9, 0.24, 0.05, 0.14, 0xc9d2cd, seed=61), 1.0)
    room = Skin(curtain("rim_room", 0x86a5b2, 0x5d7c8a, 0x5a666b, 4, 6, 0xc3c2bc, 0.12, 0.035, 0.18, 0xcfcfc8, 0.10, seed=62), 1.0)
    pale, bronze = Even(plain("rim_edge", 0xdcdad3, 0.5), 8.0), Even(plain("rim_bronze", 0x8b7768, 0.5), 8.0)
    rail = Skin(curtain("rim_rail", 0xaec2c6, 0x9bb2b8, 0xd6dad9, 1, 8, bar_=0.03, blinds=0, vary=0.05, seed=63), 1.0)
    plant = Skin(curtain("rim_plant", 0x4b4947, 0x3c3a39, 0x5d5a57, 2, 12, bar_=0.1, blinds=0, vary=0.05, seed=64), 1.0)
    wall, low = Skin(plain("rim_wall", 0xc6c1b7, 0.8, 0.06), 8.0), Skin(curtain("rim_low", 0x89a0a6, 0x5f757b, 0x87847d, 2, 6, 0xb9b4aa, 0.16, 0.05, 0.06, lamps=0.25, seed=65), 1.0)
    top, green2 = Even(gravel("rim_roof", 0xaaa7a0), 8.0), Skin(leaves("rim_leaf", 0x5d7a45), 2.0)
    city = ((P, B), (B, C))
    for a, b in zip(RING, RING[1:] + RING[:1]):
        side = any({a, b} == set(e) for e in city)
        wrap(room if side else green, [a, b], [a, b], FOOT - 0.5, ROOF, 7.8 if side else 8.4, (4 if side else 6) * FLOOR, False)
    # the balconies: a pale edge and a glass rail at every floor, the shades of the high ones bronze
    edge0, edge1, rim = path(0.0), path(1.7), path(1.63)
    for i in range(1, N + 1):
        y = FOOT + i * FLOOR
        if i == DARK:
            r = right([edge0[0], *path(0.9), edge0[2], edge0[1]])
            slab(plant, r, y - FLOOR + 0.4, y + 0.1)
            continue
        ledge = bronze if i > SHADE else pale
        slab(ledge, right([edge0[0], *edge1, edge0[2], edge0[1]]), y - 0.42, y)
        if i > SHADE:
            slab(bronze, right([path(1.35)[0], *edge1, path(1.35)[2], path(1.35)[1]]), y + 0.95, y + 1.25)
        elif i < N:
            for p, q in zip(rim, rim[1:]):
                ring = [p, q] if (q[0] - p[0]) * (32.0 - p[1]) - (q[1] - p[1]) * (2.0 - p[0]) > 0 else [q, p]
                wrap(rail, ring, ring, y, y + 1.05, 12, 1.05, False)
    # fins between flats, and the tall glass bay standing at the corner over the dark floor
    for k, (p, q) in enumerate(city):
        a, b = off(p, q, 0.0), off(p, q, 1.55)
        for t in ((0.33, 0.66) if k == 0 else (0.25, 0.5, 0.75)):
            m, n = (np.array(a[0]) * (1 - t) + np.array(a[1]) * t), (np.array(b[0]) * (1 - t) + np.array(b[1]) * t)
            along = (n - m)[::-1] * (1, -1) / np.linalg.norm(n - m) * 0.12
            fin = right([tuple(m - along), tuple(n - along), tuple(n + along), tuple(m + along)])
            wrap(pale, fin, fin, FOOT, FOOT + (DARK - 1) * FLOOR - 0.5, 8, 8)
    bay = off(P, B, 1.95)
    bay = [tuple(np.array(bay[0]) * (1 - t) + np.array(bay[1]) * t) for t in (0.62, 1.0)] + [tuple(np.array(P) * (1 - t) + np.array(B) * t) for t in (1.0, 0.62)]
    bay = right(bay)
    wrap(green, bay, bay, FOOT + DARK * FLOOR + 0.15, FOOT + (SHADE + 1) * FLOOR - 0.5, 9, 6 * FLOOR)
    lid(pale, bay, FOOT + (SHADE + 1) * FLOOR - 0.5)
    # the roof: the green glass goes on up as a crown over the water side
    crown = right([(-14.0, 21.5), (-12.6, 12.0), (-6.4, 12.6), (21.6, 24.6), (21.0, 43.0), (-15.6, 44.4)])
    parapet(pale, top, RING, ROOF, 0.7, 0.4)
    wrap(green, crown, crown, ROOF, 139.5, 8.4, 6 * FLOOR)
    parapet(green, top, crown, 139.5, 0.9, 0.4)
    house = right(rect(-5, 12, 26, 36))
    wrap(plant, house, house, 139.5, 142.5, 9, 3)
    lid(top, house, 142.5)
    # the podium
    for ring, y in ((right([(-23.7, -25.8), (12.7, -26.4), (20.1, -26.5), (20.7, -13.0), (-6.5, -12.4), (-7.4, 10.1), Q, P]), FOOT),
                    (right([(-6.5, -12.4), (20.7, -13.0), (22.4, 21.9), (-7.4, 10.1)]), 17.0), (right([(-19.4, 51.7), (24.0, 48.7), (25.2, 67.6)]), 15.5)):
        wrap(low, ring, ring, -3, 5.4, 9.5, 8.4)
        wrap(wall, ring, ring, 5.4, 8.6, 8, 8)
        wrap(low, ring, ring, 8.6, y - 1.6, 9.5, 8.4)
        wrap(wall, ring, ring, y - 1.6, y, 8, 8)
        parapet(wall, top, ring, y, 1.0, 0.4)
    under = right([P, B, C, (22.9, 30.1), (25.3, 23.0), (-7.4, 10.1), Q])
    wrap(low, under, under, -3, 5.4, 9.5, 8.4)
    wrap(wall, under, under, 5.4, 11.5, 8, 8)
    wrap(low, under, under, 11.5, FOOT, 9.5, 8.4)
    # the porch on the hotel's city side
    porch = right([off(P, B, 0.0)[0], off(P, B, 4.2)[0], off(P, B, 4.2)[1], off(P, B, 0.0)[1]])
    slab(wall, porch, 5.6, 8.8)
    a, b = np.array(off(P, B, 3.6)[0]), np.array(off(P, B, 3.6)[1])
    for t in (0.03, 0.27, 0.5, 0.73, 0.97):
        x, z = a * (1 - t) + b * t
        r = right(rect(x - 0.5, x + 0.5, z - 0.5, z + 0.5))
        wrap(wall, r, r, -3, 5.6, 8, 8)
    rnd = np.random.default_rng(8)
    for _ in range(22):
        clump(green2, rnd, rnd.uniform(-3, 18), 17.6, rnd.uniform(-10, 6), rnd.uniform(0.7, 1.4))
    for _ in range(10):
        clump(green2, rnd, rnd.uniform(-21, -10), 28.6, rnd.uniform(-23, 2), rnd.uniform(0.6, 1.1))
    o = join([s.solid("rim" + str(i)) for i, s in enumerate((green, room, pale, bronze, rail, plant, wall, low, top, green2))], name)
    shade(o, 7.0, 0.5, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 68, 15), 230, ((305, -6), (125, 6), (215, 12), (35, 25)), 900)
        look(sys.argv[3] + "-low", (0, 14, 15), 80, ((300, 5),), 900)
