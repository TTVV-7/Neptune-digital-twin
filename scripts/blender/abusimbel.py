"""Abu Simbel for City Drive: the Great Temple's four seated kings in their cliff, and Nefertari's temple beside it.
  python abusimbel.py OUT id [preview]    ( x east, z south, metres from 22.336891, 31.62545; heading 90 in icon-places.js )
Places from OpenStreetMap; photos looked at only. The rock and the statues are sculpted ( sculpt.py ), the sandstone painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mountains import cut  # noqa: E402
from painted import look, noise, picture, rgb, solid, together  # noqa: E402
from sculpt import cutdown, egg, limb, melt, net  # noqa: E402

V = np.array

# The cliff line both temples are cut into, south to north ( z, x ), and how tall the rock stands along it
# ( z, at the face, at the crest behind ). Behind is west: toward -x.
LINE = [(95, -30), (40, -12), (18.3, -5.5), (-18.3, 4.7), (-70, 22), (-120, 34), (-138, 44.5), (-162, 58.5), (-195, 70), (-235, 66)]
TALL = [(95, 0, 0), (60, 14, 22), (26, 31.5, 38), (-22, 31.5, 38), (-45, 19, 30), (-90, 14, 27), (-128, 14.6, 24), (-168, 14.6, 22), (-200, 10, 17), (-235, 0, 0)]


def along(rows, z, k):
    r = V(rows, float)[::-1]
    return np.interp(z, r[:, 0], r[:, k])


def lumps(a, b, c):
    """Worn sandstone, about -1 to 1."""
    return (0.5 * np.sin(a * 0.19 + 1.9 * np.sin(b * 0.13 + c * 0.05)) * np.cos(b * 0.17 + 0.8 * np.sin(a * 0.11))
            + 0.3 * np.sin(a * 0.47 + 2.2 * np.sin(b * 0.31) + c * 0.2) * np.sin(b * 0.41 + 1.3)
            + 0.2 * np.sin(a * 1.05 + b * 0.6 + 2 * np.sin(c * 0.7 + b * 0.9)))


def ridge(stone):
    """One closed mountain of rock: sheer at the temples' fronts, rounding away to the desert behind."""
    z = np.linspace(95, -235, 133)
    foot, tall, crest = along(LINE, z, 1), along(TALL, z, 1), along(TALL, z, 2)
    out = np.clip(np.minimum(np.abs(z) - 19.6, np.abs(z + 151) - 15) / 13, 0, 1)
    out = out * out * (3 - 2 * out)
    foot = foot - (1 - out) * np.where(np.abs(z) < 40, 4.6, 3.6)                                           # (behind the temples' own fronts)
    rows, high = [], []
    for t in (0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0):
        y = tall * t
        ledge = 0.45 * np.sign(np.sin(y * 0.9 + 0.5 * np.sin(z * 0.06))) * np.abs(np.sin(y * 0.9 + 0.5 * np.sin(z * 0.06))) ** 0.5
        gully = -2.6 * np.exp(-(np.sin(z * 0.16 + 1.2 * np.sin(z * 0.051)) / 0.22) ** 2) * (1 - 0.4 * t)
        x = foot + out * (0.6 + (1 - t) ** 2 * tall * 0.55 + 2.2 * lumps(z, y * 1.6, 3.0) + ledge * (t > 0) + gully)
        rows.append(np.stack([x, y - (1.5 if t == 0 else 0), z], -1))
        high.append(0.36 * t)
    for d in (1.5, 4, 8, 13, 19, 26, 35, 46, 59, 74, 90, 106, 122):
        rise = 1 - math.exp(-d / 7)
        left = 0.5 + 0.5 * math.cos(math.pi * min(1, max(0, d - 22) / 100))
        y = (tall + (crest - tall) * rise) * left + 1.5 * lumps(z, d * 1.3, 9.0) * np.minimum(1, crest / 12) * min(1, d / 6) * (left > 0.02)
        rows.append(np.stack([foot + out * (0.6 + 2.2 * lumps(z, tall * 1.6, 3.0)) * max(0, 1 - d / 20) - d, np.where(left > 0.001, np.maximum(y, -1.5), -1.5), z], -1))
        high.append(0.38 + 0.62 * d / 122)
    P = V(rows)
    n, m = P.shape[:2]
    u = np.tile((95 - z) / 330, (n, 1))
    at = np.stack([u, np.tile(V(high)[:, None], (1, m))], -1).reshape(-1, 2)
    faces = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)]
    return solid("ridge", P.reshape(-1, 3), faces, stone, lambda _: at, 75)


