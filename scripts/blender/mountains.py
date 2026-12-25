"""Mount Rushmore and Petra's Treasury for City Drive, each sculpted with the rock it is cut into.
  python mountains.py OUT mount-rushmore|petra-treasury [preview]
Metres from its middle; +z its front. Drawn from numbers; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from lib import export, reset  # noqa: E402
from painted import blur, look, noise, picture, rgb, solid, together  # noqa: E402
from sculpt import cutdown, egg, limb, melt, net  # noqa: E402

V = np.array


def cut(d, tool, k):
    """The solid with the tool taken out of it, its edge softened k wide."""
    return -melt(-d, tool, k)


def sway(x, y, z):
    """Weathered granite: broad swells, upright joints, small knocks. About -1 to 1."""
    a = np.sin(x * 0.21 + 1.7 * np.sin(y * 0.06 + 0.5) + z * 0.13) * np.sin(z * 0.17 + y * 0.09 + 1.1)
    b = np.sin(x * 0.55 + 2.1 * np.sin(y * 0.11 + z * 0.2)) * np.sin(y * 0.27 + 1.3 * np.sin(x * 0.3))
    c = np.sin(x * 1.3 + 2.0 * np.sin(y * 0.5) + z) * np.sin(y * 1.1 + 1.6 * np.sin(z * 0.7 + x * 0.6))
    joint = np.abs(np.sin(x * 0.19 + 0.9 * np.sin(y * 0.07 + 2) + z * 0.08))
    return 0.55 * a + 0.28 * b + 0.12 * c - 0.7 * np.exp(-(joint / 0.07) ** 2)


def face(P, who):
    """A head two units tall, chin to crown, looking along +z."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    S = np.stack([np.abs(x), y, z], -1)
    X = S[..., 0]
    wide = {"washington": 1.04, "jefferson": 0.95, "roosevelt": 1.06, "lincoln": 0.93}[who]
    Q = S / V((wide, 1, 1))
    d = melt(egg(Q, (0, 0.20, -0.14), (0.66, 0.80, 0.80)), egg(Q, (0, -0.28, 0.12), (0.50, 0.74, 0.55)), 0.16)
    d = melt(d, limb(Q, (0.40, -0.46, 0.02), (0.14, -0.80, 0.42), 0.17, 0.17), 0.14)                   # the jaw
    gaunt = who == "lincoln"
    d = melt(d, egg(Q, (0.34, 0.00, 0.42), (0.19, 0.13, 0.19)), 0.10)                                  # cheekbones
    d = cut(d, egg(Q, (0.42, -0.34, 0.50), (0.13, 0.22, 0.15) if gaunt else (0.10, 0.17, 0.08)), 0.12)  # hollow of the cheek
    d = melt(d, limb(Q, (0.08, 0.250, 0.665), (0.41, 0.235, 0.500), 0.095, 0.085), 0.05)               # the brow
    d = cut(d, egg(Q, (0.245, 0.095, 0.700), (0.175, 0.105, 0.215)), 0.05)                              # the socket
    d = melt(d, egg(Q, (0.245, 0.085, 0.440), (0.130, 0.105, 0.125)), 0.02)                             # the eye
    ex = (X / wide - 0.245) / 0.150
    for at, r, bow in ((0.122, 0.036, 0.045), (0.036, 0.026, -0.030)):                                  # its lids
        line = np.hypot(y - at - bow * (1 - np.clip(ex, -1, 1) ** 2) + bow, z - 0.578 + 0.11 * ex * ex)
        d = melt(d, np.maximum(line - r, (np.abs(ex) - 1) * 0.15), 0.018)
    ring = np.hypot(X / wide - 0.245, y - 0.085)
    d = np.maximum(d, -np.maximum(np.maximum(ring - 0.050, 0.022 - np.hypot(X / wide - 0.258, y - 0.102)), 0.50 - z))   # the pupil, a shaft left in it to catch the light
    long = {"washington": 0.92, "jefferson": 0.90, "roosevelt": 0.86, "lincoln": 0.93}[who]
    d = melt(d, limb(Q, (0, 0.24, 0.640), (0, -0.13, long - 0.04), 0.068, 0.088), 0.045)                # the nose
    d = melt(d, egg(Q, (0, -0.165, long - 0.05), (0.085, 0.070, 0.090)), 0.03)
    d = melt(d, egg(Q, (0.098, -0.180, 0.745), (0.060, 0.058, 0.085)), 0.025)
    d = cut(d, egg(Q, (0.055, -0.235, 0.800), (0.030, 0.026, 0.040)), 0.012)
    d = cut(d, limb(Q, (0.165, -0.17, 0.740), (0.285, -0.44, 0.600), 0.034, 0.026), 0.04)               # from nose to mouth
    d = melt(d, egg(Q, (0, -0.330, 0.590), (0.235, 0.150, 0.110)), 0.08)
    thin = who == "washington"
    d = melt(d, egg(Q, (0, -0.365, 0.685), (0.215, 0.036 if thin else 0.044, 0.070)), 0.020)
    d = melt(d, egg(Q, (0, -0.470, 0.668), (0.175, 0.046 if thin else 0.056, 0.075)), 0.020)
    d = cut(d, np.maximum(np.hypot(y + 0.415 - 0.10 * X * X, z - 0.745 + 0.9 * X * X) - 0.034, X - 0.245), 0.014)
    d = cut(d, egg(Q, (0, -0.565, 0.680), (0.120, 0.040, 0.070)), 0.05)
    d = melt(d, egg(Q, (0, -0.720, 0.560), (0.170, 0.130, 0.120)), 0.07)                                # the chin
    ear = cut(egg(Q, (0.665, 0.02, -0.10), (0.075, 0.205, 0.140)), egg(Q, (0.735, 0.03, -0.07), (0.045, 0.130, 0.080)), 0.02)
    if who in ("roosevelt", "lincoln"):
        d = melt(d, ear, 0.03)
    lock = 0.018 * np.sin(y * 21 + 6 * X + 2 * np.sin(z * 5)) + 0.012 * np.sin(y * 9 - z * 17)          # the lie of the hair
    comb = 0.022 * np.sin(np.arctan2(x, y + 0.3) * 17 + 3 * z)
    if who == "washington":
        hair = melt(egg(S, (0, 0.34, -0.26), (0.79, 0.78, 0.80)), limb(S, (0.72, 0.30, -0.12), (0.66, -0.52, -0.24), 0.19, 0.21), 0.12) + lock + comb * 0.6
        hair = np.maximum(hair, z - 0.36 + 0.75 * np.clip(y - 0.62, 0, 1) * 0 - 0.10 * np.clip(0.9 - y, 0, 0.4))
        d = melt(d, hair, 0.035)
        d = melt(d, egg(S, (0, -1.02, 0.12), (0.52, 0.20, 0.44)) + 0.014 * np.sin(y * 34), 0.05)        # his stock, and his coat below
        coat = egg(S, (0, -2.05, -0.30), (1.42, 1.15, 0.80))
        lapel = np.abs(X - 0.30 - 0.42 * (-1.15 - y))
        coat = coat - 0.030 * (X > 0.30 + 0.42 * (-1.15 - y)) - 0.030 * np.exp(-((lapel - 0.16) / 0.09) ** 2)
        d = melt(d, coat, 0.05)
    elif who == "jefferson":
        hair = melt(egg(S, (0, 0.36, -0.22), (0.76, 0.74, 0.80)), limb(S, (0.66, 0.32, -0.02), (0.62, -0.62, -0.18), 0.17, 0.20), 0.12) + lock * 1.3 + comb * 0.7
        hair = np.maximum(hair, z - 0.47 + 0.16 * np.clip(0.75 - y, 0, 1) + 0.25 * np.exp(-(X / 0.10) ** 2) * (y > 0.5))
        d = melt(d, hair, 0.035)
        d = melt(d, egg(S, (0, -1.50, -0.22), (0.95, 0.98, 0.62)), 0.22)
    elif who == "roosevelt":
        hair = np.maximum(egg(S, (0, 0.36, -0.20), (0.71, 0.70, 0.80)) + lock * 0.7 + comb * 0.6, z - 0.42 - 0.22 * np.clip(0.8 - y, 0, 0.3) + 0.3 * np.clip(0.30 - y, 0, 1))
        d = melt(d, hair, 0.03)
        brush = np.minimum(limb(S, (0.02, -0.285, 0.745), (0.27, -0.345, 0.640), 0.078, 0.060), limb(S, (0.27, -0.345, 0.640), (0.34, -0.435, 0.560), 0.060, 0.022))
        d = melt(d, brush + 0.010 * np.sin(X * 60 + y * 20), 0.02)
        rim = np.abs(np.hypot(X - 0.255, y - 0.085) - 0.185)                                              # his spectacles, half in the stone
        d = melt(d, np.maximum(np.hypot(rim, np.clip(np.abs(z - 0.640 + 0.35 * np.clip(X - 0.2, 0, 1)) - 0.035, 0, None)) - 0.013, y - 0.16), 0.012)
        d = melt(d, limb(S, (0, 0.125, 0.755), (0.08, 0.110, 0.700), 0.016, 0.016), 0.012)
        d = melt(d, egg(S, (0, -1.50, -0.16), (0.95, 0.98, 0.62)), 0.22)
    else:
        mop = egg(S, (0, 0.40, -0.18), (0.73, 0.68, 0.78)) + lock * 1.4 + comb
        hair = np.maximum(mop, z - 0.44 - 0.20 * np.clip(0.75 - y, 0, 0.3) + 0.35 * np.clip(0.35 - y, 0, 1) - 0.08 * np.sin(x * 3 + 0.6))
        d = melt(d, hair, 0.03)
        beard = np.minimum(limb(S, (0.58, 0.02, 0.08), (0.46, -0.52, 0.24), 0.075, 0.125), limb(S, (0.46, -0.52, 0.24), (0.0, -0.86, 0.50), 0.125, 0.165))
        d = melt(d, beard + 0.016 * np.sin(y * 26 + X * 14) + 0.012 * np.sin(X * 31 - y * 9), 0.03)
        d = melt(d, egg(S, (0, -1.50, -0.22), (0.95, 0.98, 0.62)), 0.22)
    return d


