"""Surrey City Hall for City Drive: long floors of pale glass under one broad roof, its concrete edge folding down to the ground at the west end and
its underside all timber; a tall glass hall through the middle, a timber box with the name by the street door, a lawn on steps down to the plaza.
  python surreyhall.py OUT surrey-hall [preview]    ( x east, z south, metres; 104 Avenue z minus, the plaza z plus )
Its plan is off OpenStreetMap, its heights off the public lidar ( y 0 is 81.5 m over the sea ); its look is off photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from arena import letters  # noqa: E402
from brickwork import bar, edge, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.geometry import tessellate_polygon  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

V = np.array
TOP, SOFFIT, LOW = 29.0, 26.9, -2.5
FLOORS = (5.0, 9.1, 13.2, 17.3, 21.4)
# The roof's edge ( its outside on the left going round ).
ROOF = [(-58.5, -27.6), (58.5, -27.4), (58.4, 17.3), (33.2, 17.3), (13.6, 13.4), (-43.1, 1.7)]


def cast(name, tone, lines=(2, 3), rough=0.9, blot=0.06):
    """Sheets of concrete or stone and the lines between them, over so many metres."""
    N = 512
    rnd = np.random.default_rng(len(name))
    y, x = np.mgrid[0:N, 0:N] / N
    t = 1 + blot * noise((N, N), 120, 90, rnd) + blot * 0.6 * noise((N, N), 20, 20, rnd) + 0.03 * noise((N, N), 2, 2, rnd)
    i, j = (x * lines[0]).astype(int), (y * lines[1]).astype(int)
    t *= rnd.uniform(1 - blot, 1 + blot, (lines[1], lines[0]))[j, i]
    for q, n in ((x, lines[0]), (y, lines[1])):
        e = np.minimum(q * n % 1, 1 - q * n % 1) / n
        t *= 1 - 0.38 * np.exp(-(e / 0.003) ** 2)
    return picture(name, rgb(tone) * t[..., None], rough)


def timber():
    """Cedar boards, 2 m of them each way, no two quite one colour."""
    N = 512
    rnd = np.random.default_rng(6)
    y, x = np.mgrid[0:N, 0:N] / N
    b = (y * 16).astype(int)
    tone = rnd.uniform(0.82, 1.16, 16)[b]
    grain = noise((N, N), 2.2, 130, rnd)
    c = rgb(0x8f5c37) * (tone * (1 + 0.1 * grain + 0.06 * noise((N, N), 60, 90, rnd)))[..., None]
    c *= (1 - 0.5 * np.exp(-(np.minimum(y * 16 % 1, 1 - y * 16 % 1) / 0.05) ** 2))[..., None]
    return picture("sh_timber", c, 0.7)


def offices(name, seed, fins):
    """Four floors, one over another, of eight sheets of glass 12 m along: clear ones, milky ones, a small window low in some, desks and lamps behind."""
    H, W = 256, 1024
    rnd = np.random.default_rng(seed)
    c = np.zeros((4 * H, W, 3))
    for i in range(4):
        y, x = np.mgrid[0:H, 0:W]
        n = x * 10 // W
        u = (x * 10 % W) / W
        g = rgb(0x8fb0aa) + (rgb(0x27383a) - rgb(0x8fb0aa)) * np.clip((y - 20) / 175, 0, 1)[..., None] ** 0.55
        g = g * (rnd.uniform(0.82, 1.18, 10)[n] * (1 + 0.16 * noise((H, W), 50, 70, rnd)))[..., None]
        row = np.exp(-((y - 48) / 4) ** 2) * (rnd.random(10) < 0.55)[n] * (np.abs(u - 0.5) < 0.38)
        g += (rgb(0xf4efd8) - g) * 0.75 * row[..., None]
        for j in range(10):
            q = rnd.random()
            if q < 0.42:
                m = (n == j) & (u > (0 if q < 0.22 else 0.5))
                g[m] = (rgb(0xbfd4cc) * (1.02 - 0.12 * y / H)[..., None] * rnd.uniform(0.9, 1.04))[m]
            elif q < 0.62:
                f = (n == j) & (np.abs(u - 0.5) < 0.42) & (np.abs(y - 176) < 26)
                rim = f & ~((np.abs(u - 0.5) < 0.36) & (np.abs(y - 176) < 21))
                g[rim] = rgb(0xdfe5e1)
        g[(u < 0.028) | (u > 0.972)] = rgb(0xdfe4df) if fins else rgb(0x5c6f6c)
        if fins:
            g[(u > 0.972)] *= 0.55
        g[(y < 5) | (y > 246)] = rgb(0x46524f)
        g[y < 16] *= 0.55
        c[i * H:(i + 1) * H] = g
    return picture(name, np.clip(c, 0, 1), 0.16)


def curtain():
    """The hall's glass, 12 m each way: big sheets on thin wires, the sky in the upper ones and the stairs dark behind."""
    N = 768
    rnd = np.random.default_rng(3)
    y, x = np.mgrid[0:N, 0:N] / N
    i, j = (x * 7).astype(int), (y * 6).astype(int)
    g = rgb(0x51707f) * (rnd.uniform(0.8, 1.2, (6, 7))[j, i] * (1 + 0.3 * noise((N, N), 200, 160, rnd)))[..., None]
    beam = (np.abs(y * 3 % 1 - 0.5) < 0.07)
    g[beam] = g[beam] * 0.62
    for q, n in ((x, 7), (y, 6)):
        e = np.abs(q * n % 1 - 0.5)
        g[e > 0.482] = rgb(0x24333b)
    return picture("sh_curtain", np.clip(g, 0, 1), 0.12)


