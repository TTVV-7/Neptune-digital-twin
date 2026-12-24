"""Europe's palaces, courts and hotels for City Drive, as europe.py: St Petersburg's Winter Palace, Stockholm's Royal Palace, Dublin's
Custom House and Four Courts, Edinburgh's Balmoral and St Giles', Hamburg's St Michaelis.
  python europe_halls.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_north import fence, tall_window  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, slated  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, statue  # noqa: E402


def pane(k, trim, dark, F, s, y, w, h, t=0.2, d=0.0, bars=True, sill=True):
    """A plain oblong window: the glass and a flat frame round it (18 triangles)."""
    k.poly(dark, F(s - w, y, d + 0.05), F(s + w, y, d + 0.05), F(s + w, y + h, d + 0.05), F(s - w, y + h, d + 0.05))
    q = d + 0.12
    for a, b, c, e in ((s - w - t, s - w, y, y + h), (s + w, s + w + t, y, y + h), (s - w - t, s + w + t, y + h, y + h + t * 1.3)):
        k.poly(trim, F(a, c, q), F(b, c, q), F(b, e, q), F(a, e, q))
    if sill:
        k.box(trim, (2 * w + 3 * t, t, 0.34), (s, y - t, d + 0.14), F)
    if bars:
        k.poly(trim, F(s - 0.05, y, d + 0.09), F(s + 0.05, y, d + 0.09), F(s + 0.05, y + h, d + 0.09), F(s - 0.05, y + h, d + 0.09))


def clockface(k, face, rim, hand, F, y, r, d=0.12, s=0.0):
    k.poly(face, *disc(F, r, d, s, y, 18))
    k.grid(rim, [disc(F, q, e, s, y, 18) for q, e in ((r, d - 0.02), (r * 1.06, d + 0.16), (r * 1.2, d + 0.16), (r * 1.22, 0.02))], True, 30)
    for a, l in ((0.9, 0.55), (-0.5, 0.82)):
        k.pipe(hand, [F(s, y, d + 0.08), F(s + math.sin(a) * l * r, y + math.cos(a) * l * r, d + 0.08)], r * 0.045, 4)


def pediment(k, m, back, F, half, y, rise, d=1.0):
    """A big gable over a portico: its field, and the mouldings round it."""
    k.poly(back, F(-half, y, d - 0.5), F(half, y, d - 0.5), F(0, y + rise, d - 0.5))
    k.box(m, (2 * half + 0.8, 0.5, 1.2), (0, y - 0.3, d - 0.4), F)
    for c in (-1, 1):
        k.add(m, [F(c * (half + 0.4), y + 0.1, d + 0.2), F(0, y + rise + 0.35, d + 0.2), F(0, y + rise - 0.3, d + 0.2), F(c * (half - 1.2), y + 0.1, d + 0.2),
                  F(c * (half + 0.4), y + 0.1, d - 1.2), F(0, y + rise + 0.35, d - 1.2), F(0, y + rise - 0.3, d - 0.6), F(c * (half - 1.2), y + 0.1, d - 0.6)],
              [(0, 1, 2, 3) if c > 0 else (3, 2, 1, 0), (0, 4, 5, 1) if c > 0 else (1, 5, 4, 0), (3, 2, 6, 7) if c > 0 else (7, 6, 2, 3)], 20)


# ------------------------------------------------------------------------ St Petersburg: the Winter Palace
def winter_palace():
    # +z looks over Palace Square, -z over the Neva, -x to the Admiralty. A court inside. Two orders of white columns on sea green, ochre round the windows.
    k = Kit()
    green, white, ochre, dark = mat("wp_green", 0x7FB5A6, 0.85), mat("wp_white", 0xEDE8DA, 0.8), mat("wp_ochre", 0xD9B56A, 0.8), mat("wp_dark", 0x2B3438, 0.35, 0.2)
    roof, bronze = mat("wp_roof", 0x6E7F74, 0.7, 0.2), mat("wp_bronze", 0x4E5A50, 0.5, 0.4)
    # Its walls all the way round, by the map.
    ring = [(105, -35.5), (68, -35.5), (67.5, -15), (111, -14.5), (111, 10), (69, 10), (69, 30.5), (106, 31), (106, 38), (111, 38), (111, 74.5), (104, 74.5), (104, 81), (83.5, 80.5), (83.5, 84.5), (67.5, 84.5), (67.5, 91), (61, 91), (61, 84.5), (44, 84.5), (44, 80.5), (32, 80), (32, 89), (-44, 88), (-44.5, 80), (-57.5, 80), (-57.5, 85), (-73.5, 84.5), (-73.5, 91.5), (-81, 91.5), (-81, 84.5), (-96.5, 84.5), (-96.5, 80), (-111.5, 79.5), (-111.5, 48), (-89.5, 48), (-89, 39), (-92.5, 38.5), (-92.5, 21), (-89, 21), (-89, 1), (-95.5, 1.5), (-95.5, -7.5), (-89, -7), (-89, -27), (-92, -27), (-92, -44), (-88.5, -44), (-88.5, -52.5), (-112, -52.5), (-112.5, -91.5), (-57.5, -91), (-57.5, -84.5), (-17, -84), (-17, -89), (5.5, -88.5), (5.5, -84), (45.5, -83.5), (46, -89.5), (105, -89), (105, -80), (112.5, -80), (112.5, -42.5), (105, -42.5)]
    n = len(ring)
    H = 21.0

    def bay(F, s, w, plain):
        """One window's width of it: three floors of windows; w: half of it."""
        bowed(k, dark, ochre if not plain else white, F, s, 1.6, 6.2, min(1.05, w * 0.5), 0.26, False, 5)
        pane(k, ochre if not plain else white, dark, F, s, 10.2, min(1.0, w * 0.48), 4.0, 0.3, 0.0, not plain, not plain)
        pane(k, ochre if not plain else white, dark, F, s, 16.6, min(0.9, w * 0.42), 2.0, 0.24, 0.0, False, False)
        if not plain:
            gable(k, ochre, F, s, 14.8, min(1.5, w * 0.7), 0.7, 0.36)

    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        # (Round it with the inside on the left: out is to the right... the ring runs clockwise as seen with x right, z up.)
        ax, az = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        ox, oz = az, -ax
        mx, mz = (a[0] + b[0]) / 2 + ox, (a[1] + b[1]) / 2 + oz
        inside = False
        for q in range(n):
            (x0, z0), (x1, z1) = ring[q], ring[q - 1]
            if (z0 > mz) != (z1 > mz) and mx < (x1 - x0) * (mz - z0) / (z1 - z0) + x0:
                inside = not inside
        if inside:
            ox, oz = -ox, -oz
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ox, oz)
        h = long / 2
        k.poly(green, F(-h, 0), F(h, 0), F(h, H), F(-h, H))
        # Its foot, the belt between its floors, the big cornice and the balustrade.
        ends = long > 9
        k.cornice(white, F, -h, h, [(0.3, 0), (0.3, 1.0), (0, 1.1)], ends)
        k.cornice(white, F, -h - 0.4, h + 0.4, [(0, 8.0), (0.7, 8.4), (0.7, 8.9), (0, 9.1)], ends)
        k.cornice(white, F, -h - 0.6, h + 0.6, [(0, 19.6), (0.5, 19.8), (1.1, 20.6), (1.1, 21.1), (0, 21.2)], ends)
        k.box(white, (long, 1.2, 0.34), (0, 21.1, -0.1), F)
        if long < 5:
            continue
        # (Its quiet sides, to the small courts on the east, plainer.)
        quiet = ox > 0.5 and a[0] < 100 or abs(oz) > 0.5 and 60 < a[0] and abs(a[1]) < 50
        m = max(1, round(long / 5.6))
        w = h / m
        for q in range(m):
            bay(F, -h + (2 * q + 1) * w, w, quiet)
        if quiet:
            continue
        for q in range(m + 1):
            s = -h + 2 * q * w + (0.55 if not q else -0.55 if q == m else 0)
            k.column(white, F, s, 0.55, 1.0, 8.0, 0.46, 6)
            k.column(white, F, s, 0.55, 9.1, 19.6, 0.44, 6)
            # Statues and vases along the roof, turn about.
            if q % 2:
                k.turned(bronze, [(0.42, 22.3), (0.3, 22.5), (0.5, 22.9), (0.42, 23.9), (0.46, 24.5), (0.16, 24.8), (0.24, 25.1), (0.05, 25.4)], 5, F(s, 0, 0.0), angle=50)
            elif long > 9:
                k.turned(bronze, [(0.3, 22.3), (0.16, 22.6), (0.5, 23.3), (0.4, 23.7), (0.1, 24.1)], 6, F(s, 0, 0.0), angle=40)
    # Roofs: a green-grey slope a little way in from the walls, round the court.
    wings = [(-88, 104, 60, 79), (-88, 104, -82, -57), (-88, -66, -57, 60), (46, 68, -57, 60), (-111, -88, 48.5, 79), (-112, -88, -91, -53), (68, 110.5, -14, 9.5), (68, 104, 60, 74), (68, 112, -80, -43)]
    for x0, x1, z0, z1 in wings:
        slated(k, roof, x0, x1, z0, z1, 21.2, 24.4, 8, "x" if x1 - x0 > z1 - z0 else "z")
    for x0, x1, z0, z1 in ((-94, -88, 48, 80), (-60, 46, 79, 88), (-57, 46, -90, -81)):
        k.poly(roof, (x0, 21.3, z0), (x1, 21.3, z0), (x1, 21.3, z1), (x0, 21.3, z1))
    # The court's walls, plain.
    for x, z, ax, az, h in ((-10, 60, 0, -1, 56), (-10, -57, 0, 1, 56), (-66, 1.5, 1, 0, 58.5), (46, 1.5, -1, 0, 58.5)):
        F = facing(x, z, ax, az)
        k.poly(green, F(-h, 0), F(h, 0), F(h, 21.2), F(-h, 21.2))
        k.cornice(white, F, -h, h, [(0, 20), (0.8, 20.6), (0.8, 21.2), (0, 21.3)], False)
        m = 16
        for q in range(m):
            s = -h + (q + 0.5) * 2 * h / m
            for y, t in ((2, 3.4), (10, 4), (16.6, 2)):
                k.poly(dark, F(s - 0.9, y, 0.05), F(s + 0.9, y, 0.05), F(s + 0.9, y + t, 0.05), F(s - 0.9, y + t, 0.05))
    # The gate to the square: three arches with ironwork, a broken gable over it.
    F = facing(-6, 88.55, 0, 1)
    for s in (-8, 0, 8):
        k.poly(dark, F(s - 2.6, 0, 0.35), F(s + 2.6, 0, 0.35), F(s + 2.6, 5.2, 0.35), *[F(s + 2.6 * math.cos(math.pi * i / 8), 5.2 + 2.4 * math.sin(math.pi * i / 8), 0.35) for i in range(1, 8)], F(s - 2.6, 5.2, 0.35))
        k.pipe(white, [F(s - 2.8, 0, 0.45), F(s - 2.8, 5.2, 0.45)] + [F(s - 2.8 * math.cos(math.pi * i / 8), 5.2 + 2.6 * math.sin(math.pi * i / 8), 0.45) for i in range(1, 8)] + [F(s + 2.8, 5.2, 0.45), F(s + 2.8, 0, 0.45)], 0.34, 4, caps=False)
    for x, z, az, half in ((-6, 88.5, 1, 11), (-5.8, -88.7, -1, 9), (64, 91, 1, 4.4), (-77, 91.5, 1, 4.4)):
        F = facing(x, z, 0, az)
        k.poly(green, F(-half, 21.2, 0.2), F(half, 21.2, 0.2), F(half * 0.8, 23.4, 0.2), F(0, 25.6, 0.2), F(-half * 0.8, 23.4, 0.2))
        k.pipe(white, [F(-half - 0.6, 21.4, 0.5), F(-half * 0.8, 23.6, 0.5), F(0, 25.9, 0.5), F(half * 0.8, 23.6, 0.5), F(half + 0.6, 21.4, 0.5)], 0.5, 4)
        k.box(green, (2 * half, 2.2, 5), (0, 21.2, -2.4), F)
    # The cathedral's gold dome over the Neva side's corner.
    gold = mat("wp_gold", 0xE2B23F, 0.28, 0.6)
    k.turned(green, [(5.4, 21), (5.4, 30), (5.9, 30.4), (5.9, 31)], 12, (92, 0, 24), angle=25)
    k.turned(gold, [(5.6, 31), (5.9, 33), (4.9, 36), (2.4, 38), (1.2, 38.8), (1.2, 40.6), (1.7, 41.4), (0.9, 42.6), (0.1, 43.4)], 14, (92, 0, 24), angle=40)
    k.box(green, (21, 8, 21), (92, 14, 24))
    k.box(gold, (0.2, 2.6, 0.2), (92, 43.3, 24))
    return k.node("winter-palace", 5.0, 0.55, 12)


