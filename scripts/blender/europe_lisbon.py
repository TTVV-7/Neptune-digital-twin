"""Belém for City Drive, as europe.py: the Jerónimos monastery and the Monument to the Discoveries.
  python europe_lisbon.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def spire(k, m, x, z, y, w=0.9, tall=3.6, turn=math.pi / 4):
    """A buttress's end: a little shaft, a collar and a leafy point."""
    r = w * 0.7
    k.turned(m, [(r, y), (r, y + tall * 0.32), (r * 1.3, y + tall * 0.36), (r * 0.85, y + tall * 0.44), (r * 0.52, y + tall * 0.66), (r * 0.72, y + tall * 0.68), (r * 0.34, y + tall * 0.72), (0.07, y + tall * 0.94), (0.2, y + tall * 0.96), (0.02, y + tall)], 4, (x, 0, z), turn=turn, angle=20)


def lace(k, m, F, s0, s1, y, h=1.5, d=0.0, step=1.0):
    """The monastery's parapet: a twisted rope, a row of pierced leaves, the points along its top."""
    ledge(k, m, F, s0, s1, y, 0.35, d - 0.25, d + 0.12)
    ledge(k, m, F, s0, s1, y + h * 0.66, 0.2, d - 0.2, d + 0.06)
    n = max(1, round((s1 - s0) / step))
    w = (s1 - s0) / n
    for i in range(n):
        s = s0 + w * (i + 0.5)
        k.poly(m, F(s - w * 0.36, y + 0.35, d - 0.06), F(s - w * 0.1, y + 0.35, d - 0.06), F(s + w * 0.36, y + h * 0.68, d - 0.06), F(s + w * 0.1, y + h * 0.68, d - 0.06))
        k.poly(m, F(s + w * 0.36, y + 0.35, d - 0.03), F(s + w * 0.1, y + 0.35, d - 0.03), F(s - w * 0.36, y + h * 0.68, d - 0.03), F(s - w * 0.1, y + h * 0.68, d - 0.03))
        k.add(m, [F(s - w * 0.32, y + h * 0.78, d + 0.02), F(s + w * 0.32, y + h * 0.78, d + 0.02), F(s, y + h * 1.12, d - 0.06), F(s - w * 0.32, y + h * 0.78, d - 0.16), F(s + w * 0.32, y + h * 0.78, d - 0.16)], [(0, 1, 2), (3, 4, 2)], 20)


def rich(k, trim, dark, F, s, y0, y1, half, bars=1, rows=3, rim=0.9):
    """A tall round-headed window set in rings of carving."""
    for i, (a, d) in enumerate(((rim, 0.1), (rim * 0.62, 0.2), (rim * 0.26, 0.3))):
        for e in (-1, 1):
            upright(k, trim, F, s + e * (half + a), y0 - 0.2, y1 - half, 0.2 if i else 0.3, 0, d + 0.1)
        hoop(k, trim, F, s, y1 - half, half + a - 0.12, 0.24 if i else 0.34, 0, d + 0.1, 12)
    k.box(trim, (2 * half + 2 * rim + 0.5, 0.35, 0.6), (s, y0 - 0.5, 0.2), F)
    arched(k, dark, F, s, y0, y1, half, 0.06, 12)
    for i in range(1, bars + 1):
        q = s - half + 2 * half * i / (bars + 1)
        k.poly(trim, F(q - 0.06, y0, 0.11), F(q + 0.06, y0, 0.11), F(q + 0.06, y1 - half * 0.6, 0.11), F(q - 0.06, y1 - half * 0.6, 0.11))
    for i in range(1, rows + 1):
        y = mix(y0, y1 - half, i / (rows + 1))
        k.poly(trim, F(s - half, y - 0.05, 0.1), F(s + half, y - 0.05, 0.1), F(s + half, y + 0.05, 0.1), F(s - half, y + 0.05, 0.1))


def niche(k, m, F, s, y, d, tall=2.1, tri=110):
    """A saint on a bracket under a canopy."""
    k.box(m, (0.5, 0.7, 0.5), (s, y - 0.7, d), F, 1.7)
    x, _, z = F(s, 0, d + 0.12)
    statue(k, m, (x, y, z), tall, triangles=tri)
    x, _, z = F(s, 0, d)
    k.turned(m, [(0.62, y + tall + 0.15), (0.66, y + tall + 0.7), (0.4, y + tall + 0.95), (0.3, y + tall + 1.7), (0.04, y + tall + 2.7)], 6, (x, 0, z), angle=20)


