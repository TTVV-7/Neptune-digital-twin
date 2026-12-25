"""The Olympic Village's two giant house sparrows, him and her ("The Birds"), for City Drive.
  python sparrows.py OUT bird-him|bird-her [preview]
Metres from between its feet; it looks along +z. Drawn from numbers; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import blur, carve, look, noise, picture, rgb, together  # noqa: E402
from sculpt import egg, limb, melt  # noqa: E402

# The picture is the bird seen from its side: u forward, y up, the same on both sides.
U0, U1, Y0, Y1, N = -4.0, 2.5, -0.2, 5.6, 1024
W, H = N, N
PU, PY = np.meshgrid(U0 + (np.arange(W) + 0.5) * (U1 - U0) / W, Y1 - (np.arange(H) + 0.5) * (Y1 - Y0) / H)
PX = W / (U1 - U0)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def inside(points, u=PU, y=PY):
    """Whether each place is in a polygon."""
    hit = np.zeros(u.shape, bool)
    for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
        cross = ((ay > y) != (by > y)) & (u < (bx - ax) * (y - ay) / (by - ay + 1e-12) + ax)
        hit ^= cross
    return hit.astype(float)


def curve(points, n=12):
    """A closed smooth line through the points."""
    p = np.array(points, float)
    out = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for t in np.arange(n) / n:
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


class Paint:
    def __init__(self, base, seed):
        self.rnd = np.random.default_rng(seed)
        self.c = np.ones((H, W, 3)) * rgb(base)
        self.h = np.zeros((H, W))
        # (Edges break up along the lie of the feathers: down and back.)
        a = math.radians(32)
        long, over = PU * math.cos(a) + PY * math.sin(a), -PU * math.sin(a) + PY * math.cos(a)
        self.lie = self.streak(long, over, 0.30, 0.028)
        self.fine = self.streak(long, over, 0.16, 0.012)

    def streak(self, long, over, l, o):
        n = noise((512, 512), 1, 1, self.rnd)
        i, j = (long / l) % 500, (over / o) % 500
        a, b = i.astype(int), j.astype(int)
        f, k = i - a, j - b
        f, k = f * f * (3 - 2 * f), k * k * (3 - 2 * k)
        return (n[a, b] * (1 - f) + n[a + 1, b] * f) * (1 - k) + (n[a, b + 1] * (1 - f) + n[a + 1, b + 1] * f) * k

    def lay(self, colour, m):
        self.c += (rgb(colour) - self.c) * np.clip(m, 0, 1)[..., None]

    def patch(self, colour, points, soft=0.06, ragged=0.10, strength=1.0):
        """A coloured patch of plumage, its edge feathered."""
        m = blur(inside(curve(points)), max(1, (soft + ragged) * PX * 0.5))
        self.lay(colour, strength * step(0.32, 0.68, m + (self.lie * 0.8 + self.fine * 0.4) * ragged * 2.2))

    def feather(self, at, way, long, wide, centre, edge, tip=None, high=0.05, rim=0.16, point=2.2):
        """One long feather lying on the wing, from its root back to its tip."""
        d = np.array((math.cos(way), math.sin(way)))
        s = ((PU - at[0]) * d[0] + (PY - at[1]) * d[1]) / long
        t = (-(PU - at[0]) * d[1] + (PY - at[1]) * d[0]) / (wide / 2)
        half = np.where(s < 0.72, 0.78 + 0.22 * np.clip(s / 0.72, 0, 1), np.sqrt(np.clip(1 - np.clip((s - 0.72) / 0.28, 0, None) ** point, 0, 1)))
        out = np.abs(t) - half
        px = 1.6 / PX / (wide / 2)
        m = (1 - step(-px, px, out)) * (s > 0) * (s < 1)
        near = np.minimum(-out, (1 - s) * long / (wide / 2))         # how far in from its edge
        c = np.ones((H, W, 3)) * rgb(edge)
        c += (rgb(centre) - c) * step(rim * 0.55, rim * 1.5, near)[..., None]
        if tip is not None:
            c += (rgb(tip) - c) * step(0.60, 0.74, s + self.fine * 0.05)[..., None]
        shaft = np.exp(-(t / 0.05) ** 2) * (s < 0.93)
        barb = np.sin((s * long * 34 - np.abs(t) * wide * 40)) * 0.5
        c = c * (1 + 0.05 * barb + 0.05 * self.fine)[..., None] * (1 - 0.35 * shaft)[..., None]
        # (Its shade on the feathers it lies over, and it stands a little off them.)
        cast = blur(m, 0.035 * PX) * (1 - m) * 0.62
        self.c *= (1 - cast)[..., None]
        self.c += (c - self.c) * m[..., None]
        rise = high * (0.35 + 0.65 * np.clip(s, 0, 1)) * (1 - 0.35 * t * t)
        self.h = np.where(m > 0.5, np.maximum(self.h * 0.55 + rise, rise), self.h)


SHOULDER, TIP = np.array((0.95, 3.12)), np.array((-2.95, 1.12))
BACK = math.atan2(*(TIP - SHOULDER)[::-1])                       # the way the wing's feathers lie


def on_wing(s, t):
    """A place on the wing: s from its shoulder to its tip, t metres up from its middle line."""
    d = (TIP - SHOULDER) / np.linalg.norm(TIP - SHOULDER)
    p = SHOULDER + (TIP - SHOULDER) * s + np.array((d[1], -d[0])) * t
    return p


def wing(p, him):
    dark, mid = (0x2a2320, 0x3a2f29) if him else (0x3b322b, 0x4b4037)
    edge, bright = (0x94684a, 0x7d4326) if him else (0xa9835a, 0x8d673f)
    pale = 0xeeeae0
    lie = p.feather
    for i in range(8):                                           # primaries, the longest lowest
        f = i / 7
        lie(on_wing(0.42, -0.50 + 0.36 * f), BACK + 0.015 - 0.05 * f, 2.55 - 1.05 * f, 0.27, dark, edge if i % 2 else mid, high=0.05, rim=0.12)
    for i in range(6):                                           # secondaries and tertials
        f = i / 5
        lie(on_wing(0.34, -0.42 + 0.92 * f), BACK - 0.02 - 0.12 * f, 1.95 - 0.62 * f, 0.36, dark, edge, high=0.07, rim=0.24)
    for i in range(9):                                           # greater coverts
        f = i / 8
        lie(on_wing(0.215 + 0.03 * f, -0.66 + 1.28 * f), BACK + 0.14 - 0.26 * f, 0.98, 0.29, dark, edge, high=0.09, rim=0.3)
    for i in range(8):                                           # median coverts: the white bar
        f = i / 7
        lie(on_wing(0.115 + 0.045 * f, -0.62 + 1.2 * f), BACK + 0.2 - 0.34 * f, 0.60, 0.27, dark, dark, tip=pale, high=0.11, rim=0.1)
    for row in range(3):                                         # lesser coverts, small as scales
        for i in range(9 - row):
            f = i / (8 - row)
            lie(on_wing(0.07 - 0.045 * row, (-0.52 + 0.1 * row) + (1.06 - 0.2 * row) * f), BACK + 0.25 - 0.4 * f, 0.44, 0.24, bright, edge, high=0.10, rim=0.35)


def paint(him):
    p = Paint(0xd3cfc8 if him else 0xdcd6ca, 5 if him else 8)
    c = p.c
    c *= (1 + 0.035 * p.lie + 0.025 * p.fine)[..., None]
    p.lay(0xb3aca2, step(2.3, 1.2, PY) * 0.45 + p.lie * 0.05)     # greyer toward its belly
    # the back, down to the tail, under everything that lies on it
    p.patch(0x6b5a4c if him else 0x7d6c58, [(0.45, 4.1), (-0.3, 4.2), (-2.0, 3.0), (-3.6, 1.5), (-3.1, 0.75), (-2.0, 1.25), (-0.6, 1.95), (0.3, 2.9)], 0.05, 0.07)
    # the mantle, over the wing: streaked
    mantle = [(0.55, 4.05), (0.25, 3.35), (-0.4, 2.85), (-1.4, 2.05), (-2.0, 1.75), (-1.7, 2.4), (-0.8, 3.3), (0.0, 4.0)]
    p.patch(0x8f5433 if him else 0x8b6f50, mantle, 0.05, 0.06)
    rows = 5
    for r in range(rows):
        for i in range(7):
            f = i / 6
            at = np.array((0.42 - 1.75 * f - 0.05 * r, 3.95 - 1.25 * f - 0.17 * r))
            p.feather(at, BACK - 0.03, 0.62, 0.21, 0x2b221e if him else 0x3d3027, 0x94603f if him else 0xb0946e, high=0.05, rim=0.36)
    # rump and tail
    p.patch(0x8f8a80 if him else 0x9a8b74, [(-1.35, 2.35), (-1.6, 1.4), (-2.3, 1.0), (-2.6, 1.25), (-2.0, 1.95)], 0.06, 0.08)
    p.patch(0x3a302a, [(-1.7, 2.2), (-2.3, 2.1), (-3.6, 1.35), (-3.3, 0.9), (-2.4, 1.2), (-1.9, 1.6)], 0.04, 0.05)
    for i in range(5):
        p.feather((-2.05, 1.52 - 0.085 * i), math.atan2(-1.33, -1.62), 2.13 - 0.03 * i, 0.27, 0x3b322d, 0x8b7a68, high=0.03, rim=0.14)
    wing(p, him)
    # the head
    if him:
        p.patch(0x1f1c1c, [(2.2, 4.42), (2.2, 3.7), (2.2, 3.15), (1.66, 2.98), (1.36, 3.02), (1.16, 3.16), (1.22, 3.55), (1.30, 4.0), (1.40, 4.36), (1.62, 4.44)], 0.05, 0.11)
        p.patch(0x85401f, [(1.36, 5.02), (1.05, 5.5), (0.2, 5.6), (-0.1, 4.6), (0.1, 3.75), (0.42, 3.72), (0.46, 4.2), (0.62, 4.62), (0.95, 4.86)], 0.05, 0.08)
        p.patch(0x5e5a58, [(1.95, 4.80), (1.62, 5.6), (1.0, 5.7), (0.72, 5.36), (1.12, 5.22), (1.34, 4.98), (1.5, 4.72)], 0.08, 0.08)
        p.patch(0x1d1a1a, [(1.72, 4.66), (1.45, 4.98), (1.1, 4.98), (0.6, 4.72), (0.30, 4.55), (0.55, 4.52), (1.0, 4.58), (1.25, 4.42), (1.52, 4.36)], 0.03, 0.06)
        p.patch(0xe9e5dc, [(1.34, 5.03), (1.18, 5.10), (0.86, 5.0), (0.70, 4.84), (0.98, 4.95), (1.2, 4.98)], 0.02, 0.05, 0.9)
        p.patch(0xe6e3dc, [(1.18, 4.42), (0.92, 4.50), (0.55, 4.44), (0.46, 4.05), (0.60, 3.72), (0.92, 3.72), (1.12, 3.95)], 0.05, 0.07)
    else:
        p.patch(0x6b5a4a, [(1.85, 4.78), (1.5, 5.6), (0.4, 5.7), (0.0, 4.9), (-0.05, 4.0), (0.2, 3.8), (0.35, 4.4), (0.7, 5.0), (1.2, 5.08), (1.52, 4.86)], 0.05, 0.08)
        p.patch(0xe3d9c6, [(1.50, 4.88), (1.15, 5.10), (0.75, 5.02), (0.32, 4.55), (0.28, 4.3), (0.62, 4.72), (1.0, 4.90), (1.4, 4.78)], 0.03, 0.05)
        p.patch(0x57473a, [(1.55, 4.70), (1.25, 4.90), (0.9, 4.84), (0.5, 4.52), (0.22, 4.1), (0.14, 3.72), (0.34, 3.70), (0.55, 4.3), (0.95, 4.66), (1.3, 4.60)], 0.03, 0.06)
    # the beak, dark above and lighter at the corner of its mouth
    line = 4.44 - (PU - 1.5) * 0.30
    beak = step(1.55, 1.62, PU + 0.10 * (PY - 4.45) + p.fine * 0.012) * step(3.9, 4.02, PY)
    p.lay(0x3c3b3d if him else 0x5b4a38, beak)
    side = beak * np.exp(-((PU - 1.78) / 0.24) ** 2) * np.exp(-((PY - line + 0.11) / 0.17) ** 2)
    p.lay(0xb87434 if him else 0xcf9f52, side * (0.95 if him else 1.2))
    p.lay(0x17140f, beak * np.exp(-((PY - line) / 0.016) ** 2) * 0.9)
    p.lay(0x141111, np.exp(-(((PU - 1.80) / 0.05) ** 2 + ((PY - 4.66) / 0.022) ** 2) ** 2) * 0.9)
    eye = np.hypot(PU - 1.26, PY - 4.76)
    p.lay(0x15110f, 1 - step(0.135, 0.165, eye))
    p.lay(0x4d433c, np.exp(-((eye - 0.165) / 0.014) ** 2) * 0.7)
    p.c *= (1 + 0.02 * p.fine)[..., None]
    return p


def at_picture(h, u, y):
    i = np.clip(((Y1 - y) / (Y1 - Y0) * H - 0.5), 0, H - 1.01)
    j = np.clip(((u - U0) / (U1 - U0) * W - 0.5), 0, W - 1.01)
    a, b = i.astype(int), j.astype(int)
    f, k = i - a, j - b
    return (h[a, b] * (1 - k) + h[a, b + 1] * k) * (1 - f) + (h[a + 1, b] * (1 - k) + h[a + 1, b + 1] * k) * f


def bird_field(h):
    fold = blur(inside(curve([(0.5, 3.75), (1.02, 3.35), (1.12, 2.75), (0.72, 2.35), (-0.6, 1.72), (-2.2, 1.15), (-3.0, 1.0), (-2.3, 1.75), (-1.0, 2.75), (-0.2, 3.4)])), 9)
    rise = fold * 0.13 + h

    def field(P):
        S = P * np.array((1, 1, 1.0))
        side = np.abs(S[..., 2])
        Q = np.stack([S[..., 0], S[..., 1], side], -1)
        d = melt(egg(Q, (0.72, 2.72, 0), (1.06, 1.12, 0.98)), egg(Q, (-0.15, 2.28, 0), (1.35, 1.12, 1.0)), 0.5)
        d = melt(d, limb(Q, (-0.6, 2.2, 0), (-2.05, 1.38, 0), 0.92, 0.36), 0.45)
        d = melt(d, limb(Q, (0.66, 3.1, 0), (0.9, 4.35, 0), 0.92, 0.72), 0.45)
        d = melt(d, egg(Q, (0.88, 4.56, 0), (0.90, 0.72, 0.70)), 0.22)
        for a in ((0.05, 1.45, 0.42),):                           # thighs
            d = melt(d, limb(Q, a, (0.02, 1.02, 0.42), 0.34, 0.13), 0.22)
        # beak: a deep cone, hooked a little
        b = limb(Q * np.array((1, 1, 1.12)), (1.36, 4.50, 0), (2.34, 4.20, 0), 0.44, 0.035)
        d = melt(d, b, 0.07)
        # the tail: flat, broader to its end
        w, v = np.array((-0.773, -0.634)), np.array((0.634, -0.773))
        q0, q1 = Q[..., 0] + 2.0, Q[..., 1] - 1.40
        along, over = q0 * w[0] + q1 * w[1], q0 * v[0] + q1 * v[1]
        fan = 0.27 + 0.075 * np.clip(along, 0, 2.2)
        end = 2.08 - 0.13 * (1 - np.clip(side / 0.4, 0, 1))
        t = np.maximum(np.maximum(np.abs(over + 0.05 * (side / 0.4) ** 2) - (0.15 - 0.045 * np.clip(along, 0, 2.2)), side - fan), np.maximum(along - end, -0.3 - along))
        d = melt(d, t, 0.12)
        # the wings' tips, free of the body, crossing over the tail's root
        tip = limb(Q * np.array((1, 1, 1.9)), (-1.0, 2.05, 1.05), (-2.78, 1.2, 0.62), 0.38, 0.07)
        d = melt(d, tip, 0.12)
        out = np.clip((side - 0.16) / 0.3, 0, 1)
        d = d - at_picture(rise, Q[..., 0], Q[..., 1]) * out
        # eyes set in, and the line of its mouth
        d = d + 0.035 * np.exp(-((np.hypot(Q[..., 0] - 1.26, Q[..., 1] - 4.76) - 0.17) / 0.03) ** 2) * (side > 0.2)
        d = d + 0.03 * np.exp(-((Q[..., 1] - (4.44 - (Q[..., 0] - 1.5) * 0.30)) / 0.03) ** 2) * (Q[..., 0] > 1.55)
        return d
    return field


def foot_field(P):
    side = np.abs(P[..., 2])
    Q = np.stack([P[..., 0], P[..., 1], side], -1)
    ankle, knee = (-0.12, 0.17, 0.44), (0.06, 1.12, 0.42)
    d = limb(Q, ankle, knee, 0.085, 0.10)
    for tip, mid in (((0.80, 0.03, 0.46), (0.35, 0.16, 0.45)), ((0.66, 0.03, 0.80), (0.28, 0.15, 0.62)), ((0.68, 0.03, 0.14), (0.28, 0.15, 0.28)), ((-0.68, 0.03, 0.44), (-0.4, 0.13, 0.44))):
        d = melt(d, limb(Q, ankle, mid, 0.08, 0.075), 0.05)
        d = melt(d, limb(Q, mid, tip, 0.075, 0.018), 0.03)
        d = melt(d, egg(Q, mid, (0.10, 0.085, 0.09)), 0.02)
    # (its shin's scutes)
    return d + 0.008 * np.cos(Q[..., 1] * 48) * (Q[..., 1] > 0.25)


def bird(him, tris=15000):
    p = paint(him)
    name = "bird-him" if him else "bird-her"
    skin = picture("st_plumage_" + ("him" if him else "her"), p.c, 0.82)
    uv = lambda q: np.stack([(q[:, 0] - U0) / (U1 - U0), (q[:, 1] - Y0) / (Y1 - Y0)], -1)  # noqa: E731
    turn = lambda q: np.stack([-q[:, 2], q[:, 1], q[:, 0]], -1)  # noqa: E731
    field = bird_field(blur(p.h, 1))
    body = carve("body", field, (-3.9, -0.15, -1.55), (2.48, 5.55, 1.55), 0.045, tris, skin, uv, 50, turn)
    feet = carve("feet", foot_field, (-0.8, -0.05, -1.0), (0.95, 1.3, 1.0), 0.03, 2600, mat("st_shank", 0x4a3a33, 0.7), None, 60, turn)
    # an eye each side, where the head is at its place
    zs = np.linspace(0.2, 1.0, 400)
    f = field(np.stack([np.full(400, 1.26), np.full(400, 4.76), zs], -1))
    z = zs[np.argmax(f > 0)]
    from mason import Kit
    k = Kit()
    for s in (-1, 1):
        k.ball(mat("st_eye", 0x14100e, 0.12), 0.135, (s * (z - 0.055), 4.76, 1.26), segs=14, rings=10)
    os.environ["AO"] = "0"
    eyes = k.node("eyes")
    return together(name, [body, feet, eyes], 2.5, 0.55), p


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    o, p = bird(name == "bird-him")
    export(os.path.join(out, name + ".glb"), [o])
    if len(sys.argv) > 3:
        look(os.path.join(out, name), (0, 2.6, -0.5), 4.6, [(90, 5), (35, 8), (200, 25)])