# ------------------------------------------------------------------------ Stockholm: the Royal Palace
def stockholm_palace():
    # A square block round a court, four storeys of brown-ochre plaster under a flat roof with a balustrade; four low wings go out from its corners.
    k = Kit()
    wall, stone, dark = mat("sp_wall", 0xAD8A62, 0.9), mat("sp_stone", 0xC3B296, 0.88), mat("sp_dark", 0x2C2F31, 0.4, 0.15)
    foot, roof = mat("sp_foot", 0x8F8672, 0.92), mat("sp_roof", 0x5C6259, 0.75, 0.15)
    x0, x1, z0, z1, H = -58, 57, -51.5, 70.5, 28.0

    def front(F, half, floors, n, base=4.6, top=None):
        k.poly(wall, F(-half, base), F(half, base), F(half, top), F(-half, top))
        k.poly(foot, F(-half, 0, 0.3), F(half, 0, 0.3), F(half, base, 0.3), F(-half, base, 0.3))
        k.poly(foot, F(-half, base, 0.3), F(half, base, 0.3), F(half, base, 0), F(-half, base, 0))
        for c in (-1, 1):
            k.box(stone, (1.6, top - base, 0.3), (c * (half - 0.8), base, 0.1), F)
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            k.poly(dark, F(s - 0.8, 1.4, 0.34), F(s + 0.8, 1.4, 0.34), F(s + 0.8, 3.6, 0.34), F(s - 0.8, 3.6, 0.34))
            for y, h, w, fancy in floors:
                pane(k, stone, dark, F, s, y, w, h, 0.3)
                if fancy:
                    k.box(stone, (2 * w + 1.4, 0.34, 0.7), (s, y + h + 0.6, 0.3), F)

    for (cx, cz, ax, az, half) in ((x0, (z0 + z1) / 2, -1, 0, 61), (x1, (z0 + z1) / 2, 1, 0, 61), ((x0 + x1) / 2, z0, 0, -1, 57.5), ((x0 + x1) / 2, z1, 0, 1, 57.5)):
        F = facing(cx, cz, ax, az)
        front(F, half, ((6.2, 2.6, 0.95, False), (11.6, 4.2, 1.05, True), (18.6, 3.2, 1.0, True), (24.0, 1.7, 0.95, False)), 23, 4.6, H)
        k.cornice(stone, F, -half - 0.3, half + 0.3, [(0, 10.2), (0.4, 10.4), (0.4, 10.8), (0, 11)])
        k.cornice(stone, F, -half - 0.8, half + 0.8, [(0, 26.6), (0.5, 27), (1.3, 27.6), (1.3, 28.2), (0, 28.4)])
        fence(k, stone, F, -half, half, 28.3, 1.5, 0.3, 2.6)
        # The middle of each front, its big half columns over an arch.
        k.box(wall, (21, H, 0.9), (0, 0, 0.3), F)
        for q in range(6):
            k.column(stone, F, -9.4 + q * 3.76, 1.1, 10.8, 26.4, 0.72, 8)
        k.box(stone, (22, 1.2, 2.4), (0, 9.7, 1.0), F)
        k.box(stone, (22, 1.7, 2.6), (0, 26.4, 1.0), F)
        for q in (-1, 0, 1):
            s = q * 7.5
            k.poly(dark, F(s - 1.7, 0, 0.8), F(s + 1.7, 0, 0.8), F(s + 1.7, 4.6, 0.8), *[F(s + 1.7 * math.cos(math.pi * i / 6), 4.6 + 1.7 * math.sin(math.pi * i / 6), 0.8) for i in range(1, 6)], F(s - 1.7, 4.6, 0.8))
            k.pipe(stone, [F(s - 1.9, 0, 0.9), F(s - 1.9, 4.6, 0.9)] + [F(s - 1.9 * math.cos(math.pi * i / 6), 4.6 + 1.9 * math.sin(math.pi * i / 6), 0.9) for i in range(1, 6)] + [F(s + 1.9, 4.6, 0.9), F(s + 1.9, 0, 0.9)], 0.3, 4, caps=False)
        for q in range(5):
            for y, h in ((12, 4.6), (19, 3.6)):
                pane(k, stone, dark, off(F, 0.8), -7.5 + q * 3.76, y, 0.95, h, 0.24)
    # Its flat roof round the court.
    c0, c1, d0, d1 = -38, 37, -29, 48
    for a, b, c, d in ((x0, x1, z0, d0), (x0, x1, d1, z1), (x0, c0, d0, d1), (c1, x1, d0, d1)):
        k.poly(roof, (a, 28.3, c), (b, 28.3, c), (b, 28.3, d), (a, 28.3, d))
    for cx, cz, ax, az, half in ((c0, 9.5, 1, 0, 38.5), (c1, 9.5, -1, 0, 38.5), (-0.5, d0, 0, 1, 37.5), (-0.5, d1, 0, -1, 37.5)):
        F = facing(cx, cz, ax, az)
        k.poly(wall, F(-half, 0), F(half, 0), F(half, 28.3), F(-half, 28.3))
        for i in range(13):
            s = -half + (i + 0.5) * 2 * half / 13
            for y, h in ((1.4, 3), (6.2, 2.6), (11.6, 4.2), (18.6, 3.2), (24, 1.7)):
                k.poly(dark, F(s - 1, y, 0.05), F(s + 1, y, 0.05), F(s + 1, y + h, 0.05), F(s - 1, y + h, 0.05))
    # The low wings, and the terrace garden's walls between the two on the water's side.
    for a, b, c, d in ((-106, -58, -50, -29.5), (57, 105, 53.5, 71), (57, 106, -50.5, -33.5), (-69.5, -58, 46.5, 70.5)):
        for F, half, (ax, az) in ((facing((a + b) / 2, c, 0, -1), (b - a) / 2, (0, -1)), (facing((a + b) / 2, d, 0, 1), (b - a) / 2, (0, 1)), (facing(a if a < -60 else b, (c + d) / 2, -1 if a < -60 else 1, 0), (d - c) / 2, (1, 0))):
            front(F, half, ((6.0, 2.8, 0.95, True), (11.4, 2.2, 0.9, False)), max(3, round(half / 2.5)), 4.4, 15.2)
            k.cornice(stone, F, -half - 0.5, half + 0.5, [(0, 14.2), (0.9, 14.8), (0.9, 15.4), (0, 15.6)])
            fence(k, stone, F, -half, half, 15.5, 1.2, 0.2, 2.8)
        k.poly(roof, (a, 15.5, c), (b, 15.5, c), (b, 15.5, d), (a, 15.5, d))
    for z, a, b in ((-64, -106, -67), (-63.5, 67, 105)):
        k.box(foot, (b - a, 5.6, 1.0), ((a + b) / 2, 0, z))
        fence(k, stone, facing((a + b) / 2, z - 0.4, 0, -1), -(b - a) / 2, (b - a) / 2, 5.6, 1.1, 0.1, 2.8)
    # Lejonbacken before the north door: two ramps up from the ends to a landing in the middle, behind a wall of long granite blocks, a bronze lion each side of the landing.
    granite, joint, bronze, paving = mat("sp_granite", 0xB9B3A4, 0.92), mat("sp_joint", 0x8A8577, 0.95), mat("sp_bronze", 0x5F8272, 0.6, 0.25), mat("sp_paving", 0x9A958A, 0.95)
    F, top = facing(0, -69.5, 0, -1), lambda q: 5.6 - 4.9 * max(0, min(1, (abs(q) - 17) / 47))
    marks = [-66, -64, -17, 17, 64, 66]
    for a, b in zip(marks, marks[1:]):
        k.poly(joint, F(a, 0), F(b, 0), F(b, top(b)), F(a, top(a)))
        k.poly(paving, (a, top(a), -69.5), (b, top(b), -69.5), (b, top(b), -61), (a, top(a), -61))
        for y0, y1, o0, o1 in ((0, 0.45, 0.35, 0.35), (0.45, 1.0, 0.35, 0.35), (1.0, 1.0, 0.35, -0.35), (0, 1.0, -0.35, -0.35)):
            k.poly(granite, F(a, top(a) + y0, o0), F(b, top(b) + y0, o0), F(b, top(b) + y1, o1), F(a, top(a) + y1, o1))
    for r in range(6):
        y, h = r * 0.94, 0.86
        end = 66 if y + h <= 0.7 else 17 + (5.6 - y - h) / 4.9 * 47
        for i in range(-24, 24):
            a, b = i * 3.0 + (r % 2) * 1.5 + 0.04, (i + 1) * 3.0 + (r % 2) * 1.5 - 0.04
            a, b = max(a, -end), min(b, end)
            if y < 3.6 and a < 2.7 and b > -2.7:
                a, b = (max(a, 2.74), b) if a + b > 0 else (a, min(b, -2.74))
            if b - a > 0.3:
                k.poly(granite, F(a, y + 0.04, 0.12), F(b, y + 0.04, 0.12), F(b, y + h, 0.12), F(a, y + h, 0.12))
    # The grotto's arch under the landing.
    k.poly(dark, F(-1.7, 0, 0.08), F(1.7, 0, 0.08), F(1.7, 2.4, 0.08), *[F(1.7 * math.cos(math.pi * i / 8), 2.4 + 1.3 * math.sin(math.pi * i / 8), 0.08) for i in range(1, 8)], F(-1.7, 2.4, 0.08))
    for i in range(9):
        t0, t1 = math.pi * (i + 0.05) / 9, math.pi * (i + 0.95) / 9
        k.poly(granite, *[F(R * math.cos(t), 2.4 + (R - 0.4) * math.sin(t), 0.2) for R, t in ((1.7, t0), (2.7, t0), (2.7, t1), (1.7, t1))])
    for c in (-1, 1):
        k.box(granite, (1.0, 2.4, 0.2), (c * 2.2, 0, 0.1), F)
        x = c * 17
        k.box(granite, (3.4, 2.2, 4.6), (x, 5.6, -67.6))
        k.box(stone, (3.8, 0.35, 5.0), (x, 7.8, -67.6))
        ball = lambda at, r, n=8: k.grid(bronze, [[(x + at[0] + r[0] * math.sin(math.pi * i / 5) * math.cos(math.tau * q / n), at[1] - r[1] * math.cos(math.pi * i / 5), at[2] + r[2] * math.sin(math.pi * i / 5) * math.sin(math.tau * q / n)) for q in range(n)] for i in range(6)], closed=True)
        for at, r in (((0, 8.9, -66.3), (0.75, 0.8, 1.0)), ((0, 9.2, -67.4), (0.68, 0.85, 1.2)), ((0, 9.9, -68.5), (0.95, 1.15, 0.9)), ((0, 10.4, -69.1), (0.62, 0.68, 0.7)), ((0, 10.2, -69.7), (0.34, 0.32, 0.4)), ((-0.62, 8.45, -66.6), (0.35, 0.3, 0.9)), ((0.62, 8.45, -66.6), (0.35, 0.3, 0.9))):
            ball(at, r)
        for q in (-0.45, 0.45):
            k.pipe(bronze, [(x + q, 9.4, -68.7), (x + q, 8.4, -69.1), (x + q, 8.25, -69.5)], 0.26, 6)
    return k.node("stockholm-palace", 5.0, 0.55, 12)


