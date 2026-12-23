"""Bangkok's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/bangkok.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, facing  # noqa: E402
from vancouver import block, glass, oblong  # noqa: E402
from india import battlements, solid  # noqa: E402
from shanghai import loft, metal, stone  # noqa: E402


def T():
    return {"white": stone("thai_white", 0xECE8DE, 0.85), "gold": mat("cn_gold", 0xD2A23C, 0.32, 0.75), "orange": mat("th_orange", 0xC4622A, 0.45, 0.05), "green": mat("th_green", 0x2F6B4A, 0.45, 0.05),
            "blue": mat("th_blue", 0x2C4F86, 0.45, 0.05), "red": mat("th_red", 0x8C2B25, 0.6), "dark": mat("cn_dark", 0x2A1D17, 0.9), "grey": stone("thai_grey", 0xB9B6AC), "glass": glass(0x46525A)}


def redent(h, n=2, cut=0.16):
    """A square with stepped corners, half as wide as h."""
    side = []
    for i in range(n + 1):
        side += [(1 - i * cut, 1 - (n - i) * cut)] + ([(1 - (i + 1) * cut, 1 - (n - i) * cut)] if i < n else [])
    pts = []
    for q in range(4):
        c, s = ((1, 0), (0, 1), (-1, 0), (0, -1))[q]
        pts += [((x * c - z * s) * h, (x * s + z * c) * h) for x, z in side]
    return pts


def tiers(k, m, rows, at=(0, 0), n=2, cut=0.16, angle=20, caps=True):
    """A redented thing by its half width at each height."""
    loft(k, m, [(y, [(at[0] + x, at[1] + z) for x, z in redent(h, n, cut)]) for h, y in rows], angle, caps)


def prang(k, m, at, r, y0, h, gold=None, rings=7):
    """A Khmer corn-cob spire: a stepped foot, a waist, a ribbed cob, a trident."""
    foot = []
    y = y0
    for i in range(5):
        q = r * (1 - i * 0.1)
        foot += [(q * 1.05, y), (q * 1.05, y + h * 0.012), (q, y + h * 0.018), (q * 0.97, y + h * 0.05), (q * 1.02, y + h * 0.055)]
        y += h * 0.06
    tiers(k, m, foot, at)
    w = r * 0.5
    tiers(k, m, [(w * 1.12, y), (w, y + h * 0.01), (w, y + h * 0.13), (w * 1.16, y + h * 0.145), (w * 1.16, y + h * 0.16)], at)
    for ax, az in SIDES:
        F = facing(at[0] + ax * w, at[1] + az * w, ax, az)
        k.box(m, (w * 0.8, h * 0.11, w * 0.4), (0, y, 0), F)
        k.poly(m, F(-w * 0.5, y + h * 0.11, w * 0.22), F(w * 0.5, y + h * 0.11, w * 0.22), F(0, y + h * 0.17, w * 0.22))
        k.box(mat("cn_dark", 0x2A1D17, 0.9), (w * 0.36, h * 0.085, 0.1), (0, y + h * 0.006, w * 0.2), F)
    y += h * 0.16
    top = y0 + h * 0.93
    cob = []
    for i in range(rings):
        t0, t1 = i / rings, (i + 1) / rings
        q = lambda t: w * 1.08 * (1 - t ** 2.6) ** 0.62 + 0.05 * w  # noqa: E731
        a, b = mix(y, top, t0), mix(y, top, t1)
        cob += [(q(t0), a), (q(t0) * 1.06, a + (b - a) * 0.12), (q(t0) * 0.93, a + (b - a) * 0.3), (q(t1) * 0.97, b)]
    tiers(k, m, cob, at, 3, 0.13)
    g = gold or m
    k.pipe(g, [(at[0], top - h * 0.01, at[1]), (at[0], y0 + h, at[1])], h * 0.004, 5, h * 0.001)
    for s in (-1, 1):
        k.pipe(g, [(at[0], top + h * 0.012, at[1]), (at[0] + s * h * 0.012, top + h * 0.02, at[1]), (at[0] + s * h * 0.012, top + h * 0.045, at[1])], h * 0.0025, 4)


def chedi(k, m, at, r, y, h, sides=28):
    """A bell on rings, a ribbed spire: Lanka's way."""
    k.turned(m, [(r, 0), (r, h * 0.05), (r * 0.94, h * 0.055), (r * 0.94, h * 0.1), (r * 0.88, h * 0.105), (r * 0.88, h * 0.15), (r * 0.8, h * 0.17), (r * 0.7, h * 0.25), (r * 0.62, h * 0.33), (r * 0.52, h * 0.39), (r * 0.3, h * 0.43)], sides, (at[0], y, at[1]), angle=32)
    k.box(m, (r * 0.62, h * 0.05, r * 0.62), (at[0], y + h * 0.42, at[1]))
    prof = [(r * 0.16, h * 0.47), (r * 0.16, h * 0.5)]
    for i in range(14):
        q = r * 0.27 * (1 - i / 16)
        prof += [(q, h * (0.5 + i * 0.021)), (q, h * (0.512 + i * 0.021)), (q * 0.8, h * (0.518 + i * 0.021))]
    k.turned(m, prof + [(r * 0.03, h * 0.82), (r * 0.045, h * 0.88), (0.02, h)], 14, (at[0], y, at[1]), angle=30)


def chofa(k, gold, F, y, s=1.0):
    """The horn at a gable's tip."""
    k.pipe(gold, [F(0, y - 0.2 * s, -0.1 * s), F(0, y + 0.5 * s, 0.5 * s), F(0, y + 1.0 * s, 0.42 * s), F(0, y + 1.5 * s, 0.22 * s), F(0, y + 2.3 * s, 0.4 * s)], 0.17 * s, 5, 0.03 * s)


def thai_roof(k, P, at, L, a, y, rise, steps=3, tile="orange", edge="green", pediment="gold", along=0, drop=None, over=1.6):
    """A temple's roof: steep, in telescoped lengths, each lower than the one behind it, each slope in three laps; bargeboards
    and horns of gold at every end. The ridge runs along x ( or z, along=1 ). y: the eaves of the middle length."""
    drop = drop or rise * 0.14
    V = (lambda s, h, d: (at[0] + s, h, at[1] + d)) if not along else (lambda s, h, d: (at[0] + d, h, at[1] + s))
    lens = [L * (1 - i * 0.2) for i in range(steps)][::-1]
    tilem, edgem, gold = P[tile], P[edge], P["gold"]
    for i, half in enumerate(lens):
        dy = -i * drop
        A = a * (1 - i * 0.045)
        laps = [((0.0, rise), (0.46, rise * 0.4)), ((0.44, rise * 0.34), (0.74, rise * 0.13)), ((0.72, rise * 0.08), (1.0, -rise * 0.06))]
        for sg in (-1, 1):
            for (d0, h0), (d1, h1) in laps:
                lines = []
                for t in (0, 0.33, 0.66, 1):
                    d, h = mix(d0, d1, t) * A * sg, y + dy + mix(h0, h1, t) - math.sin(math.pi * t) * rise * 0.025
                    lines.append((d, h))
                q = half - 0.9
                k.grid(tilem, [[V(s, h, d) for s in (-q, 0, q)] for d, h in lines], angle=30)
                for e in (-1, 1):
                    k.grid(edgem, [[V(e * s, h + 0.03, d) for s in (q, half)] for d, h in lines], angle=30)
                (d, h), (u, v) = lines[-1], lines[-2]
                k.grid(edgem, [[V(s, h + 0.05, d) for s in (-half, half)], [V(s, mix(h, v, 0.55) + 0.05, mix(d, u, 0.55)) for s in (-half, half)]])
                k.grid(P["red"], [[V(s, h, d) for s in (-half, half)], [V(s, h - 0.3, d) for s in (-half, half)]])
        for e in (-1, 1):
            s = e * (half - over * (0.55 if i == steps - 1 else 0.2))
            pts = [(-0.74, 0.1), (-0.46, 0.37), (0, 0.96), (0.46, 0.37), (0.74, 0.1)]
            k.poly(P[pediment], *[V(s, y + dy + h * rise, d * A) for d, h in pts])
            if i == steps - 1:
                k.poly(P["red"], *[V(s + e * 0.05, y + dy + h * rise, d * A) for d, h in ((-0.36, 0.2), (0, 0.72), (0.36, 0.2))])
                k.poly(gold, *[V(s + e * 0.1, y + dy + h * rise, d * A) for d, h in ((-0.2, 0.26), (0, 0.56), (0.2, 0.26))])
            F = (lambda u, h, d, e=e, half=half: V(e * (half + d), h, u))
            for sg in (-1, 1):
                for (d0, h0), (d1, h1) in laps:
                    k.pipe(gold, [V(e * half, y + dy + mix(h0, h1, t) - math.sin(math.pi * t) * rise * 0.025 + 0.1, sg * mix(d0, d1, t) * A) for t in (0, 0.5, 1)], max(0.12, rise * 0.018), 4)
                    k.pipe(gold, [V(e * half, y + dy + h1 + 0.05, sg * d1 * A), V(e * half, y + dy + h1 + rise * 0.05, sg * (d1 * A + rise * 0.05)), V(e * half, y + dy + h1 + rise * 0.14, sg * (d1 * A + rise * 0.045))], max(0.1, rise * 0.014), 4, 0.03)
            chofa(k, gold, F, y + dy + rise, rise * 0.11)