def grass():
    rnd = np.random.default_rng(2)
    t = 1 + 0.14 * noise((256, 256), 30, 30, rnd) + 0.14 * noise((256, 256), 2, 2, rnd)
    return picture("sh_lawn", rgb(0x5d8a36) * t[..., None], 0.95)


def build(name):
    k = Kit()
    edgeing, soffit, dark = Skin(cast("sh_cast", 0xbcb7ab, (3, 1), 0.9, 0.05), 9.0), Skin(timber(), 4.0), Skin(cast("sh_basalt", 0x45484e, (6, 9), 0.6, 0.1), 7.2)
    street, square, hall = Skin(offices("sh_street", 5, False), 1.0), Skin(offices("sh_square", 8, True), 1.0), Skin(curtain(), 12.0)
    bands, white, roof = Skin(cast("sh_bands", 0xc3c0b6, (5, 1), 0.85, 0.04), 7.0), mat("sh_white", 0xdfe3df, 0.5), Skin(cast("sh_top", 0x9c9d9b, (4, 4), 0.95), 16.0)
    metal, lawn, step = Skin(cast("sh_metal", 0x8f979b, (12, 2), 0.55, 0.03), 9.0), Skin(grass(), 5.0), Skin(cast("sh_steps", 0xc9c6bd, (2, 1), 0.9), 3.0)
    clear, black, rail = Skin(cast("sh_upper", 0x33434a, (7, 1), 0.14, 0.12), 10.0), mat("sh_black", 0x26282a, 0.7), mat("sh_rail", 0x9db8b4, 0.12)

    def flat(skin, ring, y, up=True):
        pts = [Vector((p[0], p[1], 0)) for p in ring]
        for t in tessellate_polygon([pts]):
            T = [(ring[i][0], y, ring[i][1]) for i in t]
            n = np.cross(V(T[1]) - V(T[0]), V(T[2]) - V(T[0]))
            skin.poly(*(T if (n[1] > 0) == up else T[::-1]))

    def wall(skin, a, b, y0, y1, d=0.0):
        F = edge(a, b)
        h = F.long / 2
        skin.poly(F(h, y0, d), F(-h, y0, d), F(-h, y1, d), F(h, y1, d))

    def floors(skin, a, b, seed, ys=FLOORS, fins=0.0, out=0.45):
        """Glass a floor at a time, a band of concrete at each floor's edge, a glass rail along the top one; white fins too on the plaza side."""
        F, rnd = edge(a, b), np.random.default_rng(seed)
        h = F.long / 2
        for f, (y0, y1) in enumerate(zip(ys, ys[1:])):
            n = max(1, round(2 * h / 12.8))
            for i in range(n):
                q, u = int(rnd.integers(4)), int(rnd.integers(10)) / 10
                span = 2 * h / n / 12.8
                s0, s1 = -h + 2 * h * i / n, -h + 2 * h * (i + 1) / n
                sheet(skin, F, s0, s1, y0 + 0.62, y1, 0.0, u, u + round(span * 10) / 10, q / 4 + 0.003, (q + 1) / 4 - 0.003)
            if fins:
                m = round(2 * h / 2.56)
                for i in range(m + 1):
                    s = -h + 2 * h * i / m
                    bar(bands, F, s - 0.07, s + 0.07, y0 + 0.62, y1, 0.0, fins, False)
        for y in ys:
            bar(bands, F, -h - out, h + out, y, y + 0.62, -0.1, out)
        y = ys[-1] + 0.62
        k.poly(rail, F(h, y, out - 0.1), F(-h, y, out - 0.1), F(-h, y + 1.0, out - 0.1), F(h, y + 1.0, out - 0.1))
        k.poly(rail, F(-h, y, out - 0.14), F(h, y, out - 0.14), F(h, y + 1.0, out - 0.14), F(-h, y + 1.0, out - 0.14))

    # The roof: its edge, its timber underside, and the end that folds down to the ground.
    for a, b in zip(ROOF[:5], ROOF[1:]):
        wall(edgeing, a, b, SOFFIT, TOP)
    flat(roof, ROOF, TOP)
    west = [(-58.5, -27.6), (-43.1, 1.7)]
    inner = [(-56.7, -27.6), (-41.35, 1.35 + 0.72)]                      # ( The fold is a metre and a half thick. )
    wall(edgeing, ROOF[5], ROOF[0], LOW, TOP)
    under = [inner[0], (58.5, -27.4), (58.4, 17.3), (33.2, 17.3), (13.6, 13.4), inner[1]]
    flat(soffit, under, SOFFIT, False)
    F = edge(inner[0], inner[1])                                        # ( Its inner face, timber too. )
    soffit.poly(F(F.long / 2, LOW), F(-F.long / 2, LOW), F(-F.long / 2, SOFFIT), F(F.long / 2, SOFFIT))
    edgeing.poly((inner[0][0], LOW, inner[0][1]), (west[0][0], LOW, west[0][1]), (west[0][0], SOFFIT, west[0][1]), (inner[0][0], SOFFIT, inner[0][1]))
    edgeing.poly((west[1][0], LOW, west[1][1]), (inner[1][0], LOW, inner[1][1]), (inner[1][0], SOFFIT, inner[1][1]), (west[1][0], SOFFIT, west[1][1]))
    # Lamps let into the timber.
    for x in np.arange(-48, 56, 4.0):
        for z in (-25.6,):
            k.poly(white, (x - 0.16, SOFFIT - 0.03, z + 0.16), (x - 0.16, SOFFIT - 0.03, z - 0.16), (x + 0.16, SOFFIT - 0.03, z - 0.16), (x + 0.16, SOFFIT - 0.03, z + 0.16))

    # The west wing: offices to the street and to the plaza, and on each side the top floor set back in the shade.
    WN, WS = -29.0, [(14.2, 6.6), (-41.8, 0.2)]
    floors(street, (-54.2, WN), (12.6, WN), 1)
    wall(clear, (-52.0, -25.8), (14.2, -25.8), 21.9, SOFFIT)
    floors(square, WS[0], WS[1], 2, fins=0.5)
    wall(clear, (14.2, 3.6), (-42.0, -2.4), 21.9, SOFFIT)
    flat(roof, [(-54.2, WN), (14.2, WN), (14.2, 6.6), (-41.8, 0.2)], 21.9)
    flat(bands, [(-54.2, WN), (12.6, WN), (12.6, -26.5), (-53.0, -26.5)], 5.0, False)
    wall(edgeing, (-54.2, WN), (-52.6, -24.0), LOW, 21.4)
    F = edge((-52.6, -24.0), (-54.2, WN))
    edgeing.poly(F(F.long / 2, LOW), F(-F.long / 2, LOW), F(-F.long / 2, 21.4), F(F.long / 2, 21.4))
    wall(hall, (-53.0, -27.0), (12.6, -27.0), 0.4, 5.0)                  # ( Shopfront glass along the street. )
    wall(dark, (-53.0, -26.98), (12.6, -26.98), LOW, 0.42)
    for x in np.arange(-50, 12, 6.4):
        k.box(white, (0.35, 7.45, 0.35), (float(x), LOW, -28.3))

    # The east wing over its dark stone.
    E0, E1 = 32.6, 54.4
    floors(street, (E0, WN), (E1, WN), 3)
    floors(street, (E1, WN), (E1, 12.6), 4)
    floors(square, (E1, 12.6), (E0, 12.6), 5, fins=0.5)
    flat(roof, [(E0, WN), (E1, WN), (E1, 12.6), (E0, 12.6)], 21.9)
    wall(clear, (E0, -25.8), (51.6, -25.8), 21.9, SOFFIT)
    wall(clear, (51.6, -25.8), (51.6, 8.8), 21.9, SOFFIT)
    wall(clear, (51.6, 8.8), (E0, 8.8), 21.9, SOFFIT)
    flat(bands, [(E0, WN), (E1, WN), (E1, 12.6), (E0, 12.6)], 5.0, False)
    wall(clear, (E0, -28.0), (53.6, -28.0), LOW, 5.0)
    wall(clear, (53.6, -28.0), (53.6, -14.0), LOW, 5.0)
    wall(dark, (53.6, -14.0), (53.6, 11.4), LOW, 5.0)
    wall(dark, (53.6, 11.4), (E0, 11.4), LOW, 5.0)
    F = edge((53.6, 11.4), (E0, 11.4))
    for s, w, y0, y1 in ((-8.6, 0.8, 0.4, 4.2), (5.6, 1.1, 0.9, 4.4), (0.4, 2.4, 1.1, 1.8), (2.6, 0.5, 2.6, 3.3)):
        k.poly(black, F(s + w, y0, 0.04), F(s, y0, 0.04), F(s, y1, 0.04), F(s + w, y1, 0.04))
    # Timber blades up the sides of the glass hall.
    for x0, x1, z0, z1 in ((31.7, 32.6, 9.0, 13.3), (31.7, 32.6, -29.7, -23.0)):
        for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))):
            wall(soffit, a, b, 5.0 if z0 > 0 else 0.0, 22.6)
        flat(soffit, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], 22.6)

    # The glass hall right through, a storey taller than the offices.
    HN, HS = -24.4, 10.6
    wall(hall, (14.2, HN), (E0, HN), LOW, SOFFIT)
    wall(hall, (E0, HS), (14.2, HS), LOW, SOFFIT)
    wall(hall, (14.2, HS), (14.2, 3.0), LOW, SOFFIT)
    for x in np.arange(16.6, 31, 2.6):
        k.box(white, (0.14, SOFFIT - LOW - 0.1, 0.2), (float(x), LOW, HS + 0.12))
    for z, d, y in ((HS, 1, 3.8), (HN, -1, 3.4)):                        # ( A white canopy and doors. )
        k.box(white, (7.6, 0.35, 2.8), (22.6, y, z + d * 1.4))
        k.box(black, (6.4, 3.4, 0.3), (22.6, y - 3.45, z + d * 0.1))
        for x in (19.4, 21.5, 23.7, 25.8):
            k.box(white, (0.1, 3.3, 0.12), (x, y - 3.4, z + d * 0.3))
    # By the street door: a tall dark slab and the timber box with the name.
    x0, x1, z0, z1 = 12.6, 16.0, -30.2, -23.6
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x0, z1), (x0, z0))):
        wall(soffit, a, b, 4.8, 20.6)
        wall(dark, (a[0] - 0.3 * (a[0] == x1), a[1] + 0.3 * (a[1] == z0)), (b[0] - 0.3 * (b[0] == x1), b[1] + 0.3 * (b[1] == z0)), LOW, 4.82)
    flat(soffit, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], 20.6)
    flat(soffit, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], 4.8, False)
    for a, b in (((16.02, -26.4), (18.4, -26.4)), ((18.4, -26.4), (18.4, -23.8)), ((18.4, -23.8), (16.02, -23.8))):
        wall(dark, a, b, LOW, 21.8)
    flat(dark, [(16.02, -26.4), (18.4, -26.4), (18.4, -23.8), (16.02, -23.8)], 21.8)
    F = edge((x1, z0), (x1, z1))
    letters(k, black, "CITY HALL", 0.95, lambda u, v, d: F(v - 1.3, 15.4 + u, 0.05 + d))

    # The plaza side's low wing under the offices, its roof a terrace; at its corner a lawn on steps.
    T = 5.9
    A, B, C, D, E, G = (-42.6, 2.6), (13.6, 13.4), (10.3, 18.8), (-1.0, 15.3), (-6.0, 23.4), (4.2, 29.1)
    wall(edgeing, E, A, LOW, T + 0.9)
    F = edge(E, A)
    for s in np.arange(-16, 14, 5.0):                                   # ( Broad windows under the terrace. )
        sheet(hall, F, s, s + 4.4, 1.0, 4.4, 0.05, 0, 0.37, 0.1, 0.38)
    wall(hall, C, (11.0, 17.7), LOW, 3.4)
    wall(hall, B, C, 0.3, 3.6)
    wall(edgeing, B, C, 3.6, T + 0.5)
    F = edge(B, C)
    for s in (-3.0, -1.0, 1.0, 3.0):
        bar(bands, F, s - 0.08, s + 0.08, LOW, 3.6, 0.0, 0.18)
    wall(edgeing, (14.2, 13.4), B, LOW, T + 0.5)
    flat(step, [A, (14.2, 6.6), (14.2, 13.4), B, C, D, E], T)
    # Down from D-E to C-G: a strip of steps, the lawn, more steps, a planted wall on the café's side.
    P = lambda along, across, y: tuple(V((D[0], y, D[1])) * (1 - along) * (1 - across) + V((C[0], y, C[1])) * along * (1 - across) + V((E[0], y, E[1])) * (1 - along) * across + V((G[0], y, G[1])) * along * across)  # noqa: E731
    N = 9
    rise = lambda i: T - (T - 0.3) * i / N  # noqa: E731
    for i in range(N):
        y0, y1, a, b = rise(i + 1), rise(i), i / N, (i + 1) / N
        for c0, c1, skin in ((0.06, 0.22, step), (0.22, 0.74, lawn), (0.74, 0.96, step)):
            skin.poly(P(b, c1, y0), P(b, c0, y0), P(a, c0, y0), P(a, c1, y0))
            step.poly(P(a, c1, y0), P(a, c0, y0), P(a, c0, y1), P(a, c1, y1))
    for c, skin, turn in ((0.055, lawn, 1), (0.965, edgeing, -1)):       # ( The low walls either side. )
        q = [P(0, c, LOW), P(1, c, LOW), P(1, c, 1.6 if turn < 0 else T + 0.5), P(0, c, T + 0.95)]
        skin.poly(*(q if turn < 0 else q[::-1]))
        w = 0.05 * turn
        r = [P(0, c - w, LOW), P(1, c - w, LOW), P(1, c - w, 1.6 if turn < 0 else T + 0.5), P(0, c - w, T + 0.95)]
        edgeing.poly(*(r[::-1] if turn < 0 else r))
        s = [q[3], q[2], r[2], r[3]]
        edgeing.poly(*(s if turn > 0 else s[::-1]))
        s = [q[1], r[1], r[2], q[2]]
        edgeing.poly(*(s if turn > 0 else s[::-1]))

    # What stands on the roof.
    for ring, y0, y1 in (([(-41.5, -21.3), (54.2, -21.3), (54.2, -0.6), (32.6, -0.6), (32.6, -5.6), (-34.6, -5.6)], TOP, 32.9),
                         ([(-34.0, -5.58), (32.4, -5.58), (32.4, -0.58), (54.0, -0.58), (54.0, 12.0), (32.6, 12.0), (15.4, 9.4), (-33.0, -1.0)], TOP, 30.3)):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            wall(metal, a, b, y0, y1)
        flat(roof, ring, y1)
    for i, x in enumerate((-30, -18, -7, 6, 20, 38, 47)):
        k.box(white, (4.6, 1.3, 3.0), (x, 32.9, -13.5 + 2.4 * (i % 2)))
    skins = (edgeing, soffit, dark, street, square, hall, bands, roof, metal, lawn, step, clear)
    o = join([s.solid("sh-%d" % i) for i, s in enumerate(skins)] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 11, 0), 84, ((150, 5), (42, 5), (315, 8), (170, 40)), 900)