# ------------------------------------------------------------------------ the Jerónimos monastery
def jeronimos():
    # x east-north-east along the street, z to the gardens and the river. The church round 0, the long wing to -246.
    k = Kit()
    stone, trim, old = mat("jr_stone", 0xDDD0B6, 0.93), mat("jr_trim", 0xE9DEC8, 0.9), mat("jr_old", 0xB8AB93, 0.95)
    tile, dark, door = mat("jr_tile", 0xB56A45, 0.92), mat("jr_dark", 0x33383A, 0.4, 0.2), mat("jr_door", 0x6E3A2C, 0.8)
    face, hand, floor = mat("jr_face", 0xEFE6D2, 0.7), mat("jr_hand", 0x2A2A28, 0.6), mat("jr_floor", 0xCFC3AA, 0.95)
    lawn = mat("jr_lawn", 0x6E8B45, 0.98)
    S = lambda x, z: facing(x, z, 0, 1)  # noqa: E731   (s runs to -x)

    # ---- the church: its nave wall to the south, the portal in the middle of it.
    H = 26.4
    F = S(0, 13.2)
    wall(k, stone, F, -4.6, 35.2, 0, H, 0, 4)
    k.box(trim, (39.8, 1.4, 0.5), (15.3, 0, 0.1), F)
    for y, d in ((12.6, 0.28), (13.1, 0.42), (24.2, 0.26)):
        ledge(k, trim, F, -4.6, 35.2, y, 0.36, 0, d)
    k.cornice(trim, F, -4.6, 35.2, [(0, H - 0.9), (0.3, H - 0.7), (0.3, H - 0.3), (0.7, H), (0.7, H + 0.3), (0, H + 0.4)])
    lace(k, trim, F, -4.6, 35.2, H + 0.3, 1.9, 0.45, 1.15)
    for x, y0, y1, half, rim in ((-29.6, 4.6, 9.4, 0.8, 0.55), (-29.6, 14.6, 19.6, 0.75, 0.6)):
        rich(k, trim, dark, F, -x, y0, y1, half, 1, 2, rim)
    for x in (-18.7, 1.6):
        rich(k, trim, dark, F, -x, 7.2, 21.6, 1.15, 2, 6, 1.0)
    for x in (-24.2, -13.7, -2.5):
        X, _, Z = F(-x, 0, 0.35)
        k.turned(stone, [(1.05, 0), (1.05, 1.4), (0.85, 1.6), (0.85, 12.4), (1.1, 12.7), (1.1, 13.3), (0.72, 13.6), (0.72, 24.2), (0.95, 24.5), (0.95, H + 0.4), (0.7, H + 0.6)], 8, (X, 0, Z), angle=20)
        spire(k, trim, X, Z, H + 0.5, 1.1, 5.2)
    for x in (-34.4, -29.3, -18.7, 1.6):
        X, _, Z = F(-x, 0, 0.45)
        spire(k, trim, X, Z, H + 1.6, 0.8, 3.4)
    # The south portal, thirty-two metres of it: two doors under one round arch, the Madonna's window over it, saints up its piers.
    p, D = 8.1, 1.5
    G = lambda s, y, d=0.0: F(p + s, y, d + D)  # noqa: E731
    k.arch(trim, G, -4.4, 4.4, 0, 13.4, 0, 3.1, 6.6, None, 2.2, 12, (0.35, 0.25), None, False, None)
    for e in (-1, 1):
        k.grid(trim, [[G(e * 4.4, y, 0), G(e * 4.4, y, -D)] for y in (0, 13.4)], angle=20)
    for r, d in ((3.55, 0.16), (4.0, 0.3)):
        hoop(k, trim, G, 0, 6.6, r, 0.22, 0, d, 12)
    arched(k, stone, G, 0, 0, 9.7, 3.1, -1.75, 12)
    for e in (-1, 1):
        k.poly(door, *[G(e * 1.55 + a, y, -1.68) for a, y in ((-1.2, 0.2), (1.2, 0.2), (1.2, 5.2), (0.75, 5.75), (0, 6.0), (-0.75, 5.75), (-1.2, 5.2))])
        for a in (-0.4, 0.4):
            upright(k, trim, G, e * 1.55 + a * 3.4, 0.2, 5.4, 0.2, -1.75, -1.5)
        k.box(trim, (1.6, 1.7, 0.2), (e * 1.15, 6.7, -1.7), G)
    niche(k, trim, G, 0, 2.4, -1.35, 2.2, 160)
    k.box(trim, (0.55, 2.4, 0.5), (0, 0, -1.4), G)
    ledge(k, trim, G, -4.4, 4.4, 13.2, 0.4, -D, 0.35)
    # (Over the arch: a slab of canopies, the window with the Madonna before it, the archangel on top.)
    k.arch(trim, lambda s, y, d=0.0: G(s, y, d - 0.7), -3.3, 3.3, 13.4, 23.6, 0, 1.25, 18.8, 14.4, 0.7, 10, (0.4, 0.3), dark)
    for e in (-1, 1):
        k.grid(trim, [[G(e * 3.3, y, -0.7), G(e * 3.3, y, -D)] for y in (13.4, 23.6)], angle=20)
    niche(k, trim, G, 0, 14.9, -0.5, 2.7, 190)
    for i in range(9):
        a = math.pi * (i + 0.5) / 9
        k.ball(trim, 0.24, G(2.1 * math.cos(a), 18.8 + 2.1 * math.sin(a), -0.6), (1, 1, 1), 5, 3)
    ledge(k, trim, G, -3.5, 3.5, 23.4, 0.45, -D, -0.4)
    k.box(trim, (2.6, 3.6, 1.6), (0, 23.8, -0.6), G, 0.72)
    X, _, Z = G(0, 0, -0.6)
    k.turned(trim, [(1.15, 27.2), (1.3, 27.6), (0.85, 28.2), (0.7, 29.4), (0.95, 29.7), (0.5, 30.0), (0.45, 30.6)], 6, (X, 0, Z), angle=20)
    statue(k, trim, (X, 30.6, Z), 2.3, wings=True, triangles=170)
    for e in (-1, 1):
        for s, w, top, saints, d in ((4.9, 1.35, 24.5, (3.6, 8.2, 13.6, 18.4), 0.3), (3.0, 0.8, 26.4, (15.6,), -0.4), (6.1, 0.95, 20.5, (5.6, 10.6, 15.6), -0.5)):
            k.box(trim, (w, top * 0.52, w), (e * s, 0, d - 0.2), G)
            k.box(trim, (w * 0.78, top * 0.48, w * 0.78), (e * s, top * 0.52, d - 0.2), G)
            for y in (1.2, top * 0.26, top * 0.52, top * 0.78):
                k.box(trim, (w * 1.2, 0.35, w * 1.2), (e * s, y, d - 0.2), G)
            X, _, Z = G(e * s, 0, d - 0.2)
            spire(k, trim, X, Z, top, w * 0.9, 4.6)
            for y in saints:
                niche(k, trim, G, e * s, y, d + w * 0.5, 1.75, 90)
    # The back of the nave, its roof.
    N = facing(0, -14.8, 0, -1)
    wall(k, stone, N, -35.2, 4.5, 0, H, 0, 5)
    for x in spread(-34, 4, 7.5):
        pane(k, trim, dark, N, x, 14.5, 1.0, 7.0, 0.3)
    k.poly(old, (-35.2, H + 0.3, 13.2), (4.5, H + 0.3, 13.2), (4.5, H + 0.3, -14.8), (-35.2, H + 0.3, -14.8))
    slated(k, tile, -35, 4.5, -13.6, 12, H + 0.4, H + 3.6)
    # ---- the choir's end: the tall square crossing, the chapel before it, the plain chancel with its round corners.
    cube(k, stone, 4.5, 29.4, -18.6, 15.6, 0, 28.4, 4.5, False)
    for name, W, half in onto(4.5, 29.4, -18.6, 15.6):
        k.cornice(trim, W, -half, half, [(0, 27.2), (0.35, 27.5), (0.35, 28.0), (0.9, 28.4), (0.9, 28.8), (0, 28.9)])
        for e in (-1, 1):
            upright(k, trim, W, e * (half - 0.6), 0, 27.4, 1.2, 0, 0.35)
        ledge(k, trim, W, -half, half, 13.0, 0.4, 0, 0.3)
        if name in "SN":
            pane(k, trim, dark, W, -6 if name == "S" else 0, 20.0, 0.75, 3.0, 0.25)
    slated(k, tile, 3.6, 30.3, -19.5, 16.5, 28.8, 34.2, 11, "z")
    cube(k, stone, 9.8, 24.0, 15.4, 25.8, 0, 17.4, 4, False)
    for name, W, half in onto(9.8, 24.0, 15.4, 25.8):
        if name == "N":
            continue
        k.cornice(trim, W, -half, half, [(0, 16.3), (0.3, 16.6), (0.3, 17.0), (0.75, 17.4), (0.75, 17.7), (0, 17.8)])
        for e in (-1, 1):
            upright(k, trim, W, e * (half - 0.45), 0, 16.4, 0.9, 0, 0.28)
        k.box(trim, (2 * half + 0.6, 1.2, 0.4), (0, 0, 0.1), W)
        if name == "S":
            k.poly(dark, *disc(W, 1.25, 0.08, 0, 11.6, 16))
            k.grid(trim, [disc(W, q, d, 0, 11.6, 16) for q, d in ((1.25, 0.05), (1.3, 0.3), (1.75, 0.3), (1.8, 0))], True, 30)
    slated(k, tile, 9.1, 24.7, 14.6, 26.5, 17.7, 21.4, 5.6, "x")
    cube(k, stone, 29.2, 48.6, -11.3, 5.8, 0, 21.6, 4.5, False)
    for name, W, half in onto(29.2, 48.6, -11.3, 5.8):
        if name == "W":
            continue
        k.cornice(trim, W, -half, half, [(0, 20.6), (0.3, 20.9), (0.3, 21.2), (0.7, 21.6), (0.7, 21.9), (0, 22)])
        for s in spread(-half, half, 6.2):
            for y, h in ((5.2, 2.0), (13.4, 2.6)):
                pane(k, trim, dark, W, s, y, 0.7, h, 0.28)
    slated(k, tile, 28.6, 49.2, -12, 6.5, 21.9, 25.0, 5, "x")
    for z in (-10.8, 5.3):
        k.turned(stone, [(1.9, 0), (1.9, 22), (2.2, 22.3), (2.2, 22.8), (1.7, 23), (1.5, 24.2), (0.9, 25.2), (0.1, 25.8)], 12, (47.9, 0, z))
    # ---- the west end: the tower with its mitre, the low stump of its fellow, the wall between.
    T = 28.6
    cube(k, stone, -46.1, -35.0, 3.9, 15.1, 0, T, 4)
    for name, W, half in onto(-46.1, -35.0, 3.9, 15.1):
        for y in (12.6, 24.2):
            ledge(k, trim, W, -half, half, y, 0.45, 0, 0.32)
        for e in (-1, 1):
            upright(k, trim, W, e * (half - 0.7), 0, T - 1, 1.4, 0, 0.4)
        k.cornice(trim, W, -half, half, [(0, T - 1), (0.35, T - 0.7), (0.35, T - 0.3), (0.8, T), (0.8, T + 0.3), (0, T + 0.4)])
        lace(k, trim, W, -half - 0.4, half + 0.4, T + 0.3, 1.7, 0.45, 1.2)
        if name in "SW":
            rich(k, trim, dark, W, 0, 4.2, 9.6, 1.05, 1, 2, 0.7)
            rich(k, trim, dark, W, 0, 14.4, 21.4, 1.15, 1, 3, 1.1)
    for x in (-46.1, -35.0):
        for z in (3.9, 15.1):
            spire(k, trim, x, z, T + 0.2, 1.5, 5.6)
    cx, cz, r = -40.55, 9.5, 4.7
    k.turned(stone, [(r, T), (r, T + 5), (r, T + 10.6)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    apo = r * math.cos(TAU / 16)
    for i in range(8):
        a = TAU * i / 8
        W = facing(cx + math.cos(a) * apo, cz + math.sin(a) * apo, math.cos(a), math.sin(a))
        rich(k, trim, dark, W, 0, T + 1.6, T + 6.4, 0.85, 0, 0, 0.45)
        if i % 2 == 0:
            clockface(k, face, trim, hand, W, T + 8.6, 0.85, 0.1)
        a += TAU / 16
        x, z = cx + math.cos(a) * (r + 0.25), cz + math.sin(a) * (r + 0.25)
        k.box(trim, (0.85, 10.6, 0.85), (x, T, z))
        spire(k, trim, x, z, T + 10.6, 0.9, 3.8)
    k.turned(trim, [(r, T + 10.2), (r + 0.55, T + 10.7), (r + 0.55, T + 11.3), (r - 0.2, T + 11.5)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    dome = [(4.0, 11.4), (4.35, 12.4), (4.45, 13.6), (4.2, 15.0), (3.6, 16.3), (2.7, 17.5), (1.7, 18.3), (1.0, 18.7)]
    k.turned(stone, [(q, T + y) for q, y in dome], 16, (cx, 0, cz), turn=TAU / 32)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(trim, [(cx + math.cos(a) * (q + 0.05), T + y, cz + math.sin(a) * (q + 0.05)) for q, y in dome], 0.24, 5)
    for y, q in ((13.6, 4.5), (16.3, 3.65)):
        k.turned(trim, [(q - 0.1, T + y - 0.2), (q + 0.2, T + y), (q - 0.1, T + y + 0.2)], 16, (cx, 0, cz), turn=TAU / 32)
    k.turned(trim, [(1.0, T + 18.5), (1.25, T + 18.9), (0.75, T + 19.2), (0.75, T + 20.6), (1.0, T + 20.9), (0.6, T + 21.5), (0.12, T + 22.4)], 8, (cx, 0, cz), angle=25)
    k.box(hand, (0.12, 1.9, 0.12), (cx, T + 22.3, cz))
    k.box(hand, (0.9, 0.12, 0.12), (cx, T + 23.4, cz))
    cube(k, stone, -46.4, -35.0, -14.5, -4.5, 0, 20.4, 4.5, False)
    slated(k, tile, -47, -34.6, -15.2, -4, 20.4, 23.6, 4, "x")
    cube(k, stone, -45.0, -35.0, -4.6, 4.0, 0, 25.4, 4.5)
    lace(k, trim, facing(-45, -0.3, -1, 0), -4.2, 4.2, 25.4, 1.7, 0.1, 1.2)

    # ---- the long wing: twenty-two bays, buttresses between them; windows with rust-red shutters over the old arcade.
    L, z0, z1 = 17.4, -4.0, 7.4
    F = S(0, z1)

    def bays(x0, x1, n):
        w = (x1 - x0) / n
        wall(k, stone, F, -x1, -x0, 8.0, L, 0, w / 2)
        for y, d in ((8.1, 0.4), (14.9, 0.2)):
            ledge(k, trim, F, -x1, -x0, y, 0.35, 0, d)
        k.cornice(trim, F, -x1, -x0, [(0, L - 0.7), (0.25, L - 0.5), (0.25, L - 0.2), (0.55, L), (0.55, L + 0.2), (0, L + 0.3)])
        lace(k, trim, F, -x1, -x0, L + 0.2, 1.4, 0.35, 0.95)
        for i in range(n):
            s = -(x0 + w * (i + 0.5))
            # The arcade, closed with glass between its two stone stems.
            k.arch(stone, F, s - w / 2, s + w / 2, 0, 8.0, s, 2.05, 4.9, 0.7, 0.75, 8, (0.3, 0.14), dark, False, trim, 0.92)
            for e in (-0.33, 0.33):
                k.box(trim, (0.16, 4.7, 0.2), (s + e * 2.05, 0.7, -0.55), F)
            for e in (-0.66, 0, 0.66):
                k.pipe(trim, [F(s + e * 2.05 - 0.68, 5.0, -0.5), F(s + e * 2.05, 5.75, -0.5), F(s + e * 2.05 + 0.68, 5.0, -0.5)], 0.09, 4, caps=False)
            for e in (-1, 1):
                k.ball(trim, 0.34, F(s + e * 0.68, 6.05, -0.5), (1, 1, 0.3), 6, 3)
            # The window over it.
            arched(k, trim, F, s, 9.9, 14.35, 1.15, 0.12, 10)
            hoop(k, trim, F, s, 13.2, 1.15, 0.3, 0.05, 0.34, 9)
            for e in (-1, 1):
                upright(k, trim, F, s + e * 1.3, 9.6, 13.2, 0.3, 0.05, 0.34)
            k.box(trim, (3.1, 0.3, 0.45), (s, 9.5, 0.15), F)
            arched(k, door, F, s, 10.1, 13.95, 0.82, 0.18, 8)
            for a, b, y, h in ((-0.42, 0.5, 10.4, 1.3), (0.42, 0.5, 10.4, 1.3), (-0.42, 0.5, 12.0, 1.2), (0.42, 0.5, 12.0, 1.2)):
                k.poly(dark, F(s + a - b / 2, y, 0.22), F(s + a + b / 2, y, 0.22), F(s + a + b / 2, y + h, 0.22), F(s + a - b / 2, y + h, 0.22))
        for i in range(n + 1):
            s = -(x0 + w * i)
            k.add(old if i % 3 else stone, [F(s + a, y, d) for y, d in ((0, 2.1), (6.6, 2.1), (8.8, 0.95)) for a in (-0.72, 0.72)] + [F(s + a, y, 0) for y in (0, 8.8) for a in (-0.72, 0.72)], [(0, 1, 3, 2), (2, 3, 5, 4), (0, 2, 4, 8, 6), (1, 3, 5, 9, 7)], 20)
            k.grid(stone if i % 3 else old, [[F(s - 0.55, y, 0), F(s - 0.55, y, d), F(s + 0.55, y, d), F(s + 0.55, y, 0)] for y, d in ((8.6, 0.95), (12, 0.9), (14.8, 0.85), (L, 0.8))], angle=20)
            k.box(trim, (1.35, 0.4, 1.1), (s, 14.7, 0.4), F)
            X, _, Z = F(s, 0, 0.35)
            spire(k, trim, X, Z, L, 1.05, 4.4)

    bays(-235.4, -161.2, 11)
    bays(-139.7, -66.0, 11)
    B = facing(0, z0, 0, -1)
    for x0, x1 in ((-216, -161), (-140, -60)):
        wall(k, stone, B, x0, x1, 0, L, 0, 5.5)
        for s in spread(x0 + 2, x1 - 2, 6.8):
            pane(k, trim, dark, B, s, 9.6, 0.8, 3.4, 0.25, 0, False)
    for x0, x1 in ((-240, -161), (-140, -60)):
        k.poly(old, (x0, L, z0), (x1, L, z0), (x1, L, z1), (x0, L, z1))
        slated(k, tile, x0, x1, z0 - 0.5, z1 - 0.3, L + 0.1, L + 4.3, 0, "x")

    # ---- the wing's gate: a taller block with four slim turrets.
    gx0, gx1, gz, Q = -161.3, -139.6, 11.8, 24.6
    F = S((gx0 + gx1) / 2, gz)
    half = (gx1 - gx0) / 2
    k.arch(stone, F, -4.9, 4.9, 0, 10.6, 0, 2.9, 5.4, None, 1.8, 12, (0.4, 0.3), dark, False, trim)
    for r, d in ((3.5, 0.2), (4.05, 0.34)):
        hoop(k, trim, F, 0, 5.4, r, 0.24, 0, d, 12)
    for e in (-1, 1):
        k.arch(stone, F, *sorted((e * 4.9, e * half)), 0, 10.6, e * 7.5, 1.25, 6.2, 0.4, 0.8, 8, (0.28, 0.2), dark, False, trim)
        rich(k, trim, dark, F, e * 7.5, 12.6, 17.6, 0.95, 1, 2, 0.5)
    wall(k, stone, F, -half, half, 10.6, Q, 0, 3.6)
    for y, d in ((10.4, 0.4), (11.2, 0.25), (20.4, 0.25)):
        ledge(k, trim, F, -half, half, y, 0.4, 0, d)
    for s, w in ((-2.1, 0.72), (0, 0.85), (2.1, 0.72)):
        arched(k, trim, F, s, 12.3, 18.4 if s == 0 else 17.6, w + 0.3, 0.12, 9)
        arched(k, dark, F, s, 12.6, 18.0 if s == 0 else 17.2, w, 0.2, 9)
        k.poly(trim, F(s - 0.05, 12.6, 0.25), F(s + 0.05, 12.6, 0.25), F(s + 0.05, 17, 0.25), F(s - 0.05, 17, 0.25))
    hoop(k, trim, F, 0, 17.0, 3.2, 0.3, 0, 0.35, 12)
    for s in (-8.6, -7.5, -6.4, -1.2, 1.2, 6.4, 8.6):
        k.ball(trim, 0.42, F(s, 21.8 - abs(abs(s) - 7.5) * 0.5, 0.05), (1, 1, 0.4), 8, 4)
    k.box(trim, (1.6, 1.9, 0.3), (0, 21.2, 0.1), F, 0.8)
    for x, W, h in ((gx0, facing(gx0, (gz + z0) / 2, -1, 0), (gz - z0) / 2), (gx1, facing(gx1, (gz + z0) / 2, 1, 0), (gz - z0) / 2)):
        wall(k, stone, W, -h, h, 0, Q, 0, 4)
        lace(k, trim, W, -h, h, Q, 1.6, 0.2, 1.1)
    wall(k, stone, facing((gx0 + gx1) / 2, z0, 0, -1), -half, half, 0, Q, 0, 5)
    k.poly(old, (gx0, Q, z0), (gx1, Q, z0), (gx1, Q, gz), (gx0, Q, gz))
    slated(k, tile, gx0 + 1, gx1 - 1, z0 + 0.6, gz - 1.2, Q + 0.1, Q + 2.6, 4, "x")
    k.cornice(trim, F, -half, half, [(0, Q - 0.9), (0.3, Q - 0.7), (0.3, Q - 0.3), (0.65, Q), (0.65, Q + 0.25), (0, Q + 0.35)])
    lace(k, trim, F, -half, half, Q + 0.2, 1.7, 0.4, 1.05)
    for s in (-half + 0.3, -4.9, 4.9, half - 0.3):
        X, _, Z = F(s, 0, 0.35)
        k.turned(stone, [(0.98, 0), (0.98, 10.2), (1.2, 10.5), (1.2, 11.2), (0.82, 11.5), (0.82, 20.2), (1.02, 20.5), (0.78, 20.9), (0.78, Q), (1.05, Q + 0.3), (0.78, Q + 0.7), (0.78, Q + 3.4), (1.08, Q + 3.8), (0.8, Q + 4.2), (0.36, Q + 6.6), (0.5, Q + 6.8), (0.05, Q + 8.6)], 8, (X, 0, Z), angle=20)

    # ---- the four spired towers, two at each end, and the porch between the wing and the church.
    def lantern(x, z, r):
        foot = 0
        k.turned(stone, [(r * 1.12, foot), (r * 1.12, 1.2), (r, 1.5), (r, 8), (r, 14), (r, 17.2), (r * 1.1, 17.5), (r * 1.1, 18.1), (r * 0.98, 18.4), (r * 0.98, 23.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        apo = r * math.cos(TAU / 16)
        for i in range(8):
            a = TAU * i / 8
            W = facing(x + math.cos(a) * apo, z + math.sin(a) * apo, math.cos(a), math.sin(a))
            arched(k, trim, W, 0, 18.9, 22.0, 0.72, 0.06, 7)
            arched(k, dark, W, 0, 19.1, 21.7, 0.46, 0.12, 7)
            a += TAU / 16
            px, pz = x + math.cos(a) * (r + 0.05), z + math.sin(a) * (r + 0.05)
            k.box(trim, (0.42, 22.6, 0.42), (px, 0, pz))
            spire(k, trim, x + math.cos(a) * (r + 0.35), z + math.sin(a) * (r + 0.35), 24.0, 0.75, 3.2)
        k.turned(trim, [(r * 0.98, 22.6), (r * 1.22, 23.2), (r * 1.22, 24.2), (r * 0.8, 24.4)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(stone, [(r * 0.86, 24.0), (r * 0.84, 27.0), (r * 0.95, 27.3), (r * 0.72, 27.8), (r * 0.42, 31.0), (r * 0.18, 33.8), (0.14, 35.0), (0.4, 35.3), (0.02, 36.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            for t in (0.12, 0.34, 0.56, 0.78):
                q, y = r * mix(0.72, 0.16, t) + 0.12, mix(27.8, 34.0, t)
                k.ball(trim, 0.27 - 0.1 * t, (x + math.cos(a) * q, y, z + math.sin(a) * q), (1, 1.2, 1), 4, 2)

    for x, z, r in ((-242.4, 7.0, 3.5), (-242.4, -1.6, 3.2), (-57.6, 6.0, 3.1), (-58.4, -3.8, 2.9)):
        lantern(x, z, r)
    W = facing(-242.6, 2.7, -1, 0)
    wall(k, stone, W, -3.4, 3.4, 0, 17.4, 0, 3.4)
    rich(k, trim, dark, W, 0, 9.6, 14.6, 1.1, 1, 2, 0.6)
    arched(k, dark, W, 0, 0.5, 6.6, 1.9, 0.08, 10)
    lace(k, trim, W, -3, 3, 17.4, 1.4, 0.2, 1.0)
    P = S(-51.6, 6.2)
    k.arch(stone, P, -6.4, 5.6, 0, 11.2, -0.6, 2.7, 4.6, None, 3.0, 10, (0.4, 0.25), dark, False, trim)
    ledge(k, trim, P, -6.4, 5.6, 9.8, 0.4, 0, 0.3)
    lace(k, trim, P, -6.4, 5.6, 11.2, 1.5, 0.15, 1.0)
    k.poly(old, (-58, 11.2, -4.5), (-45, 11.2, -4.5), (-45, 11.2, 6.2), (-58, 11.2, 6.2))
    wall(k, stone, facing(-51.6, -4.6, 0, -1), -7, 7, 0, 11.2, 0, 5)

    # ---- behind: the plainer ranges round the museum's court, and the cloister with its two storeys of arches.
    for x0, x1, zz0, zz1, h, ridge, along in ((-230, -216, -97.6, -4, 14.6, 18.6, "z"), (-216, -75, -99.4, -87, 13.6, 17.2, "x"), (-88, -72, -87.5, -27, 13.6, 17.2, "z"), (-99.6, -74, -27.2, -4, 13.8, 17.4, "x"), (-202, -173, -18, -4, 13.8, 17.2, "x")):
        cube(k, stone, x0, x1, zz0, zz1, 0, h, 6, False)
        slated(k, tile, x0 - 0.5, x1 + 0.5, zz0 - 0.5, zz1 + 0.5, h, ridge, 5, along)
        for name, W, half in onto(x0, x1, zz0, zz1):
            if name == "S" or half < 8:
                continue
            for s in spread(-half, half, 7.5):
                pane(k, trim, dark, W, s, 8.2, 0.75, 2.6, 0.25, 0, False)
                pane(k, trim, dark, W, s, 2.0, 0.75, 2.6, 0.25, 0, False)
    cx0, cx1, cz0, cz1, c = -58.2, 27.0, -72.0, -15.0, 13.4
    ix0, ix1, iz0, iz1 = -44.0, 11.0, -62.0, -19.0
    for name, W, half in onto(cx0, cx1, cz0, cz1):
        if name == "S":
            continue
        wall(k, stone, W, -half, half, 0, c, 0, 6)
        for s in spread(-half, half, 7.0):
            pane(k, trim, dark, W, s, 7.8, 0.8, 3.0, 0.25, 0, False)
    k.grid(old, [[(x, c, z) for x, z in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))] for a0, a1, b0, b1 in ((cx0, cx1, cz0, cz1), (ix0, ix1, iz0, iz1))], True, 20)
    for a0, a1, b0, b1, along in ((cx0, ix0, cz0, cz1, "z"), (ix1, cx1, cz0, cz1, "z"), (ix0, ix1, cz0, iz0, "x")):
        slated(k, tile, a0, a1, b0, b1, c + 0.1, c + 2.8, 4 if along == "z" else 0, along)
    k.poly(lawn, (ix0, 0.12, iz0), (ix1, 0.12, iz0), (ix1, 0.12, iz1), (ix0, 0.12, iz1))
    for a0, a1, b0, b1 in ((ix0, ix1, -42.5, -38.5), (-18.5, -14.5, iz0, iz1)):
        k.poly(floor, (a0, 0.2, b0), (a1, 0.2, b0), (a1, 0.2, b1), (a0, 0.2, b1))
    k.turned(floor, [(5.0, 0.1), (5.0, 0.5), (4.4, 0.5), (4.4, 0.25), (0.1, 0.25)], 16, (-16.5, 0, -40.5))
    for x, z, ax, az, h in (((ix0 + ix1) / 2, iz0, 0, 1, 27.5), ((ix0 + ix1) / 2, iz1, 0, -1, 27.5), (ix0, (iz0 + iz1) / 2, 1, 0, 21.5), (ix1, (iz0 + iz1) / 2, -1, 0, 21.5)):
        W = facing(x, z, ax, az)
        n = round(2 * h / 6.8)
        w = 2 * h / n
        for i in range(n):
            s = -h + w * (i + 0.5)
            k.arch(stone, W, s - w / 2, s + w / 2, 0, 6.8, s, w * 0.38, 3.4, 0.4, 0.6, 6, None, dark, False, trim, 0.8)
            k.arch(stone, W, s - w / 2, s + w / 2, 6.8, c, s, w * 0.36, 9.8, 7.6, 0.6, 6, None, dark, False, trim, 0.8)
            for e in (-0.33, 0.33):
                k.box(trim, (0.14, 3.4, 0.14), (s + e * w * 0.38, 0.4, -0.4), W)
                k.box(trim, (0.14, 2.6, 0.14), (s + e * w * 0.36, 7.6, -0.4), W)
            k.box(trim, (0.9, c, 0.7), (s - w / 2, 0, 0.25), W)
            X, _, Z = W(s - w / 2, 0, 0.25)
            spire(k, trim, X, Z, c, 0.75, 3.2)
        ledge(k, trim, W, -h, h, 6.7, 0.35, 0, 0.25)
        ledge(k, trim, W, -h, h, c - 0.1, 0.8, -0.2, 0.25)
    return k.node("jeronimos", 7, 0.46)


# ------------------------------------------------------------------------ the Monument to the Discoveries
def padrao():
    # x to the river (south by east), z to the west. A caravel's prow with thirty-three people on it, three sails, a tower of pale stone.
    k = Kit()
    rnd = random.Random(33)
    stone, trim, old = mat("pd_stone", 0xD9CAAE, 0.94), mat("pd_trim", 0xE4D8C0, 0.92), mat("pd_old", 0xC3B296, 0.95)
    people, dark = mat("pd_people", 0xD3C3A5, 0.92), mat("pd_dark", 0x3A3A37, 0.6)
    white, black, rose_ = mat("pd_white", 0xDDD7CB, 0.9), mat("pd_black", 0x4A4B4D, 0.9), mat("pd_rose", 0xA85F4E, 0.9)
    TOP = 55.0

    # The plinth and its steps on the land side.
    ring = [(-19.4, -10.4), (2, -10.2), (15.5, -6.6), (22.5, -1.6), (22.5, 1.6), (15.5, 6.6), (2, 10.2), (-19.4, 10.4)]
    k.grid(trim, [[(x, y, z) for x, z in ring] for y in (0, 1.3)], True, 20)
    k.poly(trim, *[(x, 1.3, z) for x, z in ring])
    for i in range(6):
        k.box(trim, (0.5, 1.3 - 0.2 * i, 8.0), (-19.6 - 0.45 * i, 0, 0))

    # The prow: two ramps climbing to its point over the water, their outer walls upright, the stem leaning out.
    def edge(x):
        return 9.4 if x < 1 else mix(9.4, 0.9, ((x - 1) / 23.9) ** 1.25)

    def lift(x):
        return 2.6 + (x + 15) / 39.9 * 14.6

    xs = [-15 + 39.9 * i / 20 for i in range(21)]
    for e in (-1, 1):
        outer = [[(mix(-15, 20.5, (x + 15) / 39.9) if y == 0 else x, 1.3 if y == 0 else mix(1.3, lift(x), y), e * edge(x) * (1 if y else 0.94)) for x in xs] for y in (0, 0.5, 1)]
        k.grid(stone, outer, angle=20)
        k.grid(trim, [[(x, lift(x), e * edge(x)) for x in xs], [(x, lift(x) + 0.35, e * (edge(x) + 0.1)) for x in xs], [(x, lift(x) + 0.35, e * max(0, edge(x) - 0.7)) for x in xs], [(x, lift(x), e * max(0, edge(x) - 0.75)) for x in xs]], angle=20)
        core = lambda x: 2.2 if x < 11 else 0.0  # noqa: E731
        k.grid(old, [[(x, lift(x), e * max(0, edge(x) - 0.6)) for x in xs], [(x, lift(x) + 0.2, e * core(x)) for x in xs], [(x, 1.3, e * core(x)) for x in xs]], angle=20)
        k.poly(stone, (-15, 1.3, e * 9.4 * 0.94), (-15, lift(-15), e * 9.4), (-15, lift(-15) + 0.2, e * 2.2), (-15, 1.3, e * 2.2))
    k.grid(trim, [[(mix(20.5, 24.9, t), mix(1.3, lift(24.9) + 0.3, t), z) for z in (-0.9, 0.9)] for t in (0, 0.5, 1)], angle=20)

    # The tower: a slab twenty metres by four and a half; the shields of the old kingdom near its top.
    for name, W, half in onto(-9.2, 11.0, -2.3, 2.3):
        wall(k, stone, W, -half, half, 1.3, TOP, 0, 3.4)
        for y in spread(4, TOP - 1, 2.6):
            k.poly(old, *[W(s, y + a, 0.03) for s, a in ((-half, 0), (half, 0), (half, 0.07), (-half, 0.07))])
        if half > 5:
            e = 1 if name == "S" else -1
            c = e * 1.2
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    if abs(a) + abs(b) < 2:
                        s, y = c + a * 2.6, 45.6 + b * 2.6
                        k.grid(trim, [[W(s + p * 1.12 * q, y + t * 1.12 * q, d) for p, t in ((-1, 1), (1, 1), (1, -0.35), (0, -1.1), (-1, -0.35))] for q, d in ((1, 0), (1, 0.45), (0.86, 0.45), (0.86, 0.25))], True, 20)
                        for p, t in ((-0.45, 0.45), (0.45, 0.45), (0, 0), (-0.4, -0.3), (0.4, -0.3)):
                            k.ball(trim, 0.2, W(s + p, y + t + 0.1, 0.3), (1, 1, 0.6), 6, 3)
            for p, t in ((-4.9, 0), (-4.9, 2.7), (4.9, 0), (4.9, 2.7), (-2.6, 5.0), (2.6, 5.0), (0, 5.4)):
                s, y = c + p, 45.0 + t
                k.box(trim, (1.5, 1.2, 0.4), (s, y, 0.1), W)
                for q in (-0.5, 0, 0.5):
                    k.box(trim, (0.34, 0.5, 0.4), (s + q, y + 1.2, 0.1), W)
    k.poly(old, (-9.2, TOP, -2.3), (11, TOP, -2.3), (11, TOP, 2.3), (-9.2, TOP, 2.3))

    # The sails: three swelling sheets a side, each shorter than the one behind it, spreading to the land at their feet.
    for e in (-1, 1):
        inner = 2.3
        for reach, top, thick in ((12.4, 42.5, 0.95), (6.6, 40.4, 0.95), (0.6, 38.2, 1.1)):
            out = inner + thick
            sheet, rim, back = [], [], []
            steps = [(mix(1.3, top - 13, i / 12), reach) for i in range(12)] + [(top - 13 + 13 * math.sin(math.pi * i / 28), mix(-3.0, reach, math.cos(math.pi * i / 28))) for i in range(15)]
            for y, x1 in steps:
                t = (y - 1.3) / (top - 1.3)
                foot = max(0.0, 1 - y / 26)
                x0 = -9.6 - 7.6 * foot ** 2
                # (The sheet bellies: thinner at its hem, leaning out at its feet.)
                z = out + 1.9 * foot ** 2
                sheet.append([(mix(x0, x1, q), y, e * (z + 0.55 * math.sin(math.pi * q) * (1 - foot) + 0.35 * math.sin(math.pi * t))) for q in (0, 0.12, 0.3, 0.5, 0.7, 0.88, 1)])
                rim.append([sheet[-1][-1], (x1 - 0.1, y, e * (inner - 0.1 + 1.7 * foot ** 2))])
                back.append([sheet[-1][0], (x0 + 0.05, y, e * (z - 1.1)), (x0 + 2.6, y, e * max(1.6, inner - 0.6))])
            k.grid(stone, sheet, angle=30)
            k.grid(trim, rim, angle=30)
            k.grid(old, back, angle=30)
            # A sail's upper hem, rolled back to the tower.
            k.grid(trim, [[p for p in (sheet[i][-1], (sheet[i][-1][0], sheet[i][-1][1] + 0.05, e * (inner - 0.1)))] for i in range(12, 27)], angle=30)
            inner = out
        # The hook where the outermost sheet meets the tower's edge.
        k.box(trim, (2.6, 1.0, 4.2), (-9.4, 37.6, e * 3.0), None, 0.7)
        k.box(stone, (1.6, 1.6, 3.6), (-9.2, 36.0, e * 3.0))

    # The land side: a sword the height of the sails between them, its hilt a cross, the door under it.
    W = facing(-9.4, 0, -1, 0)
    k.box(trim, (1.7, 25.5, 1.0), (0, 8.4, 0.4), W)
    k.box(trim, (1.0, 26.5, 1.5), (0, 8.4, 0.6), W)
    k.box(trim, (6.0, 1.3, 1.5), (0, 27.4, 0.6), W)
    k.ball(trim, 1.2, W(0, 35.6, 0.7), (1, 1, 0.7), 10, 6)
    k.arch(trim, W, -2.4, 2.4, 1.3, 9.2, 0, 1.4, 5.2, None, 1.2, 8, (0.3, 0.25), dark)
    k.box(trim, (4.8, 0.7, 1.6), (0, 8.9, 0.3), W)

    # The people, climbing after Henry: sixteen a side, some with a flag, a cross or a chart in their hands.
    def sail_at(x):
        return 7.5 if x < 1 else (5.4 if x < 7 else 4.2 if x < 12.6 else 0.6)

    for e in (-1, 1):
        for i in range(16):
            x = mix(-11.6, 20.2, i / 15)
            inner_ = min(sail_at(x), edge(x) - 1.6)
            z = mix(max(0.7, inner_), edge(x) - 0.9, 0.35 if i % 2 else 0.8)
            tall = rnd.uniform(5.6, 6.9) * (0.82 if i % 5 == 2 else 1)
            statue(k, people, (x, lift(x) + 0.1, e * z), tall, turn=rnd.uniform(-0.35, 0.35) - e * 0.25, triangles=230)
            if i in (4, 9, 13):
                hx = x + 0.9
                k.pipe(people, [(hx, lift(x) + 1, e * z), (hx + 0.5, lift(x) + tall + 3.2, e * z)], 0.14, 5)
                if i == 9:
                    k.box(people, (1.9, 0.3, 0.3), (hx + 0.45, lift(x) + tall + 1.9, e * z))
                else:
                    k.grid(people, [[(hx + 0.4 - q * 2.2, lift(x) + tall + y - 0.3 * q, e * z + 0.25 * math.sin(q * 5)) for q in (0, 0.33, 0.66, 1)] for y in (0.8, 3.0)], angle=30)
    statue(k, people, (22.6, lift(22.6) + 0.3, 0), 8.6, turn=0.0, triangles=460)
    # (The little ship in Henry's hands.)
    k.pipe(people, [(23.2, 23.0, 0), (24.0, 22.6, 0), (25.0, 23.2, 0)], [0.2, 0.5, 0.15], 6)
    k.grid(people, [[(24.0 + a, 23.0 + b, z) for a, b in ((0, 0), (0.1, 1.5))] for z in (-0.6, 0.6)], angle=20)

    # The compass rose let into the square on the land side, fifty metres across: a ring, its points, the waves outside it.
    cx, y = -54.0, 0.09
    ring_ = lambda r, h, n=48: [(cx + math.cos(TAU * i / n) * r, h, math.sin(TAU * i / n) * r) for i in range(n)]  # noqa: E731
    for m, r0, r1, h in ((white, 0, 25, 0), (black, 24.0, 24.6, 0.02), (black, 14.6, 15.2, 0.02), (rose_, 13.6, 14.4, 0.02), (black, 6.8, 7.2, 0.05)):
        if r0:
            k.grid(m, [ring_(r0, y + h), ring_(r1, y + h)], True)
        else:
            k.poly(m, *ring_(r1, y))
    for j in range(4):
        q0 = 16.2 + 1.95 * j
        for i in range(0, 48):
            a0, a1 = TAU * i / 48, TAU * (i + 1) / 48
            w = lambda a: q0 + 0.42 * math.sin(a * 24 + j * 0.9)  # noqa: E731
            pts = [(r, a) for r, a in ((w(a0), a0), (w((a0 + a1) / 2), (a0 + a1) / 2), (w(a1), a1), (w(a1) + 0.8, a1), (w((a0 + a1) / 2) + 0.8, (a0 + a1) / 2), (w(a0) + 0.8, a0))]
            k.poly(black, *[(cx + math.cos(a) * r, y + 0.02, math.sin(a) * r) for r, a in pts])
    for n, long, wide, h, two in ((16, 8.2, 0.19, 0.03, (black, white)), (8, 11.0, 0.24, 0.04, (rose_, white)), (4, 13.4, 0.3, 0.06, (black, rose_))):
        for i in range(n):
            a = TAU * (i + (0.5 if n > 4 else 0)) / n
            tip, mid = (cx + math.cos(a) * long, math.sin(a) * long), 2.6
            for e, m in ((-1, two[0]), (1, two[1])):
                b = a + e * wide * 1.3
                k.poly(m, (cx, y + h, 0), (cx + math.cos(b) * mid, y + h, math.sin(b) * mid), (tip[0], y + h, tip[1]))
    k.poly(white, *[(cx + math.cos(TAU * i / 12) * 1.1, y + 0.08, math.sin(TAU * i / 12) * 1.1) for i in range(12)])
    return k.node("padrao", 7, 0.46)


BUILD = {"jeronimos": jeronimos, "padrao": padrao}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
