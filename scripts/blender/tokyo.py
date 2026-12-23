"""Tokyo's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/tokyo.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, ease, mix, table  # noqa: E402
from vancouver import block, glass, oblong, wall  # noqa: E402

SIDES = ((1, 0), (0, 1), (-1, 0), (0, -1))


def facing(x, z, ax, az, y=0.0):
    """The frame of a wall whose middle is at ( x, z ), facing ( ax, az )."""
    return Frame((x, y, z), (-az, ax), (ax, az))


# ------------------------------------------------------------------ temple roofs and what's under them

def ring(a, b, n, m):
    """Points round a rectangle of half sizes a ( x ) and b ( z ): n along each x side, m along each z side;
    with each how near a corner it is ( 0 to 1 ) and whether it's on a rib."""
    out = []
    for (x0, z0), (x1, z1), c in (((a, -b), (a, b), m), ((a, b), (-a, b), n), ((-a, b), (-a, -b), m), ((-a, -b), (a, -b), n)):
        for i in range(c):
            t = i / c
            out.append((mix(x0, x1, t), mix(z0, z1, t), abs(2 * t - 1), i % 2))
    return out


def skirt(k, tile, under, a, b, a1, b1, y0, y1, at=(0, 0), lift=1.0, rib=0.9, rows=6, curve=1.55, thick=0.45, raised=0.13):
    """A roof sloping in on four sides from its eaves ( half sizes a, b, at y0 ) to ( a1, b1, at y1 ): gentle at the
    eaves and steep at the top, its corners turned up, a round tile over every other line, the boards under it."""
    n, m = (2 * max(3, round(q / rib)) for q in (a, b))
    out, low, inner = [], [], []
    for r in range(rows + 1):
        t = r / rows
        row = []
        for (x, z, near, up), (x2, z2, _, _) in zip(ring(a, b, n, m), ring(a1, b1, n, m)):
            y = mix(y0, y1, t ** curve) + lift * near ** 5 * (1 - t) ** 2 + (raised if up else 0)
            row.append((at[0] + mix(x, x2, t), y, at[1] + mix(z, z2, t)))
        out.append(row)
    k.grid(tile, out, True, 55)
    for q, drop in ((1.0, thick), (0.55, thick * 0.6)):
        low.append([(at[0] + mix(x2, x, q), y0 - drop + lift * near ** 5 * q, at[1] + mix(z2, z, q)) for (x, z, near, _), (x2, z2, _, _) in zip(ring(a, b, 12, 12), ring(a1, b1, 12, 12))])
    edge = [(at[0] + x, y0 + lift * near ** 5 + 0.02, at[1] + z) for x, z, near, _ in ring(a, b, 12, 12)]
    k.grid(under, [edge, low[0], low[1]], True, 20)
    # The ridges down its four corners.
    for sx in (-1, 1):
        for sz in (-1, 1):
            pts = [(at[0] + sx * mix(a, a1, t), mix(y0, y1, t ** curve) + lift * (1 - t) ** 2 + 0.22, at[1] + sz * mix(b, b1, t)) for t in (0, 0.12, 0.3, 0.55, 0.8, 1)]
            k.pipe(tile, pts, max(0.18, rib * 0.26), 5)


def gabled(k, tile, side, trim, a1, b1, y1, rise, at=(0, 0), rib=0.9, rows=5, over=1.0, gold=None):
    """The top of a hip-and-gable roof: two slopes from ( +-a1, y1 ) up to a ridge along z, a gable at either end with its
    white wall and carved boards, a heavy ridge with a tail turned up at each end."""
    n = 2 * max(4, round((b1 + over) / rib))
    z0, z1 = -(b1 + over), b1 + over
    for sx in (-1, 1):
        out = []
        for r in range(rows + 1):
            t = r / rows
            out.append([(at[0] + sx * a1 * (1 - t), y1 + rise * t ** 1.25 + (0.13 if i % 2 else 0), at[1] + mix(z0, z1, i / n)) for i in range(n + 1)])
        k.grid(tile, out, False, 55)
    for sz in (-1, 1):
        z = at[1] + sz * b1
        prof = [(a1 * (1 - t), y1 + rise * t ** 1.25 - 0.1) for t in (0, 0.25, 0.5, 0.75, 1)]
        pts = [(at[0] + x, y, z) for x, y in prof] + [(at[0] - x, y, z) for x, y in prof[-2::-1]]
        k.poly(side, *pts)
        for sx in (-1, 1):
            k.grid(trim, [[(at[0] + sx * x, y - d, z + sz * o) for x, y in prof] for d, o in ((0.75, over - 0.1), (0.0, over), (0.0, over - 0.35))], False, 20)
        if gold:
            k.ball(gold, min(0.7, rise * 0.12), (at[0], y1 + rise * 0.62, z + sz * (over + 0.05)), (1, 1.2, 0.3), 8, 6)
    y = y1 + rise
    h = max(0.5, rise * 0.13)
    k.box(tile, (h * 0.9, h, z1 - z0), (at[0], y - 0.1, at[1]))
    k.box(trim if gold is None else tile, (h * 1.15, h * 0.2, z1 - z0 + 0.2), (at[0], y + h - 0.12, at[1]))
    for sz in (-1, 1):
        k.pipe(gold or tile, [(at[0], y - 0.1, at[1] + sz * (z1 - 0.2)), (at[0], y + h * 1.3, at[1] + sz * (z1 + 0.1)), (at[0], y + h * 2.1, at[1] + sz * (z1 - h * 0.5))], h * 0.42, 6, h * 0.12)


def hall(k, red, white, dark, a, b, y0, y1, nx, nz, at=(0, 0), r=0.3, open_=(), lattice=None, band=True):
    """A timber storey: round posts, a beam along their tops, white plaster or doors between. open_: the ( side, bay )s left open."""
    for s, (ax, az) in enumerate(SIDES):
        half, far, n = (b, a, nz) if ax else (a, b, nx)
        F = facing(at[0] + ax * far, at[1] + az * far, ax, az, 0)
        for i in range(n + 1):
            k.pipe(red, [F(mix(-half, half, i / n), y0, 0), F(mix(-half, half, i / n), y1, 0)], r, 8)
        for i in range(n):
            if (s, i) in open_ or (s, None) in open_:
                continue
            p, q = mix(-half, half, i / n) + r * 0.7, mix(-half, half, (i + 1) / n) - r * 0.7
            top = y0 + (y1 - y0) * 0.78
            if lattice and (i + s) % 2 == 0 or nz < 4 and lattice:
                k.poly(dark, F(p, y0, -0.25), F(q, y0, -0.25), F(q, top, -0.25), F(p, top, -0.25))
                for j in range(1, 6):
                    k.box(lattice, (0.09, top - y0, 0.09), (mix(p, q, j / 6), y0, -0.18), F)
                for j in range(1, 4):
                    k.box(lattice, (q - p, 0.1, 0.09), ((p + q) / 2, mix(y0, top, j / 4), -0.18), F)
            else:
                k.poly(white, F(p, y0, -0.12), F(q, y0, -0.12), F(q, top, -0.12), F(p, top, -0.12))
            k.poly(white, F(p, top, -0.12), F(q, top, -0.12), F(q, y1, -0.12), F(p, y1, -0.12))
        if band:
            for y, h in ((y0 + (y1 - y0) * 0.78, 0.32), (y1 - 0.42, 0.42)):
                k.box(red, (2 * half + r * 2.4, h, r * 1.5), (0, y, 0.02), F)


def brackets(k, red, white, a, b, y, at=(0, 0), step=2.2, out=1.3, high=1.3):
    """The nested brackets that carry the eaves out, one over each post and one between."""
    for ax, az in SIDES:
        half, far = (b, a) if ax else (a, b)
        F = facing(at[0] + ax * far, at[1] + az * far, ax, az, 0)
        n = max(2, round(2 * half / step))
        k.poly(white, F(-half, y), F(half, y), F(half, y + high), F(-half, y + high))
        for i in range(n + 1):
            s = mix(-half, half, i / n)
            for j in range(3):
                q = (j + 1) / 3
                k.box(red, (0.5 + q * step * 0.34, high * 0.24, out * q + 0.2), (s, y + high * (j / 3 + 0.04), (out * q + 0.2) / 2), F)
        k.box(red, (2 * half + 2 * out, 0.26, 0.26), (0, y + high - 0.26, out), F)


def lantern(k, at, r, tall, paper=0xD83A22):
    """A great paper lantern: ribbed, a black and gilded hoop at top and foot."""
    p = mat("tk_lantern", paper, 0.7, 0, paper, 0.25)
    black = mat("tk_lacquer", 0x17140F, 0.4)
    gold = mat("tk_gold", 0xD8B04A, 0.35, 0.7)
    x, y, z = at
    prof = []
    for i in range(15):
        t = i / 14
        prof.append((r * (0.74 + 0.26 * math.sin(math.pi * t) ** 0.6) * (1.0 if i % 2 else 0.975), y + tall * (0.08 + 0.84 * t)))
    k.turned(p, prof, 18, (x, 0, z), angle=60)
    for t0, t1 in ((0.0, 0.09), (0.91, 1.0)):
        k.turned(black, [(r * 0.55, y + tall * t0), (r * 0.76, y + tall * t0), (r * 0.76, y + tall * t1), (r * 0.55, y + tall * t1)], 18, (x, 0, z))
    k.turned(gold, [(r * 0.78, y + tall * 0.035), (r * 0.78, y + tall * 0.055)], 18, (x, 0, z))
    # (Two big black strokes down it, front and back.)
    for s in (-1, 1):
        for dz, y0, y1, w in ((0, 0.2, 0.8, 0.1), (-0.24, 0.58, 0.68, 0.05), (0.24, 0.58, 0.68, 0.05), (-0.2, 0.28, 0.42, 0.05), (0.2, 0.28, 0.42, 0.05), (0, 0.7, 0.75, 0.32), (0, 0.46, 0.51, 0.28)):
            q = math.sqrt(max(0.05, 1 - dz * dz)) * r * 1.012
            k.box(black, (0.05, tall * (y1 - y0), 2 * w * r), (x + s * q, y + tall * y0, z + dz * r))


def paper(k, at, r, tall):
    """A little white lantern."""
    m = mat("tk_paper", 0xF0E6D0, 0.7, 0, 0xF0E6D0, 0.3)
    k.turned(m, [(r * 0.6, 0), (r, tall * 0.25), (r, tall * 0.75), (r * 0.6, tall)], 10, at)


VERMILION, PLASTER, TILE = 0xB8321E, 0xEFE8DA, 0x5B6166


def temple_paint():
    return (mat("tk_vermilion", VERMILION, 0.65), mat("tk_plaster", PLASTER, 0.9), mat("tk_dark", 0x2A1C16, 0.85), mat("tk_tile", TILE, 0.6, 0.15), mat("tk_gold", 0xD8B04A, 0.35, 0.7), mat("tk_stone", 0xB9B4A9, 0.95))


