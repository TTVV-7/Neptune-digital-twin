"""Inside the round arena over Pennsylvania Station, for City Drive to drive through: in from Eighth Avenue, 31st Street or 33rd Street, down a way
under the stands and out onto a basketball court with a full house round it. new-york.py makes it; scripts/new-york/shapes/madison-square-garden.mjs
is the outside, round the same middle. Metres, y up, +x along its heading (uptown), +z to the right (toward Seventh Avenue). Drawn from photos anyone
may look at: the ceiling's fanned wooden panels, the lamps along its ribs, the ring they meet at and the board hung from it. No team's name, colours'
badge or sponsor's anywhere: the words are the place's own.
Everything named "_indoor" is lit by the hall's own light (src/drive-app/city/halls.js, hall-arena.js), which also draws the court's lines, the
screens and everyone in the seats: the same numbers are there, so change both.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from bronzes import GROUND  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from paris import facing  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND
FLOOR = g + 0.06
AX, AZ = 5.0, 11.0                                  # Every row of seats is as far (D) from this box all round, so the bowl's corners are round.
D0 = 13.0                                           # The boards round the floor.
ROW = 0.86                                          # How deep a row is.
LOWER, LOW0, LOW_RISE = 16, 1.5, 0.40               # The stands by the floor: rows, how high the first is, how much higher each next one.
UPPER, UP0, UP_RISE, UD0 = 19, 12.3, 0.56, 28.4     # Those over them, and how far out their first row is.
LOW1, UP1 = LOW0 + (LOWER - 1) * LOW_RISE, UP0 + (UPPER - 1) * UP_RISE
SEAT = 0.5                                          # How far into its row somebody sits.
WAY, HIGH = 4.6, 7.2                                # Half the width of a way in under the stands, and its height.
OUT = 63.2                                          # Where the ways come out, north and south.
FRONT, LOBBY, LOBBY_HIGH, LOBBY_IN = -75.6, 14.2, 9.2, -58.0  # The front on Eighth Avenue ( z ), half the lobby's width, its height, its inner wall.
RIM, EDGE, DIP, HUB = 58.0, 31.0, 4.2, 8.6          # The ceiling: how far out, how high there, how much lower in the middle, the ring there.


def ring(d, corner=8):
    """The bowl's outline, d from its box, in runs between the ways in: [ [ ( x, z ), ... ], ... ]."""
    def bend(cx, cz, a0):
        return [(cx + math.cos(a0 + math.pi / 2 * i / corner) * d, cz + math.sin(a0 + math.pi / 2 * i / corner) * d) for i in range(corner + 1)]
    first = [(AX + d, mix(WAY, AZ, t)) for t in (0, 0.5)] + bend(AX, AZ, 0) + bend(-AX, AZ, math.pi / 2) + [(-AX - d, mix(AZ, WAY, t)) for t in (0.5, 1)]
    second = [(-AX - d, mix(-WAY, -AZ, t)) for t in (0, 0.5)] + bend(-AX, -AZ, math.pi) + [(-WAY, -AZ - d)]
    third = [(WAY, -AZ - d)] + bend(AX, -AZ, -math.pi / 2) + [(AX + d, mix(-AZ, -WAY, t)) for t in (0.5, 1)]
    return [first, second, third]


def whole(d, corner=8):
    """All the way round ( closed )."""
    a, b, c = ring(d, corner)
    return a + b + c


def under(r):
    """How high the ceiling is, r from the middle."""
    return FLOOR + EDGE - DIP * (1 - min(1, r / RIM) ** 1.6)


