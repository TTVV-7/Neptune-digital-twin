"""Prince Rupert for City Drive: the ferry berth's ramp, its grey walkway house, the timber and steel dolphins; the container dock's stacks and lamps.
  python rupert.py OUT rupert-berth|rupert-hall|rupert-dock [preview]
rupert-hall: the ferry passengers' hall, x along it, its front to +z; y 0 the ground.
rupert-berth: x out to sea along the ferry, z to its right ( the east ), from the ramp's end, 54.297806, -130.354085; y 0 the water.
rupert-dock: x along the quay, z in from its edge, from 54.286505, -130.360750; y 0 the yard.
Plans are OpenStreetMap's; heights and looks are from photos, looked at only. How the boxes stand in the yard is made up: there's no lidar of it to go by."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from portkit import boxes_paint, stack  # noqa: E402
from tsawwassen import steps, strip  # noqa: E402

ROAD = [(-221.5, 52.4, 9.9), (-183.0, 36.4, 8.2), (-94.2, 5.1, 7.6), (-33.5, 1.5, 6.4), (0.0, 0.0, 4.6)]   # ( icon-places.js has it too )


def outward(q, out):
    """The face's corners in the order that makes it look the way `out` points."""
    a, b, c = (np.array(v, float) for v in q[:3])
    return list(q) if np.dot(np.cross(b - a, c - a), out) > 0 else list(q)[::-1]