def sensoji():
    # Asakusa's great hall: one enormous grey titanium roof, taller than what's under it, on vermilion posts, stairs up its
    # front ( +x, south ) and a red lantern over them.
    k = Kit()
    red, white, dark, tile, gold, stone = temple_paint()
    a, b = 16.5, 17.5
    k.box(stone, (2 * a + 5, 2.6, 2 * b + 5), (0, 0, 0))
    k.box(red, (2 * a + 5.2, 0.25, 2 * b + 5.2), (0, 2.6, 0))
    for i in range(9):
        k.box(stone, (0.62, 2.7 - i * 0.3, 17), (a + 2.5 + 0.31 + i * 0.6, 0, 0))
    hall(k, red, white, dark, a, b, 2.8, 9.6, 7, 7, r=0.42, open_=((0, 2), (0, 3), (0, 4)), lattice=red)
    # (The front porch stands two bays out under its own bit of roof.)
    k.poly(dark, (a - 6, 2.9, -8), (a - 6, 2.9, 8), (a - 6, 9.4, 8), (a - 6, 9.4, -8))
    brackets(k, red, white, a, b, 9.6, step=2.4, out=2.0, high=1.7)
    for z in (-7.6, -2.5, 2.5, 7.6):
        k.pipe(red, [(a + 5.2, 0.3, z), (a + 5.2, 9.4, z)], 0.36, 8)
    k.box(red, (0.5, 0.6, 16), (a + 5.2, 9.2, 0))
    k.box(red, (6, 0.4, 16.4), (a + 3, 9.9, 0))
    for sz in (-1, 1):
        k.pipe(gold, [(a + 5.2, 9.5, sz * 8.2), (a + 5.2, 9.5, sz * 8.9)], 0.22, 6)
    skirt(k, tile, red, a + 5.2, b + 5.2, 11.5, 13.2, 11.0, 18.0, lift=1.7, rib=1.0, rows=7, thick=0.6)
    gabled(k, tile, white, red, 11.5, 13.2, 18.0, 10.4, rib=1.0, rows=6, over=1.6, gold=gold)
    skirt(k, tile, red, 4.4, 9.4, 1.6, 8.6, 10.5, 12.4, at=(a + 5.0, 0), lift=0.7, rib=0.9, rows=3, thick=0.4)
    lantern(k, (a + 3.4, 5.1, 0), 1.9, 4.2)
    for z in (-6, 6):
        lantern(k, (a + 3.4, 6.4, z), 0.8, 2.4)
    # The railing round the platform.
    for ax, az in SIDES[1:]:
        half, far = (b + 2.4, a + 2.4) if ax else (a + 2.4, b + 2.4)
        F = facing(ax * far, az * far, ax, az)
        for y in (3.3, 3.75):
            k.box(red, (2 * half, 0.13, 0.13), (0, y, 0), F)
        for i in range(13):
            k.box(red, (0.18, 1.2, 0.18), (mix(-half, half, i / 12), 2.8, 0), F)
    return k.node("sensoji", 7.0, 0.42, 14)


def sensoji_pagoda():
    # Five storeys, each roof a little smaller than the one below, on a white base; a tall bronze finial of nine rings.
    k = Kit()
    red, white, dark, tile, gold, stone = temple_paint()
    base = mat("tk_base", 0xD9D3C6, 0.9)
    k.box(base, (17.4, 5.0, 17.4), (0, 0, 0))
    for ax, az in SIDES:
        F = facing(ax * 8.7, az * 8.7, ax, az)
        for i in range(6):
            k.box(stone, (0.5, 4.8, 0.3), (mix(-8.2, 8.2, i / 5), 0, 0.05), F)
    k.box(red, (17.8, 0.3, 17.8), (0, 5.0, 0))
    y = 5.3
    for i in range(5):
        a = 4.7 - i * 0.36
        h = 3.2 - i * 0.12
        if i:
            for ax, az in SIDES:
                F = facing(ax * (a + 1.0), az * (a + 1.0), ax, az)
                k.box(red, (2 * a + 2.2, 0.16, 0.16), (0, y + 0.95, 0), F)
                k.box(red, (2 * a + 2.2, 0.14, 0.14), (0, y + 0.5, 0), F)
                for j in range(7):
                    k.box(red, (0.14, 1.0, 0.14), (mix(-a - 1, a + 1, j / 6), y, 0), F)
            k.box(red, (2 * a + 2.4, 0.2, 2 * a + 2.4), (0, y - 0.12, 0))
        hall(k, red, white, dark, a, a, y, y + h, 3, 3, r=0.24, lattice=red)
        brackets(k, red, white, a, a, y + h, step=1.6, out=1.7, high=1.25)
        skirt(k, tile, red, a + 3.7, a + 3.7, a - 1.0 if i < 4 else 0.4, a - 1.0 if i < 4 else 0.4, y + h + 1.1, y + h + (3.1 if i < 4 else 5.0), lift=1.0, rib=0.75, rows=5, thick=0.36)
        y += h + 3.0
    y += 1.7
    k.box(gold, (1.5, 0.8, 1.5), (0, y, 0), taper=0.8)
    k.pipe(gold, [(0, y, 0), (0, 53.3, 0)], 0.16, 6, 0.05)
    for i in range(9):
        r = 1.05 - i * 0.055
        k.turned(gold, [(r - 0.1, y + 1.7 + i * 0.72), (r, y + 1.78 + i * 0.72), (r, y + 1.95 + i * 0.72), (r - 0.1, y + 2.02 + i * 0.72)], 12)
    k.ball(gold, 0.42, (0, 52.6, 0), (1, 1.2, 1), 8, 6)
    return k.node("sensoji-pagoda", 5.0, 0.42, 12)


def gate(k, a, b, floor1, bays, open_mid, upper, eave, top, paint, r=0.5, roof2=True, lift=1.3, ribs=0.95):
    """A temple's great gate, its way through along x: the posts and what's between them, a skirt of roof, a storey with a
    railing round it, and the big roof on top."""
    red, white, dark, tile, gold, stone = paint
    k.box(stone, (2 * a + 3.0, 0.5, 2 * b + 3.0), (0, 0, 0))
    hall(k, red, white, dark, a, b, 0.5, floor1, 2, bays, r=r, open_=[(s, i) for s in (0, 2) for i in open_mid], lattice=red)
    for i in range(1, bays):
        k.pipe(red, [(0, 0.5, mix(-b, b, i / bays)), (0, floor1, mix(-b, b, i / bays))], r, 8)
    k.box(red, (2 * a, 0.3, 2 * b), (0, floor1 - 0.3, 0))
    brackets(k, red, white, a, b, floor1, step=2.0, out=1.5, high=1.2)
    y = floor1 + 1.2
    if roof2:
        skirt(k, tile, red, a + 3.4, b + 3.4, a - 0.6, b - 0.6, y, y + 2.1, lift=0.9, rib=ribs, rows=4, thick=0.4)
        y += 1.7
        q = 1.6
        k.box(red, (2 * a + 1.8, 0.25, 2 * b + 1.8), (0, y, 0))
        for ax, az in SIDES:
            half, far = (b + 0.8, a + 0.8) if ax else (a + 0.8, b + 0.8)
            F = facing(ax * far, az * far, ax, az)
            for h in (0.55, 1.05):
                k.box(red, (2 * half, 0.13, 0.13), (0, y + h, 0), F)
            for j in range(13):
                k.box(red, (0.14, 1.2, 0.14), (mix(-half, half, j / 12), y, 0), F)
        hall(k, red, white, dark, a - q * 0.4, b - q * 0.4, y + 0.2, upper, 2, bays, r=r * 0.8, lattice=red)
        brackets(k, red, white, a - q * 0.4, b - q * 0.4, upper, step=2.0, out=1.7, high=1.4)
    skirt(k, tile, red, a + 4.0, b + 4.0, a * 0.62, b * 0.86, eave, mix(eave, top, 0.45), lift=lift, rib=ribs, rows=5, thick=0.5)
    gabled(k, tile, white, red, a * 0.62, b * 0.86, mix(eave, top, 0.45), (top - eave) * 0.5, rib=ribs, rows=4, over=1.1, gold=gold)


def hozomon():
    # Sensō-ji's treasure house gate: two storeys of vermilion, three lanterns in its three ways through.
    k = Kit()
    paint = temple_paint()
    gate(k, 4.2, 10.6, 6.6, 5, (1, 2, 3), 12.6, 13.9, 21.6, paint, r=0.44)
    lantern(k, (3.2, 2.6, 0), 1.35, 3.6)
    for z in (-4.24, 4.24):
        lantern(k, (3.2, 3.2, z), 0.62, 2.5, 0x1B1712)
    return k.node("hozomon", 6.0, 0.42, 14)


def kaminarimon():
    # The Thunder Gate on the street: one storey, green tiles, a god either side behind wire, and the huge red lantern.
    k = Kit()
    red, white, dark, _, gold, stone = temple_paint()
    tile = mat("tk_tile_grey", 0x565E62, 0.55, 0.15)
    a, b = 2.6, 5.7
    k.box(stone, (2 * a + 2.6, 0.3, 2 * b + 2.6), (0, 0, 0))
    hall(k, red, white, dark, a, b, 0.3, 5.4, 2, 3, r=0.33, open_=((0, 1), (2, 1)), lattice=None)
    for s in (-1, 1):
        # The two gods, green and red, in the dark either side.
        z = s * 3.9
        for sx in (-1, 1):
            k.box(dark, (0.1, 3.2, 2.7), (sx * (a - 0.02), 0.9, z))
            k.box(red, (0.2, 0.6, 3.2), (sx * a, 0.3, z))
            for j in range(9):
                k.box(red, (0.12, 3.3, 0.06), (sx * (a + 0.08), 0.9, z - 1.25 + j * 0.31))
            body = mat("tk_god%d" % (s > 0), 0x3F7A5A if s > 0 else 0xC8442E, 0.7)
            k.ball(body, 0.62, (sx * (a + 0.02), 2.1, z), (0.12, 1.6, 0.9), 8, 6)
            k.ball(body, 0.3, (sx * (a + 0.02), 3.4, z), (0.2, 1, 1), 8, 6)
    brackets(k, red, white, a, b, 5.4, step=1.9, out=1.2, high=1.0)
    skirt(k, tile, red, a + 3.0, b + 2.9, 1.9, 5.3, 6.5, 8.6, lift=0.8, rib=0.7, rows=5, thick=0.36)
    gabled(k, tile, white, red, 1.9, 5.3, 8.6, 2.5, rib=0.7, rows=4, over=0.8, gold=gold)
    lantern(k, (0.2, 1.5, 0), 1.65, 3.9)
    k.box(mat("tk_lacquer", 0x17140F, 0.4), (0.16, 1.0, 2.6), (a + 0.2, 5.15, 0))
    k.box(gold, (0.04, 0.7, 2.2), (a + 0.3, 5.3, 0))
    return k.node("kaminarimon", 4.0, 0.42, 16)