# where, half its height, turned, bowed, tilted
HEADS = {"washington": (V((-24.5, 45.0, 4.2)), 9.6, -0.10, 0.02, 0.0), "jefferson": (V((-7.6, 43.6, -1.6)), 9.0, 0.22, -0.20, 0.10),
         "roosevelt": (V((7.6, 41.6, -1.0)), 8.8, -0.12, 0.02, 0.0), "lincoln": (V((22.6, 41.4, 0.2)), 9.4, -0.48, 0.04, 0.03)}


def turned(turn, nod, tilt):
    c, s = math.cos(nod), math.sin(nod)
    A = V(((1, 0, 0), (0, c, -s), (0, s, c)))
    c, s = math.cos(turn), math.sin(turn)
    B = V(((c, 0, s), (0, 1, 0), (-s, 0, c)))
    c, s = math.cos(tilt), math.sin(tilt)
    return B @ V(((c, -s, 0), (s, c, 0), (0, 0, 1))) @ A


def mountain(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    w = sway(x, y, z)
    front = z - (-2.4 + 0.10 * (40 - y) + 3.0 * np.exp(-((x + 25) / 13) ** 2) + 2.5 * np.exp(-((x - 24) / 11) ** 2) - 2.0 * np.exp(-((x - 7) / 7) ** 2))
    crest = y - (55.0 + 3.5 * np.sin(x * 0.10 + 0.6) + 2.0 * np.sin(x * 0.26 + 2) - 0.012 * x * x * (np.abs(x) > 0) - 0.10 * np.clip(z + 12, -40, 0) * -1)
    d = -melt(-front, -crest, 4.0)
    d = -melt(-d, -(np.abs(x + 2) + 0.28 * y - 64 + 0.10 * np.abs(z + 25)), 7.0)
    d = -melt(-d, -(-z - 50 + 0.35 * y), 9.0)
    d = d * 0.92 + 1.5 * w
    # the broken rock blasted off it, heaped below
    heap = (y - (25 - 0.58 * np.abs(z + 2) - 0.0085 * (x + 2) ** 2)) * 0.80
    lump = np.sqrt(np.abs(np.sin(x * 0.52 + 1.5 * np.sin(z * 0.4)) * np.sin(z * 0.58 + 1.4 * np.sin(x * 0.35 + y * 0.2))) + 0.02)
    heap = heap + 1.0 - 1.9 * lump + 0.5 * np.sin(x * 0.33 + z * 0.2)
    return melt(d, heap, 0.8)


def heads(P):
    d = np.full(P.shape[:-1], 99.0)
    for who, (at, r, turn, nod, tilt) in HEADS.items():
        x0, x1 = at[0] - r * 1.75, at[0] + r * 1.75
        near = (P[..., 0] > x0) & (P[..., 0] < x1)
        q = ((P[near] - at) @ turned(turn, nod, tilt)) / r
        d[near] = np.minimum(d[near], face(q, who) * r)
    return d


BOX = (V((-46.0, 12.0, -13.0)), V((40.0, 60.0, 17.0)))


def carved(P):
    m = mountain(P)
    h = heads(P)
    # Round the heads the cliff was dressed smooth.
    return melt(h, m, 1.8)


def rest(P):
    """The rest of the mountain, drawn back where the finer carving covers it."""
    lo, hi = BOX
    deep = np.min(np.minimum(P - lo, hi - P)[..., :2], axis=-1)
    return mountain(P) + np.clip(deep - 1.5, 0, 2.5) * (P[..., 2] > lo[2] + 1)


def unroll(q):
    u = q[:, 0] + q[:, 2] * 0.8 * np.tanh(q[:, 0] / 26)
    return np.stack([np.clip((u + 72) / 144, 0.003, 0.997), np.clip((q[:, 1] + 4) / 68, 0.003, 0.997)], -1)


def granite():
    W, H = 1024, 768
    rnd = np.random.default_rng(1941)
    x, y = np.meshgrid(-72 + (np.arange(W) + 0.5) / W * 144, 64 - (np.arange(H) + 0.5) / H * 68)
    c = np.ones((H, W, 3)) * rgb(0xa39a8b)
    big, mid, fine = noise((H, W), 70, 50, rnd), noise((H, W), 16, 12, rnd), noise((H, W), 1.6, 1.6, rnd)
    c *= (1 + 0.10 * big + 0.09 * mid + 0.09 * fine)[..., None]
    drip = noise((H, W), 90, 5, rnd)
    near = np.zeros((H, W))
    for at, r, *_ in HEADS.values():
        near = np.maximum(near, np.exp(-(((x - at[0]) / (r * 1.05)) ** 2 + ((y - at[1] + 2.5) / (r * 1.55)) ** 2) ** 2))
    dark = np.clip(drip * 1.6 - 0.35 + 0.5 * big, 0, 1) * (1 - 0.75 * near)
    c += (rgb(0x5b554c) - c) * (0.55 * dark * (y > 18))[..., None]
    c += (rgb(0xd3cabb) - c) * (0.62 * near)[..., None]
    pale = np.clip(noise((H, W), 26, 40, rnd) - 0.35, 0, 1)
    c += (rgb(0xcbb9a0) - c) * (0.7 * pale)[..., None]
    joints = np.exp(-((noise((H, W), 60, 14, rnd)) / 0.035) ** 2) * (noise((H, W), 40, 40, rnd) > -0.1)
    c *= (1 - 0.40 * blur(joints, 1) * (1 - 0.8 * near))[..., None]
    drill = (np.sin(x * 5.2) > 0.55) * np.clip(noise((H, W), 24, 24, rnd) + 0.1, 0, 1) * (y < 38) * (y > 20)
    c *= (1 - 0.16 * drill)[..., None]
    heap = np.clip((22 - y) / 6, 0, 1)
    rubble = noise((H, W), 7, 7, rnd)
    c += (rgb(0xb7aea0) * (1 + 0.28 * rubble + 0.12 * fine)[..., None] - c) * (0.75 * heap)[..., None]
    return picture("rushmore_stone", c, 0.95)


def rushmore(fine=0.21, tris=(26000, 9000)):
    stone = granite()
    p, f = cutdown(*net(carved, BOX[0], BOX[1], fine), tris[0])
    q, h = cutdown(*net(rest, (-74, -4, -58), (74, 64, 44), 1.15), tris[1])
    return together("mount-rushmore", [solid("heads", p, f, stone, unroll, 55), solid("mountain", q, h, stone, unroll, 38)], 6.0, 0.35)


# ---- Petra: the Treasury at the end of its gorge, rose sandstone worn round by the wind.
def gorge(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    beds = np.sin(y * 0.85 + 1.2 * np.sin(x * 0.09 + z * 0.07) + 0.5 * np.sin(x * 0.31))
    worn = 0.30 * beds + 0.75 * np.sin(x * 0.23 + 1.5 * np.sin(y * 0.10)) * np.sin(y * 0.17 + z * 0.19 + 0.7) + 0.9 * np.sin(z * 0.21 + 1.8 * np.sin(y * 0.08 + x * 0.05)) * np.sin(y * 0.11 + 2)
    crack = np.abs(np.sin(x * 0.13 + z * 0.17 + 0.8 * np.sin(y * 0.08)))
    worn = worn + 1.2 * np.exp(-(crack / 0.15) ** 2)
    top = 53 + 3 * np.sin(x * 0.12 + 1) + 2.5 * np.sin(z * 0.15 + x * 0.07)
    back = -melt(-(z - (1.8 + 0.045 * y)), -(y - top), 5.0)
    back = -melt(-back, -(np.abs(x) - 41 + 0.10 * y), 6.0)
    back = -melt(-back, -(-z - 36 + 0.12 * y), 6.0)
    def side(q, high, end, lean):
        d = -melt(-(-q + 14.8 + 0.20 * np.clip(z, 0, 60) + lean * y), -(q - 40 + 0.12 * y), 5.0)
        d = -melt(-d, -(y - high - 2.5 * np.sin(z * 0.2 + q * 0.2) + 0.22 * np.clip(z, 0, 60)), 5.0)
        return -melt(-d, -np.maximum(z - end, -z - 12), 6.0)
    d = melt(melt(back, side(-x, 47, 36, 0.10), 2.0), side(x, 43, 32, 0.12), 2.0) * 0.9 + worn
    bay = np.maximum(np.maximum(np.abs(x) - 13.6, y - 40.6), -2.4 - z)
    return np.maximum(d, -bay)


def sandstone():
    W, H = 1024, 1024
    rnd = np.random.default_rng(1812)
    u, y = np.meshgrid(-66 + (np.arange(W) + 0.5) / W * 132, 62 - (np.arange(H) + 0.5) / H * 64)
    warp = 3.4 * noise((H, W), 190, 230, rnd) + 1.1 * noise((H, W), 50, 80, rnd) + 0.22 * noise((H, W), 9, 16, rnd)
    t = (y + warp) * 0.55
    c = np.ones((H, W, 3)) * rgb(0xc27f5e)
    for colour, wave, where, much in ((0xdba679, 1.0, 0.2, 0.7), (0x9f5a47, 2.3, 0.35, 0.6), (0xdfb48c, 3.7, 0.72, 0.5), (0x8b4c44, 5.9, 0.75, 0.45), (0xcf8d63, 8.3, 0.3, 0.4)):
        m = np.clip((np.sin(t * wave + colour % 7) - where) / (1 - where), 0, 1) * np.clip(0.75 + 0.6 * noise((H, W), 60, 90, rnd), 0, 1)
        c += (rgb(colour) - c) * (m * much)[..., None]
    stain = np.clip(noise((H, W), 170, 9, rnd) * 1.5 + 0.5 * noise((H, W), 80, 60, rnd) - 0.5, 0, 1)
    c += (rgb(0x5d3a33) - c) * (0.5 * stain * np.clip((y - 8) / 20, 0, 1))[..., None]
    c *= (1 + 0.08 * noise((H, W), 1.5, 1.5, rnd) + 0.05 * noise((H, W), 5, 5, rnd))[..., None]
    return picture("petra_strata", c, 0.95)


def front(k):
    """The carved face, 25 m wide and 39 high."""
    from lib import mat
    from mason import TAU
    from sculpt import someone, steed
    pale, deep, dark, sand = mat("pt_face", 0xdc9f7c, 0.9), mat("pt_deep", 0xc6835f, 0.92), mat("pt_dark", 0x2e1a15, 0.95), mat("pt_sand", 0xd0a988, 0.98)

    def box(m, x, y, z, w, h, d):
        k.box(m, (w, h, d), (x, y, z))

    def column(x, y, z, tall, r, n=14):
        box(pale, x, y, z, r * 2.7, 0.35, r * 2.7)
        k.turned(pale, [(r * 1.28, y + 0.35), (r * 1.28, y + 0.55), (r * 1.02, y + 0.75), (r * 0.98, y + tall * 0.4), (r * 0.86, y + tall - r * 2.6)], n, at=(x, 0, z))
        for lo, hi, a, b in ((2.6, 1.75, 0.92, 1.30), (1.80, 0.95, 1.00, 1.45), (1.0, 0.35, 1.05, 1.62)):      # the leaves of its capital, three rows
            k.turned(pale, [(r * a, y + tall - r * lo), (r * b, y + tall - r * hi), (r * b * 0.90, y + tall - r * hi + 0.06)], 8, at=(x, 0, z), turn=lo)
        box(pale, x, y + tall - r * 0.36, z, r * 3.1, r * 0.36, r * 3.1)

    def cornice(x0, x1, y, z0, z1):
        """Architrave, frieze, teeth and the ledge over them."""
        w, x = x1 - x0, (x0 + x1) / 2
        d, z = z1 - z0, (z0 + z1) / 2
        box(pale, x, y, z, w, 0.55, d)
        box(deep, x, y + 0.55, z, w - 0.1, 0.62, d - 0.12)
        for i in range(int(w / 0.62)):
            box(pale, x0 + 0.31 + i * w / int(w / 0.62), y + 1.17, z1 - 0.02, 0.30, 0.22, 0.34)
        box(pale, x, y + 1.39, z + 0.18, w + 0.6, 0.30, d + 0.5)

    def gable(x, y, z0, z1, w, rise):
        k.poly(deep, (x - w / 2 + 0.6, y, z1 - 0.25), (x + w / 2 - 0.6, y, z1 - 0.25), (x, y + rise - 0.35, z1 - 0.25))
        for s in (-1, 1):
            k.pipe(pale, [(x + s * w / 2, y + 0.12, z1 - 0.1), (x, y + rise, z1 - 0.1)], 0.26, 4)
            k.poly(pale, (x + s * w / 2, y, z0), (x + s * w / 2, y, z1), (x, y + rise, z1), (x, y + rise, z0))

    box(deep, 0, -0.5, -3.02, 25.6, 40.0, 1.6)
    box(sand, 0, -0.55, 21.0, 40, 0.62, 48)                      # the sand before it
    for i in range(3):
        box(pale, 0, 0.05 + i * 0.22, 0.2 - i * 0.35, 13.4 - i * 0.8, 0.24, 5.2 - i * 0.7)
    # below: six columns, the middle four a porch
    for x in (-6.6, -2.6, 2.6, 6.6):
        column(x, 0.6, 0.9, 12.6, 0.70, 16)
        box(pale, x, 0.6, -2.35, 1.3, 12.6, 0.4)
    for x in (-11.4, 11.4):
        column(x, 0.6, -1.35, 12.6, 0.70, 16)
    for s in (-1, 1):
        steed(k, deep, (s * 9.0, 3.6, -2.05), 3.6, 0.0 if s < 0 else math.pi, "walk", 420, s > 0)            # rider and horse, worn away
        someone(k, deep, (s * 9.0 - s * 0.9, 3.6, -1.9), 4.4, math.pi / 2, None, 260)
        box(pale, s * 9.0, 3.1, -2.2, 3.7, 0.5, 0.9)
        box(dark, s * 4.6, 1.0, -2.38, 1.7, 5.2, 0.12)
        box(pale, s * 4.6, 6.2, -2.3, 2.5, 0.4, 0.5)
        for q in (-1.08, 1.08):
            box(pale, s * 4.6 + q, 1.0, -2.3, 0.4, 5.2, 0.4)
        k.turned(dark, [(0.02, 0), (0.62, 0), (0.62, 0.1)], 14, at=(s * 4.6, 7.6, -2.4), scale=(1, 1))
    box(dark, 0, 1.0, -2.36, 3.3, 8.6, 0.14)
    for q in (-2.0, 2.0):
        box(pale, q, 1.0, -2.25, 0.7, 8.8, 0.5)
    box(pale, 0, 9.7, -2.2, 5.0, 0.7, 0.7)
    cornice(-12.6, 12.6, 13.2, -2.4, -0.3)
    cornice(-7.7, 7.7, 13.2, -2.4, 1.9)
    gable(0, 14.9, -2.4, 1.9, 15.4, 3.5)
    someone(k, pale, (0, 18.1, 1.2), 1.6, math.pi / 2, None, 200)
    box(deep, 0, 14.9, -1.8, 25.0, 4.6, 1.5)                      # the attic between the floors
    box(pale, 0, 19.4, -1.6, 25.8, 0.45, 2.2)
    for s in (-1, 1):
        box(pale, s * 11.4, 14.9, -1.0, 1.7, 4.5, 0.5)
        k.pipe(deep, [(s * 9.8, 15.3, -0.9), (s * 9.3, 16.6, -0.75), (s * 9.9, 17.8, -0.85)], 0.35, 6, r1=0.2)
    # above: half a gable each side of the round pavilion
    for s in (-1, 1):
        for x in (6.1, 11.4):
            column(s * x, 19.85, -0.95, 8.9, 0.50)
        for x in (7.5, 10.0):
            box(pale, s * x, 19.85, -2.2, 0.6, 8.9, 0.4)
        box(pale, s * 8.75, 19.85, -1.6, 2.6, 1.5, 1.3)
        someone(k, deep, (s * 8.75, 21.35, -1.6), 4.6, math.pi / 2, None, 420)
        cornice(*sorted((s * 5.2, s * 12.4)), 28.75, -2.4, -0.1)
        lo, hi = 30.5, 34.1
        for z in (-0.35,):
            k.poly(deep, (s * 12.3, lo, z), (s * 5.2, lo, z), (s * 5.2, hi, z))
        k.pipe(pale, [(s * 12.6, lo + 0.1, -0.2), (s * 5.2, hi, -0.2)], 0.26, 4)
        k.poly(pale, (s * 12.6, lo, 0.0), (s * 5.2, hi, 0.0), (s * 5.2, hi, -2.4), (s * 12.6, lo, -2.4))
        k.poly(pale, (s * 5.2, lo, 0.0), (s * 5.2, hi, 0.0), (s * 5.2, hi, -2.4), (s * 5.2, lo, -2.4))
    k.turned(deep, [(2.35, 19.85), (2.35, 28.8)], 20, at=(0, 0, -1.4))
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        if math.sin(a) > -0.5:
            column(math.cos(a) * 3.05, 19.85, -1.4 + math.sin(a) * 3.05, 8.9, 0.42, 12)
    box(pale, 0, 19.85, 1.2, 1.7, 1.3, 1.0)
    someone(k, pale, (0, 21.15, 1.1), 4.9, math.pi / 2, None, 520)
    k.turned(pale, [(3.6, 28.75), (3.65, 29.3), (3.5, 29.35), (3.5, 29.95), (4.0, 30.1), (4.0, 30.4), (3.5, 30.55), (2.4, 32.3), (1.1, 34.0), (0.62, 34.5)], 24, at=(0, 0, -1.4))
    k.turned(pale, [(0.95, 34.5), (0.95, 35.0), (0.55, 35.25), (0.42, 35.7), (1.05, 36.5), (1.22, 37.2), (1.05, 37.7), (0.5, 38.0), (0.62, 38.2), (0.35, 38.6), (0.03, 38.9)], 18, at=(0, 0, -1.4))


def petra():
    from mason import Kit
    stone = sandstone()
    p, f = cutdown(*net(gorge, (-46, -3, -42), (46, 62, 42), 0.62), 17000)
    around = lambda q: np.stack([np.clip((q[:, 0] + q[:, 2] * 0.62 * np.tanh(q[:, 0] / 14) + 66) / 132, 0.003, 0.997), np.clip((q[:, 1] + 2) / 64, 0.003, 0.997)], -1)  # noqa: E731
    k = Kit()
    front(k)
    os.environ["AO"] = "0"
    return together("petra-treasury", [solid("gorge", p, f, stone, around, 60), k.node("front")], 5.0, 0.4)


BUILD = {"mount-rushmore": rushmore, "petra-treasury": petra}

if __name__ == "__main__":
    folder, which = sys.argv[1:3]
    os.makedirs(folder, exist_ok=True)
    reset()
    if len(sys.argv) > 3:
        BUILD[which]()
        if which == "mount-rushmore":
            look("/tmp/sf/prev/rush", (-1, 40, 0), 62, [(0, -8)], 1100)
        else:
            look("/tmp/sf/prev/petra", (0, 19, 0), 46, [(0, -4)], 1100)
            look("/tmp/sf/prev/petraall", (0, 25, 0), 105, [(20, 25), (200, 15)], 560)
    else:
        export(os.path.join(folder, which + ".glb"), [BUILD[which]()])
