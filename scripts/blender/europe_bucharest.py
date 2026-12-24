"""Bucharest for City Drive, as europe.py: the Palace of the Parliament, the Romanian Athenaeum, the Arch of Triumph.
  python europe_bucharest.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched, hoop, off  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_turin import flatcol, order, teeth_row  # noqa: E402
from europe_vienna import round_pane  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402


def edges(points):
    """Every side of an outline as (its frame looking out, half its length)."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
    out = []
    for a, b in zip(points, points[1:] + points[:1]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        l = math.hypot(dx, dz)
        n = (dz / l, -dx / l) if area > 0 else (-dz / l, dx / l)
        out.append((facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, *n), l / 2))
    return out


def mirrored(half):
    """An outline from its right half ( points from the front's middle round to the back's )."""
    return half + [(x, -z) for x, z in reversed(half)]


# ------------------------------------------------------------------------ the Palace of the Parliament
def parliament():
    # heading 93.4: x to the Piata Constitutiei. Three great steps: 33 m all round, 58 m over the sides, 86 m in the middle.
    k = Kit()
    stone, pale, shade = mat("bp_stone", 0xD3C8B2, 0.93), mat("bp_pale", 0xDFD8C8, 0.91), mat("bp_shade", 0xB3A890, 0.94)
    glass, dark, roof = mat("bp_glass", 0x55616A, 0.25, 0.25), mat("bp_dark", 0x3B3732, 0.6), mat("bp_roof", 0xA9A496, 0.95)
    iron = mat("bp_iron", 0x3A3D3E, 0.6)

    def seen(F):
        """Not one of the sides toward the back."""
        return F(0, 0, 1)[0] - F(0, 0, 0)[0] > -0.5

    def square(F, s, y, w, h, t=0.35):
        k.poly(pale, F(s - w - t, y - t, 0.1), F(s + w + t, y - t, 0.1), F(s + w + t, y + h + t, 0.1), F(s - w - t, y + h + t, 0.1))
        k.poly(glass, F(s - w, y, 0.18), F(s + w, y, 0.18), F(s + w, y + h, 0.18), F(s - w, y + h, 0.18))
        if seen(F):
            k.poly(pale, F(s - 0.07, y, 0.24), F(s + 0.07, y, 0.24), F(s + 0.07, y + h, 0.24), F(s - 0.07, y + h, 0.24))

    def bow(m, F, s, y, w, h, d, n=6):
        """A round-headed shape, its springing at y + h - w."""
        k.poly(m, F(s - w, y, d), F(s + w, y, d), *[F(s + math.cos(math.pi * i / n) * w, y + h - w + math.sin(math.pi * i / n) * w, d) for i in range(n + 1)])

    def light(F, s, y, w, h, hood=False):
        """A round-headed window; some under a heavy hood on brackets."""
        bow(pale, F, s, y - 0.3, w + 0.4, h + 0.7, 0.1)
        bow(glass, F, s, y, w, h, 0.18)
        if seen(F):
            k.poly(pale, F(s - 0.07, y, 0.24), F(s + 0.07, y, 0.24), F(s + 0.07, y + h, 0.24), F(s - 0.07, y + h, 0.24))
        k.poly(pale, F(s - w, y + h - w - 0.1, 0.24), F(s + w, y + h - w - 0.1, 0.24), F(s + w, y + h - w + 0.1, 0.24), F(s - w, y + h - w + 0.1, 0.24))
        if hood:
            eyebrow(F, s, y + h - w, w + 0.6, 0.6, 0.85)

    def eyebrow(F, s, y, r, w, d, n=5):
        k.grid(pale, [[F(s + math.cos(math.pi * i / n) * q, y + math.sin(math.pi * i / n) * q, e) for i in range(n + 1)] for q, e in ((r + w, 0), (r + w, d), (r, d))], angle=25)

    def half_column(F, s, y0, y1, r):
        pts = [(-r, 0.0), (-r * 0.6, r * 0.9), (r * 0.6, r * 0.9), (r, 0.0)]
        k.grid(pale, [[F(s + a, y, d) for a, d in pts] for y in (y0, y1)], angle=50)
        k.box(pale, (r * 2.6, r * 1.8, r * 1.5), (s, y1 - r * 1.8, r * 0.6), F)

    def crown(F, half, y, out=1.6, h=2.2):
        """A cornice on brackets and the low parapet over it."""
        k.cornice(pale, F, -half - out * 0.6, half + out * 0.6, [(0, y - h), (0.35, y - h + 0.1), (0.35, y - h * 0.55), (out, y - h * 0.3), (out + 0.05, y), (0, y + 0.1)], False)
        for s in spread(-half, half, 5.4):
            k.box(pale, (0.6, 0.75, out * 0.75), (s, y - h * 0.95, out * 0.38), F)

    # ---- the lowest step: a banded base, tall windows, an arched window between half-columns, small ones in the frieze.
    H1 = 32.6
    low = mirrored([(89.0, 92.0), (106.4, 110.5), (117.0, 110.5), (117.0, 138.0), (88.0, 138.0), (88.0, 124.0), (71.0, 108.5), (-65.0, 108.5), (-82.0, 124.0), (-82.0, 136.0), (-110.0, 136.0), (-110.0, 110.0), (-98.0, 108.0), (-82.0, 90.0), (-82.0, 32.0), (-107.5, 32.0)])
    for F, half in edges(low):
        wall(k, stone, F, -half, half, -4.0, H1, 0, 6.6)
        k.box(shade, (2 * half + 0.8, 0.9, 1.2), (0, 3.9, 0.2), F)
        for y in (1.2, 2.7):
            ledge(k, shade, F, -half, half, y, 0.12, 0, 0.04)
        n = max(1, round(2 * half / 6.4))
        w = 2 * half / n
        for i in range(n):
            s = -half + w * (i + 0.5)
            square(F, s, 1.1, 0.7, 1.5, 0.15)
            q = min(1.75, w * 0.3)
            square(F, s, 6.4, q * 0.85, 5.6)
            square(F, s, 13.6, q * 0.85, 3.6)
            bow(shade, F, s, 18.6, q + 0.75, 6.2, 0.05)
            light(F, s, 19.0, q, 4.9)
            if seen(F):
                eyebrow(F, s, 23.9 - q, q + 0.75, 0.5, 0.45)
            for e in (-1, 1):
                square(F, s + e * w * 0.23, 27.0, 0.55, 1.6, 0.18)
        for i in range(n + 1):
            s = max(-half + 1.0, min(half - 1.0, -half + w * i))
            half_column(F, s, 4.8, 22.7, 0.75) if seen(F) else upright(k, pale, F, s, 4.8, 22.7, 1.4, 0, 0.4)
        k.cornice(pale, F, -half - 0.3, half + 0.3, [(0, 25.4), (0.4, 25.5), (0.5, 26.0), (0, 26.1)], False)
        crown(F, half, 31.0, 2.0)
        k.box(pale, (2 * half + 1.0, 1.5, 0.7), (0, 31.1, 0.5), F)
    k.poly(roof, *[(x, H1 - 1.0, z) for x, z in low])

    def step(points, y0, y1, rows, bay=5.3, plain=()):
        """A block of the upper steps: rows of windows, bands of brackets, a cornice."""
        for i, (F, half) in enumerate(edges(points)):
            if i in plain:
                continue
            wall(k, stone, F, -half, half, y0, y1 - 1.0, 0, 6.8)
            n = max(1, round(2 * half / bay))
            w = 2 * half / n
            for kind, y in rows:
                for j in range(n):
                    s = -half + w * (j + 0.5)
                    if kind == "square":
                        square(F, s, y, 1.05, 2.6)
                    elif kind == "small":
                        square(F, s, y, 0.95, 1.8, 0.25)
                    elif kind == "bow":
                        light(F, s, y, 1.3, 4.0, seen(F))
                    elif kind == "tall":
                        light(F, s, y, 1.2, 5.6)
                    elif kind == "great":
                        light(F, s, y, 1.45, 5.4)
                        if seen(F):
                            eyebrow(F, s, y + 3.95, 1.85, 0.5, 0.4)
                if kind == "band":
                    k.cornice(pale, F, -half - 0.6, half + 0.6, [(0, y), (0.3, y + 0.1), (0.4, y + 0.9), (1.2, y + 1.3), (1.2, y + 1.8), (0, y + 1.9)], False)
                    for s in [-half + w * j for j in range(n + 1)]:
                        k.box(pale, (0.7, 1.5, 1.0), (s, y - 0.5, 0.4), F)
                    ledge(k, pale, F, -half - 0.6, half + 0.6, y + 2.6, 0.3, 0.6, 1.1)
                elif kind == "piers":
                    for j in range(n + 1):
                        s = max(-half + 0.6, min(half - 0.6, -half + w * j))
                        upright(k, pale, F, s, y, y + 14.6, 1.0, 0, 0.25)
            crown(F, half, y1 - 1.2, 1.5)
            k.box(pale, (2 * half + 0.8, 1.3, 0.6), (0, y1 - 1.1, 0.35), F)
        k.poly(roof, *[(x, y1 - 1.0, z) for x, z in points])

    box = lambda x0, x1, z0, z1: [(x1, z0), (x1, z1), (x0, z1), (x0, z0)]  # noqa: E731
    for e in (-1, 1):
        # The pavilions at the corners, front and back, and the slanting wings between, one floor more.
        step(box(91.0, 114.5, *sorted((e * 113.0, e * 135.5))), H1 - 1.0, 43.0, [("great", 34.0)], 5.6)
        step(box(-107.5, -84.5, *sorted((e * 112.5, e * 133.5))), H1 - 1.0, 43.0, [("great", 34.0)], 5.6)
        step([(x, e * z) for x, z in ((86.5, 95.0), (103.5, 113.0), (93.0, 123.5), (73.5, 107.0))], H1 - 1.0, 42.2, [("great", 34.0)], 5.6, plain=(1, 3))
        # The second step along the sides.
        step(box(-58.0, 85.0, *sorted((e * 78.0, e * 102.0))), H1 - 1.0, 58.0, [("square", 34.4), ("square", 38.8), ("bow", 43.0), ("band", 48.4), ("great", 49.8)], 5.5)
        # The towers of the front, to the full height.
        step(box(42.0, 69.6, *sorted((e * 33.0, e * 54.0))), H1 - 1.0, 86.0, [("square", 34.4), ("bow", 40.0), ("band", 46.6), ("tall", 50.0), ("small", 58.4), ("band", 61.8), ("bow", 65.2), ("band", 71.4), ("great", 74.8)], 5.2)
        step(box(42.0, 64.0, *sorted((e * 54.0, e * 78.0))), H1 - 1.0, 53.5, [("square", 34.4), ("square", 38.8), ("bow", 43.6)], 5.0, plain=(1, 3))
    step(box(42.0, 63.6, -33.0, 33.0), H1 - 1.0, 83.6, [("square", 34.4), ("bow", 40.0), ("band", 46.6), ("piers", 49.4), ("tall", 50.0), ("small", 58.4), ("band", 63.0), ("small", 66.4), ("band", 70.0), ("great", 73.4)], 5.1, plain=(1, 3))
    # Glass roofs over the halls behind, and the masts.
    for x0, x1, h in ((-40, 0, 40.0), (8, 32, 38.0)):
        k.grid(roof, [[(x0, H1 - 1, -24), (x1, H1 - 1, -24), (x1, H1 - 1, 24), (x0, H1 - 1, 24)], [(x0, h - 2, -24), (x1, h - 2, -24), (x1, h - 2, 24), (x0, h - 2, 24)]], True, 20)
        k.poly(glass, (x0, h - 2, -24), (x1, h - 2, -24), (x1, h, 0), (x0, h, 0))
        k.poly(glass, (x0, h - 2, 24), (x1, h - 2, 24), (x1, h, 0), (x0, h, 0))
        for x in (x0, x1):
            k.poly(roof, (x, h - 2, -24), (x, h - 2, 24), (x, h, 0))
    k.pipe(iron, [(56, 83, 0), (56, 94, 0)], 0.16, 5)
    for z in (-26, -15, 14, 27):
        k.pipe(iron, [(54, 83, z), (54, 89, z)], 0.08, 4)

    # ---- the front's colonnade: tall round columns before arches, and the porch with its steps.
    F = facing(89.0, 0, 1, 0)
    for i in range(9):
        s = mix(-29, 29, i / 8)
        for e in ((-0.0,) if 0 < i < 8 else (-1.1, 1.1)):
            order(k, pale, F, s + e, 4.2, 4.8, 25.4, 0.98, 10)
        k.box(stone, (3.2, 6.0, 3.4), (s, -1.2, 4.2), F)
    k.box(stone, (64, 0.4, 5.6), (0, 4.5, 2.8), F)
    k.box(pale, (64.4, 1.4, 5.9), (0, 25.4, 2.9), F)
    G = off(F, 0, 0, 5.8)
    k.cornice(pale, G, -32.4, 32.4, [(0, 26.7), (0.1, 28.8), (0.5, 29.4), (1.6, 30.0), (1.7, 30.9), (0, 31.1)], True)
    k.box(pale, (64.4, 4.3, 5.9), (0, 26.8, 2.9), F)
    for s in spread(-32, 32, 1.5):
        k.box(pale, (0.6, 0.6, 1.0), (s, 29.3, 0.6), G)
    rail(k, pale, G, -32, 32, 31.0, 1.6, 0.4, 1.9)
    for i in range(8):
        s = mix(-29, 29, (i + 0.5) / 8)
        hoop(k, pale, off(F, 0, 0, 2.6), s, 20.4, 2.9, 0.6, 0, 1.2)
    k.box(stone, (24, 7.0, 7.5), (0, -1.0, 9.0), F)
    k.box(pale, (25, 0.8, 8.4), (0, 6.0, 9.2), F)
    P = off(F, 0, 0, 12.75)
    for s in (-9, -5.4, -1.8, 1.8, 5.4, 9):
        square(P, s, 0.2, 1.1, 4.8, 0.3)
    rail(k, pale, P, -12, 12, 6.7, 1.2, 0.2, 0.8)
    for j in range(6):
        k.box(shade, (26 + j * 1.2, 0.4, 1.2), (0, -0.4 - 0.4 * j, 13.2 + 0.9 * j), F)
    return k.node("parliament-bucharest", 8.0, 0.55, 10, broad=True)


