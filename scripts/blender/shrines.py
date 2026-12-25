"""Yangon's Shwedagon Pagoda for City Drive: the great gilded stupa on its stepped terraces, a ring of small ones round its foot.
  python shrines.py OUT shwedagon [preview]
Metres from its middle; y 0 the marble platform. Plan sizes from OpenStreetMap, its profile measured from photos looked at
only; the gold plates are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from painted import blur, look, noise, picture, rgb, solid, together  # noqa: E402

TALL = 100.0


def goldwork():
    """Sheets of gold leaf in courses, dark red and shadow lines between the mouldings; u round it, v its height."""
    W, H = 512, 1536
    rnd = np.random.default_rng(588)
    y = (1 - (np.arange(H) + 0.5) / H)[:, None] * TALL
    x = np.broadcast_to(np.arange(W)[None], (H, W))
    c = np.ones((H, W, 3)) * rgb(0xe0a92f)
    row = np.floor(y / 0.9).astype(int)
    col = ((x + (row % 2) * 16) // 32) % 16
    own = rnd.uniform(-1, 1, (int(TALL / 0.9) + 2, 16))[np.broadcast_to(row, (H, W)), col]
    c *= (1 + 0.085 * own)[..., None]
    joint = np.maximum((y / 0.9) % 1 < 0.10, ((x + (row % 2) * 16) % 32) < 1.5)
    c *= (1 - 0.16 * joint)[..., None]
    c += (rgb(0xf6d877) - c) * (0.45 * np.clip(noise((H, W), 40, 40, rnd), 0, 1))[..., None]
    c += (rgb(0x9c6420) - c) * (0.35 * np.clip(noise((H, W), 70, 9, rnd) * 1.3 - 0.2, 0, 1))[..., None]
    for h in (7.5, 15.3, 22.6, 29.0, 41.1, 51.8, 68.9, 73.8, 88.0):                                     # red lines round it
        c += (rgb(0x9b3a1f) - c) * (0.75 * (np.abs(y - h) < 0.16))[..., None]
    lace = (np.abs(y - 49.0) < 0.9) * (np.sin(x * TAU / 32) * np.sin((y - 49.0) * 3.4) > 0.1)                 # the hanging pattern on the bell's shoulder
    c *= (1 - 0.30 * blur((lace * 1.0), 1))[..., None]
    return picture("sh_goldleaf", c * 1.06, 0.42, 0.12)


def plan(r, square):
    """Its outline there: an octagon whose corners step in and out, easing to a circle ( square 0 )."""
    out = []
    n = 8
    for i in range(n):
        for t, push in ((-0.37, 0.958), (-0.33, 1.0), (-0.225, 1.0), (-0.185, 1.045), (0.185, 1.045), (0.225, 1.0), (0.33, 1.0), (0.37, 0.958), (0.5, 0.945)):
            a = TAU * (i + t) / n
            flat = math.cos(math.pi / n) / math.cos(TAU * t / n) * 1.03
            k = 1 + (flat * push - 1) * square
            out.append((math.cos(a) * r * k, math.sin(a) * r * k))
    return out


def stretch(h):
    return h if h < 31 else 31 + (h - 31) * 1.30


def stupa():
    """The body as one skin of rings."""
    rows = []

    def ring(h, r, square=0.0):
        rows.append((h, r, square))
    # three great terraces, each a flight of ledges
    r, h = 53.0, 0.0
    for tier, (steps, rise, run) in enumerate(((7, 1.08, 1.05), (7, 1.10, 1.55), (6, 1.20, 1.85))):
        for i in range(steps):
            ring(h, r, 1.0)
            ring(h + rise * 0.86, r - 0.10, 1.0)
            ring(h + rise * 0.86, r + 0.22, 1.0)
            ring(h + rise, r + 0.22, 1.0)
            h += rise
            r -= run
        r -= 0.9
    # eight-sided bands, then round ones, up to the bell
    for i in range(5):
        s = max(0.0, 0.62 - i * 0.16)
        ring(h, r, s)
        ring(h + 1.15, r - 0.25, s)
        ring(h + 1.25, r + 0.10, s)
        ring(h + 1.5, r + 0.05, s)
        h += 1.5
        r -= 0.55
    for dh, rr in ((0.0, 19.6), (1.2, 19.3), (1.5, 19.7), (2.3, 19.6), (2.6, 18.7), (4.5, 17.5), (7.0, 16.5), (7.3, 16.8), (8.0, 16.7), (8.3, 16.2), (11, 15.4), (14, 14.3), (16.4, 12.9), (18.2, 11.2), (19.4, 9.9)):
        ring(h + dh, rr)
    h += 19.4
    r = 9.9
    for i in range(7):                                                                                       # the rings, like an alms bowl's stand
        ring(h + 0.05, r + 0.25)
        ring(h + 0.75, r + 0.15)
        ring(h + 0.95, r - 0.38)
        h += 1.12
        r -= 0.52
    for dh, rr in ((0.2, 6.5), (1.0, 5.6), (1.6, 6.3), (2.6, 6.5), (2.9, 5.6), (3.5, 5.3), (4.1, 5.9), (5.0, 5.7), (5.3, 4.7),              # lotus leaves, down and up
                   (5.8, 4.2), (7.2, 4.35), (9.0, 4.45), (11, 4.0), (13, 3.1), (15, 2.1), (16.5, 1.5), (17.4, 1.3)):                       # the banana bud
        ring(h + dh, rr)
    h += 17.4
    pts, at, faces = [], [], []
    n = 72
    for hh, rr, s in rows:
        p = plan(rr * (1 - 0.13 * min(1, max(0, (hh - 31) / 14))), s)
        for j in range(n + 1):
            q = p[j % n]
            pts.append((q[0], stretch(hh), q[1]))
            at.append((j / n * 8, stretch(hh) / TALL))
    for i in range(len(rows) - 1):
        for j in range(n):
            a, b = i * (n + 1) + j, (i + 1) * (n + 1) + j
            faces.append((a, b, b + 1, a + 1))
    return pts, at, faces, stretch(h)


def shwedagon(k):
    gilt, deep, red = mat("sh_gilt", 0xe6b03a, 0.42, 0.12), mat("sh_gilt_deep", 0xc58a2a, 0.5, 0.1), mat("sh_lacquer", 0x8f2f20, 0.7)
    white, floor, teal = mat("sh_limewash", 0xefeadf, 0.8), mat("sh_paving", 0xd9d2c4, 0.6), mat("sh_niche", 0x1f6d63, 0.6)
    k.turned(floor, [(64, -5), (64, -0.02), (0.1, -0.02)], 8, turn=TAU / 16, angle=20)

    def spire(x, y, z, s, m, n=10):
        """A small one's body: rings on a bell, a bud, and its umbrella."""
        prof = [(1.0, 0), (0.9, 0.4), (0.45, 1.3), (0.2, 2.1), (0.22, 2.35), (0.01, 3.65)] if n < 7 else [(1.0, 0), (1.0, 0.16), (0.86, 0.2), (0.86, 0.42), (0.74, 0.46), (0.68, 0.85), (0.42, 1.35), (0.47, 1.42), (0.33, 1.6), (0.36, 1.68),
                (0.20, 2.02), (0.24, 2.12), (0.21, 2.4), (0.09, 2.85), (0.16, 2.92), (0.01, 3.65)]
        k.turned(m, [(r * s, h * s) for r, h in prof], n, at=(x, y, z), angle=38)

    def shrine(x, z, turn, s, m):
        """One of the ring: a niche on each side under a pointed arch, its spire over them."""
        c, d = math.cos(turn), math.sin(turn)
        F = lambda u, y, o: (x + c * o - d * u, y, z + d * o + c * u)  # noqa: E731
        k.box(white, (2.9 * s, 0.7 * s, 2.9 * s), (0, 0, 0), F)
        k.box(m, (2.3 * s, 2.3 * s, 2.3 * s), (0, 0.7 * s, 0), F)
        k.box(deep, (2.6 * s, 0.22 * s, 2.6 * s), (0, 3.0 * s, 0), F)
        k.box(m, (2.0 * s, 0.5 * s, 2.0 * s), (0, 3.2 * s, 0), F, 0.85)
        for i in range(4):
            a = turn + TAU * i / 4
            e, g = math.cos(a), math.sin(a)
            G = lambda u, y, o: (x + e * o - g * u, y, z + g * o + e * u)  # noqa: E731,B023
            k.box(teal, (0.95 * s, 1.5 * s, 0.05), (0, 0.8 * s, 1.17 * s), G)
            for q in (-0.62, 0.62):
                k.box(deep, (0.24 * s, 1.75 * s, 0.22 * s), (q * s, 0.7 * s, 1.2 * s), G)
            k.poly(m, G(-0.95 * s, 2.35 * s, 1.3 * s), G(0.95 * s, 2.35 * s, 1.3 * s), G(0, 4.0 * s, 1.24 * s))
            k.poly(deep, G(-0.5 * s, 2.45 * s, 1.32 * s), G(0.5 * s, 2.45 * s, 1.32 * s), G(0, 3.35 * s, 1.28 * s))
        spire(x, 3.6 * s, z, s, m, 8)
        for a in range(4):
            q = turn + TAU * (a + 0.5) / 4
            spire(x + math.cos(q) * 1.35 * s, 3.1 * s, z + math.sin(q) * 1.35 * s, 0.27 * s, m, 5)

    for i in range(56):
        a = TAU * i / 56
        side = abs((i + 7) % 14 - 7)
        if side <= 1:
            continue
        shrine(56.6 * math.cos(a), 56.6 * math.sin(a), a, 1.35 if i % 2 else 1.62, white if i % 14 == 7 else gilt)
    for i in range(8):                                                                                       # larger ones standing on the first terrace's corners and sides
        a = TAU * i / 8
        s = 4.6 if i % 2 == 0 else 3.2
        spire(47.0 * math.cos(a), 7.4, 47.0 * math.sin(a), s, gilt, 14)
    # a hall on each side, red pillars, roof upon roof, each with its toothed eaves
    for i in range(4):
        a = TAU * i / 4
        c, d = math.cos(a), math.sin(a)
        F = lambda u, y, o: (c * (57.0 + o) - d * u, y, d * (57.0 + o) + c * u)  # noqa: E731,B023
        k.box(white, (11.5, 0.7, 10), (0, 0, 0), F)
        for u in (-4.8, -1.7, 1.7, 4.8):
            for o in (-4, 0, 4.2):
                k.box(red, (0.55, 5.6, 0.55), (u, 0.7, o), F)
                k.box(gilt, (0.75, 0.6, 0.75), (u, 5.7, o), F)
        k.box(teal, (9.0, 5.2, 0.2), (0, 0.7, -4.2), F)
        k.box(gilt, (11.4, 0.5, 9.8), (0, 6.2, 0), F)
        y, w, l = 6.7, 12.6, 11.0
        for tier in range(5):
            k.box(red, (w, 1.0, l), (0, y, 0), F, 0.66)
            k.box(gilt, (w + 0.2, 0.22, l + 0.2), (0, y - 0.1, 0), F)
            for e in (-1, 1):
                for f in (-1, 1):
                    b = F(e * w / 2, y + 0.1, f * l / 2)
                    t = F(e * (w / 2 + 0.25), y + 1.0, f * (l / 2 + 0.25))
                    k.pipe(gilt, [b, t], 0.12, 4, r1=0.02)
            for o in (-1, 1):
                n = max(3, int(w / 0.9))
                for j in range(n):
                    u = -w / 2 + w * (j + 0.5) / n
                    tall = 0.45 + 0.7 * (1 - abs(2 * (j + 0.5) / n - 1))
                    k.poly(gilt, F(u - w / n / 2, y + 0.1, o * (l / 2 + 0.08)), F(u + w / n / 2, y + 0.1, o * (l / 2 + 0.08)), F(u, y + 0.1 + tall, o * (l / 2 + 0.05)))
            y += 1.0
            k.box(gilt, (w * 0.62, 0.7, l * 0.62), (0, y - 0.05, 0), F)
            y += 0.65
            w *= 0.72
            l *= 0.72
        p = F(0, y - 0.5, 0)
        spire(p[0], p[1], p[2], 1.25, gilt)
    return gilt, deep