# ------------------------------------------------------------------------ Dublin
def greystone():
    return (mat("du_stone", 0xCFC8B8, 0.88), mat("du_granite", 0xA8A396, 0.92), mat("du_dark", 0x2A2D30, 0.4, 0.15), mat("du_copper", 0x6FAE98, 0.65, 0.15), mat("du_lead", 0x75797A, 0.7, 0.15))


def custom_house():
    # The long front with the river before it is at -x (63 x 119 m); its dome stands behind the portico.
    k = Kit()
    stone, granite, dark, copper, lead = greystone()
    x0, x1, H, T = -29.5, 30.5, 14.2, 58.0

    def windows(F, a, b, n, arcade=False, base=granite):
        for i in range(n):
            s = mix(a, b, (i + 0.5) / n)
            if arcade:
                w = (b - a) / n / 2
                k.arch(base, off(F, 0.7), s - w, s + w, 0.2, 7.0, s, w * 0.72, 4.2, 0.2, 0.7, 6, None, dark)
            else:
                pane(k, stone, dark, F, s, 1.8, 0.95, 3.4, 0.24)
            pane(k, stone, dark, F, s, 8.8, 0.95, 3.2, 0.28)
            if i % 2:
                gable(k, stone, F, s, 12.4, 1.5, 0.5, 0.3)

    def dress(F, half, balus=True):
        k.cornice(stone, F, -half, half, [(0, 7.2), (0.5, 7.5), (0.5, 8.0), (0, 8.2)])
        k.cornice(stone, F, -half - 0.5, half + 0.5, [(0, 12.9), (0.4, 13.1), (1.1, 13.8), (1.1, 14.3), (0, 14.5)])
        if balus:
            fence(k, stone, F, -half, half, 14.4, 1.4, 0.2, 1.5)

    # The front's five parts: end pavilions, long arcades, the middle.
    block(k, granite, x0 + 1.5, x0 + 17, -T + 14, T - 14, H)
    for c in (-1, 1):
        block(k, granite, x0, x1, c * (T - 7) - 7, c * (T - 7) + 7, H)
        F = facing(x0, c * (T - 7), -1, 0)
        dress(F, 7)
        # (Its pavilion: two columns set in, a window behind, arms of Ireland over it, lion and unicorn.)
        k.poly(dark, F(-3.4, 1.4, 0.06), F(3.4, 1.4, 0.06), F(3.4, 11.8, 0.06), F(-3.4, 11.8, 0.06))
        k.poly(granite, F(-1.4, 7.0, 0.1), F(1.4, 7.0, 0.1), F(1.4, 8.4, 0.1), F(-1.4, 8.4, 0.1))
        for s in (-1.7, 1.7):
            k.column(stone, F, s, 0.4, 1.4, 11.8, 0.62, 10)
        for s in (-4.0, 4.0):
            k.box(stone, (1.1, 12, 0.6), (s, 0.8, 0.2), F)
        for s in (-5.6, 5.6):
            pane(k, stone, dark, F, s, 1.8, 0.6, 3.2, 0.2)
            pane(k, stone, dark, F, s, 8.8, 0.6, 3, 0.2)
        k.box(stone, (5.6, 1.6, 1.6), (0, 14.4, -0.4), F)
        k.turned(stone, [(1.3, 16), (1.5, 17.2), (1.2, 18.4), (0.6, 18.8), (0.8, 19.4), (0.1, 20)], 8, F(0, 0, -0.4), (0.6, 1.0), angle=40)
        for s in (-1, 1):
            k.ball(stone, 0.7, F(s * 2.0, 16.7, -0.4), (0.7, 1.1, 1.3), 7, 5)
            k.ball(stone, 0.42, F(s * 1.6, 17.8, -0.4), segs=6, rings=5)
        # Its long sides, to the streets each side.
        G = facing((x0 + x1) / 2, c * T, 0, c)
        dress(G, 30)
        windows(G, -29, 29, 11)
        F = facing(x0 + 1.5, c * 27.5, -1, 0)
        dress(F, 16.5)
        windows(F, -16, 16, 7, True)
        B = facing(x1, c * (T - 7), 1, 0)
        dress(B, 7)
        windows(B, -6, 6, 3)
        k.poly(lead, (x0 + 0.4, 14.5, c * T - c * 0.4), (x1 - 0.4, 14.5, c * T - c * 0.4), (x1 - 4, 17.4, c * (T - 7)), (x0 + 4, 17.4, c * (T - 7)))
        k.poly(lead, (x0 + 0.4, 14.5, c * (T - 14) + c * 0.4), (x1 - 0.4, 14.5, c * (T - 14) + c * 0.4), (x1 - 4, 17.4, c * (T - 7)), (x0 + 4, 17.4, c * (T - 7)))
    slated(k, lead, x0 + 2, x0 + 16.6, -T + 14, T - 14, 14.4, 17.2, 0, "z")
    # The back's long wing, and the hall that ties it to the front.
    block(k, granite, x1 - 15, x1 - 1.5, -T + 14, T - 14, H)
    slated(k, lead, x1 - 15, x1 - 1.9, -T + 14, T - 14, 14.4, 17.2, 0, "z")
    F = facing(x1 - 1.5, 0, 1, 0)
    dress(F, 44)
    windows(F, -43, -9, 8)
    windows(F, 9, 43, 8)
    for q in range(4):
        k.column(stone, F, -6 + q * 4, 1.3, 1, 11.9, 0.75, 9)
    k.box(stone, (15, 1.8, 2.6), (0, 12.2, 1.2), F)
    k.box(stone, (15, 1, 3), (0, 0, 1.2), F)
    block(k, granite, x0 + 16, x1 - 14, -9, 9, 13)
    k.poly(lead, (x0 + 16, 13, -9), (x1 - 14, 13, -9), (x1 - 14, 16, 0), (x0 + 16, 16, 0))
    k.poly(lead, (x0 + 16, 13, 9), (x1 - 14, 13, 9), (x1 - 14, 16, 0), (x0 + 16, 16, 0))
    # The middle: four columns under a gable, statues on the attic, and the dome.
    block(k, granite, x0 - 0.8, x0 + 16, -11, 11, 15)
    F = facing(x0 - 0.8, 0, -1, 0)
    for s in (-9, 9):
        pane(k, stone, dark, F, s, 1.8, 0.95, 3.4, 0.24)
        pane(k, stone, dark, F, s, 8.8, 0.95, 3.2, 0.28)
        k.box(stone, (0.9, 12.4, 0.4), (s + (1.6 if s > 0 else -1.6), 0.8, 0.1), F)
    dress(F, 11, False)
    k.box(stone, (15, 0.9, 4.2), (0, 0, 2), F)
    for i in range(3):
        k.box(stone, (16 + i, 0.9 - i * 0.3, 1), (0, 0, 4.4 + i * 0.4), F)
    for s in (-5.7, -1.9, 1.9, 5.7):
        k.column(stone, F, s, 3.0, 0.9, 11.8, 0.72, 12)
    k.poly(dark, F(-1.5, 0.9, 0.08), F(1.5, 0.9, 0.08), F(1.5, 5.8, 0.08), F(-1.5, 5.8, 0.08))
    for s in (-3.9, 0, 3.9):
        pane(k, stone, dark, F, s, 8.4, 0.9, 2.8, 0.24)
    k.box(stone, (14, 1.9, 4), (0, 11.8, 1.9), F)
    pediment(k, stone, granite, F, 7.2, 13.9, 3.0, 4.0)
    k.poly(lead, F(-7.4, 14.1, 4), F(0, 17.2, 4), F(0, 17.2, -4), F(-7.4, 14.1, -4))
    k.poly(lead, F(7.4, 14.1, 4), F(0, 17.2, 4), F(0, 17.2, -4), F(7.4, 14.1, -4))
    k.box(stone, (22, 3.4, 3), (0, 14.4, -2.4), F)
    for s in (-9.6, -4, 4, 9.6):
        statue(k, stone, F(s, 17.8, -2.0), 3.0, triangles=200)
    dx = -21.5
    k.box(granite, (13.4, 4.6, 13.4), (dx, 14.4, 0))
    k.cornice(stone, facing(dx - 6.7, 0, -1, 0), -6.7, 6.7, [(0, 18.3), (0.4, 18.6), (0.4, 19), (0, 19.1)])
    k.turned(stone, [(5.9, 19), (5.9, 19.8), (4.3, 19.8), (4.3, 26.4)], 24, (dx, 0, 0), angle=25)
    k.turned(stone, [(4.3, 25.8), (5.9, 26), (6.2, 26.8), (6.2, 27.2), (4.8, 27.3), (4.8, 29.6), (5.1, 29.8), (5.1, 30.2)], 24, (dx, 0, 0), angle=25)
    for i in range(16):
        F = around(TAU * (i + 0.5) / 16, 5.35, 0, dx, 0)
        k.column(stone, F, 0, 0, 19.8, 25.9, 0.36, 7)
        if i % 2 == 0:
            bowed(k, dark, None, around(TAU * i / 16, 4.3, 0, dx, 0), 0, 20.6, 24.8, 0.6, n=6)
    for i in range(4):
        F = around(TAU * i / 4, 4.8, 0, dx, 0)
        k.box(stone, (3.4, 3, 0.8), (0, 27.2, 0.1), F)
        clockface(k, dark, stone, stone, off(F, 0.5), 28.7, 1.05)
    k.turned(copper, [(4.9, 30.2), (4.7, 32), (3.9, 34), (2.4, 35.5), (1.0, 36.1)], 24, (dx, 0, 0), angle=40)
    for i in range(16):
        k.pipe(copper, [(dx + math.cos(TAU * i / 16) * r, y, math.sin(TAU * i / 16) * r) for r, y in ((4.95, 30.3), (4.76, 32), (3.95, 34), (2.45, 35.55))], 0.12, 4, caps=False)
    k.turned(stone, [(1.2, 35.8), (1.2, 37.6), (1.5, 37.8), (0.9, 38.2)], 10, (dx, 0, 0), angle=30)
    statue(k, stone, (dx, 38.1, 0), 4.4)
    return k.node("custom-house", 5.0, 0.52, 14)


