"""Beijing's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/beijing.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
The old city's gates and halls all face south: that's +x here, their long sides along z.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, brackets, facing, gabled, hall, skirt  # noqa: E402
from vancouver import block, glass, oblong  # noqa: E402
from india import solid  # noqa: E402
from shanghai import loft, metal, stone, windows  # noqa: E402

YELLOW, GREY, BLUE = 0xBE7A2A, 0x5E6462, 0x24406E


def paints(tile=YELLOW):
    names = {YELLOW: "yellow", GREY: "grey", BLUE: "blue"}
    return {"red": mat("cn_red", 0x8F2A20, 0.7), "wall": stone("palace_red", 0xA23A2A), "white": mat("cn_plaster_red", 0x9A3326, 0.85), "green": mat("cn_green", 0x2F6A62, 0.7),
            "dark": mat("cn_dark", 0x2A1D17, 0.9), "tile": mat("cn_tile_" + names[tile], tile, 0.42, 0.12), "gold": mat("cn_gold", 0xD2A23C, 0.35, 0.7),
            "marble": stone("marble", 0xE3E0D6, 0.8), "brick": stone("city_brick", 0x86847E, 0.95), "trim": stone("city_trim", 0xB9B5AA, 0.9)}


def hipped(k, P, a, b, y, rise, at=(0, 0), rib=1.3, lift=0.9):
    """A great hip roof: four slopes to one long ridge, a gilded beast at each end of it."""
    r = b - a * 0.82
    skirt(k, P["tile"], P["red"], a, b, 0.35, r, y, y + rise, at, lift, rib, 6, 1.45, 0.5)
    h = max(0.8, rise * 0.1)
    k.box(P["tile"], (0.9, h, 2 * r), (at[0], y + rise - 0.1, at[1]))
    for s in (-1, 1):
        k.pipe(P["tile"], [(at[0], y + rise, at[1] + s * r), (at[0], y + rise + h * 1.9, at[1] + s * (r + 0.4)), (at[0], y + rise + h * 2.6, at[1] + s * (r - 0.8))], h * 0.5, 5, h * 0.2)


def hipgable(k, P, a, b, y, rise, at=(0, 0), rib=1.3, lift=0.9):
    skirt(k, P["tile"], P["red"], a, b, a * 0.6, b - a * 0.42, y, y + rise * 0.42, at, lift, rib, 5, 1.5, 0.5)
    gabled(k, P["tile"], P["wall"], P["red"], a * 0.6, b - a * 0.42, y + rise * 0.42, rise * 0.58, at, rib, 4, 0.8, P["gold"])


def palace(k, P, a, b, y, h1, h2, rise, nx, nz, at=(0, 0), roof=hipgable, out=3.2, r=0.45, two=True, in_=3.0, step=3.0, rib=1.3):
    """A hall of red posts and latticed doors on y: brackets of green and blue under every eave, one roof or two."""
    hall(k, P["red"], P["white"], P["dark"], a, b, y, y + h1, nx, nz, at, r, (), P["red"])
    y += h1
    brackets(k, P["green"], P["red"], a, b, y, at, step, 1.2, 1.1)
    y += 1.1
    if two:
        skirt(k, P["tile"], P["red"], a + out, b + out, a - in_ + 0.3, b - in_ + 0.3, y, y + 2.6, at, 0.8, rib, 4, 1.4, 0.45)
        y += 2.5
        a, b = a - in_, b - in_
        hall(k, P["red"], P["white"], P["dark"], a, b, y, y + h2, max(1, nx - 2), max(1, nz - 2), at, r * 0.9, (), P["red"], False)
        y += h2
        brackets(k, P["green"], P["red"], a, b, y, at, step, 1.4, 1.2)
        y += 1.2
    roof(k, P, a + out + 0.4, b + out + 0.4, y, rise, at, rib)
    return y + rise


def base(k, m, trim, a, b, y1, arches, at=(0, 0), parapet=1.2, solid_ends=True):
    """A gate's great wall, its ways through along x. arches: [ ( z, half its width, how high ) ]."""
    X, Z = at
    cuts = sorted(arches)
    dark = mat("cn_dark", 0x2A1D17, 0.9)
    for s in (-1, 1):
        F = facing(X + s * a, Z, s, 0)
        edges = [-b] + [(p[0] + q[0]) / 2 for p, q in zip(cuts, cuts[1:])] + [b]
        if cuts:
            for (z, half, high), p, q in zip(cuts, edges, edges[1:]):
                z, p, q = (z, p, q) if s < 0 else (-z, -q, -p)
                z, p, q = (-z, -q, -p) if F(1, 0, 0)[2] - F(0, 0, 0)[2] > 0 else (z, p, q)
                k.arch(m, F, p, q, 0, y1, z, half, high - half, None, a, 10, None)
                k.arch(trim, facing(X + s * (a + 0.08), Z, s, 0), z - half - 0.9, z + half + 0.9, 0, high + 0.9, z, half, high - half, None, 0.5, 10)
        else:
            k.poly(m, F(-b, 0), F(b, 0), F(b, y1), F(-b, y1))
        G = facing(X, Z + s * b, 0, s)
        k.poly(m, G(-a, 0), G(a, 0), G(a, y1), G(-a, y1))
    k.poly(trim, (X - a, y1, Z - b), (X + a, y1, Z - b), (X + a, y1, Z + b), (X - a, y1, Z + b))
    for ax, az in SIDES:
        F = facing(X + ax * a, Z + az * b, ax, az)
        h = b if ax else a
        k.box(trim, (2 * h + 0.6, 0.5, 0.7), (0, y1 - 0.3, 0.1), F)
        if parapet:
            k.box(m, (2 * h, parapet, 0.5), (0, y1, -0.25), F)
            n = round(2 * h / 2.6)
            for i in range(n):
                k.box(m, (1.7, 0.8, 0.5), (mix(-h, h, (i + 0.5) / n), y1 + parapet, -0.25), F)


def balustrade(k, m, a, b, y, at=(0, 0), step=3.4, gaps=()):
    """A marble railing round a terrace. gaps: ( ax, az, half ): where stairs come up."""
    for ax, az in SIDES:
        F = facing(at[0] + ax * a, at[1] + az * b, ax, az)
        h = b if ax else a
        g = next((q for x, z, q in gaps if (x, z) == (ax, az)), 0)
        for p, q in ((-h, -g), (g, h)) if g else ((-h, h),):
            k.box(m, (q - p, 0.9, 0.22), ((p + q) / 2, y, -0.2), F)
            n = max(1, round((q - p) / step))
            for i in range(n + 1):
                k.box(m, (0.32, 1.5, 0.36), (mix(p, q, i / n), y, -0.2), F)


# ------------------------------------------------------------------ the middle of the old city

