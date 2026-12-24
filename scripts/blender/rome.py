"""Rome's best-known buildings for City Drive, one file each, made as London's and Sydney's are (scripts/blender/london.py):
from their outlines on the open map, their known heights and what they're known to look like.

    ~/bl/bin/python scripts/blender/rome.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import sculpt  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, ease, mix  # noqa: E402
from paris import SIDES, disc, facing, rail, statue, temple_front  # noqa: E402
from vancouver import glass, wall  # noqa: E402

TRAVERTINE, PALE, BRICK, TUFF = 0xD8CBB0, 0xE6DCC8, 0xB07A58, 0xB59A78


def letters(k, m, F, text, s, y, tall, d=0.05, wide=None, fine=1):
    """An inscription cut in a wall's face, its middle at s, its feet at y. fine: how round its curves are, for big letters."""
    curve = bpy.data.curves.new("words", "FONT")
    curve.body, curve.size, curve.resolution_u, curve.align_x = text, tall * 1.38, fine, "CENTER"
    o = bpy.data.objects.new("words", curve)
    bpy.context.scene.collection.objects.link(o)
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    x = [v.co.x for v in me.vertices]
    q = min(1.0, wide / (max(x) - min(x))) if wide and x else 1.0
    # (Along a wall runs to the left of whoever's reading it.)
    k.add(m, [F(s - v.co.x * q, y + v.co.y, d) for v in me.vertices], [tuple(p.vertices) for p in me.polygons], 20)
    bpy.data.objects.remove(o)


def person(k, m, at, tall, sides=6, turn=None, pose=None):
    """A statue on a skyline, cut in few faces (more of them the bigger its `sides`)."""
    sculpt.someone(k, m, at, tall, turn, pose, 90 if sides < 5 else 130 if sides < 7 else 180 if sides < 9 else 300)


def horse(k, m, at, long, turn=None, rider=False, rear=0.0, triangles=420):
    """A horse in bronze, looking along its turn: long from nose to tail (m)."""
    pose = "rear" if rear > 0.25 else "walk"
    sculpt.steed(k, m, at, long, turn, pose, triangles, at[2] < 0)
    if rider:
        way, tall = sculpt.facing_of(at, turn), long * 0.74
        back = (-0.10, 0.66) if pose == "rear" else (-0.02, 0.60)
        seat = (at[0] + math.cos(way) * back[0] * long, at[1] + back[1] * long - 0.47 * tall, at[2] + math.sin(way) * back[0] * long)
        sculpt.someone(k, m, seat, tall, way, "ride", 360, False)


def giant(k, m, F, s, d, y0, y1, r, sides=14, half=False):
    """A tall Corinthian column: a base, a shaft that narrows, a leafy capital."""
    h = r * 2.3
    k.box(m, (r * 2.7, r * 0.5, r * 2.7), (s, y0, d), F)
    k.turned(m, [(r * 1.28, y0 + r * 0.5), (r * 1.3, y0 + r * 0.8), (r, y0 + r * 1.05), (r * 0.99, mix(y0, y1, 0.35)), (r * 0.86, y1 - h), (r * 1.0, y1 - h * 0.96), (r * 0.9, y1 - h * 0.86), (r * 1.18, y1 - h * 0.5), (r * 1.05, y1 - h * 0.46), (r * 1.42, y1 - h * 0.14)], sides, F(s, 0, d), angle=45)
    k.box(m, (r * 2.75, h * 0.14, r * 2.75), (s, y1 - h * 0.14, d), F)


def flat(k, m, F, s, y0, y1, w, d=0.4):
    """A pilaster: its base, its shaft, its capital."""
    k.box(m, (w * 1.2, w * 0.45, d * 1.5), (s, y0, 0), F)
    k.box(m, (w, y1 - y0, d), (s, y0, 0), F)
    k.box(m, (w * 1.12, w * 0.7, d * 1.35), (s, y1 - w * 1.1, 0), F)
    k.box(m, (w * 1.4, w * 0.22, d * 1.8), (s, y1 - w * 0.22, 0), F)


def window(k, trim, pane, F, s, y, w, h, head=0, d=0.0, deep=0.3):
    """A framed window; head 1: a pointed pediment over it, 2: a round one, 0: a straight hood."""
    k.poly(pane, F(s - w, y, d + 0.05), F(s + w, y, d + 0.05), F(s + w, y + h, d + 0.05), F(s - w, y + h, d + 0.05))
    t = w * 0.24
    for e in (-1, 1):
        k.box(trim, (t, h, deep), (s + e * (w + t / 2), y, d + deep / 2), F)
    k.box(trim, (2 * w + 4 * t, t * 1.1, deep * 1.7), (s, y - t * 1.1, d + deep * 0.8), F)
    k.box(trim, (2 * w + 4 * t, t * 1.2, deep * 1.9), (s, y + h, d + deep * 0.9), F)
    k.box(trim, (t * 0.35, h, 0.1), (s, y, d + 0.08), F)
    if head == 1:
        q, r = w + 2.2 * t, y + h + t * 1.2
        k.add(trim, [F(s - q, r, d), F(s + q, r, d), F(s, r + q * 0.5, d), F(s - q, r, d + deep * 1.9), F(s + q, r, d + deep * 1.9), F(s, r + q * 0.5, d + deep * 1.9)], [(3, 4, 5), (0, 3, 5, 2), (1, 4, 5, 2)], 20)
    elif head == 2:
        q, r = w + 2.2 * t, y + h + t * 1.2
        arc = [(s + q * math.cos(math.pi * i / 8), r + q * 0.45 * math.sin(math.pi * i / 8)) for i in range(9)]
        k.poly(trim, *[F(a, b, d + deep * 1.9) for a, b in arc])
        k.grid(trim, [[F(a, b, d) for a, b in arc], [F(a, b, d + deep * 1.9) for a, b in arc]], angle=50)


def cupola(k, stone, trim, lead, pane, at, r, y0, drum, rise, lamp=0.0, n=8, ribs=8, segs=24):
    """A dome on a drum with a window in each side of it, and a lantern."""
    x, z = at
    for i in range(n):
        F = around(TAU * i / n, r * math.cos(math.pi / n), 0, x, z)
        h = math.tan(math.pi / n) * r * math.cos(math.pi / n)
        k.arch(stone, F, -h, h, y0, y0 + drum, 0, h * 0.42, y0 + drum * 0.56, y0 + drum * 0.2, r * 0.07, 6, (h * 0.12, r * 0.025), pane)
        flat(k, trim, around(TAU * (i + 0.5) / n, r, 0, x, z), 0, y0, y0 + drum, h * 0.34, r * 0.05)
    c = (x, 0, z)
    y1 = y0 + drum
    k.turned(trim, [(r, y1 - drum * 0.04), (r * 1.1, y1 + drum * 0.04), (r * 1.1, y1 + drum * 0.1), (r * 0.98, y1 + drum * 0.12)], segs, c)
    curve = [(r * 0.98 * math.cos(a) ** 0.9 + 0.001, y1 + drum * 0.12 + rise * math.sin(a)) for a in [math.pi / 2 * i / 8 * 0.9 for i in range(9)]]
    k.turned(lead, curve, segs, c)
    for i in range(ribs):
        a = TAU * (i + 0.5) / ribs
        k.pipe(trim, [(x + math.cos(a) * q, y, z + math.sin(a) * q) for q, y in curve[::2]], r * 0.035, 4)
    top, q = curve[-1][1], max(curve[-1][0], r * 0.16)
    lamp = lamp or r * 0.7
    k.turned(trim, [(q * 1.15, top - 0.2), (q * 1.15, top + lamp * 0.08), (q * 0.8, top + lamp * 0.1)], 12, c)
    k.turned(pane, [(q * 0.62, top), (q * 0.62, top + lamp * 0.62)], 8, c)
    for i in range(8):
        k.box(trim, (q * 0.16, lamp * 0.6, q * 0.2), (0, top + lamp * 0.05, 0), around(TAU * i / 8, q * 0.74, 0, x, z))
    k.turned(lead, [(q * 1.0, top + lamp * 0.62), (q * 0.9, top + lamp * 0.7), (q * 0.35, top + lamp * 0.92), (q * 0.12, top + lamp), (0.05, top + lamp * 1.25)], 12, c)
    k.box(trim, (0.12, lamp * 0.3, 0.12), (x, top + lamp * 1.2, z))
    k.box(trim, (0.12, 0.12, lamp * 0.18), (x, top + lamp * 1.36, z))


# ------------------------------------------------------------------------ the Pantheon
def rome_pantheon():
    # +x is the front, to the north: sixteen granite columns under a pediment, a block of brick, the round hall and its stepped dome.
    k = Kit()
    brick, stone, trim = mat("pn_brick", 0xB08F70, 0.93), mat("stone", 0xBFB3A0, 0.9), mat("carved", 0xD2C7B2, 0.88)
    granite, lead, bronze = mat("pn_granite", 0xA39A92, 0.6), mat("pn_lead", 0x9FA3A0, 0.7, 0.1), mat("pn_bronze", 0x5E6B58, 0.5, 0.55)
    dark, ink = mat("pn_dark", 0x221E1B, 1.0), mat("pn_ink", 0x3A332B, 0.7, 0.3)
    c = (-8.0, 0, 0.0)
    n = 48
    k.turned(brick, [(28.4, 0), (28.4, 30.0)], n, c)
    for y, w in ((11.4, 0.9), (20.6, 0.9), (29.6, 1.2)):
        k.turned(trim, [(28.4, y - w), (28.7, y - w * 0.7), (29.3, y), (29.3, y + 0.3), (28.4, y + 0.35)], n, c)
    # (The arches of brick in the wall, to carry the weight round what's hollow.)
    arcs = mat("pn_arches", 0x9A6E50, 0.93)
    for i in range(16):
        F = around(TAU * (i + 0.5) / 16, 28.5, 0, c[0], c[2])
        if math.cos(TAU * (i + 0.5) / 16) > 0.8:
            continue
        for y, r in ((14.6, 3.6), (23.4, 2.9)):
            k.grid(arcs, [[F(q * math.cos(math.pi * j / 10), y + q * math.sin(math.pi * j / 10), 0.0 - (q * math.cos(math.pi * j / 10)) ** 2 / 57) for j in range(11)] for q in (r, r + 0.75)], angle=60)
    k.turned(lead, [(28.4, 29.95), (27.4, 30.1), (27.4, 31.2), (26.0, 31.3), (26.0, 32.3), (24.7, 32.4), (24.7, 33.4), (23.4, 33.5), (23.4, 34.5), (22.1, 34.6), (22.1, 35.6), (20.8, 35.7), (20.8, 36.7), (19.4, 36.8), (17.4, 38.7), (14.0, 40.9), (10.0, 42.6), (6.0, 43.6), (4.6, 43.8), (4.6, 44.2), (4.3, 44.2), (4.3, 42.0)], n, c)
    k.turned(dark, [(4.4, 42.6), (0.05, 42.6)], 16, c)
    # The block between.
    for z in (-17.6, 17.6):
        F = facing(19.0, z, 0, 1 if z > 0 else -1)
        k.poly(brick, F(-6.5, 0), F(6.5, 0), F(6.5, 27.4), F(-6.5, 27.4))
        for y in (11.4, 20.6):
            k.box(trim, (13, 1.0, 0.7), (0, y - 0.8, 0.2), F)
        for s in (-5.4, 0, 5.4):
            flat(k, trim, F, s, 0.8, 11, 1.3, 0.3)
    W = facing(24.5, 0, 1, 0)
    k.poly(brick, W(-17.6, 0), W(17.6, 0), W(17.6, 27.4), W(-17.6, 27.4))
    k.add(trim, [W(-17.6, 20.8, 0.1), W(17.6, 20.8, 0.1), W(0, 27.6, 0.1), W(-17.6, 21.7, 0.1), W(17.6, 21.7, 0.1), W(0, 28.6, 0.1)], [(0, 2, 5, 3), (2, 1, 4, 5)], 20)
    k.poly(lead, (12, 28.3, -18), (24.9, 28.3, -18), (24.9, 28.3, 18), (12, 28.3, 18))
    k.box(trim, (13, 0.9, 36.2), (18.5, 27.4, 0))
    # The porch: eight across, and four rows deep.
    H = 14.1
    F = facing(41.6, 0, 1, 0)
    for i in range(8):
        s = mix(-15.4, 15.4, i / 7)
        giant(k, granite if i % 7 else trim, F, s, -1.0, 0.5, H, 0.74, 14)
    for row in (1, 2, 3):
        for i in (0, 2, 5, 7):
            giant(k, granite, F, mix(-15.4, 15.4, i / 7), -1.0 - row * 4.6, 0.5, H, 0.72, 10)
    k.box(stone, (18.4, 0.5, 35.6), (33.2, 0, 0))
    k.box(stone, (19.2, 0.25, 37.4), (33.4, 0, 0))
    for z in (-16.4, 16.4):
        k.box(trim, (17.6, 2.7, 1.9), (33.2, H, z))
        k.box(trim, (18.0, 0.55, 2.8), (33.2, H + 2.6, z * 1.02))
    k.box(trim, (1.9, 2.7, 34.6), (40.6, H, 0))
    letters(k, ink, facing(41.55, 0, 1, 0), "M·AGRIPPA·L·F·COS·TERTIVM·FECIT", 0, H + 0.62, 1.35, 0.03, 29.5)
    G = facing(41.6, 0, 1, 0)
    k.box(trim, (36.4, 0.5, 2.4), (0, H + 2.65, 0.1), G)
    temple_front(k, stone, trim, G, 17.2, H + 3.1, 7.0, 15.5, 0.8, False)
    k.grid(lead, [[G(e, y, d) for e, y in ((-18.4, H + 3.6), (0, H + 11.0), (18.4, H + 3.6))] for d in (0.4, -17.4)], angle=15)
    # Its doors, and the fountain's square before it is the street's own.
    D = facing(24.6, 0, 1, 0)
    k.box(trim, (8.0, 12.4, 0.4), (0, 0.4, 0), D)
    k.poly(bronze, D(-2.9, 0.4, 0.25), D(2.9, 0.4, 0.25), D(2.9, 7.6, 0.25), D(-2.9, 7.6, 0.25))
    k.poly(dark, D(-2.9, 8.0, 0.25), D(2.9, 8.0, 0.25), D(2.9, 11.6, 0.25), D(-2.9, 11.6, 0.25))
    for e in (-1, 1):
        k.box(bronze, (2.5, 6.6, 0.12), (e * 1.42, 0.7, 0.3), D)
        N = facing(24.6, e * 11.4, 1, 0)
        k.poly(dark, *[N(s, y, 0.05) for s, y in [(-2.6, 1.6), (2.6, 1.6)] + [(2.6 * math.cos(math.pi * j / 8), 7.6 + 2.6 * math.sin(math.pi * j / 8)) for j in range(9)]])
    return k.node("rome-pantheon", 6.0, 0.44, 12)


