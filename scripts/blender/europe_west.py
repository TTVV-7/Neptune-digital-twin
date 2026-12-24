"""More of Europe's landmarks for City Drive, as europe.py: St Mark's and the Doge's Palace, Monte Carlo's casino,
Budapest's basilica, Vienna's opera and its giant wheel, Madrid's Metropolis, Lisbon's lift, Amsterdam's station and
palace, Prague's cathedral and its dancing house, Berlin's Victory Column.
  python europe_west.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe import at_height  # noqa: E402
from europe_more import diamonds, lancet, spire  # noqa: E402
from europe_south import lead_dome  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, ledge, light, slated, spike, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, rail, rose, statue, temple_front  # noqa: E402
from rome import cupola, flat, giant, horse, person, window  # noqa: E402
from vancouver import wall  # noqa: E402


def bowed(k, pane, trim, F, s, y0, y1, w, t=0.2, bars=True, n=8):
    """A round-headed window laid on a wall, a moulding round it."""
    k.poly(pane, F(s - w, y0, 0.05), F(s + w, y0, 0.05), *[F(s + w * math.cos(math.pi * i / n), y1 - w + w * math.sin(math.pi * i / n), 0.05) for i in range(n + 1)])
    if trim:
        k.pipe(trim, [F(s - w - t / 2, y0, 0.1), F(s - w - t / 2, y1 - w, 0.1)] + [F(s - (w + t / 2) * math.cos(math.pi * i / n), y1 - w + (w + t / 2) * math.sin(math.pi * i / n), 0.1) for i in range(1, n)] + [F(s + w + t / 2, y1 - w, 0.1), F(s + w + t / 2, y0, 0.1)], t, 4, caps=False)
        k.box(trim, (2 * w + 3 * t, t * 1.2, 0.4), (s, y0 - t * 1.2, 0.16), F)
        if bars:
            k.box(trim, (t * 0.4, y1 - y0 - 0.1, 0.08), (s, y0, 0.08), F)


def off(F, d):
    """The same wall's frame, d further out."""
    return lambda s, y, q=0.0: F(s, y, q + d)


SAINTS = ((0x9C3B2E, 0.7), (0x2F4E86, 0.65), (0xE9DFC6, 0.7), (0x4F6B3C, 0.7), (0x7B4A7A, 0.7))


def mosaic(k, F, s, y, half, d, n=7):
    """People in coloured robes on a mosaic's gold ground, the tallest in the middle of its arch."""
    for i in range(n):
        u = (i - (n - 1) / 2) / (n / 2)
        h, q, w = half * (0.42 + 0.4 * math.sqrt(1 - u * u)), s + u * half * 0.84, half * 0.68 / n
        m = mat(f"saint{i % 5}", *SAINTS[i % 5])
        k.poly(m, F(q - w, y, d), F(q + w, y, d), F(q + w * 0.8, y + h * 0.7, d), F(q, y + h * 0.82, d), F(q - w * 0.8, y + h * 0.7, d))
        k.poly(mat("saint2", *SAINTS[2]), *disc(F, w * 0.7, d + 0.02, q, y + h * 0.9, 8))


def block(k, m, x0, x1, z0, z1, y1, y0=0.0):
    k.box(m, (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, y0, (z0 + z1) / 2))


def top(k, m, x0, x1, z0, z1, y):
    k.poly(m, (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))


def sides(x0, x1, z0, z1):
    """The four walls of an oblong: ( frame, half its length, ( ax, az ) )."""
    cx, cz, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    return [(facing(cx + ax * hx, cz + az * hz, ax, az), hz if ax else hx, (ax, az)) for ax, az in SIDES]


