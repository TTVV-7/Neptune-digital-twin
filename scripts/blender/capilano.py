"""The Capilano Suspension Bridge for City Drive: a footbridge 140 m long that sags between the canyon's rims, silver-grey boards
between sides of wire mesh hung from two steel cables, dark beams across under it.
  python capilano.py OUT capilano-bridge [preview]    ( x along it to the east-south-east, y 0 the river )
Its look is from photos looked at only; the rims' heights are the height map's. It's wide enough here to drive."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from angkor import Painted  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

L, A, B, MID, half = 72.0, 49.2, 47.6, 44.4, 1.72


def boards():
    """Cedar boards laid across, gone silver in the wet, each a little its own grey, worn paler down the middle; 4 m along ( v ) by 4 across."""
    N = 512
    rnd = np.random.default_rng(1889)
    y, x = np.mgrid[0:N, 0:N]
    n = 26
    i = (y * n // N) % n
    tone = rnd.uniform(-1, 1, n)[i]
    c = rgb(0xaaa59a) * (1 + 0.10 * tone + 0.05 * noise((N, N), 2, 60, rnd) + 0.05 * noise((N, N), 50, 50, rnd))[..., None]
    c += (rgb(0x8a7a64) - c) * (0.35 * (rnd.uniform(0, 1, n)[i] > 0.8))[..., None]
    gap = (y * n % N) < n * 1.8
    c[gap] = rgb(0x39342d)
    return picture("cap_boards", np.clip(c, 0, 1), 0.92)


def build(name):
    k = Painted()
    deckwood = Skin(boards(), 4.0)
    beam, post, cap = mat("cb_beam", 0x3f3930, 0.95), mat("cb_post", 0x5c4a3a, 0.92), mat("cb_cap", 0x8a7258, 0.9)
    steel, wire, cast = mat("cb_cable", 0xa9aeb0, 0.42, 0.45), mat("cb_wire", 0x979d9f, 0.5, 0.4), mat("cb_cast", 0x9c978c, 0.92)
    mesh = mat("cb_mesh", 0xb9c0c0, 0.6, 0.2, alpha=0.30)
    deck = lambda x: 0.18 - 0.03 + A + (B - A) * (x + L) / (2 * L) + (MID - (A + B) / 2) * (1 - (x / L) ** 2)  # noqa: E731
    hand = lambda x: deck(x) + 1.22 + 0.34 * (x / L) ** 2  # noqa: E731
    n = 72
    xs = [-L + 2 * L * i / n for i in range(n + 1)]
    TOP = 0.10                                                                         # over the street's own ribbon
    for a, b in zip(xs, xs[1:]):
        k.poly(deckwood, (a, deck(a) + TOP, half), (b, deck(b) + TOP, half), (b, deck(b) + TOP, -half), (a, deck(a) + TOP, -half))
        k.poly(beam, (a, deck(a) - 0.06, -half), (b, deck(b) - 0.06, -half), (b, deck(b) - 0.06, half), (a, deck(a) - 0.06, half))
        for s in (-1, 1):
            q = [(a, deck(a) - 0.06, s * half), (b, deck(b) - 0.06, s * half), (b, deck(b) + TOP, s * half), (a, deck(a) + TOP, s * half)]
            k.poly(post, *(q if s > 0 else q[::-1]))
            q = [(a, deck(a) + TOP, s * half), (b, deck(b) + TOP, s * half), (b, hand(b), s * half), (a, hand(a), s * half)]
            k.poly(mesh, *q)
            k.poly(mesh, *[(p[0], p[1], p[2] + s * 0.012) for p in q[::-1]])
    for s in (-1, 1):
        k.pipe(steel, [(x, hand(x), s * half) for x in xs], 0.05, 6)
        k.pipe(steel, [(x, deck(x) - 0.12, s * (half - 0.1)) for x in xs], 0.06, 5)
        for f in (0.35, 0.68):
            k.pipe(wire, [(x, deck(x) + (hand(x) - deck(x)) * f, s * half) for x in xs[::2]], 0.012, 3)
        m = 140
        for i in range(m + 1):
            x = -L + 0.4 + (2 * L - 0.8) * i / m
            k.pipe(wire, [(x, deck(x) - 0.1, s * half), (x, hand(x), s * half)], 0.024 if i % 4 == 0 else 0.013, 3, caps=False)
    for i in range(118):                                                               # beams, their ends out past the sides
        x = -L + 0.6 + (2 * L - 1.2) * i / 117
        k.box(beam, (0.13, 0.17, 2 * half + (0.7 if i % 2 else 0.4)), (x, deck(x) - 0.25, 0))
    for end in (-1, 1):
        x, y = end * L, deck(end * L)
        for s in (-1, 1):
            z = s * (half + 0.3)
            k.turned(post, [(0.27, -3.0), (0.25, 2.6), (0.0, 2.6)], 10, (x, y, z))
            k.turned(cap, [(0.33, 2.55), (0.33, 2.68), (0.0, 2.80)], 10, (x, y, z))
            k.box(cast, (3.0, 2.6, 1.0), (x + end * 5.6, y - 1.9, z + s * 0.4))
            k.pipe(steel, [(x, hand(x), s * half), (x + end * 1.6, y + 1.2, z), (x + end * 4.6, y + 0.5, z + s * 0.3)], 0.055, 5)
            for j in range(3):
                k.turned(post, [(0.10, -0.6), (0.10, 1.1), (0.0, 1.12)], 7, (x + end * (1.2 + j * 1.5), y, z + s * 0.1))
            for h in (0.55, 1.02):
                k.pipe(cap, [(x + end * 0.2, y + h, z + s * 0.1), (x + end * 4.6, y + h, z + s * 0.1)], 0.06, 6)
        k.box(cast, (2.2, 3.0, 2 * half + 1.4), (x + end * 0.9, y - 3.2, 0))
        k.poly(deckwood, *[(x + end * a, y + 0.09, z) for a, z in (((0, half), (4.8, half), (4.8, -half), (0, -half)) if end > 0 else ((4.8, half), (0, half), (0, -half), (4.8, -half)))])
    o = join([deckwood.solid("boards"), k.node("cap-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 3.0, 0.6, 16, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (40, 46, 0), 34, [(-60, 12), (10, -8)], 800)
