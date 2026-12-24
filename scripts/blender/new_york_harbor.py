"""New York's harbour front for City Drive (new-york.py makes it): the terminal of the orange ferries at the foot of Manhattan, with its name in
blue neon. Metres, y up, +x along the entry's heading (out over the plaza), +z to the right of that; from photos anyone may look at.
"""
import math
import os
import random
import sys

from mathutils import Vector
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import Frame, Kit, mix  # noqa: E402
from new_york_midtown import flat, y  # noqa: E402

W = 0.18                                                            # (How thick a letter's strokes are, of its height.)


def ribbon(line, w):
    """A stroke w wide along a line, as one outline."""
    a, b = [], []
    for i, p in enumerate(line):
        q, r = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        long = math.dist(q, r)
        u, v = -(r[1] - q[1]) / long * w / 2, (r[0] - q[0]) / long * w / 2
        a.append((p[0] + u, p[1] + v))
        b.append((p[0] - u, p[1] - v))
    return a + b[::-1]


def bow(cx, cy, rx, ry, a0, a1, n=9):
    return [(cx + rx * math.cos(math.radians(mix(a0, a1, i / n))), cy + ry * math.sin(math.radians(mix(a0, a1, i / n)))) for i in range(n + 1)]


# Plain block letters one high: how wide, the outline, the holes in it.
SIGN = {
    "I": (W, [(0, 0), (W, 0), (W, 1), (0, 1)], []),
    "L": (0.53, [(0, 0), (0.53, 0), (0.53, W), (W, W), (W, 1), (0, 1)], []),
    "T": (0.64, [(0.32 - W / 2, 0), (0.32 + W / 2, 0), (0.32 + W / 2, 1 - W), (0.64, 1 - W), (0.64, 1), (0, 1), (0, 1 - W), (0.32 - W / 2, 1 - W)], []),
    "E": (0.57, [(0, 0), (0.57, 0), (0.57, W), (W, W), (W, 0.42), (0.5, 0.42), (0.5, 0.42 + W), (W, 0.42 + W), (W, 1 - W), (0.57, 1 - W), (0.57, 1), (0, 1)], []),
    "F": (0.55, [(0, 0), (W, 0), (W, 0.4), (0.48, 0.4), (0.48, 0.4 + W), (W, 0.4 + W), (W, 1 - W), (0.55, 1 - W), (0.55, 1), (0, 1)], []),
    "N": (0.7, [(0, 0), (W, 0), (W, 0.64), (0.7 - W * 1.12, 0), (0.7, 0), (0.7, 1), (0.7 - W, 1), (0.7 - W, 0.36), (W * 1.12, 1), (0, 1)], []),
    "A": (0.8, [(0, 0), (0.19, 0), (0.253, 0.21), (0.547, 0.21), (0.61, 0), (0.8, 0), (0.5, 1), (0.3, 1)], [[(0.304, 0.38), (0.496, 0.38), (0.4, 0.7)]]),
    "H": (0.7, [(0, 0), (W, 0), (W, 0.41), (0.7 - W, 0.41), (0.7 - W, 0), (0.7, 0), (0.7, 1), (0.7 - W, 1), (0.7 - W, 0.41 + W), (W, 0.41 + W), (W, 1), (0, 1)], []),
    "M": (0.88, [(0, 0), (W, 0), (W, 0.62), (0.365, 0.1), (0.515, 0.1), (0.88 - W, 0.62), (0.88 - W, 0), (0.88, 0), (0.88, 1), (0.88 - W, 1), (0.44, 0.38), (W, 1), (0, 1)], []),
    "O": (0.8, [*bow(0.4, 0.5, 0.4, 0.5, 0, 360, 24)[:-1]], [[*bow(0.4, 0.5, 0.4 - W, 0.5 - W, 0, 360, 24)[:-1]]]),
    "W": (1.06, [(0.21, 0), (0.39, 0), (0.53, 0.55), (0.67, 0), (0.85, 0), (1.06, 1), (0.87, 1), (0.75, 0.36), (0.61, 0.95), (0.45, 0.95), (0.31, 0.36), (0.19, 1), (0, 1)], []),
    "K": (0.74, [(0, 0), (W, 0), (W, 0.3), (0.28, 0.43), (0.52, 0), (0.74, 0), (0.41, 0.58), (0.72, 1), (0.5, 1), (W, 0.55), (W, 1), (0, 1)], []),
    "J": (0.55, ribbon([(0.46, 1), (0.46, 0.34), (0.43, 0.2), (0.36, 0.12), (0.26, 0.09), (0.16, 0.12), (0.1, 0.2), (0.08, 0.3)], W), []),
    "B": (0.68, [(0, 0), *bow(0.36, 0.28, 0.32, 0.28, -90, 62), *bow(0.33, 0.74, 0.3, 0.26, -48, 90), (0, 1)], [[(W, W * 0.9), *bow(0.35, 0.29, 0.15, 0.125, -90, 90, 7), (W, 0.42)], [(W, 0.59), *bow(0.33, 0.715, 0.13, 0.12, -90, 90, 7), (W, 0.84)]]),
    "Y": (0.78, [(0.39 - W / 2, 0), (0.39 + W / 2, 0), (0.39 + W / 2, 0.42), (0.78, 1), (0.57, 1), (0.39, 0.63), (0.21, 1), (0, 1), (0.39 - W / 2, 0.42)], []),
    "D": (0.7, [(0, 0), *bow(0.34, 0.5, 0.36, 0.5, -90, 90), (0, 1)], [[(W, W), *bow(0.32, 0.5, 0.2, 0.5 - W, -90, 90), (W, 1 - W)]]),
    "R": (0.7, [(0, 0), (W, 0), (W, 0.4), (0.29, 0.4), (0.48, 0), (0.7, 0), (0.49, 0.44), *bow(0.37, 0.71, 0.31, 0.29, -58, 90), (0, 1)], [[(W, 0.57), *bow(0.35, 0.7, 0.14, 0.13, -90, 90), (W, 0.83)]]),
    "S": (0.63, ribbon([(0.545, 0.72), (0.5, 0.83), (0.41, 0.895), (0.31, 0.91), (0.2, 0.89), (0.12, 0.82), (0.1, 0.72), (0.13, 0.63), (0.21, 0.56), (0.32, 0.51), (0.43, 0.455), (0.515, 0.38), (0.54, 0.28), (0.51, 0.18), (0.43, 0.11), (0.32, 0.09), (0.21, 0.105), (0.125, 0.17), (0.09, 0.28)], W), []),
    "C": (0.74, ribbon(bow(0.4, 0.5, 0.31, 0.41, 42, 318, 16), W), []),
    "G": (0.78, ribbon([*bow(0.4, 0.5, 0.31, 0.41, 42, 318, 16), (0.69, 0.27), (0.69, 0.46), (0.46, 0.46)], W), []),
    "U": (0.7, ribbon([(0.09, 1), (0.09, 0.36), (0.12, 0.21), (0.2, 0.12), (0.35, 0.09), (0.5, 0.12), (0.58, 0.21), (0.61, 0.36), (0.61, 1)], W), []),
    "P": (0.66, [(0, 0), (W, 0), (W, 0.38), *bow(0.34, 0.69, 0.32, 0.31, -90, 90), (0, 1)], [[(W, 0.55), *bow(0.33, 0.69, 0.15, 0.14, -90, 90), (W, 0.83)]]),
    "Q": (0.8, [*bow(0.4, 0.5, 0.4, 0.5, -28, 298, 22), (0.62, -0.08), (0.82, 0.04)], [[*bow(0.4, 0.5, 0.4 - W, 0.5 - W, 0, 360, 24)[:-1]]]),
}


