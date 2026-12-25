"""Vancouver's waterfront sculptures, sculpted: Digital Orca (Douglas Coupland) and A-maze-ing Laughter (Yue Minjun).
  python figures.py OUT digital-orca|laughing-men|girl-in-a-wetsuit|english-bay-inukshuk|olympic-cauldron|ogopogo [preview]
Metres, feet on the ground. Drawn from numbers; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from lib import export, reset  # noqa: E402
from mountains import cut  # noqa: E402
from painted import blur, look, noise, picture, rgb, solid, together  # noqa: E402
from sculpt import cutdown, egg, limb, melt, net  # noqa: E402

V = np.array


# ---- Digital Orca: cubes of 21 cm, the whale standing on its tail, belly toward -x.
CUBE = 0.21
SPINE = [(-7.5, 0.4, 0.5, 1.2), (-3.5, 2.8, 1.3, 1.5), (0.5, 5.8, 2.0, 1.9), (3.2, 10.0, 3.2, 2.8), (4.4, 15.0, 4.3, 3.9),
         (4.2, 20.5, 5.0, 4.7), (2.6, 25.5, 4.8, 4.7), (0.4, 29.4, 4.1, 4.2), (-1.8, 32.0, 3.0, 3.1), (-2.6, 32.8, 2.4, 2.6)]


def whale(P):
    """( inside, where along the spine, how far to the belly -1 to 1, out to the side 0 to 1 )"""
    S = V(SPINE)
    best, along, belly, side = (np.full(P.shape[:-1], 9.0), np.zeros(P.shape[:-1]), np.zeros(P.shape[:-1]), np.zeros(P.shape[:-1]))
    for i in range(len(S) - 1):
        a, b = S[i], S[i + 1]
        d = b[:2] - a[:2]
        L = np.hypot(*d)
        d = d / L
        r = P[..., [0, 1]] - a[:2]
        t = np.clip((r @ d) / L, 0, 1)
        rest = r - t[..., None] * L * d
        n = rest @ V((-d[1], d[0]))                              # toward its belly
        far = np.hypot(np.hypot(n / (a[2] + (b[2] - a[2]) * t), P[..., 2] / (a[3] + (b[3] - a[3]) * t)),
                       np.linalg.norm(rest - n[..., None] * V((-d[1], d[0])), axis=-1) / 2.0)
        m = far < best
        best = np.where(m, far, best)
        along = np.where(m, i + t, along)
        belly = np.where(m, n / (a[2] + (b[2] - a[2]) * t), belly)
        side = np.where(m, np.abs(P[..., 2]) / (a[3] + (b[3] - a[3]) * t), side)
    return best, along, belly, side


def digital_orca():
    nx, ny, nz = 30, 38, 26
    X, Y, Z = np.meshgrid(np.arange(nx) - 14 + 0.5, np.arange(ny) + 0.5, np.arange(nz) - 13 + 0.5, indexing="ij")
    P = np.stack([X, Y, Z], -1)
    far, along, belly, side = whale(P)
    on = far < 1.0
    # Its tail flukes lie on the ground, swept back to two points.
    a = np.abs(Z)
    fluke = (Y < 1 + (a < 2.5)) & (a < 8.5) & (X > -11.5 + 0.32 * np.abs(a - 5)) & (X < -4.2 - 0.36 * a + 1.0)
    fin = (np.abs(Z) < 1) & (Y > 19) & (Y < 26) & (X > 6) & (X < 9 + (26 - Y) * 0.75) & (Y > 18.4 + (X - 8) * 0.55)
    wings = np.zeros(on.shape, bool)
    for root, tip, r0, r1 in (((0.5, 27, 4), (-4.2, 21.2, 11), 1.9, 1.1), ((0.5, 27, -4), (0.6, 33.5, -11.5), 1.9, 1.1)):
        wings |= limb(P * V((1.0, 1.0, 1.0)), root, tip, r0, r1) < 0
    dark = fluke | fin | wings
    # How white: the chin and belly, the lobe swept back along each flank, the patch behind each eye.
    white = np.where(along > 5.4, belly - 0.10, np.where(along > 2.6, belly - 0.42, belly - 0.72))
    lobe = 0.40 - np.abs(belly - (0.42 - 0.30 * (4.7 - along))) - 0.55 * np.clip(np.abs(along - 3.7) - 0.75, 0, None)
    white = np.maximum(white, np.where((along > 2.5) & (along < 5.2) & (side > 0.45), lobe, -1))
    eye = 0.42 - np.hypot((along - 7.15) * 0.75, (belly + 0.22) * 1.1)
    white = np.maximum(white, np.where(side > 0.35, eye, -1))
    white = np.where(along < 2.2, np.where((belly > 0.55) & (along > 0.6), 0.2, -1), white)
    tone = np.where(white > 0.07, 0, np.where(white > -0.06, 1, 3))
    saddle = (along > 4.0) & (along < 4.5) & (belly < -0.55) & (tone == 3)
    tone = np.where(saddle, 2, tone)
    tone = np.where(dark & ~on, 3, tone)
    on = on | dark
    paint = np.zeros((64, 256, 3))
    u, v = np.meshgrid((np.arange(64) + 0.5) / 64, (np.arange(64) + 0.5) / 64)
    rim = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
    for i, c in enumerate((0xf1f2f2, 0xa9adb0, 0x5d6266, 0x1b1d20)):
        line = np.clip(1 - rim / 0.045, 0, 1)[..., None]
        paint[:, i * 64:i * 64 + 64] = rgb(c) * (1 - line * 0.55) + line * 0.55 * rgb(0x6c7072 if i == 3 else 0x3c4043)
    skin = picture("orca_cubes", paint, 0.35)
    pad = np.pad(on, 1)
    pts, faces, at = [], [], []
    for axis in range(3):
        for s in (-1, 1):
            open_ = on & ~np.roll(pad, -s, axis)[1:-1, 1:-1, 1:-1]
            e1, e2 = [np.eye(3)[(axis + n) % 3] for n in (1, 2)]
            for i, j, k in np.argwhere(open_):
                c = P[i, j, k] + np.eye(3)[axis] * s * 0.5
                ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)][::s]
                n = len(pts)
                for p, q in ring:
                    pts.append((c + e1 * p * 0.5 + e2 * q * 0.5) * CUBE)
                    at.append(((tone[i, j, k] + 0.5 + p * 0.485) / 4, 0.5 + q * 0.485))
                faces.append((n, n + 1, n + 2, n + 3))
    pts = V(pts)
    pts[:, 1] -= pts[:, 1].min()
    o = solid("orca", pts, faces, skin, lambda _: V(at), 20)
    return together("digital-orca", [o], 2.0, 0.6)


# ---- A-maze-ing Laughter: fourteen of the same man, 2.6 m of bronze, helpless with laughter.
def rows(P, c, w, h, n):
    """A row of teeth: rounded blocks side by side on the curve of a jaw."""
    q = P - V(c)
    bow = q[..., 2] + 0.9 * q[..., 0] ** 2
    pitch = 2 * w / n
    x = (q[..., 0] + w) % pitch - pitch / 2
    x = np.where(np.abs(q[..., 0]) < w, x, np.abs(q[..., 0]) - w + pitch / 2)
    d = np.stack([np.abs(x) - pitch * 0.40, np.abs(q[..., 1]) - h, np.abs(bow) - 0.03], -1)
    return np.linalg.norm(np.clip(d, 0, None), axis=-1) + np.minimum(d.max(-1), 0) - 0.007


def head(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    S = np.stack([np.abs(x), y, z], -1)
    d = melt(egg(S, (0, 0.10, -0.05), (0.27, 0.27, 0.31)), egg(S, (0, -0.10, 0.05), (0.235, 0.27, 0.22)), 0.10)
    d = melt(d, egg(S, (0.165, -0.005, 0.150), (0.10, 0.085, 0.095)), 0.05)      # cheeks pushed up by the grin
    d = melt(d, egg(S, (0, -0.315, 0.13), (0.11, 0.07, 0.09)), 0.05)              # chin
    d = melt(d, egg(S, (0.10, 0.135, 0.205), (0.11, 0.035, 0.05)), 0.03)          # brows
    d = melt(d, egg(S, (0.105, 0.075, 0.205), (0.075, 0.035, 0.045)), 0.02)       # shut lids
    d = melt(d, limb(S, (0, 0.10, 0.24), (0, 0.0, 0.305), 0.032, 0.05), 0.03)     # nose
    d = melt(d, egg(S, (0.045, -0.012, 0.275), (0.036, 0.03, 0.036)), 0.015)
    ear = np.maximum(egg(S, (0.29, 0.0, -0.03), (0.045, 0.10, 0.065)), -egg(S, (0.325, 0.005, -0.012), (0.03, 0.062, 0.036)))
    d = melt(d, ear, 0.015)
    # The mouth, from cheek to cheek, wide open: a half moon.
    bow = y + 0.145 - 1.5 * x * x
    gape = np.maximum(np.hypot(x / 0.205, bow / 0.105) - 1, 0) * 0.1 + (np.hypot(x / 0.205, bow / 0.105) - 1).clip(None, 0) * 0.1
    lips = np.maximum(np.abs(gape) - 0.013, np.abs(d) - 0.010)
    d = melt(d, lips, 0.015)
    d = np.maximum(d, -np.maximum(gape, 0.12 - z))
    up, down = P.copy(), P.copy()
    up[..., 1] = y - 1.5 * x * x
    d = np.minimum(d, np.maximum(rows(up, (0, -0.086, 0.222), 0.165, 0.036, 8), gape - 0.02))
    d = np.minimum(d, np.maximum(rows(up, (0, -0.212, 0.205), 0.14, 0.026, 8), gape - 0.02))
    # The eyes, squeezed to two curved lines, and the folds round them.
    ex, ey = np.abs(x) - 0.108, y - 0.062
    slit = np.hypot(ey + 4.5 * ex * ex - 0.018, np.clip(np.abs(ex) - 0.07, 0, None))
    d = np.maximum(d, -(np.maximum(slit - 0.009, 0.05 - z) + np.clip(-d - 0.022, 0, None)))
    return d


def hand(P, wrist, tip, spread):
    """A palm and its fingers from the wrist toward the tip, opened the way of spread."""
    w, t = V(wrist, float), V(tip, float)
    d = (t - w) / max(1e-6, np.linalg.norm(t - w))
    s = V(spread, float)
    s = s - d * (s @ d)
    s /= max(1e-6, np.linalg.norm(s))
    palm = w + d * 0.09
    out = limb(P, w, palm, 0.06, 0.08)
    for i, f in enumerate((-1.5, -0.5, 0.5, 1.5)):
        root = palm + s * f * 0.043 + d * 0.03
        out = melt(out, limb(P, root, root + d * (0.145 - 0.012 * f * f) + s * f * 0.013, 0.029, 0.024), 0.008)
    out = melt(out, limb(P, w + d * 0.04 - s * 0.04, w + d * 0.13 - s * 0.115, 0.027, 0.02), 0.02)
    return out


def man(pose):
    """The field of a body, neck down; pose gives his joints. x his left, z ahead."""
    J = {k: V(v, float) for k, v in pose.items() if k != "face"}

    def field(P):
        d = melt(egg(P, J["hip"], (0.25, 0.20, 0.20)), limb(P, J["hip"], J["belly"], 0.20, 0.215), 0.08)
        up = J["neck"] - J["belly"]
        chest = J["belly"] + up * 0.55
        d = melt(d, limb(P, J["belly"], chest, 0.215, 0.225), 0.10)
        d = melt(d, limb(P, J["sl"] * 0.8 + chest * 0.2, J["sr"] * 0.8 + chest * 0.2, 0.15, 0.15), 0.12)
        d = melt(d, limb(P, chest, J["neck"], 0.17, 0.115), 0.08)
        belt = np.abs((P - J["hip"]) @ (J["belly"] - J["hip"]) / np.linalg.norm(J["belly"] - J["hip"]) - 0.10) - 0.022
        d = np.where(belt < 0, d - 0.014, d)
        for s in "lr":
            hip = J["hip"] + V((0.13 if s == "l" else -0.13, -0.06, 0))
            knee, foot = J["k" + s], J["f" + s]
            leg = melt(limb(P, hip, knee, 0.165, 0.125), limb(P, knee, foot + V((0, 0.12, 0)), 0.125, 0.115), 0.05)
            fold = 0.007 * np.sin((P[..., 1] * 34 + P[..., 0] * 11 + np.sin(P[..., 2] * 13) * 1.4))
            d = melt(d, leg + fold, 0.06)
            toe = foot + J.get("t" + s, V((0.05 if s == "l" else -0.05, 0, 0.27)))
            d = melt(d, limb(P, foot + V((0, 0.065, -0.05)), toe * 0.75 + foot * 0.25 + V((0, 0.05, 0)), 0.068, 0.062), 0.02)
            side = V(((toe - foot)[2], 0, -(toe - foot)[0])) / 0.28
            for i in range(5):
                f = (i - 2) * 0.034
                d = melt(d, egg(P, toe + side * f + V((0, 0.033, -0.02 * abs(i - 1.4)))
                                , (0.021, 0.027, 0.036)), 0.010)
            a, e, w = J["s" + s], J["e" + s], J["w" + s]
            d = melt(d, limb(P, a, e, 0.098, 0.075), 0.05)
            d = melt(d, limb(P, e, w, 0.078, 0.052), 0.03)
            d = melt(d, hand(P, w, J["h" + s], J.get("o" + s, V((0, 0, 1)))), 0.02)
        return np.maximum(d, -P[..., 1])
    return field


def mirror(p):
    out = {}
    for k, v in p.items():
        n = k[0] + {"l": "r", "r": "l"}.get(k[1], k[1]) if len(k) == 2 else k
        out[n] = (v[0], -v[1], -v[2]) if k == "face" else (-v[0], v[1], v[2])
    return out


LEGS = {"hip": (0, 1.12, 0), "kl": (0.18, 0.62, 0.05), "kr": (-0.18, 0.62, 0.05), "fl": (0.20, 0, 0), "fr": (-0.20, 0, 0)}
UP = {**LEGS, "belly": (0, 1.38, 0.02), "neck": (0, 1.88, 0), "sl": (0.31, 1.77, 0), "sr": (-0.31, 1.77, 0)}
# face = ( nod, turn, tilt ): nod below 0 throws the head back.
POSES = [
    # hands clapped over his ears, bent back
    {**UP, "belly": (0, 1.38, 0.09), "neck": (0, 1.86, -0.10), "sl": (0.31, 1.76, -0.08), "sr": (-0.31, 1.76, -0.08), "face": (-0.45, 0, 0.05),
     "el": (0.68, 2.02, 0.02), "wl": (0.50, 2.34, -0.05), "hl": (0.30, 2.50, -0.10), "ol": (0, 0, 1),
     "er": (-0.68, 2.02, 0.02), "wr": (-0.50, 2.34, -0.05), "hr": (-0.30, 2.50, -0.10), "or": (0, 0, 1)},
    # doubled over, hands on his knees
    {**UP, "hip": (0, 1.08, -0.22), "belly": (0, 1.28, -0.02), "neck": (0, 1.58, 0.36), "sl": (0.31, 1.52, 0.26), "sr": (-0.31, 1.52, 0.26), "face": (0.10, 0.12, 0.1),
     "kl": (0.24, 0.60, 0.14), "kr": (-0.24, 0.60, 0.14), "fl": (0.26, 0, -0.05), "fr": (-0.26, 0, -0.05),
     "el": (0.50, 1.10, 0.24), "wl": (0.34, 0.84, 0.30), "hl": (0.22, 0.66, 0.31), "ol": (1, 0, 0.2),
     "er": (-0.50, 1.10, 0.24), "wr": (-0.34, 0.84, 0.30), "hr": (-0.22, 0.66, 0.31), "or": (-1, 0, 0.2)},
    # squatting, his arms round his knees
    {"hip": (0, 0.48, -0.22), "belly": (0, 0.72, -0.12), "neck": (0, 1.18, 0.06), "sl": (0.31, 1.08, 0.02), "sr": (-0.31, 1.08, 0.02), "face": (-0.18, 0, 0),
     "kl": (0.28, 0.72, 0.32), "kr": (-0.28, 0.72, 0.32), "fl": (0.24, 0, 0.02), "fr": (-0.24, 0, 0.02),
     "el": (0.50, 0.78, 0.26), "wl": (0.26, 0.60, 0.50), "hl": (0.04, 0.58, 0.56), "ol": (0, 1, 0),
     "er": (-0.50, 0.78, 0.26), "wr": (-0.26, 0.52, 0.50), "hr": (-0.04, 0.50, 0.58), "or": (0, 1, 0)},
    # arms folded behind him, pitched forward
    {**UP, "hip": (0, 1.12, -0.10), "belly": (0, 1.36, 0.0), "neck": (0, 1.80, 0.20), "sl": (0.31, 1.71, 0.12), "sr": (-0.31, 1.71, 0.12), "face": (-0.05, -0.15, -0.1),
     "el": (0.50, 1.38, -0.16), "wl": (0.26, 1.20, -0.36), "hl": (0.04, 1.16, -0.42), "ol": (0, 1, 0),
     "er": (-0.50, 1.38, -0.16), "wr": (-0.24, 1.26, -0.38), "hr": (-0.02, 1.27, -0.44), "or": (0, 1, 0)},
    # one arm flung out pointing, the other on his belly
    {**UP, "belly": (0.03, 1.38, 0.05), "neck": (-0.08, 1.87, -0.02), "sl": (0.23, 1.79, 0.0), "sr": (-0.38, 1.73, 0.0), "face": (-0.15, 0.35, -0.15),
     "el": (0.62, 1.82, 0.14), "wl": (0.94, 1.94, 0.28), "hl": (1.16, 1.98, 0.36), "ol": (0, 1, 0),
     "er": (-0.60, 1.42, 0.10), "wr": (-0.32, 1.32, 0.28), "hr": (-0.08, 1.34, 0.33), "or": (0, -1, 0)},
    # both hands locked on top of his head
    {**UP, "face": (0.05, 0, 0.12), "neck": (0.02, 1.88, 0.02),
     "el": (0.66, 2.22, 0.05), "wl": (0.34, 2.60, 0.02), "hl": (0.10, 2.66, 0.02), "ol": (0, 0, 1),
     "er": (-0.64, 2.22, 0.05), "wr": (-0.32, 2.62, 0.02), "hr": (-0.08, 2.69, 0.04), "or": (0, 0, 1)},
    # bent sideways, holding his ribs
    {**UP, "hip": (-0.06, 1.10, 0), "belly": (0.03, 1.34, 0.03), "neck": (0.24, 1.76, 0.08), "sl": (0.49, 1.58, 0.06), "sr": (-0.08, 1.80, 0.06), "face": (0.0, 0.1, -0.35),
     "kl": (0.22, 0.60, 0.12), "fl": (0.30, 0, 0.02), "fr": (-0.24, 0, -0.04),
     "el": (0.60, 1.24, 0.16), "wl": (0.34, 1.18, 0.32), "hl": (0.10, 1.22, 0.33), "ol": (0, 1, 0),
     "er": (-0.44, 1.54, 0.16), "wr": (-0.24, 1.36, 0.32), "hr": (0.0, 1.38, 0.35), "or": (0, 1, 0)},
]
SKULL = 0.98


def dressed(P, p):
    """Which points are his trousers: under his belt, above his ankles, and not a hand."""
    J = {k: V(v, float) for k, v in p.items()}
    ax = J["belly"] - J["hip"]
    under = (P - J["hip"]) @ ax / np.linalg.norm(ax) < 0.115
    if J["hip"][1] < 0.8:
        under |= np.minimum(*[np.minimum(limb(P, J["hip"], J["k" + s], 0.19, 0.14), limb(P, J["k" + s], J["f" + s], 0.14, 0.14)) for s in "lr"]) < 0.01
    for s in "lr":
        arm = np.minimum(limb(P, J["e" + s], J["w" + s], 0.09, 0.075), limb(P, J["w" + s], J["h" + s], 0.09, 0.10))
        under &= (arm > 0) & ~((P[:, 1] < 0.12) & (np.linalg.norm(P - J["f" + s], axis=-1) < 0.45))
    return under.astype(float)


def turned(face):
    nod, yaw, tilt = face
    c, s = math.cos(nod), math.sin(nod)
    A = V(((1, 0, 0), (0, c, -s), (0, s, c)))
    c, s = math.cos(yaw), math.sin(yaw)
    B = V(((c, 0, s), (0, 1, 0), (-s, 0, c)))
    c, s = math.cos(tilt), math.sin(tilt)
    return B @ V(((c, -s, 0), (s, c, 0), (0, 0, 1))) @ A


def bronze():
    """Left half: his head unrolled from the middle of the face to the back; right half: the rest of him."""
    N = 512
    rnd = np.random.default_rng(14)
    c = np.ones((N, N, 3)) * rgb(0xa37c5c)
    c *= (1 + 0.07 * noise((N, N), 40, 40, rnd) + 0.05 * noise((N, N), 9, 9, rnd) + 0.03 * noise((N, N), 2, 2, rnd))[..., None]
    c += (rgb(0x5f7a68) - c) * (0.16 * np.clip(noise((N, N), 30, 8, rnd) - 0.35, 0, 1))[..., None]
    H = N // 2
    a, y = np.meshgrid((np.arange(H) + 0.5) / H * math.pi, 0.45 - (np.arange(N) + 0.5) / N * 0.9)
    part = c[:, :H]

    def lay(col, m):
        part[...] += (rgb(col) - part) * np.clip(m, 0, 1)[..., None]
    x = np.sin(a) * 0.25
    line = 0.21 + 0.03 * np.cos(a * 7) - 0.34 * np.clip((a - 0.9) / 1.1, 0, 1)
    hair = blur((y > line).astype(float), 3)
    lay(0x4a3026, hair * (0.75 + 0.25 * noise(a.shape, 6, 2, rnd)))
    bow = y + 0.145 - 1.5 * x * x
    mouth = blur(((np.hypot(x / 0.205, bow / 0.105) < 1) & (a < 1.4)).astype(float), 1)
    lay(0x3a2119, mouth * 0.9)
    up = y - 1.5 * x * x
    for mid, h, w in ((-0.086, 0.040, 0.18), (-0.212, 0.030, 0.155)):
        lay(0xd0b08c, (0.55 + 0.45 * (np.abs((x / w * 4) % 1 - 0.5) < 0.40)) * blur(((np.abs(up - mid) < h) & (x < w) & (a < 1.4)).astype(float), 1))
    ex, ey = x - 0.108, y - 0.062
    lay(0x2d1a14, 0.9 * np.exp(-((ey + 4.5 * ex * ex - 0.018) / 0.010) ** 2) * (np.abs(ex) < 0.075) * (a < 1.2))
    seam = np.abs(((np.arange(N) / N) * 9 + 0.15 * noise((N, N), 30, 30, rnd)) % 1 - 0.5)[:, 384:]
    c[:, 384:] *= (0.62 + 0.10 * np.clip(seam * 4, 0, 1))[..., None]          # his trousers, darker
    return picture("laugh_bronze", c, 0.48, 0.0)


def laughing_men(only=None):
    skin = bronze()
    hp, hf = net(head, (-0.42, -0.45, -0.42), (0.42, 0.42, 0.42), 0.0135)
    hp, hf = cutdown(hp, hf, 1250)
    hp = V(hp)
    turn = np.abs(np.arctan2(hp[:, 0], hp[:, 2]))
    ha = np.stack([np.clip(turn / math.pi, 0.004, 0.99) * 0.5, (hp[:, 1] + 0.45) / 0.9], -1)
    bodies = []
    for p in POSES:
        b = net(man(p), (-1.25, -0.05, -0.75), (1.35, 2.95, 0.85), 0.021)
        bodies.append(cutdown(*b, 1700))
    rnd = np.random.default_rng(3)
    out = []
    spots = [(0, 0)] if only is not None else [(-6.6, -2.4), (-3.7, -3.1), (-0.8, -2.5), (2.2, -3.2), (5.0, -2.2), (7.0, 0.4), (-7.0, 0.9), (-4.2, 0.2),
                                               (-1.3, 0.6), (1.6, 0.1), (4.3, 1.2), (-2.8, 3.2), (0.3, 3.5), (3.0, 3.6)]
    for i, (x, z) in enumerate(spots):
        n = only if only is not None else (i * 3) % 7
        flip = i >= 7
        p = POSES[n]
        R = turned(p["face"])
        neck = V(p["neck"])
        q = (hp * SKULL + V((0, 0.36, 0.05))) @ R.T + neck
        bp, bf = V(bodies[n][0]), bodies[n][1]
        th = 0 if only is not None else rnd.uniform(-0.7, 0.7)
        for pts, faces, at in ((q, hf, ha), (bp, bf, np.stack([0.53 + ((bp[:, 0] + 1.3) / 2.7) * 0.20 + 0.24 * dressed(bp, p), (bp[:, 1] + 0.1) / 3.1], -1))):
            pts = pts * V((-1 if flip else 1, 1, 1))
            c, s = math.cos(th), math.sin(th)
            pts = np.stack([pts[:, 0] * c + pts[:, 2] * s + x, pts[:, 1], pts[:, 2] * c - pts[:, 0] * s + z], -1)
            out.append(solid("man", pts, [tuple(f[::-1]) if flip else tuple(f) for f in faces], skin, lambda _, at=at: at, 50))
    return together("laughing-men", out, 0.7, 0.35)


# ---- Girl in a Wetsuit (Elek Imredy): life size on her boulder, mask pushed up, flippers on, legs folded to one side.
def girl_field(P):
    d = melt(egg(P, (0, 0.13, 0), (0.185, 0.14, 0.15)), limb(P, (0, 0.18, 0.0), (-0.02, 0.36, 0.02), 0.135, 0.105), 0.07)
    d = melt(d, limb(P, (-0.02, 0.36, 0.02), (-0.02, 0.56, 0.0), 0.105, 0.125), 0.07)
    for s in (-1, 1):
        d = melt(d, egg(P, (-0.02 + s * 0.068, 0.530, 0.075), (0.062, 0.062, 0.055)), 0.07)
    left, right = (0.155, 0.655, -0.01), (-0.195, 0.67, -0.02)
    d = melt(d, limb(P, left, right, 0.056, 0.056), 0.07)
    d = melt(d, limb(P, (-0.02, 0.66, -0.01), (0.0, 0.79, 0.01), 0.058, 0.046), 0.04)
    # thighs out ahead, shins folded back beside her, the upper leg over the lower
    for hip, knee, foot, toe in (((-0.08, 0.12, 0.05), (-0.02, 0.12, 0.47), (0.36, 0.06, 0.33), (0.62, 0.02, 0.26)),
                                 ((0.09, 0.14, 0.04), (0.20, 0.20, 0.44), (0.47, 0.10, 0.16), (0.72, 0.03, 0.02))):
        d = melt(d, limb(P, hip, knee, 0.100, 0.066), 0.05)
        shin = melt(limb(P, knee, V(knee) * 0.55 + V(foot) * 0.45, 0.066, 0.060), limb(P, V(knee) * 0.55 + V(foot) * 0.45, foot, 0.060, 0.042), 0.02)
        d = melt(d, shin, 0.03)
        # a flipper: its foot pocket, then a blade that widens, two ribs along its edges
        f, t = V(foot, float), V(toe, float)
        u = (t - f) / np.linalg.norm(t - f)
        side = np.cross(u, (0, 1, 0))
        side /= np.linalg.norm(side)
        up = np.cross(side, u)
        q = P - f
        a, b, h = q @ u, q @ side, q @ up
        d = melt(d, limb(P, f - u * 0.03, f + u * 0.13, 0.050, 0.046), 0.02)
        wide = 0.050 + 0.17 * np.clip(a, 0, 0.42)
        blade = np.maximum(np.maximum(np.abs(b) - wide, np.abs(h + 0.25 * np.clip(a - 0.1, 0, 1) ** 2) - 0.012), np.maximum(0.06 - a, a - 0.42 + 1.5 * b * b))
        rib = np.maximum(np.hypot(np.abs(b) - wide + 0.012, h + 0.25 * np.clip(a - 0.1, 0, 1) ** 2) - 0.018, np.maximum(0.05 - a, a - 0.41))
        d = melt(d, np.minimum(blade, rib), 0.012)
    for a, e, w, h, o in ((right, (-0.31, 0.42, -0.10), (-0.33, 0.16, -0.10), (-0.38, 0.03, -0.05), (0, 0, 1)),
                          (left, (0.27, 0.42, 0.10), (0.18, 0.27, 0.30), (0.17, 0.25, 0.42), (1, 0.2, 0))):
        d = melt(d, limb(P, a, e, 0.054, 0.042), 0.035)
        d = melt(d, limb(P, e, w, 0.043, 0.030), 0.02)
        w, h = V(w, float), V(h, float)
        d = melt(d, limb(P, w, w + (h - w) * 0.6, 0.030, 0.036), 0.012)
        n = V(o, float)
        for i in range(4):
            d = melt(d, limb(P, w + (h - w) * 0.6 + n * (i - 1.5) * 0.019, h + (h - w) / np.linalg.norm(h - w) * 0.045 + n * (i - 1.5) * 0.024, 0.013, 0.010), 0.008)
    # the suit's seams: collar, zip, cuffs
    d = d - 0.011 * np.exp(-((P[..., 1] - 0.725) / 0.016) ** 4) * (np.hypot(P[..., 0], P[..., 2]) < 0.1)
    trunk = np.hypot(P[..., 0] + 0.02, P[..., 2]) < 0.19
    d = d - 0.013 * np.exp(-((P[..., 1] - 0.300) / 0.024) ** 6) * trunk                     # her weight belt
    d = d - 0.012 * trunk * (np.abs(P[..., 0] + 0.02) < 0.035) * (np.abs(P[..., 1] - 0.300) < 0.030) * (P[..., 2] > 0)
    for c in ((-0.33, 0.16, -0.10), (0.18, 0.27, 0.30), (0.36, 0.06, 0.33), (0.47, 0.10, 0.16)):
        d = d - 0.006 * np.exp(-((np.linalg.norm(P - V(c), axis=-1) - 0.055) / 0.010) ** 4)       # cuffs
    d = d + 0.007 * np.exp(-((P[..., 0] + 0.02) / 0.007) ** 2) * (P[..., 2] > 0) * (P[..., 1] > 0.3) * (P[..., 1] < 0.7)
    return d


def girl_head(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    S = np.stack([np.abs(x), y, z], -1)
    d = melt(egg(S, (0, 0.03, -0.012), (0.076, 0.085, 0.095)), egg(S, (0, -0.035, 0.028), (0.056, 0.078, 0.062)), 0.035)
    d = melt(d, egg(S, (0.034, -0.018, 0.058), (0.024, 0.022, 0.022)), 0.02)
    d = melt(d, limb(S, (0, 0.012, 0.080), (0, -0.024, 0.099), 0.009, 0.012), 0.012)
    d = melt(d, egg(S, (0, -0.092, 0.058), (0.022, 0.018, 0.020)), 0.018)
    d = melt(d, egg(S, (0, -0.052, 0.086), (0.022, 0.006, 0.009)), 0.006)
    d = melt(d, egg(S, (0, -0.063, 0.083), (0.018, 0.006, 0.009)), 0.005)
    d = melt(d, -(-egg(S, (0.032, 0.010, 0.068), (0.016, 0.008, 0.012))), 0.006)
    d = np.maximum(d, -(np.hypot((np.abs(x) - 0.032) / 1.9, y - 0.019) - 0.005 + np.clip(0.071 - z, 0, None)))
    # hair, wet and combed back to her neck
    comb = 0.0025 * np.sin(np.arctan2(x, y + 0.02) * 26)
    hair = np.maximum(melt(egg(S, (0, 0.035, -0.022), (0.086, 0.092, 0.098)), limb(S, (0, 0.0, -0.075), (0, -0.16, -0.075), 0.062, 0.030), 0.04) + comb, z - 0.040 - 0.35 * (y - 0.03).clip(0, None) + 0.5 * np.clip(-0.01 - y, 0, None))
    d = np.minimum(d, hair)
    # the mask up on her forehead: a frame round its glass, a strap round her head
    c, s = math.cos(0.75), math.sin(0.75)
    w, t = (y - 0.088) * c - (z - 0.062) * s, (y - 0.088) * s + (z - 0.062) * c
    oval = (np.abs(x / 0.074) ** 3 + np.abs(w / 0.040) ** 3) ** (1 / 3)
    d = np.minimum(d, np.maximum((oval - 1) * 0.045, np.maximum(np.abs(t) - 0.030, 0.006 - (0.030 - t) * (oval < 0.80))))
    strap = np.maximum(np.abs(y - 0.055 - 0.35 * z) - 0.011, egg(S, (0, 0.035, -0.022), (0.094, 0.100, 0.106)))
    return np.minimum(d, np.maximum(strap, z - 0.05))


def boulder(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    d = melt(egg(P, (0.1, -0.35, 0.05), (2.1, 1.25, 1.5)), egg(P, (0.10, 0.85, 0.12), (1.12, 0.98, 0.82)), 0.5)
    d = melt(d, egg(P, (-1.0, 0.1, 0.5), (0.85, 0.7, 0.75)), 0.25)
    for n, c in (((0.2, 1, 0.05), 1.80), ((1, 0.35, 0.3), 1.42), ((-0.9, 0.5, 0.35), 1.38), ((0.2, 0.45, 1), 1.30), ((-0.3, 0.5, -1), 1.02)):
        n = V(n, float) / np.linalg.norm(n)
        d = -melt(-d, -(P @ n - c), 0.12)
    r = 0.045 * np.sin(x * 3.1 + 1.3 * np.sin(y * 2.7 + z)) * np.sin(z * 3.7 + y * 2.2) + 0.022 * np.sin(x * 9 + 2 * np.sin(z * 5)) * np.sin(y * 8 + z * 7)
    crack = np.abs(y - 0.75 + 0.35 * x - 0.15 * np.sin(z * 4))
    return d + r * np.clip((1.9 - y) * 2, 0, 1) + 0.05 * np.exp(-(crack / 0.035) ** 2)


def wetsuit_girl():
    N = 512
    rnd = np.random.default_rng(72)
    c = np.ones((N, N, 3)) * rgb(0x4d5a4c)
    c *= (1 + 0.16 * noise((N, N), 30, 30, rnd) + 0.10 * noise((N, N), 7, 7, rnd))[..., None]
    c += (rgb(0x86a08d) - c) * (0.55 * np.clip(noise((N, N), 50, 9, rnd) * 0.7 + noise((N, N), 5, 4, rnd) * 0.3 - 0.1, 0, 1))[..., None]
    c += (rgb(0x2c2a22) - c) * (0.5 * np.clip(noise((N, N), 24, 24, rnd) - 0.3, 0, 1))[..., None]
    bronze_ = picture("girl_bronze", c, 0.5, 0.0)
    y = 2.1 - (np.arange(N) + 0.5)[:, None] / N * 3.7
    r = np.ones((N, N, 3)) * rgb(0x8b8880)
    r *= (1 + 0.15 * noise((N, N), 60, 60, rnd) + 0.10 * noise((N, N), 12, 12, rnd) + 0.13 * noise((N, N), 1.5, 1.5, rnd))[..., None]
    wet = np.clip((0.75 - y + 0.25 * noise((N, N), 30, 30, rnd)) / 0.3, 0, 1)
    r += (rgb(0x3e3d33) - r) * (wet * 0.75)[..., None]
    r += (rgb(0xd9d6cb) - r) * (np.clip((noise((N, N), 3, 3, rnd) - 0.35) * 2, 0, 1) * np.exp(-((y - 0.62) / 0.16) ** 2) * 0.8)[..., None]   # barnacles
    r += (rgb(0xe4e2dc) - r) * (np.clip((noise((N, N), 26, 7, rnd) - 0.45) * 3, 0, 1) * (y > 1.45) * 0.28)[..., None]                             # gulls
    stone = picture("girl_rock", r, 0.95)
    out = []
    top = 1.68
    b, f = cutdown(*net(boulder, (-2.3, -1.7, -1.7), (2.4, 2.0, 1.8), 0.075), 2600)
    b = V(b)
    out.append(solid("rock", b, f, stone, lambda q: np.stack([(np.arctan2(q[:, 0], np.abs(q[:, 2]) + 0.4) + 1.6) / 3.2, (q[:, 1] + 1.6) / 3.7], -1), 40))
    b, f = cutdown(*net(girl_field, (-0.5, -0.12, -0.25), (1.0, 0.85, 0.66), 0.0085), 7000)
    lay = lambda q: np.stack([(q[:, 0] + q[:, 2] * 0.4 + 0.6) / 1.9, (q[:, 1] + 0.15) / 1.3], -1)  # noqa: E731
    out.append(solid("girl", V(b) + V((0, top, 0)), f, bronze_, lambda q: lay(q - V((0, top, 0))), 60))
    b, f = cutdown(*net(girl_head, (-0.13, -0.24, -0.17), (0.13, 0.16, 0.14), 0.0046), 4200)
    b = V(b) @ turned((0.04, 0.35, 0.06)).T + V((0.005, top + 0.885, 0.025))
    out.append(solid("head", b, f, bronze_, lambda q: lay(q - V((0, top, 0))), 60))
    return together("girl-in-a-wetsuit", out, 0.5, 0.4)


# ---- The Inukshuk at English Bay (Alvin Kanak): 6 m of balanced grey granite.
STONES = [  # middle, half size, turned about the way it faces, seed
    ((-1.12, 1.02, 0.00), (0.62, 0.82, 0.60), 0.03, 1), ((1.10, 0.98, 0.02), (0.66, 0.78, 0.62), -0.04, 2),
    ((-1.02, 2.20, 0.03), (0.56, 0.42, 0.56), -0.05, 3), ((1.02, 2.14, -0.03), (0.52, 0.44, 0.58), 0.06, 4),
    ((0.02, 2.92, 0.00), (1.72, 0.34, 0.66), -0.015, 5), ((0.04, 3.70, 0.02), (0.90, 0.47, 0.58), 0.02, 6),
    ((-0.06, 4.46, 0.00), (2.42, 0.32, 0.54), 0.02, 7), ((0.02, 5.03, 0.02), (0.62, 0.28, 0.48), -0.03, 8),
    ((0.00, 5.74, 0.00), (0.50, 0.46, 0.44), 0.05, 9)]


def inukshuk():
    N = 512
    rnd = np.random.default_rng(86)
    c = np.ones((N, N, 3)) * rgb(0x9b9891)
    grain = noise((N, N), 1.3, 1.3, rnd)
    c *= (1 + 0.09 * noise((N, N), 70, 70, rnd) + 0.08 * noise((N, N), 14, 14, rnd) + 0.15 * grain)[..., None]
    c += (rgb(0x3f3e3c) - c) * (0.55 * np.clip(noise((N, N), 1.6, 1.6, rnd) - 0.5, 0, 1) * 2)[..., None]
    c += (rgb(0xc9ab8c) - c) * (0.35 * np.clip(noise((N, N), 45, 45, rnd) - 0.2, 0, 1))[..., None]
    c += (rgb(0x565b4c) - c) * (0.5 * np.clip(noise((N, N), 9, 9, rnd) * 0.6 + noise((N, N), 40, 40, rnd) - 0.45, 0, 1))[..., None]
    skin = picture("inuk_boulder", c, 0.95)
    out = []
    for at, half, turn, seed in STONES:
        h, r = V(half, float), 0.17
        p = np.random.default_rng(seed).uniform(0, 6, 9)

        def field(P, h=h, p=p):
            x, y, z = P[..., 0], P[..., 1], P[..., 2]
            g = P * (1 + 0.10 * np.stack([np.sin(y * 2 / h[1] * 0.6 + p[0]), np.sin(x / h[0] * 1.3 + p[1]) * 0.8, np.sin(x / h[0] * 1.6 + p[2])], -1))
            q = np.abs(g) - (h - r)
            d = np.linalg.norm(np.clip(q, 0, None), axis=-1) + np.minimum(q.max(-1), 0) - r
            for i in range(3):                                   # a corner or two knocked flat
                n = V((math.cos(p[3 + i] * 2), math.sin(p[4 + i]), math.sin(p[5 + i] * 3)))
                n = n / np.linalg.norm(n)
                d = -melt(-d, -(P @ n - 0.84 * np.abs(n) @ h), 0.05)
            return d + 0.018 * np.sin(x * 6 + p[6] + 2 * np.sin(y * 5)) * np.sin(z * 7 + p[7]) + 0.010 * np.sin(x * 17 + y * 13) * np.sin(z * 15 + y * 9 + p[8])
        pts, f = cutdown(*net(field, -h - 0.25, h + 0.25, 0.055), 900)
        pts = V(pts)
        a = np.abs(pts) / h
        uv = np.where((a[:, 0] > np.maximum(a[:, 1], a[:, 2]))[:, None], pts[:, [2, 1]], pts[:, [0, 1]]) + pts[:, [2, 2]] * 0.35
        uv = (uv / 6.5 + 0.5 + 0.08 * math.sin(seed * 4)).clip(0.01, 0.99)
        k, q = math.cos(turn), math.sin(turn)
        pts = np.stack([pts[:, 0] * k - pts[:, 1] * q, pts[:, 0] * q + pts[:, 1] * k, pts[:, 2]], -1) + V(at)
        out.append(solid("stone", pts, f, skin, lambda _, uv=uv: uv, 38))
    pts, f = cutdown(*net(lambda P: egg(P, (0, -0.55, 0), (3.6, 0.85, 2.6)) + 0.05 * np.sin(P[..., 0] * 3 + 1) * np.sin(P[..., 2] * 3.4), (-3.9, -0.5, -2.9), (3.9, 0.5, 2.9), 0.16), 900)
    out.append(solid("base", V(pts), f, skin, lambda q: (q[:, [0, 2]] / 8 + 0.5).clip(0.01, 0.99), 50))
    return together("english-bay-inukshuk", out, 1.2, 0.35)


# ---- The Olympic Cauldron: four great shafts of ice leaning past one another round the bowl in their midst.
def cauldron():
    from lib import mat
    from mason import TAU, Kit
    W = 256
    rnd = np.random.default_rng(2010)
    u = np.tile((np.arange(W) + 0.5) / W, (W, 1))
    v = 1 - u.T
    c = np.ones((W, W, 3)) * rgb(0xc3dde8)
    c += (rgb(0xf4fafc) - c) * np.clip(0.45 + 0.7 * noise((W, W), 60, 25, rnd) + 0.25 * noise((W, W), 9, 5, rnd), 0, 1)[..., None]
    c += (rgb(0x86b4c9) - c) * (0.5 * np.clip(noise((W, W), 40, 18, rnd) - 0.1, 0, 1))[..., None]
    seam = np.maximum(np.exp(-((((v * 7) % 1) - 0.5) / 0.022) ** 2), np.maximum(u < 0.045, u > 0.955))
    c += (rgb(0x9aa5ab) - c) * (0.8 * seam)[..., None]
    ice = picture("ice_shaft", c, 0.18)
    pts, faces, at = [], [], []
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        out, side, up = V((math.cos(a), 0, math.sin(a))), V((-math.sin(a), 0, math.cos(a))), V((0, 1, 0))
        foot, top = out * 5.6 + side * 1.05, -out * 2.6 + side * 1.05 + up * (10.0 + 0.35 * (i % 2))
        d = (top - foot) / np.linalg.norm(top - foot)
        e = np.cross(side, d)
        for (p0, r0), (p1, r1) in (((foot, 0.52), (foot + (top - foot) * 0.72, 0.78)), ((foot + (top - foot) * 0.72, 0.78), (top, 0.60))):
            ring = [(side * x + e * y) for x, y in ((-1, -0.7), (0.55, -1), (1, 0.1), (0.4, 0.95), (-0.8, 0.8))]
            for j in range(5):
                A, B = ring[j], ring[(j + 1) % 5]
                n = len(pts)
                lo, hi = (0.0, 0.72) if r0 < r1 else (0.72, 1.0)
                pts += [p0 + A * r0, p0 + B * r0, p1 + B * r1, p1 + A * r1]
                at += [(0.02, lo), (0.98, lo), (0.98, hi), (0.02, hi)]
                faces.append((n, n + 1, n + 2, n + 3))
        n = len(pts)                                             # its slanted end
        pts += [top + r * 0.60 + d * (0.5 if j in (1, 2) else 0) for j, r in enumerate(ring)]
        at += [(0.2, 0.4), (0.8, 0.4), (0.8, 0.6), (0.5, 0.65), (0.2, 0.6)]
        faces.append(tuple(range(n, n + 5)))
        for j in range(5):
            m = len(pts)
            pts += [top + ring[j] * 0.60, top + ring[(j + 1) % 5] * 0.60, pts[n + (j + 1) % 5], pts[n + j]]
            at += [(0.3, 0.5), (0.7, 0.5), (0.7, 0.55), (0.3, 0.55)]
            faces.append((m, m + 1, m + 2, m + 3))
    k = Kit()
    steel, dark = mat("oc_steel", 0xb9c0c4, 0.4), mat("oc_dark", 0x33383b, 0.6)
    pool, edge = mat("oc_pool", 0x4d7586, 0.12), mat("oc_edge", 0x8d8f8f, 0.9)
    k.turned(edge, [(8.0, -0.3), (8.0, 0.35), (7.5, 0.35), (7.5, 0.12)], 36)
    k.turned(pool, [(7.5, 0.16), (0.02, 0.16)], 36)
    k.turned(steel, [(0.55, 0.1), (0.42, 5.2), (0.5, 6.9), (1.0, 7.5), (1.75, 8.3), (1.85, 8.75), (1.7, 8.75), (1.3, 8.3)], 20)
    k.turned(dark, [(1.35, 8.35), (0.02, 8.3)], 20)
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        k.turned(edge, [(1.0, 0), (0.95, 0.45), (0.02, 0.5)], 12, at=(math.cos(a) * 5.7 - math.sin(a) * 1.05, 0, math.sin(a) * 5.7 + math.cos(a) * 1.05))
    os.environ["AO"] = "0"
    return together("olympic-cauldron", [solid("ice", pts, faces, ice, lambda _: V(at), 20), k.node("bowl")], 2.5, 0.5)


# ---- Ogopogo in Kerry Park, Kelowna (Peter Soelin, 1960): a glossy green serpent swimming through blue-painted paving, tongue out.
def serpent(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    S = np.stack([x, y, np.abs(z)], -1)
    neck = limb(S, (-3.10, -0.1, 0), (-3.16, 1.45, 0), 0.34, 0.27) + 0.006 * np.sin(y * 48)
    d = melt(neck, egg(S, (-3.22, 1.78, 0), (0.44, 0.38, 0.36)), 0.12)
    d = melt(d, limb(S, (-3.45, 1.74, 0), (-4.02, 1.50, 0), 0.27, 0.22), 0.12)
    d = melt(d, egg(S, (-4.12, 1.46, 0), (0.27, 0.20, 0.34)), 0.10)                                       # the broad muzzle
    d = melt(d, egg(S, (-4.13, 1.61, 0.17), (0.13, 0.10, 0.11)), 0.06)
    d = cut(d, egg(S, (-4.21, 1.655, 0.20), (0.055, 0.045, 0.045)), 0.03)
    d = cut(d, egg(S, (-3.95, 1.235, 0), (0.62, 0.055, 0.60)), 0.03)                                      # the open mouth, turned up at its corners
    jaw = melt(limb(S, (-3.25, 1.40, 0), (-3.92, 1.06, 0), 0.20, 0.15), limb(S, (-3.32, 1.42, 0.20), (-3.92, 1.06, 0.13), 0.13, 0.13), 0.08)
    d = np.minimum(d, np.maximum(jaw, -egg(S, (-3.98, 1.24, 0), (0.55, 0.13, 0.17))))
    d = melt(d, limb(S, (-3.36, 1.40, 0.31), (-3.42, 1.47, 0.27), 0.055, 0.05), 0.05)
    d = melt(d, limb(S, (-3.60, 2.03, 0.12), (-3.44, 2.03, 0.30), 0.065, 0.075), 0.06)                    # the brow, and the eye's hollow under it
    d = cut(d, egg(S, (-3.63, 1.90, 0.235), (0.10, 0.085, 0.09)), 0.04)
    ear = np.minimum(limb(S, (-3.12, 1.94, 0.27), (-3.06, 2.12, 0.48), 0.075, 0.150), limb(S, (-3.06, 2.12, 0.48), (-3.02, 2.40, 0.72), 0.150, 0.055))
    bent = S[..., 0] + 3.12 - 0.25 * (S[..., 2] - 0.27)
    ear = melt(np.maximum(ear, np.abs(bent) - 0.050), limb(S, (-3.14, 1.92, 0.24), (-3.10, 2.08, 0.42), 0.085, 0.055), 0.05)   # leaf-shaped, hollow in front
    ear = cut(ear, egg(S, (-3.17, 2.16, 0.52), (0.055, 0.13, 0.15)), 0.03)
    d = melt(d, ear, 0.05)
    d = melt(d, limb(S, (-3.22, 2.05, 0.15), (-3.18, 2.38, 0.20), 0.085, 0.062), 0.06)                    # little horns with a knob each
    d = melt(d, egg(S, (-3.18, 2.40, 0.20), (0.078, 0.09, 0.078)), 0.03)
    for cx, r in ((-1.35, 0.78), (0.85, 0.72)):
        d = np.minimum(d, np.hypot(np.hypot(x - cx, y + 0.02) - r, z) - 0.255 - 0.006 * np.sin(np.arctan2(y, x - cx) * 34))
    tail = melt(limb(S, (2.55, -0.1, 0), (2.72, 0.62, 0), 0.22, 0.17), limb(S, (2.72, 0.62, 0), (3.18, 1.06, 0), 0.17, 0.10), 0.12)
    tail = melt(tail, np.maximum(limb(S, (3.12, 1.0, 0), (3.66, 1.30, 0), 0.24, 0.02), np.abs(z) - 0.05), 0.08)
    return np.minimum(d, tail)


def crest(P):
    """The brown fin along his back, its edge in points."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    d = np.full(x.shape, 9.0)
    for cx, r in ((-1.35, 0.78), (0.85, 0.72)):
        a = np.arctan2(y, x - cx)
        d = np.minimum(d, np.maximum(np.maximum(np.hypot(x - cx, y) - r - 0.40 - 0.075 * np.abs(np.sin(a * 6.5)), r - np.hypot(x - cx, y)), np.abs(z) - 0.045))
    return np.maximum(np.maximum(d, -0.05 - y), -9)