def forecourt(stone):
    """The swept sand before both fronts, its edge wandering."""
    z = np.linspace(62, -205, 60)
    foot = along(LINE, z, 1)
    rows = [np.stack([foot - 6 + (48 + 5 * np.sin(z * 0.09) + 3 * np.sin(z * 0.23 + 1)) * t, 0 * z + (0.14 if t < 1 else -0.2), z], -1) for t in (0, 0.33, 0.66, 0.95, 1)]
    n, m = len(rows), len(z)
    at = np.stack([np.tile((95 - z) / 330, (n, 1)), np.tile(V([0.62, 0.72, 0.82, 0.92, 0.95])[:, None], (1, m))], -1).reshape(-1, 2)
    return solid("sand", V(rows).reshape(-1, 3), [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j)[::-1] for i in range(n - 1) for j in range(m - 1)], stone, lambda _: at, 60)


def rock_picture():
    W, H = 1536, 768
    rnd = np.random.default_rng(1813)
    v = np.tile((1 - (np.arange(H) + 0.5) / H)[:, None], (1, W))
    c = np.ones((H, W, 3)) * rgb(0xb98a5a)
    layer = v * 210 + 2.2 * noise((H, W), 90, 320, rnd) + 0.7 * noise((H, W), 14, 60, rnd)
    sheer = np.clip((0.40 - v) / 0.05, 0, 1)
    for colour, wave, much in ((0xd3a874, 0.42, 0.5), (0xa0724b, 0.83, 0.42), (0xc99763, 1.55, 0.3), (0x8a6142, 2.7, 0.2)):
        c += (rgb(colour) - c) * (much * (0.25 + 0.75 * sheer) * np.clip(np.sin(layer * wave + colour % 5) * 1.3, 0, 1))[..., None]
    c += (rgb(0x5f402c) - c) * (0.6 * sheer * np.clip(noise((H, W), 120, 10, rnd) * 1.4 - 0.45, 0, 1))[..., None]      # upright cracks
    drift = np.clip(noise((H, W), 60, 110, rnd) + 0.4 * noise((H, W), 15, 30, rnd) + 0.25, 0, 1) * (1 - sheer)
    c += (rgb(0xdcb883) - c) * (0.75 * drift)[..., None]                                                               # sand blown over the top
    c *= (1 + 0.10 * noise((H, W), 1.4, 1.4, rnd) + 0.10 * noise((H, W), 5, 6, rnd) + 0.08 * noise((H, W), 24, 24, rnd))[..., None]
    return picture("abu_cliff", c, 0.97)


def carved_picture():
    """The dressed stone of the fronts and the kings: 44 m across and 36 up."""
    W, H = 1024, 1024
    rnd = np.random.default_rng(1264)
    x, y = np.meshgrid((np.arange(W) + 0.5) / W * 44 - 22, 36 - (np.arange(H) + 0.5) / H * 36)
    c = np.ones((H, W, 3)) * rgb(0xc99c69)
    layer = y * 1.15 + 1.5 * noise((H, W), 90, 300, rnd) + 0.35 * noise((H, W), 20, 60, rnd)
    for colour, wave, much in ((0xdcb685, 0.7, 0.45), (0xb18358, 1.31, 0.35), (0xd2a46f, 2.6, 0.25), (0x9c6e4a, 4.1, 0.13)):
        c += (rgb(colour) - c) * (much * np.clip(np.sin(layer * wave + colour % 5) * 1.3, 0, 1))[..., None]
    c += (rgb(0x6e4a31) - c) * (0.45 * np.clip(noise((H, W), 150, 16, rnd) * 1.3 - 0.4, 0, 1))[..., None]
    c *= (1 + 0.07 * noise((H, W), 1.4, 1.4, rnd) + 0.06 * noise((H, W), 6, 6, rnd))[..., None]
    signs = np.random.default_rng(3)
    for row, low, tall in ((0, 24.3, 1.5), (1, 22.2, 1.5)):                                                                  # two lines of signs, cut shallow, over the kings' heads
        at = -18.0
        while at < 17.4:
            w, kind = signs.uniform(0.5, 1.0), signs.integers(0, 5)
            a, b = (x - at - w / 2) / (w / 2), (y - low - tall / 2) / (tall / 2)
            m = [np.abs(np.hypot(a, b * 1.3) - 0.7) < 0.2, (np.abs(b - 0.5) < 0.16) & (np.abs(a) < 0.9) | (np.abs(a) < 0.2) & (np.abs(b) < 0.8), np.abs(b - 0.35 * np.sin(a * 7)) < 0.22,
                 (np.abs(a - 0.3 * b) < 0.35) & (np.abs(b) < 0.8), (np.abs(np.abs(b) - 0.45) < 0.2) & (np.abs(a) < 0.8)][kind] & (np.abs(a) < 1) & (np.abs(b) < 1)
            c[m] *= 0.70
            at += w + 0.28
    return picture("abu_carved", c, 0.95)