def inside(ring, by):
    """An outline drawn in by so much (anticlockwise; a hole's, run the other way, comes out)."""
    out = []
    for i, p in enumerate(ring):
        a, b = ring[i - 1], ring[(i + 1) % len(ring)]
        u, v = (Vector(p) - Vector(a)).normalized(), (Vector(b) - Vector(p)).normalized()
        m, n = Vector((-u.y, u.x)), Vector((-v.y, v.x))
        o = (m + n) / max(0.35, 1 + m.dot(n))
        out.append((p[0] + o.x * by, p[1] + o.y * by))
    return out


def area(ring):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) / 2


def letter(k, face, side, tube, F, c, v, high, deep=0.45, r=0.06):
    """One letter standing on v in front of its frame, a metal box with a tube of neon all round its face. s: 0 at its left."""
    wide, outline, holes = SIGN[c]
    rings = [outline if area(outline) > 0 else outline[::-1]] + [h[::-1] if area(h) > 0 else h for h in holes]
    pts = [p for ring in rings for p in ring]
    tris = tessellate_polygon([[Vector((a, b, 0)) for a, b in ring] for ring in rings])
    for d, m in ((deep / 2 - 0.05, face), (-deep / 2, side)):
        k.add(m, [F(a * high, y(v) + b * high, d) for a, b in pts], [tuple(t) for t in tris], 20)
    for ring in rings:
        ring = ring + ring[:1]
        k.grid(side, [[F(a * high, y(v) + b * high, d) for a, b in ring] for d in (-deep / 2, deep / 2)], angle=25)
        line = inside(ring[:-1], 0.036)
        k.pipe(tube, [F(a * high, y(v) + b * high, deep / 2 - 0.02) for a, b in line + line[:1]], r, 4, caps=False)
    return wide * high