def ogopogo():
    from lib import mat
    from mason import Kit
    N = 256
    rnd = np.random.default_rng(1960)
    c = np.ones((N, N, 3)) * rgb(0x1f7a4d)
    c *= (1 + 0.10 * noise((N, N), 40, 40, rnd) + 0.05 * noise((N, N), 3, 3, rnd))[..., None]
    c += (rgb(0x2f9a66) - c) * (0.35 * np.clip(noise((N, N), 22, 60, rnd), 0, 1))[..., None]
    green = picture("ogo_green", c, 0.22)
    c = np.ones((N, N, 3)) * rgb(0x4a2c20)
    c *= (1 + 0.18 * noise((N, N), 5, 40, rnd) + 0.08 * noise((N, N), 2, 2, rnd))[..., None]
    brown = picture("ogo_brown", c, 0.4)
    c = np.ones((N, N, 3)) * rgb(0x3f86d6)
    c += (rgb(0x7fb4ea) - c) * (0.5 * np.clip(noise((N, N), 10, 26, rnd) * 1.4, 0, 1))[..., None]
    c *= (1 + 0.05 * noise((N, N), 1.5, 1.5, rnd))[..., None]
    blue = picture("ogo_blue", c, 0.7)
    side = lambda q: np.stack([q[:, 0] / 9 + 0.5 + q[:, 2] * 0.05, q[:, 1] / 3 + 0.1 + q[:, 2] * 0.08], -1).clip(0.01, 0.99)  # noqa: E731
    out = []
    pts, f = cutdown(*net(lambda P: np.maximum(serpent(P), P[..., 0] + 2.6), (-4.6, -0.12, -0.9), (-2.5, 2.8, 0.9), 0.030), 7500)
    out.append(solid("head", V(pts), f, green, side, 60))
    pts, f = cutdown(*net(lambda P: np.maximum(serpent(P), -2.6 - P[..., 0]), (-2.6, -0.12, -0.4), (3.9, 1.7, 0.4), 0.045), 3200)
    out.append(solid("coils", V(pts), f, green, side, 60))
    pts, f = cutdown(*net(crest, (-2.8, -0.12, -0.1), (2.3, 1.35, 0.1), 0.03), 1500)
    out.append(solid("fin", V(pts), f, brown, side, 40))
    patch = lambda P: np.maximum(np.maximum(serpent(P) - 0.012, P[..., 0] + 3.2), np.hypot(P[..., 2] / 0.20, (P[..., 1] + 0.05) / 0.98) - 1)  # noqa: E731
    pts, f = cutdown(*net(patch, (-3.6, -0.12, -0.3), (-3.1, 1.0, 0.3), 0.025), 500)
    out.append(solid("belly", V(pts), f, mat("ogo_cream", 0xe9e3c8, 0.35), None, 50))
    lick = lambda P: cut(melt(limb(P * V((1, 1, 0.52)), (-3.55, 1.27, 0), (-4.02, 1.22, 0), 0.10, 0.11), limb(P * V((1, 1, 0.52)), (-4.02, 1.22, 0), (-4.36, 0.90, 0), 0.11, 0.10), 0.05), limb(P, (-4.10, 1.26, 0), (-4.55, 0.86, 0), 0.02, 0.055), 0.04)  # noqa: E731
    pts, f = cutdown(*net(lick, (-4.6, 0.7, -0.3), (-3.4, 1.5, 0.3), 0.028), 900)
    out.append(solid("tongue", V(pts), f, mat("ogo_red", 0xc4221f, 0.3), None, 60))
    k = Kit()
    white, black = mat("ogo_white", 0xf4f2ea, 0.2), mat("ogo_black", 0x0d0d0d, 0.2)
    for e in (-1, 1):
        k.ball(white, 0.085, (-3.585, 1.89, e * 0.225))
        k.ball(black, 0.042, (-3.640, 1.885, e * 0.215))
    out.append(k.node("eyes"))
    edge = [(x, w + 0.18 * math.sin(x * 1.7 + 1)) for x, w in [(-5.3, 0.3), (-4.9, 1.0), (-4, 1.35), (-3, 1.35), (-2, 1.0), (-1, 0.95), (0, 1.0), (1, 0.9), (2, 0.9), (3, 0.95), (3.8, 0.8), (4.3, 0.3)]]
    ring = [(x, 0.05, w) for x, w in edge] + [(x + 0.1, 0.05, -w) for x, w in edge[::-1]]
    skirt = [(x, -0.4, z) for x, _, z in ring]
    n = len(ring)
    faces = [tuple(range(n))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    out.append(solid("paint", ring + skirt, faces, blue, lambda q: (q[:, [0, 2]] / 11 + 0.5).clip(0, 1), 30))
    grey = mat("ogo_boulder", 0x8b8983, 0.95)
    for x, z, r in ((-2.3, 1.75, 0.36), (-0.7, 1.55, 0.27), (1.6, 1.6, 0.33), (0.2, -1.6, 0.30)):
        pts, f = cutdown(*net(lambda P: egg(P, (x, 0.05, z), (r * 1.3, r * 0.8, r)) + 0.03 * np.sin(P[..., 0] * 11 + x) * np.sin(P[..., 2] * 9 + P[..., 1] * 8), (x - 0.7, -0.4, z - 0.6), (x + 0.7, 0.6, z + 0.6), 0.08), 220)
        out.append(solid("rock", V(pts), f, grey, None, 50))
    return together("ogopogo", out, 0.8, 0.45)


BUILD = {"ogopogo": ogopogo, "english-bay-inukshuk": inukshuk, "olympic-cauldron": cauldron, "digital-orca": digital_orca, "laughing-men": laughing_men, "girl-in-a-wetsuit": wetsuit_girl}

if __name__ == "__main__":
    folder, which = sys.argv[1:3]
    os.makedirs(folder, exist_ok=True)
    reset()
    if len(sys.argv) > 3:
        if which == "digital-orca":
            digital_orca()
            look("/tmp/sf/prev/orca", (0, 3.8, 0), 9, [(-90, 5), (-35, 5), (0, 5), (60, 5), (140, 5)], 420)
        elif which == "ogopogo":
            BUILD[which]()
            look("/tmp/sf/prev/" + which, (-0.4, 0.9, 0), 5, [(-20, 12), (200, 14)], 800)
            look("/tmp/sf/prev/ogohead", (-3.6, 1.6, 0), 1.9, [(-55, 14), (-88, 12)], 640)
        elif which in ("english-bay-inukshuk", "olympic-cauldron"):
            BUILD[which]()
            look("/tmp/sf/prev/" + which, (0, 3 if "inuk" in which else 5, 0), 7 if "inuk" in which else 14, [(20, 4), (115, 6)], 640)
        elif which == "girl-in-a-wetsuit":
            wetsuit_girl()
            look("/tmp/sf/prev/girl", (0.1, 2.05, 0.15), 1.5, [(0, 8), (50, 8), (180, 8), (-60, 8)], 560)
            look("/tmp/sf/prev/girlall", (0, 1.1, 0), 4.4, [(20, 8)], 560)
        else:
            n = int(sys.argv[3])
            laughing_men(n)
            look("/tmp/sf/prev/man%d" % n, (0, 1.4, 0), 3.1, [(20, 5), (200, 5)], 420)
            if n == 0:
                look("/tmp/sf/prev/face", (0, 2.2, 0), 1.0, [(15, -5)], 420)
    else:
        node = BUILD[which]()
        export(os.path.join(folder, which + ".glb"), [node])
