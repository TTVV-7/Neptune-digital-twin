"""Surrey's Central City for City Drive: the green glass tower shaped like a leaf, with a sail of glass climbing to its north tip and a blade of roof out
over it; the curved white-roofed hall at its foot, the grey offices to the west, and the long galleria south under a vault with glass along its crown.
  python centralcity.py OUT surrey-tower [preview]    ( x east, z south, metres; the plaza z minus, King George z plus )
Its plan is off OpenStreetMap, its heights off the public lidar ( y 0 is 82 m over the sea ); its look is off photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from arena import letters  # noqa: E402
from brickwork import bar, edge  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.geometry import tessellate_polygon  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

V = np.array
LOW, FLOOR = -1.5, 3.92
# The tower, clockwise from its north tip: down the east side, round the south end, and back up the long west side.
TIP, NOTCH = (17.4, -40.2), (14.6, -33.0)
EAST = [(20.4, -30.4), (21.0, -21.5), (17.5, -9.5)]
MIDDLE = [(17.5, -9.5), (8.4, 14.0)]
ROUND = [(7.6, 17.0), (4.6, 22.6), (0.0, 27.0), (-6.0, 30.6), (-12.0, 32.4), (-17.4, 31.6), (-21.6, 27.6), (-23.6, 21.0), (-23.9, 12.0), (-22.6, 3.0),
         (-19.6, -5.0), (-15.6, -12.6), (-10.6, -20.0), (-4.6, -27.0), (2.8, -33.2), (10.6, -37.6), TIP]
SHAFT, HEAD = 98.0, 102.2
OFFICES = [(-23.6, -57.4), (-19.5, -57.0), (-7.7, -50.9), (7.5, -43.2), (5.2, -39.2), (8.0, -30.0), (0.0, -12.0), (-10.0, 8.0), (-12.0, 18.0), (-14.0, 28.0), (-22.4, 45.9),
           (-25.5, 44.1), (-40.2, 35.9), (-52.6, 30.2), (-63.5, 23.5), (-87.6, 9.8), (-76.0, -4.7), (-44.1, -40.4), (-35.3, -48.5), (-30.0, -54.6), (-27.0, -56.8)]
HALL = [(-22.4, 45.9), (-14.0, 28.0), (0.0, 16.0), (8.0, 2.0), (15.0, -18.0), (20.6, -24.0), (31.9, -17.3), (31.7, -5.2), (32.6, 8.2), (34.3, 16.2), (37.7, 24.5), (42.6, 29.8), (49.5, 33.8),
        (58.1, 35.2), (71.5, 35.4), (75.4, 39.1), (82.4, 47.4), (76.5, 51.0), (63.0, 56.0), (48.8, 59.8), (36.9, 61.3), (25.1, 62.6), (12.0, 63.0), (3.2, 62.2), (-5.6, 60.4), (-14.7, 59.5)]
CANOPY = [(21.5, -26.9), (33.9, -20.5), (33.5, -5.3), (34.8, 7.6), (38.7, 17.5), (44.5, 24.9), (55.2, 27.7), (65.9, 28.0), (80.5, 25.4)]
GALLERIA = [(25.1, 62.6), (36.9, 61.3), (48.8, 59.8), (63.0, 56.0), (76.5, 51.0), (77.5, 60.5), (80.8, 102.0), (81.5, 113.6), (80.9, 120.7), (79.6, 128.2), (77.3, 139.1), (68.9, 166.5),
            (56.6, 143.3), (31.1, 189.8), (21.4, 157.4), (20.0, 151.5), (19.2, 145.8), (19.0, 139.6), (19.0, 133.4), (19.3, 127.6)]
WING, ROOF = 24.7, 31.4


def glass(name, seed, tone, frame, bay, lines, windows, blinds=0.12, up=4):
    """Four floors of curtain wall, 12 m along: its sheets, its white floor lines, and the windows in it as darker panes."""
    H, W = 192, 768
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    out = []
    for f in range(up):
        n, u = x * bay // W, (x * bay % W) / W
        v = y / H
        g = rgb(tone) * (rnd.uniform(0.88, 1.12, bay)[n] * (1 + 0.1 * noise((H, W), 60, 90, rnd)))[..., None]
        pane = (np.abs(u - 0.5) < windows[0]) & (v > windows[1]) & (v < windows[2])
        deep = rgb(0x74a8a4) + (rgb(0x1f373b) - rgb(0x74a8a4)) * np.clip((v - windows[1]) / 0.45, 0, 1)[..., None] ** 0.6
        deep = deep * rnd.uniform(0.75, 1.3, bay)[n][..., None]
        g[pane] = deep[pane]
        for j in range(bay):
            q = rnd.random()
            if q < blinds:
                g[pane & (n == j) & (v < rnd.uniform(0.45, 0.85))] = rgb(0xa9c9bd) * rnd.uniform(0.8, 1.0)
            elif q < blinds + 0.1:
                g[pane & (n == j) & (np.abs(v - windows[1] - 0.1) < 0.02)] = rgb(0xf3ecc9)
        g[(u < 0.03) | (u > 0.97)] = rgb(frame)
        g[(np.abs(v - windows[1]) < 0.014) | (np.abs(v - windows[2]) < 0.014)] = rgb(frame) * 0.95
        if lines:
            g[v > 0.93] = rgb(0xe6eeea)
            g[(v > 0.90) & (v < 0.93)] *= 0.5
        else:
            g[(v < 0.02) | (v > 0.98)] = rgb(frame)
        out.append(g)
    return picture(name, np.clip(np.concatenate(out), 0, 1), 0.14)


def ribbon():
    """Two floors of the low buildings, 12 m along: grey metal sheets and a long strip of green glass in each."""
    N = 512
    rnd = np.random.default_rng(12)
    y, x = np.mgrid[0:N, 0:N] / N
    f, v = (y * 2).astype(int), y * 2 % 1
    j = (x * 4).astype(int)
    g = rgb(0x9aa1a7) * (rnd.uniform(0.9, 1.08, (2, 4))[f, j] * (1 + 0.05 * noise((N, N), 30, 120, rnd)))[..., None]
    g[(np.minimum(x * 4 % 1, 1 - x * 4 % 1) < 0.012) | (np.abs(v - 0.8) < 0.006) | (v < 0.012)] *= 0.55
    w = (v > 0.15) & (v < 0.66)
    i = (x * 10).astype(int)
    deep = rgb(0x7fb0a4) + (rgb(0x1a2f31) - rgb(0x7fb0a4)) * np.clip((v - 0.2) / 0.3, 0, 1)[..., None] ** 0.7
    deep = deep * rnd.uniform(0.75, 1.25, (2, 10))[f, i][..., None]
    g[w] = deep[w]
    g[w & (np.minimum(x * 10 % 1, 1 - x * 10 % 1) < 0.03)] = rgb(0x9fb4ae)
    g[w & (v < 0.18)] *= 0.4
    g[(v > 0.66) & (v < 0.685)] = rgb(0xb9bfc2)
    return picture("cc_ribbon", np.clip(g, 0, 1), 0.4)


def sheets(name, tone, across, up, rough=0.7, blot=0.05):
    N = 256
    rnd = np.random.default_rng(len(name) + across)
    y, x = np.mgrid[0:N, 0:N] / N
    t = 1 + blot * noise((N, N), 50, 40, rnd) + 0.02 * noise((N, N), 2, 2, rnd)
    for q, n in ((x, across), (y, up)):
        t[np.minimum(q * n % 1, 1 - q * n % 1) / n < 0.005] *= 0.68
    return picture(name, np.clip(rgb(tone) * t[..., None], 0, 1), rough)


def lattice(name, tone, bars, nx, ny):
    """Clear glass on light bars, and the thinner ones across it."""
    N = 384
    rnd = np.random.default_rng(nx)
    y, x = np.mgrid[0:N, 0:N] / N
    g = rgb(tone) * (rnd.uniform(0.82, 1.18, (ny, nx))[(y * ny).astype(int), (x * nx).astype(int)] * (1 + 0.15 * noise((N, N), 90, 90, rnd)))[..., None]
    g[(np.minimum(x * nx % 1, 1 - x * nx % 1) < 0.045) | (np.minimum(y * ny % 1, 1 - y * ny % 1) < 0.045)] = rgb(bars)
    return picture(name, np.clip(g, 0, 1), 0.15)


def build(name):
    k = Kit()
    banded = Skin(glass("cc_banded", 3, 0x63b5a8, 0x8ccabd, 9, True, (0.47, 0.12, 0.72), 0.2), 12.0)
    grid = Skin(glass("cc_grid", 5, 0x94d6c7, 0xcbebe2, 8, False, (0.27, 0.22, 0.74), 0.3), 12.0)
    squares = Skin(glass("cc_squares", 7, 0x78c6b7, 0xb2dccf, 7, False, (0.31, 0.2, 0.78), 0.05), 12.0)
    low, white, top = Skin(ribbon(), 1.0), Skin(sheets("cc_white", 0xdcdedb, 4, 4, 0.6), 12.0), Skin(sheets("cc_top", 0x8d9091, 3, 3, 0.95, 0.09), 15.0)
    sail, crown = Skin(lattice("cc_sail", 0x8fc4ba, 0xd4e4de, 5, 5), 8.0), Skin(lattice("cc_crown", 0x6f9fa2, 0xe3e8e6, 4, 4), 8.0)
    front = Skin(lattice("cc_front", 0x4d6f74, 0xb58a58, 4, 3), 12.0)
    clay = Skin(sheets("cc_clay", 0xb3a691, 6, 3, 0.9), 12.0)
    dark, pale, sign = mat("cc_dark", 0x1d2526, 0.35, 0.2), mat("cc_pale", 0xe9ebe8, 0.5), mat("cc_sign", 0x24282b, 0.6)

    def flat(skin, ring, y, up=True):
        for t in tessellate_polygon([[Vector((p[0], p[1], 0)) for p in ring]]):
            T = [(ring[i][0], y, ring[i][1]) for i in t]
            n = np.cross(V(T[1]) - V(T[0]), V(T[2]) - V(T[0]))
            skin.poly(*(T if (n[1] > 0) == up else T[::-1]))

    def run(skin, line, y0, y1, wide, tall, out=0.0, u=0.0, v0=0.0, back=False):
        """A wall along a line, its picture carried round the bends; y0 and y1 may be a height at each point."""
        H0, H1 = ([y] * len(line) if np.isscalar(y) else y for y in (y0, y1))
        for i, (a, b) in enumerate(zip(line, line[1:])):
            F = edge(a, b)
            h, e = F.long / 2, u + F.long / wide
            f = len(skin.pts)
            skin.pts += [F(-h, H0[i], out), F(h, H0[i + 1], out), F(h, H1[i + 1], out), F(-h, H1[i], out)]
            skin.at += [(-u, v0 + H0[i] / tall), (-e, v0 + H0[i + 1] / tall), (-e, v0 + H1[i + 1] / tall), (-u, v0 + H1[i] / tall)]
            skin.faces.append((f, f + 1, f + 2, f + 3) if back else (f + 3, f + 2, f + 1, f))
            u = e

    # The shaft.
    T4 = FLOOR * 4
    run(squares, [TIP, NOTCH] + EAST, 0.0, SHAFT, 12.0, T4)
    run(grid, MIDDLE, 0.0, SHAFT, 12.0, T4)
    run(banded, [MIDDLE[1]] + ROUND, 0.0, SHAFT, 13.0, T4)
    whole = [TIP, NOTCH] + EAST + [MIDDLE[1]] + ROUND[:-1]
    flat(top, whole, SHAFT)
    for y in np.arange(FLOOR * 6, SHAFT, FLOOR):                       # ( Its floor lines stand out a little along the curve. )
        for a, b in zip([MIDDLE[1]] + ROUND, ROUND):
            F = edge(a, b)
            h = F.long / 2
            k.poly(pale, F(h, y - 0.02, 0.16), F(-h, y - 0.02, 0.16), F(-h, y + 0.2, 0.16), F(h, y + 0.2, 0.16))
            k.poly(pale, F(h, y + 0.2, 0.16), F(-h, y + 0.2, 0.16), F(-h, y + 0.2, 0), F(h, y + 0.2, 0))
            k.poly(pale, F(-h, y - 0.02, 0.16), F(h, y - 0.02, 0.16), F(h, y - 0.02, 0), F(-h, y - 0.02, 0))
    F = edge(*MIDDLE)
    H = F.long / 2
    seam = Skin(dark, 1.0)
    for s0, s1 in ((-H - 0.8, -H + 0.7), (H - 0.7, H + 0.9)):
        bar(seam, F, s0, s1, LOW, SHAFT, -0.6, 0.55, False)
    bar(seam, F, -1.1, 1.1, 24.0, SHAFT, -0.1, 0.12, False)
    for y in np.arange(FLOOR * 7, SHAFT - 2, FLOOR):
        k.poly(pale, F(1.1, y - 0.2, 0.15), F(-1.1, y - 0.2, 0.15), F(-1.1, y + 0.45, 0.15), F(1.1, y + 0.45, 0.15))
    # The storey set back over it, its glass rising along the west side into a sail.
    head = [NOTCH, (12.4, -20.0), (15.6, -8.6), (7.6, 13.4), (4.0, 17.6), (-22.9, 17.6), (-23.4, 12.0), (-22.2, 3.0), (-19.2, -5.0), (-15.2, -12.6), (-10.2, -20.0), (-4.3, -26.8), (3.0, -32.8), (10.7, -37.2), (16.4, -39.6)]
    run(banded, head[:6], SHAFT, HEAD, 13.0, T4)
    flat(top, head, HEAD)
    west = ROUND[8:]
    high = [HEAD, 102.4, 102.9, 103.8, 105.0, 106.4, 108.0, 109.8, 111.8]
    run(sail, west, SHAFT, high, 8.0, 8.0, 0.02)
    run(sail, west, SHAFT, high, 8.0, 8.0, -0.25, back=True)
    east = [TIP, NOTCH, (12.4, -20.0)]
    run(sail, east, SHAFT, [111.8, 109.0, 104.4], 8.0, 8.0, 0.02)
    run(sail, east, SHAFT, [111.8, 109.0, 104.4], 8.0, 8.0, -0.25, back=True)
    for line, tops in ((west, high), (east, [111.8, 109.0, 104.4])):
        k.pipe(pale, [(x, y, z) for (x, z), y in zip(line, tops)], 0.22, 5)
    # The blades of roof reaching out over the tip.
    for a, b, wide, y0, y1, bow in (((3.0, -13.0), (22.6, -51.5), 6.5, 106.0, 114.6, 2.2), ((10.5, -28.0), (20.6, -47.5), 4.2, 109.0, 110.9, 0.3)):
        a, b = V(a), V(b)
        t = (b - a) / np.linalg.norm(b - a)
        n, rows, under = V((-t[1], t[0])), [], []
        for i in range(9):
            q = i / 8
            c, w = a + (b - a) * q, wide / 2 * (0.35 + 1.3 * q - 1.35 * q ** 2.6)
            y = y0 + (y1 - y0) * q + bow * math.sin(math.pi * q)
            rows.append([(c[0] - n[0] * w, y, c[1] - n[1] * w), (c[0], y + 0.35, c[1]), (c[0] + n[0] * w, y, c[1] + n[1] * w)])
            under.append([(c[0] + n[0] * w, y, c[1] + n[1] * w), (c[0], y - 0.35, c[1]), (c[0] - n[0] * w, y, c[1] - n[1] * w)])
        k.grid(pale, rows)
        k.grid(pale, under)
        k.grid(pale, [r[::-1] for r in rows])
    for x, z, y in ((5.2, -17.4, 108.8), (9.4, -25.4, 111.2), (14.6, -35.4, 113.3)):
        k.pipe(pale, [(x, HEAD - 0.2, z), (x, y, z)], 0.2, 6)
    # The dark sign along the top of the east side, and what stands on the roof.
    bar(seam, F, -H - 3.0, H + 11.5, 96.6, 102.9, -1.4, 1.2)
    letters(k, pale, "CENTRAL CITY", 2.5, lambda u, v, d: F(0.0 - u, 98.4 + v, 1.22 + d))
    for x, z, r, y in ((0.5, 0.5, 5.6, 105.2), (-6.0, 4.5, 5.0, 104.8), (5.5, -5.0, 4.4, 105.0)):
        k.turned(sign, [(r, HEAD - 0.1), (r, y), (r - 0.4, y + 0.2), (0, y + 0.2)], 20, at=(x, 0, z))
    k.box(sign, (12, 1.8, 7), (-12, SHAFT, 24.4))

    # The offices to the west: five floors of grey and green, a pale coping, two drums on the roof.
    street = OFFICES[10:] + OFFICES[:5]
    run(low, street, LOW, WING, 12.0, 9.8, v0=0.0)
    flat(top, OFFICES, WING - 0.5)
    run(white, street, WING - 0.5, WING + 0.3, 12.0, 12.0, 0.14)
    run(white, street, WING - 0.5, WING + 0.3, 12.0, 12.0, -0.3, back=True)
    for a, b in zip(street, street[1:]):
        F1 = edge(a, b)
        white.poly(F1(F1.long / 2, WING + 0.3, 0.14), F1(-F1.long / 2, WING + 0.3, 0.14), F1(-F1.long / 2, WING + 0.3, -0.3), F1(F1.long / 2, WING + 0.3, -0.3))
    for x, z, a in ((-27.0, -34.0, 25), (-61.0, -1.0, 25)):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        rim = [(x + c * 7.6 * math.cos(q) - s * 10.2 * math.sin(q), z + s * 7.6 * math.cos(q) + c * 10.2 * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 25)]
        run(clay, rim, WING - 0.5, 29.4, 12.0, 12.0)
        flat(white, rim[:-1], 29.4)
    # The curved hall: tall glass on timber along the plaza, and a white roof reaching past it all round.
    curve = HALL[5:17]
    run(front, curve, LOW, ROOF - 1.0, 12.0, 11.0)
    run(low, HALL[23:] + [HALL[0]], LOW, ROOF - 1.0, 12.0, 9.8)
    run(front, HALL[16:19], LOW, ROOF - 1.0, 12.0, 11.0)
    run(low, HALL[20:24], 8.0, ROOF - 1.0, 12.0, 9.8)
    eave = []
    for i in range(len(HALL)):
        a, b, c = V(HALL[i - 1]), V(HALL[i]), V(HALL[(i + 1) % len(HALL)])
        t0, t1 = (b - a) / np.linalg.norm(b - a), (c - b) / np.linalg.norm(c - b)
        n0, n1 = V((t0[1], -t0[0])), V((t1[1], -t1[0]))
        m = (n0 + n1) / max(0.5, 1 + n0 @ n1)
        eave.append(tuple(b + m * (0.0 if 1 <= i <= 4 else 1.6)))
    flat(white, eave, ROOF)
    flat(white, eave, ROOF - 0.9, False)
    run(white, eave[4:] + eave[:2], ROOF - 0.9, ROOF, 12.0, 12.0)
    k.turned(pale, [(3.0, ROOF - 0.1), (3.0, ROOF + 1.4), (0, ROOF + 2.2)], 20, at=(16.0, 0, 41.0))
    # The lower glass canopy that follows the curve, on slim posts.
    inner = [(22.4, -22.0), (31.9, -17.3), (31.7, -5.2), (32.6, 8.2), (34.3, 16.2), (37.7, 24.5), (42.6, 29.8), (49.5, 33.8), (58.1, 35.2), (71.5, 35.4)]
    far = [tuple(p) for p in CANOPY]
    out_ = [far[0], far[1], far[2], far[3], far[4], (40.6, 20.9), far[5], far[6], far[7], far[8]]
    for i in range(len(inner) - 1):
        a, b, c, d = inner[i], inner[i + 1], out_[i + 1], out_[i]
        P = [(a[0], 15.0, a[1]), (b[0], 15.0, b[1]), (c[0], 15.9, c[1]), (d[0], 15.9, d[1])]
        crown.poly(*P[::-1])
        crown.poly(*P)
        k.pipe(pale, [P[3], P[2]], 0.16, 5)
        k.pipe(pale, [P[0], P[3]], 0.11, 4)
        if i:
            k.pipe(pale, [(d[0] * 0.8 + a[0] * 0.2, LOW, d[1] * 0.8 + a[1] * 0.2), (d[0] * 0.8 + a[0] * 0.2, 15.6, d[1] * 0.8 + a[1] * 0.2)], 0.2, 6)

    # The galleria: two leaves of offices with a vault between them, glass along its crown.
    side = GALLERIA[4:] + GALLERIA[:1]
    run(low, side, LOW, WING, 12.0, 9.8)
    flat(top, GALLERIA, WING - 0.5)
    run(white, side, WING - 0.5, WING + 0.3, 12.0, 12.0, 0.14)
    run(white, side, WING - 0.5, WING + 0.3, 12.0, 12.0, -0.3, back=True)
    Z = [57.0, 66.0, 78.0, 90.0, 102.0, 114.0, 126.0, 138.0, 147.0, 158.0, 170.0]
    left = [32.0, 33.0, 36.5, 38.0, 38.5, 38.5, 38.0, 37.5, 37.0, 36.0, 34.5]
    right = [74.0, 73.0, 69.5, 65.5, 64.5, 63.5, 61.5, 58.0, 54.5, 48.5, 42.0]
    peak = [28.4, 29.4, 30.2, 31.0, 31.8, 32.6, 33.0, 33.0, 32.2, 30.6, 28.4]
    ridge = [57.0, 56.0, 54.5, 53.0, 51.6, 50.0, 47.8, 45.8, 44.0, 41.6, 38.2]

    def arch(i, q):
        """A point over the vault, q from -1 at its west foot to 1 at its east."""
        x = ridge[i] + (ridge[i] - left[i] if q < 0 else right[i] - ridge[i]) * q
        foot = 26.4
        return (x, foot + (peak[i] - foot) * (1 - abs(q) ** 1.7), Z[i])

    steps = [-1, -0.8, -0.58, -0.34, -0.1, 0.1, 0.34, 0.58, 0.8, 1]
    for i in range(len(Z) - 1):
        for p, q in zip(steps, steps[1:]):
            skin = crown if abs(p + q) / 2 < 0.45 else white
            skin.poly(arch(i, p), arch(i + 1, p), arch(i + 1, q), arch(i, q))
        for q in (-1, 1):
            a, b = arch(i, q), arch(i + 1, q)
            f = [(a[0], WING - 0.5, a[2]), (b[0], WING - 0.5, b[2]), b, a]
            sail.poly(*(f if q < 0 else f[::-1]))
            lip = [a, b, (b[0] + q * 1.2, b[1], b[2]), (a[0] + q * 1.2, a[1], a[2])]
            white.poly(*(lip if q > 0 else lip[::-1])[::-1])
            white.poly(*[(x, y - 0.12, z) for x, y, z in (lip if q > 0 else lip[::-1])])
    for i in range(len(Z)):
        k.pipe(pale, [arch(i, q) for q in steps], 0.22, 5)
    end = [arch(len(Z) - 1, q) for q in steps]
    for a, b in zip(end, end[1:]):
        sail.poly((b[0], WING - 0.5, b[2]), b, a, (a[0], WING - 0.5, a[2]))
    skins = (banded, grid, squares, low, white, top, sail, crown, front, clay, seam)
    o = join([s.solid("cc-%d" % i) for i, s in enumerate(skins)] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 40, 40), 150, ((135, 10), (20, 5), (300, 15), (150, 45)), 900)