def slab(P, x, y, z, r=0.15):
    """A block between those bounds, its edges worn r round."""
    q = np.stack([np.abs(P[..., i] - (a + b) / 2) - (b - a) / 2 + r for i, (a, b) in enumerate((x, y, z))], -1)
    return np.linalg.norm(np.clip(q, 0, None), axis=-1) + np.minimum(q.max(-1), 0) - r


def folk(P, x, y, z, tall):
    """One of the family, small, standing at a king's legs, in a long wig."""
    q = (P - V((x, y, z))) / tall
    Q = np.stack([np.abs(q[..., 0]), q[..., 1], q[..., 2]], -1)
    d = melt(limb(Q, (0.03, 0, 0.02), (0.05, 0.46, 0), 0.075, 0.095), egg(Q, (0, 0.62, 0), (0.115, 0.20, 0.085)), 0.05)
    d = melt(d, limb(Q, (0.125, 0.74, 0), (0.135, 0.42, 0.02), 0.045, 0.034), 0.02)
    d = melt(d, egg(Q, (0, 0.905, 0.025), (0.062, 0.085, 0.072)), 0.01)
    wig = np.maximum(np.maximum(Q[..., 0] - 0.098, np.abs(q[..., 2] + 0.025) - 0.07), np.abs(q[..., 1] - 0.865) - 0.125)
    return (np.minimum(d, wig)) * tall


