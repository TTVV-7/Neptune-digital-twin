"""Stanley Park's sights and the Olympic Village sparrows for City Drive.
  python stanley.py OUT id     ( one a run; metres from each one's own middle; +z its front )
Places from OpenStreetMap; photos looked at only."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def totems(k):
    wood = mat("st_cedar", 0x8a5a3a, 0.9)
    paint = [mat("st_red", 0xb23a2c, 0.8), mat("st_black", 0x23201d, 0.8), mat("st_green", 0x2f7a68, 0.8),
             mat("st_white", 0xe8e2d0, 0.8), mat("st_yellow", 0xd9a436, 0.8), wood]
    red, black, green, white, yellow = paint[:5]
    rnd = random.Random(9)
    poles = [(-19, 0, 8.5), (-14, 1.5, 11.0), (-9, 0, 7.0), (-4, -1.0, 13.0), (1, 0.5, 9.5), (6, -0.5, 10.5), (11, 1.0, 6.5), (16, 0, 9.0), (21, 1.5, 7.5)]
    for x, z, high in poles:
        k.turned(wood, [(0.62, -0.3), (0.45, high), (0.1, high)], 10, at=(x, 0, z))
        y = 0.5
        while y + 1.5 < high:
            tall = rnd.uniform(1.4, 2.1)
            tall = min(tall, high - y - 0.2)
            body = rnd.choice((wood, wood, red, black, green))
            k.box(body, (1.1, tall, 0.55), (x, y, z + 0.35), taper=0.92)
            eye = y + tall * 0.66
            for s in (-1, 1):                                  # great eyes under heavy brows
                k.box(white, (0.34, 0.26, 0.08), (x + s * 0.27, eye, z + 0.65))
                k.box(black, (0.13, 0.15, 0.06), (x + s * 0.27, eye + 0.05, z + 0.7))
                k.box(black, (0.46, 0.12, 0.12), (x + s * 0.28, eye + 0.3, z + 0.66))
            k.box(rnd.choice((red, black)), (0.72, 0.2, 0.1), (x, y + tall * 0.24, z + 0.66))
            if rnd.random() < 0.35:                            # a beak
                k.pipe(rnd.choice((yellow, black, red)), [(x, eye - 0.1, z + 0.6), (x, eye - 0.5, z + 1.45)], 0.24, 6, r1=0.05)
            k.box(rnd.choice((red, green, black, yellow)), (1.18, 0.14, 0.62), (x, y + tall - 0.14, z + 0.34))
            y += tall + 0.05
        if high > 8:                                           # outspread wings at the top
            colour = rnd.choice((black, red, green))
            for s in (-1, 1):
                k.poly(colour, (x + s * 0.4, high - 1.5, z + 0.2), (x + s * 2.5, high - 0.5, z + 0.2), (x + s * 2.5, high + 0.05, z + 0.2), (x + s * 0.4, high - 0.5, z + 0.2))
                k.poly(white, (x + s * 0.9, high - 1.05, z + 0.23), (x + s * 2.2, high - 0.45, z + 0.23), (x + s * 2.2, high - 0.25, z + 0.23), (x + s * 0.9, high - 0.75, z + 0.23))


def wetsuit(k):
    rock, rock2 = mat("st_rock", 0x77736c, 0.98), mat("st_rock2", 0x5e5b55, 0.98)
    skin = mat("st_bronze", 0x6f7a5e, 0.45, 0.6)
    k.turned(rock2, [(2.6, -1.5), (2.3, 0.2), (1.6, 0.9), (0.1, 1.0)], 9, scale=(1.0, 0.75))
    k.turned(rock, [(1.5, 0.6), (1.25, 1.55), (0.7, 1.95), (0.05, 2.0)], 7, at=(0.1, 0, 0), turn=0.4)
    top = 1.95
    k.ball(skin, 0.3, (0, top + 0.18, -0.1), (1.1, 0.8, 1.0))                       # sitting
    k.pipe(skin, [(0, top + 0.2, -0.1), (0, top + 0.95, 0.02)], 0.2, 8, r1=0.23)     # back, upright
    k.ball(skin, 0.18, (0, top + 1.33, 0.08), (1.0, 1.15, 1.0))
    k.pipe(skin, [(0, top + 1.45, -0.02), (0, top + 0.95, -0.2)], 0.1, 6, r1=0.04)   # her wet hair
    for s in (-1, 1):
        x = s * 0.15
        k.pipe(skin, [(x, top + 0.18, -0.05), (x * 1.2, top + 0.42, 0.55), (x, top - 0.1, 0.95)], 0.11, 7, r1=0.07)
        k.pipe(skin, [(s * 0.14, top - 0.1, 0.95), (s * 0.14, top - 0.14, 1.3)], 0.07, 6, r1=0.11)   # flippers
        k.pipe(skin, [(s * 0.24, top + 0.9, 0.02), (s * 0.36, top + 0.45, 0.18), (s * 0.2, top + 0.4, 0.5)], 0.06, 6)


def nine_oclock_gun(k):
    stone, dark = mat("st_granite", 0x9a958c, 0.95), mat("st_iron", 0x26272a, 0.5, 0.7)
    roof, brass = mat("st_copper", 0x6b4a3a, 0.7), mat("st_brass", 0xb08d3c, 0.4, 0.8)
    k.box(stone, (4.6, 0.7, 4.6), (0, 0, 0))
    for x in (-2.0, 2.0):
        for z in (-2.0, 2.0):
            k.box(stone, (0.55, 2.3, 0.55), (x, 0.7, z))
    k.box(stone, (4.7, 0.35, 4.7), (0, 3.0, 0))
    k.turned(roof, [(3.2, 3.35), (0.1, 4.6)], 4, turn=TAU / 8, angle=20)
    for i in range(17):                                     # the bars round it
        a = -2.0 + i * 0.25
        for p, q in (((a, 2.0), (a, 2.0)), ((a, -2.0), (a, -2.0)), ((2.0, a), (2.0, a)), ((-2.0, a), (-2.0, a))):
            k.pipe(dark, [(p[0], 0.7, p[1]), (q[0], 3.0, q[1])], 0.025, 4)
    k.box(dark, (0.9, 0.55, 1.5), (0, 0.7, -0.2))
    k.pipe(dark, [(0, 1.55, -1.3), (0, 1.62, 0.3)], 0.34, 12, r1=0.27)
    k.pipe(dark, [(0, 1.62, 0.3), (0, 1.68, 1.75)], 0.27, 12, r1=0.19)
    k.pipe(brass, [(0, 1.68, 1.72), (0, 1.69, 1.85)], 0.23, 12)


def birds(k):
    back, belly = mat("st_bird", 0x8d6a4c, 0.6), mat("st_birdbelly", 0xe4dccb, 0.6)
    black, beak = mat("st_black", 0x23201d, 0.8), mat("st_beak", 0x3a332c, 0.5)
    for x, turn in ((-4.6, 0.5), (4.6, -2.3)):
        c, s = math.cos(turn), math.sin(turn)

        def at(u, y, v):
            return (x + u * c - v * s, y, u * s + v * c)

        for side in (-0.55, 0.55):
            k.pipe(black, [at(side, 0.05, 0.2), at(side, 1.0, -0.15), at(side * 0.9, 1.9, 0.0)], 0.11, 6)
            for t in (-0.45, 0.0, 0.45):
                k.pipe(black, [at(side, 0.08, 0.2), at(side + t, 0.05, 1.0)], 0.07, 5)
        k.ball(back, 1.6, at(0, 3.0, -0.2), (1.0, 0.9, 1.15), 14, 10)
        k.ball(belly, 1.35, at(0, 2.7, 0.35), (1.0, 0.95, 1.1), 14, 10)
        k.ball(back, 1.0, at(0, 4.55, 0.85), (1.0, 0.95, 1.0), 14, 10)
        k.ball(belly, 0.62, at(0, 4.25, 1.4), (1.3, 0.9, 0.9))
        for side in (-1, 1):
            k.ball(black, 0.14, at(side * 0.7, 4.8, 1.45))
            k.ball(back, 0.9, at(side * 1.25, 3.0, -0.5), (0.35, 0.75, 1.5))
        k.pipe(beak, [at(0, 4.6, 1.75), at(0, 4.45, 2.55)], 0.28, 8, r1=0.03)
        k.pipe(back, [at(0, 3.0, -1.6), at(0, 3.9, -3.6)], 0.5, 6, r1=0.22, squash=0.35)


BUILD = {"totem-poles": totems, "girl-in-a-wetsuit": wetsuit, "nine-oclock-gun": nine_oclock_gun, "the-birds": birds}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])