def words(k, m, F, text, s, v, high, d=0.0, gap=0.14):
    """A word flat on a wall, its middle at s: no box, no tube."""
    long = sum((SIGN[c][0] if c != " " else 0.45) + gap for c in text) * high - gap * high
    at = s - long / 2
    for c in text:
        if c == " ":
            at += (0.45 + gap) * high
            continue
        wide, outline, holes = SIGN[c]
        rings = [outline if area(outline) > 0 else outline[::-1]] + [h[::-1] if area(h) > 0 else h for h in holes]
        tris = tessellate_polygon([[Vector((a, b, 0)) for a, b in ring] for ring in rings])
        k.add(m, [F(at + a * high, y(v) + b * high, d) for ring in rings for a, b in ring], [tuple(t) for t in tris], 20)
        at += (wide + gap) * high


def whitehall_terminal():
    # The terminal of 2005 at the foot of Whitehall Street, where the orange ferries leave: a hall of green glass, twenty metres high in front and
    # lower toward the water, on a deck over the street; a steel canopy curving in over its doors, and along the canopy's edge its name in letters
    # over three metres high, drawn in blue neon. (Its front stands where the open map has it.)
    k = Kit()
    steel, dark, stone = mat("wt_steel", 0xB9BDBE, 0.32, 0.55), mat("wt_dark", 0x3E4448, 0.5, 0.4), mat("wt_stone", 0xA6A39A, 0.88)
    rib, deck, white = mat("wt_rib", 0xA7ADAF, 0.55, 0.25), mat("wt_deck", 0x8E8E8A, 0.92), mat("wt_white", 0xDDE0DE, 0.6)
    pane, bar = mat("wt_hall_door_beam_w", 0x679C98, 0.08, 0.45), mat("wt_bar", 0x8FA09F, 0.45, 0.3)
    face, side, tube = mat("wt_face", 0x85898B, 0.55, 0.25), mat("wt_side", 0xA4A9AB, 0.4, 0.45), mat("wt_tube_beam_w", 0x2036E8, 0.35)
    room, green, strip = mat("wt_room_door_beam_w", 0x6E6A5C, 0.2, 0.2), mat("wt_green_door_beam_w", 0x79A08C, 0.25), mat("wt_strip_beam_w", 0xF4E8CC, 0.4)
    soffit, wood, net = mat("wt_soffit", 0xB4B4AE, 0.7), mat("wt_wood", 0x5A4B3C, 0.95), mat("wt_net", 0x5E6466, 0.6, 0.3)
    RING = [(0, 21.8), (0, -21.8), (-25.3, -33.2), (-51.2, -32.3), (-87.1, -24.5), (-88.2, -29.8), (-102.9, -26.9), (-90.6, 30.0), (-75.3, 67.4), (-73.5, 70.5), (-50.5, 59.9), (-52.9, 54.2)]
    DECK, LOW, HALF, BACK, FRONT, REAR = 5.5, 4.6, 18.0, -48.0, 20.2, 12.4

    # ---- The ground floor, all round but for its front; the deck on it, and that one's rail.
    for i, (a, b) in enumerate(zip(RING, RING[1:] + RING[:1])):
        long = math.dist(a, b)
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        F = Frame((a[0], 0, a[1]), u, (-u[1], u[0]))
        if i:
            flat(k, stone, F, 0, long, -2.5, DECK)
            k.box(white, (long, 0.6, 0.3), (long / 2, y(DECK - 0.5), 0.05), F)
            n = max(1, round(long / 3.6))
            for j in range(n):
                s = mix(0, long, (j + 0.5) / n)
                if i in (6, 7):
                    continue
                if (j + i) % 4 == 1 and i in (2, 3, 11):            # (Where the lorries go in.)
                    flat(k, dark, F, s - 1.5, s + 1.5, 0, 3.6, 0.03)
                    for q in range(7):
                        k.box(net, (3.0, 0.04, 0.04), (s, y(0.3 + q * 0.5), 0.05), F)
                else:
                    flat(k, room if j % 2 else dark, F, s - 1.35, s + 1.35, 2.9, 4.1, 0.03)
                k.box(steel, (0.12, DECK - 0.5, 0.12), (mix(0, long, j / n), y(0), 0.03), F)
        n = max(1, round(long / 2.6))
        for j in range(n):
            k.box(net, (0.06, 1.1, 0.06), (mix(0, long, j / n), y(DECK + 0.02), -0.15), F)
        for h in (0.25, 0.5, 0.75, 1.08):
            k.box(net, (long, 0.035 if h < 1 else 0.07, 0.035 if h < 1 else 0.07), (long / 2, y(DECK + h), -0.15), F)
    k.poly(deck, *[(x, y(DECK), z) for x, z in RING])

    # ---- The hall: glass on all four sides in steel bars, its roof falling away from the plaza to the water.
    top = lambda x: mix(FRONT, REAR, (x + 1.0) / (BACK + 1.0))  # noqa: E731
    N, S = Frame((-1.0, 0, 0), (0, -1), (1, 0)), Frame((BACK, 0, 0), (0, 1), (-1, 0))
    V, E = Frame((-1.0, 0, -HALF), (-1, 0), (0, -1)), Frame((-1.0, 0, HALF), (-1, 0), (0, 1))
    flat(k, pane, N, -HALF, HALF, DECK, FRONT)
    flat(k, pane, S, -HALF, HALF, DECK, REAR)
    deep = -1.0 - BACK
    for F in (V, E):
        k.poly(pane, F(0, y(DECK)), F(deep, y(DECK)), F(deep, y(REAR)), F(0, y(FRONT)))
    for i in range(21):
        thick = 0.26 if i % 4 == 0 else 0.12 if i % 2 == 0 else 0.07
        k.box(steel if i % 4 == 0 else bar, (thick, FRONT - DECK, thick * 1.3), (mix(-HALF, HALF, i / 20), y(DECK), 0.05), N)
    for i in range(27):
        s = deep * i / 26
        thick = 0.26 if i % 4 == 0 else 0.12 if i % 2 == 0 else 0.07
        for F in (V, E):
            k.box(steel if i % 4 == 0 else bar, (thick, top(-1.0 - s) - DECK, thick * 1.3), (s, y(DECK), 0.05), F)
    j, v = 0, DECK + 1.22
    while v < FRONT - 0.3:
        t = 0.16 if j % 3 == 2 else 0.07
        k.box(steel if j % 3 == 2 else bar, (HALF * 2, t, t * 1.4), (0, y(v), 0.07), N)
        far = min(deep, (FRONT - v) / (FRONT - REAR) * deep)        # (As far back as the roof lets it.)
        for F in (V, E):
            k.box(steel if j % 3 == 2 else bar, (far, t, t * 1.4), (far / 2, y(v), 0.07), F)
        if v < REAR:
            k.box(bar, (HALF * 2, t, t), (0, y(v), 0.07), S)
        v += 1.22
        j += 1
    over = 0.7
    a, b = (-1.0 + over, top(-1.0 + over)), (BACK - over, top(BACK - over))
    for q, m in ((0.02, soffit), (0.55, white)):
        k.poly(m, *[(x, y(h + q), z) for (x, h), z in ((a, -HALF - over), (a, HALF + over), (b, HALF + over), (b, -HALF - over))])
    k.grid(white, [[(x, y(h + q), z) for (x, h), z in ((a, -HALF - over), (a, HALF + over), (b, HALF + over), (b, -HALF - over))] for q in (0.02, 0.55)], True, 20)
    # (Its beams under the roof and two of its posts, seen through the front at night: dark lines on the lit glass.)
    for i in range(1, 5):
        k.box(dark, (0.12, 0.12, 0.05), (mix(-HALF, HALF, i / 5), y(FRONT - 1.4), 0.12), N)

    # ---- Behind it the boats' own side: ribbed metal, a stair tower in glass, a roof of solar panels sloping up to it.
    HIGH, x0, x1, half = 15.5, BACK - 1.5, -86.0, 26.0
    for F, h in ((Frame(((x0 + x1) / 2, 0, -half), (1, 0), (0, -1)), (x0 - x1) / 2), (Frame(((x0 + x1) / 2, 0, half), (1, 0), (0, 1)), (x0 - x1) / 2), (Frame((x0, 0, 0), (0, 1), (1, 0)), half), (Frame((x1, 0, 0), (0, 1), (-1, 0)), half)):
        flat(k, rib, F, -h, h, DECK, HIGH)
        n = round(h * 2 / 0.9)
        for i in range(n + 1):
            k.box(rib, (0.12, HIGH - DECK, 0.08), (mix(-h, h, i / n), y(DECK), 0.04), F)
        k.box(white, (h * 2 + 0.3, 0.5, 0.3), (0, y(HIGH - 0.3), 0.08), F)
        m = round(h * 2 / 7)
        for i in range(m):
            s = mix(-h, h, (i + 0.5) / m)
            flat(k, pane, F, s - 2.2, s + 2.2, 11.4, 13.4, 0.1)
            for q in (-2.2, -0.75, 0.75, 2.2):
                k.box(bar, (0.1, 2.1, 0.12), (s + q, y(11.35), 0.12), F)
    k.poly(deck, *[(x, y(HIGH), z) for x, z in ((x0, -half), (x0, half), (x1, half), (x1, -half))])
    tx, tz = -57.0, -29.0
    for F, h, m in ((Frame((tx + 4.2, 0, tz), (0, 1), (1, 0)), 3.2, rib), (Frame((tx - 4.2, 0, tz), (0, 1), (-1, 0)), 3.2, rib), (Frame((tx, 0, tz - 3.2), (1, 0), (0, -1)), 4.2, pane), (Frame((tx, 0, tz + 3.2), (1, 0), (0, 1)), 4.2, rib)):
        flat(k, m, F, -h, h, 0, 22.5)
        for i in range(8):
            k.box(steel, (h * 2, 0.32, 0.12), (0, y(0.4 + i * 3.0), 0.05), F)
        for q in (-1, 0, 1):
            k.box(steel, (0.2, 22.5, 0.14), (q * (h - 0.1), y(0), 0.05), F)
    k.box(white, (9.0, 0.5, 7.0), (tx, y(22.5), tz))
    lo, hi = (-44.0, 14.6), (-61.0, 21.2)
    for i in range(18):                                             # (Its slats: the sky shows between them.)
        x, h = mix(lo[0], hi[0], (i + 0.5) / 18), mix(lo[1], hi[1], (i + 0.5) / 18)
        k.box(dark, (0.72, 0.1, 17.5), (x, y(h), -16.0))
    for z in (-24.5, -16.0, -7.5):
        k.pipe(steel, [(lo[0], y(lo[1] - 0.2), z), (hi[0], y(hi[1] - 0.2), z)], 0.16, 5)
        k.box(steel, (0.3, 5.4, 0.3), (-60.0, y(HIGH), z))
        k.box(steel, (0.3, 2.2, 0.3), (-50.0, y(HIGH - 0.4), z))

    # ---- Its slips on the water: three dark mouths, and the piles the boats lean on.
    a, b = RING[6], RING[7]
    long = math.dist(a, b)
    u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
    F = Frame((a[0], 0, a[1]), u, (-u[1], u[0]))
    for i in range(3):
        s = long * (i + 0.5) / 3
        flat(k, dark, F, s - 7.5, s + 7.5, 0, 4.9, 0.05)
        for e in (-1, 1):
            k.box(steel, (0.7, 9.5, 0.7), (s + e * 8.2, y(0), 0.5), F)
        k.box(steel, (17.1, 0.7, 0.7), (s, y(9.2), 0.5), F)
    for i in range(4):
        for j in range(9):
            for e in (-0.5, 0.5):
                k.pipe(wood, [F(long * i / 3 * 0.96 + long * 0.02 + e, y(-5), 1.0 + j * 2.6), F(long * i / 3 * 0.96 + long * 0.02 + e, y(1.6 - j * 0.05), 1.0 + j * 2.6)], 0.24, 6)
        k.box(wood, (1.7, 0.5, 21.5), (long * i / 3 * 0.96 + long * 0.02, y(0.2), 11.5), F)

    # ---- The canopy: a steel edge curving in over the doors, its underside and the lamps in that.
    R, CX, END = 45.0, 51.8, 0.655                                  # (The curve's middle is out in the plaza.)
    edge = lambda t, d=0.0: (CX - (R - d) * math.cos(t), (R - d) * math.sin(t))  # noqa: E731
    turns = [mix(-END, END, i / 36) for i in range(37)]
    prof = [(-0.25, LOW), (0.0, LOW + 0.05), (0.1, LOW + 0.3), (0.1, LOW + 0.72), (0.0, DECK + 0.02), (-0.7, DECK + 0.05)]
    k.grid(steel, [[(edge(t, d)[0], y(v), edge(t, d)[1]) for t in turns] for d, v in prof], angle=25)
    for m, v in ((soffit, LOW), (deck, DECK + 0.03)):
        front = [(edge(t, -0.2)[0], y(v), edge(t, -0.2)[1]) for t in turns]
        back = [(min(-0.02, 0.0) if abs(z) < 21.8 else 0.0, y(v), z) for _, _, z in front]
        k.grid(m, [front, back], angle=20)
    for e in (-1, 1):                                               # (Its two ends.)
        fx, fz = edge(e * END, -0.1)
        k.poly(steel, (fx, y(LOW), fz), (0, y(LOW), fz), (0, y(DECK), fz), (fx, y(DECK), fz))
    for i in range(25):
        t = mix(-END * 0.96, END * 0.96, i / 24)
        c, s = math.cos(t), -math.sin(t)
        for d, long in ((-1.5, 1.3), (-4.4, 1.0)):
            q = [edge(t, d + e * long / 2) for e in (-1, 1)]
            if q[0][0] < 0.4:
                continue
            k.poly(strip, *[(x + w * s, y(LOW - 0.03), z - w * c) for (x, z), w in ((q[0], -0.09), (q[1], -0.09), (q[1], 0.09), (q[0], 0.09))])
    for t in (-0.6, -0.5, 0.5, 0.6):
        for d in (-2.2, -8.5):
            px, pz = edge(t, d)
            if px > 1.5:
                k.turned(steel, [(0.36, y(-0.5)), (0.36, y(LOW))], 14, (px, 0, pz))
                k.turned(dark, [(0.38, y(0)), (0.38, y(0.18))], 14, (px, 0, pz))

    # ---- The doors: eight bays of three pairs, a band of green glass over them, clear glass above that.
    D = Frame((-0.05, 0, 0), (0, -1), (1, 0))
    flat(k, room, D, -21.8, 21.8, 0, 2.85)
    flat(k, green, D, -21.8, 21.8, 2.95, 3.6, 0.04)
    flat(k, room, D, -21.8, 21.8, 3.68, LOW, 0.0)
    for v, t in ((0.0, 0.14), (2.82, 0.16), (3.58, 0.1), (LOW - 0.1, 0.12)):
        k.box(steel, (43.6, t, 0.16), (0, y(v), 0.08), D)
    for i in range(9):
        k.box(steel, (0.62, LOW, 0.46), (mix(-21.5, 21.5, i / 8), y(0), 0.16), D)
    for i in range(8):
        a, b = mix(-21.5, 21.5, i / 8) + 0.31, mix(-21.5, 21.5, (i + 1) / 8) - 0.31
        for j in range(4):
            k.box(steel, (0.16, LOW, 0.2), (mix(a, b, j / 3), y(0), 0.09), D)
        for j in range(6):
            s = mix(a, b, (j + 0.5) / 6)
            w = (b - a) / 6
            for e in (-1, 1):
                k.box(steel, (0.09, 2.7, 0.1), (s + e * (w / 2 - 0.06), y(0.1), 0.09), D)
            for v, t in ((0.1, 0.3), (0.98, 0.16), (2.62, 0.16)):
                k.box(steel, (w - 0.1, t, 0.1), (s, y(v), 0.09), D)
            k.box(dark, (0.05, 0.62, 0.08), (s + (w / 2 - 0.14) * (1 if j % 2 == 0 else -1), y(0.95), 0.18), D)

    # ---- The way up to the deck, beside the doors on the harbour park's side, and the low wall under it.
    for i in range(30):
        k.box(stone, (2.6, 0.18 * (i + 1), 0.33), (1.6, y(0), -23.4 - 0.31 * i))
    for x in (0.3, 2.9):
        k.pipe(net, [(x, y(1.0), -23.3), (x, y(DECK + 0.95), -32.6)], 0.045, 5)
        k.poly(net, (x, y(0.1), -23.3), (x, y(DECK), -32.6), (x, y(DECK + 0.9), -32.6), (x, y(0.95), -23.3))
    k.box(stone, (3.2, DECK, 1.6), (1.6, y(0), -33.5))

    # ---- The posts across the plaza that keep the traffic out, along the canopy's edge.
    for i in range(22):
        px, pz = edge(mix(-0.5, 0.5, i / 21), 1.6)
        k.turned(steel, [(0.24, y(-0.3)), (0.24, y(1.0)), (0.2, y(1.06)), (0.0, y(1.07))], 10, (px, 0, pz))

    # ---- STATEN ISLAND FERRY, from the river's side round to the park's.
    words, high, gap, space = "STATEN ISLAND FERRY", 3.7, 0.74, 1.9
    long = sum(SIGN[c][0] * high + gap if c != " " else space for c in words) - gap
    at = -long / 2
    for c in words:
        if c == " ":
            at += space
            continue
        w = SIGN[c][0] * high
        t = -(at + w / 2) / (R + 0.5)
        x, z = edge(t, -0.5)
        n = (math.cos(t), -math.sin(t))
        along = (n[1], -n[0])
        F = Frame((x - along[0] * w / 2, 0, z - along[1] * w / 2), along, n)
        letter(k, face, side, tube, F, c, DECK + 0.12, high)
        for e in (0.25, 0.75):                                      # (What holds it up from behind.)
            k.pipe(net, [F(w * e, y(DECK + 0.1), -1.5), F(w * e, y(DECK + 2.3), -0.25)], 0.05, 4)
        at += w + gap
    print("the letters:", round(long, 1), "m round", round(2 * END * R, 1))
    return k.node("whitehall-terminal", 8.0, 0.5, 12, broad=True)


