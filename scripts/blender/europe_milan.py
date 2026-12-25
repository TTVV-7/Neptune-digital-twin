"""Milan's Galleria Vittorio Emanuele, open to drive through, and La Scala for City Drive, as europe.py.
  python europe_milan.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_vienna import urn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail  # noqa: E402


# ------------------------------------------------------------------------ the Galleria
def galleria():
    # Its crossing at 0. x south to the great arch on the cathedral's square ( 94 ), z to the west. Streets 14 m wide inside, a floor to drive on.
    k = Kit()
    stone, trim, rose = mat("gv_stone", 0xD6C6AC, 0.92), mat("gv_trim", 0xE8DDC9, 0.9), mat("gv_rose", 0xD3AC95, 0.92)
    dark, lit, gold = mat("gv_dark", 0x2E3134, 0.4, 0.1), mat("gv_lit", 0xD9B77E, 0.5), mat("gv_gold", 0xB9964F, 0.45, 0.6)
    iron, roof, marble = mat("gv_iron", 0x4B5557, 0.6, 0.4), mat("gv_roof", 0x9A8375, 0.95), mat("gv_marble", 0x57504A, 0.6)
    pale, buff, red, blue = mat("gv_pale", 0xD9D2C3, 0.35), mat("gv_buff", 0xC3A878, 0.35), mat("gv_red", 0x9A5A45, 0.35), mat("gv_blue", 0x5E6C78, 0.35)
    lamp = mat("gv_lamp", 0xF6F1E2, 0.4)
    H, T = 22.4, 24.6

    def frame(p, q, side):
        """The wall from p to q, facing off to one side of the way there."""
        dx, dz = q[0] - p[0], q[1] - p[1]
        long = math.hypot(dx, dz)
        return facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, side * dz / long, -side * dx / long), long / 2

    def cornice(F, half, y, d=0.9, h=1.3, m=trim):
        k.cornice(m, F, -half, half, [(0, y - h), (0.25, y - h), (0.25, y - h * 0.55), (d * 0.5, y - h * 0.35), (d, y - h * 0.12), (d, y + 0.15), (0, y + 0.3)])

    def inner(F, half):
        """A front inside: shops under arches, two storeys between pilasters, balconies, an attic up to the glass."""
        wall(k, stone, F, -half, half, 0, T, 0, 5.2)
        n = max(1, round(2 * half / 5.2))
        w = 2 * half / n
        ledge(k, trim, F, -half, half, 9.0, 0.5, 0, 0.45)
        ledge(k, trim, F, -half, half, 15.2, 0.35, 0, 0.9)
        cornice(F, half, 21.2, 1.1, 1.3)
        rail(k, iron, F, -half, half, 15.5, 0.9, 0.75, 1.5)
        rail(k, iron, F, -half, half, 21.4, 0.9, 0.9, 2.6)
        for i in range(n):
            s = -half + w * (i + 0.5)
            a = min(1.85, w * 0.36)
            arched(k, trim, F, s, 0, 8.5, a + 0.35, 0.07, 10)
            arched(k, dark, F, s, 0.2, 8.1, a, 0.15, 10)
            k.poly(lit, F(s - a * 0.86, 0.7, 0.22), F(s + a * 0.86, 0.7, 0.22), F(s + a * 0.86, 4.7, 0.22), F(s - a * 0.86, 4.7, 0.22))
            k.box(marble, (2 * a, 0.7, 0.3), (s, 4.9, 0.12), F)
            k.box(gold, (1.4 * a, 0.22, 0.1), (s, 5.14, 0.3), F)
            k.box(dark, (0.14, 4.4, 0.2), (s, 0.5, 0.16), F)
            pane(k, trim, dark, F, s, 10.3, 0.85, 3.5, 0.3, 0.02)
            k.add(trim, [F(s - 1.5, 14.1, 0.4), F(s + 1.5, 14.1, 0.4), F(s, 14.95, 0.4), F(s - 1.5, 14.1, 0.02), F(s + 1.5, 14.1, 0.02), F(s, 14.95, 0.02)], [(0, 1, 2), (3, 4, 1, 0), (0, 2, 5, 3), (2, 1, 4, 5)], 20)
            pane(k, trim, dark, F, s, 16.2, 0.78, 2.6, 0.28, 0.02)
            k.poly(trim, *disc(F, 0.95, 0.06, s, 23.0, 12))
            k.poly(dark, *disc(F, 0.7, 0.14, s, 23.0, 10))
        for i in range(n + 1):
            s = max(-half + 0.45, min(half - 0.45, -half + w * i))
            k.box(marble, (0.9, 1.6, 0.42), (s, 0, 0.06), F)
            upright(k, stone, F, s, 1.6, 8.7, 0.75, 0, 0.3)
            upright(k, trim, F, s, 9.4, 19.6, 0.62, 0, 0.32)
            k.ball(trim, 0.42, F(s, 13.6, 0.4), (0.8, 1.7, 0.7), 6, 4)
            k.box(trim, (0.95, 0.6, 0.6), (s, 19.3, 0.15), F)
            if i % 2 and half > 6:
                k.pipe(iron, [F(s, 6.5, 0.3), F(s, 6.7, 1.0)], 0.05, 4)
                k.ball(lamp, 0.3, F(s, 6.35, 1.05), (1, 1, 1), 8, 5)

    def square(F, half):
        """A front on the cathedral's square: a covered walk of arches, paired windows, a balustrade."""
        wall(k, rose, F, -half, half, 0, H, 0, 5.2)
        n = max(1, round(2 * half / 5.0))
        w = 2 * half / n
        ledge(k, trim, F, -half, half, 9.6, 0.6, 0, 0.7)
        ledge(k, trim, F, -half, half, 15.6, 0.4, 0, 0.45)
        cornice(F, half, 21.6, 1.1, 1.6)
        rail(k, trim, F, -half, half, 21.9, 1.2, 0.4, 1.2)
        for i in range(n):
            s = -half + w * (i + 0.5)
            arched(k, trim, F, s, 0, 8.8, 2.15, 0.07, 10)
            arched(k, dark, F, s, 0, 8.4, 1.8, 0.15, 10)
            k.poly(lit, F(s - 1.4, 0.8, 0.22), F(s + 1.4, 0.8, 0.22), F(s + 1.4, 3.6, 0.22), F(s - 1.4, 3.6, 0.22))
            k.box(trim, (3.6, 0.4, 0.3), (s, 5.6, 0.12), F)
            for e in (-0.8, 0.8):
                arched(k, trim, F, s + e, 10.4, 14.6, 0.78, 0.07, 8)
                arched(k, dark, F, s + e, 10.7, 14.3, 0.55, 0.15, 8)
            pane(k, trim, dark, F, s, 16.6, 0.9, 2.6, 0.32, 0.02)
        for i in range(n + 1):
            s = max(-half + 0.4, min(half - 0.4, -half + w * i))
            k.column(trim, F, s, 0.3, 0.4, 9.2, 0.42, 8)
            upright(k, trim, F, s, 10.2, 20.0, 0.7, 0, 0.3)

    def street(F, half):
        """A front on a side street."""
        wall(k, stone, F, -half, half, 0, H, 0, 5.6)
        n = max(1, round(2 * half / 5.6))
        ledge(k, trim, F, -half, half, 6.4, 0.5, 0, 0.35)
        cornice(F, half, 21.6, 0.8, 1.2)
        for i in range(n):
            s = -half + 2 * half * (i + 0.5) / n
            arched(k, dark, F, s, 0.2, 5.4, 1.5, 0.08, 7)
            for y, h in ((7.8, 3.0), (12.8, 2.8), (17.2, 2.2)):
                k.poly(trim, *[F(s + a, y + b, 0.06) for a, b in ((-1.1, -0.3), (1.1, -0.3), (1.1, h + 0.35), (-1.1, h + 0.35))])
                k.poly(dark, *[F(s + a, y + b, 0.14) for a, b in ((-0.8, 0), (0.8, 0), (0.8, h), (-0.8, h))])

    def plain(F, half):
        wall(k, stone, F, -half, half, 0, 18.4, 0, 6)
        for s in spread(-half, half, 4.0):
            upright(k, trim, F, s, 0, 17.6, 0.8, 0, 0.25)

    draw = {"i": inner, "q": square, "s": street, "p": plain}
    for side, kinds, pts in (
        (1, "iii  qsi", [(7, -19), (14, -14), (19, -7), (84, -7), (84, -16.7), (91.5, -16.7), (91.5, -51.8), (7, -51.8)]),
        (-1, "iii  qsi", [(7, 19), (14, 14), (19, 7), (84, 7), (84, 16.7), (91.5, 16.7), (91.5, 52.4), (7, 52.4)]),
        (-1, "qsss", [(91.5, 64.5), (91.5, 108.4), (57.8, 108.4), (57.8, 64.5)]),
        (1, "iii pqspssi", [(-7, 19), (-14, 14), (-19, 7), (-86, 7), (-88, 5), (-107.8, 5), (-112.7, 11), (-86, 33.2), (-98.5, 48.6), (-94.3, 52.4), (-7, 52.4)]),
        (-1, "iii pq sssssssi", [(-7, -19), (-14, -14), (-19, -7), (-86, -7), (-88, -5), (-99.7, -5), (-70.1, -40.5), (-58.8, -31.3), (-69.6, -19.1), (-24.9, -20), (-19.9, -25), (-19.9, -38), (-23.6, -38), (-23.2, -51.8), (-7, -51.8)]),
    ):
        # (Which way is out: by the sum of its corners.)
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
        for kind, p, q in zip(kinds, pts, pts[1:] + pts[:1]):
            if kind != " ":
                draw[kind](*frame(p, q, 1 if area > 0 else -1))
        k.poly(roof, *[(x, H, z) for x, z in pts])
        assert side
        for kind, p, q in zip(kinds, pts, pts[1:] + pts[:1]):
            if kind == "i":
                k.grid(stone, [[(p[0], y, p[1]), (q[0], y, q[1])] for y in (H, T)], angle=20)
    # The wings' ends over the two side streets, open to go through.
    for z0, z1 in ((-63.9, -51.8), (52.4, 64.5)):
        m, half = (z0 + z1) / 2, (z1 - z0) / 2
        for x, a, mm in ((91.5, 1, rose), (77.5, -1, stone)):
            F = facing(x, m, a, 0)
            k.arch(mm, F, -half, half, 0, H, 0, 3.9, 5.2, None, 1.2, 12, (0.5, 0.3), None, False, trim)
            ledge(k, trim, F, -half, half, 9.6, 0.6, 0, 0.6)
            cornice(F, half, 21.6, 1.0, 1.5)
            for s in (-3.4, 0, 3.4):
                pane(k, trim, dark, F, s, 11.0, 0.9, 3.0, 0.3, 0.02)
                pane(k, trim, dark, F, s, 16.6, 0.9, 2.6, 0.3, 0.02)
        k.poly(roof, (77.5, H, z0), (91.5, H, z0), (91.5, H, z1), (77.5, H, z1))
        k.poly(stone, (78.7, 9.4, z0), (90.3, 9.4, z0), (90.3, 9.4, z1), (78.7, 9.4, z1))
        for z, e in ((z0, 1), (z1, -1)):
            W = facing(84.5, z + e * 1.9, 0, e)
            wall(k, stone, W, -7, 7, 0, 9.4, 0, 5)

    # ---- the great arch on the square.
    F = facing(94, 0, 1, 0)
    k.arch(rose, F, -7.6, 7.6, 0, 25.2, 0, 6.1, 17.2, None, 10.0, 18, (0.9, 0.4), None, False, trim)
    B = facing(84, 0, -1, 0)
    k.arch(stone, B, -7.6, 7.6, 0, 31.8, 0, 6.1, 17.2, None, 0.4, 18, (0.7, 0.3), None, False, trim)
    # (Coffers under it.)
    for j in range(5):
        d = -1.4 - 1.8 * j
        k.pipe(trim, [F(math.cos(math.pi * i / 16) * 6.05, 17.2 + math.sin(math.pi * i / 16) * 6.05, d) for i in range(17)], 0.22, 4, caps=False)
    for e in (-1, 1):
        a, b = sorted((e * 7.6, e * 16.7))
        m = e * 12.0
        k.arch(rose, F, a, b, 0, 13.4, m, 2.5, 7.4, None, 1.4, 12, (0.45, 0.25), dark, False, trim)
        k.poly(lit, F(m - 2.0, 0.6, -1.3), F(m + 2.0, 0.6, -1.3), F(m + 2.0, 5.0, -1.3), F(m - 2.0, 5.0, -1.3))
        wall(k, rose, F, a, b, 13.4, 25.2, 0, 4.6)
        hoop(k, trim, F, m, 21.0, 2.5, 0.5, 0, 0.35, 12)
        for s in (-1.15, 1.15):
            arched(k, trim, F, m + s, 16.4, 22.4, 1.12, 0.08, 9)
            arched(k, dark, F, m + s, 16.7, 22.1, 0.85, 0.16, 9)
        rail(k, trim, F, m - 2.6, m + 2.6, 15.6, 1.0, 0.5, 0.7)
        for s in (e * 7.7, e * 9.0, e * 15.0, e * 16.2):
            k.box(trim, (1.25, 2.2, 1.3), (s, 0, 0.55), F)
            k.column(rose, F, s, 0.65, 2.2, 12.8, 0.5, 12)
            k.box(trim, (1.15, 0.9, 1.2), (s, 15.0, 0.5), F)
            k.column(rose, F, s, 0.6, 15.9, 24.6, 0.44, 12)
        for y in (14.9, 27.6):
            k.cornice(trim, F, a - (0 if e > 0 else 0.4), b + (0.4 if e > 0 else 0), [(0, y - 1.9), (1.25, y - 1.9), (1.25, y - 0.9), (1.7, y - 0.4), (1.7, y + 0.1), (0, y + 0.3)])
        for x0, x1, zz in ((84, 94, e * 16.7),):
            S = facing((x0 + x1) / 2, zz, 0, e)
            wall(k, rose, S, -5, 5, 0, 31.8, 0, 5)
            cornice(S, 5, 27.6, 1.2, 2.0)
            cornice(S, 5, 14.9, 0.8, 1.6)
        S = facing(84, e * 12.15, -1, 0)
        wall(k, stone, S, -4.6, 4.6, 0, 31.8, 0, 4.6)
        wall(k, rose, F, a, b, 27.4, 31.8, -0.3, 4.6)
        k.box(trim, (9.4, 0.7, 11.0), ((a + b) / 2, 31.6, -5.0), F)
    k.cornice(trim, F, -7.6, 7.6, [(0, 25.4), (0.5, 25.4), (0.5, 26.6), (1.1, 27.2), (1.1, 27.7), (0, 27.9)])
    wall(k, rose, F, -7.6, 7.6, 25.0, 31.0, -0.6, 4)
    k.box(trim, (15.2, 0.6, 10.4), (0, 30.8, -5.2), F)
    k.box(trim, (12.6, 1.0, 0.2), (0, 24.0, 0.05), F)
    k.poly(roof, (84, 31.9, -16.7), (94, 31.9, -16.7), (94, 31.9, 16.7), (84, 31.9, 16.7))

    # ---- the other three ways in.
    for x, z, ax, az in ((0, -51.8, 0, -1), (0, 52.4, 0, 1)):
        for sgn in (1, -1):
            P = facing(x, z - (0 if sgn > 0 else az * 1.6), ax * sgn, az * sgn)
            k.arch(stone, P, -7, 7, 0, 32 if sgn < 0 else 27.5, 0, 4.7, 11.4, None, 0.8, 14, (0.6, 0.35), None, False, trim)
            ledge(k, trim, P, -7, 7, 18.6, 0.7, 0, 0.6)
            for s in (-4.2, 0, 4.2):
                arched(k, dark, P, s, 20.4, 24.4, 0.95, 0.1, 8)
                hoop(k, trim, P, s, 23.45, 0.95, 0.35, 0, 0.3, 8)
            for s in (-6.2, 6.2):
                k.column(trim, P, s, 0.4, 0.6, 18.4, 0.55, 10)
        P = facing(x, z, ax, az)
        cornice(P, 7, 27.5, 1.0, 1.6)
    P = facing(-103.75, 0, -0.777, -0.629)
    k.arch(stone, P, -6.43, 6.43, 0, 27.6, 0, 4.5, 10.6, None, 2.0, 14, (0.7, 0.4), None, False, trim)
    ledge(k, trim, P, -6.43, 6.43, 17.0, 0.8, 0, 0.7)
    for s in (-3.6, 0, 3.6):
        arched(k, dark, P, s, 18.8, 23.6, 1.05, 0.1, 9)
        hoop(k, trim, P, s, 22.55, 1.05, 0.35, 0, 0.3, 9)
    for s in (-5.5, 5.5):
        k.column(trim, P, s, 0.6, 0.6, 16.8, 0.55, 10)
        k.column(trim, P, s, 0.4, 17.8, 25.4, 0.4, 9)
    cornice(P, 6.43, 27.4, 1.1, 1.8)
    k.poly(trim, (-88, 17.0, -5), (-88, 17.0, 5), (-107.8, 17.0, 5), (-99.7, 17.0, -5))
    k.poly(roof, (-87, 27.6, -7), (-87, 27.6, 7), (-107.8, 27.6, 5), (-99.7, 27.6, -5))
    P = facing(-86.8, 0, 1, 0)
    k.arch(stone, P, -7, 7, 0, 32, 0, 4.8, 11.4, None, 1.2, 14, (0.6, 0.35), None, False, trim)
    ledge(k, trim, P, -7, 7, 18.6, 0.7, 0, 0.6)

    # ---- the glass: iron ribs and rails with the sky between them.
    def vault(a, b, along):
        at = (lambda t, y, w: (t, y, w)) if along == "x" else (lambda t, y, w: (w, y, t))
        n = round(abs(b - a) / 2.6)
        for i in range(n + 1):
            t = mix(a, b, i / n)
            k.pipe(iron, [at(t, T + 6.8 * math.sin(math.pi * j / 10), 7.0 * math.cos(math.pi * j / 10)) for j in range(11)], 0.2 if i % 3 == 0 else 0.1, 4 if i % 3 == 0 else 3, caps=False)
        for j in range(1, 12):
            g = math.pi * j / 12
            k.pipe(iron, [at(a, T + 6.8 * math.sin(g), 7.0 * math.cos(g)), at(b, T + 6.8 * math.sin(g), 7.0 * math.cos(g))], 0.13 if j == 6 else 0.08, 4 if j == 6 else 3, caps=False)

    vault(19, 84, "x")
    vault(-19, -86.8, "x")
    vault(19, 51, "z")
    vault(-19, -51, "z")
    R, Y = 19.6, 33.4
    corners = [(19, -7), (19, 7), (14, 14), (7, 19), (-7, 19), (-14, 14), (-19, 7), (-19, -7), (-14, -14), (-7, -19), (7, -19), (14, -14)]
    for i, (p, q) in enumerate(zip(corners, corners[1:] + corners[:1])):
        inside, half = frame(p, q, -1)
        if i % 3 == 0:
            k.arch(stone, inside, -half, half, T, Y, 0, 6.8, T, None, 0.9, 16, (0.5, 0.35), None, True, trim, 0.97)
        else:
            wall(k, stone, inside, -half, half, T, Y, 0, 4)
            out, half = frame(p, q, 1)
            wall(k, stone, out, -half, half, H, Y, 0.0, 4)
        ledge(k, trim, inside, -half, half, Y - 0.9, 0.9, 0, 0.8)
    for i in range(4):
        # The painted lunettes over the corners.
        a = math.radians(45 + 90 * i)
        P = facing(math.cos(a) * 19.4, math.sin(a) * 19.4, -math.cos(a), -math.sin(a))
        k.poly(gold, *[P(math.cos(math.pi * j / 14) * 6.6, 25.6 + math.sin(math.pi * j / 14) * 5.8, 0.35) for j in range(15)])
        k.poly(buff, *[P(math.cos(math.pi * j / 14) * 6.0, 25.9 + math.sin(math.pi * j / 14) * 5.1, 0.45) for j in range(15)])
        for s, h, mm in ((-3.4, 2.6, red), (-1.6, 3.4, blue), (0.2, 3.9, pale), (1.9, 3.2, red), (3.6, 2.4, blue)):
            k.ball(mm, 0.7, P(s, 26.4 + h * 0.45, 0.5), (0.8, h * 0.62, 0.35), 6, 5)
    k.turned(trim, [(R - 0.6, Y - 0.2), (R + 1.0, Y - 0.2), (R + 1.0, Y + 0.6), (R - 0.6, Y + 0.6)], 48, angle=25)
    dome = [(R * math.cos(math.pi / 2 * t), Y + 0.5 + 13.4 * math.sin(math.pi / 2 * t)) for t in (0, 0.13, 0.27, 0.4, 0.54, 0.67, 0.78, 0.87)]
    for i in range(32):
        a = TAU * i / 32
        k.pipe(iron, [(math.cos(a) * r, y, math.sin(a) * r) for r, y in dome], 0.18 if i % 2 == 0 else 0.1, 4 if i % 2 == 0 else 3, caps=False)
    for j in range(1, 8):
        r, y = dome[j]
        k.pipe(iron, [(math.cos(TAU * i / 32) * r, y, math.sin(TAU * i / 32) * r) for i in range(33)], 0.1 if j < 7 else 0.28, 4, caps=False)
    r, y = dome[-1]
    k.turned(iron, [(r, y), (r, y + 1.4), (r + 0.4, y + 1.5), (0.2, y + 3.0)], 24, angle=30)
    k.turned(iron, [(0.5, y + 2.8), (0.3, y + 3.8), (0.04, y + 6.0)], 8)

    # ---- the floor: pale marble, dark borders, a band of lozenges; a star of rings under the dome.
    Yf = 0.12
    rows = [(-7.0, marble), (-6.3, buff), (-5.4, red), (-5.0, pale), (-1.6, blue), (-1.3, None), (1.3, blue), (1.6, pale), (5.0, red), (5.4, buff), (6.3, marble), (7.0, None)]

    def floor(a, b, along):
        at = (lambda t, w: (t, Yf, w)) if along == "x" else (lambda t, w: (w, Yf, t))
        n = round(abs(b - a) / 2.6)
        for i in range(n):
            t0, t1 = mix(a, b, i / n), mix(a, b, (i + 1) / n)
            for (w0, m), (w1, _) in zip(rows, rows[1:]):
                c, d = (t0 + t1) / 2, (w0 + w1) / 2
                if m is None:
                    # A lozenge in its square.
                    mid = [at(c, w0), at(t1, d), at(c, w1), at(t0, d)]
                    k.poly(red if i % 2 else buff, *mid)
                    for corner, u, v in ((at(t0, w0), 0, 3), (at(t1, w0), 1, 0), (at(t1, w1), 2, 1), (at(t0, w1), 3, 2)):
                        k.poly(pale, corner, mid[u], mid[v])
                else:
                    k.poly(m, at(t0, w0), at(t1, w0), at(t1, w1), at(t0, w1))

    floor(18.4, 94, "x")
    floor(-18.4, -99.4, "x")
    floor(18.4, 53, "z")
    floor(-18.4, -52.4, "z")
    rings = [(0.0, gold), (2.2, pale), (4.6, blue), (5.2, buff), (8.4, red), (9.0, pale), (13.2, marble), (13.8, buff), (17.6, marble), (20.4, None)]
    for (r0, m), (r1, _) in zip(rings, rings[1:]):
        for i in range(24):
            a, b = TAU * i / 24, TAU * (i + 1) / 24
            quad = [(math.cos(g) * r, Yf, math.sin(g) * r) for r, g in (((r0, a), (r1, a), (r1, b), (r0, b)) if r0 else ((r1, a), (r1, b), (0, a)))]
            k.poly(red if m is buff and i % 2 else m, *quad)
    return k.node("galleria-milano", 7, 0.5)