def four_courts():
    # -x is the quay. A square block with its portico and the great drum, arcades to a wing each side round two courts, more courts behind.
    k = Kit()
    stone, granite, dark, copper, lead = greystone()
    tint = mat("fc_dome", 0x7E9284, 0.7, 0.15)

    def side(F, half, n, H=14.6, plain=False):
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            if plain or i % 2:
                pane(k, stone, dark, F, s, 1.8, 0.9, 3.0, 0.22)
            else:
                bowed(k, dark, stone, F, s, 1.8, 5.6, 0.95, 0.26, False, 6)
            pane(k, stone, dark, F, s, 8.0, 0.9, 3.0, 0.24)
        k.cornice(stone, F, -half, half, [(0, 6.4), (0.4, 6.6), (0.4, 7.1), (0, 7.3)])
        k.cornice(stone, F, -half - 0.5, half + 0.5, [(0, H - 1.6), (0.4, H - 1.4), (1.0, H - 0.8), (1.0, H - 0.2), (0, H)])
        fence(k, stone, F, -half, half, H - 0.1, 1.3, 0.1, 1.8)

    def hall(a, b, c, d, H=14.6, n=5.2, skip=()):
        block(k, granite, a, b, c, d, H)
        for q, (ax, az) in enumerate(SIDES):
            if q in skip:
                continue
            half = (d - c) / 2 if ax else (b - a) / 2
            side(facing((a + b) / 2 + ax * (b - a) / 2, (c + d) / 2 + az * (d - c) / 2, ax, az), half, max(2, round(2 * half / n)), H)
        slated(k, lead, a + 0.6, b - 0.6, c + 0.6, d - 0.6, H, H + 2.6, 5, "x" if b - a > d - c else "z")

    # The wings round their courts: an L each side, plain behind.
    for c in (-1, 1):
        lo, hi = (51, 66) if c > 0 else (-66, -51)
        hall(-49.3, -5, lo, hi, skip=())
        z = c * 44
        hall(-18.3, -5, min(c * 22, c * 51), max(c * 22, c * 51), skip=(1, 3))
        # The arcade that shuts the court off from the quay: rusticated arches, a gate in the middle with trophies on it.
        F = facing(-48.4, c * 36.5, -1, 0)
        for i in range(7):
            s = -14.5 + (i + 0.5) * 29 / 7
            k.arch(granite, F, s - 2.08, s + 2.08, 0, 7.2, s, 1.45, 3.9, 0, 1.6, 7, (0.3, 0.16))
        k.cornice(stone, F, -14.5, 14.5, [(0, 6.3), (0.5, 6.7), (0.5, 7.2), (0, 7.3)])
        fence(k, stone, F, -14.5, 14.5, 7.2, 1.2, 0.1, 1.6)
        k.arch(stone, off(F, 0.9), -3.6, 3.6, 0, 9.6, 0, 1.9, 5.0, 0, 2.6, 9, (0.4, 0.2))
        k.cornice(stone, off(F, 0.9), -3.7, 3.7, [(0, 8.8), (0.6, 9.2), (0.6, 9.7), (0, 9.9)])
        k.turned(stone, [(1.9, 9.8), (1.5, 11), (1.2, 12.2), (0.5, 13), (0.1, 13.6)], 7, F(0, 0, -0.2), (1.0, 1.0), angle=40)
    # The middle block.
    hall(-49.3, -18, -22, 22, 16.0, 4.6, ())
    F = facing(-49.3, 0, -1, 0)
    k.box(granite, (21, 17.6, 1.4), (0, 0, 0.2), F)
    k.box(stone, (22, 1, 5), (0, 0, 2.6), F)
    for i in range(3):
        k.box(stone, (22 + i, 1 - i * 0.33, 0.8), (0, 0, 5.3 + i * 0.45), F)
    for i in range(6):
        k.column(stone, F, -8.75 + i * 3.5, 3.8, 1, 12.9, 0.76, 12)
    for i in (0, 5):
        k.column(stone, F, -8.75 + i * 3.5, 1.4, 1, 12.9, 0.7, 8)
    for i in range(5):
        s = -7 + i * 3.5
        bowed(k, dark, stone, off(F, 0.9), s, 1.2 if i == 2 else 2.4, 6.4, 1.0, 0.24, False, 6)
        pane(k, stone, dark, off(F, 0.9), s, 8.6, 0.85, 2.8, 0.22)
    k.box(stone, (20.4, 2.4, 5), (0, 12.9, 2.4), F)
    pediment(k, stone, granite, F, 10.2, 15.6, 3.7, 4.8)
    for c in (-1, 1):
        k.poly(lead, F(c * 10.4, 15.8, 4.8), F(0, 19.5, 4.8), F(0, 19.5, -5), F(c * 10.4, 15.8, -5))
        statue(k, stone, F(c * 10.2, 15.6, 4.2), 3.2, triangles=220)
        statue(k, stone, F(c * 20.5, 17.2, 0.0), 2.8, triangles=200)
    statue(k, stone, F(0, 19.4, 4.4), 3.4, triangles=260)
    # The drum: 24 columns round it, and its shallow dome.
    cx, cz = -28.0, -0.25
    k.turned(granite, [(13.4, 15), (13.4, 19.2), (12.6, 19.4), (12.6, 21), (9.6, 21), (9.6, 31.4)], 36, (cx, 0, cz), angle=25)
    k.turned(stone, [(9.6, 30.6), (12.2, 30.9), (12.4, 31.8), (12.9, 32.2), (12.9, 32.9), (11.4, 33.1), (11.4, 34.6)], 36, (cx, 0, cz), angle=25)
    for i in range(24):
        a = TAU * (i + 0.5) / 24
        k.column(stone, around(a, 11.5, 0, cx, cz), 0, 0, 21, 30.9, 0.62, 8)
        if i % 2:
            bowed(k, dark, stone, around(TAU * i / 24, 9.6, 0, cx, cz), 0, 23, 29.2, 0.85, 0.2, False, 6)
    k.turned(tint, [(11.4, 34.6), (10.7, 36.4), (8.6, 38.4), (5.4, 39.8), (2.2, 40.4), (2.0, 40.9), (0.1, 41)], 36, (cx, 0, cz), angle=40)
    # The courts behind.
    hall(-5, 29, -26, 26, 11.5, 6, ())
    hall(27, 43.5, -35, -9, 11.5, 6, ())
    hall(27, 43.5, 5, 26.5, 11.5, 6, ())
    return k.node("four-courts", 5.0, 0.52, 12)


