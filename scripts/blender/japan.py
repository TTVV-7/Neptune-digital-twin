"""Pieces of old Japanese building that Osaka's and Kyoto's landmarks share (osaka.py, kyoto.py): pagodas, castle
walls of fitted stone, gables set in a roof, torii. Tokyo's (tokyo.py) are where they began."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, mix  # noqa: E402
from tokyo import SIDES, brackets, facing, gabled, hall, skirt  # noqa: E402


def paints(kind):
    """What a hall is painted: its posts, its plaster, the dark inside, its roof, its metal, its stone."""
    gold, dark, stone = mat("tk_gold", 0xD8B04A, 0.35, 0.7), mat("tk_dark", 0x2A1C16, 0.85), mat("tk_stone", 0xB9B4A9, 0.95)
    plaster = mat("tk_plaster", 0xEFE8DA, 0.9)
    tile = mat("tk_tile", 0x5B6166, 0.6, 0.15)
    if kind == "vermilion":
        return mat("tk_vermilion", 0xC4381F, 0.65), plaster, dark, tile, gold, stone
    if kind == "bark":  # (Vermilion under a roof of cypress bark.)
        return mat("tk_vermilion", 0xC4381F, 0.65), plaster, dark, mat("jp_bark", 0x55453A, 0.95), gold, stone
    if kind == "green":  # (Heian: green glazed tiles.)
        return mat("tk_vermilion", 0xC4381F, 0.65), plaster, dark, mat("jp_glazed", 0x2F6B59, 0.4, 0.1), gold, stone
    if kind == "timber":  # (Bare wood gone dark, white between.)
        return mat("jp_timber", 0x4A3A2E, 0.85), plaster, dark, tile, gold, stone
    if kind == "dark":  # (Bare wood right through.)
        return mat("jp_timber", 0x4A3A2E, 0.85), mat("jp_board", 0x64503F, 0.9), dark, tile, gold, stone
    if kind == "darkbark":
        return mat("jp_timber", 0x4A3A2E, 0.85), mat("jp_board", 0x64503F, 0.9), dark, mat("jp_bark", 0x55453A, 0.95), gold, stone
    raise KeyError(kind)


def stones(k, a0, b0, a1, b1, y0, y1, size=2.0, at=(0, 0), seed=1, curve=0.0, top=True):
    """A castle's wall: four battered faces of big fitted blocks in several greys, long ones laid by turns at the corners."""
    rnd = random.Random(seed)
    greys = [mat("jp_stone%d" % i, c, 0.95) for i, c in enumerate((0x9A9384, 0x8A8376, 0xA8A192, 0x7B7568))]
    rows = max(2, round((y1 - y0) / (size * 0.8)))
    out = lambda t: (1 - t) ** (1 + curve)  # noqa: E731
    for ax, az in SIDES:
        n = max(3, round(2 * (b0 if ax else a0) / size))

        def spot(s, t, d=0.0):
            a, b = a1 + (a0 - a1) * out(t) + d, b1 + (b0 - b1) * out(t) + d
            half, far = (b, a) if ax else (a, b)
            return (at[0] + ax * far - az * s * half, mix(y0, y1, t), at[1] + az * far + ax * s * half)

        for r in range(rows):
            t0, t1 = r / rows, (r + 1) / rows
            cuts = [-1.0] + sorted(mix(-1, 1, (i + rnd.uniform(-0.3, 0.3) + 0.5 * (r % 2)) / n) for i in range(1, n)) + [1.0]
            for s0, s1 in zip(cuts, cuts[1:]):
                d = rnd.uniform(0, 0.12)
                k.poly(rnd.choice(greys), spot(s0, t0, d), spot(s1, t0, d), spot(s1, t1, d), spot(s0, t1, d))
    if top:
        k.poly(greys[0], *[(at[0] + x, y1, at[1] + z) for x, z in ((a1, -b1), (a1, b1), (-a1, b1), (-a1, -b1))])


