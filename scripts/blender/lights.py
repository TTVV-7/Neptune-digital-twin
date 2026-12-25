"""Vancouver's lighthouses for City Drive.
Brockton Point in Stanley Park: a square white tower with a red band, standing on arches over the seawall path, a balustrade on little
corbels, an eight-sided red lantern ( y 0 the water; +z its front, with the door ).
Point Atkinson in West Vancouver ( 1912 ): six thin ribs up a white tower, flaring out to carry a round balcony; a red drum, tall glass, a
red dome; the bare granite it stands on, down to the sea ( x east, z south, y 0 the ground at the tower ).
  python lights.py OUT brockton-lighthouse|point-atkinson [preview]    ( metres )
Measured from photos looked at only; the painted wall is painted.py's."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402

TAU = math.tau
FOOT, DECK, BAND0, BAND1, TOP = -1.5, 3.6, 5.6, 6.5, 9.0


def half(y):
    """Half the tower's width at a height."""
    return 1.92 - 0.036 * (y - DECK)


def plaster():
    """Thick white paint over concrete, a red band round it, rust and rain under the gallery. Four metres wide, from the deck to the top."""
    H, W = 768, 512
    rnd = np.random.default_rng(1914)
    y = (TOP - (np.arange(H) + 0.5) / H * (TOP - DECK))[:, None] * np.ones((1, W))
    c = np.ones((H, W, 3)) * rgb(0xeeebe2) * (1 + 0.03 * noise((H, W), 60, 60, rnd) + 0.03 * noise((H, W), 3, 5, rnd))[..., None]
    band = (y > BAND0) & (y < BAND1)
    c[band] = (rgb(0x94292d) * (1 + 0.10 * noise((H, W), 20, 30, rnd) + 0.04 * noise((H, W), 2, 4, rnd))[..., None])[band]
    run = np.clip(noise((H, W), 170, 6, rnd) - 0.35, 0, 1) * np.clip((y - 6.2) / 3, 0, 1)
    c += (rgb(0xa5937a) - c) * (0.55 * run)[..., None]
    c += (rgb(0x8f8c7c) - c) * (0.5 * np.clip((DECK + 0.6 - y) / 0.6, 0, 1) * np.clip(0.6 + noise((H, W), 20, 30, rnd), 0, 1))[..., None]
    return picture("lh_plaster", np.clip(c, 0, 1), 0.85)


def concrete():
    N = 512
    rnd = np.random.default_rng(9)
    y = np.arange(N)[:, None] / N * np.ones((1, N))
    c = np.ones((N, N, 3)) * rgb(0xa9a497) * (1 + 0.07 * noise((N, N), 70, 90, rnd) + 0.06 * noise((N, N), 3, 3, rnd))[..., None]
    c += (rgb(0x6d685c) - c) * (0.5 * np.clip(noise((N, N), 150, 8, rnd) - 0.1, 0, 1))[..., None]
    return picture("lh_concrete", np.clip(c * (0.96 + 0.04 * y[..., None]), 0, 1), 0.95)


