"""Zagreb for City Drive, as europe.py: St Mark's church under its tiled coats of arms, the National Theatre, the cathedral, the Art Pavilion.
  python europe_zagreb.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bucharest import edges, mirrored  # noqa: E402
from europe_flanders import crocket, cube, lancet, ogive, wall  # noqa: E402
from europe_frankfurt import pitched, quoins  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto  # noqa: E402
from europe_north import fence, spike  # noqa: E402
from europe_strasbourg import peak  # noqa: E402
from europe_turin import flatcol, order, teeth_row  # noqa: E402
from europe_vienna import brow, round_pane, urn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail, rose, statue  # noqa: E402


# ------------------------------------------------------------------------ St Mark's
def tiles():
    """The roof's glazed tiles: w white, r red, b blue, o ochre, k black, g green, n brown."""
    return dict(w=mat("zm_white", 0xE6E2D8, 0.5), r=mat("zm_red", 0xA8392A, 0.5), b=mat("zm_blue", 0x5D8BBE, 0.5), o=mat("zm_ochre", 0xD19A35, 0.5),
                k=mat("zm_black", 0x2B2B31, 0.5), g=mat("zm_green", 0x3F6B52, 0.55), n=mat("zm_brown", 0x5A302B, 0.55))


def field(i, j):
    """Dashes of three tiles, red, white, blue, white, each row a step further along."""
    return "rrrwwwbbbwww"[(i + j * 2) % 12]


def zagreb_arms(p, q):
    """The city's: a white castle of three towers on red, a hill under it. p across, q down, 0 to 1."""
    if q < 0.56:
        if (p - 0.1) ** 2 + ((q - 0.09) * 1.5) ** 2 < 0.004 and (p - 0.125) ** 2 + ((q - 0.08) * 1.5) ** 2 > 0.003 or abs(p - 0.9) + abs(q - 0.09) * 1.3 < 0.065:
            return "w"
        for c, top in ((0.24, 0.2), (0.5, 0.12), (0.76, 0.2)):
            if abs(p - c) < 0.1 and q > top + (0.045 if abs(abs(p - c) - 0.05) < 0.025 else 0):
                return "n" if abs(p - c) < 0.03 and top + 0.12 < q < top + 0.2 else "w"
        if 0.12 < p < 0.88 and q > 0.36 + (0.04 if int(p * 26) % 4 < 2 else 0):
            return "n" if min(abs(p - 0.37), abs(p - 0.63)) < 0.035 and q > 0.44 else "w"
        return "r"
    if q < 0.72:
        return "n" if q > 0.57 + 0.05 * abs((p * 6) % 2 - 1) else "w"
    return "n" if abs(p - 0.5) < 0.09 * (1 + (q - 0.86) * 4) and q > 0.86 else "w"


def triune_arms(p, q):
    """The three kingdoms': Croatia's chequers, Dalmatia's three heads, Slavonia's marten between two rivers."""
    if q < 0.42:
        if p < 0.5:
            return "r" if (int(p * 10) + int(q / 0.42 * 5)) % 2 == 0 else "w"
        for c, d in ((0.63, 0.12), (0.87, 0.12), (0.75, 0.28)):
            if ((p - c) / 0.085) ** 2 + ((q - d) / 0.065) ** 2 < 1:
                return "o" if q < d - 0.02 else "n"
        return "b"
    if q < 0.55:
        return "o" if abs(p - 0.5) + abs(q - 0.485) * 1.2 < 0.06 else "b"
    if q < 0.6 or 0.77 < q < 0.82:
        return "w"
    if q < 0.77:
        return "n" if 0.22 < p < 0.8 and abs(q - 0.68 - 0.02 * math.sin(p * 14)) < 0.03 else "r"
    return "b"


def raster(k, m, P, cols, rows, pick):
    """A roof slope laid with tiles: runs of one colour along each row. P( u, v ) a spot on it, 0 to 1 each way."""
    for j in range(rows):
        i = 0
        while i < cols:
            c, a = pick(i, j), i
            while i < cols and pick(i, j) == c:
                i += 1
            k.poly(m[c], P(a / cols, (j + 1) / rows), P(i / cols, (j + 1) / rows), P(i / cols, j / rows), P(a / cols, j / rows))


