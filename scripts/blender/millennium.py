"""Chinatown's Millennium Gate over West Pender Street, Vancouver (2002), for City Drive: four tall stone posts, three roofs of
orange tile on dark brackets, painted beams with latticed openings, a blue name board, a stone lion at each side.
  python millennium.py OUT chinatown-gate [preview]    ( x along the gate, z out to the west; heading 195.6 in icon-places.js )
The line of it is OpenStreetMap's, the rest measured from photos looked at only; every picture on it is painted here."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import blur, carve, look, noise, picture, rgb, solid, together  # noqa: E402
from sculpt import egg, limb, melt  # noqa: E402

TAU = math.tau
IN, OUT = 3.55, 9.0                                                                # where the posts stand
# each bay: from, to, then heights: foot of its painted beams, of the pictures, of the openings, top of the beams, eave, ridge
MID = (-IN, IN, 7.62, 8.02, 8.74, 9.98, 10.95, 13.05)
SIDE = (IN, OUT, 6.38, 6.78, 7.44, 8.62, 9.35, 11.35)
FONT = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"
PX = 120                                                                           # to the metre, on the beams


def openings(bay):
    """[ ( x0, x1 ) ] of the latticed openings, from the bay's middle."""
    if bay is MID:
        return [(-2.95, -1.55), (1.55, 2.95)]
    return [(-2.28, -0.88), (-0.70, 0.70), (0.88, 2.28)]


def beam(bay):
    """The painted face of a bay's beams: gold line over green, a row of little pictures, flowers in the panels. ( y down )"""
    x0, x1, foot, low, high, top = bay[:6]
    W, H = int((x1 - x0) * PX), int((top - foot) * PX)
    rnd = np.random.default_rng(2002 + W)
    X = (np.arange(W) + 0.5) / PX - (x1 - x0) / 2
    Y = top - (np.arange(H) + 0.5) / PX
    X, Y = np.meshgrid(X, Y)
    green, gold, blue = rgb(0x4d7360), rgb(0xb9a052), rgb(0x2f4f66)
    # a small all-over scroll of gold on green
    a = np.sin(X * 34 + 1.6 * np.sin(Y * 21)) * np.sin(Y * 38 + 1.6 * np.sin(X * 19))
    c = green + (gold - green) * (0.62 * np.clip(a * 2.2 - 0.25, 0, 1))[..., None]
    lined = np.zeros((H, W), bool)
    for y, t in ((foot, 0.05), (low, 0.045), (high, 0.045), (top, 0.05), (foot + 0.2, 0.012)):
        lined |= np.abs(Y - y) < t
    # the row of pictures
    n = 7 if bay is MID else 5
    row = (Y > low + 0.07) & (Y < high - 0.07)
    step = (x1 - x0 - 0.9) / n
    at = (X + (x1 - x0 - 0.9) / 2) / step
    who = np.floor(at).astype(int)
    ok = row & (who >= 0) & (who < n)
    u, v = (at - who - 0.5) * step, Y - (low + high) / 2
    tones = [rgb(h) for h in (0x37543f, 0x6b3a2c, 0x274a6a, 0x4f4a2a, 0x2c5c58)]
    for i in range(n):
        m = ok & (who == i)
        box = m & (np.abs(u) < 0.27) & (np.abs(v) < 0.25)
        c[m & (np.abs(u) >= 0.31)] = (gold * 0.45 + green * 0.55)
        c[box] = tones[(i * 2 + (bay is MID)) % 5]
        lined |= m & (np.abs(u) < 0.31) & ~box
        f = sum(np.exp(-(((u - p) / r) ** 2 + ((v - q) / s) ** 2)) for p, q, r, s in zip(rnd.uniform(-0.12, 0.12, 6), rnd.uniform(-0.14, 0.12, 6), rnd.uniform(0.03, 0.09, 6), rnd.uniform(0.03, 0.09, 6)))
        k = np.clip(f * 1.7 - 0.7, 0, 1)[..., None] * box[..., None]
        c += (rgb((0xd8c48a, 0xc98f4c, 0xc9d0c0)[i % 3]) - c) * 0.85 * k
    # the foot band: long lozenges of blue between gold flowers
    band = (Y > foot + 0.09) & (Y < low - 0.06)
    p = np.abs((X / 1.05) % 1 - 0.5)
    c[band & (p < 0.36)] = blue
    q = band & (p < 0.36) & (np.sin(X * 60) * np.sin(Y * 60) > 0.45)
    c[q] = gold * 0.9
    lined |= band & (np.abs(p - 0.38) < 0.025)
    # round the openings: green board with a gold line, and the posts between them
    for a0, a1 in openings(bay):
        d = np.maximum(np.maximum(a0 - X, X - a1), np.maximum(high + 0.12 - Y, Y - (top - 0.17)))
        c[(d < 0.05) & (d > 0)] = gold
        c[d <= 0] = rgb(0x1c2622)
    c[lined] = gold
    c *= (1 + 0.10 * noise((H, W), 40, 40, rnd))[..., None]
    c *= (1 - 0.30 * np.clip((Y - (top - 0.35)) / 0.35, 0, 1))[..., None]             # soot under the eaves
    return c


