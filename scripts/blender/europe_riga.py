"""Riga's old town for City Drive, as europe.py: the House of the Blackheads with Roland before it, St Peter's, the Cathedral, the Freedom Monument.
  python europe_riga.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bronzes import person  # noqa: E402
from europe_flanders import cube, lancet, ogive, wall  # noqa: E402
from europe_frankfurt import pitched, quoins  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_vienna import round_pane  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated, upright  # noqa: E402
from mason import Kit, around, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402

TAU = math.tau


def outline(k, m, F, pts, d=0.0):
    """A gable's face from its right-hand edge [ ( half, y ) ], foot to top, laid in slices so that it shades evenly."""
    for (w0, y0), (w1, y1) in zip(pts, pts[1:]):
        if y1 - y0 > 0.02:
            wall_strip(k, m, F, w0, w1, y0, y1, d)


def wall_strip(k, m, F, w0, w1, y0, y1, d, step=3.0):
    n, r = max(1, round(2 * max(w0, w1) / step)), max(1, round((y1 - y0) / step))
    k.grid(m, [[F(mix(-1, 1, i / n) * mix(w0, w1, j / r), mix(y0, y1, j / r), d) for i in range(n + 1)] for j in range(r + 1)], angle=20)


def curl(k, m, F, s, y, e, w, h, d0=-0.5, d1=0.25):
    """A white scroll on a gable's step: it rises h beside the wall it leans on and rolls out by w; e: which way is out."""
    pts = [(0, 0), (w, 0), (w, h * 0.16)]
    pts += [(w * (0.78 - 0.22 * math.cos(a)), h * (0.3 - 0.14 * math.cos(a))) for a in (math.pi * 0.4, math.pi * 0.7, math.pi)]
    pts += [(w * 0.4 * (1 - i / 4) ** 1.6 + w * 0.1, h * (0.44 + 0.56 * i / 4)) for i in range(5)] + [(0, h)]
    front = [F(s + e * a, y + b, d1) for a, b in pts]
    back = [F(s + e * a, y + b, d0) for a, b in pts]
    k.poly(m, *(front if e > 0 else front[::-1]))
    k.grid(m, [front, back], angle=40)


def spikelet(k, m, x, y, z, h, r=0.32):
    """A little obelisk on a block."""
    k.box(m, (r * 2.4, h * 0.22, r * 2.4), (x, y, z))
    k.turned(m, [(r, y + h * 0.22), (r * 0.72, y + h * 0.34), (r * 0.86, y + h * 0.38), (0.05, y + h)], 4, (x, 0, z), angle=20, turn=math.pi / 4)


def vane(k, iron, gold, x, y, z, h, r=0.7, bird=True):
    """A gilded vane: a rod, curls of iron round it with gilt flowers on them, something turning on top."""
    k.pipe(iron, [(x, y, z), (x, y + h, z)], 0.05, 4)
    for t, q in ((0.26, 0.62), (0.42, 1.0), (0.58, 0.74), (0.72, 0.45)):
        for i in range(4):
            a = TAU * i / 4 + t
            k.pipe(iron, [(x, y + h * (t - 0.07), z), (x + r * q * math.cos(a), y + h * t, z + r * q * math.sin(a)), (x + r * q * 0.5 * math.cos(a), y + h * (t + 0.05), z + r * q * 0.5 * math.sin(a))], 0.028, 3, caps=False)
            k.ball(gold, 0.075 + 0.04 * q, (x + r * q * math.cos(a), y + h * t, z + r * q * math.sin(a)), segs=5, rings=3)
    k.ball(gold, 0.16, (x, y + h * 0.5, z), segs=6, rings=4)
    if bird:
        k.ball(gold, 0.2, (x, y + h + 0.12, z), (0.6, 0.8, 1.7), 6, 4)
        k.poly(gold, (x, y + h + 0.1, z - 0.25), (x, y + h + 0.34, z - 0.62), (x, y + h + 0.02, z - 0.6))


