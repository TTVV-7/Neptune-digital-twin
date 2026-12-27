"""Cabot Tower on Signal Hill, St John's ( 1900 ), for City Drive: a squat two-storey block of grey rubble on a spreading red foot, a taller eight-sided tower on its corner, flagpoles on its roof.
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
from lonsdaleold import Block, boards  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402


GREY = (0x7f857b, 0x6d736c, 0x8f938a, 0x646a66, 0x77806f, 0x9c9a8c)
BROWN = (0x8d8272, 0x766f66, 0x9c8e79, 0x6b6660, 0x857a6c, 0xa29682)
RED = (0x92706c, 0x806060, 0x9c7c72, 0x74585a, 0x8c6c62, 0xa68a7e)


def rubble(name="ct_walling", tones=BROWN, joint=0xb9b2a4, wide=4):
    """Squared rubble of every size, pale mortar round it; 5 m to the tile."""
    rnd = np.random.default_rng(12)
    N = 1024
    c = np.zeros((N, N, 3))
    high = [56, 40, 72, 48, 64, 36, 60, 44, 76, 52, 68, 40, 56, 48, 72, 64, 44, 84]
    high = [round(h * N / sum(high)) for h in high]
    high[-1] += N - sum(high)
    tones, joint = [rgb(v) for v in tones], rgb(joint)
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
                    c[y0:y0 + wide, x0:x1] = joint
                    c[y0:y1, x0:min(x0 + wide, x1)] = joint
            x += w
        top += h
    c *= (1 + 0.10 * noise((N, N), 14, 14, rnd) + 0.05 * noise((N, N), 4, 4, rnd) + 0.08 * pale)[..., None]
    return picture(name, np.clip(c, 0, 1), 0.95)


def dressed():
    rnd = np.random.default_rng(5)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    row = y // 64
    at = (x + (row % 2) * 90) % N
    own = rnd.uniform(-1, 1, (8, 4))[row, at // 128]
    c = np.ones((N, N, 3)) * rgb(0x9d917a) * (1 + 0.1 * own + 0.07 * noise((N, N), 30, 30, rnd))[..., None]
    c *= np.where((y % 64 < 3) | (at % 128 < 3), 0.78, 1.0)[..., None]
    return picture("ct_dressed", np.clip(c, 0, 1), 0.93)


H = 4.55
TOP = 10.15
MID = 5.0


def tower(name):
    b = Block()
    k, m = b.k, b.m
    rough, red, fair = b.skin(rubble("ct_grey", GREY, 0xc9c6b8, 6), 5.0, "rubble"), b.skin(rubble("ct_red", RED, 0xc8bcb0, 6), 5.0, "redrubble"), b.skin(dressed(), 4.0, "dressed")
    trim, sash, iron, pole = m("ctrim", 0x9d917a, 0.93), m("csash", 0xc4ccd6, 0.6), m("iron", 0x2c2e30, 0.7), m("ctpole", 0x9aa0a4, 0.8)
    ring = right([(-H, -H), (H, -H), (H, H), (-H, H)])
    sides = [edge(p, q) for p, q in zip(ring, ring[1:] + ring[:1])]
    door = min(range(4), key=lambda i: sides[i](0, 0)[2])                                    # the way in, on the town's side
    LOW = 0.12                                                                               # ( the lower storey stands out this far )

    def triple(F, y0, y1, d):
        lights = [(s - 0.3, s + 0.3, y0, y1) for s in (-1.0, 0.0, 1.0)]
        a, c = y0 - 0.28, y1 + 0.32
        b.wall(fair, F, a, c, lights, -1.55, 1.55, d + 0.05)
        for u, v in ((-1.55, -1), (1.55, 1)):
            fair.poly(*[F(u, y, q) for y, q in ((a, d), (a, d + 0.05), (c, d + 0.05), (c, d))][::-v])
        for q in lights:
            b.light(fair, F, q, sash, 0.24, d + 0.05, trim)
        return (-1.55, 1.55, a, c)
    for i, F in enumerate(sides):
        up = triple(F, 5.65, 6.9, 0.0)
        if i != door:
            low = triple(F, 2.15, 3.6, LOW)
        else:
            low = (-1.25, 1.25, -0.5, 3.7)
            q = (-0.75, 0.75, 0.15, 2.9)
            b.wall(fair, F, low[2], low[3], [q], low[0], low[1], LOW + 0.05)
            for u, v in ((low[0], -1), (low[1], 1)):
                fair.poly(*[F(u, y, e) for y, e in ((low[2], 0), (low[2], LOW + 0.05), (low[3], LOW + 0.05), (low[3], 0))][::-v])
            b.light(fair, F, q, iron, 0.5, LOW + 0.05, up=0, bars=2)
            k.box(m("ctdoor", 0x6b3a30, 0.7), (1.4, 2.1, 0.08), (0, 0.15, -0.3), F)
            for j in range(4):
                k.box(trim, (2.2, 0.18 + 1.0, 0.36), (0, -1.6 + 0.18 * (3 - j) + 0.18, 0.9 + 0.36 * j), F)
        b.wall(rough, F, 1.7, MID, [low], -H - LOW, H + LOW, LOW)
        b.wall(rough, F, MID, TOP - 0.3, [up])
        # Its red foot, spreading.
        gap = [low] if i == door else []
        for a, c in (((-H, low[0]), (low[1], H)) if gap else ((-H, H),)):
            lean = lambda s, y, h=H: F(s * (1 if abs(s) < h - 0.01 else (h + LOW + 0.05 + 0.6 * (1.9 - y) / 1.9) / h), y, LOW + 0.05 + 0.6 * (1.9 - y) / 1.9)  # noqa: E731
            red.poly(lean(c, -3.5), lean(a, -3.5), lean(a, 1.9), lean(c, 1.9))
        if gap:
            for s_, v in ((low[0], 1), (low[1], -1)):
                red.poly(*[F(s_, y, d) for y, d in ((-3.5, 0), (-3.5, LOW + 0.65 + 0.6 * 3.5 / 1.9), (1.9, LOW + 0.05), (1.9, 0))][::v])
        fair.poly(F(H + LOW + 0.05, 1.9, LOW + 0.05), F(-H - LOW - 0.05, 1.9, LOW + 0.05), F(-H - LOW, 1.96, LOW), F(H + LOW, 1.96, LOW))
        for e in (-1, 1):                                                                    # cut stone up its corners, long and short
            for j in range(16):
                w, y = (0.95 if j % 2 else 0.6), 2.0 + j * 0.5
                if y + 0.47 < TOP - 0.3:
                    r = LOW if y + 0.4 < MID else 0
                    bar(fair, F, *sorted((e * (H + r), e * (H + r - w))), y, y + 0.47, r - 0.02, r + 0.07)
        for y, high, reach in ((MID - 0.1, 0.26, 0.2), (8.45, 0.26, 0.42), (TOP - 0.22, 0.22, 0.46)):
            turn = reach if i % 2 else -0.03
            bar(fair, F, -H - turn, H + turn, y, y + high, -0.2, reach)
        n = 13                                                                               # the parapet stands out on blocks
        for j in range(n):
            s = (j - (n - 1) / 2) * 0.68
            bar(fair, F, s - 0.19, s + 0.19, 7.75, 8.45, 0, 0.36)
            bar(fair, F, s - 0.15, s + 0.15, 7.5, 7.75, 0, 0.2)
        b.wall(rough, F, 8.7, TOP - 0.2, (), -H - 0.36, H + 0.36, 0.36)
    r = out(ring, -0.35)
    lid(b.even("tarred", 0x86857f, 0.95), r, TOP - 1.1)
    for p, q in zip(r, r[1:] + r[:1]):
        b.wall(rough, edge(q, p), TOP - 1.1, TOP - 0.02)
    # Buttresses at the corners the turret leaves free, a sloping cap on each.
    for i, F in enumerate(sides):
        for e in (-1, 1):
            c = F(e * H, 0, 0)
            if c[0] < 0 and c[2] > 0 or i == door:
                continue
            s0, s1 = sorted((e * (H + 0.16), e * (H - 0.85)))
            d0, d1 = LOW - 0.05, LOW + 0.42
            bar(fair, F, s0, s1, 1.6, 4.3, d0, d1)
            lo, hi = 4.3, 5.1
            fair.poly(F(s1, lo, d1), F(s0, lo, d1), F(s0, hi, d0), F(s1, hi, d0))
            fair.poly(F(s0, lo, d1), F(s0, lo, d0), F(s0, hi, d0))
            fair.poly(F(s1, lo, d0), F(s1, lo, d1), F(s1, hi, d0))
            red.poly(F(s1, -3.5, d1 + 1.0), F(s0, -3.5, d1 + 1.0), F(s0, 1.65, d1 + 0.06), F(s1, 1.65, d1 + 0.06))
            red.poly(F(s0, -3.5, d1 + 1.0), F(s0, -3.5, 0), F(s0, 1.65, 0), F(s0, 1.65, d1 + 0.06))
            red.poly(F(s1, -3.5, 0), F(s1, -3.5, d1 + 1.0), F(s1, 1.65, d1 + 0.06), F(s1, 1.65, 0))
            fair.poly(F(s1, 1.65, d1 + 0.06), F(s0, 1.65, d1 + 0.06), F(s0, 1.7, d1 - 0.02), F(s1, 1.7, d1 - 0.02))
    # The eight-sided tower on its corner, three metres taller.
    X, Z, R, UP = -5.6, 3.15, 2.2, 13.2
    eight = lambda r_: right([(X + r_ * math.cos(math.pi * (j + 0.5) / 4), Z + r_ * math.sin(math.pi * (j + 0.5) / 4)) for j in range(8)])  # noqa: E731
    foot0, foot1 = eight(R + 0.12 + 0.6 * 5.4 / 1.9), eight(R + 0.12)
    for (p0, q0), (p1, q1) in zip(zip(foot0, foot0[1:] + foot0[:1]), zip(foot1, foot1[1:] + foot1[:1])):
        red.poly((q0[0], -3.5, q0[1]), (p0[0], -3.5, p0[1]), (p1[0], 1.9, p1[1]), (q1[0], 1.9, q1[1]))
    lid(fair, foot1, 1.9)
    for j, (p, q) in enumerate(zip(eight(R), eight(R)[1:] + eight(R)[:1])):
        F = edge(p, q)
        mid = F(0, 0, 0)
        free = mid[0] < -H - 0.2 or mid[2] > H + 0.1
        lights = [(-0.3, 0.3, 2.25, 3.7), (-0.3, 0.3, 5.9, 7.05)] if free and j % 2 else []
        b.wall(rough, F, 1.8, 10.6, lights)
        for q2 in lights:
            b.light(rough, F, q2, sash, 0.2, sill=trim)
            for u in (q2[0] - 0.1, q2[1] + 0.1):
                bar(fair, F, u - 0.1, u + 0.1, q2[2], q2[3] + 0.25, 0, 0.05)
            bar(fair, F, -0.4, 0.4, q2[3], q2[3] + 0.25, 0, 0.055)
        h = F.long / 2
        for e in (-1, 1):
            for i in range(17):
                w = 0.44 if i % 2 else 0.27
                bar(fair, F, *sorted((e * h, e * (h - w))), 2.0 + i * 0.5, 2.46 + i * 0.5, -0.02, 0.05)
        out_F = edge(*[(x + (x - X) * 0.13, z + (z - Z) * 0.13) for x, z in (p, q)])          # its head, out on heavy blocks, small windows between
        pane = (-0.24, 0.24, 10.8, 11.4)
        b.wall(rough, F, 10.6, 11.7, [pane])
        b.light(rough, F, pane, sash, 0.2, sill=trim)
        for e in (-1, 1):
            bar(fair, F, *sorted((e * h, e * 0.34)), 11.1, 11.7, 0, 0.3)
            bar(fair, F, *sorted((e * h, e * 0.4)), 10.7, 11.1, 0, 0.17)
        b.wall(rough, out_F, 11.7, UP - 0.2)
    for y, high, reach in ((MID - 0.1, 0.24, 0.12), (7.6, 0.2, 0.12), (8.45, 0.26, 0.16), (11.7, 0.22, 0.4), (UP - 0.22, 0.22, 0.38)):
        big = eight(R + reach)
        fair.walls(big[::-1], y, y + high)
        lid(fair, big, y + high)
        lid(fair, big, y, False)
    # On its roof: the brick chimney and its cream pot, the boarded head of the stair; three grey poles, a yard on the tallest, the flag.
    k.box(m("ctbrick", 0x9a5a48, 0.9), (0.75, 1.0, 0.6), (X + 0.9, UP - 0.05, Z - 0.6))
    k.turned(m("ctpot", 0xdcc894, 0.8), [(0.2, 0), (0.17, 0.5), (0.24, 0.55), (0.24, 0.62), (0.17, 0.66), (0.24, 0.72), (0.22, 0.85), (0.0, 0.9)], 9, at=(X + 0.9, UP + 0.95, Z - 0.6))
    b.boarding = b.skin(boards("ct_boards", 0x96a0aa), 1.6, "boards")
    hut = right([(-3.9, 0.9), (-1.5, 0.9), (-1.5, 3.9), (-3.9, 3.9)])
    b.boarding.walls(hut[::-1], TOP - 1.1, TOP + 1.05)
    lid(b.even("hutroof", 0x74484a, 0.85), out(hut, 0.12), TOP + 1.17)
    b.even("hutroof", 0x74484a, 0.85).walls(out(hut, 0.12)[::-1], TOP + 1.03, TOP + 1.17)
    mast = (0.3, -0.2)
    other = ((0.3, 1.9, 6.8), (0.3, -2.6, 5.7))
    k.pipe(pole, [(mast[0], TOP - 1.1, mast[1]), (mast[0], TOP + 9.0, mast[1])], 0.13, 8, 0.07)
    k.ball(pole, 0.16, (mast[0], TOP + 9.1, mast[1]))
    k.pipe(pole, [(mast[0] + 0.12, TOP + 5.6, mast[1] - 1.15), (mast[0] + 0.12, TOP + 5.6, mast[1] + 1.15)], 0.055, 6)
    for x, z, high in other:
        k.pipe(pole, [(x, TOP - 1.1, z), (x, TOP + high, z)], 0.11, 8, 0.07)
        k.ball(pole, 0.15, (x, TOP + high + 0.08, z))
    for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        k.pipe(iron, [(mast[0], TOP + 6.4, mast[1]), (sx * 4.0, TOP, sz * 4.0)], 0.018, 3)
    red_, white = m("flagred", 0xe0322e, 0.8), m("flagwhite", 0xf6f6f4, 0.8)
    wave = lambda u, v, e_=0.0: (other[0][0] + e_, TOP + 5.3 + v, other[0][1] + 0.1 + u)  # noqa: E731
    sway = lambda u: 0.16 * math.sin(u * 3.4)  # noqa: E731
    for f in (1, -1):
        for u0, u1, c in ((0, 0.6, red_), (0.6, 1.8, white), (1.8, 2.4, red_)):
            n = 6 if c is white else 3
            for i in range(n):
                p, q = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
                pts = [wave(p, 0, sway(p) + 0.01 * f), wave(q, 0, sway(q) + 0.01 * f), wave(q, 1.2, sway(q) + 0.01 * f), wave(p, 1.2, sway(p) + 0.01 * f)]
                k.poly(c, *(pts[::-1] if f > 0 else pts))
        leaf = [(0, -0.42), (0.04, -0.2), (0.3, -0.24), (0.24, -0.1), (0.42, 0.08), (0.3, 0.1), (0.28, 0.2), (0.12, 0.08), (0.17, 0.34), (0.08, 0.28), (0, 0.46)]
        leaf = leaf + [(-u, v) for u, v in leaf[-2:0:-1]]
        for p, q in zip(leaf, leaf[1:] + leaf[:1]):
            pts = [wave(1.2 + u, 0.6 + v, sway(1.2 + u) + 0.05 * f) for u, v in ((0, 0), p, q)]
            k.poly(red_, *(pts[::-1] if f > 0 else pts))
    return b


def grounds(b, rnd=random.Random(4)):
    """Bare rock breaking through round its foot, and a rail of white posts and chain on the seaward side."""
    k, m = b.k, b.m
    rock, post, chain = m("ctcrag", 0x9a8f82, 0.97), m("ctposts", 0xa8a89e, 0.9), m("ctchain", 0x9a9a96, 0.6)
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