# ------------------------------------------------------------------- Castel Sant'Angelo
def castel_sant_angelo():
    # +x is the front, over the river and the bridge of angels.
    k = Kit()
    brick, stone = mat("sa_brick", 0xB98E68, 0.94), mat("stone", 0xCBB893, 0.92)
    trim, tile = mat("carved", 0xDCCDAE, 0.9), mat("sa_tile", 0xA8694A, 0.85)
    pane, bronze = glass(0x2E3236), mat("sa_bronze", 0x5B6E5C, 0.5, 0.5)
    plaster = mat("sa_plaster", 0xD2B48C, 0.9)

    def merlons(F, a, b, y, w=1.0, h=1.5, d=-0.35, step=2.1):
        n = max(1, round((b - a) / step))
        for i in range(n):
            k.box(brick, (w, h, 0.7), (mix(a, b, (i + 0.5) / n), y, d), F)

    # The square round it: a wall with a walk along it and a round bastion at each corner.
    hx, hz, T = 44.5, 43.5, 10.6
    for ax, az in SIDES:
        far, half = (hx, hz) if ax else (hz, hx)
        F = facing(ax * far, az * far, ax, az)
        if ax == 1:
            for e in (-1, 1):
                k.poly(brick, F(e * half, 0, 0), F(e * 3.2, 0, 0), F(e * 3.2, T, 0), F(e * half, T, 0))
            k.arch(stone, F, -3.2, 3.2, 0, T, 0, 2.2, 5.2, 0, 1.4, 8, (0.5, 0.2), mat("sa_gate", 0x3A2B20, 0.8))
        else:
            k.poly(brick, F(-half, 0), F(half, 0), F(half, T), F(-half, T))
        k.poly(brick, F(-half, 0, -3.4), F(half, 0, -3.4), F(half, T, -3.4), F(-half, T, -3.4))
        k.poly(stone, F(-half, T - 1.5, 0), F(half, T - 1.5, 0), F(half, T - 1.5, -3.4), F(-half, T - 1.5, -3.4))
        k.cornice(stone, F, -half, half, [(0, T - 3.4), (0.35, T - 3.0), (0.35, T - 2.5), (0, T - 2.3)], False)
        merlons(F, -half + 8, half - 8, T - 0.05)
    for a in (-1, 1):
        for b in (-1, 1):
            c = (a * 50.5, 0, b * 48.5)
            k.turned(brick, [(11.6, 0), (10.6, 9.4), (11.3, 10.2), (11.3, 13.4), (10.6, 13.4), (10.6, 12.0), (0.1, 12.0)], 28, c)
            k.turned(stone, [(10.62, 8.8), (11.0, 9.1), (11.0, 9.5), (10.62, 9.6)], 28, c)
            for i in range(16):
                k.box(brick, (1.6, 1.5, 0.7), (0, 13.3, -0.35), around(TAU * i / 16, 11.3, 0, c[0], c[2]))
    # The drum, Hadrian's tomb: its foot of great stones, its wall of brick, the gallery hung out round the top.
    k.turned(stone, [(33.0, 0), (32.4, 7.4), (32.9, 7.8), (32.4, 8.3)], 64, (0, 0, 0))
    k.turned(brick, [(32.4, 8.3), (31.9, 20.6)], 64, (0, 0, 0))
    k.turned(brick, [(33.1, 22.4), (33.1, 25.0), (32.4, 25.0), (32.4, 23.6), (0.1, 23.6)], 64, (0, 0, 0))
    for i in range(64):
        F = around(TAU * i / 64, 31.9, 0)
        k.box(stone, (0.75, 2.0, 1.3), (0, 20.6, 0.6), F)
        k.box(brick, (1.6, 1.4, 0.7), (0, 25.0, 0.8), F)
        if i % 8 == 4:
            k.box(pane, (0.8, 1.5, 0.1), (0, 15.8, 0.12), F)
    F = around(0, 32.6, 0)
    for s in (-6.6, -3.3, 0, 3.3, 6.6):
        window(k, trim, pane, F, s, 14.0, 0.7, 2.2, 0, -s * s / 65 - 0.35)
    # (The coat of arms of the pope who built the gallery.)
    k.turned(trim, [(1.7, 0), (1.9, 0.5), (0.05, 0.9)], 12, F(0, 9.8, 0), (0.35, 1))
    # The popes' house on top, with its loggia, and the tower the angel lands on.
    for x0, x1, z0, z1, y1 in ((-20, 22, -9, 9, 33.6), (-13, 13, -21, 21, 31.0), (-8, 9, -9, 9, 41.6)):
        for ax, az in SIDES:
            far, half, mx, mz = ((x1 if ax > 0 else -x0), (z1 - z0) / 2, 0, (z0 + z1) / 2) if ax else ((z1 if az > 0 else -z0), (x1 - x0) / 2, (x0 + x1) / 2, 0)
            G = facing(mx + ax * far, mz + az * far, ax, az)
            k.poly(plaster, G(-half, 23.6), G(half, 23.6), G(half, y1), G(-half, y1))
            k.cornice(trim, G, -half - 0.4, half + 0.4, [(0, y1 - 0.8), (0.7, y1 - 0.3), (0.7, y1 + 0.2), (-0.3, y1 + 0.3)], False)
            m = max(2, round(half / 2.4))
            for i in range(m):
                window(k, trim, pane, G, mix(-half, half, (i + 0.5) / m), y1 - 5.0, 0.6, 2.1, 0, 0, 0.18)
        k.poly(tile, (x0, y1 + 0.25, z0), (x1, y1 + 0.25, z0), (x1, y1 + 0.25, z1), (x0, y1 + 0.25, z1))
    L = facing(22.1, 0, 1, 0)
    for i in range(5):
        k.arch(trim, L, -7.5 + i * 3, -4.5 + i * 3, 26.4, 31.8, -6 + i * 3, 1.05, 29.2, 26.9, 0.1, 6, (0.16, 0.1), pane)
    for ax, az in SIDES:
        G = facing(0.5 + ax * 8.5, az * 9, ax, az)
        merlons(G, -8.4, 8.4, 41.8, 0.9, 1.3)
    at = (4.0, 41.8, 0)
    k.box(trim, (3.4, 2.6, 3.4), at)
    k.box(trim, (2.2, 1.6, 2.2), (4.0, 44.4, 0))
    statue(k, bronze, (4.0, 46.0, 0), 4.2, 0.0, True)
    k.pipe(bronze, [(4.6, 49.0, 0.9), (5.4, 47.6, 0.7), (5.9, 46.4, 0.4)], [0.12, 0.09, 0.04], 4)
    return k.node("castel-sant-angelo", 7.0, 0.5, 10)

