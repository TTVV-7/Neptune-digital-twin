"""The Pacific Coliseum in Hastings Park, Vancouver, for City Drive: a great round drum of pale concrete slabs with dark gaps between them, a black
skirt of roof over it and a low white lid, on a long flat-roofed entrance hall; a glazed gallery hangs along its south side with open white stairs.
  python coliseum.py OUT pacific-coliseum [preview]    ( x east, z south of its middle, heading 90; y 0 is the street on its west, 38.2 m over the sea )
Round and high as the public lidar has it, the hall by OpenStreetMap's outline; its look is from photos looked at only. No names or logos."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

SLABS, R = 96, 56.6
LOW, HIGH = 3.9, 17.5
DECK = 3.9
HALL = ((-61.9, 54.1), (-61.5, 10.5), (-40.0, 10.5), (-40.0, 40.0), (39.4, 40.0), (39.4, 50.2), (53.8, 50.2), (53.0, 69.3), (-55.2, 68.9), (-55.2, 54.1))


def at(deg, r, y):
    """A spot round it: degrees clockwise from the east, as seen from above."""
    a = math.radians(deg)
    return (r * math.cos(a), y, r * math.sin(a))


def slabs():
    """Four precast slabs side by side, each weathered its own way: streaks down from the top, darker at the foot."""
    rnd = np.random.default_rng(67)
    M = 512
    y, x = np.mgrid[0:M, 0:M] / M
    t = np.array([1.0, 0.955, 1.02, 0.975])[(x * 4).astype(int)] * (1 + 0.025 * noise((M, M), 4, 4, rnd) + 0.03 * noise((M, M), 60, 40, rnd))
    t -= 0.17 * np.clip(noise((M, M), 220, 5, rnd), 0, 1) * (1 - y) ** 0.7 + 0.1 * np.clip(y - 0.86, 0, 1) / 0.14 * np.clip(noise((M, M), 30, 16, rnd) + 0.4, 0, 1)
    c = rgb(0xd6d3c8) * t[..., None]
    c += (rgb(0x8d8878) - c) * (0.35 * np.clip(noise((M, M), 160, 4, rnd) - 0.5, 0, 1))[..., None]
    return picture("pc_slabs", np.clip(c, 0, 1), 0.9)


def felt(name, tone, rough=0.95, grain=0.06, blots=0.12):
    rnd = np.random.default_rng(len(name))
    M = 256
    t = 1 + grain * noise((M, M), 3, 3, rnd) + blots * noise((M, M), 50, 50, rnd)
    return picture(name, np.clip(rgb(tone) * t[..., None], 0, 1), rough)


def doors():
    """A bay of the hall's front: dark glass in bronze frames, a pair of doors in it."""
    M = 256
    c = np.ones((M, M, 3)) * rgb(0x232b30)
    y, x = np.mgrid[0:M, 0:M]
    c += (rgb(0x54666e) - c) * (0.5 * np.clip(1 - np.abs((x * 0.6 + y) % 150 - 60) / 40, 0, 1))[..., None]
    for k in range(5):
        c[:, max(0, k * 64 - 4):k * 64 + 4] = rgb(0x5a4f42)
    c[:10] = c[70:78] = c[-12:] = rgb(0x5a4f42)
    c[170:178, 64:192] = rgb(0xb9b3a6)
    return picture("pc_doors", np.clip(c, 0, 1), 0.3)


