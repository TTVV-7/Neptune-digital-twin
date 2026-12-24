"""Old Lisbon for City Drive, as europe.py: the cathedral (the Sé) and Saint George's castle on its hill.
  python europe_alfama.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, lancet, wall  # noqa: E402
from europe_frankfurt import pitched  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched, hoop, off, rubble  # noqa: E402
from europe_neva import spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing  # noqa: E402


def points(k, m, F, half, y, wide=1.15, gap=0.75, high=1.05, thick=0.7, tip=0.6, d=0.0):
    """Battlements that end in little pyramids, as Portugal's old churches have them."""
    n = max(2, round((2 * half + gap) / (wide + gap)))
    pitch = (2 * half + gap) / n
    w, mid = (pitch - gap) / 2, d - thick / 2
    for i in range(n):
        s = -half + w + i * pitch
        rows = []
        for q, up in ((1, 0), (1, high), (1.16, high), (1.16, high + 0.12), (0.02, high + tip)):
            rows.append([F(s + a * w * q, y + up, mid + b * thick / 2 * q) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))])
        k.grid(m, rows, True, 20)


def rose(k, stone, dark, F, y, r, n=12):
    """A wheel window: rings, spokes and round lights between them."""
    k.poly(dark, *[F(r * math.cos(TAU * i / 28), y + r * math.sin(TAU * i / 28), 0.08) for i in range(28)])
    at = lambda q, t, d: F(q * math.cos(t), y + q * math.sin(t), d)  # noqa: E731
    for a, b, d in ((r + 0.75, r + 0.4, 0.34), (r + 0.42, r, 0.2)):
        k.grid(stone, [[at(q, TAU * i / 28, e) for i in range(28)] for q, e in ((a, 0), (a, d), (b, d), (b, 0))], True, 30)
    k.grid(stone, [[at(q, TAU * i / 14, 0.2) for i in range(14)] for q in (r * 0.3, r * 0.16)], True, 30)
    for i in range(n):
        t, u, w = TAU * i / n, TAU * (i + 0.5) / n, r * 0.045
        c, z = math.cos(t), math.sin(t)
        k.poly(stone, *[F(q * c - e * w * z, y + q * z + e * w * c, 0.18) for q, e in ((r * 0.28, 1), (r * 0.28, -1), (r, -1), (r, 1))])
        k.poly(stone, at(r * 0.84, u - 0.17, 0.17), at(r, u - 0.25, 0.17), at(r, u + 0.25, 0.17), at(r * 0.84, u + 0.17, 0.17))