# ------------------------------------------------------------------------ La Scala
def scala():
    # x south-east to its square. The front at 50, seven bays wide ( z -19 to 19 ); the stage tower behind; the lower wing on the south-west.
    k = Kit()
    stone, trim, rust = mat("sc_stone", 0xDDD2BE, 0.92), mat("sc_trim", 0xEDE5D6, 0.9), mat("sc_rust", 0xC2AC90, 0.94)
    dark, lit, roof = mat("sc_dark", 0x3A4650, 0.35, 0.2), mat("sc_lit", 0x5A4A3A, 0.7), mat("sc_roof", 0x9C6F56, 0.95)
    new, seam = mat("sc_new", 0xD8CCB6, 0.93), mat("sc_seam", 0xBBAE98, 0.95)
    X = 50.0
    F = facing(X, 0, 1, 0)

    def cornice(P, a, b, y, d=0.8, h=1.1):
        k.cornice(trim, P, a, b, [(0, y - h), (0.2, y - h), (0.2, y - h * 0.55), (d * 0.5, y - h * 0.35), (d, y - h * 0.12), (d, y + 0.15), (0, y + 0.3)])

    def rows(P, a, b, step=4.6):
        """The long sides: a rusticated foot, windows with brows, an attic."""
        wall(k, rust, P, a, b, 0, 7.6, 0, 3.8)
        wall(k, stone, P, a, b, 7.6, 19.4, 0, 4)
        ledge(k, trim, P, a, b, 7.4, 0.5, 0, 0.4)
        ledge(k, trim, P, a, b, 15.6, 0.7, 0, 0.45)
        cornice(P, a, b, 19.4)
        for s in spread(a, b, step):
            arched(k, dark, P, s, 1.0, 5.6, 1.0, 0.08, 8)
            hoop(k, trim, P, s, 4.6, 1.0, 0.35, 0, 0.2, 8)
            pane(k, trim, dark, P, s, 9.0, 0.85, 3.2, 0.32, 0.02)
            k.box(trim, (2.6, 0.35, 0.5), (s, 12.9, 0.1), P)
            pane(k, trim, dark, P, s, 16.8, 0.7, 1.5, 0.25, 0.02, True, False)

    # ---- the front: the middle five bays stand out a little; two-by-two columns, brows straight and pointed, the attic, the gable.
    def front(P, a, b, bays):
        wall(k, rust, P, a, b, 0, 7.6, 0, 3.2)
        wall(k, stone, P, a, b, 7.6, 19.6, 0, 3.6)
        for y in (1.2, 2.2, 3.2, 4.2, 5.2, 6.2):
            k.poly(lit, P(a, y, 0.03), P(b, y, 0.03), P(b, y + 0.07, 0.03), P(a, y + 0.07, 0.03))
        k.cornice(trim, P, a, b, [(0, 14.4), (0.55, 14.4), (0.55, 15.2), (1.1, 15.7), (1.1, 16.1), (0, 16.3)])
        cornice(P, a, b, 19.6, 0.8, 1.0)
        for i, s in enumerate(bays):
            pane(k, trim, dark, P, s, 9.1, 0.95, 3.0, 0.32, 0.02)
            if i % 2 == 0:
                k.add(trim, [P(s - 1.9, 12.6, 0.55), P(s + 1.9, 12.6, 0.55), P(s, 13.6, 0.55), P(s - 1.9, 12.6, 0), P(s + 1.9, 12.6, 0), P(s, 13.6, 0)], [(0, 1, 2), (3, 4, 1, 0), (0, 2, 5, 3), (2, 1, 4, 5)], 20)
            else:
                k.poly(trim, *[P(s + math.cos(math.pi * j / 8) * 1.9, 12.6 + math.sin(math.pi * j / 8) * 0.9, 0.5) for j in range(9)])
                hoop(k, trim, P, s, 12.6, 1.6, 0.3, 0, 0.6, 8)
            k.box(trim, (3.6, 0.3, 0.6), (s, 12.35, 0.1), P)
            pane(k, trim, dark, P, s, 17.0, 0.8, 1.6, 0.26, 0.02)

    front(F, -14.6, 14.6, (-11.6, -5.8, 0, 5.8, 11.6))
    for s in (-14.0, -8.7, -2.9, 2.9, 8.7, 14.0):
        for q in ((-0.62, 0.62) if abs(s) < 13 else (0,)):
            k.box(trim, (1.0, 1.0, 1.0), (s + q, 7.8, 0.35), F)
            k.column(trim, F, s + q, 0.42, 8.8, 14.4, 0.42, 10)
        upright(k, trim, F, s, 16.5, 18.6, 1.6, 0, 0.25)
    for e in (-1, 1):
        a, b = sorted((e * 14.6, e * 19.2))
        W = facing(X - 1.0, 0, 1, 0)
        front(W, a, b, (e * 17.0,))
        S = facing(X - 0.5, e * 14.6, 0, e)
        wall(k, stone, S, -0.5, 0.5, 0, 19.6)
        for s in (e * 15.2, e * 18.8):
            k.column(trim, W, s, 0.3, 8.8, 14.4, 0.4, 9)
        for s in (e * 17.0,):
            arched(k, trim, W, s, 0.4, 5.7, 1.35, 0.08, 9)
            arched(k, dark, W, s, 0.4, 5.3, 1.0, 0.16, 9)
    # The gable, its carving, the urns along the top.
    k.add(stone, [F(-9.6, 19.9, 0.3), F(9.6, 19.9, 0.3), F(0, 24.0, 0.3)], [(0, 1, 2)])
    for q in (-1, 1):
        k.grid(trim, [[F(q * 10.6, 19.8, d), F(0, 24.6, d)] for d in (1.0, -3)] + [[F(q * 9.2, 19.8, 1.0), F(0, 23.9, 1.0)]], angle=20)
    for s, h in ((-5.4, 0.9), (-3.4, 1.4), (-1.4, 2.0), (0.6, 2.4), (2.4, 1.8), (4.4, 1.2)):
        k.ball(trim, 0.7, F(s, 20.4 + h * 0.5, 0.4), (1.3, h * 0.65, 0.4), 8, 5)
    slated(k, roof, 20, X + 0.2, -10.4, 10.4, 19.8, 24.5, 0, "x")
    for s in (-14.0, -11.8, 11.8, 14.0, -18.8, -15.8, 15.8, 18.8):
        d = -0.4 if abs(s) < 15 else -1.4
        k.box(trim, (1.0, 0.9, 1.0), (s, 19.8, d), F)
        urn(k, trim, *F(s, 20.7, d), 2.0)
    for a, b in ((-18.8, -15.8), (15.8, 18.8), (-14, -11.8), (11.8, 14)):
        rail(k, trim, F, a, b, 19.8, 1.0, -0.4 if abs(a + b) < 28 else -1.4, 0.6)
    # The carriage porch: three arches wide, one deep, a terrace on it.
    P = facing(X + 6.6, 0, 1, 0)
    for s in (-5.6, 0, 5.6):
        k.arch(rust, P, s - 2.8 - (1.9 if s < 0 else 0), s + 2.8 + (1.9 if s > 0 else 0), 0, 7.6, s, 1.95, 4.4, None, 1.3, 12, (0.35, 0.18), None, True, trim)
        arched(k, lit, F, s, 0.1, 6.0, 1.7, 0.08, 10)
        hoop(k, trim, F, s, 4.3, 1.7, 0.4, 0, 0.25, 10)
    for y in (1.2, 2.2, 3.2, 4.2):
        for a, b in ((-10.3, -7.6), (-3.6, -2.0), (2.0, 3.6), (7.6, 10.3)):
            k.poly(lit, P(a, y, 0.03), P(b, y, 0.03), P(b, y + 0.07, 0.03), P(a, y + 0.07, 0.03))
    for e in (-1, 1):
        S = facing(X + 3.0, e * 10.3, 0, e)
        k.arch(rust, S, -3.6, 3.6, 0, 7.6, 0, 1.95, 4.4, None, 1.3, 12, (0.35, 0.18), None, True, trim)
        cornice(S, -3.6, 3.6, 7.6, 0.6, 0.7)
        rail(k, trim, S, -3.6, 3.6, 7.8, 1.1, -0.1, 0.7)
    cornice(P, -10.3, 10.3, 7.6, 0.6, 0.7)
    rail(k, trim, P, -10.3, 10.3, 7.8, 1.1, -0.1, 0.7)
    for s in (-10.0, -3.4, 3.4, 10.0):
        k.box(trim, (0.9, 1.4, 0.9), (s, 7.7, -0.1), P)
    k.poly(trim, (X, 7.8, -10.3), (X + 6.6, 7.8, -10.3), (X + 6.6, 7.8, 10.3), (X, 7.8, 10.3))
    k.poly(rust, (X, 6.9, -10.3), (X + 6.6, 6.9, -10.3), (X + 6.6, 6.9, 10.3), (X, 6.9, 10.3))
    for s, m in ((-1.4, ("sc_g", 0x2E7D4F)), (1.4, ("sc_b", 0x2B4C9B))):
        c = mat(m[0], m[1], 0.8)
        k.pipe(trim, [P(s, 8.6, 0), P(s, 11.6, 1.7)], 0.06, 4)
        for i, col in enumerate((c, trim, mat("sc_r", 0xB3262C, 0.8)) if s < 0 else (c,)):
            n = 3 if s < 0 else 1
            k.grid(col, [[P(s - 0.1 + 0.12 * math.sin(3 * u), mix(11.5, 9.2, u), mix(1.6, 0.6, 0) - 0.5 * (i + j) / n * 1.6 + 0.3 * u) for j in (0, 1)] for u in (0, 0.33, 0.66, 1)], angle=60)

    # ---- the house behind, the stage tower and the oval one, both plain stone.
    for e in (-1, 1):
        rows(facing(1.0, e * 19.2, 0, e), -48.0, 48.0)
    rows(facing(-48, 0, -1, 0), -19.2, 19.2)
    k.poly(roof, (-48, 19.5, -19.2), (X, 19.5, -19.2), (X, 19.5, 19.2), (-48, 19.5, 19.2))
    slated(k, roof, -14, 22, -14, 14, 19.5, 25.5, 6, "x")
    cube(k, new, -47, -15, -17.5, 17.5, 19.4, 38.0, 4.6)
    for name, P, half in onto(-47, -15, -17.5, 17.5):
        for y in spread(19.6, 38, 1.25):
            k.poly(seam, P(-half, y, 0.05), P(half, y, 0.05), P(half, y + 0.16, 0.05), P(-half, y + 0.16, 0.05))
        ledge(k, trim, P, -half, half, 37.4, 0.6, 0, 0.2)
    k.turned(new, [(9.6, 15.0), (9.6, 24), (9.6, 33.5), (0.1, 33.5)], 40, (-6, 0, 31), (1.75, 1.0), angle=25)
    for y in spread(18, 33.4, 1.25):
        k.turned(seam, [(9.66, y), (9.66, y + 0.16)], 40, (-6, 0, 31), (1.75, 1.0), angle=25)
    for a, b, c, d in ((-34, 38, 19.2, 46.5),):
        for name, P, half in onto(a, b, c, d):
            if name == "N":
                continue
            wall(k, rust, P, -half, half, 0, 6.6, 0, 4)
            wall(k, stone, P, -half, half, 6.6, 14.6, 0, 4)
            ledge(k, trim, P, -half, half, 6.4, 0.5, 0, 0.35)
            cornice(P, -half, half, 14.6, 0.7, 1.0)
            for s in spread(-half, half, 4.5):
                arched(k, dark, P, s, 0.4, 5.2, 1.2, 0.08, 8)
                pane(k, trim, dark, P, s, 8.2, 0.8, 3.0, 0.3, 0.02)
        k.poly(roof, (a, 14.8, c), (b, 14.8, c), (b, 14.8, d), (a, 14.8, d))
    return k.node("la-scala", 7, 0.46)


BUILD = {"galleria-milano": galleria, "la-scala": scala}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