def board(text):
    """Gold on blue in a gold frame, read from the right."""
    W, H = 432, 176
    im = Image.new("RGB", (W, H), (190, 150, 70))
    d = ImageDraw.Draw(im)
    d.rectangle((8, 8, W - 9, H - 9), fill=(66, 62, 34))
    d.rectangle((16, 16, W - 17, H - 17), fill=(24, 58, 124))
    size = 104 if len(text) == 3 else 88
    f = ImageFont.truetype(FONT, size)
    for i, ch in enumerate(text):
        x = W - 24 - (i + 0.5) * (W - 48) / len(text)
        d.text((x, H / 2), ch, font=f, fill=(222, 206, 150), anchor="mm", stroke_width=1, stroke_fill=(222, 206, 150))
    return np.asarray(im, float) / 255


def sheet():
    """One picture for the beams and both boards; and where each part of it is ( u0, v0, u1, v1 )."""
    S = 1024
    c = np.ones((S, S, 3)) * rgb(0x4d7360)
    at, y = {}, 0
    for key, a in (("mid", beam(MID)), ("side", beam(SIDE)), ("west", board("千禧門")), ("east", board("繼往開來"))):
        h, w = a.shape[:2]
        x = 440 if key == "east" else 0
        if key == "east":
            y -= h + 4
        c[y:y + h, x:x + w] = a
        at[key] = (x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S)
        y += h + 4
    assert y <= S, y
    return picture("cg_painted", np.clip(c, 0, 1), 0.62), at


def tiles():
    """Glazed tile the colour of oranges: a course every 0.3 m, each its own shade, dust in the channels. 3 m square."""
    N = 512
    rnd = np.random.default_rng(9)
    y, x = np.mgrid[0:N, 0:N]
    row, col = y * 10 // N, x * 12 // N
    c = np.ones((N, N, 3)) * rgb(0xc87830) * (1 + 0.13 * rnd.uniform(-1, 1, (10, 12))[row, col])[..., None]
    c += (rgb(0x8a4a20) - c) * (0.45 * np.clip(noise((N, N), 60, 60, rnd) - 0.1, 0, 1))[..., None]
    c *= (1 - 0.42 * ((y * 10 % N) > N * 0.86))[..., None]
    c += (rgb(0xe5a565) - c) * (0.30 * ((y * 10 % N) < N * 0.2))[..., None]
    return picture("cg_tiles", np.clip(c, 0, 1), 0.38)


