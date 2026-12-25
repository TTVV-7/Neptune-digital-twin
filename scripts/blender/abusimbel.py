"""Abu Simbel for City Drive: the Great Temple's four seated colossi in their cliff, and Nefertari's temple beside it.
  python abusimbel.py OUT id    ( x east, z south, metres from 22.336891, 31.62545; heading 90 in icon-places.js )
Places from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from island import Block  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


def frustum(f, m, u0, u1, v0, v1, y0, y1, du=0.0, dv=0.0):
    low = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    high = [(u0 + du, v0 + dv), (u1 - du, v0 + dv), (u1 - du, v1 - dv), (u0 + du, v1 - dv)]
    for i in range(4):
        j = (i + 1) % 4
        f.quad(m, (low[i][0], y0, low[i][1]), (low[j][0], y0, low[j][1]), (high[j][0], y1, high[j][1]), (high[i][0], y1, high[i][1]))
    f.quad(m, *[(u, y1, v) for u, v in high])


def hill(f, m, half, deep, high, front, seed):
    """The rock over a temple: rounded, sheer at its face."""
    n, rows = 24, []
    for j in range(8):
        t = j / 7
        row = []
        for i in range(n + 1):
            a = math.pi * i / n
            jag = 1 + 0.07 * math.sin(i * 2.3 + j * 1.7 + seed) + 0.05 * math.sin(i * 5.1 + seed * 3)
            wide = math.cos(t * math.pi / 2 * 0.94)
            row.append(f.at(-math.cos(a) * half * wide * jag, -1 + (high + 1) * math.sin(t * math.pi / 2) * (1 if 0 < i < n else 0.9), front + math.sin(a) * deep * wide * jag + t * 3))
        rows.append(row)
    f.k.grid(m, rows, angle=25)


def build(name):
    k = Kit()
    sand = mat("ab_sand", 0xc9a06c, 0.95)
    rock = mat("ab_rock", 0xb08a5e, 0.98)
    pale = mat("ab_pale", 0xd9b888, 0.9)
    dark = mat("ab_door", 0x3a2a1c, 0.9)

    def colossus(f, u, broken=False):
        def box(m, a, b, y0, y1, v0, v1, du=0.0, dv=0.0):
            frustum(f, m, u + a, u + b, v0, v1, y0, y1, du, dv)
        box(pale, -3.3, 3.3, 0, 2.2, -8.6, -1)
        box(sand, -3.0, 3.0, 2.2, 7.4, -4.4, -1)                 # the throne
        for s in (-1.45, 1.45):
            box(pale, s - 1.0, s + 1.0, 2.2, 8.2, -7.2, -5.2, 0.12, 0.1)  # shins
            box(pale, s - 1.1, s + 1.1, 2.2, 3.0, -8.4, -6.8)          # feet
            box(pale, s - 1.15, s + 1.15, 7.4, 9.0, -7.3, -2.6)        # thighs
        if broken:
            box(sand, -2.6, 2.6, 9, 10.8, -4, -1.4, 0.7, 0.3)
            box(pale, -2.2, 0.8, 2.2, 4.2, -11, -9, 0.4, 0.4)          # the fallen head
            return
        box(pale, -2.4, 2.4, 9.0, 15.0, -4.2, -1.6, -0.35, 0)          # body
        for s in (-1, 1):
            box(pale, s * 3.0 - 0.6, s * 3.0 + 0.6, 10.2, 15.0, -3.8, -2.0)   # upper arm
            box(pale, s * 2.4 - 0.55, s * 2.4 + 0.55, 9.0, 10.3, -6.6, -3.0)  # forearm along the thigh
        box(pale, -0.9, 0.9, 15.0, 15.8, -3.9, -2.2)
        box(sand, -2.7, 2.7, 15.4, 18.9, -3.0, -1.2, 0.9, 0)          # the headcloth, spreading to the shoulders
        box(pale, -1.45, 1.45, 15.7, 18.6, -4.4, -2.4, 0.2, 0.15)     # face
        box(sand, -0.3, 0.3, 14.4, 15.8, -4.5, -4.0)                  # beard
        box(dark, -0.95, -0.35, 17.35, 17.65, -4.45, -4.38)
        box(dark, 0.35, 0.95, 17.35, 17.65, -4.45, -4.38)
        box(sand, -1.7, 1.7, 18.6, 19.4, -4.3, -1.6)
        p = f.at(u, 19.4, -3.0)
        f.k.turned(pale, [(1.35, 0), (1.55, 1.2), (0.85, 2.2), (0.4, 2.9), (0.05, 3.2)], 10, at=p, angle=40)

    # the Great Temple, facing east-north-east over the lake
    f = Block(k, 0, 0, 105.7)
    hill(f, rock, 34, 46, 33, 0.4, 1.0)
    frustum(f, sand, -19, 19, -1.2, 0.6, -1, 29, 2.4, 0.3)
    frustum(f, pale, -17.2, 17.2, -2.0, -0.4, 29, 30.6, -0.5, -0.2)
    for i in range(20):
        u = -15.8 + i * 1.66
        frustum(f, sand, u - 0.5, u + 0.5, -2.2, -1.4, 30.6, 32.0, 0.12, 0.1)
    f.quad(dark, (-1.7, 0, -1.3), (1.7, 0, -1.3), (1.6, 7.5, -1.15), (-1.6, 7.5, -1.15))
    f.quad(dark, (-2.2, 14, -1.05), (2.2, 14, -1.05), (2.2, 21, -0.9), (-2.2, 21, -0.9))
    frustum(f, pale, -0.9, 0.9, -2.0, -1.0, 14, 19.5, 0.2, 0.2)
    for i, u in enumerate((-13.0, -6.0, 6.0, 13.0)):
        colossus(f, u, broken=i == 1)
    # Nefertari's smaller temple, a hundred and more metres north: six standing figures between buttresses
    g = Block(k, 52, -150, 120)
    hill(g, rock, 22, 30, 17, 0.4, 4.0)
    frustum(g, sand, -14, 14, -0.8, 0.6, -1, 13, 1.4, 0.2)
    frustum(g, pale, -13, 13, -1.4, -0.2, 13, 14, -0.3, -0.1)
    g.quad(dark, (-1.2, 0, -0.9), (1.2, 0, -0.9), (1.1, 5.5, -0.8), (-1.1, 5.5, -0.8))
    for u in (-12.3, -8.3, -4.3, 2.3, 6.3, 10.3):
        frustum(g, sand, u - 0.5, u + 0.1, -2.6, -0.6, -0.5, 12.6, 0.1, 0.6)
    for u in (-10.3, -6.3, -2.8, 2.8, 6.3 + 2.0, 8.3 - 4.0):
        frustum(g, pale, u - 0.7, u + 0.7, -1.9, -0.8, 0, 5.4, 0.25, 0.1)
        frustum(g, pale, u - 1.0, u + 1.0, -1.7, -0.8, 5.4, 8.0, 0.1, 0.05)
        frustum(g, pale, u - 0.6, u + 0.6, -2.0, -0.8, 8.0, 9.5, 0.1, 0.1)
        frustum(g, sand, u - 0.3, u + 0.3, -1.6, -0.9, 9.5, 11.2, 0.15, 0.1)
    return k.node(name, 6, ground=False)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
