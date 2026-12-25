"""Waterfront art and two old landmarks for City Drive: the Digital Orca, the Olympic Cauldron, English Bay's
inukshuk and laughing men, the Peace Arch and Hatley Castle.
  python shoreart.py OUT id     ( one a run; metres from each one's own middle; x along its front, +z its front )
Places and footprints from OpenStreetMap; photos looked at only."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from island import Block  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402

# the orca's side, one letter a block, nose to the right: k black, w white
ORCA = [
    "..........kk........",
    "..........kkk.......",
    ".........kkkk.......",
    "k.......kkkkkkkk....",
    "kk....kkkkkkkkkkkk..",
    ".kk.kkkkkkkkkkkwwkk.",
    ".kkkkkkkkkkkkkkkkkkk",
    "..kkkkkwwkkwwwwwwww.",
    ".kk...wwwwwwwwwwww..",
    "kk.........kkww.....",
    "............kk......",
]


def peace_arch(k):
    white, trim = mat("sa_arch", 0xeeeadf, 0.8), mat("sa_arch_trim", 0xd8d2c2, 0.85)
    dark, green = mat("sa_gate", 0x3d4244, 0.6), mat("sa_copper", 0x5f8c78, 0.7)
    for s in (-1, 1):
        k.box(trim, (4.0, 1.2, 6.2), (s * 5.0, 0, 0))
        k.box(white, (3.4, 14.0, 5.4), (s * 5.0, 1.2, 0))
        k.box(dark, (0.25, 5.0, 2.2), (s * 3.25, 0.2, 0))        # the open gate against the pier
        k.box(trim, (0.9, 9.0, 0.3), (s * 5.0, 3.5, 2.75))
        k.box(trim, (0.9, 9.0, 0.3), (s * 5.0, 3.5, -2.75))
    # the round head of the opening
    n = 16
    for d in (-2.7, 2.7):
        for i in range(n):
            a, b = math.pi * i / n, math.pi * (i + 1) / n
            p, q = (math.cos(a) * 3.3, 8.6 + math.sin(a) * 3.3), (math.cos(b) * 3.3, 8.6 + math.sin(b) * 3.3)
            k.poly(white, (p[0], p[1], d), (q[0], q[1], d), (q[0], 15.2, d), (p[0], 15.2, d))
    for i in range(n):
        a, b = math.pi * i / n, math.pi * (i + 1) / n
        p, q = (math.cos(a) * 3.3, 8.6 + math.sin(a) * 3.3), (math.cos(b) * 3.3, 8.6 + math.sin(b) * 3.3)
        k.poly(trim, (p[0], p[1], 2.7), (q[0], q[1], 2.7), (q[0], q[1], -2.7), (p[0], p[1], -2.7))
    k.box(trim, (14.2, 0.8, 6.2), (0, 15.2, 0))
    k.box(white, (12.6, 1.6, 5.2), (0, 16.0, 0))
    for d in (-1, 1):
        k.poly(white, (-6.3, 17.6, d * 2.6), (6.3, 17.6, d * 2.6), (0, 20.4, d * 2.6))
        k.box(dark, (8.0, 0.35, 0.1), (0, 16.6, d * 2.65))      # the line of words
    for s in (-1, 1):
        k.poly(trim, (0, 20.4, -2.6), (0, 20.4, 2.6), (s * 6.3, 17.6, 2.6), (s * 6.3, 17.6, -2.6))
        x = s * 5.0
        k.pipe(dark, [(x, 17.6, 0), (x, 25.0, 0)], 0.09, 5)
        flag = mat("sa_flag_ca" if s > 0 else "sa_flag_us", 0xc8302c if s > 0 else 0x3553a0, 0.8)
        k.poly(flag, (x + 0.1, 24.8, 0), (x + 3.0, 24.6, 0), (x + 3.0, 22.9, 0), (x + 0.1, 23.1, 0))
    k.turned(green, [(0.7, 20.4), (0.15, 21.6)], 8)


def hatley_castle(k):
    stone, trim = mat("sa_hatley", 0x8e867a, 0.95), mat("sa_hatley_trim", 0xcfc6b2, 0.9)
    roof, glass = mat("sa_hatley_roof", 0x4d4a50, 0.8), mat("sa_glass", 0x2b3940, 0.3)

    def battlement(f, u0, u1, v0, v1, y):
        f.walls(trim, u0 - 0.15, u1 + 0.15, v0 - 0.15, v1 + 0.15, y, y + 0.3)
        for a in range(int((u1 - u0) // 1.6) + 1):
            for v in (v0, v1):
                k.box(trim, (0.8, 0.8, 0.4), f.at(u0 + 0.4 + a * 1.6, y + 0.3, v))
        for a in range(int((v1 - v0) // 1.6) + 1):
            for u in (u0, u1):
                k.box(trim, (0.4, 0.8, 0.8), f.at(u, y + 0.3, v0 + 0.4 + a * 1.6))

    f = Block(k, 0, 0, 0)
    # the long south range: three floors under steep gables
    f.walls(stone, -29, 20, -6, 5, -0.3, 11)
    f.windows(glass, trim, -29, 20, -6, 5, (1.0, 4.4, 7.8), 3.3, 1.3, 2.1)
    f.gable(roof, stone, -29, 20, -6, 5, 11, 4.6)
    # gabled bays stepping forward
    for u in (-22, -6, 9):
        f.walls(stone, u - 3.4, u + 3.4, 4.5, 8.2, -0.3, 11.6)
        f.windows(glass, trim, u - 3.4, u + 3.4, 5.0, 8.2, (1.0, 4.4, 7.8), 2.2, 1.2, 2.1)
        f.gable(roof, stone, u - 3.4, u + 3.4, 3.0, 8.2, 11.6, 3.8, "v", 0.35)
    # the square tower at the east end
    f.walls(stone, 20, 29, -7, 6.5, -0.3, 17.5)
    f.windows(glass, trim, 20, 29, -7, 6.5, (1.0, 4.4, 7.8, 11.4, 14.4), 3.0, 1.0, 1.8)
    f.quad(roof, (20, 17.5, -7), (29, 17.5, -7), (29, 17.5, 6.5), (20, 17.5, 6.5))
    battlement(f, 20, 29, -7, 6.5, 17.5)
    k.turned(stone, [(2.0, -0.3), (2.0, 20.6), (2.25, 20.8), (2.25, 21.4)], 8, at=(29, 0, -7), angle=20)
    k.turned(roof, [(2.25, 21.4), (0.1, 23.4)], 8, at=(29, 0, -7), angle=20)
    for x in (-25, -15, -1, 14):
        k.box(stone, (1.3, 4.0, 0.9), (x, 13.4, -0.5))
        k.box(trim, (1.6, 0.35, 1.2), (x, 17.4, -0.5))


BUILD = {
    "peace-arch": peace_arch, "hatley-castle": hatley_castle,
}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])
