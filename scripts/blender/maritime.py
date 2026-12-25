"""The Vancouver Maritime Museum at Kitsilano Point for City Drive: the tall A of 1966 over the schooner St. Roch, cedar shingles in its
ends with a kite of glass above and tall pointed windows below, a metal ridge set in over a shingled roof; the low museum of 1959 beside it.
  python maritime.py OUT maritime-museum [preview]    ( x east, z south, metres; heading 90 in icon-places.js )
The outline is OpenStreetMap's, the front measured from a photo looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from island import shingles  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import look, noise, picture, rgb, solid, together  # noqa: E402

SILL, STEP, PEAK, LEAN = 1.4, 15.4, 20.2, 0.489
KITE = [(0, 10.1), (1.57, 15.3), (0, 18.4), (-1.57, 15.3)]
SIDE = [(-7.0, SILL), (-3.6, SILL), (-4.2, 8.0)]
MID = [(-1.42, SILL), (1.42, SILL), (0, 9.8)]
FACE = 20.5                                                                        # metres across and up its picture


def half(y):
    return 9.2 - (y - SILL) * LEAN


def inside(X, Y, ring):
    ok = np.zeros(X.shape, bool)
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        ok ^= ((b > Y) != (d > Y)) & (X < (c - a) * (Y - b) / (d - b + 1e-9) + a)
    return ok


def cedar(H, W, rnd, course, wide):
    """Shingle courses, each shingle its own red-brown."""
    y, x = np.mgrid[0:H, 0:W]
    row = y // course
    at = (x + rnd.integers(0, wide, H // course + 2)[row]) // wide
    c = np.ones((H, W, 3)) * rgb(0x774b36) * (1 + 0.24 * rnd.uniform(-1, 1, (H // course + 2, W // wide + 3))[row, at] + 0.10 * noise((H, W), 60, 80, rnd))[..., None]
    c += (rgb(0x4a3a31) - c) * (0.6 * np.clip(noise((H, W), 130, 50, rnd), 0, 1))[..., None]
    c *= (1 - 0.45 * (y % course > course - 3) - 0.25 * ((x + rnd.integers(0, wide, H // course + 2)[row]) % wide < 1))[..., None]
    return c


def front():
    N = 1024
    rnd = np.random.default_rng(1966)
    y, x = np.mgrid[0:N, 0:N]
    X, Y = (x + 0.5) / N * FACE - FACE / 2, FACE - (y + 0.5) / N * FACE
    c = cedar(N, N, rnd, 10, 9)
    kite = inside(X, Y, KITE)
    ply = (Y > 15.3) & (np.abs(X) < half(Y))
    c[ply] = (rgb(0x9a6a52) * (1 + 0.08 * noise((N, N), 40, 30, rnd))[..., None])[ply]
    c *= (1 - 0.35 * (ply & (np.abs((Y - 15.3) % 1.25) < 0.03)))[..., None]
    pane = (kite & (Y < 15.3)) | inside(X, Y, SIDE) | inside(X, Y, [(-a, b) for a, b in SIDE]) | inside(X, Y, MID)
    sky = np.clip((Y - 2) / 13, 0, 1)
    g = rgb(0x2c3b45) * (1 - sky)[..., None] + rgb(0x7fa3b8) * sky[..., None]
    g = g * (1 + 0.18 * noise((N, N), 70, 90, rnd))[..., None]
    c[pane] = g[pane]
    low = Y < SILL
    c[low] = (rgb(0xc9c4b8) * (1 + 0.06 * noise((N, N), 20, 50, rnd))[..., None])[low]
    return picture("mm_front", np.clip(c, 0, 1), 0.75)


def seams():
    N = 256
    rnd = np.random.default_rng(3)
    x = np.arange(N)[None, :] * np.ones((N, 1))
    c = np.ones((N, N, 3)) * rgb(0x8c98a0) * (1 + 0.05 * noise((N, N), 90, 40, rnd))[..., None]
    c *= (1 - 0.35 * ((x % 32) < 3) + 0.12 * (((x - 3) % 32) < 3))[..., None]
    return picture("mm_seams", np.clip(c, 0, 1), 0.45, 0.15)


def wall():
    rnd = np.random.default_rng(8)
    return picture("mm_cedar", np.clip(cedar(512, 512, rnd, 16, 14), 0, 1), 0.95)


def build(name):
    k = Painted()
    roof, metal, boards = Skin(shingles(), 3.6), Skin(seams(), 3.6), Skin(wall(), 3.6)
    white, glass, gravel, dark = mat("mm_white", 0xe6e3da, 0.8), mat("mm_glass", 0x3b4d57, 0.15, 0.1), mat("mm_gravel", 0x8f8a80, 0.97), mat("mm_dark", 0x2b2b2b, 0.8)
    pts, faces, uv = [], [], []
    END, OVER = 18.6, 20.2                                                             # the front stands back under the roof's edge

    def bar(a, b, z, e, w=0.16):
        """A white frame along the front."""
        d = math.dist(a, b)
        nx, ny = -(b[1] - a[1]) / d * w / 2, (b[0] - a[0]) / d * w / 2
        q = [(a[0] - nx, a[1] - ny), (b[0] - nx, b[1] - ny), (b[0] + nx, b[1] + ny), (a[0] + nx, a[1] + ny)]
        o = z + 0.13
        P = lambda p, h: (p[0] * e, p[1], h * e)  # noqa: E731
        k.poly(white, *[P(p, o) for p in q])
        for i in range(4):
            r, s = q[i], q[(i + 1) % 4]
            k.poly(white, P(r, z - 0.02), P(s, z - 0.02), P(s, o), P(r, o))

    for e in (1, -1):
        rim = [(-half(-1.0) + 0.3, -1.0), (half(-1.0) - 0.3, -1.0), (0.0, PEAK - 0.35)]
        faces.append(tuple(range(len(pts), len(pts) + 3)))
        pts += [(x * e, y, END * e) for x, y in rim]
        uv += [(x / FACE + 0.5, y / FACE) for x, y in rim]
        for ring in (KITE, SIDE, [(-a, b) for a, b in SIDE][::-1], MID):
            for a, b in zip(ring, ring[1:] + ring[:1]):
                bar(a, b, END, e)
        bar((-1.57, 15.3), (1.57, 15.3), END, e)
        for y in (11.7, 13.0, 14.2):
            w = 1.57 * (y - 10.1) / 5.2
            bar((-w, y), (w, y), END, e, 0.09)
        for y in (3.7, 5.8):
            t = (y - SILL) / 6.6
            for m in (-1, 1):
                bar((m * (-7.0 + 2.8 * t), y), (m * (-3.6 - 0.6 * t), y), END, e, 0.09)
            w = 1.42 * (1 - (y - SILL) / 8.4)
            bar((-w, y), (w, y), END, e, 0.09)
        bar((-half(SILL) + 0.3, SILL - 0.21), (half(SILL) - 0.3, SILL - 0.21), END, e, 0.24)
        k.box(dark, (1.5, 0.95, 1.1), (0.0, 15.9, (END + 0.4) * e))                      # the vent in its peak

    def slab(skin, y0, y1, out, thick, long):
        """One slope each side: its face, its underside, white boards at its ends and edges."""
        for e in (-1, 1):
            A, B = (e * (half(y0) + out), y0), (e * (half(y1) + out), y1)
            a, b = (A[0] - e * thick * 1.1, y0), (B[0] - e * thick * 1.1, y1)
            f = lambda p, z: (p[0], p[1], z)  # noqa: E731
            q = [f(A, long), f(A, -long), f(B, -long), f(B, long)]
            skin.poly(*(q if e > 0 else q[::-1]))
            q = [f(a, long), f(a, -long), f(b, -long), f(b, long)]
            k.poly(dark, *(q[::-1] if e > 0 else q))
            for z, s in ((long, 1), (-long, -1)):
                q = [f(a, z), f(A, z), f(B, z), f(b, z)]
                k.poly(white, *(q if e * s > 0 else q[::-1]))
            q = [f(B, long), f(B, -long), f(b, -long), f(b, long)]
            k.poly(white, *(q if e > 0 else q[::-1]))
            q = [f(A, long), f(A, -long), f(a, -long), f(a, long)]
            k.poly(white, *(q[::-1] if e > 0 else q))

    slab(roof, 0.1, STEP + 0.3, 0.45, 0.6, OVER)
    slab(metal, STEP - 0.6, PEAK, -0.02, 0.34, OVER + 0.35)
    k.box(white, (0.62, 0.42, 2 * OVER + 0.8), (0, PEAK - 0.32, 0))

    # the older museum, long and low to the west, and the way through to it
    def low(x0, x1, z0, z1, h, lights):
        for (a, b), (c, d) in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))):
            long = math.dist((a, b), (c, d))
            ux, uz = (c - a) / long, (d - b) / long
            F = lambda u, y, o, a=a, b=b, ux=ux, uz=uz: (a + ux * u - uz * o, y, b + uz * u + ux * o)  # noqa: E731
            boards.poly(F(0, -3, 0), F(long, -3, 0), F(long, h, 0), F(0, h, 0))
            n = int(long / 4.2)
            for i in range(n):
                if lights and i % 3 != 2:
                    u = long * (i + 0.5) / n
                    k.box(white, (2.9, 1.75, 0.12), (u, 1.1, 0.03), F)
                    k.box(glass, (2.7, 1.55, 0.06), (u, 1.2, 0.09), F)
                    for t in (-0.45, 0.45):
                        k.box(white, (0.07, 1.55, 0.05), (u + t, 1.2, 0.13), F)
        w, d, x, z = x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2
        k.box(white, (w + 1.4, 0.5, d + 1.4), (x, h, z))
        k.poly(gravel, *[(a, h + 0.52, b) for a, b in ((x0 - 0.4, z1 + 0.4), (x1 + 0.4, z1 + 0.4), (x1 + 0.4, z0 - 0.4), (x0 - 0.4, z0 - 0.4))])

    low(-62.7, -20.0, -15.2, 4.5, 4.0, True)
    low(-19.2, -7.8, -7.3, -2.2, 3.0, False)
    for x0, x1 in ((-50.0, -42.0), (-34.0, -26.0)):              # rooflights
        k.box(white, (x1 - x0, 0.9, 3.2), ((x0 + x1) / 2, 4.5, -5.5))
        k.box(glass, (x1 - x0 - 0.3, 0.06, 2.9), ((x0 + x1) / 2, 5.4, -5.5))

    ends = solid("ends", pts, faces, front(), lambda p: np.array(uv), 20)
    parts = [ends, roof.solid("roof"), metal.solid("ridge"), boards.solid("boards"), k.node("mm-kit", 0.01, 1.0, 1, ground=False)]
    return together(name, parts, 4.0, 0.45, 24)


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (0, 10, 5), 26, [(5, 3), (330, 20)], 900)
        look("/tmp/sf/prev/" + name + "-b", (-22, 6, 0), 48, [(215, 22)], 900)
