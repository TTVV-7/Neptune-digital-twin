"""The stacked boxes of the New Museum on the Bowery and the folded glass building that joined them. For City Drive: new-york.py makes it.
Metres, y up, +x uptown along the Bowery, +z away from it; the outline is the city's own (NYC Open Data), the rest from photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import Kit, mix  # noqa: E402
from new_york_harbor import words  # noqa: E402
from new_york_midtown import y  # noqa: E402

LEAN = 0.09    # the lot's sides aren't square to the street


def new_museum():
    # Seven boxes set one on another, each pushed a little aside from the one below so that light comes in along its edge, all in a skin of
    # aluminium mesh; and beside them, folded to lean on them, the glass wing with its stair behind the fold.
    k = Kit()
    skin, seam, cap, under = mat("nm_lattice", 0xB3B4B1, 0.55, 0.3), mat("nm_seam", 0x8F918F, 0.6, 0.3), mat("nm_cap", 0xD3D4D1, 0.5, 0.35), mat("nm_under", 0x9A9C9A, 0.6, 0.3)
    behind, roof, sky = mat("nm_glazing", 0x7C8386, 0.3, 0.3), mat("nm_roof", 0x8D8D88, 0.95), mat("nm_sky", 0xBFD0D4, 0.15, 0.3)
    clear, frame, white, floor, ink = mat("nm_shop", 0xC4D4D2, 0.06, 0.1, alpha=0.22), mat("nm_frame", 0xDDDEDB, 0.5, 0.2), mat("nm_inside", 0xE9E8E2, 0.8), mat("nm_floor", 0xA6A6A1, 0.55), mat("nm_letters", 0xF2F2EE, 0.6)
    lamp, dark = mat("nm_door_beam_w", 0xFFF3DD, 0.5), mat("nm_shade", 0x3C4143, 0.4, 0.3)
    sheets = [mat("nm_sheet", 0xAAB8BE, 0.26, 0.5), mat("nm_sheet2", 0xB8C5CA, 0.22, 0.55), mat("nm_sheet3", 0x9DACB2, 0.3, 0.48)]
    fold, line, side, glass = mat("nm_fold", 0xA3B1AD, 0.22, 0.35), mat("nm_line", 0xD9E0E1, 0.4, 0.4), mat("nm_side", 0xB7BAB8, 0.7, 0.15), mat("nm_glazing2", 0xA3B2B8, 0.2, 0.5)

    def at(s, v, z):
        """s to the right as seen from the street, v up, z into the lot."""
        return (-s - LEAN * z, y(v), z)

    def quad(m, *pts):
        k.poly(m, *[at(*p) for p in pts])

    def strip(m, a, b, w, off=(0, 0, 0)):
        """A thin line from a to b on a face, lifted off it."""
        (s0, v0, z0), (s1, v1, z1) = a, b
        long = math.dist(a, b)
        if abs(s1 - s0) + abs(z1 - z0) < 1e-6:     # upright
            ds, dz = (w / 2, 0) if off[2] else (0, w / 2)
            p = [(s0 - ds, v0, z0 - dz), (s0 + ds, v0, z0 + dz), (s1 + ds, v1, z1 + dz), (s1 - ds, v1, z1 - dz)]
        else:
            p = [(s0, v0 - w / 2, z0), (s1, v1 - w / 2, z1), (s1, v1 + w / 2, z1), (s0, v0 + w / 2, z0)]
        p = [(a + off[0], b + off[1], c + off[2]) for a, b, c in p]
        quad(m, *(p if off[2] < 0 or off[0] > 0 else p[::-1]))
        return long

    # ---- The boxes: [ s0, s1, z0, z1, v0, v1 ].
    boxes = [(-11.3, 11.3, 0, 31, 4.4, 12.0), (-8.3, 11.0, 0.7, 31, 12.0, 18.3), (-7.4, 10.6, 1.6, 30, 18.3, 23.5), (-9.4, 8.4, 0.2, 25, 23.5, 33.9),
             (-8.9, 5.9, 1.4, 22, 33.9, 41.6), (-6.0, 6.9, 3.2, 18, 41.6, 52.0)]
    for i, (s0, s1, z0, z1, v0, v1) in enumerate(boxes):
        n = max(2, round((v1 - v0) / 2.6))
        rows = []
        for j in range(n + 1):
            v = mix(v0, v1, j / n)
            rows.append([at(s0, v, z0), at(mix(s0, s1, 0.5), v, z0), at(s1, v, z0), at(s1, v, mix(z0, z1, 0.5)), at(s1, v, z1), at(mix(s0, s1, 0.5), v, z1), at(s0, v, z1), at(s0, v, mix(z0, z1, 0.5))])
        k.grid(skin, rows, closed=True, angle=30)
        quad(under, (s0, v0, z0), (s1, v0, z0), (s1, v0, z1), (s0, v0, z1))
        quad(roof, (s0, v1 - 0.25, z1), (s1, v1 - 0.25, z1), (s1, v1 - 0.25, z0), (s0, v1 - 0.25, z0))
        # A bright rim round its top and foot, seams up its sides.
        for v, w in ((v1 - 0.05, 0.16), (v0 + 0.06, 0.1)):
            strip(cap, (s0, v, z0), (s1, v, z0), w, (0, 0, -0.02))
            strip(cap, (s1, v, z0), (s1, v, z1), w, (0.02, 0, 0))
            strip(cap, (s0, v, z0), (s0, v, z1), w, (-0.02, 0, 0))
        for a in range(1, round((s1 - s0) / 1.9)):
            s = mix(s0, s1, a / round((s1 - s0) / 1.9))
            strip(seam, (s, v0 + 0.12, z0), (s, v1 - 0.14, z0), 0.025, (0, 0, -0.012))
        for a in range(1, round((z1 - z0) / 1.9)):
            z = mix(z0, z1, a / round((z1 - z0) / 1.9))
            for s, o in ((s1, 0.012), (s0, -0.012)):
                strip(seam, (s, v0 + 0.12, z), (s, v1 - 0.14, z), 0.025, (o, 0, 0))
        for a in range(1, n):
            v = mix(v0, v1, a / n)
            strip(seam, (s0, v, z0), (s1, v, z0), 0.02, (0, 0, -0.011))
        # Where the one below looks out from under it, a strip of glass in its roof.
        if i + 1 < len(boxes):
            t0, t1, u0 = boxes[i + 1][0], boxes[i + 1][1], boxes[i + 1][2]
            for a, b in ((s0 + 0.4, t0 - 0.2), (t1 + 0.2, s1 - 0.4)):
                if b - a > 1:
                    quad(sky, (a, v1 + 0.02, z1 - 4), (b, v1 + 0.02, z1 - 4), (b, v1 + 0.02, u0 + 1), (a, v1 + 0.02, u0 + 1))
    # Windows that show dimly through the mesh.
    s0, s1, z0, z1 = boxes[3][:4]
    for a in range(5):
        v = 25.0 + a * 0.42
        strip(behind, (s0 + 0.5, v, z0), (s1 - 0.8, v, z0), 0.27, (0, 0, -0.014))
        strip(behind, (s1, v, z0 + 1.0), (s1, v, z0 + 15), 0.27, (0.014, 0, 0))
    s0, s1, z0, z1 = boxes[5][:4]
    for a in range(6):
        v = 43.0 + a * 0.45
        strip(behind, (s0 + 0.6, v, z0), (s0 + 6.6, v, z0), 0.27, (0, 0, -0.014))
        strip(behind, (s0, v, z0 + 0.6), (s0, v, z1 - 5), 0.27, (-0.014, 0, 0))

    # ---- The hall behind glass along the street.
    quad(floor, (-11.3, 0.1, 0.1), (11.3, 0.1, 0.1), (11.3, 0.1, 13), (-11.3, 0.1, 13))
    quad(white, (-11.2, 0.1, 13), (11.2, 0.1, 13), (11.2, 4.4, 13), (-11.2, 4.4, 13))
    for s in (-11.25, 11.25):
        p = [(s, 0.1, 0.3), (s, 0.1, 13), (s, 4.4, 13), (s, 4.4, 0.3)]
        quad(white, *(p if s < 0 else p[::-1])); quad(white, *(p[::-1] if s < 0 else p))
    quad(white, (-11.3, 4.36, 0.1), (11.3, 4.36, 0.1), (11.3, 4.36, 13), (-11.3, 4.36, 13))
    for r in range(4):
        for a in range(7):
            s = -9.6 + a * 3.2
            quad(lamp, (s - 1.1, 4.33, 1.6 + r * 3), (s + 1.1, 4.33, 1.6 + r * 3), (s + 1.1, 4.33, 1.78 + r * 3), (s - 1.1, 4.33, 1.78 + r * 3))
    F = lambda s, v, d=0.0: at(s, v - y(0), -d)  # noqa: E731
    for s, w in ((-9, 2.6), (-2.5, 3.2), (4.0, 3.0)):
        k.box(white, (w, 1.05, 0.8), (s, y(0.1), -8.5), F)
    for s in (-10.0, -4.7, 0.6, 5.9, 10.4):
        k.box(white, (0.34, 4.3, 0.34), (s, y(0.05), -1.6), F)
    k.box(frame, (22.6, 0.12, 0.12), (0, y(0), 0.0), F)
    k.box(frame, (22.6, 0.16, 0.14), (0, y(4.24), 0.0), F)
    cuts = [-11.3, -9.0, -7.9, -5.2, -2.5, 0.2, 2.9, 5.0, 6.05, 7.1, 9.2, 11.3]
    for s in cuts:
        k.box(frame, (0.07, 4.3, 0.1), (s, y(0), 0.0), F)
    k.box(frame, (22.6, 0.06, 0.08), (0, y(3.0), 0.0), F)
    for a, b in zip(cuts, cuts[1:]):
        quad(clear, (a, 0.1, 0), (b, 0.1, 0), (b, 4.3, 0), (a, 4.3, 0))
    for s in (5.9, 6.2):
        k.box(dark, (0.04, 1.1, 0.05), (s, y(0.7), 0.08), F)
    words(k, ink, F, "NEW MUSEUM", 6.6, 3.28, 0.72, 0.06)
    quad(floor, (-11.3, 0.03, -1.5), (25.9, 0.03, -1.5), (25.9, 0.03, 8.6), (-11.3, 0.03, 8.6))

    # ---- The wing. Its front from the fold to its far side, in upright sheets; under the fold a slanting wall of glass that leans back to the boxes.
    A, C, R = (10.9, 23.6, 0.6), (11.4, 0.05, 8.4), 25.9
    foot, high = 20.6, [(10.9, 23.6), (16.6, 29.2), (R, 31.0)]
    low = lambda s: 23.6 * (foot - s) / (foot - 10.9) if s < foot else 0.05  # noqa: E731
    top = lambda s: mix(high[0][1], high[1][1], (s - 10.9) / 5.7) if s < 16.6 else mix(high[1][1], high[2][1], (s - 16.6) / (R - 16.6))  # noqa: E731
    front = lambda s: mix(0.6, 0.3, (s - 10.9) / (R - 10.9))  # noqa: E731
    cut = [10.9, 12.4, 13.8, 15.2, 16.6, 18.0, 19.4, foot, 21.9, 23.2, 24.6, R]
    for i, (a, b) in enumerate(zip(cut, cut[1:])):
        lo = [low(a), low(b)]
        hi = [top(a), top(b)]
        n = 6
        for j in range(n):
            p = [(a, mix(lo[0], hi[0], j / n), front(a)), (b, mix(lo[1], hi[1], j / n), front(b)), (b, mix(lo[1], hi[1], (j + 1) / n), front(b)), (a, mix(lo[0], hi[0], (j + 1) / n), front(a))]
            if hi[0] - lo[0] < 0.01:
                p = [p[0], p[1], p[2]] if j else p[:3]
            quad(sheets[(i * 5 + j * (i % 3 + 1)) % 3], *p)
        strip(line, (b, lo[1], front(b)), (b, hi[1], front(b)), 0.05, (0, 0, -0.03))
        for j in range(1, n):
            v0, v1 = mix(lo[0], hi[0], j / n), mix(lo[1], hi[1], j / n)
            strip(line, (a, v0, front(a)), (b, v1, front(b)), 0.03, (0, 0, -0.02))
    # Its floors' windows, slanting up from the fold, and the lift's tall one: hardly seen by day, alight after dark.
    for v0, v1, up in ((4.6, 7.0, 0.5), (10.2, 12.8, 0.8), (16.0, 18.8, 1.1), (21.8, 24.4, 1.4)):
        a, b = foot - (v0 + 0.5) / 23.6 * (foot - 10.9) + 0.4, 21.7
        a2 = foot - (v1 - up + 0.2) / 23.6 * (foot - 10.9) + 0.2
        a = max(a, 12.6)
        for i in range(5):
            p, q = mix(a, b, i / 5), mix(a, b, (i + 1) / 5)
            quad(glass, (p + 0.04, v0, front(p) - 0.05), (q - 0.04, v0, front(q) - 0.05), (q - 0.04, mix(v1 - up, v1, (i + 1) / 5), front(q) - 0.05), (p + 0.04, mix(v1 - up, v1, i / 5), front(p) - 0.05))
        del a2
    for j in range(9):
        quad(glass, (22.3, 5.2 + j * 2.4, front(22.3) - 0.05), (24.2, 5.2 + j * 2.4, front(24.2) - 0.05), (24.2, 7.5 + j * 2.4, front(24.2) - 0.05), (22.3, 7.5 + j * 2.4, front(22.3) - 0.05))
    # The leaning wall: diamonds of glass between its two edges.
    Bz = (foot, 0.05, front(foot))
    P = lambda a, b: tuple(A[i] + (Bz[i] - A[i]) * a + (C[i] - Bz[i]) * a * b for i in range(3))  # noqa: E731
    n = 9
    for i in range(n):
        for j in range(4):
            quad(fold if (i + j) % 3 else sheets[2], *[P(*q) for q in ((i / n, j / 4), ((i + 1) / n, j / 4), ((i + 1) / n, (j + 1) / 4), (i / n, (j + 1) / 4))][::-1 if False else 1][(1 if i == 0 else 0):])

    def on(a, b, m=line, r=0.035):
        k.pipe(m, [at(*[c + d for c, d in zip(p, (-0.02, 0, -0.03))]) for p in (a, b)], r, 3, caps=False)
    for i in range(0, n + 4):
        on(P(min(1, max(i / n, 0.02)), 0 if i <= n else (i - n) / 4), P(min(1, max(0.02, (i - 4) / n)), 1 if i >= 4 else i / 4))
        on(P(min(1, max(0.02, i / n)), 1 if i <= n else 1 - (i - n) / 4), P(min(1, max(0.02, (i - 4) / n)), 0 if i >= 4 else 1 - i / 4))
    on(A, Bz, cap, 0.09); on(A, C, cap, 0.07); on(C, Bz, cap, 0.06)
    # The slopes over its front, the roof, its own side and back.
    D, E = (16.6, 29.2, front(16.6)), (R, 31.0, 0.3)
    up = [(11.0, 29.6, 8.5), (16.9, 34.0, 7.5), (R, 34.0, 7.5)]
    for a, b, c, d in ((A, D, up[1], up[0]), (D, E, up[2], up[1])):
        for i in range(4):
            for j in range(2):
                def q(u, w):
                    return tuple(mix(mix(a[x], b[x], u), mix(d[x], c[x], u), w) for x in range(3))
                quad(sheets[(i + 2 * j) % 3], q(i / 4, j / 2), q((i + 1) / 4, j / 2), q((i + 1) / 4, (j + 1) / 2), q(i / 4, (j + 1) / 2))
            on(q(i / 4, 0), q(i / 4, 1))
        on(a, b); on(d, c)
    quad(roof, up[0], up[1], (16.9, 34.0, 27), (11.0, 29.6, 27))
    quad(roof, up[1], up[2], (R, 34.0, 27), (16.9, 34.0, 27))
    for v0, v1 in ((0, 10), (10, 20), (20, 31.0)):
        quad(side, (R, v0, 0.3), (R, v0, 27), (R, v1, 27), (R, v1, 0.3))
        quad(side, (R, v0, 27), (11.0, v0, 27), (11.0, min(v1, 29.6), 27), (R, v1, 27))
    quad(side, E, (R, 31.0, 27), (R, 34.0, 27), up[2])
    quad(side, (11.0, 22, 8.4), (11.0, 22, 27), (11.0, 29.6, 27), up[0]); quad(side, up[0], (11.0, 29.6, 27), (11.0, 22, 27), (11.0, 22, 8.4))
    quad(fold, A, up[0], (11.0, 22, 8.4), C); quad(fold, C, (11.0, 22, 8.4), up[0], A)
    for i in range(1, 9):
        strip(seam, (R, 0.3, 0.3 + i * 3), (R, 31, 0.3 + i * 3), 0.03, (0.012, 0, 0))
    for v in (7.7, 15.4, 23.1):
        strip(seam, (R, v, 0.3), (R, v, 27), 0.03, (0.012, 0, 0))
    k.box(under, (4.6, 2.6, 7), (19.5, y(34.0), -17), F)
    return k.node("new-museum", 26)