def wall_hall(k, P, at, L, a, y0, y1, bays, along=0, posts=True, wall="white", ends=3, fall=None):
    """The walls under one: windows in gilded frames, square posts round it. fall: that roof's own half length, lengths and
    drop, so that walls and posts step down under it."""
    def low(s):
        return 0 if not fall else fall[2] * sum(abs(s) > fall[0] * (1 - i * 0.2) - 1.2 for i in range(1, fall[1]))
    x0, x1, z0, z1 = (at[0] - L, at[0] + L, at[1] - a, at[1] + a) if not along else (at[0] - a, at[0] + a, at[1] - L, at[1] + L)
    cuts = [0] + ([fall[0] * (1 - i * 0.2) - 1.2 for i in range(fall[1] - 1, 0, -1)] if fall else []) + [L]
    for p, q in zip(cuts, cuts[1:]):
        q = min(q, L)
        for e in (-1, 1) if q > p else ():
            a0, a1 = sorted((e * p, e * q))
            solid(k, P[wall], *((at[0] + a0, at[0] + a1, z0, z1) if not along else (x0, x1, at[1] + a0, at[1] + a1)), y0, y1 - low((p + q) / 2))
    cx, cz, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    for ax, az in SIDES:
        F = facing(cx + ax * hx, cz + az * hz, ax, az)
        h, n = (hz, bays if along else ends) if ax else (hx, ends if along else bays)
        for i in range(n):
            s, w, t = mix(-h, h, (i + 0.5) / n), min(1.1, h / n * 0.45), (y1 - y0) * 0.55
            k.box(P["gold"], (2 * w + 0.5, t + 0.4, 0.16), (s, y0 + (y1 - y0) * 0.12, 0.04), F)
            k.box(P["dark"], (2 * w, t, 0.2), (s, y0 + (y1 - y0) * 0.14, 0.06), F)
            k.poly(P["gold"], F(s - w * 1.5, y0 + (y1 - y0) * 0.14 + t, 0.2), F(s + w * 1.5, y0 + (y1 - y0) * 0.14 + t, 0.2), F(s, y0 + (y1 - y0) * 0.14 + t + w * 2.6, 0.2))
        if posts:
            G = facing(cx + ax * (hx + posts), cz + az * (hz + posts), ax, az)
            for i in range(n + 1):
                s = mix(-h - posts, h + posts, i / n)
                down = low(L + posts if bool(ax) != bool(along) else s)
                k.box(P[wall], (0.9, y1 - down - y0 + 0.2, 0.9), (s, y0, 0), G)
                k.box(P["gold"], (1.1, 0.7, 1.1), (s, y1 - down - 0.5, 0), G)


def spire(k, P, at, r, y, h, n=7, m="gold"):
    """A stacked and needled roof ( a mondop's or a throne hall's )."""
    rows = []
    for i in range(n):
        q = r * (1 - i / (n + 1.2)) ** 1.15
        z = y + h * 0.5 * (i / n) ** 0.9
        rows += [(q, z), (q * 1.02, z + h * 0.012), (q * 0.86, z + h * 0.05)]
    tiers(k, P[m], rows + [(r * 0.09, y + h * 0.52)], at)
    k.turned(P["gold"], [(r * 0.13, 0), (r * 0.17, h * 0.02), (r * 0.1, h * 0.05), (r * 0.14, h * 0.09), (r * 0.07, h * 0.13), (r * 0.08, h * 0.2), (r * 0.03, h * 0.28), (r * 0.045, h * 0.34), (0.02, h * 0.48)], 10, (at[0], y + h * 0.52, at[1]), angle=50)
    for i in range(0, n - 1, 1):
        q = r * (1 - i / (n + 1.2)) ** 1.15
        z = y + h * 0.5 * (i / n) ** 0.9
        for ax, az in SIDES:
            F = facing(at[0] + ax * q, at[1] + az * q, ax, az)
            k.poly(P["gold"], F(-q * 0.3, z + h * 0.012, 0.06), F(q * 0.3, z + h * 0.012, 0.06), F(0, z + h * 0.075, 0.06))


# ------------------------------------------------------------------ the royal city

def wat_arun():
    # The Temple of Dawn: a prang 82 m high on steep terraces, set all over with broken china, four small ones at its corners, stairs up each side.
    k = Kit()
    P = T()
    m, pale = stone("arun", 0xC6BEAC, 0.8), stone("arun_trim", 0xA8A498, 0.8)
    tiers(k, pale, [(33, 0), (33, 2.6), (32.4, 2.8), (32.4, 3.6), (31, 3.6)], n=1, cut=0.08)
    tiers(k, m, [(22, 3.6), (22, 4.6), (20.6, 5), (19.8, 10), (20.4, 10.4), (20.4, 11.4), (18.8, 11.4)], n=3, cut=0.1)
    for i, (r, y) in enumerate(((16.8, 11.4), (14.6, 18.4), (12.6, 25))):
        tiers(k, m, [(r * 1.05, y), (r * 1.05, y + 0.8), (r, y + 1.2), (r * 0.94, y + 5.2), (r * 1.0, y + 5.8), (r * 1.0, y + 6.8)], n=3, cut=0.1)
        for ax, az in SIDES:
            F = facing(ax * r, az * r, ax, az)
            for j in range(8):
                s = mix(-r * 0.6, r * 0.6, j / 7)
                k.box(P["green"] if j % 2 else P["red"], (0.55, 1.4, 0.3), (s, y + 5.3, 0.1), F)
    prang(k, m, (0, 0), 11.6, 30, 52, P["gold"], 9)
    for ax, az in SIDES:
        F = facing(ax * 20, az * 20, ax, az)
        # The stairs, steep as ladders, between their rails.
        for (d0, y0), (d1, y1) in (((9.5, 2.8), (0.6, 11.4)), ((-0.4, 11.4), (-5.6, 25))):
            k.grid(pale, [[F(s, y0, d0) for s in (-1.7, 1.7)], [F(s, y1, d1) for s in (-1.7, 1.7)]])
            for i in range(11):
                k.box(pale, (3.4, 0.22, 0.5), (0, mix(y0, y1, i / 11) + 0.25, mix(d0, d1, i / 11)), F)
            for s in (-2, 2):
                k.pipe(m, [F(s, y0 + 0.9, d0), F(s, y1 + 0.9, d1)], 0.24, 5)
                k.poly(m, F(s, y0, d0), F(s, y0 + 0.9, d0), F(s, y1 + 0.9, d1), F(s, y1 - 1.0, d1))
        # A pavilion half way up each face.
        k.box(m, (4.4, 5, 3.0), (0, 25, -5), F)
        k.poly(P["gold"], F(-2.6, 30, -3.4), F(2.6, 30, -3.4), F(0, 34, -3.4))
        k.box(P["dark"], (1.8, 3.6, 0.2), (0, 25.2, -3.45), F)
    for sx in (-1, 1):
        for sz in (-1, 1):
            prang(k, m, (sx * 26, sz * 26), 4.6, 3.6, 25, P["gold"], 6)
    return k.node("wat-arun", 7.0, 0.45, 8)


