"""Monaco for City Drive, as europe.py: the Prince's Palace, the Oceanographic Museum on its cliff, the cathedral.
  python europe_monaco.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import corbels, cube, wall  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_verona import tails  # noqa: E402
from europe_west import bowed  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, glass, ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing, rail, statue  # noqa: E402


def off(F, s0=0.0, y0=0.0, d0=0.0):
    """The same wall's frame, moved."""
    return lambda s, y, d=0.0: F(s + s0, y + y0, d + d0)


def head(F, s, y, half, d, n=10):
    """A half circle's points over a wall, from its right to its left."""
    return [F(s + half * math.cos(math.pi * i / n), y + half * math.sin(math.pi * i / n), d) for i in range(n + 1)]


def arched(k, m, F, s, y0, y1, half, d, n=10):
    """A round-headed patch laid on a wall."""
    k.poly(m, F(s - half, y0, d), F(s + half, y0, d), *head(F, s, y1 - half, half, d, n))


def hoop(k, m, F, s, y, r, w, d0, d1, n=10):
    """A half ring of stone on a wall, its front and its inner side."""
    k.grid(m, [head(F, s, y, q, e, n) for q, e in ((r + w, d0), (r + w, d1), (r, d1), (r, d0))], angle=25)


def rubble(k, ms, F, s0, s1, y0, y1, rnd, share=0.42, d=0.05, h=0.62):
    """Rough blocks of other shades here and there in a stone wall."""
    for j in range(int((y1 - y0) / h)):
        s = s0 + rnd.random() * 0.8
        while s < s1 - 0.8:
            w = rnd.uniform(0.7, 1.5)
            if rnd.random() < share:
                a, b, y = s, min(s1, s + w), y0 + j * h
                k.poly(rnd.choice(ms), F(a, y + 0.04, d), F(b, y + 0.04, d), F(b, y + h - 0.04, d), F(a, y + h - 0.04, d))
            s += w + 0.06


