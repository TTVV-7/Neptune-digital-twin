"""New York's temples, its arch and its City Hall for City Drive (new-york.py makes them): the Stock Exchange's front on Broad
Street, Federal Hall, the Washington Square Arch, City Hall.

On their mapped outlines, their heights and details from photos anyone may look at (metres, y up, +x along the heading each is
given in src/drive-app/city/icon-places.js; +z to the right of that): the Exchange's front looks along +z, Federal Hall's
and City Hall's along -x, the arch's two along x.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from new_york_midtown import aside, entablature, flat  # noqa: E402
from new_york_round import pierce  # noqa: E402
from new_york_towns import ionic  # noqa: E402
from new_york_waterside import corinthian, flown, railing  # noqa: E402
from paris import facing, statue  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND


def y(v):
    return g + v


def raking(k, m, F, w, v, rise, proud, back, tall=0.8, teeth=0.0):
    """The mouldings up a pediment's two slopes, small blocks under them."""
    for e in (-1, 1):
        a, b = (e * (w + proud), v), (0, v + rise * (w + proud) / w)
        line = [((0.0), 0.02), (0.0, proud * 0.55), (tall * 0.35, proud * 0.6), (tall * 0.35, proud * 0.95), (tall, proud), (tall, back)]
        k.grid(m, [[F(p[0], y(p[1] + o), d) for p in (a, b)] for o, d in line][:: -e], False, 20)
        if teeth:
            n = round(math.hypot(w, rise) / teeth)
            for i in range(1, n):
                q = i / n
                s, h = a[0] * (1 - q), mix(a[1], b[1], q)
                k.box(m, (teeth * 0.5, 0.3, proud * 0.5), (s, y(h - 0.02), proud * 0.32), F)