def tiananmen():
    # 1651: a red wall with five ways through it, nine bays of hall on it under two yellow roofs, marble below. 34.7 m.
    k = Kit()
    P = paints()
    base(k, P["wall"], P["marble"], 19, 58, 13, [(0, 2.8, 8.8), (-12, 2.3, 7.6), (12, 2.3, 7.6), (-23.5, 1.9, 6.6), (23.5, 1.9, 6.6)], parapet=0)
    for s in (-1, 1):
        for z0, z1 in ((-58, -26.5), (26.5, 58)):
            k.box(P["marble"], (0.5, 1.5, z1 - z0), (s * 19.1, 0, (z0 + z1) / 2))
    skirt(k, P["tile"], P["red"], 19.9, 58.9, 18.4, 57.4, 13.3, 14.6, rib=1.3, rows=2, lift=0, thick=0.3)
    balustrade(k, P["marble"], 18, 57, 14.0)
    palace(k, P, 13.5, 28.5, 13.6, 6.6, 2.0, 7.2, 5, 9, roof=hipgable)
    # Eight red lanterns between the posts at the front.
    paper = mat("cn_lantern", 0xD8301F, 0.6, 0, 0xD8301F, 0.3)
    for z in (-24.5, -18, -11.5, -5.4, 5.4, 11.5, 18, 24.5):
        k.turned(paper, [(0.3, -1.5), (1.25, -0.8), (1.45, 0), (1.25, 0.8), (0.3, 1.5)], 12, (15.4, 17.4, z), angle=50)
        k.turned(P["gold"], [(0.45, 1.4), (0.45, 1.75), (0.05, 1.8)], 8, (15.4, 17.4, z))
    # Flags along the parapet.
    flag = mat("cn_flag", 0xC8261E, 0.8)
    for z in (-50, -44, -38, 38, 44, 50):
        k.pipe(P["marble"], [(17, 13.6, z), (17, 22, z)], 0.09, 4)
        k.box(flag, (0.05, 1.5, 2.3), (17, 20.2, z + 1.2))
    # A carved marble column with wings of cloud, either side of the front.
    for s in (-1, 1):
        k.turned(P["marble"], [(1.5, 0), (1.5, 1.0), (0.55, 1.2), (0.5, 8.6), (0.8, 8.8), (0.8, 9.1), (0.3, 9.6), (0.1, 10)], 12, (33, 0, s * 34))
        k.box(P["marble"], (0.25, 0.8, 3.0), (33, 7.2, s * 34 + 0.8))
    # The red wall that runs on to either side under yellow tiles, and before it the stands the parades are watched from.
    for s in (-1, 1):
        z0, z1 = sorted((s * 58, s * 250))
        solid(k, P["wall"], 14.6, 16.4, z0, z1, 0, 5.4)
        k.grid(P["tile"], [[(x, y, z) for z in ((z0, z1) if s else ())] for x, y in ((14, 5.3), (15.5, 6.6), (17, 5.3))], False, 10)
        k.poly(P["red"], (14, 5.3, z0), (17, 5.3, z0), (17, 5.3, z1), (14, 5.3, z1))
        for p, q in ((44, 146), (156, 238)):
            z0, z1 = sorted((s * p, s * q))
            for i in range(9):
                solid(k, P["wall"] if i == 8 else P["trim"], 25 + i * 1.75, 25 + (i + 1) * 1.75, z0, z1, 0, 6.2 - i * 0.6)
            solid(k, P["wall"], 24.4, 25, z0 - 0.4, z1 + 0.4, 0, 7.2)
            for z in (z0 - 0.2, z1 + 0.2):
                k.poly(P["wall"], (24.6, 0, z), (41, 0, z), (41, 2.0, z), (24.6, 7.2, z))
    return k.node("tiananmen", 6.0, 0.45, 8)


def meridian_gate():
    # 1420: the palace's south gate, a red wall in the shape of a U, a great hall over the middle and a square pavilion at each of its four corners. 38 m.
    k = Kit()
    P = paints()
    m, t = P["wall"], P["marble"]
    base(k, m, t, 17, 64, 13.5, [(0, 2.6, 7.6), (-10.5, 2.4, 7), (10.5, 2.4, 7)], (-37, 0), 1.0)
    for s in (-1, 1):
        base(k, m, t, 37, 12.5, 13.5, [], (17, s * 51.5), 1.0)
        for x in (-43, 43):
            palace(k, P, 7.4, 7.4, 13.5, 4.4, 1.6, 6.4, 3, 3, (x, s * 52), hipgable, 2.4, 0.4, True, 2.2, 5, 2.4)
            k.turned(P["gold"], [(0.6, 0), (0.9, 0.6), (0.3, 1.4), (0.05, 2.2)], 8, (x, 32.6, s * 52))
        # The long galleries between the pavilions.
        hall(k, P["red"], P["white"], P["dark"], 33, 4.4, 13.5, 18, 12, 1, (0, s * 52), 0.3, (), P["red"])
        skirt(k, P["tile"], P["red"], 34.5, 6.4, 34, 0.4, 18.2, 21.6, (0, s * 52), 0.2, 2.4, 3, 1.4, 0.4)
    palace(k, P, 12.5, 29.5, 13.5, 6.2, 2.2, 9.2, 5, 9, (-40, 0), hipped, 3.2, 0.45, True, 3.0, 4, 1.8)
    return k.node("meridian-gate", 6.0, 0.45, 8)


def supreme_harmony():
    # The throne hall: eleven bays under two roofs, three tiers of white marble under it with a stair up the middle. 35 m from the court.
    k = Kit()
    P = paints()
    m = P["marble"]
    for i, (a, b) in enumerate(((36, 56), (32, 50), (28, 44))):
        y = i * 2.7
        k.box(m, (2 * a, 2.7, 2 * b), (4, y, 0))
        k.box(m, (2 * a + 0.8, 0.45, 2 * b + 0.8), (4, y + 2.25, 0))
        balustrade(k, m, a, b, y + 2.7, (4, 0), 3.2, ((1, 0, 9 if i else 9), (-1, 0, 6)))
        for z, w in ((0, 5), (-7.2, 1.6), (7.2, 1.6)):
            x0 = 4 + a
            for j in range(8):
                k.box(m, (0.5, 2.7 * (8 - j) / 8, 2 * w), (x0 + 0.25 + j * 0.5, y, z))
    palace(k, P, 17, 30.5, 8.1, 8.6, 2.6, 11.0, 5, 11, (0, 0), hipped, 3.8, 0.55)
    bronze = metal("bronze", 0x6A5A3A, 0.5, 0.6)
    for z in (-26, 26):
        k.turned(bronze, [(0.6, 0), (1.1, 0.3), (1.2, 1.3), (0.9, 1.9), (1.1, 2.1)], 12, (25, 8.1, z))
    return k.node("hall-of-supreme-harmony", 6.0, 0.45, 8)


def shenwumen():
    # The palace's north gate: three ways through, five bays and a gallery round them, two yellow roofs. 31 m.
    k = Kit()
    P = paints()
    base(k, P["wall"], P["marble"], 13, 57, 11, [(0, 2.5, 7), (-11, 2.3, 6.4), (11, 2.3, 6.4)], parapet=1.0)
    palace(k, P, 9.6, 21.5, 11, 5.6, 1.8, 8.0, 3, 7, roof=hipped)
    return k.node("gate-of-divine-might", 6.0, 0.45, 8)


def corner_tower():
    # The palace's corner towers: three eaves, a cross of gables, seventy-two ridges, on the wall's corner over the moat. 27.5 m.
    k = Kit()
    P = paints()
    base(k, P["brick"], P["trim"], 10, 10, 10, [], parapet=1.0)
    y = 10
    hall(k, P["red"], P["white"], P["dark"], 5.2, 5.2, y, y + 3.8, 3, 3, r=0.28, lattice=P["red"])
    for ax, az in SIDES:
        at = (ax * 4.4, az * 4.4)
        a, b = (3.2, 2.7) if ax else (2.7, 3.2)
        hall(k, P["red"], P["white"], P["dark"], a, b, y, y + 3.4, 2, 2, at, 0.22, (), P["red"])
        skirt(k, P["tile"], P["red"], a + 1.6, b + 1.6, a - 1.2, b - 1.2, y + 3.6, y + 5.0, at, 0.6, 1.0, 3, 1.4, 0.3)
    skirt(k, P["tile"], P["red"], 7.4, 7.4, 4.0, 4.0, y + 4.6, y + 6.4, lift=0.7, rib=1.0, rows=3, thick=0.35)
    hall(k, P["red"], P["white"], P["dark"], 3.8, 3.8, y + 6.2, y + 7.8, 3, 3, r=0.22, lattice=P["red"], band=False)
    skirt(k, P["tile"], P["red"], 6.2, 6.2, 3.2, 3.2, y + 8.0, y + 9.8, lift=0.7, rib=1.0, rows=3, thick=0.35)
    # Four gables round one gilded knob.
    r, rise, y1 = 3.4, 3.4, y + 9.8
    for ax, az in SIDES:
        F = facing(ax * 4.4, az * 4.4, ax, az)
        k.poly(P["wall"], F(-r, y1, -0.6), F(r, y1, -0.6), F(0, y1 + rise, -0.6))
        for s in (-1, 1):
            k.grid(P["tile"], [[F(s * r * (1 - t), y1 + rise * t ** 1.2, 0), F(s * r * (1 - t), y1 + rise * t ** 1.2, -4.4)] for t in (0, 0.35, 0.7, 1)], False, 40)
            k.grid(P["red"], [[F(s * r * (1 - t), y1 + rise * t ** 1.2 - d, 0.02) for t in (0, 0.35, 0.7, 1)] for d in (0.5, 0)], False, 20)
        k.box(P["tile"], (0.5, 0.5, 4.6), (0, y1 + rise - 0.1, -2.2), F)
    k.turned(P["gold"], [(0.7, 0), (0.9, 0.5), (0.45, 1.0), (0.65, 1.5), (0.4, 2.0), (0.05, 2.5)], 12, (0, y1 + rise, 0))
    return k.node("palace-corner-tower", 5.0, 0.45, 10)


