"""Inside Grand Central Terminal, for City Drive to drive through: the way in under the viaduct on 42nd Street, the old waiting room, the Main
Concourse under its ceiling of stars, and the way out to Vanderbilt Avenue. new-york.py makes it; new_york_midtown.py's grand_central is the outside.
Metres, y up, +x north along Park Avenue, +z east, from the terminal's middle. Drawn from photos anyone may look at, at its true size (the concourse
is 84 by 37 m). Everything named "_indoor" is lit by its own lamps and windows (src/drive-app/city/halls.js), not by the city's sky.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_midtown import aside, entablature as laid_on, y as street  # noqa: E402
from new_york_round import heads, pierce  # noqa: E402
from new_york_zodiac import figures, sky  # noqa: E402
from paris import facing  # noqa: E402
from rome import letters  # noqa: E402

# Its floor lies level with the pavements outside its doors, this much over the ground it stands on.
LIFT, FLOOR = 0.36, 0.06
# The concourse: its walls ( x, z ), its middle, where its vault springs from, and that's half width and rise.
X0, X1, Z, CX, SPRING, WIDE, RISE = -5.0, 32.0, 42.0, 13.5, 23.0, 18.5, 10.5
STEP = 14.4                      # (From the middle of one bay, and the window over it, to the next.)
RIB = 37.8                       # (Where the vault stops at the arch round each end.)
HEAD = 5.3                       # (How high the ways through are.)


def y(v):
    return street(v) + LIFT


def entablature(k, m, F, s0, s1, v0, v1, *more):
    laid_on(k, m, F, s0, s1, v0 + LIFT, v1 + LIFT, *more)


def vault(a, less=0.0):
    """The ceiling at an angle: 0 its south springing, half a turn its north one."""
    return CX - (WIDE - less) * math.cos(a), SPRING + (RISE - less) * math.sin(a)


def laid():
    """Metres along the ceiling from its crown, + to the north, to its angle."""
    table, along, last = [], 0.0, vault(math.pi / 2)
    for i in range(1, 401):
        a = math.pi / 2 * (1 + i / 400)
        at = vault(a)
        along += math.dist(at, last)
        last = at
        table.append((along, a))

    def angle(m):
        want = abs(m)
        for i, (d, a) in enumerate(table):
            if d >= want:
                d0, a0 = table[i - 1] if i else (0.0, math.pi / 2)
                a = a0 + (a - a0) * (want - d0) / (d - d0)
                return a if m > 0 else math.pi - a
        return table[-1][1]
    return angle


def grand_central_hall():
    k = Kit()
    stone, trim, carved = mat("gh_stone_indoor", 0xD3B78B, 0.85), mat("gh_trim_indoor", 0xDCC49B, 0.8), mat("gh_carved_indoor", 0xE2D2B2, 0.85)
    marble, floor, band = mat("gh_marble_indoor", 0xD8C3A0, 0.35), mat("gh_floor_indoor", 0xC3AA92, 0.2), mat("gh_cream_indoor", 0xE6D9BF, 0.85)
    teal, gold, star = mat("gh_sky_indoor", 0x2F837F, 0.9), mat("gh_gold_indoor", 0xE6BC5E, 0.5), mat("gh_star_lamp_indoor", 0xFFF1CC, 0.5)
    bulb, globe, face = mat("gh_bulb_lamp_indoor", 0xFFD9A0, 0.4), mat("gh_globe_lamp_indoor", 0xFFE9C8, 0.4), mat("gh_face_lamp_indoor", 0xFFE7B4, 0.4)
    bronze, brass, ink = mat("gh_bronze_indoor", 0x4B3C28, 0.45, 0.6), mat("gh_brass_indoor", 0xC39445, 0.25, 0.8), mat("gh_ink_indoor", 0x2A211A, 0.8)
    pane, room, board, text = mat("gh_pane_indoor", 0xC9DCE6, 0.3), mat("gh_room_indoor", 0xF2C98C, 0.8), mat("gh_board_indoor", 0x14181C, 0.5), mat("gh_text_lamp_indoor", 0xBFE4C4, 0.5)
    dark, red, white, blue = mat("gh_dark_indoor", 0x1C1A1A, 0.9), mat("gh_red_indoor", 0xA5262B, 0.8), mat("gh_white_indoor", 0xF1EDE4, 0.8), mat("gh_blue_indoor", 0x27315E, 0.8)
    out, out2, bar, roof = mat("gh_stone", 0xB8AD98, 0.9), mat("gh_trim", 0xC4BAA6, 0.88), mat("gh_metal", 0x4A3B26, 0.4, 0.6), mat("gh_roof", 0x8C8579, 0.95)
    sign = mat("gh_sign_beam_w", 0xE8C27A, 0.4)
    rnd = random.Random(1913)

    def sheet(m, F, s0, s1, v0, v1, d=0.0, step=3.2):
        """A plain stretch of wall, in pieces small enough to take the light."""
        n, h = max(1, round((s1 - s0) / step)), max(1, round((v1 - v0) / step))
        k.grid(m, [[F(mix(s0, s1, i / n), y(mix(v0, v1, j / h)), d) for i in range(n + 1)] for j in range(h + 1)], angle=20)

    def ground(m, x0, z0, x1, z1, v=FLOOR, step=3.0):
        n, h = max(1, round((x1 - x0) / step)), max(1, round((z1 - z0) / step))
        k.grid(m, [[(mix(x0, x1, i / n), y(v), mix(z0, z1, j / h)) for i in range(n + 1)] for j in range(h + 1)], angle=20)

    def lamp(at, r=0.13, m=bulb):
        k.ball(m, r, at, (1, 1, 1), 4, 2, 180)

    def rod(m, size, at, F):
        """A bar on a wall: its front and its two long sides, which are all that's ever seen of it."""
        (w, h, d), (s, v, e) = size, at
        if h >= w:
            k.grid(m, [[F(s + a * w / 2, q, e + b * d / 2) for q in (v, v + h)] for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1))], angle=20)
        else:
            k.grid(m, [[F(s + q * w / 2, v + a, e + b * d / 2) for q in (-1, 1)] for a, b in ((0, -1), (0, 1), (h, 1), (h, -1))], angle=20)

    def opening(m, F, s0, s1, v0, v1, mid, half, spring, thick, d=0.0, kind="low", hood=True, n=10):
        """A way through a wall, its head a flat curve."""
        pierce(k, m, F, s0, s1, y(v0), y(v1), mid, half, y(v0), y(spring), kind, thick, None, n, (trim, 0.42, 0.14) if hood else None, d)

    def panel_ceiling(m, x0, z0, x1, z1, v, nx, nz, deep=0.3):
        k.panels(m, lambda a, b, d: (mix(x0, x1, a), y(v) - d, mix(z0, z1, b)), nx, nz, 0.14, deep)

    def shop(F, s, wide, v0, v1, d, name=None):
        """A lit window in a passage's wall: its bronze frame, what's in it a glow and some shapes."""
        k.poly(room, *[F(s + a * wide / 2, y(v), d + 0.02) for a, v in ((-1, v0), (1, v0), (1, v1), (-1, v1))])
        k.grid(bronze, [[F(s + a * (wide / 2 + q), y((v0 if b < 0 else v1) + b * q), d + e) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, e in ((0, 0.02), (0, 0.16), (0.16, 0.16), (0.16, 0.0))], True, 20)
        n = max(2, round(wide / 0.6))
        for i in range(n):
            t, h = (i + 0.5) / n, rnd.uniform(0.3, 0.8) * (v1 - v0) * 0.62
            w = rnd.uniform(0.12, 0.24)
            top = rnd.choice((0.3, 0.6, 1.0))
            k.poly(rnd.choice((red, blue, white, brass, dark, marble)), *[F(s - wide / 2 + wide * t + a * w * q, y(v0 + h * v), d + 0.05) for a, v, q in ((-1, 0, 1), (1, 0, 1), (1, 0.7, 1), (1, 1, top), (-1, 1, top), (-1, 0.7, 1))])
        rod(bronze, (0.07, v1 - v0, 0.12), (s, y(v0), d + 0.08), F)

    # ---------------------------------------------------------------- The floors, all one level.
    ground(floor, X0 - 1.7, -Z, X1 + 1.7, Z)
    ground(floor, -33.1, -30.1, -12.9, 30.1)
    ground(floor, -51.9, -5, -33, 5)
    ground(floor, -12.9, -5, X0 - 1.7, 5)
    ground(floor, 9, -60.6, 18, -Z)

    # ---------------------------------------------------------------- The ways through: from 42nd Street, on to the concourse, and out to Vanderbilt Avenue.
    def way(F, long, lamps, shops):
        """One side and half the roof of a passage: F its wall ( s along it from its middle )."""
        sheet(marble, F, -long / 2, long / 2, 0, 1.3, 0, 2.5)
        k.cornice(trim, F, -long / 2, long / 2, [(0, y(1.3)), (0.09, y(1.32)), (0.09, y(1.46)), (0, y(1.5))], False)
        sheet(stone, F, -long / 2, long / 2, 1.5, HEAD - 0.5, 0, 2.5)
        k.cornice(trim, F, -long / 2, long / 2, [(0, y(HEAD - 0.55)), (0.12, y(HEAD - 0.5)), (0.3, y(HEAD - 0.2)), (0.3, y(HEAD))], False)
        for s in shops:
            shop(aside(F, 0, 0.02), s, 3.0, 1.7, 4.2, 0.0)

    for e in (-1, 1):
        F = facing(-42.3, e * 5, 0, -e)
        way(F, 18.2, 3, (-4.6, 0.4, 5.0))
        way(facing(-9, e * 5, 0, -e), 8, 1, (0.0,))
        way(facing(13.5 + e * 4.5, -51.4, -e, 0), 18.2, 3, (-4.6, 0.4, 5.0))
    panel_ceiling(band, -52.0, -5, -33, 5, HEAD, 6, 3)
    panel_ceiling(band, -13, -5, X0 - 1.6, 5, HEAD, 3, 3)
    panel_ceiling(band, 9, -61.0, 18, -Z - 0.9, HEAD, 3, 6)
    spots = [(-48.3 + i * 6.13, 0.0) for i in range(3)] + [(-9.0, 0.0)] + [(13.5, -57.4 + i * 6.05) for i in range(3)]
    for x, z in spots:                                   # (Their lights: a ring of bare bulbs under a gilt boss.)
        k.turned(brass, [(0.05, HEAD + 0.25), (0.34, HEAD + 0.16), (0.28, HEAD - 0.02), (0.06, HEAD - 0.14)], 8, (x, y(0), z))
        for i in range(6):
            lamp((x + 0.42 * math.cos(TAU * i / 6), y(HEAD + 0.02), z + 0.42 * math.sin(TAU * i / 6)), 0.11)

    # Their fronts on the streets: stone round the opening, bronze over it, the name in lit letters under a canopy.
    for F, name, high in ((facing(-51.55, 0, -1, 0), "GRAND CENTRAL TERMINAL", 0.56), (facing(13.5, -60.55, 0, -1), "GRAND CENTRAL", 0.56)):
        half = 5.0 if name.endswith("L TERMINAL") else 4.5
        for e in (-1, 1):
            k.box(out2, (0.9, 7.8, 1.0), (e * (half + 0.4), street(-0.5), -0.35), F)
            k.box(out, (0.62, 0.9, 1.2), (e * (half + 0.4), y(0), -0.3), F, 0.92)
        k.box(out, (2 * half + 1.7, 7.32 - HEAD - LIFT, 1.0), (0, y(HEAD), -0.35), F)
        k.cornice(out2, F, -half - 0.95, half + 0.95, [(0.1, street(6.72)), (0.3, street(6.82)), (0.55, street(7.05)), (0.55, street(7.3)), (-0.6, street(7.35))])
        k.box(bar, (2 * half, 0.34, 1.9), (0, y(HEAD - 0.12), 0.75), F)
        k.box(bar, (2 * half + 0.1, 0.12, 2.0), (0, y(HEAD + 0.22), 0.75), F)
        letters(k, sign, aside(F, 0, 0.2), name, 0, y(5.66), high, 0.05, 2 * half - 0.6, 1)
        for i in range(17):
            k.ball(sign, 0.07, F(-half + 0.3 + (2 * half - 0.6) * i / 16, y(HEAD - 0.17), 1.6), (1, 1, 1), 5, 3)
        for e in (-1, 1):                                # (The doors, folded back against the sides.)
            for j in range(2):
                D = aside(F, e * (half - 0.05), -0.9 - j * 1.35)
                k.box(bar, (0.09, 3.5, 1.25), (0, y(0.05), 0), D)
                k.box(brass, (0.13, 0.1, 1.0), (0, y(1.1), 0), D)
    k.poly(roof, (-51.6, street(7.36), -6), (-34, street(7.36), -6), (-34, street(7.36), 6), (-51.6, street(7.36), 6))
    k.poly(roof, (8.0, street(7.36), -60.6), (19.0, street(7.36), -60.6), (19.0, street(7.36), -43), (8.0, street(7.36), -43))

    # And the pavement before each, up to where the city's own begins.
    pave = mat("gh_paving", 0xA29C92, 0.9)
    k.grid(pave, [[(x, y(v), z) for z in (-27, -18, -9, 0, 9, 18, 27)] for x, v in ((-51.5, FLOOR), (-56, FLOOR), (-60.4, FLOOR - 0.01), (-60.7, FLOOR - 0.4))], angle=20)
    k.grid(pave, [[(x, y(v if x < 20.5 else FLOOR - 0.4), z) for x in (8.2, 11, 14, 17, 20.4, 20.7)] for z, v in ((-60.2, FLOOR), (-63.4, FLOOR + 0.1), (-66.6, FLOOR + 0.21), (-66.9, FLOOR - 0.3))], angle=20)

    # ---------------------------------------------------------------- The waiting room (Vanderbilt Hall): five great chandeliers down it.
    H = 14.4
    N, S = facing(-13, 0, -1, 0), facing(-33, 0, 1, 0)
    for F, glass in ((N, None), (S, pane)):
        for i in range(-2, 3):
            c = i * 12.0
            if i == 0:
                opening(stone, F, -6, 6, 0, 6.6, 0, 4.6, 3.95, 0.02, hood=True)
                for e in (-1, 1):
                    sheet(marble, F, *sorted((e * 4.6, e * 5.0)), 0, 3.9, -0.02)
                pierce(k, stone, F, -6, 6, y(6.6), y(12.4), 0, 3.6, y(7.2), y(8.0), "round", 0.6, glass or band, 14, (trim, 0.4, 0.16))
            else:
                sheet(marble, F, c - 6, c + 6, 0, 1.3, 0.06)
                k.cornice(trim, F, c - 6, c + 6, [(0.06, y(1.3)), (0.14, y(1.34)), (0.14, y(1.5)), (0, y(1.56))], False)
                pierce(k, stone, F, c - 6, c + 6, y(1.5), y(12.4), c, 3.6, y(2.4), y(8.0), "round", 0.6, glass or band, 14, (trim, 0.4, 0.16))
            for s in (-2.4, -1.2, 0, 1.2, 2.4) if glass else ():
                foot = 7.2 if i == 0 else 2.4
                rod(bronze, (0.1, 8.0 - foot + math.sqrt(3.6 ** 2 - s * s), 0.12), (c + s, y(foot), -0.5), F)
            for v in (3.8, 5.2, 6.6, 8.0, 9.4, 10.6) if glass else ():
                if i or v > 7.2:
                    w = 3.6 if v <= 8 else math.sqrt(3.6 ** 2 - (v - 8.0) ** 2)
                    rod(bronze, (2 * w, 0.12, 0.14), (c, y(v), -0.48), F)
            if i < 2:
                for v0, v1, w, p in ((0, 1.7, 1.7, 0.42), (1.7, 11.5, 1.35, 0.3), (11.5, 12.4, 1.75, 0.45)):
                    k.box(marble if v0 == 0 else trim, (w, v1 - v0, p), (c + 6, y(v0), p / 2), F)
        entablature(k, trim, F, -30, 30, 12.4, 13.9, 0.05, 0.7, 1.3, False)
        letters(k, ink, F, "MAIN CONCOURSE" if F is N else "42ND STREET", 0, y(5.72), 0.62, 0.03, 9, 1)
    for e in (-1, 1):
        F = facing(-23, e * 30, 0, -e)
        sheet(marble, F, -10, 10, 0, 1.3, 0.06)
        k.cornice(trim, F, -10, 10, [(0.06, y(1.3)), (0.14, y(1.34)), (0.14, y(1.5)), (0, y(1.56))], False)
        for c in (-5, 5):
            pierce(k, stone, F, c - 5, c + 5, y(1.5), y(12.4), c, 3.2, y(2.4), y(8.0), "round", 0.6, band, 14, (trim, 0.4, 0.16))
        entablature(k, trim, F, -10, 10, 12.4, 13.9, 0.05, 0.7, 1.3, False)
    for F, half in ((N, 30), (S, 30), (facing(-23, 30, 0, -1), 10), (facing(-23, -30, 0, 1), 10)):
        k.poly(band, F(-half, y(13.7), 0), F(half, y(13.7), 0), F(half, y(H + 0.7), 0), F(-half, y(H + 0.7), 0))
    panel_ceiling(band, -33, -30, -13, 30, H, 4, 10, 0.55)
    for i in range(-2, 3):
        c = (-23.0, i * 12.0)
        k.pipe(brass, [(c[0], y(H + 0.4), c[1]), (c[0], y(10.9), c[1])], 0.07, 5)
        k.turned(brass, [(0.1, 10.95), (0.42, 10.7), (0.5, 10.35), (1.02, 9.95), (1.12, 9.7), (0.98, 9.45), (0.85, 9.1), (0.62, 8.7), (0.3, 8.45), (0.05, 8.2)], 12, (c[0], y(0), c[1]))
        for r, v, n in ((0.62, 10.45, 9), (1.25, 9.72, 18), (1.06, 9.2, 15), (0.76, 8.72, 10), (0.3, 8.3, 5)):
            for j in range(n):
                lamp((c[0] + r * math.cos(TAU * (j + 0.3 * n) / n), y(v), c[1] + r * math.sin(TAU * (j + 0.3 * n) / n)), 0.115)

    # ---------------------------------------------------------------- The concourse's two long walls: square piers, a tall window of offices in each bay.
    top, deep = 20.3, 1.6
    for south in (True, False):
        F = facing(X0, 0, 1, 0) if south else facing(X1, 0, -1, 0)
        G = aside(F, 0, -deep)
        for e in (-1, 1):
            for a, b in ((e * 5.2, e * 9.2), (e * 19.6, e * 23.6), (e * 34.0, e * Z)):
                a, b = min(a, b), max(a, b)
                sheet(stone, F, a, b, 1.35, 19.0)
                sheet(marble, F, a - 0.12, b + 0.12, 0, 1.25, 0.12)
                k.cornice(trim, F, a - 0.12, b + 0.12, [(0.12, y(1.25)), (0.2, y(1.28)), (0.2, y(1.42)), (0, y(1.5))])
                k.cornice(trim, F, a, b, [(0, y(18.6)), (0.1, y(18.62)), (0.1, y(18.85)), (0.02, y(18.9)), (0.02, y(19.5)), (0.22, y(19.75)), (0.34, y(20.0)), (0.34, y(top))])
                for s, w in ((a, -1), (b, 1)):
                    if abs(s) < Z - 0.1:
                        R = Frame(tuple(F(s, 0, -deep / 2)), (F.n[0], F.n[1]), (F.t[0] * w, F.t[1] * w))
                        sheet(stone, R, -deep / 2, deep / 2, 0, top)
        for i in range(-2, 3):
            c = i * STEP
            # The offices' window: three tall lights of bronze lattice, a room lit behind, a chandelier of bulbs hung before it.
            sheet(stone, G, c - 5.2, c + 5.2, 5.4, 7.9)
            k.box(trim, (10.4, 0.45, 0.5), (c, y(7.7), 0.15), G)
            k.poly(room, *[G(c + a * 5.2, y(v), -0.35) for a, v in ((-1, 7.9), (1, 7.9), (1, 19.6), (-1, 19.6))])
            for e in (-1, 1):
                sheet(trim, G, *sorted((c + e * 4.7, c + e * 5.2)), 7.9, top)
                k.box(trim, (0.55, 11.2, 0.5), (c + e * 1.75, y(8.1), -0.1), G)
                k.poly(trim, *[G(c + e * 4.7, y(v), d) for v, d in ((7.9, 0.01), (19.4, 0.01), (19.4, -0.37), (7.9, -0.37))])
            sheet(trim, G, c - 5.2, c + 5.2, 19.2, top)
            for a, b in ((-4.7, -2.02), (-1.47, 1.47), (2.02, 4.7)):
                n = 4
                for j in range(1, n):
                    rod(bronze, (0.08, 11.1, 0.1), (c + mix(a, b, j / n), y(8.1), -0.2), G)
                for v in (8.15, 9.5, 10.85, 12.2, 13.2, 14.2, 15.5, 16.85, 18.2, 19.05):
                    rod(bronze, (b - a, 0.3 if v in (13.2, 14.2) else 0.1, 0.12), (c + (a + b) / 2, y(v), -0.19), G)
            if i:
                k.pipe(brass, [G(c, y(top), 0.75), G(c, y(12.0), 0.75)], 0.04, 4)
                q = G(c, 0, 0.75)
                k.turned(brass, [(0.05, 12.1), (0.55, 11.75), (0.72, 11.2), (0.55, 10.55), (0.2, 10.15)], 10, (q[0], y(0), q[2]))
                for r, v, n in ((0.45, 11.95, 7), (0.8, 11.5, 12), (0.86, 11.05, 13), (0.66, 10.6, 10), (0.3, 10.2, 5)):
                    for j in range(n):
                        lamp((q[0] + r * math.cos(TAU * (j + 0.5 * (n % 2)) / n), y(v), q[2] + r * math.sin(TAU * (j + 0.5 * (n % 2)) / n)), 0.1)
            # What's at the floor: the way in and ticket windows on the south side, the gates to the tracks on the north.
            if south and i == 0:
                opening(stone, G, -5.2, 5.2, 0, 5.4, 0, 4.6, 3.95, 0.02)
                letters(k, ink, aside(G, 0, 0.02), "42ND STREET", 0, y(5.75), 0.6, 0.03, 9, 1)
            elif south:
                sheet(marble, G, c - 5.2, c + 5.2, 0, 1.05, 0.5)
                k.box(marble, (10.4, 0.14, 0.75), (c, y(1.05), 0.2), G)
                k.poly(room, *[G(c + a * 5.2, y(v), -0.25) for a, v in ((-1, 1.05), (1, 1.05), (1, 3.3), (-1, 3.3))])
                for j in range(6):
                    s = c - 5.0 + 2.0 * j
                    k.box(marble, (0.42, 2.3, 0.6), (s, y(1.1), 0.1), G)
                    if j < 5:
                        rod(brass, (1.55, 0.09, 0.08), (s + 1.0, y(2.55), 0.1), G)
                        for q in range(6):
                            rod(brass, (0.035, 1.35, 0.035), (s + 0.4 + q * 0.24, y(1.2), 0.1), G)
                sheet(trim, G, c - 5.2, c + 5.2, 3.3, 5.4, 0.42)
                k.poly(trim, *[G(c + a * 5.2, y(3.3), d) for a, d in ((-1, -0.25), (1, -0.25), (1, 0.42), (-1, 0.42))])
                k.poly(trim, *[G(c + a * 5.2, y(5.4), d) for a, d in ((-1, 0.0), (1, 0.0), (1, 0.42), (-1, 0.42))])
                letters(k, ink, G, "TICKETS", c, y(3.5), 0.42, 0.45, 5, 1)
                # The departures: a long dark board, its lines of light.
                k.box(board, (10.2, 2.3, 0.4), (c, y(4.6), 0.95), G)
                k.box(bronze, (10.5, 0.14, 0.55), (c, y(6.9), 0.95), G)
                k.box(bronze, (10.5, 0.14, 0.55), (c, y(4.5), 0.95), G)
                for col in range(4):
                    s = c + 4.75 - col * 2.5
                    k.box(text, (2.1, 0.1, 0.02), (s - 0.95, y(6.62), 1.17), G)
                    for row in range(9):
                        v = 6.35 - row * 0.19
                        for a, w in ((0.0, 0.3), (0.42, rnd.uniform(0.5, 0.95)), (1.55, 0.14), (1.85, rnd.choice((0.0, 0.22, 0.22)))):
                            if w:
                                k.poly(text, *[G(s - a - q * w, y(v + h), 1.16) for q, h in ((0, 0), (1, 0), (1, 0.1), (0, 0.1))])
            else:
                for e in (-1, 1):
                    s = c + e * 2.6
                    a, b = sorted((c, c + e * 5.2))
                    pierce(k, marble, G, a, b, y(0), y(5.4), s, 1.45, y(0), y(3.5), "square", 1.0, dark, 2, (trim, 0.34, 0.16))
                    k.box(trim, (3.6, 0.85, 0.3), (s, y(4.0), 0.1), G)
                    number = 11 + (i + 2) * 2 + (0 if e > 0 else 1) + 12
                    letters(k, ink, G, f"TRACK {number}", s, y(4.2), 0.42, 0.27, 3.0, 1)
                    # (Bronze gates slid half back; down there, a platform's lights and a train standing at it.)
                    for j in range(6):
                        rod(bronze, (0.05, 2.6, 0.05), (s + 1.35 - j * 0.16, y(0.05), -0.35), G)
                    for v in (0.4, 1.4, 2.5):
                        rod(bronze, (0.95, 0.07, 0.07), (s + 0.95, y(v), -0.35), G)
                    rod(bronze, (2.9, 0.6, 0.06), (s, y(2.9), -0.3), G)
                    for j in range(3):
                        k.poly(room, *[G(s - 1.3 + j * 0.85 + q * 0.6, y(v), -0.96) for q, v in ((0, 1.35), (1, 1.35), (1, 2.05), (0, 2.05))])
                    k.poly(globe, *[G(s - 0.9 + q * 1.8, y(v), -0.95) for q, v in ((0, 2.68), (1, 2.68), (1, 2.76), (0, 2.76))])
        # What it all carries, a bare bulb every metre along its edge.
        k.poly(trim, F(-Z, y(top), 0), F(Z, y(top), 0), F(Z, y(top), -deep), F(-Z, y(top), -deep))
        entablature(k, trim, F, -Z, Z, top, SPRING, 0.12, 1.0, 1.7, False)
        for j in range(85):
            lamp(F(-Z + 0.42 + j * 0.98, y(SPRING + 0.1), 1.05), 0.115)

    # ---------------------------------------------------------------- The ceiling: a barrel, cut into by five windows a side.
    HALF, UP, WIN, FOOT = 5.4, 7.2, 4.0, 23.35

    def start(z):
        """The angle the ceiling starts at, over the windows' hoods."""
        off = abs(z - STEP * max(-2, min(2, round(z / STEP))))
        high = 0.0 if off >= HALF else 0.2 + UP * math.sqrt(1 - (off / HALF) ** 2)
        return math.asin(min(0.95, high / RISE))
    zs = sorted({round(i * STEP + HALF * math.sin(math.pi / 2 * j / 8), 3) for i in range(-2, 3) for j in range(-8, 9)} | {-RIB, RIB, -36.0, 36.0} | {round(e * (STEP * i + STEP / 2), 3) for e in (-1, 1) for i in (0, 1)})
    rows = []
    for z in zs:
        a = start(z)
        rows.append([(vault(mix(a, math.pi - a, j / 26))[0], y(vault(mix(a, math.pi - a, j / 26))[1]), z) for j in range(27)])
    k.grid(teal, rows, angle=70)
    for south in (True, False):
        F = facing(X0, 0, 1, 0) if south else facing(X1, 0, -1, 0)
        for i in range(-2, 3):
            c, n = i * STEP, 20
            arch = [(c + WIN * math.cos(math.pi * j / n), FOOT + WIN * 1.05 * math.sin(math.pi * j / n)) for j in range(n + 1)]
            lips = [(c + HALF * math.cos(math.pi * j / n), SPRING + 0.2 + UP * math.sin(math.pi * j / n)) for j in range(n + 1)]
            reach = [WIDE * (1 - math.sqrt(max(0, 1 - min(0.999, (v - SPRING) / RISE) ** 2))) for _, v in lips]
            wall = [(c + (HALF + 0.05) * math.cos(math.pi * j / n), SPRING + 0.02 + (WIN * 1.05 + 1.5) * math.sin(math.pi * j / n)) for j in range(n + 1)]
            # The wall the window's in; the carved hood from the window out to the ceiling, ribbed like a shell; a moulding round its edge.
            k.grid(carved, [[F(s, y(v), 0.0) for s, v in arch], [F(s, y(v), 0.0) for s, v in wall]], angle=40)
            hood = []
            for q in range(5):
                t = q / 4
                hood.append([F(mix(wall[j][0], lips[j][0], t), y(mix(wall[j][1], lips[j][1], t ** 0.85)), reach[j] * t + 0.0 + 0.18 * math.sin(math.pi * t) * (j % 2)) for j in range(n + 1)])
            k.grid(carved, hood, angle=25)
            k.pipe(carved, [F(s, y(v) - 0.05, r + 0.1) for (s, v), r in zip(lips, reach)], 0.2, 5, caps=False)
            k.grid(trim, [[F(c + WIN * q * math.cos(math.pi * j / n), y(FOOT + WIN * 1.05 * q * math.sin(math.pi * j / n)), d) for j in range(n + 1)] for q, d in ((1.0, -0.4), (1.0, 0.14), (1.09, 0.2), (1.14, 0.0))], angle=30)
            k.poly(pane, *[F(s, y(v), -0.38) for s, v in arch])
            for j in range(1, 8):
                s = -WIN + 2 * WIN * j / 8
                rod(bronze, (0.09, WIN * 1.05 * math.sqrt(1 - (s / WIN) ** 2), 0.1), (c + s, y(FOOT), -0.3), F)
            for q in (0.36, 0.7):
                k.grid(bronze, [[F(c + WIN * (q + w) * math.cos(math.pi * j / 14), y(FOOT + WIN * 1.05 * (q + w) * math.sin(math.pi * j / 14)), -0.24) for j in range(15)] for w in (-0.013, 0.013)])
            # (On its brow, a winged wheel between branches.)
            for e in (-1, 1):
                for j in range(5):
                    a = math.pi / 2 + e * (0.16 + 0.13 * j)
                    p, r = (c + 4.75 * math.cos(a), SPRING + 0.3 + 6.0 * math.sin(a)), 0.55
                    k.pipe(carved, [F(p[0], y(p[1]), r + 0.75 * math.sin(a) ** 6 + 0.1), F(p[0] + e * -0.75, y(p[1] - 0.45), r + 0.75 * math.sin(a) ** 6 + 0.42)], [0.2, 0.05], 5)
            k.ball(carved, 0.55, F(c, y(SPRING + 6.05), 1.95), (1, 1, 0.5), 9, 6)

    # Gold on it: the figures, the sun's road across them, the stars.
    angle = laid()

    def up(along, across, off=0.07):
        a = angle(max(-20.0, min(20.0, across)))
        x, v = vault(a, off)
        return x, y(v), along

    def line(pts, wide=0.1, off=0.07, m=gold):
        pts = [p for i, p in enumerate(pts) if abs(p[0]) < RIB - 0.1 and (not i or math.dist(p, pts[i - 1]) > 1e-3)]
        if len(pts) < 2:
            return
        rows, shut, n = [], len(pts) > 3 and math.dist(pts[0], pts[-1]) < 0.02, len(pts)
        for i, (a, b) in enumerate(pts):
            p, q = pts[(i - 1) % (n - 1) if shut else max(0, i - 1)], pts[(i + 1) % (n - 1) if shut and i == n - 1 else min(n - 1, i + 1)]
            u = (q[0] - p[0], q[1] - p[1])
            long = math.hypot(*u) or 1.0
            u = (u[0] / long * wide / 2, u[1] / long * wide / 2)
            rows.append([up(a - u[1], b + u[0], off), up(a + u[1], b - u[0], off)])
        k.grid(m, rows, angle=80)

    def spark(along, across, r, m=gold, off=0.09, n=4):
        if abs(along) < RIB - 0.3:
            k.poly(m, *[up(along + math.cos(TAU * i / n) * r, across + math.sin(TAU * i / n) * r, off) for i in range(n)])
    for name, lines, stars in figures():
        for pts in lines:
            line(pts)
        for a, b in stars:
            spark(a, b, 0.17, star, 0.12, 6)
            for t in (0.4, 1.97):                        # (A cross of light on each.)
                line([(a - 0.42 * math.cos(t), b - 0.42 * math.sin(t)), (a + 0.42 * math.cos(t), b + 0.42 * math.sin(t))], 0.05)
    road = lambda a: 1.8 - 5.6 * math.cos((a + 12) / 74 * math.pi * 1.35)  # noqa: E731
    for e in (-0.28, 0.28):
        line([(a, road(a) + e) for a in [-37.6 + i * 1.88 for i in range(41)]], 0.07)
    for i in range(94):
        if i % 2:
            a = -37.4 + i * 0.8
            line([(a, road(a)), (a + 0.8, road(a + 0.8))], 0.34)
    line([(a, -1.6 + 0.0042 * (a - 6) ** 2) for a in [-37.6 + i * 2.5 for i in range(31)]], 0.05)
    for a, b, r in sky(36.8, 13.2, 380):
        room_left = angle(b)
        if start(a) + 0.03 < min(room_left, math.pi - room_left):
            spark(a, b, r)

    # ---------------------------------------------------------------- Its ends: a great arch, coffered inside, round three tall windows; a balcony, and the stairs up to it.
    for e in (-1, 1):
        n = 28
        at = lambda a, less: vault(math.pi * a, less)  # noqa: E731
        k.panels(trim, lambda u, v, d: (at(u, 0.9 - d)[0], y(at(u, 0.9 - d)[1]), e * mix(RIB, Z, v)), 22, 2, 0.16, 0.24, carved)  # noqa: B023
        for (l0, z0), (l1, z1) in zip(((0.0, RIB), (0.25, RIB - 0.25), (0.75, RIB - 0.25)), ((0.25, RIB - 0.25), (0.75, RIB - 0.25), (0.9, RIB))):
            k.grid(trim, [[(at(j / n, less)[0], y(at(j / n, less)[1]), e * z) for j in range(n + 1)] for less, z in ((l0, z0), (l1, z1))], angle=30)
        for j in range(1, 48):                           # (Bulbs all round it.)
            x, v = at(j / 48, 0.8)
            lamp((x, y(v), e * (RIB - 0.35)), 0.1)
        E = facing(CX, e * Z, 0, -e)
        for c in (-9.6, 0.0, 9.6):
            pierce(k, stone, E, c - 4.8, c + 4.8, y(6.2), y(25.0), c, 3.6, y(8.6), y(20.2), "round", 0.9, pane, 18, (trim, 0.55, 0.24))
            for j in range(1, 8):
                s = -3.6 + 7.2 * j / 8
                rod(bronze, (0.22 if j % 4 == 0 else 0.11, 11.6 + math.sqrt(3.6 ** 2 - s * s), 0.14), (c + s, y(8.6), -0.8), E)
            for j in range(11):
                v = 8.7 + j * 1.36
                w = 3.6 if v < 20.2 else math.sqrt(max(0.0, 3.6 ** 2 - (v - 20.2) ** 2))
                rod(bronze, (2 * w, 0.42 if j % 3 == 0 else 0.12, 0.16), (c, y(v), -0.78), E)
        for q in (-1, 1):
            sheet(stone, E, *sorted((q * 14.4, q * WIDE)), 6.2, 25.0)
            for c in (4.8, 14.1):                        # (The piers between, a crown of lights on each.)
                k.box(trim, (1.5, 11.4, 0.3), (q * c, y(8.0), 0.15), E)
                k.box(trim, (2.0, 0.9, 0.6), (q * c, y(19.2), 0.3), E, 1.15)
                for j in range(4):
                    lamp(E(q * c - 0.75 + 0.5 * j, y(20.25), 0.62), 0.12)
        ends = [-17.0 + 34.0 * j / 24 for j in range(25)]
        k.grid(stone, [[E(s, y(25.0), 0) for s in ends], [E(s, y(max(25.0, SPRING + (RISE - 0.85) * math.sqrt(max(0.0, 1 - (s / (WIDE - 0.85)) ** 2)))), 0) for s in ends]], angle=20)
        # The balcony, 6 m up; under it the ways on, shops either side.
        V, D = 6.2, 6.5
        B = aside(E, 0, D)
        k.poly(floor, E(-WIDE, y(V), 0), E(WIDE, y(V), 0), E(WIDE, y(V), D), E(-WIDE, y(V), D))
        k.grid(band, [[E(-WIDE + 37.0 * i / 12, y(5.35), D * j / 2) for i in range(13)] for j in range(3)], angle=20)
        opening(stone, B, -5.3, 5.3, 0, V, 0, 4.6, 3.95, 0.5)
        opening(stone, E, -7, 7, 0, V, 0, 4.5, 3.95, 0.9)
        for q in (-1, 1):
            a, b = sorted((q * 10.7, q * WIDE))
            opening(stone, B, a, b, 0, V, q * 14.6, 2.7, 3.6, 0.5)
            a, b = sorted((q * 5.3, q * 10.7))
            sheet(marble, B, a, b, 0, V, -0.5)
            a, b = sorted((q * 7, q * WIDE))
            sheet(stone, E, a, b, 0, V)
            for c in (9.6, 14.6):
                shop(E, q * c, 3.4, 0.7, 3.6, 0.05)
        letters(k, ink, B, "VANDERBILT AVENUE" if e < 0 else "LEXINGTON AVENUE", 0, y(5.45), 0.5, 0.03, 9.4, 1)
        k.cornice(trim, B, -WIDE, WIDE, [(0, y(V - 0.35)), (0.2, y(V - 0.2)), (0.28, y(V)), (-0.4, y(V))], False)
        for s in (-14.6, -7.3, 0, 7.3, 14.6):
            q = E(s, y(5.3), D / 2)
            for j in range(5):
                lamp((q[0] + 0.34 * math.cos(TAU * j / 5), q[1], q[2] + 0.34 * math.sin(TAU * j / 5)), 0.11)
        if e > 0:                                        # (East: bronze doors, shut.)
            k.poly(bronze, *[E(s, y(v), -0.85) for s, v in ((-4.5, 0), (4.5, 0), (4.5, 5.4), (-4.5, 5.4))])
            for j in range(6):
                s = -3.75 + 1.5 * j
                k.box(brass, (0.09, 4.0, 0.08), (s - 0.72, y(0), -0.8), E)
                k.poly(room, *[E(s + a * 0.52, y(v), -0.82) for a, v in ((-1, 1.0), (1, 1.0), (1, 3.1), (-1, 3.1))])

        def rail(F, a, b, posts=True):
            """A marble balustrade from a to b."""
            k.box(marble, (b - a, 0.22, 0.42), ((a + b) / 2, y(V), -0.05), F)
            k.box(marble, (b - a, 0.2, 0.46), ((a + b) / 2, y(V + 0.92), -0.05), F)
            n = round((b - a) / 0.58)
            for j in range(n):
                s = a + (b - a) * (j + 0.5) / n
                if posts and j % 9 == 4:
                    k.box(marble, (0.5, 0.75, 0.4), (s, y(V + 0.2), -0.05), F)
                else:
                    k.turned(marble, [(0.09, V + 0.2), (0.15, V + 0.42), (0.07, V + 0.72), (0.1, V + 0.94)], 5, tuple(F(s, y(0), -0.05)))
        rail(B, -5.4, 5.4)
        rail(B, -WIDE, -10.6)
        rail(B, 10.6, WIDE)
        n, run = 36, 11.0
        for q in (-1, 1):
            a, b = sorted((q * 5.4, q * 10.6))
            rows = []
            for j in range(n):
                v0, d0 = V - V * j / n, run * j / n
                rows += [[B(a, y(v0), d0), B(b, y(v0), d0)], [B(a, y(v0), d0 + run / n), B(b, y(v0), d0 + run / n)]]
            rows.append([B(a, y(FLOOR), run), B(b, y(FLOOR), run)])
            k.grid(marble, rows, angle=10)
            for s in (a, b):                             # (Its two sides, the rail on top of them.)
                w = 0.2
                side = [(-0.05, 0.0), (run + 0.5, 0.0), (run + 0.5, 1.05), (run, 1.05), (0.0, V + 1.05), (-0.05, V + 1.05)]
                k.grid(marble, [[B(s + t * w, y(v), d) for d, v in side] for t in (-1, 1)], True, 20, True)
                k.grid(trim, [[B(s + t * w * 1.5, y(v), d) for t in (-1, 1)] for d, v in ((0.0, V + 1.13), (run, 1.13), (run + 0.55, 1.13))], angle=20)
                p = B(s, y(0), run + 0.55)
                k.box(marble, (0.72, 1.35, 0.72), (p[0], y(0), p[2]))
                k.turned(brass, [(0.2, 1.35), (0.08, 1.6), (0.06, 2.3), (0.14, 2.5)], 7, (p[0], y(0), p[2]))
                k.ball(globe, 0.27, (p[0], y(2.75), p[2]), (1, 1, 1), 9, 6)

    # ---------------------------------------------------------------- In the middle: the round marble desk, its brass canopy, the clock with four faces.
    c = (CX, y(0), 0.0)
    k.turned(marble, [(3.15, 0.0), (3.15, 0.16), (3.0, 0.22), (2.95, 1.0), (3.12, 1.06), (3.12, 1.16), (2.75, 1.18)], 28, c)
    k.turned(room, [(2.62, 1.18), (2.62, 2.75)], 20, c)
    for i in range(16):
        a = TAU * i / 16
        k.box(brass, (0.1, 1.6, 0.1), (c[0] + 2.78 * math.cos(a), y(1.16), c[2] + 2.78 * math.sin(a)))
    k.turned(brass, [(2.6, 2.72), (3.0, 2.74), (3.05, 2.86)], 28, c)
    k.turned(board, [(3.05, 2.86), (3.08, 3.38)], 28, c)
    k.turned(brass, [(3.08, 3.38), (3.2, 3.42), (3.16, 3.56), (2.5, 3.66), (1.5, 3.86), (1.42, 4.05), (0.8, 4.15), (0.55, 4.3), (0.36, 4.62), (0.3, 4.72)], 28, c)
    for i in range(4):
        a = TAU * i / 4
        F = Frame((c[0] + 3.02 * math.cos(a), 0, c[2] + 3.02 * math.sin(a)), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
        for q, ch in enumerate("INFORMATION"):           # (Its word, bent round the canopy.)
            t = a + (len("INFORMATION") / 2 - q - 0.5) * 0.115
            L = Frame((c[0] + 3.09 * math.cos(t), 0, c[2] + 3.09 * math.sin(t)), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)))
            letters(k, face, L, ch, 0, y(2.98), 0.29, 0.03, None, 1)
        t = a + TAU / 8
        k.turned(brass, [(0.12, 3.7), (0.07, 3.95)], 6, (c[0] + 2.0 * math.cos(t), y(0), c[2] + 2.0 * math.sin(t)))
        k.ball(globe, 0.24, (c[0] + 2.0 * math.cos(t), y(4.15), c[2] + 2.0 * math.sin(t)), (1, 1, 1), 10, 7)
    v = 5.42
    k.turned(brass, [(0.3, 4.7), (0.42, 4.78), (0.5, 4.92), (0.72, v), (0.5, v + 0.55), (0.34, v + 0.66), (0.12, v + 0.74), (0.1, v + 0.86), (0.2, v + 0.98), (0.13, v + 1.12), (0.02, v + 1.24)], 16, c)
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        n = (math.cos(a), math.sin(a))
        F = Frame((c[0], 0, c[2]), (-n[1], n[0]), n)
        ring = lambda r, d, m=26: [F(r * math.cos(TAU * j / m), y(v) + r * math.sin(TAU * j / m), d) for j in range(m)]  # noqa: E731, B023
        k.grid(brass, [ring(0.6, 0.40), ring(0.62, 0.72), ring(0.57, 0.76), ring(0.53, 0.73)], True, 30)
        k.grid(face, [ring(0.53, 0.73), ring(0.3, 0.80), ring(0.02, 0.82)], True, 60)
        for j in range(12):
            t = TAU * j / 12
            u, w = (math.cos(t), math.sin(t)), 0.022 if j % 3 else 0.036
            k.poly(ink, *[F(u[0] * p - u[1] * q, y(v) + u[1] * p + u[0] * q, 0.785) for p, q in ((0.39, -w), (0.49, -w), (0.49, w), (0.39, w))])
        for t, long, w in ((math.radians(60), 0.40, 0.018), (math.radians(150), 0.26, 0.026)):
            u = (-math.cos(t), math.sin(t))
            k.poly(ink, *[F(u[0] * p - u[1] * q, y(v) + u[1] * p + u[0] * q, 0.835) for p, q in ((-0.08, -w), (long, -w * 0.4), (long, w * 0.4), (-0.08, w))])

    # ---------------------------------------------------------------- The flag, hung from the south side's cornice.
    F = facing(X0 + 1.5, 0, 1, 0)
    wide, high, foot = 8.6, 4.55, 13.4
    wave = lambda s, v: 0.14 * math.sin(s * 1.15 + v * 0.35) * (1 - 0.45 * (v - foot) / high)  # noqa: E731
    cloth = lambda s0, s1, v0, v1, m, d=0.0, n=16: k.grid(m, [[F(mix(s0, s1, j / n), y(v), wave(mix(s0, s1, j / n), v) + d) for j in range(n + 1)] for v in (v0, v1)], angle=60)  # noqa: E731
    for j in range(13):
        v0, v1 = foot + high * j / 13, foot + high * (j + 1) / 13
        cloth(-wide / 2, wide / 2 - (0.4 * wide if j > 5 else 0), v0, v1, red if j % 2 == 0 else white)
    cloth(wide * 0.1, wide / 2, foot + high * 6 / 13, foot + high, blue, 0.0, 7)
    for row in range(9):
        for j in range(6 if row % 2 == 0 else 5):
            s, v = wide / 2 - 0.4 * wide * (j + (0.5 if row % 2 == 0 else 1.0)) / 6, foot + high * 6 / 13 + high * 7 / 13 * (row + 0.75) / 9.5
            k.poly(white, *[F(s + 0.1 * math.cos(TAU * q / 5 + math.pi / 2) * (1 if q % 1 == 0 else 0.45), y(v) + 0.1 * math.sin(TAU * q / 5 + math.pi / 2) * (1 if q % 1 == 0 else 0.45), wave(s, v) + 0.03) for q in (0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5)])
    for e in (-1, 1):
        k.pipe(bronze, [F(e * wide / 2, y(foot + high), 0), F(e * wide / 2, y(top + 0.3), -0.8)], 0.025, 4)
    k.pipe(brass, [F(-wide / 2 - 0.2, y(foot + high + 0.05), 0), F(wide / 2 + 0.2, y(foot + high + 0.05), 0)], 0.06, 5)
    return k.node("grand-central-hall", reach=5.0, floor=0.5, rays=16, ground=False, broad=True)
