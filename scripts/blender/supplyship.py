"""An offshore supply ship as moored at St John's, for City Drive: a high red bow, a cream bridge forward, a long low working deck.
  python supplyship.py OUT supply-ship [preview]    ( +x to the bow, z to starboard, metres from midships; y 0 is the water )
Measured off a side-on photo, looked at only. No name, no line's mark."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from brickwork import edge  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look  # noqa: E402

B = 9.0


def ship():
    k = Kit()
    m = lambda n, *a: mat("sv_" + n, *a)  # noqa: E731
    red, boot, cream, deck = m("red", 0xe8483a, 0.45), m("boot", 0x8a3a34, 0.6), m("cream", 0xf0e6d0, 0.5), m("deck", 0x8d8f80, 0.95)
    glass, dark, black, grey = m("glass", 0x3d5562, 0.2), m("dark", 0x26292c, 0.7), m("black", 0x222427, 0.6), m("grey", 0xb8bcbc, 0.6)
    orange, white, yellow, wood = m("orange", 0xf0683a, 0.5), m("wht", 0xf2f2ee, 0.5), m("yel", 0xf0c53c, 0.6), m("planks", 0xa08a6c, 0.95)

    def bow(y, n=14):
        """Its fore end at a height, from the starboard side round to port."""
        t = min(1, max(0, y / 15.7))
        f = 38.4 + 2.6 * t
        fine = 1.15 - 0.55 * t
        half = []
        for i in range(n + 1):
            a = math.pi / 2 * i / n
            half.append((20 + (f - 20) * math.sin(a) ** 0.92, max(0.0, B * math.cos(a) ** fine if i < n else 0.0)))
        return half + [(x, -z) for x, z in half[-2::-1]]

    def shell(mt, ys, back=None):
        rows = []
        for y in ys:
            ring = bow(y)
            if back is not None:
                ring = [(back(y), B)] + ring + [(back(y), -B)]
            rows.append([(x, y, z) for x, z in ring])
        k.grid(mt, rows, angle=40)
    stern = lambda y: -40.6 - 0.35 * min(max(y, 0), 5) / 5  # noqa: E731
    shell(boot, (-2.0, 0.0, 0.75), stern)
    shell(red, (0.75, 3.0, 5.6), stern)
    for y0, y1, mt in ((-2.0, 0.75, boot), (0.75, 3.4, red)):                                # a square stern, open to the deck between two horns
        k.poly(mt, (stern(y0), y0, B), (stern(y0), y0, -B), (stern(y1), y1, -B), (stern(y1), y1, B))
    for z in (-1, 1):
        k.box(red, (0.9, 3.9, 1.9), (-40.45, 3.3, z * (B - 0.95)))
        k.box(red, (1.6, 1.0, 1.2), (-40.0, 6.7, z * (B - 0.7)), taper=0.7)
    k.pipe(dark, [(-40.9, 3.3, -6.6), (-40.9, 3.3, 6.6)], 0.42, 12)                          # the roller things are hauled in over
    # Its working deck, planked, between thick rails.
    k.poly(wood, (-40.9, 3.7, -7.6), (-40.9, 3.7, 7.6), (1.5, 3.7, 7.6), (1.5, 3.7, -7.6))
    for z in (-1, 1):
        L, x0 = 43.6, -19.3
        k.box(red, (L, 1.35, 0.14), (x0, 5.5, z * (B - 0.07)))
        k.box(cream, (L, 3.2, 0.12), (x0, 3.65, z * (B - 1.4)))
        k.box(red, (L, 0.12, 1.45), (x0, 6.82, z * (B - 0.74)))
        for x in range(-38, 1, 6):
            k.box(yellow, (1.2, 0.06, 0.5), (x, 6.94, z * (B - 0.8)))
        # Slots in the bulwark, rubbing bars down its side.
        s = z * (B + 0.03)
        for x0_, wide in ((-3.8, 6.4), (-13.5, 2.2), (-34.0, 4.2)):
            k.box(dark, (wide, 1.05, 0.06), (x0_, 3.7, s))
            for q in range(3):
                k.box(cream, (0.1, 1.05, 0.05), (x0_ - wide / 3 + q * wide / 3, 3.7, s + z * 0.02))
        for x in (17.0, 15.7, -5.8, -7.8, -18.2, -20.2, -30.6, -36.8):
            k.pipe(dark, [(x + 0.5, 5.0, s), (x - 0.35, 1.5, s)], 0.17, 6)
        # The hatched panel over its rescue zone.
        k.box(white, (9.0, 3.1, 0.05), (0.5, 0.75, s + z * 0.02))
        F = edge((-4.0, z * (B + 0.085)), (5.0, z * (B + 0.085))) if z > 0 else edge((5.0, z * (B + 0.085)), (-4.0, z * (B + 0.085)))
        for i in range(-3, 11):
            a = -4.5 + i * 0.9
            pts = [(a, 0.78), (a + 0.42, 0.78), (a + 0.42 + 2.2, 3.82), (a + 2.2, 3.82)]
            pts = [(max(-4.5, min(4.5, u)), y) for u, y in pts]
            if pts[0][0] == pts[1][0] == pts[2][0] == pts[3][0]:
                continue
            for q in (pts, pts[::-1]):
                k.poly(black, *[F(u, y, 0) for u, y in q])
    # The high fore body.
    slope = lambda y: 14.6 - 0.9 * max(0, y - 11) / 4.7  # noqa: E731
    shell(red, (5.6, 8.0, 10.0, 11.0, 13.4, 15.7), slope)
    top = [(slope(15.7), B)] + bow(15.7) + [(slope(15.7), -B)]
    rise = lambda x: 15.7 + 0.35 + 2.4 * min(1, max(0, (41 - x) / 15.5))  # noqa: E731
    k.grid(cream, [[(x, 15.7, z) for x, z in top], [(x if x > 14.6 else x - 0.4, rise(x), z * 0.995) for x, z in top]], angle=40)
    k.grid(cream, [[(x if x > 14.6 else x - 0.4, rise(x), z * 0.995) for x, z in top], [(x - 0.3 if x > 14.6 else x - 0.4, rise(x), z * 0.965) for x, z in top], [(x - 0.3 if x > 14.6 else x - 0.4, 15.5, z * 0.965) for x, z in top]], angle=30)
    k.poly(deck, *[(x, 15.72, z * 0.99) for x, z in top[::-1]])
    k.poly(cream, (slope(5), 3.6, -B), (slope(5), 3.6, B), (slope(11), 11, B), (slope(11), 11, -B))
    k.poly(cream, (slope(11), 11, -B), (slope(11), 11, B), (slope(15.7), 15.7, B), (slope(15.7), 15.7, -B))
    k.box(red, (1.8, 1.4, 1.0), (39.6, 16.0, 0), taper=0.6)                                  # a hauling eye in its nose
    for z in (-1, 1):
        # The strip running aft over the boat's bay, its slanting post.
        for d in (B, B - 0.3):
            q = [(14.7, 11.05), (2.4, 11.05), (1.3, 5.5), (3.5, 5.5), (4.1, 10.1), (14.7, 10.1)]
            for a in ((0, 1, 4, 5), (1, 2, 3, 4)):                                           # ( going round to the left, seen from starboard )
                p = [(q[i][0], q[i][1], z * d) for i in a]
                k.poly(red, *(p if (d == B) == (z > 0) else p[::-1]))
        k.poly(red, (14.7, 10.1, z * B), (4.1, 10.1, z * B), (4.1, 10.1, z * (B - 0.3)), (14.7, 10.1, z * (B - 0.3)))
        q = [(1.8, 3.7, z * (B - 3.4)), (14.6, 3.7, z * (B - 3.4)), (14.6, 11, z * (B - 3.4)), (1.8, 11, z * (B - 3.4))]
        k.poly(cream, *(q if z > 0 else q[::-1]))
        k.box(deck, (13.2, 0.15, 3.3), (8.0, 5.55, z * (B - 1.75)))
        # The rescue boat in its bay, white rafts stacked behind it.
        x, zz = 9.6, z * (B - 1.5)
        rows = [[(x + a * 3.3 * w, 6.3 + h, zz + 1.05 * w2 * s) for a, w2, s in ((1.12, 0.0, 1), (0.75, 0.75, 1), (0, 1, 1), (-1, 0.95, 1), (-1, 0.95, -1), (0, 1, -1), (0.75, 0.75, -1))] for w, h in ((0.8, 0.0), (0.97, 0.55), (1.0, 0.95))]
        k.grid(orange, rows, closed=True, angle=40)
        k.poly(dark, *[(p[0], 7.15, p[2]) for p in rows[2][::-1]])
        k.box(orange, (1.2, 0.8, 0.9), (x - 0.9, 7.1, zz))
        k.pipe(cream, [(x - 0.2, 5.6, zz - z * 1.5), (x + 0.5, 9.3, zz - z * 1.1), (x, 9.6, zz)], 0.16, 6)
        for i in range(4):
            for j in range(2):
                k.pipe(white, [(5.4 + j * 0.01, 6.1 + i * 0.95, zz + 0.9 * j - 0.4), (6.6, 6.1 + i * 0.95, zz + 0.9 * j - 0.4)], 0.38, 8)
        for px, py in ((8.0, 5.6), (12.4, 5.6)):
            k.box(cream, (0.22, 4.6, 0.22), (px + 4.3 * (px > 9) - 0.8, py, z * (B - 0.5)))
        # Small windows and draught marks, set on the shell.
        for x_, y_ in ((34.6, 15.1), (33.0, 15.1), (30.4, 15.1), (27.8, 15.1), (25.6, 15.1), (34.0, 12.5), (32.0, 12.5), (28.8, 12.5), (26.2, 12.5), (31.4, 9.7), (28.8, 9.7), (26.2, 9.7)):
            t = bow(y_)
            pts = [(a, b_) for a, b_ in zip(t, t[1:]) if min(a[0], b_[0]) <= x_ <= max(a[0], b_[0]) and a[1] * z >= 0 and b_[1] * z >= 0 and abs(a[0] - b_[0]) > 1e-6]
            if pts:
                a, b_ = pts[0]
                w = (x_ - a[0]) / (b_[0] - a[0])
                zc = a[1] + (b_[1] - a[1]) * w
                e = math.hypot(b_[0] - a[0], b_[1] - a[1])
                ux, uz = (b_[0] - a[0]) / e, (b_[1] - a[1]) / e
                nx, nz = (uz, -ux) if (-ux) * z > 0 else (-uz, ux)
                c = [(x_ + ux * s * 0.34 + nx * 0.07, y_ + h, zc + uz * s * 0.34 + nz * 0.07) for s, h in ((-1, -0.3), (1, -0.3), (1, 0.3), (-1, 0.3))]
                k.poly(dark, *c)
                k.poly(dark, *c[::-1])
        k.box(dark, (1.5, 1.9, 0.5), (35.0, 3.4, z * 4.75), taper=0.8)                        # the anchor's pocket
        k.box(grey, (1.7, 0.7, 0.7), (35.0, 3.0, z * 4.95))
    # Decks aft of the bow, stepping down, the crane.
    k.box(deck, (13.4, 0.2, 2 * B - 0.4), (7.9, 11.0, 0))
    k.box(cream, (5.6, 7.3, 11.0), (-1.0, 3.7, 0))
    k.box(deck, (7.0, 0.16, 14.5), (-0.8, 11.02, 0))
    for z in (-1, 1):
        k.pipe(cream, [(-3.3, 3.7, z * 6.6), (-2.6, 11.0, z * 6.9)], 0.45, 8)
    rail(k, white, [(14.0, B - 0.25), (2.2, B - 0.25), (-4.2, 7.1), (-4.2, -7.1), (2.2, -B + 0.25), (14.0, -B + 0.25)], 11.2)
    k.pipe(cream, [(-2.6, 11.0, 5.2), (-2.6, 14.0, 5.2)], 0.62, 12)
    k.box(cream, (1.5, 1.3, 1.5), (-2.6, 13.6, 5.2))
    k.pipe(cream, [(-2.6, 14.6, 5.2), (7.6, 14.1, 5.2)], 0.34, 6, 0.24)
    k.pipe(grey, [(-2.0, 12.4, 5.2), (2.4, 14.2, 5.2)], 0.16, 6)
    k.pipe(cream, [(7.4, 14.0, 5.2), (7.4, 11.2, 5.2)], 0.12, 6)
    # The house behind the bow, the bridge on it.
    house = [(27.0, 6.4), (24.0, 8.2), (9.0, 8.2), (8.3, 7.2), (8.3, -7.2), (9.0, -8.2), (24.0, -8.2), (27.0, -6.4)]
    lower = [(13.9, 7.6), (9.4, 7.6), (9.4, -7.6), (13.9, -7.6)]
    wall(k, cream, lower, 11.1, 18.0)
    for z in (-1, 1):
        for y in (11.4, 14.3):
            k.box(dark, (0.85, 1.9, 0.06), (11.6, y, z * 7.62))
        k.pipe(white, [(9.0, 11.1, z * 6.6), (12.5, 14.3, z * 7.9)], 0.09, 5)
        k.pipe(white, [(12.8, 14.3, z * 7.9), (9.4, 17.8, z * 7.9)], 0.09, 5)
        k.box(deck, (4.6, 0.12, 1.4), (11.4, 14.2, z * 8.2))
    for z in (-4.5, -1.5, 1.5, 4.5):
        for y in (12.2, 15.2):
            k.box(glass, (0.06, 0.8, 0.9), (9.37, y, z))
    wall(k, cream, [(25.0, 7.0), (13.9, 7.6), (13.9, -7.6), (25.0, -7.0)], 15.7, 18.0)
    wall(k, cream, house, 18.0, 18.35, both=True)
    low = [(25.0, 4.8), (22.8, 7.6), (10.0, 7.6), (9.2, 6.8), (9.2, -6.8), (10.0, -7.6), (22.8, -7.6), (25.0, -4.8)]
    high = [(25.9, 5.1), (23.4, 8.3), (9.7, 8.3), (8.6, 7.2), (8.6, -7.2), (9.7, -8.3), (23.4, -8.3), (25.9, -5.1)]
    mix = lambda t: [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(low, high)]  # noqa: E731
    band(k, cream, mix(0), mix(0.28), 18.35, 18.95)
    band(k, glass, mix(0.28), mix(0.95), 18.95, 20.35)
    band(k, cream, mix(0.95), mix(1.0), 20.35, 20.45)
    for (a, b), (c, d) in zip(zip(mix(0.28), mix(0.28)[1:] + mix(0.28)[:1]), zip(mix(0.95), mix(0.95)[1:] + mix(0.95)[:1])):
        n = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 1.45))
        for i in range(n + 1):
            t = i / n
            k.pipe(cream, [(a[0] + (b[0] - a[0]) * t, 18.9, a[1] + (b[1] - a[1]) * t), (c[0] + (d[0] - c[0]) * t, 20.4, c[1] + (d[1] - c[1]) * t)], 0.09, 4, caps=False)
    grow = lambda r, e: [(x + (0.5 * e if x > 17 else -0.5 * e), z * (1 + 0.05 * e)) for x, z in r]  # noqa: E731
    roof = grow(high, 1.0)
    inner = [(17 + (x - 17) * 0.8, z * 0.78) for x, z in high]
    band(k, cream, grow(high, 0.2), roof, 20.4, 20.55)
    band(k, cream, roof, roof, 20.55, 20.85)
    band(k, cream, roof, inner, 20.85, 21.7)
    k.poly(cream, *[(x, 21.7, z) for x, z in inner[::-1]])
    k.poly(cream, *[(x, 20.42, z) for x, z in high])
    rail(k, white, grow(house, 0.0), 18.35, closed=True)
    rail(k, white, inner, 21.7, closed=True)
    # On its roof: domes, a black mast with its radars, whips.
    k.box(cream, (4.2, 1.1, 3.4), (19.2, 21.7, 0))
    k.box(cream, (3.0, 1.5, 4.6), (13.4, 21.7, 0), taper=0.7)
    for x, z, r in ((23.2, 3.0, 0.72), (22.2, -3.2, 0.6), (21.6, 3.6, 0.5)):
        k.pipe(cream, [(x, 21.7, z), (x, 22.5, z)], 0.16, 6)
        k.ball(white, r, (x, 22.5 + r * 0.8, z), (1, 1.15, 1), 12, 8)
    k.box(black, (2.6, 2.6, 2.0), (16.6, 21.7, 0), taper=0.5)
    k.box(black, (1.2, 6.2, 1.0), (16.3, 24.0, 0), taper=0.45)
    for y, w in ((25.2, 3.4), (26.9, 2.8), (28.6, 3.6)):
        k.box(black, (0.8, 0.14, w), (16.4, y, 0))
        for z in (-1, 1):
            k.pipe(black, [(16.3, y - 0.9, 0), (16.4, y, z * w * 0.42)], 0.06, 4)
    for x, y, z in ((17.6, 25.5, 0.6), (18.0, 27.2, -0.4)):
        k.pipe(white, [(16.6, y - 0.1, z), (x, y - 0.1, z)], 0.09, 5)
        k.box(white, (0.22, 0.2, 2.6), (x, y, z))
    k.pipe(black, [(16.3, 30.0, 0), (16.3, 32.0, 0)], 0.07, 5)
    for x, z, y in ((20.6, 5.6, 28.5), (11.2, -5.4, 30.5), (11.2, 5.4, 29.5), (24.0, -4.6, 26.0)):
        k.pipe(white, [(x, 21.6, z), (x, y, z)], 0.05, 4, 0.02)
    # Funnels either side aft of the bridge; what lies on the deck.
    for z in (-1, 1):
        k.box(cream, (2.6, 5.2, 1.7), (6.6, 11.1, z * 3.2), taper=0.85)
        k.box(black, (2.1, 0.8, 1.35), (6.6, 16.3, z * 3.2))
    for x, z, c, l in ((-9, -4.2, m("boxblue", 0x4a78b0, 0.7), 6.0), (-9.2, 3.8, m("boxgreen", 0x5f9470, 0.7), 6.0), (-16.4, 0.5, orange, 3.0), (-22.5, -4.4, yellow, 3.0), (-22.4, 3.6, grey, 6.0)):
        k.box(c, (l, 2.5, 2.4), (x, 3.75, z))
        for i in range(int(l / 0.5)):
            for s in (-1, 1):
                k.box(c, (0.2, 2.3, 0.08), (x - l / 2 + 0.3 + i * 0.5, 3.85, z + s * 1.23))
    for z in (-2.4, -1.2, 0, 1.2):
        k.pipe(grey, [(-37.5, 4.1, z + 2), (-27.5, 4.1, z + 2)], 0.36, 8)
    return k


def wall(k, m, ring, y0, y1, both=False):
    band(k, m, ring, ring, y0, y1)
    k.poly(m, *[(x, y1, z) for x, z in ring[::-1]])
    if both:
        k.poly(m, *[(x, y0, z) for x, z in ring])


def band(k, m, low, high, y0, y1):
    n = len(low)
    for i in range(n):
        j = (i + 1) % n
        k.poly(m, (low[j][0], y0, low[j][1]), (low[i][0], y0, low[i][1]), (high[i][0], y1, high[i][1]), (high[j][0], y1, high[j][1]))


def rail(k, m, pts, y, closed=False):
    for a, b in list(zip(pts, pts[1:] + pts[:1]))[:None if closed else -1]:
        e = math.hypot(b[0] - a[0], b[1] - a[1])
        for h in (0.55, 1.05):
            k.pipe(m, [(a[0], y + h, a[1]), (b[0], y + h, b[1])], 0.04, 4, caps=False)
        n = max(1, round(e / 2.2))
        for i in range(n):
            t = i / n
            q = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            k.pipe(m, [(q[0], y, q[1]), (q[0], y + 1.05, q[1])], 0.035, 4, caps=False)


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    o = join([ship().node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.55, 12, False)
    export(os.path.join(out_, name + ".glb"), [o])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "0,12,0,86").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((0, 3), (55, 14), (180, 40), (235, 14)), 900)