def zojoji_gate():
    # Zōjō-ji's gate of 1622, deep red, with the Tower behind it.
    k = Kit()
    _, white, dark, tile, gold, stone = temple_paint()
    red = mat("tk_oldred", 0x963223, 0.75)
    gate(k, 5.2, 11.4, 6.4, 5, (1, 2, 3), 12.4, 13.6, 21.0, (red, red, dark, tile, gold, stone), r=0.46, lift=1.5)
    for s in (-1, 1):
        k.box(red, (3.2, 4.4, 5.0), (0, 0.2, s * 17.6))
        skirt(k, tile, red, 3.4, 4.0, 0.3, 2.0, 4.6, 7.2, at=(0, s * 17.6), lift=0.5, rib=0.9, rows=4, thick=0.3)
        k.box(white, (0.7, 3.0, 6.0), (0, 0, s * 23))
        k.box(tile, (1.5, 0.4, 6.0), (0, 3.0, s * 23), taper=0.4)
    return k.node("zojoji-gate", 6.0, 0.42, 14)


# ------------------------------------------------------------------ the two towers

ORANGE, WHITE_STEEL = 0xE2491F, 0xF1EFE9


def lattice(k, level, half, ys, r0, r1, paint, broad=1):
    """Four faces of crossed steel between the heights ys: legs at the corners, a tie at each height, an X in each panel."""
    for y0, y1 in zip(ys, ys[1:]):
        m = paint((y0 + y1) / 2)
        h0, h1 = half(y0), half(y1)
        r = mix(r0, r1, y0 / ys[-1])
        for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            k.pipe(m, [(sx * h0, y0, sz * h0), (sx * h1, y1, sz * h1)], r, 4, r * 0.96, caps=False)
        for (ax, az), (bx, bz) in (((1, 1), (-1, 1)), ((-1, 1), (-1, -1)), ((-1, -1), (1, -1)), ((1, -1), (1, 1))):
            P = lambda t, y, h: (mix(ax, bx, t) * h, y, mix(az, bz, t) * h)  # noqa: E731
            k.pipe(m, [P(0, y1, h1), P(1, y1, h1)], r * 0.5, 4, caps=False)
            n = broad if h0 > 9 else 1
            for i in range(n):
                for a, b in ((i / n, (i + 1) / n), ((i + 1) / n, i / n)):
                    k.pipe(m, [P(a, y0, h0), P(b, y1, h1)], r * 0.36, 3, caps=False)


def tokyo_tower():
    # Three hundred and thirty-three metres of orange and white steel: four splayed legs over a low building, a two-storey
    # deck at 150 m, a small round one at 250, and the aerial.
    k = Kit()
    orange = mat("tt_orange", ORANGE, 0.55, 0.1)
    white = mat("tt_white", WHITE_STEEL, 0.55, 0.1)
    pane = glass(0x3C5560)
    lit = mat("tt_lit", 0xE9E4D6, 0.5, 0, 0xFFE2B0, 0.3)
    stone = mat("tt_foot", 0xBDB8AE, 0.9)

    def paint(y):
        return white if 196 < y < 224 or 262 < y < 298 else orange

    prof = [(0, 40.5), (20, 34.2), (40, 28.0), (53, 24.4), (66, 20.7), (77, 17.8), (97, 14.4), (120, 11.6), (150, 9.2), (188, 7.2), (217, 5.7), (241, 4.4), (254, 3.8)]
    half = lambda y: table(prof, y)[0]  # noqa: E731
    # The legs, each a lattice of its own as far as the arch between them.
    ys = [0, 9, 18, 27, 36, 45, 53]
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(stone, (9.5, 3.4, 9.5), (sx * 40.5, 0, sz * 40.5), taper=0.8)
            w = lambda y: mix(6.2, 5.0, y / 53)  # noqa: E731
            corners = lambda y: [(sx * (half(y) - q * w(y)) + 0, y, sz * (half(y) - p * w(y))) for q, p in ((0, 0), (1, 0), (1, 1), (0, 1))]  # noqa: E731
            for y0, y1 in zip(ys, ys[1:]):
                a, b = corners(max(y0, 2.5)), corners(y1)
                for i in range(4):
                    j = (i + 1) % 4
                    k.pipe(orange, [a[i], b[i]], 0.62, 4, caps=False)
                    k.pipe(orange, [b[i], b[j]], 0.32, 4, caps=False)
                    k.pipe(orange, [a[i], b[j]], 0.26, 3, caps=False)
                    k.pipe(orange, [a[j], b[i]], 0.26, 3, caps=False)
    # The arches from leg to leg.
    for ax, az in SIDES:
        F = lambda s, y, o=0: (ax * (half(y) - o) - az * s, y, az * (half(y) - o) + ax * s)  # noqa: E731
        up = [(mix(-half(20) + 6, half(20) - 6, t), 24 + 24 * math.sin(math.pi * t) ** 0.8) for t in (0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 1)]
        k.pipe(orange, [F(s, y) for s, y in up], 0.55, 4)
        for s, y in up[1:-1]:
            k.pipe(orange, [F(s, y), F(s * 0.86, 53)], 0.24, 3, caps=False)
        k.pipe(orange, [F(-half(53), 53), F(half(53), 53)], 0.6, 4)
    lattice(k, 0, half, [53, 63, 73, 83, 93, 103, 112, 121], 0.95, 0.7, paint, 2)
    # The lift shaft up the middle.
    k.box(mat("tt_shaft", 0x8E5A4A, 0.8), (5.2, 121, 5.2), (0, 0, 0))
    lattice(k, 0, half, [152, 161, 170, 179, 188, 196, 203, 210, 217, 224, 231, 238, 245], 0.75, 0.4, paint)
    k.box(mat("tt_shaft2", 0xC9654A, 0.7), (2.6, 95, 2.6), (0, 150, 0))
    # The main deck: two storeys of glass, wider at the top, white bands between.
    for y0, y1, h0, h1, m in ((120, 124, 11.6, 14.0, white), (124, 126.2, 14.6, 14.6, white), (126.2, 130.6, 14.2, 14.4, pane), (130.6, 132.6, 14.8, 14.8, white), (132.6, 137, 14.4, 14.6, pane), (137, 139.5, 15.0, 15.0, white), (139.5, 146, 11.0, 10.4, white), (146, 150.5, 10.6, 10.6, orange)):
        c = 0.28
        plan = lambda h: [(h, -h * (1 - c)), (h, h * (1 - c)), (h * (1 - c), h), (-h * (1 - c), h), (-h, h * (1 - c)), (-h, -h * (1 - c)), (-h * (1 - c), -h), (h * (1 - c), -h)]  # noqa: E731
        k.grid(m, [[(x, y, z) for x, z in plan(h)] for h, y in ((h0, y0), (h1, y1))], True, 20, True)
        if m is pane:
            for i, (x, z) in enumerate(plan(h1)):
                x2, z2 = plan(h1)[(i + 1) % 8]
                for j in range(6 if i % 2 == 0 else 2):
                    t = j / (6 if i % 2 == 0 else 2)
                    k.box(white, (0.3, y1 - y0, 0.3), (mix(x, x2, t), y0, mix(z, z2, t)))
    k.turned(lit, [(14.3, 125.0), (14.75, 125.1), (14.75, 125.5)], 8, turn=TAU / 16)
    # The top deck: a round white pod.
    k.turned(white, [(4.4, 243.5), (6.2, 246.0), (6.6, 247.6)], 16)
    k.turned(pane, [(6.4, 247.6), (6.6, 250.4)], 16)
    k.turned(white, [(6.8, 250.4), (6.8, 251.6), (4.0, 253.0), (3.2, 254.0)], 16)
    # The aerial: a square lattice, then a mast.
    lattice(k, 0, lambda y: mix(2.7, 1.5, (y - 254) / 44), [254, 262, 271, 280, 289, 298], 0.36, 0.3, paint)
    k.pipe(white, [(0, 254, 0), (0, 300, 0)], 0.6, 6)
    k.pipe(orange, [(0, 298, 0), (0, 333, 0)], 0.75, 6, 0.22)
    for y in (302, 308, 314, 320):
        k.turned(orange, [(0.8, y), (1.2, y + 0.2), (1.2, y + 1.6), (0.8, y + 1.8)], 8)
    # The low building between the legs.
    block(k, mat("tt_town", 0xB99A86, 0.9), pane, [(-27, -38), (23, -38), (23, 38), (-27, 38)], 0, 21, 4.2, 4.2, (0.12, 0.3), 0.3, mat("tt_roof", 0x9C958B, 0.95))
    k.box(white, (3.0, 0.7, 40), (24.6, 4.6, 0))
    return k.node("tokyo-tower", 12.0, 0.5, 10)