def brockton():
    k = Painted()
    paint, base = plaster(), Skin(concrete(), 3.2)
    white, red, iron = mat("lh_white", 0xebe8de, 0.8), mat("lh_burgundy", 0x94292d, 0.5), mat("lh_iron", 0x2a2b2c, 0.6, 0.2)
    glass, dark, door, lamp = mat("lh_glass", 0x6f8890, 0.1, 0.2), mat("lh_dark", 0x24272a, 0.8), mat("lh_door", 0x4b6670, 0.6), mat("lh_lamp", 0xf3e6bd, 0.3)

    def face(i):
        c, s = [(1, 0), (0, -1), (-1, 0), (0, 1)][i]                                  # along the face; out of it is ( -s, c )
        return lambda u, y, d: (c * u - s * d, y, s * u + c * d)

    # what it stands on: four legs, arches between them, over the path
    B, gap, spring = 2.45, 1.45, 1.1
    arch = [(gap * math.cos(math.pi * t / 12), spring + gap * 0.9 * math.sin(math.pi * t / 12)) for t in range(13)]
    for i in range(4):
        F = face(i)
        for e in (-1, 1):
            q = [(e * B, FOOT), (e * gap, FOOT), (e * gap, spring), (e * B, spring)]
            base.poly(*[F(u, y, B) for u, y in (q if e < 0 else q[::-1])])
        for (u0, y0), (u1, y1) in zip(arch, arch[1:]):
            base.poly(F(u1, y1, B), F(u0, y0, B), F(u0, DECK - 0.25, B), F(u1, DECK - 0.25, B))
            base.poly(F(u0, y0, B), F(u1, y1, B), F(u1, y1, gap), F(u0, y0, gap))
        for e in (-1, 1):
            base.poly(F(e * B, spring, B), F(e * gap, spring, B), F(e * gap, DECK - 0.25, B), F(e * B, DECK - 0.25, B)) if e < 0 else base.poly(F(gap, spring, B), F(B, spring, B), F(B, DECK - 0.25, B), F(gap, DECK - 0.25, B))
            q = [F(e * gap, FOOT, B), F(e * gap, FOOT, gap), F(e * gap, spring, gap), F(e * gap, spring, B)]
            base.poly(*(q[::-1] if e > 0 else q))
        k.box(white, (2 * B + (0.49 if i % 2 else -0.41), 0.3, 0.45), (0, DECK - 0.27, B + 0.02), F)
    k.poly(dark, *[(x, spring + 1.25, z) for x, z in ((-gap, -gap), (gap, -gap), (gap, gap), (-gap, gap))])
    k.poly(white, *[(x, DECK + 0.02, z) for x, z in ((-B, B), (B, B), (B, -B), (-B, -B))])

    # the tower
    for i in range(4):
        F = face(i)
        a, b = half(DECK), half(TOP)
        G = lambda u, y, d, F=F: F(u, y, half(y) + d)
        SHEETS.append(([F(-a, DECK, a), F(a, DECK, a), F(b, TOP, b), F(-b, TOP, b)], [(0.5 - a / 4, 0), (0.5 + a / 4, 0), (0.5 + b / 4, 1), (0.5 - b / 4, 1)]))
        if i == 0:
            k.box(white, (1.05, 2.15, 0.10), (0, DECK, 0.03), G)
            k.box(door, (0.85, 2.0, 0.08), (0, DECK, 0.09), G)
            k.box(iron, (0.06, 0.06, 0.08), (0.3, DECK + 1.0, 0.16), G)
        else:
            if i != 2:
                k.box(dark, (0.2, 0.95, 0.04), (0, 5.85, 0.01), G)                          # a slit across the band
                k.box(mat("lh_burgundy", 0x94292d, 0.5), (0.34, 0.14, 0.14), (0, 5.72, 0.04), G)
        # the gallery: a slab on corbels, a balustrade of square posts
        g = b + 0.42
        for j in range(7):
            k.box(white, (0.22, 0.28, 0.36), (-b + 0.2 + (2 * b - 0.4) * j / 6, TOP - 0.38, b + 0.17), F)
        for e in (-1, 1):
            if i % 2 == 0:
                k.pipe(white, [F(e * (b - 0.1), TOP - 0.22, b - 0.08), F(e * (b + 0.95), TOP - 0.24, b - 0.08)], 0.07, 6)   # a spout
        k.box(white, (2 * g - (1.4 if i % 2 else 0), 0.16, 0.7), (0, TOP - 0.1, g - 0.35), F)
        k.box(white, (2 * g - 0.78, 0.12, 0.2), (0, TOP + 0.06, g - 0.18), F)
        k.box(white, (2 * g - (0.6 if i % 2 else 0.12), 0.14, 0.24), (0, TOP + 0.84, g - 0.18), F)
        for j in range(7):
            u = -g + 0.62 + (2 * g - 1.24) * j / 6
            k.box(white, (0.22, 0.68, 0.16), (u, TOP + 0.17, g - 0.18), F)
        k.box(white, (0.36, 0.86, 0.36), (-g + 0.20, TOP + 0.05, g - 0.20), F)
    g = half(TOP) + 0.3
    k.poly(iron, *[(x, TOP + 0.07, z) for x, z in ((-g, g), (g, g), (g, -g), (-g, -g))])
    # the lantern
    at, t = (0, 0, 0), TAU / 16
    y = TOP + 0.07
    k.turned(red, [(1.08, y), (1.08, y + 0.75), (1.14, y + 0.75), (1.14, y + 0.83), (0.98, y + 0.83)], 8, at=at, turn=t, angle=20)
    k.turned(glass, [(0.99, y + 0.8), (0.99, y + 1.9)], 8, at=at, turn=t, angle=20)
    k.turned(lamp, [(0.05, y + 0.9), (0.26, y + 1.0), (0.32, y + 1.35), (0.26, y + 1.7), (0.05, y + 1.8)], 12, at=at)
    for i in range(8):
        a = t + TAU * i / 8
        k.pipe(red, [(1.02 * math.cos(a), y + 0.8, 1.02 * math.sin(a)), (1.02 * math.cos(a), y + 1.95, 1.02 * math.sin(a))], 0.055, 5)
    k.turned(red, [(1.05, y + 1.88), (1.34, y + 1.92), (1.34, y + 2.02), (0.7, y + 2.36), (0.24, y + 2.55), (0.2, y + 2.75), (0.3, y + 2.8), (0.33, y + 2.95), (0.2, y + 3.05), (0.04, y + 3.1)], 8, at=at, turn=t, angle=25)
    k.pipe(iron, [(0, y + 3.05, 0), (0, y + 3.9, 0)], 0.025, 4)

    # the wall's own picture, laid on each side
    from painted import solid
    pts, faces, uv = [], [], []
    for q, w in SHEETS:
        faces.append(tuple(range(len(pts), len(pts) + 4)))
        pts += q
        uv += w
    wall = solid("wall", pts, faces, paint, lambda p: np.array(uv), 20)
    return together("brockton-lighthouse", [wall, base.solid("base"), k.node("lh-kit", 0.01, 1.0, 1, ground=False)], 2.5, 0.45, 32)


