"""More of Europe's best-known sights for City Drive, as europe.py: Venice's Rialto bridge and the Salute, Paris's
École Militaire, Madrid's royal palace and Cibeles palace, Budapest's Fisherman's Bastion.
Made from the open map's outlines and roofs and their known sizes.
  python europe_sights.py OUT id...    ( x along the entry's heading, z to the right of it; metres )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bridges import level, ribbon, run  # noqa: E402
from europe_west import block, bowed, off, sides, top  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import light, slated  # noqa: E402
from mason import TAU, Frame, Kit, around, ease, mix  # noqa: E402
from paris import disc, facing, rail, statue, temple_front  # noqa: E402
from paris_more import dormers, hipped, storeys  # noqa: E402
from rome import cupola, flat, giant, person, window  # noqa: E402


# ----------------------------------------------------------------------- Venice: the Rialto bridge
def rialto():
    # One stone arch over the Grand Canal ( along x ), two rows of arcaded shops that climb it, a portico at its top.
    k = Kit()
    stone, trim, shade = mat("ri_stone", 0xD8D2C2, 0.9), mat("ri_trim", 0xE8E3D6, 0.86), mat("ri_shade", 0xB3AC9C, 0.94)
    lead, wood, walk = mat("ri_lead", 0x9AA0A2, 0.6, 0.15), mat("ri_wood", 0x4C3A2A, 0.8), mat("ri_walk", 0xB9B2A4, 0.95)
    lit, blue = mat("ri_lit", 0xE9C487, 0.6, 0.0, 0xF0BE70, 0.35), mat("ri_awning", 0x7A2F2A, 0.9)
    R, OUT, IN, BACK = 24.0, 11.0, 3.2, 7.5
    at = level(R, 7.2, 1.7, 1.7, 1.25)
    xs = run(-R, R, 2.0)
    # The arch: 28.8 m wide, its crown 7 m over the water; its ring, the spandrels, the abutments.
    half, crown = 14.4, at(0) - 1.15
    foot = 0.2
    rise = crown - foot
    r = (half * half + rise * rise) / (2 * rise)
    t = math.asin(half / r)
    curve = [(r * math.sin(mix(-t, t, i / 24)), crown - r + r * math.cos(mix(-t, t, i / 24))) for i in range(25)]
    k.grid(shade, [[(x, y, z) for x, y in curve] for z in (-OUT, OUT)], angle=40)
    for sg in (-1, 1):
        z = sg * OUT
        k.grid(stone, [[(x, y, z) for x, y in curve], [(x, at(x) - 0.1, z) for x, y in curve]])
        out = [(r + 1.15) / r]
        k.grid(trim, [[(x * a, (y - crown + r) * a + crown - r, z + sg * b) for x, y in curve] for a, b in ((1, 0), (1, 0.22), (out[0], 0.22), (out[0], 0))], angle=30)
        for e in (-1, 1):
            k.poly(stone, (e * half, -3, z), (e * R, -3, z), (e * R, at(R) - 0.1, z), (e * half, at(half) - 0.1, z), (e * half, foot, z))
            # Gabriel on one side of the arch, Mary on the other; two saints on the bridge's other face.
            person(k, trim, off(facing(e * 13.6, z, 0, sg), 0.1)(0, 2.2, 0.35), 2.4, 8, math.atan2(sg, 0))
            k.box(trim, (1.2, 0.35, 0.8), (e * 13.6, 1.85, z + sg * 0.35))
        # A moulding that climbs with the bridge, under its balustrade.
        for y0, h, p in ((-0.55, 0.22, 0.28), (-0.33, 0.33, 0.5)):
            k.grid(trim, [[(x, at(x) + y0 + a, z + sg * b) for x in xs] for a, b in ((0, 0), (0, p), (h, p), (h, 0))], angle=20)
        for a, w in ((0.0, 0.34), (0.98, 0.42)):
            k.grid(trim, [[(x, at(x) + a + b, z - sg * 0.2 + c) for x in xs] for b, c in ((0, -w / 2), (0, w / 2), (0.2, w / 2), (0.2, -w / 2), (0, -w / 2))], angle=20)
        n = 66
        for i in range(n + 1):
            x = mix(-R + 0.3, R - 0.3, i / n)
            if i % 11 == 0:
                k.box(trim, (0.55, 1.25, 0.5), (x, at(x), z - sg * 0.2))
            else:
                k.turned(trim, [(0.1, 0.2), (0.17, 0.42), (0.07, 0.72), (0.12, 0.98)], 5, (x, at(x), z - sg * 0.2), angle=60)
    for x in (-R, R):
        k.poly(stone, (x, -3, -OUT), (x, -3, OUT), (x, at(x) - 0.1, OUT), (x, at(x) - 0.1, -OUT))
    # Three ways over it: the middle one is the game's; the outer two are steps.
    for sg in (-1, 1):
        ribbon(k, walk, xs, sg * (IN + 0.0), sg * (OUT + 0.02), lambda x: at(x) + 0.1, 0.4, shade)
        for i in range(56):
            x = mix(3.4, R - 1, (i % 28) / 27) * (1 if i < 28 else -1)
            k.box(trim, (0.12, 0.05, OUT - BACK - 0.7), (x, at(x) + 0.09, sg * (OUT + BACK) / 2))
    ribbon(k, shade, xs, -IN, IN, lambda x: at(x) - 0.2, 0.2)
    # The shops: six arches to a side of each half, front and back, under roofs of lead that climb too.
    a0, a1, n, H = 3.5, 21.5, 6, 5.0
    w = (a1 - a0) / n
    for e in (-1, 1):
        low, high = at(a1), at(a0)

        def deck(x):
            return mix(high, low, (abs(x) - a0) / (a1 - a0))

        for sg in (-1, 1):
            for z, out in ((sg * IN, -sg), (sg * BACK, sg)):
                F = facing(0, z, 0, out)
                S = lambda s, y, d=0.0, F=F: (lambda p: (p[0], p[1] + deck(p[0]), p[2]))(F(s, y, d))  # noqa: E731
                way = 1 if F(1, 0)[0] > 0 else -1
                for i in range(n):
                    mid = way * e * (a0 + (i + 0.5) * w)
                    k.arch(stone, S, mid - w / 2, mid + w / 2, 0, H - 0.6, mid, w * 0.33, 2.6, 0, 0.7, 8, (0.28, 0.14), lit if (i * 7 + e + sg) % 3 else wood)
                    k.box(trim, (0.34, 0.6, 0.3), (mid, 2.6 + w * 0.33 - 0.05, 0.1), S)
                    # A counter and an awning, shutters let down either side.
                    k.box(wood, (w * 0.62, 0.95, 0.3), (mid, 0, -0.2), S)
                    if out == -sg or i % 2:
                        k.add(blue, [S(mid - w * 0.36, 2.75, 0.05), S(mid + w * 0.36, 2.75, 0.05), S(mid + w * 0.36, 2.15, 0.95), S(mid - w * 0.36, 2.15, 0.95)], [(0, 1, 2, 3)])
                for i in range(n + 1):
                    k.box(trim, (0.42, H - 0.6, 0.16), (way * e * (a0 + i * w), 0, 0.06), S)
                q = sorted((way * e * a0, way * e * a1))
                k.grid(trim, [[S(s, y, d) for d, y in ((0, H - 0.75), (0.25, H - 0.6), (0.25, H - 0.35), (0.55, H - 0.1), (0.55, H + 0.1), (0, H + 0.15))] for s in q], angle=20)
            ridge = sg * (IN + BACK) / 2
            for z in (sg * (IN - 0.55), sg * (BACK + 0.55)):
                k.poly(lead, (e * a0, high + H + 0.1, z), (e * a1, low + H + 0.1, z), (e * a1, low + H + 1.25, ridge), (e * a0, high + H + 1.25, ridge))
                for i in range(1, 12):
                    x = e * mix(a0, a1, i / 12)
                    k.pipe(lead, [(x, deck(x) + H + 0.12, z), (x, deck(x) + H + 1.27, ridge)], 0.07, 3, caps=False)
            # The end wall, at the bridge's foot.
            G = facing(e * a1, ridge, e, 0)
            g = (BACK - IN) / 2
            k.poly(stone, G(-g, low - 0.3), G(g, low - 0.3), G(g, low + H), G(0, low + H + 1.25), G(-g, low + H))
            bowed(k, wood, trim, G, 0, low + 0.3, low + 3.6, 1.0, 0.22, False)
    # The portico at the top: an arch to each side, open right through to the canal, under a pediment.
    y0, top_ = at(3) - 0.1, 8.0
    for sg in (-1, 1):
        for z, out in ((sg * (IN - 0.35), -sg), (sg * (BACK + 0.35), sg)):
            F = facing(0, z, 0, out)
            k.arch(stone, F, -a0 - 0.2, a0 + 0.2, y0, y0 + top_ - 1.0, 0, 2.05, y0 + 4.2, y0, 0.8, 14, (0.42, 0.2), None, True)
            for s in (-2.95, 2.95):
                flat(k, trim, F, s, y0, y0 + top_ - 1.0, 0.8, 0.28)
            k.box(trim, (0.6, 1.0, 0.45), (0, y0 + 6.1, 0.12), F)
            k.cornice(trim, F, -a0 - 0.3, a0 + 0.3, [(0, y0 + top_ - 1.2), (0.3, y0 + top_ - 1.0), (0.3, y0 + top_ - 0.6), (0.75, y0 + top_ - 0.3), (0.75, y0 + top_), (0, y0 + top_ + 0.05)])
            k.add(trim, [F(-a0 - 0.9, y0 + top_, 0.75), F(a0 + 0.9, y0 + top_, 0.75), F(0, y0 + top_ + 2.0, 0.75), F(-a0 - 0.9, y0 + top_, 0), F(a0 + 0.9, y0 + top_, 0), F(0, y0 + top_ + 2.0, 0)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], 20)
            k.poly(shade, F(-a0 + 0.3, y0 + top_ + 0.3, 0.78), F(a0 - 0.3, y0 + top_ + 0.3, 0.78), F(0, y0 + top_ + 1.55, 0.78))
        z0, z1 = sorted((sg * (IN - 0.35), sg * (BACK + 0.35)))
        for e in (-1, 1):
            k.poly(lead, (e * (a0 + 0.9), y0 + top_, z0), (e * (a0 + 0.9), y0 + top_, z1), (0, y0 + top_ + 2.0, z1), (0, y0 + top_ + 2.0, z0))
            k.poly(stone, (e * (a0 + 0.2), y0, z0), (e * (a0 + 0.2), y0, z1), (e * (a0 + 0.2), y0 + top_ - 0.6, z1), (e * (a0 + 0.2), y0 + top_ - 0.6, z0))
    return k.node("rialto", 4.0, 0.5, 12)


# ---------------------------------------------------------------------------- Venice: the Salute
def scroll(k, m, F, s, d0, y0, y1, reach, thick):
    """A great curled buttress standing out from a drum: its spiral at the bottom, its tail up the wall."""
    path = [(d0 + 0.15 + reach * 0.62 * (1 - i / 8) ** 1.8, mix(y0 + (y1 - y0) * 0.5, y1, (i / 8) ** 0.8)) for i in range(9)]
    c, r = (d0 + reach * 0.56, y0 + (y1 - y0) * 0.27), (y1 - y0) * 0.27
    ring = [(c[0] + r * math.cos(TAU * i / 14), c[1] + r * math.sin(TAU * i / 14)) for i in range(14)]
    for q in (-thick / 2, thick / 2):
        k.poly(m, *[F(s + q, y, d) for d, y in ring])
        k.poly(m, *[F(s + q, y, d) for d, y in path], F(s + q, y0, d0), F(s + q, y0, c[0]))
    k.grid(m, [[F(s + q, y, d) for d, y in ring] for q in (-thick / 2, thick / 2)], True, 50)
    k.grid(m, [[F(s + q, y, d) for d, y in path] for q in (-thick / 2, thick / 2)], angle=50)
    eye = [(c[0] + r * 0.42 * math.cos(TAU * i / 10), c[1] + r * 0.42 * math.sin(TAU * i / 10)) for i in range(10)]
    k.grid(m, [[F(s + q, y, d) for d, y in eye] for q in (-thick * 0.72, thick * 0.72)], True, 50, True)


def salute():
    # An octagon under a great dome held by curled buttresses, chapels round it, a smaller domed choir with two
    # bell towers behind ( -x ); the front, like a triumphal arch, looks over the Grand Canal ( +x, north ).
    k = Kit()
    stone, trim, shade = mat("sa_stone", 0xDDD9CE, 0.9), mat("sa_trim", 0xEEEAE0, 0.86), mat("sa_shade", 0xB7B2A6, 0.94)
    lead, pane, gold = mat("sa_lead", 0x7F8B92, 0.55, 0.2), mat("sa_pane", 0x3C464C, 0.3, 0.2), mat("sa_gold", 0xD8B04C, 0.35, 0.6)
    roof, door = mat("sa_roof", 0x8E9498, 0.7, 0.1), mat("sa_door", 0x4E5A4C, 0.7)
    X, Z, STEP = 9.0, 1.5, 2.6
    # The steps, eight-sided, down to the water's edge.
    for i in range(9):
        k.turned(trim if i % 2 else stone, [(23.2 - i * 0.42, i * STEP / 9), (23.2 - i * 0.42, (i + 1) * STEP / 9), (22.6 - i * 0.42, (i + 1) * STEP / 9)], 8, (X, 0, Z), turn=math.pi / 8, angle=20)
    k.poly(stone, *[(X + math.cos(TAU * (i + 0.5) / 8) * 19.8, STEP, Z + math.sin(TAU * (i + 0.5) / 8) * 19.8) for i in range(8)])
    # The octagon and its chapels: each a small temple front with a wide half-round window.
    R1, H1 = 17.0, 15.0
    apothem = R1 * math.cos(math.pi / 8)
    k.turned(stone, [(R1, STEP), (R1, H1 + 2)], 8, (X, 0, Z), turn=math.pi / 8, angle=20)
    side = R1 * math.sin(math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        F = around(a, apothem, 0, X, Z)
        if i == 4:
            continue
        if i == 0:
            # The front: four giant half-columns, a tall arch with the bronze door, statues in niches, a pediment.
            G = around(a, apothem + 3.0, 0, X, Z)
            W = 8.6
            for e in (-1, 1):
                k.poly(stone, G(e * W, STEP), G(e * W, STEP, -4), G(e * W, H1 + 1.6, -4), G(e * W, H1 + 1.6))
            k.arch(stone, G, -W, W, STEP, H1 + 1.6, 0, 3.1, STEP + 7.4, STEP, 1.8, 14, (0.5, 0.3), pane)
            k.box(door, (3.4, 6.2, 0.4), (0, STEP, -1.5), G)
            k.box(trim, (4.6, 0.7, 0.9), (0, STEP + 6.2, -1.4), G)
            for e in (-1, 1):
                for s in (4.3, 7.7):
                    k.box(trim, (1.7, 2.4, 1.7), (e * s, STEP, 0.6), G)
                    giant(k, trim, G, e * s, 0.6, STEP + 2.4, H1 + 0.2, 0.62, 12)
                for y in (STEP + 1.6, STEP + 6.6):
                    k.poly(shade, *[G(e * 6.0 + q, y + v, 0.03) for q, v in [(-0.75, 0), (0.75, 0)] + [(0.75 * math.cos(math.pi * j / 8), 2.6 + 0.75 * math.sin(math.pi * j / 8)) for j in range(9)]])
                    person(k, trim, G(e * 6.0, y + 0.1, 0.35), 2.4, 8)
            k.cornice(trim, G, -W - 0.6, W + 0.6, [(0, H1 + 0.1), (0.9, H1 + 0.3), (0.9, H1 + 1.0), (1.7, H1 + 1.5), (1.7, H1 + 2.0), (0, H1 + 2.1)])
            temple_front(k, stone, trim, off(G, 0.5), W, H1 + 2.0, 4.4, 5.0, 1.2, False)
            for s, y in ((-W, H1 + 2.2), (0, H1 + 6.9), (W, H1 + 2.2)):
                statue(k, trim, G(s, y, 0.2), 3.2, triangles=260)
            continue
        # A chapel: two storeys of wall, pilasters, a pediment, the bath-house window over a niche.
        G = around(a, apothem + 2.6, 0, X, Z)
        W = 6.2
        for e in (-1, 1):
            k.poly(stone, G(e * W, 0), G(e * W, 0, -4), G(e * W, H1 - 2, -4), G(e * W, H1 - 2))
        k.poly(stone, G(-W, 0), G(W, 0), G(W, H1 - 2), G(-W, H1 - 2))
        k.poly(pane, *[G(3.0 * math.cos(math.pi * j / 12), 7.6 + 3.0 * math.sin(math.pi * j / 12), 0.06) for j in range(13)])
        arc = [(math.cos(math.pi * j / 12), math.sin(math.pi * j / 12)) for j in range(13)]
        k.grid(trim, [[G(q * c, 7.6 + q * s, d) for c, s in arc] for q, d in ((3.0, 0.05), (3.0, 0.4), (3.5, 0.4), (3.5, 0.0))], angle=30)
        for s in (-1.1, 1.1):
            k.box(trim, (0.34, 2.7, 0.3), (s, 7.6, 0.1), G)
        k.box(trim, (7.4, 0.5, 0.5), (0, 7.1, 0.15), G)
        bowed(k, shade, trim, G, 0, STEP + 0.4, 6.4, 1.05, 0.3, False)
        person(k, trim, G(0, STEP + 0.5, 0.35), 2.6, 6)
        for s in (-5.5, -3.9, 3.9, 5.5):
            flat(k, trim, G, s, STEP, H1 - 3.4, 0.9, 0.3)
        k.box(trim, (2 * W + 0.4, 0.8, 0.5), (0, STEP - 0.8, 0.1), G)
        k.cornice(trim, G, -W - 0.4, W + 0.4, [(0, H1 - 3.5), (0.45, H1 - 3.3), (0.45, H1 - 2.7), (0.95, H1 - 2.4), (0.95, H1 - 2.0), (0, H1 - 1.9)])
        temple_front(k, stone, trim, off(G, 0.2), W, H1 - 2.0, 3.0, 5.0, 0.7, False)
        for e in (-1, 1):
            for lo, hi in ((0, 1),):
                k.poly(roof, G(e * (W + 0.7), H1 - 1.4, 0.7), G(0, H1 + 1.6, 0.7), G(0, H1 + 1.6, -5), G(e * (W + 0.7), H1 - 1.4, -5))
        person(k, trim, G(0, H1 + 1.7, 0.3), 2.6, 6)
    k.turned(trim, [(R1, H1 + 1.2), (R1 + 0.7, H1 + 1.7), (R1 + 0.7, H1 + 2.2), (R1 - 0.4, H1 + 2.3)], 8, (X, 0, Z), turn=math.pi / 8, angle=20)
    k.turned(roof, [(R1 + 0.3, H1 + 2.25), (12.0, H1 + 5.0)], 8, (X, 0, Z), turn=math.pi / 8, angle=20)
    # The drum: two windows to each of its eight sides, the sixteen great curls at its corners.
    R2, D0, D1 = 11.8, H1 + 3.0, 30.6
    a2 = R2 * math.cos(math.pi / 8)
    h2 = R2 * math.sin(math.pi / 8)
    k.turned(stone, [(R2, D0), (R2, D1)], 8, (X, 0, Z), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, a2, 0, X, Z)
        for s in (-1.95, 1.95):
            bowed(k, pane, trim, F, s, D0 + 4.6, D1 - 2.0, 1.15, 0.3)
        for s in (-h2 + 0.5, 0, h2 - 0.5):
            flat(k, trim, F, s, D0 + 3.4, D1 - 0.5, 0.8, 0.28)
        for e in (-1, 1):
            scroll(k, trim, F, e * (h2 - 1.0), 0, D0 - 0.2, D0 + 9.4, 6.2, 1.15)
            person(k, trim, F(e * (h2 - 1.0), D0 + 5.6, 3.4), 2.6, 6)
    k.turned(trim, [(R2, D1 - 0.6), (R2 + 0.9, D1), (R2 + 0.9, D1 + 0.7), (R2 - 0.3, D1 + 0.8)], 8, (X, 0, Z), turn=math.pi / 8, angle=20)
    for i in range(8):
        F = around(TAU * i / 8, a2 + 0.2, 0, X, Z)
        rail(k, trim, F, -h2, h2, D1 + 0.8, 1.2, 0, 0.8)
    # The great dome, ribbed in lead, and its lantern: columns, obelisks, a smaller cupola, Mary with her stars.
    r = 11.0
    dome = [(r * math.cos(t) ** 0.94 + 0.001, D1 + 0.9 + 12.4 * math.sin(t)) for t in [math.pi / 2 * i / 12 * 0.9 for i in range(13)]]
    k.turned(lead, dome, 40, (X, 0, Z), angle=40)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(lead, [(X + math.cos(a) * q * 1.002, y, Z + math.sin(a) * q * 1.002) for q, y in dome], 0.16, 4, caps=False)
    T = dome[-1][1]

    def lantern(x, z, y, q, tall, n=8):
        k.turned(trim, [(q * 1.35, y - 0.4), (q * 1.35, y + tall * 0.06), (q, y + tall * 0.07)], 16, (x, 0, z), angle=25)
        k.turned(pane, [(q * 0.66, y), (q * 0.66, y + tall * 0.5)], 8, (x, 0, z), angle=20)
        for i in range(n):
            F = around(TAU * i / n, q * 0.86, 0, x, z)
            k.column(trim, F, 0, 0, y + tall * 0.06, y + tall * 0.5, q * 0.12, 6)
            G = around(TAU * i / n, q * 1.22, 0, x, z)
            k.box(trim, (q * 0.2, tall * 0.26, q * 0.2), (0, y + tall * 0.06, 0), G, 0.1)
        k.turned(trim, [(q * 0.95, y + tall * 0.5), (q * 1.15, y + tall * 0.54), (q * 1.1, y + tall * 0.58), (q * 0.8, y + tall * 0.59)], 16, (x, 0, z), angle=25)
        k.turned(lead, [(q * 0.82, y + tall * 0.58), (q * 0.78, y + tall * 0.68), (q * 0.5, y + tall * 0.79), (q * 0.14, y + tall * 0.85), (0.02, y + tall * 0.87)], 14, (x, 0, z))

    lantern(X, Z, T, 2.6, 11.5)
    k.ball(gold, 0.45, (X, T + 10.2, Z), segs=8, rings=6)
    statue(k, trim, (X, T + 10.5, Z), 3.0, 0.0, triangles=260)
    # The choir behind: a square with round ends, its own shallower dome between two bell towers.
    C = -15.5
    block(k, stone, C - 10.5, X - 8, Z - 9.5, Z + 9.5, 17.5)
    for e in (-1, 1):
        F = facing((C - 10.5 + X - 14) / 2, Z + e * 9.5, 0, e)
        for s in (-6.4, 0, 6.4):
            bowed(k, pane, trim, F, s, 7.4, 12.6, 1.3, 0.3)
        for s in (-9.4, -3.2, 3.2, 9.4):
            flat(k, trim, F, s, 0.5, 15.8, 1.0, 0.35)
        k.cornice(trim, F, -12, 9, [(0, 15.8), (0.8, 16.4), (0.8, 17.2), (0, 17.6)])
        k.turned(stone, [(7.2, 0), (7.2, 15.0)], 20, (C, 0, Z + e * 9.0), a0=(math.pi / 2) * e - math.pi / 2, a1=(math.pi / 2) * e + math.pi / 2, angle=40)
        k.turned(trim, [(7.2, 14.0), (7.9, 14.6), (7.9, 15.2), (7.0, 15.3)], 20, (C, 0, Z + e * 9.0), a0=(math.pi / 2) * e - math.pi / 2, a1=(math.pi / 2) * e + math.pi / 2, angle=25)
        k.turned(lead, [(7.2 * math.cos(t) + 0.001, 15.2 + 4.6 * math.sin(t)) for t in [math.pi / 2 * i / 6 for i in range(7)]], 20, (C, 0, Z + e * 9.0), a0=(math.pi / 2) * e - math.pi / 2, a1=(math.pi / 2) * e + math.pi / 2)
        for q in (-0.75, 0, 0.75):
            bowed(k, pane, trim, around(math.pi / 2 * e + q, 7.2, 0, C, Z + e * 9.0), 0, 7.0, 11.6, 0.9, 0.26)
    top(k, roof, C - 10.5, X - 8, Z - 9.5, Z + 9.5, 17.55)
    k.turned(stone, [(8.6, 17.4), (8.6, 22.6)], 24, (C, 0, Z), angle=40)
    for i in range(12):
        bowed(k, pane, trim, around(TAU * (i + 0.5) / 12, 8.6, 0, C, Z), 0, 18.6, 21.6, 0.8, 0.22)
    k.turned(trim, [(8.6, 22.2), (9.3, 22.7), (9.3, 23.3), (8.4, 23.4)], 24, (C, 0, Z), angle=25)
    low = [(8.4 * math.cos(t) + 0.001, 23.3 + 7.6 * math.sin(t)) for t in [math.pi / 2 * i / 8 * 0.9 for i in range(9)]]
    k.turned(lead, low, 32, (C, 0, Z), angle=40)
    for i in range(16):
        a = TAU * i / 16
        k.pipe(lead, [(C + math.cos(a) * q * 1.002, y, Z + math.sin(a) * q * 1.002) for q, y in low], 0.12, 3, caps=False)
    lantern(C, Z, low[-1][1], 1.7, 7.0)
    # The monks' choir and the bell towers either side of it.
    block(k, stone, C - 21.5, C - 10.4, Z - 7.5, Z + 7.5, 15.5)
    slated(k, roof, C - 22, C - 10.4, Z - 8, Z + 8, 15.5, 19.0, 3)
    for e in (-1, 1):
        x, z = C - 9.5, Z + e * 11.6
        w = 2.4
        k.box(stone, (2 * w, 28, 2 * w), (x, 0, z))
        for F, half, _ in sides(x - w, x + w, z - w, z + w):
            k.box(trim, (2 * w + 0.7, 0.5, 0.5), (0, 27.6, 0.1), F)
            k.arch(stone, F, -w, w, 28, 35.4, 0, 1.0, 33.2, 28.6, 0.7, 8, (0.28, 0.14), pane)
            for s in (-w + 0.4, w - 0.4):
                flat(k, trim, F, s, 28, 35.2, 0.6, 0.18)
                k.box(trim, (0.35, 26, 0.16), (s, 1, 0.05), F)
            k.cornice(trim, F, -w - 0.4, w + 0.4, [(0, 35.0), (0.5, 35.4), (0.5, 35.9), (0, 36.0)])
        k.turned(stone, [(2.0, 36), (2.0, 37.8)], 8, (x, 0, z), angle=20)
        k.turned(lead, [(2.15, 37.8), (2.3, 38.6), (1.9, 39.9), (1.0, 40.9), (0.5, 41.6), (0.45, 42.4), (0.05, 43.6)], 12, (x, 0, z))
        k.ball(gold, 0.26, (x, 43.7, z), segs=6, rings=4)
    return k.node("salute", 5.0, 0.5, 12)


# ------------------------------------------------------------------- Paris: the École Militaire
def ecole_militaire():
    # -z looks down the Champ de Mars to the Eiffel tower: a long front of two floors, a tall temple front in its
    # middle under a four-sided dome of slate, a pavilion at each end; +z is its court, two floors of columns.
    k = Kit()
    stone, trim, pane = mat("em_stone", 0xD6C8A8, 0.92), mat("em_trim", 0xE5DABF, 0.88), mat("em_pane", 0x3B474E, 0.2, 0.3)
    slate, lead, gold = mat("em_slate", 0x4C5662, 0.7), mat("em_lead", 0x78848A, 0.6, 0.15), mat("em_gold", 0xD9A940, 0.35, 0.5)
    face, clock = mat("em_face", 0x3C5078, 0.6), mat("em_door", 0x4A3828, 0.75)
    m = (stone, trim, pane)
    H1, H2 = 7.2, 14.6
    X, Z0, Z1 = 49.5, -9.5, 12.0
    two = [(0, H1, "arch"), (H1, H2, "tall")]
    block(k, stone, -X + 0.1, X - 0.1, Z0 + 0.1, Z1 - 0.1, H2)
    for e in (-1, 1):
        for z, way in ((Z0, -1), (Z1, 1)):
            F = facing(e * 26.0, z, 0, way)
            storeys(k, m, F, 15.6, 7, two, 0)
            for i in range(8):
                flat(k, trim, F, -15.6 + i * 31.2 / 7, H1, H2 - 0.7, 0.7, 0.24)
            rail(k, trim, F, -15.6, 15.6, H2 + 0.2, 1.2, 0.3, 1.7)
            dormers(k, m, F, 14, 4, H2, 2.8, 2.6, -0.9)
            if way > 0:
                # The court's walk: pairs of columns, Doric below, Ionic above.
                for y0, y1 in ((0, H1 - 0.8), (H1, H2 - 0.8)):
                    for i in range(8):
                        for q in (-0.55, 0.55):
                            k.column(trim, F, -15.6 + i * 31.2 / 7 + q, 2.6, y0, y1, 0.36, 8)
                    k.box(trim, (32.4, 0.9, 3.4), (0, y1, 1.6), F)
                rail(k, trim, F, -15.6, 15.6, H1 + 0.1, 1.0, 3.0, 1.7)
        slated(k, slate, min(e * 9, e * 42), max(e * 9, e * 42), Z0 + 0.6, Z1 - 0.6, H2 + 0.1, 20.4, 0.0)
        # The end pavilions.
        x0, x1 = sorted((e * 41.0, e * (X + 0.8)))
        block(k, stone, x0 + 0.1, x1 - 0.1, Z0 - 0.9, Z1 + 0.9, 16.4)
        for F, half, (ax, az) in sides(x0, x1, Z0 - 1.0, Z1 + 1.0):
            if ax == -e:
                continue
            storeys(k, m, F, half, 5 if ax else 2, [(0, H1, "arch"), (H1, 16.4, "tall")], 0.8)
            rail(k, trim, F, -half, half, 16.6, 1.2, 0.3, 1.7)
        hipped(k, slate, x0 + 0.5, x1 - 0.5, Z0 - 0.5, Z1 + 0.5, 16.5, 24.0, lead)
        k.box(stone, (1.5, 6.5, 4.0), (e * 40.4, 16, 1.2))
        k.box(trim, (1.9, 0.5, 4.4), (e * 40.4, 22.3, 1.2))
    # The middle: giant columns before three tall doors and three windows, a carved pediment, an attic, the dome.
    M, top_ = 10.6, 17.4
    block(k, stone, -M, M, Z0 - 1.8, Z1 + 1.6, top_)
    for z, way in ((Z0 - 1.9, -1), (Z1 + 1.7, 1)):
        F = facing(0, z, 0, way)
        for i in (-1, 0, 1):
            bowed(k, clock if way < 0 else pane, trim, F, i * 5.0, 0.9, 6.6, 1.35, 0.3, way > 0)
            window(k, trim, pane, F, i * 5.0, 9.0, 1.15, 5.0, 2 if i else 1)
        for s in (-9.3, -7.2, -2.5, 2.5, 7.2, 9.3):
            k.box(trim, (1.75, 1.6, 1.9), (s, 0, 1.5), F)
            giant(k, trim, F, s, 1.5, 1.6, 15.2, 0.68, 14)
        k.cornice(trim, F, -M, M, [(0, 15.1), (2.3, 15.2), (2.3, 16.2), (3.1, 16.9), (3.1, top_), (0, top_ + 0.05)])
        for i in range(5):
            k.box(trim, (12 + i * 0.7, 0.18, 0.4), (0, (4 - i) * 0.18, 1.0 + i * 0.4), F)
        if way < 0:
            temple_front(k, stone, trim, off(F, 2.0), 8.4, top_, 3.4, 2.5, 0.8)
            for s in (-9.6, 9.6):
                statue(k, trim, F(s, top_ + 0.1, 1.6), 3.4, triangles=260)
        else:
            k.poly(face, *disc(off(F, 0.35), 1.3, 0.1, 0, top_ + 2.0, 20))
            k.grid(gold, [disc(off(F, 0.35), q, d, 0, top_ + 2.0, 20) for q, d in ((1.3, 0.1), (1.35, 0.35), (1.65, 0.35), (1.7, 0.0))], True, 30)
            for g in (-1, 1):
                person(k, trim, F(g * 2.7, top_ + 0.1, 1.0), 3.0, 8)
    block(k, stone, -M + 0.8, M - 0.8, Z0 - 0.8, Z1 + 0.8, top_ + 3.6, top_)
    for F, half, _ in sides(-M + 0.8, M - 0.8, Z0 - 0.8, Z1 + 0.8):
        k.cornice(trim, F, -half - 0.4, half + 0.4, [(0, top_ + 2.9), (0.5, top_ + 3.2), (0.5, top_ + 3.7), (0, top_ + 3.8)])
        for s in ([-6, 6] if half < 10.5 else [-7.6, -2.6, 2.6, 7.6]):
            k.poly(pane, *disc(F, 0.7, 0.06, s, top_ + 1.6, 12))
            k.grid(trim, [disc(F, q, d, s, top_ + 1.6, 12) for q, d in ((0.7, 0.05), (0.72, 0.25), (1.0, 0.25), (1.05, 0.0))], True, 30)
    # (Four slopes that curve in as they climb.)
    a, b, zc, y = M - 1.0, (Z1 - Z0) / 2 + 0.6, (Z0 + Z1) / 2, top_ + 3.7
    rows = []
    for i in range(10):
        t = i / 9
        f = 1 - 0.72 * (1 - math.sqrt(max(0, 1 - t ** 1.7)))
        rows.append([(sx * a * f, y + 10.4 * t, zc + sz * b * f) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.grid(slate, rows, True, 30)
    for q in range(4):
        k.pipe(lead, [row[q] for row in rows], 0.3, 5)
    (tx, tz) = (rows[-1][1][0], (rows[-1][2][2] - rows[-1][1][2]) / 2)
    k.box(lead, (2 * tx + 0.8, 0.6, 2 * tz + 0.8), (0, y + 10.3, zc))
    for F, half, _ in sides(-tx, tx, zc - tz, zc + tz):
        rail(k, lead, F, -half, half, y + 10.9, 0.9, 0.1, 0.8)
        G = off(F, 0)
        bowed(k, pane, lead, facing(F(0, 0)[0] * 2.5 if abs(F(0, 0)[0]) > 0.1 else 0, zc + (F(0, 0)[2] - zc) * 2.2 if abs(F(0, 0)[2] - zc) > 0.1 else zc, *F(0, 0).out), 0, y + 1.6, y + 4.4, 0.9, 0.3, False)
    k.pipe(lead, [(0, y + 10.8, zc), (0, y + 16.5, zc)], [0.12, 0.05], 5)
    return k.node("ecole-militaire", 5.0, 0.52, 10, broad=True)


# --------------------------------------------------------------------------- Madrid: the royal palace
def palacio_real():
    # x is north, z east. A great square block round a court, two wings reaching south round the parade ground
    # with its low arcades; grey granite, its columns, window surrounds and balustrade in white stone. The south
    # front is measured from a photo: seventeen bays, a porch of columns under the balcony, the clock over it.
    k = Kit()
    white, trim, base = mat("pr_stone", 0xC6C1B5, 0.92), mat("pr_trim", 0xEDEADF, 0.86), mat("pr_granite", 0xACA8A0, 0.94)
    pane, roof, door = mat("pr_pane", 0x3E4A50, 0.2, 0.3), mat("pr_slate", 0x6E7478, 0.75), mat("pr_door", 0x3A3C3C, 0.7)
    blue, gold, blind = mat("pr_face", 0xEDE9DC, 0.6), mat("pr_gold", 0xD8AE4A, 0.35, 0.5), mat("pr_blind", 0xE9E7E0, 0.75)
    red, yellow = mat("pr_red", 0xB5262B, 0.8), mat("pr_yellow", 0xF0BC2E, 0.8)
    B, C, T = 11.0, 26.6, 30.6

    def front(F, half, n, grand=(), fine=True, doors=False):
        # (fine: seen from where people drive; the others have the same windows with less round them.)
        bay = 2 * half / n
        k.poly(base, F(-half, 0, 0.5), F(half, 0, 0.5), F(half, B, 0.5), F(-half, B, 0.5))
        k.poly(white, F(-half, B), F(half, B), F(half, T), F(-half, T))
        for y in (1.6, 4.0, 7.2, 9.0) if doors else (4.0, 7.2):
            k.box(base, (2 * half, 0.1, 0.12), (0, y, 0.52), F)
        k.cornice(trim, F, -half, half, [(0.5, B - 0.7), (1.0, B - 0.4), (1.0, B + 0.15), (0, B + 0.25)])
        k.cornice(trim, F, -half - 0.5, half + 0.5, [(0, C), (0.5, C + 0.2), (0.5, C + 1.0), (1.6, C + 1.8), (1.6, C + 2.3), (0, C + 2.5)])
        rail(k, trim, F, -half, half, T, 1.8, 0.4, 1.7 if doors else 2.6 if fine else 3.6)
        for i in range(n):
            s = -half + (i + 0.5) * bay
            shut = i % 3 != 1
            if not fine:
                for y0, y1, w, d in ((2.7, 6.3, 0.95, 0.53), (8.3, 9.6, 0.75, 0.53), (B + 1.2, B + 5.8, 1.0, 0.04), (B + 8.3, B + 9.7, 0.8, 0.04), (B + 12.3, B + 14.7, 0.85, 0.04)):
                    k.box(trim if d < 0.5 or y0 < 5 else base, (2 * w + 0.6, y1 - y0 + 0.6, 0.14), (s, y0 - 0.3, d + 0.02), F)
                    k.poly(blind if shut and B < y0 < B + 2 else pane, *[F(s + a * w, y, d + 0.12) for a, y in ((-1, y0), (1, y0), (1, y1), (-1, y1))])
                k.box(trim, (2.9, 0.4, 0.6), (s, B + 6.4, 0.3), F)
                k.box(door, (2.8, 1.0, 0.12), (s, B + 0.7, 0.8), F)
                continue
            if not (doors and (abs(s) < 11 or 25 < abs(s) < 30)):
                light(k, trim, off(F, 0.5), s, 2.7, 6.3, 1.0, 0.16, blind if i % 4 == 2 else pane, trim, 0.3)
                for y in (3.9, 5.1) if doors else (4.5,):
                    k.box(trim, (2.0, 0.1, 0.1), (s, y, 0.6), F)
                k.box(trim, (0.12, 3.6, 0.1), (s, 2.7, 0.6), F)
                k.box(base, (2.4, 1.9, 0.2), (s, 8.0, 0.56), F)
                k.poly(pane, *[F(s + a * 0.8, y, 0.68) for a, y in ((-1, 8.3), (1, 8.3), (1, 9.6), (-1, 9.6))])
            window(k, trim, blind if shut else pane, F, s, B + 1.2, 1.05, 4.6, 1 + i % 2)
            k.box(trim, (3.0, 0.3, 1.0), (s, B + 0.6, 0.5), F)
            if not doors:
                k.box(door, (2.8, 1.0, 0.1), (s, B + 0.9, 0.95), F)
            elif abs(s) > 11:
                rail(k, door, F, s - 1.4, s + 1.4, B + 0.9, 1.0, 0.95, 0.7)
            # (A sunk panel over each, then the small windows under the cornice.)
            k.box(trim, (2.7, 1.9, 0.12), (s, B + 8.2, 0.02), F)
            k.poly(white, *[F(s + a * 1.1, y, 0.1) for a, y in ((-1, B + 8.45), (1, B + 8.45), (1, B + 9.85), (-1, B + 9.85))])
            light(k, trim, F, s, B + 12.3, B + 14.7, 0.9, 0.16, pane, trim, 0.26)
            if doors:
                k.box(trim, (1.0, 0.5, 0.16), (s, B + 11.5, 0.06), F)
                k.box(trim, (0.1, 2.4, 0.08), (s, B + 12.3, 0.1), F)
        for i in range(n + 1):
            s = -half + i * bay
            if i in (0, n) or any(abs(s) < g for g in grand) or doors and i in (1, 2, n - 2, n - 1):
                giant(k, trim, F, s + (0.7 if not i else -0.7 if i == n else 0), 0.45, B + 0.2, C + 0.1, 0.78, 10 if doors else 8)
            elif fine:
                flat(k, trim, F, s, B + 0.2, C, 1.3, 0.36)
            else:
                k.box(trim, (1.3, C - B - 0.2, 0.36), (s, B + 0.2, 0), F)
                k.box(trim, (1.7, 0.9, 0.6), (s, C - 0.9, 0), F)
            if i % (1 if doors else 2 if fine else 4) == 0 and not (doors and abs(s) < 11):
                k.box(trim, (1.2, 2.1, 1.0), (s, T, 0.4), F)
                k.turned(trim, [(0.42, T + 2.1), (0.2, T + 2.4), (0.62, T + 3.3), (0.6, T + 3.8), (0.24, T + 4.4), (0.42, T + 4.8), (0.02, T + 5.4)], 7 if fine else 5, F(s, 0, 0.4), angle=50)

    # The main block, x 4..131, z -64..64, its court open to the sky.
    x0, x1, z0, z1 = 4.0, 131.0, -64.0, 64.0
    cx0, cx1, cz = 46.0, 107.0, 31.0
    for a, b, c, d in ((x0, cx0, z0, z1), (cx1, x1, z0, z1), (cx0, cx1, z0, -cz), (cx0, cx1, cz, z1)):
        top(k, roof, a, b, c, d, T + 0.2)
    for F, half, n in ((facing(cx0, 0, 1, 0), cz, 9), (facing(cx1, 0, -1, 0), cz, 9), (facing((cx0 + cx1) / 2, -cz, 0, 1), 30.5, 9), (facing((cx0 + cx1) / 2, cz, 0, -1), 30.5, 9)):
        k.poly(white, F(-half, 0), F(half, 0), F(half, T), F(-half, T))
        k.cornice(trim, F, -half, half, [(0, T - 1.4), (0.8, T - 0.6), (0.8, T + 0.1), (0, T + 0.2)])
        for i in range(n):
            q = -half + (i + 0.5) * 2 * half / n
            for y0, y1 in ((0.5, 8.0), (11.0, 18.0), (20.5, 25.5)):
                k.box(trim, (3.4, y1 - y0 + 0.5, 0.12), (q, y0 - 0.2, 0.06), F)
                k.poly(pane, *[F(q + a * 1.35, y, 0.14) for a, y in ((-1, y0), (1, y0), (1, y1), (-1, y1))])
    mx, hx = (x0 + x1) / 2, (x1 - x0) / 2
    front(facing(x0, 0, -1, 0), 58.0, 17, (11.0,), True, True)
    front(facing(x1, 0, 1, 0), 63.0, 19, (11.0,), False)
    for e in (-1, 1):
        front(facing(mx, e * z1, 0, e), hx, 19, (11.0,), e > 0)
        # A wing reaching south, its three walls.
        w0, w1 = 58.0, 82.0
        front(facing(-24.5, e * w1, 0, e), 28.5, 8, (), e > 0)
        front(facing(-53.0, e * (w0 + w1) / 2, -1, 0), 12.0, 3)
        front(facing(-24.5, e * w0, 0, -e), 28.5, 8)
        front(facing(x0, e * (z1 + w1) / 2, 1, 0), 9.5, 3, (), False)
        top(k, roof, -53.0, x0, *sorted((e * w0, e * w1)), T + 0.2)
        # The parade ground's arcade, two arches deep.
        F = facing(-93.0, e * 55.0, 0, -e)
        for i in range(13):
            s = -40 + (i + 0.5) * 80 / 13
            k.arch(white, F, s - 40 / 13, s + 40 / 13, 0, 9.0, s, 2.0, 5.2, 0, 1.2, 10, (0.35, 0.16))
            flat(k, trim, F, s - 40 / 13, 0, 8.4, 0.9, 0.3)
        k.cornice(trim, F, -40.4, 40.4, [(0, 8.3), (0.7, 8.8), (0.7, 9.3), (0, 9.4)])
        rail(k, trim, F, -40, 40, 9.3, 1.2, 0.2, 2.6)
        k.box(white, (80, 9.0, 0.8), (-93.0, 0, e * 63.0))
        top(k, roof, -133.0, -53.0, *sorted((e * 55.0, e * 63.0)), 9.2)
        k.box(white, (0.8, 9.0, 8.0), (-132.6, 0, e * 59.0))
        # The railings that close it to the south.
        for i in range(9):
            q = e * (6 + i * 6.1)
            k.box(trim, (1.3, 4.6, 1.3), (-133.0, 0, q))
            k.ball(trim, 0.6, (-133.0, 5.0, q), segs=7, rings=5)
        for i in range(8):
            q = e * (6 + i * 6.1 + 3.05)
            for j in range(8):
                k.pipe(door, [(-133.0, 0.4, q - 2.2 + j * 0.63), (-133.0, 4.3, q - 2.2 + j * 0.63)], 0.05, 3)
            for y in (0.5, 3.7):
                k.box(door, (0.1, 0.1, 4.8), (-133.0, y, q))
    # The south front's middle: a porch of four great columns carrying a balcony, three glass doors behind it.
    F = facing(x0, 0, -1, 0)
    G = off(F, 0.5)
    for q in (-6.82, 0, 6.82):
        bowed(k, pane, base, G, q, 0.2, 9.4, 2.2, 0.4, False)
        for i in range(1, 6):
            t = math.pi * i / 6
            k.pipe(trim, [G(q, 7.2, 0.12), G(q + 2.1 * math.cos(t), 7.2 + 2.1 * math.sin(t), 0.12)], 0.05, 3)
        k.box(trim, (4.4, 0.3, 0.16), (q, 7.0, 0.62), F)
        for w in (-1.1, 0, 1.1):
            k.box(trim, (0.14, 6.8, 0.12), (q + w, 0.2, 0.62), F)
    for q in (-10.23, -3.41, 3.41, 10.23):
        k.box(base, (2.4, 1.3, 2.4), (q, 0, 3.0), F)
        giant(k, base, F, q, 3.0, 1.3, 10.1, 0.92, 12)
        flat(k, base, G, q, 0, 10.1, 1.6, 0.3)
    k.box(trim, (23.4, 1.2, 4.0), (0, 10.1, 2.2), F)
    rail(k, trim, F, -11.6, 11.6, 11.3, 1.1, 4.0, 0.6)
    for e in (-1, 1):
        k.box(trim, (0.28, 1.1, 3.2), (e * 11.5, 11.3, 2.5), F)
        # Two more great doors in the ground floor, a fanlight over each; a king of old at each corner's foot.
        bowed(k, door if e < 0 else blind, base, G, e * 27.3, 0.2, 9.2, 2.0, 0.4, False)
        k.poly(pane, *[G(e * 27.3 + 1.7 * math.cos(math.pi * i / 8), 7.3 + 1.6 * math.sin(math.pi * i / 8), 0.09) for i in range(9)])
        k.box(trim, (4.0, 0.3, 0.16), (e * 27.3, 6.9, 0.62), F)
        for q in (-0.95, 0.95):
            k.box(trim, (1.5, 5.8, 0.08), (e * 27.3 + q, 0.6, 0.56), F) if e > 0 else None
        k.box(trim, (2.2, 1.6, 1.8), (e * 51.2, B + 0.2, 1.5), F)
        statue(k, trim, F(e * 51.2, B + 1.8, 1.7), 3.2, triangles=240)
    # Over it the clock's own storey, its panels, figures and urns, the bells in an iron crown, two flagpoles.
    top_ = T + 8.4
    k.box(trim, (23.0, top_ - T, 4.0), (0, T, -1.2), F)
    k.cornice(trim, off(F, 0.8), -11.6, 11.6, [(0, top_ - 1.2), (0.3, top_ - 1.0), (0.8, top_ - 0.4), (0.8, top_), (0, top_ + 0.1)])
    k.cornice(trim, off(F, 0.8), -11.6, 11.6, [(0, T - 0.1), (0.5, T), (0.5, T + 0.9), (0, T + 1.2)])
    for e in (-1, 1):
        k.box(white, (3.8, 5.0, 0.12), (e * 7.1, T + 1.7, 0.8), F)
        for i in range(5):
            t = math.radians(8 + i * 18)
            k.pipe(trim, [F(e * 8.8, T + 2.0, 0.95), F(e * (8.8 - 3.2 * math.cos(t)), T + 2.0 + 4.2 * math.sin(t), 0.95)], 0.16, 3)
        for q in (3.9, 10.3):
            k.box(trim, (1.5, 1.2, 1.2), (e * q, T + 1.0, 1.3), F)
            person(k, trim, F(e * q, T + 2.2, 1.5), 3.6, 8)
            k.box(trim, (1.1, 1.5, 1.1), (e * q, top_ + 0.1, 0.2), F)
            k.turned(trim, [(0.36, top_ + 1.6), (0.2, top_ + 1.9), (0.6, top_ + 2.7), (0.3, top_ + 3.4), (0.4, top_ + 3.7), (0.02, top_ + 4.2)], 7, F(e * q, 0, 0.2), angle=50)
        rail(k, trim, F, *sorted((e * 4.4, e * 11.4)), top_ + 0.1, 1.3, 0.3, 0.7)
        k.pipe(trim, [F(e * 10.3, top_, -1.6), F(e * 10.3, top_ + 13.0, -1.6)], [0.14, 0.07], 6)
        # (The scrolls either side of the dial.)
        k.pipe(trim, [F(e * (2.2 + 0.7 * math.sin(i * 0.9)), T + 1.6 + i * 1.05, 1.0) for i in range(6)], [0.5, 0.42, 0.36, 0.42, 0.5, 0.36], 6)
    G = off(F, 0.9)
    k.poly(blue, *disc(G, 1.75, 0.1, 0, T + 3.9, 26))
    k.grid(trim, [disc(G, q, d, 0, T + 3.9, 26) for q, d in ((1.75, 0.08), (1.75, 0.4), (2.3, 0.45), (2.45, 0.0))], True, 30)
    for i in range(12):
        t = TAU * i / 12
        k.box(gold, (0.12, 0.12, 0.05), (1.45 * math.cos(t), T + 3.84 + 1.45 * math.sin(t), 0.14), G)
    k.pipe(door, [G(0, T + 3.9, 0.18), G(0.9, T + 4.7, 0.18)], 0.07, 4)
    k.pipe(door, [G(0, T + 3.9, 0.18), G(-0.25, T + 5.3, 0.18)], 0.05, 4)
    # (The arms over it, breaking through the balustrade.)
    k.box(trim, (4.6, 2.2, 1.6), (0, top_, 0.2), F)
    k.turned(trim, [(1.3, top_ + 0.6), (1.7, top_ + 1.6), (1.6, top_ + 2.6), (1.1, top_ + 3.3)], 8, F(0, 0, 0.1), angle=60)
    k.pipe(trim, [F(2.4 * math.cos(math.pi * i / 8), top_ + 1.6 + 2.5 * math.sin(math.pi * i / 8), 0.9) for i in range(9)], 0.45, 6)
    k.turned(trim, [(1.5, top_ + 3.6), (0.9, top_ + 4.4), (0.9, top_ + 4.7), (0.05, top_ + 4.9)], 8, F(0, 0, 0.3), angle=50)
    for i in range(6):
        H = around(TAU * i / 6, 0, 0, *(F(0, 0, 0.0)[j] for j in (0, 2)))
        k.pipe(door, [H(0, top_ + 4.6, 1.5), H(0, top_ + 6.6, 1.5), H(0, top_ + 8.2, 0.9), H(0, top_ + 9.0, 0.15), H(0, top_ + 11.2, 0.05)], 0.08, 4)
    k.turned(door, [(0.8, top_ + 5.2), (0.62, top_ + 5.8), (0.45, top_ + 6.4), (0.05, top_ + 6.6)], 9, F(0, 0, 0.0), angle=40)
    k.pipe(door, [F(1.5 * math.cos(TAU * i / 12), top_ + 6.6, 1.5 * math.sin(TAU * i / 12)) for i in range(13)], 0.06, 3)
    for y0, y1, m in ((8.0, 8.7, red), (8.7, 10.1, yellow), (10.1, 10.8, red)):
        k.grid(m, [[F(10.3 + q * 0.62, top_ + y + 1.9 - q * 0.16, -1.6 + 0.24 * math.sin(q * 1.3)) for q in range(6)] for y in (y0, y1)], angle=80)
        k.grid(m, [[F(10.3 + q * 0.62, top_ + y + 1.9 - q * 0.16, -1.62 + 0.24 * math.sin(q * 1.3)) for q in range(6)] for y in (y1, y0)], angle=80)
    # The chapel's dome, behind the north front.
    cupola(k, white, trim, roof, pane, (119.0, 0.0), 8.2, T, 6.0, 7.0, 4.0, 8, 8, 24)
    # Statues of kings along the east front's skyline.
    for e in (1,):
        F = facing(mx, e * z1, 0, e)
        for i in range(10):
            person(k, trim, F(-hx + 6 + i * 12.7, T + 1.6, 0.5), 3.2, 6)
    return k.node("palacio-real", 6.0, 0.52, 8, broad=True)


BUILD = {"rialto": rialto, "salute": salute, "ecole-militaire": ecole_militaire, "palacio-real": palacio_real}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
