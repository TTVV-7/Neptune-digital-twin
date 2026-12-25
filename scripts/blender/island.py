"""Vancouver Island's old landmarks for City Drive: Nanaimo's Bastion and Fisgard Lighthouse.
  python island.py OUT id [preview] ( one a run )   ( x east, z south, metres from each one's own middle; heading 90 in icon-places.js )
Footprints from OpenStreetMap; photos looked at only, brick, whitewash and rock are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU  # noqa: E402
from painted import look, noise, picture, rgb, solid, together  # noqa: E402
from potala import wash  # noqa: E402


class Block:
    """A frame turned about ( x, z ): u along its front, v toward its back."""

    def __init__(self, k, x, z, turn=0.0):
        a = math.radians(turn)
        self.k, self.x, self.z, self.c, self.s = k, x, z, math.cos(a), math.sin(a)

    def at(self, u, y, v):
        return (self.x + u * self.c - v * self.s, y, self.z + u * self.s + v * self.c)

    def quad(self, m, *pts):
        self.k.poly(m, *[self.at(*p) for p in pts])

    def walls(self, m, u0, u1, v0, v1, y0, y1):
        c = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        for i in range(4):
            a, b = c[i], c[(i + 1) % 4]
            self.quad(m, (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]))

    def windows(self, glass, trim, u0, u1, v0, v1, ys, step=3.0, w=1.1, h=1.7):
        for y in ys:
            for a0, a1, fixed, along, out in ((u0, u1, v0, "u", -1), (u0, u1, v1, "u", 1), (v0, v1, u0, "v", -1), (v0, v1, u1, "v", 1)):
                n = max(1, int((a1 - a0) / step))
                for i in range(n):
                    a = a0 + (a1 - a0) * (i + 0.5) / n
                    for m, grow, off in ((trim, 0.18, 0.05), (glass, 0.0, 0.09)):
                        lo, hi, b, t = a - w / 2 - grow, a + w / 2 + grow, y - grow, y + h + grow
                        d = fixed + out * off
                        if along == "u":
                            self.quad(m, (lo, b, d), (hi, b, d), (hi, t, d), (lo, t, d))
                        else:
                            self.quad(m, (d, b, lo), (d, b, hi), (d, t, hi), (d, t, lo))

    def gable(self, roof, end, u0, u1, v0, v1, eave, rise, axis="u", over=0.5):
        if axis == "u":
            m = (v0 + v1) / 2
            for v, s in ((v0, -1), (v1, 1)):
                self.quad(roof, (u0 - over, eave, v + s * over), (u1 + over, eave, v + s * over), (u1 + over, eave + rise, m), (u0 - over, eave + rise, m))
            for u in (u0, u1):
                self.k.poly(end, self.at(u, eave, v0), self.at(u, eave + rise, m), self.at(u, eave, v1))
        else:
            m = (u0 + u1) / 2
            for u, s in ((u0, -1), (u1, 1)):
                self.quad(roof, (u + s * over, eave, v0 - over), (u + s * over, eave, v1 + over), (m, eave + rise, v1 + over), (m, eave + rise, v0 - over))
            for v in (v0, v1):
                self.k.poly(end, self.at(u0, eave, v), self.at(m, eave + rise, v), self.at(u1, eave, v))


def logs():
    """Squared logs under old white paint, their joints open here and there. 4.2 m by 4.2 m, twelve courses."""
    N, rows = 768, 12
    rnd = np.random.default_rng(1853)
    y, x = np.mgrid[0:N, 0:N]
    wave = 2.5 * noise((N, N), 40, 160, rnd)
    v = ((y + wave) * rows / N) % 1
    row = ((y + wave) * rows // N).astype(int) % rows
    near = np.minimum(v, 1 - v) * N / rows
    grain = noise((N, N), 2, 60, rnd)
    c = np.ones((N, N, 3)) * rgb(0xecebe4) * (1 + 0.03 * rnd.uniform(-1, 1, rows)[row] + 0.045 * grain + 0.03 * noise((N, N), 50, 90, rnd))[..., None]
    gap = np.clip(1 - near / (2.4 + 1.6 * np.clip(noise((N, N), 30, 90, rnd), 0, 1)), 0, 1)
    c *= (1 - 0.62 * gap)[..., None]
    split = (np.abs(noise((N, N), 9, 120, rnd)) < 0.012) & (near > 8)
    c[split] *= 0.62
    return picture("vi_hewn_logs", np.clip(c, 0, 1), 0.9)


def shingles():
    N, rows = 512, 14
    rnd = np.random.default_rng(14)
    y, x = np.mgrid[0:N, 0:N]
    row = y * rows // N
    at = (x * 18 / N + rnd.uniform(0, 1, rows)[row]) % 18
    v = (y * rows / N) % 1
    c = np.ones((N, N, 3)) * rgb(0x4d453c) * (1 + 0.22 * rnd.uniform(-1, 1, (rows, 18))[row, at.astype(int)] + 0.12 * noise((N, N), 12, 3, rnd))[..., None]
    c *= (1 - 0.55 * (v > 0.88) - 0.3 * ((at % 1) < 0.07))[..., None]
    return picture("vi_cedar_shakes", np.clip(c, 0, 1), 0.95)


def bastion(k):
    """The Hudson's Bay Company's blockhouse of 1853: eight sides of squared logs, the top storey standing out over the lower."""
    wood, roof, paint = Skin(logs(), 4.2), Skin(shingles(), 3.2), mat("vi_white", 0xe9e7df, 0.85)
    black, tin, red = mat("vi_black", 0x1d1c1c, 0.75), mat("vi_tin", 0xa9adaf, 0.5, 0.12), mat("vi_ensign", 0xb52a2c, 0.8)
    navy, iron = mat("vi_navy", 0x25305c, 0.8), mat("vi_iron", 0x2a2a2c, 0.6)
    corner = lambda i, r, y: (r * math.cos(TAU * (i + 0.5) / 8), y, r * math.sin(TAU * (i + 0.5) / 8))

    def ring(m, r0, y0, r1, y1):
        for i in range(8):
            q = (corner(i + 1, r0, y0), corner(i, r0, y0), corner(i, r1, y1), corner(i + 1, r1, y1))
            m.poly(*q) if isinstance(m, Skin) else k.poly(m, *q)

    def side(i, r):
        """Working on one side: along it, up, out."""
        a = TAU * i / 8
        c, s, d = math.cos(a), math.sin(a), r * math.cos(TAU / 16)
        return lambda u, y, o: (c * (d + o) - s * u, y, s * (d + o) + c * u)

    R, T = 3.8, 4.75
    ring(wood, R + 0.22, -2.5, R + 0.22, 1.5)
    ring(paint, R + 0.34, 1.4, R + 0.30, 1.52)
    ring(paint, R + 0.30, 1.52, R, 1.66)
    ring(wood, R, 1.5, R, 6.8)
    ring(wood, R, 6.8, T, 8.4)
    ring(paint, T + 0.07, 8.3, T + 0.07, 8.72)
    ring(paint, T + 0.07, 8.72, T, 8.74)
    ring(wood, T, 8.6, T, 11.6)
    for i in range(8):                                                                                 # boards down every corner
        for r, y0, y1 in ((R, 1.6, 6.8), (T, 8.7, 11.5)):
            for e in (-1, 1):
                F = side(i, r)
                half = r * math.sin(TAU / 16)
                k.box(paint, (0.2, y1 - y0, 0.05), (e * (half - 0.09), y0, 0.02), F)
    # the roof: shakes, ribs down its hips, a tin cap and the flagpole
    apex = 14.9
    E = 5.65
    ring(roof, E, 11.05, 0.32, apex)
    ring(paint, E, 10.93, E, 11.05)
    ring(paint, T - 0.1, 11.45, E, 10.93)
    for i in range(8):
        k.pipe(mat("vi_hip", 0x3d3730, 0.95) if i == 0 else bpy.data.materials["vi_hip"], [corner(i, E, 11.07), corner(i, 0.3, apex + 0.02)], 0.09, 4)
    k.turned(tin, [(0.62, apex - 0.35), (0.22, apex + 0.45), (0.13, apex + 0.5)], 8)
    k.turned(tin, [(0.12, apex), (0.075, 20.4), (0.17, 20.4), (0.17, 20.55), (0.02, 20.6)], 8)
    wave = lambda x: 0.16 * math.sin(x * 3.2)
    for j in range(6):
        x0, x1 = 0.12 + j * 0.38, 0.12 + (j + 1) * 0.38
        for y0, y1 in ((18.7, 19.35), (19.35, 20.0)):
            m = navy if j < 2 and y0 > 19 else red
            sag = 0.05
            k.poly(m, (x0, y0 - x0 * sag, wave(x0)), (x1, y0 - x1 * sag, wave(x1)), (x1, y1 - x1 * sag, wave(x1)), (x0, y1 - x0 * sag, wave(x0)))

    def shutter(F, u, y, w, h):
        k.box(black, (w, h, 0.07), (u, y, 0.05), F)
        for e in (-1, 1):
            k.box(iron, (w - 0.1, 0.06, 0.03), (u, y + h * (0.5 + e * 0.32), 0.10), F)
        k.box(paint, (w + 0.22, 0.09, 0.12), (u, y - 0.09, 0.05), F)

    for i in range(8):
        F, G = side(i, R), side(i, T)
        shutter(G, 0, 9.0, 0.95, 1.0)                                                                  # gun ports above, slits for muskets
        k.box(black, (1.05, 0.07, 0.03), (0, 10.55, 0.03), G)
        if i != 4:
            shutter(F, 0, 5.0, 1.15, 1.5)
            k.box(black, (0.95, 0.07, 0.03), (0, 3.5, 0.03), F)
    F = side(4, R)                                                                                     # the west side: two doors one over the other, a landing, a bell
    k.box(black, (0.95, 2.05, 0.07), (0, 1.75, 0.04), F)
    k.box(black, (0.95, 2.5, 0.07), (0, 5.0, 0.04), F)
    for y, h in ((1.75, 2.05), (5.0, 1.9)):
        for e in (-1, 1):
            k.box(paint, (0.12, h, 0.1), (e * 0.54, y, 0.05), F)
    k.pipe(iron, [F(0.75, 7.0, 0.5), F(0.75, 8.3, 0.75), F(0.75, 8.3, 1.45), F(0.75, 7.1, 1.45)], 0.04, 5)
    x, y, z = F(0.75, 6.75, 1.45)
    k.turned(iron, [(0.27, 0), (0.2, 0.12), (0.15, 0.36), (0.05, 0.46)], 10, at=(x, y, z))
    k.box(paint, (1.9, 0.12, 1.5), (0, 1.6, 1.05), F)
    for u in (-0.9, 0.9):
        for o in (0.4, 1.72):
            k.box(paint, (0.12, 4.4, 0.12), (u, -1.5, o), F)
    k.pipe(paint, [F(-0.9, 0.0, 1.75), F(0.9, 1.5, 1.75)], 0.045, 4)
    k.pipe(paint, [F(0.9, 0.0, 1.75), F(-0.9, 1.5, 1.75)], 0.045, 4)
    for h in (2.25, 2.85):
        k.box(paint, (1.9, 0.08, 0.06), (0, h, 1.72), F)
        k.box(paint, (0.06, 0.08, 1.4), (0.9, h, 1.05), F)
    for i in range(12):                                                                                # steps down beside the wall
        k.box(paint, (0.3, 0.07, 1.1), (-1.1 - i * 0.29, 1.42 - i * 0.2, 1.05), F)
    for o in (0.45, 1.65):
        k.pipe(paint, [F(-0.95, 1.45, o), F(-4.4, -0.95, o)], 0.09, 4)
        k.pipe(paint, [F(-0.95, 2.85, o), F(-4.4, 0.45, o)], 0.05, 4)
        for i in (1.5, 3.4):
            k.box(paint, (0.1, 2.6, 0.1), (-0.9 - i, 1.5 - i * 0.69 - 1.2, o), F)
    return [wood.solid("logs"), roof.solid("roof")]


def brickwork():
    """Brick under many coats of red paint."""
    N, rows = 768, 32
    rnd = np.random.default_rng(1860)
    y, x = np.mgrid[0:N, 0:N]
    row = y * rows // N
    at = (x * 10 / N + 0.5 * (row % 2)) % 10
    near = np.minimum(np.minimum((y * rows / N) % 1, 1 - (y * rows / N) % 1) * N / rows, np.minimum(at % 1, 1 - at % 1) * N / 10)
    c = np.ones((N, N, 3)) * rgb(0x9f3a2d) * (1 + 0.09 * rnd.uniform(-1, 1, (rows, 10))[row, at.astype(int)] + 0.08 * noise((N, N), 90, 60, rnd))[..., None]
    c *= (1 - 0.22 * np.clip(1 - near / 1.8, 0, 1))[..., None]
    return picture("vi_brickwork", np.clip(c, 0, 1), 0.85)


def bedrock():
    N = 768
    rnd = np.random.default_rng(48)
    big, fine, vein = noise((N, N), 80, 110, rnd), noise((N, N), 8, 14, rnd), np.abs(noise((N, N), 26, 70, rnd))
    c = np.ones((N, N, 3)) * rgb(0x857d6f)
    c += (rgb(0xa39a86) - c) * np.clip(big, 0, 1)[..., None]
    c += (rgb(0x8d8a4e) - c) * (0.55 * np.clip(3 * (noise((N, N), 30, 30, rnd) - 0.4), 0, 1))[..., None]
    c *= (1 + 0.16 * fine - 0.35 * np.clip(1 - vein / 0.05, 0, 1) + 0.3 * (np.roll(fine, 3, 0) - fine))[..., None]
    return picture("vi_islet", np.clip(c, 0, 1), 0.95)


def fisgard(k):
    white, brick = Skin(wash("vi_whitewash", 0xf1eee6, 0xb9ad98, 7, 0.45), 7.0), Skin(brickwork(), 2.6)
    trim, blue, red = mat("vi_trim", 0xefece4, 0.8), mat("vi_shutter", 0x9db0c4, 0.8), mat("vi_red", 0xb3301f, 0.5)
    glass, moss, dark = mat("vi_glass", 0x27323a, 0.15), Skin(wash("vi_mossy_shingle", 0x6f6a4c, 0x4a4636, 9, 0.8), 5.0), mat("vi_dark", 0x2c2826, 0.9)
    turn, cz = 18, -3.2
    # the keeper's house: painted brick, a low gable, arched windows below and square above, blue shutters
    house = Block(k, 0, cz, turn)
    L, W, eave, rise = 4.9, 3.9, 6.2, 1.7

    def wall(*q):
        k.poly(brick, *[house.at(*p) for p in q])

    corners = [(-L, W), (L, W), (L, -W), (-L, -W)]
    for (a, b), (c, d) in zip(corners, corners[1:] + corners[:1]):
        wall((a, -2.0, b), (c, -2.0, d), (c, eave, d), (a, eave, b))
        long = math.dist((a, b), (c, d))
        tx, tz = (c - a) / long, (d - b) / long
        F = lambda s, y, o: house.at((a + c) / 2 + tx * s - tz * o, y, (b + d) / 2 + tz * s + tx * o)
        ends = abs(tz) > 0.5
        for s in ((-1.5, 1.5) if ends else (-3.3, -1.55, 1.55, 3.3)):
            for y, arched in ((0.75, True), (3.75, False)):
                w, h = 0.95, 1.75
                head = [(w / 2 * math.cos(t), h - 0.45 + 0.75 * math.sin(t) ** 0.8) for t in (i * math.pi / 8 for i in range(9))] if arched else [(w / 2, h), (-w / 2, h)]
                for m, g, o in ((trim, 0.13, 0.05), (glass, 0.0, 0.08)):
                    f = 1 + 2 * g / w
                    k.poly(m, *[F(s + u * f, y + v + (g if v > 0 else -g), o) for u, v in [(-w / 2, 0), (w / 2, 0)] + head])
                k.box(trim, (0.05, h - 0.1, 0.03), (s, y, 0.10), lambda u, v, q: F(u, v, q))
                for i in range(1, 4):
                    k.box(trim, (w, 0.04, 0.03), (s, y + h * i / 4 - 0.05, 0.10), lambda u, v, q: F(u, v, q))
                k.box(trim, (w + 0.45, 0.14, 0.28), (s, y - 0.2, 0.1), lambda u, v, q: F(u, v, q))
                for e in (-1, 1):
                    k.box(blue, (0.42, h + (0.0 if arched else 0.05), 0.07), (s + e * (w / 2 + 0.36), y, 0.09), lambda u, v, q: F(u, v, q))
        if ends:
            wall((a, eave, b), (c, eave, d), (a, eave + rise, 0))
    for v in (-1, 1):                                                                                 # the roof: eaves and verges boarded in white
        o = 0.45
        e0, r0 = eave - rise * o / W, eave + rise
        q = [(-L - o, e0 + 0.14, v * (W + o)), (L + o, e0 + 0.14, v * (W + o)), (L + o, r0 + 0.14, 0), (-L - o, r0 + 0.14, 0)]
        k.poly(moss, *[house.at(*p) for p in (q if v > 0 else q[::-1])])
        house.quad(trim, (-L - o, e0 - 0.1, v * (W + o)), (L + o, e0 - 0.1, v * (W + o)), (L + o, e0 + 0.14, v * (W + o)), (-L - o, e0 + 0.14, v * (W + o)))
        house.quad(trim, (-L - o, e0 - 0.06, v * (W + o)), (L + o, e0 - 0.06, v * (W + o)), (L + o, eave - 0.06, v * W), (-L - o, eave - 0.06, v * W))
        for u in (-1, 1):
            house.quad(trim, (u * (L + o), e0 - 0.1, v * (W + o)), (u * (L + o), e0 + 0.14, v * (W + o)), (u * (L + o), r0 + 0.14, 0), (u * (L + o), r0 - 0.1, 0))
    for u in (-2.9, 2.6):                                                                              # chimneys
        F = lambda s, y, o, u=u: house.at(u + s, y, o)
        for (w, y, h) in ((0.95, eave + 0.9, 2.1), (1.15, eave + 3.0, 0.3)):
            ring = [(-w / 2, w / 2), (w / 2, w / 2), (w / 2, -w / 2), (-w / 2, -w / 2)]
            for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
                k.poly(brick, F(a, y, b), F(c, y, d), F(c, y + h, d), F(a, y + h, b))
            k.poly(dark, *[F(a, y + h, b) for a, b in ring])

    # the tower: whitewashed, thick at its foot, a corbelled gallery and a red lantern
    x, z = 0.0, 3.4
    at = (x, 0, z)
    k.turned(white, [(2.75, -2.0), (2.6, 0.5), (2.5, 0.55), (2.25, 3.5), (2.0, 7.5), (1.85, 11.0), (1.95, 11.1), (1.95, 11.25), (1.85, 11.3)], 28, at=at)
    k.turned(trim, [(1.85, 11.3), (2.35, 12.1), (2.45, 12.15), (2.45, 12.4), (0.1, 12.4)], 28, at=at)
    for i in range(18):
        a = TAU * i / 18
        c, s = math.cos(a), math.sin(a)
        F = lambda u, y, d, c=c, s=s: (x + c * d - s * u, y, z + s * d + c * u)
        for y, d, h in ((11.35, 1.95, 0.25), (11.6, 2.12, 0.25), (11.85, 2.3, 0.3)):
            k.box(trim, (0.3, h, 0.4), (0, y, d - 0.1), F)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(red, [(x + 2.35 * math.cos(a), 12.4, z + 2.35 * math.sin(a)), (x + 2.35 * math.cos(a), 13.4, z + 2.35 * math.sin(a))], 0.035, 4)
    for y in (12.9, 13.4):
        k.turned(red, [(2.31, y), (2.40, y), (2.40, y + 0.06), (2.31, y + 0.06), (2.31, y)], 24, at=at)
    k.turned(trim, [(1.35, 12.4), (1.35, 13.35)], 10, at=at, angle=20)
    k.turned(red, [(1.45, 13.35), (1.45, 13.5), (1.25, 13.5)], 10, at=at, angle=20)
    k.turned(glass, [(1.25, 13.5), (1.25, 14.7)], 10, at=at, angle=20)
    for i in range(10):
        a = TAU * i / 10
        k.pipe(red, [(x + 1.27 * math.cos(a), 13.5, z + 1.27 * math.sin(a)), (x + 1.27 * math.cos(a), 14.7, z + 1.27 * math.sin(a))], 0.06, 4)
    k.turned(red, [(1.3, 14.65), (1.55, 14.7), (1.55, 14.85), (0.95, 15.45), (0.35, 15.95), (0.25, 16.2), (0.12, 16.3)], 10, at=at, angle=25)
    k.turned(red, [(0.05, 16.25), (0.24, 16.4), (0.28, 16.55), (0.22, 16.72), (0.05, 16.8)], 10, at=at)
    k.pipe(red, [(x, 16.7, z), (x, 17.6, z)], 0.035, 4)
    k.poly(red, (x - 0.35, 17.25, z), (x + 0.45, 17.25, z), (x + 0.45, 17.5, z), (x - 0.35, 17.4, z))
    for y, a in ((3.4, 2.3), (7.6, 0.9), (4.9, 0.0)):                                                   # small deep windows up the stair
        r = 2.25 - 0.06 * (y - 3.5) + 0.04
        c, s = math.cos(a), math.sin(a)
        F = lambda u, h, d, c=c, s=s, r=r: (x + c * (r + d) + s * u, h, z + s * (r + d) - c * u)
        k.box(trim, (0.75, 1.35, 0.1), (0, y - 0.1, 0.0), F)
        k.poly(dark, *[F(u, y + v, 0.07) for u, v in ((-0.25, 0), (0.25, 0), (0.25, 0.85), (0.12, 1.1), (-0.12, 1.1), (-0.25, 0.85))])

    # the bare rock it stands on
    rnd = np.random.default_rng(3)
    lump = noise((64, 64), 9, 9, rnd) * 0.7 + noise((64, 64), 4, 4, rnd) * 0.35
    pts, faces = [], []
    for j in range(40):
        for i in range(40):
            px, pz = -17 + 34 * i / 39, -17.5 + 34 * j / 39
            d = math.hypot(px / 1.05, pz + 0.5)
            pts.append((px, 0.12 - 5.5 * max(0, (d - 7.5) / 9) ** 1.5 + float(lump[j + 8, i + 8]) * min(1.5, max(0, (d - 6) / 4)), pz))
    for j in range(39):
        for i in range(39):
            q = j * 40 + i
            faces.append((q, q + 40, q + 41, q + 1))
    rock = solid("rock", pts, faces, bedrock(), lambda p: np.stack([p[:, 0] / 9 + p[:, 1] * 0.05, (p[:, 1] * 0.6 - p[:, 2]) / 9], 1), 32)

    # the steps up from the causeway, white rails
    for i in range(10):
        k.box(trim, (0.32, 0.12, 1.3), (-6.0 - i * 0.32, -0.1 - i * 0.2, 1.6))
    for dz in (0.95, 2.25):
        k.pipe(trim, [(-5.8, 0.95, dz), (-9.2, -1.05, dz)], 0.05, 4)
        k.pipe(trim, [(-5.8, 0.5, dz), (-9.2, -1.5, dz)], 0.04, 4)
        for i in range(4):
            px, py = -5.8 - i * 1.1, -i * 0.64
            k.pipe(trim, [(px, py - 0.6, dz), (px, py + 0.95, dz)], 0.05, 4)
    return [white.solid("white"), brick.solid("brick"), moss.solid("moss"), rock]


PLACES = {"nanaimo-bastion": bastion, "fisgard-light": fisgard}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Painted()
    skins = PLACES[name](k)
    node = together(name, skins + [k.node("solid", ground=False)], 4.0, 0.5)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/is", (0, 9, 0), 17, [(330, 6), (270, 4)], 1100)
    export(os.path.join(out, name + ".glb"), [node])
