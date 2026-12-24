"""What stands of the 1964 World's Fair's New York State Pavilion in Flushing Meadows, for City Drive (new-york.py makes them): the
great oval tent's sixteen concrete columns, its yellow roof ring and its spokes, and the three observation towers beside it.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402

g = GROUND
YELLOW, CONCRETE = 0xE7B42A, 0xB1A48B
# The sixteen columns, by how far round the oval.
COLUMNS = [math.radians(a) for a in (13.1, 38.1, 60.1, 80.1, 99.9, 119.9, 141.9, 166.9, 193.1, 218.1, 240.1, 260.1, 279.9, 299.9, 321.9, 346.9)]
# The state, on the floor: its outline by longitude and latitude, and a few of its highways.
STATE = [(-79.76, 42.27), (-79.76, 42.0), (-75.36, 42.0), (-75.07, 41.6), (-74.75, 41.43), (-74.69, 41.36), (-73.9, 41.0), (-73.93, 40.7), (-73.6, 40.58), (-72.0, 41.05), (-73.65, 40.99), (-73.48, 41.21), (-73.55, 41.3), (-73.49, 42.05),
         (-73.26, 42.75), (-73.24, 43.6), (-73.43, 44.0), (-73.34, 45.01), (-74.7, 45.0), (-76.3, 44.2), (-76.2, 43.55), (-77.5, 43.26), (-79.07, 43.26), (-78.9, 42.9)]
ROADS = [[(-79.76, 42.25), (-78.85, 42.9), (-77.5, 43.0), (-76.15, 43.08), (-75.2, 43.1), (-73.8, 42.65), (-73.95, 41.5), (-73.9, 40.9)], [(-73.8, 42.65), (-73.7, 43.4), (-73.5, 44.7), (-73.4, 45.0)], [(-75.9, 44.3), (-76.15, 43.08), (-75.9, 42.1), (-74.7, 41.4)], [(-79.7, 42.05), (-77.0, 42.1), (-75.9, 42.1)]]


def oval(t, d=0.0, a=47.9, b=35.7):
    """A spot `d` m out from the roof's edge, `t` round it."""
    x, z, nx, nz = a * math.cos(t), b * math.sin(t), math.cos(t) / a, math.sin(t) / b
    l = math.hypot(nx, nz)
    return x + nx / l * d, z + nz / l * d