# ------------------------------------------------------------------------ the Prince's Palace
def palace():
    # x south-east over the square, z south-west: the left as one faces it. 14.3 the plane of the front's lower wall.
    k = Kit()
    rnd = random.Random(3)
    cream, trim, tile = mat("mp_cream", 0xE8CBA0, 0.94), mat("mp_trim", 0xEDE2C8, 0.92), mat("mp_tile", 0xB5674A, 0.93)
    stone, pale, grey = mat("mp_stone", 0xAFA89C, 0.96), mat("mp_pale", 0xC4BEB2, 0.96), mat("mp_grey", 0x958E83, 0.96)
    portal, dark, blue, warm = mat("mp_portal", 0xCBC5B9, 0.92), mat("mp_dark", 0x2A2B2D, 0.6), glass(0x7F9CB2), mat("mp_warm", 0xB98B58, 0.95)
    court, green, iron = mat("mp_court", 0xD3CBBB, 0.96), mat("mp_green", 0x5E7F6A, 0.6, 0.3), mat("mp_iron", 0x2F3236, 0.6)
    F = facing(14.3, 0, 1, 0)
    zs = lambda px: 22.0 - (px - 178) / 13.0  # noqa: E731  ( measured along a photograph of the front )

    # The lower wall the whole way along, and the terrace's on past the state rooms.
    wall(k, cream, F, -25.5, 22.1, -3, 5.4, 0, 3)
    wall(k, cream, facing(13.1, 0, 1, 0), 22.1, 41, -3, 4.9, 0, 3)
    k.poly(court, (13.1, 4.9, 22), (13.1, 4.9, 41), (5, 4.9, 41), (5, 4.9, 22))
    k.poly(court, (14.3, 5.4, -25.5), (14.3, 5.4, 6), (5, 5.4, 6), (5, 5.4, -25.5))
    wall(k, cream, facing(0, -25.5, 0, -1), -14.3, 0, -3, 5.4, 0, 4)
    G = facing(13.1, 0, 1, 0)
    for q, a, b, y in ((F, -25.4, 4.9, 5.5), (G, 22.2, 41, 5.0)):
        ledge(k, trim, q, a, b, y - 0.35, 0.35, 0, 0.3)
        rail(k, trim, q, a, b, y, 1.05, 0.0, 0.62)
    for px in (415, 459, 500, 548, 595, 636, 684, 727, 770):
        pane(k, trim, dark, F, zs(px), 2.4, 0.5, 1.15, 0.26)
        gable(k, trim, F, zs(px), 3.95, 0.9, 0.3, 0.2)
    for s in (25, 29, 33, 37):
        pane(k, trim, dark, G, s, 2.2, 0.5, 1.15, 0.26)
    ledge(k, trim, F, -25.5, 22.1, -0.4, 0.75, 0, 0.18)

    # The state rooms over the gate: tall round-headed windows between pilasters.
    cube(k, cream, -6, 14.3, 5, 22.1, 5.4, 15.4, 3.4, False)
    for px in (196, 225, 258, 377):
        pane(k, trim, blue, F, zs(px), 7.1, 0.62, 1.6, 0.24)
    for s0, s1 in ((5, 9.0), (14.6, 22.1)):
        ledge(k, trim, F, s0, s1, 9.15, 0.3, 0, 0.45)
        rail(k, trim, F, s0, s1, 9.4, 0.85, 0.3, 0.5)
    for px in (199, 228, 259, 299, 338, 377):
        s = zs(px)
        arched(k, blue, F, s, 10.2, 13.3, 0.72, 0.04)
        hoop(k, trim, F, s, 12.58, 0.72, 0.24, 0, 0.14)
        for e in (-1, 1):
            upright(k, trim, F, s + e * 1.12, 9.5, 14.2, 0.32, 0, 0.16)
        k.box(trim, (0.08, 3.0, 0.06), (s, 10.2, 0.06), F)
        for y in (11.2, 12.2):
            k.box(trim, (1.4, 0.07, 0.06), (s, y, 0.06), F)
        ledge(k, trim, F, s - 1.3, s + 1.3, 14.2, 0.26, 0, 0.3)
    for name, G, half in onto(-6, 14.3, 5, 22.1):
        for y, h, d in ((14.9, 0.4, 0.25), (15.3, 0.45, 0.6), (15.75, 0.25, 0.8)):
            ledge(k, trim, G, -half - d, half + d, y, h, 0, d)
        k.grid(tile, [[G(s, 16.0, 0.8), G(s, 16.6, -0.9)] for s in (-half - 0.8, half + 0.8)], angle=20)
    k.poly(tile, (-5.2, 16.6, 5.8), (13.5, 16.6, 5.8), (13.5, 16.6, 21.3), (-5.2, 16.6, 21.3))

    # The gate: banded stone round a tall arch, a broken pediment with the arms over it.
    s = zs(307)
    P = off(F, s)
    arched(k, dark, P, 0, 0, 4.9, 1.32, 0.3)
    for e in (-1, 1):
        for i in range(9):
            w = 1.35 if i % 2 else 1.05
            k.box(portal, (w, 0.56, 0.62 if i % 2 else 0.5), (e * (1.36 + w / 2), i * 0.6, 0.3), P)
        k.box(portal, (0.9, 0.7, 0.75), (e * 2.1, 5.4, 0.36), P)
        k.add(portal, [P(e * 2.9, 7.0, 0), P(e * 2.9, 7.0, 0.8), P(e * 1.0, 8.2, 0.8), P(e * 1.0, 8.2, 0), P(e * 2.9, 6.5, 0.8), P(e * 1.0, 6.5, 0.8)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
        k.ball(portal, 0.34, P(e * 2.5, 7.5, 0.4), segs=8, rings=6)
    hoop(k, portal, P, 0, 3.58, 1.32, 0.95, 0, 0.62)
    k.box(portal, (5.9, 0.55, 0.95), (0, 6.0, 0.45), P)
    k.box(portal, (1.7, 1.6, 0.35), (0, 6.9, 0.3), P)
    k.ball(portal, 0.62, P(0, 7.9, 0.5), (1, 1.2, 0.5), 10, 8)
    k.box(portal, (1.0, 0.35, 0.5), (0, 8.7, 0.35), P)
    for e in (-0.62, 0.62):
        statue(k, portal, P(e * 1.7, 7.0, 0.5), 1.5, 0.0, triangles=160)

    # A sentry box either side of it, and the one by the far gate; the old guns on their carriages; piled shot.
    for c in (zs(248), zs(348), -24.0):
        B = off(F, c, 0, 0.85)
        k.box(cream, (1.6, 2.3, 1.5), (0, 0, 0), B)
        k.poly(dark, B(-0.42, 0, 0.78), B(0.42, 0, 0.78), B(0.42, 1.9, 0.78), B(-0.42, 1.9, 0.78))
        k.grid(tile, [[B(-1.0, 2.25, d), B(0, 3.1, d), B(1.0, 2.25, d)] for d in (-0.8, 1.0)], angle=20)
        k.poly(trim, B(-0.9, 2.3, 0.86), B(0.9, 2.3, 0.86), B(0, 3.0, 0.86))
    for c in (zs(415), zs(470), zs(515), 27, 32, 37):
        q = 14.3 if c < 22 else 13.1
        k.pipe(green, [(q + 0.8, 0.75, c), (q + 3.0, 1.0, c)], 0.24, 8, 0.16)
        for z in (-0.42, 0.42):
            k.box(iron, (0.09, 0.55, 1.5), (c + z, 0.15, 1.5), facing(q, 0, 1, 0))
    for c in (zs(550), zs(700)):
        for i, (n, y) in enumerate(((3, 0.0), (2, 0.3), (1, 0.6))):
            for a in range(n):
                for b in range(n):
                    k.ball(iron, 0.19, (15.4 + (a - (n - 1) / 2) * 0.38, y + 0.19, c + (b - (n - 1) / 2) * 0.38), segs=6, rings=4)

    # The gallery of Hercules: two storeys of arches, the painted walls at the back of the open ones.
    L = facing(12.8, 0, 1, 0)
    mid, hw = (5.0 + -12.2) / 2, 8.6
    cube(k, cream, 5, 12.8, -12.2, 5, 5.4, 14.0, 3.4, False)
    for i, px in enumerate((418, 459, 505, 550, 595)):
        s = zs(px)
        arched(k, blue if i < 2 else warm, L, s, 6.1, 9.0, 1.32, 0.04)
        arched(k, blue, L, s, 10.0, 13.35, 1.32, 0.04)
        for y0, y in ((6.0, 7.68), (9.9, 12.03)):
            hoop(k, trim, L, s, y, 1.32, 0.3, 0, 0.2)
            rail(k, trim, L, s - 1.4, s + 1.4, y0, 0.9, 0.12, 0.42)
        for y0, y1, on in ((6.1, 9.0, i < 2), (10.0, 13.35, True)):
            if on:
                for e in (-0.44, 0.44):
                    k.box(trim, (0.09, y1 - y0 - 0.2, 0.06), (s + e, y0, 0.07), L)
                for y in (mix(y0, y1, 0.36), mix(y0, y1, 0.62)):
                    k.box(trim, (2.6, 0.09, 0.06), (s, y, 0.07), L)
            else:
                k.poly(dark, L(s - 0.5, 6.1, 0.06), L(s + 0.5, 6.1, 0.06), L(s + 0.5, 8.0, 0.06), L(s - 0.5, 8.0, 0.06))
                k.poly(mat("mp_fresco", 0x9A5E3F, 0.95), *head(L, s, 7.9, 1.1, 0.06, 8))
    for i in range(6):
        s = 4.55 - i * 3.36
        for y0, y1 in ((5.4, 8.0), (9.3, 12.2)):
            upright(k, trim, L, s, y0, y1, 0.5, 0, 0.26)
    for y, h, d in ((9.15, 0.3, 0.4), (13.85, 0.4, 0.45)):
        ledge(k, trim, L, -12.6, 5, y, h, 0, d)
    rail(k, trim, L, -12.4, 4.9, 14.2, 0.95, 0.1, 0.62)
    # Behind and above it: a row of small windows, the tiled eaves.
    cube(k, cream, -6, 10.4, -16.4, 5, 5.4, 17.0, 3.6, False)
    M = facing(10.4, 0, 1, 0)
    for px in (431, 471, 511, 552, 596, 645):
        pane(k, trim, blue, M, zs(px), 15.1, 0.6, 1.1, 0.2, sill=False)
    pane(k, trim, blue, M, -14.4, 9.9, 0.66, 2.5, 0.24)
    pane(k, trim, blue, M, -14.4, 7.0, 0.55, 1.3, 0.24)
    for name, G, half in onto(-6, 10.4, -16.4, 5):
        for y, h, d in ((16.4, 0.4, 0.3), (16.8, 0.3, 0.7)):
            ledge(k, trim, G, -half - d, half + d, y, h, 0, d)
        k.grid(tile, [[G(s, 17.1, 0.85), G(s, 17.9, -1.4)] for s in (-half - 0.85, half + 0.85)], angle=20)
    k.poly(tile, (-4.6, 17.9, -15), (9.0, 17.9, -15), (9.0, 17.9, 3.6), (-4.6, 17.9, 3.6))
    for x, z in ((2, 1), (4, -9), (-2, -13), (0, 18), (6, 14)):
        k.box(cream, (0.9, 1.7, 1.6), (x, 16.5 if z > 5 else 17.4, z))
        k.box(tile, (1.1, 0.2, 1.8), (x, 18.2 if z > 5 else 19.1, z))

    # The towers of its yellow walls: swallowtails on both.
    for x0, x1, z0, z1, y0, y1 in ((-3.6, 2.6, 2.4, 8.8, 14, 21.6), (-3.5, 3.0, 41, 47.6, -2, 17.2)):
        cube(k, cream, x0, x1, z0, z1, y0, y1, 3.2)
        for name, G, half in onto(x0, x1, z0, z1):
            ledge(k, trim, G, -half, half, y1 - 1.3, 0.25, 0, 0.15)
            tails(k, cream, G, half, y1, 0, 1.0, 0.75, 1.35, 0.45)
    k.pipe(trim, [(0, 17, 44), (0, 27, 44)], 0.09, 5)

    # Saint Mary's tower: rough grey blocks, a jutting parapet half way, the tall square one over it with the prince's flag.
    cube(k, stone, 2, 12.6, -24.6, -16.0, -3, 12.6, 3)
    for name, G, half in onto(2, 12.6, -24.6, -16.0):
        rubble(k, (pale, grey), G, -half, half, 5.5, 12.0, rnd)
        corbels(k, pale, G, half + 0.4, 12.6, 0.75, 1.15, 1.2, 0.42)
        k.grid(stone, [[G(s, y, 0.75) for s in (-half - 0.75, half + 0.75)] for y in (12.6, 14.2)], angle=20)
        k.grid(stone, [[G(s, 14.2, d) for s in (-half - 0.75, half + 0.75)] for d in (0.75, 0.3)], angle=20)
        rubble(k, (pale, grey), G, -half - 0.6, half + 0.6, 12.7, 14.0, rnd, d=0.8)
    k.poly(court, (12.8, 12.9, -24.8), (12.8, 12.9, -15.8), (1.8, 12.9, -15.8), (1.8, 12.9, -24.8))
    T = facing(12.6, -20.3, 1, 0)
    for y0, y1, w in ((9.2, 11.7, 0.55), (6.0, 7.5, 0.45)):
        arched(k, dark, T, 0.7, y0, y1, w, 0.08)
        hoop(k, pale, T, 0.7, y1 - w, w, 0.24, 0, 0.16)
    cube(k, stone, 1.4, 7.8, -22.0, -15.6, 12, 24.0, 3)
    for name, G, half in onto(1.4, 7.8, -22.0, -15.6):
        rubble(k, (pale, grey), G, -half, half, 14, 23.6, rnd)
        tails(k, stone, G, half, 24.0, 0.05, 1.05, 0.8, 1.7, 0.5)
        for y in (15.8, 19.4):
            arched(k, dark, G, 0, y, y + 1.7, 0.34, 0.08)
            hoop(k, pale, G, 0, y + 1.36, 0.34, 0.2, 0, 0.14)
    k.pipe(trim, [(4.6, 24, -18.8), (4.6, 35.5, -18.8)], 0.11, 5)
    for i, c in enumerate((mat("mp_red", 0xC2202E, 0.85), mat("mp_white", 0xF0EEE8, 0.85))):
        k.grid(c, [[(4.6 - 0.0 + math.sin(q * 6) * 0.14, 34.9 - i * 0.95 - t * 0.95, -18.8 - q * 2.8) for q in (j / 6 for j in range(7))] for t in (0, 1)], angle=60)
    # The wing in the same stone behind it, and the slim clock tower on its corner.
    cube(k, stone, -10, 1.6, -29.4, -15.6, -3, 17.2, 3)
    for name, G, half in onto(-10, 1.6, -29.4, -15.6):
        rubble(k, (pale, grey), G, -half, half, 0, 16.6, rnd, 0.32)
        ledge(k, pale, G, -half - 0.3, half + 0.3, 16.4, 0.8, 0, 0.35)
        for q in (-0.5, 0.4):
            for y0, y1 in ((12.6, 14.6), (8.6, 10.4), (4.0, 5.8)):
                arched(k, dark, G, q * half, y0, y1, 0.5, 0.08)
                hoop(k, pale, G, q * half, y1 - 0.5, 0.5, 0.22, 0, 0.16)
    k.turned(stone, [(2.0, -3), (2.0, 17.6), (2.55, 18.6), (2.55, 20.6), (2.1, 20.6), (2.1, 19.4), (0, 19.4)], 8, (0.2, 0, -30.2), angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.box(stone, (0.9, 0.9, 0.4), (0, 20.6, -0.2), facing(0.2 + 2.42 * math.cos(a), -30.2 + 2.42 * math.sin(a), math.cos(a), math.sin(a)))
    clockface(k, mat("mp_dial", 0xE9E6DA, 0.7), dark, dark, facing(0.2 + 1.9, -30.2, 1, 0), 16.4, 0.85, 0.2)

    # The wing over the terrace: great windows in white frames.
    W = facing(5.6, 31.5, 1, 0)
    cube(k, cream, -6, 5.6, 22, 41, -3, 11.4, 3.2, False)
    for s in (-6.6, -2.2, 2.2, 6.6):
        arched(k, trim, W, s, 5.0, 9.9, 1.55, 0.05)
        arched(k, blue, W, s, 5.6, 9.3, 0.95, 0.1)
        hoop(k, trim, W, s, 8.35, 1.55, 0.25, 0, 0.2)
        k.box(trim, (0.1, 3.4, 0.08), (s, 5.7, 0.1), W)
    slated(k, tile, -6.8, 6.4, 22, 41, 11.8, 14.0, 0, "z")
    for G in (W, facing(-6, 31.5, -1, 0)):
        ledge(k, trim, G, -9.5, 9.5, 11.3, 0.5, 0, 0.75)
    cube(k, cream, 3.3, 14.6, 47.6, 74, -4, 8.4, 3.4, False)
    slated(k, tile, 2.6, 15.3, 47, 74.7, 8.4, 11.2, 4.5, "z")
    for G, half in ((facing(14.6, 61, 1, 0), 13), (facing(3.3, 61, -1, 0), 13)):
        for s in spread(-half, half, 3.4):
            pane(k, trim, dark, G, s, 1.2, 0.5, 1.5, 0.2)
            pane(k, trim, blue, G, s, 4.8, 0.6, 2.0, 0.22)

    # The private wings round their court ( only seen from the hills and the harbour ).
    for x0, x1, z0, z1, h, along in ((-73, -6, 34, 50, 11.5, "x"), (-75, -60, -6, 34, 11.5, "z"), (-66, -10, -20, -5, 12.5, "x"), (-87, -71, -16, 14, 9.0, "z")):
        cube(k, cream, x0, x1, z0, z1, -8, h, 4.5, False)
        slated(k, tile, x0 - 0.7, x1 + 0.7, z0 - 0.7, z1 + 0.7, h, h + 3.0, 6.5, along)
        for name, G, half in onto(x0, x1, z0, z1):
            ledge(k, trim, G, -half - 0.5, half + 0.5, h - 0.4, 0.45, 0, 0.55)
            for s in spread(-half, half, 4.2):
                for y, t in ((-3.6, 1.6), (1.2, 2.3), (6.0, 2.4)) if h > 10 else ((1.2, 2.0), (5.0, 2.2)):
                    pane(k, trim, blue if y > 0 else dark, G, s, y, 0.6, t, 0.2, sill=False)
    k.poly(court, (-60, 0.4, -5), (-6, 0.4, -5), (-6, 0.4, 34), (-60, 0.4, 34))
    return k.node("monaco-palace", 7.0, 0.6, 14, broad=True)


# ------------------------------------------------------------------------ the Oceanographic Museum
def oceano():
    # x north-west to the street, z north-east; 0 the pavement. Its other side goes on down the cliff.
    k = Kit()
    rnd = random.Random(5)
    stone, trim, deep = mat("mo_stone", 0xCDBFA6, 0.95), mat("mo_trim", 0xDED3BD, 0.93), mat("mo_deep", 0xB3A386, 0.96)
    dark, blue, door, roof = mat("mo_dark", 0x23292E, 0.5), glass(0x6E8CA0), mat("mo_door", 0x2B2A28, 0.6, 0.3), mat("mo_roof", 0xB9B3A6, 0.95)

    def courses(F, a, b, y0, y1, step=0.95, d=0.12):
        """Rusticated: deep bands of stone."""
        n = max(1, round((y1 - y0) / step))
        for i in range(n):
            ledge(k, deep if i % 3 == 1 else trim, F, a, b, mix(y0, y1, i / n) + 0.12, (y1 - y0) / n - 0.16, 0, d)

    def entab(F, half, y, d=0.0, deepness=1.2):
        for q, h, e in ((0, 0.6, 0.2), (0.6, 0.9, 0.12), (1.5, 0.4, 0.55), (1.9, 0.45, deepness)):
            ledge(k, trim, F, -half - e, half + e, y + q, h, 0, d + e)
        for s in spread(-half, half, 0.95):
            k.box(trim, (0.42, 0.36, deepness * 0.75), (s, y + 1.54, d + deepness * 0.42), F)

    # The long body: 102 m, nineteen metres deep.
    X0, X1, Z0, Z1, T = -13.6, 4.7, -52.0, 50.2, 20.0
    for name, F, half in onto(X0, X1, Z0, Z1):
        wall(k, stone, F, -half, half, -45 if name != "E" else -4, T, 0, 4.2)
        entab(F, half, T)
    k.poly(roof, (X0, T + 1.6, Z0), (X1, T + 1.6, Z0), (X1, T + 1.6, Z1), (X0, T + 1.6, Z1))
    for name, F, half in onto(X0, X1, Z0, Z1):
        rail(k, trim, F, -half, half, T + 2.35, 1.0, -0.2, 1.4)

    # Its two arms on the street: banded stone and arches below, tall windows between pilasters above.
    for a, b in ((-52.0, -15.2), (13.0, 50.2)):
        F, half = facing(X1, (a + b) / 2, 1, 0), (b - a) / 2
        n = 7
        courses(F, -half, half, 0, 8.6)
        for y, h, d in ((8.7, 0.5, 0.4), (9.4, 0.25, 0.25)):
            ledge(k, trim, F, -half, half, y, h, 0, d)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            arched(k, dark, F, s, 1.6, 7.2, 1.45, 0.17)
            hoop(k, trim, F, s, 5.75, 1.45, 0.5, 0, 0.34)
            k.box(trim, (0.12, 5.4, 0.08), (s, 1.6, 0.2), F)
            k.box(trim, (0.55, 1.0, 0.4), (s, 7.1, 0.24), F)
            arched(k, blue, F, s, 10.6, 17.2, 1.3, 0.05)
            hoop(k, trim, F, s, 15.9, 1.3, 0.4, 0, 0.26)
            for e in (-1.5, 1.5):
                upright(k, trim, F, s + e, 9.8, 15.9, 0.36, 0, 0.2)
            for e in (-0.43, 0.43):
                k.box(dark, (0.09, 6.2, 0.06), (s + e, 10.6, 0.08), F)
            for y in (12.6, 14.6, 15.9):
                k.box(dark, (2.6, 0.12, 0.06), (s, y, 0.08), F)
            ledge(k, trim, F, s - 1.8, s + 1.8, 9.9, 0.6, 0, 0.35)
        for i in range(n + 1):
            s = mix(-half + 0.6, half - 0.6, i / n)
            upright(k, trim, F, s, 9.7, 19.4, 0.95, 0, 0.32)
            k.box(trim, (1.3, 0.75, 0.55), (s, 19.2, 0.24), F)

    # The middle, standing forward: the great arch over the door, a balcony, four columns under a pediment.
    zc, hw, D = -1.1, 14.1, 15.3
    F = facing(D, zc, 1, 0)
    for G, a in ((facing((X1 + D) / 2, zc + hw, 0, 1), 5.3), (facing((X1 + D) / 2, zc - hw, 0, -1), 5.3)):
        wall(k, stone, G, -a, a, -2, 20.4, 0, 3)
        courses(G, -a, a, 0, 8.6)
        entab(G, a, 20.0)
        arched(k, blue, G, 0, 10.6, 16.6, 1.6, 0.05)
        hoop(k, trim, G, 0, 15.0, 1.6, 0.45, 0, 0.26)
    wall(k, stone, F, -hw, hw, -2, 20.4, 0, 3)
    for a, b in ((-hw, -3.6), (3.6, hw)):
        courses(F, a, b, 0, 8.6, 0.95, 0.2)
        for y, h, d in ((8.7, 0.35, 0.3), (9.05, 0.5, 0.6), (9.55, 0.3, 0.4)):
            ledge(k, trim, F, a, b, y, h, 0, d)
    for i in range(9):
        k.box(trim, (8.6 + (8 - i) * 0.85, 0.2, 0.9 + (8 - i) * 0.42), (0, i * 0.2, (0.9 + (8 - i) * 0.42) / 2), F)
    arched(k, door, F, 0, 1.8, 7.0, 1.75, 0.12)
    for q, w, d in ((1.75, 0.45, 0.3), (2.2, 0.6, 0.62)):
        hoop(k, trim, F, 0, 5.25, q, w, 0, d)
        for e in (-1, 1):
            upright(k, trim, F, e * (q + w / 2), 1.8, 5.25, w, 0, d)
    for y in (3.0, 4.0, 5.2):
        for e in (-1.4, 1.4):
            k.ball(mat("mo_gold", 0xC49A45, 0.4, 0.7), 0.13, F(e, y, 0.2), segs=6, rings=4)
    k.ball(trim, 0.9, F(0, 7.8, 0.6), (1, 1.1, 0.45), 10, 8)
    k.box(trim, (7.2, 0.45, 1.5), (0, 9.2, 0.75), F)
    rail(k, trim, F, -3.5, 3.5, 9.6, 1.1, 1.3, 0.5)
    arched(k, dark, F, 0, 10.4, 17.0, 2.2, 0.05)
    hoop(k, trim, F, 0, 14.8, 2.2, 0.55, 0, 0.35)
    for e in (-1, 1):
        upright(k, trim, F, e * 2.55, 9.8, 14.8, 0.6, 0, 0.35)
        for q in (0.74,):
            k.box(blue, (0.1, 6.2, 0.06), (e * q, 10.4, 0.1), F)
    for y in (12.0, 13.6, 14.8):
        k.box(blue, (4.2, 0.14, 0.06), (0, y, 0.1), F)
    for s in (-5.9, -4.3, 4.3, 5.9):
        k.box(trim, (1.35, 1.0, 1.35), (s, 9.8, 1.0), F)
        k.column(trim, F, s, 1.0, 10.8, 19.2, 0.52, 14)
        k.box(trim, (1.35, 0.8, 1.35), (s, 18.6, 1.0), F)
    for y, h, d in ((19.4, 0.8, 1.75), (20.2, 0.9, 1.65), (21.1, 0.35, 2.1), (21.45, 0.4, 2.6)):
        k.box(trim, (14.6 + (d - 1.65) * 1.6, h, d), (0, y, d / 2), F)
    k.poly(stone, F(-7.0, 21.8, 1.6), F(7.0, 21.8, 1.6), F(0, 24.9, 1.6))
    for e in (-1, 1):
        k.add(trim, [F(e * 8.0, 21.8, 2.6), F(0, 25.3, 2.6), F(0, 26.0, 2.6), F(e * 8.0, 22.5, 2.6), F(e * 8.0, 22.5, -8), F(0, 26.0, -8), F(0, 25.3, 1.6), F(e * 8.0, 21.8, 1.6)], [(0, 1, 2, 3), (3, 2, 5, 4), (0, 7, 6, 1)], 20)
        # (Ships' bows on the walls beside them, with their crews in stone.)
        k.add(trim, [F(e * 9.9 - 1.7, 12.6, 0), F(e * 9.9 + 1.7, 12.6, 0), F(e * 9.9 + 1.5, 12.6, 0.9), F(e * 9.9, 12.8, 1.5), F(e * 9.9 - 1.5, 12.6, 0.9), F(e * 9.9 - 1.0, 11.0, 0), F(e * 9.9 + 1.0, 11.0, 0), F(e * 9.9, 11.2, 0.6)], [(0, 4, 3, 2, 1), (0, 5, 7, 4), (4, 7, 3), (3, 7, 2), (2, 7, 6, 1)], 30)
        for q, h in ((-0.8, 2.6), (0.0, 3.4), (0.8, 2.5)):
            statue(k, trim, F(e * 9.9 + q, 12.6, 0.6), h, 0.0, triangles=220)
        arched(k, deep, F, e * 9.9, 3.4, 6.6, 1.1, 0.26)
        hoop(k, trim, F, e * 9.9, 5.5, 1.1, 0.4, 0, 0.5)
    k.ball(trim, 1.0, F(0, 23.0, 1.7), (1.2, 0.9, 0.35), 10, 8)
    entab(F, hw, 20.0)
    k.poly(roof, (X1, 21.7, zc - hw), (D, 21.7, zc - hw), (D, 21.7, zc + hw), (X1, 21.7, zc + hw))
    for a, b in ((-hw, -8.2), (8.2, hw)):
        rail(k, trim, F, a, b, 22.35, 1.0, -0.2, 1.2)

    # The side over the sea: rows of windows between buttresses, three great arches to a side, piers into the rock.
    S = facing(X0, zc, -1, 0)
    for e in (-1, 1):
        c0, c1 = 12.6, (50.6 if e > 0 else 50.8)
        n = 6
        for i in range(n):
            s = e * mix(c0, c1, (i + 0.5) / n)
            arched(k, blue, S, s, 11.0, 17.6, 1.25, 0.05)
            hoop(k, trim, S, s, 16.35, 1.25, 0.4, 0, 0.26)
            for q in (0,):
                k.box(trim, (0.14, 6.3, 0.08), (s, 11.0, 0.08), S)
            for y in (13.2, 15.2):
                k.box(trim, (2.4, 0.14, 0.08), (s, y, 0.08), S)
            arched(k, dark, S, s, 2.6, 7.0, 1.1, 0.05)
            hoop(k, trim, S, s, 5.9, 1.1, 0.45, 0, 0.3)
            pane(k, trim, dark, S, s, -1.6, 0.6, 1.2, 0.2, sill=False)
        for i in range(n + 1):
            s = e * mix(c0, c1, i / n)
            upright(k, trim, S, s, 1.0, 19.6, 0.9, 0, 0.3)
        for i in range(3):
            s = e * mix(c0, c1, (i + 0.5) / 3)
            arched(k, dark, S, s, -8.6, -4.4, 3.2, 0.05, 12)
            hoop(k, trim, S, s, -7.6, 3.2, 0.9, 0, 0.45, 12)
            k.box(trim, (6.4, 0.6, 0.4), (s, -9.2, 0.15), S)
            k.poly(blue, *[S(s + q * 2.1, y, 0.06) for q, y in ((-1, -19), (1, -19), (1, -12), (-1, -12))])
            for q in (-0.7, 0.7):
                k.box(trim, (0.2, 7, 0.1), (s + q, -19, 0.1), S)
            for y in (-16.8, -14.4):
                k.box(trim, (4.2, 0.2, 0.1), (s, y, 0.1), S)
        for i in range(4):
            s = e * mix(c0, c1, i / 3)
            upright(k, trim, S, s, -40, -3.2, 1.9, 0, 0.7)
        for y, h, d in ((9.2, 0.7, 0.55), (0.2, 0.6, 0.5), (-3.2, 0.7, 0.75), (-10.4, 0.5, 0.45), (-20.6, 0.6, 0.6)):
            ledge(k, trim, S, e * c1 if e < 0 else c0, -c0 if e < 0 else c1, y, h, 0, d)
    # (Its middle: a tower-like bay right down to a terrace with a little parapet.)
    for name, G, half in onto(X0 - 3.0, X0, zc - 12.4, zc + 12.4):
        if name == "E":
            continue
        wall(k, stone, G, -half, half, -50, T, 0, 4)
        entab(G, half, T, 0, 0.9)
        for y, h, d in ((9.2, 0.7, 0.4), (-3.2, 0.7, 0.55), (-20.6, 0.9, 0.9)):
            ledge(k, trim, G, -half - d, half + d, y, h, 0, d)
    M = facing(X0 - 3.0, zc, -1, 0)
    k.poly(roof, (X0 - 3, T + 1.6, zc - 12.4), (X0, T + 1.6, zc - 12.4), (X0, T + 1.6, zc + 12.4), (X0 - 3, T + 1.6, zc + 12.4))
    k.poly(stone, M(-6, T + 2.3, 0.6), M(6, T + 2.3, 0.6), M(0, T + 5.0, 0.6))
    for e in (-1, 1):
        k.add(trim, [M(e * 6.8, T + 2.3, 1.0), M(0, T + 5.2, 1.0), M(0, T + 5.8, 1.0), M(e * 6.8, T + 2.9, 1.0), M(e * 6.8, T + 2.9, -6), M(0, T + 5.8, -6)], [(0, 1, 2, 3), (3, 2, 5, 4)], 20)
        upright(k, trim, M, e * 11.4, -48, 19.6, 1.8, 0, 0.45)
        upright(k, trim, M, e * 7.0, -48, 19.6, 1.3, 0, 0.45)
    for s in (-4.2, 0, 4.2):
        arched(k, blue, M, s, 10.6, 17.2, 1.35, 0.05)
        hoop(k, trim, M, s, 15.85, 1.35, 0.4, 0, 0.3)
        arched(k, dark, M, s, 1.8, 7.4, 1.35, 0.05)
        hoop(k, trim, M, s, 6.05, 1.35, 0.4, 0, 0.3)
    k.box(trim, (11.6, 0.6, 2.0), (0, 0.6, 1.0), M)
    corbels(k, trim, M, 5.4, 0.6, 1.8, 1.5, 1.6, 0.5)
    rail(k, trim, M, -5.6, 5.6, 1.2, 1.1, 1.8, 0.7)
    arched(k, dark, M, 0, -20, -5.4, 3.0, 0.05, 12)
    hoop(k, trim, M, 0, -8.4, 3.0, 1.0, 0, 0.6, 12)
    cube(k, stone, X0 - 6.4, X0 - 3.0, zc - 13.2, zc + 13.2, -52, -22, 4)
    for name, G, half in onto(X0 - 6.4, X0 - 3.0, zc - 13.2, zc + 13.2):
        if name != "E":
            corbels(k, trim, G, half, -22, 0.6, 1.8, 1.2, 0.5)
            k.grid(trim, [[G(s, y, d) for s in (-half - d, half + d)] for y, d in ((-22, 0.6), (-20.8, 0.6), (-20.8, 0.1))], angle=20)
    k.pipe(dark, [(X0 + 6, T + 1.6, 8), (X0 + 6, T + 13, 8)], 0.12, 5)
    return k.node("oceano-monaco", 8.0, 0.6, 14, broad=True)


# ------------------------------------------------------------------------ the cathedral
def cathedral():
    # x south, where its front is, z west. White stone from La Turbie.
    k = Kit()
    rnd = random.Random(8)
    white, trim, shade = mat("mk_white", 0xDAD5C9, 0.95), mat("mk_trim", 0xE7E2D7, 0.93), mat("mk_shade", 0xC6BFB1, 0.95)
    dark, rose_, door, tile, lead = mat("mk_dark", 0x2A2D31, 0.5), mat("mk_rose", 0x7D5A54, 0.8), mat("mk_door", 0x5B3B2A, 0.8), mat("mk_tile", 0xC9BFA9, 0.93), mat("mk_lead", 0x4A4F52, 0.6)

    def lines(F, a, b, y0, y1, h=0.72):
        """Its courses: a thin shade between the blocks, and some blocks a little darker."""
        rubble(k, (shade, trim), F, a, b, y0, y1, rnd, 0.3, 0.03, h)

    def eaves(F, a, b, y, d=0.55, step=0.72):
        """A cornice on little round arches and brackets."""
        for i in range(max(1, round((b - a) / step))):
            s = mix(a, b, (i + 0.5) / max(1, round((b - a) / step)))
            k.box(trim, (0.24, 0.5, d * 0.85), (s, y - 0.5, d * 0.42), F)
        ledge(k, trim, F, a, b, y, 0.35, 0, d)

    def lights(F, s, y0, y1, half, n, pillars=True):
        """Round-headed lights side by side, rose marble pillars between them."""
        for i in range(n):
            c = s + (i - (n - 1) / 2) * (2 * half + 0.34)
            arched(k, dark, F, c, y0, y1, half, 0.06, 8)
            hoop(k, trim, F, c, y1 - half, half, 0.17, 0, 0.2, 8)
        for i in range(n + 1) if pillars else ():
            c = s + (i - n / 2) * (2 * half + 0.34)
            k.column(rose_, F, c, 0.16, y0, y1 - half, 0.11, 6)

    # The nave and its aisles.
    N, A = 19.4, 11.2
    cube(k, white, -20, 30, -6.4, 7.4, A, N, 3.4, False)
    slated(k, tile, -20, 31, -7.2, 8.2, N + 0.3, N + 3.4)
    cube(k, white, -3, 27, -13.0, 14.0, -3, A, 3.4, False)
    for e, z0, z1 in ((1, 14.6, 7.4), (-1, -13.6, -6.4)):
        k.grid(tile, [[(x, A + 0.3, z0), (x, A + 2.6, z1)] for x in (-3, 27)], angle=20)
    for z, az in ((14.0, 1), (-13.0, -1)):
        F = facing(12, z, 0, az)
        G = facing(12, 7.4 if az > 0 else -6.4, 0, az)
        lines(F, -15, 15, 0, A - 0.8)
        lines(G, -18, 18, A + 2.6, N - 0.6)
        eaves(F, -15, 15, A)
        eaves(G, -13.4 if az > 0 else -16, 16 if az > 0 else 13.4, N)
        ledge(k, trim, F, -15, 15, 6.0, 0.25, 0, 0.18)
        for i in range(6):
            s = mix(-15, 15, (i + 0.5) / 6)
            bowed(k, dark, trim, F, s, 6.6, 9.4, 0.55, 0.22, False)
            hoop(k, trim, F, s, 8.85, 0.95, 0.2, 0, 0.22, 8)
            bowed(k, dark, trim, G, s, 14.4, 17.6, 0.62, 0.22, False)
        for i in range(7):
            s = mix(-14.6, 14.6, i / 6)
            upright(k, white, F, s, -2, 9.6, 0.9, 0, 0.5)
            k.box(trim, (1.1, 0.4, 0.65), (s, 9.6, 0.28), F)
            upright(k, white, G, s, A, 18.4, 0.8, 0, 0.3)

    # Across it, gabled at both ends: three rows of arches and a door.
    cube(k, white, -19.4, -4, -19.6, 20.4, -3, 19.4, 3.6, False)
    slated(k, tile, -20.2, -3.2, -19.6, 20.4, 19.7, 23.4, 0, "z")
    for z, az in ((20.4, 1), (-19.6, -1)):
        F = facing(-11.7, z, 0, az)
        k.poly(white, F(-7.7, 19.4, 0), F(7.7, 19.4, 0), F(0, 23.2, 0))
        for e in (-1, 1):
            k.add(trim, [F(e * 8.6, 19.2, 0.6), F(0, 23.5, 0.6), F(0, 24.1, 0.6), F(e * 8.6, 19.8, 0.6), F(0, 24.1, -0.8), F(e * 8.6, 19.8, -0.8), F(0, 23.5, 0), F(e * 8.6, 19.2, 0)], [(0, 1, 2, 3), (3, 2, 4, 5), (0, 7, 6, 1)], 20)
        lines(F, -7.7, 7.7, 0, 19)
        for y in (7.2, 13.2):
            eaves(F, -7.7, 7.7, y, 0.4)
        for s in (-4.8, 0, 4.8):
            lights(F, s, 8.8, 11.6, 0.5, 2)
            lights(F, s, 14.6, 17.6, 0.55, 2 if s else 3)
        arched(k, door, F, 0, 0, 5.4, 1.4, 0.06)
        for q, d in ((1.4, 0.2), (1.8, 0.45)):
            hoop(k, trim, F, 0, 4.0, q, 0.4, 0, d)
        for e in (-1, 1):
            for q in (1.65, 2.1):
                k.column(rose_, F, e * q, 0.3, 0.3, 4.0, 0.15, 6)
            upright(k, white, F, e * 7.1, -2, 18.6, 1.3, 0, 0.45)
    for x, ax in ((-4, 1), (-19.4, -1)):
        for c, a in ((14.0, 6.2), (-13.0, 6.2)):
            G = facing(x, c + (0.3 if c > 0 else -0.3), ax, 0)
            lines(G, -a, a, 0, 18.6)
            eaves(G, -a, a, 19.2)
            bowed(k, dark, trim, G, 0, 13.6, 17.2, 0.7, 0.24, False)

    # Over the crossing an eight-sided lantern, and a square one beside it.
    def lantern(x, z, r, n, y0, y1, turn, rows=4):
        for i in range(n):
            a = TAU * (i + turn) / n
            half = r * math.tan(math.pi / n)
            F = facing(x + r * math.cos(a), z + r * math.sin(a), math.cos(a), math.sin(a))
            wall(k, white, F, -half, half, y0, y1, 0, 3)
            lines(F, -half, half, y0, y1 - 0.6)
            eaves(F, -half - 0.2, half + 0.2, y1, 0.6, 0.6)
            lights(F, 0, y1 - 3.6, y1 - 1.1, 0.42 if n == 4 else 0.45, rows)
            for e in (-1, 1):
                upright(k, trim, F, e * (half - 0.2), y0, y1, 0.4, 0, 0.12)
            c = r / math.cos(math.pi / n) + 0.9
            b = [(x + c * math.cos(a + q * math.pi / n), y1 + 0.4, z + c * math.sin(a + q * math.pi / n)) for q in (-1, 1)]
            k.poly(tile, b[0], b[1], (x, y1 + (2.6 if n == 4 else 3.4), z))
        k.pipe(lead, [(x, y1 + 2.4, z), (x, y1 + 5.2, z)], 0.08, 5)
        k.pipe(lead, [(x, y1 + 4.5, z - 0.5), (x, y1 + 4.5, z + 0.5)], 0.07, 5)
    lantern(-11.7, 0.5, 6.4, 8, 19.4, 27.0, 0.5, 3)
    lantern(-11.7, 12.0, 3.6, 4, 19.4, 29.0, 0, 4)

    # The choir's round end with its chapels.
    def apse(x, z, r, y1, y2, n=12, wins=5, y0=-3):
        k.turned(white, [(r, y0), (r, y1)], 24, (x, 0, z), angle=30)
        k.turned(trim, [(r, y1 - 0.4), (r + 0.5, y1), (r + 0.5, y1 + 0.35), (r + 0.1, y1 + 0.35)], 24, (x, 0, z), angle=20)
        k.turned(tile, [(r + 0.5, y1 + 0.35), (0, y2)], 24, (x, 0, z), angle=30)
        for i in range(wins):
            a = math.pi + (i - (wins - 1) / 2) * 0.62
            F = facing(x + r * math.cos(a), z + r * math.sin(a), math.cos(a), math.sin(a))
            bowed(k, dark, trim, F, 0, y1 - 4.4, y1 - 1.6, 0.42, 0.2, False)
            for e in (-0.31,):
                b = a + e
                upright(k, trim, facing(x + r * math.cos(b), z + r * math.sin(b), math.cos(b), math.sin(b)), 0, y0, y1, 0.5, -0.1, 0.25)
    apse(-20, 0.5, 6.6, 18.6, 22.0, wins=5)
    apse(-20, 0.5, 13.0, 9.6, 12.6, 16, 7)
    for i in range(5):
        a = math.pi + (i - 2) * 0.66
        apse(-20 + 13.4 * math.cos(a), 0.5 + 13.4 * math.sin(a), 3.4, 7.4, 9.0, 12, 3)

    # The front: a tall gabled bay in its middle, three deep doorways, rows of arches with rose marble pillars.
    W, X = 13.4, 31.0
    zc = 0.5
    cube(k, white, 25.5, X, zc - W, zc + W, -3, 24.6, 3.2, False)
    F = facing(X, zc, 1, 0)
    k.grid(white, [[F(s, 24.6, 0) for s in (-W, W)], [F(0, 30.4, 0), F(0, 30.4, 0)]], angle=20)
    k.poly(white, F(-W, 24.6, 0), F(W, 24.6, 0), F(0, 29.6, 0))
    for e in (-1, 1):
        k.add(trim, [F(e * (W + 0.8), 24.6, 0.8), F(0, 29.8, 0.8), F(0, 30.6, 0.8), F(e * (W + 0.8), 25.4, 0.8), F(0, 30.6, -5.8), F(e * (W + 0.8), 25.4, -5.8), F(0, 29.8, 0), F(e * (W + 0.8), 24.6, 0)], [(0, 1, 2, 3), (3, 2, 4, 5), (0, 7, 6, 1)], 20)
        for i in range(9):
            t = (i + 0.5) / 9
            k.box(trim, (0.26, 0.5, 0.6), (e * mix(W, 5.0, t), mix(24.4, 27.6, t), 0.3), F)
        # (A winged beast on each corner.)
        x, z = X - 0.6, zc + e * (W + 0.1)
        k.box(trim, (1.4, 1.5, 1.4), (x, 25.0, z))
        k.ball(trim, 0.6, (x - 0.2, 27.0, z), (1.7, 0.95, 0.7), 10, 8)
        k.pipe(trim, [(x + 0.5, 27.1, z), (x + 0.95, 27.8, z), (x + 1.35, 28.0, z)], 0.36, 7, 0.24)
        for q in (-0.3, 0.3):
            k.pipe(trim, [(x + 0.6, 26.9, z + q), (x + 0.8, 26.3, z + q)], 0.16, 5)
            k.add(trim, [(x + 0.3, 27.3, z + q), (x - 0.5, 29.1, z + q * 2.4), (x - 1.5, 29.0, z + q * 2.6), (x - 1.2, 28.0, z + q * 1.8), (x - 0.8, 27.2, z + q)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], 20)
    k.poly(white, F(W, 24.6, -5.5), F(-W, 24.6, -5.5), F(0, 29.8, -5.5))
    k.poly(white, F(4.7, 25.0, -3.9), F(-4.7, 25.0, -3.9), F(-4.7, 31.4, -3.9), F(0, 33.2, -3.9), F(4.7, 31.4, -3.9))
    lines(F, -W, W, 11.8, 24)
    for a, b in ((-W, -4.6), (4.6, W)):
        eaves(F, a, b, 24.0, 0.7)
        ledge(k, trim, F, a, b, 20.6, 0.3, 0, 0.3)
        for i in range(8):
            s = mix(a + 0.6, b - 0.6, (i + 0.5) / 8)
            arched(k, shade, F, s, 21.2, 23.0, 0.36, 0.05, 6)
            hoop(k, trim, F, s, 22.64, 0.36, 0.14, 0, 0.2, 6)
            k.column(rose_ if i % 2 else trim, F, s - 0.52, 0.14, 21.1, 22.6, 0.09, 5)
        for q in (0.18, 0.5, 0.82):
            s = mix(a, b, q)
            lights(F, s, 17.2, 19.8, 0.52, 1)
            hoop(k, trim, F, s, 19.28, 0.95, 0.24, 0, 0.3, 8)
            for e in (-0.75, 0.75):
                k.column(rose_, F, s + e, 0.2, 17.2, 19.2, 0.12, 6)
            lights(F, s, 13.4, 15.4, 0.4, 1 if q == 0.5 else 2, False)
        ledge(k, trim, F, a, b, 16.6, 0.25, 0, 0.25)
    for e in (-1, 1):
        upright(k, white, F, e * (W - 0.7), -2, 24.4, 1.4, 0, 0.5)

    B = off(F, 0, 0, 1.1)
    for e in (-1, 1):
        wall(k, white, facing(X + 0.55, zc + e * 4.7, 0, e), -0.55, 0.55, 0, 31.0, 0, 3)
    wall(k, white, B, -4.7, 4.7, 11, 31.0, 0, 3)
    k.poly(white, B(-4.7, 31.0, 0), B(4.7, 31.0, 0), B(0, 32.8, 0))
    lines(B, -4.6, -2.9, 12, 30.6)
    lines(B, 2.9, 4.6, 12, 30.6)
    for e in (-1, 1):
        k.add(trim, [B(e * 5.5, 30.8, 0.6), B(0, 33.0, 0.6), B(0, 33.7, 0.6), B(e * 5.5, 31.5, 0.6), B(0, 33.7, -4.0), B(e * 5.5, 31.5, -4.0), B(0, 33.0, 0), B(e * 5.5, 30.8, 0)], [(0, 1, 2, 3), (3, 2, 4, 5), (0, 7, 6, 1)], 20)
        k.grid(white, [[(x, y, zc + e * 4.7) for x in (X - 3.9, X + 1.1)] for y in (26, 31.4)], angle=20)
        for i in range(6):
            t = (i + 0.5) / 6
            k.box(trim, (0.24, 0.45, 0.5), (e * mix(4.9, 0.3, t), mix(30.6, 32.4, t), 0.25), B)
    arched(k, shade, B, 0, 26.6, 30.4, 2.1, 0.06, 12)
    hoop(k, trim, B, 0, 28.3, 2.1, 0.55, 0, 0.4, 12)
    statue(k, trim, B(0, 27.0, 0.25), 2.7, 0.0, triangles=260)
    for e in (-1.15, 1.15):
        statue(k, trim, B(e, 26.8, 0.25), 1.9, 0.0, triangles=160)
    for e in (-1, 1):
        for q in (2.35, 2.75):
            k.column(trim, B, e * q, 0.25, 26.4, 28.3, 0.13, 6)
    lights(B, 0, 24.6, 26.0, 0.36, 7)
    # (Its wheel window, and the three lights below.)
    hoop(k, trim, B, 0, 21.4, 2.75, 0.4, 0, 0.3, 12)
    ring = lambda r, d, n=20: [B(r * math.cos(TAU * i / n), 21.4 + r * math.sin(TAU * i / n), d) for i in range(n)]  # noqa: E731
    k.poly(dark, *ring(2.1, 0.06))
    k.grid(trim, [ring(q, d) for q, d in ((2.3, 0), (2.3, 0.25), (2.05, 0.25), (2.05, 0.06))], True, 25)
    k.grid(trim, [ring(q, d) for q, d in ((0.72, 0.06), (0.72, 0.22), (0.46, 0.22), (0.46, 0.06))], True, 25)
    for i in range(12):
        a = TAU * i / 12
        k.pipe(trim, [B(q * math.cos(a), 21.4 + q * math.sin(a), 0.16) for q in (0.68, 2.1)], 0.09, 4)
    lights(B, 0, 13.6, 17.6, 0.62, 3)
    # The lower storey stands forward again: the porch in the middle under a gable of its own.
    for a, b in ((-W, -4.9), (4.9, W)):
        wall(k, white, off(F, 0, 0, 0.9), a, b, -2, 10.9, 0, 3)
        G = off(F, 0, 0, 0.9)
        lines(G, a, b, 6.8, 10.4)
        eaves(G, a, b, 10.8, 0.6)
        k.grid(trim, [[F(s, 11.7, 0), F(s, 11.15, 1.5)] for s in (a, b)], angle=20)
        s = (a + b) / 2
        arched(k, shade, G, s, 0.8, 8.6, 2.5, 0.05, 12)
        for q, w, d in ((2.5, 0.6, 0.4), (1.9, 0.5, 0.26), (1.45, 0.4, 0.16)):
            hoop(k, trim, G, s, 6.1, q, w, 0, d, 12)
        arched(k, trim, G, s, 5.6, 7.5, 1.4, 0.1, 10)
        k.box(trim, (3.0, 0.4, 0.5), (s, 5.3, 0.2), G)
        k.poly(door, *[G(s + u, y, 0.1) for u, y in ((-1.05, 0.8), (1.05, 0.8), (1.05, 5.3), (-1.05, 5.3))])
        for e in (-1, 1):
            for q in (1.35, 1.8, 2.25):
                k.box(trim, (0.5, 1.6, 0.5), (s + e * q, 0.4, 0.3), G)
                k.column(rose_, G, s + e * q, 0.3, 2.0, 5.2, 0.17, 7)
            k.box(trim, (1.6, 0.6, 0.6), (s + e * 1.8, 5.2, 0.3), G)
    P = off(F, 0, 0, 2.6)
    wall(k, white, P, -4.9, 4.9, -2, 10.6, 0, 3)
    for e in (-1, 1):
        wall(k, white, facing(X + 1.3, zc + e * 4.9, 0, e), -1.3, 1.3, -2, 10.6, 0, 3)
    k.poly(white, P(-4.9, 10.6, 0), P(4.9, 10.6, 0), P(0, 14.0, 0))
    for e in (-1, 1):
        k.add(trim, [P(e * 5.6, 10.3, 0.55), P(0, 14.1, 0.55), P(0, 14.7, 0.55), P(e * 5.6, 10.9, 0.55), P(0, 14.7, -2.6), P(e * 5.6, 10.9, -2.6), P(0, 14.1, 0), P(e * 5.6, 10.3, 0)], [(0, 1, 2, 3), (3, 2, 4, 5), (0, 7, 6, 1)], 20)
        for i in range(7):
            t = (i + 0.5) / 7
            k.box(trim, (0.24, 0.45, 0.5), (e * mix(5.0, 0.4, t), mix(10.3, 13.4, t), 0.25), P)
    lines(P, -4.8, 4.8, 9.0, 10.4)
    arched(k, dark, P, 0, 0.8, 10.0, 3.3, 0.05, 14)
    for q, w, d in ((3.3, 0.7, 0.45), (2.75, 0.55, 0.3), (2.25, 0.5, 0.18)):
        hoop(k, trim, P, 0, 6.7, q, w, 0, d, 14)
    arched(k, trim, P, 0, 6.3, 8.95, 2.25, 0.1, 12)
    for u, h in ((-1.1, 1.3), (0, 1.75), (1.1, 1.3)):
        statue(k, shade, P(u, 6.5, 0.2), h, 0.0, triangles=130)
    k.box(trim, (4.8, 0.45, 0.6), (0, 6.0, 0.25), P)
    k.poly(door, *[P(u, y, 0.1) for u, y in ((-1.7, 0.8), (1.7, 0.8), (1.7, 6.0), (-1.7, 6.0))])
    for u in (-1.1, -0.55, 0.55, 1.1):
        k.box(dark, (0.42, 3.6, 0.06), (u, 1.6, 0.13), P)
    for e in (-1, 1):
        for q in (2.15, 2.65):
            k.box(trim, (0.5, 1.8, 0.5), (e * q, 0.4, 0.3), P)
            k.column(rose_, P, e * q, 0.3, 2.2, 5.9, 0.2, 7)
        for q in (3.35, 4.55):
            k.box(trim, (0.7, 1.9, 0.7), (e * q, 0, 0.45), P)
            k.column(trim, P, e * q, 0.45, 1.9, 5.9, 0.26, 8)
        k.poly(shade, *[P(e * 3.95 + u, y, 0.05) for u, y in ((-0.45, 2.0), (0.45, 2.0), (0.45, 5.6), (-0.45, 5.6))])
        statue(k, trim, P(e * 3.95, 2.2, 0.35), 2.4, 0.0, triangles=200)
        k.box(trim, (2.3, 0.8, 0.95), (e * 3.95, 5.9, 0.45), P)
    for i in range(6):
        k.box(trim, (2 * W + 1.0 - i * 0.3, 0.16, 4.8 - i * 0.42), (0, i * 0.16 - 0.16, 0.9 + (4.8 - i * 0.42) / 2 - 0.6), F)
    return k.node("cathedral-monaco", 6.0, 0.6, 14)


BUILD = {"monaco-palace": palace, "oceano-monaco": oceano, "cathedral-monaco": cathedral}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
