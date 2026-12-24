"""Nice for City Drive, as europe.py: the red arcades of Place Massena, the Hotel Negresco with its pink dome, the Russian cathedral.
  python europe_nice.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_east import kokoshniks, onion  # noqa: E402
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched, hoop, off  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_siena import between  # noqa: E402
from europe_vienna import brow, round_pane, urn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, rail  # noqa: E402


# ------------------------------------------------------------------------ Place Massena
def leaves(k, m, trim, dark, F, s, y, w, h, d=0.0):
    """A window of the south: its painted frame, and a pair of shutters folded back against the wall."""
    pane(k, trim, dark, F, s, y, w, h, 0.17, d, False, False)
    k.poly(trim, F(s - 0.04, y, d + 0.1), F(s + 0.04, y, d + 0.1), F(s + 0.04, y + h, d + 0.1), F(s - 0.04, y + h, d + 0.1))
    k.box(trim, (2 * w + 0.6, 0.14, 0.26), (s, y - 0.14, d + 0.1), F)
    for e in (-1, 1):
        a, b = s + e * (w + 0.06), s + e * (w * 2.0 + 0.04)
        k.grid(m, [[F(q, t, d + v) for q, v in ((min(a, b), 0.1), (min(a, b), 0.19), (max(a, b), 0.19), (max(a, b), 0.1))] for t in (y + 0.02, y + h - 0.02)], angle=20)


def balcony(k, iron, stone, F, s, y, w, d=0.0, deep=0.95):
    """A slab on two brackets and its iron rail."""
    k.box(stone, (2 * w, 0.18, deep), (s, y - 0.18, d + deep / 2), F)
    for e in (-1, 1):
        k.box(stone, (0.22, 0.42, deep * 0.7), (s + e * w * 0.72, y - 0.58, d + deep * 0.35), F)
    pts = [F(s - w, y + 0.95, d), F(s - w, y + 0.95, d + deep), F(s + w, y + 0.95, d + deep), F(s + w, y + 0.95, d)]
    k.pipe(iron, pts, 0.035, 4, caps=False)
    n = max(3, round(2 * w / 0.4))
    for i in range(n + 1):
        q = mix(s - w, s + w, i / n)
        k.poly(iron, F(q - 0.025, y, d + deep), F(q + 0.025, y, d + deep), F(q + 0.025, y + 0.95, d + deep), F(q - 0.025, y + 0.95, d + deep))


def massena():
    # heading 335: x up the avenue, away from the sea; z to the old town. The blocks round the square stand on the map's own outlines.
    k = Kit()
    red, orange, wine = mat("nm_red", 0xC05044, 0.94), mat("nm_orange", 0xC75A3A, 0.94), mat("nm_wine", 0xB54A42, 0.94)
    honey, trim, white = mat("nm_honey", 0xDB9A63, 0.94), mat("nm_trim", 0xE6CB95, 0.92), mat("nm_white", 0xDAD5CA, 0.93)
    mint, mint2, dark = mat("nm_mint", 0x8FB3A2, 0.85), mat("nm_mint2", 0x7D9F93, 0.85), mat("nm_dark", 0x2B3034, 0.35, 0.2)
    tile, iron, shop = mat("nm_tile", 0xB4613F, 0.93), mat("nm_iron", 0x2A2C2E, 0.6), mat("nm_shop", 0x4B4540, 0.5, 0.1)
    vault, glow, floor = mat("nm_vault", 0xE9DDC4, 0.95), mat("nm_glow", 0xD9A24B, 0.9), mat("nm_floor", 0xB9B2A6, 0.96)
    pink, water, stone = mat("nm_pink", 0xB0566B, 0.6, 0.1), mat("nm_water", 0x5E93A0, 0.12, 0.2), mat("nm_stone", 0xC9B898, 0.93)
    foam = mat("nm_foam", 0xEAF3F6, 0.55)
    G, TOP, DEEP = 7.0, 21.4, 4.6
    count = [0]

    def front(p, q, inside, paint, arcade=True, grand=False, ends=(False, False)):
        """One side of a block, from p to q: arches below (one can drive through them), three rows of shuttered windows."""
        F, half = between(p, q, inside)
        n = max(1, round(2 * half / 4.65))
        w = 2 * half / n
        if arcade:
            for i in range(n):
                s = -half + w * (i + 0.5)
                a, b, r = s - w / 2, s + w / 2, w * 0.36
                spring = 4.45
                # The white piers, then the painted wall round the arch.
                for x0, x1 in ((a, s - r), (s + r, b)):
                    k.grid(white, [[F(x1 if x0 == a else x0, y, -0.95), F(x1 if x0 == a else x0, y, 0.12)] + [F(x0 if x0 == a else x1, y, 0.12)] for y in (-0.6, spring)], angle=20)
                k.arch(paint, F, a, b, spring, G, s, r, spring, spring, 0.95, 7, (0.3, 0.1), inside=trim)
                k.box(white, (w - 2 * r + 0.24, 0.24, 1.2), (a, spring - 0.12, -0.42), F)
            k.poly(vault, F(-half, G - 0.35, 0), F(half, G - 0.35, 0), F(half, G - 0.35, -DEEP), F(-half, G - 0.35, -DEEP))
            wall(k, glow, F, -half, half, 3.9, G - 0.35, -DEEP, 4.6)
            wall(k, shop, F, -half, half, -0.6, 3.9, -DEEP, 4.6)
            for i in range(n):
                s = -half + w * (i + 0.5)
                k.poly(dark, F(s - w * 0.4, 0.4, 0.08 - DEEP), F(s + w * 0.4, 0.4, 0.08 - DEEP), F(s + w * 0.4, 3.5, 0.08 - DEEP), F(s - w * 0.4, 3.5, 0.08 - DEEP))
            for s, shut in ((-half, ends[0]), (half, ends[1])):
                if shut:
                    k.poly(shop, F(s, -0.6, -0.95), F(s, G, -0.95), F(s, G, -DEEP), F(s, -0.6, -DEEP))
        else:
            wall(k, paint, F, -half, half, -0.6, G, 0, 4)
            for i in range(n):
                s = -half + w * (i + 0.5)
                arched(k, trim, F, s, 0.1, 5.4, w * 0.36, 0.05)
                arched(k, dark, F, s, 0.1, 5.1, w * 0.3, 0.1)
        top = TOP - (0.0 if not grand else 0.3)
        wall(k, honey if grand else paint, F, -half, half, G, top, 0, 4)
        k.cornice(trim, F, -half - 0.2, half + 0.2, [(0, G - 0.15), (0.26, G), (0.26, G + 0.24), (0.1, G + 0.4), (0, G + 0.4)], False)
        k.cornice(trim, F, -half - 0.5, half + 0.5, [(0, top - 0.7), (0.24, top - 0.5), (0.7, top), (0.75, top + 0.32), (0, top + 0.4)], False)
        for i in range(n):
            s = -half + w * (i + 0.5)
            # The brackets under the string course.
            if arcade:
                for e in (-0.3, 0, 0.3):
                    k.box(trim, (0.2, 0.34, 0.2), (s + e * w, G - 0.5, 0.08), F)
            count[0] += 1
            for j, (y, h) in enumerate(((8.5, 2.7), (12.7, 2.6), (16.8, 2.2))):
                leaves(k, mint if (i + j * 2) % 5 else mint2, trim, dark, F, s, y, 0.56, h)
                if grand:
                    brow(k, trim, F, s, y + h + 0.32, 0.95, 0, 1 if j == 0 else 0)
                elif j < 2:
                    k.box(trim, (1.7, 0.16, 0.28), (s, y + h + 0.26, 0.12), F)
            if grand:
                upright(k, trim, F, s - w / 2, G + 0.4, top - 0.7, 0.5, 0, 0.16)
            elif count[0] % 4 == 1:
                balcony(k, iron, trim, F, s, 8.4, 1.5)
        if grand:
            rail(k, trim, F, -half, half, top + 0.4, 1.15, 0.35, 0.85)
            for i in range(0, n + 1, 2):
                urn(k, trim, *F(-half + w * i, top + 1.6, 0.35), 1.2)
        return F, half

    def roof(corners, y=TOP, rise=2.7):
        """Tiles sloping up from every wall to a flat middle no one sees."""
        cx, cz = sum(p[0] for p in corners) / len(corners), sum(p[1] for p in corners) / len(corners)
        out = [(mix(x, cx, -0.7 / max(1, math.dist((x, z), (cx, cz)))), mix(z, cz, -0.7 / max(1, math.dist((x, z), (cx, cz))))) for x, z in corners]
        t = [min(0.8, 6.5 / max(1, math.dist(p, (cx, cz)))) for p in corners]
        up = [(mix(x, cx, q), mix(z, cz, q)) for (x, z), q in zip(corners, t)]
        k.grid(tile, [[(x, y + 0.35, z) for x, z in out], [(x, y + rise, z) for x, z in up]], True, 20)
        k.poly(tile, *[(x, y + rise, z) for x, z in up])

    def chimneys(corners, n, rnd):
        for i in range(n):
            j = rnd.randrange(len(corners))
            p, q = corners[j], corners[(j + 1) % len(corners)]
            t = rnd.uniform(0.2, 0.8)
            cx, cz = sum(c[0] for c in corners) / len(corners), sum(c[1] for c in corners) / len(corners)
            x, z = mix(mix(p[0], q[0], t), cx, 0.34), mix(mix(p[1], q[1], t), cz, 0.34)
            k.box(paints[i % 3], (1.5, 2.4, 0.8), (x, TOP + 1.2, z))
            k.box(tile, (1.7, 0.2, 1.0), (x, TOP + 3.6, z))

    paints = (red, orange, wine)
    rnd = random.Random(6)

    def block(corners, paint, fronts):
        """A block on its outline; fronts: { side: ( arcade, grand, paint ) }, the others plain."""
        cx, cz = sum(p[0] for p in corners) / len(corners), sum(p[1] for p in corners) / len(corners)
        for i, p in enumerate(corners):
            q = corners[(i + 1) % len(corners)]
            arc, grand, col = fronts.get(i, (False, False, None))
            if i in fronts:
                front(p, q, (cx, cz), col or paint, arc, grand, (True, True))
            else:
                F, half = between(p, q, (cx, cz))
                wall(k, paint, F, -half, half, -0.6, TOP, 0, 5)
        roof(corners)
        chimneys(corners, 4, rnd)

    # The square's two sides: red at the ends, the honey-coloured middle with its balustrade.
    for sgn, z0, z1, wide, narrow in ((-1, -58.9, -88.5, (44.6, 107.0), (43, 111)), (1, -3.6, 21.0, (44.5, 107.9), (43.5, 108.6))):
        a, b = wide
        cut = (a, a + 18.6, b - 18.6, b)
        paint = wine if sgn < 0 else orange
        for i in range(3):
            front((cut[i], z0), (cut[i + 1], z0), ((a + b) / 2, z1), paint, True, i == 1, (i == 0, i == 2))
        front((a, z0), (narrow[0], z1), (b, z1), paint, False)
        front((b, z0), (narrow[1], z1), (a, z1), paint, True, ends=(True, True))
        F, half = between((narrow[0], z1), (narrow[1], z1), ((a + b) / 2, z0))
        wall(k, paint, F, -half, half, -0.6, TOP, 0, 5)
        ring = [(a, z0), (b, z0), (narrow[1], z1), (narrow[0], z1)]
        roof(ring)
        chimneys(ring, 7, rnd)
    # Where the avenue leaves: the two great red blocks, face to face.
    block([(125.7, -38), (125.6, -78.5), (142.2, -77.4), (154.6, -74.5), (154.3, -38)], wine, {0: (True, False, wine), 4: (True, False, wine)})
    block([(126.3, -24.9), (200.8, -24.4), (200.5, 30.1), (126, 27.8)], orange, {0: (True, False, orange), 3: (True, False, orange), 2: (False, False, orange)})
    # The half moon to the south, round the fountain.
    west = [(-78.7, -78.1), (-86.3, -74.1), (-91.6, -70.8), (-97.5, -65.5), (-104.8, -56.1), (-108.9, -46.1)]
    east = [(-108.6, -20.2), (-106.7, -14.1), (-101.5, -3.6), (-96.6, 3), (-88.5, 9.1)]
    for line, back, paint in ((west, [(-124.5, -53.6), (-111, -77.5), (-99, -93)], red), (east, [(-101.5, 27), (-115, 17), (-122.5, -6), (-124, -23)], wine)):
        ring = line + back
        inside = (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
        for p, q in zip(line, line[1:]):
            front(p, q, inside, paint, True)
        backs = list(zip(ring[len(line) - 1:], ring[len(line):] + ring[:1]))
        for j, (p, q) in enumerate(backs):
            # (Only the side street's wall is seen, the others stand against their neighbours.)
            if j == (0 if line is west else len(backs) - 1):
                front(p, q, inside, paint, False)
            else:
                F, half = between(p, q, inside)
                wall(k, paint, F, -half, half, -0.6, TOP, 0, 6)
        roof(ring)
        chimneys(ring, 5, rnd)
    # The house with the pink dome, its narrow end to the fountain.
    ring = [(-80.4, 13.4), (-74.4, 15.7), (-76.4, 49.5), (-77.4, 72), (-98.7, 58.5), (-88.9, 41.8), (-96.8, 37.1)]
    inside = (-85, 38)
    H = 23.5
    for i, p in enumerate(ring):
        q = ring[(i + 1) % len(ring)]
        F, half = between(p, q, inside)
        wall(k, red, F, -half, half, -0.6, H, 0, 4)
        k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, H - 0.9), (0.3, H - 0.6), (0.8, H - 0.1), (0.85, H + 0.3), (0, H + 0.4)], False)
        for y in (4.4, 8.6, 19.0):
            k.cornice(trim, F, -half, half, [(0, y - 0.2), (0.2, y), (0.2, y + 0.24), (0, y + 0.36)], False)
        if i == 0:
            for j, y in enumerate((0.3, 5.2, 9.4, 13.8, 19.8)):
                h = 3.6 if j == 0 else 2.9 if j < 4 else 2.2
                if j in (1, 3):
                    arched(k, trim, F, 0, y, y + h + 0.55, 2.3, 0.05)
                    arched(k, dark, F, 0, y, y + h + 0.3, 2.0, 0.1)
                else:
                    pane(k, trim, dark, F, 0, y, 2.0, h, 0.3)
                for s in (-0.7, 0.7):
                    k.poly(trim, F(s - 0.05, y, 0.14), F(s + 0.05, y, 0.14), F(s + 0.05, y + h - 0.4, 0.14), F(s - 0.05, y + h - 0.4, 0.14))
                if 0 < j < 4:
                    balcony(k, iron, trim, F, 0, y - 0.1, 2.5, 0, 0.7)
            for e in (-1, 1):
                for j in range(12):
                    k.box(trim, (0.55 if j % 2 else 0.8, 1.7, 0.2), (e * (half - 0.36), j * 1.95, 0.02), F)
        else:
            n = max(1, round(2 * half / 3.7))
            for s in spread(-half, half, 3.7):
                pane(k, trim, dark, F, s, 0.3, 1.2, 3.2, 0.2)
                for j, y in enumerate((5.3, 9.6, 14.0, 19.8)):
                    leaves(k, mint, trim, dark, F, s, y, 0.6, 2.5 if j < 3 else 2.0)
                    if j in (0, 1, 2) and i in (1, 6):
                        balcony(k, iron, trim, F, s, y - 0.1, 1.5, 0, 0.6)
    roof(ring, H, 2.4)
    x, z = -79.6, 17.6
    k.turned(trim, [(3.6, H), (3.6, H + 3.4), (3.95, H + 3.7), (3.95, H + 4.1), (3.5, H + 4.3)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, 3.6 * math.cos(math.pi / 8), 0, x, z)
        arched(k, dark, F, 0, H + 0.6, H + 3.2, 0.75, 0.06)
        urn(k, trim, *F(1.45, H + 4.1, 0.1), 1.3)
    k.turned(pink, [(3.45, H + 4.2), (3.5, H + 5.4), (3.2, H + 6.9), (2.4, H + 8.3), (1.2, H + 9.3), (0.5, H + 9.6)], 24, (x, 0, z), angle=50)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(trim, [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in ((3.5, H + 4.2), (3.56, H + 5.4), (3.25, H + 6.9), (2.44, H + 8.35), (1.2, H + 9.4))], 0.1, 4, caps=False)
    k.turned(trim, [(0.55, H + 9.5), (0.6, H + 10.3), (0.8, H + 10.5), (0.1, H + 11.2), (0.05, H + 13.4)], 8, (x, 0, z), angle=30)
    # The fountain in the half moon: a wide low basin, a drum of yellow stone, the jets.
    x, z = -70.0, -31.0
    k.turned(stone, [(12.6, -0.5), (12.6, 0.62), (12.9, 0.7), (12.9, 1.0), (12.0, 1.06), (12.0, 0.4)], 40, (x, 0, z), angle=25)
    k.poly(water, *[(x + math.cos(TAU * i / 40) * 12.0, 0.72, z + math.sin(TAU * i / 40) * 12.0) for i in range(40)])
    k.turned(stone, [(4.3, 0.3), (4.3, 1.1), (4.7, 1.3), (4.7, 2.7), (4.9, 2.8), (4.9, 3.05), (4.3, 3.1), (4.3, 2.8)], 16, (x, 0, z), angle=25)
    k.poly(water, *[(x + math.cos(TAU * i / 16) * 4.3, 2.95, z + math.sin(TAU * i / 16) * 4.3) for i in range(16)])
    for ring_, n, h, r in ((3.2, 14, 4.2, 0.15), (1.5, 7, 5.6, 0.18)):
        for i in range(n):
            a = TAU * i / n
            px, pz = x + math.cos(a) * ring_, z + math.sin(a) * ring_
            k.turned(foam, [(r * 0.7, 2.9), (r, 2.9 + h * 0.4), (r * 1.7, 2.9 + h * 0.75), (r * 1.9, 2.9 + h * 0.9), (r * 0.5, 2.9 + h)], 5, (px, 0, pz), angle=60)
    for i in range(18):
        a = TAU * i / 18
        k.pipe(foam, [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in ((4.9, 2.85), (5.5, 2.5), (5.9, 1.6), (6.1, 0.72))], [0.05, 0.08, 0.1, 0.16], 4, caps=False)
    return k.node("place-massena", 6.0, 0.5, 12, broad=True)


# ------------------------------------------------------------------------ the Hotel Negresco
def negresco():
    # heading 180: x to the sea, z west along it. The round tower with the dome stands on the corner to the east.
    k = Kit()
    white, trim, shadow = mat("ne_white", 0xEFEBE2, 0.92), mat("ne_trim", 0xF7F4EC, 0.9), mat("ne_shadow", 0xDAD4C8, 0.93)
    pink, rose, green = mat("ne_pink", 0xD4978F, 0.75), mat("ne_rose", 0xC98379, 0.75), mat("ne_green", 0x8FB8A6, 0.7, 0.15)
    dark, iron, gold = mat("ne_dark", 0x2E363D, 0.3, 0.25), mat("ne_iron", 0x3A3D40, 0.6), mat("ne_gold", 0xD9B25A, 0.4, 0.5)
    glass, blind = mat("ne_glass", 0x9DB7BE, 0.2, 0.3), mat("ne_blind", 0xC7A66F, 0.9)
    ring = [(26.4, -20.4), (41.6, 27.8), (38.0, 32.4), (-23.0, 32.4), (-26.3, 28.6), (-41.6, -23.6), (-39.0, -33.0), (12.4, -33.0)]
    inside = (0, 0)
    H = 19.6

    def bay(F, s, w, d=0.0, tall=True):
        """One window over another from the street to the eaves."""
        arched(k, shadow, F, s, 0.4, 5.0, w * 0.36, d + 0.04)
        arched(k, dark, F, s, 0.4, 4.8, w * 0.3, d + 0.09)
        round_pane(k, trim, dark, F, s, 6.5, 9.7, 0.72, 0.24, d)
        brow(k, trim, F, s, 10.1, 1.15, d, 2)
        balcony(k, iron, trim, F, s, 6.4, 1.35, d, 0.8)
        pane(k, trim, dark, F, s, 11.4, 0.7, 2.7, 0.22, d)
        k.box(trim, (1.9, 0.2, 0.35), (s, 14.45, d + 0.14), F)
        k.poly(iron, *[F(s + e * 0.8, y, d + 0.3) for e, y in ((-1, 11.4), (1, 11.4), (1, 12.2), (-1, 12.2))])
        pane(k, trim, dark, F, s, 15.6, 0.66, 2.1, 0.2, d)

    for i, p in enumerate(ring):
        q = ring[(i + 1) % len(ring)]
        F, half = between(p, q, inside)
        wall(k, white, F, -half, half, -0.8, H, 0, 3.6)
        # The ground floor in bands, the string courses, the big eaves.
        for y in (1.1, 1.9, 2.7, 3.5, 4.3):
            ledge(k, shadow, F, -half, half, y, 0.1, 0, 0.03)
        for y, d in ((5.3, 0.45), (10.6, 0.28), (14.9, 0.3)):
            k.cornice(trim, F, -half, half, [(0, y - 0.2), (d * 0.6, y - 0.08), (d, y + 0.1), (d, y + 0.3), (0, y + 0.42)], False)
        k.cornice(trim, F, -half - 0.8, half + 0.8, [(0, H - 0.9), (0.3, H - 0.6), (0.9, H - 0.1), (1.0, H + 0.25), (0, H + 0.4)], False)
        for s in spread(-half, half, 0.9):
            k.box(trim, (0.24, 0.34, 0.5), (s, H - 0.62, 0.35), F)
        rail(k, trim, F, -half, half, H + 0.35, 0.95, 0.45, 0.7)
        if half < 4:
            bay(F, 0, 3.4)
            continue
        cols = spread(-half + 0.6, half - 0.6, 4.1)
        w = (2 * half - 1.2) / len(cols)
        for j, s in enumerate(cols):
            bay(F, s, w)
            if j:
                # Flat columns two floors high between the windows.
                upright(k, trim, F, s - w / 2, 5.9, 14.0, 0.62, 0, 0.2)
                k.box(trim, (0.95, 0.6, 0.36), (s - w / 2, 14.0, 0.14), F)
                k.box(trim, (0.5, 0.7, 0.3), (s - w / 2, 9.0, 0.2), F)
        # The pink roof, steep and then flat, a dormer over each window: tall and round-headed, small above.
        base = off(F, 0, H + 0.3, -0.5)
        k.grid(pink, [[base(mix(-half, half, u / 12), y, d) for u in range(13)] for y, d in ((0, 0), (3.2, -0.75), (5.6, -1.7), (6.3, -2.6))], angle=30)
        ledge(k, green, base, -half, half, 5.9, 0.3, -2.2, -1.6)
        for j, s in enumerate(cols):
            D = off(base, s, 0, 0.25)
            k.box(trim, (1.9, 2.7, 1.6), (0, 0.1, -0.75), D)
            arched(k, dark, D, 0, 0.5, 2.6, 0.6, 0.1)
            k.poly(trim, D(-1.15, 2.8, 0.12), D(1.15, 2.8, 0.12), D(0, 3.55, 0.12))
            k.grid(trim, [[D(-1.15, 2.8, 0.12), D(0, 3.55, 0.12), D(1.15, 2.8, 0.12)], [D(-1.15, 2.8, -1.5), D(0, 3.55, -1.5), D(1.15, 2.8, -1.5)]], angle=20)
            if j % 2:
                k.box(green, (0.9, 1.2, 1.2), (0, 4.0, -1.6), D)
                k.poly(dark, *disc(D, 0.32, -0.96, 0, 4.6, 8))
    top = H + 6.6
    k.poly(shadow, *[(x * 0.92, top, z * 0.92) for x, z in ring])
    # Taller pavilions in the pink roof.
    for x, z, a, b in ((34, 14, 7, 9), (-33, -26, 8, 7), (-22, 22, 7, 8)):
        cube(k, white, x - a, x + a * 0.55, z - b, z + b, top - 2.0, top + 1.2, 4)
        slated(k, pink, x - a - 0.3, x + a * 0.55 + 0.3, z - b - 0.3, z + b + 0.3, top + 1.2, top + 4.2, 4, "z")
    for x, z in ((8, 20), (-6, -20), (-14, 4), (12, -4), (-30, 8)):
        k.box(white, (1.2, 3.2, 3.2), (x, top, z))
        k.box(rose, (1.4, 0.3, 3.4), (x, top + 3.2, z))
    # The round tower and its dome.
    x, z, r = 19.2, -25.4, 8.0
    n = 32
    k.turned(white, [(r, y) for y in (-0.8, 3, 6, 9, 12, 15, 18, 21, 24.4)], n, (x, 0, z), angle=30)
    for y, d in ((5.3, 0.5), (10.6, 0.3), (14.9, 0.34), (19.0, 0.9), (24.4, 0.7)):
        k.turned(trim, [(r, y - 0.3), (r + d * 0.5, y - 0.15), (r + d, y + 0.1), (r + d, y + 0.35), (r, y + 0.5)], n, (x, 0, z), angle=25)
    for y in (1.1, 1.9, 2.7, 3.5, 4.3):
        k.turned(shadow, [(r + 0.02, y), (r + 0.06, y + 0.05), (r + 0.02, y + 0.12)], n, (x, 0, z), angle=25)
    turn = math.atan2(-0.72, 0.69)
    for i in range(12):
        a = turn + TAU * i / 12
        # (Only the part of the drum that stands free of the wings, below their eaves.)
        F = around(a, r * math.cos(math.pi / n), 0, x, z)
        free = abs((a - turn + math.pi) % TAU - math.pi) < 1.75
        if free:
            if i == 0:
                arched(k, trim, F, 0, 0.2, 4.9, 1.75, 0.12)
                arched(k, dark, F, 0, 0.2, 4.6, 1.4, 0.18)
                # The fan of iron and glass over the door.
                k.grid(glass, [[F(q * math.cos(t), 4.3 + q * 0.42 * math.sin(t) + 0.1, 0.3 + (3.6 - q * 0.55) * 1.0 * math.sin(t)) for t in [math.pi * j / 10 for j in range(11)]] for q in (0.4, 1.4, 2.6)], angle=60)
                for j in range(11):
                    t = math.pi * j / 10
                    k.pipe(gold, [F(q * math.cos(t), 4.34 + q * 0.42 * math.sin(t) + 0.1, 0.3 + (3.6 - q * 0.55) * math.sin(t)) for q in (0.4, 1.4, 2.6)], 0.05, 4, caps=False)
                for e in (-1, 1):
                    k.column(trim, F, e * 2.35, 0.55, 0, 4.7, 0.34, 10)
            else:
                arched(k, shadow, F, 0, 0.4, 5.0, 1.3, 0.12)
                arched(k, dark, F, 0, 0.4, 4.8, 1.1, 0.17)
            round_pane(k, trim, dark, F, 0, 6.5, 9.7, 0.8, 0.26, 0.1)
            brow(k, trim, F, 0, 10.1, 1.25, 0.1, 2)
            balcony(k, iron, trim, F, 0, 6.4, 1.4, 0.1, 0.8)
            pane(k, trim, dark, F, 0, 11.4, 0.76, 2.7, 0.24, 0.1)
            pane(k, trim, dark, F, 0, 15.6, 0.7, 2.2, 0.22, 0.1)
            for e in (-1.95, 1.95):
                k.pipe(trim, [F(e, 5.9, 0.02), F(e, 14.0, 0.02)], 0.3, 8, caps=False)
                k.box(trim, (0.85, 0.55, 0.7), (e, 14.0, 0.1), F)
        pane(k, trim, dark, F, 0, 20.4, 0.8, 2.7, 0.26, 0.1)
        for e in (-1.6, 1.6):
            k.pipe(trim, [F(e, 19.6, 0.05), F(e, 23.9, 0.05)], 0.24, 8, caps=False)
    # (the balcony all the way round it)
    k.turned(trim, [(r + 0.2, 19.4), (r + 1.0, 19.4), (r + 1.0, 19.6), (r + 0.2, 19.6)], n, (x, 0, z), angle=25)
    for i in range(48):
        F = around(TAU * i / 48, r + 0.9, 0, x, z)
        k.box(trim, (0.2, 0.8, 0.16), (0, 19.6, 0), F)
    k.turned(trim, [(r + 0.75, 20.3), (r + 1.05, 20.3), (r + 1.05, 20.5), (r + 0.75, 20.5)], n, (x, 0, z), angle=25)
    dome = [(8.1, 24.8), (8.25, 26.2), (7.95, 28.0), (7.2, 29.9), (5.9, 31.7), (4.2, 33.0), (2.6, 33.7)]
    k.turned(pink, dome, 48, (x, 0, z), angle=50)
    at = lambda y: next(mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])) for a, b in zip(dome, dome[1:]) if a[1] <= y <= b[1])  # noqa: E731
    for i in range(12):
        a = turn + TAU * (i + 0.5) / 12
        k.pipe(rose, [(x + math.cos(a) * (q + 0.03), y, z + math.sin(a) * (q + 0.03)) for q, y in dome], 0.13, 4, caps=False)
        F = around(turn + TAU * i / 12, 0, 0, x, z)
        # Round windows in green frames under the ribs.
        q = at(27.6)
        k.grid(green, [[F(math.cos(t) * e, 27.6 + math.sin(t) * e, q + g) for t in [TAU * j / 12 for j in range(12)]] for e, g in ((1.0, -0.35), (1.0, 0.3), (0.7, 0.3), (0.7, 0.05))], True, 30)
        k.poly(dark, *disc(F, 0.7, q + 0.08, 0, 27.6, 12))
        k.box(green, (1.5, 0.35, 0.8), (0, 26.2, q + 0.2), F)
        k.poly(green, F(-0.5, 28.5, q + 0.1), F(0.5, 28.5, q + 0.1), F(0, 29.6, q - 0.35))
    k.turned(green, [(3.0, 33.4), (3.0, 34.0), (2.5, 34.2), (2.4, 35.4), (2.7, 35.6), (2.5, 36.1), (1.5, 37.1), (0.7, 38.2), (0.5, 39.0), (0.15, 39.4)], 16, (x, 0, z), angle=30)
    for i in range(8):
        F = around(TAU * i / 8, 2.42, 0, x, z)
        k.poly(dark, F(-0.45, 34.3, 0.04), F(0.45, 34.3, 0.04), F(0.45, 35.3, 0.04), F(-0.45, 35.3, 0.04))
    k.pipe(iron, [(x, 39.2, z), (x, 45, z)], 0.07, 5)
    for i, c in enumerate((mat("ne_f1", 0x2B4C8C, 0.9), trim, mat("ne_f2", 0xC23A3A, 0.9))):
        k.grid(c, [[(x + 0.05 * math.sin(3 * q), y, z + q) for q in (0.1 + i * 0.9, 1.0 + i * 0.9)] for y in (42.9, 44.8)])
    # The awnings and the doorman's step along the sea front.
    F, half = between(ring[0], ring[1], inside)
    for s in spread(-half + 0.6, half - 0.6, 4.1)[1:]:
        k.grid(blind, [[F(s - 1.5, 4.5, 0.1), F(s + 1.5, 4.5, 0.1)], [F(s - 1.5, 3.5, 1.5), F(s + 1.5, 3.5, 1.5)], [F(s - 1.5, 3.2, 1.5), F(s + 1.5, 3.2, 1.5)]], angle=20)
    return k.node("negresco", 5.0, 0.5, 14, broad=True)


# ------------------------------------------------------------------------ St Nicholas, the Russian cathedral
def keel(F, s, y, half, rise, d, n=6):
    """A Russian gable's outline: round shoulders drawn up to a point, from its left foot to its right."""
    left = [(-half, y), (-half * 1.02, y + rise * 0.24), (-half * 0.9, y + rise * 0.48), (-half * 0.62, y + rise * 0.68), (-half * 0.28, y + rise * 0.82), (0, y + rise)]
    return [F(s + q, t, d) for q, t in left] + [F(s - q, t, d) for q, t in left[-2::-1]]


