"""Oxford and Cambridge for City Drive, as europe.py: the Radcliffe Camera, the Bridge of Sighs, Christ Church's front with Tom Tower;
King's College Chapel, and the gatehouse and screen beside it on King's Parade.
  python europe_oxbridge.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_dresden import hoop, pil, urn  # noqa: E402
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing  # noqa: E402

FOUR = [(math.cos(a), math.sin(a)) for a in [math.pi * i / 10 for i in range(11)]]


def pointed(s, w, y1, flat=0.62):
    """The head of a Tudor arch, half its width w, its point at y1: ( s, y ) from its right springing to its left."""
    return [(s + w * c, y1 - w * flat + w * flat * (0.72 * u + 0.28 * (1 - abs(c)))) for c, u in FOUR]


def light(k, trim, dark, F, s, y0, y1, w, n=3, t=0.3, d=0.0, bars=(), flat=0.62, deep=0.25):
    """A Gothic window: the glass under a flattened point, a moulding round it, n lights with their tracery."""
    top = pointed(s, w, y1, flat)
    k.poly(dark, F(s - w, y0, d + 0.04), F(s + w, y0, d + 0.04), *[F(a, b, d + 0.04) for a, b in top])
    line = [(s + w, y0)] + top + [(s - w, y0)]
    out = [(s + w + t, y0)] + [(a + (a - s) / w * t, b + t) for a, b in top] + [(s - w - t, y0)]
    k.grid(trim, [[F(a, b, d + 0.04) for a, b in line], [F(a, b, d + deep) for a, b in line], [F(a, b, d + deep) for a, b in out], [F(a, b, d) for a, b in out]], angle=30)
    spring = y1 - w * flat
    for i in range(1, n):
        a = -w + 2 * w * i / n
        upright(k, trim, F, s + a, y0, spring + w * flat * (1 - abs(a / w)) * 0.8, 0.09 + w * 0.02, d, d + deep * 0.7)
    for i in range(n):
        a = -w + 2 * w * (i + 0.5) / n
        h = w / n
        k.pipe(trim, [F(s + a - h, spring, d + deep * 0.5), F(s + a, spring + h * 1.25, d + deep * 0.5), F(s + a + h, spring, d + deep * 0.5)], 0.06 + w * 0.012, 3)
    for y in bars:
        k.box(trim, (2 * w, 0.16, deep * 0.7), (s, y, d + deep * 0.35), F)


def finial(k, m, at, tall, r, sides=4, bobs=True):
    """A crocketed pinnacle."""
    x, y, z = at
    k.turned(m, [(r, y), (r, y + tall * 0.34), (r * 1.3, y + tall * 0.35), (r * 1.3, y + tall * 0.4), (r * 0.85, y + tall * 0.42), (r * 0.12, y + tall * 0.94)], sides, (x, 0, z), turn=math.pi / 4, angle=20)
    k.ball(m, r * 0.42, (x, y + tall * 0.95, z), segs=5, rings=3)
    if bobs:
        for q in (0.55, 0.7, 0.83):
            k.box(m, (r * (2.6 - q * 2.1),) * 1 + (tall * 0.035, r * (2.6 - q * 2.1)), (x, y + tall * q, z))


def battled(k, m, F, a, b, y, h=1.0, t=0.4, step=1.3, d=0.0):
    """A parapet with battlements."""
    k.box(m, (b - a, h * 0.55, t), ((a + b) / 2, y, d - t / 2), F)
    n = max(1, round((b - a) / step))
    p = (b - a) / n
    for i in range(n):
        k.box(m, (p * 0.55, h * 0.45, t), (a + (i + 0.5) * p, y + h * 0.55, d - t / 2), F)


# ------------------------------------------------------------------------ the Radcliffe Camera
def radcliffe_camera():
    # A drum 31 m across on a base of rough stone with eight porches, sixteen pairs of columns, a lead dome; 43 m to its ball.
    k = Kit()
    stone, warm = mat("rc_stone", 0xD9BF8E, 0.92), mat("rc_warm", 0xCDAE78, 0.94)
    rough, pale = mat("rc_rough", 0xC4AC82, 0.98), mat("rc_pale", 0xE0CBA0, 0.9)
    grey, lead = mat("rc_grey", 0xB3A88F, 0.95), mat("rc_lead", 0x83898E, 0.55, 0.3)
    lead2, dark = mat("rc_lead2", 0x737A80, 0.6, 0.3), mat("rc_dark", 0x2A2C2E, 0.35, 0.2)
    iron = mat("rc_iron", 0x1F2224, 0.6, 0.4)
    c = (0, 0, 0)
    R, base = 14.0, 9.6
    k.turned(rough, [(15.6, -0.6), (15.6, 0.5), (15.0, 0.6), (15.0, 3.5), (15.0, 6.5), (15.0, base - 1.0)], 48, c, angle=40)
    k.turned(pale, [(15.0, base - 1.0), (15.5, base - 0.9), (15.6, base - 0.4), (14.2, base), (R + 0.3, base + 0.1)], 48, c, angle=30)
    for i in range(6):
        k.turned(grey, [(15.0, 1.6 + i * 1.12), (15.05, 1.62 + i * 1.12), (15.05, 1.68 + i * 1.12), (15.0, 1.7 + i * 1.12)], 48, c, angle=30)
    for i in range(8):
        a = TAU * i / 8
        # a porch: an arch in rough blocks under a pediment, an iron gate in every other
        G = around(a, 16.6, 0)
        k.arch(rough, G, -3.3, 3.3, -0.6, 8.2, 0, 1.75, 4.6, 0, 1.5, 10, (0.5, 0.18), iron if i % 2 == 0 else dark)
        for e in (-1, 1):
            k.poly(rough, G(e * 3.3, -0.6, 0), G(e * 3.3, 8.2, 0), G(e * 3.3, 8.2, -2.6), G(e * 3.3, -0.6, -2.6))
            for j in range(5):
                k.box(pale if j % 2 else rough, (1.25, 0.86, 0.22), (e * 2.65, 0.5 + j * 1.45, 0.06), G)
        for y, t, d in ((7.2, 0.35, 0.2), (8.2, 0.35, 0.45)):
            ledge(k, pale, G, -3.5, 3.5, y, t, -2.5, d)
        k.poly(pale, G(-3.5, 8.5, 0.1), G(3.5, 8.5, 0.1), G(0, 10.4, 0.1))
        for e in (-1, 1):
            k.grid(pale, [[G(e * 3.9, 8.45, d), G(0, 10.55, d)] for d in (0.5, -3.0)] + [[G(e * 3.9, 8.8, d), G(0, 10.95, d)] for d in (-3.0, 0.5)] + [[G(e * 3.9, 8.45, 0.5), G(0, 10.55, 0.5)]], angle=20)
        for q in (-1.2, -0.6, 0, 0.6, 1.2):
            k.box(iron, (0.07, 5.6, 0.07), (q, 0, -1.3), G)
        # a niche with a seat in it between two porches
        N = around(a + TAU / 16, 15.05, 0)
        hoop(k, pale, warm, N, 0, 2.2, 6.8, 1.15, 0.35, 8)
    # --- the drum
    k.turned(stone, [(R, base), (R, base + 3), (R, base + 6), (R, base + 9), (R, 21)], 64, c, angle=40)
    k.turned(pale, [(R + 0.5, base), (R + 0.5, base + 0.9), (R + 0.1, base + 1.0)], 64, c, angle=30)
    for i in range(16):
        a = TAU * i / 16
        G = around(a, R, 0)
        if i % 2 == 0:
            pane(k, pale, dark, G, 0, 11.0, 0.72, 1.7, 0.25, 0.02)
            pane(k, pale, dark, G, 0, 14.6, 0.95, 3.4, 0.3, 0.02)
            k.poly(pale, G(-1.7, 18.6, 0.4), G(1.7, 18.6, 0.4), G(0, 19.5, 0.4))
            ledge(k, pale, G, -1.7, 1.7, 18.35, 0.28, 0, 0.45)
            ledge(k, pale, G, -1.2, 1.2, 14.2, 0.2, 0, 0.35)
        else:
            pane(k, pale, warm, G, 0, 11.2, 0.65, 1.4, 0.22, 0.02)
            hoop(k, pale, warm, G, 0, 14.8, 18.2, 0.72, 0.28, 7)
        for e in (-1, 1):
            H = around(a + TAU / 32 + e * 0.04, R + 0.62, 0)
            k.box(pale, (1.25, 0.9, 1.25), (0, base + 0.1, 0), H)
            o = H(0, 0, 0)
            k.turned(stone, [(0.62, 10.6), (0.5, 10.95), (0.5, 15), (0.42, 19.3), (0.46, 19.4), (0.7, 20.6), (0.78, 20.7), (0.78, 20.9)], 9, (o[0], 0, o[2]), angle=50)
    k.turned(pale, [(R + 0.2, 20.9), (R + 1.25, 20.9), (R + 1.25, 21.7), (R + 1.4, 21.75), (R + 1.1, 21.8), (R + 1.1, 22.8), (R + 1.4, 22.9), (R + 2.0, 23.4), (R + 2.1, 23.8), (R + 1.0, 24.0), (10, 24.3)], 64, c, angle=30)
    for i in range(96):
        G = around(TAU * i / 96, R + 1.18, 0)
        k.box(pale, (0.42, 0.45, 0.5), (0, 22.95, 0.4), G)
    # its balustrade, an urn over every pair of columns
    k.turned(pale, [(R + 0.95, 25.35), (R + 0.95, 25.65), (R + 0.45, 25.65), (R + 0.45, 25.35)], 48, c, angle=30)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        G = around(a, R + 0.7, 0)
        k.box(pale, (1.5, 1.65, 0.8), (0, 24.0, 0), G)
        o = G(0, 25.7, 0)
        urn(k, grey, o, 2.1, 6)
        for j in range(8):
            H = around(a + TAU / 16 * (j + 1.1) / 9.2, R + 0.7, 0)
            k.box(pale, (0.24, 1.35, 0.26), (0, 24.0, 0), H)
    # --- the dome's drum with its buttresses, the dome's ribs and lucarnes, the lantern
    k.turned(stone, [(10.4, 24.1), (10.4, 26.5), (10.4, 29.4), (11.0, 29.6), (11.0, 30.2), (10.2, 30.4)], 48, c, angle=30)
    for i in range(8):
        a = TAU * i / 8
        pane(k, pale, dark, around(a, 10.42, 0), 0, 25.4, 0.9, 2.8, 0.28)
        G = around(a + TAU / 16, 10.3, 0)
        for e in (-0.75, 0.75):
            k.grid(grey, [[G(e + q, y, d) for q in (-0.4, 0.4)] for y, d in ((24.1, 3.6), (25.6, 3.4), (27.6, 1.8), (29.4, 1.2), (30.2, 1.1), (30.2, 0))], angle=20)
            for q in (-0.4, 0.4):
                k.poly(grey, G(e + q, 24.1, 3.6), G(e + q, 25.6, 3.4), G(e + q, 27.6, 1.8), G(e + q, 29.4, 1.2), G(e + q, 30.2, 1.1), G(e + q, 24.1, 0))
        o = G(0, 30.2, 0.6)
        urn(k, grey, o, 1.7, 6)
    prof = [(9.9, 30.3), (9.75, 31.8), (9.2, 33.6), (8.1, 35.4), (6.4, 37.0), (4.3, 38.1), (2.6, 38.6)]
    k.turned(lead, prof, 48, c, angle=50)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        k.pipe(lead2, [(math.cos(a) * (r + 0.05), y, math.sin(a) * (r + 0.05)) for r, y in prof], 0.24, 4)
        if i % 2 == 0:
            G = around(a + TAU / 32, 9.35, 0)
            k.turned(lead2, [(0.75, 0), (0.75, 0.5), (0.5, 0.55)], 10, G(0, 33.0, 0.1), angle=30)
            k.ball(dark, 0.45, G(0, 33.4, 0.3), segs=7, rings=4)
    k.turned(grey, [(2.9, 38.5), (2.9, 39.2), (2.3, 39.3)], 24, c, angle=30)
    k.turned(dark, [(1.35, 39.2), (1.35, 41.5)], 12, c)
    for i in range(8):
        G = around(TAU * i / 8, 1.65, 0)
        k.box(grey, (0.42, 2.4, 0.55), (0, 39.2, 0), G)
    k.turned(lead2, [(2.2, 41.5), (2.2, 41.9), (1.8, 42.0), (1.6, 42.8), (0.9, 43.5), (0.25, 43.8), (0.25, 44.4)], 16, c, angle=40)
    k.ball(lead2, 0.4, (0, 44.7, 0), segs=8, rings=5)
    # the railing round its lawn's edge is the street's; here only the steps to its gates
    for i in range(0, 8, 2):
        G = around(TAU * i / 8, 16.6, 0)
        for j in range(3):
            k.box(grey, (4.4, 0.18, 1.8 - j * 0.5), (0, -0.05 + j * 0.16, (1.8 - j * 0.5) / 2), G)
    return k.node("radcliffe-camera", 6.0, 0.45, 14)


# ------------------------------------------------------------------------ the Bridge of Sighs
def bridge_of_sighs():
    # Over New College Lane ( the lane is x, the bridge z ), a covered passage on one low arch, its middle raised under a curved gable.
    k = Kit()
    stone, trim = mat("bs_stone", 0xD8BE8C, 0.93), mat("bs_trim", 0xC9AC78, 0.92)
    brick, lead = mat("bs_brick", 0xA04A30, 0.95), mat("bs_lead", 0x5B5F63, 0.7, 0.2)
    dark, grey = mat("bs_dark", 0x39424A, 0.25, 0.25), mat("bs_grey", 0xB09A74, 0.95)
    H, half = 5.6, 1.9  # half its span between the walls, half its thickness
    under = lambda z: 2.9 + 3.3 * (1 - (min(1, abs(z) / 5.1)) ** 2) ** 0.62  # noqa: E731
    deck = lambda z: 7.0 + 1.0 * (1 - abs(z) / H)  # noqa: E731
    roof = lambda z: 10.0 + 1.25 * (1 - abs(z) / H)  # noqa: E731
    zs = [-H, -5.1, -4.8, -4.2, -3.4, -2.4, -1.2, 0, 1.2, 2.4, 3.4, 4.2, 4.8, 5.1, H]
    # the vault underneath, in red brick
    k.grid(brick, [[(x, under(z) if abs(z) <= 5.1 else 0, z) for z in zs[1:-1]] for x in (-half + 0.5, half - 0.5)], angle=50)
    for e in (-1, 1):
        F = facing(e * half, 0, e, 0)
        S = lambda s, y, d=0.0, F=F: F(s, y, d)  # noqa: E731
        k.grid(stone, [[S(z, 0 if abs(z) > 5.1 else under(z)) for z in zs], [S(z, max(deck(z), 0)) for z in zs]], angle=20)
        # the arch's two rings
        for q, d in ((0.0, 0.28), (0.45, 0.16)):
            line = [(z, under(z)) for z in zs[1:-1]]
            k.grid(trim, [[S(z, y + q, 0.02) for z, y in line], [S(z, y + q, d) for z, y in line], [S(z * 1.0, y + q + 0.42, d) for z, y in line], [S(z, y + q + 0.42, 0.02) for z, y in line]], angle=30)
        k.grid(brick, [[(e * (half + 0.02), under(z), z) for z in zs[1:-1]], [(e * (half - 0.5), under(z), z) for z in zs[1:-1]]], angle=50)
        # the sill that rises to the middle, the wall over it with its windows, the coping
        for s in (-1, 1):
            k.grid(trim, [[S(s * H, deck(H) + a, b), S(s * 1.75, deck(1.75) + a, b)] for a, b in ((-0.25, 0.02), (-0.12, 0.26), (0.12, 0.26), (0.16, 0.02))], angle=20)
            k.poly(stone, S(s * H, deck(H)), S(s * 1.7, deck(1.7)), S(s * 1.7, roof(1.7)), S(s * H, roof(H)))
            k.grid(lead, [[S(s * (H + 0.0), roof(H) + a, b), S(s * 1.6, roof(1.6) + a, b)] for a, b in ((-0.2, 0.02), (-0.05, 0.34), (0.18, 0.34), (0.3, 0.0))], angle=20)
            for q in (2.45, 3.45, 4.45):
                y = deck(q) + 0.42
                hoop(k, trim, dark, F, s * q, y, y + 1.75, 0.36, 0.14, 7)
                upright(k, trim, F, s * (q + 0.5), y - 0.3, y + 1.9, 0.14, 0, 0.12)
        # the middle: a tall round-headed window between two narrow ones, pilasters, a scrolled gable, a coat of arms
        k.box(stone, (3.4, 3.5, 0.3), (0, 7.85, 0.1), F)
        hoop(k, trim, dark, off(F, 0.24), 0, 8.4, 11.2, 0.55, 0.16, 8)
        for s in (-1, 1):
            pane(k, trim, dark, off(F, 0.24), s * 1.08, 8.5, 0.24, 1.7, 0.1)
            for q in (0.76, 1.52):
                pil(k, trim, F, s * q, 8.2, 11.0, 0.22, 0.42)
            k.box(grey, (0.36, 0.9, 0.5), (s * 1.3, 7.2, 0.2), F)
        ledge(k, trim, F, -1.85, 1.85, 11.0, 0.26, 0, 0.55)
        ledge(k, trim, F, -1.75, 1.75, 7.95, 0.24, 0, 0.45)
        gable = [(1.95, 11.25), (1.9, 11.5), (1.35, 11.75), (0.9, 12.15), (0.5, 12.45), (0, 12.6)]
        gable = gable + [(-a, b) for a, b in gable[::-1][1:]]
        k.poly(stone, *[S(a, b, 0.3) for a, b in gable])
        k.grid(lead, [[S(a, b + 0.02, 0.5) for a, b in gable], [S(a, b + 0.24, 0.5) for a, b in gable], [S(a * 0.98, b + 0.3, -half) for a, b in gable]], angle=40)
        for s in (-1, 1):
            k.turned(trim, [(0.3, 0), (0.3, 0.16), (0.1, 0.2)], 10, F(s * 0.45, 11.85, 0.3), angle=30)
        k.ball(grey, 0.32, F(0, 12.85, 0.3), segs=7, rings=5)
        k.ball(grey, 0.5, F(0, 7.35, 0.25), (1.0, 1.15, 1.0), 8, 6)
        for s in (-0.6, 0.6):
            k.ball(grey, 0.28, F(s, 7.3, 0.2), segs=6, rings=4)
    for s in (-1, 1):
        k.poly(lead, (-half, roof(H) + 0.25, s * H), (half, roof(H) + 0.25, s * H), (half, roof(1.6) + 0.25, s * 1.6), (-half, roof(1.6) + 0.25, s * 1.6))
        # what it springs from on either side
        k.box(stone, (2 * half + 0.3, 3.0, 0.7), (0, 0, s * (5.1 + 0.33)))
        k.box(trim, (2 * half + 0.5, 0.35, 0.9), (0, 2.85, s * (5.1 + 0.28)))
    return k.node("bridge-of-sighs-oxford", 3.0, 0.5, 16)


def off(F, d):
    return lambda s, y, q=0.0: F(s, y, q + d)


# ------------------------------------------------------------------------ King's College Chapel
def kings_chapel():
    # 88 m of glass and buttresses ( x, its east window at the +x end, on King's Parade ), four turrets 44 m high.
    k = Kit()
    stone, trim = mat("kc_stone", 0xD6CAB0, 0.92), mat("kc_trim", 0xE2D8C2, 0.9)
    worn, dark = mat("kc_worn", 0xBDB199, 0.95), mat("kc_dark", 0x2F3640, 0.28, 0.25)
    lead, door = mat("kc_lead", 0x83888B, 0.7, 0.2), mat("kc_door", 0x54412E, 0.85)
    X, Z, top = 45.0, 7.6, 27.0
    n = 12
    p = 74 / n
    for e in (-1, 1):
        F = facing(0, e * Z, 0, e)
        wall(k, stone, F, -X, X, 0, top, 0, 3)
        L = facing(0, e * 11.4, 0, e)
        # the low side chapels between the buttresses
        wall(k, stone, L, -37, 37, 0, 7.6, -0.6, 3)
        k.poly(lead, L(-37, 7.6, -0.6), L(37, 7.6, -0.6), L(37, 9.0, -3.8), L(-37, 9.0, -3.8))
        battled(k, trim, L, -37, 37, 7.4, 1.3, 0.35, 1.5, -0.5)
        for i in range(n):
            s = (-37 + (i + 0.5) * p)
            light(k, trim, dark, F, s, 9.6, 22.6, 2.25, 5, 0.35, 0.0, (15.4,), 0.6, 0.4)
            light(k, trim, dark, L, s, 2.2, 6.4, 1.7, 4, 0.25, -0.6, (), 0.5)
        for i in range(n + 1):
            s = -37 + i * p
            # a buttress in four steps, a pinnacle on it
            for y0, y1, d in ((0, 9, 4.6), (9, 15.5, 3.7), (15.5, 21, 2.9), (21, 25.2, 2.2)):
                k.box(trim, (1.35, y1 - y0, d), (s, y0, d / 2), F)
                k.grid(worn, [[F(s + q, y1, d), F(s + q, y1 + 0.9, d - 1.0)] for q in (-0.68, 0.68)], angle=20)
            o = F(s, 0, 1.4)
            k.box(trim, (1.25, 2.6, 1.6), (s, 25.2, 1.2), F)
            finial(k, trim, (o[0], 27.6, o[2]), 7.0, 0.62)
            for y in (11.5, 17.6):
                k.box(worn, (0.8, 1.4, 0.3), (s, y, 3.75 if y < 15 else 2.95), F)
        ledge(k, trim, F, -X, X, 25.0, 0.4, 0, 0.45)
        # a pierced parapet, battlements over it
        for s in spread(-X + 2, X - 2, 1.03):
            k.box(dark, (0.5, 0.8, 0.08), (s, 26.0, 0.42), F)
        k.box(trim, (2 * X, 1.9, 0.4), (0, 25.4, 0.2), F)
        battled(k, trim, F, -X, X, 27.3, 1.5, 0.4, 1.54, 0.4)
    for z0, z1 in ((-Z, 0), (Z, 0)):
        k.poly(lead, (-X, 26.6, z0), (X, 26.6, z0), (X, 29.4, z1), (-X, 29.4, z1))
    # --- its two ends: the great window, the low gable with a pierced crest
    for e in (-1, 1):
        G = facing(e * X, 0, e, 0)
        wall(k, stone, G, -Z, Z, 0, 27, 0, 3)
        k.poly(stone, G(-Z, 27), G(Z, 27), G(0, 30.4))
        light(k, trim, dark, G, 0, 7.6 if e > 0 else 8.6, 24.6, 5.3, 9, 0.5, 0.0, (13.2, 18.4), 0.55, 0.5)
        k.box(trim, (12.5, 0.6, 0.8), (0, 6.6, 0.3), G)
        for i in range(8):
            s = -Z + 1 + (2 * Z - 2) * (i + 0.5) / 8
            y = 27.2 + 3.4 * (1 - abs(s) / Z)
            k.box(trim, (1.4, 1.2, 0.5), (s, y - 0.3, 0.2), G)
            k.box(dark, (0.6, 0.6, 0.1), (s, y, 0.46), G)
            k.box(trim, (0.8, 0.9, 0.45), (s, y + 0.9, 0.2), G)
        o = G(0, 0, 0.2)
        finial(k, trim, (o[0], 31.2, o[2]), 3.2, 0.32)
        if e < 0:
            light(k, trim, door, G, 0, 0, 5.4, 1.5, 2, 0.5, 0.35, (), 0.8, 0.6)
            k.box(trim, (4.6, 6.6, 0.4), (0, 0, 0.18), G)
        for s in (-1, 1):
            # a corner turret: eight sides, panelled, open at the top, a crocketed cap
            x, z = e * 47.0, s * 8.7
            k.turned(stone, [(2.55, -0.5), (2.55, 1.4), (2.3, 1.6), (2.3, 10), (2.45, 10.2), (2.3, 10.5), (2.3, 20), (2.45, 20.2), (2.3, 20.5), (2.3, 30.5), (2.6, 30.8), (2.6, 31.4), (2.15, 31.6)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
            k.turned(dark, [(1.55, 31.5), (1.55, 38.5)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
            for j in range(8):
                a = TAU * (j + 0.5) / 8
                k.box(trim, (0.55, 7.6, 0.55), (0, 31.4, 0), around(a, 2.0, 0, x, z))
                H = around(TAU * j / 8, 1.75, 0, x, z)
                for y in (33.6, 35.9, 38.1):
                    k.box(trim, (1.2, 0.3, 0.25), (0, y, 0), H)
                k.box(trim, (0.12, 7, 0.2), (0, 31.5, 0), H)
                o = around(a, 2.1, 0, x, z)(0, 38.8, 0)
                finial(k, trim, o, 2.4, 0.22, bobs=False)
            k.turned(trim, [(2.25, 38.6), (2.35, 39.0), (2.35, 39.4), (1.75, 39.5), (1.7, 40.4), (1.15, 41.8), (0.55, 43.0), (0.28, 44.2)], 8, (x, 0, z), turn=math.pi / 8, angle=30)
            for y, r in ((40.4, 1.75), (41.6, 1.3), (42.7, 0.75)):
                k.turned(trim, [(r - 0.1, y), (r + 0.25, y + 0.15), (r - 0.1, y + 0.35)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            k.ball(trim, 0.45, (x, 44.6, z), segs=7, rings=5)
    return k.node("kings-chapel", 6.0, 0.45, 12)


# ------------------------------------------------------------------------ King's College's gatehouse and screen
def kings_gate():
    # Along King's Parade ( z; it faces +x ): a wall of open tracery either side of a gatehouse with a crown of turrets.
    k = Kit()
    stone, trim = mat("kg_stone", 0xDCCDAE, 0.92), mat("kg_trim", 0xE6DAC1, 0.9)
    worn, dark = mat("kg_worn", 0xC2B393, 0.95), mat("kg_dark", 0x343230, 0.5, 0.1)
    door, lead = mat("kg_door", 0x3B332C, 0.8), mat("kg_lead", 0x80868A, 0.7, 0.2)
    F = facing(0, 0, 1, 0)
    for side in (1, -1):
        G = facing(side * 4.2, 0, side, 0)
        # the gate, its ogee hood and panels
        k.arch(stone, G, -4.6, 4.6, 0, 9.4, 0, 1.95, 3.6, 0, 1.6, 12, (0.7, 0.25), door if side < 0 else None, rise=0.85)
        k.pipe(trim, [G(-2.9, 4.0, 0.25), G(-2.0, 5.6, 0.3), G(-0.9, 6.5, 0.35), G(0, 8.4, 0.4), G(0.9, 6.5, 0.35), G(2.0, 5.6, 0.3), G(2.9, 4.0, 0.25)], 0.2, 4)
        for s in spread(-4.0, 4.0, 0.85):
            if abs(s) > 0.6:
                upright(k, trim, G, s, 6.9 if abs(s) < 2.4 else 4.6, 9.2, 0.13, 0, 0.16)
        ledge(k, trim, G, -4.6, 4.6, 9.3, 0.4, 0, 0.4)
        for s in spread(-4.4, 4.4, 0.98):
            k.box(worn, (0.6, 0.7, 0.1), (s, 9.95, 0.14), G)
        k.box(trim, (9.2, 1.4, 0.3), (0, 9.7, -0.04), G)
        battled(k, trim, G, -4.6, 4.6, 11.1, 1.0, 0.35, 1.3, 0.15)
        # the porters' lodges on both sides
        for e in (-1, 1):
            H = lambda s, y, d=0.0, G=G, e=e: G(e * 8.7 + s, y, d - 0.6)  # noqa: E731
            wall(k, stone, H, -4.1, 4.1, 0, 7.6, 0, 3)
            for s in (-2.0, 2.0):
                light(k, trim, dark, H, s, 1.7, 5.9, 1.15, 3, 0.28, 0, (3.7,), 0.6)
            for s in (-4.0, 0, 4.0):
                k.box(trim, (0.55, 7.8, 0.7), (s, 0, 0.35), H)
            ledge(k, trim, H, -4.1, 4.1, 6.9, 0.3, 0, 0.3)
            battled(k, trim, H, -4.1, 4.1, 7.5, 1.1, 0.35, 1.2, 0.2)
        for e in (-1, 1):
            # its corner turrets with their little cupolas
            x, z = side * 4.0, e * 4.9
            k.turned(stone, [(1.25, -0.3), (1.25, 0.8), (1.05, 1.0), (1.05, 6), (1.15, 6.1), (1.05, 6.3), (1.05, 12.4), (1.3, 12.6), (1.3, 13.0), (0.9, 13.1)], 8, (x, 0, z), turn=math.pi / 8, angle=25)
            k.turned(dark, [(0.62, 13), (0.62, 15.6)], 8, (x, 0, z), turn=math.pi / 8)
            for j in range(8):
                k.box(trim, (0.24, 2.7, 0.26), (0, 13, 0), around(TAU * (j + 0.5) / 8, 0.86, 0, x, z))
            k.turned(trim, [(1.0, 15.6), (1.05, 15.9), (0.8, 16.1), (0.75, 16.6), (0.4, 17.5), (0.16, 18.6), (0.12, 19.2)], 8, (x, 0, z), turn=math.pi / 8, angle=30)
            k.ball(trim, 0.24, (x, 19.4, z), segs=6, rings=4)
    k.poly(lead, (-4.4, 9.6, -12.8), (4.4, 9.6, -12.8), (4.4, 9.6, 12.8), (-4.4, 9.6, 12.8))
    for e in (-1, 1):
        S = facing(0, e * 12.8, 0, e)
        wall(k, stone, S, -3.6, 3.6, 0, 7.6, 0, 3)
        W = facing(0, e * 1.95, 0, -e)
        k.poly(stone, W(-4.2, 0), W(4.2, 0), W(4.2, 3.6), W(-4.2, 3.6))
    # the crown: eight sides of tracery under a swept, crocketed cap
    k.turned(stone, [(3.3, 11), (3.3, 12.6), (3.0, 12.8)], 8, (0, 0, 0), turn=math.pi / 8, angle=25)
    k.turned(dark, [(2.35, 12.6), (2.35, 18.0)], 8, (0, 0, 0), turn=math.pi / 8, angle=25)
    for j in range(8):
        a = TAU * (j + 0.5) / 8
        k.box(trim, (0.5, 5.8, 0.6), (0, 12.6, 0), around(a, 2.85, 0))
        finial(k, trim, around(a, 2.95, 0)(0, 18.2, 0), 2.6, 0.22, bobs=False)
        H = around(TAU * j / 8, 2.45, 0)
        for y in (14.4, 16.2, 17.8):
            k.box(trim, (1.9, 0.22, 0.2), (0, y, 0), H)
        for s in (-0.45, 0, 0.45):
            k.box(trim, (0.13, 5.4, 0.18), (s, 12.6, 0), H)
    k.turned(trim, [(3.0, 18.0), (3.15, 18.4), (2.6, 18.6), (2.55, 19.2), (2.1, 20.2), (1.3, 21.1), (0.8, 22.0), (0.62, 23.2), (0.62, 24.6), (0.75, 24.8), (0.35, 25.6), (0.14, 27.0)], 16, (0, 0, 0), angle=40)
    k.ball(trim, 0.32, (0, 27.2, 0), segs=7, rings=5)
    # --- the screen: open windows of tracery between buttresses with pinnacles
    for e in (-1, 1):
        L = 30.0
        n = 5
        p = L / n
        for i in range(n):
            c = e * (12.9 + (i + 0.5) * p)
            k.arch(stone, F, c - p / 2, c + p / 2, 0, 6.6, c, 2.05, 4.3, 1.5, 0.6, 10, (0.3, 0.12), rear=True, rise=0.62)
            for s in (-1.03, 0, 1.03):
                k.box(trim, (0.16, 4.0, 0.2), (c + s, 1.5, -0.3), F)
            k.box(trim, (4.1, 0.16, 0.2), (c, 3.4, -0.3), F)
            for s in (-1.54, -0.52, 0.52, 1.54):
                k.pipe(trim, [F(c + s - 0.5, 4.2, -0.3), F(c + s, 4.9, -0.3), F(c + s + 0.5, 4.2, -0.3)], 0.08, 3)
            k.box(trim, (p, 0.35, 1.0), (c, 6.5, -0.3), F)
            for s in spread(c - p / 2, c + p / 2, 1.0):
                k.box(trim, (0.62, 0.55, 0.3), (s, 6.85, -0.3), F)
                k.poly(trim, F(s - 0.45, 7.4, -0.15), F(s + 0.45, 7.4, -0.15), F(s, 7.95, -0.15))
                k.poly(trim, F(s - 0.45, 7.4, -0.45), F(s + 0.45, 7.4, -0.45), F(s, 7.95, -0.45))
        for i in range(n + 1):
            c = e * (12.9 + i * p)
            k.box(trim, (0.85, 7.2, 1.5), (c, -0.3, -0.3), F)
            finial(k, trim, F(c, 6.9, -0.3), 5.0 if i % 2 else 3.4, 0.36)
    return k.node("kings-gate", 4.0, 0.5, 14)


BUILD = {"radcliffe-camera": radcliffe_camera, "bridge-of-sighs-oxford": bridge_of_sighs, "kings-chapel": kings_chapel, "kings-gate": kings_gate}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
