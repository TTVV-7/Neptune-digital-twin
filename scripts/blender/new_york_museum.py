"""Inside the natural history museum on Central Park West, for City Drive to drive through: in under the great arch and round two dinosaurs' bones,
past a herd of elephants, down and round under a blue whale and out on 77th Street, or out past the planets on 81st. new-york.py makes both halls;
new_york_more.py's natural_history is the outside, in the same axes. Metres, y up, +x along its heading (Central Park West), +z to the right (77th
Street). Drawn from photos anyone may look at; the bones' poses, the wall paintings and the scenes behind glass are our own.
Everything named "_indoor" is lit by the hall's own light (src/drive-app/city/halls.js, hall-museum.js).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from bronzes import GROUND  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from new_york_beasts import beast, blue_whale, elephant, longneck, spot, tyrannosaur  # noqa: E402
from paris import facing  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND
MID = -14.5                                         # The middle of the way in from Central Park West ( z ), and of both halls behind it.
FLOOR = g + 2.4                                     # Up the front steps: how high the bones and the elephants stand.
RX0, RX1, RH = 63.0, 96.6, 10.0                     # The bones' hall: its ends, half its width.
SPRING = 15.0                                       # Where its vault springs from.
EX0, EX1, EZ0, EZ1 = 14.0, 57.0, -30.0, 1.0         # The elephants' hall.
GALLERY, CEILING, DEEP = 5.6, 11.0, 3.8             # Its gallery's floor, its ceiling, how far the gallery stands out.
DOOR = 4.4                                          # Half the width of the ways through.
NORTH, SOUTH = 40.0, 20.0                           # The ways out of the elephants' hall ( x ): to the planets, to the whale.
WX0, WX1, WZ0, WZ1 = -32.0, 26.0, 16.0, 60.0        # The whale's hall.
WAY, WAY_HALF, OUT = -6.5, 5.0, 100.6               # Its way out to 77th Street: its middle, half its width, where it comes out ( z ).


def holed(k, m, p, s0, s1, v0, v1, holes, h0, h1):
    """A wall p( s, v ) from s0 to s1, v0 to v1 with square holes ( a, b ) in it, all from h0 up to h1."""
    if h0 > v0 + 1e-4:
        k.poly(m, p(s0, v0), p(s1, v0), p(s1, h0), p(s0, h0))
    if v1 > h1 + 1e-4:
        k.poly(m, p(s0, h1), p(s1, h1), p(s1, v1), p(s0, v1))
    at = s0
    for a, b in sorted(holes):
        if a > at + 1e-4:
            k.poly(m, p(at, h0), p(a, h0), p(a, h1), p(at, h1))
        at = b
    if s1 > at + 1e-4:
        k.poly(m, p(at, h0), p(s1, h0), p(s1, h1), p(at, h1))


def dinosaur_hall():
    k = Kit()
    y = lambda v: FLOOR + v  # noqa: E731
    stone, plain, vault = mat("mu_stone_indoor", 0xD3C3A4, 0.8), mat("mu_plain_indoor", 0xCDBE9F, 0.8), mat("mu_vault_indoor", 0xE2D3AE, 0.9)
    floor, hall = mat("mu_floor_indoor", 0x8B8176, 0.2), mat("mu_hall_floor_indoor", 0x9C7C5C, 0.2)
    red, black, bronze_ = mat("mu_red_marble_indoor", 0x8E4A34, 0.3), mat("mu_black_marble_indoor", 0x2A2C2D, 0.3), mat("mu_bronze_indoor", 0x8A6A3C, 0.4)
    pane, dark, green = mat("mu_pane_indoor", 0xDDE8F0, 0.3), mat("mu_dark_indoor", 0x221C18, 0.8), mat("mu_green_indoor", 0x3E5B50, 0.6)
    bones, teeth, sand = mat("mu_bone_hide_indoor", 0x6A4B34, 0.6), mat("mu_teeth_indoor", 0xD8C49A, 0.5), mat("mu_sand_indoor", 0xB89B72, 1.0)
    hide, ivory, oak = mat("mu_elephant_hide_indoor", 0x8E8175, 0.9), mat("mu_ivory_indoor", 0xE8DDC0, 0.5), mat("mu_oak_indoor", 0x9A6A38, 0.6)
    white, lamp, scene = mat("mu_white_indoor", 0xD9D2C0, 0.9), mat("mu_warm_lamp_indoor", 0xFFD9A0, 0.4), mat("mu_scene_indoor", 0xFFFFFF, 0.9)
    tan, fur = mat("mu_tan_hide_indoor", 0xA97B4C, 0.9), mat("mu_fur_hide_indoor", 0x3B2C22, 0.9)
    gold, rust, cream, teal = mat("mu_gold_paint_indoor", 0xC49A54, 0.9), mat("mu_rust_paint_indoor", 0x99553A, 0.9), mat("mu_cream_paint_indoor", 0xE0CDA0, 0.9), mat("mu_teal_paint_indoor", 0x5C7A72, 0.9)
    rnd = random.Random(1936)

    # ================================================================ The bones' hall.
    mx, L = (RX0 + RX1) / 2, RX1 - RX0
    k.poly(floor, *[(x, y(0), z) for x, z in ((RX0, MID - RH), (RX1, MID - RH), (RX1, MID + RH), (RX0, MID + RH))])
    for e in (-1, 1):                                               # (And in the recess each side.)
        k.poly(floor, *[(mx + s, y(0), MID + e * z) for s, z in ((-7.0, RH - 0.01), (7.0, RH - 0.01), (7.0, RH + 1.9), (-7.0, RH + 1.9))])
    # The vault: eight-sided coffers, a rose in each, small square ones where four meet.
    nx, na = 10, 9
    q = 0.5 - 1 / (2 + math.sqrt(2))                                # (An eight-sided cell's own flat side, half of it.)
    ring = [(0.5, -q), (0.5, q), (q, 0.5), (-q, 0.5), (-0.5, q), (-0.5, -q), (-q, -0.5), (q, -0.5)]

    def over(i, a, d):
        t = math.pi * a / na
        return (RX0 + L * i / nx, y(SPRING + math.sin(t) * (RH + d)), MID - math.cos(t) * (RH + d))

    for i in range(nx):
        for j in range(na):
            at = lambda r, d, i=i, j=j: [over(i + 0.5 + u * r, j + 0.5 + v * r, d) for u, v in ring]  # noqa: E731
            k.grid(vault, [at(1, 0), at(0.88, 0), at(0.84, 0.28), at(0.66, 0.28), at(0.62, 0.5), at(0.3, 0.5), at(0.26, 0.38)], True, 20)
            k.poly(vault, *at(0.26, 0.38))
    for i in range(nx + 1):
        for j in range(na + 1):
            at = lambda r, d, i=i, j=j: [over(min(nx, max(0, i + u * r)), min(na, max(0, j + v * r)), d) for u, v in ((0.5 - q, 0), (0, 0.5 - q), (q - 0.5, 0), (0, q - 0.5))]  # noqa: E731
            k.grid(vault, [at(1, 0), at(0.72, 0), at(0.6, 0.25)], True, 20)
            k.poly(vault, *at(0.6, 0.25))
    # Its end walls over the cornice: a half moon of a window in each.
    foot, moon = SPRING + 0.7, 7.2
    for x, a in ((RX0, 1), (RX1, -1)):
        F = facing(x, MID, a, 0)
        n = 24
        arc = lambda r, v0, t: F(-math.cos(t) * r, y(v0 + math.sin(t) * r), 0)  # noqa: E731, B023
        k.grid(plain, [[arc(RH + 0.6, SPRING, math.pi * i / n) for i in range(n + 1)], [arc(moon, foot, math.pi * i / n) for i in range(n + 1)]], angle=20)
        k.poly(plain, F(-RH, y(SPRING)), F(RH, y(SPRING)), F(moon, y(foot)), F(-moon, y(foot)))
        rim = [(-math.cos(math.pi * i / n) * moon, foot + math.sin(math.pi * i / n) * moon) for i in range(n + 1)]
        k.grid(plain, [[F(s, y(v), d) for s, v in rim + rim[:1]] for d in (0.0, -0.9)], angle=30)
        k.poly(pane, *[F(s, y(v), -0.9) for s, v in rim])
        for i in range(-4, 5):
            s = i * moon / 5
            k.box(dark, (0.22 if abs(i) in (1, 4) else 0.08, math.sqrt(moon ** 2 - s * s), 0.14), (s, y(foot), -0.8), F)
        for v in (1.4, 2.8, 4.2, 5.6):
            k.box(dark, (2 * math.sqrt(moon ** 2 - v * v), 0.08, 0.1), (0, y(foot + v), -0.8), F)

    # Its four walls: stone in courses, in the middle of each a deep recess with two great red columns before a painting.
    TOP, REC, IN = 12.4, 7.0, 1.9
    frieze = [(0, TOP), (0.12, TOP), (0.12, TOP + 0.5), (0.2, TOP + 0.55), (0.2, TOP + 1.05), (0.1, TOP + 1.1), (0.1, TOP + 1.6), (0.35, TOP + 1.75), (0.75, TOP + 2.05), (0.8, TOP + 2.45), (0.55, TOP + 2.6), (0, SPRING)]

    def painting(F, s0, s1, v0, v1, kind):
        """A wall painting of our own: 0 a canal dug through hills and the ships in it, 1 the plains and what lives there."""
        p = lambda s, v, d=0.0: F(mix(s0, s1, s), y(mix(v0, v1, v)), 0.02 + d - IN)  # noqa: E731
        shape = lambda m, pts, d: k.poly(m, *[p(s, v, d) for s, v in pts])  # noqa: E731
        shape(gold, ((0, 0), (1, 0), (1, 1), (0, 1)), 0)
        sun = 0.5 if kind else 0.3
        shape(cream, [(sun + 0.13 * math.cos(TAU * i / 20), 0.74 + 0.13 * (s1 - s0) / (v1 - v0) * math.sin(TAU * i / 20)) for i in range(20)], 0.02)
        shape(rust, [(0, 0.3), (0, 0.56), (0.12, 0.66), (0.24, 0.52), (0.4, 0.62), (0.55, 0.47), (0.7, 0.6), (0.86, 0.68), (1, 0.54), (1, 0.3)], 0.03)
        shape(teal, [(0, 0.16), (0, 0.4), (0.2, 0.46), (0.42, 0.36), (0.66, 0.44), (1, 0.38), (1, 0.16)], 0.04)
        shape(cream if not kind else tan, [(0, 0), (0, 0.24), (0.3, 0.28), (0.62, 0.23), (1, 0.27), (1, 0)], 0.05)
        if kind == 0:
            shape(teal, [(0.3, 0), (0.44, 0.27), (0.56, 0.27), (0.72, 0)], 0.06)
            for s, v, w in ((0.5, 0.17, 0.2), (0.24, 0.33, 0.13)):
                shape(fur, [(s - w, v + 0.05), (s - w * 0.8, v), (s + w * 0.7, v), (s + w, v + 0.06)], 0.07)
                shape(cream, [(s - w * 0.5, v + 0.05), (s + w * 0.4, v + 0.055), (s + w * 0.35, v + 0.09), (s - w * 0.45, v + 0.085)], 0.075)
                for f in (-0.2, 0.1):
                    shape(rust, [(s + f * w * 1.5 - 0.013, v + 0.08), (s + f * w * 1.5 + 0.013, v + 0.08), (s + f * w * 1.5 + 0.013, v + 0.16), (s + f * w * 1.5 - 0.013, v + 0.16)], 0.08)
            for s, up in ((0.1, 0.3), (0.88, 0.36), (0.78, 0.26)):
                shape(fur, [(s - 0.008, 0.12), (s + 0.008, 0.12), (s + 0.02, 0.12 + up), (s + 0.008, 0.12 + up)], 0.08)
                for i in range(7):
                    a = math.pi * (i - 0.5) / 5.6
                    shape(teal if i % 2 else fur, [(s + 0.014, 0.12 + up), (s + 0.014 + 0.05 * math.cos(a), 0.13 + up + 0.07 * math.sin(a)), (s + 0.014 + 0.095 * math.cos(a), 0.1 + up + 0.055 * math.sin(a))], 0.085)
        else:
            for s, v, w, e in ((0.16, 0.13, 0.75, 1), (0.8, 0.17, 0.62, -1), (0.62, 0.05, 0.5, 1)):
                z = lambda u, h, s=s, v=v, w=w, e=e: (s + e * u * w * 0.16, v + h * w * 0.4)  # noqa: E731
                shape(fur if w < 0.7 else cream, [z(-0.5, 0.42), z(0.4, 0.5), z(0.85, 1.12), z(1.12, 1.05), z(1.1, 0.97), z(0.92, 0.95), z(0.6, 0.3), z(-0.45, 0.24)], 0.07)
                for u in (-0.42, -0.3, 0.32, 0.44):
                    shape(fur if w < 0.7 else cream, [z(u, 0.3), z(u + 0.08, 0.3), z(u + 0.05, -0.1), z(u, -0.1)], 0.07)
            for s, up in ((0.38, 0.34), (0.93, 0.42)):
                shape(fur, [(s - 0.012, 0.14), (s + 0.012, 0.14), (s + 0.006, 0.14 + up), (s - 0.006, 0.14 + up)], 0.08)
                shape(teal, [(s - 0.13, 0.12 + up), (s - 0.06, 0.18 + up), (s + 0.05, 0.19 + up), (s + 0.13, 0.13 + up), (s + 0.04, 0.11 + up)], 0.085)

    def wall(F, half, kind, door=0.0, arch=False, words=()):
        p = lambda s, v, d=0.0: F(s, y(v), d)  # noqa: E731
        for e in (-1, 1):
            a, b = sorted((e * half, e * REC))
            for i in range(3 if half > 12 else 1):
                m = 3 if half > 12 else 1
                k.poly(stone, p(mix(a, b, i / m), 0), p(mix(a, b, (i + 1) / m), 0), p(mix(a, b, (i + 1) / m), TOP), p(mix(a, b, i / m), TOP))
            k.poly(stone, p(e * REC, 0), p(e * REC, 0, -IN), p(e * REC, TOP, -IN), p(e * REC, TOP))
            k.box(black, (abs(b - a), 0.55, 0.12), ((a + b) / 2, y(0), 0.06), F)
            # The columns: a dark foot, a drum of red marble, a gilt head of leaves.
            s = e * (door + 1.35 if door else 4.0)
            C = F(s, 0, -0.75)
            k.box(black, (1.9, 0.5, 1.9), (s, y(0), -0.75), F)
            k.turned(red, [(0.9, y(0.5)), (0.92, y(0.75)), (0.74, y(1.0)), (0.74, y(5.0)), (0.64, y(TOP - 1.5))], 18, (C[0], 0, C[2]))
            k.turned(gold, [(0.64, y(TOP - 1.5)), (0.72, y(TOP - 1.4)), (0.68, y(TOP - 1.3)), (0.74, y(TOP - 0.9)), (0.98, y(TOP - 0.42)), (0.84, y(TOP - 0.3))], 12, (C[0], 0, C[2]))
            k.box(gold, (1.8, 0.3, 1.8), (s, y(TOP - 0.3), -0.75), F)
            for i in range(8):
                t = TAU * i / 8
                k.pipe(gold, [(C[0] + math.cos(t) * r, y(v), C[2] + math.sin(t) * r) for r, v in ((0.7, TOP - 1.35), (0.86, TOP - 0.8), (1.08, TOP - 0.62))], [0.13, 0.12, 0.05], 4)
        k.poly(plain, p(-REC, TOP), p(REC, TOP), p(REC, TOP, -IN), p(-REC, TOP, -IN))
        if arch:
            # The tall window over the doors one comes in by, bronze bars in it; and the doors, folded right back.
            ends = facing(F.o[0] - F.n[0] * IN, F.o[2], *F.n)
            k.arch(stone, ends, -REC, REC, y(0), y(TOP), 0, 4.7, y(7.2), None, 0.8, 14, (0.5, 0.12))
            rim = [(-math.cos(math.pi * i / 14) * 4.7, 7.2 + math.sin(math.pi * i / 14) * 4.7) for i in range(15)]
            k.poly(pane, ends(-4.7, y(5.0), -0.8), *[ends(s, y(v), -0.8) for s, v in rim], ends(4.7, y(5.0), -0.8))
            k.box(bronze_, (9.4, 0.5, 0.3), (0, y(4.7), -0.75), ends)
            for i in range(-4, 5):
                s = i * 0.94
                k.box(bronze_, (0.09 if i else 0.2, 2.2 + math.sqrt(4.7 ** 2 - s * s), 0.12), (s, y(5.0), -0.7), ends)
            for v in (6.1, 7.2, 8.3, 9.4, 10.5):
                k.box(bronze_, (9.4 if v < 7.3 else 2 * math.sqrt(4.7 ** 2 - (v - 7.2) ** 2), 0.09, 0.12), (0, y(v), -0.7), ends)
            for e in (-1, 1):
                k.box(bronze_, (0.14, 4.6, 1.5), (e * 4.6, y(0), 0.35), ends)
        elif door:
            holed(k, stone, lambda s, v: p(s, v, -IN), -REC, REC, 0, 6.9, [(-door, door)], 0, 6.2)
            painting(F, -REC, REC, 6.9, TOP, kind)
            k.box(gold, (REC * 2, 0.3, 0.2), (0, y(6.75), -IN + 0.1), F)
        else:
            painting(F, -REC, REC, 0.6, TOP, kind)
            k.box(black, (REC * 2, 0.6, 0.2), (0, y(0), -IN + 0.1), F)
            k.box(bronze_, (3.0, 4.7, 0.24), (0, y(0), -IN + 0.12), F)
            k.box(gold, (3.6, 0.4, 0.4), (0, y(4.7), -IN + 0.2), F)
            for s in (-0.72, 0.72):
                for v in (0.4, 1.8, 3.2):
                    k.box(dark, (1.1, 1.15, 0.05), (s, y(v), -IN + 0.25), F)
        k.cornice(plain, F, -half - 0.4, half + 0.4, [(d, y(v)) for d, v in frieze], False)
        for i in range(round(half * 2 / 0.72)):                     # (Small blocks under the cornice's shelf.)
            k.box(plain, (0.3, 0.2, 0.3), (-half + 0.36 + i * 0.72, y(TOP + 1.76), 0.42), F)
        # What's cut over the plain stretches, and rows of small cut lines under it, too fine to read from a car.
        for s, word in zip((-(half + REC) / 2, (half + REC) / 2), words):
            letters(k, tan, F, word, s, y(9.7), 0.62, 0.015, 7.0, 1)
            for i in range(9):
                w = rnd.uniform(2.2, 3.1)
                k.poly(tan, *[F(s + e * w, y(8.8 - i * 0.45 + u), 0.012) for e, u in ((-1, 0), (1, 0), (1, 0.09), (-1, 0.09))])

    wall(facing(mx, MID - RH, 0, 1), L / 2, 0, words=("YOUTH", "NATURE"))
    wall(facing(mx, MID + RH, 0, -1), L / 2, 1, words=("ADVENTURE", "THE WILD"))
    wall(facing(RX0, MID, 1, 0), RH, 1, DOOR)
    wall(facing(RX1, MID, -1, 0), RH, 0, 4.7, True)
    # Between the doors and the great arch outside.
    k.poly(floor, *[(x, y(0), MID + z) for x, z in ((RX1 + IN + 0.7, -5.6), (103.2, -5.6), (103.2, 5.6), (RX1 + IN + 0.7, 5.6))])
    k.poly(floor, *[(x, y(0), MID + z) for x, z in ((RX1 - 0.01, -REC), (RX1 + IN + 0.8, -REC), (RX1 + IN + 0.8, REC), (RX1 - 0.01, REC))])
    # Four tall lamps in its corners, that light the vault.
    for ex in (-1, 1):
        for ez in (-1, 1):
            x, z = mx + ex * (L / 2 - 1.3), MID + ez * (RH - 1.3)
            k.turned(bronze_, [(0.42, y(0)), (0.4, y(0.12)), (0.09, y(0.3)), (0.06, y(3.0)), (0.12, y(3.1)), (0.42, y(3.5)), (0.44, y(3.56))], 10, (x, 0, z))
            k.turned(lamp, [(0.43, y(3.56)), (0.01, y(3.62))], 10, (x, 0, z))

    # The bones, on a low island of sand: the hunter at the front, to meet whoever drives in, and the long-necked one reared up behind it.
    n, cx = 40, 79.6
    edge = lambda t, r: (cx + math.copysign(abs(math.cos(t)) ** 0.75, math.cos(t)) * r * 10.6, MID + math.copysign(abs(math.sin(t)) ** 0.75, math.sin(t)) * (r * 3.5))  # noqa: E731
    lump = lambda x, z: 0.42 + 0.1 * math.sin(x * 1.3) * math.cos(z * 1.7) + 0.05 * math.sin(x * 3.1 + z * 2.2)  # noqa: E731
    k.grid(black, [[(edge(TAU * i / n, r)[0], y(v), edge(TAU * i / n, r)[1]) for i in range(n)] for r, v in ((1.03, 0.0), (1.03, 0.4), (0.99, 0.4), (0.99, 0.3))], True, 30)
    rows = [[(x, y(lump(x, z) if r < 0.95 else 0.34), z) for x, z in (edge(TAU * i / n, r) for i in range(n))] for r in (0.99, 0.9, 0.7, 0.45, 0.2)]
    k.grid(sand, rows, True, 70)
    k.poly(sand, *rows[-1])
    tyrannosaur(k, bones, teeth, (83.6, y(0.4), MID + 0.9), -0.42, 1.14, 0.55)
    longneck(k, bones, (76.6, y(0.4), MID - 0.9), 0.04, 1.0)

    # ================================================================ The way through to the elephants, and their hall.
    k.poly(floor, *[(x, y(0), MID + z) for x, z in ((EX1 - 0.2, -DOOR), (RX0 + 0.01, -DOOR), (RX0 + 0.01, DOOR), (EX1 - 0.2, DOOR))])
    k.poly(plain, *[(x, y(6.2), MID + z) for x, z in ((EX1 - 0.4, -DOOR), (RX0 - IN, -DOOR), (RX0 - IN, DOOR), (EX1 - 0.4, DOOR))])
    k.box(lamp, (1.6, 0.06, 1.6), ((EX1 + RX0 - IN) / 2, y(6.12), MID))
    for e in (-1, 1):
        k.poly(stone, *[(x, y(v), MID + e * DOOR) for x, v in ((EX1 - 0.4, 0), (RX0 - IN + 0.01, 0), (RX0 - IN + 0.01, 6.2), (EX1 - 0.4, 6.2))])
        k.poly(floor, *[(x, y(0), MID + e * z) for x, z in ((RX0 - IN, DOOR), (RX0 + 0.01, DOOR), (RX0 + 0.01, REC), (RX0 - IN, REC))])

    k.poly(hall, *[(x, y(0), z) for x, z in ((EX0, EZ0), (EX1, EZ0), (EX1, EZ1), (EX0, EZ1))])
    ex, ez = (EX0 + EX1) / 2, (EZ0 + EZ1) / 2
    k.poly(white, *[(x, y(CEILING), z) for x, z in ((EX0, EZ0), (EX1, EZ0), (EX1, EZ1), (EX0, EZ1))])
    for i in range(1, 6):                                           # (Its beams, and small lamps between them.)
        x = mix(EX0, EX1, i / 6)
        k.box(white, (0.9, 0.5, EZ1 - EZ0), (x, y(CEILING - 0.5), ez))
    for x in (EX0 + 9, ex, EX1 - 9):
        for z in (ez - 7.6, ez - 2.6, ez + 2.6, ez + 7.6):
            k.box(lamp, (1.3, 0.05, 0.3), (x + 1.6, y(CEILING - 0.06), z))

    def scenes(F, half, low, high, door=None):
        """A wall of the elephants' hall: scenes behind glass on both floors ( their middles ), black marble between, the gallery before the upper ones."""
        p = lambda s, v, d=0.0: F(s, y(v), d)  # noqa: E731
        holes = [(s - 2.6, s + 2.6) for s in low]
        ways = [(door - DOOR, door + DOOR)] if door is not None else []
        # (Below: the glass starts at 0.75 m, a doorway from the floor.)
        cuts = sorted([-half, half] + [q for w in ways for q in w])
        for a, b in zip(cuts, cuts[1:]):
            if ways and abs((a + b) / 2 - door) < 0.1:
                k.poly(black, p(a, 5.2), p(b, 5.2), p(b, GALLERY), p(a, GALLERY))
                continue
            holed(k, black, p, a, b, 0, GALLERY, [h for h in holes if h[0] >= a - 0.01 and h[1] <= b + 0.01], 0.75, 4.15)
        holed(k, black, p, -half, half, GALLERY, CEILING, [(s - 2.2, s + 2.2) for s in high], 6.6, 9.2)
        for up, mids, w, v0, v1, deep in ((0, low, 2.6, 0.75, 4.15, 3.0), (1, high, 2.2, 6.6, 9.2, 1.5)):
            for s in mids:
                back = [(s - w, 0.0), (s - w * 1.02, -deep * 0.45), (s - w * 0.7, -deep * 0.88), (s, -deep), (s + w * 0.7, -deep * 0.88), (s + w * 1.02, -deep * 0.45), (s + w, 0.0)]
                k.grid(scene, [[p(q, v0 - 0.1, d) for q, d in back], [p(q, v1 + 0.25, d) for q, d in back]], angle=80)
                k.poly(sand, *[p(q, v0 + 0.02, d) for q, d in back])
                k.poly(dark, *[p(q, v1 + 0.2, d) for q, d in back])
                for e in (-1, 1):
                    k.box(bronze_, (0.16, v1 - v0 + 0.32, 0.16), (s + e * (w + 0.06), y(v0 - 0.16), 0.02), F)
                for v in (v0 - 0.16, v1):
                    k.box(bronze_, (w * 2 + 0.28, 0.16, 0.16), (s, y(v), 0.02), F)
                if up:
                    continue
                k.box(bronze_, (2.2, 0.3, 0.1), (s, y(v0 - 0.55), 0.05), F)
                horns, mane, big = rnd.choice((1, 1, 2, 3, 0)), rnd.random() < 0.3, rnd.uniform(1.0, 1.4)
                for i in range(rnd.choice((2, 3))):
                    u, d = s + rnd.uniform(-1.4, 1.4) if i else s + rnd.uniform(-0.4, 0.4), -rnd.uniform(1.0, 1.9)
                    x, _, z = F(u, 0, d)
                    beast(k, rnd.choice((tan, tan, hide, fur)), fur, (x, y(v0), z), rnd.uniform(0, TAU), big * rnd.uniform(0.8, 1.0), horns, mane, rnd.uniform(0.3, 0.6), 1.5 if horns == 3 else 1.0)
                for i in range(7):                                  # (Grass and brush.)
                    u, d = s + rnd.uniform(-2.2, 2.2), -rnd.uniform(0.25, 1.8)
                    for e in (-1, 0, 1):
                        k.poly(green if i % 2 else tan, p(u + e * 0.1 - 0.05, v0, d), p(u + e * 0.1 + 0.05, v0, d), p(u + e * 0.34, v0 + rnd.uniform(0.35, 0.8), d - 0.05))
        # The gallery: its floor, a line of lamps under it, a green front with panels, a rail.
        k.poly(white, p(-half, 5.2, 0), p(half, 5.2, 0), p(half - DEEP, 5.2, DEEP), p(-half + DEEP, 5.2, DEEP))
        k.poly(hall, p(-half, GALLERY, 0), p(half, GALLERY, 0), p(half - DEEP, GALLERY, DEEP), p(-half + DEEP, GALLERY, DEEP))
        r = half - DEEP
        k.box(green, (2 * r, 1.75, 0.22), (0, y(5.0), DEEP), F)
        for v in (4.92, 6.66):
            k.box(bronze_, (2 * r + 0.2, 0.12, 0.36), (0, y(v), DEEP), F)
        count = round(2 * r / 2.4)
        for i in range(count):
            a, b = mix(-r, r, (i + 0.08) / count), mix(-r, r, (i + 0.92) / count)
            for v0, v1 in ((5.25, 5.32), (6.4, 6.47)):
                k.poly(bronze_, *[p(s, v, DEEP + 0.125) for s, v in ((a, v0), (b, v0), (b, v1), (a, v1))])
            for s in (a, b):
                k.poly(bronze_, *[p(s + e * 0.035, v, DEEP + 0.125) for e, v in ((-1, 5.25), (1, 5.25), (1, 6.47), (-1, 6.47))])
            if i % 2:
                k.poly(lamp, *[p((a + b) / 2 + e * 0.5, 5.17, DEEP - d) for e, d in ((-1, 0.9), (1, 0.9), (1, 1.1), (-1, 1.1))])

    W, D = (EX1 - EX0) / 2, (EZ1 - EZ0) / 2
    six, four = [mix(-W, W, (i + 0.5) / 6) for i in range(6)], [mix(-D, D, (i + 0.5) / 4) for i in range(4)]
    # (On its north wall x runs backwards along the frame, on its east wall z does.)
    scenes(facing(ex, EZ0, 0, 1), W, [ex - x for x in (17.6, 24.4, 31.2, 49.2)], six, ex - NORTH)
    scenes(facing(ex, EZ1, 0, -1), W, [x - ex for x in (29.0, 36.0, 43.0, 50.0)], six, SOUTH - ex)
    scenes(facing(EX0, ez, 1, 0), D, four, four)
    scenes(facing(EX1, ez, -1, 0), D, [ez - z for z in (-25.2, -3.8)], [s for s in four], 0.0)

    # The herd, on an oak stand with a bench right round it.
    stand = [(24.0, 0.0), (26.4, 2.7), (43.6, 3.3), (46.6, 0.9), (46.6, -0.9), (43.6, -3.3), (26.4, -2.7), (24.0, 0.0)][:-1]
    out = lambda r, v: [(x + (x - 35.3) / 11.3 * r, y(v), MID + z + (z / 3.3) * r) for x, z in stand]  # noqa: E731
    k.grid(oak, [out(0.75, 0.0), out(0.75, 0.46), out(0.1, 0.5), out(0.0, 1.2), out(0.16, 1.2), out(0.16, 1.32), out(-0.14, 1.32), out(-0.14, 1.2)], True, 20)
    k.poly(sand, *out(-0.12, 1.24))
    for u, w, turn, size, trunk in ((42.0, 0.2, 0.0, 1.06, 2), (38.2, 1.35, 0.25, 0.92, 0), (37.6, -1.4, -0.12, 0.82, 1), (34.0, 0.3, 0.1, 1.0, 0), (31.2, -1.5, -0.35, 0.72, 0), (30.6, 1.2, 0.2, 0.8, 1), (27.4, -0.1, 3.0, 0.94, 2)):
        elephant(k, hide, ivory, (u, y(1.24), MID + w), turn, size, trunk, 1 if rnd.random() < 0.5 else -1)

    # ================================================================ The ways down from there: to the planets, to the whale.
    for x, z0, z1, drop, a in ((NORTH, EZ0, -54.2, -1.8, -1), (SOUTH, EZ1, WZ0 + 0.05, -2.34, 1)):
        cells = 6
        down = lambda t, drop=drop: drop * (3 * t * t - 2 * t ** 3) if t < 1 else drop  # noqa: E731
        for i in range(cells):
            t0, t1 = i / cells, (i + 1) / cells
            za, zb, va, vb = mix(z0, z1, t0), mix(z0, z1, t1), down(t0), down(t1)
            k.poly(hall, *[(x + e * DOOR, y(v), z) for e, v, z in ((-1, va, za), (1, va, za), (1, vb, zb), (-1, vb, zb))])
            for e in (-1, 1):
                k.poly(stone, *[(x + e * DOOR, y(v), z) for v, z in ((va, za), (vb, zb), (vb + 5.2, zb), (va + 5.2, za))])
                k.poly(black, *[(x + e * (DOOR - 0.06), y(v), z) for v, z in ((va, za), (vb, zb), (vb + 0.4, zb), (va + 0.4, za))])
            k.poly(white, *[(x + e * DOOR, y(v + 5.2), z) for e, v, z in ((-1, va, za), (1, va, za), (1, vb, zb), (-1, vb, zb))])
            m, v = (za + zb) / 2, (va + vb) / 2
            k.box(lamp, (3.2, 0.05, 0.3), (x, y(v + 5.12), m))
            # (Maps and cases along it: a lit panel each side.)
            if i % 2:
                for e in (-1, 1):
                    k.poly(scene, *[(x + e * (DOOR - 0.05), y(v + q), m + f * abs(zb - za) * 0.42) for f, q in ((-1, 1.0), (1, 1.0), (1, 3.4), (-1, 3.4))])
                    for q in (0.88, 3.4):
                        k.box(bronze_, (0.14, 0.12, abs(zb - za) * 0.9), (x + e * (DOOR - 0.07), y(v + q), m))
    return k.node("dinosaur-hall", 7.0, 0.4, 14, False, True)