def pharaoh(P):
    """A king's head: the origin between his eyes' height and his nose, chin at -1, the brow band at 0.62; looks along +z."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    X = np.abs(x)
    S = np.stack([X, y, z], -1)
    d = melt(egg(S, (0, 0.12, -0.05), (0.74, 0.86, 0.74)), egg(S, (0, -0.36, 0.12), (0.56, 0.62, 0.55)), 0.18)
    d = melt(d, egg(S, (0.36, -0.12, 0.38), (0.24, 0.22, 0.24)), 0.14)                                    # full cheeks
    d = melt(d, limb(S, (0.10, 0.330, 0.655), (0.52, 0.300, 0.440), 0.055, 0.040), 0.05)                  # the brow, long and even
    d = cut(d, egg(S, (0.305, 0.165, 0.690), (0.215, 0.100, 0.170)), 0.05)
    d = melt(d, egg(S, (0.300, 0.150, 0.500), (0.190, 0.085, 0.105)), 0.02)                               # almond eyes
    ex = (X - 0.300) / 0.215
    for at, bow in ((0.150, 0.075), (0.150, -0.055)):
        line = np.hypot(y - at - bow * (1 - np.clip(ex, -1, 1) ** 2), z - 0.590 + 0.12 * ex * ex)
        d = melt(d, np.maximum(line - 0.022, (np.abs(ex) - 1) * 0.2), 0.012)
    d = melt(d, limb(S, (0.50, 0.150, 0.500), (0.66, 0.145, 0.330), 0.022, 0.018), 0.012)                 # the painted line drawn out from them
    d = melt(d, limb(S, (0, 0.26, 0.655), (0, -0.115, 0.800), 0.070, 0.090), 0.05)
    d = melt(d, egg(S, (0.095, -0.160, 0.735), (0.070, 0.058, 0.080)), 0.03)
    d = melt(d, egg(S, (0, -0.400, 0.600), (0.270, 0.150, 0.110)), 0.08)
    d = melt(d, egg(S, (0, -0.375, 0.685), (0.235, 0.050, 0.075)), 0.018)                                 # full lips, a little smile
    d = melt(d, egg(S, (0, -0.480, 0.670), (0.200, 0.055, 0.075)), 0.018)
    d = cut(d, np.maximum(np.hypot(y + 0.428 - 0.35 * X * X, z - 0.745 + 0.8 * X * X) - 0.024, X - 0.255), 0.012)
    d = melt(d, egg(S, (0, -0.780, 0.530), (0.190, 0.140, 0.140)), 0.08)
    ear = cut(egg(S, (0.800, 0.10, 0.02), (0.075, 0.260, 0.160)), egg(S, (0.875, 0.11, 0.05), (0.045, 0.170, 0.095)), 0.02)
    return melt(d, ear, 0.03)


def king(P, whole=True):
    """Seated, twenty metres to the top of his crown; the wall behind him at z 0."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    X = np.abs(x)
    S = np.stack([X, y, z], -1)
    d = slab(P, (-3.35, 3.35), (-1.5, 2.1), (-1, 9.4), 0.10)
    d = np.minimum(d, slab(P, (-3.0, 3.0), (1.8, 7.7), (-1, 4.7), 0.12))                                  # the throne and its low back
    d = cut(d, np.maximum(np.abs(np.maximum(np.abs(z - 2.4) - 1.7, np.abs(y - 4.6) - 2.2)) - 0.07, 2.88 - X), 0.03)
    d = np.minimum(d, slab(P, (-1.9, 1.9), (2, 17.5), (-1, 1.5), 0.12))
    d = np.minimum(d, slab(P, (-1.9, 1.9), (2, 7.0), (4, 5.5), 0.2))
    leg = limb(S, (1.32, 7.7, 6.3), (1.30, 3.2, 6.15), 1.02, 0.66)
    leg = melt(leg, egg(S, (1.32, 5.9, 5.85), (0.92, 1.7, 0.90)), 0.3)
    leg = melt(leg, egg(S, (1.32, 7.75, 6.75), (0.72, 0.75, 0.55)), 0.25)                                 # the knee
    leg = melt(leg, limb(S, (1.30, 2.75, 6.1), (1.34, 2.50, 8.2), 0.72, 0.52), 0.35)
    toes = limb(S, (1.34, 2.40, 8.1), (1.34, 2.32, 8.85), 0.58, 0.40) + 0.07 * np.exp(-(np.sin((X - 1.34) * 13.5) / 0.35) ** 2) * (z > 8.35)
    d = np.minimum(d, melt(leg, toes, 0.15))
    lap = slab(P, (-2.35, 2.35), (7.0, 8.9), (1.6, 6.3), 0.45) + 0.05 * np.sin(x * 9.5)                  # the pleated kilt over his thighs
    lap = melt(lap, limb(S, (1.35, 8.35, 2.5), (1.35, 8.05, 6.3), 1.16, 1.03), 0.12)
    d = melt(d, lap, 0.12)
    d = melt(d, slab(P, (-0.62, 0.62), (4.6, 9.0), (6.0, 6.95), 0.15) + 0.04 * np.sin(y * 8), 0.08)
    for fx, fz, tall in ((0.0, 7.4, 2.7), (2.80, 7.3, 4.2)):
        d = np.minimum(d, folk(S, fx, 2.1, fz, tall))
    body = melt(egg(S, (0, 10.4, 2.5), (1.80, 2.5, 1.30)), egg(S, (0, 13.1, 2.4), (2.55, 1.95, 1.40)), 0.7)
    body = melt(body, egg(S, (1.05, 13.1, 3.05), (1.25, 0.95, 0.80)), 0.4)
    body = melt(body, np.maximum(np.abs(egg(S, (0, 10.0, 2.5), (1.90, 2.5, 1.42))) - 0.10, np.abs(y - 9.5) - 0.26), 0.05)   # his belt
    if not whole:
        broken = y - 10.7 - 0.35 * np.sin(x * 2.3 + 0.6) - 0.3 * np.sin(z * 2.7 + x)
        d = melt(d, np.maximum(body, broken), 0.15)
        return np.maximum(d, y - 11.0 - 0.35 * np.sin(x * 2.3 + 0.6) - 0.3 * np.sin(z * 2.7 + x)) + 0.03 * lumps(x * 5, y * 4, z * 5)
    d = melt(d, body, 0.15)
    d = melt(d, egg(S, (2.55, 14.0, 2.35), (1.05, 0.95, 0.95)), 0.35)
    arm = limb(S, (2.90, 13.9, 2.35), (2.85, 10.5, 2.35), 0.86, 0.66)
    arm = melt(arm, limb(S, (2.85, 10.35, 2.45), (1.75, 9.45, 5.2), 0.70, 0.46), 0.25)
    arm = melt(arm, slab(P * V((0, 1, 1)) + np.stack([X, y * 0, z * 0], -1), (1.00, 2.05), (9.12, 9.55), (5.0, 6.75), 0.16) + 0.04 * np.exp(-(np.sin((X - 1.5) * 12) / 0.3) ** 2) * (z > 5.8), 0.2)
    d = melt(d, np.minimum(arm, melt(arm, np.maximum(np.abs(arm) - 0.07, np.abs(y - 12.0) - 0.30), 0.03)), 0.10)
    d = melt(d, limb(S, (0, 14.2, 2.4), (0, 16.0, 2.6), 0.95, 0.80), 0.3)
    head = 1.95
    # the striped headcloth: wide behind his ears, coming to the shoulders, a fold down each side of the chest
    t = np.clip((18.5 - y) / 4.0, 0, 1)
    wide = 1.55 + 1.25 * np.sin(np.clip(t * 1.3, 0, 1) * math.pi / 2)
    groove = 0.05 * np.sin(y * 11 + 1.2 * X)
    cloth = np.maximum(np.maximum(X - wide, np.abs(z - 1.95) - 0.85 - 0.25 * (1 - t)), np.maximum(y - 18.6, 14.2 - y)) * 0.85 + groove
    d = melt(d, cloth, 0.10)
    d = melt(d, slab(S, (1.25, 2.20), (12.9, 15.2), (2.6, 3.65), 0.3) + groove, 0.15)
    d = melt(d, pharaoh((P - V((0, 17.0, 2.75))) / head) * head, 0.04)
    d = np.minimum(d, np.maximum(np.maximum(np.hypot(x / 1.60, (z - 2.45) / 1.72) - 1, 18.05 - y), y - 18.75) * 1.5)      # the band over his brow
    d = melt(d, limb(S, (0, 18.1, 4.10), (0, 18.95, 4.22), 0.15, 0.20), 0.05)                             # and the cobra on it
    d = np.minimum(d, limb(S, (0, 15.02, 3.70), (0, 13.55, 3.70), 0.30, 0.42) + 0.03 * np.sin(y * 14))    # his false beard
    # the double crown: the red one flaring round the tall white one
    r = np.hypot(x, z - 2.2)
    red = np.maximum(r - 1.52 - 0.15 * np.clip(y - 18.6, 0, 3), np.maximum(18.5 - y, y - 20.2 - 0.35 * np.clip(2.2 - z, 0, 2)))
    d = melt(d, red, 0.04)
    d = melt(d, melt(egg(S, (0, 20.1, 2.2), (1.28, 1.75, 1.28)), egg(S, (0, 21.7, 2.2), (0.50, 0.55, 0.50)), 0.35), 0.06)
    d = np.minimum(d, slab(P, (-0.9, 0.9), (17, 20.0), (-1, 1.3), 0.1))
    return d + 0.035 * lumps(x * 5, y * 4, z * 5)