def palace_wall(L=300, thin=0.0):
    # The wall round the palace, 1420: grey brick, 8.6 m thick at its foot and 6.7 m at its top, 10 m high, its battlements over the moat ( +x ).
    k = Kit()
    P = paints()
    m = P["brick"]
    b, top = L / 2, 9.0
    foot, high = 4.9 - thin, 3.7 - thin
    n = round(L / 25)
    zs = [mix(-b, b, i / n) for i in range(n + 1)]
    for s in (-1, 1):
        k.grid(m, [[(s * x, y, z) for z in (zs if s < 0 else zs[::-1])] for x, y in ((foot, -4), (mix(foot, high, 0.3), 0), (high, top))], False, 20)
        k.poly(P["trim"], *[(x, y, s * b) for x, y in ((-foot, -4), (foot, -4), (high, top), (-high, top))])
    k.poly(P["trim"], (-high, top, -b), (-high, top, b), (high, top, b), (high, top, -b))
    k.box(m, (0.5, 0.8, L), (-high + 0.25, top, 0))
    k.box(m, (0.6, 0.7, L), (high - 0.3, top, 0))
    n = round(L / 2.5)
    for i in range(n):
        k.box(m, (0.6, 0.8, 1.7), (high - 0.3, top + 0.7, mix(-b, b, (i + 0.5) / n)))
    return k.node("palace-wall" if L == 300 else "palace-wall-short", 6.0, 0.45, 8)


def palace_wall_short():
    return palace_wall(100, 0.06)


def side_gate():
    # The palace's east and west gates ( Donghuamen, Xihuamen ): the north one's sisters, a size smaller.
    k = Kit()
    P = paints()
    base(k, P["wall"], P["marble"], 11.5, 25, 10.5, [(0, 2.4, 6.8), (-10, 2.2, 6.2), (10, 2.2, 6.2)], parapet=1.0)
    palace(k, P, 8.4, 18.5, 10.5, 5.2, 1.7, 7.4, 3, 5, roof=hipped)
    return k.node("palace-side-gate", 6.0, 0.45, 8)


def zhengyangmen():
    # The front gate, 1421: grey brick with one way through, a hall of two storeys on it under three eaves of grey tiles edged with green. 42 m.
    k = Kit()
    P = paints(GREY)
    base(k, P["brick"], P["trim"], 15.5, 47, 14.7, [(0, 3, 9.5)])
    y = 14.7
    a, b = 10.5, 20.5
    hall(k, P["red"], P["white"], P["dark"], a, b, y, y + 5.8, 3, 9, r=0.45, lattice=P["red"])
    brackets(k, P["green"], P["red"], a, b, y + 5.8, step=3, out=1.2, high=1.0)
    skirt(k, P["tile"], P["green"], a + 3, b + 3, a - 0.8, b - 0.8, y + 6.8, y + 8.8, lift=0.8, rib=1.3, rows=4, thick=0.45)
    hall(k, P["red"], P["white"], P["dark"], a - 1, b - 1, y + 8.8, y + 13.2, 3, 9, r=0.4, lattice=P["red"])
    brackets(k, P["green"], P["red"], a - 1, b - 1, y + 13.2, step=3, out=1.2, high=1.0)
    skirt(k, P["tile"], P["green"], a + 2.2, b + 2.2, a - 3.4, b - 3.4, y + 14.2, y + 16.2, lift=0.8, rib=1.3, rows=4, thick=0.45)
    hall(k, P["red"], P["white"], P["dark"], a - 3.4, b - 3.4, y + 16.2, y + 17.6, 1, 7, r=0.36, lattice=P["red"], band=False)
    brackets(k, P["green"], P["red"], a - 3.4, b - 3.4, y + 17.6, step=3, out=1.2, high=1.0)
    hipgable(k, P, a + 0.8, b + 0.8, y + 18.6, 7.4)
    return k.node("zhengyangmen", 6.0, 0.45, 8)


def arrow_tower():
    # In front of it: a sheer block of brick, four rows of loopholes to shoot from, white eyebrows over them, two eaves of green-edged tile. 36 m.
    k = Kit()
    P = paints(GREY)
    base(k, P["brick"], P["trim"], 15.5, 27, 12, [(0, 3, 9)])
    a, b, y0, y1 = 9.5, 24, 12, 27
    dark, white = P["dark"], stone("arrow_white", 0xE6E2D8, 0.85)
    solid(k, P["brick"], -a, a, -b, b, y0, y1)
    for ax, az in SIDES:
        F = facing(ax * a, az * b, ax, az)
        h, n = (b, 13) if ax else (a, 4)
        for r in range(4):
            for i in range(n):
                s = mix(-h, h, (i + 0.5) / n)
                y = y0 + 1.4 + r * 3.5
                k.box(dark, (1.35, 1.5, 0.12), (s, y, 0.02), F)
                k.box(P["red"], (1.6, 0.22, 0.24), (s, y - 0.2, 0.05), F)
                if r in (0, 1):
                    k.arch(white, facing(ax * (a + 0.28), az * (b + 0.0) if ax else az * (b + 0.28), ax, az), s - 1.15, s + 1.15, y + 1.6, y + 2.6, s, 0.7, y + 1.65, y + 1.6, 0.28, 6)
    # The step in front, with a balustrade of white marble round it.
    balustrade(k, P["marble"], 15, 26.5, 12.0)
    for sx in (-1, 1):
        k.box(P["trim"], (1.2, 0.6, 2 * b + 1), (sx * a, y0 + 14.2, 0))
    brackets(k, P["green"], P["red"], a, b, y1, step=3, out=1.3, high=1.0)
    skirt(k, P["tile"], P["green"], a + 2.6, b + 2.6, a - 2.4, b - 2.4, y1 + 1, y1 + 3.2, lift=0.8, rib=1.3, rows=4, thick=0.45)
    hall(k, P["red"], P["white"], P["dark"], a - 2.5, b - 2.5, y1 + 3.2, y1 + 4.6, 2, 9, r=0.3, lattice=P["red"], band=False)
    hipgable(k, P, a + 0.6, b + 0.6, y1 + 4.8, 6.4)
    return k.node("zhengyangmen-arrow-tower", 6.0, 0.45, 8)


def drum_tower():
    # 1420: a tall red block with arches through it, a gallery and a storey of red timber on that, three eaves of grey-green tile. 46.7 m.
    k = Kit()
    P = paints(GREY)
    k.box(P["trim"], (40, 3.6, 57), (0, 0, 0))
    y = 3.6
    solid(k, P["wall"], -14.5, 14.5, -23.5, 23.5, y, y + 14.5)
    for ax, az in SIDES:
        F = facing(ax * 14.56, az * 23.56, ax, az)
        for s in ((-11, 0, 11) if ax else (0,)):
            pts = [(s + math.cos(t) * 2.4, y + 5 + math.sin(t) * 2.4) for t in [math.pi * i / 10 for i in range(11)]]
            k.poly(P["dark"], F(s - 2.4, y), *[F(x, q) for x, q in reversed(pts)], F(s + 2.4, y))
            k.grid(P["marble"], [[F(s + math.cos(t) * r, y + 5 + math.sin(t) * r, d) for t in [math.pi * i / 10 for i in range(11)]] for r, d in ((3.0, 0), (3.0, 0.3), (2.4, 0.3), (2.4, 0))], False, 30)
    brackets(k, P["green"], P["red"], 14.5, 23.5, y + 14.5, step=3, out=1.4, high=1.2)
    skirt(k, P["tile"], P["green"], 18, 27, 14, 23, y + 15.7, y + 18, lift=0.9, rib=1.3, rows=4, thick=0.45)
    y += 18
    k.box(P["red"], (30, 0.4, 48), (0, y, 0))
    for ax, az in SIDES:
        F = facing(ax * 15, az * 24, ax, az)
        h = 24 if ax else 15
        for q in (0.8, 1.4):
            k.box(P["red"], (2 * h, 0.14, 0.14), (0, y + q, -0.1), F)
        for i in range(round(h / 1.0) + 1):
            k.box(P["red"], (0.16, 1.5, 0.16), (mix(-h, h, i / round(h / 1.0)), y + 0.1, -0.1), F)
    palace(k, P, 12.6, 21.6, y + 0.4, 7.2, 2.4, 9.0, 3, 5, roof=hipgable)
    return k.node("beijing-drum-tower", 6.0, 0.45, 8)