def tokyo_skytree():
    # Six hundred and thirty-four metres: a tripod at the ground that turns into a circle by 300 m, a net of pale blue-white
    # tubes round a white core, two flared decks, and the mast.
    k = Kit()
    steel = mat("st_steel", 0xDDE6EA, 0.45, 0.2)
    core = mat("st_core", 0xC4CED4, 0.7, 0.05)
    pane = glass(0x4C6472)
    dark = mat("st_dark", 0x8E9AA2, 0.6, 0.2)

    def spot(a, y):
        """The net's skin: three rounded corners at the foot, a circle from 300 m."""
        t = min(1.0, y / 300)
        round_ = mix(33.0, 17.0, t ** 0.85) if y < 340 else mix(17.0, 11.0, min(1, (y - 340) / 150))
        lobes = 1 + 0.24 * (1 - t) ** 1.2 * math.cos(3 * a)
        return (math.cos(a) * round_ * lobes, y, math.sin(a) * round_ * lobes)

    n = 18
    ys = [0, 14, 28, 43, 58, 74, 90, 107, 124, 142, 160, 179, 198, 218, 238, 259, 280, 301, 322, 338]
    for i, (y0, y1) in enumerate(zip(ys, ys[1:])):
        r = mix(1.15, 0.8, y0 / 340)
        for j in range(n):
            a, b = TAU * j / n, TAU * (j + 1) / n
            thick = r * 1.5 if j % 6 == 0 else r
            k.pipe(steel, [spot(a, y0), spot(a, y1)], thick, 4, caps=False)
            k.pipe(steel, [spot(a if (i + j) % 2 else b, y0), spot(b if (i + j) % 2 else a, y1)], r * 0.6, 3, caps=False)
            if i % 2 == 1:
                k.pipe(steel, [spot(a, y1), spot(b, y1)], r * 0.55, 3, caps=False)
    ys = [362, 376, 390, 404, 418, 432]
    for i, (y0, y1) in enumerate(zip(ys, ys[1:])):
        for j in range(12):
            a, b = TAU * j / 12, TAU * (j + 1) / 12
            k.pipe(steel, [spot(a, y0), spot(a, y1)], 0.75, 4, caps=False)
            k.pipe(steel, [spot(a if (i + j) % 2 else b, y0), spot(b if (i + j) % 2 else a, y1)], 0.5, 3, caps=False)
    k.turned(core, [(9.0, 0), (9.0, 340), (6.4, 345), (6.0, 440)], 18)
    # The decks: bowls of glass, wider at the top, a pale rim over and under.
    for y, r0, r1, h in ((338, 17.5, 26.0, 17), (436, 11.5, 17.5, 14)):
        k.turned(dark, [(r0 * 0.6, y - 1.5), (r0, y)], 30)
        for i in range(3):
            q0, q1 = i / 3, (i + 1) / 3
            a, b = mix(r0, r1, q0 ** 0.8), mix(r0, r1, q1 ** 0.8)
            y0, y1 = y + h * q0, y + h * q1
            k.turned(steel, [(a, y0), (a + 0.35, y0 + 0.2), (mix(a, b, 0.25) + 0.3, mix(y0, y1, 0.25))], 30)
            k.turned(pane, [(mix(a, b, 0.25), mix(y0, y1, 0.25)), (b, y1)], 30, angle=60)
        k.turned(steel, [(r1, y + h), (r1 + 0.6, y + h + 0.3), (r1 + 0.6, y + h + 1.6), (r1 * 0.9, y + h + 2.4), (r1 * 0.66, y + h + 6.0), (r0 * 0.7, y + h + 6.6)], 30)
        for j in range(30):
            a = TAU * j / 30
            k.pipe(steel, [(math.cos(a) * r0, y, math.sin(a) * r0), (math.cos(a) * r1 * 1.01, y + h, math.sin(a) * r1 * 1.01)], 0.16, 3, caps=False)
    # The spiral walk round the upper deck, and the mast in its steps.
    k.turned(steel, [(9.0, 456), (8.0, 463), (5.6, 470), (4.6, 478)], 18)
    k.turned(steel, [(4.4, 470), (4.4, 497), (3.9, 498), (3.9, 550), (3.2, 551), (3.2, 594), (2.2, 595), (2.0, 625), (0.6, 634)], 12)
    for y in range(480, 622, 9):
        r = 5.0 if y < 497 else 4.5 if y < 550 else 3.8 if y < 594 else 2.7
        k.turned(dark, [(r - 0.6, y), (r, y + 0.4), (r, y + 3.6), (r - 0.6, y + 4)], 12)
    # At its foot: the glass hall and its low roofs.
    k.turned(pane, [(29, 0), (29, 9)], 24)
    k.turned(steel, [(31, 9), (31.5, 9.4), (31.5, 10.6), (20, 12)], 24)
    return k.node("tokyo-skytree", 14.0, 0.55, 8)



# ------------------------------------------------------------------ stations, halls and halls of state