def chakri():
    # 1882: an Italian palace of three storeys that ends in Thai roofs, a spire over each of its three blocks.
    k = Kit()
    P = T()
    m, trim, pane = stone("chakri", 0xE6D9BE), P["white"], P["glass"]
    # ( +x is its long way, east; +z the front, south. )
    for x0, x1, z0, z1 in ((-43, -29, -11, 11), (-29, -9, -8, 7), (-9, 9, -13, 13), (9, 29, -8, 7), (29, 43, -11, 11)):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            n = max(1, round(2 * h / 3.6))
            for y0, y1 in ((0.6, 6.0), (6.6, 12.6), (13.2, 18.0)):
                w = 2 * h / n
                for i in range(n):
                    s = -h + (i + 0.5) * w
                    k.arch(m, F, s - w / 2, s + w / 2, y0 - 0.6, y1, s, w * 0.27, y0 + (y1 - y0) * 0.6, None, 0.6, 6, None, pane)
                k.box(trim, (2 * h + 0.9, 0.6, 0.9), (0, y1, 0.15), F)
            for i in range(n + 1):
                k.box(trim, (0.5, 18, 0.4), (mix(-h, h, i / n), 0, 0.1), F)
    # The stairs up to the middle.
    F = facing(0, 13, 0, 1)
    for s in (-1, 1):
        for j in range(10):
            k.box(trim, (0.7, 6.4 * (10 - j) / 10, 3), (s * (4 + j * 0.7), 0, 2.4), F)
    k.box(trim, (8, 6.4, 5), (0, 0, 2.5), F)
    for x, half, w in ((-36, 11, 7), (0, 13, 9), (36, 11, 7)):
        top = 18.6 + (2.4 if x == 0 else 0)
        if x == 0:
            solid(k, m, -8.6, 8.6, -12.4, 12.4, 18.6, 21)
        thai_roof(k, P, (x, 0), half + 1.5, w + 1.4, top, 8.4 if x == 0 else 7.0, 3, "green", "orange", "gold", 1)
        thai_roof(k, P, (x, 0), w + 2.6, w * 0.9, top, 7.2 if x == 0 else 6.0, 2, "green", "orange", "gold", 0)
        spire(k, P, (x, 0), 3.4 if x == 0 else 2.7, top + (5.6 if x == 0 else 4.4), 20 if x == 0 else 15)
    for x in (-19, 19):
        thai_roof(k, P, (x, -0.5), 10, 8.6, 18.6, 5.4, 1, "green", "orange", "gold", 0)
    return k.node("chakri-maha-prasat", 6.0, 0.45, 8)


