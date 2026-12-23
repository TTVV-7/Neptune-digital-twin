"""More of London for City Drive, after scripts/blender/london.py and made the same way: South Kensington's
museum, St Pancras, the Tate Modern, Horse Guards, the Monument, the Wellington Arch and Eros.

    ~/bl/bin/python scripts/blender/london.py OUT_DIR [id ...]
"""
import math

from lib import mat
from mason import TAU, Kit, mix
from paris import SIDES, disc, facing, rail, statue, temple_front
from vancouver import glass


def gothic(k, wall, trim, pane, F, s, y0, spring, half, deep=0.35, proud=0.14, n=5):
    """A pointed window set in a wall: its glass, its stone head and sill, a bar up its middle."""
    top = spring + half * 1.55
    head = [(half * math.cos(t) ** 1.0, spring + (top - spring) * math.sin(t)) for t in [math.pi / 2 * i / n for i in range(n + 1)]]
    pts = [(half, y0)] + head + [(-x, y) for x, y in reversed(head[:-1])] + [(-half, y0)]
    k.poly(pane, *[F(s + x, y, 0.03) for x, y in pts])
    w = half * 0.32
    k.grid(trim, [[F(s + x * q, y if y < spring else spring + (y - spring) * r, d) for x, y in pts] for q, r, d in ((1, 1, 0.03), (1, 1, proud), (1 + w / half, 1 + w / half, proud), (1 + w / half, 1 + w / half, 0))], angle=20)
    k.box(trim, (half * 2.6, 0.3, 0.4), (s, y0 - 0.3, 0.1), F)
    if half > 0.7:
        k.box(trim, (0.16, top - y0 - 0.2, 0.14), (s, y0, 0.06), F)


def dormer(k, wall, trim, pane, roof, F, s, y, half, tall, deep=2.4):
    """A gabled window standing in a roof's slope."""
    k.poly(wall, F(s - half, y, 0), F(s + half, y, 0), F(s + half, y + tall, 0), F(s, y + tall + half * 1.7, 0), F(s - half, y + tall, 0))
    k.box(pane, (half * 1.1, tall * 0.85, 0.1), (s, y + tall * 0.18, 0.02), F)
    for e in (-1, 1):
        k.poly(wall, F(s + e * half, y, 0), F(s + e * half, y + tall, 0), F(s + e * half, y + tall, -deep), F(s + e * half, y, -deep))
        k.poly(roof, F(s + e * half * 1.2, y + tall - 0.25, 0.25), F(s, y + tall + half * 1.75, 0.25), F(s, y + tall + half * 1.75, -deep * 1.5), F(s + e * half * 1.2, y + tall - 0.25, -deep * 1.5))
    k.box(trim, (0.24, 1.0, 0.24), (s, y + tall + half * 1.6, 0.1), F, 0.2)