# ------------------------------------------------------------------------ Edinburgh
def balmoral():
    # The railway hotel: six floors of brown-grey sandstone round a court, slate roofs full of dormers, the clock tower on Princes Street ( -z ).
    k = Kit()
    stone, trim, dark = mat("ba_stone", 0x9C8D75, 0.92), mat("ba_trim", 0xB3A58B, 0.9), mat("ba_dark", 0x2B2C2D, 0.4, 0.15)
    slate, face, lead = mat("ba_slate", 0x4B5158, 0.7, 0.1), mat("ba_face", 0xEFE9D6, 0.6), mat("ba_lead", 0x6F7775, 0.6, 0.2)
    S, D, H = 27.0, 27.6, 25.0
    block(k, stone, -S, S, -D, D, H)
    floors = ((1.0, 4.0, 1.15), (6.6, 2.7, 0.8), (10.8, 2.6, 0.78), (14.8, 2.5, 0.78), (18.7, 2.3, 0.74), (22.2, 1.8, 0.7))
    for ax, az in SIDES:
        F = facing(ax * S, az * D, ax, az)
        half = D if ax else S
        n = 13
        for i in range(n):
            s = -half + 3 + (i + 0.5) * (2 * half - 6) / n
            deep = 0.0
            if i in (3, 9):
                # (A bay that comes forward the whole way up, with its own gable on the roof.)
                deep = 1.1
                k.box(stone, (4.4, H + 1, 1.1), (s, 0, 0.55), F)
                k.add(slate, [F(s - 2.6, H + 1, 1.2), F(s + 2.6, H + 1, 1.2), F(s, H + 6, 1.2), F(s - 2.6, H + 1, -5), F(s + 2.6, H + 1, -5), F(s, H + 6, -5)], [(0, 2, 5, 3), (2, 1, 4, 5)])
                k.poly(stone, F(s - 2.2, H + 1, 1.1), F(s + 2.2, H + 1, 1.1), F(s + 1.7, H + 3.2, 1.1), F(s + 0.7, H + 4.4, 1.1), F(s, H + 6.4, 1.1), F(s - 0.7, H + 4.4, 1.1), F(s - 1.7, H + 3.2, 1.1))
                k.poly(stone, F(s + 2.2, H + 1, 0.7), F(s - 2.2, H + 1, 0.7), F(s, H + 5.6, 0.7))
                pane(k, trim, dark, off(F, 1.1), s, H + 1.6, 0.7, 1.7, 0.2)
                k.turned(trim, [(0.3, H + 6.2), (0.1, H + 7.6)], 5, F(s, 0, 0.9))
            elif i % 2 == 0:
                # A dormer.
                k.box(trim, (1.9, 2.4, 3.0), (s, H + 0.6, -1.4), F)
                k.poly(dark, F(s - 0.6, H + 1.0, 0.14), F(s + 0.6, H + 1.0, 0.14), F(s + 0.6, H + 2.7, 0.14), F(s - 0.6, H + 2.7, 0.14))
                gable(k, trim, F, s, H + 3.0, 1.2, 1.1, 0.2)
            for q, (y, h, w) in enumerate(floors):
                G = off(F, deep) if deep else F
                if not q:
                    bowed(k, dark, trim, G, s, y, y + h, w, 0.24, False, 6)
                elif deep:
                    for c in (-1, 1):
                        pane(k, trim, dark, G, s + c * 0.95, y, w * 0.8, h, 0.18, 0, False)
                else:
                    pane(k, trim, dark, G, s, y, w, h, 0.18, 0, True)
        for y, r in ((5.6, 0.7), (13.9, 0.35), (21.3, 0.4), (24.3, 1.0)):
            k.cornice(trim, F, -half, half, [(0, y), (r, y + 0.3), (r, y + 0.7), (0, y + 0.8)])
        fence(k, trim, F, -half, half, 25.0, 0.9, 0.5, 2.0)
        # The steep slates over it.
        k.poly(slate, F(-half + 0.6, H, -0.6), F(half - 0.6, H, -0.6), F(half - 5.5, H + 7, -5.5), F(-half + 5.5, H + 7, -5.5))
        for s in (-half + 9, half - 9, 0):
            k.box(stone, (3.0, 7.2, 1.3), (s, H + 3.2, -4.8), F)
            for q in range(4):
                k.turned(trim, [(0.2, H + 10.4), (0.16, H + 11.2)], 5, F(s - 1.05 + q * 0.7, 0, -4.8))
    k.poly(lead, (-S + 5.5, H + 7, -D + 5.5), (S - 5.5, H + 7, -D + 5.5), (S - 5.5, H + 7, D - 5.5), (-S + 5.5, H + 7, D - 5.5))
    # Round turrets with domed caps at its corners.
    for x in (-1, 1):
        for z in (-1, 1):
            at = (x * (S - 0.8), 0, z * (D - 0.8))
            k.turned(stone, [(2.7, 0), (2.7, H + 3.2)], 14, at, angle=30)
            k.turned(trim, [(2.7, H + 2.4), (3.2, H + 2.8), (3.2, H + 3.3), (2.7, H + 3.5)], 14, at, angle=30)
            k.turned(lead, [(2.9, H + 3.4), (2.8, H + 5), (2.0, H + 6.8), (0.9, H + 7.6), (0.7, H + 7.8), (0.7, H + 9), (0.9, H + 9.2), (0.1, H + 11.4)], 14, at, angle=40)
            for q, (y, h, w) in enumerate(floors[1:] + ((25.6, 1.6, 0.6),)):
                for a in (-0.5, 0.5):
                    pane(k, trim, dark, around(math.atan2(z, x) + a * 1.1, 2.68, 0, at[0], at[2]), 0, y, 0.55, h, 0.14, 0, False)
    # The clock tower.
    tx, tz, w = 4.75, -23.4, 5.5
    block(k, stone, tx - w, tx + w, tz - w, tz + w, 45.2)
    for ax, az in SIDES:
        F = facing(tx + ax * w, tz + az * w, ax, az)
        lo = 0 if az < 0 else 31
        for c in (-1, 1):
            k.box(trim, (1.0, 45 - lo, 0.4), (c * (w - 0.6), lo, 0.1), F)
        if az < 0:
            k.arch(trim, off(F, 0.5), -3.0, 3.0, 0, 6.6, 0, 1.7, 3.6, 0, 0.5, 8, (0.4, 0.3), dark)
            for y, h, q in floors[1:]:
                for c in (-1, 1):
                    pane(k, trim, dark, F, c * 1.5, y, 0.7, h, 0.18)
        for c in (-1, 0, 1):
            bowed(k, dark, trim, F, c * 2.4, 27.4 if az < 0 else 34.2, 31.6 if az < 0 else 36.0, 0.7, 0.2, False, 6)
        k.cornice(trim, F, -w, w, [(0, 32.4), (0.7, 32.9), (0.7, 33.5), (0, 33.7)])
        clockface(k, face, trim, dark, off(F, 0.2), 39.6, 2.5)
        gable(k, trim, F, 0, 43.0, 2.8, 1.4, 0.6)
        k.cornice(trim, F, -w, w, [(0, 44.2), (1.0, 45), (1.0, 45.7), (0, 45.9)])
        fence(k, trim, F, -w - 0.4, w + 0.4, 45.7, 1.1, 0.5, 1.2)
        P = F(w, 0, 0)
        k.turned(stone, [(1.2, 41.4), (1.5, 43), (1.5, 47.6), (1.8, 47.9), (1.6, 48.4), (0.9, 50), (0.1, 52.4)], 8, P, angle=30)
    v = 3.7
    block(k, stone, tx - v, tx + v, tz - v, tz + v, 51, 45.2)
    for ax, az in SIDES:
        F = facing(tx + ax * v, tz + az * v, ax, az)
        for c in (-1, 0, 1):
            bowed(k, dark, trim, F, c * 2.1, 46.6, 50, 0.62, 0.2, False, 6)
        k.cornice(trim, F, -v, v, [(0, 50.4), (0.6, 50.8), (0.6, 51.3), (0, 51.5)])
    k.turned(lead, [(3.7, 51.2), (3.5, 53), (2.4, 54.8), (1.5, 55.4), (1.5, 57.6), (1.8, 57.8), (1.3, 58.8), (0.4, 59.8), (0.1, 62.4)], 10, (tx, 0, tz), angle=35)
    k.pipe(dark, [(tx, 62, tz), (tx, 65.5, tz)], 0.06, 4)
    return k.node("balmoral", 5.0, 0.52, 14)


