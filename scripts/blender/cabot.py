"""Cabot Tower on Signal Hill, St John's ( 1900 ), for City Drive: a squat two-storey block of dark rubble, a slim eight-sided tower on its corner, flagpoles on its roof.
  python cabot.py OUT cabot-tower [preview]
x along compass 12.7, z to the right of that ( out to the ocean ), from the block's middle; y 0 the ground there. Metres.
Its plan is the open map's; heights and stonework are off photos, looked at only. No lettering."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import bar, edge  # noqa: E402
from glasstower import lid, out, right  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from lonsdaleold import Block  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402


def rubble():
    """Squared rubble of every size, brown-grey, pale mortar round some of it; 5 m to the tile."""
    rnd = np.random.default_rng(12)
    N = 1024
    c = np.zeros((N, N, 3))
    high = [56, 40, 72, 48, 64, 36, 60, 44, 76, 52, 68, 40, 56, 48, 72, 64, 44, 84]
    high = [round(h * N / sum(high)) for h in high]
    high[-1] += N - sum(high)
    tones = [rgb(v) for v in (0x8d8272, 0x766f66, 0x9c8e79, 0x6b6660, 0x857a6c, 0xa29682)]
    joint = rgb(0xb9b2a4)
    top = 0
    pale = noise((N, N), 180, 180, rnd)
    for h in high:
        x = -int(rnd.integers(0, 90))
        while x < N:
            w = int(rnd.integers(50, 190))
            split = h > 62 and rnd.random() < 0.5                                            # ( a tall course is two thin stones here and there )
            for a, b in (((0, h // 2), (h // 2, h)) if split else ((0, h),)):
                t = tones[rnd.integers(len(tones))] * (1 + rnd.normal(0, 0.07))
                y0, y1, x0, x1 = top + a, top + b, max(0, x), min(N, x + w)
                if x1 > x0:
                    c[y0:y1, x0:x1] = t
                    c[y0:y0 + 4, x0:x1] = joint
                    c[y0:y1, x0:min(x0 + 4, x1)] = joint
            x += w
        top += h
    c *= (1 + 0.10 * noise((N, N), 14, 14, rnd) + 0.05 * noise((N, N), 4, 4, rnd) + 0.08 * pale)[..., None]
    return picture("ct_walling", np.clip(c, 0, 1), 0.95)


def dressed():
    rnd = np.random.default_rng(5)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    row = y // 64
    at = (x + (row % 2) * 90) % N
    own = rnd.uniform(-1, 1, (8, 4))[row, at // 128]
    c = np.ones((N, N, 3)) * rgb(0x968a76) * (1 + 0.1 * own + 0.07 * noise((N, N), 30, 30, rnd))[..., None]
    c *= np.where((y % 64 < 3) | (at % 128 < 3), 0.78, 1.0)[..., None]
    return picture("ct_dressed", np.clip(c, 0, 1), 0.93)


H = 4.55
TOP = 10.2


def tower(name):
    b = Block()
    k, m = b.k, b.m
    rough, fair = b.skin(rubble(), 5.0, "rubble"), b.skin(dressed(), 4.0, "dressed")
    trim, sash, iron, pole = m("ctrim", 0x968a76, 0.93), m("csash", 0xc8d4dc, 0.6), m("iron", 0x2c2e30, 0.7), m("ctpole", 0xeceeee, 0.5)
    ring = right([(-H, -H), (H, -H), (H, H), (-H, H)])
    sides = [edge(p, q) for p, q in zip(ring, ring[1:] + ring[:1])]
    door = min(range(4), key=lambda i: sides[i](0, 0)[2])                                    # the way in, on the town's side
    for i, F in enumerate(sides):
        three = [(s - 0.38, s + 0.38, 5.5, 6.85) for s in (-1.0, 0.0, 1.0)]
        two = [(s - 0.42, s + 0.42, 1.5, 3.0) for s in (-0.6, 0.6)] if i != door else [(-0.75, 0.75, 0.15, 2.9)]
        frames = [(-1.7, 1.7, 5.2, 7.15), (-1.35, 1.35, 1.2, 3.3) if i != door else (-1.25, 1.25, -0.5, 3.5)]
        b.wall(rough, F, -3.5, TOP - 0.3, frames)
        for fr, holes in zip(frames, (three, two)):
            b.wall(fair, F, fr[2], fr[3], holes, fr[0], fr[1], 0.05)
            for u, v in ((fr[0], -1), (fr[1], 1)):                                           # its thin edge
                fair.poly(*[F(u, y, d) for y, d in ((fr[2], 0), (fr[2], 0.05), (fr[3], 0.05), (fr[3], 0))][::-v])
            for q in holes:
                if i == door and fr is frames[1]:
                    continue
                b.light(fair, F, q, sash, 0.24, 0.05, trim)
        if i == door:
            b.light(fair, F, two[0], iron, 0.5, 0.05, up=0, bars=2)
            k.box(m("ctdoor", 0x6b3a30, 0.7), (1.4, 2.1, 0.08), (0, 0.15, -0.38), F)
            for j in range(4):
                k.box(trim, (2.2, 0.18 + 1.0, 0.36), (0, -1.6 + 0.18 * (3 - j) + 0.18, 0.2 + 0.36 * j), F)
        for e in (-1, 1):                                                                    # cut stone up its corners, long and short
            for j in range(26):
                w, y = (0.95 if j % 2 else 0.6), -3.0 + j * 0.5
                if y + 0.47 < TOP - 0.3:
                    bar(fair, F, *sorted((e * H, e * (H - w))), y, y + 0.47, -0.02, 0.07)
        for y, high, reach in ((-0.1, 0.35, 0.16), (4.3, 0.22, 0.12), (8.45, 0.3, 0.42), (TOP - 0.3, 0.3, 0.5)):
            turn = reach if i % 2 else -0.03
            bar(fair, F, -H - turn, H + turn, y, y + high, -0.2, reach)
        n = 13                                                                               # the parapet stands out on blocks
        for j in range(n):
            s = (j - (n - 1) / 2) * 0.68
            bar(fair, F, s - 0.17, s + 0.17, 7.85, 8.45, 0, 0.36)
            bar(fair, F, s - 0.14, s + 0.14, 7.6, 7.85, 0, 0.2)
        b.wall(rough, F, 8.7, TOP - 0.3, (), -H - 0.36, H + 0.36, 0.36)
        r = out(ring, -0.35)
    lid(b.tarred if getattr(b, "tarred", None) else b.even("tarred", 0x86857f, 0.95), r, TOP - 1.1)
    for p, q in zip(r, r[1:] + r[:1]):
        F = edge(q, p)
        b.wall(rough, F, TOP - 1.1, TOP - 0.02)
    # A buttress leaning on its far seaward corner.
    F = next(F for F in sides if F(0, 0, 1)[2] > H + 0.9)
    e = 1 if F(1, 0)[0] > F(0, 0)[0] else -1
    s0, s1 = sorted((e * H, e * (H + 0.8)))
    q = [F(s0, -3.5, 0.5), F(s1, -3.5, 0.5), F(s1, 3.3, 0.5), F(s0, 3.9, 0.5)] if e > 0 else [F(s0, -3.5, 0.5), F(s1, -3.5, 0.5), F(s1, 3.9, 0.5), F(s0, 3.3, 0.5)]
    w = [F(s0, -3.5, -0.9), F(s1, -3.5, -0.9), F(s1, 3.3 if e > 0 else 3.9, -0.9), F(s0, 3.9 if e > 0 else 3.3, -0.9)]
    fair.poly(q[1], q[0], q[3], q[2])
    fair.poly(w[0], w[1], w[2], w[3])
    fair.poly(q[2], q[3], w[3], w[2])
    fair.poly(q[0], w[0], w[3], q[3])
    fair.poly(w[1], q[1], q[2], w[2])
    # The eight-sided tower on its corner.
    X, Z, R, UP = -5.6, 3.15, 2.2, 11.0
    eight = lambda r_: right([(X + r_ * math.cos(math.pi * (j + 0.5) / 4), Z + r_ * math.sin(math.pi * (j + 0.5) / 4)) for j in range(8)])  # noqa: E731
    body, wide = eight(R), eight(R + 0.32)
    for j, (p, q) in enumerate(zip(body, body[1:] + body[:1])):
        F = edge(p, q)
        mid = F(0, 0, 0)
        free = mid[0] < -H - 0.2 or mid[2] > H + 0.1
        lights = [(-0.3, 0.3, y, y + 1.1) for y in ((1.4, 4.9) if j % 2 else (3.2, 6.7))] if free else []
        b.wall(rough, F, -3.5, 8.5, lights)
        for q2 in lights:
            b.light(rough, F, q2, sash, 0.2, sill=trim)
            for u in (q2[0] - 0.1, q2[1] + 0.1):
                bar(fair, F, u - 0.1, u + 0.1, q2[2], q2[3] + 0.2, 0, 0.05)
        h = F.long / 2
        for e in (-1, 1):
            for i in range(24):
                w = 0.42 if i % 2 else 0.26
                bar(fair, F, *sorted((e * h, e * (h - w))), -3.0 + i * 0.48, -2.55 + i * 0.48, -0.02, 0.05)
    for y, high, reach in ((-0.1, 0.35, 0.14), (2.75, 0.2, 0.12), (4.3, 0.22, 0.14), (6.25, 0.2, 0.12), (8.2, 0.35, 0.32), (UP - 0.3, 0.3, 0.46)):
        big = eight(R + reach)
        fair.walls(big[::-1], y, y + high)
        lid(fair, big, y + high)
        lid(fair, big, y, False)
    for p, q in zip(wide, wide[1:] + wide[:1]):
        F = edge(p, q)
        b.wall(rough, F, 8.5, UP - 0.3, [(-0.28, 0.28, 9.0, 9.9)])
        b.light(rough, F, (-0.28, 0.28, 9.0, 9.9), sash, 0.2, sill=trim)
    # Its chimney, the poles and their stays, the flag.
    k.box(trim, (0.9, 1.5, 0.7), (-2.6, TOP - 1.1, -1.4))
    k.turned(m("ctpot", 0xa2583e, 0.9), [(0.2, 0), (0.17, 0.8), (0.21, 0.85), (0.21, 0.95), (0.0, 0.95)], 9, at=(-2.6, TOP + 0.4, -1.4))
    mast = (0.3, -0.2)
    k.pipe(pole, [(mast[0], TOP - 1.1, mast[1]), (mast[0], TOP + 7.4, mast[1])], 0.11, 8, 0.06)
    k.pipe(pole, [(mast[0] + 0.45, TOP - 1.1, mast[1]), (mast[0] + 0.45, TOP + 6.4, mast[1])], 0.09, 8, 0.05)
    k.pipe(pole, [(mast[0] - 0.9, TOP - 1.1, mast[1] + 0.3), (mast[0] - 0.9, TOP + 3.0, mast[1] + 0.3)], 0.07, 7, 0.05)
    k.ball(pole, 0.13, (mast[0], TOP + 7.45, mast[1]))
    for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        k.pipe(iron, [(mast[0], TOP + 5.0, mast[1]), (sx * 4.0, TOP, sz * 4.0)], 0.018, 3)
    red, white = m("flagred", 0xe0322e, 0.8), m("flagwhite", 0xf6f6f4, 0.8)
    wave = lambda u, v, e_=0.0: (mast[0] + 0.52 - 0.1 * e_ * 0 + e_, TOP + 4.9 + v, mast[1] + 0.05 + u)  # noqa: E731
    sway = lambda u: 0.16 * math.sin(u * 3.4)  # noqa: E731
    for f in (1, -1):
        for u0, u1, c in ((0, 0.6, red), (0.6, 1.8, white), (1.8, 2.4, red)):
            for i in range(3):
                p, q = u0 + (u1 - u0) * i / 3, u0 + (u1 - u0) * (i + 1) / 3
                pts = [wave(p, 0, sway(p) + 0.01 * f), wave(q, 0, sway(q) + 0.01 * f), wave(q, 1.2, sway(q) + 0.01 * f), wave(p, 1.2, sway(p) + 0.01 * f)]
                k.poly(c, *(pts[::-1] if f > 0 else pts))
        leaf = [(0, -0.42), (0.04, -0.2), (0.3, -0.24), (0.24, -0.1), (0.42, 0.08), (0.3, 0.1), (0.28, 0.2), (0.12, 0.08), (0.17, 0.34), (0.08, 0.28), (0, 0.46)]
        leaf = leaf + [(-u, v) for u, v in leaf[-2:0:-1]]
        for p, q in zip(leaf, leaf[1:] + leaf[:1]):
            pts = [wave(1.2 + u, 0.6 + v, sway(1.2 + u) + 0.03 * f) for u, v in ((0, 0), p, q)]
            k.poly(red, *(pts[::-1] if f > 0 else pts))
    return b


def grounds(b, rnd=random.Random(4)):
    """Bare rock breaking through round its foot, and a rail of white posts and chain on the seaward side."""
    k, m = b.k, b.m
    rock, post, chain = m("ctcrag", 0x9a8f82, 0.97), m("ctposts", 0xdcdad2, 0.8), m("ctchain", 0x9a9a96, 0.6)
    for i in range(16):
        a = math.tau * i / 16 + rnd.uniform(-0.1, 0.1)
        r = rnd.uniform(8.2, 12.0)
        k.ball(rock, rnd.uniform(1.4, 2.6), (r * math.cos(a) - 1, -0.75, r * math.sin(a)), (1.4, 0.55, 1.0), 7, 5, 20)
    last = None
    for i in range(13):
        a = math.radians(-30 + 150 * i / 12)
        q = (13.5 * math.cos(a) - 1, -0.6, 13.5 * math.sin(a))
        k.pipe(post, [(q[0], -3.0, q[2]), (q[0], 0.45, q[2]), (q[0], 0.55, q[2])], [0.16, 0.16, 0.08], 8)
        if last:
            k.pipe(chain, [(last[0] + (q[0] - last[0]) * t, 0.3 - 1.1 * t * (1 - t), last[2] + (q[2] - last[2]) * t) for t in (0, 0.25, 0.5, 0.75, 1)], 0.035, 4)
        last = q


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    b = tower(name)
    grounds(b)
    o = join([s.solid(t) for s, t in b.skins if s.faces] + [b.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.5, 14, True)
    export(os.path.join(out_, name + ".glb"), [o])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "-1,7,0,24").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((20, 6), (-60, 14), (180, 12), (250, 40)), 900)