def fallen(P):
    """The second king's head and shoulders, lying where the earthquake left them."""
    d = slab(P @ V(((0.88, 0.2, 0.43), (-0.31, 0.93, 0.19), (-0.36, -0.30, 0.88))), (-1.9, 1.3), (-1.2, 1.5), (-1.3, 1.4), 0.5)
    d = np.minimum(d, slab(P @ V(((0.72, -0.1, -0.69), (0.05, 0.99, -0.09), (0.69, 0.03, 0.72))) - V((2.6, -0.1, 1.4)), (-1.3, 1.1), (-1.0, 0.9), (-0.9, 1.0), 0.4))
    d = np.minimum(d, egg(P, (-2.7, -0.4, 1.5), (0.9, 0.7, 0.8)))
    return d + 0.16 * lumps(P[..., 0] * 5, P[..., 1] * 6, P[..., 2] * 5)


def great_front(P):
    """The Great Temple's wall, 38 m by 33: leaning back, a round moulding about it, the row of baboons along its top."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    X = np.abs(x)
    lean = z + 0.055 * y
    side = 19.0 - 0.055 * y
    d = np.maximum(np.maximum(lean - 0.0, X - side), y - 30.0)
    d = melt(d, np.maximum(np.hypot(X - side + 0.4, lean - 0.10) - 0.42, y - 27.3), 0.05)
    d = np.minimum(d, np.maximum(np.hypot(y - 27.2, lean - 0.10) - 0.42, X - side))
    sweep = lean - 0.15 - 1.05 * np.clip((y - 27.7) / 2.1, 0, 1) ** 2 + 0.06 * (np.sin(x * 5.2) > 0)       # the cornice, sweeping out
    d = np.minimum(d, np.maximum(np.maximum(sweep, X - side - 0.7 * np.clip((y - 27.7) / 2.1, 0, 1)), np.abs(y - 28.75) - 1.15))
    n = 21
    step = 34.4 / n
    i = np.clip(np.round(x / step), -(n // 2), n // 2)
    q = np.stack([np.abs(x - i * step), y, lean], -1)                                                      # baboons, paws raised to the sunrise
    ape = melt(egg(q, (0, 30.75, 0.45), (0.52, 0.95, 0.50)), egg(q, (0, 31.85, 0.65), (0.38, 0.42, 0.48)), 0.12)
    ape = melt(ape, limb(q, (0.42, 30.9, 0.7), (0.46, 31.7, 1.05), 0.17, 0.13), 0.08)
    d = np.minimum(d, np.minimum(ape, slab(P + np.stack([x * 0, x * 0, 0.055 * y], -1), (-17.8, 17.8), (29.6, 32.2), (-1.6, 0.3), 0.1)))
    glyph = np.maximum(np.abs(np.sin(x * 2.7 + 1.4 * np.sin(np.floor(y * 0.9) * 2.1)) * np.sin(y * 2.9 + np.sin(np.floor(x) * 3.3))) - 0.35, 0)
    d = d + 0.11 * np.clip(glyph, 0, 0.4) * ((np.abs(y - 25.4) < 1.0) & (X < 17.2))                        # a line of signs under it
    d = np.maximum(d, -np.maximum(np.maximum(X - 1.75, y - 7.6), -3.2 - z))                                 # the door, and a frame round it
    d = np.minimum(d, np.maximum(np.maximum(lean - 0.35, np.maximum(X - 2.8, y - 9.2)), -np.maximum(X - 1.75, y - 7.6)))
    d = np.maximum(d, -np.maximum(np.maximum(X - 2.0, np.abs(y - 16.6) - 4.0), -2.4 - lean))                # the niche, the falcon-headed sun god in it
    god = np.stack([X, y, lean + 1.1], -1)
    g = melt(limb(god, (0.34, 12.7, 0.1), (0.36, 15.3, 0), 0.34, 0.45), egg(god, (0, 16.6, 0), (0.92, 1.25, 0.50)), 0.2)
    g = melt(g, limb(god, (0.98, 17.2, 0), (1.05, 14.9, 0.1), 0.26, 0.20), 0.1)
    g = melt(g, egg(god, (0, 18.35, 0.1), (0.46, 0.50, 0.50)), 0.12)
    g = melt(g, limb(god, (0, 18.35, 0.4), (0, 18.1, 0.95), 0.22, 0.06), 0.06)
    g = np.minimum(g, np.maximum(np.hypot(X, y - 19.45) - 0.80, np.abs(lean + 1.1) - 0.18))
    d = np.minimum(d, g)
    return np.maximum(d, -5 - z) + 0.05 * lumps(x * 3, y * 3, z)


def small_front(P):
    """Nefertari's temple, 28 m by 13: six figures striding out of the rock between leaning piers."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    X = np.abs(x)
    lean = z + 0.10 * y
    d = np.maximum(np.maximum(lean - 1.0, X - 14.2 + 0.05 * y), y - 13.4)
    for at in (3.35, 7.25, 11.15):                                                                          # the niches
        d = np.maximum(d, -np.maximum(np.maximum(np.abs(X - at) - 1.40, y - 11.3), -1.0 - lean))
    d = np.maximum(d, -np.maximum(np.maximum(X - 1.05, y - 5.2), -2.8 - z))
    d = np.minimum(d, slab(P, (-14.4, 14.4), (12.3, 13.6), (-3, 0.35), 0.15))
    rib = np.sin(y * 2.6 + np.floor(X * 1.3)) * np.sin(X * 6.5)
    d = d + 0.07 * (rib > 0.35) * (y < 12)
    d = np.minimum(d, slab(P, (-14.4, 14.4), (-1.5, 0.35), (-1, 1.9), 0.1))
    return np.maximum(d, -4 - z) + 0.03 * lumps(x * 5, y * 5, z * 3)


