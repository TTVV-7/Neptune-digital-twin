"""The Butterfly ( 2024, Revery Architecture ) for City Drive: four round shafts of flats in two pairs, every floor a white band that swells
and thins round lens-shaped windows, open garden walks strung across the slot between the pairs, and a tall pointed arch at its foot.
  python butterfly.py OUT id [preview]    ( x 44.5 degrees from north: Burrard Street x minus, Nelson Street z plus )
Its plan is OpenStreetMap's; its look is from photos looked at only. The side to the lane is in no photo and partly a guess."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, clump, curtain, gravel, lid, noise, np, parapet, picture, plain, rect, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

FLOOR, R = 3.13, 8.6
# each shaft: its middle, the arc of its wall ( degrees, x to z ), the arc of its windows, its roof
SHAFTS = [((-14.6, -7.6), (100, 296), (138, 290), 54), ((-4.1, -10.7), (-150, 98), (-143, 52), 54),
          ((-4.9, 9.95), (-98, 106), (-50, 99), 56), ((-14.7, 15.0), (18, 262), (27, 214), 56)]


def facets():
    """Dark glass folded into tall diamonds, every half of one with its own shine. 10 m across, 15 m up."""
    H, W, m, n = 768, 512, 6, 3
    rnd = np.random.default_rng(62)
    y, x = np.mgrid[0:H, 0:W]
    u, v = x / W * m, y / H * n * 2
    a, b = u + v / 2, u - v / 2
    i, j, left = np.floor(a).astype(int), np.floor(b).astype(int), (a % 1 + b % 1) < 1
    tone = rnd.random((2, 64, 64))[left.astype(int), (i - j) % (2 * n), (i + j) % (2 * m)]
    c = rgb(0x20282d) + (rgb(0x71838d) - rgb(0x20282d)) * (tone ** 1.8)[..., None]
    c[tone > 0.93] = rgb(0xa9b4b4)
    c[(np.minimum(a % 1, 1 - a % 1) < 0.035) | (np.minimum(b % 1, 1 - b % 1) < 0.035)] = rgb(0x161a1c)
    c[np.abs(a % 1 + b % 1 - 1) < 0.04] = rgb(0x3a444a)
    return picture("bfy_facets", np.clip(c * (1 + 0.08 * noise((H, W), 60, 60, rnd))[..., None], 0, 1), 0.2)


def build(name):
    rnd = np.random.default_rng(24)
    glass = Skin(curtain("bfy_glass", 0xa9c3cd, 0x6d8c9a, 0x74858c, 4, 8, bar_=0.03, blinds=0.10, blind=0xd2d6d4, vary=0.16, seed=61, gleam=0.5), 1.0)
    dark = Skin(facets(), 1.0)
    shell, trim = Even(plain("bfy_white", 0xe9eae8, 0.55, 0.02), 5.0), Even(plain("bfy_trim", 0xf0f0ee, 0.5, 0.02), 5.0)
    shadow, top = Even(plain("bfy_shade", 0xb3b6b5, 0.8), 5.0), Even(gravel("bfy_roof", 0xa5a5a0), 8.0)
    leaf, light = Even(plain("bfy_leaf", 0x587a38, 0.95), 2.0), Even(plain("bfy_light", 0x7f9a48, 0.95), 2.0)

    def on(c, r, a, y):
        return (c[0] + r * math.cos(a), y, c[1] + r * math.sin(a))

    def quad(skin, a, b, c, d):
        skin.poly(a, b, c, d)

    for c, wall, win, floors in SHAFTS:
        a0, a1, w0, w1 = (math.radians(v) for v in (*wall, *win))
        roof = floors * FLOOR
        n = 40
        ring = [(c[0] + (R - 0.25) * math.cos(math.tau * i / n), c[1] + (R - 0.25) * math.sin(math.tau * i / n)) for i in range(n)]
        wrap(glass, right(ring), right(ring), 0, roof, 8 * 1.7, 4 * FLOOR)
        turn = [a0, w0] + [w0 + (w1 - w0) * (1 - math.cos(math.pi * i / 11)) / 2 for i in range(1, 11)] + [w1, a1]
        for k in range(floors + 1):
            slip = 0.10 * math.sin(k * 0.55 + c[0])               # ( No two floors swell in quite the same place. )
            pts = []
            for a in turn:
                s = (a - w0) / (w1 - w0)
                open_ = math.sin(math.pi * min(1, max(0, s)) ** (1 + slip)) ** 0.9 if 0 < s < 1 else 0
                low, high = k * FLOOR - 0.75 - (1 - open_) * 1.0, k * FLOOR + 0.42 + (1 - open_) * 0.96
                pts.append((a, R + 0.12 + 0.95 * open_, max(low, -0.5), min(high, roof + 0.9)))
            for (a, r, lo, hi), (b, q, lo2, hi2) in zip(pts, pts[1:]):
                quad(shell, on(c, r - 0.10, a, lo), on(c, r, a, hi), on(c, q, b, hi2), on(c, q - 0.10, b, lo2))
                if 0.02 < r - R - 0.12 or 0.02 < q - R - 0.12:
                    quad(shadow, on(c, R - 0.4, a, lo + 0.1), on(c, r - 0.10, a, lo), on(c, q - 0.10, b, lo2), on(c, R - 0.4, b, lo2 + 0.1))
                    quad(trim, on(c, r, a, hi), on(c, R - 0.4, a, hi - 0.1), on(c, R - 0.4, b, hi2 - 0.1), on(c, q, b, hi2))
        lid(top, ring, roof + 0.3)
        # The crown: a drum of clear glass under a thin white ring.
        big = [(c[0] + (R + 0.1) * math.cos(math.tau * i / n), c[1] + (R + 0.1) * math.sin(math.tau * i / n)) for i in range(n)]
        small = [(c[0] + (R - 0.9) * math.cos(math.tau * i / n), c[1] + (R - 0.9) * math.sin(math.tau * i / n)) for i in range(n)]
        wrap(glass, right(ring), right(ring), roof + 0.6, roof + 3.4, 8 * 1.7, 4 * FLOOR)
        for i in range(n):
            (a, b), (p, q) = (big[i], big[(i + 1) % n]), (small[i], small[(i + 1) % n])
            y, h = roof + 3.3, 0.55
            trim.poly((a[0], y, a[1]), (a[0], y + h, a[1]), (b[0], y + h, b[1]), (b[0], y, b[1]))
            trim.poly((a[0], y + h, a[1]), (p[0], y + h, p[1]), (q[0], y + h, q[1]), (b[0], y + h, b[1]))
            trim.poly((p[0], y + h, p[1]), (p[0], y, p[1]), (q[0], y, q[1]), (q[0], y + h, q[1]))
            trim.poly((p[0], y, p[1]), (a[0], y, a[1]), (b[0], y, b[1]), (q[0], y, q[1]))
        inner = [(c[0] + 4.6 * math.cos(math.tau * i / 16), c[1] + 4.6 * math.sin(math.tau * i / 16)) for i in range(16)]
        wrap(shadow, right(inner), right(inner), roof, roof + 3.0, 5, 5)
        lid(top, inner, roof + 3.0)

    # Between the pairs: the lifts, and at every floor a white walk bowed out over the street, with something growing on it.
    core = rect(-11.5, -6.0, -4.5, 6.0)
    wrap(shadow, core, core, 0, 54 * FLOOR + 3.4, 5, 5)
    lid(top, core, 54 * FLOOR + 3.4)
    for x, z0, z1, way in ((-17.2, -0.6, 7.6, -1), (-2.4, -3.0, 2.4, 1)):
        for k in range(1, 50):
            bow = 1.5 + 0.7 * math.sin(k * 1.3)
            arc = [(x + way * bow * math.sin(math.pi * i / 8) ** 0.8, z0 + (z1 - z0) * i / 8) for i in range(9)]
            y = k * FLOOR
            slab(trim, arc + [(-9, z1), (-9, z0)], y - 0.3, y)
            for a, b in zip(arc, arc[1:]):
                p, q = (a, b) if way > 0 else (b, a)
                for u, v, d in ((p, q, 0.0), (q, p, -0.12)):
                    trim.poly((u[0] + way * d, y - 0.55, u[1]), (u[0] + way * d, y + 1.0, u[1]), (v[0] + way * d, y + 1.0, v[1]), (v[0] + way * d, y - 0.55, v[1]))
            for i in range(2 if way < 0 else 1):
                t = rnd.uniform(0.25, 0.75)
                clump(leaf if rnd.random() < 0.6 else light, rnd, x + way * bow * 0.55, y + 1.0, z0 + (z1 - z0) * t, rnd.uniform(0.55, 0.95), 0.9, 6, 3)
        # Its last floors are closed with glass.
        a = rect(*sorted((x, -9)), z0, z1)
        wrap(glass, a, a, 49.6 * FLOOR, 54 * FLOOR + 2.4, 8 * 1.7, 4 * FLOOR)
        parapet(trim, top, a, 54 * FLOOR + 2.4, 0.5)

    # Two pointed arches let into the shafts from the street up: glass folded into diamonds, a white rim standing out round each.
    for (c, *_), mid, wide, tall in ((SHAFTS[3], 100, 6.6, 42.0), (SHAFTS[0], 242, 4.6, 27.0)):
        half = lambda y: wide * max(0.0, 1 - (max(0.0, y) / tall) ** 2.3) ** 0.62  # noqa: E731
        at = lambda y, s, r: on(c, r, math.radians(mid) + s / R, y)  # noqa: E731
        ys = [-1] + [tall * t for t in (0.2, 0.35, 0.5, 0.62, 0.72, 0.8, 0.87, 0.93, 0.97, 0.99, 1)]
        for y, h in zip(ys, ys[1:]):
            for i in range(6):
                s, t = -1 + i / 3, -1 + (i + 1) / 3
                k = len(dark.pts)
                dark.pts += [at(y, s * half(y), R + 1.3), at(h, s * half(h), R + 1.3), at(h, t * half(h), R + 1.3), at(y, t * half(y), R + 1.3)]
                dark.at += [(s * half(y) / 10, y / 15), (s * half(h) / 10, h / 15), (t * half(h) / 10, h / 15), (t * half(y) / 10, y / 15)]
                dark.faces.append((k, k + 1, k + 2, k + 3))
            for q in (-1, 1):
                a, b, w = q * half(y), q * half(h), q * 0.8
                up = lambda v: v + 0.9 * (max(0, v) / tall) ** 6  # noqa: E731
                face = [at(y, a, R + 2.0), at(h, b, R + 2.0), at(up(h), b + w, R + 1.7), at(up(y), a + w, R + 1.7)]
                side = [at(y, a, R + 1.2), at(h, b, R + 1.2), at(h, b, R + 2.0), at(y, a, R + 2.0)]
                back = [at(up(y), a + w, R + 1.7), at(up(h), b + w, R + 1.7), at(up(h), b + w, R - 0.2), at(up(y), a + w, R - 0.2)]
                for f in (face, side, back):
                    trim.poly(*(f if q > 0 else f[::-1]))

    # Six floors along the lane beside it, and seven behind, white bands over glass as the tower has.
    for box, floors in ((rect(4.6, 16.2, -29.3, 28.8), 6), (rect(-20.4, 16.2, -54.8, -29.3), 7), (rect(-20.0, 4.6, -29.3, -20.0), 2)):
        y = floors * 3.2
        wrap(glass, box, box, -2, y, 8 * 1.7, 4 * 3.2, v=0.0)
        for k in range(floors + 1):
            slab(shell, [(x + (0.45 if x > (box[0][0] + box[1][0]) / 2 else -0.45), z + (0.45 if z > (box[0][1] + box[2][1]) / 2 else -0.45)) for x, z in box], k * 3.2 - 0.35, k * 3.2 + 0.55)
        parapet(shell, top, box, y + 0.5, 0.7)
        for i in range(floors * 3):
            clump(leaf if i % 3 else light, rnd, rnd.uniform(box[0][0] + 1.5, box[1][0] - 1.5), y + 1.0, rnd.uniform(box[0][1] + 1.5, box[2][1] - 1.5), rnd.uniform(0.7, 1.3), 0.8, 6, 3)

    o = join([s.solid("bfy" + str(i)) for i, s in enumerate((glass, dark, shell, trim, shadow, top, leaf, light))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-9, 26, 2), 115, ((180, 0), (120, 4), (0, 12)), 900)
        look(sys.argv[3] + "-up", (-9, 88, 2), 215, ((180, -8), (135, -8), (300, 12)), 900)