def stock_exchange():
    # The New York Stock Exchange's front of 1903 on Broad Street, in white marble: seven doors, seven arched windows over them,
    # each on its balcony; then six fluted Corinthian columns, sixteen metres tall, between broad piers, a wall of glass in black
    # iron standing behind them; over those a carved gable, its eleven figures about one with outstretched arms, and a balustrade
    # along the top of the halls behind. (The halls and the tower at the corner of Wall Street are the light shape's own.)
    k = Kit()
    marble, trim, deep = mat("ny_marble", 0xDDD8CC, 0.8), mat("ny_trim", 0xE8E3D8, 0.76), mat("ny_deep", 0xA9A294, 0.88)
    glass, bars, iron = mat("ny_glass", 0x222B31, 0.14, 0.35), mat("ny_bars", 0x23282B, 0.5, 0.4), mat("ny_iron", 0x1E2224, 0.6, 0.4)
    warm, bronze = mat("ny_lamp", 0xF0C878, 0.6), mat("ny_bronze", 0x6E5637, 0.45, 0.4)
    F = facing(0, 0, 0, 1)
    R, step, foot, neck, eave, high = 20.8, 5.1, 10.7, 27.1, 31.7, 41.0
    front = 0.6

    # ---- The two storeys the columns stand on.
    P = aside(F, 0, front)
    cuts = [-R] + [step * (i - 2.5) for i in range(6)] + [R]
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        c = step * (i - 3)
        pierce(k, marble, P, a, b, y(-1), y(5.0), c, 1.25, y(0.05), y(3.9), "square", 0.7, glass, 4, (trim, 0.3, 0.12))
        k.box(bronze, (2.5, 0.35, 0.15), (c, y(2.75), -0.55), P)
        for s in (-1.15, 0.0, 1.15):
            k.box(bronze, (0.12, 3.8, 0.14), (c + s, y(0.05), -0.55), P)
        k.box(trim, (3.3, 0.35, 0.45), (c, y(4.3), 0.2), P)
        pierce(k, marble, P, a, b, y(5.0), y(9.6), c, 0.9, y(5.6), y(7.6), "round", 0.75, glass, 12, (trim, 0.28, 0.16))
        k.box(bars, (0.09, 2.9, 0.08), (c, y(5.6), -0.62), P)
        k.box(bars, (1.8, 0.09, 0.08), (c, y(7.5), -0.62), P)
        k.box(trim, (0.55, 1.3, 0.55), (c, y(8.35), 0.22), P, 1.35)
        # Its balcony, on four scrolled brackets.
        k.box(trim, (3.7, 0.28, 1.15), (c, y(5.3), 0.57), P)
        for s in (-1.5, -0.6, 0.6, 1.5):
            k.pipe(trim, [P(c + s, y(4.35), 0.05), P(c + s, y(4.75), 0.42), P(c + s, y(5.3), 0.85)], [0.12, 0.19, 0.16], 5)
        railing(k, trim, P, c - 1.75, c + 1.75, y(5.55), 0.85, 0.32, 3.5, 0.98)
        for e in (-1, 1):
            k.box(trim, (0.2, 0.85, 0.95), (c + e * 1.72, y(5.55), 0.5), P)
    k.cornice(trim, P, -R, R, [(0, y(9.2)), (0.14, y(9.3)), (0.18, y(9.7)), (0.75, y(9.95)), (0.8, y(10.35)), (0.3, y(10.5)), (0.3, y(foot)), (-5.4, y(foot))])
    for e in (-1, 1):
        flat(k, marble, facing(e * R, -2.0, e, 0), -2.6, 2.6, -1, foot)

    # ---- The columns, the piers either side, the glass.
    for i in range(6):
        corinthian(k, trim, aside(F, step * (i - 2.5), -0.75), y(foot), y(neck), 0.86, 20)
    for e in (-1, 1):
        a, b = sorted((e * 15.3, e * R))
        G = aside(F, (a + b) / 2, 0.05)
        w = (b - a) / 2
        flat(k, marble, G, -w, w, foot, neck)
        k.cornice(trim, G, -w, w, [(0, y(foot)), (0.3, y(foot)), (0.3, y(foot + 0.5)), (0.12, y(foot + 0.65)), (0.12, y(foot + 0.95)), (0, y(foot + 1.05))])
        # (The pier's head: two rows of leaves under a slab, as the columns have.)
        n = 40
        rows = []
        for v, d, r in ((0, 0.05, 0.0), (0.06, 0.12, 0.0), (0.1, 0.06, 0.05), (0.38, 0.24, 0.14), (0.4, 0.1, 0.04), (0.68, 0.36, 0.16), (0.7, 0.14, 0.04), (0.88, 0.42, 0.1), (0.89, 0.5, 0.0), (1.0, 0.55, 0.0)):
            rows.append([G(mix(-w - d * 0.4, w + d * 0.4, j / n), y(neck - 2.0 + 2.0 * v), d + r * math.cos(j * math.pi / 2)) for j in range(n + 1)])
        k.grid(trim, rows[::-1], False, 40)
        for x, q in ((a, -1), (b, 1)):
            I = facing(x, -2.4, q, 0)
            flat(k, marble, I, -2.45, 2.45, foot, neck)
    D = -4.3
    k.poly(glass, F(15.3, y(foot), D), F(-15.3, y(foot), D), F(-15.3, y(neck), D), F(15.3, y(neck), D))
    for i in range(7):
        c = step * (i - 3)
        w = 2.1
        for s in (-w, -w / 3, w / 3, w):
            k.box(bars, (0.16 if abs(s) == w else 0.09, neck - foot, 0.2), (c + s, y(foot), D + 0.1), F)
        for v in range(1, 9):
            k.box(bars, (2 * w, 0.09 if v not in (2, 5) else 0.34, 0.14), (c, y(foot + 1.95 * v), D + 0.08), F)
        k.poly(warm, *[F(c + s, y(v), D + 0.03) for s, v in ((w - 0.2, foot + 0.5), (0.2 - w, foot + 0.5), (0.2 - w, foot + 1.75), (w - 0.2, foot + 1.75))])
        if i < 6:
            k.box(marble, (step - 2 * w, neck - foot, 0.5), (c + step / 2, y(foot), D + 0.1), F)
        # The iron rail between the columns.
        for v in (0.45, 1.25):
            k.box(iron, (2.9, 0.07, 0.07), (c, y(foot + v), -0.3), F)
        for j in range(10):
            k.box(iron, (0.045, 1.2, 0.045), (c - 1.35 + 0.3 * j, y(foot + 0.1), -0.3), F)
    k.poly(deep, F(R, y(neck), D), F(-R, y(neck), D), F(-R, y(neck), 0.2), F(R, y(neck), 0.2))
    for i in range(7):
        k.poly(trim, *[F(step * (i - 3) + math.cos(TAU * j / 12) * 0.8, y(neck - 0.03), -2.5 + math.sin(TAU * j / 12) * 0.8) for j in range(12)])

    # ---- What they carry, and the gable with its figures.
    entablature(k, trim, F, -R - 0.2, R + 0.2, neck, eave, 0.25, 1.35, 1.02)
    for e in (-1, 1):
        entablature(k, trim, facing(e * (R + 0.2), -2.0, e, 0), -2.25, 2.25, neck, eave, 0.05, 1.35)
        # (The frieze's carved scrolls either side of where the name is cut, a rosette at each end of that.)
        k.relief(trim, aside(F, 0, 0.3), min(e * 11.6, e * 20.4), max(e * 11.6, e * 20.4), y(28.95), y(30.1), 40, 6, lambda s, v: 0.05 + 0.16 * abs(math.sin(s * 2.4) * math.cos((v - y(29.5)) * 3.4 + math.sin(s * 1.2))))
        k.ball(trim, 0.42, F(e * 10.8, y(29.5), 0.3), (1, 1, 0.5), 8, 5)
    w, rise = R + 0.1, 7.0
    k.poly(marble, F(-w, y(eave), -0.35), F(w, y(eave), -0.35), F(0, y(eave + rise), -0.35))
    raking(k, trim, F, w, eave + 0.05, rise, 1.5, -4.4, 0.95, 1.05)
    k.poly(trim, F(-w - 1.4, y(eave + 0.02), 1.55), F(w + 1.4, y(eave + 0.02), 1.55), F(w, y(eave + 0.02), -0.4), F(-w, y(eave + 0.02), -0.4))
    for s, tall, pose, turn in ((0, 5.2, "bless", 0), (-2.7, 3.7, "stride", 0.5), (2.7, 3.7, "robe", -0.5), (-5.0, 3.5, "god", 0.3), (5.0, 3.5, "nude", -0.3), (-7.2, 2.9, "robe", 0.6), (7.2, 2.9, "stride", -0.6), (-9.3, 2.4, "nude", 0.4), (9.3, 2.4, "god", -0.4)):
        statue(k, trim, F(s, y(eave + 0.05), 0.45), tall, None, False, pose, 420 if tall > 3.6 else 300)
    k.box(trim, (3.4, 0.7, 1.2), (0, y(eave), 0.4), F)
    for e in (-1, 1):
        # (Those kneeling and lying toward the corners, what they work at beside them.)
        for s, long, tall in ((11.6, 2.2, 1.5), (14.3, 2.6, 0.95)):
            k.pipe(trim, [F(e * (s - long / 2), y(eave + tall * 0.85), 0.35), F(e * s, y(eave + tall * 0.55), 0.45), F(e * (s + long * 0.35), y(eave + tall * 0.3), 0.4), F(e * (s + long * 0.8), y(eave + 0.2), 0.35)], [0.3, 0.38, 0.27, 0.12], 7)
            k.ball(trim, 0.27, F(e * (s - long / 2 - 0.2), y(eave + tall * 1.15), 0.4), (1, 1.15, 1), 7, 5)
            k.pipe(trim, [F(e * (s - long * 0.35), y(eave + tall * 0.8), 0.6), F(e * (s - long * 0.1), y(eave + 0.45), 0.85), F(e * (s + 0.35), y(eave + 0.15), 0.9)], [0.13, 0.11, 0.08], 5)
        for s, q in ((3.9, 0.9), (6.2, 0.7), (8.4, 0.8)):
            k.box(trim, (q, q * 1.1, q), (e * s, y(eave), 0.2), F, 0.8)
    k.poly(deep, F(-w - 1, y(eave + 0.5), -4.4), F(0, y(eave + rise + 0.9), -4.4), F(0, y(eave + rise + 0.9), 1.0), F(-w - 1, y(eave + 0.5), 1.0))
    k.poly(deep, F(w + 1, y(eave + 0.5), 1.0), F(0, y(eave + rise + 0.9), 1.0), F(0, y(eave + rise + 0.9), -4.4), F(w + 1, y(eave + 0.5), -4.4))
    # The top of the halls behind: a cornice, lions' heads along it, a balustrade.
    T = aside(F, 0, -4.3)
    flat(k, marble, T, -R - 0.3, R + 0.3, neck, high)
    k.cornice(trim, T, -R - 0.3, R + 0.3, [(0, y(high - 1.7)), (0.25, y(high - 1.6)), (0.25, y(high - 1.0)), (0.9, y(high - 0.75)), (1.0, y(high - 0.2)), (0, y(high))])
    railing(k, trim, T, -R - 0.3, R + 0.3, y(high), 1.3, 0.5, 4.2, 0.3)
    # Three flags leaning out from the ledge.
    for s in (-2 * step, 0.0, 2 * step):
        a, b = F(s, y(foot + 0.2), 0.9), F(s, y(foot + 3.6), 3.5)
        k.pipe(iron, [a, b], [0.07, 0.04], 6)
        # (Hanging from its pole, in folds: stripes the long way down.)
        red, white, blue = mat("wf_red", 0xB3283A, 0.85), mat("wf_white", 0xF1F0EB, 0.85), mat("wf_blue", 0x28356B, 0.85)
        def H(u, v, o=0.0):
            q = 0.16 + 0.8 * u
            fold = math.sin(u * 9 + v * 2) * 0.12 * v
            return F(s + fold + o, mix(a[1], b[1], q) - v * 2.6 * (0.55 + 0.45 * u), mix(0.9, 3.5, q) - v * 0.45 * u)  # noqa: B023
        for j in range(13):
            k.grid(white if j % 2 else red, [[H((j + e) / 13, i / 5) for i in range(6)] for e in (0, 1)], False, 70)
        for o in (-0.02, 0.02):
            k.grid(blue, [[H(mix(6 / 13, 1, e / 2), i / 5 * 0.42, o) for i in range(4)] for e in range(3)], False, 70)
    # The black iron fence before it on the pavement, a gate's gap in the middle.
    for e in (-1, 1):
        n = 48
        a, b = e * 2.6, e * 20.0
        for v in (0.3, 1.0):
            k.box(iron, (abs(b - a), 0.05, 0.05), ((a + b) / 2, y(v), 4.6), F)
        for i in range(n + 1):
            s = mix(a, b, i / n)
            k.grid(iron, [[F(s + q, y(v), 4.6 + d) for v in (0, 1.22)] for q, d in ((-0.025, -0.015), (0.025, -0.015), (0, 0.025))], True, 179)
        for i in range(6):
            k.box(iron, (0.13, 1.35, 0.13), (mix(a, b, i / 5), y(0), 4.6), F)
            k.ball(iron, 0.1, F(mix(a, b, i / 5), y(1.42), 4.6), (1, 1, 1), 6, 4)
    return k.node("stock-exchange", 6.0, 0.5, 12, True, True)


