"""Munich's Theatinerkirche, Old Peter and Feldherrnhalle for City Drive, as europe.py.
  python europe_bavaria.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import ogive, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_vienna import urn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, lion, slated, statue, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail  # noqa: E402


def moulding(k, m, F, a, b, y, d=0.9, h=1.4, d0=0.0):
    k.cornice(m, F, a, b, [(d0, y - h), (d0 + 0.25, y - h), (d0 + 0.25, y - h * 0.55), (d0 + d * 0.5, y - h * 0.35), (d0 + d, y - h * 0.12), (d0 + d, y + 0.12), (d0, y + 0.35)])


# ------------------------------------------------------------------------ the Theatinerkirche
def theatiner():
    # x east over the Odeonsplatz, its front at 37; towers at z -21 and 21.5; the dome behind at ( -6.5, 1.5 ).
    k = Kit()
    wall_, trim, foot = mat("tk_wall", 0xDDB161, 0.92), mat("tk_trim", 0xE8C47E, 0.9), mat("tk_foot", 0xA9A296, 0.95)
    dark, face, hand = mat("tk_dark", 0x363B40, 0.4, 0.1), mat("tk_face", 0xDCE6EC, 0.5), mat("tk_hand", 0x3F6A94, 0.5)
    dome, green, white, door, slate = mat("tk_dome", 0x5B625F, 0.7, 0.2), mat("tk_green", 0x7C9C8B, 0.7), mat("tk_white", 0xD5CEBC, 0.85), mat("tk_door", 0x4E3A2C, 0.7), mat("tk_slate", 0x6A5B53, 0.9)

    def pilaster(F, s, y0, y1, w=1.15, d=0.42, d0=0.0):
        upright(k, trim, F, s, y0, y1 - 1.0, w, d0, d0 + d)
        k.box(trim, (w + 0.35, 1.0, d + 0.25), (s, y1 - 1.0, d0 + d / 2), F, 1.12)
        k.box(trim, (w + 0.3, 0.6, d + 0.2), (s, y0, d0 + d / 2), F)

    # ---- the front, up to the first great cornice at 20: three planes, the middle one foremost.
    F = facing(36.4, 0, 1, 0)
    for a, b, d in ((-26.2, -12.4, 0.0), (12.4, 26.2, 0.0), (-12.4, 12.4, 0.9)):
        wall(k, wall_, F, a, b, 3.0, 20.4, d, 3.6)
        wall(k, foot, F, a, b, 0, 3.0, d + 0.25, 3.6)
        k.poly(foot, F(a, 3.0, d + 0.25), F(b, 3.0, d + 0.25), F(b, 3.1, d), F(a, 3.1, d))
        moulding(k, trim, F, a, b, 17.6, 1.0, 1.7, d)
        moulding(k, trim, F, a, b, 20.6, 0.5, 0.8, d)
    for e in (-1, 1):
        S = facing(36.85, e * 12.4, 0, e)
        wall(k, wall_, S, -0.45, 0.45, 0, 20.4)
        for s in (12.9, 14.6, 20.0, 25.4):
            pilaster(F, e * s, 3.1, 16.0)
        for s in (3.9, 5.4, 10.0, 11.7):
            pilaster(F, e * s, 3.1, 16.0, 1.15, 0.5, 0.9)
        # A saint in his niche, a round relief, a small door, windows by the tower.
        arched(k, dark, F, e * 7.7, 4.6, 10.6, 1.25, 1.0, 10)
        hoop(k, trim, F, e * 7.7, 9.35, 1.25, 0.4, 0.9, 1.3, 10)
        statue(k, white, F(e * 7.7, 5.0, 1.5), 4.4, 0)
        k.box(trim, (2.6, 0.5, 1.2), (e * 7.7, 4.5, 1.3), F)
        k.poly(trim, *disc(F, 1.1, 0.1, e * 17.3, 13.4, 14))
        k.poly(wall_, *disc(F, 0.8, 0.2, e * 17.3, 13.4, 12))
        k.box(trim, (3.4, 0.4, 0.5), (e * 17.3, 10.6, 0.15), F)
        k.box(wall_, (2.6, 3.0, 0.3), (e * 17.3, 6.8, 0.05), F)
        for y in (5.0, 12.4):
            pane(k, trim, dark, F, e * 22.7, y, 0.95, 2.4, 0.35, 0.03)
        k.box(door, (1.9, 4.4, 0.2), (e * 17.3, 0, 0.3), F)
    k.box(trim, (6.2, 0.7, 1.4), (0, 9.4, 1.4), F)
    k.poly(trim, *[F(3.0 * math.cos(math.pi * j / 10), 10.1 + 1.5 * math.sin(math.pi * j / 10), 1.9) for j in range(11)])
    hoop(k, trim, F, 0, 10.1, 2.4, 0.6, 0.9, 2.2, 10)
    k.box(door, (3.8, 7.6, 0.3), (0, 0.4, 1.05), F)
    for s in (-2.5, 2.5):
        k.column(trim, F, s, 1.7, 0.4, 9.4, 0.45, 10)
    for i in range(3):
        k.box(foot, (9 - i, 0.16, 3 - i * 0.6), (0, 0.16 * i, 2.2), F)
    k.box(trim, (4.4, 2.6, 0.2), (0, 12.6, 0.95), F)

    # ---- the upper storey: 23 m wide, sweeping scrolls down to the towers, the pediment with the arms.
    U = facing(36.9, 0, 1, 0)
    wall(k, wall_, U, -10.8, 10.8, 20.4, 34.0, 0, 3.6)
    moulding(k, trim, U, -10.8, 10.8, 34.2, 1.0, 1.8)
    for s in (-10.0, -8.6, -4.8, -3.4, 3.4, 4.8, 8.6, 10.0):
        pilaster(U, s, 21.6, 32.6, 1.0, 0.45)
    pane(k, trim, dark, U, 0, 22.6, 1.5, 7.6, 0.5, 0.05)
    k.box(trim, (4.6, 0.5, 0.9), (0, 31.0, 0.2), U)
    for e in (-1, 1):
        arched(k, dark, U, e * 6.7, 23.6, 28.4, 1.0, 0.1, 9)
        hoop(k, trim, U, e * 6.7, 27.4, 1.0, 0.35, 0, 0.4, 9)
        statue(k, white, U(e * 6.7, 23.8, 0.5), 3.7, 0)
        k.box(trim, (2.2, 0.4, 0.9), (e * 6.7, 23.4, 0.35), U)
        k.box(trim, (2.6, 1.3, 0.25), (e * 6.7, 29.8, 0.05), U)
        curve = [(10.8 + 5.4 * (1 - math.sin(math.pi / 2 * i / 8)), 20.6 + 11.0 * (1 - math.cos(math.pi / 2 * i / 8))) for i in range(9)]
        k.grid(wall_, [[U(e * s, 20.5, -0.3) for s, y in curve], [U(e * s, y, -0.3) for s, y in curve]], angle=20)
        k.grid(trim, [[U(e * s, y, d) for s, y in curve] for d in (0.25, -1.4)] + [[U(e * (s - 0.15), y - 0.6, 0.25) for s, y in curve]][::-1], angle=30)
        for s in (13.6, 15.4):
            urn(k, dome, *U(e * s, 21.0, -0.4), 1.8)
        for s in (9.0, 10.6):
            urn(k, dome, *U(e * s, 34.5, 0.1), 2.2)
        pts = [(10.8, 34.3), (0, 40.2)]
        k.grid(trim, [[U(e * s, y + q, d) for s, y in pts] for q, d in ((-1.1, 0.4), (-0.2, 1.1), (0.25, 1.1), (0.4, -2.2))], angle=20)
    k.add(wall_, [U(-10.8, 34.3, 0.05), U(10.8, 34.3, 0.05), U(0, 40.2, 0.05)], [(0, 1, 2)])
    k.ball(white, 2.1, U(0, 35.2, 0.5), (0.4, 1.3, 1.0), 14, 8)
    for s, y, r in ((-2.5, 33.6, 1.0), (2.5, 33.6, 1.0), (-2.6, 35.4, 0.8), (2.6, 35.4, 0.8), (-2.0, 37.0, 0.8), (2.0, 37.0, 0.8), (-1.2, 32.3, 0.9), (1.2, 32.3, 0.9), (0, 38.4, 1.1)):
        k.ball(white, r, U(s, y, 0.5), (0.55, 1, 1.1), 7, 5)
    for a, m in ((0.75, dome), (0.5, white)):
        k.poly(m, *[U(math.cos(TAU * j / 12) * 1.5 * a, 35.2 + math.sin(TAU * j / 12) * 2.0 * a, 1.2 + (0.75 - a) * 0.3) for j in range(12)])
    k.turned(green, [(1.5, 40.0), (1.4, 41.4), (1.7, 41.6), (1.2, 42.6), (0.5, 43.3), (0.15, 44.0)], 12, (35.6, 0, 0))
    k.pipe(face, [(35.6, 44, 0), (35.6, 46.4, 0)], 0.1, 5)
    k.pipe(face, [(35.6, 45.5, -0.8), (35.6, 45.5, 0.8)], 0.1, 5)
    k.box(wall_, (21.6, 13.8, 3.0), (0, 20.4, -1.6), U)

    # ---- the towers: two storeys above the front, a crown of scrolls, a ribbed cap.
    for e in (-1, 1):
        cx, cz, R = 31.6, e * 21.3, 4.8
        for name, G, half in onto(cx - R, cx + R, cz - R, cz + R):
            if name == "E":
                wall(k, wall_, G, -half, half, 20.4, 48.6, 0, 3.2)
            else:
                wall(k, wall_, G, -half, half, 0, 48.6, 0, 3.2)
            for y, d in ((34.4, 0.8), (48.6, 1.0)):
                moulding(k, trim, G, -half - 0.3, half + 0.3, y, d, 1.5)
            ledge(k, trim, G, -half, half, 21.2, 0.6, 0, 0.35)
            for s in (-half + 0.55, half - 0.55, -half + 1.9, half - 1.9):
                pilaster(G, s, 21.8, 33.0, 0.95, 0.35)
                pilaster(G, s, 35.0, 47.0, 0.95, 0.35)
            for y in (23.4, 36.2):
                arched(k, trim, G, 0, y, y + 5.6, 1.35, 0.06, 10)
                arched(k, dark, G, 0, y + 0.3, y + 5.2, 0.95, 0.12, 10)
            clockface(k, face, trim, hand, G, 44.2, 1.75, 0.25)
        k.box(trim, (2 * R - 0.6, 1.2, 2 * R - 0.6), (cx, 48.8, cz))
        k.turned(wall_, [(3.1, 50.0), (3.1, 53.4), (3.1, 57.0)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        k.turned(trim, [(3.1, 56.6), (3.7, 57.2), (3.9, 57.8), (3.2, 58.2)], 8, (cx, 0, cz), turn=math.pi / 8, angle=30)
        for j in range(8):
            g = TAU * j / 8
            G = facing(cx + math.cos(g) * 2.86, cz + math.sin(g) * 2.86, math.cos(g), math.sin(g))
            arched(k, dark, G, 0, 51.0, 55.4, 0.72, 0.06, 8)
            hoop(k, trim, G, 0, 54.7, 0.72, 0.25, 0, 0.2, 8)
            g += TAU / 16
            G = facing(cx + math.cos(g) * 3.0, cz + math.sin(g) * 3.0, math.cos(g), math.sin(g))
            # A scroll, and its lead knobs.
            k.pipe(trim, [G(0, 57.0, 0.1), G(0, 55.2, 0.5), G(0, 53.2, 0.7), G(0, 51.4, 1.4), G(0, 50.2, 1.9)], 0.38, 5)
            k.ball(trim, 0.85, G(0, 50.7, 1.7), (0.6, 1, 1), 7, 5)
            for y, d, r in ((53.4, 1.1, 0.62), (55.8, 0.75, 0.5)):
                k.ball(dome, r, G(0, y, d), (1, 1, 1), 6, 4)
        k.turned(dome, [(3.1, 58.0), (3.3, 59.0), (3.1, 60.4), (2.3, 61.8), (1.0, 62.7), (0.5, 63.0), (0.6, 63.7), (0.15, 64.2)], 16, (cx, 0, cz), angle=40)
        k.ball(green, 0.5, (cx, 64.6, cz), (1, 1, 1), 8, 5)
        k.pipe(green, [(cx, 65, cz), (cx, 68, cz)], 0.1, 5)
        k.ball(green, 0.7, (cx + 0.4, 66.4, cz), (1.6, 0.6, 0.2), 6, 4)

    # ---- the nave, its chapels, the crossing and the round choir.
    for e in (-1, 1):
        S = facing(8, e * 8.6, 0, e)
        wall(k, wall_, S, -26, 27, 0, 29.0, 0, 4)
        moulding(k, trim, S, -26, 27, 29.0, 0.7, 1.2)
        for s in (4, 11, 18):
            arched(k, trim, S, e * -s if e < 0 else s, 19.6, 25.6, 1.7, 0.06, 9)
            arched(k, dark, S, e * -s if e < 0 else s, 20.0, 25.2, 1.35, 0.12, 9)
        x0, x1, z = 6.0, 28.0, 15.8
        S = facing(17, e * z, 0, e)
        wall(k, wall_, S, -11, 11, 0, 15.0, 0, 4)
        moulding(k, trim, S, -11, 11, 15.0, 0.6, 1.0)
        for s in (-7.4, 0, 7.4):
            arched(k, dark, S, s, 6.0, 11.6, 1.5, 0.08, 9)
            hoop(k, trim, S, s, 10.1, 1.5, 0.35, 0, 0.2, 9)
        k.poly(slate, (x0, 15.1, e * z), (x1, 15.1, e * z), (x1, 19.0, e * 8.6), (x0, 19.0, e * 8.6))
        T = facing(-6.5, e * 19.8, 0, e)
        # A transept's arm.
        wall(k, wall_, T, -11, 11, 0, 27.0, 0, 4)
        moulding(k, trim, T, -11, 11, 27.0, 0.7, 1.2)
        for s in (-9.8, -4.6, 4.6, 9.8):
            pilaster(T, s, 0.4, 25.4, 1.1, 0.4)
        arched(k, trim, T, 0, 12.4, 21.6, 2.3, 0.06, 10)
        arched(k, dark, T, 0, 12.8, 21.2, 1.9, 0.12, 10)
        for x, a in ((-17.5, -1), (4.5, 1)):
            W = facing(x, e * 14.2, a, 0)
            wall(k, wall_, W, -5.6, 5.6, 0, 27.0, 0, 4)
            moulding(k, trim, W, -5.6, 5.6, 27.0, 0.7, 1.2)
        slated(k, slate, -18, 5, min(e * 20.2, e * 6), max(e * 20.2, e * 6), 27.2, 33.4, 3.0, "z")
    slated(k, slate, -19, 35.5, -9.2, 9.2, 29.2, 35.0, 0, "x")
    rings = [(12.6, 0), (12.6, 9), (12.6, 18), (13.2, 18.6), (12.6, 19)]
    k.turned(wall_, rings, 28, (-24.5, 0, 0.0), angle=25)
    k.turned(slate, [(13.0, 18.9), (8.8, 22.4)], 28, (-24.5, 0, 0.0))
    k.turned(wall_, [(8.7, 21), (8.7, 28.2), (9.4, 28.9), (8.8, 29.3)], 28, (-20.0, 0, 0), angle=25)
    k.turned(slate, [(9.3, 29.2), (0.3, 35.0)], 28, (-20.0, 0, 0))

    # The dome.
    ox, oz = -6.5, 1.0
    k.turned(wall_, [(10.8, 27), (10.8, 31.5), (11.4, 31.9), (10.4, 32.5), (10.0, 32.7), (10.0, 37), (10.0, 42.0)], 32, (ox, 0, oz), angle=25)
    k.turned(trim, [(10.0, 41.6), (10.7, 42.3), (11.2, 42.9), (11.2, 43.3), (10.2, 43.7)], 32, (ox, 0, oz), angle=30)
    for j in range(8):
        g = TAU * j / 8 + TAU / 16
        G = facing(ox + math.cos(g) * 9.95, oz + math.sin(g) * 9.95, math.cos(g), math.sin(g))
        arched(k, trim, G, 0, 33.6, 40.6, 1.75, 0.12, 10)
        arched(k, dark, G, 0, 34.0, 40.2, 1.35, 0.2, 10)
        for a in (-0.2, 0.2):
            G = facing(ox + math.cos(g + a * 1.35) * 9.95, oz + math.sin(g + a * 1.35) * 9.95, math.cos(g + a * 1.35), math.sin(g + a * 1.35))
            pilaster(G, 0, 32.8, 41.6, 0.95, 0.5)
    shell = [(10.3 * math.cos(math.pi / 2 * t), 43.6 + 11.4 * math.sin(math.pi / 2 * t)) for t in (0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.8, 0.86)]
    k.turned(dome, shell, 32, (ox, 0, oz), angle=50)
    for j in range(16):
        g = TAU * j / 16
        k.pipe(green, [(ox + math.cos(g) * (r + 0.06), y, oz + math.sin(g) * (r + 0.06)) for r, y in shell], 0.2, 4, caps=False)
    k.turned(dome, [(2.6, 54.4), (2.9, 54.9), (2.0, 55.3), (2.0, 59.6), (2.6, 60.1), (2.4, 60.5), (2.0, 61.8), (0.9, 62.9), (0.4, 63.4), (0.5, 64.2), (0.1, 65)], 12, (ox, 0, oz), angle=30)
    for j in range(8):
        g = TAU * j / 8
        G = facing(ox + math.cos(g) * 2.0, oz + math.sin(g) * 2.0, math.cos(g), math.sin(g))
        arched(k, dark, G, 0, 55.8, 59.2, 0.45, 0.06, 6)
    k.pipe(green, [(ox, 65, oz), (ox, 68.4, oz)], 0.1, 5)
    k.pipe(green, [(ox, 67.2, oz - 0.8), (ox, 67.2, oz + 0.8)], 0.1, 5)
    return k.node("theatinerkirche", 7, 0.46)


# ------------------------------------------------------------------------ Old Peter
def old_peter():
    # x west: the tower's broad face ( z -7 to 6 ) stands in a block of old stone at 31 to 38; behind it the high red roof, the round choir at -41.
    k = Kit()
    plaster, trim, old = mat("ap_plaster", 0xD6CFBF, 0.95), mat("ap_trim", 0xE6E1D4, 0.92), mat("ap_old", 0xBDB4A1, 0.96)
    tile, green, dark = mat("ap_tile", 0xA5503A, 0.92), mat("ap_green", 0x74A08F, 0.7), mat("ap_dark", 0x2F3236, 0.45, 0.1)
    face, gold, iron, white = mat("ap_face", 0xE9E6DB, 0.6), mat("ap_gold", 0xD2A03C, 0.35, 0.8), mat("ap_iron", 0x34383B, 0.6, 0.4), mat("ap_white", 0xF1EDE2, 0.85)
    # The old west block, its shoulders sloped up to the shaft.
    x0, x1, z0, z1 = 30.6, 38.0, -14.0, 12.6
    for name, F, half in onto(x0, x1, z0, z1):
        wall(k, old, F, -half, half, 0, 33.0, 0, 3.7)
        ledge(k, trim, F, -half, half, 13.0, 0.5, 0, 0.3)
        ledge(k, trim, F, -half, half, 24.0, 0.5, 0, 0.3)
        ledge(k, trim, F, -half, half, 32.6, 0.6, 0, 0.5)
    for a, b, c in ((z0, -7.3, 1), (z1, 6.0, -1)):
        k.grid(old, [[(x, 33.0, a), (x, 40.6, b), (x, 33.0, b)] for x in (x0, x1)], angle=20)
        k.poly(old, (x0, 33.0, a), (x0, 40.6, b), (x0, 33.0, b))
        k.poly(old, (x1, 33.0, a), (x1, 40.6, b), (x1, 33.0, b))
        k.grid(green, [[(x0 - 0.3, 33.2, a - c * 0.4), (x1 + 0.3, 33.2, a - c * 0.4)], [(x0 - 0.3, 41.0, b), (x1 + 0.3, 41.0, b)]], angle=20)
    F = facing(38.0, -0.65, 1, 0)
    for y0, y1, h, d, m in ((3, 31, 4.6, 0.06, trim), (3, 30.2, 4.0, 0.14, old)):
        k.poly(m, *ogive(F, 0, y0, y1, h, d))
    k.poly(dark, *disc(F, 1.7, 0.22, 0, 15.8, 16))
    hoop(k, trim, F, 0, 15.8, 1.7, 0.4, 0.1, 0.4, 14)
    arched(k, dark, F, 0, 21.4, 26.0, 0.9, 0.22, 8)
    arched(k, trim, F, 0, 0, 7.6, 2.5, 0.2, 10)
    arched(k, dark, F, 0, 0.2, 7.0, 1.9, 0.28, 10)
    for s in (-9.6, 9.6):
        for y in (5.0, 16.4, 26.6):
            arched(k, dark, F, s, y, y + 3.0, 0.6, 0.08, 7)
        # A little green-roofed porch either side of the door.
    for s in (-5.6, 5.6):
        k.box(old, (3.2, 9.0, 3.0), (s, 0, 1.4), F)
        k.turned(green, [(2.5, 9.0), (1.0, 11.4), (0.05, 14.2)], 4, F(s, 0, 1.4), turn=math.pi / 4, angle=20)
        arched(k, dark, F, s, 3.0, 6.4, 0.6, 2.95, 7)
    # The shaft.
    a0, a1, b0, b1 = 31.0, 37.6, -7.2, 5.9
    for name, F, half in onto(a0, a1, b0, b1):
        wall(k, plaster, F, -half, half, 33.0, 62.0, 0, 3.3)
        for e in (-1, 1):
            upright(k, trim, F, e * (half - 0.55), 41.0, 61.0, 1.1, 0, 0.18)
        ledge(k, trim, F, -half, half, 51.6, 0.5, 0, 0.35)
        for s in ((-3.3, 3.3) if half > 5 else (0,)):
            clockface(k, dark, white, gold, F, 46.4, 2.55, 0.25, s) if half > 5 else clockface(k, dark, white, gold, F, 46.4, 2.4, 0.25, s)
            for q in ((-0.95, 0.95) if half > 5 else (-1.25, 1.25)):
                k.poly(trim, *ogive(F, s + q, 52.8, 58.2, 0.95, 0.08))
                k.poly(dark, *ogive(F, s + q, 53.0, 57.7, 0.65, 0.16))
        n = max(2, round(half * 1.2))
        for i in range(n):
            s = mix(-half + 1.4, half - 1.4, i / (n - 1))
            hoop(k, trim, F, s, 59.6, 0.42, 0.22, 0, 0.2, 5)
        k.cornice(trim, F, -half, half, [(0, 60.6), (0.4, 60.9), (0.4, 61.3), (1.1, 61.9), (1.1, 62.2), (0, 62.3)])
        rail(k, iron, F, -half - 1.0, half + 1.0, 62.2, 1.25, 1.0, 0.45)
    cx, cz = (a0 + a1) / 2, (b0 + b1) / 2
    X, Z = (a1 - a0) / 2, (b1 - b0) / 2
    k.poly(trim, (a0 - 1, 62.2, b0 - 1), (a1 + 1, 62.2, b0 - 1), (a1 + 1, 62.2, b1 + 1), (a0 - 1, 62.2, b1 + 1))

    # The green helmet: a storey of clocks, bent in to an open lantern, a needle, a golden ball and a double cross.
    def skin(m, rows, angle=20):
        # Eight-cornered rings: ( half along x, half along z, how much of a corner is cut, y ).
        k.grid(m, [[(cx + a * p, y, cz + b * q) for a, b, p, q in ((1, 1, u, v - c), (1, 1, u - c, v), (-1, 1, u - c, v), (-1, 1, u, v - c), (-1, -1, u, v - c), (-1, -1, u - c, v), (1, -1, u - c, v), (1, -1, u, v - c))] for u, v, c, y in rows], True, angle)

    skin(trim, [(X - 0.3, Z - 0.3, 0.4, 62.2), (X - 0.3, Z - 0.3, 0.4, 64.4)])
    skin(green, [(X + 0.1, Z + 0.1, 0.6, 64.4), (X + 0.1, Z + 0.1, 0.6, 64.8), (X - 0.4, Z - 0.7, 0.9, 65.4), (X - 0.6, Z - 1.4, 1.0, 68.6), (X - 0.7, Z - 2.6, 1.2, 70.6), (X - 0.7, Z - 3.1, 1.3, 71.2)])
    for name, F, half in onto(a0 + 0.55, a1 - 0.55, b0 + 1.0, b1 - 1.0):
        for s in ((-2.4, 2.4) if half > 4 else (0,)):
            clockface(k, dark, white, gold, F, 67.4, 1.75, 0.35, s)
            hoop(k, green, F, s, 67.4, 1.95, 0.35, -0.6, 0.5, 12)
    skin(green, [(2.5, 3.2, 1.2, 71.1), (2.5, 3.2, 1.2, 71.9), (2.3, 3.0, 1.1, 72.0)])
    for a in (-1, 1):
        for b in (-1, 1):
            for p, q in ((1.9, 1.7), (1.0, 2.6)):
                k.box(green, (0.55, 4.4, 0.55), (cx + a * p, 71.6, cz + b * q))
    k.box(dark, (2.2, 4.0, 3.0), (cx, 71.6, cz))
    skin(green, [(2.3, 3.0, 1.1, 75.8), (2.9, 3.6, 1.2, 76.2), (2.6, 3.3, 1.2, 76.8), (1.3, 1.7, 0.7, 78.2), (1.0, 1.2, 0.5, 79.0), (0.75, 0.85, 0.3, 82), (0.3, 0.32, 0.1, 88.4)])
    k.ball(gold, 0.85, (cx, 88.9, cz), (1, 1, 1), 12, 8)
    k.pipe(gold, [(cx, 89.6, cz), (cx, 93.2, cz)], 0.13, 5)
    for y, w in ((91.0, 1.2), (92.2, 0.8)):
        k.pipe(gold, [(cx, y, cz - w), (cx, y, cz + w)], 0.12, 5)

    # ---- the church: aisles, a high nave under a steep red roof, a choir of three round bays.
    for e in (-1, 1):
        S = facing(4.6, e * 15.0, 0, e)
        wall(k, plaster, S, -26, 26, 0, 13.4, 0, 3.8)
        k.cornice(trim, S, -26, 26, [(0, 12.4), (0.3, 12.6), (0.7, 13.2), (0.7, 13.6), (0, 13.8)])
        ledge(k, trim, S, -26, 26, 1.6, 0.4, 0, 0.25)
        for s in spread(-26, 26, 6.5):
            arched(k, trim, S, s, 3.4, 10.8, 1.6, 0.06, 9)
            arched(k, dark, S, s, 3.8, 10.4, 1.25, 0.14, 9)
        for s in [mix(-26, 26, i / 8) for i in range(9)]:
            upright(k, trim, S, max(-25.4, min(25.4, s)), 2.0, 12.4, 1.1, 0, 0.35)
        k.poly(tile, (-21.4, 13.7, e * 15.6), (30.6, 13.7, e * 15.6), (30.6, 18.6, e * 8.4), (-21.4, 18.6, e * 8.4))
        S = facing(2, e * 8.4, 0, e)
        wall(k, plaster, S, -30, 29, 13, 25.0, 0, 4)
        k.cornice(trim, S, -30, 29, [(0, 24.0), (0.3, 24.2), (0.7, 24.8), (0.7, 25.2), (0, 25.4)])
        for s in spread(-24, 29, 6.5):
            arched(k, trim, S, s, 18.8, 23.4, 1.3, 0.06, 8)
            arched(k, dark, S, s, 19.1, 23.0, 1.0, 0.14, 8)
        # The apses, small green caps on their stair turrets.
        k.turned(plaster, [(6.6, 0), (6.6, 6), (6.6, 12.6), (7.2, 13.3), (6.6, 13.7)], 20, (-24.0, 0, e * 9.6), angle=25)
        k.turned(tile, [(7.2, 13.6), (0.2, 19.0)], 20, (-24.0, 0, e * 9.6))
        k.turned(plaster, [(2.0, 0), (2.0, 10), (2.0, 21), (2.4, 21.4), (2.0, 21.8)], 10, (-31.0, 0, e * 8.2), angle=30)
        k.turned(green, [(2.3, 21.7), (2.4, 22.8), (1.6, 24.2), (0.5, 25), (0.5, 26), (0.05, 27.6)], 10, (-31.0, 0, e * 8.2), angle=40)
        for g in (0.35, 0.9, 1.45):
            G = facing(-24.0 - math.cos(g) * 6.6, e * (9.6 + math.sin(g) * 6.6), -math.cos(g), e * math.sin(g))
            arched(k, dark, G, 0, 4.0, 10.4, 1.05, 0.1, 8)
            hoop(k, trim, G, 0, 9.35, 1.05, 0.3, 0, 0.25, 8)
    k.turned(plaster, [(8.8, 0), (8.8, 8), (8.8, 16), (8.8, 24.4), (9.5, 25.0), (8.8, 25.4)], 26, (-31.6, 0, 0), angle=25)
    for g in (-1.1, -0.55, 0, 0.55, 1.1):
        G = facing(-31.6 - math.cos(g) * 8.8, math.sin(g) * 8.8, -math.cos(g), math.sin(g))
        for y, h in ((4.0, 8.4), (16.4, 6.0)):
            arched(k, trim, G, 0, y - 0.3, y + h + 0.35, 1.55, 0.12, 9)
            arched(k, dark, G, 0, y, y + h, 1.2, 0.22, 9)
    k.turned(tile, [(9.5, 25.3), (0.2, 37.2)], 26, (-31.6, 0, 0))
    slated(k, tile, -31.6, 31, -9.1, 9.1, 25.2, 37.2, 0, "x")
    for x in (-16, -4, 8, 20):
        for e in (-1, 1):
            H = facing(x, e * 5.9, 0, e)
            k.box(tile, (1.8, 1.8, 2.6), (0, 28.2, 0), H)
            k.poly(dark, H(-0.6, 28.5, 1.35), H(0.6, 28.5, 1.35), H(0.6, 29.6, 1.35), H(-0.6, 29.6, 1.35))
    return k.node("old-peter", 7, 0.46)


# ------------------------------------------------------------------------ the Feldherrnhalle
def feldherrnhalle():
    # x north over the square: three great arches ( 34.5 m wide, 13 deep, 20 high ), open at its sides too; steps up the middle, a lion on either hand.
    k = Kit()
    stone, trim, back = mat("fh_stone", 0xCFC6B2, 0.95), mat("fh_trim", 0xDCD4C2, 0.92), mat("fh_back", 0xB3A995, 0.96)
    bronze, dark, white = mat("fh_bronze", 0x4F7466, 0.6, 0.3), mat("fh_dark", 0x3A3B3C, 0.6), mat("fh_white", 0xD9D3C6, 0.8)
    X, Z, B = 6.4, 17.25, 2.6
    F = facing(X, 0, 1, 0)
    # The platform, open in the middle for the steps.
    for a, b in ((-Z, -5.4), (5.4, Z)):
        wall(k, stone, F, a, b, 0, B, 0.4, 3)
        ledge(k, trim, F, a, b, B - 0.35, 0.4, 0.3, 0.7)
        ledge(k, trim, F, a, b, 0, 0.5, 0.3, 0.7)
        k.poly(stone, F(a, B, 0.7), F(b, B, 0.7), F(b, B, -1.5), F(a, B, -1.5))
    k.poly(stone, (-X, B, -Z), (X - 1, B, -Z), (X - 1, B, Z), (-X, B, Z))
    for i in range(13):
        d = 3.2 - i * 0.4
        k.box(trim, (10.8, 0.2, 0.42), (0, 0.2 * i, d - 0.2), F)
    k.box(trim, (10.8, B, 0.2), (0, 0, -1.9), F)
    for e in (-1, 1):
        k.box(trim, (1.9, 2.5, 5.0), (e * 6.4, 0, 1.6), F)
        lion(k, white, F(e * 6.4, 2.5, 1.7), 0, 4.4)
    step = 11.0
    for i in range(3):
        s = (i - 1) * step
        k.arch(stone, F, s - step / 2 - (0.75 if i == 0 else 0), s + step / 2 + (0.75 if i == 2 else 0), B, 17.4, s, 4.45, 10.2, None, 1.7, 18, (0.75, 0.25), None, True, trim)
    for e in (-1, 1):
        S = facing(0, e * Z, 0, e)
        k.arch(stone, S, -X, X, B, 17.4, 0, 4.45, 10.2, None, 1.7, 18, (0.75, 0.25), None, True, trim)
        wall(k, stone, S, -X, X, 0, B, 0, 3)
    W = facing(-X, 0, -1, 0)
    wall(k, stone, W, -Z, Z, 0, 20.2, 0, 4)
    I = facing(-X + 0.6, 0, 1, 0)
    wall(k, back, I, -Z + 0.5, Z - 0.5, B, 17.2, 0, 3.6)
    # Clustered piers, their leafy tops.
    for s in (-Z + 1.0, -step / 2, step / 2, Z - 1.0):
        for q, d in ((-0.62, -0.1), (0.62, -0.1), (0, 0.28), (-0.62, -1.5), (0.62, -1.5)):
            p = F(s + q, 0, d)
            k.turned(trim, [(0.62, B), (0.62, B + 0.5), (0.42, B + 0.9), (0.42, 9.0), (0.46, 9.1), (0.42, 9.3), (0.66, 10.3), (0.7, 10.6), (0.4, 10.7)], 8, (p[0], 0, p[2]), angle=35)
    # Vaults: ribs from corner to corner, a pale web over them.
    for i in range(3):
        c = (i - 1) * step
        for a in (-1, 1):
            k.pipe(trim, [(math.cos(math.pi * j / 10) * (X - 0.6), 9.8 + math.sin(math.pi * j / 10) * 6.2, c + a * math.cos(math.pi * j / 10) * 4.9) for j in range(11)], 0.22, 5, caps=False)
        n = 8
        web = lambda u, v: 9.9 + 6.6 * max(math.sqrt(max(0, 1 - u * u)), math.sqrt(max(0, 1 - v * v)))  # noqa: E731
        k.grid(back, [[(mix(-X, X, p / n), min(16.9, web(2 * p / n - 1, 2 * q / n - 1)), c + mix(-5.4, 5.4, q / n)) for p in range(n + 1)] for q in range(n + 1)], angle=60)
    # Over the arches: round shields, brackets, a parapet with trophies at its corners.
    for name, G, half in onto(-X, X, -Z, Z):
        if name == "W":
            continue
        ledge(k, trim, G, -half, half, 16.9, 0.45, 0, 0.35)
        n = round(half * 2 / 0.95)
        for i in range(n + 1):
            s = mix(-half + 0.25, half - 0.25, i / n)
            k.add(trim, [G(s - 0.2, 17.6, 0), G(s + 0.2, 17.6, 0), G(s + 0.2, 18.6, 0.6), G(s - 0.2, 18.6, 0.6), G(s - 0.2, 18.6, 0), G(s + 0.2, 18.6, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
        wall(k, stone, G, -half - 0.6, half + 0.6, 18.6, 19.6, 0.6, 4)
        k.cornice(trim, G, -half - 0.6, half + 0.6, [(0.6, 19.5), (1.1, 19.9), (1.1, 20.1), (0.4, 20.2)])
        for s in spread(-half, half, 1.15):
            k.box(stone, (0.7, 1.0, 0.35), (s, 20.1, 0.5), G)
        wall(k, stone, G, -half, half, 17.2, 18.7, 0, 4)
        for s in ((-step / 2, step / 2) if half > 8 else ()):
            k.poly(trim, *disc(G, 1.05, 0.1, s, 14.4, 14))
            k.poly(dark, *disc(G, 0.72, 0.18, s, 14.4, 12))
            k.ball(trim, 0.42, G(s, 14.4, 0.2), (0.5, 1.2, 1), 6, 4)
    k.poly(back, (-X, 19.7, -Z), (X, 19.7, -Z), (X, 19.7, Z), (-X, 19.7, Z))
    for x in (-X, X):
        for z in (-Z, Z):
            k.box(trim, (1.6, 1.5, 1.6), (x, 20.1, z))
            urn(k, trim, x, 21.6, z, 2.3)
    # Two generals and, between them, the army's group of bronze.
    for s, h in ((-step, 4.6), (step, 4.6)):
        k.box(trim, (2.4, 2.7, 2.2), (s, B, -8.6), F)
        statue(k, bronze, F(s, B + 2.7, -8.6), h, 0)
    k.box(trim, (6.2, 2.4, 2.6), (0, B, -9.2), F)
    for s, h, turn in ((-1.3, 4.0, 0.3), (0.7, 5.0, -0.2)):
        statue(k, bronze, F(s, B + 2.4, -9.0), h, turn)
    k.pipe(bronze, [F(1.7, B + 3.4, -8.8), F(2.6, B + 9.4, -8.8)], 0.09, 5)
    k.grid(bronze, [[F(2.3, B + 7.4, -8.8), F(2.6, B + 9.4, -8.8)], [F(1.2, B + 7.2, -9.0), F(1.4, B + 9.0, -9.0)], [F(0.7, B + 6.9, -8.7), F(0.8, B + 8.6, -8.7)]], angle=60)
    return k.node("feldherrnhalle", 7, 0.46)


BUILD = {"theatinerkirche": theatiner, "old-peter": old_peter, "feldherrnhalle": feldherrnhalle}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