SHEETS = []

# ---- Point Atkinson
# the ground round the tower ( Terrain Tiles ), every 5 m: x -65 to 50 across, z -20 to 95 down
GROUND = np.array([
    (-8.0, -4.8, -2.6, -1.2, -0.5, -0.1, 0.3, 0.6, 0.8, 1.1, 1.4, 1.6, 1.8, 2.0, 2.3, 2.7, 3.1, 3.5, 3.6, 3.2, 2.1, 0.8, -0.5, -1.5),
    (-8.1, -5.0, -2.8, -1.6, -0.9, -0.4, -0.0, 0.3, 0.6, 0.9, 1.1, 1.3, 1.5, 1.6, 1.9, 2.3, 2.7, 3.0, 3.1, 2.7, 1.6, 0.3, -1.2, -2.3),
    (-8.4, -5.5, -3.4, -2.2, -1.5, -0.9, -0.5, -0.0, 0.3, 0.6, 0.8, 0.9, 1.1, 1.2, 1.5, 1.8, 2.2, 2.5, 2.6, 2.1, 1.1, -0.2, -1.7, -3.0),
    (-9.2, -6.4, -4.4, -3.1, -2.3, -1.7, -1.1, -0.7, -0.3, -0.0, 0.2, 0.4, 0.5, 0.7, 0.9, 1.3, 1.7, 2.0, 2.0, 1.6, 0.6, -0.8, -2.4, -3.9),
    (-10.1, -7.7, -5.9, -4.5, -3.5, -2.7, -2.1, -1.6, -1.2, -0.9, -0.7, -0.4, -0.2, 0.0, 0.3, 0.7, 1.0, 1.3, 1.3, 0.9, -0.1, -1.5, -3.2, -5.1),
    (-11.5, -9.4, -7.7, -6.1, -4.9, -4.0, -3.3, -2.7, -2.3, -2.0, -1.7, -1.4, -1.1, -0.8, -0.4, -0.1, 0.3, 0.5, 0.5, 0.1, -0.8, -2.3, -4.2, -6.4),
    (-13.3, -11.4, -9.5, -7.8, -6.5, -5.4, -4.6, -4.0, -3.6, -3.2, -2.9, -2.5, -2.1, -1.7, -1.3, -0.9, -0.5, -0.3, -0.3, -0.7, -1.7, -3.3, -5.4, -7.8),
    (-15.1, -13.5, -11.4, -9.7, -8.2, -7.0, -6.0, -5.3, -4.9, -4.5, -4.2, -3.7, -3.2, -2.7, -2.3, -1.8, -1.5, -1.3, -1.3, -1.8, -2.9, -4.6, -6.8, -9.3),
    (-17.8, -16.7, -13.8, -11.7, -9.7, -8.4, -7.4, -6.6, -6.1, -5.8, -5.4, -5.0, -4.4, -3.8, -3.3, -2.9, -2.5, -2.3, -2.5, -3.0, -4.2, -6.0, -8.2, -10.6),
    (-18.0, -17.4, -15.3, -13.4, -11.2, -9.7, -8.6, -7.7, -7.1, -6.8, -6.5, -6.1, -5.6, -5.0, -4.5, -4.0, -3.7, -3.5, -3.7, -4.4, -5.7, -7.6, -9.8, -12.0),
    (-17.8, -17.7, -16.9, -15.3, -12.9, -11.0, -9.6, -8.6, -8.0, -7.7, -7.5, -7.2, -6.8, -6.2, -5.8, -5.3, -5.0, -4.9, -5.1, -5.9, -7.4, -9.2, -11.4, -13.5),
    (-17.4, -17.6, -17.4, -16.3, -14.4, -12.2, -10.4, -9.3, -8.6, -8.4, -8.3, -8.2, -7.9, -7.6, -7.2, -6.8, -6.5, -6.4, -6.7, -7.6, -9.1, -10.8, -12.8, -14.8),
    (-17.0, -17.5, -17.7, -17.0, -15.3, -13.2, -11.0, -9.7, -8.9, -8.7, -8.9, -9.0, -9.0, -8.9, -8.6, -8.2, -8.0, -7.9, -8.2, -9.0, -10.5, -12.1, -14.1, -15.8),
    (-16.8, -17.3, -17.7, -17.4, -16.3, -14.6, -11.4, -9.8, -9.0, -8.9, -9.2, -9.7, -10.1, -10.2, -10.2, -9.9, -9.6, -9.6, -9.9, -10.6, -12.0, -13.3, -16.3, -17.2),
    (-16.7, -17.2, -17.7, -17.6, -16.8, -15.1, -11.7, -9.8, -9.0, -8.9, -9.5, -10.2, -11.0, -11.4, -11.8, -11.7, -11.5, -11.4, -11.7, -12.4, -13.7, -14.7, -17.1, -17.5),
    (-16.8, -17.2, -17.6, -17.7, -17.0, -15.3, -11.7, -9.8, -9.0, -8.9, -9.6, -10.7, -11.8, -12.6, -13.1, -13.1, -13.0, -12.9, -13.1, -13.9, -15.1, -15.9, -17.4, -17.6),
    (-16.8, -17.3, -17.7, -17.6, -16.8, -15.0, -11.8, -10.0, -9.2, -9.1, -9.9, -11.2, -12.7, -14.3, -15.5, -15.5, -15.4, -15.3, -15.3, -15.7, -16.2, -16.8, -17.4, -17.4),
    (-16.8, -17.4, -17.8, -17.5, -16.4, -14.6, -12.0, -10.4, -9.6, -9.6, -10.5, -11.8, -13.5, -15.7, -17.0, -17.1, -16.9, -16.6, -16.4, -16.5, -16.7, -16.9, -17.0, -17.0),
    (-16.8, -17.3, -17.6, -17.2, -16.0, -14.5, -12.8, -11.4, -10.8, -10.8, -11.5, -12.9, -14.5, -16.5, -17.8, -17.9, -17.5, -16.9, -16.7, -16.7, -16.8, -16.7, -16.7, -16.7),
    (-16.8, -17.1, -17.2, -16.8, -16.0, -14.9, -13.7, -12.3, -11.9, -11.9, -12.6, -13.9, -15.8, -17.2, -17.9, -18.0, -17.5, -17.0, -16.7, -16.7, -16.8, -16.7, -16.6, -16.6),
    (-16.7, -16.8, -16.8, -16.6, -16.1, -15.6, -15.0, -14.6, -14.3, -14.2, -14.6, -15.4, -16.4, -17.2, -17.7, -17.7, -17.3, -16.9, -16.6, -16.7, -16.7, -16.8, -16.7, -16.7),
    (-16.7, -16.7, -16.7, -16.5, -16.3, -16.2, -16.1, -16.2, -16.1, -16.1, -16.2, -16.4, -16.7, -17.0, -17.3, -17.3, -17.1, -16.8, -16.6, -16.7, -16.7, -16.8, -16.8, -16.8),
    (-16.7, -16.7, -16.7, -16.6, -16.5, -16.6, -16.9, -17.2, -17.5, -17.5, -17.3, -17.0, -16.8, -16.8, -16.9, -16.9, -16.9, -16.7, -16.7, -16.7, -16.7, -16.7, -16.7, -16.7),
    (-16.7, -16.8, -16.8, -16.7, -16.7, -16.8, -17.2, -17.6, -17.9, -17.9, -17.7, -17.3, -16.8, -16.6, -16.6, -16.7, -16.7, -16.7, -16.7, -16.7, -16.7, -16.7, -16.7, -16.7)])


