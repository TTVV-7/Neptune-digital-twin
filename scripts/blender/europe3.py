"""The Atomium, Copenhagen's Little Mermaid and the Angel of the North for City Drive.
  python europe3.py OUT id     ( one a run; metres from each one's own middle; +z its front )
Places from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def atomium(k):
    steel, trim = mat("eu_steel", 0xcfd6dd, 0.18, 0.9), mat("eu_steel2", 0x8d97a1, 0.3, 0.9)
    dark, stone = mat("eu_glass", 0x2b3940, 0.3), mat("eu_plinth", 0x9a958c, 0.9)
    base, rise, ring = 11.0, 28.0, 39.6
    pts = [(0, base, 0)]
    for level, turn in ((1, 0.0), (2, TAU / 6)):
        for i in range(3):
            a = math.pi / 2 + TAU * i / 3 + turn
            pts.append((math.cos(a) * ring, base + rise * level, math.sin(a) * ring))
    pts.append((0, base + rise * 3, 0))
    edges = [(0, 1), (0, 2), (0, 3), (7, 4), (7, 5), (7, 6)]
    for i in (1, 2, 3):                     # each lower corner to the two upper ones beside it
        near = sorted((4, 5, 6), key=lambda j: math.dist(pts[i], pts[j]))[:2]
        edges += [(i, j) for j in near]
    for a, b in edges:
        k.pipe(steel, [pts[a], pts[b]], 1.6, 10)
    mid = (0, base + rise * 1.5, 0)
    for p in pts:                           # the eight out to the middle one
        k.pipe(trim, [p, mid], 1.4, 8)
    for p in pts + [mid]:
        k.ball(steel, 9.0, p, (1, 1, 1), 24, 16)
        k.turned(dark, [(9.06, -0.7), (9.1, 0.7)], 24, at=p)
        k.turned(trim, [(8.0, 4.1), (7.9, 4.45)], 24, at=p)
    for i in (1, 2, 3):                     # the legs under the lower three
        x, y, z = pts[i]
        for s in (-1, 1):
            k.pipe(trim, [(x * 1.12 + s * 5 * z / ring, -0.3, z * 1.12 - s * 5 * x / ring), (x, y - 6, z)], 0.9, 8)
    k.turned(stone, [(14, -0.3), (13.5, 0.8), (0.1, 0.8)], 32)
    k.turned(dark, [(8, 0.8), (8, 3.6), (8.6, 4.0), (0.1, 4.0)], 32)


def angel(k):
    rust, rib = mat("eu_rust", 0x9a5434, 0.85, 0.3), mat("eu_rust2", 0x7c4028, 0.9, 0.3)
    # the body: feet together, chest out, a plain head
    k.turned(rust, [(0.9, -0.3), (1.0, 1.0), (1.5, 6.0), (1.9, 10.5), (2.6, 14.5), (2.3, 15.6), (0.8, 16.4)], 14, scale=(1.0, 0.6))
    k.ball(rust, 1.25, (0, 17.9, 0.2), (0.9, 1.25, 0.95), 12, 10)
    for i in range(10):
        a = TAU * i / 10
        k.pipe(rib, [(math.cos(a) * r, y, math.sin(a) * r * 0.6) for r, y in ((1.02, 0.4), (1.55, 6.0), (1.95, 10.5), (2.66, 14.5), (2.35, 15.6))], 0.1, 4)
    # the wings, 54 m from tip to tip and a little forward
    for s in (-1, 1):
        def edge(t, y_in, y_out):
            return (s * (2.0 + 25.0 * t), y_in + (y_out - y_in) * t, 0.2 + 1.9 * t * t)
        n = 12
        for i in range(n):
            a, b = i / n, (i + 1) / n
            k.poly(rust, edge(a, 11.0, 13.4), edge(b, 11.0, 13.4), edge(b, 15.8, 15.6), edge(a, 15.8, 15.6))
        for i in range(n + 1):
            t = i / n
            lo, hi = edge(t, 10.85, 13.3), edge(t, 15.95, 15.7)
            k.pipe(rib, [(lo[0], lo[1], lo[2] + 0.3), (hi[0], hi[1], hi[2] + 0.3)], 0.16, 4)
            k.pipe(rib, [(lo[0], lo[1], lo[2] - 0.3), (hi[0], hi[1], hi[2] - 0.3)], 0.16, 4)
        for y_in, y_out in ((11.0, 13.4), (15.8, 15.6)):
            k.pipe(rib, [edge(i / n, y_in, y_out) for i in range(n + 1)], 0.24, 6)


BUILD = {"atomium": atomium, "angel-of-the-north": angel}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    BUILD[name](k)
    export(os.path.join(out, name + ".glb"), [k.node(name, 6, ground=False)])
