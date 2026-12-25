"""St Paul's Chapel on Broadway, the oldest church in Manhattan (1766), with its churchyard. For City Drive: new-york.py makes it.
Metres, y up, +x along the entry's heading (up Broadway), +z to the right of that, toward Broadway; from photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_cathedral import graves  # noqa: E402
from new_york_midtown import aside, flat, y  # noqa: E402
from new_york_round import pierce  # noqa: E402
from new_york_squares import clock, rails  # noqa: E402
from new_york_towns import ionic  # noqa: E402
from new_york_uptown import quoins  # noqa: E402
from paris import statue  # noqa: E402

# How high the churchyard is, m from the porch's own ground: across it ( x ) and down toward Church Street ( z ).
ACROSS, DOWN = (-27, -18, -9, 0, 9, 18, 27), (-68, -59, -50, -41, -32, -23, -14, 22)
HIGH = (
    (-1.8, -1.1, -0.7, -0.7, -0.8, -1.3, -1.8), (-1.5, -0.8, -0.4, -0.2, -0.5, -1.2, -1.6), (-1.3, -0.5, -0.1, -0.1, -0.3, -0.8, -1.4),
    (-1.4, -0.5, 0.0, 0.0, -0.1, -0.7, -1.2), (-1.1, -0.4, 0.0, 0.0, -0.1, -0.5, -1.1), (-1.1, -0.4, 0.0, 0.0, 0.0, -0.4, -0.9),
    (-0.9, -0.3, 0.0, 0.0, 0.0, -0.3, -0.8), (-0.4, -0.2, -0.1, 0.0, 0.0, -0.1, -0.3),
)


def low(x, z):
    def at(line, v):
        i = min(len(line) - 2, max(0, next((j for j, q in enumerate(line[1:]) if v <= q), len(line) - 2)))
        return i, max(0.0, min(1.0, (v - line[i]) / (line[i + 1] - line[i])))
    (i, u), (j, v) = at(ACROSS, x), at(DOWN, z)
    return mix(mix(HIGH[j][i], HIGH[j][i + 1], u), mix(HIGH[j + 1][i], HIGH[j + 1][i + 1], u), v)


def st_pauls_chapel():
    # St Paul's Chapel: grey schist in thin courses with brownstone at its corners, round its windows and between its two rows of them; on Broadway
    # a porch of four Ionic columns under a cream pediment with its saint in a niche; and over the churchyard behind, a tower of 1794:
    # stone, then brownstone with louvred arches, then wood, a clock and two eight-sided stages of columns up to a spire.
    k = Kit()
    schist, brown, trim = mat("sp_brick", 0x86847D, 0.94), mat("sp_stone", 0x8C6956, 0.92), mat("sp_trim", 0x80604F, 0.9)
    cream, slate, wood = mat("sp_plaster", 0xD8CCB4, 0.9), mat("sp_slate", 0x596066, 0.85), mat("sp_lead", 0x77736C, 0.85)
    pane, bar, louvre, door = mat("sp_pane", 0x35434C, 0.12, 0.5), mat("sp_white", 0xE8E4D8, 0.7), mat("sp_louvre", 0x35312E, 0.9), mat("sp_door", 0x4B2A22, 0.7)
    dial, gold, iron = mat("sp_dial", 0x1D1C1B, 0.6), mat("sp_gold", 0xD9A93C, 0.35, 0.6), mat("sp_iron", 0x202322, 0.55, 0.4)
    grey, lamp = mat("sp_grave", 0x9D9C94, 0.95), mat("sp_lamp_beam_w", 0xFFD9A0, 0.4)
    M, H, Z0, Z1, Z2, EAVES, TOP = 0.2, 11.6, -18.9, 16.0, 21.0, 9.6, 11.3
    front, back = Frame((M, 0, Z1), (1, 0), (0, 1)), Frame((M, 0, Z0), (-1, 0), (0, -1))
    mid = (Z0 + Z1) / 2
    north, south = Frame((M + H, 0, mid), (0, -1), (1, 0)), Frame((M - H, 0, mid), (0, 1), (-1, 0))
    L = (Z1 - Z0) / 2

    def window(F, s0, s1, v0, v1, s, foot, spring, half=0.78, deep=0.34, bars=(3, 5)):
        """A round-headed window in its stretch of wall: brownstone round it with ears and a keystone, white bars over old glass."""
        pierce(k, schist, F, s0, s1, y(v0), y(v1), s, half, y(foot), y(spring), "round", deep, pane, 8, (trim, 0.27, 0.1))
        k.box(trim, (half * 2 + 0.75, 0.2, 0.26), (s, y(foot - 0.2), 0.07), F)
        for e in (-1, 1):
            k.box(trim, (0.24, 0.34, 0.16), (s + e * (half + 0.24), y(spring - 0.16), 0.05), F)
            k.box(trim, (0.22, 0.3, 0.16), (s + e * (half + 0.24), y(foot - 0.02), 0.05), F)
        k.box(trim, (0.26, 0.46, 0.2), (s, y(spring + half - 0.05), 0.06), F, 1.25)
        for i in range(bars[0]):
            q = -half + 2 * half * (i + 1) / (bars[0] + 1)
            k.box(bar, (0.045, spring - foot + math.sqrt(half * half - q * q), 0.05), (s + q, y(foot), 0.06 - deep), F)
        for i in range(bars[1]):
            k.box(bar, (half * 2, 0.045 if i != bars[1] // 2 else 0.1, 0.05), (s, y(mix(foot, spring, (i + 1) / bars[1])), 0.06 - deep), F)

    # ---- The two long sides: seven windows in two rows, a course between them, blocks up the corners, a pipe for the rain.
    for F in (north, south):
        w = 2 * L / 7
        for i in range(7):
            a = -L + w * i
            window(F, a, a + w, 0, 5.25, a + w / 2, 1.45, 3.35)
            window(F, a, a + w, 5.25, EAVES, a + w / 2, 6.1, 8.1)
        k.box(trim, (2 * L, 0.3, 0.12), (0, y(5.1), 0.04), F)
        k.box(trim, (2 * L, 0.55, 0.14), (0, y(0), 0.04), F)
        for e in (-1, 1):
            quoins(k, trim, F, e * L, 0.55, EAVES, -e, 0.95, 0.6, 0.45, 0.07)
        for s in (-L + 2 * w, L - 2 * w):
            k.pipe(iron, [F(s, y(0), 0.12), F(s, y(EAVES), 0.12)], 0.06, 6)

    # ---- The end over the churchyard, the tower in its middle.
    T = 3.72
    for e in (-1, 1):
        lo, hi = sorted((e * T, e * H))
        window(back, lo, hi, 0, 5.25, (lo + hi) / 2, 1.45, 3.35)
        window(back, lo, hi, 5.25, EAVES, (lo + hi) / 2, 6.1, 8.1)
        k.box(trim, (H - T, 0.3, 0.12), ((lo + hi) / 2, y(5.1), 0.04), back)
        k.box(trim, (H - T, 0.55, 0.14), ((lo + hi) / 2, y(0), 0.04), back)
        quoins(k, trim, back, e * H, 0.55, EAVES, -e, 0.95, 0.6, 0.45, 0.07)

    # ---- Under the porch: a great window in three lights, two doors, windows over them.
    window(front, -H, -4.3, 5.25, EAVES, -7.4, 6.1, 8.0)
    window(front, 4.3, H, 5.25, EAVES, 7.4, 6.1, 8.0)
    for e in (-1, 1):
        lo, hi = sorted((e * 4.3, e * H))
        pierce(k, schist, front, lo, hi, y(0), y(5.25), e * 7.4, 0.98, y(0.5), y(3.1), "round", 0.4, door, 8, (trim, 0.34, 0.16))
        k.box(trim, (0.05, 3.4, 0.05), (e * 7.4, y(0.5), -0.36), front)
        k.box(trim, (H - 4.3, 0.3, 0.12), ((lo + hi) / 2, y(5.1), 0.04), front)
        quoins(k, trim, front, e * H, 0.55, EAVES, -e, 0.95, 0.6, 0.45, 0.07)
    pierce(k, schist, front, -4.3, 4.3, y(0), y(EAVES), 0, 1.5, y(2.1), y(6.5), "round", 0.4, pane, 12, (trim, 0.36, 0.2))
    k.box(trim, (0.42, 0.7, 0.3), (0, y(7.95), 0.1), front, 1.25)
    for e in (-1, 1):
        flat(k, pane, front, min(e * 1.95, e * 3.45), max(e * 1.95, e * 3.45), 2.1, 6.0, 0.03)
        for s in (1.95, 3.6):
            k.box(trim, (0.3, 4.5, 0.26), (e * s, y(2.0), 0.08), front)
        k.box(trim, (2.2, 0.55, 0.36), (e * 2.78, y(6.0), 0.12), front)
        for q in (2.35, 2.75, 3.15):
            k.box(bar, (0.045, 3.9, 0.04), (e * q, y(2.1), 0.05), front)
        for i in range(7):
            k.box(bar, (1.5, 0.045, 0.04), (e * 2.72, y(2.1 + 0.52 * (i + 1)), 0.05), front)
    k.box(trim, (7.8, 0.3, 0.4), (0, y(1.8), 0.14), front)
    for i in range(5):
        k.box(bar, (0.05, 4.4 + math.sqrt(max(0, 1.5 ** 2 - (i * 0.5 - 1) ** 2)), 0.05), (i * 0.5 - 1, y(2.1), -0.34), front)
    for i in range(10):
        k.box(bar, (3.0, 0.05, 0.05), (0, y(2.1 + 0.48 * (i + 1)), -0.34), front)
    # (The general's monument before it: a white chest, an urn on a broken column, a pyramid behind.)
    k.box(cream, (2.2, 1.5, 0.7), (0, y(0.5), 0.6), front)
    k.box(cream, (1.5, 2.1, 0.3), (0, y(2.0), 0.5), front, 0.12)
    k.turned(cream, [(0.12, y(2.0)), (0.16, y(2.4)), (0.3, y(2.8)), (0.22, y(3.0)), (0.05, y(3.2))], 8, front(0, 0, 0.95), angle=40)

    # ---- The porch: its floor and steps, four fluted columns, what they carry all round the church, the ceiling, two lanterns.
    D = Z2 - Z1
    k.box(trim, (2 * H + 0.3, 0.5, D + 0.55), (0, y(0), D / 2 + 0.2), front)
    k.box(trim, (2 * H + 0.3, 0.25, 0.4), (0, y(0), D + 0.65), front)
    for s in (-9.85, -4.5, 4.5, 9.85):
        F = aside(front, s, D - 0.85)
        k.box(trim, (1.75, 0.3, 1.75), (0, y(0.5), 0), F)
        ionic(k, brown, F, y(0.8), y(EAVES), 0.62, 14)
    for s in (-H + 0.5, H - 0.5):                                   # (Flat ones against the wall behind the outer two.)
        k.box(brown, (1.0, EAVES - 0.5, 0.3), (s, y(0.5), 0.15), front)
    k.poly(cream, *[front(s, y(EAVES + 0.35), d) for s, d in ((-H, 0), (-H, D), (H, D), (H, 0))])
    for s0, s1, d in ((-H, H, D - 0.85), (-H, H, 0.4)):
        k.box(brown, (s1 - s0, 0.45, 1.2 if d > 1 else 0.6), ((s0 + s1) / 2, y(EAVES), d), front)
    for e in (-1, 1):
        k.box(brown, (1.2, 0.45, D), (e * (H - 0.6), y(EAVES), D / 2), front)
        k.pipe(iron, [front(e * 4.5, y(EAVES), 1.8), front(e * 4.5, y(5.4), 1.8)], 0.02, 3)
        k.turned(lamp, [(0.05, y(4.55)), (0.2, y(4.7)), (0.24, y(5.2)), (0.06, y(5.4))], 6, front(e * 4.5, 0, 1.8), angle=20)
    ring = [(M - H, Z0), (M + H, Z0), (M + H, Z2), (M - H, Z2)]
    k.band(brown, ring, [(0.0, y(EAVES)), (0.1, y(EAVES + 0.02)), (0.1, y(EAVES + 0.4)), (0.17, y(EAVES + 0.44)), (0.17, y(EAVES + 0.52)), (0.06, y(EAVES + 0.56)), (0.06, y(EAVES + 1.05)), (0.24, y(EAVES + 1.16)),
                          (0.62, y(EAVES + 1.24)), (0.62, y(EAVES + 1.42)), (0.78, y(EAVES + 1.6)), (0.8, y(TOP)), (-0.4, y(TOP + 0.04))])
    whole = Frame((M, 0, Z2), (1, 0), (0, 1))
    for F, a, b in ((whole, -H, H), (Frame((M + H, 0, (Z0 + Z2) / 2), (0, -1), (1, 0)), -(Z2 - Z0) / 2, (Z2 - Z0) / 2), (Frame((M - H, 0, (Z0 + Z2) / 2), (0, 1), (-1, 0)), -(Z2 - Z0) / 2, (Z2 - Z0) / 2), (back, -H, H)):
        n = round((b - a) / 0.72)
        for i in range(n):
            k.box(brown, (0.24, 0.16, 0.42), (mix(a, b, (i + 0.5) / n), y(EAVES + 1.08), 0.36), F)

    # ---- The roof between its two gables, a balustrade along each side.
    RIDGE, OVER = 17.1, H + 0.55
    for e in (-1, 1):
        k.poly(slate, *[(M + e * r, y(v), z) for r, v, z in ((H - 0.2, TOP, Z0 - 0.3), (H - 0.2, TOP, Z2 + 0.2), (0, RIDGE, Z2 + 0.2), (0, RIDGE, Z0 - 0.3))][::e])
    slope = (RIDGE - TOP) / H
    for F, d in ((whole, 0.0), (back, 0.0)):
        k.poly(cream if F is whole else schist, F(-H, y(TOP), d - 0.25), F(H, y(TOP), d - 0.25), F(0, y(RIDGE), d - 0.25))
        for e in (-1, 1):                                           # Its raking cornice, with a row of blocks under it.
            prof = [(-0.25, -0.75), (0.02, -0.75), (0.05, -0.42), (0.55, -0.34), (0.58, -0.12), (0.78, 0.06), (0.78, 0.16), (-0.3, 0.2)]
            k.grid(brown, [[F(e * s, y(v + q), d + o) for o, q in prof] for s, v in ((OVER + 0.2, TOP - 0.1), (0, RIDGE + 0.25))], angle=20)
            for i in range(14):
                s = H * (i + 0.6) / 14
                k.box(brown, (0.22, 0.16, 0.36), (e * s, y(RIDGE - slope * s - 0.36), d + 0.24), F)
    for F, a, b in ((north, -L - 2.6, L - 0.4), (south, -L + 0.4, L + 2.6)):
        rails(k, brown, F, a, b, TOP + 0.35, 1.0, -0.15, 0.42, 0.17)
        k.box(brown, (b - a, 0.35, 0.44), ((a + b) / 2, y(TOP), -0.15), F)
        for i in range(8):
            k.box(brown, (0.75, 1.5, 0.52), (mix(a, b, i / 7), y(TOP), -0.15), F)
    # In the pediment: the saint in his niche under a little cornice, a round window in a lozenge either side; an urn over all.
    P = aside(whole, 0, -0.2)
    k.box(brown, (2.5, 3.7, 0.2), (0, y(12.2), 0.0), P)
    k.poly(louvre, *[P(q * 0.72, y(v), 0.12) for q, v in [(-1, 12.75), (1, 12.75)] + [(math.cos(math.pi * i / 8), 14.75 + 0.72 * math.sin(math.pi * i / 8)) for i in range(9)]])
    for e in (-1, 1):
        k.box(brown, (0.34, 2.9, 0.4), (e * 1.0, y(12.7), 0.16), P)
        k.box(brown, (0.5, 0.42, 0.55), (e * 1.0, y(12.2), 0.2), P)
    k.box(brown, (2.6, 0.26, 0.66), (0, y(12.55), 0.22), P)
    k.poly(brown, P(-1.5, y(15.6), 0.5), P(1.5, y(15.6), 0.5), P(0, y(16.3), 0.5))
    k.box(brown, (3.0, 0.2, 0.6), (0, y(15.42), 0.24), P)
    statue(k, cream, P(0, y(12.82), 0.42), 2.1, math.pi / 2)
    for e in (-1, 1):
        s, v = e * 4.7, 12.95
        ring_ = lambda r, d, n=16: [P(s + math.cos(TAU * j / n) * r, y(v) + math.sin(TAU * j / n) * r, d) for j in range(n)]  # noqa: E731,B023
        for t in range(4):
            k.box(brown, (0.44, 0.44, 0.16), (s + math.cos(TAU * t / 4) * 0.98, y(v - 0.22) + math.sin(TAU * t / 4) * 0.98, 0.04), P)
        k.grid(brown, [ring_(1.02, 0.0), ring_(1.0, 0.2), ring_(0.74, 0.2), ring_(0.7, 0.04)], True, 30)
        k.poly(pane, *ring_(0.72, 0.05))
        for t in range(6):
            a = math.pi * t / 6
            k.pipe(bar, [P(s + math.cos(a) * 0.7, y(v) + math.sin(a) * 0.7, 0.08), P(s - math.cos(a) * 0.7, y(v) - math.sin(a) * 0.7, 0.08)], 0.025, 3)

    def urn(m, at, v, tall, n=8):
        k.turned(m, [(tall * q, y(v + tall * h)) for q, h in ((0.2, 0), (0.2, 0.06), (0.08, 0.14), (0.08, 0.24), (0.24, 0.42), (0.27, 0.56), (0.12, 0.66), (0.12, 0.72), (0.05, 0.9), (0, 1.0))], n, at, angle=40)

    k.box(brown, (1.0, 1.5, 1.0), (M, y(RIDGE - 0.1), Z2 + 0.1))
    k.box(brown, (1.25, 0.2, 1.25), (M, y(RIDGE + 1.4), Z2 + 0.1))
    urn(brown, (M, 0, Z2 + 0.1), RIDGE + 1.6, 1.4)

    # ---- The tower: schist up past the roof, with its porch, a window and a round one.
    C = (M, -17.4)                                                  # (Its middle.)
    faces = [Frame((C[0] + ox * T, 0, C[1] + oz * T), (oz, -ox), (ox, oz)) for ox, oz in ((0, -1), (1, 0), (0, 1), (-1, 0))]
    west = faces[0]
    for F in faces[1:]:
        flat(k, schist, F, -T, T, 5 if F is faces[2] else 0, 19.0)
    flat(k, schist, west, -T, T, 0, 5.25)
    window(west, -T, T, 5.25, 10.4, 0, 6.1, 8.3, 0.95)
    flat(k, schist, west, -T, T, 10.4, 19.0)
    for F in faces:
        for e in (-1, 1):
            quoins(k, trim, F, e * T, 0.55 if F is west else 10.0, 18.6, -e, 0.95, 0.6, 0.45, 0.07)
        ring_ = lambda r, d, n=16: [F(math.cos(TAU * j / n) * r, y(15.4) + math.sin(TAU * j / n) * r, d) for j in range(n)]  # noqa: E731,B023
        k.grid(trim, [ring_(1.35, 0.0), ring_(1.32, 0.14), ring_(0.92, 0.14), ring_(0.9, 0.02)], True, 30)
        k.poly(pane, *ring_(0.9, 0.03))
        for t in range(4):
            a = math.pi * t / 4
            k.pipe(bar, [F(math.cos(a) * 0.9, y(15.4) + math.sin(a) * 0.9, 0.06), F(-math.cos(a) * 0.9, y(15.4) - math.sin(a) * 0.9, 0.06)], 0.03, 3)
    square = lambda r: [(C[0] - r, C[1] - r), (C[0] + r, C[1] - r), (C[0] + r, C[1] + r), (C[0] - r, C[1] + r)]  # noqa: E731
    for v in (5.1, 10.4, 13.2):
        k.band(trim, square(T), [(0, y(v)), (0.1, y(v + 0.02)), (0.1, y(v + 0.28)), (0, y(v + 0.3))])
    k.band(trim, square(T), [(0, y(18.5)), (0.12, y(18.6)), (0.16, y(18.95)), (0.34, y(19.1)), (0.34, y(19.35)), (-0.35, y(19.5))])
    # Its little porch on the churchyard, and the way in.
    k.box(trim, (4.9, 0.4, 3.2), (0, y(0), 1.6), west)
    k.box(door, (2.3, 3.5, 0.12), (0, y(0.4), 0.02), west)
    k.box(trim, (3.0, 0.4, 0.3), (0, y(3.9), 0.08), west)
    for e in (-1, 1):
        k.box(trim, (0.35, 3.5, 0.3), (e * 1.32, y(0.4), 0.08), west)
        ionic(k, brown, aside(west, e * 1.9, 2.7), y(0.4), y(4.2), 0.26, 10)
        k.poly(slate, *[west(e * s, y(v), d) for s, v, d in ((2.6, 4.75, 0), (2.6, 4.75, 3.3), (0, 6.05, 3.3), (0, 6.05, 0))][::-e])
        k.grid(brown, [[west(e * s, y(v + q), 3.1 + o) for o, q in ((0, -0.3), (0.25, -0.26), (0.3, 0.05), (-0.1, 0.08))] for s, v in ((2.65, 4.75), (0, 6.1))], angle=20)
    k.box(brown, (4.8, 0.6, 3.2), (0, y(4.2), 1.6), west)
    k.poly(cream, west(-2.4, y(4.8), 3.12), west(2.4, y(4.8), 3.12), west(0, y(5.95), 3.12))

    # ---- The brownstone stage: a louvred arch on each side between pairs of pilasters, a pediment over it.
    A, V0, V1 = 3.35, 19.4, 28.0
    sides = [Frame((C[0] + ox * A, 0, C[1] + oz * A), (oz, -ox), (ox, oz)) for ox, oz in ((0, -1), (1, 0), (0, 1), (-1, 0))]
    for F in sides:
        flat(k, brown, F, -A, A, V0, 20.9, 0)
        pierce(k, brown, F, -A, A, y(20.9), y(V1), 0, 1.05, y(21.6), y(25.0), "round", 0.4, louvre, 10, (trim, 0.3, 0.14))
        for i in range(13):
            v = 21.75 + 0.33 * i
            half = 1.05 if v < 25.0 else math.sqrt(max(0.01, 1.05 ** 2 - (v - 25.0) ** 2))
            k.box(trim, (half * 2, 0.07, 0.22), (0, y(v), -0.22), F)
        k.box(trim, (0.36, 0.55, 0.24), (0, y(25.95), 0.1), F, 1.25)
        for e in (-1, 1):
            for s in (2.02, 2.95):
                k.box(brown, (0.62, 6.0, 0.2), (e * s, y(20.9), 0.08), F)
                k.box(trim, (0.8, 0.42, 0.34), (e * s, y(26.9), 0.12), F, 1.12)
                k.box(trim, (0.78, 0.36, 0.32), (e * s, y(20.6), 0.1), F)
        k.poly(brown, F(-2.4, y(29.1), 0.28), F(2.4, y(29.1), 0.28), F(0, y(30.2), 0.28))
        for e in (-1, 1):
            k.grid(brown, [[F(e * s, y(v + q), o) for o, q in ((0.0, -0.32), (0.3, -0.28), (0.72, -0.1), (0.76, 0.08), (-0.6, 0.12))] for s, v in ((2.75, 29.1), (0, 30.4))], angle=20)
            k.poly(slate, F(e * 2.75, y(29.15), 0.7), F(0, y(30.45), 0.7), F(0, y(30.45), -1.0), F(e * 2.75, y(29.15), -1.0))
    k.band(brown, square(A), [(0.05, y(27.3)), (0.12, y(27.34)), (0.12, y(27.75)), (0.06, y(27.8)), (0.06, y(28.3)), (0.3, y(28.44)), (0.62, y(28.6)), (0.72, y(29.0)), (-0.9, y(29.1))])

    # ---- Of wood from here: the clock's stage, scrolls beside each dial, an urn at each corner.
    R = 2.55
    for ox, oz in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        F = Frame((C[0] + ox * R, 0, C[1] + oz * R), (oz, -ox), (ox, oz))
        flat(k, wood, F, -R, R, 29.0, 33.0)
        k.box(wood, (2.7, 2.9, 0.5), (0, y(30.3), 0.2), F)
        clock(k, aside(F, 0, 0.42), 31.75, 1.12, wood, dial, gold, (3, 0))
        for e in (-1, 1):
            line = [(1.3, 32.6), (1.45, 31.6), (1.75, 30.95), (2.15, 30.7), (2.45, 30.35), (2.4, 30.0), (1.3, 30.0)]
            k.poly(wood, *[F(e * s, y(v), 0.35) for s, v in line][::-e])
            k.grid(wood, [[F(e * s, y(v), d) for s, v in line] for d in (0.0, 0.35)], angle=30)
        k.poly(wood, F(-1.7, y(33.1), 0.5), F(1.7, y(33.1), 0.5), F(0, y(33.7), 0.5))
        k.box(wood, (3.3, 0.22, 0.75), (0, y(32.95), 0.2), F)
    k.poly(wood, *[(x, y(33.0), z) for x, z in square(R)][::-1])
    for i in (-1, 1):
        for j in (-1, 1):
            at = (C[0] + i * 2.75, 0, C[1] + j * 2.75)
            k.box(wood, (0.8, 0.8, 0.8), (at[0], y(29.0), at[2]))
            urn(wood, at, 29.8, 1.9)

    def stage(v0, v1, r, out, post, sill, spring):
        """Eight sides with a louvred arch in each, a column standing out at every corner, the beam broken forward over each."""
        half = math.pi / 8
        for i in range(8):
            t = TAU * i / 8
            F = Frame((C[0] + math.cos(t) * r * math.cos(half), 0, C[1] + math.sin(t) * r * math.cos(half)), (math.sin(t), -math.cos(t)), (math.cos(t), math.sin(t)))
            w = r * math.sin(half)
            pierce(k, wood, F, -w, w, y(v0), y(v1), 0, w * 0.62, y(sill), y(spring), "round", 0.18, louvre, 6, (wood, 0.1, 0.07))
            for q in range(6):
                k.box(wood, (w * 1.2, 0.06, 0.12), (0, y(mix(sill, spring, (q + 0.5) / 6)), -0.1), F)
            a = t + half
            G = Frame((C[0] + math.cos(a) * out, 0, C[1] + math.sin(a) * out), (math.sin(a), -math.cos(a)), (math.cos(a), math.sin(a)))
            k.box(wood, (post * 3, 0.5, post * 3 + out - r), (0, y(v0), -(out - r) / 2), G)
            k.column(wood, G, 0, 0, y(v0 + 0.5), y(v1), post, 8)
            for dv, high, more in ((0.0, 0.34, 0.0), (0.34, 0.3, 0.1), (0.64, 0.28, 0.26)):
                k.box(wood, (post * 2.9 + more, high, post * 2.9 + more + out - r), (0, y(v1 + dv), -(out - r) / 2 + more / 2), G)
        k.turned(wood, [(r + q, y(v1 + h)) for q, h in ((0.03, 0), (0.08, 0.34), (0.05, 0.6), (0.32, 0.72), (0.36, 0.92), (-0.4, 1.0))], 8, (C[0], 0, C[1]), turn=half, angle=20)

    stage(33.0, 38.9, 2.35, 2.72, 0.2, 34.2, 36.9)
    k.turned(wood, [(2.0, y(39.7)), (2.0, y(41.0)), (2.1, y(41.1)), (2.1, y(41.3)), (1.2, y(41.35))], 8, (C[0], 0, C[1]), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        urn(wood, (C[0] + math.cos(a) * 2.6, 0, C[1] + math.sin(a) * 2.6), 39.85, 1.15, 6)
    stage(41.3, 46.2, 1.62, 1.95, 0.15, 42.2, 44.6)
    k.turned(wood, [(1.75, y(47.0)), (1.6, y(47.3)), (1.35, y(49.4)), (1.5, y(49.6)), (1.6, y(49.9)), (1.15, y(50.1)), (1.02, y(50.6)), (0.95, y(51.0)), (0.2, y(63.6)), (0.32, y(63.75)), (0.1, y(63.9))], 8, (C[0], 0, C[1]), turn=math.pi / 8, angle=20)
    k.ball(gold, 0.42, (C[0], y(64.4), C[1]))
    k.pipe(gold, [(C[0], y(64.8), C[1]), (C[0], y(66.6), C[1])], 0.05, 5)
    k.box(gold, (0.06, 0.34, 1.3), (C[0], y(65.7), C[1]), None, 0.7)
    k.box(gold, (0.7, 0.05, 0.05), (C[0], y(65.4), C[1]))

    # ---- The churchyard: its stones, two soldiers' and patriots' monuments by Broadway, iron railings round it with gates to its paths.
    paths = (((-12, 24), (-12, -24.5)), ((13, 24), (13, -24.5)), ((-26, -24.5), (24, -24.5)), ((6.4, -24.5), (6.6, -32.7), (8.7, -39.4), (7.8, -43.3), (8, -51.4), (11.4, -67.6)),
             ((-5.4, -24.5), (-5.1, -33.3), (-10.7, -42), (-16.2, -48.7), (-18.1, -53.4), (-17.3, -78.7)))
    graves(k, (mat("sp_old", 0x86695A, 0.96), grey, mat("sp_dark", 0x5E5F60, 0.95)), 1766, ((14.9, 22.4, -21.5, 9), (-24.6, -13.6, -21.5, 9), (-23.5, 21.5, -64, -26.5)), paths,
           lambda x, z: not (abs(x - M) < 5 and z > -28), low, 0.7)
    x, z = -17.6, 15.0                                              # An obelisk with a face in a round on it.
    k.box(grey, (3.0, 0.6, 3.0), (x, y(-0.4), z))
    k.box(grey, (2.0, 1.3, 2.0), (x, y(0.2), z), None, 0.94)
    k.box(grey, (1.45, 7.6, 1.45), (x, y(1.5), z), None, 0.72)
    k.poly(grey, *[(x + i * 0.52, y(9.1), z + j * 0.52) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for i, j in ((1, 1), (1, -1), (-1, -1), (-1, 1)):
        k.poly(grey, (x + i * 0.52, y(9.1), z + j * 0.52), (x + j * 0.52, y(9.1), z - i * 0.52), (x, y(10.1), z))
    F = Frame((x, 0, z + 0.68), (1, 0), (0, 1))
    k.poly(cream, *[F(math.cos(TAU * j / 14) * 0.4, y(4.4) + math.sin(TAU * j / 14) * 0.5, 0.0) for j in range(14)])
    x, z = 18.0, 14.5                                               # A dark column in blocks on a stepped foot.
    dark = mat("sp_dark", 0x5E5F60, 0.95)
    for w, v, h, t in ((2.6, -0.4, 0.8, 1), (2.0, 0.4, 0.4, 1), (1.5, 0.8, 1.5, 0.96), (1.9, 2.3, 0.3, 1), (1.1, 2.6, 2.4, 0.95), (1.25, 5.0, 0.2, 1), (1.0, 5.2, 2.4, 0.94), (1.5, 7.6, 0.4, 1.1)):
        k.box(dark, (w, h, w), (x, y(v), z), None, t)

    def fence(p, q, gates=(), high=1.55, step=0.34):
        """Iron railings on a low coping from p to q, a post every four metres. gates: how far along it, a gap 2.6 m wide."""
        long = math.dist(p, q)
        at = lambda d: (mix(p[0], q[0], d / long), mix(p[1], q[1], d / long))  # noqa: E731
        ax, az = (q[0] - p[0]) / long, (q[1] - p[1]) / long
        n = round(long / step)
        shut = lambda d: all(abs(d - g) > 1.3 for g in gates)       # noqa: E731
        for i in range(n):
            d = (i + 0.5) * step
            if not shut(d):
                continue
            x_, z_ = at(d)
            v = low(x_, z_)
            post = i % 12 == 0 or not shut(d - step) or not shut(d + step)
            w = 0.07 if post else 0.024
            k.box(iron, (w, high + (0.18 if post else 0), w), (x_, y(v + 0.2), z_), None, 0.9 if post else 0.5)
        d = 0
        ends = sorted([q for g in gates for q in (g - 1.3, g + 1.3)] + [long])
        while d < long - 0.1:
            e = min(next(q for q in ends if q > d + 0.05), d + 3)
            if shut((d + e) / 2):
                x_, z_ = at((d + e) / 2)
                k.box(grey, (e - d if abs(ax) > 0.5 else 0.32, 0.75, e - d if abs(az) > 0.5 else 0.32), (x_, y(low(x_, z_) - 0.53), z_))
                for h in (0.26, high - 0.18):                       # (Its two bars, as the ground falls.)
                    k.pipe(iron, [(at(q)[0], y(low(*at(q)) + h), at(q)[1]) for q in (d, e)], 0.026, 4, caps=False)
            d = e

    fence((-25.0, 22.1), (23.2, 22.1), (17.8, 32.2, 38.2))
    fence((-25.0, 22.1), (-25.0, -66), (46.6,))
    fence((23.2, 22.1), (23.2, -66), (46.9,))
    return k.node("st-pauls-chapel", 6.0, 0.5, 12, True, True)