def bell_tower():
    # 1745: all brick and stone to be safe from fire: a tall grey block, an arch in each face, two eaves. 47.9 m.
    k = Kit()
    P = paints(GREY)
    b, t = P["brick"], P["trim"]
    base(k, b, t, 15.5, 15.5, 15, [(0, 3.2, 8.5)])
    F0 = 15
    k.box(P["marble"], (22, 1.2, 22), (0, F0, 0))
    balustrade(k, P["marble"], 10.8, 10.8, F0 + 1.2, step=2.4)
    a, y = 8.6, F0 + 1.2
    for ax, az in SIDES:
        F = facing(ax * a, az * a, ax, az)
        k.arch(b, F, -a, a, y, y + 13.4, 0, 2.5, y + 5.2, None, 2.2, 10, (0.6, 0.3), P["dark"])
        for s in (-1, 1):
            pts = [(s * 5.3 + math.cos(q) * 1.2, y + 5.6 + math.sin(q) * 1.2) for q in [math.pi * i / 8 for i in range(9)]]
            k.poly(P["marble"], F(s * 5.3 - 1.2, y + 2.6, 0.05), *[F(x, h, 0.05) for x, h in reversed(pts)], F(s * 5.3 + 1.2, y + 2.6, 0.05))
        k.box(t, (2 * a + 0.5, 0.7, 0.6), (0, y + 12.2, 0.1), F)
    y += 13.4
    brackets(k, t, b, a, a, y, step=2.4, out=1.0, high=1.0)
    skirt(k, P["tile"], t, a + 2.4, a + 2.4, a - 1.4, a - 1.4, y + 1, y + 3, lift=0.8, rib=1.2, rows=4, thick=0.45)
    solid(k, b, -a + 1.5, a - 1.5, -a + 1.5, a - 1.5, y + 2.8, y + 4.8)
    brackets(k, t, b, a - 1.5, a - 1.5, y + 4.8, step=2.4, out=1.0, high=1.0)
    skirt(k, P["tile"], t, a + 1.4, a + 1.4, a * 0.62, a * 0.7, y + 5.8, y + 8.6, lift=0.8, rib=1.2, rows=4, thick=0.45)
    gabled(k, P["tile"], b, t, a * 0.62, a * 0.7, y + 8.6, 6.4, rib=1.2, rows=4, over=0.7)
    return k.node("beijing-bell-tower", 6.0, 0.45, 8)


def hall_of_prayer():
    # The Temple of Heaven's round hall: three cones of deep blue tile, one over another, a gilded ball on top, three rings of white marble below. 38 m.
    k = Kit()
    P = paints(BLUE)
    m = P["marble"]
    for i, r in enumerate((45, 39.5, 34)):
        y = i * 2.0
        k.turned(m, [(r, y), (r + 0.3, y + 0.4), (r, y + 0.7), (r, y + 1.5), (r + 0.4, y + 1.7), (r + 0.4, y + 2.0), (0.1, y + 2.0)], 72)
        n = round(TAU * r / 3.6)
        for j in range(n):
            t = TAU * (j + 0.5) / n
            if min(abs(((t + math.pi / 4) % (math.pi / 2)) - math.pi / 4) * r, 99) < 5:
                continue
            F = facing(math.cos(t) * r, math.sin(t) * r, math.cos(t), math.sin(t))
            k.box(m, (3.6, 0.85, 0.2), (0, y + 2.0, -0.2), F)
            k.box(m, (0.32, 1.5, 0.36), (1.8, y + 2.0, -0.2), F)
        for ax, az in SIDES:
            F = facing(ax * r, az * r, ax, az)
            for j in range(6):
                k.box(m, (9, 2.0 * (6 - j) / 6, 0.5), (0, y, 0.2 + j * 0.5), F)
    y, n = 6.0, 24
    k.turned(m, [(16.6, y), (16.6, y + 0.6), (0.1, y + 0.6)], 48)
    y += 0.6

    def storey(r, y0, y1, doors):
        if doors:
            k.turned(P["dark"], [(r - 0.3, y0), (r - 0.3, y1)], 24)
        else:
            k.turned(P["green"], [(r - 0.2, y0), (r - 0.2, y1)], 24)
        for i in range(12 if doors else 24):
            t = TAU * (i + 0.5) / (12 if doors else 24)
            k.pipe(P["red"], [(math.cos(t) * r, y0, math.sin(t) * r), (math.cos(t) * r, y1, math.sin(t) * r)], 0.5 if doors else 0.3, 8)
        if doors:
            for i in range(12):
                t = TAU * i / 12
                F = facing(math.cos(t) * r * 0.966, math.sin(t) * r * 0.966, math.cos(t), math.sin(t))
                w = r * 0.24
                for j in range(9):
                    k.box(P["red"], (0.14, (y1 - y0) * 0.76, 0.12), (mix(-w, w, j / 8), y0, 0.05), F)
                for j in range(5):
                    k.box(P["red"], (2 * w, 0.2, 0.12), (0, mix(y0, y1, j * 0.19), 0.05), F)
                k.box(P["green"], (2 * w, (y1 - y0) * 0.22, 0.2), (0, mix(y0, y1, 0.78), 0.05), F)
        k.turned(P["gold"], [(r + 0.35, y1 - 0.5), (r + 0.4, y1 - 0.1)], 48)

    def cone(r0, r1, y0, y1, steep=1.5):
        q = 96
        rows = [[(math.cos(TAU * j / q) * mix(r0, r1, t), mix(y0, y1, t ** steep) + (0.14 if j % 2 else 0) * (1 - t * 0.6), math.sin(TAU * j / q) * mix(r0, r1, t)) for j in range(q)] for t in (0, 0.2, 0.42, 0.64, 0.84, 1)]
        k.grid(P["tile"], rows, True, 60)
        k.turned(P["green"], [(r0 - 0.02, y0 + 0.05), (r0 - 0.1, y0 - 0.45), (r0 - 2.6, y0 - 0.6), (r0 - 3.4, y0 - 1.6)], 48)

    storey(14.4, y, y + 7.6, True)
    cone(18.2, 12.2, y + 9.2, y + 12.6)
    storey(12.2, y + 12.2, y + 14.6, False)
    cone(15.8, 9.4, y + 16, y + 19.8)
    storey(9.4, y + 19.4, y + 21.8, False)
    cone(13.0, 0.9, y + 23.2, y + 30.4, 1.35)
    k.turned(P["gold"], [(1.4, 30.2), (1.5, 30.8), (0.9, 31.2), (1.5, 32.0), (1.6, 32.6), (1.0, 33.4), (0.25, 34)], 20, (0, y - 0.2, 0))
    return k.node("hall-of-prayer", 6.0, 0.45, 10)


def white_dagoba():
    # 1651, on Jade Flower Island's hill: a Tibetan bottle all in white, a red shield on its front, a spire of thirteen rings and a gilded canopy. 35.9 m.
    k = Kit()
    P = paints()
    w, gold = stone("dagoba", 0xEDEBE3, 0.85), P["gold"]
    for a, y0, y1 in ((9.4, 0, 3.0), (8.6, 3.0, 5.4), (7.9, 5.4, 7.0)):
        k.box(w, (2 * a, y1 - y0, 2 * a), (0, y0, 0))
        k.box(w, (2 * a + 0.7, 0.4, 2 * a + 0.7), (0, y1 - 0.4, 0))
    k.turned(w, [(7.6, 7), (7.6, 7.8), (7.0, 7.9), (7.0, 8.7), (6.4, 8.8), (6.4, 9.5), (5.6, 9.6), (6.2, 12), (6.9, 15), (7.1, 17), (6.6, 19), (5.0, 20.4), (2.6, 21.0)], 36, angle=30)
    k.box(w, (4.4, 1.8, 4.4), (0, 20.9, 0))
    k.box(w, (5.0, 0.35, 5.0), (0, 22.5, 0))
    y = 22.8
    for i in range(13):
        r = 1.85 - i * 0.085
        k.turned(w, [(r * 0.8, y), (r, y + 0.12), (r, y + 0.5), (r * 0.8, y + 0.62)], 16)
        y += 0.64
    k.turned(gold, [(0.8, y), (2.6, y + 0.3), (2.6, y + 0.5), (1.4, y + 0.9), (1.9, y + 1.0), (1.9, y + 1.2), (0.4, y + 1.6), (0.75, y + 2.4), (0.6, y + 3), (0.05, y + 4.3)], 20)
    # The shield in front.
    F = facing(6.9, 0, 1, 0)
    pts = [(-1.5, 11.6), (1.5, 11.6), (1.9, 14.6), (1.5, 16.6), (0, 17.8), (-1.5, 16.6), (-1.9, 14.6)]
    k.poly(gold, *[F(s * 1.25, 14.6 + (h - 14.6) * 1.18, 0.34) for s, h in pts])
    k.poly(P["red"], *[F(s, h, 0.4) for s, h in pts])
    return k.node("white-dagoba", 5.0, 0.42, 12)


# ------------------------------------------------------------------ the great square