def st_giles():
    # Edinburgh's kirk: grey ashlar, big pointed windows between buttresses, and over the crossing the open crown of eight stone ribs.
    k = Kit()
    stone, trim, dark, slate = mat("sg_stone", 0x9B948A, 0.92), mat("sg_trim", 0xB1AAA0, 0.9), mat("sg_dark", 0x25282D, 0.4, 0.15), mat("sg_slate", 0x565C62, 0.75)
    cx, cz = -1.5, -4.5
    block(k, stone, -31, 31.5, -13, 6, 14)
    slated(k, slate, -31, 31.5, -13, 6, 14, 19, 0, "x")
    for x, a in ((-31, -1), (31.5, 1)):
        F = facing(x, -3.5, a, 0)
        k.poly(stone, F(-9.5, 14), F(9.5, 14), F(0, 19.8))
        k.box(trim, (0.3, 1.8, 0.3), (0, 19.6, -0.1), F)
    for a, b, c, d, h in ((-32, -8, -21, -13, 8.6), (6, 32, -20, -13, 8.6), (-32, -8, 6, 20, 8.6), (6, 32, 6, 19, 8.6)):
        block(k, stone, a, b, c, d, h)
        k.poly(slate, (a, h, c if c < 0 else d), (b, h, c if c < 0 else d), (b, h + 2.8, d if c < 0 else c), (a, h + 2.8, d if c < 0 else c))
        z, o = (c, -1) if c < 0 else (d, 1)
        F = facing((a + b) / 2, z, 0, o)
        n = 5
        for i in range(n):
            s = (i - (n - 1) / 2) * (b - a) / n
            tall_window(k, trim, dark, F, s, 1.8, 7.6, 1.35, 3)
        for i in range(n + 1):
            s = (i - n / 2) * (b - a) / n
            k.box(stone, (0.9, 8.4, 1.3), (s, 0, 0.5), F)
            k.turned(trim, [(0.42, 8.4), (0.42, 9.8), (0.6, 10), (0.05, 12.2)], 4, F(s, 0, 0.7), turn=math.pi / 4)
        fence(k, trim, F, -(b - a) / 2, (b - a) / 2, 8.6, 1.0, 0.1, 1.2)
        for o2, x in ((-1, a), (1, b)):
            G = facing(x, (c + d) / 2, o2, 0)
            tall_window(k, trim, dark, G, 0, 2, 7.6, min(2.0, (d - c) / 5), 3)
    for i in range(6):
        for o, z in ((-1, -13), (1, 6)):
            s = (-26 + i * 4.4) if i < 4 else (10 + (i - 4) * 6)
            tall_window(k, trim, dark, facing(s, z, 0, o), 0, 9.4 + 1.6, 13.6, 0.8, 1)
    # The arms, north and south, and the west door's front.
    for o, z in ((-1, -21.5), (1, 21.5)):
        block(k, stone, -7.5, 5, min(z, -4), max(z, -4), 13)
        F = facing(-1.25, z, 0, o)
        k.poly(stone, F(-6.25, 13), F(6.25, 13), F(0, 17.6))
        for c in (-1, 1):
            k.poly(slate, F(c * 6.4, 12.9, 0.2), F(0, 17.8, 0.2), F(0, 17.8, -17), F(c * 6.4, 12.9, -17))
            k.turned(trim, [(0.8, 0), (0.8, 14), (1.0, 14.2), (0.06, 18.4)], 8, F(c * 6.2, 0, 0.1), angle=25)
        tall_window(k, trim, dark, F, 0, 5.2, 13, 2.3, 4)
        k.poly(dark, F(-1.3, 0.2, 0.1), F(1.3, 0.2, 0.1), F(1.3, 2.8, 0.1), F(0, 4.2, 0.1), F(-1.3, 2.8, 0.1))
    F = facing(-32, -3.5, -1, 0)
    k.box(stone, (13, 10, 2), (0, 0, 0), F)
    tall_window(k, trim, dark, off(F, 1.0), 0, 6.6, 15.4, 2.8, 5)
    k.arch(trim, off(F, 1.6), -2.9, 2.9, 0, 5.8, 0, 1.6, 3.2, 0, 0.8, 8, (0.4, 0.3), dark)
    for c in (-1, 1):
        k.turned(trim, [(1.1, 0), (1.1, 17), (1.3, 17.2), (0.08, 22.4)], 8, F(c * 6.8, 0, 0.6), angle=25)
    # The tower and its crown.
    w = 5.0
    block(k, stone, cx - w, cx + w, cz - w, cz + w, 31)
    for ax, az in SIDES:
        F = facing(cx + ax * w, cz + az * w, ax, az)
        for c in (-1, 0, 1):
            tall_window(k, trim, dark, F, c * 2.5, 21.6, 29.2, 0.78, 1)
        k.cornice(trim, F, -w, w, [(0, 30), (0.5, 30.5), (0.5, 31), (0, 31.2)])
        fence(k, trim, F, -w, w, 31, 1.4, 0.3, 0.9)
        for s in (-w, 0):
            k.turned(trim, [(0.6, 30), (0.6, 34.6), (0.85, 34.9), (0.06, 39.2)], 4, F(s, 0, 0), turn=math.pi / 4)
    for i in range(8):
        a = TAU * i / 8
        r = w * (1.38 if i % 2 else 1.0)
        pts = [(r, 31.8), (r * 0.82, 35.4), (r * 0.52, 38.6), (0.7, 40.6)]
        k.pipe(trim, [(cx + math.cos(a) * q, y, cz + math.sin(a) * q) for q, y in pts], 0.48, 4)
        for q, y in pts[1:3]:
            k.turned(trim, [(0.3, y), (0.3, y + 1.2), (0.04, y + 3)], 4, (cx + math.cos(a) * q, 0, cz + math.sin(a) * q))
    k.turned(trim, [(1.3, 40), (1.5, 41), (1.5, 42), (1.0, 42.2), (1.0, 44.6), (1.3, 44.9), (0.1, 49)], 8, (cx, 0, cz), angle=25)
    k.pipe(dark, [(cx, 48.8, cz), (cx, 50.6, cz)], 0.07, 4)
    return k.node("st-giles", 5.0, 0.5, 16)


