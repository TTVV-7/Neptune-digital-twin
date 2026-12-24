"""New York's Roosevelt Island tram stations, Jane's Carousel's glass house, the bird-winged terminal at Kennedy airport and Central
Park's castle, for City Drive (new-york.py makes them).

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Kit, clamp, ease, mix  # noqa: E402
from new_york_sites import curve, evenly, outward  # noqa: E402

g = GROUND


def tram_hall(name, deck, back, front, half, cable):
    """A tram station: a shed of blue ribbed steel, open to the cables, on white legs, its red tracks bending up out of it. deck: how
    high its floor is; back and front: where it ends, along the line; half: half its width; cable: how high the cables come in."""
    k = Kit()
    blue, rib, dark, white, red, stone, rail = mat("tr_blue", 0x7B9CB2, 0.6), mat("tr_rib", 0x6A8AA0, 0.6), mat("tr_dark", 0x33363B, 0.9), mat("tr_white", 0xD6D8D6, 0.6), mat("tr_red", 0xB5262B, 0.55), mat("tr_stone", 0xA39F96, 0.95), mat("tr_rail", 0x7F8486, 0.6)
    f, top = g + deck, g + deck + 16
    lean = lambda y: front - 4.5 * (1 - (y - f) / 16)  # noqa: E731
    # The sides, their front edge leaning out with height, ribbed; the back; the roof and the deep band across the front of it.
    foot = f + (2.6 if deck < 1 else 5.2)
    for s in (-1, 1):
        z = s * half
        for m, d in ((blue, 0), (dark, -0.3)):
            k.poly(m, (back, foot, z + s * d), (lean(foot), foot, z + s * d), (front, top, z + s * d), (back, top, z + s * d))
        n = int((front - back) / 0.9)
        for i in range(n):
            x = back + 0.45 + i * 0.9
            low = max(foot, f + 16 * (1 - (front - x) / 4.5)) if x > lean(foot) else foot
            k.box(rib, (0.3, top - low - 0.1, 0.12), (x, low, z + s * 0.06))
        k.box(white, (front - back - 5, 0.3, 0.5), ((front + back) / 2 - 2.3, foot - 0.3, z))
        for x in (back + 0.8, back + (front - back) * 0.45, lean(foot) - 1.4):
            k.pipe(white, [(x, f - 0.2, z - s * 1.4), (x, top - 0.6, z - s * 1.4)], 0.42, 8)
        a, b, c = back + 0.8, back + (front - back) * 0.45, lean(foot) - 1.4
        for p, q in ((a, b), (b, c)):
            for y0, y1 in ((f + 0.4, top - 4), (top - 4, f + 0.4)):
                k.pipe(white, [(p, y0, z - s * 1.4), (q, y1, z - s * 1.4)], 0.13, 5)
        k.pipe(white, [(c, top - 7, z - s * 1.4), (c + 0.2, top - 2.7, z - s * 5.5)], 0.18, 5)
    k.box(blue, (0.3, top - f - 1, half * 2), (back, f + 1, 0))
    k.box(rail, (front - back + 0.5, 0.45, half * 2 + 0.6), ((front + back) / 2, top, 0))
    k.box(dark, (front - back - 0.8, 0.3, half * 2 - 0.6), ((front + back) / 2 - 0.4, top - 1.3, 0))
    lo = top - 2.7
    k.poly(blue, (lean(lo) + 0.05, lo, -half), (lean(lo) + 0.05, lo, half), (front + 0.05, top, half), (front + 0.05, top, -half))
    k.poly(dark, (lean(lo) - 0.3, lo, half), (lean(lo) - 0.3, lo, -half), (front - 0.3, top, -half), (front - 0.3, top, half))
    for i in range(int(half * 2 / 0.9)):
        z = -half + 0.45 + i * 0.9
        k.pipe(rib, [(lean(lo) + 0.08, lo, z), (front + 0.08, top, z)], 0.1, 4, caps=False)
    for x in evenly_along(back + 1, front - 2, 4.4):
        k.box(white, (0.35, 0.7, half * 2 - 1), (x, top - 2.0, 0))
    # The tracks: four red beams, level where the cables come in and bending down to the back, on a dark frame.
    for z in (-4.62, -3.78, 3.78, 4.62):
        run = curve([(front - 0.8, f + cable - 0.35), (front - 8, f + cable - 0.2), (back + 9, f + cable - 0.6), (back + 1.5, f + cable - 4.2)], 14)
        k.grid(red, [[(x, y + b, z + a) for a, b in ((-0.22, 0), (0.22, 0), (0.22, -0.8), (-0.22, -0.8))] for x, y in run], True, 30, True)
    for x in (front - 5, back + 7):
        for s in (-1, 1):
            for z in (2.6, 6.4):
                k.pipe(dark, [(x, f, s * z), (x, f + cable - 1.2, s * mix(4.2, z, 0.35))], 0.2, 6)
            k.box(dark, (0.4, 0.4, 5), (x, f + cable - 1.6, s * 4.2))
    k.turned(dark, [(1.9, 0), (1.9, 0.5)], 20, (back + 3.5, f + cable - 1.6, 0))
    # The platforms, up a step from the floor, with a gap for each car; red gates and rails; the glazed control room at the back.
    k.box(stone, (front - back, deck + 2.2 if deck < 1 else 1.1, half * 2), ((front + back) / 2, g - 2 if deck < 1 else f - 1.1, 0))
    for z, w in ((0, 4.0), (-half + 1.5, 3.0), (half - 1.5, 3.0)):
        k.box(stone, (front - back - 7, 1.5, w), ((front + back) / 2 - 3, f, z))
        for x in evenly_along(back + 5, front - 7, 2.4):
            k.box(red, (0.12, 1.1, 0.12), (x, f + 1.5, z))
        k.pipe(red, [(back + 5, f + 2.6, z), (front - 7, f + 2.6, z)], 0.06, 5)
    k.box(white, (3.2, 3.4, half * 2 - 3), (back + 1.9, f + 1.5, 0))
    k.box(dark, (0.1, 1.5, half * 2 - 4), (back + 3.55, f + 2.6, 0))
    if deck < 1:
        # The way in: a run of red frames in front.
        for z in (-3.6, -1.2, 1.2, 3.6):
            for x in (front + 0.5, front + 3):
                k.box(red, (0.2, 3, 0.2), (x, g, z))
        k.box(red, (3.2, 0.3, 7.8), (front + 1.7, g + 3, 0))
    else:
        # Up on its deck: a thick slab on pairs of legs, a rail round it, and the stairs down.
        for x in (back + 3, front - 3.5):
            for s in (-1, 1):
                k.box(stone, (1.3, deck + 1, 1.7), (x, g - 2, s * (half - 3.4)), taper=1.0)
            k.box(stone, (1.6, 1.1, half * 2 - 1), (x, f - 2.2, 0))
        for s in (-1, 1):
            for h in (0.55, 1.1):
                k.pipe(rail, [(back, f + h, s * (half - 0.15)), (front, f + h, s * (half - 0.15))], 0.05, 4)
            for x in evenly_along(back, front, 1.5):
                k.box(rail, (0.06, 1.1, 0.06), (x, f, s * (half - 0.15)))
        for i in range(18):
            k.box(stone, (0.34, deck * (18 - i) / 18, 3), (back - 0.2 - i * 0.32, g, half - 2.2))
        k.box(stone, (4, deck - 1, 6), (back + 2.4, g - 0.2, -half + 4))
    return k.node(name, 8.0, 0.5, 12, True, True)


def evenly_along(a, b, step):
    """Spots from a to b, `step` or so apart."""
    n = max(1, round((b - a) / step))
    return [a + (b - a) * i / n for i in range(n + 1)]


def tram_station():
    # The Roosevelt Island tram's station on the island, at the foot of the Queensboro Bridge.
    return tram_hall("tram-station", 0, -13.8, 13.0, 9.8, 9.0)


def tram_station_uptown():
    # And the one at Second Avenue: the same shed, up on a deck over the sidewalk.
    return tram_hall("tram-station-uptown", 6.0, -9.7, 10.5, 10.2, 9.0)


def carousel_house():
    # Jane's Carousel by the Brooklyn Bridge: a clear box of thin white posts and a flat white roof with a round window in it, on
    # a deck of planks. The carousel in it is the game's own, turning (`ride` in icon-places.js).
    k = Kit()
    white, roof, floor, glass, plank, seat = mat("jc_white", 0xE4E7E4, 0.5), mat("jc_roof", 0xD4D8D6, 0.6), mat("jc_floor", 0x9C9C98, 0.9), mat("jc_glass", 0xA9C4CC, 0.25), mat("jc_plank", 0x8A7358, 0.9), mat("jc_seat", 0x9B8465, 0.9)
    h, w = 7.9, 10.85
    k.box(floor, (w * 2 + 0.8, 0.75, w * 2 + 0.8), (0, g - 0.6, 0))
    y = g + 0.15
    for s in (-1, 1):
        for i in range(11):
            a = -w + 0.15 + i * (w * 2 - 0.3) / 10
            for x, z in ((a, s * (w - 0.15)), (s * (w - 0.15), a)):
                if abs(a) < 1.7 and s > 0 and x == s * (w - 0.15):
                    continue
                k.box(white, (0.2, h - 0.9, 0.2), (x, y, z))
        # (The panels fold away in summer: a low rail and the head of the wall are what's left.)
        k.box(white, (w * 2, 0.95, 0.42), (0, y + h - 0.95, s * (w - 0.2)))
        k.box(white, (0.42, 0.95, w * 2), (s * (w - 0.2), y + h - 0.95, 0))
        k.box(white, (w * 2, 0.12, 0.12), (0, y + 0.05, s * (w - 0.15)))
    # The roof: square outside, open in the middle under a wheel of glass and spokes.
    n, r = 40, 7.4
    ring = [(math.cos(TAU * i / n), math.sin(TAU * i / n)) for i in range(n)]
    edge = [(c / max(abs(c), abs(s)) * w, s / max(abs(c), abs(s)) * w) for c, s in ring]
    for lift, m, turn in ((h, roof, 1), (h - 0.95, white, -1)):
        k.grid(m, [[(x, y + lift, z) for x, z in edge][::turn], [(c * r, y + lift, s * r) for c, s in ring][::turn]], True, 20)
    k.grid(white, [[(c * r, y + h - 0.95, s * r) for c, s in ring], [(c * r, y + h, s * r) for c, s in ring]], True, 40)
    k.grid(glass, [[(c * r, y + h - 0.1, s * r) for c, s in ring], [(c * 0.3, y + h + 0.35, s * 0.3) for c, s in ring]], True, 20)
    k.grid(glass, [[(c * 0.3, y + h + 0.3, s * 0.3) for c, s in ring], [(c * r, y + h - 0.15, s * r) for c, s in ring]], True, 20)
    for i in range(16):
        c, s = math.cos(TAU * i / 16), math.sin(TAU * i / 16)
        k.pipe(white, [(c * r, y + h - 0.12, s * r), (c * 0.3, y + h + 0.36, s * 0.3)], 0.07, 5)
    for q in (0.36, 0.68):
        k.pipe(white, [(c * r * q, y + h - 0.1 + (1 - q) * 0.46, s * r * q) for c, s in ring + ring[:1]], 0.06, 5)
    # The clear walls, folded shut, and the lamps in the ceiling that turn the whole box to a lantern after dark.
    pane, lamp = mat("jc_pane", 0xCFE6EA, 0.08, 0.1, alpha=0.13), mat("jc_door_beam_w", 0xFFD9A0, 0.6)
    for s in (-1, 1):
        k.box(pane, (w * 2 - 0.4, h - 1.1, 0.04), (0, y + 0.1, s * (w - 0.15)))
        for z0, z1 in ((-w + 0.2, w - 0.2),) if s < 0 else ((-w + 0.2, -1.8), (1.8, w - 0.2)):
            k.box(pane, (0.04, h - 1.1, z1 - z0), (s * (w - 0.15), y + 0.1, (z0 + z1) / 2))
    for i in range(24):
        c, s = math.cos(TAU * (i + 0.5) / 24), math.sin(TAU * (i + 0.5) / 24)
        k.box(lamp, (0.42, 0.06, 0.42), (c * 8.6, y + h - 1.01, s * 8.6))
    for s in (-1, 1):
        k.box(lamp, (w * 2 - 1.4, 0.05, 0.16), (0, y + h - 1.0, s * (w - 0.7)))
        k.box(lamp, (0.16, 0.05, w * 2 - 1.4), (s * (w - 0.7), y + h - 1.0, 0))
    # Steps of long planks down to the boardwalk on the river's side, and benches.
    for i, (o, t) in enumerate(((0.4, 0.3), (1.3, 0.15))):
        for s in (-1, 1):
            k.box(plank, (0.9, 0.35, w * 2 - 2), (s * (w + 0.85 + i * 0.9), g - 0.35 + t, 0))
    for z in (-7, 0, 7):
        k.box(seat, (0.55, 0.42, 4.4), (w + 5.5, g - 0.02, z))
    return k.node("carousel-house", 6.0, 0.45, 12, True, True)


def through(points, parts):
    """A smooth line through every one of a run of points, `parts` steps between each two."""
    P = [tuple(2 * a - b for a, b in zip(points[0], points[1]))] + list(points) + [tuple(2 * a - b for a, b in zip(points[-1], points[-2]))]
    out = []
    for i in range(1, len(P) - 2):
        p, q, r, s = P[i - 1:i + 3]
        for j in range(parts):
            t = j / parts
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p, q, r, s)))
    return out + [tuple(points[-1])]


def flight_center():
    # The bird-winged terminal of 1962 at Kennedy airport, its front (+x) to the road: four white shells of concrete that meet over the
    # middle and come down on four bent piers, glass leaning out under them, long low wings curving forward either side, two tubes
    # to the gates, the hotel's two dark curved slabs behind, and the old airliner that stands between them.
    k = Kit()
    white, inner, glass, bar, flat, black, silver, red, tyre = mat("fc_white", 0xEDEBE4, 0.75), mat("fc_under", 0xD9D5CA, 0.85), mat("fc_glass", 0x384850, 0.12, 0.3), mat("fc_bar", 0x3B4145, 0.5, 0.3), mat("fc_flat", 0xCFCCC3, 0.92), mat("fc_black", 0x20262C, 0.08, 0.4), mat("fc_silver", 0xD5D8DA, 0.35, 0.5), mat("fc_red", 0xC4262C, 0.5), mat("fc_tyre", 0x1C1D1F, 0.9)
    cx, cz = 2.6, 4.6

    def shell(front, back, crown, parts, across=14, thick=0.75, over=2.3):
        """A shell between two edges, its middle line at `crown`: each a run of points from the middle of the roof outwards."""
        A, B, C = through(front, parts), through(back, parts), through(crown, parts)

        def row(i, down):
            a, b, c = A[i], B[i], C[i]
            out = []
            for j in range(across + 1):
                v = -1 + 2 * j / across
                m = 1 - abs(v) ** over
                p = [mix(q, r, (1 - v) / 2) + (s - (q + r) / 2) * m for q, r, s in zip(a, b, c)]
                out.append((p[0], p[1] - down * (0.55 + 0.45 * m), p[2]))
            return out
        n = len(A)
        top, low = [row(i, 0) for i in range(n)], [row(i, thick) for i in range(n)]
        k.grid(white, top, angle=60)
        k.grid(inner, [r[::-1] for r in low], angle=60)
        for j in (0, across):
            k.grid(white, [[r[j] for r in top], [r[j] for r in low]], angle=40)
        k.grid(white, [top[-1], low[-1]], angle=40)
        return low

    def under_edge(low, start, side, end):
        """A line on a shell's underside, `side` steps in from its edges and `end` from its far end, from its pier round to the other."""
        last, far = len(low[0]) - 1, len(low) - 1 - end
        run = [low[i][last - side] for i in range(start, far)] + [low[far][j] for j in range(last - side, side - 1, -1)] + [low[i][side] for i in range(far - 1, start - 1, -1)]
        return [(x, y + 0.12, z) for x, y, z in run]

    def wall(line, foot):
        """Glass from a run of points under a shell's edge down to `foot( i, point )` on the ground, with bars."""
        base = [foot(i, p) for i, p in enumerate(line)]
        k.grid(glass, [line, base], angle=25)
        k.grid(glass, [base, line], angle=25)
        for i in range(len(line)):
            k.pipe(bar, [line[i], base[i]], 0.09, 4, caps=False)
        for t in (0.36, 0.7):
            k.pipe(bar, [tuple(mix(a, b, t) for a, b in zip(p, q)) for p, q in zip(line, base)], 0.07, 4, caps=False)

    for s in (-1, 1):
        # The great side ones: low where they meet the piers, sweeping up to their far edge.
        edge = lambda f: [(cx + f * 0.9, g + 10.6, cz + s * 2.2), (cx + f * 6.2, g + 8.6, cz + s * 9.4), (cx + f * 12.2, g + 4.4, cz + s * 17.6), (cx + f * 18.4, g + 6.0, cz + s * 27), (cx + f * 20, g + 10.4, cz + s * 38), (cx + f * 13.5, g + 15.0, cz + s * 47.5)]  # noqa: E731
        crown = [(cx, g + 11.0, cz + s * 1.6), (cx, g + 11.8, cz + s * 9.4), (cx, g + 12.2, cz + s * 18), (cx, g + 12.6, cz + s * 28), (cx, g + 13.4, cz + s * 39), (cx, g + 15.6, cz + s * 51)]
        low = shell(edge(1), edge(-1), crown, 5)
        # Glass all round under it, from one pier round the far end to the other, its foot set in.
        mid = (cx, cz + s * 30)
        wall(under_edge(low, 12, 1, 2), lambda i, p: (mix(p[0], mid[0], 0.13), g - 0.3, mix(p[2], mid[1], 0.13)))
    # The front one, a beak over the way in; the back one, wide over the lounge that looks on to the field.
    beak = lambda s: [(cx + 2.2, g + 10.6, cz + s * 0.9), (cx + 9.2, g + 8.6, cz + s * 6.0), (cx + 15.2, g + 4.4, cz + s * 13.6), (cx + 20.5, g + 5.4, cz + s * 10.4), (cx + 25.4, g + 6.7, cz + s * 1.4)]  # noqa: E731
    low = shell(beak(1), beak(-1), [(cx + 1.6, g + 11.0, cz), (cx + 9.5, g + 11.2, cz), (cx + 16, g + 10.2, cz), (cx + 21.5, g + 8.4, cz), (cx + 26, g + 6.8, cz)], 5)
    wall(under_edge(low, 11, 2, 5), lambda i, p: (p[0] - 0.6, g - 0.3, p[2]))
    tail = lambda s: [(cx - 2.2, g + 10.6, cz + s * 0.9), (cx - 9.2, g + 8.6, cz + s * 6.0), (cx - 15.2, g + 4.4, cz + s * 13.6), (cx - 24, g + 6.6, cz + s * 20), (cx - 34.5, g + 10.0, cz + s * 21)]  # noqa: E731
    low = shell(tail(1), tail(-1), [(cx - 1.6, g + 11.0, cz), (cx - 9.5, g + 11.4, cz), (cx - 17, g + 11.2, cz), (cx - 28, g + 11.3, cz), (cx - 42, g + 11.8, cz)], 5)
    wall(under_edge(low, 11, 1, 2), lambda i, p: (mix(p[0], cx - 22, 0.1), g - 0.3, mix(p[2], cz, 0.1)))
    # Glass where the shells don't quite meet, and the piers under where they come down.
    for a in (-1, 1):
        for s in (-1, 1):
            line = [((cx + a * 1.2), g + 10.5, cz + s * 1.2), (cx + a * 7.6, g + 8.5, cz + s * 7.6), (cx + a * 13.4, g + 4.6, cz + s * 15.2)]
            pts = through(line, 4)
            side = (0.62, -0.78)
            k.grid(glass, [[(x + a * side[0] * w, y, z + s * side[1] * w) for x, y, z in pts] for w in (-1.3, 1.3)], angle=60)
            k.grid(glass, [[(x + a * side[0] * w, y, z + s * side[1] * w) for x, y, z in pts] for w in (1.3, -1.3)], angle=60)
            fx, fz = cx + a * 13.6, cz + s * 15.6
            rows = []
            for t in (0, 0.2, 0.45, 0.7, 0.88, 1):
                # (Leaning out from its foot, and opening like a branch to take both edges.)
                wide, deep, y = mix(1.25, 3.9, t ** 2.4), mix(1.9, 1.2, t), g - 0.5 + 5.3 * t
                ux, uz = 0.62 * a, -0.78 * s
                ox, oz = fx + a * 0.6 * (t - 0.6), fz + s * 0.8 * (t - 0.6)
                rows.append([(ox + ux * math.cos(q) * wide - uz * math.sin(q) * deep, y, oz + uz * math.cos(q) * wide + ux * math.sin(q) * deep) for q in (TAU * j / 14 for j in range(14))])
            k.grid(white, rows, True, 60, True)
    # The low wings, on their mapped line: a white roof standing out over dark glass in front, a plain wall behind.
    north = [(15.4, -11.5), (18.1, -18.7), (23.1, -35.0), (29.0, -49.1), (37.0, -62.4), (42.5, -69.3), (42.2, -70.6), (34.6, -72.2), (27.2, -71.0), (22.4, -68.3), (15.9, -71.6), (9.6, -72.1), (1.9, -66.9), (-5.9, -65.3), (-10.3, -62.9), (-21.3, -55.8), (-30.8, -46.6), (-17.3, -34.0), (-12, -20)]
    south = [(15.6, 20.6), (18.4, 29.9), (23.4, 46.3), (29.0, 59.6), (35.0, 69.6), (43.0, 80.8), (36.1, 82.4), (27.1, 81.2), (22.6, 79.9), (12.6, 74.9), (3.7, 67.8), (-0.5, 63.7), (-12.3, 49.1), (-17, 40), (-12, 28)]
    for ring, face in ((north, 5), (south, 5)):
        way = outward(ring)
        put = lambda d, y, idx=None: [(x + a * d, y, z + b * d) for (x, z), (a, b) in zip(ring, way)]  # noqa: E731
        k.poly(flat, *put(0, g + 4.9))
        k.poly(inner, *put(0, g + 3.7)[::-1])
        k.grid(white, [put(0, g + 3.7), put(0.25, g + 3.9), put(0.25, g + 4.8), put(0, g + 5.15), put(-0.5, g + 5.15), put(-0.5, g + 4.9)], True, 30)
        wall_ = put(-1.2, g - 0.3), put(-1.2, g + 3.8)
        k.grid(white, [r[face:] + r[:1] for r in wall_], angle=20)
        near = [[(x - 1.6, y, z) for x, y, z in r[:face + 1]] for r in wall_]
        k.grid(glass, near, angle=20)
        for p, q in zip(near[0], near[0][1:]):
            n = max(1, round(math.dist(p, q) / 2.4))
            for i in range(n):
                k.box(bar, (0.14, 4.0, 0.14), (mix(p[0], q[0], i / n), g - 0.2, mix(p[2], q[2], i / n)))
    # The two tubes out to the gates, on short legs.
    for (x0, z0), (x1, z1) in (((-26, -23), (-81, -73)), ((-26, 33), (-76, 64.5))):
        k.pipe(white, [(x0, g + 4.6, z0), (x1, g + 4.6, z1)], 2.3, 14, squash=1.18, caps=True, angle=70)
        for t in (0.25, 0.5, 0.75):
            k.box(inner, (1.6, 2.8, 1.6), (mix(x0, x1, t), g - 0.4, mix(z0, z1, t)))
    # The hotel's two slabs: seven floors of black glass on a curve, their ends and backs' cores white.
    for ring in ([(30.2, 91.9), (22.1, 91.6), (5.7, 87.9), (-10.6, 80.6), (-25.5, 69.7), (-31.7, 63.3), (-41.6, 51.1), (-55.5, 59.4), (-42.8, 75.5), (-34.9, 83.5), (-25.5, 90.6), (-16.1, 96.5), (-6.0, 101.0), (15.3, 106.9), (30.2, 108.2)],
                 [(-44.0, -45.9), (-37.4, -54.0), (-30.4, -61.1), (-22.1, -67.6), (-13.9, -72.8), (-4.5, -77.0), (5.3, -79.7), (15.5, -81.6), (13.3, -97.7), (4.5, -96.7), (-4.3, -94.7), (-14.2, -90.6), (-33.8, -79.5), (-43.1, -71.7), (-56.2, -57.4)]):
        ends = (6, 14) if ring[0][0] > 0 else (7, 14)
        h, n = 24.5, len(ring)
        k.poly(flat, *[(x, g + h - 0.5, z) for x, z in ring])
        for i in range(n):
            p, q = ring[i], ring[(i + 1) % n]
            if i in ends:
                k.poly(white, (p[0], g - 0.5, p[1]), (q[0], g - 0.5, q[1]), (q[0], g + h + 0.5, q[1]), (p[0], g + h + 0.5, p[1]))
                continue
            long = math.dist(p, q)
            m = max(1, round(long / 1.7))
            k.poly(black, (p[0], g - 0.5, p[1]), (q[0], g - 0.5, q[1]), (q[0], g + h, q[1]), (p[0], g + h, p[1]))
            for j in range(m):
                k.box(bar, (0.16, h + 0.3, 0.16), (mix(p[0], q[0], j / m), g - 0.3, mix(p[1], q[1], j / m)))
            for y in range(1, 7):
                k.pipe(bar, [(p[0], g + y * 3.5, p[1]), (q[0], g + y * 3.5, q[1])], 0.09, 4, caps=False)
        mx, mz = sum(x for x, _ in ring) / n, sum(z for _, z in ring) / n
        k.box(white, (12, 3.2, 7), (mx, g + h - 0.5, mz))
    airliner(k, (-63, g, 4), silver, white, red, black, tyre)
    return k.node("flight-center", 9.0, 0.5, 14, True, True)