def state_pavilion():
    k = Kit()
    stone, slot, yellow, shade = mat("sp_stone", CONCRETE, 0.95), mat("sp_slot", 0x2B2823, 0.95), mat("sp_yellow", YELLOW, 0.55), mat("sp_shade", 0xC08E1C, 0.6)
    red, white, dark, wire, floor, land, road = mat("sp_red", 0xB3222F, 0.8), mat("sp_white", 0xDEDACF, 0.85), mat("sp_dark", 0x3A2F22, 0.7), mat("sp_wire", 0x4A4C4E, 0.6), mat("sp_floor", 0x9DB0B4, 0.9), mat("sp_land", 0xC9BFA4, 0.9), mat("sp_road", 0xA8483A, 0.9)
    top = g + 30.5
    ring = lambda d, y, n=96: [(x, y, z) for x, z in (oval(TAU * i / n, d) for i in range(n))]  # noqa: E731
    # The columns: hollow, with a slot down the front and the back, and the roof's yellow brackets through them near the top.
    for t in COLUMNS:
        x, z = oval(t, 2.05)
        ox, oz = oval(t, 3.05)
        ox, oz = ox - x, oz - z
        k.turned(stone, [(2.02, g - 1), (2.02, top), (1.5, top), (1.5, top - 1.2)], 20, (x, 0, z))
        k.poly(slot, *[(x + math.cos(TAU * -i / 14) * 1.55, top - 1.1, z + math.sin(TAU * -i / 14) * 1.55) for i in range(14)])
        F = lambda s, y, d: (x - oz * s + ox * d, y, z + ox * s + oz * d)  # noqa: E731
        for s in (-1, 1):
            for i in range(4):
                k.box(slot, (0.62, 6.2, 0.2), (0, g + 1.6 + i * 7.1, s * 1.97), F)
        k.box(yellow, (0.5, 0.7, 5.6), (0, g + 27.4, 0.1), F)
        k.box(yellow, (1.3, 0.45, 0.5), (0, g + 27.5, 2.5), F)
    # The roof's outer ring: a deep riveted band leaning out, and its fins, a spike up and a spike down on each.
    band = [(-1.3, 25.4), (0, 28.3), (-0.8, 28.5), (-2.3, 25.5)]
    k.grid(yellow, [[(*oval(TAU * i / 112, d)[:1], g + y, oval(TAU * i / 112, d)[1]) for d, y in band] for i in range(113)], True, 25)
    fins = []
    for i, a in enumerate(COLUMNS):
        b = COLUMNS[(i + 1) % 16] + (TAU if i == 15 else 0)
        fins += [mix(a, b, (j + 0.5) / 5) for j in range(5)]
    for t in fins:
        (x, z), (ox, oz) = oval(t), oval(t, 1)
        ox, oz = ox - x, oz - z
        side = [(-1.5, 28.5), (1.0, 30.6), (0.45, 27.4), (0.85, 23.4), (-1.9, 25.3)]
        k.grid(yellow, [[(x + ox * d - oz * s, g + y, z + oz * d + ox * s) for d, y in side] for s in (-0.09, 0.09)], True, 20, True)
    # From each fin a wide web to the inner ring, cut away on both sides so that round arches stand between them.
    for i, t in enumerate(fins):
        before, after = mix(fins[i - 1] - (TAU if i == 0 else 0), t, 0.5), mix(t, fins[(i + 1) % 80] + (TAU if i == 79 else 0), 0.5)
        rows = []
        for j in range(9):
            s = j / 8
            u = max(0, (1 - s) / 0.72)
            w = 1 if u >= 1 else 1 - 0.86 * math.sqrt(1 - u * u)
            d, y = mix(-1.4, -6.6, s), 25.5 - 1.9 * math.sin(s * math.pi / 2)
            p, q = oval(mix(t, before, w), d), oval(mix(t, after, w), d)
            rows.append([(p[0], g + y, p[1]), (q[0], g + y, q[1]), (q[0], g + y - 0.22, q[1]), (p[0], g + y - 0.22, p[1])])
        k.grid(yellow if i % 2 else shade, rows, True, 30, True)
    inner = [(-6.4, 23.0), (-6.4, 24.1), (-7.2, 24.1), (-7.2, 23.0)]
    k.grid(yellow, [[(oval(TAU * i / 96, d)[0], g + y, oval(TAU * i / 96, d)[1]) for d, y in inner] for i in range(97)], True, 25)
    # The spokes, two layers of them, to the ring that hangs in the middle.
    for i in range(48):
        t = TAU * (i + 0.5) / 48
        x, z = oval(t, -7.0)
        hx, hz = math.cos(t) * 3.7, math.sin(t) * 3.7
        for y0, y1, sag in ((24.0, 22.4, 0.9), (23.2, 20.9, 0.5)):
            k.pipe(wire, [(mix(x, hx, s), g + mix(y0, y1, s) - math.sin(s * math.pi) * sag, mix(z, hz, s)) for s in (0, 0.33, 0.67, 1)], 0.055, 3, caps=False)
    k.turned(dark, [(3.9, g + 20.7), (3.9, g + 22.6), (2.9, g + 22.6), (2.9, g + 20.7), (3.9, g + 20.7)], 32, angle=20)
    k.turned(yellow, [(2.86, g + 22.5), (2.86, g + 20.8)], 32)
    # The striped wall round the bottom, open at both ends; the gallery over it, its yellow band and rails.
    way, rnd, t = 0.17, random.Random(4), 0.0
    for start in (0, math.pi):
        t = start + way
        i = 0
        while t < start + math.pi - way - 1e-6:
            q = min(start + math.pi - way, t + rnd.choice((0.022, 0.036, 0.05)))
            a, b, c, d = oval(t, -1.9), oval(q, -1.9), oval(q, -2.3), oval(t, -2.3)
            k.grid(red if i % 2 else white, [[(x, y, z) for x, z in (a, b, c, d)] for y in (g - 0.6, g + 4.5)], True, 20)
            t, i = q, i + 1
        for s in (start + way, start + math.pi - way):
            p, r = oval(s, -1.6), oval(s, -2.6)
            k.pipe(white, [((p[0] + r[0]) / 2, g - 0.5, (p[1] + r[1]) / 2), ((p[0] + r[0]) / 2, g + 4.6, (p[1] + r[1]) / 2)], 0.45, 8)
    slab = [(-1.6, 4.5), (-1.6, 5.7), (-2.0, 5.7), (-2.0, 5.2), (-7.4, 5.2), (-7.4, 4.5)]
    k.grid(yellow, [[(oval(TAU * i / 96, d)[0], g + y, oval(TAU * i / 96, d)[1]) for d, y in slab] for i in range(97)], True, 25)
    for d in (-1.8, -7.2):
        low = 5.7 if d > -3 else 5.2
        k.pipe(yellow, [(x, g + low + 1.05, z) for x, z in (oval(TAU * i / 96, d) for i in range(97))], 0.06, 4, caps=False)
        for i in range(96):
            x, z = oval(TAU * i / 96, d)
            k.pipe(yellow, [(x, g + low, z), (x, g + low + 1.05, z)], 0.04, 3, caps=False)
    for t in COLUMNS:
        for d in (-6.8,):
            x, z = oval(t, d)
            k.box(stone, (0.5, 5, 0.5), (x, g - 0.5, z))
    # The floor, a road map of the whole state.
    k.poly(floor, *reversed([(x, g + 0.05, z) for x, z in (oval(TAU * i / 64, 0.4) for i in range(64))]))
    at = lambda lon, lat, y: ((lat - 42.75) * -11.2 * 1.15, g + y, (lon + 76.6) * -8.3 * 1.15)  # noqa: E731
    span = lambda p, y: (at(*p, y)[2] * 0.92 - 4, g + y, -at(*p, y)[0] * 0.78)  # noqa: E731
    from mathutils.geometry import tessellate_polygon
    from mathutils import Vector
    flat = [span(p, 0.08) for p in STATE]
    for tri in tessellate_polygon([[Vector((x, z, 0)) for x, _, z in flat]]):
        p = [flat[i] for i in tri]
        turn = (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) - (p[1][2] - p[0][2]) * (p[2][0] - p[0][0])
        k.poly(land, *(p if turn < 0 else p[::-1]))
    for line in ROADS:
        P = [span(p, 0.1) for p in line]
        for p, q in zip(P, P[1:]):
            l = math.dist(p, q) or 1
            nx, nz = (q[2] - p[2]) / l * 0.16, -(q[0] - p[0]) / l * 0.16
            k.poly(road, (p[0] + nx, p[1], p[2] + nz), (q[0] + nx, q[1], q[2] + nz), (q[0] - nx, q[1], q[2] - nz), (p[0] - nx, p[1], p[2] - nz))
    return k.node("state-pavilion", 8, 0.6)