# --------------------------------------------------------------------------------- the House of the Blackheads
def blackheads():
    # x to Town Hall Square (north-north-west), z to the east: the great gable at z = -4.6, the Schwab house beside it at z 3.8 to 18.8.
    k = Kit()
    brick, deep, white = mat("bh_brick", 0xA9482F, 0.92), mat("bh_deep", 0x8A3A28, 0.94), mat("bh_white", 0xDCD8CC, 0.88)
    dark, slate, foot = mat("bh_dark", 0x2B3236, 0.35, 0.2), mat("bh_slate", 0x50565C, 0.8), mat("bh_foot", 0x77736C, 0.95)
    blue, gold, iron = mat("bh_blue", 0x1F4E9C, 0.6), mat("bh_gold", 0xE0AE3C, 0.35, 0.75), mat("bh_iron", 0x2E3436, 0.6, 0.4)
    door, red, stone = mat("bh_door", 0x4A2018, 0.8), mat("bh_granite", 0x7A4438, 0.75), mat("bh_statue", 0xCDBFAE, 0.9)
    C = -4.6
    X = 16.4

    # ---- the great gable, four storeys of warehouse under a stair of white scrolls.
    F = facing(X, C, 1, 0)
    steps = [(8.2, 0.0), (8.2, 10.4), (10.2, 10.4), (10.2, 12.0), (8.7, 12.0), (8.7, 15.2), (6.9, 15.2), (6.9, 17.8), (5.6, 17.8), (5.6, 19.9), (4.6, 19.9), (4.6, 21.6)]
    left = 8.4  # (The Schwab house hides what is past that.)
    for (w0, y0), (w1, y1) in zip(steps, steps[1:]):
        if y1 > y0:
            n, r = max(2, round((w0 + min(left, w0)) / 2.6)), max(1, round((y1 - y0) / 2.6))
            k.grid(brick, [[F(mix(-w0, min(left, w0), i / n), mix(y0, y1, j / r), 0) for i in range(n + 1)] for j in range(r + 1)], angle=20)
    #      its right shoulder reaches the corner; quoins and scrolls all the way up.
    wall(k, brick, F, -9.9, -8.2, 0, 10.4, 0, 3)
    for e in (-1, 1):
        for w, y0, y1 in ((10.2, 10.4, 12.0), (8.7, 12.0, 15.2), (6.9, 15.2, 17.8), (5.6, 17.8, 19.9), (4.6, 19.9, 21.6)):
            if e > 0 and w > left:
                continue
            quoins(k, white, F, e * w, y0, y1, -e, 0.9, 0.42, 0.1)
            k.box(white, (0.5, 0.2, 0.8), (e * w, y1 - 0.02, -0.2), F)
        for w, y, a, h in ((8.7, 12.05, 1.45, 2.1), (6.9, 15.2, 1.7, 2.2), (5.6, 17.8, 1.25, 1.8), (4.6, 19.9, 0.95, 1.4)):
            curl(k, white, F, e * w, y, e, a, h)
        for w, y in ((8.55, 14.2), (6.8, 17.2), (5.5, 19.4)):
            x, yy, z = F(e * (w + 0.5), y, -0.15)
            spikelet(k, white, x, yy, z, 1.5, 0.24)
    curl(k, white, F, -10.2, 10.4, -1, 0.1, 0.1)
    #      the blind lancets between brick ribs, four with someone standing in them.
    for s in (-5.05, -2.55, 0, 2.55, 5.05):
        upright(k, deep, F, s, 10.6, 19.4 if abs(s) < 4 else 17.6, 0.42, 0, 0.26)
        for e in (-1, 1):
            upright(k, white, F, s + e * 0.36, 10.6, 18.6 if abs(s) < 4 else 16.8, 0.1, 0, 0.16)
    for s in (-3.8, -1.28, 1.28, 3.8):
        top = 19.5
        k.poly(deep, *ogive(F, s, 10.6, top, 0.98, 0.07))
        k.poly(brick, *ogive(F, s, 10.6, top - 0.35, 0.78, 0.12))
        for e in (-1, 1):
            k.pipe(white, [F(s + e * 0.4, y, 0.17) for y in (17.4, 18.1)] + [F(s + e * 0.2, 18.6, 0.17), F(s, 18.85, 0.17)], 0.06, 4, caps=False)
        k.pipe(white, [F(s, 17.5, 0.17), F(s, 18.1, 0.17), F(s + 0.3, 18.5, 0.17)], 0.05, 4, caps=False)
        k.poly(white, F(s - 0.36, 16.9, 0.2), F(s - 0.34, 16.3, 0.2), F(s, 15.95, 0.2), F(s + 0.34, 16.3, 0.2), F(s + 0.36, 16.9, 0.2))
        x, _, z = F(s, 0, 0.42)
        k.turned(white, [(0.05, 11.7), (0.2, 11.9), (0.42, 12.4), (0.46, 12.6), (0.3, 12.7), (0.3, 13.2), (0.5, 13.35), (0.5, 13.5)], 6, (x, 0, z), angle=30)
        statue(k, white, (x, 13.5, z), 2.05, 0, triangles=330)
    for s in (-7.05, 7.05):
        lancet(k, deep, brick, F, s, 10.7, 14.6, 0.95, 0.07, 0.2, 0)
        for e in (-1, 1):
            k.pipe(white, [F(s + e * 0.5, 10.9, 0.16), F(s + e * 0.5, 13.1, 0.16), F(s, 14.0, 0.16)], 0.05, 4, caps=False)
        k.pipe(white, [F(s, 10.9, 0.16), F(s, 13.2, 0.16)], 0.05, 4, caps=False)
    for s in (-8.4, 7.6):
        k.box(blue, (1.9, 0.5, 0.1), (s, 15.32, 0.05), F)
        k.box(white, (2.1, 0.14, 0.3), (s, 15.86, 0.05), F)
    for s in (-3.0, 3.0):
        k.poly(white, *disc(F, 0.42, 0.1, s, 20.3, 10))
        k.poly(brick, *disc(F, 0.26, 0.16, s, 20.3, 10))
    #      the clock with its golden teeth, a small moon dial over it and a compass under it.
    k.poly(gold, *[F(1.28 * (1 if i % 2 else 0.93) * math.cos(TAU * i / 48), 19.7 + 1.28 * (1 if i % 2 else 0.93) * math.sin(TAU * i / 48), 0.34) for i in range(48)])
    for r, m, d in ((1.14, blue, 0.38), (0.62, gold, 0.42), (0.54, blue, 0.46), (0.24, gold, 0.5)):
        k.poly(m, *disc(F, r, d, 0, 19.7, 24))
    for i in range(12):
        a = TAU * i / 12
        k.poly(gold, *[F(math.cos(a + q) * r, 19.7 + math.sin(a + q) * r, 0.41) for q, r in ((-0.03, 0.74), (-0.03, 1.0), (0.03, 1.0), (0.03, 0.74))])
    k.pipe(gold, [F(0, 19.7, 0.55), F(0.5, 20.4, 0.55)], 0.045, 3)
    k.pipe(gold, [F(0, 19.7, 0.55), F(-0.2, 19.05, 0.55)], 0.05, 3)
    for y, r in ((18.15, 0.44), (21.1, 0.42)):
        k.poly(gold, *disc(F, r + 0.1, 0.33, 0, y, 16))
        k.poly(blue, *disc(F, r, 0.37, 0, y, 16))
        k.poly(gold, *disc(F, r * 0.4, 0.41, 0, y, 8))
    #      the blue band and the crown over it.
    k.box(white, (10.0, 0.18, 0.7), (0, 20.95, 0.06), F)
    k.box(blue, (9.5, 0.62, 0.3), (0, 21.13, 0.06), F)
    for e in (-1, 1):
        k.box(gold, (2.6, 0.2, 0.06), (e * 2.6, 21.34, 0.24), F)
    k.cornice(white, F, -5.1, 5.1, [(0, 21.75), (0.35, 21.75), (0.5, 21.95), (0.5, 22.1), (-0.9, 22.12)])
    crown = [(-4.0, 22.1), (4.0, 22.1), (3.5, 22.75), (2.4, 22.95), (1.7, 23.6), (1.3, 24.9), (-1.3, 24.9), (-1.7, 23.6), (-2.4, 22.95), (-3.5, 22.75)]
    k.poly(brick, *[F(s, y, 0.0) for s, y in crown])
    k.poly(brick, *[F(s, y, -0.6) for s, y in crown[::-1]])
    for e in (-1, 1):
        k.pipe(white, [F(e * s, y, -0.2) for s, y in ((4.5, 22.3), (4.1, 22.75), (3.4, 22.95), (2.75, 23.0), (2.35, 23.35), (1.95, 23.9), (1.45, 24.05), (1.35, 24.6), (1.35, 25.0))], 0.2, 6)
        k.ball(white, 0.36, F(e * 4.35, 22.55, -0.2), (0.7, 1, 1), 8, 5)
        k.ball(white, 0.3, F(e * 2.55, 23.35, -0.05), (0.7, 1, 1), 8, 5)
        x, y, z = F(e * 4.9, 22.1, -0.3)
        k.box(white, (0.7, 0.5, 0.7), (x, y, z))
        statue(k, white, (x, y + 0.5, z), 2.1, 0, triangles=330)
        k.pipe(iron, [(x + 0.1, y + 0.5, z + 0.42 * e), (x + 0.1, y + 3.5, z + 0.42 * e)], 0.035, 3)
        x, y, z = F(e * 2.55, 23.6, -0.2)
        k.turned(iron, [(0.12, y), (0.3, y + 0.3), (0.24, y + 0.5)], 6, (x, 0, z))
        for i in range(9):
            a, t = i * 2.4, i / 8
            k.ball(gold, 0.13, (x + 0.42 * math.cos(a) * math.sin(math.pi * (0.2 + 0.7 * t)), y + 0.7 + t * 1.0, z + 0.42 * math.sin(a) * math.sin(math.pi * (0.2 + 0.7 * t))), segs=5, rings=3)
        k.pipe(iron, [(x, y + 0.4, z), (x, y + 2.4, z)], 0.04, 3)
        for s in (3.55, 1.5):
            x, y, z = F(e * s, 22.7 if s > 2 else 24.4, -0.25)
            spikelet(k, white, x, y, z, 1.5 if s > 2 else 1.3, 0.17)
    k.poly(white, *disc(F, 0.72, 0.1, 0, 23.6, 14))
    k.ball(white, 0.42, F(0, 23.6, 0.15), (0.6, 1, 1), 8, 5)
    k.box(white, (3.0, 0.2, 1.0), (0, 24.9, -0.2), F)
    k.poly(white, F(-1.5, 25.1, 0.25), F(1.5, 25.1, 0.25), F(0, 26.0, 0.25))
    for e in (-1, 1):
        a = [F(e * 1.5, 25.1, 0.3), F(0, 26.0, 0.3), F(0, 26.0, -0.7), F(e * 1.5, 25.1, -0.7)]
        k.poly(slate, *(a if e > 0 else a[::-1]))
    x, y, z = F(0, 25.9, -0.2)
    vane(k, iron, gold, x, y, z, 5.0, 0.95)

    # ---- under it: the long inscription band, two storeys of round-headed windows, and the white porch across the front.
    k.box(white, (18.2, 0.16, 0.5), (-0.95, 9.55, 0.05), F)
    k.box(blue, (17.6, 0.55, 0.24), (-0.95, 9.71, 0.05), F)
    k.box(gold, (15.0, 0.12, 0.06), (-0.95, 9.92, 0.18), F)
    k.box(white, (18.4, 0.2, 0.7), (-0.95, 10.26, 0.06), F)
    for s in (-7.6, -4.7, 4.4, 7.0):
        round_pane(k, white, dark, F, s, 6.4, 8.7, 0.95, 0.24, 0, 8)
        k.box(white, (0.14, 2.0, 0.1), (s, 6.4, 0.12), F)
        k.box(white, (1.9, 0.12, 0.1), (s, 7.7, 0.12), F)
    quoins(k, white, F, -9.9, 0, 10.4, 1, 1.0, 0.5, 0.1)
    P = facing(19.6, C - 0.65, 1, 0)
    half = 9.25
    wall(k, white, P, -half, half, 0, 5.5, 0, 3)
    k.box(foot, (2 * half + 0.1, 0.75, 0.24), (0, 0, 0.0), P)
    for s in (-7.6, -4.75, 5.55, 7.95):
        w = 1.12 if s != 7.95 else 0.95
        hoop(k, white, P, s, 3.3, w + 0.1, 0.3, 0, 0.22, 8)
        k.poly(brick, *[P(s + (w + 0.08) * math.cos(math.pi * i / 10), 3.3 + (w + 0.08) * math.sin(math.pi * i / 10), 0.07) for i in range(11)][::1])
        k.poly(white, *[P(s + (w - 0.3) * math.cos(math.pi * i / 10), 3.32 + (w - 0.3) * math.sin(math.pi * i / 10), 0.12) for i in range(11)])
        k.poly(dark, P(s - w + 0.12, 0.85, 0.1), P(s + w - 0.12, 0.85, 0.1), P(s + w - 0.12, 3.15, 0.1), P(s - w + 0.12, 3.15, 0.1))
        for e in (-1, 1):
            k.box(brick, (0.34, 2.3, 0.08), (s + e * (w + 0.42), 0.95, 0.04), P)
    k.cornice(white, P, -half - 0.2, half + 0.2, [(0, 4.85), (0.2, 4.85), (0.2, 5.1), (0.45, 5.35), (0.45, 5.6), (-0.4, 5.62)])
    for a, b in ((-half, -2.5), (3.0, half)):
        k.box(white, (b - a, 0.16, 0.5), ((a + b) / 2, 5.6, -0.1), P)
        for s in spread(a + 0.4, b - 0.4, 2.9):
            k.box(white, (0.55, 0.9, 0.55), (s, 5.6, -0.1), P)
            k.ball(white, 0.27, P(s, 6.78, -0.1), segs=7, rings=5)
        k.pipe(white, [P(mix(a + 0.6, b - 0.6, i / 12), 6.0 + 0.24 * abs(math.sin(i * math.pi / 4)), -0.1) for i in range(13)], 0.12, 5)
        for s in spread(a + 1.8, b - 1.8, 2.9):
            x, y, z = P(s, 6.2, -0.1)
            k.pipe(iron, [(x, y, z), (x, y + 1.0, z)], 0.04, 3)
            k.ball(gold, 0.18, (x, y + 0.85, z), segs=6, rings=4)
    k.poly(slate, P(-half, 5.6, -0.3), P(half, 5.6, -0.3), P(half, 5.7, -3.3), P(-half, 5.7, -3.3))
    # ---- the door between its two painted pillars, Mary on the one, Saint George on the other; a lion on each.
    G = facing(20.3, C + 0.55, 1, 0)
    for e in (-1, 1):
        s = e * 2.25
        k.box(white, (1.55, 7.3, 1.5), (s, 0, -0.35), G)
        k.box(brick, (1.25, 1.4, 0.08), (s, 0.9, 0.42), G)
        k.box(blue if e > 0 else mat("bh_green", 0x3E6B4F, 0.8), (1.18, 2.9, 0.06), (s, 2.6, 0.42), G)
        x, _, z = G(s, 0, 0.62)
        paint = mat("bh_mary", 0x3E63B0, 0.7) if e > 0 else mat("bh_george", 0xB9B4A6, 0.5, 0.3)
        statue(k, paint, (x, 2.7, z), 2.35, 0, pose="veil" if e > 0 else "cloak", triangles=420)
        k.ball(gold, 0.34, (x - 0.1, 4.75, z), (0.4, 1, 1), 8, 5)
        k.poly(gold, G(s - 0.5, 5.85, 0.44), G(s + 0.5, 5.85, 0.44), G(s + 0.5, 6.6, 0.44), G(s, 6.95, 0.44), G(s - 0.5, 6.6, 0.44))
        k.poly(red, G(s - 0.36, 5.95, 0.5), G(s + 0.36, 5.95, 0.5), G(s + 0.36, 6.5, 0.5), G(s, 6.76, 0.5), G(s - 0.36, 6.5, 0.5))
        k.box(white, (1.9, 0.24, 1.9), (s, 7.3, -0.35), G)
        k.box(white, (1.0, 0.5, 1.0), (s, 7.54, -0.35), G)
        x, _, z = G(s, 0, -0.35)
        k.turned(white, [(0.42, 8.04), (0.46, 8.5), (0.3, 9.1), (0.12, 9.3)], 8, (x, 0, z))
        k.ball(white, 0.32, (x + 0.1, 9.45, z), segs=8, rings=6)
        k.poly(white, (x + 0.52, 8.1, z - 0.36), (x + 0.52, 8.1, z + 0.36), (x + 0.5, 8.95, z + 0.36), (x + 0.5, 8.95, z - 0.36))
        k.pipe(gold, [(x, 9.6, z), (x, 11.0, z)], 0.04, 3)
    k.arch(white, G, -1.5, 1.5, 0, 6.2, 0, 1.12, 3.2, None, 0.8, 10, (0.24, 0.12))
    k.poly(door, *[G(p, q, -0.7) for p, q in [(-1.12, 0), (1.12, 0)] + [(1.12 * math.cos(math.pi * i / 10), 3.2 + 1.12 * math.sin(math.pi * i / 10)) for i in range(11)]])
    for s in (-0.52, 0.52):
        for y in (0.4, 1.9):
            k.box(mat("bh_door2", 0x5E2C20, 0.8), (0.7, 1.2, 0.08), (s, y, -0.68), G)
    k.box(white, (3.2, 0.24, 1.0), (0, 6.2, -0.3), G)
    k.pipe(white, [G(1.35 * math.cos(math.pi * i / 10), 6.4 + 1.1 * math.sin(math.pi * i / 10), -0.2) for i in range(11)], 0.16, 6)
    k.ball(white, 0.5, G(0, 6.95, -0.1), (0.5, 1, 1), 8, 5)
    vane(k, iron, gold, *G(0, 7.55, -0.2), 1.6, 0.4, False)

    # ---- the Schwab house: a Dutch gable of four storeys, white pilasters and cornices round red brick.
    Z = 11.3
    S = facing(20.1, Z, 1, 0)
    H = 7.5
    wall(k, white, S, -H, H, 0, 3.5, 0, 3)
    k.box(foot, (2 * H + 0.12, 0.7, 0.24), (0, 0, 0), S)
    for y in (1.1, 1.75, 2.4, 3.0):
        k.box(mat("bh_joint", 0xB4AE9F, 0.92), (2 * H, 0.06, 0.02), (0, y, 0.03), S)
    for i, s in enumerate((-6.0, -3.1, 0.0, 3.0, 5.9)):
        k.poly(white, S(s - 1.1, 0.7, 0.1), S(s + 1.1, 0.7, 0.1), S(s + 1.1, 3.2, 0.1), S(s - 1.1, 3.2, 0.1))
        k.poly(door if i in (0, 4) else dark, S(s - 0.86, 0.2 if i in (0, 4) else 0.85, 0.16), S(s + 0.86, 0.2 if i in (0, 4) else 0.85, 0.16), S(s + 0.86, 2.9, 0.16), S(s - 0.86, 2.9, 0.16))
        for q in range(-2, 3):
            k.box(white, (0.28, 0.6, 0.12), (s + q * 0.42, 2.9 + 0.08 * (2 - abs(q)), 0.12), S)
    wall(k, brick, S, -H, H, 3.5, 7.6, 0, 3)
    k.box(white, (2 * H + 0.2, 0.3, 0.3), (0, 3.45, 0.05), S)
    for s in (-5.8, -2.9, 0.0, 2.9, 5.8):
        if s == 0:
            k.poly(white, S(-0.5, 5.0, 0.1), S(0.5, 5.0, 0.1), S(0.5, 6.2, 0.1), S(0, 6.6, 0.1), S(-0.5, 6.2, 0.1))
            continue
        pane(k, white, dark, S, s, 4.7, 0.62, 2.0, 0.24)
    cornice = lambda half, y, d=0.0: k.cornice(white, S, -half, half, [(d, y - 0.55), (d + 0.12, y - 0.55), (d + 0.12, y - 0.2), (d + 0.35, y), (d + 0.35, y + 0.18), (d - 0.6, y + 0.2)])  # noqa: E731
    cornice(H + 0.3, 7.75)
    #      each storey: ( half, foot, top ), its pilasters and its windows.
    for w, y0, y1, posts, panes in ((6.3, 7.95, 12.0, (-6.0, -4.3, -2.7, 0, 2.7, 4.3, 6.0), (-1.4, 1.4)), (4.0, 12.2, 15.9, (-3.7, -2.0, 2.0, 3.7), ()), (2.1, 16.1, 18.8, (-1.8, 1.8), ())):
        wall(k, brick, S, -w, w, y0, y1, 0, 2.6)
        for s in posts:
            k.box(white, (0.46, y1 - y0 - 0.5, 0.2), (s, y0, 0.05), S)
            k.box(white, (0.62, 0.22, 0.3), (s, y1 - 0.72, 0.08), S)
        for s in panes:
            pane(k, white, dark, S, s, y0 + 0.8, 0.6, 2.0, 0.24)
        cornice(w + 0.35, y1 + 0.02)
        k.box(white, (2 * w, 0.24, 0.24), (0, y0, 0.05), S)
    for s in (-4.9, 4.9):
        k.poly(white, *disc(S, 0.45, 0.08, s, 10.2, 10))
        k.poly(brick, *disc(S, 0.28, 0.14, s, 10.2, 10))
    for s in (-1.4, 1.4):
        hoop(k, white, S, s, 11.0, 0.95, 0.24, 0, 0.2, 7)
    for s in (-0.72, 0.72):
        round_pane(k, white, mat("bh_glass", 0x27408A, 0.3, 0.2), S, s, 13.0, 14.9, 0.5, 0.2, 0, 7)
    hoop(k, white, S, 0, 14.6, 1.6, 0.22, 0, 0.16, 9)
    k.poly(white, *disc(S, 0.85, 0.1, 0, 17.5, 14))
    k.poly(brick, *disc(S, 0.55, 0.16, 0, 17.5, 12))
    k.ball(white, 0.3, S(0, 17.5, 0.2), (0.6, 1, 1), 7, 5)
    k.poly(white, S(-2.6, 19.0, 0.2), S(2.6, 19.0, 0.2), S(0, 20.5, 0.2))
    k.poly(brick, S(-1.7, 19.2, 0.26), S(1.7, 19.2, 0.26), S(0, 20.15, 0.26))
    for e in (-1, 1):
        a = [S(e * 2.75, 18.98, 0.4), S(0, 20.6, 0.4), S(0, 20.6, -0.9), S(e * 2.75, 18.98, -0.9)]
        k.poly(white, *(a if e > 0 else a[::-1]))
        quoins(k, white, S, e * H, 3.7, 7.2, -e, 0.9, 0.45, 0.1)
        for w, y, a, h in ((6.3, 8.0, 1.3, 2.6), (4.0, 12.2, 2.1, 2.6), (2.1, 16.1, 1.7, 2.2)):
            curl(k, white, S, e * w, y, e, a, h, -0.6, 0.12)
        for s, y, h in ((7.2, 7.95, 1.9), (5.9, 12.2, 1.9), (3.7, 16.1, 1.7), (2.3, 19.2, 1.3)):
            x, yy, z = S(e * s, y, -0.1)
            spikelet(k, white, x, yy, z, h, 0.26)
    x, y, z = S(0, 20.5, -0.2)
    k.turned(white, [(0.5, y), (0.4, y + 0.3), (0.5, y + 0.45), (0.2, y + 0.9)], 8, (x, 0, z))
    vane(k, iron, gold, x, y + 0.8, z, 4.6, 0.8)

    # ---- the slate roofs, steep as they were, and the walls under them.
    for w, y in ((9.3, 10.6), ):
        pitched(k, slate, -15.8, X - 0.25, C - 0.8 - w, C - 0.8 + w + 0.2, y - 0.2, 21.4)
    pitched(k, slate, 9.6, 19.8, Z - 7.4, Z + 7.4, 7.9, 18.9)
    side = facing(0.1, -15.0, 0, -1)
    wall(k, brick, side, -19.2, 16.2, 0, 10.4, 0, 3.5)
    quoins(k, white, side, -19.2, 0, 5.4, 1, 1.0, 0.5, 0.1)
    quoins(k, white, side, -16.2, 5.6, 10.4, 1, 1.0, 0.5, 0.1)
    k.box(white, (35.6, 0.4, 0.5), (-1.5, 10.1, 0.05), side)
    k.box(foot, (35.6, 0.7, 0.2), (-1.5, 0, 0.0), side)
    for s in spread(-13.6, 14, 4.6):
        round_pane(k, white, dark, side, s, 5.4, 8.6, 0.95, 0.24, 0, 8)
        pane(k, white, dark, side, s, 1.4, 0.9, 2.2, 0.24)
    east = facing(14.8, Z + 7.5, 0, 1)
    wall(k, brick, east, -5.3, 5.3, 0, 7.8, 0, 3)
    k.box(white, (10.6, 0.3, 0.4), (0, 7.6, 0.05), east)
    k.box(white, (10.6, 0.3, 0.3), (0, 3.45, 0.05), east)
    for e in (-1, 1):
        quoins(k, white, east, e * 5.3, 0, 7.6, -e, 0.9, 0.45, 0.1)
    for s in (-2.6, 0.4, 3.2):
        pane(k, white, dark, east, s, 4.6, 0.6, 2.0, 0.22)
        pane(k, white, dark, east, s, 1.1, 0.8, 1.9, 0.22)
    inner = facing(-3.3, 3.9, 0, 1)
    wall(k, brick, inner, -12.8, 12.8, 0, 10.4, 0, 3.5)
    for s in spread(-10.5, 10.5, 4.4):
        round_pane(k, white, dark, inner, s, 5.4, 8.6, 0.9, 0.24, 0, 8)
    back = facing(-16.0, C - 0.8, -1, 0)
    for w, y0, y1 in ((9.4, 0, 11.4), (7.6, 11.4, 14.2), (5.4, 14.2, 17.2), (3.2, 17.2, 20.0), (1.4, 20.0, 22.4)):
        wall(k, brick, back, -w, w, y0, y1, 0, 3)
        for e in (-1, 1):
            k.box(white, (0.9, 0.2, 2.1), (e * (w - 0.45), y1, -1.0), back)
            wall(k, brick, facing(-15.0, C - 0.8 + e * w, 0, e), -1.0, 1.0, y0, y1)
    for s in (-6, -2, 2, 6):
        round_pane(k, white, dark, back, s, 5.2, 8.4, 0.9, 0.22, 0, 7)
    b2 = facing(9.6, Z, -1, 0)
    wall(k, brick, b2, -7.5, 7.5, 0, 7.9, 0, 3)
    for w0, w1, y0, y1 in ((7.5, 3.8, 7.9, 13.4), (3.8, 0.2, 13.4, 18.9)):
        k.poly(brick, b2(-w0, y0, 0), b2(w0, y0, 0), b2(w1, y1, 0), b2(-w1, y1, 0))
    # ---- dormers with little pointed hats where the two roofs meet, and chimneys.
    for x, y, z in ((13.6, 11.2, 5.4), (10.8, 11.2, 4.4)):
        k.box(slate, (1.5, 1.9, 1.5), (x, y, z))
        k.turned(slate, [(1.35, y + 1.9), (0.5, y + 2.6), (0.06, y + 4.2)], 4, (x, 0, z), angle=20, turn=math.pi / 4)
        vane(k, iron, gold, x, y + 4.0, z, 1.8, 0.35, False)
        k.box(red, (0.06, 1.1, 0.9), (x + 0.76, y + 0.4, z))
    for x, y, z in ((2, 17, C + 3.4), (12, 13.6, Z + 3.4)):
        k.box(brick, (1.1, 4.0, 0.9), (x, y, z))
        k.box(white, (1.3, 0.2, 1.1), (x, y + 4.0, z))
    # ---- Roland on his fountain, out in the square.
    x, z = 45.0, 3.0
    k.box(red, (4.6, 0.3, 4.6), (x, -0.1, z))
    k.turned(red, [(1.9, 0.2), (1.9, 0.9), (2.0, 1.0), (1.2, 1.0), (1.05, 1.5), (1.05, 1.7)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
    k.turned(stone, [(1.0, 1.7), (0.95, 3.7), (1.2, 3.9), (1.25, 4.1), (1.0, 4.15), (0.85, 4.6)], 8, (x, 0, z), angle=20, turn=math.pi / 8)
    statue(k, stone, (x, 4.6, z), 4.1, 0, pose="cloak", triangles=1100)
    k.pipe(iron, [(x + 0.5, 6.6, z + 0.85), (x + 0.4, 10.0, z + 0.95)], 0.07, 4, 0.03)
    k.turned(stone, [(0.5, 0), (0.5, 0.04), (0.03, 0.08)], 4, (x + 0.7, 4.7, z - 0.2))
    shield = [(-0.62, 7.1), (0.62, 7.1), (0.6, 5.9), (0.35, 5.1), (0.0, 4.65), (-0.35, 5.1), (-0.6, 5.9)]
    k.poly(stone, *[(x + 0.95, y, z - 0.65 - s) for s, y in shield])
    k.poly(stone, *[(x + 0.8, y, z - 0.65 - s) for s, y in shield[::-1]])
    k.grid(stone, [[(x + d, y, z - 0.65 - s) for s, y in shield] for d in (0.8, 0.95)], True)
    return k.node("blackheads", 6.0, 0.45, 12)


# --------------------------------------------------------------------------------- the Freedom Monument
def star(k, m, x, y, z, r, d=0.16):
    """A five-pointed star standing on its two feet, facing x, ridged on both its faces."""
    ring = [(x, y + math.cos(TAU * i / 10) * r * (1 if i % 2 == 0 else 0.42), z + math.sin(TAU * i / 10) * r * (1 if i % 2 == 0 else 0.42)) for i in range(10)]
    for e in (-1, 1):
        tip = (x + e * d, y, z)
        for i in range(10):
            a, b = ring[i], ring[(i + 1) % 10]
            k.poly(m, *((tip, a, b) if e < 0 else (tip, b, a)))


def freedom_monument():
    # x down the boulevard to the old town (south-west); Liberty looks that way.
    k = Kit()
    red, pale, grey = mat("fm_red", 0x9A6B5E, 0.85), mat("fm_pale", 0xD6D0C0, 0.88), mat("fm_grey", 0xB5B6B2, 0.9)
    green, gold, dark, line = mat("fm_green", 0x4FA184, 0.7, 0.1), mat("fm_gold", 0xE8B43A, 0.3, 0.8), mat("fm_dark", 0x23282A, 0.9), mat("fm_line", 0x845A4F, 0.9)
    # ---- the round footing and its steps; the granite block; the terrace behind it with a stair up either side.
    for i, r in enumerate((16.2, 15.4, 14.6)):
        k.turned(red, [(r, 0.0 if i else -0.6), (r, 0.18 * (i + 1)), (r - 0.9, 0.18 * (i + 1))], 48, angle=30)
    k.poly(red, *[(14.0 * math.cos(-a), 0.54, 14.0 * math.sin(-a)) for a in (TAU * i / 48 for i in range(48))])
    B = 6.4

    def block(m, a, b, y0, y1, h0, h1, step=3.2):
        """A block on ( a, b ), h0 its half side below, h1 above."""
        for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            n, r = max(1, round(2 * h0 / step)), max(1, round((y1 - y0) / step))
            F = facing(a, b, nx, nz)
            k.grid(m, [[F(mix(-1, 1, i / n) * mix(h0, h1, j / r), mix(y0, y1, j / r), mix(h0, h1, j / r)) for i in range(n + 1)] for j in range(r + 1)], angle=20)
        k.poly(m, (a - h1, y1, b - h1), (a - h1, y1, b + h1), (a + h1, y1, b + h1), (a + h1, y1, b - h1))

    block(red, 0, 0, 0.5, 6.2, B, B - 0.25)
    for y in (1.7, 2.9, 4.1, 5.3):
        for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            k.box(line, (2 * B - 0.2, 0.05, 0.05), (0, y, B - 0.2 * (y / 6) + 0.0), facing(0, 0, nx, nz))
    cube(k, red, -14.2, -6.2, -8.4, 8.4, 0.4, 3.0, 3)
    for e in (-1, 1):
        for i in range(8):
            k.box(red, (6.6, 0.33 * (8 - i), 0.5), (-10.4, 0.4, e * (8.6 + 0.48 * i)))
        cube(k, red, -14.6, -13.4, *sorted((e * 8.2, e * 13.0)), 0.4, 3.6, 3)
        cube(k, red, -7.2, -6.0, *sorted((e * 6.0, e * 12.6)), 0.4, 2.2, 3)
    # ---- the pale tier: a block with its corners cut away for four groups in red granite, reliefs on its long sides.
    P = 4.9
    block(pale, 0, 0, 6.2, 10.9, P, P - 0.22, 2.4)
    k.turned(pale, [(P * 1.36, 10.85), (P * 1.36, 11.1), (P * 1.1, 11.5), (P * 0.9, 11.6)], 4, angle=20, turn=math.pi / 4)
    for nx, nz in ((0, 1), (0, -1)):
        F = facing(0, 0, nx, nz)
        k.relief(pale, lambda s, y, d, F=F: F(s, y, d + P - 0.1), -2.9, 2.9, 6.9, 10.4, 26, 14,
                 lambda s, y: 0.34 * max(0, math.sin(s * 3.1 + 0.4)) * (0.55 + 0.45 * math.sin(y * 2.2 + s)) * (1 if y < 9.9 - 0.3 * abs(math.sin(s * 2)) else 0.1))
    for ex in (-1, 1):
        for ez in (-1, 1):
            x, z = ex * (P + 0.1), ez * (P + 0.1)
            t = math.atan2(ez, ex)
            k.box(red, (2.3, 3.4, 2.3), (x - ex * 0.9, 6.2, z - ez * 0.9))
            statue(k, red, (x, 6.2, z), 4.6, t, pose="cloak" if ex > 0 else "robe", triangles=520)
            for e in (-1, 1):
                a = t + e * 0.95
                statue(k, red, (x + 1.25 * math.cos(a) - ex * 0.2, 6.2, z + 1.25 * math.sin(a) - ez * 0.2), 2.6, a, pose="robe" if e > 0 else "stride", triangles=330)
    # ---- the grey tier: Latvia with her sword before a round-topped slab, heroes and chained men round the shaft.
    block(grey, 0, 0, 11.5, 12.3, 4.1, 4.0, 2.6)
    block(grey, 0, 0, 12.3, 18.4, 2.5, 1.95, 2.0)
    F = facing(0, 0, 1, 0)
    slab = [(-1.35, 12.3), (1.35, 12.3)] + [(1.35 * math.cos(math.pi * i / 10), 19.4 + 1.35 * math.sin(math.pi * i / 10)) for i in range(11)]
    k.poly(grey, *[F(s, y, 2.75) for s, y in slab])
    k.grid(grey, [[F(s, y, d) for s, y in slab] for d in (1.4, 2.75)], True, 40)
    k.pipe(pale, [F(1.05 * math.cos(math.pi * i / 10), 19.4 + 1.05 * math.sin(math.pi * i / 10), 2.8) for i in range(11)], 0.09, 5)
    k.box(grey, (1.9, 1.0, 1.5), (0, 12.3, 3.0), F)
    statue(k, grey, F(0, 13.3, 3.1), 6.2, 0, pose="robe", triangles=1100)
    k.pipe(grey, [F(0, 17.0, 3.95), F(0, 13.4, 4.05)], 0.12, 4, 0.05)
    k.box(grey, (0.8, 0.16, 0.16), (0, 16.6, 3.95), F)
    for i, (nx, nz) in enumerate(((0, 1), (-1, 0), (0, -1))):
        G = facing(0, 0, nx, nz)
        k.box(grey, (2.4, 0.8, 1.2), (0, 12.3, 2.9), G)
        statue(k, grey, G(0, 13.1, 3.0), 5.2, math.atan2(nz, nx), pose=("stride", "robe", "god")[i], triangles=800)
    for ex in (-1, 1):
        for ez in (-1, 1):
            t = math.atan2(ez, ex)
            for e, h, q in ((0, 5.0, 2.75), (-1, 3.7, 3.55), (1, 3.5, 3.55)):
                a = t + e * 0.42
                r = q * 1.12
                k.box(grey, (1.3, 0.5, 1.3), (r * math.cos(a), 12.3, r * math.sin(a)))
                statue(k, grey, (r * math.cos(a), 12.8, r * math.sin(a)), h, a + e * 0.3, pose=("cloak", "nude", "robe")[(e + 1 + (ex > 0)) % 3], triangles=460)
    # ---- the shaft, its dark groove, the bronze leaves and Liberty with the three stars.
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        G = facing(0, 0, nx, nz)
        k.grid(pale, [[G(s * mix(1.72, 1.32, j / 6), mix(17.6, 33.4, j / 6), mix(1.72, 1.32, j / 6)) for s in (-1, 0, 1)] for j in range(7)], angle=20)
        if nx:
            k.grid(dark, [[G(s, y, d + 0.06) for s in (-0.09, 0.09)] for y, d in ((18.2, 1.70), (33.3, 1.32))])
        for y in range(19, 33, 2):
            w = mix(1.72, 1.32, (y - 17.6) / 15.8)
            k.box(mat("fm_joint", 0xB9B2A2, 0.9), (2 * w, 0.045, 0.03), (0, y, w + 0.005), G)
    k.turned(green, [(1.9, 33.3), (2.0, 33.5), (1.86, 33.7), (2.1, 34.7), (2.24, 35.05), (1.5, 35.1)], 4, angle=20, turn=math.pi / 4)
    for nx, nz in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        G = facing(0, 0, nx, nz)
        for i in range(9):
            s = -1.28 + 0.32 * i
            k.pipe(green, [G(s, 33.7, 1.36), G(s * 1.06, 34.4, 1.52), G(s * 1.12, 35.0, 1.78)], [0.13, 0.17, 0.12], 5)
    k.box(green, (1.7, 0.5, 1.7), (0, 35.05, 0))
    person(k, green, (0, 35.5, 0), 0, 5.6, arms=((0.02, 1.24, 0.1), (0.02, 1.24, -0.1)), gown=True)
    k.pipe(green, [(-0.16, 40.7, 0), (-0.4, 39.8, 0), (-0.42, 38.0, 0), (-0.5, 35.6, 0)], [0.22, 0.42, 0.4, 0.62], 7)
    k.turned(gold, [(0.52, 38.4), (0.56, 38.5), (0.52, 38.6)], 10)
    for y, z in ((42.75, -0.42), (42.75, 0.42), (43.45, 0.0)):
        star(k, gold, 0.1, y, z, 0.46)
    return k.node("freedom-monument", 5.0, 0.5, 14)


# --------------------------------------------------------------------------------- the Nativity Cathedral
def nativity():
    # x to the park and the old town (south-west), z to the apse (north-west); the bell tower stands off to the south-east, at z = -36.
    k = Kit()
    cream, rust, trim = mat("nv_cream", 0xDACAAF, 0.92), mat("nv_rust", 0xB99C8A, 0.93), mat("nv_trim", 0xEDE3C9, 0.88)
    gold, black, roof = mat("nv_gold", 0xE3AE36, 0.32, 0.75), mat("nv_black", 0x363B42, 0.6, 0.25), mat("nv_roof", 0x8E6F69, 0.8, 0.1)
    dark, foot, white = mat("nv_dark", 0x2E3438, 0.35, 0.2), mat("nv_foot", 0xB9AFA0, 0.95), mat("nv_white", 0xF2EFE6, 0.8)

    def striped(F, s0, s1, y0, y1, step=3.6, each=0.68):
        """Courses of cream brick with thinner ones of red between them."""
        y, i = y0, 0
        while y < y1 - 0.02:
            t = min(y1, y + (each * 0.66 if i % 2 == 0 else each * 0.34))
            wall(k, cream if i % 2 == 0 else rust, F, s0, s1, y, t, 0, step)
            y, i = t, i + 1

    def drum(x, z, r, y0, y1, n, each=0.68):
        y, i = y0, 0
        while y < y1 - 0.02:
            t = min(y1, y + (each * 0.66 if i % 2 == 0 else each * 0.34))
            k.turned(cream if i % 2 == 0 else rust, [(r, y), (r, t)], n, (x, 0, z), angle=40)
            y, i = t, i + 1

    def light(F, s, y0, y1, w, d=0.0, deep=True):
        """A round-headed window in a pale frame with a lattice in it."""
        arched(k, trim, F, s, y0 - 0.12, y1 + 0.26, w + 0.26, d + 0.07, 8)
        arched(k, dark, F, s, y0, y1, w, d + 0.13, 8)
        if deep:
            k.box(trim, (0.09, y1 - y0, 0.06), (s, y0, d + 0.15), F)
            for i in range(1, int((y1 - y0) / 0.8) + 1):
                k.box(trim, (2 * w - 0.1, 0.08, 0.06), (s, y0 + 0.8 * i - 0.2, d + 0.15), F)

    def cornice(F, s0, s1, y, out=0.5, h=0.8):
        k.cornice(trim, F, s0, s1, [(0, y - h), (out * 0.35, y - h), (out * 0.35, y - h * 0.55), (out, y - h * 0.15), (out, y), (-0.4, y + 0.02)])
        for s in spread(s0 + 0.3, s1 - 0.3, 0.62):
            k.poly(rust, F(s - 0.13, y - h * 0.96, out * 0.35 + 0.05), F(s + 0.13, y - h * 0.96, out * 0.35 + 0.05), F(s + 0.13, y - h * 0.62, out * 0.35 + 0.05), F(s - 0.13, y - h * 0.62, out * 0.35 + 0.05))

    def cross(x, y, z, h):
        k.turned(gold, [(0.05, y - 0.2), (h * 0.12, y), (h * 0.12, y + h * 0.12), (0.03, y + h * 0.26)], 8, (x, 0, z))
        k.box(gold, (0.1, h, 0.1), (x, y, z))
        for t, w in ((0.68, 0.46), (0.84, 0.22)):
            k.box(gold, (0.1, 0.1, h * w), (x, y + h * t, z))

    def turret(x, z, r, y0, y1, cap, ribs, n=8, big=False):
        """A round tower: two courses of windows, an arcade of little columns under the eaves, a ribbed dome with a cross."""
        segs = n * 4
        drum(x, z, r, y0, y1 - r * 0.62, segs)
        k.turned(trim, [(r, y0), (r + 0.28, y0 + 0.1), (r + 0.28, y0 + 0.5), (r, y0 + 0.7)], segs, (x, 0, z))
        yb = y1 - r * 0.62
        k.turned(trim, [(r, yb - 0.3), (r + 0.24, yb - 0.15), (r + 0.24, yb + 0.1), (r - 0.14, yb + 0.12), (r - 0.14, y1 - 0.45), (r + 0.3, y1 - 0.4), (r + 0.42, y1 - 0.1), (r + 0.42, y1), (r * 0.98, y1 + 0.05)], segs, (x, 0, z))
        for i in range(n * 2):
            a = TAU * (i + 0.5) / (n * 2)
            F = facing(x + (r - 0.14) * math.cos(a), z + (r - 0.14) * math.sin(a), math.cos(a), math.sin(a))
            w = TAU * r / (n * 2) * 0.3
            arched(k, dark if i % 2 else rust, F, 0, yb + 0.12, y1 - 0.55, w, 0.05, 6)
            b = TAU * i / (n * 2)
            k.pipe(white, [(x + (r + 0.12) * math.cos(b), y, z + (r + 0.12) * math.sin(b)) for y in (yb + 0.1, y1 - 0.42)], 0.11 if not big else 0.16, 5, caps=False)
        for i in range(n):
            a = TAU * (i + 0.5) / n
            F = facing(x + r * math.cos(a), z + r * math.sin(a), math.cos(a), math.sin(a))
            h = (yb - y0) * 0.56
            light(F, 0, y0 + (yb - y0) * 0.2, y0 + (yb - y0) * 0.2 + h, TAU * r / n * 0.2, 0.02, big)
            hoop(k, trim, F, 0, y0 + (yb - y0) * 0.2 + h - TAU * r / n * 0.2, TAU * r / n * 0.32, 0.2, 0, 0.18, 7)
        R = r * 0.98
        rise = R * 1.04
        k.turned(cap, [(R * math.cos(t), y1 + 0.05 + rise * math.sin(t)) for t in (math.pi / 2 * i / 9 for i in range(10))][:-1] + [(0.06, y1 + 0.05 + rise)], segs, (x, 0, z), angle=50)
        for i in range(n * 2 if not big else n * 3):
            a = TAU * i / (n * 2 if not big else n * 3)
            k.pipe(ribs, [(x + (R + 0.04) * math.cos(t) * math.cos(a), y1 + 0.05 + rise * math.sin(t) + 0.04, z + (R + 0.04) * math.cos(t) * math.sin(a)) for t in (math.pi / 2 * j / 6 * 0.96 for j in range(7))], 0.09 if not big else 0.14, 4, caps=False)
        cross(x, y1 + rise + 0.05, z, r * 0.62)

    # ---- the body: four arms, a round gable over the two that have porches; a block with a facet across each corner between them.
    A, W, T = 17.2, 7.05, 13.6
    for e in (-1, 1):
        F = facing(e * A, 0, e, 0)
        striped(F, -W, W, 1.3, 10.4)
        k.box(foot, (2 * W + 0.4, 1.3, 0.5), (0, 0, 0.0), F)
        # the round gable, its courses cut to the arch, and rays of brick round the great window.
        rows = []
        y, i = 10.4, 0
        while y < 10.4 + W - 0.05:
            t = min(10.4 + W - 0.02, y + (0.61 if i % 2 == 0 else 0.31))
            a, b = (math.sqrt(max(0.0, W * W - (q - 10.4) ** 2)) for q in (y, t))
            k.poly(cream if i % 2 == 0 else rust, F(-a, y, 0), F(a, y, 0), F(b, t, 0), F(-b, t, 0))
            y, i = t, i + 1
        hoop(k, trim, F, 0, 10.4, W - 0.35, 0.75, -0.6, 0.45, 22)
        k.grid(roof, [[(e * x, 10.4 + (W + 0.42) * math.sin(math.pi * j / 22), (W + 0.42) * math.cos(math.pi * j / 22) * e) for j in range(23)] for x in (A + 0.42, 3.0)][::1 if e > 0 else 1], angle=40)
        for j in range(17):
            a0, a1 = (math.pi * (j + q) / 17 for q in (0.02, 0.98))
            k.poly(trim if j % 2 else rust, *[F(r * math.cos(a), 10.4 + r * math.sin(a), 0.1) for r, a in ((3.7, a0), (5.3, a0), (5.3, a1), (3.7, a1))])
        hoop(k, trim, F, 0, 10.4, 3.35, 0.36, 0, 0.3, 16)
        k.poly(trim, *[F(3.4 * math.cos(math.pi * j / 14), 10.4 + 3.4 * math.sin(math.pi * j / 14), 0.1) for j in range(15)])
        k.poly(trim, F(-3.4, 8.6, 0.1), F(3.4, 8.6, 0.1), F(3.4, 10.4, 0.1), F(-3.4, 10.4, 0.1))
        for s, y0, y1 in ((-2.2, 8.9, 11.6), (0, 8.9, 13.2), (2.2, 8.9, 11.6)):
            light(F, s, y0, y1, 0.72, 0.08)
            for q in (-1.02, 1.02):
                k.pipe(white, [F(s + q, y0 - 0.1, 0.34), F(s + q, y1 - 0.7, 0.34)], 0.12, 6, caps=False)
        for s in (-W + 0.35, W - 0.35):
            k.box(trim, (0.7, 0.9, 0.5), (s, 9.6, 0.1), F)
        cornice(F, -W - 0.1, -4.0, 8.3)
        cornice(F, 4.0, W + 0.1, 8.3)
        # the porch: a round arch on paired white columns, a kokoshnik gable over it.
        G = facing(e * 21.8, 0, e, 0)
        k.arch(cream, G, -2.9, 2.9, 1.2, 7.0, 0, 1.55, 4.5, None, 0.7, 12, (0.3, 0.14))
        k.poly(mat("nv_door", 0x54392B, 0.8), *[G(p, q, -4.2) for p, q in [(-1.6, 1.2), (1.6, 1.2)] + [(1.6 * math.cos(math.pi * j / 10), 4.6 + 1.6 * math.sin(math.pi * j / 10)) for j in range(11)]])
        for q in (-1, 1):
            S = facing(e * 19.5, q * e * 2.9, 0, q * e)
            striped(S, -2.3, 2.3, 1.2, 7.0)
            for s, d in ((q * 2.0, 0.42), (q * 2.62, 0.42)):
                x, _, z = G(s, 0, d)
                k.turned(white, [(0.36, 1.2), (0.36, 1.5), (0.26, 1.6), (0.24, 4.2), (0.36, 4.5), (0.36, 4.7)], 10, (x, 0, z))
            k.box(trim, (1.5, 0.5, 0.9), (q * 2.3, 4.7, 0.3), G)
        gable = [(-3.3, 6.9), (3.3, 6.9), (3.3, 7.4), (2.4, 8.0), (1.3, 8.7), (0.5, 9.2), (0, 9.8), (-0.5, 9.2), (-1.3, 8.7), (-2.4, 8.0), (-3.3, 7.4)]
        k.poly(cream, *[G(s, y, 0.16) for s, y in gable])
        k.pipe(trim, [G(s, y, 0.16) for s, y in gable[2:]], 0.2, 5)
        k.grid(black, [[G(s, y + 0.12, d) for s, y in gable[2:]] for d in (0.3, -4.6)], angle=50)
        k.poly(gold, *disc(G, 0.42, 0.24, 0, 8.3, 12))
        cross(*G(0, 9.8, 0.0), 1.5)
        k.box(foot, (6.6, 1.2, 5.2), (0, 0, -2.4), G)
        for i in range(6):
            k.box(foot, (5.4, 0.2 * (6 - i), 0.42), (0, 0, 0.2 + 0.4 * (i + 0.5)), G)
    #      the corner blocks: a facet looking out between the arms, its own small gable, windows by twos.
    for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        n = (sx * math.sqrt(0.5), sz * math.sqrt(0.5))
        F = facing(19.0 * n[0], 19.0 * n[1], *n)
        w = 3.4
        striped(F, -w, w, 1.3, T)
        k.box(foot, (2 * w + 0.4, 1.3, 0.5), (0, 0, 0), F)
        for e in (-1, 1):
            # its returns to the arms' walls.
            p, q = F(e * w, 0, 0), F(e * w, 0, -5.8)
            m = ((p[0] + q[0]) / 2, (p[2] + q[2]) / 2)
            t = (F(e, 0, 0)[0] - F(0, 0, 0)[0], F(e, 0, 0)[2] - F(0, 0, 0)[2])
            striped(facing(*m, *t), -2.9, 2.9, 1.3, T)
        for s in (-1.35, 1.35):
            light(F, s, 3.2, 6.6, 0.62)
        for s in (-1.25, 0, 1.25):
            light(F, s, 9.5, 11.8 if s else 12.4, 0.42, 0, False)
            for q in (-0.62, 0.62):
                k.pipe(white, [F(s + q, 9.4, 0.26), F(s + q, 11.4, 0.26)], 0.1, 5, caps=False)
        cornice(F, -w - 0.1, w + 0.1, 8.3)
        cornice(F, -w - 0.3, w + 0.3, T, 0.7, 1.0)
        k.poly(cream, F(-w - 0.4, T, 0.1), F(w + 0.4, T, 0.1), F(0, T + 1.9, 0.1))
        for e in (-1, 1):
            a = [F(e * (w + 0.9), T - 0.1, 0.7), F(0, T + 2.1, 0.7), F(0, T + 2.1, -9), F(e * (w + 0.9), T - 0.1, -9)]
            k.poly(roof, *(a if e > 0 else a[::-1]))
        k.turned(foot, [(3.5, T - 0.6), (3.4, T + 0.6), (3.05, T + 1.7)], 28, (11.0 * n[0], 0, 11.0 * n[1]))
        turret(11.0 * n[0], 11.0 * n[1], 2.95, T + 1.5, 24.6, black, gold)
    #      the walls between a facet and its arms.
    for sx in (-1, 1):
        for sz in (-1, 1):
            striped(facing(sx * (A - 1.4), sz * W, 0, sz), -1.5, 1.5, 1.3, 10.4)
            striped(facing(sx * W, sz * (A - 1.4), sx, 0), -1.5, 1.5, 1.3, 10.4)
    k.turned(roof, [(14.6, T - 0.6), (9.0, T + 2.6), (6.6, T + 3.6)], 8, angle=20, turn=math.pi / 8)
    turret(0, 0, 5.9, 16.8, 29.2, gold, gold, 12, True)
    # ---- the apse, round, under half a dark dome.
    drum(0, 19.3, 5.2, 1.3, 8.6, 32)
    k.turned(foot, [(5.5, 0), (5.5, 1.2), (5.2, 1.35)], 32, (0, 0, 19.3))
    k.turned(trim, [(5.2, 8.0), (5.5, 8.4), (5.6, 8.8), (5.1, 8.85)], 32, (0, 0, 19.3))
    k.turned(black, [(5.1 * math.cos(t), 8.8 + 4.4 * math.sin(t)) for t in (math.pi / 2 * i / 7 for i in range(7))] + [(0.05, 13.2)], 32, (0, 0, 19.3), angle=50)
    for a in (0.0, 0.62, 1.24, 1.9, 2.52, 3.14):
        light(facing(5.2 * math.cos(a), 19.3 + 5.2 * math.sin(a), math.cos(a), math.sin(a)), 0, 3.4, 7.2, 0.7)
    F = facing(0, A, 0, 1)
    striped(F, -W, W, 1.3, 13.6)
    for e in (-1, 1):
        a = [(e * (W + 0.5), 13.4, A + 0.5), (0, 16.4, A + 0.5), (0, 16.4, 3), (e * (W + 0.5), 13.4, 3)]
        k.poly(roof, *(a if e < 0 else a[::-1]))
    k.poly(cream, F(-W, 13.6, 0), F(W, 13.6, 0), F(0, 16.4, 0))
    cornice(F, -W, W, 13.6, 0.5, 0.9)
    # ---- the nave, out to the bell tower.
    N0, N1 = -7.0, -26.0
    for e in (-1, 1):
        S = facing(e * W, (N0 + N1) / 2 - 4, e, 0)
        L = 5.6
        striped(S, -L, L, 1.3, 11.6)
        k.box(foot, (2 * L, 1.3, 0.5), (0, 0, 0), S)
        cornice(S, -L, L, 11.6)
        cornice(S, -L, L, 7.4)
        for s in (-3.2, 1.0):
            for q in (-0.8, 0.8):
                light(S, s + q, 2.8, 5.8, 0.52, 0, False)
        for s in (-2.6, 2.2):
            for q in (-1.1, 0, 1.1):
                light(S, s + q, 8.2, 10.1, 0.38, 0, False)
        a = [(e * (W + 0.5), 11.5, N1 - 0.3), (0, 14.4, N1 - 0.3), (0, 14.4, -6), (e * (W + 0.5), 11.5, -6)]
        k.poly(roof, *(a if e > 0 else a[::-1]))
    F = facing(0, N1, 0, -1)
    striped(F, -W, W, 1.3, 11.6)
    k.poly(cream, F(-W, 11.6, 0), F(W, 11.6, 0), F(0, 14.3, 0))
    cornice(F, -W, W, 11.6)
    # ---- the bell tower: a square of four faces with a round gable each, round corners with little domes, an open lantern under gold.
    Z = -36.0
    cube(k, cream, -3.6, 3.6, -31.5, -25.5, 1.3, 7.0, 3)
    k.poly(roof, (-3.8, 7.05, -31.6), (3.8, 7.05, -31.6), (3.8, 7.05, -25.5), (-3.8, 7.05, -25.5))
    for i, (nx, nz) in enumerate(((1, 0), (0, 1), (-1, 0), (0, -1))):
        F = facing(5.0 * nx, Z + 5.0 * nz, nx, nz)
        striped(F, -3.4, 3.4, 1.3, 13.2, 3.4)
        k.box(foot, (7.6, 1.3, 0.5), (0, 0, 0), F)
        cornice(F, -3.6, 3.6, 8.0, 0.4, 0.7)
        for s in (-1.1, 1.1):
            light(F, s, 8.9, 11.4, 0.62, 0, False)
            k.poly(rust, *[F(s + q, y, 0.18) for q, y in ((-0.5, 9.0), (0.5, 9.0), (0.5, 11.0), (-0.5, 11.0))])
        k.pipe(white, [F(0, 8.8, 0.3), F(0, 11.2, 0.3)], 0.16, 6)
        for j in range(13):
            a0, a1 = (math.pi * (j + q) / 13 for q in (0.02, 0.98))
            k.poly(cream if j % 2 else rust, *[F(r * math.cos(a), 12.0 + r * math.sin(a), 0.06) for r, a in ((2.1, a0), (3.5, a0), (3.5, a1), (2.1, a1))])
        k.poly(trim, *[F(2.1 * math.cos(math.pi * j / 12), 12.0 + 2.1 * math.sin(math.pi * j / 12), 0.08) for j in range(13)])
        k.poly(dark, *disc(F, 0.45, 0.14, 0, 12.8, 12))
        hoop(k, trim, F, 0, 12.0, 3.45, 0.55, -1.2, 0.4, 16)
        k.box(trim, (1.2, 0.6, 0.6), (-3.7, 11.6, 0.1), F)
        k.box(trim, (1.2, 0.6, 0.6), (3.7, 11.6, 0.1), F)
        if nz < 0:
            k.poly(mat("nv_door", 0x54392B, 0.8), *[F(p, q, 0.12) for p, q in [(-1.3, 1.3), (1.3, 1.3)] + [(1.3 * math.cos(math.pi * j / 10), 4.8 + 1.3 * math.sin(math.pi * j / 10)) for j in range(11)]])
            hoop(k, trim, F, 0, 4.8, 1.3, 0.7, 0, 0.9, 12)
            for q in (-1, 1):
                for s in (1.55, 2.15):
                    x, _, z = F(q * s, 0, 0.7)
                    k.turned(white, [(0.34, 1.3), (0.34, 1.6), (0.25, 1.7), (0.23, 4.1), (0.34, 4.4), (0.34, 4.7)], 10, (x, 0, z))
            for j in range(6):
                k.box(foot, (5.4, 0.2 * (6 - j), 0.42), (0, 0, 0.6 + 0.4 * (j + 0.5)), F)
        elif nx:
            for s in (-1.1, 1.1):
                light(F, s, 3.0, 6.2, 0.6)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 4.6, Z + sz * 4.6
            drum(x, z, 1.75, 0, 10.6, 16)
            k.turned(trim, [(1.75, 7.3), (2.05, 7.7), (2.05, 8.0), (1.6, 8.05)], 16, (x, 0, z))
            k.turned(trim, [(1.75, 10.2), (2.1, 10.5), (2.1, 10.9), (1.6, 10.95)], 16, (x, 0, z))
            k.turned(black, [(1.7 * math.cos(t), 10.9 + 1.6 * math.sin(t)) for t in (math.pi / 2 * i / 6 for i in range(6))] + [(0.05, 12.5)], 16, (x, 0, z), angle=50)
            cross(x, 12.5, z, 0.9)
    k.turned(trim, [(5.4, 14.6), (4.6, 15.3), (4.3, 16.4), (4.5, 16.6), (4.5, 16.9), (3.6, 17.0)], 8, (0, 0, Z), angle=20, turn=math.pi / 8)
    for i in range(8):
        a = TAU * i / 8 + math.pi / 8
        c, s = math.cos(a), math.sin(a)
        for q in (-0.16, 0.16):
            k.pipe(white, [(3.55 * c - q * s * 1.6, y, Z + 3.55 * s + q * c * 1.6) for y in (16.9, 19.4)], 0.17, 6, caps=False)
        b = a + math.pi / 8
        F = facing(3.3 * math.cos(b), Z + 3.3 * math.sin(b), math.cos(b), math.sin(b))
        k.arch(cream, F, -1.38, 1.38, 16.9, 21.2, 0, 0.92, 19.3, None, 0.5, 8, (0.2, 0.12))
        k.poly(rust, *[F(p, q, -0.6) for p, q in ((-0.9, 17.0), (0.9, 17.0), (0.9, 18.3), (-0.9, 18.3))])
    k.turned(trim, [(3.5, 21.0), (4.0, 21.3), (4.1, 21.7), (3.4, 21.8)], 24, (0, 0, Z))
    R = 3.45
    k.turned(gold, [(R * math.cos(t), 21.75 + R * 1.05 * math.sin(t)) for t in (math.pi / 2 * i / 9 for i in range(9))] + [(0.06, 21.75 + R * 1.05)], 32, (0, 0, Z), angle=50)
    for i in range(16):
        a = TAU * i / 16
        k.pipe(gold, [((R + 0.04) * math.cos(t) * math.cos(a), 21.78 + R * 1.05 * math.sin(t), Z + (R + 0.04) * math.cos(t) * math.sin(a)) for t in (math.pi / 2 * j / 6 * 0.96 for j in range(7))], 0.09, 4, caps=False)
    cross(0, 21.75 + R * 1.05, Z, 2.4)
    return k.node("nativity-riga", 6.0, 0.5, 12)


# --------------------------------------------------------------------------------- St Peter's and the Dom
def eight(k, m, prof, at, turn=math.pi / 8, angle=25):
    k.turned(m, prof, 8, at, angle=angle, turn=turn)


def belfry(k, post, floor_, dark, at, r, y0, y1, n=8, w=0.42):
    """An open lantern: a floor, eight posts with little arches between them, a rail, the dusk inside."""
    x, _, z = at
    eight(k, floor_, [(r * 1.12, y0), (r * 1.2, y0 + 0.25), (r * 1.2, y0 + 0.5), (r * 0.5, y0 + 0.52)], at)
    eight(k, dark, [(r * 0.5, y0 + 0.5), (r * 0.5, y1)], at)
    for i in range(n):
        a = TAU * i / n + math.pi / 8
        px, pz = x + r * 0.98 * math.cos(a), z + r * 0.98 * math.sin(a)
        k.turned(post, [(w * 1.5, y0 + 0.5), (w * 1.5, y0 + 1.5), (w, y0 + 1.6), (w * 0.9, y1 - 0.9), (w * 1.6, y1 - 0.6), (w * 1.6, y1)], 6, (px, 0, pz))
        b = a + math.pi / n
        half = r * math.sin(math.pi / n)
        F = facing(x + r * math.cos(math.pi / n) * 0.98 * math.cos(b), z + r * math.cos(math.pi / n) * 0.98 * math.sin(b), math.cos(b), math.sin(b))
        k.box(post, (2 * half, 0.16, 0.2), (0, y0 + 1.42, 0), F)
        for s in spread(-half + w, half - w, 0.5):
            k.box(post, (0.12, 0.9, 0.12), (s, y0 + 0.5, 0), F)
        rise = min(half * 0.8, (y1 - y0) * 0.24)
        pts = [(half * math.cos(math.pi * j / 6), y1 - rise + rise * 0.8 * math.sin(math.pi * j / 6)) for j in range(7)]
        k.grid(post, [[F(s, y, 0.1) for s, y in pts], [F(s, y1 + 0.05, 0.1) for s, _ in pts]], angle=20)


def st_peters():
    # x to the west front (264.8), z to the north; the tower rises from the middle of the front, the round choir lies at x = -46.
    k = Kit()
    face, brick, pale = mat("rp_face", 0x927A69, 0.95), mat("rp_brick", 0x96604A, 0.94), mat("rp_pale", 0xC9BDA6, 0.9)
    copper, green, post = mat("rp_copper", 0x6C7258, 0.7, 0.2), mat("rp_green", 0x7FA896, 0.65, 0.15), mat("rp_post", 0x5F7A6C, 0.75, 0.15)
    dark, roof, gold, black = mat("rp_dark", 0x2A3034, 0.4, 0.2), mat("rp_roof", 0x4C4B49, 0.8, 0.15), mat("rp_gold", 0xE1AE38, 0.35, 0.75), mat("rp_black", 0x22272A, 0.8)
    lime = mat("rp_lime", 0xA99685, 0.95)
    X, W = 38.4, 17.6
    F = facing(X, -0.3, 1, 0)
    # ---- the front: a great wall of worn stone, swept up to the tower in two long curves.
    wall(k, face, F, -W, W, 0, 25.6, 0, 3.4)
    half = 6.9
    sweep = [(W, 25.6), (W - 0.2, 27.4)] + [(half + (W - 0.6 - half) * (1 - math.sin(math.pi / 2 * t)) ** 1.15, 27.4 + 13.0 * t ** 1.55) for t in (i / 9 for i in range(10))]
    for (a, y0), (b, y1) in zip(sweep, sweep[1:]):
        for e in (-1, 1):
            q = [F(e * half, y0, 0), F(e * a, y0, 0), F(e * b, y1, 0), F(e * half, y1, 0)]
            k.poly(face, *(q if e > 0 else q[::-1]))
    for e in (-1, 1):
        k.grid(pale, [[F(e * a, y, d) for a, y in sweep[1:]] for d in ((0.3, -1.2) if e > 0 else (-1.2, 0.3))], angle=50)
        k.poly(pale, *disc(F, 1.15, 0.34, e * (W - 1.0), 27.6, 14))
        k.poly(face, *disc(F, 0.7, 0.42, e * (W - 1.0), 27.6, 12))
        x, y, z = F(e * (W + 0.1), 25.9, -0.4)
        k.turned(pale, [(0.55, y), (0.55, y + 0.8), (0.3, y + 1.0), (0.6, y + 1.6), (0.42, y + 2.1), (0.1, y + 2.8)], 8, (x, 0, z))
        for s, w in ((e * (half + 0.2), 1.6), (e * (W - 0.6), 1.2)):
            k.box(face, (w, 25.6, 0.5), (s, 0, 0.1), F)
        k.box(pale, (2.2, 2.2, 0.8), (e * (half + 0.2), 25.8, 0.2), F)
    k.cornice(pale, F, -W - 0.2, W + 0.2, [(0, 24.4), (0.3, 24.4), (0.3, 25.0), (0.75, 25.5), (0.75, 25.9), (-0.3, 26.0)])
    k.box(face, (2 * W, 1.2, 0.7), (0, 0, 0.1), F)
    # the light stones let into the dark ones.
    for i in range(260):
        a, b = math.sin(i * 12.9898) * 43758.5453, math.sin(i * 78.233) * 12543.123
        s, y = (a - math.floor(a)) * 2 - 1, (b - math.floor(b))
        y = 9 + 30 * y
        lim = W - 0.8 if y < 24 else half - 0.8
        if 24 < y < 26.2:
            continue
        w, h = 0.45 + 0.9 * abs(math.sin(i * 3.1)), 0.32
        s *= lim
        k.poly(lime, F(s - w, y, 0.05), F(s + w, y, 0.05), F(s + w, y + h, 0.05), F(s - w, y + h, 0.05))
    # three tall windows over three stone doors.
    for s, w, y1 in ((-11.6, 1.15, 17.6), (0, 1.6, 19.6), (11.6, 1.15, 17.6)):
        arched(k, face, F, s, 10.6, y1 + 0.4, w + 0.4, 0.12, 10)
        arched(k, dark, F, s, 11.0, y1, w, 0.18, 10)
        hoop(k, brick, F, s, y1 - w, w, 0.4, 0, 0.3, 10)
        for q in ((-0.5, 0, 0.5) if w > 1.5 else (-0.35, 0.35)):
            k.box(face, (0.12, y1 - 11.0 - w * 0.2, 0.1), (s + q * w, 11.0, 0.22), F)
        for y in range(12, int(y1), 1):
            k.box(face, (2 * w, 0.08, 0.08), (s, y + 0.2, 0.22), F)
    for s, big in ((-11.6, 1.0), (0, 1.25), (11.6, 1.0)):
        g = big
        for e in (-1, 1):
            for q in (2.0, 3.0):
                x, _, z = F(s + e * q * g, 0, 0.75)
                k.box(pale, (0.95 * g, 1.5, 0.95 * g), (s + e * q * g, 0, 0.75), F)
                k.turned(pale, [(0.42 * g, 1.5), (0.42 * g, 1.7), (0.33 * g, 1.8), (0.28 * g, 5.6 * g), (0.42 * g, 6.0 * g), (0.45 * g, 6.2 * g)], 10, (x, 0, z))
            k.box(pale, (1.9 * g, 0.9 * g, 1.3), (s + e * 2.5 * g, 6.2 * g, 0.6), F)
            k.pipe(pale, [F(s + e * a * g, b * g, 0.9) for a, b in ((3.3, 7.2), (2.7, 7.5), (2.0, 8.3), (1.3, 8.5))], 0.26 * g, 6)
            x, y, z = F(s + e * 2.5 * g, 7.2 * g, 0.7)
            statue(k, pale, (x, y, z), 2.1 * g, 0, triangles=300)
        k.arch(pale, F, s - 1.75 * g, s + 1.75 * g, 0, 6.2 * g, s, 1.15 * g, 3.7 * g, None, 0.6, 10, (0.3, 0.16))
        k.poly(black, *[F(s + p, q, 0.16) for p, q in [(-1.15 * g, 0), (1.15 * g, 0)] + [(1.15 * g * math.cos(math.pi * i / 10), 3.7 * g + 1.15 * g * math.sin(math.pi * i / 10)) for i in range(11)]])
        k.box(pale, (4.0 * g, 0.5 * g, 1.1), (s, 6.3 * g, 0.5), F)
        k.box(pale, (1.4 * g, 1.6 * g, 0.7), (s, 6.8 * g, 0.5), F)
        x, y, z = F(s, 8.4 * g, 0.6)
        statue(k, pale, (x, y, z), 2.3 * g, 0, triangles=300)
        for i in range(3):
            k.box(pale, (6.8 * g, 0.18 * (3 - i), 0.45), (s, 0, 1.5 + 0.42 * i), F)
    # ---- the tower: square to 45 m, eight-sided to 58, then three bells of copper and three open lanterns, and the needle.
    cx, cz = X - 7.0, -0.3
    for n, half_, y0 in (((1, 0), half, 25.6), ((-1, 0), half, 26.0), ((0, 1), 7.0, 25.6), ((0, -1), 7.0, 25.6)):
        G = facing(cx + 7.0 * n[0], cz + half_ * n[1] if n[1] else cz, *n)
        h = half if n[0] else 7.0
        wall(k, face, G, -h, h, y0, 43.6, 0, 3.4)
        for e in (-1, 1):
            k.box(face, (1.3, 43.6 - y0, 0.35), (e * (h - 0.6), y0, 0.05), G)
        for y in (28.4, 36.8):
            for s in (-2.2, 2.2):
                arched(k, pale if n[0] < 0 else brick, G, s, y - 0.2, y + 3.4, 1.15, 0.08, 8)
                arched(k, dark, G, s, y, y + 3.1, 0.9, 0.14, 8)
    k.band(pale, [(cx - 7.0, cz - half), (cx + 7.0, cz - half), (cx + 7.0, cz + half), (cx - 7.0, cz + half)], [(0, 42.6), (0.3, 42.6), (0.4, 43.4), (0.95, 43.9), (0.95, 44.4), (-1.5, 44.7)])
    at = (cx, 0, cz)
    R = 6.7
    k.turned(face, [(R + 0.5, 44.4), (R + 0.5, 45.4), (R, 45.7)] + [(R - 0.03 * j, 45.7 + 2.9 * j) for j in range(1, 5)], 8, at, angle=20, turn=math.pi / 8)
    for i in range(8):
        b = TAU * i / 8
        ap = R * math.cos(math.pi / 8)
        G = facing(cx + ap * math.cos(b), cz + ap * math.sin(b), math.cos(b), math.sin(b))
        for y in (47.2, 52.2):
            arched(k, brick, G, 0, y - 0.2, y + 3.1, 1.05, 0.07, 8)
            arched(k, dark, G, 0, y, y + 2.8, 0.8, 0.13, 8)
        for e in (-1, 1):
            k.box(face, (0.7, 11.4, 0.4), (e * (R * math.sin(math.pi / 8) - 0.45), 45.7, 0.05), G)
            k.box(pale, (0.95, 0.5, 0.6), (e * (R * math.sin(math.pi / 8) - 0.45), 56.4, 0.05), G)
    eight(k, pale, [(R, 56.8), (R + 0.4, 57.0), (R + 1.0, 57.7), (R + 1.0, 58.2), (R - 0.6, 58.4)], at)
    def bell(r0, r1, y0, y1, bulge=0.12):
        """A copper bell, swelling and then drawing in."""
        prof = []
        for j in range(9):
            t = j / 8
            prof.append((mix(r0, r1, t ** 1.7) + r0 * bulge * math.sin(math.pi * min(1, t * 1.5)) * (1 - t * 0.5), mix(y0, y1, t)))
        eight(k, copper, [(r0 * 0.94, y0)] + prof[1:], at)
        for i in range(8):
            a = TAU * i / 8 + math.pi / 8
            k.pipe(post, [(cx + (r + 0.03) * math.cos(a), y, cz + (r + 0.03) * math.sin(a)) for r, y in prof[1:]], 0.13, 4, caps=False)
    bell(6.3, 4.4, 58.3, 69.2)
    for i in range(0, 8, 2):
        b = TAU * i / 8
        ap = 6.75 * math.cos(math.pi / 8)
        G = facing(cx + ap * math.cos(b), cz + ap * math.sin(b), math.cos(b), math.sin(b))
        k.box(post, (3.0, 3.0, 0.5), (0, 61.0, -0.1), G)
        k.poly(black, *disc(G, 1.3, 0.45, 0, 62.5, 18))
        k.grid(gold, [disc(G, q, 0.52, 0, 62.5, 18) for q in (1.32, 1.05)], True)
        for j in range(12):
            a = TAU * j / 12
            k.poly(gold, *[G(q * math.cos(a + t), 62.5 + q * math.sin(a + t), 0.5) for q, t in ((0.72, -0.07), (1.0, -0.07), (1.0, 0.07), (0.72, 0.07))])
        k.pipe(gold, [G(0, 62.5, 0.56), G(0.35, 63.3, 0.56)], 0.06, 3)
        k.pipe(gold, [G(0, 62.5, 0.56), G(0.5, 62.2, 0.56)], 0.07, 3)
    belfry(k, post, copper, black, at, 4.3, 69.2, 74.8)
    eight(k, post, [(4.3, 74.8), (4.9, 75.1), (4.9, 75.5), (4.2, 75.7)], at)
    bell(4.3, 2.95, 75.6, 83.6)
    belfry(k, post, copper, black, at, 2.95, 83.6, 88.3, 8, 0.32)
    eight(k, post, [(2.95, 88.3), (3.4, 88.5), (3.4, 88.9), (2.9, 89.0)], at)
    bell(2.95, 2.0, 89.0, 95.6)
    belfry(k, post, copper, black, at, 1.95, 95.6, 99.8, 8, 0.24)
    eight(k, green, [(1.95, 99.8), (2.4, 100.1), (2.4, 100.5), (1.9, 101.2), (2.05, 102.2), (1.6, 103.4), (1.35, 104.4), (0.12, 120.6)], at)
    k.ball(gold, 0.55, (cx, 120.9, cz), segs=10, rings=7)
    k.pipe(gold, [(cx, 120.9, cz), (cx, 122.4, cz)], 0.07, 4)
    k.ball(gold, 0.42, (cx, 122.7, cz), (0.35, 0.8, 1.5), 8, 5)
    k.poly(gold, (cx, 122.8, cz - 0.4), (cx, 123.4, cz - 1.1), (cx, 122.5, cz - 1.0))
    k.poly(gold, (cx, 122.8, cz + 0.4), (cx, 123.3, cz + 0.6), (cx, 122.9, cz + 0.9))
    # ---- the church: tall nave, low aisles, a ring of chapels round the choir.
    for e in (-1, 1):
        S = facing(5.4, e * 17.2, 0, e)
        wall(k, brick, S, -32.8, 32.8, 0, 14.2, 0, 4)
        k.box(face, (65.8, 1.2, 0.5), (0, 0, 0.05), S)
        k.box(pale, (65.8, 0.5, 0.7), (0, 13.8, 0.1), S)
        k.poly(roof, *[(x, y, e * z) for x, y, z in ((38, 14.2, 17.6), (-27.4, 14.2, 17.6), (-27.4, 19.6, 8.2), (38, 19.6, 8.2))][::1 if e < 0 else -1])
        C = facing(5.4, e * 8.0, 0, e)
        wall(k, brick, C, -32.8, 32.8, 19.0, 30.2, 0, 4)
        k.box(pale, (65.8, 0.5, 0.8), (0, 29.9, 0.15), C)
        for s in spread(-29.4, 29.4, 6.5):
            lancet(k, pale, dark, S, s, 3.4, 11.6, 1.3, 0.08, 0.24, 2)
            lancet(k, pale, dark, C, s, 21.2, 27.8, 1.1, 0.08, 0.22, 1)
        for s in spread(-32.4, 32.4, 6.5):
            k.box(brick, (1.2, 12.4, 1.5), (s, 0, 0.6), S)
            k.box(brick, (0.9, 10.6, 0.8), (s, 19.0, 0.3), C)
    slated(k, roof, -27.4, 38.0, -8.7, 8.7, 30.3, 40.0, 0)
    for r, y0, y1, n, q in ((17.0, 0, 13.4, 9, 8.2), (8.0, 13.0, 30.2, 7, 0.0)):
        pts = [(-27.4 - r * math.cos(t), r * math.sin(t)) for t in (math.pi * (i / n - 0.5) for i in range(n + 1))]
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
            nx, nz = mx + 27.4, mz
            l = math.hypot(nx, nz)
            G = facing(mx, mz, nx / l, nz / l)
            h = math.hypot(x1 - x0, z1 - z0) / 2
            wall(k, brick, G, -h, h, y0, y1, 0, 3.5)
            lancet(k, pale, dark, G, 0, y0 + 3.0 if y0 == 0 else 20.2, y1 - 2.0, min(1.2, h * 0.45), 0.08, 0.22, 1)
            k.box(pale, (2 * h, 0.5, 0.7), (0, y1 - 0.4, 0.1), G)
            for e in (-1, 1):
                k.box(brick, (0.8, y1 - y0 - 1.0, 1.4 if y0 == 0 else 0.8), (e * h, y0, 0.3), G)
            k.poly(roof, (x0 * 1.0 - 0.0, y1 + 0.1, z0), (x1, y1 + 0.1, z1), (-27.4 + (x1 + 27.4) * (q / r), y1 + (6.0 if q else 9.8), z1 * (q / r)), (-27.4 + (x0 + 27.4) * (q / r), y1 + (6.0 if q else 9.8), z0 * (q / r)))
    back = facing(-27.4, 0, -1, 0)
    wall(k, brick, back, -8, 8, 13, 19.6)
    return k.node("st-peters-riga", 6.0, 0.5, 12)


def riga_dom():
    # x to the choir (east), z to the south; the Dom square lies to the north and east; the tower stands at x = -32.
    k = Kit()
    brick, deep, pale = mat("rd_brick", 0x9B5440, 0.94), mat("rd_deep", 0x7E4636, 0.95), mat("rd_pale", 0xDCCFAE, 0.9)
    roof, green, stone = mat("rd_roof", 0x45434A, 0.75, 0.15), mat("rd_green", 0x5F7362, 0.8, 0.1), mat("rd_stone", 0xB3A896, 0.94)
    dark, gold, white = mat("rd_dark", 0x2B3237, 0.4, 0.2), mat("rd_gold", 0xE1AE38, 0.35, 0.75), mat("rd_white", 0xEDE9DE, 0.85)
    metal, black = mat("rd_metal", 0x4B4245, 0.6, 0.25), mat("rd_black", 0x1D2226, 0.7)

    def frieze(F, s0, s1, y, m=pale, step=1.15, h=1.1):
        """Little crossed arches of pale brick under a cornice."""
        n = max(1, round((s1 - s0) / step))
        q = (s1 - s0) / n
        for i in range(n):
            a = s0 + q * i
            k.poly(m, F(a + 0.12, y, 0.08), F(a + q - 0.12, y, 0.08), F(a + q - 0.12, y + h * 0.45, 0.08), F(a + q / 2, y + h, 0.08), F(a + 0.12, y + h * 0.45, 0.08))
        k.box(brick, (s1 - s0, 0.3, 0.45), ((s0 + s1) / 2, y + h + 0.1, 0.1), F)

    # ---- the tower, thirteen metres square, its brick storeys full of pale niches.
    T, C = 6.5, -32.0
    for n in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        F = facing(C + T * n[0], T * n[1], *n)
        wall(k, brick, F, -T, T, 0, 52.4, 0, 3.3)
        for e in (-1, 1):
            k.box(brick, (1.1, 52.4, 0.35), (e * (T - 0.5), 0, 0.06), F)
        for y in (13.2, 22.6, 32.0, 41.2):
            frieze(F, -T + 1.1, T - 1.1, y, pale, 1.2)
        for s in (-2.6, 2.6):
            for y0, y1 in ((15.4, 21.4), (24.8, 30.6), (34.4, 39.8)):
                arched(k, pale, F, s, y0 - 0.1, y1 + 0.3, 1.55, 0.08, 8)
                for q in (-0.7, 0.7):
                    arched(k, dark, F, s + q, y0, y1 - 0.8, 0.52, 0.14, 7)
        for i in range(7):
            s = -4.5 + 1.5 * i
            m = dark if i in (2, 4) else pale
            arched(k, pale if m is dark else brick, F, s, 43.6, 49.4, 0.62, 0.07, 7)
            arched(k, m, F, s, 43.8, 49.2, 0.48, 0.13, 7)
        frieze(F, -T + 0.2, T - 0.2, 50.2, pale, 1.0, 0.9)
        for i in range(17):
            k.box(white, (0.22, 1.05, 0.22), (-T - 0.2 + (2 * T + 0.4) * i / 16, 53.0, 0.55), F)
        k.box(white, (2 * T + 1.6, 0.22, 0.4), (0, 54.05, 0.55), F)
        k.box(white, (2 * T + 1.6, 0.2, 0.4), (0, 52.9, 0.55), F)
        k.cornice(white, F, -T - 0.9, T + 0.9, [(0, 51.8), (0.3, 51.8), (0.9, 52.5), (0.9, 52.9), (-1.5, 52.95)])
        #      a clock on the bell over it, on every side.
        G = facing(C + 5.75 * n[0], 5.75 * n[1], *n)
        for r, m, d in ((1.75, gold, 0.36), (1.6, black, 0.42)):
            k.poly(m, *disc(G, r, d, 0, 57.2, 22))
        for i in range(12):
            a = TAU * i / 12
            k.poly(gold, *[G(q * math.cos(a + t), 57.2 + q * math.sin(a + t), 0.48) for q, t in ((1.0, -0.07), (1.42, -0.07), (1.42, 0.07), (1.0, 0.07))])
        k.pipe(gold, [G(0, 57.2, 0.55), G(0.9, 57.7, 0.55)], 0.08, 3)
        k.pipe(gold, [G(0, 57.2, 0.55), G(-0.3, 58.5, 0.55)], 0.06, 3)
    at = (C, 0, 0)
    # the bell: square below, eight-sided above (its corners cut more and more).
    rows = []
    for j in range(10):
        t = j / 9
        h = 5.85 * (1 - t ** 2.4 * 0.42) + 0.25 * math.sin(math.pi * t)
        c = mix(1.4, h * 0.586, t)
        y = mix(53.0, 64.0, t)
        rows.append([(C + x * 1.0, y, z) for x, z in ((h, -h + c), (h, h - c), (h - c, h), (-h + c, h), (-h, h - c), (-h, -h + c), (-h + c, -h), (h - c, -h))])
    k.grid(metal, rows[::-1], True, 28)
    eight(k, metal, [(3.7, 63.9), (4.1, 64.2), (4.1, 64.6), (3.3, 64.7), (3.2, 65.8)], at)
    belfry(k, metal, metal, black, at, 3.1, 65.6, 71.4, 8, 0.36)
    for i in range(8):
        b = TAU * i / 8
        G = facing(C + 3.02 * math.cos(b), 3.02 * math.sin(b), math.cos(b), math.sin(b))
        k.box(white, (2.5, 0.2, 0.2), (0, 67.0, 0.1), G)
        for s in (-1, -0.5, 0, 0.5, 1):
            k.box(white, (0.14, 0.9, 0.14), (s, 66.1, 0.1), G)
    k.turned(metal, [(3.1, 71.3), (3.9, 71.6), (3.7, 72.1), (2.5, 72.9), (2.1, 73.7), (2.3, 74.6), (2.95, 75.8), (3.05, 77.0), (2.6, 78.3), (1.6, 79.6), (0.9, 80.4), (0.95, 80.9), (0.6, 81.2), (0.9, 81.8), (0.5, 82.4), (0.75, 83.1), (0.3, 83.9), (0.1, 86.2)], 16, at, angle=45)
    k.ball(gold, 0.55, (C, 86.6, 0), segs=10, rings=7)
    k.pipe(metal, [(C, 86, 0), (C, 89, 0)], 0.07, 4)
    k.ball(gold, 0.36, (C, 89.4, 0), (1.5, 0.8, 0.35), 8, 5)
    k.poly(gold, (C - 0.4, 89.5, 0), (C - 1.1, 90.1, 0), (C - 1.0, 89.2, 0))
    # ---- the west front's shoulders either side of the tower.
    for e in (-1, 1):
        a, b = sorted((e * 6.5, e * 19.0))
        cube(k, brick, -38.6, -25.0, a, b, 0, 15.0, 3.4, False)
        F = facing(-38.6, (a + b) / 2, -1, 0)
        frieze(F, -6.0, 6.0, 13.2)
        for s in (-3, 3):
            lancet(k, deep, dark, F, s, 4.0, 11.6, 1.0, 0.08, 0.24, 1)
        S = facing(-31.8, e * 19.0, 0, e)
        lancet(k, deep, dark, S, 0, 4.0, 11.6, 1.3, 0.08, 0.24, 2)
        q = [(-39, 15, e * 19.4), (-24.6, 15, e * 19.4), (-24.6, 23, e * 6.4), (-39, 23, e * 6.4)]
        k.poly(roof, *(q if e > 0 else q[::-1]))
    # ---- the nave between them and the choir: aisles, a clerestory of round windows in pale arches, a steep dark roof with spikelets.
    N = 8.6
    for e in (-1, 1):
        S = facing(-5.4, e * 21.0, 0, e)
        wall(k, brick, S, -19.6, 19.6, 0, 10.6, 0, 3.4)
        k.box(stone, (39.4, 1.6, 0.5), (0, 0, 0.02), S)
        frieze(S, -19.5, 19.5, 9.2)
        q = [(-25.0, 10.8, e * 21.5), (14.4, 10.8, e * 21.5), (14.4, 17.0, e * N), (-25.0, 17.0, e * N)]
        k.poly(roof, *(q if e > 0 else q[::-1]))
        for s in spread(-17, 17, 5.6):
            lancet(k, deep, dark, S, s, 2.6, 8.4, 1.15, 0.08, 0.26, 2)
        for s in spread(-19.6, 19.6, 5.6):
            k.box(brick, (1.1, 9.2, 1.0), (s, 0, 0.4), S)
        H = facing(3.0, e * N, 0, e)
        wall(k, brick, H, -28, 28, 16.8, 24.0, 0, 3.4)
        frieze(H, -28, 28, 22.4, pale, 0.9, 0.9)
        for s in spread(-25, 25, 5.6):
            k.poly(pale, *disc(H, 1.25, 0.08, s, 20.0, 16))
            k.poly(dark, *disc(H, 0.95, 0.14, s, 20.0, 14))
            for i in range(3):
                a = math.pi * i / 3
                k.pipe(brick, [H(s + 0.95 * math.cos(a), 20.0 + 0.95 * math.sin(a), 0.18), H(s - 0.95 * math.cos(a), 20.0 - 0.95 * math.sin(a), 0.18)], 0.06, 3, caps=False)
            for q in (-2.3, 2.3):
                arched(k, pale, H, s + q, 18.2, 21.8, 0.42, 0.08, 6)
        #      the transept: one steep gable, two tall lancets.
        G = facing(22.4, e * 22.4, 0, e)
        w = 8.1
        wall(k, brick, G, -w, w, 0, 12.4, 0, 3.2)
        k.box(stone, (2 * w + 0.4, 2.2, 0.5), (0, 0, 0.02), G)
        for i in range(5):
            a, b = w * (1 - i / 5), w * (1 - (i + 1) / 5)
            k.poly(brick, G(-a, 12.4 + 9.6 * i / 5, 0), G(a, 12.4 + 9.6 * i / 5, 0), G(b, 12.4 + 9.6 * (i + 1) / 5, 0), G(-b, 12.4 + 9.6 * (i + 1) / 5, 0))
        for s in (-1.7, 1.7):
            lancet(k, deep, dark, G, s, 3.8, 11.6, 0.95, 0.1, 0.36, 1)
        for i in range(9):
            for q in (-1, 1):
                t = (i + 0.5) / 9
                k.poly(pale, *[G(q * w * (1 - t) + p, 12.4 + 9.6 * t - 1.5 + r, 0.08) for p, r in ((-0.3, 0), (0.3, 0), (0.3, 0.5), (0, 0.9), (-0.3, 0.5))])
        for q in (-1, 1):
            r = [(22.4 + q * (w + 0.5), 12.0, e * 22.9), (22.4, 22.2, e * 22.9), (22.4, 22.2, e * 8), (22.4 + q * (w + 0.5), 12.0, e * 8)]
            k.poly(green if e > 0 else roof, *(r if q * e < 0 else r[::-1]))
            Q = facing(22.4 + q * w, e * 15.4, q, 0)
            wall(k, brick, Q, -7.0, 7.0, 0, 12.4, 0, 3.4)
            if q > 0:
                lancet(k, deep, dark, Q, 0, 4.0, 10.6, 1.0, 0.08, 0.26, 1)
    pitched(k, roof, -25.6, 31.0, -N - 0.6, N + 0.6, 23.8, 38.0)
    for e in (-1, 1):
        for i, t in enumerate((0.34, 0.66)):
            for x in (-16, -4, 8, 20):
                x += i * 6 - 3
                y, z = mix(23.8, 38.0, t), e * mix(N + 0.6, 0, t)
                k.turned(green, [(0.5, y - 0.4), (0.42, y + 1.0), (0.62, y + 1.1), (0.08, y + 2.8)], 6, (x, 0, z))
                k.ball(gold, 0.14, (x, y + 2.9, z), segs=5, rings=4)
    # ---- the baroque gable at the nave's east end, and the choir under it.
    E = facing(31.2, 0, 1, 0)
    wall(k, brick, E, -N - 0.3, N + 0.3, 0, 24.0, 0, 3.4)
    k.box(stone, (2 * N + 1.0, 0.7, 0.8), (0, 23.6, 0.1), E)
    curve = [(8.9, 24.2), (8.9, 27.0), (7.6, 27.6), (6.2, 29.0), (5.6, 31.0), (4.9, 32.2), (3.9, 33.0), (3.4, 35.0), (3.2, 38.6), (2.8, 39.9), (1.7, 41.0), (0.0, 41.5)]
    for (a, y0), (b, y1) in zip(curve, curve[1:]):
        k.poly(brick, E(-a, y0, 0), E(a, y0, 0), E(b, y1, 0), E(-b, y1, 0))
        k.poly(brick, E(a, y0, -0.9), E(-a, y0, -0.9), E(-b, y1, -0.9), E(b, y1, -0.9))
    for e in (-1, 1):
        k.pipe(green, [E(e * s, y, -0.4) for s, y in curve], 0.34, 6)
        for s, y in ((8.6, 27.6), (5.2, 32.8)):
            x, y_, z = E(e * s, y, -0.4)
            k.turned(gold, [(0.2, y), (0.42, y + 0.4), (0.42, y + 0.9), (0.1, y + 1.4)], 7, (x, 0, z))
    for y, row in ((25.6, (-5.4, -2.2, 0, 2.2, 5.4)), (29.4, (-2.2, 0, 2.2)), (33.4, (-1.2, 1.2)), (36.6, (0,))):
        for s in row:
            pane(k, stone, dark, E, s, y, 0.42, 1.2, 0.2, 0, False)
    arched(k, deep, E, 0, 16.4, 21.8, 2.5, 0.1, 12)
    arched(k, dark, E, 0, 16.7, 21.4, 2.1, 0.16, 12)
    # the choir and its round end, lower, under a tent of green copper with a needle on it.
    for e in (-1, 1):
        S = facing(37.0, e * 8.4, 0, e)
        wall(k, brick, S, -6.0, 6.0, 0, 12.6, 0, 3.2)
        for s in (-3, 3):
            lancet(k, deep, dark, S, s, 4.0, 10.8, 0.9, 0.08, 0.26, 1)
        frieze(S, -6, 6, 11.2)
    n = 7
    pts = [(40.0 + 8.4 * math.cos(t), 8.4 * math.sin(t)) for t in (math.pi * (i / n - 0.5) for i in range(n + 1))]
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        l = math.hypot(mx - 40.0, mz)
        G = facing(mx, mz, (mx - 40.0) / l, mz / l)
        h = math.hypot(x1 - x0, z1 - z0) / 2
        wall(k, brick, G, -h, h, 0, 12.6, 0, 3.2)
        k.box(stone, (2 * h, 1.6, 0.4), (0, 0, 0.02), G)
        lancet(k, deep, dark, G, 0, 4.4, 10.6, 0.8, 0.08, 0.26, 1)
        frieze(G, -h, h, 11.2, pale, 0.9)
        k.grid(roof, [[(40.0 + (x - 40.0) * q, y, z * q) for x, z in ((x0, z0), (x1, z1))] for q, y in ((1.06, 12.6), (0.8, 14.0), (0.45, 15.4), (0.18, 17.4), (0.03, 20.4))], angle=30)
    k.poly(roof, (31.0, 16.6, 0), (40.0, 16.6, 0), (40.0, 12.6, 8.9), (31.0, 12.6, 8.9))
    k.poly(roof, (40.0, 16.6, 0), (31.0, 16.6, 0), (31.0, 12.6, -8.9), (40.0, 12.6, -8.9))
    k.ball(gold, 0.35, (40.0, 20.6, 0), segs=8, rings=6)
    k.pipe(metal, [(40.0, 20.4, 0), (40.0, 22.6, 0)], 0.06, 4)
    return k.node("riga-dom", 6.0, 0.5, 12)


BUILD = {"blackheads": blackheads, "freedom-monument": freedom_monument, "nativity-riga": nativity, "st-peters-riga": st_peters, "riga-dom": riga_dom}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