def garden_hall():
    k = Kit()
    y = lambda v: FLOOR + v  # noqa: E731
    court, deck = mat("ga_court_indoor", 0xD6AE7C, 0.2), mat("ga_deck_indoor", 0x3A3C42, 0.9)
    stand, board = mat("ga_stand_indoor", 0x3B4358, 0.8), mat("ga_boards_indoor", 0x1C2A48, 0.6)
    crowd, ribbon, screen = mat("ga_crowd_indoor", 0xFFFFFF, 0.9), mat("ga_ribbon_indoor", 0xFFFFFF, 0.4), mat("ga_screen_indoor", 0xFFFFFF, 0.4)
    room, black, steel = mat("ga_suite_room_indoor", 0xFFD7A0, 0.6), mat("ga_black_indoor", 0x14161B, 0.8), mat("ga_steel_indoor", 0x5A6068, 0.6)
    wood, dark = mat("ga_wood_indoor", 0xC57A3E, 0.7), mat("ga_void_indoor", 0x2A2320, 0.9)
    bulb, strip, warm = mat("ga_bulb_lamp_indoor", 0xFFE6BE, 0.4), mat("ga_strip_lamp_indoor", 0xF4F7FF, 0.4), mat("ga_orange_lamp_indoor", 0xFF7A2C, 0.4)
    wall, blue, orange = mat("ga_wall_indoor", 0x8C919C, 0.8), mat("ga_blue_indoor", 0x23468F, 0.7), mat("ga_orange_indoor", 0xD9571E, 0.7)
    pale, tiles, brass = mat("ga_lobby_stone_indoor", 0xCFC7B8, 0.7), mat("ga_lobby_floor_indoor", 0xA7A29A, 0.2), mat("ga_brass_indoor", 0xB98A4A, 0.4)
    white = mat("ga_white_indoor", 0xE9E6DE, 0.8)

    # --- the floor: the court in the middle of it ( its lines are drawn by the hall's light ), as far as the boards
    for ix in range(6):
        for iz in range(8):
            a, b, c, d = mix(-18, 18, ix / 6), mix(-18, 18, (ix + 1) / 6), mix(-24, 24, iz / 8), mix(-24, 24, (iz + 1) / 8)
            k.poly(court, (a, y(0), c), (b, y(0), c), (b, y(0), d), (a, y(0), d))
    # Its name in the blue at either end, to be read by whoever comes in there.
    letters(k, white, lambda s, v, d: (s, y(d), v), "NEW YORK", 0, -16.45, 1.55, 0.012, fine=2)
    letters(k, white, lambda s, v, d: (-s, y(d), -v), "NEW YORK", 0, -16.45, 1.55, 0.012, fine=2)
    # A ramp on the right-hand half of each side's way in: over it and out across the court.
    for s in (-1, 1):
        ramp(k, lambda x, v, z, s=s: (s * x, y(v), -s * z), blue, orange, white, steel)

    # --- the stands: a run of steps between each two ways in, and everyone in them ( a strip a row: hall-arena.js draws the people on it )
    lower = [(D0, 0.0), (D0, LOW0 - 0.1), (D0 + 0.12, LOW0 - 0.1), (D0 + 0.12, LOW0 - 0.35), (D0 + 0.4, LOW0 - 0.35)]
    for i in range(LOWER):
        d = D0 + 0.4 + i * ROW
        lower += [(d, LOW0 + i * LOW_RISE), (d + ROW, LOW0 + i * LOW_RISE)]
    lower += [(29.6, LOW1)]
    upper = [(29.6, 11.0), (28.0, 11.0), (28.0, 11.15)]
    edge = [(28.0, 12.2), (28.0, 12.55), (28.12, 12.55), (28.12, 12.1), (UD0, 12.1)]
    for j in range(UPPER):
        d = UD0 + j * ROW
        edge += [(d, UP0 + j * UP_RISE), (d + ROW, UP0 + j * UP_RISE)]
    edge += [(45.6, UP1), (45.6, UP1 + 1.0)]
    runs = lambda d: ring(d)  # noqa: E731
    for n in range(3):
        k.grid(board, [[(x, y(v), z) for x, z in runs(d)[n]] for d, v in lower[:3]], angle=20)
        k.grid(stand, [[(x, y(v), z) for x, z in runs(d)[n]] for d, v in lower[2:]], angle=20)
        # ( Lit boards along the front, a hand's width proud of them. )
        k.grid(ribbon, [[(x, y(v), z) for x, z in runs(D0 - 0.03)[n]] for v in (0.45, 1.25)], angle=20)
        for i in range(LOWER):
            d, v = D0 + 0.4 + i * ROW + SEAT, LOW0 + i * LOW_RISE
            k.grid(crowd, [[(x, y(v + h), z) for x, z in runs(d)[n]] for h in (0.0, 2.05)], angle=20)
    ends = lambda d: [q + [q[0]] for q in [whole(d)]][0]  # noqa: E731
    k.grid(black, [[(x, y(v), z) for x, z in ends(d)] for d, v in upper], angle=20)
    k.grid(ribbon, [[(x, y(v), z) for x, z in ends(28.0 - 0.03)] for v in (11.15, 12.2)], angle=20)
    k.grid(stand, [[(x, y(v), z) for x, z in ends(d)] for d, v in edge], angle=20)
    for j in range(UPPER):
        d, v = UD0 + j * ROW + SEAT, UP0 + j * UP_RISE
        k.grid(crowd, [[(x, y(v + h), z) for x, z in ends(d)] for h in (0.0, 2.05)], angle=20)
    # The boxes between them, lit, a post every few metres; a lit walk behind the top row and the dark wall over it.
    k.grid(room, [[(x, y(v), z) for x, z in ends(29.55)] for v in (LOW1 + 0.9, 10.7)], angle=20)
    k.grid(steel, [[(x, y(v), z) for x, z in ends(d)] for d, v in ((29.4, LOW1), (29.4, LOW1 + 0.95), (29.55, LOW1 + 0.95))], angle=20)
    for q in walked(whole(29.5), 4.4):
        F = facing(q[0], q[1], *q[2])
        k.box(black, (0.3, 11.0 - LOW1, 0.34), (0, y(LOW1), 0), F)
    k.grid(bulb, [[(x, y(v), z) for x, z in ends(45.5)] for v in (UP1 + 2.7, UP1 + 3.05)], angle=20)
    k.grid(dark, [[(x, y(v), z) for x, z in ends(45.62)] for v in (UP1 + 0.9, EDGE + 1.0)], angle=20)

    # --- the ways in: one from each side, and one from the front
    for F, far in ((facing(0, 0, 1, 0), OUT), (facing(0, 0, -1, 0), OUT), (facing(0, 0, 0, -1), -LOBBY_IN)):
        near = (AX if far == OUT else AZ) + D0
        passage(k, F, near, far, y, dict(deck=deck, wall=wall, blue=blue, orange=orange, black=black, strip=strip, warm=warm, stand=stand, steel=steel))
    lobby(k, y, pale, tiles, brass, bulb, blue, orange, black, white, warm)

    # --- the ceiling: wooden panels fanned out from a ring in the middle, each a little aslant, and a row of lamps down every rib between
    n = 48
    k.grid(dark, [[(math.cos(TAU * j / n) * r, under(r) + 1.1, math.sin(TAU * j / n) * r) for j in range(n)] for r in (HUB - 1, 24, 42, 62)], True, 40)
    steps = (HUB + 0.7, 20, 32, 45, 57.6)
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n
        rows = []
        for r in steps:
            gap = 0.42 / r + 0.012
            p, q, lean = a0 + gap, a1 - gap, 0.95 * r / RIM
            rows.append([(math.cos(p) * r, under(r) + 0.15, math.sin(p) * r), (math.cos(q) * r, under(r) + 0.15 + lean, math.sin(q) * r)])
        k.grid(wood, rows, angle=20)
        c, s = math.cos(a0), math.sin(a0)
        k.pipe(black, [(c * r, under(r) + 0.05, s * r) for r in (HUB, 32, 57.6)], 0.16, 4, caps=False)
        for m in range(8):
            r = 14 + m * 5.6 + (i % 2) * 2.6
            if r < 56:
                k.box(bulb, (0.34, 0.12, 0.34), (c * r, under(r) - 0.22, s * r))
    # The ring they all meet at, the ring of lamps round it, and the board hung from it.
    middle = under(HUB)
    k.turned(black, [(HUB + 0.6, middle + 0.9), (HUB + 0.9, middle - 0.4), (HUB, middle - 1.3), (6.2, middle - 1.3), (6.0, middle - 0.5), (2.4, middle - 0.5), (2.2, middle - 2.6), (0.01, middle - 2.6)], 32)
    for j in range(24):
        a = TAU * (j + 0.5) / 24
        k.box(bulb, (0.5, 0.14, 0.5), (math.cos(a) * 7.4, middle - 1.42, math.sin(a) * 7.4))
        k.pipe(steel, [(math.cos(a) * HUB, middle - 0.9, math.sin(a) * HUB), (math.cos(a) * 2.2, middle - 1.6, math.sin(a) * 2.2)], 0.08, 4, caps=False)
    for r, high in ((19.0, 24.6), (31.0, 26.0)):
        k.turned(steel, [(r + 0.16, y(high)), (r, y(high) + 0.16), (r - 0.16, y(high)), (r, y(high) - 0.16)][::-1] + [(r + 0.16, y(high))], 40)
        for j in range(16 if r < 20 else 24):
            a = TAU * (j + 0.5) / (16 if r < 20 else 24)
            F = facing(math.cos(a) * (r - 0.5), math.sin(a) * (r - 0.5), -math.cos(a), -math.sin(a))
            k.box(black, (0.9, 0.7, 0.8), (0, y(high) - 0.95, 0), F)
            k.poly(strip, *[F(s, y(high) - 0.95 + h, 0.42) for s, h in ((-0.36, 0.08), (0.36, 0.08), (0.36, 0.62), (-0.36, 0.62))])
            if j % 4 == 0:
                k.pipe(black, [(math.cos(a) * r, y(high), math.sin(a) * r), (math.cos(a) * r, under(r), math.sin(a) * r)], 0.05, 4, caps=False)
    scoreboard(k, y, black, screen, ribbon, steel, middle)
    # Plain banners in two colours, hung round under the ceiling.
    for i in range(20):
        a = TAU * (i + 0.5) / 20
        F = facing(math.cos(a) * 39, math.sin(a) * 39, -math.cos(a), -math.sin(a))
        m = (orange, blue, white)[i % 3]
        for d in (0.0, 0.03):
            k.poly(m, F(-1.1, y(21.6), d), F(1.1, y(21.6), d), F(1.1, y(25.4), d), F(-1.1, y(25.4), d))
        k.poly((blue, orange, orange)[i % 3], *[F(s, y(h), 0.06) for s, h in ((-1.1, 22.2), (1.1, 22.2), (1.1, 22.8), (-1.1, 22.8))])
        for s in (-1.05, 1.05):
            k.pipe(black, [F(s, y(25.4), 0), F(s, under(39) + 0.3, 0)], 0.02, 3, caps=False)
    return k.node("garden-hall", 7.0, 0.45, 14, False, True)


