"""Berlin's western palace for City Drive, as europe.py: Schloss Charlottenburg.
  python europe_prussia.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bronzes import horse, rider  # noqa: E402
from europe_flanders import wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_vienna import eaves, round_pane, urn  # noqa: E402
from europe_neva import spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated, upright  # noqa: E402
from mason import Kit, around, mix  # noqa: E402
from paris import facing, rail, statue  # noqa: E402


def charlottenburg():
    # x to the town (south), the gardens behind, z to the west; the domed tower at z = -0.8, everything mirrored about it.
    k = Kit()
    M = -0.8
    wall_, trim, foot = mat("cb_wall", 0xE9CB8E, 0.92), mat("cb_trim", 0xF3E6C8, 0.88), mat("cb_foot", 0xB9967A, 0.93)
    dark, face, hand = mat("cb_dark", 0x2F3735, 0.42, 0.2), mat("cb_face", 0x24445C, 0.6), mat("cb_gold", 0xD9A93C, 0.4, 0.5)
    red, slate = mat("cb_red", 0x8E4632, 0.9), mat("cb_slate", 0x6F4A3C, 0.9)
    copper, bronze, stone, iron = mat("cb_copper", 0x4E9C86, 0.75), mat("cb_bronze", 0x39483F, 0.55, 0.45), mat("cb_stone", 0xD8D2C2, 0.92), mat("cb_iron", 0x27302E, 0.6, 0.4)
    white = mat("cb_white", 0xEFEBDF, 0.85)
    G = lambda x, z0, z1, e: (facing(x, (z0 + z1) / 2, e, 0), (z1 - z0) / 2)  # noqa: E731
    H = 14.8

    def tall(F, half, n, posts=(), rough=True):
        """The great storeys: a rusticated foot, tall windows, small square ones over them, slim pilasters at the bays named."""
        wall(k, wall_, F, -half, half, 0, H, 0, 5)
        k.box(foot, (2 * half, 0.9, 0.3), (0, 0, 0.05), F)
        k.box(trim, (2 * half, 0.42, 0.4), (0, 5.1, 0.08), F)
        if rough:
            for y in (1.7, 2.6, 3.5, 4.4):
                k.box(trim, (2 * half, 0.1, 0.12), (0, y, 0.02), F)
        bay = 2 * half / n
        w = min(0.75, bay * 0.21)
        for i in range(n):
            s = -half + bay * (i + 0.5)
            pane(k, trim, dark, F, s, 1.2, w, 2.9, 0.2, 0.06, True, False)
            pane(k, trim, dark, F, s, 6.4, w, 3.7, 0.22)
            k.box(trim, (3.2 * w, 0.2, 0.36), (s, 10.45, 0.14), F)
            pane(k, trim, dark, F, s, 11.6, w, 1.0, 0.18, 0, True, False)
        for i in posts:
            s = max(-half + 0.45, min(half - 0.45, -half + bay * i))
            upright(k, trim, F, s, 5.5, H - 1.2, 0.85, 0, 0.3)
            k.box(trim, (1.2, 0.8, 0.6), (s, H - 1.4, 0.16), F)
        eaves(k, trim, F, half, H - 0.6, 1.3, 0.95)

    def crest(F, half, y, d=-0.3, step=0.8, each=7.5):
        rail(k, trim, F, -half, half, y, 1.15, d, step)
        for s in [-half + 0.3, half - 0.3] + spread(-half, half, each):
            k.box(trim, (0.75, 1.3, 0.55), (s, y, d), F)

    def low(F, half, n, eave=9.4, posts=0, doors=()):
        """The two-storey ranges: windows over windows, a string course, a cornice."""
        wall(k, wall_, F, -half, half, -1.2, eave, 0, 5)
        k.box(foot, (2 * half, 1.9, 0.26), (0, -1.2, 0.04), F)
        k.box(trim, (2 * half, 0.34, 0.3), (0, 4.9, 0.06), F)
        bay = 2 * half / n
        w = min(0.72, bay * 0.21)
        for i in range(n):
            s = -half + bay * (i + 0.5)
            if i in doors:
                arched(k, trim, F, s, 0, 4.2, w + 0.55, 0.07, 8)
                arched(k, dark, F, s, 0, 3.9, w + 0.25, 0.13, 8)
            else:
                pane(k, trim, dark, F, s, 1.3, w, 2.5, 0.2, 0.0, True, False)
            pane(k, trim, dark, F, s, 5.9, w, 2.3, 0.2)
        for i in range(posts):
            s = mix(-half + 0.45, half - 0.45, i / max(1, posts - 1))
            upright(k, trim, F, s, 0.7, eave - 0.6, 0.8, 0, 0.24)
        eaves(k, trim, F, half, eave - 0.3, 0.95, 0.7)

    def lucarne(x, y, z, ax, az, w=1.0):
        """A little window standing on a roof."""
        F = facing(x, z, ax, az)
        k.box(trim, (2 * w, 1.5, 2.6), (0, y, -1.3), F)
        k.poly(dark, F(-w * 0.55, y + 0.3, 0.05), F(w * 0.55, y + 0.3, 0.05), F(w * 0.55, y + 1.25, 0.05), F(-w * 0.55, y + 1.25, 0.05))
        k.box(red, (2.5 * w, 0.18, 2.9), (0, y + 1.5, -1.25), F)

    # ---- the garden range, 140 m long and as high all along, its two pairs of shallow projections carrying statues.
    B = -14.2
    for e in (-1, 1):
        for a, b, out, n, people in ((6.0, 25.0, 0, 5, 0), (25.0, 36.0, 0.6, 3, 4), (36.0, 59.0, 0, 6, 0), (59.0, 70.2, 0.6, 3, 4)):
            z0, z1 = sorted((M + e * a, M + e * b))
            F, half = G(B - out, z0, z1, -1)
            tall(F, half, n, range(n + 1) if people else ())
            crest(F, half, H + 0.35)
            for s in spread(-half, half, 2 * half / people) if people else ():
                x, _, z = F(s, 0, -0.3)
                statue(k, white, (x, H + 1.65, z), 2.3, triangles=150)
        # (Its end, and its back over the lower rooms towards the court.)
        z = M + e * 70.2
        F = facing((B - 0.6 - 4.2) / 2, z, 0, e)
        tall(F, (-4.2 - B + 0.6) / 2, 3)
        crest(F, (-4.2 - B + 0.6) / 2, H + 0.35)
        z0, z1 = sorted((M + e * 22.2, M + e * 70.2))
        F, half = G(-4.2, z0, z1, 1)
        wall(k, wall_, F, -half, half, 9, H, 0, 5)
        eaves(k, trim, F, half, H - 0.6, 1.0, 0.7)
        crest(F, half, H + 0.35)
        k.poly(slate, (B, H + 0.3, z0), (-4.2, H + 0.3, z0), (-4.2, H + 0.3, z1), (B, H + 0.3, z1))
        slated(k, red, B + 1.4, -5.4, z0 + 1, z1 - 1, H + 0.3, H + 1.5, 2, "z")
        # ---- the lower rooms on the court's side, their roof leaning on it.
        z0, z1 = sorted((M + e * 21.9, M + e * 37.6))
        F, half = G(2.2, z0, z1, 1)
        low(F, half, 5)
        k.poly(red, (2.7, 9.6, z0), (2.7, 9.6, z1), (-4.2, 13.9, z1), (-4.2, 13.9, z0))
        for s in (-0.45, 0.45):
            lucarne(0.6, 10.6, (z0 + z1) / 2 + s * half, 1, 0, 0.8)
        # ---- the arm round the court, and the pavilion at its end.
        a, b = M + e * 37.4, M + e * 48.4
        z0, z1 = sorted((a, b))
        for z, q in ((a, -e), (b, e)):
            low(facing(33, z, 0, q), 31, 17, doors=(8,))
        slated(k, red, 1.4, 66, z0 - 0.5, z1 + 0.5, 9.7, 14.4, 0, "x")
        k.poly(slate, (-4.2, 9.7, z0), (2, 9.7, z0), (2, 9.7, z1), (-4.2, 9.7, z1))
        for x in spread(4, 62, 9.5):
            lucarne(x, 10.7, a + e * 1.4, 0, -e, 0.75)
        for x in (15, 33, 51):
            k.box(trim, (1.6, 2.0, 0.9), (x, 13.6, (z0 + z1) / 2 + 1.0))
        far = M + e * 53.6
        p0, p1 = sorted((M + e * 36.6, far))
        F, half = G(74.0, p0, p1, 1)
        low(F, half, 5, 9.8, 6, (2,))
        for z, q in ((p0, -1), (p1, 1)):
            low(facing(69, z, 0, q), 5, 3, 9.8, 2)
        low(*G(64.0, *sorted((b, far)), -1), 1, 9.8)
        slated(k, red, 63.4, 74.6, p0 - 0.6, p1 + 0.6, 10.1, 15.2, 5.2, "z")
        # (A round gable on its front.)
        arc = [F(-3.4 * math.cos(math.pi * i / 8), 10.2 + 2.6 * math.sin(math.pi * i / 8), 0.3) for i in range(9)]
        k.poly(wall_, *arc)
        hoop(k, trim, lambda s, y, d, F=F: F(s, 10.2 + (y - 10.2) * 0.76, d), 0, 10.2, 3.4, 0.4, 0.1, 0.65, 10)
        k.grid(red, [[(p[0], p[1] + 0.2, p[2]) for p in arc], [(p[0] - 4.6, p[1] + 0.2, p[2]) for p in arc]])
        k.poly(dark, *[F(0.8 * math.cos(math.tau * i / 10), 11.4 + 0.7 * math.sin(math.tau * i / 10), 0.36) for i in range(10)])
        k.box(trim, (0.9, 2.2, 1.6), (68, 14.2, (p0 + p1) / 2 + 3.5))
        k.box(trim, (0.9, 2.2, 1.6), (68, 14.2, (p0 + p1) / 2 - 3.5))

    # ---- the middle block to the court: eleven bays, a balustrade, a red roof with an iron cresting behind it.
    for e in (-1, 1):
        z0, z1 = sorted((M + e * 7.3, M + e * 22.2))
        F, half = G(5.8, z0, z1, 1)
        tall(F, half, 4, range(5))
        crest(F, half, H + 0.35, each=3.8)
        F = facing(0.8, M + e * 22.2, 0, e)
        tall(F, 5.0, 2, range(3))
        crest(F, 5.0, H + 0.35)
        y0, y1 = H + 0.35, 19.2
        a, b = M + e * 5.5, M + e * 18.2
        ring = lambda x0, x1, zz, y: [(x0, y, a), (x0, y, zz), (x1, y, zz), (x1, y, a)]  # noqa: E731,B023
        k.grid(red, [ring(-11.4, 3.8, b, y0), ring(-9.6, 2.2, b - e * 1.6, y1)], angle=20)
        k.poly(slate, *ring(-9.6, 2.2, b - e * 1.6, y1))
        for x in (-9.4, 2.0):
            z0, z1 = sorted((a, b - e * 1.8))
            rail(k, iron, facing(x, (z0 + z1) / 2, 1, 0), -(z1 - z0) / 2, (z1 - z0) / 2, y1, 0.9, 0, 0.9)
    k.poly(slate, (-14, H + 0.3, M - 22.2), (5.6, H + 0.3, M - 22.2), (5.6, H + 0.3, M + 22.2), (-14, H + 0.3, M + 22.2))

    # ---- the porch under the tower: three doors, three tall round-headed windows between coupled columns, a pediment.
    P = 10.4
    F = facing(P, M, 1, 0)
    wall(k, wall_, F, -7.3, 7.3, 0, H, 0, 4)
    for e in (-1, 1):
        wall(k, wall_, facing((P + 5.8) / 2, M + e * 7.3, 0, e), -(P - 5.8) / 2, (P - 5.8) / 2, 0, H, 0, 5)
    k.box(foot, (14.8, 0.9, 0.35), (0, 0, 0.05), F)
    k.box(trim, (15.2, 0.5, 0.7), (0, 5.1, 0.2), F)
    for y in (1.7, 2.6, 3.5, 4.4):
        k.box(trim, (14.6, 0.1, 0.14), (0, y, 0.02), F)
    for s in (-4.2, 0, 4.2):
        arched(k, trim, F, s, 0, 4.5, 1.35, 0.1, 10)
        arched(k, dark, F, s, 0, 4.2, 1.05, 0.18, 10)
        round_pane(k, trim, dark, F, s, 6.0, 12.4, 1.25, 0.3)
        hoop(k, trim, F, s, 11.15, 1.6, 0.3, 0.05, 0.35, 10)
        k.box(trim, (0.5, 1.0, 0.4), (s, 12.5, 0.2), F)
    for s in (-6.6, -2.35, -1.85, 1.85, 2.35, 6.6):
        k.column(trim, F, s, 0.42, 5.6, H - 0.7, 0.42 if abs(s) > 3 else 0.32, 8)
    for s in (-5.9, 5.9):
        upright(k, trim, F, s, 5.6, H - 0.8, 0.5, 0, 0.3)
    eaves(k, trim, F, 7.4, H - 0.5, 1.3, 1.1)
    rise = 2.6
    k.poly(wall_, F(-7.4, H + 0.45, 0.35), F(7.4, H + 0.45, 0.35), F(0, H + 0.45 + rise, 0.35))
    for e in (-1, 1):
        k.grid(trim, [[F(e * 8.3, H + 0.45, d), F(e * 8.3, H + 0.95, d), F(0, H + 1.15 + rise, d)] for d in (1.2,)] + [[F(e * 8.3, H + 0.45, d), F(e * 8.3, H + 0.95, d), F(0, H + 1.15 + rise, d)] for d in (-3,)], angle=20)
        k.poly(trim, F(e * 8.3, H + 0.45, 1.2), F(e * 8.3, H + 0.95, 1.2), F(0, H + 1.15 + rise, 1.2), F(0, H + 0.5 + rise, 1.2))
    k.ball(trim, 0.85, F(0, H + 1.6, 0.35), (0.35, 1, 1.1), 8, 6)
    for e in (-1, 1):
        k.pipe(trim, [F(e * 0.9, H + 1.2, 0.5), F(e * 2.2, H + 1.0, 0.5), F(e * 3.6, H + 0.75, 0.45)], [0.36, 0.3, 0.12], 5)

    # ---- the tower: an eight-sided drum with a tall window in each side, four clocks, the green dome with its round windows, the lantern, Fortune.
    X, R = 2.2, 6.55
    D0, D1 = H + 0.3, 28.0
    for i in range(8):
        F = around(math.tau * i / 8, R, 0, X, M)
        half = R * math.tan(math.pi / 8)
        wall(k, wall_, F, -half, half, D0, D1, 0, 3)
        k.box(trim, (2 * half + 0.3, 0.5, 0.5), (0, 17.6, 0.05), F)
        round_pane(k, trim, dark, F, 0, 18.9, 24.0, 0.95, 0.28)
        hoop(k, trim, F, 0, 23.05, 1.25, 0.28, 0.05, 0.32, 8)
        for e in (-1, 1):
            upright(k, trim, F, e * (half - 0.5), 18.1, 25.0, 0.85, 0, 0.42)
            k.box(trim, (1.1, 0.75, 0.75), (e * (half - 0.5), 24.8, 0.22), F)
        k.cornice(trim, F, -half - 0.5, half + 0.5, [(0, 25.6), (0.5, 25.7), (0.95, 26.1), (0.95, 26.4), (0, 26.6)], False)
        if i % 2 == 0:
            clockface(k, face, hand, hand, F, 26.7, 1.0, 0.5)
            hoop(k, trim, F, 0, 26.6, 1.35, 0.4, 0.0, 0.8, 10)
        else:
            k.box(trim, (2.2, 0.9, 0.3), (0, 26.7, 0.1), F)
        k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, 27.7), (0.3, 27.8), (0.7, 28.2), (0.7, 28.5), (-0.5, 28.6)], False)
    curve = [(6.75, 28.5), (6.7, 30.2), (6.4, 31.8), (5.75, 33.3), (4.8, 34.5), (3.7, 35.4), (2.75, 36.0)]
    k.turned(copper, curve, 24, (X, 0, M), angle=50)
    for i in range(8):
        a = math.tau * i / 8
        F = around(a, 6.55, 0, X, M)
        y = 31.2
        rim = [(1.05 * math.cos(math.tau * j / 10), y + 1.25 * math.sin(math.tau * j / 10)) for j in range(10)]
        k.grid(copper, [[F(s * 1.35, y + (q - y) * 1.35, -0.6) for s, q in rim], [F(s * 1.35, y + (q - y) * 1.35, 0.55) for s, q in rim], [F(s, q, 0.55) for s, q in rim], [F(s, q, 0.3) for s, q in rim]], True, 30)
        k.poly(dark, *[F(s, q, 0.32) for s, q in rim])
        # (A gilt crown on each.)
        k.turned(hand, [(0.3, 0), (0.55, 0.3), (0.6, 0.55), (0.25, 0.95), (0.02, 1.2)], 6, F(0, y + 1.6, 0.1), angle=30)
        b = a + math.pi / 8
        k.pipe(copper, [(X + math.cos(b) * (r + 0.05), h, M + math.sin(b) * (r + 0.05)) for r, h in curve], 0.22, 4, caps=False)
    k.turned(hand, [(3.0, 35.8), (3.2, 36.0), (3.2, 36.3), (2.9, 36.5)], 16, (X, 0, M), angle=20)
    k.turned(copper, [(2.9, 36.4), (2.2, 36.6), (2.2, 37.2)], 16, (X, 0, M), angle=20)
    k.turned(dark, [(1.35, 37.1), (1.35, 40.6)], 8, (X, 0, M), angle=20)
    for i in range(8):
        F = around(math.tau * (i + 0.5) / 8, 1.85, 0, X, M)
        k.column(copper, F, 0, 0, 37.1, 40.6, 0.24, 6)
    k.turned(copper, [(2.0, 40.5), (2.35, 40.8), (2.35, 41.1), (1.9, 41.2), (1.6, 42.0), (0.8, 42.7), (0.45, 43.2), (0.6, 43.5), (0.25, 43.9)], 12, (X, 0, M), angle=35)
    k.ball(hand, 0.5, (X, 44.2, M), segs=8, rings=6)
    statue(k, hand, (X, 44.5, M), 4.1, turn=0, triangles=500)

    # ---- the round room to the garden: five faces with tall windows, its own balustrade.
    n, r = 5, 6.7
    for i in range(n):
        a = math.pi / 2 + math.pi * (i + 0.5) / n
        half = r * math.tan(math.pi / n / 2)
        F = around(a, r, 0, -13.4, M)
        wall(k, wall_, F, -half, half, 0, H + 0.8, 0, 4)
        k.box(foot, (2 * half + 0.1, 0.9, 0.3), (0, 0, 0.05), F)
        k.box(trim, (2 * half + 0.2, 0.42, 0.5), (0, 5.1, 0.1), F)
        arched(k, trim, F, 0, 0.2, 4.5, 1.2, 0.1, 10)
        arched(k, dark, F, 0, 0.2, 4.2, 0.95, 0.17, 10)
        round_pane(k, trim, dark, F, 0, 6.2, 11.8, 1.1, 0.3)
        hoop(k, trim, F, 0, 10.7, 1.4, 0.3, 0.05, 0.35, 10)
        for e in (-1, 1):
            upright(k, trim, F, e * (half - 0.35), 5.5, H - 0.6, 0.7, 0, 0.36)
            k.box(trim, (0.95, 0.8, 0.65), (e * (half - 0.35), H - 0.9, 0.18), F)
        k.cornice(trim, F, -half - 0.35, half + 0.35, [(0, H - 0.2), (0.3, H), (0.95, H + 0.4), (0.95, H + 0.7), (0, H + 0.9)], False)
        rail(k, trim, F, -half, half, H + 0.9, 1.15, -0.3, 0.75)
        x, _, z = F(half, 0, -0.3)
        urn(k, trim, x, H + 2.0, z, 1.3) if i < n - 1 else None
    k.poly(slate, *[(-13.4 + math.cos(a) * r, H + 0.8, M + math.sin(a) * r) for a in [math.pi / 2 + math.pi * i / n for i in range(n + 1)]])

    # ---- the New Wing to the east: two storeys under a long red roof, its middle set forward under a tall attic with statues.
    for (z0, z1, n), e in (((-133.6, -71.0, 17), 1), ((-222.8, -157.6, 18), 1)):
        for x, q in ((14.8, 1), (3.1, -1)):
            low(*G(x, z0, z1, q), n, 10.2)
        slated(k, red, 2.6, 15.3, z0, z1, 10.5, 15.0, 0, "z")
        for z in spread(z0, z1, 9.5):
            lucarne(13.4, 11.4, z, 1, 0, 0.75)
            lucarne(4.5, 11.4, z, -1, 0, 0.75)
        for z in spread(z0, z1, 20):
            k.box(trim, (0.9, 2.1, 1.8), (7.2, 14.0, z))
    low(facing(8.95, -222.8, 0, -1), 5.85, 3, 10.2)
    k.poly(wall_, (2.6, 10.4, -222.7), (15.3, 10.4, -222.7), (8.95, 15.0, -222.7))
    for x, q in ((16.0, 1), (1.9, -1)):
        F, half = G(x, -157.6, -133.6, q)
        low(F, half, 7, 11.4, 0, (2, 3, 4))
        for s in (-11.3, -8.3, -4.9, -1.65, 1.65, 4.9, 8.3, 11.3):
            k.column(trim, F, s, 0.35, 5.3, 10.9, 0.36, 7)
        crest(F, half, 12.2, each=4.8)
        for s in (-8.3, -4.9, -1.65, 1.65, 4.9, 8.3):
            px, _, z = F(s, 0, -0.3)
            urn(k, trim, px, 13.4, z, 1.4)
    for z, q in ((-157.6, -1), (-133.6, 1)):
        F = facing(8.95, z, 0, q)
        wall(k, wall_, F, -7.05, 7.05, 9, 11.4, 0, 5)
        eaves(k, trim, F, 7.05, 11.1, 0.95, 0.7)
        crest(F, 7.05, 12.2)
    slated(k, red, 3.0, 14.9, -156.6, -134.6, 12.2, 16.2, 4, "z")

    # ---- the Great Orangery to the west: one tall storey of round-headed windows, a pavilion in the middle.
    for z0, z1, n in ((69.6, 135.4, 17), (154.2, 221.8, 17)):
        for x, q in ((14.2, 1), (4.0, -1)):
            F, half = G(x, z0, z1, q)
            wall(k, wall_, F, -half, half, -1.2, 7.2, 0, 5)
            k.box(foot, (2 * half, 2.2, 0.26), (0, -1.2, 0.04), F)
            bay = 2 * half / n
            for i in range(n):
                s = -half + bay * (i + 0.5)
                round_pane(k, trim, dark, F, s, 1.5, 5.7, 0.95, 0.24)
                upright(k, trim, F, s + bay / 2 - 0.01, 1.0, 6.6, 0.5, 0, 0.18)
            eaves(k, trim, F, half, 6.9, 0.95, 0.7)
        slated(k, red, 3.4, 14.8, z0, z1, 7.4, 11.4, 0, "z")
    for x, q in ((16.0, 1), (2.7, -1)):
        F, half = G(x, 135.4, 154.2, q)
        wall(k, wall_, F, -half, half, -1.2, 9.4, 0, 5)
        k.box(foot, (2 * half, 2.2, 0.26), (0, -1.2, 0.04), F)
        for s in (-7.4, -3.7, 0, 3.7, 7.4):
            round_pane(k, trim, dark, F, s, 0.4 if not s else 1.5, 6.6, 1.05, 0.26)
        for s in (-9.0, -5.55, -1.85, 1.85, 5.55, 9.0):
            upright(k, trim, F, s, 1.0, 8.8, 0.7, 0, 0.28)
        eaves(k, trim, F, half, 9.1, 1.0, 0.8)
        crest(F, half, 9.9, each=3.7)
    for z, q in ((135.4, -1), (154.2, 1)):
        F = facing(9.35, z, 0, q)
        wall(k, wall_, F, -6.65, 6.65, 0, 9.4, 0, 5)
        eaves(k, trim, F, 6.65, 9.1, 1.0, 0.8)
        crest(F, 6.65, 9.9)
    slated(k, red, 3.8, 14.9, 136.6, 153, 9.9, 13.6, 4, "z")

    # ---- the court: the Great Elector on his horse; the railing in a bow, the gate between two guard houses with a swordsman on each.
    x = 44.0
    for y, w, l in ((0, 7.4, 9.0), (0.22, 6.4, 8.0), (0.44, 5.4, 7.0)):
        k.box(stone, (l, 0.24, w), (x, y, M))
    k.box(white, (4.4, 0.5, 2.7), (x, 0.66, M))
    k.box(white, (3.7, 2.2, 2.0), (x, 1.15, M))
    k.box(white, (4.4, 0.4, 2.7), (x, 3.3, M))
    for a, c in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        k.box(white, (1.3, 1.5, 1.0), (x + a * 2.3, 0.66, M + c * 1.6))
        k.pipe(bronze, [(x + a * 2.2, 2.2, M + c * 1.5), (x + a * 2.6, 2.7, M + c * 1.75), (x + a * 2.5, 3.2, M + c * 1.7)], [0.42, 0.34, 0.16], 6)
        k.pipe(bronze, [(x + a * 2.3, 2.3, M + c * 1.7), (x + a * 3.0, 2.4, M + c * 1.9), (x + a * 3.1, 1.5, M + c * 1.95)], [0.24, 0.2, 0.12], 5)
    horse(k, bronze, (x, 3.7, M), 0, 1.3)
    rider(k, bronze, (x, 3.7, M), 0, 1.3, arm=0.5)
    bow = [(74.3, 36.0), (78.5, 26.0), (81.5, 16.5), (82.6, 7.6)]
    for e in (-1, 1):
        for (x0, z0), (x1, z1) in zip(bow, bow[1:]):
            a, b = (x0, M + e * z0), (x1, M + e * z1)
            l = math.dist(a, b)
            ux, uz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
            F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, abs(uz), -ux * (1 if uz > 0 else -1))
            k.box(stone, (l, 0.55, 0.45), (0, 0, 0), F)
            for y in (0.75, 2.5):
                k.box(iron, (l, 0.09, 0.09), (0, y, 0), F)
            for i in range(round(l / 0.34)):
                s = -l / 2 + 0.34 * (i + 0.5)
                k.pipe(iron, [F(s, 0.55, 0), F(s, 3.05 + 0.18 * (i % 2), 0)], 0.035, 3, caps=False)
            k.box(stone, (0.8, 3.2, 0.8), (a[0], 0, a[1]))
            k.box(trim, (1.05, 0.3, 1.05), (a[0], 3.2, a[1]))
            urn(k, trim, a[0], 3.5, a[1], 1.0)
        z = M + e * 6.2
        k.box(wall_, (3.0, 3.7, 3.0), (82.6, 0, z))
        k.box(foot, (3.2, 0.6, 3.2), (82.6, 0, z))
        k.box(trim, (3.7, 0.35, 3.7), (82.6, 3.6, z))
        k.box(trim, (2.6, 0.6, 2.6), (82.6, 3.95, z))
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(82.6 + ax * 1.5, z + az * 1.5, ax, az)
            for s in (-1.2, 1.2):
                upright(k, trim, F, s, 0.6, 3.6, 0.5, 0, 0.16)
            k.poly(dark, *[F(0.42 * math.cos(math.tau * i / 10), 2.3 + 0.5 * math.sin(math.tau * i / 10), 0.05) for i in range(10)])
        # (The swordsman, lunging outward: a leg back, a leg bent, an arm flung up.)
        q = lambda s, y, d, z=z, e=e: (82.6 + d, 4.55 + y, z + e * s)  # noqa: E731
        k.pipe(trim, [q(-0.9, 0, 0), q(-0.45, 0.65, 0), q(0.05, 1.15, 0)], [0.09, 0.13, 0.19], 6)
        k.pipe(trim, [q(0.75, 0, 0.1), q(0.62, 0.55, 0.12), q(0.05, 1.12, 0.05)], [0.09, 0.13, 0.19], 6)
        k.pipe(trim, [q(0.0, 1.05, 0), q(0.25, 1.5, 0), q(0.5, 1.95, 0)], [0.21, 0.26, 0.24], 7)
        k.ball(trim, 0.17, q(0.68, 2.25, 0), segs=7, rings=5)
        k.pipe(trim, [q(0.48, 1.95, 0.1), q(0.95, 2.2, 0.15), q(1.4, 2.5, 0.15)], [0.11, 0.09, 0.06], 5)
        k.pipe(trim, [q(0.45, 1.9, -0.1), q(0.0, 1.75, -0.35), q(-0.45, 1.55, -0.3)], [0.11, 0.09, 0.06], 5)
    return k.node("charlottenburg", 6.0, 0.5, 12)


BUILD = {"charlottenburg": charlottenburg}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