def pier_17():
    # Pier 17 at the South Street Seaport (2018): two floors of shops set back behind a frame of grey steel, and over them a box of ribbed glass in
    # upright channels that stand out from the clear panes between them, lit from within after dark; a lawn and a stage on its roof. x: toward the
    # city, z: toward the Brooklyn Bridge. (Its outline's the open map's.)
    k = Kit()
    rnd = random.Random(17)
    steel, tin, wood = mat("ps_steel", 0x8B9297, 0.5, 0.2), mat("ps_tin", 0x7C8387, 0.6, 0.12), mat("ps_wood", 0x8A5A3E, 0.8)
    soffit, rust, floor = mat("ps_soffit", 0xA9794C, 0.75), mat("ps_rust", 0xA04A30, 0.6), mat("ps_deck", 0x8C8A84, 0.92)
    glass, second = mat("ps_glass_moon_beam_w", 0xBFD2CF, 0.24, 0.05), mat("ps_white_moon_beam_w", 0xC9D6DC, 0.24, 0.05)
    pane, shop, clear = mat("ps_pane", 0x4F8391, 0.08, 0.35), mat("ps_shop_door_beam_w", 0x8E6E45, 0.25), mat("ps_wall_door_beam_w", 0x8FA9AE, 0.08, 0.4)
    lawn, black, cloth = mat("ps_lawn", 0x5E8A3C, 0.95), mat("ps_black", 0x1D1F21, 0.6, 0.3), mat("ps_cloth", 0xE2A93B, 0.85)
    pot, leaf, rail = mat("ps_pot", 0x7B3F2A, 0.8), mat("ps_leaf", 0x44713A, 0.95), mat("ps_rail", 0x7C8488, 0.4, 0.4)
    X, Z, LOW, MID, TOP, MAST = 51.6, 30.8, 4.4, 8.6, 20.6, 24.6
    # Round it, city end first; at each end a slot of clear glass between the two halves.
    ring = [(X, -Z), (-X, -Z), (-X, -6.0), (-46.7, -6.0), (-46.7, 5.2), (-X, 5.2), (-X, Z), (X, Z), (X, 9.5), (46.4, 9.5), (46.4, 2.0), (X, 2.0)]

    def side(a, b, d=0.0):
        """The frame of the wall from a to b, moved out by d (a to b runs with the outside on the right)."""
        long = math.dist(a, b)
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        n = (-u[1], u[0])
        return Frame((a[0] + n[0] * d, 0, a[1] + n[1] * d), u, n), long

    # (Is n outward? The ring goes from the city's end along the south side: u = -x, so n = ( 0, -1 ): out.)
    k.poly(floor, *[(x, y(TOP), z) for x, z in ring])
    k.poly(soffit, *[(x, y(MID), z) for x, z in ring])
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        F, long = side(a, b)
        if long < 11.5:                                             # (The slot, clear from the deck up.)
            flat(k, clear, F, 0, long, MID - 0.2, TOP)
            for j in range(round(long / 1.9) + 1):
                k.box(steel, (0.1, TOP - MID, 0.14), (long * j / round(long / 1.9), y(MID), 0.04), F)
            for j in range(9):
                k.box(steel, (long, 0.09, 0.12), (long / 2, y(mix(MID, TOP, j / 8)), 0.04), F)
        else:
            # The box of glass: channels a metre and more wide, each its own way out, two storeys of them, panes between.
            flat(k, pane, F, 0, long, MID, TOP)
            n = round(long / 2.62)
            step = long / n
            hole = (30.0, 58.0) if i == 0 else None                 # (The big clear window over the way through.)
            for j in range(n):
                s = step * (j + 0.5)
                if hole and hole[0] < s < hole[1]:
                    continue
                for v0, v1, off in ((MID + 0.1, 14.35, 0.0), (14.65, TOP + 0.25, 0.0)):
                    half, out = rnd.uniform(0.6, 0.78), rnd.choice((0.34, 0.5, 0.66))
                    at = s + rnd.uniform(-0.12, 0.12)
                    m = second if rnd.random() < 0.3 else glass
                    top = v1 + rnd.choice((0, 0, 0.25))
                    prof = [(at - half, 0.02), (at - half + 0.1, out), (at + half - 0.1, out), (at + half, 0.02)]
                    k.grid(m, [[F(q, y(v0), d) for q, d in prof], [F(q, y(top), d) for q, d in prof]], angle=20)
                    k.poly(m, *[F(q, y(top), d) for q, d in prof])
                    k.poly(m, *[F(q, y(v0), d) for q, d in prof])
                    for q in (-0.34, 0.0, 0.34):                    # (The joints between its strips.)
                        k.box(tin, (0.025, top - v0, 0.02), (at + q * half * 2 * 0.9, y(v0), out), F)
                for v in (11.4, 17.6):
                    k.box(tin, (step * 0.5, 0.1, 0.1), (s + step / 2, y(v), 0.05), F)
            for v, t, d in ((MID - 0.25, 0.4, 0.2), (14.35, 0.3, 0.14), (TOP, 0.25, 0.12)):
                k.box(tin, (long, t, d * 2), (long / 2, y(v), 0), F)
            if hole:
                a_, b_ = hole
                flat(k, clear, F, a_ + 0.4, b_ - 0.4, LOW + 0.6, 17.6, 0.72)
                for j in range(15):
                    k.box(steel, (0.09, 17.0 - LOW, 0.12), (mix(a_ + 0.4, b_ - 0.4, j / 14), y(LOW + 0.6), 0.76), F)
                for j in range(9):
                    k.box(steel, (b_ - a_ - 0.8, 0.09, 0.12), ((a_ + b_) / 2, y(mix(LOW + 0.6, 17.6, j / 8)), 0.76), F)
        # The two floors under it, set back: metal with rust-red windows over timber and shop glass.
        if long < 11.5 and abs(a[0] - b[0]) > 1:
            continue
        G, _ = side(a, b, -3.2)
        lo, hi = (3.2, long - 3.2) if long > 40 else (3.2 if i in (6, 11) else 0, long - (3.2 if i in (1, 7) else 0))
        lo, hi = (0, long) if long < 11.5 else (max(0, lo), hi)
        flat(k, tin, G, lo, hi, LOW, MID)
        flat(k, wood, G, lo, hi, -0.6, LOW)
        n = max(1, round((hi - lo) / 4.0))
        for j in range(n):
            s = mix(lo, hi, (j + 0.5) / n)
            if i == 0 and 32 < s < 56:                              # (The way through to the water.)
                flat(k, clear, G, s - 1.95, s + 1.95, 0, MID - 0.3, 0.04)
                for q in (-1.95, 0, 1.95):
                    k.box(steel, (0.12, MID, 0.16), (s + q, y(0), 0.08), G)
                continue
            for q in (-0.95, 0.95):
                k.box(rust, (1.3, 2.2, 0.16), (s + q, y(5.4), 0.06), G)
                flat(k, shop if (j * 2 + (q > 0) + i) % 3 else pane, G, s + q - 0.52, s + q + 0.52, 5.52, 7.48, 0.16)
            if j % 5 != 4:
                k.box(black, (3.2, 3.2, 0.14), (s, y(0.25), 0.05), G)
                flat(k, shop, G, s - 1.5, s + 1.5, 0.45, 3.35, 0.14)
                for q in (-0.5, 0.5):
                    k.box(black, (0.08, 2.9, 0.08), (s + q, y(0.45), 0.16), G)
        k.box(tin, (hi - lo, 0.3, 0.3), ((lo + hi) / 2, y(LOW - 0.1), 0.1), G)
    # The frame outside it all: posts from the deck to over the roof, a rim along their heads, and rods back to the roof.
    for a, b, n in (((X, -Z), (-X, -Z), 13), ((-X, Z), (X, Z), 13), ((X, Z), (X, 9.5), 3), ((X, 2.0), (X, -Z), 4), ((-X, -Z), (-X, -6.0), 3), ((-X, 5.2), (-X, Z), 3)):
        F, long = side(a, b, 1.05)
        for j in range(n + 1):
            s = mix(0.0, long, j / n)
            k.box(steel, (0.42, MAST + 0.6, 0.42), (s, y(-0.6), 0), F)
            k.box(steel, (0.2, 0.24, 1.1), (s, y(MID - 0.1), -0.5), F)
            k.pipe(steel, [F(s, y(MAST - 0.1), 0), F(s, y(TOP + 0.2), -2.6)], 0.09, 5)
            if j < n:                                               # (Each bay's pair of thin rods, up to the heads of the posts.)
                mid = s + long / n / 2
                for e in (0, 1):
                    k.pipe(steel, [F(s + e * long / n, y(MAST - 0.2), 0), F(mid, y(TOP + 0.35), -0.6)], 0.045, 4)
        k.box(steel, (long + 0.4, 0.32, 0.32), (long / 2, y(MAST - 0.16), 0), F)
    # Its roof: a lawn, boards round it, the stage at the water's end, a glass rail.
    k.box(lawn, (52, 0.18, 34), (12, y(TOP), -2))
    for x in (-34.0, -20.5):
        for z in (-15.5, 15.5):
            for q in (-0.6, 0.6):
                k.box(black, (0.16, 10.5, 0.16), (x + q, y(TOP), z), None)
                k.box(black, (0.16, 10.5, 0.16), (x, y(TOP), z + q), None)
    k.box(black, (15.5, 1.5, 33), (-27.2, y(TOP + 9.6), 0))
    k.box(black, (13.5, 1.1, 30), (-27.2, y(TOP), 0))
    k.box(mat("ps_white", 0xE8E8E4, 0.6), (0.3, 2.6, 33.4), (-19.3, y(TOP + 9.2), 0))
    k.box(tin, (12, 3.6, 10), (-42.0, y(TOP), -20.0))
    k.box(tin, (9, 3.2, 16), (-42.0, y(TOP), 18.0))
    for a, b in ((ring[0], ring[1]), (ring[6], ring[7]), (ring[7], ring[8]), (ring[11], ring[0])):
        F, long = side(a, b, -0.5)
        for h in (0.55, 1.1):
            k.box(rail, (long, 0.05, 0.05), (long / 2, y(TOP + h), 0), F)
    # Along the side toward the ships: umbrellas and plants in long boxes.
    F, long = side(ring[0], ring[1], 3.6)
    for i in range(8):
        s = 4.0 + i * 3.35
        k.pipe(wood, [F(s, y(0), 0.8), F(s, y(3.05), 0.8)], 0.05, 5)
        k.grid(cloth, [[F(s + math.cos(math.tau * j / 8 + 0.4) * r, y(h), 0.8 + math.sin(math.tau * j / 8 + 0.4) * r) for j in range(8)] for r, h in ((1.65, 2.42), (1.6, 2.6), (0.05, 3.1))], True, 20)
        k.box(wood, (1.1, 0.72, 1.1), (s, y(0), 0.8), F)
        k.box(pot, (2.7, 0.6, 0.6), (s, y(0), 3.1), F)
        for q in (-0.95, -0.3, 0.35, 1.0):
            k.ball(leaf, rnd.uniform(0.34, 0.5), F(s + q, y(rnd.uniform(0.75, 0.95)), 3.1), (1, 1, 1), 6, 4)
    return k.node("pier-17", 6.0, 0.5, 12, broad=True)
