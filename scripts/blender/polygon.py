"""The Polygon Gallery, North Vancouver, for City Drive: a long box of slanting bright ribs held up over a hall of glass at the foot of Lonsdale Avenue,
one broad window to the harbour, and a saw-toothed roof turned to the north for its light.
  python polygon.py OUT polygon-gallery [preview]    ( x south-east along the shore, z south-west to the harbour; y 0 the square's paving )
Its plan is OpenStreetMap's, its heights the public lidar's; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from arena import letters  # noqa: E402
from brickwork import bar, edge, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

W, E, S = -18.1, 20.5, 22.7                                    # its west, its east, its front to the water
NW, NE = -9.4, -14.6                                           # the back runs askew
LIFT, DECK, MID = 4.7, 10.5, 12.0
back = lambda x: NW + (NE - NW) * (x - W) / (E - W)  # noqa: E731


def build(name):
    k = Painted()
    rnd = np.random.default_rng(43)

    def ribs(tag, lean, colour=0xc9cac4):
        """Bright metal in narrow slanting ribs, a seam between sheets."""
        y, x = np.mgrid[0:512, 0:512]
        u = (x + lean * y) % 32
        c = np.ones((512, 512, 3)) * rgb(colour) * (1 + 0.05 * noise((512, 512), 60, 60, rnd))[..., None]
        c[u < 8] *= 0.76
        c[(u >= 8) & (u < 12)] *= 0.85
        c[(u >= 22) & (u < 28)] *= 1.12
        c[((x + lean * y) % 256) < 3] *= 0.7
        return Skin(picture(tag, np.clip(c, 0, 1), 0.42), 5.6)

    left, right = ribs("pol_left", 1), ribs("pol_right", -1)
    y, x = np.mgrid[0:256, 0:256]
    c = np.ones((256, 256, 3)) * rgb(0xb6bbbb) * (1 + 0.05 * noise((256, 256), 40, 40, rnd))[..., None]
    c[x % 32 < 4] *= 0.68
    c[(x % 32 >= 4) & (x % 32 < 7)] *= 1.13
    seam = Skin(picture("pol_roof", np.clip(c, 0, 1), 0.45), 4.0)
    flat = Skin(picture("pol_flat", np.clip(np.ones((64, 64, 3)) * rgb(0xaeb0ac) * (1 + 0.07 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.9), 8.0)

    def hall():
        """The glass below: tall sheets, people's height of furniture and pale walls far inside, the ceiling's lamps."""
        y, x = np.mgrid[0:256, 0:1024]
        g = rgb(0x56676c) + (rgb(0x8fa3a8) - rgb(0x56676c)) * (y / 256)[..., None]
        for i in range(16):
            a = slice(i * 64, i * 64 + 64)
            g[:, a] *= rnd.uniform(0.82, 1.2)
            if i % 3 == 1:
                g[70:215, a] = rgb(0xb7b4a8) * rnd.uniform(0.75, 0.95)
            if i % 4 == 2:
                g[165:225, i * 64 + 14:i * 64 + 50] = rgb(0x6d6258)
        for i in range(24):
            px, py = int(rnd.integers(8, 1010)), int(rnd.integers(18, 52))
            g[py:py + 4, px:px + 9] = rgb(0xfff1cf)
        g[(x % 64 < 4) | (y > 250) | (y < 6)] = rgb(0x3b4144)
        return Skin(picture("pol_hall", np.clip(g, 0, 1), 0.2), 1.0)

    def view():
        """The long window: dark glass with the sky and the far shore in it."""
        y, x = np.mgrid[0:128, 0:1024]
        g = rgb(0x7e98a8) + (rgb(0x3f5260) - rgb(0x7e98a8)) * (y / 128)[..., None]
        shore = 62 + 16 * noise((1, 1024), 1, 9, rnd)[0]
        g[y > shore[None, :]] = rgb(0x27323a)
        g[y > 96] = rgb(0x3f5966)
        for i in range(10):
            g[:, i * 102:i * 102 + 102] *= rnd.uniform(0.9, 1.1)
        g[(x % 102 < 5) | (y < 5) | (y > 122) | (np.abs(y - 100) < 2)] = rgb(0x22282b)
        return Skin(picture("pol_view", np.clip(g, 0, 1), 0.16), 1.0)

    low, wide = hall(), view()
    steel, dark, white, soffit = mat("pol_steel", 0xb9bcba, 0.4), mat("pol_dark", 0x24292b, 0.5), mat("pol_white", 0xf6f6f2, 0.5), mat("pol_soffit", 0xd9d7cf, 0.8)
    lamp, clear = mat("pol_lamp", 0xfff0cc, 0.5), mat("pol_clear", 0x5e7681, 0.2)

    A, B, C, D = (W, NW), (E, NE), (E, S), (W, S)
    north, east, south, west = edge(A, B), edge(B, C), edge(C, D), edge(D, A)

    def clad(F, y0, y1, cuts, skins, holes=()):
        """A ribbed wall in lengths that lean by turns, left open where a window is let in."""
        h = F.long / 2
        marks = [-h] + list(cuts) + [h]
        for i, (a, b) in enumerate(zip(marks, marks[1:])):
            skin = skins[i % len(skins)]
            hole = next((q for q in holes if q[0] < b and q[1] > a), None)
            if not hole:
                skin.poly(F(b, y0), F(a, y0), F(a, y1), F(b, y1))
                continue
            s0, s1, w0, w1 = max(hole[0], a), min(hole[1], b), hole[2], hole[3]
            skin.poly(F(b, y0), F(a, y0), F(a, w0), F(b, w0))
            skin.poly(F(b, w1), F(a, w1), F(a, y1), F(b, y1))
            if s0 > a:
                skin.poly(F(s0, w0), F(a, w0), F(a, w1), F(s0, w1))
            if s1 < b:
                skin.poly(F(b, w0), F(s1, w0), F(s1, w1), F(b, w1))
        for s0, s1, w0, w1 in holes:                           # the window's reveal and its glass set back
            sheet(wide, F, s0, s1, w0, w1, -0.45, 0, (s1 - s0) / 26.0, 0, 1)
            for p in ([(s0, w0, 0), (s1, w0, 0), (s1, w0, -0.45), (s0, w0, -0.45)], [(s0, w1, -0.45), (s1, w1, -0.45), (s1, w1, 0), (s0, w1, 0)], [(s0, w0, -0.45), (s0, w1, -0.45), (s0, w1, 0), (s0, w0, 0)], [(s1, w0, 0), (s1, w1, 0), (s1, w1, -0.45), (s1, w0, -0.45)]):
                k.poly(dark, *[F(*q) for q in p][::-1])

    # south's s runs from the east end ( minus ) to the west ( plus )
    hs, he = south.long / 2, east.long / 2
    clad(south, LIFT, DECK, (-hs + 9.6, 4.0, 11.6), (left, right), [(-hs + 0.55, 6.6, 6.0, 9.0)])
    clad(east, LIFT, DECK, (-6, 8.5), (right, left), [(he - 9.5, he - 0.55, 6.0, 9.0)])
    clad(west, LIFT, DECK, (-3.2,), (left, right), [(-12.5, -1.8, 7.5, 8.2)])
    clad(west, 0 - 0.6, LIFT, (4.5,), (right, left))
    clad(north, -0.6, DECK + 1.6, (-7, 6), (right, left))
    # underneath: a pale ceiling with lamps, the hall of glass standing back from the front, round posts at the corners
    k.poly(soffit, (W, LIFT, S), (W, LIFT, NW), (E, LIFT, NE), (E, LIFT, S))
    gx0, gx1, gz = W + 0.02, E - 4.2, S - 4.4
    F = edge((gx1, gz), (gx0, gz))
    sheet(low, F, -F.long / 2, F.long / 2, -0.4, LIFT, 0, 0, 1.0, 0, 1)
    F = edge((gx1, NE + 2.5), (gx1, gz))
    sheet(low, F, -F.long / 2, F.long / 2, -0.4, LIFT, 0, 0, 0.9, 0, 1)
    for px, pz in ((E - 1.4, S - 1.4), (E - 1.4, S - 12.5), (E - 1.4, S - 24), (6.8, S - 1.4), (-5.6, S - 1.4)):
        k.turned(steel, [(0.27, -0.6), (0.27, LIFT)], 12, (px, 0, pz))
    for i in range(11):
        for j in range(2):
            k.box(lamp, (0.9, 0.05, 0.12), (W + 2.5 + i * 3.4, LIFT - 0.07, S - 1.2 - j * 2.0))
    F = edge((gx1, gz), (gx0, gz))                             # the doors
    for s in (-3.0, -0.9, 1.2):
        bar(Plain(k, dark), F, s - 0.05, s + 0.05, 0, 2.5, 0, 0.1, False)
    bar(Plain(k, dark), F, -3.05, 1.25, 2.5, 2.66, 0, 0.16)

    # ---- the roofs: a low deck to the front and west, a middle one, and the teeth
    def lid(skin, pts, y):
        skin.poly(*[(x, y, z) for x, z in pts])

    def wall_up(a, b, y0, y1, skin):
        F = edge(a, b)
        skin.poly(F(F.long / 2, y0), F(-F.long / 2, y0), F(-F.long / 2, y1), F(F.long / 2, y1))

    x0, xm, end = -9.6, -4.2, 15.4                             # where the teeth begin, where they begin farther back, where they come down to the front
    lid(flat, [(W, 2.2), (W, S), (E, S), (E, 2.2)], DECK - 0.35)
    lid(flat, [(W, NW), (W, 2.2), (xm + 0.5, 2.2), (xm + 0.5, back(xm))], MID)
    wall_up((xm, 2.2), (W + 0.3, 2.2), DECK - 0.4, MID, left)
    wall_up((W + 0.36, 2.2), (W + 0.36, NW), DECK - 0.4, MID, right)
    tilt = 0.19                                                # the ridges lie a little askew
    line = lambda c, x: c - tilt * x  # noqa: E731
    ridges = [-9.0, -3.9, 1.2, 6.3, 11.4]                       # where each crosses x 0
    PEAK, DIP = 14.25, 12.75
    for i, c in enumerate(ridges):
        a = W + 0.3 if i == 0 else xm if c < 3 else x0
        b = E - 0.25
        nxt = ridges[i + 1] if i + 1 < len(ridges) else None
        z0a, z0b = line(c, a), line(c, b)
        if i == 0:
            z0a, z0b = back(a) + 0.35, back(b) + 0.35
        z1a, z1b = (line(nxt, a), line(nxt, b)) if nxt is not None else (end + 0.8, end - 2.2)
        y1 = DIP if nxt is not None else DECK - 0.35
        seam.poly((a, PEAK, z0a), (a, y1, z1a), (b, y1, z1b), (b, PEAK, z0b))
        foot = DECK if i == 0 else DIP
        low_ = DECK - 0.4
        F = edge((a, z0a), (b, z0b))                           # north lights: a strip of glass up the tooth's back
        h = F.long / 2
        left.poly(F(h, low_, 0), F(-h, low_, 0), F(-h, foot + 0.35, 0), F(h, foot + 0.35, 0))
        k.poly(clear, F(h, foot + 0.35, -0.02), F(-h, foot + 0.35, -0.02), F(-h, PEAK, -0.02), F(h, PEAK, -0.02))
        n = 16
        for j in range(n + 1):
            s = -h + 2 * h * j / n
            k.poly(steel, F(s + 0.05, foot + 0.35, 0.05), F(s - 0.05, foot + 0.35, 0.05), F(s - 0.05, PEAK, 0.05), F(s + 0.05, PEAK, 0.05))
        base = DECK - 0.4
        for x, turn in ((a, 1), (b, -1)):                      # the tooth's two ends
            za, zb = (z0a, z1a) if turn > 0 else (z0b, z1b)
            pts = [(x, base, za), (x, base, zb), (x, y1, zb), (x, PEAK, za)]
            (right if i % 2 else left).poly(*(pts if turn > 0 else pts[::-1]))
        k.pipe(steel, [(a, PEAK + 0.03, z0a), (b, PEAK + 0.03, z0b)], 0.09, 5)
    for F, y in ((south, DECK), (east, DECK), (west, DECK)):   # the coping
        bar(Plain(k, steel), F, -F.long / 2, F.long / 2, y, y + 0.12, -0.4, 0.05)

    F = south                                                  # its name in white along the edge of the roof
    letters(k, white, "THE POLYGON", 1.05, lambda a, h, o: F(-a - 9.6, DECK + 0.45 + h, -0.12 + o * 0.12))
    # a bench of timber steps and planters before the front
    k.box(soffit, (7.0, 0.45, 0.6), (4, 0, S - 2.4))
    parts = [s.solid("pol_" + str(i)) for i, s in enumerate((left, right, seam, flat, low, wide))]
    o = join(parts + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7, 0.55, 14, False)
    return o


class Plain:
    """Lets brickwork's bar write plain material into the kit."""

    def __init__(self, k, m):
        self.poly = lambda *pts: k.poly(m, *pts)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 6, 4), 38, ((40, 9), (120, 14), (20, 10), (230, 40)), 1000)