def great_hall():
    # 1959: a front of 336 m, twelve huge columns at its door between lower ranks of thinner ones, a gilded cornice. 46.5 m. +x to the square.
    k = Kit()
    m, trim, pane, gold, base_ = stone("gh_cream", 0xDCCDA6), stone("gh_marble", 0xCFCBBE), glass(0x4E5A5C), mat("cn_cornice", 0xC9973A, 0.5, 0.35), stone("gh_granite", 0xB59A86)

    def wing(x0, x1, z0, z1, top, cols=True):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.box(base_, (2 * h, 4.4, 0.9), (0, 0, 0), F)
            n = max(1, round(2 * h / 7))
            k.facade(m, pane, F, -h, h, 4.4, top - 6, n, 2, (0.2, 0.1), 0.8)
            if cols:
                for i in range(n + 1):
                    k.column(trim, F, mix(-h + 1, h - 1, i / n), 1.0, 4.4, top - 6, 0.85, 10)
            k.poly(m, F(-h, top - 6, 0), F(h, top - 6, 0), F(h, top, 0), F(-h, top, 0))
            k.box(gold, (2 * h + 3.6, 2.0, 3.0), (0, top - 5.6, 0.6), F)
            k.box(m, (2 * h + 1.2, 1.4, 1.4), (0, top - 1.0, 0), F)
        k.poly(trim, (x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1))

    wing(-100, 84, -56, 56, 38)
    for s in (-1, 1):
        wing(-70, 72, min(s * 56, s * 165), max(s * 56, s * 165), 30)
        wing(60, 92, s * 62 - 18, s * 62 + 18, 33)
    solid(k, m, -60, 30, -40, 40, 38, 46, trim)
    k.box(gold, (92, 1.6, 82), (-15, 43.6, 0))
    # The portico.
    F = facing(84, 0, 1, 0)
    for i in range(12):
        z = mix(-32, 32, i / 11) + (0 if i not in (5, 6) else (-1 if i == 5 else 1) * 0.8)
        k.column(trim, F, z, 12, 5, 30, 1.0, 14)
        k.box(base_, (3.0, 1.0, 3.0), (z, 5, 12), F)
    k.box(m, (70, 6.4, 15), (0, 30, 7), F)
    k.box(gold, (72, 2.2, 16.4), (0, 31.4, 7.2), F)
    for j in range(8):
        k.box(base_, (76, 5 - j * 0.62, 1.2), (0, 0, 15 + j * 1.2), F)
    k.box(base_, (76, 5, 15), (0, 0, 7.5), F)
    k.box(pane, (64, 22, 0.4), (0, 6, 0.6), F)
    seal = mat("cn_seal", 0xB3261C, 0.5)
    D = [(math.cos(TAU * i / 24), math.sin(TAU * i / 24)) for i in range(24)]
    k.poly(gold, *[F(c * 3.1, 35 + s * 3.1, 14.75) for c, s in D])
    k.poly(seal, *[F(c * 2.4, 35 + s * 2.4, 14.85) for c, s in D])
    k.pipe(trim, [(20, 46, 0), (20, 62, 0)], 0.3, 5)
    k.box(mat("cn_flag", 0xC8261E, 0.8), (6, 4, 0.08), (23.2, 57.5, 0))
    return k.node("great-hall-of-the-people", 10.0, 0.45, 8)


def national_museum():
    # Over the way: as long, its middle an open screen of tall square piers eleven bays wide, a gilded eave, a red banner's worth of sky behind. +x to the square ( west ).
    k = Kit()
    m, trim, pane, gold, base_ = stone("gh_cream", 0xDCCDA6), stone("gh_marble", 0xCFCBBE), glass(0x4E5A5C), mat("cn_cornice", 0xC9973A, 0.5, 0.35), stone("gh_granite", 0xB59A86)

    def wing(x0, x1, z0, z1, top, n0=6.5):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.box(base_, (2 * h, 3.6, 0.8), (0, 0, 0), F)
            n = max(1, round(2 * h / n0))
            k.facade(m, pane, F, -h, h, 3.6, top - 5, n, 3, (0.26, 0.12), 0.7)
            for i in range(n + 1):
                k.box(trim, (1.3, top - 8.6, 1.2), (mix(-h + 0.7, h - 0.7, i / n), 3.6, 0.3), F)
            k.poly(m, F(-h, top - 5, 0), F(h, top - 5, 0), F(h, top, 0), F(-h, top, 0))
            k.box(gold, (2 * h + 2.8, 1.5, 2.6), (0, top - 4.6, 0.5), F)
            k.box(m, (2 * h + 1, 1.2, 1.2), (0, top - 0.9, 0), F)
        k.poly(trim, (x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1))

    for s in (-1, 1):
        wing(-60, 92, min(s * 58, s * 164), max(s * 58, s * 164), 28)
        wing(66, 96, s * 52 - 12, s * 52 + 12, 33)
    wing(-98, 48, -58, 58, 34)
    solid(k, m, -70, 20, -44, 44, 34, 42.5, trim)
    k.box(gold, (92, 1.5, 90), (-25, 40, 0))
    # The screen across the court: two rows of paired square piers.
    F = facing(84, 0, 1, 0)
    for d in (0, -9):
        for i in range(12):
            for q in (-1.0, 1.0):
                k.box(trim, (1.5, 25.5, 1.7), (mix(-37, 37, i / 11) + q, 3.5, d), F)
    k.box(m, (80, 5.8, 13), (0, 29, -4.5), F)
    k.box(gold, (83, 1.9, 16), (0, 30.2, -4.5), F)
    k.box(m, (80, 1.4, 13.4), (0, 34.8, -4.5), F)
    k.box(base_, (84, 3.5, 24), (0, 0, -4), F)
    for j in range(6):
        k.box(base_, (84, 3.5 - j * 0.58, 1.1), (0, 0, 8.5 + j * 1.1), F)
    flag = mat("cn_flag", 0xC8261E, 0.8)
    for q in range(-4, 5):
        k.pipe(gold, [F(q * 2.6, 36, 1.4), F(q * 2.6, 41.5 - abs(q) * 0.35, 1.4)], 0.1, 4)
        k.box(flag, (2.2, 1.7, 0.06), (q * 2.6 + 0.9, 39.4 - abs(q) * 0.35, 1.4), F)
    return k.node("national-museum-of-china", 10.0, 0.45, 8)


def monument():
    # 1958: one shaft of granite 38 m high on two railed terraces, a carved panel round its foot, a little hipped roof of stone on top. +x to the north.
    k = Kit()
    m, w = stone("monument", 0xB9B2A4), stone("marble", 0xE3E0D6, 0.8)
    k.box(w, (57, 1.7, 50), (0, 0, 0))
    balustrade(k, w, 28, 24.5, 1.7, step=3.2, gaps=tuple((ax, az, 6) for ax, az in SIDES))
    k.box(w, (33, 1.6, 33), (0, 1.7, 0))
    balustrade(k, w, 16.2, 16.2, 3.3, step=3.0, gaps=tuple((ax, az, 5) for ax, az in SIDES))
    for ax, az in SIDES:
        for far, y0, h, wide in ((28.5 if ax else 25, 0, 1.7, 12), (16.5, 1.7, 1.6, 10)):
            F = facing(ax * far, az * far, ax, az)
            for j in range(5):
                k.box(w, (wide, h * (5 - j) / 5, 0.45), (0, y0, 0.22 + j * 0.45), F)
    for a, y0, y1 in ((6.6, 3.3, 4.2), (5.6, 4.2, 7.4), (6.3, 7.4, 8.0), (4.6, 8.0, 11.2), (5.2, 11.2, 11.8)):
        k.box(m if a not in (5.6,) else w, (2 * a, y1 - y0, 2 * a * 0.8), (0, y0, 0))
    k.box(m, (6.4, 22, 5.0), (0, 11.8, 0), None, 0.86)
    k.box(w, (0.12, 15, 2.3), (3.02, 14.6, 0))
    k.box(m, (7.2, 0.7, 5.9), (0, 33.6, 0))
    k.box(m, (5.8, 1.5, 4.6), (0, 34.3, 0))
    k.box(m, (7.4, 2.0, 6.0), (0, 35.8, 0), None, 0.45)
    k.box(m, (1.8, 0.5, 1.4), (0, 37.8, 0))
    return k.node("peoples-heroes-monument", 5.0, 0.42, 10)