def pavilion_towers():
    k = Kit()
    stone, under, cream, glass, deck, frame, lamp, slot = mat("pt_stone", CONCRETE, 0.95), mat("pt_under", 0x59564F, 0.9), mat("pt_cream", 0xD8B24A, 0.6), mat("pt_glass", 0x7F97A0, 0.25), mat("pt_deck", 0x8D887C, 0.95), mat("pt_frame", 0xC9BE9E, 0.7), mat("pt_lamp", 0xF3EFE2, 0.4), mat("pt_slot", 0x2B2823, 0.95)

    def dish(x, z, y, roof=True):
        """A round platform, its underside sloping up to the rim: y its floor. roof: the open ring of ribs and lamps over it."""
        k.turned(under, [(1.9, y - 3.0), (3.0, y - 2.7), (9.3, y - 0.75), (9.7, y - 0.6)], 40, (x, 0, z))
        k.turned(cream, [(9.7, y - 0.65), (9.8, y - 0.6), (9.8, y + 0.35), (9.6, y + 0.4)], 40, (x, 0, z), angle=20)
        k.turned(deck, [(9.7, y), (0.01, y)], 40, (x, 0, z))
        for a, b in ((9.68, 9.6), (9.6, 9.68)):
            k.turned(glass, [(a, y + (0.35 if a > b else 1.45)), (b, y + (1.45 if a > b else 0.35))], 40, (x, 0, z))
        k.turned(cream, [(9.72, y + 1.4), (9.72, y + 1.55), (9.5, y + 1.55), (9.5, y + 1.4)], 40, (x, 0, z), angle=20)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(frame, [(x + math.cos(a) * 9.2, y, z + math.sin(a) * 9.2), (x + math.cos(a) * 9.4, y + 3.5, z + math.sin(a) * 9.4)], 0.1, 5, caps=False)
        if not roof:
            return
        for r, h in ((9.75, 3.7), (7.2, 3.3), (4.6, 3.1)):
            k.pipe(cream, [(x + math.cos(TAU * i / 40) * r, y + h, z + math.sin(TAU * i / 40) * r) for i in range(41)], 0.13, 4, caps=False)
        for i in range(40):
            a = TAU * i / 40
            k.pipe(frame, [(x + math.cos(a) * 4.6, y + 3.1, z + math.sin(a) * 4.6), (x + math.cos(a) * 9.75, y + 3.75, z + math.sin(a) * 9.75)], 0.07, 4, caps=False)
            if i % 2 == 0:
                k.ball(lamp, 0.2, (x + math.cos(a) * 9.75, y + 4.05, z + math.sin(a) * 9.75), segs=6, rings=4)
        k.turned(stone, [(1.9, y), (1.9, y + 3.6), (0.01, y + 3.8)], 16, (x, 0, z))

    for x, z, floors in ((-5.1, -5.1, (60.2, 65.0)), (4.4, 1.0, (47.0,)), (-2.8, 5.3, (22.4,))):
        k.turned(stone, [(1.95, g - 1), (1.95, g + floors[-1] - 0.3)], 24, (x, 0, z))
        k.turned(stone, [(3.4, g - 0.6), (3.4, g + 0.5), (1.9, g + 0.5)], 24, (x, 0, z), angle=20)
        for n, y in enumerate(floors):
            dish(x, z, g + y, n == len(floors) - 1)
        for i in range(int((floors[0] - 6) / 7)):
            a = math.atan2(z, x)
            k.box(slot, (0.5, 5.8, 0.5), (0, 0, 0), lambda s, y, d, a=a, i=i: (x + math.cos(a) * (1.8 + d) - math.sin(a) * s, g + 2 + i * 7 + y, z + math.sin(a) * (1.8 + d) + math.cos(a) * s))
    # The tallest's lifts ran up the outside of it: their rails, and the hoops that carry them.
    x, z = -5.1, -5.1
    for a in (2.2, 2.9, 4.3, 5.0):
        k.pipe(cream, [(x + math.cos(a) * 3.1, g + 0.5, z + math.sin(a) * 3.1), (x + math.cos(a) * 3.1, g + 57.4, z + math.sin(a) * 3.1)], 0.12, 5, caps=False)
    for i in range(17):
        y = g + 2.8 + i * 3.4
        for a0, a1 in ((2.0, 3.1), (4.1, 5.2)):
            k.pipe(cream, [(x + math.cos(a) * r, y, z + math.sin(a) * r) for a, r in ((a0, 1.9), (a0, 3.1), (mix(a0, a1, 0.33), 3.25), (mix(a0, a1, 0.67), 3.25), (a1, 3.1), (a1, 1.9))], 0.1, 4, caps=False)
    return k.node("pavilion-towers", 8, 0.6)


