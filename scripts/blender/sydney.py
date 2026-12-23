"""Sydney's best-known buildings for City Drive, one file each, made as London's are (scripts/blender/london.py):
from their outlines on the open map, their known heights and what they're known to look like.

    ~/bl/bin/python scripts/blender/sydney.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from mathutils import Vector as Vec  # noqa: E402
from paris import SIDES, disc, facing, rail, statue, temple_front  # noqa: E402
from london_more import dormer, gothic  # noqa: E402
from vancouver import glass  # noqa: E402

SAND, CARVED, LIGHT = 0xCFAE80, 0xDDC096, 0xE2C9A2


def bow(k, stone, trim, pane, F, s, y0, spring, half, hood=0.25, bars=1, n=6):
    """A round-headed window: its glass, its head and sill in the wall, a bar or two up it."""
    pts = [(half, y0)] + [(half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-half, y0)]
    k.poly(pane, *[F(s + x, y, 0.04) for x, y in pts])
    k.grid(trim, [[F(s + x * q, y if y <= spring else spring + (y - spring) * q, d) for x, y in pts] for q, d in ((1, 0.04), (1, 0.3), (1 + hood / half, 0.3), (1 + hood / half, 0))], angle=20)
    for i in range(bars):
        k.box(trim, (0.16, spring + half * 0.7 - y0, 0.14), (s + half * ((i + 1) / (bars + 1) * 2 - 1), y0, 0.08), F)


# ------------------------------------------------------------------- the Opera House
RADIUS = 75.2  # (Every shell of its roofs is cut from one and the same ball.)


def shell(k, tile, line, rim, inner, P, foot, back, tip, ribs=14, rings=8, thick=1.5):
    """One roof: two halves, each a piece of a ball, its ribs fanning up from a foot either side to the ridge.
    P( u, y, v ): its hall's own axes. foot: ( u, y, v ); back, tip: the ridge's ends ( u, y )."""
    for e in (-1, 1):
        f, b, t = Vec((foot[0], foot[1], e * foot[2])), Vec((back[0], back[1], 0)), Vec((tip[0], tip[1], 0))
        # The ball through all three: its middle's on the line through theirs, on the far side and lower.
        n = (b - f).cross(t - f)
        ab, ac = b - f, t - f
        mid = f + (n.cross(ab) * ac.length_squared + ac.cross(n) * ab.length_squared) / (2 * n.length_squared)
        up = n.normalized() * math.sqrt(max(0.0, RADIUS ** 2 - (mid - f).length_squared))
        c = min((mid + up, mid - up), key=lambda q: q.y + e * q.z)
        r0 = math.sqrt(RADIUS ** 2 - c.z ** 2)
        a0, a1 = math.atan2(b.y - c.y, b.x - c.x), math.atan2(t.y - c.y, t.x - c.x)
        ridge = [Vec((c.x + math.cos(mix(a0, a1, i / ribs)) * r0, c.y + math.sin(mix(a0, a1, i / ribs)) * r0, 0)) for i in range(ribs + 1)]

        def rib(p, r=0.0, n=rings, start=0.02):
            u, w = (f - c).normalized(), (p - c).normalized()
            g = u.angle(w)
            out = []
            for j in range(n + 1):
                s = mix(start, 1, j / n)
                q = (u * math.sin(g * (1 - s)) + w * math.sin(g * s)) / math.sin(g)
                out.append(c + q * (RADIUS + r))
            return out

        lines = [rib(p) for p in ridge]
        k.grid(tile, [[P(*q) for q in row] for row in lines], angle=50)
        k.grid(inner, [[P(*q) for q in rib(p, -thick)] for p in ridge], angle=50)
        # The front edge, as thick as the ribs under the tiles; and the joints between the tiles' lids.
        k.grid(rim, [[P(*q) for q in rib(ridge[-1], r)] for r in (0, -thick)], angle=20)
        k.grid(rim, [[P(*q) for q in rib(ridge[0], r)] for r in (0, -thick)], angle=20)
        for i in range(1, ribs):
            a = c + (ridge[i] - c)
            side = (ridge[i + 1] - ridge[i]).normalized() * 0.16
            p, q = rib(a - side, 0.06), rib(a + side, 0.06)
            k.grid(line, [[P(*v) for v in p], [P(*v) for v in q]], angle=50)
        k.box(rim, (4.4, 3.0, 3.0), P(foot[0], foot[1] - 1.2, e * foot[2]))
    return ridge


def mouth(k, pane, bar, P, foot, back, tip, y0, inset=0.16, flare=5.0, way=1):
    """The glass that hangs in a shell's open front: straight down from under the ridge, then out over the foyer."""
    # (The edge it hangs from, as the shell's front rib, a little way in.)
    n = 12
    top = []
    for i in range(n + 1):
        s = -1 + 2 * i / n
        q = 1 - abs(s) ** 1.55
        top.append((mix(foot[0], mix(tip[0], back[0], inset), q ** 0.8), mix(foot[1], mix(tip[1], back[1], inset * 0.7) - 1.0, q ** 0.86), s * foot[2] * 0.97))
    hang = foot[0] + way * 3.0
    mid = [(mix(u, hang, 0.75), mix(y, y0 + 7.0, 0.62) if y > y0 + 7 else y, v) for u, y, v in top]
    low = [(hang + way * flare * (1 - (v / foot[2]) ** 2) + way * 1.0, y0 + 3.2, v * 1.02) for u, y, v in top]
    base = [(u + way * 0.6, y0, v) for u, y, v in low]
    rows = [top, mid, low, base]
    k.grid(pane, [[P(*q) for q in row] for row in rows], angle=25)
    for i in range(1, n):
        k.pipe(bar, [P(*(Vec(row[i]) + Vec((way * 0.1, 0, 0)))) for row in rows], 0.16, 4, caps=False)
    for row in rows[1:3]:
        k.pipe(bar, [P(*q) for q in row], 0.16, 4, caps=False)