def doric(k, m, F, y0, y1, r, flutes=20):
    """A plain Doric column, straight up from the floor: broad shallow flutes, a swelling cushion, a square slab."""
    n, h = flutes * 2, r * 0.95
    spot = lambda j, q, v: F(math.cos(TAU * j / n) * q, v, math.sin(TAU * j / n) * q)  # noqa: E731
    k.grid(m, [[spot(j, q * (1.0 if j % 2 else 0.935), v) for j in range(n)] for q, v in ((r, y0), (r * 0.985, mix(y0, y1, 0.35)), (r * 0.80, y1 - h))], True, 25)
    k.grid(m, [[spot(j * 2, q, v) for j in range(flutes)] for q, v in ((r * 0.80, y1 - h), (r * 0.86, y1 - h * 0.9), (r * 0.84, y1 - h * 0.85), (r * 1.18, y1 - h * 0.5), (r * 1.22, y1 - h * 0.42))], True, 40)
    k.box(m, (r * 2.55, h * 0.42, r * 2.55), (0, y1 - h * 0.42, 0), F)


def federal_hall():
    # Federal Hall, the old customs house of 1842: a Greek temple in grey-white marble, eight plain Doric columns at each end
    # under a low bare gable, square pillars all down its sides, a row of palmettes along its eaves; a broad flight of steps to
    # Wall Street, and in the middle of it George Washington in bronze on a great block, where he took his oath in 1789.
    # +x is away from Wall Street.
    k = Kit()
    marble, trim, deep = mat("fh_marble", 0xCFC8B9, 0.88), mat("fh_trim", 0xD9D3C5, 0.85), mat("fh_deep", 0x9C9485, 0.92)
    glass, bronze, iron = mat("fh_glass", 0x23282B, 0.2, 0.2), mat("fh_bronze", 0x4B4132, 0.42, 0.6), mat("fh_iron", 0x1F2325, 0.6, 0.4)
    floor, neck, eave, rise = 3.0, 12.8, 15.7, 4.5
    x0, x1, W = -28.0, 27.8, 14.2
    # The block it all stands on, the steps, the two great cheeks either side of them.
    k.box(marble, (x1 - x0, floor + 1, 2 * W), ((x0 + x1) / 2, y(-1), 0))
    k.box(trim, (x1 - x0 + 0.4, 0.4, 2 * W + 0.4), ((x0 + x1) / 2, y(floor - 0.4), 0))
    many = 18
    for i in range(many):
        k.grid(trim, [[(x, y(v), z) for z in (-W + 2.9, W - 2.9)] for x, v in ((x0 - 0.36 * i, floor - floor * i / many), (x0 - 0.36 * (i + 1), floor - floor * i / many), (x0 - 0.36 * (i + 1), floor - floor * (i + 1) / many - 0.02))][::-1], False, 20)
    far = x0 - 0.36 * many
    for e in (-1, 1):
        z = e * (W - 1.45)
        k.box(marble, (x0 - far + 0.2, floor + 0.4, 2.9), ((x0 + far) / 2, y(-1), z))
        k.box(trim, (x0 - far + 0.5, 0.35, 3.2), ((x0 + far) / 2, y(floor - 0.6), z))
        k.box(bronze, (0.08, 1.3, 1.9), (far - 0.14, y(0.7), z))
        for q in (1.55, 4.6):                            # (A hand rail down the steps, each side.)
            pts = [(x0, y(floor + 0.95), e * (W - 2.9 - q)), (far, y(0.95), e * (W - 2.9 - q))]
            k.pipe(iron, pts, 0.035, 5)
            for i in range(4):
                x, v = mix(x0, far, i / 3), mix(floor, 0, i / 3)
                k.pipe(iron, [(x, y(v - 0.1), pts[0][2]), (x, y(v + 0.95), pts[0][2])], 0.03, 5)
    # Washington on his block.
    k.box(marble, (3.6, 3.4, 5.2), (far + 1.5, y(-1), 0))
    k.box(trim, (3.9, 0.3, 5.5), (far + 1.5, y(2.1), 0))
    k.box(marble, (1.9, 1.75, 1.9), (far + 1.7, y(2.4), 0))
    k.box(trim, (2.2, 0.25, 2.2), (far + 1.7, y(4.1), 0))
    S = facing(far + 1.7, 0, -1, 0)
    k.box(bronze, (1.5, 0.2, 1.5), (0, y(4.35), 0), S)
    statue(k, bronze, S(0, y(4.55), 0), 3.6, None, False, "cloak", 2600)
    # The columns at both ends, the hall between them behind square pillars.
    zs = [-12.9 + 25.8 * i / 7 for i in range(8)]
    for x, q in ((x0 + 1.35, -1), (x1 - 1.35, 1)):
        for z in zs:
            doric(k, trim, facing(x, z, q, 0), y(floor), y(neck), 0.93)
    a, b, side = x0 + 5.4, x1 - 5.4, W - 1.9
    for e in (-1, 1):
        G = facing((a + b) / 2, e * side, 0, e)
        h, n = (b - a) / 2, 12
        w = 2 * h / n
        for i in range(n):
            G_ = aside(G, -h + w * (i + 0.5))
            pierce(k, marble, G_, -w / 2, w / 2, y(-1), y(7.9), 0, 0.72, y(4.2), y(6.6), "square", 0.4, glass, 4)
            pierce(k, marble, G_, -w / 2, w / 2, y(7.9), y(neck), 0, 0.72, y(9.2), y(11.9), "square", 0.4, glass, 4)
            for v in (4.2, 9.2):
                k.box(iron, (0.08, 2.5, 0.06), (0, y(v), -0.3), G_)
                k.box(trim, (1.8, 0.2, 0.25), (0, y(v - 0.2), 0.08), G_)
        for i in range(n + 1):
            s = -h + w * i
            k.box(trim, (1.45, neck - floor - 0.55, 1.35), (s, y(floor), 0.68), G)
            k.box(trim, (1.75, 0.55, 1.55), (s, y(neck - 0.55), 0.76), G)
    for x, q in ((a, -1), (b, 1)):
        G = facing(x, 0, q, 0)
        pierce(k, marble, G, -side, side, y(floor), y(neck), 0, 1.45, y(floor), y(9.4), "square", 0.9, None, 4, (trim, 0.45, 0.2))
        k.box(bronze, (2.9, 5.0, 0.15), (0, y(floor), -0.7), G)
        k.poly(glass, G(1.45, y(8.0), -0.7), G(-1.45, y(8.0), -0.7), G(-1.45, y(9.4), -0.7), G(1.45, y(9.4), -0.7))
        k.box(trim, (4.2, 0.45, 0.6), (0, y(9.85), 0.2), G)
        for s in (-0.72, 0.72):
            for v in range(4):
                k.box(bronze, (1.1, 0.95, 0.08), (s, y(floor + 0.2 + 1.2 * v), -0.6), G)
        for s in (-9.2, -5.5, 5.5, 9.2):
            for v in (4.0, 8.6):
                flat(k, glass, G, s - 0.75, s + 0.75, v, v + 3.0, 0.03)
                k.box(trim, (1.9, 0.22, 0.2), (s, y(v + 3.0), 0.1), G)
                for t in (-0.45, 0.0, 0.45):
                    k.box(iron, (0.07, 3.0, 0.06), (s + t, y(v), 0.08), G)
        k.poly(deep, *[(x + q * d, y(neck), z) for d, z in ((0, -W + 0.3), (5.1, -W + 0.3), (5.1, W - 0.3), (0, W - 0.3))])
    # What the columns carry, all the way round: a bare beam, a band of cut blocks, a cornice with small slabs hung under it.
    for F, h, n in ((facing(x0 + 0.35, 0, -1, 0), W - 0.35, 14), (facing(x1 - 0.35, 0, 1, 0), W - 0.35, 14), (facing((x0 + x1) / 2, -W + 0.35, 0, -1), (x1 - x0) / 2 - 0.35, 28), (facing((x0 + x1) / 2, W - 0.35, 0, 1), (x1 - x0) / 2 - 0.35, 28)):
        k.cornice(trim, F, -h, h, [(-0.6, y(neck)), (0, y(neck)), (0, y(neck + 1.1)), (0.1, y(neck + 1.12)), (0.1, y(neck + 1.27)), (0, y(neck + 1.3)), (0, y(neck + 2.35)), (0.14, y(neck + 2.4)), (0.14, y(neck + 2.5)), (0.75, y(neck + 2.55)), (0.75, y(neck + 2.8)), (0.88, y(eave)), (-0.4, y(eave + 0.05))])
        w = 2 * h / n
        for i in range(n + 1):
            s = -h + w * i
            for t in (-0.26, 0.0, 0.26):                 # (A block's three ribs.)
                k.grid(trim, [[F(s + t + o, y(v), d) for v in (neck + 1.3, neck + 2.32)] for o, d in ((0.12, 0.0), (0.06, 0.12), (-0.06, 0.12), (-0.12, 0.0))], False, 20)
            k.box(trim, (0.8, 0.12, 0.1), (s, y(neck + 0.98), 0.06), F)
            k.box(trim, (0.8, 0.1, 0.55), (s, y(neck + 2.46), 0.4), F)
        if n == 28:                                      # (The palmettes along the eaves.)
            for i in range(45):
                s = -h + 2 * h * i / 44
                k.poly(trim, *[F(s + a_, y(eave + v), 0.6) for a_, v in ((-0.2, 0), (0.2, 0), (0.3, 0.42), (0, 0.72), (-0.3, 0.42))])
                k.poly(trim, *[F(s + a_, y(eave + v), 0.35) for a_, v in ((0.2, 0), (-0.2, 0), (0, 0.72))])
    for x, q in ((x0 + 0.35, -1), (x1 - 0.35, 1)):
        F = facing(x, 0, q, 0)
        k.poly(marble, F(-W, y(eave), 0.0), F(W, y(eave), 0.0), F(0, y(eave + rise), 0.0))
        raking(k, trim, F, W - 0.1, eave + 0.02, rise, 0.9, -1.0, 0.62)
    for e in (-1, 1):
        k.poly(deep, *[(x, y(v), z) for x, v, z in ((x0 - 0.3, eave + 0.1, e * (W + 0.5)), (x1 + 0.3, eave + 0.1, e * (W + 0.5)), (x1 + 0.3, eave + rise + 0.45, 0), (x0 - 0.3, eave + rise + 0.45, 0))][:: e])
    # The flag over its front.
    k.box(trim, (1.0, 0.8, 1.0), (x0 + 3.0, y(eave + rise), 0))
    flown(k, (x0 + 3.0, y(eave + rise + 0.6), 0), 8.5, 4.2, 2.3, "stars", (0.5, 0.86), None, 0.09)
    return k.node("federal-hall", 6.0, 0.5, 12, True, True)


