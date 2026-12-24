"""Ghent for City Drive, as europe.py: the castle of the counts, the Belfry with its cloth hall, St Nicholas' church, St Bavo's cathedral.
  python europe_ghent.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import crocket, cube, lancet, ogive, wall  # noqa: E402
from europe_frankfurt import pitched, quoins  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_windsor import teeth  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated, upright  # noqa: E402
from mason import Kit, mix  # noqa: E402
from paris import disc, facing, rail  # noqa: E402

TAU = math.tau


def cone(k, m, x, y0, y1, z, r, n=12, eave=0.18):
    """A slate cap on a round turret, kicked out a little at its foot."""
    k.turned(m, [(r + eave, y0), (r * 0.8, y0 + (y1 - y0) * 0.16), (r * 0.42, y0 + (y1 - y0) * 0.55), (0.05, y1)], n, (x, 0, z), angle=30)


def buttress(k, m, F, s, w, steps):
    """A stepped buttress: [ ( top, how far out ) ] from the bottom up, each step sloped back to the next."""
    y = 0
    for i, (top, d) in enumerate(steps):
        up = steps[i + 1][1] if i + 1 < len(steps) else 0.0
        k.grid(m, [[F(s - w / 2, q, 0), F(s - w / 2, q, e), F(s + w / 2, q, e), F(s + w / 2, q, 0)] for q, e in ((y, d), (top, d), (top + (d - up) * 1.3, up + 0.01))], angle=20)
        y = top


def flier(k, m, F, s, y0, d0, y1, d1, w=0.5, h=0.9):
    """A flying buttress's bar from its pier up to the wall."""
    k.grid(m, [[F(s - w / 2, y, d), F(s + w / 2, y, d), F(s + w / 2, y + h, d), F(s - w / 2, y + h, d)] for y, d in ((y0, d0), (mix(y0, y1, 0.62), mix(d0, d1, 0.5)), (y1, d1))], True, 30)


def ring(cx, cz, r, n, a0, a1):
    """The sides of a round east end: ( frame, half its width, its two corners )."""
    pts = [(cx + r * math.cos(mix(a0, a1, i / n)), cz + r * math.sin(mix(a0, a1, i / n))) for i in range(n + 1)]
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        l = math.hypot(mx - cx, mz - cz)
        yield facing(mx, mz, (mx - cx) / l, (mz - cz) / l), math.dist((x0, z0), (x1, z1)) / 2, (x0, z0), (x1, z1)


