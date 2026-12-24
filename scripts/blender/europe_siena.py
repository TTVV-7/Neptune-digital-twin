"""Siena for City Drive, as europe.py: the town hall with the Torre del Mangia on the Campo, and the striped cathedral.
  python europe_siena.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import corbels, crocket, cube, ogive, wall  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_windsor import teeth  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated, upright  # noqa: E402
from mason import Kit, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402

TAU = math.tau


def between(p, q, inside):
    """The wall from p to q, facing away from `inside`: ( its frame, half its width )."""
    mx, mz = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
    l = math.dist(p, q)
    nx, nz = (q[1] - p[1]) / l, -(q[0] - p[0]) / l
    if nx * (mx - inside[0]) + nz * (mz - inside[1]) < 0:
        nx, nz = -nx, -nz
    return facing(mx, mz, nx, nz), l / 2


def trifora(k, brick, pale, dark, F, s, y, h, half, n=3, d=0.0):
    """A Sienese window: three slender lights under one pointed arch, the little shield over them."""
    rise = half * 1.5
    k.poly(brick, *ogive(F, s, y - 0.1, y + h + rise + 0.35, half + 0.34, d + 0.07))
    k.poly(pale, *ogive(F, s, y, y + h + rise, half, d + 0.12))
    w = 2 * half / n
    for i in range(n):
        q = s - half + w * (i + 0.5)
        k.poly(dark, *ogive(F, q, y, y + h, w * 0.41, d + 0.18, 3))
    for i in range(1, n):
        q = s - half + w * i
        k.box(pale, (0.13, h * 0.72, 0.13), (q, y, d + 0.24), F)
    k.poly(dark, F(s - 0.2, y + h + rise * 0.62, d + 0.17), F(s - 0.2, y + h + rise * 0.3, d + 0.17), F(s, y + h + rise * 0.14, d + 0.17), F(s + 0.2, y + h + rise * 0.3, d + 0.17), F(s + 0.2, y + h + rise * 0.62, d + 0.17))
    k.box(pale, (2 * half + 0.8, 0.22, 0.3), (s, y - 0.25, d + 0.1), F)


def mangia():
    # heading 309: x to the Campo; the tower stands at the origin, the palace runs off along -z in three stretches, each turned a little to the square.
    k = Kit()
    brick, brick2, stone = mat("pp_brick", 0xA5603F, 0.93), mat("pp_brick2", 0x8E4F34, 0.94), mat("pp_stone", 0xB3AB9B, 0.94)
    pale, marble, dark = mat("pp_pale", 0xD9D2C2, 0.9), mat("pp_marble", 0xE6E0D3, 0.75), mat("pp_dark", 0x262A2D, 0.45, 0.2)
    tile, iron, gold, blue = mat("pp_tile", 0x9A6248, 0.93), mat("pp_iron", 0x2B2D2E, 0.7), mat("pp_gold", 0xC9A24C, 0.6, 0.3), mat("pp_blue", 0x54708E, 0.8)
    inside = (-18, -25)
    front = [(3.4, -4.6), (3.4, -20.3), (6.85, -39.4), (12.6, -53.5)]
    foot = -5.0
    # ---- the three stretches of the front: stone below, brick above, two rows of windows, the battlements.
    for j, (p, q) in enumerate(zip(front, front[1:])):
        F, half = between(p, q, inside)
        mid = j == 1
        top = 38.0 if mid else 28.0
        n = 4 if mid else 3
        wall(k, stone, F, -half, half, foot, 11.6, 0, 3.4)
        wall(k, brick, F, -half, half, 11.6, top, 0, 3.4)
        k.box(pale, (2 * half + 0.1, 0.3, 0.4), (0, 11.5, 0.05), F)
        k.box(pale, (2 * half + 0.1, 0.24, 0.35), (0, 22.0, 0.3), F)
        # little arches that carry the upper floor out.
        m = round(2 * half / 0.95)
        for i in range(m):
            s = mix(-half, half, (i + 0.5) / m)
            k.poly(brick2, *ogive(F, s, 19.9, 21.0, 0.34, 0.06, 2))
            k.box(brick, (0.24, 0.9, 0.5), (s + half / m, 20.1, 0.12), F)
        k.box(brick, (2 * half, 1.0, 0.5), (0, 21.0, 0.12), F)
        gap = 2 * half / n
        for i in range(n):
            s = -half + gap * (i + 0.5)
            # the ground floor: a pointed arch in dark and pale stone, a door or a barred window in it.
            k.poly(iron, *ogive(F, s, 0, 8.6, 1.95, 0.06))
            k.poly(stone, *ogive(F, s, 0, 8.35, 1.72, 0.1))
            k.poly(pale, *ogive(F, s, 5.4, 7.6, 1.2, 0.14))
            arched(k, dark, F, s, 0 if (i + j) % 2 else 1.4, 5.3, 1.25, 0.18, 8)
            hoop(k, pale, F, s, 4.05, 1.25, 0.24, 0.1, 0.2, 8)
            if (i + j) % 2 == 0:
                for t in (-0.6, 0, 0.6):
                    k.box(iron, (0.07, 3.6, 0.06), (s + t, 1.4, 0.22), F)
            trifora(k, brick2, pale, dark, F, s, 13.0, 3.3, 1.35, d=0.0)
            trifora(k, brick2, pale, dark, F, s, 22.6, 2.9, 1.3, d=0.05)
        k.box(brick, (2 * half, 0.8, 0.7), (0, top - 0.7, 0.1), F)
        k.box(pale, (2 * half + 0.1, 0.22, 0.85), (0, top + 0.05, 0.1), F)
        teeth(k, brick, F, half, top + 0.27, 0.45, 1.5, 1.0, 1.35, 0.6)
        if mid:
            k.box(brick, (2 * half, 0.7, 0.6), (0, 28.3, 0.05), F)
            # the bronze sun with its rays, a small window either side.
            k.poly(pale, *disc(F, 2.1, 0.1, 0, 33.0, 24))
            k.poly(blue, *disc(F, 1.75, 0.15, 0, 33.0, 24))
            for i in range(16):
                a = TAU * i / 16
                k.poly(gold, *[F(r * math.cos(a + t), 33.0 + r * math.sin(a + t), 0.2) for r, t in ((0.8, -0.13), (1.65, 0), (0.8, 0.13))])
            k.poly(gold, *disc(F, 0.85, 0.22, 0, 33.0, 14))
            for s in (-5.6, 5.6):
                arched(k, pale, F, s, 31.6, 34.8, 0.75, 0.06, 8)
                arched(k, dark, F, s, 31.8, 34.5, 0.52, 0.12, 8)
            # a bell gable on each corner.
            for e in (-1, 1):
                G = lambda s, y, d, e=e: F(e * (half - 1.75) + s, y, d)  # noqa: E731
                k.arch(brick, G, -1.7, 1.7, 38.2, 42.6, 0, 0.72, 40.6, None, 1.0, 8, rear=True)
                for a in (-1.7, 1.7):
                    k.poly(brick, G(a, 38.2, 0), G(a, 38.2, -1.0), G(a, 42.6, -1.0), G(a, 42.6, 0))
                k.poly(brick, G(-1.7, 42.6, 0), G(1.7, 42.6, 0), G(1.7, 42.6, -1), G(-1.7, 42.6, -1))
                for a in (-1.25, 0, 1.25):
                    k.box(brick, (0.8, 1.2, 1.0), (a, 42.6, -0.5), G)
            # the raised middle's own sides and back.
            a, b = F(-half, 0, 0), F(half, 0, 0)
            c, e = F(half, 0, -16), F(-half, 0, -16)
            for p0, p1 in ((b, c), (c, e), (e, a)):
                H, h2 = between((p0[0], p0[2]), (p1[0], p1[2]), F(0, 0, -8)[::2])
                wall(k, brick, H, -h2, h2, 26, 38.3, 0, 3.4)
                teeth(k, brick, H, h2, 38.27, 0.2, 1.5, 1.0, 1.35, 0.6)
            k.poly(tile, F(-half, 38.0, 0), F(half, 38.0, 0), F(half, 38.0, -16), F(-half, 38.0, -16))
        else:
            k.poly(tile, F(-half, 27.6, 0), F(half, 27.6, 0), F(half, 27.6, -16), F(-half, 27.6, -16))
    # its two ends and the long wings behind.
    F, half = between(front[-1], (-1.4, -61.6), inside)
    wall(k, stone, F, -half, half, foot, 11.6, 0, 3.4)
    wall(k, brick, F, -half, half, 11.6, 28.0, 0, 3.4)
    teeth(k, brick, F, half, 28.0, 0.1, 1.5, 1.0, 1.35, 0.6)
    for s in (-4, 0, 4):
        trifora(k, brick2, pale, dark, F, s, 13.0, 3.3, 1.2)
        trifora(k, brick2, pale, dark, F, s, 22.6, 2.9, 1.2)
    cube(k, brick, -30, -6, -52, 4.6, foot, 22.0, 4.0, False)
    slated(k, tile, -30.4, -5.6, -52.4, 5.0, 22.0, 26.0, 9, along="z")
    cube(k, brick2, -78, -30, -20, 4.0, foot, 16.0, 4.0, False)
    slated(k, tile, -78.4, -29.6, -20.4, 4.4, 16.0, 19.6, 8)
    for name, G, h in onto(-30, -6, -52, 4.6):
        for s in spread(-h, h, 4.6):
            for y in (4.0, 10.6, 16.6):
                k.poly(dark, G(s - 0.55, y, 0.06), G(s + 0.55, y, 0.06), G(s + 0.55, y + 2.0, 0.06), G(s - 0.55, y + 2.0, 0.06))
    for name, G, h in onto(-78, -30, -20, 4.0):
        for s in spread(-h, h, 5.0):
            for y in (3.4, 9.6):
                k.poly(dark, G(s - 0.55, y, 0.06), G(s + 0.55, y, 0.06), G(s + 0.55, y + 2.0, 0.06), G(s - 0.55, y + 2.0, 0.06))
    # ---- the tower: brick to 64 m, a crown of white stone on tall brackets, a belfry over it and the great bell in its iron cage.
    hx, hz = 4.1, 4.4
    cube(k, stone, -hx - 0.1, hx + 0.1, -hz - 0.1, hz + 0.1, foot, 11.6, 3.0, False)
    cube(k, brick, -hx, hx, -hz, hz, 11.6, 64.6, 3.0, False)
    for name, G, h in onto(-hx, hx, -hz, hz):
        # putlog holes and slits.
        for y in range(16, 64, 4):
            for s in (-2.4, 0, 2.4):
                if not (name == "E" and abs(y - 31) < 5):
                    k.poly(dark, G(s - 0.13, y, 0.04), G(s + 0.13, y, 0.04), G(s + 0.13, y + 0.26, 0.04), G(s - 0.13, y + 0.26, 0.04))
        for y in (41, 53):
            k.poly(dark, G(-0.18, y, 0.05), G(0.18, y, 0.05), G(0.18, y + 1.5, 0.05), G(-0.18, y + 1.5, 0.05))
        # the brackets: long wedges of stone, with small arches between their heads.
        H = h + 1.35
        k.grid(pale, [[G(s, y, d) for s in (-h * q, h * q)] for y, d, q in ((62.8, 0.02, 1), (64.6, 0.05, 1), (70.2, 0.85, 1 + 0.85 / h))], angle=20)
        for i in range(6):
            s = mix(-h, h, i / 5)
            t = mix(-H, H, i / 5)
            k.add(marble, [G(s - 0.22, 63.4, 0.02), G(s + 0.22, 63.4, 0.02), G(t + 0.24, 70.0, 1.35), G(t - 0.24, 70.0, 1.35), G(t - 0.24, 70.0, 0.4), G(t + 0.24, 70.0, 0.4)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)
        for i in range(5):
            s = mix(-H, H, (i + 0.5) / 5)
            w = H / 5
            k.poly(marble, G(s - w, 69.0, 1.0), G(s + w, 69.0, 1.0), G(s + w, 71.0, 1.0), G(s - w, 71.0, 1.0))
            arched(k, dark, G, s, 67.6, 70.4, w - 0.32, 1.06, 6)
        wall(k, marble, lambda s, y, d, G=G: G(s, y, d + 1.35), -H, H, 70.4, 73.2, 0, 3.0)
        k.box(pale, (2 * H + 0.3, 0.3, 0.4), (0, 70.4, 1.4), G)
        k.box(pale, (2 * H + 0.3, 0.3, 0.4), (0, 72.9, 1.4), G)
        teeth(k, marble, lambda s, y, d, G=G: G(s, y, d + 1.35), H, 73.2, 0, 1.5, 0.9, 1.7, 0.6)
    k.poly(pale, (-5.4, 73.0, -5.7), (5.4, 73.0, -5.7), (5.4, 73.0, 5.7), (-5.4, 73.0, 5.7))
    b0, b1 = 2.75, 2.95
    for name, G, h in onto(-b0, b0, -b1, b1):
        k.arch(marble, G, -h, h, 73.0, 82.6, 0, 1.05, 79.4, 75.4, 1.0, 10, (0.24, 0.12), dark)
        k.box(pale, (2 * h + 0.5, 0.3, 0.5), (0, 77.8, 0.05), G)
        for e in (-1, 1):
            k.box(marble, (0.8, 9.6, 0.4), (e * (h - 0.4), 73.0, 0.1), G)
        corbels(k, marble, G, h, 83.2, 0.7, 0.95, 1.2, 0.3)
        wall(k, marble, lambda s, y, d, G=G: G(s, y, d + 0.7), -h - 0.7, h + 0.7, 83.2, 84.6, 0, 3)
        teeth(k, marble, lambda s, y, d, G=G: G(s, y, d + 0.7), h + 0.7, 84.6, 0, 1.1, 0.8, 1.35, 0.45)
    k.poly(pale, (-3.4, 84.4, -3.6), (3.4, 84.4, -3.6), (3.4, 84.4, 3.6), (-3.4, 84.4, 3.6))
    for i in range(4):
        a = TAU * (i + 0.5) / 4
        k.pipe(iron, [(1.7 * math.cos(a), 84.4, 1.7 * math.sin(a)), (1.6 * math.cos(a), 88.0, 1.6 * math.sin(a)), (0.9 * math.cos(a), 89.6, 0.9 * math.sin(a)), (0, 90.2, 0)], 0.1, 4, caps=False)
    k.turned(iron, [(1.15, 85.6), (0.95, 86.2), (0.72, 87.4), (0.55, 88.0), (0.05, 88.3)], 12)
    k.pipe(iron, [(0, 90, 0), (0, 94, 0)], 0.06, 4)
    k.grid(gold, [[(0, 92.6 + dy, 0.05 + 1.1 * i / 3) for i in range(4)] for dy in (0, 0.7)])
    # the clock.
    G = facing(hx, 0, 1, 0)
    k.poly(marble, *disc(G, 2.3, 0.08, 0, 31.0, 28))
    k.grid(pale, [disc(G, r, d, 0, 31.0, 28) for r, d in ((2.35, 0.1), (2.35, 0.24), (2.1, 0.24), (2.1, 0.1))], True, 30)
    for i in range(12):
        a = TAU * i / 12
        k.poly(iron, *[G(r * math.cos(a + t), 31.0 + r * math.sin(a + t), 0.12) for r, t in ((1.6, -0.04), (1.95, -0.04), (1.95, 0.04), (1.6, 0.04))])
    k.pipe(iron, [G(0.25, 30.9, 0.2), G(-1.7, 31.5, 0.2)], 0.07, 4)
    # ---- the chapel at its foot: an open loggia of white marble, statues on its piers.
    x0, x1, z0, z1 = 4.2, 10.4, -4.9, 4.5
    for name, H, h in onto(x0, x1, z0, z1):
        if name == "W":
            wall(k, gold, H, -h, h, 0, 12, 0.0, 3)
            continue
        half = h - 1.75
        k.arch(marble, H, -h, h, foot, 12.2, 0, half, 7.6, 0.6, 1.5, 12, (0.4, 0.16), rear=True)
        k.box(pale, (2 * h + 0.3, 0.35, 0.5), (0, 7.4, 0.1), H)
        k.cornice(marble, H, -h - 0.1, h + 0.1, [(0, 12.0), (0.3, 12.1), (0.3, 13.4), (0.75, 13.8), (0.75, 14.2), (-0.4, 14.3)])
        for i in range(7):
            k.poly(gold, *disc(H, 0.3, 0.34, mix(-h + 0.8, h - 0.8, i / 6), 12.8, 8))
        for e in (-1, 1):
            k.box(marble, (1.5, 14.0 - foot, 0.4), (e * (h - 0.8), foot, 0.1), H)
            for y in (1.6, 4.6):
                k.box(pale, (1.1, 0.25, 0.6), (e * (h - 0.8), y - 0.25, 0.4), H)
                x, _, z = H(e * (h - 0.8), 0, 0.55)
                statue(k, marble, (x, y, z), 1.9, None, triangles=260)
        k.box(iron, (2 * half, 1.0, 0.08), (0, 0.6, -0.3), H)
    k.poly(marble, (x0, 0.6, z0), (x1, 0.6, z0), (x1, 0.6, z1), (x0, 0.6, z1))
    k.poly(gold, (x0, 12.0, z0), (x1, 12.0, z0), (x1, 12.0, z1), (x0, 12.0, z1))
    k.grid(tile, [[(mix(x0 - 0.4, (x0 + x1) / 2, q) if a < 0 else mix(x1 + 0.4, (x0 + x1) / 2, q), y, mix(z0 - 0.4, 0, q) if b < 0 else mix(z1 + 0.4, 0, q)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, y in ((0, 14.3), (0.96, 16.2))], True, 20)
    # the white posts and rails that keep the square off the wall.
    P = [(p[0] + 7.5 if i else p[0] + 11, p[1]) for i, p in enumerate(front)]
    for (ax, az), (bx, bz) in zip(P, P[1:]):
        n = round(math.dist((ax, az), (bx, bz)) / 3.4)
        for i in range(n):
            x, z = mix(ax, bx, i / n), mix(az, bz, i / n)
            k.turned(marble, [(0.22, -2), (0.22, 0.95), (0.27, 1.0), (0.2, 1.3), (0.02, 1.4)], 8, (x, 0, z), angle=40)
    return k.node("torre-del-mangia", 6.0, 0.5, 12)


def duomo():
    # heading 217: x to the west front, z to the north-west; the bell tower stands on the south flank, at z = -17.
    k = Kit()
    white, green, pink = mat("sd_white", 0xE8E1D2, 0.85), mat("sd_green", 0x343D3B, 0.85), mat("sd_pink", 0xD0A08C, 0.85)
    cream, dark, glass = mat("sd_cream", 0xDCCFB6, 0.88), mat("sd_dark", 0x24292D, 0.5, 0.2), mat("sd_glass", 0x6F9DC4, 0.25, 0.3)
    gold, mosaic, robe = mat("sd_gold", 0xDDAE3C, 0.45, 0.45), mat("sd_mosaic", 0xE0B647, 0.55, 0.3), mat("sd_robe", 0x3D5F96, 0.8)
    crimson, wood, bronze = mat("sd_crimson", 0x9A4552, 0.8), mat("sd_wood", 0x6A3D25, 0.8), mat("sd_bronze", 0x4B5B4E, 0.6, 0.35)
    lead, tile = mat("sd_lead", 0x7D8389, 0.65, 0.2), mat("sd_tile", 0xA17556, 0.94)
    low = -5.6
    whole = k.mark()

    def striped(F, s0, s1, y0, y1, every=1.45, thin=0.3, d=0.0, step=3.4):
        """White marble with thin courses of dark green."""
        wall(k, white, F, s0, s1, y0, y1, d, step)
        y = math.ceil(y0 / every) * every
        n = max(1, round((s1 - s0) / 9))
        while y + thin < y1:
            k.grid(green, [[F(mix(s0, s1, i / n), q, d + 0.035) for i in range(n + 1)] for q in (y, y + thin)], angle=20)
            y += every

    def saint(F, s, y, h, m, d, lean=0.0):
        """Someone in the mosaic: a robe, a face, a halo."""
        k.poly(cream, *disc(F, h * 0.2, d, s + lean, y + h * 0.84, 10))
        k.poly(m, *[F(s + a * h, y + b * h, d + 0.03) for a, b in ((-0.34, 0), (0.34, 0), (0.3, 0.26), (0.2 + lean / h, 0.62), (0.08 + lean / h, 0.74), (-0.08 + lean / h, 0.74), (-0.2 + lean / h, 0.62), (-0.3, 0.26))])
        k.poly(pink, *disc(F, h * 0.11, d + 0.06, s + lean, y + h * 0.83, 8))

    def bifora(F, s, y0, y1, half, d=0.0):
        k.poly(cream, *ogive(F, s, y0 - 0.2, y1 + 0.5, half + 0.35, d + 0.07))
        k.poly(white, *ogive(F, s, y0, y1, half, d + 0.12))
        for e in (-0.5, 0.5):
            k.poly(dark, *ogive(F, s + e * half, y0, y1 - half * 1.05, half * 0.4, d + 0.17, 3))
        k.poly(dark, *disc(F, half * 0.32, d + 0.17, s, y1 - half * 0.85, 8))

    def gable(F, s, half, y0, y1, m, inner, d=0.0, knobs=5, fill=None):
        """A steep gable, its field let in, leaves up its two edges."""
        k.add(m, [F(s - half, y0, d), F(s + half, y0, d), F(s, y1, d), F(s - half, y0, d - 0.7), F(s + half, y0, d - 0.7), F(s, y1, d - 0.7)], [(0, 1, 2), (1, 4, 5, 2), (0, 2, 5, 3), (3, 5, 4)], 20)
        g = (y1 - y0) / half
        w = 0.42
        k.poly(inner, F(s - half + w * 2.2, y0 + w, d + 0.06), F(s + half - w * 2.2, y0 + w, d + 0.06), F(s, y0 + w + (half - w * 2.2) * g, d + 0.06))
        for e in (-1, 1):
            for i in range(knobs):
                t = (i + 0.5) / knobs
                k.ball(m, 0.24, F(s + e * half * (1 - t), y0 + (y1 - y0) * t + 0.12, d - 0.3), segs=5, rings=3)

    # ---- the steps all round, the west front's wall.
    for i in range(6):
        k.box(cream, (24 - 1.1 * i, 0.3, 40 - 2.2 * i), (46, -1.8 + 0.3 * i, 0))
    k.box(cream, (24, 3.8, 40), (46, low, 0))
    F = facing(48, 0, 1, 0)
    wall(k, white, F, -14, 14, low, 22, 0, 3.4)
    for s, half, door in ((-8.6, 2.55, wood), (0, 2.75, bronze), (8.6, 2.55, wood)):
        # the doorway, splayed: ring inside ring of white and pink, columns down its sides.
        for i, (r, d, m) in enumerate(((half + 1.35, 0.9, cream), (half + 1.0, 0.75, pink), (half + 0.65, 0.6, white), (half + 0.3, 0.45, pink), (half, 0.3, white))):
            y = 9.6
            if i == 0:
                k.box(white, (0.5, 14.6, 1.2), (s - r - 0.1, 0, 0.5), F)
                k.box(white, (0.5, 14.6, 1.2), (s + r + 0.1, 0, 0.5), F)
            hoop(k, m, F, s, y, r - 0.35, 0.35, d - 0.4, d, 14)
            for e in (-1, 1):
                x, _, z = F(s + e * (r - 0.18), 0, d - 0.2)
                k.turned(m, [(0.26, 0), (0.26, 0.5), (0.17, 0.7), (0.17, 8.6), (0.3, 9.2), (0.3, 9.6)], 8, (x, 0, z), angle=40)
        arched(k, white, F, s, 0, 9.6 + half - 0.35, half - 0.35, 0.06, 14)
        k.box(cream, (2 * half - 0.3, 0.6, 0.4), (s, 8.7, 0.2), F)
        k.poly(door, F(s - 1.55, 0, 0.2), F(s + 1.55, 0, 0.2), F(s + 1.55, 7.4, 0.2), F(s - 1.55, 7.4, 0.2))
        for a in range(2):
            for b in range(5):
                q, y = s + (a - 0.5) * 1.5, 0.4 + 1.4 * b
                k.box(door, (1.1, 1.05, 0.08), (q, y, 0.24), F)
        if s == 0:
            # the sun of the town's saint.
            for i in range(20):
                a = TAU * i / 20
                k.poly(bronze, *[F(r * math.cos(a + t), 10.9 + r * math.sin(a + t), 0.24) for r, t in ((0.6, -0.12), (1.45, 0), (0.6, 0.12))])
            k.poly(bronze, *disc(F, 0.7, 0.28, 0, 10.9, 12))
            for i in range(7):
                a = math.pi * (i + 0.5) / 7
                k.poly(green, *[F(r * math.cos(a + t), 9.7 + r * math.sin(a + t), 0.12) for r, t in ((1.9, -0.1), (2.35, -0.1), (2.35, 0.1), (1.9, 0.1))])
        else:
            k.grid(cream, [disc(F, r, d, s, 10.7, 14) for r, d in ((0.9, 0.1), (0.9, 0.22), (0.6, 0.22), (0.6, 0.1))], True, 30)
        gable(F, s, half + 1.75, 14.2, 21.4, white, pink, 0.95, 6)
        k.poly(white, *disc(F, 0.95, 1.08, s, 16.6, 14))
        k.poly(robe if s == 0 else cream, *disc(F, 0.7, 1.14, s, 16.6, 12))
        x, _, z = F(s, 0, 0.6)
        statue(k, white, (x, 21.4, z), 1.9, None, triangles=280)
    # triangles of coloured marble between the gables.
    for s in (-4.3, 4.3):
        k.poly(green, F(s - 2.6, 21.3, 0.1), F(s + 2.6, 21.3, 0.1), F(s, 15.0, 0.1))
        k.poly(pink, F(s - 1.9, 20.9, 0.16), F(s + 1.9, 20.9, 0.16), F(s, 16.4, 0.16))
        k.poly(white, *disc(F, 0.7, 0.2, s, 19.3, 10))
        k.box(white, (0.7, 22, 1.5), (s, 0, 0.3), F)
        crocket(k, white, *F(s, 21.6, 0.7), 0.4, 3.2, 2)
    for y, h, d, m in ((21.6, 0.35, 0.9, white), (21.95, 0.4, 0.7, green), (22.35, 0.35, 1.05, white)):
        k.box(m, (28.6, h, d), (0, y, d / 2 - 0.2), F)
    # ---- over that: the great round window in its square of carved heads, arcades either side.
    wall(k, white, F, -5.6, 5.6, 22.6, 36.4, 0, 3.4)
    k.box(pink, (10.4, 12.6, 0.3), (0, 23.2, 0.05), F)
    k.box(white, (8.6, 10.8, 0.35), (0, 24.1, 0.1), F)
    for i in range(12):
        t = mix(-4.75, 4.75, i / 11)
        for y in (23.65, 35.3):
            k.ball(white, 0.32, F(t, y, 0.3), (1, 1.25, 1), 6, 4)
        for e in (-1, 1):
            k.ball(white, 0.32, F(e * 4.75, mix(23.65, 35.3, i / 11), 0.3), (1, 1.25, 1), 6, 4)
    y = 29.4
    k.poly(glass, *disc(F, 3.35, 0.34, 0, y, 28))
    k.grid(white, [disc(F, r, d, 0, y, 28) for r, d in ((3.95, 0.28), (3.95, 0.5), (3.6, 0.62), (3.3, 0.5), (3.3, 0.34))], True, 30)
    k.grid(pink, [disc(F, r, 0.36, 0, y, 28) for r in (4.25, 3.95)], True)
    for i in range(-3, 4):
        q = 0.9 * i
        h = math.sqrt(3.35 ** 2 - q * q)
        k.box(dark, (0.1, 2 * h, 0.06), (q, y - h, 0.38), F)
        k.box(dark, (2 * h, 0.1, 0.06), (0, y + q - 0.05, 0.38), F)
    k.box(white, (11.8, 0.5, 0.9), (0, 36.2, 0.2), F)
    # the gold gable, its picture, the angel on top, a pinnacle each side.
    gable(F, 0, 5.7, 36.7, 45.6, white, mosaic, 0.35, 8)
    for s, yy, h, m, lean in ((-0.95, 38.6, 2.5, white, 0.12), (0.95, 38.6, 2.7, robe, -0.12), (-2.7, 37.5, 1.5, crimson, 0.2), (2.7, 37.5, 1.5, crimson, -0.2), (-1.45, 37.3, 1.25, bronze, 0.1), (1.45, 37.3, 1.25, robe, -0.1), (0, 37.3, 1.1, cream, 0), (-3.7, 37.3, 1.0, robe, 0.1), (3.7, 37.3, 1.0, bronze, -0.1)):
        saint(F, s, yy, h, m, 0.43, lean)
    x, _, z = F(0, 0, 0)
    statue(k, white, (x, 45.7, z), 2.4, None, wings=True, triangles=460)
    for e in (-1, 1):
        k.box(white, (1.5, 22.4, 1.8), (e * 6.3, 22.4, 0), F)
        for y in (26.4, 30.6, 34.8, 39.4):
            k.box(pink, (1.0, 2.6, 0.1), (e * 6.3, y - 3.2, 0.9), F)
            k.box(white, (1.9, 0.35, 2.2), (e * 6.3, y, 0), F)
        x, _, z = F(e * 6.3, 0, 0)
        crocket(k, white, x, 41.8, z, 0.95, 8.4, 4)
        # the arcade and its small gold gable.
        A = lambda s, y, d, e=e: F(e * 9.2 + s, y, d)  # noqa: E731
        k.box(white, (4.6, 0.5, 1.6), (0, 22.7, -0.1), A)
        k.poly(dark, A(-2.3, 23.2, -0.6), A(2.3, 23.2, -0.6), A(2.3, 27.2, -0.6), A(-2.3, 27.2, -0.6))
        for i in range(5):
            k.column(white, A, -2.2 + 1.1 * i, 0.3, 23.2, 26.2, 0.15, 6)
        for i in range(4):
            q = -1.65 + 1.1 * i
            k.poly(white, A(q - 0.55, 26.2, 0.3), A(q - 0.4, 26.2, 0.3), A(q - 0.3, 26.75, 0.3), A(q, 27.0, 0.3), A(q, 27.6, 0.3), A(q - 0.55, 27.6, 0.3))
            k.poly(white, A(q + 0.55, 26.2, 0.3), A(q + 0.4, 26.2, 0.3), A(q + 0.3, 26.75, 0.3), A(q, 27.0, 0.3), A(q, 27.6, 0.3), A(q + 0.55, 27.6, 0.3))
        k.box(white, (4.8, 0.45, 1.4), (0, 27.6, -0.2), A)
        gable(A, 0, 2.35, 28.0, 32.6, white, mosaic, 0.2, 4)
        for s, m in ((-0.62, robe), (0.05, white), (0.66, crimson)):
            saint(A, s, 28.7, 1.5 if m is white else 1.2, m, 0.28)
        crocket(k, white, *A(0, 32.6, -0.1), 0.24, 2.4, 1)
        # the corner towers: a pier with an open stage and a cluster of pinnacles.
        T = lambda s, y, d, e=e: F(e * 13.2 + s, y, d - 0.6)  # noqa: E731
        k.box(white, (3.6, 26.0 - low, 3.6), (0, low, 0), T)
        for y, h in ((5.0, 0.35), (9.6, 0.7), (14.2, 0.35), (21.6, 1.1), (25.8, 0.5)):
            k.box(white, (4.1, h, 4.1), (0, y, 0), T)
        for y in (0.8, 1.9, 3.0, 4.1, 6.4, 7.5):
            k.box(green, (3.64, 0.3, 3.64), (0, y, 0), T)
        for y0, y1 in ((10.6, 13.8), (15.0, 21.0)):
            k.poly(pink, *ogive(T, 0, y0, y1, 1.0, 1.86))
            k.poly(white, *ogive(T, 0, y0, y1 - 0.4, 0.7, 1.9))
        for a in (-1, 1):
            for b in (-1, 1):
                k.box(white, (0.75, 9.4, 0.75), (a * 1.3, 26, b * 1.3), T)
                crocket(k, white, *T(a * 1.4, 35.2, b * 1.4), 0.42, 4.4, 2)
        k.box(dark, (1.7, 7.4, 1.7), (0, 26, 0), T)
        for q in (-0.0,):
            k.column(pink, T, q, 1.5, 26.2, 32.4, 0.17, 7)
        k.box(white, (3.6, 2.2, 3.6), (0, 33.2, 0), T)
        x, _, z = T(0, 0, 0)
        k.turned(white, [(1.15, 35.4), (1.15, 38.0), (1.45, 38.3), (0.9, 38.7), (0.7, 39.8), (0.95, 40.1), (0.1, 43.0)], 8, (x, 0, z), angle=25, turn=math.pi / 8)
        for i in range(0, 8, 2):
            a = TAU * i / 8
            k.poly(dark, *ogive(facing(x + 1.07 * math.cos(a), z + 1.07 * math.sin(a), math.cos(a), math.sin(a)), 0, 35.8, 37.6, 0.26, 0.05, 2))
        statue(k, white, tuple(T(0, 22.7, 2.0)), 2.0, None, triangles=260)
    # ---- the body: striped aisles, the clerestory over them, transepts, choir.
    for e in (-1, 1):
        S = facing(26.5, e * 14.2, 0, e)
        striped(S, -21.5, 21.5, low, 17.4)
        k.box(cream, (43, 0.6, 0.8), (0, 17.2, 0.1), S)
        k.box(cream, (43, 0.5, 0.5), (0, 0.6, 0.1), S)
        C = facing(26.5, e * 6.6, 0, e)
        striped(C, -21.5, 21.5, 19.0, 29.6)
        k.box(cream, (43, 0.6, 0.9), (0, 29.4, 0.1), C)
        k.poly(tile, *[(x, y, e * z) for x, y, z in ((48, 17.8, 14.4), (5, 17.8, 14.4), (5, 20.6, 6.6), (48, 20.6, 6.6))])
        for i, s in enumerate(spread(-21.5, 21.5, 7.2)):
            bifora(S, s, 6.6, 13.6, 1.25)
            bifora(C, s, 21.8, 27.6, 1.15)
            k.box(white, (1.1, 17.4 - low, 0.7), (s + 3.6, low, 0.2), S)
            for y in range(1, 12):
                k.box(green, (1.12, 0.3, 0.72), (s + 3.6, 1.45 * y, 0.2), S)
            crocket(k, white, *S(s + 3.6, 17.8, 0.1), 0.42, 3.6, 2)
        T0 = [(-20, 8, e * 6.0, e * 27.0)]
        for x0, x1, za, zb in T0:
            z0, z1 = min(za, zb), max(za, zb)
            for name, G, h in onto(x0, x1, z0, z1):
                if (name == "S") == (e < 0) and name in "NS":
                    continue
                striped(G, -h, h, low, 23.6)
                k.box(cream, (2 * h, 0.6, 0.8), (0, 23.4, 0.1), G)
                for s in spread(-h, h, 7.0):
                    if name in "NS" or abs(G(s, 0, 0)[2]) > 15:
                        bifora(G, s, 9.6, 18.0, 1.4)
            slated(k, tile, x0 - 0.3, x1 + 0.3, z0, z1, 23.8, 27.6, 6, along="z")
    slated(k, tile, 3.0, 47.6, -7.0, 7.0, 29.9, 32.6, 0)
    for name, G, h in onto(-44, -20, -13.2, 13.2):
        if name != "E":
            striped(G, -h, h, low - 6, 24.0)
            k.box(cream, (2 * h, 0.6, 0.8), (0, 23.8, 0.1), G)
            for s in spread(-h, h, 7.0):
                bifora(G, s, 10.0, 18.6, 1.4)
    slated(k, tile, -44.3, -19.8, -13.5, 13.5, 24.2, 29.0, 7)
    B = facing(-44, 0, -1, 0)
    k.poly(white, B(-6.8, 24, 0.05), B(6.8, 24, 0.05), B(6.8, 31, 0.05), B(0, 35.4, 0.05), B(-6.8, 31, 0.05))
    k.poly(glass, *disc(B, 2.7, 0.12, 0, 28.6, 20))
    k.grid(white, [disc(B, r, d, 0, 28.6, 20) for r, d in ((3.2, 0.06), (3.2, 0.3), (2.7, 0.3), (2.7, 0.12))], True, 30)
    # ---- the dome over the crossing: a drum of two arcades, ribs of lead, the lantern and the gold ball.
    at = (-6, 0, 0)
    k.turned(white, [(9.4, 22), (9.4, 29.4)], 12, at, angle=20)
    for y, r, h in ((29.4, 9.2, 4.0), (34.2, 8.6, 3.4)):
        k.turned(cream, [(r + 0.3, y - 0.1), (r + 0.5, y + 0.2), (r + 0.1, y + 0.4)], 24, at, angle=30)
        k.turned(dark, [(r - 0.8, y + 0.2), (r - 0.8, y + h)], 24, at)
        for i in range(24):
            a = TAU * i / 24
            k.pipe(white, [(-6 + r * math.cos(a), y + 0.3, r * math.sin(a)), (-6 + r * math.cos(a), y + h, r * math.sin(a))], 0.2, 5, caps=False)
        k.turned(white, [(r + 0.25, y + h - 0.7), (r + 0.25, y + h + 0.3), (r + 0.55, y + h + 0.5), (r + 0.3, y + h + 0.8), (r - 1, y + h + 0.9)], 24, at, angle=30)
    prof = [(8.4 * math.cos(t), 38.4 + 8.2 * math.sin(t)) for t in (math.pi / 2 * i / 9 * 0.93 for i in range(10))]
    k.turned(lead, prof, 24, at, angle=40)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(lead, [(-6 + (r + 0.05) * math.cos(a), y, (r + 0.05) * math.sin(a)) for r, y in prof], 0.13, 3, caps=False)
    k.turned(white, [(1.9, 46.2), (1.9, 47.0), (1.5, 47.2), (1.4, 50.6), (1.9, 51.0), (1.9, 51.4), (1.1, 52.0), (0.7, 53.4), (0.1, 54.0)], 10, at, angle=30)
    for i in range(6):
        a = TAU * i / 6
        arched(k, dark, facing(-6 + 1.42 * math.cos(a), 1.42 * math.sin(a), math.cos(a), math.sin(a)), 0, 47.6, 50.2, 0.36, 0.06, 6)
    k.ball(gold, 0.6, (-6, 54.4, 0), segs=10, rings=7)
    k.pipe(gold, [(-6, 54.8, 0), (-6, 57.0, 0)], 0.08, 4)
    k.pipe(gold, [(-6, 56.2, -0.6), (-6, 56.2, 0.6)], 0.07, 4)
    # ---- the bell tower: black on white course by course, one light more on each floor.
    cx, cz, h = 10.0, -17.2, 3.75
    for name, G, half in onto(cx - h, cx + h, cz - h, cz + h):
        y, i = low, 0
        while y < 65.9:
            t = min(66.0, y + (0.82 if i % 2 == 0 else 0.74))
            wall(k, white if i % 2 == 0 else green, G, -half, half, y, t, 0, 3.8)
            y, i = t, i + 1
        for j in range(6):
            y, n = 27.0 + 6.4 * j, j + 1
            w = min(0.52, 2.6 / n)
            span = n * (2 * w + 0.16)
            k.box(white, (span + 0.7, 4.1, 0.16), (0, y - 0.3, 0.06), G)
            for q in range(n):
                s = -span / 2 + (q + 0.5) * span / n
                arched(k, dark, G, s, y, y + 3.2, w, 0.18, 6)
            for q in range(1, n):
                k.box(cream, (0.14, 2.6, 0.14), (-span / 2 + q * span / n, y, 0.22), G)
            k.box(white, (2 * half + 0.35, 0.34, 0.4), (0, y - 1.3, 0.06), G)
        k.box(white, (2 * half + 0.9, 0.6, 0.9), (0, 65.6, 0.2), G)
        n = 5
        for q in range(n):
            s = mix(-half + 0.6, half - 0.6, q / (n - 1))
            k.box(white if q % 2 else green, (0.85, 1.3, 0.5), (s, 66.2, 0.1), G)
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(white, (1.3, 2.6, 1.3), (cx + a * (h - 0.4), 66.2, cz + b * (h - 0.4)))
            k.turned(white, [(1.05, 68.8), (0.06, 73.4)], 4, (cx + a * (h - 0.4), 0, cz + b * (h - 0.4)), turn=math.pi / 4, angle=20)
    for j in range(8):
        r0, r1 = 4.4 * (1 - j / 8), 4.4 * (1 - (j + 1) / 8)
        k.turned(white if j % 2 else green, [(r0, 66.4 + 1.3 * j), (r1, 67.7 + 1.3 * j)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    k.pipe(gold, [(cx, 76.6, cz), (cx, 80.0, cz)], 0.08, 4)
    k.pipe(gold, [(cx, 79.0, cz - 0.6), (cx, 79.0, cz + 0.6)], 0.07, 4)
    k.ball(gold, 0.35, (cx, 77.0, cz), segs=8, rings=5)
    # it all stands 1.7 m over the square, up its steps.
    k.bent(whole, lambda x, y, z: (x, y + 1.75, z))
    return k.node("duomo-siena", 6.0, 0.5, 12)


BUILD = {"torre-del-mangia": mangia, "duomo-siena": duomo}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