def tokyo_station():
    # The Marunouchi side of 1914: a third of a kilometre of red brick banded in white stone, three storeys with dormers in a
    # slate roof, an eight-sided dome over the hall at each end and a gabled pavilion for the Emperor in the middle.
    k = Kit()
    brick = mat("ts_brick", 0x9C4A34, 0.9)
    stone = mat("ts_stone", 0xE4DCCB, 0.85)
    slate = mat("ts_slate", 0x3E454B, 0.7, 0.1)
    pane = glass(0x3A484E)
    green = mat("ts_copper", 0x7FA892, 0.6, 0.1)
    c = 0.0

    def front(F, h, y0, tall, bays, stones=True):
        """Brick in bays, tall windows framed in stone, white bands right across."""
        ys = [y0 + tall * q for q in (0, 0.36, 0.68, 1)]
        w = 2 * h / bays
        k.poly(brick, F(-h, y0), F(h, y0), F(h, y0 + tall), F(-h, y0 + tall))
        for a, b in zip(ys, ys[1:]):
            for i in range(bays):
                s = -h + w * (i + 0.5)
                k.box(stone, (w * 0.52, (b - a) * 0.8, 0.22), (s, a + (b - a) * 0.12, 0.05), F)
                k.poly(pane, *[F(s + x * w * 0.18, a + (b - a) * y, 0.18) for x, y in ((-1, 0.18), (1, 0.18), (1, 0.84), (-1, 0.84))])
            k.box(stone, (2 * h, 0.55, 0.42), (0, b - 0.5, 0.12), F)
            k.box(stone, (2 * h, 0.26, 0.2), (0, a + (b - a) * 0.45, 0.04), F)
        for i in range(bays + 1):
            k.box(brick, (w * 0.2, tall, 0.4), (-h + w * i, y0, 0.12), F)
            k.box(stone, (w * 0.24, 0.8, 0.55), (-h + w * i, y0 + tall - 0.9, 0.14), F)

    def wing(x0, x1, z0, z1, tall, top, bays, dormers):
        front(facing(x1, (z0 + z1) / 2, 1, 0), (z1 - z0) / 2, 0, tall, bays)
        front(facing(x0, (z0 + z1) / 2, -1, 0), (z1 - z0) / 2, 0, tall, max(2, bays // 2))
        m = (x0 + x1) / 2
        prof = [(x1 + 0.6, tall), (x1 - 1.5, tall + (top - tall) * 0.62), (m, top), (x0 + 1.5, tall + (top - tall) * 0.62), (x0 - 0.6, tall)]
        k.grid(slate, [[(x, y, z0) for x, y in prof], [(x, y, z1) for x, y in prof]], angle=20)
        for z in (z0, z1):
            k.poly(brick, *[(x, y, z) for x, y in prof])
            k.poly(brick, (x0, 0, z), (x1, 0, z), (x1, tall, z), (x0, tall, z))
        for i in range(dormers):
            z = mix(z0, z1, (i + 0.5) / dormers)
            for s, x in ((1, x1 - 0.7), (-1, x0 + 0.7)):
                k.box(stone, (1.6, 2.2, 1.7), (x, tall + 0.2, z))
                k.poly(pane, *[(x + s * 0.82, tall + 0.6 + y, z + q) for q, y in ((-0.5, 0), (0.5, 0), (0.5, 1.3), (-0.5, 1.3))])
                k.box(slate, (1.9, 0.7, 2.0), (x, tall + 2.4, z), taper=0.5)

    def dome(z, turn=0.0):
        # A square hall with cut corners, a steep eight-sided drum of roof and a ribbed dome with a lantern.
        o = [(-13.5, -18), (10.5, -18), (17, -11.5), (17, 11.5), (10.5, 18), (-13.5, 18), (-19, 11.5), (-19, -11.5)]
        pts = [(x, z + q) for x, q in o]
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % 8], (-1, z))
            front(F, h, 0, 17.5, max(2, round(h * 2 / 4.4)))
        rows = []
        for q, y in ((1.03, 17.4), (0.93, 21.5), (0.72, 24.5)):
            rows.append([(-1 + (x + 1) * q, y, z + (w - z) * q) for x, w in pts])
        k.grid(slate, rows, True, 20, True)
        # (Gables with round windows on its four broad sides.)
        for i in (0, 2, 4, 6):
            F, h = wall(pts[i], pts[(i + 1) % 8], (-1, z))
            k.poly(brick, F(-5.2, 17.4, -0.6), F(5.2, 17.4, -0.6), F(5.2, 20, -0.6), F(2.6, 23.6, -0.6), F(-2.6, 23.6, -0.6), F(-5.2, 20, -0.6))
            for a, b in (((-5.2, 20), (-2.6, 23.6)), ((-2.6, 23.6), (2.6, 23.6)), ((2.6, 23.6), (5.2, 20))):
                k.pipe(stone, [F(a[0], a[1], -0.5), F(b[0], b[1], -0.5)], 0.38, 5)
            k.pipe(stone, [F(0, 20.6, -0.7), F(0, 20.6, -0.3)], 1.7, 16)
            k.pipe(pane, [F(0, 20.6, -0.35), F(0, 20.6, -0.22)], 1.25, 16)
            k.grid(slate, [[F(s, y, -0.7) for s, y in ((-5.4, 20), (-2.6, 23.8), (2.6, 23.8), (5.4, 20))], [F(s * 0.8, y, -7) for s, y in ((-5.4, 20), (-2.6, 23.8), (2.6, 23.8), (5.4, 20))]], angle=20)
        k.turned(stone, [(11.2, 23.5), (11.2, 26.2), (11.9, 26.4), (11.9, 27.2)], 8, (-1, 0, z), turn=TAU / 16, angle=20)
        k.turned(slate, [(11.4, 27.2), (10.9, 29.6), (9.2, 32.2), (6.4, 34.2), (3.0, 35.2), (2.4, 35.4)], 24, (-1, 0, z))
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            k.pipe(green, [(-1 + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in ((11.6, 27.2), (11.0, 29.7), (9.3, 32.3), (6.5, 34.3), (2.6, 35.5))], 0.26, 4)
        k.turned(green, [(2.4, 35.2), (2.4, 37.2), (2.8, 37.4), (1.6, 38.8), (0.25, 39.4), (0.1, 42.5)], 12, (-1, 0, z))

    dome(115.5)
    dome(-91)
    wing(-14, 7, 14, 97.5, 15.5, 22, 20, 8)
    wing(-14, 7, -73, -14, 15.5, 22, 14, 6)
    wing(-13, 6, 133, 151, 15.5, 22, 4, 2)
    # The middle: higher, a gable to the square, a porch.
    wing(-15, 10, -14, 14, 18, 25, 5, 0)
    F = facing(10.2, 0, 1, 0)
    k.poly(brick, F(-7, 18), F(7, 18), F(7, 20), F(0, 27.5), F(-7, 20))
    for s in (-1, 1):
        k.pipe(stone, [F(s * 7, 20), F(0, 27.6)], 0.42, 5)
        k.box(brick, (3.2, 24, 3.2), (8.6, 0, s * 11.5))
        k.box(slate, (3.8, 4.5, 3.8), (8.6, 24, s * 11.5), taper=0.1)
        k.box(stone, (3.5, 0.6, 3.5), (8.6, 21.4, s * 11.5))
    k.pipe(stone, [F(0, 22, 0), F(0, 22, 0.35)], 1.8, 16)
    k.pipe(pane, [F(0, 22, 0.3), F(0, 22, 0.42)], 1.35, 16)
    k.box(stone, (6, 0.8, 13), (13, 5.2, 0))
    for s in (-5.6, -1.9, 1.9, 5.6):
        k.pipe(stone, [(15.4, 0, s), (15.4, 5.2, s)], 0.42, 8)
    # The south end's wing turns to follow the street.
    a = math.atan2(-36 + 14, -28 + 2)
    mark = k.mark()
    wing(-10, 10, -25, 13, 15.5, 22, 9, 4)
    q = math.radians(45)
    cs, sn = math.cos(q), math.sin(q)
    k.bent(mark, lambda x, y, z: (-14 + x * cs + z * sn, y, -128 - x * sn + z * cs))
    return k.node("tokyo-station", 8.0, 0.42, 10)


def diet():
    # The National Diet: pale granite, two long wings of columns, a stepped pyramid on a square tower between them.
    k = Kit()
    stone = mat("nd_granite", 0xCFC6B4, 0.9)
    pane = glass(0x3C464A)
    roof = mat("nd_roof", 0x9F988A, 0.95)
    for s in (-1, 1):
        block(k, stone, pane, oblong(-34, 31, min(s * 22, s * 90), max(s * 22, s * 90)), 0, 21, 4.6, 5.2, (0.24, 0.2), 0.6, roof, 1.2)
        block(k, stone, pane, oblong(-22, 19, min(s * 61, s * 91), max(s * 61, s * 91)), 21, 25, 4.6, 4, (0.24, 0.2), 0.4, roof, 0.8)
        block(k, stone, pane, oblong(30, 39, min(s * 64, s * 87), max(s * 64, s * 87)), 0, 20, 4.6, 5, (0.24, 0.2), 0.6, roof, 1.0)
        F = facing(39.4, s * 75.5, 1, 0)
        for i in range(6):
            k.column(stone, F, mix(-9.5, 9.5, i / 5), 1.2, 4, 17, 0.75, 8)
        k.box(stone, (22, 4, 3), (0, 0, 1.2), F)
        k.box(stone, (22, 3, 3), (0, 17, 1.2), F)
        block(k, stone, pane, oblong(-30, 23, min(s * 90, s * 103), max(s * 90, s * 103)), 0, 19, 4.6, 4.8, (0.24, 0.2), 0.5, roof, 1.0)
    block(k, stone, pane, oblong(-35, 36, -24, 24), 0, 22, 4.6, 5.4, (0.24, 0.2), 0.6, roof, 1.2)
    # The porch: eight giant columns, steps before them.
    F = facing(36, 0, 1, 0)
    for i in range(8):
        k.column(stone, F, mix(-14, 14, i / 7), 5.0, 2.4, 18.5, 1.05, 10)
    k.box(stone, (33, 4.5, 8), (0, 18.5, 3.2), F)
    k.poly(mat("nd_dark", 0x2F2C28, 0.9), F(-14, 2.4, 0.1), F(14, 2.4, 0.1), F(14, 18, 0.1), F(-14, 18, 0.1))
    for i in range(8):
        k.box(stone, (34, 2.4 - i * 0.3, 0.6), (0, 0, 7 + i * 0.6), F)
    k.box(stone, (34, 2.4, 7.2), (0, 0, 3.4), F)
    # The tower.
    block(k, stone, None, oblong(6, 34, -14, 14), 22, 30, roof=roof, lip=0.8)
    x = 20
    block(k, stone, pane, oblong(x - 11, x + 11, -11, 11), 30, 46, 3.6, 16, (0.24, 0.1), 0.9, roof, 0.6)
    for ax, az in SIDES:
        F = facing(x + ax * 11, az * 11, ax, az)
        for i in range(7):
            k.column(stone, F, mix(-9.4, 9.4, i / 6), 0.5, 31, 44.5, 0.55, 8)
        k.box(stone, (24, 1.4, 1.6), (0, 44.8, 0.3), F)
    k.box(stone, (22.5, 2.0, 22.5), (x, 46.4, 0))
    for i in range(9):
        w = 20.5 - i * 1.65
        k.box(stone, (w, 1.32, w), (x, 48.4 + i * 1.3, 0))
    k.box(stone, (4.6, 3.0, 4.6), (x, 60.0, 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(stone, (0.9, 2.2, 0.9), (x + sx * 1.7, 62.8, sz * 1.7))
    k.box(stone, (5.2, 1.0, 5.2), (x, 64.6, 0), taper=0.3)
    return k.node("diet", 8.0, 0.42, 10)


def budokan():
    # The Budōkan: eight sides, a great roof like Mount Fuji's slope with its eaves turned up, a gilded onion at the point.
    k = Kit()
    white = mat("bk_white", 0xE8E3D8, 0.9)
    dark = glass(0x3B4548)
    tile = mat("bk_roof", 0x4E6B62, 0.6, 0.15)
    gold = mat("tk_gold", 0xD8B04A, 0.35, 0.7)
    pts = [(math.cos(TAU * (i + 0.5) / 8) * 44, math.sin(TAU * (i + 0.5) / 8) * 44) for i in range(8)]
    block(k, white, dark, pts, 0, 13, 4.2, 4.3, (0.2, 0.3), 0.8, None, 0.4)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % 8], (0, 0))
        for j in range(7):
            k.box(white, (0.9, 13.6, 2.4), (mix(-h, h, j / 6), 0, 1.2), F)
        k.box(white, (2 * h + 2, 1.0, 3.4), (0, 4.6, 1.6), F)
        k.box(white, (2 * h + 2, 1.4, 4.4), (0, 12.2, 2.0), F)
    n, rows = 8 * 14, []
    for r in range(11):
        t = r / 10
        row = []
        for j in range(n):
            a = TAU * j / n
            near = abs(((a / TAU * 8) % 1) - 0.0)
            near = 1 - min(near, 1 - near) * 2
            corner = abs(((a / TAU * 8 + 0.5) % 1) - 0.5) * 2
            edge = math.cos(TAU / 16) / math.cos((a - TAU / 16 * 1 + TAU) % (TAU / 8) - TAU / 16)
            q = mix(54, 3.0, t) * mix(edge * 1.04, 1, t)
            up = (1 - corner) if False else (2 * abs((a / TAU * 8) % 1 - 0.5))
            lift = 2.4 * up ** 5 * (1 - t) ** 2
            row.append((math.cos(a + TAU / 16) * q, 13.4 + 22.5 * t ** 1.5 + lift + (0.22 if j % 2 else 0) * (1 - t), math.sin(a + TAU / 16) * q))
        rows.append(row)
    k.grid(tile, rows, True, 55)
    k.grid(white, [[(x, y - 1.1, z) for x, y, z in rows[0]], [(x * 0.84, 13.2, z * 0.84) for x, y, z in rows[0]]], True, 30)
    k.grid(gold, [[(x * 1.004, y + 0.05, z * 1.004) for x, y, z in rows[0]], [(x * 1.004, y - 1.1, z * 1.004) for x, y, z in rows[0]]], True, 30)
    k.turned(gold, [(3.6, 35.6), (3.8, 36.4), (2.2, 36.9), (2.0, 37.4), (2.9, 38.4), (2.8, 39.6), (1.4, 41.0), (0.3, 42.0), (0.05, 43.2)], 16)
    return k.node("budokan", 7.0, 0.42, 12)


def kabukiza():
    # The Kabuki theatre in Ginza: a palace front in white with red railings, a sweeping gable over its door and one at each
    # end, purple cloths and lanterns under them; its office tower stands behind.
    k = Kit()
    white = mat("kz_white", 0xEDE8DC, 0.9)
    red = mat("tk_vermilion", VERMILION, 0.65)
    tile = mat("tk_tile", TILE, 0.6, 0.15)
    dark = mat("tk_dark", 0x2A1C16, 0.85)
    gold = mat("tk_gold", 0xD8B04A, 0.35, 0.7)
    purple = mat("kz_cloth", 0x4B2A78, 0.9)
    pale = glass(0x5E7078)
    frame = mat("kz_frame", 0xD5D5CF, 0.7, 0.1)
    # Behind: the tower.
    ruled(k, frame, pale, [(-42, -26), (18, -28), (18, 7), (-38, 5)], 0, 141, 2.6, 4.2, (0.22, 0.16), 0.35, None, 1.4)
    z0, z1 = -46, 34
    c = (z0 + z1) / 2
    k.box(white, (24, 15, z1 - z0), (25, 0, c))
    F = facing(37, c, 1, 0)
    h = (z1 - z0) / 2
    k.poly(dark, F(-h + 2, 0.2, 0.1), F(h - 2, 0.2, 0.1), F(h - 2, 5.2, 0.1), F(-h + 2, 5.2, 0.1))
    for i in range(15):
        s = mix(-h + 1, h - 1, i / 14)
        k.box(white, (0.9, 15, 0.7), (s, 0, 0.3), F)
        k.box(red, (1.1, 0.5, 0.9), (s, 13.6, 0.35), F)
    for i in range(14):
        a, b = mix(-h + 1, h - 1, i / 14) + 0.7, mix(-h + 1, h - 1, (i + 1) / 14) - 0.7
        k.poly(dark, F(a, 9.2, 0.1), F(b, 9.2, 0.1), F(b, 13.0, 0.1), F(a, 13.0, 0.1))
        for j in range(1, 5):
            k.box(white, (0.14, 3.8, 0.14), (mix(a, b, j / 5), 9.2, 0.14), F)
    for y in (8.0, 8.6):
        k.box(red, (2 * h, 0.16, 0.16), (0, y, 1.6), F)
    k.box(white, (2 * h, 0.4, 2.0), (0, 7.0, 0.9), F)
    for i in range(41):
        k.box(red, (0.16, 1.3, 0.16), (mix(-h, h, i / 40), 7.4, 1.6), F)
    k.box(purple, (2 * h * 0.62, 2.3, 0.08), (0, 4.4, 2.6), F)
    for i in range(8):
        k.pipe(white, [F(mix(-h * 0.56, h * 0.56, i / 7), 5.5, 2.63), F(mix(-h * 0.56, h * 0.56, i / 7), 5.5, 2.7)], 0.65, 14)
    # The roofs: a long hipped one, and three gables to the street.
    skirt(k, tile, red, 14.5, h + 2.5, 5.0, h - 7, 15.4, 20.5, at=(25, c), lift=0.8, rib=1.0, rows=5, thick=0.5)
    gabled(k, tile, white, red, 5.0, h - 7, 20.5, 3.4, at=(25, c), rib=1.0, rows=3, over=0.8, gold=gold)
    skirt(k, tile, red, 3.0, h + 0.8, 0.3, h - 1, 6.4, 7.8, at=(38.6, c), lift=0.3, rib=0.9, rows=3, thick=0.25)

    def karahafu(z, w, y, tall, out):
        """A gable whose eaves swell up like a wave over the door."""
        n = 24
        prof = [(mix(-w, w, i / n), y + tall * (math.cos(math.pi * (2 * i / n - 1)) * 0.5 + 0.5) ** 0.8 + 0.9 * abs(2 * i / n - 1) ** 6) for i in range(n + 1)]
        k.grid(tile, [[(x, yy + 0.35, z + s) for s, yy in prof] for x in (34, 37 + out)], angle=50)
        k.grid(red, [[(37 + out, yy + 0.35, z + s) for s, yy in prof], [(37 + out, yy - 0.35, z + s) for s, yy in prof]], angle=50)
        k.poly(white, *[(36.8 + out * 0.7, yy - 0.3, z + s) for s, yy in prof], (36.8 + out * 0.7, y - 0.4, z + w), (36.8 + out * 0.7, y - 0.4, z - w))
        k.ball(gold, 0.8, (37 + out + 0.1, y + tall * 0.55, z), (0.25, 1, 1.7), 10, 6)
        for s in (-1, 1):
            k.pipe(red, [(36.6 + out * 0.8, 0, z + s * w * 0.78), (36.6 + out * 0.8, y, z + s * w * 0.78)], 0.36, 8)

    karahafu(c, 9.5, 9.0, 4.2, 4.6)
    for s in (-1, 1):
        z = c + s * (h - 9)
        k.poly(white, (39.2, 15.4, z - 6), (39.2, 15.4, z + 6), (39.2, 21.2, z))
        k.grid(tile, [[(x, y, z + q) for q, y in ((-7.4, 15.0), (-3.6, 17.6), (0, 21.8), (3.6, 17.6), (7.4, 15.0))] for x in (26, 40.4)], angle=30)
        k.grid(red, [[(40.4, y - d, z + q) for q, y in ((-7.4, 15.0), (-3.6, 17.6), (0, 21.8), (3.6, 17.6), (7.4, 15.0))] for d in (0, 0.7)], angle=30)
        k.ball(gold, 0.7, (40.5, 20.0, z), (0.25, 1.3, 1), 8, 6)
    for i in range(12):
        paper(k, (39.4, 3.0, mix(z0 + 4, z1 - 4, i / 11)), 0.42, 1.3)
    return k.node("kabukiza", 7.0, 0.42, 10)


def yoyogi_gym():
    # Kenzō Tange's hall for the Games of 1964: a roof of steel plates hung from two cables between two masts, its two halves
    # slid past each other like a pair of commas, over a ring of raked seats.
    k = Kit()
    steel = mat("yg_roof", 0x8FA0A6, 0.45, 0.35)
    conc = mat("yg_concrete", 0xB3ADA2, 0.92)
    pane = glass(0x42525A)
    dark = mat("yg_dark", 0x5A6468, 0.7, 0.2)
    # The cable's line: between the masts at ( -13, -20 ) and ( 13, 20 ), down to the anchors at the tips.
    ends = [(-94, -69), (-46, -44), (46, 43), (90, 68)]
    ridge = []
    for i in range(33):
        t = i / 32
        if t < 0.22:
            q = t / 0.22
            ridge.append((mix(-94, -44, q), mix(3, 39, q ** 1.25), mix(-69, -43, q)))
        elif t > 0.78:
            q = (t - 0.78) / 0.22
            ridge.append((mix(44, 88, q), mix(39, 3, 1 - (1 - q) ** 1.25), mix(42, 68, q)))
        else:
            q = (t - 0.22) / 0.56
            ridge.append((mix(-44, 44, q), 39 - 13 * math.sin(math.pi * q) ** 0.9, mix(-43, 42, q)))
    for s in (-1, 1):
        # Each half: from the ridge out to the rim of the seats.
        rim = []
        for i in range(33):
            t = i / 32
            a = math.atan2(-60, -80) + (-1 if s > 0 else 1) * math.pi * mix(0.0, 1.0, t)
            r = 64 + 10 * math.sin(math.pi * t) * 0
            x, z = math.cos(a) * r, math.sin(a) * r * 1.02
            tip = max(0, 1 - t / 0.2) if s < 0 else max(0, (t - 0.8) / 0.2)
            other = max(0, 1 - t / 0.1) if s > 0 else max(0, (t - 0.9) / 0.1)
            if s < 0:
                x, z = mix(x, -94, tip ** 1.4), mix(z, -69, tip ** 1.4)
            else:
                x, z = mix(x, 88, tip ** 1.4), mix(z, 68, tip ** 1.4)
            rim.append((x, 11.5 + 3.5 * math.sin(math.pi * t) - 9 * tip ** 1.5, z))
        rows = []
        for j in range(9):
            q = j / 8
            rows.append([(mix(a[0], b[0], q) , mix(a[1], b[1], q) - (a[1] - b[1]) * 0.55 * math.sin(math.pi * q) * 0.62, mix(a[2], b[2], q)) for a, b in zip([(x - s * 1.6 * -0.7, y - 0.5, z + s * 1.6 * -0.7) for x, y, z in ridge], rim)])
        k.grid(steel, rows, angle=50)
        for i in range(1, 32):
            k.pipe(dark, [(p[0], p[1] + 0.12, p[2]) for p in (rows[j][i] for j in range(0, 9))], 0.16, 3, caps=False)
        k.grid(conc, [rim, [(x * 1.02, y - 2.6, z * 1.02) for x, y, z in rim]], angle=40)
        k.grid(pane, [[(x * 0.97, y - 2.4, z * 0.97) for x, y, z in rim], [(x * 0.86, 0, z * 0.86) for x, y, z in rim]], angle=40)
        for i in range(2, 31):
            x, y, z = rim[i]
            k.pipe(conc, [(x * 0.99, max(0.5, y - 2.4), z * 0.99), (x * 0.86, 0, z * 0.86)], 0.6, 4)
    for d in (-1, 1):
        k.pipe(steel, [(x + d * 0.9, y + 0.5, z - d * 0.9) for x, y, z in ridge], 0.42, 5)
    for i in range(8, 25):
        x, y, z = ridge[i]
        k.box(pane, (1.6, 0.9, 1.6), (x, y - 0.2, z))
    for x, z in ((-44, -43), (44, 42)):
        k.box(conc, (3.0, 42, 6.0), (x, 0, z), taper=0.7)
        k.box(conc, (4.2, 1.2, 5.2), (x, 41.4, z))
    for x, z in ((-94, -69), (88, 68)):
        k.box(conc, (9, 4, 9), (x, 0, z), taper=0.7)
    return k.node("yoyogi-gym", 9.0, 0.45, 10)


def tokyo_dome():
    # The Big Egg: a white cushion of fabric held up by air, quilted by its cables, on a low ring of concrete and glass.
    k = Kit()
    cloth = mat("td_cloth", 0xEFF0EE, 0.75, 0, 0xEFF0EE, 0.04)
    cable = mat("td_cable", 0xC2C7C9, 0.6, 0.2)
    conc = mat("td_ring", 0xD7D2C6, 0.9)
    pane = glass(0x4B5A60)
    n = 64
    sq = lambda a, r: (math.copysign(abs(math.cos(a)) ** 0.78, math.cos(a)) * r, math.copysign(abs(math.sin(a)) ** 0.78, math.sin(a)) * r)  # noqa: E731
    k.grid(conc, [[(sq(TAU * j / n, r)[0], y, sq(TAU * j / n, r)[1]) for j in range(n)] for r, y in ((96, 0), (96, 6), (99, 6.2), (99, 8.5), (95, 8.6))], True, 25)
    k.grid(pane, [[(sq(TAU * j / n, r)[0], y, sq(TAU * j / n, r)[1]) for j in range(n)] for r, y in ((94, 8.6), (92, 15))], True, 25)
    k.grid(conc, [[(sq(TAU * j / n, r)[0], y, sq(TAU * j / n, r)[1]) for j in range(n)] for r, y in ((93, 15), (98, 15.4), (98.5, 20), (92, 21.5))], True, 25)
    for j in range(n):
        x, z = sq(TAU * j / n, 96.6)
        k.pipe(conc, [(x, 0, z), (x * 0.985, 15.2, z * 0.985)], 0.7, 4)
    high = lambda x, z: 21 + 35 * max(0.0, 1 - (math.hypot(x, z) / 92) ** 2.1)  # noqa: E731
    rows = []
    for r in range(17):
        q = 92 * (1 - r / 16) ** 0.9
        rows.append([(sq(TAU * j / n, q)[0], 0, sq(TAU * j / n, q)[1]) for j in range(n)])

    def cushion(x, z):
        u, v = (x + z) / 17.0, (x - z) / 17.0
        return 0.9 * abs(math.sin(math.pi * u) * math.sin(math.pi * v)) ** 0.6
    m = 72
    pts = [[None] * (m + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        for j in range(m + 1):
            u, v = 2 * i / m - 1, 2 * j / m - 1
            # (A square of points pressed into the plan, so the quilting runs cornerwise across it.)
            r = max(abs(u), abs(v))
            a = math.atan2(v, u)
            x, z = sq(a, 92 * r) if r > 0 else (0, 0)
            pts[i][j] = (x, 21 + 35 * (1 - r ** 2.2) + (cushion(x, z) if r < 0.97 else 0), z)
    k.grid(cloth, pts, angle=70)
    return k.node("tokyo-dome", 8.0, 0.55, 8)


def kokugikan():
    # The sumo hall: a square drum under a wide green copper roof that steps up to a gold-tipped square lantern.
    k = Kit()
    wall_ = mat("kk_wall", 0xD9CBB2, 0.9)
    pane = glass(0x46525A)
    green = mat("kk_roof", 0x7FA99B, 0.6, 0.15)
    gold = mat("tk_gold", 0xD8B04A, 0.35, 0.7)
    block(k, wall_, pane, oblong(-44, 44, -44, 44), 0, 14, 4.4, 4.6, (0.24, 0.24), 0.5, None, 0.6)
    skirt(k, green, wall_, 49, 49, 15, 15, 14.6, 32, lift=0.8, rib=1.6, rows=6, curve=1.15, thick=0.9)
    block(k, wall_, pane, oblong(-14.5, 14.5, -14.5, 14.5), 31, 35, 2.9, 4, (0.14, 0.2), 0.3, None, 0.4)
    skirt(k, green, wall_, 18, 18, 0.8, 0.8, 35.2, 40.5, lift=0.6, rib=1.4, rows=4, curve=1.2, thick=0.6)
    k.turned(gold, [(1.4, 40.0), (1.4, 41.2), (0.8, 41.6), (0.1, 43)], 8)
    return k.node("kokugikan", 7.0, 0.42, 12)


# ------------------------------------------------------------------ towers

def ruled(k, m, g, pts, y0, y1, bay=3.2, floor=4.0, frame=(0.24, 0.34), deep=0.35, roof=None, lip=0.8):
    """A tall block like vancouver.py's, but drawn as piers and floors laid over one sheet of glass: a fiftieth of the
    triangles, and from the street the same."""
    c = middle_of(pts)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % len(pts)], c)
        k.poly(g, F(-h, y0, -deep), F(h, y0, -deep), F(h, y1, -deep), F(-h, y1, -deep))
        n, r = max(1, round(2 * h / bay)), max(1, round((y1 - y0) / floor))
        w, t = 2 * h / n * frame[0], (y1 - y0) / r * frame[1]
        for j in range(n + 1):
            s = mix(-h, h, j / n)
            a, b = max(-h, s - w / 2), min(h, s + w / 2)
            k.grid(m, [[F(a, y, -deep), F(a, y, 0), F(b, y, 0), F(b, y, -deep)] for y in (y0, y1)], angle=20)
        for j in range(r + 1):
            y = mix(y0, y1, j / r)
            a, b = max(y0, y - t / 2), min(y1, y + t / 2)
            k.grid(m, [[F(s, a, -deep), F(s, a, -0.04), F(s, b, -0.04), F(s, b, -deep)] for s in (-h, h)], angle=20)
        k.cornice(m, F, -h, h, [(0, y1 - 0.4), (0.12, y1), (0.12, y1 + lip), (-0.4, y1 + lip), (-0.4, y1)], False)
    k.poly(roof or m, *[(x, y1, z) for x, z in pts])


def tocho():
    # The Metropolitan Government's first building: one broad body that splits at a hundred metres into two towers, each a
    # square turned cornerwise; granite in two greys, ruled like a circuit board.
    k = Kit()
    pale = mat("tg_pale", 0xBDB8AE, 0.85)
    dark = mat("tg_dark", 0x6E6C6B, 0.8)
    pane = glass(0x3B4650)
    roof = mat("tg_roof", 0x8D8A84, 0.95)

    def striped(pts, y0, y1, bay=3.2, floor=4.0, lip=0.8):
        ruled(k, pale, pane, pts, y0, y1, bay, floor, (0.26, 0.34), 0.35, roof, lip)
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % len(pts)], middle_of(pts))
            for y in range(int(y0) + 14, int(y1) - 4, 24):
                k.box(dark, (2 * h, 2.4, 0.3), (0, y, 0.05), F)
            if h > 6:
                for s in (-h * 0.5, h * 0.5):
                    k.box(dark, (1.7, y1 - y0, 0.4), (s, y0, 0.05), F)

    striped(oblong(-16.5, 16.5, -21, 21), 0, 133)
    for s in (-1, 1):
        z = s * 32
        striped(oblong(-22.5, 22.5, z - 11, z + 11), 0, 133)
        striped(oblong(-16.5, 16.5, z - 17, z + 17), 0, 176)
        d = 24.5
        turned = [(d, z), (0, z + d), (-d, z), (0, z - d)]
        sq = lambda r: [(r * math.cos(TAU * (i + 0.5) / 8) * (1.0), z + r * math.sin(TAU * (i + 0.5) / 8)) for i in range(8)]  # noqa: E731
        striped(turned, 150, 207, 3.4)
        striped([(d * 0.86, z), (0, z + d * 0.86), (-d * 0.86, z), (0, z - d * 0.86)], 207, 236, 3.2, 4.0, 0.4)
        for i in range(4):
            a = TAU * i / 4
            k.box(pale, (4.4, 36, 4.4), (math.cos(a) * d * 0.72, 207, z + math.sin(a) * d * 0.72))
            k.box(dark, (4.8, 1.6, 4.8), (math.cos(a) * d * 0.72, 241.4, z + math.sin(a) * d * 0.72))
        k.box(dark, (13, 6, 13), (0, 236, z))
        k.pipe(pale, [(0, 240, z), (0, 262, z)], 0.35, 5, 0.12)
        for q in (-7, 7):
            k.pipe(roof, [(q * 0.6, 243, z + q * 0.6), (q * 0.6 + 0.8, 243, z + q * 0.6)], 2.2, 12)
    # The low wing and its arcade to the street.
    k.box(pale, (54, 5, 118), (0, 0, 0))
    for sx in (-1, 1):
        F = facing(sx * 27, 0, sx, 0)
        for i in range(20):
            k.box(dark, (3.2, 3.4, 0.2), (mix(-55, 55, i / 19), 0.3, 0.02), F)
    return k.node("tocho", 10.0, 0.5, 8)


