"""The Bloedel Conservatory for City Drive: a low dome of acrylic pillows, three-sided, in a net of aluminium tubes, on a ring of dark concrete that
floats over leaning slabs; a lantern and a mast at its head, and the shapes of the palms inside showing through.
  python bloedel.py OUT bloedel-conservatory [preview]    ( round, so any way about; y 0 is its plaza )
Its size is off OpenStreetMap and the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin, solid  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import blur, look, noise, picture, rgb  # noqa: E402

RIM, FOOT, HEAD, ROWS = 21.3, 1.9, 12.3, 12
ROUND = (RIM ** 2 + (HEAD - FOOT) ** 2) / (2 * (HEAD - FOOT))
WIDE = math.asin(RIM / ROUND)
V = np.array


def pillows():
    """Eight pillows of clear acrylic gone a little milky: a dark heart, a glare along the upper edge, a tube down each side, leaves behind some."""
    N = 256
    rnd = np.random.default_rng(41)
    c = np.zeros((2 * N, 4 * N, 3))
    y, x = np.mgrid[0:N, 0:N] / (N - 1.0)
    # ( The triangle's corners: 0, 0 and 1, 0 along the foot, 0.5, 1 over them. Rows run down the page. )
    v = 1 - y
    a, b, d = v, (x - v / 2) * 0.894, (1 - x - v / 2) * 0.894
    near = np.minimum(np.minimum(a, b), d)
    for i in range(8):
        deep = np.clip(near / 0.30, 0, 1)
        g = rgb(0xaab1a6) + (rgb(0x46524c) - rgb(0xaab1a6)) * (deep ** 0.8)[..., None]
        leaf = blur(np.clip(noise((N, N), 26, 20, rnd) - (0.9 if i < 5 else 0.0), 0, 1), 3)
        g = g + (rgb(0x3f5f35) - g) * (0.75 * leaf * deep)[..., None]
        # The sky in it: a soft streak under the top corner, a hard one down the left side.
        sky = np.exp(-(((x - 0.40 - 0.1 * v) / 0.09) ** 2 + ((v - 0.42) / 0.30) ** 2)) * rnd.uniform(0.5, 1)
        low = np.exp(-(((x - 0.62) / 0.16) ** 2 + ((v - 0.14) / 0.07) ** 2)) * 0.45
        g = g + (rgb(0xf3f6f2) - g) * np.clip(sky + low, 0, 0.85)[..., None]
        g *= (1 + 0.05 * noise((N, N), 5, 24, rnd))[..., None]
        g[near < 0.075] = rgb(0x4d504c)
        g[near < 0.048] = rgb(0xaeb0a8)
        g[near < 0.012] = rgb(0xd2d3cb)
        c[(i // 4) * N:(i // 4 + 1) * N, (i % 4) * N:(i % 4 + 1) * N] = g
    return picture("blo_pillows", np.clip(c, 0, 1), 0.2)


def concrete(name, tone, step):
    rnd = np.random.default_rng(len(name))
    M = 256
    y, x = np.mgrid[0:M, 0:M]
    t = 1 + 0.05 * noise((M, M), 3, 3, rnd) + 0.09 * noise((M, M), 60, 8, rnd)
    if step:
        t[x % (M // step) < 4] *= 0.45
    return picture(name, np.clip(rgb(tone) * t[..., None], 0, 1), 0.92)


def spot(i, j):
    """A knot of the net: row i out from the head, j round it, six to a row more each time."""
    t, a = WIDE * i / ROWS, 2 * math.pi * j / max(1, 6 * i)
    return V((ROUND * math.sin(t) * math.cos(a), HEAD - ROUND * (1 - math.cos(t)), ROUND * math.sin(t) * math.sin(a)))


def build(name):
    k = Painted()
    rnd = np.random.default_rng(6)
    pts, at, faces = [], [], []
    heart = V((0, HEAD - ROUND, 0))
    M = 4

    def pillow(p, q, r, green):
        """Over three knots, r the odd one out: bulging clear of the net."""
        n = np.cross(q - p, r - p)
        if n @ ((p + q + r) / 3 - heart) < 0:
            p, q = q, p
        i = int(rnd.integers(5, 8)) if rnd.random() < green else int(rnd.integers(0, 5))
        u0, v0, first, spots = (i % 4) / 4, 1 - (i // 4 + 1) / 2, len(pts), {}
        for a in range(M + 1):
            for b in range(M + 1 - a):
                f, g = a / M, b / M
                e = 1 - f - g
                o = p * e + q * f + r * g
                up = (o - heart) / np.linalg.norm(o - heart)
                bulge = 0.36 * min(1.0, 27 * e * f * g) ** 0.55
                spots[a, b] = len(pts)
                pts.append(tuple(o + up * bulge))
                s, t = 0.004 + 0.992 * (f + g / 2), 0.004 + 0.992 * g
                at.append((u0 + s / 4, v0 + t / 2))
        for a in range(M):
            for b in range(M - a):
                faces.append((spots[a, b], spots[a + 1, b], spots[a, b + 1]))
                if a + b < M - 1:
                    faces.append((spots[a + 1, b], spots[a + 1, b + 1], spots[a, b + 1]))
        return first

    for i in range(1, ROWS + 1):
        green = 0.0 if i < 5 else 0.5 if i > 8 else 0.25
        for side in range(6):
            for j in range(i):
                a, b = spot(i, side * i + j), spot(i, side * i + j + 1)
                pillow(a, b, spot(i - 1, side * (i - 1) + j), green)
                if j < i - 1:
                    pillow(spot(i - 1, side * (i - 1) + j), spot(i - 1, side * (i - 1) + j + 1), b, green)
    dome = solid("blo-dome", pts, faces, pillows(), lambda _: V(at), 70)

    # The ring it stands on, the shade beneath, and the slabs that lean out from there to the plaza.
    band, slab = Skin(concrete("blo_band", 0x77695a, 2), 5.6), Skin(concrete("blo_slabs", 0xb3aea2, 3), 5.4)
    shadow, metal, white = mat("blo_shadow", 0x25231f, 0.95), mat("blo_metal", 0xb4b7b2, 0.45, 0.3), mat("blo_white", 0xdedfda, 0.6)
    n = 72
    ring = lambda r, y: [(r * math.cos(2 * math.pi * i / n), y, -r * math.sin(2 * math.pi * i / n)) for i in range(n + 1)]  # noqa: E731
    gaps = {8, 26, 44, 62}

    def hoop(skin, r0, y0, r1, y1, leave=()):
        """A band between two circles, each piece's picture running on from the last."""
        A, B = ring(r0, y0), ring(r1, y1)
        for i in range(n):
            if i in leave:
                continue
            f = len(skin.pts)
            skin.pts += [A[i], A[i + 1], B[i + 1], B[i]]
            high = math.hypot(y1 - y0, r1 - r0) / skin.size
            skin.at += [(i / 3, 0), ((i + 1) / 3, 0), ((i + 1) / 3, high), (i / 3, high)]
            skin.faces.append((f, f + 1, f + 2, f + 3))

    hoop(band, 22.0, 0.95, 21.75, FOOT + 0.02)
    hoop(band, 21.75, FOOT + 0.02, 21.2, FOOT + 0.02)
    hoop(band, 21.2, 0.95, 22.0, 0.95)
    hoop(slab, 22.6, -1.4, 22.6, 0.12)
    hoop(slab, 22.6, 0.12, 21.75, 0.74, gaps)
    hoop(slab, 21.75, 0.74, 21.2, 0.74, gaps)
    k.turned(shadow, [(21.15, -0.5), (21.15, 1.0)], n)
    # Its lantern, eight-sided, and the mast.
    k.turned(metal, [(2.05, HEAD - 0.2), (2.05, HEAD + 0.35)], 8)
    k.turned(shadow, [(1.9, HEAD + 0.3), (1.9, HEAD + 0.5)], 8)
    k.turned(white, [(2.25, HEAD + 0.5), (2.25, HEAD + 0.72), (0.25, HEAD + 1.3), (0, HEAD + 1.3)], 8)
    k.pipe(metal, [(0, HEAD + 1.2, 0), (0, HEAD + 8.0, 0)], 0.07, 6, 0.03)
    o = join([dome, band.solid("blo-band"), slab.solid("blo-slab"), k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 2.2, 0.6, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 6, 0), 40, ((20, 3), (200, 25)), 900)
