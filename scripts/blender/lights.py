"""Brockton Point's lighthouse in Stanley Park for City Drive: a square white tower with a red band, standing on arches over the seawall
path, a balustrade on little corbels, an eight-sided red lantern.
  python lights.py OUT brockton-lighthouse [preview]    ( y 0 the water; +z its front, with the door; metres )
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
    c[band] = (rgb(0x9f2a20) * (1 + 0.10 * noise((H, W), 20, 30, rnd) + 0.04 * noise((H, W), 2, 4, rnd))[..., None])[band]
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
    white, red, iron = mat("lh_white", 0xebe8de, 0.8), mat("lh_red", 0xa92a1f, 0.45), mat("lh_iron", 0x2a2b2c, 0.6, 0.2)
    glass, dark, door, lamp = mat("lh_glass", 0x6f8890, 0.1, 0.2), mat("lh_dark", 0x24272a, 0.8), mat("lh_door", 0x35564c, 0.6), mat("lh_lamp", 0xf3e6bd, 0.3)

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
            k.box(white, (0.62, 1.1, 0.10), (0, 7.0, 0.03), G)
            k.box(glass, (0.42, 0.9, 0.06), (0, 7.1, 0.08), G)
            k.box(white, (0.42, 0.04, 0.05), (0, 7.52, 0.11), G)
        # the gallery: a slab on corbels, a balustrade of square posts
        g = b + 0.42
        for j in range(9):
            k.box(white, (0.16, 0.26, 0.36), (-b + 0.1 + (2 * b - 0.2) * j / 8, TOP - 0.36, b + 0.17), F)
        k.box(white, (2 * g - (1.4 if i % 2 else 0), 0.16, 0.7), (0, TOP - 0.1, g - 0.35), F)
        k.box(white, (2 * g - 0.78, 0.12, 0.2), (0, TOP + 0.06, g - 0.18), F)
        k.box(white, (2 * g - (0.6 if i % 2 else 0.12), 0.14, 0.24), (0, TOP + 0.84, g - 0.18), F)
        for j in range(9):
            u = -g + 0.42 + (2 * g - 0.84) * j / 8
            k.box(white, (0.17, 0.68, 0.14), (u, TOP + 0.17, g - 0.18), F)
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

if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [brockton()])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (0, 5.5, 0), 11, [(25, 8), (200, 3), (45, 35)], 700)