# ------------------------------------------------------------------------ the Romanian Athenaeum
def athenaeum():
    # heading 235.5: x to the garden; the round hall's middle is the origin, the porch out to x 25.
    k = Kit()
    stone, trim, shade = mat("at_stone", 0xDCCFB2, 0.92), mat("at_trim", 0xE7DDC6, 0.9), mat("at_shade", 0xBFB294, 0.94)
    lead, lead2, orn = mat("at_lead", 0x737C82, 0.6, 0.15), mat("at_lead2", 0x7F888D, 0.6, 0.15), mat("at_orn", 0x66717A, 0.6, 0.2)
    glass, door, gold = mat("at_glass", 0x4C5A62, 0.25, 0.25), mat("at_door", 0x8A4B25, 0.7), mat("at_gold", 0xC79A3C, 0.5, 0.3)
    step = mat("at_step", 0xB7B0A2, 0.95)
    n = 60

    def ring(m, prof, seg=n):
        k.turned(m, prof, seg, (0, 0, 0), angle=25)

    # ---- the wings: a banded foot, tall panels, a row of lattice windows under the cornice.
    x0, x1, W, H = -36.0, 16.2, 24.8, 11.8
    for name, F, half in onto(x0, x1, -W, W):
        wall(k, stone, F, -half, half, -1.0, H, 0, 3.6)
        k.box(shade, (2 * half + 0.5, 1.5, 0.5), (0, -0.2, 0.05), F)
        for y in [1.6 + 0.62 * j for j in range(9)]:
            ledge(k, shade, F, -half, half, y, 0.07, 0, 0.03)
        k.cornice(trim, F, -half, half, [(0, 7.0), (0.3, 7.1), (0.35, 7.5), (0, 7.6)], False)
        cols = spread(-half, half, 4.6)
        w = 2 * half / len(cols)
        for i, s in enumerate(cols):
            if name == "E" and abs(s) < 14:
                continue
            # The lattice: eight spokes in a square.
            k.poly(trim, F(s - 1.5, 7.8, 0.08), F(s + 1.5, 7.8, 0.08), F(s + 1.5, 10.2, 0.08), F(s - 1.5, 10.2, 0.08))
            k.poly(glass, F(s - 1.2, 8.0, 0.14), F(s + 1.2, 8.0, 0.14), F(s + 1.2, 10.0, 0.14), F(s - 1.2, 10.0, 0.14))
            for a, b in (((-1.2, 8.0), (1.2, 10.0)), ((-1.2, 10.0), (1.2, 8.0)), ((0, 8.0), (0, 10.0)), ((-1.2, 9.0), (1.2, 9.0))):
                k.pipe(trim, [F(s + a[0], a[1], 0.18), F(s + b[0], b[1], 0.18)], 0.09, 4, caps=False)
            pane(k, trim, glass, F, s, 2.4, 0.85, 3.2, 0.28)
            k.box(trim, (2.6, 0.3, 0.5), (s, 6.0, 0.2), F)
            k.poly(trim, F(s - 1.3, 6.3, 0.25), F(s + 1.3, 6.3, 0.25), F(s, 6.9, 0.25))
        for i in range(len(cols) + 1):
            s = max(-half + 0.5, min(half - 0.5, -half + w * i))
            if not (name == "E" and abs(s) < 13):
                upright(k, trim, F, s, 7.6, 10.5, 0.7, 0, 0.2)
        k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 10.4), (0.2, 10.5), (0.2, 11.1), (0.4, 11.3), (0.95, 11.7), (1.0, 12.1), (0, 12.2)], False)
        teeth_row(k, trim, F, half, 11.0, 0.35, 0.75, 0.3, 0.3, 0.35)
    for e in (-1, 1):
        z0, z1 = sorted((e * 13.0, e * W))
        for a, b in ((x0, -14.0), (-12.0, x1)):
            k.grid(lead, [[(a, 12.15, z0), (b, 12.15, z0), (b, 12.15, z1), (a, 12.15, z1)], [(a + 5, 14.2, (z0 + z1) / 2 - 0.4), (b - 5, 14.2, (z0 + z1) / 2 - 0.4), (b - 5, 14.2, (z0 + z1) / 2 + 0.4), (a + 5, 14.2, (z0 + z1) / 2 + 0.4)]], True, 20)
    k.poly(lead, (x0, 12.1, -W), (x1, 12.1, -W), (x1, 12.1, W), (x0, 12.1, W))
    k.turned(stone, [(12.0, 11.0), (12.0, 19.0)], 30, (-21, 0, 0), angle=25)
    k.turned(lead, [(12.6, 18.8), (12.6, 19.3), (0.1, 21.6)], 30, (-21, 0, 0), angle=25)

    # ---- the round hall: a ring of small windows, a cornice, the drum with its round lyre windows, the low ribbed dome.
    ring(stone, [(15.6, 11.8), (15.6, 14.5), (15.6, 17.8)])
    ring(trim, [(15.6, 17.4), (15.9, 17.6), (16.5, 18.2), (16.6, 18.7), (14.7, 19.2)])
    for i in range(40):
        F = around(TAU * (i + 0.5) / 40, 15.6 * math.cos(math.pi / n), 0)
        k.poly(glass, F(-0.7, 14.9, 0.08), F(0.7, 14.9, 0.08), F(0.7, 16.8, 0.08), F(-0.7, 16.8, 0.08))
        G = around(TAU * i / 40, 15.6 * math.cos(math.pi / n), 0)
        k.box(trim, (0.5, 2.7, 0.35), (0, 14.6, 0.1), G)
    R = 14.6
    ring(stone, [(R, 19.0), (R, 22.5), (R, 26.2)])
    ring(trim, [(R + 0.35, 19.1), (R + 0.35, 19.9), (R, 20.0)])
    ring(trim, [(R, 25.2), (R + 0.25, 25.3), (R + 0.25, 26.6), (R + 0.6, 26.9), (R + 1.4, 27.5), (R + 1.5, 28.0), (R + 0.3, 28.3)])
    for i in range(20):
        F = around(TAU * i / 20, R * math.cos(math.pi / n), 0)
        k.grid(trim, [disc(F, q, d, 0, 22.7, 18) for q, d in ((1.85, 0.0), (1.8, 0.35), (1.45, 0.35), (1.4, 0.1))], True, 30)
        k.poly(glass, *disc(F, 1.45, 0.08, 0, 22.7, 18))
        # A lyre in each.
        for e in (-1, 1):
            k.pipe(trim, [F(e * 0.15, 21.7, 0.16), F(e * 0.7, 22.2, 0.16), F(e * 0.55, 23.0, 0.16), F(e * 0.8, 23.7, 0.16)], 0.09, 4, caps=False)
        for s in (-0.22, 0.0, 0.22):
            k.poly(trim, F(s - 0.035, 21.8, 0.15), F(s + 0.035, 21.8, 0.15), F(s + 0.035, 23.5, 0.15), F(s - 0.035, 23.5, 0.15))
        G = around(TAU * (i + 0.5) / 20, R * math.cos(math.pi / n), 0)
        k.box(trim, (1.0, 5.3, 0.55), (0, 19.9, 0.15), G)
        k.box(trim, (1.3, 0.6, 0.8), (0, 24.7, 0.2), G)
        k.box(trim, (0.9, 1.0, 1.2), (0, 26.6, 0.7), G)
        # Lead scrolls standing round the eaves over each rib.
        k.box(orn, (1.1, 1.5, 1.0), (0, 28.1, 0.5), G)
        k.box(orn, (1.5, 0.3, 1.3), (0, 29.6, 0.5), G)
    dome = [(15.0, 28.2), (14.2, 29.3), (12.6, 30.7), (10.6, 32.0), (8.4, 33.1), (6.9, 33.7)]
    for i in range(20):
        k.turned(lead if i % 2 else lead2, dome, 3, (0, 0, 0), a0=TAU * i / 20, a1=TAU * (i + 1) / 20, angle=50)
        a = TAU * (i + 0.5) / 20
        k.pipe(orn, [(math.cos(a) * (r + 0.05), y + 0.05, math.sin(a) * (r + 0.05)) for r, y in dome], 0.24, 5, caps=False)
    ring(orn, [(6.9, 33.5), (7.4, 33.8), (7.2, 34.5), (6.6, 34.7), (6.6, 35.5), (7.0, 35.7), (7.0, 36.0), (6.0, 36.1)], 30)
    for i in range(20):
        F = around(TAU * i / 20, 6.7, 0)
        k.box(orn, (0.55, 1.5, 0.6), (0, 34.6, 0.1), F)
        k.box(orn, (0.8, 0.7, 0.5), (0, 36.0, 0.1), F)
    ring(lead2, [(6.2, 36.0), (4.4, 36.9), (2.4, 37.6), (1.7, 37.9)], 30)
    ring(orn, [(1.7, 37.7), (2.1, 38.0), (1.5, 38.6), (1.1, 39.4), (1.5, 39.9), (1.0, 40.5), (0.6, 41.2)], 12)
    for i in range(6):
        F = around(TAU * i / 6, 1.5, 0)
        k.pipe(orn, [F(0, 38.0, 0.5), F(0, 38.8, 0.9), F(0, 39.6, 0.4)], 0.16, 4)
    ring(gold, [(0.5, 41.0), (0.6, 41.4), (0.2, 42.0), (0.1, 44.2)], 8)

    # ---- the porch: six tall Ionic columns, a pediment, tall doors and round gold portraits' frames on the wall behind.
    X, P, B = 25.2, 13.4, 13.6
    cube(k, stone, 10, 16.4, -P, P, 0, B + 1.0, 3.6)
    F = facing(16.4, 0, 1, 0)
    for i in range(5):
        s = mix(-P + 2.9, P - 2.9, i / 4)
        k.box(trim, (3.4, 0.5, 0.5), (s, 6.6, 0.2), F)
        pane(k, trim, door if 0 < i < 4 else glass, F, s, 1.3, 1.25, 4.9, 0.3, 0.0, False)
        k.grid(trim, [disc(F, q, d, s, 9.2, 18) for q, d in ((1.2, 0.02), (1.15, 0.22), (0.95, 0.22), (0.92, 0.08))], True, 30)
        k.poly(gold, *disc(F, 0.94, 0.06, s, 9.2, 18))
        k.poly(shade, *disc(F, 0.6, 0.1, s, 9.1, 12))
    G = facing(X - 1.2, 0, 1, 0)

    def ionic(s, d, r=0.78):
        y0, y1 = 1.2, 11.4
        c = G(s, 0, d)
        k.turned(trim, [(r * 1.35, y0 + 0.15), (r * 1.4, y0 + 0.4), (r, y0 + 0.65), (r, 4.4), (r * 0.85, y1 - 0.8), (r * 1.05, y1 - 0.6)], 16, (c[0], 0, c[2]), angle=50)
        k.box(trim, (r * 2.8, 0.25, r * 2.8), (s, y0, d), G)
        k.box(trim, (r * 2.5, 0.42, r * 1.9), (s, y1 - 0.62, d), G)
        k.box(trim, (r * 2.7, 0.22, r * 2.3), (s, y1 - 0.2, d), G)
        for e in (-1, 1):
            for t in (-1, 1):
                k.poly(trim, *disc(G, r * 0.52, d + t * r * 1.05, s + e * r * 1.15, y1 - 0.72, 10))
            a, b = G(s + e * r * 1.15, y1 - 0.72, d - r * 1.04), G(s + e * r * 1.15, y1 - 0.72, d + r * 1.04)
            k.pipe(trim, [a, b], r * 0.51, 10)
            k.poly(shade, *disc(G, r * 0.16, d + r * 1.07, s + e * r * 1.15, y1 - 0.72, 6))

    for i in range(6):
        ionic(mix(-P + 1.1, P - 1.1, i / 5), 0)
    for s in (-P + 1.1, P - 1.1):
        ionic(s, -4.6)
    for name, F, half in onto(12.0, X, -P, P):
        if name == "W":
            continue
        k.cornice(trim, F, -half, half, [(-2.0, 11.4), (0, 11.4), (0, 12.0), (0.12, 12.1), (0.12, 13.0), (0.4, 13.2), (1.1, 13.7), (1.15, 14.1), (0, 14.2)], True)
        teeth_row(k, trim, F, half, 13.0, 0.4, 0.62, 0.3, 0.3, 0.45)
    k.poly(shade, (12, 11.5, -P + 0.1), (X - 0.1, 11.5, -P + 0.1), (X - 0.1, 11.5, P - 0.1), (12, 11.5, P - 0.1))
    F = facing(X, 0, 1, 0)
    k.poly(stone, F(-P, 14.1, -0.5), F(P, 14.1, -0.5), F(0, 17.7, -0.5))
    k.grid(trim, [[F(-P - 1.2, 14.1, d), F(0, 18.5, d), F(P + 1.2, 14.1, d)] for d in (-12.5, 1.15)], angle=20)
    k.grid(trim, [[F(-P - 1.2, 14.1, 1.15), F(0, 18.5, 1.15), F(P + 1.2, 14.1, 1.15)], [F(-P + 0.9, 14.15, 0.8), F(0, 17.6, 0.8), F(P - 0.9, 14.15, 0.8)], [F(-P + 0.9, 14.15, -0.5), F(0, 17.6, -0.5), F(P - 0.9, 14.15, -0.5)]], angle=20)
    for s, y in ((0, 18.4), (-P - 0.4, 14.2), (P + 0.4, 14.2)):
        # A fan of leaves at the top and at both ends.
        for a in (-0.7, -0.35, 0, 0.35, 0.7):
            k.pipe(orn, [F(s, y, 0.6), F(s + math.sin(a) * 1.1, y + math.cos(a) * 1.4, 0.6)], 0.13, 4)
    for j in range(7):
        k.box(step, (2 * P + 1.4 + j * 0.7, 0.2, 0.6), (0, 1.0 - 0.2 * j, 0.3 + 0.42 * j), F)
    k.box(step, (2 * P + 1.0, 1.2, 9.4), (0, 0.0, -4.4), F)
    # The poet on his pedestal in the garden before it.
    k.box(shade, (2.0, 1.9, 2.0), (39.0, 0, 0))
    k.box(shade, (1.5, 0.5, 1.5), (39.0, 1.9, 0))
    statue(k, orn, (39.0, 2.4, 0), 2.7, 0)
    return k.node("athenaeum", 5.0, 0.48, 14, broad=True)