def mausoleum():
    # 1977: a square of forty-four granite columns under two flat eaves of gold, on a red-brown terrace. 33.6 m. +x to the north, its front.
    k = Kit()
    m, gold, base_, pane = stone("mm_white", 0xDCD6C8), mat("cn_cornice", 0xC9973A, 0.5, 0.35), stone("mm_red", 0x8E4A3C), glass(0x4E5A5C)
    for i in range(2):
        a = 52 - i * 5
        k.box(base_, (2 * a, 2, 2 * a), (0, i * 2, 0))
        balustrade(k, m, a - 0.3, a - 0.3, 2 + i * 2, step=4, gaps=((1, 0, 12), (-1, 0, 12)))
    for ax, az in ((1, 0), (-1, 0)):
        F = facing(ax * 52, 0, ax, 0)
        for j in range(8):
            k.box(base_, (24, 4 - j * 0.5, 0.9), (0, 0, 0.4 + j * 0.9), F)
    solid(k, m, -30, 30, -30, 30, 4, 22)
    for ax, az in SIDES:
        F = facing(ax * 30, az * 30, ax, az)
        k.facade(m, pane, F, -26, 26, 5, 19, 9, 1, (0.3, 0.1), 0.6)
        for i in range(12):
            G = facing(ax * 37, az * 37, ax, az)
            k.box(m, (1.6, 16.5, 1.6), (mix(-37, 37, i / 11), 4, 0), G)
    k.box(m, (79, 1.4, 79), (0, 20.5, 0))
    k.box(gold, (82, 3.4, 82), (0, 21.6, 0))
    k.box(m, (80, 0.8, 80), (0, 25, 0))
    k.box(m, (56, 4.5, 56), (0, 25.8, 0))
    k.box(gold, (60, 2.8, 60), (0, 30, 0))
    k.box(m, (58, 0.8, 58), (0, 32.8, 0))
    return k.node("mausoleum-of-mao-zedong", 6.0, 0.45, 8)


def egg():
    # 2007: half a great ellipsoid in a lake, titanium drawn apart like curtains from a wedge of glass. 212 by 143 m, 46.3 m high. +x is its long way ( east ).
    k = Kit()
    ti, dark, pane, line = metal("titanium", 0xB9B3A6, 0.5, 0.3), metal("titanium_dark", 0x8E8A82, 0.5, 0.3), glass(0x6F8A94), metal("egg_line", 0xCFD4D4)
    A, B, H = 106, 71.5, 46.3
    w = lambda p: 3 + 58 * abs(math.cos(p)) ** 0.8  # noqa: E731

    def at(x, p, q=1.0):
        s = max(0.0, 1 - abs(x / A) ** 2.2) ** (1 / 2.2)
        c, u = math.cos(p), math.sin(p)
        return (x * q, H * s * abs(u) ** 0.92 * q, B * s * math.copysign(abs(c) ** 0.96, c) * q)

    N = 40
    for sg in (-1, 1):
        rows = []
        for i in range(27):
            t = i / 26
            rows.append([at(sg * mix(w(math.pi * j / N), A, math.sin(t * math.pi / 2) ** 0.9), math.pi * j / N) for j in range(N + 1)])
        k.grid(ti, rows, False, 60)
        for j in range(1, N):
            k.pipe(dark, [tuple(v * 1.0015 for v in rows[i][j]) for i in range(0, 27, 2)], 0.2, 3, caps=False)
        k.pipe(line, [at(sg * w(math.pi * j / N), math.pi * j / N, 1.004) for j in range(N + 1)], 0.9, 5)
    k.grid(pane, [[at(mix(-1, 1, i / 10) * w(math.pi * j / N), math.pi * j / N, 0.992) for j in range(N + 1)] for i in range(11)], False, 60)
    for i in range(1, 10):
        k.pipe(line, [at(mix(-1, 1, i / 10) * w(math.pi * j / N), math.pi * j / N, 0.996) for j in range(0, N + 1, 2)], 0.2, 3, caps=False)
    for j in range(1, N, 2):
        k.pipe(line, [at(mix(-1, 1, i / 4) * w(math.pi * j / N), math.pi * j / N, 0.996) for i in range(5)], 0.2, 3, caps=False)
    return k.node("beijing-egg", 14.0, 0.5, 8)


# ------------------------------------------------------------------ the new city

def strips(k, m, r, quad, nu, nv, lift=0.25, both=True):
    """Crossed diagonals over a four-cornered face ( a, b, c, d: along the foot, then back along the head )."""
    a, b, c, d = quad
    P = lambda u, v: tuple(mix(mix(a[i], b[i], u), mix(d[i], c[i], u), v) for i in range(3))  # noqa: E731
    for i in range(nu):
        for j in range(nv):
            u0, u1, v0, v1 = i / nu, (i + 1) / nu, j / nv, (j + 1) / nv
            p, q = (P(u0, v0), P(u1, v1)) if (i + j) % 2 == 0 else (P(u1, v0), P(u0, v1))
            k.pipe(m, [p, q], r, 3, caps=False)


def cctv():
    # 2012: two towers leaning in, joined by an L at the foot and an L in the sky that hangs over nothing. 234 m. ( +x north, +z east. )
    k = Kit()
    skin, line, dark = glass(0x6B757C), metal("cctv_line", 0x3E464C, 0.5, 0.4), glass(0x4C565E)
    low = {"A": (-64, -12, 32, 84), "B": (32, 84, -64, -12)}
    high = {"A": (-84, -32, 12, 64), "B": (12, 64, -84, -32)}
    at = lambda q, t: tuple(mix(a, b, t) for a, b in zip(low[q], high[q]))  # noqa: E731
    TOP = 234

    def quad(p, nu, nv, m=skin):
        k.poly(m, *p)
        strips(k, line, 0.42, p, nu, nv)

    roof = lambda x, z: 234 - 40 * (x + 84) / 148  # noqa: E731
    foot = lambda x, z: 46 - 6 * (x + 64) / 148  # noqa: E731
    # The towers, each a leaning prism from the ground to under the roof's slope.
    for q in "AB":
        for t0, t1, y0, y1 in ((0, 1, 0, None),):
            x0, x1, z0, z1 = at(q, 0)
            X0, X1, Z0, Z1 = at(q, 1)
            lo, hi = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], [(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)]
            for i in range(4):
                a, b, c, d = lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]
                quad(((a[0], 0, a[1]), (b[0], 0, b[1]), (c[0], roof(*c), c[1]), (d[0], roof(*d), d[1])), 6, 24)
    # The L in the sky.
    under = 162
    plan = [(-84, -84), (12, -84), (12, -32), (-32, -32), (-32, 12), (-84, 12)]
    big = [(-84, -84), (64, -84), (64, -32), (-32, -32), (-32, 64), (-84, 64)]
    k.poly(dark, *[(x, under, z) for x, z in reversed(plan)])
    for tri in ((0, 1, 2, 3), (0, 3, 4, 5)):
        k.poly(line, *[(big[i][0], roof(*big[i]) + 0.05, big[i][1]) for i in tri])
    for a, b, nu, nv in (((-84, -84), (14, -84), 11, 8), ((14, -32), (-32, -32), 5, 6), ((-32, -32), (-32, 14), 5, 7), ((-84, 14), (-84, -84), 11, 8)):
        quad(((a[0], under, a[1]), (b[0], under, b[1]), (b[0], roof(*b), b[1]), (a[0], roof(*a), a[1])), nu, nv)
    # The L at the foot.
    plan = [(84, 84), (-14, 84), (-14, 32), (32, 32), (32, -14), (84, -14)]
    for a, b, nu in (((84, 84), (-14, 84), 11), ((-14, 32), (32, 32), 5), ((32, 32), (32, -14), 5), ((84, -14), (84, 84), 11)):
        quad(((a[0], 0, a[1]), (b[0], 0, b[1]), (b[0], foot(*b), b[1]), (a[0], foot(*a), a[1])), nu, 5)
    for tri in ((0, 1, 2, 3), (0, 3, 4, 5)):
        k.poly(line, *[(plan[i][0], foot(*plan[i]), plan[i][1]) for i in tri])
    return k.node("cctv-headquarters", 24.0, 0.5, 8)


