"""Himeji Castle ( 1609 ) for City Drive: the white keep with its five curving roofs, twin gables and wave-shaped eaves, the three
small keeps and the galleries that tie them together, on battered stone, with the turrets and long plastered walls below.
  python himeji.py OUT id [preview]    ( x along the south front, heading 95.3 in icon-places.js; that front looks toward +z )
Outlines are OpenStreetMap's, heights measured from photos looked at only; tiles, plaster and stones are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin, cells  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402

V = np.array
# the ground round about, metres from the middle, every 15 m ( x -75 to 75 across, z -75 to 90 down )
GROUND = V([[-25, -23, -21, -21, -22, -24, -25, -25, -27, -32, -38], [-19, -16, -14, -15, -16, -16, -16, -16, -20, -25, -31], [-15, -11, -10, -9, -10, -11, -11, -11, -14, -20, -26],
            [-13, -10, -8, -5, -4, -6, -7, -8, -12, -18, -23], [-13, -10, -6, -2, 0, -2, -5, -9, -12, -19, -24], [-14, -10, -4, 0, 1, 0, -3, -9, -14, -19, -26],
            [-15, -10, -4, 0, 1, 0, -3, -9, -15, -20, -27], [-18, -11, -6, -3, -2, -4, -6, -11, -16, -21, -29], [-21, -16, -11, -9, -9, -10, -11, -13, -16, -21, -29],
            [-24, -20, -17, -16, -15, -15, -15, -15, -17, -23, -31], [-26, -25, -23, -22, -21, -19, -18, -19, -21, -27, -34], [-29, -28, -28, -27, -25, -23, -23, -23, -26, -33, -38]], float)


def ground(x, z):
    u, v = min(max((x + 75) / 15, 0), 9.999), min(max((z + 75) / 15, 0), 10.999)
    i, j, a, b = int(u), int(v), u % 1, v % 1
    y = (GROUND[j, i] * (1 - a) + GROUND[j, i + 1] * a) * (1 - b) + (GROUND[j + 1, i] * (1 - a) + GROUND[j + 1, i + 1] * a) * b
    off = math.hypot(max(-38 - x, 0, x - 22), max(-31 - z, 0, z - 14)) / 24                  # the game levels the ground under the keeps
    return y * min(1, off)


def tiles():
    """Round tiles in lines down the slope, their joints pointed with white plaster. 2.4 m square."""
    N = 512
    rnd = np.random.default_rng(1609)
    x, y = np.meshgrid((np.arange(N) + 0.5) / N, (np.arange(N) + 0.5) / N)
    u, v = (x * 6) % 1, (y * 8) % 1
    own = rnd.uniform(-1, 1, (8, 6))[(y * 8).astype(int), (x * 6).astype(int)]
    ridge = np.clip(1 - np.abs(u - 0.5) / 0.26, 0, 1)
    c = np.ones((N, N, 3)) * rgb(0x7c848d)
    c *= (0.72 + 0.50 * np.sqrt(ridge) + 0.05 * own + 0.05 * noise((N, N), 20, 20, rnd))[..., None]
    white = np.maximum((v < 0.13) * (ridge > 0), 0.65 * (np.abs(np.abs(u - 0.5) - 0.27) < 0.035))
    c += (rgb(0xd4d6d6) - c) * (0.75 * white)[..., None]
    return picture("hj_tiling", c, 0.7)


def plaster():
    N = 256
    rnd = np.random.default_rng(3)
    c = np.ones((N, N, 3)) * rgb(0xf0eee7) * (1 + 0.02 * noise((N, N), 60, 5, rnd) + 0.015 * noise((N, N), 30, 30, rnd))[..., None]
    return picture("hj_plaster", c, 0.85)


def rafters():
    """The plastered underside of the eaves: a white rib and a shaded gap, over and over. 2.4 m."""
    N = 128
    x, _ = np.meshgrid((np.arange(N) + 0.5) / N, np.arange(N))
    gap = np.clip((np.abs(((x * 4) % 1) - 0.5) - 0.22) * 14, 0, 1)
    return picture("hj_rafters", rgb(0xeeece5) * (1 - 0.34 * gap)[..., None], 0.85)


def lattice():
    """Thick white bars and the dark between them; 1 m holds four."""
    N = 128
    x, _ = np.meshgrid((np.arange(N) + 0.5) / N, np.arange(N))
    dark = np.clip((0.29 - np.abs(((x * 4) % 1) - 0.5)) * 20, 0, 1)
    return picture("hj_lattice", rgb(0xeeebe2) + (rgb(0x454442) - rgb(0xeeebe2)) * dark[..., None], 0.8)


def boulders():
    N = 768
    rnd = np.random.default_rng(12)
    gap, own = cells(N, 8, rnd, 1.25)
    c = rgb(0xad9d7f) * (0.80 + 0.42 * own[..., :1]) + (own[..., 1:2] > 0.68) * (rgb(0x8a8578) - rgb(0x9a8a6c)) * 0.8 + (own[..., 2:3] > 0.86) * (rgb(0x5f5b55) - rgb(0x9a8a6c)) * 0.8
    c = c * (1 + 0.10 * noise((N, N), 6, 6, rnd) + 0.08 * noise((N, N), 2, 2, rnd))[..., None]
    c *= (0.55 + 0.45 * np.clip(gap / 0.22, 0, 1))[..., None]
    return picture("hj_boulders", np.clip(c, 0, 1), 0.95)


def build(name):
    k = Kit()
    tile, wall, under, bars, rocks = Skin(tiles(), 2.4), Skin(plaster(), 9.0), Skin(rafters(), 2.4), Skin(lattice(), 1.0), Skin(boulders(), 9.5)
    edge, white, dark = mat("hj_tile_ends", 0x59606a, 0.7), mat("hj_whitewash", 0xf0eee7, 0.85), mat("hj_dark", 0x23252a, 0.7)
    sand = mat("hj_sand", 0xb7ab93, 0.97)

    def sheet(skin, rows, at):
        """A curved face: rows of points with ( across, along ) in metres for each, seen from the side where along is up."""
        n = len(rows[0])
        i0 = len(skin.pts)
        for r, q in zip(rows, at):
            skin.pts += [tuple(p) for p in r]
            skin.at += [(a / skin.size, b / skin.size) for a, b in q]
        for j in range(len(rows) - 1):
            for i in range(n - 1):
                a = i0 + j * n + i
                skin.faces.append((a, a + 1, a + n + 1, a + n))

    def around(cx, cz, turn=0.0):
        """The four sides of something standing at ( cx, cz ): each F( s, y, d ), d out from its middle; +z, +x, -z, -x."""
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        sides = []
        for tx, tz in ((1, 0), (0, -1), (-1, 0), (0, 1)):
            t = (tx * c - tz * s, tx * s + tz * c)
            sides.append(lambda q, y, d=0.0, t=t: (cx + t[0] * q - t[1] * d, y, cz + t[1] * q + t[0] * d))
        return sides

    def halves(i, w, d):
        return (w, d) if i % 2 == 0 else (d, w)

    def base(S, w, d, top, bottom, lean):
        """Battered stone, steeper toward the top like an open fan."""
        high = top - bottom
        for i, F in enumerate(S):
            L, D = halves(i, w, d)
            ts = [0, 0.25, 0.5, 0.75, 1]
            rows = []
            at = []
            for t in ts:
                f = lean * (1 - t) ** 1.6
                rows.append([F(e * (L + f), bottom + high * t, D + f) for e in (-1, 1)])
                at.append([(e * (L + f), high * t) for e in (-1, 1)])
            sheet(rocks, rows, at)

    def walls(S, w, d, y0, y1):
        for i, F in enumerate(S):
            L, D = halves(i, w, d)
            wall.poly(F(-L, y0, D), F(L, y0, D), F(L, y1, D), F(-L, y1, D))

    def grille(F, s, y, w, h, d):
        """A window behind thick white bars."""
        n = max(2, round(w * 4)) / 4
        i = len(bars.pts)
        bars.pts += [F(s - w / 2, y, d + 0.05), F(s + w / 2, y, d + 0.05), F(s + w / 2, y + h, d + 0.05), F(s - w / 2, y + h, d + 0.05)]
        bars.at += [(0, 0), (n, 0), (n, 1), (0, 1)]
        bars.faces.append((i, i + 1, i + 2, i + 3))
        k.box(white, (w + 0.24, 0.12, 0.14), (s, y - 0.12, d + 0.05), F)

    def bell(F, s, y, d):
        """A flame-headed window in a black frame."""
        out = [(-0.75, 0), (0.75, 0), (0.62, 0.9), (0.5, 1.3), (0.2, 1.55), (0, 1.75), (-0.2, 1.55), (-0.5, 1.3), (-0.62, 0.9)]
        k.poly(dark, *[F(s + a, y + b, d + 0.05) for a, b in out])
        k.poly(white, *[F(s + a * 0.72, y + 0.12 + b * 0.8, d + 0.08) for a, b in out])
        k.box(dark, (0.1, 1.2, 0.05), (s, y + 0.1, d + 0.1), F)

    def skirt(S, eave, y, inner, rise, below, waves={}, lift=0.65, thick=0.5, plain=False):
        """One roof all round: from the eave's half sizes up to the inner ones; waves = { side: ( half, high ) } for a wave-shaped eave."""
        for i in range(4):
            F = S[i]
            (L0, D0), (L1, D1), (Lb, Db) = halves(i, *eave), halves(i, *inner), halves(i, *below)
            wave = waves.get(i)
            n = 30 if wave else 8 if plain else 12
            us = np.linspace(-1, 1, n + 1)
            ts = np.linspace(0, 1, 7 if wave else 3 if plain else 4)
            slope = math.hypot(D0 - D1, rise)

            def bump(s):
                return 0.0 if not wave or abs(s) >= wave[0] else wave[1] * (0.5 + 0.5 * math.cos(math.pi * abs(s / wave[0]) ** 0.86))

            def high(u, t):
                s = u * (L0 + (L1 - L0) * t)
                plain = rise * (0.72 * t + 0.28 * t * t) + lift * abs(u) ** 6 * (1 - t) ** 2
                return s, y + max(plain, bump(s))
            rows, at = [], []
            for t in ts:
                pts = [high(u, t) for u in us]
                rows.append([F(s, h, D0 + (D1 - D0) * t) for s, h in pts])
                at.append([(s, slope * t) for s, _ in pts])
            sheet(tile, rows, at)
            lip = [high(u, 0) for u in us]
            for a, b in zip(lip, lip[1:]):
                k.poly(edge, F(a[0], a[1] - 0.2, D0), F(b[0], b[1] - 0.2, D0), F(b[0], b[1] + 0.03, D0), F(a[0], a[1] + 0.03, D0))
                k.poly(white, F(a[0], a[1] - thick, D0 - 0.05), F(b[0], b[1] - thick, D0 - 0.05), F(b[0], b[1] - 0.2, D0 - 0.05), F(a[0], a[1] - 0.2, D0 - 0.05))
            tb = (D0 - Db) / (D0 - D1)
            over = rise * (0.72 * tb + 0.28 * tb * tb)
            foot = [(s * Lb / L0, y + min(0.35 + bump(s), max(over, bump(s)) - 0.25)) for s, _ in lip]
            sheet(under, [[F(s, h, Db) for s, h in foot], [F(s, h - thick, D0 - 0.05) for s, h in lip]], [[(s, 0) for s, _ in lip], [(s, D0 - Db) for s, _ in lip]])
            if wave:
                m = [(s, h) for s, h in foot if abs(s) < wave[0]]
                m = [(s, h) for s, h in m if h > y + 0.5]
                wall.poly(F(m[0][0], y + 0.44, Db), F(m[-1][0], y + 0.44, Db), *[F(s, h, Db) for s, h in reversed(m)])
                k.pipe(edge, [F(0, y + wave[1] + 0.12, D0 + 0.05), F(0, y + wave[1] + 0.15, D1 + (D0 - D1) * 0.45)], 0.2, 6)
                k.box(edge, (0.6, 0.75, 0.22), (0, y + wave[1] + 0.02, D0 + 0.05), F, 0.45)
        for i in range(4):
            F = S[i]
            (L0, D0), (L1, D1) = halves(i, *eave), halves(i, *inner)
            pts = [F(L0 + (L1 - L0) * t, y + rise * (0.72 * t + 0.28 * t * t) + lift * (1 - t) ** 2 + 0.12, D0 + (D1 - D0) * t) for t in (0, 0.3, 0.65, 1)]
            k.pipe(edge, pts, 0.24, 6)
            k.ball(edge, 0.3, pts[0], segs=5, rings=4)

    def gable(F, s, y, half, high, front, back, windows=0, fine=8):
        """A curved gable standing on a roof: its white face, thick white boards, tiles each side of its ridge."""
        ts = np.linspace(0, 1, fine)
        line = [(half * t, y + high * (0.55 * (1 - t) + 0.45 * (1 - t) ** 2.2)) for t in ts]
        run = [0.0]
        for a, b in zip(line, line[1:]):
            run.append(run[-1] + math.dist(a, b))
        deep = min(0.75, high * 0.2)
        left, right = [(s - a, h) for a, h in line], [(s + a, h) for a, h in line]
        for e, pts in ((-1, left), (1, right)):
            over = []
            for (a, h), r in zip(pts, run):
                over.append((F(a, h, back), F(a, h, front)) if e > 0 else (F(a, h, front), F(a, h, back)))
            rows = [list(q) for q in reversed(over)]
            sheet(tile, rows, [[(0, -r), (front - back, -r)] for r in reversed(run)])
            for (a, h), (b, g) in zip(pts, pts[1:]):
                q = [(a, h + 0.05), (b, g + 0.05), (b, g - 0.2), (a, h - 0.2)]
                w = [(a, h - 0.2), (b, g - 0.2), (b, g - 0.2 - deep), (a, h - 0.2 - deep)]
                if e > 0:
                    q, w = q[::-1], w[::-1]
                k.poly(edge, *[F(p, c, front) for p, c in q])
                k.poly(white, *[F(p, c, front - 0.06) for p, c in w])
                k.poly(white, *[F(p, c, f) for (p, c), f in ((w[0], front - 0.06), (w[1], front - 0.06), (w[1], front - 0.7), (w[0], front - 0.7))])
            k.pipe(edge, [F(a, h + 0.1, front - 0.25) for a, h in pts], 0.17, 4)
        wall.poly(*[F(a, h - 0.15, front - 0.7) for a, h in left[::-1][:-1] + right])
        k.pipe(edge, [F(s, y + high + 0.15, front + 0.1), F(s, y + high + 0.15, back)], 0.27, 6)
        k.box(edge, (0.85, 1.0, 0.25), (s, y + high - 0.1, front + 0.1), F, 0.4)
        k.box(white, (0.5, 0.8, 0.12), (s, y + high - deep - 0.95, front - 0.1), F)      # the hanging fish board
        for j in range(windows):
            grille(F, s + (j - (windows - 1) / 2) * 1.35, y + high * 0.14, 0.75, min(1.1, high * 0.26), front - 0.7)

    def dolphin(F, s, y, e, size):
        """The tiger-headed fish at the end of a ridge, its tail in the air."""
        pts = [F(s + e * a * size, y + b * size) for a, b in ((-0.25, 0.1), (0.05, 0.35), (0.12, 0.8), (-0.05, 1.25), (0.1, 1.65))]
        k.pipe(edge, pts[:3], 0.36 * size, 6, 0.24 * size)
        k.pipe(edge, pts[2:], 0.24 * size, 6, 0.06 * size)
        k.poly(edge, pts[3], F(s + e * 0.55 * size, y + 1.85 * size), pts[4])
        k.poly(edge, pts[4], F(s - e * 0.45 * size, y + 1.9 * size), pts[3])

    def crown(S, w, d, y, over, rise, below, across=False, waves={}, fish=0.0, lift=0.6, plain=False):
        """The top roof: a skirt, and a gabled roof standing on it; its ridge along x, or along z if across."""
        T = S[1:] + S[:1] if across else S
        if across:
            w, d = d, w
            below = (below[1], below[0])
        iw, idp = w - over * 0.85, d * 0.60
        low = rise * 0.36
        skirt(T, (w, d), y, (iw, idp), low, below, waves, lift, 0.35 if plain else 0.5, plain)
        for i in (1, 3):
            gable(T[i], 0, y + low - 0.05, idp, rise - low, iw + 0.45, 0, fine=4 if plain else 6)
        F = T[0]
        k.box(edge, (iw * 2 + 0.8, 0.55, 0.45), (0, y + rise - 0.1, 0), F)
        if fish:
            for e in (-1, 1):
                dolphin(F, e * (iw + 0.1), y + rise + 0.35, -e, fish)

    # ---- the great keep
    S = around(0, -0.4)
    top = 14.85
    base(S, 14.8, 12.3, top, -1.0, 4.4)
    T = [  # each storey: half sizes, foot, eave, the eave's half sizes
        ((14.8, 12.3), 0.0, 4.9, (17.7, 15.2)), ((13.6, 11.2), 5.6, 9.8, (16.3, 13.9)), ((11.7, 9.3), 10.6, 15.0, (14.3, 11.9)),
        ((9.5, 7.2), 15.8, 20.6, (12.1, 9.8)), ((6.8, 4.9), 21.6, 27.0, (9.1, 7.2))]
    for (half, y0, y1, _) in T:
        walls(S, *half, top + y0, top + y1 + 0.45)
    for i, (half, y0, y1, eave) in enumerate(T[:4]):
        skirt(S, eave, top + y1, T[i + 1][0], (2.0, 2.4, 2.5, 2.6)[i], half, {0: (7.6, 2.3)} if i == 1 else {1: (4.2, 1.5), 3: (4.2, 1.5)} if i == 3 else {})
    crown(S, 9.1, 7.2, top + 27.0, 2.3, 4.5, (6.8, 4.9), waves={0: (3.9, 1.1), 2: (3.9, 1.1)}, fish=1.15)
    for i in (0, 2):
        F = S[i]
        for s in (-7.1, 7.1):
            gable(F, s, top + 15.2, 4.6, 4.2, 11.3, 6.5, windows=2)
        gable(F, 0, top + 20.9, 4.8, 3.3, 9.0, 4.4)
        for s in (-10.4, -6.6, -2.3, 2.0, 6.0, 10.2):
            for e in (-0.5, 0.5):
                grille(F, s + e, top + 1.7, 0.8, 1.5, 12.3)
        for s in (-10.6, -6.8, 7.4, 11.0) + (() if i == 0 else (-2.5, 2.5)):
            for e in (-0.5, 0.5):
                grille(F, s + e, top + 6.9, 0.8, 1.5, 11.2)
        if i == 0:                                                                              # the long barred window under the wave
            k.box(white, (10.8, 3.5, 0.7), (0, top + 6.0, 11.4), F)
            grille(F, 0, top + 6.35, 10.2, 2.9, 11.75)
        for s in (-9.0, -5.0, 5.0, 9.0):
            for e in (-0.5, 0.5):
                grille(F, s + e, top + 12.4, 0.75, 1.3, 9.3)
        for s in (-2.8, 3.0):
            for e in (-0.5, 0.5):
                grille(F, s + e, top + 18.0, 0.75, 1.2, 7.2)
    for i in (1, 3):
        F = S[i]
        gable(F, 0, top + 10.5, 10.0, 7.6, 14.9, 8.0, windows=3)
        gable(F, 0, top + 5.2, 4.6, 3.6, 16.6, 12.0, windows=1) if i == 3 else None
        for s in (-8.6, -4.4, 0, 4.4, 8.6):
            for e in (-0.5, 0.5):
                grille(F, s + e, top + 1.7, 0.8, 1.5, 14.8)
                if abs(s) > 6 or i == 1:
                    grille(F, s + e, top + 6.9, 0.8, 1.5, 13.6)
        for s in (-3.0, 3.0):
            grille(F, s, top + 18.4, 0.8, 1.1, 9.5)
    for i, F in enumerate(S):                                                                   # the look-out: dark openings, white shutters between
        L, D = halves(i, 6.8, 4.9)
        n = 5 if i % 2 == 0 else 3
        for j in range(n):
            s = (j - (n - 1) / 2) * 1.95
            k.box(dark, (0.85, 1.7, 0.1), (s, top + 23.1, D), F)
            k.box(white, (0.9, 1.7, 0.12), (s + 0.95, top + 23.1, D + 0.04), F)
        k.box(white, (n * 1.95 + 0.6, 0.16, 0.3), (0.4, top + 22.9, D), F)
        k.box(white, (n * 1.95 + 0.6, 0.16, 0.2), (0.4, top + 24.85, D), F)
        L, D = halves(i, 14.8, 12.3)
        for e in (-1, 1):                                                                       # the stone-dropping chutes at its corners
            s0, s1 = e * L, e * (L - 3.2)
            a, b = min(s0, s1), max(s0, s1)
            wall.poly(F(a, top + 0.1, D + 0.75), F(b, top + 0.1, D + 0.75), F(b, top + 1.5, D + 0.02), F(a, top + 1.5, D + 0.02))
            for s in (a, b):
                k.poly(white, F(s, top + 0.1, D), F(s, top + 0.1, D + 0.75), F(s, top + 1.5, D + 0.02))
            k.poly(white, F(a, top + 0.1, D), F(b, top + 0.1, D), F(b, top + 0.1, D + 0.75), F(a, top + 0.1, D + 0.75))

    # ---- the small keeps
    low = top - 2.3

    def small(cx, cz, w, d, tall, across, bottom, wave):
        S = around(cx, cz)
        base(S, w, d, low, bottom, 2.6)
        a, b = (w - 0.9, d - 0.9), (w - 2.1, d - 1.9)
        y1, y2, y3 = low + 4.0, low + 7.7 * tall, low + 11.6 * tall
        walls(S, w, d, low, y1 + 0.4)
        walls(S, *a, y1, y2 + 0.4)
        walls(S, *b, y2, y3 + 0.4)
        skirt(S, (w + 1.3, d + 1.3), y1, a, 1.2, (w, d), lift=0.45, thick=0.4)
        skirt(S, (a[0] + 1.6, a[1] + 1.6), y2, b, 1.5, a, {i: (2.9, 1.0) for i in wave}, lift=0.5, thick=0.4)
        crown(S, b[0] + 1.4, b[1] + 1.4, y3, 1.4, 2.9, b, across, fish=0.7, lift=0.5)
        for i, F in enumerate(S):
            L, D = halves(i, w, d)
            for s in (-L * 0.5, 0, L * 0.5):
                grille(F, s, low + 1.5, 0.95, 1.3, D)
                grille(F, s * 0.85, y1 + 1.6, 0.95, 1.2, D - 0.9)
            L, D = halves(i, *b)
            for s in (-1.15, 1.15):
                bell(F, s, y2 + 1.7, D)
            if i not in wave:
                gable(F, 0, y2 + 0.1, 2.6, 2.1, halves(i, *a)[1] + 1.2, D - 0.2)

    small(-27.8, -3.0, 5.6, 5.0, 1.0, False, -7, (0, 2))
    small(-32.4, -20.5, 5.4, 6.0, 1.10, True, -9, (1, 3))
    small(5.4, -25.6, 4.7, 4.3, 0.98, False, -8, (0, 2))

    def hall(cx, cz, w, d, foot, high, turn=0.0, bottom=None, two=False, over=1.1, rise=None, fish=0.0):
        """A white gallery or turret, its ridge along its length."""
        S = around(cx, cz, turn)
        if bottom is not None:
            base(S, w, d, foot, bottom, (foot - bottom) * 0.2)
        walls(S, w, d, foot, foot + high + 0.4)
        if two:
            skirt(S, (w + 0.9, d + 0.9), foot + high * 0.48, (w - 0.02, d - 0.02), 0.6, (w, d), lift=0.2, thick=0.3, plain=True)
        crown(S, w + over, d + over, foot + high, over + 0.4, rise or (d + over) * 0.62, (w, d), lift=0.35, fish=fish, plain=True)
        for i, F in enumerate(S):
            L, D = halves(i, w, d)
            n = max(1, int(L * 2 / 4.2))
            for j in range(n):
                s = (j + 0.5 - n / 2) * L * 2 / n
                for y in ((foot + high * 0.16, foot + high * 0.66) if two else (foot + high * 0.42,)):
                    grille(F, s, y, 1.25, 0.85, D)

    hall(-27.9, -11.6, 4.0, 4.4, low, 6.2, 0, -8, True)
    hall(-12.5, -26.0, 15.0, 3.2, low, 6.2, 0, -9, True)
    hall(6.1, -17.2, 3.4, 4.6, low, 6.0, 0, -7, True)
    hall(-18.3, -1.6, 3.6, 1.9, 11.0, 6.4, 0, -1, True)
    hall(-16.8, -18.4, 4.0, 4.0, 4.0, 5.0, 0, -4)

    # ---- the terrace in front, and what stands on the slopes
    terrace = [(8.2, 62.0), (8.9, 55.8), (18.8, 56.9), (28.8, 15.6), (22, 13), (-35, 13), (-45.7, 4.2), (-55.7, 5.0), (-56.2, 26.3), (-60.9, 27.1), (-54.3, 43.7), (-44.1, 39.2), (-30.8, 60.8)]
    k.poly(sand, *[(x, 0.0, z) for x, z in terrace])
    mid = V((-15.0, 32.0))
    for a, b in zip(terrace, terrace[1:] + terrace[:1]):
        if a[1] == 13 and b[1] == 13:
            continue
        a, b = V(a), V(b)
        fa, fb = [p + (p - mid) / np.linalg.norm(p - mid) * 3.2 for p in (a, b)]
        rocks.poly((fb[0], -20, fb[1]), (fa[0], -20, fa[1]), (a[0], 0.05, a[1]), (b[0], 0.05, b[1]))

    def fence(path, level=None, high=2.3):
        """A long plastered wall with its own little tiled roof."""
        for a, b in zip(path, path[1:]):
            long = math.dist(a, b)
            m = max(1, round(long / 12)) if level is None else 1
            for j in range(m):
                p, q = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (j / m, (j + 1) / m)]
                y = level if level is not None else max(ground(*p), ground(*q)) + 0.3
                l = math.dist(p, q)
                F = around((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])))
                for G in (F[0], F[2]):
                    wall.poly(G(-l / 2, y, 0.25), G(l / 2, y, 0.25), G(l / 2, y + high, 0.25), G(-l / 2, y + high, 0.25))
                    sheet(tile, [[G(-l / 2, y + high - 0.1, 0.75), G(l / 2, y + high - 0.1, 0.75)], [G(-l / 2, y + high + 0.5, 0), G(l / 2, y + high + 0.5, 0)]], [[(0, 0), (l, 0)], [(0, 0.95), (l, 0.95)]])
                    k.poly(white, G(l / 2, y + high - 0.1, 0.75), G(-l / 2, y + high - 0.1, 0.75), G(-l / 2, y + high - 0.1, 0.2), G(l / 2, y + high - 0.1, 0.2))
                    if level is None:
                        rocks.poly(G(-l / 2, y - 6, 0.7), G(l / 2, y - 6, 0.7), G(l / 2, y, 0.3), G(-l / 2, y, 0.3))
                    for i in range(int(l / 3)):
                        s = (i + 0.5) * l / int(l / 3) - l / 2
                        k.box(dark, (0.26, 0.42, 0.04), (s, y + 1.0, 0.25), G)
                for G in (F[1], F[3]):
                    k.poly(white, G(-0.25, y, l / 2), G(0.25, y, l / 2), G(0.25, y + high, l / 2), G(0, y + high + 0.45, l / 2), G(-0.25, y + high, l / 2))
                k.box(edge, (l, 0.28, 0.3), (0, y + high + 0.42, 0), F[0])

    fence([(28.4, 17.0), (18.6, 56.4), (9.0, 55.4), (8.0, 61.6), (-30.4, 60.4), (-43.9, 38.7), (-54.0, 43.0), (-60.3, 27.4)], 0.0)
    for path in ([(-36.7, -42.9), (-40.7, -33.1), (-44.8, -23.1)], [(-48.8, -17.7), (-47.1, -11.5), (-46.6, 2.6)], [(-34.7, -53.1), (-48.9, -59.7), (-62.7, -57.9)],
                 [(18.4, -25.0), (32.2, -25.7)], [(27.2, 62.7), (34.7, 38.8)], [(43.8, -22.4), (49.0, -19.9), (46.6, -11.7)], [(39.7, 19.4), (48.2, 22.7)], [(35.6, -9.4), (33.5, -0.7)]):
        fence(path)
    for cx, cz, w, d, turn, high in ((-49.0, 72.0, 11.5, 4.0, 61, 5.0), (42.2, 60.1, 11.7, 4.4, 12, 4.6), (22.0, 67.8, 5.6, 4.6, 13, 5.6), (40.7, 5.1, 5.3, 4.3, -71, 4.6), (51.6, 30.0, 11.0, 4.4, 19, 5.0),
                                     (35.0, -17.0, 6.2, 3.3, -72, 4.4), (-52.4, -45.2, 9.1, 3.3, 9, 4.2), (-20.1, -45.4, 6.9, 3.4, 7, 5.0), (-31.6, -47.3, 4.9, 4.4, 24, 6.0), (20.2, -45.3, 5.2, 4.6, 25, 6.0),
                                     (-5.5, -40.5, 7.4, 3.9, -10, 5.0), (8.3, -43.6, 7.0, 3.9, -18, 5.0), (-43.8, -17.3, 4.3, 4.3, 1, 4.6), (29.0, 6.5, 7.6, 3.6, 3, 4.4), (-54.5, 36.0, 6.0, 3.6, 70, 5.4)):
        g0 = [ground(cx + a, cz + b) for a in (-4, 4) for b in (-4, 4)]
        foot = 0.0 if (cx, cz) == (-54.5, 36.0) else max(g0) + 2.0
        hall(cx, cz, w, d, foot, high, turn, min(min(g0) - 3, foot - 5))
    return together(name, [tile.solid("tile"), wall.solid("wall"), under.solid("under"), bars.solid("bars"), rocks.solid("rocks"), k.node("solid", ground=False)], 5.0, 0.5)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/hj", (-6, 24, 0), 62, [(0, 6), (325, 12)], 1000)
    export(os.path.join(out, name + ".glb"), [node])