def opera_house():
    # +x is north, out to the harbour, +z the Botanic Garden's side. The podium's pink granite; the concert
    # hall's roofs to the west (67 m over the water), the opera theatre's to the east, the restaurant's by the steps.
    k = Kit()
    granite, pale = mat("stone", 0xB59A8A, 0.85), mat("carved", 0xC9B3A4, 0.8)
    tile, line = mat("so_tile", 0xF4F1E8, 0.32), mat("so_line", 0xD9D3C4, 0.5)
    rim, inner = mat("so_rib", 0xCFC6B8, 0.8), mat("so_inner", 0xB9AE9F, 0.85)
    pane, bar = glass(0x5A4A3A), mat("so_bar", 0x4A4038, 0.5, 0.4)
    H = 9.0
    # The podium: its outline on the map but for the great steps at its south end, broad ledges and slots of window.
    ring = [(-46, -55), (-27, -51), (31, -39), (46, -41), (65, -37), (84, -37), (87, -32), (89, -20), (89, -4), (85, 10), (82, 18), (63, 20), (50, 20), (49, 23), (67, 38), (66, 46), (63, 57), (56, 69), (52, 73), (23, 66), (10, 57), (-50, 42)]
    k.poly(pale, *[(x, H, z) for x, z in ring])
    cx, cz = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)
    for p, q in zip(ring, ring[1:] + ring[:1]):
        w = math.dist(p, q)
        t = ((q[0] - p[0]) / w, (q[1] - p[1]) / w)
        out = (t[1], -t[0])
        if out[0] * ((p[0] + q[0]) / 2 - cx) + out[1] * ((p[1] + q[1]) / 2 - cz) < 0:
            out = (-out[0], -out[1])
        F = Frame(((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), t, out)
        k.poly(granite, F(-w / 2, 0), F(w / 2, 0), F(w / 2, H), F(-w / 2, H))
        if out[0] < -0.9:
            continue
        for y, h in ((2.6, 0.7), (5.6, 0.9)):
            if w > 12:
                k.box(pane, (w - 6, h, 0.1), (0, y, 0.02), F)
                k.box(pale, (w - 4, 0.35, 0.9), (0, y + h, 0.3), F)
        k.box(pale, (w, 0.5, 0.6), (0, H - 0.5, 0.15), F)
        k.box(pale, (w, 1.0, 0.3), (0, H, -0.2), F)
    # The steps: 86 m of them, down to the forecourt.
    a, b = (-46, -55), (-50, 42)
    n = 24
    rows = []
    for i in range(n + 1):
        d, y = i * 1.35, H * (1 - i / n)
        rows.append([(a[0] - d, y, a[1] - d * 0.24), (b[0] - d, y, b[1] - d * 0.24)])
        if i < n:
            rows.append([(a[0] - d - 1.35, y, a[1] - d * 0.24 - 0.32), (b[0] - d - 1.35, y, b[1] - d * 0.24 - 0.32)])
    k.grid(pale, rows, angle=20)
    for e, p in ((-1, a), (1, b)):
        k.poly(granite, (p[0], 0, p[1]), (p[0], H, p[1]), (p[0] - n * 1.35, 0, p[1] - n * 1.35 * 0.24))

    def hall(origin, heading, size, tall, sets):
        h = math.radians(heading)
        c, s = math.cos(h), math.sin(h)
        P = lambda u, y, v: (origin[0] + (u * c - v * s) * size, H + y * tall, origin[1] + (u * s + v * c) * size)  # noqa: E731
        for foot, back, tip, way in sets:
            shell(k, tile, line, rim, inner, P, foot, back, tip)
        # Between each foot and the next, a small piece of the same kind closes the side.
        for e in (-1, 1):
            for (f0, b0, _, _), (f1, b1, _, _) in zip(sets, sets[1:]):
                top = ((b0[0] + b1[0]) / 2, min(b0[1], b1[1]) - 1.0)
                p, q, t = Vec((f0[0], f0[1], e * f0[2])), Vec((f1[0], f1[1], e * f1[2])), Vec((top[0], top[1], e * 1.0))
                rows = []
                for i in range(7):
                    row = []
                    for j in range(7):
                        a, b = i / 6 * (1 - j / 6), j / 6
                        w = 1 - a - b
                        v = p * w + q * a + t * b
                        bulge = 5.0 * (w * a + a * b + b * w) * 2.0
                        row.append(P(v.x, v.y + bulge * 0.7, v.z + e * bulge * 0.8))
                    rows.append(row)
                k.grid(tile, rows, angle=50)
        first, last = sets[0], sets[-1]
        mouth(k, pane, bar, P, first[0], first[1], first[2], 0, way=-1, flare=3.0)
        for one in sets[1:]:
            mouth(k, pane, bar, P, one[0], one[1], one[2], 0 if one is last else one[0][1], way=1, flare=7.0 if one is last else 1.0)

    big = [((-17, 0.6, 20), (-1, 21), (-38, 34), -1), ((19, 0.6, 25), (0, 22), (43, 54), 1), ((45, 0.6, 24), (31, 22), (62, 40), 1), ((66, 0.6, 19), (54, 14), (84, 26), 1)]
    hall((0, -13), 1.0, 1.0, 1.0, big)
    hall((-12, 29), 16.0, 0.8, 0.8, [((f[0], f[1], f[2] * 0.94), b, t, w) for f, b, t, w in big])
    hall((-47, -39), 10.0, 0.52, 0.42, [((-15, 0.6, 15), (0, 19), (-38, 30), -1), ((16, 0.6, 16), (0, 19), (38, 38), 1)])
    return k.node("opera-house", 9.0, 0.5, 10, broad=True)


# ------------------------------------------------------------------ Queen Victoria Building
QVB_DOMES = [(10.8, 49.4), (-11.1, -9.5), (10.8, 89.9), (-10.8, -90.2), (10.8, 9.4), (-10.4, 48.4), (-11.1, -80.6), (10.6, 78.9), (10.4, 39.1), (-11.6, -50.0),
             (-11.4, -40.0), (-10.2, 78.5), (-10.4, 89.5), (11.1, -10.1), (10.8, -90.0), (10.8, -80.6), (11.2, -39.1), (11.1, -49.0), (-10.9, 9.0), (-10.2, 38.6)]


def queen_victoria_building():
    # +x is George Street. 187 m of golden sandstone, three storeys of round arches over a row of shops, a
    # great copper dome over its middle and twenty small ones along its edges.
    k = Kit()
    stone, trim = mat("stone", SAND, 0.9), mat("carved", CARVED, 0.88)
    copper, dark = mat("qv_copper", 0x6F9C8C, 0.6, 0.15), mat("qv_roof", 0x6E7A78, 0.7, 0.1)
    pane, warm = glass(0x39424A), mat("qv_shop", 0xE8C98A, 0.5, 0.0, 0xFFD79A, 0.5)
    awn = mat("qv_awning", 0x274038, 0.6, 0.2)
    W, L, T = 15.0, 93.6, 21.0

    def front(F, half, n):
        k.poly(stone, F(-half, 0), F(half, 0), F(half, T), F(-half, T))
        g = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * g
            # A shop, then a tall arch taking in two floors, then small arches in threes under the cornice.
            k.box(warm, (g * 0.72, 3.0, 0.1), (s, 0.5, 0.02), F)
            k.box(pane, (g * 0.72, 0.8, 0.12), (s, 3.5, 0.03), F)
            for e in (-1, 0, 1):
                k.box(trim, (0.14, 3.8, 0.16), (s + e * g * 0.34, 0.5, 0.08), F)
            bow(k, stone, trim, pane, F, s, 6.4, 12.0, g * 0.32, 0.4, 2, 8)
            k.box(trim, (g * 0.64, 0.9, 0.3), (s, 9.4, 0.08), F)
            for e in (-1, 0, 1):
                bow(k, stone, trim, pane, F, s + e * g * 0.24, 16.4, 18.0, g * 0.085, 0.14, 0, 4)
        for i in range(n + 1):
            k.box(trim, (g * 0.2, 14.6, 0.55), (-half + i * g, 0, 0.12), F)
            k.box(trim, (g * 0.13, 6.0, 0.4), (-half + i * g, 14.8, 0.1), F)
        for y, t, d in ((5.2, 0.6, 0.7), (14.8, 0.7, 0.7), (T - 0.9, 0.9, 1.1)):
            k.box(trim, (2 * half + 0.6, t, d), (0, y, d * 0.3), F)
        rail(k, trim, F, -half, half, T, 1.6, 0.2, 1.3)

    for e in (-1, 1):
        front(facing(e * W, 0, e, 0), L, 30)
        front(facing(0, e * L, 0, e), W, 5)
        # The awning over the pavement, hung on rods.
        F = facing(e * W, 0, e, 0)
        k.poly(awn, F(-L, 4.5, 0), F(L, 4.5, 0), F(L, 4.2, 3.4), F(-L, 4.2, 3.4))
        k.poly(awn, F(-L, 4.35, 0), F(L, 4.35, 0), F(L, 4.05, 3.4), F(-L, 4.05, 3.4))
        k.box(awn, (2 * L, 0.5, 0.14), (0, 3.9, 3.4), F)
        # The middle and the ends stand up as gabled blocks.
        for z, h in ((0, 12.5), (-83, 8.5), (83, 8.5)):
            G = facing(e * (W + 0.8), z, e, 0)
            k.poly(stone, G(-h, 0), G(h, 0), G(h, T + 4), G(-h, T + 4))
            for q in (-1, 1):
                k.poly(stone, G(q * h, 0, 0), G(q * h, 0, -1), G(q * h, T + 4, -1), G(q * h, T + 4, 0))
            m = 5 if h > 10 else 3
            for i in range(m):
                s = -h + (i + 0.5) * 2 * h / m
                bow(k, stone, trim, pane, G, s, 6.4, 12.4, h / m * 0.62, 0.45, 2, 8)
                bow(k, stone, trim, pane, G, s, 16.0, 20.4, h / m * 0.55, 0.35, 1, 6)
                k.box(warm, (2 * h / m * 0.7, 3.4, 0.1), (s, 0.4, 0.05), G)
            for y, t in ((5.2, 0.6), (14.8, 0.7), (T + 3.2, 0.9)):
                k.box(trim, (2 * h + 0.5, t, 0.9), (0, y, 0.2), G)
            k.poly(stone, G(-h * 0.7, T + 4), G(h * 0.7, T + 4), G(0, T + 9))
            bow(k, stone, trim, pane, G, 0, T + 4.6, T + 5.8, 1.1, 0.3, 0, 6)
            for q in (-1, 1):
                k.pipe(trim, [G(q * h * 0.74, T + 3.9, 0.1), G(0, T + 9.4, 0.1)], 0.35, 4)
    k.poly(dark, (-W, T - 0.2, -L), (W, T - 0.2, -L), (W, T - 0.2, L), (-W, T - 0.2, L))
    # The long glass roof over the arcade.
    n = 8
    k.grid(pane, [[(7.0 * math.cos(math.pi * i / n), T + 0.4 + 5.0 * math.sin(math.pi * i / n), z) for i in range(n + 1)] for z in (-78, -13)], angle=40)
    k.grid(pane, [[(7.0 * math.cos(math.pi * i / n), T + 0.4 + 5.0 * math.sin(math.pi * i / n), z) for i in range(n + 1)] for z in (13, 78)], angle=40)
    for x, z in QVB_DOMES:
        k.turned(stone, [(2.9, T - 1), (2.9, T + 3.0), (3.3, T + 3.3), (3.3, T + 3.8)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for i in range(8):
            a = TAU * i / 8
            k.turned(trim, [(0.26, T + 3.8), (0.24, T + 7.0)], 5, (x + math.cos(a) * 2.5, 0, z + math.sin(a) * 2.5))
        k.turned(pane, [(1.6, T + 3.8), (1.6, T + 7.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(copper, [(3.0, T + 7.0), (3.05, T + 7.4), (2.75, T + 9.0), (1.9, T + 10.4), (0.6, T + 11.3), (0.35, T + 12.6), (0.04, T + 14.4)], 12, (x, 0, z), angle=45)
    # The great dome: a ring of windows, the copper with its ribs, the glass one inside it showing in its lantern.
    k.box(stone, (22, 7.0, 22), (0, T, 0))
    k.turned(stone, [(11.0, T + 6), (11.0, T + 8.6), (11.8, T + 9.0), (10.2, T + 9.4), (10.2, T + 15.4), (11.2, T + 15.9), (11.2, T + 16.7), (10.4, T + 16.9)], 24, angle=25)
    for i in range(24):
        F = facing(math.cos(TAU * i / 24) * 10.1, math.sin(TAU * i / 24) * 10.1, math.cos(TAU * i / 24), math.sin(TAU * i / 24))
        bow(k, stone, trim, pane, F, 0, T + 10.0, T + 13.4, 0.75, 0.2, 0, 5)
    dome = [(10.4, T + 16.8), (10.2, T + 20), (9.2, T + 24.4), (7.2, T + 28.6), (4.6, T + 31.4), (2.4, T + 32.8)]
    k.turned(copper, dome, 24, angle=45)
    for i in range(12):
        a = TAU * i / 12
        k.pipe(copper, [(math.cos(a) * r * 1.01, y, math.sin(a) * r * 1.01) for r, y in dome], 0.24, 4)
    k.turned(trim, [(2.4, T + 32.6), (2.6, T + 33.2), (1.9, T + 33.4), (1.9, T + 36.4), (2.3, T + 36.8)], 12, angle=25)
    k.turned(copper, [(2.2, T + 36.8), (1.5, T + 38.2), (0.3, T + 39.2), (0.05, T + 42)], 12, angle=45)
    return k.node("queen-victoria-building", 5.0, 0.5, 8)


# ----------------------------------------------------------------------------- Sydney Tower
def sydney_tower():
    # The gold turret on its thin shaft, 309 m to the tip, held by a net of 56 steel ropes.
    k = Kit()
    gold, amber = mat("st_gold", 0xC79A45, 0.3, 0.75), mat("st_glass", 0xA9782E, 0.15, 0.6)
    white, rope, dark = mat("st_shaft", 0xC9C6BC, 0.6, 0.1), mat("st_rope", 0xB9BCBB, 0.4, 0.6), mat("st_dark", 0x33363A, 0.6, 0.3)
    k.turned(white, [(4.2, 0), (4.2, 38), (3.35, 38.4), (3.35, 236)], 16, angle=25)
    for i in range(16):
        a = TAU * i / 16
        k.box(dark, (0.12, 196, 0.12), (math.cos(a) * 3.36, 39, math.sin(a) * 3.36))
    turn, n = 0.62, 28
    for e in (-1, 1):
        for i in range(n):
            a = TAU * i / n
            top, low = (math.cos(a) * 11.4, 238.5, math.sin(a) * 11.4), (math.cos(a + e * turn * 3.2) * 13.0, 42.0, math.sin(a + e * turn * 3.2) * 13.0)
            k.pipe(rope, [top, low], 0.13, 3, caps=False)
    k.turned(dark, [(12.6, 38), (13.6, 39), (13.6, 42.6), (12.6, 43)], 28, angle=25)
    # The turret: nine floors that widen, then step in under the tank and the mast.
    k.turned(gold, [(3.4, 234), (10.0, 239.0), (12.8, 243.0), (12.8, 244.0)], 32, angle=20)
    y = 244.0
    for r0, r1, h in ((12.6, 13.6, 3.6), (13.8, 14.4, 3.6), (14.5, 14.7, 3.6), (14.7, 14.3, 3.6)):
        k.turned(amber, [(r0, y), (r1, y + h - 0.8)], 32, angle=20)
        k.turned(gold, [(r1, y + h - 0.8), (r1 + 0.35, y + h - 0.7), (r1 + 0.35, y + h), (r1, y + h)], 32, angle=20)
        for i in range(32):
            a = TAU * (i + 0.5) / 32
            k.pipe(gold, [(math.cos(a) * r0 * 1.004, y, math.sin(a) * r0 * 1.004), (math.cos(a) * r1 * 1.004, y + h - 0.8, math.sin(a) * r1 * 1.004)], 0.09, 3, caps=False)
        y += h
    k.turned(gold, [(14.6, y), (13.0, y + 1.6), (11.2, y + 1.9)], 32, angle=20)
    k.turned(white, [(11.2, y + 1.8), (10.8, y + 6.4), (9.6, y + 9.2), (7.4, y + 9.8)], 32, angle=25)
    k.turned(gold, [(7.4, y + 9.7), (7.0, y + 13.0), (5.0, y + 14.4), (2.2, y + 15.0)], 24, angle=25)
    k.turned(white, [(2.0, y + 15.0), (1.7, y + 26), (1.2, y + 26.4), (1.0, y + 37), (0.5, y + 37.4), (0.4, 309)], 12, angle=25)
    for q in (18, 22, 29):
        k.turned(dark, [(2.4, y + q), (2.4, y + q + 0.6)], 12, angle=25)
    return k.node("sydney-tower", 6.0, 0.6, 8)


# --------------------------------------------------------------------------------- Town Hall
def sydney_town_hall():
    # +z is George Street. Honey sandstone with paired columns two storeys high, steep little roofs at the
    # corners and a clock tower (57 m) that climbs in stages like a cake.
    k = Kit()
    stone, trim = mat("stone", SAND, 0.9), mat("carved", LIGHT, 0.88)
    pane, slate, dial = glass(0x3A434B), mat("th_slate", 0x5F6A72, 0.75, 0.1), mat("th_dial", 0xF0EBDC, 0.45, 0.0, 0xF0E8D0, 0.25)
    black = mat("th_black", 0x23272B, 0.5, 0.3)
    T = 17.0

    def front(F, half, n, top=T, columns=True):
        k.poly(stone, F(-half, 0), F(half, 0), F(half, top), F(-half, top))
        g = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * g
            bow(k, stone, trim, pane, F, s, 2.2, 5.0, min(1.0, g * 0.24), 0.3, 1, 6)
            bow(k, stone, trim, pane, F, s, 8.8, 12.4, min(1.05, g * 0.25), 0.35, 1, 6)
        for i in range(n + 1):
            s = -half + i * g
            for y0, y1 in ((1.4, 7.0), (8.2, 14.6)):
                for q in ((-0.42, 0.42) if columns and 0 < i < n else (0.42 if i == 0 else -0.42,)):
                    k.turned(trim, [(0.42, y0), (0.34, y0 + 0.5), (0.34, y0 + 1), (0.29, y1 - 0.8), (0.46, y1)], 8, F(s + q, 0, 0.6))
            k.box(trim, (1.9 if columns else 0.8, 1.4, 1.1), (s, 0, 0.4), F)
        for y, t, d in ((7.0, 1.2, 1.2), (14.6, 1.6, 1.4)):
            k.box(trim, (2 * half + 0.4, t, d), (0, y, d * 0.4), F)
        rail(k, trim, F, -half, half, top - 0.6, 1.5, 0.3, 1.0)

    front(facing(0, 41, 0, 1), 23, 8)
    front(facing(-23, 25, -1, 0), 16, 6)
    front(facing(23, 25, 1, 0), 16, 6)
    front(facing(0, 10, 0, -1), 23, 5, columns=False)
    k.poly(slate, (-23, T - 0.3, 10), (23, T - 0.3, 10), (23, T - 0.3, 41), (-23, T - 0.3, 41))
    # (The great hall behind.)
    for e in (-1, 1):
        front(facing(e * 26, -12, e, 0), 15, 6, columns=False)
        front(facing(e * 18, -37, e, 0), 11, 4, columns=False)
    front(facing(0, -48, 0, -1), 18, 6, columns=False)
    k.grid(slate, [[(-26, T, -27), (-26, T, 9)], [(-12, T + 7.5, -23), (-12, T + 7.5, 6)], [(12, T + 7.5, -23), (12, T + 7.5, 6)], [(26, T, -27), (26, T, 9)]], angle=20)
    for z, y in ((-27, -23), (9, 6)):
        k.poly(slate, (-26, T, z), (26, T, z), (12, T + 7.5, y), (-12, T + 7.5, y))
    k.poly(slate, (-18, T, -48), (18, T, -48), (18, T + 0.5, -26), (-18, T + 0.5, -26))
    # The porch and the corner roofs.
    F = facing(0, 48, 0, 1)
    k.box(stone, (17, 8.6, 7), (0, 0, 44.6))
    front(F, 8.5, 3, 8.6)
    for x in (-19.5, 19.5):
        k.box(stone, (7.4, 4.2, 7.4), (x, T, 37.4))
        k.grid(slate, [[(x + a * 3.9 * q, y, 37.4 + b * 3.9 * q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, y in ((1, T + 4.2), (0.86, T + 7.4), (0.5, T + 10.4), (0.3, T + 10.8))], True, 25)
        k.box(trim, (2.6, 0.4, 2.6), (x, T + 10.7, 37.4))
        for ax, az in SIDES:
            bow(k, stone, trim, pane, facing(x + ax * 3.7, 37.4 + az * 3.7, ax, az), 0, T + 0.8, T + 2.6, 0.9, 0.3, 0, 6)
    # The clock tower.
    def stage(w, y0, y1, arch, cols=True):
        for ax, az in SIDES:
            G = facing(ax * w, 36.5 + az * w, ax, az)
            k.poly(stone, G(-w, y0), G(w, y0), G(w, y1), G(-w, y1))
            if arch:
                bow(k, stone, trim, pane, G, 0, y0 + 0.8, y1 - 1.6 - w * 0.36, w * 0.36, 0.35, 0, 8)
            if cols:
                for e in (-1, 1):
                    for q in (0.92, 0.66):
                        k.turned(trim, [(0.36, y0), (0.28, y0 + 0.6), (0.24, y1 - 1.4), (0.4, y1 - 0.8)], 8, G(e * w * q, 0, 0.45))
            k.box(trim, (2 * w + 1.4, 0.9, 1.2), (0, y1 - 0.9, 0.2), G)
        k.poly(stone, *[(a * w, y1, 36.5 + b * w) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])

    stage(4.6, T, 27.0, True)
    stage(4.0, 27.0, 34.0, False)
    for ax, az in SIDES:
        G = facing(ax * 4.0, 36.5 + az * 4.0, ax, az)
        k.poly(dial, *disc(G, 1.6, 0.25, 0, 30.4, 20))
        k.grid(trim, [disc(G, r, d, 0, 30.4, 20) for r, d in ((1.6, 0.25), (1.6, 0.5), (2.0, 0.5), (2.0, 0))], True, 20)
        k.box(black, (0.12, 1.3, 0.05), (0, 30.4, 0.34), G)
        k.box(black, (0.9, 0.14, 0.05), (0.4, 30.4, 0.34), G)
    stage(3.3, 34.0, 41.0, True)
    k.turned(stone, [(3.0, 41), (3.0, 45.6), (3.4, 46), (3.4, 46.5)], 8, (0, 0, 36.5), turn=TAU / 16, angle=20)
    for i in range(8):
        G = facing(math.cos(TAU * i / 8) * 2.8, 36.5 + math.sin(TAU * i / 8) * 2.8, math.cos(TAU * i / 8), math.sin(TAU * i / 8))
        bow(k, stone, trim, pane, G, 0, 41.6, 43.8, 0.6, 0.2, 0, 5)
    k.turned(slate, [(3.0, 46.4), (2.8, 48.0), (1.9, 49.6), (0.9, 50.4), (0.8, 52.2), (1.0, 52.5), (0.3, 54), (0.05, 57)], 12, (0, 0, 36.5), angle=40)
    return k.node("sydney-town-hall", 4.0, 0.5, 10)


# ------------------------------------------------------------------------ St Mary's Cathedral
def st_marys_cathedral():
    # -x is its south front with the two spires (75 m). Golden sandstone Gothic, 107 m long, a square tower
    # over the crossing, buttresses and pinnacles the whole way round.
    k = Kit()
    stone, trim = mat("stone", 0xC39A66, 0.9), mat("carved", 0xD3B07E, 0.88)
    pane, slate = glass(0x353D46), mat("sm_slate", 0x77736B, 0.8)
    A, T = 13.0, 23.5

    def side(F, half, n, y1, y0, spring, w):
        k.poly(stone, F(-half, 0), F(half, 0), F(half, y1), F(-half, y1))
        g = 2 * half / n
        for i in range(n):
            gothic(k, stone, trim, pane, F, -half + (i + 0.5) * g, y0, spring, w, n=4)
        for i in range(n + 1):
            s = -half + i * g
            k.box(stone, (1.1, y1 - 1.5, 1.3), (s, 0, 0.5), F)
            k.box(trim, (0.9, 4.4, 0.9), (s, y1 - 1.5, 0.45), F, 0.08)
        k.box(trim, (2 * half, 0.5, 0.5), (0, y1 - 0.6, 0.1), F)
        rail(k, trim, F, -half, half, y1, 1.0, 0.0, 1.4)

    c = -7.0
    # Aisles low, the nave's own walls above them, one long roof.
    for e in (-1, 1):
        side(facing(-28, c + e * 12, 0, e), 26, 7, 11.0, 2.6, 6.2, 1.3)
        side(facing(28, c + e * 12, 0, e), 26, 7, 11.0, 2.6, 6.2, 1.3)
        side(facing(0, c + e * 6.4, 0, e), 53, 15, 19.5, 12.6, 15.2, 0.95)
        k.poly(slate, *[(x, y, c + e * z) for x, y, z in ((-54, 11, 12), (54, 11, 12), (54, 14, 6.4), (-54, 14, 6.4))])
        k.poly(slate, *[(x, y, c + e * z) for x, y, z in ((-53, 19.5, 6.6), (53, 19.5, 6.6), (53, 27.5, 0), (-53, 27.5, 0))])
        # The transepts, a great window in each end.
        G = facing(12, c + e * 20, 0, e)
        k.poly(stone, G(-6.4, 0), G(6.4, 0), G(6.4, 19.5), G(0, 27), G(-6.4, 19.5))
        gothic(k, stone, trim, pane, G, 0, 6.5, 13.0, 3.4, n=6)
        for q in (-1, 1):
            k.box(stone, (1.6, 21, 1.6), (q * 6.6, 0, 0.2), G)
            k.box(trim, (1.5, 7.0, 1.5), (q * 6.6, 21, 0.2), G, 0.05)
            k.poly(slate, *[(12 + q * x, y, z) for x, y, z in ((6.6, 19.5, c), (6.6, 19.5, c + e * 20), (0, 27.2, c + e * 20), (0, 27.2, c))])
            k.poly(stone, *[(12 + q * 6.4, y, z) for y, z in ((0, c + e * 6), (0, c + e * 20), (19.5, c + e * 20), (19.5, c + e * 6))])
        k.box(trim, (3.4, 5.0, 0.8), (0, 0, 0.3), G)
    F = facing(54, c, 1, 0)
    k.poly(stone, F(-12, 0), F(12, 0), F(12, 11), F(6.4, 14), F(6.4, 19.5), F(0, 27.5), F(-6.4, 19.5), F(-6.4, 14), F(-12, 11))
    gothic(k, stone, trim, pane, F, 0, 6, 13.4, 3.6, n=6)
    # The tower over the crossing.
    w = 6.6
    for ax, az in SIDES:
        G = facing(12 + ax * w, c + az * w, ax, az)
        k.poly(stone, G(-w, 18), G(w, 18), G(w, 42), G(-w, 42))
        for s in (-2.6, 2.6):
            gothic(k, stone, trim, pane, G, s, 29.5, 36.0, 1.25, n=4)
        k.box(trim, (2 * w + 0.6, 0.6, 0.7), (0, 41.4, 0.1), G)
        rail(k, trim, G, -w, w, 42, 1.4, 0.0, 1.1)
    k.poly(slate, *[(12 + a * w, 42, c + b * w) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(stone, (2.0, 42, 2.0), (12 + a * w, 0, c + b * w))
            k.box(trim, (1.9, 7.4, 1.9), (12 + a * w, 42, c + b * w), None, 0.05)
    # The south front: a rose over three doors, between the towers.
    F = facing(-55, c, -1, 0)
    k.poly(stone, F(-7, 0), F(7, 0), F(7, 19.5), F(0, 28), F(-7, 19.5))
    gothic(k, stone, trim, pane, F, 0, 9.2, 15.4, 3.2, n=6)
    for s, q in ((0, 1.9), (-12.0, 1.1), (12.0, 1.1)):
        G = lambda x, y, d=0.0, s=s: F(s + x, y, d + (1.0 if s else 0.0))  # noqa: E731
        gothic(k, stone, trim, mat("sm_door", 0x4A3626, 0.8), G, 0, 0.4, 3.6 if q > 1.5 else 3.0, q, n=5, proud=0.5)
    n = 9
    for i in range(n):
        k.box(trim, (34 + i * 0.8, 1.8 * (1 - i / n), 0.8), (0, -1.0, 1.4 + i * 0.7), F)
    for e in (-1, 1):
        z, w = c + e * 11.6, 4.9
        for ax, az in SIDES:
            G = facing(-50.5 + ax * w, z + az * w, ax, az)
            k.poly(stone, G(-w, 0), G(w, 0), G(w, 43.5), G(-w, 43.5))
            gothic(k, stone, trim, pane, G, 0, 11.0, 16.6, 1.4, n=5)
            for s in (-1.7, 1.7):
                gothic(k, stone, trim, pane, G, s, 27.5, 36.0, 1.05, n=4)
            for y in (9.4, 22.6, 25.8, 42.9):
                k.box(trim, (2 * w + 0.5, 0.55, 0.7), (0, y, 0.1), G)
            for s in (-w + 0.2, w - 0.2):
                k.box(stone, (1.5, 38, 1.5), (s, 0, 0.35), G)
                k.box(stone, (1.1, 6, 1.1), (s, 38, 0.2), G)
            # (A gabled window at the spire's foot.)
            dormer(k, stone, trim, pane, trim, G, 0, 43.6, 1.0, 3.2, 1.6)
        for a in (-1, 1):
            for b in (-1, 1):
                k.box(trim, (1.5, 9.0, 1.5), (-50.5 + a * w * 0.94, 43.6, z + b * w * 0.94), None, 0.04)
        k.turned(stone, [(w * 0.98, 43.5), (0.35, 73.4)], 8, (-50.5, 0, z), turn=TAU / 16, angle=20)
        for y in (52, 60, 67):
            r = mix(w * 0.98, 0.35, (y - 43.5) / 29.9) + 0.12
            k.turned(trim, [(r, y), (r + 0.1, y + 0.3), (r - 0.05, y + 0.6)], 8, (-50.5, 0, z), turn=TAU / 16, angle=20)
        k.box(trim, (0.25, 2.4, 0.25), (-50.5, 73, z))
        k.box(trim, (0.25, 0.25, 1.3), (-50.5, 74.3, z))
    # The Chapter House's range, by College Street's side.
    k.box(stone, (27, 9.5, 14), (36, 0, 18))
    k.grid(slate, [[(22, 9.4, 11), (50, 9.4, 11)], [(22, 14.6, 18), (50, 14.6, 18)], [(22, 9.4, 25), (50, 9.4, 25)]], angle=20)
    for x in (22.3, 49.7):
        k.poly(stone, (x, 9.4, 11), (x, 9.4, 25), (x, 14.6, 18))
    for i in range(6):
        gothic(k, stone, trim, pane, facing(25 + i * 4.6, 25, 0, 1), 0, 2.0, 5.0, 1.0, n=4)
    return k.node("st-marys-cathedral", 5.0, 0.5, 8)


BUILD = {f.__name__.replace("_", "-"): f for f in (opera_house, queen_victoria_building, sydney_tower, sydney_town_hall, st_marys_cathedral)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
