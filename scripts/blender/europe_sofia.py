"""Sofia for City Drive, as europe.py: Alexander Nevsky Cathedral, the Ivan Vazov National Theatre.
  python europe_sofia.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bronzes import horse, person  # noqa: E402
from europe_berlin import corinth  # noqa: E402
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


# ------------------------------------------------------------------------ Alexander Nevsky Cathedral
def nevsky():
    # heading 281.5: x to the west front under the bell tower; the great dome's middle is the origin.
    k = Kit()
    stone, trim, shade = mat("ns_stone", 0xD8D2C2, 0.92), mat("ns_trim", 0xE6E1D4, 0.9), mat("ns_shade", 0xB9B2A0, 0.94)
    green, green2, gold, gold2 = mat("ns_green", 0x7FA394, 0.8, 0.05), mat("ns_green2", 0x8BAFA0, 0.8, 0.05), mat("ns_gold", 0xC9A347, 0.35, 0.6), mat("ns_gold2", 0xD6B45C, 0.35, 0.6)
    glass, door, base = mat("ns_glass", 0x474E54, 0.3, 0.25), mat("ns_door", 0x5A3B27, 0.8), mat("ns_base", 0xA9A294, 0.95)

    def light(F, s, y, w, h, d=0.0, col=True, hood=True):
        """A round-headed window in a frame, a slim column at each side."""
        arched(k, shade, F, s, y - 0.1, y + h + 0.12, w + 0.12, d + 0.05, 6)
        arched(k, glass, F, s, y, y + h, w, d + 0.1, 6)
        if hood:
            hoop(k, trim, F, s, y + h - w, w + 0.04, 0.28, d, d + 0.28, 6)
        if col:
            for e in (-1, 1):
                k.box(trim, (0.24, h - w, 0.28), (s + e * (w + 0.18), y, d + 0.12), F)

    def dome(x, z, r, y, rise, ms, n, a0=0.0, a1=TAU, ribs=True):
        """A low round roof in strips of metal."""
        line = [(r * math.cos(t), y + rise * math.sin(t)) for t in [math.pi / 2 * i / 5 for i in range(6)]]
        line[-1] = (0.02, y + rise)
        for i in range(n):
            k.turned(ms[i % 2], line, 2, (x, 0, z), a0=mix(a0, a1, i / n), a1=mix(a0, a1, (i + 1) / n), angle=60)
        if ribs:
            for i in range(0, n + (a1 - a0 < 6), 2):
                a = mix(a0, a1, i / n)
                k.pipe(ms[0], [(x + math.cos(a) * (q + 0.03), h + 0.03, z + math.sin(a) * (q + 0.03)) for q, h in line[:-1]], 0.09, 3, caps=False)

    def drum(x, z, r, y0, y1, n, w, ms, rise, a0=0.0, a1=TAU, strips=None):
        """A round wall with windows all the way round under scalloped eaves, its dome over them."""
        whole = a1 - a0 > 6
        m = n * 2
        k.turned(stone, [(r, y0), (r, mix(y0, y1, 0.5)), (r, y1)], m, (x, 0, z), a0=a0, a1=a1, angle=20)
        k.turned(trim, [(r, y0 - 0.1), (r + 0.55, y0 + 0.1), (r + 0.5, y0 + 0.6), (r, y0 + 0.8)], m, (x, 0, z), a0=a0, a1=a1, angle=20)
        k.turned(shade, [(r + 0.02, y0 + 0.9), (r + 0.2, y0 + 1.0), (r + 0.02, y0 + 1.15)], m, (x, 0, z), a0=a0, a1=a1, angle=20)
        q = r * math.cos((a1 - a0) / n / 2 * 0.5)
        top = y1 - w * 1.35
        for i in range(n):
            F = around(mix(a0, a1, (i + 0.5) / n), q, 0, x, z)
            k.poly(shade, F(-w * 0.8, y0 + 1.5, 0.03), F(w * 0.8, y0 + 1.5, 0.03), F(w * 0.8, top, 0.03), F(-w * 0.8, top, 0.03))
            light(F, 0, y0 + 1.9, w * 0.4, top - y0 - 2.0 + w * 0.4, 0.03, False, False)
            # The scallop over it, standing out from the wall and up over the eaves.
            hoop(k, trim, F, 0, top, w * 0.85, w * 0.36, 0.0, 0.5, 7)
            k.grid(trim, [[F(math.cos(math.pi * j / 7) * q, top + math.sin(math.pi * j / 7) * q, 0.8) for j in range(8)] for q in (w * 1.4, w * 1.2)], angle=40)
            k.grid(ms[0], [[F(math.cos(math.pi * j / 7) * w * 1.4, top + math.sin(math.pi * j / 7) * w * 1.4, d) for j in range(8)] for d in (0.8, -1.2)], angle=40)
        for i in range(n + (not whole)):
            G = around(mix(a0, a1, i / n), r, 0, x, z)
            for e in (-1, 1):
                k.pipe(trim, [G(e * w * 0.17, y0 + 1.2, 0.2), G(e * w * 0.17, top, 0.2)], w * 0.12, 5, caps=False)
            k.box(trim, (w * 0.75, w * 0.35, 0.8), (0, top - w * 0.12, 0.2), G)
            k.box(trim, (w * 0.7, 0.35, 0.6), (0, y0 + 0.9, 0.15), G)
        dome(x, z, r + 0.25, y1 - w * 0.55, rise, ms, strips or n * 2, a0, a1)

    def gabled(F, half, y0, y1, w, back, windows=3, m=green):
        """A wall that ends in a round arch, with a group of windows and a copper roof running back."""
        r = half
        k.poly(stone, F(-half, y0, 0), F(half, y0, 0), *[F(math.cos(math.pi * i / 16) * r, y1 + math.sin(math.pi * i / 16) * r, 0) for i in range(17)])
        for a, b, d in ((r - 0.7, 0.7, 0.45), (r - 1.5, 0.3, 0.25)):
            hoop(k, trim, F, 0, y1, a, b, 0, d, 16)
        k.grid(m, [[F(math.cos(math.pi * i / 16) * (r + 0.35), y1 + 0.1 + math.sin(math.pi * i / 16) * (r + 0.35), d) for i in range(17)] for d in (0.75, -back)], angle=40)
        k.grid(trim, [[F(math.cos(math.pi * i / 16) * q, y1 + 0.1 + math.sin(math.pi * i / 16) * q, 0.75) for i in range(17)] for q in (r + 0.35, r)], angle=40)
        for e in (-1, 1):
            k.poly(stone, F(e * half, y0, 0), F(e * half, y1, 0), F(e * half, y1, -back), F(e * half, y0, -back))
        t = half * 0.24
        low = mix(y0, y1, 0.3)
        for i in range(windows):
            s = (i - (windows - 1) / 2) * t * 1.5
            light(F, s, low, t * 0.5, y1 - low + (half * 0.42 if s == 0 else half * 0.2), 0.02)
        if windows > 2:
            for e in (-1, 1):
                light(F, e * t * 2.7, low, t * 0.42, y1 - low - half * 0.1, 0.02)
        k.box(trim, (half * 1.6, 0.3, 0.5), (0, low - 0.4, 0.2), F)

    # ---- the lowest step, round three sides: groups of three windows between flat piers, a copper roof sloping up from it.
    H = 9.4
    main = [(39.6, 23.0), (14.5, 26.0), (-10.0, 25.5), (-17.0, 18.0), (-24.0, 9.0), (-24.0, -9.0), (-17.0, -18.0), (-10.0, -25.5), (14.5, -26.0), (39.6, -23.0)]
    inner = [(39.6, 11.5), (14.5, 14.0), (-8.0, 15.0), (-12.0, 12.5), (-17.0, 7.0), (-17.0, -7.0), (-12.0, -12.5), (-8.0, -15.0), (14.5, -14.0), (39.6, -11.5)]
    for a, b in zip(main, main[1:] + main[:1]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        l = math.hypot(dx, dz)
        n = (dz / l, -dx / l)
        if n[0] * (a[0] + b[0]) / 2 + n[1] * (a[1] + b[1]) / 2 < 0:
            n = (-n[0], -n[1])
        F, half = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, *n), l / 2
        wall(k, stone, F, -half, half, -1.0, H, 0, 3.4)
        k.box(base, (l + 0.6, 2.6, 0.8), (0, -1.0, 0.1), F)
        k.cornice(trim, F, -half - 0.5, half + 0.5, [(0, H - 1.6), (0.3, H - 1.5), (0.3, H - 0.8), (0.9, H - 0.2), (0.95, H + 0.1), (0, H + 0.2)], False)
        teeth_row(k, trim, F, half, H - 0.95, 0.35, 0.8, 0.34, 0.4, 0.4)
        bays = max(1, round(l / 7.0))
        w = l / bays
        if n[0] > 0.9:
            continue
        for i in range(bays):
            s = -half + w * (i + 0.5)
            for t in (-1.65, 0, 1.65):
                light(F, s + t, 2.9, 0.62, 3.9, 0.0, False)
            for t in (-2.45, -0.82, 0.82, 2.45):
                k.box(trim, (0.3, 3.3, 0.3), (s + t, 2.9, 0.13), F)
            k.box(trim, (5.4, 0.3, 0.5), (s, 2.4, 0.15), F)
            for t in (-1.65, 0, 1.65):
                k.poly(glass, F(s + t - 0.4, 0.4, 0.55), F(s + t + 0.4, 0.4, 0.55), F(s + t + 0.4, 1.2, 0.55), F(s + t - 0.4, 1.2, 0.55))
        for i in range(bays + 1):
            s = max(-half + 0.5, min(half - 0.5, -half + w * i))
            upright(k, trim, F, s, 1.6, H - 1.6, 0.9, 0, 0.28)
    k.grid(green, [[(x, H + 0.15, z) for x, z in main], [(x, H + 2.6, z) for x, z in inner]], True, 20)
    # Porches standing out from it on both sides, their gables round.
    for e in (-1, 1):
        for x, w in ((-2.0, 4.6), (15.5, 3.0)):
            F = facing(x, e * 27.4, 0, e)
            gabled(F, w, -1.0, 7.4, 0, 5.0, 3 if w > 4 else 1)
            k.poly(door, F(-1.1, 0, 0.14), F(1.1, 0, 0.14), F(1.1, 3.4, 0.14), F(-1.1, 3.4, 0.14)) if w < 4 else None

    # ---- the second step: rows of small windows under copper, the arched gables of the crossing with their great windows.
    for e in (-1, 1):
        cube(k, stone, -10.0, 28.0, *sorted((e * 10.8, e * 15.0)), 9.0, 15.4, 3.4, False)
        F = facing(9.0, e * 15.0, 0, e)
        for i in range(15):
            light(F, -18.0 + i * 2.57, 11.6, 0.55, 2.5, 0.0, False)
        k.cornice(trim, F, -19.4, 19.4, [(0, 14.6), (0.4, 14.9), (0.7, 15.4), (0, 15.6)], False)
        k.poly(green2, F(-19.4, 15.5, 0.75), F(19.4, 15.5, 0.75), F(19.4, 18.0, -4.6), F(-19.4, 18.0, -4.6))
        G = facing(0.6, e * 17.4, 0, e)
        gabled(G, 7.2, 8.8, 16.2, 0, 9.0, 3)
        for t in (1,):
            # A round copper roof beside the gable, with little windows below.
            drum(0.6 + t * 10.6, e * 12.4, 4.6, 9.4, 15.6, 7, 1.05, (green, green2), 3.0, (0 if e > 0 else math.pi), (math.pi if e > 0 else TAU), 10)
        # The small round chapels at the back corners.
        drum(-9.3, e * 16.0, 5.4, 9.0, 18.6, 11, 1.35, (green, green2), 3.6)
    # The apse behind, two rings of windows.
    drum(-14.8, 0, 6.4, 9.0, 19.4, 12, 1.45, (green, green2), 4.0)

    # ---- the three great half-domes round the crossing, the nave to the tower.
    for x, z, a0, a1 in ((0.8, 7.0, 0.0, math.pi), (0.8, -7.0, math.pi, TAU), (-6.8, 0.0, math.pi / 2, math.pi * 1.5)):
        drum(x, z, 10.4, 15.6, 25.6, 11, 1.85, (green, green2), 6.2, a0, a1, 22)
    cube(k, stone, 6.0, 40.0, -7.0, 7.0, 9.0, 25.4, 3.6, False)
    for e in (-1, 1):
        F = facing(18.0, e * 7.0, 0, e)
        for i in range(8):
            light(F, -10.0 + i * 2.7, 20.4, 0.75, 3.4)
        k.cornice(trim, F, -12, 12, [(0, 24.4), (0.4, 24.6), (0.8, 25.2), (0, 25.5)], False)
        k.poly(green, F(-12, 17.6, 0.05), F(12, 17.6, 0.05), F(12, 15.2, 4.0), F(-12, 15.2, 4.0))
    k.grid(green, [[(x, 25.4 + math.sin(math.pi * i / 14) * 5.6, math.cos(math.pi * i / 14) * 7.3) for i in range(15)] for x in (4.0, 28.0)], angle=40)
    for i in range(9):
        x = 9.5 + i * 2.3
        k.pipe(green2, [(x, 25.4 + math.sin(math.pi * j / 10) * 5.65, math.cos(math.pi * j / 10) * 7.35) for j in range(11)], 0.08, 4, caps=False)

    # ---- the square base with cut corners, the great drum of sixteen windows, the gold dome.
    k.turned(stone, [(12.4, 24.0), (12.4, 30.4)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    k.turned(trim, [(12.4, 30.0), (12.9, 30.2), (13.4, 30.9), (13.4, 31.3), (10.6, 32.0)], 8, (0, 0, 0), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 12.4 * math.cos(math.pi / 8), 0)
        teeth_row(k, trim, F, 4.5, 29.2, 0.3, 0.8, 0.36, 0.7, 0.4)
        k.box(trim, (4.6, 3.6, 0.25), (0, 25.2, 0.05), F)
        k.box(stone, (3.8, 2.9, 0.3), (0, 25.5, 0.1), F)
    drum(0, 0, 10.4, 31.6, 41.0, 16, 1.9, (gold, gold2), 5.6, strips=32)
    k.turned(gold, [(0.9, 46.2), (0.7, 46.8), (0.35, 47.2), (0.6, 47.8), (0.35, 48.3)], 10, (0, 0, 0), angle=40)
    k.box(gold, (0.22, 3.4, 0.22), (0, 48.0, 0))
    k.box(gold, (0.22, 0.22, 1.9), (0, 50.0, 0))

    # ---- the bell tower over the west door: the porch of three arches, a great round gable, corner turrets, an open bell room.
    x0, x1, W = 27.0, 40.0, 7.4
    cube(k, stone, x0, x1, -W, W, 0, 32.4, 3.6)
    F = facing(x1, 0, 1, 0)
    gabled(facing(x1 + 0.4, 0, 1, 0), 6.0, 11.6, 21.4, 0, 1.0, 3)
    B = facing(x1 + 0.15, 0, 1, 0)
    hoop(k, trim, B, 0, 29.6, 4.0, 0.6, 0, 0.5, 14)
    k.poly(stone, B(-4.0, 27.4, 0), B(4.0, 27.4, 0), *[B(math.cos(math.pi * i / 14) * 4.2, 29.6 + math.sin(math.pi * i / 14) * 4.2, 0) for i in range(15)])
    k.grid(green, [[B(math.cos(math.pi * i / 14) * 4.7, 29.7 + math.sin(math.pi * i / 14) * 4.7, d) for i in range(15)] for d in (0.6, -6.0)], angle=40)
    for t in (-1.1, 0, 1.1):
        light(B, t, 28.6, 0.42, 2.7 + (0.5 if t == 0 else 0), 0.02)
    k.box(trim, (4.2, 0.3, 0.5), (0, 28.2, 0.2), B)
    for e in (-1, 1):
        upright(k, trim, F, e * 6.9, 10.0, 31.6, 1.0, 0, 0.35)
    k.cornice(trim, F, -7.4, 7.4, [(0, 31.2), (0.3, 31.3), (0.7, 32.0), (0.75, 32.4), (0, 32.5)], True)
    for e in (-1, 1):
        S = facing(33.5, e * W, 0, e)
        k.cornice(trim, S, -6.5, 6.5, [(0, 31.2), (0.3, 31.3), (0.7, 32.0), (0.75, 32.4), (0, 32.5)], True)
        for t in (-1.2, 0, 1.2):
            light(S, t, 28.4, 0.45, 2.4, 0.02, False)
    k.box(trim, (9.0, 2.2, 0.3), (0, 11.6, 0.5), F)
    for i in range(12):
        k.box(shade, (0.45, 1.5, 0.2), (-4.1 + i * 0.75, 11.95, 0.62), F)
    for e in (-1, 1):
        # Turrets of eight sides beside the tower, each with its green dome.
        for x in (30.5, 37.4):
            pass
        k.turned(stone, [(3.7, 9.0), (3.7, 26.4)], 8, (33.0, 0, e * 9.4), turn=math.pi / 8, angle=20)
        k.turned(trim, [(3.7, 25.6), (4.1, 25.9), (4.3, 26.5), (3.7, 26.8)], 8, (33.0, 0, e * 9.4), turn=math.pi / 8, angle=20)
        k.turned(trim, [(3.75, 17.6), (4.0, 17.8), (3.75, 18.1)], 8, (33.0, 0, e * 9.4), turn=math.pi / 8, angle=20)
        dome(33.0, e * 9.4, 4.0, 26.7, 3.4, (green, green2), 16)
        for i in range(8):
            G = around(TAU * i / 8, 3.7 * math.cos(math.pi / 8), 0, 33.0, e * 9.4)
            if G(0, 0, 1)[2] * e < e * e * 9.0:
                continue
            light(G, 0, 20.6, 0.6, 3.6)
            light(G, 0, 12.6, 0.55, 3.2)
        # Stepped shoulders on the front, copper on each.
        cube(k, stone, 38.0, 41.6, *sorted((e * 6.2, e * 11.4)), 0, 13.4, 3.4)
        k.grid(green, [[(37.8, 13.3, e * 6.0), (41.9, 13.3, e * 6.0), (41.9, 13.3, e * 11.7), (37.8, 13.3, e * 11.7)], [(37.8, 15.4, e * 7.0), (39.0, 15.4, e * 7.0), (39.0, 15.4, e * 10.0), (37.8, 15.4, e * 10.0)]], True, 20)
        G = facing(41.6, e * 8.8, 1, 0)
        light(G, 0, 9.4, 0.6, 2.6)
        k.box(trim, (3.2, 3.4, 0.2), (0, 2.6, 0.02), G)
    # Upper stage, narrowing.
    for y0, y1, h in ((32.4, 41.6, 5.6),):
        cube(k, stone, 33.4 - h, 33.4 + h, -h, h, y0, y1, 3.2)
        for name, G, half in onto(33.4 - h, 33.4 + h, -h, h):
            for t in () if name == "W" else (-1.5, 0, 1.5):
                light(G, t, 34.0, 0.55, 3.2 + (0.6 if t == 0 else 0))
            k.box(trim, (2.3, 2.4, 0.2), (0, 38.4, 0.02), G)
            k.poly(gold, G(-0.8, 38.7, 0.16), G(0.8, 38.7, 0.16), G(0.8, 40.5, 0.16), G(-0.8, 40.5, 0.16))
            for t in (-1, 1):
                upright(k, trim, G, t * (half - 0.45), 32.6, 40.6, 0.8, 0, 0.3)
            k.cornice(trim, G, -half - 0.6, half + 0.6, [(0, 40.4), (0.3, 40.5), (0.3, 41.0), (0.9, 41.5), (0.95, 41.9), (0, 42.1)], False)
            teeth_row(k, trim, G, half, 40.95, 0.4, 0.75, 0.32, 0.4, 0.4)
            # A sloping shoulder of copper on each side.
            if name in "NS":
                k.poly(green, G(-half, 32.3, 1.9), G(half, 32.3, 1.9), G(half, 34.0, 0.05), G(-half, 34.0, 0.05))
    k.poly(green, (27.8, 32.4, -W), (40.0, 32.4, -W), (40.0, 32.4, W), (27.8, 32.4, W))
    k.poly(shade, (27.8, 42.0, -5.6), (39.0, 42.0, -5.6), (39.0, 42.0, 5.6), (27.8, 42.0, 5.6))
    # The bell room: eight open arches round, bells within, a gold dome on scallops.
    r, y0, top = 5.2, 42.0, 47.4
    k.turned(trim, [(r + 0.5, y0), (r + 0.5, y0 + 0.9), (r + 0.1, y0 + 1.1), (0.1, y0 + 1.1)], 24, (33.4, 0, 0), angle=25)
    for i in range(8):
        a = TAU * i / 8
        F = around(a, r * math.cos(math.pi / 8), 0, 33.4, 0)
        h = r * math.sin(math.pi / 8)
        k.arch(stone, F, -h, h, y0 + 1.0, 50.0, 0, 1.3, top, y0 + 1.6, 0.9, 10, (0.3, 0.2), inside=trim)
        hoop(k, trim, F, 0, top, 1.75, 0.6, 0, 0.7, 10)
        k.grid(gold, [[F(math.cos(math.pi * j / 10) * 2.4, top + math.sin(math.pi * j / 10) * 2.4, d) for j in range(11)] for d in (0.75, -1.4)], angle=40)
        G = around(a + math.pi / 8, r, 0, 33.4, 0)
        for t in (-0.26, 0.26):
            k.pipe(trim, [G(t, y0 + 1.0, 0.2), G(t, top + 0.4, 0.2)], 0.2, 6)
        k.box(trim, (1.0, 0.45, 0.8), (0, top + 0.2, 0.15), G)
    dome(33.4, 0, r + 0.4, 49.2, 3.6, (gold, gold2), 16)
    k.turned(gold, [(0.5, 52.6), (0.3, 53.4), (0.5, 53.9), (0.25, 54.3)], 8, (33.4, 0, 0), angle=40)
    k.box(gold, (0.18, 2.6, 0.18), (33.4, 54.0, 0))
    k.box(gold, (0.18, 0.18, 1.5), (33.4, 55.5, 0))
    for x, z, q in ((33.4, 0, 1.1), (35.4, 1.6, 0.6), (31.4, -1.6, 0.6)):
        k.turned(mat("ns_bell", 0x5C5138, 0.5, 0.5), [(q, 44.6), (q * 0.85, 45.0), (q * 0.62, 45.8), (q * 0.5, 46.4), (0.1, 46.7)], 12, (x, 0, z), angle=40)

    # ---- the porch: three arches on short columns, steps; the low wings with their small gold domes at the corners.
    x = 46.0
    F = facing(x, 0, 1, 0)
    k.arch(stone, F, -8.6, -2.95, 0, 9.6, -5.75, 1.75, 5.2, 0, 1.0, 12, (0.4, 0.25), inside=trim)
    k.arch(stone, F, -2.95, 2.95, 0, 9.6, 0, 2.1, 5.2, 0, 1.0, 12, (0.4, 0.25), inside=trim)
    k.arch(stone, F, 2.95, 8.6, 0, 9.6, 5.75, 1.75, 5.2, 0, 1.0, 12, (0.4, 0.25), inside=trim)
    for s in (-7.9, -3.5, -2.4, 2.4, 3.5, 7.9):
        k.pipe(trim, [F(s, 0.3, 0.3), F(s, 5.0, 0.3)], 0.34, 10)
        k.box(trim, (0.95, 0.5, 0.95), (s, 4.9, 0.25), F)
    for s, r in ((-5.75, 2.4), (0, 2.8), (5.75, 2.4)):
        hoop(k, trim, F, s, 7.2, r, 0.5, 0, 0.6, 12)
        k.grid(green, [[F(s + math.cos(math.pi * i / 12) * (r + 0.6), 7.3 + math.sin(math.pi * i / 12) * (r + 0.6), d) for i in range(13)] for d in (0.8, -5.0)], angle=40)
        k.poly(stone, *[F(s + math.cos(math.pi * i / 12) * (r + 0.1), 7.2 + math.sin(math.pi * i / 12) * (r + 0.1), -0.05) for i in range(13)])
    for e in (-1, 1):
        k.poly(stone, (40, 0, e * 8.6), (x, 0, e * 8.6), (x, 9.0, e * 8.6), (40, 9.0, e * 8.6))
    k.poly(green, (40, 9.6, -8.6), (x, 9.0, -8.6), (x, 9.0, 8.6), (40, 9.6, 8.6))
    G = facing(40.1, 0, 1, 0)
    for s in (-5.75, 0, 5.75):
        arched(k, door, G, s, 0.4, 4.6, 1.5, 0.08)
        arched(k, trim, G, s, 0.4, 4.6, 1.9, 0.04)
    for j in range(8):
        k.box(base, (19.0 + j * 1.0, 0.18, 0.5), (0, 0.2 - 0.18 * j, 0.6 + 0.42 * j), F)
    k.box(base, (19.0, 1.4, 6.4), (0, -1.0, -2.8), F)
    for e in (-1, 1):
        # The corner pavilion.
        c = (35.2, e * 19.8)
        cube(k, stone, 30.6, 41.2, *sorted((e * 14.6, e * 24.8)), -1.0, 9.6, 3.4)
        for name, F, half in onto(30.6, 41.2, *sorted((e * 14.6, e * 24.8))):
            if name == "W" or name == ("N" if e > 0 else "S"):
                continue
            hoop(k, trim, F, 0, 6.4, 3.0, 0.7, 0, 0.5, 14)
            arched(k, stone, F, 0, 6.3, 10.0, 3.6, 0.03)
            k.grid(green, [[F(math.cos(math.pi * i / 14) * 3.9, 6.5 + math.sin(math.pi * i / 14) * 3.9, d) for i in range(15)] for d in (0.8, -4.0)], angle=40)
            arched(k, glass, F, 0, 1.4, 7.0, 1.6, 0.12)
            hoop(k, trim, F, 0, 5.4, 1.65, 0.5, 0, 0.45, 10)
            for t in (-1, 0, 1):
                k.poly(trim, F(t * 0.8 - 0.06, 1.4, 0.18), F(t * 0.8 + 0.06, 1.4, 0.18), F(t * 0.8 + 0.06, 6.4, 0.18), F(t * 0.8 - 0.06, 6.4, 0.18))
            k.box(base, (2 * half + 0.6, 2.4, 0.8), (0, -1.0, 0.1), F)
            for t in (-1, 1):
                upright(k, trim, F, t * (half - 0.5), 1.4, 8.4, 0.9, 0, 0.35)
        k.turned(trim, [(3.9, 9.4), (3.9, 10.6), (4.2, 10.9), (3.6, 11.1)], 24, (c[0], 0, c[1]), angle=25)
        dome(c[0], c[1], 3.8, 11.0, 2.4, (gold, gold2), 16)
        k.turned(gold, [(0.35, 13.3), (0.2, 13.8), (0.32, 14.1), (0.1, 14.5)], 8, (c[0], 0, c[1]), angle=40)
        k.box(gold, (0.12, 1.4, 0.12), (c[0], 14.3, c[1]))
        k.box(gold, (0.12, 0.12, 0.8), (c[0], 15.1, c[1]))
        G = facing(41.4, e * 12.0, 1, 0)
        for t in (-1.6, 0, 1.6):
            light(facing(40.0, e * 12.6, 1, 0), t, 3.0, 0.6, 3.6)
    return k.node("alexander-nevsky", 6.0, 0.5, 12, broad=True)


# ------------------------------------------------------------------------ the Ivan Vazov National Theatre
def vazov():
    # heading 309.4: x to the City Garden; the porch's front row of columns at x 44.
    k = Kit()
    brick, stone, trim = mat("vz_brick", 0x97493F, 0.93), mat("vz_stone", 0xDCD4C6, 0.92), mat("vz_trim", 0xE9E3D7, 0.9)
    groove, green, green2 = mat("vz_groove", 0x803B34, 0.95), mat("vz_green", 0x5F7F72, 0.7, 0.1), mat("vz_green2", 0x54736A, 0.7, 0.1)
    glass, door, gold, bronze = mat("vz_glass", 0x4C585E, 0.25, 0.25), mat("vz_door", 0x33281F, 0.8), mat("vz_gold", 0xCDA13C, 0.4, 0.5), mat("vz_bronze", 0x3C4643, 0.5, 0.4)
    step = mat("vz_step", 0xA39C90, 0.95)
    H = 13.0

    def block(x0, x1, z0, z1, h, skip="", tall=True, pitch=4.6, porch=0.0):
        for name, F, half in onto(x0, x1, z0, z1):
            if name in skip:
                continue
            wall(k, stone, F, -half, half, -1.0, 1.2, 0.15, 3.6)
            wall(k, brick, F, -half, half, 1.2, h, 0, 3.4)
            for y in [1.8 + 0.55 * j for j in range(int((h - 4) / 0.55))]:
                ledge(k, groove, F, -half, half, y, 0.06, 0, 0.02)
            cols = spread(-half + 2.7, half - 2.7, pitch)
            for i, s in enumerate(cols):
                if name == "E" and abs(s) < porch:
                    continue
                pane(k, trim, glass, F, s, 1.9, 0.7, 1.9, 0.3)
                if tall:
                    round_pane(k, trim, glass, F, s, 5.4, 9.6, 0.95, 0.36)
                    hoop(k, trim, F, s, 8.65, 1.0, 0.4, 0, 0.35)
                    k.box(trim, (0.5, 0.7, 0.45), (s, 9.7, 0.15), F)
                    k.box(trim, (2.7, 0.3, 0.8), (s, 4.6, 0.3), F)
                    rail(k, trim, F, s - 1.25, s + 1.25, 4.8, 0.8, 0.55, 0.45)
                else:
                    pane(k, trim, glass, F, s, 5.4, 0.8, 2.6, 0.3)
                    pane(k, trim, glass, F, s, 9.0, 0.7, 1.5, 0.26)
            for e in (-1, 1):
                for t in (0.6, 2.0):
                    flatcol(k, trim, F, e * (half - t), 1.2, h - 2.4, 0.9, 0.34)
            if half > 12 and len(cols) > 3:
                for a, b in list(zip(cols, cols[1:]))[1:-1] if name != "E" or not porch else ():
                    flatcol(k, trim, F, (a + b) / 2, 1.2, h - 2.4, 0.8, 0.24)
            k.cornice(trim, F, -half, half, [(0, h - 2.4), (0.3, h - 2.3), (0.3, h - 1.1), (0.5, h - 0.9), (1.1, h - 0.4), (1.15, h), (0, h + 0.1)], True)
            teeth_row(k, trim, F, half, h - 1.0, 0.45, 0.72, 0.3, 0.32, 0.4)
            k.box(trim, (2 * half + 0.2, 0.9, 0.5), (0, h, 0.0), F)
        k.poly(green2, (x0, h + 0.1, z0), (x1, h + 0.1, z0), (x1, h + 0.1, z1), (x0, h + 0.1, z1))

    block(6.0, 36.0, -17.0, 17.0, H, "W", True, 4.4, 9.0)
    block(-18.0, 6.0, -23.2, 23.2, H + 1.0, "", True, 4.8)
    block(-50.0, -18.0, -17.0, 17.0, H, "E", False)
    # ---- the hall's roof and the stage house: a tall green roof with cut sides and round windows, iron cresting.
    cube(k, stone, 8.0, 28.0, -9.8, 9.8, H, 17.6, 3.6)
    cube(k, stone, -20.0, 8.0, -9.8, 9.8, H, 19.0, 3.6)
    for x0, x1, y0, y1 in ((8.0, 28.0, H + 1.2, 16.2), (-20.0, 8.0, H + 1.8, 17.4)):
        for name, F, half in onto(x0, x1, -9.8, 9.8):
            cols = spread(-half, half, 3.6)
            for s in cols:
                w = half / len(cols) - 0.45
                k.poly(brick, F(s - w, y0, 0.04), F(s + w, y0, 0.04), F(s + w, y1, 0.04), F(s - w, y1, 0.04))
    for x0, x1, y, top in ((8.0, 28.0, 17.4, 20.6), (-20.0, 8.0, 18.8, 25.0)):
        for name, F, half in onto(x0, x1, -9.8, 9.8):
            k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, y - 0.8), (0.3, y - 0.6), (0.7, y - 0.1), (0.7, y + 0.2), (0, y + 0.3)], False)
        rows = [(0, 0), (0.5, 0.36), (1.4, 0.66), (2.8, 0.88), (4.4, 1.0)]
        k.grid(green, [[(x0 + a, mix(y + 0.2, top, t), -9.8 + a), (x1 - a, mix(y + 0.2, top, t), -9.8 + a), (x1 - a, mix(y + 0.2, top, t), 9.8 - a), (x0 + a, mix(y + 0.2, top, t), 9.8 - a)] for a, t in rows], True, 20)
        k.poly(green2, (x0 + 4.4, top, -5.4), (x1 - 4.4, top, -5.4), (x1 - 4.4, top, 5.4), (x0 + 4.4, top, 5.4))
        for name, F, half in onto(x0 + 0.7, x1 - 0.7, -9.1, 9.1):
            for s in spread(-half, half, 4.4)[1:-1] or [0]:
                k.grid(trim, [disc(F, q, d, s, mix(y, top, 0.5), 14) for q, d in ((1.0, -0.5), (1.0, 0.25), (0.68, 0.25), (0.66, 0.1))], True, 30)
                k.poly(glass, *disc(F, 0.68, 0.12, s, mix(y, top, 0.5), 14))
        for name, F, half in onto(x0 + 4.4, x1 - 4.4, -5.4, 5.4):
            rail(k, green2, F, -half, half, top, 0.7, 0, 0.5)

    # ---- the porch: six columns, the outer ones in pairs, three doors under three balconied windows, the gilded pediment.
    X, P, B = 44.0, 9.6, 13.0
    cube(k, stone, 36.0, X + 1.2, -P, P, -1.0, 1.2, 3.6)
    F = facing(36.0, 0, 1, 0)
    for s in (-4.1, 0, 4.1):
        arched(k, trim, F, s, 1.2, 3.6, 1.25, 0.1)
        arched(k, door, F, s, 1.2, 3.5, 0.95, 0.16)
        round_pane(k, trim, glass, F, s, 5.6, 10.0, 1.15, 0.4)
        hoop(k, trim, F, s, 8.85, 1.25, 0.5, 0, 0.45)
        k.box(trim, (3.0, 0.3, 1.0), (s, 4.8, 0.45), F)
        rail(k, trim, F, s - 1.4, s + 1.4, 5.0, 0.85, 0.75, 0.42)
        for e in (-1, 1):
            k.pipe(gold, [F(s + e * 1.6, 9.0, 0.35), F(s + e * 1.0, 10.1, 0.45), F(s, 10.5, 0.45)], 0.12, 5)
        for t in (-0.7, 0.7):
            k.pipe(gold, [F(s + t + q * 0.68, 4.6 - 0.4 * (1 - q * q), 0.6) for q in (-1, -0.6, 0, 0.6, 1)], 0.08, 4)
    G = facing(X, 0, 1, 0)
    for s in (-8.7, -6.5, -2.15, 2.15, 6.5, 8.7):
        corinth(k, trim, G, s, 0, 1.2, 10.4, 0.6, 14)
    for s in (-8.7, 8.7):
        corinth(k, trim, G, s, -4.4, 1.2, 10.4, 0.6, 12)
    for name, F, half in onto(34.0, X + 0.75, -P, P):
        if name == "W":
            continue
        k.cornice(trim, F, -half, half, [(-1.6, 10.4), (0, 10.4), (0, 10.9), (0.1, 11.0), (0.1, 12.1), (0.4, 12.3), (1.0, 12.8), (1.05, 13.2), (0, 13.3)], True)
        teeth_row(k, trim, F, half, 12.1, 0.35, 0.6, 0.28, 0.3, 0.4)
        if name == "E":
            # Gold wreaths at both ends of the long blank frieze.
            for e in (-1, 1):
                k.grid(gold, [disc(F, q, d, e * 8.0, 11.55, 14) for q, d in ((0.5, 0.12), (0.45, 0.24), (0.32, 0.24), (0.3, 0.12))], True, 40)
                for t in (-1, 1):
                    k.pipe(gold, [F(e * 8.0 + t * (0.55 + 0.25 * j), 11.4 + 0.4 * math.sin(j * 1.05), 0.16) for j in range(5)], 0.08, 4)
    k.poly(stone, (34, 10.45, -P + 0.1), (X + 0.6, 10.45, -P + 0.1), (X + 0.6, 10.45, P - 0.1), (34, 10.45, P - 0.1))
    F = facing(X + 0.75, 0, 1, 0)
    k.poly(stone, F(-P, 13.2, -0.5), F(P, 13.2, -0.5), F(0, 18.0, -0.5))
    k.grid(trim, [[F(-P - 1.1, 13.2, d), F(0, 18.9, d), F(P + 1.1, 13.2, d)] for d in (-1.2, 1.05)], angle=20)
    k.grid(trim, [[F(-P - 1.1, 13.2, 1.05), F(0, 18.9, 1.05), F(P + 1.1, 13.2, 1.05)], [F(-P + 0.8, 13.25, 0.7), F(0, 17.9, 0.7), F(P - 0.8, 13.25, 0.7)], [F(-P + 0.8, 13.25, -0.5), F(0, 17.9, -0.5), F(P - 0.8, 13.25, -0.5)]], angle=20)
    k.grid(green, [[F(-P - 1.0, 13.3, d), F(0, 18.95, d), F(P + 1.0, 13.3, d)] for d in (-14.0, -1.2)], angle=20)
    # A god in his chariot in a burst of gold rays, others lying to both sides.
    for i in range(13):
        a = math.pi * (i + 0.5) / 13
        k.pipe(gold, [F(math.cos(a) * 0.9, 15.4 + math.sin(a) * 0.5, -0.35), F(math.cos(a) * (3.4 - 1.4 * math.sin(a)), 15.4 + math.sin(a) * 1.6, -0.35)], 0.07, 4)
    statue(k, trim, F(0, 13.9, 0.0), 3.2, 0)
    k.grid(gold, [disc(F, q, d, 0.9, 14.0, 12) for q, d in ((0.6, 0.0), (0.6, 0.15), (0.45, 0.15))], True, 40)
    for i, (s, y, a) in enumerate(((-1.5, 15.3, 1), (1.5, 15.2, 5), (-3.3, 14.5, 2), (3.2, 14.6, 4), (-0.7, 13.4, 3), (0.8, 13.4, 0), (-5.6, 13.6, 1), (5.6, 13.6, 5))):
        statue(k, trim, F(s, y, -0.15), 1.7 if i < 6 else 1.4, a)
    for s, y, w in ((-2.4, 14.4, 1.1), (2.3, 14.6, 1.1), (-4.0, 13.6, 0.9), (4.2, 13.7, 0.9), (0.2, 15.7, 0.8)):
        k.pipe(gold, [F(s + w * (j / 4 - 1), y + 0.3 * math.sin(j * 0.75), 0.25) for j in range(9)], 0.12, 4)
    for e in (-1, 1):
        c = F(e * 2.3, 13.3, 0.0)
        horse(k, trim, c, math.atan2(e, 0.3), 0.92, 1.0)
        statue(k, trim, F(e * 4.2, 13.3, 0.0), 2.0, 3)
        k.ball(trim, 0.42, F(e * 5.7, 13.7, 0.0), (0.7, 0.8, 1.9), 8, 6)
        k.ball(trim, 0.24, F(e * 5.0, 14.3, 0.0), segs=8, rings=6)
        k.pipe(gold, [F(e * (5.0 + 0.44 * j), 13.5 + 0.4 * math.sin(j * 0.63), 0.2) for j in range(6)], 0.13, 5)
    # ---- the two towers: cut corners, tall windows, round gables with garlands, green caps, a chariot on each.
    for e in (-1, 1):
        z, x, r = e * 9.4, 32.6, 3.5
        turn = math.pi / 8
        k.turned(brick, [(r, H), (r, 17.0), (r, 21.0)], 8, (x, 0, z), turn=turn, angle=20)
        for y, h, out in ((H + 0.2, 0.7, 0.3), (18.4, 0.5, 0.3), (20.9, 0.7, 0.55)):
            k.turned(trim, [(r, y), (r + out, y + h * 0.4), (r + out, y + h), (r, y + h + 0.05)], 8, (x, 0, z), turn=turn, angle=20)
        for i in range(8):
            F = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
            if i % 2 == 0:
                round_pane(k, trim, glass, F, 0, 14.6, 17.6, 0.72, 0.3)
                hoop(k, trim, F, 0, 18.7, 1.0, 0.35, 0, 0.6)
                arched(k, stone, F, 0, 18.65, 19.75, 1.05, 0.15)
            else:
                k.box(trim, (0.9, 1.5, 0.2), (0, 15.4, 0.02), F)
            for t in (-0.62, 0.62):
                k.pipe(trim, [F(t + q * 0.6, 20.75 - 0.55 * (1 - q * q), 0.12) for q in (-1, -0.6, 0, 0.6, 1)], 0.1, 4)
            G = around(TAU * (i + 0.5) / 8, r, 0, x, z)
            k.box(trim, (0.75, 4.6, 0.4), (0, 13.9, -0.05), G)
        k.turned(green, [(r + 0.5, 21.6), (r + 0.3, 22.3), (r - 0.5, 23.1), (r - 1.5, 23.7), (1.7, 24.0), (0.1, 24.0)], 16, (x, 0, z), angle=30)
        k.box(bronze, (3.0, 0.4, 2.4), (x, 23.9, z))
        for t in (-0.6, 0.6):
            horse(k, bronze, (x + 0.5, 24.2, z + t), 0.0, 0.9, 1.0)
        person(k, bronze, (x - 1.0, 24.6, z), 0.0, 2.6, ((0.3, 1.05, 0.25), (0.35, 0.6, -0.2)), 0.1, True)
        k.box(bronze, (1.1, 1.0, 1.4), (x - 1.0, 24.1, z))
    # ---- steps, their cheeks with groups in stone.
    G = facing(X + 1.2, 0, 1, 0)
    for j in range(8):
        k.box(step, (15.0, 0.16, 0.5), (0, 1.04 - 0.16 * j, 0.2 + 0.4 * j), G)
    for e in (-1, 1):
        k.box(stone, (2.2, 1.9, 3.8), (e * 8.6, -0.3, 1.9), G)
        statue(k, trim, G(e * 8.6, 1.6, 2.4), 2.3, 2 + e)
        statue(k, trim, G(e * 8.6 + 0.6, 1.6, 1.2), 1.7, 4)
    return k.node("vazov-theatre", 5.0, 0.48, 14, broad=True)


BUILD = {"alexander-nevsky": nevsky, "vazov-theatre": vazov}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