def phra_kaew():
    # The Emerald Buddha's temple, all within its cloister: the great hall, and on a terrace beside it a golden bell, a library with a needle of a roof
    # and a pantheon with a prang on top; eight prangs in a row to the east. ( +x east, +z south. )
    k = Kit()
    P = T()
    w = P["white"]
    ring = [(-62, -39), (-60, -73), (45, -72), (47, -34), (67, -35), (70, 7), (51, 8), (55, 72), (-56, 73), (-56, 58), (-60, 58), (-61, 10), (-70, 9), (-70, -39)]
    # The cloister: a blind white wall outside, posts within, one roof all round.
    c = (0, 0)
    n = len(ring)

    def inset(d):
        out = []
        for i in range(n):
            p, q, r = ring[i - 1], ring[i], ring[(i + 1) % n]
            e1, e2 = (q[0] - p[0], q[1] - p[1]), (r[0] - q[0], r[1] - q[1])
            l1, l2 = math.hypot(*e1), math.hypot(*e2)
            n1, n2 = (e1[1] / l1, -e1[0] / l1), (e2[1] / l2, -e2[0] / l2)
            det = n1[0] * n2[1] - n1[1] * n2[0]
            if abs(det) < 0.05:
                out.append((q[0] + n1[0] * d, q[1] + n1[1] * d))
            else:
                out.append((q[0] + (d * n2[1] - d * n1[1]) / det, q[1] + (d * n1[0] - d * n2[0]) / det))
        return out

    area = sum(ring[i][0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * ring[i][1] for i in range(n))
    s = -1 if area > 0 else 1
    rows = lambda *q: [[(x, y, z) for x, z in inset(s * d)] for d, y in q]  # noqa: E731
    k.grid(w, rows((0, 0), (0, 5.2)), True, 10)
    k.grid(P["green"], rows((-1.2, 5.0), (-0.4, 5.5)), True, 10)
    k.grid(P["orange"], rows((-0.4, 5.5), (3.4, 9.4), (7.0, 5.2)), True, 10)
    k.grid(P["gold"], rows((3.2, 9.4), (3.4, 9.8), (3.6, 9.4)), True, 10)
    k.grid(P["dark"], rows((1.5, 0), (1.5, 5.4)), True, 10)
    inner = inset(s * 6.4)
    for i in range(n):
        p, q = inner[i], inner[(i + 1) % n]
        m = max(1, round(math.dist(p, q) / 5.5))
        for j in range(m):
            k.box(w, (0.8, 5.4, 0.8), (mix(p[0], q[0], j / m), 0, mix(p[1], q[1], j / m)))
    pave = stone("kaew_paving", 0xCFC9BB)
    k.grid(pave, [[(x, 0.12, z) for x, z in inset(s * 6)], [(x * 0.02, 0.12, z * 0.02) for x, z in inset(s * 6)]], True)
    # The hall of the Emerald Buddha.
    at = (0, 27)
    k.box(w, (58, 1.8, 30), (at[0], 0, at[1]))
    wall_hall(k, P, at, 24, 9.4, 1.8, 13.2, 9, posts=2.4, wall="gold", fall=(28.5, 4, 1.6))
    thai_roof(k, P, at, 28.5, 13.6, 13.6, 16.5, 4, "orange", "blue", "gold", 0, 1.6)
    # The terrace, with its three.
    k.box(w, (96, 2.6, 26), (-2, 0, -14))
    k.box(P["grey"], (97, 0.4, 27), (-2, 2.4, -14))
    chedi(k, P["gold"], (-36, -14), 9.6, 2.8, 38, 32)
    M = (-14, -14)
    tiers(k, w, [(8.4, 2.8), (8.4, 4.2)], M, 1, 0.1)
    for ax, az in SIDES:
        F = facing(M[0] + ax * 7, M[1] + az * 7, ax, az)
        for i in range(6):
            k.box(P["gold"], (0.7, 9.4, 0.7), (mix(-7, 7, i / 5), 4.2, 0), F)
    k.box(P["green"], (9.4, 9.4, 9.4), (M[0], 4.2, M[1]))
    k.box(P["gold"], (16, 0.8, 16), (M[0], 13.4, M[1]))
    spire(k, P, M, 8.2, 14.2, 24, 8)
    B = (14, -14)
    k.box(w, (22, 1.6, 22), (B[0], 2.8, B[1]))
    for along in (0, 1):
        wall_hall(k, P, B, 11, 5.0, 4.4, 13.0, 4, along, 1.4, "blue", 1, (14.5, 3, 1.2))
        thai_roof(k, P, B, 14.5, 7.4, 13.4, 9.5, 3, "orange", "green", "gold", along, 1.2)
    prang(k, P["green"], B, 4.0, 20, 24, P["gold"], 6)
    # The porcelain spire behind, and the row of eight.
    V = (-12, -53)
    k.box(w, (18, 2, 18), (V[0], 0, V[1]))
    for along in (0, 1):
        wall_hall(k, P, V, 8, 3.6, 2, 8.2, 3, along, False, "white", 1)
        thai_roof(k, P, V, 9.4, 4.8, 8.4, 6, 2, "blue", "orange", "gold", along)
    spire(k, P, V, 3.4, 12.6, 12, 6)
    for i in range(6):
        prang(k, stone("prang_%d" % i, (0xD9D5CC, 0xA9BFD6, 0xD7B3B7, 0xB5CDB2, 0xC9B4D6, 0xD8C48E)[i]), (60 if i < 3 else 62, mix(-30, 3, i / 5) if i < 6 else 0), 2.6, 0, 19, P["gold"], 5)
    k.turned(P["gold"], [(3.6, 0), (3.6, 1.4), (2.6, 1.6)], 12, (36, 2.8, -20))
    for z in (-20, -8):
        chedi(k, P["gold"], (35, z), 3.0, 2.8, 15, 16)
    return k.node("wat-phra-kaew", 6.0, 0.45, 6)


def loha_prasat():
    # The metal castle: three square storeys, thirty-seven spires for thirty-seven virtues, all gilded now. 36 m.
    k = Kit()
    P = T()
    w = P["white"]

    def storey(a, y0, y1, n):
        solid(k, w, -a, a, -a, a, y0, y1)
        for ax, az in SIDES:
            F = facing(ax * a, az * a, ax, az)
            for i in range(n):
                s = mix(-a, a, (i + 0.5) / n)
                q = a / n * 0.5
                pts = [(s - q, y0 + 0.2), (s + q, y0 + 0.2), (s + q, y0 + (y1 - y0) * 0.5), (s, y0 + (y1 - y0) * 0.78), (s - q, y0 + (y1 - y0) * 0.5)]
                k.poly(P["red"], *[F(*p, 0.05) for p in pts])
            k.box(P["red"], (2 * a + 1.0, 0.4, 1.0), (0, y1 - 0.4, 0.2), F)

    def turret(x, z, y, s=1.0):
        a = 1.7 * s
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.box(w, (0.5 * s, 2.6 * s, 0.5 * s), (x + sx * (a - 0.3), y, z + sz * (a - 0.3)))
        k.box(w, (1.4 * s, 2.6 * s, 1.4 * s), (x, y, z))
        for ax, az in SIDES:
            F = facing(x + ax * a, z + az * a, ax, az)
            k.poly(P["gold"], F(-a, y + 2.6 * s, 0.1), F(a, y + 2.6 * s, 0.1), F(0, y + 4.4 * s, 0.1))
        tiers(k, P["gold"], [(a * 1.3, y + 2.5 * s), (a * 1.25, y + 2.8 * s), (a * 0.85, y + 3.6 * s), (a * 0.9, y + 3.8 * s), (a * 0.5, y + 4.8 * s), (a * 0.54, y + 5.0 * s), (a * 0.2, y + 6.4 * s), (a * 0.22, y + 6.6 * s), (0.04, y + 9.4 * s)], (x, z), 1, 0.2)

    k.box(P["grey"], (42, 1.2, 42), (0, 0, 0))
    storey(18, 1.2, 9, 9)
    storey(12, 9, 16.6, 6)
    storey(6.2, 16.6, 23.4, 3)
    spots = set()
    for a, y, n in ((16, 9, 7), (10.4, 16.6, 4)):
        for i in range(n):
            q = mix(-a, a, i / (n - 1))
            for x, z in sorted({(q, a), (q, -a), (a, q), (-a, q)}):
                spots.add((round(x, 3), round(z, 3), y))
    for x, z, y in sorted(spots):
        turret(x, z, y, 0.86)
    turret(0, 0, 23.4, 1.4)
    return k.node("loha-prasat", 5.0, 0.45, 8)


def fort():
    # 1783: an eight-sided tower of white battlements, a lower wall round it, a wooden lookout under a shingled cap.
    k = Kit()
    P = T()
    w = P["white"]
    for r, y0, y1 in ((20, 0, 4.2), (13.5, 4.2, 9.6), (7.0, 9.6, 13.6)):
        k.turned(w, [(r * 1.03, y0), (r, y0 + 0.6), (r * 0.985, y1), (0.1, y1)], 8, turn=TAU / 16, angle=10)
        for i in range(8):
            t = TAU * i / 8
            F = facing(math.cos(t) * r * 0.918, math.sin(t) * r * 0.918, math.cos(t), math.sin(t))
            h = r * 0.985 * math.sin(TAU / 16)
            k.box(w, (2 * h, 0.35, 0.8), (0, y1 - 0.9, 0.1), F)
            battlements(k, w, F, -h, h, y1, 1.0 if r > 8 else 0.8, 1.5 if r > 8 else 1.1, 0.5)
            if r == 13.5 or r < 8:
                for s in (-0.45, 0.45) if r > 8 else (0,):
                    k.box(P["dark"], (0.9, 1.2, 0.1), (s * h, y0 + 2.2, 0.12), F)
    k.turned(P["red"], [(3.4, 13.6), (3.4, 16.4)], 8, turn=TAU / 16, angle=10)
    k.turned(stone("shingle", 0x7B5A48), [(5.2, 16.2), (4.8, 16.6), (2.2, 18.6), (0.4, 20.4), (0.1, 21.4)], 8, turn=TAU / 16, angle=20)
    return k.node("phra-sumen-fort", 5.0, 0.42, 10)


def giant_swing():
    # Two leaning posts of red teak 27 m high, a carved crosspiece between their heads, on a round white base.
    k = Kit()
    P = T()
    red, w = mat("swing_red", 0xA8281F, 0.6), P["white"]
    k.turned(w, [(9, 0), (9, 1.0), (8.6, 1.2), (8.6, 1.9), (0.1, 1.9)], 40)
    for s in (-1, 1):
        k.pipe(red, [(0, 1.6, s * 4.6), (0, 24.2, s * 3.1)], 0.52, 12, 0.42)
        for q in (-1, 1):
            k.pipe(red, [(q * 1.9, 1.6, s * 4.8), (0, 11.5, s * 4.0)], 0.34, 8, 0.28)
        k.turned(P["gold"], [(0.7, 0), (0.7, 0.8)], 12, (0, 1.9, s * 4.6))
        k.pipe(red, [(0, 24, s * 3.1), (0, 27, s * 3.3)], 0.3, 8, 0.05)
    for y, h in ((22.0, 0.7), (23.6, 0.9)):
        k.box(red, (0.6, h, 9.4), (0, y, 0))
    prof = [(-4.9, 24.4), (-5.4, 25.0), (-4.2, 25.2), (-3, 25.0), (-1.6, 25.6), (0, 26.6), (1.6, 25.6), (3, 25.0), (4.2, 25.2), (5.4, 25.0), (4.9, 24.4)]
    for d in (-0.2, 0.2):
        k.poly(red, *[(d, y, z) for z, y in prof])
    k.grid(red, [[(d, y, z) for z, y in prof] for d in (-0.2, 0.2)], True, 20)
    k.poly(P["gold"], *[(0.24, 24.7 + (y - 24.7) * 0.6, z * 0.4) for z, y in ((-5, 24.6), (0, 26.6), (5, 24.6))])
    return k.node("giant-swing", 4.0, 0.42, 12)


def golden_mount():
    # A made hill of brick and shrubs, a stair winding twice round it, a white terrace on top and a golden bell over that. 58 m to the hill's foot and back up to 79.
    k = Kit()
    P = T()
    w, rock, bush = P["white"], stone("mount_rock", 0x9C8F78), mat("mount_bush", 0x4F6B36, 0.95)
    rnd = random.Random(3)
    n = 40
    rows = []
    for r, y in ((40, 0), (37.5, 5), (35.5, 6), (34, 13), (31.5, 14), (30, 22), (27, 23), (25, 32), (22, 33), (20.5, 40)):
        rows.append([(math.cos(TAU * i / n) * r * (1 + rnd.uniform(-0.03, 0.03)), y + rnd.uniform(-0.5, 0.5) * (y > 0), math.sin(TAU * i / n) * r * (1 + rnd.uniform(-0.03, 0.03))) for i in range(n)])
    k.grid(rock, rows, True, 25)
    for _ in range(170):
        t, q = rnd.random() * TAU, rnd.random()
        y = q * 38
        r = mix(39.5, 21, q)
        k.ball(bush, rnd.uniform(1.4, 3.1), (math.cos(t) * r, y + 0.6, math.sin(t) * r), (1, 0.75, 1), 7, 5)
    # The stair, one side of it a white parapet.
    pts = [(mix(41.5, 21.5, i / 72), mix(0.5, 40, i / 72), TAU * 2 * i / 72) for i in range(73)]
    for a, b in zip(pts, pts[1:]):
        p = [(math.cos(q[2]) * (q[0] + d), q[1] + h, math.sin(q[2]) * (q[0] + d)) for q in (a, b) for d, h in ((0.4, -1.2), (0.4, 1.1), (0.0, 1.1), (0, 0))]
        k.grid(w, [p[:4], p[4:]], False, 10)
        k.poly(P["grey"], p[3], p[7], (math.cos(b[2]) * (b[0] - 2.4), b[1], math.sin(b[2]) * (b[0] - 2.4)), (math.cos(a[2]) * (a[0] - 2.4), a[1], math.sin(a[2]) * (a[0] - 2.4)))
    # The shrine.
    k.box(w, (31, 2, 31), (0, 39.6, 0))
    solid(k, w, -12.5, 12.5, -12.5, 12.5, 41.6, 49)
    for ax, az in SIDES:
        F = facing(ax * 12.5, az * 12.5, ax, az)
        for i in range(5):
            s = mix(-12.5, 12.5, (i + 0.5) / 5)
            k.box(P["dark"], (2.0, 4.0, 0.1), (s, 42.6, 0.04), F)
            k.poly(P["gold"], F(s - 1.4, 46.6, 0.08), F(s + 1.4, 46.6, 0.08), F(s, 48.4, 0.08))
        k.box(w, (26.4, 0.8, 1.0), (0, 48.8, 0), F)
        battlements(k, w, F, -12.8, 12.8, 49.6, 1.0, 1.0, 0.4)
    for sx in (-1, 1):
        for sz in (-1, 1):
            chedi(k, P["gold"], (sx * 10.6, sz * 10.6), 1.5, 49.6, 7, 12)
    chedi(k, P["gold"], (0, 0), 9.4, 49.6, 29, 32)
    return k.node("golden-mount", 8.0, 0.45, 8)


def benchamabophit():
    # 1911: the Marble Temple: a cross of grey-white marble under four orange roofs, each in laps, lions at the door. +x is the front ( east ).
    k = Kit()
    P = T()
    P["white"] = stone("marble", 0xE3E0D6, 0.6)
    k.box(P["white"], (52, 1.4, 34), (-2, 0, 0))
    wall_hall(k, P, (4, 0), 15, 6.2, 1.4, 11.2, 5, 0, 1.8, "white", 1, (21, 4, 1.8))
    wall_hall(k, P, (-8, 0), 14, 5.6, 1.4, 10.6, 5, 1, False, "white", 1, (18.5, 3, 1.8))
    thai_roof(k, P, (3, 0), 21, 9.4, 11.6, 11.5, 4, "orange", "orange", "gold", 0, 1.8)
    thai_roof(k, P, (-8, 0), 18.5, 7.6, 11.0, 10.0, 3, "orange", "orange", "gold", 1, 1.8)
    for z in (-5.6, -1.9, 1.9, 5.6):
        for x in (22, 18.6):
            k.column(P["white"], facing(x, 0, 1, 0), z, 0, 1.4, 6.0 if abs(z) > 5 else 8.4, 0.62, 12)
    for s in (-1, 1):
        # Marble lions, sitting.
        k.box(P["white"], (2.6, 1.2, 1.7), (25.4, 0, s * 4.6))
        k.ball(P["white"], 0.75, (25.1, 2.2, s * 4.6), (1, 1.2, 0.8), 10, 7)
        k.ball(P["white"], 0.6, (25.8, 3.4, s * 4.6), (1, 1, 0.9), 10, 7)
        # The gallery behind.
        thai_roof(k, P, (-24, s * 13.5), 10, 4.0, 5.6, 4.0, 2, "orange", "orange", "gold", 0, 0.7)
        wall_hall(k, P, (-24, s * 13.5), 9, 2.4, 1.0, 5.4, 5, 0, False, "white", 1)
    return k.node("marble-temple", 5.0, 0.45, 8)


def suthat():
    # 1807: a tall white hall on two terraces set with little stone pagodas, a square cloister round. +x the front ( north ).
    k = Kit()
    P = T()
    w = P["white"]
    for a, b, y in ((29, 26, 0), (24, 21, 1.4)):
        k.box(w, (2 * a, 1.4, 2 * b), (0, y, 0))
        for ax, az in SIDES:
            F = facing(ax * a, az * b, ax, az)
            h = b if ax else a
            k.box(w, (2 * h, 0.9, 0.35), (0, y + 1.4, -0.2), F)
            if y == 0:
                for i in range(5):
                    s = mix(-h + 2, h - 2, i / 4)
                    k.turned(P["grey"], [(0.9, 1.4), (0.9, 2.2), (0.6, 2.4), (0.6, 3.2), (0.95, 3.4), (0.5, 3.7), (0.5, 4.3), (0.85, 4.5), (0.4, 4.8), (0.4, 5.4), (0.7, 5.6), (0.05, 7)], 8, F(s, 0, -1.6))
    wall_hall(k, P, (0, 0), 17, 11, 2.8, 17.6, 5, 0, 2.6, "white", 3, (23.5, 3, 2.0))
    thai_roof(k, P, (0, 0), 23.5, 15.4, 18.0, 14, 3, "orange", "green", "gold", 0, 2.0)
    for ax, az, half, far in ((1, 0, 45, 49), (-1, 0, 45, 49), (0, 1, 52, 42.5), (0, -1, 52, 42.5)):
        F = facing(ax * far, az * far, ax, az)
        for p, q in ((-half, -5), (5, half)) if ax else ((-half, half),):
            k.poly(w, F(p, 0, 3), F(q, 0, 3), F(q, 5, 3), F(p, 5, 3))
            for m, line in ((P["orange"], ((4, 4.9), (0, 8.4), (-4, 4.9))),):
                k.grid(m, [[F(p, y, d), F(q, y, d)] for d, y in line], angle=10)
            for d, y in ((4, 4.9), (-4, 4.9)):
                k.grid(P["green"], [[F(p, y + 0.04, d), F(q, y + 0.04, d)], [F(p, y + 0.75, d * 0.8), F(q, y + 0.75, d * 0.8)]])
            for s in (p, q):
                k.poly(P["gold"], F(s, 4.9, -3.8), F(s, 4.9, 3.8), F(s, 8.3, 0))
            n = round((q - p) / 4.5)
            for i in range(n + 1):
                k.box(w, (0.7, 5, 0.7), (mix(p, q, i / n), 0, -3), F)
            k.poly(P["dark"], F(p, 0, 2.8), F(q, 0, 2.8), F(q, 5, 2.8), F(p, 5, 2.8))
        if ax:
            thai_roof(k, P, (ax * far, 0), 7, 6.0, 7.4, 6.4, 2, "orange", "green", "gold", 0, 1.0)
            wall_hall(k, P, (ax * far, 0), 5, 4.2, 0, 7.2, 1, 0, False, "white", 1)
    return k.node("wat-suthat", 5.0, 0.45, 8)


def traimit():
    # The Golden Buddha's house: three white storeys of marble stairs, one gilded spire on a square roof of laps. +x the front.
    k = Kit()
    P = T()
    w = stone("marble", 0xE3E0D6, 0.6)
    P["white"] = w
    for i, (a, y0, y1) in enumerate(((17, 0, 6), (15, 6, 12), (12.6, 12, 18))):
        solid(k, w, -a, a, -a, a, y0, y1)
        for ax, az in SIDES:
            F = facing(ax * a, az * a, ax, az)
            k.box(w, (2 * a + 1.2, 0.6, 1.2), (0, y1 - 0.5, 0.2), F)
            k.box(w, (2 * a, 1.0, 0.3), (0, y1, 0), F)
            n = 7 - i
            for j in range(n):
                s = mix(-a, a, (j + 0.5) / n)
                k.box(P["gold"], (2.1, 3.9, 0.12), (s, y0 + 1.0, 0.03), F)
                k.box(P["dark"], (1.7, 3.5, 0.14), (s, y0 + 1.1, 0.05), F)
    F = facing(17, 0, 1, 0)
    for j in range(18):
        k.box(w, (9, 12 - j * 0.67, 0.75), (0, 0, 0.4 + j * 0.75), F)
    for s in (-1, 1):
        k.poly(w, F(s * 4.8, 0, 14), F(s * 4.8, 1.2, 14), F(s * 4.8, 13.4, 0), F(s * 4.8, 0, 0))
        k.pipe(P["gold"], [F(s * 4.8, 1.2, 14), F(s * 4.8, 13.4, 0)], 0.3, 6)
    for along in (0, 1):
        thai_roof(k, P, (0, 0), 14.6, 8.6, 18.2, 8.6, 3, "orange", "green", "gold", along, 1.4)
        wall_hall(k, P, (0, 0), 11, 6, 18, 19, 3, along, False, "white", 1, (14.6, 3, 1.4))
    spire(k, P, (0, 0), 5.4, 24.6, 22, 8)
    return k.node("golden-buddha-temple", 5.0, 0.45, 8)


# ------------------------------------------------------------------ palaces, monuments, the station

def ananta():
    # 1915: an Italian palace of white marble with a copper dome in the middle and six small ones round it. +x the front ( south ).
    k = Kit()
    m, trim, pane, green = stone("marble", 0xD9D2BE, 0.7), stone("ananta_trim", 0xCBC3AE, 0.75), glass(0x4A565C), mat("ananta_copper", 0x4C6152, 0.65, 0.1)

    def body(x0, x1, z0, z1, top, n=5.0):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            q = max(1, round(2 * h / n))
            w = 2 * h / q
            for i in range(q):
                s = -h + (i + 0.5) * w
                k.arch(m, F, s - w / 2, s + w / 2, 0, 8.4, s, w * 0.24, 5.4, 1.4, 0.7, 6, None, pane)
                k.arch(m, F, s - w / 2, s + w / 2, 9.2, top - 1, s, w * 0.24, 14, 10.4, 0.7, 6, (0.35, 0.2), pane)
            for i in range(q + 1):
                k.column(trim, F, mix(-h + 0.5, h - 0.5, i / q), 0.35, 9.2, top - 1.4, 0.42, 8)
            k.box(trim, (2 * h + 0.8, 0.8, 1.1), (0, 8.4, 0.2), F)
            k.cornice(trim, F, -h, h, [(0, top - 1.4), (0.9, top - 1.0), (0.9, top - 0.3), (0.1, top - 0.3), (0.1, top + 1.2), (-0.4, top + 1.2)], False)
        k.poly(trim, (x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1))

    def dome(x, z, y, r, lantern=1.0, drum=4.0):
        n = 12 if r < 8 else 16
        k.turned(m, [(r * 1.05, y), (r * 1.05, y + drum), (r * 1.14, y + drum + 0.3), (r * 1.14, y + drum + 0.9), (r, y + drum + 1.0)], 28, (x, 0, z), angle=20)
        for i in range(n):
            t = TAU * i / n
            k.box(pane, (r * 0.2, drum * 0.66, 0.14), (0, y + drum * 0.16, 0.05), facing(x + math.cos(t) * r * 1.045, z + math.sin(t) * r * 1.045, math.cos(t), math.sin(t)))
        k.turned(green, [(r * math.cos(i / 9 * math.pi / 2) + 0.02, y + drum + 1 + r * 1.06 * math.sin(i / 9 * math.pi / 2)) for i in range(10)], 28, (x, 0, z), angle=60)
        for i in range(12):
            t = TAU * i / 12
            k.pipe(green, [(x + math.cos(t) * r * 1.01 * math.cos(q), y + drum + 1 + r * 1.07 * math.sin(q), z + math.sin(t) * r * 1.01 * math.cos(q)) for q in (0, 0.4, 0.8, 1.2, 1.45)], r * 0.025, 4)
        Y = y + drum + 1 + r * 1.04
        q = r * 0.18 * lantern
        k.turned(m, [(q * 1.2, Y), (q, Y + 0.3), (q, Y + q * 2), (q * 1.25, Y + q * 2.1)], 10, (x, 0, z))
        k.turned(green, [(q * 1.2, Y + q * 2.1), (q * 0.8, Y + q * 2.9), (0.08, Y + q * 3.6), (0.03, Y + q * 5)], 10, (x, 0, z), angle=50)

    body(-14, 14, -51, 51, 19)
    body(-24, 24, -14, 14, 20)
    for s in (-1, 1):
        body(-19, 19, s * 40 - 9, s * 40 + 9, 19)
    # ( The long way is z here: six small domes on the ends and the arms. )
    k.box(m, (22, 4, 22), (0, 20, 0))
    dome(0, 0, 24, 8.8, 1.5, 9)
    for x, z in ((-16, 0), (17, 0)):
        dome(x, z, 20, 4.4, 1.0, 1.6)
    for s in (-1, 1):
        dome(0, s * 24, 19, 3.6, 1.0, 1.6)
        dome(0, s * 41, 19, 5.4, 1.4, 1.8)
    F = facing(24, 0, 1, 0)
    # The front: paired columns, and a round-headed gable over them.
    k.box(m, (21, 1.4, 5), (0, 0, 2.5), F)
    for i in (-9, -7.4, -3.4, 3.4, 7.4, 9):
        k.column(trim, F, i, 3.6, 1.4, 16, 0.75, 10)
    k.box(m, (21, 2.2, 5), (0, 16, 2.5), F)
    fan = [(math.cos(math.pi * j / 14) * 8.6, 18.2 + math.sin(math.pi * j / 14) * 6.4) for j in range(15)]
    k.poly(trim, *[F(x, y, 4.2) for x, y in fan])
    k.grid(m, [[F(x * q, 18.2 + (y - 18.2) * q, d) for x, y in fan] for q, d in ((1, 4.2), (1, 5), (1.12, 5), (1.12, -10))], angle=30)
    for j in range(4):
        k.box(m, (23 + j, 1.4 - j * 0.35, 0.6), (0, 0, 5 + j * 0.6), F)
    return k.node("ananta-samakhom", 6.0, 0.45, 8)


def democracy():
    # 1940: four concrete wings 24 m high round a turret that carries the constitution in gold on two bowls.
    k = Kit()
    m, P = stone("demo", 0xE2DAC6), T()
    k.turned(m, [(20, 0), (20, 0.5), (18.8, 0.5), (18.8, 1.0), (17.6, 1.0), (17.6, 1.5), (0.1, 1.5)], 48)
    for i in range(4):
        t = TAU * (i + 0.5) / 4
        F = facing(math.cos(t) * 12.4, math.sin(t) * 12.4, math.cos(t), math.sin(t))
        # Each wing: tall, thin, its outer edge curving in to the top like a blade.
        prof = [(3.6, 1.5), (3.6, 9), (3.3, 12.5), (2.6, 16), (1.5, 19.6), (-0.1, 22.8), (-1.9, 25), (-2.3, 24.6), (-2.4, 1.5)]
        for s in (-0.85, 0.85):
            k.poly(m, *[F(s, y, d) for d, y in prof])
        k.grid(m, [[F(s, y, d) for d, y in prof] for s in (-0.85, 0.85)], True, 30)
        for q in (0.5, 1.5, 2.3):
            k.box(P["grey"], (1.84, 11 - q * 1.6, 0.16), (0, 4, q), F)
        k.box(m, (7.2, 3.0, 1.2), (0, 1.5, -3.2), F)
        k.box(P["grey"], (6.0, 1.8, 0.2), (0, 2.1, -2.5), F)
    k.turned(m, [(5.4, 1.5), (5.4, 2.6), (3.6, 2.8), (3.4, 6.2), (3.9, 6.4), (3.9, 6.9), (1.3, 7.0)], 6, angle=10)
    for i in range(6):
        t = TAU * (i + 0.5) / 6
        k.box(P["red"], (1.6, 2.6, 0.12), (0, 3.2, 0.04), facing(math.cos(t) * 3.02, math.sin(t) * 3.02, math.cos(t), math.sin(t)))
    k.turned(P["gold"], [(0.5, 7), (1.7, 7.6), (1.8, 7.9), (0.4, 8.0), (0.4, 8.4), (1.2, 8.9), (1.3, 9.1), (0.1, 9.2)], 16)
    k.box(P["gold"], (1.7, 0.4, 0.8), (0, 9.1, 0))
    return k.node("democracy-monument", 4.0, 0.42, 12)


def victory():
    # 1941: five bayonets clasped together into one white obelisk, 50 m high; five bronze figures round its foot.
    k = Kit()
    m, base_, bronze = stone("victory", 0xDAD6CA), stone("victory_base", 0xB9B4A6), metal("bronze", 0x5A4B34, 0.5, 0.6)
    k.turned(base_, [(17, 0), (17, 0.8), (15.6, 0.8), (15.6, 1.6), (11, 1.6)], 40)
    k.turned(m, [(11, 1.6), (11, 6), (11.5, 6.2), (11.5, 7), (0.1, 7)], 10, turn=TAU / 20, angle=10)
    for i in range(5):
        t = TAU * i / 5
        u, v = math.cos(t), math.sin(t)
        rows = []
        for r, w, d, y in ((3.6, 2.5, 2.2, 7), (3.0, 2.2, 1.8, 22), (2.0, 1.6, 1.3, 38), (1.2, 1.0, 0.9, 45), (0.2, 0.1, 0.1, 50)):
            c = (u * r * 0.7, v * r * 0.7)
            rows.append([(c[0] + u * d, y, c[1] + v * d), (c[0] - v * w * 0.6, y, c[1] + u * w * 0.6), (c[0] - u * d, y, c[1] - v * d), (c[0] + v * w * 0.6, y, c[1] - u * w * 0.6)])
        k.grid(m, rows, True, 10)
        F = facing(u * 9.6, v * 9.6, u, v)
        # A figure, twice as large as life, striding out.
        for s in (-1, 1):
            k.pipe(bronze, [F(s * 0.5, 7, s * 0.5), F(s * 0.3, 8.8, s * 0.2), F(s * 0.25, 9.8, 0)], 0.36, 6)
            k.pipe(bronze, [F(s * 0.55, 11.8, 0), F(s * 1.1, 10.9, 0.5), F(s * 0.7, 11.2, 1.3)], 0.22, 5)
        k.box(bronze, (1.3, 2.3, 0.8), (0, 9.7, 0), F, 1.1)
        k.ball(bronze, 0.42, F(0, 12.7, 0.1), (1, 1.15, 1), 8, 6)
        k.pipe(bronze, [F(-0.9, 10.2, 1.3), F(1.0, 13.0, 1.5)], 0.1, 4)
    return k.node("victory-monument", 5.0, 0.42, 10)


def hua_lamphong():
    # 1916: the old terminus: one great half-round hall, its front a fan of coloured glass over a white colonnade, a clock at its heart. +x the front.
    k = Kit()
    m, trim, pane, tile, iron = stone("hua", 0xE4DCC6), stone("thai_white", 0xECE8DE, 0.85), glass(0x7FA0A8), mat("hua_roof", 0x8A8F8C, 0.6, 0.15), mat("hua_iron", 0x4B5557, 0.6, 0.3)
    R, X = 25, 62
    arc = [(R * math.cos(math.pi * i / 24), 3 + R * 0.92 * math.sin(math.pi * i / 24)) for i in range(25)]
    # The train shed's barrel, back from the front.
    k.grid(tile, [[(x, y, z) for z, y in arc] for x in (X - 12, X - 74, X - 136)], angle=60)
    for i in range(12):
        k.pipe(iron, [(X - 12 - i * 11.2, y + 0.15, z) for z, y in arc], 0.28, 4, caps=False)
    k.poly(pane, *[(X - 136, y, z) for z, y in arc])
    for s in (-1, 1):
        k.poly(m, (X - 12, 0, s * R), (X - 136, 0, s * R), (X - 136, 3.2, s * R), (X - 12, 3.2, s * R))
        # The long low wings beside it.
        block(k, m, pane, oblong(X - 120, X - 4, min(s * 26, s * 40), max(s * 26, s * 40)), 0, 9, 5, 4.5, (0.24, 0.2), 0.5)
    # The front arch.
    for d, r, mm in ((0, 1.0, trim), (-12, 1.0, trim)):
        F = facing(X + d, 0, 1, 0)
        k.grid(mm, [[F(z * q, 3 + (y - 3) * q, 0.0) for z, y in arc] for q in (1.06, 0.88)], angle=20)
    F = facing(X, 0, 1, 0)
    k.grid(trim, [[F(z * 1.06, 3 + (y - 3) * 1.06, d) for z, y in arc] for d in (0, -12)], angle=60)
    k.grid(trim, [[F(z * 0.88, 3 + (y - 3) * 0.88, d) for z, y in arc] for d in (0, -2)], angle=60)
    k.poly(pane, *[F(z * 0.88, 3 + (y - 3) * 0.88, -1.4) for z, y in arc])
    for i in range(1, 24, 2):
        z, y = arc[i]
        k.pipe(trim, [F(z * 0.2, 3 + (y - 3) * 0.2, -1.2), F(z * 0.88, 3 + (y - 3) * 0.88, -1.2)], 0.18, 4)
    for q in (0.4, 0.64):
        k.pipe(trim, [F(z * q, 3 + (y - 3) * q, -1.2) for z, y in arc], 0.18, 4)
    D = [(math.cos(TAU * i / 24), math.sin(TAU * i / 24)) for i in range(24)]
    k.poly(trim, *[F(c * 2.6, 14 + s * 2.6, -0.7) for c, s in D])
    k.poly(stone("clock", 0xF1EFE6, 0.5), *[F(c * 2.1, 14 + s * 2.1, -0.6) for c, s in D])
    for t, r in ((1.9, 1.7), (0.5, 1.2)):
        k.pipe(iron, [F(0, 14, -0.5), F(math.cos(t) * r, 14 + math.sin(t) * r, -0.5)], 0.12, 4)
    # The colonnade along the street.
    for i in range(22):
        k.column(trim, F, mix(-32, 32, i / 21), 7, 0.6, 6.0, 0.42, 8)
    k.box(trim, (67, 1.6, 8.4), (0, 6, 3.8), F)
    k.box(m, (67, 6, 0.6), (0, 0, 0.2), F)
    for i in range(15):
        k.box(pane, (2.6, 4, 0.2), (mix(-30, 30, i / 14), 0.6, 0.6), F)
    k.box(trim, (66, 0.6, 9), (0, 0, 4.2), F)
    n = 34
    for i in range(n):
        k.box(trim, (0.35, 0.9, 0.35), (mix(-33, 33, i / (n - 1)), 7.6, 7.6), F)
    k.box(trim, (67, 0.22, 0.5), (0, 8.4, 7.6), F)
    for s in (-1, 1):
        k.box(m, (9, 13, 10), (s * 32, 0, -4), F)
        k.box(trim, (10, 0.8, 11), (s * 32, 12.6, -4), F)
        k.poly(trim, F(s * 32 - 5, 13.4, 1.4), F(s * 32 + 5, 13.4, 1.4), F(s * 32, 16.4, 1.4))
        k.grid(tile, [[F(s * 32 - 5, 13.4, d), F(s * 32, 16.4, d), F(s * 32 + 5, 13.4, d)] for d in (1.4, -9.4)], angle=10)
        k.box(pane, (3, 6, 0.2), (s * 32, 5, 1.1), F)
    return k.node("hua-lamphong-station", 6.0, 0.45, 8)


def chinatown_gate():
    # 1999: a Chinese arch over the end of Yaowarat Road's roundabout: red posts, three roofs of gold tile. +x is the way through.
    k = Kit()
    red, gold, tile, green, m = mat("cn_red", 0x8F2A20, 0.7), mat("cn_gold", 0xD2A23C, 0.35, 0.7), mat("cn_tile_yellow", 0xD69A28, 0.42, 0.12), mat("cn_green", 0x2F6A62, 0.7), stone("marble", 0xE3E0D6, 0.8)
    from tokyo import skirt
    k.box(m, (8, 0.9, 25), (0, 0, 0))
    for z in (-10, -4.6, 4.6, 10):
        for x in (-1.9, 1.9):
            k.turned(m, [(1.0, 0.9), (1.0, 1.5), (0.7, 1.7)], 12, (x, 0, z))
            k.turned(red, [(0.55, 1.6), (0.5, 11.5 if abs(z) < 5 else 8.6)], 12, (x, 0, z))
            k.turned(gold, [(0.6, 7.0), (0.6, 7.5)], 12, (x, 0, z))
    for z0, z1, y in ((-4.6, 4.6, 9.4), (4.6, 10, 6.6), (-10, -4.6, 6.6)):
        c, h = (z0 + z1) / 2, (z1 - z0) / 2
        for q, mm, t in ((0, green, 0.9), (1.2, red, 1.1), (2.4, green, 0.6)):
            k.box(mm, (4.4, t, 2 * h), (0, y + q, c))
        for x in (-1, 1):
            k.box(gold, (0.1, 0.8, h * 1.3), (x * 2.24, y + 1.35, c))
        skirt(k, tile, red, 4.4, h + (1.8 if h > 4 else 1.2), 0.3, h - 0.8, y + 3.2, y + 5.6, (0, c), 0.9, 0.9, 5, 1.4, 0.35)
        k.box(tile, (0.5, 0.6, 2 * h - 1.4), (0, y + 5.5, c))
    k.box(red, (3.4, 2.2, 6.4), (0, 14.6, 0))
    for x in (-1, 1):
        k.box(gold, (0.1, 1.5, 5), (x * 1.75, 14.9, 0))
    skirt(k, tile, red, 3.9, 5.4, 0.3, 2.6, 16.8, 19.4, (0, 0), 1.0, 0.9, 5, 1.4, 0.35)
    k.box(tile, (0.5, 0.7, 5.4), (0, 19.3, 0))
    for s in (-1, 1):
        k.pipe(gold, [(0, 19.8, s * 0.7), (0, 20.8, s * 1.4), (0, 20.4, s * 2.2), (0, 21.3, s * 2.9)], 0.2, 5, 0.06)
    k.ball(gold, 0.45, (0, 20.7, 0), (1, 1, 1), 10, 7)
    return k.node("bangkok-chinatown-gate", 4.0, 0.42, 12)


# ------------------------------------------------------------------ towers

def mahanakhon():
    # 2016: a glass square 314 m high with a ribbon of pixels bitten out of it, winding once round from the street to the roof.
    k = Kit()
    skin, line, floor_, dark = glass(0x71868F), metal("maha_line", 0xB9C2C6, 0.4, 0.4), stone("maha_floor", 0xD9DAD6, 0.6), glass(0x3E4C54)
    a, c, H, step = 19.5, 3.9, 314, 5.2
    n = 10
    rnd = random.Random(11)
    # ( Which cells are gone, by storey: a band that climbs round the corner. )
    peri = []
    for i in range(n):
        peri.append((n - 1, i))
    for i in range(n - 2, -1, -1):
        peri.append((i, n - 1))
    for i in range(n - 2, -1, -1):
        peri.append((0, i))
    for i in range(1, n - 1):
        peri.append((i, 0))
    N = len(peri)
    levels = int(H / step)
    gone = []
    for q in range(levels):
        t = q / levels
        mid, wide = (t * 1.15 - 0.05) * N, 3.2 + 3.4 * math.sin(math.pi * min(1, max(0, t))) + (3 if t > 0.9 or t < 0.1 else 0)
        g = set()
        for i, p in enumerate(peri):
            d = abs((i - mid + N / 2) % N - N / 2)
            if d < wide * (0.8 + 0.4 * rnd.random()):
                g.add(p)
                if d < wide * 0.45:
                    for x, z in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        if 0 <= p[0] + x < n and 0 <= p[1] + z < n and rnd.random() < 0.7:
                            g.add((p[0] + x, p[1] + z))
        gone.append(g)
    here = lambda q, x, z: 0 <= q < levels and 0 <= x < n and 0 <= z < n and (x, z) not in gone[q]  # noqa: E731
    X = lambda i: -a + i * c  # noqa: E731
    for q in range(levels):
        y0, y1 = q * step, (q + 1) * step
        for ax, az in SIDES:
            for depth in range(n):
                run = None
                for j in range(n + 1):
                    cell = None
                    if j < n:
                        x, z = (depth, j) if ax else (j, depth)
                        cell = here(q, x, z) and not here(q, x + ax, z + az)
                    if cell and run is None:
                        run = j
                    if not cell and run is not None:
                        e = X(depth + (1 if (ax or az) > 0 else 0))
                        s0, s1 = X(run), X(j)
                        deep = depth not in (0, n - 1) or not ((depth == n - 1) == ((ax or az) > 0))
                        P = (lambda s, y, e=e: (e, y, s)) if ax else (lambda s, y, e=e: (s, y, e))
                        k.poly(dark if deep else skin, P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1))
                        o = 0.08 * (ax or az)
                        R = (lambda s, y, e=e + o: (e, y, s)) if ax else (lambda s, y, e=e + o: (s, y, e))
                        k.poly(line, R(s0, y0), R(s1, y0), R(s1, y0 + 0.55), R(s0, y0 + 0.55))
                        run = None
        for x in range(n):
            run = None
            for z in range(n + 1):
                cell = z < n and here(q, x, z) and not here(q + 1, x, z)
                if cell and run is None:
                    run = z
                if not cell and run is not None:
                    k.poly(floor_, (X(x), y1, X(run)), (X(x + 1), y1, X(run)), (X(x + 1), y1, X(z)), (X(x), y1, X(z)))
                    run = None
            run = None
            for z in range(n + 1):
                cell = z < n and here(q, x, z) and q > 0 and not here(q - 1, x, z)
                if cell and run is None:
                    run = z
                if not cell and run is not None:
                    k.poly(floor_, (X(x), y0, X(run)), (X(x), y0, X(z)), (X(x + 1), y0, X(z)), (X(x + 1), y0, X(run)))
                    run = None
    block(k, stone("maha_base", 0xB9B8B2, 0.7), dark, oblong(-33, -21, -40, 30), 0, 28, 5, 5, (0.08, 0.1), 0.4)
    return k.node("mahanakhon", 18.0, 0.5, 6)