# ------------------------------------------------------------------------ the cathedral
def se():
    # x west over its little square, z north: two towers ( 47 ... 58 ), the nave behind, the crossing at 0, the cloister at the far end.
    k = Kit()
    rnd = random.Random(7)
    stone, trim, pale = mat("se_stone", 0xCDB78F, 0.95), mat("se_trim", 0xD9C7A3, 0.92), mat("se_pale", 0xDCCDB0, 0.94)
    worn, dusk = mat("se_worn", 0xBDA57C, 0.95), mat("se_dusk", 0xA8946F, 0.95)
    dark, tile, plaster = mat("se_dark", 0x2A2B2E, 0.5, 0.15), mat("se_tile", 0xB4694A, 0.92), mat("se_plaster", 0xE8DFCB, 0.94)
    bronze, wood, garth = mat("se_bronze", 0x5A5A48, 0.5, 0.5), mat("se_wood", 0x4A352A, 0.8), mat("se_garth", 0x8A8D62, 0.97)
    rough = (worn, trim, dusk, pale)
    c = -1.5  # (The middle of the front.)
    T = 28.4  # (Where the towers' battlements begin.)

    def light(F, s, y0, y1, half):
        arched(k, dark, F, s, y0, y1, half, 0.1, 8)
        hoop(k, trim, F, s, y1 - half, half, 0.26, 0, 0.22, 8)
        for e in (-1, 1):
            upright(k, trim, F, s + e * (half + 0.13), y0, y1 - half, 0.26, 0, 0.2)
        ledge(k, trim, F, s - half - 0.35, s + half + 0.35, y0 - 0.22, 0.22, 0, 0.26)

    # ---- the two towers.
    for e in (-1, 1):
        z0, z1 = sorted((c + e * 4.3, c + e * 13.7))
        zm = (z0 + z1) / 2
        cube(k, stone, 47, 58, z0, z1, -4, 18.4, 3)
        cube(k, stone, 47.3, 57.7, z0 + 0.3, z1 - 0.3, 18.4, T, 3)
        for q, (F, half) in enumerate(((facing(58, zm, 1, 0), 4.7), (facing(52.5, zm + e * 4.7, 0, e), 5.5), (facing(47, zm, -1, 0), 4.7), (facing(52.5, zm - e * 4.7, 0, -e), 5.5))):
            low = -4 if q < 2 else 14
            rubble(k, rough, F, -half + 0.2, half - 0.2, low, 18, rnd, 0.34, 0.05, 0.74)
            B = off(F, 0, 0, -0.3)
            rubble(k, rough, B, -half + 0.5, half - 0.5, 18.9, T - 0.8, rnd, 0.3, 0.05, 0.74)
            # Flat piers at the corners, a moulding where the belfry begins and under the battlements.
            for s in (-half + 0.75, half - 0.75):
                upright(k, stone, F, s, low, 18.4, 1.5, 0, 0.42)
                k.poly(stone, F(s - 0.75, 18.4, 0.42), F(s + 0.75, 18.4, 0.42), F(s + 0.75, 19.0, -0.3), F(s - 0.75, 19.0, -0.3))
            ledge(k, trim, F, -half, half, 18.4, 0.4, -0.35, 0.28)
            ledge(k, trim, F, -half + 0.1, half - 0.1, T - 0.5, 0.5, -0.35, 0.12)
            points(k, trim, F, half - 0.1, T, 1.05, 0.72, 1.15, 0.75, 0.7)
            # The belfry's great arched opening, its shafts, the bell.
            arched(k, dark, B, 0, 20.2, 25.0, 1.35, 0.1, 12)
            hoop(k, trim, B, 0, 23.65, 1.35, 0.42, 0.0, 0.34, 12)
            for s in (-1, 1):
                k.column(trim, B, s * 1.55, 0.14, 20.2, 23.6, 0.19, 6)
            ledge(k, trim, B, -2.1, 2.1, 19.85, 0.35, 0, 0.36)
            k.turned(bronze, [(0.8, 21.3), (0.66, 21.5), (0.46, 22.5), (0.1, 22.8)], 10, B(0, 0, 0.05))
            k.pipe(wood, [B(-1.0, 22.9, 0.16), B(1.0, 22.9, 0.16)], 0.1, 4, caps=False)
            # Lower down, a pair of narrow lights under one arch.
            for y in ((11.4,) if q == 0 else (6.4, 11.4) if q == 1 else ()):
                hoop(k, trim, F, 0, y + 2.0, 0.78, 0.26, 0.0, 0.24, 8)
                for s in (-0.42, 0.42):
                    arched(k, dark, F, s, y, y + 2.3, 0.32, 0.1, 8)
                k.column(trim, F, 0, 0.12, y, y + 2.0, 0.1, 6)
                ledge(k, trim, F, -1.05, 1.05, y - 0.25, 0.25, 0, 0.24)

    # ---- between them: the deep porch, a gallery on little arches, the rose under its own great arch, battlements.
    F = facing(56.6, c, 1, 0)
    k.arch(stone, F, -4.35, 4.35, -1.0, 9.6, 0, 3.1, 4.6, -1.0, 3.6, 14, (0.45, 0.22), None, inside=worn)
    for i, (r, d) in enumerate(((2.75, -1.0), (2.4, -1.9), (2.05, -2.7))):
        hoop(k, trim if i % 2 else worn, F, 0, 4.6, r, 0.42, d - 0.9, d, 14)
        for s in (-1, 1):
            k.column(trim, F, s * (r + 0.2), d + 0.14, 0.2, 4.6, 0.17, 6)
            upright(k, stone, F, s * (r + 0.42), 0, 4.6, 0.5, d - 0.9, d - 0.1)
    G = facing(53.0, c, 1, 0)
    wall(k, dusk, G, -3.4, 3.4, -0.5, 8.6, 0, 2.4)
    arched(k, wood, G, 0, 0.0, 5.2, 1.5, 0.1, 12)
    for s in (-0.75, 0, 0.75):
        upright(k, dark, G, s, 0.1, 4.6, 0.06, 0.1, 0.16)
    hoop(k, trim, G, 0, 3.7, 1.5, 0.3, 0, 0.3, 12)
    ledge(k, trim, F, -4.35, 4.35, 9.5, 0.35, -0.2, 0.5)
    for s in spread(-3.9, 3.9, 0.86):
        k.box(trim, (0.3, 0.5, 0.4), (s, 9.0, 0.2), F)
    ledge(k, trim, F, -4.35, 4.35, 10.8, 0.25, 0.1, 0.45)
    for s in spread(-4.1, 4.1, 0.6):
        k.column(trim, F, s, 0.28, 9.85, 10.8, 0.1, 6, cap=False)
    k.poly(dusk, F(-4.35, 9.85, 0.5), F(4.35, 9.85, 0.5), F(4.35, 9.85, -3), F(-4.35, 9.85, -3))
    R, P = facing(54.2, c, 1, 0), facing(55.4, c, 1, 0)
    k.arch(stone, P, -4.35, 4.35, 9.8, 18.6, 0, 3.75, 12.9, 9.8, 1.2, 16, (0.4, 0.2), None, inside=trim)
    wall(k, stone, R, -4.0, 4.0, 9.8, 18.4, 0, 2.4)
    rose(k, trim, dark, R, 13.2, 2.65)
    ledge(k, trim, P, -4.35, 4.35, 18.2, 0.45, -0.4, 0.28)
    points(k, trim, P, 4.25, 18.65, 1.0, 0.68, 1.05, 0.7, 0.6)
    k.poly(dusk, (47, 18.62, c - 4.4), (55.3, 18.62, c - 4.4), (55.3, 18.62, c + 4.4), (47, 18.62, c + 4.4))
    # The steps down to the square.
    for i in range(6):
        k.box(pale, (1.0 + i * 0.75, 0.42, 20 + i * 1.3), (57.6 + (1.0 + i * 0.75) / 2, -0.35 - i * 0.36, c))
    cube(k, pale, 52, 58.2, c - 4.4, c + 4.4, -4, 0.02, 4)

    # ---- the nave between its aisles, all with battlements.
    cube(k, stone, 6, 47.2, c - 13, c + 13, -4, 12.6, 4, False)
    cube(k, stone, 6, 47.2, c - 5, c + 5, 12, 18.0, 4, False)
    slated(k, tile, 6, 47.2, c - 5.3, c + 5.3, 18.1, 20.4)
    for e in (-1, 1):
        F = facing(26.6, c + e * 13, 0, e)
        rubble(k, rough, F, -20, 20, 0 if e > 0 else -3, 11.4, rnd, 0.26, 0.05, 0.8)
        for i in range(7):
            s = -20.6 + i * 41.2 / 6
            k.box(stone, (1.1, 15.4, 0.8), (s, -4, 0.4), F)
            k.poly(stone, F(s - 0.55, 11.4, 0.8), F(s + 0.55, 11.4, 0.8), F(s + 0.55, 12.1, 0), F(s - 0.55, 12.1, 0))
            if i < 6:
                light(F, s + 41.2 / 12, 6.2, 9.6, 0.55)
        ledge(k, trim, F, -20.6, 20.6, 12.2, 0.4, -0.3, 0.24)
        points(k, trim, F, 20.4, 12.6, 1.1, 0.8, 0.95, 0.6, 0.5)
        H = facing(26.6, c + e * 5, 0, e)
        for s in spread(-17, 17, 6.8):
            light(H, s, 14.6, 16.9, 0.5)
        ledge(k, trim, H, -20.6, 20.6, 17.6, 0.4, -0.3, 0.3)
        k.grid(tile, [[(x, y, c + e * q) for x in (6, 16, 26, 36, 47.2)] for y, q in ((11.9, 12.4), (14.0, 5))], angle=20)

    # ---- the crossing: its arms with their own wheel windows, a square lantern cut short by the earthquake.
    cube(k, stone, -7, 7, c - 15, c + 17, -4, 18.6, 4, False)
    for e, z in ((-1, c - 15), (1, c + 17)):
        F = facing(0, z, 0, e)
        rubble(k, rough, F, -6.8, 6.8, 2, 17.6, rnd, 0.28, 0.05, 0.8)
        k.poly(stone, F(-7, 18.5, 0), F(7, 18.5, 0), F(0, 21.5, 0))
        rose(k, trim, dark, F, 13.4, 1.9, 10)
        for s in (-6.4, 6.4):
            k.box(stone, (1.5, 21.4, 1.1), (s, -4, 0.5), F)
            k.poly(stone, F(s - 0.75, 17.4, 1.05), F(s + 0.75, 17.4, 1.05), F(s + 0.75, 18.6, 0), F(s - 0.75, 18.6, 0))
    for z0, z1 in ((c - 15.3, c - 6), (c + 6, c + 17.3)):
        pitched(k, tile, -7.3, 7.3, z0, z1, 18.5, 21.6, along="z")
    cube(k, stone, -6, 6, c - 6, c + 6, 18, 24.2, 3)
    for F in (facing(6, c, 1, 0), facing(-6, c, -1, 0), facing(0, c + 6, 0, 1), facing(0, c - 6, 0, -1)):
        rubble(k, rough, F, -5.8, 5.8, 20, 23.6, rnd, 0.28, 0.05, 0.8)
        for s in (-2.6, 2.6):
            light(F, s, 20.9, 23.2, 0.6)
        ledge(k, trim, F, -6, 6, 23.9, 0.35, -0.3, 0.3)
    k.grid(tile, [[(q * a, y, c + q * b) for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))] for y, q in ((24.2, 6.4), (27.0, 0.02))], True, 20)
    k.pipe(bronze, [(0, 26.9, c), (0, 29.0, c)], 0.07, 4)
    k.pipe(bronze, [(0, 28.3, c - 0.55), (0, 28.3, c + 0.55)], 0.06, 4)

    # ---- the choir, and the ring of chapels round it with tall pointed lights.
    a0, a1 = math.pi / 2, math.pi * 1.5
    cube(k, pale, -22, -6.5, c - 6.5, c + 6.5, 8, 15.4, 4, False)
    k.turned(pale, [(6.5, 8), (6.5, 11.7), (6.5, 15.4)], 12, (-22, 0, c), a0=a0, a1=a1, angle=20)
    slated(k, tile, -22, -6, c - 6.9, c + 6.9, 15.4, 18.0)
    k.turned(tile, [(6.95, 15.4), (0.02, 18.0)], 12, (-22, 0, c), a0=a0, a1=a1, angle=20)
    for e in (-1, 1):
        F = facing(-14, c + e * 6.5, 0, e)
        for s in (-5, 0, 5):
            light(F, s, 10.8, 13.8, 0.7)
        cube(k, stone, -22, -6.8, *sorted((c + e * 6.4, c + e * 14.5)), -4, 9.6, 4)
        F = facing(-14, c + e * 14.5, 0, e)
        for s in (-3.8, 3.8):
            lancet(k, trim, dark, F, s, 3.4, 7.6, 0.8, 0.08, 0.2)
        for s in (-7.4, 0, 7.4):
            k.box(stone, (1.1, 12.4, 1.1), (s, -4, 0.55), F)
        ledge(k, trim, F, -7.6, 7.6, 9.3, 0.4, -0.3, 0.3)
    k.turned(stone, [(14.5, y) for y in (-4, 0, 3.2, 6.4, 9.6)], 18, (-22, 0, c), a0=a0, a1=a1, angle=5)
    k.turned(dusk, [(14.5, 9.62), (6.4, 11.0)], 18, (-22, 0, c), a0=a0, a1=a1, angle=20)
    k.turned(trim, [(14.5, 9.2), (14.85, 9.4), (14.85, 9.8), (14.3, 9.9)], 18, (-22, 0, c), a0=a0, a1=a1, angle=20)
    for i in range(9):
        lancet(k, trim, dark, around(a0 + math.pi * (i + 0.5) / 9, 14.5 * math.cos(math.pi / 36), 0, -22, c), 0, 3.4, 7.6, 0.75, 0.1, 0.2)
        F = around(a0 + math.pi * i / 9, 14.5, 0, -22, c)
        k.box(stone, (0.9, 12.6, 1.4), (0, -4, 0.4), F)

    # ---- the cloister beyond: four walks under tiles round a garth.
    x0, x1, z0, z1, w0 = -60.4, -37.2, -19.5, 23.0, 5.2
    xm, zm, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    for F, half in ((facing(x0, zm, -1, 0), hz), (facing(xm, z1, 0, 1), hx), (facing(xm, z0, 0, -1), hx), (facing(x1, zm, 1, 0), hz)):
        wall(k, stone, F, -half, half, -4, 7.4, 0, 4)
        rubble(k, rough, F, -half, half, -1, 6.6, rnd, 0.22, 0.05, 0.8)
        ledge(k, trim, F, -half, half, 7.2, 0.35, -0.3, 0.3)
        for s in spread(-half + 0.6, half - 0.6, 5.4):
            k.box(stone, (0.9, 10.0, 0.8), (s, -4, 0.4), F)
        for s in spread(-half + 3.3, half - 3.3, 5.4):
            pane(k, trim, dark, F, s, 2.6, 0.55, 1.9, 0.2, 0.06, False)
    k.poly(garth, (x0, 0.1, z0), (x1, 0.1, z0), (x1, 0.1, z1), (x0, 0.1, z1))
    for G, half in ((facing(x0 + w0, zm, 1, 0), hz - w0), (facing(x1 - w0, zm, -1, 0), hz - w0), (facing(xm, z0 + w0, 0, 1), hx - w0), (facing(xm, z1 - w0, 0, -1), hx - w0)):
        n = max(2, round(2 * half / 4.6))
        w = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * w
            k.arch(stone, G, s - w / 2, s + w / 2, 0, 6.6, s, w * 0.36, 3.4, 0.6, 0.8, 8, (0.16, 0.1), None, rise=1.3)
            k.pipe(trim, [G(s, 0.6, -0.4), G(s, 4.2, -0.4)], 0.12, 5, caps=False)
    k.grid(tile, [[(x0, 8.6, z0), (x1, 8.6, z0), (x1, 8.6, z1), (x0, 8.6, z1)], [(x0 + w0, 6.5, z0 + w0), (x1 - w0, 6.5, z0 + w0), (x1 - w0, 6.5, z1 - w0), (x0 + w0, 6.5, z1 - w0)]], True, 20)

    # ---- a low range of chapels along the north, the sacristy (plastered, three floors) on the south.
    cube(k, pale, -34, 30, c + 15.0, 24.0, -2, 7.2, 4, False)
    pitched(k, tile, -34.4, 30.4, c + 14.4, 24.6, 7.2, 9.6)
    for x, e in ((30, 1), (-34, -1)):
        F = facing(x, (c + 39) / 2, e, 0)
        k.poly(pale, F(-5.2, 7.1, 0), F(5.2, 7.1, 0), F(0, 9.5, 0))
    F = facing(-2, 24.0, 0, 1)
    for s in spread(-29, 29, 5.6):
        pane(k, trim, dark, F, s, 2.9, 0.75, 2.4, 0.24, 0.06)
    ledge(k, trim, F, -32, 32, 6.9, 0.35, -0.3, 0.35)
    cube(k, plaster, 14.4, 36.3, -20.8, c - 12.6, -4, 12.2, 4, False)
    slated(k, tile, 14.0, 36.7, -21.3, c - 12.2, 12.2, 14.4, 4)
    for F, half in ((facing(25.3, -20.8, 0, -1), 10.9), (facing(36.3, -17.4, 1, 0), 3.4), (facing(14.4, -17.4, -1, 0), 3.4)):
        for y, h in ((-1.6, 2.2), (3.0, 2.6), (7.8, 2.4)):
            for s in spread(-half + 1.8, half - 1.8, 3.1):
                pane(k, trim, dark, F, s, y, 0.62, h, 0.24, 0.06)
        ledge(k, trim, F, -half, half, 11.7, 0.5, -0.3, 0.45)
        for s in (-half + 0.35, half - 0.35):
            upright(k, trim, F, s, -4, 11.7, 0.7, 0, 0.12)
    return k.node("se-lisboa", reach=7.0, floor=0.42)