def post():
    """Pale grey stone, faintly speckled; red writing down the front of it; its carved head. Round once, 13 m up. ( u 0.25 is west )"""
    H, W = 2048, 256
    rnd = np.random.default_rng(4)
    v = (1 - (np.arange(H) + 0.5) / H)[:, None] * np.ones((1, W)) * 13.2
    u = np.ones((H, 1)) * (np.arange(W) + 0.5) / W
    c = np.ones((H, W, 3)) * rgb(0xc9c8c1) * (1 + 0.05 * noise((H, W), 90, 40, rnd) + 0.05 * noise((H, W), 1.2, 1.2, rnd))[..., None]
    head = v > 11.95
    curl = np.sin(u * TAU * 6 + 2.2 * np.sin(v * 9)) * np.sin(v * 15 + 1.8 * np.sin(u * TAU * 5))
    c[head] = (c * (0.90 + 0.12 * np.clip(curl * 1.6, -1, 1))[..., None])[head]
    c *= (1 - 0.35 * (np.abs(v - 11.95) < 0.03) - 0.35 * (np.abs(v - 13.05) < 0.03))[..., None]
    c *= (1 - 0.22 * np.clip(1 - v / 1.2, 0, 1) * np.clip(0.5 + noise((H, W), 20, 20, rnd), 0, 1))[..., None]
    return picture("cg_post", np.clip(c, 0, 1), 0.7)


def brush():
    """Red strokes in a column, too small to read from the street."""
    W, H = 64, 768
    rnd = np.random.default_rng(88)
    c = np.ones((H, W, 3)) * rgb(0xc9c8c1)
    for i in range(16):
        y0 = 6 + i * 47.5
        for _ in range(7):
            if rnd.random() < 0.55:
                y, a, b = rnd.uniform(4, 36), *np.sort(rnd.uniform(10, 54, 2))
                c[int(y0 + y):int(y0 + y) + 4, int(a):int(max(b, a + 14))] = rgb(0xa8443c)
            else:
                x, a, b = rnd.uniform(12, 50), *np.sort(rnd.uniform(2, 40, 2))
                c[int(y0 + a):int(y0 + max(b, a + 12)), int(x):int(x) + 4] = rgb(0xa8443c)
    return picture("cg_writing", c, 0.7)


