"""Petra's Treasury and Mount Rushmore for City Drive, each with the rock it is cut into.
  python cliffs.py OUT id     ( one a run; metres from each one's own middle; +z its front )
Places from OpenStreetMap; photos looked at only."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def crag(k, rnd, m, band, outline, high, shrink=0.25, rough=1.6, keep=None, step=6.0, levels=7):
    """A closed mass of rock over `outline` ( x, z ): broken sides drawing in toward a jagged top.
    keep( x, z ): points that stay true (the face something is carved in)."""
    ring = []
    for (ax, az), (bx, bz) in zip(outline, outline[1:] + outline[:1]):
        n = max(1, int(math.hypot(bx - ax, bz - az) / step))
        ring += [(ax + (bx - ax) * i / n, az + (bz - az) * i / n) for i in range(n)]
    cx = sum(p[0] for p in ring) / len(ring)
    cz = sum(p[1] for p in ring) / len(ring)
    tops = [1 + rnd.uniform(-0.09, 0.06) for _ in ring]
    rows = []
    for j in range(levels + 1):
        t = j / levels
        row = []
        for i, (x, z) in enumerate(ring):
            held = keep is not None and keep(x, z)
            s = 0 if held else shrink * t * t
            jag = 0 if held or j == 0 else rough
            row.append((x + (cx - x) * s + rnd.uniform(-jag, jag),
                        -1.0 if j == 0 else high * t * (tops[i] if j == levels else 1) + rnd.uniform(-0.8, 0.8),
                        z + (cz - z) * s + rnd.uniform(-jag, jag)))
        rows.append(row)
    n = len(ring)
    for j in range(levels):
        for i in range(n):
            a, b, c, d = rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]
            stone = band if j % 3 == 1 else m
            k.poly(stone, a, b, c)
            k.poly(stone, a, c, d)
    # the top: in toward the middle, a little higher
    top = rows[-1]
    inner = [((p[0] + cx) / 2, high * (1.02 + rnd.uniform(-0.06, 0.08)), (p[2] + cz) / 2) for p in top]
    peak = (cx, high * 1.08, cz)
    for i in range(n):
        j = (i + 1) % n
        k.poly(m, top[i], top[j], inner[j])
        k.poly(m, top[i], inner[j], inner[i])
        k.poly(m, inner[i], inner[j], peak)


def treasury(k):
    rnd = random.Random(12)
    rock, band = mat("cl_petra", 0xb4684a, 0.97), mat("cl_petra2", 0x9c5640, 0.97)
    pale, carved = mat("cl_treasury", 0xd38e68, 0.9), mat("cl_treasury2", 0xc27a58, 0.9)
    dark = mat("cl_door", 0x3a211a, 0.9)
    crag(k, rnd, rock, band, [(-32, -34), (32, -34), (32, -2.6), (-32, -2.6)], 50, 0.2, 1.4, keep=lambda x, z: z > -3 and abs(x) < 16)
    crag(k, rnd, rock, band, [(-36, -4), (-15.5, -4), (-19, 14), (-22, 34), (-36, 36)], 40, 0.3, 1.5)
    crag(k, rnd, rock, band, [(15.5, -4), (36, -4), (38, 30), (24, 32), (18, 14)], 36, 0.3, 1.5)

    def box(m, x, y, z, w, h, d):
        k.box(m, (w, h, d), (x, y, z))

    def column(x, y, z, tall, r):
        box(pale, x, y, z, r * 2.8, 0.45, r * 2.8)
        k.turned(pale, [(r * 1.1, y + 0.45), (r * 0.9, y + tall - 1.1), (r, y + tall - 1.0), (r * 1.6, y + tall - 0.25)], 12, at=(x, 0, z))
        box(pale, x, y + tall - 0.25, z, r * 3.4, 0.35, r * 3.4)

    def gable(x, y, z0, z1, w, rise):
        for z in (z0, z1):
            k.poly(carved, (x - w / 2, y, z), (x + w / 2, y, z), (x, y + rise, z))
        for s in (-1, 1):
            k.poly(pale, (x + s * w / 2, y, z0), (x + s * w / 2, y, z1), (x, y + rise, z1), (x, y + rise, z0))

    box(carved, 0, -0.5, -2.2, 27, 40.5, 1.4)                     # the face cut back into the cliff
    box(pale, 0, -0.5, 0.4, 26, 0.9, 4.0)                         # the step
    for x in (-10.4, -6.2, -2.6, 2.6, 6.2, 10.4):
        column(x, 0.4, 0.6, 13.2, 0.72)
    box(dark, 0, 0.4, -1.55, 3.2, 8.4, 0.2)
    for x in (-8.3, 8.3):
        box(dark, x, 0.4, -1.55, 1.9, 4.6, 0.2)
    box(pale, 0, 13.6, -0.3, 24.4, 1.5, 2.8)                      # the entablature
    box(carved, 0, 15.1, -0.4, 25.2, 0.6, 3.0)
    gable(0, 15.7, -1.6, 1.0, 12.4, 3.4)
    box(carved, 0, 19.1, -1.0, 24.4, 2.2, 1.6)
    # the upper floor: a broken gable either side of the round pavilion
    for s in (-1, 1):
        for x in (6.2, 10.6):
            column(s * x, 21.3, -0.2, 9.0, 0.55)
        box(pale, s * 8.4, 30.3, -0.6, 7.4, 1.2, 2.2)
        k.poly(carved, (s * 12.1, 31.5, 0.5), (s * 4.7, 31.5, 0.5), (s * 4.7, 35.0, 0.5))
        k.poly(pale, (s * 12.1, 31.5, 0.5), (s * 4.7, 35.0, 0.5), (s * 4.7, 35.0, -1.7), (s * 12.1, 31.5, -1.7))
        box(carved, s * 8.4, 21.3, -1.0, 2.0, 5.5, 0.8)            # the worn figures
        k.ball(carved, 0.6, (s * 8.4, 27.4, -0.8))
    k.turned(dark, [(2.5, 21.3), (2.5, 29.4)], 16, at=(0, 0, -0.6))
    for i in range(8):
        a = TAU * i / 8
        column(math.cos(a) * 3.3, 21.3, -0.6 + math.sin(a) * 3.3, 8.6, 0.42)
    k.turned(pale, [(4.1, 29.9), (4.2, 31.0), (3.9, 31.2), (0.7, 34.8), (0.9, 35.4), (1.1, 36.3), (0.5, 37.2), (0.05, 38.2)], 20, at=(0, 0, -0.6))


def rushmore(k):
    rnd = random.Random(5)
    rock, band = mat("cl_rock", 0x9b9387, 0.98), mat("cl_cliff", 0x837b70, 0.98)
    face, scree = mat("cl_face", 0xcfc6b6, 0.9), mat("cl_scree", 0x8d867b, 0.99)
    crag(k, rnd, rock, band, [(-62, -52), (52, -52), (56, -14), (36, -1), (-36, -1), (-58, -12)], 60, 0.28, 2.4,
         keep=lambda x, z: z > -2 and abs(x) < 34, step=7.0, levels=8)
    crag(k, rnd, scree, scree, [(-48, -6), (40, -6), (46, 16), (10, 30), (-30, 26), (-54, 10)], 22, 0.6, 2.6, step=6.0, levels=5)
    shade, line = mat("cl_shade", 0x8f877a, 0.95), mat("cl_line", 0x6e675c, 0.95)

    def face_at(x, y, z, r, turn, nod, who):
        """One president, 2r tall, looking out of the rock, turned and bowed a little."""
        ct, st, cn, sn = math.cos(turn), math.sin(turn), math.cos(nod), math.sin(nod)

        def p(u, v, w):
            v, w = v * cn - w * sn, v * sn + w * cn
            return (x + (u * ct + w * st) * r, y + v * r, z + (w * ct - u * st) * r)

        def oval(m, u, v, w, su, sv, sw, segs=14):
            k.grid(m, [[p(u + su * math.cos(b) * math.sin(a), v + sv * math.sin(b), w + sw * math.cos(b) * math.cos(a))
                        for a in [TAU * j / segs for j in range(segs)]]
                       for b in [math.pi / 2 - math.pi * i / 10 for i in range(11)]], True, 60)

        def bar(m, pts, thick, t1=None):
            k.pipe(m, [p(*q) for q in pts], thick * r, 6, r1=None if t1 is None else t1 * r)

        oval(face, 0, 0.06, 0, 0.68, 0.9, 0.62, 20)                       # the skull
        oval(face, 0, -0.38, 0.14, 0.52, 0.5, 0.52)                       # the jaw
        for s in (-1, 1):
            oval(shade, s * 0.27, 0.17, 0.57, 0.19, 0.11, 0.08)           # the socket
            oval(face, s * 0.27, 0.15, 0.6, 0.11, 0.05, 0.07)             # the eye
            oval(line, s * 0.27, 0.15, 0.665, 0.035, 0.035, 0.02, 8)
            oval(face, s * 0.36, -0.1, 0.48, 0.2, 0.15, 0.17)             # the cheek
            bar(face, [(s * 0.05, 0.28, 0.72), (s * 0.3, 0.33, 0.68), (s * 0.52, 0.24, 0.52)], 0.075, 0.05)
        bar(face, [(0, 0.3, 0.64), (0, 0.0, 0.8), (0, -0.14, 0.89)], 0.055, 0.105)          # the nose
        for s in (-1, 1):
            oval(face, s * 0.09, -0.16, 0.76, 0.08, 0.065, 0.08, 8)
        bar(line, [(-0.24, -0.38, 0.64), (0, -0.36, 0.71), (0.24, -0.38, 0.64)], 0.02)
        bar(face, [(-0.2, -0.33, 0.64), (0, -0.31, 0.71), (0.2, -0.33, 0.64)], 0.04)
        bar(face, [(-0.19, -0.44, 0.63), (0, -0.45, 0.69), (0.19, -0.44, 0.63)], 0.045)
        oval(face, 0, -0.66, 0.46, 0.25, 0.17, 0.22)                      # the chin
        if who == "washington":                                           # the swept-back wig and its roll
            oval(face, 0, 0.66, -0.06, 0.7, 0.42, 0.64)
            for s in (-1, 1):
                for i in range(3):
                    oval(face, s * 0.68, 0.14 - i * 0.24, -0.02 - i * 0.05, 0.2, 0.15, 0.36)
            oval(face, 0, -0.98, 0.14, 0.56, 0.22, 0.4)                    # the stock at his throat
        elif who == "jefferson":
            oval(face, 0, 0.7, -0.04, 0.76, 0.4, 0.66)
            for s in (-1, 1):
                oval(face, s * 0.66, -0.12, -0.08, 0.26, 0.62, 0.36)
        elif who == "roosevelt":
            oval(shade, 0, 0.78, -0.08, 0.7, 0.28, 0.6)
            bar(shade, [(-0.36, -0.22, 0.66), (0, -0.26, 0.78), (0.36, -0.22, 0.66)], 0.085)   # the moustache
            bar(shade, [(-0.36, -0.22, 0.66), (-0.45, -0.38, 0.6)], 0.075, 0.02)
            bar(shade, [(0.36, -0.22, 0.66), (0.45, -0.38, 0.6)], 0.075, 0.02)
            for s in (-1, 1):                                              # his spectacles
                k.pipe(line, [p(s * 0.27 + 0.19 * math.cos(TAU * i / 14), 0.13 + 0.14 * math.sin(TAU * i / 14), 0.74) for i in range(15)], 0.014 * r, 4)
            bar(line, [(-0.08, 0.16, 0.76), (0.08, 0.16, 0.76)], 0.012)
        else:                                                              # Lincoln: his forelock and chin beard
            oval(shade, 0, 0.72, -0.02, 0.72, 0.36, 0.64)
            for s in (-1, 1):
                oval(shade, s * 0.64, 0.14, -0.04, 0.2, 0.46, 0.36)
                bar(shade, [(s * 0.62, -0.05, 0.14), (s * 0.5, -0.5, 0.34), (s * 0.22, -0.74, 0.54), (0, -0.78, 0.6)], 0.12)
            oval(shade, 0, -0.82, 0.38, 0.32, 0.22, 0.3)

    for x, y, z, r, turn, nod, who in [(-23, 43, 2.6, 10.0, -0.25, 0.0, "washington"), (-7, 40, 0.6, 9.0, 0.3, -0.18, "jefferson"),
                                       (7, 39, -1.0, 8.2, -0.08, 0.06, "roosevelt"), (22, 39, 1.4, 9.4, -0.32, 0.1, "lincoln")]:
        face_at(x, y, z, r, turn, nod, who)
        k.pipe(rock, [(x, y - r * 1.9, z - 3.5), (x, y - r * 0.7, z - 1.5)], r * 0.8, 9, r1=r * 0.45)


BUILD = {"petra-treasury": treasury, "mount-rushmore": rushmore}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])