def wreath(k, m, F, s, v, r, d, n=16):
    """A ring of leaves carved on a wall."""
    for i in range(n):
        a, b = TAU * i / n, TAU * (i + 1.25) / n
        k.add(m, [F(s + math.cos(a) * r * 0.8, v + math.sin(a) * r * 0.8, d), F(s + math.cos(a) * r * 1.1, v + math.sin(a) * r * 1.1, d), F(s + math.cos(b) * r, v + math.sin(b) * r, d), F(s + math.cos((a + b) / 2) * r * 0.97, v + math.sin((a + b) / 2) * r * 0.97, d + r * 0.22)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], 60)


def washington_square_arch():
    # The Washington Square Arch of 1892, in white Tuckahoe marble: one round way through it nine metres wide, its vault all
    # coffers with a flower in each; shields and wreaths over the piers, winged figures flying either side of the arch, an eagle on
    # its keystone, a band of stars, a deep cornice, and words of Washington's over it to the square. On the side up Fifth Avenue
    # (+x) he stands twice: at war on the east pier, at peace on the west.
    k = Kit()
    stone, trim, deep, bronze = mat("wa_stone", 0xDDD7CA, 0.86), mat("wa_trim", 0xE7E2D6, 0.83), mat("wa_deep", 0xB5AEA0, 0.9), mat("wa_line", 0x6F6A60, 0.9)
    D, W, R, spring, band, top = 3.45, 9.4, 4.55, 9.9, 16.9, 23.4
    crown = spring + R
    for f in (1, -1):
        F = facing(f * D, 0, f, 0)
        pierce(k, stone, F, -W, W, y(0), y(band), 0, R, y(0), y(spring), "round", 0.35, None, 28)
        # The mouldings round the arch, a rope of small beads, its keystone and the eagle on it.
        for r0, r1, d in ((R, R + 0.35, 0.14), (R + 0.35, R + 0.95, 0.24)):
            arc = [math.pi * i / 28 for i in range(29)]
            k.grid(trim, [[F(-math.cos(a) * r, y(spring) + math.sin(a) * r, q) for a in arc] for r, q in ((r0, 0), (r0, d), (r1, d), (r1, 0))], False, 30)
        for i in range(43):
            a = math.pi * (i + 0.5) / 43
            k.ball(trim, 0.1, F(-math.cos(a) * (R + 0.62), y(spring) + math.sin(a) * (R + 0.62), 0.24), (1, 1, 1), 5, 3)
        k.box(trim, (0.95, 2.0, 0.95), (0, y(crown - 0.1), 0.4), F, 1.3)
        for q in (-1, 1):
            k.relief(trim, aside(F, 0, 0.5), min(q * 0.35, q * 1.9), max(q * 0.35, q * 1.9), y(crown + 0.7), y(crown + 1.95), 7, 5, lambda s, v: 0.1 + 0.3 * max(0.0, 1 - abs(abs(s) - 0.5) / 1.6) * (0.6 + 0.4 * math.sin(v * 9 + abs(s) * 5)))
        k.ball(trim, 0.42, F(0, y(crown + 1.3), 0.95), (0.8, 1.25, 0.8), 8, 6)
        k.ball(trim, 0.21, F(0, y(crown + 1.95), 1.15), (1, 1, 1.2), 7, 5)
        for q in (-1, 1):
            c, h = q * (R + W) / 2 + q * 0.0, (W - R) / 2
            # The pier's foot, its own band where the arch springs, the shield over it.
            for v0, v1, d in ((0, 1.5, 0.42), (1.5, 1.75, 0.3), (1.75, 1.95, 0.14)):
                k.box(trim, (2 * h + (0.2 if d > 0.2 else 0.05), v1 - v0, d), (c, y(v0), d / 2), F)
            k.cornice(trim, F, c - h, c + h, [(0, y(8.6)), (0.1, y(8.6)), (0.1, y(8.8)), (0.05, y(8.85)), (0.05, y(9.35)), (0.2, y(9.45)), (0.34, y(9.7)), (0.34, y(9.9)), (0, y(9.98))])
            for i in range(14):
                k.box(trim, (0.18, 0.34, 0.06), (c - h + 2 * h * (i + 0.5) / 14, y(8.93), 0.07), F)
            P, a = aside(F, c + q * 0.35, 0.02), 1.5
            for s0, s1, v0, v1 in ((-a, a, 10.4, 10.55), (-a, a, 14.75, 14.9), (-a, -a + 0.15, 10.4, 14.9), (a - 0.15, a, 10.4, 14.9)):
                k.box(trim, (s1 - s0, v1 - v0, 0.14), ((s0 + s1) / 2, y(v0), 0.05), P)
            flat(k, deep, P, -a + 0.15, a - 0.15, 10.55, 14.75, 0.0)
            wreath(k, trim, P, 0, y(12.7), 1.02, 0.03, 18)
            k.ball(trim, 0.62, P(0, y(12.7), 0.04), (1, 1.12, 0.45), 10, 6)
            for t in (-1, 1):                            # (Crossed swords behind it, ribbons under.)
                k.pipe(trim, [P(-t * 1.15, y(11.0), 0.08), P(t * 1.15, y(14.4), 0.08)], 0.085, 4, None, False)
                k.pipe(trim, [P(0, y(11.45), 0.1), P(t * 0.6, y(11.0), 0.12), P(t * 1.05, y(11.25), 0.08)], 0.09, 4, None, False)
            # A winged figure flying in the corner over the arch, a trumpet or a wreath held out.
            j = lambda s, v, d: F(q * s, y(v), d)  # noqa: E731, B023
            k.pipe(trim, [j(4.9, 13.0, 0.1), j(4.35, 13.9, 0.2), j(3.75, 14.75, 0.24), j(3.35, 15.3, 0.22)], [0.12, 0.3, 0.33, 0.2], 7)
            k.ball(trim, 0.24, j(3.1, 15.75, 0.24), (1, 1.1, 1), 7, 5)
            k.pipe(trim, [j(3.35, 15.35, 0.3), j(2.75, 15.4, 0.32), j(2.2, 15.75, 0.26)], [0.13, 0.1, 0.07], 5)
            for t in range(5):
                k.pipe(trim, [j(3.6, 15.1, 0.12), j(4.3 + t * 0.12, 15.9 - t * 0.34, 0.14), j(4.9 + t * 0.06, 16.4 - t * 0.62, 0.08)], [0.14, 0.13, 0.03], 4)
            k.pipe(trim, [j(4.6, 13.4, 0.14), j(5.1, 13.8, 0.12), j(5.35, 14.6, 0.08)], [0.16, 0.12, 0.03], 4)
        # The band of stars and Ws, the cornice, the upper storey with its panels.
        entablature(k, trim, F, -W, W, 16.0, 19.0, 0.18, 1.25, 0.62)
        for i in range(25):
            s = -W + 0.6 + (2 * W - 1.2) * i / 24
            if abs(s) < 1.7:
                continue
            if i % 2:
                k.poly(trim, *[F(s + math.cos(TAU * q / 10 + math.pi / 2) * (0.36 if q % 2 == 0 else 0.15), y(17.6) + math.sin(TAU * q / 10 + math.pi / 2) * (0.36 if q % 2 == 0 else 0.15), 0.27) for q in range(10)])
            else:
                wreath(k, trim, F, s, y(17.6), 0.34, 0.2, 8)
        U = aside(F, 0, -0.35)
        flat(k, stone, U, -W + 0.35, W - 0.35, 19.0, 22.5)
        k.cornice(trim, U, -W + 0.35, W - 0.35, [(0, y(19.0)), (0.3, y(19.0)), (0.3, y(19.5)), (0, y(19.7))])
        k.cornice(trim, U, -W + 0.35, W - 0.35, [(0, y(22.1)), (0.2, y(22.2)), (0.55, y(22.6)), (0.55, y(22.95)), (0.15, y(23.05)), (0.15, y(top)), (-0.6, y(top))])
        for a, b in ((-W + 0.9, -W + 3.5), (W - 3.5, W - 0.9)):
            for s0, s1, v0, v1 in ((a, b, 20.0, 20.12), (a, b, 21.78, 21.9), (a, a + 0.12, 20.0, 21.9), (b - 0.12, b, 20.0, 21.9)):
                k.box(trim, (s1 - s0, v1 - v0, 0.12), ((s0 + s1) / 2, y(v0), 0.04), U)
            wreath(k, trim, U, (a + b) / 2, y(20.95), 0.55, 0.03, 12)
            for t in (-1, 1):
                k.pipe(trim, [U((a + b) / 2 + t * 0.5, y(20.7), 0.05), U((a + b) / 2 + t * 0.85, y(20.45), 0.09), U((a + b) / 2 + t * 1.1, y(21.2), 0.05)], 0.09, 4, None, False)
        k.box(trim, (11.0, 0.12, 0.12), (0, y(20.0), 0.04), U)
        k.box(trim, (11.0, 0.12, 0.12), (0, y(21.78), 0.04), U)
        if f < 0:
            letters(k, bronze, U, "LET US RAISE A STANDARD TO WHICH THE WISE AND", 0, y(21.25), 0.34, 0.03, 10.4, 1)
            letters(k, bronze, U, "THE HONEST CAN REPAIR   THE EVENT IS IN THE HAND OF GOD", 0, y(20.75), 0.34, 0.03, 10.4, 1)
            letters(k, bronze, U, "WASHINGTON", 0, y(20.25), 0.34, 0.03, 3.2, 1)
        # Washington, twice, on the side to Fifth Avenue.
        if f > 0:
            for q in (-1, 1):
                c = q * (R + W) / 2
                k.box(trim, (3.0, 2.6, 1.3), (c, y(0), 0.65), F)
                k.box(trim, (3.3, 0.28, 1.55), (c, y(2.6), 0.7), F)
                k.box(trim, (1.7, 0.35, 1.1), (c, y(2.88), 0.65), F)
                flat(k, deep, F, c - 1.25, c + 1.25, 2.9, 8.2, 0.03)
                statue(k, trim, F(c, y(3.2), 0.85), 4.3, None, False, "cloak" if q > 0 else "stride", 1500)
                for t in (-1, 1):
                    statue(k, trim, F(c + t * 0.95, y(3.0), 0.2), 3.7, None, False, "veil" if t * q > 0 else "robe", 500)
    # Its ends, the vault, the ground under it.
    for q in (-1, 1):
        E = facing(0, q * W, 0, q)
        flat(k, stone, E, -D, D, 0, 19.0)
        entablature(k, trim, E, -D, D, 16.0, 19.0, 0.18, 1.25, 0.62)
        flat(k, stone, aside(E, 0, -0.35), -D + 0.35, D - 0.35, 19.0, 22.5)
        k.cornice(trim, aside(E, 0, -0.35), -D + 0.35, D - 0.35, [(0, y(22.1)), (0.2, y(22.2)), (0.55, y(22.6)), (0.55, y(22.95)), (0.15, y(23.05)), (0.15, y(top)), (-0.6, y(top))])
        for v0, v1, d in ((0, 1.5, 0.42), (1.5, 1.75, 0.3), (8.6, 8.8, 0.1), (9.45, 9.9, 0.3)):
            k.box(trim, (2 * D + 2 * d, v1 - v0, d), (0, y(v0), d / 2), E)
        I = facing(0, q * R, 0, -q)
        flat(k, stone, I, -D + 0.35, D - 0.35, 0, spring)
        for v0, v1, d in ((0, 1.5, 0.28), (1.5, 1.75, 0.2), (8.6, 8.8, 0.08), (9.45, 9.9, 0.24)):
            k.box(trim, (2 * D - 0.7, v1 - v0, d), (0, y(v0), d / 2), I)
    across, along = 6, 21
    depth = D - 0.35
    Q = lambda a, x, o=0.0: (x, y(spring) + math.sin(a) * (R + o), -math.cos(a) * (R + o))  # noqa: E731
    for i in range(along):
        a0, a1 = math.pi * i / along, math.pi * (i + 1) / along
        for j in range(across):
            b0, b1 = -depth + 2 * depth * j / across, -depth + 2 * depth * (j + 1) / across
            e, h = 0.17, 0.17
            outer = [Q(a0, b0), Q(a0, b1), Q(a1, b1), Q(a1, b0)]
            t = (a1 - a0) * e
            inner = [Q(a0 + t, b0 + h, 0), Q(a0 + t, b1 - h, 0), Q(a1 - t, b1 - h, 0), Q(a1 - t, b0 + h, 0)]
            back = [Q(a0 + t * 1.5, b0 + h * 1.4, 0.24), Q(a0 + t * 1.5, b1 - h * 1.4, 0.24), Q(a1 - t * 1.5, b1 - h * 1.4, 0.24), Q(a1 - t * 1.5, b0 + h * 1.4, 0.24)]
            k.add(trim, outer + inner, [(p, (p + 1) % 4, (p + 1) % 4 + 4, p + 4) for p in range(4)], 10)
            k.add(stone, inner + back, [(p, (p + 1) % 4, (p + 1) % 4 + 4, p + 4) for p in range(4)], 10)
            k.poly(deep, *back)
            am, bm = (a0 + a1) / 2, (b0 + b1) / 2
            k.add(trim, [Q(am + math.cos(TAU * p / 6) * 0.036, bm + math.sin(TAU * p / 6) * 0.17, 0.22) for p in range(6)] + [Q(am, bm, 0.1)], [(p, (p + 1) % 6, 6) for p in range(6)], 60)
    k.poly(deep, *[(a * (D - 0.95), y(top), b * (W - 0.95)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    return k.node("washington-square-arch", 6.0, 0.5, 12, True, True)


def new_york_city_hall():
    # City Hall of 1812, white limestone on a brown foot, French above and Georgian below: two wings standing forward, a porch of
    # slim Ionic columns over a broad flight of steps between them, round-headed windows and flat pilasters, an attic over the
    # middle, balustrades along every edge, and a domed cupola with Justice on it. Its front, over the park, looks along -x.
    k = Kit()
    stone, trim, brown = mat("ch_stone", 0xE6E1D4, 0.84), mat("ch_trim", 0xEFEBE0, 0.8), mat("ch_brown", 0x8A6A58, 0.92)
    glass, bars, roof = mat("ch_glass", 0x2E383F, 0.16, 0.3), mat("ch_bars", 0xE8E5DC, 0.7), mat("ch_roof", 0x7F8A88, 0.75)
    dome_, step, door, iron = mat("ch_dome", 0xD3D3CB, 0.7), mat("ch_step", 0x9B8070, 0.92), mat("ch_door", 0x4B3A2C, 0.6), mat("ch_iron", 0x22282A, 0.6, 0.4)
    foot, sill2, eave, para = 1.9, 7.3, 13.0, 14.5
    C = 2.0                                                          # (The middle, along z.)

    def run(F, s0, s1, n, round2=False, plain=False):
        """A stretch of wall: a foot, round-headed windows, a second row above, flat pilasters between."""
        w = (s1 - s0) / n
        pilaster = lambda s: [k.box(trim, (0.5, h, 0.16), (s, y(v), 0.08), F) or k.box(trim, (0.66, 0.35, 0.24), (s, y(v + h - 0.35), 0.1), F) for v, h in ((foot + 0.3, 4.1), (sill2 + 0.5, 4.3))]  # noqa: E731
        for i in range(n):
            c = s0 + w * (i + 0.5)
            a, b = c - w / 2, c + w / 2
            half = min(0.82, w * 0.27)
            k.poly(brown, F(a, y(-1), 0.1), F(b, y(-1), 0.1), F(b, y(foot), 0.1), F(a, y(foot), 0.1))
            if not plain:
                pierce(k, brown, F, c - half - 0.2, c + half + 0.2, y(0.3), y(1.6), c, half * 0.8, y(0.55), y(1.35), "square", 0.2, glass, 4, None, 0.12)
            pierce(k, stone, F, a, b, y(foot), y(sill2 - 0.6), c, half, y(foot + 0.9), y(foot + 2.7), "round", 0.35, glass, 10, (trim, 0.24, 0.1))
            k.box(trim, (0.36, 0.55, 0.3), (c, y(foot + 2.7 + half - 0.05), 0.1), F, 1.25)
            if round2:
                pierce(k, stone, F, a, b, y(sill2 - 0.6), y(eave - 0.6), c, half * 1.15, y(sill2 + 0.45), y(sill2 + 3.4), "round", 0.35, glass, 10, (trim, 0.24, 0.1))
            else:
                pierce(k, stone, F, a, b, y(sill2 - 0.6), y(eave - 0.6), c, half, y(sill2 + 0.55), y(sill2 + 3.2), "square", 0.35, glass, 4, (trim, 0.2, 0.1))
                k.box(trim, (2 * half + 0.8, 0.2, 0.4), (c, y(sill2 + 3.55), 0.2), F)
                k.pipe(trim, [F(c - half, y(sill2 + 4.5), 0.05), F(c, y(sill2 + 4.1), 0.12), F(c + half, y(sill2 + 4.5), 0.05)], 0.1, 4, None, False)
            for v0, v1 in ((foot + 0.9, foot + 2.7 + half * 0.9), (sill2 + 0.5, sill2 + 3.3)):
                k.box(bars, (0.07, v1 - v0, 0.06), (c, y(v0), -0.29), F)
                for q in range(1, 4):
                    k.box(bars, (2 * half, 0.06, 0.06), (c, y(mix(v0, v1, q / 4)), -0.29), F)
        for i in range(n + 1):
            pilaster(min(s1 - 0.27, max(s0 + 0.27, s0 + w * i)))
        k.cornice(trim, F, s0, s1, [(0, y(foot - 0.1)), (0.2, y(foot - 0.1)), (0.2, y(foot + 0.12)), (0, y(foot + 0.25))])
        k.cornice(trim, F, s0, s1, [(0, y(6.4)), (0.18, y(6.45)), (0.18, y(6.7)), (0.32, y(6.85)), (0.32, y(7.05)), (0, y(7.2))])
        entablature(k, trim, F, s0, s1, eave - 1.0, eave + 0.2, 0.12, 0.62, 0.55)
        if s1 - s0 > 1.5:
            railing(k, trim, F, s0, s1, y(eave + 0.2), para - eave - 0.2, 0.9, w * (2 if n > 3 else 1), -0.1)

    wall = -13.0
    left, right, near, back = -31.3, 35.3, -20.1, 13.35
    # The front, wing to wing ( along a wall facing -x, s runs as z does the other way about ).
    G = facing(wall, 0, -1, 0)
    S = lambda z: G.t[1] * z  # noqa: E731
    span = lambda F, z0, z1: sorted((S(z0), S(z1)))  # noqa: E731
    run(G, *span(G, -18.6, C - 9.6), 3)
    run(G, *span(G, C + 9.6, 22.5), 3)
    N = facing(near, 0, -1, 0)
    run(N, *span(N, left, -18.6), 3)
    run(N, *span(N, 22.5, right), 3)
    for z, q in ((-18.6, 1), (22.5, -1)):
        F = facing((wall + near) / 2, z, 0, q)
        run(F, -(wall - near) / 2, (wall - near) / 2, 2)
    for z, q in ((left, -1), (right, 1)):
        F = facing((back + near) / 2, z, 0, q)
        run(F, -(back - near) / 2, (back - near) / 2, 9)
    B = facing(back, 0, 1, 0)
    run(B, *sorted((B.t[1] * left, B.t[1] * right)), 17, False, True)
    # The middle, standing a little forward: five tall round-headed windows over the porch, an attic over them.
    M = aside(aside(G, S(C)), 0, 0.7)
    h = 9.6
    for i in range(5):
        c = (i - 2) * 3.35
        a, b = (-h if i == 0 else c - 1.675), (h if i == 4 else c + 1.675)
        pierce(k, stone, M, a, b, y(foot), y(sill2 - 0.6), c, 0.95, y(foot), y(foot + 2.8), "round", 0.4, glass, 12, (trim, 0.24, 0.1))
        k.box(door, (1.8, 2.7, 0.1), (c, y(foot), -0.32), M)
        for s in (-0.45, 0.45):
            k.poly(glass, *[M(c + s + a_ * 0.32, y(foot + v), -0.26) for a_, v in ((1, 0.9), (-1, 0.9), (-1, 2.4), (1, 2.4))])
        pierce(k, stone, M, a, b, y(sill2 - 0.6), y(eave - 0.6), c, 1.02, y(sill2 + 0.4), y(sill2 + 3.3), "round", 0.4, glass, 12, (trim, 0.26, 0.12))
        for v0, v1 in ((sill2 + 0.4, sill2 + 4.2),):
            k.box(bars, (0.08, v1 - v0, 0.06), (c, y(v0), -0.33), M)
            for q in range(1, 5):
                k.box(bars, (2.0, 0.06, 0.06), (c, y(mix(v0, v1, q / 5.4)), -0.33), M)
    for s in (-h + 0.35, -7.6, -5.02, -1.675, 1.675, 5.02, 7.6, h - 0.35):
        k.box(trim, (0.55, eave - 1.0 - sill2, 0.22), (s, y(sill2), 0.1), M)
        k.box(trim, (0.75, 0.4, 0.32), (s, y(eave - 1.4), 0.12), M)
    entablature(k, trim, M, -h, h, eave - 1.0, eave + 0.2, 0.2, 0.7, 0.55)
    for e in (-1, 1):
        flat(k, stone, facing(wall - 0.35, C + e * h, 0, e), -0.4, 0.4, 0, eave)
    top = 18.6
    x0, x1 = wall - 0.3, 12.6
    for F, w, n in ((aside(M, 0, -0.4), h - 0.3, 5), (facing(x1, C, 1, 0), h - 0.3, 5), (facing((x0 + x1) / 2, C + h - 0.3, 0, 1), (x1 - x0) / 2, 6), (facing((x0 + x1) / 2, C - h + 0.3, 0, -1), (x1 - x0) / 2, 6)):
        q = 2 * w / n
        for i in range(n):
            c = -w + q * (i + 0.5)
            pierce(k, stone, F, c - q / 2, c + q / 2, y(eave), y(top - 0.7), c, 0.72, y(15.2), y(16.9), "square", 0.3, glass, 4, (trim, 0.22, 0.1))
            k.box(bars, (0.06, 1.7, 0.05), (c, y(15.2), -0.24), F)
            k.box(bars, (1.44, 0.06, 0.05), (c, y(16.05), -0.24), F)
        for i in range(n + 1):
            k.box(trim, (0.5, top - 0.7 - eave - 0.6, 0.14), (min(w - 0.25, max(-w + 0.25, -w + q * i)), y(eave + 0.6), 0.06), F)
        entablature(k, trim, F, -w, w, top - 0.9, top, 0.1, 0.5, 0.5)
        railing(k, trim, F, -w, w, y(top), 1.0, 0.9, q, -0.1)
    # The roofs behind the balustrades.
    for a, b, c, d, v in ((x0, x1, C - h + 0.4, C + h - 0.4, top), (wall, back, left, right, eave), (near, wall, left, -18.6, eave), (near, wall, 22.5, right, eave)):
        k.poly(roof, (a, y(v), c), (a, y(v), d), (b, y(v), d), (b, y(v), c))
    for z0, z1 in ((left, C - h), (C + h, right)):
        a, b, c, d = wall + 0.6, back - 0.8, z0 + 0.8, z1 - 0.8
        t = 5.0
        k.grid(roof, [[(a, y(eave + 0.1), c), (b, y(eave + 0.1), c), (b, y(eave + 0.1), d), (a, y(eave + 0.1), d)], [(a + t, y(eave + 2.4), c + t), (b - t, y(eave + 2.4), c + t), (b - t, y(eave + 2.4), d - t), (a + t, y(eave + 2.4), d - t)]], True, 20)
        k.poly(roof, (a + t, y(eave + 2.4), c + t), (a + t, y(eave + 2.4), d - t), (b - t, y(eave + 2.4), d - t), (b - t, y(eave + 2.4), c + t))
    for z in (C - h - 2.6, C + h + 2.6):                             # (Brick chimneys.)
        k.box(brown, (2.4, 4.6, 1.4), (-2.0, y(eave + 1.0), z))
        k.box(trim, (2.8, 0.35, 1.8), (-2.0, y(eave + 5.6), z))

    # The porch: Ionic columns, a pair at each end and in the middle single ones, a balustrade over them, steps all its width.
    deep_ = 4.3
    P = aside(M, 0, deep_)
    k.box(step, (2 * h + 0.6, foot, deep_), (0, y(0), deep_ / 2), M)
    k.box(trim, (2 * h + 0.8, 0.16, deep_ + 0.2), (0, y(foot - 0.14), deep_ / 2), M)
    many = 11
    for i in range(many):
        k.box(step, (2 * h + 1.6 + i * 0.1, foot / many, 0.4 * (many - i)), (0, y(foot / many * i), deep_ + 0.2 * (many - i)), M)
    for s in (-h + 0.45, -h + 1.75, -5.02, -1.675, 1.675, 5.02, h - 1.75, h - 0.45):
        ionic(k, trim, aside(P, s, -0.5), y(foot), y(6.5), 0.36, 12)
        if abs(s) > 6:
            ionic(k, trim, aside(P, s, -3.6), y(foot), y(6.5), 0.36, 10)
    entablature(k, trim, P, -h, h, 6.5, 7.5, 0.0, 0.55, 0.5)
    for e in (-1, 1):
        entablature(k, trim, facing(wall - 0.7 - deep_ / 2, C + e * h, 0, e), -deep_ / 2, deep_ / 2, 6.5, 7.5, 0.0, 0.55, 0.5)
        railing(k, trim, facing(wall - 0.7 - deep_ / 2, C + e * h, 0, e), -deep_ / 2, deep_ / 2, y(7.5), 1.0, 0.42, 2.2, -0.2)
        k.pipe(iron, [P(e * 3.4, y(foot + 0.9), 0), P(e * 3.4, y(0.9), 4.4)], 0.04, 5)
    k.poly(trim, *[M(s, y(6.5), d) for s, d in ((-h, 0), (h, 0), (h, deep_), (-h, deep_))])
    k.poly(roof, *[M(s, y(7.5), d) for s, d in ((-h, deep_), (h, deep_), (h, 0), (-h, 0))])
    railing(k, trim, P, -h, h, y(7.5), 1.0, 0.42, 3.35, -0.2)

    # The cupola: a square foot, a round room of tall openings between paired columns, a clock, a ribbed dome, Justice.
    cx, cz = -3.6, C
    k.box(stone, (8.0, 2.6, 8.0), (cx, y(top), cz))
    k.box(trim, (8.6, 0.4, 8.6), (cx, y(top + 2.6), cz))
    v0 = top + 3.0
    k.turned(stone, [(3.7, y(v0)), (3.7, y(v0 + 0.9)), (3.45, y(v0 + 1.0))], 24, (cx, 0, cz), angle=30)
    for i in range(8):
        t = TAU * i / 8
        r = 3.1
        h8 = r * math.tan(math.pi / 8)
        F = facing(cx + math.cos(t) * r, cz + math.sin(t) * r, math.cos(t), math.sin(t))
        pierce(k, stone, F, -h8, h8, y(v0 + 0.9), y(v0 + 5.6), 0, 0.68, y(v0 + 1.4), y(v0 + 3.9), "round", 0.4, glass, 8, (trim, 0.18, 0.1))
        k.box(bars, (0.06, 3.0, 0.05), (0, y(v0 + 1.4), -0.32), F)
        for q in (1, 2, 3):
            k.box(bars, (1.3, 0.05, 0.05), (0, y(v0 + 1.4 + q * 0.72), -0.32), F)
        t += math.pi / 8
        for o in (-0.13, 0.13):
            k.turned(trim, [(0.28, y(v0 + 0.95)), (0.23, y(v0 + 1.15)), (0.2, y(v0 + 5.1)), (0.33, y(v0 + 5.5)), (0.33, y(v0 + 5.6))], 8, (cx + math.cos(t + o) * 3.62, 0, cz + math.sin(t + o) * 3.62), angle=40)
    v1 = v0 + 5.6
    k.turned(trim, [(3.5, y(v1)), (3.95, y(v1)), (3.95, y(v1 + 0.5)), (4.3, y(v1 + 0.7)), (4.3, y(v1 + 0.95)), (3.2, y(v1 + 1.1)), (3.2, y(v1 + 2.6)), (3.5, y(v1 + 2.75)), (3.5, y(v1 + 2.95)), (3.0, y(v1 + 3.1))], 24, (cx, 0, cz), angle=30)
    for i in range(4):
        t = TAU * i / 4
        F = facing(cx + math.cos(t) * 3.2, cz + math.sin(t) * 3.2, math.cos(t), math.sin(t))
        k.poly(trim, *[F(math.cos(TAU * j / 16) * 0.82, y(v1 + 1.85) + math.sin(TAU * j / 16) * 0.82, 0.1) for j in range(16)])
        k.poly(glass, *[F(math.cos(TAU * j / 16) * 0.64, y(v1 + 1.85) + math.sin(TAU * j / 16) * 0.64, 0.12) for j in range(16)])
        for a, b in ((0.5, 0.05), (0.38, 1.9)):
            k.poly(trim, *[F(math.sin(b) * p + math.cos(b) * o, y(v1 + 1.85) + math.cos(b) * p - math.sin(b) * o, 0.15) for p, o in ((-0.08, -0.03), (-0.08, 0.03), (a, 0.02), (a, -0.02))])
    v2 = v1 + 3.1
    n = 32
    k.grid(dome_, [[(cx + math.cos(TAU * j / n) * 3.0 * math.cos(q) * (1.03 if j % 4 == 0 else 1.0), y(v2 + 2.5 * math.sin(q)), cz + math.sin(TAU * j / n) * 3.0 * math.cos(q) * (1.03 if j % 4 == 0 else 1.0)) for j in range(n)] for q in (0, 0.3, 0.6, 0.9, 1.15, 1.32)], True, 30)
    k.turned(trim, [(0.8, y(v2 + 2.3)), (0.95, y(v2 + 2.5)), (0.62, y(v2 + 2.7)), (0.6, y(v2 + 3.5)), (0.85, y(v2 + 3.65)), (0.7, y(v2 + 3.85)), (0, y(v2 + 3.9))], 12, (cx, 0, cz), angle=40)
    J = facing(cx, cz, -1, 0)
    statue(k, trim, J(0, y(v2 + 3.85), 0), 3.0, None, False, "bless", 900)
    k.pipe(iron, [J(0.62, y(v2 + 6.2), 0.4), J(0.62, y(v2 + 6.75), 0.4)], 0.03, 4)
    for e in (-1, 1):
        k.pipe(iron, [J(0.62, y(v2 + 6.7), 0.4), J(0.62 + e * 0.4, y(v2 + 6.66), 0.4), J(0.62 + e * 0.4, y(v2 + 6.2), 0.4)], 0.02, 4)
        k.turned(iron, [(0.02, y(v2 + 6.12)), (0.15, y(v2 + 6.2))], 8, J(0.62 + e * 0.4, 0, 0.4), angle=40)
    # Three flags: the middle one on the roof, two on poles in front.
    flown(k, (-9.0, y(top), C + 6.4), 9.0, 3.0, 1.8, "stars", (0.6, 0.8), None, 0.07)
    flown(k, (-9.0, y(top), C - 6.4), 9.0, 3.0, 1.8, "blue", (0.6, 0.8), None, 0.07)
    # The lamps with their open iron feet, either side of the steps.
    for e in (-1, 1):
        x, z = -26.5, C + e * 11.5
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            k.pipe(iron, [(x + a * 0.42, y(0), z + b * 0.42), (x + a * 0.2, y(1.6), z + b * 0.2), (x + a * 0.1, y(3.0), z + b * 0.1)], 0.05, 4)
        for v, r in ((0.5, 0.36), (1.1, 0.28), (1.7, 0.19), (2.4, 0.14)):
            k.turned(iron, [(r * 1.3, y(v)), (r * 1.3, y(v + 0.06))], 4, (x, 0, z), turn=math.pi / 4)
        k.turned(iron, [(0.2, y(3.0)), (0.45, y(3.15)), (0.45, y(3.22))], 6, (x, 0, z), angle=30)
        k.turned(mat("ch_lamp", 0xF3E4B8, 0.4), [(0.3, y(3.22)), (0.42, y(4.0))], 6, (x, 0, z), angle=30)
        k.turned(iron, [(0.52, y(4.0)), (0.2, y(4.4)), (0.05, y(4.75))], 6, (x, 0, z), angle=30)
    return k.node("new-york-city-hall", 6.0, 0.5, 12, True, True)
