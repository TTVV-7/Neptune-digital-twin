"""The Ladner Clock Tower at the University of British Columbia, Vancouver, for City Drive: four tall leaning-in slabs of board-marked
concrete with a strip of blue, green and ochre panes up each corner between them, a row of slits near the top and a clock on each side.
  python ladnerclock.py OUT ladner-clock-tower [preview]    ( x along its heading, z to the right; y 0 is the lawn )
High and wide as the public lidar has it; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT, TOP = 2.55, 2.02          # half its width at the grass and under the clocks
SLIT, CLOCK, HIGH = 29.2, 32.4, 36.9
HEAD, NOTCH, DEEP = 2.25, 0.5, 0.4
R, FACE = 1.2, (CLOCK + HIGH) / 2 + 0.1


def concrete():
    """A slab from top to bottom, 2.6 m from one pour to the next: streaks, blotches, moss by the top."""
    rnd = np.random.default_rng(1968)
    H, W = 1024, 256
    y, x = np.mgrid[0:H, 0:W]
    t = 1 + 0.03 * noise((H, W), 2, 2, rnd) + 0.06 * noise((H, W), 70, 40, rnd) - 0.1 * np.clip(noise((H, W), 260, 5, rnd), 0, 1)
    pour = H / 11.0
    t *= np.random.default_rng(4).uniform(0.94, 1.05, 12)[(y / pour).astype(int)]
    line = np.minimum(y % pour, pour - y % pour)
    t *= 1 - 0.3 * np.clip(1 - line / 1.6, 0, 1)
    t *= 1 - 0.1 * np.clip(1 - (y % pour) / 26, 0, 1) * np.clip(noise((H, W), 30, 12, rnd) + 0.5, 0, 1)
    t *= 1 - 0.12 * (np.minimum(x, W - x) < 5)
    c = rgb(0x97948a) * t[..., None]
    low = np.clip((y / H - 0.94) / 0.06, 0, 1) * np.clip(noise((H, W), 24, 20, rnd) + 0.6, 0, 1)
    c += (rgb(0x5d6150) - c) * (0.55 * low)[..., None]
    return picture("lct_slab", np.clip(c, 0, 1), 0.95)


def head():
    rnd = np.random.default_rng(7)
    M = 256
    y, x = np.mgrid[0:M, 0:M] / M
    c = rgb(0x939085) * (1 + 0.03 * noise((M, M), 2, 2, rnd) + 0.07 * noise((M, M), 30, 24, rnd) - 0.16 * np.clip(noise((M, M), 90, 3, rnd), 0, 1) * (1 - y))[..., None]
    c += (rgb(0x55563f) - c) * (0.7 * np.clip(1 - y / 0.2, 0, 1) * np.clip(noise((M, M), 16, 14, rnd) + 0.5, 0, 1))[..., None]
    c += (rgb(0xb5b1a4) - c) * (0.4 * np.clip((y - 0.8) / 0.2, 0, 1) * np.clip(noise((M, M), 12, 18, rnd), 0, 1))[..., None]
    return picture("lct_head", np.clip(c, 0, 1), 0.95)


def dial():
    """The clock: white, black strokes for the hours (XII, III, VI and IX doubled up), a quarter to four."""
    M = 256
    y, x = np.mgrid[0:M, 0:M]
    u, v = (x + 0.5) / M * 2 - 1, 1 - (y + 0.5) / M * 2
    ink = np.zeros((M, M))

    def bar(deg, r0, r1, half, side=0.0):
        a = math.radians(deg)
        along, off = u * math.sin(a) + v * math.cos(a), u * math.cos(a) - v * math.sin(a)
        d = np.maximum(np.maximum(r0 - along, along - r1), np.abs(off - side) - half)
        ink[:] = np.maximum(ink, np.clip(0.5 - d * M / 2, 0, 1))
    for h in range(12):
        for s in ((-0.045, 0.045) if h % 3 == 0 else (0.0,)):
            bar(h * 30, 0.66, 0.88, 0.019, s)
        if h % 3 == 0:
            for r in (0.66, 0.865):
                bar(h * 30, r, r + 0.018, 0.085)
    bar(282, -0.2, 0.84, 0.024), bar(282, 0.1, 0.5, 0.036)
    bar(113, -0.16, 0.52, 0.03), bar(113, 0.12, 0.4, 0.05), bar(0, -0.06, 0.06, 0.06)
    c = rgb(0xefeee8) * (1 - 0.05 * np.clip(u * u + v * v, 0, 1))[..., None]
    c += (rgb(0x17181a) - c) * ink[..., None]
    return picture("lct_dial", np.clip(c, 0, 1), 0.5)


def panes():
    """Twelve panes of a corner's strip in white frames: blues, ochre, olive, each its own shade."""
    rnd = np.random.default_rng(3)
    H, W, N = 768, 64, 12
    c = np.ones((H, W, 3)) * rgb(0xd9dadb)
    tones = [0x2f5f9e, 0xa9803a, 0x3d6fae, 0xb08a45, 0x28508a, 0x6f7a3c, 0x3a6ba8, 0xa37634, 0x31609c, 0x7b8444, 0x4579b2, 0xb48f4c]
    y, x = np.mgrid[0:H, 0:W]
    for k in range(N):
        a = k * H // N
        c[a + 4:a + H // N - 3, 7:57] = rgb(tones[k]) * rnd.uniform(0.85, 1.12)
    c *= (1 + 0.1 * np.clip(1 - np.abs((x * 1.5 + y) % 190 - 60) / 30, 0, 1))[..., None]
    return picture("lct_panes", np.clip(c, 0, 1), 0.25)


def build(name):
    k = Painted()
    slab, top, clock, glass = Skin(concrete(), 1.0), Skin(head(), 1.0), Skin(dial(), 1.0), Skin(panes(), 1.0)
    bare, dark, void, frame = mat("lct_edge", 0x88857b, 0.95), mat("lct_glass", 0x2c3439, 0.15), mat("lct_void", 0x4b4a45, 0.95), mat("lct_frame", 0xc9cbcc, 0.5)

    def sheet(skin, pts, uv):
        i = len(skin.pts)
        skin.pts += pts
        skin.at += uv
        skin.faces.append(tuple(range(i, i + len(pts))))

    half = lambda y: FOOT + (TOP - FOOT) * min(1.0, max(0.0, y) / CLOCK)  # noqa: E731
    for side in range(4):
        ox, oz = ((1, 0), (0, 1), (-1, 0), (0, -1))[side]
        rx, rz = oz, -ox
        F = lambda s, y, d: (rx * s + ox * d, y, rz * s + oz * d)  # noqa: E731
        quad = lambda m, *q: k.poly(m, *[F(*p) for p in q])  # noqa: E731
        a, b, c = half(-1), half(SLIT), half(CLOCK)
        # A slab, its two edges, from under the grass to the slits.
        w0, w1, w2 = a - NOTCH, b - NOTCH, c - NOTCH
        v = lambda y: max(0.0, y) / SLIT  # noqa: E731
        sheet(slab, [F(-w0, -1, a), F(w0, -1, a), F(w1, SLIT, b), F(-w1, SLIT, b)], [(0, 0), (1, 0), (1, v(SLIT)), (0, v(SLIT))])
        for s in (1, -1):
            q = [(s * w0, -1, a), (s * w0, -1, a - DEEP), (s * w2, CLOCK, c - DEEP), (s * w2, CLOCK, c)]
            quad(bare, *(q if s > 0 else q[::-1]))
        # The slits: five bars of concrete with dark glass a hand back.
        quad(bare, (-w1, SLIT, b), (w1, SLIT, b), (w1, SLIT, b - 0.4), (-w1, SLIT, b - 0.4))
        quad(dark, (-w1, SLIT, b - 0.36), (w1, SLIT, b - 0.36), (w2, CLOCK, c - 0.36), (-w2, CLOCK, c - 0.36))
        bars = 5
        for i in range(bars):
            m = (i / (bars - 1)) * 2 - 1
            z, e = 0.2, w1 - 0.2
            for t0, t1, d0, d1 in ((-z, z, 0, 0), (z, z, 0, -0.36), (-z, -z, -0.36, 0)):
                x0, x1 = m * e, m * (w2 - 0.2)
                quad(bare, (x0 + t0, SLIT, b + d0), (x0 + t1, SLIT, b + d1), (x1 + t1, CLOCK, c + d1), (x1 + t0, CLOCK, c + d0))
        # The corner to its right: panes in a frame, glass over them, a door's dark panel at the foot.
        def corner(y):
            h = half(y)
            p = F(h - NOTCH, y, h - DEEP)
            return p, (rx * (h - DEEP) + ox * (h - NOTCH), y, rz * (h - DEEP) + oz * (h - NOTCH))
        for y0, y1, skin in ((-1, 0.2, bare), (0.2, 2.7, void), (2.7, 3.3, bare), (26.4, 26.9, bare), (26.9, 28.9, dark), (28.9, 29.5, bare), (29.5, CLOCK, dark)):
            (p0, q0), (p1, q1) = corner(y0), corner(y1)
            k.poly(skin, p0, q0, q1, p1)
        for y0, y1 in ((3.3, 14.85), (14.85, 26.4)):
            (p0, q0), (p1, q1) = corner(y0), corner(y1)
            sheet(glass, [p0, q0, q1, p1], [(0, 0), (1, 0), (1, 1), (0, 1)])
        # The head: a thicker slab with a round hole, the clock a little way in.
        w, n, lo = HEAD - 0.16, 32, CLOCK - 0.15
        U = lambda s, y: ((s + w) / (2 * w), (y - lo) / (HIGH - lo))  # noqa: E731
        ring, out = [], []
        for i in range(n):
            g = math.tau * (i + 0.5) / n
            s, t = math.cos(g), math.sin(g)
            ring.append((R * s, FACE + R * t))
            reach = min(w / abs(s) if abs(s) > 1e-6 else 99, (HIGH - FACE) / t if t > 1e-6 else 99, (lo - FACE) / t if t < -1e-6 else 99)
            out.append((s * reach, FACE + t * reach))
        corners = [(w, HIGH), (-w, HIGH), (-w, lo), (w, lo)]
        for i in range(n):
            j = (i + 1) % n
            face = [ring[i], out[i], out[j], ring[j]]
            if abs(out[i][0] - out[j][0]) > 1e-6 and abs(out[i][1] - out[j][1]) > 1e-6:
                face.insert(2, min(corners, key=lambda p: math.dist(p, out[i]) + math.dist(p, out[j])))
            sheet(top, [F(s, y, HEAD) for s, y in face], [U(*p) for p in face])
            (s0, y0), (s1, y1) = ring[i], ring[j]
            quad(void, (s0, y0, HEAD - 0.16), (s0, y0, HEAD), (s1, y1, HEAD), (s1, y1, HEAD - 0.16))
        sheet(clock, [F(s, y, HEAD - 0.15) for s, y in ring], [(s / R * 0.495 + 0.5, (y - FACE) / R * 0.495 + 0.5) for s, y in ring])
        for s in (1, -1):
            q = [(s * w, lo, HEAD), (s * w, lo, HEAD - 0.4), (s * w, HIGH, HEAD - 0.4), (s * w, HIGH, HEAD)]
            quad(bare, *(q if s > 0 else q[::-1]))
        quad(bare, (-w, lo, HEAD - 0.7), (w, lo, HEAD - 0.7), (w, lo, HEAD), (-w, lo, HEAD))
        quad(bare, (-w, HIGH, HEAD), (w, HIGH, HEAD), (w, HIGH, HEAD - 0.35), (-w, HIGH, HEAD - 0.35))
        quad(bare, (w, HIGH, HEAD - 0.35), (-w, HIGH, HEAD - 0.35), (-w, HIGH - 0.4, HEAD - 0.35), (w, HIGH - 0.4, HEAD - 0.35))
    e = HEAD - 0.16
    k.box(void, (2 * e, HIGH - 0.35 - CLOCK, 2 * e), (0, CLOCK, 0))
    # A hatch on its roof, and the rod.
    k.box(frame, (0.9, 0.5, 0.9), (0.4, HIGH - 0.4, 0.3))
    k.pipe(frame, [(-1.2, HIGH - 0.4, -1.2), (-1.2, HIGH + 1.4, -1.2)], 0.03, 4)
    # A paved ring to stand on.
    k.box(bare, (6.6, 1.1, 6.6), (0, -1.0, 0))
    o = join([s.solid("lct" + str(i)) for i, s in enumerate((slab, top, clock, glass))] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.5, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 18, 0), 52, ((35, -8), (-20, 20)), 900)