def keeled(k, m, back, F, s, y, half, rise, d0, d1, w=0.3):
    """Such a gable as a moulding with something in it."""
    k.poly(back, *keel(F, s, y, half - w * 0.6, rise - w, d0 + 0.05))
    k.grid(m, [keel(F, s, y, half, rise, d0), keel(F, s, y, half, rise, d1), keel(F, s, y, half - w, rise - w * 1.4, d1), keel(F, s, y, half - w, rise - w * 1.4, d0 + 0.05)], angle=30)


def st_nicholas():
    # heading 239: +x its west front with a porch at each corner, turned outwards; the great dome over the middle.
    k = Kit()
    brick, brick2, white = mat("sn_brick", 0xB9653F, 0.93), mat("sn_brick2", 0xC97B4C, 0.93), mat("sn_white", 0xEDE6D6, 0.9)
    trim, grey, granite = mat("sn_trim", 0xF4EFE2, 0.88), mat("sn_grey", 0xC5C0B6, 0.94), mat("sn_granite", 0x8C8684, 0.6)
    green, teal, leaf = mat("sn_green", 0x1F5B4F, 0.35, 0.15), mat("sn_teal", 0x2F7F74, 0.4, 0.1), mat("sn_leaf", 0x6FA583, 0.5)
    gold, blue, dark = mat("sn_gold", 0xE4B84C, 0.28, 0.6), mat("sn_blue", 0x3E5C78, 0.5, 0.1), mat("sn_dark", 0x2A2E30, 0.4, 0.2)
    tile, mosaic, bronze = mat("sn_tile", 0xB0532F, 0.9), mat("sn_mosaic", 0x2C4468, 0.5), mat("sn_bronze", 0x9A8466, 0.45, 0.35)
    lattice = mat("sn_lattice", 0x8A8152, 0.5, 0.2)

    def window(F, s, y0, y1, half, d=0.0, head=True):
        """A window in its white frame of beads, a little keel over it."""
        arched(k, trim, F, s, y0 - 0.2, y1 + 0.36, half + 0.36, d + 0.06)
        arched(k, lattice, F, s, y0, y1, half, d + 0.12)
        hoop(k, trim, F, s, y1 - half, half, 0.3, d, d + 0.28)
        for e in (-1, 1):
            k.pipe(trim, [F(s + e * (half + 0.24), y0, d + 0.12), F(s + e * (half + 0.24), y1 - half, d + 0.12)], 0.13, 6, caps=False)
            for t in (0.3, 0.62):
                k.ball(trim, 0.2, F(s + e * (half + 0.24), mix(y0, y1 - half, t), d + 0.14), segs=6, rings=4)
        k.box(trim, (2 * half + 1.1, 0.24, 0.42), (s, y0 - 0.42, d + 0.15), F)
        if head:
            k.poly(trim, F(s - half * 0.5, y1 + 0.25, d + 0.2), F(s + half * 0.5, y1 + 0.25, d + 0.2), F(s + half * 0.34, y1 + 0.7, d + 0.2), F(s, y1 + 1.15, d + 0.2), F(s - half * 0.34, y1 + 0.7, d + 0.2))

    def frieze(F, half, y, h=0.8, d=0.06):
        """A band of green majolica between white mouldings."""
        k.poly(teal, F(-half, y, d), F(half, y, d), F(half, y + h, d), F(-half, y + h, d))
        n = max(2, round(2 * half / 0.8))
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            k.poly(leaf, F(s - 0.26, y + h / 2, d + 0.03), F(s, y + 0.12, d + 0.03), F(s + 0.26, y + h / 2, d + 0.03), F(s, y + h - 0.12, d + 0.03))
        for q in (y - 0.3, y + h):
            ledge(k, trim, F, -half - 0.05, half + 0.05, q, 0.3, 0, 0.3)

    # ---- the body: white stone below, brick above, green tiles under the eaves.
    x0, x1, zw = -12.8, 10.0, 9.8
    for name, F, half in onto(x0, x1, -zw, zw):
        wall(k, grey, F, -half, half, -1.5, 1.6, 0.16, 3)
        ledge(k, trim, F, -half, half, 1.5, 0.24, 0, 0.3)
        wall(k, white, F, -half, half, 1.6, 5.0, 0.05, 3)
        ledge(k, trim, F, -half, half, 4.95, 0.28, 0, 0.24)
        wall(k, brick, F, -half, half, 5.0, 12.4, 0, 3)
        frieze(F, half, 10.6)
        k.cornice(trim, F, -half - 0.5, half + 0.5, [(0, 11.9), (0.25, 12.1), (0.6, 12.4), (0.6, 12.7), (0, 12.8)], False)
        for e in (-1, 1):
            k.box(trim, (0.8, 10.4, 0.36), (e * (half - 0.35), 1.6, 0.02), F)
        if name in "NS":
            for s in (-half * 0.66, -half * 0.34, half * 0.66):
                window(F, s, 2.6, 6.0, 0.62)
            # A side door under a deep arch, its steps.
            s = half * 0.16
            arched(k, trim, F, s, 0.9, 6.9, 1.9, 0.1)
            for q, e in ((1.62, 0.5), (1.3, 0.34)):
                hoop(k, trim, F, s, 4.9, q, 0.24, 0, e)
                for g in (-1, 1):
                    k.pipe(trim, [F(s + g * (q + 0.12), 0.9, e * 0.6), F(s + g * (q + 0.12), 4.9, e * 0.6)], 0.15, 6, caps=False)
            arched(k, dark, F, s, 0.9, 6.1, 1.2, 0.16)
            k.poly(trim, F(s - 0.6, 6.7, 0.3), F(s + 0.6, 6.7, 0.3), F(s + 0.4, 7.5, 0.3), F(s, 8.3, 0.3), F(s - 0.4, 7.5, 0.3))
            for j in range(6):
                k.box(grey, (3.4 + 0.5 * j, 0.36, 0.6 + 0.5 * j), (s, 0.72 - 0.38 * j, 0.3 + 0.25 * j), F)
            # The white gable that breaks the eaves.
            keeled(k, trim, white, F, s, 12.4, 2.6, 3.0, -0.6, 0.3, 0.5)
            for q in (-0.8, 0.8):
                keeled(k, trim, teal, F, s + q, 12.6, 0.7, 1.3, 0.0, 0.22, 0.16)
    k.grid(tile, [[(x0 - 0.5, 12.75, -zw - 0.5), (x1 + 0.5, 12.75, -zw - 0.5), (x1 + 0.5, 12.75, zw + 0.5), (x0 - 0.5, 12.75, zw + 0.5)], [(-9.5, 15.2, -6.3), (6.0, 15.2, -6.3), (6.0, 15.2, 6.3), (-9.5, 15.2, 6.3)]], True, 20)
    k.poly(tile, (-9.5, 15.2, -6.3), (6, 15.2, -6.3), (6, 15.2, 6.3), (-9.5, 15.2, 6.3))
    # The three round ends to the east.
    for z, r in ((0, 4.0), (-6.3, 2.5), (6.3, 2.5)):
        for m, prof in ((grey, [(r + 0.12, -1.5), (r + 0.12, 1.6)]), (white, [(r + 0.04, 1.6), (r + 0.04, 5.0)]), (brick, [(r, 5.0), (r, 9.6)]), (trim, [(r, 9.3), (r + 0.4, 9.6), (r + 0.4, 9.9), (r, 10.0)]), (tile, [(r + 0.4, 9.9), (r * 0.6, 11.2), (0.1, 11.9)])):
            k.turned(m, prof, 14, (x0, 0, z), a0=math.pi / 2, a1=math.pi * 1.5, angle=25)
        for i in range(3):
            window(around(math.pi / 2 + math.pi * (i + 0.5) / 3, r * math.cos(math.pi / 28), 0, x0, z), 0, 2.8, 6.2, 0.5)

    # ---- the cube in the middle, its frieze, the petals and the five green domes.
    cx, h, top = -3.0, 6.1, 22.4
    for name, F, half in onto(cx - h, cx + h, -h, h):
        wall(k, brick, F, -half, half, 13.0, top, 0, 3)
        ledge(k, trim, F, -half, half, 14.6, 0.35, 0, 0.3)
        for e in (-1, 1):
            k.pipe(brick2, [F(e * (half - 0.1), 13, -0.1), F(e * (half - 0.1), top, -0.1)], 0.55, 8, caps=False)
            k.box(dark, (0.3, 0.9, 0.1), (e * (half - 1.2), 18.4, 0.03), F)
            k.box(dark, (0.3, 0.9, 0.1), (e * (half - 1.2), 16.2, 0.03), F)
        for s in (-1.65, 0, 1.65):
            pane(k, trim, lattice, F, s, 15.6, 0.5, 2.9, 0.18)
            keeled(k, trim, teal, F, s, 18.6, 0.85, 1.5, 0.0, 0.26, 0.2)
        frieze(F, half, 20.7, 0.95)
        k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, top - 0.6), (0.25, top - 0.4), (0.5, top), (0.5, top + 0.3), (0, top + 0.35)], False)
    k.poly(white, (cx - h, top + 0.3, -h), (cx + h, top + 0.3, -h), (cx + h, top + 0.3, h), (cx - h, top + 0.3, h))
    # Petals up to the drum.
    for r, y, n, rise, turn in ((5.7, top + 0.2, 16, 1.7, 0.0), (4.9, top + 1.4, 14, 1.6, 0.2), (4.0, top + 2.5, 12, 1.5, 0.0)):
        kokoshniks(k, trim, teal, cx, 0, r, y, n, rise, turn, 0.3)
        k.turned(white, [(r * 0.97, y - 0.2), (r * 0.97, y + rise * 0.7), (r * 0.8, y + rise)], 16, (cx, 0, 0), angle=30)

    def drum(x, z, r, y0, y1, n, big, m=green):
        k.turned(brick, [(r, y0), (r, y1)], n * 2, (x, 0, z), angle=30)
        for i in range(n):
            F = around(TAU * i / n, r, 0, x, z)
            w = math.pi * r / n
            arched(k, trim, F, 0, y0 + 0.4, y1 - 0.7, w * 0.62, 0.05, 6)
            arched(k, dark, F, 0, y0 + 0.6, y1 - 0.9, w * 0.4, 0.09, 6)
            q = around(TAU * (i + 0.5) / n, r, 0, x, z)
            k.pipe(trim, [q(0, y0, 0.02), q(0, y1 - 0.3, 0.02)], w * 0.17, 6, caps=False)
        k.turned(trim, [(r, y1 - 0.6), (r + r * 0.12, y1 - 0.4), (r + r * 0.2, y1 - 0.1), (r + r * 0.2, y1 + 0.1), (r * 0.7, y1 + 0.3)], n * 2, (x, 0, z), angle=25)
        tall = big * 2.05
        onion(k, (m, teal) if m is green else (m, m), x, z, big, y1 + 0.1, y1 + 0.1 + tall, "swirl", 14, gold, 0.95 if big > 2.5 else 0.7)
        k.turned(gold, [(big * 0.24, y1 + tall * 0.8), (big * 0.13, y1 + tall * 0.92), (0.08, y1 + tall * 1.04)], 8, (x, 0, z), angle=40)

    drum(cx, 0, 3.0, top + 3.0, top + 8.4, 12, 3.9)
    for ex in (-1, 1):
        for ez in (-1, 1):
            x, z = cx + ex * 4.7, ez * 4.7
            kokoshniks(k, trim, teal, x, z, 2.0, top + 0.3, 8, 1.4, 0, 0.24)
            k.turned(white, [(1.9, top + 0.1), (1.9, top + 1.3), (1.35, top + 2.0)], 12, (x, 0, z), angle=30)
            drum(x, z, 1.22, top + 1.6, top + 5.0, 8, 1.95)

    # ---- the bell tower over the west front, open arches under its petals, a small dome of brown scales.
    bx, b = 7.3, 3.4
    for name, F, half in onto(bx - b, bx + b, -b, b):
        wall(k, brick, F, -half, half, 12.0, 15.4, 0, 3)
        ledge(k, trim, F, -half - 0.1, half + 0.1, 15.1, 0.45, 0, 0.4)
        k.arch(white, F, -half, half, 15.4, 21.0, 0, 1.35, 18.3, 15.9, 0.9, 10, (0.35, 0.3), inside=trim)
        for e in (-1, 1):
            k.pipe(trim, [F(e * 1.95, 15.6, 0.15), F(e * 1.95, 18.3, 0.15)], 0.34, 8, caps=False)
            for y in (15.6, 18.0):
                k.box(trim, (0.95, 0.35, 0.7), (e * 1.95, y, 0.12), F)
            k.box(trim, (0.7, 5.2, 0.3), (e * (half - 0.35), 15.5, 0.05), F)
        rail(k, trim, F, -1.35, 1.35, 15.8, 0.9, -0.3, 0.45)
        keeled(k, trim, teal, F, 0, 18.7, 2.7, 3.5, -0.1, 0.5, 0.55)
        arched(k, white, F, 0, 18.0, 20.3, 1.75, 0.3)
        k.poly(dark, *[F(q, y, 0.34) for q, y in ((-1.3, 18.0), (1.3, 18.0), (1.2, 18.75), (0.8, 19.3), (0, 19.6), (-0.8, 19.3), (-1.2, 18.75))])
    for e in (-1, 1):
        k.poly(dark, (bx - b + 0.9, 15.6, -b + 0.9), (bx + b - 0.9, 15.6, -b + 0.9), (bx + b - 0.9, 15.6, b - 0.9), (bx - b + 0.9, 15.6, b - 0.9))
    k.turned(bronze, [(0.95, 16.6), (0.8, 16.9), (0.6, 17.7), (0.5, 18.2), (0.15, 18.5)], 14, (bx, 0, 0), angle=40)
    for r, y, n, rise in ((3.5, 20.9, 12, 1.6), (2.7, 22.1, 10, 1.4), (1.95, 23.1, 8, 1.2)):
        kokoshniks(k, trim, teal, bx, 0, r, y, n, rise, 0, 0.28)
        k.turned(white, [(r * 0.97, y - 0.3), (r * 0.97, y + rise * 0.65), (r * 0.76, y + rise)], 14, (bx, 0, 0), angle=30)
    drum(bx, 0, 1.15, 23.6, 27.0, 8, 1.75, bronze)

    # ---- the west front: the tall group of windows in green tiles under a deep roof edged with gold.
    F = facing(x1, 0, 1, 0)
    wall(k, brick, off(F, 0, 0, 0.9), -4.0, 4.0, 5.0, 15.2, 0, 3)
    wall(k, white, off(F, 0, 0, 0.9), -4.0, 4.0, 1.6, 5.0, 0.05, 3)
    wall(k, grey, off(F, 0, 0, 0.9), -4.0, 4.0, -1.5, 1.6, 0.12, 3)
    for e in (-1, 1):
        wall(k, brick, facing(x1 + 0.45, e * 4.0, 0, e), -0.45, 0.45, -1.5, 15.2, 0, 3)
        k.box(trim, (0.6, 15.8, 0.3), (e * 3.8, -0.6, 0.95), F)
    P = off(F, 0, 0, 0.92)
    k.poly(leaf, P(-2.9, 5.2, 0.05), P(2.9, 5.2, 0.05), P(2.9, 7.0, 0.05), P(2.6, 7.4, 0.05), P(-2.6, 7.4, 0.05), P(-2.9, 7.0, 0.05))
    k.poly(teal, P(-2.7, 7.0, 0.06), P(2.7, 7.0, 0.06), P(2.7, 11.6, 0.06), P(1.9, 12.7, 0.06), P(0, 13.4, 0.06), P(-1.9, 12.7, 0.06), P(-2.7, 11.6, 0.06))
    for s, y in ((-1.75, 11.2), (0, 12.1), (1.75, 11.2)):
        window(P, s, 7.6, y, 0.55, 0.05, False)
    for s in (-2.7, -1.0, 1.0, 2.7):
        window(P, s, 2.4, 4.6, 0.42, 0.05, False)
    # (the roof stands out over a picture on blue)
    k.poly(mosaic, P(-2.9, 11.8, 0.03), P(2.9, 11.8, 0.03), P(2.9, 14.6, 0.03), P(1.8, 15.9, 0.03), P(0, 16.8, 0.03), P(-1.8, 15.9, 0.03), P(-2.9, 14.6, 0.03))
    line = [(-3.3, 11.4), (-3.3, 14.5), (-2.1, 15.9), (0, 17.2), (2.1, 15.9), (3.3, 14.5), (3.3, 11.4)]
    k.grid(teal, [[P(s, y, 0) for s, y in line], [P(s, y, 1.7) for s, y in line]], angle=20)
    k.grid(gold, [[P(s, y, 1.72) for s, y in line], [P(s * 0.9, y - 0.42, 1.72) for s, y in line]], angle=20)
    for a, b_ in zip(line, line[1:]):
        for t in (0.2, 0.5, 0.8):
            s, y = mix(a[0], b_[0], t), mix(a[1], b_[1], t)
            k.poly(gold, P(s * 0.92 - 0.2, y - 0.4, 1.73), P(s * 0.92 + 0.2, y - 0.4, 1.73), P(s * 0.9, y - 0.85, 1.73))
    k.turned(gold, [(0.55, 14.0), (0.55, 14.1)], 14, P(0, 0, 0.1), angle=20)
    k.poly(gold, *disc(P, 0.75, 0.08, 0, 14.6, 16))
    k.poly(mat("sn_face", 0xB98A62, 0.8), *disc(P, 0.42, 0.11, 0, 14.5, 12))

    # ---- the two porches, square on, turned out by the corner: fat columns, hanging arches, a tent of blue tiles.
    for e in (-1, 1):
        px, pz = 13.6, e * 10.0
        for q in range(4):
            F = around(e * math.pi / 4 + q * math.pi / 2, 3.35, 0, px, pz)
            half = 3.35
            wall(k, grey, F, -half, half, -1.5, 0.7, 0.1, 3)
            # The arch, with a second scalloped one hanging in it.
            for m, a, b_ in ((white, 3.6, 6.4), (brick, 6.4, 8.6)):
                if m is white:
                    k.arch(m, F, -half, half, a, b_ + 0.0, 0, 2.0, 3.9, 3.6, 0.7, 12, (0.4, 0.22), rise=1.0, inside=trim)
                else:
                    wall(k, m, F, -half, half, a, b_, 0, 3)
            top_ = [(-1.95, 4.0), (-1.75, 4.7), (-1.3, 5.3), (-0.65, 5.75), (0, 5.85), (0.65, 5.75), (1.3, 5.3), (1.75, 4.7), (1.95, 4.0)]
            scal = [(-1.95, 4.0), (-1.3, 4.45), (-0.98, 4.1), (-0.5, 4.75), (0, 4.3), (0.5, 4.75), (0.98, 4.1), (1.3, 4.45), (1.95, 4.0)]
            k.grid(mosaic, [[F(s, y, -0.25) for s, y in top_], [F(s, y, -0.25) for s, y in scal]], angle=20)
            k.pipe(trim, [F(s, y, -0.2) for s, y in scal], 0.13, 6, caps=False)
            for s in (-0.98, 0, 0.98):
                k.ball(trim, 0.2, F(s, 4.0 if s else 4.2, -0.2), segs=6, rings=4)
            keeled(k, gold, mosaic, F, 0, 6.9, 0.6, 1.3, 0.0, 0.3, 0.18)
            k.box(trim, (0.5, 5.0, 0.3), (-half + 0.25, 3.6, 0.03), F)
            k.box(trim, (0.5, 5.0, 0.3), (half - 0.25, 3.6, 0.03), F)
            k.cornice(trim, F, -half - 0.7, half + 0.7, [(0, 8.4), (0.25, 8.6), (0.35, 9.2), (0.8, 9.5), (0.85, 9.7), (0, 9.8)], False)
            ledge(k, gold, F, -half - 0.85, half + 0.85, 9.62, 0.16, 0.8, 0.95)
            # The column at the corner.
            c = F(half - 0.75, 0, -0.75)
            for m, prof in ((white, [(1.15, 0.6), (1.15, 1.0), (0.95, 1.3), (1.0, 1.45)]), (granite, [(0.72, 1.4), (0.78, 2.1), (0.7, 2.9)]), (white, [(0.95, 2.85), (1.05, 3.1), (1.0, 3.35), (1.3, 3.7)])):
                k.turned(m, prof, 12, (c[0], 0, c[2]), angle=40)
        k.poly(grey, *[around(e * math.pi / 4 + q * math.pi / 2, 3.35, 0, px, pz)(3.35, 0.7, 0) for q in range(4)])
        k.poly(white, *[around(e * math.pi / 4 + q * math.pi / 2, 3.35, 0, px, pz)(3.35, 6.3, 0) for q in range(4)])
        k.turned(blue, [(5.4, 9.75), (3.0, 10.4)], 4, (px, 0, pz), turn=e * math.pi / 4 + math.pi / 4, angle=20)
        k.turned(white, [(2.75, 10.0), (2.75, 11.2), (3.0, 11.3), (3.0, 11.55), (2.6, 11.6)], 8, (px, 0, pz), turn=math.pi / 8, angle=20)
        tent = lambda t: mix(2.55, 0.2, t)  # noqa: E731
        k.turned(blue, [(tent(0), 11.5), (tent(0.5), 14.5), (tent(1), 17.6)], 8, (px, 0, pz), turn=math.pi / 8, angle=20)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            k.pipe(gold, [(px + math.cos(a) * (tent(t) + 0.03), mix(11.5, 17.6, t), pz + math.sin(a) * (tent(t) + 0.03)) for t in (0, 0.5, 1)], 0.09, 4, caps=False)
            F = around(TAU * i / 8, 0, 0, px, pz)
            for j in range(7):
                t = 0.1 + 0.11 * j
                r = tent(t) * math.cos(math.pi / 8)
                y = mix(11.5, 17.6, t)
                for s in ((-0.42, 0.42) if j < 4 else (0,)):
                    s = s * r * 0.5
                    k.poly(trim, F(s - 0.1, y, r + 0.05), F(s, y - 0.14, r + 0.09), F(s + 0.1, y, r + 0.05), F(s, y + 0.14, r + 0.0))
            if i % 2 == 0:
                k.box(white, (0.9, 1.1, 0.9), (0, 11.4, 2.3), F)
                k.poly(dark, F(-0.22, 11.6, 2.78), F(0.22, 11.6, 2.78), F(0.22, 12.2, 2.78), F(-0.22, 12.2, 2.78))
                k.grid(trim, [[F(-0.6, 12.4, d), F(0, 13.0, d), F(0.6, 12.4, d)] for d in (2.8, 1.6)], angle=20)
        k.turned(gold, [(0.22, 17.5), (0.34, 17.8), (0.14, 18.1), (0.3, 18.5), (0.3, 18.8), (0.05, 19.4)], 8, (px, 0, pz), angle=40)
        for g in (-1, 1):
            F = around(0, 0, 0, px, pz)
            k.poly(gold, F(0.1 * g, 18.6, 0.05), F(0.95 * g, 19.7, 0.05), F(0.6 * g, 18.9, 0.05), F(0.2 * g, 18.3, 0.05))
        # The steps, out from the corner, between low walls.
        F = around(e * math.pi / 4, 3.35, 0, px, pz)
        for j in range(7):
            k.box(grey, (4.4 + 0.2 * j, 0.32, 0.42), (0, 0.4 - 0.3 * j, 0.25 + 0.4 * j), F)
    return k.node("st-nicholas-nice", 4.0, 0.46, 16, broad=True)


BUILD = {"place-massena": massena, "negresco": negresco, "st-nicholas-nice": st_nicholas}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
