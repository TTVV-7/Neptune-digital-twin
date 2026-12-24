"""More that a city is known by for City Drive, as europe.py: Madrid's Cibeles Palace, Wawel Cathedral on its hill over Kraków, Warsaw's Royal
Castle and the king's column before it, Rosenborg in Copenhagen.
  python europe_towers.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_north import dormer, fence  # noqa: E402,F401
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, slated  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, statue  # noqa: E402
from rome import flat, giant, window  # noqa: E402


def edges(ring):
    """A ground plan's walls, each as ( its frame, half its length )."""
    turn = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
    for a, b in zip(ring, ring[1:] + ring[:1]):
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        dx, dz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        nx, nz = (dz, -dx) if turn > 0 else (-dz, dx)
        yield facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz), long / 2


def pinnacle(k, m, x, y, z, h, r=0.42):
    k.turned(m, [(r, 0), (r, h * 0.42), (r * 1.5, h * 0.46), (r * 1.3, h * 0.54), (r * 0.8, h * 0.6), (0.05, h)], 6, (x, y, z), angle=40)


# ------------------------------------------------------------------------ Madrid: the Cibeles Palace
def cibeles():
    # +x looks over the Plaza de Cibeles and its fountain. White stone, a hollow front between two towers, the great one behind.
    k = Kit()
    stone, trim, dark = mat("cb_stone", 0xD9D2C4, 0.9), mat("cb_trim", 0xE8E2D6, 0.88), mat("cb_dark", 0x2B3034, 0.35, 0.2)
    slate, glass, base = mat("cb_slate", 0x6A6F74, 0.8, 0.1), mat("cb_glass", 0x9FB3BA, 0.3, 0.2), mat("cb_base", 0xB7AFA1, 0.94)
    face = mat("cb_face", 0xF2EFE6, 0.6)
    H, zc = 26.0, 2.3
    ring = [(29.4, zc - 24), (29.4, zc + 24), (35.6, zc + 26), (41.4, zc + 36.6), (36.2, zc + 42.6), (7, zc + 77), (1.5, zc + 83.6), (-3, zc + 86), (-15.5, zc + 72), (-22, 66), (-88.5, -12), (5, zc - 81.6),
            (12.5, zc - 78.6), (16.4, zc - 71.6), (35.4, zc - 43.4), (40.2, zc - 36.8), (35.4, zc - 27)]
    k.poly(slate, *[(x, H - 0.4, z) for x, z in ring])
    k.poly(slate, *[(x, H - 0.3, z) for x, z in ring[::-1]])
    for i, (F, half) in enumerate(edges(ring)):
        k.poly(stone, F(-half, -1.5, 0), F(half, -1.5, 0), F(half, H + 1.0, 0), F(-half, H + 1.0, 0))
        k.poly(stone, F(-half, H - 0.5, -0.7), F(half, H - 0.5, -0.7), F(half, H + 1.0, -0.7), F(-half, H + 1.0, -0.7))
        k.poly(trim, F(-half, H + 1.0, 0), F(half, H + 1.0, 0), F(half, H + 1.0, -0.7), F(-half, H + 1.0, -0.7))
        k.box(base, (2 * half + 0.3, 3.4, 0.36), (0, -1.5, 0.1), F)
        for y, d in ((9.4, 0.5), (18.0, 0.45), (H - 1.4, 1.0)):
            k.cornice(trim, F, -half - 0.2, half + 0.2, [(0, y - 0.7), (d * 0.6, y - 0.3), (d, y), (d, y + 0.4), (0, y + 0.6)], False)
        back = 9 <= i <= 10
        if half < 2.5:
            continue
        for s in spread(-half + 0.7, half - 0.7, 6.4 if back else 5.2):
            if back:
                for y, h in ((2.6, 4.6), (11.0, 4.6), (19.6, 3.2)):
                    k.poly(dark, F(s - 1.0, y, 0.06), F(s + 1.0, y, 0.06), F(s + 1.0, y + h, 0.06), F(s - 1.0, y + h, 0.06))
                continue
            bowed(k, dark, trim, off(F, 0.03), s, 2.6, 8.2, 1.25, 0.3)
            for q in (-0.85, 0.85):
                bowed(k, dark, trim, off(F, 0.03), s + q, 11.0, 16.4, 0.62, 0.22, False, 5)
            k.box(trim, (3.6, 0.3, 0.7), (s, 10.3, 0.3), F)
            for q in (-1.25, 0, 1.25):
                bowed(k, dark, trim, off(F, 0.03), s + q, 19.4, 22.8, 0.45, 0.16, False, 4)
        n = max(1, round(2 * half / 5.2))
        for j in range(n + 1):
            s = mix(-half + 0.5, half - 0.5, j / n)
            if not back:
                flat(k, trim, F, s, 1.9, H - 2.1, 0.85, 0.42)
            p = F(s, H + 1.0, -0.35)
            pinnacle(k, trim, p[0], p[1], p[2], 3.0)
    # The middle of the front: a stair, three great arched doors, five tall lights over a balcony, a round gable with the city's arms.
    F = facing(29.4, zc, 1, 0)
    for i in range(6):
        k.box(base, (21 + (5 - i) * 0.7, 0.2, 2.2 + (5 - i) * 0.4), (0, i * 0.18 - 0.05, 1.1 + (5 - i) * 0.2), F)
    k.box(stone, (19, H + 1.2, 1.6), (0, 0, 0.6), F)
    G = off(F, 1.4)
    for s, w, y in ((0, 2.6, 7.6), (-6.4, 1.7, 6.2), (6.4, 1.7, 6.2)):
        bowed(k, dark, trim, off(G, 0.05), s, 1.1, y + w * 0.5, w, 0.55, True, 12)
    k.box(trim, (19.6, 0.5, 2.0), (0, 9.6, 0.9), G)
    fence(k, trim, off(G, 1.7), -9.6, 9.6, 10.1, 1.0, 0, 0.7)
    for s in (-7.2, -3.6, 0, 3.6, 7.2):
        bowed(k, dark, trim, off(G, 0.05), s, 11.2, 18.6, 1.15, 0.4)
        bowed(k, dark, trim, off(G, 0.05), s, 20.2, 23.4, 0.9, 0.25)
    for s in (-9.0, -5.4, -1.8, 1.8, 5.4, 9.0):
        flat(k, trim, G, s, 1.9, H, 0.8, 0.5)
        p = G(s, H + 1.0, 0)
        pinnacle(k, trim, p[0], p[1], p[2], 4.2, 0.5)
    k.box(stone, (9.6, 3.6, 1.4), (0, H + 1.0, -0.5), G)
    k.poly(trim, *[G(math.cos(math.pi * i / 12) * 5.0, H + 4.4 + math.sin(math.pi * i / 12) * 3.2, 0.2) for i in range(13)])
    k.grid(trim, [[G(math.cos(math.pi * i / 12) * 5.0, H + 4.4 + math.sin(math.pi * i / 12) * 3.2, d) for i in range(13)] for d in (0.2, -1.2)], angle=50)
    k.ball(stone, 1.4, G(0, H + 5.6, 0.3), (0.4, 1.0, 0.8), 10, 6)
    k.poly(stone, *[G(math.cos(math.pi * i / 12) * -5.0, H + 4.4 + math.sin(math.pi * i / 12) * 3.2, -1.2) for i in range(13)])

    def crown(x, z, r, y, n, tall):
        """What each tower ends in: a gallery with a ring of pinnacles, a smaller lantern inside it."""
        k.turned(trim, [(r, y - 1.0), (r + 0.9, y), (r + 0.9, y + 0.5), (r + 0.6, y + 0.6), (r + 0.6, y + 1.7), (r + 0.3, y + 1.7), (r + 0.3, y + 0.4)], n, (x, 0, z), turn=TAU / n / 2, angle=20)
        for i in range(n):
            a = TAU * (i + 0.5) / n
            pinnacle(k, trim, x + math.cos(a) * (r + 0.5), y + 0.4, z + math.sin(a) * (r + 0.5), tall, 0.45)

    # The two towers either side of it, round-cornered, open at the top.
    for e in (-1, 1):
        x, z = 31.6, zc + e * 27.6
        k.turned(stone, [(5.4, -1), (5.4, 31.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for y, d in ((9.4, 0.5), (18.0, 0.45), (26.0, 0.8), (31.0, 0.6)):
            k.turned(trim, [(5.4, y - 0.7), (5.4 + d, y), (5.4 + d, y + 0.4), (5.4, y + 0.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            Q = around(TAU * i / 8, 5.4 * math.cos(TAU / 16) + 0.03, 0, x, z)
            bowed(k, dark, trim, Q, 0, 2.8, 7.8, 0.85, 0.25, False, 5)
            bowed(k, dark, trim, Q, 0, 11.0, 16.4, 0.8, 0.25, False, 5)
            bowed(k, dark, trim, Q, 0, 19.4, 24.0, 0.7, 0.2, False, 5)
            bowed(k, dark, trim, Q, 0, 27.4, 30.0, 0.6, 0.2, False, 4)
        crown(x, z, 5.4, 31.6, 8, 3.4)
        k.turned(stone, [(3.7, 31.6), (3.7, 38.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            Q = around(TAU * i / 8, 3.7 * math.cos(TAU / 16) + 0.03, 0, x, z)
            bowed(k, dark, trim, Q, 0, 33.0, 37.4, 0.75, 0.22, False, 5)
        crown(x, z, 3.7, 39.2, 8, 4.6)
        k.turned(slate, [(3.4, 39.4), (2.2, 40.8), (0.1, 41.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        # The corner pavilions beyond them stand a storey higher than the wings.
        for px, pz, r, top_ in ((37.4, zc + e * 36.4, 5.0, 31.4), (3.0 if e > 0 else 9.5, zc + (80.6 if e > 0 else -76.4), 5.2, 32.0)):
            k.turned(stone, [(r, H - 1), (r, top_)], 8, (px, 0, pz), turn=TAU / 16, angle=20)
            for i in range(8):
                Q = around(TAU * i / 8, r * math.cos(TAU / 16) + 0.03, 0, px, pz)
                bowed(k, dark, trim, Q, 0, H + 1.4, top_ - 1.2, 0.8, 0.22, False, 5)
            crown(px, pz, r, top_ + 0.4, 8, 3.6)
            k.turned(slate, [(r, top_ + 0.4), (r * 0.5, top_ + 2.2), (0.1, top_ + 2.6)], 8, (px, 0, pz), turn=TAU / 16, angle=20)
    # The glass roof of the court that's now a hall, the halls behind it.
    k.grid(glass, [[(mix(-30, 4, i / 8), H + 0.2 + 5.0 * math.sin(math.pi * i / 8), z) for i in range(9)] for z in (-24, 30)], angle=50)
    for z in (-24, 30):
        k.poly(glass, *[(mix(-30, 4, i / 8), H + 0.2 + 5.0 * math.sin(math.pi * i / 8), z) for i in range(9)])
    slated(k, slate, -70, -34, -22, 26, H, H + 6, 8, "z")
    # The great tower.
    x, z = 13.0, zc
    block(k, stone, x - 9.5, x + 9.5, z - 9.5, z + 9.5, 34.0, H - 1)
    for name, Q, half in onto(x - 9.5, x + 9.5, z - 9.5, z + 9.5):
        k.cornice(trim, Q, -half - 0.6, half + 0.6, [(0, 32.8), (0.7, 33.6), (0.7, 34.2), (0, 34.5)])
        for s in (-6.0, -2.0, 2.0, 6.0):
            bowed(k, dark, trim, off(Q, 0.03), s, 28.0, 31.8, 0.9, 0.25, False, 6)
    for a in (-1, 1):
        for b in (-1, 1):
            k.turned(stone, [(1.9, 33), (1.9, 41.4), (2.4, 41.8), (2.4, 42.4), (1.6, 42.6)], 8, (x + a * 7.6, 0, z + b * 7.6), turn=TAU / 16, angle=20)
            pinnacle(k, trim, x + a * 7.6, 42.4, z + b * 7.6, 6.0, 1.0)
    block(k, stone, x - 6.6, x + 6.6, z - 6.6, z + 6.6, 52.0, 33.5)
    for name, Q, half in onto(x - 6.6, x + 6.6, z - 6.6, z + 6.6):
        for s in (-3.4, 0, 3.4):
            bowed(k, dark, trim, off(Q, 0.04), s, 36.0, 45.4, 1.05, 0.35)
        for s in (-half + 0.7, -1.7, 1.7, half - 0.7):
            flat(k, trim, Q, s, 34.4, 51.0, 0.9, 0.6)
        k.cornice(trim, Q, -half - 0.6, half + 0.6, [(0, 46.8), (0.7, 47.3), (0.7, 47.8), (0, 48.0)])
        clockface(k, face, trim, dark, off(Q, 0.25), 49.8, 1.55, 0.2)
        k.cornice(trim, Q, -half - 1.4, half + 1.4, [(0, 51.4), (1.4, 52.6), (1.4, 53.2), (1.1, 53.3), (1.1, 54.6), (0.8, 54.6), (0.8, 53)])
        for j in range(6):
            p = Q(mix(-half - 0.9, half + 0.9, j / 6), 53.2, 0.95)
            pinnacle(k, trim, p[0], p[1], p[2], 5.4 if j in (0, 3) else 3.6, 0.6 if j in (0, 3) else 0.42)
    k.turned(stone, [(5.2, 52), (5.2, 61.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    for i in range(8):
        Q = around(TAU * i / 8, 5.2 * math.cos(TAU / 16) + 0.03, 0, x, z)
        bowed(k, dark, trim, Q, 0, 54.6, 60.0, 1.2, 0.3)
        q = around(TAU * (i + 0.5) / 8, 6.4, 0, x, z)
        k.pipe(trim, [q(0, 54.0, 0), q(0, 58.6, 0), q(0, 60.4, -1.2)], 0.3, 4)
    crown(x, z, 5.2, 62.2, 8, 5.4)
    k.turned(slate, [(4.9, 62.4), (3.4, 64.6), (1.2, 66.0), (0.9, 68.4), (0.1, 69.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.pipe(trim, [(x, 69, z), (x, 74, z)], 0.09, 4)
    return k.node("cibeles", 6.0, 0.55, 12, broad=True)


# ------------------------------------------------------------------------ Kraków: the cathedral on Wawel hill
def wawel():
    # +z is the south side, over the castle's outer court: chapels with their domes, brick towers behind. -x its west door.
    k = Kit()
    brick, stone, pale = mat("ww_brick", 0x9C5440, 0.93), mat("ww_stone", 0xC9BB9C, 0.92), mat("ww_pale", 0xDAD2C0, 0.9)
    copper, lead, gold, dark = mat("ww_copper", 0x6FA08E, 0.65, 0.15), mat("ww_lead", 0x54605C, 0.7, 0.2), mat("ww_gold", 0xE8B93F, 0.18, 0.8), mat("ww_dark", 0x272C30, 0.4, 0.2)
    tile = mat("ww_tile", 0x5B6A5E, 0.8)

    def point(F, s, y0, y1, w, frame=pale):
        k.poly(dark, *[F(s + q, y, 0.06) for q, y in ((-w, y0), (w, y0), (w, y1 - w * 1.4), (w * 0.62, y1 - w * 0.5), (0, y1), (-w * 0.62, y1 - w * 0.5), (-w, y1 - w * 1.4))])
        k.pipe(frame, [F(s + q, y, 0.1) for q, y in ((-w, y0), (-w, y1 - w * 1.4), (-w * 0.62, y1 - w * 0.5), (0, y1), (w * 0.62, y1 - w * 0.5), (w, y1 - w * 1.4), (w, y0))], 0.14, 4, caps=False)

    def ridge(x0, x1, z0, z1, y0, y1, along, ends=brick):
        """A steep tiled roof with brick gables."""
        c = (z0 + z1) / 2 if along == "x" else (x0 + x1) / 2
        if along == "x":
            k.add(tile, [(x0, y0, z0 - 0.4), (x1, y0, z0 - 0.4), (x1, y1, c), (x0, y1, c), (x0, y0, z1 + 0.4), (x1, y0, z1 + 0.4)], [(1, 0, 3, 2), (4, 5, 2, 3)], 20)
        else:
            k.add(tile, [(x0 - 0.4, y0, z0), (x0 - 0.4, y0, z1), (c, y1, z1), (c, y1, z0), (x1 + 0.4, y0, z0), (x1 + 0.4, y0, z1)], [(0, 1, 2, 3), (5, 4, 3, 2)], 20)
        for q, n in ((0, -1), (1, 1)):
            F = facing([x0, x1][q], c, n, 0) if along == "x" else facing(c, [z0, z1][q], 0, n)
            half = ((z1 - z0) if along == "x" else (x1 - x0)) / 2
            k.poly(ends, F(-half, y0, 0.05), F(half, y0, 0.05), F(0, y1 + 0.5, 0.05))
            for e in (-1, 1):
                k.pipe(stone, [F(e * half, y0, 0.05), F(0, y1 + 0.7, 0.05)], 0.36, 4)
                for i in range(1, 5):
                    p = F(e * half * (1 - i / 5), mix(y0, y1 + 0.6, i / 5), 0.05)
                    pinnacle(k, stone, p[0], p[1], p[2], 1.8, 0.26)
            for i in (-1, 0, 1):
                k.poly(pale, F(i * half * 0.3 - 0.4, y0 + 1.0, 0.1), F(i * half * 0.3 + 0.4, y0 + 1.0, 0.1), F(i * half * 0.3 + 0.4, y0 + (y1 - y0) * (0.62 if not i else 0.42), 0.1), F(i * half * 0.3 - 0.4, y0 + (y1 - y0) * (0.62 if not i else 0.42), 0.1))

    # The nave, its crossing and choir: brick over stone, tall lancets between buttresses.
    for x0, x1, z0, z1, h, r, along in ((-32, 32.5, -6.6, 6.8, 20.0, 31.0, "x"), (-10.8, 0.8, -12, 13, 20.0, 31.0, "z")):
        block(k, brick, x0, x1, z0, z1, h)
        ridge(x0, x1, z0, z1, h, r, along)
        for name, F, half in onto(x0, x1, z0, z1):
            k.cornice(stone, F, -half, half, [(0, h - 1.0), (0.4, h - 0.6), (0.4, h), (0, h + 0.2)], False)
            if name == "W" and along == "x":
                continue
            for s in spread(-half + 1, half - 1, 6.2):
                point(F, s, 11.6, 18.4, 1.1)
            for s in spread(-half + 0.5, half - 0.5, 6.2)[:-1]:
                k.box(stone, (0.8, h - 3, 1.0), (s + 3.1, 0, 0.4), F)
    # The aisles and the ring of chapels, pale stone, low.
    block(k, stone, -30.5, 33.5, -17, 15.5, 9.8)
    slated(k, lead, -31, 34, -17.4, 15.9, 9.8, 12.8, 5, "x")
    for name, F, half in onto(-30.5, 33.5, -17, 15.5):
        k.cornice(pale, F, -half - 0.3, half + 0.3, [(0, 8.8), (0.5, 9.4), (0.5, 9.9), (0, 10.1)])
        for s in spread(-half + 1, half - 1, 6.0):
            point(F, s, 3.6, 7.8, 0.95)
        for s in spread(-half + 0.5, half - 0.5, 6.0):
            k.box(stone, (0.9, 8.0, 0.9), (s + 3.0, 0, 0.35), F)
    for x0, x1 in ((4.6, 11.4), (13.0, 19.6), (23.0, 31.4)):
        block(k, stone, x0, x1, 15, 18.4, 8.6)
        F = facing((x0 + x1) / 2, 18.4, 0, 1)
        point(F, 0, 2.6, 7.2, 1.2)
        k.cornice(pale, F, -(x1 - x0) / 2 - 0.3, (x1 - x0) / 2 + 0.3, [(0, 8.0), (0.4, 8.5), (0.4, 9.0), (0, 9.2)])
        slated(k, lead, x0 - 0.2, x1 + 0.2, 14, 18.7, 9.0, 11.4, 2.4, "x")
    # The round east end.
    k.turned(stone, [(8.0, 0), (8.0, 9.6), (8.5, 9.9), (8.5, 10.3), (6.4, 12.2)], 14, (32, 0, -0.5), a0=-math.pi / 2, a1=math.pi / 2, angle=25)

    def chapel(x, z, half, cube, dome, cap, plain):
        """A square chapel: pilasters and panels, an eight-sided drum with round lights, a dome with a lantern."""
        block(k, pale if plain else stone, x - half, x + half, z - half, z + half, cube)
        for name, F, w in onto(x - half, x + half, z - half, z + half):
            if name == "N":
                continue
            for s in (-w + 0.5, -w * 0.36, w * 0.36, w - 0.5):
                flat(k, pale, F, s, 1.0, cube - 1.3, 0.8, 0.28)
            k.cornice(pale, F, -w - 0.5, w + 0.5, [(0, cube - 1.4), (0.2, cube - 1.2), (0.2, cube - 0.6), (0.7, cube - 0.2), (0.7, cube + 0.2), (0, cube + 0.4)])
            k.box(pale, (2 * w + 0.2, 1.2, 0.3), (0, 0, 0.1), F)
            bowed(k, dark, pale, off(F, 0.03), 0, 4.0, 6.6, 0.8, 0.24, False)
        k.turned(pale, [(half * 0.86, cube), (half * 0.86, cube + 3.6), (half * 0.95, cube + 3.9), (half * 0.95, cube + 4.3)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            F = around(TAU * i / 8, half * 0.86 * math.cos(TAU / 16), 0, x, z)
            k.poly(dark, *disc(F, 0.75, 0.06, 0, cube + 2.0, 12))
            k.grid(pale, [disc(F, r, d, 0, cube + 2.0, 12) for r, d in ((0.75, 0.05), (0.8, 0.2), (1.0, 0.2), (1.05, 0.0))], True, 30)
        r, y = half * 0.88, cube + 4.2
        prof = [(r * math.cos(t), y + r * 0.98 * math.sin(t)) for t in [math.pi / 2 * i / 9 * 0.86 for i in range(10)]]
        k.turned(cap, prof, 32, (x, 0, z), angle=45)
        for i in range(16):
            a = TAU * i / 16
            k.pipe(cap, [(x + math.cos(a) * (q + 0.03), h, z + math.sin(a) * (q + 0.03)) for q, h in prof], 0.09, 3, caps=False)
        y = prof[-1][1]
        k.turned(pale if plain else cap, [(1.1, y - 0.2), (1.1, y + 0.3), (0.75, y + 0.4), (0.75, y + 2.2), (1.05, y + 2.4)], 8, (x, 0, z), angle=20)
        for i in range(8):
            F = around(TAU * i / 8, 0.72, 0, x, z)
            k.poly(dark, F(-0.17, y + 0.6, 0), F(0.17, y + 0.6, 0), F(0.17, y + 2.0, 0), F(-0.17, y + 2.0, 0))
        k.turned(cap, [(1.05, y + 2.4), (0.8, y + 3.2), (0.3, y + 3.7), (0.22, y + 4.6), (0.05, y + 5.0)], 12, (x, 0, z), angle=40)
        k.box(cap, (0.1, 1.4, 0.1), (x, y + 4.8, z))
        k.box(cap, (0.7, 0.1, 0.1), (x, y + 5.6, z))

    chapel(-14.0, 15.4, 4.4, 9.4, 0, lead, True)
    chapel(-1.0, 15.4, 4.6, 9.4, 0, gold, False)

    def shaft(x, z, half, steps, y1):
        """A tower's square shaft: ( material, how high ) from the ground up, a band where each ends."""
        y0 = 0
        for m, top_ in steps:
            block(k, m, x - half, x + half, z - half, z + half, top_, y0)
            for name, F, w in onto(x - half, x + half, z - half, z + half):
                k.cornice(pale, F, -w - 0.3, w + 0.3, [(0, top_ - 0.4), (0.35, top_ - 0.1), (0.35, top_ + 0.3), (0, top_ + 0.5)])
            y0 = top_
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.box(pale, (0.9, y1, 0.9), (x + sx * (half - 0.3), 0, z + sz * (half - 0.3)))

    # The Silver Bells' tower at the south-west, a plain steep cap.
    x, z = -22.8, 13.4
    shaft(x, z, 4.8, ((stone, 8.0), (pale, 16.0), (brick, 25.0), (brick, 36.0)), 36)
    for name, F, w in onto(x - 4.8, x + 4.8, z - 4.8, z + 4.8):
        for y in (18.6, 28.0):
            point(F, 0, y, y + 5.2, 1.0)
        k.poly(dark, F(-0.4, 10, 0.06), F(0.4, 10, 0.06), F(0.4, 12.4, 0.06), F(-0.4, 12.4, 0.06))
        k.cornice(pale, F, -w - 0.8, w + 0.8, [(0, 35.2), (0.8, 36.0), (0.8, 36.7), (0, 36.9)])
    k.turned(lead, [(6.6, 36.6), (5.2, 38.2), (2.3, 45.4), (2.3, 46.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(pale, [(1.5, 46), (1.5, 49.0), (2.0, 49.3)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(lead, [(2.1, 49.2), (1.5, 50.6), (0.5, 53.0), (0.08, 55.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)

    def helmet(x, z, half, y, big):
        """A baroque copper helmet: a bell-shaped skirt, open lanterns one on another, a needle."""
        s = big
        k.grid(copper, [[(x + r * a, h, z + r * b) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, h in ((half + 0.8, y), (half + 0.7, y + 0.6), (half * 0.86, y + 2.0 * s), (half * 0.72, y + 3.4 * s), (half * 0.7, y + 4.2 * s))], True, 25)
        a = y + 4.0 * s
        k.turned(copper, [(half * 0.78, a), (half * 0.78, a + 0.6), (half * 0.62, a + 0.7), (half * 0.62, a + 6.4 * s), (half * 0.8, a + 6.8 * s), (half * 0.8, a + 7.4 * s), (half * 0.62, a + 8.6 * s), (half * 0.42, a + 9.8 * s), (half * 0.4, a + 10.4 * s)], 8, (x, 0, z), turn=TAU / 16, angle=22)
        for i in range(8):
            F = around(TAU * i / 8, half * 0.62 * math.cos(TAU / 16) + 0.04, 0, x, z)
            w = half * 0.15
            k.poly(dark, F(-w, a + 1.4, 0), F(w, a + 1.4, 0), F(w, a + 5.2 * s, 0), F(0, a + 5.8 * s, 0), F(-w, a + 5.2 * s, 0))
            p = around(TAU * (i + 0.5) / 8, half * 0.74, 0, x, z)(0, 0, 0)
            k.pipe(copper, [(p[0], a + 0.5, p[2]), (p[0], a + 6.8 * s, p[2])], 0.24, 5, caps=False)
        b = a + 10.2 * s
        k.turned(copper, [(half * 0.44, b), (half * 0.44, b + 0.4), (half * 0.3, b + 0.5), (half * 0.3, b + 3.6 * s), (half * 0.42, b + 3.9 * s), (half * 0.36, b + 5.0 * s), (half * 0.14, b + 6.2 * s), (half * 0.12, b + 7.2 * s), (half * 0.17, b + 7.9 * s), (0.06, b + 12.0 * s)], 8, (x, 0, z), turn=TAU / 16, angle=25)
        for i in range(8):
            F = around(TAU * i / 8, half * 0.3 * math.cos(TAU / 16) + 0.04, 0, x, z)
            k.poly(dark, F(-0.24, b + 1.0, 0), F(0.24, b + 1.0, 0), F(0.24, b + 3.0 * s, 0), F(-0.24, b + 3.0 * s, 0))
        k.ball(gold, 0.42, (x, b + 11.6 * s, z), segs=10, rings=6)
        k.pipe(gold, [(x, b + 11.6 * s, z), (x, b + 14.2 * s, z)], 0.07, 4)

    # The Clock Tower, and Sigismund's with the great bell.
    x, z = -24.2, -14.2
    shaft(x, z, 5.0, ((stone, 11.0), (pale, 18.0), (brick, 30.0), (pale, 41.0)), 41)
    for name, F, w in onto(x - 5.0, x + 5.0, z - 5.0, z + 5.0):
        for y in (20.6, 13.0):
            point(F, 0, y, y + 4.6, 0.9)
        clockface(k, dark, gold, gold, off(F, 0.1), 35.6, 2.1, 0.2)
        k.cornice(pale, F, -w - 0.8, w + 0.8, [(0, 40.0), (0.9, 41.0), (0.9, 41.7), (0, 41.9)])
    helmet(x, z, 5.0, 41.6, 1.05)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.turned(copper, [(0.6, 0), (0.6, 1.6), (0.9, 1.8), (0.7, 2.6), (0.08, 5.0)], 6, (x + sx * 5.2, 41.6, z + sz * 5.2), angle=30)
    x, z = 14.2, -25.0
    shaft(x, z, 6.0, ((stone, 9.0), (brick, 20.0), (brick, 33.0)), 33)
    for name, F, w in onto(x - 6, x + 6, z - 6, z + 6):
        for s in (-2.6, 2.6):
            point(F, s, 23.4, 30.4, 1.1)
        point(F, 0, 12.0, 16.0, 0.8)
        k.cornice(pale, F, -w - 0.7, w + 0.7, [(0, 32.4), (0.8, 33.2), (0.8, 33.8), (0, 34.0)])
    helmet(x, z, 5.6, 33.8, 0.72)
    # The west door between two gabled chapels, up a stair behind a wall.
    for z0, z1 in ((1.8, 13.8), (-12.4, -1.6)):
        block(k, stone, -38.8, -29, z0, z1, 8.0)
        ridge(-38.8, -29, z0, z1, 8.0, 13.6, "x", stone)
        F = facing(-38.8, (z0 + z1) / 2, -1, 0)
        point(F, 0, 2.6, 7.4, 1.5)
        for e in (-1, 1):
            k.box(pale, (0.9, 8.4, 0.9), (e * ((z1 - z0) / 2 - 0.4), 0, 0.2), F)
    F = facing(-32.0, 0.1, -1, 0)
    k.poly(dark, F(-1.1, 0.4, 0.4), F(1.1, 0.4, 0.4), F(1.1, 4.4, 0.4), F(-1.1, 4.4, 0.4))
    k.poly(dark, *disc(F, 2.3, 0.08, 0, 17.0, 20))
    k.grid(pale, [disc(F, r, d, 0, 17.0, 20) for r, d in ((2.3, 0.06), (2.35, 0.35), (2.8, 0.35), (2.9, 0.0))], True, 30)
    for i in range(6):
        t = TAU * i / 6
        k.pipe(pale, [F(math.cos(t) * 0.6, 17 + math.sin(t) * 0.6, 0.14), F(math.cos(t) * 2.3, 17 + math.sin(t) * 2.3, 0.14)], 0.09, 3)
    return k.node("wawel", 5.0, 0.52, 14)


def inward(ring, d):
    """A ground plan drawn in by d m, corner by corner."""
    turn = 1 if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) > 0 else -1
    out = []
    for a, b, c in zip(ring[-1:] + ring[:-1], ring, ring[1:] + ring[:1]):
        u, v = (b[0] - a[0], b[1] - a[1]), (c[0] - b[0], c[1] - b[1])
        l, m = math.hypot(*u), math.hypot(*v)
        n0, n1 = (-u[1] / l * turn, u[0] / l * turn), (-v[1] / m * turn, v[0] / m * turn)
        q = d / max(0.35, 1 + n0[0] * n1[0] + n0[1] * n1[1])
        out.append((b[0] + (n0[0] + n1[0]) * q, b[1] + (n0[1] + n1[1]) * q))
    return out


def roofed(k, m, ring, eave, ridge, deep, court=None):
    """Tiled ranges round a court: up from the eaves to a ridge half way in, down again to the court."""
    rows = [[(x, eave, z) for x, z in inward(ring, -0.5)], [(x, ridge, z) for x, z in inward(ring, deep / 2)], [(x, eave if court is None else court, z) for x, z in inward(ring, deep + 0.3)]]
    turn = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) > 0
    k.grid(m, rows if turn else rows[::-1], True, 20)


def onion_cap(k, m, dark, x, z, r, y, s, gold=None):
    """A copper cap as Warsaw's towers wear: a swelling bell, an open lantern, a small bulb and a needle."""
    k.turned(m, [(r * 1.1, y), (r * 1.1, y + 0.3 * s), (r * 0.92, y + 0.8 * s), (r * 1.02, y + 2.0 * s), (r * 0.94, y + 3.4 * s), (r * 0.62, y + 4.6 * s), (r * 0.5, y + 5.2 * s), (r * 0.56, y + 5.4 * s), (r * 0.56, y + 5.8 * s),
                 (r * 0.36, y + 5.9 * s), (r * 0.36, y + 9.0 * s), (r * 0.52, y + 9.3 * s), (r * 0.5, y + 9.8 * s), (r * 0.4, y + 11.0 * s), (r * 0.16, y + 12.2 * s), (r * 0.13, y + 13.2 * s), (r * 0.2, y + 13.8 * s), (r * 0.09, y + 14.6 * s), (0.05, y + 21 * s)], 8, (x, 0, z), turn=TAU / 16, angle=26)
    for i in range(8):
        F = around(TAU * i / 8, r * 0.36 * math.cos(TAU / 16) + 0.03, 0, x, z)
        w = r * 0.1
        k.poly(dark, F(-w, y + 6.4 * s, 0), F(w, y + 6.4 * s, 0), F(w, y + 8.4 * s, 0), F(-w, y + 8.4 * s, 0))
    if gold:
        k.ball(gold, r * 0.07, (x, y + 17.4 * s, z), segs=8, rings=5)
        k.box(gold, (0.06, 1.6 * s, 0.9 * s), (x, y + 19 * s, z + 0.4 * s))


# ------------------------------------------------------------------------ Warsaw: the Royal Castle
def warsaw_castle():
    # -z looks over Castle Square: a long salmon-pink front of three storeys, the clock tower in it. +z the terrace over the Vistula.
    k = Kit()
    wall, trim, dark = mat("wc_wall", 0xC57F62, 0.92), mat("wc_trim", 0xDCCDB0, 0.88), mat("wc_dark", 0x2B3034, 0.35, 0.2)
    roof, copper, cream = mat("wc_roof", 0x98483A, 0.88), mat("wc_copper", 0x4F9180, 0.6, 0.2), mat("wc_cream", 0xE5DAC0, 0.9)
    gold, base = mat("wc_gold", 0xE3B548, 0.25, 0.7), mat("wc_base", 0xA79C8C, 0.95)
    H = 13.6
    ring = [(-69, -45.5), (25, -48.3), (29.4, 2.6), (45, 20.5), (26, 32), (-8, 44.4), (-56, 38), (-64, 27)]
    wing = [(29.4, 2.2), (64.5, -15.4), (76, 8), (44, 23)]
    for plan, ridge in ((ring, 18.6), (wing, 19.0)):
        for i, (F, half) in enumerate(edges(plan)):
            river = plan is ring and 3 <= i <= 6 or plan is wing and i == 2
            m = cream if river else wall
            k.poly(m, F(-half, -2, 0), F(half, -2, 0), F(half, H, 0), F(-half, H, 0))
            k.box(base, (2 * half + 0.2, 3.0, 0.3), (0, -2, 0.08), F)
            k.cornice(trim, F, -half - 0.1, half + 0.1, [(0, H - 0.9), (0.25, H - 0.7), (0.7, H - 0.1), (0.7, H + 0.2), (0, H + 0.3)], False)
            k.cornice(trim, F, -half, half, [(0, 5.0), (0.16, 5.1), (0.16, 5.4), (0, 5.5)], False)
            for s in spread(-half + 1.4, half - 1.4, 4.7):
                p = F(s, 0, 0)
                if i == 0 and plan is ring and abs(p[0] + 23.5) < 6.4:
                    continue
                pane(k, trim, dark, F, s, 1.6, 0.62, 1.9, 0.26, 0, False, False)
                pane(k, trim, dark, F, s, 6.3, 0.72, 2.7, 0.28, 0, True, False)
                if not river:
                    pane(k, trim, dark, F, s, 10.6, 0.55, 1.2, 0.24, 0, False, False)
                else:
                    k.box(trim, (2.2, 0.3, 0.4), (s, 9.6, 0.15), F)
                    k.poly(dark, F(s - 0.5, 10.4, 0.05), F(s + 0.5, 10.4, 0.05), F(s + 0.5, 11.6, 0.05), F(s - 0.5, 11.6, 0.05))
                    flat(k, trim, F, s + 2.35, 0.8, H - 1, 0.7, 0.3)
            # Quoins at the corners.
            for e in (-1, 1):
                for j in range(9):
                    k.box(trim, (0.9 if j % 2 else 1.4, 0.95, 0.14), (e * (half - (0.45 if j % 2 else 0.7)), 1.1 + j * 1.32, 0.06), F)
        if plan is ring:
            roofed(k, roof, plan, H + 0.2, ridge, 11.4, 12.4)
            for F, half in edges(inward(plan, 11.6)):
                k.poly(wall, F(half, 0, -0.02), F(-half, 0, -0.02), F(-half, 12.6, -0.02), F(half, 12.6, -0.02))
        else:
            a, b, c, d = inward(plan, -0.5)
            u = [(mix(a[0], d[0], 0.5) + (b[0] - a[0]) * 0.16, mix(a[1], d[1], 0.5) + (b[1] - a[1]) * 0.16), (mix(b[0], c[0], 0.5) - (b[0] - a[0]) * 0.3, mix(b[1], c[1], 0.5) - (b[1] - a[1]) * 0.3)]
            v = [(x, H + 0.2, z) for x, z in (a, b, c, d)] + [(x, ridge, z) for x, z in u]
            k.add(roof, v, [(1, 0, 4, 5), (2, 1, 5), (3, 2, 5, 4), (0, 3, 4)], 20)
    # The square tower at the south-east, a storey higher; dormers along the square's roof.
    block(k, wall, -73, -57, 26, 41, 17.4, -2)
    slated(k, roof, -73.6, -56.4, 25.4, 41.6, 17.4, 23.6, 7, "x")
    for name, F, half in onto(-73, -57, 26, 41):
        k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 16.6), (0.6, 17.2), (0.6, 17.6), (0, 17.8)])
        for s in (-4.6, 0, 4.6):
            for y, h in ((1.6, 1.9), (6.3, 2.7), (12.6, 2.0)):
                pane(k, trim, dark, F, s, y, 0.68, h, 0.26, 0, h > 2.5, False)
    F = facing(-22, -46.9, 0.03, -0.9996)
    for s in (-40, -28, -16, 14, 27, 39):
        k.box(roof, (1.7, 1.8, 3.4), (s, 14.6, -3.2), F)
        k.poly(dark, F(s - 0.55, 14.9, -1.45), F(s + 0.55, 14.9, -1.45), F(s + 0.55, 16.0, -1.45), F(s - 0.55, 16.0, -1.45))
    for x, z in ((-52, -39.5), (-36, -40), (4, -41.5), (17, -42)):
        k.box(cream, (1.3, 3.2, 1.0), (x, 16.6, z))
    # The clock tower over the gate.
    x, z = -23.5, -43.6
    block(k, wall, x - 5.0, x + 5.0, z - 5.0, z + 5.0, 25.4, -2)
    block(k, wall, x - 4.4, x + 4.4, z - 4.4, z + 4.4, 36.0, 25.0)
    for name, F, half in onto(x - 5, x + 5, z - 5, z + 5):
        k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 24.4), (0.6, 25.2), (0.6, 25.6), (0, 25.8)])
        fence(k, trim, off(F, 0.45), -half - 0.4, half + 0.4, 25.6, 1.0, 0, 0.6)
        for y, h in ((14.8, 2.0), (20.4, 1.6)):
            pane(k, trim, dark, F, 0, y, 0.7, h, 0.3, 0, False)
        for e in (-1, 1):
            for j in range(18):
                k.box(trim, (0.8 if j % 2 else 1.3, 0.95, 0.14), (e * (half - (0.4 if j % 2 else 0.65)), 1.1 + j * 1.3, 0.06), F)
        if name == "N":
            pane(k, trim, dark, F, 0, 8.0, 0.8, 2.8, 0.4, 0)
            bowed(k, dark, trim, off(F, 0.05), 0, 0, 5.4, 1.75, 0.7, False, 12)
            for e in (-1, 1):
                giant(k, trim, F, e * 3.0, 0.5, 0.4, 5.8, 0.36, 8)
            k.box(trim, (7.4, 0.9, 1.1), (0, 5.8, 0.4), F)
            k.poly(gold, *disc(F, 0.7, 0.2, 0, 18.7, 10))
    for name, F, half in onto(x - 4.4, x + 4.4, z - 4.4, z + 4.4):
        clockface(k, dark, gold, gold, off(F, 0.05), 32.0, 1.75, 0.16)
        pane(k, trim, dark, F, 0, 26.2, 0.7, 2.6, 0.35, 0, False)
        for e in (-1, 1):
            flat(k, trim, F, e * (half - 0.5), 25.6, 34.8, 0.9, 0.25)
        k.cornice(trim, F, -half - 0.9, half + 0.9, [(0, 34.6), (0.3, 34.9), (0.3, 35.4), (0.9, 36.0), (0.9, 36.5), (0, 36.7)])
    onion_cap(k, copper, dark, x, z, 4.7, 36.5, 1.12, gold)
    # The turrets hung on the front's two corners.
    for x, z, r, y, s in ((-67.8, -44.4, 2.5, 17.2, 0.72), (24.2, -47.2, 1.9, 15.4, 0.46)):
        k.turned(wall, [(0.4, y - 8.4), (r, y - 6.4), (r, y)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(trim, [(r, y - 0.6), (r + 0.4, y - 0.1), (r + 0.4, y + 0.3)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            Q = around(TAU * i / 8, r * math.cos(TAU / 16) + 0.03, 0, x, z)
            k.poly(dark, Q(-0.35, y - 3.4, 0), Q(0.35, y - 3.4, 0), Q(0.35, y - 1.6, 0), Q(-0.35, y - 1.6, 0))
        onion_cap(k, copper, dark, x, z, r, y + 0.2, s, gold)
    # The green dome over the middle of the river front.
    F = facing(0, 41.6, 0.34, 0.94)
    k.box(copper, (13, 2.4, 6), (0, 14.4, -3), F)
    k.poly(cream, *[F(q, y, 0.3) for q, y in ((-6.6, 13.8), (6.6, 13.8), (5.4, 16.4), (2.6, 17.6), (0, 18.4), (-2.6, 17.6), (-5.4, 16.4))])
    return k.node("warsaw-castle", 5.0, 0.52, 12, broad=True)


def sigismund_column():
    # King Sigismund on his column before the castle, a cross in one hand and a sabre in the other. -x is the way he looks.
    k = Kit()
    granite, stone, bronze = mat("sg_granite", 0x8E8880, 0.8), mat("sg_stone", 0xA39C92, 0.88), mat("sg_bronze", 0x3F4A40, 0.5, 0.45)
    for i in range(5):
        k.box(granite, (11.4 - i * 1.1, 0.32, 11.4 - i * 1.1), (0, -0.12 + i * 0.3, 0))
    k.box(granite, (4.8, 1.2, 4.8), (0, 1.3, 0))
    k.box(stone, (3.6, 4.6, 3.6), (0, 2.5, 0))
    for y, w in ((2.4, 4.2), (6.9, 4.4), (7.4, 3.6)):
        k.box(stone, (w, 0.55, w), (0, y, 0))
    for ax, az in SIDES:
        F = facing(ax * 1.8, az * 1.8, ax, az)
        k.box(bronze, (2.3, 2.7, 0.12), (0, 3.5, 0), F)
        # An eagle stands at each corner of the foot.
        c = facing((ax - az) * 1.6, (az + ax) * 1.6, (ax - az) * 0.7071, (az + ax) * 0.7071)
        k.ball(bronze, 0.42, c(0, 8.6, 0), (0.8, 1.5, 0.8), 8, 6)
        for e in (-1, 1):
            k.poly(bronze, c(e * 0.2, 8.2, 0.1), c(e * 0.95, 9.3, -0.1), c(e * 0.75, 8.3, -0.1), c(e * 0.25, 7.8, 0.1))
    k.turned(granite, [(1.15, 7.8), (1.15, 8.1), (0.95, 8.4), (0.92, 10), (0.78, 17.0)], 24, (0, 0, 0), angle=40)
    k.turned(stone, [(0.8, 16.8), (0.92, 17.0), (0.86, 17.3), (1.2, 18.3), (1.4, 18.5)], 16, (0, 0, 0), angle=40)
    k.box(stone, (2.5, 0.4, 2.5), (0, 18.4, 0))
    k.box(bronze, (1.6, 0.6, 1.6), (0, 18.8, 0))
    statue(k, bronze, (0, 19.4, 0), 2.9, turn=math.pi, triangles=420)
    k.pipe(bronze, [(-0.6, 20.0, 0.75), (-0.6, 23.4, 0.75)], 0.07, 5)
    k.box(bronze, (0.1, 0.12, 1.1), (-0.6, 22.6, 0.75))
    k.pipe(bronze, [(-0.4, 20.8, -0.7), (-1.0, 22.0, -1.3)], 0.05, 4)
    return k.node("sigismund-column", 3.0, 0.5, 16)


# ------------------------------------------------------------------------ Copenhagen: Rosenborg
def rosenborg():
    # Red brick with bands of sandstone, copper roofs; the great tower stands on its -x side, two lesser ones and a stair turret at +x.
    k = Kit()
    brick, stone, dark = mat("rb_brick", 0x9A5B46, 0.93), mat("rb_stone", 0xC4B08E, 0.9), mat("rb_dark", 0x2A3136, 0.35, 0.2)
    copper, gold = mat("rb_copper", 0x74AC96, 0.62, 0.2), mat("rb_gold", 0xE3B548, 0.25, 0.7)
    H = 15.0

    def bands(F, half, y0, y1, step=2.6):
        for i in range(int((y1 - y0) / step) + 1):
            k.box(stone, (2 * half + 0.1, 0.26, 0.12), (0, y0 + i * step, 0.04), F)

    def light(F, s, y, w=0.95, h=2.7):
        """A window of four lights under a small sandstone gable."""
        k.poly(dark, F(s - w, y, 0.06), F(s + w, y, 0.06), F(s + w, y + h, 0.06), F(s - w, y + h, 0.06))
        for a, b, c, e in ((-w - 0.22, -w, 0, h), (w, w + 0.22, 0, h), (-w - 0.3, w + 0.3, h, h + 0.32), (-w - 0.3, w + 0.3, -0.3, 0), (-0.09, 0.09, 0, h), (-w, w, h * 0.6, h * 0.6 + 0.16)):
            k.box(stone, (b - a, e - c, 0.22), (s + (a + b) / 2, y + c, 0.08), F)
        k.poly(stone, F(s - w - 0.3, y + h + 0.3, 0.12), F(s + w + 0.3, y + h + 0.3, 0.12), F(s, y + h + 1.0, 0.12))

    def crow(F, half, y, rise):
        """A Dutch gable: scrolled steps with a little spike on each."""
        pts = [(half, 0), (half, 0.16), (half * 0.8, 0.2), (half * 0.72, 0.42), (half * 0.54, 0.46), (half * 0.46, 0.7), (half * 0.26, 0.74), (half * 0.22, 0.9), (0, 1.0)]
        line = [(-a, b) for a, b in pts] + [(a, b) for a, b in pts[-2::-1]]
        k.poly(brick, *[F(s, y + t * rise, 0.14) for s, t in line])
        k.poly(brick, *[F(s, y + t * rise, -0.3) for s, t in line[::-1]])
        k.grid(stone, [[F(s, y + t * rise + 0.05, d) for s, t in line] for d in (0.22, -0.34)], angle=30)
        for i in (0.22, 0.46):
            k.box(stone, (2 * half * (1 - i * 0.95), 0.24, 0.14), (0, y + i * rise, 0.16), F)
        for a, b in ((0.9, 0.2), (0.62, 0.46), (0.35, 0.74), (0, 1.0)):
            for e in (-1, 1) if a else (1,):
                p = F(e * a * half, y + b * rise, -0.06)
                pinnacle(k, stone, p[0], p[1], p[2], 1.5, 0.2)

    def spired(x, z, half, y, s, tiers):
        """The copper on a tower: a bell-shaped skirt, open lanterns one over another, a needle with a vane."""
        k.grid(copper, [[(x + r * a, h, z + r * b) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, h in ((half + 0.5, y), (half + 0.4, y + 0.4), (half * 0.8, y + 1.6 * s), (half * 0.62, y + 2.8 * s), (half * 0.6, y + 3.2 * s))], True, 25)
        r, h = half * 0.66, y + 3.0 * s
        for t in range(tiers):
            k.turned(copper, [(r, h), (r, h + 0.4 * s), (r * 0.78, h + 0.5 * s), (r * 0.78, h + 3.2 * s), (r * 1.02, h + 3.5 * s), (r * 1.0, h + 3.9 * s), (r * 0.86, h + 4.8 * s), (r * 0.6, h + 5.6 * s)], 8, (x, 0, z), turn=TAU / 16, angle=22)
            for i in range(8):
                F = around(TAU * i / 8, r * 0.78 * math.cos(TAU / 16) + 0.03, 0, x, z)
                w = r * 0.2
                k.poly(dark, F(-w, h + 0.9 * s, 0), F(w, h + 0.9 * s, 0), F(w, h + 2.6 * s, 0), F(0, h + 3.0 * s, 0), F(-w, h + 2.6 * s, 0))
            r, h = r * 0.62, h + 5.4 * s
        k.turned(copper, [(r, h), (r * 0.8, h + 0.5 * s), (r * 0.36, h + 1.2 * s), (r * 0.5, h + 1.8 * s), (r * 0.2, h + 2.6 * s), (0.05, h + 7.0 * s)], 8, (x, 0, z), turn=TAU / 16, angle=26)
        k.ball(gold, 0.24, (x, h + 5.0 * s, z), segs=8, rings=5)
        k.box(gold, (0.05, 0.6, 1.0), (x, h + 5.8 * s, z + 0.5))

    block(k, brick, -5.5, 5.5, -22.6, 22.6, H, -1)
    k.add(copper, [(-5.9, H, -22.5), (5.9, H, -22.5), (5.9, H, 22.5), (-5.9, H, 22.5), (0, 21.6, -22.5), (0, 21.6, 22.5)], [(3, 0, 4, 5), (1, 2, 5, 4)], 20)
    for name, F, half in onto(-5.5, 5.5, -22.6, 22.6):
        bands(F, half, 1.2, H - 0.6, 2.6)
        k.cornice(stone, F, -half - 0.2, half + 0.2, [(0, H - 0.5), (0.35, H - 0.1), (0.35, H + 0.2), (0, H + 0.3)], False)
        if half > 10:
            for s in (-20.2, -7.4, -3.9, 3.9, 7.4, 20.2) if name == "E" else (-19.4, -15.4, -11.2, -7.0, 7.0, 11.2, 15.4, 19.4):
                for y in (2.4, 6.6, 10.8):
                    light(F, s, y)
            for s in (-14, 14) if name == "W" else ():
                G = off(F, 0.0)
                k.box(brick, (6.0, 3.0, 4.0), (s, H, -1.9), F)
                Q = facing(*[F(s, 0, 0.1)[i] for i in (0, 2)], 1 if name == "E" else -1, 0)
                crow(Q, 3.2, H + 2.0, 4.6)
                light(Q, 0, H + 0.6, 0.7, 1.8)
        else:
            for s in (-2.6, 2.6):
                for y in (2.4, 6.6, 10.8):
                    light(F, s, y)
            crow(F, half + 0.2, H, 8.4)
            light(F, 0, H + 0.8, 0.8, 2.0)
            light(F, 0, H + 4.4, 0.45, 1.2)
            # A bay up the gable's middle.
            k.box(brick, (3.0, 9.4, 1.0), (0, -1, 0.5), F)
            light(off(F, 1.0), 0, 2.4)
            light(off(F, 1.0), 0, 6.6, 0.95, 1.4)
            k.box(copper, (3.4, 0.3, 1.4), (0, 8.4, 0.6), F)
    # The great tower.
    x, z = -8.6, 0.2
    block(k, brick, x - 3.5, x + 3.5, z - 3.4, z + 3.4, 29.0, -1)
    for name, F, half in onto(x - 3.5, x + 3.5, z - 3.4, z + 3.4):
        bands(F, half, 1.2, 28.4, 2.6)
        for y in (3, 7.6, 12.2, 16.8, 21.4, 25.4):
            light(F, 0, y, 0.75, 2.0)
        k.cornice(stone, F, -half - 0.6, half + 0.6, [(0, 28.2), (0.5, 28.8), (0.5, 29.3), (0, 29.4)])
    spired(x, z, 3.4, 29.2, 1.0, 2)
    # The two on the garden side, and the eight-sided stair between them.
    for z in (-14.0, 12.0):
        x = 7.4
        block(k, brick, x - 3.0, x + 3.0, z - 3.2, z + 3.2, 22.4, -1)
        for name, F, half in onto(x - 3.0, x + 3.0, z - 3.2, z + 3.2):
            bands(F, half, 1.2, 22, 2.6)
            for y in (2.8, 7.0, 11.2, 15.4, 18.8):
                light(F, 0, y, 0.85, 2.2)
            k.cornice(stone, F, -half - 0.5, half + 0.5, [(0, 21.6), (0.45, 22.2), (0.45, 22.7), (0, 22.8)])
        spired(x, z, 3.1, 22.6, 0.78, 1)
    x, z = 8.0, 0.4
    k.turned(brick, [(3.1, -1), (3.1, 16.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(stone, [(3.1, 16.0), (3.5, 16.5), (3.5, 16.9)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    k.turned(copper, [(3.6, 16.8), (3.3, 18.0), (2.5, 19.3), (1.2, 20.1), (0.3, 20.4), (0.06, 23)], 16, (x, 0, z), angle=40)
    for i in range(8):
        F = around(TAU * i / 8, 3.1 * math.cos(TAU / 16), 0, x, z)
        for y in (2.0, 4.8, 7.6, 10.4, 13.0):
            k.box(stone, (2.4, 0.24, 0.1), (0, y - 0.6, 0.03), F)
        for y in (4.6, 9.0, 13.0):
            if i in (0, 1, 2, 6, 7):
                light(F, 0, y, 0.6, 1.7)
    for x, z in ((0.4, -9), (0.4, 7), (-0.4, 17)):
        k.box(brick, (1.2, 2.6, 1.6), (x, 20.6, z))
        k.box(stone, (1.4, 0.2, 1.8), (x, 23.1, z))
    return k.node("rosenborg", 4.0, 0.5, 14)


BUILD = {"cibeles": cibeles, "wawel": wawel, "warsaw-castle": warsaw_castle, "sigismund-column": sigismund_column, "rosenborg": rosenborg}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
