"""Siwash Rock, the sea stack off Stanley Park, for City Drive: a blocky column with a brow leaning out over the water, an outcrop
and a windblown fir on its top, a shelf at the tide line.
  python siwash.py OUT siwash-rock [preview]
Metres from its middle; y 0 the water, +z toward the seawall, +x to the right as seen from there. Sculpted as a soft solid, broken
into blocks, and painted in numpy; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from lib import export, reset  # noqa: E402
from painted import blur, look, noise, picture, rgb, solid, together  # noqa: E402
from sculpt import cutdown, melt, net  # noqa: E402

# height, and the column's left edge, right edge, back and front there
SIDES = np.array([
    (-4, -6.6, 6.0, -5.4, 5.6), (0, -5.7, 5.4, -4.9, 5.0), (2, -5.5, 4.8, -4.6, 4.7), (4, -5.0, 4.5, -4.4, 4.3), (5.4, -5.0, 4.3, -4.3, 4.2),
    (6.4, -6.0, 4.2, -4.3, 4.3), (8, -5.4, 4.2, -4.2, 4.4), (10, -4.6, 4.3, -4.1, 4.3), (11.5, -3.6, 4.1, -3.9, 4.0), (13, -3.0, 3.6, -3.4, 3.5),
    (14.2, -2.6, 2.7, -2.7, 2.8), (18, -2.6, 2.7, -2.7, 2.8)])


def hashed(i, seed):
    n = (i[..., 0] * 73856093 ^ i[..., 1] * 19349663 ^ i[..., 2] * 83492791 ^ seed * 2654435) & 0xFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def blocks(P, size, seed):
    """Broken rock: how far each block stands out ( -1 to 1 ), and how near a joint is ( 0 at it )."""
    q = P / np.array(size, float)
    base = np.floor(q).astype(np.int64)
    one, two, mine = np.full(P.shape[:-1], 99.0), np.full(P.shape[:-1], 99.0), np.zeros(P.shape[:-1])
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                i = base + np.array((a, b, c))
                at = i + 0.12 + 0.76 * np.stack([hashed(i, seed + s) for s in (1, 2, 3)], -1)
                d = np.linalg.norm(q - at, axis=-1)
                near = d < one
                two = np.where(near, one, np.minimum(two, d))
                mine = np.where(near, hashed(i, seed + 4) * 2 - 1, mine)
                one = np.where(near, d, one)
    return mine, two - one


def swell(P, size, seed):
    q = P / size
    i = np.floor(q).astype(np.int64)
    f = q - i
    f = f * f * (3 - 2 * f)
    out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = np.abs(1 - a - f[..., 0]) * np.abs(1 - b - f[..., 1]) * np.abs(1 - c - f[..., 2])
                out = out + w * (hashed(i + np.array((a, b, c)), seed) * 2 - 1)
    return out


def lump(P, at, size, turn=0.0):
    """A squarish boulder."""
    q = P - np.array(at, float)
    c, s = math.cos(turn), math.sin(turn)
    q = np.stack([q[..., 0] * c + q[..., 2] * s, q[..., 1], -q[..., 0] * s + q[..., 2] * c], -1) / np.array(size, float)
    return ((np.abs(q) ** 3.2).sum(-1) ** (1 / 3.2) - 1) * min(size)


def rock(P):
    warp = np.stack([swell(P, 5.0, 21), swell(P, 5.0, 22), swell(P, 5.0, 23)], -1)
    B = P + 0.9 * warp
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    l, r, b, f = (np.interp(y, SIDES[:, 0], SIDES[:, i]) for i in (1, 2, 3, 4))
    u, v = (x - (l + r) / 2) / ((r - l) / 2), (z - (b + f) / 2) / ((f - b) / 2)
    d = ((np.abs(u) ** 2.7 + np.abs(v) ** 2.7) ** (1 / 2.7) - 1) * (r - l) / 2 * 0.92
    d = -melt(-d, -(y - 14.1 + 0.10 * np.abs(x - 0.3) ** 1.6 + 0.05 * z), 0.9)
    # the shelf: out to the right and round the front, and a low skirt
    d = melt(d, lump(P, (6.0, -1.0, 2.2), (4.7, 2.9, 3.3), 0.25), 0.6)
    d = melt(d, lump(P, (6.2, -0.9, 5.0), (3.7, 2.5, 3.5), 0.1), 0.6)
    d = melt(d, lump(P, (3.2, -0.6, 4.6), (3.4, 2.1, 2.2), -0.2), 0.5)
    d = melt(d, lump(P, (-1.2, 0.6, 4.4), (2.7, 2.2, 1.5), 0.1), 0.5)
    d = melt(d, lump(P, (-4.0, -1.5, 2.4), (4.0, 2.0, 4.6), 0.2), 0.6)
    d = melt(d, lump(P, (0.5, -1.6, -3.6), (6.0, 2.0, 3.6), 0.1), 0.6)
    # the hollow under the brow, and a cleft up the front
    d = -melt(-d, lump(P, (-6.2, 4.4, 1.0), (1.3, 1.5, 3.4)), 0.7)
    d = -melt(-d, lump(P, (4.9, 6.0, 3.8), (0.8, 5.0, 1.3), 0.7), 0.6)
    # the outcrop beside the tree: two stones, one on the other
    d = melt(d, lump(P, (-1.6, 14.9, 0.3), (1.0, 1.35, 1.1), 0.3), 0.15)
    d = melt(d, lump(P, (-0.6, 14.4, 0.7), (0.9, 0.7, 0.9), -0.4), 0.1)
    big, joint = blocks(B * (1, 1, 1) + B[..., [1, 0, 1]] * (0.15, 0.1, 0.1), (2.4, 1.5, 2.4), 5)
    mid, seam = blocks(B, (1.0, 0.62, 1.0), 9)
    big, mid = big * np.clip(joint / 0.16, 0, 1), mid * np.clip(seam / 0.2, 0, 1)
    d = d - 0.34 * big - 0.15 * mid - 0.35 * swell(P, 2.6, 31) - 0.12 * swell(P, 0.7, 32)
    d = d + 0.26 * np.exp(-(joint / 0.12) ** 2) + 0.09 * np.exp(-(seam / 0.11) ** 2)
    return d * 0.8


def bark_of_stone():
    """Its picture, round it and up it: grey-green volcanic rock, rust, moss on ledges, a black weedy foot."""
    N, over = 1024, 160
    rnd = np.random.default_rng(1967)
    W = N + over
    y = (17.0 - (np.arange(N) + 0.5) / N * 20.0)[:, None] * np.ones((1, W))            # metres above the water
    c = np.ones((N, W, 3)) * rgb(0x7d7666)
    big, mid, fine = noise((N, W), 130, 110, rnd), noise((N, W), 34, 30, rnd), noise((N, W), 3, 3, rnd)
    c += (rgb(0xa1998a) - c) * np.clip(0.9 * big + 0.4 * mid, 0, 1)[..., None] * 0.75
    c += (rgb(0x5d584d) - c) * np.clip(-0.8 * big + 0.5 * mid, 0, 1)[..., None] * 0.7
    rust = np.clip(noise((N, W), 80, 60, rnd) + 0.5 * noise((N, W), 14, 18, rnd) - 0.35, 0, 1)
    c += (rgb(0x8f6446) - c) * (0.75 * rust)[..., None]
    moss = np.clip(noise((N, W), 60, 45, rnd) + 0.6 * noise((N, W), 10, 10, rnd) - 0.45 + 0.05 * (y - 7), 0, 1)
    c += (rgb(0x6c7440) - c) * (0.75 * moss)[..., None]
    c += (rgb(0x59683a) * (1 + 0.2 * mid)[..., None] - c) * (0.8 * np.clip((y - 13.4 + mid) / 0.9, 0, 1) * (y < 14.7))[..., None]
    crack = np.exp(-(noise((N, W), 17, 46, rnd) / 0.05) ** 2) + 0.7 * np.exp(-(noise((N, W), 60, 13, rnd) / 0.05) ** 2)
    c *= (1 - 0.42 * np.clip(blur(crack, 1), 0, 1))[..., None]
    c *= (1 + 0.13 * fine + 0.10 * noise((N, W), 8, 9, rnd))[..., None]
    tide = 1.5 + 0.5 * mid
    c += (rgb(0x3b3529) * (1 + 0.35 * noise((N, W), 5, 5, rnd))[..., None] - c) * np.clip((tide - y) / 0.6, 0, 0.88)[..., None]
    c += (rgb(0xb9b29d) - c) * (0.5 * np.clip((y - tide) / 0.3, 0, 1) * np.clip((tide + 0.9 - y) / 0.6, 0, 1) * np.clip(mid + 0.3, 0, 1))[..., None]   # barnacles
    t = (np.arange(over) / over)[None, :, None]
    c[:, :over] = c[:, :over] * t + c[:, N:] * (1 - t)
    return picture("siwash_face", np.clip(c[:, :N], 0, 1), 0.95)


def skinned(name, points, faces, material):
    """The rock with its picture wrapped round it, the join closed."""
    p = np.array(points)
    o = solid(name, points, faces, material, lambda q: np.stack([np.arctan2(q[:, 2], q[:, 0]) / math.tau, (q[:, 1] + 3) / 20], 1), 40)
    lay = o.data.uv_layers[0].data
    for f in o.data.polygons:
        us = [lay[i].uv[0] for i in f.loop_indices]
        if max(us) - min(us) > 0.5:
            for i in f.loop_indices:
                if lay[i].uv[0] < 0:
                    lay[i].uv[0] += 1
    return o


def needles():
    N = 128
    rnd = np.random.default_rng(6)
    c = np.ones((N, N, 3)) * rgb(0x4c6b38) * (1 + 0.45 * noise((N, N), 30, 3, rnd) + 0.2 * noise((N, N), 5, 2, rnd))[..., None]
    c += (rgb(0x86994c) - c) * np.clip(noise((N, N), 25, 6, rnd) - 0.2, 0, 1)[..., None]
    return picture("siwash_needles", np.clip(c, 0, 1), 0.95)


def fir():
    """The fir, blown toward +x: a few leaning stems, limbs, and flat sprays of needles hanging from them."""
    rnd = np.random.default_rng(12)
    wp, wf, lp, lf, uv = [], [], [], [], []

    def stick(a, b, ra, rb):
        a, b = np.array(a, float), np.array(b, float)
        t = (b - a) / np.linalg.norm(b - a)
        u = np.cross(t, (0.3, 0.2, 1.0))
        u /= np.linalg.norm(u)
        v = np.cross(t, u)
        o = len(wp)
        for q, r in ((a, ra), (b, rb)):
            for i in range(5):
                wp.append(tuple(q + r * (math.cos(math.tau * i / 5) * u + math.sin(math.tau * i / 5) * v)))
        for i in range(5):
            j = (i + 1) % 5
            wf.append((o + i, o + j, o + 5 + j, o + 5 + i))

    def spray(at, out, size):
        """A flat fan of three blades, both faces, dropping at its tip."""
        out = out / np.linalg.norm(out)
        side = np.cross(out, (0, 1, 0))
        side /= np.linalg.norm(side) + 1e-6
        for turn in (-0.75, 0.0, 0.75):
            d = out * math.cos(turn) + side * math.sin(turn)
            w = np.cross(d, (0, 1, 0)) * 0.22 * size
            m = at + d * size * 0.55 + np.array((0, 0.05 * size, 0))
            e = at + d * size * (1.05 if turn == 0 else 0.85) - np.array((0, 0.20 * size, 0))
            q = [at, m + w, e, m - w]
            s = float(rnd.uniform(0, 1))
            for turned in (q, q[::-1]):
                o = len(lp)
                lp.extend(tuple(p) for p in turned)
                lf.append((o, o + 1, o + 2, o + 3))
                uv.extend([(s, 0), (s + 0.12, 0.5), (s, 1), (s - 0.12, 0.5)] if turned is q else [(s - 0.12, 0.5), (s, 1), (s + 0.12, 0.5), (s, 0)])

    for foot, tip, r in (((0.2, 13.4, 0.1), (0.9, 18.6, 0.0), 0.17), ((0.7, 13.4, 0.5), (2.3, 17.7, 0.7), 0.12), ((0.5, 13.4, -0.4), (0.0, 17.4, -0.9), 0.11), ((1.0, 13.4, -0.2), (3.0, 16.7, -0.9), 0.10)):
        foot, tip = np.array(foot, float), np.array(tip, float)
        bend = np.array((-0.25, 0, 0.1))
        line = [foot + (tip - foot) * t + bend * math.sin(math.pi * t) for t in np.linspace(0, 1, 6)]
        for i in range(5):
            stick(line[i], line[i + 1], r * (1 - i / 5.5), r * (1 - (i + 1) / 5.5))
        for n in range(24):
            t = 0.30 + 0.70 * (n + rnd.uniform(0, 1)) / 24
            at = np.array([np.interp(t, np.linspace(0, 1, 6), [q[c] for q in line]) for c in range(3)])
            a = n * 2.4 + rnd.uniform(-0.5, 0.5)
            d = np.array((math.cos(a) + 0.55, 0.22 + 0.5 * (t > 0.85), math.sin(a)))
            long = (2.1 * (1 - t) ** 0.6 + 0.45) * rnd.uniform(0.65, 1.15) * (1 + 0.35 * (math.cos(a) > 0.2))
            d /= np.linalg.norm(d)
            end = at + d * long
            stick(at, end, 0.035, 0.012)
            for s in np.arange(0.25, 1.01, 0.17 if long > 0.9 else 0.3):
                p = at + d * long * s + rnd.uniform(-0.12, 0.12, 3)
                out = d + rnd.uniform(-0.7, 0.7, 3) * (1, 0.35, 1)
                spray(p, out, rnd.uniform(0.55, 0.95))
    bark = picture("siwash_bark", np.ones((8, 8, 3)) * rgb(0x54483c), 0.95)
    at = np.array(uv)
    return [solid("fir-wood", wp, wf, bark, lambda p: p[:, :2], 60), solid("fir-green", lp, lf, needles(), lambda p: at, 20)]


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    p, f = cutdown(*net(rock, (-9.5, -3.2, -8.5), (12.0, 17.2, 9.8), 0.16), 15000)
    o = together(name, [skinned("stack", p, f, bark_of_stone()), *fir()], 3.0, 0.4, 24)
    export(os.path.join(out, name + ".glb"), [o])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (1, 8, 0), 26, [(90, 3), (0, 12), (200, 4), (45, 30)], 900)