def gravensteen():
    # heading 30: the gate faces the square at +z, the river runs along -z, the bridge most people come by is at -x.
    k = Kit()
    stone, old, pale = mat("gv_stone", 0x9A9B91, 0.96), mat("gv_old", 0x84857C, 0.97), mat("gv_pale", 0xAFAEA2, 0.94)
    dark, slate, cap = mat("gv_dark", 0x24292C, 0.7), mat("gv_slate", 0x5A5E62, 0.8, 0.1), mat("gv_cap", 0x51453E, 0.85)
    wood, gold, black, court = mat("gv_wood", 0x4A3C30, 0.9), mat("gv_flag", 0xE9C524, 0.8), mat("gv_black", 0x1E1F20, 0.85), mat("gv_court", 0x8F897D, 0.97)
    wallpts = [(-13, 38.5), (-22, 37.4), (-30, 33.6), (-36.6, 27), (-40, 18.4), (-40.6, 9.4), (-37, 0.6), (-32, -6.4), (-25.4, -12.6), (-17.6, -18), (-8.8, -23), (0.6, -26.2), (10.2, -27.2), (19, -24), (25.4, -16.8), (28.6, -7.6), (28.4, 2.2), (25.2, 11.6), (19.2, 19.8), (11.6, 26.6), (2.6, 31.6)]
    top, foot, thick = 9.6, -4.0, 1.9

    def slit(F, s, y, h=1.3, d=0.05, w=0.11):
        k.poly(dark, F(s - w, y, d), F(s + w, y, d), F(s + w, y + h, d), F(s - w, y + h, d))

    def turret(x, z, nx, nz, r=2.25, y1=14.0, capped=False, square=False):
        """A turret on its buttress: the buttress, the arches that carry it out, the drum, its battlements."""
        F = facing(x, z, nx, nz)
        w, d = r * 1.25, r * 0.95
        for a, b, e in ((-1, 0, -1), (0, 1, 0), (1, 0, 1)):
            pass
        k.grid(stone, [[F(-w / 2 * q, y, -0.2), F(-w / 2 * q, y, d * p), F(0, y, d * p), F(w / 2 * q, y, d * p), F(w / 2 * q, y, -0.2)] for y, q, p in ((foot, 1.25, 1.35), (0, 1.12, 1.15), (3.4, 1.0, 1.0), (y1 - 7.0, 1.0, 1.0))], angle=20)
        for e in (-1, 1):
            hoop(k, pale, F, e * (w / 2 + r * 0.3), y1 - 7.4, r * 0.3, 0.32, 0.0, d * 0.75, 6)
            arched(k, old, F, e * (w / 2 + r * 0.3), y1 - 8.0, y1 - 7.1, r * 0.3, 0.06, 6)
        c = F(0, 0, 0.35)
        base = y1 - 6.4
        if square:
            G = facing(c[0], c[2], nx, nz)
            H = r * 0.95
            for ax, az, half in ((nx, nz, H), (-nz, nx, H), (nz, -nx, H)):
                P = facing(c[0] + ax * H, c[2] + az * H, ax, az)
                wall(k, stone, P, -half, half, base, y1, 0, 3)
                k.poly(stone, P(-half, base, 0), P(half, base, 0), P(half * 0.6, base - 1.2, -H * 0.6), P(-half * 0.6, base - 1.2, -H * 0.6))
                teeth(k, stone, P, half, y1, 0.0, 1.1, 0.8, 1.25, 0.5)
                slit(P, 0, y1 - 3.4)
            k.poly(old, *[G(a * H, y1 - 0.1, b * H) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            return
        k.turned(stone, [(r * 0.55, base - 1.3), (r * 0.98, base - 0.2), (r, base), (r, base + 0.02), (r * 0.98, mix(base, y1, 0.5)), (r * 0.98, y1)], 14, c, angle=30)
        k.turned(pale, [(r * 0.98, base - 0.25), (r * 1.06, base - 0.1), (r * 1.06, base + 0.15), (r, base + 0.25)], 14, c, angle=30)
        a = math.atan2(nz, nx)
        for q in (-0.9, 0, 0.9):
            slit(facing(c[0] + r * math.cos(a + q), c[2] + r * math.sin(a + q), math.cos(a + q), math.sin(a + q)), 0, y1 - 3.0, 1.2, 0.06)
        if capped:
            k.turned(stone, [(r * 0.98, y1), (r * 1.0, y1 + 1.6)], 14, c, angle=30)
            cone(k, cap, c[0], y1 + 1.5, y1 + 5.4, c[2], r + 0.2, 14, 0.4)
            for q in (-1.1, -0.1, 0.9):
                G = facing(c[0] + r * math.cos(a + q), c[2] + r * math.sin(a + q), math.cos(a + q), math.sin(a + q))
                k.box(wood, (1.2, 0.9, 0.35), (0, y1 - 0.2, 0.05), G)
            return
        k.turned(old, [(0.01, y1 - 0.1), (r * 0.97, y1 - 0.1)], 14, c)
        n = 7
        for i in range(n):
            b = a + TAU * (i + 0.5) / n
            G = facing(c[0] + (r - 0.25) * math.cos(b), c[2] + (r - 0.25) * math.sin(b), math.cos(b), math.sin(b))
            k.box(stone, (r * 0.56, 1.3, 0.55), (0, y1 - 0.05, 0), G)

    middle = (-6, 5)
    for i, ((x0, z0), (x1, z1)) in enumerate(zip(wallpts, wallpts[1:])):
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        l = math.dist((x0, z0), (x1, z1))
        nx, nz = (z1 - z0) / l, -(x1 - x0) / l
        if nx * (mx - middle[0]) + nz * (mz - middle[1]) < 0:
            nx, nz = -nx, -nz
        F, half = facing(mx, mz, nx, nz), l / 2
        wall(k, stone, F, -half, half, foot, top, 0, 3.0)
        k.grid(old, [[F(s, top, 0), F(s, top, -thick), F(s, 0, -thick)] for s in (-half, half)], angle=20)
        teeth(k, stone, F, half, top, 0.0, 1.5, 0.9, 1.35, 0.55)
        # the plain buttress between two turrets, sloped right up.
        w = 0.62
        a, b = [F(q, foot, d) for q in (-w, w) for d in (0, 2.9)], [F(q, 7.2, 0) for q in (-w, w)]
        k.add(old if i % 3 else stone, a + b, [(1, 3, 5, 4), (0, 1, 4), (2, 5, 3)], 20)
        for s in (-half * 0.55, half * 0.55):
            slit(F, s, 6.4, 1.1)
    for i, (x, z) in enumerate(wallpts[1:], 1):
        (xa, za), (xb, zb) = wallpts[i - 1], wallpts[min(i + 1, len(wallpts) - 1)]
        l = math.dist((xa, za), (xb, zb))
        nx, nz = (zb - za) / l, -(xb - xa) / l
        if nx * (x - middle[0]) + nz * (z - middle[1]) < 0:
            nx, nz = -nx, -nz
        big = i == 6
        turret(x, z, nx, nz, 3.3 if big else 2.25, 13.6 if big else 13.8, big, i in (4, 9, 14, 17))
    k.poly(court, *[(x, 0.06, z) for x, z in wallpts])
    # ---- the gatehouse: a tall block in the wall, a walled passage, two eight-sided towers on the square.
    cube(k, stone, -13, -0.4, 29.5, 40, foot, 14.6, 3.2)
    for name, F, half in onto(-13, -0.4, 29.5, 40):
        teeth(k, stone, F, half, 14.6, 0.0, 1.4, 0.95, 1.4, 0.55)
        k.box(pale, (2 * half + 0.1, 0.35, 0.3), (0, 11.4, 0.05), F)
        for s in spread(-half, half, 3.6):
            arched(k, pale, F, s, 8.2, 10.8, 0.75, 0.05, 6)
            arched(k, dark, F, s, 8.5, 10.6, 0.5, 0.1, 6)
    cube(k, stone, -8.6, 1.4, 40, 54, foot, 8.6, 3.2)
    for name, F, half in onto(-8.6, 1.4, 40, 54):
        if name != "N":
            teeth(k, stone, F, half, 8.6, 0.0, 1.4, 0.95, 1.3, 0.55)
        if name in "EW":
            for s in (-4.4, 0.2, 4.8):
                buttress(k, old, F, s, 1.1, [(3.5, 1.3), (6.4, 0.7)])
    G = facing(-3.6, 54.6, 0, 1)
    k.box(stone, (7.4, 12.6, 1.4), (0, 0, -0.6), G)
    teeth(k, stone, G, 3.4, 12.6, 0.1, 1.2, 0.8, 1.3, 0.6)
    k.poly(pale, *ogive(G, 0, 0, 6.4, 2.35, 0.14))
    k.poly(old, *ogive(G, 0, 0, 5.9, 2.0, 0.2))
    k.poly(black, *ogive(G, 0, 0, 5.3, 1.65, 0.26))
    # the cross-shaped window over the gate, that told a crusader's castle.
    for w, h, y in ((0.32, 2.4, 7.8), (1.0, 0.62, 8.7)):
        k.poly(pale, G(-w - 0.2, y - 0.2, 0.15), G(w + 0.2, y - 0.2, 0.15), G(w + 0.2, y + h + 0.2, 0.15), G(-w - 0.2, y + h + 0.2, 0.15))
        k.poly(dark, G(-w, y, 0.2), G(w, y, 0.2), G(w, y + h, 0.2), G(-w, y + h, 0.2))
    for e in (-1, 1):
        x, _, z = G(e * 5.0, 0, -0.6)
        k.turned(stone, [(2.75, foot), (2.6, 0.0), (2.45, 1.2), (2.35, 5), (2.3, 10), (2.3, 10.05), (2.6, 10.9), (2.6, 14.6)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
        k.turned(pale, [(2.35, 9.6), (2.75, 10.6), (2.75, 11.0), (2.6, 11.1)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
        k.turned(old, [(0.01, 14.5), (2.5, 14.5)], 8, (x, 0, z), turn=math.pi / 8)
        for i in range(8):
            a = TAU * i / 8
            P = facing(x + 2.4 * math.cos(a), z + 2.4 * math.sin(a), math.cos(a), math.sin(a))
            k.box(stone, (1.15, 1.35, 0.5), (0, 14.55, -0.25), P)
            if i % 2 == 0:
                slit(P, 0, 4.0, 1.6, -0.12)
                slit(P, 0, 11.9, 1.3, 0.08)
    # ---- inside, turned 20 degrees to all that: the counts' house with its stepped gable on the river, and the great keep.
    mark = k.mark()
    # the house, along u -9 .. 14 at v -20 .. -11.
    u0, u1, v0, v1, eave, ridge = -9.2, 14.2, -20.0, -11.0, 17.2, 23.4
    for name, F, half in onto(u0, u1, v0, v1):
        wall(k, stone, F, -half, half, 0, eave, 0, 3.2)
        for y in (9.6, 12.6, 16.6):
            k.box(pale, (2 * half + 0.2, 0.3, 0.35), (0, y, 0.05), F)
        if name in "NS":
            for s in spread(-half + 0.5, half - 0.5, 4.4):
                for q in (-0.72, 0.72):
                    arched(k, pale, F, s + q, 13.4, 16.0, 0.72, 0.06, 8)
                    arched(k, dark, F, s + q, 13.5, 15.7, 0.5, 0.12, 8)
                hoop(k, old, F, s, 15.2, 1.55, 0.25, 0.0, 0.16, 10)
                arched(k, dark, F, s, 6.4, 8.6, 0.42, 0.08, 6)
                k.box(stone, (0.8, 9.6, 0.4), (s + 2.2, 0, 0.1), F)
        else:
            n = 7
            for i in range(n):
                q, y = half * (1 - i / n) + 0.35, eave + (ridge - eave + 0.5) * i / n
                k.box(stone, (2 * q, (ridge - eave) / n + 0.75, 0.7), (0, y, -0.3), F)
            for s, y in ((-2.0, 13.4), (0.0, 13.4), (2.0, 13.4), (0, 18.4)):
                arched(k, pale, F, s, y, y + 2.6, 0.75, 0.1, 8)
                arched(k, dark, F, s, y + 0.1, y + 2.3, 0.5, 0.16, 8)
    pitched(k, slate, u0 + 0.4, u1 - 0.4, v0 - 0.25, v1 + 0.25, eave, ridge)
    cube(k, old, 7.2, 13.6, v1, -1.8, 0, 15.2, 3.2)
    teeth(k, old, facing(13.6, -6.4, 1, 0), 4.6, 15.2, 0, 1.4, 1.0, 1.2)
    # the keep: 37 by 14, its buttresses joined by round arches high up, a turret on each corner.
    a0, a1, b0, b1, high = -20, 16.8, -2.0, 11.6, 24.4
    cube(k, stone, a0, a1, b0, b1, 0, high, 3.4)
    for name, F, half in onto(a0, a1, b0, b1):
        teeth(k, stone, F, half, high, 0.35, 1.7, 1.1, 1.5, 0.6)
        k.box(pale, (2 * half + 0.7, 0.4, 0.75), (0, high - 0.45, 0.0), F)
        bays = 7 if half > 10 else 3
        gap = 2 * half / bays
        for i in range(bays + 1):
            s = -half + gap * i
            upright(k, stone, F, max(-half + 0.55, min(half - 0.55, s)), 0, high - 0.5, 1.1, 0, 0.6)
        for i in range(bays):
            s = -half + gap * (i + 0.5)
            r = gap / 2 - 0.55
            hoop(k, stone, F, s, 18.6, r, 0.5, 0, 0.6, 8)
            for y, h in ((5.6, 1.8), (12.4, 2.2), (17.2, 2.6)):
                for q in ((-0.55, 0.55) if y > 12 else (0,)):
                    arched(k, pale, F, s + q, y - 0.12, y + h + 0.15, 0.52, 0.06, 6)
                    arched(k, dark, F, s + q, y, y + h, 0.36, 0.12, 6)
    for x, z, r, y1 in ((a0, b0 + 1.0, 1.9, 27.4), (a0, b1, 1.9, 27.4), (a1, b0, 1.9, 27.4), (a1, b1, 2.3, 31.6)):
        k.turned(stone, [(r * 0.6, 14.6), (r * 0.95, 16.2), (r, 16.4), (r, 21), (r, y1)], 12, (x, 0, z), angle=30)
        k.turned(pale, [(r, y1 - 1.0), (r + 0.25, y1 - 0.6), (r + 0.25, y1)], 12, (x, 0, z), angle=30)
        k.turned(old, [(0.01, y1 - 0.1), (r, y1 - 0.1)], 12, (x, 0, z))
        for i in range(6):
            a = TAU * i / 6
            k.box(stone, (r * 0.62, 1.4, 0.5), (0, y1, -0.1), facing(x + r * math.cos(a), z + r * math.sin(a), math.cos(a), math.sin(a)))
    # the annexe on the keep's town side.
    cube(k, stone, -5.2, 11.2, b1, 16.4, 0, 19.0, 3.4)
    for name, F, half in onto(-5.2, 11.2, b1, 16.4):
        if name != "N":
            teeth(k, stone, F, half, 19.0, 0.0, 1.5, 1.0, 1.35, 0.55)
            for s in spread(-half, half, 4.0):
                for y in (6.0, 13.0):
                    arched(k, pale, F, s, y, y + 2.4, 0.6, 0.06, 6)
                    arched(k, dark, F, s, y + 0.1, y + 2.2, 0.4, 0.12, 6)
    # the flag of the counts, gold with something black on it.
    k.pipe(black, [(a1, 31, b1), (a1, 38.4, b1)], 0.08, 5)
    k.grid(gold, [[(a1 - 0.1 - 3.0 * i / 5, y + 0.12 * math.sin(i * 1.4), b1 + 0.22 * math.sin(i * 1.7)) for i in range(6)] for y in (36.0, 38.1)], angle=60)
    for e in (-0.06, 0.06):
        k.poly(black, *[(a1 - 0.1 - 3.0 * u, y, b1 + 0.22 * math.sin(u * 8.5) + e) for u, y in ((0.3, 36.5), (0.5, 36.6), (0.62, 36.4), (0.6, 37.2), (0.46, 37.8), (0.34, 37.3))])
    ca, sa = math.cos(math.radians(20)), math.sin(math.radians(20))
    k.bent(mark, lambda x, y, z: (x * ca + z * sa, y, -x * sa + z * ca))
    return k.node("gravensteen", 6.0, 0.5, 12)


def belfort():
    # heading 128: x to St Bavo's square, z to the south-west; the hall runs off along -z before the tower.
    k = Kit()
    stone, warm, trim = mat("bf_stone", 0xC2B9A2, 0.93), mat("bf_warm", 0xCDBE98, 0.92), mat("bf_trim", 0xDED4B9, 0.88)
    grey, dark, frame = mat("bf_grey", 0xAAA392, 0.94), mat("bf_dark", 0x272C31, 0.4, 0.2), mat("bf_frame", 0x7C4A3C, 0.8)
    slate, gold, black = mat("bf_slate", 0x4A5058, 0.75, 0.15), mat("bf_gold", 0xD9A93A, 0.36, 0.7), mat("bf_black", 0x22262A, 0.8)
    hx, hz = 6.1, 7.4
    # ---- the tower's square shaft, stage by stage.
    stages = [(0, 17, 0.35), (17, 34, 0.2), (34, 47.2, 0.1), (47.2, 63.4, 0.0)]
    for y0, y1, out in stages:
        cube(k, stone if y0 > 20 else grey, -hx - out, hx + out, -hz - out, hz + out, y0, y1, 3.6, False)
        k.band(trim, [(-hx - out, -hz - out), (hx + out, -hz - out), (hx + out, hz + out), (-hx - out, hz + out)], [(0, y1 - 0.7), (0.25, y1 - 0.5), (0.45, y1 - 0.15), (0.45, y1), (-0.3, y1 + 0.35)])
    for name, F, half in onto(-hx, hx, -hz, hz):
        for e in (-1, 1):
            quoins(k, grey, F, e * half, 34, 47, -e, 1.5, 0.75, 0.13)
            # niches in the second stage, tall lights in the third.
            lancet(k, trim, grey, F, e * half * 0.48, 26.8, 32.6, 1.15, 0.26, 0.24, 1)
            lancet(k, trim, dark, F, e * half * 0.48, 36.4, 44.2, 1.0, 0.16, 0.3, 1, (39.4, 41.8))
        n = 9
        for i in range(n):
            s = mix(-half + 1.0, half - 1.0, i / (n - 1))
            k.box(trim, (0.4, 1.3, 0.8), (s, 46.2, 0.45), F)
        # the walk with its pierced parapet, under the dial.
        k.box(trim, (2 * half + 1.0, 0.4, 1.3), (0, 47.4, 0.4), F)
        rail(k, trim, F, -half + 1.4, half - 1.4, 47.8, 2.0, 0.85, 0.62)
        for s in spread(-half + 1.4, half - 1.4, 1.25):
            k.grid(trim, [disc(F, r, 0.9, s, 48.8, 8) for r in (0.42, 0.28)], True)
        # the dial, in a pointed recess.
        k.poly(trim, *ogive(F, 0, 51.0, 61.6, 3.3, 0.1))
        k.poly(black, *ogive(F, 0, 51.4, 61.0, 2.85, 0.16))
        k.grid(gold, [disc(F, q, d, 0, 55.4, 24) for q, d in ((2.75, 0.3), (2.75, 0.5), (2.2, 0.5), (2.2, 0.3))], True, 30)
        k.poly(black, *disc(F, 2.2, 0.32, 0, 55.4, 20))
        for i in range(12):
            a = TAU * i / 12
            k.poly(black, *[F(q * math.cos(a + t), 55.4 + q * math.sin(a + t), 0.54) for q, t in ((2.3, -0.05), (2.64, -0.05), (2.64, 0.05), (2.3, 0.05))])
            k.pipe(gold, [F(0.5 * math.cos(a), 55.4 + 0.5 * math.sin(a), 0.4), F(2.2 * math.cos(a), 55.4 + 2.2 * math.sin(a), 0.4)], 0.05, 3, caps=False)
        for a, l in ((0.7, 1.4), (-0.4, 2.0)):
            k.pipe(gold, [F(0, 55.4, 0.6), F(math.sin(a) * l, 55.4 + math.cos(a) * l, 0.6)], 0.11, 4)
        for e in (-1, 1):
            lancet(k, trim, dark, F, e * half * 0.62, 57.6, 60.4, 0.42, 0.1, 0.16, 0)
            k.poly(gold, *disc(F, 0.34, 0.12, e * half * 0.62, 52.8, 10))
        # the top parapet, pierced.
        k.box(trim, (2 * half + 0.5, 0.45, 0.9), (0, 63.4, 0.1), F)
        rail(k, trim, F, -half + 1.6, half - 1.6, 63.8, 1.9, 0.25, 0.7)
    # the four corner turrets, eight-sided, with spires of slate and gold.
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * (hx - 0.1), b * (hz - 0.1)
            k.turned(stone, [(0.7, 45.6), (1.75, 47.4), (1.75, 52), (1.75, 57), (1.75, 63.0), (1.75, 66.4)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            for y in (52.0, 58.4, 63.4):
                k.turned(trim, [(1.75, y), (2.0, y + 0.2), (2.0, y + 0.5), (1.75, y + 0.65)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            k.turned(trim, [(1.75, 65.8), (2.2, 66.4), (2.2, 67.0), (1.4, 67.1)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            for i in range(8):
                c = TAU * i / 8
                G = facing(x + 1.95 * math.cos(c), z + 1.95 * math.sin(c), math.cos(c), math.sin(c))
                k.box(trim, (0.75, 0.9, 0.3), (0, 67.0, 0), G)
                if i % 2 == 0:
                    k.poly(dark, *ogive(facing(x + 1.62 * math.cos(c), z + 1.62 * math.sin(c), math.cos(c), math.sin(c)), 0, 60, 62.6, 0.24, 0.06, 2))
            k.turned(slate, [(1.5, 67.0), (1.1, 69.2), (0.5, 73.0), (0.12, 75.6)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            for i in range(4):
                c = TAU * i / 4
                k.pipe(gold, [(x + 1.12 * math.cos(c), 69.2, z + 1.12 * math.sin(c)), (x + 0.52 * math.cos(c), 73.0, z + 0.52 * math.sin(c)), (x + 0.12 * math.cos(c), 75.6, z + 0.12 * math.sin(c))], 0.08, 3, caps=False)
            k.pipe(gold, [(x, 75.4, z), (x, 78.4, z)], 0.07, 4)
            k.ball(gold, 0.24, (x, 76.2, z), segs=6, rings=4)
            k.poly(gold, (x, 77.4, z), (x + 0.9, 77.7, z + 0.2), (x + 0.8, 78.2, z + 0.2), (x, 78.1, z))
    # ---- the spire: slate drawn in to an iron lantern, then gilt openwork, and the dragon.
    prof = [(1.0, 64.0), (0.93, 65.4), (0.7, 68.6), (0.52, 72.0), (0.42, 75.4), (0.38, 77.0)]
    for (q0, y0), (q1, y1) in zip(prof, prof[1:]):
        c0, c1 = [[(sx * (hx - 0.9) * q, y, sz * (hz - 0.9) * q) for sx, sz in ((-1, -0.55), (-0.55, -1), (0.55, -1), (1, -0.55), (1, 0.55), (0.55, 1), (-0.55, 1), (-1, 0.55))] for q, y in ((q0, y0), (q1, y1))]
        k.grid(slate, [c0, c1], True, 20)
        for p, q in zip(c0, c1):
            k.pipe(gold if y0 > 71 else trim, [p, q], 0.1, 3, caps=False)
    for name, F, half in onto(-3.4, 3.4, -4.0, 4.0):
        for y, d, s in ((67.4, 0.55, 0), (70.6, -0.55, 0)):
            k.box(slate, (1.5, 1.7, 1.6), (s, y, d - 0.6), F)
            k.poly(gold, F(-0.95, y + 1.7, d + 0.25), F(0.95, y + 1.7, d + 0.25), F(0, y + 3.0, d + 0.25))
            k.poly(dark, F(-0.45, y + 0.3, d + 0.24), F(0.45, y + 0.3, d + 0.24), F(0.45, y + 1.4, d + 0.24), F(-0.45, y + 1.4, d + 0.24))
    k.turned(black, [(2.3, 76.8), (2.6, 77.1), (2.6, 77.5), (2.2, 77.6)], 8, angle=20, turn=math.pi / 8)
    k.turned(black, [(1.2, 77.5), (1.2, 81.0)], 8, turn=math.pi / 8)
    for i in range(8):
        c = TAU * (i + 0.5) / 8
        k.pipe(black, [(2.0 * math.cos(c), 77.5, 2.0 * math.sin(c)), (1.8 * math.cos(c), 81.2, 1.8 * math.sin(c))], 0.16, 4, caps=False)
        k.pipe(gold, [(2.45 * math.cos(c), 77.5, 2.45 * math.sin(c)), (2.45 * math.cos(c), 79.0, 2.45 * math.sin(c))], 0.09, 3)
        k.pipe(gold, [(2.2 * math.cos(c), 81.4, 2.2 * math.sin(c)), (2.0 * math.cos(c), 83.6, 2.0 * math.sin(c))], 0.12, 3)
        k.pipe(gold, [(1.7 * math.cos(c), 81.6, 1.7 * math.sin(c)), (1.1 * math.cos(c), 85.4, 1.1 * math.sin(c)), (0.25 * math.cos(c), 91.4, 0.25 * math.sin(c))], 0.12, 4, caps=False)
    k.turned(gold, [(1.9, 81.0), (2.35, 81.3), (2.35, 81.7), (1.7, 81.8)], 8, angle=20, turn=math.pi / 8)
    k.turned(slate, [(1.35, 81.8), (0.75, 85.4), (0.14, 91.2)], 8, angle=20, turn=math.pi / 8)
    for y, r in ((85.4, 1.15), (88.2, 0.75)):
        k.turned(gold, [(r - 0.1, y - 0.15), (r + 0.3, y), (r - 0.1, y + 0.2)], 8, angle=20, turn=math.pi / 8)
    k.ball(gold, 0.42, (0, 91.6, 0), segs=8, rings=6)
    # the dragon: a body with a neck and a curled tail, two wings, standing on the ball.
    k.pipe(gold, [(-2.0, 93.0, 0), (-1.5, 92.6, 0), (-0.7, 92.7, 0), (0.1, 92.9, 0), (0.8, 93.2, 0), (1.2, 93.9, 0), (1.5, 94.3, 0), (2.0, 94.2, 0)], [0.05, 0.12, 0.22, 0.34, 0.3, 0.17, 0.19, 0.06], 7)
    k.pipe(gold, [(-2.0, 93.0, 0), (-2.2, 93.5, 0), (-1.9, 93.8, 0), (-1.7, 93.5, 0)], 0.07, 4)
    k.pipe(gold, [(0.1, 91.9, 0), (0.1, 92.8, 0)], 0.12, 4)
    for e in (-1, 1):
        k.poly(gold, (0.6, 93.2, e * 0.2), (0.3, 94.9, e * 1.3), (-0.4, 94.3, e * 1.5), (-0.9, 93.8, e * 1.2), (-0.5, 93.0, e * 0.2))
    # ---- the cloth hall, eleven bays of paired windows under pointed arches, stepped dormers, a turret on each corner.
    x0, x1, z0, z1, eave, ridge = 6.4, 18.9, -34.4, 7.9, 12.6, 22.4
    cube(k, warm, x0, x1, z0, z1, 0, eave, 3.4, False)
    for name, F, half in onto(x0, x1, z0, z1):
        n = 11 if half > 10 else 3
        gap = (2 * half - 1.6) / n
        k.box(warm, (2 * half + 0.4, 1.3, 0.55), (0, 0, 0.1), F)
        k.box(trim, (2 * half + 0.3, 0.3, 0.5), (0, 7.6, 0.1), F)
        k.box(trim, (2 * half + 0.5, 0.4, 0.8), (0, eave - 0.4, 0.15), F)
        for i in range(n + 1):
            s = -half + 0.8 + gap * i
            upright(k, trim, F, s, 0, eave - 0.3, 0.55, 0, 0.42)
            crocket(k, trim, *F(s, eave - 0.1, 0.35), 0.2, 2.3, 1)
        for i in range(n):
            s = -half + 0.8 + gap * (i + 0.5)
            k.poly(trim, *ogive(F, s, 1.7, 7.2, gap * 0.42, 0.06))
            k.poly(warm, *ogive(F, s, 1.7, 6.9, gap * 0.36, 0.1))
            for q in (-0.62, 0.62):
                for a, b in ((2.0, 3.4), (3.6, 4.9)):
                    k.poly(frame, F(s + q - 0.5, a, 0.13), F(s + q + 0.5, a, 0.13), F(s + q + 0.5, b, 0.13), F(s + q - 0.5, b, 0.13))
                    k.poly(dark, F(s + q - 0.36, a + 0.14, 0.17), F(s + q + 0.36, a + 0.14, 0.17), F(s + q + 0.36, b - 0.14, 0.17), F(s + q - 0.36, b - 0.14, 0.17))
                for a, b in ((8.3, 9.6), (9.8, 11.0)):
                    k.poly(frame, F(s + q - 0.5, a, 0.06), F(s + q + 0.5, a, 0.06), F(s + q + 0.5, b, 0.06), F(s + q - 0.5, b, 0.06))
                    k.poly(dark, F(s + q - 0.36, a + 0.14, 0.1), F(s + q + 0.36, a + 0.14, 0.1), F(s + q + 0.36, b - 0.14, 0.1), F(s + q - 0.36, b - 0.14, 0.1))
            k.poly(grey, *disc(F, 0.42, 0.14, s, 5.8, 8))
            ledge_w = gap * 0.44
            k.box(trim, (2 * ledge_w, 0.22, 0.25), (s, 11.2, 0.08), F)
            if half > 10:
                # a dormer with a stepped gable.
                for j, w in enumerate((1.25, 1.25, 1.0, 0.7, 0.4)):
                    y = eave + (0 if j == 0 else 1.7 + 0.55 * (j - 1))
                    k.box(trim if j % 2 == 0 else warm, (2 * w, 1.7 if j == 0 else 0.56, 0.4 if j else 2.6), (s, y, -0.2 if j else -1.2), F)
                k.poly(frame, F(s - 0.6, eave + 0.35, 0.12), F(s + 0.6, eave + 0.35, 0.12), F(s + 0.6, eave + 1.8, 0.12), F(s - 0.6, eave + 1.8, 0.12))
                k.poly(dark, F(s - 0.45, eave + 0.48, 0.16), F(s + 0.45, eave + 0.48, 0.16), F(s + 0.45, eave + 1.66, 0.16), F(s - 0.45, eave + 1.66, 0.16))
                if i % 2 == 0:
                    # small ones high in the roof.
                    k.box(frame, (0.7, 0.9, 1.4), (s + gap / 2, 17.6, -3.6), F)
                    k.box(slate, (1.0, 0.25, 1.7), (s + gap / 2, 18.5, -3.6), F)
    for name, F, half in onto(x0, x1, z0, z1):
        if name in "NS":
            n = 9
            for i in range(n):
                q, y = half * (1 - i / n) + 0.3, eave + (ridge - eave) * i / n
                k.box(warm, (2 * q, (ridge - eave) / n + 0.6, 0.6), (0, y, -0.25), F)
            for s, y in ((-2.0, 13.6), (2.0, 13.6), (0, 17.0)):
                pane(k, trim, dark, F, s, y, 0.55, 1.7, 0.18, 0.08)
    pitched(k, slate, x0 - 0.1, x1 + 0.1, z0 + 0.4, z1 - 0.4, eave - 0.05, ridge, along="z")
    k.box(trim, (0.5, 0.3, z1 - z0 - 0.8), ((x0 + x1) / 2, ridge - 0.1, (z0 + z1) / 2))
    for x in (x0, x1):
        for z in (z0, z1):
            k.turned(warm, [(0.95, 0), (0.95, 7.6), (0.95, 14.6)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            for y in (7.5, 12.2, 14.4):
                k.turned(trim, [(0.95, y), (1.2, y + 0.2), (1.2, y + 0.45), (0.95, y + 0.6)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            k.turned(trim, [(0.95, 14.9), (0.95, 16.6), (1.15, 16.8), (0.75, 17.1), (0.1, 23.0)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            for y, r in ((18.4, 0.7), (19.8, 0.52), (21.2, 0.34)):
                k.turned(trim, [(r - 0.1, y), (r + 0.14, y + 0.1), (r - 0.1, y + 0.25)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            k.pipe(gold, [(x, 22.8, z), (x, 24.0, z)], 0.05, 3)
    # the pointed doorway in the hall's end, up some steps.
    F = facing(x1, -13.2, 1, 0)
    k.poly(black, *ogive(F, 0, 0, 4.6, 1.2, 0.5))
    k.grid(trim, [ogive(F, 0, 0, 4.6, 1.2, 0.52), ogive(F, 0, 0, 5.2, 1.6, 0.52)], angle=30)
    return k.node("belfort-ghent", 6.0, 0.5, 12)


def st_nicholas():
    # heading 279: x to the west front, z to the north; the tower stands over the crossing at x = 1.
    k = Kit()
    stone, warm, trim = mat("sn_stone", 0x958B7D, 0.95), mat("sn_warm", 0xA2937E, 0.94), mat("sn_trim", 0xB6A993, 0.9)
    dark, slate, gilt = mat("sn_dark", 0x2A3037, 0.4, 0.2), mat("sn_slate", 0x5B6068, 0.78, 0.12), mat("sn_gilt", 0xB98F4A, 0.6, 0.3)
    iron = mat("sn_iron", 0x25282B, 0.7)

    def shaft(x, z, r, y0, y1, tip, n=10, bands=(), slim=True):
        """A round turret with little columns up it, bands round it and a slate cap."""
        k.turned(stone, [(r, y0), (r, mix(y0, y1, 0.33)), (r, mix(y0, y1, 0.67)), (r, y1)], n, (x, 0, z), angle=30)
        if slim:
            for i in range(n):
                a = TAU * (i + 0.5) / n
                k.pipe(trim, [(x + (r + 0.06) * math.cos(a), y, z + (r + 0.06) * math.sin(a)) for y in (y0, y1)], 0.13, 4, caps=False)
        for y in list(bands) + [y1 - 0.5]:
            k.turned(trim, [(r, y - 0.2), (r + 0.3, y), (r + 0.3, y + 0.3), (r, y + 0.5)], n, (x, 0, z), angle=30)
        cone(k, slate, x, y1, tip, z, r + 0.15, n)

    def bays(F, spots, y0, y1, half, bars=1, w=0.24, m=None):
        for s in spots:
            lancet(k, trim, dark, F, s, y0, y1, half, 0.08, w, bars)

    # ---- the west front: a gable between two slender turrets, one huge window, the door under it.
    X, N = 41.0, 6.0
    F = facing(X, 0, 1, 0)
    wall(k, stone, F, -N, N, 0, 28.6, 0, 3)
    n = 6
    for i in range(n):
        a, b = N * (1 - i / n), N * (1 - (i + 1) / n)
        k.poly(stone, F(-a, 28.6 + 7.4 * i / n), F(a, 28.6 + 7.4 * i / n), F(b, 28.6 + 7.4 * (i + 1) / n), F(-b, 28.6 + 7.4 * (i + 1) / n))
    for e in (-1, 1):
        k.pipe(trim, [F(e * N, 28.6, 0), F(0, 36.2, 0)], 0.36, 4)
        shaft(X - 0.6, e * 7.2, 1.75, 0, 33.0, 42.6, 10, (8.6, 16.2, 23.6, 28.4))
    k.pipe(trim, [F(0, 36, 0), F(0, 38.2, 0)], 0.12, 4)
    k.poly(trim, *ogive(F, 0, 8.8, 27.6, 4.35, 0.1))
    k.poly(stone, *ogive(F, 0, 8.8, 27.2, 3.95, 0.16))
    lancet(k, trim, dark, F, 0, 9.4, 26.6, 3.45, 0.22, 0.34, 4, (13.4, 17.4))
    for s in (-1.5, 1.5):
        lancet(k, trim, dark, F, s, 29.4, 32.0, 0.6, 0.08, 0.2, 0)
    k.poly(trim, *disc(F, 0.9, 0.08, 0, 33.4, 12))
    k.poly(dark, *disc(F, 0.62, 0.14, 0, 33.4, 12))
    k.box(trim, (2 * N, 0.4, 0.7), (0, 8.0, 0.1), F)
    # the porch, its tympanum of old gold.
    k.box(warm, (7.4, 7.6, 1.5), (0, 0, 0.6), F)
    for y1, half, d, m in ((7.2, 3.0, 1.42, trim), (6.8, 2.6, 1.48, stone), (6.4, 2.25, 1.54, gilt)):
        k.poly(m, *ogive(F, 0, 0, y1, half, d, 5))
    for e in (-1, 1):
        k.poly(iron, F(e * 0.15, 0, 1.6), F(e * 1.95, 0, 1.6), F(e * 1.95, 3.5, 1.6), F(e * 0.15, 3.5, 1.6))
    for i in range(9):
        k.box(trim, (0.26, 0.9, 0.2), (-1.5 + 0.375 * i, 3.75, 1.6), F)
    # the aisles' ends, each with its own great window and a slope of slate behind.
    for e in (-1, 1):
        A = facing(X - 0.9, e * 10.6, 1, 0)
        wall(k, stone, A, -2.4, 2.4, 0, 14.6, 0, 3)
        lancet(k, trim, dark, A, 0, 4.0, 12.6, 1.7, 0.08, 0.3, 2, (7.2,))
        k.poly(stone, *([A(-2.4, 14.6), A(2.4, 14.6), A(-e * -2.4 if e > 0 else -2.4, 14.6 + 0.01), A(e * 2.4 * -1, 18.4)]))
        k.box(warm, (1.4, 15.8, 1.6), (e * -2.0 if e < 0 else -2.0 * -1, 0, 0.2), A)
    # ---- the nave: aisle chapels with a gable each, lancets above, bars across to them.
    for e in (-1, 1):
        S = facing(23.6, e * 12.7, 0, e)
        wall(k, warm if e < 0 else stone, S, -16.6, 16.6, 0, 11.8, 0, 3.3)
        C = facing(24.0, e * 6.2, 0, e)
        wall(k, stone, C, -17, 17, 15, 24.6, 0, 3.3)
        k.box(trim, (34, 0.45, 0.8), (0, 24.3, 0.15), C)
        k.poly(slate, *[(x, y, e * z) for x, y, z in ((40.2, 11.8, 12.9), (7.0, 11.8, 12.9), (7.0, 17.6, 6.2), (40.2, 17.6, 6.2))])
        spots = spread(-16.6, 16.6, 6.6)
        for s in spots:
            lancet(k, trim, dark, S, s, 3.2, 10.6, 1.55, 0.08, 0.28, 2, (6.2,))
            # each chapel's gable, and its little roof running back.
            g = [S(s - 3.0, 11.8, 0.12), S(s + 3.0, 11.8, 0.12), S(s, 16.8, 0.12)]
            k.poly(warm if e < 0 else stone, *g)
            k.poly(slate, g[0], g[2], S(s, 16.8, -5.6), S(s - 3.0, 11.8, -0.4))
            k.poly(slate, g[1], g[2], S(s, 16.8, -5.6), S(s + 3.0, 11.8, -0.4))
            k.poly(trim, *disc(S, 0.62, 0.2, s, 13.4, 10))
            k.poly(dark, *disc(S, 0.42, 0.26, s, 13.4, 10))
            for a, b in ((s - 3.0, s), (s + 3.0, s)):
                k.pipe(trim, [S(a, 11.8, 0.15), S(b, 16.9, 0.15)], 0.2, 4)
        for i in range(6):
            s = -16.6 + 33.2 * i / 5
            buttress(k, warm if e < 0 else stone, S, s, 1.1, [(5.0, 1.9), (10.6, 1.3)])
            crocket(k, trim, *S(s, 11.4, 0.7), 0.5, 5.6, 2)
            flier(k, stone, S, s, 13.4, 0.4, 21.0, -6.3)
        for s in spread(-17, 17, 3.3):
            lancet(k, trim, dark, C, s, 18.6, 23.4, 0.85, 0.08, 0.2, 0)
    slated(k, slate, 5.0, X - 0.4, -6.6, 6.6, 24.6, 33.4, 0)
    # ---- the transepts, a turret on each corner.
    for e in (-1, 1):
        cube(k, stone, -5.0, 7.4, min(e * 5.0, e * 16.0), max(e * 5.0, e * 16.0), 0, 24.6, 3.3, False)
        T = facing(1.2, e * 16.0, 0, e)
        for i in range(5):
            a, b = 6.2 * (1 - i / 5), 6.2 * (1 - (i + 1) / 5)
            k.poly(stone, T(-a, 24.6 + 8.4 * i / 5), T(a, 24.6 + 8.4 * i / 5), T(b, 24.6 + 8.4 * (i + 1) / 5), T(-b, 24.6 + 8.4 * (i + 1) / 5))
        for q in (-1, 1):
            k.pipe(trim, [T(q * 6.2, 24.6, 0), T(0, 33.1, 0)], 0.3, 4)
            x, _, z = T(q * 6.0, 0, -0.2)
            shaft(x, z, 1.5, 0, 28.0, 36.4, 10, (9.0, 16.6, 23.0))
        for s in (-3.0, 0, 3.0):
            lancet(k, trim, dark, T, s, 13.2, 22.0 + (1.4 if s == 0 else 0), 1.05, 0.08, 0.26, 0)
        lancet(k, trim, dark, T, 0, 26.0, 29.6, 0.8, 0.08, 0.22, 0)
        k.box(trim, (11.6, 0.4, 0.6), (0, 11.6, 0.1), T)
        k.poly(trim, *ogive(T, 0, 0, 7.4, 2.3, 0.1))
        k.poly(iron, *ogive(T, 0, 0, 6.6, 1.7, 0.16))
        for x in (-5.0, 7.4):
            W = facing(x, e * 11.2, -1 if x < 0 else 1, 0)
            for s in (-2.2, 1.6):
                lancet(k, trim, dark, W, s, 14.6, 22.4, 0.95, 0.08, 0.24, 0)
        pitched(k, slate, -5.4, 7.8, min(e * 2.0, e * 15.8), max(e * 2.0, e * 15.8), 24.4, 33.2, along="z")
    # ---- the crossing tower: round shafts on its corners, two tiers of three tall openings, a pyramid of slate.
    cx, h = 1.2, 6.1
    cube(k, stone, cx - h, cx + h, -h, h, 24, 62.6, 3.3, False)
    for name, G, half in onto(cx - h, cx + h, -h, h):
        for y in (37.4, 49.4, 61.4):
            k.box(trim, (2 * half + 0.3, 0.45, 0.7), (0, y, 0.1), G)
        for y0, y1 in ((39.0, 48.0), (51.0, 60.4)):
            for s in (-2.7, 0, 2.7):
                k.poly(trim, *ogive(G, s, y0 - 0.2, y1 + 0.7, 1.22, 0.07))
                k.poly(stone, *ogive(G, s, y0 - 0.1, y1 + 0.4, 1.02, 0.11))
                for q in (-0.44, 0.44):
                    k.poly(dark, *ogive(G, s + q, y0, y1 - 1.0, 0.36, 0.16, 3))
                k.poly(dark, *disc(G, 0.3, 0.16, s, y1 - 0.5, 8))
        for s in (-1.35, 1.35):
            k.pipe(trim, [G(s, y, 0.18) for y in (38, 61.4)], 0.2, 5, caps=False)
        for e in (-1, 1):
            for s in (0.55, 0.8):
                pass
    for a in (-1, 1):
        for b in (-1, 1):
            shaft(cx + a * h, b * h, 1.6, 24, 63.6, 73.4, 10, (37.6, 49.6))
    k.grid(slate, [[(cx + a * (h + 0.3) * q, y, b * (h + 0.3) * q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, y in ((1, 62.6), (0.55, 68.8), (0.01, 76.4))], True, 20)
    k.pipe(iron, [(cx, 76.0, 0), (cx, 81.0, 0)], 0.1, 4)
    k.pipe(iron, [(cx, 79.4, -0.9), (cx, 79.4, 0.9)], 0.07, 4)
    k.ball(gilt, 0.35, (cx, 77.0, 0), segs=8, rings=6)
    for i in range(2):
        for e in (-1, 1):
            k.box(slate, (1.0, 1.2, 1.4), (0, 66.2, -1.6), facing(cx + (e * 5.4 if i else 0), 0 if i else e * 5.4, e if i else 0, 0 if i else e))
    # ---- the choir and the ring of chapels round it.
    ex = -26.0
    for e in (-1, 1):
        S = facing(-15.5, e * 15.0, 0, e)
        wall(k, stone, S, -10.5, 10.5, 0, 11.6, 0, 3.3)
        C = facing(-15.5, e * 6.2, 0, e)
        wall(k, stone, C, -10.5, 10.5, 14, 24.6, 0, 3.3)
        k.box(trim, (21, 0.45, 0.8), (0, 24.3, 0.15), C)
        k.poly(slate, *[(x, y, e * z) for x, y, z in ((-5, 11.6, 15.2), (ex, 11.6, 15.2), (ex, 17.0, 6.2), (-5, 17.0, 6.2))])
        for s in spread(-10.5, 10.5, 7.0):
            lancet(k, trim, dark, S, s, 3.0, 10.4, 1.8, 0.08, 0.28, 2)
        for s in spread(-10.5, 10.5, 3.5):
            lancet(k, trim, dark, C, s, 18.4, 23.4, 0.85, 0.08, 0.2, 0)
        for i in range(4):
            s = -10.5 + 7.0 * i
            buttress(k, stone, S, s, 1.1, [(5.0, 1.7), (10.4, 1.1)])
            crocket(k, trim, *S(s, 11.2, 0.6), 0.55, 6.4, 2)
            flier(k, stone, S, s, 13.6, 0.2, 21.4, -8.7)
    slated(k, slate, ex, -3.0, -6.6, 6.6, 24.6, 33.4, 0)
    for r, y0, y1, n in ((15.0, 0, 11.6, 7), (6.2, 14, 24.6, 7)):
        for G, half, p, q in ring(ex, 0, r, n, math.pi / 2, math.pi * 1.5):
            wall(k, stone, G, -half, half, y0, y1, 0, 3.3)
            k.box(trim, (2 * half + 0.3, 0.4, 0.7), (0, y1 - 0.3, 0.1), G)
            if r > 10:
                lancet(k, trim, dark, G, 0, 3.0, 10.4, 1.7, 0.08, 0.26, 2)
                for s in (-half, half):
                    buttress(k, stone, G, s, 1.0, [(5.0, 1.5), (10.4, 0.9)])
                crocket(k, trim, *G(-half, 11.2, 0.4), 0.55, 6.4, 2)
                a = math.atan2(p[1], p[0] - ex)
                R = facing(ex, 0, math.cos(a), math.sin(a))
                flier(k, stone, R, 0, 13.6, 14.6, 21.4, 6.2)
                k.grid(slate, [[(ex + (x - ex) * t, y, z * t) for x, z in (p, q)] for t, y in ((1.01, 11.6), (0.42, 17.0))], angle=20)
            else:
                lancet(k, trim, dark, G, 0, 17.8, 23.4, 0.85, 0.08, 0.2, 0)
                k.poly(slate, (p[0], 24.6, p[1]), (q[0], 24.6, q[1]), (ex, 33.4, 0))
    return k.node("st-nicholas-ghent", 6.0, 0.5, 12)


def st_bavo():
    # heading 280: x to the west tower and its square, z to the north.
    k = Kit()
    pale, stone, trim = mat("bv_pale", 0xCDC2AC, 0.93), mat("bv_stone", 0xB4AA97, 0.95), mat("bv_trim", 0xD9CFB9, 0.9)
    dark, slate, brick = mat("bv_dark", 0x2A3036, 0.4, 0.2), mat("bv_slate", 0x545A62, 0.78, 0.12), mat("bv_brick", 0xA98E76, 0.95)
    red, iron, blue = mat("bv_red", 0x7E2D27, 0.8), mat("bv_iron", 0x24272A, 0.7), mat("bv_blue", 0x8E8E88, 0.95)
    # ---- the tower: 15 m square with stepped corner buttresses, then an eight-sided lantern between four free turrets.
    cx, h = 51.6, 7.6
    for y0, y1, m, q in ((0, 20.6, pale, h), (20.6, 39.0, pale, h - 0.15), (39.0, 57.6, stone, h - 0.35)):
        cube(k, m, cx - q, cx + q, -q, q, y0, y1, 3.4, False)
        k.band(trim, [(cx - q, -q), (cx + q, -q), (cx + q, q), (cx - q, q)], [(0, y1 - 0.7), (0.3, y1 - 0.45), (0.5, y1 - 0.1), (0.5, y1 + 0.1), (-0.3, y1 + 0.4)])
    for name, F, half in onto(cx - h, cx + h, -h, h):
        for e in (-1, 1):
            s = e * (half - 1.35)
            for y0, y1, d, w, m in ((0, 13, 2.5, 2.3, pale), (13, 26, 2.0, 2.1, pale), (26, 40, 1.5, 1.9, pale), (40, 57.6, 1.0, 1.7, stone)):
                k.grid(m, [[F(s - w / 2, y, -0.4), F(s - w / 2, y, d), F(s + w / 2, y, d), F(s + w / 2, y, -0.4)] for y in (y0, (y0 + y1) / 2, y1)], angle=20)
                k.poly(trim, F(s - w / 2 - 0.1, y1, d + 0.1), F(s + w / 2 + 0.1, y1, d + 0.1), F(s + w / 2, y1 + 1.1, d - 0.55), F(s - w / 2, y1 + 1.1, d - 0.55))
                lancet(k, trim, m, F, s, y0 + 2.5 if y0 else 4.5, y1 - 2.0, w * 0.27, d + 0.04, 0.12, 0)
        # blind lights on the third stage, the tall pair over them.
        for s in (-2.2, 2.2):
            lancet(k, trim, stone, F, s, 25.0, 37.0, 1.35, 0.06, 0.3, 1)
            k.poly(red, F(s - 0.5, 29.0, 0.12), F(s + 0.5, 29.0, 0.12), F(s + 0.5, 32.4, 0.12), F(s - 0.5, 32.4, 0.12))
            k.poly(trim, *ogive(F, s, 42.2, 55.6, 1.75, 0.06))
            lancet(k, trim, dark, F, s, 43.0, 54.6, 1.15, 0.1, 0.3, 1, (46.6, 50.2))
        rail(k, trim, F, -half + 0.4, half - 0.4, 57.8, 1.5, 0.35, 0.8)
        if name == "E":
            k.poly(trim, *ogive(F, 0, 0, 13.0, 4.6, 0.12, 5))
            for i, (r, y) in enumerate(((4.2, 12.3), (3.8, 11.6), (3.4, 10.9), (3.0, 10.2))):
                k.poly(pale if i % 2 else trim, *ogive(F, 0, 0, y, r, 0.18 + 0.05 * i, 5))
            k.poly(red, *ogive(F, 0, 0, 9.4, 2.6, 0.4, 5))
            for e in (-1, 1):
                k.poly(iron, F(e * 0.2, 0, 0.46), F(e * 2.2, 0, 0.46), F(e * 2.2, 4.4, 0.46), F(e * 0.2, 4.4, 0.46))
            k.box(trim, (0.4, 5.0, 0.4), (0, 0, 0.5), F)
            k.box(trim, (5.2, 0.4, 0.5), (0, 4.5, 0.5), F)
            k.poly(trim, *ogive(F, 0, 14.0, 25.0, 4.0, 0.1, 5))
            lancet(k, trim, dark, F, 0, 14.6, 24.0, 3.3, 0.16, 0.36, 4, (17.4,))
        else:
            lancet(k, trim, dark, F, 0, 26.0, 26.1, 0.1, 0.0, 0.05, 0)
    r = 6.3
    at = (cx, 0, 0)
    k.turned(stone, [(r, 57.6), (r, 64), (r, 70.6), (r, 77.2)], 8, at, angle=20, turn=math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        ap = r * math.cos(math.pi / 8)
        G = facing(cx + ap * math.cos(a), ap * math.sin(a), math.cos(a), math.sin(a))
        k.poly(trim, *ogive(G, 0, 60.4, 75.0, 1.55, 0.05))
        lancet(k, trim, dark, G, 0, 61.0, 74.0, 1.1, 0.08, 0.26, 1, (65.4, 69.6))
        half = r * math.sin(math.pi / 8)
        upright(k, trim, G, half - 0.35, 57.8, 77.0, 0.6, 0, 0.3)
        upright(k, trim, G, -half + 0.35, 57.8, 77.0, 0.6, 0, 0.3)
        rail(k, trim, G, -half, half, 77.4, 1.7, 0.15, 0.7)
        if i % 2 == 0:
            k.poly(trim, G(-1.6, 78.9, 0.2), G(1.6, 78.9, 0.2), G(0, 81.4, 0.2))
        x, _, z = G(half, 0, 0)
        crocket(k, trim, x, 78.8, z, 0.35, 4.4, 2)
    k.turned(trim, [(r, 76.4), (r + 0.5, 76.9), (r + 0.5, 77.4), (r - 0.3, 77.6)], 8, at, angle=20, turn=math.pi / 8)
    k.turned(slate, [(r - 0.2, 77.6), (0.01, 78.8)], 8, at, angle=20, turn=math.pi / 8)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = cx + a * 6.7, b * 6.7
            k.turned(stone, [(1.7, 57.6), (1.65, 66), (1.55, 74), (1.5, 79.4)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            for y in (64.4, 71.4, 78.6):
                k.turned(trim, [(1.6, y), (1.95, y + 0.3), (1.95, y + 0.6), (1.6, y + 0.8)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            k.turned(trim, [(1.3, 79.4), (1.3, 81.6), (1.6, 82.0), (1.1, 82.4), (0.12, 89.6)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            for y, q in ((83.6, 0.95), (85.0, 0.74), (86.4, 0.54), (87.8, 0.34)):
                k.turned(trim, [(q - 0.1, y), (q + 0.2, y + 0.12), (q - 0.1, y + 0.3)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
            for y in (60.0, 74.4):
                for i in range(0, 8, 2):
                    c = TAU * i / 8
                    k.poly(dark, *ogive(facing(x + 1.52 * math.cos(c), z + 1.52 * math.sin(c), math.cos(c), math.sin(c)), 0, y, y + 3.0, 0.26, 0.1, 2))
            # what ties it to the lantern.
            k.pipe(stone, [(x - a * 1.0, 73.0, z - b * 1.0), (cx + a * 4.2, 75.2, b * 4.2)], 0.4, 4)
    k.pipe(iron, [(cx, 78.6, 0), (cx, 92, 0)], 0.09, 4)
    # ---- the nave: aisles with a row of chapels, tall lancets over them, a steep roof of slate.
    for e in (-1, 1):
        S = facing(27.6, e * 18.0, 0, e)
        wall(k, brick, S, -17.6, 17.6, 0, 13.0, 0, 3.4)
        k.box(trim, (35.2, 0.5, 0.8), (0, 12.8, 0.1), S)
        rail(k, trim, S, -17.4, 17.4, 13.2, 1.2, 0.2, 1.1)
        C = facing(27.6, e * 7.4, 0, e)
        wall(k, brick, C, -17.6, 17.6, 16, 30.6, 0, 3.4)
        k.box(trim, (35.2, 0.5, 0.9), (0, 30.3, 0.15), C)
        k.poly(slate, *[(x, y, e * z) for x, y, z in ((45.2, 13.2, 17.4), (10.0, 13.2, 17.4), (10.0, 19.4, 7.4), (45.2, 19.4, 7.4))])
        for s in spread(-17.6, 17.6, 7.0):
            lancet(k, trim, dark, S, s, 3.0, 11.6, 2.0, 0.08, 0.3, 3)
            lancet(k, trim, dark, C, s, 20.4, 29.2, 1.7, 0.08, 0.3, 2)
        for i in range(6):
            s = -17.6 + 7.04 * i
            buttress(k, trim, S, s, 1.2, [(6.0, 1.6), (12.0, 1.0)])
            crocket(k, trim, *S(s, 13.0, 0.5), 0.45, 4.6, 2)
            upright(k, trim, C, s, 16, 30.4, 0.9, 0, 0.6)
        # the west ends of the aisles, beside the tower.
        A = facing(45.2, e * 12.9, 1, 0)
        wall(k, pale, A, -5.2, 5.2, 0, 14.4, 0, 3.4)
        lancet(k, trim, dark, A, e * -0.6, 4.0, 12.2, 1.7, 0.08, 0.3, 2)
        rail(k, trim, A, -5.0, 5.0, 14.4, 1.3, 0.1, 0.9)
        x, _, z = A(-e * 5.0 * -1 if e < 0 else -5.0 * -1, 0, 0)
        for q in (-1, 1):
            x, _, z = A(q * 5.0, 0, 0.3)
            if abs(z) > 14:
                k.box(pale, (2.4, 16.4, 2.4), (x, 0, z))
                crocket(k, trim, x, 16.4, z, 1.0, 9.4, 3)
        B = facing(44.0, e * 7.4, 1, 0)
    slated(k, slate, 6.0, cx - h + 0.4, -7.9, 7.9, 30.6, 41.4, 0)
    # ---- the transepts.
    for e in (-1, 1):
        cube(k, brick, -3.6, 11.4, min(e * 7.0, e * 24.4), max(e * 7.0, e * 24.4), 0, 30.6, 3.4, False)
        T = facing(3.9, e * 24.4, 0, e)
        for i in range(6):
            a, b = 7.5 * (1 - i / 6), 7.5 * (1 - (i + 1) / 6)
            k.poly(brick, T(-a, 30.6 + 10.8 * i / 6), T(a, 30.6 + 10.8 * i / 6), T(b, 30.6 + 10.8 * (i + 1) / 6), T(-b, 30.6 + 10.8 * (i + 1) / 6))
        for q in (-1, 1):
            k.pipe(trim, [T(q * 7.6, 30.6, 0), T(0, 41.6, 0)], 0.35, 4)
            x, _, z = T(q * 7.4, 0, -0.2)
            k.turned(trim, [(1.5, 0), (1.45, 12), (1.4, 24), (1.4, 34.4), (1.75, 34.8), (1.75, 35.4), (1.2, 35.6), (0.1, 43.2)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
        lancet(k, trim, dark, T, 0, 11.0, 28.6, 3.9, 0.08, 0.4, 4, (16.0, 20.6))
        lancet(k, trim, dark, T, 0, 32.4, 37.0, 0.9, 0.08, 0.24, 0)
        k.box(trim, (13.4, 0.5, 0.7), (0, 9.6, 0.1), T)
        k.poly(trim, *ogive(T, 0, 0, 8.0, 2.4, 0.1))
        k.poly(iron, *ogive(T, 0, 0, 7.2, 1.8, 0.16))
        for x in (-3.6, 11.4):
            W = facing(x, e * 16.0, -1 if x < 0 else 1, 0)
            for s in (-3.4, 3.4):
                lancet(k, trim, dark, W, s, 19.6, 28.8, 1.5, 0.08, 0.28, 2)
        pitched(k, slate, -4.0, 11.8, min(e * 3.0, e * 24.2), max(e * 3.0, e * 24.2), 30.4, 41.4, along="z")
    k.turned(slate, [(1.5, 41.0), (1.5, 45.0), (1.9, 45.3), (1.0, 47.4), (0.08, 55.0)], 8, (3.9, 0, 0), angle=20, turn=math.pi / 8)
    # ---- the choir, of blue stone, with its chapels.
    ex = -36.0
    for e in (-1, 1):
        S = facing(-19.8, e * 19.6, 0, e)
        wall(k, blue, S, -16.2, 16.2, 0, 11.6, 0, 3.4)
        C = facing(-19.8, e * 7.4, 0, e)
        wall(k, blue, C, -16.2, 16.2, 16, 30.6, 0, 3.4)
        k.box(trim, (32.4, 0.5, 0.9), (0, 30.3, 0.15), C)
        k.poly(slate, *[(x, y, e * z) for x, y, z in ((-3.6, 11.6, 19.8), (ex, 11.6, 19.8), (ex, 18.6, 7.4), (-3.6, 18.6, 7.4))])
        for s in spread(-16.2, 16.2, 6.5):
            lancet(k, trim, dark, S, s, 3.0, 10.4, 1.9, 0.08, 0.3, 2)
            lancet(k, trim, dark, C, s, 20.0, 29.2, 1.6, 0.08, 0.28, 2)
        for i in range(6):
            s = -16.2 + 6.48 * i
            buttress(k, blue, S, s, 1.2, [(5.4, 1.7), (10.6, 1.1)])
            crocket(k, trim, *S(s, 11.4, 0.5), 0.55, 6.6, 2)
            flier(k, blue, S, s, 13.8, 0.0, 26.0, -12.1)
    slated(k, slate, ex, 2.0, -7.9, 7.9, 30.6, 41.4, 0)
    for r, y0, y1, n in ((19.6, 0, 11.6, 7), (7.4, 16, 30.6, 7)):
        for G, half, p, q in ring(ex, 0, r, n, math.pi / 2, math.pi * 1.5):
            wall(k, blue, G, -half, half, y0, y1, 0, 3.4)
            k.box(trim, (2 * half + 0.3, 0.45, 0.8), (0, y1 - 0.3, 0.1), G)
            if r > 10:
                for s in (-half * 0.5, half * 0.5):
                    lancet(k, trim, dark, G, s, 3.0, 10.4, 1.5, 0.08, 0.26, 2)
                for s in (-half, half):
                    buttress(k, blue, G, s, 1.1, [(5.4, 1.6), (10.6, 1.0)])
                crocket(k, trim, *G(-half, 11.4, 0.4), 0.55, 6.6, 2)
                a = math.atan2(p[1], p[0] - ex)
                flier(k, blue, facing(ex, 0, math.cos(a), math.sin(a)), 0, 13.8, 19.0, 26.0, 7.4)
                k.grid(slate, [[(ex + (x - ex) * t, y, z * t) for x, z in (p, q)] for t, y in ((1.01, 11.6), (0.38, 18.6))], angle=20)
            else:
                lancet(k, trim, dark, G, 0, 20.0, 29.2, 1.0, 0.08, 0.24, 1)
                k.poly(slate, (p[0], 30.6, p[1]), (q[0], 30.6, q[1]), (ex, 41.4, 0))
    return k.node("st-bavo", 6.0, 0.5, 12)


BUILD = {"gravensteen": gravensteen, "belfort-ghent": belfort, "st-nicholas-ghent": st_nicholas, "st-bavo": st_bavo}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
