"""The Empress, Victoria ( Francis Rattenbury 1908, north wing 1929 ) for City Drive: mauve brick over a stone foot, a
recessed middle with five stone gables over a porch, two tall pavilions under steep slate points, green domes in the
corners between, and the wings behind. As it stands now, its ivy taken off.
  python victoria.py OUT id [preview]    ( x out from the back, z south, metres; heading 99 in icon-places.js; its front looks toward -x )
The outline is OpenStreetMap's, heights measured from photos looked at only; everything is painted ( painted.py ). No lettering."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from chichen import blocks  # noqa: E402
from grand import copper, fronts, grand, slates  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import look, together  # noqa: E402

# the footprint, ( east, north ) turned square to the building, the open side on the left going along
RING = [(19.6, 36.7), (16.3, 37.0), (16.0, 50.0), (-8.2, 49.7), (-17.0, 44.0), (-17.1, 50.5), (-40.7, 50.1), (-40.6, 43.6), (-42.9, 43.6),
        (-42.7, 33.8), (-40.5, 33.9), (-40.4, 27.4), (-16.9, 27.8), (-17.0, 35.4), (-7.1, 35.5), (-6.9, 18.3), (-10.2, 18.2), (-10.2, 16.3),
        (-24.5, 16.1), (-24.6, 19.8), (-39.8, 19.6), (-39.8, 15.7), (-44.9, 15.7), (-44.9, 0.5), (-41.0, 0.5), (-41.0, -23.0), (-44.9, -23.0),
        (-44.9, -38.2), (-39.3, -38.2), (-39.3, -42.2), (-34.3, -42.2), (-34.3, -51.0), (-29.0, -51.0), (-29.0, -42.2), (-24.2, -42.2),
        (-24.2, -37.9), (-10.1, -37.9), (-10.1, -63.0), (6.4, -63.0), (6.3, -24.3), (12.6, -24.3), (12.5, -18.5), (19.8, -18.4)]
# the conference hall built on at the north end
HALL = [(-16.0, 50.0), (-8.2, 50.0), (16.0, 59.9), (46.8, 51.5), (53.1, 71.8), (-6.8, 90.3), (-12.7, 71.9), (-19.8, 71.8), (-19.7, 64.3), (-16.4, 64.0)]
FOOT, EAVE, TALL = 5.4, 21.7, 23.0


def build(name):
    k = Painted()
    clay, pale = (0x8f7369, 0x735b55), 0xc9c2b2
    side = (Skin(fronts("ev_side", (1, 2, 2, 1), 4, False, seed=8, clay=clay), 1), 4, 4, 3.7)
    pairs = (Skin(fronts("ev_pairs", (2, 2), 2, False, seed=21, clay=clay), 1), 2, 2, 4.6)
    attic = (Skin(fronts("ev_attic", (1, 1), 1, False, "ashlar", seed=5, pale=pale), 1), 2, 1, 3.7)
    foot = (Skin(fronts("ev_foot", (1, 1), 1, True, "ashlar", seed=6, pale=0xb5ab9b), 1), 2, 1, 4.0)
    stone = Skin(blocks("ev_ashlar", pale, 10, 0.25, 2, 0.24, 512), 5.0)
    slate, green = Skin(slates("ev_slates", 0x6d747d, 3), 4.4), Skin(copper("ev_patina", 0x79ab99, 0x9cc4b4, 4), 4.6)
    trim, void = mat("ev_dressed", 0xd3ccbc, 0.88), mat("ev_void", 0x2a2b2c, 0.9)
    glass, bar = mat("ev_glass", 0x3c4a57, 0.15, 0.1), mat("ev_bar", 0xb4b0a4, 0.7)
    iron, lead, chim = mat("ev_iron", 0x46494c, 0.6, 0.3), mat("ev_lead", 0x7b7d7e, 0.9), mat("ev_chimney", 0xa58a78, 0.92)
    dome, red, white = mat("ev_dome", 0x7fb3a1, 0.6, 0.1), mat("ev_red", 0xb8322c, 0.8), mat("ev_white", 0xe8e6e0, 0.8)
    G = grand(k, stone, trim, void, glass, bar, iron, chim, lambda skin: dome if skin is green else iron)
    edge, windows, corbels, Roof, gable, row = G.edge, G.windows, G.corbels, G.Roof, G.gable, G.row

    def wall(a, b, eave, kind=side, bays=None, frieze=True):
        a, b = (a[0], -a[1]), (b[0], -b[1])
        F, long = edge(a, b), math.dist(a, b)
        stone.poly(F(-long / 2, -3, 0), F(long / 2, -3, 0), F(long / 2, 0.6, 0), F(-long / 2, 0.6, 0))
        windows(foot, F, long, 0.6, FOOT, 1)
        top = eave - 1.9 if frieze else eave
        windows(kind, F, long, FOOT, top, 4 if eave < TALL else 5, bays)
        k.box(trim, (long + 0.2, 0.4, 0.45), (0, FOOT - 0.2, 0.08), F)
        if frieze:
            stone.poly(F(-long / 2, top, 0.12), F(long / 2, top, 0.12), F(long / 2, eave, 0.12), F(-long / 2, eave, 0.12))
            corbels(F, long, eave - 0.9, step=1.0, tall=0.6)
        k.box(trim, (long + 0.5, 0.35, 0.85), (0, eave - 0.2, 0.2), F)
        # pale stones up the corners
        if long > 6:
            for e in (-1, 1):
                for i in range(int((top - FOOT) / 1.5)):
                    k.box(trim, (0.9 if i % 2 else 0.55, 0.55, 0.12), (e * (long / 2 - (0.45 if i % 2 else 0.28)), FOOT + 0.3 + i * 1.5, 0.02), F)
        return F, long

    for i, a in enumerate(RING):
        b = RING[(i + 1) % len(RING)]
        x, n = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        tall = x < -40.9 and (0.4 < n < 15.8 or -38.3 < n < -22.9)
        middle = x == -41.0 and -23 < n < 0
        wall(a, b, TALL if tall else EAVE, pairs if middle else side, 5 if middle else None, not tall)
    k.poly(lead, *[(x, EAVE - 0.3, -n) for x, n in RING])

    # ---- the two pavilions: a stone storey over the brick, a gable on each face, a slate point with two finials
    for n0, n1, e in ((0.5, 15.7, 1), (-38.2, -23.0, -1)):
        x0, x1, mid = -44.9, -29.4, (n0 + n1) / 2
        ring = [(x0, n1), (x0, n0), (x1, n0), (x1, n1)]
        for i, a in enumerate(ring):
            b = ring[(i + 1) % 4]
            F, long = edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b)
            if i:
                windows(side, F, long, FOOT, TALL, 5, d=0.02)
            windows(attic, F, long, TALL, 26.6, 1, 4)
            stone.poly(F(-3.35, FOOT, 0.14), F(3.35, FOOT, 0.14), F(3.35, TALL - 0.4, 0.14), F(-3.35, TALL - 0.4, 0.14))
            for f in range(5):                                                     # its three lights to a floor, in stone
                y = FOOT + 0.75 + f * (TALL - FOOT) / 5
                for t, w in ((-2.05, 1.15), (0, 1.9), (2.05, 1.15)):
                    k.box(glass, (w, 2.05, 0.08), (t, y, 0.15), F)
                    k.box(bar, (w, 0.08, 0.1), (t, y + 1.05, 0.17), F)
                k.box(trim, (6.9, 0.22, 0.42), (0, y - 0.24, 0.16), F)
                k.box(trim, (6.9, 0.2, 0.36), (0, y + 2.1, 0.16), F)
            k.box(trim, (long + 0.7, 0.45, 0.9), (0, TALL - 0.3, 0.2), F)
            k.box(trim, (long + 0.7, 0.4, 0.8), (0, 26.4, 0.15), F)
            corbels(F, long - 0.3, TALL - 0.72, step=1.0, tall=0.6)
        R = Roof(x0 / 2 + x1 / 2, mid, 0, 15.5, 15.2, 26.7, 44.0, slate, (0.82, 0.82), spikes=2.6)
        for face in (-2, -1, 1, 2):
            gable(R, face, 0, 4.8, 4.0, 1, TALL + 0.1, plain=True)
            row(R, face, (-5.0, 5.0), 27.4, w=1.3, h=1.4, point=1.6)
    # the green domes where the middle steps back, and the tall chimneys by them
    for n, e in ((-0.9, 1), (-21.6, -1)):
        x, z = -41.0, -n
        G.drum(foot, x, z, 2.2, 0.6, FOOT, 1, 4, 12)
        G.drum(side, x, z, 2.1, FOOT, 20.6, 4, 4, 12)
        G.drum(attic, x, z, 2.1, 20.6, 26.2, 2, 5, 12)
        G.ledge(x, z, 2.1, 20.5, 0.35, 0.3, 12)
        G.ledge(x, z, 2.1, 25.9, 0.4, 0.35, 12)
        k.turned(dome, [(2.4, 26.2), (2.3, 27.0), (1.95, 27.8), (1.3, 28.5), (0.5, 28.9), (0.35, 29.4), (0.0, 30.2)], 12, at=(x, 0, z))
        G.chimney(-34.5, -(n + e * 0.2), 24, 38.5, 1.7, 3.2)

    # ---- the middle: a parapet with crosses cut in it, five gables, four copper-capped dormers and a cresting
    F, long = edge((-41.0, -0.5), (-41.0, 23.0)), 23.5
    stone.poly(F(-9.6, EAVE, 0.3), F(9.6, EAVE, 0.3), F(9.6, EAVE + 1.3, 0.3), F(-9.6, EAVE + 1.3, 0.3))
    k.box(trim, (19.2, 0.25, 0.7), (0, EAVE + 1.3, 0.05), F)
    for i in range(16):
        s = -9.0 + i * 1.2
        k.box(void, (0.6, 0.16, 0.04), (s, EAVE + 0.6, 0.31), F)
        k.box(void, (0.16, 0.6, 0.04), (s, EAVE + 0.38, 0.32), F)
    C = Roof(-33.4, -11.2, 90, 25.0, 14.6, EAVE + 0.9, 34.5, slate, (0.55, 0.55), spikes=1.6)
    for i in range(5):
        gable(C, -1, -8.0 + i * 4.0, 3.5, 3.3, 1, EAVE + 1.3, d=0.0, plain=True)
    row(C, -1, (-6.6, -2.2, 2.2, 6.6), 29.0, w=1.5, h=1.5, point=1.7, cap=green)
    row(C, 1, (-8, -4, 0, 4, 8), 23.4)
    a, b = -11.2 - 8.0, -11.2 + 8.0
    for i in range(28):
        n = a + (b - a) * i / 27
        k.box(iron, (0.06, 1.0, 0.06), (-33.4, 34.5, -n))
    for y in (35.0, 35.4):
        k.pipe(iron, [(-33.4, y, -a), (-33.4, y, -b)], 0.06, 4)
    k.pipe(white, [(-33.4, 34.0, 11.2), (-33.4, 46.0, 11.2)], 0.11, 5)
    for z0, z1, m in ((11.3, 12.4, red), (12.4, 14.6, white), (14.6, 15.7, red)):
        for t in (1, -1):
            k.poly(m, *[(-33.4 + 0.01 * t, 43.6, z0), (-33.4 + 0.01 * t, 43.6, z1), (-33.4 + 0.01 * t, 45.8, z1), (-33.4 + 0.01 * t, 45.8, z0)][::t])
    # the porch: wide arched lights between piers, a balustrade on top, steps up its middle
    P = edge((-46.4, 0.4), (-46.4, 22.1))
    k.box(void, (21.4, 4.6, 0.2), (0, 0.6, -1.2), P)
    for i in range(6):
        k.box(trim, (1.0, 5.2, 1.0), (-10.4 + i * 4.16, 0, -0.4), P)
    for i in range(5):
        s = -8.32 + i * 4.16
        if i != 2:
            stone.poly(P(s - 1.6, 0, -0.5), P(s + 1.6, 0, -0.5), P(s + 1.6, 1.3, -0.5), P(s - 1.6, 1.3, -0.5))
            k.box(glass, (3.0, 3.0, 0.1), (s, 1.3, -0.7), P)
            for t in (-0.75, 0, 0.75):
                k.box(bar, (0.1, 3.0, 0.14), (s + t, 1.3, -0.65), P)
            k.box(bar, (3.0, 0.1, 0.14), (s, 3.3, -0.65), P)
        n = 8
        arc = [(s + 1.6 * math.cos(math.pi * j / n), 3.9 + 0.9 * math.sin(math.pi * j / n)) for j in range(n + 1)]
        for j in range(n):
            (p, q), (u, v) = arc[j], arc[j + 1]
            stone.poly(P(u, v, 0.0), P(p, q, 0.0), P(p, 5.2, 0.0), P(u, 5.2, 0.0))
    k.box(trim, (22.4, 0.9, 6.4), (0, 5.2, -2.6), P)
    k.box(trim, (22.8, 0.25, 6.8), (0, 6.0, -2.6), P)
    for i in range(40):
        k.box(trim, (0.18, 0.8, 0.18), (-10.9 + i * 21.8 / 39, 6.2, 0.3), P)
    k.box(trim, (22.4, 0.2, 0.4), (0, 7.0, 0.3), P)
    for i in range(6):
        k.box(trim, (4.6, 0.16, 0.45), (0, 0.8 - i * 0.16, 0.3 + i * 0.4), P)
    k.box(red, (2.2, 0.03, 2.4), (0, 0.17, 1.4), P)
    # a little stone balcony over it
    k.box(trim, (4.4, 0.3, 1.3), (0, 9.3, 0.6), F)
    k.box(trim, (4.4, 0.9, 0.16), (0, 9.6, 1.15), F)

    # ---- the bays at each end of the front block, their stone fronts looking north and south
    for x, n0, n1, e in ((-32.2, 6.0, 19.8, 1), (-31.8, -42.2, -29.0, -1)):
        R = Roof(x, (n0 + n1) / 2, 90, abs(n1 - n0), 15.0, EAVE, 34.0, slate, (0.0, 0.62) if e > 0 else (0.62, 0.0), spikes=1.8)
        gable(R, 2 * e, 0, 5.4, 3.6, 1, EAVE + 0.1, plain=True)
        row(R, 2 * e, (-5.0, 5.0), EAVE + 0.8, w=1.3)
        z = -(n1 if e > 0 else n0)
        B = edge((x + 7.6, z), (x - 7.6, z)) if e > 0 else edge((x - 7.6, z), (x + 7.6, z))
        for f in range(4):
            y = FOOT + f * 3.6
            for s in (-1.5, 0, 1.5):
                k.box(glass, (1.2, 2.3, 0.1), (s, y + 0.8, 0.12), B)
                k.box(bar, (1.2, 0.09, 0.12), (s, y + 1.9, 0.14), B)
            for s in (-2.35, -0.75, 0.75, 2.35):
                k.box(trim, (0.36, 3.6, 0.5), (s, y, 0.1), B)
            k.box(trim, (5.2, 0.85, 0.4), (0, y, 0.12), B)
            k.box(trim, (5.4, 0.3, 0.6), (0, y + 3.2, 0.1), B)
    R = Roof(-31.6, -46.6, 90, 9.0, 5.3, EAVE, 28.0, slate, (0.0, 0.8), spikes=1.5)

    # ---- the wings behind
    def wing(cx, cn, angle, length, width, top, ends, faces, chimneys=(), step=4.6, spikes=1.6):
        R = Roof(cx, cn, angle, length, width, EAVE, top, slate, ends, spikes=spikes)
        for e in faces:
            half = length / 2 if abs(e) == 1 else width / 2
            n = max(1, int((half * 2 - 3) / step))
            for i in range(n):
                s = (i - (n - 1) / 2) * step
                if i % 2 == (n // 2) % 2:
                    gable(R, e, s, 3.3, 3.2, 1, EAVE + 0.1, plain=True)
                else:
                    row(R, e, (s,), EAVE + 0.8)
        for s in chimneys:
            p = R.at(s, 1.0, 0)
            G.chimney(p[0], p[2], top - 4, top + 3.6, 1.6, 2.8, math.radians(90 - angle))
        return R

    wing(-2.0, 8.0, 0, 46.0, 16.6, 32.5, (0.0, 0.6), (-1, 2), (-14.0, 4.0))
    wing(-2.0, -9.5, 0, 44.0, 17.6, 32.5, (0.0, 0.6), (1, 2), (-6.0,))
    wing(-17.6, -28.0, 90, 20.0, 14.0, 31.0, (0.55, 0.0), (-2,))
    wing(-1.9, -41.0, 90, 44.0, 16.4, 33.0, (0.6, 0.0), (1, -1, -2), (-9.0, 8.0))
    wing(6.4, 27.0, 90, 20.0, 26.0, 33.0, (0.0, 0.0), (1, -1), spikes=0)
    wing(4.4, 43.0, 0, 23.0, 13.6, 31.0, (0.0, 0.6), (-1, 2), (0.0,))
    wing(-20.0, 42.4, 0, 28.0, 15.4, 31.5, (0.0, 0.0), (1, -1), (4.0,), spikes=0)
    # the pavilion at the end of the north wing
    ring = [(-40.4, 50.2), (-40.6, 27.4), (-26.0, 27.4), (-26.0, 50.2)]
    R = Roof(-33.4, 38.8, 90, 22.8, 14.4, EAVE + 1.5, 39.0, slate, (0.95, 0.95), spikes=2.4)
    for i, a in enumerate(ring):
        b = ring[(i + 1) % 4]
        F, long = edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b)
        stone.poly(F(-long / 2, EAVE, 0.15), F(long / 2, EAVE, 0.15), F(long / 2, EAVE + 1.6, 0.15), F(-long / 2, EAVE + 1.6, 0.15))
        k.box(trim, (long + 0.6, 0.35, 0.8), (0, EAVE + 1.35, 0.15), F)
    for e in (-1, 1):
        for s in (-6.4, 0, 6.4):
            gable(R, e, s, 4.0, 3.6, 1, EAVE + 0.4, plain=True)
        row(R, e, (-3.2, 3.2), EAVE + 2.4, w=1.3)
        row(R, e, (-2.6, 2.6), 30.5, w=1.2, h=1.1, point=1.4)
    for e in (2, -2):
        gable(R, e, 0, 4.0, 3.6, 1, EAVE + 0.4, plain=True)

    # ---- the low hall at the north end and the glazed entrance in front of it
    k.poly(lead, *[(x, 9.7, -n) for x, n in HALL])
    for i, a in enumerate(HALL):
        b = HALL[(i + 1) % len(HALL)]
        F, long = edge((b[0], -b[1]), (a[0], -a[1])), math.dist(a, b)
        stone.poly(F(-long / 2, -3, 0), F(long / 2, -3, 0), F(long / 2, 0.5, 0), F(-long / 2, 0.5, 0))
        windows(foot, F, long, 0.5, 5.6, 1, max(1, round(long / 4.6)))
        stone.poly(F(-long / 2, 5.6, 0), F(long / 2, 5.6, 0), F(long / 2, 10.4, 0), F(-long / 2, 10.4, 0))
        for y, d in ((5.5, 0.4), (10.3, 0.6)):
            k.box(trim, (long + 0.2, 0.35, d), (0, y, 0.05), F)
    e = [(-57.0, 47.0), (-57.0, 34.0), (-45.4, 34.0), (-45.4, 47.0)]
    for i, a in enumerate(e):
        b = e[(i + 1) % 4]
        F, long = edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b)
        windows(foot, F, long, 0, 4.8, 1, 3)
        k.box(trim, (long + 0.4, 0.35, 0.6), (0, 4.6, 0.05), F)
    Roof(-51.2, 40.5, 90, 13.0, 11.6, 4.9, 8.4, green, (0.7, 0.7), spikes=0.8)
    for x0, x1, n0, n1 in ((-45.4, -40.4, 38.0, 43.0),):
        k.box(stone, (x1 - x0, 4.6, n1 - n0), ((x0 + x1) / 2, 0, -(n0 + n1) / 2))

    skins = [s[0] for s in (side, pairs, attic, foot)] + [stone, slate, green]
    parts = [s.solid("ev-%d" % i) for i, s in enumerate(skins) if s.faces]
    parts.append(k.node("ev-kit", 0.01, 1.0, 1, ground=False))
    return together(name, parts, 6.0, 0.45, 24)


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    o = build(name)
    export(os.path.join(out, name + ".glb"), [o])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (-20, 18, 0), 105, [(275, 6), (315, 10), (235, 22)], 1000)
        look("/tmp/sf/prev/" + name + "-b", (-40, 20, 5), 48, [(272, 4)], 1000)
        look("/tmp/sf/prev/" + name + "-c", (0, 18, 0), 120, [(60, 35)], 1000)