def ground(x, z):
    u, v = np.clip((x + 65) / 5, 0, 22.999), np.clip((z + 20) / 5, 0, 22.999)
    i, j = u.astype(int), v.astype(int)
    f, g = u - i, v - j
    G = GROUND
    return (G[j, i] * (1 - f) + G[j, i + 1] * f) * (1 - g) + (G[j + 1, i] * (1 - f) + G[j + 1, i + 1] * f) * g


def granite():
    """Granite worn smooth by the ice: warm grey, black with lichen in the runs, seams of quartz. Eleven metres square."""
    N = 1024
    rnd = np.random.default_rng(1912)
    c = np.ones((N, N, 3)) * rgb(0x918779)
    big, mid, fine = noise((N, N), 170, 200, rnd), noise((N, N), 45, 60, rnd), noise((N, N), 3, 3, rnd)
    c += (rgb(0xaa9f8f) - c) * np.clip(big + 0.4 * mid, 0, 1)[..., None] * 0.8
    c += (rgb(0x565149) - c) * np.clip(0.8 * mid - 0.7 * big + 0.4 * noise((N, N), 90, 22, rnd) - 0.15, 0, 1)[..., None] * 0.8
    c += (rgb(0x7f7d55) - c) * (0.5 * np.clip(noise((N, N), 26, 26, rnd) - 0.5, 0, 1))[..., None]
    y, x = np.mgrid[0:N, 0:N] / 100.0                                                 # joints: long, nearly straight, dying out
    bend = 0.35 * big + 0.10 * mid + 0.02 * noise((N, N), 9, 9, rnd)
    crack = 0
    for turn, apart, seed in ((0.35, 2.3, 1), (1.75, 3.1, 2), (0.9, 5.2, 3)):
        t = x * math.cos(turn) + y * math.sin(turn) + bend
        line = np.exp(-(((t / apart + 0.37 * seed) % 1 - 0.5) * apart / 0.022) ** 2)
        crack = crack + line * np.clip(noise((N, N), 130, 130, rnd) + 0.15, 0, 0.7) / 0.7
    c *= (1 - 0.5 * np.clip(crack, 0, 1))[..., None]
    c *= (1 + 0.12 * fine + 0.07 * noise((N, N), 9, 9, rnd))[..., None]
    w = 128                                                                          # its edges meet
    t = (np.arange(w) / w)
    c[:, :w] = c[:, :w] * t[None, :, None] + c[:, N - w:][:, ::1] * (1 - t)[None, :, None]
    c[:w] = c[:w] * t[:, None, None] + c[N - w:] * (1 - t)[:, None, None]
    return picture("lh_bedrock", np.clip(c[:N - w, :N - w], 0, 1), 0.95)