# ------------------------------------------------------------------------ the Arch of Triumph
def arcul():
    # heading 340: the avenue runs through it along x; 25 m across, 27 m to the top.
    k = Kit()
    stone, pale, shade = mat("ar_stone", 0xC6B898, 0.93), mat("ar_pale", 0xD6CCB4, 0.91), mat("ar_shade", 0xA6987B, 0.94)
    dark, iron = mat("ar_dark", 0x2E2A25, 0.8), mat("ar_iron", 0x45484A, 0.6)
    white = mat("ar_white", 0xDCD6C8, 0.88)
    X, Z, O = 5.2, 12.5, 5.0
    # ---- the feet, wider and stepped; the piers in courses of stone.
    for e in (-1, 1):
        z0, z1 = sorted((e * O, e * Z))
        zi, zo = e * (O - 0.0), e * (Z + 1.0)
        a, b = sorted((zi, zo))
        cube(k, stone, -X - 1.0, X + 1.0, a, b, -0.6, 3.4, 2.4)
        for name, F, half in onto(-X - 1.0, X + 1.0, a, b):
            k.cornice(pale, F, -half, half, [(0, 1.5), (0.3, 1.6), (0.3, 2.0), (0, 2.1)], False)
        cube(k, stone, -X - 0.5, X + 0.5, a, e * (Z + 0.5) if e > 0 else b, 3.4, 4.6, 2.4) if e > 0 else cube(k, stone, -X - 0.5, X + 0.5, e * (Z + 0.5), b, 3.4, 4.6, 2.4)
        cube(k, stone, -X, X, z0, z1, 4.6, 19.6, 2.4, False)
        F = facing(0, e * Z, 0, e)
        for y in [5.4 + 0.8 * j for j in range(17)]:
            for G, h in ((F, X), (facing(X, (z0 + z1) / 2, 1, 0), (Z - O) / 2), (facing(-X, (z0 + z1) / 2, -1, 0), (Z - O) / 2)):
                ledge(k, shade, G, -h, h, y, 0.05, 0, 0.02)
        # The narrow side: a door, a tall stone tablet, a little window of three lights.
        k.box(pale, (3.2, 5.4, 0.5), (0, 0, 1.0), F)
        k.poly(dark, F(-0.95, 0, 1.28), F(0.95, 0, 1.28), F(0.95, 3.8, 1.28), F(-0.95, 3.8, 1.28))
        k.box(pale, (4.6, 0.5, 0.8), (0, 5.2, 0.9), F)
        k.box(white, (3.3, 7.6, 0.3), (0, 6.6, 0.0), F)
        for j in range(11):
            k.poly(shade, F(-1.3, 7.2 + j * 0.62, 0.17), F(1.3 - (j * 7 % 5) * 0.12, 7.2 + j * 0.62, 0.17), F(1.3 - (j * 7 % 5) * 0.12, 7.4 + j * 0.62, 0.17), F(-1.3, 7.4 + j * 0.62, 0.17))
        for s in (-1, 0, 1):
            k.poly(dark, F(s - 0.35, 15.6, 0.06), F(s + 0.35, 15.6, 0.06), F(s + 0.35, 17.4, 0.06), F(s - 0.35, 17.4, 0.06))
            k.box(pale, (0.25, 2.2, 0.3), (s + 0.5, 15.4, 0.05), F)
        k.box(pale, (3.6, 0.3, 0.4), (0, 17.6, 0.05), F)
        # On the broad fronts: a round portrait under a cross, a small carved panel below.
        for t in (-1, 1):
            G = facing(t * X, e * (O + Z) / 2 + e * 0.5, t, 0)
            k.box(pale, (2.7, 2.9, 0.24), (0, 14.4, 0.0), G)
            k.grid(white, [disc(G, q, d, 0, 15.8, 20) for q, d in ((1.2, 0.1), (1.15, 0.34), (0.98, 0.34), (0.94, 0.2))], True, 30)
            k.poly(white, *disc(G, 0.95, 0.2, 0, 15.8, 20))
            k.ball(white, 0.42, G(0.05, 15.9, 0.24), (1, 1.25, 1), 8, 6)
            k.ball(white, 0.5, G(0.0, 15.25, 0.2), (1, 0.6, 1.2), 8, 6)
            k.box(white, (0.24, 1.2, 0.3), (0, 17.4, 0.1), G)
            k.box(white, (0.9, 0.24, 0.3), (0, 17.9, 0.1), G)
            k.box(pale, (2.2, 0.9, 0.2), (0, 6.6, 0.0), G)
            for j in (-0.6, 0, 0.6):
                k.ball(shade, 0.3, G(j, 7.05, 0.1), segs=6, rings=5)
    # ---- the arch: a deep frame stepping in, voussoirs, a coffered vault.
    for t in (-1, 1):
        F = facing(t * X, 0, t, 0)
        k.arch(stone, off(F, 0, 0, -0.9), -O - 0.02, O + 0.02, 0, 19.6, 0, 3.95, 12.6, 0, 1.2, 16, inside=pale)
        k.arch(pale, off(F, 0, 0, -0.45), -4.9, 4.9, 0, 18.6, 0, 4.35, 12.6, 0, 0.45, 16, inside=pale)
        hoop(k, pale, off(F, 0, 0, -0.42), 0, 12.6, 4.45, 0.5, 0, 0.3)
        for e in (-1, 1):
            # Winged victories leaning in the corners over the arch.
            c = F(e * 3.7, 16.3, -0.3)
            k.ball(white, 0.7, c, (0.5, 1.1, 1.0), 8, 6)
            k.pipe(white, [F(e * 3.7, 16.6, -0.25), F(e * 2.6, 17.9, -0.25), F(e * 1.5, 18.1, -0.25)], 0.2, 5)
            k.pipe(white, [F(e * 4.0, 16.0, -0.25), F(e * 4.4, 14.6, -0.25)], 0.3, 5)
            k.box(pale, (0.5, 19.0, 0.5), (e * 4.95, 0.4, -0.2), F)
        k.box(pale, (10.4, 0.6, 0.6), (0, 18.9, -0.15), F)
        k.box(stone, (10.0, 1.0, 1.0), (0, 18.6, -0.6), F)
        for s in (-1, 1):
            k.poly(dark, facing(0, s * 3.95, 0, -s)(-0.9, 0, 0.06), facing(0, s * 3.95, 0, -s)(0.9, 0, 0.06), facing(0, s * 3.95, 0, -s)(0.9, 3.6, 0.06), facing(0, s * 3.95, 0, -s)(-0.9, 3.6, 0.06))
    r, d = 3.95, X - 2.05
    k.grid(pale, [[(x, 12.6 + math.sin(math.pi * i / 16) * r, math.cos(math.pi * i / 16) * r) for i in range(17)] for x in (-d, d)], angle=40)
    for e in (-1, 1):
        F = facing(0, e * r, 0, -e)
        wall(k, pale, F, -d, d, 0, 12.6, 0, 2.4)
        for y in (4.4, 6.6, 8.8, 11.0):
            k.box(stone, (3.4, 1.5, 0.3), (0, y, 0.0), F)
            k.ball(white, 0.55, F(0, y + 0.75, 0.15), (1.4, 1, 0.5), 8, 6)
    for i in range(1, 8):
        a = math.pi * i / 8
        y, z = 12.6 + math.sin(a) * (r - 0.1), math.cos(a) * (r - 0.1)
        k.box(stone, (3.6, 0.35, 0.5), (0, y - 0.2, z))
    # ---- the carved band, the great cornice on blocks, the attic with its scrolls and a flag.
    cube(k, stone, -X, X, -Z, Z, 19.6, 22.8, 2.4)
    for name, F, half in onto(-X, X, -Z, Z):
        k.box(pale, (2 * half + 0.5, 0.35, 0.5), (0, 19.4, 0.0), F)
        w = half * 0.56 if name in "EW" else half * 0.62
        k.box(white, (2 * w, 2.0, 0.24), (0, 20.2, 0.02), F)
        for j in range(4):
            # (The words cut in it, only as lines.)
            k.poly(shade, F(-w + 0.4, 20.45 + j * 0.42, 0.16), F(w - 0.4, 20.45 + j * 0.42, 0.16), F(w - 0.4, 20.6 + j * 0.42, 0.16), F(-w + 0.4, 20.6 + j * 0.42, 0.16))
        if name in "EW":
            for e in (-1, 1):
                k.box(pale, (3.4, 2.0, 0.22), (e * 9.9, 20.2, 0.02), F)
                k.ball(white, 0.6, F(e * 9.9, 21.1, 0.16), (0.4, 0.8, 1.9), 8, 6)
                k.pipe(white, [F(e * 8.8, 20.6, 0.18), F(e * 9.9, 21.3, 0.2), F(e * 11.0, 21.7, 0.18)], 0.18, 5)
        k.cornice(pale, F, -half - 1.0, half + 1.0, [(0, 22.6), (0.3, 22.7), (0.3, 23.3), (1.5, 23.7), (1.7, 24.2), (1.7, 24.5), (0, 24.7)], False)
        for s in spread(-half, half, 1.3):
            k.box(pale, (0.5, 0.55, 0.9), (s, 23.0, 0.6), F)
        wall(k, stone, off(F, 0, 0, -0.5), -half + 0.5, half - 0.5, 24.6, 26.6, 0, 2.4)
        k.box(pale, (2 * half - 0.8, 0.35, 0.7), (0, 26.5, -0.6), F)
        for s in ([-8.6, -4.3, 0, 4.3, 8.6] if name in "EW" else [0]):
            k.box(pale, (0.95, 2.4, 0.8), (s, 24.6, -0.2), F)
            k.pipe(pale, [F(s - 0.5, 26.9, 0.0), F(s + 0.5, 26.9, 0.0)], 0.42, 8)
    k.poly(shade, (-X + 0.5, 26.6, -Z + 0.5), (X - 0.5, 26.6, -Z + 0.5), (X - 0.5, 26.6, Z - 0.5), (-X + 0.5, 26.6, Z - 0.5))
    k.pipe(iron, [(0, 26.5, 0), (0, 32.0, 0)], 0.07, 5)
    for j, c in enumerate((0x2B4B9B, 0xE8C437, 0xB8322F)):
        m = mat(f"ar_flag{j}", c, 0.9)
        k.grid(m, [[(math.sin((j + i / 3) * 1.6) * 0.18, y, 0.08 + (j + i / 3) * 0.9) for i in range(4)] for y in (30.0, 31.8)], angle=60)
        k.grid(m, [[(math.sin((j + i / 3) * 1.6) * 0.18 - 0.02, y, 0.08 + (j + i / 3) * 0.9) for i in range(3, -1, -1)] for y in (30.0, 31.8)], angle=60)
    # Low stone posts and chains round it.
    for i in range(28):
        a = TAU * i / 28
        x, z = math.cos(a) * 11.5, math.sin(a) * 17.0
        if abs(z) < 5.6:
            continue
        k.box(white, (0.5, 0.95, 0.5), (x, -0.1, z))
    return k.node("arcul-de-triumf", 3.0, 0.5, 16, broad=True)


BUILD = {"parliament-bucharest": parliament, "athenaeum": athenaeum, "arcul-de-triumf": arcul}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