def ramp(k, at, blue, orange, white, steel):
    """A jump: 6 m up to 1.5 m, its arrows pointing the way. at( out, up, across ) gives a point."""
    A, B, TALL, N = 17.4, 11.4, 1.5, 12
    # ( Gently at first, then as steep as it gets. )
    high = lambda x: TALL * (lambda t: t * t * (1.5 - 0.5 * t))((A - x) / (A - B))  # noqa: E731
    xs = [mix(A, B, i / N) for i in range(N + 1)]
    L, R = 0.75, 4.25
    k.grid(blue, [[at(x, high(x) + 0.004, L), at(x, high(x) + 0.004, R)] for x in xs], angle=30)
    for z in (L, R):
        k.grid(steel, [[at(x, 0, z), at(x, high(x) + 0.004, z)] for x in xs], angle=30)
    k.poly(steel, at(B, 0, L), at(B, 0, R), at(B, TALL, R), at(B, TALL, L))
    k.poly(orange, *[at(B - 0.01, v, z) for v, z in ((TALL - 0.3, L), (TALL - 0.3, R), (TALL, R), (TALL, L))])
    mid = (L + R) / 2
    for i, m in enumerate((white, orange, white)):
        x = A - 1.6 - i * 1.45
        for s in (-1, 1):
            k.poly(m, *[at(q, high(q) + 0.02, mid + s * z) for q, z in ((x - 0.7, 0), (x - 0.25, 0), (x + 0.45, 1.3), (x, 1.3))])


