"""The church of Saint Joseph in Le Havre for City Drive: a square concrete block and its eight-sided lantern tower, 107 m.
  python havre.py OUT id    ( x east, z south, metres; heading 90 in icon-places.js ) Shape from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def octagon(k, m, cx, cz, r0, y0, r1, y1):
    k.turned(m, [(r0, y0), (r1, y1)], 8, (cx, 0.0, cz), turn=TAU / 16, angle=20)


def church():
    k = Kit()
    p = {"stone": mat("sj_concrete", 0xA7A195, 0.95), "dark": mat("sj_shade", 0x8B867C, 0.97), "pale": mat("sj_pale", 0xBDB7A9, 0.9), "glass": mat("sj_glass", 0x3B4655, 0.3, 0.3),
         "green": mat("sj_green", 0x7A8F62, 0.35, 0.2), "gold": mat("sj_gold", 0xB89A5A, 0.4, 0.5), "iron": mat("sj_iron", 0x44484B, 0.5, 0.6), "door": mat("sj_door", 0x6E5138, 0.8)}
    cx, cz = 12.0, 1.5
    # the square nave and its lower wings, each with a raised gable block and rows of slits
    boxes = [((40.0, 25.0, 42.0), (cx, 0.0, cz)), ((10.0, 17.0, 28.0), (-13.0, 0.0, cz + 0.5)), ((15.0, 17.0, 27.0), (39.5, 0.0, cz + 1.0))]
    for size, at in boxes:
        k.box(p["stone"], size, at)
        k.box(p["pale"], (size[0] + 0.8, 0.7, size[2] + 0.8), (at[0], size[1], at[2]))
        w, h, d = size
        for side in (-1, 1):
            n = max(2, int(w / 3.4))
            for i in range(n + 1):
                x = at[0] - w / 2 + w * i / n
                k.box(p["pale"], (0.55, h, 0.4), (x, 0.0, at[2] + side * (d / 2 + 0.1)))
                if i < n:
                    for row in range(int((h - 4) / 2.1)):
                        k.box(p["green" if (i + row) % 3 == 0 else "glass"], (0.75, 1.0, 0.16), (x + w / n / 2, 3.2 + row * 2.1, at[2] + side * (d / 2 + 0.02)))
            n = max(2, int(d / 3.4))
            for i in range(n + 1):
                z = at[2] - d / 2 + d * i / n
                k.box(p["pale"], (0.4, h, 0.55), (at[0] + side * (w / 2 + 0.1), 0.0, z))
                if i < n:
                    for row in range(int((h - 4) / 2.1)):
                        k.box(p["green" if (i + row) % 3 == 1 else "glass"], (0.16, 1.0, 0.75), (at[0] + side * (w / 2 + 0.02), 3.2 + row * 2.1, z + d / n / 2))
    k.box(p["stone"], (34.0, 5.0, 35.0), (cx, 25.0, cz))
    k.box(p["pale"], (34.6, 0.6, 35.6), (cx, 30.0, cz))
    k.box(p["door"], (0.3, 5.0, 4.0), (-18.2, 0.0, cz))
    k.box(p["pale"], (0.3, 3.2, 0.3), (-18.3, 9.0, cz))
    k.box(p["pale"], (0.3, 0.3, 1.8), (-18.3, 10.8, cz))
    # the tower: a splayed foot, then eight sides of slits drawing in as they go up
    octagon(k, p["stone"], cx, cz, 17.0, 30.0, 10.0, 40.0)
    octagon(k, p["stone"], cx, cz, 10.0, 40.0, 8.0, 82.0)
    for face in range(8):
        a = TAU * face / 8
        ca, sa = math.cos(a), math.sin(a)
        for y in [41.0 + 2.6 * i for i in range(15)]:
            t = (y + 0.9 - 40.0) / 42.0
            r = (10.0 - 2.0 * t) * math.cos(TAU / 16) + 0.05
            for off in (-1.3, 1.3):
                k.box(p["green" if (face + int(y)) % 5 == 0 else "glass"], (0.75, 1.6, 0.75), (cx + ca * r - sa * off, y, cz + sa * r + ca * off))
        a1 = a + TAU / 16
        k.pipe(p["pale"], [(cx + math.cos(a1) * 10.1, 40.0, cz + math.sin(a1) * 10.1), (cx + math.cos(a1) * 8.1, 82.0, cz + math.sin(a1) * 8.1)], 0.45, 4)
    # the crown: a gallery, two stepped drums of open fins, a spire and its cross
    octagon(k, p["pale"], cx, cz, 9.3, 82.0, 9.3, 83.6)
    for r, y0, y1 in ((7.0, 83.6, 91.0), (5.0, 91.0, 97.5), (3.2, 97.5, 101.5)):
        octagon(k, p["dark"], cx, cz, r * 0.62, y0, r * 0.62, y1)
        for i in range(8):
            a = TAU * i / 8 + TAU / 16
            k.pipe(p["stone"], [(cx + math.cos(a) * r, y0, cz + math.sin(a) * r), (cx + math.cos(a) * r * 0.9, y1 + 0.9, cz + math.sin(a) * r * 0.9)], 0.5, 4)
        octagon(k, p["pale"], cx, cz, r * 0.95, y1 - 0.5, r * 0.95, y1)
    octagon(k, p["gold"], cx, cz, 2.0, 101.5, 0.15, 106.0)
    k.pipe(p["iron"], [(cx, 105.8, cz), (cx, 110.0, cz)], 0.14, 4)
    k.box(p["iron"], (0.15, 0.2, 1.8), (cx, 108.6, cz))
    return k.node("saint-joseph-havre", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [church()])