def chidori(k, tile, white, trim, gold, F, y, half, rise, deep, over=0.7, slits=0, rib=0.7):
    """A gable set in the slope of a roof, its face at the frame's plane: the white triangle with its boards and gilding,
    two slopes running back into the roof."""
    prof = [(half * (1 - t), y + rise * t ** 1.3) for t in (0, 0.2, 0.4, 0.6, 0.8, 1)]
    k.poly(white, *([F(s, h, 0) for s, h in prof] + [F(-s, h, 0) for s, h in prof[-2::-1]]))
    n = max(2, round((deep + over) / rib))
    for sx in (-1, 1):
        k.grid(tile, [[F(sx * (s + 0.25), h + 0.3 + (0.1 if i % 2 else 0), mix(over, -deep, i / n)) for i in range(n + 1)] for s, h in prof], False, 50)
        k.grid(trim, [[F(sx * s, h - d + 0.2, o) for s, h in prof] for d, o in ((0.8, over - 0.1), (0.0, over), (0.0, over - 0.3))], False, 20)
        if gold:
            for t in (0.18, 0.55):
                k.box(gold, (0.7, 0.45, 0.1), (sx * half * (1 - t), y + rise * t ** 1.3 - 0.35, over + 0.02), F)
    k.pipe(tile, [F(0, y + rise + 0.45, over + 0.1), F(0, y + rise + 0.45, -deep)], 0.34, 6)
    if gold:
        k.box(gold, (0.9, 1.1, 0.25), (0, y + rise + 0.3, over + 0.1), F)
        k.box(gold, (half * 0.16, rise * 0.2, 0.12), (0, y + rise * 0.6, 0.1), F)
    dark = mat("jp_slit", 0x24262A, 0.7)
    for i in range(slits):
        s = (i - (slits - 1) / 2) * half * 1.0 / max(3, slits)
        k.box(dark, (half * 0.12, rise * 0.17, 0.08), (s, y + rise * 0.16, 0.04), F)


def fish(k, gold, at, tall, sz):
    """The gilded dolphin at the end of a castle's ridge: head down, tail up."""
    x, y, z = at
    k.pipe(gold, [(x, y, z), (x, y + tall * 0.35, z + sz * tall * 0.18), (x, y + tall * 0.75, z + sz * tall * 0.05), (x, y + tall, z - sz * tall * 0.18)], [tall * 0.2, tall * 0.22, tall * 0.13, tall * 0.05], 7)
    k.box(gold, (0.1, tall * 0.3, tall * 0.4), (x, y + tall * 0.85, z - sz * tall * 0.15))


def finial(k, metal, y, top, r, rings=9):
    """A pagoda's spire: a dish, nine rings, a flame and a jewel."""
    k.box(metal, (r * 1.7, r * 0.9, r * 1.7), (0, y - r * 0.2, 0), taper=0.8)
    k.turned(metal, [(r * 0.4, r * 0.7), (r * 0.75, r * 1.0), (r * 0.3, r * 1.5)], 10, (0, y, 0))
    k.pipe(metal, [(0, y, 0), (0, top, 0)], r * 0.16, 6, r * 0.05)
    y0, y1 = y + (top - y) * 0.2, y + (top - y) * 0.76
    for i in range(rings):
        q = r * (1 - i * 0.055)
        h = mix(y0, y1, i / (rings - 1))
        k.turned(metal, [(q * 0.55, h), (q, h + r * 0.08), (q, h + r * 0.3), (q * 0.55, h + r * 0.38)], 12)
    k.box(metal, (r * 0.05, (top - y) * 0.1, r * 1.0), (0, y1 + (top - y) * 0.06, 0), taper=0.3)
    k.ball(metal, r * 0.26, (0, top - r * 0.3, 0), (1, 1.2, 1), 8, 6)


def pagoda(k, paint, n, base, a0, a1, over0, over1, roofs, top, r=0.25, bays=3, lift=0.9, rib=0.75, rail=True, shut=None):
    """n storeys on a stone base, each a little smaller than the one below ( half widths a0 to a1, eaves over0 to over1
    beyond them ), the last roof coming to a point at `roofs` and the spire to `top`."""
    red, white, dark, tile, gold, stone = paint
    k.box(stone, (2 * (a0 + 2.0), base, 2 * (a0 + 2.0)), (0, 0, 0))
    for ax, az in SIDES:
        F = facing(ax * (a0 + 2.0), az * (a0 + 2.0), ax, az)
        for i in range(4):
            k.box(stone, (3.0, base - (i + 1) * base / 5, 0.36), (0, 0, 0.18 + 0.36 * i), F)
    each = (roofs - base) / (n + 0.32)
    y = base
    for i in range(n):
        t = i / max(1, n - 1)
        a, over = mix(a0, a1, t), mix(over0, over1, t)
        body = each * (0.52 if i else 0.62)
        if i and rail:
            for ax, az in SIDES:
                F = facing(ax * (a + 0.8), az * (a + 0.8), ax, az)
                for h in (0.4, 0.8):
                    k.box(red, (2 * a + 1.9, 0.12, 0.12), (0, y + h, 0), F)
                for j in range(6):
                    k.box(red, (0.12, 0.9, 0.12), (mix(-a - 0.8, a + 0.8, j / 5), y, 0), F)
            k.box(red, (2 * a + 1.9, 0.18, 2 * a + 1.9), (0, y - 0.1, 0))
        hall(k, red, white, dark, a, a, y, y + body, bays, bays, r=r, lattice=red)
        brackets(k, red, white, a, a, y + body, step=1.7, out=over * 0.45, high=each * 0.19)
        e = y + each * (0.71 if i else 0.81)
        last = i == n - 1
        skirt(k, tile, red, a + over, a + over, 0.35 if last else mix(a0, a1, (i + 1) / max(1, n - 1)) + 0.5, 0.35 if last else mix(a0, a1, (i + 1) / max(1, n - 1)) + 0.5,
              e, roofs if last else y + each * (1.04 if i else 1.12), lift=lift, rib=rib, rows=5, thick=0.34)
        y += each * (1.0 if i else 1.1)
    finial(k, gold if shut is None else shut, roofs, top, a1 * 0.24)


