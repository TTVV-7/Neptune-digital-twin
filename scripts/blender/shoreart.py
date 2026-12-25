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


def digital_orca(k):
    black, white = mat("sa_black", 0x17191d, 0.35), mat("sa_white", 0xf2f4f6, 0.4)
    stone = mat("sa_plinth", 0x8b8b86, 0.95)
    k.box(stone, (3.6, 0.5, 2.4), (-0.4, 0, 0))
    s = 0.36
    for r, row in enumerate(ORCA):
        for c, ch in enumerate(row):
            if ch == ".":
                continue
            x, y = (c - 10) * s, 1.0 + (len(ORCA) - 1 - r) * s + (c - 10) * s * 0.28
            deep = 1.3 if 5 <= c <= 17 else 0.6
            k.box(white if ch == "w" else black, (s * 0.99, s * 1.3, deep), (x, y, 0))
    k.pipe(stone, [(-0.4, 0.4, 0), (-0.4, 2.4, 0)], 0.18, 8)


def olympic_cauldron(k):
    ice, frame = mat("sa_ice", 0xd7ecf4, 0.15, 0.2), mat("sa_steel", 0x8f9aa3, 0.35, 0.8)
    stone, fire = mat("sa_plinth", 0x77777a, 0.9), mat("sa_fire", 0xff9a2e, 0.5)
    k.turned(stone, [(7.5, 0), (7.4, 0.35), (0.1, 0.35)], 24)
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        foot = (math.cos(a) * 5.0, 0.3, math.sin(a) * 5.0)
        top = (math.cos(a) * 0.7, 9.6, math.sin(a) * 0.7)
        k.pipe(ice, [foot, top], 0.75, 4, r1=0.5)
        k.pipe(frame, [foot, top], 0.12, 5)
    k.pipe(ice, [(0, 0.3, 0), (0, 10.4, 0)], 0.6, 6, r1=0.45)
    k.turned(frame, [(0.5, 10.4), (1.4, 11.2), (1.2, 11.3), (0.3, 11.0)], 16)
    k.turned(fire, [(0.9, 11.1), (1.0, 11.8), (0.45, 12.8), (0.05, 13.8)], 10)


def inukshuk(k):
    rocks = [mat("sa_granite", 0x9a948a, 0.98), mat("sa_granite2", 0x7f7a72, 0.98), mat("sa_granite3", 0xb0a797, 0.98)]
    rnd = random.Random(4)

    def slab(x, y, w, h, d, m):
        k.box(rocks[m], (w, h, d), (x + rnd.uniform(-0.06, 0.06), y, rnd.uniform(-0.05, 0.05)), taper=rnd.uniform(0.86, 0.98))

    k.turned(rocks[1], [(3.0, -0.2), (2.4, 0.35), (0.1, 0.4)], 11)
    for s in (-1.0, 1.0):
        slab(s, 0.3, 0.85, 1.2, 0.9, 0)
        slab(s * 0.95, 1.5, 0.75, 0.9, 0.8, 2)
    slab(0, 2.4, 3.0, 0.55, 1.0, 1)
    slab(0, 2.95, 1.7, 0.75, 0.9, 0)
    slab(0, 3.7, 4.6, 0.55, 0.8, 2)
    slab(0, 4.25, 1.3, 0.55, 0.75, 1)
    slab(0, 4.8, 0.95, 0.9, 0.7, 0)


def laughter(k):
    skin = mat("sa_bronze", 0xa8695a, 0.45, 0.7)
    dark = mat("sa_bronze2", 0x6d4438, 0.6, 0.5)
    rnd = random.Random(14)
    for i in range(14):
        x, z = (i % 5 - 2) * 3.3 + rnd.uniform(-0.8, 0.8), (i // 5 - 1) * 3.0 + rnd.uniform(-0.7, 0.7)
        lean = rnd.uniform(-0.35, 0.55)
        squat = rnd.choice((0.0, 0.35, 0.55))
        hip = 1.45 - squat
        for s in (-0.34, 0.34):
            k.pipe(skin, [(x + s, 0, z), (x + s * 1.25, hip * 0.52, z + squat), (x + s * 0.55, hip, z)], 0.17, 7, r1=0.24)
        top = (x, hip + 1.05, z + lean * 0.7)
        k.pipe(skin, [(x, hip, z), top], 0.38, 8, r1=0.47)
        head = (x, top[1] + 0.5, top[2] + lean * 0.2)
        k.ball(skin, 0.42, head, (1.0, 1.08, 1.0))
        k.box(dark, (0.46, 0.14, 0.06), (head[0], head[1] - 0.24, head[2] + 0.38))   # the wide grin
        for s in (-1, 1):
            hand = rnd.choice(((0.75, -0.2, 0.35), (0.3, -0.7, 0.45), (1.0, 0.45, 0.0)))
            k.pipe(skin, [(x + s * 0.4, top[1] - 0.05, top[2]), (x + s * 0.85, top[1] - 0.45, top[2] + 0.1),
                          (x + s * hand[0], top[1] + hand[1], top[2] + hand[2])], 0.13, 6)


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
    "digital-orca": digital_orca, "olympic-cauldron": olympic_cauldron, "english-bay-inukshuk": inukshuk,
    "laughing-men": laughter, "peace-arch": peace_arch, "hatley-castle": hatley_castle,
}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])