def middle_of(pts):
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def cocoon_tower():
    # Mode Gakuen's cocoon: a bulging dark blue glass shell of three leaves, wound about with white threads.
    k = Kit()
    pane = glass(0x32495A)
    thread = mat("ct_thread", 0xF2F3F1, 0.45, 0.1)
    foot = mat("ct_foot", 0x9BA3A6, 0.8)
    tall = 203.0
    prof = [(0, 19.0), (30, 22.0), (70, 24.2), (110, 23.8), (150, 20.2), (180, 14.8), (196, 9.0), (203, 3.5)]

    def spot(a, y, out=0.0):
        r = table(prof, y)[0]
        lobes = 1 + 0.045 * math.cos(3 * a)
        return (math.cos(a) * (r * lobes + out), y, math.sin(a) * (r * lobes + out))

    n = 48
    ys = [tall * i / 34 for i in range(35)]
    k.grid(pane, [[spot(TAU * j / n, y) for j in range(n)] for y in ys], True, 50, True)
    for y in ys[1:-1]:
        k.pipe(foot, [spot(TAU * j / 24, y, 0.05) for j in range(25)], 0.13, 3, caps=False)
    # The threads: they run up slantwise both ways and cross, closer and wider by turns, each leaf edged with a broad one.
    for d in (-1, 1):
        for i in range(15):
            a0 = TAU * i / 15
            lean = 0.95 + 0.25 * math.sin(i * 2.1)
            pts = [spot(a0 + d * lean * (y / tall) ** 1.1 * 1.5, y, 0.25) for y in [tall * q / 26 for q in range(26)]]
            k.pipe(thread, pts, 0.62 if i % 3 else 0.95, 4, caps=False)
    for i in range(3):
        a = TAU * i / 3 + math.pi / 3
        for d in (-1, 1):
            k.pipe(thread, [spot(a + d * (0.1 + 0.3 * math.sin(math.pi * min(1, y / 185))), y, 0.35) for y in [tall * q / 24 for q in range(25)]], 1.0, 4, caps=False)
    k.turned(foot, [(23.5, 0), (23.5, 6), (21, 7.5)], 24)
    return k.node("cocoon-tower", 9.0, 0.55, 8)