def bluff():
    """The rock itself: domes and steps over the lie of the land, sinking under the turf where it ends."""
    from siwash import blocks, swell
    step = 0.8
    xs, zs = np.arange(-62, 47, step), np.arange(-13, 94, step)
    X, Z = np.meshgrid(xs, zs)
    P = np.stack([X, 0 * X, Z], -1)
    W = P + 2.2 * np.stack([swell(P, 9.0, 41), 0 * X, swell(P, 9.0, 42)], -1)
    big, joint = blocks(W, (8.5, 40.0, 6.0), 44)
    mid, seam = blocks(W, (3.4, 40.0, 2.4), 47)
    soft = lambda q, r: np.clip(q / r, 0, 1) ** 0.5  # noqa: E731
    lumps = 1.15 * soft(joint, 0.55) + 0.45 * big * np.clip(joint / 0.2, 0, 1) + 0.38 * soft(seam, 0.5) + 0.12 * mid * np.clip(seam / 0.2, 0, 1) + 0.3 * swell(P, 2.4, 49)
    d = np.hypot(X * 0.95, (Z - 3) * 1.1)
    d = np.minimum(d, np.hypot(X * 0.9, Z + 5))
    calm = np.clip((d - 5.0) / 4, 0, 1)                                                # level where the tower stands
    sea = np.clip((Z - 14) / 20, 0, 1)                                                 # toward the water it goes on down, and under
    edge = np.hypot(X / (33 + 9 * sea), (Z - 19) / np.where(Z > 19, 52, 31))
    edge = np.minimum(edge, np.hypot((X + 28) / 30, (Z - 52) / 39))                     # and the low spit west of it
    edge = edge + 0.10 * swell(P, 7.0, 50)
    under = np.clip((edge - 0.80) / 0.24, 0, 1)
    Y = (ground(X, Z) * np.clip((d - 3) / 4, 0, 1) - 0.1 + (0.25 + lumps) * calm) - 6.0 * under ** 1.5
    Y = np.where(d < 5, np.minimum(Y, 0.0), Y) - 0.3 * np.clip(Z - 52, 0, None) * np.clip((X + 12) / 10, 0, 1)
    n, m = len(xs), len(zs)
    pts = [(float(X[j, i]), float(Y[j, i]), float(Z[j, i])) for j in range(m) for i in range(n)]
    keep = edge < 1.06
    faces = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(m - 1) for i in range(n - 1) if keep[j:j + 2, i:i + 2].any()]
    from painted import solid
    return solid("bluff", pts, faces, granite(), lambda p: np.stack([(p[:, 0] + 0.35 * p[:, 1]) / 9.6, (p[:, 1] * 0.75 - p[:, 2]) / 9.6], 1), 40)


