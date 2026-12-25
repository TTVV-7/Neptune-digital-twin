"""Stanley Park's sights for City Drive.
  python stanley.py OUT id     ( one a run; metres from each one's own middle; +z its front )
Places from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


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


BUILD = {"girl-in-a-wetsuit": wetsuit, "nine-oclock-gun": nine_oclock_gun}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])
