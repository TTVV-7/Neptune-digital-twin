"""The Potala Palace for City Drive: the white and red palaces on their hill, battered walls, golden roofs, stairs.
  python potala.py OUT id    ( x east, z south, metres from 29.657981, 91.11731; heading 90 in icon-places.js: it
stands on the summit, its walls going on down into the hill ) Shapes from OpenStreetMap; photos looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


def build(name):
    k = Kit()
    white = mat("pt_white", 0xf1ede3, 0.9)
    red = mat("pt_red", 0x8c3027, 0.9)
    band = mat("pt_band", 0x552420, 0.95)
    black = mat("pt_black", 0x262120, 0.9)
    gold = mat("pt_gold", 0xd9a93c, 0.35, 0.75)
    ochre = mat("pt_ochre", 0xd8a24a, 0.9)
    roof = mat("pt_roof", 0xb9ab95, 0.95)

    def block(wall, x0, x1, z0, z1, top, foot=-45, batter=0.035, storeys=5, step=4.2, parapet=True):
        """A battered wall all round, rows of black-framed windows near its top, a dark frieze."""
        d = (top - foot) * batter
        low = [(x0 - d, foot, z0 - d), (x1 + d, foot, z0 - d), (x1 + d, foot, z1 + d), (x0 - d, foot, z1 + d)]
        high = [(x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1)]
        for i in range(4):
            j = (i + 1) % 4
            k.poly(wall, low[i], low[j], high[j], high[i])
        k.poly(roof, *high)
        if parapet:
            k.box(band, (x1 - x0 + 0.4, 1.8, z1 - z0 + 0.4), ((x0 + x1) / 2, top - 1.8, (z0 + z1) / 2))
            k.box(white, (x1 - x0 + 1.0, 0.4, z1 - z0 + 1.0), ((x0 + x1) / 2, top, (z0 + z1) / 2))
        for row in range(storeys):
            y = top - 5.6 - row * step
            out = (top - y) * batter + 0.12
            high_ = 2.4 if row < storeys - 2 else 1.6
            n = max(2, int((x1 - x0) / 4.6))
            for i in range(n):
                x = x0 + (x1 - x0) * (i + 0.5) / n
                for z in (z1 + out, z0 - out):
                    k.poly(black, (x - 1.05, y, z), (x + 1.05, y, z), (x + 0.75, y + high_, z), (x - 0.75, y + high_, z))
                    k.box(ochre if wall is red else red, (2.1, 0.35, 0.35), (x, y + high_, z))
            n = max(2, int((z1 - z0) / 4.6))
            for i in range(n):
                z = z0 + (z1 - z0) * (i + 0.5) / n
                for x in (x1 + out, x0 - out):
                    k.poly(black, (x, y, z - 1.05), (x, y, z + 1.05), (x, y + high_, z + 0.75), (x, y + high_, z - 0.75))

    def golden(cx, cz, y, w, d):
        """A gilded pavilion roof with up-kicked corners."""
        k.box(red, (w * 1.5, 2.6, d * 1.5), (cx, y, cz))
        y += 2.6
        low = [(cx - w, y + 0.6, cz - d), (cx + w, y + 0.6, cz - d), (cx + w, y + 0.6, cz + d), (cx - w, y + 0.6, cz + d)]
        a, b = (cx - w * 0.45, y + 3.6, cz), (cx + w * 0.45, y + 3.6, cz)
        k.poly(gold, low[0], low[1], b, a)
        k.poly(gold, low[2], low[3], a, b)
        k.poly(gold, low[1], low[2], b)
        k.poly(gold, low[3], low[0], a)
        for x in (a[0], cx, b[0]):
            k.turned(gold, [(0.5, 0), (0.7, 0.6), (0.25, 1.0), (0.05, 2.0)], 8, at=(x, y + 3.5, cz))

    # the red palace, highest, in the middle
    block(red, -33, 30, -20, 14, 56, storeys=8)
    block(red, -20, 18, -26, -12, 60, storeys=4)
    block(red, -26, 22, 14, 19, 44, storeys=5)
    for cx, cz, y, w, d in ((-20, -8, 56.4, 7, 5), (-2, -10, 60.4, 8, 5.5), (16, -6, 56.4, 6.5, 5), (-8, 6, 56.4, 5, 4), (9, 7, 56.4, 4.5, 3.5)):
        golden(cx, cz, y, w, d)
    # the white palace to the east, stepping down to its round bastion
    block(white, 30, 92, -24, 12, 43, storeys=7)
    block(white, 46, 76, -18, 18, 48, storeys=5)
    block(ochre, 54, 68, 14, 19, 44, storeys=4)
    golden(60, -4, 48.4, 6, 4.5)
    block(white, 92, 140, -32, 4, 33, storeys=5)
    block(white, 140, 178, -34, -6, 24, storeys=4)
    k.turned(white, [(17, -45), (14, 22), (14.4, 22.6), (0.1, 22.6)], 14, at=(184, 0, -20), angle=20)
    k.turned(band, [(14.25, 19.5), (14.3, 21.5)], 14, at=(184, 0, -20), angle=20)
    # the western wing
    block(white, -74, -33, -12, 18, 37, storeys=6)
    block(white, -112, -74, 0, 28, 26, storeys=4)
    k.turned(white, [(13, -45), (10.5, 17), (10.9, 17.6), (0.1, 17.6)], 14, at=(-118, 0, 20), angle=20)
    k.turned(band, [(10.75, 14.5), (10.8, 16.5)], 14, at=(-118, 0, 20), angle=20)
    # the great sunning wall and the lower white works on the south face
    block(white, -28, 24, 19, 30, 26, storeys=4)
    block(white, -70, -26, 18, 34, 14, storeys=2)
    block(white, 24, 66, 18, 32, 17, storeys=3)
    block(white, 66, 120, 8, 24, 9, storeys=2)
    block(white, -16, 14, 30, 40, 10, storeys=2)

    # the zigzag stairs up the south face, white walls at their sides
    def flight(x0, y0, z0, x1, y1, z1):
        n = 24
        for i in range(n):
            a, b = i / n, (i + 1) / n
            xa, xb = x0 + (x1 - x0) * a, x0 + (x1 - x0) * b
            ya, yb = y0 + (y1 - y0) * a, y0 + (y1 - y0) * b
            za, zb = z0 + (z1 - z0) * a, z0 + (z1 - z0) * b
            k.poly(roof, (xa, yb, za), (xb, yb, zb), (xb, yb, zb + 7), (xa, yb, za + 7))
            k.poly(band, (xa, ya, za + 7), (xa, yb, za + 7), (xa, yb, za), (xa, ya, za))
            k.poly(white, (xa, -45, za + 7), (xb, -45, zb + 7), (xb, yb + 1.2, zb + 7), (xa, yb + 1.2, za + 7))

    flight(96, -14, 56, 20, 2, 46)
    flight(20, 2, 46, 92, 14, 34)
    flight(-90, -12, 52, -22, 8, 40)
    return k.node(name, 14, ground=False)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
