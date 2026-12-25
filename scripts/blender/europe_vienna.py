"""Vienna's palaces for City Drive, as europe.py: Schönbrunn, its Gloriette, the Upper Belvedere.
  python europe_vienna.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop, off  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing, rail, statue  # noqa: E402
from sculpt import steed  # noqa: E402


def urn(k, m, x, y, z, h=1.6):
    k.box(m, (h * 0.5, h * 0.3, h * 0.5), (x, y, z))
    k.turned(m, [(h * 0.1, y + h * 0.3), (h * 0.3, y + h * 0.55), (h * 0.3, y + h * 0.72), (h * 0.16, y + h * 0.8), (h * 0.24, y + h * 0.86), (0.02, y + h)], 6, (x, 0, z), angle=40)


def round_pane(k, trim, dark, F, s, y0, y1, w, t=0.22, d=0.0, n=8):
    """A tall window with a round head in its flat frame."""
    arched(k, trim, F, s, y0, y1 + t, w + t, d + 0.05, n)
    arched(k, dark, F, s, y0, y1, w, d + 0.11, n)
    k.poly(trim, F(s - 0.05, y0, d + 0.15), F(s + 0.05, y0, d + 0.15), F(s + 0.05, y1 - 0.1, d + 0.15), F(s - 0.05, y1 - 0.1, d + 0.15))
    k.poly(trim, F(s - w, y1 - w - 0.06, d + 0.15), F(s + w, y1 - w - 0.06, d + 0.15), F(s + w, y1 - w + 0.06, d + 0.15), F(s - w, y1 - w + 0.06, d + 0.15))


def brow(k, m, F, s, y, w, d=0.0, kind=0):
    """What stands over a tall window: a flat shelf, a gable or a curve."""
    k.box(m, (2 * w, 0.22, 0.4), (s, y, d + 0.16), F)
    if kind == 1:
        k.poly(m, F(s - w, y + 0.22, d + 0.2), F(s + w, y + 0.22, d + 0.2), F(s, y + 0.22 + w * 0.55, d + 0.2))
    elif kind == 2:
        k.poly(m, *[F(s - w * math.cos(math.pi * i / 6), y + 0.22 + w * 0.5 * math.sin(math.pi * i / 6), d + 0.2) for i in range(7)])


def eaves(k, m, F, half, y, h=1.2, d=0.9):
    k.cornice(m, F, -half - d * 0.9, half + d * 0.9, [(0, y - h * 0.4), (0.18, y - h * 0.4), (0.18, y), (d * 0.45, y + h * 0.3), (d, y + h * 0.42), (d, y + h * 0.62), (0, y + h * 0.75)])


# ------------------------------------------------------------------------ Schönbrunn
def schonbrunn():
    # x to the gardens (south-south-west) and the hill of the Gloriette, the court of honour behind; 179 m from end to end.
    k = Kit()
    wall_, trim, field = mat("sb_wall", 0xE3C67E, 0.92), mat("sb_trim", 0xEFE5CB, 0.88), mat("sb_field", 0xD6AE68, 0.93)
    dark, shut = mat("sb_dark", 0x2F3634, 0.45, 0.2), mat("sb_shut", 0x4C5A4E, 0.8)
    roof, stone, iron = mat("sb_roof", 0x5C4841, 0.9), mat("sb_stone", 0xC9C0AE, 0.94), mat("sb_iron", 0x3A3D3C, 0.6, 0.4)
    lead, gold, face = mat("sb_lead", 0x8E9A9C, 0.6, 0.3), mat("sb_gold", 0xD8A93A, 0.4, 0.5), mat("sb_face", 0xF2EFE6, 0.7)
    H = 19.2

    def front(F, half, n, grand=False, skip=(), low=True, posts=True):
        """A stretch of front: the ground floor's windows, the tall ones, the little ones, the upper ones, giant pilasters between."""
        wall(k, wall_, F, -half, half, 0, H, 0, 5)
        k.box(stone, (2 * half, 1.0, 0.36), (0, 0, 0.05), F)
        k.box(trim, (2 * half, 0.45, 0.4), (0, 5.55, 0.08), F)
        k.box(trim, (2 * half, 0.3, 0.3), (0, 14.35, 0.06), F) if not grand else None
        bay = 2 * half / n
        w = min(0.78, bay * 0.2)
        for i in range(n):
            s = -half + bay * (i + 0.5)
            if low and i not in skip:
                pane(k, trim, dark, F, s, 1.5, w, 2.9, 0.22, 0.0, True, False)
            if grand:
                round_pane(k, trim, dark, F, s, 6.3, 12.0, w * 1.35, 0.26)
                hoop(k, trim, F, s, 12.0 - w * 1.35, w * 1.6, 0.3, 0.05, 0.3, 8)
                pane(k, trim, shut, F, s, 14.0, w * 1.05, 3.0, 0.22)
            else:
                pane(k, trim, shut, F, s, 7.0, w, 4.0, 0.22)
                brow(k, trim, F, s, 11.5, w * 1.7, 0, i % 2)
                pane(k, trim, dark, F, s, 12.75, w * 0.92, 1.25, 0.18, 0, True, False)
                pane(k, trim, dark, F, s, 15.0, w * 0.95, 2.3, 0.2)
        if posts:
            for i in range(n + 1):
                s = max(-half + 0.42, min(half - 0.42, -half + bay * i))
                upright(k, trim, F, s, 6.0, 17.5, 0.8, 0, 0.26)
                k.box(trim, (1.15, 0.85, 0.55), (s, 17.4, 0.14), F)
        eaves(k, trim, F, half, H - 0.6, 1.4, 1.0)

    def crest(F, half, y, step=0.75, each=9.0, d=-0.3, people=0):
        rail(k, trim, F, -half, half, y, 1.3, d, step)
        for i, s in enumerate(spread(-half, half, each)):
            k.box(trim, (0.8, 1.4, 0.6), (s, y, d), F)
            x, _, z = F(s, 0, d)
            if people and i % people == 0:
                statue(k, trim, (x, y + 1.4, z), 2.4, triangles=130)
            else:
                urn(k, trim, x, y + 1.4, z, 1.7)

    # ---- the body: the long spine, thicker at the joints, a pavilion at each end with its arm round the court.
    y = H + 0.3
    G = lambda x, z0, z1: (facing(x, (z0 + z1) / 2, 1, 0), (z1 - z0) / 2)  # noqa: E731
    C = lambda x, z0, z1: (facing(x, (z0 + z1) / 2, -1, 0), (z1 - z0) / 2)  # noqa: E731
    for (F, half), n in ((G(15.0, -49.8, -20.0), 7), (G(15.0, 15.8, 47.1), 7)):
        front(F, half, n)
        crest(F, half, y)
    for (F, half), n in ((G(18.8, -91.3, -49.8), 9), (G(20.4, 47.1, 88.0), 9)):
        front(F, half, n)
        crest(F, half, y, people=2)
    for (F, half), n in ((C(-3.2, -36.8, -19.5), 4), (C(-3.2, 15.8, 32.9), 4)):
        front(F, half, n, True)
        crest(F, half, y)
    for (F, half), n in ((C(-16.6, -52.6, -36.8), 3), (C(-17.2, 32.9, 49.8), 3)):
        front(F, half, n)
        crest(F, half, y)
    for (F, half), n in ((C(-39.0, -91.3, -52.6), 8), (C(-38.6, 49.8, 88.0), 8)):
        front(F, half, n)
        crest(F, half, y, people=2)
    # (The arms' walls to the court, the joints' inner corners, the two far ends.)
    for x0, x1, z, e, n in ((-39.0, -16.6, -52.6, 1, 5), (-38.6, -17.2, 49.8, -1, 5), (-16.6, -3.2, -36.8, 1, 3), (-17.2, -3.2, 32.9, -1, 3), (-39.0, 18.8, -91.3, -1, 13), (-38.6, 20.4, 88.0, 1, 13)):
        F = facing((x0 + x1) / 2, z, 0, e)
        front(F, (x1 - x0) / 2, n, posts=n < 6)
        crest(F, (x1 - x0) / 2, y)
    for x0, x1, z, e in ((15.0, 18.8, -49.8, 1), (15.0, 20.4, 47.1, -1)):
        wall(k, wall_, facing((x0 + x1) / 2, z, 0, e), -(x1 - x0) / 2, (x1 - x0) / 2, 0, H, 0, 5)
    # ---- the roofs, dark brown tile, chimneys along the ridge.
    k.poly(lead, (-3.2, y, -50), (15, y, -50), (15, y, 47.2), (-3.2, y, 47.2))
    for x0, x1, z0, z1 in ((-16.6, -3.2, -52.6, -36.8), (-17.2, -3.2, 32.9, 49.8), (-39, 18.8, -91.3, -52.6), (-38.6, 20.4, 49.8, 88)):
        k.poly(lead, (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))
    slated(k, roof, -1.8, 13.6, -54, -18, y, 25.2, 0, "z")
    slated(k, roof, -1.8, 13.6, 14, 52, y, 25.2, 0, "z")
    for x0, x1, z0, z1 in ((3.4, 17.2, -90, -53), (4.6, 19.0, 50.4, 86.6), (-37.6, -23.6, -90, -53.9), (-37.2, -23.2, 51.2, 86.6)):
        slated(k, roof, x0, x1, z0, z1, y, 25.4, 6.4, "z")
    for x0, x1, z0, z1 in ((-31, 12, -90, -76.4), (-31, 12, 73, 86.6), (-24, 12, -67, -53.9), (-24, 12, 51.2, 64)):
        slated(k, roof, x0, x1, z0, z1, y, 25.1, 0, "x")
    for z in (-84, -72, -61, -46, -36, -27, 25, 34, 43, 58, 69, 81):
        k.box(trim, (1.1, 3.0, 2.2), (9.6 if abs(z) > 50 else 5.9, 23.8, z))
    # ---- the middle, a storey higher: arched windows all along, a balustrade, the trophies and the eagle; the clock to the court.
    top = 26.6
    F, half = G(19.4, -20.0, 15.8)
    wall(k, wall_, F, -half, half, 0, top, 0, 5)
    B, bh = C(-6.6, -19.5, 15.8)
    wall(k, wall_, B, -bh, bh, 0, top, 0, 5)
    for x0, x1, z, e in ((-6.6, 19.4, -19.9, -1), (-6.6, 19.4, 15.8, 1)):
        N = facing((x0 + x1) / 2, z, 0, e)
        wall(k, wall_, N, -13, 13, 0, top, 0, 5)
        eaves(k, trim, N, 13, top - 0.5, 1.2, 0.9)
        for s in (-4.6, 0, 4.6):
            pane(k, trim, dark, N, s, 21.4, 0.8, 3.2)
        rail(k, trim, N, -13, 13, top + 0.4, 1.3, -0.3, 0.75)
    k.poly(lead, (-6.6, top + 0.4, -20), (19.4, top + 0.4, -20), (19.4, top + 0.4, 15.8), (-6.6, top + 0.4, 15.8))
    slated(k, lead, -2, 15, -13, 9, top + 0.4, top + 2.6, 5, "z")
    for Q, h, n in ((F, half, 7), (B, bh, 5)):
        wide = h - 2.4
        bay = 2 * wide / n
        for i in range(n):
            s = -wide + bay * (i + 0.5)
            round_pane(k, trim, dark, Q, s, 6.6, 12.4, 1.15, 0.28)
            hoop(k, trim, Q, s, 11.25, 1.45, 0.34, 0.05, 0.34, 10)
            pane(k, trim, shut, Q, s, 14.2, 0.95, 2.9, 0.24)
            round_pane(k, trim, dark, Q, s, 20.9, 24.9, 1.0, 0.24)
            arched(k, dark, Q, s, 0.2, 4.6, 1.25, 0.12, 8)
        for i in range(n + 1):
            for t in ((0,) if 0 < i < n else (-1, 1)):
                s = -wide + bay * i + t * 0.75
                upright(k, trim, Q, s, 6.0, 17.6, 0.85, 0, 0.36)
                k.box(trim, (1.25, 0.95, 0.7), (s, 17.5, 0.18), Q)
                upright(k, trim, Q, s, 20.5, 25.6, 0.7, 0, 0.22)
        k.box(stone, (2 * h, 1.0, 0.4), (0, 0, 0.05), Q)
        k.box(trim, (2 * h, 0.45, 0.45), (0, 5.55, 0.1), Q)
        eaves(k, trim, Q, h, H - 0.5, 1.5, 1.1)
        eaves(k, trim, Q, h, top - 0.5, 1.2, 0.9)
        rail(k, trim, Q, -h, h, top + 0.4, 1.35, -0.3, 0.7)
        for j, s in enumerate((-h + 0.5, -h * 0.62, -h * 0.34, h * 0.34, h * 0.62, h - 0.5)):
            x, _, z = Q(s, 0, -0.3)
            k.box(trim, (0.95, 1.5, 0.95), (x, top + 0.4, z))
            statue(k, trim, (x, top + 1.9, z), 2.3, triangles=130) if j in (1, 4) else urn(k, trim, x, top + 1.9, z, 2.0)
        # The great terrace on its columns, a stair down either side of it.
        t0, t1, run = 12.6, 6.2, 11.0
        k.box(trim, (2 * t0, 0.55, t1), (0, 5.3, t1 / 2 + 0.1), Q)
        rail(k, trim, Q, -t0, t0, 5.85, 1.1, t1 - 0.2, 0.7)
        for s in (-11.9, -10.7, -6.6, -5.4, -1.9, 1.9, 5.4, 6.6, 10.7, 11.9):
            k.column(trim, Q, s, t1 - 0.6, 0.0, 5.3, 0.36, 10)
        for e in (-1, 1):
            n_ = 18
            for i in range(n_):
                u = (i + 0.5) / n_
                k.box(stone, (run / n_ + 0.02, 5.6 * (1 - u) + 0.1, 3.4), (e * (t0 + run * u), 0, t1 - 1.9), Q)
            for d in (t1 - 0.2, t1 - 3.5):
                a, b = Q(e * t0, 6.6, d), Q(e * (t0 + run), 1.2, d)
                k.pipe(trim, [a, b], 0.17, 4)
                for i in range(12):
                    u = (i + 0.5) / 12
                    p, q = Q(e * (t0 + run * u), 5.6 * (1 - u) + 0.1, d), Q(e * (t0 + run * u), mix(6.6, 1.2, u), d)
                    k.pipe(trim, [p, q], 0.09, 4, caps=False)
            x, _, z = Q(e * (t0 + run + 0.5), 0, t1 - 0.2)
            k.box(trim, (0.9, 1.6, 0.9), (x, 0, z))
            k.pipe(iron, [(x, 1.6, z), (x, 4.0, z)], 0.07, 5)
            k.ball(face, 0.3, (x, 4.2, z), segs=8, rings=6)
    # (The garden's trophy: shields and flags heaped under an eagle.)
    k.box(trim, (5.4, 1.5, 0.9), (0, top + 0.4, -0.3), F)
    for a, l in ((-1.15, 3.2), (-0.8, 3.0), (0.8, 3.0), (1.15, 3.2)):
        k.pipe(trim, [F(math.sin(a) * 0.4, top + 1.9, -0.3), F(math.sin(a) * l, top + 1.9 + math.cos(a) * l * 0.8, -0.3)], [0.22, 0.4], 5)
    k.ball(trim, 1.0, F(0, top + 2.5, -0.2), (0.6, 1.1, 1.0), 10, 7)
    k.ball(gold, 0.5, F(0, top + 3.9, -0.2), (0.8, 1.1, 0.8), 8, 6)
    for e in (-1, 1):
        k.poly(gold, F(0, top + 3.6, -0.15), F(e * 1.9, top + 4.7, -0.15), F(e * 1.3, top + 3.5, -0.15))
        k.poly(gold, F(0, top + 3.6, -0.25), F(e * 1.9, top + 4.7, -0.25), F(e * 1.3, top + 3.5, -0.25))
    # (The court's clock in its curled gable, the gilt eagle on it.)
    k.box(trim, (4.6, 1.4, 0.9), (0, top + 0.4, -0.3), B)
    k.poly(trim, *[B(1.75 * math.cos(math.pi * i / 10), top + 1.8 + 2.3 * math.sin(math.pi * i / 10), 0.15) for i in range(11)])
    k.poly(trim, *[B(1.75 * math.cos(math.pi * i / 10), top + 1.8 + 2.3 * math.sin(math.pi * i / 10), -0.6) for i in range(11)])
    k.grid(trim, [[B(1.75 * math.cos(math.pi * i / 10), top + 1.8 + 2.3 * math.sin(math.pi * i / 10), d) for i in range(11)] for d in (0.15, -0.6)], angle=30)
    clockface(k, face, trim, iron, B, top + 2.6, 1.0, 0.22)
    k.ball(gold, 0.4, B(0, top + 4.5, -0.2), (0.8, 1.1, 0.8), 8, 6)
    for e in (-1, 1):
        k.poly(gold, B(0, top + 4.3, -0.2), B(e * 1.5, top + 5.2, -0.2), B(e * 1.1, top + 4.2, -0.2))
    return k.node("schonbrunn", 6.0, 0.5, 12)


