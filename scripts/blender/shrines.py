"""The Shwedagon Pagoda for City Drive.
  python shrines.py OUT id     ( one a run; metres from each one's own middle; +z its front )
Places and plan sizes from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def shwedagon(k):
    gold, gold2 = mat("sh_gilt", 0xe3b23c, 0.28, 0.85), mat("sh_gilt2", 0xc8922a, 0.35, 0.8)
    white, red = mat("sh_marble", 0xe9e4d8, 0.7), mat("sh_lacquer", 0x8c2f22, 0.6)
    k.turned(white, [(60, -6), (60, 0.8), (0.1, 0.8)], 8, turn=TAU / 16, angle=20)
    y = 0.8
    for r, h, n in ((40, 5, 4), (34, 5, 4), (29, 5, 8)):
        turn = TAU / (2 * n)
        k.turned(gold2, [(r, y), (r, y + h), (r - 1.5, y + h + 0.6), (0.1, y + h + 0.6)], n, turn=turn, angle=20)
        y += h
    # bell, inverted bowl, lotus, banana bud, umbrella
    k.turned(gold, [(24, y), (23, y + 4), (19, y + 6), (20, y + 8), (16, y + 11), (17.5, y + 12), (14.5, y + 16),
                    (12.5, y + 24), (11.8, y + 32), (13, y + 34), (10.5, y + 36), (8.5, y + 40), (9.5, y + 42),
                    (7, y + 45), (6, y + 50), (7, y + 52), (4.5, y + 54), (3.4, y + 62), (4.6, y + 67), (3, y + 72),
                    (1.8, y + 75), (2.8, y + 76), (2.4, y + 78), (1.2, y + 80), (0.5, y + 85), (0.05, y + 88)], 32, angle=40)
    k.ball(mat("sh_jewel", 0xf4f7ff, 0.05, 0.6), 0.9, (0, y + 89, 0))

    def small(x, z, s, m, base=0.8):
        k.box(white, (s * 2.4, s * 0.9, s * 2.4), (x, base, z))
        k.turned(m, [(s, base + s * 0.9), (s * 0.55, base + s * 2.4), (s * 0.7, base + s * 2.7), (s * 0.3, base + s * 3.6),
                     (s * 0.12, base + s * 4.8), (0.02, base + s * 5.6)], 10, at=(x, 0, z))

    for i in range(64):
        a = TAU * i / 64
        small(44.5 * math.cos(a), 44.5 * math.sin(a), 1.25, gold if i % 2 else gold2)
    for i in range(4):
        a = TAU * i / 4
        c, s = math.cos(a), math.sin(a)
        small(34 * c - 0, 34 * s, 4.2, gold, 6.4)
        # a shrine hall on each side, its roofs stepped
        x, z = 53 * c, 53 * s
        wide, deep = (7.0, 13.0) if i % 2 == 0 else (13.0, 7.0)
        k.box(red, (wide, 5.0, deep), (x, 0.8, z))
        hy = 5.8
        for f in (1.15, 0.85, 0.55):
            k.box(gold2, (wide * f, 1.6, deep * f), (x, hy, z), taper=0.5)
            hy += 1.6
        small(x, z, 1.1, gold, hy - 1.0)
    for i in range(4):
        a = TAU * (i + 0.5) / 4
        small(52 * math.cos(a), 52 * math.sin(a), 2.6, white if i % 2 else gold)


BUILD = {"shwedagon": shwedagon}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])