def eight(d, half=78.8, cut=39.5):
    """The tennis stadium's eight corners, `d` m in from its roof's edge."""
    h, c = half - d, cut - 0.4142 * d
    return [(h, c), (c, h), (-c, h), (-h, c), (-h, -c), (-c, -h), (c, -h), (h, -c)]


def tennis_stadium():
    """The largest of the tennis stadiums across the park: an eight-sided bowl on a brick storey, under a white roof on trees of steel."""
    k = Kit()
    brick, pale, steel, soffit, fabric, seam, seats, step, glass, dark = mat("ts_brick", 0x8C4A36, 0.95), mat("ts_pale", 0xBDB8AC, 0.9), mat("ts_steel", 0xD5D8D8, 0.5), mat("ts_soffit", 0xB9BCBC, 0.85), mat("ts_fabric", 0xF2F2EE, 0.7), mat("ts_seam", 0xD3D6D5, 0.7), mat("ts_seats", 0x27497C, 0.8), mat("ts_step", 0x8A9098, 0.9), mat("ts_glass", 0x2A3A48, 0.2), mat("ts_dark", 0x33373B, 0.9)
    green, blue, line = mat("ts_green", 0x4B7A55, 0.9), mat("ts_blue", 0x2C5C9A, 0.9), mat("ts_line", 0xF4F4F0, 0.8)
    row = lambda d, y: [(x, g + y, z) for x, z in eight(d)]  # noqa: E731
    # The storey at the foot of it, in brick with a pale base and top, a wide window or a way in between each two piers.
    k.grid(brick, [row(13, -1), row(13, 8.4)], True, 20)
    k.grid(pale, [row(12.8, -1), row(12.8, 0.9), row(13, 0.9)], True, 20)
    k.grid(pale, [row(13, 7.6), row(12.3, 7.7), row(12.3, 8.9), row(17, 8.9)], True, 20)
    ring = eight(13)
    for i in range(8):
        (ax, az), (bx, bz) = ring[i], ring[(i + 1) % 8]
        l = math.dist((ax, az), (bx, bz))
        tx, tz = (bx - ax) / l, (bz - az) / l
        F = lambda s, y, d: (ax + tx * s + tz * d, g + y, az + tz * s - tx * d)  # noqa: E731
        out = 1 if tz * ax - tx * az > 0 else -1
        n = round(l / 7.6)
        for j in range(n):
            s = l * (j + 0.5) / n
            k.box(glass, (4.6, 5.2, 0.3), (s, 1.1, 0.03 * out), F)
            k.box(pale, (5.2, 0.4, 0.5), (s, 6.3, 0.1 * out), F)
            for m in (-1.15, 1.15):
                k.box(steel, (0.14, 5.2, 0.4), (s + m, 1.1, 0.06 * out), F)
        # The upper tier's sloping back, on raking beams, and the rail along the top of it.
        n = round(l / 6.5)
        for j in range(n + 1):
            u = j / n
            p = [(mix(a[0], b[0], u), y, mix(a[1], b[1], u)) for d, y in ((17.5, 8.8), (6.6, 28.2)) for a, b in ((eight(d)[i], eight(d)[(i + 1) % 8]),)]
            k.pipe(steel, [(x, g + y, z) for x, y, z in p], 0.42, 4)
            q = [(mix(a[0], b[0], u), y, mix(a[1], b[1], u)) for d, y in ((10.5, 8.9), (10.5, 21.2)) for a, b in ((eight(d)[i], eight(d)[(i + 1) % 8]),)]
            k.pipe(steel, [(x, g + y, z) for x, y, z in q], 0.3, 5)
        for d, y in ((13.6, 15.4), (9.9, 22.0)):
            a, b = eight(d)[i], eight(d)[(i + 1) % 8]
            k.pipe(steel, [(a[0], g + y, a[1]), (b[0], g + y, b[1])], 0.26, 5)
    k.grid(soffit, [row(17, 8.8), row(7, 28.6)], True, 20)
    k.grid(steel, [row(7, 28.4), row(6.3, 28.4), row(6.3, 30.6), row(6.9, 30.6)], True, 20)
    k.grid(dark, [row(16.4, 8.9), row(16.4, 15), row(13, 15.6)], True, 20)
    # Inside: two tiers of blue seats, steps between, with a band of boxes between them, down to the court.
    down = []
    for a, b, n in (((7, 29.6), (33, 15.2), 9), ((37, 10.2), (59, 1.6), 8)):
        P = [(mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)) for j in range(n + 1)]
        for p, q in zip(P, P[1:]):
            down += [(seats, p, (q[0] - 0.25, p[1])), (step, (q[0] - 0.25, p[1]), q)]
        if n == 9:
            down += [(pale, b, (33, 13.6)), (glass, (33, 13.6), (34, 11.0)), (pale, (34, 11.0), (37, 10.2))]
    foot = [(23.5, 8), (17, 13.5), (-17, 13.5), (-23.5, 8), (-23.5, -8), (-17, -13.5), (17, -13.5), (23.5, -8)]
    def tier(d):
        """The same eight corners, drawn in to the court's own shape towards the foot."""
        t = max(0, (d - 37) / 22)
        return [(mix(x, a, t), mix(z, b, t)) for (x, z), (a, b) in zip(eight(d), foot)]
    for m, p, q in down:
        k.grid(m, [[(x, g + y, z) for x, z in tier(d)][::-1] for d, y in (p, q)], True, 20)
    k.grid(blue, [[(x, g + y, z) for x, z in foot][::-1] for y in (1.7, 0.1)], True, 20)
    k.poly(green, *[(x, g + 0.14, z) for x, z in foot][::-1])
    k.box(blue, (23.8, 0.06, 11), (0, g + 0.14, 0))
    for w, l, x, z in ((23.8, 0.1, 0, 5.45), (23.8, 0.1, 0, -5.45), (23.8, 0.07, 0, 4.1), (23.8, 0.07, 0, -4.1), (0.1, 11, 11.85, 0), (0.1, 11, -11.85, 0), (0.07, 8.2, 6.4, 0), (0.07, 8.2, -6.4, 0), (12.8, 0.07, 0, 0)):
        k.box(line, (w, 0.03, l), (x, g + 0.19, z))
    k.box(dark, (0.05, 0.95, 12.8), (0, g + 0.15, 0))
    k.box(line, (0.08, 0.08, 12.8), (0, g + 1.05, 0))
    # The roof: white cloth over steel, up from the edge to a great square opening, its two lids drawn back over it.
    hole = [(38, 33), (33, 38), (-33, 38), (-38, 33), (-38, -33), (-33, -38), (33, -38), (38, -33)]
    lip, rise = 33.4, 45.6
    edge = eight(0)
    k.grid(fabric, [[(x, g + lip + 1.5, z) for x, z in edge], [(x, g + rise, z) for x, z in hole]], True, 20)
    k.grid(fabric, [[(x, g + rise - 0.9, z) for x, z in hole], [(x, g + lip + 0.6, z) for x, z in edge]], True, 20)
    k.grid(steel, [[(x, g + lip + y, z) for x, z in eight(d)] for d, y in ((0, 0.5), (-0.5, 0.5), (-0.5, 1.7), (0, 1.7))], True, 20)
    k.grid(steel, [[(x * s, g + rise + y, z * s) for x, z in hole] for s, y in ((1.02, 0), (1.02, 1.6), (0.97, 1.6), (0.97, -3.6), (1.02, -3.6), (1.02, -0.8))], True, 20)
    for i in range(8):
        (ax, az), (bx, bz), (cx, cz), (dx, dz) = edge[i], edge[(i + 1) % 8], hole[i], hole[(i + 1) % 8]
        n = 7 if i % 2 else 5
        for j in range(n):
            u = j / n
            p, q = (mix(ax, bx, u), g + lip + 1.6, mix(az, bz, u)), (mix(cx, dx, u), g + rise + 0.1, mix(cz, dz, u))
            k.pipe(seam, [p, q], 0.22, 4, caps=False)
            k.pipe(steel, [(p[0], p[1] - 1.4, p[2]), (q[0], q[1] - 4.0, q[2])], 0.2, 4, caps=False)
        # Its legs, one at each corner and one along each side, each branching to the roof's edge.
        l = math.dist((ax, az), (bx, bz))
        tx, tz = (bx - ax) / l, (bz - az) / l
        inset, nxt = eight(2.2), eight(2.2)
        for u in (0, 0.5):
            x, z = mix(inset[i][0], nxt[(i + 1) % 8][0], u), mix(inset[i][1], nxt[(i + 1) % 8][1], u)
            k.pipe(steel, [(x, g - 1, z), (x, g + 19, z)], 0.75, 10)
            k.box(pale, (2.6, 1.6, 2.6), (x, g - 0.6, z))
            back = edge[i - 1]
            bl = math.dist(back, (ax, az))
            ways = [(tx, tz), ((back[0] - ax) / bl, (back[1] - az) / bl)] if u == 0 else [(tx, tz), (-tx, -tz)]
            for vx, vz in ways:
                for reach in (5.5, 13.5):
                    k.pipe(steel, [(x, g + 18.6, z), (x + vx * reach, g + lip + 0.8, z + vz * reach)], 0.4, 7, 0.26)
            r = math.hypot(x, z)
            k.pipe(steel, [(x, g + 18.6, z), (x - x / r * 12, g + lip + 2.6, z - z / r * 12)], 0.4, 7, 0.26)
    for s in (-1, 1):
        k.grid(fabric, [[(s * x, g + y, z) for x, y in ((40, rise + 1.9), (40, rise + 3.6), (62, rise + 1.6), (62, rise - 0.6))] for z in (-38, 38)], True, 20, True)
        for z in (-38.6, 38.6):
            k.pipe(steel, [(s * 36, g + rise + 1.2, z), (s * 68, g + rise - 1.6, z)], 0.5, 5)
    return k.node("tennis-stadium", 8, 0.6)