# ------------------------------------------------------------------------ Venice: St Mark's
def san_marco():
    # -x is its front, on the square.
    k = Kit()
    stone, white, lead = mat("sr_stone", 0xC9BBA6, 0.9), mat("sr_white", 0xE8E2D4, 0.8), mat("sr_lead", 0x8E9AA0, 0.55, 0.25)
    dark, gold, blue = mat("sr_dark", 0x2E2B2A, 0.7), mat("sr_gold", 0xD9A93E, 0.38, 0.45), mat("sr_blue", 0x3C5C8C, 0.6)
    red, green, bronze = mat("sr_red", 0x8E5648, 0.7), mat("sr_green", 0x5C6E60, 0.6), mat("sr_bronze", 0x9A7C3C, 0.4, 0.55)
    block(k, stone, -33, 14, -29.5, 31.5, 17)
    block(k, stone, 14, 34, -13.5, 16.5, 15)
    k.turned(stone, [(7.5, 0), (7.5, 14), (8, 14.4)], 14, (34, 0, 1.5), a0=-math.pi / 2, a1=math.pi / 2, angle=30)
    k.turned(lead, [(8, 14.4), (5, 16.8), (0.1, 18)], 14, (34, 0, 1.5), a0=-math.pi / 2, a1=math.pi / 2, angle=40)
    block(k, stone, -44, -32, -26, 29, 9.4)
    top(k, lead, -33, 14, -29.5, 31.5, 17.1)
    top(k, lead, 14, 34, -13.5, 16.5, 15.1)
    for F, half, (ax, az) in sides(-33, 14, -29.5, 31.5):
        if ax < 0:
            continue
        n = 5 if az else 6
        for i in range(n):
            s = (i - (n - 1) / 2) * 2 * half / n
            bowed(k, dark, white, F, s, 10.4, 14.6, 1.3, 0.3)
            bowed(k, dark, white, F, s, 2.6, 7.4, 1.5, 0.3)
        k.cornice(white, F, -half, half, [(0, 8.6), (0.4, 9), (0.4, 9.4), (0, 9.5)], False)
        rail(k, white, F, -half, half, 17, 1.0, 0, 1.6)
    # The five domes: a brick drum of windows, a tall lead dome, an onion of ribs and a gold cross on each.
    for x, z, r, t in ((1.5, 1, 7.0, 45), (-17, 1, 6.6, 41.5), (19.5, 2, 6.6, 41.5), (1.5, -18.5, 6.2, 41), (1.5, 21.5, 6.2, 41)):
        k.box(stone, (r * 2.4, 5.4, r * 2.4), (x, 16.6, z))
        k.turned(stone, [(r * 1.04, 21.6), (r * 1.04, 25.6), (r * 1.1, 25.9), (r * 1.1, 26.4)], 24, (x, 0, z), angle=25)
        for i in range(16):
            bowed(k, dark, None, around(TAU * i / 16, r * 1.03, 0, x, z), 0, 22.4, 25.2, 0.5)
        h = t - 26.4 - 1.6
        k.turned(lead, [(r * 1.08, 26.4)] + [(r * 1.08 * math.cos(a) ** 0.72 + 0.02, 26.4 + h * (math.sin(a) ** 0.94)) for a in [math.pi / 2 * i / 9 for i in range(1, 9)]] + [(0.9, 26.4 + h)], 28, (x, 0, z))
        for i in range(14):
            a = TAU * i / 14
            k.pipe(lead, [(x + math.cos(a) * (r * 1.08 * math.cos(q) ** 0.72 + 0.05), 26.4 + h * math.sin(q) ** 0.94 + 0.03, z + math.sin(a) * (r * 1.08 * math.cos(q) ** 0.72 + 0.05)) for q in [0.02 + math.pi / 2 * i / 7 * 0.98 for i in range(7)]], 0.11, 3, caps=False)
        y = 26.4 + h
        k.turned(white, [(1.0, y - 0.4), (1.0, y + 1.7), (1.25, y + 1.9)], 8, (x, 0, z), angle=20)
        k.turned(lead, [(1.0, y + 1.9), (1.7, y + 2.9), (1.55, y + 3.9), (0.5, y + 5), (0.08, y + 6.2)], 12, (x, 0, z))
        k.box(gold, (0.14, 2.4, 0.14), (x, y + 6, z))
        for ax, az in ((1, 0), (0, 1)):
            k.box(gold, (0.14 + 1.5 * ax, 0.14, 0.14 + 1.5 * az), (x, y + 7.4, z))
    # The front: five deep doorways between bunches of columns, a gold mosaic over each; the terrace with the four horses.
    F = facing(-44.6, 1.5, -1, 0)
    w = [9.4, 9.8, 13.2, 9.8, 9.4]
    at, rnd = -sum(w) / 2, random.Random(5)
    for i, wide in enumerate(w):
        s, half = at + wide / 2, wide / 2 - 1.5
        at += wide
        big = 1.25 if i == 2 else 1.0
        spring = 5.0 if i == 2 else 4.4
        k.arch(stone, F, s - wide / 2, s + wide / 2, 0, 10.2 if i != 2 else 11.4, s, half, spring, 0, 2.6, 12, (0.6, 0.35), None, inside=white)
        k.poly(gold, *[F(s + half * math.cos(math.pi * j / 12), spring + half * math.sin(math.pi * j / 12), -2.4) for j in range(13)])
        mosaic(k, F, s, spring + 0.25, half, -2.3, 9 if i == 2 else 7)
        k.poly(red, F(s - half, 0, -2.4), F(s + half, 0, -2.4), F(s + half, spring, -2.4), F(s - half, spring, -2.4))
        k.poly(dark, F(s - half * 0.42, 0.3, -2.3), F(s + half * 0.42, 0.3, -2.3), F(s + half * 0.42, spring * 0.8, -2.3), F(s - half * 0.42, spring * 0.8, -2.3))
        k.box(white, (2 * half, 0.5, 0.5), (s, spring - 0.3, -2.3), F)
        for e in (-1, 1):
            for j in range(4):
                q, d = s + e * (half + 0.35 + 0.3 * j - (0.7 if j > 1 else 0)), 0.25 - (0.9 * (j % 2))
                k.column([white, red, green, white][(i + j) % 4], F, s + e * (half + 0.3 + (j // 2) * 0.75), 0.35 - (j % 2) * 0.75, 0.3, 3.0, 0.27, 8)
                k.column([green, white, red, white][(i + j) % 4], F, s + e * (half + 0.3 + (j // 2) * 0.75), 0.35 - (j % 2) * 0.75, 3.2, 5.4, 0.22, 7)
    half = sum(w) / 2
    k.box(white, (2 * half, 0.5, 3.4), (0, 9.7, -1.0), F)
    rail(k, white, F, -half, half, 10.2, 1.0, 0.5, 0.8)
    for e in (-1, 1):
        for q in (1.4, 3.4):
            horse(k, bronze, F(e * q, 10.9, 0.2), 2.5, math.pi)
    G = facing(-33.2, 1.5, -1, 0)
    at = -sum(w) / 2
    for i, wide in enumerate(w):
        s, hw = at + wide / 2, wide / 2 - 0.8
        at += wide
        mid = i == 2
        y = 17.2 if not mid else 18.4
        k.poly(blue if mid else gold, *[G(s + hw * math.cos(math.pi * j / 12), 14.0 + hw * math.sin(math.pi * j / 12) * 0.98, 0.35) for j in range(13)], G(s - hw, 10, 0.35), G(s + hw, 10, 0.35)) if not mid else k.poly(dark, *[G(s + hw * math.cos(math.pi * j / 12), 13.6 + hw * math.sin(math.pi * j / 12) * 0.9, 0.35) for j in range(13)], G(s - hw, 10, 0.35), G(s + hw, 10, 0.35))
        if not mid:
            mosaic(k, G, s, 11.4, hw, 0.44)
        else:
            for q in (-0.5, 0, 0.5):
                k.box(white, (0.24, 7.4, 0.3), (s + q * hw, 10, 0.4), G)
            for q in (12.6, 14.6):
                k.box(white, (2 * hw, 0.24, 0.3), (s, q, 0.4), G)
        # (An ogee of white marble leaves over each, somebody standing on its point.)
        rim = [(s + e * hw * q, 14.0 + hw * r) for e, q, r in ((-1, 1.04, -0.4), (-1, 1.0, 0.3), (-1, 0.82, 0.68), (-1, 0.5, 0.98), (-1, 0.22, 1.22), (0, 0, 1.62), (1, 0.22, 1.22), (1, 0.5, 0.98), (1, 0.82, 0.68), (1, 1.0, 0.3), (1, 1.04, -0.4))]
        k.pipe(white, [G(a, b, 0.5) for a, b in rim], 0.4, 5)
        k.poly(stone, *[G(a, b, 0.2) for a, b in rim])
        k.poly(blue if mid else gold, G(s - hw * 0.34, 14 + hw * 1.02, 0.42), G(s + hw * 0.34, 14 + hw * 1.02, 0.42), G(s, 14 + hw * 1.46, 0.42))
        for a, b in rim[1:-1]:
            if abs(a - s) > 0.4:
                k.ball(white, 0.42, G(a + (0.5 if a > s else -0.5), b + 0.5, 0.5), segs=6, rings=4)
        person(k, white, G(s, 14.0 + hw * 1.66, 0.4), 2.6 if mid else 2.1)
        if mid:
            k.ball(gold, 0.5, G(s, 14 + hw * 1.1, 0.7), segs=8, rings=5)
    at = -sum(w) / 2
    for i in range(6):
        k.box(white, (1.5, 9.4, 1.5), (at, 9.4, 0.1), G)
        k.box(white, (1.1, 2.6, 1.1), (at, 18.8, 0.1), G)
        k.box(white, (1.2, 4.0, 1.2), (at, 21.2, 0.1), G, 0.04)
        person(k, white, G(at, 16.4, 0.95), 1.9)
        at += w[i] if i < 5 else 0
    return k.node("san-marco", 6.0, 0.5, 14)


# ------------------------------------------------------------------------ Venice: the Doge's Palace
def doges_palace():
    # +z looks over the water, -x is the Piazzetta.
    k = Kit()
    white, pink, stone = mat("dg_white", 0xEDE6D8, 0.82), mat("dg_pink", 0xD9A998, 0.88), mat("dg_stone", 0xDDD2BE, 0.86)
    dark, roof, back = mat("dg_dark", 0x3A2F2B, 0.8), mat("dg_roof", 0x8D8A84, 0.7), mat("dg_back", 0x5E5046, 0.9)

    def front(F, half, n, windows, storeys=True, mid=True):
        bay = 2 * half / n
        # Pointed arches on stout columns, a loggia of twice as many with a pierced ring over each column.
        k.poly(back, F(-half, 0, -4), F(half, 0, -4), F(half, 13, -4), F(-half, 13, -4))
        k.poly(back, F(-half, 5.9, -4), F(half, 5.9, -4), F(half, 5.9, 0), F(-half, 5.9, 0))
        for i in range(n):
            s = -half + (i + 0.5) * bay
            k.arch(white, F, s - bay / 2, s + bay / 2, 0, 5.9, s, bay / 2 - 0.5, 3.0, 0, 0.9, 8, (0.22, 0.14), None, rise=1.05)
            for e in (-1, 1):
                q = s + e * bay / 4
                k.arch(white, F, q - bay / 4, q + bay / 4, 6.5, 13.0, q, bay / 4 - 0.2, 9.4, 6.5, 0.6, 6, (0.12, 0.12), None, rise=1.5)
        for i in range(n + 1):
            k.column(stone, F, -half + i * bay, -0.35, 0, 3.0, 0.62, 10)
        for i in range(2 * n + 1):
            q = -half + i * bay / 2
            k.column(white, F, q, -0.2, 7.4, 9.5, 0.24, 7)
            if 0 < i < 2 * n:
                k.poly(dark, *disc(F, 0.7, 0.06, q, 11.9, 10))
                for a, b in ((0.42, 0.42), (-0.42, 0.42), (0.42, -0.42), (-0.42, -0.42)):
                    k.box(white, (0.34, 0.34, 0.14), (q + a, 11.73 + b, 0.08), F)
        k.cornice(white, F, -half, half, [(0, 5.7), (0.4, 5.95), (0.4, 6.4), (0, 6.5)], False)
        rail(k, white, F, -half, half, 6.5, 1.0, -0.1, 1.1)
        k.cornice(white, F, -half, half, [(0, 12.7), (0.5, 13), (0.5, 13.5), (0, 13.6)], False)
        # The great plain wall in lozenges of pink and white marble, a few huge windows in it.
        nu = max(4, round(2 * half / 3.4))
        diamonds(k, [white, pink, pink], lambda u, v: F(-half + u, 13.6 + v, 0), 2 * half, 11.4, nu, 5)
        for i in range(windows):
            s = -half + (i + 0.5) * 2 * half / windows
            if mid and windows % 2 and i == windows // 2:
                continue
            k.poly(dark, F(s - 1.55, 14.8, 0.12), F(s + 1.55, 14.8, 0.12), *[F(s + 1.55 * math.cos(math.pi * j / 8), 19.4 + 2.3 * math.sin(math.pi * j / 8), 0.12) for j in range(9)])
            k.pipe(white, [F(s - 1.7, 14.6, 0.2), F(s - 1.7, 19.4, 0.2)] + [F(s - 1.7 * math.cos(math.pi * j / 8), 19.4 + 2.45 * math.sin(math.pi * j / 8), 0.2) for j in range(1, 8)] + [F(s + 1.7, 19.4, 0.2), F(s + 1.7, 14.6, 0.2)], 0.24, 5)
            k.box(white, (3.8, 0.4, 0.7), (s, 14.3, 0.2), F)
            k.grid(white, [disc(F, r, d, s, 23.2, 14) for r, d in ((0.95, 0.03), (0.95, 0.2), (0.66, 0.2), (0.66, 0.06))], True, 30)
            k.poly(dark, *disc(F, 0.66, 0.08, s, 23.2, 14))
        if mid:
            # (The balcony in the middle, its window and its tall marble gable.)
            k.box(white, (6.6, 11.4, 0.7), (0, 13.6, 0.1), F)
            k.poly(dark, F(-1.7, 15, 0.5), F(1.7, 15, 0.5), *[F(1.7 * math.cos(math.pi * j / 8), 20 + 2.6 * math.sin(math.pi * j / 8), 0.5) for j in range(9)])
            k.box(white, (5.4, 0.5, 2.0), (0, 14.1, 1.1), F)
            rail(k, white, F, -2.7, 2.7, 14.6, 1.0, 2.0, 0.6)
            for e in (-1, 1):
                for y in (15, 18.4, 21.8):
                    person(k, stone, F(e * 2.6, y, 0.75), 2.1)
                spike(k, white, F, e * 3.0, 24.8, 0.2, 0.9, 6.0)
            k.poly(white, F(-2.6, 25, 0.4), F(2.6, 25, 0.4), F(1.6, 28.4, 0.4), F(0, 31, 0.4), F(-1.6, 28.4, 0.4))
            person(k, stone, F(0, 31, 0.3), 2.6)
        k.cornice(white, F, -half, half, [(0, 24.6), (0.4, 24.9), (0.4, 25.3), (0, 25.4)], False)
        # A lace of white battlements.
        m = max(6, round(2 * half / 1.9))
        for i in range(m):
            s = -half + (i + 0.5) * 2 * half / m
            tall = i % 2 == 0
            k.box(white, (0.9 if tall else 0.6, 1.5, 0.3), (s, 25.3, 0), F)
            k.box(white, (1.2 if tall else 0.7, 1.4 if tall else 0.7, 0.3), (s, 26.7, 0), F, 0.1)

    front(facing(0, 72, 0, 1), 37.5, 17, 7)
    front(facing(-38, 34, -1, 0), 38, 17, 7)
    front(facing(38.5, 16, 1, 0), 56, 24, 9, mid=False)
    for e in ((-37.5, 72), (-38, -4), (37.5, 72)):
        k.box(white, (1.5, 24.6, 1.5), (e[0], 0, e[1]))
        k.box(white, (1.4, 5.2, 1.4), (e[0], 25, e[1]), None, 0.05)
    # Its other sides, plainer, round the court, and the roofs.
    for x0, x1, z0, z1 in ((-37, -20, -4, 68), (-37, 37.6, 47, 71), (15, 37.6, -72, 71)):
        block(k, pink, x0, x1 - 0.2, z0, z1 - 0.2, 24.8)
        cx, cz, a, b = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
        slated(k, roof, x0, x1, z0, z1, 25, 29.5, min(a, b) * 0.9, "x" if a > b else "z")
    for F, half in ((facing(-20, 22, 1, 0), 24), (facing(15, -12, -1, 0), 58), (facing(-2.5, 47, 0, -1), 17), (facing(26, -72, 0, -1), 11), (facing(-28.5, -4.1, 0, -1), 8.4)):
        n = round(half / 2.4)
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            for y0, y1 in ((1, 5.2), (7.4, 11.4), (15, 19.6)):
                bowed(k, dark, white, F, s, y0, y1, 1.1, 0.24)
        for y in (6, 13, 24):
            ledge(k, white, F, -half, half, y, 0.5, 0, 0.4)
    return k.node("doges-palace", 6.0, 0.5, 14)


# ------------------------------------------------------------------------ Monaco: the casino
def monte_carlo_casino():
    # -z is its front, on the Place du Casino; the sea is on +z.
    k = Kit()
    cream, trim, pane = mat("mc_cream", 0xE4D6B4, 0.88), mat("mc_trim", 0xF1E9D3, 0.8), mat("mc_pane", 0x39464C, 0.2, 0.3)
    copper, gold, dark = mat("mc_copper", 0x6E9A86, 0.6, 0.2), mat("mc_gold", 0xDDB24A, 0.32, 0.5), mat("mc_dark", 0x33302C, 0.85)
    glass, roof = mat("mc_glass", 0xBCD0D2, 0.1, 0.3), mat("mc_roof", 0x9B9A92, 0.8)
    X = -32.0

    def side(F, half, n, y1, big=False):
        bay = 2 * half / n
        k.poly(cream, F(-half, 0), F(half, 0), F(half, y1), F(-half, y1))
        for i in range(n):
            s = -half + (i + 0.5) * bay
            bowed(k, pane, trim, F, s, 1.6, 6.6, min(1.5, bay * 0.3), 0.3)
            window(k, trim, pane, F, s, 9.2, min(0.95, bay * 0.2), 3.4, 1 + i % 2, 0.02, 0.26)
            k.box(trim, (min(2.6, bay * 0.6), 0.5, 0.2), (s, y1 - 1.9, 0.08), F)
        for i in range(n + 1):
            flat(k, trim, F, -half + i * bay, 8, y1 - 0.9, 0.8, 0.3)
            for y in range(6):
                k.box(trim, (0.95, 0.8, 0.2), (-half + i * bay, 0.6 + y * 1.1, 0.06), F)
        k.cornice(trim, F, -half, half, [(0, 7.2), (0.4, 7.5), (0.4, 8), (0, 8.1)], False)
        k.cornice(trim, F, -half, half, [(0, y1 - 0.9), (0.5, y1 - 0.5), (0.9, y1), (0.9, y1 + 0.5), (0, y1 + 0.6)], False)
        rail(k, trim, F, -half, half, y1 + 0.5, 1.2, 0, 1.0)
        for i in range(0, n + 1, 2):
            k.turned(trim, [(0.3, y1 + 1.7), (0.55, y1 + 2.2), (0.3, y1 + 2.7), (0.1, y1 + 3.1)], 7, F(-half + i * bay, 0, 0.0))

    # The long wing toward the terraces, lower, then the main block, its middle standing forward.
    k.poly(roof, (-7, 13.1, -22.6), (34, 13.1, -22.6), (63.3, 13.1, 17.4), (47, 13.1, 20), (44, 13.1, 26.4), (-7, 13.1, 26.4))
    for p, q, n in (((-7, -22.8), (34, -22.8), 9), ((34, -22.8), (63.5, 17.5), 10), ((63.5, 17.5), (47, 20), 4), ((47, 20), (44, 26.6), 2), ((44, 26.6), (-7, 26.6), 11)):
        F, half = wall(p, q, (15, 5))
        side(F, half, n, 13)
    block(k, cream, X - 28, X + 25, -24, 24, 15.6)
    top(k, roof, X - 29, X + 25, -28, 28, 16.2)
    side(facing(X - 29, 0, -1, 0), 26, 9, 16)
    side(facing(X + 25.2, 0, 1, 0), 26, 9, 16)
    for e in (-1, 1):
        side(facing(X + e * 18.5 - 1.5, -28, 0, -1), 7.6, 3, 16)
        side(facing(X + e * 18.5 - 1.5, 28, 0, 1), 7.6, 3, 16)
    k.box(cream, (22, 18, 6), (X - 1.5, 0, -27))
    k.box(cream, (32, 18, 6), (X - 1.5, 0, 27))
    F = facing(X - 1.5, -30.4, 0, -1)
    k.poly(cream, F(-11, 0), F(11, 0), F(11, 18), F(-11, 18))
    for i in range(3):
        s = (i - 1) * 6.0
        k.poly(dark, F(s - 1.7, 0.4, 0.06), F(s + 1.7, 0.4, 0.06), F(s + 1.7, 5.4, 0.06), F(s - 1.7, 5.4, 0.06))
        k.box(gold, (0.12, 5, 0.1), (s, 0.4, 0.1), F)
        bowed(k, pane, trim, F, s, 8.8, 15.4, 1.9, 0.4)
        k.box(trim, (4.6, 0.3, 1.2), (s, 8.2, 0.5), F)
        rail(k, trim, F, s - 2.3, s + 2.3, 8.5, 1.0, 1.05, 0.5)
    for e in (-1, 1):
        for q in (3.0, 9.6):
            giant(k, trim, F, e * q, 0.7, 8.2, 16.2, 0.5, 10)
    k.cornice(trim, F, -11.4, 11.4, [(0, 16), (0.9, 16.4), (1.7, 17.2), (1.7, 18), (0, 18.1)])
    # The glass awning over the doors, on gilt brackets.
    k.grid(glass, [[F(s, y, d) for s in (-10.4, -5.2, 0, 5.2, 10.4)] for y, d in ((6.9, 0.2), (6.5, 2.6), (5.9, 4.8))], angle=20)
    for i in range(9):
        s = -10.4 + i * 2.6
        k.pipe(gold, [F(s, 6.95, 0.2), F(s, 6.55, 2.6), F(s, 5.95, 4.8)], 0.08, 4)
    k.pipe(gold, [F(-10.4, 5.9, 4.85), F(10.4, 5.9, 4.85)], 0.16, 5)
    # The attic with the clock between two reclining figures, a round-topped roof of green copper behind it.
    k.box(trim, (9.4, 4.4, 1.6), (0, 18, -0.6), F)
    k.poly(trim, *[F(4.7 * math.cos(math.pi * j / 10), 22.4 + 1.9 * math.sin(math.pi * j / 10), 0.2) for j in range(11)])
    k.poly(gold, *disc(F, 1.5, 0.34, 0, 21, 20))
    k.poly(trim, *disc(F, 1.24, 0.4, 0, 21, 20))
    for i in range(12):
        a = TAU * i / 12
        k.box(dark, (0.1, 0.24, 0.05), (math.cos(a) * 1.02, 20.88 + math.sin(a) * 1.02, 0.44), F)
    k.pipe(dark, [F(0, 21, 0.48), F(0.4, 21.8, 0.48)], 0.05, 3)
    k.pipe(dark, [F(0, 21, 0.48), F(-0.55, 21.1, 0.48)], 0.06, 3)
    for e in (-1, 1):
        k.pipe(gold, [F(e * 2.0, 23.4, 0.3), F(e * 3.6, 22.6, 0.6), F(e * 5.6, 22.0, 0.4)], [0.7, 0.55, 0.25], 7)
        person(k, gold, F(e * 1.9, 22.6, 0.4), 2.2)
    rows = [[(x, 16.4 + 9.2 * math.sin(a), 15 * math.cos(a)) for a in [math.pi * j / 14 for j in range(15)]] for x in (X - 15, X + 12)]
    k.grid(copper, rows, angle=40)
    for x in (X - 15, X + 12):
        k.poly(cream, *[(x, 16.4 + 9.2 * math.sin(a), 15 * math.cos(a)) for a in [math.pi * j / 14 for j in range(15)]])
    for i in range(10):
        x = mix(X - 15, X + 12, i / 9)
        k.pipe(copper, [(x, 16.5 + 9.2 * math.sin(a), 15.05 * math.cos(a)) for a in [math.pi * j / 10 for j in range(11)]], 0.12, 4, caps=False)
    k.box(gold, (27, 0.5, 0.5), (X - 1.5, 25.5, 0))
    # Two pairs of towers: on the square, and on the opera's side over the sea.
    for z, e, tall in ((-25.4, -1, 1.0), (25.4, 1, 1.12)):
        for a in (-1, 1):
            x = X - 1.5 + a * 13.8
            k.box(cream, (6, 16 * tall, 6), (x, 8, z))
            y = 8 + 16 * tall
            for ax, az in SIDES:
                G = facing(x + ax * 3, z + az * 3, ax, az)
                for q in (-2.5, 2.5):
                    flat(k, trim, G, q, 16.4, y - 0.4, 0.7, 0.24)
                bowed(k, pane, trim, G, 0, y - 6.0, y - 1.6, 0.9, 0.24)
                k.cornice(trim, G, -3.1, 3.1, [(0, y - 0.6), (0.5, y - 0.2), (0.9, y + 0.3), (0.9, y + 0.8), (0, y + 0.9)])
                H = facing(x + ax * 2.3, z + az * 2.3, ax, az)
                k.arch(trim, H, -2.3, 2.3, y + 0.8, y + 6.2, 0, 1.2, y + 3.6, y + 1.8, 0.5, 8, (0.2, 0.12), dark)
                k.cornice(trim, H, -2.4, 2.4, [(0, y + 5.8), (0.5, y + 6.2), (0.5, y + 6.7), (0, y + 6.8)])
            k.turned(copper, [(3.0, y + 6.7), (2.9, y + 7.6), (2.3, y + 9.0), (1.2, y + 10.0), (0.8, y + 10.4)], 12, (x, 0, z), angle=40)
            k.turned(trim, [(0.8, y + 10.2), (0.8, y + 11.8), (1.0, y + 12)], 8, (x, 0, z), angle=20)
            k.turned(copper, [(1.0, y + 12), (0.5, y + 13), (0.06, y + 14.6)], 8, (x, 0, z))
            k.pipe(gold, [(x, y + 14.4, z), (x, y + 16.4, z)], 0.07, 4)
            k.ball(gold, 0.26, (x, y + 14.8, z), segs=7, rings=5)
    # The opera's three great windows over the terraces.
    G = facing(X - 1.5, 30.1, 0, 1)
    k.poly(cream, G(-16, 0), G(16, 0), G(16, 18), G(-16, 18))
    for i in range(3):
        s = (i - 1) * 7.0
        bowed(k, pane, trim, G, s, 6.4, 15.6, 2.6, 0.5)
        for q in (-1, 1):
            k.box(trim, (0.16, 8, 0.1), (s + q * 0.9, 6.4, 0.1), G)
        for y in (8.6, 10.8, 13):
            k.box(trim, (5.2, 0.14, 0.1), (s, y, 0.1), G)
        bowed(k, dark, trim, G, s, 0.6, 4.6, 1.5, 0.3)
    for i in range(4):
        giant(k, trim, G, (i - 1.5) * 7.0, 0.6, 5.6, 16.2, 0.5, 10)
    k.cornice(trim, G, -16.3, 16.3, [(0, 16), (0.9, 16.4), (1.5, 17.2), (1.5, 18), (0, 18.1)])
    rail(k, trim, G, -16, 16, 18, 1.2, 0.2, 1.0)
    return k.node("monte-carlo-casino", 6.0, 0.5, 14)


# ------------------------------------------------------------------------ Budapest: St Stephen's basilica
def st_stephens_basilica():
    # -x is its front, two towers on the square; the great dome behind them.
    k = Kit()
    stone, trim, pane = mat("sb_stone", 0xCFC4AA, 0.92), mat("sb_trim", 0xE2D9C2, 0.86), mat("sb_pane", 0x38434A, 0.25, 0.3)
    copper, gold, dark = mat("sb_copper", 0x5F8F7C, 0.62, 0.2), mat("sb_gold", 0xDDB24A, 0.32, 0.5), mat("sb_dark", 0x2E2B28, 0.9)

    def side(F, half, n, y1, lower=True):
        bay = 2 * half / n
        k.poly(stone, F(-half, 0), F(half, 0), F(half, y1), F(-half, y1))
        for i in range(n):
            s = -half + (i + 0.5) * bay
            if lower:
                bowed(k, pane, trim, F, s, 3, 9, 1.2, 0.3)
            bowed(k, pane, trim, F, s, 13, 20.6, 1.6, 0.36)
        for i in range(n + 1):
            flat(k, trim, F, -half + i * bay, 2, y1 - 1.6, 1.2, 0.5)
        for y in (1.2, 11):
            ledge(k, trim, F, -half, half, y, 0.6, 0, 0.5)
        k.cornice(trim, F, -half, half, [(0, y1 - 2), (0.6, y1 - 1.6), (1.4, y1 - 0.6), (1.4, y1), (0, y1 + 0.1)], False)
        rail(k, trim, F, -half, half, y1, 1.4, 0.4, 1.2)

    for F, half, (ax, az) in sides(-31, 18, -26.5, 26.5):
        if ax >= 0:
            side(F, half, 8 if az else 7, 25)
    top(k, copper, -31, 18, -26.5, 26.5, 25.1)
    k.turned(stone, [(20, 0), (20, 25), (20.6, 25.4), (20.6, 26)], 28, (24, 0, 0), a0=-math.pi / 2, a1=math.pi / 2, angle=25)
    top(k, copper, 18, 24, -20, 20, 25.6)
    k.turned(copper, [(20, 26), (14, 29)], 28, (24, 0, 0), a0=-math.pi / 2, a1=math.pi / 2, angle=25)
    # (The apse's colonnade, a ring of tall columns, statues over it.)
    for i in range(13):
        a = -math.pi / 2 + math.pi * (i + 0.5) / 13
        F = around(a, 20, 0, 24, 0)
        giant(k, trim, F, 0, 1.0, 4, 19, 0.7, 10)
        bowed(k, pane, None, around(a + math.pi / 26, 20, 0, 24, 0), 0, 7, 17, 1.0)
        person(k, trim, F(0, 26, 0.2), 3)
    k.turned(stone, [(11, 25), (11, 34)], 24, (22, 0, 0), angle=25)
    k.turned(copper, [(11.4, 34), (10.4, 36.4), (6, 39), (0.1, 40)], 24, (22, 0, 0))
    # The cross of high roofs, a gable at each end.
    slated(k, copper, -33, 24, -13.5, 13.5, 34, 40, 0, "x")
    slated(k, copper, -18.5, 9, -28, 28.5, 34, 40, 0, "z")
    for F, half in ((facing(-4.7, -27.4, 0, -1), 13.8), (facing(-4.7, 28.1, 0, 1), 13.8)):
        k.poly(stone, F(-half, 0, 0.4), F(half, 0, 0.4), F(half, 34, 0.4), F(-half, 34, 0.4))
        for q in (-1, 1):
            k.poly(stone, F(q * half, 0, 0.4), F(q * half, 34, 0.4), F(q * half, 34, -14), F(q * half, 0, -14))
        for s in (-12.6, -5.2, 5.2, 12.6):
            giant(k, trim, F, s, 1.1, 5, 24, 0.95, 12)
        for s in (-8.9, 0, 8.9):
            bowed(k, pane, trim, F, s, 7, 13 if s else 15, 1.4 if s else 2, 0.36)
            window(k, trim, pane, F, s, 17.4, 1.1, 4, 1, 0.42, 0.3)
        k.cornice(trim, F, -half - 0.4, half + 0.4, [(0.4, 24), (1.6, 24.8), (2.4, 26), (2.4, 27), (0, 27.2)])
        bowed(k, pane, trim, F, 0, 27.6, 33.4, 3.4, 0.4)
        temple_front(k, stone, trim, facing(-4.7, -27.6 if F(0, 0)[2] < 0 else 28.3, 0, -1 if F(0, 0)[2] < 0 else 1), half, 33.6, 7, 3, 1.2)
    block(k, stone, -33, 9, -13.5, 13.5, 34, 24)
    # The two towers.
    for e in (-1, 1):
        x, z = -37.2, e * 24.6
        k.box(stone, (10.8, 55, 10.8), (x, 0, z))
        for ax, az in SIDES:
            F = facing(x + ax * 5.4, z + az * 5.4, ax, az)
            for s in (-4.4, 4.4):
                for y0, y1 in ((2, 23), (27, 40), (42, 53.6)):
                    flat(k, trim, F, s, y0, y1, 1.5, 0.45)
            bowed(k, pane, trim, F, 0, 5, 11.4, 1.4, 0.36)
            window(k, trim, pane, F, 0, 15.4, 1.2, 4.6, 1, 0.02, 0.3)
            bowed(k, pane, trim, F, 0, 28.4, 37, 1.6, 0.4)
            k.poly(gold, *disc(F, 1.7, 0.24, 0, 25.0, 20)) if False else None
            bowed(k, dark, trim, F, 0, 43, 51.6, 1.9, 0.44, False)
            for i in range(6):
                k.box(trim, (3.6, 0.24, 0.3), (0, 43.6 + i * 1.1, 0.14), F)
            for y in (24, 40.4, 54):
                k.cornice(trim, F, -5.8, 5.8, [(0, y), (0.7, y + 0.5), (1.2, y + 1.1), (1.2, y + 1.7), (0, y + 1.8)])
        for a in (-1, 1):
            for b in (-1, 1):
                k.box(trim, (1.3, 3.0, 1.3), (x + a * 4.8, 55.6, z + b * 4.8))
                k.ball(trim, 0.7, (x + a * 4.8, 59, z + b * 4.8), segs=8, rings=6)
        k.turned(stone, [(4.4, 55.6), (4.4, 60), (4.9, 60.4), (4.9, 61)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            bowed(k, dark, None, around(TAU * i / 8, 4.4 * math.cos(math.pi / 8), 0, x, z), 0, 56.4, 59.4, 0.7)
        k.turned(copper, [(4.9, 61), (4.8, 62.6), (3.9, 65), (2.2, 66.8), (1.5, 67.6)], 16, (x, 0, z))
        k.turned(trim, [(1.5, 67.4), (1.5, 71), (1.9, 71.3)], 8, (x, 0, z), angle=20)
        for i in range(4):
            bowed(k, dark, None, around(TAU * i / 4 + TAU / 8, 1.42, 0, x, z), 0, 68, 70.6, 0.42)
        k.turned(copper, [(1.9, 71.3), (1.5, 72.6), (0.5, 74), (0.1, 76.4)], 12, (x, 0, z))
        k.ball(gold, 0.4, (x, 76.6, z), segs=8, rings=6)
        k.box(gold, (0.14, 2.6, 0.14), (x, 76.6, z))
        k.box(gold, (0.14, 0.14, 1.3), (x, 78.3, z))
    # The front between them: columns under an arch as wide as a street, a pediment with a mosaic over it.
    F = facing(-41.8, 0, -1, 0)
    k.poly(stone, F(-19.2, 0, -5), F(19.2, 0, -5), F(19.2, 26, -5), F(-19.2, 26, -5))
    for i in range(12):
        k.box(trim, (36 + (12 - i) * 0.2, 0.3, 8.6 - i * 0.5), (0, i * 0.3, -1.2 - i * 0.25), F)
    k.arch(stone, F, -14.5, 14.5, 3.4, 34, 0, 7.6, 21.4, 3.4, 5.5, 16, (1.3, 0.6), None, inside=trim)
    k.poly(dark, F(-2.6, 3.6, -5.3), F(2.6, 3.6, -5.3), F(2.6, 11.4, -5.3), F(-2.6, 11.4, -5.3))
    k.poly(gold, *[F(6.9 * math.cos(math.pi * j / 14), 21.4 + 6.9 * math.sin(math.pi * j / 14), -4.8) for j in range(15)])
    mosaic(k, F, 0, 21.9, 6.6, -4.7, 9)
    window(k, trim, pane, F, 0, 13.4, 1.8, 5.4, 1, -4.9, 0.4)
    k.box(trim, (15.2, 1.2, 1.2), (0, 20.4, -4.6), F)
    for e in (-1, 1):
        for q in (9.2, 13.2):
            giant(k, trim, F, e * q, 1.2, 3.4, 22, 1.0, 14)
        window(k, trim, pane, F, e * 11.2, 8, 1.1, 4.4, 2, 0.0, 0.3)
        person(k, trim, F(e * 11.2, 15, 0.7), 3.8)
        k.box(trim, (6.4, 2.2, 2.6), (e * 11.2, 22, 0.7), F)
    k.cornice(trim, F, -15.2, 15.2, [(0, 31.8), (0.9, 32.4), (1.9, 33.4), (1.9, 34.2), (0, 34.4)])
    temple_front(k, stone, trim, F, 14.8, 34.2, 7.4, 8, 1.6)
    for s in (-14.6, 0, 14.6):
        statue(k, trim, F(s, 42 if s == 0 else 35, 0.4), 4.2, math.pi)
    # The dome: a square foot with a small dome at each corner, a colonnaded drum, ribs of gilt, the lantern.
    x = -4.5
    k.box(stone, (31, 9, 31), (x, 34, 0))
    for ax, az in SIDES:
        k.cornice(trim, facing(x + ax * 15.5, az * 15.5, ax, az), -15.8, 15.8, [(0, 42), (0.6, 42.4), (0.6, 43), (0, 43.2)])
    for a in (-1, 1):
        for b in (-1, 1):
            q, w = x + a * 21.6, b * 21
            k.turned(stone, [(3.4, 25), (3.4, 31.6), (3.9, 32), (3.9, 32.6)], 8, (q, 0, w), turn=math.pi / 8, angle=20)
            for i in range(8):
                bowed(k, dark, None, around(TAU * i / 8, 3.4 * math.cos(math.pi / 8), 0, q, w), 0, 26.4, 30.6, 0.6)
            k.turned(copper, [(3.8, 32.6), (3.6, 34), (2.6, 36), (0.9, 37.4), (0.6, 39.6), (0.05, 41)], 14, (q, 0, w))
    cupola(k, stone, trim, copper, pane, (x, 0), 13.0, 43, 17, 18.5, 11, 16, 16, 40)
    for i in range(16):
        giant(k, trim, around(TAU * (i + 0.5) / 16, 13.6, 0, x, 0), 0, 0, 45, 58, 0.62, 9)
    k.ball(gold, 0.9, (x, 94.6, 0), segs=10, rings=8)
    k.box(gold, (0.24, 4.4, 0.24), (x, 94.8, 0))
    k.box(gold, (0.24, 0.24, 2.4), (x, 97.6, 0))
    return k.node("st-stephens-basilica", 7.0, 0.5, 14, broad=True)


# ------------------------------------------------------------------------ Vienna: the State Opera
def vienna_opera():
    # -x is its loggia, on the Ring.
    k = Kit()
    stone, trim, pane = mat("vo_stone", 0xCDBF9F, 0.92), mat("vo_trim", 0xDED2B6, 0.88), mat("vo_pane", 0x3A434A, 0.22, 0.3)
    copper, dark, bronze = mat("vo_copper", 0x6C9684, 0.62, 0.2), mat("vo_dark", 0x2C2825, 0.9), mat("vo_bronze", 0x4C5A4E, 0.45, 0.5)

    def side(F, half, n, y1, ground=True):
        bay = 2 * half / n
        k.poly(stone, F(-half, 0), F(half, 0), F(half, y1), F(-half, y1))
        for i in range(n):
            s = -half + (i + 0.5) * bay
            if ground:
                k.arch(trim, off(F, 0.14), s - bay * 0.4, s + bay * 0.4, 0.4, 6.8, s, bay * 0.28, 4.4, 0.4, 0.14, 8, (0.3, 0.2), None)
                bowed(k, dark, None, F, s, 0.6, 4.4 + bay * 0.28, bay * 0.28)
            for e in (-1, 1):
                bowed(k, pane, trim, F, s + e * bay * 0.16, 8.8, 13.4, bay * 0.12, 0.2, False)
            k.pipe(trim, [F(s - bay * 0.32, 13.2, 0.2)] + [F(s - bay * 0.32 * math.cos(math.pi * j / 6), 13.2 + bay * 0.3 * math.sin(math.pi * j / 6), 0.2) for j in range(1, 6)] + [F(s + bay * 0.32, 13.2, 0.2)], 0.22, 5)
        for i in range(n + 1):
            flat(k, trim, F, -half + i * bay, 7.8, y1 - 0.9, 0.7, 0.3)
        k.cornice(trim, F, -half, half, [(0, 6.8), (0.5, 7.1), (0.5, 7.6), (0, 7.7)], False)
        k.cornice(trim, F, -half, half, [(0, y1 - 0.9), (0.5, y1 - 0.5), (1, y1), (1, y1 + 0.5), (0, y1 + 0.6)], False)
        rail(k, trim, F, -half, half, y1 + 0.5, 1.3, 0.2, 1.1)

    def mansard(x0, x1, z0, z1, y0, y1, inset):
        a, b = (x0, x1, z0, z1), (x0 + inset, x1 - inset, z0 + inset, z1 - inset)
        ring = lambda q, y: [(q[0], y, q[2]), (q[1], y, q[2]), (q[1], y, q[3]), (q[0], y, q[3])]  # noqa: E731
        m = tuple(mix(p, q, 0.55) for p, q in zip(a, b))
        k.grid(copper, [ring(a, y0), ring(m, mix(y0, y1, 0.75)), ring(b, y1)], True, 20)
        k.poly(copper, *ring(b, y1))
        for q in range(4):
            r = [ring(a, y0)[q], ring(m, mix(y0, y1, 0.75))[q], ring(b, y1)[q]]
            k.pipe(copper, r, 0.24, 4)
        k.band(trim, [(p[0], p[2]) for p in ring(b, y1)], [(0, y1 - 0.1), (0.2, y1), (0.2, y1 + 0.5), (0, y1 + 0.5)])

    # The low body, two pairs of wings across it.
    block(k, stone, -52, 10, -28, 28, 17)
    top(k, copper, -52, 10, -28, 28, 17.1)
    for e in (-1, 1):
        side(facing(-52.2, e * 23.8, -1, 0), 4.8, 2, 17)
    for e in (-1, 1):
        side(facing(-29.5, e * 28.6, 0, e), 22.5, 8, 17)
        side(facing(24, e * 42.8, 0, e), 14, 5, 18)
        block(k, stone, 10, 38, min(e * 18, e * 42.4), max(e * 18, e * 42.4), 18)
        top(k, copper, 10, 38, min(e * 18, e * 42.4), max(e * 18, e * 42.4), 18.2)
        for x0, x1 in ((-7, 10), (38, 55)):
            side(facing((x0 + x1) / 2, e * 49, 0, e), 8.5, 3, 20)
            for q in ((x0, -1), (x1, 1)):
                side(facing(q[0], e * 38.8, q[1], 0), 10.2, 3, 20)
    side(facing(55, 34, 1, 0), 15, 5, 20)
    side(facing(55, -34, 1, 0), 15, 5, 20)
    side(facing(60, 0, 1, 0), 19, 7, 20)
    for e in (-1, 1):
        side(facing(57.5, e * 19, 0, e), 2.5, 1, 20)
    for x0, x1 in ((-7, 10), (38, 55)):
        block(k, stone, x0 + 0.1, x1 - 0.1, -48.9, 48.9, 20)
        mansard(x0, x1, -49, 49, 20.4, 26.6, 4)
    # The great roof, rounded like a trunk's lid, over the house and the stage.
    block(k, stone, -42, 60, -18.9, 18.9, 27)
    for F, half, (ax, az) in sides(-42, 60, -19, 19):
        n = 20 if az else 7
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            bowed(k, pane, trim, F, s, 21, 25.4, 0.9, 0.2, False)
        k.cornice(trim, F, -half, half, [(0, 26.4), (0.5, 26.8), (0.9, 27.2), (0.9, 27.8), (0, 27.9)], False)
    rows = []
    for t in range(7):
        a = math.pi / 2 * t / 6
        out, y = 1 - 0.34 * math.sin(a) ** 2 * 1.0, 27.8 + 13 * math.sin(a) ** 0.9
        z, d = 19 * (math.cos(a) * 0.62 + 0.38), 19 * (1 - (math.cos(a) * 0.62 + 0.38))
        rows.append([(-42 + d, y, -z), (60 - d, y, -z), (60 - d, y, z), (-42 + d, y, z)])
    k.grid(copper, rows, True, 25)
    k.poly(copper, *rows[-1])
    for q in range(4):
        k.pipe(copper, [r[q] for r in rows], 0.34, 5)
    k.band(trim, [(p[0], p[2]) for p in rows[-1]], [(0, 40.7), (0.3, 40.8), (0.3, 41.6), (0, 41.6)])
    for i in range(24):
        x = mix(-39, 57, i / 23)
        for e in (0, 2):
            k.pipe(copper, [(min(max(x, r[0][0]), r[1][0]), r[0][1] + 0.04, r[e][2]) for r in rows], 0.1, 3, caps=False)
    # The loggia: five arches below, five open ones over them with a bronze figure in each, two winged horses on top.
    k.box(stone, (8, 8, 38), (-56, 0, 0))
    F = facing(-60, 0, -1, 0)
    for i in range(5):
        s = (i - 2) * 6.4
        k.arch(stone, F, s - 3.2, s + 3.2, 0.3, 8, s, 2.1, 4.6, 0.3, 1.6, 10, (0.4, 0.3), dark)
        k.arch(trim, F, s - 3.2, s + 3.2, 8, 19, s, 2.35, 14, 8.8, 5.0, 10, (0.5, 0.35), mat("vo_fresco", 0xA98E62, 0.8))
        rail(k, trim, F, s - 2.3, s + 2.3, 8.8, 1.0, -0.3, 0.6)
        person(k, bronze, F(s, 9.0, -1.4), 3.0)
        k.column(trim, F, s - 2.9, 0.5, 8.8, 14, 0.3, 8)
        k.column(trim, F, s + 2.9, 0.5, 8.8, 14, 0.3, 8)
    for e in (-1, 1):
        k.poly(stone, F(e * 16, 0), F(e * 19, 0), F(e * 19, 19), F(e * 16, 19))
        flat(k, trim, F, e * 17.5, 8, 18.4, 1.5, 0.4)
        G = facing(-56, e * 19, 0, e)
        k.poly(stone, G(-4, 0), G(4, 0), G(4, 19), G(-4, 19))
        bowed(k, dark, trim, G, 0, 1, 6, 1.6, 0.3)
        bowed(k, pane, trim, G, 0, 9.6, 15.6, 1.8, 0.36)
        k.box(trim, (3.2, 2.2, 3.2), (-57.6, 19.6, e * 15.4))
        horse(k, bronze, (-57.6, 21.8, e * 15.4), 4.6, math.pi, rider=True, rear=0.35)
        # (The two fountains beside it.)
        k.turned(stone, [(3.4, 0), (3.4, 0.9), (3.0, 0.9), (3.0, 0.5), (0.1, 0.5)], 16, (-57, 0, e * 25))
        k.turned(trim, [(0.8, 0.4), (0.5, 2.0), (1.9, 3.0), (1.9, 3.2), (0.4, 3.2), (0.4, 5), (0.1, 5.2)], 12, (-57, 0, e * 25))
        person(k, trim, (-57, 5.1, e * 25), 2.4)
    top(k, copper, -60, -42, -19, 19, 19.1)
    k.cornice(trim, F, -19.4, 19.4, [(0, 18), (0.6, 18.4), (1.1, 19), (1.1, 19.6), (0, 19.7)])
    rail(k, trim, F, -19, 19, 19.6, 1.3, 0.2, 1.0)
    return k.node("vienna-opera", 7.0, 0.5, 14)


# ------------------------------------------------------------------------ Vienna: the giant wheel
def riesenrad():
    # Its wheel stands along x.
    k = Kit()
    iron, red, pale = mat("rr_iron", 0x4B4F52, 0.6, 0.4), mat("rr_red", 0x9C2F28, 0.55), mat("rr_pale", 0xE8E2D2, 0.7)
    pane, roof = mat("rr_pane", 0x33424A, 0.15, 0.3), mat("rr_roof", 0x6A6E70, 0.7)
    cx, cy, cz, r = -3.6, 33.2, 3.2, 30.4
    P = lambda a, q, z: (cx + math.cos(a) * q, cy + math.sin(a) * q, cz + z)  # noqa: E731
    n = 30
    for z in (-3.1, 3.1):
        for q, w in ((r, 0.3), (r - 3.2, 0.22)):
            k.pipe(iron, [P(TAU * i / 60, q, z) for i in range(61)], w, 5, caps=False)
        for i in range(n):
            a, b = TAU * i / n, TAU * (i + 1) / n
            k.pipe(iron, [P(a, r, z), P(a, r - 3.2, z)], 0.14, 4, caps=False)
            k.pipe(iron, [P(a, r, z), P(b, r - 3.2, z)], 0.08, 3, caps=False)
            k.pipe(iron, [P(b, r, z), P(a, r - 3.2, z)], 0.08, 3, caps=False)
            # (Cables to the hub, each to the far side of it.)
            k.pipe(iron, [P(a, r - 3.2, z), P(a + (0.5 if i % 2 else -0.5), 1.4, z * 0.7)], 0.07, 3, caps=False)
    for i in range(n):
        a = TAU * i / n
        k.pipe(iron, [P(a, r, -3.1), P(a, r, 3.1)], 0.16, 4, caps=False)
        k.pipe(iron, [P(a, r - 3.2, -3.1), P(a, r - 3.2, 3.1)], 0.12, 4, caps=False)
    k.pipe(iron, [(cx, cy, cz - 7.4), (cx, cy, cz + 7.4)], 0.9, 12)
    for z in (-3.1, 3.1):
        k.pipe(iron, [(cx, cy, cz + z - 0.4), (cx, cy, cz + z + 0.4)], 1.9, 16)
    # Its fifteen red cabins, six windows a side, always upright.
    for i in range(15):
        a = TAU * (i * 2 + 0.5) / n
        x, y, z = P(a, r + 0.1, 0)
        k.box(red, (4.6, 1.3, 2.5), (x, y - 1.6, z))
        k.box(pane, (4.3, 1.3, 2.2), (x, y - 0.3, z))
        for e in (-1, 1):
            for q in range(7):
                k.box(red, (0.18, 1.3, 0.12), (x - 2.2 + q * 4.4 / 6, y - 0.3, z + e * 1.18))
        for e in (-1, 1):
            k.box(red, (0.12, 1.3, 2.4), (x + e * 2.22, y - 0.3, z))
        k.box(red, (4.7, 0.3, 2.6), (x, y + 1.0, z))
        k.grid(roof, [[(x + e * 2.5, y + 1.3 + 0.55 * math.sin(math.pi * j / 6), z + 1.4 * math.cos(math.pi * j / 6)) for j in range(7)] for e in (-1, 1)], angle=50)
        k.box(pale, (4.64, 0.16, 2.54), (x, y - 0.55, z))
    # The legs: a pair of lattice towers on each side, leaning in to the hub.
    for e in (-1, 1):
        head = (cx, cy, cz + e * 6.6)
        for a in (-1, 1):
            foot = [(cx + a * 15 + q * 1.4, 0, cz + e * (9.4 + w * 1.2)) for q, w in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            tops = [(cx + q * 0.5, cy, cz + e * (6.4 + w * 0.5)) for q, w in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            for p, q in zip(foot, tops):
                k.pipe(iron, [p, q], [0.26, 0.16], 4)
            m = 11
            for j in range(m):
                t, u = j / m, (j + 1) / m
                for c in range(4):
                    p0, p1 = [mix(foot[c][q], tops[c][q], t) for q in range(3)], [mix(foot[(c + 1) % 4][q], tops[(c + 1) % 4][q], u) for q in range(3)]
                    k.pipe(iron, [tuple(p0), tuple(p1)], 0.08, 3, caps=False)
            k.box(pale, (4.6, 1.2, 4.2), (cx + a * 15, 0, cz + e * 9.4))
        k.pipe(iron, [(cx - 9.2, 12.8, cz + e * 8.3), (cx + 9.2, 12.8, cz + e * 8.3)], 0.2, 4)
    # The low house you board from.
    k.box(pale, (22, 4.4, 9), (cx + 26, 0, cz))
    k.box(roof, (24, 0.7, 11), (cx + 26, 4.4, cz))
    for F, half, _ in sides(cx + 15, cx + 37, cz - 4.5, cz + 4.5):
        for i in range(round(half / 1.4)):
            light(k, pane, F, -half + (i + 0.5) * 2 * half / round(half / 1.4), 0.6, 3.4, 0.9, 0.1, pane, red, 0.16)
    k.box(roof, (12, 0.4, 7), (cx, 0.9, cz))
    return k.node("riesenrad", 4.0, 0.62, 10, ground=True)


# ------------------------------------------------------------------------ Madrid: the Metropolis building
def metropolis_madrid():
    # +x is its rounded corner, where Alcalá and the Gran Vía part.
    k = Kit()
    stone, trim, pane = mat("mp_stone", 0xE3DAC4, 0.88), mat("mp_trim", 0xF0E9D7, 0.82), mat("mp_pane", 0x37434B, 0.2, 0.3)
    slate, gold, bronze = mat("mp_slate", 0x2F353C, 0.55, 0.2), mat("mp_gold", 0xE0B244, 0.3, 0.55), mat("mp_bronze", 0x55604E, 0.45, 0.5)
    c, r = (14.5, 7.2), 6.6
    ring = [(-21, 14), (11, 14)], [(-21, -4.6), (-13.4, -4.4)], [(-13.4, -14), (13.4, -0.6)], [(-21, 14), (-21, -4.6)], [(-13.4, -4.4), (-13.4, -14)]
    k.poly(slate, (-21, 28.1, 14), (12, 28.1, 14), (14, 28.1, 0), (-13.4, 28.1, -14), (-13.4, 28.1, -4.6), (-21, 28.1, -4.6))
    for j, (p, q) in enumerate(ring):
        F, half = wall(p, q, (0, 4))
        k.poly(stone, F(-half, 0), F(half, 0), F(half, 28), F(-half, 28))
        n = max(1, round(2 * half / 4.1))
        bay = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * bay
            bowed(k, pane, trim, F, s, 0.4, 5.6, min(1.35, bay * 0.34), 0.24, False)
            for y, h, head in ((8, 3.2, 2), (13, 3.2, 1), (18, 3, 0), (23.2, 2.4, 0)):
                window(k, trim, pane, F, s, y, 0.75, h, head, 0.02, 0.24)
            for y in (7.4, 17.4):
                k.box(trim, (2.6, 0.24, 0.9), (s, y, 0.4), F)
                rail(k, bronze, F, s - 1.2, s + 1.2, y + 0.24, 0.95, 0.75, 0.3)
        if j < 3:
            for i in range(n + 1):
                giant(k, trim, F, min(max(-half + i * bay, -half + 0.7), half - 0.7), 0.5, 7.4, 21.6, 0.46, 8)
        k.cornice(trim, F, -half, half, [(0, 6.2), (0.5, 6.5), (0.5, 7.1), (0, 7.2)], False)
        k.cornice(trim, F, -half, half, [(0, 21.6), (0.6, 22), (1.1, 22.6), (1.1, 23), (0, 23.1)], False)
        k.cornice(trim, F, -half, half, [(0, 26.6), (0.6, 27), (1.2, 27.7), (1.2, 28.3), (0, 28.4)], False)
        rail(k, trim, F, -half, half, 28.3, 1.2, 0.1, 0.9)
    # The corner: a round tower, columns in pairs with groups of statues over them, the black dome with its gilt garlands.
    k.turned(stone, [(r, 0), (r, 31)], 28, (c[0], 0, c[1]), angle=25)
    for y in (6.2, 21.6, 26.6, 30):
        k.turned(trim, [(r, y), (r + 0.6, y + 0.4), (r + 1.1, y + 1.0), (r + 1.1, y + 1.5), (r, y + 1.6)], 28, (c[0], 0, c[1]), angle=25)
    for i in range(9):
        a = -1.9 + 3.8 * i / 8 + 0.1
        F = around(a, r, 0, *c)
        bowed(k, pane, trim, F, 0, 0.4, 5.4, 0.85, 0.2, False)
        for y, h in ((8.4, 3.4), (13.4, 3.2), (18.2, 2.8), (23.6, 2.4)):
            window(k, trim, pane, F, 0, y, 0.6, h, 0, 0.02, 0.22)
        if i < 8:
            G = around(a + 0.2375, r, 0, *c)
            giant(k, trim, G, 0, 0.75, 7.4, 21.8, 0.5, 10)
            person(k, trim if i % 2 else stone, G(0, 23.2, 1.0), 2.9)
    k.turned(slate, [(r + 0.3, 31.4), (r + 0.1, 33.2), (r * 0.9, 35.6), (r * 0.7, 37.8), (r * 0.42, 39.3), (r * 0.26, 39.8)], 28, (c[0], 0, c[1]))
    for i in range(10):
        a = TAU * i / 10
        k.pipe(gold, [(c[0] + math.cos(a) * q, y, c[1] + math.sin(a) * q) for q, y in ((r + 0.35, 31.5), (r + 0.15, 33.3), (r * 0.92, 35.7), (r * 0.72, 37.9), (r * 0.44, 39.4))], 0.16, 5)
        b = TAU * (i + 0.5) / 10
        G = around(b, r + 0.1, 0, *c)
        k.pipe(gold, [G(-1.5, 34.4, -0.4), G(-0.8, 33.5, 0.05), G(0, 33.1, 0.1), G(0.8, 33.5, 0.05), G(1.5, 34.4, -0.4)], [0.12, 0.2, 0.26, 0.2, 0.12], 5)
        H = around(b, r * 0.93, 0, *c)
        k.poly(pane, *disc(H, 0.5, 0.12, 0, 35.6, 12))
        k.pipe(gold, [*disc(H, 0.6, 0.12, 0, 35.6, 12), disc(H, 0.6, 0.12, 0, 35.6, 12)[0]], 0.12, 4, caps=False)
    k.turned(gold, [(r * 0.3, 39.6), (r * 0.34, 40), (r * 0.2, 40.4), (r * 0.16, 41.4), (r * 0.24, 41.8)], 16, (c[0], 0, c[1]))
    statue(k, bronze, (c[0], 41.8, c[1]), 4.6, 0, wings=True)
    return k.node("metropolis-madrid", 4.0, 0.52, 14)


# ------------------------------------------------------------------------ Lisbon: the Santa Justa lift
def santa_justa_lift():
    # -x is its foot's door, on Rua do Ouro's side; its bridge goes off along +x, uphill.
    k = Kit()
    iron, dark, pane = mat("sj_iron", 0x8A8C84, 0.6, 0.35), mat("sj_dark", 0x3A3C3A, 0.7, 0.2), mat("sj_pane", 0x55656A, 0.15, 0.3)
    wood, stone = mat("sj_wood", 0x6E4A30, 0.75), mat("sj_stone", 0xCFC7B4, 0.9)
    w, d = 5.4, 3.4
    k.box(stone, (2 * w + 3.4, 1.0, 2 * d + 1.8), (0, 0, 0))
    for ax, az in SIDES:
        half, out = (d, w) if ax else (w, d)
        F = facing(ax * out, az * out, ax, az)
        n = 1 if ax else 2
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            h = half / n
            for j in range(4):
                y0, y1 = 1 + j * 7.2, 1 + (j + 1) * 7.2
                # Each stage: a tall pointed arch of ironwork, tracery in its head, a band of quatrefoils over it.
                k.arch(iron, F, s - h, s + h, y0, y1 - 1.5, s, h - 0.45, y1 - 3.6 - h * 0.3, y0, 0.3, 8, (0.18, 0.12), None, rise=1.4)
                for q in (-1, 0, 1):
                    k.box(iron, (0.12, y1 - y0 - 2.4, 0.12), (s + q * (h - 0.45) * 0.5, y0, -0.2), F)
                for y in (y0 + 1.9, y0 + 3.6):
                    k.box(iron, (2 * h - 0.8, 0.12, 0.12), (s, y, -0.2), F)
                k.pipe(iron, [*disc(F, 0.5, -0.1, s, y1 - 3.0, 10), disc(F, 0.5, -0.1, s, y1 - 3.0, 10)[0]], 0.09, 4, caps=False)
                k.box(iron, (2 * h, 0.2, 0.4), (s, y1 - 1.5, 0), F)
                k.box(iron, (2 * h, 0.2, 0.4), (s, y1 - 0.2, 0), F)
                k.poly(dark, F(s - h, y1 - 1.4, -0.05), F(s + h, y1 - 1.4, -0.05), F(s + h, y1 - 0.2, -0.05), F(s - h, y1 - 0.2, -0.05))
                m = max(2, round(2 * h / 1.1))
                for q in range(m):
                    k.pipe(iron, [*disc(F, 0.38, 0.05, s - h + (q + 0.5) * 2 * h / m, y1 - 0.8, 8), disc(F, 0.38, 0.05, s - h + (q + 0.5) * 2 * h / m, y1 - 0.8, 8)[0]], 0.08, 3, caps=False)
        for q in (-half, half) + ((0,) if n == 2 else ()):
            k.box(iron, (0.7, 29.4, 0.5), (q, 0.6, 0.05), F)
            for y in range(8):
                k.box(iron, (0.9, 0.2, 0.7), (q, 1 + y * 3.6, 0.05), F)
    # (The two cabins' shafts inside, in wood and glass.)
    for e in (-1, 1):
        k.box(dark, (3.0, 28.6, 4.4), (e * 2.6, 0.8, 0))
        k.box(wood, (3.2, 3.2, 4.6), (e * 2.6, 1.0 if e > 0 else 18.4, 0))
        k.box(pane, (3.3, 1.4, 4.7), (e * 2.6, 2.4 if e > 0 else 19.8, 0))
    # The top: two floors that lean out, a gallery with a rail, the look-out over it on its winding stairs.
    k.box(iron, (2 * w + 2.8, 0.5, 2 * d + 2.6), (0, 29.8, 0))
    k.box(dark, (2 * w - 0.4, 4.4, 2 * d - 0.4), (0, 30.3, 0))
    for y, a, b in ((30.3, w + 1.3, d + 1.2), (35, w + 1.7, d + 1.6)):
        if y > 31:
            k.box(iron, (2 * a + 0.4, 0.5, 2 * b + 0.4), (0, y - 0.5, 0))
        for ax, az in SIDES:
            half, out = (b, a) if ax else (a, b)
            F = facing(ax * out, az * out, ax, az)
            rail(k, iron, F, -half, half, y, 1.15, 0, 0.35)
            if y < 31:
                n = 3 if ax else 6
                for i in range(n):
                    s = -half + (i + 0.5) * 2 * half / n
                    k.arch(iron, F, s - half / n, s + half / n, 31.4, 34.6, s, half / n - 0.16, 33, 31.4, 0.12, 6, (0.1, 0.08), None, rise=1.2)
                    k.box(iron, (0.2, 4.4, 0.2), (s - half / n, 30.3, 0), F)
            for i in range(5):
                k.pipe(iron, [F(mix(-half, half, i / 4), y - 2.6, -1.4), F(mix(-half, half, i / 4), y - 0.5, 0)], 0.1, 4) if y < 31 else None
    for e in (-1, 1):
        k.pipe(iron, [(e * 4.2 + 1.0 * math.cos(t * 0.7), 30.3 + t * 0.36, 1.0 * math.sin(t * 0.7)) for t in range(28)], 0.18, 4)
        k.pipe(iron, [(e * 4.2, 30.3, 0), (e * 4.2, 41, 0)], 0.16, 6)
    k.box(pane, (4.4, 3.0, 3.6), (0, 35, 0))
    k.box(iron, (6.6, 0.4, 5.2), (0, 40, 0))
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(iron, (0.24, 5, 0.24), (a * 3.0, 35, b * 2.3))
    for F, half, _ in sides(-3.3, 3.3, -2.6, 2.6):
        rail(k, iron, F, -half, half, 40.4, 1.2, 0, 0.32)
    k.pipe(iron, [(0, 40.4, 0), (0, 47, 0)], 0.08, 5)
    # The footbridge to the Carmo.
    for e in (-1, 1):
        F = facing(17, e * 1.6, 0, e)
        rail(k, iron, F, -10.6, 10.6, 30.3, 1.2, 0, 0.35)
        for i in range(9):
            k.pipe(iron, [F(-10.6 + i * 2.36, 30.0, 0), F(-10.6 + (i + 1) * 2.36, 28.0, 0)] if i % 2 else [F(-10.6 + i * 2.36, 28.0, 0), F(-10.6 + (i + 1) * 2.36, 30.0, 0)], 0.1, 4)
        k.box(iron, (21.2, 0.26, 0.26), (0, 27.9, 0), F)
    k.box(iron, (21.6, 0.4, 3.4), (17, 29.9, 0))
    for e in (-1, 1):
        k.pipe(iron, [(17, 0, e * 1.5), (17, 28, e * 1.5)], 0.3, 6)
    for i in range(7):
        k.pipe(iron, [(17, 1 + i * 4, -1.5), (17, 5 + i * 4 - 0.4, 1.5)], 0.09, 4)
    return k.node("santa-justa-lift", 3.0, 0.55, 12)


# ------------------------------------------------------------------------ Prague: the Dancing House
def dancing_house():
    # The river is on -x, the corner where the two towers dance on -z.
    k = Kit()
    plaster, trim, pane = mat("dh_plaster", 0xD5CDB9, 0.9), mat("dh_trim", 0xE8E2D2, 0.85), mat("dh_pane", 0x3E4D56, 0.12, 0.35)
    glass, steel, mesh = mat("dh_glass", 0x8FB0B4, 0.08, 0.4), mat("dh_steel", 0xB9C0C2, 0.3, 0.6), mat("dh_mesh", 0xA79A6C, 0.4, 0.6)
    # The block along the river: a wall that ripples, its windows out of step.
    front = [(-11, 18), (-10.8, 14), (-10.4, 10), (-10.6, 6), (-9.8, 2), (-8.8, -2)]
    k.box(plaster, (17, 24, 27), (-1.6, 3.6, 4.6))
    wave = lambda z, y: -10.9 + 0.5 * math.sin(z * 0.42 + y * 0.5) + (max(0, 6 - z) * 0.14)  # noqa: E731
    k.grid(plaster, [[(wave(z, y), y, z) for z in [18 - i * 1.0 for i in range(24)]] for y in [3.6 + j * 1.2 for j in range(21)]], angle=60)
    rnd = random.Random(3)
    for j in range(7):
        for i in range(9):
            z = 16.4 - i * 2.75
            y = 5.2 + j * 3.2 + 0.75 * math.sin(i * 1.05 + j * 0.4)
            x = wave(z, y + 0.9) - 0.12
            k.box(trim, (0.5, 2.3, 1.9), (x, y - 0.2, z))
            k.box(pane, (0.56, 1.8, 1.4), (x, y + 0.05, z))
    for y in range(12):
        k.pipe(plaster, [(wave(z, 5 + y * 1.9) - 0.1, 5 + y * 1.9 + 0.5 * math.sin(z * 0.5), z) for z in [18 - i * 1.5 for i in range(16)]], 0.12, 4)
    F = facing(7, 4.6, 1, 0)
    for i in range(6):
        for y in range(6):
            light(k, pane, F, -11 + i * 4.4, 5 + y * 3.4, 6.9 + y * 3.4, 0.9, 0.1, pane, trim, 0.18)
    G = facing(-1.6, 18.2, 0, 1)
    k.poly(plaster, G(-8.6, 0), G(8.6, 0), G(8.6, 27.6), G(-8.6, 27.6))
    # Its feet: fat columns under it, glass behind them.
    k.box(pane, (15, 3.8, 24), (-0.6, 0, 5))
    for i in range(6):
        k.turned(plaster, [(0.62, 0), (0.5, 3.8)], 10, (-10.2, 0, 16.4 - i * 3.7))
    # Fred: the round tower of plaster, wider at the top, a mesh of wire for hair.
    c = (4.2, -12.4)
    prof = [(3.9, 3.2), (4.1, 8), (4.3, 16), (4.7, 24), (5.0, 28.6)]
    k.turned(plaster, prof, 24, (c[0], 0, c[1]), angle=40)
    for j in range(7):
        for i in range(9):
            a = -2.75 + i * 0.36 + 0.12 * math.sin(j * 1.4)
            y = 4.8 + j * 3.3 + 0.7 * math.sin(i * 1.2 + j * 0.5)
            r = at_height(prof, y)
            H = around(a, r, 0, *c)
            k.box(trim, (1.5, 2.2, 0.34), (0, y - 0.2, 0.05), H)
            k.box(pane, (1.1, 1.75, 0.42), (0, y + 0.02, 0.05), H)
    for i in range(5):
        a = TAU * i / 5 + 0.3
        k.turned(plaster, [(0.5, 0), (0.42, 3.4)], 9, (c[0] + math.cos(a) * 3.2, 0, c[1] + math.sin(a) * 3.2))
    top_y, rnd = 28.6, random.Random(8)
    k.turned(plaster, [(5.0, 28.6), (4.4, 28.9), (0.1, 28.9)], 24, (c[0], 0, c[1]))
    for i in range(26):
        a, b, y = rnd.uniform(0, TAU), rnd.uniform(-0.55, 0.55), 31.6
        u, v = (math.cos(a), math.sin(a) * math.cos(b), math.sin(b) * 0.9), (-math.sin(a), math.cos(a) * math.cos(b), math.sin(b) * 0.9)
        u, v = (math.cos(a), math.sin(b), math.sin(a)), (-math.sin(a), rnd.uniform(0.5, 1.1), math.cos(a))
        k.pipe(mesh, [(c[0] + 3.5 * (u[0] * math.cos(t) + v[0] * math.sin(t)), y + 2.5 * (u[1] * math.cos(t) + v[1] * math.sin(t)), c[1] + 3.5 * (u[2] * math.cos(t) + v[2] * math.sin(t))) for t in [TAU * q / 14 for q in range(15)]], 0.07, 3, caps=False)
    # Ginger: the glass tower, her waist drawn in, her skirt flung out over the pavement on leaning legs.
    d = (-5.8, -8.6)
    prof = [(5.2, 4.0), (4.0, 7), (3.0, 12), (2.8, 15), (3.3, 20), (4.0, 25), (4.3, 27)]
    lean = lambda y: 0.8 * math.sin((y - 4) / 23 * math.pi)  # noqa: E731
    rows = [[(d[0] + lean(y) + math.cos(TAU * i / 24) * at_height(prof, y), y, d[1] + math.sin(TAU * i / 24) * at_height(prof, y)) for i in range(24)] for y in [4 + 23 * j / 14 for j in range(15)]]
    k.grid(glass, rows, True, 60)
    k.grid(pane, [[(p[0] * 0.9 + d[0] * 0.1, p[1], p[2] * 0.9 + d[1] * 0.1) for p in row] for row in rows], True, 60)
    for i in range(24):
        k.pipe(steel, [(row[i][0], row[i][1], row[i][2]) for row in rows], 0.07, 3, caps=False)
    for row in rows[::2]:
        k.pipe(steel, row + [row[0]], 0.08, 3, caps=False)
    k.poly(steel, *rows[-1])
    k.poly(plaster, *rows[0])
    for i in range(8):
        a = TAU * i / 8 + 0.2
        k.pipe(plaster, [(d[0] + math.cos(a) * 4.9, 0, d[1] + math.sin(a) * 4.9), (d[0] + math.cos(a) * 3.6, 4.6, d[1] + math.sin(a) * 3.6)], [0.42, 0.3], 8)
    return k.node("dancing-house", 4.0, 0.52, 14)


# ------------------------------------------------------------------------ Prague: St Vitus's cathedral
def st_vitus():
    # -x is its west front, +z the great south tower.
    k = Kit()
    stone, trim, dark = mat("sv_stone", 0x8C8270, 0.95), mat("sv_trim", 0xA39985, 0.92), mat("sv_dark", 0x2B2A2A, 0.6, 0.1)
    slate, copper, gold = mat("sv_slate", 0x4A5054, 0.75), mat("sv_copper", 0x5E8F7E, 0.6, 0.2), mat("sv_gold", 0xDDB046, 0.32, 0.5)
    z0 = -3.5
    # The high body and its steep roof; the aisles and chapels round it.
    block(k, stone, -52, 44, z0 - 6.4, z0 + 6.4, 34)
    slated(k, slate, -52, 46, z0 - 7, z0 + 7, 34.4, 52, 0, "x")
    k.poly(stone, (-52, 34, z0 - 7), (-52, 34, z0 + 7), (-52, 52, z0))
    k.turned(stone, [(6.4, 0), (6.4, 34)], 10, (44, 0, z0), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.turned(slate, [(7, 34.4), (0.1, 52)], 10, (46, 0, z0), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    block(k, stone, -50, 40, z0 - 19, z0 + 20, 15)
    for e in (-1, 1):
        k.poly(slate, (-50, 15.1, z0 + e * 20), (40, 15.1, z0 + e * 20), (40, 21, z0 + e * 6.4), (-50, 21, z0 + e * 6.4))
    k.turned(stone, [(18.6, 0), (18.6, 15)], 12, (40, 0, z0 + 0.4), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.turned(slate, [(18.8, 15.1), (6.4, 21)], 12, (40, 0, z0 + 0.4), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    n = 13
    for e in (-1, 1):
        for i in range(n + 1):
            x = -48 + i * 7.0
            if e > 0 and -26 < x < -10:
                continue
            F, G = facing(x, z0 + e * (20 if e > 0 else 19), 0, e), facing(x, z0 + e * 6.4, 0, e)
            out = 14.6 if e > 0 else 13.4
            if x < 41:
                lancet(k, stone, trim, dark, off(F, 0.66), 3.5, 0, 14.4, 1.9, 5.2, 0.6, 2, 0.3)
                lancet(k, stone, trim, dark, off(G, 0.56), 3.5, 21, 34, 2.0, 5.6, 0.5, 2, 0.3)
                gable(k, trim, off(G, 0.5), 3.5, 32.6, 2.6, 4.2, 0.3, 0.3)
                rail(k, trim, F, 0, 7, 15, 1.1, 0.1, 0.9)
            # Buttress, its pinnacle, two flying arches one over the other.
            k.box(stone, (1.4, 24, 2.8), (0, 0, -0.4), F)
            k.box(trim, (1.5, 0.5, 3.0), (0, 15.4, -0.4), F)
            spike(k, trim, F, 0, 24, -0.4, 1.5, 10)
            for q in (-0.7, 0.7):
                spike(k, trim, F, q, 20.6, 0.7, 0.5, 4)
            for y in (0, 6.0):
                k.pipe(stone, [F(0, 20.4 + y * 0.8, -1.4), F(0, 24.4 + y, -5.2), F(0, 27.2 + y, -out + 0.4)], 0.5, 4)
            k.box(stone, (1.2, 13.6, 0.9), (0, 20.6, 0.2), G)
            spike(k, trim, G, 0, 34, 0.2, 1.1, 6)
    for i in range(7):
        a = -math.pi / 2 + math.pi * (i + 0.5) / 7
        F, G = around(a, 18.6 * math.cos(math.pi / 14), 0, 40, z0 + 0.4), around(a, 6.4 * math.cos(math.pi / 14), 0, 44, z0)
        lancet(k, stone, trim, dark, off(F, 0.66), 0, 0, 14.4, 1.9, 6.4, 0.6, 2, 0.3)
        lancet(k, stone, trim, dark, off(G, 0.56), 0, 21, 34, 1.0, 2.9, 0.5, 1, 0.2)
        k.box(stone, (1.4, 24, 2.6), (0, 0, 0.4), around(a + math.pi / 14, 18.6, 0, 40, z0 + 0.4))
        H = around(a + math.pi / 14, 18.6, 0, 40, z0 + 0.4)
        spike(k, trim, H, 0, 24, 0.4, 1.5, 9.4)
        for y in (0, 5.6):
            k.pipe(stone, [H(0, 21 + y * 0.8, -0.6), H(0, 24.6 + y, -5), H(0, 27 + y, -10.6)], 0.45, 4)
    # The west front: twin towers with stone spires, three doors under gables, the great rose.
    for e, z in ((-1, z0 - 10.5), (1, z0 + 11)):
        x = -57.0
        for y0, y1, w in ((0, 24, 5.4), (24, 46, 4.9), (46, 60, 4.2)):
            k.box(stone, (2 * w, y1 - y0, 2 * w), (x, y0, z))
            for ax, az in SIDES:
                F = facing(x + ax * w, z + az * w, ax, az)
                for s in (-w + 0.8, w - 0.8):
                    k.box(stone, (1.5, y1 - y0, 1.4), (s, y0, 0.3), F)
                    spike(k, trim, F, s, y1 - 1, 0.4, 1.2, 7.5)
                if y0:
                    for s in (-w * 0.36, w * 0.36):
                        k.poly(dark, F(s - w * 0.22, y0 + 3, 0.08), F(s + w * 0.22, y0 + 3, 0.08), F(s + w * 0.22, y1 - 6, 0.08), F(s, y1 - 3.4, 0.08), F(s - w * 0.22, y1 - 6, 0.08))
                        for q in (-1, 0, 1):
                            k.box(trim, (0.16, y1 - y0 - 8, 0.2), (s + q * w * 0.11, y0 + 3, 0.12), F)
                    k.pipe(trim, [F(-w * 0.7, y1 - 4, 0.4), F(0, y1 + 2, 0.4), F(w * 0.7, y1 - 4, 0.4)], 0.24, 4)
                k.cornice(trim, F, -w, w, [(0, y1 - 1), (0.4, y1 - 0.7), (0.4, y1 - 0.1), (0, y1)])
                rail(k, trim, F, -w, w, y1, 1.0, 0.1, 0.8)
        spire(k, stone, trim, x, z, 3.6, 60, 84, 8, True, 9)
        k.ball(gold, 0.45, (x, 84.3, z), segs=8, rings=6)
        k.box(gold, (0.12, 2.2, 0.12), (x, 84.4, z))
        k.box(gold, (0.12, 0.12, 1.1), (x, 85.8, z))
    F = facing(-62.3, z0 + 0.2, -1, 0)
    k.box(stone, (9.6, 38, 10.6), (-57.4, 0, z0 + 0.2))
    rose(k, F, trim, mat("sv_rose", 0x4F5E86, 0.3, 0.2), 4.7, 24, 0.1, 16, 32)
    for s, h, t in ((0, 2.4, 10.4), (-10.7, 1.9, 8.6), (10.8, 1.9, 8.6)):
        for q in range(3):
            w = h - q * 0.4
            k.pipe(trim, [F(s - w - 0.6, 0.2, 0.5 - q * 0.2)] + [F(s - (w + 0.6) * math.cos(math.pi * j / 8), t - 4 + (w + 0.6) * 1.5 * math.sin(math.pi * j / 8), 0.5 - q * 0.2) for j in range(9)] + [F(s + w + 0.6, 0.2, 0.5 - q * 0.2)], 0.3, 5)
        k.poly(dark, F(s - h * 0.8, 0.2, 0.2), F(s + h * 0.8, 0.2, 0.2), F(s + h * 0.8, t - 4, 0.2), F(s, t - 1.6, 0.2), F(s - h * 0.8, t - 4, 0.2))
        gable(k, trim, F, s, t - 3, h + 1.8, h + 4.2, 0.5, 0.4)
        k.ball(gold, 0.4, F(s, t + h + 1.6, 0.4), segs=6, rings=4)
    rail(k, trim, F, -5, 5, 17.4, 1.2, 0.3, 0.7)
    k.poly(stone, F(-5.4, 38, -0.4), F(5.4, 38, -0.4), F(0, 50, -0.4))
    for e in (-1, 1):
        k.pipe(trim, [F(e * 5.4, 38, 0), F(0, 50.4, 0)], 0.4, 4)
        for q in range(5):
            spike(k, trim, F, e * (4.6 - q * 0.95), 39.4 + q * 2.1, 0, 0.5, 2.6)
    # The great south tower: Gothic to its gallery, then the green Baroque helmet, drawn in and out three times.
    x, z = -18.0, z0 + 17.0
    for y0, y1, w in ((0, 30, 6.8), (30, 55.4, 6.3)):
        k.box(stone, (2 * w, y1 - y0, 2 * w), (x, y0, z))
        for ax, az in SIDES:
            F = facing(x + ax * w, z + az * w, ax, az)
            for s in (-w + 1, w - 1):
                k.box(stone, (2.0, y1 - y0, 1.8), (s, y0, 0.5), F)
                spike(k, trim, F, s, y1 - 1, 0.6, 1.4, 6)
            for y in ((4, 14), (17, 27)) if not y0 else ((33, 50),):
                k.poly(dark, F(-2.4, y[0], 0.08), F(2.4, y[0], 0.08), F(2.4, y[1] - 3, 0.08), F(0, y[1], 0.08), F(-2.4, y[1] - 3, 0.08))
                k.pipe(trim, [F(-2.7, y[0], 0.2), F(-2.7, y[1] - 3, 0.2), F(0, y[1] + 0.5, 0.2), F(2.7, y[1] - 3, 0.2), F(2.7, y[0], 0.2)], 0.3, 4)
                for q in (-1, 0, 1):
                    k.box(trim, (0.2, y[1] - y[0] - 2, 0.24), (q * 1.2, y[0], 0.14), F)
            for y in (15.4, 29.4, 54.6):
                if y0 <= y < y1:
                    k.cornice(trim, F, -w - 0.3, w + 0.3, [(0, y), (0.6, y + 0.3), (0.6, y + 0.9), (0, y + 1)])
            if y0:
                k.grid(gold, [disc(F, q, d, 0, 45.4 + 7, 20) for q, d in ((1.9, 0.3), (1.9, 0.5), (1.6, 0.5), (1.6, 0.36))], True, 30)
                k.poly(mat("sv_blue", 0x2E3F66, 0.5), *disc(F, 1.6, 0.4, 0, 52.4, 20))
                k.pipe(gold, [F(0, 52.4, 0.5), F(0.6, 53.3, 0.5)], 0.08, 4)
                rail(k, trim, F, -w - 0.4, w + 0.4, 55.4, 1.4, 0.5, 0.8)
    k.turned(stone, [(5.8, 55.4), (5.8, 62), (6.3, 62.5), (6.3, 63.2)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        bowed(k, dark, trim, around(TAU * i / 8, 5.8 * math.cos(math.pi / 8), 0, x, z), 0, 56.6, 61.4, 1.0, 0.24, False)
    k.turned(copper, [(6.3, 63.2), (6.5, 65.4), (5.4, 69), (3.4, 71.4), (2.6, 72.6), (2.6, 77), (3.2, 77.4), (3.4, 78.6), (2.6, 81), (1.5, 82.6), (1.2, 83.4), (1.2, 86.4), (1.6, 86.8), (1.3, 88.4), (0.4, 90), (0.12, 95)], 8, (x, 0, z), turn=math.pi / 8, angle=26)
    for i in range(8):
        bowed(k, dark, None, around(TAU * i / 8, 2.6 * math.cos(math.pi / 8) + 0.02, 0, x, z), 0, 73.2, 76.6, 0.6)
    for a in (-1, 1):
        for b in (-1, 1):
            q, w = x + a * 6.0, z + b * 6.0
            k.turned(copper, [(1.3, 55.6), (1.3, 60), (1.6, 60.4), (1.5, 61.6), (0.6, 63), (0.5, 64), (0.05, 67)], 8, (q, 0, w), angle=30)
            k.ball(gold, 0.3, (q, 67, w), segs=6, rings=5)
    k.ball(gold, 0.7, (x, 95.2, z), segs=10, rings=7)
    k.pipe(gold, [(x, 95, z), (x, 99, z)], 0.1, 4)
    k.box(gold, (1.6, 0.9, 0.1), (x + 0.8, 97.4, z))
    # (A small green spire where the roofs meet.)
    k.turned(copper, [(1.4, 50), (1.4, 55), (1.8, 55.4), (0.9, 58), (0.05, 66)], 8, (4, 0, z0), angle=26)
    return k.node("st-vitus", 6.0, 0.48, 14, broad=True)


# ------------------------------------------------------------------------ Amsterdam: Centraal Station
def amsterdam_centraal():
    # -x is its long front, toward the town; the trains' glass sheds behind it, toward the water.
    k = Kit()
    brick, stone, pane = mat("ac_brick", 0x8C4A3A, 0.93), mat("ac_stone", 0xDCD0B4, 0.86), mat("ac_pane", 0x37444C, 0.22, 0.3)
    slate, gold, blue = mat("ac_slate", 0x4A5056, 0.75), mat("ac_gold", 0xDDB046, 0.32, 0.5), mat("ac_blue", 0x32507E, 0.5)
    glass, iron, dark = mat("ac_glass", 0x9FB6BC, 0.12, 0.35), mat("ac_iron", 0x55605E, 0.6, 0.35), mat("ac_dark", 0x2C2A28, 0.9)
    C = -37.0

    def side(F, half, n, y1, floors=3, plain=False):
        bay = 2 * half / n
        k.poly(brick, F(-half, 0), F(half, 0), F(half, y1), F(-half, y1))
        if plain:
            # (Behind, under the sheds: a brick wall with its openings.)
            for i in range(n):
                bowed(k, pane, None, F, -half + (i + 0.5) * bay, 1.2, 5.6, bay * 0.3)
                bowed(k, pane, None, F, -half + (i + 0.5) * bay, 8, y1 - 1.6, bay * 0.26)
            ledge(k, stone, F, -half, half, 6.8, 0.6, 0, 0.3)
            return
        rows = [(1.0, 3.3), (4.3, 8.0), (9.5, 13.1)] if floors > 2 else [(1.0, 4.6), (6.2, 9.2)]
        if y1 > 18:
            rows.append((15.2, 18.6))
        # (Two tall windows to a bay in every row, stone round each, and bands of it right along the brick.)
        for i in range(n):
            s = -half + (i + 0.5) * bay
            for y0, y2 in rows:
                for e in (-1, 1):
                    q, w = s + e * bay * 0.19, bay * 0.12
                    k.box(stone, (2 * w + 0.5, y2 - y0 + 0.7, 0.14), (q, y0 - 0.3, 0.06), F)
                    k.poly(pane, *[F(q + u * w, y, 0.2) for u, y in ((-1, y0), (1, y0), (1, y2), (-1, y2))])
                    k.box(stone, (2 * w, 0.14, 0.1), (q, mix(y0, y2, 0.62), 0.22), F)
            if floors > 2:
                k.box(blue if i % 3 else gold, (bay * 0.2, 0.7, 0.1), (s, 8.45, 0.08), F)
        for i in range(n + 1):
            k.box(brick, (0.9, y1, 0.5), (-half + i * bay, 0, 0.2), F)
            for y in (1.0, 5.4, 9.6, 12.6):
                if y < y1 - 1.5:
                    k.box(stone, (0.98, 0.36, 0.56), (-half + i * bay, y, 0.2), F)
        for y in (3.8 if floors > 2 else 5.2, y1 - 1.0):
            k.cornice(stone, F, -half, half, [(0, y - 0.3), (0.5, y), (0.5, y + 0.4), (0, y + 0.5)], False)
        for y in (2.2, 5.6, 7.0, 9.2, 10.8, 12.0):
            if y < y1 - 1.5:
                ledge(k, stone, F, -half, half, y, 0.2, 0, 0.05)

    def stepped(F, s, y, w, tall):
        """A Dutch gable standing over the eaves: brick, stone along its slopes, a window, a spike."""
        k.poly(brick, F(s - w, y - 1.0, 0.3), F(s + w, y - 1.0, 0.3), F(s + w, y + 1.4, 0.3), F(s + w * 0.3, y + tall, 0.3), F(s - w * 0.3, y + tall, 0.3), F(s - w, y + 1.4, 0.3))
        for e in (-1, 1):
            k.pipe(stone, [F(s + e * w, y - 1.0, 0.2), F(s + e * w, y + 1.4, 0.2), F(s + e * w * 0.3, y + tall, 0.2), F(s, y + tall, 0.2)], 0.3, 4)
            k.box(stone, (0.8, 1.5, 0.8), (s + e * w, y + 1.0, 0.1), F)
            k.box(stone, (0.5, 1.3, 0.5), (s + e * w * 0.3, y + tall, 0.1), F)
        for q in (-0.75, 0.75):
            light(k, pane, off(F, 0.3), s + q, y + 0.3, y + 2.5, 0.5, 0.12, pane, stone, 0.2)
        k.box(stone, (0.9, 1.2, 0.8), (s, y + tall, 0.1), F)
        k.pipe(stone, [F(s, y + tall + 1.0, 0.1), F(s, y + tall + 3.2, 0.1)], [0.4, 0.06], 5)
        k.add(slate, [F(s - w, y + 1.4, 0.1), F(s + w, y + 1.4, 0.1), F(s, y + tall, 0.1), F(s - w, y + 1.4, -5), F(s + w, y + 1.4, -5), F(s, y + tall, -7)], [(0, 2, 5, 3), (1, 4, 5, 2)], 20)

    def dormers(F, half, n, y, back):
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            k.box(brick, (2.6, 2.6, 2.2), (s, y, -1.6), F)
            bowed(k, pane, stone, off(F, -0.45), s, y + 0.4, y + 2.4, 0.6, 0.2, False)
            k.add(slate, [F(s - 1.6, y + 2.6, -0.3), F(s + 1.6, y + 2.6, -0.3), F(s, y + 4.4, -0.3), F(s - 1.6, y + 2.6, -4), F(s + 1.6, y + 2.6, -4), F(s, y + 4.4, -4)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)

    # The long wings, a pavilion at each end, then the middle.
    for z0, z1, n in ((C + 17, 60, 15), (-125, C - 17, 13), (64, 176, 20), (-188, -128, 10)):
        cz, half = (z0 + z1) / 2, (z1 - z0) / 2
        low = z0 > 60 or z1 < -127
        h = 11.0 if low else 15.4
        x0 = -73 if low else -78
        side(facing(x0, cz, -1, 0), half, n, h, 2 if low else 3)
        block(k, brick, x0 + 0.1, -61, z0, z1, h)
        slated(k, slate, x0 - 0.4, -60.6, z0, z1, h, h + 6.6, 0, "z")
        D = facing(x0, cz, -1, 0)
        dormers(D, half, n // 2, h, 0)
        for i in range(0 if low else 3):
            stepped(D, -half + (i + 0.5) * 2 * half / 3 + (2 if cz < C else -2), h, 3.2, 5.6)
        side(facing(-61, cz, 1, 0), half, n, h, 2, True)
    for z in (55, -120, 170, -184):
        w = 6.4
        h = 21 if abs(z - C) < 100 else 15.5
        k.box(brick, (22, h, 2 * w), (-71.5, 0, z))
        for F, half in ((facing(-82.6, z, -1, 0), w), (facing(-71.5, z + w, 0, 1), 11), (facing(-71.5, z - w, 0, -1), 11)):
            side(F, half, 2 if half < 8 else 3, h, 4 if h > 20 else 3)
        F = facing(-82.6, z, -1, 0)
        k.poly(brick, F(-w, h), F(w, h), F(w * 0.62, h + 2.6), F(w * 0.55, h + 4.8), F(0, h + 8), F(-w * 0.55, h + 4.8), F(-w * 0.62, h + 2.6))
        for e in (-1, 1):
            k.pipe(stone, [F(e * w, h, 0.1), F(e * w * 0.62, h + 2.6, 0.1), F(e * w * 0.55, h + 4.8, 0.1), F(0, h + 8, 0.1)], 0.26, 4)
        bowed(k, pane, stone, F, 0, h + 0.6, h + 4, 1.1, 0.26)
        slated(k, slate, -82.4, -60.5, z - w, z + w, h, h + 7.6, 0, "x")
    # The middle, measured from a photo: five bays between two square towers, the middle three taller, with great
    # arched windows, a frieze of towns' arms, the country's own in a gable, a steep roof with iron along its top.
    F = facing(-86, C, -1, 0)
    cream, red, white = mat("ac_cream", 0xD9CBA0, 0.88), mat("ac_red", 0xA8322A, 0.7), mat("ac_white", 0xE6E2D6, 0.8)
    H, S, W = 21.6, 18.9, 15.4
    block(k, brick, -85.6, -61, C - W, C + W, S)
    block(k, brick, -85.6, -61, C - 9.6, C + 9.6, H)
    for e in (-1, 1):
        k.poly(brick, *[F(s, y) for s, y in ((e * 9.6, 0), (e * W, 0), (e * W, S), (e * 9.6, S))][::e])
    k.poly(brick, F(-9.6, 0, 0.35), F(9.6, 0, 0.35), F(9.6, H, 0.35), F(-9.6, H, 0.35))
    for e in (-1, 1):
        k.poly(brick, F(e * 9.6, 0, 0.35), F(e * 9.6, H, 0.35), F(e * 9.6, H, -0.4), F(e * 9.6, 0, -0.4))
        for q in (9.6, 3.2):
            k.box(brick, (1.0, H, 0.3), (e * q, 0, 0.42), F)
            for y in range(16):
                if y % 2:
                    k.box(stone, (1.1, 0.5, 0.36), (e * q, 3.6 + y * 0.98, 0.43), F)
            k.poly(cream, *disc(F, 0.62, 0.62, e * q, 9.4, 10))
        k.box(white, (0.7, 3.4, 0.7), (e * 9.6, H, 0.3), F)
        k.pipe(white, [F(e * 9.6, H + 3.4, 0.3), F(e * 9.6, H + 5.4, 0.3)], [0.34, 0.05], 5)
    for i, s in enumerate((-12.75, -6.4, 0, 6.4, 12.75)):
        G, mid = off(F, 0.0 if abs(s) > 9 else 0.35), abs(s) < 9
        k.box(stone, (3.5, 5.6, 0.16), (s, 3.7, 0.06), G)
        k.poly(dark, *[G(s + a * 1.35, y, 0.21) for a, y in ((-1, 4.0), (1, 4.0), (1, 8.5), (-1, 8.5))])
        k.poly(cream, *[G(s + 1.75 * math.cos(math.pi * j / 6), 9.1 + 0.55 * math.sin(math.pi * j / 6), 0.16) for j in range(7)])
        for q in (-0.45, 0.45):
            k.box(stone, (0.12, 4.5, 0.1), (s + q, 4.0, 0.23), G)
        k.box(stone, (2.7, 0.14, 0.1), (s, 6.9, 0.23), G)
        # (Upstairs: three lights in each, under a carved round head in the middle three.)
        top_ = 16.4 if mid else 14.6
        k.box(stone, (3.5, top_ - 10.3, 0.16), (s, 10.5, 0.06), G)
        for q in (-0.92, 0, 0.92):
            k.poly(pane, *[G(s + q + a * 0.38, y, 0.21) for a, y in ((-1, 10.8), (1, 10.8), (1, top_ - 0.4), (0.5, top_ - 0.05), (-0.5, top_ - 0.05), (-1, top_ - 0.4))])
            k.box(stone, (0.8, 0.12, 0.1), (s + q, 13.0, 0.23), G)
        if mid:
            k.poly(cream, G(s - 1.75, 16.4, 0.16), G(s + 1.75, 16.4, 0.16), *[G(s + 1.75 * math.cos(math.pi * j / 10), 17.0 + 1.75 * math.sin(math.pi * j / 10), 0.16) for j in range(11)])
            k.pipe(stone, [G(s + 1.85 * math.cos(math.pi * j / 10), 17.0 + 1.85 * math.sin(math.pi * j / 10), 0.2) for j in range(11)], 0.2, 4)
            for a, b, r in ((0, 17.4, 0.55), (-0.9, 17.0, 0.36), (0.9, 17.0, 0.36), (-0.5, 18.2, 0.26), (0.5, 18.2, 0.26)):
                k.ball(stone, r, G(s + a, b, 0.1), segs=6, rings=4)
        else:
            k.poly(cream, *[G(s + 1.75 * math.cos(math.pi * j / 6), 14.8 + 0.5 * math.sin(math.pi * j / 6), 0.16) for j in range(7)])
    for half, d in ((W, 0.0), (9.6, 0.35)):
        for y in (3.4, 5.9, 7.6, 10.1, 12.3, 14.1, 16.2):
            ledge(k, stone, F, -half, half, y, 0.55 if y == 10.1 else 0.22, d, d + (0.3 if y == 10.1 else 0.05))
    # The friezes of painted arms, the cornices over them.
    for s0, s1, y, d in ((-9.6, 9.6, 19.5, 0.35), (-W, -9.6, 16.9, 0.0), (9.6, W, 16.9, 0.0)):
        G = off(F, d)
        n = round((s1 - s0) / 1.2)
        k.box(cream, (s1 - s0, 1.9, 0.2), ((s0 + s1) / 2, y, 0.05), G)
        for i in range(n):
            q = mix(s0, s1, (i + 0.5) / n)
            k.poly((red, blue, gold, white)[i * 7 % 4], *[G(q + a, y + b, 0.18) for a, b in ((-0.36, 1.5), (-0.36, 0.75), (0, 0.3), (0.36, 0.75), (0.36, 1.5))])
            k.box(stone, (0.16, 1.9, 0.12), (mix(s0, s1, i / n), y, 0.18), G)
        k.cornice(stone, G, s0, s1, [(0, y + 1.8), (0.6, y + 2.1), (0.6, y + 2.5), (0, y + 2.6)])
    rail(k, iron, off(F, 0.35), -9.6, 9.6, H + 0.3, 1.1, 0.0, 0.4)
    slated(k, slate, -85.6, -61, C - W, C + W, S + 0.4, S + 2.9, 0, "z")
    for (z0, z1, y0), (z2, z3, y1) in (((C - 8.4, C + 8.4, H + 0.2), (C - 4.3, C + 4.3, 29.2)),):
        P, Q = [(-85.0, y0, z0), (-85.0, y0, z1), (-62, y0, z1), (-62, y0, z0)], [(-81.0, y1, z2), (-81.0, y1, z3), (-66, y1, z3), (-66, y1, z2)]
        k.add(slate, P + Q, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 20)
        rail(k, iron, facing(-81.0, C, -1, 0), z2 - C, z3 - C, y1, 1.0, 0, 0.35)
        for e in (-1, 1):
            k.pipe(white, [P[0 if e < 0 else 1], Q[0 if e < 0 else 1]], 0.16, 4)
            k.pipe(white, [Q[0 if e < 0 else 1], (-81.0, y1 + 2.6, C + e * 4.3)], [0.12, 0.05], 4)
    for s, y, d in ((-4.0, 26.2, -2.9), (4.0, 26.2, -2.9), (-5.7, 23.6, -1.4), (5.7, 23.6, -1.4)):
        k.box(red, (0.9, 1.0, 1.2), (s, y, d), F)
        k.box(slate, (1.3, 1.1, 1.6), (s, y + 1.0, d), F, 0.7)
    # (The gable with the arms, a little stone turret on it.)
    G = off(F, 0.5)
    k.poly(brick, G(-3.5, H - 0.1), G(3.5, H - 0.1), G(3.5, 25.4), G(1.1, 28.4), G(1.1, 30.4), G(-1.1, 30.4), G(-1.1, 28.4), G(-3.5, 25.4))
    k.box(brick, (7.0, 3.9, 2.4), (0, H - 0.1, -0.9), F)
    k.add(slate, [F(-3.5, 25.4, 0.3), F(3.5, 25.4, 0.3), F(0, 29.0, 0.3), F(-3.5, 25.4, -6), F(3.5, 25.4, -6), F(0, 29.0, -7)], [(0, 2, 5, 3), (1, 4, 5, 2)], 20)
    k.box(brick, (2.2, 2.6, 2.0), (0, 27.8, -0.52), F)
    for e in (-1, 1):
        k.pipe(stone, [G(e * 3.5, H, 0), G(e * 3.5, 25.4, 0), G(e * 1.1, 28.4, 0), G(e * 1.1, 30.4, 0)], 0.24, 4)
        for y in (22.0, 23.0, 24.0):
            k.box(stone, (0.7, 0.45, 0.3), (e * 3.2, y, 0.02), G)
    k.box(cream, (4.7, 3.0, 0.2), (0, 21.9, 0.05), G)
    k.poly(cream, *[G(2.35 * math.cos(math.pi * j / 8), 24.8 + 1.5 * math.sin(math.pi * j / 8), 0.15) for j in range(9)])
    k.poly(gold, *[G(a, b, 0.24) for a, b in ((-0.8, 24.4), (-0.8, 23.2), (0, 22.2), (0.8, 23.2), (0.8, 24.4))])
    k.box(gold, (1.5, 0.7, 0.14), (0, 24.9, 0.22), G)
    for e in (-1, 1):
        k.pipe(gold, [G(e * 1.2, 22.3, 0.2), G(e * 1.7, 23.2, 0.22), G(e * 1.2, 23.9, 0.22), G(e * 1.5, 24.5, 0.2)], [0.3, 0.36, 0.26, 0.2], 5)
    k.turned(white, [(1.35, 30.4), (1.0, 31.2), (0.55, 31.4), (0.5, 33.0), (0.7, 33.2), (0.05, 34.6)], 8, F(0, 0, -0.4), angle=30)
    k.pipe(iron, [F(0, 34.4, -0.4), F(0, 36.6, -0.4)], 0.07, 4)
    # The new hall's glass front along the foot of it, under a thin grey roof.
    k.box(iron, (2 * W, 0.7, 3.2), (0, 3.3, 1.6), F)
    k.box(pane, (2 * W - 1, 3.3, 0.2), (0, 0, 2.6), F)
    for i in range(16):
        k.box(iron, (0.12, 3.3, 0.3), (-W + 0.5 + i * (2 * W - 1) / 15, 0, 2.7), F)
    for e in (-1, 1):
        x, z = -86.4, C + e * 19.0
        w = 3.75
        k.box(brick, (2 * w, 25.4, 2 * w), (x, 0, z))
        for ax, az in SIDES:
            G = facing(x + ax * w, z + az * w, ax, az)
            for q in (-w + 0.5, w - 0.5):
                for y in range(21):
                    if y % 2:
                        k.box(stone, (1.0, 0.62, 0.24), (q, 1 + y * 1.05, 0.04), G)
            # A carved panel at its foot: medallions, leaves, animals, in cream stone.
            k.box(cream, (5.2, 7.0, 0.16), (0, 3.2, 0.04), G)
            for a in (-1.65, 0, 1.65):
                for y in (4.3, 9.1):
                    k.grid(stone, [[G(a + r * math.cos(TAU * j / 9), y + r * math.sin(TAU * j / 9), d) for j in range(10)] for r, d in ((0.72, 0.12), (0.62, 0.26), (0.5, 0.14))], angle=40)
                    k.ball(stone, 0.3, G(a, y, 0.1), segs=5, rings=4)
                k.pipe(stone, [G(a - 0.6, 5.6, 0.16), G(a + 0.4, 6.3, 0.2), G(a - 0.3, 7.1, 0.2), G(a + 0.6, 7.9, 0.16)], 0.16, 3)
            # Three blind arches, a window in the middle one.
            for a in (-1.7, 0, 1.7):
                k.poly(cream, *[G(a + 0.78 * math.cos(math.pi * j / 7), 15.0 + 0.95 * math.sin(math.pi * j / 7), 0.1) for j in range(8)])
                k.pipe(stone, [G(a - 0.85, 10.9, 0.1), G(a - 0.85, 15.0, 0.1)] + [G(a - 0.85 * math.cos(math.pi * j / 6), 15.0 + 1.05 * math.sin(math.pi * j / 6), 0.1) for j in range(1, 6)] + [G(a + 0.85, 15.0, 0.1), G(a + 0.85, 10.9, 0.1)], 0.12, 3, caps=False)
            light(k, pane, G, 0, 10.9, 14.8, 0.7, 0.14, pane, stone, 0.14)
            k.box(stone, (0.1, 3.9, 0.1), (0, 10.9, 0.1), G)
            for i in range(7):
                k.box(stone, (0.34, 2.0, 0.14), (-2.1 + i * 0.7, 16.6, 0.04), G)
            # (The dial: the hours on one tower, the wind on the other.)
            k.box(cream, (5.0, 4.2, 0.24), (0, 18.9, 0.04), G)
            k.poly(gold, *disc(G, 1.85, 0.22, 0, 21.0, 24))
            k.poly(white, *disc(G, 1.6, 0.26, 0, 21.0, 24))
            k.poly(red, *disc(G, 0.95, 0.3, 0, 21.0, 18))
            k.poly(gold, *disc(G, 0.55, 0.33, 0, 21.0, 12))
            for i in range(12 if e > 0 else 8):
                a = TAU * i / (12 if e > 0 else 8)
                k.box(dark, (0.16, 0.34, 0.05), (math.cos(a) * 1.3, 20.83 + math.sin(a) * 1.3, 0.28), G)
            k.pipe(dark, [G(-0.3, 20.4, 0.4), G(0.7, 22.1, 0.4)], 0.08, 4)
            if e > 0:
                k.pipe(dark, [G(0, 21.0, 0.4), G(-0.9, 21.3, 0.4)], 0.1, 4)
            for y in (3.0, 10.3, 16.2, 18.6):
                k.cornice(stone, G, -w - 0.1, w + 0.1, [(0, y), (0.35, y + 0.2), (0.35, y + 0.45), (0, y + 0.55)])
            k.box(cream, (2 * w, 2.2, 0.16), (0, 23.2, 0.04), G)
            for i in range(6):
                bowed(k, brick, stone, off(G, 0.12), -2.75 + i * 1.1, 23.4, 24.8, 0.32, 0.12, False)
            k.cornice(stone, G, -w - 0.2, w + 0.2, [(0, 25.1), (0.6, 25.5), (0.6, 26.0), (0, 26.1)])
            # A steep roof in two slopes, a red dormer in each.
            for y, d, t in ((27.2, -0.75, 1.0), (31.0, -1.9, 0.7)):
                k.box(red, (t, t * 1.15, t * 1.2), (0, y, d), G)
                k.box(slate, (t * 1.5, t * 1.3, t * 1.7), (0, y + t * 1.15, d), G, 0.6)
                k.pipe(white, [G(0, y + t * 2.3, d), G(0, y + t * 3.3, d)], 0.06, 3)
            rail(k, white, facing(x + ax * 1.45, z + az * 1.45, ax, az), -1.45, 1.45, 33.4, 1.0, 0, 0.36)
        for (r0, y0), (r1, y1) in (((3.75, 26.0), (2.2, 30.4)), ((2.2, 30.4), (1.5, 33.4))):
            k.add(slate, [(x + a * r, y, z + b * r) for r, y in ((r0, y0), (r1, y1)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 20)
            for a in (-1, 1):
                for b in (-1, 1):
                    k.pipe(white, [(x + a * r0, y0, z + b * r0), (x + a * r1, y1, z + b * r1)], 0.13, 4)
        for a in (-1, 1):
            for b in (-1, 1):
                k.pipe(white, [(x + a * 1.5, 33.4, z + b * 1.5), (x + a * 1.5, 35.8, z + b * 1.5)], [0.12, 0.04], 4)
        k.turned(cream, [(0.6, 33.4), (0.5, 36.4), (0.85, 36.8), (0.75, 37.0), (0.72, 38.2), (0.85, 38.4), (0.3, 39.4), (0.4, 39.8), (0.05, 41.0)], 8, (x, 0, z), angle=30)
    # The sheds: three arched roofs of glass over the tracks, and the new one over the buses.
    for x0, x1, z0, z1, h in ((-60.5, -15.5, -105, 116, 24), (-15.5, 3, -122, 106, 12), (3, 41, -140, 106, 21), (42, 90, -152, 70, 17)):
        cx, r = (x0 + x1) / 2, (x1 - x0) / 2
        P = lambda a, z: (cx - math.cos(a) * r, 5.5 + (h - 5.5) * math.sin(a), z)  # noqa: E731
        m, n = 10, max(6, round((z1 - z0) / 16))
        k.grid(glass, [[P(math.pi * i / m, z) for i in range(m + 1)] for z in (z0, z1)], angle=60)
        for j in range(n + 1):
            z = mix(z0, z1, j / n)
            k.pipe(iron, [P(math.pi * i / m, z) for i in range(m + 1)], 0.3, 4, caps=False)
            for e in (0, math.pi):
                x, y, _ = P(e, z)
                k.pipe(iron, [(x, 0, z), (x, y, z)], 0.24, 5)
        for i in range(1, m):
            k.pipe(iron, [P(math.pi * i / m, z0), P(math.pi * i / m, z1)], 0.12, 3, caps=False)
        for z in (z0, z1):
            for i in range(1, 8):
                x = mix(x0, x1, i / 8)
                a = math.acos((cx - x) / r)
                k.pipe(iron, [(x, 7, z), P(a, z)], 0.12, 3, caps=False)
            k.poly(glass, *[P(math.pi * i / m, z) for i in range(1, m)], (x1 - 2, 9, z), (x0 + 2, 9, z)) if h > 15 else None
    return k.node("amsterdam-centraal", 7.0, 0.55, 12, broad=True)


# ------------------------------------------------------------------------ Amsterdam: the Royal Palace on the Dam
def dam_palace():
    # +z is its front, on the Dam.
    k = Kit()
    stone, trim, pane = mat("dp_stone", 0xB9AC90, 0.93), mat("dp_trim", 0xCDC2A8, 0.9), mat("dp_pane", 0x39444C, 0.22, 0.3)
    slate, lead, white, gold = mat("dp_slate", 0x51575C, 0.75), mat("dp_lead", 0x6F8A80, 0.6, 0.2), mat("dp_white", 0xE9E4D6, 0.75), mat("dp_gold", 0xDDB046, 0.32, 0.5)

    def side(F, half, n):
        bay = 2 * half / n
        k.poly(stone, F(-half, 0), F(half, 0), F(half, 25), F(-half, 25))
        for i in range(n):
            s = -half + (i + 0.5) * bay
            light(k, pane, F, s, 1.4, 3.4, bay * 0.2, 0.1, pane, trim, 0.2)
            for y, h in ((5.6, 4.2), (11, 2.0), (14.8, 4.2), (20.2, 2.0)):
                light(k, pane, F, s, y, y + h, bay * 0.22, 0.12, pane, white, 0.16)
                k.box(white, (0.08, h, 0.08), (s, y, 0.08), F)
                if h > 3:
                    k.box(white, (bay * 0.44, 0.08, 0.08), (s, y + h * 0.55, 0.08), F)
                    k.relief(trim, F, s - bay * 0.24, s + bay * 0.24, y + h + 0.3, y + h + 1.0, 14, 4, lambda u, v: 0.05 + 0.2 * abs(math.sin(u * 2.6)))
        for i in range(n + 1):
            for y0, y1 in ((4.8, 13.4), (14, 22.6)):
                flat(k, trim, F, min(max(-half + i * bay, -half + 0.55), half - 0.55), y0, y1, 0.95, 0.35)
        for y in (4.2, 13.4):
            k.cornice(trim, F, -half, half, [(0, y), (0.5, y + 0.2), (0.5, y + 0.6), (0, y + 0.7)], False)
        k.cornice(trim, F, -half, half, [(0, 22.6), (0.6, 23), (1.3, 24.2), (1.3, 25), (0, 25.1)], False)

    for F, half, (ax, az) in sides(-39.6, 39.6, -27.8, 27.8):
        side(F, half, 17 if az else 13)
    for F, half, (ax, az) in sides(-37, 37, -26, 26):
        k.poly(slate, F(-half, 25, 1.8), F(half, 25, 1.8), F(half - 5.5, 30.5, -5.5), F(-half + 5.5, 30.5, -5.5))
        k.poly(slate, F(-half + 5.5, 30.5, -5.5), F(half - 5.5, 30.5, -5.5), F(half - 11, 25.4, -11), F(-half + 11, 25.4, -11))
        for i in range(8 if az else 5):
            s = -half + 9 + i * (2 * half - 18) / (7 if az else 4)
            k.box(trim, (1.7, 2.6, 2.6), (s, 25.4, -1.6), F)
            light(k, pane, lambda a, b, c=0.0, F=F: F(a, b, c - 0.28), s, 25.9, 27.4, 0.5, 0.08, pane)
            k.box(slate, (2.1, 0.3, 3), (s, 28, -1.6), F)
        for q in (-half + 14, half - 14):
            k.box(stone, (3.2, 5.4, 1.6), (q, 28, -5.5), F)
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(trim, (12.6, 1.6, 12.6), (a * 34, 24.8, b * 22.6))
            k.box(slate, (12.4, 5.4, 12.4), (a * 34, 26.2, b * 22.6), None, 0.2)
            k.ball(gold, 0.8, (a * 34, 32.2, b * 22.6), segs=8, rings=6)
            k.pipe(gold, [(a * 34, 31.4, b * 22.6), (a * 34, 34.6, b * 22.6)], 0.08, 4)
    # Its middle stands forward on both sides under a carved pediment; seven small doors on the Dam.
    for e in (-1, 1):
        F = facing(0, e * 33, 0, e)
        side(F, 13.2, 7)
        for q in (-1, 1):
            G = facing(q * 13.2, e * 30, q, 0)
            k.poly(stone, G(-3, 0), G(3, 0), G(3, 25), G(-3, 25))
            k.cornice(trim, G, -3, 3, [(0, 22.6), (0.6, 23), (1.3, 24.2), (1.3, 25), (0, 25.1)], False)
        temple_front(k, stone, trim, F, 13.4, 25, 6.6, 6, 1.3)
        for q in (-1, 1):
            k.poly(slate, F(q * 14.6, 25, -1), F(0, 32.2, -1), F(0, 32.2, -14), F(q * 14.6, 25, -14))
        for s in (-13.4, 0, 13.4):
            statue(k, lead, F(s, 32.4 if s == 0 else 26, -0.4), 4.4 if s == 0 else 3.4, e * math.pi / 2)
        for i in range(7):
            s = (i - 3) * 26.4 / 7
            k.poly(mat("dp_door", 0x2C3A34, 0.7), F(s - 0.85, 0.2, 0.14), F(s + 0.85, 0.2, 0.14), F(s + 0.85, 3.4, 0.14), F(s - 0.85, 3.4, 0.14))
    # The white cupola over the Dam's side: eight arches, a dome, a gilt ship for a weather vane.
    x, z, y = 0, 21, 29
    k.box(trim, (13, 4, 13), (x, 27.6, z))
    k.turned(white, [(6.2, 31.4), (6.2, 32.4), (5.6, 32.6)], 16, (x, 0, z), angle=20)
    for i in range(8):
        F = around(TAU * (i + 0.5) / 8, 5.2 * math.cos(math.pi / 8), 0, x, z)
        h = 5.2 * math.sin(math.pi / 8)
        k.arch(white, F, -h, h, 32.4, 40, 0, 1.25, 36.6, 32.6, 0.7, 8, (0.24, 0.14), pane)
        for q in (-1, 1):
            k.column(white, F, q * h * 0.9, 0.4, 32.6, 39.2, 0.3, 8)
        k.cornice(white, F, -h - 0.2, h + 0.2, [(0, 39.2), (0.6, 39.6), (0.8, 40.2), (0.8, 40.7), (0, 40.8)])
    k.turned(lead, [(5.5, 40.7), (5.2, 42.6), (4.0, 45), (2.2, 46.6), (1.5, 47)], 16, (x, 0, z))
    for i in range(8):
        a = TAU * i / 8
        k.pipe(white, [(x + math.cos(a) * q, h, z + math.sin(a) * q) for q, h in ((5.55, 40.8), (5.25, 42.7), (4.05, 45.1), (2.25, 46.7))], 0.16, 4)
        k.poly(white, *disc(around(TAU * (i + 0.5) / 8, 4.75, 0, x, z), 0.62, 0.25, 0, 43.2, 12))
    k.turned(white, [(1.5, 46.8), (1.5, 49.6), (1.8, 49.8), (1.7, 50.2)], 8, (x, 0, z), angle=20)
    k.turned(lead, [(1.7, 50.2), (0.9, 51.4), (0.1, 52.4)], 10, (x, 0, z))
    k.pipe(gold, [(x, 52, z), (x, 55.4, z)], 0.09, 4)
    k.box(gold, (2.6, 0.5, 0.4), (x, 54.2, z))
    k.box(gold, (1.3, 1.6, 0.08), (x, 54.7, z), None, 0.3)
    return k.node("dam-palace", 6.0, 0.52, 14)


# ------------------------------------------------------------------------ Berlin: the Victory Column
def siegessaeule():
    k = Kit()
    granite, stone, gold = mat("vs_granite", 0x8E4A3E, 0.4, 0.1), mat("vs_stone", 0xC9B998, 0.9), mat("vs_gold", 0xE4B544, 0.26, 0.6)
    trim, bronze, dark = mat("vs_trim", 0xD9CCAE, 0.86), mat("vs_bronze", 0x5B6B5A, 0.5, 0.45), mat("vs_dark", 0x33302D, 0.9)
    # A square base with bronze reliefs, up steps; a round hall of red granite columns; the shaft in four drums, each
    # hung with gilded cannons and wreaths; Victory, gilded, eight metres tall.
    for i in range(8):
        k.box(stone, (29 - i * 0.9, 0.3, 29 - i * 0.9), (0, i * 0.3, 0))
    k.box(granite, (18.8, 6.0, 18.8), (0, 2.2, 0))
    for ax, az in SIDES:
        F = facing(ax * 9.4, az * 9.4, ax, az)
        k.relief(bronze, F, -5.8, 5.8, 3.6, 6.8, 58, 16, lambda u, v: 0.06 + 0.34 * abs(math.sin(u * 1.9 + math.sin(v * 1.3)) * math.sin(v * 0.95 - 3.2)))
        k.cornice(granite, F, -9.4, 9.4, [(0, 2.2), (0.5, 2.3), (0.4, 3.0), (0, 3.2)])
        k.cornice(granite, F, -9.4, 9.4, [(0, 7.4), (0.6, 7.8), (0.6, 8.3), (0, 8.4)])
    k.turned(granite, [(8.6, 8.2), (8.6, 9.0), (8.2, 9.1), (8.2, 9.6)], 32, (0, 0, 0), angle=25)
    k.turned(mat("vs_mosaic", 0xA98B52, 0.6), [(5.4, 9.4), (5.4, 15.4)], 24, (0, 0, 0), angle=30)
    for i in range(16):
        k.column(granite, around(TAU * i / 16, 7.3), 0, 0, 9.6, 15.2, 0.52, 10)
    k.turned(granite, [(5.4, 15.0), (8.0, 15.1), (8.0, 16.6), (8.7, 17.0), (8.7, 17.7), (4.4, 18.2)], 32, (0, 0, 0), angle=25)
    y, r = 18.0, 4.1
    for j, h in enumerate((9.4, 9.0, 8.6, 6.6)):
        k.turned(stone, [(r * 1.1, y), (r * 1.1, y + 0.5), (r, y + 0.9)], 40, (0, 0, 0), angle=25)
        ring = []
        n = 20
        for i in range(n * 2):
            ring.append((TAU * i / (n * 2), r if i % 2 else r * 0.93))
        k.grid(stone, [[(math.cos(a) * q * s, yy, math.sin(a) * q * s) for a, q in ring] for yy, s in ((y + 0.8, 1), (y + h - 0.7, 0.96))], True, 20)
        for i in range(n):
            a = TAU * (i + 0.5) / n
            F = around(a, r * 0.95, 0)
            k.pipe(gold, [F(0, y + 1.8, 0.1), F(0, y + h * 0.72, 0.1)], [0.26, 0.17], 6)
            k.pipe(gold, [F(0, y + 1.6, 0.1), F(0, y + 1.85, 0.1)], 0.32, 6)
            k.pipe(gold, [F(0, y + h * 0.72, 0.1), F(0, y + h * 0.76, 0.1)], 0.24, 6)
        k.turned(trim, [(r * 0.96, y + h - 0.8), (r * 1.08, y + h - 0.5), (r * 1.08, y + h - 0.1), (r * 0.9, y + h)], 40, (0, 0, 0), angle=25)
        for i in range(n):
            a, b = TAU * i / n, TAU * (i + 1) / n
            k.pipe(gold, [(math.cos(mix(a, b, t)) * r * 1.02, y + h * 0.9 - 0.7 * math.sin(math.pi * t), math.sin(mix(a, b, t)) * r * 1.02) for t in (0, 0.25, 0.5, 0.75, 1)], 0.2, 5, caps=False)
        y += h
        r *= 0.92
    # (The gallery at the top, eagles round the capital.)
    k.turned(trim, [(r * 0.9, y - 0.2), (r * 1.35, y + 1.2), (r * 1.6, y + 1.6), (r * 1.6, y + 2.2), (0.1, y + 2.2)], 24, (0, 0, 0), angle=25)
    for i in range(8):
        F = around(TAU * i / 8, r * 1.2, 0)
        k.pipe(gold, [F(0, y, 0), F(0, y + 1.3, 0.25)], [0.3, 0.2], 6)
        for e in (-1, 1):
            k.add(gold, [F(0, y + 1.0, 0.1), F(e * 0.9, y + 1.5, 0.2), F(e * 0.7, y + 0.4, 0.1)], [(0, 1, 2)], 60)
    for i in range(28):
        F = around(TAU * i / 28, r * 1.52, 0)
        k.box(dark, (0.1, 1.2, 0.1), (0, y + 2.2, 0), F)
    k.pipe(dark, [(math.cos(TAU * i / 28) * r * 1.52, y + 3.4, math.sin(TAU * i / 28) * r * 1.52) for i in range(29)], 0.1, 4, caps=False)
    k.turned(gold, [(1.7, y + 2.2), (1.5, y + 3.2), (1.1, y + 3.6), (1.1, y + 4.2)], 16, (0, 0, 0))
    b = y + 4.2
    u = 8.3
    # Victory: her robe blown back, wings up, a wreath held out and the staff with its cross.
    k.turned(gold, [(1.3, b), (1.15, b + u * 0.12), (0.8, b + u * 0.34), (0.55, b + u * 0.48), (0.72, b + u * 0.6), (0.62, b + u * 0.68), (0.2, b + u * 0.72)], 14, (0, 0, 0), (1.0, 0.86), angle=70)
    for i in range(10):
        a = TAU * i / 10
        k.pipe(gold, [(math.cos(a) * q, h, math.sin(a) * q * 0.86) for q, h in ((1.35, b), (1.2, b + u * 0.14), (0.84, b + u * 0.34), (0.56, b + u * 0.47))], [0.2, 0.15, 0.1, 0.06], 5)
    k.ball(gold, 0.5, (0.05, b + u * 0.8, 0), (1, 1.2, 1), 12, 9)
    k.pipe(gold, [(-0.2, b + u * 0.86, 0), (0.0, b + u * 0.93, 0), (0.25, b + u * 0.9, 0)], [0.24, 0.2, 0.05], 6)
    for e in (-1, 1):
        rows = []
        for t in range(7):
            q = t / 6
            rows.append([(-0.4 - 1.5 * q - 0.5 * v, b + u * (0.62 + 0.62 * math.sin(q * 1.5) - v * (0.42 - 0.14 * q)), e * (0.3 + 2.5 * q ** 0.9)) for v in (0, 0.33, 0.66, 1)])
        k.grid(gold, rows, angle=70)
        k.grid(gold, [[(p[0] - 0.14, p[1], p[2]) for p in row] for row in rows], angle=70)
    k.pipe(gold, [(0.1, b + u * 0.66, 0.6), (0.7, b + u * 0.72, 1.0), (1.4, b + u * 0.86, 1.1)], [0.2, 0.16, 0.12], 6)
    k.pipe(gold, [(1.6 + 0.62 * math.cos(TAU * i / 14), b + u * 0.93 + 0.62 * math.sin(TAU * i / 14), 1.1) for i in range(15)], 0.14, 5, caps=False)
    k.pipe(gold, [(0.1, b + u * 0.66, -0.6), (0.6, b + u * 0.58, -1.1), (1.1, b + u * 0.6, -1.2)], [0.2, 0.16, 0.12], 6)
    k.pipe(gold, [(1.1, b + u * 0.2, -1.2), (1.1, b + u * 1.02, -1.2)], 0.09, 5)
    k.ball(gold, 0.26, (1.1, b + u * 1.02, -1.2), segs=8, rings=6)
    k.box(gold, (0.12, 0.7, 0.6), (1.1, b + u * 1.04, -1.2))
    return k.node("siegessaeule", 4.0, 0.52, 14)


BUILD = {"san-marco": san_marco, "doges-palace": doges_palace, "monte-carlo-casino": monte_carlo_casino, "st-stephens-basilica": st_stephens_basilica,
         "vienna-opera": vienna_opera, "riesenrad": riesenrad, "metropolis-madrid": metropolis_madrid, "santa-justa-lift": santa_justa_lift,
         "dancing-house": dancing_house, "st-vitus": st_vitus, "amsterdam-centraal": amsterdam_centraal, "dam-palace": dam_palace, "siegessaeule": siegessaeule}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