# ------------------------------------------------------------------------ the castle
def castle():
    # x east, z south; 0 is the yard's level: the ring of walls with its towers, the wall across the yard, the low outer wall.
    k = Kit()
    rnd = random.Random(11)
    stone, warm, pale = mat("cj_stone", 0xB5A88E, 0.96), mat("cj_warm", 0xC2AE8A, 0.96), mat("cj_pale", 0xCBBFA6, 0.95)
    dusk, walk = mat("cj_dusk", 0x978B74, 0.96), mat("cj_walk", 0xA79A80, 0.97)
    dark, white = mat("cj_dark", 0x2B2824, 0.8), mat("cj_white", 0xE6E4DC, 0.8)
    green, red, gold, pole = mat("cj_green", 0x1C6B43, 0.8), mat("cj_red", 0xC22A2E, 0.8), mat("cj_gold", 0xE4BE3C, 0.7), mat("cj_pole", 0xD6D6D2, 0.5, 0.3)
    rough = (warm, pale, dusk, warm)

    def curtain(a, b, top, y0=-9.0, thick=2.4, gate=None, share=0.32):
        """A wall from a to b, its outside on the left as one goes: the walk along it, a parapet with broad teeth."""
        dx, dz = b[0] - a[0], b[1] - a[1]
        half = math.hypot(dx, dz) / 2
        nx, nz = dz / half / 2, -dx / half / 2
        cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        F, G = facing(cx + nx * thick / 2, cz + nz * thick / 2, nx, nz), facing(cx - nx * thick / 2, cz - nz * thick / 2, -nx, -nz)
        for H, low, e in ((F, y0, 1), (G, 0.0, -1)):
            if gate is None:
                wall(k, stone, H, -half, half, low, top, 0, 3)
                rubble(k, rough, H, -half, half, max(low, -5), top - 0.3, rnd, share, 0.05, 0.72)
            else:
                s, w, _ = gate
                for s0, s1 in ((-half, e * s - w - 1.2), (e * s + w + 1.2, half)):
                    if s1 - s0 > 0.3:
                        wall(k, stone, H, s0, s1, low, top, 0, 3)
                        rubble(k, rough, H, s0, s1, max(low, -5), top - 0.3, rnd, share, 0.05, 0.72)
                if low < 0:
                    wall(k, stone, H, e * s - w - 1.2, e * s + w + 1.2, low, 0, 0, 3)
        if gate:
            s, w, h = gate
            k.arch(stone, F, s - w - 1.2, s + w + 1.2, 0, top, s, w, h - w, 0, thick, 10, (0.45, 0.14), None, rear=True, inside=dusk)
        k.poly(walk, F(-half, top, 0), F(half, top, 0), F(half, top, -thick), F(-half, top, -thick))
        k.grid(stone, [[F(s, y, d) for s in (-half, 0, half)] for y, d in ((top - 0.02, 0), (top + 0.95, 0), (top + 0.95, -0.6), (top, -0.6))], angle=20)
        m = max(1, round(2 * half / 2.5))
        for i in range(m):
            k.box(pale if i % 5 == 2 else stone, (1.5, 0.95, 0.6), (mix(-half, half, (i + 0.5) / m), top + 0.95, -0.3), F)

    def keep(x0, x1, z0, z1, top, y0=-9.0, lit=False):
        """A tower: plain rough walls, its corners of bigger stones, teeth all round."""
        cube(k, stone, x0, x1, z0, z1, y0, top, 3)
        xm, zm, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
        k.poly(walk, (x0, top + 0.05, z0), (x1, top + 0.05, z0), (x1, top + 0.05, z1), (x0, top + 0.05, z1))
        for F, half in ((facing(x1, zm, 1, 0), hz), (facing(x0, zm, -1, 0), hz), (facing(xm, z1, 0, 1), hx), (facing(xm, z0, 0, -1), hx)):
            rubble(k, rough, F, -half + 0.5, half - 0.5, max(y0, -5), top - 0.2, rnd, 0.34, 0.05, 0.72)
            for e in (-1, 1):
                for j in range(int((top + 4) / 0.95)):
                    w = 1.15 if j % 2 else 0.7
                    s, y = e * (half - w / 2), -4 + j * 0.95
                    k.poly(pale, F(s - w / 2, y, 0.08), F(s + w / 2, y, 0.08), F(s + w / 2, y + 0.86, 0.08), F(s - w / 2, y + 0.86, 0.08))
            k.grid(stone, [[F(s, y, d) for s in (-half, 0, half)] for y, d in ((top - 0.02, 0), (top + 0.9, 0), (top + 0.9, -0.55), (top, -0.55))], angle=20)
            m = max(2, round((2 * half + 0.9) / 2.3))
            w = (2 * half + 0.9) / m - 0.9
            for i in range(m):
                k.box(pale if i % 4 == 1 else stone, (w, 1.0, 0.55), (-half + w / 2 + i * (w + 0.9), top + 0.9, -0.28), F)
            if lit:
                pane(k, pale, dark, F, 0, top - 5.6, 0.5, 1.7, 0.24, 0.1, False)
            else:
                k.poly(dark, F(-0.12, top - 5.4, 0.12), F(0.12, top - 5.4, 0.12), F(0.12, top - 3.6, 0.12), F(-0.12, top - 3.6, 0.12))

    # ---- the towers ( as the open map has them ).
    keep(25.7, 34.0, 18.0, 27.0, 19.5, lit=True)
    keep(-6.7, 3.6, 24.6, 33.2, 18.6, lit=True)
    keep(-39.6, -30.6, 22.4, 31.8, 17.8, lit=True)
    keep(-19.4, -12.0, -43.0, -35.6, 15.6)
    keep(2.2, 9.6, -41.6, -34.0, 16.4)
    keep(29.2, 36.6, -35.2, -26.0, 16.8)
    keep(27.4, 34.2, -10.5, -1.4, 16.2)
    keep(-3.4, 3.2, -18.4, -11.8, 17.2, 0, lit=True)
    keep(-36.8, -31.4, -8.4, -2.6, 13.6)
    keep(-33.4, -28.2, -27.0, -21.4, 13.6)

    # ---- the walls between them, going round with the outside on the left.
    H = 10.2
    ring = [(-34.0, 24.0), (-33.0, -5.5), (-29.6, -24.0), (-16.0, -39.0), (6.0, -37.0), (32.6, -29.0), (30.6, -6.0), (30.6, 22.0), (1.0, 25.6), (-35.0, 25.6)]
    for i, (a, b) in enumerate(zip(ring, ring[1:])):
        curtain(a, b, H, gate=(-2.0, 1.6, 4.6) if i == 7 else None)
    curtain((-9.4, 13.4), (2.4, -35.0), 9.0, 0, 2.0, gate=(4.0, 1.3, 3.4))
    curtain((6.6, 23.0), (6.6, 13.6), 9.0, 0, 1.8)
    curtain((6.6, 13.6), (-9.4, 13.0), 9.0, 0, 1.8)
    # The low outer wall, east and south, a gate in it before the inner one.
    low = [(37.4, -27.0), (38.2, 7.6), (40.0, 29.6), (23.5, 32.0), (3.2, 34.9), (-6.7, 35.4), (-31.0, 32.2)]
    for i, (a, b) in enumerate(zip(low, low[1:])):
        curtain(a, b, 4.4, thick=1.3, gate=(-3.0, 1.6, 3.4) if i == 3 else None)
    # ---- the yard: stairs up to the walk, the cistern's well, a few footings of old rooms.
    for F in (facing(27.8, 8.0, -1, 0), facing(-30.6, 6.0, 1, 0), facing(14.0, -32.0, 0, 1)):
        for i in range(14):
            k.box(pale, (0.62, H * (i + 1) / 14, 1.5), ((i - 7) * 0.6, 0, 0.7), F)
    k.turned(pale, [(1.3, 0), (1.3, 1.0), (0.95, 1.0), (0.95, 0.2)], 14, (16, 0, -10), angle=25)
    k.turned(dark, [(0.95, 0.3), (0.01, 0.3)], 14, (16, 0, -10))
    for x0, x1, z0, z1 in ((12, 22, 2, 2.7), (12, 12.7, 2, 9), (21.3, 22, 2, 9), (-24, -16, -14, -13.3), (-24, -23.3, -14, -6)):
        cube(k, stone, x0, x1, z0, z1, 0, 0.8, 4)
    # ---- the flags: the country's over the keep, the city's black and white over another.
    for x, z, top, city in ((29.8, 22.5, 19.5, False), (-1.6, 29, 18.6, True)):
        k.pipe(pole, [(x, top, z), (x, top + 8.5, z)], 0.09, 5)
        y0, y1 = top + 5.8, top + 8.3

        def cloth(m, u0, u1, v0, v1):
            rows = [[(x + 0.1 + mix(u0, u1, i / 4) * 3.6, mix(y0, y1, v), z + 0.32 * math.sin(mix(u0, u1, i / 4) * 6.5) * mix(u0, u1, i / 4)) for i in range(5)] for v in (v0, v1)]
            k.grid(m, rows)
            k.grid(m, [list(reversed(r)) for r in rows])

        if city:
            for i in range(4):
                for j in range(2):
                    cloth(dark if (i + j) % 2 else white, i / 4, (i + 1) / 4, j / 2, (j + 1) / 2)
        else:
            cloth(green, 0, 0.4, 0, 1)
            cloth(red, 0.4, 1, 0, 1)
            for e in (-1, 1):
                k.poly(gold, *[(x + 1.54 + 0.5 * math.cos(TAU * i / 12) * e, (y0 + y1) / 2 + 0.5 * math.sin(TAU * i / 12), z + 0.07 + e * 0.07) for i in range(12)])
    return k.node("castelo-sao-jorge", reach=8.0, floor=0.42)


BUILD = {"se-lisboa": se, "castelo-sao-jorge": castle}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