def citic():
    # 2018: 528 m, a soft square that draws in to a waist at two thirds and opens again to its head, like an old wine vessel; fine upright fins.
    k = Kit()
    skin, fin, dark = glass(0x7E93A0), metal("citic_fin", 0xBFC6C8, 0.4, 0.45), glass(0x4A5862)
    n = 64

    def half(y):
        t = y / 528
        return mix(39, 27, math.sin(min(1, t / 0.68) * math.pi / 2) ** 1.1) if t < 0.68 else mix(27, 34.5, ((t - 0.68) / 0.32) ** 1.6)

    def at(y, q=1.0):
        out = []
        for i in range(n):
            a = TAU * i / n
            c, s = math.cos(a), math.sin(a)
            r = half(y) * q / (abs(c) ** 7 + abs(s) ** 7) ** (1 / 7)
            out.append((c * r, s * r))
        return out

    ys = [0, 20] + list(range(48, 528, 24)) + [512]
    loft(k, skin, [(y, at(y)) for y in ys], 40)
    for i in range(0, n):
        a = TAU * i / n
        pts = [at(y, 1.006)[i] + (y,) for y in ys] + [at(528, 1.006)[i] + (528 - 9 * (1 - math.cos(4 * a)) * 0.5,)]
        k.pipe(fin, [(x, y, z) for x, z, y in pts], 0.5, 3, caps=False)
    for y in range(60, 512, 56):
        loft(k, dark, [(y, at(y, 1.003)), (y + 5, at(y + 5, 1.003))], 40)
    loft(k, dark, [(512, at(512)), (518, at(512, 0.9))], 40, True)
    for y in range(28, 512, 14):
        loft(k, fin, [(y, at(y, 1.002)), (y + 0.6, at(y + 0.6, 1.002))], 40)
    # The entrance: the skin lifted off the ground like a skirt.
    for ax, az in SIDES:
        F = facing(ax * 39.2, az * 39.2, ax, az)
        k.poly(dark, *[F(s, y, 0.4) for s, y in ((-26, 0), (26, 0), (20, 9), (10, 14), (0, 16), (-10, 14), (-20, 9))])
    return k.node("citic-tower", 20.0, 0.5, 8)


def birds_nest():
    # 2008: 333 by 297 m of grey steel beams, each running tangent to the hole in the roof, over its edge and down to the ground, the red bowl behind. ( +x north. )
    k = Kit()
    steel, red, skin, seat = metal("nest_steel", 0xB9BCBB, 0.5, 0.35), stone("nest_red", 0xA02B22, 0.7), stone("nest_membrane", 0xD8D9D4, 0.6), stone("nest_seat", 0xB4483A)
    rnd = random.Random(8)
    A, B, oa, ob = 162, 136, 93, 64
    H = lambda t: 55 - 13 * math.cos(2 * t)  # noqa: E731

    def shell(t, v):
        """v 0 at the ground to 1 at the rim."""
        q = 0.9 + 0.1 * math.sin(v * math.pi / 2)
        return (A * q * math.cos(t), H(t) * v, B * q * math.sin(t))

    def roof(x, z):
        t = math.atan2(z / B, x / A)
        r = math.hypot(x / A, z / B)
        i = math.hypot(oa / A * math.cos(t), ob / B * math.sin(t))
        q = max(0.0, min(1.0, (r - i) / max(1e-6, 1 - i)))
        return (x, mix(H(t) * 0.86, H(t), q ** 0.7), z)

    # Behind: the bowl, the roof's skin between the beams.
    n = 72
    k.grid(red, [[(A * q * math.cos(TAU * i / n), y if y < 40 else H(TAU * i / n) - 9, B * q * math.sin(TAU * i / n)) for i in range(n)] for q, y in ((0.8, 0), (0.86, 44))], True, 60)
    k.grid(seat, [[(A * q * math.cos(TAU * i / n), (H(TAU * i / n) - 14) * h, B * q * math.sin(TAU * i / n)) for i in range(n)] for q, h in ((0.86, 1), (0.36, 0.05))], True, 60)
    k.poly(mat("cn_pitch", 0x4E7A3C, 0.95), *[(A * 0.36 * math.cos(TAU * i / 40), 1.8, B * 0.36 * math.sin(TAU * i / 40)) for i in range(40)])
    rows = []
    for q in (1.0, 0.66, 0.33, 0.0):
        row = []
        for i in range(n):
            t = TAU * i / n
            x, z = mix(oa, A * 0.985, q) * math.cos(t), mix(ob, B * 0.985, q) * math.sin(t)
            p = roof(x, z)
            row.append((p[0], p[1] - 1.6, p[2]))
        rows.append(row)
    k.grid(skin, rows, True, 60)

    def beam(pts, w):
        k.pipe(steel, pts, w, 4, caps=False)

    # Each main beam: tangent to the hole, out both ways to the rim, and down.
    for i in range(60):
        t = TAU * i / 60
        x, z, dx, dz = oa * math.cos(t), ob * math.sin(t), -oa * math.sin(t), ob * math.cos(t)
        for sg in (-1, 1):
            lo, hi = 0.0, 6.0
            for _ in range(24):
                m = (lo + hi) / 2
                if math.hypot((x + sg * dx * m) / A, (z + sg * dz * m) / B) < 1:
                    lo = m
                else:
                    hi = m
            pts = [roof(x + sg * dx * lo * f, z + sg * dz * lo * f) for f in (0, 0.33, 0.66, 1)]
            t1 = math.atan2((z + sg * dz * lo) / B, (x + sg * dx * lo) / A)
            pts += [shell(t1 + sg * f * 0.17, 1 - f) for f in (0.33, 0.66, 1.0)]
            beam(pts, 1.05)
    # The rest, every way, over the outside and the roof's edge.
    for _ in range(170):
        t, s = rnd.random() * TAU, rnd.choice((-1, 1)) * rnd.uniform(0.02, 0.42)
        v0, v1 = rnd.choice(((0, 1), (0, 1), (0.2, 1), (0, 0.8)))
        beam([shell(t + s * f, mix(v0, v1, f)) for f in (0, 0.34, 0.67, 1)], 0.75)
    for _ in range(60):
        t, s = rnd.random() * TAU, rnd.choice((-1, 1)) * rnd.uniform(0.15, 0.5)
        a = roof(A * math.cos(t), B * math.sin(t))
        q = rnd.uniform(0.0, 0.5)
        b = roof(mix(oa, A, q) * math.cos(t + s), mix(ob, B, q) * math.sin(t + s))
        beam([a, roof((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), b], 0.75)
    for q, w in ((0, 1.3), (1, 1.3)):
        beam([roof(mix(oa, A, q) * math.cos(TAU * i / 60), mix(ob, B, q) * math.sin(TAU * i / 60)) for i in range(61)], w)
    return k.node("birds-nest", 24.0, 0.5, 6)


def cells(rnd, w, h, n):
    """Bubbles: n cells of a sheet w by h, by the nearest of n points ( their corners )."""
    nx = max(1, round(math.sqrt(n * w / h)))
    ny = max(1, round(n / nx))
    pts = [((i + 0.5 + rnd.uniform(-0.42, 0.42)) * w / nx, (j + 0.5 + rnd.uniform(-0.42, 0.42)) * h / ny) for i in range(nx) for j in range(ny)]
    far = 3.2 * max(w / nx, h / ny)
    for px, py in pts:
        poly = [(0, 0), (w, 0), (w, h), (0, h)]
        for qx, qy in pts:
            if (qx, qy) == (px, py) or math.hypot(qx - px, qy - py) > far:
                continue
            mx, my, dx, dy = (px + qx) / 2, (py + qy) / 2, qx - px, qy - py
            out = []
            for a, b in zip(poly, poly[1:] + poly[:1]):
                fa, fb = (a[0] - mx) * dx + (a[1] - my) * dy, (b[0] - mx) * dx + (b[1] - my) * dy
                if fa <= 0:
                    out.append(a)
                if (fa < 0) != (fb < 0) and fa != fb:
                    t = fa / (fa - fb)
                    out.append((mix(a[0], b[0], t), mix(a[1], b[1], t)))
            poly = out
            if len(poly) < 3:
                break
        if len(poly) >= 3:
            yield poly


def water_cube():
    # 2008: a box 177 m square and 31 high all of bubbles: pillows of clear blue film in a frame like foam.
    k = Kit()
    film, frame = mat("cube_film", 0x7C9FC9, 0.24, 0.1), mat("cube_frame", 0xA9C0DC, 0.4, 0.2)
    rnd = random.Random(5)
    a, H = 88.5, 31

    def sheet(at, w, h, n, puff):
        for poly in cells(rnd, w, h, n):
            cx, cy = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)
            r = min(math.hypot(x - cx, y - cy) for x, y in poly)
            q = max(0.5, 1 - 0.42 / max(0.6, r))
            ring = [(mix(cx, x, q), mix(cy, y, q)) for x, y in poly]
            mid = [(mix(cx, x, q * 0.62), mix(cy, y, q * 0.62)) for x, y in poly]
            k.grid(frame, [[at(x, y, 0) for x, y in poly], [at(x, y, 0.1) for x, y in ring]], True, 10)
            d = min(puff, r * 0.35)
            k.grid(film, [[at(x, y, 0.1) for x, y in ring], [at(x, y, d * 0.75) for x, y in mid], [at(cx, cy, d)] * len(poly)], True, 70)

    for ax, az in SIDES:
        F = facing(ax * a, az * a, ax, az)
        sheet(lambda s, y, d, F=F: F(s - a, y, d), 2 * a, H, 92, 2.0)
    sheet(lambda x, z, d: (x - a, H + d, a - z), 2 * a, 2 * a, 210, 1.8)
    return k.node("water-cube", 12.0, 0.5, 6)