def timbers():
    """Old piles side by side: weed at the tide, bare grey wood over it, moss at the top. 4 m round, 10 m up from 3 m under."""
    rnd = np.random.default_rng(3)
    y, x = np.mgrid[0:256, 0:256]
    up = (1 - y / 256) * 10 - 3
    c = np.ones((256, 256, 3)) * rgb(0x75685a) * (1 + 0.2 * noise((256, 256), 90, 5, rnd) + 0.14 * np.random.default_rng(4).uniform(-1, 1, 11)[x * 11 // 256])[..., None]
    c += (rgb(0x2f3226) - c) * np.clip(1.7 - up * 0.8 + 0.7 * noise((256, 256), 20, 9, rnd), 0, 0.92)[..., None]
    c += (rgb(0x66703c) - c) * np.clip((up - 5.6) * 0.9 + 0.8 * noise((256, 256), 18, 12, rnd), 0, 0.75)[..., None]
    return picture("rp_timber", np.clip(c, 0, 1), 0.95)


def rusty():
    rnd = np.random.default_rng(5)
    y, x = np.mgrid[0:256, 0:256]
    c = np.ones((256, 256, 3)) * rgb(0xe4e4de) * (1 + 0.05 * noise((256, 256), 30, 30, rnd))[..., None]
    c += (rgb(0x8a5636) - c) * np.clip(noise((256, 256), 100, 6, rnd) * 0.9 + 1.6 * (y / 256) - 1.0, 0, 0.8)[..., None]
    return picture("rp_plate", np.clip(c, 0, 1), 0.7)


def ribbed(colour=0xb7c0c8, name="rp_ribbed"):
    """Grey sheet steel in upright ribs; 2.4 m to the tile."""
    x = np.mgrid[0:64, 0:256][1]
    c = np.ones((64, 256, 3)) * rgb(colour)
    c *= (0.9 + 0.16 * np.abs(((x % 32) / 32) * 2 - 1))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.6, 0.1)


def berth(name):
    k, rnd = Kit(), random.Random(4)
    m = lambda n, *a: mat("rp_" + n, *a)  # noqa: E731
    wood, plate, clad = Skin(timbers(), 1.0), Skin(rusty(), 6.0), Skin(ribbed(), 2.4)
    yellow, white, steel, conc, dark = m("yellow", 0xf0c42c, 0.6), m("white", 0xe8eae8, 0.5), m("pipe", 0xb9b6ac, 0.6, 0.1), m("concrete", 0xb2afa7, 0.95), m("dark", 0x2c3034, 0.7)
    red, roof, navy, pane, lamp = m("red", 0xc8342c, 0.6), m("roofing", 0x8e9ba8, 0.6, 0.1), m("trim", 0x2c5596, 0.5), m("pane", 0x2b3a44, 0.2, 0.2), m("lamp", 0xf3f1e6, 0.4)

    def rail(line, m_=white, high=1.1, every=2.6, mid=True):
        for h in (high, high * 0.5)[:2 if mid else 1]:
            k.pipe(m_, [(x, y + h, z) for x, y, z in line], 0.05, 4)
        for (a, b, c), (d, e, f) in zip(line, line[1:]):
            n = max(1, round(math.dist((a, c), (d, f)) / every))
            for i in range(n):
                t = i / n
                p = (a + (d - a) * t, b + (e - b) * t, c + (f - c) * t)
                k.pipe(m_, [p, (p[0], p[1] + high, p[2])], 0.05, 4)

    def timber(x, z, r, top=5.6, lean=0.35):
        """A cluster of old piles, leaning in to its head."""
        n = max(14, round(r * 5))
        ring = lambda y, q: [(x + (q + 0.14 * (i % 2)) * math.cos(math.tau * i / (2 * n)), y, z + (q + 0.14 * (i % 2)) * math.sin(math.tau * i / (2 * n))) for i in range(2 * n)]  # noqa: E731
        lo, hi = ring(-2.5, r + lean * 2), ring(top, r)
        for i in range(2 * n):
            j = (i + 1) % (2 * n)
            u0, u1 = i / (2 * n) * round(math.tau * r / 4), (i + 1) / (2 * n) * round(math.tau * r / 4)
            q = len(wood.pts)
            wood.pts += [lo[i], lo[j], hi[j], hi[i]]
            wood.at += [(u0, 0.05), (u1, 0.05), (u1, (top + 3) / 10), (u0, (top + 3) / 10)]
            wood.faces.append((q + 3, q + 2, q + 1, q))
        wood.poly(*[(a, b - 0.25, c) for a, b, c in hi[::-1]])
        for i in range(n):                                                                    # the heads of those within, some standing proud
            a, q = i * 2.4, r * math.sqrt((i + 0.5) / n) * 0.9
            p = (x + q * math.cos(a), top - 0.4, z + q * math.sin(a))
            k.pipe(m("log", 0x8b8577, 0.95), [p, (p[0], top + rnd.uniform(0.0, 0.35), p[2])], 0.2, 6)

    def dolphin(x, z, turn, face=4.6):
        """White steel: two piles, two that rake back from them, a tall plate for the ship to lie on. Its face looks to -z, turned by `turn`."""
        a = math.radians(turn)
        at = lambda u, y, v: (x + u * math.cos(a) - v * math.sin(a), y, z + u * math.sin(a) + v * math.cos(a))  # noqa: E731
        for u in (-1.5, 1.5):
            k.pipe(white, [at(u, -3, 1.6), at(u, 5.6, 1.6)], 0.6, 10)
            k.pipe(white, [at(u, 4.4, 1.9), at(u * 1.5, -3, 7.4)], 0.5, 10)
        for v0, v1, m_ in ((-1.0, -0.4, plate),):
            c = [(-face / 2, v0), (face / 2, v0), (face / 2, v1), (-face / 2, v1)]
            for (p, q), (r, s) in zip(c, c[1:] + c[:1]):
                m_.poly(at(r, -0.4, s), at(p, -0.4, q), at(p, 7.4, q), at(r, 7.4, s))
            m_.poly(*[at(p, 7.4, q) for p, q in c[::-1]])
        for y in (1.6, 4.6):
            for u in (-1.5, 1.5):
                k.pipe(dark, [at(u, y, -0.4), at(u, y, 1.2)], 0.4, 8)
        q = [at(-2.4, 5.6, 0.2), at(2.4, 5.6, 0.2), at(2.4, 5.6, 3.6), at(-2.4, 5.6, 3.6)]
        k.poly(conc, *q[::-1])
        k.poly(conc, *[(p[0], 5.2, p[2]) for p in q])
        for p, r in zip(q, q[1:] + q[:1]):
            k.poly(white, (r[0], 5.2, r[2]), (p[0], 5.2, p[2]), p, r)
        rail(q + q[:1])

    # ---- the ramp: yellow kerbs, white rails, a great pipe hung along each side, its legs; its broad head on the water
    LINE = [(x, z) for x, z, _ in ROAD][1:]
    ys = [y for _, _, y in ROAD][1:]
    W = 9.0
    for wide, m_, lo, hi, thick in ((W + 0.75, yellow, -0.1, 0.62, 0.36), (W + 1.5, white, -0.9, -0.1, 0.24)):
        for side in (0, 1):
            a, b = strip(LINE, wide - thick)[side], strip(LINE, wide + thick)[side]
            rows = [[(p[0], y + h, p[1]) for p, y in zip(q, ys)] for q, h in ((a, lo), (a, hi), (b, hi), (b, lo), (a, lo))]
            k.grid(m_, rows if side == 0 else [r[::-1] for r in rows], angle=20)
    for side in (0, 1):
        s = strip(LINE, W + 1.0)[side]
        rail([(p[0], y + 0.6, p[1]) for p, y in zip(s, ys)], white, 0.75)
        s = strip(LINE, W + 4.2)[side]
        k.pipe(steel, [(p[0], y - 1.2, p[1]) for p, y in zip(s, ys)][-3:], 0.62, 10)
        for x, z, ux, uz in steps(s[-3:], 15):
            k.pipe(yellow, [(x, 0.5, z), (x, 7.4, z)], 0.12, 5)
    l2, r2 = strip(LINE, W + 1.2)
    for i in range(len(LINE) - 1):
        q = [(p[0], y - 0.95, p[1]) for p, y in ((l2[i], ys[i]), (l2[i + 1], ys[i + 1]), (r2[i + 1], ys[i + 1]), (r2[i], ys[i]))]
        k.poly(conc, *outward(q, (0, -1, 0)))
    for (a, b), (c, d), y0, y1 in zip(LINE, LINE[1:], ys, ys[1:]):
        long = math.dist((a, b), (c, d))
        n = max(1, round(long / 16))
        for i in range(n):
            t = (i + 0.5) / n
            x, z, y = a + (c - a) * t, b + (d - b) * t, y0 + (y1 - y0) * t
            if x < -168 or x > -12:
                continue
            nx, nz = -(d - b) / long, (c - a) / long
            for s in (-3.4, 3.4):
                k.pipe(white, [(x + nx * s, -3, z + nz * s), (x + nx * s, y - 1.6, z + nz * s)], 0.5, 10)
            k.pipe(conc, [(x - nx * 5, y - 1.5, z - nz * 5), (x + nx * 5, y - 1.5, z + nz * 5)], 0.62, 4)
    head = [(-10, -7.5), (3.6, -11), (3.6, 11), (-10, 7.5)]
    k.poly(m("tar", 0x5a5c5f, 0.95), *[(x, 4.56, z) for x, z in head[::-1]])
    for (a, b), (c, d) in zip(head, head[1:] + head[:1]):
        k.poly(conc, (c, 3.7, d), (a, 3.7, b), (a, 4.56, b), (c, 4.56, d))
    k.box(dark, (12.6, 1.5, 16.5), (-3.6, 0.1, 0))
    for x in (-8, -2, 2):
        for z in range(-7, 8, 2):
            k.pipe(white, [(x, 1.6, z), (x, 3.75, z)], 0.12, 5)
    for z in (-7.6, 7.6):
        k.box(red, (3.0, 2.0, 2.4), (3.6, 0.8, z))
        k.box(white, (2.2, 2.0, 2.4), (1.0, 0.8, z))
    for z in (-1, 1):
        rail([(-9.6, 4.56, z * 7.6), (3.4, 4.56, z * 10.8), (3.4, 4.56, z * 6.2)], yellow, 1.2, 1.6)
    k.box(white, (3.6, 1.7, 2.2), (-6.2, 4.56, -6.4))
    for x, z in ((-12, -8.6), (-12, 8.6)):                                                       # the piles the head rides up and down on
        k.pipe(m("rust", 0x9a6a4c, 0.9), [(x, -3, z), (x, 8.6, z)], 0.75, 12)
        k.box(white, (2.2, 0.5, 2.2), (x, 8.6, z))
    for x, z, y in ((-28, -7.0, 6.0), (-58, -6.4, 7.0), (-92, -2.4, 7.4), (-126, 9.0, 7.4), (-160, 20.5, 7.2)):  # tall lamps, curving over
        k.pipe(steel, [(x, y - 1, z), (x, y + 8.2, z), (x + 0.1, y + 9.2, z + 0.7), (x + 0.2, y + 9.5, z + 2.2)], [0.13, 0.09, 0.08, 0.07], 6)
        k.box(lamp, (0.35, 0.14, 0.9), (x + 0.2, y + 9.4, z + 2.6))

    # ---- the passengers' way: a ribbed grey gallery out from the shore on white piles, the house at its end, a gangway down
    def gallery(a, b, half, floor, wall, peak, legs, windows, over=0.5):
        L = math.dist(a, b)
        ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        at = lambda s, y, v: (a[0] + ux * s - uz * v, y, a[1] + uz * s + ux * v)  # noqa: E731    ( v to the right )
        for v, d in ((half, 1), (-half, -1)):
            q = [at(0, floor, v), at(L, floor, v), at(L, wall, v), at(0, wall, v)]
            side = np.subtract(at(0, 0, d), at(0, 0, 0))
            clad.poly(*outward(q, side))
            for i in range(windows):
                s = L * (i + 0.5) / windows
                p = [at(s - 0.7, floor + 1.1, v + d * 0.05), at(s + 0.7, floor + 1.1, v + d * 0.05), at(s + 0.7, floor + 2.1, v + d * 0.05), at(s - 0.7, floor + 2.1, v + d * 0.05)]
                k.poly(pane, *outward(p, side))
                k.pipe(white, p + p[:1], 0.07, 4)
        for s in (0, L):
            q = [at(s, floor, -half), at(s, floor, half), at(s, wall, half), at(s, peak, 0), at(s, wall, -half)]
            clad.poly(*outward([q[0], q[1], q[2], q[4]], np.subtract(at(1, 0, 0), at(0, 0, 0)) * (1 if s else -1)))
            clad.poly(*outward(q[2:], np.subtract(at(1, 0, 0), at(0, 0, 0)) * (1 if s else -1)))
        for v, d in ((half + over, 1), (-half - over, -1)):
            e = wall - (peak - wall) * over / half
            q = [at(-over, e, v), at(L + over, e, v), at(L + over, peak, 0), at(-over, peak, 0)]
            for t in (0.0, 0.16):
                p = [(x, y + t, z) for x, y, z in q]
                k.poly(roof if t else navy, *outward(p, (0, 1 if t else -1, 0)))
            k.pipe(navy, [at(-over, e + 0.08, v), at(L + over, e + 0.08, v)], 0.16, 4)
            for s in (-over, L + over):
                k.pipe(navy, [at(s, e + 0.08, v), at(s, peak + 0.08, 0)], 0.14, 4)
        for y, h in ((floor, 0.35), (floor - 0.75, 0.4)):
            for v in ((0,) if y == floor else (-half * 0.7, half * 0.7)):
                w = half * 2 if y == floor else 0.5
                c = [at(0, y - h, v - w / 2), at(L, y - h, v - w / 2), at(L, y - h, v + w / 2), at(0, y - h, v + w / 2)]
                t = [(x, y - 0.02, z) for x, _, z in c]
                mid = np.mean(np.array(c + t), 0)
                for e in ([0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]):
                    p = [(c + t)[j] for j in e]
                    k.poly(white, *outward(p, np.mean(np.array(p), 0) - mid))
        for i in range(legs):
            s = L * (i + 0.5) / legs
            for v in (-half * 0.7, half * 0.7):
                p = at(s, 0, v)
                k.pipe(white, [(p[0], -3, p[2]), (p[0], floor - 0.8, p[2])], 0.5, 10)
        return at
    gallery((-80, 66.4), (-41, 11.4), 1.7, 7.9, 10.6, 11.3, 4, 10)
    gallery((-47, 11.6), (-31, 10.4), 3.0, 7.4, 10.9, 12.2, 2, 3, 0.8)
    k.box(dark, (0.12, 2.4, 1.6), (-30.6, 7.4, 9.4))
    k.box(navy, (0.14, 0.7, 2.6), (-30.4, 10.2, 9.4))
    a, b = (-31, 7.2, 9.2), (-9, 4.7, 8.0)
    for z in (-1.0, 1.0):
        rail([(a[0], a[1], a[2] + z), (b[0], b[1], b[2] + z)], yellow if z < 0 else white, 1.15, 1.8)
    q = [(a[0], a[1], a[2] - 1.05), (b[0], b[1], b[2] - 1.05), (b[0], b[1], b[2] + 1.05), (a[0], a[1], a[2] + 1.05)]
    k.poly(dark, *outward(q, (0, 1, 0)))
    k.poly(dark, *outward([(x, y - 0.3, z) for x, y, z in q], (0, -1, 0)))

    # ---- the ferry's side: a white bridge from dolphin to dolphin, out to the last of them
    walk = [(-13.3, 14.6), (4.4, 18.6), (39.3, 19.0), (140.6, 21.0)]
    y = 5.6
    L, R = strip(walk, 1.8)
    deck = L + R[::-1]
    k.poly(m("grate", 0x85898b, 0.8), *[(p[0], y, p[1]) for p in deck[::-1]])
    k.poly(m("grate", 0x85898b, 0.8), *[(p[0], y - 0.4, p[1]) for p in deck])
    for S in (L, R):
        k.pipe(white, [(p[0], y - 0.55, p[1]) for p in S], 0.42, 4)
        k.pipe(white, [(p[0], y - 1.1, p[1]) for p in S], 0.2, 4)
        rail([(p[0], y, p[1]) for p in S], white, 1.15, 2.4)
    for x, turn in ((24, 0), (56, 0), (92, 0), (126, 0)):
        dolphin(x, 13.6, turn)
        k.pipe(white, [(x, y - 0.2, 17), (x, y - 0.2, 19.4)], 0.4, 6)
    for x, z in ((74, 19.7), (109, 20.4), (140, 21)):
        k.pipe(white, [(x, -3, z), (x, y - 0.6, z)], 0.6, 10)
    timber(8.5, -19.4, 5.2, 6.2)
    timber(-26, -24, 3.6, 5.6)
    timber(-62, -28, 3.8, 5.4)
    timber(143, 15.5, 3.4, 5.8)
    # ---- the Alaska ferry's old berth along the shore: its timber lift under a red beam
    log, plank = m("log", 0x8b8577, 0.95), m("plank", 0x77716a, 0.95)

    def staging(ring, y, grid=4.5):
        """A floor of old planks on piles; `ring` clockwise from above or not, it's turned to look up."""
        k.poly(plank, *outward([(x, y, z) for x, z in ring], (0, 1, 0)))
        mid = np.mean(np.array(ring), 0)
        for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
            k.poly(log, *outward([(a, y - 0.7, b), (c, y - 0.7, d), (c, y, d), (a, y, b)], ((a + c) / 2 - mid[0], 0, (b + d) / 2 - mid[1])))
            n = max(1, round(math.dist((a, b), (c, d)) / grid))
            for i in range(n):
                x, z = a + (c - a) * i / n, b + (d - b) * i / n
                x, z = x + (mid[0] - x) * 0.04, z + (mid[1] - z) * 0.04
                k.pipe(log, [(x, -3, z), (x, y - 0.3, z)], 0.24, 6)
    staging([(-246, -41), (-226, -41), (-226, -31), (-246, -31)], 5.55)
    for q, y in (([(-226, -30.5), (-217.5, -25), (-150, -22.6), (-150.4, -20.2), (-219, -21.6), (-229, -28)], 5.4), ([(-150, -22.6), (-136, -18.6), (-136, -15.6), (-150.4, -20.2)], 5.4)):
        staging(q, y, 6)
    rail([(-226, 5.4, -30.5), (-217.5, 5.4, -25), (-150, 5.4, -22.6), (-136, 5.4, -18.6), (-136, 5.4, -15.6), (-150.4, 5.4, -20.2), (-219, 5.4, -21.6)], steel, 1.1, 3)
    timber(-132, -17, 3.0, 5.4)
    q = [(-226, 5.7, -36.6), (-201, 3.4, -36.6), (-201, 3.4, -31.4), (-226, 5.7, -31.4)]        # its ramp, let down from the frame
    k.poly(plank, *outward(q, (0, 1, 0)))
    k.poly(dark, *outward([(x, y - 0.9, z) for x, y, z in q], (0, -1, 0)))
    for (a, b, c), (d, e, f) in ((q[0], q[1]), (q[3], q[2])):
        for h in (-0.9, 0.05, 1.5):
            k.pipe(white if h > 1 else dark, [(a, b + h, c), (d, e + h, f)], 0.16, 4)
        for i in range(9):
            t, u = i / 8, min(1, (i + 1) / 8)
            k.pipe(white, [(a + (d - a) * t, b + (e - b) * t, c), (a + (d - a) * u, b + (e - b) * u + 1.5, c)], 0.09, 4)
    for z in (-36.9, -31.1):
        k.pipe(dark, [(-204, 14.2, z), (-203, 5, z)], 0.05, 4)
    for z in (-41.5, -26.5):
        for x in (-206, -202):
            k.pipe(m("log", 0x8b8577, 0.95), [(x, -3, z), (x, 14, z)], 0.45, 6)
        for y0 in (4.5, 9):
            k.pipe(m("log", 0x8b8577, 0.95), [(-206, y0, z), (-202, y0 + 4.5, z)], 0.2, 5)
        k.box(m("log", 0x8b8577, 0.95), (6, 0.5, 2.4), (-204, 13.6, z))
        timber(-198, z + math.copysign(4, z + 34), 3.0, 5.2)
    k.box(red, (2.2, 1.3, 19), (-204, 14.1, -34))
    k.box(dark, (3.4, 1.8, 5), (-204, 15.4, -34))
    o = join([s.solid(n) for s, n in ((wood, "wood"), (plate, "plate"), (clad, "clad"))] + [k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 6.0, 0.55, 10, False)
    return o


def hall(name):
    """White ribbed walls, a blue band over them, a white roof tipped up to the front and carried well out; a porch on wooden posts at one end."""
    k, clad = Kit(), Skin(ribbed(0xf0f2f2, "rp_white_ribs"), 2.4)
    m = lambda n, *a: mat("rp_" + n, *a)  # noqa: E731
    blue, white, roof, pane, wood, conc = m("band", 0x6a8cbc, 0.5), m("white", 0xe8eae8, 0.5), m("sheet", 0xe2e6e8, 0.5), m("pane", 0x2b3a44, 0.2, 0.2), m("post", 0xd3a680, 0.8), m("concrete", 0xb2afa7, 0.95)
    L, W, IN = 15.8, 9.2, 4.4
    ring = [(-L, W), (5.0, W), (5.0, W - IN), (L, W - IN), (L, -W), (-L, -W)]
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        out = (-(d - b), 0, c - a)
        clad.poly(*outward([(a, -1.2, b), (c, -1.2, d), (c, 3.3, d), (a, 3.3, b)], out))
    band = [(-L - 0.1, W + 0.1), (L + 0.1, W + 0.1), (L + 0.1, -W - 0.1), (-L - 0.1, -W - 0.1)]
    top = lambda z: 4.5 + (z + W) * 0.075  # noqa: E731
    for (a, b), (c, d) in zip(band, band[1:] + band[:1]):
        k.poly(blue, *outward([(a, 3.2, b), (c, 3.2, d), (c, top(d), d), (a, top(b), b)], (-(d - b), 0, c - a)))
    k.poly(white, *outward([(5.0, 3.2, W), (L, 3.2, W), (L, 3.2, W - IN), (5.0, 3.2, W - IN)], (0, -1, 0)))
    eave = [(-L - 1.2, W + 2.2), (L + 4.2, W + 2.8), (L + 1.4, -W - 1.0), (-L - 1.2, -W - 1.0)]
    k.poly(roof, *outward([(x, top(z) + 0.42, z) for x, z in eave], (0, 1, 0)))
    k.poly(white, *outward([(x, top(z) + 0.02, z) for x, z in eave], (0, -1, 0)))
    for (a, b), (c, d) in zip(eave, eave[1:] + eave[:1]):
        k.poly(white, *outward([(a, top(b) + 0.02, b), (c, top(d) + 0.02, d), (c, top(d) + 0.42, d), (a, top(b) + 0.42, b)], (-(d - b), 0, c - a)))
    k.box(conc, (12.0, 1.2, 6.4), (10.6, -1.1, W - 1.2))
    for x in (5.4, 8.8, 12.2, 15.4):
        k.pipe(wood, [(x, 0, W - 0.3), (x, 3.3, W - 0.3)], 0.24, 10)

    def window(x, w, y0=0.9, y1=2.3, parts=3, z=W, d=1):
        k.box(white, (w + 0.24, y1 - y0 + 0.24, 0.1), (x, y0 - 0.12, z + 0.04 * d))
        for i in range(parts):
            k.box(pane, (w / parts - 0.1, y1 - y0, 0.1), (x - w / 2 + w * (i + 0.5) / parts, y0, z + 0.08 * d))
    for x, w, n in ((-13.2, 2.4, 2), (-8.0, 5.0, 3), (-1.6, 4.0, 3)):
        window(x, w, parts=n)
    for x in (-12, -7, -2, 3, 8, 13):
        window(x, 2.2, parts=2, z=-W, d=-1)
    k.box(white, (6.4, 2.75, 0.12), (9.6, 0.05, W - IN + 0.05))                                 # the doors in the porch, all glass
    for i in range(4):
        k.box(pane, (1.42, 2.5, 0.12), (7.3 + i * 1.54, 0.1, W - IN + 0.1))
    k.box(blue, (1.0, 2.1, 0.1), (14.4, 0.05, W - IN + 0.05))
    for x in (4.5, 7.4):
        k.pipe(white, [(x, 5, 2), (x, 11.4, 2)], [0.07, 0.05], 6)
    for x, z in ((-9, -3), (-1, -4), (9, -4)):
        k.box(m("unit", 0xaeb4b6, 0.6), (1.8, 1.2, 1.6), (x, top(z) + 0.3, z))
    for x in (7.4, 12.6):                                                                      # tables outside
        k.box(wood, (1.8, 0.08, 0.8), (x, 0.75, W + 1.9))
        for z in (-0.75, 0.75):
            k.box(wood, (1.8, 0.07, 0.3), (x, 0.42, W + 1.9 + z))
        k.box(wood, (0.9, 0.7, 0.1), (x, 0.05, W + 1.9))
    o = join([clad.solid("clad"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 3.0, 0.5, 12, True)
    return o


def dock(name):
    k, s, roll = Kit(), Skin(boxes_paint(), 1.0), random.Random(7)
    steel, lamp, yellow, dark = mat("rp_mast", 0xb8bdbf, 0.5, 0.2), mat("rp_lamp", 0xf3f1e6, 0.4), mat("rp_yellow", 0xf0c42c, 0.6), mat("rp_dark", 0x2c3034, 0.7)
    for z in (66, 95, 124, 153, 182):
        for x in (-335, -219, -103, 13, 129, 245):
            if x > 200 and z > 110 or x > 100 and z > 170:
                continue
            base = roll.choice((2, 3, 4, 4, 5))
            wave = [[roll.random() for _ in range(6)] for _ in range(8)]
            stack(s, (x, z), (1, 0), 8, 6, lambda i, j: 0 if base == 2 and wave[i][j] < 0.3 else min(5, max(1, base + round(1.5 * (wave[i][j] - 0.6)) - (j in (0, 5) and wave[i][0] < 0.5))), 0.0, 0.56, 0.18, roll=roll)
    for x in range(-390, 391, 97):                                                             # the yard's lamps, 38 m up
        for z in (80, 167.5):
            x_ = min(385, x) + 48 * (z > 100)
            if x_ > 380 or x_ > 180 and z > 110:
                continue
            k.pipe(steel, [(x_, 0, z), (x_, 38, z)], [0.42, 0.18], 8)
            k.turned(steel, [(0.2, 37.2), (1.6, 37.5), (1.6, 37.8), (0.2, 38)], 10, at=(x_, 0, z))
            for i in range(6):
                a = math.tau * i / 6
                k.box(lamp, (0.6, 0.4, 0.6), (x_ + 1.6 * math.cos(a), 36.9, z + 1.6 * math.sin(a)))
            k.box(yellow, (1.6, 1.0, 1.6), (x_, 0, z))
    for x in range(-384, 385, 24):                                                             # bollards on the quay's edge
        k.turned(dark, [(0.35, 0), (0.28, 0.5), (0.5, 0.7), (0.45, 0.9), (0.0, 0.95)], 8, at=(x, 0.5, 1.6))
    conc = mat("rp_quay", 0xa9a69e, 0.95)
    for x in range(-19, 21):                                                                   # the quay: a concrete face in lengths, a cope along its top, black fenders
        k.box(conc, (19.94, 10.6, 3.2), (x * 20 - 11, -10.8, 1.4))
        k.box(conc, (19.94, 0.55, 3.6), (x * 20 - 11, -0.17, 1.4))
        k.box(dark, (1.7, 4.2, 0.9), (x * 20 - 11, -6.4, -0.7))
    for x in (-399.4, 399):
        k.box(conc, (3, 10.6, 60), (x, -10.8, 33))
    k.box(yellow, (790, 0.4, 0.5), (0, 0.3, 0.8))
    for z in (4, 28):
        k.box(dark, (790, 0.12, 0.3), (0, 0.5, z))
    o = join([s.solid("boxes"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.5, 10, True)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [{"rupert-berth": berth, "rupert-hall": hall, "rupert-dock": dock}[name](name)])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ["AT"].split(",")] if "AT" in os.environ else ([-20, 4, 6, 60] if name == "rupert-berth" else [0, 2, 0, 24] if name == "rupert-hall" else [0, 0, 100, 330])
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((60, 12), (110, 25), (200, 18), (300, 35)), 1100)