def baiyoke():
    # 1997: 304 m of pale concrete with a gold-glass crown: a broad slab of flats, set-backs, a round turning deck and a mast.
    k = Kit()
    m, pane, gold, trim = stone("baiyoke", 0xD8C9A8), glass(0x54616A), mat("baiyoke_gold", 0xB98A3A, 0.25, 0.5), stone("baiyoke_trim", 0xB59A6E)
    plan = lambda a, b, c: [(a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c), (-a + c, -b), (a - c, -b)]  # noqa: E731
    block(k, m, pane, plan(44, 27, 4), 0, 62, 5.2, 4.4, (0.22, 0.26), 0.7)
    block(k, m, pane, plan(26, 19, 6), 62, 222, 5.4, 5, (0.24, 0.28), 0.8, None, 0)
    for s in (-1, 1):
        for x in (-15, -5, 5, 15):
            k.box(trim, (2.2, 160, 1.6), (x, 62, s * 19.2))
    for a, b, y0, y1 in ((24, 17.5, 222, 236), (20, 15.5, 236, 247)):
        block(k, trim, gold, plan(a, b, 5), y0, y1, 3.6, 5, (0.12, 0.14), 0.4)
    k.turned(m, [(13, 247), (13, 256), (17.4, 259), (17.4, 260.5)], 36)
    k.turned(gold, [(17.0, 260.5), (17.0, 266), (15.2, 267)], 36)
    k.turned(m, [(17.6, 266), (17.6, 267.4), (11, 268.6), (11, 275), (8, 276.5), (7.4, 284), (3.0, 286), (2.4, 292)], 28, angle=20)
    k.pipe(trim, [(0, 290, 0), (0, 304, 0)], 0.8, 6, 0.2)
    return k.node("baiyoke-tower", 16.0, 0.5, 6)