# ------------------------------------------------------------------------ the Gloriette
def gloriette():
    # On the hill's top, x to the palace: an arcade open to the sky on both sides of a glazed hall, 83 m without its stairs.
    k = Kit()
    stone, pale, wall_ = mat("gl_stone", 0xD3C9B5, 0.93), mat("gl_pale", 0xE6DECB, 0.9), mat("gl_wall", 0xE2D3A6, 0.92)
    glass_, dark, grey = mat("gl_glass", 0x5F7078, 0.25, 0.2), mat("gl_dark", 0x55504A, 0.8), mat("gl_grey", 0xA9A294, 0.95)
    B = 3.4                                                        # the platform's height over the lawn before it
    c = 0.7
    cube(k, grey, -9.5, 8.6, c - 42.6, c + 42.6, -2.5, B, 5)
    k.box(stone, (18.8, 0.35, 86), (-0.45, B - 0.3, c))
    # ---- the arcades: four arches a side, on pairs of columns before and behind.
    X0, X1 = -5.0, 2.6
    for e in (-1, 1):
        z0, z1 = c + e * 14.0, c + e * 36.6
        bay = 22.6 / 4
        for fx, nx in ((X1, 1), (X0, -1)):
            F = facing(fx, c + e * 25.3, nx, 0)
            for i in range(4):
                s = -11.3 + bay * (i + 0.5)
                k.arch(wall_, F, s - bay / 2, s + bay / 2, B + 5.2, B + 9.6, s, 2.05, B + 5.7, B + 5.2, 1.6, 10, (0.4, 0.16), None, True, pale)
                k.box(pale, (0.6, 0.8, 0.5), (s, B + 7.55, 0.1), F)
            for i in range(5):
                s = -11.3 + bay * i
                for t in (-0.42, 0.42):
                    if (i == 0 and t < 0) or (i == 4 and t > 0):
                        continue
                    k.column(pale, F, s + t, -0.75, B + 0.7, B + 4.7, 0.33, 12)
                k.box(stone, (1.9 if 0 < i < 4 else 1.4, 0.7, 1.4), (s, B, -0.75), F)
                k.box(pale, (1.9 if 0 < i < 4 else 1.4, 0.55, 1.5), (s, B + 4.65, -0.75), F)
                upright(k, pale, F, s, B + 5.2, B + 9.6, 0.8, 0, 0.2)
            rail(k, pale, F, -11.3, 11.3, B + 0.05, 1.0, -0.75, 0.62)
            k.cornice(pale, F, -11.6, 11.6, [(0, B + 8.9), (0.25, B + 9.1), (0.25, B + 9.7), (0.75, B + 10.0), (0.75, B + 10.3), (0, B + 10.5)])
            rail(k, pale, F, -11.3, 11.3, B + 10.5, 1.15, -0.4, 0.6)
            for i in range(5):
                x, _, z = F(-11.3 + bay * i, 0, -0.4)
                k.box(pale, (0.8, 1.2, 0.8), (x, B + 10.5, z))
                if 0 < i < 4:
                    urn(k, pale, x, B + 11.7, z, 1.5)
        a, b = sorted((z0, z1))
        for y in (B + 9.4, B + 10.45):
            k.poly(stone, (X0 + 0.2, y, a), (X1 - 0.2, y, a), (X1 - 0.2, y, b), (X0 + 0.2, y, b))
        # The end pavilion: solid, a door through it along the arcade, a vase in each niche.
        p, q = sorted((c + e * 36.4, c + e * 42.0))
        for n, F, half in onto(-6.0, 3.6, p, q):
            if n in "NS":
                k.arch(wall_, F, -half, half, B, B + 9.8, 0, 1.7, B + 5.0, B, 2.8, 8, (0.35, 0.14), None, False, pale)
            else:
                wall(k, wall_, F, -half, half, B, B + 9.8, 0, 3)
                arched(k, stone, F, 0, B + 1.4, B + 5.4, 0.95, 0.06, 8)
                x, _, z = F(0, 0, 0.35)
                k.turned(pale, [(0.5, B + 1.4), (0.25, B + 1.9), (0.62, B + 2.9), (0.55, B + 3.5), (0.3, B + 3.8), (0.42, B + 4.0), (0.02, B + 4.5)], 8, (x, 0, z))
                k.box(pale, (1.8, 0.9, 0.2), (0, B + 6.4, 0.05), F)
            for s in (-half + 0.45, half - 0.45):
                upright(k, pale, F, s, B, B + 9.0, 0.9, 0, 0.24)
            k.cornice(pale, F, -half - 0.6, half + 0.6, [(0, B + 9.1), (0.25, B + 9.3), (0.25, B + 9.9), (0.8, B + 10.2), (0.8, B + 10.6), (0, B + 10.8)])
            rail(k, pale, F, -half, half, B + 10.8, 1.2, -0.3, 0.6)
            for s in (-half + 0.3, half - 0.3):
                x, _, z = F(s, 0, -0.3)
                k.box(pale, (0.8, 1.3, 0.8), (x, B + 10.8, z))
                urn(k, pale, x, B + 12.1, z, 1.7)
        k.poly(stone, (-6, B + 10.7, p), (3.6, B + 10.7, p), (3.6, B + 10.7, q), (-6, B + 10.7, q))
        # The stair beyond it, trophies of arms on its walls.
        for i in range(12):
            zz = c + e * (42.4 + i * 0.75)
            k.box(stone, (6.4, (B + 0.3) * (1 - (i + 0.5) / 12) + 0.3, 0.78), (-1.2, -0.3, zz))
        for x in (-5.2, 2.8):
            w0, w1 = sorted((c + e * 42.4, c + e * 52.4))
            k.box(pale, (1.3, B + 1.2, 3.0), (x, -0.4, c + e * 44))
            k.box(pale, (1.3, B - 0.8, 6.8), (x, -0.4, (w0 + w1) / 2 + e * 1.6))
            steed(k, pale, (x, B - 1.2, c + e * 50), 3.2, 90 if e > 0 else -90, triangles=300)
            statue(k, pale, (x, B + 0.8, c + e * 44), 3.4, triangles=260)
    # ---- the hall: three tall glazed arches front and back, coupled columns, an attic, the eagle on its orb.
    for n, F, half in onto(-9.0, 7.6, c - 13.9, c + 13.9):
        y1 = B + 11.6
        if n in "EW":
            for i in range(-1, 2):
                k.arch(wall_, F, i * 6.1 - 3.05, i * 6.1 + 3.05, B, y1, i * 6.1, 2.1, B + 6.2, B, 0.7, 12, (0.55, 0.22), glass_, False, pale)
                for t in (-0.7, 0, 0.7):
                    k.pipe(pale, [F(i * 6.1 + t, B, -0.62), F(i * 6.1 + t, B + 7.9, -0.62)], 0.06, 4)
                for y in (2.0, 4.0, 6.2):
                    k.pipe(pale, [F(i * 6.1 - 2.1, B + y, -0.62), F(i * 6.1 + 2.1, B + y, -0.62)], 0.06, 4)
                k.box(pale, (1.1, 1.3, 0.6), (i * 6.1, B + 8.2, 0.2), F)
            for e in (-1, 1):
                a, b = sorted((e * 9.15, e * half))
                wall(k, wall_, F, a, b, B, y1, 0, 5)
                s = e * 11.5
                arched(k, stone, F, s, B + 1.6, B + 6.2, 1.0, 0.06, 8)
                x, _, z = F(s, 0, 0.4)
                k.turned(pale, [(0.6, B + 1.6), (0.3, B + 2.2), (0.75, B + 3.3), (0.65, B + 4.0), (0.35, B + 4.3), (0.5, B + 4.6), (0.02, B + 5.2)], 8, (x, 0, z))
                k.box(pale, (2.0, 1.0, 0.2), (s, B + 7.4, 0.05), F)
            for s in (-9.15, -3.05, 3.05, 9.15):
                for t in (-0.45, 0.45):
                    k.column(pale, F, s + t, 0.62, B + 0.8, B + 6.0, 0.36, 12)
                k.box(stone, (2.0, 0.8, 1.2), (s, B, 0.6), F)
                k.box(pale, (2.0, 0.6, 1.3), (s, B + 6.0, 0.6), F)
        else:
            k.arch(wall_, F, -half, half, B, y1, 0, 2.4, B + 6.0, B, 1.0, 10, (0.5, 0.2), dark, False, pale)
        for s in (-half + 0.5, half - 0.5):
            upright(k, pale, F, s, B, y1 - 0.6, 1.0, 0, 0.26)
        k.cornice(pale, F, -half - 0.8, half + 0.8, [(0, y1 - 1.2), (0.3, y1 - 1.0), (0.3, y1 - 0.4), (1.0, y1), (1.0, y1 + 0.4), (0, y1 + 0.6)])
        wall(k, wall_, off(F, 0, 0, -0.5), -half + 0.5, half - 0.5, y1 + 0.4, y1 + 3.9, 0, 5)
        k.box(pale, (2 * half - 0.4, 0.4, 0.9), (0, y1 + 3.7, -0.4), F)
        if n in "EW":
            k.box(pale, (17.6, 2.6, 0.24), (0, y1 + 0.9, -0.45), F)
            k.box(stone, (16.6, 1.7, 0.1), (0, y1 + 1.35, -0.32), F)
    y1 = B + 11.6
    k.poly(stone, (-8.5, y1 + 4.0, c - 13.4), (7.1, y1 + 4.0, c - 13.4), (7.1, y1 + 4.0, c + 13.4), (-8.5, y1 + 4.0, c + 13.4))
    for i, (w, h) in enumerate(((18.4, 0.7), (16.6, 0.7), (6.0, 0.9))):
        k.box(stone, (4.4 - i * 0.6, h, w), (4.2, y1 + 4.0 + i * 0.7, c))
    top = y1 + 6.3
    k.ball(pale, 1.0, (4.2, top + 0.9, c), segs=12, rings=8)
    k.ball(pale, 0.75, (4.2, top + 2.7, c), (0.8, 1.35, 0.8), 10, 8)
    k.ball(pale, 0.36, (4.5, top + 3.9, c + 0.1), segs=8, rings=6)
    for e in (-1, 1):
        for d in (0.12, -0.12):
            k.poly(pale, (4.2 + d, top + 2.9, c), (4.2 + d, top + 4.3, c + e * 1.7), (4.2 + d, top + 4.7, c + e * 3.0), (4.2 + d, top + 3.5, c + e * 2.6), (4.2 + d, top + 2.2, c + e * 1.0))
        for a, l in ((0.5, 3.0), (0.9, 3.2), (1.25, 3.0)):
            k.pipe(pale, [(4.0, top - 0.4, c + e * 0.8), (4.0, top - 0.4 + math.cos(a) * l * 0.7, c + e * (0.8 + math.sin(a) * l))], [0.14, 0.42], 5)
        for j in range(3):
            k.ball(pale, 0.75 - j * 0.1, (4.4, y1 + 5.7 + 0.5, c + e * (4.4 + j * 1.5)), (0.8, 1.0, 1.0), 8, 6)
        statue(k, pale, (4.3, y1 + 5.4, c + e * 7.6), 3.0, triangles=260)
    # ---- the stair before it, in two arms.
    for e in (-1, 1):
        for i in range(12):
            u = (i + 0.5) / 12
            k.box(stone, (2.8, B * (1 - u) + 0.2, 0.62), (10.0, 0, c + e * (3.0 + i * 0.6)))
        k.box(pale, (0.4, 1.0, 5.6), (8.6, B, c + e * 12.6))
        k.pipe(pale, [(11.5, B + 1.0, c + e * 2.8), (11.5, 1.0, c + e * 10.2)], 0.17, 4)
    k.box(stone, (2.8, B, 6.0), (10.0, 0, c))
    k.box(pale, (0.4, 1.0, 5.8), (11.4, B, c))
    return k.node("gloriette", 5.0, 0.5, 12)