def walked(line, step):
    """Spots every step m along a closed line, and the way in from each: [ ( x, z, ( inx, inz ) ) ]."""
    out, left = [], step / 2
    for i in range(len(line)):
        a, b = line[i], line[(i + 1) % len(line)]
        long = math.dist(a, b)
        while left < long:
            t = left / long
            x, z = mix(a[0], b[0], t), mix(a[1], b[1], t)
            cx, cz = max(-AX, min(AX, x)), max(-AZ, min(AZ, z))
            r = math.hypot(cx - x, cz - z)
            out.append((x, z, ((cx - x) / r, (cz - z) / r)))
            left += step
        left -= long
    return out


def passage(k, F, near, far, y, m):
    """A way in under the stands, from the floor ( near, m from the middle ) out to `far`: F's d runs out along it."""
    span = far - near
    n = max(2, round(span / 4))
    at = [near + span * i / n for i in range(n + 1)]
    for a, b in zip(at, at[1:]):
        k.poly(m["deck"], F(-WAY, y(0), a), F(WAY, y(0), a), F(WAY, y(0), b), F(-WAY, y(0), b))
        # ( A painted lane down each side. )
        for s in (-1, 1):
            k.poly(m["orange"], *[F(s * q, y(0.012), d) for q, d in ((WAY - 0.9, a), (WAY - 0.6, a), (WAY - 0.6, b), (WAY - 0.9, b))])
    # Its walls: up to the seats while it's open over there, then up to its ceiling under the boxes.
    side = near - D0
    open_ = [(near, LOW0 - 0.1)]
    for i in range(LOWER):
        d = side + D0 + 0.4 + i * ROW
        open_ += [(d, LOW0 + i * LOW_RISE + 1.0 if i else LOW0 + 0.6), (d + ROW, LOW0 + i * LOW_RISE + 1.0 if i else LOW0 + 0.6)]
    top = side + 27.4
    for s in (-1, 1):
        for (d0, h0), (d1, h1) in zip(open_, open_[1:]):
            if d1 - d0 > 0.01:
                k.poly(m["wall"], F(s * WAY, y(1.1), d0), F(s * WAY, y(1.1), d1), F(s * WAY, y(h1), d1), F(s * WAY, y(h0), d0)) if min(h0, h1) > 1.12 else None
        k.poly(m["blue"], F(s * WAY, y(0), near), F(s * WAY, y(0), far), F(s * WAY, y(1.1), far), F(s * WAY, y(1.1), near))
        k.poly(m["warm"], *[F(s * (WAY - 0.03), y(h), d) for h, d in ((1.1, near + 0.2), (1.1, far), (1.2, far), (1.2, near + 0.2))])
        parts = max(2, round((far - top) / 5))
        for i in range(parts):
            a, b = mix(top, far, i / parts), mix(top, far, (i + 1) / parts)
            k.poly(m["wall"], F(s * WAY, y(1.1), a), F(s * WAY, y(1.1), b), F(s * WAY, y(HIGH), b), F(s * WAY, y(HIGH), a))
        # ( The rail along the open part's top, so nobody falls in. )
        k.pipe(m["steel"], [F(s * WAY, y(h + 0.05), d) for d, h in open_[1::2]], 0.05, 4)
    for i in range(max(2, round((far - top) / 5))):
        parts = max(2, round((far - top) / 5))
        a, b = mix(top, far, i / parts), mix(top, far, (i + 1) / parts)
        k.poly(m["black"], F(-WAY, y(HIGH), a), F(WAY, y(HIGH), a), F(WAY, y(HIGH), b), F(-WAY, y(HIGH), b))
        for s in (-2.6, 2.6):
            k.box(m["strip"], (0.3, 0.1, (b - a) * 0.7), (s, y(HIGH) - 0.12, (a + b) / 2), F)
        k.box(m["steel"], (2 * WAY, 0.35, 0.3), (0, y(HIGH) - 0.35, a + 0.2), F)
    # What closes the way's top where it goes in under the boxes: a lit beam, and the seats' walk over it.
    k.box(m["black"], (2 * WAY, LOW1 + 1.0 - HIGH, 0.35), (0, y(HIGH), top + 0.1), F)
    k.poly(m["stand"], F(-WAY, y(LOW1), top), F(WAY, y(LOW1), top), F(WAY, y(LOW1), side + 29.6), F(-WAY, y(LOW1), side + 29.6))
    k.poly(m["warm"], *[F(s, y(h), top - 0.1) for s, h in ((-WAY + 0.3, HIGH + 0.25), (WAY - 0.3, HIGH + 0.25), (WAY - 0.3, HIGH + 0.4), (-WAY + 0.3, HIGH + 0.4))])


