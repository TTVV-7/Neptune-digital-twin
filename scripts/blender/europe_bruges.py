"""Bruges' tall church of Our Lady for City Drive, as europe.py.
  python europe_bruges.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import crocket, lancet, ogive, wall  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing, rail  # noqa: E402


def our_lady():
    # x west to the street front ( 36 to 40 ), z north: the tower stands at the church's north side ( z 15 to 30 ), its spire 115 m up.
    k = Kit()
    brick, buff, grey = mat("ol_brick", 0xB4926F, 0.95), mat("ol_buff", 0xC0A783, 0.95), mat("ol_grey", 0x8A877C, 0.95)
    spire, trim, slate = mat("ol_spire", 0x8C5E45, 0.95), mat("ol_trim", 0xCBBB9C, 0.92), mat("ol_slate", 0x51555A, 0.8)
    dark, red, lead = mat("ol_dark", 0x2C3033, 0.4, 0.1), mat("ol_red", 0x8E2B22, 0.8), mat("ol_lead", 0x6E7680, 0.7)

    def gable(F, m, s, half, y0, y1, d=0.0):
        """A gable wall's point, a coping up both edges."""
        n = 5
        for a in (-1, 1):
            k.grid(m, [[F(s + a * half * (1 - i / n), y0, d), F(s + a * half * (1 - i / n), mix(y0, y1, i / n), d)] for i in range(n + 1)], angle=20)
            k.grid(trim, [[F(s + a * (half + 0.3), y0 - 0.2, b), F(s, y1 + 0.5, b)] for b in (d + 0.25, d - 0.6)] + [[F(s + a * (half - 0.35), y0 - 0.2, d + 0.25), F(s, y1 - 0.25, d + 0.25)]][::-1], angle=20)

    # ---- the tower: a square with stepped buttresses at its corners, drawn in twice, a spire of brick with leaves up its edges.
    cx, cz, R = 1.3, 22.3, 7.0
    stages = [(0, 24, 7.0, 3.0), (24, 44, 6.8, 2.4), (44, 58, 6.6, 1.7), (58, 70, 6.4, 0.9)]
    for y0, y1, r, b in stages:
        for name, F, half in onto(cx - r, cx + r, cz - r, cz + r):
            wall(k, buff, F, -half, half, y0, y1, 0, 3.4)
            ledge(k, trim, F, -half, half, y1 - 0.5, 0.5, 0, 0.3)
            for e in (-1, 1):
                # A corner's buttress, sloped off where it steps back.
                s0, s1 = sorted((e * (half + 0.4), e * (half - 2.0)))
                k.grid(brick, [[F(s0, mix(y0, y1 - b, i / 5), 0), F(s0, mix(y0, y1 - b, i / 5), b), F(s1, mix(y0, y1 - b, i / 5), b), F(s1, mix(y0, y1 - b, i / 5), 0)] for i in range(6)], angle=20)
                k.grid(trim, [[F(s0, y1 - b, b + 0.12), F(s1, y1 - b, b + 0.12)], [F(s0, y1 + 0.4, 0), F(s1, y1 + 0.4, 0)]], angle=20)
                k.poly(brick, F(s0, y1 - b, 0), F(s0, y1 - b, b), F(s0, y1 + 0.3, 0))
                k.poly(brick, F(s1, y1 - b, 0), F(s1, y1 - b, b), F(s1, y1 + 0.3, 0))
    for name, F, half in onto(cx - 7.0, cx + 7.0, cz - 7.0, cz + 7.0):
        # Blind arches in tall rows, putlog holes, the belfry's three openings, the small arches under the parapet.
        lancet(k, trim, dark, F, 0, 3, 17, 2.4, 0.08, 0.4, 2, (9,))
        for s in (-3.2, 0, 3.2):
            for y0, y1, d in ((26, 41, -0.1), (45.5, 55.5, -0.32)):
                k.poly(brick, *ogive(F, s, y0, y1, 1.15, d + 0.02 + 0.06))
                k.grid(trim, [ogive(F, s, y0, y1, 1.15, d + 0.2), ogive(F, s, y0, y1 + 0.4, 1.4, d + 0.2)], angle=30)
            k.poly(dark, *ogive(F, s, 59.6, 66.6, 0.95, -0.5))
            k.grid(trim, [ogive(F, s, 59.6, 66.6, 0.95, -0.38), ogive(F, s, 59.6, 67.1, 1.3, -0.38)], angle=30)
            for y in (61, 62.4, 63.8):
                k.poly(brick, F(s - 0.95, y, -0.4), F(s + 0.95, y, -0.4), F(s + 0.95, y + 0.35, -0.3), F(s - 0.95, y + 0.35, -0.3))
            for y in (30, 35, 48.5, 52):
                k.box(dark, (0.4, 0.5, 0.1), (s - 1.6, y, -0.16 if y < 44 else -0.38), F)
        for i in range(7):
            s = mix(-5.0, 5.0, i / 6)
            k.poly(dark, *[F(s + 0.55 * math.cos(math.pi * j / 6), 68.2 + 0.6 * math.sin(math.pi * j / 6), -0.5) for j in range(7)], F(s - 0.55, 67.6, -0.5), F(s + 0.55, 67.6, -0.5))
    P = 6.4
    k.poly(lead, (cx - P, 70, cz - P), (cx + P, 70, cz - P), (cx + P, 70, cz + P), (cx - P, 70, cz + P))
    for name, F, half in onto(cx - 6.7, cx + 6.7, cz - 6.7, cz + 6.7):
        ledge(k, trim, F, -half, half, 69.7, 0.7, -0.3, 0.2)
        rail(k, trim, F, -4.6, 4.6, 70.4, 1.2, -0.2, 0.8)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = cx + a * 5.5, cz + b * 5.5
            k.turned(spire, [(1.35, 69.8), (1.35, 74), (1.35, 78.2), (1.6, 78.5), (1.45, 79)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            crocket(k, trim, x, 77.6, z, 1.0, 8.2, 5, 8, math.pi / 8)
    rings = [(5.1 * (1 - t) + 0.35 * t, mix(70, 111, t)) for t in (0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1)]
    k.turned(spire, rings, 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for j in range(8):
        g = TAU * j / 8 + math.pi / 8
        for t in spread(0.03, 0.97, 0.052):
            r, y = 5.1 * (1 - t) + 0.35 * t, mix(70, 111, t)
            k.ball(trim, 0.42 * (1 - 0.35 * t), (cx + math.cos(g) * (r + 0.15), y, cz + math.sin(g) * (r + 0.15)), (1, 0.8, 1), 5, 3)
    for j in range(4):
        F = facing(cx + math.cos(TAU * j / 4) * 4.1, cz + math.sin(TAU * j / 4) * 4.1, round(math.cos(TAU * j / 4)), round(math.sin(TAU * j / 4)))
        k.box(brick, (1.8, 3.6, 1.6), (0, 72, 0.1), F)
        k.poly(dark, *ogive(F, 0, 72.6, 75.2, 0.5, 0.96))
        k.add(trim, [F(-1.1, 75.6, 1.0), F(1.1, 75.6, 1.0), F(0, 78, 1.0), F(0, 78, -1.2), F(-1.1, 75.6, -1), F(1.1, 75.6, -1)], [(0, 1, 2), (0, 2, 3, 4), (1, 5, 3, 2)], 20)
    k.turned(trim, [(0.8, 110.2), (1.1, 110.8), (0.5, 111.6), (0.9, 112.3), (0.1, 113.2)], 8, (cx, 0, cz))
    k.pipe(dark, [(cx, 113, cz), (cx, 116.6, cz)], 0.09, 5)
    k.pipe(dark, [(cx - 0.8, 115.2, cz), (cx + 0.8, 115.2, cz)], 0.08, 5)

    # ---- the nave: high, narrow, a steep slate roof; two round turrets of grey stone at its front.
    N, E0, X = 21.0, -20.0, 35.4
    for e in (-1, 1):
        S = facing((E0 + X) / 2, e * 6.6, 0, e)
        half = (X - E0) / 2
        wall(k, brick, S, -half, half, 0, N, 0, 4)
        ledge(k, trim, S, -half, half, N - 0.6, 0.6, 0, 0.4)
        for s in spread(-half, half, 5.4):
            lancet(k, trim, dark, S, s, 14.8, 19.6, 1.5, 0.08, 0.25, 2)
    pitched(k, slate, E0, X - 0.3, -7.1, 7.1, N, 30.5)
    F = facing(X, 0, 1, 0)
    wall(k, grey, F, -6.6, 6.6, 0, N, 0, 3.3)
    gable(F, grey, 0, 6.6, N, 30.2)
    k.arch(grey, facing(X + 0.7, 0, 1, 0), -3.1, 3.1, 0, 8.4, 0, 1.9, 4.6, None, 0.6, 12, (0.5, 0.2), dark, False, trim)
    k.poly(trim, (X, 8.4, -3.1), (X + 0.7, 8.4, -3.1), (X + 0.7, 8.4, 3.1), (X, 8.4, 3.1))
    for s in (-2.6, 0, 2.6):
        lancet(k, trim, dark, F, s, 10.2, 17.4 + (1.2 if s == 0 else 0), 0.95, 0.08, 0.3, 0)
    for s in (-1.3, 1.3):
        lancet(k, trim, dark, F, s, 21.4, 25.4, 0.75, 0.08, 0.28, 0)
    for y in (9.3, 19.8):
        ledge(k, trim, F, -5, 5, y, 0.4, 0, 0.3)
    for e in (-1, 1):
        k.turned(grey, [(1.9, 0), (1.9, 7), (1.9, 9.2), (2.1, 9.4), (1.9, 9.8), (1.9, 16), (1.9, 22.2), (2.15, 22.6), (1.9, 23), (1.9, 28.4), (2.25, 28.9), (2.25, 29.3)], 16, (X - 0.3, 0, e * 6.2), angle=30)
        k.turned(slate, [(2.4, 29.2), (1.2, 32.6), (0.1, 36.2)], 16, (X - 0.3, 0, e * 6.2), angle=30)
        k.ball(trim, 0.35, (X - 0.3, 36.3, e * 6.2), (1, 1, 1), 6, 4)
        for j in range(16):
            g = TAU * j / 16
            k.box(trim, (0.3, 0.7, 0.25), (0, 27.6, 2.0), facing(X - 0.3, e * 6.2, math.cos(g), math.sin(g)))
        for y in (12, 18, 25):
            W = facing(X - 0.3 + 1.9, e * 6.2, 1, 0)
            k.poly(dark, W(-0.16, y, 0.06), W(0.16, y, 0.06), W(0.16, y + 1.6, 0.06), W(-0.16, y + 1.6, 0.06))

    # ---- the aisles, two a side, each with its own roof; the outer north one ends in a wall of rough grey stone.
    def aisle(x0, x1, z0, z1, eave, ridge, m, out, front=True, step=6.2):
        c, half = (x0 + x1) / 2, (x1 - x0) / 2
        S = facing(c, z1 if out > 0 else z0, 0, out)
        wall(k, m, S, -half, half, 0, eave, 0, 4)
        ledge(k, trim, S, -half, half, 2.6, 0.4, 0, 0.3)
        ledge(k, trim, S, -half, half, eave - 0.6, 0.6, 0, 0.45)
        gaps = list(spread(-half, half, step))
        w = gaps[1] - gaps[0] if len(gaps) > 1 else 2 * half
        for s in gaps:
            lancet(k, trim, dark, S, s, 4.4, eave - 1.5, min(1.9, w * 0.33), 0.08, 0.35, 2, (7.5,))
        for s in [g - w / 2 for g in gaps] + [half]:
            s = max(-half + 0.5, min(half - 0.5, s))
            k.grid(m, [[S(s - 0.5, y, 0), S(s - 0.5, y, d), S(s + 0.5, y, d), S(s + 0.5, y, 0)] for y, d in ((0, 1.5), (5, 1.5), (5.8, 1.0), (eave - 3, 1.0), (eave - 1.6, 0.05))], angle=20)
        pitched(k, slate, x0, x1 - (0.3 if front else 0), z0 - 0.4, z1 + 0.4, eave, ridge)
        for s in gaps[1::2]:
            # A little red hatch in the slates.
            q = 0.45
            at = S(s, mix(eave, ridge, q), -(z1 - z0) / 2 * q)
            H = facing(at[0], at[2], 0, out)
            k.box(red, (1.3, 1.3, 2.2), (0, at[1] - 0.3, -0.5), H)
            k.add(slate, [H(-0.95, at[1] + 0.9, 0.85), H(0.95, at[1] + 0.9, 0.85), H(0, at[1] + 1.9, 0.85), H(0, at[1] + 1.9, -2.2), H(-0.95, at[1] + 0.9, -1.6), H(0.95, at[1] + 0.9, -1.6)], [(0, 1, 2), (0, 2, 3, 4), (1, 5, 3, 2)], 20)

    aisle(9, 40.2, 12.4, 26.0, 13.6, 23.5, buff, 1)
    aisle(-22, 35.6, -26.2, -14.0, 13.0, 21.5, brick, -1)
    aisle(-20, -5.4, 12.4, 23.0, 12.6, 20.0, brick, 1, step=5.0)
    for x0, x1, z0, z1 in ((-20, 35.4, 6.6, 12.6), (-22, 35.4, -14.2, -6.6)):
        e = 1 if z0 > 0 else -1
        k.poly(slate, (x0, 14.4, e * 6.6), (x1, 14.4, e * 6.6), (x1, 12.8, e * max(abs(z0), abs(z1))), (x0, 12.8, e * max(abs(z0), abs(z1))))
        W = facing(x1, (z0 + z1) / 2, 1, 0)
        half = (z1 - z0) / 2
        wall(k, grey, W, -half, half, 0, 13.6, 0, 3)
        lancet(k, trim, dark, W, e * 0.8, 4, 11, 1.3, 0.08, 0.3, 1)
    W = facing(40.2, 19.2, 1, 0)
    wall(k, grey, W, -6.8, 6.8, 0, 13.6, 0, 3.4)
    gable(W, buff, 0, 6.8, 13.6, 24.0)
    k.poly(trim, *[W(1.8 * math.cos(math.pi * j / 10), 4.0 + 1.8 * math.sin(math.pi * j / 10), 0.08) for j in range(11)], W(-1.8, 0.2, 0.08), W(1.8, 0.2, 0.08))
    k.grid(grey, [[W(r * math.cos(math.pi * j / 10), 4.0 + r * math.sin(math.pi * j / 10), d) for j in range(11)] for r, d in ((1.8, 0.1), (1.9, 0.35), (2.4, 0.35), (2.5, 0))], angle=30)
    lancet(k, trim, dark, W, 0, 8.2, 12.4, 1.3, 0.08, 0.4, 0)
    for s in (-1.6, 1.6):
        lancet(k, buff, red, W, s, 15.4, 18.4, 0.55, 0.08, 0.25, 0)
    W = facing(35.6, -20.1, 1, 0)
    wall(k, brick, W, -6.1, 6.1, 0, 13.0, 0, 3)
    gable(W, brick, 0, 6.1, 13.0, 22.0)
    lancet(k, trim, dark, W, 0, 3.6, 12.0, 2.3, 0.08, 0.4, 3, (7,))
    lancet(k, trim, dark, W, 0, 14.8, 18.0, 0.7, 0.08, 0.25, 0)
    # Its transept to the south, by the porch.
    for x0, x1, z0, z1, eave, ridge in ((-21, -8, -34.0, -20, 14.5, 25.0),):
        S = facing((x0 + x1) / 2, z0, 0, -1)
        wall(k, brick, S, -6.5, 6.5, 0, eave, 0, 3.3)
        gable(S, brick, 0, 6.5, eave, ridge)
        lancet(k, trim, dark, S, 0, 4, 13.2, 2.4, 0.08, 0.4, 3, (8,))
        for x, a in ((x0, -1), (x1, 1)):
            wall(k, brick, facing(x, (z0 + z1) / 2, a, 0), -7, 7, 0, eave, 0, 3.5)
        pitched(k, slate, x0 - 0.4, x1 + 0.4, z0 + 0.3, z1 + 8, eave, ridge, "z")

    # ---- the choir's round end: an ambulatory with chapels, flying props, windows above.
    def end(r, sides=7):
        return [(E0 - r * math.sin(math.pi * j / sides) * 1.05, -r * math.cos(math.pi * j / sides)) for j in range(sides + 1)]

    high, low = end(6.6), end(15.2)
    for (p, q), y1, tall in [((a, b), N, True) for a, b in zip(high, high[1:])] + [((a, b), 11.0, False) for a, b in zip(low, low[1:])]:
        dx, dz = q[0] - p[0], q[1] - p[1]
        long = math.hypot(dx, dz)
        G = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -dz / long, dx / long)
        if (G(0, 0, 1)[0] - G(0, 0, 0)[0]) * ((p[0] + q[0]) / 2 - E0) + (G(0, 0, 1)[2] - G(0, 0, 0)[2]) * (p[1] + q[1]) / 2 < 0:
            G = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, dz / long, -dx / long)
        wall(k, brick, G, -long / 2, long / 2, 0, y1, 0, 3.4)
        ledge(k, trim, G, -long / 2, long / 2, y1 - 0.6, 0.6, 0, 0.35)
        if tall:
            lancet(k, trim, dark, G, 0, 13.4, 19.6, long * 0.32, 0.08, 0.22, 1)
        else:
            lancet(k, trim, dark, G, 0, 3.4, 9.8, long * 0.27, 0.08, 0.3, 2, (6,))
            for e in (-1, 1):
                k.box(brick, (0.9, 11.8, 1.4), (e * long / 2, 0, 0.5), G)
                crocket(k, trim, *G(e * long / 2, 11.6, 0.6), 0.42, 3.4, 3)
    for (a, b), (c, d) in zip(zip(high, high[1:]), zip(low, low[1:])):
        k.poly(slate, (a[0], 13.0, a[1]), (b[0], 13.0, b[1]), (d[0], 11.0, d[1]), (c[0], 11.0, c[1]))
        k.poly(slate, (a[0], N, a[1]), (b[0], N, b[1]), (E0 + 1, 30.5, 0))
    for a, c in list(zip(high, low))[1:-1]:
        k.pipe(trim, [(a[0], 18.2, a[1]), (mix(a[0], c[0], 0.5), 16.4, mix(a[1], c[1], 0.5)), (c[0], 12.4, c[1])], 0.35, 4)
    slated(k, slate, -22, -8, 7, 13, 12.6, 14, 0, "x")
    k.turned(lead, [(0.9, 30), (0.9, 33.5), (1.2, 33.8), (0.5, 36), (0.05, 39)], 8, (-12, 0, 0), angle=25)
    return k.node("bruges-our-lady", 7, 0.46)


BUILD = {"bruges-our-lady": our_lady}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
