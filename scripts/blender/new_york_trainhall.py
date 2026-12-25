"""Inside the train hall in the old post office on Eighth Avenue, for City Drive to drive through: in from 33rd Street, across it under its
glass roof and out to 31st Street. new-york.py makes it; new_york_squares.py's post_office and scripts/new-york/shapes/post-office.mjs are the
outside, in the same axes. Metres, y up, +x along its heading (uptown), +z to the right (Eighth Avenue). Drawn from photos anyone may look at.
Everything named "_indoor" is lit by the hall's own light (src/drive-app/city/halls.js).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from bronzes import GROUND  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND
X0, X1, Z0, Z1 = -34.0, 35.0, -17.5, 30.0          # The hall, wall to wall.
WAY, HALF, OUT = 6.2, 6.0, 58.4                    # The ways in from the two streets: their middle, half their width, where they come out.
LOW, UP, HIGH = 5.2, 6.4, 10.4                     # The ground storey's ceiling, the floor over it, that one's ceiling.
BAND, EAVES = 12.7, 14.6                           # The lattice, and the plain band over it with the hall's name, under the glass.
BAYS = [mix(X0, X1, i / 4) for i in range(5)]      # The roof's four vaults, a truss between each two.
WELLS = [(x, z) for x in (-25.4, -8.1, 9.1, 26.4) for z in (-6.6, 19.2)]


def y(v):
    return g + 0.06 + v


def bow(z):
    """How far up its bow a truss is, 0 at the walls to 1 in the middle."""
    t = min(1.0, max(0.0, (z - Z0) / (Z1 - Z0)))
    return math.sin(math.pi * t) ** 0.8 if 0 < t < 1 else 0.0


top = lambda z: EAVES + 0.5 + 4.4 * bow(z)  # noqa: E731
foot = lambda z: EAVES + 1.3 * bow(z)  # noqa: E731


def moynihan_hall():
    k = Kit()
    steel, dark, white = mat("mh_steel_indoor", 0x8C8983, 0.6), mat("mh_dark_indoor", 0x2B2E33, 0.6), mat("mh_white_indoor", 0xDAD6CE, 0.6)
    stone, floor, room = mat("mh_marble_indoor", 0xC9C2B4, 0.3), mat("mh_floor_indoor", 0x8E8C89, 0.2), mat("mh_room_indoor", 0xFFD9A8, 0.8)
    glass, strip, text = mat("mh_grille_indoor", 0xE9E7E2, 0.4), mat("mh_strip_lamp_indoor", 0xEAF1FF, 0.4), mat("mh_text_lamp_indoor", 0x8FCBFF, 0.5)
    warm, dial, blue = mat("mh_warm_lamp_indoor", 0xFFC078, 0.4), mat("mh_dial_lamp_indoor", 0xF2EBD6, 0.5), mat("mh_blue_indoor", 0x1D4C86, 0.7)
    red, tan, green = mat("mh_red_indoor", 0xA8322C, 0.8), mat("mh_tan_indoor", 0xB4905F, 0.8), mat("mh_green_indoor", 0x4B6B45, 0.8)
    rnd = random.Random(1914)

    # ---------------------------------------------------------------- The glass: four vaults, each bowed both ways, and the walls of glass that shut their ends.
    n, m = 16, 8
    for a, b in zip(BAYS, BAYS[1:]):
        lift = lambda t, z: top(z) + 2.5 * math.sin(math.pi * t) ** 0.75  # noqa: E731
        k.grid(glass, [[(mix(a, b, j / m), y(lift(j / m, mix(Z0, Z1, i / n))), mix(Z0, Z1, i / n)) for j in range(m + 1)] for i in range(n + 1)], angle=60)
        for z in (Z0, Z1):
            k.grid(glass, [[(mix(a, b, j / m), y(EAVES), z) for j in range(m + 1)], [(mix(a, b, j / m), y(lift(j / m, z)), z) for j in range(m + 1)]], angle=20)
    for x in (X0, X1):
        k.grid(white, [[(x, y(EAVES - 0.1), mix(Z0, Z1, i / n)) for i in range(n + 1)], [(x, y(top(mix(Z0, Z1, i / n)) + 0.1), mix(Z0, Z1, i / n)) for i in range(n + 1)]], angle=20)

    # ---------------------------------------------------------------- The three old trusses between them: bowed chords, uprights and slanting struts, in riveted steel.
    def beam(pts, w, h):
        k.grid(steel, [[(x + e * w / 2, v + f * h / 2, z) for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for x, v, z in pts], True, 30)

    panels = 10
    zs = [mix(Z0, Z1, i / panels) for i in range(panels + 1)]
    for x in BAYS[1:-1]:
        for way in (-1, 1):
            u = x + way * 0.62
            beam([(u, y(top(z)), z) for z in zs], 0.42, 0.5)
            beam([(u, y(foot(z)), z) for z in zs], 0.42, 0.5)
            for i, z in enumerate(zs[1:-1], 1):
                k.box(steel, (0.3, top(z) - foot(z), 0.34), (u, y(foot(z)), z))
            for i in range(panels):
                a, b = (i, i + 1) if i < panels / 2 else (i + 1, i)
                p, q = (u, y(top(zs[a])), zs[a]), (u, y(foot(zs[b])), zs[b])
                if i in (0, panels - 1):
                    continue
                k.pipe(steel, [p, q], 0.2, 4, caps=False)
        for i, z in enumerate(zs):                                  # (Tied across, top and bottom.)
            for f in (top, foot):
                k.box(steel, (1.24, 0.2, 0.26), (x, y(f(z)) - 0.1, z))
    # The clock that hangs from the middle one: four faces in a fluted case.
    cx, cz = BAYS[2], (Z0 + Z1) / 2
    for a in (-0.8, 0.8):
        k.pipe(steel, [(cx, y(12.5), cz + a * 0.8), (cx, y(foot(cz)), cz + a * 1.4)], 0.035, 4, caps=False)
    for w, v0, v1 in ((1.75, 9.9, 12.5), (1.35, 9.45, 9.9), (0.9, 9.05, 9.45)):
        k.box(steel, (w, v1 - v0, w), (cx, y(v0), cz))
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(cx + ax * 0.875, cz + az * 0.875, ax, az)
        for s in (-0.72, -0.5, 0.5, 0.72):
            k.box(steel, (0.12, 2.6, 0.1), (s, y(9.9), 0.04), F)
        k.poly(dark, *[F(math.sin(TAU * i / 28) * 0.8, y(11.2) + math.cos(TAU * i / 28) * 0.8, 0.1) for i in range(28)])
        k.poly(dial, *[F(math.sin(TAU * i / 28) * 0.72, y(11.2) + math.cos(TAU * i / 28) * 0.72, 0.12) for i in range(28)])
        for i in range(12):
            a, r, q = TAU * i / 12, 0.6, 0.075 if i % 3 == 0 else 0.045
            k.poly(dark, *[F(math.sin(a) * (r + e * q) + math.cos(a) * f * 0.022, y(11.2) + math.cos(a) * (r + e * q) - math.sin(a) * f * 0.022, 0.135) for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        for a, r, w in ((TAU * 0.845, 0.36, 0.035), (TAU * 0.139, 0.55, 0.024)):
            k.poly(dark, *[F(math.sin(a) * e * r + math.cos(a) * f * w, y(11.2) + math.cos(a) * e * r - math.sin(a) * f * w, 0.14) for e, f in ((-0.2, -1), (1, -0.5), (1, 0.5), (-0.2, 1))])

    # ---------------------------------------------------------------- Its four walls, alike: columns, shops below, a gallery of rooms over them, the lattice, and the hall's name.
    def wall(F, half, bays, name, gaps=()):
        """gaps: the bays ( by number ) that are a way through."""
        ss = [mix(-half, half, i / bays) for i in range(bays + 1)]
        for i, s in enumerate(ss):
            if i in (0, bays):
                continue
            k.box(stone, (1.3, 1.7, 1.0), (s, y(0), -0.15), F)
            k.box(steel, (0.85, BAND - 1.7, 0.7), (s, y(1.7), -0.2), F)
        for i, (a, b) in enumerate(zip(ss, ss[1:])):
            p = lambda t, v, d, a=a, b=b: F(mix(a, b, t), y(v), d)  # noqa: E731
            # The rooms over: a glass rail before them, their ceiling's lamps, their lit back wall.
            k.poly(floor, p(0, UP, -3.4), p(1, UP, -3.4), p(1, UP, 0), p(0, UP, 0))
            k.poly(white, p(0, HIGH, -3.4), p(1, HIGH, -3.4), p(1, HIGH, 0), p(0, HIGH, 0))
            k.poly(room, p(0, UP, -3.4), p(1, UP, -3.4), p(1, HIGH, -3.4), p(0, HIGH, -3.4))
            for t in (0.3, 0.7):
                k.poly(strip, *[p(t + e * 0.05, HIGH - 0.03, d) for e, d in ((-1, -3.0), (1, -3.0), (1, -0.6), (-1, -0.6))])
            for t in (0.0, 1 / 3, 2 / 3):                           # (The frames of their windows, and tables behind the rail.)
                k.box(dark, (0.1, HIGH - UP, 0.08), (mix(a, b, t), y(UP), -3.3), F)
            k.box(steel, (b - a, 0.09, 0.07), ((a + b) / 2, y(UP + 1.02), -0.1), F)
            for t in (0.25, 0.5, 0.75):
                k.box(steel, (0.05, 1.05, 0.05), (mix(a, b, t), y(UP), -0.1), F)
            # The beam between the storeys, a line of light under it.
            k.box(dark, (b - a, UP - LOW, 0.5), ((a + b) / 2, y(LOW), -0.2), F)
            k.box(strip, (b - a, 0.12, 0.05), ((a + b) / 2, y(LOW + 0.05), 0.07), F)
            k.box(strip, (b - a, 0.12, 0.05), ((a + b) / 2, y(HIGH + 0.05), 0.07), F)
            # The lattice.
            k.poly(dark, *[p(t, v, -0.35) for t, v in ((0, HIGH), (1, HIGH), (1, BAND), (0, BAND))])
            for v in (HIGH, BAND - 0.3):
                k.box(steel, (b - a, 0.34, 0.36), ((a + b) / 2, y(v), -0.12), F)
            for j in range(4):
                t0, t1 = j / 4, (j + 1) / 4
                v0, v1 = (HIGH + 0.3, BAND - 0.3) if j % 2 == 0 else (BAND - 0.3, HIGH + 0.3)
                k.pipe(steel, [p(t0, v0, -0.12), p(t1, v1, -0.12)], 0.11, 4, caps=False)
            if i in gaps:
                continue
            # The shops: a lit back, a board over it, something on their shelves; or a wall of blue, where the trains' tickets are.
            deep = -3.8
            k.poly(floor, p(0, 0, deep), p(1, 0, deep), p(1, 0, 0.0), p(0, 0, 0.0))
            k.poly(white, p(0, LOW, deep), p(1, LOW, deep), p(1, LOW, 0.0), p(0, LOW, 0.0))
            sold = i % 3 != 1
            k.poly(room if sold else blue, *[p(t, v, deep) for t, v in ((0, 0), (1, 0), (1, LOW), (0, LOW))])
            for t in (0.25, 0.5, 0.75):
                k.poly(warm, *[p(t + e * 0.03, LOW - 0.03, d) for e, d in ((-1, -2.6), (1, -2.6), (1, -2.2), (-1, -2.2))])
            k.box(dark, (b - a - 1.3, 0.7, 0.1), ((a + b) / 2, y(3.9), deep + 0.1), F)
            for t in (0.0, 1.0):
                k.box(stone, (0.5, LOW, 0.5), (mix(a, b, t), y(0), deep + 0.2), F)
            if sold:
                for v in (0.5, 1.3, 2.1, 2.9):
                    k.box(white, ((b - a) * 0.76, 0.05, 0.3), ((a + b) / 2, y(v), deep + 0.15), F)
                    s = mix(a, b, 0.14)
                    while s < mix(a, b, 0.84):
                        w, h = rnd.uniform(0.25, 0.7), rnd.uniform(0.28, 0.6)
                        k.poly(rnd.choice((red, blue, tan, green, white, dark, stone)), *[F(q, y(v + 0.05 + e), deep + 0.28) for q, e in ((s, 0), (s + w, 0), (s + w, h), (s, h))])
                        s += w + rnd.uniform(0.05, 0.4)
            else:
                for t in (0.22, 0.5, 0.78):
                    k.box(dark, (1.0, 1.9, 0.5), (mix(a, b, t), y(0), deep + 0.3), F)
                    k.poly(text, *[p(t + e, v, deep + 0.57) for e, v in ((-0.045, 1.0), (0.045, 1.0), (0.045, 1.6), (-0.045, 1.6))])
        # (Shut at its ends, back to where the next wall's own begin.)
        for s in (-half, half):
            k.poly(white, *[F(s, y(v), d) for v, d in ((0, 0.0), (0, -3.8), (BAND, -3.8), (BAND, 0.0))])
        # Over it all the plain band, and what's cut on it.
        k.poly(white, *[F(s, y(v), 0.0) for s, v in ((-half, BAND), (half, BAND), (half, EAVES), (-half, EAVES))])
        for v, d in ((BAND, 0.25), (EAVES - 0.35, 0.4)):
            k.box(white, (half * 2, 0.35, d), (0, y(v), d / 2), F)
        letters(k, dark, F, name, 0, y(BAND + 0.62), 0.62, 0.06, half * 1.7, 2)

    name = "DANIEL PATRICK MOYNIHAN TRAIN HALL"
    mx, mz = (X0 + X1) / 2, (Z0 + Z1) / 2
    wall(facing(mx, Z0, 0, 1), (X1 - X0) / 2, 8, name)
    wall(facing(mx, Z1, 0, -1), (X1 - X0) / 2, 8, name)
    # (Seen from in here the ways out are the middle of the five bays, 9.5 m each: a column either side of them, 12 m apart.)
    for x, a in ((X0, 1), (X1, -1)):
        wall(facing(x, mz, a, 0), (Z1 - Z0) / 2, 5, "PENNSYLVANIA STATION", (1, 2, 3))

    # ---------------------------------------------------------------- The floor, with the holes its moving stairs go down.
    long, wide = 9.6, 2.7
    xs = sorted({X0, X1, *[x + e * long / 2 for x, _ in WELLS for e in (-1, 1)]})
    zs = sorted({Z0, Z1, *[z + e * wide / 2 for _, z in WELLS for e in (-1, 1)]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            if not any(abs((a + b) / 2 - x) < long / 2 and abs((c + d) / 2 - z) < wide / 2 for x, z in WELLS):
                k.poly(floor, (a, y(0), c), (b, y(0), c), (b, y(0), d), (a, y(0), d))
    for i, (x, z) in enumerate(WELLS):
        way = 1 if x < mx else -1                                   # (They go down to the middle.)
        deep = 4.6
        at = lambda s, v, o, x=x, z=z, way=way: (x + way * s, y(v), z + o)  # noqa: E731
        w, h = wide / 2, long / 2
        for o in (-w, w):
            k.poly(white, at(-h, 0, o), at(h, 0, o), at(h, -deep, o), at(-h, 0, o))
            k.poly(white, at(-h, 0, o), at(h, 0, o), at(h, -deep, o), at(-h, -deep, o))
            k.box(strip, (long, 0.06, 0.05), (x, y(-0.35), z + o - math.copysign(0.03, o)))
        k.poly(dark, at(h, 0, -w), at(h, 0, w), at(h, -deep, w), at(h, -deep, -w))
        for o in (-0.66, 0.66):                                     # (Two of them, side by side, steps and hand rails.)
            steps = 13
            for j in range(steps):
                s0 = -h + 0.9 + j * 0.62
                k.box(dark, (0.6, 0.34, 1.0), at(s0 + 0.3, -0.36 * (j + 1) + 0.02, o))
            for e in (-0.56, 0.56):
                k.grid(steel, [[at(s, v + q, o + e) for q in (-0.5, 0.95)] for s, v in ((-h + 0.2, 0.0), (-h + 1.0, 0.0), (h - 0.2, -4.3))], angle=30)
        # The rail round it, glass in steel, and light along its foot.
        for o in (-w - 0.12, w + 0.12):
            k.box(steel, (long + 0.24, 0.07, 0.08), (x, y(1.06), z + o))
            k.box(white, (long + 0.24, 0.2, 0.12), (x, y(0), z + o))
            for s in (-h, -h / 2, 0, h / 2, h):
                k.box(steel, (0.05, 1.06, 0.05), (x + s, y(0), z + o))
        k.box(steel, (0.08, 0.07, wide + 0.24), (x + way * (h + 0.12), y(1.06), z))
        k.box(white, (0.12, 0.2, wide + 0.24), (x + way * (h + 0.12), y(0), z))
        # The tall sign that says which trains are down there.
        two = (f"{5 + 2 * (i // 2)}", f"{6 + 2 * (i // 2)}")
        px, pz = x - way * (h + 0.1), z + (w + 0.75) * (1 if z > WAY else -1)
        k.box(dark, (0.95, 4.3, 0.95), (px, y(0), pz))
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            F = facing(px + ax * 0.475, pz + az * 0.475, ax, az)
            letters(k, text, F, two[0], 0, y(3.25), 0.62, 0.02, 0.8, 2)
            k.box(text, (0.6, 0.05, 0.02), (0, y(3.08), 0.01), F)
            letters(k, text, F, two[1], 0, y(2.25), 0.62, 0.02, 0.8, 2)
            letters(k, text, F, "TRACK", 0, y(4.0), 0.16, 0.02, 0.8, 1)

    # ---------------------------------------------------------------- The ways in from the streets.
    for x, a in ((X0, -1), (X1, 1)):
        run = abs(OUT * a - x)
        at = lambda s, v, o, x=x, a=a: (x + a * s, y(v), WAY + o)  # noqa: E731
        cells = 6
        for i in range(cells):
            s0, s1 = run * i / cells, run * (i + 1) / cells
            k.poly(floor, at(s0, 0, -HALF), at(s1, 0, -HALF), at(s1, 0, HALF), at(s0, 0, HALF))
            k.poly(white, at(s0, LOW, -HALF), at(s1, LOW, -HALF), at(s1, LOW, HALF), at(s0, LOW, HALF))
            for o in (-HALF, HALF):
                k.poly(stone, at(s0, 0, o), at(s1, 0, o), at(s1, LOW, o), at(s0, LOW, o))
                F = facing(x + a * (s0 + s1) / 2, WAY + o, 0, -math.copysign(1, o))
                k.box(white, (0.5, LOW, 0.18), (-(s1 - s0) / 2, y(0), 0.09), F)
                if i % 2:                                           # (A shop's window in every other bay.)
                    k.poly(room, *[F(e * (s1 - s0) * 0.36, y(v), 0.04) for e, v in ((-1, 0.5), (1, 0.5), (1, 3.4), (-1, 3.4))])
                    k.box(dark, ((s1 - s0) * 0.76, 0.5, 0.08), (0, y(3.4), 0.06), F)
                    for e in (-0.76, -0.25, 0.25, 0.76):
                        k.box(dark, (0.07, 2.9, 0.08), (e * (s1 - s0) * 0.48, y(0.5), 0.06), F)
            for o in (-2.9, 2.9):
                k.box(strip, ((s1 - s0) * 0.8, 0.05, 0.28), at((s0 + s1) / 2, LOW - 0.06, o))
        # Round the hall's end, over and beside the way in: the ground storey's own wall there, back to its columns.
        F = facing(x, mz, -a, 0)
        side = lambda z, F=F, a=a: (z - mz) * -a  # noqa: E731
        third = (Z1 - Z0) / 10
        for z0, z1 in ((mz - third * 3, WAY - HALF), (WAY + HALF, mz + third * 3)):
            k.poly(stone, *[F(side(z), y(v), -0.3) for z, v in ((z0, 0), (z1, 0), (z1, LOW), (z0, LOW))])
        # Round its mouth, a plain stone frame that stands out from the wall.
        D = facing(a * OUT, WAY, a, 0)
        for o in (-1, 1):
            k.box(stone, (0.9, LOW + 1.0, 1.6), (o * (HALF + 0.45), y(-0.1), -0.45), D)
        k.box(stone, (HALF * 2, 0.95, 1.6), (0, y(LOW), -0.45), D)
        k.box(white, (HALF * 2 + 3.0, 0.3, 3.2), (0, y(LOW + 0.95), 1.0), D)      # (A canopy.)
        k.box(strip, (HALF * 2 + 2.0, 0.06, 0.2), (0, y(LOW + 0.9), 2.2), D)
        letters(k, dark, D, "MOYNIHAN TRAIN HALL", 0, y(LOW + 0.22), 0.5, 0.37, HALF * 1.7, 4)
        # At the street: glass either side of the open middle, a canopy, the hall's name.
        for o in (-1, 1):
            k.box(dark, (0.25, 3.6, 0.3), (o * 4.4, y(0), -0.6), D)
            k.poly(room, *[D(o * s, y(v), -0.6) for s, v in ((4.5, 0.1), (HALF, 0.1), (HALF, 3.5), (4.5, 3.5))])
            k.box(dark, (0.12, 3.6, 0.2), (o * 5.2, y(0), -0.55), D)
        k.box(dark, (HALF * 2, 0.4, 0.4), (0, y(3.5), -0.6), D)
        k.poly(room, *[D(s, y(v), -0.62) for s, v in ((-HALF, 3.9), (HALF, 3.9), (HALF, LOW), (-HALF, LOW))])
    return k.node("moynihan-hall", 7.0, 0.4, 14, False, True)
