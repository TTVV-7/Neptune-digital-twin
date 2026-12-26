"""The Law Courts, Vancouver, for City Drive: Arthur Erickson's long slope of glass hung under a white frame of tubes, over concrete floors that step
down in terraces with greenery hanging off every edge.
  python lawcourts.py OUT law-courts [preview]    ( x north-east to Smithe Street, -z out to Hornby Street, z to Howe Street; y 0 Howe Street's ground )
Its plan is OpenStreetMap's, its heights the public lidar's; its look is from photos looked at only. The Howe Street side is partly guessed: no photo of it was at hand."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, mass as massed, rect, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

BASE = -3.0
X0, X1 = -58.6, 59.0
CUT, STOP = 38.0, -21.2                                        # the corner to Smithe Street where the slope stops short over the way in
FLAT, BACK, FOOT = 1.6, 23.0, -34.4                            # where the level top begins and ends, where the slope comes down
TOP, EAVE, TOE = 35.4, 28.4, 11.4
SLOPE = (TOP - TOE) / (FLAT - FOOT)
DEEP = 1.7                                                     # of the frame of tubes


def height(z):
    """The top of the frame over a spot."""
    return TOP - max(0, FLAT - z) * SLOPE - max(0, z - BACK) * (TOP - EAVE) / 10.6


def build(name):
    k = Painted()
    rnd = np.random.default_rng(41)

    def cast():
        """Concrete cast between boards: tall panels, tie holes, rain marks down from the top."""
        c = np.ones((512, 512, 3)) * rgb(0xcdc4b4)
        c *= (1 + 0.09 * noise((512, 512), 70, 70, rnd) + 0.05 * noise((512, 512), 5, 5, rnd) + 0.07 * noise((512, 512), 190, 7, rnd))[..., None]
        for x in range(0, 512, 128):
            c[:, x:x + 3] *= 0.74
            c[:, x + 3:x + 5] *= 1.08
        c[0:4] *= 0.76
        c[256:259] *= 0.8
        for y in (64, 192, 320, 448):
            for x in (32, 96, 160, 224, 288, 352, 416, 480):
                c[y - 3:y + 3, x - 3:x + 3] *= 0.62
        return np.clip(c, 0, 1)

    def leaves(colour, name_):
        a, b, c = noise((256, 256), 6, 6, rnd), noise((256, 256), 2, 2, rnd), noise((256, 256), 40, 40, rnd)
        p = np.ones((256, 256, 3)) * rgb(colour) * (1 + 0.5 * a + 0.35 * b + 0.2 * c)[..., None]
        return Skin(picture(name_, np.clip(p, 0, 1), 0.95), 3.0)

    def slope():
        """What shows through the great roof: pale green panes, and behind them the courts' floors stepping down, light edges and dark halls."""
        H, W = 1024, 512
        y, x = np.mgrid[0:H, 0:W]
        g = rgb(0xa9c4c4) + (rgb(0x6f9296) - rgb(0xa9c4c4)) * (y / H)[..., None]
        g = g * (1 + 0.10 * noise((H, W), 120, 60, rnd))[..., None]
        step = (y % 171) / 171
        g[(step > 0.60)] *= 0.62
        g[(step > 0.50) & (step <= 0.60)] = rgb(0xc3bfb0) * 0.93
        green = (step > 0.44) & (step <= 0.51) & (noise((H, W), 9, 14, rnd) > -0.1)
        g[green] = rgb(0x5f8055)
        for i in range(8):                                     # each strip of panes a shade of its own
            for j in range(24):
                g[j * 43:(j + 1) * 43, i * 64:(i + 1) * 64] *= rnd.uniform(0.9, 1.1)
        g[(x % 64 < 4)] = rgb(0xdfe8e4) * 0.95
        g[(y % 43 < 3)] = rgb(0xcddad6) * 0.9
        return picture("vlc_slope", np.clip(g, 0, 1), 0.2)

    def upright():
        """The glass walls at the ends: tall narrow sheets with fins between, a hall behind."""
        y, x = np.mgrid[0:512, 0:512]
        g = rgb(0x9dbab9) + (rgb(0x3f5a5e) - rgb(0x9dbab9)) * np.clip(y / 512, 0, 1)[..., None]
        g = g * (1 + 0.14 * noise((512, 512), 130, 50, rnd))[..., None]
        for i in range(8):
            g[:, i * 64:(i + 1) * 64] *= rnd.uniform(0.86, 1.14)
        g[(x % 64 < 5)] = rgb(0xcfdcd6)
        g[(x % 64 >= 5) & (x % 64 < 9)] *= 0.6
        g[(y % 256 < 5)] = rgb(0xb9c8c2)
        return Skin(picture("vlc_upright", np.clip(g, 0, 1), 0.22), 9.6)

    def strip():
        """A long low window under a slab, dark, with a post every little way."""
        y, x = np.mgrid[0:128, 0:512]
        g = rgb(0x1f2a2d) + (rgb(0x55696c) - rgb(0x1f2a2d)) * (y / 128)[..., None]
        for i in range(8):
            g[:, i * 64:(i + 1) * 64] *= rnd.uniform(0.75, 1.3)
        g[(x % 64 < 4) | (y > 122)] = rgb(0x4c4a44)
        g[y < 22] *= 0.5
        return picture("vlc_strip", np.clip(g, 0, 1), 0.3)

    stone = Skin(picture("vlc_cast", cast(), 0.92), 6.0)
    panel = np.ones((256, 256, 3)) * rgb(0xc9d0cb) * (1 + 0.06 * noise((256, 256), 30, 30, rnd))[..., None]
    panel[::64] *= 0.75
    panel[:, ::64] *= 0.75
    panel[1::64] *= 0.8
    roof = Skin(picture("vlc_roof", np.clip(panel, 0, 1), 0.5), 8.14)
    pave = Skin(picture("vlc_pave", np.clip(np.ones((128, 128, 3)) * rgb(0xa39a8c) * (1 + 0.12 * noise((128, 128), 19, 19, rnd))[..., None], 0, 1), 0.95), 6.0)
    leaf, ivy = leaves(0x55732f, "vlc_leaf"), leaves(0x6d8a3c, "vlc_ivy")
    pane, wall, dim = Skin(slope(), 1.0), upright(), Skin(strip(), 1.0)
    tube = mat("vlc_tube", 0xe4ebe5, 0.45)

    def hang(F, s0, s1, y, skin=None, deep=1.5):
        """A planter's greenery: a rough hedge along a wall's top that spills over and hangs to a ragged edge."""
        skin = skin or (leaf if rnd.random() < 0.55 else ivy)
        n = max(2, round((s1 - s0) / 1.7))
        rows = []
        long = rnd.uniform(0.4, 1.0)
        for i in range(n + 1):
            s = s0 + (s1 - s0) * i / n
            long = float(np.clip(long + rnd.uniform(-0.35, 0.35), 0.15, 1.0))
            end = 0.25 if i in (0, n) else 1.0
            up, out = (0.35 + rnd.uniform(0, 0.6)) * end, (0.3 + rnd.uniform(0, 0.35)) * end
            rows.append([F(s, y - 0.1, -1.7), F(s, y + up * 0.9, -1.3), F(s, y + up, -0.4), F(s, y + 0.25 * end, out), F(s, y - deep * long * 0.6, out + 0.06), F(s, y - deep * long, 0.05)])
        for a, b in zip(rows, rows[1:]):
            for j in range(5):
                skin.poly(a[j], a[j + 1], b[j + 1], b[j])

    def windows(F, s0, s1, y0, y1, d=0.03):
        sheet(dim, F, s0, s1, y0, y1, d, 0, (s1 - s0) / 9.6, 0.0, 1.0)

    def block(x0, x1, z0, z1, y0, y1, faces="nesw", lows=(), green="nesw"):
        """One terrace: concrete walls, a deep parapet over a dark strip of window on each storey, greenery over the edge."""
        ring = rect(x0, x1, z0, z1)
        massed(stone, ring, y0, y1, True, 0.45, pave)
        for tag, (a, b) in zip("neso", zip(ring, ring[1:] + ring[:1])):
            tag = {"o": "w"}.get(tag, tag)                      # n: the Hornby side, e: Smithe, s: Howe, w: Nelson
            F = edge(a, b)
            h = F.long / 2
            if tag in faces:
                bar(stone, F, -h - 0.2, h + 0.2, y1 - 1.3, y1, 0, 0.32)
                for y in lows:
                    windows(F, -h + 0.7, h - 0.7, y, y + 2.1)
            if tag in green:
                hang(F, -h + 0.2, h - 0.2, y1, deep=1.9)

    # ---- the great roof: its glass, and under it the walls at the ends
    drop = DEEP + 0.25
    under = lambda z: height(z) - drop
    span = math.hypot(FLAT - FOOT, TOP - TOE)

    def fall(x0, x1, z0, z1):
        i = len(pane.pts)
        pane.pts += [(x0, under(z0), z0), (x1, under(z0), z0), (x1, under(z1), z1), (x0, under(z1), z1)]
        v = lambda z: (height(z) - TOE) / (TOP - TOE)
        pane.at += [(x0 / 16.28, v(z0)), (x1 / 16.28, v(z0)), (x1 / 16.28, v(z1)), (x0 / 16.28, v(z1))]
        pane.faces.append((i + 3, i + 2, i + 1, i))

    fall(X0, CUT, FOOT + 0.4, STOP)
    fall(X0, X1, STOP, FLAT)
    roof.poly((X0, under(FLAT), FLAT), (X0, under(FLAT), BACK), (X1, under(FLAT), BACK), (X1, under(FLAT), FLAT))
    roof.poly((X0, under(FLAT), BACK), (X0, under(33.4), 33.4), (X1, under(33.4), 33.4), (X1, under(FLAT), BACK))
    side = [(FOOT + 0.4, BASE), (FOOT + 0.4, under(FOOT + 0.4)), (FLAT, under(FLAT)), (BACK, under(BACK)), (33.4, under(33.4)), (33.4, BASE)]
    near = [(STOP, 6.0), (STOP, under(STOP)), (FLAT, under(FLAT)), (BACK, under(BACK)), (33.4, under(33.4)), (33.4, BASE), (STOP, BASE)]
    wall.poly(*[(X0, y, z) for z, y in side][::-1])
    wall.poly(*[(X1, y, z) for z, y in near])
    wall.poly((CUT, 9.0, STOP), (CUT, under(STOP), STOP), (CUT, under(FOOT + 0.4), FOOT + 0.4), (CUT, 9.0, FOOT + 0.4))
    F = edge((CUT, STOP), (X1, STOP))
    wall.poly(F(F.long / 2, 9.0), F(-F.long / 2, 9.0), F(-F.long / 2, under(STOP)), F(F.long / 2, under(STOP)))

    # ---- the frame of tubes: a grid above, a grid half a step off below, struts between
    nx, step = 29, (X1 - X0 + 2.4) / 29
    zs = [FOOT + (FLAT - FOOT) * i / 9 for i in range(10)] + [FLAT + (BACK - FLAT) * i / 5 for i in range(1, 6)] + [BACK + 10.6 * i / 3 for i in range(1, 4)]
    xs = [X0 - 1.2 + step * i for i in range(nx + 1)]
    has = lambda i, j: not (xs[i] + step / 2 > CUT and zs[j] < STOP - 0.6)
    top = lambda i, j: (xs[i], height(zs[j]), zs[j])

    def low(i, j):
        z = (zs[j] + zs[j + 1]) / 2
        return (xs[i] + step / 2, height(z) - DEEP, z)

    cells = [(i, j) for i in range(nx) for j in range(len(zs) - 1) if has(i, j)]
    known = set(cells)
    ties = set()
    for i, j in cells:
        ties |= {((i, j), (i + 1, j)), ((i, j + 1), (i + 1, j + 1)), ((i, j), (i, j + 1)), ((i + 1, j), (i + 1, j + 1))}
    line = lambda a, b, r: k.pipe(tube, [a, b], r, 3, None, False)  # noqa: E731
    for a, b in sorted(ties):
        line(top(*a), top(*b), 0.12)
    for i, j in cells:
        for a, b in ((0, 0), (1, 0), (0, 1), (1, 1)):
            line(low(i, j), top(i + a, j + b), 0.085)
        for a, b in ((1, 0), (0, 1)):
            if (i + a, j + b) in known:
                line(low(i, j), low(i + a, j + b), 0.11)

    # ---- the terraces at the Nelson Street end, stepping up with the roof
    LEFT = ((-28, -19, 12.4), (-19, -11, 15.2), (-11, -4, 19.6), (-4, 2, 22.4), (2, 11, 25.4), (11, 21.6, 27.4), (21.6, 33.6, 15.2))
    for i, (z0, z1, y) in enumerate(LEFT):
        block(-66.4, X0 - 0.03, z0, z1, BASE, y, "nsw", [q for q in (4.2, 8.8, 13.4, 18.0, 22.6) if q + 3.6 < y], "nw" if i < 6 else "sw")
    block(-71, -66.43, -24, 27, BASE, 9.2, "nsw", (4.6,), "nw")
    block(-75, -71.03, -20, 24, BASE, 5.6, "nsw", (), "nsw")

    def portal(z0, z1, x, y0, y1, w=1.5):
        """A bare concrete frame standing off the terraces: a pier and a beam back to the wall behind."""
        for (a, b, c, d) in ((z0, z0 + w, y0, y1 - w), (z0, z1, y1 - w, y1)):
            massed(stone, rect(x - w / 2, x + w / 2, a, b), c, d, True, 0, pave)

    portal(-31.5, -19.2, -65.2, 2, 15.6)
    portal(-22.6, -11.2, -64.4, 12, 20.2)
    portal(-13.6, -4.2, -65.2, 15, 24.0)

    # ---- the Smithe Street end, and the way in under the corner of the slope
    RIGHT = ((-19, -8.4, 18.4), (-8.4, 1, 23.4), (1, 21.8, 26.6), (21.8, 33.6, 13.4))
    for i, (z0, z1, y) in enumerate(RIGHT):
        block(X1 + 0.03, 66.6, z0, z1, BASE, y, "nse", [q for q in (4.2, 8.8, 13.4, 18.0, 22.0) if q + 3.6 < y], "ne" if i < 3 else "se")
    block(66.63, 70.3, -26.8, 13.4, BASE, 12.8, "nse", (4.2, 8.4), "e")
    portal(-29.6, -18.6, 67.6, 9, 15.8)
    portal(-20.2, -8.0, 67.6, 12, 21.4)
    portal(-10.2, 1.4, 67.6, 12, 26.0)
    block(CUT + 0.03, 66.6, -34.2, STOP - 0.03, BASE, 9.6, "ne", (3.6,), "ne")
    for x in (44, 51, 58):                                     # posts over the way in that carry the frame's edge
        k.turned(tube, [(0.34, 9.2), (0.26, height(STOP) - DEEP - 3.2)], 8, (x, 0, STOP - 2.2))
        for q in (-1, 1):
            line((x, height(STOP) - DEEP - 3.3, STOP - 2.2), (x + q * 2.0, height(STOP) - DEEP, STOP + 0.6), 0.14)

    # ---- the foot of the slope along Hornby Street: two planted steps with dark halls under them
    block(X0, CUT, -36.6, FOOT + 0.35, BASE, 10.4, "nw", (5.2,), "n")
    block(-55, 34, -39.6, -36.63, BASE, 6.2, "new", (3.1,), "new")
    for i in range(12):                                        # piers between the windows
        F = edge((-55, -39.6), (34, -39.6))
        s = (i - 5.5) * 7.6
        bar(stone, F, s - 0.55, s + 0.55, BASE, 5.0, 0.0, 0.5, False)

    # ---- Howe Street: the courts' floors, each a band of concrete with its planter over a strip of windows
    for i, y in enumerate((4.6, 9.2, 13.8, 18.4, 23.0)):
        z = 36.2 - i * 0.62
        block(X0 + 0.02, X1 - 0.02, 32.0, z, y - 2.0 if i else BASE, y, "s", (), "s" if i < 4 else "")
        F = edge((X1 - 0.02, 33.4), (X0 + 0.02, 33.4))
        windows(F, -F.long / 2 + 0.3, F.long / 2 - 0.3, y, y + 2.62, 0.06)
    F = edge((X1 - 0.02, 36.2), (X0 + 0.02, 36.2))
    windows(F, -F.long / 2 + 1, F.long / 2 - 1, 0.4, 2.9, 0.04)
    for i in range(16):
        s = (i - 7.5) * F.long / 15.2
        bar(stone, F, s - 0.5, s + 0.5, BASE, 3.4, 0.0, 0.45, False)
        bar(stone, F, s - 0.32, s + 0.32, 4.6, 26.0, -2.7, -2.2, False)

    # ---- piers along both ends with forked struts up to the frame's edge
    for x, rows, out in ((X0, LEFT[:6], -1), (X1, RIGHT[:3], 1)):
        for z0, z1, y in rows:
            n = 2 if z1 - z0 > 9.5 else 1
            for i in range(n):
                z = z0 + (z1 - z0) * (i + 0.5) / n
                room = height(z) - DEEP - y
                if room < 2.2:
                    continue
                massed(stone, rect(x + out * 2.0 - 0.45, x + out * 2.0 + 0.45, z - 0.6, z + 0.6), y - 0.5, y + room * 0.42, True, 0, pave)
                foot = (x + out * 2.0, y + room * 0.42, z)
                for q in (-1, 1):
                    line(foot, (x + out * 1.1, height(z + q * 2.6) - DEEP * 0.4, z + q * 2.6), 0.17)
                    line(foot, (x - out * 1.2, height(z + q * 2.0) - DEEP, z + q * 2.0), 0.14)

    parts = [s.solid("vlc_" + str(i)) for i, s in enumerate((stone, roof, pave, leaf, ivy, pane, wall, dim))]
    o = join(parts + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 15, 0), 100, ((215, 6), (155, 10), (185, 3), (45, 12)), 1200)
