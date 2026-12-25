"""Château Frontenac, Quebec City (Bruce Price 1893, tower 1924) for City Drive: brick wings round two courts with stone
bands and quoined windows, stone gables standing up through steep green copper roofs, round corner towers, and the tall
middle tower under its own brown copper roof with a round stone turret at each corner.
  python quebec.py OUT id [preview]    ( x east, z south, metres; heading 90 in icon-places.js, standing on its middle )
The outline and the parts are OpenStreetMap's, heights measured from photos looked at only; the brick, stone and copper are
painted ( painted.py ). No lettering."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from chichen import blocks  # noqa: E402
from grand import copper, fronts, grand  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU  # noqa: E402
from painted import look, together  # noqa: E402

V = np.array
# ( east, north ), the open side on the left going along
OUTER = [(-61.3, 8.1), (-29.4, 24.1), (-22.6, 27.9), (-19.3, 30.6), (-6.8, 36.3), (-2.6, 37.2), (19.4, 46.5), (23.5, 51.0), (29.3, 50.0), (31.6, 44.1),
         (49.4, 30.2), (58.0, 16.2), (60.1, 12.7), (59.7, -16.0), (57.1, -18.6), (51.6, -18.5), (45.3, -22.4), (41.0, -29.5), (25.3, -36.2),
         (13.7, -43.7), (-13.1, -54.7), (-29.1, -62.8), (-40.2, -69.2), (-62.0, -80.0), (-85.4, -30.7), (-71.8, -24.2), (-72.6, -22.5), (-54.1, -15.7), (-52.5, -9.5)]
COURTS = [[(5.4, 24.4), (27.5, -19.0), (37.8, -13.9), (37.9, 8.8), (34.0, 15.6), (37.6, 17.4), (24.5, 28.2), (18.5, 29.9)],
          [(-50.1, -22.5), (-36.1, -48.0), (-19.4, -40.6), (5.9, -29.4), (-14.4, 10.6), (-44.7, -5.5), (-38.8, -16.9)]]
TOWER = [(-12.5, 9.2), (5.7, 18.1), (24.0, -18.9), (5.9, -27.8)]
# the ground in the height map: rows south to z, columns east to x
GX, GZ = [-90, -60, -30, 0, 30, 45, 60], [-60, -30, 0, 30, 60, 90]
GROUND = [[-3, -3, -2, -2, -3, -4, -5], [0, 0, 0, -1, 0, -1, -4], [2, 2, 2, 0, 0, -1, -4], [4, 4, 3, 1, 0, -1, -3], [7, 6, 4, 3, 1, 0, -3], [9, 9, 7, 4, 2, 0, -2]]


def ground(x, z):
    rows = [np.interp(x, GX, r) for r in GROUND]
    return float(np.interp(z, GZ, rows))


def build(name):
    k = Painted()
    wing = (Skin(fronts("qc_wing", (2, 1, 1, 2), 4, False, seed=3), 1), 4, 4, 3.4)
    high = (Skin(fronts("qc_high", (1, 1), 4, False, seed=5), 1), 2, 4, 3.6)
    round_top = (Skin(fronts("qc_round", (1, 1), 1, True, seed=7), 1), 2, 1, 3.6)
    foot = (Skin(fronts("qc_foot", (1, 1), 1, True, "ashlar", seed=9), 1), 2, 1, 3.4)
    white = (Skin(fronts("qc_white", (1, 1), 2, False, "ashlar", seed=11), 1), 2, 2, 3.2)
    stone = Skin(blocks("qc_ashlar", 0xb9ad97, 10, 0.35, 2, 0.26, 512), 5.0)
    green, brown = Skin(copper("qc_patina", 0x64806f, 0x86a08f, 4), 4.6), Skin(copper("qc_copper", 0x5a463e, 0x75584c, 6), 4.6)
    trim, void = mat("qc_dressed", 0xc6bba4, 0.88), mat("qc_void", 0x2a2b2c, 0.9)
    glass, bar = mat("qc_glass", 0x3c4a57, 0.15, 0.1), mat("qc_bar", 0x8d8b80, 0.7)
    iron, moss, lead = mat("qc_iron", 0x3a3533, 0.6, 0.3), mat("qc_moss", 0x557565, 0.7, 0.1), mat("qc_lead", 0x7b7d78, 0.9)
    chim = mat("qc_chimney", 0x94543f, 0.92)

    G = grand(k, stone, trim, void, glass, bar, iron, chim, lambda skin: iron if skin is brown else moss)
    edge, windows, corbels, cone, drum, ledge, turret = G.edge, G.windows, G.corbels, G.cone, G.drum, G.ledge, G.turret
    Roof, pane, gable, chimney, row = G.Roof, G.pane, G.gable, G.chimney, G.row

    def wall(a, b, eave, shift=0, band=True, kind=None, bays=None):
        """A piece of outside or court wall: stone foot, brick floors, ledge at the eaves."""
        a, b = (a[0], -a[1]), (b[0], -b[1])
        F, long = edge(a, b), math.dist(a, b)
        low = max(ground(*a), ground(*b)) + 0.4
        stone.poly(F(-long / 2, -9, 0), F(long / 2, -9, 0), F(long / 2, low, 0), F(-long / 2, low, 0))
        windows(foot, F, long, low, low + 4.2, 1, bays)
        windows(kind or wing, F, long, low + 4.2, eave, None, bays, shift)
        k.box(trim, (long + 0.2, 0.34, 0.4), (0, low + 4.05, 0.08), F)
        k.box(trim, (long + 0.4, 0.45, 0.8), (0, eave - 0.3, 0.2), F)
        if band and long > 9:
            corbels(F, long, eave - 3.95, step=1.1, tall=0.55)
        return F, long

    def round_tower(e, n, r, eave, tip, band=True, skin=None, spike=5.0):
        x, z = e, -n
        low = ground(x, z) + 0.4
        k.turned(stone, [(r + 0.25, -9), (r + 0.25, low), (r, low + 0.2)], 20, at=(x, 0, z))
        drum(foot, x, z, r, low, low + 4.2, 1)
        ledge(x, z, r, low + 4.0)
        top = eave - 3.8 if band else eave
        drum(wing, x, z, r, low + 4.2, top)
        if band:
            for i in range(round(r * 5)):
                t = TAU * i / round(r * 5)
                F = lambda s, y, d=0.0, c=math.cos(t), q=math.sin(t): (x + c * (r + d) - q * s, y, z + q * (r + d) + c * s)
                k.box(trim, (0.36, 0.7, 0.55), (0, top - 0.7, 0.2), F)
            ledge(x, z, r, top, 0.4, 0.55)
            drum(round_top, x, z, r + 0.35, top + 0.3, eave)
        ledge(x, z, r + (0.35 if band else 0), eave - 0.3, 0.4, 0.4)
        cone(skin or green, x, z, r + 0.5, eave, tip, 20, spike)

    # ---- the walls: each piece of the outside with its own eaves
    eaves = [20, 20, 21, 21, 21, 21, 21, 21, 21, 21, 21, 20, 20, 20, 20, 20, 21, 18.5, 26, 27, 33, 27, 27, 27, 24, 24, 24, 20, 20]
    outer = OUTER[::-1]
    for i, a in enumerate(outer):
        b = outer[(i + 1) % len(outer)]
        e = eaves[(len(outer) - 2 - i) % len(outer)]
        pale = a == (13.7, -43.7)
        wall(a, b, e, i, band=e >= 24, kind=white if pale else None)
    for c, tops in zip(COURTS, ((10, 18.5, 20, 20, 20, 21, 21, 21), (24, 20, 27, 10, 20, 20, 20))):
        for i, a in enumerate(c):
            wall(c[(i + 1) % len(c)], a, tops[i], i, band=False)

    # ---- flat lids just under the roofs, so that nothing shows through where roofs meet
    lids = [([(-61.3, 8.1), (-22.6, 27.9), (-14.4, 10.6), (-44.7, -5.5), (-38.8, -16.9), (-50.1, -22.5), (-54.1, -15.7), (-52.5, -9.5)], 19.8),
            ([(-22.6, 27.9), (-2.6, 37.2), (5.7, 18.1), (-12.5, 9.2)], 20.8), ([(-2.6, 37.2), (19.4, 46.5), (24.5, 28.2), (18.5, 29.9), (5.4, 24.4)], 20.8),
            ([(19.4, 46.5), (31.6, 44.1), (49.4, 30.2), (57, 18), (37.6, 17.4), (24.5, 28.2)], 20.8), ([(37.6, 17.4), (60.1, 12.7), (59.7, -16), (45.3, -22.4), (37.8, -13.9), (37.9, 8.8)], 19.8),
            ([(27.5, -19.0), (37.8, -13.9), (45.3, -22.4), (41, -29.5), (25.3, -36.2)], 18.3), ([(5.9, -29.4), (24, -18.9), (27.5, -19), (25.3, -36.2), (13.7, -43.7)], 25.8),
            ([(-19.4, -40.6), (5.9, -29.4), (13.7, -43.7), (-13.1, -54.7)], 26.8), ([(-36.1, -48), (-19.4, -40.6), (-13.1, -54.7), (-29.1, -62.8)], 32.8),
            ([(-50.1, -22.5), (-36.1, -48), (-29.1, -62.8), (-62, -80), (-85.4, -30.7), (-54.1, -15.7)], 23.8)]
    lids += [([(-62, -80), (-29.1, -62.8), (-36.1, -48), (-69, -64)], 26.8), ([(5.4, 24.4), (5.7, 18.1), (24, -18.9), (27.5, -19)], 9.8), ([(5.9, -29.4), (5.9, -27.8), (-12.5, 9.2), (-14.4, 10.6)], 9.8)]
    for ring, y in lids:
        k.poly(lead, *[(e, y, -n) for e, n in ring[::-1]])

    # ---- the wing of three tall gables, over the terrace
    S = Roof(-3.5, -42.0, 24.0, 33.0, 15.0, 27.0, 38.5, green, (0.0, 0.7), spikes=3.0)
    for s in (-10.5, -2.0, 6.5):
        gable(S, 1, s, 4.4, 4.4, 1)
    row(S, 1, (-6.2, 2.2, 10.4, 13.4), 27.6, w=1.4)
    row(S, 1, (-12.5, -6.2, 2.2, 9.6), 31.6, w=1.5, h=0.5, point=0.9, lit=False, tip=False)
    row(S, 1, (-9, 0.2, 7.8), 34.6, w=1.4, h=0.45, point=0.8, lit=False, tip=False)
    row(S, -1, np.arange(-13, 14, 4.4), 27.6, w=1.5)
    for s in (-8.0, 5.5):
        p = S.at(s, 0.6, 0)
        chimney(p[0], p[2], 34, 42.5, turn=-math.radians(24))
    # the pavilion of dressed stone beside it, with the steepest roof of all
    P = Roof(-24.6, -51.8, 24.0, 22.0, 18.0, 33.0, 53.0, green, (0.92, 0.92), spikes=5.0)
    for e in (1, -1):
        gable(P, e, 0, 4.2, 4.0, 1)
        row(P, e, (-6.6, 6.6), 33.6, w=1.5)
        row(P, e, (-3.6, 3.6), 38.6, w=1.4)
        row(P, e, (0,), 44.0, w=1.6, h=0.5, point=1.0, lit=False, tip=False)
    for e in (2, -2):
        row(P, e, (-4.2, 0, 4.2), 33.8, w=1.5)
        row(P, e, (0,), 41.0, w=1.5, h=0.5, point=1.0, lit=False, tip=False)
    for a, b in (((-36.1, -48.0), (-29.1, -62.8)), ((-13.1, -54.7), (-19.4, -40.6)), ((-19.4, -40.6), (-36.1, -48.0))):
        F, long = edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b)
        windows(high, F, long, 19.0, 33.0, 4, d=0.03)
    F, long = edge((-29.1, 62.8), (-13.1, 54.7)), math.dist((-29.1, -62.8), (-13.1, -54.7))
    windows(white, F, long * 0.62, 21.75, 29.25, 2, 3, d=0.22)
    windows(foot, F, long * 0.62, 29.25, 33.0, 1, 3, d=0.22)
    for e in (-1, 1):
        k.box(trim, (0.35, 11.4, 0.5), (e * long * 0.31, 21.7, 0.1), F)
    k.box(trim, (long * 0.64, 0.4, 0.7), (0, 21.5, 0.15), F)
    p = P.at(9.6, -5.5, 0)
    k.turned(chim, [(1.45, 36), (1.35, 51.5), (1.6, 51.8), (1.6, 52.4), (1.3, 52.5), (1.3, 53.2), (0.9, 53.2), (0.9, 52)], 10, at=(p[0], 0, p[2]))
    # the wing on up the hill and the corner with its paired points
    U = Roof(-46.0, -63.8, 24.0, 22.0, 16.0, 27.0, 37.5, green, (0.0, 0.0), spikes=0)
    gable(U, 1, 0.5, 3.0, 3.4, 1)
    row(U, 1, (-6.5, -3.4, 4.2, 7.4), 27.6, w=1.4)
    row(U, -1, (-6, -2, 2, 6), 27.6, w=1.4)
    Q = Roof(-60.0, -66.0, 24.0, 17.0, 18.0, 27.0, 44.0, green, (0.8, 0.8), spikes=5.0)
    for e in (1, -1, 2, -2):
        gable(Q, e, 0, 3.4, 3.6, 1)
        row(Q, e, (-5.0, 5.0), 27.6, w=1.4)
        row(Q, e, (-2.6, 2.6), 35.5, w=1.4, h=0.5, point=0.9, lit=False, tip=False)
    for y0, y1, ring in ((23.0, 27.0, [(-49.0, -64.0), (-57.0, -46.5), (-72.0, -54.5)]),):
        for a, b in zip(ring, ring[1:]):
            windows(wing, edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b), y0, y1, 1)
    turret(-62.0, 80.0, 1.9, 17.0, 29.0, 37.0, green, kind=white)
    turret(-39.2, 69.2, 1.8, 16.0, 29.5, 36.5, green, kind=white)
    # the west wing, two roofs side by side down to the courtyard gate
    R = Roof(-75.0, -43.0, -64.0, 34.0, 15.0, 24.0, 35.0, green, (0.5, 0.0))
    row(R, 1, np.arange(-14, 12, 4.4), 24.6)
    row(R, -1, np.arange(-12, 14, 4.4), 24.6)
    gable(R, -1, 2.0, 4.2, 4.2, 1)
    R = Roof(-56.5, -35.0, -64.0, 28.0, 17.0, 24.0, 34.5, green, (0.6, 0.3))
    row(R, 1, np.arange(-11, 12, 4.4), 24.6)
    row(R, -1, np.arange(-11, 12, 4.4), 24.6)
    R = Roof(-47.6, -14.0, -64.0, 15.0, 12.5, 20.0, 29.0, green, (0.0, 0.0), spikes=0)
    row(R, 1, (-4, 0, 4), 20.6)
    row(R, -1, (-4, 0, 4), 20.6)
    # ---- the north wings
    R = Roof(-37.3, 9.4, 27.0, 45.0, 17.0, 20.0, 31.5, green, (0.6, 0.0))
    for s in (-14, -3, 8):
        gable(R, -1, s, 4.0, 4.0, 1)
    row(R, -1, (-18.5, -8.5, 2.5, 13.0), 20.6)
    row(R, 1, np.arange(-17, 18, 4.6), 20.6)
    row(R, -1, np.arange(-15, 18, 6.0), 25.5, w=1.5, h=0.5, point=0.9, lit=False, tip=False)
    p = R.at(3, 0, 0)
    chimney(p[0], p[2], 28, 35.0, turn=-math.radians(27))
    R = Roof(-8.0, 23.6, -63.5, 24.0, 18.5, 21.0, 34.5, green, (0.75, 0.0), spikes=3.5)
    gable(R, -2, 0, 5.2, 4.6, 1)
    row(R, -2, (-5.2, 5.2), 21.6)
    row(R, 1, (-6, -1.5, 3), 21.6)
    row(R, -1, (-6, -1.5, 3), 21.6)
    R = Roof(11.5, 34.6, 23.5, 27.0, 15.5, 21.0, 32.0, green, (0.0, 0.0), spikes=0)
    for s in (-7.5, 0.5, 8.5):
        gable(R, -1, s, 3.6, 3.8, 1)
    row(R, -1, (-11, -3.5, 4.5), 21.6)
    row(R, 1, (-9, -4.5, 0, 4.5, 9), 21.6)
    R = Roof(37.8, 31.0, -40.0, 27.0, 16.0, 21.0, 32.5, green, (0.0, 0.0), spikes=0)
    for s in (-5.5, 3.0):
        gable(R, -1, s, 3.8, 3.8, 1)
    row(R, -1, (-9.5, -1.2, 7), 21.6)
    row(R, 1, (-8, -3, 2, 7), 21.6)
    # ---- the river front
    R = Roof(48.8, -1.0, -89.0, 32.0, 21.0, 20.0, 31.5, green, (0.0, 0.8), spikes=3.5)
    for s in (-7.5, 1.5):
        gable(R, -1, s, 4.0, 4.0, 1)
    row(R, -1, (-12, -3, 6, 10.5), 20.6)
    row(R, 1, (-10, -5, 0, 5, 10), 20.6)
    row(R, 2, (-6, 0, 6), 20.6)
    R = Roof(33.5, -25.2, 26.0, 17.0, 16.5, 18.5, 28.0, green, (0.0, 0.3), spikes=2.5)
    for s in (-3.2, 3.6):
        gable(R, 1, s, 3.4, 3.4, 1)
    row(R, 1, (-6.4, 0.2, 7.2), 21.6, w=1.4)
    row(R, -1, (-5, 0, 5), 19.1)
    # the stone front with a turret at each side of it
    R = Roof(16.5, -32.0, 30.0, 15.0, 16.0, 26.0, 35.5, green, (0.0, 0.5), spikes=2.0)
    gable(R, 1, 1.0, 3.8, 3.0, 1)
    for s in (-2.6, 4.4):
        gable(R, 1, s, 2.2, 2.6, 1, narrow=True)
    row(R, 1, (-3.4, 0.0, 3.4), 31.0, w=1.2, h=1.3, point=1.8)
    turret(13.2, 43.4, 2.1, 13.5, 28.5, 35.5, green, kind=white)
    turret(25.0, 36.0, 1.3, 13.5, 27.0, 32.5, green, 2.0, white)
    for ring, y0, y1, skin, tip in (((15.5, -34.0, 6.4, 30.0), 24.0, 37.0, moss, 46.0), ((38.6, 14.2, 6.6, 26.0), 18.0, 33.0, green, 42.5)):
        e, n, w, t = ring
        a = math.radians(t)
        q = [(e + (c * math.cos(a) - s * math.sin(a)) * w / 2, n + (c * math.sin(a) + s * math.cos(a)) * w / 2) for c, s in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for u, v in zip(q, q[1:] + q[:1]):
            F = edge((u[0], -u[1]), (v[0], -v[1]))
            windows(high, F, w, y0, y1, None, 2)
            k.box(trim, (w + 0.5, 0.5, 0.6), (0, y1 - 0.4, 0.1), F)
        T = Roof(e, n, t, w, w, y1, tip, green, (0.9, 0.9), over=0.45, spikes=3.0)
        for e in (1, -1):
            row(T, e, (0,), y1 + 0.8, w=1.2, h=1.0, point=1.4)
    round_tower(42.6, -25.6, 4.5, 23.0, 32.0)
    round_tower(52.9, 22.4, 8.1, 24.0, 40.5, spike=6.0)
    round_tower(25.6, 45.0, 6.2, 23.0, 37.0)
    round_tower(-20.6, 28.4, 2.4, 23.5, 33.0, False)
    round_tower(-4.6, 36.4, 2.4, 23.5, 33.0, False)
    turret(59.0, 16.4, 2.2, 12.0, 22.0, 29.5, green, kind=white)

    # ---- the tall tower
    q = TOWER[::-1]
    a, b = V(q[0]), V(q[1])
    for i, u in enumerate(q):
        v = q[(i + 1) % 4]
        F, long = edge((u[0], -u[1]), (v[0], -v[1])), math.dist(u, v)
        n = 12 if long > 30 else 5
        windows(high, F, long, 7.4, 48.65, 11, n, i)
        stone.poly(F(-long / 2, -9, 0), F(long / 2, -9, 0), F(long / 2, 7.4, 0), F(-long / 2, 7.4, 0))
        windows(round_top, F, long, 48.65, 52.4, 1, n)
        for d, turn in ((0.4, 1), (-0.3, -1)):
            stone.poly(*[F(s, y, d) for s, y in ((-long / 2 - 0.4, 52.4), (long / 2 + 0.4, 52.4), (long / 2 + 0.4, 55.0), (-long / 2 - 0.4, 55.0))][::turn])
        k.box(trim, (long + 0.3, 0.3, 1.1), (0, 52.2, 0.1), F)
        k.box(trim, (long + 0.3, 0.25, 0.95), (0, 55.0, 0.05), F)
        corbels(F, long - 3.5, 41.4, step=0.9, tall=0.9)
        k.box(trim, (long, 0.26, 0.3), (0, 48.6, 0.05), F)
        # the attic floor behind the parapet
        windows(high, F, long - 2.4, 54.4, 58.2, 1, n, d=-1.2)
        k.box(iron, (long - 1.6, 0.35, 0.7), (0, 58.0, -1.2), F)
    k.poly(lead, *[(e, 54.5, -n) for e, n in TOWER[::-1]])
    for e, n in TOWER:
        o = (V((e, n)) - V((5.8, -4.85)))
        o = o / np.linalg.norm(o) * 0.5
        turret(e - o[0], -(n - o[1]), 2.25, 41.6, 59.0, 69.0, brown, 6.0, white)
    T = Roof(5.8, -4.85, -63.7, 38.8, 17.8, 58.2, 80.0, brown, (0.98, 0.98), over=0.3, spikes=0)
    for s in (-T.L + T.e0, T.L - T.e1):
        p = T.at(s, 0, 0)
        k.turned(iron, [(1.5, 78.2), (0.75, 80.4), (0.45, 82.3), (0.75, 82.5), (0.34, 83.0), (0.2, 85.0), (0.03, 90.0)], 8, at=(p[0], 0, p[2]))
    for e in (1, -1):
        for s in (-6.4, 0.0, 6.4):
            gable(T, e, s, 3.7, 9.0, 2, 54.9)
        for s in (-13.4, 13.4):
            gable(T, e, s, 2.5, 8.2, 2, 54.9)
        row(T, e, (-10.0, -3.2, 3.2, 10.0, -16.6, 16.6), 58.6, w=1.4, h=1.9)
        row(T, e, (-9.6, -4.4, 4.4, 9.6), 65.6, w=1.35, h=1.6)
        row(T, e, (-7.4, -4.6, 4.6, 7.4), 71.0, w=1.3, h=1.5, point=2.0)
        F, y = T.side(e), 70.6
        d = -T.back(e, y) + 0.35
        k.box(iron, (5.0, 1.9, 0.4), (0, y, d), F)
        for i in range(5):
            pane(F, -1.9 + i * 0.95, y + 0.25, 0.7, 1.35, d + 0.24)
    for e in (2, -2):
        gable(T, e, 0, 3.9, 9.4, 2, 54.9)
        row(T, e, (-5.2, 5.2), 58.6, w=1.5, h=1.9)
        row(T, e, (-3.4, 3.4), 63.4, w=1.4, h=1.7)
        row(T, e, (0,), 70.5, w=1.4, h=1.6)
    p = T.at(-2.5, 0.8, 0)
    chimney(p[0], p[2], 76.5, 83.5, 1.4, 1.7, math.radians(63.7))

    skins = [s[0] for s in (wing, high, round_top, foot, white)] + [stone, green, brown]
    parts = [s.solid("qc-%d" % i) for i, s in enumerate(skins) if s.faces]
    parts.append(k.node("qc-kit", 0.01, 1.0, 1, ground=False))
    return together(name, parts, 6.0, 0.45, 24)


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    o = build(name)
    export(os.path.join(out, name + ".glb"), [o])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (10, 30, 30), 75, [(200, 40), (40, 40)], 1000)
        look("/tmp/sf/prev/" + name + "-b", (-55, 28, 40), 80, [(110, 40), (300, 30), (345, 12)], 1000)
        look("/tmp/sf/prev/" + name + "-t", (6, 58, 5), 60, [(160, 8)], 1000)