def lobby(k, y, pale, tiles, brass, bulb, blue, orange, black, white, warm):
    """The hall behind the doors on Eighth Avenue: stone, lamps, a row of ticket windows either side."""
    A, L, H, B = FRONT, LOBBY, LOBBY_HIGH, LOBBY_IN
    for i in range(6):
        for j in range(4):
            a, b, c, d = mix(-L, L, i / 6), mix(-L, L, (i + 1) / 6), mix(A, B, j / 4), mix(A, B, (j + 1) / 4)
            k.poly(tiles, (a, y(0), c), (b, y(0), c), (b, y(0), d), (a, y(0), d))
            k.poly(pale, (a, y(H), c), (b, y(H), c), (b, y(H), d), (a, y(H), d))
    for s in (-1, 1):
        for j in range(4):
            c, d = mix(A, B, j / 4), mix(A, B, (j + 1) / 4)
            k.poly(pale, (s * L, y(0), c), (s * L, y(0), d), (s * L, y(H), d), (s * L, y(H), c))
        # The inner wall, either side of the way in.
        k.poly(pale, (s * WAY, y(0), B), (s * L, y(0), B), (s * L, y(H), B), (s * WAY, y(H), B))
        F = facing(s * L, (A + B) / 2, -s, 0)
        for t in (-5.4, -1.8, 1.8, 5.4):
            k.box(brass, (2.6, 0.12, 0.7), (t, y(1.05), 0.35), F)
            k.poly(bulb, *[F(t + a, y(h), 0.03) for a, h in ((-1.1, 1.3), (1.1, 1.3), (1.1, 2.5), (-1.1, 2.5))])
            k.box(black, (2.6, 0.5, 0.1), (t, y(2.6), 0.03), F)
        letters(k, white, F, "TICKETS", 0, y(4.0), 0.9, 0.05, fine=2)
        k.box(orange, (13.6, 0.25, 0.08), (0, y(3.55), 0.02), F)
        for z in (A + 5.2, A + 11.6):
            k.column(pale, facing(0, 0, 0, 1), -s * 9.2, z, y(0), y(H), 0.55, 10)
    k.poly(pale, (-WAY, y(HIGH), B), (WAY, y(HIGH), B), (WAY, y(H), B), (-WAY, y(H), B))
    F = facing(0, B, 0, -1)
    k.box(blue, (2 * L - 1, 0.9, 0.12), (0, y(HIGH + 0.45), 0.05), F)
    letters(k, bulb, F, "TO THE COURT", 0, y(HIGH + 0.66), 0.52, 0.15, fine=2)
    for x in (-10, -5, 0, 5, 10):
        k.box(bulb, (0.5, 0.1, 13), (x, y(H) - 0.1, (A + B) / 2))
    # Its front, to the street: glass in steel, its doors standing open, a lit sign over them.
    steel, glass = mat("ga_front_steel", 0x3B4046, 0.5, 0.6), mat("ga_front_pane", 0x6F8088, 0.12, 0.5, alpha=1.0)
    lit, sign = mat("ga_sign_beam_w", 0xFFD9A0, 0.4), mat("ga_front_board", 0x1B2E5C, 0.6)
    F = facing(0, A, 0, -1)
    for s in (-1, 1):
        k.poly(glass, F(s * 5.4, y(0), -0.1), F(s * L, y(0), -0.1), F(s * L, y(H), -0.1), F(s * 5.4, y(H), -0.1))
        for t in (5.4, 8.3, 11.2, L):
            k.box(steel, (0.28, H, 0.4), (s * t, y(0), 0), F)
        for h in (2.6, 5.2):
            k.box(steel, (L - 5.4, 0.16, 0.3), (s * (L + 5.4) / 2, y(h), 0), F)
    k.poly(glass, F(-5.4, y(HIGH + 0.4), -0.1), F(5.4, y(HIGH + 0.4), -0.1), F(5.4, y(H), -0.1), F(-5.4, y(H), -0.1))
    k.box(steel, (2 * L + 0.4, 0.4, 0.5), (0, y(HIGH), 0), F)
    canopy(k, F, y, sign, lit, steel, 7.6, 3.2, "ARENA")
    # The two side streets' ways out: a frame of lamps round each, and the same sign.
    for s in (-1, 1):
        F = facing(s * (OUT + 0.4), 0, s, 0)
        for t in (-1, 1):
            k.box(sign, (0.7, HIGH + 0.7, 1.0), (t * (WAY + 0.35), y(0), -0.3), F)
            k.poly(lit, *[F(t * WAY + t * a, y(h), 0.22) for a, h in ((0.22, 0.4), (0.48, 0.4), (0.48, HIGH), (0.22, HIGH))])
        k.box(sign, (2 * WAY, 0.7, 1.0), (0, y(HIGH), -0.3), F)
        canopy(k, F, y, sign, lit, steel, 5.6, 2.4, "ARENA")