def build(name):
    k = Kit()
    gilt, deep = shwedagon(k)
    pts, at, faces, h = stupa()
    # the umbrella: seven tiers of it, hung with bells, then the vane and the diamond bud
    k.turned(gilt, [(1.3, h - 0.3), (1.2, h + 0.2), (2.5, h + 0.3), (2.55, h + 0.9), (2.15, h + 1.0), (2.2, h + 1.7), (1.8, h + 1.8), (1.85, h + 2.4), (1.4, h + 2.5), (1.42, h + 3.0),
                    (0.95, h + 3.1), (0.95, h + 3.6), (0.5, h + 3.9), (0.28, h + 5.0), (0.16, h + 8.0), (0.1, h + 9.4)], 18, angle=30)
    k.poly(gilt, (0.1, h + 6.6, 0), (2.2, h + 6.9, 0), (2.4, h + 7.5, 0), (0.1, h + 7.7, 0))
    k.ball(mat("sh_diamond", 0xf4f7ff, 0.1), 0.42, (0, h + 9.7, 0), segs=8, rings=6)
    print("TALL", h + 10)
    body = solid("body", pts, [f for f in faces], goldwork(), lambda _: np.array(at), 32)
    return together(name, [body, k.node("ring", ground=False)], 4.0, 0.45)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/sh", (0, 42, 0), 100, [(20, 3), (20, 30)], 1100)
    export(os.path.join(out, name + ".glb"), [node])
