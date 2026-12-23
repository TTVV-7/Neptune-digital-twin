"""Milan's castle and the Luxembourg palace in Paris for City Drive, as europe.py.
  python europe_forts.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_crowns import lancet  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import spread  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


def gabled(k, m, wall_, x0, x1, z0, z1, eave, ridge, along="z", over=0.7, hip=0.0):
    """A long pitched roof over an oblong, its ends walls ( or hipped, so far in )."""
    if along == "z":
        P, a, b, w, c = (lambda s, y, q: (q, y, s)), z0, z1, (x1 - x0) / 2, (x0 + x1) / 2
    else:
        P, a, b, w, c = (lambda s, y, q: (s, y, q)), x0, x1, (z1 - z0) / 2, (z0 + z1) / 2
    low = eave - over * (ridge - eave) / w
    for q in (-1, 1):
        k.poly(m, P(a - over, low, c + q * (w + over)), P(b + over, low, c + q * (w + over)), P(b - hip, ridge, c), P(a + hip, ridge, c))
    for e, h in ((a, hip), (b, -hip)):
        k.poly(m if hip else wall_, P(e - (over if e == a else -over) * (1 if hip else 0), low if hip else eave, c - w - (over if hip else 0)), P(e - (over if e == a else -over) * (1 if hip else 0), low if hip else eave, c + w + (over if hip else 0)), P(e + h, ridge, c))


# ------------------------------------------------------------------------ Milan: the Sforzas' castle
def castello_sforzesco():
    # x towards the city ( the great gate's side ), z to the right of one looking out of it; 0 the square's ground.
    k = Kit()
    brick, trim, stone = mat("sf_brick", 0x9E6350, 0.93), mat("sf_trim", 0xB98267, 0.9), mat("sf_stone", 0x8B877E, 0.92)
    tile, dark, pale = mat("sf_tile", 0x9A5A40, 0.88), mat("sf_dark", 0x2D2A29, 0.6), mat("sf_pale", 0xCDBE9F, 0.93)
    marble, lawn, gold = mat("sf_marble", 0xD9D4C8, 0.85), mat("sf_lawn", 0x6D8A46, 0.98), mat("sf_gold", 0xC79B3B, 0.4, 0.7)

    def swallow(F, s, y, w=0.72, h=2.0, d=0.7, deep=0.6):
        """A battlement with a swallow's tail."""
        pts = [(-w, 0), (w, 0), (w, h), (0, h * 0.66), (-w, h)]
        for q in (d, d - deep):
            k.poly(brick, *[F(s + a, y + b, q) for a, b in pts])
        k.grid(brick, [[F(s + a, y + b, q) for a, b in pts] for q in (d, d - deep)], True, 20)

    def crown(F, a, b, y, back=2.4, up=1.7):
        """Brackets, the walk they carry, the battlements, and the tiled roof just behind them."""
        n = max(1, round((b - a) / 1.5))
        for i in range(n + 1):
            k.box(trim, (0.42, 1.5, 0.9), (mix(a, b, i / n), y, 0.35), F)
        k.box(brick, (b - a + 0.5, 1.6, 1.2), ((a + b) / 2, y + 1.4, 0.3), F)
        k.box(trim, (b - a + 0.6, 0.22, 1.34), ((a + b) / 2, y + 1.3, 0.3), F)
        m = max(1, round((b - a) / 2.5))
        for i in range(m):
            swallow(F, mix(a, b, (i + 0.5) / m), y + 3.0, d=0.9)
        if back:
            k.poly(tile, F(a, y + 4.4, 0.1), F(b, y + 4.4, 0.1), F(b, y + 4.4 + up, -back), F(a, y + 4.4 + up, -back))
            k.poly(dark, F(a, y + 3.0, -0.9), F(b, y + 3.0, -0.9), F(b, y + 4.7, -0.9), F(a, y + 4.7, -0.9))

    def foot(F, a, b, h=2.6, out=0.9):
        k.poly(stone, F(a, 0, out), F(b, 0, out), F(b, h, 0.06), F(a, h, 0.06))
        k.box(trim, (b - a, 0.3, 0.3), ((a + b) / 2, h, 0.08), F)

    def windows(F, a, b, y, h, step=9.0, w=1.05):
        """Pointed pairs under terracotta hoods."""
        for s in spread(a, b, step):
            lancet(k, dark, trim, F, s, y, y + h, w, 0.42, 0, 1.25, 2)

    def holes(F, a, b, y, step=7.0):
        for s in spread(a, b, step):
            k.poly(dark, F(s - 0.35, y, 0.04), F(s + 0.35, y, 0.04), F(s + 0.35, y + 1.1, 0.04), F(s - 0.35, y + 1.1, 0.04))

    H = 15.0
    # The wall to the city, either side of the gate tower.
    for a, b in ((-77, -5.4), (17.8, 92)):
        F = facing(91, (a + b) / 2, 1, 0)
        w = (b - a) / 2
        block(k, brick, 83.6, 91, a, b, H + 3)
        foot(F, -w, w)
        crown(F, -w, w, H)
        windows(F, -w + 7, w - 7, 7.6, 4.6, 12.5, 1.25)
        holes(F, -w + 3, w - 3, 4.3, 9.0)
        # (Its inner side: a lower, plastered house along it, an arcade below.)
        x0 = 73.5
        block(k, pale, x0, 84, a + 2, b - 3, 12.5)
        gabled(k, tile, brick, x0, 88.5, a + 2, b - 3, 12.5, 19.0)
        G = facing(x0, (a + b) / 2, -1, 0)
        for s in spread(-w + 5, w - 5, 5.2):
            bowed(k, dark, trim, G, s, 0.3, 4.6, 1.5, 0.3, False, 8)
            pane(k, trim, dark, G, s, 7.2, 1.3, 2.4, 0.28)
    # The long walls at the sides, a gate in each.
    for z, side, inner, end in ((100, 1, 93, 80.5), (-87, -1, -80.5, 80.5)):
        F = facing(0, z, 0, side)
        at = lambda x: x * -side  # noqa: E731
        a, b = sorted((at(-23.0), at(end)))
        gate = sorted((at(30), at(44)))
        lo, hi = min(z, inner), max(z, inner)
        for p, q in ((a, gate[0]), (gate[1], b)):
            xs = sorted((p * -side, q * -side))
            block(k, brick, xs[0], xs[1], lo, hi, H + 3)
            foot(F, p, q)
            crown(F, p, q, H, 3.6, 2.2)
            windows(F, p + 5, q - 5, 7.6, 4.2, 12.0, 1.1)
            G = facing(0, inner, 0, -side)
            k.poly(tile, G(-q, H + 3.4, 0.5), G(-p, H + 3.4, 0.5), G(-p, H + 6.6, -3.6), G(-q, H + 6.6, -3.6))
            k.box(trim, (q - p, 0.5, 0.5), (-(p + q) / 2, H + 2.7, 0.2), G)
            holes(G, -q + 4, -p - 4, 9, 6.0)
        # The gate: a tower a little forward of the wall, a round arch right through it.
        xs = sorted((gate[0] * -side, gate[1] * -side))
        g0, g1 = gate
        for E, p, q in ((off(F, 1.4), g0, g1), (off(facing(0, inner, 0, -side), 0.6), -g1, -g0)):
            k.arch(brick, E, p, q, 0, H + 5, (p + q) / 2, 2.3, 4.0, None, 5.0, 10, (0.6, 0.2), None, False, stone)
            crown(E, p, q, H + 2, 5.0, 3.4)
            holes(E, p + 3, q - 3, 11.5, 4.0)
            k.box(marble, (2.2, 2.6, 0.25), ((p + q) / 2, 8.6, 0.1), E)
        for x in xs:
            k.poly(brick, (x, 0, lo - 1.2), (x, 0, hi + 1.2), (x, H + 5, hi + 1.2), (x, H + 5, lo - 1.2))
    # The house along the south-western wall, inside.
    block(k, pale, -3, 80, 84, 93.2, 12)
    gabled(k, tile, pale, -3, 80, 84, 97, 12, 17.6, "x")
    for s in spread(-38, 38, 5.2):
        G = facing(38.5, 84, 0, -1)
        bowed(k, dark, trim, G, s, 0.3, 4.4, 1.4, 0.3, False, 8)
        pane(k, trim, dark, G, s, 7.0, 1.2, 2.3, 0.28)

    # The two round towers: cut to diamond points, a crown of brick on brackets, a low roof.
    for z in (-85.8, 99.4):
        x, r = 90.6, 10.2
        k.turned(stone, [(r + 1.5, 0), (r + 0.5, 3.4), (r + 0.55, 3.8), (r, 4.0)], 40, (x, 0, z), angle=30)
        nu, nv, y0, y1 = 48, 14, 4.0, 20.5
        for j in range(nv):
            for i in range(nu):
                a0, a1 = TAU * (i + 0.5 * (j % 2)) / nu, TAU * (i + 1 + 0.5 * (j % 2)) / nu
                if math.cos((a0 + a1) / 2) < -0.75:
                    continue
                b0, b1 = mix(y0, y1, j / nv), mix(y0, y1, (j + 1) / nv)
                ring = [(x + math.cos(a) * r, y, z + math.sin(a) * r) for a, y in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))]
                m = (a0 + a1) / 2
                k.add(stone, ring + [(x + math.cos(m) * (r + 0.42), (b0 + b1) / 2, z + math.sin(m) * (r + 0.42))], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 10)
        k.turned(stone, [(r, 20.5), (r + 0.35, 20.7), (r + 0.35, 21.3), (r, 21.5)], 40, (x, 0, z), angle=30)
        k.turned(brick, [(r, 21.5), (r, 24.0), (r + 1.5, 24.0), (r + 1.5, 28.4), (r + 1.1, 28.6)], 40, (x, 0, z), angle=30)
        for i in range(36):
            G = around(TAU * (i + 0.5) / 36, r, 0, x, z)
            k.box(trim, (0.55, 1.9, 1.3), (0, 22.2, 0.6), G)
            k.poly(dark, G(-0.42, 25.8, 1.56), G(0.42, 25.8, 1.56), G(0.42, 27.7, 1.56), G(-0.42, 27.7, 1.56))
        k.turned(trim, [(r + 1.5, 24.9), (r + 1.75, 25.0), (r + 1.75, 25.25), (r + 1.5, 25.35)], 40, (x, 0, z), angle=30)
        k.turned(tile, [(r + 2.0, 28.3), (r - 3.5, 31.0), (0.1, 31.8)], 40, (x, 0, z), angle=30)
        # The dukes' arms, on the side the city sees.
        for q in (-0.5, 0.5) if z < 0 else (0.5, -0.5):
            G = around(q if abs(q) < 0.6 else 0, r + 0.5, 0, x, z)
            if q == (-0.5 if z < 0 else 0.5):
                k.box(marble, (3.2, 4.2, 0.4), (0, 14.2, 0), G)
                k.box(stone, (2.4, 3.2, 0.2), (0, 14.7, 0.2), G)
        for i, y in ((-1, 8.0), (1, 9.0), (0, 6.6)):
            G = around(i * 0.62, r + 0.42, 0, x, z)
            k.poly(dark, G(-0.6, y, 0.05), G(0.6, y, 0.05), G(0.6, y + 1.7, 0.05), G(-0.6, y + 1.7, 0.05))

    # The gate tower ( Filarete's ): a great block with an arch through it, a smaller one on that, a lantern, a cupola.
    cx, cz, X, Z = 82.4, 6.2, 9.4, 12.0
    for F, w, open_ in ((facing(cx + X, cz, 1, 0), Z, 1), (facing(cx - X, cz, -1, 0), Z, 1), (facing(cx, cz + Z, 0, 1), X, 0), (facing(cx, cz - Z, 0, -1), X, 0)):
        if open_:
            k.arch(brick, F, -w, w, 0, 26, 0, 2.7, 5.2, None, 2 * X / 2, 12, (0.7, 0.3), None, False, stone)
            k.poly(stone, F(-w, 0, 0.5), F(-3.6, 0, 0.5), F(-3.6, 2.4, 0.05), F(-w, 2.4, 0.05))
            k.poly(stone, F(3.6, 0, 0.5), F(w, 0, 0.5), F(w, 2.4, 0.05), F(3.6, 2.4, 0.05))
        else:
            k.poly(brick, F(-w, 0, 0), F(w, 0, 0), F(w, 26, 0), F(-w, 26, 0))
        for s in (-w * 0.62, w * 0.62):
            lancet(k, dark, trim, F, s, 11.0, 15.4, 1.15, 0.42, 0, 1.25, 2)
            pane(k, trim, dark, F, s, 19.4, 1.2, 1.8, 0.3)
        crown(F, -w - 0.2, w + 0.2, 24.6, 4.6, 5.0)
    F = facing(cx + X, cz, 1, 0)
    k.box(marble, (5.4, 3.6, 0.35), (0, 10.4, 0.1), F)
    k.box(stone, (4.8, 3.0, 0.1), (0, 10.7, 0.3), F)
    for s, h in ((-1.4, 1.5), (-0.4, 2.2), (0.6, 2.4), (1.5, 1.7)):
        k.ball(marble, 0.5, F(s, 10.9 + h / 2, 0.36), (0.35, h, 1.1), 8, 6)
    # (The saint's niche over it, the painted arms either side.)
    k.box(marble, (2.6, 0.4, 0.8), (0, 15.6, 0.2), F)
    bowed(k, dark, marble, F, 0, 16.0, 20.4, 1.0, 0.35, False, 8)
    statue(k, marble, (cx + X + 0.4, 16.0, cz), 3.0, 0, triangles=160)
    for s in (-3.6, 3.6):
        k.poly(marble, F(s - 0.9, 18.6, 0.12), F(s + 0.9, 18.6, 0.12), F(s + 0.9, 17.2, 0.12), F(s, 16.0, 0.12), F(s - 0.9, 17.2, 0.12))
        k.poly(mat("sf_blue", 0x3F6488, 0.8), F(s - 0.6, 18.3, 0.16), F(s + 0.6, 18.3, 0.16), F(s + 0.6, 17.3, 0.16), F(s, 16.5, 0.16), F(s - 0.6, 17.3, 0.16))
    k.poly(tile, (cx - 5.2, 34.2, cz - 7.6), (cx + 5.2, 34.2, cz - 7.6), (cx + 5.2, 34.2, cz + 7.6), (cx - 5.2, 34.2, cz + 7.6))
    # The second block, with the clock.
    for F, w in ((facing(cx + 4.8, cz, 1, 0), 5.4), (facing(cx - 4.8, cz, -1, 0), 5.4), (facing(cx, cz + 5.4, 0, 1), 4.8), (facing(cx, cz - 5.4, 0, -1), 4.8)):
        k.poly(brick, F(-w, 29, 0), F(w, 29, 0), F(w, 46.5, 0), F(-w, 46.5, 0))
        for s in (-w * 0.55, w * 0.55):
            lancet(k, dark, trim, F, s, 35.6, 38.6, 0.7, 0.3, 0, 1.25, 1)
        k.poly(marble, *disc(F, 2.3, 0.1, 0, 41.8, 24))
        for i in range(16):
            a, b = TAU * i / 16, TAU * (i + 0.5) / 16
            k.poly(gold, *[F(math.sin(q) * r, 41.8 + math.cos(q) * r, 0.16) for q, r in ((a - 0.1, 1.0), (a, 2.2), (a + 0.1, 1.0))])
        clockface(k, gold, trim, dark, F, 41.8, 1.1, 0.2)
        crown(F, -w - 0.2, w + 0.2, 45.2, 2.2, 1.8)
    k.poly(tile, (cx - 3, 51.4, cz - 3.4), (cx + 3, 51.4, cz - 3.4), (cx + 3, 51.4, cz + 3.4), (cx - 3, 51.4, cz + 3.4))
    # The lantern: arches on four sides, a cupola, a smaller lantern on that.
    for F, w in ((facing(cx + 2.7, cz, 1, 0), 2.7), (facing(cx - 2.7, cz, -1, 0), 2.7), (facing(cx, cz + 2.7, 0, 1), 2.7), (facing(cx, cz - 2.7, 0, -1), 2.7)):
        k.arch(brick, F, -w, w, 50, 59.4, 0, 1.25, 55.6, 52.4, 0.7, 10, (0.35, 0.14), dark)
        k.box(trim, (2 * w + 0.9, 0.5, 0.9), (0, 59.2, 0.1), F)
    k.turned(brick, [(2.9, 59.7), (2.9, 61.6), (3.2, 61.7), (3.2, 62.0), (2.9, 62.1)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
    k.turned(stone, [(2.95, 62.0), (2.75, 63.2), (2.2, 64.3), (1.3, 65.1), (0.85, 65.4)], 16, (cx, 0, cz), angle=40)
    k.turned(brick, [(0.85, 65.3), (0.85, 67.2), (1.1, 67.3), (0.75, 68.0), (0.25, 68.7), (0.08, 70.4)], 8, (cx, 0, cz), angle=30)
    k.ball(gold, 0.28, (cx, 70.2, cz), segs=8, rings=6)

    # Behind: the dukes' court and the Rocchetta, ranges round two courts, a square tower on each back corner.
    def range_(x0, x1, z0, z1, along, faces, eave=16.5, ridge=21.5, m=brick):
        block(k, m, x0, x1, z0, z1, eave)
        gabled(k, tile, m, x0, x1, z0, z1, eave, ridge, along)
        for (ax, az), kind in faces:
            F = facing(x1 if ax > 0 else x0 if ax < 0 else (x0 + x1) / 2, z1 if az > 0 else z0 if az < 0 else (z0 + z1) / 2, ax, az)
            w = ((z1 - z0) if ax else (x1 - x0)) / 2
            if kind == "out":
                foot(F, -w, w)
                crown(F, -w, w, eave - 3.4, 0)
                windows(F, -w + 5, w - 5, 7.0, 4.4, 10.0, 1.15)
            else:
                windows(F, -w + 4, w - 4, 8.6, 3.8, 6.5, 1.0)
                for s in spread(-w + 3, w - 3, 5.0):
                    if kind == "arcade":
                        bowed(k, dark, trim, F, s, 0.2, 5.2, 1.85, 0.3, False, 8)
                    else:
                        bowed(k, dark, trim, F, s, 1.6, 4.4, 0.8, 0.26, False, 8)

    range_(-96, -80, -68, -15, "z", (((-1, 0), "out"), ((1, 0), "arcade")))
    range_(-96, -80, 28, 80, "z", (((-1, 0), "out"), ((1, 0), "in")))
    range_(-78, -26, -87, -73, "x", (((0, -1), "out"), ((0, 1), "in")))
    range_(-76, -23, 87, 100, "x", (((0, 1), "out"), ((0, -1), "arcade")))
    range_(-80, -36, 27, 39, "x", (((0, -1), "in"), ((0, 1), "arcade")))
    range_(-36, -23, 35, 87, "z", (((1, 0), "out"), ((-1, 0), "arcade")))
    range_(-41, -26, -74, -1, "z", (((1, 0), "out"), ((-1, 0), "in")))
    # The way through them, in line with the great gate: a gate tower to the court, the wall behind with its own.
    for x0, x1, z0, z1, h in ((-41, -15, -1, 15, 19), (-96, -88.5, -15, 28, 15)):
        for ax, x in ((1, x1), (-1, x0)):
            F = facing(x, (z0 + z1) / 2, ax, 0)
            w = (z1 - z0) / 2
            mid = (7 - (z0 + z1) / 2) * ax
            k.arch(brick, F, -w, w, 0, h, mid, 2.4, 4.6, None, (x1 - x0) / 2, 10, (0.6, 0.24), None, False, stone)
            crown(F, -w, w, h - 3.4, 3.0 if x1 - x0 < 10 else 6.0, 2.0)
            for s in spread(-w + 3, w - 3, 8.0):
                lancet(k, dark, trim, F, s, 9.0, 12.4, 0.95, 0.4, 0, 1.25, 2)
        for z in (z0, z1):
            k.poly(brick, (x0, 0, z), (x1, 0, z), (x1, h, z), (x0, h, z))
        k.poly(tile, (x0, h + 0.8, z0), (x1, h + 0.8, z0), (x1, h + 0.8, z1), (x0, h + 0.8, z1))
    for (x0, x1, z0, z1, h) in ((-99.4, -76, -90.6, -67, 28), (-99.4, -76, 79.4, 103, 28), (-29.6, -21, 24, 34.6, 36)):
        block(k, brick, x0, x1, z0, z1, h)
        for F, w in ((facing(x1, (z0 + z1) / 2, 1, 0), (z1 - z0) / 2), (facing(x0, (z0 + z1) / 2, -1, 0), (z1 - z0) / 2), (facing((x0 + x1) / 2, z1, 0, 1), (x1 - x0) / 2), (facing((x0 + x1) / 2, z0, 0, -1), (x1 - x0) / 2)):
            foot(F, -w, w)
            crown(F, -w - 0.2, w + 0.2, h - 3.0, 0)
            for y in (8.0, 16.5) if h < 30 else (12.0, 20.0, 27.0):
                windows(F, -w + 3, w - 3, y, 4.0 if h < 30 else 3.0, 8.0, 1.05 if h < 30 else 0.7)
        q = 5.5 if h < 30 else 2.6
        k.add(tile, [(x0 + 0.4, h + 1.4, z0 + 0.4), (x1 - 0.4, h + 1.4, z0 + 0.4), (x1 - 0.4, h + 1.4, z1 - 0.4), (x0 + 0.4, h + 1.4, z1 - 0.4), ((x0 + x1) / 2, h + 1.4 + q, (z0 + z1) / 2)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 20)
    # Lawns in the great court, the paths left between them.
    for x0, x1 in ((-10, 26), (33, 66)):
        for z0, z1 in ((-70, -10), (22, 76)):
            k.box(stone, (x1 - x0 + 0.8, 0.12, z1 - z0 + 0.8), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
            k.box(lawn, (x1 - x0, 0.2, z1 - z0), ((x0 + x1) / 2, 0, (z0 + z1) / 2))
    return k.node("castello-sforzesco", 8.0, 0.45, 12)


# ------------------------------------------------------------------------ Paris: the Luxembourg palace
def luxembourg():
    # x away from the garden ( towards the street, where the domed gate is ), z to the right.
    k = Kit()
    stone, band, slate = mat("lx_stone", 0xD6C7A4, 0.92), mat("lx_band", 0xC2B28E, 0.93), mat("lx_slate", 0x4B535E, 0.6, 0.1)
    dark, frame_, lead = mat("lx_dark", 0x2F3438, 0.3, 0.2), mat("lx_frame", 0xE6DDC6, 0.85), mat("lx_lead", 0x7B848C, 0.5, 0.3)
    gold, iron = mat("lx_gold", 0xC9A24A, 0.4, 0.7), mat("lx_iron", 0x23282B, 0.5, 0.4)
    EAVE, ONE, TWO = 17.0, 6.2, 12.0

    def storeys(F, w, tops=(ONE, TWO, EAVE), bays=None, step=4.9, blind=False, plain=False):
        """A wall in bands of cut stone: arched windows below, tall ones over, pilasters in pairs between."""
        n = bays or max(1, round(2 * w / step))
        y0 = 0.0
        for i, y1 in enumerate(tops):
            k.box(stone, (2 * w + 0.7, 0.34, 0.7), (0, y1 - 0.34, 0.14), F)
            k.box(stone, (2 * w + 0.4, 0.3, 0.4), (0, y1 - 1.0, 0.08), F)
            for j in range(n + 1):
                s = mix(-w + 0.5, w - 0.5, j / n)
                for q in ((-0.62, 0.62) if 0 < j < n else ((0.1,) if j == 0 else (-0.1,))):
                    strip(F, stone, s + q, 0.66, y0, y1 - 1.0, 0.24)
                    for r in range(0 if plain else 3 if i == 0 else 2):
                        strip(F, band, s + q, 0.8, y0 + 0.9 + r * 1.35, y0 + 1.32 + r * 1.35, 0.3)
            if not blind:
                for j in range(n):
                    s = mix(-w + 0.5, w - 0.5, (j + 0.5) / n)
                    if i == 0:
                        bowed(k, dark, frame_, F, s, 0.9, 4.6, 0.95, 0.26, not plain, 6)
                    else:
                        h = min(3.3, y1 - y0 - 2.2)
                        pane(k, frame_, dark, F, s, y0 + 0.8, 1.5, h, 0.24)
                        if i == 1:
                            k.add(frame_, [F(s - 1.2, y0 + h + 1.1, 0.4), F(s + 1.2, y0 + h + 1.1, 0.4), F(s, y0 + h + 1.8, 0.4), F(s - 1.2, y0 + h + 1.1, 0), F(s + 1.2, y0 + h + 1.1, 0), F(s, y0 + h + 1.8, 0)], [(0, 1, 2), (0, 2, 5, 3), (1, 2, 5, 4)], 20)
            y0 = y1

    def strip(F, m, s, w, y0, y1, d):
        """Something flat standing out from a wall: its face and its two sides."""
        k.grid(m, [[F(s - w / 2, y, 0), F(s - w / 2, y, d), F(s + w / 2, y, d), F(s + w / 2, y, 0)] for y in (y0, y1)], angle=20)
        k.poly(m, F(s - w / 2, y1, 0), F(s - w / 2, y1, d), F(s + w / 2, y1, d), F(s + w / 2, y1, 0))

    def balusters(F, w, y):
        k.box(stone, (2 * w, 0.26, 0.4), (0, y + 0.95, -0.1), F)
        for s in spread(-w + 0.4, w - 0.4, 1.25):
            strip(F, stone, s, 0.4, y, y + 0.95, 0.1)

    def slates(x0, x1, z0, z1, y, h, q, stacks=(), lights=()):
        """A steep hipped roof, its top cut flat; chimneys ( x, z ); round-topped lights ( frame, where, up )."""
        a, b = [(x0 - 0.4, z0 - 0.4), (x1 + 0.4, z0 - 0.4), (x1 + 0.4, z1 + 0.4), (x0 - 0.4, z1 + 0.4)], [(x0 + q, z0 + q), (x1 - q, z0 + q), (x1 - q, z1 - q), (x0 + q, z1 - q)]
        k.grid(slate, [[(x, y, z) for x, z in a], [(x, y + h, z) for x, z in b]], True, 20)
        k.poly(slate, *[(x, y + h, z) for x, z in b])
        k.band(lead, b, [(0.2, y + h - 0.1), (0.3, y + h + 0.3), (-0.2, y + h + 0.3)])
        for x, z in stacks:
            k.box(stone, (1.5, h * 0.75 + 4.2, 3.2), (x, y + h * 0.25, z))
            k.box(band, (1.9, 0.5, 3.6), (x, y + h + 2.8, z))
            for d in (-1.0, 0, 1.0):
                k.box(band, (0.6, 0.9, 0.6), (x, y + h + 4.4, z + d))

    def body(x0, x1, z0, z1, h, faces, **kw):
        block(k, stone, x0, x1, z0, z1, h)
        for ax, az in faces:
            F = facing(x1 if ax > 0 else x0 if ax < 0 else (x0 + x1) / 2, z1 if az > 0 else z0 if az < 0 else (z0 + z1) / 2, ax, az)
            storeys(F, ((z1 - z0) if ax else (x1 - x0)) / 2, plain=ax == 0 or (ax > 0 and x1 < 0), **kw)

    def dome(x, z, y, r, h, lantern=True):
        k.turned(stone, [(r + 0.1, y), (r + 0.1, y + 1.7), (r + 0.5, y + 1.9), (r + 0.5, y + 2.3), (r, y + 2.4)], 24, (x, 0, z), angle=30)
        rows = []
        for j in range(8):
            a = math.pi / 2 * j / 7.6
            rows.append([(x + math.cos(TAU * i / 32) * r * math.cos(a) * (1.02 if i % 4 == 0 else 0.98), y + 2.4 + h * math.sin(a), z + math.sin(TAU * i / 32) * r * math.cos(a) * (1.02 if i % 4 == 0 else 0.98)) for i in range(32)])
        k.grid(slate, rows, True, 40)
        t = y + 2.4 + h
        k.turned(stone, [(r * 0.28, t - 0.5), (r * 0.28, t + 0.3), (r * 0.2, t + 0.4)], 12, (x, 0, z), angle=30)
        for i in range(8):
            G = around(TAU * i / 8, r * 0.19, 0, x, z)
            k.box(stone, (0.22, 1.9, 0.22), (0, t + 0.3, 0), G)
        k.turned(lead, [(r * 0.3, t + 2.1), (r * 0.28, t + 2.4), (r * 0.16, t + 3.1), (0.12, t + 3.6), (0.05, t + 5.4)], 12, (x, 0, z), angle=40)

    HIGH = 21.0
    tall = dict(tops=(ONE, TWO, EAVE, HIGH), step=5.0)
    # Six pavilions, and the ranges between them: the garden's side, the middle, the court's.
    for z0, z1, out in ((-30, -10, -1), (38.5, 58.5, 1)):
        body(-75, -54, z0, z1, HIGH, ((-1, 0), (0, out), (0, -out), (1, 0)), **tall)
        slates(-75, -54, z0, z1, HIGH, 9.0, 6.0, ((-64.5, z0 + 2.4), (-64.5, z1 - 2.4)))
        for x0, x1 in ((-43, -23), (-13.5, 6.5)):
            body(x0, x1, z0, z1, HIGH, ((0, out), (1, 0), (0, -out)) if x0 > -20 else ((0, out),), **tall)
            slates(x0, x1, z0, z1, HIGH, 9.0, 6.0, ((x0 + 10, z0 + 2.4), (x0 + 10, z1 - 2.4)))
        a, b = (-26.0, -11.0) if out < 0 else (39.0, 54.0)
        for x0, x1 in ((-54, -43), (-23, -13.5)):
            body(x0, x1, a, b, EAVE, ((0, out),))
            slates(x0, x1 , a, b, EAVE, 7.0, 4.5)
        # The wing along the court, two storeys and a terrace; the pavilion at the street.
        c, d = (-25.0, -11.0) if out < 0 else (43.5, 54.0)
        body(6.5, 60, c, d, TWO, ((0, out), (0, -out)), tops=(ONE, TWO))
        for q, az in ((d, 1), (c, -1)):
            balusters(facing(33, q, 0, az), 26.5, TWO)
        e, f = (-30, -15) if out < 0 else (44.3, 59)
        body(59, 74, e, f, HIGH - 1, ((1, 0), (-1, 0), (0, out), (0, -out)), tops=(ONE, TWO, EAVE, HIGH - 1), step=5.0)
        slates(59, 74, e, f, HIGH - 1, 8.6, 4.6, ((66.5, e + 2.2), (66.5, f - 2.2)))
    body(-62.5, -26, -10.5, 39, EAVE, ((-1, 0),), step=5.4)
    slates(-62.5, -26, -10.5, 39, EAVE, 5.5, 7.0)
    body(-27, -12, -11, 39.5, EAVE, ((1, 0),), step=5.0)
    slates(-27, -12, -11, 39.5, EAVE, 8.0, 5.0, ((-20, 0), (-20, 29)))
    F = facing(-62.5, 14.25, -1, 0)
    balusters(off(F, 0.2), 24.4, EAVE)

    # The garden front's middle: columns in pairs, the clock among its figures, a square dome.
    F = facing(-67, 14.25, -1, 0)
    block(k, stone, -67, -56, 8, 20.5, 20.5)
    storeys(F, 6.25, tops=(ONE, TWO, 18.4), bays=1)
    for sgn in (-1, 1):
        for q in (2.7, 5.0):
            for y0, y1 in ((0.5, ONE - 0.6), (ONE + 0.2, TWO - 0.6)):
                k.column(frame_, F, sgn * q, 0.9, y0, y1, 0.42, 10)
            k.box(stone, (1.3, 0.5, 1.6), (sgn * q, 0, 0.8), F)
        for y in (ONE - 0.6, TWO - 0.6):
            k.box(stone, (4.2, 0.7, 1.7), (sgn * 3.8, y, 0.7), F)
        statue(k, frame_, tuple(F(sgn * 3.9, TWO + 0.2, 1.0)), 3.2, math.pi, triangles=140)
    k.box(stone, (14.0, 0.6, 1.4), (0, 18.4, 0.3), F)
    k.box(frame_, (5.4, 4.0, 0.7), (0, 18.9, 0.2), F)
    k.add(frame_, [F(-3.6, 22.9, 0.6), F(3.6, 22.9, 0.6), F(0, 25.0, 0.6), F(-3.6, 22.9, -0.6), F(3.6, 22.9, -0.6), F(0, 25.0, -0.6)], [(0, 1, 2), (0, 2, 5, 3), (1, 2, 5, 4), (3, 4, 5), (0, 1, 4, 3)], 20)
    clockface(k, frame_, gold, iron, F, 20.9, 1.35, 0.6)
    for sgn in (-1, 1):
        statue(k, frame_, tuple(F(sgn * 3.5, 19.0, 0.6)), 2.9, math.pi, triangles=120)
    # (The square dome, four sides bowed to a small lantern.)
    rows = []
    for j in range(9):
        a = math.pi / 2 * j / 8.6
        w, y = 6.4 * math.cos(a) ** 0.8, 20.5 + 7.2 * math.sin(a)
        rows.append([(-61.5 - w * 0.86, y, 14.25 - w), (-61.5 + w * 0.86, y, 14.25 - w), (-61.5 + w * 0.86, y, 14.25 + w), (-61.5 - w * 0.86, y, 14.25 + w)])
    k.grid(slate, rows, True, 30)
    k.turned(stone, [(1.0, 27.2), (1.0, 28.2), (0.75, 28.3), (0.75, 30.0), (1.0, 30.1), (0.9, 30.6), (0.1, 31.8)], 8, (-61.5, 0, 14.25), angle=30)
    k.pipe(iron, [(-61.5, 31.5, 14.25), (-61.5, 36.0, 14.25)], 0.07, 5)
    for i, c in enumerate((0x2A4A9A, 0xF0F0EC, 0xC8303A)):
        m = mat(f"lx_flag{i}", c, 0.8)
        k.poly(m, (-61.5, 34.1, 14.25 + i * 0.95), (-61.5, 35.9, 14.25 + i * 0.95), (-61.5, 35.9, 15.2 + i * 0.95), (-61.5, 34.1, 15.2 + i * 0.95))
    # The middle of the court's front, with its own.
    F = facing(-11, 14.25, 1, 0)
    block(k, stone, -24, -11, 7.6, 20.9, 20.5)
    storeys(F, 6.65, tops=(ONE, TWO, 18.4), bays=3)
    k.add(frame_, [F(-6.4, 20.5, 0.4), F(6.4, 20.5, 0.4), F(0, 24.2, 0.4), F(-6.4, 20.5, -1), F(6.4, 20.5, -1), F(0, 24.2, -1)], [(0, 1, 2), (0, 2, 5, 3), (1, 2, 5, 4), (3, 4, 5)], 20)

    # The street's side: a low arcaded screen under a terrace, the round domed gate in its middle.
    for a, b in ((-15, 9.0), (20.5, 44.3)):
        w, c = (b - a) / 2, (a + b) / 2
        block(k, stone, 60, 70, a, b, 7.4)
        for ax, x in ((1, 70), (-1, 60)):
            storeys(facing(x, c, ax, 0), w, tops=(7.4,), step=4.8)
            balusters(facing(x, c, ax, 0), w, 7.4)
    for ax, x in ((1, 72.0), (-1, 58.5)):
        F = facing(x, 14.75, ax, 0)
        k.arch(stone, F, -5.75, 5.75, 0, 7.4, 0, 2.0, 3.8, None, 6.8, 10, (0.5, 0.2), None, False, band)
        for s in (-5.0, -3.0, 3.0, 5.0):
            k.column(frame_, F, s, 0.7, 0.4, 6.6, 0.45, 10)
            k.box(stone, (1.2, 0.4, 1.4), (s, 0, 0.6), F)
        k.box(stone, (12.6, 0.9, 1.9), (0, 6.6, 0.5), F)
        balusters(off(F, 1.2), 5.8, 7.5)
    for z in (9.0, 20.5):
        k.poly(stone, (58.5, 0, z), (72, 0, z), (72, 7.4, z), (58.5, 7.4, z))
    k.poly(stone, (58.5, 7.4, 9), (72, 7.4, 9), (72, 7.4, 20.5), (58.5, 7.4, 20.5))
    x, z, r = 65.2, 14.75, 4.9
    k.turned(stone, [(r, 7.4), (r, 15.6), (r + 0.5, 15.8), (r + 0.5, 16.4), (r, 16.5)], 24, (x, 0, z), angle=30)
    for i in range(8):
        G = around(TAU * i / 8, r * 0.985, 0, x, z)
        bowed(k, dark, frame_, G, 0, 8.6, 13.6, 0.95, 0.24, True, 8)
        G = around(TAU * (i + 0.5) / 8, r, 0, x, z)
        for q in (-0.55, 0.55):
            k.column(frame_, G, q, 0.35, 7.6, 15.6, 0.32, 8)
        statue(k, frame_, (x + math.cos(TAU * (i + 0.5) / 8) * (r + 0.3), 16.4, z + math.sin(TAU * (i + 0.5) / 8) * (r + 0.3)), 2.2, TAU * (i + 0.5) / 8, triangles=90)
    dome(x, z, 16.5, 4.5, 4.4)
    return k.node("luxembourg", 7.0, 0.5, 12)


BUILD = {"castello-sforzesco": castello_sforzesco, "luxembourg": luxembourg}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