def airliner(k, at, silver, white, red, dark, tyre):
    """The four-engined airliner of the fifties with three tails, nose to +z, standing on its long legs. No airline's name on it."""
    X, Y, Z = at
    P = lambda x, y, z: (X + x, Y + y, Z + z)  # noqa: E731
    # (Its body bends a little, like a fish: up at the tail, down at the nose.)
    body = [(16.6, 3.55, 0.12), (16.0, 3.6, 0.6), (14.6, 3.75, 1.15), (12, 3.95, 1.55), (8, 4.15, 1.74), (2, 4.3, 1.78), (-4, 4.45, 1.74), (-9, 4.75, 1.45), (-13, 5.15, 0.95), (-16.6, 5.5, 0.35)]
    n = 18
    rings = [[P(math.cos(TAU * j / n) * r, y + math.sin(TAU * j / n) * r, z) for j in range(n)] for z, y, r in body]
    up = [j for j in range(0, n // 2 + 1)]
    k.grid(white, [[r[j] for j in up] for r in rings], angle=60)
    k.grid(silver, [[r[j % n] for j in range(n // 2, n + 1)] for r in rings], angle=60)
    for s in (-1, 1):
        for y0, y1 in ((-0.12, 0.1), (0.2, 0.42)):
            k.grid(red, [[P(s * (math.sqrt(max(0.01, r * r - (h * r / 1.78) ** 2)) + 0.03), y + h * r / 1.78, z) for z, y, r in body[1:-1]] for h in (y0, y1)], angle=60)
        for i in range(15):
            z = 10.4 - i * 1.25
            y, r = next((mix(a[1], b[1], (a[0] - z) / (a[0] - b[0])), mix(a[2], b[2], (a[0] - z) / (a[0] - b[0]))) for a, b in zip(body, body[1:]) if a[0] >= z >= b[0])
            k.box(dark, (0.06, 0.42, 0.42), P(s * (math.sqrt(r * r - 0.4) + 0.0), y + 0.62, z))
        # Wings, their engines and propellers, the tail and its outer fins.
        slab = lambda pts, t, m: (k.grid(m, [[P(x, y + d, z) for x, y, z in pts] for d in (-t, t)], True, 20), k.poly(m, *[P(x, y + t, z) for x, y, z in pts]), k.poly(m, *[P(x, y - t, z) for x, y, z in pts][::-1]))  # noqa: E731
        slab([(s * 1.2, 3.2, 5.4), (s * 18.6, 4.9, 2.4), (s * 18.8, 4.9, 1.0), (s * 1.2, 3.2, -0.6)], 0.16, silver)
        slab([(s * 0.4, 5.5, -13.2), (s * 7.6, 5.9, -14.0), (s * 7.6, 5.9, -15.6), (s * 0.4, 5.5, -16.4)], 0.09, silver)
        for x in (4.9, 10.2):
            y, z = 3.2 + x * 0.095, 5.4 - x * 0.17
            k.pipe(silver, [P(s * x, y, z - 3.2), P(s * x, y - 0.05, z), P(s * x, y - 0.05, z + 2.0), P(s * x, y - 0.05, z + 2.5)], [0.25, 0.72, 0.78, 0.55], 12)
            k.pipe(red, [P(s * x, y - 0.05, z + 2.4), P(s * x, y - 0.05, z + 3.1)], [0.34, 0.05], 8)
            for b in range(3):
                q = TAU * b / 3 + 0.4
                k.pipe(dark, [P(s * x, y - 0.05, z + 2.75), P(s * x + math.cos(q) * 2.1, y - 0.05 + math.sin(q) * 2.1, z + 2.75)], [0.16, 0.12], 4)
        k.pipe(silver, [P(s * 4.9, 3.4, 2.6), P(s * 4.9, 0.6, 2.6)], 0.14, 6)
        for w in (-0.42, 0.42):
            k.pipe(tyre, [P(s * 4.9 + w - 0.17, 0.6, 2.6), P(s * 4.9 + w + 0.17, 0.6, 2.6)], 0.6, 12)
    for x, h0, h1 in ((0, 5.2, 8.4), (-7.4, 4.6, 7.6), (7.4, 4.6, 7.6)):
        shape = [(-12.9, h0 + 0.5), (-13.6, h1 - 0.5), (-14.4, h1), (-15.6, h1 - 0.4), (-16.6, h0 + 1.2), (-16.4, h0), (-13.6, h0)]
        for s in (-1, 1):
            k.poly(white, *[P(x + s * 0.09, y, z) for z, y in shape][::s])
        k.grid(white, [[P(x + d, y, z) for z, y in shape] for d in (-0.09, 0.09)], True, 20)
        for y in (0.62, 0.78):
            k.box(red, (0.22, 0.3, 2.3), P(x, mix(h0, h1, y), -14.9))
    k.pipe(silver, [P(0, 2.6, 13), P(0, 0.45, 13.2)], 0.12, 6)
    k.pipe(tyre, [P(-0.3, 0.45, 13.2), P(0.3, 0.45, 13.2)], 0.44, 12)
    k.box(dark, (1.5, 0.42, 0.5), P(0, 4.45, 14.35))


def belvedere():
    # The little castle over Turtle Pond in Central Park, front (+x) to the north: a keep of grey schist with a thin round tower at
    # its corner, a low wing to the west, a terrace on a crag, and the two open timber shelters along it.
    k = Kit()
    schist = [mat(f"bv_schist_{i}", c, 0.95) for i, c in enumerate((0x8E877B, 0x7E786E, 0x9A9284, 0x86807A))]
    trim, slate, dark, wood, plank, crag = mat("bv_trim", 0xB9B2A3, 0.9), mat("bv_slate", 0x5B4B49, 0.85), mat("bv_dark", 0x20252A, 0.3, 0.1), mat("bv_wood", 0x6A3F2C, 0.85), mat("bv_floor", 0xA59E92, 0.95), [mat(f"bv_crag_{i}", c, 0.95) for i, c in enumerate((0x837D72, 0x8E887C, 0x776F66))]
    flag, white = mat("bv_flag", 0xB23A3A, 0.8), mat("bv_pole", 0xE4E4E0, 0.5)
    rnd = random.Random(11)
    T = g + 3.4

    def courses(put, wide, y0, y1):
        """A wall of rough blocks: `put( s, y )` a spot on it, s from 0 to `wide`; each course's blocks of a few greys."""
        rows = max(1, round((y1 - y0) / 0.62))
        for r in range(rows):
            a, b, s = mix(y0, y1, r / rows), mix(y0, y1, (r + 1) / rows), 0.0
            while s < wide - 0.01:
                e = min(wide, s + rnd.uniform(0.9, 1.9))
                e = wide if wide - e < 0.6 else e
                k.poly(rnd.choice(schist), put(s, a), put(e, a), put(e, b), put(s, b))
                s = e

    def window(at, along, out, w, h, bars=True):
        """An arched window: at its sill's middle, `along` the wall and `out` of it (x, z)."""
        F = lambda s, y, d: (at[0] + along[0] * s + out[0] * d, at[1] + y, at[2] + along[1] * s + out[1] * d)  # noqa: E731
        ring = lambda q, d, foot=0.0: [F(-w / 2 - q, foot, d)] + [F(-math.cos(math.pi * i / 8) * (w / 2 + q), h - w / 2 + math.sin(math.pi * i / 8) * (w / 2 + q), d) for i in range(9)] + [F(w / 2 + q, foot, d)]  # noqa: E731
        k.poly(dark, *ring(0, 0.05))
        k.grid(trim, [ring(0, 0.05), ring(0, 0.16), ring(0.22, 0.16), ring(0.22, 0.0)], angle=30)
        k.box(trim, (w + 0.7, 0.2, 0.3), (0, -0.2, 0.12), F)
        if bars:
            k.box(trim, (0.09, h - 0.05, 0.05), (0, 0, 0.07), F)

    def block(x0, x1, z0, z1, y0, y1, teeth=0.75):
        """A square part of it: four walls of courses, a band of trim, battlements and a roof behind them."""
        for p, q in (((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0)), ((x0, z0), (x1, z0))):
            wide = math.dist(p, q)
            courses(lambda s, y: (mix(p[0], q[0], s / wide), y, mix(p[1], q[1], s / wide)), wide, y0, y1)
        k.poly(plank, (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))
        k.band(trim, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], [(0, y1 - 0.45), (0.22, y1 - 0.25), (0.22, y1), (0, y1 + 0.02)])
        if not teeth:
            return
        for (ax, az), (bx, bz) in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))):
            wide = math.dist((ax, az), (bx, bz))
            F = lambda s, y, d: (mix(ax, bx, s / wide) + (az - bz) / wide * d, y, mix(az, bz, s / wide) + (bx - ax) / wide * d)  # noqa: E731
            k.box(schist[0], (wide, 0.5, 0.36), (wide / 2, y1, 0.0), F)
            n = max(2, round(wide / 1.25))
            for i in range(n):
                k.box(schist[i % 3], (wide / n * 0.58, teeth, 0.36), (wide * (i + 0.5) / n, y1 + 0.5, 0.0), F)
                k.box(trim, (wide / n * 0.66, 0.12, 0.46), (wide * (i + 0.5) / n, y1 + 0.5 + teeth, 0.0), F)

    def cap(x, z, half, y, high, m=slate, sides=4, out=0.45, turn=math.pi / 4):
        """A pointed roof on a square or a round of sides, flaring at its eaves."""
        q = half * (math.sqrt(2) if sides == 4 else 1)
        k.turned(m, [(q + out * 1.3, y - 0.12), (q * 0.72, y + high * 0.26), (q * 0.36, y + high * 0.62), (0.05, y + high)], sides, (x, 0, z), turn=turn, angle=20)
        k.turned(wood, [(q + out * 1.3, y - 0.12), (q * 0.4, y - 0.1)], sides, (x, 0, z), turn=turn, angle=20)
        k.pipe(white, [(x, y + high - 0.1, z), (x, y + high + 0.7, z)], 0.05, 4)

    # The keep, its square stair head with a hipped roof, the low wing.
    block(-5.3, 1.6, 1.0, 6.4, T - 1, T + 9.4)
    block(-1.0, 4.7, -7.8, 1.0, T - 1, T + 4.4)
    block(-1.0, 1.75, 1.0, 3.1, T + 9.4, T + 11.9, 0)
    cap(0.38, 2.05, 1.25, T + 11.9, 2.4)
    # The round tower: courses, a ring of corbels, a drum with a clock's round faces, a tall cap and the flag.
    tx, tz, r = -4.7, 6.7, 1.75
    round_ = lambda q: (lambda s, y: (tx + math.cos(s / q) * q, y, tz + math.sin(s / q) * q))  # noqa: E731
    for i in range(14):
        a = TAU * i / 14
        for j in range(24):
            y0 = T - 1 + j * 0.62
            b = a + TAU / 14
            k.poly(rnd.choice(schist), round_(r)(a * r, y0), round_(r)(b * r, y0), round_(r)(b * r, y0 + 0.62), round_(r)(a * r, y0 + 0.62))
    top = T - 1 + 24 * 0.62
    k.turned(trim, [(r, top - 0.7), (r + 0.5, top), (r + 0.5, top + 0.3), (r + 0.1, top + 0.35)], 14, (tx, 0, tz), angle=30)
    k.turned(schist[2], [(r + 0.1, top + 0.3), (r + 0.1, top + 2.6)], 14, (tx, 0, tz), angle=30)
    for i in range(4):
        a = TAU * i / 4
        c, s = math.cos(a), math.sin(a)
        disc = lambda q, d: [(tx + c * d - s * math.cos(TAU * j / 14) * q, top + 1.5 + math.sin(TAU * j / 14) * q, tz + s * d + c * math.cos(TAU * j / 14) * q) for j in range(14)]  # noqa: E731
        k.poly(trim, *disc(0.72, r + 0.2))
        k.poly(dark, *disc(0.55, r + 0.24))
    k.turned(slate, [(r + 0.6, top + 2.5), (r + 0.1, top + 3.0), (r * 0.55, top + 5.0), (0.32, top + 6.6), (0.32, top + 7.0), (0.05, top + 7.2)], 14, (tx, 0, tz), angle=40)
    k.pipe(white, [(tx, top + 7, tz), (tx, top + 11.4, tz)], 0.06, 5)
    k.grid(flag, [[(tx - 0.1 - j * 0.45, top + 11.2 + 0.12 * math.sin(j * 1.4) - d, tz + 0.18 * math.sin(j * 1.1)) for j in range(6)] for d in (0, 1.3)], angle=60)
    k.grid(flag, [[(tx - 0.1 - j * 0.45, top + 11.2 + 0.12 * math.sin(j * 1.4) - d, tz + 0.18 * math.sin(j * 1.1)) for j in range(6)] for d in (1.3, 0)], angle=60)
    # Windows and doors: to the pond, to the square behind, and at the ends.
    for y in (T + 1.6, T + 5.4):
        window((1.6, y, 4.9), (0, 1), (1, 0), 1.0, 2.0)
        for x in (-3.4, -0.4):
            window((x, y, 1.0) if y > T + 4 else (x - 1.4, y, 1.0), (1, 0), (0, -1), 0.9, 1.9)
    for z in (-6.2, -3.4, -0.6):
        window((4.7, T + 0.9, z), (0, 1), (1, 0), 1.25, 2.3)
    window((1.85, T + 0.9, -7.8), (1, 0), (0, -1), 1.3, 2.3)
    window((-5.3, T + 5.2, 3.4), (0, 1), (-1, 0), 1.4, 2.4)
    window((-5.3, T, 3.4), (0, 1), (-1, 0), 1.7, 2.9, False)
    for z in (-6.0, -3.2):
        window((-1.0, T + 0.9, z), (0, 1), (-1, 0), 1.1, 2.1)

    # The terrace and its wall, on a crag that falls to the pond.
    edge = [(-9, 10), (9, 10), (12, 4), (12, -8), (19, -14), (19.5, -31), (13, -33.5), (-8, -33.5), (-10, -28), (-10, -12)]
    k.poly(plank, *[(x, T, z) for x, z in edge])
    line = evenly(edge, 1.7)
    way = outward(line)
    n = len(line)
    for i in range(n):
        p, q = line[i], line[(i + 1) % n]
        south = p[0] < -7.5 and q[0] < -7.5
        F = lambda s, y, d: (mix(p[0], q[0], s), y, mix(p[1], q[1], s))  # noqa: E731
        for y0, y1 in ((T - 4.2, T - 2.8), (T - 2.8, T - 1.4), (T - 1.4, T)):
            k.poly(rnd.choice(schist), F(0, y0, 0), F(1, y0, 0), F(1, y1, 0), F(0, y1, 0))
        if not south or not (-26 < p[1] < 6):
            a, b = way[i], way[(i + 1) % n]
            rows = [[(x + o[0] * d, y, z + o[1] * d) for (x, z), o in ((p, a), (q, b))] for d, y in ((0, T), (0, T + 0.95), (0.12, T + 0.95), (0.12, T + 1.12), (-0.5, T + 1.12), (-0.4, T + 0.95), (-0.4, T))]
            for r0, r1, m in zip(rows, rows[1:], (schist[i % 4], trim, trim, trim, trim, schist[(i + 1) % 4])):
                k.grid(m, [r0, r1], angle=10)
    # (The way up from the square behind: broad steps.)
    for i in range(9):
        k.box(trim, (0.42, (T - g) * (9 - i) / 9 + 0.5, 20), (-10.1 - i * 0.4, g - 0.5, -10))
    # The crag: slabs of rock tumbling out from the wall's foot.
    wide = [3.0 if x < -7.5 else 9.5 if x > 8 else 6.0 for x, _ in line]
    rows = []
    for j, (t, y) in enumerate(((0, T - 1.3), (0.22, T - 1.9), (0.5, T - 3.0), (0.78, g + 0.35), (1.15, g - 4.5))):
        rows.append([(x + a * (wide[i] * t * (rnd.uniform(0.72, 1.25) if 0 < j else 1)), y + (rnd.uniform(-0.7, 0.8) if 0 < j < 4 and x > -7.5 else -1.6 if x < -7.5 else 0), z + b * (wide[i] * t * rnd.uniform(0.8, 1.2))) for i, ((x, z), (a, b)) in enumerate(zip(line, way))])
    for r0, r1 in zip(rows, rows[1:]):
        for i in range(n):
            q = (i + 1) % n
            k.poly(rnd.choice(crag), r0[i], r0[q], r1[q])
            k.poly(rnd.choice(crag), r0[i], r1[q], r1[i])

    def shelter(x0, x1, z0, z1, high, rise):
        """An open shelter: posts with braces on the wall, a hipped roof of slates standing well out."""
        nx, nz = max(1, round((x1 - x0) / 2.6)), max(1, round((z1 - z0) / 2.6))
        spots = {(mix(x0, x1, i / nx), mix(z0, z1, j / nz)) for i in range(nx + 1) for j in range(nz + 1) if i in (0, nx) or j in (0, nz)}
        for x, z in sorted(spots):
            k.box(trim, (0.5, 1.0, 0.5), (x, T, z))
            k.box(wood, (0.22, high - 1, 0.22), (x, T + 1, z))
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if x0 - 0.1 < x + a < x1 + 0.1 and z0 - 0.1 < z + b < z1 + 0.1:
                    k.pipe(wood, [(x, T + high - 1.0, z), (x + a * 0.8, T + high - 0.1, z + b * 0.8)], 0.07, 4)
        k.box(wood, (x1 - x0 + 0.3, 0.3, z1 - z0 + 0.3), ((x0 + x1) / 2, T + high, (z0 + z1) / 2))
        o, y, w = 0.95, T + high + 0.22, min(x1 - x0, z1 - z0) / 2
        eave = [(x0 - o, z0 - o), (x1 + o, z0 - o), (x1 + o, z1 + o), (x0 - o, z1 + o)]
        mid = [(x0 + w * 0.45, z0 + w * 0.45), (x1 - w * 0.45, z0 + w * 0.45), (x1 - w * 0.45, z1 - w * 0.45), (x0 + w * 0.45, z1 - w * 0.45)]
        ridge = [(x0 + w, z0 + w), (x1 - w, z0 + w), (x1 - w, z1 - w), (x0 + w, z1 - w)]
        k.grid(slate, [[(x, y + h, z) for x, z in r_] for r_, h in ((eave, 0), (mid, rise * 0.42), (ridge, rise))], True, 15)
        k.poly(wood, *[(x, y, z) for x, z in eave][::-1])

    shelter(10.7, 15.5, -24.0, -16.8, 3.0, 2.3)
    shelter(-5.5, -0.5, -29.8, -24.8, 2.9, 2.6)
    block(13.8, 17.0, -28.2, -25.0, T - 0.5, T + 3.4, 0)
    for x, z, along, out in ((17.0, -26.6, (0, 1), (1, 0)), (15.4, -28.2, (1, 0), (0, -1)), (13.8, -26.6, (0, 1), (-1, 0))):
        window((x, T + 1.0, z), along, out, 1.1, 1.9)
    for x in (14.1, 16.7):
        for z in (-27.9, -25.3):
            k.box(wood, (0.2, 1.5, 0.2), (x, T + 3.4, z))
    cap(15.4, -26.6, 1.6, T + 4.9, 3.4)
    return k.node("belvedere", 5.0, 0.5, 14, True, True)
