"""The Vancouver Club ( 1914 ) for City Drive: five storeys of brown brick on a stone ground floor, a porch with a pierced balustrade, tall windows framed
in carved stone with little balconies full of plants, a deep cornice with a last floor over it.
  python vanclub.py OUT id [preview]    ( -x to West Hastings Street )
Its plan is the open map's, its heights the public lidar's; its look is from two photos looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, mass, rect, sheet  # noqa: E402
from glasstower import Even, beam, clump, gravel, leaves, lid, parapet, plain, right  # noqa: E402
from grand import ashlar, bricks  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT, STONE, TOP = -5.0, 7.0, 23.4
MAIN = right([(-23.4, -10.0), (-23.4, 14.1), (10.7, 14.1), (10.7, -10.0)])
WING = right([(10.6, 9.9), (28.2, 9.9), (28.1, -7.4), (10.6, -7.4)])


def sash():
    """Four tall windows of small panes, pale curtains behind some."""
    H, W = 512, 1024
    rnd = np.random.default_rng(31)
    y, x = np.mgrid[0:H, 0:W]
    i, fx, fy = x // 256, (x % 256) / 256, y / H
    c = rgb(0x6d7b83) + (rgb(0x3d474d) - rgb(0x6d7b83)) * fy[..., None]
    c = c * (1 + 0.2 * noise((H, W), 60, 50, rnd))[..., None]
    drape = np.isin(i, (0, 2)) & ((fx < 0.26) | (fx > 0.74))
    c[drape] = (rgb(0xc9c0ae) * (0.8 + 0.2 * np.sin(x * 0.35))[..., None])[drape]
    c[(i == 3) & (fy < 0.35)] = rgb(0xcbc4b4) * 0.9
    c[(np.abs((fx * 4) % 1 - 0.5) > 0.465) | (np.abs((fy * 6) % 1 - 0.5) > 0.47)] = rgb(0xb7b3a8)
    c[(fx < 0.06) | (fx > 0.94) | (fy < 0.03) | (fy > 0.97) | (np.abs(fx - 0.5) < 0.02)] = rgb(0xd8d2c4)
    return picture("vcl_sash", np.clip(c, 0, 1), 0.35)


def build(name):
    k, rnd = Painted(), np.random.default_rng(12)
    brick = Skin(picture("vcl_brick", np.clip(bricks(512, 512, 16, rnd, 0x8f6d62, 0xa89c90), 0, 1), 0.9), 2.8)
    block = Skin(picture("vcl_block", np.clip(ashlar(512, 512, 64, rnd, 0xd3cab7), 0, 1), 0.8), 4.8)
    trim = Skin(plain("vcl_trim", 0xd9d1bf, 0.8, 0.06), 4.0)
    pane, top, leaf = Skin(sash(), 1.0), Even(gravel("vcl_roof"), 8.0), Skin(leaves("vcl_leaf", 0x6d9a3e), 1.2)
    iron, door, lamp = mat("vcl_iron", 0x26282a, 0.5), mat("vcl_door", 0x5a2f22, 0.5), mat("vcl_lamp", 0xffe9bd, 0.4)
    red, white, bloom = mat("vcl_red", 0xc8202c, 0.7), mat("vcl_white", 0xf4f4f0, 0.7), mat("vcl_bloom", 0xc2447a, 0.8)

    def window(F, s, y0, y1, w=1.7, d=0.0, rim=0.0, out=0.14):
        i = int(rnd.integers(4))
        sheet(pane, F, s - w / 2, s + w / 2, y0, y1, d + 0.04, i / 4 + 0.002, (i + 1) / 4 - 0.002, 0.002, 0.998)
        if rim:
            bar(trim, F, s - w / 2 - rim, s - w / 2, y0, y1, d, d + out)
            bar(trim, F, s + w / 2, s + w / 2 + rim, y0, y1, d, d + out)
            bar(trim, F, s - w / 2 - rim, s + w / 2 + rim, y1, y1 + rim, d, d + out)
        bar(trim, F, s - w / 2 - rim - 0.08, s + w / 2 + rim + 0.08, y0 - 0.2, y0, d, d + out + 0.12)

    def plants(F, s, y, d, w, hang=0.0):
        for _ in range(max(3, int(w * 3.5))):
            q = F(s + rnd.uniform(-w / 2, w / 2), y + rnd.uniform(0, 0.25), d + rnd.uniform(-0.12, 0.12))
            clump(leaf, rnd, *q, rnd.uniform(0.2, 0.34), 0.9, 5, 3)
            if rnd.random() < 0.3:
                k.ball(bloom, 0.13, F(s + rnd.uniform(-w / 2, w / 2), y + 0.3, d + 0.2), (1, 1, 1), 5, 4)
        for e in (-1, 1) if hang else ():
            for h in range(4):
                clump(leaf, rnd, *F(s + e * w * 0.42, y - h * hang / 4, d + 0.2), 0.26, 1.3, 5, 3)

    def balcony(F, s, y, w):
        bar(trim, F, s - w / 2, s + w / 2, y - 0.32, y, 0, 1.0)
        for e in (-1, 1):
            bar(trim, F, s + e * (w / 2 - 0.35) - 0.16, s + e * (w / 2 - 0.35) + 0.16, y - 1.1, y - 0.32, 0, 0.5)
        for a, b in (((-1, 0), (-1, 1)), ((-1, 1), (1, 1)), ((1, 1), (1, 0))):
            p, q = (s + a[0] * (w / 2 - 0.06), a[1] * 0.92), (s + b[0] * (w / 2 - 0.06), b[1] * 0.92)
            for h in (0.12, 0.9):
                k.pipe(iron, [F(p[0], y + h, p[1]), F(q[0], y + h, q[1])], 0.035, 4)
            m = 9 if a[1] == b[1] else 4
            for j in range(m + 1):
                t = j / m
                g = (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
                k.pipe(iron, [F(g[0], y, g[1]), F(g[0], y + 0.9, g[1])], 0.02, 3)

    def level(F, y0, y1, d, skin=trim, ends=0.0):
        bar(skin, F, -F.long / 2 - ends, F.long / 2 + ends, y0, y1, 0, d)

    for ring, y in ((MAIN, TOP), (WING, 19.4)):
        mass(brick, ring, STONE - 0.3, y - 1.0, False)
        mass(block, ring, FOOT, STONE - 0.3, False)
        parapet(trim, top, ring, y - 1.0, 1.0, 0.45)
    F = edge(*next((a, b) for a, b in zip(MAIN, MAIN[1:] + MAIN[:1]) if a[0] < -23 and b[0] < -23))
    # the front. Its ground floor: a porch of four broad piers, with a balustrade over
    bar(block, F, -7.6, 7.6, 5.0, 7.0, 0, 1.6)
    bar(trim, F, -7.9, 7.9, 6.75, 7.15, 0, 1.95)
    bar(trim, F, -7.7, 7.7, 5.0, 5.25, 0, 1.72)
    for s in (-6.6, -2.35, 2.35, 6.6):
        w = 0.95 if abs(s) > 3 else 0.62
        bar(block, F, s - w, s + w, -0.6, 5.0, 0, 1.6)
        bar(trim, F, s - w - 0.1, s + w + 0.1, 4.55, 4.85, 0, 1.7)
        bar(trim, F, s - w - 0.1, s + w + 0.1, 0.3, 0.7, 0, 1.75)
        bar(trim, F, s - w - 0.15, s + w + 0.15, 7.15, 8.35, 1.1, 1.75)
        if abs(s) < 3:
            k.box(iron, (0.28, 0.5, 0.28), F(s, 2.75, 1.78))
            k.ball(lamp, 0.2, F(s, 3.1, 1.95), (1, 1.5, 1), 8, 6)
        else:
            plants(F, s, 8.45, 1.4, 1.3)
    plants(F, -2.35, 8.45, 1.4, 1.0), plants(F, 2.35, 8.45, 1.4, 1.0)
    for a, b in ((-5.5, -3.1), (-1.6, 1.6), (3.1, 5.5)):
        bar(trim, F, a, b, 8.05, 8.3, 1.3, 1.6)
        bar(trim, F, a, b, 7.15, 7.3, 1.3, 1.6)
        n = max(2, round((b - a) / 1.0))
        for i in range(n):
            p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
            beam(trim, F(p, 7.3, 1.45), F(q, 8.05, 1.43), 0.12)
            beam(trim, F(p, 8.05, 1.47), F(q, 7.3, 1.45), 0.12)
    for s in (-4.35, 4.35):
        window(F, s, 1.1, 4.5, 1.7, 0.0, 0.25)
        bar(block, F, s - 1.35, s + 1.35, -0.6, 0.75, 0.9, 1.75)
        plants(F, s, 0.95, 1.35, 2.5, 1.2)
    bar(trim, F, -1.25, 1.25, 0.9, 4.75, 0, 0.3)
    k.poly(iron, F(0.85, 0.9, 0.33), F(-0.85, 0.9, 0.33), F(-0.85, 4.2, 0.33), F(0.85, 4.2, 0.33))
    k.poly(door, F(0.68, 0.9, 0.36), F(-0.68, 0.9, 0.36), F(-0.68, 3.1, 0.36), F(0.68, 3.1, 0.36))
    for i in range(6):
        bar(trim, F, -1.7 - 0.13 * (5 - i), 1.7 + 0.13 * (5 - i), -0.6, 0.9 - 0.18 * i, 0.3, 1.8 + 0.32 * i)
    for e in (-1, 1):
        k.pipe(lamp, [F(e * 1.75, 1.8, 1.7), F(e * 1.9, 0.9, 3.4), F(e * 1.9, 0.0, 3.4)], 0.05, 5)
        window(F, e * 9.7, 3.7, 4.9, 2.0, 0.0, 0.2)
        k.poly(door, F(e * 9.7 + 0.95, -0.4, 0.05), F(e * 9.7 - 0.95, -0.4, 0.05), F(e * 9.7 - 0.95, 2.5, 0.05), F(e * 9.7 + 0.95, 2.5, 0.05))
        bar(trim, F, e * 9.7 - 1.2, e * 9.7 + 1.2, 2.5, 2.8, 0, 0.25)
        bar(block, F, e * 11.6 - 0.45, e * 11.6 + 0.45, -0.6, 5.6, 0, 0.3)
    level(F, 5.75, 6.1, 0.3), level(F, 6.6, 7.0, 0.45)
    # two tall floors between brick pilasters with stone heads
    for s in (-6.6, -2.2, 2.2, 6.6):
        bar(brick, F, s - 0.6, s + 0.6, 7.0, 15.0, 0, 0.3)
        bar(trim, F, s - 0.66, s + 0.66, 15.0, 16.9, 0, 0.36)
        bar(trim, F, s - 0.75, s + 0.75, 16.6, 16.9, 0, 0.46)
    for s in (-9.7, -4.4, 0.0, 4.4, 9.7):
        inner = abs(s) < 9
        window(F, s, 7.5, 10.6, 1.8, 0.0, 0.42 if inner else 0.16)
        window(F, s, 11.9, 15.0, 1.8, 0.0, 0.42 if inner else 0.16)
        if inner:
            bar(trim, F, s - 1.4, s + 1.4, 15.45, 15.75, 0, 0.4)
            for e in (-1, 1):
                for j in range(9):
                    bar(trim, F, s + e * 1.12 - 0.09, s + e * 1.12 + 0.09, 7.7 + j * 0.86, 7.95 + j * 0.86, 0.14, 0.24)
        balcony(F, s, 11.6, 3.0 if inner else 2.8)
        plants(F, s, 12.0, 0.75, 1.0)
        for e in ((-0.75, 0.75) if inner else (-0.95, 0, 0.95)):
            window(F, s + e, 17.15, 17.95, 0.85 if inner else 0.7, 0.05)
    # the cornice, on small blocks, broken forward over the middle; the last floor over it
    level(F, 16.9, 17.0, 0.12), level(F, 18.15, 18.45, 0.3)
    bar(trim, F, -7.8, 7.8, 18.45, 18.75, 0, 0.55)
    for i in range(27):
        bar(trim, F, -7.6 + i * 0.585 - 0.14, -7.6 + i * 0.585 + 0.14, 18.75, 19.05, 0, 0.95)
    bar(trim, F, -8.0, 8.0, 19.05, 19.45, 0, 1.25)
    bar(trim, F, -12.05, 12.05, 18.75, 19.0, 0, 0.45)
    for s in (-9.7, -4.4, 0.0, 4.4, 9.7):
        window(F, s, 19.95, 21.75, 1.6, 0.0, 0.3)
        if abs(s) < 9:
            plants(F, s, 20.0, 0.45, 1.2)
        bar(trim, F, s - 0.8, s + 0.8, 22.5, 23.1, 0, 0.1)
    # the flag over the door
    k.pipe(iron, [F(0, 8.2, 1.4), F(0, 10.4, 4.4)], 0.05, 5)
    P = lambda u, v: F(0.12 * np.sin(u * 5), 10.3 - v * 1.25 - (1 - u) * 1.05, 2.9 + u * 1.45)  # noqa: E731
    for a, b, m in ((0, 0.25, red), (0.25, 0.75, white), (0.75, 1.0, red)):
        for turn in (0, 1):
            q = [P(a, 1), P(b, 1), P(b, 0), P(a, 0)]
            k.poly(m, *(q if turn else q[::-1]))
    # the other sides, plainer
    for ring, high in ((MAIN, True), (WING, False)):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            G = edge(a, b)
            if a[0] < -23 and b[0] < -23 or (a[0] < 11 and b[0] < 11 and a[0] > 10 and b[0] > 10):
                continue
            level(G, 6.6, 7.0, 0.3)
            level(G, (18.75 if high else 17.4), (19.1 if high else 17.75), 0.45)
            n = round(G.long / 4.2)
            for i in range(n):
                s = (i - (n - 1) / 2) * G.long / n
                for y0, y1 in ((2.4, 4.9), (8.0, 10.6), (12.3, 15.0)) + (((19.95, 21.75),) if high else ((16.0, 17.0),)):
                    window(G, s, y0, y1, 1.6)
    mass(trim, right(rect(-4, 4, -4, 3)), TOP - 1.0, 25.8, True, 0.0, top)
    mass(top, right(rect(16, 20, -2, 3)), 18.4, 21.0, True, 0.0, top)
    o = join([s.solid("vcl" + str(i)) for i, s in enumerate((brick, block, trim, pane, top, leaf))] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 4.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 10, 0), 62, ((270, 4), (300, 18), (120, 20)), 900)
        look(sys.argv[3] + "-low", (-20, 8, 2), 34, ((255, -4), (290, 6)), 900)
