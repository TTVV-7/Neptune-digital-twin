"""More of Dublin for City Drive, as europe.py: the Spire and the General Post Office on O'Connell Street, and the Samuel Beckett Bridge,
a harp laid on its side ( its road runs as icon-places.js's `deck` says ).
  python europe_dublin.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bridges import fence as railing, level, ribbon, run  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_north import fence  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing, statue  # noqa: E402
from rome import giant  # noqa: E402


def spire():
    # 121 m of steel, 3 m across at the pavement and no thicker than a wrist at the top.
    k = Kit()
    steel, tip, bronze = mat("sp_steel", 0xC3C9CD, 0.28, 0.75), mat("sp_tip", 0xE9EEF2, 0.2, 0.5), mat("sp_bronze", 0x6E5B3E, 0.45, 0.6)
    ring = [(mix(1.5, 0.075, y / 121.2), y) for y in (0.1, 1.2, 10, 24, 40, 58, 76, 94, 109)]
    k.turned(steel, ring, 20, (0, 0, 0), angle=40)
    k.turned(tip, [ring[-1], (0.12, 115), (0.075, 121.2), (0.01, 121.3)], 10, (0, 0, 0), angle=40)
    for y in (10, 24, 40, 58, 76, 94):
        r = mix(1.5, 0.075, y / 121.2)
        k.turned(bronze, [(r + 0.004, y - 0.03), (r + 0.012, y), (r + 0.004, y + 0.03)], 16, (0, 0, 0), angle=50)
    k.turned(bronze, [(3.6, -0.4), (3.6, 0.1), (3.4, 0.14), (1.52, 0.14)], 28, (0, 0, 0), angle=40)
    return k.node("dublin-spire", 1.0, 0.5, 12)


def post_office():
    # The front to O'Connell Street is at +x: six fluted columns, three statues over the gable, the flag behind.
    k = Kit()
    granite, stone, base = mat("gp_granite", 0xA9A69D, 0.93), mat("gp_stone", 0xC9C5B8, 0.9), mat("gp_base", 0x94918A, 0.95)
    dark, sash, lead = mat("gp_glass", 0x272C31, 0.35, 0.2), mat("gp_sash", 0xD9D6CB, 0.85), mat("gp_lead", 0x6E747A, 0.8, 0.1)
    bronze = mat("gp_bronze", 0x39443F, 0.6, 0.3)
    H = 14.4
    x0, x1, z0, z1 = -51.5, 53.5, -32.5, 33.0
    block(k, granite, x0, x1, z0, z1, H, -1)
    for name, F, half in onto(x0, x1, z0, z1):
        front = F(0, 0, 1)[0] > x1
        k.box(base, (2 * half + 0.3, 1.1, 0.3), (0, 0, 0.0), F)
        for y in (1.9, 2.7, 3.5, 4.3, 5.1):
            # (Its ground floor laid in deep courses.)
            k.box(base, (2 * half, 0.07, 0.06), (0, y, 0.0), F)
        k.cornice(stone, F, -half, half, [(0, 5.7), (0.35, 5.9), (0.35, 6.3), (0, 6.5)])
        k.cornice(stone, F, -half - 0.4, half + 0.4, [(0, 12.5), (0.3, 12.7), (1.0, 13.5), (1.0, 14.0), (0, 14.3)])
        fence(k, stone, F, -half, half, 14.3, 1.3, 0.2, 1.4)
        for s in spread(-half + 2.2, half - 2.2, 4.1):
            if front and abs(s) < 12:
                continue
            if front:
                pane(k, sash, dark, F, s, 1.7, 0.75, 3.1, 0.16)
            else:
                # (Shops down the sides, under the arcade's arches.)
                bowed(k, dark, stone, F, s, 0.3, 4.9, 1.35, 0.25, False, 8)
            pane(k, stone, dark, F, s, 7.2, 0.72, 2.5, 0.22)
            k.box(stone, (2.3, 0.25, 0.5), (s, 10.1, 0.2), F)
            pane(k, stone, dark, F, s, 10.9, 0.66, 1.15, 0.16)
    block(k, lead, x0 + 9, x1 - 9, z0 + 9, z1 - 9, 17.0, H - 1)
    for a, b in ((-1, 1), (1, 1)):
        k.box(granite, (1.4, 3.6, 5), (a * 22, H, b * 12))
    # The porch.
    F = facing(53.5, 0.25, 1, 0)
    for i in range(3):
        k.box(base, (25 + 0.7 * (3 - i), 0.18, 7.2 + 0.7 * (3 - i)), (0, i * 0.18 - 0.02, 3.0), F)
    for i in range(6):
        giant(k, stone, F, -10.2 + i * 4.08, 5.6, 0.5, 11.9, 0.72, 16)
    for s in (-10.2, 10.2):
        k.box(stone, (1.3, 11.4, 0.7), (s, 0.5, 0.3), F)
    for i in range(5):
        s = -8.16 + i * 4.08
        bowed(k, dark, stone, off(F, 0.04), s, 0.6, 5.0, 1.1, 0.3, True, 10)
        bowed(k, dark, stone, off(F, 0.04), s, 7.0, 10.3, 0.85, 0.24, True, 8)
    k.box(stone, (22.6, 1.0, 6.6), (0, 11.8, 3.1), F)
    k.box(granite, (22.4, 1.1, 6.4), (0, 12.8, 3.1), F)
    # (Garlands along the frieze.)
    for i in range(9):
        k.pipe(stone, [F(-9.6 + i * 2.4 + q, 13.6 - 0.45 * (1 - (q / 0.9) ** 2), 6.36) for q in (-0.9, -0.45, 0, 0.45, 0.9)], 0.1, 4)
    k.box(stone, (24.0, 0.5, 8.0), (0, 13.9, 3.2), F)
    k.poly(granite, F(-11.4, 14.4, 6.3), F(11.4, 14.4, 6.3), F(0, 18.2, 6.3))
    for s in (-1, 1):
        k.poly(lead, *[F(s * u, y, d) for u, y, d in ((12.0, 14.4, 7.2), (0, 18.8, 7.2), (0, 18.8, -6.0), (12.0, 14.4, -6.0))])
        k.pipe(stone, [F(s * 11.9, 14.5, 6.8), F(0, 18.7, 6.8)], 0.34, 4)
    for s, y in ((-11.2, 14.6), (0, 18.6), (11.2, 14.6)):
        k.box(stone, (1.5, 0.9, 1.5), (s, y, 6.2), F)
        statue(k, bronze if s else stone, F(s, y + 0.9, 6.2), 3.0, 0.0, triangles=700)
    k.pipe(stone, [F(3.0, 15, 1.0), F(3.0, 26.5, 1.0)], [0.1, 0.05], 6)
    for i, c in enumerate((0x169B62, 0xF4F4F0, 0xF08A2E)):
        a, b = 3.0 + i * 0.95, 3.95 + i * 0.95
        k.poly(mat("gp_flag%d" % i, c, 0.9), F(a, 24.6 - i * 0.12, 1.0 + 0.1 * i), F(b, 24.5 - i * 0.12, 1.1 + 0.1 * i), F(b, 26.3 - i * 0.12, 1.1 + 0.1 * i), F(a, 26.4 - i * 0.12, 1.0 + 0.1 * i))
    return k.node("dublin-gpo", 6.0, 0.5, 12)


def beckett():
    # Its bent white mast stands near the south bank ( -x ) and leans out over the river: thin strings before, thick stays behind.
    k = Kit()
    white, shade = mat("sb_white", 0xE8E9E4, 0.45, 0.05), mat("sb_shade", 0xB9BDBB, 0.6, 0.05)
    cable, walk, stone = mat("sb_cable", 0xA7ADB1, 0.4, 0.4), mat("sb_walk", 0x8D8C86, 0.95), mat("sb_stone", 0xAAA598, 0.95)
    R = 58.0
    at = level(R, 5.0, 4.3, 4.4)
    xs = run(-R, R, 6)
    for sg in (-1, 1):
        ribbon(k, walk, xs, sg * 11.7, sg * 15.6, lambda x: at(x) + 0.12, 0.3, shade)
        k.grid(white, [[(x, at(x) + a, sg * z) for x in xs] for a, z in ((0.18, 15.6), (0.24, 16.2), (-0.7, 16.4), (-1.9, 12.0), (-2.5, 6.0))], angle=30)
        railing(k, white, xs, sg * 15.9, lambda x: at(x) + 0.2, 1.1, 1.1, 0.04, 4)
        # (A rail of white ribs between the cars and the footway.)
        for h in (0.45, 0.8):
            k.grid(white, [[(x, at(x) + h + a, sg * (11.75 + b)) for x in xs] for a, b in ((-0.09, -0.09), (-0.09, 0.09), (0.09, 0.09), (0.09, -0.09), (-0.09, -0.09))], angle=25)
        for x in run(-R + 1, R - 1, 2.6):
            k.box(white, (0.22, 0.85, 0.3), (x, at(x) + 0.05, sg * 11.75))
    k.grid(shade, [[(x, at(x) - 2.5, z) for x in xs] for z in (-6.0, 6.0)], angle=20)
    ribbon(k, shade, xs, -11.8, 11.8, lambda x: at(x) - 0.2, 0.3)
    ribbon(k, white, xs, -1.5, 1.5, lambda x: at(x) + 0.3, 0.4)
    # The mast: a horn that sweeps up out of the deck and over.
    B, D = -31.0, at(-31.0)
    line = lambda t: (B + 30.0 * t ** 1.75, D + 47.0 * t)  # noqa: E731
    rows = []
    for i in range(23):
        t = i / 22
        x, y = line(t)
        # (Long at the foot, where it runs back into the deck.)
        front, back = 1.5 - 0.95 * t, 1.6 - 1.1 * t + 9.0 * max(0, 1 - t / 0.2) ** 2.2
        w = 1.35 - 0.95 * t
        rows.append([(x + front, y, 0), (x + front * 0.55, y, w), (x - back * 0.55, y, w), (x - back, y, w * 0.25), (x - back, y, -w * 0.25), (x - back * 0.55, y, -w), (x + front * 0.55, y, -w)])
    k.grid(white, rows, True, 40)
    x, y = line(1)
    k.poly(white, *rows[-1])
    k.turned(shade, [(0.45, y - 0.2), (0.5, y + 0.6), (0.2, y + 1.6), (0.03, y + 2.4)], 8, (x, 0, 0), angle=40)
    # Strings to the middle of the deck; stays back to two blocks on the south bank.
    n = 25
    for i in range(n):
        t = mix(0.16, 0.97, i / (n - 1))
        p = line(t)
        q = mix(-22.0, R - 4, i / (n - 1))
        k.pipe(cable, [(p[0] + 0.5, p[1], 0), (q, at(q) + 0.3, 0)], 0.055, 4, caps=False)
    for sg in (-1, 1):
        for i in range(3):
            k.pipe(cable, [(x - 0.3, y - 0.4 - i * 0.9, 0), (-R - 3 + i * 2.6, 9.0 - i * 0.9, sg * 18.6)], 0.16, 6, caps=False)
        rows = [[(-R - 9 + a, h, sg * (18.6 + b)) for a, b in ((0, -1.5), (l, -1.1), (l, 1.1), (0, 1.5))] for h, l in ((0.5, 27), (4.6, 24), (7.2, 15), (9.6, 7))]
        k.grid(white, rows, True, 30)
        k.poly(white, *rows[-1])
    for x, r in ((B, 6.5), (R - 6, 0)):
        if r:
            k.turned(stone, [(r, -3), (r, 1.6), (r - 0.8, 2.0), (0, 2.0)], 20, (x, 0, 0), (1, 1.6), angle=40)
    for e in (-1, 1):
        k.box(stone, (5, at(e * R) + 2.6, 33), (e * (R + 2.2), -3, 0))
    return k.node("beckett-bridge", 6.0, 0.5, 8, broad=True)


BUILD = {"dublin-spire": spire, "dublin-gpo": post_office, "beckett-bridge": beckett}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
