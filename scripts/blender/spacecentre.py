"""The planetarium and the Museum of Vancouver (Gerald Hamilton, 1968) for City Drive: the white roof like a woven cedar hat over a
ring of coffered concrete on flaring piers, the steel crab in its pool, the low museum in its screens of cast concrete, and the
little observatory by the drive.
  python spacecentre.py OUT planetarium [preview]    ( x east, z south, metres from 49.276256, -123.144447; heading 90 in icon-places.js )
Outlines are OpenStreetMap's, heights measured from photos looked at only; every picture on it is painted here."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.geometry import tessellate_polygon  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb, solid  # noqa: E402

TAU = math.tau
FRONT = math.radians(110)                                                              # the way the door and the crab look
FLOOR = 1.0
WINGS = [(-20.3, 2.0), (-35.0, 8.6), (-37.0, 4.3), (-40.5, 5.9), (-42.3, 2.2), (-47.0, 4.3), (-55.0, -12.6), (-50.4, -14.8), (-52.0, -18.2), (-48.3, -19.9), (-50.6, -24.9), (-34.0, -32.7), (-31.9, -28.2), (-28.2, -29.9), (-26.5, -26.3), (-22.6, -28.2), (-26.5, -36.6), (-11.9, -43.5), (-7.8, -34.9), (-3.5, -36.9), (-5.2, -40.4), (-1.7, -42.0), (-4.2, -47.2), (12.8, -55.2), (15.1, -50.4), (19.2, -52.4), (21.1, -48.4), (25.2, -50.3), (33.1, -33.5), (29.1, -31.7), (31.1, -27.5), (26.9, -25.5), (28.8, -21.6), (23.9, -19.3), (30.4, -5.6), (35.2, -7.9), (37.4, -3.2), (40.8, -4.8), (42.5, -1.3), (47.3, -3.6), (55.3, 13.4), (51.3, 15.3), (53.0, 18.9), (48.9, 20.8), (50.9, 24.7), (45.2, 27.8), (33.9, 33.1), (31.8, 28.7), (28.5, 30.2), (26.9, 26.8), (23.6, 28.3), (16.6, 13.5), (19.9, 9.4), (21.9, 1.3), (20.7, -6.9), (16.4, -14.0), (9.7, -18.9), (1.7, -20.9), (-6.4, -19.8), (-13.5, -15.7), (-18.5, -9.2), (-20.7, -1.1)]
COURT = [(1.5, -38.3), (16.1, -45.1), (22.9, -30.5), (8.4, -23.6)]
BLOCKS = [([(21.9, 8.5), (38.6, 0.7), (46.3, 17.2), (29.7, 25.0)], 9.4), ([(-47.0, -16.2), (-30.3, -24.1), (-22.5, -7.5), (-39.3, 0.4)], 8.9)]
OBSERVATORY = [(67.4, 75.1), (69.4, 77.3), (69.5, 78.8), (68.4, 81.8), (72.8, 90.7), (66.8, 93.4), (58.5, 92.6), (58.1, 91.9), (63.6, 76.3), (64.7, 75.3), (66.0, 74.9)]


def cast():
    """White cast concrete, a little streaked by the rain; 6 m."""
    N = 512
    rnd = np.random.default_rng(1968)
    c = np.ones((N, N, 3)) * rgb(0xe6e3da) * (1 + 0.035 * noise((N, N), 60, 60, rnd) + 0.02 * noise((N, N), 3, 3, rnd))[..., None]
    c += (rgb(0xa9a497) - c) * (0.30 * np.clip(noise((N, N), 140, 12, rnd) - 0.3, 0, 1))[..., None]
    return picture("sc_cast", np.clip(c, 0, 1), 0.85)


def screen():
    """The museum's walls: upright ribs of cast concrete that lean to and from each other, dark between; 2.4 m."""
    N = 512
    rnd = np.random.default_rng(12)
    y, x = np.mgrid[0:N, 0:N] / N
    w = 0.030 * np.abs(((y * 4) % 1) * 2 - 1)                                           # each rib's edge swings out and back
    u = (x * 8) % 1
    odd = ((x * 8).astype(int) % 2) * 2 - 1
    gap = np.abs(u - 0.5) < 0.10 + 7.0 * w * 0.8
    c = np.ones((N, N, 3)) * rgb(0xe3e0d6) * (1 + 0.10 * odd * (u - 0.5) + 0.03 * noise((N, N), 40, 40, rnd))[..., None]
    c[gap] = (rgb(0x8d897e) * (0.62 + 0.5 * y[gap] % 0.25)[..., None])
    c[((y * 4) % 1) < 0.02] *= 0.8
    return picture("sc_screen", np.clip(c, 0, 1), 0.9)