def docomo_yoyogi():
    # The stepped tower by Shinjuku Gyoen: a New York skyscraper in shape, a great clock under its crown, a spire on that.
    k = Kit()
    stone = mat("dy_stone", 0xC3B6A2, 0.85)
    pane = glass(0x3F4A50)
    roof = mat("dy_roof", 0x8D857A, 0.95)
    white = mat("dy_face", 0xF3F0E4, 0.5, 0, 0xF3F0E4, 0.35)
    black = mat("tk_lacquer", 0x17140F, 0.4)
    steel = mat("dy_steel", 0xB6BDC0, 0.4, 0.4)
    c = lambda a, b, q: [(a, -b + q), (a, b - q), (a - q, b), (-a + q, b), (-a, b - q), (-a, -b + q), (-a + q, -b), (a - q, -b)]  # noqa: E731
    ruled(k, stone, pane, c(21, 17.5, 5), 0, 153, 2.7, 4.2, (0.3, 0.12), 0.5, roof, 1.4)
    ruled(k, stone, pane, c(16.6, 13, 3), 153, 177, 2.6, 4.2, (0.3, 0.12), 0.5, roof, 1.2)
    ruled(k, stone, pane, c(13, 13, 1.5), 177, 192, 2.6, 4.2, (0.3, 0.12), 0.5, roof, 1.0)
    ruled(k, stone, pane, c(10.5, 10, 1.2), 192, 206, 2.6, 4.2, (0.3, 0.12), 0.5, roof, 1.0)
    for ax, az in SIDES:
        F = facing(ax * 13.0, az * 13.0, ax, az)
        k.pipe(white, [F(0, 184.6, 0.2), F(0, 184.6, 0.75)], 7.4, 32)
        k.pipe(steel, [F(math.cos(TAU * i / 32) * 7.5, 184.6 + math.sin(TAU * i / 32) * 7.5, 0.7) for i in range(33)], 0.3, 5)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(black, [F(math.sin(a) * 5.7, 184.6 + math.cos(a) * 5.7, 0.85), F(math.sin(a) * 6.8, 184.6 + math.cos(a) * 6.8, 0.85)], 0.24, 4)
        for a, l in ((TAU * 10.15 / 12, 3.6), (TAU * 9 / 60, 5.6)):
            k.pipe(black, [F(0, 184.6, 0.95), F(math.sin(a) * l, 184.6 + math.cos(a) * l, 0.95)], 0.26, 4)
    k.box(stone, (13, 14, 13), (0, 206, 0), taper=0.7)
    k.box(steel, (9, 12, 9), (0, 220, 0), taper=0.35)
    k.pipe(steel, [(0, 230, 0), (0, 252, 0)], 0.8, 6, 0.15)
    k.pipe(steel, [(5, 206, 5), (5, 230, 5)], 0.25, 4)
    return k.node("docomo-yoyogi", 9.0, 0.5, 10)


def shibuya_109():
    # The silver cylinder at the fork of two streets in Shibuya, with the blocks behind it; its boards carry no real shop's name.
    k = Kit()
    silver = mat("s9_silver", 0xC9CDCF, 0.35, 0.5)
    seam = mat("s9_seam", 0x8F9598, 0.6, 0.3)
    red = mat("s9_red", 0xD8203A, 0.5, 0, 0xD8203A, 0.6)
    white = mat("s9_white", 0xF4F4F2, 0.5, 0, 0xF4F4F2, 0.4)
    wall_ = mat("s9_wall", 0xBDBAB4, 0.85)
    pane = glass(0x4B5C66)
    lit = mat("s9_lit", 0xFFE9C4, 0.6, 0, 0xFFE9C4, 0.8)
    x, z = -14.5, -17.5
    r = 8.6
    k.turned(silver, [(r, 5.2), (r, 38.5), (r - 0.4, 38.8), (r - 0.4, 37.6)], 40, (x, 0, z))
    k.turned(lit, [(r - 0.5, 0), (r - 0.5, 4.8)], 40, (x, 0, z))
    k.turned(white, [(r - 0.4, 4.8), (r + 1.3, 4.8), (r + 1.3, 5.7), (r, 5.8)], 40, (x, 0, z))
    k.poly(seam, *[(x + math.cos(TAU * i / 40) * r * 0.96, 37.7, z + math.sin(TAU * i / 40) * r * 0.96) for i in range(40)])
    for y in range(9, 38, 4):
        k.turned(seam, [(r + 0.02, y), (r + 0.06, y + 0.05), (r + 0.02, y + 0.14)], 40, (x, 0, z))
    for i in range(20):
        a = TAU * i / 20
        k.pipe(seam, [(x + math.cos(a) * r, 5.4, z + math.sin(a) * r), (x + math.cos(a) * r, 38.5, z + math.sin(a) * r)], 0.07, 3, caps=False)
    # Two bands of red round its head, and a tall lit board down each flank.
    k.turned(red, [(r + 0.1, 33.2), (r + 0.35, 33.3), (r + 0.35, 36.6), (r + 0.1, 36.7)], 40, (x, 0, z))
    k.turned(white, [(r + 0.36, 34.3), (r + 0.42, 34.35), (r + 0.42, 35.5), (r + 0.36, 35.55)], 40, (x, 0, z))
    body = [(-18, -9), (8, -16), (11, -12), (17, 5), (26, 1), (32, 6), (33, 14), (28, 19), (-18, 20)]
    for pts, y1 in (([(-20, -8), (-6, -24), (9, -16), (17, 5), (14, 20), (-18, 20)], 33.6), ([(14, 4), (26, 1), (32, 6), (33, 14), (28, 19), (13, 20)], 29)):
        block(k, wall_, None, pts, 0, y1, roof=seam, lip=1.0)
        for i, p in enumerate(pts):
            F, h = wall(p, pts[(i + 1) % len(pts)], middle_of(pts))
            if h < 4:
                continue
            k.facade(silver, pane, Frame(F(0, 0, 0.35), F.t, F.n), -h * 0.94, h * 0.94, 5.6, y1 - 3, max(1, round(h / 2.2)), 6, (0.05, 0.16), -0.3)
            k.poly(lit, F(-h * 0.92, 0.3, 0.12), F(h * 0.92, 0.3, 0.12), F(h * 0.92, 4.2, 0.12), F(-h * 0.92, 4.2, 0.12))
            k.box(white, (2 * h * 0.96, 1.0, 1.4), (0, 4.4, 0.6), F)
            k.box(red if i % 2 else white, (2.6, y1 * 0.5, 0.5), (h * 0.6, y1 * 0.36, 0.5), F)
    return k.node("shibuya-109", 6.0, 0.45, 14)