def limewhite():
    """White paint over poured concrete: a faint line at every lift, damp at the foot, rust from the balcony."""
    H, W = 1024, 256
    rnd = np.random.default_rng(18)
    y = (13.0 - (np.arange(H) + 0.5) / H * 13.0)[:, None] * np.ones((1, W))
    c = np.ones((H, W, 3)) * rgb(0xe9e7df) * (1 + 0.035 * noise((H, W), 70, 60, rnd) + 0.025 * noise((H, W), 3, 5, rnd))[..., None]
    c *= (1 - 0.14 * (np.abs((y % 1.55) - 0.02) < 0.012))[..., None]
    run = np.clip(noise((H, W), 220, 5, rnd) - 0.3, 0, 1)
    c += (rgb(0xb0a48f) - c) * (0.5 * run * np.clip((y - 3) / 9, 0.15, 1))[..., None]
    c += (rgb(0x9a9885) - c) * (0.55 * np.clip((1.0 - y) / 1.0, 0, 1) * np.clip(0.6 + noise((H, W), 25, 30, rnd), 0, 1))[..., None]
    return picture("lh_limewhite", np.clip(c, 0, 1), 0.85)


def atkinson():
    k = Painted()
    white, red, iron = mat("lh_white", 0xe9e7df, 0.85), mat("lh_red", 0xb02a22, 0.45), mat("lh_iron", 0x3a3230, 0.6, 0.2)
    glass, dark, lamp, rail = mat("lh_glass", 0x8fa6ad, 0.08, 0.2), mat("lh_dark", 0x23282b, 0.7), mat("lh_lamp", 0xf3e6bd, 0.3), mat("lh_rail", 0x8d3a34, 0.6)
    LOFT = 12.6
    pts, faces, uv = [], [], []

    def sheet(q, w):
        faces.append(tuple(range(len(pts), len(pts) + 4)))
        pts.extend(q)
        uv.extend(w)

    # the shaft, six flat sides between six ribs
    core = lambda y: 2.02 - 0.047 * y  # noqa: E731
    out = lambda y: core(y) + 0.34 + 2.0 * max(0.0, (y - 10.9) / 1.7) ** 2.0 * 0.49  # noqa: E731
    corner = [TAU * (i + 0.5) / 6 for i in range(6)]
    levels = [-1.5, 0, 3, 6, 9, 10.9, 11.3, 11.7, 12.05, 12.35, LOFT]
    at = lambda r, a, y, s=0.0: (r * math.cos(a) - s * math.sin(a), y, r * math.sin(a) + s * math.cos(a))  # noqa: E731
    for y0, y1 in zip(levels, levels[1:]):
        v0, v1 = max(y0, 0) / 13, y1 / 13
        for i in range(6):
            a, b = corner[i], corner[(i + 1) % 6]
            sheet([at(core(y0), b, y0), at(core(y0), a, y0), at(core(y1), a, y1), at(core(y1), b, y1)], [(0, v0), (1, v0), (1, v1), (0, v1)])
            h = 0.17
            i0, i1, o0, o1 = core(y0) - 0.1, core(y1) - 0.1, out(y0), out(y1)
            sheet([at(o0, a, y0, h), at(o0, a, y0, -h), at(o1, a, y1, -h), at(o1, a, y1, h)], [(0.4, v0), (0.55, v0), (0.55, v1), (0.4, v1)])
            sheet([at(i0, a, y0, h), at(o0, a, y0, h), at(o1, a, y1, h), at(i1, a, y1, h)], [(0.1, v0), (0.3, v0), (0.3, v1), (0.1, v1)])
            sheet([at(o0, a, y0, -h), at(i0, a, y0, -h), at(i1, a, y1, -h), at(o1, a, y1, -h)], [(0.6, v0), (0.8, v0), (0.8, v1), (0.6, v1)])
    # narrow windows up two of its sides
    for a, ys in ((TAU * 0.25, (4.4, 8.2)), (TAU * 0.75, (2.4, 6.2, 10.0)), (0.0, (6.6,))):
        for y in ys:
            r = core(y + 0.5) * math.cos(TAU / 12)
            F = lambda u, h, d, a=a, r=r: ((r + d) * math.cos(a) + u * math.sin(a), h, (r + d) * math.sin(a) - u * math.cos(a))  # noqa: E731
            k.box(white, (0.62, 1.25, 0.12), (0, y, 0.0), F)
            k.box(dark, (0.40, 1.0, 0.06), (0, y + 0.12, 0.07), F)
    # the balconies: a broad round one on the ribs, a narrow one round the glass
    k.turned(white, [(1.2, LOFT), (2.72, LOFT), (2.80, LOFT + 0.05), (2.80, LOFT + 0.2), (1.2, LOFT + 0.24)], 36)

    def railing(r, y, high, posts, rows):
        for i in range(posts):
            a = TAU * i / posts
            k.pipe(rail, [at(r, a, y), at(r, a, y + high)], 0.028, 4)
        for t in rows:
            q = [at(r, TAU * i / 28, y + high * t) for i in range(29)]
            k.pipe(rail, q, 0.024, 4)

    railing(2.66, LOFT + 0.2, 1.0, 14, (0.5, 1.0))
    B = LOFT + 0.22
    k.turned(red, [(1.34, B), (1.34, B + 1.72), (1.72, B + 1.80)], 24)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        k.pipe(red, [at(1.36, a, B), at(1.36, a, B + 1.7)], 0.03, 4)
    k.turned(iron, [(1.0, B + 1.80), (1.80, B + 1.80), (1.80, B + 1.90), (1.0, B + 1.92)], 24)
    railing(1.74, B + 1.9, 0.92, 10, (0.5, 1.0))
    L = B + 1.92
    k.turned(glass, [(1.24, L), (1.24, L + 1.95)], 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(iron, [at(1.27, a, L), at(1.27, a, L + 1.95)], 0.04, 4)
    for h in (0.95,):
        k.turned(iron, [(1.25, L + h), (1.30, L + h), (1.30, L + h + 0.05), (1.25, L + h + 0.05)], 16)
    k.turned(lamp, [(0.05, L + 0.1), (0.2, L + 0.15), (0.26, L + 0.5), (0.2, L + 0.85), (0.05, L + 0.9)], 12)
    D = L + 1.92
    k.turned(red, [(1.2, D), (1.52, D), (1.54, D + 0.09), (1.32, D + 0.16), (1.24, D + 0.45), (1.0, D + 0.82), (0.66, D + 1.02), (0.60, D + 1.05), (0.57, D + 1.40), (0.64, D + 1.42), (0.62, D + 1.5), (0.12, D + 1.6)], 24)
    k.pipe(iron, [(0, D + 1.55, 0), (0, D + 2.75, 0)], 0.03, 5)
    k.poly(red, (0.1, D + 2.2, 0.01), (0.5, D + 2.25, 0.01), (0.5, D + 2.45, 0.01), (0.1, D + 2.35, 0.01))
    k.poly(red, (0.1, D + 2.35, -0.01), (0.5, D + 2.45, -0.01), (0.5, D + 2.25, -0.01), (0.1, D + 2.2, -0.01))
    k.pipe(iron, [(-0.4, D + 2.22, 0), (0.1, D + 2.28, 0)], 0.02, 4)

    # the porch, facing the way in, and the timber walk with its railing
    a = -TAU / 4
    F = lambda u, y, d: (d * math.cos(a) - u * math.sin(a), y, d * math.sin(a) + u * math.cos(a))  # noqa: E731
    w, deep, eave, top = 0.98, 2.95, 2.35, 3.1
    for e in (-1, 1):
        q = [F(e * w, -1, 1.4), F(e * w, -1, deep), F(e * w, eave, deep), F(e * w, eave, 1.4)]
        k.poly(white, *(q if e < 0 else q[::-1]))
        o = 0.12
        q = [F(e * (w + o), eave - 0.08, 1.3), F(e * (w + o), eave - 0.08, deep + o), F(0, top + 0.04, deep + o), F(0, top + 0.04, 1.3)]
        k.poly(white, *(q if e < 0 else q[::-1]))
    k.poly(white, *[F(u, y, deep) for u, y in ((w, -1), (-w, -1), (-w, eave), (0, top), (w, eave))][::1])
    k.box(iron, (1.02, 2.12, 0.04), (0, 0.12, deep + 0.0), F)
    k.box(mat("lh_door_white", 0xd9d7cf, 0.7), (0.92, 2.02, 0.05), (0, 0.15, deep + 0.03), F)
    deck = mat("lh_planks", 0x6e6558, 0.95)
    k.box(deck, (6.4, 0.16, 2.1), (0, 0.02, deep + 1.15), F)
    for u in (-3.1, -1.6, 0.0, 1.6, 3.1):
        k.pipe(rail, [F(u, -0.6, deep + 2.15), F(u, 1.2, deep + 2.15)], 0.045, 5)
    for y in (0.65, 1.2):
        k.pipe(rail, [F(-3.1, y, deep + 2.15), F(3.1, y, deep + 2.15)], 0.04, 5)

    # the fog signal's house beside it, white under a red roof
    x0, x1, z0, z1, up = 8.5, 18.5, -3.2, 3.6, 3.3
    mid, tip = (z0 + z1) / 2, 5.4
    for p, q in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))):
        n = math.dist(p, q) / 4
        sheet([(p[0], -2, p[1]), (q[0], -2, q[1]), (q[0], up, q[1]), (p[0], up, p[1])], [(0, 0.0), (n, 0.0), (n, 0.38), (0, 0.38)])
    for x, e in ((x1, 1), (x0, -1)):
        q = [(x, up, z1), (x, up, z0), (x, tip, mid)]
        k.poly(white, *(q if e > 0 else q[::-1]))
    for e in (-1, 1):
        z = z1 if e > 0 else z0
        q = [(x0 - 0.45, up - 0.22, z + 0.5 * e), (x1 + 0.45, up - 0.22, z + 0.5 * e), (x1 + 0.45, tip + 0.1, mid), (x0 - 0.45, tip + 0.1, mid)]
        k.poly(red, *(q if e > 0 else q[::-1]))
        low = [(a, b - 0.14, c) for a, b, c in q]
        k.poly(white, *(low[::-1] if e > 0 else low))
        k.poly(white, *([low[0], low[1], q[1], q[0]] if e > 0 else [low[1], low[0], q[0], q[1]]))
        for x, s in ((x0 - 0.45, 0), (x1 + 0.45, 1)):
            r = [low[s], low[3 - s], q[3 - s], q[s]]
            k.poly(white, *(r if (e > 0) == (s == 1) else r[::-1]))
        for x in (10.4, 13.5, 16.6):
            H = lambda u, y, d, x=x, z=z, e=e: (x + u * e, y, z + d * e)  # noqa: E731
            k.box(white, (1.25, 1.55, 0.12), (0, 0.95, 0.02), H)
            k.box(dark, (1.0, 1.3, 0.06), (0, 1.07, 0.08), H)
            k.box(white, (0.06, 1.3, 0.05), (0, 1.07, 0.11), H)
            k.box(white, (1.0, 0.06, 0.05), (0, 1.7, 0.11), H)
    k.box(white, (0.8, 1.4, 0.8), (15.5, 4.6, mid))

    from painted import solid
    wall = solid("shaft", pts, faces, limewhite(), lambda p: np.array(uv), 20)
    from lib import join
    from mason import shade
    o = join([wall, bluff(), k.node("lh-kit", 0.01, 1.0, 1, ground=False)], "point-atkinson")
    shade(o, 3.0, 0.45, 24, False)                                                   # no floor: the rock goes down past 0
    lay = o.data.color_attributes.active_color.data                                             # weed and wet at the tide line, 16.7 m down
    for f in o.data.polygons:
        for i in f.loop_indices:
            v = o.data.vertices[o.data.loops[i].vertex_index].co
            wet = min(1.0, max(0.0, (-12.6 + 0.6 * math.sin(v.x * 0.5) + 0.4 * math.sin(v.x * 1.7 + v.y) - v.z) / 1.0))
            c = lay[i].color
            lay[i].color = tuple(c[j] * (1 - wet * (0.68, 0.70, 0.76)[j]) for j in range(3)) + (1,)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [{"brockton-lighthouse": brockton, "point-atkinson": atkinson}[name]()])
    if len(sys.argv) > 3 and name == "point-atkinson":
        look("/tmp/sf/prev/" + name, (0, 9, 0), 22, [(200, 2)], 800)
        look("/tmp/sf/prev/" + name + "-b", (2, 2, 14), 52, [(330, 22), (60, 10)], 800)
    elif len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (0, 5.5, 0), 11, [(25, 8), (200, 3), (45, 35)], 700)
