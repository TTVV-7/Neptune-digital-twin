"""Boston's best-known buildings for City Drive, one file each, made and placed as Washington's are (washington.py).

    ~/bl/bin/python scripts/blender/boston.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import lib  # noqa: E402
from lib import export, reset  # noqa: E402
from mason import Kit  # noqa: E402
from america import *  # noqa: E402,F403
from london import gable, turret  # noqa: E402
from london_more import gothic  # noqa: E402
from paris import rose, statue  # noqa: E402

BRICK, SASH = 0x96503C, (0.56, 0.4)


def sashes(k, trim, F, s0, s1, n, y0, y1, w, d=0.03):
    """White bars across windows already there."""
    for i in range(n):
        s = s0 + (s1 - s0) * (i + 0.5) / n
        k.box(trim, (0.1, y1 - y0, 0.1), (s, y0, d), F)
        k.box(trim, (w, 0.12, 0.1), (s, (y0 + y1) / 2, d), F)


def massachusetts_state_house():
    # Charles Bulfinch's of 1798 on Beacon Hill: red brick, a white colonnade over an arcade, the gilded dome; the yellow-brick annexe behind and a marble wing either side.
    k = Kit()
    M = stone, trim, pane, roof = paint("msh", BRICK, 0xF1EDE2, 0x2C343A, 0x7C7A74)
    white = (mat("msh_white", 0xF1EDE2, 0.7), trim, pane, roof)
    marble = paint("msh_wing", 0xDDD8CC, 0xE8E4D8, 0x2C343A, 0x8F8C84)
    yellow = paint("msh_back", 0xCDB684, 0xDDCDA4, 0x2C343A, 0x8F8C84)
    gold = mat("msh_gold", 0xE0AE35, 0.28, 0.85)
    y = hall(k, M, oblong(18, 37, -26, 26), 0, [(5.6, (0.55, 0.36), 0.3), (6.2, (0.55, 0.3), 0.3), (4.4, (0.6, 0.42), 0)], 4.4, 0.7, 1.0, foot=6)
    F = facing(37, 0, 1, 0)
    arched(k, M, lambda s, h, d=0.0: F(s, h, d + 4.6), -14.4, 14.4, 0, 5.8, 7, 3.4, 1.35, 0, 2.2, (0.3, 0.12))
    for e in (-1, 1):
        k.poly(stone, F(e * 14.4, 0, 4.6), F(e * 14.4, 5.8, 4.6), F(e * 14.4, 5.8, 0), F(e * 14.4, 0, 0))
    k.box(trim, (29.4, 0.6, 5.2), (0, 5.8, 2.4), F)
    for i in range(12):
        s = -13.4 + i * 26.8 / 11
        k.column(trim, F, s, 3.9, 6.4, 14.2, 0.42, 8)
    k.box(trim, (29, 1.8, 5), (0, 14.2, 2.4), F)
    k.box(stone, (28, 5.4, 9), (0, 16, 0), F)
    openings(k, trim, pane, lambda s, h, d=0.0: F(s, h, d + 4.54), -13, 13, 16.6, 20.6, 7, 1, (0.6, 0.36), 0.3)
    k.cornice(trim, lambda s, h, d=0.0: F(s, h, d + 4.5), -14.4, 14.4, [(0, 21), (0.5, 21.4), (0.5, 21.9), (0, 21.9)])
    gable(k, trim, F, 0, 21.9, 8, 4.2, 4.6)
    x = 27
    pitched(k, roof, 19, 36, -14, 14, 21.4, 23.4, "z", 5)
    drum(k, trim, x, 0, [(8.4, 21), (8.4, 24.4), (8.9, 24.7), (8.9, 25.2), (8.0, 25.3)], 32, 25)
    slits(k, pane, x, 0, 8.42, 16, 22.3, 24.0, 0.9)
    dome(k, gold, x, 0, 8.0, 25.2, 7.6, 32, 0, top=1.3)
    drum(k, trim, x, 0, [(1.9, 32.6), (2.0, 33.2), (1.3, 33.3), (1.3, 36.2), (1.8, 36.5), (1.8, 36.9)], 12, 25)
    slits(k, pane, x, 0, 1.32, 6, 33.7, 35.8, 0.6)
    dome(k, gold, x, 0, 1.5, 36.9, 1.7, 12, rows=4)
    k.pipe(gold, [(x, 38.4, 0), (x, 41.4, 0)], 0.09, 5)
    k.ball(gold, 0.42, (x, 40.0, 0), (1, 1.5, 1), 8, 6)
    for e in (-1, 1):
        s = lambda a, b: (min(e * a, e * b), max(e * a, e * b))  # noqa: E731
        hall(k, marble, oblong(-3, 48, *s(53, 69)), 0, [(5.4, (0.55, 0.4), 0.5), (5.6, (0.5, 0.3), 0), (4.6, (0.55, 0.4), 0)], 4.6, 0.9, 1.2, order=(1, 2, 0.7, 0.35), foot=6)
        hall(k, marble, oblong(5, 21, *s(26, 53)), 0, [(5.4, (0.55, 0.4), 0.5), (5.6, (0.5, 0.3), 0), (3.0, (0.55, 0.4), 0)], 4.6, 0.8, 1.0, foot=6, skip=(0, 2))
    hall(k, yellow, oblong(-104, 18, -26, 33), 0, [(5.4, (0.5, 0.4), 0.5), (5.6, (0.5, 0.3), 0), (5, (0.55, 0.4), 0.6), (3, (0.6, 0.4), 0)], 4.6, 0.9, 1.0, foot=6)
    steps(k, mat("msh_step", 0xB9B4A8, 0.92), facing(41.6, 0, 1, 0), 13, -4.5, 0, 0, 14, 16, cheeks=1.2)
    return k.node("massachusetts-state-house", 5.0, 0.48, 12)


def old_state_house():
    # 1713: a small brick house in the middle of the street, stepped gables with a gilded lion and unicorn, the balcony the Declaration was read from, a white tower in three stages.
    k = Kit()
    M = stone, trim, pane, roof = paint("osh", 0xA2573F, 0xF0EBDD, 0x2A3238, 0x6B6660)
    gold = mat("osh_gold", 0xDDA93A, 0.35, 0.75)
    silver = mat("osh_silver", 0xC9CBCB, 0.35, 0.7)
    X, Z = 16.4, 5.7
    pts = oblong(-X, X, -Z, Z)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], (0, 0))
        n = 10 if h > 10 else 3
        storeys(k, M, F, -h, h, 0, [(4.0, (0.6, 0.4), 0.3), (4.2, (0.6, 0.34), 0.3), (3.6, (0.6, 0.4), 0)], 2 * h / n, 0.25)
        for y0, y1 in ((0.8, 3.2), (4.7, 7.5), (8.9, 11.1)):
            sashes(k, trim, F, -h, h, n, y0, y1, 2 * h / n * 0.4, -0.18)
        if h > 10:
            k.cornice(trim, F, -h, h, [(0, 11.2), (0.5, 11.6), (0.5, 12), (0, 12)], False)
        else:
            # The stepped gable, its clock (east) and its beasts.
            for y0, y1, w in ((11.8, 13.6, 5.7), (13.6, 15.4, 4.3), (15.4, 17.2, 2.9), (17.2, 18.8, 1.5)):
                k.box(stone, (2 * w, y1 - y0, 0.5), (0, y0, -0.25), F)
                k.box(trim, (2 * w + 0.3, 0.25, 0.7), (0, y1, -0.25), F)
            k.poly(trim, *[F(math.cos(TAU * q / 20) * 1.25, 14.6 + math.sin(TAU * q / 20) * 1.25, 0.06) for q in range(20)])
            k.pipe(pane, [F(0.5, 15.2, 0.1), F(0, 14.6, 0.1), F(0, 13.7, 0.1)], 0.07, 4)
            for e, m in ((-1, gold), (1, silver)):
                s = e * 4.9
                k.pipe(m, [F(s - e * 0.6, 13.8, -0.2), F(s - e * 0.4, 15.0, -0.2), F(s - e * 0.5, 16.1, -0.2)], [0.42, 0.46, 0.3], 6)
                k.ball(m, 0.42, F(s - e * 0.75, 16.4, -0.2), segs=7, rings=5)
                for y in (15.4, 14.9):
                    k.pipe(m, [F(s - e * 0.5, y, -0.2), F(s - e * 1.4, y + 0.5, -0.2)], 0.13, 4)
                k.pipe(m, [F(s, 13.9, -0.2), F(s + e * 0.4, 14.8, -0.2), F(s + e * 0.2, 15.7, -0.2)], 0.1, 4)
            # The balcony.
            k.box(trim, (3.4, 0.25, 1.5), (0, 4.4, 0.75), F)
            for j in range(9):
                k.box(trim, (0.1, 0.9, 0.1), (-1.6 + j * 0.4, 4.6, 1.42), F)
            k.box(trim, (3.4, 0.14, 0.16), (0, 5.45, 1.42), F)
            k.box(trim, (2.6, 3.2, 0.2), (0, 4.6, 0.05), F)
            k.box(pane, (1.6, 2.6, 0.2), (0, 4.7, 0.1), F)
            gable(k, trim, F, 0, 7.8, 1.6, 0.8, 0.3)
    pitched(k, roof, -X + 0.4, X - 0.4, -Z - 0.2, Z + 0.2, 12, 17.6, "x")
    for x in (-10, -5, 5, 10):
        for e in (-1, 1):
            F = facing(x, e * 4.4, 0, e)
            k.box(trim, (1.5, 2.2, 2.4), (0, 12.6, -1.2), F)
            k.box(pane, (0.9, 1.4, 0.06), (0, 13.1, 0.02), F)
            gable(k, trim, F, 0, 14.8, 0.9, 0.7, 0.05)
    x = 1
    for h, y0, y1 in ((2.7, 14, 20.6), (2.1, 20.6, 25.2)):
        for ax, az in SIDES:
            F = facing(x + ax * h, az * h, ax, az)
            k.arch(trim, F, -h, h, y0, y1, 0, 0.75, y1 - 2.0, y0 + (3.4 if h > 2.5 else 1.2), 0.2, 8, None, pane)
            for s in (-h + 0.3, h - 0.3):
                k.box(trim, (0.4, y1 - y0, 0.3), (s, y0, 0.05), F)
            k.cornice(trim, F, -h - 0.4, h + 0.4, [(0, y1 - 0.5), (0.45, y1 - 0.1), (0.45, y1 + 0.2), (-0.8, y1 + 0.2)], False)
    drum(k, trim, x, 0, [(1.5, 25.2), (1.5, 28.4), (1.8, 28.6), (1.8, 28.9)], 8, 20)
    slits(k, pane, x, 0, 1.4, 8, 25.8, 28, 0.6)
    k.turned(roof, [(1.7, 28.9), (1.3, 30), (0.5, 30.6), (0.08, 31.2)], 12, (x, 0, 0), angle=50)
    k.pipe(gold, [(x, 31, 0), (x, 34, 0)], 0.06, 5)
    k.box(gold, (1.5, 0.5, 0.06), (x, 33, 0))
    return k.node("old-state-house", 4.0, 0.5, 14)


def faneuil_hall():
    # Red brick in three orders of pilasters, arches on two floors, round windows in the gable, the white cupola with the grasshopper.
    k = Kit()
    M = stone, trim, pane, roof = paint("fan", 0x7F4539, 0xEFE9DA, 0x2A3238, 0x6A6C6C)
    gold = mat("fan_gold", 0xDDA93A, 0.35, 0.75)
    X, Z = 15.6, 12.4
    pts = oblong(-X, X, -Z, Z)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], (0, 0))
        n = 9 if h > 13 else 7
        arched(k, M, F, -h, h, 0, 5.2, n, 3.2, 1.0, 0, 0.5, (0.22, 0.1))
        arched(k, M, F, -h, h, 5.2, 10.6, n, 8.4, 0.9, 6.2, 0.35, (0.2, 0.1))
        arched(k, M, F, -h, h, 10.6, 15.2, n, 13.2, 0.85, 11.5, 0.35, (0.2, 0.1))
        sashes(k, trim, F, -h, h, n, 6.2, 9.2, 1.8, -0.28)
        sashes(k, trim, F, -h, h, n, 11.5, 14, 1.7, -0.28)
        for j in range(n + 1):
            k.box(stone, (0.55, 15.0, 0.4), (-h + 2 * h * j / n, 0, 0), F)
            for y in (4.5, 9.9, 14.3):
                k.box(trim, (0.75, 0.5, 0.52), (-h + 2 * h * j / n, y, 0), F)
        for y in (5.0, 10.4):
            k.box(trim, (2 * h, 0.5, 0.7), (0, y, 0), F)
        k.cornice(trim, F, -h - 0.6, h + 0.6, [(0, 14.8), (0.6, 15.3), (0.6, 15.8), (0, 15.8)], False)
        if h < 13:
            k.poly(stone, F(-h, 15.6), F(h, 15.6), F(0, 21.4))
            # A half-round window under a white arch, a round one either side of it.
            k.poly(pane, *[F(math.cos(math.pi * q / 14) * 1.9, 16.3 + math.sin(math.pi * q / 14) * 1.7, 0.05) for q in range(15)])
            for q in range(1, 6):
                k.pipe(trim, [F(0, 16.3, 0.08), F(math.cos(math.pi * q / 6) * 1.9, 16.3 + math.sin(math.pi * q / 6) * 1.7, 0.08)], 0.05, 4)
            for r in (2.0, 3.7):
                k.pipe(trim, [F(math.cos(math.pi * q / 14) * r, 16.2 + math.sin(math.pi * q / 14) * r * 0.92, 0.08) for q in range(15)], 0.16, 4)
            for s in (-6, 6):
                k.poly(pane, *[F(s + math.cos(TAU * q / 16) * 0.62, 17.0 + math.sin(TAU * q / 16) * 0.62, 0.05) for q in range(16)])
                k.pipe(trim, [F(s + math.cos(TAU * q / 16) * 0.7, 17.0 + math.sin(TAU * q / 16) * 0.7, 0.08) for q in range(17)], 0.12, 4)
            for e in (-1, 1):
                k.pipe(trim, [F(e * (h + 0.4), 15.7, 0.2), F(0, 21.6, 0.2)], 0.32, 4)
    pitched(k, roof, -X + 0.1, X - 0.1, -Z - 0.5, Z + 0.5, 15.6, 21.5, "x")
    for x in (-10, -4, 2, 8):
        for e in (-1, 1):
            F = facing(x, e * 8.6, 0, e)
            k.box(trim, (1.5, 2.1, 3), (0, 16.3, -1.5), F)
            k.box(pane, (0.9, 1.3, 0.06), (0, 16.7, 0.02), F)
            gable(k, trim, F, 0, 18.4, 0.9, 0.7, 0.05)
    x = 11.4
    for ax, az in SIDES:
        F = facing(x + ax * 2.9, az * 2.9, ax, az)
        k.box(trim, (5.8, 4.6, 0.3), (0, 19.4, -0.15), F)
    k.box(trim, (6.5, 0.4, 6.5), (x, 23.8, 0))
    drum(k, trim, x, 0, [(2.2, 24.2), (2.2, 27.8), (2.7, 28.1), (2.7, 28.5)], 8, 20, TAU / 16, TAU * 17 / 16)
    slits(k, pane, x, 0, 2.06, 8, 24.8, 27.4, 0.95)
    k.turned(gold, [(2.4, 28.5), (2.1, 29.6), (1.1, 30.6), (0.3, 31), (0.3, 31.8), (0.05, 32.4)], 16, (x, 0, 0), angle=50)
    k.pipe(gold, [(x, 32, 0), (x, 34, 0)], 0.05, 4)
    k.pipe(gold, [(x - 0.8, 33.6, 0), (x + 0.2, 33.8, 0), (x + 0.8, 34.1, 0)], [0.06, 0.18, 0.1], 5)
    k.pipe(gold, [(x - 0.1, 33.7, 0), (x - 0.5, 34.4, 0), (x - 0.9, 33.6, 0)], 0.05, 4)
    return k.node("faneuil-hall", 4.0, 0.5, 14)


def quincy_market():
    # Alexander Parris's of 1826: 165 m of granite, a Doric porch at either end, a copper dome over the middle; glass canopies down both sides.
    k = Kit()
    M = stone, trim, pane, roof = paint("qui", 0xB9B4AA, 0xC8C3B8, 0x2A3238, 0x5C6266)
    copper, frame = mat("qui_dome", 0x7F9A8E, 0.6, 0.15), mat("qui_frame", 0x37423E, 0.5, 0.3)
    glas = mat("qui_glass", 0xB9CCCB, 0.2, 0.2)
    lean = lambda x: x * 0.036  # noqa: E731
    k.poly(roof, *[(x, 9.5, lean(x) + z) for x, z in ((-70, -7.6), (70, -7.6), (70, 7.6), (-70, 7.6))])
    for e in (-1, 1):
        F, h = wall((-70, lean(-70) + e * 7.6), (70, lean(70) + e * 7.6), (0, 0))
        storeys(k, M, F, -h, h, 0, [(4.6, (0.45, 0.3), 0.4), (4.4, (0.62, 0.4), 0)], 4.4, 0.35)
        k.cornice(trim, F, -h, h, [(0, 8.6), (0.6, 9), (0.6, 9.5), (0, 9.5)], False)
        k.poly(roof, F(-h, 9.5, 0), F(h, 9.5, 0), (70, 13, lean(70)), (-70, 13, lean(-70)))
        # The canopy.
        for f in (-1, 1):
            a, b = f * 12, f * 68
            k.poly(glas, F(a, 4.4, 0.2), F(b, 4.4, 0.2), F(b, 3.4, 5.6), F(a, 3.4, 5.6))
            k.poly(glas, F(a, 3.4, 5.6), F(b, 3.4, 5.6), F(b, 0.9, 5.7), F(a, 0.9, 5.7))
            for j in range(15):
                s = mix(a, b, j / 14)
                k.pipe(frame, [F(s, 0, 5.7), F(s, 3.4, 5.6), F(s, 4.4, 0.2)], 0.09, 4)
            for d, y in ((5.65, 3.4), (5.7, 0.9)):
                k.pipe(frame, [F(a, y, d), F(b, y, d)], 0.08, 4)
    for e in (-1, 1):
        F = facing(e * 70, lean(e * 70), e, 0)
        k.box(stone, (15.2, 1.0, 11), (0, 0, 5.5), F)
        portico(k, M, F, 7.6, 1.0, 9.6, 4, 10.6, 3.2, 0.66, 1.5, 1, carving=False, sided=10)
        k.poly(pane, *[F(math.cos(TAU * q / 16) * 0.9, 10.9 + math.sin(TAU * q / 16) * 0.9, 10.75) for q in range(16)])
        steps(k, trim, F, 7, 0, 1.0, 11, 12.6, 4)
    hall(k, M, oblong(-9, 9, -9, 9), 0, [(4.8, (0.5, 0.3), 0.4), (6.6, (0.6, 0.4), 0)], 4.4, 0.7, 0.8)
    drum(k, stone, 0, 0, [(8.0, 11), (8.0, 14.4), (8.6, 14.7), (8.6, 15.2), (7.8, 15.3)], 32, 25)
    slits(k, pane, 0, 0, 8.02, 12, 12, 13.8, 1.4)
    dome(k, copper, 0, 0, 7.8, 15.2, 5.0, 32, 16, None, 0.12, 1.6)
    drum(k, copper, 0, 0, [(1.6, 20), (1.6, 21), (0.1, 21.8)], 12, 25)
    return k.node("quincy-market", 5.0, 0.48, 12)


def trinity_church():
    # H H Richardson's of 1877: Dedham granite banded with brown sandstone, squat and round-arched, the great central tower under red tiles.
    k = Kit()
    M = stone, trim, pane, roof = paint("tri", 0xC2A78E, 0x7F4A38, 0x272C34, 0xA2523C)
    dark = mat("tri_band", 0x86503C, 0.9)
    lit = glass(0x2F3A60)
    cz = -12.5

    def banded(F, h, ys, d=0.05):
        for y in ys:
            k.box(dark, (2 * h, 0.45, d * 2), (0, y, 0), F)

    # The four arms, nave to the west (+x), each with its gable; the apse behind; the parish house to one side.
    for ax, az, w, l0, l1, n in ((1, 0, 7.6, 8, 24, 3), (0, 1, 7.6, 8, 20.5, 3), (0, -1, 7.6, 8, 17.5, 3)):
        F = facing(ax * l1, cz + az * l1, ax, az)
        k.poly(stone, F(-w, 0), F(w, 0), F(w, 13.6), F(0, 21), F(-w, 13.6))
        arched(k, M, lambda s, y, d=0.0: F(s, y, d + 0.1), -w + 1, w - 1, 6.6, 13, 3, 10.4, 1.2, 7.4, 0.5, (0.45, 0.2), steps_=8)
        rose(k, F, trim, lit, 1.7, 15.7, 0.1, 8, 20) if ax == 0 else None
        banded(F, w, (2.5, 5.8, 13.4))
        for e in (-1, 1):
            G = facing(ax * (l0 + l1) / 2 + abs(az) * e * w, cz + az * (l0 + l1) / 2 + abs(ax) * e * w, abs(az) * e, abs(ax) * e)
            arched(k, M, G, -(l1 - l0) / 2, (l1 - l0) / 2, 0, 13.6, n, 9.4, 1.1, 5.4, 0.5, (0.4, 0.16))
            banded(G, (l1 - l0) / 2, (2.5, 4.8, 12.6))
            k.pipe(trim, [F(e * (w + 0.3), 13.4, 0.2), F(0, 21.2, 0.2)], 0.35, 4)
        a, b = sorted((ax * l0, ax * l1)) if ax else sorted((cz + az * l0, cz + az * l1))
        if ax:
            pitched(k, roof, a, b, cz - w, cz + w, 13.6, 21, "x", 0, stone, 0.4)
        else:
            pitched(k, roof, -w, w, a, b, 13.6, 21, "z", 0, stone, 0.4)
    drum(k, stone, -8, cz, [(9.6, 0), (9.6, 13.4), (10.1, 13.7), (10.1, 14.1)], 20, 25, TAU / 4, TAU * 3 / 4)
    for i in range(7):
        F = around(TAU / 4 + TAU / 2 * (i + 0.5) / 7, 9.62, 0, -8, cz)
        k.arch(trim, F, -1.7, 1.7, 6, 12, 0, 1.1, 9.6, 6.6, 0.1, 8, (0.4, 0.2), pane)
        k.box(dark, (4.4, 0.45, 0.1), (0, 5, 0), F)
    drum(k, roof, -8, cz, [(10.1, 14), (0.1, 21)], 20, 30, TAU / 4, TAU * 3 / 4)
    # The west porch and its two towers.
    P = facing(32, cz, 1, 0)
    arched(k, M, P, -7.5, 7.5, 0, 8.2, 3, 4.6, 1.8, 0, 3.4, (0.8, 0.3))
    k.box(trim, (15, 0.9, 0.7), (0, 7.8, 0), P)
    k.poly(roof, P(-7.5, 8.6, 0), P(7.5, 8.6, 0), P(7.5, 11, -8), P(-7.5, 11, -8))
    for e in (-1, 1):
        x, z, h = 25.2, cz + e * 10.8, 3.4
        for ax, az in SIDES:
            F = facing(x + ax * h, z + az * h, ax, az)
            k.poly(stone, F(-h, 0), F(h, 0), F(h, 16), F(-h, 16))
            arched(k, M, F, -h, h, 16, 24, 2, 20.6, 1.1, 17.4, 0.7, (0.35, 0.16))
            k.box(pane, (0.8, 3.4, 0.1), (0, 8, 0.02), F)
            banded(F, h, (2.5, 5.8, 13.4, 15.8))
            gable(k, stone, F, 0, 24, 1.8, 3.4, 0.1)
        for a in (-1, 1):
            for b in (-1, 1):
                turret(k, stone, trim, x + a * h, z + b * h, 0.7, 14, 25, 4, 8, (), roof)
        k.grid(roof, [[(x + a * h, 24.2, z + b * h) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(x, 34.5, z)] * 4], True, 20)
    # The great tower.
    h = 7.3
    for ax, az in SIDES:
        F = facing(ax * h, cz + az * h, ax, az)
        k.poly(stone, F(-h, 13), F(h, 13), F(h, 24), F(-h, 24))
        arched(k, M, F, -h + 1.4, h - 1.4, 24, 33, 3, 29.6, 1.3, 25.2, 0.8, (0.45, 0.2))
        for e in (-1, 1):
            k.box(stone, (1.4, 9, 0.3), (e * (h - 0.7), 24, -0.1), F)
        arched(k, M, F, -h + 1.4, h - 1.4, 33, 38, 5, 36, 0.75, 33.8, 0.5, (0.25, 0.14), steps_=6)
        for e in (-1, 1):
            k.box(stone, (1.4, 5, 0.3), (e * (h - 0.7), 33, -0.1), F)
        banded(F, h, (22.5, 23.7, 32.6, 37.7), 0.14)
        k.box(stone, (3.8, 5.6, 1.6), (0, 38, -0.9), F)
        k.arch(trim, lambda s, y, d=0.0: F(s, y, d - 0.08), -1.9, 1.9, 38, 43.6, 0, 0.9, 41, 38.8, 0.1, 8, (0.3, 0.16), pane)
        gable(k, trim, F, 0, 43.6, 2.2, 3, 0)
    for a in (-1, 1):
        for b in (-1, 1):
            turret(k, stone, trim, a * h, cz + b * h, 1.5, 13, 40, 8.5, 8, (24, 33), roof)
    k.grid(roof, [[(math.cos(TAU * (i + 0.5) / 8) * r, y, cz + math.sin(TAU * (i + 0.5) / 8) * r) for i in range(8)] for r, y in ((8.2, 38.2), (0.4, 61))], True, 20)
    k.pipe(trim, [(0, 60.6, cz), (0, 64.6, cz)], 0.16, 5)
    k.box(trim, (1.6, 0.25, 0.25), (0, 63.2, cz))
    hall(k, M, oblong(-32, -12, 0, 28), 0, [(6, (0.55, 0.36), 0.4), (6, (0.55, 0.36), 0)], 4.4, 0.6, 0, flat=False)
    pitched(k, roof, -32, -12, 0, 28, 12, 19, "z", 5, None, 0.4)
    return k.node("trinity-church-boston", 5.0, 0.46, 12)


def old_north_church():
    # 1723: a plain brick box and a tower, the white steeple the two lanterns hung in.
    k = Kit()
    M = stone, trim, pane, roof = paint("onc", 0x8A4A3A, 0xF2EEE3, 0x2A3238, 0x5A5E60)
    X, Z = 7.6, 10.6
    for e in (-1, 1):
        F = facing(e * X, -1.4, e, 0)
        for y0, y1 in ((0, 6), (6, 12.4)):
            arched(k, M, F, -Z, Z, y0, y1, 5, y1 - 2.2, 0.95, y0 + 1.6, 0.3, (0.2, 0.08))
            sashes(k, trim, F, -Z, Z, 5, y0 + 1.6, y1 - 1.4, 1.8, -0.24)
        k.cornice(trim, F, -Z, Z, [(0, 12), (0.5, 12.4), (0.5, 12.9), (0, 12.9)], False)
        G = facing(0, -1.4 + e * Z, 0, e)
        k.poly(stone, G(-X, 0), G(X, 0), G(X, 12.6), G(0, 18.4), G(-X, 12.6))
    pitched(k, roof, -X, X, -1.4 - Z, -1.4 + Z, 12.7, 18.5, "z", 0, stone, 0.4)
    z, h = 11.6, 3.3
    for ax, az in SIDES:
        F = facing(ax * h, z + az * h, ax, az)
        k.poly(stone, F(-h, 0), F(h, 0), F(h, 28.5), F(-h, 28.5))
        for y in (5.8, 12.4, 19, 28.2):
            k.box(trim, (2 * h + 0.3, 0.35, 0.4), (0, y, 0), F)
        for y in (7.4, 14, 21.5):
            k.arch(trim, facing(ax * (h + 0.14), z + az * (h + 0.14), ax, az), -1.3, 1.3, y - 0.3, y + 4, 0, 0.8, y + 2.6, y, 0.05, 8, (0.2, 0.12), pane)
        # The steeple: a square stage with its balustrade, an arched one, the lantern, the spire.
        k.poly(trim, F(-h, 28.6), F(h, 28.6), F(h, 30), F(-h, 30))
        for q, y0, y1 in ((2.6, 30, 36.6), (1.95, 36.6, 41.4)):
            G = facing(ax * q, z + az * q, ax, az)
            k.arch(trim, G, -q, q, y0, y1, 0, q * 0.42, y1 - 2.2, y0 + 0.9, 0.25, 8, (0.16, 0.1), pane)
            for s in (-q + 0.25, q - 0.25):
                k.box(trim, (0.4, y1 - y0, 0.3), (s, y0, 0.05), G)
            k.cornice(trim, G, -q - 0.35, q + 0.35, [(0, y1 - 0.4), (0.4, y1), (0.4, y1 + 0.3), (-0.8, y1 + 0.3)], False)
        for a in (-1, 1):
            k.pipe(trim, [F(a * h, 30, 0), F(a * h, 31.6, 0)], 0.14, 4)
    F = facing(0, z + h, 0, 1)
    k.box(trim, (3.2, 4.4, 0.4), (0, 0, 0.1), F)
    k.box(mat("onc_door", 0x33443C, 0.7), (2, 3.4, 0.3), (0, 0, 0.25), F)
    gable(k, trim, F, 0, 4.4, 1.9, 1.0, 0.5)
    drum(k, trim, 0, z, [(1.35, 41.6), (1.35, 44), (1.6, 44.2), (1.6, 44.6)], 8, 20)
    slits(k, pane, 0, z, 1.28, 8, 42, 43.8, 0.6)
    k.turned(trim, [(1.45, 44.6), (0.75, 48), (0.1, 55)], 8, (0, 0, z), angle=30)
    k.pipe(mat("onc_gold", 0xDDA93A, 0.35, 0.75), [(0, 54.8, z), (0, 58, z)], 0.07, 4)
    k.box(mat("onc_gold", 0xDDA93A, 0.35, 0.75), (1.6, 0.5, 0.06), (0, 56.8, z))
    return k.node("old-north-church", 4.0, 0.5, 14)


def custom_house_tower():
    # A Greek temple of 1847 in Quincy granite with a tower of 1915 growing out of its dome: 151 m, clocks on four sides, eagles, a pyramid at the top.
    k = Kit()
    M = stone, trim, pane, roof = paint("cht", 0xC9C2B3, 0xD8D1C2, 0x2F383E, 0x8E8A80)
    hall(k, M, oblong(-12.5, 12.5, -21, 21), 0, [(3.6, (0.55, 0.5), 0.5), (8.4, (0.6, 0.3), 0)], 4.2, 0.9, 0.6)
    for ax, az, w in ((1, 0, 8.8), (-1, 0, 8.8)):
        F = facing(ax * 12.5, 0, ax, az)
        k.box(stone, (17.6, 3.6, 5), (0, 0, 2.5), F)
        portico(k, M, F, 8.8, 3.6, 14.2, 6, 4.8, 3.8, 0.7, 2.0, 0, carving=False, sided=10)
        steps(k, trim, F, 8, 0, 3.6, 5, 10.5, 10, cheeks=1)
    for e in (-1, 1):
        for a in (-1, 1):
            for i in range(4):
                k.column(trim, facing(a * 12.5, 0, a, 0), e * (11 + i * 3.1), 0.9, 3.6, 11.6, 0.62, 8)
        pitched(k, roof, -12.5, 12.5, *sorted((e * 9, e * 21)), 12.4, 17, "z", 0, stone, 0.2)
    h = 9.9
    for ax, az in SIDES:
        F = facing(ax * h, az * h, ax, az)
        k.poly(stone, F(-h, 10), F(h, 10), F(h, 22), F(-h, 22))
        openings(k, stone, pane, F, -h + 2, h - 2, 22, 84, 5, 16, (0.55, 0.42), 0.35)
        for e in (-1, 1):
            k.box(stone, (2, 74, 0.5), (e * (h - 1), 10, -0.2), F)
        k.cornice(trim, F, -h, h, [(0, 83.4), (0.7, 84), (0.7, 84.8), (0, 84.8)], False)
        # The loggia of columns, then the clock.
        k.poly(pane, F(-h, 85, -1.6), F(h, 85, -1.6), F(h, 97, -1.6), F(-h, 97, -1.6))
        for e in (-1, 1):
            k.box(stone, (3.4, 12.4, 1.8), (e * (h - 1.7), 84.8, -0.9), F)
        for i in range(6):
            k.column(trim, F, -5.6 + i * 11.2 / 5, -0.8, 85, 96.4, 0.55, 8)
        k.box(stone, (2 * h, 2.8, 1.8), (0, 96.4, -0.9), F)
        k.cornice(trim, F, -h - 0.6, h + 0.6, [(0, 98.4), (1.1, 99.2), (1.1, 100), (-0.8, 100)], False)
        q = 8.2
        G = facing(ax * q, az * q, ax, az)
        k.poly(stone, G(-q, 99), G(q, 99), G(q, 113), G(-q, 113))
        k.poly(mat("cht_dial", 0xE9E4D2, 0.5, 0, 0xF0E6C8, 0.5), *[G(math.cos(TAU * j / 28) * 4.0, 106 + math.sin(TAU * j / 28) * 4.0, 0.12) for j in range(28)])
        for a, l in ((0.9, 3.2), (2.7, 2.2)):
            k.pipe(mat("cht_hand", 0x4A3A22, 0.5), [G(0, 106, 0.24), G(math.cos(a) * l, 106 + math.sin(a) * l, 0.24)], 0.2, 4)
        for j in range(12):
            k.box(mat("cht_hand", 0x4A3A22, 0.5), (0.24, 0.7, 0.12), (math.cos(TAU * j / 12) * 3.5, 105.65 + math.sin(TAU * j / 12) * 3.5, 0.16), G)
        k.cornice(trim, G, -q - 0.6, q + 0.6, [(0, 112.2), (0.9, 113), (0.9, 113.8), (-0.8, 113.8)], False)
        for e in (-1, 1):
            k.box(trim, (1.8, 3.4, 1.8), (e * (q - 0.4), 113.8, -0.6), G)
        k.poly(pane, G(-1.1, 115.4, -1.0), G(1.1, 115.4, -1.0), G(1.1, 118, -1.6), G(-1.1, 118, -1.6))
    square = lambda r: oblong(-r, r, -r, r)  # noqa: E731
    k.grid(stone, [[(x, y, z) for x, z in square(r)] for r, y in ((7.8, 113.8), (7.4, 117), (1.9, 143))], True, 20)
    for i in range(6):
        r = mix(7.4, 1.9, i / 6)
        k.band(trim, square(r)[::-1], [(0.02, 117 + i * 4.33), (0.2, 117.1 + i * 4.33), (0, 117.6 + i * 4.33)])
    k.box(trim, (4.4, 0.8, 4.4), (0, 143, 0))
    drum(k, trim, 0, 0, [(1.5, 143.8), (1.5, 147), (1.9, 147.3), (0.2, 150.6)], 8, 30)
    k.pipe(trim, [(0, 150, 0), (0, 154, 0)], 0.12, 5)
    return k.node("custom-house-tower", 6.0, 0.55, 10, broad=True)


def clarendon():
    # The John Hancock Tower: sixty storeys of pale blue mirror on a slim parallelogram, a notch down each of its narrow ends.
    k = Kit()
    sky, bars, roof = mat("clr_glass", 0x86A9C2, 0.06, 0.75), mat("clr_bar", 0x9DB4C4, 0.35, 0.6), mat("clr_roof", 0x6E7880, 0.8)
    pts = [(-40, 2), (-38.6, 20.4), (-36, 23), (-40, 26), (-40, 37), (40, -1), (38.6, -18), (35.2, -22), (40, -25), (40, -36)]
    glazed(k, sky, bars, pts, 4.6, 240, 60, 7.4, 0.12, 0.05)
    glazed(k, glass(0x3A4A56), bars, pts, -1, 4.6, 1, 4)
    k.poly(roof, *[(x, 240, z) for x, z in pts])
    return k.node("200-clarendon", 5.0, 0.75, 8, ground=True, broad=True)


def prudential_tower():
    # 1965: a square shaft of grey-green panes and pale steel, a taller storey half way and at the top, its mast.
    k = Kit()
    sky, bars = mat("pru_glass", 0x56666A, 0.2, 0.35), mat("pru_bar", 0xAEB3AC, 0.5, 0.4)
    band, roof = mat("pru_band", 0x7E8682, 0.6, 0.2), mat("pru_roof", 0x8A8A84, 0.9)
    pts = oblong(-25.5, 25.5, -23.5, 23.5)
    y = 8
    glazed(k, glass(0x3C464A), bars, pts, 0, 8, 1, 6, 0.4, 0.2)
    for y1, floors in ((100, 25), (106, 0), (205, 27), (214, 0)):
        if floors:
            glazed(k, sky, bars, pts, y, y1, floors, 1.9, 0.26, 0.12)
        else:
            glazed(k, band, bars, pts, y, y1, 1, 1.9, 0.34, 0.2)
        y = y1
    k.poly(roof, *[(x, 214, z) for x, z in pts])
    glazed(k, band, bars, oblong(-20, 20, -18, 18), 214, 228, 2, 3.8, 0.4, 0.15)
    k.poly(roof, *[(x, 228, z) for x, z in oblong(-20, 20, -18, 18)])
    red, white = mat("pru_red", 0xC23A2E, 0.6), mat("pru_white", 0xE9E7E2, 0.6)
    for i in range(6):
        k.pipe(white if i % 2 else red, [(0, 228 + i * 8.2, 0), (0, 236.2 + i * 8.2, 0)], 1.0 - i * 0.14, 6)
    for s in ((-8, -6), (9, 7), (-6, 9)):
        k.pipe(white, [(s[0], 228, s[1]), (s[0], 241, s[1])], 0.25, 5)
    return k.node("prudential-tower", 5.0, 0.65, 8, broad=True)


def public_library_boston():
    # Charles McKim's palace of 1895 on Copley Square: pink-grey granite, thirteen arched windows, a tiled roof with a green copper crest, two bronze ladies at the door.
    k = Kit()
    M = stone, trim, pane, roof = paint("bpl", 0xD0C6BA, 0xDCD3C7, 0x2D363C, 0xA5563F)
    copper, bronze = mat("bpl_copper", 0x74A08C, 0.6, 0.15), mat("bpl_bronze", 0x4A5048, 0.5, 0.4)
    con = paint("bpl_new", 0xC6BCAF, 0xC6BCAF, 0x2D363C, 0x98948A)
    X0, X1, Z = 4, 73, 34.5
    pts = oblong(X0, X1, -Z, Z)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], middle(pts))
        n = 13 if i != 3 else 11
        if i == 3:
            k.poly(stone, F(-h, 0), F(h, 0), F(h, 18.4), F(-h, 18.4))
        else:
            storeys(k, M, F, -h, h, 0, [(5.8, (0.68, 0.62), 0.6)], 2 * h / n, 0.4)
            arched(k, M, F, -h, h, 5.8, 16.4, n, 12.2, 1.85, 7.4, 0.8, (0.5, 0.25), steps_=12)
            k.poly(stone, F(-h, 16.4), F(h, 16.4), F(h, 18.4), F(-h, 18.4))
            for j in range(n):
                s = -h + 2 * h * (j + 0.5) / n
                k.box(trim, (3.4, 1.7, 0.2), (s, 7.4, -0.5), F)
                for a in (-0.7, 0.7):
                    k.box(trim, (0.16, 6, 0.16), (s + a, 9, -0.6), F)
        k.cornice(trim, F, -h - 1, h + 1, [(0, 17.2), (0.5, 17.8), (1.2, 18.4), (1.2, 18.9), (0, 18.9)], False)
        k.box(copper, (2 * h, 0.5, 0.5), (0, 18.9, 0.8), F)
        for j in range(round(2 * h / 1.5)):
            k.box(copper, (0.5, 0.6, 0.3), (-h + 0.75 + j * 1.5, 19.3, 0.8), F, 0.4)
        k.poly(roof, F(-h - 0.8, 18.9, 0.8), F(h + 0.8, 18.9, 0.8), F(h - 11, 24, -11), F(-h + 11, 24, -11))
        k.pipe(copper, [F(-h + 11, 24.2, -11), F(h - 11, 24.2, -11)], 0.4, 5)
        k.poly(roof, F(-h + 11, 24, -11), F(h - 11, 24, -11), F(h - 14, 19, -14), F(-h + 14, 19, -14))
    F = facing(X1, 0, 1, 0)
    for s in (-5.3, 0, 5.3):
        k.arch(trim, F, s - 2.6, s + 2.6, 0, 5.9, s, 1.6, 3.4, 0.6, 0.04, 10, (0.4, 0.2), pane)
        k.box(mat("bpl_iron", 0x26282A, 0.5, 0.4), (2.8, 3.2, 0.1), (s, 0.6, 0.06), F)
    steps(k, trim, F, 14, 0, 0.9, 0.5, 5, 6)
    for e in (-1, 1):
        k.box(trim, (3.2, 1.7, 3.2), (e * 12, 0, 4), F)
        k.turned(bronze, [(0.95, 1.7), (1.0, 2.6), (0.75, 3.1), (0.6, 4.0), (0.25, 4.4)], 8, F(e * 12, 0, 4), angle=60)
        k.ball(bronze, 0.34, F(e * 12, 4.7, 4), segs=7, rings=5)
    # (Philip Johnson's addition behind.)
    hall(k, con, oblong(-73, -3, -Z, Z), 0, [(5.6, (0.4, 0.3), 0.4), (10.4, None, 0), (4.4, (0.3, 0.3), 0)], 23, 0.5, 0.8, deep=1.2)
    return k.node("boston-public-library", 5.0, 0.5, 12)


def city_hall():
    # 1968, raw concrete on brick: heavy piers, the hooded boxes of the council's floors thrown out over the square, three storeys of small deep windows stepping out above.
    k = Kit()
    con, shade_, pane, roof = mat("bch_conc", 0xB0A797, 0.95), mat("bch_shade", 0x857D70, 0.95), glass(0x262C31), mat("bch_roof", 0x9A9284, 0.95)
    brick = mat("bch_brick", 0x8E4F3E, 0.92)
    block(k, brick, -36, 38, -46, 46, -5, 5.4, brick)
    block(k, shade_, -28, 28, -39, 39, 5.4, 21, roof)
    pts = oblong(-33, 33, -43, 43)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 4], middle(pts))
        n = round(2 * h / 9)
        for j in range(n + 1):
            s = -h + 1 + (2 * h - 2) * j / n
            k.box(con, (1.5, 16.5, 4.4), (s, 5, -1.8), F)
            k.box(con, (4.6, 1.4, 4.4), (s, 20, -1.8), F)
        for j in range(n):
            s = -h + 1 + (2 * h - 2) * (j + 0.5) / n
            k.box(pane, (5.4, 9, 0.2), (s, 6.4, -4.4), F)
            if (j + i) % 3 == 1:
                # (A hood.)
                k.box(con, (6.6, 5.2, 7), (s, 13.4, 0.6), F)
                k.box(pane, (5.4, 4, 0.2), (s, 14, 4.12), F)
                k.box(con, (0.5, 5.2, 0.8), (s, 13.4, 4.2), F)
    # The upper floors: each a run of fins, wider than the one below.
    for t in range(3):
        g = 1.6 * t
        y0, y1 = 21.4 + t * 4.2, 21.4 + (t + 1) * 4.2
        q = oblong(-34 - g, 34 + g, -44 - g, 44 + g)
        for i, p in enumerate(q):
            F, h = wall(p, q[(i + 1) % 4], middle(q))
            openings(k, con, pane, F, -h, h, y0, y1 - 0.5, round(2 * h / 1.55), 1, (0.42, 0.24), 1.0)
            k.poly(con, F(-h, y1 - 0.5), F(h, y1 - 0.5), F(h, y1), F(-h, y1))
        k.grid(shade_, [[(x, y0, z) for x, z in q], [(x * 0.9, y0, z * 0.9) for x, z in q]], True)
    top = 21.4 + 12.6
    k.grid(con, [[(x, top, z) for x, z in q], [(x * 0.72, top, z * 0.7) for x, z in q], [(x * 0.72, top - 8, z * 0.7) for x, z in q]], True, 20)
    k.poly(brick, *[(x * 0.73, top - 8, z * 0.71) for x, z in q])
    k.poly(brick, (38, 0.06, -56), (92, 0.06, -56), (92, 0.06, 56), (38, 0.06, 56))
    steps(k, brick, facing(38, 0, 1, 0), 42, 0, 5.4, 0, 14, 12)
    return k.node("boston-city-hall", 5.0, 0.45, 10)


def old_south_church():
    # Venetian Gothic of 1875 on Copley Square: puddingstone in brown, buff and grey bands, a copper lantern, the campanile 75 m high.
    k = Kit()
    M = stone, trim, pane, roof = paint("osc", 0x9E7F66, 0xD2B690, 0x272C34, 0x5E5A58)
    dark, copper = mat("osc_band", 0x6E4636, 0.9), mat("osc_copper", 0x6F9F8C, 0.6, 0.15)
    lit = glass(0x33406A)

    def banded(F, h, y0, y1, step=2.4):
        y = y0
        while y < y1:
            k.box(dark, (2 * h, 0.4, 0.1), (0, y, 0), F)
            y += step

    # The nave along z, transept across, the lantern over where they meet.
    for e in (-1, 1):
        F = facing(-3 + e * 8, 4, e, 0)
        k.poly(stone, F(-25, 0), F(25, 0), F(25, 12), F(-25, 12))
        for j in range(7):
            gothic(k, stone, trim, pane, F, -21 + j * 7, 3, 7.4, 1.5)
        banded(F, 25, 1, 12)
        G = facing(-3, 4 + e * 25, 0, e)
        k.poly(stone, G(-8, 0), G(8, 0), G(8, 12), G(0, 22.5), G(-8, 12))
        gothic(k, stone, trim, lit, G, 0, 4, 10.5, 3)
        banded(G, 8, 1, 12)
        H = facing(-3 + e * 14, 0, e, 0)
        k.poly(stone, H(-7, 0), H(7, 0), H(7, 12), H(0, 21), H(-7, 12))
        gothic(k, stone, trim, lit, H, 0, 4.4, 10.4, 2.8)
        banded(H, 7, 1, 12)
        for a in (-1, 1):
            K = facing(-3 + e * 11, a * 7, 0, a)
            k.poly(stone, K(-3, 0), K(3, 0), K(3, 12), K(-3, 12))
            k.pipe(trim, [H(a * 7.3, 11.7, 0.2), H(0, 21.3, 0.2)], 0.3, 4)
            k.pipe(trim, [G(a * 8.3, 11.7, 0.2), G(0, 22.8, 0.2)], 0.3, 4)
    pitched(k, roof, -11, 5, -21, 29, 12, 22.5, "z")
    pitched(k, roof, -17, 11, -7, 7, 12, 21, "x")
    for ax, az in SIDES:
        F = facing(-3 + ax * 4.6, az * 4.6, ax, az)
        k.poly(stone, F(-4.6, 16), F(4.6, 16), F(4.6, 23), F(-4.6, 23))
        for s in (-2.8, 0, 2.8):
            gothic(k, copper, copper, pane, F, s, 23.6, 27, 1.0)
        k.poly(copper, F(-4.6, 23, -0.2), F(4.6, 23, -0.2), F(4.6, 30, -0.2), F(-4.6, 30, -0.2))
        gable(k, copper, F, 0, 30, 3, 4, 0.2)
    k.grid(copper, [[(-3 + a * 5, 30, b * 5) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(-3, 41, 0)] * 4], True, 20)
    # The campanile.
    x, z, h = 12, -25, 4.3
    for ax, az in SIDES:
        F = facing(x + ax * h, z + az * h, ax, az)
        k.poly(stone, F(-h, 0), F(h, 0), F(h, 44), F(-h, 44))
        banded(F, h, 1.5, 44, 3.2)
        for y in (10, 20, 30):
            for s in (-1.4, 1.4):
                gothic(k, stone, trim, pane, F, s, y, y + 3.4, 0.6)
        arched(k, (stone, trim, pane), F, -h, h, 44, 58, 3, 53, 0.95, 45.6, 0.9, (0.3, 0.2), rise=1.5)
        k.cornice(trim, F, -h - 0.5, h + 0.5, [(0, 57.4), (0.7, 58.2), (0.7, 59), (0, 59)], False)
        gable(k, trim, F, 0, 59, 2.4, 3.6, 0.1)
    for a in (-1, 1):
        for b in (-1, 1):
            turret(k, stone, trim, x + a * h, z + b * h, 0.8, 0, 58, 6.5, 8, (20, 44), roof)
    k.grid(roof, [[(x + a * 4.4, 59, z + b * 4.4) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(x, 74, z)] * 4], True, 20)
    k.pipe(copper, [(x, 73.6, z), (x, 77, z)], 0.12, 4)
    hall(k, M, oblong(-16, 10, 18, 30), 0, [(5, (0.55, 0.4), 0.4), (5, (0.55, 0.4), 0.4), (4, (0.6, 0.4), 0)], 4, 0.5, 0.4)
    return k.node("old-south-church", 4.0, 0.46, 10)


def bunker_hill_monument():
    # 67 m of Quincy granite on Breed's Hill, the lodge at its foot and Colonel Prescott before it.
    k = Kit()
    stone, trim, pane, bronze = mat("bhm_stone", 0xB6B1A6, 0.9), mat("bhm_line", 0x9C978C, 0.92), glass(0x22282C), mat("bhm_bronze", 0x4A5048, 0.5, 0.4)
    at = lambda y: mix(4.6, 2.3, y / 61)  # noqa: E731
    square = lambda r, y: [(-r, y, -r), (r, y, -r), (r, y, r), (-r, y, r)]  # noqa: E731
    k.grid(stone, [square(at(y), y) for y in (0, 10, 20, 30, 40, 50, 61)] + [square(0.12, 67.4)], True, 20)
    for i in range(1, 30):
        r = at(i * 2.03)
        k.band(trim, [(p[0], p[2]) for p in square(r, 0)][::-1], [(0.0, i * 2.03 - 0.04), (0.03, i * 2.03), (0.0, i * 2.03 + 0.04)]) if i % 2 else None
    for ax, az in SIDES:
        k.box(pane, (0.7, 1.4, 0.2), (0, 61.6, -0.1), facing(ax * 2.15, az * 2.15, ax, az))
    k.turned(trim, [(13, 0), (13, 0.6), (12, 0.6), (12, 1.0), (0.1, 1.0)], 4, turn=TAU / 8)
    hall(k, (stone, trim, pane, trim), oblong(-13, -5.5, -5, 5), 0, [(5, (0.6, 0.4), 0)], 3, 0.6, 0.8)
    k.box(trim, (2.4, 2.4, 2.4), (13, 0, 0))
    statue(k, bronze, (13, 2.4, 0), 2.9)
    for i in range(28):
        a = TAU * i / 28
        k.pipe(bronze, [(math.cos(a) * 19, 0, math.sin(a) * 19), (math.cos(a) * 19, 1.5, math.sin(a) * 19)], 0.07, 4)
    k.pipe(bronze, [(math.cos(TAU * i / 28) * 19, 1.4, math.sin(TAU * i / 28) * 19) for i in range(29)], 0.05, 4)
    return k.node("bunker-hill-monument", 5.0, 0.65, 12, broad=True)


def mit_great_dome():
    # The Great Dome over Killian Court: ten Ionic columns in Indiana limestone, a low saucer on its stepped drum.
    k = Kit()
    M = stone, trim, pane, roof = paint("mit", 0xD9CFBB, 0xE4DBC9, 0x2D363C, 0xA9A494)
    rows = [(4.6, (0.4, 0.34), 0.5), (5.2, (0.36, 0.24), 0), (4.8, (0.36, 0.28), 0.4), (4.4, (0.4, 0.3), 0)]
    y = hall(k, M, oblong(-26, 21, -19, 19), 0, rows, 4.6, 0.9, 1.6)
    F = facing(21, 0, 1, 0)
    k.box(stone, (40, 4.6, 7), (0, -0.5, 3.5), F)
    for i in range(10):
        k.column(trim, F, -17.6 + i * 35.2 / 9, 5.0, 4.1, y - 2.6, 0.85, 10)
    k.box(stone, (40, 3.6, 7), (0, y - 2.6, 3.5), F)
    k.cornice(trim, lambda s, h, d=0.0: F(s, h, d + 7), -20.6, 20.6, [(0, y + 0.2), (0.9, y + 0.8), (0.9, y + 1.4), (0, y + 1.4)])
    k.poly(roof, *[F(s, y + 1.4, d) for s, d in ((-20, 0), (20, 0), (20, 7), (-20, 7))])
    steps(k, trim, F, 17, -0.5, 4.1, 7, 14, 12, cheeks=2)
    x = -7.6
    block(k, stone, x - 17, x + 17, -17, 17, y, y + 5)
    drum(k, trim, x, 0, [(17.4, y + 4), (17.4, y + 13), (18, y + 13.4), (18, y + 14.2), (16.6, y + 14.2), (16.6, y + 15.2), (15.8, y + 15.2), (15.8, y + 16.2), (15.0, y + 16.2), (15.0, y + 17.2), (14.2, y + 17.2), (14.2, y + 18.2)], 48, 20)
    slits(k, pane, x, 0, 17.42, 16, y + 6, y + 11, 1.6)
    dome(k, stone, x, 0, 14.2, y + 18.2, 5.6, 48, top=2.4)
    drum(k, trim, x, 0, [(2.4, y + 23.6), (2.4, y + 24.6), (0.1, y + 25)], 16, 25)
    for e in (-1, 1):
        s = sorted((e * 19, e * 62))
        hall(k, M, oblong(-24, -6, *s), 0, rows[:3] + [(3.4, (0.4, 0.3), 0)], 4.6, 0.8, 1.2, order=(1, 2, 0.6, 0.3))
    return k.node("mit-great-dome", 6.0, 0.5, 12)


def fenway_park():
    # 1912, and every wall of it a different angle: the brick front on Jersey Street, green steel stands, the high green wall in left field, the pale grass and red dirt.
    k = Kit()
    M = brick, trim, pane, roof = paint("fen", 0x9A5340, 0xD6CDB9, 0x2A3036, 0x6E716C)
    green, dark = mat("fen_green", 0x2F5E48, 0.75), mat("fen_dark", 0x24483A, 0.8)
    grass, stripe, dirt = mat("fen_grass", 0x5C8E3C, 0.98), mat("fen_grass2", 0x6A9C46, 0.98), mat("fen_dirt", 0xA8673F, 0.98)
    red, white, steel = mat("fen_red", 0xA93A34, 0.8), mat("fen_white", 0xE9E6DC, 0.7), mat("fen_steel", 0x8A9490, 0.5, 0.4)
    navy = mat("fen_navy", 0x27375C, 0.8)
    # Its outline (from the map), and the field inside it, home plate towards ( -44, -42 ).
    out = [(-42, 102), (-60, 102), (-88, 76), (-88, -45), (-82, -45), (-66, -110), (66, -110), (70, -107), (88, -77), (75, -41), (71, -23), (75, -21), (48, 53), (45, 51), (33, 83), (20, 110), (-39, 110)]
    field = [(-38, 69), (8, 70), (39, 46), (42, 45), (66, -21), (31, -34), (22, -49), (19, -55), (5, -62), (-18, -67), (-25, -67), (-36, -58), (-46, -38), (-50, -22), (-45, -3), (-46, 15), (-52, 34), (-52, 51), (-49, 59)]
    k.poly(grass, *[(x, 0.35, z) for x, z in field])
    home, first, second, third = (-38, -50), (-31, -24), (-6, -31), (-13, -57)
    k.poly(dirt, *[(x, 0.4, z) for x, z in ((-41, -51), (-34, -18), (-16, -16), (1, -24), (1, -36), (-10, -60), (-14, -61), (-36, -54))])
    k.poly(stripe, *[(x, 0.45, z) for x, z in ((-34, -45), (-29, -27), (-10, -33), (-16, -52))])
    k.turned(dirt, [(3, 0.46), (0.1, 0.8)], 16, (-22, 0, -39))
    for x, z in (first, second, third, home):
        k.box(white, (0.9, 0.12, 0.9), (x, 0.46, z))
    # The stands between the field and the wall outside: rows of seats, red low down and green above.
    import bisect  # noqa: F401
    def near(p):
        best = None
        for i, a in enumerate(field):
            b = field[(i + 1) % len(field)]
            dx, dz = b[0] - a[0], b[1] - a[1]
            t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)))
            q = (a[0] + dx * t, a[1] + dz * t)
            d = math.dist(p, q)
            if best is None or d < best[0]:
                best = (d, q)
        return best
    ring = []
    for i, a in enumerate(out):
        b = out[(i + 1) % len(out)]
        n = max(1, round(math.dist(a, b) / 9))
        ring += [(mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)) for j in range(n)]
    for i, p in enumerate(ring):
        q = ring[(i + 1) % len(ring)]
        (d0, f0), (d1, f1) = near(p), near(q)
        F, h = wall(p, q, (-8, 0))
        if max(d0, d1) < 9:
            # (The Green Monster, eleven metres high, its seats on top.)
            continue
        deep = (d0 + d1) / 2
        high = min(13.5, 2.5 + deep * 0.34)
        top = high + 1.5
        front = p[0] < -87 and q[0] < -87
        if front:
            # Jersey Street: round-headed gates with green doors, and banners down the piers between them.
            n = max(1, round(2 * h / 4.6))
            w = 2 * h / n
            arched(k, (brick, trim, green, roof), F, -h, h, 0, 8, n, 4.2, 1.35, 0.25, 0.5, (0.35, 0.12))
            k.box(trim, (2 * h, 0.35, 0.25), (0, 7.5, 0.1), F)
            for j in range(n):
                c = -h + (j + 0.5) * w
                k.box(dark, (0.12, 4.2, 0.1), (c, 0.2, -0.42), F)
                k.box(dark, (2.7, 0.14, 0.1), (c, 4.1, -0.42), F)
            if i % 2:
                k.pipe(steel, [F(-h, 12.6, 0.1), F(-h, 12.6, 1.5)], 0.05, 4)
                k.box(red if i % 4 == 1 else navy, (0.07, 4.6, 1.2), (-h, 7.9, 0.85), F)
                k.box(white, (0.09, 0.5, 0.8), (-h, 11.3, 0.85), F)
        else:
            openings(k, brick, pane, F, -h, h, 0, min(top, 8), max(1, round(2 * h / 4.4)), 1, (0.4, 0.4), 0.4)
        if top > 8:
            openings(k, brick, pane, F, -h, h, 8, top, max(1, round(2 * h / 4.4)), 1, (0.55, 0.5), 0.4)
        k.cornice(trim, F, -h, h, [(0, top - 0.6), (0.4, top - 0.2), (0.4, top + 0.4), (-0.3, top + 0.4)], False)
        rows = max(3, round(deep / 2.6))
        for r in range(rows):
            u, v = r / rows, (r + 1) / rows
            A, B = (mix(f0[0], p[0], u), mix(f0[1], p[1], u)), (mix(f1[0], q[0], u), mix(f1[1], q[1], u))
            C, D = (mix(f0[0], p[0], v), mix(f0[1], p[1], v)), (mix(f1[0], q[0], v), mix(f1[1], q[1], v))
            y0, y1 = 1.4 + high * u, 1.4 + high * v
            m = red if u < 0.55 else green
            k.poly(m, (*A[:1], y0, A[1]), (B[0], y0, B[1]), (B[0], y1, B[1]), (A[0], y1, A[1]))
            k.poly(steel if r % 3 else dark, (A[0], y1, A[1]), (B[0], y1, B[1]), (D[0], y1, D[1]), (C[0], y1, C[1]))
        k.poly(green, (f0[0], 0.3, f0[1]), (f1[0], 0.3, f1[1]), (f1[0], 1.5, f1[1]), (f0[0], 1.5, f0[1]))
        if p[0] < 40 and p[1] < 30 and deep > 26:
            # The grandstand's roof on its posts.
            a, b = 0.45, 1.0
            P = lambda f, o, t, y: (mix(f[0], o[0], t), y, mix(f[1], o[1], t))  # noqa: E731
            k.poly(green, P(f0, p, a, 14.2), P(f1, q, a, 14.2), P(f1, q, b, 16.6), P(f0, p, b, 16.6))
            k.poly(dark, P(f0, p, a, 14.0), P(f1, q, a, 14.0), P(f1, q, a, 15.0), P(f0, p, a, 15.0))
            k.pipe(green, [P(f0, p, a + 0.08, 4), P(f0, p, a + 0.08, 14.4)], 0.2, 5)
    # The Monster along Lansdowne Street, with its scoreboard and lights.
    a, b = (-9, -110), (66, -110)
    a, b = (71, -23), (42, 47)
    F, h = wall(a, b, (-8, 0))
    k.box(green, (2 * h, 11.3, 1.2), (0, 0, -1), F)
    # (Its back, over Lansdowne Street: brick below, the frame that holds it, a walkway, and banners between the posts.)
    k.box(brick, (2 * h, 4.2, 0.5), (0, 0, -0.2), F)
    k.box(trim, (2 * h, 0.3, 0.7), (0, 4.2, -0.2), F)
    n = round(2 * h / 5.2)
    for i in range(n + 1):
        s = -h + 2 * h * i / n
        k.box(green, (0.45, 13.6, 0.45), (s, 0, 0.35), F)
        k.pipe(green, [F(s, 10.4, 0.4), F(s, 12.6, 2.2)], 0.14, 4)
        if i < n:
            c = s + h / n
            k.box((red, navy)[i % 2], (1.5, 5.2, 0.08), (c, 5.2, 0.5), F)
            k.box(white, (0.9, 0.5, 0.05), (c, 9.2, 0.56), F)
            k.box(dark, (3.2, 2.6, 0.06), (c, 0.5, 0.08), F)
            k.pipe(green, [F(s, 10.6, 0.3), F(s + 2 * h / n, 12.8, 0.3)], 0.1, 4)
    for y in (4.9, 10.6, 12.8):
        k.box(green, (2 * h, 0.3, 0.3), (0, y, 0.35), F)
    k.box(green, (2 * h, 0.2, 2.2), (0, 12.6, 1.2), F)
    for y in (13.3, 13.9):
        k.pipe(green, [F(-h, y, 2.2), F(h, y, 2.2)], 0.06, 4)
    k.box(dark, (30, 4, 0.1), (-8, 0.8, -1.66), F)
    for i in range(12):
        for j in range(2):
            k.box(white, (1.2, 1.1, 0.08), (-20 + i * 2.2, 1.4 + j * 1.7, -1.72), F)
    for i in range(3):
        k.box(red, (2 * h * 0.9, 0.5, 1), (0, 11.3 + i * 0.9, 0.2 + i), F)
    # The middle of the brick front: a gable with its year, the gate's sign, and flags.
    F = facing(-88, 40, -1, 0)
    k.box(brick, (17, 2.6, 0.6), (0, 14.4, -0.1), F)
    k.box(trim, (17.8, 0.4, 1), (0, 17, -0.1), F)
    k.box(trim, (9, 1.7, 0.12), (0, 14.9, 0.24), F)
    words(k, green, F, "BALLPARK 1912", 0, 15.3, 0.9, 0.44, 0.06, 0.34)
    for e in (-1, 1):
        k.pipe(steel, [F(e * 7, 9.2, 0.1), F(e * 7, 12.4, 3.4)], 0.07, 4)
        k.poly(navy if e < 0 else red, F(e * 7, 12.3, 3.3), F(e * 7, 10.9, 1.9), F(e * 7 + 0.3, 8.7, 1.8), F(e * 7 + 0.3, 9.9, 3.1))
    for z in (62, 10):
        G = facing(-88, z, -1, 0)
        k.box(green, (0.35, 3.5, 2.9), (0, 5.0, 1.7), G)
        k.box(white, (0.42, 3.1, 2.5), (0, 5.2, 1.7), G)
        for e in (-1, 1):
            H = facing(-89.7, z + e * 0.24, 0, e)
            words(k, red, H, "GATE", 0, 7.2, 0.6, 0.36, 0.05, 0.02)
            words(k, red, H, "A", 0, 5.5, 1.3, 0.8, 0.1, 0.02)
    towers = [(-80, -60), (-70, 60), (-40, 100), (20, 104), (50, 40), (76, -40), (40, -106), (-40, -106)]
    for x, z in towers:
        k.pipe(steel, [(x, 0, z), (x, 33, z)], 0.5, 6)
        t = math.atan2(-z, -8 - x)
        G = Frame((x, 0, z), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)))
        k.box(dark, (9, 5, 0.6), (0, 30, 0.4), G)
        for i in range(6):
            for j in range(3):
                k.box(white, (1.0, 1.0, 0.3), (-3.6 + i * 1.44, 30.5 + j * 1.5, 0.8), G)
    board = facing(28, 78, -0.45, -0.89)
    k.box(dark, (26, 10, 1), (0, 14, 0), board)
    k.box(mat("fen_screen", 0x2C4E7A, 0.4, 0, 0x3A6AA8, 0.7), (23, 7.6, 0.2), (0, 15.2, 0.6), board)
    return k.node("fenway-park", 4.0, 0.55, 8)


def zakim_bridge():
    # Two inverted Ys of pale concrete, tipped like the monument across the water, and a fan of white cables from each. The deck is the map's own, on its climb out of the tunnel to Charlestown: 6 m in every hundred.
    k = Kit()
    con, cable = mat("zak_conc", 0xD3CFC4, 0.85), mat("zak_cable", 0xE9ECEE, 0.5, 0.2)
    blue = mat("zak_blue", 0x7FA3D8, 0.4, 0, 0x5A86D8, 0.35)
    road = lambda x: 13.7 + 0.062 * x  # noqa: E731
    w = 18.6
    for s in (-1, 1):
        k.pipe(con, [(x, road(x) - 1.9, s * w) for x in (-170, 0, 180)], 0.9, 4)
    for i in range(24):
        x = -165 + 15 * i
        k.box(con, (1.2, 1.1, 2 * w), (x, road(x) - 2.6, 0))
    for e in (-1, 1):
        x = e * 114
        y = road(x)
        for s in (-1, 1):
            k.pipe(con, [(x, -6, s * 17), (x, y, s * 22.6), (x, y + 44, s * 3.2)], [3.3, 3.0, 2.2], 6)
        k.pipe(con, [(x, y + 41, 0), (x, y + 74, 0)], [2.9, 2.4], 6)
        k.pipe(blue, [(x, y + 46, 2.6), (x, y + 72, 2.3)], 0.16, 4)
        k.box(con, (3.6, 2.6, 45), (x, y - 5.0, 0))
        k.grid(con, [[(x + a * 1.75, h, b * 1.75) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] if h < y + 82 else [(x, h, 0)] * 4 for h in (y + 72, y + 80, y + 83)], True, 20)
        for i in range(14):
            h = y + 44 + i * 2.0
            far, back = x - e * (14 + i * 7.2), x + e * (8 + i * 3.9)
            for s in (-1, 1):
                k.pipe(cable, [(x, h, s * 0.8), (far, road(far) - 1, s * w)], 0.16, 4, caps=False)
                k.pipe(cable, [(x, h, s * 0.4), (back, road(back) - 1, s * w)], 0.16, 4, caps=False)
    return k.node("zakim-bridge", 6.0, 0.7, 10, ground=False)


BUILD = {
    "massachusetts-state-house": massachusetts_state_house, "old-state-house": old_state_house, "faneuil-hall": faneuil_hall, "quincy-market": quincy_market, "trinity-church-boston": trinity_church,
    "old-north-church": old_north_church, "custom-house-tower": custom_house_tower, "200-clarendon": clarendon, "prudential-tower": prudential_tower, "boston-public-library": public_library_boston,
    "boston-city-hall": city_hall, "old-south-church": old_south_church, "bunker-hill-monument": bunker_hill_monument, "mit-great-dome": mit_great_dome, "fenway-park": fenway_park, "zakim-bridge": zakim_bridge,
}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for key in ids or BUILD:
        reset()
        lib._mats.clear()
        export(os.path.join(out, key + ".glb"), [BUILD[key]()])