def wako():
    # Ginza's corner: seven storeys of pale stone swept round the crossing in a curve, with the clock tower on top.
    k = Kit()
    stone = mat("wk_stone", 0xD3C6AC, 0.88)
    pane = glass(0x46545A)
    roof = mat("wk_roof", 0x8E877B, 0.95)
    white = mat("dy_face", 0xF3F0E4, 0.5, 0, 0xF3F0E4, 0.35)
    black = mat("tk_lacquer", 0x17140F, 0.4)
    green = mat("wk_copper", 0x6F9A86, 0.6, 0.1)
    curve = [(17 - 13 + math.cos(a) * 13, 15 - 13 + math.sin(a) * 13) for a in [math.pi / 2 * i / 7 for i in range(8)]]
    pts = [(-16, -14), (17, -14), *curve, (-16, 15)]
    block(k, stone, pane, pts, 0, 6.4, 3.4, 6.4, (0.14, 0.16), 0.7, None, 0.5)
    block(k, stone, pane, pts, 6.4, 24.5, 2.4, 4.5, (0.24, 0.12), 0.7, None, 0)
    block(k, stone, pane, pts, 24.5, 28, 2.4, 3.5, (0.3, 0.26), 0.5, roof, 1.0)
    k.band(stone, pts, [(0, 23.6), (0.9, 24.2), (0.9, 24.8), (0, 25.0)])
    x, z = 8.4, 6.4
    q = math.radians(45)
    mark = k.mark()
    k.box(stone, (7.4, 4.0, 7.4), (0, 28, 0))
    k.box(stone, (6.2, 5.6, 6.2), (0, 32, 0))
    for ax, az in SIDES:
        F = facing(ax * 3.1, az * 3.1, ax, az)
        k.pipe(stone, [F(0, 34.7, 0), F(0, 34.7, 0.35)], 2.3, 24)
        k.pipe(white, [F(0, 34.7, 0.3), F(0, 34.7, 0.45)], 1.98, 24)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(black, [F(math.sin(a) * 1.5, 34.7 + math.cos(a) * 1.5, 0.48), F(math.sin(a) * 1.8, 34.7 + math.cos(a) * 1.8, 0.48)], 0.07, 4)
        for a, l in ((TAU * 10.15 / 12, 1.0), (TAU * 9 / 60, 1.55)):
            k.pipe(black, [F(0, 34.7, 0.52), F(math.sin(a) * l, 34.7 + math.cos(a) * l, 0.52)], 0.08, 4)
    k.box(stone, (7.0, 0.7, 7.0), (0, 37.5, 0))
    k.turned(green, [(2.9, 38.2), (2.7, 39.4), (1.7, 40.4), (0.5, 41.0), (0.15, 41.4), (0.06, 44.5)], 12)
    cs, sn = math.cos(q), math.sin(q)
    k.bent(mark, lambda a, y, b: (x + a * cs - b * sn, y, z + a * sn + b * cs))
    return k.node("wako", 5.0, 0.42, 16)


def super_dry_hall():
    # Asahi's beer hall by the Sumida: a black polished box that widens upward, with Philippe Starck's gold flame lying on top.
    k = Kit()
    black = mat("sd_black", 0x1C1E20, 0.18, 0.35)
    gold = mat("sd_gold", 0xE0A92E, 0.25, 0.8)
    pale = mat("sd_stair", 0xCFCBC2, 0.6)
    rows = [[(x * a, y, z * a) for x, z in ((19, -12), (19, 12), (-19, 12), (-19, -12))] for a, y in ((0.9, 0), (0.93, 6), (1.0, 14), (1.04, 21.5))]
    k.grid(black, rows, True, 20, True)
    for ax, az, half, far in ((1, 0, 12, 19), (-1, 0, 12, 19), (0, 1, 19, 12), (0, -1, 19, 12)):
        F = facing(ax * far, az * far, ax, az)
        for i in range(int(half / 2)):
            for j in range(3):
                k.pipe(pale, [F(mix(-half * 0.8, half * 0.8, i / max(1, int(half / 2) - 1)), 4 + j * 5.4, -1.6 + j * 0.65), F(mix(-half * 0.8, half * 0.8, i / max(1, int(half / 2) - 1)), 4 + j * 5.4, -0.95 + j * 0.65)], 0.42, 10)
    # The flame: a fat drop lying along the roof, its tail swept up and over.
    path = [(-20.5, 30.5, 0, 0.35), (-17, 33.2, 0.4, 1.5), (-12, 34.6, 0.6, 3.0), (-6, 34.2, 0.4, 4.6), (1, 32.4, 0, 6.0), (8, 30.8, -0.2, 6.3), (14, 30.4, -0.2, 4.9), (18, 30.8, 0, 2.6), (20.2, 31.4, 0, 0.5)]
    k.pipe(gold, [(x, y, z) for x, y, z, _ in path], [r for *_, r in path], 20, angle=70)
    k.box(gold, (4.5, 7, 3.2), (6, 21.4, 0), taper=0.8)
    return k.node("super-dry-hall", 7.0, 0.42, 16)


def fuji_tv():
    # Kenzō Tange's studio on Odaiba: two blocks joined by decks of corridors in an open silver grid, a titanium ball hung in it.
    k = Kit()
    silver = mat("ft_silver", 0xC6CCD0, 0.35, 0.5)
    pane = glass(0x5C727E)
    ball = mat("ft_ball", 0xB9C2C8, 0.22, 0.75)
    roof = mat("ft_roof", 0x9AA0A2, 0.95)
    ruled(k, silver, pane, oblong(62, 103, -35, 13), 0, 122, 3.2, 4.4, (0.16, 0.2), 0.4, roof, 1.4)
    ruled(k, silver, pane, oblong(-104, -37, -16, 14), 0, 118, 3.2, 4.4, (0.16, 0.2), 0.4, roof, 1.4)
    for x, z in ((106, -22), (106, -7), (-107, 0), (-70, -18.5), (-70, 16.5)):
        k.box(silver, (6, 128, 6), (x, 0, z))
    ruled(k, silver, pane, oblong(-90, 96, -30, 30), 0, 24, 4.4, 5, (0.12, 0.2), 0.5, roof, 1.0)
    for y in (56, 82, 107):
        k.box(silver, (99, 1.0, 29), (12.5, y, -1))
        k.box(silver, (99, 1.0, 29), (12.5, y + 5.6, -1))
        for z in (-15, 13):
            k.poly(pane, (-37, y + 1, z), (62, y + 1, z), (62, y + 5.6, z), (-37, y + 5.6, z))
    for x in (-30, -12, 6, 57):
        for z in (-14, 12):
            k.box(silver, (3.0, 89, 3.0), (x, 24, z))
    for y in (40, 69, 95):
        for z in (-14, 12):
            k.box(silver, (99, 1.6, 1.8), (12.5, y, z))
    c = (32.5, 111, -7.5)
    k.ball(ball, 16.2, c, (1, 1, 1), 36, 22, 60)
    k.turned(pane, [(16.0, -2.2), (16.5, -1.8), (16.5, 1.8), (16.0, 2.2)], 36, c)
    # The stair and escalator tubes up its front.
    k.pipe(silver, [(40, 0, -44), (40, 24, -31)], 2.6, 10)
    k.box(silver, (60, 0.8, 16), (20, 24, -34))
    return k.node("fuji-tv", 10.0, 0.5, 8)


def big_sight():
    # The conference tower at Ariake: four upside-down pyramids of titanium and glass on four legs.
    k = Kit()
    skin = mat("bs_skin", 0xA9B2BA, 0.3, 0.55)
    seam = mat("bs_seam", 0x7E878E, 0.6, 0.3)
    pane = glass(0x475A68)
    a = math.radians(-33)
    ca, sa = math.cos(a), math.sin(a)
    mark = k.mark()
    for sx in (-1, 1):
        for sz in (-1, 1):
            cx, cz = sx * 25, sz * 25
            k.box(skin, (12, 33, 12), (cx, 0, cz))
            rows = [[(cx + x * h, y, cz + z * h) for x, z in ((1, -1), (1, 1), (-1, 1), (-1, -1))] for h, y in ((6.5, 31), (24.5, 55), (24.5, 58))]
            k.grid(skin, rows, True, 15, True)
            for ax, az in SIDES:
                for i in range(9):
                    s = mix(-1, 1, i / 8)
                    k.pipe(seam, [(cx + ax * 6.5 - az * s * 6.5, 31, cz + az * 6.5 + ax * s * 6.5), (cx + ax * 24.6 - az * s * 24.5, 55, cz + az * 24.6 + ax * s * 24.5)], 0.18, 3, caps=False)
                for t in (0.3, 0.55, 0.8):
                    h = mix(6.5, 24.5, t) + 0.06
                    k.poly(pane, *[(cx + ax * (h + d) - az * s * (h * 0.94), 31 + 24 * t + d * 1.33, cz + az * (h + d) + ax * s * (h * 0.94)) for s, d in ((-1, 0), (1, 0), (1, 1.6), (-1, 1.6))])
    k.box(skin, (52, 5, 52), (0, 33, 0))
    k.box(seam, (110, 7, 90), (0, 0, 0))
    k.bent(mark, lambda x, y, z: (x * ca - z * sa, y, x * sa + z * ca))
    return k.node("big-sight", 9.0, 0.45, 10)


BUILD = {f.__name__.replace("_", "-"): f for f in (sensoji, sensoji_pagoda, hozomon, kaminarimon, zojoji_gate, tokyo_tower, tokyo_skytree, tokyo_station, diet, budokan, kabukiza, yoyogi_gym, tokyo_dome,
                                                         kokugikan, tocho, cocoon_tower, docomo_yoyogi, shibuya_109, wako, super_dry_hall, fuji_tv, big_sight)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