def marko():
    # heading 187: x to the south, the side with the great door on the square; z to the west, away from the chancel.
    k = Kit()
    m = tiles()
    white, stone, trim, dark = mat("zm_wall", 0xEFE8DA, 0.95), mat("zm_stone", 0xD3C3A6, 0.95), mat("zm_trim", 0xDCD0B8, 0.94), mat("zm_glass", 0x2A2D33, 0.35, 0.2)
    lead, rust, wood, gold = mat("zm_lead", 0x33433D, 0.65, 0.2), mat("zm_rust", 0x7E4A39, 0.92), mat("zm_wood", 0x5B3A2A, 0.85), mat("zm_gold", 0xD2A03E, 0.4, 0.5)
    joint = mat("zm_joint", 0x8D8577, 0.95)
    # ---- the nave: its south wall on the square, its two gables standing clear of the roof.
    X0, X1, Z0, Z1, E, R = -5.0, 13.0, -7.2, 18.8, 10.3, 24.6
    mid = (X0 + X1) / 2
    for _, F, half in onto(X0, X1, Z0, Z1):
        wall(k, white, F, -half, half, 0, E, 0, 3)
        wall(k, stone, F, -half - 0.1, half + 0.1, 0, 0.9, 0.14, 4)
        ledge(k, trim, F, -half - 0.1, half + 0.1, 0.85, 0.2, 0, 0.26)
        ledge(k, trim, F, -half, half, 3.6, 0.16, 0, 0.14)
        ledge(k, trim, F, -half - 0.2, half + 0.2, E - 0.5, 0.45, 0, 0.4)
    for z, n in ((Z0, -1), (Z1, 1)):
        F = facing(mid, z, 0, n)
        k.grid(white, [[F(e * mix(9.0, 0.02, j / 6), mix(E, R + 0.1, j / 6), 0) for e in (-1, -0.5, 0, 0.5, 1)] for j in range(7)], angle=20)
        G = facing(mid, z - n * 0.75, 0, n)
        k.grid(white, [[G(e * mix(9.0, 0.02, j / 3), mix(E, R + 0.1, j / 3), 0) for e in (-1, 1)] for j in range(4)], angle=20)
        # (The coping up both sides, a finial on top.)
        for e in (-1, 1):
            a, b = F(e * 9.5, E - 0.1, 0.12), F(0, R + 0.75, 0.12)
            c, d = F(e * 9.5, E - 0.1, -0.9), F(0, R + 0.75, -0.9)
            low = lambda p: (p[0], p[1] - 0.55, p[2])  # noqa: E731
            k.grid(trim, [[low(a), low(b)], [a, b], [c, d], [low(c), low(d)]], angle=20)
        k.box(trim, (0.5, 0.9, 0.5), (mid, R + 0.5, z - n * 0.4))
        k.box(trim, (0.9, 0.5, 0.9), (mid, R + 1.4, z - n * 0.4), taper=0.2)
        k.pipe(lead, [(mid, R + 1.6, z - n * 0.4), (mid, R + 3.0, z - n * 0.4)], 0.05, 4)
    a0, a1 = Z1 - 0.8, Z0 + 0.8
    L = a0 - a1
    S = lambda u, v: (mix(mid, X1 + 0.7, v), mix(R, E - 0.1, v), a0 - u * L)  # noqa: E731
    N = lambda u, v: (mix(mid, X0 - 0.7, v), mix(R, E - 0.1, v), a1 + u * L)  # noqa: E731
    COLS, ROWS = 112, 74
    shields = ((21, 11, triune_arms), (66, 11, zagreb_arms))
    WIDE, TALL = 26, 39

    def south(i, j):
        for left, top, arms in shields:
            p, q = (i + 0.5 - left) / WIDE, (j + 0.5 - top) / TALL
            edge = 0.5 if q < 0.6 else 0.5 * math.sqrt(max(0.0, 1 - ((q - 0.6) / 0.4) ** 2))
            if 0 <= q <= 1 and abs(p - 0.5) < edge:
                near = abs(p - 0.5) > edge - 0.045 or q < 0.03 or q > 0.97
                return "k" if near else arms(p, q)
        return border(i, j)

    def border(i, j):
        if j < 5:
            return "k" if j in (0, 4) else "o" if (i + (j if (i // 4) % 2 else -j)) % 4 < 2 else "w" if j == 2 else "k"
        if j < 51:
            return field(i, j)
        if j in (51, 53, 67, 69):
            return "o" if i % 3 else "k"
        if j in (52, 68):
            return "k"
        if j < 67:
            d = abs((i % 14) - 6.5) / 7 + abs(j - 60) / 7.5
            return "o" if d < 0.22 else "b" if d < 0.5 else "w" if d < 0.74 else "k" if d < 0.95 else "r" if d < 1.12 else "o" if d < 1.3 else "g"
        return "g" if j % 2 else "w" if i % 5 == 0 else "k"

    raster(k, m, S, COLS, ROWS, south)
    raster(k, m, N, 56, 37, lambda i, j: field(i, j) if 2 < j < 30 else "k" if j % 2 else "o")
    k.box(m["o"], (0.36, 0.3, L), (mid, R - 0.1, (a0 + a1) / 2))
    k.box(m["k"], (0.3, 0.16, L), (X1 + 0.72, E - 0.25, (a0 + a1) / 2))
    # (Small black dormers low on it.)
    for z in (15.6, 11.6, 0.8, -4.0):
        k.add(m["k"], [(X1 - 0.75, 12.0, z - 0.6), (X1 - 0.75, 12.0, z + 0.6), (X1 - 0.75, 13.5, z), (X1 - 2.4, 13.5, z), (X1 - 1.7, 12.0, z - 0.6), (X1 - 1.7, 12.0, z + 0.6)], [(0, 1, 2), (0, 2, 3, 4), (1, 5, 3, 2)], 20)
    F = facing(X1, 0, 1, 0)
    for z in (13.6, -2.2):
        lancet(k, trim, dark, F, z, 3.9, 8.6, 1.15, 0.08, 0.26, 2)
        for q in (-0.55, 0.55):
            k.poly(trim, *disc(F, 0.2, 0.16, z + q * 0.7, 7.6, 6))
        for e in (-1, 1):
            quoins(k, stone, F, z + e * 1.45, 3.9, 7.4, e, 0.5, 0.5, 0.05)
    for z in (Z1 - 0.2, 8.9, Z0 + 0.6):
        # Buttresses with sloped heads.
        for y0, y1, d in ((0, 4.6, 1.5), (4.6, 8.4, 0.9)):
            k.box(white if y0 else stone, (1.3, y1 - y0, d), (z, y0, d / 2), F)
            k.grid(trim, [[F(z - 0.7, y1, d + 0.05), F(z + 0.7, y1, d + 0.05)], [F(z - 0.7, y1 + d * 0.8, 0), F(z + 0.7, y1 + d * 0.8, 0)]])
    # ---- the porch: a tall pointed recess full of saints, a gable, a little roof running back into the great one.
    zp, H = 5.4, 2.95
    XP = 14.5
    F = facing(XP, zp, 1, 0)
    k.box(stone, (H * 2, 0.55, 2.0), (0, 0, 0.6), F)
    k.box(trim, (H * 2 - 1.2, 0.3, 3.2), (0, 0, 0.6), F)
    arch = ogive(lambda s, y, d: (s, y), 0, 0, 9.3, 2.05, 0, 8, 1.1)
    # The wall round the opening, cut to its curve.
    left, right = arch[: len(arch) // 2 + 1], arch[len(arch) // 2:]
    for side, e in ((left, -1), (right[::-1], 1)):
        k.grid(stone, [[F(e * H, y, 0), F(s, y, 0)] for s, y in side], angle=20)
    k.grid(white, [[F(-H, 9.3, 0), F(0, 9.3, 0), F(H, 9.3, 0)], [F(-H, 11.4, 0), F(0, 11.4, 0), F(H, 11.4, 0)], [F(-0.05, 17.3, 0), F(0, 17.3, 0), F(0.05, 17.3, 0)]], angle=20)
    for z in (-1, 1):
        k.grid(white, [[F(z * H, y, 0), F(z * H, y, -2.2)] for y in (0, 3, 6, 9, 11.4)], angle=20)
        a, b = F(z * (H + 0.45), 11.0, 0.15), F(0, 17.7, 0.15)
        c, d = F(z * (H + 0.45), 11.0, -0.35), F(0, 17.7, -0.35)
        k.grid(trim, [[(a[0], a[1] - 0.5, a[2]), (b[0], b[1] - 0.8, b[2])], [a, b], [c, d]], angle=20)
        k.poly(m["n"], F(z * (H + 0.3), 11.1, -0.3), F(0, 17.4, -0.3), F(0, 17.4, -6.2), F(z * (H + 0.3), 11.1, -2.4))
        k.box(trim, (0.5, 1.3, 0.5), (z * (H + 0.3), 11.0, 0), F, 0.3)
    k.box(trim, (0.35, 1.6, 0.35), (0, 17.4, 0), F, 0.3)
    lancet(k, trim, dark, F, 0, 11.9, 14.7, 0.5, 0.06, 0.3, 1)
    # (The recess: three orders stepping in, the saints' niches, the door.)
    for q, (d0, d1, w) in enumerate(((0.0, -0.6, 2.05), (-0.6, -1.1, 1.75), (-1.1, -1.5, 1.45))):
        ring = ogive(F, 0, 0.5, 9.3 - q * 0.45, w, d0, 8, 1.1)
        back = ogive(F, 0, 0.5, 9.3 - q * 0.45, w, d1, 8, 1.1)
        k.grid(stone if q != 1 else rust, [ring, back], angle=30)
        inner = ogive(F, 0, 0.5, 9.3 - (q + 1) * 0.45, w - 0.3, d1, 8, 1.1)
        k.grid(trim if q != 1 else rust, [back, inner], angle=30)
    k.poly(rust, *ogive(F, 0, 0.5, 7.95, 1.15, -1.5, 8, 1.1))
    arched(k, wood, F, 0, 0.6, 4.0, 1.0, -1.42, 8)
    hoop(k, trim, F, 0, 3.0, 1.02, 0.22, -1.45, -1.3, 10)
    for y, row in ((4.6, (-0.75, -0.25, 0.25, 0.75)), (5.9, (-0.5, 0.0, 0.5)), (7.0, (0,))):
        for s in row:
            statue(k, stone, F(s, y, -1.3), 1.0, 0, triangles=70)
            k.box(trim, (0.42, 0.12, 0.3), (s, y - 0.12, -1.35), F)
    for e in (-1, 1):
        for y in (2.2, 4.0, 5.8):
            statue(k, rust, F(e * 1.62, y, -0.75), 1.1, 0, triangles=70)
    # ---- the chancel, taller in its walls, five sides of an octagon to the east; the little chapel in the corner.
    c0, half = 3.8, 4.7
    pts = [(c0 + half, Z0 + 0.4), (c0 + half, -15.4), (c0 + half * 0.45, -19.3), (c0 - half * 0.45, -19.3), (c0 - half, -15.4), (c0 - half, Z0 + 0.4)]
    EC, RC = 13.4, 19.6

    def side(a, b):
        nx, nz = -(b[1] - a[1]), b[0] - a[0]
        l = math.hypot(nx, nz)
        nx, nz = nx / l, nz / l
        if nx * ((a[0] + b[0]) / 2 - c0) + nz * ((a[1] + b[1]) / 2 + 13) < 0:
            nx, nz = -nx, -nz
        return facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz), l / 2

    for q, (a, b) in enumerate(zip(pts, pts[1:])):
        F, h = side(a, b)
        wall(k, white, F, -h, h, 0, EC, 0, 3)
        wall(k, stone, F, -h - 0.1, h + 0.1, 0, 1.0, 0.12, 4)
        ledge(k, trim, F, -h - 0.15, h + 0.15, EC - 0.45, 0.45, 0, 0.4)
        ledge(k, trim, F, -h, h, 3.4, 0.16, 0, 0.14)
        for s in ((-2.2, 2.2) if h > 3.5 else (0,)):
            lancet(k, trim, dark, F, s, 4.2, 11.2, 0.8, 0.06, 0.3, 2)
            for e in (-1, 1):
                k.poly(dark, F(s + e * 1.6 - 0.18, 12.0, 0.04), F(s + e * 1.6 + 0.18, 12.0, 0.04), F(s + e * 1.6 + 0.18, 12.4, 0.04), F(s + e * 1.6 - 0.18, 12.4, 0.04))
        if q in (0, 1, 2, 3):
            for y0, y1, d in ((0, 6, 1.3), (6, 11, 0.8)):
                k.box(stone if q else white, (0.9, y1 - y0, d), (h if F(h, 0, 0)[2] < F(-h, 0, 0)[2] else -h, y0, d / 2), F)
    ridge = (c0, RC, -14.2)
    roofs = [([pts[0], pts[1]], (c0, RC, Z0 + 0.4)), ([pts[1], pts[2]], ridge), ([pts[2], pts[3]], ridge), ([pts[3], pts[4]], ridge), ([pts[4], pts[5]], (c0, RC, Z0 + 0.4))]
    for q, ((a, b), top) in enumerate(roofs):
        out = lambda p: (c0 + (p[0] - c0) * 1.08, EC, -13 + (p[1] + 13) * 1.05)  # noqa: E731
        A, B = out(a), out(b)
        if q in (0, 4):
            A, B = (A, B) if q == 0 else (B, A)
            P = lambda u, v: tuple(mix(mix(ridge0, ridge1, u), mix(lo, hi, u), v) for ridge0, ridge1, lo, hi in zip(top, ridge, (A[0], A[1], Z0 + 0.4), B))  # noqa: E731,B023
            raster(k, m, P, 36, 18, lambda i, j: "k" if j == 17 else "o" if j in (15, 0) else field(i, j))
        else:
            n = 14
            for j in range(n):
                p0, p1 = [tuple(mix(t, w, j / n) for t, w in zip(ridge, c)) for c in (A, B)], [tuple(mix(t, w, (j + 1) / n) for t, w in zip(ridge, c)) for c in (A, B)]
                k.poly(m["bwrwbwrwbwrwok"[j]], p1[0], p1[1], p0[1], p0[0])
        for c in (A, B):
            if q in (1, 2, 3):
                k.pipe(m["o"], [c, ridge], 0.16, 4, caps=False)
    for x, z in ((c0 + half * 0.8, -17.2), (c0, -19.0), (c0 - half * 0.8, -17.2)):
        k.box(m["k"], (0.9, 0.8, 0.9), (x, EC + 0.2, z + 0.4))
        k.turned(m["k"], [(0.8, EC + 1.0), (0.05, EC + 3.0)], 4, (x, 0, z + 0.4), turn=math.pi / 4)
    k.box(m["o"], (0.3, 0.28, abs(ridge[2] - Z0)), (c0, RC - 0.05, (ridge[2] + Z0) / 2))
    k.pipe(lead, [(c0, RC, ridge[2]), (c0, RC + 2.4, ridge[2])], 0.06, 4)
    # The corner chapel, half a hexagon.
    at = (9.3, -8.6)
    ring = [(at[0] + 3.4 * math.cos(a), at[1] + 3.4 * math.sin(a)) for a in (math.pi / 2, math.pi / 6, -math.pi / 6, -math.pi / 2)]
    for a, b in zip(ring, ring[1:]):
        nx, nz = (a[0] + b[0]) / 2 - at[0], (a[1] + b[1]) / 2 - at[1]
        l = math.hypot(nx, nz)
        F, h = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx / l, nz / l), math.hypot(a[0] - b[0], a[1] - b[1]) / 2
        wall(k, white, F, -h, h, 0, 9.4, 0, 3)
        wall(k, stone, F, -h, h, 0, 1.0, 0.1, 4)
        lancet(k, trim, dark, F, 0, 3.8, 8.3, 0.5, 0.06, 0.3, 1)
        ledge(k, trim, F, -h - 0.1, h + 0.1, 9.1, 0.4, 0, 0.35)
        for j in range(8):
            p, q = [tuple(mix(t, w, (j + e) / 8) for t, w in zip((at[0] - 0.8, 14.2, at[1]), (c[0] + (c[0] - at[0]) * 0.1, 9.4, c[1] + (c[1] - at[1]) * 0.1))) for e in (0, 1) for c in (a, b)][:2], None
            q = [tuple(mix(t, w, (j + 1) / 8) for t, w in zip((at[0] - 0.8, 14.2, at[1]), (c[0] + (c[0] - at[0]) * 0.1, 9.4, c[1] + (c[1] - at[1]) * 0.1))) for c in (a, b)]
            k.poly(m["nkokbkok"[j]], q[0], q[1], p[1], p[0])
        k.pipe(m["o"], [(a[0], 9.5, a[1]), (at[0] - 0.8, 14.2, at[1])], 0.13, 4, caps=False)
    # ---- the north aisle: two hipped roofs in green tiles against the nave.
    for _, F, half in onto(-12.4, X0, -5.2, 13.8):
        wall(k, white, F, -half, half, 0, 8.6, 0, 3)
        wall(k, stone, F, -half - 0.1, half + 0.1, 0, 0.9, 0.12, 4)
        ledge(k, trim, F, -half - 0.15, half + 0.15, 8.2, 0.4, 0, 0.4)
        if half > 5:
            for s in (-6.2, -1.6, 3.0, 7.4):
                lancet(k, trim, dark, F, s, 3.4, 7.2, 0.7, 0.06, 0.26, 1)
            for s in (-8.9, -3.9, 0.8, 5.2, 9.0):
                k.box(stone, (0.8, 6.4, 1.0), (s, 0, 0.5), F, 0.9)
        else:
            lancet(k, trim, dark, F, 0, 3.4, 7.2, 0.9, 0.06, 0.26, 2)
    for z0, z1 in ((-5.4, 4.3), (4.3, 14.0)):
        zm = (z0 + z1) / 2
        A, B, T, U = (-12.9, 8.6, z0), (-12.9, 8.6, z1), (-9.4, 15.0, zm), (X0 + 2.5, 15.0, zm)
        k.poly(m["g"], A, B, T)
        k.poly(m["g"], A, T, U, (X0 + 2.5, 8.6, z0))
        k.poly(m["g"], B, (X0 + 2.5, 8.6, z1), U, T)
        for p, q in ((A, T), (B, T), (T, U)):
            k.pipe(m["o"], [p, q], 0.15, 4, caps=False)
    # ---- the west front: a plain gable with a door and a window of its own.
    F = facing(mid, Z1, 0, 1)
    lancet(k, trim, dark, F, 0, 9.0, 16.0, 1.2, 0.08, 0.3, 2)
    k.poly(wood, *ogive(F, 0, 0.6, 5.2, 1.2, 0.1))
    k.grid(trim, [ogive(F, 0, 0.6, 5.2, 1.2, 0.14), ogive(F, 0, 0.6, 5.8, 1.7, 0.3), ogive(F, 0, 0.6, 5.9, 1.8, 0)], angle=30)
    for s in (-5.0, 5.0):
        lancet(k, trim, dark, F, s, 4.0, 8.4, 0.8, 0.06, 0.26, 1)
        for y0, y1, d in ((0, 5.5, 1.4), (5.5, 10.5, 0.9)):
            k.box(white, (1.2, y1 - y0, d), (s * 0.55, y0, d / 2), F)
    # ---- the belfry on the north side: five storeys of white plaster between toothed corner stones, a black onion over it.
    T0, T1, U0, U1 = -14.4, -5.0, -15.6, -6.0
    cx, cz = (T0 + T1) / 2, (U0 + U1) / 2
    levels = (0, 14.0, 21.4, 27.6, 32.4, 38.0)
    for _, F, half in onto(T0, T1, U0, U1):
        k.grid(stone, [[F(-half - w, y, w), F(0, y, w), F(half + w, y, w)] for w, y in ((0.75, 0), (0.75, 1.3), (0.5, 1.5), (0.5, 2.8), (0.2, 3.1), (0, 3.3))], angle=20)
        for a, b in zip(levels, levels[1:]):
            wall(k, white, F, -half, half, max(a, 3.0), b, 0, 3.4)
            ledge(k, trim, F, -half - 0.2, half + 0.2, b - 0.35, 0.4, 0, 0.36)
        for e in (-1, 1):
            quoins(k, trim, F, e * half, 3.4, 37.4, -e, 1.15, 0.72, 0.06)
            # (The dark joint that runs in and out between the stones and the plaster.)
            for i in range(47):
                y, q = 3.4 + i * 0.72, 1.15 if i % 2 else 1.15 * 0.55
                k.poly(joint, *[F(e * (half - q - w), y + h, 0.065) for w, h in ((0, 0), (0.09, 0), (0.09, 0.72), (0, 0.72))])
        for y, w, n in ((9.0, 0.45, 1), (17.2, 0.6, 1), (23.6, 0.5, 1), (29.4, 0.5, 2), (34.9, 0.55, 2)):
            for i in range(n):
                s = (i - (n - 1) / 2) * 1.3
                arched(k, dark, F, s, y, y + (1.6 if n == 1 else 2.0), w, 0.08, 6)
            t = 0.5 + n * 0.62
            k.grid(trim, [[F(-t, y - 0.2, 0.12), F(-t, y + 2.2, 0.12), F(0, y + 2.2 + t * 0.9, 0.12), F(t, y + 2.2, 0.12), F(t, y - 0.2, 0.12)], [F(-t - 0.22, y - 0.2, 0.12), F(-t - 0.22, y + 2.3, 0.12), F(0, y + 2.5 + t, 0.12), F(t + 0.22, y + 2.3, 0.12), F(t + 0.22, y - 0.2, 0.12)]], angle=20)
        k.poly(m["r"], *[F(a * 1.3, 33.2 + b * 1.3 + 0.25, 0.1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        k.poly(white, *disc(F, 1.12, 0.14, 0, 33.45, 14))
        k.poly(m["b"], *disc(F, 0.5, 0.17, 0, 33.45, 10))
        for i in range(12):
            a = TAU * i / 12
            k.box(dark, (0.12, 0.2, 0.05), (math.sin(a) * 0.85, 33.35 + math.cos(a) * 0.85, 0.16), F)
        for a, l in ((0.9, 0.6), (-0.5, 0.95)):
            k.pipe(dark, [F(0, 33.45, 0.24), F(math.sin(a) * l, 33.45 + math.cos(a) * l, 0.24)], 0.06, 3)
        teeth_row(k, trim, F, half, 37.0, 0, 0.9, 0.3, 0.5, 0.4)
    r = 4.7
    k.grid(lead, [[(cx + a * w, y, cz + b * w) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, y in ((r + 0.75, 38.0), (r + 0.7, 38.35), (3.9, 39.3))], True, 20)
    k.turned(lead, [(3.9, 39.2), (4.5, 40.2), (4.7, 41.1), (4.2, 42.1), (3.0, 42.9), (2.0, 43.6), (1.65, 44.6), (1.75, 45.0), (1.75, 45.3)], 16, (cx, 0, cz), angle=40)
    k.turned(dark, [(1.1, 45.3), (1.1, 47.4)], 8, (cx, 0, cz))
    for i in range(8):
        a = TAU * i / 8
        k.box(lead, (0.32, 2.1, 0.32), (cx + 1.35 * math.cos(a), 45.3, cz + 1.35 * math.sin(a)))
    k.turned(lead, [(1.85, 47.3), (1.9, 47.6), (1.5, 48.3), (0.8, 48.9), (0.5, 49.6), (0.65, 50.0), (0.3, 50.6), (0.08, 51.4)], 12, (cx, 0, cz), angle=40)
    k.ball(gold, 0.36, (cx, 51.7, cz), segs=10, rings=6)
    k.pipe(lead, [(cx, 51.9, cz), (cx, 53.2, cz)], 0.06, 4)
    return k.node("marko-zagreb", 5.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the National Theatre
def hnk():
    # heading 358: x to the front with its two turrets, the round porch out to x 35.6; the stage house stands at the back.
    k = Kit()
    wallc, trim, rust = mat("hk_wall", 0xD6A848, 0.93), mat("hk_trim", 0xDFB967, 0.92), mat("hk_rust", 0xCD9D40, 0.95)
    stone, white, glass = mat("hk_stone", 0xBCB3A3, 0.92), mat("hk_white", 0xDAD5CA, 0.9), mat("hk_glass", 0x77848E, 0.3, 0.15)
    dark, door = mat("hk_dark", 0x33302C, 0.6, 0.1), mat("hk_door", 0x3B2A20, 0.7)
    lead, slate, copper, copper2 = mat("hk_lead", 0x8C939A, 0.55, 0.2), mat("hk_slate", 0x50545B, 0.6, 0.15), mat("hk_copper", 0x8DBFA3, 0.75, 0.05), mat("hk_copper2", 0x7CAF94, 0.75, 0.05)
    G, U, EN, TOP = 6.6, 7.9, 15.0, 17.4

    def foot(F, h, y1=G):
        """The ground floor: courses of blocks with deep joints between them, on a stone base."""
        wall(k, rust, F, -h, h, 0, y1, 0, 3)
        k.box(stone, (2 * h + 0.4, 0.9, 0.4), (0, 0, 0.1), F)
        for j in range(8):
            ledge(k, wallc, F, -h - 0.14, h + 0.14, 1.0 + j * 0.69, 0.54, 0, 0.14)

    def tall(F, s, y0=8.2, y1=12.7, w=0.95, small=True):
        """The great window of the main floor, a panel or a small square window over it."""
        round_pane(k, trim, glass, F, s, y0, y1, w, 0.26)
        for q in (-0.45, 0.45):
            k.poly(white, F(s + q * w - 0.05, y0, 0.16), F(s + q * w + 0.05, y0, 0.16), F(s + q * w + 0.05, y1 - 0.5, 0.16), F(s + q * w - 0.05, y1 - 0.5, 0.16))
        k.box(trim, (0.4, 0.6, 0.4), (s, y1 - 0.1, 0.12), F)
        if small:
            pane(k, trim, glass, F, s, 13.4, 0.5, 1.0, 0.2)

    def gate(F, s, w=1.0, y1=5.2, m=None):
        arched(k, wallc, F, s, 0.9, y1 + 0.3, w + 0.3, 0.2, 8)
        arched(k, m or glass, F, s, 0.9 if m else 2.2, y1, w, 0.26, 8)
        k.box(trim, (0.45, 0.7, 0.5), (s, y1 - 0.1, 0.1), F)

    def step_out(F, s, d, w):
        """The frieze and the cornice stepping forward over a column."""
        k.box(trim, (w, 1.55, w), (s, EN, d), F)
        k.box(trim, (w + 0.7, 0.2, w + 0.7), (s, EN + 1.55, d), F)
        k.box(trim, (w + 1.5, 0.42, w + 1.5), (s, EN + 1.75, d), F)
        k.box(trim, (w, 1.1, w), (s, TOP - 0.23, d - 0.1), F)

    def crown(points, y=EN, h=TOP - EN, deep=1.0):
        """The frieze, its brackets and the cornice all the way round."""
        k.band(trim, points, [(0, y), (0.22, y + 0.05), (0.22, y + 0.55), (0.3, y + 0.6), (0.3, y + h * 0.55), (deep * 0.7, y + h * 0.66), (deep, y + h * 0.72), (deep, y + h * 0.88), (0.1, y + h)])
        for F, half in edges(points):
            if half > 1:
                teeth_row(k, trim, F, half - 0.1, y + h * 0.5, 0.42, 0.7, 0.26, 0.32, 0.4)

    # ---- the front pavilion.
    half = [(28.4, 6.9), (30.6, 6.9), (30.6, 13.0), (25.3, 13.0), (25.3, 16.6), (23.0, 18.9), (13.0, 18.9)]
    A = mirrored(half)
    for q, (F, h) in enumerate(edges(A)):
        c = F(0, 0, 0)
        front = abs(c[2]) < 0.1 and c[0] > 20
        foot(F, h)
        if front:
            continue
        wall(k, wallc, F, -h, h, G, TOP + 1.0, 0, 3)
        if abs(c[0] - 30.6) < 0.1:  # a turret's front
            tall(F, 0, small=False)
            k.poly(trim, *disc(F, 0.72, 0.1, 0, 13.9, 12))
            k.poly(stone, *disc(F, 0.52, 0.16, 0, 13.9, 10))
            k.ball(stone, 0.32, F(0, 13.9, 0.3), segs=8, rings=5)
            gate(F, 0, 0.72, 4.7)
            for s in (-2.3, 2.3):
                k.box(trim, (1.5, U - G + 0.1, 1.3), (s, G, 0.55), F)
                order(k, stone, F, s, 0.62, U, EN, 0.46, 12)
                step_out(F, s, 0.5, 1.2)
            rail(k, stone, F, -1.6, 1.6, G + 0.15, 1.1, 0.55, 0.45)
        elif abs(abs(c[2]) - 18.9) < 0.1:  # its long side
            for i in range(3):
                s = (i - 1) * 3.0
                tall(F, s, w=0.85)
                gate(F, s, 0.95, 5.3, dark)
                rail(k, stone, F, s - 1.0, s + 1.0, G + 0.15, 1.05, 0.25, 0.5)
            for s in (-4.5, -1.5, 1.5, 4.5):
                k.box(trim, (1.1, U - G + 0.1, 0.6), (s, G, 0.2), F)
                flatcol(k, trim, F, s, U, EN, 0.82, 0.28)
        elif abs(c[0] - 25.3) < 0.1 or 23 < c[0] < 25.3 and h < 2:
            tall(F, 0, w=0.75)
            gate(F, 0, 0.8, 4.9, dark if abs(c[2]) > 17 else None)
            rail(k, stone, F, -0.9, 0.9, G + 0.15, 1.05, 0.3, 0.45)
    for e in (-1, 1):
        for x, z in ((25.2, 14.0), (25.0, 17.1), (22.9, 18.9)):
            n = (0.75, 0.66)
            c = (x + n[0] * 0.35, z + n[1] * 0.35)
            F = facing(c[0], e * c[1], n[0], e * n[1])
            k.box(trim, (1.4, U - G + 0.1, 1.4), (0, G, 0), F)
            order(k, stone, F, 0, 0, U, EN, 0.44, 12)
            step_out(F, 0, 0, 1.15)
    k.band(trim, A, [(0, G - 0.1), (0.3, G), (0.45, G + 0.25), (0.45, G + 0.45), (0, G + 0.5)])
    crown(A)
    k.poly(copper2, *[(x, TOP + 0.35, z) for x, z in A])
    # (The balustrade over the cornice.)
    for F, h in edges(A):
        c = F(0, 0, 0)
        if h > 4:
            rail(k, trim, F, -h, h, TOP + 0.1, 1.2, -0.25, 0.7)
            for s in (-h + 0.5, h - 0.5):
                k.box(trim, (0.9, 1.4, 0.9), (s, TOP + 0.05, -0.25), F)
    # The turrets: a square block with panels, a cornice, a dome of four sides under grey ribs, a flag's mast.
    for e in (-1, 1):
        cx, cz, r = 27.5, e * 9.95, 2.75
        for _, F, h in onto(cx - r, cx + r, cz - r, cz + r):
            wall(k, wallc, F, -h, h, TOP, 22.6, 0, 2.5)
            k.box(trim, (2 * h + 0.5, 0.9, 0.5), (0, TOP + 0.4, 0.05), F)
            k.box(trim, (2.1, 1.7, 0.14), (0, 19.6, 0.04), F)
            k.box(copper2, (1.6, 1.2, 0.1), (0, 19.85, 0.14), F)
            for s in (-h + 0.45, h - 0.45):
                upright(k, trim, F, s, 18.7, 22.0, 0.7, 0, 0.14)
            k.cornice(trim, F, -h, h, [(0, 21.9), (0.2, 22.0), (0.55, 22.5), (0.6, 22.8), (0, 22.9)], True)
        prof = [(1.16, 22.8), (1.2, 23.1), (1.0, 23.5), (0.93, 24.0), (0.93, 24.3), (0.9, 25.0), (0.76, 25.9), (0.52, 26.6), (0.26, 27.0)]
        ring = lambda w, y, q=0.32: [(cx + a * w * r, y, cz + b * w * r) for a, b in ((-1, -q), (-q, -1), (q, -1), (1, -q), (1, q), (q, 1), (-q, 1), (-1, q))]  # noqa: E731,B023
        k.grid(lead, [ring(w, y, 0.72) for w, y in prof[:5]], True, 20)
        k.grid(slate, [ring(w, y, 0.72) for w, y in prof[4:]], True, 20)
        for i in range(8):
            k.pipe(lead, [ring(w * 1.01, y, 0.72)[i] for w, y in prof[4:]], 0.13, 4, caps=False)
        k.turned(lead, [(0.9, 26.95), (0.75, 27.25), (0.35, 27.5), (0.3, 28.0), (0.42, 28.2), (0.12, 28.6), (0.08, 29.0)], 8, (cx, 0, cz), angle=40)
        k.pipe(slate, [(cx, 28.8, cz), (cx, 33.4, cz)], 0.07, 4)
        for i, c in enumerate((mat("hk_flag_r", 0xB5282E, 0.9), mat("hk_flag_w", 0xE8E6E0, 0.9), mat("hk_flag_b", 0x24407E, 0.9))):
            k.grid(c, [[(cx - 0.05 - q * 0.62, 33.2 - i * 0.42 - t * 0.42 - 0.12 * q, cz + 0.13 * math.sin(q * 1.5)) for q in range(5)] for t in (0, 1)], angle=60)
        # A child with a garland at each foot of it, in grey zinc.
        for z in (e * 6.4, e * 15.2):
            x = 28.0 if abs(z) < 7 else 24.6
            k.box(trim, (0.9, 1.5, 0.9), (x, TOP + 0.05, z))
            statue(k, lead, (x, TOP + 1.5, z), 1.9, 0 if e > 0 else 1, triangles=170)
    # The loggia between the turrets: four columns before a shaded wall with three doors.
    F = facing(28.4, 0, 1, 0)
    B = facing(25.4, 0, 1, 0)
    wall(k, wallc, B, -6.9, 6.9, G, EN + 0.3, 0, 3)
    k.poly(stone, F(-6.9, G + 0.05, 0), F(6.9, G + 0.05, 0), F(6.9, G + 0.05, -3), F(-6.9, G + 0.05, -3))
    k.poly(trim, F(-6.9, EN, 0.2), F(6.9, EN, 0.2), F(6.9, EN, -3), F(-6.9, EN, -3))
    for e in (-1, 1):
        k.grid(wallc, [[F(e * 6.9, y, 0), F(e * 6.9, y, -3)] for y in (G, 10, EN)], angle=20)
    wall(k, trim, F, -6.9, 6.9, EN, TOP, 0, 3)
    for s in (-4.2, 0, 4.2):
        pane(k, trim, dark, B, s, G + 0.3, 1.0, 4.4, 0.3)
        pane(k, trim, glass, B, s, 12.7, 0.7, 1.4, 0.22)
    for s in (-6.3, -2.1, 2.1, 6.3):
        k.box(trim, (1.1, U - G, 1.1), (s, G, -0.2), F)
        order(k, stone, F, s, -0.2, U, EN, 0.42, 12)
    # (The arms on the balustrade: a cartouche between two seated figures with trumpets.)
    k.box(trim, (4.6, 0.5, 0.9), (0, TOP + 1.25, -0.3), F)
    k.box(lead, (1.3, 2.0, 0.5), (0, TOP + 1.7, -0.3), F, 0.75)
    k.ball(lead, 0.55, F(0, TOP + 3.7, -0.3), segs=8, rings=5)
    for e in (-1, 1):
        statue(k, lead, F(e * 1.5, TOP + 1.7, -0.3), 2.4, 0 if e > 0 else 1, triangles=220)
        k.pipe(lead, [F(e * 1.7, TOP + 3.5, 0), F(e * 3.0, TOP + 4.0, 0.1)], [0.06, 0.18], 5)
    # The porch: an arch to the front and one to each side, columns in pairs, the balcony on it with its lamps.
    fx, y1 = 34.6, 6.0
    P = facing(fx, 0, 1, 0)
    k.arch(wallc, P, -2.7, 2.7, 0.6, y1, 0, 1.55, 3.7, 0.6, 0.9, 10, (0.35, 0.18))
    sides = []
    for e in (-1, 1):
        a, b = (fx - 0.2, e * 3.9), (30.3, e * 7.1)
        n = (abs(b[1] - a[1]), e * (a[0] - b[0]))
        l = math.hypot(*n)
        Q = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, n[0] / l, n[1] / l)
        h = math.hypot(a[0] - b[0], a[1] - b[1]) / 2
        k.arch(wallc, Q, -h, h, 0.6, y1, 0, 1.5, 3.6, 0.6, 0.8, 10, (0.3, 0.15))
        sides += [(Q, h)]
        for s in (2.75, 4.0):
            order(k, stone, P, e * s, 0.55, 0.7, 6.0, 0.42, 12)
        for s in (-1.95, 1.95):
            order(k, stone, Q, s, 0.35, 0.7, 4.0, 0.26, 10)
        order(k, stone, Q, -h + 0.3 if Q(-h, 0, 0)[0] < Q(h, 0, 0)[0] else h - 0.3, 0.5, 0.7, 6.0, 0.4, 12)
    rim = [(fx + 0.75, 4.6), (30.6, 7.7), (28.4, 7.7)]
    rim = mirrored(rim)
    k.poly(stone, *[(x, G + 0.62, z) for x, z in rim])
    k.poly(trim, *[(x, y1, z) for x, z in rim])
    k.band(trim, rim, [(0, y1), (0.12, y1 + 0.1), (0.16, G - 0.1), (0.5, G + 0.3), (0.5, G + 0.55), (0, G + 0.62)])
    for F_, h in edges(rim):
        if F_(0, 0, 0)[0] > 29:
            rail(k, stone, F_, -h + 0.3, h - 0.3, G + 0.6, 1.15, 0, 0.42)
            for s in (-h + 0.2, h - 0.2):
                k.box(stone, (0.75, 1.25, 0.75), (s, G + 0.6, 0), F_)
    bronze, lamp = mat("hk_bronze", 0x2F3B36, 0.5, 0.4), mat("hk_lamp", 0xF3EBD6, 0.4)
    for e in (-1, 1):
        c = (fx + 0.5, e * 3.4)
        k.box(bronze, (1.0, 0.7, 1.0), (c[0], G + 1.8, c[1]), None, 0.6)
        k.pipe(bronze, [(c[0], G + 2.4, c[1]), (c[0], G + 4.7, c[1])], [0.16, 0.07], 6)
        k.ball(lamp, 0.36, (c[0], G + 5.0, c[1]), segs=10, rings=6)
        for s in (-1, 1):
            statue(k, trim, P(e * 2.0 + s * 0.35, 3.9, 0.2), 1.7, 0, triangles=130)
    k.poly(dark, P(-1.5, 0.7, -5.9), P(1.5, 0.7, -5.9), P(1.5, 5.4, -5.9), P(-1.5, 5.4, -5.9))
    arched(k, door, P, 0, 0.7, 5.2, 1.3, -5.8, 8)
    k.grid(glass, [[P(s, y, -5.7) for s in (-0.9, 0.9)] for y in (2.4, 4.0)])
    for i in range(5):
        k.box(stone, (6.4 + (4 - i) * 0.3, 0.14, 7.2 + (4 - i) * 0.64), (0, i * 0.14, -2.6), P)
    # ---- the auditorium's sides, lower: a row of round-headed windows on each floor, a balustrade; its copper roof behind.
    for e in (-1, 1):
        F = facing(4.75, e * 16.4, 0, e)
        h = 8.25
        foot(F, h)
        wall(k, wallc, F, -h, h, G, 12.6, 0, 3)
        ledge(k, trim, F, -h, h, G, 0.5, 0, 0.4)
        k.cornice(trim, F, -h, h, [(0, 11.9), (0.2, 12.0), (0.6, 12.5), (0.6, 12.8), (0, 12.9)], False)
        rail(k, trim, F, -h, h, 12.8, 1.1, 0.1, 0.8)
        for i in range(6):
            s = -h + (i + 0.5) * 2 * h / 6
            round_pane(k, trim, glass, F, s, 7.7, 11.2, 0.72, 0.2)
            gate(F, s, 0.62, 4.6)
        for i in range(7):
            s = min(h - 0.3, max(-h + 0.3, -h + i * 2 * h / 6))
            upright(k, trim, F, s, G + 0.5, 11.9, 0.5, 0, 0.2)
        k.poly(copper2, F(-h, 12.9, 0), F(h, 12.9, 0), F(h, 13.4, -4.4), F(-h, 13.4, -4.4))
        F = facing(4.75, e * 12.0, 0, e)
        wall(k, wallc, F, -h, h, 13, 18.0, 0, 3)
        ledge(k, trim, F, -h, h, 17.5, 0.6, 0, 0.5)
        k.grid(copper, [[F(s, 18.0 + 5.4 * math.sin(t * math.pi / 2), 0.4 - 12.4 * t ** 1.6) for s in (-h, -h / 2, 0, h / 2, h)] for t in (0, 0.2, 0.4, 0.6, 0.8, 1)], angle=30)
    F = facing(13.0, 0, 1, 0)
    k.grid(copper, [[F(s * 12.4, 18.0 + 5.4 * math.sin((1 - abs(s)) ** (1 / 1.6) * math.pi / 2) * q, 0) for s in (-1, -0.97, -0.88, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 0.88, 0.97, 1)] for q in (0, 1)], angle=30)
    # (The lantern that let the gaslight's heat out, all grey metal and glass.)
    for y0, y1, r, m in ((22.4, 23.2, 2.9, lead), (23.2, 26.2, 2.4, slate), (26.2, 26.8, 2.9, lead)):
        k.turned(m, [(r, y0), (r, y1)], 8, (7.5, 0, 0), angle=20)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(lead, [(7.5 + 2.6 * math.cos(a), 23, 2.6 * math.sin(a)), (7.5 + 2.6 * math.cos(a), 27.6, 2.6 * math.sin(a))], 0.22, 5)
        k.ball(lead, 0.3, (7.5 + 2.6 * math.cos(a), 27.8, 2.6 * math.sin(a)), segs=6, rings=4)
    k.turned(lead, [(2.9, 26.8), (2.5, 27.6), (1.6, 28.4), (0.6, 28.9), (0.5, 29.4), (0.1, 30.4)], 8, (7.5, 0, 0), angle=40)
    # ---- the tall block round the stage.
    half = [(-3.5, 18.9), (-3.5, 20.6), (-8.6, 20.6), (-8.6, 18.9), (-23.2, 18.9), (-23.2, 20.6), (-28.6, 20.6), (-28.6, 18.9), (-34.4, 18.9)]
    D = mirrored(half)
    for F, h in edges(D):
        c = F(0, 0, 0)
        foot(F, h)
        wall(k, wallc, F, -h, h, G, TOP + (1.4 if h < 3 else 0.5), 0, 3)
        if abs(abs(c[2]) - 20.6) < 0.1:  # a pair of columns
            tall(F, 0, w=0.7)
            gate(F, 0, 1.0, 5.4, dark)
            for s in (-1.8, 1.8):
                k.box(trim, (1.3, U - G + 0.1, 1.2), (s, G, 0.5), F)
                order(k, stone, F, s, 0.55, U, EN, 0.44, 12)
                step_out(F, s, 0.45, 1.15)
            k.box(trim, (2 * h + 0.3, 1.5, 1.2), (0, TOP + 0.05, -0.4), F)
            k.box(wallc, (2.6, 0.9, 1.0), (0, TOP + 1.5, -0.4), F, 0.8)
        elif h > 7 and abs(c[0] + 34.4) > 0.1:  # the long side: five windows, gables and curves over them by turns
            for i in range(5):
                s = (i - 2) * 2.85
                pane(k, trim, glass, F, s, 8.5, 0.62, 2.7, 0.24)
                brow(k, trim, F, s, 11.7, 1.15, 0.0, 1 + i % 2)
                k.box(trim, (1.9, 0.3, 0.35), (s, 8.0, 0.1), F)
                pane(k, trim, glass, F, s, 13.3, 0.5, 1.1, 0.18)
                pane(k, trim, glass, F, s, 4.6, 0.5, 1.4, 0.18, 0.16)
                pane(k, trim, glass, F, s, 1.6, 0.6, 1.9, 0.18, 0.16)
            for i in range(6):
                s = (i - 2.5) * 2.85
                k.box(trim, (0.8, 0.9, 0.18), (s, 13.9, 0.08), F)
        elif 2 < h < 4:
            pane(k, trim, glass, F, 0, 8.5, 0.62, 2.7, 0.24)
            brow(k, trim, F, 0, 11.7, 1.15, 0.0, 1)
            pane(k, trim, glass, F, 0, 13.3, 0.5, 1.1, 0.18)
            pane(k, trim, glass, F, 0, 2.4, 0.7, 2.6, 0.18, 0.16)
        elif abs(c[0] + 34.4) < 0.1:  # the back, a pediment over its middle
            for i in range(-4, 5):
                s = i * 4.0
                if abs(s) < 5:
                    tall(F, s * 0.95, w=0.85)
                    gate(F, s * 0.95, 1.0, 5.2, dark)
                else:
                    pane(k, trim, glass, F, s, 8.5, 0.62, 2.7, 0.24)
                    brow(k, trim, F, s, 11.7, 1.15, 0.0, 1 + i % 2)
                    pane(k, trim, glass, F, s, 13.3, 0.5, 1.1, 0.18)
                    pane(k, trim, glass, F, s, 2.4, 0.7, 2.6, 0.18, 0.16)
            for s in (-6.9, -5.7, -1.9, 1.9, 5.7, 6.9):
                flatcol(k, trim, F, s, U, EN, 0.8, 0.34)
            for y0, y1, w0, w1, d in ((TOP, TOP + 0.5, 8.0, 8.0, 0.9),):
                k.box(trim, (2 * w0, y1 - y0, 1.4), (0, y0, 0.1), F)
            k.poly(wallc, F(-7.6, TOP + 0.5, 0.4), F(7.6, TOP + 0.5, 0.4), F(0, 21.4, 0.4))
            k.poly(copper2, F(-7.9, TOP + 0.6, 0.6), F(0, 21.9, 0.6), F(0, 21.9, -7.5), F(-7.9, TOP + 0.6, -7.5))
            k.poly(copper2, F(7.9, TOP + 0.6, 0.6), F(0, 21.9, 0.6), F(0, 21.9, -7.5), F(7.9, TOP + 0.6, -7.5))
            for e in (-1, 1):
                a, b = F(e * 8.0, TOP + 0.5, 0.8), F(0, 21.9, 0.8)
                k.pipe(trim, [a, b], 0.32, 4)
            k.poly(glass, *disc(F, 0.75, 0.46, 0, 19.3, 10))
    k.band(trim, D, [(0, G - 0.1), (0.3, G), (0.45, G + 0.25), (0.45, G + 0.45), (0, G + 0.5)])
    crown(D)
    k.poly(copper2, *[(x, TOP + 0.3, z) for x, z in D])
    # ---- the stage house, a curved copper roof with round dormers, a dark crest round its flat top.
    x0, x1, W = -27.0, -8.6, 12.6
    E = 23.6
    for name, F, h in onto(x0, x1, -W, W):
        wall(k, wallc, F, -h, h, TOP, E, 0, 3)
        ledge(k, trim, F, -h - 0.2, h + 0.2, TOP + 1.4, 0.5, 0, 0.35)
        k.cornice(trim, F, -h, h, [(0, E - 0.9), (0.2, E - 0.8), (0.6, E - 0.3), (0.65, E), (0, E + 0.1)], True)
        n = 5 if h > 10 else 4
        for i in range(n):
            s = (i - (n - 1) / 2) * (2 * h - 5.5) / n
            pane(k, trim, glass, F, s, 19.8, 0.6, 1.8, 0.2)
        for s in (-h + 1.2, h - 1.2):
            k.box(wallc, (2.4, E - TOP + 0.6, 0.7), (s, TOP, 0.1), F)
            k.box(trim, (1.4, 2.4, 0.2), (s, 19.8, 0.5), F)
        # A curved gable in the middle of each side, a round panel in it.
        k.box(wallc, (4.6, E - TOP + 0.4, 0.6), (0, TOP, 0.1), F)
        pts = [F(-2.6 * math.cos(math.pi * i / 10), E + 0.3 + 1.9 * math.sin(math.pi * i / 10), 0.45) for i in range(11)]
        k.poly(wallc, *pts)
        k.pipe(trim, [(p[0], p[1] + 0.05, p[2]) for p in pts], 0.26, 5)
        k.poly(trim, *disc(F, 1.5, 0.48, 0, 21.5, 14))
        k.poly(rust, *disc(F, 1.15, 0.52, 0, 21.5, 12))
    m = (x0 + x1) / 2
    hx, hz = (x1 - x0) / 2, W
    prof = [(0.3, E), (-0.1, E + 1.2), (-0.8, E + 2.8), (-1.9, E + 4.3), (-3.4, E + 5.6), (-4.6, E + 6.3)]
    k.grid(copper, [[(m + a * (hx + d), y, b * (hz + d)) for a, b in [(-1, -1), (-0.33, -1), (0.33, -1), (1, -1), (1, -0.33), (1, 0.33), (1, 1), (0.33, 1), (-0.33, 1), (-1, 1), (-1, 0.33), (-1, -0.33)]] for d, y in prof], True, 30)
    # (Its seams.)
    for name, F, h in onto(m - hx, m + hx, -hz, hz):
        for i in range(1, int(2 * h / 1.6)):
            s = -h + i * 1.6
            line = [F(s, y + 0.04, d) for d, y in prof if abs(s) < h + d]
            if len(line) > 1:
                k.pipe(copper2, line, 0.07, 3, caps=False)
        for s in (-h * 0.62, -h * 0.25, h * 0.25, h * 0.62):
            c = F(s, E + 2.9, -0.75)
            f = F(s, E + 3.0, 0.15)
            k.pipe(slate, [c, f], [0.62, 0.62], 10)
            k.poly(glass, *disc(F, 0.42, 0.18, s, E + 3.0, 8))
        for a, b in (((-h, 0), 0), ((h, 0), 0)):
            k.pipe(copper2, [F(a[0] + (d if a[0] > 0 else -d), y, d) for d, y in prof], 0.16, 4, caps=False)
    top = [(m + a * (hx - 4.4), b * (hz - 4.4)) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    k.poly(slate, *[(x, E + 6.4, z) for x, z in top])
    k.band(slate, top, [(0.1, E + 5.9), (0.9, E + 6.2), (1.0, E + 6.6), (0.5, E + 6.7), (0.5, E + 7.4), (0, E + 7.4)])
    for x, z in top:
        k.pipe(slate, [(x, E + 7.2, z), (x, E + 9.4, z)], [0.1, 0.03], 4)
        k.ball(lead, 0.22, (x, E + 8.3, z), segs=6, rings=4)
    # At its four corners figures in grey zinc on their plinths.
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = m + a * (hx - 0.4), b * (hz - 0.4)
            k.turned(lead, [(0.9, E + 0.3), (0.95, E + 1.0), (0.6, E + 1.3), (0.7, E + 2.6), (0.9, E + 3.0), (0.5, E + 3.3), (0.6, E + 4.2), (0.15, E + 4.9)], 8, (x, 0, z), angle=40)
    return k.node("hnk-zagreb", 6.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the cathedral
def cathedral():
    # heading 282: x to the west front (its wall at x 39), z to the north; the front's middle is at z -2.25.
    k = Kit()
    stone, trim, shade = mat("zc_stone", 0xD8C8A4, 0.94), mat("zc_trim", 0xE6DBC2, 0.92), mat("zc_shade", 0xB3A283, 0.96)
    grey, grey2 = mat("zc_grey", 0xBEB29B, 0.94), mat("zc_grey2", 0xCFC5B0, 0.92)
    glass, door, gold = mat("zc_glass", 0x39404A, 0.35, 0.2), mat("zc_door", 0x2E3A34, 0.7, 0.1), mat("zc_gold", 0xD2A53F, 0.4, 0.5)
    tile, tile2, red = mat("zc_tile", 0x93B39A, 0.6), mat("zc_tile2", 0xC4D2B8, 0.6), mat("zc_red", 0x9C4B35, 0.9)
    X, Z, HALF, P = 39.0, -2.25, 18.4, 37.0
    F = facing(X, Z, 1, 0)

    def ring(points, y0, y1, m=trim, out=0.5):
        k.band(m, points, [(0, y0), (out * 0.4, y0 + (y1 - y0) * 0.2), (out, y0 + (y1 - y0) * 0.55), (out, y0 + (y1 - y0) * 0.85), (0, y1)])

    def canopy(G, s, y, d):
        """The little spired roof over a saint."""
        c = G(s, 0, d)
        k.box(trim, (1.0, 0.4, 0.9), (s, y, d), G, -0.15)
        crocket(k, trim, c[0], y + 0.3, c[2], 0.36, 2.5, 2)

    def slit(G, s, y0, y1, w=0.3):
        lancet(k, trim, glass, G, s, y0, y1, w, 0.05, 0.16, 0)

    # ---- the front: a plain block as wide as both towers, three storeys, a railing along its top.
    block = [(X, Z + HALF), (27.0, Z + HALF), (27.0, Z - HALF), (X, Z - HALF)]
    for _, G, h in onto(27.0, X, Z - HALF, Z + HALF):
        wall(k, stone, G, -h, h, 0, P, 0, 3.4)
        k.box(shade, (2 * h + 0.7, 1.3, 0.7), (0, 0, 0.0), G)
        for y in (17.4, 26.0):
            ledge(k, trim, G, -h, h, y, 0.4, 0, 0.35)
        # Courses of blocks: a fine joint every so often.
        for y in (4.4, 7.6, 10.8, 14.0, 20.4, 23.4, 29.2, 32.4):
            ledge(k, shade, G, -h, h, y, 0.05, 0, 0.02)
        teeth_row(k, trim, G, h - 0.3, 16.6, 0.12, 1.9, 0.55, 0.7, 0.4)
        teeth_row(k, trim, G, h - 0.2, P - 1.3, 0.16, 1.25, 0.5, 0.75, 0.45)
        fence(k, trim, G, -h, h, P + 0.35, 1.25, 0.45, 0.8)
    ring(block, P - 0.6, P + 0.4, trim, 0.7)
    k.poly(shade, (27, P + 0.3, Z + HALF), (X, P + 0.3, Z + HALF), (X, P + 0.3, Z - HALF), (27, P + 0.3, Z - HALF))
    # The buttresses at its corners, stepped, a canopied niche on each.
    for e in (-1, 1):
        for G, s in ((F, e * (HALF - 1.0)), (facing(33, Z + e * HALF, 0, e), 5.0), (facing(33, Z + e * HALF, 0, e), -5.0)):
            for y0, y1, d in ((0, 9.5, 2.1), (9.5, 18.5, 1.6), (18.5, 27.5, 1.05), (27.5, 34.5, 0.6)):
                k.box(stone, (2.0, y1 - y0, d), (s, y0, d / 2), G)
                k.box(trim, (2.3, 0.35, d + 0.3), (s, y1 - 0.2, d / 2), G)
                for t in (-0.62, 0.62):
                    upright(k, trim, G, s + t, y0 + 1.2, y1 - 1.0, 0.16, d, d + 0.1)
            for y, d in ((3.2, 2.1), (12.2, 1.6)):
                k.box(trim, (0.9, 0.5, 0.7), (s, y, d + 0.3), G, -0.4)
                statue(k, trim, G(s, y + 0.5, d + 0.35), 2.1, 0, triangles=110)
                canopy(G, s, y + 2.75, d + 0.35)
    # The portal: rings of carving, carved cusps, its gable with three saints, a tall pinnacle at each side.
    d0, h, top = 2.4, 5.5, 11.2
    half = 4.25
    outer = ogive(F, 0, 0, top, half, d0, 6)
    n = len(outer)
    frame = []
    for i in range(n):
        t = i / (n - 1)
        if i in (0, n - 1):
            frame.append(F(-h if i == 0 else h, 0, d0))
        elif t <= 0.32 or t >= 0.68:
            u = t if t <= 0.32 else 1 - t
            frame.append(F(-h if t < 0.5 else h, mix(0, 12.2, min(1, u / 0.3)), d0))
        else:
            frame.append(F(mix(-h, h, (t - 0.32) / 0.36), 12.2, d0))
    k.grid(stone, [frame, outer], angle=20)
    k.poly(stone, F(-h, 12.2, d0), F(h, 12.2, d0), F(h, 12.2, 0), F(-h, 12.2, 0))
    for e in (-1, 1):
        k.poly(stone, F(e * h, 0, d0), F(e * h, 12.2, d0), F(e * h, 12.2, 0), F(e * h, 0, 0))
        k.grid(trim, [disc(F, q, d0 + 0.05 + g, e * 4.75, 10.6, 8) for q, g in ((0.55, 0), (0.55, 0.12), (0.35, 0.12))], True)
    rings = 5
    for i in range(rings):
        a, b = half * (1 - 0.115 * i), half * (1 - 0.115 * (i + 1))
        ya, yb = top - i * half * 0.15, top - (i + 1) * half * 0.15
        da, db = d0 - i * 0.5, d0 - (i + 1) * 0.5
        k.grid(trim if i % 2 else stone, [ogive(F, 0, 0, ya, a, da, 6), ogive(F, 0, 0, ya, a, db + 0.1, 6), ogive(F, 0, 0, yb, b, db, 6)], angle=25)
        for q in ogive(F, 0, 5.4, (ya + yb) / 2, (a + b) / 2, db + 0.3, 7)[1:-1]:
            k.box(trim, (0.42, 0.62, 0.42), (q[0], q[1] - 0.3, q[2]), taper=0.35)
        if i < 4:
            for e in (-1, 1):
                c = e * (a + b) / 2
                k.turned(shade, [(0.17, 0.4), (0.17, 2.2)], 6, F(c, 0, da - 0.15)[:1] + (0,) + F(c, 0, da - 0.15)[2:], angle=40)
                k.box(trim, (0.6, 0.5, 0.6), (c, 2.0, da - 0.15), F, -0.3)
                statue(k, trim, F(c, 2.5, da - 0.15), 2.1, i, triangles=120)
    inn, yi, di = half * (1 - 0.115 * rings), top - rings * half * 0.15, d0 - rings * 0.5
    k.poly(shade, *ogive(F, 0, 0, yi, inn, di + 0.03, 6))
    k.poly(door, F(-1.35, 0, di + 0.12), F(1.35, 0, di + 0.12), F(1.35, 4.6, di + 0.12), F(-1.35, 4.6, di + 0.12))
    for s in (-1.55, 0, 1.55):
        k.box(trim if s else door, (0.36 if s else 0.12, 4.7, 0.4), (s, 0, di + 0.15), F)
    k.box(trim, (3.6, 0.5, 0.5), (0, 4.6, di + 0.15), F)
    statue(k, trim, F(0, 5.1, di + 0.3), 2.0, 0, triangles=150)
    for s in (-1.1, 1.1):
        statue(k, trim, F(s, 5.1, di + 0.25), 1.4, 1, triangles=110)
    # (Cusps like lace round the innermost arch.)
    for a in range(1, 8):
        t = math.pi * a / 8
        k.grid(trim, [disc(F, q, d0 - 0.9, -math.cos(t) * 2.55, 6.9 + math.sin(t) * 2.6, 7) for q in (0.55, 0.36)], True)
    k.box(trim, (2 * h + 0.6, 0.6, 0.7), (0, 12.0, d0 + 0.05), F)
    k.grid(stone, [[F(mix(-4.3, 4.3, i / 8) * (1 - j / 6), mix(12.6, 19.6, j / 6), d0 - 0.25) for i in range(9)] for j in range(7)], angle=20)
    peak(k, trim, F, 0, 4.5, 12.5, 20.0, d0 + 0.1, 0.3, 9)
    lancet(k, trim, shade, F, 0, 12.8, 16.7, 1.55, d0 - 0.22, 0.3, 2)
    for s, t in ((0, 2.2), (-1.0, 1.7), (1.0, 1.7)):
        statue(k, trim, F(s, 12.9, d0 + 0.05), t, 0, triangles=120)
    for s in (-2.9, 2.9):
        k.poly(shade, *ogive(F, s, 12.8, 14.1, 0.75, d0 - 0.2))
        k.grid(trim, [ogive(F, s, 12.8, 14.1, 0.75, d0 - 0.1), ogive(F, s, 12.8, 14.35, 0.95, d0 - 0.1)])
    for e in (-1, 1):
        for s, d, y, r, t in ((5.6, 2.5, 0, 0.62, 18.6), (6.7, 1.7, 0, 0.42, 14.5)):
            c = F(e * s, 0, d)
            k.box(stone, (r * 2, 10.5 if r > 0.5 else 8.2, r * 2), (e * s, 0, d), F)
            crocket(k, trim, c[0], 10.4 if r > 0.5 else 8.1, c[2], r * 0.95, t - 9.5 if r > 0.5 else 7.0, 4)
            for y in (3.4, 7.0):
                k.box(trim, (r * 2.4, 0.3, r * 2.4), (e * s, y, d), F)
    # The rose, saints on brackets, three tall windows, slits in the towers' feet.
    k.grid(trim, [disc(F, q, g, 0, 22.0, 26) for q, g in ((3.3, 0.02), (3.3, 0.45), (2.9, 0.5), (2.65, 0.1))], True, 25)
    k.poly(glass, *disc(F, 2.65, 0.08, 0, 22.0, 24))
    for i in range(7):
        a = TAU * i / 6 + math.pi / 6
        r = 0 if i == 6 else 1.68
        k.grid(trim, [disc(F, q, 0.16, math.cos(a) * r, 22.0 + math.sin(a) * r, 10) for q in (0.92, 0.72)], True)
    for e in (-1, 1):
        for y in (19.6, 28.6):
            k.box(trim, (0.9, 0.9, 0.8), (e * 4.6, y - 0.9, 0.4), F, -0.45)
            statue(k, trim, F(e * 4.6, y, 0.45), 2.2, 0, triangles=150)
            canopy(F, e * 4.6, y + 2.45, 0.45)
        for t in (-0.6, 0.6):
            slit(F, e * 11.5 + t, 29.0, 32.8)
        slit(F, e * 11.6, 20.6, 22.8)
        slit(F, e * 9.8, 11.6, 14.0, 0.42)
        slit(F, e * 13.4, 11.6, 13.4, 0.26)
        k.grid(trim, [disc(F, q, g, e * 11.8, 8.0, 10) for q, g in ((0.95, 0.02), (0.95, 0.2), (0.62, 0.2))], True)
        k.poly(glass, *disc(F, 0.62, 0.06, e * 11.8, 8.0, 8))
        k.poly(door, *ogive(F, e * 12.2, 0, 3.0, 0.7, 0.4))
        k.grid(trim, [ogive(F, e * 12.2, 0, 3.0, 0.7, 0.42), ogive(F, e * 12.2, 0, 3.4, 1.0, 0.42)])
    pane(k, trim, glass, F, 9.2, 8.6, 0.5, 1.8, 0.2)
    k.box(trim, (2.2, 0.3, 1.0), (9.2, 8.2, 0.5), F)
    rail(k, trim, F, 8.1, 10.3, 8.5, 0.9, 0.95, 0.3)
    for s in (-2.5, 0, 2.5):
        lancet(k, trim, glass, F, s, 27.2, 34.4, 0.95, 0.06, 0.26, 1)
    # The gable between the towers, the Virgin under its cusped arch, two angels.
    G = facing(X - 1.0, Z, 1, 0)
    k.poly(grey2, G(-5.4, P, 0), G(5.4, P, 0), G(5.4, P + 2.5, 0), G(0, P + 11.0, 0), G(-5.4, P + 2.5, 0))
    peak(k, trim, G, 0, 5.4, P + 2.4, P + 11.4, 0.35, 0.36, 7)
    k.poly(shade, *ogive(G, 0, P + 1.6, P + 6.6, 2.6, 0.05, 6))
    k.grid(trim, [ogive(G, 0, P + 1.6, P + 6.6, 2.6, g, 6) for g in (0.05, 0.45)] + [ogive(G, 0, P + 1.6, P + 7.1, 3.0, 0.45, 6)], angle=25)
    k.box(trim, (4.6, 0.6, 0.9), (0, P + 1.2, 0.5), G)
    statue(k, trim, G(0, P + 1.8, 0.5), 3.4, 0, triangles=220)
    k.box(gold, (0.5, 0.25, 0.5), (0, P + 5.15, 0.5), G)
    for s in (-1.6, 1.6):
        statue(k, trim, G(s, P + 1.8, 0.45), 1.8, 1, triangles=130)
    k.pipe(trim, [G(0, P + 11.6, 0.2), G(0, P + 13.4, 0.2)], 0.12, 4)
    k.box(trim, (1.1, 0.24, 0.24), (0, P + 12.6, 0.2), G)
    k.box(grey, (10.8, 2.4, 10.6), (0, P, -6), G)

    # ---- the towers: a tall window on each side under a gable, a clock over it, a spike at each corner; then the stone spires.
    for e in (-1, 1):
        cx, cz, r, top = 33.0, Z + e * 12.0, 5.3, 62.0
        for _, G, h in onto(cx - r, cx + r, cz - r, cz + r):
            wall(k, grey, G, -h, h, P, top, 0, 3.2)
            for y in (39.4, 57.4):
                ledge(k, grey2, G, -h, h, y, 0.4, 0, 0.35)
            lancet(k, grey2, glass, G, 0, 41.2, 52.6, 1.55, 0.08, 0.42, 1, (45.2, 49.0))
            for s in (-3.0, 3.0):
                upright(k, grey2, G, s, 40.0, 55.0, 0.3, 0, 0.3)
                peak(k, grey2, G, s, 0.62, 52.0, 55.2, 0.5, 0.16, 1)
                slit(G, s * 1.01, 42.2, 50.0, 0.34)
            peak(k, grey2, G, 0, 2.3, 50.6, 57.0, 0.75, 0.3, 5)
            clockface(k, mat("zc_face", 0xE9E4D6, 0.6), grey2, mat("zc_hand", 0x23252A, 0.5), G, 59.7, 1.35, 0.14)
            k.cornice(grey2, G, -h, h, [(0, top - 0.8), (0.3, top - 0.7), (0.75, top - 0.2), (0.8, top + 0.2), (0, top + 0.3)], True)
            teeth_row(k, grey2, G, h - 0.3, top - 1.3, 0.12, 1.0, 0.4, 0.6, 0.4)
            fence(k, grey2, G, -h, h, top + 0.2, 1.3, 0.45, 0.75)
        k.poly(shade, *[(cx + a * r, top + 0.2, cz + b * r) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
        for a in (-1, 1):
            for b in (-1, 1):
                x, z = cx + a * (r - 0.2), cz + b * (r - 0.2)
                k.box(grey, (2.0, 25.6, 2.0), (x, P, z))
                for y in (45.0, 53.0):
                    k.box(grey2, (2.35, 0.4, 2.35), (x, y, z))
                crocket(k, grey2, x, 62.4, z, 0.95, 13.2, 5)
        # The upper storey, eight-sided, a gable on every other side.
        R, y1 = 4.25, 73.0
        k.turned(grey, [(R, top), (R, 66), (R, y1), (R + 0.45, y1 + 0.4), (R + 0.45, y1 + 0.9), (R - 0.1, y1 + 1.1)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        for i in range(8):
            a = TAU * i / 8
            G = facing(cx + math.cos(a) * R * math.cos(math.pi / 8), cz + math.sin(a) * R * math.cos(math.pi / 8), math.cos(a), math.sin(a))
            lancet(k, grey2, glass, G, 0, 64.4, 71.2, 0.72, 0.06, 0.24, 1 if i % 2 == 0 else 0)
            peak(k, grey2, G, 0, 1.5, 71.4, 77.0, 0.42, 0.24, 3, grey)
            b = a + math.pi / 8
            c = (cx + math.cos(b) * (R + 0.1), cz + math.sin(b) * (R + 0.1))
            crocket(k, grey2, c[0], 72.6, c[1], 0.36, 5.6, 2)
        k.turned(grey, [(R * 0.86, 73.4), (R * 0.58, 84), (R * 0.3, 94.6), (0.24, 104.8)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        for i in range(8):
            a = TAU * i / 8
            u, v = math.cos(a), math.sin(a)
            for y, w in ((78.6, 0.62), (83.2, 0.52), (87.6, 0.42), (91.6, 0.32)):
                rr = mix(R * 0.86, 0.24, (y - 73.4) / 31.4) * math.cos(math.pi / 8)
                G = facing(cx + u * (rr + 0.02), cz + v * (rr + 0.02), u, v)
                lean = lambda s, q, d, G=G, y=y: G(s, q, d - (q - y) * 0.12)  # noqa: E731
                k.poly(glass, *[lean(math.cos(TAU * j / 6) * w * 0.7, y + math.sin(TAU * j / 6) * w * 1.5, 0.06) for j in range(6)])
                k.grid(grey2, [[lean(math.cos(TAU * j / 6) * w * 0.7 * q, y + math.sin(TAU * j / 6) * w * 1.5 * q, 0.1) for j in range(6)] for q in (1.0, 1.4)], True)
            b = a + math.pi / 8
            at = lambda t, o=0.0, b=b: (cx + math.cos(b) * (mix(R * 0.88, 0.26, t) + o), mix(73.4, 104.8, t), cz + math.sin(b) * (mix(R * 0.88, 0.26, t) + o))  # noqa: E731,B023
            k.pipe(grey2, [at(0), at(1)], [0.3, 0.13], 4, caps=False)
            for j in range(11):
                p = at((j + 0.7) / 12, 0.22)
                w = 0.62 - j * 0.03
                k.box(grey2, (w, w * 1.1, w), p, taper=0.4)
        for y, q in ((104.4, 0.85), (106.0, 0.6)):
            k.turned(grey2, [(0.2, y), (q, y + 0.35), (q * 0.9, y + 0.6), (0.2, y + 0.9)], 6, (cx, 0, cz), angle=30)
        k.pipe(gold, [(cx, 106.6, cz), (cx, 109.6, cz)], 0.1, 4)
        k.box(gold, (0.16, 0.16, 1.2), (cx, 108.5, cz))

    # ---- the church behind: buttresses, tall windows, the steep roof of pale green tiles laid in lozenges.
    N, S, H = 16.2, -21.4, 20.5
    for e, z in ((1, N), (-1, S)):
        G = facing(0.0, z, 0, e)
        side = 1 if G(1, 0, 0)[0] > 0 else -1
        wall(k, stone, G, -27.0, 27.0, 0, H, 0, 3.6)
        k.box(shade, (54, 1.2, 0.6), (0, 0, 0), G)
        k.cornice(trim, G, -27, 27, [(0, H - 0.8), (0.3, H - 0.7), (0.8, H - 0.1), (0.8, H + 0.2), (0, H + 0.3)], False)
        fence(k, trim, G, -27, 27, H + 0.25, 1.2, 0.5, 1.1)
        ledge(k, trim, G, -27, 27, 4.4, 0.35, 0, 0.3)
        for x in (26.1, 18.9, 11.7, 4.2, -3.2, -13.0, -20.5):
            if e > 0 and x < -5:
                continue
            for y0, y1, d in ((0, 6.5, 2.7), (6.5, 13.5, 2.1), (13.5, 19.0, 1.4)):
                k.box(stone, (1.7, y1 - y0, d), (x * side, y0, d / 2), G)
                k.box(trim, (2.0, 0.35, d + 0.3), (x * side, y1 - 0.2, d / 2), G)
            c = G(x * side, 0, 0.75)
            crocket(k, trim, c[0], 19.0, c[2], 0.62, 8.0, 3)
        for x in (22.5, 15.3, 8.0, 0.5, -8.0, -16.8, -23.5):
            lancet(k, trim, glass, G, x * side, 5.6 if e < 0 or x > -5 else 11.5, 17.4, 1.35 if x > -20 else 0.9, 0.06, 0.3, 2)
    B = facing(-27.0, (N + S) / 2, -1, 0)
    wall(k, stone, B, -(N - S) / 2, (N - S) / 2, 0, H, 0, 3.6)
    mz, w, hr, xh = (N + S) / 2, (N - S) / 2 + 0.3, 21.0, -17.0
    lozenge = lambda i, j: "b" if (i + j) % 10 == 0 or (i - j) % 10 == 0 else "a"  # noqa: E731
    skin = dict(a=tile, b=tile2)
    for e in (-1, 1):
        # (Each slope runs from the towers to the hip, whose edge leans.)
        raster(k, skin, lambda u, v, e=e: (mix(27.0, mix(xh, -27.3, v), u), H + 0.4 + hr * (1 - v), mz + e * w * v), 50, 25, lozenge)
    raster(k, skin, lambda u, v: (mix(xh, -27.3, v), H + 0.4 + hr * (1 - v), mz + mix(-w, w, u) * v), 40, 25, lozenge)
    k.pipe(tile2, [(27, H + hr + 0.5, mz), (xh, H + hr + 0.5, mz)], 0.24, 5)
    for e in (-1, 1):
        k.pipe(tile2, [(xh, H + hr + 0.5, mz), (-27.3, H + 0.5, mz + e * w)], 0.22, 4)
    k.pipe(grey2, [(xh, H + hr, mz), (xh, H + hr + 4.6, mz)], [0.3, 0.05], 5)
    k.poly(stone, (26.9, H, mz - w), (26.9, H, mz + w), (26.9, H + hr + 0.3, mz))
    # The three choirs at its east end.
    for z, r, long, hh in ((-2.4, 8.2, 12.6, 19.0), (-17.2, 3.4, 4.2, 15.0), (12.0, 3.4, 4.2, 15.0)):
        x = -27.0 - (long - r)
        half = [(x - r * math.cos(math.radians(22.5)), r * 0.4), (x - r * 0.4, r)] + ([(-26.9, r)] if long > r else [])
        pts = [(a, z + b) for a, b in half[::-1]] + [(a, z - b) for a, b in half]
        for (a, b) in zip(pts, pts[1:]):
            dx, dz = b[0] - a[0], b[1] - a[1]
            l = math.hypot(dx, dz)
            m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            nx, nz = dz / l, -dx / l
            if nx * (m[0] - x) + nz * (m[1] - z) < 0:
                nx, nz = -nx, -nz
            G = facing(m[0], m[1], nx, nz)
            wall(k, stone, G, -l / 2, l / 2, 0, hh, 0, 3.4)
            ledge(k, trim, G, -l / 2, l / 2, 4.2, 0.35, 0, 0.3)
            k.cornice(trim, G, -l / 2 - 0.3, l / 2 + 0.3, [(0, hh - 0.7), (0.6, hh), (0.6, hh + 0.3), (0, hh + 0.4)], False)
            lancet(k, trim, glass, G, 0, 5.4, hh - 2.6, min(1.25, l * 0.3), 0.06, 0.26, 1)
            k.poly(tile, G(-l / 2 - 0.2, hh + 0.3, 0.4), G(l / 2 + 0.2, hh + 0.3, 0.4), (x + (5.4 if abs(nz) > 0.95 else 0), hh + r * 1.35, z), *([(x, hh + r * 1.35, z)] if abs(nz) > 0.95 and long > r else []))
        for (px, pz) in pts[1:-1]:
            u, v = px - x, pz - z
            l = math.hypot(u, v)
            for y0, y1, d in ((0, 7, 2.2), (7, hh - 4, 1.5)) if r > 5 else ((0, hh - 4, 1.0),):
                k.box(stone, (1.3, y1 - y0, d), (0, y0, d / 2), facing(px, pz, u / l, v / l))
                k.box(trim, (1.6, 0.3, d + 0.2), (0, y1 - 0.2, d / 2), facing(px, pz, u / l, v / l))
    # The sacristy's low wing along the north side.
    for _, G, h in onto(-34.0, -2.2, 15.9, 24.0):
        wall(k, stone, G, -h, h, 0, 8.4, 0, 3)
        ledge(k, trim, G, -h, h, 8.0, 0.4, 0, 0.35)
        for s in ([-12, -8, -4, 0, 4, 8, 12] if h > 10 else [0]):
            lancet(k, trim, glass, G, s, 2.6, 6.4, 0.6, 0.05, 0.2, 1)
    k.poly(red, (-34.4, 8.4, 24.4), (-1.9, 8.4, 24.4), (-1.9, 12.2, 16.1), (-34.4, 12.2, 16.1))
    k.poly(stone, (-34.0, 8.4, 24.0), (-34.0, 8.4, 16.0), (-34.0, 12.0, 16.1))
    k.poly(stone, (-2.2, 8.4, 24.0), (-2.2, 8.4, 16.0), (-2.2, 12.0, 16.1))
    return k.node("zagreb-cathedral", 7.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the golden Virgin on her column before it
def column():
    k = Kit()
    stone, trim, shade, gold = mat("zm2_stone", 0xDCD3C0, 0.9), mat("zm2_trim", 0xEAE3D4, 0.88), mat("zm2_shade", 0x9A9282, 0.94), mat("zm2_gold", 0xDDAA3A, 0.32, 0.6)
    water = mat("zm2_water", 0x5E7F88, 0.12, 0.1)
    # The basin: eight round lobes, two steps, its water.
    lobes = lambda r, q: [(math.cos(TAU * i / 48) * (r + q * abs(math.sin(TAU * i / 12))), math.sin(TAU * i / 48) * (r + q * abs(math.sin(TAU * i / 12)))) for i in range(48)]  # noqa: E731
    for r, y0, y1, m in ((8.6, 0, 0.35, stone), (8.0, 0.35, 0.7, stone)):
        p = lobes(r, 0.6)
        k.grid(m, [[(x, y, z) for x, z in p] for y in (y0, y1)], True, 30)
        k.poly(m, *[(x, y1, z) for x, z in p])
    out, inn = lobes(6.6, 0.8), lobes(6.0, 0.75)
    k.grid(trim, [[(x, y, z) for x, z in p] for p, y in ((out, 0.7), (out, 1.35), (inn, 1.35), (inn, 0.8))], True, 30)
    k.poly(water, *[(x, 1.12, z) for x, z in inn])
    # The foot: eight-sided, a pedestal for an angel on every other side.
    t = math.pi / 8
    k.turned(stone, [(2.7, 0.7), (2.7, 1.5), (2.4, 1.6), (2.25, 1.9), (2.15, 3.6), (2.5, 3.8), (2.5, 4.15), (2.0, 4.3), (1.7, 4.6)], 8, (0, 0, 0), turn=t, angle=20)
    for i in range(4):
        a = TAU * i / 4
        F = facing(math.cos(a) * 2.0, math.sin(a) * 2.0, math.cos(a), math.sin(a))
        k.box(stone, (1.5, 4.0, 1.5), (0, 0.7, 0.3), F)
        k.box(trim, (1.75, 0.35, 1.75), (0, 4.5, 0.3), F)
        k.box(trim, (1.75, 0.35, 1.75), (0, 3.0, 0.3), F)
        k.box(stone, (1.3, 1.1, 1.3), (0, 4.85, 0.3), F)
        k.box(trim, (1.5, 0.25, 1.5), (0, 5.9, 0.3), F)
        k.poly(shade, F(-0.4, 1.7, 1.08), F(0.4, 1.7, 1.08), F(0.3, 2.7, 1.08), F(-0.3, 2.7, 1.08))
        statue(k, gold, F(0, 6.1, 0.3), 2.9, 0 if i % 2 else 1, True, triangles=900)
    # The shaft: a carved lower part, a plain upper one, a leafy head.
    k.turned(stone, [(1.5, 4.4), (1.5, 6.9), (1.7, 7.1), (1.7, 7.4), (1.35, 7.6)], 8, (0, 0, 0), turn=t, angle=20)
    k.turned(shade, [(1.25, 7.5), (1.2, 9.4), (1.5, 9.6), (1.55, 10.0), (1.1, 10.4)], 8, (0, 0, 0), turn=t, angle=20)
    k.turned(stone, [(0.95, 10.3), (0.88, 13.0)], 10, (0, 0, 0), angle=40)
    for y, h in ((8.4, 1.0), (11.6, 2.0)):
        for i in range(8):
            a = TAU * i / 8
            for j in range(3):
                r = 1.26 if y < 9 else 0.95
                k.box(trim if y > 9 else stone, (0.22, 0.3, 0.22), (math.cos(a + j * 0.4) * r, y - h / 2 + j * h / 3, math.sin(a + j * 0.4) * r), taper=0.4)
    k.turned(trim, [(1.0, 12.95), (1.05, 13.1), (0.84, 13.3), (0.8, 15.4), (0.74, 17.6)], 12, (0, 0, 0), angle=40)
    k.turned(shade, [(0.78, 17.5), (1.0, 17.7), (0.86, 17.9), (0.9, 18.3), (1.3, 18.9), (1.35, 19.2)], 8, (0, 0, 0), turn=t, angle=20)
    k.turned(shade, [(1.0, 19.2), (0.95, 19.8), (1.2, 20.1), (1.2, 20.4), (0.1, 20.5)], 8, (0, 0, 0), turn=t, angle=20)
    for i in range(8):
        a = TAU * i / 8
        k.box(shade, (0.36, 0.4, 0.36), (math.cos(a) * 1.1, 18.6, math.sin(a) * 1.1), taper=0.3)
    k.ball(gold, 0.62, (0, 20.7, 0), (1, 0.6, 1), 10, 6)
    statue(k, gold, (0, 20.9, 0), 4.0, 0, triangles=1500)
    halo = [(math.cos(TAU * i / 12) * 0.62, 24.75 + math.sin(TAU * i / 12) * 0.62) for i in range(12)]
    for z, y in halo:
        if y > 24.4:
            k.box(gold, (0.09, 0.14, 0.14), (-0.1, y, z))
    return k.node("marian-column-zagreb", 4.0, 0.3, 12, broad=True)


# ------------------------------------------------------------------------ the Art Pavilion
def pavilion():
    # heading 178: x south to the fountain and the station, z west; one long room, a taller block across its middle, a dome of iron and glass.
    k = Kit()
    wallc, trim, foot = mat("zp_wall", 0xE8CE8C, 0.93), mat("zp_trim", 0xF1DFAF, 0.92), mat("zp_foot", 0xDDC180, 0.95)
    iron, iron2, pale = mat("zp_iron", 0x6B737B, 0.5, 0.3), mat("zp_iron2", 0x8B939A, 0.5, 0.3), mat("zp_pale", 0xA9BBC2, 0.18, 0.15)
    glass, door, white = mat("zp_glass", 0x4A5257, 0.28, 0.2), mat("zp_door", 0x4B3526, 0.7), mat("zp_white", 0xD9D6CC, 0.9)
    Z0, H, U = -0.4, 13.2, 17.4

    def base(F, h, y=5.0):
        wall(k, foot, F, -h, h, 0, y, 0, 3)
        k.box(white, (2 * h + 0.4, 0.7, 0.4), (0, 0, 0.05), F)
        for j in range(6):
            ledge(k, wallc, F, -h - 0.1, h + 0.1, 0.8 + j * 0.68, 0.54, 0, 0.1)
        k.cornice(trim, F, -h, h, [(0, y - 0.15), (0.3, y), (0.35, y + 0.35), (0, y + 0.45)], True)

    def low(F, s, w=0.75, y1=3.7, m=None):
        arched(k, trim, F, s, 0.7, y1 + 0.3, w + 0.3, 0.17, 8)
        arched(k, m or glass, F, s, 1.2 if m is None else 0.7, y1, w, 0.23, 8)
        for q in (-w / 3, w / 3):
            upright(k, iron2, F, s + q, 1.2, y1 - 0.4, 0.06, 0.2, 0.26)
        k.box(trim, (0.4, 0.55, 0.4), (s, y1 - 0.1, 0.12), F)

    def panel(F, s, w):
        """A bay of the blind wall: a frame, over it a tablet with a painter's head on it between garlands."""
        for a, b in ((w, 0.05), (w - 0.18, 0.09)):
            k.poly(trim if b < 0.08 else wallc, F(s - a, 5.9, b), F(s + a, 5.9, b), F(s + a, 9.4, b), F(s - a, 9.4, b))
        k.box(trim, (2 * w * 0.9, 1.5, 0.16), (s, 9.9, 0.06), F)
        k.box(wallc, (2 * w * 0.8, 1.2, 0.1), (s, 10.05, 0.14), F)
        k.ball(trim, 0.42, F(s, 10.7, 0.2), segs=8, rings=5)
        k.box(trim, (0.8, 0.35, 0.4), (s, 10.05, 0.2), F, 0.2)
        for e in (-1, 1):
            k.pipe(trim, [F(s + e * (0.5 + 0.35 * i), 10.85 - 0.28 * math.sin(math.pi * i / 3), 0.24) for i in range(4)], 0.12, 4)

    def cap(points, y, h, out, m=trim):
        k.band(m, points, [(0, y - h), (0.15, y - h * 0.95), (0.15, y - h * 0.5), (out * 0.5, y - h * 0.4), (out, y - h * 0.2), (out, y), (0, y + 0.12)])

    # ---- the two wings.
    for e in (-1, 1):
        z0, z1 = sorted((Z0 + e * 9.4, Z0 + e * 26.6))
        x0, x1 = -6.6, 5.9
        for name, F, h in onto(x0, x1, z0, z1):
            if name == ("N" if e > 0 else "S"):
                continue
            base(F, h)
            wall(k, wallc, F, -h, h, 5.0, H, 0, 3)
            teeth_row(k, trim, F, h - 0.2, H - 0.75, 0.2, 0.62, 0.24, 0.3, 0.35)
            if h > 7:
                w = 2 * h / 4.35
                for i in range(4):
                    s = (i - 1.5) * w
                    panel(F, s, w / 2 - 0.62)
                    low(F, s)
                for i in range(5):
                    s = (i - 2) * w
                    s = max(-h + 0.55, min(h - 0.55, s))
                    flatcol(k, trim, F, s, 5.4, H - 1.5, 0.72, 0.2)
            else:
                for i in range(3):
                    s = (i - 1) * 3.3
                    low(F, s)
                    k.poly(trim, F(s - 1.1, 5.9, 0.06), F(s + 1.1, 5.9, 0.06), F(s + 1.1, 11.2, 0.06), F(s - 1.1, 11.2, 0.06))
                    k.poly(wallc, F(s - 0.95, 6.05, 0.1), F(s + 0.95, 6.05, 0.1), F(s + 0.95, 11.05, 0.1), F(s - 0.95, 11.05, 0.1))
                    k.grid(trim, [disc(F, q, g, s, 9.4, 12) for q, g in ((0.95, 0.1), (0.9, 0.24), (0.7, 0.24), (0.66, 0.12))], True, 25)
                    k.ball(trim, 0.4, F(s, 9.4, 0.18), segs=8, rings=5)
                for s in (-5.4, -1.65, 1.65, 5.4):
                    flatcol(k, trim, F, s, 5.4, H - 1.5, 0.7, 0.2)
                # Its gable.
                k.poly(wallc, F(-h, H + 0.1, 0.1), F(h, H + 0.1, 0.1), F(0, H + 3.0, 0.1))
                for q in (-1, 1):
                    k.pipe(trim, [F(q * (h + 0.6), H + 0.25, 0.35), F(0, H + 3.3, 0.35)], 0.3, 4)
                k.ball(trim, 0.7, F(0, H + 1.25, 0.2), (1, 1.2, 0.5) if abs(F(0, 0, 1)[2] - F(0, 0, 0)[2]) > 0.5 else (0.5, 1.2, 1), 10, 6)
                for q in (-1, 1):
                    k.pipe(trim, [F(q * (0.9 + 0.7 * i), H + 0.9 - 0.18 * i, 0.28) for i in range(4)], [0.32, 0.26, 0.2, 0.08], 4)
                c = F(0, 0, 0.2)
                urn(k, iron, c[0], H + 3.3, c[2], 1.7)
                for q in (-1, 1):  # griffins at the corners, in zinc
                    c = F(q * (h - 0.5), 0, -0.5)
                    k.box(trim, (1.3, 1.1, 1.3), (c[0], H, c[2]))
                    k.box(iron, (0.9, 1.3, 0.9), (c[0], H + 1.1, c[2]), taper=0.45)
                    k.ball(iron, 0.36, (c[0], H + 2.6, c[2]), segs=6, rings=4)
                    k.pipe(iron, [(c[0], H + 1.6, c[2]), F(q * (h - 1.6), H + 2.9, -0.5)], [0.4, 0.08], 4)
        pts = [(x0, z0), (x0, z1), (x1, z1), (x1, z0)]
        a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
        cap(pts if a < 0 else pts[::-1], H, 1.3, 0.75)
        # The long skylight, glass on thin iron ribs.
        mx, w = (x0 + x1) / 2, (x1 - x0) / 2 - 0.5
        k.grid(pale, [[(mx + a * w * u, H + 0.1 + 2.7 * v, mix(z0 + 0.3, z1 - 0.3, i / 6)) for i in range(7)] for a, u, v in ((-1, 1, 0), (-1, 0, 1), (1, 1, 0))], angle=20)
        for i in range(13):
            z = mix(z0 + 0.3, z1 - 0.3, i / 12)
            k.pipe(iron2, [(mx - w, H + 0.15, z), (mx, H + 2.88, z), (mx + w, H + 0.15, z)], 0.07, 3, caps=False)
        k.box(iron, (0.5, 0.3, z1 - z0 - 0.6), (mx, H + 2.75, (z0 + z1) / 2))
        for x in (x0 + 0.3, x1 - 0.3):
            k.box(trim, (0.35, 0.55, z1 - z0 - 0.4), (x, H + 0.1, (z0 + z1) / 2))
            for i in range(3):
                z = Z0 + e * (13.4 + i * 4.3)
                k.box(trim, (0.9, 0.9, 0.9), (x, H + 0.1, z))
                urn(k, iron, x, H + 1.0, z, 1.75)

    # ---- the taller block across the middle.
    B = [(7.5, Z0 + 9.4), (-8.4, Z0 + 9.4), (-8.4, Z0 - 9.4), (7.5, Z0 - 9.4)]
    B = [(x, z) for x, z in B]
    if sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(B, B[1:] + B[:1])) > 0:
        B = B[::-1]
    for _, F, h in onto(-8.4, 7.5, Z0 - 9.4, Z0 + 9.4):
        base(F, h)
        wall(k, wallc, F, -h, h, 5.0, U, 0, 3)
        for s in (-h + 0.6, h - 0.6):
            upright(k, trim, F, s, 5.4, U - 1.6, 1.0, 0, 0.18)
            if h > 9:
                k.poly(glass, F(s * 0.86 - 0.22, 9.0, 0.06), F(s * 0.86 + 0.22, 9.0, 0.06), F(s * 0.86 + 0.22, 11.4, 0.06), F(s * 0.86 - 0.22, 11.4, 0.06))
        teeth_row(k, trim, F, h - 0.2, U - 0.9, 0.2, 0.62, 0.26, 0.34, 0.4)
        ledge(k, trim, F, -h, h, H - 1.2, 0.35, 0, 0.25)
    cap(B, U, 1.5, 0.9)
    k.poly(iron2, *[(x, U + 0.1, z) for x, z in B])
    # The attic, its corners cut, a turret on each corner of the block, the round of windows' foot.
    for x in (-6.9, 6.0):
        for e in (-1, 1):
            z = Z0 + e * 7.9
            for _, F, h in onto(x - 1.15, x + 1.15, z - 1.15, z + 1.15):
                wall(k, wallc, F, -h, h, U, 22.0, 0, 2.4)
                k.cornice(trim, F, -h, h, [(0, 21.3), (0.35, 21.7), (0.4, 22.0), (0, 22.1)], True)
                k.cornice(trim, F, -h, h, [(0, 18.7), (0.25, 18.9), (0.25, 19.2), (0, 19.3)], True)
                k.ball(iron, 0.42, F(0, 20.5, 0.16), segs=8, rings=5)
                for q in (-1, 1):
                    k.box(trim, (0.35, 1.7, 0.2), (q * 0.85, 19.4, 0.06), F)
            k.box(wallc, (1.7, 1.0, 1.7), (x, 22.0, z), None, 0.15)
            k.box(trim, (1.6, 0.25, 1.6), (x, 23.0, z))
            k.ball(iron, 0.62, (x, 23.7, z), segs=8, rings=5)
    c0 = (-0.45, Z0)
    R = 7.1
    k.turned(wallc, [(R, U), (R, 18.9), (R + 0.2, 19.0), (R + 0.2, 19.4), (R - 0.3, 19.6), (R - 0.3, 21.4), (R + 0.1, 21.7), (R + 0.3, 22.0), (R + 0.3, 22.3), (R - 0.4, 22.4)], 24, (c0[0], 0, c0[1]), angle=25)
    for i in range(24):
        a = TAU * (i + 0.5) / 24
        F = facing(c0[0] + math.cos(a) * (R - 0.32), c0[1] + math.sin(a) * (R - 0.32), math.cos(a), math.sin(a))
        if i % 2:
            k.box(trim, (1.0, 1.1, 0.14), (0, 20.0, 0.03), F)
        else:
            k.box(trim, (0.34, 1.75, 0.3), (0, 19.6, 0.05), F)
    # The dome: a low cloister of glass panes between iron ribs, a flat top with its railing, the lantern.
    prof = [(R - 0.25, 22.4), (R - 0.35, 23.4), (R - 0.85, 24.6), (R - 1.75, 25.7), (R - 2.9, 26.5), (R - 3.9, 26.95)]
    k.turned(pale, prof, 24, (c0[0], 0, c0[1]), angle=35)
    for i in range(48):
        a = TAU * i / 48
        b = i % 2 == 0
        cs = 1 if b else math.cos(math.pi / 24)
        k.pipe(iron if b else iron2, [(c0[0] + math.cos(a) * (r + 0.03) * cs, y, c0[1] + math.sin(a) * (r + 0.03) * cs) for r, y in prof], 0.14 if b else 0.05, 3, caps=False)
        if b:
            k.box(iron, (0.36, 0.75, 0.36), (c0[0] + math.cos(a) * (R + 0.05), 22.3, c0[1] + math.sin(a) * (R + 0.05)), taper=0.4)
    for r, y in ((prof[1][0], prof[1][1]), (prof[2][0], prof[2][1]), (prof[3][0], prof[3][1]), (prof[4][0], prof[4][1])):
        k.turned(iron2, [(r + 0.02, y - 0.06), (r + 0.09, y), (r + 0.02, y + 0.06)], 24, (c0[0], 0, c0[1]), angle=60)
    r = prof[-1][0]
    k.turned(iron, [(r + 0.1, 26.85), (r + 0.3, 27.05), (r + 0.3, 27.35), (r - 0.4, 27.45), (1.6, 27.9), (1.5, 28.5)], 16, (c0[0], 0, c0[1]), angle=25)
    for i in range(8):
        a = TAU * i / 8
        k.box(iron, (0.4, 0.9, 0.4), (c0[0] + math.cos(a) * r, 27.4, c0[1] + math.sin(a) * r), taper=0.5)
    k.turned(iron, [(1.55, 28.4), (1.6, 28.8), (1.1, 29.0)], 8, (c0[0], 0, c0[1]), angle=20)
    k.turned(glass, [(0.85, 28.9), (0.85, 30.6)], 8, (c0[0], 0, c0[1]), angle=20)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(iron, [(c0[0] + math.cos(a) * 1.12, 28.9, c0[1] + math.sin(a) * 1.12), (c0[0] + math.cos(a) * 1.12, 30.6, c0[1] + math.sin(a) * 1.12)], 0.13, 4, caps=False)
    k.turned(iron, [(1.35, 30.5), (1.45, 30.8), (1.1, 31.1), (1.05, 31.5), (0.6, 32.1), (0.25, 32.4), (0.3, 32.7), (0.1, 33.0)], 8, (c0[0], 0, c0[1]), angle=25)
    k.ball(mat("zp_gold", 0xD0A03A, 0.4, 0.5), 0.28, (c0[0], 33.2, c0[1]), segs=8, rings=5)

    # ---- the two porches, south over the garden with a balcony, north with steps up to its doors.
    for e, x, inner in ((1, 14.0, 7.5), (-1, -14.0, -8.4)):
        h = 6.7
        # Its sides.
        for q in (-1, 1):
            S = facing((x + inner) / 2, Z0 + q * h, 0, q)
            l = abs(x - inner) / 2
            base(S, l)
            wall(k, wallc, S, -l, l, 5.0, 14.4, 0, 3)
            low(S, 0)
            for y, t in ((6.2, 3.4), (10.6, 1.9)):
                pane(k, trim, glass, S, 0, y, 0.75, t, 0.25)
            for s in (-l + 0.45, l - 0.45):
                flatcol(k, trim, S, s, 5.4, 12.8, 0.7, 0.2)
            k.cornice(trim, S, -l, l, [(0, 13.0), (0.15, 13.1), (0.15, 13.7), (0.7, 14.1), (0.75, 14.4), (0, 14.5)], True)
        F = facing(x, Z0, e, 0)
        base(F, h)
        wall(k, wallc, F, -h, h, 5.0, 14.4, 0, 3)
        k.cornice(trim, F, -h - 0.6, h + 0.6, [(0, 13.0), (0.15, 13.1), (0.15, 13.7), (0.7, 14.1), (0.75, 14.4), (0, 14.5)], True)
        teeth_row(k, trim, F, h - 0.1, 13.75, 0.35, 0.62, 0.24, 0.26, 0.35)
        # Three tall lights between piers, a balcony of twisted iron in the middle one's upper half.
        if e > 0:
            for s in (-2.9, 0, 2.9):
                low(F, s, 1.15 if s == 0 else 0.8, 3.9, None)
        for s, w in ((-2.75, 0.85), (0, 1.35), (2.75, 0.85)):
            y0, t = (5.7, 4.0) if e > 0 else (3.7, 5.4)
            k.poly(glass, F(s - w, y0, 0.12), F(s + w, y0, 0.12), F(s + w, y0 + t, 0.12), F(s - w, y0 + t, 0.12))
            k.poly(glass, F(s - w, 10.4, 0.12), F(s + w, 10.4, 0.12), F(s + w, 12.5, 0.12), F(s - w, 12.5, 0.12))
            for q in (-1, 1):
                for a, b in ((y0, y0 + t), (10.4, 12.5)):
                    upright(k, trim, F, s + q * (w + 0.14), a, b, 0.28, 0, 0.28)
            for q in ((-w / 3, w / 3) if s == 0 else (0,)):
                for a, b in ((y0, y0 + t), (10.4, 12.5)):
                    upright(k, door if a < 10 else iron2, F, s + q, a, b, 0.12, 0.1, 0.2)
            k.box(door, (2 * w, 0.16, 0.16), (s, y0 + t * 0.7, 0.15), F)
        k.box(trim, (8.0, 0.7, 0.35), (0, 9.7, 0.12), F)
        k.box(trim, (8.0, 0.4, 0.45), (0, 12.6, 0.12), F)
        for a in range(5):
            t = math.pi * (a / 4 - 0.5)
            k.box(iron, (0.16, 1.0, 0.16), (math.sin(t) * 0.8, 10.3, 0.35 + math.cos(t) * 0.45), F)
        k.ball(trim, 0.62, F(0, 10.0, 0.45), (1, 0.8, 1), 8, 5)
        for s in (-5.45, 5.45):
            upright(k, trim, F, s, 5.5, 12.8, 1.9, 0, 0.14)
            k.box(trim, (2.1, 0.5, 0.4), (s, 5.4, 0.12), F)
            k.grid(trim, [disc(F, q, g, s, 11.2, 12) for q, g in ((0.8, 0.14), (0.75, 0.32), (0.55, 0.32), (0.5, 0.18))], True, 25)
            k.ball(trim, 0.36, F(s, 11.2, 0.28), segs=8, rings=5)
            k.pipe(trim, [F(s, 10.2, 0.24), F(s, 8.9, 0.2)], [0.3, 0.05], 4)
            k.box(trim, (1.7, 0.5, 0.4), (s, 12.4, 0.14), F)
        # The pediment: arms among scrolls, zinc urns on its corners and a palm on its tip.
        k.poly(wallc, F(-h - 0.2, 14.5, 0.25), F(h + 0.2, 14.5, 0.25), F(0, 17.5, 0.25))
        for q in (-1, 1):
            k.pipe(trim, [F(q * (h + 0.95), 14.6, 0.55), F(0, 18.0, 0.55)], 0.36, 4)
            for i in range(9):
                t = (i + 0.6) / 9.4
                k.box(trim, (0.26, 0.24, 0.3), (q * (h + 0.4) * (1 - t), 14.42 + 3.1 * t, 0.5), F)
            k.pipe(trim, [F(q * (1.0 + 0.8 * i), 15.6 - 0.2 * i + 0.16 * (i % 2), 0.42) for i in range(5)], [0.36, 0.3, 0.26, 0.2, 0.08], 5)
            c = F(q * (h - 0.6), 0, -0.6)
            k.box(trim, (1.1, 1.5, 1.1), (c[0], 14.5, c[2]))
            urn(k, iron, c[0], 16.0, c[2], 1.8)
        k.box(trim, (1.3, 1.5, 0.4), (0, 15.0, 0.35), F, -0.15)
        k.box(trim, (0.9, 0.5, 0.4), (0, 16.5, 0.35), F, 0.4)
        c = F(0, 0, 0.1)
        k.box(trim, (1.2, 0.7, 1.2), (c[0], 17.6, c[2]))
        k.box(iron, (0.6, 1.5, 1.5), (c[0], 18.3, c[2]), taper=0.5)
        for q in (-1, 1):
            k.poly(iron2, F(q * (h + 0.7), 14.6, 0.5), F(0, 17.95, 0.5), F(0, 17.95, -abs(x - inner)), F(q * (h + 0.7), 14.6, -abs(x - inner)))
        if e > 0:  # the balcony on its brackets
            k.box(white, (8.6, 0.35, 1.7), (0, 5.2, 0.85), F)
            rail(k, white, F, -4.2, 4.2, 5.5, 1.05, 1.55, 0.36)
            for q in (-1, 1):
                k.box(white, (0.5, 1.15, 1.6), (q * 4.1, 5.5, 0.85), F)
                k.box(trim, (0.5, 1.0, 1.3), (q * 1.9, 4.2, 0.65), F, 0.2)
                k.box(trim, (0.5, 1.0, 1.3), (q * 3.9, 4.2, 0.65), F, 0.2)
        else:  # the steps, a lamp and a stone figure at each side
            for i in range(12):
                k.box(white, (8.4, 0.3, 0.42 * (12 - i)), (0, i * 0.3, 0.21 * (12 - i) + 0.1), F)
            for q in (-1, 1):
                k.box(trim, (1.3, 3.4, 5.2), (q * 4.9, 0, 2.6), F)
                k.box(white, (1.5, 0.3, 5.4), (q * 4.9, 3.4, 2.6), F)
                statue(k, white, F(q * 4.9, 3.7, 1.6), 2.6, 0, triangles=260)
                c = F(q * 6.4, 0, 3.4)
                k.turned(iron, [(0.5, 0), (0.5, 0.5), (0.2, 0.9), (0.12, 1.4), (0.09, 6.2)], 8, (c[0], 0, c[2]), angle=40)
                for t in (-1, 0, 1):
                    k.pipe(iron, [(c[0], 5.6, c[2]), (c[0], 6.1, c[2] + t * 0.9)], 0.06, 4)
                    k.box(mat("zp_lamp", 0xF3EDD8, 0.4), (0.42, 0.7, 0.42), (c[0], 6.2, c[2] + t * 0.9), taper=-0.25)
                    k.box(iron, (0.5, 0.3, 0.5), (c[0], 6.9, c[2] + t * 0.9), taper=0.7)
    return k.node("art-pavilion-zagreb", 5.0, 0.4, 12, broad=True)


BUILD = {"marko-zagreb": marko, "hnk-zagreb": hnk, "zagreb-cathedral": cathedral, "marian-column-zagreb": column, "art-pavilion-zagreb": pavilion}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