def strider(P, queen):
    """One of the six, ten metres to the top of the crown: a king with his left foot forward, or the queen as Hathor."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    Q = np.stack([np.abs(x), y, z], -1)
    if queen:
        b = melt(limb(Q, (0.18, 0.5, 0.55), (0.16, 4.6, 0.35), 0.46, 0.58), egg(Q, (0, 4.6, 0.35), (0.90, 1.2, 0.60)), 0.3)
    else:
        b = np.minimum(limb(P, (0.42, 0.4, 1.25), (0.40, 4.7, 0.30), 0.38, 0.54), limb(P, (-0.42, 0.4, 0.2), (-0.40, 4.7, 0.25), 0.38, 0.54))
        b = np.minimum(b, limb(P, (0.42, 0.45, 1.2), (0.44, 0.42, 1.75), 0.32, 0.24))
        b = melt(b, np.maximum(egg(Q, (0, 4.5, 0.35), (1.02, 1.5, 0.72)), 3.6 - y) + 0.02 * np.sin(x * 22), 0.05)
    b = melt(b, egg(Q, (0, 6.0, 0.2), (0.85 if queen else 1.02, 1.30, 0.52)), 0.3)
    b = melt(b, egg(Q, (1.02, 6.75, 0.15), (0.36, 0.36, 0.34)), 0.12)
    b = melt(b, limb(Q, (1.10, 6.6, 0.15), (1.06, 3.8, 0.38), 0.28, 0.21), 0.06)
    b = melt(b, limb(Q, (0, 6.9, 0.2), (0, 7.8, 0.25), 0.36, 0.32), 0.1)
    hair = np.maximum(np.maximum(Q[..., 0] - 0.98, np.abs(z + 0.12) - 0.40), np.abs(y - 8.0) - 1.05) + 0.025 * np.sin(y * 16)
    b = melt(b, hair, 0.05)
    b = np.minimum(b, slab(Q, (0.40, 0.85), (6.1, 7.6), (0.3, 0.80), 0.15) + 0.025 * np.sin(y * 16))
    b = melt(b, pharaoh((P - V((0, 8.25, 0.30))) / 0.86) * 0.86, 0.02)
    if queen:                                                                                               # Hathor's horns and sun
        b = np.minimum(b, np.maximum(np.hypot(x, y - 10.05) - 0.62, np.abs(z - 0.05) - 0.18))
        b = np.minimum(b, np.minimum(limb(Q, (0.30, 9.1, 0), (0.86, 9.8, 0), 0.17, 0.14), limb(Q, (0.86, 9.8, 0), (0.80, 10.7, 0), 0.14, 0.07)))
    else:
        b = np.minimum(b, melt(egg(Q, (0, 9.75, 0.1), (0.62, 1.0, 0.60)), egg(Q, (0, 10.7, 0.1), (0.24, 0.28, 0.24)), 0.2))
    b = np.minimum(b, np.minimum(folk(Q, 1.12, 0.2, 0.80, 2.3), slab(P, (-0.45, 0.45), (0, 10.4), (-1.6, -0.15), 0.1)))
    return np.maximum(b, -0.3 - y)


def stand(at, turn):
    """From a front's own frame ( x to the right as you face it, z out toward you ) to the model's."""
    a = math.radians(turn)
    right, out = V((-math.cos(a), 0, -math.sin(a))), V((math.sin(a), 0, -math.cos(a)))
    return lambda p: V((at[0], 0, at[1])) + p[:, :1] * right + p[:, 1:2] * V((0, 1, 0)) + p[:, 2:] * out


def build(name, fine=1.0):
    stone, dressed = rock_picture(), carved_picture()
    out = [ridge(stone), forecourt(stone)]

    def piece(field, low, high, cell, tris, places, frame, tag):
        pts, faces = cutdown(*net(field, low, high, cell * fine), tris)
        pts = V(pts)
        for i, (dx, dy, dz) in enumerate(places):
            p = pts + V((dx, dy, dz))
            uv = np.stack([(p[:, 0] + 0.55 * p[:, 2]) / 44 + 0.5, (p[:, 1] + 0.25 * p[:, 2]) / 36], -1).clip(0.004, 0.996)
            out.append(solid(tag, frame(p), faces, dressed, lambda _, uv=uv: uv, 48))
    great, small = stand((0, 0), 105.7), stand((52, -150), 120)
    piece(great_front, (-20.6, -1.5, -5.4), (20.6, 33, 3.0), 0.21, 6600, [(0, 0, 0)], great, "front")
    kings = [(-13.0, 0, -0.4), (6.0, 0, -0.4), (13.0, 0, -0.4)]
    piece(lambda P: np.maximum(king(P), P[..., 1] - 14.5), (-3.9, -1.7, -1.2), (3.9, 14.8, 9.8), 0.115, 2600, kings, great, "king")
    piece(lambda P: np.maximum(king(P), 14.35 - P[..., 1]), (-3.9, 14.2, -1.2), (3.9, 22.6, 5.4), 0.085, 4200, kings, great, "head")
    piece(lambda P: king(P, False), (-3.9, -1.7, -1.2), (3.9, 13, 9.8), 0.14, 3200, [(-6.0, 0, -0.4)], great, "broken")
    piece(fallen, (-5, -2.2, -4), (5, 2.6, 5), 0.2, 900, [(-5.6, 1.0, 11.6)], great, "fallen")
    piece(small_front, (-15, -1.7, -4.4), (15, 14.2, 3), 0.14, 3500, [(0, 0, 0)], small, "small")
    piece(lambda P: strider(P, False), (-1.8, -0.5, -1.8), (1.8, 11.3, 2.3), 0.06, 1750, [(s * at, 0.3, 0.0) for s in (-1, 1) for at in (3.35, 11.15)], small, "ramesses")
    piece(lambda P: strider(P, True), (-1.8, -0.5, -1.8), (1.8, 11.3, 2.3), 0.06, 1750, [(s * 7.25, 0.3, 0.0) for s in (-1, 1)], small, "nefertari")
    night = mat("ab_door", 0x21170f, 0.95)
    for frame, w, tall, z in ((great, 1.75, 7.6, -2.9), (small, 1.05, 5.2, -2.5)):
        out.append(solid("door", frame(V([(-w, -1, z), (w, -1, z), (w, tall, z), (-w, tall, z)], float)), [(0, 1, 2, 3)], night))
    return together(name, out, 5.0, 0.38)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/abu-great", (0, 15, 0), 32, [(74, 6), (40, 8)], 900)
        look("/tmp/sf/prev/abu-king", (6, 13, 10), 16, [(74, 6)], 900)
        look("/tmp/sf/prev/abu-small", (52, 6, -150), 20, [(60, 6)], 900)
        look("/tmp/sf/prev/abu-all", (20, 10, -60), 150, [(70, 14)], 900)
    export(os.path.join(out, name + ".glb"), [node])