def lion(P):
    """A guardian lion sitting up, its head turned to the street, curls all over its mane; a ball under one paw. 1 high, faces +z."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    X = np.abs(x)
    S = np.stack([X, y, z], -1)
    d = limb(P, (0, 0.22, -0.16), (0, 0.50, 0.06), 0.20, 0.17)
    d = melt(d, egg(S, (0.15, 0.15, -0.12), (0.12, 0.17, 0.20)), 0.04)
    d = melt(d, limb(S, (0.17, 0.05, -0.05), (0.19, 0.045, 0.14), 0.06, 0.05), 0.02)
    d = melt(d, limb(S, (0.125, 0.45, 0.10), (0.135, 0.07, 0.20), 0.072, 0.058), 0.03)
    d = melt(d, egg(S, (0.135, 0.045, 0.245), (0.075, 0.05, 0.085)), 0.02)
    d = melt(d, egg(P, (0.14, 0.09, 0.27), (0.09, 0.09, 0.09)), 0.008)
    a = 0.30                                                                       # the head looks a little inward
    q = P - np.array((0, 0.74, 0.10))
    Q = np.stack([np.cos(a) * q[..., 0] - np.sin(a) * q[..., 2], q[..., 1], np.sin(a) * q[..., 0] + np.cos(a) * q[..., 2]], -1)
    R = np.stack([np.abs(Q[..., 0]), Q[..., 1], Q[..., 2]], -1)
    mane = egg(Q, (0, 0.0, -0.05), (0.245, 0.25, 0.20))
    th, ph = np.arctan2(Q[..., 0], Q[..., 2] + 0.05), np.arcsin(np.clip(Q[..., 1] / (np.linalg.norm(Q, axis=-1) + 1e-6), -1, 1))
    mane = mane - 0.022 * np.cos(th * 9) * np.cos(ph * 10)
    d = melt(d, mane, 0.02)
    f = egg(Q, (0, 0.0, 0.08), (0.165, 0.165, 0.15))
    f = melt(f, egg(R, (0.055, -0.03, 0.215), (0.075, 0.05, 0.06)), 0.02)            # the muzzle
    f = melt(f, egg(Q, (0, 0.025, 0.25), (0.05, 0.035, 0.035)), 0.01)
    f = melt(f, limb(R, (0.03, 0.10, 0.205), (0.12, 0.115, 0.15), 0.030, 0.026), 0.012)
    f = -melt(-f, limb(R, (0.0, -0.095, 0.27), (0.085, -0.085, 0.215), 0.026, 0.020), 0.008)   # its mouth open
    f = melt(f, egg(Q, (0, -0.145, 0.17), (0.085, 0.035, 0.08)), 0.01)
    f = np.minimum(f, egg(R, (0.075, 0.055, 0.205), (0.030, 0.030, 0.030)))
    d = melt(d, f, 0.008)
    d = melt(d, egg(R, (0.17, 0.14, 0.03), (0.045, 0.06, 0.03)), 0.01)
    d = np.minimum(d, np.maximum(np.maximum(X - 0.27, np.abs(z - 0.03) - 0.36), np.abs(y - 0.0) - 0.035))
    return d


def build(name):
    k = Painted()
    paint, at = sheet()
    roof, shaft, words = Skin(tiles(), 3.0), post(), brush()
    red, dark, green, gold = mat("cg_red", 0x8e2f26, 0.6), mat("cg_dark", 0x24423f, 0.7), mat("cg_green", 0x3f6a5a, 0.7), mat("cg_gold", 0xb99a4a, 0.5, 0.1)
    ridge, plinth, line = mat("cg_ridge", 0xbb6a2b, 0.42), mat("cg_plinth", 0xb4b3ab, 0.85), mat("cg_lattice", 0xc9c8b4, 0.7)
    P, F, T = [], [], []

    def put(q, box, part=((0, 0), (1, 0), (1, 1), (0, 1))):
        u0, v0, u1, v1 = box
        F.append(tuple(range(len(P), len(P) + 4)))
        P.extend(q)
        T.extend((u0 + (u1 - u0) * a, v0 + (v1 - v0) * b) for a, b in part)

    # ---- the posts
    pts, faces, uv = [], [], []
    for x, high in ((-OUT, 12.7), (-IN, 14.55), (IN, 14.55), (OUT, 12.7)):
        n, drop = 20, high - 13.2
        prof = [(0.0, 0.345), (1.35, 0.345), (high - 1.28, 0.325), (high - 1.25, 0.36), (high - 0.14, 0.36), (high - 0.10, 0.39), (high, 0.38)]
        base = len(pts)
        for y, r in prof:
            for i in range(n + 1):
                a = TAU * i / n
                pts.append((x + r * math.cos(a), y, r * math.sin(a)))
                uv.append((i / n, max(0.0, y - drop if y > high - 1.4 else y * (11.9 / (high - 1.3))) / 13.2))
        for j in range(len(prof) - 1):
            faces += [(base + j * (n + 1) + i + 1, base + j * (n + 1) + i, base + (j + 1) * (n + 1) + i, base + (j + 1) * (n + 1) + i + 1) for i in range(n)]
        k.turned(plinth, [(0.38, high - 0.005), (0.0, high + 0.02)], 20, (x, 0, 0))
        k.box(plinth, (1.15, 1.02, 1.5), (x, 0, 0))
        k.box(plinth, (1.0, 0.22, 1.3), (x, 1.02, 0), taper=0.9)
        k.turned(gold, [(0.36, 1.24), (0.375, 1.28), (0.375, 1.40), (0.355, 1.44)], 20, (x, 0, 0))
        k.turned(plinth, [(0.21, 0), (0.21, 0.92), (0.17, 1.0), (0.0, 1.02)], 12, (x, 0, 1.15))
    for x in (-IN, IN):                                                              # the writing, a hair off the stone
        for e in (-1, 1):
            r, top = 0.352, 6.95
            for i in range(4):
                a, b = [e * TAU / 4 + (j / 4 - 0.5) * 0.95 for j in (i, i + 1)]
                g0, g1 = [(x + r * math.cos(t), r * math.sin(t)) for t in (a, b)]
                s = [(1 - i / 4), 1 - (i + 1) / 4]
                BRUSH.append(([(g1[0], 2.5, g1[1]), (g0[0], 2.5, g0[1]), (g0[0], top, g0[1]), (g1[0], top, g1[1])], s))
    posts = solid("posts", pts, faces, shaft, lambda _: np.array(uv), 40)
    qp, qf, qt = [], [], []
    for q, (s0, s1) in BRUSH:
        qf.append(tuple(range(len(qp), len(qp) + 4)))
        qp += q
        qt += [(s1, 0), (s0, 0), (s0, 1), (s1, 1)]
    text = solid("writing", qp, qf, words, lambda _: np.array(qt), 40)

    # ---- the three bays
    for bay, key, e in ((MID, "mid", 1), (SIDE, "side", 1), (SIDE, "side", -1)):
        x0, x1, foot, low, high, top, eave, peak = bay
        if e < 0:
            x0, x1 = -x1, -x0
        c, wide, thick = (x0 + x1) / 2, x1 - x0, 0.24
        a0, a1 = c - wide / 2 + 0.30, c + wide / 2 - 0.30
        y0, y1 = high + 0.12, top - 0.17
        U, O = at[key], openings(bay)
        spot = lambda x, y: ((x - c + wide / 2) / wide, (y - foot) / (top - foot))  # noqa: E731
        cells = [(a0, a1, foot, y0), (a0, a1, y1, top)]
        edges = [a0] + [c + v for o in O for v in o] + [a1]
        cells += [(edges[i], edges[i + 1], y0, y1) for i in range(0, len(edges), 2)]
        for p, q, r, s in cells:
            for z in (thick, -thick):
                put([(p, r, z), (q, r, z), (q, s, z), (p, s, z)] if z > 0 else [(q, r, z), (p, r, z), (p, s, z), (q, s, z)], U, [spot(*v) for v in (((p, r), (q, r), (q, s), (p, s)) if z > 0 else ((q, r), (p, r), (p, s), (q, s)))])
        k.box(green, (a1 - a0, 0.03, 2 * thick), (c, foot - 0.03, 0))
        for p, q in O:                                                               # the openings' sides, and their lattice
            p, q = p + c, q + c
            for x in (p, q):
                k.poly(green, (x, y0, -thick), (x, y0, thick), (x, y1, thick), (x, y1, -thick))
            for y in (y0, y1):
                k.poly(green, (p, y, -thick), (q, y, -thick), (q, y, thick), (p, y, thick))
            w, h, n = q - p, y1 - y0, 6
            for i in range(1, n):
                k.box(line, (0.035, h, 0.05), (p + w * i / n, y0, 0))
            for j in range(1, 4):
                k.box(line, (w, 0.035, 0.05), (c * 0 + (p + q) / 2, y0 + h * j / 4 - 0.017, 0.055))
        for x, s in ((a0, 1), (a1, -1)):                                             # the carved brackets in its corners
            for i, (dx, dy) in enumerate(((0.95, 0.10), (0.68, 0.22), (0.38, 0.36))):
                k.box(gold if i % 2 else green, (dx, 0.13, 0.30), (x + s * dx / 2, foot - 0.03 - dy - 0.02, 0))
        # brackets under the eaves: arms reaching out in three steps
        n = 5 if key == "mid" else 4
        for i in range(n):
            x = a0 + 0.35 + (a1 - a0 - 0.7) * i / (n - 1)
            for j in range(3):
                y = top + (eave - top) * (0.08 + 0.27 * j)
                k.box(dark, (0.16 + 0.24 * j, 0.15, 0.6 + 0.75 * j), (x, y, 0))
                for s in (-1, 1):
                    k.box(green if j % 2 else dark, (0.24 + 0.24 * j, 0.10, 0.20), (x, y + 0.13, s * (0.24 + 0.36 * j)))
        k.box(red, (a1 - a0, 0.12, 0.5), (c, top, 0))
        # ---- the roof: a curved slope each way, its corners turned up, half-round tiles down it
        half, deep = wide / 2 - 0.36, 1.78
        inner = half - 0.52
        rise = peak - eave
        N = 7
        lift = lambda u: 0.34 * abs(u) ** 5  # noqa: E731

        def on(u, t, s, over=0.0):
            """u -1..1 along, t 0 at the eave to 1 at the ridge."""
            w = half + (inner - half) * min(1, t * 1.15)
            return (c + u * w, eave + rise * (0.42 * t + 0.58 * t * t) + lift(u) * (1 - t) ** 2 + over, s * deep * (1 - t) + s * 0.10 * t)

        M = 10
        for s in (-1, 1):
            for i in range(M):
                for j in range(N):
                    q = [on(2 * i / M - 1, j / N, s), on(2 * (i + 1) / M - 1, j / N, s), on(2 * (i + 1) / M - 1, (j + 1) / N, s), on(2 * i / M - 1, (j + 1) / N, s)]
                    roof.poly(*(q if s > 0 else q[::-1]))
            count = int(half * 2 / 0.27)
            for i in range(count + 1):
                u = 2 * i / count - 1
                r = 0.072
                rows = []
                for j in range(N + 1):
                    m = on(u, j / N, s)
                    rows.append([(m[0] + r * a, m[1] + r * b, m[2]) for a, b in ((-1, 0), (-0.55, 0.95), (0.55, 0.95), (1, 0))])
                for A, B in zip(rows, rows[1:]):
                    for a in range(3):
                        q = [A[a], A[a + 1], B[a + 1], B[a]]
                        roof.poly(*(q if s > 0 else q[::-1]))
                x, y, z = on(u, 0, s)
                k.pipe(ridge, [(x, y + 0.02, z - s * 0.03), (x, y + 0.02, z + s * 0.035)], 0.092, 8)
            for i in range(M):                                                       # the eave's edge, red under the tiles
                p, q = on(2 * i / M - 1, 0, s), on(2 * (i + 1) / M - 1, 0, s)
                for z0, z1, h0, h1, m in ((0.0, 0.0, -0.13, 0.0, ridge), (-0.12, -0.12, -0.27, -0.13, red)):
                    a = [(p[0], p[1] + h0, p[2] + s * z0), (q[0], q[1] + h0, q[2] + s * z0), (q[0], q[1] + h1, q[2] + s * z1), (p[0], p[1] + h1, p[2] + s * z1)]
                    k.poly(m, *(a if s > 0 else a[::-1]))
        for i in range(M):                                                           # its underside
            f = lambda u, s: (on(u, 0, s)[0], on(u, 0, s)[1] - 0.2, s * (deep - 0.05))  # noqa: E731
            u0, u1 = 2 * i / M - 1, 2 * (i + 1) / M - 1
            k.poly(dark, f(u0, -1), f(u1, -1), f(u1, 1), f(u0, 1))
        for e2 in (-1, 1):                                                           # its ends, closed between the slopes
            for j in range(N):
                a, b = j / N, (j + 1) / N
                q = [on(e2, a, 1), on(e2, a, -1), on(e2, b, -1), on(e2, b, 1)]
                roof.poly(*(q if e2 > 0 else q[::-1]))
            for s in (-1, 1):                                                        # the ridges down its corners, curling up at their feet
                line_ = [on(e2, t, s, 0.10) for t in (1.0, 0.8, 0.6, 0.4, 0.22, 0.08, 0.0)]
                k.pipe(ridge, line_, [0.13, 0.13, 0.13, 0.13, 0.12, 0.11, 0.09], 7)
                x, y, z = line_[-1]
                k.pipe(ridge, [(x, y, z), (x + e2 * 0.05, y + 0.13, z + s * 0.10), (x + e2 * 0.05, y + 0.27, z + s * 0.08)], 0.085, 6, 0.03)
                for t in (0.16, 0.27):
                    x, y, z = on(e2, t, s, 0.24)
                    k.ball(ridge, 0.075, (x, y, z), (1, 1.5, 1), 7, 5)
        for y, h, w in ((-0.08, 0.14, 0.34), (0.06, 0.24, 0.20), (0.30, 0.09, 0.28)):  # the ridge itself
            k.box(ridge, (2 * inner + 0.1, h, w), (c, peak + y, 0))
        for e2 in (-1, 1):                                                           # and the beasts at its ends, tails curled in
            x = c + e2 * inner
            k.pipe(ridge, [(x - e2 * 0.25, peak + 0.10, 0), (x + e2 * 0.02, peak + 0.22, 0), (x + e2 * 0.14, peak + 0.42, 0), (x + e2 * 0.08, peak + 0.64, 0), (x - e2 * 0.10, peak + 0.72, 0), (x - e2 * 0.20, peak + 0.62, 0)], [0.17, 0.19, 0.16, 0.13, 0.10, 0.05], 8)
            k.ball(ridge, 0.10, (x + e2 * 0.19, peak + 0.72, 0), (1, 1, 1), 8, 6)

    # ---- the name boards, leaning out a little
    for s, key in ((1, "west"), (-1, "east")):
        a, b, lo, hi = -1.36, 1.36, 8.80, 9.90
        q = [(a, lo, 0.34), (b, lo, 0.34), (b, hi, 0.46), (a, hi, 0.46)]
        q = [(x * s, y, z * s) for x, y, z in q]
        put(q, at[key])
        back = [(x, y, z - s * 0.14) for x, y, z in q]
        for i in range(4):
            j = (i + 1) % 4
            k.poly(gold, q[j], q[i], back[i], back[j])

    beams = solid("beams", P, F, paint, lambda _: np.array(T), 20)

    # ---- a lion at each side, on its stand, looking west
    parts = [posts, text, beams, roof.solid("roof")]
    white = mat("cg_lion", 0xc3c2ba, 0.85)
    for e in (-1, 1):
        x, z = e * (OUT + 0.15), 2.05
        k.box(plinth, (1.0, 0.14, 1.25), (x, 0, z))
        k.box(plinth, (0.80, 0.52, 1.05), (x, 0.14, z))
        k.box(plinth, (0.95, 0.12, 1.2), (x, 0.66, z))
        parts.append(carve("lion", lion, (-0.34, -0.05, -0.42), (0.34, 1.04, 0.45), 0.019, 2600, white, angle=50, move=lambda p, e=e, x=x, z=z: np.stack([x - e * p[:, 0] * 1.35, 0.80 + p[:, 1] * 1.35, z + p[:, 2] * 1.35], -1)))
        if e > 0:
            flip(parts[-1])
    parts.append(k.node("cg-kit", 0.01, 1.0, 1, ground=False))
    return together(name, parts, 2.2, 0.42, 28)


BRUSH = []


def flip(o):
    """Turned inside out again, being its own mirror image."""
    o.data.flip_normals()


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (0, 8, 0), 12, [(3, 2), (332, 4)], 900)
        look("/tmp/sf/prev/" + name + "-b", (0, 10.3, 0), 5.5, [(8, -6)], 900)
        look("/tmp/sf/prev/" + name + "-c", (9.1, 1.4, 2), 2, [(335, 4)], 700)