# ------------------------------------------------------------------------ Hamburg: St Michaelis
def st_michaelis():
    # Red brick on a cross, sandstone at its corners, copper roofs gone green; the tower at -x: 132 m, dark copper with columns and clocks 8 m wide.
    k = Kit()
    brick, stone, dark = mat("mi_brick", 0x8E4B3A, 0.92), mat("mi_stone", 0xBDB19A, 0.9), mat("mi_dark", 0x25292B, 0.4, 0.15)
    green, metal, gold = mat("mi_green", 0x74A58F, 0.65, 0.15), mat("mi_metal", 0x55564E, 0.6, 0.3), mat("mi_gold", 0xD9AE4C, 0.35, 0.5)
    H = 21.0
    parts = ((-12, 43, -16, 16), (-1.5, 23.5, -25, 25))
    for a, b, c, d in parts:
        block(k, brick, a, b, c, d, H)

    def wall(F, half, n):
        for i in range(n):
            s = -half + (i + 0.5) * 2 * half / n
            bowed(k, dark, stone, F, s, 6.6, 17.2, 1.45, 0.42, True)
            bowed(k, dark, stone, F, s, 1.6, 4.4, 0.9, 0.3, False, 6)
        for i in range(n + 1):
            s = -half + i * 2 * half / n + (0.6 if not i else -0.6 if i == n else 0)
            k.box(stone, (1.2, H - 2, 0.4), (s, 0, 0.1), F)
        k.box(stone, (2 * half, 1.0, 0.5), (0, 0, 0.1), F)
        k.cornice(stone, F, -half, half, [(0, 19), (0.5, 19.4), (1.3, 20.4), (1.3, 21), (0, 21.3)])

    for z, o in ((-25, -1), (25, 1)):
        F = facing(11, z, 0, o)
        wall(F, 12.5, 3)
        k.poly(brick, F(-8, 21), F(8, 21), F(7, 24), F(3.4, 27), F(0, 28.4), F(-3.4, 27), F(-7, 24))
        k.pipe(stone, [F(-8.6, 21, 0.2), F(-7.2, 24.2, 0.2), F(-3.6, 27.2, 0.2), F(0, 28.8, 0.2), F(3.6, 27.2, 0.2), F(7.2, 24.2, 0.2), F(8.6, 21, 0.2)], 0.45, 4)
        k.poly(dark, *disc(F, 1.6, 0.1, 0, 24, 12))
        for x, half, n in ((33, 10, 2), (-6.5, 5, 1)):
            wall(facing(x, o * 16, 0, o), half, n)
        for x, ax in ((-1.5, -1), (23.5, 1)):
            wall(facing(x, o * 20.5, ax, 0), 4.5, 1)
    wall(facing(43, 0, 1, 0), 16, 3)
    # Roofs: broken slopes of green copper.
    for a, b, c, d, along in ((-12, 43, -16, 16, "x"), (-1.5, 23.5, -25, 25, "z")):
        slated(k, green, a, b, c, d, 21.2, 27.6, 0 if along == "z" else 6, along)
        q = 7 if along == "x" else 5
        if along == "x":
            slated(k, green, a + 2, b - 6, c + 6, d - 6, 25, 36, 6, "x")
        else:
            slated(k, green, a + 5, b - 5, c + 5, d - 5, 25, 36, 6, "z")
    # The tower: brick below...
    tx, tz = -19.0, 0.3
    w = 8.4
    block(k, brick, tx - w, tx + w, tz - w, tz + w, 40)
    for ax, az in SIDES:
        F = facing(tx + ax * w, tz + az * w, ax, az)
        for c in (-1, 1):
            k.box(stone, (2.0, 40, 0.5), (c * (w - 1.0), 0, 0.15), F)
            k.box(stone, (1.1, 14, 0.5), (c * 3.4, 23.6, 0.15), F)
        k.arch(stone, off(F, 0.6), -3.2, 3.2, 0, 9.4, 0, 1.8, 4.6, 0, 0.6, 9, (0.5, 0.4), dark)
        bowed(k, dark, stone, F, 0, 12.4, 19, 1.5, 0.4)
        bowed(k, dark, stone, F, 0, 25.4, 35.6, 1.6, 0.4)
        for y in (21, 37.8):
            k.cornice(stone, F, -w, w, [(0, y), (0.6, y + 0.5), (1.2, y + 1.4), (1.2, y + 2), (0, y + 2.2)])
    # ...then dark metal: a storey stepping in, the clocks' storey with its columns, the open ring of columns, dome, lantern.
    k.turned(green, [(11.6, 40), (10.2, 42.4), (10.2, 43)], 4, (tx, 0, tz), turn=math.pi / 4, angle=20)
    v = 6.8
    block(k, metal, tx - v, tx + v, tz - v, tz + v, 78, 42)
    for ax, az in SIDES:
        F = facing(tx + ax * v, tz + az * v, ax, az)
        for c in (-1, 1):
            for s in (5.9, 3.9):
                k.column(metal, F, c * s, 0.6, 46, 61, 0.55, 8)
            k.box(metal, (3.6, 2.6, 1.6), (c * 4.9, 43, 0.5), F)
            k.box(metal, (2.0, 13, 0.6), (c * 5.6, 63.6, 0.2), F)
        bowed(k, dark, metal, F, 0, 47, 58.6, 1.9, 0.5)
        k.cornice(metal, F, -v, v, [(0, 60.8), (1.2, 61.6), (1.2, 62.4), (0, 63)])
        clockface(k, dark, gold, gold, off(F, 0.3), 69.6, 3.9)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(gold, [F(math.sin(a) * r, 69.6 + math.cos(a) * r, 0.5) for r in (3.0, 3.7)], 0.13, 4, caps=False)
        gable(k, metal, F, 0, 75.4, 4.6, 2.0, 1.0)
        k.cornice(metal, F, -v, v, [(0, 76.4), (0.6, 76.8), (1.4, 77.8), (1.4, 78.6), (0, 78.9)])
        fence(k, metal, F, -v - 0.6, v + 0.6, 78.6, 1.3, 0.6, 1.2)
        k.turned(metal, [(0.7, 78.6), (0.5, 80), (1.0, 81), (0.8, 82), (0.1, 83.4)], 7, F(v, 0, 0), angle=40)
    k.turned(metal, [(6.2, 78.6), (6.2, 81), (5.8, 81.2)], 16, (tx, 0, tz), angle=25)
    k.turned(metal, [(3.2, 81), (3.2, 95)], 12, (tx, 0, tz), angle=30)
    for i in range(8):
        F = around(TAU * (i + 0.5) / 8, 5.0, 0, tx, tz)
        k.column(metal, F, 0, 0, 81.2, 94.4, 0.62, 8)
    k.turned(metal, [(4.0, 94.2), (5.8, 94.6), (6.3, 95.8), (6.3, 96.6), (5.4, 96.9), (5.4, 98)], 16, (tx, 0, tz), angle=25)
    k.turned(green, [(5.6, 98), (6.0, 100), (5.6, 103), (4.2, 106), (2.4, 108), (1.9, 108.6)], 16, (tx, 0, tz), angle=40)
    k.turned(green, [(1.9, 108.4), (1.5, 109), (1.5, 113), (2.1, 113.4), (1.9, 114.6), (1.0, 116.4), (0.6, 119), (0.14, 128)], 10, (tx, 0, tz), angle=35)
    k.ball(gold, 0.75, (tx, 128.2, tz), segs=9, rings=7)
    k.box(gold, (0.2, 3.2, 0.2), (tx, 128.8, tz))
    k.box(gold, (0.2, 0.2, 1.6), (tx, 130.8, tz))
    return k.node("st-michaelis", 5.0, 0.52, 14)


BUILD = {"winter-palace": winter_palace, "stockholm-palace": stockholm_palace, "custom-house": custom_house, "four-courts": four_courts, "balmoral": balmoral, "st-giles": st_giles, "st-michaelis": st_michaelis}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
