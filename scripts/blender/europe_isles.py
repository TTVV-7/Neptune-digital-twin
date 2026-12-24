"""Europe's islands and old stones for City Drive, as europe.py: Stonehenge, Oia over Santorini's drowned crater, the islands' windmills.
  python europe_isles.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_neva import onto, spread  # noqa: E402
from europe_west import bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, clamp, ease, mix  # noqa: E402
from paris import facing  # noqa: E402


# ------------------------------------------------------------------------ Stonehenge
def stonehenge():
    # +x looks out along the Avenue to the Heel Stone and the midsummer sunrise. The stones by their own numbers, as they stand today.
    k = Kit()
    greys = [mat("sh_stone_a", 0xA09A8C, 0.97), mat("sh_stone_b", 0x8E8A7F, 0.97), mat("sh_stone_c", 0xB0A998, 0.97)]
    blue, wood = mat("sh_blue", 0x747A78, 0.97), mat("sh_post", 0x5A5448, 0.95)

    def stone(m, x, z, turn, w, t, h, seed, y0=0.0, lean=(0, 0), taper=0.8, flat=False, lying=False):
        """A rough block: w along `turn` (from +x towards +z), t across, h high; weathered, narrower at its head."""
        rnd = random.Random(seed)
        n, up = 14, 8
        c, s = math.cos(turn), math.sin(turn)
        lumps = [(rnd.uniform(0, TAU), rnd.uniform(0, 1), rnd.uniform(0.05, 0.13)) for _ in range(9)]
        rows = []
        for i in range(up + 1):
            v = i / up
            grow = mix(1.0, taper, v ** 1.5) * (1 - 0.16 * max(0, (v - 0.86) / 0.14) ** 2 if not flat else 1)
            row = []
            for j in range(n):
                a = TAU * j / n
                e = 0.42 if not lying else 0.55      # a rounded oblong
                u, q = math.copysign(abs(math.cos(a)) ** e, math.cos(a)), math.copysign(abs(math.sin(a)) ** e, math.sin(a))
                bump = 1 + sum(d * math.exp(-((math.remainder(a - at, TAU)) ** 2) * 2.2 - ((v - hh) * 3.4) ** 2) * (1 if g % 2 else -1) for g, (at, hh, d) in enumerate(lumps)) + rnd.uniform(-0.022, 0.022)
                p, r = u * w / 2 * grow * bump, q * t / 2 * grow * bump
                y = y0 + v * h * (1 + (0.035 * math.sin(a * 2 + seed) if i == up else 0)) - (0.6 if i == 0 and y0 < 0.5 else 0)
                row.append((x + p * c - r * s + lean[0] * v * h, y, z + p * s + r * c + lean[1] * v * h))
            rows.append(row)
        k.grid(m, rows, True, 42)
        top = rows[-1]
        mid = tuple(sum(p[i] for p in top) / n for i in range(3))
        inner = [tuple(mix(p[i], mid[i], 0.55) + (0.07 * h ** 0.5 if i == 1 and not flat else 0) for i in range(3)) for p in top]
        k.grid(m, [top, inner], True, 60)
        k.add(m, inner + [(mid[0], inner[0][1] + 0.02, mid[2])], [(j, (j + 1) % n, n) for j in range(n)], 60)

    def lintel(m, a, b, y, w, t, seed):
        """A block laid across the heads of two others."""
        x, z = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        long = math.hypot(b[0] - a[0], b[1] - a[1]) + w
        turn = math.atan2(b[1] - a[1], b[0] - a[0])
        rnd = random.Random(seed)
        c, s = math.cos(turn), math.sin(turn)
        rows = []
        for i in range(9):
            v = -1 + 2 * i / 8
            end = 1 - 0.16 * max(0, (abs(v) - 0.8) / 0.2) ** 2
            row = []
            for j in range(12):
                g = TAU * j / 12
                q, u = math.copysign(abs(math.cos(g)) ** 0.5, math.cos(g)) * t / 2 * end * rnd.uniform(0.95, 1.05), math.copysign(abs(math.sin(g)) ** 0.5, math.sin(g)) * 0.42 * end * rnd.uniform(0.94, 1.05)
                along = v * long / 2 + rnd.uniform(-0.05, 0.05)
                row.append((x + along * c - q * s, y + 0.42 + u, z + along * s + q * c))
            rows.append(row)
        k.grid(m, rows, True, 42, True)

    R = 14.8
    def ring(n, r=R):
        a = (n - 0.5) * TAU / 30
        return (r * math.cos(a), r * math.sin(a)), a

    # The outer circle.
    for n, h in {1: 4.1, 2: 4.1, 3: 4.0, 4: 4.1, 5: 4.1, 6: 4.1, 7: 4.1, 10: 4.0, 11: 2.4, 16: 4.1, 21: 4.1, 22: 4.1, 23: 4.0, 27: 4.1, 28: 4.1, 29: 4.1, 30: 4.1}.items():
        (x, z), a = ring(n)
        stone(greys[n % 3], x, z, a + math.pi / 2, 1.2 if n == 11 else 2.15 if n % 3 else 1.95, 0.7 if n == 11 else 1.15, h, n)
    for a, b in ((30, 1), (1, 2), (4, 5), (6, 7), (21, 22), (29, 30)):
        lintel(greys[(a + 1) % 3], ring(a)[0], ring(b)[0], 4.02, 1.0, 1.05, 100 + a)
    # Those that have fallen, flat in the grass.
    for x, z, turn, w, t, h in ((11.5, 13.0, 0.5, 4.2, 1.7, 0.8), (-2.4, 16.5, 1.3, 4.0, 1.9, 0.7), (-10.5, 12.0, 2.2, 4.4, 1.8, 0.8), (-14.2, -1.0, 1.7, 3.2, 1.6, 0.6), (-13.8, 5.6, 0.4, 2.6, 1.6, 0.7), (-10.0, -13.0, 0.9, 4.1, 1.8, 0.8), (-4.0, -16.0, 0.1, 3.6, 1.7, 0.7), (1.0, -13.0, 0.7, 2.2, 1.4, 0.5)):
        stone(greys[int(abs(x * 3)) % 3], x, z, turn, w, t, h, int(x * 7 + z * 3), lying=True, taper=0.85)
    # The five great trilithons in their horseshoe, open to the sunrise.
    T = {51: (3.3, 7.1, 6.0), 52: (0.5, 7.5, 6.0), 53: (-2.7, 6.9, 6.3), 54: (-5.1, 5.6, 6.3), 56: (-7.4, -1.6, 7.6), 57: (-5.1, -5.6, 6.2), 58: (-2.7, -6.9, 6.2), 60: (3.3, -7.1, 5.6)}
    pairs = {51: 52, 52: 51, 53: 54, 54: 53, 57: 58, 58: 57}
    for n, (x, z, h) in T.items():
        if n in pairs:
            o = T[pairs[n]]
            turn = math.atan2(o[1] - z, o[0] - x)
        else:
            turn = math.pi / 2 if n == 56 else math.atan2(0.4, -2.8)
        stone(greys[n % 3], x, z, turn, 2.3, 1.35, h - (0.9 if n in pairs else 0), n, taper=0.84)
    for a, b in ((51, 52), (53, 54), (57, 58)):
        lintel(greys[(a + 1) % 3], T[a][:2], T[b][:2], T[a][2] - 0.94, 1.5, 1.25, 150 + a)
    k.turned(greys[2], [(0.32, 7.5), (0.26, 7.74), (0.02, 7.82)], 8, (-7.4, 0, -1.6), angle=60)      # the great one's tenon, bare
    for x, z, turn, w, t, h, m in ((-4.6, 1.8, 0.55, 5.6, 2.0, 1.1, 0), (-2.2, 0.6, 1.5, 4.6, 1.3, 0.9, 1), (-4.2, 3.6, 0.2, 3.6, 1.3, 1.0, 2), (0.8, -8.6, 0.15, 2.8, 2.0, 0.9, 1), (-1.8, -9.2, 0.5, 2.4, 1.6, 0.9, 0), (1.8, -10.6, 1.0, 2.2, 1.5, 0.8, 2)):
        stone(greys[m], x, z, turn, w, t, h, int(x * 11 + z * 5), lying=True, taper=0.88)
    # The bluestones from Wales: what's left of a ring and a horseshoe.
    rnd = random.Random(4)
    for i in (0, 1, 2, 4, 5, 8, 11, 15, 18, 22, 25, 28, 31, 33, 36, 37, 39):
        a = TAU * (i + 0.4) / 40
        stone(blue, 11.6 * math.cos(a), 11.6 * math.sin(a), a + math.pi / 2, rnd.uniform(0.7, 1.1), rnd.uniform(0.45, 0.7), rnd.uniform(0.9, 2.1), 300 + i, lean=(rnd.uniform(-0.1, 0.1), rnd.uniform(-0.1, 0.1)))
    for i in range(7):
        a = math.pi + (i - 3) * 0.62
        stone(blue, 5.2 * math.cos(a) + (1.6 if abs(i - 3) == 3 else 0), 4.5 * math.sin(a), a + math.pi / 2, 0.65, 0.55, rnd.uniform(1.6, 2.5), 340 + i)
    # The Heel Stone, leaning in towards the ring; the Slaughter Stone flat at the way in; the last Station Stone.
    stone(greys[1], 77.4, 1.6, 1.2, 2.5, 2.1, 4.9, 96, lean=(-0.22, 0.04), taper=0.62)
    stone(greys[0], 33.5, 3.2, 0.2, 6.4, 2.1, 0.5, 95, lying=True, taper=0.9)
    stone(greys[2], -20.5, -38.5, 0.8, 1.1, 0.8, 1.3, 93)
    # A low rope on posts, all the way round, keeps the visitors off.
    last = None
    for i in range(73):
        a = TAU * i / 72
        r = 27 + 3.0 * math.sin(a * 2 + 0.6)
        p = (r * math.cos(a), 0, r * math.sin(a))
        if i < 72:
            k.box(wood, (0.07, 0.62, 0.07), (p[0], -0.1, p[2]))
        if last:
            k.pipe(wood, [(last[0], 0.46, last[2]), ((last[0] + p[0]) / 2, 0.36, (last[2] + p[2]) / 2), (p[0], 0.46, p[2])], 0.02, 3, caps=False)
        last = p
    return k.node("stonehenge", 5.0, 0.4, 24)


# ------------------------------------------------------------------------ Oia
# The game's ground there, m over the sea: a row each 10 m from z -60 (the ridge) to 130 (down the crater's wall), a column each 10 m from x -180 to 250.
OIA = [
    [121, 121, 122, 122, 123, 123, 124, 124, 124, 124, 124, 124, 124, 125, 125, 126, 127, 126, 127, 127, 128, 128, 129, 131, 132, 134, 134, 134, 136, 136, 136, 135, 134, 132, 132, 131, 130, 129, 129, 128, 128, 128, 127, 127],
    [121, 121, 122, 123, 123, 124, 124, 124, 124, 124, 124, 124, 125, 126, 127, 128, 130, 131, 133, 134, 135, 135, 135, 135, 135, 135, 135, 136, 136, 136, 135, 134, 133, 132, 130, 129, 128, 128, 127, 126, 126, 125, 125, 125],
    [121, 122, 123, 124, 124, 124, 124, 124, 124, 124, 125, 125, 125, 126, 128, 129, 131, 132, 133, 134, 135, 135, 135, 135, 136, 136, 137, 136, 136, 135, 134, 132, 131, 130, 128, 127, 126, 125, 124, 123, 122, 122, 122, 121],
    [121, 122, 123, 124, 124, 125, 125, 125, 125, 125, 125, 125, 126, 128, 129, 131, 133, 134, 136, 137, 138, 138, 138, 138, 138, 137, 136, 135, 134, 133, 132, 130, 129, 127, 126, 124, 123, 121, 120, 119, 119, 118, 118, 117],
    [121, 122, 123, 124, 125, 125, 126, 126, 126, 125, 126, 127, 128, 130, 131, 132, 134, 135, 136, 136, 137, 138, 138, 137, 137, 136, 135, 134, 132, 131, 130, 128, 126, 124, 122, 120, 118, 117, 116, 115, 114, 113, 113, 112],
    [120, 122, 123, 124, 125, 126, 126, 126, 126, 126, 127, 128, 130, 131, 132, 133, 134, 134, 135, 135, 135, 136, 136, 136, 135, 134, 133, 131, 130, 128, 126, 124, 122, 120, 118, 115, 113, 112, 110, 109, 108, 107, 107, 106],
    [119, 121, 122, 123, 124, 126, 126, 127, 127, 127, 128, 129, 130, 131, 131, 132, 132, 133, 133, 133, 133, 133, 133, 133, 132, 131, 130, 128, 126, 125, 123, 120, 117, 115, 112, 110, 108, 106, 104, 103, 102, 101, 100, 100],
    [118, 120, 121, 123, 124, 125, 126, 126, 126, 126, 127, 128, 129, 129, 130, 130, 130, 130, 130, 130, 131, 131, 131, 130, 129, 127, 126, 124, 122, 120, 118, 115, 112, 109, 106, 103, 101, 99, 97, 96, 95, 94, 93, 93],
    [117, 119, 120, 121, 123, 124, 124, 125, 125, 125, 126, 126, 127, 127, 127, 127, 127, 127, 128, 128, 128, 128, 127, 126, 125, 123, 122, 120, 117, 115, 112, 109, 105, 102, 99, 96, 94, 92, 90, 88, 87, 86, 86, 86],
    [116, 118, 119, 120, 121, 122, 122, 123, 123, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 124, 123, 122, 120, 118, 117, 114, 112, 109, 105, 102, 98, 95, 92, 89, 86, 83, 81, 79, 78, 78, 78, 78],
    [114, 116, 117, 118, 119, 120, 120, 120, 120, 121, 121, 120, 120, 120, 120, 120, 120, 120, 120, 120, 119, 119, 118, 117, 115, 113, 111, 108, 105, 102, 98, 95, 91, 88, 84, 81, 77, 74, 72, 71, 70, 70, 70, 69],
    [112, 114, 115, 116, 116, 117, 117, 117, 117, 117, 117, 116, 116, 116, 115, 115, 115, 115, 115, 114, 114, 113, 112, 111, 109, 107, 105, 102, 98, 95, 91, 87, 83, 80, 76, 73, 69, 66, 64, 63, 62, 62, 62, 62],
    [110, 111, 112, 113, 113, 114, 114, 113, 113, 113, 112, 112, 111, 111, 110, 110, 109, 109, 109, 108, 108, 107, 106, 104, 102, 100, 98, 95, 91, 87, 83, 79, 75, 72, 68, 66, 63, 61, 60, 58, 57, 56, 55, 54],
    [107, 108, 109, 110, 110, 110, 110, 109, 109, 108, 108, 107, 106, 105, 104, 104, 103, 103, 102, 102, 101, 100, 99, 97, 95, 93, 90, 87, 84, 80, 76, 72, 67, 64, 61, 59, 58, 58, 57, 55, 53, 50, 48, 48],
    [104, 105, 106, 106, 106, 106, 105, 105, 104, 103, 102, 101, 100, 99, 98, 97, 96, 96, 95, 94, 94, 93, 91, 90, 88, 85, 83, 79, 76, 72, 68, 64, 60, 56, 54, 54, 55, 55, 54, 51, 47, 44, 41, 40],
    [101, 102, 102, 102, 101, 101, 100, 99, 98, 96, 95, 94, 92, 91, 90, 89, 88, 88, 87, 86, 85, 84, 83, 82, 80, 77, 75, 72, 68, 64, 61, 58, 54, 51, 50, 50, 52, 51, 48, 43, 38, 34, 32, 31],
    [97, 98, 98, 97, 96, 96, 95, 93, 92, 90, 88, 86, 84, 83, 82, 81, 80, 79, 78, 77, 76, 76, 74, 73, 71, 69, 67, 64, 60, 57, 55, 52, 50, 48, 47, 48, 48, 45, -3, 30, 24, 21, -3, -3],
    [93, 93, 93, 92, 91, 90, 88, 87, 85, 83, 80, 78, 77, 76, 74, 73, 72, 71, 71, 70, 69, 68, 66, 65, 63, 62, 59, 56, 53, 51, 48, 46, 44, 43, 44, 44, 43, -3, -3, -3, -3, -3, -3, -3],
    [88, 88, 88, 86, 85, 83, 82, 80, 78, 76, 75, 74, 73, 71, 70, 69, 68, 67, 66, 65, 64, 63, 61, 59, 57, 55, 53, 50, 48, 45, 41, 38, 36, 35, 36, 37, -3, -3, -3, -3, -3, -3, -3, -3],
    [84, 83, 82, 81, 79, 77, 75, 73, 72, 72, 72, 72, 71, 70, 68, 67, 66, 65, 64, 64, 62, 61, 58, 55, 52, 49, 47, 46, 44, 40, 34, 28, 24, 23, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
]
# Its footpaths, kept clear.
PATHS = [
    [(-100, -19), (-107, -19), (-117, -17), (-129, -12), (-140, -2), (-152, 10)],
    [(-152, 10), (-161, 23), (-171, 27)],
    [(-117, 34), (-131, 43), (-152, 54), (-164, 59)],
    [(-164, 59), (-174, 63)],
    [(-208, 77), (-203, 71), (-200, 71), (-195, 73), (-174, 63)],
    [(-114, 19), (-115, 28), (-117, 34)],
    [(-117, 34), (-88, 15), (-70, 22)],
    [(-70, 22), (-54, 18), (-49, 23), (-35, 29), (-25, 34)],
    [(-25, 34), (18, 32), (26, 4)],
    [(26, 4), (13, 3), (2, -2), (-13, -2), (-27, -13)],
    [(-27, -13), (-28, -19), (-20, -19), (-17, -21), (-14, -20), (-10, -34), (-7, -42)],
    [(-100, -19), (-105, -12), (-109, 4), (-114, 19)],
    [(-189, 19), (-191, 31), (-189, 41), (-185, 54), (-174, 63)],
    [(-129, -12), (-141, -35)],
    [(-56, -40), (-71, -38), (-80, -36), (-84, -32), (-95, -22), (-100, -19)],
    [(175, -42), (174, -40), (178, -21), (179, -20), (183, -20), (186, -16), (188, -8), (193, -2), (196, -3)],
    [(196, -3), (220, -26), (229, -28), (238, -26)],
    [(-174, 63), (-184, 80), (-183, 85), (-189, 92), (-198, 95), (-197, 103)],
    [(50, -38), (60, -24), (66, -24), (77, -6)],
    [(-171, 27), (-174, 28), (-180, 22), (-185, 22), (-189, 19)],
    [(-27, -13), (-44, -15), (-58, -20), (-73, -14), (-83, -12)],
    [(-83, -12), (-92, -17), (-95, -22)],
    [(-182, 2), (-184, 8), (-182, 11), (-179, 11), (-174, 17), (-174, 22), (-171, 27)],
]


def oia_ground(x, z):
    c, r = clamp((x + 180) / 10, 0, len(OIA[0]) - 1.001), clamp((z + 60) / 10, 0, len(OIA) - 1.001)
    i, j = int(c), int(r)
    f, t = c - i, r - j
    return mix(mix(OIA[j][i], OIA[j][i + 1], f), mix(OIA[j + 1][i], OIA[j + 1][i + 1], f), t)


def off_paths(x, z):
    best = 99
    for line in PATHS:
        for a, b in zip(line, line[1:]):
            dx, dz = b[0] - a[0], b[1] - a[1]
            t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz or 1))
            best = min(best, math.hypot(x - a[0] - dx * t, z - a[1] - dz * t))
    return best


def oia():
    # x runs east along the ridge, z south down the crater's wall; 0 is the ground at the anchor. White houses dug into the slope, one's roof the next one's terrace.
    k = Kit()
    white, cream, warm = mat("oi_white", 0xF1EEE6, 0.92), mat("oi_cream", 0xE6D3B0, 0.93), mat("oi_ochre", 0xD6A56E, 0.93)
    rust, floor, rock = mat("oi_rust", 0xB56A50, 0.93), mat("oi_floor", 0xD5CFC2, 0.95), mat("oi_lava", 0x5C4A42, 0.98)
    blue, sea, door = mat("oi_dome", 0x2467B0, 0.45), mat("oi_pool", 0x3FA9C9, 0.15, 0.1), mat("oi_door", 0x2F6FA6, 0.6)
    glass, green, pink = mat("oi_glass", 0x2D3A44, 0.35, 0.2), mat("oi_leaf", 0x55703E, 0.95), mat("oi_bloom", 0xB0347A, 0.9)
    leaf, rose, heart = mat("oi_leaf2", 0x6F8A4C, 0.95), mat("oi_bloom2", 0xCB5E9A, 0.9), mat("oi_heart", 0x33442A, 1.0)
    shade, bell, wood = mat("oi_shade", 0xEDE6D4, 0.9), mat("oi_bell", 0x8A7440, 0.5, 0.5), mat("oi_wood", 0x7A5A3E, 0.9)
    zero = oia_ground(0, 0)
    ground = lambda x, z: oia_ground(x, z) - zero
    rnd = random.Random(23)

    def opening(F, s, y, w, h, m, arch=True):
        """A door or a window let into a white wall, its head round."""
        n = 6
        ring = [F(s - w, y, 0.03), F(s + w, y, 0.03)] + ([F(s + w * math.cos(math.pi * i / n), y + h - w + w * math.sin(math.pi * i / n), 0.03) for i in range(n + 1)] if arch else [F(s + w, y + h, 0.03), F(s - w, y + h, 0.03)])
        k.poly(m, *ring)

    def wall(m, x0, x1, z0, z1, y0, y1):
        k.box(m, (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, y0, (z0 + z1) / 2))

    def parapet(x0, x1, z0, z1, y, m, high=0.75, sides="WES"):
        t = 0.28
        for f, box in {"W": (x0, x0 + t, z0, z1), "E": (x1 - t, x1, z0, z1), "S": (x0, x1, z1 - t, z1), "N": (x0, x1, z0, z0 + t)}.items():
            if f in sides:
                wall(m, *box, y, y + high)

    def parasol(x, y, z):
        k.pipe(wood, [(x, y, z), (x, y + 2.3, z)], 0.04, 4)
        k.turned(shade, [(1.35, y + 2.0), (0.05, y + 2.55)], 8, (x, 0, z), angle=20)
        k.turned(wood, [(0.4, y + 0.72), (0.02, y + 0.74)], 7, (x + 0.9, 0, z + 0.2))

    def bush(x, y, z, r, m):
        # (A dark uneven heart, and over it many small leaves turned every way; a flowering one has its colour in patches among the green.)
        wild = random.Random(round(x * 31 + z * 17))
        b = r * 0.74
        k.grid(heart, [[(x + b * f * 1.1 * math.sin(math.pi * u / 3) * math.cos(TAU * v / 6), y + r * 0.62 + b * f * 0.85 * math.cos(math.pi * u / 3), z + b * f * math.sin(math.pi * u / 3) * math.sin(TAU * v / 6)) for v in range(6) for f in (wild.uniform(0.86, 1.1) if 0 < u < 3 else 1,)] for u in range(4)], True, 80)
        leaves = {}
        spots = [wild.uniform(0, TAU) for _ in range(3)]
        for i in range(int(26 + 20 * min(1.4, r))):
            up, a = wild.uniform(-0.45, 1.0), wild.uniform(0, TAU)
            flat = math.sqrt(1 - up * up)
            n = (flat * math.cos(a), up, flat * math.sin(a))
            q = r * wild.uniform(0.74, 1.02)
            c = (x + n[0] * q * 1.12, y + r * 0.62 + n[1] * q * 0.86, z + n[2] * q)
            # (Leaning every way, but always more or less outward.)
            n = [n[j] + wild.uniform(-0.55, 0.55) for j in range(3)]
            long = math.sqrt(sum(p * p for p in n))
            n = [p / long for p in n]
            t = (-n[2], 0.0, n[0]) if abs(n[1]) < 0.9 else (1.0, 0.0, 0.0)
            long = math.sqrt(sum(p * p for p in t))
            t = [p / long for p in t]
            s = (n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0])
            e, w = wild.uniform(0, TAU), wild.uniform(0.17, 0.27) * (0.55 + 0.45 * r)
            flower = m is pink and min(abs((a - p + math.pi) % TAU - math.pi) for p in spots) < 0.85 and up > -0.2
            tone = (pink if i % 3 else rose) if flower else (green if i % 2 else leaf)
            ring = [tuple(c[j] + w * f * (math.cos(e + g) * t[j] + math.sin(e + g) * s[j]) for j in range(3)) for g, f in ((0, 1.25), (1.9, 0.8), (math.pi, 1.0), (4.6, 0.75))]
            verts, faces = leaves.setdefault(tone, ([], []))
            faces.append(tuple(len(verts) + j for j in range(4)))
            verts += ring
        for tone, (verts, faces) in leaves.items():
            k.add(tone, verts, faces, 20)

    def house(x, z, w, d, m, kind):
        """One house: its back in the hill, its terrace out over the roof of the one below."""
        L = ground(x, z) + 0.35
        z0, z1 = z - d / 2, z + d / 2
        foot = min(ground(x - w / 2, z1 + 3.6), ground(x + w / 2, z1 + 3.6), L) - 2.2
        h = rnd.choice((3.1, 3.3, 3.5, 5.9, 6.2)) if kind != "vault" else 2.7
        x0, x1 = x - w / 2, x + w / 2
        wall(m, x0, x1, z0, z1, foot, L + h)
        F = facing(x, z1, 0, 1)
        half = w / 2
        colour = rnd.choice((door, door, door, wood, glass))
        if kind == "vault":      # a cave house: a barrel for its roof, a round light over the door
            n = 10
            arc = [(math.cos(math.pi * i / n), math.sin(math.pi * i / n)) for i in range(n + 1)]
            k.grid(m, [[(x - c * (half - 0.05), L + h + s * half * 0.62, zz) for c, s in arc] for zz in (z0, z1)], False, 40)
            k.poly(m, *[(x + c * (half - 0.05), L + h + s * half * 0.62, z1) for c, s in arc])
            opening(F, 0, L + h + 0.1, 0.55, 1.1, glass)
        else:
            parapet(x0, x1, z0, z1, L + h, m, 0.55, "WESN")
            k.box(m, (0.7, 1.3, 0.7), (x + rnd.uniform(-half + 0.8, half - 0.8), L + h, z0 + 1.0))      # a chimney
        spots = [-half * 0.55, half * 0.55] if w < 7.4 else [-half * 0.64, 0, half * 0.64]
        at = rnd.randrange(len(spots))
        for lift_ in ((0, 2.9) if h > 5 else (0,)):
            for i, s in enumerate(spots):
                if i == at:
                    opening(F, s, L + lift_ + 0.02, 0.5, 2.25, colour)
                else:
                    opening(F, s, L + lift_ + 0.9, 0.42, 1.2, glass if rnd.random() < 0.6 else colour, rnd.random() < 0.6)
        for e, G in ((-1, facing(x0, z, -1, 0)), (1, facing(x1, z, 1, 0))):
            if rnd.random() < 0.6:
                opening(G, rnd.uniform(-d / 4, d / 4), L + 1.0 + (2.9 if h > 5 else 0), 0.4, 1.1, glass, False)
        # Its terrace.
        deep = rnd.uniform(3.0, 4.4)
        wall(m if rnd.random() < 0.7 else white, x0, x1, z1, z1 + deep, foot, L)
        k.poly(floor, (x0, L + 0.03, z1), (x0, L + 0.03, z1 + deep), (x1, L + 0.03, z1 + deep), (x1, L + 0.03, z1))
        parapet(x0, x1, z1, z1 + deep, L, white)
        r = rnd.random()
        if r < 0.24:
            parasol(x + rnd.uniform(-1, 1), L, z1 + deep * 0.55)
        elif r < 0.36 and w > 6.5:
            k.poly(sea, (x0 + 0.9, L + 0.3, z1 + 1.1), (x0 + 0.9, L + 0.3, z1 + deep - 0.35), (x1 - 2.4, L + 0.3, z1 + deep - 0.35), (x1 - 2.4, L + 0.3, z1 + 1.1))
            parapet(x0 + 0.7, x1 - 2.2, z1 + 0.9, z1 + deep - 0.2, L, white, 0.36, "WESN")
        elif r < 0.52:
            bush(x0 + 0.7, L + 0.5, z1 + deep - 0.6, rnd.uniform(0.5, 0.95), pink if rnd.random() < 0.6 else green)
        return L, h

    def cross(x, y, z, s=1.0, m=None):
        k.box(m or white, (0.16 * s, 1.5 * s, 0.16 * s), (x, y, z))
        k.box(m or white, (0.95 * s, 0.16 * s, 0.16 * s), (x, y + 0.85 * s, z))

    def belfry(x, y, z, w=3.4, turn=0.0):
        """A wall of arches with bells in them: two below, one above."""
        F = facing(x, z, math.sin(turn), math.cos(turn))
        def arch(s, y0, half, high, t=0.8):
            n = 8
            pier = 0.42
            for e in (-1, 1):
                k.box(white, (pier, high, t), (s + e * (half + pier / 2), y0, 0), F)
            for f, b in ((0.0, t / 2), (0.0, -t / 2)):
                top = y0 + high
                arc = [(math.cos(math.pi * i / n) * half, math.sin(math.pi * i / n) * half) for i in range(n + 1)]
                for (a0, b0), (a1, b1) in zip(arc, arc[1:]):
                    k.poly(white, F(s + a0, top + b0, b), F(s + a1, top + b1, b), F(s + a1, top + half + 0.35, b), F(s + a0, top + half + 0.35, b))
            k.grid(white, [[F(s + math.cos(math.pi * i / n) * half, y0 + high + math.sin(math.pi * i / n) * half, b) for i in range(n + 1)] for b in (-t / 2, t / 2)], False, 60)
            k.box(white, (2 * (half + pier), 0.3, t + 0.24), (s, y0 + high + half + 0.35, 0), F)
            for e in (-1, 1):
                k.box(white, (pier, half + 0.35, t), (s + e * (half + pier / 2), y0 + high, 0), F)
            q = F(s, y0 + high, 0)
            k.turned(bell, [(0.36, -0.35), (0.26, -0.05), (0.2, 0.3), (0.02, 0.42)], 8, q, angle=40)
        k.box(white, (w + 0.5, 1.4, 1.1), (0, y, 0), F)
        for s in (-w / 4 - 0.02, w / 4 + 0.02):
            arch(s, y + 1.4, w / 4 - 0.26, 1.5)
        arch(0, y + 4.0 + w / 4 - 0.75, 0.56, 1.2)
        top = y + 4.0 + w / 4 - 0.75 + 1.2 + 0.56 + 0.65
        q = F(0, top, 0)
        cross(q[0], q[1], q[2], 0.8)
        for s in (-w / 2, w / 2):
            q = F(s, y + 3.75, 0)
            k.ball(white, 0.24, q, segs=6, rings=4)

    def church(x, z, r, nave=9.0, drum=2.2, bells=1, dome=None):
        """A white church under a blue dome: a square body, eight sides, the dome and its cross; a barrel behind; its bells beside it."""
        L = ground(x, z) + 0.5
        foot = min(ground(x - r - 1, z + r + 5), ground(x + r + 1, z + r + 5), L) - 2.5
        H = 4.2
        half = r + 0.7
        wall(white, x - half, x + half, z - half, z + half, foot, L + H)
        parapet(x - half, x + half, z - half, z + half, L + H, white, 0.3, "WESN")
        n = 8
        for i in range(n):
            F = around(TAU * (i + 0.5) / n, r * math.cos(math.pi / n), 0, x, z)
            s = r * math.sin(math.pi / n)
            k.poly(white, F(-s, L + H, 0), F(s, L + H, 0), F(s, L + H + drum, 0), F(-s, L + H + drum, 0))
            opening(F, 0, L + H + 0.45, 0.38, drum - 0.7, glass)
        k.turned(white, [(r, L + H + drum), (r + 0.22, L + H + drum + 0.05), (r + 0.22, L + H + drum + 0.32), (r - 0.1, L + H + drum + 0.36)], 24, (x, 0, z), angle=50)
        base = L + H + drum + 0.34
        k.turned(dome or blue, [((r - 0.08) * math.cos(math.pi / 2 * i / 9), base + (r - 0.08) * 0.98 * math.sin(math.pi / 2 * i / 9)) for i in range(10)], 28, (x, 0, z), angle=80)
        cross(x, base + r * 0.95, z, 1.1)
        # The nave's barrel, west of it.
        nn = 10
        arc = [(math.cos(math.pi * i / nn), math.sin(math.pi * i / nn)) for i in range(nn + 1)]
        x0, x1 = x - half - nave, x - half
        w = r * 0.8
        wall(white, x0, x1, z - w, z + w, foot, L + 2.6)
        k.grid(white, [[(xx, L + 2.6 + s * w * 0.72, z - c * w) for c, s in arc] for xx in (x0, x1)], False, 40)
        k.poly(white, *[(x0, L + 2.6 + s * w * 0.72, z + c * w) for c, s in arc])
        F = facing(x0, z, -1, 0)
        opening(F, 0, L + 0.05, 0.62, 2.5, door)
        for s in (-w * 0.6, w * 0.6):
            opening(facing((x0 + x1) / 2 + s, z + w, 0, 1), 0, L + 1.0, 0.36, 1.1, glass)
        F = facing(x, z + half, 0, 1)
        opening(F, 0, L + 0.05, 0.6, 2.4, door)
        for s in (-half * 0.55, half * 0.55):
            opening(F, s, L + 1.1, 0.4, 1.4, glass)
        wall(white, x0 - 1, x + half + 1.4, z + min(w, half), z + half + 4.4, foot, L)
        k.poly(floor, (x0 - 1, L + 0.03, z + w), (x0 - 1, L + 0.03, z + half + 4.4), (x + half + 1.4, L + 0.03, z + half + 4.4), (x + half + 1.4, L + 0.03, z + w))
        parapet(x0 - 1, x + half + 1.4, z + half, z + half + 4.4, L, white)
        if bells:
            belfry(x + bells * (half + 2.2), L - 0.4, z + half - 1.0, 3.6, 0.0)
            wall(white, x + half, x + half + 4.6, z + half - 1.8, z + half - 0.2, foot, L)

    # The churches first, then a house wherever there's room, row under row.
    holy = [(64, 34, 3.9, 8.5, 2.3, 1), (84, 46, 3.3, 7.0, 2.0, 1), (142, 22, 4.4, 9.5, 2.6, 1), (-96, 46, 3.4, 7.5, 2.1, 1), (32, 56, 2.9, 5.5, 1.8, 0), (190, 40, 3.2, 6.5, 2.0, 1)]
    taken = []
    for x, z, r, nave, drum, bells in holy:
        church(x, z, r, nave, drum, bells)
        taken.append((x - r - 2.5 - nave, x + r + (6.4 if bells else 2.2), z - r - 1.4, z + r + 5.6))
    stairs = [-128, -46, 8, 47, 118, 168, 212]
    rows = [(-13, 0.75), (-2, 0.8), (9, 0.96), (20, 0.97), (31, 0.95), (42, 0.88), (53, 0.74), (64, 0.5), (75, 0.3), (86, 0.14)]
    count = 0
    for z, share in rows:
        x = -168 + rnd.uniform(0, 5)
        while x < 226:
            w, d = rnd.uniform(5.2, 9.4), rnd.uniform(5.6, 7.2)
            mid, zz = x + w / 2, z + rnd.uniform(-1.6, 1.6)
            box = (mid - w / 2 - 0.3, mid + w / 2 + 0.3, zz - d / 2, zz + d / 2 + 3.6)
            steep = ground(mid, zz - 5) - ground(mid, zz + 5)
            free = not any(box[0] < b[1] and box[1] > b[0] and box[2] < b[3] and box[3] > b[2] for b in taken) and not any(abs(mid - s) < w / 2 + 1.4 for s in stairs)
            free = free and min(off_paths(px, pz) for px in (box[0], mid, box[1]) for pz in (box[2], zz, box[3])) > 3.6 and steep < 12.5 and oia_ground(mid, zz) > 56
            if z < 5 and mid > 34 or z < 5 and mid < -20:      # the ridge itself has the map's own houses
                free = False
            if free and rnd.random() < share:
                r = rnd.random()
                house(mid, zz, w, d, white if r < 0.72 else cream if r < 0.84 else warm if r < 0.93 else rust, "vault" if rnd.random() < 0.4 else "flat")
                count += 1
                x += w + rnd.choice((0.2, 0.3, 0.6, 1.8, 3.0))
            else:
                if oia_ground(mid, zz) > 60 and rnd.random() < 0.25 and off_paths(mid, zz) > 3:
                    bush(mid, ground(mid, zz), zz, rnd.uniform(0.8, 1.6), green if rnd.random() < 0.7 else pink)
                x += rnd.uniform(2.0, 4.0)
    # The steps down between them, white-edged.
    for s in stairs:
        z = 4.0
        while z < 92 and oia_ground(s, z) > 58:
            y = max(ground(s + dx, z) for dx in (-0.8, 0.8)) + 0.2
            if off_paths(s, z) > 2.2:
                k.box(floor, (1.9, 1.6, 0.92), (s, y - 1.5, z))
                for e in (-1, 1):
                    k.box(white, (0.3, 2.3, 0.92), (s + e * 1.1, y - 1.5, z))
            z += 0.9
    print("houses", count)
    return k.node("oia", 6.0, 0.55, 10, broad=True)


# ------------------------------------------------------------------------ A windmill of the islands
def windmill():
    k = Kit()
    white, straw, wood = mat("wm_white", 0xF1EEE6, 0.92), mat("wm_straw", 0x8E7A58, 0.98), mat("wm_wood", 0x6A4F38, 0.9)
    door, cloth = mat("wm_door", 0x2F6FA6, 0.6), mat("wm_cloth", 0xE9E3D2, 0.9)
    k.turned(white, [(3.7, -2.5), (3.55, 0), (3.2, 4.0), (2.95, 7.4), (3.1, 7.5), (3.1, 7.9), (2.8, 7.9)], 22, angle=40)
    k.turned(straw, [(3.5, 7.7), (3.3, 8.1), (1.6, 10.2), (0.05, 11.2)], 22, angle=50)
    for a, y in ((0.0, 0.0), (0.9, 4.6), (-0.8, 4.6), (2.6, 3.4), (3.8, 5.0)):
        F = around(a, 3.56 - y * 0.085, 0, 0, 0)
        if y:
            k.box(door, (0.7, 0.9, 0.2), (0, y, -0.02), F)
        else:
            k.box(door, (1.2, 2.2, 0.24), (0, 0.1, -0.06), F)
            k.box(white, (2.0, 0.5, 1.6), (0, -0.4, 0.7), F)
    # Twelve spokes on a long axle, a rope round their ends, a little sail furled on each.
    hub = (4.9, 8.9, 0)
    k.pipe(wood, [(-2.5, 8.9, 0), (6.6, 8.9, 0)], 0.17, 6)
    tips = []
    for i in range(12):
        a = TAU * i / 12
        t = (hub[0], hub[1] + math.sin(a) * 5.6, math.cos(a) * 5.6)
        tips.append(t)
        k.pipe(wood, [hub, t], 0.07, 4, r1=0.045)
        k.pipe(wood, [(6.5, 8.9, 0), t], 0.02, 3)
        b = a + 0.17
        k.poly(cloth, (hub[0] + 0.02, hub[1] + math.sin(a) * 2.2, math.cos(a) * 2.2), (hub[0] + 0.02, hub[1] + math.sin(a) * 5.3, math.cos(a) * 5.3), (hub[0] + 0.02, hub[1] + math.sin(b) * 5.0, math.cos(b) * 5.0))
    for p, q in zip(tips, tips[1:] + tips[:1]):
        k.pipe(wood, [p, q], 0.022, 3, caps=False)
    return k.node("aegean-windmill", 4.0, 0.5, 20)


BUILD = {"stonehenge": stonehenge, "oia": oia, "aegean-windmill": windmill}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
