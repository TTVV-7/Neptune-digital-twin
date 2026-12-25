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


# The cliff line both temples are cut into, south to north ( z, x ), and how tall the rock stands along it
# ( z, at the face, at the crest behind ). Behind is west: toward -x.
LINE = [(95, -30), (40, -12), (18.3, -5.5), (-18.3, 4.7), (-70, 22), (-120, 34), (-138, 44.5), (-162, 58.5), (-195, 70), (-235, 66)]
TALL = [(95, 0, 0), (60, 14, 22), (26, 30.2, 37), (-22, 30.2, 37), (-45, 19, 30), (-90, 14, 27), (-128, 13.8, 24), (-168, 13.8, 22), (-200, 10, 17), (-235, 0, 0)]


def along(rows, z, k):
    if z >= rows[0][0]:
        return rows[0][k]
    for a, b in zip(rows, rows[1:]):
        if z >= b[0]:
            return a[k] + (b[k] - a[k]) * (a[0] - z) / (a[0] - b[0])
    return rows[-1][k]


def ridge(k, m, band):
    """One closed mountain of rock: sheer at the temples' fronts, rounding away to the desert behind."""
    zs = sorted({95 - i * 6 for i in range(56)} | {z for z, _ in LINE} | {z for z, _, _ in TALL}, reverse=True)
    # ( how far behind the face, how much of the way from the face's height to the crest's, what's left of it )
    deep = [(0.3, 0.0, 1.0), (3, 0.45, 1.0), (9, 0.8, 1.0), (18, 1.0, 1.0), (30, 1.0, 0.97), (46, 1.0, 0.84), (64, 1.0, 0.62), (84, 1.0, 0.36), (104, 1.0, 0.14), (122, 1.0, 0.0)]
    rows = []
    for i, z in enumerate(zs):
        face, crest, x = along(TALL, z, 1), along(TALL, z, 2), along(LINE, z, 1)
        temple = -20 < z < 20 or -166 < z < -136
        row = []
        for j, (d, t, left) in enumerate(deep):
            jag = math.sin(i * 1.9 + j * 2.3) * 0.6 + math.sin(i * 0.53 - j * 1.1) * 0.8
            y = (face + (crest - face) * t) * left + jag * (0 if j == 0 else 1.2) * min(1, crest / 10) * (left > 0)
            off = 0 if temple and j < 2 else math.sin(i * 2.7 + j) * 1.1
            row.append((x - d - off * (j > 0), max(-1.0, y) if left > 0 else -1.0, z))
        rows.append(row)
    for i in range(len(rows) - 1):
        a, b = rows[i], rows[i + 1]
        for j in range(len(deep) - 1):
            k.poly(m, a[j], b[j], b[j + 1])
            k.poly(m, a[j], b[j + 1], a[j + 1])
    # the face itself: sheer where a temple is cut in it, a broken slope of fallen rock between them
    faces = []
    for i, z in enumerate(zs):
        top = rows[i][0]
        out = min(1.0, max(0.0, min(abs(z) - 20, abs(z + 151) - 15) / 16))
        levels = []
        for n, t in enumerate((0.0, 0.3, 0.55, 0.8)):
            jag = math.sin(i * 2.1 + n * 1.7) * 1.3 + math.sin(i * 0.7 - n) * 0.9
            x = top[0] + out * ((1 - t) * (1 - t) * along(TALL, z, 1) * 0.6 + jag)
            levels.append((x, -1.0 if n == 0 else top[1] * t, z))
        faces.append(levels + [top])
    for i in range(len(faces) - 1):
        a, b = faces[i], faces[i + 1]
        for n in range(4):
            stone = m if n % 2 else band
            k.poly(stone, a[n], b[n], b[n + 1])
            k.poly(stone, a[n], b[n + 1], a[n + 1])
    for levels, row in ((faces[0], rows[0]), (faces[-1], rows[-1])):
        for p, q in zip(levels, levels[1:]):
            k.poly(m, (p[0], -1, p[2]), (q[0], -1, q[2]), q, p)
    for row in (rows[0], rows[-1]):
        for p, q in zip(row, row[1:]):
            k.poly(m, (p[0], -1, p[2]), (q[0], -1, q[2]), q, p)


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
    ridge(k, rock, mat("ab_band", 0x9d7a50, 0.98))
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