# ------------------------------------------------------------------------ the Upper Belvedere
def belvedere():
    # x to the lower gardens (north), three storeys there and two to the pond, whose ground lies S higher; eight-sided corner towers.
    k = Kit()
    white, trim, dark = mat("bv_white", 0xE9E4DA, 0.9), mat("bv_trim", 0xF5F1E8, 0.87), mat("bv_dark", 0x33302E, 0.4, 0.2)
    copper, shade_, slate = mat("bv_copper", 0x8AB09A, 0.75, 0.1), mat("bv_shade", 0x668C7C, 0.8, 0.1), mat("bv_slate", 0x6C7472, 0.85)
    iron, gold = mat("bv_iron", 0x2F4A42, 0.6, 0.3), mat("bv_gold", 0xC9A04A, 0.5, 0.4)
    S, L, H, M = 2.6, 15.6, 21.4, 22.6
    c = -1.4

    def rows(F, half, n, north, tall):
        bay = 2 * half / n
        for i in range(n):
            s = -half + bay * (i + 0.5)
            if north:
                round_pane(k, trim, dark, F, s, 0.8, 4.3, 0.85, 0.22, 0, 6) if not tall else pane(k, trim, dark, F, s, 0.8, 0.85, 3.3)
            else:
                pane(k, trim, dark, F, s, S + 0.9, 0.7, 1.3, 0.2, 0, False, False)
            pane(k, trim, dark, F, s, 7.6, 0.85, 3.5, 0.24)
            brow(k, trim, F, s, 11.7, 1.35, 0, 1 + i % 2)
            if tall:
                pane(k, trim, dark, F, s, 16.6, 0.85, 2.3, 0.24)
        for i in range(n + 1):
            s = max(-half + 0.4, min(half - 0.4, -half + bay * i))
            upright(k, trim, F, s, 6.9, L - 1.0, 0.75, 0, 0.16)
            if tall:
                upright(k, trim, F, s, L + 0.4, H - 0.9, 0.75, 0, 0.16)
        k.box(trim, (2 * half, 0.4, 0.4), (0, 6.3, 0.08), F)
        k.box(trim, (2 * half, 0.8, 0.3), (0, 0 if north else S - 0.4, 0.05), F)

    def crest(F, half, y, each=4.6, d=-0.25):
        rail(k, trim, F, -half, half, y, 1.1, d, 0.62)
        for i, s in enumerate(spread(-half, half, each)):
            x, _, z = F(s, 0, d)
            k.box(trim, (0.7, 1.2, 0.7), (x, y, z))
            statue(k, trim, (x, y + 1.2, z), 2.0, triangles=120) if i % 2 == 0 else urn(k, trim, x, y + 1.2, z, 1.4)

    def mansard(x0, x1, z0, z1, y0, y1, y2, inn, m, ridge):
        """A steep lower slope with dormers, a flatter one over it."""
        a, b = (x0, x1, z0, z1), (x0 + inn, x1 - inn, z0 + inn, z1 - inn)
        ring = lambda q, y: [(q[0], y, q[2]), (q[1], y, q[2]), (q[1], y, q[3]), (q[0], y, q[3])]  # noqa: E731
        k.grid(m, [ring(a, y0), ring(b, y1)], True, 20)
        t = (b[0] + ridge, b[1] - ridge, b[2] + ridge, b[3] - ridge)
        k.grid(m, [ring((b[0] - 0.4, b[1] + 0.4, b[2] - 0.4, b[3] + 0.4), y1), ring(t, y2)], True, 20)
        k.poly(m, *ring(t, y2))
        for z in (t[2], t[3]):
            k.turned(iron, [(0.35, y2), (0.16, y2 + 0.6), (0.4, y2 + 1.1), (0.12, y2 + 1.5), (0.03, y2 + 2.8)], 6, ((t[0] + t[1]) / 2, 0, z))
        return ring

    # ---- wings, high blocks, the middle: walls, windows, eaves.
    for z0, z1 in ((-51.2, -34.4), (31.7, 48.2)):
        for x, nx in ((9.8, 1), (-12.5, -1)):
            F = facing(x, (z0 + z1) / 2, nx, 0)
            wall(k, white, F, -(z1 - z0) / 2, (z1 - z0) / 2, 0, L, 0, 4.5)
            rows(F, (z1 - z0) / 2, 4, nx > 0, False)
            eaves(k, trim, F, (z1 - z0) / 2, L - 0.5, 1.1, 0.8)
            crest(F, (z1 - z0) / 2, L + 0.3, 4.2)
        k.poly(slate, (-12.5, L + 0.3, z0), (9.8, L + 0.3, z0), (9.8, L + 0.3, z1), (-12.5, L + 0.3, z1))
        slated(k, copper if z0 < 0 else slate, -9.6, 7.0, z0 + 1.6, z1 - 1.6, L + 0.3, L + 4.0, 4.0, "z")
    for z0, z1 in ((-34.4, -9.6), (7.2, 31.7)):
        for x, nx in ((9.6, 1), (-12.5, -1)):
            F = facing(x, (z0 + z1) / 2, nx, 0)
            wall(k, white, F, -(z1 - z0) / 2, (z1 - z0) / 2, 0, H, 0, 4.5)
            rows(F, (z1 - z0) / 2, 5, nx > 0, True)
            k.box(trim, (z1 - z0, 0.45, 0.5), (0, L - 0.2, 0.1), F)
            eaves(k, trim, F, (z1 - z0) / 2, H - 0.5, 1.2, 0.9)
            crest(F, (z1 - z0) / 2, H + 0.3, 4.9)
        out = -1 if z0 < 0 else 1
        E_ = facing(-1.45, z0 if z0 < 0 else z1, 0, out)
        wall(k, white, E_, -11.05, 11.05, L, H, 0, 4.5)
        for s in (-6, 0, 6):
            pane(k, trim, dark, E_, s, 17.4, 0.85, 1.9)
        eaves(k, trim, E_, 11.05, H - 0.5, 1.2, 0.9)
        crest(E_, 11.05, H + 0.3, 5.4)
        k.poly(slate, (-12.5, H + 0.3, z0), (9.6, H + 0.3, z0), (9.6, H + 0.3, z1), (-12.5, H + 0.3, z1))
        mansard(-11.6, 8.7, z0 + 0.9, z1 - 0.9, H + 0.3, H + 2.6, H + 6.2, 0.8, copper, 6.4)
        for x, nx in ((8.55, 1), (-11.45, -1)):
            F = facing(x, (z0 + z1) / 2, nx, 0)
            for s in spread(-11.6, 11.6, 4.7):
                k.box(shade_, (1.7, 1.5, 1.4), (s, H + 0.9, -0.3), F)
                k.poly(dark, F(s - 0.5, H + 1.1, 0.43), F(s + 0.5, H + 1.1, 0.43), F(s + 0.5, H + 2.1, 0.43), F(s - 0.5, H + 2.1, 0.43))
    # ---- the middle's north side, its corners cut back: three doors behind columns, tall round windows, a roof in two tiers.
    ring = [(9.6, c - 11.3), (15.4, c - 8.2), (15.4, c + 8.2), (9.6, c + 11.3)]
    for i, (a, b) in enumerate(zip(ring, ring[1:])):
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / l, -(b[0] - a[0]) / l)
        wall(k, white, F, -l / 2, l / 2, 0, M, 0, 4.5)
        for s in ((-5.3, 0, 5.3) if i == 1 else (0,)):
            round_pane(k, trim, dark, F, s, 0.4, 5.0, 1.35 if i == 1 else 1.0, 0.25)
            round_pane(k, trim, dark, F, s, 7.6, 11.9, 1.2 if i == 1 else 0.9, 0.25)
            brow(k, trim, F, s, 12.5, 1.7, 0, 2)
            k.poly(trim, *[F(s + 1.25 * math.cos(TAU * j / 8 + 0.39), 17.9 + 1.5 * math.sin(TAU * j / 8 + 0.39), 0.05) for j in range(8)])
            k.poly(dark, *[F(s + 1.0 * math.cos(TAU * j / 8 + 0.39), 17.9 + 1.25 * math.sin(TAU * j / 8 + 0.39), 0.11) for j in range(8)])
        for s in ((-l / 2 + 0.5, -2.65, 2.65, l / 2 - 0.5) if i == 1 else (-l / 2 + 0.4, l / 2 - 0.4)):
            upright(k, trim, F, s, 6.8, L - 0.8, 0.9, 0, 0.24)
            upright(k, trim, F, s, L + 0.4, M - 0.9, 0.9, 0, 0.24)
        k.box(trim, (l, 0.5, 0.6), (0, L - 0.2, 0.12), F)
        eaves(k, trim, F, l / 2, M - 0.5, 1.2, 0.95)
        crest(F, l / 2, M + 0.3, 4.1)
        if i == 1:
            k.box(trim, (l + 0.6, 0.6, 2.4), (0, 5.7, 1.1), F)
            rail(k, trim, F, -l / 2, l / 2, 6.3, 1.0, 2.1, 0.6)
            for s in (-7.7, -6.9, -3.05, -2.25, 2.25, 3.05, 6.9, 7.7):
                k.column(trim, F, s, 1.75, 0, 5.7, 0.33, 10)
    for x, nx in ((-12.5, -1),):
        F = facing(x, c, nx, 0)
        wall(k, white, F, -9, 9, S, M, 0, 4.5)
        eaves(k, trim, F, 9, M - 0.5, 1.2, 0.95)
        crest(F, 9, M + 0.3, 4.6)
    for e in (-1, 1):
        F = facing(-1.45, c + e * 11.3, 0, e)
        wall(k, white, F, -11.05, 11.05, H - 0.4, M, 0, 5)
        eaves(k, trim, F, 11.05, M - 0.5, 1.0, 0.7)
    k.poly(slate, (-12.5, M + 0.3, c - 11.3), (9.6, M + 0.3, c - 11.3), (15.4, M + 0.3, c - 8.2), (15.4, M + 0.3, c + 8.2), (9.6, M + 0.3, c + 11.3), (-12.5, M + 0.3, c + 11.3))
    x0, x1, z0, z1 = -11.4, 13.8, c - 9.4, c + 9.4
    box_ = lambda q, y: [(x0 + q, y, z0 + q), (x1 - q, y, z0 + q), (x1 - q, y, z1 - q), (x0 + q, y, z1 - q)]  # noqa: E731
    k.grid(shade_, [box_(0, M + 0.3), box_(0.7, M + 2.7)], True, 20)
    k.grid(copper, [box_(-0.7, M + 2.7), box_(-0.5, M + 3.0), box_(1.6, M + 3.9), box_(5.6, M + 7.6)], True, 20)
    k.poly(copper, *box_(5.6, M + 7.6))
    for x, nx in ((13.5, 1), (-11.1, -1)):
        F = facing(x, c, nx, 0)
        for s in (-5.4, 0, 5.4):
            k.box(shade_, (1.8, 1.7, 1.2), (s, M + 0.7, -0.2), F)
            k.poly(dark, F(s - 0.55, M + 0.95, 0.43), F(s + 0.55, M + 0.95, 0.43), F(s + 0.55, M + 2.1, 0.43), F(s - 0.55, M + 2.1, 0.43))
    for z in (z0 + 5.6, z1 - 5.6):
        k.turned(iron, [(0.4, M + 7.5), (0.2, M + 8.2), (0.55, M + 8.9), (0.15, M + 9.4), (0.03, M + 11.4)], 7, (1.2, 0, z))
    # ---- the south porch: three glazed arches, oval windows, the big curled gable with the arms; ramps up to it from both sides.
    F = facing(-18.6, c, -1, 0)
    half = 8.1
    for i in range(-1, 2):
        s = i * 5.3
        k.arch(white, F, s - 2.65, s + 2.65, S, L + 0.6, s, 1.95, S + 5.0, S + 0.6, 0.8, 12, (0.35, 0.18), dark, False, trim)
        for t in (-0.65, 0.65):
            k.pipe(iron, [F(s + t, S + 0.6, -0.72), F(s + t, S + 6.7, -0.72)], 0.05, 4)
        for y in (2.6, 5.0):
            k.pipe(iron, [F(s - 1.95, S + y, -0.72), F(s + 1.95, S + y, -0.72)], 0.05, 4)
        k.poly(trim, *[F(s + 1.35 * math.cos(TAU * j / 14), S + 9.2 + 0.72 * math.sin(TAU * j / 14), 0.06) for j in range(14)])
        k.poly(dark, *[F(s + 1.1 * math.cos(TAU * j / 14), S + 9.2 + 0.5 * math.sin(TAU * j / 14), 0.12) for j in range(14)])
    for s in (-7.75, -2.65, 2.65, 7.75):
        upright(k, trim, F, s, S, L - 0.9, 1.0 if abs(s) > 5 else 0.8, 0, 0.35)
        k.box(trim, (1.3, 0.8, 0.8), (s, L - 1.7, 0.2), F)
    for e in (-1, 1):
        N = facing(-15.55, c + e * half, 0, e)
        wall(k, white, N, -3.05, 3.05, S, L + 0.6, 0, 4)
        round_pane(k, trim, dark, N, 0, S + 0.8, S + 6.2, 1.1, 0.25)
        eaves(k, trim, N, 3.05, L - 0.2, 1.1, 0.8)
        crest(N, 2.9, L + 0.7, 3)
    eaves(k, trim, F, half, L - 0.2, 1.1, 0.8)
    k.poly(slate, (-18.6, L + 0.7, c - half), (-12.5, L + 0.7, c - half), (-12.5, L + 0.7, c + half), (-18.6, L + 0.7, c + half))
    curve = [(6.6, 0), (5.8, 0.5), (5.0, 1.5), (4.3, 2.9), (3.4, 4.1), (2.2, 5.0), (0.9, 5.45)]
    gable_ = [(a, L + 0.6 + b) for a, b in curve] + [(-a, L + 0.6 + b) for a, b in reversed(curve)]
    k.poly(white, *[F(*p, 0.15) for p in gable_])
    k.poly(white, *[F(*p, -0.7) for p in gable_])
    k.pipe(trim, [F(*p, 0.05) for p in gable_], 0.36, 5)
    k.poly(trim, *[F(1.7 * math.cos(TAU * j / 12), L + 3.1 + 1.9 * math.sin(TAU * j / 12), 0.2) for j in range(12)])
    k.poly(gold, *[F(1.15 * math.cos(TAU * j / 12), L + 3.1 + 1.4 * math.sin(TAU * j / 12), 0.28) for j in range(12)])
    for s, y, h in ((0, L + 6.1, 2.4), (-7.4, L + 0.7, 2.3), (7.4, L + 0.7, 2.3)):
        x, _, z = F(s, 0, -0.3)
        statue(k, trim, (x, y, z), h, triangles=160)
    for i in range(4):
        k.box(trim, (17 - i * 0.2, S + 0.15 * (4 - i), 0.5), (0, 0, 0.3 + i * 0.5), F)
    for e in (-1, 1):
        a, b = e * 8.5, e * 20
        k.add(trim, [F(a, 0, 0.3), F(a, S + 0.6, 0.3), F(b, S, 0.3), F(b, 0, 0.3), F(a, 0, 4.4), F(a, S + 0.6, 4.4), F(b, S, 4.4), F(b, 0, 4.4)], [(0, 1, 2, 3), (4, 5, 6, 7), (1, 5, 6, 2), (3, 2, 6, 7)])
        k.pipe(trim, [F(a, S + 1.5, 4.3), F(b, S + 0.9, 4.3)], 0.15, 4)
        x, _, z = F(e * 9.2, 0, 5.4)
        k.box(trim, (3.6, 1.7, 1.8), (x, S - 0.4, z))
        steed(k, trim, (x, S + 1.3, z), 3.4, 180, triangles=420)
    # ---- the ends between the towers, the towers with their domes.
    for z, e in ((-59.6, -1), (56.6, 1)):
        F = facing(-1.6, z, 0, e)
        wall(k, white, F, -6.8, 6.8, 0, L, 0, 4.5)
        rows(F, 6.4, 3, True, False)
        eaves(k, trim, F, 6.8, L - 0.5, 1.1, 0.8)
        crest(F, 6.6, L + 0.3, 4.4)
        z0, z1 = sorted((z, -51.2 if e < 0 else 48.2))
        k.poly(slate, (-12.5, L + 0.3, z0), (9.8, L + 0.3, z0), (9.8, L + 0.3, z1), (-12.5, L + 0.3, z1))
        slated(k, copper, -7, 3.6, z0 + 1, z1 - 0.4, L + 0.3, L + 3.4, 3, "x")
    for tx, tz in ((-13.0, -56.6), (10.1, -56.6), (9.9, 53.9), (-13.2, 53.9)):
        r = 5.55
        side = 2 * r * math.tan(math.pi / 8)
        north = tx > 0
        for i in range(8):
            F = around(TAU * i / 8, r, 0, tx, tz)
            x, _, z = F(0, 0, 0)
            if -12.4 < x < 9.7 and -59.5 < z < 56.5:
                continue
            wall(k, white, F, -side / 2, side / 2, 0, L + 0.8, 0, 4)
            if i % 2 == 0 and north:
                round_pane(k, trim, dark, F, 0, 0.4, 4.7, 1.15, 0.24)
            elif i % 2:
                pane(k, trim, dark, F, 0, 0.9 if north else S + 0.8, 0.75, 3.2 if north else 2.2, 0.22, 0, True, False)
            else:
                pane(k, trim, dark, F, 0, S, 0.8, 2.9, 0.22, 0, False, False)
            pane(k, trim, dark, F, 0, 7.6, 0.85, 3.6, 0.24)
            brow(k, trim, F, 0, 11.8, 1.35, 0, 1 + (i // 2) % 2)
            for s in (-side / 2 + 0.3, side / 2 - 0.3):
                upright(k, trim, F, s, 6.9, L - 0.4, 0.6, 0, 0.2)
            k.box(trim, (side, 0.4, 0.5), (0, 6.3, 0.1), F)
            eaves(k, trim, F, side / 2, L + 0.2, 1.1, 0.8)
            rail(k, trim, F, -side / 2, side / 2, L + 1.1, 0.95, -0.2, 0.7)
            x, _, z = F(side / 2, 0, -0.2)
            statue(k, trim, (x, L + 1.6, z), 1.9, triangles=100) if i % 2 else urn(k, trim, x, L + 1.6, z, 1.5)
        k.turned(shade_, [(5.2, L + 1.0), (4.9, L + 2.5), (5.3, L + 2.7)], 8, (tx, 0, tz), turn=math.pi / 8, angle=20)
        k.turned(copper, [(5.3, L + 2.7), (5.05, L + 3.9), (4.4, L + 5.3), (3.3, L + 6.5), (1.9, L + 7.3), (0.7, L + 7.7)], 16, (tx, 0, tz), angle=50)
        k.turned(iron, [(0.75, L + 7.6), (0.35, L + 8.1), (0.62, L + 8.8), (0.18, L + 9.4), (0.04, L + 11.6)], 8, (tx, 0, tz))
    return k.node("upper-belvedere", 6.0, 0.5, 12)


BUILD = {"schonbrunn": schonbrunn, "gloriette": gloriette, "upper-belvedere": belvedere}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