def rubble():
    """The hall's corner of brown brick laid rough."""
    rnd = np.random.default_rng(5)
    M, W, H = 256, 10, 24
    y, x = np.mgrid[0:M, 0:M]
    row = y * H // M
    col = ((x + (row % 2) * M / W / 2) * W // M).astype(int) % W
    c = rgb(0x8a5638) * rnd.uniform(0.65, 1.25, (H, W))[row, col][..., None]
    c[(y * H % M < 1.6 * H)] = rgb(0x6d6258)
    return picture("pc_rubble", np.clip(c, 0, 1), 0.95)


def build(name):
    k = Painted()
    wall, lid, black, deck, glass, brick = Skin(slabs(), 1.0), Skin(felt("pc_lid", 0xb4b1a8, blots=0.16), 40.0), Skin(felt("pc_skirt", 0x38383a), 16.0), Skin(felt("pc_deckroof", 0x45454a), 26.0), Skin(doors(), 1.0), Skin(rubble(), 4.0)
    dark, pale, white, trim = mat("pc_gap", 0x26272a, 0.9), mat("pc_pale", 0xc9c6bb, 0.85), mat("pc_white", 0xe9e8e2, 0.6), mat("pc_trim", 0x8f9093, 0.6)
    blue, sky, pane, red, steel = mat("pc_blue", 0x2a74c0, 0.5), mat("pc_awning", 0x4f9fd6, 0.5), mat("pc_pane", 0x2b3a44, 0.15), mat("pc_red", 0xa9877c, 0.6), mat("pc_steel", 0xa9acaf, 0.45, 0.4)
    step = 360 / SLABS

    def sheet(skin, a, b, c, d, u0=0.0, u1=1.0, v0=0.0, v1=1.0):
        i = len(skin.pts)
        skin.pts += [a, b, c, d]
        skin.at += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        skin.faces.append((i + 3, i + 2, i + 1, i))

    # The wall behind the slabs, and under them where the ground falls away: dark, with a band of glass and piers.
    for i in range(SLABS):
        a, b = i * step, (i + 1) * step
        k.poly(dark, at(b, R - 0.7, LOW - 0.3), at(a, R - 0.7, LOW - 0.3), at(a, R - 0.5, HIGH), at(b, R - 0.5, HIGH))
        k.poly(dark, at(b, R - 2.6, LOW - 0.3), at(a, R - 2.6, LOW - 0.3), at(a, R - 0.7, LOW - 0.3), at(b, R - 0.7, LOW - 0.3))
        k.poly(pane if i % 2 else dark, at(b, R - 2.6, -0.6), at(a, R - 2.6, -0.6), at(a, R - 2.6, LOW - 0.3), at(b, R - 2.6, LOW - 0.3))
        k.poly(pale, at(b, R - 2.2, -12), at(a, R - 2.2, -12), at(a, R - 2.2, -0.6), at(b, R - 2.2, -0.6))
        k.poly(pale, at(b, R - 2.2, -0.6), at(a, R - 2.2, -0.6), at(a, R - 2.7, -0.6), at(b, R - 2.7, -0.6))
        # A slab: a hand's gap either side of it, its top standing out a little.
        g = 0.55 / R * 57.3 / 2
        a, b, u = a + g, b - g, (i * 5 % 4) / 4
        q = lambda d, r, y: at(d, r, y)  # noqa: E731
        sheet(wall, q(b, R, LOW), q(a, R, LOW), q(a, R + 0.45, HIGH), q(b, R + 0.45, HIGH), u + 0.01, u + 0.24)
        for d, e in ((a, 1), (b, -1)):
            one = (q(d, R - 0.7, LOW), q(d, R, LOW), q(d, R + 0.45, HIGH), q(d, R - 0.5, HIGH))
            sheet(wall, *(one if e < 0 else one[::-1]), u + 0.02, u + 0.05)
        k.poly(pale, q(a, R + 0.45, HIGH), q(a, R - 0.5, HIGH), q(b, R - 0.5, HIGH), q(b, R + 0.45, HIGH))
        k.poly(pale, q(b, R, LOW), q(b, R - 0.7, LOW), q(a, R - 0.7, LOW), q(a, R, LOW))
        # The black skirt, a seam every third slab, and the lid's rim.
        a, b = i * step, (i + 1) * step
        black.poly(at(b, R + 0.1, HIGH + 0.05), at(a, R + 0.1, HIGH + 0.05), at(a, 51, 20.4), at(b, 51, 20.4))
        if i % 3 == 0:
            k.pipe(trim, [at(a, R, HIGH + 0.2), at(a, 51.1, 20.5)], 0.11, 4)
        k.poly(white, at(b, 51, 20.3), at(a, 51, 20.3), at(a, 51, 22.0), at(b, 51, 22.0))
        k.poly(white, at(b, 51, 22.0), at(a, 51, 22.0), at(a, 50.4, 22.0), at(b, 50.4, 22.0))
        if i % 3 == 1:
            k.box(trim, (0.5, 0.06, 0.5), at(a, 49.6, 22.0))
    rings = ((50.4, 21.8), (42, 22.35), (30, 22.75), (16, 23.25), (0.0, 23.5))
    for (r0, y0), (r1, y1) in zip(rings, rings[1:]):
        for i in range(48):
            a, b = i * 7.5, (i + 1) * 7.5
            lid.poly(*([at(b, r0, y0), at(a, r0, y0), at(a, r1, y1)] + ([at(b, r1, y1)] if r1 else [])))
    # (Pale patched lines across it, vents, and the masts for phones at its edge.)
    for deg in (20, 110, 200, 290):
        pts = [(r, 0.07 + np.interp(r, [0, 16, 30, 42, 50.4], [23.5, 23.25, 22.75, 22.35, 21.8])) for r in (1, 16, 30, 42, 49.5)]
        for (r0, y0), (r1, y1) in zip(pts, pts[1:]):
            w0, w1 = 20 / r0 if r0 > 2 else 20, 20 / r1
            k.poly(white, at(deg + w0, r0, y0), at(deg - w0, r0, y0), at(deg - w1, r1, y1), at(deg + w1, r1, y1))
    for deg, r in ((70, 22), (160, 20), (250, 24), (335, 19)):
        k.box(dark, (2.2, 0.7, 1.4), at(deg, r, 22.8))
    for deg in (96, 99, 103, 118, 232, 236, 318, 322, 325):
        x, y, z = at(deg, 51.3, 20.6)
        k.pipe(steel, [(x, y, z), (x, y + 3.2, z)], 0.07, 4)
        k.box(white, (0.35, 1.7, 0.2), (x, y + 1.4, z))

    # The hall: its flat roof, its fascia, its front of glass set back under the eaves.
    deck.poly(*[(x, DECK, z) for x, z in ((-61.9, 54.1), (-61.5, 10.5), (-53.8, 10.5), (-45, 31), (-30, 45), (0, 54.6), (30, 45), (36, 40.5), (39.4, 50.2), (53.8, 50.2), (53.0, 69.3), (-55.2, 68.9), (-55.2, 54.1))][::-1])
    def front(p, q, skin, back=2.6, fascia=pale, foot=-6.0, bay=6.4):
        """A wall from p to q ( x, z ), its outside on the left going along: eaves over it, a wall `back` behind them."""
        (x0, z0), (x1, z1) = p, q
        long = math.hypot(x1 - x0, z1 - z0)
        tx, tz = (x1 - x0) / long, (z1 - z0) / long
        ox, oz = tz, -tx
        F = lambda s, y, d: (x0 + tx * s + ox * d, y, z0 + tz * s + oz * d)  # noqa: E731
        # (Leaning out over you: its foot's further in than its top.)
        up, back_ = DECK + (0.85 if fascia is pale else 0.35), (0.9 if back > 2 else 0.0)
        k.poly(fascia, F(long, DECK - 1.0, -back_), F(0, DECK - 1.0, -back_), F(0, up, 0), F(long, up, 0))
        k.poly(fascia, F(0, up, 0), F(0, up, -0.4), F(long, up, -0.4), F(long, up, 0))
        k.poly(fascia, F(0, DECK, -0.4), F(long, DECK, -0.4), F(long, up, -0.4), F(0, up, -0.4))
        k.poly(pale, F(0, DECK - 1.0, -back_), F(long, DECK - 1.0, -back_), F(long, DECK - 1.0, -back), F(0, DECK - 1.0, -back))
        n = max(1, round(long / bay))
        for i in range(n):
            s0, s1 = long * i / n, long * (i + 1) / n
            one = (F(s1, 0, -back), F(s0, 0, -back), F(s0, DECK - 1.0, -back), F(s1, DECK - 1.0, -back))
            if skin is glass:
                sheet(glass, *one)
            else:
                skin.poly(*one)
            if back > 1:
                x, _, z = F(s0 + (0.5 if i == 0 else 0), 0, -back + 0.35)
                k.box(pale, (0.5, DECK - 1.0 - foot, 0.5), (x, foot, z))
        k.poly(pale, F(long, foot, -back + 0.02), F(0, foot, -back + 0.02), F(0, 0.02, -back + 0.02), F(long, 0.02, -back + 0.02))
    front((53.0, 69.3), (-22.0, 69.02), glass, 3.6)
    front((-22.0, 69.02), (-55.2, 68.9), brick, 1.2)
    front((-55.2, 68.9), (-55.2, 54.1), brick, 0.3)
    front((-55.2, 54.1), (-61.9, 54.1), brick, 0.3, blue)
    front((-61.9, 54.1), (-61.5, 10.5), glass, 1.9, blue)
    front((-61.5, 10.5), (-53.5, 10.5), brick, 0.3, blue)
    front((53.8, 50.2), (53.0, 69.3), brick, 0.5)
    front((39.4, 50.2), (53.8, 50.2), brick, 0.3)
    # The long blue awning by its corner, rounded.
    n = 7
    for i in range(n):
        a, b = math.pi / 2 * i / n, math.pi / 2 * (i + 1) / n
        p = lambda t: (69.1 + 3.0 * math.cos(t), 2.2 + 2.5 * math.sin(t))  # noqa: E731
        (z0, y0), (z1, y1) = p(a), p(b)
        k.poly(sky, (-54.0, y0, z0), (-30.0, y0, z0), (-30.0, y1, z1), (-54.0, y1, z1))
        for x, way in ((-54.0, -1), (-30.0, 1)):
            tri = ((x, 2.2, 69.1), (x, y0, z0), (x, y1, z1))
            k.poly(sky, *(tri if way > 0 else tri[::-1]))
            k.poly(sky, *(tri[::-1] if way > 0 else tri))
    # What stands on the hall's roof.
    for x, z in ((-46, 32), (20, 62), (-28, 60), (36, 57), (4, 64)):
        k.box(steel, (2.6, 1.5, 1.8), (x, DECK, z))
        k.box(trim, (2.0, 0.3, 1.2), (x, DECK + 1.5, z))
    k.turned(white, ((2.6, 0), (2.6, 2.3), (0.9, 2.6), (0.9, 3.3), (0.01, 3.7)), 16, (-51, DECK, 24))

    # The gallery hung along its south side: a swelling white belly, a run of windows, and a roof striped red and white.
    A0, A1 = 54.0, 126.0
    N = 36
    for i in range(N):
        a, b = A0 + (A1 - A0) * i / N, A0 + (A1 - A0) * (i + 1) / N
        for (r0, y0), (r1, y1), m in (((57.0, 8.6), (59.6, 8.3), white), ((59.6, 8.3), (61.2, 8.9), white), ((61.2, 8.9), (61.7, 10.0), white), ((61.7, 10.0), (61.5, 12.0), pane), ((61.5, 12.0), (61.9, 12.2), white), ((61.9, 12.2), (57.0, 13.6), red if i % 2 else white)):
            k.poly(m, at(b, r0, y0), at(a, r0, y0), at(a, r1, y1), at(b, r1, y1))
        k.pipe(white, [at(a, 61.75, 9.9), at(a, 61.6, 12.1)], 0.09, 4)
    for d, way in ((A0, 1), (A1, -1)):
        end = [at(d, r, y) for r, y in ((57.0, 8.6), (59.6, 8.3), (61.2, 8.9), (61.7, 10.0), (61.5, 12.0), (61.9, 12.2), (57.0, 13.6))]
        k.poly(white, *(end if way > 0 else end[::-1]))

    # Its lift, in a square white tower with a strip of windows, and the open stairs.
    def frame(deg, r):
        a = math.radians(deg)
        out, along = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
        return lambda s, y, d: (out[0] * (r + d) + along[0] * s, y, out[1] * (r + d) + along[1] * s)

    F = frame(62.0, 62.0)
    for p, q in (((-2, 0), (-2, 4)), ((-2, 4), (2, 4)), ((2, 4), (2, 0))):
        k.poly(white, F(p[0], DECK, p[1]), F(q[0], DECK, q[1]), F(q[0], 15.6, q[1]), F(p[0], 15.6, p[1]))
        k.poly(white, F(q[0], DECK, q[1]), F(p[0], DECK, p[1]), F(p[0], 15.6, p[1]), F(q[0], 15.6, q[1]))
    k.poly(white, F(-2, 15.6, 0), F(-2, 15.6, 4), F(2, 15.6, 4), F(2, 15.6, 0))
    k.poly(white, F(2, 15.6, 0), F(2, 15.6, 4), F(-2, 15.6, 4), F(-2, 15.6, 0))
    for j in range(5):
        y = DECK + 1 + j * 2.1
        for m in ((F(-0.8, y, 4.04), F(0.8, y, 4.04), F(0.8, y + 1.8, 4.04), F(-0.8, y + 1.8, 4.04)),):
            k.poly(pane, *m)
            k.poly(pane, *m[::-1])

    def stairs(deg, r, y0, y1, flights):
        """An open white stair going back and forth between four posts, a landing at each turn."""
        F = frame(deg, r)
        for s in (-3.0, 3.0):
            for d in (0.0, 2.6):
                k.pipe(white, [F(s, y0, d), F(s, y1 + 1.1, d)], 0.14, 5)
        for j in range(flights):
            a, b, d = y0 + (y1 - y0) * j / flights, y0 + (y1 - y0) * (j + 1) / flights, (0.65, 1.95)[j % 2]
            s0, s1 = (-1.9, 1.9) if j % 2 == 0 else (1.9, -1.9)
            for e in (-0.62, 0.62):
                k.pipe(white, [F(s0, a, d + e), F(s1, b, d + e)], 0.13, 4)
                k.pipe(white, [F(s0, a + 1.05, d + e), F(s1, b + 1.05, d + e)], 0.05, 4)
            for i in range(9):
                t = (i + 0.5) / 9
                k.poly(white, *[F(s0 + (s1 - s0) * t + u, a + (b - a) * t, d + e) for u, e in ((-0.2, -0.6), (-0.2, 0.6), (0.2, 0.6), (0.2, -0.6))])
                k.poly(white, *[F(s0 + (s1 - s0) * t + u, a + (b - a) * t, d + e) for u, e in ((0.2, -0.6), (0.2, 0.6), (-0.2, 0.6), (-0.2, -0.6))])
            e0, e1 = (1.9, 3.1) if j % 2 == 0 else (-3.1, -1.9)
            for y, turn in ((b, 1), (b - 0.18, -1)):
                q = [F(e0, y, 0), F(e0, y, 2.6), F(e1, y, 2.6), F(e1, y, 0)]
                k.poly(white, *(q if turn > 0 else q[::-1]))
            e = e1 if j % 2 == 0 else e0
            k.pipe(white, [F(e, b + 1.05, 0), F(e, b + 1.05, 2.6)], 0.05, 4)
    stairs(125.0, 62.2, DECK, 9.0, 3)
    stairs(53.0, 62.4, DECK, 9.0, 3)
    stairs(188.0, 57.6, 0.0, 8.0, 4)
    stairs(-8.0, 57.6, -8.2, 8.0, 7)
    stairs(-95.0, 57.6, -6.2, 8.0, 6)
    # A white tent's peak by the side door.
    for i in range(4):
        q = [(-3, -3), (3, -3), (3, 3), (-3, 3)]
        (a, b), (c, d) = q[i], q[(i + 1) % 4]
        for flip in (1, -1):
            t = [(-64 + a, 2.6, 4 + b), (-64, 5.0, 4), (-64 + c, 2.6, 4 + d)]
            k.poly(white, *t[::flip])
        k.pipe(steel, [(-64 + a, 0, 4 + b), (-64 + a, 2.6, 4 + b)], 0.06, 4)

    o = join([skin.solid("pc" + str(i)) for i, skin in enumerate((wall, lid, black, deck, glass, brick))] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.5, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 6, 22), 105, ((35, 24), (-25, 7)), 1000)