def state_tower():
    # 2001: 247 m, a white tower in a neo-classical coat, columns down its curved front of balconies, a gilded dome on top.
    k = Kit()
    m, trim, pane, gold = stone("state", 0xE2DBC9), stone("state_trim", 0xF0EBDF), glass(0x4E5A62), mat("cn_gold", 0xD2A23C, 0.32, 0.75)
    cx, cz = -34, -10
    # The block behind, and its long wing.
    block(k, m, pane, oblong(-26, 62, -18, 24), 0, 24, 5, 5, (0.2, 0.22), 0.6)
    block(k, m, pane, oblong(-30, 30, -12, 18), 24, 178, 5, 5.5, (0.3, 0.3), 1.0)
    block(k, m, pane, oblong(-30, 6, -12, 18), 178, 206, 5, 5.5, (0.3, 0.3), 1.0)
    # The round tower: balconies between giant columns.
    R = 21
    k.turned(pane, [(R - 1.6, 0), (R - 1.6, 206)], 40, (cx, 0, cz))
    for i in range(37):
        y = 14 + i * 5.2
        k.turned(m, [(R - 1.8, y), (R, y), (R, y + 1.7), (R - 0.3, y + 1.7), (R - 0.3, y + 0.5), (R - 1.8, y + 0.5)], 40, (cx, 0, cz), angle=20)
    for i in range(16):
        t = TAU * i / 16
        k.pipe(trim, [(cx + math.cos(t) * (R + 0.2), 0, cz + math.sin(t) * (R + 0.2)), (cx + math.cos(t) * (R + 0.2), 204, cz + math.sin(t) * (R + 0.2))], 0.95, 6)
    k.turned(trim, [(R + 0.2, 0), (R + 2.4, 0.5), (R + 2.4, 13), (R + 0.4, 14)], 40, (cx, 0, cz))
    k.turned(trim, [(R, 203), (R + 2.4, 205), (R + 2.4, 208), (R, 208.4), (0.1, 208.6)], 40, (cx, 0, cz), angle=20)
    k.turned(pane, [(13.4, 208.6), (13.4, 222)], 30, (cx, 0, cz))
    for i in range(12):
        t = TAU * i / 12
        k.column(trim, facing(cx + math.cos(t) * 14.6, cz + math.sin(t) * 14.6, math.cos(t), math.sin(t)), 0, 0, 208.6, 222, 0.9, 8)
    k.turned(trim, [(13, 222), (16.6, 222.6), (16.6, 224.6), (13.4, 225)], 30, (cx, 0, cz), angle=20)
    k.turned(gold, [(13.4 * math.cos(i / 9 * math.pi / 2) + 0.02, 225 + 13.6 * math.sin(i / 9 * math.pi / 2)) for i in range(10)], 30, (cx, 0, cz), angle=60)
    k.turned(trim, [(2.2, 238), (2.2, 241), (2.7, 241.3), (0.2, 247)], 10, (cx, 0, cz))
    return k.node("state-tower", 16.0, 0.5, 6)


NAMES = {"chakri": "chakri-maha-prasat", "phra_kaew": "wat-phra-kaew", "fort": "phra-sumen-fort", "benchamabophit": "marble-temple", "suthat": "wat-suthat", "traimit": "golden-buddha-temple", "ananta": "ananta-samakhom",
         "democracy": "democracy-monument", "victory": "victory-monument", "hua_lamphong": "hua-lamphong-station", "chinatown_gate": "bangkok-chinatown-gate", "baiyoke": "baiyoke-tower"}
BUILD = {NAMES.get(f.__name__, f.__name__.replace("_", "-")): f for f in (wat_arun, chakri, phra_kaew, loha_prasat, fort, giant_swing, golden_mount, benchamabophit, suthat, traimit, ananta, democracy, victory, hua_lamphong, chinatown_gate, mahanakhon, baiyoke, state_tower)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