# ------------------------------------------------------------------------- St Peter's
def st_peters():
    # +x is the front, over the square. Maderno's front of giant columns, the long nave behind it, Michelangelo's
    # crossing and its dome.
    k = Kit()
    stone, trim = mat("stone", TRAVERTINE, 0.9), mat("carved", PALE, 0.88)
    lead, rib = mat("sp_lead", 0x8E9DA6, 0.55, 0.15), mat("sp_rib", 0xB9C0BF, 0.6, 0.1)
    pane, dark = glass(0x2B2F34), mat("sp_dark", 0x2A2622, 1.0)
    gold, tile = mat("sp_gold", 0xC99A3A, 0.35, 0.75), mat("sp_roof", 0xA9907A, 0.9)

    # The front: 115 m wide and 45.5 m high.
    W, X, TOP = 57.4, 106.0, 45.5
    F = facing(X, 0, 1, 0)
    for z in (-W, W):
        S = facing(91, z, 0, 1 if z > 0 else -1)
        k.poly(stone, S(-15, 0), S(15, 0), S(15, 37), S(-15, 37))
        for s in (-12, 0, 12):
            flat(k, trim, S, s, 2.5, 29.8, 2.5, 0.7)
        k.cornice(trim, S, -15.4, 15.4, [(0, 29.8), (0.8, 30.0), (0.8, 32.4), (1.0, 32.6), (1.0, 34.8), (2.6, 35.6), (2.6, 36.4), (0.2, 36.8)], False)
        k.box(stone, (30, 7.2, 1.0), (0, 36.8, -0.6), S)
        k.cornice(trim, S, -15.4, 15.4, [(0, 43.2), (0.7, 43.6), (0.7, 44.1), (0, 44.3)], False)
    cols = (4.6, 13.6, 22.6, 30.4)
    bays = [(-W, -44.2, -50.8, 3.3), (-44.2, -30.4, -37.3, 2.0), (-30.4, -22.6, -26.5, 1.9), (-22.6, -13.6, -18.1, 2.4), (-13.6, -4.6, -9.1, 2.0), (-4.6, 4.6, 0, 2.7)]
    bays = bays + [(-b, -a, -m, h) for a, b, m, h in reversed(bays[:-1])]
    for a, b, m, h in bays:
        far = abs(m) > 45
        # The doors into the porch (the outer two are ways through), and a window over each: the middle one the balcony of blessings.
        if far:
            k.arch(stone, F, a, b, 0, 29.8, m, h, 13.0, 0, 7.0, 10, (0.9, 0.35), dark)
        else:
            k.poly(stone, F(a, 13, 0), F(b, 13, 0), F(b, 29.8, 0), F(a, 29.8, 0))
            for p, q in ((a, m - h), (m + h, b)):
                k.poly(stone, F(p, 0, 0), F(q, 0, 0), F(q, 13, 0), F(p, 13, 0))
            k.poly(stone, F(m - h, 11.2, 0), F(m + h, 11.2, 0), F(m + h, 13, 0), F(m - h, 13, 0))
            k.poly(dark, F(m - h, 2.4, -2.4), F(m + h, 2.4, -2.4), F(m + h, 11.2, -2.4), F(m - h, 11.2, -2.4))
            k.grid(stone, [[F(s, y, d) for s, y in ((m - h, 0), (m - h, 11.2), (m + h, 11.2), (m + h, 0))] for d in (0, -2.4)], angle=20)
            for e in (-1, 1):
                k.turned(trim, [(0.62, 2.4), (0.5, 3.2), (0.42, 9.4), (0.66, 10.2), (0.7, 11.0)], 10, F(m + e * (h - 0.75), 0, -0.6))
            k.box(trim, (2 * h + 1.8, 0.7, 1.0), (m, 11.1, 0.3), F)
            window(k, trim, pane, F, m, 16.6, h * 0.62, 6.6, 1 if abs(m) in (9.1, 26.5) else 2, 0.0, 0.75)
            for i in range(9):
                k.turned(trim, [(0.13, 14.6), (0.2, 15.0), (0.11, 15.5), (0.15, 15.9)], 5, F(m + (i - 4) * h * 0.27, 0, 0.9))
            k.box(trim, (h * 2.6, 0.3, 1.3), (m, 15.9, 0.5), F)
            k.box(trim, (h * 2.6, 0.45, 1.3), (m, 14.2, 0.5), F)
    for e in (-1, 1):
        for i, c in enumerate(cols):
            giant(k, trim, F, e * c, 1.0 if i < 2 else 0.35, 2.4, 29.8, 1.36, 16)
        for c in (44.2, 56.0):
            flat(k, trim, F, e * c, 2.4, 29.8, 2.6, 0.9)
        k.box(stone, (26.4, 2.4, 2.4), (e * 17.7, 0, 0.6), F)
    # What it says over the columns, and the attic with its windows, bells' clocks and thirteen figures.
    k.box(trim, (2 * W + 0.8, 2.4, 1.0), (0, 29.8, 0.5), F)
    k.box(trim, (62.8, 5.2, 2.2), (0, 29.8, 1.2), F)
    letters(k, mat("sp_ink", 0x4A4238, 0.8), F, "IN HONOREM PRINCIPIS APOST PAVLVS V BVRGHESIVS ROMANVS PONT MAX AN MDCXII PONT VII", 0, 32.75, 1.35, 2.34, 60.0)
    k.cornice(trim, F, -W - 0.4, W + 0.4, [(0, 32.2), (1.0, 32.4), (1.0, 34.6), (2.9, 35.5), (2.9, 36.3), (0.2, 36.7)], False)
    k.box(trim, (64.0, 1.2, 4.2), (0, 35.2, 1.7), F)
    k.add(stone, [F(-14.4, 36.4, 2.3), F(14.4, 36.4, 2.3), F(0, 42.6, 2.3)], [(0, 1, 2)], 20)
    for e in (-1, 1):
        k.add(trim, [F(e * 15.6, 36.2, 3.6), F(e * 15.6, 37.4, 3.6), F(0, 43.9, 3.6), F(0, 42.6, 3.6), F(e * 15.6, 36.2, 0), F(e * 15.6, 37.4, 0), F(0, 43.9, 0), F(0, 42.6, 0)], [(0, 1, 2, 3), (1, 5, 6, 2), (0, 4, 7, 3)], 20)
    k.poly(stone, F(-W, 36.4, 0), F(W, 36.4, 0), F(W, TOP - 1.6, 0), F(-W, TOP - 1.6, 0))
    for a, b, m, h in bays:
        if abs(m) > 12:
            window(k, trim, pane, F, m, 38.4, 1.15, 3.2, 0, 0, 0.45)
    k.cornice(trim, F, -W - 0.4, W + 0.4, [(0, TOP - 2.6), (0.7, TOP - 2.1), (0.7, TOP - 1.6), (0, TOP - 1.4)], False)
    rail(k, trim, F, -W, W, TOP - 1.5, 1.5, -0.3, 1.25)
    for i in range(13):
        s = (i - 6) * 7.05
        k.box(trim, (1.7, 1.7, 1.7), (s, TOP - 1.6, -0.3), F)
        person(k, trim, F(s, TOP, -0.3), 5.7 if i != 6 else 6.4, 7)
    for e in (-1, 1):
        k.box(trim, (7.4, 1.4, 2.0), (e * 50.8, TOP - 1.5, -0.4), F)
        for r, d, m in ((2.75, 0.55, trim), (2.15, 0.62, mat("sp_face", 0xEFE8D8, 0.7))):
            k.poly(m, *[F(e * 50.8 + r * math.cos(TAU * j / 24), TOP + 2.8 + r * math.sin(TAU * j / 24), d) for j in range(24)])
        k.grid(trim, [[F(e * 50.8 + 2.75 * math.cos(TAU * j / 24), TOP + 2.8 + 2.75 * math.sin(TAU * j / 24), d) for j in range(25)] for d in (0.55, -1.0)], angle=60)
        for a, l in ((1.1, 1.6), (2.4, 1.15)):
            k.pipe(dark, [F(e * 50.8, TOP + 2.8, 0.7), F(e * 50.8 + l * math.sin(a), TOP + 2.8 + l * math.cos(a), 0.7)], 0.07, 4)
    k.poly(tile, (76, 37.0, -W), (X, 43.4, -W), (X, 43.4, W), (76, 37.0, W))
    k.poly(stone, (76, 0, -W), (76, 37, -W), (76, 37, W), (76, 0, W))
    # The steps up to it.
    for i in range(8):
        k.box(stone, (2.2, 0.3 * (8 - i), 62 + i * 1.2), (X + 3.2 + i * 1.5, 0, 0))
    for e in (-1, 1):
        k.box(trim, (3.4, 5.2, 3.4), (X + 17, 0, e * 38))
        person(k, trim, (X + 17, 5.2, e * 38), 5.6, 9)

    # The nave and the crossing's arms, all of one giant order.
    def side(F, a, b, top=45.4, n=None, attic=True):
        k.poly(stone, F(a, 0), F(b, 0), F(b, top), F(a, top))
        n = n or max(1, round((b - a) / 12))
        for i in range(n + 1):
            for d in (-1.35, 1.35):
                s = mix(a + 2.8, b - 2.8, i / n) + d
                flat(k, trim, F, s, 3.0, 30.0, 2.1, 0.8)
        for i in range(n):
            m = mix(a + 2.8, b - 2.8, (i + 0.5) / n)
            window(k, trim, pane, F, m, 18.2, 1.5, 5.4, 1 + i % 2, 0, 0.7)
            window(k, trim, dark, F, m, 5.5, 1.3, 4.6, 0, 0, 0.6)
            if attic:
                window(k, trim, pane, F, m, 37.8, 1.7, 3.0, 0, 0, 0.5)
        k.cornice(trim, F, a, b, [(0, 30.0), (0.9, 30.2), (0.9, 34.4), (2.6, 35.4), (2.6, 36.2), (0.2, 36.6)], False)
        k.cornice(trim, F, a, b, [(0, top - 2.0), (0.9, top - 1.5), (0.9, top - 0.8), (0, top - 0.6)], False)
    for e in (-1, 1):
        side(facing(42, e * 38, 0, e), -34 if e < 0 else -34, 34)
    # Three arms with round ends: north, south and west, each with a half dome of lead.
    cx = -28.5
    for ax, az in ((0, 1), (0, -1), (-1, 0)):
        r, far = 24.0, (54.0 if az else 56.0)
        n = 9
        pts = [(math.cos(math.pi * i / n) * r, far + math.sin(math.pi * i / n) * r) for i in range(n + 1)]
        at = lambda s, d: (cx + ax * d + az * s, az * d + (-ax) * s)  # noqa: E731, B023
        for i in range(n):
            p, q = at(*pts[i]), at(*pts[i + 1])
            mx, mz = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
            l = math.hypot(q[0] - p[0], q[1] - p[1])
            nx, nz = mx - at(0, far)[0], mz - at(0, far)[1]
            w = math.hypot(nx, nz)
            G = facing(mx, mz, nx / w, nz / w)
            k.poly(stone, G(-l / 2, 0), G(l / 2, 0), G(l / 2, 45.4), G(-l / 2, 45.4))
            flat(k, trim, G, -l / 2, 3.0, 30.0, 2.2, 0.8)
            if i % 2 == 0:
                window(k, trim, pane, G, 0, 18.2, 1.4, 5.4, 1 + (i // 2) % 2, 0, 0.7)
                window(k, trim, pane, G, 0, 37.8, 1.6, 3.0, 0, 0, 0.5)
            k.cornice(trim, G, -l / 2 - 0.4, l / 2 + 0.4, [(0, 30.0), (0.9, 30.2), (0.9, 34.4), (2.6, 35.4), (2.6, 36.2), (0.2, 36.6)], False)
            k.cornice(trim, G, -l / 2 - 0.2, l / 2 + 0.2, [(0, 43.4), (0.9, 43.9), (0.9, 44.6), (0, 44.8)], False)
        for e in (-1, 1):
            a, b = at(e * r, 38), at(e * r, far)
            mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            nx, nz = at(e, 0)[0] - cx, at(e, 0)[1]
            side(facing(mx, mz, nx, nz), -abs(far - 38) / 2, abs(far - 38) / 2, 45.4, 1)
        rows = []
        for j in range(5):
            v = j / 4
            rows.append([(*at(s * math.cos(v * 1.5), far + (d - far) * math.cos(v * 1.5)), 45.2 + 11 * math.sin(v * 1.5)) for s, d in pts])
        k.grid(lead, [[(x, y, z) for x, z, y in row] for row in rows], angle=40)
        ridge = [(*at(s, d), y) for s, d, y in ((r, 0, 45.2), (0, 0, 56.2), (-r, 0, 45.2))]
        end = [(*at(s, d), y) for s, d, y in ((r, far, 45.2), (0, far, 56.2), (-r, far, 45.2))]
        k.grid(lead, [[(x, y, z) for x, z, y in ridge], [(x, y, z) for x, z, y in end]], angle=20)
    # The square block between the arms, and the nave's ridge.
    for ax, az in SIDES:
        k.poly(stone, *[facing(cx + ax * 38, az * 38, ax, az)(s, y) for s, y in ((-38, 0), (38, 0), (38, 45.4), (-38, 45.4))])
    k.box(tile, (76, 0.4, 76), (cx, 45.0, 0))
    k.box(tile, (74, 0.4, 76), (44, 45.0, 0))
    k.grid(tile, [[(x, 45.2, -15), (x, 53.6, 0), (x, 45.2, 15)] for x in (-6, 80)], angle=20)
    k.poly(stone, (80, 45.2, -15), (80, 45.2, 15), (80, 53.6, 0))

    # Two lesser domes, before the great one.
    for e in (-1, 1):
        cupola(k, stone, trim, lead, pane, (7.5, e * 34.0), 9.0, 45.2, 9.0, 8.6, 5.0)
    # The great dome: sixteen windows between paired columns, sixteen ribs, the lantern, the ball and the cross 136 m up.
    c, n = (cx, 0, 0), 16
    k.turned(trim, [(30.5, 45.2), (30.5, 52.4), (28.8, 53.4), (28.8, 55.4)], 64, c)
    for i in range(n):
        F = around(TAU * i / n, 24.6 * math.cos(math.pi / n), 0, cx, 0)
        h = 24.6 * math.sin(math.pi / n)
        k.poly(stone, F(-h, 55.0), F(h, 55.0), F(h, 78.0), F(-h, 78.0))
        window(k, trim, pane, F, 0, 60.0, 1.55, 5.6, 1 + i % 2, 0.05, 0.7)
        G = around(TAU * (i + 0.5) / n, 24.6, 0, cx, 0)
        k.box(stone, (3.2, 15.8, 4.0), (0, 55.4, 1.6), G)
        for s in (-1.15, 1.15):
            giant(k, trim, G, s, 4.2, 55.4, 69.6, 0.74, 10)
        k.box(trim, (4.6, 3.0, 6.0), (0, 69.6, 2.4), G)
        k.box(trim, (5.2, 0.7, 6.8), (0, 72.0, 2.4), G)
        k.box(trim, (3.0, 4.6, 1.0), (0, 72.6, 0.5), G)
    k.turned(trim, [(24.7, 69.6), (25.2, 69.8), (25.2, 71.8), (26.2, 72.3), (26.2, 72.8), (24.9, 73.0), (24.9, 77.2), (25.9, 77.7), (25.9, 78.4), (24.6, 78.8)], 64, c)
    curve = []
    for i in range(15):
        a = i / 14
        # (A little taller than round: the shell's own curve, 42 m of it in 30.)
        t = a * 1.36
        curve.append((24.4 * math.cos(t) ** 0.92, 78.6 + 32.2 * math.sin(t) ** 1.02))
    k.turned(lead, curve, 64, c)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        pts = [(cx + math.cos(a) * (r + 0.25), y, math.sin(a) * (r + 0.25)) for r, y in curve]
        k.pipe(rib, pts, [mix(1.0, 0.42, j / 14) for j in range(15)], 5)
        b = TAU * i / 16
        for lvl, w in ((3, 1.0), (6, 0.85), (9, 0.6)):
            r, y = curve[lvl]
            G = around(b, r, 0, cx, 0)
            k.box(rib, (1.5 * w, 1.9 * w, 1.6 * w), (0, y - 0.5, 0.1), G)
            k.box(pane, (0.85 * w, 1.1 * w, 0.1), (0, y - 0.1, 0.1 + 0.86 * w), G)
    top = curve[-1][1]
    q = curve[-1][0]
    k.turned(trim, [(q + 0.6, top - 1.2), (q + 1.0, top - 0.4), (q + 1.0, top + 0.2), (4.6, top + 0.3)], 32, c)
    k.turned(pane, [(3.1, top), (3.1, top + 9.4)], 16, c)
    for i in range(16):
        G = around(TAU * i / 16, 3.3, 0, cx, 0)
        k.box(trim, (0.62, 8.6, 1.3), (0, top + 0.2, 0.3), G)
    k.turned(trim, [(4.4, top + 8.4), (4.6, top + 9.2), (4.6, top + 9.7), (3.6, top + 9.9)], 24, c)
    for i in range(16):
        k.turned(trim, [(0.34, 0), (0.12, 1.2), (0.28, 1.5), (0.02, 2.3)], 5, around(TAU * i / 16, 4.2, 0, cx, 0)(0, top + 9.7, 0))
    k.turned(lead, [(3.5, top + 9.8), (2.9, top + 11.6), (1.1, top + 14.8), (0.45, top + 16.6)], 16, c)
    k.ball(gold, 1.25, (cx, top + 17.9, 0), (1, 1, 1), 12, 8)
    k.box(gold, (0.34, 5.0, 0.34), (cx, top + 19.0, 0))
    k.box(gold, (0.34, 0.34, 2.8), (cx, top + 21.9, 0))
    return k.node("st-peters", 9.0, 0.52, 14)


# --------------------------------------------------------------------- St Peter's Square
def st_peters_square():
    # Bernini's two arms of columns round the obelisk, +x away from the church.
    k = Kit()
    stone, trim = mat("stone", TRAVERTINE, 0.9), mat("carved", PALE, 0.88)
    granite, bronze = mat("sq_granite", 0xB07866, 0.6), mat("sq_bronze", 0x5C6650, 0.45, 0.6)
    water, tile = mat("sq_water", 0xDDE8EA, 0.2), mat("sq_roof", 0xB9A084, 0.9)
    H = 15.0
    rows = (67.4, 72.8, 78.2, 83.6)
    a0, a1, n = math.radians(18), math.radians(162), 37
    for e in (-1, 1):
        at = lambda t, r: (r * math.cos(t), e * (31.5 + r * math.sin(t)))  # noqa: E731, B023
        for i in range(n + 1):
            t = mix(a0, a1, i / n)
            for j, r in enumerate(rows):
                x, z = at(t, r)
                far = j in (1, 2)
                k.turned(stone if far else trim, [(0.98, 0), (0.98, 0.5), (0.76, 0.85), (0.72, 5.0), (0.62, 12.0), (0.86, 12.5), (0.95, 13.0)], 7 if far else 10, (x, 0.5, z), angle=60)
        ts = [mix(a0 - 0.02, a1 + 0.02, i / 48) for i in range(49)]
        P = lambda t, r, y: (at(t, r)[0], y, at(t, r)[1])  # noqa: E731, B023
        # Its floor, its beam and cornice, and its roof.
        prof = [(65.6, 0), (65.6, 0.5), (85.4, 0.5), (85.4, 0)]
        k.grid(stone, [[P(t, r, y) for t in ts] for r, y in prof], angle=20)
        prof = [(68.6, H - 1.5), (66.6, H - 1.5), (66.6, H + 0.6), (65.5, H + 1.3), (65.5, H + 1.8), (66.4, H + 1.9), (66.4, H + 2.1), (66.9, H + 2.1)]
        k.grid(trim, [[P(t, r, y) for t in ts] for r, y in prof], angle=20)
        k.grid(trim, [[P(t, 151 - r, y) for t in ts] for r, y in prof], angle=20)
        k.grid(tile, [[P(t, r, y) for t in ts] for r, y in ((66.9, H + 2.1), (75.5, H + 3.6), (84.1, H + 2.1))], angle=20)
        k.grid(stone, [[P(t, r, H - 1.5) for t in ts] for r in (68.6, 82.4)], angle=20)
        # The rail along the front, and saints on it, one over every other column.
        for r, y, w in ((66.5, H + 2.0, 0.35), (66.5, H + 3.2, 0.3)):
            k.grid(trim, [[P(t, r + d, y + u) for t in ts] for d, u in ((0, 0), (-0.25, 0), (-0.25, w), (0.25, w), (0.25, 0))], angle=20)
        for i in range(n * 4 + 1):
            t = mix(a0, a1, i / (n * 4))
            if i % 4:
                x, z = at(t, 66.5)
                k.box(trim, (0.28, 1.0, 0.28), (x, H + 2.3, z))
        for i in range(0, n + 1):
            t = mix(a0, a1, i / n)
            x, z = at(t, 66.5)
            k.box(trim, (1.1, 1.55, 1.1), (x, H + 2.0, z))
            person(k, trim, (x, H + 3.55, z), 3.1, 6)
        # Each arm's two ends and its middle are little temples of their own.
        for t in (a0 - 0.045, math.pi / 2, a1 + 0.045):
            for r, way in ((66.0, -1), (85.0, 1)):
                x, z = at(t, r)
                nx, nz = way * math.cos(t), way * e * math.sin(t)
                G = facing(x, z, nx, nz)
                for s in (-4.6, -1.7, 1.7, 4.6):
                    giant(k, trim, G, s, 0.9, 0.5, H - 1.5, 0.82, 10)
                k.box(trim, (12.0, 3.3, 3.0), (0, H - 1.5, 0.4), G)
                k.box(trim, (13.0, 0.6, 4.2), (0, H + 1.5, 0.6), G)
                k.add(trim, [G(-6.2, H + 2.1, 1.6), G(6.2, H + 2.1, 1.6), G(0, H + 5.0, 1.6), G(-6.2, H + 2.1, -8), G(6.2, H + 2.1, -8), G(0, H + 5.0, -8)], [(0, 1, 2), (0, 2, 5, 3), (2, 1, 4, 5)], 20)
    # The obelisk Caligula brought from Egypt, on its four lions.
    k.box(stone, (11.6, 0.5, 11.6), (0, 0, 0))
    k.box(stone, (9.4, 0.5, 9.4), (0, 0.5, 0))
    k.box(trim, (5.4, 1.2, 5.4), (0, 1.0, 0))
    k.box(granite, (4.3, 3.0, 4.3), (0, 2.2, 0))
    k.box(trim, (5.0, 0.7, 5.0), (0, 5.2, 0))
    k.box(granite, (3.8, 2.4, 3.8), (0, 5.9, 0))
    k.box(trim, (4.3, 0.5, 4.3), (0, 8.3, 0))
    for a in (-1, 1):
        for b in (-1, 1):
            k.ball(bronze, 0.55, (a * 1.35, 9.1, b * 1.35), (1.3, 0.8, 1.3), 7, 5)
    b0, b1, y0, y1 = 1.34, 0.9, 9.5, 33.0
    ring = lambda q, y: [(q, y, q), (-q, y, q), (-q, y, -q), (q, y, -q)]  # noqa: E731
    k.grid(granite, [ring(b0, y0), ring(b1, y1), ring(0.02, y1 + 1.9)], True, 20)
    k.turned(bronze, [(0.5, y1 + 1.2), (0.95, y1 + 2.0), (0.5, y1 + 2.7), (0.18, y1 + 3.2)], 8, (0, 0, 0))
    k.box(bronze, (0.16, 2.8, 0.16), (0, y1 + 3.0, 0))
    k.box(bronze, (0.16, 0.16, 1.6), (0, y1 + 4.7, 0))
    # The posts round it, and the two fountains.
    for i in range(16):
        a = TAU * i / 16
        k.turned(trim, [(0.36, 0), (0.28, 0.9), (0.33, 1.0), (0.05, 1.2)], 7, (math.cos(a) * 9.4, 0, math.sin(a) * 9.4))
    for e in (-1, 1):
        c = (0, 0, e * 56)
        k.turned(trim, [(8.4, 0), (8.4, 0.35), (7.6, 0.35), (7.6, 0.7), (7.3, 1.3), (7.7, 1.6), (7.3, 1.7), (6.9, 1.0)], 24, c)
        k.turned(water, [(7.0, 1.25), (0.05, 1.3)], 24, c)
        k.turned(trim, [(1.5, 0.8), (1.0, 2.0), (0.8, 4.4), (1.1, 5.0), (3.6, 5.7), (3.9, 6.1), (3.6, 6.15), (3.0, 5.9)], 20, c)
        k.turned(water, [(3.3, 6.0), (0.05, 6.05)], 16, c)
        k.turned(trim, [(0.7, 5.8), (0.45, 7.2), (0.8, 7.9), (1.6, 8.3), (1.6, 8.5), (0.9, 9.0), (0.05, 9.2)], 14, c)
        # (Water, falling over the edge of the upper bowl and playing on top.)
        for i in range(22):
            a = TAU * i / 22
            k.pipe(water, [(math.cos(a) * r, y, c[2] + math.sin(a) * r) for r, y in ((3.85, 6.12), (4.2, 5.6), (4.45, 3.8), (4.65, 1.3))], [0.09, 0.12, 0.1, 0.17], 4)
        k.turned(water, [(0.12, 12.6), (0.5, 12.2), (1.1, 10.8), (1.5, 8.6)], 9, c)
    return k.node("st-peters-square", 5.0, 0.5, 8)

# ----------------------------------------------------------------------- the Vittoriano
def vittoriano():
    # +x is the front, over Piazza Venezia: the stairs, the altar, the king on his horse, the long curved colonnade
    # and a chariot over each end, all in Brescia's white marble.
    k = Kit()
    stone, trim = mat("vt_marble", 0xE9E6DF, 0.8), mat("vt_carved", 0xF3F1EC, 0.75)
    bronze, dark = mat("vt_bronze", 0x4F5F52, 0.45, 0.6), mat("vt_dark", 0x3A3A3C, 1.0)
    pane, gold = glass(0x2E3338), mat("vt_gold", 0xC7A046, 0.4, 0.7)
    pave = mat("vt_floor", 0xD9D5CB, 0.9)

    def block(x0, x1, z0, z1, y0, y1, rusty=0):
        k.box(stone, (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, y0, (z0 + z1) / 2))
        k.box(trim, (x1 - x0 + 0.9, 0.7, z1 - z0 + 0.9), ((x0 + x1) / 2, y1 - 0.9, (z0 + z1) / 2))
        for i in range(rusty):
            y = mix(y0, y1 - 1.2, (i + 1) / (rusty + 1))
            k.box(trim, (x1 - x0 + 0.24, 0.12, z1 - z0 + 0.24), ((x0 + x1) / 2, y, (z0 + z1) / 2))

    # The lowest stairs, between two groups in gilded bronze.
    n = 16
    for i in range(n):
        k.box(stone, (74 - i * 1.55, 0.42, 41), (4 + (74 - i * 1.55) / 2, i * 0.42, 0))
    for e in (-1, 1):
        block(47, 78, e * 27 - 6.3, e * 27 + 6.3, 0, 5.4, 3)
        at = (70, 5.4, e * 27)
        k.box(trim, (7, 2.2, 5), at)
        person(k, gold, (70.8, 7.6, e * 27), 6.2, 9)
        for q in (-1, 1):
            person(k, gold, (69.2, 7.6, e * 27 + q * 1.7), 4.4, 7)
        block(30, 54, e * 41 - 20.5, e * 41 + 20.5, 0, 9.5, 5)
        # A pool against each foot of it, the two seas.
        k.box(trim, (10, 1.1, 17), (59, 0, e * 44))
        k.box(mat("vt_water", 0x6FA8B4, 0.15), (9, 0.1, 16), (59, 1.05, e * 44))
        person(k, trim, (55.4, 1.1, e * 44), 4.6, 9)
    block(4, 48, -61, 61, 0, 12.4, 5)
    for i in range(7):
        k.box(stone, (12 - i * 1.6, 0.8, 38), (46 + (12 - i * 1.6) / 2, 6.6 + i * 0.8, 0))
    # The altar: the wall of figures with Rome in the middle, the flame and its guards, the stairs either side.
    A = facing(27.6, 0, 1, 0)
    block(-6, 27, -31, 31, 12.4, 25, 0)
    k.relief(trim, A, -27, 27, 14.6, 21.6, 96, 14, lambda q, y: 0.75 * abs(math.sin(q * 1.9 + 0.8 * math.sin(q * 0.6))) ** 0.7 * math.sin(math.pi * min(1, max(0, (y - 14.6) / 6.4))) if abs(q) > 3.6 else 0.0)
    for q in range(8):
        flat(k, trim, A, (q - 3.5) * 7.9, 12.4, 23.6, 1.2, 0.8)
    k.arch(trim, A, -3.4, 3.4, 12.4, 23.6, 0, 1.9, 19.6, 13.4, 1.2, 8, (0.5, 0.2), gold)
    person(k, trim, A(0, 13.4, -0.3), 6.0, 10)
    for e in (-1, 1):
        k.turned(bronze, [(0.5, 0), (0.25, 0.5), (0.2, 1.6), (0.7, 2.0), (0.75, 2.4)], 10, A(e * 6.0, 12.4, 2.4))
    for e in (-1, 1):
        for i in range(24):
            k.box(stone, (25 - i * 1.0, 0.53, 14), (2 + (25 - i * 1.0) / 2, 12.4 + i * 0.53, e * 39))
        block(-6, 24, e * 53 - 8, e * 53 + 8, 12.4, 25, 4)
        rail(k, trim, facing(24, e * 53, 1, 0), -8, 8, 25, 1.2, -0.4, 0.8)
    rail(k, trim, A, -31, 31, 25, 1.2, -0.6, 0.8)
    # The king: a plinth ringed with Italy's cities, a horse twelve metres long.
    k.box(trim, (13.5, 1.6, 8.2), (12, 25, 0))
    k.box(stone, (11.5, 5.6, 6.2), (12, 26.6, 0))
    for ax, az in SIDES:
        F = facing(12 + ax * 5.75, az * 3.1, ax, az)
        half = 3.0 if ax else 5.6
        k.relief(trim, F, -half, half, 27.2, 31.4, 22, 8, lambda q, y: 0.4 * abs(math.sin(q * 2.4)) ** 0.6)
    k.box(trim, (12.6, 0.8, 7.2), (12, 32.2, 0))
    horse(k, bronze, (12.2, 33.0, 0), 10.6, 0.0, True)
    # The upper terrace, and the wall under the colonnade.
    block(-40, 4, -65, 65, 0, 25, 6)
    B = lambda z: -34.0 - 7.5 * (1 - (z / 37.0) ** 2)  # noqa: E731
    m = 24
    zs = [mix(-37.5, 37.5, i / m) for i in range(m + 1)]
    wall_ = lambda d, y: [(B(z) + d, y, z) for z in zs]  # noqa: E731
    for i in range(18):
        k.box(stone, (8.5 - i * 0.45, 0.5, 30), (-24 + (8.5 - i * 0.45) / 2 - 8, 25 + i * 0.5, 0))
    k.grid(stone, [wall_(8.5, 25), wall_(8.5, 34.2)], angle=20)
    k.grid(trim, [wall_(8.5, 33.4), wall_(9.0, 33.6), wall_(9.0, 34.4), wall_(-12, 34.4)], angle=20)
    k.grid(mat("vt_frieze", 0xDDD8CC, 0.85), [[(B(z) + 8.56 + 0.35 * abs(math.sin(z * 2.1)) * j, 27 + 4.6 * j / 1, z) for z in zs] for j in (0, 1)], angle=60)
    cols = 16
    for i in range(cols):
        z = mix(-35.4, 35.4, i / (cols - 1))
        slope = 15.0 * z / 37.0 ** 2
        l = math.hypot(1, slope)
        F = facing(B(z) + 6.6, z, 1 / l, -slope / l)
        giant(k, trim, F, 0, 0, 34.4, 49.6, 0.92, 14)
        person(k, trim, (B(z) + 6.7, 56.2, z), 4.2, 7)
        k.box(trim, (1.6, 1.0, 1.6), (B(z) + 6.7, 55.3, z))
    k.grid(trim, [wall_(4.9, 49.6), wall_(8.2, 49.6), wall_(8.2, 52.6), wall_(9.3, 53.2), wall_(9.3, 53.8), wall_(7.9, 54.0), wall_(7.9, 55.6), wall_(-3.0, 55.6)], angle=20)
    k.grid(stone, [wall_(-1.6, 34.4), wall_(-1.6, 49.6)], angle=20)
    k.grid(trim, [wall_(-3.0, 55.6), wall_(-3.0, 0)], angle=20)
    k.grid(trim, [wall_(4.9, 49.6), wall_(-1.6, 49.6)], angle=20)
    for i in range(cols - 1):
        z = mix(-35.4, 35.4, (i + 0.5) / (cols - 1))
        slope = 15.0 * z / 37.0 ** 2
        l = math.hypot(1, slope)
        F = facing(B(z) - 1.5, z, 1 / l, -slope / l)
        flat(k, trim, F, 2.36, 34.4, 49.6, 1.3, 0.4)
        k.relief(trim, F, -1.3, 1.3, 43.2, 47.6, 8, 8, lambda q, y: 0.25 * abs(math.sin(q * 2 + y)))
        if i % 3 == 1:
            k.poly(dark, F(-1.0, 34.4, 0.06), F(1.0, 34.4, 0.06), F(1.0, 41.4, 0.06), F(-1.0, 41.4, 0.06))
    # The temple at each end, and Unity and Liberty each in a chariot and four.
    for e in (-1, 1):
        c = e * 48.6
        block(-40, -18, c - 11.5, c + 11.5, 25, 34.4, 3)
        T = facing(-19.6, c, 1, 0)
        for s in (-8.2, -3.0, 3.0, 8.2):
            giant(k, trim, T, s, 0, 34.4, 49.6, 1.0, 14)
        for i in range(14):
            k.box(stone, (12 - i * 0.8, 0.67, 9), (-18 + (12 - i * 0.8) / 2, 25 + i * 0.67, c))
        k.box(stone, (17.5, 15.2, 18.6), (-31, 34.4, c))
        k.poly(dark, T(-2.0, 34.4, -2.6), T(2.0, 34.4, -2.6), T(2.0, 43.6, -2.6), T(-2.0, 43.6, -2.6))
        k.box(trim, (22.6, 3.2, 21.0), (-29.6, 49.6, c))
        k.box(trim, (24.8, 0.9, 23.2), (-29.6, 52.8, c))
        temple_front(k, stone, trim, facing(-18.6, c, 1, 0), 10.4, 53.7, 4.4, 5.0, 0.6)
        k.box(stone, (17.0, 6.4, 19.0), (-32.4, 53.7, c))
        k.box(trim, (18.2, 0.8, 20.2), (-32.4, 59.6, c))
        k.box(trim, (12, 1.2, 10), (-30, 60.4, c))
        for q in (-3.3, -1.1, 1.1, 3.3):
            horse(k, bronze, (-26.6, 61.6, c + q), 6.4, 0.0, False, 0.24)
        k.turned(bronze, [(2.0, 0), (2.2, 1.6), (1.9, 1.7), (1.7, 0.4)], 12, (-32.4, 61.8, c))
        for q in (-1.9, 1.9):
            k.ball(bronze, 1.25, (-32.6, 62.8, c + q), (1, 1, 0.12), 12, 8)
        statue(k, bronze, (-32.2, 62.2, c), 7.2, 0.0, True)
    k.box(pave, (43, 0.1, 128), (-18.4, 24.95, 0))
    return k.node("vittoriano", 8.0, 0.5, 12)


# -------------------------------------------------------------------- the Trevi Fountain
def trevi_fountain():
    # +x is the front: the palace whose whole side is a fountain, Oceanus in his arch, the rocks, the pool.
    k = Kit()
    stone, trim = mat("tv_stone", 0xDDD0B8, 0.88), mat("tv_carved", 0xEDE5D6, 0.82)
    plaster, tile = mat("tv_plaster", 0xCF9E72, 0.92), mat("tv_tile", 0xA8694A, 0.88)
    rock, water = mat("tv_rock", 0xD9CDB6, 0.95), mat("tv_water", 0x58B4C6, 0.12)
    foam, pane, dark = mat("tv_foam", 0xE8F4F6, 0.3), glass(0x2E3236), mat("tv_dark", 0x6A5C4C, 1.0)
    W, X = 24.6, 17.0
    F = facing(X, 0, 1, 0)
    M = facing(X + 2.2, 0, 1, 0)
    # The palace: ochre behind, with its rows of windows, and a roof of tiles.
    for ax, az in SIDES[:]:
        if ax == 1:
            continue
        far, half = (18.0, W) if ax else (W, 17.5)
        G = facing(ax * far - (0 if ax else 0.5), az * far, ax, az)
        k.poly(plaster, G(-half, 0), G(half, 0), G(half, 23.4), G(-half, 23.4))
        n = round(half / 2.6)
        for i in range(n):
            q = mix(-half, half, (i + 0.5) / n)
            for y, h, hd in ((1.6, 2.6, 0), (7.4, 3.2, 1 + i % 2), (13.2, 2.8, 0), (18.4, 2.0, 0)):
                window(k, trim, pane, G, q, y, 0.7, h, hd, 0, 0.25)
        k.cornice(trim, G, -half - 0.5, half + 0.5, [(0, 22.4), (0.9, 23.1), (0.9, 23.6), (0, 23.7)], False)
    k.grid(tile, [[(-18.6, 23.6, z), (-1, 27.2, mix(-14, 14, (z + W) / 2 / W)), (X, 23.6, z)] for z in (-W - 0.6, W + 0.6)], angle=20)
    for e in (-1, 1):
        k.poly(tile, (-18.6, 23.6, e * (W + 0.6)), (X, 23.6, e * (W + 0.6)), (-1, 27.2, e * 14))
    # The two wings: giant pilasters, two rows of framed windows.
    for e in (-1, 1):
        k.poly(stone, F(e * 8.6, 0), F(e * W, 0), F(e * W, 22.0), F(e * 8.6, 22.0))
        for q in (9.6, 14.3, 19.0, 23.7):
            flat(k, trim, F, e * q, 4.6, 19.2, 1.5, 0.6)
        for q in (11.95, 16.65, 21.35):
            window(k, trim, pane, F, e * q, 6.4, 1.0, 3.9, 1 if q != 16.65 else 2, 0, 0.5)
            window(k, trim, pane, F, e * q, 13.6, 0.95, 3.0, 0, 0, 0.45)
        a, b = sorted((e * 8.6, e * (W + 0.3)))
        k.cornice(trim, F, a, b, [(0, 19.2), (0.8, 19.4), (0.8, 20.6), (1.9, 21.4), (1.9, 21.9), (0.2, 22.2)], False)
        k.box(stone, (16, 1.3, 1.0), (e * 16.6, 22.1, -0.6), F)
        rail(k, trim, F, a, b, 23.2, 1.1, -0.4, 0.7)
        for q in (9.6, 14.3, 19.0, 23.7):
            k.turned(trim, [(0.45, 0), (0.6, 0.4), (0.3, 0.8), (0.55, 1.3), (0.1, 2.0)], 7, F(e * q, 24.3, -0.4))
    # The triumphal arch in the middle: four columns, Oceanus under a coffered shell, the pope's arms over all.
    for e in (-1, 1):
        S = facing(X + 1.1, e * 8.6, 0, e)
        k.poly(stone, S(-1.1, 0), S(1.1, 0), S(1.1, 27.6), S(-1.1, 27.6))
    k.arch(stone, M, -8.6, 8.6, 0, 19.2, 0, 3.1, 13.0, 4.6, 0.6, 14, (0.6, 0.3))
    # (The niche behind it is half round.)
    rows = []
    for y in (4.6, 13.0):
        rows.append([M(3.1 * math.cos(math.pi * i / 12), y, -0.6 - 3.4 * math.sin(math.pi * i / 12)) for i in range(13)])
    for j in range(1, 6):
        v = math.pi / 2 * j / 5
        rows.append([M(3.1 * math.cos(math.pi * i / 12) * math.cos(v), 13.0 + 3.1 * math.sin(v), -0.6 - 3.4 * math.sin(math.pi * i / 12) * math.cos(v)) for i in range(13)])
    k.grid(dark, rows, angle=70)
    for e in (-1, 1):
        for q in (4.4, 7.7):
            giant(k, trim, M, e * q, 0.95, 4.6, 19.2, 0.72, 16)
            k.box(stone, (2.1, 4.6, 2.4), (e * q, 0, 0.9), M)
        # Abundance and Health, each in a niche, and a panel over each.
        k.poly(dark, *[M(e * 6.05 + q, y, 0.04) for q, y in [(-0.85, 6.0), (0.85, 6.0)] + [(0.85 * math.cos(math.pi * j / 6), 10.6 + 0.85 * math.sin(math.pi * j / 6)) for j in range(7)]])
        sculpt.someone(k, trim, M(e * 6.05, 6.0, 0.25), 4.9, None, "bless" if e > 0 else "robe", 620, e > 0)
        k.relief(trim, M, e * 6.05 - 1.1, e * 6.05 + 1.1, 13.2, 16.6, 10, 10, lambda q, y: 0.3 * abs(math.sin(q * 3 + y * 2)))
        for q, pose in ((4.4, "robe"), (7.7, "bless")):
            sculpt.someone(k, trim, M(e * q, 21.9, 0.8), 3.4, None, pose, 320, e < 0)
    k.cornice(trim, M, -8.9, 8.9, [(0, 19.2), (1.8, 19.3), (1.8, 20.6), (2.7, 21.4), (2.7, 21.9), (0.2, 22.2)], True)
    k.poly(stone, M(-8.6, 21.9), M(8.6, 21.9), M(8.6, 27.0), M(-8.6, 27.0))
    k.box(trim, (7.4, 4.0, 0.3), (0, 22.4, 0.1), M)
    letters(k, mat("tv_ink", 0x5A5044, 0.8), M, "CLEMENS·XII·PONT·MAX", 0, 25.0, 0.62, 0.28, 6.4)
    letters(k, mat("tv_ink", 0x5A5044, 0.8), M, "AQVAM·VIRGINEM", 0, 23.9, 0.62, 0.28, 5.4)
    k.cornice(trim, M, -8.9, 8.9, [(0, 26.4), (0.8, 26.9), (0.8, 27.4), (-1.6, 27.7)], True)
    k.turned(trim, [(1.9, 0), (2.3, 1.4), (1.7, 3.0), (1.2, 3.6), (1.3, 4.6), (0.3, 5.3)], 14, M(0, 27.4, -0.3), (0.35, 1))
    for e in (-1, 1):
        k.pipe(trim, [M(e * 1.6, 27.6, 0), M(e * 3.0, 29.4, 0), M(e * 2.6, 31.0, 0)], [0.7, 0.55, 0.2], 6)
    # Oceanus on his shell, two winged sea horses and the tritons that lead them, on a tumble of rock.
    rnd = random.Random(8)

    def ground(q, v):
        """The rocks: how high and how far out, a share v of the way from the palace to the pool."""
        reach = 9.0 * (1.0 - 0.55 * (abs(q) / 22.5) ** 1.6) * (0.88 + 0.12 * math.sin(q * 1.7))
        step = v * 4 + 0.35 * math.sin(q * 1.13) + 0.25 * math.sin(q * 2.9 + v * 5)
        shelf = (math.floor(step) + ease((step - math.floor(step)) * 1.7 - 0.5)) / 4
        high = 4.9 * max(0.0, 1 - shelf) ** 0.85 * (0.75 + 0.25 * math.cos(q * 0.13)) + 0.35 * math.sin(q * 3.7 + v * 9) * math.sin(v * 11 + q) * (1 - v)
        return (-0.4 if v > 0.99 else max(0.35, high)), 0.2 + reach * v + (2.0 if abs(q) < 8.6 else 0) * (1 - v * 0.4)

    k.grid(rock, [[F(q, *ground(q, j / 14)) for q in [mix(-22.5, 22.5, i / 64) for i in range(65)]] for j in range(15)], angle=38)
    for i in range(46):  # (And loose blocks lying on it.)
        q = rnd.uniform(-21, 21)
        if abs(q) < 5.4:
            continue
        y, d = ground(q, rnd.uniform(0.1, 0.95))
        r = rnd.uniform(0.35, 0.95)
        a, b = rnd.uniform(0, 3), rnd.uniform(0.6, 1.0)
        k.turned(rock, [(r * 0.85, -r * 0.6), (r * 1.05, 0.0), (r * 0.9, r * 0.4), (r * 0.45, r * 0.62), (0.02, r * 0.6)], 7, F(q, y - r * 0.32, d), (1.35, b), turn=a, angle=30)
    # (The shell is his chariot: ribs that open behind and under him.)
    for i in range(15):
        a = math.pi * i / 14
        rows = [M(math.cos(a + o) * r * 1.15, 4.9 + 0.15 * r * r * (0.6 + 0.4 * math.sin(a)) + (0.16 if o == 0 else 0), 1.5 - math.sin(a + o) * r * 0.5 + 0.6) for o in (-0.11, 0, 0.11) for r in (0.3, 1.2, 2.1, 2.7)]
        k.grid(trim, [rows[0:4], rows[4:8], rows[8:12]], angle=50)
    k.turned(trim, [(0.5, 0), (1.7, 0.3), (2.0, 1.0), (1.3, 1.25), (0.05, 1.3)], 16, M(0, 4.7, 2.2), (0.8, 1))
    sculpt.someone(k, trim, M(0, 5.95, 1.9), 5.9, 0.0, "god", 1700, False)
    k.pipe(trim, [M(1.18, 9.6, 3.0), M(1.62, 10.7, 3.5)], [0.09, 0.07], 5)
    for e in (-1, 1):
        # (The calm one on the right, the wild one on the left.)
        sculpt.steed(k, trim, M(e * 4.9, 2.3 if e > 0 else 2.5, 5.0), 5.2, e * 0.55, "sea", 1100, e > 0)
        at = M(e * 4.6, 2.8, 3.4)
        k.pipe(trim, [at, M(e * 4.2, 3.0, 1.9), M(e * 3.2, 3.9, 1.5), M(e * 3.0, 4.9, 1.9)], [0.85, 0.6, 0.32, 0.12], 9)
        k.add(trim, [M(e * 3.0, 4.7, 1.8), M(e * 2.3, 5.6, 1.9), M(e * 3.0, 5.2, 2.1), M(e * 3.7, 5.7, 1.9)], [(0, 1, 2), (0, 2, 3)], 60)
        sculpt.someone(k, trim, M(e * 7.0, 2.4, 6.3), 3.9, e * 0.2 - 0.2, "stride", 760, e > 0)
        k.pipe(trim, [M(e * 7.0, 2.7, 6.2), M(e * 7.6, 2.3, 5.4), M(e * 8.4, 2.6, 5.0)], [0.4, 0.34, 0.1], 7)
    # The water down three great basins, each spilling over its round lip into the next, and the pool.
    for w, deep, y, d, drop, on in ((2.7, 1.9, 4.45, 3.5, 1.4, 5.0), (4.0, 2.3, 3.05, 5.0, 1.25, 7.0), (5.5, 2.7, 1.8, 6.9, 1.1, 0)):
        k.turned(rock, [(0.45, -1.1), (0.82, -0.62), (0.98, -0.2), (1.0, 0.0), (0.94, 0.05), (0.88, -0.08)], 34, M(0, y, d), (deep, w), angle=40)
        k.poly(water, *[M(math.cos(TAU * i / 34) * w * 0.9, y - 0.05, d + math.sin(TAU * i / 34) * deep * 0.9) for i in range(34)])
        rows = []
        for v in (0, 0.12, 0.35, 0.65, 1):
            out = 0.95 + 0.10 * v ** 0.5 + 0.02 * v
            rows.append([M(math.cos(math.pi * (0.08 + 0.84 * i / 26)) * w * out, y + 0.09 - drop * v ** 1.5, d + math.sin(math.pi * (0.08 + 0.84 * i / 26)) * deep * out + 0.06 * math.sin(i * 2.3) * v) for i in range(27)])
        k.grid(foam, rows, angle=60)
    for e in (-1, 1):
        for q in (10, 13.5, 17, 20):
            # (Down over the rocks in thin sheets.)
            wide = 0.75 if q < 15 else 0.5
            k.grid(foam, [[F(e * q + o * wide * (0.6 + 0.5 * v), max(0.8, ground(e * q + o * wide, v)[0]) + 0.1 + 0.05 * math.sin(o * 9 + v * 20), ground(e * q + o * wide, v)[1] + 0.12) for o in (-1, -0.5, 0, 0.5, 1)] for v in [0.12 + 0.88 * t / 12 for t in range(13)]], angle=60)
    rim = [(X + 1, -22.6)] + [(X + 9 + 10.5 * math.sin(math.pi * i / 16) ** 0.7, -22.6 + 45.2 * i / 16) for i in range(17)] + [(X + 1, 22.6)]
    k.poly(water, *[(x, 0.75, z) for x, z in rim])
    for y, d0, d1, m in ((1.05, 0.0, 1.0, trim),):
        out = [(X + 9 + d1 + (10.5 + 0.0) * math.sin(math.pi * i / 16) ** 0.7, -22.6 * (1 + d1 / 24) + 45.2 * (1 + d1 / 24) * i / 16) for i in range(17)]
        ins = rim[1:-1]
        k.grid(m, [[(x, -0.7, z) for x, z in out], [(x, y, z) for x, z in out], [(x, y, z) for x, z in ins], [(x, 0.5, z) for x, z in ins]], angle=30)
    return k.node("trevi-fountain", 6.0, 0.48, 12)


# ---------------------------------------------------------------------- triumphal arches
def triumphal(name, wide, deep, tall, middle, sides, attic, colour, words, figures, free=True, more=None, shaft=None):
    """One big arch, or one between two lesser ones: middle, sides ( half its width, how high its head springs );
    shaft: its columns' own colour; more( kit ): what else stands on it."""
    k = Kit()
    stone, trim = mat("stone", colour, 0.9), mat("carved", PALE, 0.86)
    inside, ink = mat("ar_inside", 0xB9A98C, 0.95), mat("ar_ink", 0x5A5044, 0.85)
    hx, hz = deep / 2, wide / 2
    c = (middle[0] + hz) / 2 + (0.3 if sides else 0.0)
    for way in (-1, 1):
        F = facing(way * hx, 0, way, 0)
        cut = middle[0] + 1.1
        k.arch(stone, F, -cut, cut, 0, attic, 0, middle[0], middle[1], 0, hx, 14, (0.75, 0.28), None, inside=inside)
        k.box(trim, (1.0, 1.7, 0.9), (0, middle[1] + middle[0] - 0.1, 0.2), F)
        for e in (-1, 1):
            a, b = sorted((e * cut, e * hz))
            if sides:
                k.arch(stone, F, a, b, 0, attic, e * c, sides[0], sides[1], 0, hx, 10, (0.45, 0.2), None, inside=inside)
                y = sides[1] + sides[0]
                k.relief(trim, F, e * c - sides[0], e * c + sides[0], y + 0.7, y + 1.7, 24, 5, lambda q, h: 0.22 * abs(math.sin(q * 5)))
                for q in (-0.5, 0.5):
                    r = min(1.15, (attic - y - 2.6) / 2)
                    at = e * c + q * (sides[0] * 1.7)
                    k.poly(trim, *[F(at + r * math.cos(TAU * j / 18), y + 2.2 + r + r * math.sin(TAU * j / 18), 0.14) for j in range(18)])
                    k.poly(inside, *[F(at + r * 0.8 * math.cos(TAU * j / 16), y + 2.2 + r + r * 0.8 * math.sin(TAU * j / 16), 0.17) for j in range(16)])
            else:
                k.poly(stone, F(a, 0), F(b, 0), F(b, attic), F(a, attic))
                window(k, trim, stone, F, (a + b) / 2, attic * 0.42, 0.75, 2.6, 0, 0, 0.3)
        # Victories in the corners over the middle arch, and four columns on tall feet.
        for e in (-1, 1):
            k.relief(trim, F, *sorted((e * middle[0] * 0.42, e * (middle[0] + 0.2))), middle[1] + middle[0] * 0.95, attic - 0.4, 10, 6, lambda q, y: 0.25 * abs(math.sin(q * 3 + y * 1.6)))
        feet = (hz - 0.9, middle[0] + 1.35)
        d = 1.0 if free else 0.05
        for e in (-1, 1):
            for q in feet:
                k.box(trim, (1.75, attic * 0.24, 1.0 + d), (e * q, 0, d / 2), F)
                giant(k, mat("ar_shaft", shaft, 0.6) if shaft else trim, F, e * q, d, attic * 0.24, attic, 0.5 if tall > 18 else 0.42, 12)
                k.box(trim, (1.6, attic * 0.15, 0.9 + d), (e * q, attic, d / 2), F)
                if figures:
                    k.box(trim, (1.35, 0.7, 1.2), (e * q, attic * 1.17, d * 0.7), F)
                    person(k, trim, F(e * q, attic * 1.17 + 0.7, d * 0.7), 3.0, 8)
        k.cornice(trim, F, -hz - 0.1, hz + 0.1, [(0, attic), (0.2, attic + 0.1), (0.2, attic * 1.1), (0.95, attic * 1.14), (0.95, attic * 1.17), (0.05, attic * 1.19)], True)
        k.poly(stone, F(-hz + 0.2, attic * 1.15, -0.2), F(hz - 0.2, attic * 1.15, -0.2), F(hz - 0.2, tall, -0.2), F(-hz + 0.2, tall, -0.2))
        half = (middle[0] + 0.6) if sides and figures else hz - 0.9
        k.box(trim, (2 * half, tall - attic * 1.19 - 1.5, 0.25), (0, attic * 1.19 + 0.4, -0.15), F)
        n = len(words)
        for i, w in enumerate(words):
            gap = (tall - attic * 1.19 - 2.1) / n
            letters(k, ink, F, w, 0, tall - 1.5 - gap * (i + 0.86), gap * 0.62, 0.02, 2 * half - 0.8)
        if figures:
            for e in (-1, 1):
                k.relief(trim, F, *sorted((e * (middle[0] + 1.9), e * (hz - 1.5))), attic * 1.19 + 0.5, tall - 1.2, 20, 14, lambda q, y: 0.3 * abs(math.sin(q * 2.6 + math.sin(y * 1.8))))
        k.cornice(trim, F, -hz - 0.1, hz + 0.1, [(-0.2, tall - 1.0), (0.45, tall - 0.6), (0.45, tall - 0.1), (-hx, tall)], True)
    for e in (-1, 1):
        S = facing(0, e * hz, 0, e)
        k.poly(stone, S(-hx, 0), S(hx, 0), S(hx, tall), S(-hx, tall))
        k.cornice(trim, S, -hx - 0.9, hx + 0.9, [(0, attic), (0.2, attic + 0.1), (0.2, attic * 1.1), (0.7, attic * 1.14), (0.7, attic * 1.17), (0.05, attic * 1.19)], False)
        k.cornice(trim, S, -hx - 0.4, hx + 0.4, [(0, tall - 1.0), (0.45, tall - 0.6), (0.45, tall - 0.1), (0, tall)], False)
    if more:
        more(k)
    return k.node(name, 3.0, 0.5, 10)


def arch_of_constantine():
    return triumphal("arch-of-constantine", 25.9, 7.4, 21.0, (3.25, 8.2), (1.7, 5.7), 13.0, 0xD6CAB4, ("IMP·CAES·FL·CONSTANTINO·MAXIMO", "P·F·AVGVSTO·S·P·Q·R", "QVOD·INSTINCTV·DIVINITATIS", "ARCVM·TRIVMPHIS·INSIGNEM·DICAVIT"), True)


def arch_of_severus():
    return triumphal("arch-of-severus", 23.3, 11.2, 20.9, (3.5, 8.6), (1.5, 6.3), 14.0, 0xCDC2AE, ("IMP·CAES·LVCIO·SEPTIMIO·SEVERO", "PARTHICO·ARABICO·PONTIFIC·MAXIMO", "OPTIMIS·FORTISSIMISQVE·PRINCIPIBVS", "S·P·Q·R"), False)


def arch_of_titus():
    return triumphal("arch-of-titus", 13.5, 4.75, 15.4, (2.68, 5.6), None, 9.4, 0xDDD3C0, ("SENATVS", "POPVLVSQVE·ROMANVS", "DIVO·TITO·DIVI·VESPASIANI·F", "VESPASIANO·AVGVSTO"), False, False)


# -------------------------------------------------------------- the two emperors' columns
def column_of(name, base, shaft, saint):
    k = Kit()
    stone, relief, trim = mat("stone", 0xCFC4AE, 0.9), mat("cl_relief", 0xD9CFBC, 0.88), mat("carved", PALE, 0.86)
    bronze, dark = mat("cl_bronze", 0x5C6650, 0.45, 0.6), mat("cl_dark", 0x2A2622, 1.0)
    k.box(stone, (8.4, 0.5, 8.4), (0, 0, 0))
    k.box(trim, (6.6, 0.8, 6.6), (0, 0.5, 0))
    k.box(stone, (5.6, base - 2.4, 5.6), (0, 1.3, 0))
    for ax, az in SIDES:
        F = facing(ax * 2.8, az * 2.8, ax, az)
        k.relief(relief, F, -2.4, 2.4, 1.6, base - 1.5, 22, 14, lambda q, y: 0.16 * abs(math.sin(q * 3.1 + math.sin(y * 2.2)) * math.cos(y * 2.7 + q)))
    k.poly(dark, *[facing(2.8, 0, 1, 0)(q, y, 0.2) for q, y in ((-0.6, 0.6), (0.6, 0.6), (0.6, 2.9), (-0.6, 2.9))])
    k.box(trim, (6.6, 1.0, 6.6), (0, base - 1.1, 0))
    y0, y1 = base + 1.2, base + shaft - 1.5
    k.turned(trim, [(2.7, base - 0.1), (2.7, base + 0.4), (2.4, base + 0.8), (2.1, base + 1.2)], 24, (0, 0, 0))
    n, rows, turns = 40, 138, 23
    out = []
    for i in range(rows + 1):
        t = i / rows
        row = []
        for j in range(n):
            a = TAU * j / n
            u = (t * turns - j / n) % 1.0
            edge = 0.07 if u < 0.16 or u > 0.9 else 0.0
            folk = 0.07 * abs(math.sin(a * 17 + math.floor(t * turns - j / n) * 2.1)) * math.sin(math.pi * min(1, max(0, (u - 0.16) / 0.74)))
            r = mix(1.86, 1.62, t) + edge + folk
            row.append((math.cos(a) * r, mix(y0, y1, t), math.sin(a) * r))
        out.append(row)
    k.grid(relief, out, True, 45)
    top = base + shaft
    k.turned(trim, [(1.65, y1 - 0.1), (1.8, y1 + 0.3), (2.35, y1 + 0.9)], 24, (0, 0, 0))
    k.box(trim, (4.9, 0.7, 4.9), (0, top - 0.7, 0))
    for ax, az in SIDES:
        rail(k, bronze, facing(ax * 2.3, az * 2.3, ax, az), -2.3, 2.3, top, 1.0, 0, 0.5)
    k.turned(stone, [(1.35, top), (1.35, top + 2.6), (1.55, top + 2.8), (0.9, top + 3.2), (0.7, top + 3.6)], 16, (0, 0, 0))
    statue(k, bronze, (0, top + 3.6, 0), saint)
    return k.node(name, 3.0, 0.5, 14)


def trajans_column():
    return column_of("trajans-column", 5.6, 29.8, 4.0)


def marcus_aurelius_column():
    return column_of("marcus-aurelius-column", 10.1, 29.6, 4.0)


# ------------------------------------------------------------------ Santa Maria Maggiore
def santa_maria_maggiore():
    # +x is the front: Fuga's loggia between two palaces, the tallest bell tower in Rome, two domes.
    k = Kit()
    stone, trim = mat("stone", TRAVERTINE, 0.9), mat("carved", PALE, 0.87)
    brick, plaster = mat("mm_brick", 0xB57F58, 0.93), mat("mm_plaster", 0xE0C9A2, 0.92)
    lead, tile = mat("mm_lead", 0x94A0A6, 0.55, 0.15), mat("mm_tile", 0xA8694A, 0.88)
    pane, dark, gold = glass(0x2E3236), mat("mm_dark", 0x2A2420, 1.0), mat("mm_gold", 0xC79A48, 0.5, 0.4)
    F = facing(50.5, 0, 1, 0)
    # The loggia: five openings, and three over them with the old mosaics glinting inside.
    for m, h in ((0, 2.6), (-7.0, 2.0), (7.0, 2.0), (-12.2, 1.5), (12.2, 1.5)):
        a, b = m - (3.6 if m == 0 else 3.4 if abs(m) == 7 else 1.8), m + (3.6 if m == 0 else 3.4 if abs(m) == 7 else 1.8)
        k.arch(stone, F, a, b, 0.9, 12.0, m, h, 6.6, 1.4, 5.0, 8, (0.4, 0.2), dark)
    for m, h in ((0, 2.7), (-7.4, 2.3), (7.4, 2.3)):
        a, b = m - 3.7, m + 3.7
        k.arch(stone, F, a, b, 13.6, 23.4, m, h, 18.4, 14.8, 5.0, 10, (0.45, 0.2), gold)
        rail(k, trim, F, m - h, m + h, 14.8, 1.1, -0.3, 0.7)
    for q in (-14.0, -10.4, -3.7, 3.7, 10.4, 14.0):
        giant(k, trim, F, q, 0.7, 1.4, 12.0, 0.55, 12)
    for q in (-11.1, -3.7, 3.7, 11.1):
        giant(k, trim, F, q, 0.6, 14.4, 23.4, 0.48, 12)
    k.box(stone, (30, 1.4, 1.8), (0, 0, 0.4), F)
    k.cornice(trim, F, -14.4, 14.4, [(0, 12.0), (1.0, 12.1), (1.0, 13.0), (1.9, 13.5), (1.9, 13.9), (0, 14.2)], True)
    k.cornice(trim, F, -11.8, 11.8, [(0, 23.4), (0.9, 23.5), (0.9, 24.4), (1.8, 24.9), (1.8, 25.3), (0, 25.6)], True)
    temple_front(k, stone, trim, facing(51.4, 0, 1, 0), 4.6, 25.4, 2.6, 2.0, 0.5, False)
    rail(k, trim, F, -11.4, 11.4, 25.5, 1.3, -0.4, 0.9)
    for q in (-11.1, -7.4, -3.7, 3.7, 7.4, 11.1):
        person(k, trim, F(q, 26.6, -0.2), 3.4, 8)
    person(k, trim, F(0, 28.6, -0.2), 4.2, 9)
    for i in range(6):
        k.box(stone, (30 + i * 0.4, 0.23, 1.0), (0, 0.23 * (5 - i), 1.6 + i * 0.6), F)
    # The palace either side of it, five floors, in pale plaster.
    for e in (-1, 1):
        for (x0, x1, z0, z1, y1) in ((9, 50, 14.4, 38, 25.5),):
            for ax, az in SIDES:
                far, half, mx, mz = ((x1 if ax > 0 else -x0), (z1 - z0) / 2, 0, e * (z0 + z1) / 2) if ax else (((z1 - z0) / 2), (x1 - x0) / 2, (x0 + x1) / 2, e * (z0 + z1) / 2)
                G = facing(mx + ax * far, mz + az * far, ax, az)
                k.poly(plaster, G(-half, 0), G(half, 0), G(half, y1), G(-half, y1))
                n = max(2, round(half / 2.2))
                for i in range(n):
                    q = mix(-half, half, (i + 0.5) / n)
                    for y, h, hd in ((2.0, 2.6, 0), (6.8, 1.6, 0), (10.6, 3.4, 1 + i % 2), (16.4, 2.8, 0), (21.2, 2.0, 0)):
                        window(k, trim, pane, G, q, y, 0.7, h, hd, 0, 0.25)
                for q in (-half + 0.7, half - 0.7):
                    k.box(trim, (1.4, y1, 0.25), (q, 0, 0.1), G)
                k.cornice(trim, G, -half - 0.6, half + 0.6, [(0, y1 - 1.2), (1.1, y1 - 0.4), (1.1, y1 + 0.1), (0, y1 + 0.3)], False)
            k.box(tile, (x1 - x0, 0.5, z1 - z0), ((x0 + x1) / 2, y1, e * (z0 + z1) / 2))
    # The nave and its aisles.
    for e in (-1, 1):
        A = facing(-4, e * 16.5, 0, e)
        k.poly(brick, A(-38, 0), A(38, 0), A(38, 15), A(-38, 15))
        B = facing(-0, e * 10.5, 0, e)
        k.poly(plaster, B(-42, 15), B(42, 15), B(42, 24.6), B(-42, 24.6))
        for i in range(12):
            window(k, trim, pane, B, -38 + i * 6.9, 17.2, 1.2, 4.6, 0, 0, 0.3)
        k.cornice(trim, B, -42, 42, [(0, 23.6), (0.8, 24.2), (0.8, 24.8), (0, 25)], False)
        k.poly(tile, (-42, 15, e * 16.8), (34, 15, e * 16.8), (34, 17, e * 10.5), (-42, 17, e * 10.5))
    k.grid(tile, [[(x, 24.8, -11.4), (x, 29.4, 0), (x, 24.8, 11.4)] for x in (-42, 45)], angle=20)
    k.poly(plaster, (45, 24.8, 11), (45, 24.8, -11), (45, 29.2, 0))
    # The end over the Esquiline: a round apse between the two chapels' fronts, and their domes.
    c = (-42, 0, 0)
    k.turned(stone, [(9.2, 0), (9.2, 21.4), (10.0, 22.0), (10.0, 22.6), (9.2, 23)], 24, c)
    k.turned(lead, [(9.4, 23), (6.4, 25.6), (0.05, 27.2)], 24, c)
    for i in range(7):
        a = math.pi / 2 + math.pi * (i + 0.5) / 7
        G = around(a, 9.2, 0, -42, 0)
        flat(k, trim, around(a - math.pi / 14, 9.2, 0, -42, 0), 0, 3, 20.6, 1.0, 0.4)
        window(k, trim, pane, G, 0, 11.5, 0.95, 4.2, 1 + i % 2, 0, 0.4)
    for e in (-1, 1):
        for x0, x1, z0, z1, y1 in ((-43, -4, 16.5, 38, 21.0),):
            for ax, az in SIDES:
                far, half, mx, mz = ((x1 if ax > 0 else -x0), (z1 - z0) / 2, 0, e * (z0 + z1) / 2) if ax else (((z1 - z0) / 2), (x1 - x0) / 2, (x0 + x1) / 2, e * (z0 + z1) / 2)
                G = facing(mx + ax * far, mz + az * far, ax, az)
                k.poly(stone, G(-half, 0), G(half, 0), G(half, y1 + 2.4), G(-half, y1 + 2.4))
                n = max(2, round(half / 3.4))
                for i in range(n):
                    window(k, trim, pane if i % 2 else dark, G, mix(-half, half, (i + 0.5) / n), 8.0, 1.0, 4.4, 1 + i % 2, 0, 0.4)
                    flat(k, trim, G, mix(-half, half, i / n) + 0.8, 2.4, y1, 1.2, 0.4)
                k.cornice(trim, G, -half - 0.6, half + 0.6, [(0, y1 - 0.4), (1.0, y1 + 0.3), (1.0, y1 + 0.9), (0, y1 + 1.1)], False)
                rail(k, trim, G, -half, half, y1 + 2.2, 1.1, -0.3, 1.0)
            k.box(lead, (x1 - x0, 0.3, z1 - z0), ((x0 + x1) / 2, y1 + 2.2, e * (z0 + z1) / 2))
        cupola(k, stone, trim, lead, pane, (-15.5, e * 28.6), 8.2, 23.2, 9.6, 8.6, 5.6)
    # The bell tower: brick, arcades up every side, a clock, a tall point.
    tx, tz, h = 38.0, -13.6, 3.9
    for ax, az in SIDES:
        G = facing(tx + ax * h, tz + az * h, ax, az)
        k.poly(brick, G(-h, 0), G(h, 0), G(h, 30), G(-h, 30))
        for y0, y1, m in ((30, 38.5, 1), (38.5, 47, 2), (47, 55, 2)):
            for i in range(m):
                a, b = mix(-h, h, i / m), mix(-h, h, (i + 1) / m)
                k.arch(brick, G, a, b, y0, y1 - 0.6, (a + b) / 2, 1.3 if m == 1 else 1.1, y0 + 4.4, y0 + 1.4, 0.6, 7, (0.3, 0.14), dark)
            k.cornice(trim, G, -h - 0.3, h + 0.3, [(0, y1 - 0.9), (0.55, y1 - 0.4), (0.55, y1), (0, y1 + 0.1)], False)
        for r, m, d in ((1.75, trim, 0.1), (1.45, mat("mm_face", 0xF0E9DA, 0.7), 0.16)):
            k.poly(m, *[G(r * math.cos(TAU * j / 20), 27.0 + r * math.sin(TAU * j / 20), d) for j in range(20)])
        for a, l in ((0.9, 1.1), (3.4, 0.8)):
            k.pipe(dark, [G(0, 27.0, 0.24), G(l * math.sin(a), 27.0 + l * math.cos(a), 0.24)], 0.06, 4)
    k.grid(lead, [[(tx - 4.3, 55, tz - 4.3), (tx + 4.3, 55, tz - 4.3), (tx + 4.3, 55, tz + 4.3), (tx - 4.3, 55, tz + 4.3)], [(tx - 2.4, 60, tz - 2.4), (tx + 2.4, 60, tz - 2.4), (tx + 2.4, 60, tz + 2.4), (tx - 2.4, 60, tz + 2.4)], [(tx - 0.2, 73, tz - 0.2), (tx + 0.2, 73, tz - 0.2), (tx + 0.2, 73, tz + 0.2), (tx - 0.2, 73, tz + 0.2)]], True, 20)
    k.ball(gold, 0.55, (tx, 73.4, tz), (1, 1, 1), 8, 6)
    k.box(gold, (0.12, 2.2, 0.12), (tx, 73.8, tz))
    k.box(gold, (0.12, 0.12, 1.2), (tx, 75.2, tz))
    return k.node("santa-maria-maggiore", 8.0, 0.5, 12)


# ----------------------------------------------------------------- St John in the Lateran
def lateran():
    # +x is the front: Galilei's giant order and fifteen figures against the sky.
    k = Kit()
    stone, trim = mat("stone", TRAVERTINE, 0.9), mat("carved", PALE, 0.87)
    plaster, tile = mat("lt_plaster", 0xDDB98C, 0.92), mat("lt_tile", 0xA8694A, 0.88)
    brick, pane, dark = mat("lt_brick", 0xB58A62, 0.93), glass(0x2E3236), mat("lt_dark", 0x2A2420, 1.0)
    C = -8.0
    F = facing(73.0, C, 1, 0)
    W = 27.0
    edges = ((-W, -17.4, 2.6), (-17.4, -6.0, 3.4), (-6.0, 6.0, 3.6), (6.0, 17.4, 3.4), (17.4, W, 2.6))
    for a, b, h in edges:
        m = (a + b) / 2
        k.arch(stone, F, a, b, 0, 14.4, m, h * 0.82, 9.6, 1.6, 6.0, 10, (0.4, 0.2), dark)
        k.arch(stone, F, a, b, 14.4, 27.0, m, h * 0.82, 21.2, 16.0, 6.0, 10, (0.4, 0.2), dark)
        rail(k, trim, F, m - h * 0.8, m + h * 0.8, 16.0, 1.2, -0.3, 0.7)
    for q in (-26, -18.6, -16.2, 16.2, 18.6, 26):
        flat(k, trim, F, q, 3.4, 27.0, 2.0, 0.8)
    for q in (-7.4, -4.9, 4.9, 7.4):
        giant(k, trim, F, q, 0.9, 3.4, 27.0, 1.0, 16)
        k.box(trim, (2.9, 3.4, 2.6), (q, 0, 0.8), F)
    k.cornice(trim, F, -W - 0.4, W + 0.4, [(0, 27.0), (0.9, 27.1), (0.9, 30.0), (2.6, 30.9), (2.6, 31.7), (0.2, 32.1)], True)
    letters(k, mat("lt_ink", 0x4A4238, 0.8), F, "CLEMENS XII PONT MAX ANNO V CHRISTO SALVATORI IN HON SS IOAN BAPT ET EVANG", 0, 28.0, 1.2, 0.94, 50)
    temple_front(k, stone, trim, facing(75.0, C, 1, 0), 8.4, 32.0, 4.2, 3.0, 0.7, False)
    k.poly(stone, F(-W, 31.6, -0.4), F(W, 31.6, -0.4), F(W, 34.2, -0.4), F(-W, 34.2, -0.4))
    rail(k, trim, F, -W, -9.6, 34.0, 1.5, -0.4, 1.1)
    rail(k, trim, F, 9.6, W, 34.0, 1.5, -0.4, 1.1)
    k.box(trim, (12.5, 5.6, 3.6), (0, 34.6, -0.6), F)
    k.box(trim, (13.6, 0.6, 4.4), (0, 40.0, -0.6), F)
    person(k, trim, F(0, 40.4, -0.4), 7.4, 10)
    k.box(trim, (0.16, 6.0, 0.16), (1.6, 41.4, -0.1), F)
    k.box(trim, (1.4, 0.16, 0.16), (1.6, 45.6, -0.1), F)
    for i in range(7):
        for e in (-1, 1):
            q = e * (8.6 + i * 2.95)
            k.box(trim, (1.5, 1.5, 1.5), (q, 34.2, -0.4), F)
            person(k, trim, F(q, 35.7, -0.4), 6.0, 8)
    for i in range(7):
        k.box(stone, (56 + i, 0.23, 1.1), (0, 0.23 * (6 - i), 2.2 + i * 0.7), F)
    for e in (-1, 1):
        S = facing(66.0, C + e * W, 0, e)
        k.poly(stone, S(-7, 0), S(7, 0), S(7, 33.6), S(-7, 33.6))
        flat(k, trim, S, 0, 3.4, 27, 2.0, 0.6)
        k.cornice(trim, S, -7.3, 7.3, [(0, 27.0), (0.9, 27.1), (0.9, 30.0), (2.4, 30.9), (2.4, 31.7), (0.2, 32.1)], False)
    k.poly(stone, (59, 0, C - W), (59, 34, C - W), (59, 34, C + W), (59, 0, C + W))
    k.poly(tile, (59, 33.8, C - W), (72.6, 33.8, C - W), (72.6, 33.8, C + W), (59, 33.8, C + W))

    def house(x0, x1, z0, z1, y1, m, floors, court=False, lift=2.6):
        for ax, az in SIDES:
            far, half, mx, mz = ((x1 if ax > 0 else -x0), (z1 - z0) / 2, 0, (z0 + z1) / 2) if ax else ((z1 if az > 0 else -z0), (x1 - x0) / 2, (x0 + x1) / 2, 0)
            G = facing(mx + ax * far, mz + az * far, ax, az)
            k.poly(m, G(-half, 0), G(half, 0), G(half, y1), G(-half, y1))
            n = max(2, round(half / 2.7))
            for i in range(n):
                q = mix(-half, half, (i + 0.5) / n)
                for y, h, hd in floors:
                    window(k, trim, pane, G, q, y, 0.85, h, hd and 1 + i % 2, 0, 0.3)
            k.cornice(trim, G, -half - 0.8, half + 0.8, [(0, y1 - 1.5), (1.3, y1 - 0.5), (1.3, y1), (0, y1 + 0.2)], False)
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        rx, rz = max(0.05, (x1 - x0 - (z1 - z0)) / 2), max(0.05, (z1 - z0 - (x1 - x0)) / 2)
        ring = [(x0 - 1, y1, z0 - 1), (x1 + 1, y1, z0 - 1), (x1 + 1, y1, z1 + 1), (x0 - 1, y1, z1 + 1)]
        top = [(cx - rx, y1 + lift, cz - rz), (cx + rx, y1 + lift, cz - rz), (cx + rx, y1 + lift, cz + rz), (cx - rx, y1 + lift, cz + rz)]
        k.grid(tile, [ring, top], True, 15)
        k.poly(tile, *top)

    # The nave, the aisles, the transept; the popes' old palace beside them.
    house(-72, 59, C - 13, C + 13, 27.0, brick, ((19.0, 4.4, False),), lift=5.0)
    house(-40, 59, C - 25, C + 25, 14.0, brick, ((6.0, 3.6, False),), lift=0.8)
    house(-43, -21, -57, 57, 24.0, plaster, ((9.0, 4.0, True), (16.4, 3.2, False)), lift=4.0)
    house(-21, 28, 20, 58, 26.5, plaster, ((3.0, 3.4, False), (10.0, 4.4, True), (18.6, 3.8, True)), lift=2.2)
    # The transept's own two bell towers, and the loggia of blessings below them.
    for e in (-1, 1):
        at = (-40, 24.0, 40 + e * 6.6)
        for i, (y, h) in enumerate(((24.0, 7.5), (31.5, 6.5))):
            for ax, az in SIDES:
                G = facing(at[0] + ax * 2.6, at[2] + az * 2.6, ax, az)
                k.arch(stone, G, -2.6, 2.6, y, y + h, 0, 1.2, y + 4.2, y + 1.6, 0.5, 7, (0.3, 0.12), dark)
                k.cornice(trim, G, -2.9, 2.9, [(0, y + h - 0.7), (0.5, y + h - 0.2), (0.5, y + h), (0, y + h + 0.1)], False)
        k.grid(tile, [[(at[0] + a * 3, 38, at[2] + b * 3) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(at[0], 43.5, at[2])] * 4], True, 20)
    return k.node("lateran", 8.0, 0.5, 12)


# ------------------------------------------------------------------- the Pyramid of Cestius
def pyramid_of_cestius():
    k = Kit()
    stone, base, ink = mat("py_stone", 0xDAD6CC, 0.85), mat("py_base", 0xB8AE9C, 0.93), mat("py_ink", 0x6A665C, 0.9)
    a, H, n = 14.8, 36.4, 26
    k.box(base, (31.2, 0.9, 31.2), (0, 0, 0))
    rnd = random.Random(5)
    greys = [stone, mat("py_stone2", 0xCFCABF, 0.87), mat("py_stone3", 0xE2DFD6, 0.83)]
    for ax, az in SIDES:
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            w0, w1 = a * (1 - t0), a * (1 - t1)
            y0, y1 = 0.9 + (H - 0.9) * t0, 0.9 + (H - 0.9) * t1
            G0, G1 = facing(ax * w0, az * w0, ax, az), facing(ax * w1, az * w1, ax, az)
            m = max(1, round(w0 / 1.5))
            for j in range(m):
                p, q = mix(-1, 1, j / m), mix(-1, 1, (j + 1) / m)
                if i == n - 1:
                    k.poly(rnd.choice(greys), G0(p * w0, y0), G0(q * w0, y0), (0, H, 0))
                else:
                    k.poly(rnd.choice(greys), G0(p * w0, y0), G0(q * w0, y0), G1(q * w1, y1), G1(p * w1, y1))
    for way in (-1, 1):
        t = 0.33
        lean = facing(way * a * (1 - t), 0, way, 0)
        letters(k, ink, lean, "C·CESTIVS·L·F·POB·EPVLO·PR·TR·PL", 0, 0.9 + (H - 0.9) * t, 1.1, 0.12, 17)
    return k.node("pyramid-of-cestius", 3.0, 0.5, 6)


BUILD = {f.__name__.replace("_", "-"): f for f in (rome_pantheon, castel_sant_angelo, st_peters, st_peters_square, vittoriano, trevi_fountain, arch_of_constantine, arch_of_severus, arch_of_titus, trajans_column, marcus_aurelius_column, santa_maria_maggiore, lateran, pyramid_of_cestius)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