def galaxy():
    # 2012: four great pebbles of white bands, one flowing into the next by bridges. 60 m.
    k = Kit()
    white, pane = mat("galaxy_white", 0xE9EBEA, 0.35, 0.15), glass(0x55646E)
    floor = 4.0
    pods = [(-26, -78, 37, 34, 13), (26, -28, 38, 36, 15), (-26, 26, 38, 37, 15), (24, 80, 38, 34, 13)]

    def ring(p, i, q=1.0):
        x, z, a, b, n = p
        t = i / n
        s = math.sqrt(max(0.03, 1 - (max(0, t - 0.18) / 0.86) ** 2.3)) * (0.94 + 0.06 * min(1, t * 5)) * q
        return [(x + math.cos(TAU * j / 40) * a * s * (1 + 0.05 * math.sin(3 * TAU * j / 40 + i * 0.12)), z + math.sin(TAU * j / 40) * b * s * (1 + 0.05 * math.cos(2 * TAU * j / 40 + i * 0.1))) for j in range(40)]

    for p in pods:
        for i in range(p[4]):
            y = i * floor
            loft(k, pane, [(y, ring(p, i, 0.965)), (y + floor, ring(p, i, 0.965))], 50)
            y += 2.5
            R, r = ring(p, i), ring(p, i, 0.93)
            k.grid(white, [[(x, h, z) for x, z in q] for q, h in ((r, y), (R, y), (R, y + 1.5), (r, y + 1.55))], True, 30)
        k.poly(white, *[(x, p[4] * floor, z) for x, z in ring(p, p[4] - 1, 0.95)])
    for p, q in zip(pods, pods[1:]):
        for i in (2, 3, 6, 7):
            y = i * floor
            d = math.hypot(q[0] - p[0], q[1] - p[1])
            u = ((q[0] - p[0]) / d, (q[1] - p[1]) / d)
            v = (-u[1], u[0])
            for m, w, y0, y1 in ((white, 7.2, y + 2.5, y + 4.0), (pane, 6.6, y, y + 2.5)):
                rows = []
                for t in (0.3, 0.4, 0.5, 0.6, 0.7):
                    c = (mix(p[0], q[0], t), mix(p[1], q[1], t))
                    f = w * (1 + 1.6 * abs(t - 0.5) * 2)
                    rows.append([(c[0] + v[0] * f, y0, c[1] + v[1] * f), (c[0] + v[0] * f, y1, c[1] + v[1] * f), (c[0] - v[0] * f, y1, c[1] - v[1] * f), (c[0] - v[0] * f, y0, c[1] - v[1] * f)])
                k.grid(m, rows, True, 30)
    return k.node("galaxy-soho", 10.0, 0.5, 8)


def station():
    # 1959: a hall with a shell roof and great windows between two clock towers under double yellow eaves, long wings with a pavilion at each end. +x is the front ( north ).
    k = Kit()
    P = paints()
    m, trim, pane = stone("bs_cream", 0xE0D3B2), stone("bs_white", 0xEFE9DA), glass(0x55646A)

    def body(x0, x1, z0, z1, top, n=4.5, f=4.2):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.facade(m, pane, F, -h, h, 0.8, top - 1.6, max(1, round(2 * h / n)), max(1, round((top - 2.4) / f)), (0.24, 0.16), 0.5)
            k.box(trim, (2 * h + 1.6, 0.9, 1.6), (0, top - 1.4, 0.2), F)
            k.box(P["tile"], (2 * h + 1.2, 0.6, 1.2), (0, top - 0.5, 0.2), F)
        k.poly(trim, (x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1))

    body(-40, 26, -112, 112, 14)
    body(-18, 32, -24, 24, 24)
    # The front hall: three tall windows under a shallow shell.
    F = facing(38, 0, 1, 0)
    k.box(m, (46, 26, 12), (0, 0, -6), F)
    for s in (-14, 0, 14):
        k.box(pane, (11.5, 17, 0.3), (s, 6, 0.05), F)
        for j in range(1, 5):
            k.box(trim, (0.3, 17, 0.3), (s - 5.75 + j * 2.3, 6, 0.2), F)
        for j in range(1, 4):
            k.box(trim, (11.5, 0.3, 0.3), (s, 6 + j * 4.2, 0.2), F)
    n = 14
    k.grid(trim, [[F(mix(-25, 25, i / n), 26 + 6.5 * math.sin(math.pi * i / n), d) for i in range(n + 1)] for d in (1.5, -44)], angle=40)
    k.poly(pane, *[F(mix(-25, 25, i / n), 26 + 6.5 * math.sin(math.pi * i / n), 0.6) for i in range(n + 1)])
    k.box(trim, (50, 1.0, 7), (0, 5, 3), F)
    white, black = stone("clock", 0xF1EFE6, 0.5), mat("cn_black", 0x17181A, 0.6)
    for s in (-1, 1):
        x, z = 32, s * 31
        body(x - 6.5, x + 6.5, z - 6.5, z + 6.5, 29, 4.2, 4.4)
        for ax, az in SIDES:
            G = facing(x + ax * 6.9, z + az * 6.9, ax, az)
            D = [(math.cos(TAU * i / 20), math.sin(TAU * i / 20)) for i in range(20)]
            k.poly(trim, *[G(c * 2.6, 24.4 + q * 2.6, 0.1) for c, q in D])
            k.poly(white, *[G(c * 2.2, 24.4 + q * 2.2, 0.2) for c, q in D])
            for t, r in ((1.9, 1.8), (0.4, 1.2)):
                k.pipe(black, [G(0, 24.4, 0.3), G(math.cos(t) * r, 24.4 + math.sin(t) * r, 0.3)], 0.13, 4)
        hall(k, P["red"], P["white"], P["dark"], 5, 5, 29, 32, 3, 3, (x, z), 0.25, (), P["red"])
        skirt(k, P["tile"], P["green"], 7.4, 7.4, 3.8, 3.8, 32.4, 34.4, (x, z), 0.8, 1.0, 4, 1.4, 0.4)
        hall(k, P["red"], P["white"], P["dark"], 3.6, 3.6, 34.2, 36, 3, 3, (x, z), 0.2, (), P["red"], False)
        skirt(k, P["tile"], P["green"], 6, 6, 0.4, 0.4, 36.4, 41.4, (x, z), 0.8, 1.0, 5, 1.3, 0.4)
        k.turned(P["gold"], [(0.6, 41), (0.9, 41.8), (0.3, 42.4), (0.05, 43.4)], 10, (x, 0, z))
        q = s * 104
        hall(k, P["red"], P["white"], P["dark"], 6, 7, 14, 17.6, 3, 3, (14, q), 0.25, (), P["red"])
        hipgable(k, P, 9, 10, 18, 5.6, (14, q))
    return k.node("beijing-railway-station", 6.0, 0.45, 8)


NAMES = {"supreme_harmony": "hall-of-supreme-harmony", "shenwumen": "gate-of-divine-might", "corner_tower": "palace-corner-tower", "side_gate": "palace-side-gate", "arrow_tower": "zhengyangmen-arrow-tower", "drum_tower": "beijing-drum-tower", "bell_tower": "beijing-bell-tower",
         "great_hall": "great-hall-of-the-people", "national_museum": "national-museum-of-china", "monument": "peoples-heroes-monument", "mausoleum": "mausoleum-of-mao-zedong", "egg": "beijing-egg", "cctv": "cctv-headquarters", "citic": "citic-tower",
         "galaxy": "galaxy-soho", "station": "beijing-railway-station"}
BUILD = {NAMES.get(f.__name__, f.__name__.replace("_", "-")): f for f in (tiananmen, meridian_gate, supreme_harmony, shenwumen, corner_tower, palace_wall, palace_wall_short, side_gate, zhengyangmen, arrow_tower, drum_tower, bell_tower, hall_of_prayer, white_dagoba, great_hall, national_museum, monument, mausoleum, egg, cctv, citic, birds_nest, water_cube, galaxy, station)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