def canopy(k, F, y, sign, lit, steel, half, deep, text):
    """A sign on a shelf over a way in: a row of bulbs under its edge, letters lit on its face."""
    k.box(sign, (2 * half, 1.5, deep), (0, y(HIGH + 0.75), deep / 2 + 0.2), F)
    k.box(steel, (2 * half + 0.3, 0.14, deep + 0.15), (0, y(HIGH + 0.66), deep / 2 + 0.2), F)
    k.box(steel, (2 * half + 0.3, 0.14, deep + 0.15), (0, y(HIGH + 2.25), deep / 2 + 0.2), F)
    letters(k, lit, F, text, 0, y(HIGH + 0.98), 1.06, deep + 0.26, fine=2)
    for i in range(round(half * 2 / 0.8)):
        k.box(lit, (0.22, 0.14, 0.22), (-half + 0.4 + i * 0.8, y(HIGH + 0.52), deep - 0.1), F)


def scoreboard(k, y, black, screen, ribbon, steel, middle):
    """The board over the middle of the court: four big screens leaning out over it, a smaller one between each two, a ring of words over and under."""
    LOW, TOP, OUTS = 10.2, 15.4, 4.75
    for a in range(4):
        c, s = ((1, 0), (0, 1), (-1, 0), (0, -1))[a]
        F = lambda t, v, d, c=c, s=s: (c * (OUTS + d) - s * t, y(v), s * (OUTS + d) + c * t)  # noqa: E731
        lean = lambda v: 0.9 * (v - LOW) / (TOP - LOW)  # noqa: E731
        q = lambda t, v, d=0.0: F(t, v, lean(v) + d)  # noqa: E731
        k.poly(screen, q(-4.2, LOW + 0.2), q(4.2, LOW + 0.2), q(4.2, TOP - 0.2), q(-4.2, TOP - 0.2))
        # ( Its frame. )
        for t0, t1, v0, v1 in ((-4.4, 4.4, LOW, LOW + 0.2), (-4.4, 4.4, TOP - 0.2, TOP), (-4.4, -4.2, LOW, TOP), (4.2, 4.4, LOW, TOP)):
            k.grid(black, [[q(t0, v0), q(t1, v0)], [q(t0, v0, 0.14), q(t1, v0, 0.14)], [q(t0, v1, 0.14), q(t1, v1, 0.14)], [q(t0, v1), q(t1, v1)]], angle=20)
        # The narrow one on the corner to its right.
        e = ((0, 1), (-1, 0), (0, -1), (1, 0))[a]
        n = lambda t, v, c=c, s=s, e=e: tuple(mix(p, r, t) for p, r in zip(q(4.4, v), (e[0] * (OUTS + lean(v)) + c * 4.4, y(v), e[1] * (OUTS + lean(v)) + s * 4.4)))  # noqa: E731
        k.poly(ribbon, n(0.06, LOW + 0.1), n(0.94, LOW + 0.1), n(0.94, TOP - 0.1), n(0.06, TOP - 0.1))
    for r, v0, v1 in ((5.5, TOP + 0.15, TOP + 1.25), (4.9, LOW - 1.05, LOW - 0.2)):
        k.turned(ribbon, [(r, y(v0)), (r, y(v1))], 28)
        k.turned(black, [(r - 0.6, y(v0) - 0.05), (r + 0.05, y(v0) - 0.05), (r + 0.05, y(v0))], 28)
        k.turned(black, [(r + 0.05, y(v1)), (r + 0.05, y(v1) + 0.05), (r - 0.6, y(v1) + 0.05)], 28)
    k.turned(black, [(5.4, y(TOP) + 1.3), (0.01, y(TOP) + 1.3)], 28)
    # ( And one looking straight down at the court. )
    k.poly(screen, *[(math.cos(TAU * i / 28) * 4.45, y(LOW) - 1.06, math.sin(TAU * i / 28) * 4.45) for i in range(28)])
    k.turned(black, [(4.2, y(LOW) - 1.0), (4.6, y(LOW) - 1.0)], 28)
    for a in range(8):
        c, s = math.cos(TAU * (a + 0.5) / 8), math.sin(TAU * (a + 0.5) / 8)
        k.pipe(steel, [(c * 4.6, y(TOP) + 1.3, s * 4.6), (c * 5.6, middle - 1.2, s * 5.6)], 0.05, 4, caps=False)