def torii(k, post, cap, foot, span, tall, r, at=(0, 0), plate=None, lean=0.03, sides=14, curve=0.05):
    """A torii across x's way through: two posts leaning in, the tie beam, the double lintel turned up at its ends."""
    x, z = at
    half = span / 2
    for s in (-1, 1):
        k.pipe(post, [(x, 0, z + s * half), (x, tall * 0.94, z + s * half * (1 - lean * 2))], r, sides, r * 0.9)
        k.turned(foot, [(r * 1.35, 0), (r * 1.35, tall * 0.1), (r * 1.05, tall * 0.13)], sides, (x, 0, z + s * half))
    k.box(post, (r * 0.9, tall * 0.065, span * 1.24), (x, tall * 0.72, z))
    out = half * 1.42
    for m, y, h, d, e in ((post, 0.905, 0.055, 1.5, 0.97), (cap, 0.955, 0.045, 2.0, 1.0)):
        rows = []
        for j in range(13):
            q = mix(-1, 1, j / 12)
            up = tall * curve * abs(q) ** 2.6
            w = r * d / 2 * 1.15
            rows.append([(x - w, tall * y + up, z + q * out * e), (x + w, tall * y + up, z + q * out * e), (x + w * 1.12, tall * (y + h) + up, z + q * out * e * 1.01), (x - w * 1.12, tall * (y + h) + up, z + q * out * e * 1.01)])
        k.grid(m, rows, True, 25, True)
    k.box(post, (r * 0.7, tall * 0.13, r * 1.2), (x, tall * 0.785, z))
    if plate:
        k.box(plate, (r * 1.2, tall * 0.12, r * 1.6), (x, tall * 0.79, z))


def turn(k, mark, angle=math.pi / 2, at=(0, 0)):
    """Everything made since the mark, turned about the upright axis."""
    c, s = math.cos(angle), math.sin(angle)
    k.bent(mark, lambda x, y, z: (at[0] + (x - at[0]) * c - (z - at[1]) * s, y, at[1] + (x - at[0]) * s + (z - at[1]) * c))


def great_hall(k, paint, a, b, base, wall, eave, over, waist, top, nx, nz, r=0.35, lift=1.2, rib=0.9, two=None, gable=True, open_=(), porch=0, steps=True):
    """A temple's main hall, its front along +x: platform, posts, a deep skirt of roof and the big gabled one over it.
    two: ( how far the lower roof reaches, at what height ) for one with a second, lower roof all round."""
    red, white, dark, tile, gold, stone = paint
    k.box(stone, (2 * a + 5, base, 2 * b + 5), (0, 0, 0))
    if steps:
        n = max(3, round(base / 0.32))
        for i in range(n):
            k.box(stone, (0.45, base * (1 - (i + 0.5) / n), min(b, 12)), (a + 2.5 + 0.22 + i * 0.44, 0, 0))
    hall(k, red, white, dark, a, b, base, wall, nx, nz, r=r, lattice=red, open_=open_)
    y = wall
    if two:
        out, h = two
        brackets(k, red, white, a, b, wall, step=2.4, out=1.2, high=0.9)
        skirt(k, tile, red, a + out, b + out, a - 0.2, b - 0.2, wall + 0.8, wall + 0.8 + h, lift=lift * 0.6, rib=rib, rows=4, thick=0.4)
        y = eave - 1.5
        hall(k, red, white, dark, a - 0.9, b - 0.9, wall + h * 0.7, y, max(2, nx), nz, r=r * 0.9, band=True)
    brackets(k, red, white, a - (0.9 if two else 0), b - (0.9 if two else 0), y, step=2.4, out=over * 0.42, high=eave - y + 0.2)
    skirt(k, tile, red, a + over, b + over, a * 0.6, b * 0.82, eave, waist, lift=lift, rib=rib, rows=6, thick=0.55)
    if gable:
        gabled(k, tile, white, red, a * 0.6, b * 0.82, waist, top - waist, rib=rib, rows=5, over=1.3, gold=gold)


def lights(k, F, m, n, half, y, r=0.35, tall=0.9, d=0.5):
    """A row of paper lanterns along a wall."""
    for i in range(n):
        x, h, z = F(mix(-half, half, i / max(1, n - 1)), y, d)
        k.turned(m, [(r * 0.5, 0), (r, tall * 0.25), (r, tall * 0.75), (r * 0.5, tall)], 8, (x, h, z))


__all__ = ["paints", "stones", "chidori", "fish", "finial", "pagoda", "torii", "turn", "great_hall", "lights", "TAU"]