def panes(name, across, up, tint=0x35434a, frame=0x6f7472, curtain=0.0):
    """A stretch of glass between frames, the sky in its upper part."""
    H, W = 256, 512
    rnd = np.random.default_rng(len(name))
    y, x = np.mgrid[0:H, 0:W]
    pane = rnd.uniform(-1, 1, (up, across))[np.minimum(y * up // H, up - 1), np.minimum(x * across // W, across - 1)]
    c = np.ones((H, W, 3)) * rgb(tint) * (1.15 - 0.45 * y / H + 0.18 * pane + 0.15 * noise((H, W), 40, 60, rnd))[..., None]
    c += (rgb(0x86a0ac) - c) * (0.35 * np.clip(1 - 2.2 * y / H, 0, 1))[..., None]
    if curtain:
        c[pane > 1 - 2 * curtain] = (rgb(0x9b9484) * (0.75 + 0.25 * np.sin(x * 0.9)[..., None]))[pane > 1 - 2 * curtain]
    c[((x * across) % W < across * 5) | ((y * up) % H < up * 5)] = rgb(frame)
    return picture("sc_" + name, np.clip(c, 0, 1), 0.3)


def build(name):
    k = Painted()
    white, ribs, roof = Skin(cast(), 6.0), Skin(screen(), 2.4), mat("sc_roof", 0xf0efeb, 0.6)
    floor, flat, dark = mat("sc_paving", 0xa9a59b, 0.95), mat("sc_gravel", 0x9b978d, 0.95), mat("sc_shadow", 0x3a3b3a, 0.95)
    rail, water, steel, bright = mat("sc_rail", 0x2b2e30, 0.6, 0.2), mat("sc_water", 0x3f6a66, 0.12, 0.1), mat("sc_steel", 0x9fa5a8, 0.34, 0.45), mat("sc_steel_lit", 0xc9cdce, 0.3, 0.4)
    P = lambda a, r, y: (r * math.cos(a), y, r * math.sin(a))  # noqa: E731
    glass = {}

    def face(m, out, *q):
        """A flat face, turned to look along `out`."""
        a, b, c = (Vector(q[i]) for i in (0, 1, 2))
        k.poly(m, *(q if (b - a).cross(c - a).dot(Vector(out)) > 0 else q[::-1]))

    def ring(m, r0, y0, r1, y1, a0=0.0, a1=TAU, n=96, up=0.0, inward=False):
        """A band turned about the middle from ( r0, y0 ) to ( r1, y1 ), looking outward ( up: how far it looks up as well )."""
        for i in range(n):
            a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
            s = -1 if inward else 1
            c = (a + b) / 2
            face(m, (s * math.cos(c), up, s * math.sin(c)), P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), P(a, r1, y1))

    def glazed(kind, r, y0, y1, a0, a1, n, wide):
        """Glass round a curve, `wide` radians to a whole picture."""
        pts, at, faces = glass.setdefault(kind, ([], [], []))
        for i in range(n):
            a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
            j = len(pts)
            pts.extend((P(b, r, y0), P(a, r, y0), P(a, r, y1), P(b, r, y1)))
            u0, u1 = i * (a1 - a0) / n / wide, (i + 1) * (a1 - a0) / n / wide
            at.extend(((u1, 0), (u0, 0), (u0, 1), (u1, 1)))
            faces.append((j, j + 1, j + 2, j + 3))

    # ---- the hat: a sheet of concrete that sweeps up to a flaring collar, ribs running down it
    hat = [(21.9, 12.75), (21.9, 13.05), (19.0, 13.95), (16.0, 14.95), (13.0, 16.05), (10.0, 17.30), (8.0, 18.25), (6.4, 19.15), (5.1, 20.05), (4.1, 20.95), (3.4, 21.85), (3.0, 22.7), (2.9, 23.4), (3.05, 24.2), (3.35, 24.8), (3.75, 25.3), (3.75, 25.5), (3.45, 25.5), (3.0, 24.7), (0.0, 24.5)]
    k.turned(roof, hat, 96, angle=40)
    rows = hat[2:16]
    for i in range(48):
        a = TAU * i / 48
        first = 0 if i % 4 == 0 else 5 if i % 2 == 0 else 7
        k.pipe(roof, [P(a, r, y + 0.02) for r, y in rows[first:]], 0.13 if i % 4 == 0 else 0.10, 4)
    ring(white, 21.9, 12.75, 18.4, 13.0, up=-9)                                        # its underside
    # ---- the gallery under it: glass to the front, plain wall behind
    lit = math.radians(100)
    glazed("gallery", 19.2, 11.2, 12.95, FRONT - lit, FRONT + lit, 60, 0.62)
    ring(white, 19.2, 11.2, 19.2, 12.95, FRONT + lit, FRONT - lit + TAU, 45)
    ring(white, 20.95, 11.25, 19.2, 11.2, up=9)
    # ---- the ring of coffers: 64 of them, leaning out as they rise
    lean = lambda y: 19.75 + (y - 9.05) / 2.2 * 1.2  # noqa: E731
    n, y0, y1 = 64, 9.05, 11.25
    for i in range(n):
        a, b = TAU * i / n, TAU * (i + 1) / n
        c = (a + b) / 2
        w = (b - a) * 0.40
        outer = [P(a, lean(y0), y0), P(b, lean(y0), y0), P(b, lean(y1), y1), P(a, lean(y1), y1)]
        rim = [P(c - w, lean(9.25), 9.25), P(c + w, lean(9.25), 9.25), P(c + w, lean(10.45), 10.45), P(c - w, lean(10.45), 10.45)]
        deep = [P(c - w * 0.62, lean(9.7) - 0.75, 9.62), P(c + w * 0.62, lean(9.7) - 0.75, 9.62), P(c + w * 0.62, lean(10.2) - 0.75, 10.12), P(c - w * 0.62, lean(10.2) - 0.75, 10.12)]
        out = (math.cos(c), 0, math.sin(c))
        for q, r in ((outer, rim), (rim, deep)):
            for j in range(4):
                e = (j + 1) % 4
                face(white, out, q[j], q[e], r[e], r[j])
        face(white, out, *deep)
    # ---- its underside, dipping to the hall in the middle
    ring(white, 19.75, 9.05, 16.4, 8.35, up=-9)
    ring(white, 16.4, 8.35, 12.6, 7.3, up=-9)
    # ---- the hall: glass and doors to the front under a thin canopy, concrete round the rest
    door = math.radians(66)
    glazed("doors", 12.6, FLOOR, 7.3, FRONT - door, FRONT + door, 24, 0.80)
    ring(white, 12.6, -1.5, 12.6, 7.3, FRONT + door, FRONT - door + TAU, 60)
    k.turned(roof, [(12.6, 3.75), (15.0, 3.80), (15.0, 3.98), (12.6, 4.05)], 40, a0=FRONT - door, a1=FRONT + door)
    # ---- the piers: fins that stand out from the hall, an arch cut in each, their outer edge sweeping out under the ring
    arch = [(13.5 + 0.72 * (1 - math.cos(math.pi * j / 8)), 4.6 + 0.85 * math.sin(math.pi * j / 8)) for j in range(9)]
    sweep = [(16.2, -1.0), (16.2, 5.0), (16.35, 5.9), (16.8, 6.8), (17.5, 7.6), (18.4, 8.25), (19.4, 8.75), (19.7, 9.04)]
    for i in range(8):
        a = FRONT + math.radians(22.5 + 45 * i)
        d, t = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
        Q = lambda r, y, s: (d[0] * r + t[0] * s, y, d[1] * r + t[1] * s)  # noqa: E731
        for s in (-0.42, 0.42):
            side = (t[0] * s, 0, t[1] * s)
            for q in ([(12.5, -1.0), (13.5, -1.0), (13.5, 4.6), (12.5, 4.6)], [(14.94, -1.0), (16.2, -1.0), (16.2, 4.6), (14.94, 4.6)],
                      [(12.5, 4.6), *arch[:5], (arch[4][0], 7.75), (12.5, 7.28)], [*arch[4:], (16.2, 4.6), *sweep[1:], (16.4, 8.36), (arch[4][0], 7.75)]):
                p = [Vector(Q(r, y, s)) for r, y in q]
                for tri in tessellate_polygon([p]):
                    face(white, side, *[tuple(p[j]) for j in tri])
        for (r0, h0), (r1, h1) in zip(sweep, sweep[1:]):
            face(white, (d[0], -0.3, d[1]), Q(r0, h0, -0.42), Q(r0, h0, 0.42), Q(r1, h1, 0.42), Q(r1, h1, -0.42))
        for (r0, h0), (r1, h1) in zip([(13.5, -1.0), *arch], [*arch, (14.94, -1.0)]):
            m = ((r0 + r1) / 2 - 14.22, (h0 + h1) / 2 - 3.6)
            face(white, (-d[0] * m[0], -max(m[1], 0) if h0 >= 4.6 or h1 > 4.6 else 0, -d[1] * m[0]), Q(r0, h0, -0.42), Q(r0, h0, 0.42), Q(r1, h1, 0.42), Q(r1, h1, -0.42))
    # curved screens either side of the front
    for s in (-1, 1):
        a0, a1 = sorted((FRONT + s * math.radians(70), FRONT + s * math.radians(100)))
        ring(ribs, 17.2, 0.0, 17.2, 7.9, a0, a1, 14)
        ring(ribs, 16.95, 0.0, 16.95, 7.9, a0, a1, 14, inward=True)
        for a in (a0, a1):
            face(white, (-math.sin(a) * (1 if a == a1 else -1), 0, math.cos(a) * (1 if a == a1 else -1)), P(a, 16.95, 0), P(a, 17.2, 0), P(a, 17.2, 7.9), P(a, 16.95, 7.9))
    # ---- the floor, and the white parapet that bridges the pool before the doors
    half = math.radians(72)
    k.turned(floor, [(20.9, FLOOR - 0.35), (20.9, FLOOR), (0, FLOOR)], 48, a0=FRONT - math.radians(98), a1=FRONT + math.radians(98))
    near = math.radians(30)
    for a0, a1, m in ((FRONT - near, FRONT + near, 30),):
        k.turned(roof, [(20.85, 0.62), (21.15, 0.62), (21.15, 1.75), (20.85, 1.75), (20.85, 0.62)], m, a0=a0, a1=a1)
        k.pipe(rail, [P(a0 + (a1 - a0) * i / m, 20.98, 1.98) for i in range(m + 1)], 0.035, 5)
        for i in range(0, m + 1, 3):
            k.pipe(rail, [P(a0 + (a1 - a0) * i / m, 20.98, 1.74), P(a0 + (a1 - a0) * i / m, 20.98, 1.98)], 0.025, 4)
    for s in (-1, 1):                                                                  # a ramp either side of the pool
        a = FRONT + s * math.radians(35)
        a0, a1 = a - math.radians(4.4), a + math.radians(4.4)
        q = [P(a0, 20.8, FLOOR), P(a1, 20.8, FLOOR), P(a1, 28.5, 0.21), P(a0, 28.5, 0.21)]
        face(floor, (0, 1, 0), *q)
        for e, i, j in ((a0, 0, 3), (a1, 1, 2)):
            u, v = q[i], q[j]
            k.pipe(rail, [(u[0], u[1] + 0.95, u[2]), (v[0], v[1] + 0.95, v[2])], 0.03, 5)
            for f in (0.0, 0.33, 0.66, 1.0):
                p = [u[c] + (v[c] - u[c]) * f for c in range(3)]
                k.pipe(rail, [tuple(p), (p[0], p[1] + 0.95, p[2])], 0.025, 4)
            face(white, (-math.sin(e) * (1 if e == a1 else -1), 0, math.cos(e) * (1 if e == a1 else -1)), (u[0], -0.6, u[2]), (v[0], -0.6, v[2]), v, u)
    # ---- the pool: a slice of a ring, a low kerb round it, dark under the parapet
    p0, p1 = FRONT - near, FRONT + near
    k.turned(water, [(28.6, 0.54), (18.0, 0.54)], 30, a0=p0, a1=p1)
    ring(dark, 18.2, 0.0, 18.2, 0.95, p0, p1, 20)
    k.turned(floor, [(29.15, 0.0), (29.15, 0.74), (28.6, 0.74), (28.6, 0.1)], 30, a0=p0, a1=p1)
    for a in (p0, p1):
        F = (math.cos(a), math.sin(a))
        k.pipe(floor, [(F[0] * 20.9, 0.52, F[1] * 20.9), (F[0] * 28.9, 0.52, F[1] * 28.9)], 0.26, 4)
    # ---- the crab: bent plates of steel, its claws up and almost touching
    cr, bed = 24.9, 0.50
    C = lambda s, y, d: (math.cos(FRONT) * (cr + d) - math.sin(FRONT) * s, bed + y, math.sin(FRONT) * (cr + d) + math.cos(FRONT) * s)  # noqa: E731

    def plate(m, a, b, wide, fold=0.35, tip=0.15):
        """A long leaf of steel from a to b, folded along its middle."""
        a, b = Vector(a), Vector(b)
        v = (b - a).normalized()
        s = v.cross(Vector((0.13, 0.31, 0.94))).normalized()
        u = v.cross(s)
        mid = a + (b - a) * 0.35
        for e in (-1, 1):
            q = [a, mid + s * e * wide / 2 + u * wide * fold, b + s * e * wide * tip / 2, b]
            for w in (0, 1):
                o = u * (0.02 if w else -0.02)
                k.poly(m, *[tuple(p + o) for p in (q if (e > 0) == bool(w) else q[::-1])])
    for i in range(15):                                                                # its shell: leaves fanned out and up from the middle
        g = math.pi * (0.04 + 0.92 * i / 14)
        plate(bright if i % 3 else steel, C(0.35 * math.cos(g), 2.0, 0.1), C(1.95 * math.cos(g), 2.25 + 1.35 * math.sin(g), 0.15 + 0.25 * (i % 2)), 0.75)
        plate(steel if i % 2 else bright, C(0.2 * math.cos(g), 1.9, 0.5), C(1.35 * math.cos(g), 1.9 + 0.75 * math.sin(g), 0.95), 0.6)
        plate(steel, C(0.2 * math.cos(g), 1.9, -0.3), C(1.5 * math.cos(g), 2.0 + 0.9 * math.sin(g), -0.75), 0.7)
    k.ball(steel, 0.75, C(0, 1.95, 0), (1.4, 0.75, 1.0), 10, 6, 20)
    for s in (-1, 1):
        k.ball(bright, 0.17, C(s * 0.42, 1.55, 1.15), (1, 1, 1), 8, 6)
        for j in range(4):                                                             # four legs a side, each of two bent leaves
            d = -0.9 + 0.62 * j
            hip, knee, foot = C(s * 0.8, 1.85, d * 0.5), C(s * (2.15 - 0.12 * j), 2.0 - 0.22 * j, d * 1.25), C(s * (2.75 - 0.25 * j), -0.25, d * 1.75)
            k.pipe(steel, [hip, knee], 0.17, 4, 0.13, angle=20)
            k.pipe(bright, [knee, foot], 0.13, 4, 0.04, angle=20)
            plate(bright, hip, knee, 0.62)
            plate(steel, C(s * 1.5, 1.9 - 0.15 * j, d * 0.9), C(s * (2.75 - 0.12 * j), 1.45 - 0.2 * j, d * 1.45), 0.5)
        arm = [C(s * 0.7, 2.3, 0.2), C(s * 1.75, 3.05, 0.35), C(s * 2.35, 3.75, 0.4), C(s * 2.25, 4.75, 0.45)]
        k.pipe(steel, arm[:3], 0.26, 5, 0.34, angle=20)
        k.pipe(bright, arm[2:], 0.44, 6, 0.40, angle=20)
        k.pipe(steel, [arm[3], C(s * 1.45, 5.75, 0.5), C(s * 0.10, 6.35, 0.55)], 0.36, 4, 0.03, angle=20)
        k.pipe(bright, [C(s * 2.0, 4.8, 0.2), C(s * 1.3, 5.4, 0.1), C(s * 0.35, 5.95, 0.2)], 0.24, 4, 0.02, angle=20)
        for i in range(4):
            plate(bright if i % 2 else steel, arm[1], C(s * (2.9 - 0.35 * i), 3.1 + 0.32 * i, 0.9 - 0.4 * i), 0.7)
    # ---- the museum
    def mass(plan, top, foot, skin=ribs, holes=(), cap=0.75):
        rings = [plan, *holes]
        for r in rings:
            turn = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))
            for a, b in zip(r, r[1:] + r[:1]):
                L = math.hypot(b[0] - a[0], b[1] - a[1])
                out = Vector((b[1] - a[1], 0, a[0] - b[0])) / L * (1 if turn > 0 else -1) * (1 if r is plan else -1)
                if r is WINGS and max(math.hypot(*a), math.hypot(*b)) < 22.1:           # the side to the hall
                    face(white, out, (a[0], foot, a[1]), (b[0], foot, b[1]), (b[0], top, b[1]), (a[0], top, a[1]))
                    continue
                q = lambda f, y, d=0.0: (a[0] + (b[0] - a[0]) * f + out[0] * d, y, a[1] + (b[1] - a[1]) * f + out[2] * d)  # noqa: E731,B023
                face(white, out, q(0, foot), q(1, foot), q(1, 0.5), q(0, 0.5))
                face(skin, out, q(0, 0.5), q(1, 0.5), q(1, top - cap), q(0, top - cap))
                face(white, out, q(0, top - cap, 0.16), q(1, top - cap, 0.16), q(1, top + 0.25, 0.16), q(0, top + 0.25, 0.16))
                face(white, (0, -1, 0), q(0, top - cap), q(1, top - cap), q(1, top - cap, 0.16), q(0, top - cap, 0.16))
                face(white, (0, 1, 0), q(0, top + 0.25, -0.25), q(1, top + 0.25, -0.25), q(1, top + 0.25, 0.16), q(0, top + 0.25, 0.16))
                face(white, -out, q(0, top, -0.25), q(1, top, -0.25), q(1, top + 0.25, -0.25), q(0, top + 0.25, -0.25))
        flatly = [Vector((x, z, 0)) for r in rings for x, z in r]
        for tri in tessellate_polygon([[Vector((x, z, 0)) for x, z in r] for r in rings]):
            face(flat, (0, 1, 0), *[(flatly[j][0], top, flatly[j][1]) for j in tri])
    mass(WINGS, 7.2, -2.0, holes=(COURT,))
    for plan, top in BLOCKS:
        mass(plan, top, 7.0, white, cap=0.4)
    k.box(roof, (5.0, 1.6, 3.4), (12.0, 7.2, -28.0))
    k.box(flat, (3.2, 1.3, 3.2), (-20.0, 7.2, -31.0))
    face(floor, (0, 1, 0), *[(x, 0.05, z) for x, z in COURT])
    k.turned(flat, [(21.2, 7.18), (12.6, 7.18)], 60, a0=FRONT + math.radians(92), a1=FRONT - math.radians(92) + TAU)
    # ---- the observatory by the drive
    mass(OBSERVATORY, 3.9, -1.2)
    ox, oz = 62.4, 95.9
    k.turned(roof, [(5.0, -1.2), (5.0, 4.6)], 32, (ox, 0, oz))
    k.turned(roof, [(5.15, 4.5), (5.15, 4.85), (4.6, 4.85), *[(4.5 * math.cos(j * math.pi / 16), 4.85 + 4.5 * math.sin(j * math.pi / 16)) for j in range(9)]], 32, (ox, 0, oz), angle=40)
    for i in range(-1, 2, 2):                                                          # its shutter
        k.pipe(flat, [(ox + 4.55 * math.cos(j * math.pi / 16) * -0.42 + i * 0.75 * 0.91, 4.85 + 4.55 * math.sin(j * math.pi / 16), oz - 4.55 * math.cos(j * math.pi / 16) * 0.91 - i * 0.75 * 0.42 * -1) for j in range(1, 9)], 0.07, 4)
    # ---- benches and planters on the square, bowls of flowers
    k.turned(floor, [(35.0, -0.6), (35.0, 0.20), (28.4, 0.20)], 36, a0=FRONT - math.radians(41), a1=FRONT + math.radians(41))
    green, pots = mat("sc_leaf", 0x55742e, 0.9), mat("sc_pots", 0x9a958a, 0.95)
    blooms = [mat("sc_pink", 0xc2568a, 0.8), mat("sc_gold", 0xd9b233, 0.8)]
    for i, g in enumerate((-24, -8, 8, 24)):
        a = FRONT + math.radians(g)
        x, _, z = P(a, 31.2, 0)
        t = (-math.sin(a), math.cos(a))
        F = lambda s, y, d: (x + t[0] * s + math.cos(a) * d, y, z + t[1] * s + math.sin(a) * d)  # noqa: E731,B023
        k.box(rail, (2.6, 0.09, 0.5), (0, 0.55, 0), F)
        for s in (-1, 1):
            k.box(roof, (0.3, 0.42, 0.42), (s, 0.13, 0), F)
    for g in (-32, -16, 0, 16, 32):
        a = FRONT + math.radians(g)
        x, _, z = P(a, 31.2, 0)
        k.turned(pots, [(0.42, 0), (0.78, 0.35), (0.86, 0.72), (0.74, 0.72), (0.0, 0.62)], 14, (x, 0.15, z))
        for j in range(9):
            b = j * 2.4
            r = 0.16 * math.sqrt(j) * 1.35
            k.ball(green if j % 3 == 0 else blooms[j % 2], 0.21, (x + r * math.cos(b), 0.95 + 0.05 * (j % 3), z + r * math.sin(b)), (1, 0.8, 1), 6, 4)

    parts = [white.solid("cast"), ribs.solid("screens")]
    for kind, m in (("gallery", panes("gallery", 8, 1, curtain=0.18)), ("doors", panes("doors", 5, 4))):
        pts, at, faces = glass[kind]
        parts.append(solid(kind, pts, faces, m, lambda _, at=at: np.array(at, float), 20))
    parts.append(k.node("sc-kit", 0.01, 1.0, 1, ground=False))
    o = join(parts, name)
    shade(o, 4.0, 0.48, 24, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (-2, 8, 6), 46, [(-20, 4), (15, 24)], 900)
        look("/tmp/sf/prev/" + name + "-b", (-7, 4, 20), 18, [(-20, 5), (30, 6)], 900)