# ------------------------------------------------------------------ Natural History Museum
def natural_history_museum():
    # +x is the front on Cromwell Road: 170 m of terracotta in bands of buff and grey-blue, round arches
    # everywhere, a door like a cathedral's between two towers 58 m high, a tower with a steep roof at each end.
    k = Kit()
    buff, grey = mat("stone", 0xCDB389, 0.9), mat("nh_grey", 0x8C96A0, 0.9)
    trim = mat("carved", 0xDDC79F, 0.88)
    pane, slate = glass(0x3A434B), mat("nh_slate", 0x59626B, 0.75, 0.1)
    X, Z0 = 55.0, -13.0

    def banded(F, a, b, y0, y1, step=2.2):
        k.poly(buff, F(a, y0), F(b, y0), F(b, y1), F(a, y1))
        for j in range(int((y1 - y0) / step)):
            y = y0 + (j + 0.55) * step
            k.poly(grey, F(a, y, 0.03), F(b, y, 0.03), F(b, y + step * 0.34, 0.03), F(a, y + step * 0.34, 0.03))

    def rounds(F, s, y0, spring, half, twin=True):
        n = 6
        pts = [(half, y0)] + [(half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-half, y0)]
        k.poly(pane, *[F(s + x, y, 0.06) for x, y in pts])
        k.grid(trim, [[F(s + x * q, y if y < spring else spring + (y - spring) * q, d) for x, y in pts] for q, d in ((1, 0.06), (1, 0.3), (1.28, 0.3), (1.28, 0))], angle=20)
        if twin:
            k.box(trim, (0.26, spring + half - y0, 0.26), (s, y0, 0.1), F)

    def front(F, half, n, s0=0.0, tall=19.0, roof=True, storeys=((1.0, 3.0, 1.0), (6.2, 9.4, 1.15), (12.4, 15.2, 1.0))):
        banded(F, s0 - half, s0 + half, 0, tall)
        g = 2 * half / n
        for i in range(n):
            s = s0 - half + (i + 0.5) * g
            for a, b, w in storeys:
                rounds(F, s, a, b, min(w, g * 0.32))
            if roof:
                dormer(k, buff, trim, pane, slate, facing(*[F(s, 0, -1.4)[q] for q in (0, 2)], *F.out) if hasattr(F, "out") else F, 0 if hasattr(F, "out") else s, tall + 0.6, 1.25, 2.4)
        for i in range(n + 1):
            k.box(trim, (0.7, tall, 0.5), (s0 - half + i * g, 0, 0.15), F)
        for y in (4.9, 11.0, tall - 0.5):
            k.box(trim, (2 * half, 0.5, 0.7), (s0, y, 0.15), F)
        rail(k, trim, F, s0 - half, s0 + half, tall, 1.1, 0.25, 1.4)

    def range_roof(x0, x1, z0, z1, y0, y1, hip=0.0, along="z"):
        P = (lambda u, y, v: (v, y, u)) if along == "z" else (lambda u, y, v: (u, y, v))
        a0, a1, b0, b1 = (z0, z1, x0, x1) if along == "z" else (x0, x1, z0, z1)
        c = (b0 + b1) / 2
        k.poly(slate, P(a0, y0, b1), P(a1, y0, b1), P(a1 - hip, y1, c), P(a0 + hip, y1, c))
        k.poly(slate, P(a0, y0, b0), P(a1, y0, b0), P(a1 - hip, y1, c), P(a0 + hip, y1, c))
        for a, h in ((a0, hip), (a1, -hip)):
            k.poly(slate, P(a, y0, b0), P(a, y0, b1), P(a + h, y1, c))

    for z0, z1, n in ((-66.0, -27.0, 8), (1.0, 60.0, 12)):
        c, h = (z0 + z1) / 2, (z1 - z0) / 2
        front(facing(X, c, 1, 0), h, n)
        front(facing(X - 17, c, -1, 0), h, max(4, n // 2), 0, 19.0, False)
        range_roof(X - 17, X - 0.6, z0, z1, 19.0, 27.4)
    # The end towers.
    for c in (-73.5, 67.5):
        for ax, az in SIDES:
            h = 7.5 if ax else 9.4
            F = facing(X - 8.0 + ax * 9.4, c + az * 7.5, ax, az)
            front(F, h, 3 if ax else 3, 0, 24.5, False, ((1.0, 3.0, 1.0), (6.2, 9.4, 1.15), (12.4, 15.2, 1.0), (18.6, 21.2, 0.9)))
        k.grid(slate, [[(X - 8 + a * 9.4 * q, y, c + b * 7.5 * q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, y in ((1, 24.6), (0.42, 36.0), (0.3, 36.4))], True, 20)
        k.box(trim, (4.6, 0.5, 4.0), (X - 8, 36.2, c))
        for a in (-1, 1):
            for b in (-1, 1):
                k.turned(trim, [(0.9, 23), (0.9, 27.2), (1.1, 27.5), (0.1, 31.0)], 8, (X - 8 + a * 8.9, 0, c + b * 7.0))
    # The door: seven rounds of arches one within another, up a flight of steps.
    F = facing(X + 8.0, Z0, 1, 0)
    H = 15.0
    n = 12
    arc = lambda r, d, foot=0.0: [F(r * math.cos(math.pi * i / n), 9.5 + r * math.sin(math.pi * i / n), d) for i in range(n + 1)]  # noqa: E731
    leg = lambda r, d: [F(r, 1.6, d)] + arc(r, d) + [F(-r, 1.6, d)]  # noqa: E731
    rows = []
    for i in range(5):
        r = 6.4 - i * 0.62
        rows += [leg(r, -i * 0.9), leg(r - 0.3, -i * 0.9), leg(r - 0.3, -i * 0.9 - 0.9)]
    k.grid(trim, rows, angle=20)
    k.poly(mat("nh_door", 0x3C2A1E, 0.8), *leg(3.6, -4.4))
    k.poly(pane, *[F(x * 0.96, y, -4.3) for x, y in [(3.4, 7.0)] + [(3.4 * math.cos(math.pi * i / n), 9.5 + 3.4 * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-3.4, 7.0)]])
    for i in range(-2, 3):
        k.box(trim, (0.24, 4.6, 0.3), (i * 1.2, 7.2, -4.2), F)
    k.box(trim, (7.0, 0.7, 0.5), (0, 6.6, -4.2), F)
    # (The wall it's cut in, either side and over it, up to its gable.)
    outer = [(6.4 * math.cos(math.pi * i / n), 9.5 + 6.4 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for e in (-1, 1):
        half = [(x, y) for x, y in outer if x * e >= -1e-6]
        half.sort(key=lambda p: p[1])
        k.poly(buff, F(e * 7.4, 0), F(e * 7.4, 22.5), F(0, 22.5), *[F(x, y) for x, y in reversed(half)], F(e * 6.4, 0))
    for j in range(5):
        k.box(grey, (14.8, 0.6, 0.1), (0, 16.6 + j * 1.2, 0.0), F)
    for i in range(7):
        k.box(trim, (0.35, 3.2, 0.4), (-6.0 + i * 2.0, 17.4, 0.1), F)
        rounds(F, -6.0 + i * 2.0 + (1.0 if i < 6 else 0), 17.6, 19.4, 0.62, False) if i < 6 else None
    k.poly(buff, F(-7.4, 22.5), F(7.4, 22.5), F(0, 30.5))
    k.box(trim, (15.2, 0.6, 0.8), (0, 22.3, 0.1), F)
    rounds(F, 0, 24.0, 25.6, 1.0)
    for e in (-1, 1):
        k.pipe(trim, [F(e * 7.8, 22.4, 0.2), F(0, 31.0, 0.2)], 0.4, 4)
    k.box(trim, (13.6, 1.6, 5.0), (0, 0, -2.4), F)
    for i in range(8):
        k.box(trim, (13.6 + 0.4 * i, 1.6 - i * 0.2, 0.55), (0, 0, 0.3 + i * 0.5), F)
    # The two towers.
    for e in (-1, 1):
        c = (X + 2.6, Z0 + e * 12.2)
        w = 4.8
        for ax, az in SIDES:
            G = facing(c[0] + ax * w, c[1] + az * w, ax, az)
            banded(G, -w, w, 0, 41.0)
            for s in (-2.0, 2.0):
                for a, b in ((1.6, 4.0), (7.0, 10.4), (13.4, 16.6)):
                    rounds(G, s, a, b, 0.85, False)
            for s in (-2.6, 0, 2.6):
                rounds(G, s, 21.0, 26.6, 0.75, False)
                rounds(G, s, 31.0, 37.4, 0.8, False)
            for s in (-w + 0.35, w - 0.35):
                k.box(trim, (0.9, 41.0, 0.7), (s, 0, 0.1), G)
            for y in (5.8, 12.0, 19.0, 29.0, 40.6):
                k.box(trim, (2 * w + 0.6, 0.6, 0.8), (0, y, 0.15), G)
            dormer(k, buff, trim, pane, slate, G, 0, 41.0, 1.5, 3.0, 2.0)
        k.turned(slate, [(w * 1.12, 41.0), (w * 0.8, 47.0), (w * 0.34, 54.0), (0.1, 58.6)], 8, (c[0], 0, c[1]), turn=TAU / 16, angle=20)
        for a in (-1, 1):
            for b in (-1, 1):
                k.turned(trim, [(1.0, 40.0), (1.0, 45.4), (1.25, 45.8), (0.1, 50.4)], 8, (c[0] + a * w * 0.93, 0, c[1] + b * w * 0.93), turn=TAU / 16, angle=20)
    # Behind the front: the great hall and the galleries' long roofs.
    k.box(buff, (62, 17, 15), (X - 45, 0, Z0))
    range_roof(X - 76, X - 0.6, Z0 - 8, Z0 + 8, 17, 28.6, 0, "x")
    for z in (-60, -47, -34, 10, 23, 36, 49):
        k.box(buff, (86, 9.0, 10), (-5, 0, z))
        range_roof(-48, 38, z - 5, z + 5, 9.0, 13.4, 2, "x")
    k.box(buff, (16, 15, 128), (-50, 0, -3))
    return k.node("natural-history-museum", 6.0, 0.5, 8)


# ----------------------------------------------------------------------------- St Pancras
def st_pancras():
    # +z is the front on Euston Road, +x towards King's Cross. The Midland Grand's red brick with bands of
    # stone, pointed windows in rows, a steep roof with two rows of dormers, the clock tower at the east
    # end (82 m), the bigger tower with its pointed roof where the front curves round to the west.
    k = Kit()
    brick, stone = mat("stone", 0x9B4532, 0.9), mat("carved", 0xD6C6A6, 0.88)
    pane, slate = glass(0x39424A), mat("sp_slate", 0x4E5862, 0.72, 0.1)
    dial, black = mat("sp_dial", 0xF0EBDC, 0.45, 0.0, 0xF0E8D0, 0.25), mat("sp_iron", 0x22262A, 0.5, 0.4)
    T = 23.0

    def front(F, half, n, storeys=((0.8, 3.2, 1.0), (6.4, 9.8, 0.95), (12.8, 15.4, 0.8), (18.0, 20.2, 0.7)), top=T, dormers=True, plain=False):
        k.poly(brick, F(-half, 0), F(half, 0), F(half, top), F(-half, top))
        g = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * g
            for a, b, w in storeys:
                if plain:
                    w = min(w, g * 0.3)
                    k.poly(stone, F(s - w * 1.4, a - 0.3, 0.05), F(s + w * 1.4, a - 0.3, 0.05), F(s + w * 1.4, b, 0.05), F(s, b + w * 2.0, 0.05), F(s - w * 1.4, b, 0.05))
                    k.poly(pane, F(s - w, a, 0.1), F(s + w, a, 0.1), F(s + w, b, 0.1), F(s, b + w * 1.4, 0.1), F(s - w, b, 0.1))
                else:
                    gothic(k, brick, stone, pane, F, s, a, b, min(w, g * 0.3), n=3)
            if dormers:
                D = lambda x, y, d=0.0, s=s: F(s + x, y, d - 0.7)  # noqa: E731
                if i % 2 == 0:
                    dormer(k, brick, stone, pane, slate, D, 0, top + 0.4, 1.4, 3.4, 2.6)
                else:
                    E = lambda x, y, d=0.0, s=s: F(s + x, y, d - 3.0)  # noqa: E731
                    dormer(k, slate, stone, pane, slate, E, 0, top + 4.8, 0.9, 1.6, 1.6)
        for i in range(n + 1):
            k.box(brick, (0.8, top - 0.5, 0.5), (-half + i * g, 0, 0.1), F)
        for y, t in ((4.9, 0.6), (5.8, 0.25), (11.4, 0.4), (16.6, 0.4), (top - 0.7, 0.9)):
            k.box(stone, (2 * half, t, 0.55), (0, y, 0.18), F)
        rail(k, stone, F, -half, half, top, 1.0, 0.3, 6.0 if plain else 2.2)

    # The long front, a bay standing out at its middle.
    front(facing(23, 30, 0, 1), 35, 16)
    front(facing(23, 10, 0, -1), 35, 8, dormers=False, plain=True)
    k.grid(slate, [[(-13, T, 29.6), (58, T, 29.6)], [(-13, T + 11.6, 21.6), (58, T + 11.6, 21.6)], [(-13, T + 11.6, 18.6), (58, T + 11.6, 18.6)], [(-13, T, 10.4), (58, T, 10.4)]], angle=20)
    for i in range(7):
        x = -8 + i * 9.4
        k.box(brick, (3.0, 9.0, 1.7), (x, T + 7.0, 20.1))
        k.box(stone, (3.4, 0.6, 2.1), (x, T + 15.4, 20.1))
        for j in range(4):
            k.turned(brick, [(0.28, T + 16.0), (0.22, T + 17.4)], 6, (x - 1.0 + j * 0.68, 0, 20.1))
    F = facing(20, 32, 0, 1)
    front(F, 5.4, 3, top=T + 4.0, dormers=False)
    for e in (-1, 1):
        k.poly(brick, F(e * 5.4, 0, 0), F(e * 5.4, 0, -2), F(e * 5.4, T + 4, -2), F(e * 5.4, T + 4, 0))
    k.poly(brick, F(-5.4, T + 4), F(5.4, T + 4), F(0, T + 12))
    k.poly(slate, F(-5.8, T + 3.8, 0.2), F(0, T + 12.3, 0.2), F(0, T + 12.3, -10), F(-5.8, T + 3.8, -10))
    k.poly(slate, F(5.8, T + 3.8, 0.2), F(0, T + 12.3, 0.2), F(0, T + 12.3, -10), F(5.8, T + 3.8, -10))
    # The curve round to the west wing, which comes forward to the road.
    pts = [(-12, 30), (-24, 26.5), (-37, 24.5), (-47, 27), (-54, 34), (-57, 43), (-57, 56)]
    for p, q in zip(pts, pts[1:]):
        w = math.dist(p, q)
        t = ((q[0] - p[0]) / w, (q[1] - p[1]) / w)
        out = (-t[1], t[0]) if (-t[1]) * 1 + t[0] * 1 > 0 else (t[1], -t[0])
        front(facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, *out), w / 2, max(2, round(w / 4.2)))
    inner = [(-12, 12), (-26, 9), (-42, 7), (-60, 14), (-70, 26), (-74, 40), (-74, 56)]
    k.grid(slate, [[(x, T, z) for x, z in pts], [(mix(x, a, 0.42), T + 11, mix(z, b, 0.42)) for (x, z), (a, b) in zip(pts, inner)], [(mix(x, a, 0.58), T + 11, mix(z, b, 0.58)) for (x, z), (a, b) in zip(pts, inner)], [(x, T, z) for x, z in inner]], angle=20)
    for p, q in zip(inner, inner[1:]):
        w = math.dist(p, q)
        t = ((q[0] - p[0]) / w, (q[1] - p[1]) / w)
        out = (t[1], -t[0]) if t[1] * -1 + t[0] * 1 < 0 else (-t[1], t[0])
        c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        front(facing(c[0], c[1], *out), w / 2, max(2, round(w / 5.5)), dormers=False, plain=True)
    G = facing(-65.5, 56, 0, 1)
    front(G, 8.5, 4, top=T, dormers=False)
    k.poly(brick, G(-8.5, T), G(8.5, T), G(0, T + 11))
    gothic(k, brick, stone, pane, G, 0, T + 1.5, T + 4.0, 1.2)
    for e in (-1, 1):
        k.pipe(stone, [G(e * 8.7, T, 0.15), G(0, T + 11.3, 0.15)], 0.35, 4)
        k.turned(brick, [(1.5, 0), (1.5, T + 3), (1.9, T + 3.5), (0.1, T + 11)], 8, (-65.5 + e * 8.3, 0, 55.6), turn=TAU / 16, angle=20)
    # Down Midland Road.
    front(facing(-56, -18, -1, 0), 40, 12)
    front(facing(-14, -24, 1, 0), 33, 8, dormers=False, plain=True)
    front(facing(-35, -58, 0, -1), 21, 6, dormers=False, plain=True)
    k.grid(slate, [[(-55.6, T, -58), (-55.6, T, 14)], [(-46, T + 10.6, -58), (-46, T + 10.6, 14)], [(-24, T + 10.6, -58), (-24, T + 10.6, 14)], [(-14.4, T, -58), (-14.4, T, 14)]], angle=20)
    k.poly(brick, (-55.6, T, -58), (-14.4, T, -58), (-24, T + 10.6, -58), (-46, T + 10.6, -58))

    def tower(x, z, w, y1, clock=False):
        for ax, az in SIDES:
            Q = facing(x + ax * w, z + az * w, ax, az)
            k.poly(brick, Q(-w, 0), Q(w, 0), Q(w, y1), Q(-w, y1))
            for s in (-w * 0.46, w * 0.46):
                for a, b in ((1, 3.6), (6.6, 10), (13, 15.6), (18.2, 20.4)):
                    gothic(k, brick, stone, pane, Q, s, a, b, w * 0.17, n=4)
                gothic(k, brick, stone, pane, Q, s, T + 6, y1 - (19 if clock else 9), w * 0.2, n=4)
            for y in (4.9, 11.4, 16.6, T - 0.7, T + 4, y1 - 0.8):
                k.box(stone, (2 * w + 0.4, 0.55, 0.7), (0, y, 0.12), Q)
            for e in (-1, 1):
                k.box(brick, (w * 0.3, y1, 0.9), (e * w * 0.86, 0, 0.1), Q)
            if clock:
                k.box(stone, (2 * w + 1.0, 0.8, 1.2), (0, y1 - 12.4, 0.2), Q)
                k.poly(dial, *disc(Q, w * 0.55, 0.3, 0, y1 - 6.4, 24))
                k.grid(stone, [disc(Q, r, d, 0, y1 - 6.4, 24) for r, d in ((w * 0.55, 0.3), (w * 0.55, 0.55), (w * 0.68, 0.55), (w * 0.68, 0))], True, 20)
                k.box(black, (0.16, w * 0.5, 0.06), (0, y1 - 6.4, 0.42), Q)
                k.box(black, (w * 0.34, 0.2, 0.06), (w * 0.16, y1 - 6.5, 0.42), Q)
            else:
                dormer(k, brick, stone, pane, slate, Q, 0, y1, w * 0.3, 3.4, 3.0)
            rail(k, stone, Q, -w, w, y1, 1.3, 0.2, 1.1)
        for a in (-1, 1):
            for b in (-1, 1):
                r = w * 0.24
                k.turned(brick, [(r, T), (r, y1 + 3.2), (r * 1.3, y1 + 3.8), (0.1, y1 + 3.8 + r * 6)], 8, (x + a * w * 0.95, 0, z + b * w * 0.95), turn=TAU / 16, angle=20)

    tower(63.5, 20, 6.2, 58.0, True)
    k.turned(slate, [(6.0, 58), (4.4, 63), (3.2, 66.5)], 8, (63.5, 0, 20), turn=TAU / 16, angle=20)
    k.turned(stone, [(3.5, 66.4), (3.5, 67.0), (2.6, 67.2), (2.5, 70.6), (3.1, 71)], 8, (63.5, 0, 20), turn=TAU / 16, angle=20)
    k.turned(slate, [(3.0, 71), (1.4, 75.6), (0.1, 82)], 8, (63.5, 0, 20), turn=TAU / 16, angle=20)
    front(facing(73.4, 20, 1, 0), 10, 3, dormers=False)
    front(facing(71.5, 30, 0, 1), 2.0, 1, dormers=False)
    front(facing(71.5, 10, 0, -1), 2.0, 1, dormers=False)
    k.poly(slate, (69, T, 10), (73.4, T, 10), (73.4, T, 30), (69, T, 30))
    tower(-46, 17, 7.4, 48.0)
    k.grid(slate, [[(-46 + a * 7.4 * q, y, 17 + b * 7.4 * q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, y in ((1, 48), (0.72, 55), (0.2, 72))], True, 20)
    k.poly(slate, *[(-46 + a * 1.5, 72, 17 + b * 1.5) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.pipe(black, [(-46, 72, 17), (-46, 76, 17)], 0.14, 5)
    # The forecourt's arches at the foot of the front.
    for i in range(6):
        x = -6 + i * 9
        k.arch(brick, facing(x, 32.4, 0, 1), -4.5, 4.5, 0, 5.2, 0, 2.6, 2.0, 0, 2.2, 8, (0.35, 0.2), pane) if abs(x - 20) > 8 else None
    return k.node("st-pancras", 5.0, 0.5, 8)


# ---------------------------------------------------------------------------- Tate Modern
def tate_modern():
    # +x is the river's side. The old power station: a cliff of brown brick with tall slits of window, the
    # chimney (99 m) at the middle of its front, a long box of milky glass along the roof; the new
    # building behind it, a brick pyramid that twists as it goes up.
    k = Kit()
    brick, trim = mat("stone", 0x86604A, 0.92), mat("carved", 0x9A715A, 0.9)
    pane, milk = glass(0x2C343A), mat("tm_light", 0xDCE6E2, 0.35, 0.05, 0xCFE0DA, 0.12)
    dark = mat("tm_dark", 0x3A2F29, 0.9)
    X, H, L = 58.0, 26.0, 82.0

    def cliff(F, half, top, slits, plinth=True):
        k.poly(brick, F(-half, 0), F(half, 0), F(half, top), F(-half, top))
        for s, w, y0, y1 in slits:
            n = max(1, round(w / 1.3))
            k.box(pane, (w, y1 - y0, 0.1), (s, y0, 0.0), F)
            for i in range(n + 1):
                k.box(trim, (0.34, y1 - y0 + 1.2, 0.5), (s - w / 2 + w * i / n, y0 - 0.4, 0.05), F)
            for j in range(1, int((y1 - y0) / 3)):
                k.box(trim, (w, 0.18, 0.2), (s, y0 + j * 3, 0.05), F)
        # (Brick laid in ledges along the top, and at the corners.)
        for i in range(4):
            k.box(trim, (2 * half, 0.35, 0.34), (0, top - 1.0 - i * 0.9, 0.08), F)
        if plinth:
            k.box(trim, (2 * half, 1.4, 0.5), (0, 0, 0.1), F)
        for e in (-1, 1):
            k.box(brick, (2.4, top, 0.6), (e * (half - 1.2), 0, 0.05), F)

    F = facing(X, 0, 1, 0)
    slits = []
    for e in (-1, 1):
        for c in (23, 41, 62):
            slits += [(e * c, 9.0 if c != 41 else 11.0, 6.0, 22.0)]
    cliff(F, L, H, slits)
    for z in (-1, 1):
        cliff(facing((X + 19) / 2, z * L, 0, z), (X - 19) / 2, H, [(-6, 6.5, 6, 22), (7, 6.5, 6, 22)])
    # The boiler house, set back over it, and the glass box along its top.
    cliff(facing(52, 0, 1, 0), 78, 34.5, [], False)
    for z in (-1, 1):
        cliff(facing(42, z * 78, 0, z), 10, 34.5, [], False)
    cliff(facing(32, 0, -1, 0), 78, 34.5, [], False)
    k.poly(dark, (32, 34.4, -78), (52, 34.4, -78), (52, 34.4, 78), (32, 34.4, 78))
    k.poly(dark, (19, H - 0.1, -L), (X, H - 0.1, -L), (X, H - 0.1, L), (19, H - 0.1, L))
    k.box(milk, (15, 6.4, 150), (42, 34.6, 0))
    k.box(trim, (15.8, 0.4, 151), (42, 41, 0))
    for i in range(31):
        k.box(trim, (15.3, 6.4, 0.16), (42, 34.6, -75 + i * 5))
    # The turbine hall and the switch house behind.
    cliff(facing(-14, 8, -1, 0), 43, H, [(-26, 7, 4, 21), (-9, 7, 4, 21), (9, 7, 4, 21), (26, 7, 4, 21)])
    cliff(facing(2.5, 51, 0, 1), 16.5, H, [])
    k.poly(dark, (-14, H - 0.1, -76), (19, H - 0.1, -76), (19, H - 0.1, 76), (-14, H - 0.1, 51))
    k.poly(brick, (19, 0, -L), (-1, 0, -L), (-1, H, -L), (19, H, -L))
    k.poly(brick, (19, 0, L), (3, 0, L), (3, H, L), (19, H, L))
    k.poly(brick, (3, 0, L), (3, 0, 51), (3, H, 51), (3, H, L))
    k.box(milk, (9, 2.6, 128), (8, H, 0))
    # The chimney: square, its corners cut in, with four tall slots.
    for i, (w, y0, y1) in enumerate(((6.4, 0, 30), (5.7, 30, 92), (5.3, 92, 99))):
        for ax, az in SIDES:
            Q = facing(56.5 + ax * w, az * w, ax, az)
            k.poly(brick, Q(-w, y0), Q(w, y0), Q(w, y1), Q(-w, y1))
            if i == 1:
                for s in (-1.7, 1.7):
                    k.box(dark, (0.7, 52, 0.12), (s, 34, 0.0), Q)
                for e in (-1, 1):
                    k.box(trim, (1.1, 62, 0.45), (e * (w - 0.55), 30, 0.05), Q)
            if i == 0:
                k.box(trim, (4.6, 6.4, 0.5), (0, 0, 0.05), Q)
                k.box(pane, (3.6, 5.6, 0.2), (0, 0, 0.25), Q)
            for j in range(3):
                k.box(trim, (2 * w + 0.3, 0.4, 0.4), (0, y1 - 0.5 - j * 0.9, 0.05), Q)
        k.poly(dark if i == 2 else brick, *[(56.5 + a * w, y1, b * w) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    # The new building: its walls folding in from a wide foot to a narrow top.
    foot = [(-1, -76), (-16, -28), (-57, -43), (-62, -44), (-44, -78)]
    top = [(-19, -64), (-22, -50), (-38, -48), (-42, -50), (-38, -66)]
    ys = [0, 11, 22, 34, 46, 56, 64.5]
    ring = lambda y, out=0.0: [(mix(a, c, ease_(y / 64.5)), y, mix(b, d, ease_(y / 64.5))) for (a, b), (c, d) in zip(foot, top)]  # noqa: E731
    ease_ = lambda t: t  # noqa: E731
    k.grid(brick, [ring(y) for y in ys], True, 15)
    k.poly(dark, *ring(64.5))
    for y in (8, 19, 25, 37, 43, 52, 58):
        a, b = ring(y), ring(y + 1.7)
        c = (sum(p[0] for p in a) / 5, sum(p[2] for p in a) / 5)
        grow = lambda p, q=0.16: (p[0] + (p[0] - c[0]) / max(1, math.dist((p[0], p[2]), c)) * q, p[1], p[2] + (p[2] - c[1]) / max(1, math.dist((p[0], p[2]), c)) * q)  # noqa: E731
        k.grid(pane, [[grow(p) for p in a], [grow(p) for p in b]], True, 15)
    return k.node("tate-modern", 8.0, 0.52, 8)


# ---------------------------------------------------------------------------- Horse Guards
def horse_guards():
    # -x faces the parade ground, +x Whitehall. Three storeys of Portland stone, an arch through the middle,
    # lower wings with pavilions at their ends, a clock turret with a little dome.
    k = Kit()
    stone, trim = mat("stone", 0xD3CCBB, 0.9), mat("carved", 0xE0DACB, 0.88)
    pane, lead = glass(0x39424A), mat("hg_lead", 0x7B868A, 0.65, 0.15)
    dial = mat("hg_dial", 0x20262C, 0.5)
    gold = mat("hg_gold", 0xD8A93C, 0.32, 0.75)

    def block(x0, x1, z0, z1, top, n=(3, 3), arch=False, ped=False, rows=((1.0, 3.6, 0.9), (6.2, 9.6, 0.75))):
        for ax, az in SIDES:
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            F = facing(x1 if ax > 0 else x0 if ax < 0 else (x0 + x1) / 2, z1 if az > 0 else z0 if az < 0 else (z0 + z1) / 2, ax, az)
            m = n[0] if ax else n[1]
            g = 2 * h / m
            if arch and ax:
                k.arch(stone, F, -g / 2, g / 2, 0, 5.4, 0, 1.7, 3.0, 0, 3.0, 10, (0.45, 0.25), dial)
                k.poly(stone, F(-g / 2, 5.4), F(g / 2, 5.4), F(g / 2, top), F(-g / 2, top))
                for e in (-1, 1):
                    k.poly(stone, F(e * h, 0), F(e * g / 2, 0), F(e * g / 2, top), F(e * h, top))
            else:
                k.poly(stone, F(-h, 0), F(h, 0), F(h, top), F(-h, top))
            for i in range(m):
                s = -h + (i + 0.5) * g
                for j, (a, b, w) in enumerate(rows):
                    if b > top - 1 or (arch and ax and abs(s) < 0.1 and j == 0):
                        continue
                    k.box(pane, (w * 2, b - a, 0.08), (s, a, 0.02), F)
                    k.box(trim, (0.1, b - a, 0.14), (s, a, 0.04), F)
                    k.box(trim, (w * 2 + 0.9, 0.35, 0.5), (s, b + 0.1, 0.1), F)
                    for e in (-1, 1):
                        k.box(trim, (0.35, b - a, 0.3), (s + e * (w + 0.18), a, 0.05), F)
                    if j == 1:
                        k.poly(trim, F(s - w - 0.5, b + 0.45, 0.3), F(s + w + 0.5, b + 0.45, 0.3), F(s, b + 1.2, 0.3))
            for j in range(4):
                k.box(trim, (2 * h, 0.5, 0.16), (0, 0.3 + j * 1.15, 0.03), F)
            k.box(trim, (2 * h + 0.3, 0.45, 0.5), (0, 5.2, 0.08), F)
            k.cornice(trim, F, -h - 0.2, h + 0.2, [(0, top - 0.9), (0.25, top - 0.6), (0.7, top - 0.2), (0.7, top + 0.2), (0, top + 0.4)], False)
            if ped and ax:
                temple_front(k, stone, trim, F, h * 0.72, top + 0.2, 2.6, 1.0, 0.4, False)
        k.poly(lead, (x0, top + 0.2, z0), (x1, top + 0.2, z0), (x1, top + 0.2, z1), (x0, top + 0.2, z1))

    block(-18, 4, -10, 10, 15.6, (3, 4), True, True, ((1.0, 3.6, 0.8), (6.2, 9.4, 0.8), (11.6, 13.4, 0.7)))
    for e in (-1, 1):
        a, b = sorted((e * 10, e * 34))
        block(-14, 4, a, b, 11.0, (5, 4))
        a, b = sorted((e * 34, e * 47))
        block(-24, -4, a, b, 13.4, (3, 4), False, True)
        a, b = sorted((e * 15, e * 41))
        block(13, 25, a, b, 10.6, (5, 3))
        # (Raised corners on the middle block.)
        k.box(stone, (7.0, 3.6, 5.6), (-14.4, 15.6, e * 7.1))
        k.grid(lead, [[(-14.4 + p * 3.7 * q, y, e * 7.1 + r * 3.0 * q) for p, r in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, y in ((1, 19.2), (0.1, 21.4))], True, 20)
    # The turret.
    c = (-7, 0, 0)
    k.box(stone, (8.4, 4.6, 8.4), (c[0], 15.6, 0))
    for ax, az in SIDES:
        F = facing(c[0] + ax * 4.2, az * 4.2, ax, az)
        k.cornice(trim, F, -4.4, 4.4, [(0, 19.4), (0.5, 19.9), (0.5, 20.3), (0, 20.4)], False)
        F = facing(c[0] + ax * 3.3, az * 3.3, ax, az)
        k.poly(stone, F(-2.2, 20.2), F(2.2, 20.2), F(2.2, 26.4), F(-2.2, 26.4))
        k.poly(dial, *disc(F, 1.35, 0.2, 0, 23.6, 20))
        k.grid(gold, [disc(F, r, 0.24, 0, 23.6, 20) for r in (1.45, 1.2)], True)
        k.box(gold, (0.1, 1.0, 0.05), (0, 23.6, 0.26), F)
        k.box(gold, (0.7, 0.1, 0.05), (0.3, 23.6, 0.26), F)
    k.turned(stone, [(3.5, 20.2), (3.5, 26.4)], 8, c, turn=TAU / 16, angle=20)
    k.turned(trim, [(3.5, 26.2), (4.2, 26.8), (4.2, 27.2), (3.2, 27.4)], 8, c, turn=TAU / 16, angle=20)
    k.turned(pane, [(2.0, 27.4), (2.0, 30.4)], 8, c, turn=TAU / 16, angle=20)
    for i in range(8):
        a = TAU * i / 8
        k.turned(trim, [(0.28, 27.4), (0.24, 30.4)], 6, (c[0] + math.cos(a) * 2.5, 0, math.sin(a) * 2.5))
    k.turned(trim, [(2.6, 30.3), (3.1, 30.5), (3.1, 30.9), (2.6, 31.0)], 16, c)
    k.turned(lead, [(2.7, 31.0), (2.5, 32.4), (1.7, 33.6), (0.5, 34.3), (0.4, 35.2), (0.05, 36.8)], 16, c)
    k.ball(gold, 0.35, (c[0], 36.8, 0))
    return k.node("horse-guards", 5.0, 0.5, 10)


# ---------------------------------------------------------------------- columns and arches
def monument():
    # Wren's column to the Great Fire: 62 m, a carved pedestal, a fluted shaft, a cage, a copper urn of flames.
    k = Kit()
    stone, trim = mat("stone", 0xC9C1AE, 0.9), mat("carved", 0xD8D1C0, 0.88)
    gold, iron = mat("mo_gold", 0xD9A62E, 0.3, 0.8), mat("mo_iron", 0x2B2F31, 0.5, 0.4)
    for i, w in enumerate((8.6, 8.0, 7.4)):
        k.box(stone, (w, 0.5, w), (0, i * 0.5, 0))
    k.box(stone, (6.4, 9.4, 6.4), (0, 1.5, 0))
    for ax, az in SIDES:
        F = facing(ax * 3.2, az * 3.2, ax, az)
        k.box(trim, (4.6, 5.4, 0.18), (0, 3.2, 0.05), F)
        k.relief(trim, F, -2.0, 2.0, 3.6, 8.2, 12, 12, lambda s, y: 0.2 + 0.24 * abs(math.sin(s * 3.1 + math.sin(y * 1.9)) * math.cos(y * 2.2 + s)))
        k.cornice(trim, F, -3.3, 3.3, [(0, 10.2), (0.3, 10.4), (0.8, 10.9), (0.8, 11.4), (-1.0, 11.6)], False)
        for e in (-1, 1):
            k.turned(trim, [(0.5, 11.4), (0.7, 12.2), (0.3, 13.2), (0.05, 13.8)], 6, F(e * 2.9, 0, -0.2))
    k.box(trim, (5.4, 0.9, 5.4), (0, 11.4, 0))
    k.turned(trim, [(2.7, 12.3), (2.8, 12.8), (2.4, 13.4), (2.28, 13.6)], 24)
    rows = []
    for y, r in ((13.6, 2.28), (24, 2.24), (36, 2.12), (48.2, 1.94)):
        rows.append([(math.cos(TAU * j / 48) * r * (1 - 0.06 * (j % 2)), y, math.sin(TAU * j / 48) * r * (1 - 0.06 * (j % 2))) for j in range(48)])
    k.grid(stone, rows, True, 25)
    k.turned(trim, [(1.94, 48.2), (2.2, 48.4), (2.1, 49.0), (2.7, 50.0)], 24)
    k.box(trim, (6.2, 0.9, 6.2), (0, 50.0, 0))
    for ax, az in SIDES:
        F = facing(ax * 2.9, az * 2.9, ax, az)
        for i in range(12):
            k.box(iron, (0.06, 2.6, 0.06), (mix(-2.9, 2.9, i / 11), 50.9, 0), F)
        for y in (52.0, 53.4):
            k.box(iron, (5.8, 0.1, 0.1), (0, y, 0), F)
    k.turned(stone, [(1.7, 50.9), (1.7, 54.4), (2.0, 54.7), (1.4, 55.4), (1.0, 56.4)], 20)
    k.turned(gold, [(0.5, 56.2), (1.3, 57.0), (1.55, 57.9), (1.3, 58.5)], 16)
    for i in range(16):
        a = TAU * i / 16
        r = 1.25 if i % 2 else 0.8
        k.pipe(gold, [(math.cos(a) * r, 58.2, math.sin(a) * r), (math.cos(a + 0.3) * r * 1.15, 59.6, math.sin(a + 0.3) * r * 1.15), (math.cos(a) * r * 0.5, 60.8 + (i % 3) * 0.5, math.sin(a) * r * 0.5)], [0.34, 0.26, 0.03], 5)
    return k.node("monument", 4.0, 0.5, 12)


def wellington_arch():
    # +z and -z are its two faces. One arch between pairs of columns, and over it Peace coming down on a
    # chariot with four horses, all in dark bronze.
    k = Kit()
    stone, trim = mat("stone", 0xD2CBBA, 0.9), mat("carved", 0xE0DACB, 0.88)
    bronze, iron = mat("wa_bronze", 0x3B3F38, 0.5, 0.5), mat("wa_iron", 0x2A3B34, 0.5, 0.4)
    W, D, T = 10.4, 6.6, 13.0
    for az in (-1, 1):
        F = facing(0, az * D, 0, az)
        k.arch(stone, F, -4.3, 4.3, 0, T, 0, 2.9, 6.4, 0, D, 12, (0.5, 0.25))
        for e in (-1, 1):
            a, b = sorted((e * 4.3, e * W))
            k.poly(stone, F(a, 0), F(b, 0), F(b, T), F(a, T))
            k.box(trim, (3.2, 3.6, 0.16), (e * 7.3, 5.0, 0.03), F)
            for s in (5.0, 9.6):
                k.box(trim, (1.5, 1.8, 1.8), (e * s, 0, 0.9), F)
                k.turned(trim, [(0.62, 1.8), (0.54, 2.4), (0.54, 5), (0.45, 9.4), (0.55, 9.6), (0.85, 10.8)], 12, F(e * s, 0, 1.0), angle=40)
                k.box(trim, (1.5, 2.4, 1.8), (e * s, 10.8, 0.8), F)
        k.cornice(trim, F, -W, W, [(0, 10.8), (0.3, 11.0), (0.35, 12.0), (1.1, 12.5), (1.1, 13.1), (0, 13.3)], True)
        for i in range(15):
            s = (i - 7) * 0.4
            k.box(iron, (0.08, 5.6, 0.08), (s, 0.1, -D + 0.3), F)
        k.box(iron, (5.8, 0.2, 0.12), (0, 5.6, -D + 0.3), F)
    for ax in (-1, 1):
        F = facing(ax * W, 0, ax, 0)
        k.poly(stone, F(-D, 0), F(D, 0), F(D, T), F(-D, T))
        k.cornice(trim, F, -D, D, [(0, 10.8), (0.3, 11.0), (0.35, 12.0), (1.1, 12.5), (1.1, 13.1), (0, 13.3)], True)
        k.box(trim, (1.8, 3.0, 0.2), (0, 1.0, 0.05), F)
    k.poly(stone, (-W, 13.2, -D), (W, 13.2, -D), (W, 13.2, D), (-W, 13.2, D))
    k.box(stone, (17.4, 3.4, 10.2), (0, 13.2, 0))
    k.box(trim, (18.0, 0.5, 10.8), (0, 16.6, 0))
    k.box(stone, (12.0, 1.0, 8.4), (0, 17.1, 0))
    # The four horses, rearing side by side, the car behind and its winged driver.
    for i, x in enumerate((-3.9, -1.4, 1.4, 3.9)):
        lean = 0.5 if i in (0, 3) else 0.0
        z = 1.2 + lean
        s = 1 if x > 0 else -1
        k.pipe(bronze, [(x, 20.4, z - 2.0), (x, 21.2, z), (x + s * lean * 0.4, 22.4, z + 1.5)], [0.75, 0.85, 0.7], 8)
        k.pipe(bronze, [(x + s * lean * 0.4, 22.3, z + 1.5), (x + s * lean * 0.6, 24.2, z + 2.3)], [0.62, 0.36], 7)
        k.pipe(bronze, [(x + s * lean * 0.6, 24.4, z + 2.1), (x + s * lean * 0.7, 23.7, z + 3.3)], [0.4, 0.2], 6)
        for e in (-0.35, 0.35):
            k.pipe(bronze, [(x + e, 20.4, z - 2.0), (x + e, 19.2, z - 1.4), (x + e, 18.1, z - 2.1)], [0.42, 0.24, 0.16], 5)
            k.pipe(bronze, [(x + e, 22.0, z + 1.5), (x + e, 22.0 + e, z + 2.8), (x + e, 20.8 + e, z + 3.1)], [0.32, 0.2, 0.14], 5)
        k.pipe(bronze, [(x, 20.6, z - 2.6), (x, 19.4, z - 3.4)], [0.3, 0.1], 5)
    k.box(bronze, (3.0, 1.8, 2.2), (0, 18.6, -3.2))
    for e in (-1, 1):
        F = facing(e * 1.7, -3.2, e, 0)
        k.grid(bronze, [disc(F, r, d, 0, 19.2, 14) for r, d in ((1.2, 0), (1.2, 0.2), (0.95, 0.2), (0.95, 0))], True, 20)
        for j in range(4):
            a = math.pi * j / 4
            k.pipe(bronze, [F(-math.cos(a) * 1.1, 19.2 - math.sin(a) * 1.1, 0.1), F(math.cos(a) * 1.1, 19.2 + math.sin(a) * 1.1, 0.1)], 0.07, 4)
    statue(k, bronze, (0, 20.4, -3.0), 5.6, math.pi / 2, True)
    for e in (-1, 1):
        k.add(bronze, [(e * 0.4, 24.8, -3.4), (e * 4.2, 28.2, -4.6), (e * 3.2, 25.4, -4.4), (e * 0.5, 23.2, -3.6)], [(0, 1, 2, 3)], 20)
        k.add(bronze, [(e * 0.4, 24.8, -3.5), (e * 4.2, 28.2, -4.7), (e * 3.2, 25.4, -4.5), (e * 0.5, 23.2, -3.7)], [(3, 2, 1, 0)], 20)
    return k.node("wellington-arch", 4.0, 0.5, 12)


def eros():
    # The fountain in the middle of Piccadilly Circus: eight-sided steps, a bronze basin on its foot, and the
    # winged archer on one leg, in pale aluminium.
    k = Kit()
    stone = mat("stone", 0xA9A49A, 0.9)
    bronze, silver = mat("er_bronze", 0x3F5148, 0.5, 0.5), mat("er_silver", 0xC6CACC, 0.35, 0.7)
    for i, r in enumerate((7.4, 6.9, 6.4, 5.9, 5.4)):
        k.turned(stone, [(r, i * 0.17), (r, (i + 1) * 0.17), (r - 0.6, (i + 1) * 0.17)], 8, turn=TAU / 16, angle=20)
    k.turned(bronze, [(3.4, 0.85), (3.6, 1.2), (3.3, 1.9), (3.5, 2.1), (3.1, 2.2), (2.2, 1.9)], 16, angle=30)
    k.turned(bronze, [(2.3, 1.9), (1.6, 2.6), (1.1, 3.8), (1.5, 4.4), (2.3, 4.9), (2.4, 5.1), (1.4, 5.0), (0.8, 5.4), (0.55, 6.6), (0.9, 7.0), (0.95, 7.3), (0.5, 7.5)], 16, angle=40)
    for i in range(8):
        a = TAU * i / 8
        k.ball(bronze, 0.36, (math.cos(a) * 1.7, 3.2, math.sin(a) * 1.7), (1, 1.5, 1), 7, 5)
        k.pipe(bronze, [(math.cos(a) * 2.2, 5.0, math.sin(a) * 2.2), (math.cos(a) * 2.7, 5.5, math.sin(a) * 2.7), (math.cos(a) * 2.9, 5.1, math.sin(a) * 2.9)], [0.2, 0.16, 0.08], 5)
    # (Leaning forward on his left foot, the other leg out behind, the bow held out.)
    k.pipe(silver, [(0, 7.4, 0), (0.1, 8.1, 0.02), (0.18, 8.75, 0)], [0.1, 0.13, 0.17], 7)
    k.pipe(silver, [(0.18, 8.75, 0.1), (-0.45, 8.6, 0.12), (-1.0, 8.95, 0.12)], [0.17, 0.13, 0.06], 7)
    k.pipe(silver, [(0.16, 8.7, 0.04), (0.4, 9.3, 0.02), (0.62, 9.75, 0)], [0.2, 0.2, 0.23], 8)
    k.ball(silver, 0.17, (0.8, 10.12, 0), (1, 1.2, 1), 8, 6)
    k.pipe(silver, [(0.62, 9.7, -0.2), (1.1, 9.75, -0.4), (1.6, 9.9, -0.45)], [0.1, 0.08, 0.05], 6)
    k.pipe(silver, [(0.6, 9.7, 0.22), (0.2, 9.75, 0.6), (0.5, 9.9, 0.75)], [0.1, 0.08, 0.05], 6)
    k.pipe(silver, [(1.5, 9.1, -0.5), (1.85, 9.5, -0.48), (1.7, 9.9, -0.46), (1.9, 10.3, -0.44), (1.55, 10.75, -0.42)], 0.035, 4)
    for e in (-1, 1):
        w = [(0.45, 9.75, e * 0.12), (0.1, 10.7, e * 0.5), (-0.3, 11.2, e * 1.0), (-0.25, 10.3, e * 1.05), (-0.1, 9.7, e * 0.7), (0.3, 9.35, e * 0.2)]
        k.add(silver, w, [tuple(range(6))], 20)
        k.add(silver, [(x - 0.03, y, z) for x, y, z in w], [tuple(reversed(range(6)))], 20)
    return k.node("eros", 3.0, 0.5, 12)


MORE = {f.__name__.replace("_", "-"): f for f in (natural_history_museum, st_pancras, tate_modern, horse_guards, monument, wellington_arch, eros)}