def whale_hall():
    k = Kit()
    y = lambda v: g + 0.06 + v  # noqa: E731
    floor, navy, plaster = mat("wh_floor_indoor", 0x2E3440, 0.2), mat("wh_navy_indoor", 0x1C2740, 0.8), mat("wh_plaster_indoor", 0xCFC4B2, 0.9)
    rib_, steel, scene = mat("wh_beam_indoor", 0xD6CDBD, 0.8), mat("wh_steel_indoor", 0x23262B, 0.5), mat("wh_scene_indoor", 0xFFFFFF, 0.9)
    lamp, post, sand = mat("wh_warm_lamp_indoor", 0xFFD9A8, 0.4), mat("wh_post_indoor", 0xE6E0D4, 0.6), mat("wh_sand_indoor", 0xA89472, 1.0)
    back, belly, dark = mat("wh_whale_hide_indoor", 0x6484A0, 0.6), mat("wh_belly_hide_indoor", 0xA3B4C2, 0.6), mat("wh_dark_indoor", 0x10141B, 0.6)
    grey, blue, coral, weed = mat("wh_grey_indoor", 0x7D8890, 0.7), mat("wh_blue_indoor", 0x2F5F93, 0.6), mat("wh_coral_indoor", 0xC96F5A, 0.8), mat("wh_weed_indoor", 0x6E8A3C, 0.8)
    rnd = random.Random(1969)
    UP, HIGH, EAVES, TOP, OUTW = 5.6, 5.1, 11.5, 14.3, 4.6          # The gallery's floor and its underside, the walls' top, the ceiling's middle, how far the gallery stands out.
    cx, cz, W, D = (WX0 + WX1) / 2, (WZ0 + WZ1) / 2, (WX1 - WX0) / 2, (WZ1 - WZ0) / 2
    k.poly(floor, *[(x, y(0), z) for x, z in ((WX0, WZ0), (WX1, WZ0), (WX1, WZ1), (WX0, WZ1))])

    def fish(P, m, long, fat=0.24, tall=1.3):
        """A fish or a dolphin, its nose along +u."""
        prof = [(-0.5, 0.05), (-0.3, 0.34), (0.0, 0.92), (0.22, 1.0), (0.4, 0.66), (0.5, 0.08)]
        k.grid(m, [[P(u * long, math.cos(TAU * j / 6) * r * fat * long * 0.5 * tall, math.sin(TAU * j / 6) * r * fat * long * 0.4) for j in range(6)] for u, r in prof], True, 70, True)
        k.poly(m, P(-0.46 * long, 0, 0), P(-0.64 * long, 0.16 * long, 0), P(-0.57 * long, 0, 0), P(-0.64 * long, -0.16 * long, 0))
        k.poly(m, P(0.12 * long, fat * long * 0.55, 0), P(-0.12 * long, fat * long * 1.05, 0), P(-0.1 * long, fat * long * 0.4, 0))

    def deep(F, s, w, v0, v1, d, round_=False, kind=0):
        """A scene behind glass: what's under the sea, and something swimming in it."""
        p = lambda q, v, e=0.0: F(q, y(v), e)  # noqa: E731
        rim = [(s - w, 0.0), (s - w, -d * 0.5), (s - w * 0.7, -d * 0.9), (s, -d), (s + w * 0.7, -d * 0.9), (s + w, -d * 0.5), (s + w, 0.0)]
        k.grid(scene, [[p(q, v0 - 0.05, e) for q, e in rim], [p(q, v1 + 0.2, e) for q, e in rim]], angle=80)
        k.poly(sand, *[p(q, v0 + 0.02, e) for q, e in rim])
        k.poly(navy, *[p(q, v1 + 0.15, e) for q, e in rim])
        for i in range(3 if round_ else 6):
            u, e = s + rnd.uniform(-0.75, 0.75) * w, -rnd.uniform(0.3, 0.75) * d
            h = rnd.uniform(0.4, 1.1) * (v1 - v0) * 0.42
            for j in range(4):
                a = rnd.uniform(-0.5, 0.5)
                k.pipe(weed if i % 2 else coral, [p(u, v0, e), p(u + a * h * 0.5, v0 + h * 0.6, e), p(u + a * h * 1.1, v0 + h * rnd.uniform(0.8, 1.15), e + 0.1)], [0.09, 0.06, 0.03], 4)
        x, _, z = F(s, 0, -d * 0.42)
        turn = math.atan2(F.t[1], F.t[0])
        P0 = spot((x, y(mix(v0, v1, 0.56)), z), turn + (math.pi if rnd.random() < 0.5 else 0) + rnd.uniform(-0.2, 0.2))
        if kind == 1:
            fish(P0, grey, w * 1.35, 0.26)
        else:
            for i in range(5):
                o = (rnd.uniform(-0.7, 0.7) * w, rnd.uniform(-0.28, 0.3) * (v1 - v0), rnd.uniform(-0.2, 0.2) * d)
                fish(lambda u, v, q, o=o: P0(u + o[0], v + o[1], q + o[2]), (coral, blue, grey, weed)[(i + kind) % 4], rnd.uniform(0.35, 0.7), 0.34, 1.5)

    def side(F, half, bays, gaps, wayw=0.0, waym=0.0):
        """One wall: scenes behind glass below and dark walls between, the gallery on white posts, over it round arches with more of them."""
        p = lambda s, v, d=0.0: F(s, y(v), d)  # noqa: E731
        ss = [mix(-half, half, i / bays) for i in range(bays + 1)]
        w = half / bays
        mids = [(a + b) / 2 for a, b in zip(ss, ss[1:])]
        glass = [s for i, s in enumerate(mids) if i not in gaps]
        ways = [(waym - wayw, waym + wayw)] if wayw else []
        cuts = sorted([-half, half] + [q for c in ways for q in c])
        for a, b in zip(cuts, cuts[1:]):
            if ways and abs((a + b) / 2 - waym) < 0.1:
                k.poly(navy, p(a, 4.95), p(b, 4.95), p(b, UP), p(a, UP))
                continue
            holed(k, navy, p, a, b, 0, UP, [(s - w * 0.74, s + w * 0.74) for s in glass if a - 0.01 < s < b + 0.01], 0.9, 4.0)
        for i, s in enumerate(glass):
            deep(F, s, w * 0.74, 0.9, 4.0, 2.4, kind=i % 5)
            for v in (0.8, 4.0):
                k.box(steel, (w * 1.52, 0.1, 0.1), (s, y(v), 0.04), F)
            k.poly(lamp, *[p(s + e * 0.6, 0.5 + u * 0.12, 0.03) for e, u in ((-1, 0), (1, 0), (1, 1), (-1, 1))])
        # Over the gallery.
        r, foot = min(w * 0.72, 3.0), 7.6
        for i, s in enumerate(mids):
            k.arch(plaster, F, ss[i], ss[i + 1], y(UP), y(EAVES), s, r, y(foot), None, 1.1, 14, (0.35, 0.12), None)
            big = i % 2 == 0
            q = [(s - math.cos(math.pi * j / 14) * r, foot + math.sin(math.pi * j / 14) * r) for j in range(15)]
            k.poly(scene if big else navy, p(s - r, UP, -1.1 if not big else -1.6), *[p(a, v, -1.1 if not big else -1.6) for a, v in q], p(s + r, UP, -1.1 if not big else -1.6))
            if big:
                k.grid(navy, [[p(a, v, e) for a, v in [(s - r, UP)] + q + [(s + r, UP)]] for e in (-1.1, -1.6)], angle=40)
                x, _, z = F(s, 0, -0.9)
                fish(spot((x, y(foot + 0.6), z), math.atan2(F.t[1], F.t[0]) + 0.15 * (-1) ** i), (grey, blue, grey)[i % 3], r * 1.5, 0.27)
            else:                                                   # (Screens and cases with a light of their own.)
                k.poly(lamp, *[p(s + e * r * 0.62, v, -1.05) for e, v in ((-1, UP + 1.05), (1, UP + 1.05), (1, UP + 1.6), (-1, UP + 1.6))])
                k.poly(scene, *[p(s + e * r * 0.7, v, -1.05) for e, v in ((-1, UP + 1.9), (1, UP + 1.9), (1, UP + 3.3), (-1, UP + 3.3))])
        k.cornice(rib_, F, -half, half, [(0, y(EAVES - 0.9)), (0.2, y(EAVES - 0.8)), (0.25, y(EAVES - 0.4)), (0.6, y(EAVES - 0.1)), (0.6, y(EAVES + 0.1)), (0, y(EAVES + 0.15))], False)
        # The gallery itself.
        q = half - OUTW
        k.poly(plaster, p(-half, HIGH), p(half, HIGH), p(q, HIGH, OUTW), p(-q, HIGH, OUTW))
        k.poly(floor, p(-half, UP), p(half, UP), p(q, UP, OUTW), p(-q, UP, OUTW))
        k.box(rib_, (2 * q + 0.3, UP - HIGH + 0.12, 0.3), (0, y(HIGH - 0.06), OUTW), F)
        for v, h in ((UP + 1.02, 0.08), (UP + 0.12, 0.05)):
            k.box(steel, (2 * q, h, 0.07), (0, y(v), OUTW - 0.02), F)
        n = round(2 * q / 1.5)
        for i in range(n + 1):
            k.box(steel, (0.05, 1.02, 0.05), (mix(-q, q, i / n), y(UP), OUTW - 0.02), F)
        for i in range(1, 5):
            v = UP + 0.17 + i * 0.17
            k.poly(steel, *[p(s, v + u, OUTW - 0.02) for s, u in ((-q, 0), (q, 0), (q, 0.018), (-q, 0.018))])
        n = max(3, round(2 * q / 7.2))
        for i in range(n + 1):
            s = mix(-q, q, i / n)
            if ways and abs(s - waym) < wayw + 0.4:
                continue
            c = F(s, 0, OUTW - 0.1)
            k.turned(post, [(0.24, y(0)), (0.17, y(0.1)), (0.17, y(HIGH - 0.35)), (0.3, y(HIGH - 0.06))], 10, (c[0], 0, c[2]))
        for i in range(bays):                                       # (Lamps under it.)
            k.poly(lamp, *[p(mids[i] + e * 0.22, HIGH - 0.03, OUTW * 0.55 + f * 0.22) for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1))])

    side(facing(cx, WZ0, 0, 1), W, 8, (0, 1), DOOR, cx - SOUTH)     # (x runs backwards along this one.)
    side(facing(cx, WZ1, 0, -1), W, 8, (3, 4), WAY_HALF, WAY - cx)
    side(facing(WX0, cz, 1, 0), D, 6, ())
    side(facing(WX1, cz, -1, 0), D, 6, ())

    # The ceiling: four slopes of blue glass in deep pale beams, up to a flat middle the whale hangs from.
    a, b = 13.0, 6.0                                                # (Half the middle's size.)
    slopes = ((0, -1, W, D, a, b, 5), (0, 1, W, D, a, b, 5), (-1, 0, D, W, b, a, 4), (1, 0, D, W, b, a, 4))
    for ax, az, half, far, tip, near, n in slopes:
        O = lambda t, r, d=0.0, ax=ax, az=az, half=half, far=far, tip=tip, near=near: (  # noqa: E731
            cx + ax * mix(far, near, r) - az * t * mix(half, tip, r), y(mix(EAVES, TOP, math.sin(r * math.pi / 2) ** 0.9 if r > 0 else 0) + d), cz + az * mix(far, near, r) + ax * t * mix(half, tip, r))
        rows, cols = 6, n * 2
        k.grid(scene, [[O(mix(-1, 1, j / cols), i / rows, 0.35) for j in range(cols + 1)] for i in range(rows + 1)], angle=60)
        for j in range(n + 1):
            t = mix(-1, 1, j / n)
            k.grid(rib_, [[O(t + e * w, i / rows, d) for e, d in ((-1, 0.36), (-1, 0.0), (1, 0.0), (1, 0.36))] for i in range(rows + 1) for w in (0.045 if j in (0, n) else 0.03,)], angle=30)
        for r, w in ((0.0, 0.05), (0.52, 0.022), (1.0, 0.03)):
            lo, hi = max(0.0, r - w), min(1.0, r + w)
            k.grid(rib_, [[O(mix(-1, 1, j / cols), q, d) for q, d in ((lo, 0.36), (lo, 0.0), (hi, 0.0), (hi, 0.36))] for j in range(cols + 1)], angle=30)
    k.poly(plaster, *[(cx + e * a, y(TOP), cz + f * b) for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1))])

    # The whale: 28.6 m, hung from its back, diving towards the way in from the elephants.
    yaw, pitch = -0.62, -0.36
    c, s, cp, sp = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch)

    def P(u, v, w):
        u, v = u * cp - v * sp, u * sp + v * cp
        return (cx + 0.5 + u * c - w * s, y(10.3) + v, cz + 0.5 + u * s + w * c)

    blue_whale(k, back, belly, dark, P)
    # (Where the ceiling comes down to hold it.)
    top = P(-2.6, 1.5, 0)
    k.turned(plaster, [(2.6, y(TOP)), (1.7, y(TOP - 0.12)), (1.1, y(TOP - 0.5)), (0.95, min(y(TOP - 0.9), top[1]))], 18, (top[0], 0, top[2]), (1.5, 0.75), turn=0.0)

    # The way out to 77th Street, tanks of blue light down both sides.
    cells = 7
    for i in range(cells):
        z0, z1 = mix(WZ1, OUT, i / cells), mix(WZ1, OUT, (i + 1) / cells)
        m, h = (z0 + z1) / 2, (z1 - z0) / 2
        k.poly(floor, *[(WAY + e * WAY_HALF, y(0), z) for e, z in ((-1, z0), (1, z0), (1, z1), (-1, z1))])
        k.poly(navy, *[(WAY + e * WAY_HALF, y(4.95), z) for e, z in ((-1, z0), (1, z0), (1, z1), (-1, z1))])
        k.box(lamp, (2.6, 0.05, 0.24), (WAY, y(4.88), m))
        for e in (-1, 1):
            F = facing(WAY + e * WAY_HALF, m, -e, 0)
            q = lambda s, v, d=0.0, F=F: F(s, y(v), d)  # noqa: E731
            tank = i not in (0, cells - 1)
            holed(k, navy, q, -h, h, 0, 4.95, [(-h * 0.8, h * 0.8)] if tank else [], 0.8 if tank else 0, 3.7 if tank else 0)
            if tank:
                deep(F, 0, h * 0.8, 0.8, 3.7, 1.3, kind=i % 4)
            k.box(rib_, (0.4, 4.95, 0.2), (-h, y(0), 0.1), F)
    # Round its mouth, under the carriage arch.
    G = facing(WAY, OUT, 0, 1)
    k.box(navy, (7.4, 0.85, 0.1), (0, y(4.1), -0.06), G)
    letters(k, lamp, G, "THE OCEAN", 0, y(4.31), 0.42, 0.03, 6.0, 3)
    return k.node("whale-hall", 7.0, 0.4, 14, False, True)
