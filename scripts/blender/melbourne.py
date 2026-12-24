"""Melbourne's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=melbourne bl/bin/python scripts/blender/melbourne.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Frame, Kit, SIDES, cupola, disc, drum, facing, flagpole, front, glass, hipped, ledge, make, mass, mix, portico, rail, statue, tone, words  # noqa: E402
from paris import pinnacle, rose  # noqa: E402
from towers import banded, ccw, dome, fins, oval, prism, rounded, walls  # noqa: E402


def lancet(k, m, F, s, half, y0, spring, y1, s0, s1, foot, deep=0.5, back=None, hood=(0.2, 0.15), rise=1.5):
    k.arch(m, F, s0, s1, y0, y1, s, half, spring, foot, deep, 8, hood, back, False, None, rise)


def clock(k, F, s, y, r, d=0.1):
    k.poly(tone("clk_face", 0xF6F2E4, 0.6), *disc(F, r, d + 0.1, s, y, 18))
    k.grid(tone("clk_rim", 0x3A3A36, 0.6), [disc(F, q, d + e, s, y, 18) for q, e in ((r * 1.14, 0), (r * 1.14, 0.22), (r * 0.96, 0.22))], True, 25)
    for a, q in ((1.1, 0.8), (2.4, 0.55)):
        k.pipe(tone("clk_rim", 0x3A3A36, 0.6), [F(s, y, d + 0.18), F(s + math.cos(a) * r * q, y + math.sin(a) * r * q, d + 0.18)], r * 0.05, 4)


def at_corner(a, b):
    """The wall from a to b ( x, z ), facing out to the right hand of one who stands on it looking out from a: its frame and half its length."""
    w = math.dist(a, b)
    t = ((b[0] - a[0]) / w, (b[1] - a[1]) / w)
    return Frame(((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), t, (t[1], -t[0])), w / 2


def flinders_street_station():
    # 1910: a wing of ochre stucco and red brick 290 m long down Flinders Street, a clock tower on it, and at the corner a great arch under a copper dome.
    k = Kit()
    ochre, trim, brick = tone("fs_ochre", 0xD8A344), tone("fs_trim", 0xEBCB84), tone("fs_brick", 0xA9563A)
    pane, copper, slate, stone = glass(0x3B4147), tone("fs_copper", 0x7F8B6E, 0.7, 0.1), tone("fs_slate", 0x6B6A66), tone("fs_stone", 0xB79A6A)
    X0, X1 = -4.0, 11.0
    # The wing: shops, two floors over them in bays between flat columns.
    bays = [(-160, -118, 0), (-118, -108, 1), (-108, -82, 0), (-60, -14, 0), (-14, -2, 1), (-2, 44, 0), (44, 56, 1), (56, 98, 0), (98, 110, 1), (110, 133, 0)]
    for z0, z1, high in bays:
        o = 0.9 if high else 0.0
        c, h = (z0 + z1) / 2, (z1 - z0) / 2
        F, B = facing(X1 + o, c, 1, 0), facing(X0, c, -1, 0)
        rows = [(0, 5.4, "door"), (5.4, 10.6, "arch"), (10.6, 15.2, "sq")]
        front(k, brick if high else ochre, trim, pane, F, -h, h, rows, 4.2 if not high else 4.6, 0.6, 0.6, (5.4, 15.2, 0.42))
        front(k, ochre, trim, pane, B, -h, h, [(0, 5.4, "blank"), (5.4, 10.6, "sq"), (10.6, 15.2, "sq")], 6, 0.5, 0.4, None, False)
        ledge(k, trim, F, -h - o, h + o, 15.0, 0.9, 1.2)
        k.box(ochre, (2 * h, 1.3, 0.5), (0, 15.9, -0.2), F)
        k.poly(slate, (X0, 15.4, z0), (X1 + o, 15.4, z0), (X1 + o, 15.4, z1), (X0, 15.4, z1))
        if high:
            # A gabled bay with a half-round window in it.
            for e in (-1, 1):
                H = facing((X0 + X1 + o) / 2, c + e * h, 0, e)
                k.poly(brick, H(-(X1 + o - X0) / 2, 15.2), H((X1 + o - X0) / 2, 15.2), H((X1 + o - X0) / 2, 20.5), H(-(X1 + o - X0) / 2, 20.5))
                k.poly(brick, (X1, 0, c + e * h), (X1 + o, 0, c + e * h), (X1 + o, 15.2, c + e * h), (X1, 15.2, c + e * h))
            k.arch(brick, F, -h, h, 15.9, 21, 0, h * 0.5, 17.2, 16.6, 0.6, 10, (0.5, 0.3), pane)
            k.poly(brick, F(-h, 21), F(h, 21), F(h * 0.45, 24), F(-h * 0.45, 24))
            k.box(trim, (2 * h + 0.8, 0.5, 0.9), (0, 20.8, 0.1), F)
            k.box(trim, (h * 0.95, 0.5, 0.9), (0, 23.9, 0.1), F)
            hipped(k, copper, (X0, X1 + o - 0.4, z0, z1), 20.5, 24.6)
            for e in (-1, 1):
                k.box(trim, (1.0, 8.6, 0.6), (e * (h - 0.5), 15.2, 0.1), F)
                k.ball(trim, 0.6, F(e * (h - 0.5), 24.2, 0.1), segs=8, rings=5)
    # The clock tower at the end of Elizabeth Street.
    mass(k, brick, trim, pane, (-4, 12, -82, -60), [(0, 5.4, "door"), (5.4, 10.6, "arch"), (10.6, 16.6, "arch")], 5.5, 0.5, 0.6, slate, 1.4)
    for i, (ax, az) in enumerate(SIDES):
        F = facing(6.4 + ax * 4.4, -71 + az * 4.4, ax, az)
        front(k, ochre, trim, pane, F, -4.4, 4.4, [(16.6, 24, "arch")], 8.8, 0.3, 0.5, (16.6, 24, 0.6))
        k.poly(ochre, F(-4.4, 24), F(4.4, 24), F(4.4, 31), F(-4.4, 31))
        clock(k, F, 0, 27.6, 2.3)
        k.arch(trim, F, -4.4, 4.4, 31, 36.4, 0, 1.5, 33.6, 31.8, 0.8, 8, (0.3, 0.2), tone("shade", 0x3E3630))
        ledge(k, trim, F, -5.2, 5.2, 24, 0.7, 0.9)
        ledge(k, trim, F, -5.2, 5.2, 30.8, 0.7, 0.9)
        ledge(k, trim, F, -5.2, 5.2, 36.2, 0.8, 1.1)
        for e in (-1, 1):
            k.box(trim, (1.0, 7.0, 0.5), (e * 3.9, 24, 0.1), F)
    cupola(k, copper, (6.4, -71), 4.5, 37, 4.2, 8, copper, 4.2, copper, 16)
    # The corner: its great arch, towers either side of it, the dome behind.
    F, w = at_corner((12.0, 134.0), (-9.6, 159.6))
    F.n = (-F.n[0], -F.n[1]) if F.n[0] < 0 else F.n
    k.arch(ochre, F, -w + 5.4, w - 5.4, 0, 17.6, 0, 9.0, 6.4, 0, 3.4, 20, (1.5, 0.7), None)
    k.arch(brick, F, -10.6, 10.6, 0, 0.1, 0, 9.0, 0.05, 0, 0.1, 4)
    # Its glass, barred like a fan, a row of clocks across it, and the steps up to the doors.
    k.poly(pane, *[F(9.0 * math.cos(math.pi * i / 20), 6.4 + 9.0 * math.sin(math.pi * i / 20), -3.0) for i in range(21)])
    for i in range(1, 12):
        a = math.pi * i / 12
        k.pipe(trim, [F(math.cos(a) * 2.6, 6.4 + math.sin(a) * 2.6, -2.9), F(math.cos(a) * 9, 6.4 + math.sin(a) * 9, -2.9)], 0.14, 4)
    for q in (2.6, 6.0):
        k.pipe(trim, [F(math.cos(math.pi * i / 16) * q, 6.4 + math.sin(math.pi * i / 16) * q, -2.88) for i in range(17)], 0.14, 4)
    k.box(brick, (18, 1.9, 0.5), (0, 4.7, -2.7), F)
    for i in range(9):
        clock(k, F, (i - 4) * 1.75, 5.65, 0.62, -2.45)
    k.poly(tone("shade", 0x3E3630), F(-9, 0, -5.5), F(9, 0, -5.5), F(9, 4.8, -5.5), F(-9, 4.8, -5.5))
    for i in range(6):
        k.box(stone, (22 - i * 0.6, 0.16 * (6 - i), 0.42), (0, 0, 0.3 + i * 0.42), F)
    k.box(ochre, (2 * w - 10.8, 1.0, 1.2), (0, 17.6, 0.1), F)
    ledge(k, trim, F, -w + 5, w - 5, 17.4, 0.8, 1.2)
    ledge(k, trim, F, -w + 5, w - 5, 4.4, 0.4, 0.3) if False else None
    for e in (-1, 1):
        # (Bands of brick on the piers beside the arch.)
        for j in range(8):
            k.box(brick, (1.7, 0.9, 0.24), (e * (w - 6.3), 0.8 + j * 1.95, 0.04), F)
        o = F(e * (w - 2.7), 0, -2.7)
        for q, m in ((F, ochre), (Frame(F(e * w, 0, -2.7), (F.n[0], F.n[1]), (F.t[0] * e, F.t[1] * e)), ochre)):
            front(k, m, trim, pane, q, -2.7, 2.7, [(0, 5.4, "door"), (5.4, 11.4, "arch"), (11.4, 17.6, "arch"), (17.6, 22.6, "arch")], 5.4, 0.42, 0.5, (0, 22.6, 0.5))
        k.turned(trim, [(4.2, 22.4), (4.7, 22.8), (4.7, 23.4), (3.6, 23.6)], 4, (o[0], 0, o[2]), turn=math.atan2(F.t[1], F.t[0]) + TAU / 8, angle=20)
        cupola(k, copper, (o[0], o[2]), 3.1, 23.5, 3.2, 8, copper, 3.4, copper, 16)
        k.poly(ochre, *[F(s, y, -5.4) for s, y in ((e * w, 17), (e * (w - 5.4), 17), (e * (w - 5.4), 22.6), (e * w, 22.6))])
    # The gable over the arch, then the drum and its dome.
    k.arch(ochre, F, -8, 8, 18.6, 23.4, 0, 3.0, 20.0, 19.4, 0.6, 10, (0.5, 0.3), pane)
    k.poly(ochre, F(-8, 23.4), F(8, 23.4), F(3, 26), F(-3, 26))
    k.box(trim, (17, 0.6, 1.0), (0, 23.1, 0.1), F)
    k.box(trim, (6.6, 0.6, 1.0), (0, 25.8, 0.1), F)
    c = F(0, 0, -13.0)
    at = (c[0], c[2])
    k.turned(ochre, [(14.5, 0), (14.5, 18.6), (12.2, 19.2)], 8, (c[0], 0, c[2]), turn=math.atan2(F.n[1], F.n[0]) + TAU / 16, angle=15)
    drum(k, ochre, trim, pane, at, 10.4, 19, 27.6, 16)
    cupola(k, copper, at, 10.6, 28, 11.5, 16, copper, 7.0, copper, 32)
    flagpole(k, (at[0], 46, at[1]), 5, (0x20398A, 0x20398A), w=2.6, t=1.5)
    # The hall over the platforms behind.
    k.box(tone("fs_hall", 0xD9D4C8), (80, 6.8, 58), (-57, 0, 128))
    for z, e in ((157.2, 1), (98.8, -1)):
        H = facing(-57, z, 0, e)
        k.facade(tone("fs_steel", 0x5A6068, 0.5, 0.2), pane, H, -40, 40, 0.3, 5.4, 26, 1, (0.06, 0.08), 0.15)
        k.box(tone("fs_white", 0xEFEDE6), (84, 0.6, 4.5), (0, 5.6, 1.6), H)
    return k.node("flinders-street-station", 7.0, 0.45, 10)


def gothic(k, stone, trim, roof, lit, nave, aisle, x0, x1, eave, ridge, low, transept, crossing, west, apse=False):
    """A cathedral, x toward its west front. nave, aisle: half widths; transept ( x0, x1, half length );
    crossing ( half width, wall top, spire top ); west ( half width, middle z, wall top, spire top )."""
    n = round((x1 - x0) / 6.4)
    for e in (-1, 1):
        F, G = facing(0, e * aisle, 0, e), facing(0, e * nave, 0, e)
        for i in range(n):
            a, b = mix(x0, x1, i / n), mix(x0, x1, (i + 1) / n)
            s0, s1 = (a, b) if e < 0 else (-b, -a)
            m = (s0 + s1) / 2
            hidden = transept[0] - 1 < (a + b) / 2 < transept[1] + 1
            if not hidden:
                lancet(k, stone, F, m, 1.25, 0, low * 0.55, low, s0, s1, low * 0.24, 0.6, lit)
            lancet(k, stone, G, m, 1.2, low, mix(low, eave, 0.6), eave, s0, s1, mix(low, eave, 0.28), 0.5, lit)
            k.box(trim, (1.1, low + 1, 1.8), (s0, 0, 0.7), F, 0.75)
            pinnacle(k, trim, F, s0, low + 0.6, 0.7, 1.1, 4)
        ends = (-x1, -x0) if e > 0 else (x0, x1)
        k.poly(roof, (x0, low, e * aisle), (x1, low, e * aisle), (x1, low + 3.2, e * nave), (x0, low + 3.2, e * nave))
        k.poly(roof, (x0, eave, e * (nave + 0.5)), (x1, eave, e * (nave + 0.5)), (x1, ridge, 0), (x0, ridge, 0))
        rail(k, trim, F, *ends, low, 1.1, 0.15, 1.2)
        ledge(k, trim, G, *ends, eave - 0.4, 0.6, 0.6)
        # The transept.
        t0, t1, far = transept
        c, h = (t0 + t1) / 2, (t1 - t0) / 2
        T = facing(c, e * far, 0, e)
        lancet(k, stone, T, 0, h * 0.42, 0, eave * 0.62, eave, -h, h, eave * 0.3, 0.8, lit)
        k.poly(stone, T(-h, eave), T(h, eave), T(0, ridge))
        for s in (-1, 1):
            H = facing(c + s * h, e * (far + aisle) / 2, s, 0)
            q = (far - aisle) / 2 + 2
            k.poly(stone, H(-q, 0), H(q, 0), H(q, eave), H(-q, eave))
            k.box(trim, (1.7, eave + 2, 1.7), (s * h, 0, -0.4), T)
            pinnacle(k, trim, T, s * h, eave + 2, -0.4, 1.6, 6)
            k.poly(roof, (c + s * (h + 0.4), eave, e * far), (c, ridge, e * far), (c, ridge, 0), (c + s * (h + 0.4), eave, 0))
            k.add(trim, [T(s * h, eave, 0.3), T(s * h, eave + 0.8, 0.3), T(0, ridge + 0.8, 0.3), T(0, ridge, 0.3), T(s * h, eave + 0.8, -0.8), T(0, ridge + 0.8, -0.8)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
    E = facing(x0, 0, -1, 0)
    if apse:
        for r, y1, up in ((aisle, low, 3.2), (nave, eave, ridge - eave)):
            for i in range(7):
                t = math.pi / 2 + math.pi * (i + 0.5) / 7
                half = r * math.tan(math.pi / 14)
                F = facing(x0 + math.cos(t) * r, math.sin(t) * r, math.cos(t), math.sin(t))
                lancet(k, stone, F, 0, min(1.2, half * 0.5), 0 if r == aisle else low, y1 * 0.72, y1, -half, half, y1 * (0.3 if r == aisle else 0.6), 0.5, lit)
                k.box(trim, (0.9, y1 + 0.6, 1.4), (half, 0, 0.5), F, 0.8)
                pinnacle(k, trim, F, half, y1 + 0.4, 0.5, 0.9, 3.6)
            k.turned(roof, [(r + 0.5, y1), (0.2 if r == nave else nave, y1 + up)], 14, (x0, 0, 0), a0=math.pi / 2, a1=math.pi * 1.5, angle=20)
    else:
        k.poly(stone, E(-aisle, 0), E(aisle, 0), E(aisle, low), E(-aisle, low))
        lancet(k, stone, E, 0, nave * 0.5, low, eave * 0.8, eave, -nave, nave, low + 1.5, 0.7, lit)
        k.poly(stone, E(-nave, eave), E(nave, eave), E(0, ridge))
    # The west front: its door, its great window, its gable.
    F = facing(x1, 0, 1, 0)
    lancet(k, stone, F, 0, 2.2, 0, 4.4, low, -nave, nave, 0, 1.8, tone("go_wood", 0x4A2F20), (0.6, 0.4))
    lancet(k, stone, F, 0, nave * 0.52, low, eave * 0.74, eave, -nave, nave, low + 1.6, 0.9, lit, (0.4, 0.3))
    for s in (-1, 0, 1):
        k.box(trim, (0.24, eave * 0.8 - low, 0.3), (s * nave * 0.26, low + 1.6, -0.6), F)
    k.poly(stone, F(-nave, eave), F(nave, eave), F(0, ridge))
    for e in (-1, 1):
        k.add(trim, [F(e * nave, eave, 0.4), F(e * nave, eave + 0.9, 0.4), F(0, ridge + 0.9, 0.4), F(0, ridge, 0.4), F(e * nave, eave + 0.9, -0.8), F(0, ridge + 0.9, -0.8)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)

    def steeple(x, z, w, foot, top, tip, levels):
        for ax, az in SIDES:
            T = facing(x + ax * w, z + az * w, ax, az)
            for i in range(levels):
                a, b = mix(foot, top, i / levels), mix(foot, top, (i + 1) / levels)
                last = i == levels - 1
                for c in ((-0.5, 0.5) if w > 3.2 else (0,)):
                    g = w * (0.5 if w > 3.2 else 1)
                    lancet(k, stone, T, c * w, g * 0.36, a, mix(a, b, 0.7), b, c * w - g, c * w + g, mix(a, b, 0.2 if last else 0.4), 0.7, tone("shade", 0x3E3630) if last else lit)
                ledge(k, trim, T, -w - 0.4, w + 0.4, b - 0.4, 0.6, 0.6)
            for s in (-1, 1):
                k.box(trim, (1.3, top - foot + 0.6, 0.9), (s * (w - 0.4), foot, 0.4), T, 0.85)
            pinnacle(k, trim, T, w - 0.2, top, -0.2, 1.3, (tip - top) * 0.24)
            # A gabled light at the spire's foot.
            k.poly(trim, T(-w * 0.34, top, -0.2), T(w * 0.34, top, -0.2), T(w * 0.34, top + w * 0.9, -0.2), T(0, top + w * 1.7, -0.2), T(-w * 0.34, top + w * 0.9, -0.2))
            for s in (-1, 1):
                k.poly(trim, T(s * w * 0.34, top, -0.2), T(s * w * 0.34, top + w * 0.9, -0.2), T(0, top + w * 1.7, -0.2), T(0, top + w * 1.7, -w * 0.6), T(s * w * 0.34, top + w * 0.9, -w * 0.5), T(s * w * 0.34, top, -w * 0.2))
        k.poly(stone, *[(x + a * w, top, z + b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
        k.turned(stone, [(w * 1.0, top), (w * 0.96, top + 0.5), (0.12, tip)], 8, (x, 0, z), turn=TAU / 16, angle=10)
        for q in (0.3, 0.55, 0.76):
            k.turned(trim, [(w * (1 - q) + 0.02, mix(top, tip, q) - 0.4), (w * (1 - q) + 0.2, mix(top, tip, q)), (w * (1 - q) - 0.02, mix(top, tip, q) + 0.4)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.pipe(trim, [(x, tip - 0.4, z), (x, tip + 2.6, z)], 0.1, 4)
        k.box(trim, (0.16, 0.16, 1.4), (x, tip + 1.5, z))
    steeple((transept[0] + transept[1]) / 2, 0, crossing[0], ridge - 3, crossing[1], crossing[2], 2)
    for e in (-1, 1):
        steeple(x1 - west[0] + 0.6, e * west[1], west[0], 0, west[2], west[3], 3)


def st_pauls():
    # Butterfield's cathedral, 1891, of warm brown sandstone; its three spires, finished in 1933, the middle one 96 m. x toward Flinders Street.
    k = Kit()
    stone, trim = tone("sp_stone", 0xB3905A), tone("sp_trim", 0xCDAE78)
    gothic(k, stone, trim, tone("sp_slate", 0x5F6064), glass(0x39404A), 5.6, 11.4, -40, 40, 16.5, 24.5, 9.5, (-24, -11, 15.8), (5.4, 38, 96), (4.0, 9.2, 34, 60))
    return k.node("st-pauls-melbourne", 7.0, 0.42, 12)


def st_patricks():
    # Wardell's Gothic cathedral in bluestone, its spires of pale stone; the middle one 105 m.
    k = Kit()
    gothic(k, tone("sk_stone", 0x6C6F70), tone("sk_trim", 0xB9B3A4), tone("sk_slate", 0x4E5358), glass(0x343B45), 7.0, 13.0, -31, 49, 19, 28.5, 10.5, (-20, 4, 25), (6.0, 46, 105), (4.6, 10.8, 34, 62), True)
    return k.node("st-patricks-melbourne", 7.0, 0.45, 12)


def royal_exhibition():
    # 1880: cream stucco halls in a long cross, a slate dome on a tall drum over their middle, and a porch arch between towers toward the gardens.
    k = Kit()
    wall_, trim, pane, slate = tone("re_wall", 0xE9DEC2), tone("re_trim", 0xF6EFDC), glass(0x4A5258), tone("re_slate", 0x7C8388)
    dark = tone("shade", 0x3E3630)
    # Aisles, then the tall hall over them.
    for z0, z1 in ((-69, -13), (13, 69)):
        mass(k, wall_, trim, pane, (-12, 38, z0, z1), [(0, 6.6, "arch"), (6.6, 12.6, "arch")], 5.1, 0.5, 0.5, slate, 1.1, (0, 12.6, 0.4), (0, 1))
        for e, ax in ((23.5, 1), (2.5, -1)):
            F = facing(e, (z0 + z1) / 2, ax, 0)
            front(k, wall_, trim, pane, F, -28, 28, [(13, 21, "arch")], 5.1, 0.55, 0.5)
            ledge(k, trim, F, -28, 28, 20.8, 0.7, 0.9)
        for e in (-1, 1):
            k.poly(slate, (13 + e * 11, 21.2, z0), (13 + e * 11, 21.2, z1), (13, 27.5, z1), (13, 27.5, z0))
    # The ends, each an arch between short towers.
    for e in (-1, 1):
        F = facing(13, e * 83, 0, e)
        k.arch(wall_, F, -10.5, 10.5, 0, 24, 0, 6.0, 11, 0, 3, 14, (0.8, 0.5), pane)
        k.poly(wall_, F(-10.5, 24), F(10.5, 24), F(0, 28.5))
        k.box(trim, (22, 0.7, 1.2), (0, 23.6, 0.2), F)
        for ax in (-1, 1):
            H = facing(13 + ax * 10.5, e * 76, ax, 0)
            k.poly(wall_, H(-7, 0), H(7, 0), H(7, 24), H(-7, 24))
            k.poly(slate, (13 + ax * 10.8, 24, e * 69), (13 + ax * 10.8, 24, e * 83), (13, 28.5, e * 83), (13, 28.5, e * 69))
        for x0, x1 in ((-21.5, -11), (37, 47.5)):
            z = sorted((e * 69.5, e * 80))
            mass(k, wall_, trim, pane, (x0, x1, *z), [(0, 6.6, "arch"), (6.6, 12.6, "arch"), (12.6, 18, "arch")], 5.2, 0.45, 0.5, slate, 1.2, (0, 18, 0.45))
            hipped(k, slate, (x0 + 1, x1 - 1, z[0] + 1, z[1] - 1), 18.4, 24.4, 3.6)
        for x0, x1 in ((-11, 2.5), (23.5, 37)):
            mass(k, wall_, trim, pane, (x0, x1, *sorted((e * 69, e * 76))), [(0, 6.6, "arch"), (6.6, 12.6, "arch")], 4.6, 0.5, 0.5, slate, 1.1)
    # The cross arm, and the porch: a great arch between two towers.
    for e in (-1, 1):
        F = facing(3.5, e * 13, 0, e)
        front(k, wall_, trim, pane, F, -43.5, 43.5, [(0, 6.6, "arch"), (6.6, 12.6, "arch"), (12.6, 21, "arch")], 5.4, 0.5, 0.5)
        k.poly(slate, (-40, 21.2, e * 13), (47, 21.2, e * 13), (47, 27.5, 0), (-40, 27.5, 0))
        ledge(k, trim, F, -43.5, 43.5, 20.8, 0.7, 0.9)
    k.poly(wall_, (-40, 0, -13), (-40, 0, 13), (-40, 21.2, 13), (-40, 27.5, 0), (-40, 21.2, -13))
    F = facing(48.5, 0, 1, 0)
    k.arch(wall_, F, -9.2, 9.2, 0, 25, 0, 6.6, 12.5, 0, 6, 18, (0.9, 0.6), None)
    k.poly(pane, *[F(6.6 * math.cos(math.pi * i / 18), 12.5 + 6.6 * math.sin(math.pi * i / 18), -5.8) for i in range(19)])
    for i in range(1, 8):
        a = math.pi * i / 8
        k.pipe(trim, [F(math.cos(a) * 1.8, 12.5 + math.sin(a) * 1.8, -5.6), F(math.cos(a) * 6.6, 12.5 + math.sin(a) * 6.6, -5.6)], 0.15, 4)
    k.box(wall_, (13.2, 4.2, 0.6), (0, 8.4, -5.6), F)
    k.poly(dark, F(-6.6, 0, -5.8), F(6.6, 0, -5.8), F(6.6, 8.4, -5.8), F(-6.6, 8.4, -5.8))
    for e in (-1, 1):
        for s in (1.5, 4.6):
            k.column(trim, F, e * s, -5.0, 0, 8.4, 0.5, 8)
    k.poly(wall_, F(-9.2, 25), F(9.2, 25), F(0, 29.5))
    k.box(trim, (19, 0.7, 1.4), (0, 24.7, 0.2), F)
    k.poly(wall_, (48.5, 25, -9.2), (48.5, 25, 9.2), (40, 25, 9.2), (40, 25, -9.2))
    for e in (-1, 1):
        z = sorted((e * 9.2, e * 16.4))
        mass(k, wall_, trim, pane, (40.6, 48.9, *z), [(0, 6.6, "arch"), (6.6, 12.6, "arch"), (12.6, 21, "arch"), (21, 29, "arch")], 7.4, 0.4, 0.5, slate, 1.2, (0, 29, 0.5))
        c = (44.7, e * 12.8)
        k.turned(slate, [(4.6, 30), (3.2, 33.5), (1.0, 35), (0.5, 35.4)], 4, (c[0], 0, c[1]), turn=TAU / 8, angle=20)
        flagpole(k, (c[0], 35, c[1]), 8, (0x20398A,), w=2.8, t=1.6)
    # The dome: a square base with its corner turrets, the drum, slate between ribs, the lantern.
    mass(k, wall_, trim, pane, (1.5, 25.5, -12.5, 12.5), [(21, 30, "arch")], 6.0, 0.4, 0.5, slate, 1.2)
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(trim, (2.6, 11, 2.6), (13.5 + a * 11, 21, b * 11.4))
            k.turned(trim, [(1.6, 32), (1.0, 34), (0.1, 36.4)], 8, (13.5 + a * 11, 0, b * 11.4), angle=30)
    k.turned(wall_, [(10.6, 30), (10.6, 33)], 16, (13.5, 0, 0), turn=TAU / 32, angle=20)
    drum(k, wall_, trim, pane, (13.5, 0), 9.6, 33, 44, 16)
    cupola(k, slate, (13.5, 0), 9.9, 44.6, 13.0, 16, trim, 9.0, slate, 32, power=0.46)
    flagpole(k, (13.5, 65.5, 0), 5.0, (0x20398A,), w=2.8, t=1.6)
    for i in range(8):
        k.box(tone("re_steps", 0xC9BDA2), (0.42, 0.16 * (8 - i), 22), (49.4 + i * 0.42, 0, 0))
    return k.node("royal-exhibition-building", 7.0, 0.45, 9)


def parliament():
    # 1892: ten great columns between end pavilions of golden sandstone, at the top of a flight of bluestone steps the width of the street.
    k = Kit()
    stone, trim, pane, blue = tone("pv_stone", 0xC8B283), tone("pv_trim", 0xDAC79C), glass(0x40464A), tone("pv_step", 0x8B8A86)
    base = 5.2
    k.box(blue, (62, base, 92), (-10, 0, 0))
    rows = [(base, base + 7.4, "arch"), (base + 7.4, base + 14.6, "sq")]
    mass(k, stone, trim, pane, (-40, 14, -45, 45), rows, 4.6, 0.42, 0.6, tone("pv_roof", 0x8E9290), 2.0, (base, base + 14.6, 0.4))
    top = base + 14.6
    for e in (-1, 1):
        z = sorted((e * 30, e * 46))
        mass(k, stone, trim, pane, (8, 22, *z), rows, 5.2, 0.42, 0.7, None, 2.4, (base, top, 0.6))
    F = facing(14.2, 0, 1, 0)
    for i in range(12):
        s = mix(-28, 28, i / 11)
        k.column(trim, F, s, 6.2, base, top - 2.4, 1.0, 12)
        k.box(trim, (0.9, top - base - 2.4, 0.5), (s, base, 0.1), F)
    k.box(trim, (60, 2.4, 8.4), (0, top - 2.4, 4.1), F)
    k.box(trim, (61.4, 0.7, 9.4), (0, top, 4.4), F)
    rail(k, trim, F, -29.6, 29.6, top + 0.7, 1.6, 8.3, 1.0)
    k.box(stone, (22, 3.6, 5), (0, top + 0.7, 2.6), F)
    for i in range(30):
        k.box(blue, (62 + i * 0.5, base * (30 - i) / 31, 0.5), (0, 0, 8.4 + i * 0.5), F)
    for e in (-1, 1):
        for d in (12, 21):
            k.box(blue, (1.6, base * (1 - (d - 8) / 16) + 1.2, 1.6), (e * 24, 0, d), F)
            k.pipe(tone("pv_iron", 0x23302A), [F(e * 24, 2, d), F(e * 24, base * (1 - (d - 8) / 16) + 6, d)], 0.14, 6)
            for s in (-0.8, 0, 0.8):
                k.ball(tone("pv_globe", 0xF6F1DE, 0.4), 0.36, F(e * 24 + s, base * (1 - (d - 8) / 16) + 6 + (0.5 if not s else 0), d), segs=8, rings=6)
    return k.node("parliament-melbourne", 7.0, 0.45, 12)


def shrine():
    # 1934: a temple after the Mausoleum of Halicarnassus, a stepped pyramid over porches of eight columns, on terraces of broad stairs.
    k = Kit()
    stone, trim, step, dark = tone("sr_stone", 0xC0AC82), tone("sr_trim", 0xD2C19A), tone("sr_step", 0xB3A88F), tone("shade", 0x3E3630)
    for i in range(24):
        q = 24 - i
        k.box(step, (44 + q * 0.95, 0.17, 34 + q * 0.95), (0, i * 0.17, 0))
    y = 24 * 0.17
    k.box(stone, (26, 13.4, 27), (0, y, 0))
    for e in (-1, 1):
        S = facing(0, e * 13.5, 0, e)
        ledge(k, trim, S, -13.6, 13.6, y + 12.6, 1.4, 1.0)
        ledge(k, trim, S, -13.6, 13.6, y, 1.2, 0.5)
        k.relief(trim, S, -8, 8, y + 4, y + 9, 24, 8, lambda s, q: 0.1 + 0.25 * abs(math.sin(s * 1.3) * math.sin(q * 1.1)))
        F = facing(e * 13, 0, e, 0)
        portico(k, stone, lambda s, v, d=0.0, F=F: F(s, v + y, d), 11.6, 6.4, 0, 9.4, 8, 0.72, 2.0, rise=4.0, trim=trim)
        k.box(dark, (3.0, 6.2, 0.3), (0, y, 0.1), F)
        for s in (-1, 1):
            # The groups on their plinths at the corners.
            k.box(trim, (4.2, 5.2, 4.2), (s * 16.2, y, -2.4), F)
            statue(k, trim, F(s * 16.2, y + 5.2, -2.4), 4.6, 0 if e > 0 else math.pi)
            for q in (-1, 1):
                statue(k, trim, F(s * 16.2 + q * 1.3, y + 5.2, -1.9), 2.6, 0 if e > 0 else math.pi)
    # The stepped roof.
    n = 14
    for i in range(n):
        t = i / n
        k.box(stone if i % 2 else trim, (mix(24, 5, t), 0.86, mix(25, 5.4, t)), (0, y + 14 + i * 0.86, 0))
    k.turned(trim, [(1.6, 0), (1.6, 0.8), (0.6, 1.2), (1.1, 2.4), (0.1, 3.2)], 12, (0, y + 14 + n * 0.86, 0), angle=30)
    return k.node("shrine-of-remembrance", 6.0, 0.5, 14)


def mcg():
    # The cricket ground: an oval of grass in stands on three and four levels for a hundred thousand, white roofs round its rim and six light towers. x east.
    k = Kit()
    conc, white, steel, dark = tone("mc_conc", 0xCFCCC4), tone("mc_white", 0xEFF0EE, 0.55), tone("mc_steel", 0xB9BEC2, 0.45, 0.3), tone("mc_dark", 0x4A4F54)
    seats = [tone("mc_s%d" % i, c, 0.75) for i, c in enumerate((0x5F7FA8, 0x7C98B8, 0x4F6C92, 0xB9C3CC))]
    pane = glass(0x47606E)
    N = 72
    ring = lambda a, b, y, n=N: [(math.cos(TAU * i / n) * a, y, math.sin(TAU * i / n) * b) for i in range(n)]  # noqa: E731
    k.poly(tone("mc_grass", 0x4E8F3C), *ring(88, 76, 0.5, 48))
    k.poly(tone("mc_grass2", 0x5C9C46), *ring(60, 50, 0.54, 40))
    k.box(tone("mc_pitch", 0xCDB98A), (22, 0.1, 3.2), (0, 0.5, 0))
    for j, (a0, a1, y0, y1) in enumerate(((90, 109, 1.6, 9.0), (110, 125, 12, 19.5), (124, 141, 23, 35))):
        for i in range(36):
            t0, t1 = TAU * (i + 0.04) / 36, TAU * (i + 0.96) / 36
            k.grid(seats[(i * 5 + j * 3 + i // 4) % 4], [[(math.cos(mix(t0, t1, u / 2)) * a, y, math.sin(mix(t0, t1, u / 2)) * (a - 12)) for u in range(3)] for a, y in ((a0, y0), (a1, y1))], angle=60)
        k.grid(conc, [ring(a0, a0 - 12, y0 - 2.2), ring(a0 - 0.4, a0 - 12.4, y0 - 0.1), ring(a0 - 0.4, a0 - 12.4, y0 + 0.9), ring(a0 + 0.2, a0 - 11.8, y0 + 0.9)], True, 20)
        k.grid(conc, [ring(a0, a0 - 12, y0 - 0.3), ring(a1, a1 - 12, y1 - 0.4), ring(a1 + 0.4, a1 - 11.6, y1 + 0.8)], True, 40)
    k.grid(dark, [ring(124, 112, 9.4), ring(124, 112, 12)], True)
    k.grid(pane, [ring(125, 113, 19.5), ring(125, 113, 23)], True)
    # Outside: glass between floors, ribs, ramps' edges.
    k.grid(pane, [ring(145, 133, 0), ring(145, 133, 33)], True, 40)
    for y in (5.5, 11.5, 17.5, 23.5, 29.5):
        k.grid(conc, [ring(145, 133, y), ring(147.6, 135.6, y), ring(147.6, 135.6, y + 1.5), ring(145, 133, y + 1.5)], True, 20)
    for i in range(N):
        t = TAU * (i + 0.5) / N
        c, s = math.cos(t), math.sin(t)
        k.pipe(steel, [(c * 147, 0, s * 135), (c * 147, 31, s * 135), (c * 141, 37.4, s * 129)], 0.42, 4)
        k.pipe(steel, [(c * 147, 31, s * 135), (c * 128, 39.4, s * 116)], 0.28, 4, caps=False)
    # The roofs.
    k.grid(white, [ring(150, 138, 35.6), ring(134, 122, 40.4), ring(112, 100, 41.6), ring(112, 100, 40.9), ring(134, 122, 39.6), ring(150, 138, 34.9)], True, 25)
    for t in (0.42, 1.2, 1.94, 3.56, 4.34, 5.08):
        c, s = math.cos(t), math.sin(t)
        x, z = c * 150, s * 138
        for a in (-1, 1):
            k.pipe(steel, [(x - s * a * 3, 0, z + c * a * 3), (x - s * a * 1.4, 62, z + c * a * 1.4)], 0.7, 5)
        for i in range(8):
            y, q = 4 + i * 7.2, 1
            w = mix(3, 1.4, y / 62)
            k.pipe(steel, [(x - s * w, y, z + c * w), (x + s * w, y + 5, z - c * w)], 0.22, 4, caps=False)
        L = facing(x, z, -c, -s)
        k.box(steel, (19, 12, 0.8), (0, 62, 0), L)
        for i in range(8):
            for j in range(5):
                k.box(tone("mc_lamp", 0xFFFDF2, 0.3), (1.7, 1.7, 0.3), ((i - 3.5) * 2.3, 62.6 + j * 2.3, 0.55), L)
    # The two big screens.
    for e in (-1, 1):
        L = facing(e * 118, 0, -e, 0)
        k.box(dark, (25, 12.5, 1.2), (0, 24.5, 0), L)
        k.poly(tone("mc_screen", 0x2B5FA0, 0.4), L(-12, 25, 0.7), L(12, 25, 0.7), L(12, 36.4, 0.7), L(-12, 36.4, 0.7))
    return k.node("mcg", 14.0, 0.5, 8)


def state_library():
    # 1856 on: eight Corinthian columns over the steps, long wings of pale stone, and the great eight-sided reading room's dome of 1913 behind.
    k = Kit()
    stone, trim, pane, lead = tone("sl_stone", 0xD6C9AC), tone("sl_trim", 0xE6DBC2), glass(0x454C50), tone("sl_lead", 0xA9B0AE, 0.7)
    base = 1.8
    for z0, z1, x1 in ((-46, -13, 74), (13, 46, 74)):
        mass(k, stone, trim, pane, (-20, x1, z0, z1), [(0, base, "blank"), (base, base + 6, "arch"), (base + 6, base + 11.6, "arch")], 4.7, 0.42, 0.5, lead, 1.8, (base, base + 11.6, 0.4), (0, 1, 2, 3))
    for e in (-1, 1):
        mass(k, stone, trim, pane, (62, 82, *sorted((e * 33, e * 46))), [(0, base, "blank"), (base, base + 6, "arch"), (base + 6, base + 12.4, "arch")], 6.0, 0.4, 0.6, lead, 2.0, (base, base + 12.4, 0.5))
    mass(k, stone, trim, pane, (10, 76, -13, 13), [(0, base, "blank"), (base, base + 12.6, "blank")], 5, 0.4, 0.5, lead, 1.6)
    F = facing(76, 0, 1, 0)
    for s in (-7, 0, 7):
        k.box(tone("shade", 0x3E3630), (2.6, 6.4, 0.2), (s, base, 0.05), F)
        k.box(trim, (3.6, 0.6, 0.5), (s, base + 6.5, 0.2), F)
    portico(k, stone, lambda s, y, d=0.0: F(s, y, d), 13.2, 8, base, base + 10.6, 8, 0.75, 2.2, 10, 4.6, trim)
    # The back ranges and the dome.
    mass(k, stone, trim, pane, (-83, -20, -46, 46), [(0, 7, "sq"), (7, 13, "sq")], 5.4, 0.45, 0.4, lead, 1.2)
    k.turned(stone, [(23, 12), (23, 21), (22, 21.4)], 8, (-32, 0, 0), turn=TAU / 16, angle=15)
    for i in range(8):
        t = TAU * i / 8
        G = facing(-32 + math.cos(t) * 21.3, math.sin(t) * 21.3, math.cos(t), math.sin(t))
        for s in (-5, 0, 5):
            k.arch(trim, G, s - 2.4, s + 2.4, 13.4, 20.6, s, 1.6, 17, 14.2, 0.3, 8, None, pane, inside=False)
    prof = [(21.6 * math.cos(a) ** 0.9, 21.4 + 14.5 * math.sin(a)) for a in (math.pi / 2 * i / 8 * 0.86 for i in range(9))]
    for a, b, m in ((0, 3, lead), (3, 6, pane), (6, 8, lead)):
        k.turned(m, prof[a:b + 1], 32, (-32, 0, 0), angle=40)
    for i in range(16):
        t = TAU * (i + 0.5) / 16
        k.pipe(trim, [(-32 + math.cos(t) * (a + 0.1), b + 0.1, math.sin(t) * (a + 0.1)) for a, b in prof], 0.35, 4)
    k.turned(pane, [(prof[-1][0], prof[-1][1]), (prof[-1][0], prof[-1][1] + 2), (0.1, prof[-1][1] + 4)], 16, (-32, 0, 0), angle=25)
    return k.node("state-library-victoria", 7.0, 0.45, 10)


def town_hall():
    # 1870: French roofs and a clock tower over the corner of Collins Street, a porch of columns built out over Swanston Street's sidewalk.
    k = Kit()
    stone, trim, pane, slate = tone("th_stone", 0xC6B596), tone("th_trim", 0xDCCDB0), glass(0x3E454B), tone("th_slate", 0x5B6067)
    rows = [(0, 6.4, "arch"), (6.4, 14.4, "arch"), (14.4, 18.6, "sq")]
    mass(k, stone, trim, pane, (-24, 30, -27, 27), rows, 4.5, 0.44, 0.6, slate, 1.6, (0, 18.6, 0.45))
    k.box(stone, (9, 14, 17), (-28, 0, -1))
    hipped(k, slate, (-20, 14, -20, 20), 18.8, 25, 9)
    for e in (-1, 1):
        # Pavilions with steep cut-off roofs.
        z = sorted((e * 16.4, e * 27.6))
        mass(k, stone, trim, pane, (19, 31, *z), rows + [(18.6, 22, "blank")], 5.6, 0.42, 0.6, None, 1.2, (0, 22, 0.55))
        hipped(k, slate, (19.8, 30.2, z[0] + 0.8, z[1] - 0.8), 22.4, 30.5, 3.0)
        for a in (22.6, 27.4):
            k.pipe(slate, [(a, 30.4, e * 22), (a, 32.6, e * 22)], [0.14, 0.03], 4)
    F = facing(30.4, 0, 1, 0)
    # The porch over the sidewalk: two floors of columns and a pediment.
    for y0, y1 in ((0, 6.2), (7.4, 13.6)):
        for i in range(6):
            k.column(trim, F, mix(-8.6, 8.6, i / 5), 5.0, y0, y1, 0.5, 8)
        k.box(trim, (19, 1.1, 6), (0, y1, 3), F)
    rail(k, trim, F, -9, 9, 7.3, 1.1, 5.4, 0.8)
    G = lambda s, y, d=0.0: F(s, y, d + 5.9)  # noqa: E731
    k.poly(stone, G(-9.6, 14.7), G(9.6, 14.7), G(0, 18.8))
    for e in (-1, 1):
        k.add(trim, [G(e * 10, 14.7, 0.4), G(e * 10, 15.3, 0.4), G(0, 19.6, 0.4), G(0, 18.9, 0.4), G(e * 10, 15.3, -6), G(0, 19.6, -6)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
    # The clock tower.
    x, z, w = 24.4, -21.6, 4.3
    for ax, az in SIDES:
        T = facing(x + ax * w, z + az * w, ax, az)
        front(k, stone, trim, pane, T, -w, w, [(22, 31, "arch")], 2 * w, 0.32, 0.6, (22, 31, 0.6))
        k.poly(stone, T(-w, 31), T(w, 31), T(w, 37), T(-w, 37))
        clock(k, T, 0, 34, 1.9)
        k.arch(stone, T, -w, w, 37, 45, 0, 1.7, 41.5, 38, 0.8, 8, (0.3, 0.2), tone("shade", 0x3E3630))
        for y in (31, 37, 44.6):
            ledge(k, trim, T, -w - 0.7, w + 0.7, y, 0.7, 0.8)
        for e in (-1, 1):
            k.box(trim, (1.1, 14, 0.5), (e * (w - 0.6), 31, 0.15), T)
    k.grid(slate, [[(x + a * q, y, z + b * q) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for q, y in ((4.6, 45.3), (3.4, 47.6), (2.6, 51.5), (1.5, 53.6))], True, 20)
    k.poly(slate, *[(x + a * 1.5, 53.6, z + b * 1.5) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    flagpole(k, (x, 53.6, z), 6, (0x20398A,), w=2.8, t=1.6)
    return k.node("melbourne-town-hall", 7.0, 0.45, 12)


def ngv():
    # Roy Grounds's gallery, 1968: a fortress of bluestone under a floating roof, one great arch in it with a wall of falling water behind, and moats before it. x toward St Kilda Road.
    k = Kit()
    blue, roof, water, dark = tone("ng_blue", 0x5A5F64), tone("ng_roof", 0x8C8F8F), tone("ng_pool", 0x3F6470, 0.15), tone("ng_dark", 0x33383B)
    F = facing(35, 0, 1, 0)
    k.arch(blue, F, -68, 68, 0, 11.6, 0, 6.2, 3.4, 0, 3.0, 16, None, None, rise=1.1)
    rnd = random.Random(4)
    for i in range(46):
        # (Courses of big rough blocks.)
        s, y = rnd.uniform(-66, 66), rnd.randrange(9) * 1.25
        if abs(s) > 9:
            k.box(tone("ng_b%d" % (i % 3), (0x64696D, 0x51565B, 0x6C6F70)[i % 3]), (rnd.uniform(2, 4.4), 1.15, 0.12), (s, y, 0.04), F)
    k.poly(tone("ng_fall", 0xCFE4EA, 0.12), *[F(6.2 * math.cos(math.pi * i / 16), 3.4 + 6.8 * math.sin(math.pi * i / 16), -2.9) for i in range(17)], F(-6.2, 0, -2.9), F(6.2, 0, -2.9))
    for i in range(24):
        s = -5.9 + i * 0.513
        k.box(tone("ng_streak", 0xF4FAFB, 0.2), (0.12, max(0.5, 3.3 + 6.7 * math.sqrt(max(0, 1 - (s / 6.2) ** 2))), 0.05), (s, 0, -2.84), F)
    for ax, az, h in ((-1, 0, 68), (0, 1, 35), (0, -1, 35)):
        k.poly(blue, *[facing(ax * 35, az * 68, ax, az)(s, y) for s, y in ((-h, 0), (h, 0), (h, 11.6), (-h, 11.6))])
    # A slot of dark all round, then the roof, turned up at its edge.
    k.box(dark, (68, 1.6, 134), (0, 11.6, 0))
    k.grid(roof, [[(a * p, y, b * q) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for p, q, y in ((34, 67, 13.2), (38, 71, 13.6), (38.4, 71.4, 14.6), (30, 63, 14.4))], True, 20)
    k.poly(roof, (30, 14.4, 63), (-30, 14.4, 63), (-30, 14.4, -63), (30, 14.4, -63))
    for z in (-42, 0, 42):
        k.box(tone("ng_sky", 0xBFD0D4, 0.3), (26, 1.6, 22), (0, 14.4, z))
    for e in (-1, 1):
        k.box(blue, (6.5, 0.8, 52), (40, 0, e * 38))
        k.box(water, (5.5, 0.1, 51), (40, 0.75, e * 38))
        for i in range(4):
            k.turned(tone("ng_jet", 0xE8F4F6, 0.2), [(0.12, 0.8), (0.3, 3.2), (0.02, 4.6)], 6, (40, 0, e * (20 + i * 12)))
    return k.node("ngv-international", 7.0, 0.5, 14)


def shards(k, ring, y0, y1, skins, dark, roof, cell=4.2, seed=1, open_=0.12):
    """A wall of triangles, stone, zinc and glass by turns, each a little out of plane, right round a plan."""
    rnd = random.Random(seed)
    ring = ccw(ring)
    k.grid(dark, [[(x, y, z) for x, z in ring] for y in (y0, y1)], True, 10)
    k.poly(roof, *[(x, y1, z) for x, z in ring])
    for F, h in walls(ring):
        if h < 0.8:
            continue
        nu, nv = max(1, round(2 * h / cell)), max(1, round((y1 - y0) / cell))
        mood = rnd.randrange(3)
        P = {}
        for i in range(nu + 1):
            for j in range(nv + 1):
                edge = i in (0, nu) or j in (0, nv)
                P[i, j] = (mix(-h, h, i / nu) + (0 if i in (0, nu) else rnd.uniform(-0.8, 0.8)), mix(y0, y1, j / nv) + (0 if j in (0, nv) else rnd.uniform(-0.7, 0.7)), 0.2 if edge else rnd.uniform(0.15, 0.75))
        for i in range(nu):
            for j in range(nv):
                a, b, c, d = P[i, j], P[i + 1, j], P[i + 1, j + 1], P[i, j + 1]
                for tri in (((a, b, c), (a, c, d)) if rnd.random() < 0.5 else ((a, b, d), (b, c, d))):
                    m = [sum(p[q] for p in tri) / 3 for q in range(3)]
                    skin = skins[(mood + (0 if rnd.random() < 0.6 else rnd.randrange(1, len(skins)))) % len(skins)]
                    k.poly(skin, *[F(*[mix(p[q], m[q], open_) for q in range(3)]) for p in tri])


def federation_square():
    # 2002: a huddle of galleries, bars and studios round an open square, their walls broken into triangles of sandstone, zinc and glass. x east.
    k = Kit()
    sand, zinc, pane, pale = tone("fd_sand", 0xC79A6B), tone("fd_zinc", 0x868C90, 0.5, 0.35), glass(0x4A5F66), tone("fd_pale", 0xB3B0A8)
    dark, roof = tone("fd_dark", 0x3A3D40), tone("fd_roof", 0x9A9C9B)
    X, N = 24.0, 4.0
    at = lambda pts: [(e - X, -(n - N)) for e, n in pts]  # noqa: E731
    A = [zinc, pane, sand, pale]
    shards(k, at([(64, 5), (63, 14), (67, 18), (53, 62), (54, 87), (76, 86), (76, 80), (92, 80), (94, 48), (108, 36), (103, 31), (114, 12), (118, -29), (100, -27), (78, -29), (76, -5), (77, 8)]), 0, 17, [zinc, sand, zinc, pane], dark, roof, 4.6, 1)
    shards(k, at([(-23, 60), (-15, 50), (-10, 51), (-13, 58), (1, 63), (12, 69), (19, 58), (23, 36), (33, 19), (21, 12), (10, 6), (2, 6), (-11, 1), (-27, -5), (-38, 12), (-40, 39), (-44, 49)]), 0, 19, A, dark, roof, 4.6, 5)
    shards(k, at([(35, -61), (18, -61), (0, -65), (-3, -42), (12, -36), (26, -32), (30, -40), (42, -48), (42, -59)]), 0, 14, [sand, zinc, pane], dark, roof, 4.4, 9)
    shards(k, at([(-39, -67), (-35, -76), (-46, -79), (-57, -84), (-67, -86), (-69, -77), (-75, -61), (-56, -62), (-61, -53), (-54, -51)]), 0, 15, [zinc, pane, sand], dark, roof, 4.2, 12)
    shards(k, at([(63, 11), (64, -5), (39, -30), (27, -21)]), 0, 13, [pale, zinc, pane], dark, roof, 4.2, 15)
    # The Edge and the Atrium: glass in a tangle of steel.
    steel = tone("fd_steel", 0xC9CCCB, 0.45, 0.3)
    for ring, y1 in (([(64, -5), (71, -58), (52, -61), (39, -30)], 13), ([(31, 75), (47, 80), (67, 18), (52, 4)], 20)):
        ring = ccw(at(ring))
        k.grid(pane, [[(x, y, z) for x, z in ring] for y in (0, y1)], True, 10)
        k.poly(pane, *[(x, y1, z) for x, z in ring])
        rnd = random.Random(int(y1))
        for F, h in walls(ring):
            n, v = max(2, round(2 * h / 5)), round(y1 / 5)
            P = {(i, j): F(mix(-h, h, i / n) + (rnd.uniform(-1.4, 1.4) if 0 < i < n else 0), mix(0, y1, j / v) + (rnd.uniform(-1, 1) if 0 < j < v else 0), 0.3) for i in range(n + 1) for j in range(v + 1)}
            for (i, j), p in P.items():
                for q in ((i + 1, j), (i, j + 1), (i + 1, j + 1) if (i + j) % 2 else (i + 1, j - 1)):
                    if q in P:
                        k.pipe(steel, [p, P[q]], 0.2, 4, caps=False)
    return k.node("federation-square", 7.0, 0.5, 10)


def arts_centre():
    # The theatres under their spire, 1984 and 1996: a web of white steel that sweeps up from a skirt over the roof to 162 m. x east.
    k = Kit()
    white, conc, pane, gold = tone("ac_white", 0xF1F3F4, 0.45, 0.1), tone("ac_conc", 0xBFB7A8), glass(0x3A4146), tone("ac_gold", 0xB99A5C, 0.5, 0.2)
    ring = [(5, -61), (-1, -66), (-10, -70), (-20, -70), (-30, -62), (-35, -51), (-35, -46), (-20, 17), (-14, 28), (-5, 33), (5, 33), (15, 28), (22, 18), (23, 12), (19, -13), (10, -51)]
    plan = ccw([(e + 6, -(n + 19)) for e, n in ring])
    k.grid(pane, [[(x, y, z) for x, z in plan] for y in (0, 11)], True, 30)
    from towers import out_of
    for y, d, h in ((4.2, 2.6, 1.5), (9.2, 3.6, 2.2)):
        P, Q = out_of(plan, d), out_of(plan, -0.4)
        k.grid(conc, [[(x, v, z) for x, z in r] for r, v in ((Q, y), (P, y + 0.3), (P, y + h), (Q, y + h))], True, 20)
    k.poly(conc, *[(x, 11.2, z) for x, z in plan])
    F = facing(27, 6, 1, 0)
    k.box(gold, (16, 0.5, 5), (0, 3.6, 0.6), F)
    prism(k, conc, [(x * 0.62, z * 0.62) for x, z in plan], 11.2, 17, None, 30)
    # The spire: two families of tubes winding opposite ways up a horn, rings between them, a mast through it.
    prof = [(13, 25), (17, 18.5), (23, 12.8), (31, 9.0), (42, 6.4), (56, 4.8), (74, 3.6), (92, 2.6), (108, 1.7), (122, 0.9), (130, 0.3)]
    from mason import table
    rows = [(y, r) for y, r in prof]
    n, m = 12, 34
    ys = [13 + (130 - 13) * (i / m) ** 1.35 for i in range(m + 1)]
    for e in (-1, 1):
        for j in range(n):
            line = []
            for i, y in enumerate(ys):
                r, t = table(rows, y)[0], TAU * (j / n + e * i / (2 * n))
                line.append((math.cos(t) * r, y, math.sin(t) * r))
            k.pipe(white, line, [mix(0.32, 0.1, i / m) for i in range(m + 1)], 4, caps=False)
    for i in range(0, m, 2):
        r = table(rows, ys[i])[0]
        k.pipe(white, [(math.cos(TAU * j / 24) * r, ys[i], math.sin(TAU * j / 24) * r) for j in range(25)], mix(0.26, 0.1, i / m), 4, caps=False)
    k.pipe(white, [(0, 17, 0), (0, 120, 0), (0, 162, 0)], [0.8, 0.5, 0.08], 6)
    # The skirt's outer web, in folds down over the roof.
    R = 24
    for i in range(R):
        a, b = TAU * i / R, TAU * (i + 1) / R
        up = lambda t: 11.6 + 1.6 * math.cos(6 * t)  # noqa: E731
        p, q = (math.cos(a) * 34 * (0.86 if i % 2 else 1), up(a), math.sin(a) * 34 * (0.86 if i % 2 else 1)), (math.cos(b) * 34 * (1 if i % 2 else 0.86), up(b), math.sin(b) * 34 * (1 if i % 2 else 0.86))
        for t in (a - TAU / R / 2, a + TAU / R / 2):
            k.pipe(white, [p, (math.cos(t) * 25, 13.2, math.sin(t) * 25)], 0.2, 4, caps=False)
        k.pipe(white, [p, q], 0.2, 4, caps=False)
    return k.node("arts-centre-melbourne", 6.0, 0.55, 10)


def hamer_hall():
    # The concert hall by the river: a drum of rough concrete, 62 m across, in two rings over glass.
    k = Kit()
    conc, pane, top = tone("ac_conc", 0xBFB7A8), glass(0x3A4146), tone("hh_top", 0xA9A294)
    k.turned(pane, [(28, 0), (28, 9)], 40, angle=40)
    for r, y, h in ((31, 3.8, 1.6), (31.3, 8.6, 3.0)):
        k.turned(conc, [(27, y), (r, y + 0.3), (r, y + h), (27, y + h)], 48, angle=20)
    k.turned(conc, [(28, 11.7), (25, 11.9), (25, 18), (24, 18), (24, 17.2), (0.1, 17.6)], 40, angle=20)
    for i in range(40):
        t = TAU * i / 40
        k.box(top, (0.5, 6.4, 0.9), (0, 11.6, 0.2), facing(math.cos(t) * 25, math.sin(t) * 25, math.cos(t), math.sin(t)))
        if i % 2 == 0:
            k.pipe(conc, [(math.cos(t) * 30, 0, math.sin(t) * 30), (math.cos(t) * 30, 8.7, math.sin(t) * 30)], 0.45, 6)
    return k.node("hamer-hall", 7.0, 0.5, 14)


def eureka():
    # 2006, 297 m: blue glass ruled like a surveyor's staff in white, a red stripe, and ten floors at the top glazed in gold.
    k = Kit()
    white, blue, gold, red = tone("eu_white", 0xE9ECEC, 0.5), glass(0x3C6A94), tone("eu_gold", 0xE0AE35, 0.18, 0.75), tone("eu_red", 0xC4281E, 0.5)
    main = ccw([(16, -19), (42, -9), (38, -6), (39, -2), (20, 4), (12, 7), (-9, -4), (-7, -8), (9, -16)])
    side, low = ccw([(12, 7), (22, 3), (24, 8), (22, 19), (-3, 18), (-2, -1), (11, 3)]), ccw([(36, -30), (35, -11), (16, -19), (9, -16), (9, -30)])
    banded(k, white, blue, main, 12, 262, 7.4, 0.16, 0.2, None, 30)
    banded(k, white, blue, side, 12, 207, 7.4, 0.16, 0.2, None, 30)
    banded(k, white, blue, low, 12, 177, 7.4, 0.16, 0.2, None, 30)
    fins(k, white, main, 12, 262, 6.5, 0.5, 0.7)
    crown = ccw([(20, -18), (33, -12), (37, -8), (38, -3), (20, 3), (11, 5), (-7, -5), (-5, -9), (10, -15)])
    banded(k, tone("eu_edge", 0xC99524, 0.3, 0.6), gold, crown, 262, 294, 4.0, 0.12, 0.1, None, 30)
    prism(k, white, [(x * 0.6 + 6, z * 0.6 - 3) for x, z in crown], 294, 298)
    F, h = at_corner((-7, -8), (9, -16))
    for i in range(12):
        k.box(red if i % 2 == 0 else white, (3.0, 7.0, 0.8), (0, 178 + i * 7.2, 0.3), F)
    k.pipe(red, [F(-h * 0.8, 170, 0.8), F(-h * 0.8, 292, 0.8)], 0.8, 4)
    pod = ccw([(41, -5), (40, 20), (36, 24), (-2, 24), (-21, 19), (-40, 12), (-46, -16), (-42, -38), (53, -37)])
    banded(k, tone("eu_pod", 0xCFCFC8), blue, pod, 0, 12, 4, 0.3, 0.2, None, 30, 1)
    return k.node("eureka-tower", 9.0, 0.5, 8, broad=True)


def australia_108():
    # 2020, 317 m: a slim tower of pale fins on a plan of soft corners, with a gold starburst bulging out of it two thirds of the way up.
    k = Kit()
    pale, pane, gold = tone("a1_pale", 0xC9C6BD, 0.6), glass(0x55707E), tone("a1_gold", 0xD9A93E, 0.25, 0.65)
    body = ccw([(-8, -13), (-7, -20), (-4, -21), (1, -18), (6, -18), (11, -20), (16, -20), (17, -10), (21, -8), (26, -6), (28, -1), (26, 6), (28, 14), (22, 16), (16, 22), (12, 22), (7, 19), (4, 18), (1, 19), (-4, 21), (-8, 20), (-9, 13), (-7, 6), (-9, 0), (-7, -7)])
    pod = ccw([(26, -9), (29, 2), (29, 23), (17, 28), (-9, 28), (-31, 24), (-31, -22), (-9, -28), (17, -28), (21, -12)])
    banded(k, pale, pane, pod, 0, 38, 3.8, 0.35, 0.3, None, 30, 1)
    banded(k, pale, pane, body, 38, 312, 7.2, 0.14, 0.7, None, 40)
    from towers import turned_plan
    c = (sum(x for x, z in body) / len(body), sum(z for x, z in body) / len(body))
    for y, h, q in ((214, 4.5, 1.12), (218.5, 5, 1.24), (223.5, 5, 1.3), (228.5, 5, 1.22), (233.5, 4.5, 1.1)):
        P = [(c[0] + (x - c[0]) * q * (1.05 if i % 2 else 0.97), c[1] + (z - c[1]) * q * (1.05 if i % 2 else 0.97)) for i, (x, z) in enumerate(body)]
        prism(k, gold, P, y, y + h, None, 10)
        k.grid(pane, [[(x + (c[0] - x) * -0.02, v, z + (c[1] - z) * -0.02) for x, z in P] for v in (y + h * 0.35, y + h * 0.8)], True, 10)
    prism(k, pane, turned_plan([(x - c[0], z - c[1]) for x, z in body], 0, 0.8, c), 312, 317)
    return k.node("australia-108", 9.0, 0.5, 8, broad=True)


def rialto():
    # The twin towers of 1986, 251 and 186 m, of dark blue glass; along Collins Street the red-brick Gothic Rialto of 1891 with its turrets.
    k = Kit()
    blue, line, brick, trim = glass(0x223C5C), tone("ri_line", 0x35506E, 0.35, 0.3), tone("ri_brick", 0x9E4E38), tone("ri_trim", 0xE0CDA6)
    slate, pane = tone("ri_slate", 0x56636B), glass(0x3A4046)

    def shaft(x, z, a, b, c, y1):
        plan = [(x + a, z + b - c), (x + a - c, z + b), (x - a + c, z + b), (x - a, z + b - c), (x - a, z - b + c), (x - a + c, z - b), (x + a - c, z - b), (x + a, z - b + c)]
        plan = ccw(plan)
        k.grid(blue, [[(p, y, q) for p, q in plan] for y in (0, y1)], True, 10)
        k.poly(line, *[(p, y1, q) for p, q in plan])
        for i in range(1, int(y1 / 7.8)):
            k.grid(line, [[(x + (p - x) * f, y, z + (q - z) * f) for p, q in plan] for y, f in ((i * 7.8, 1.0), (i * 7.8, 1.006), (i * 7.8 + 0.5, 1.006), (i * 7.8 + 0.5, 1.0))], True, 10)
        fins(k, line, plan, 0, y1 + 1.4, 3.4, 0.2, 0.3)
    shaft(24, -14, 21, 22, 9, 251)
    shaft(-13, 0, 17, 13, 7, 186)
    k.box(line, (14, 4, 14), (24, 251, -14))
    k.box(line, (10, 3, 10), (-13, 186, 0))
    k.pipe(line, [(24, 255, -14), (24, 268, -14)], [0.5, 0.1], 5)
    # The old front.
    rows = [(0, 5, "door"), (5, 9.6, "arch"), (9.6, 14, "arch"), (14, 18, "sq"), (18, 21.6, "arch")]
    for z0, z1 in ((-33, 4), (4, 41)):
        mass(k, brick, trim, pane, (-48.5, -33, z0, z1), rows, 3.7, 0.5, 0.5, slate, 1.4, (0, 21.6, 0.3))
        F = facing(-48.5, (z0 + z1) / 2, -1, 0)
        for s in (-12, 0, 12):
            k.poly(brick, F(s - 3.6, 21.6, 0.3), F(s + 3.6, 21.6, 0.3), F(s, 28.6, 0.3))
            k.poly(slate, F(s - 3.8, 21.6, 0.3), F(s, 28.8, 0.3), F(s, 28.8, -6), F(s - 3.8, 21.6, -6))
            k.poly(slate, F(s + 3.8, 21.6, 0.3), F(s, 28.8, 0.3), F(s, 28.8, -6), F(s + 3.8, 21.6, -6))
            k.arch(brick, F, s - 1.6, s + 1.6, 22.2, 25.4, s, 0.9, 23.8, 22.6, 0.2, 8, (0.2, 0.15), pane, inside=False)
        for z in (z0, z1):
            k.turned(brick, [(2.0, 14), (2.4, 15), (2.4, 25), (2.7, 25.4), (2.7, 26)], 10, (-48.6, 0, z), angle=20)
            k.turned(slate, [(2.9, 26), (0.1, 34)], 10, (-48.6, 0, z), angle=30)
            for i in range(5):
                t = math.pi / 2 + math.pi * i / 4
                k.box(pane, (0.8, 2.2, 0.1), (0, 21, 0.02), facing(-48.6 + math.cos(t) * 2.36, z + math.sin(t) * 2.36, math.cos(t), math.sin(t)))
    k.box(tone("ri_steel", 0xB9C2C6, 0.4, 0.3), (30, 1.0, 26), (-20, 20, 27))
    for x in (-33, -6):
        for z in (16, 39):
            k.pipe(tone("ri_steel", 0xB9C2C6, 0.4, 0.3), [(x, 0, z), (x, 20, z)], 0.5, 6)
    return k.node("rialto-towers", 9.0, 0.5, 8, broad=True)


def southern_cross():
    # The station of 2006: a roof of blown dunes of grey steel, 200 m each way, on Y-shaped posts, glass walls to Spencer Street. x toward the city.
    k = Kit()
    steel, post, pane, edge = tone("sx_roof", 0xC3C7C8, 0.5, 0.25), tone("sx_post", 0xE1E2DF), glass(0x5C7884), tone("sx_edge", 0xDDE0DF, 0.5)
    X0, X1, Z0, Z1 = -90.0, 100.0, -98.0, 98.0

    def y(x, z):
        u, v = (x - X0) / 38 * math.pi, (z - Z0) / 28 * math.pi
        return 17.5 + 4.2 * abs(math.sin(u / 2)) ** 1.3 * abs(math.sin(v / 2)) ** 1.1 + 1.6 * math.sin(u * 0.37 + v * 0.21)
    nx, nz = 40, 42
    k.grid(steel, [[(mix(X0, X1, i / nx), y(mix(X0, X1, i / nx), mix(Z0, Z1, j / nz)), mix(Z0, Z1, j / nz)) for j in range(nz + 1)] for i in range(nx + 1)], angle=70)
    for z in (Z0, Z1):
        k.grid(edge, [[(mix(X0, X1, i / nx), y(mix(X0, X1, i / nx), z) + d, z) for i in range(nx + 1)] for d in (0.3, -1.3)], angle=60)
    for x in (X0, X1):
        k.grid(edge, [[(x, y(x, mix(Z0, Z1, j / nz)) + d, mix(Z0, Z1, j / nz)) for j in range(nz + 1)] for d in (0.3, -1.3)], angle=60)
    for i in range(6):
        for j in range(8):
            x, z = X0 + 38 * i, Z0 + 28 * j
            k.pipe(post, [(x, 0, z), (x, 9.5, z)], 0.5, 6)
            for a, b in ((-6, -5), (6, -5), (6, 5), (-6, 5)):
                p, q = max(X0, min(X1, x + a)), max(Z0, min(Z1, z + b))
                k.pipe(post, [(x, 9.3, z), (p, y(p, q) - 0.2, q)], [0.36, 0.2], 4, caps=False)
    F = facing(94, 0, 1, 0)
    k.poly(pane, F(-94, 0.2), F(94, 0.2), F(94, 13.4), F(-94, 13.4))
    for i in range(48):
        k.box(post, (0.2, 13.2, 0.4), (mix(-94, 94, i / 47), 0.2, 0.1), F)
    for v in (4.2, 8.6, 13.2):
        k.box(post, (188, 0.3, 0.4), (0, v, 0.1), F)
    k.box(edge, (150, 0.5, 5), (0, 4.3, 2.4), F)
    return k.node("southern-cross-station", 9.0, 0.5, 9)


def luna_park():
    # The way in of 1912: a face eight metres high with its mouth for a door, rays over it, a tower either side; behind, the old wooden scenic railway round the park.
    k = Kit()
    skin, line, lip, white, eye = tone("lp_skin", 0xF3DFC0), tone("lp_line", 0x8A5A3C), tone("lp_lip", 0xC8201C, 0.5), tone("lp_white", 0xF7F6F0, 0.5), tone("lp_eye", 0x2E7FC0, 0.3)
    red, yellow, blue, green, black = tone("lp_red", 0xD2281E, 0.6), tone("lp_yellow", 0xF5BE2A, 0.6), tone("lp_blue", 0x3C6FB6, 0.6), tone("lp_green", 0x2E6B4A, 0.6), tone("lp_black", 0x18181A)
    silver, cream = tone("lp_silver", 0x93A7AE, 0.4, 0.3), tone("lp_cream", 0xF2E6C8)
    F = facing(0, 0, 1, 0)
    # The face: an egg pressed flat, brows, cheeks and nose swelling out of it.
    W, y0, y1 = 5.2, 0.0, 10.2

    def bump(s, y, a, b, sa, sb, h):
        return h * math.exp(-((s - a) / sa) ** 2 - ((y - b) / sb) ** 2)

    def deep(s, y):
        q = max(0, 1 - (s / W) ** 2 * 0.9 - max(0, (y - 6) / 5.4) ** 2 * 0.8)
        d = 1.9 * math.sqrt(q)
        for e in (-1, 1):
            d += bump(s, y, e * 3.0, 4.6, 1.2, 1.1, 0.8) + bump(s, y, e * 1.9, 8.0, 1.2, 0.45, 0.35) - bump(s, y, e * 1.9, 6.95, 0.9, 0.5, 0.45) + bump(s, y, e * 0.62, 5.0, 0.4, 0.4, 0.45)
        return d + bump(s, y, 0, 5.3, 0.55, 0.9, 1.0) + bump(s, y, 0, 6.6, 0.36, 1.2, 0.35)
    n, m = 40, 40
    rows = []
    for j in range(m + 1):
        y = mix(3.4, y1, j / m)
        w = W * (1 if y < 6 else math.sqrt(max(0.02, 1 - ((y - 6) / 4.3) ** 2)))
        rows.append([F(mix(-w, w, i / n), y, deep(mix(-w, w, i / n), y)) for i in range(n + 1)])
    k.grid(skin, rows, angle=80)
    mouth = lambda t, q=1.0: (3.0 * q * math.cos(t), 3.3 + (0.95 if math.sin(t) > 0 else 0) * q * math.sin(t) - 0.35 * math.cos(t) ** 2)  # noqa: E731
    for e in (-1, 1):
        k.grid(skin, [[F(e * mix(2.9, W, i / 8), y, deep(mix(2.9, W, i / 8), max(3.4, y))) for i in range(9)] for y in (0, 1.2, 2.4, 3.45)], angle=80)
        # Eyes, brows, the lines beside the mouth.
        s, y, d = e * 1.9, 6.95, deep(1.9, 6.95)
        k.ball(white, 1.0, F(s, y, d - 0.1), (0.34, 0.52, 1.05), 14, 8)
        k.ball(eye, 0.42, F(s, y, d + 0.2), (0.3, 1, 1), 12, 7)
        k.ball(black, 0.2, F(s, y, d + 0.3), (0.3, 1, 1), 8, 6)
        k.pipe(line, [F(e * a, b, deep(a, b) + 0.06) for a, b in ((0.8, 7.7), (1.5, 8.35), (2.4, 8.5), (3.3, 7.9))], [0.1, 0.2, 0.2, 0.08], 6)
        k.pipe(line, [F(e * a, b, deep(a, b) + 0.04) for a, b in ((0.9, 5.3), (1.9, 4.9), (2.9, 4.2), (3.5, 3.3))], [0.05, 0.1, 0.1, 0.05], 5)
        k.pipe(line, [F(e * a, b, deep(a, b) + 0.02) for a, b in ((0.95, 6.75), (1.9, 6.4), (2.95, 6.8))], 0.06, 5)
    # The upper lip and its teeth, and the dark of the way in.
    k.pipe(lip, [F(3.1 * math.cos(math.pi * i / 14), 3.05 + 1.0 * math.sin(math.pi * i / 14), deep(2.6 * math.cos(math.pi * i / 14), 3.6) + 0.12) for i in range(15)], [0.18] + [0.4] * 13 + [0.18], 8)
    for i in range(9):
        s = (i - 4) * 0.56
        k.box(white, (0.5, 0.6, 0.3), (s, 3.55 - 0.05 * abs(i - 4) ** 1.3, 1.5), F)
    k.poly(black, F(-3.0, 0, -1), F(3.0, 0, -1), F(3.0, 4.2, -1), F(-3.0, 4.2, -1))
    # Rays round its head, yellow and orange before black.
    for i in range(29):
        a = math.pi * (0.02 + 0.96 * i / 28)
        for q, m_, d, r in ((1.0, yellow, 0.7, 0.34), (0.82, tone("lp_orange", 0xE8722A, 0.6), 0.95, 0.2)):
            p0, p1 = (math.cos(a) * 5.1, 5.2 + math.sin(a) * 4.9), (math.cos(a) * (5.1 + 2.1 * q), 5.2 + math.sin(a) * (4.9 + 2.3 * q))
            k.pipe(m_, [F(*p0, d), F(*p1, d + 0.2)], [r, 0.03], 5)
    k.poly(black, *[F(math.cos(math.pi * i / 24) * 7.4, 5.0 + math.sin(math.pi * i / 24) * 7.4, 0.3) for i in range(25)], F(-7.4, 0, 0.3), F(7.4, 0, 0.3))
    k.pipe(red, [F(math.cos(math.pi * i / 24) * 7.6, 5.0 + math.sin(math.pi * i / 24) * 7.6, 0.6) for i in range(25)], 0.34, 6)
    # The board over it.
    k.box(red, (9.0, 2.6, 0.6), (0, 12.6, 0.2), F)
    k.box(green, (8.4, 2.0, 0.2), (0, 12.9, 0.55), F)
    words(k, yellow, F, "ST KILDA", 0, 13.4, 1.0, 0.75, 0.1)
    # The towers: red and yellow feet, blue lattice sides, a gallery, domes like onions.
    for e in (-1, 1):
        x, z, w = -1.0, e * 10.2, 2.5
        k.box(red, (2 * w + 0.6, 5.2, 2 * w + 0.6), (x, 0, z))
        k.box(yellow, (2 * w + 1.0, 0.5, 2 * w + 1.0), (x, 5.2, z))
        k.box(cream, (2 * w, 9.6, 2 * w), (x, 5.7, z))
        for ax, az in SIDES:
            T = facing(x + ax * w, z + az * w, ax, az)
            k.box(tone("lp_poster", 0x24305A), (2.4, 3.2, 0.1), (0, 1.0, 0.34), T)
            k.box(yellow, (2.8, 0.2, 0.2), (0, 4.3, 0.36), T)
            k.box(blue, (3.2, 7.8, 0.12), (0, 6.6, 0.03), T)
            for i in range(5):
                k.pipe(cream, [T(-1.6, 6.6 + i * 1.56, 0.14), T(1.6, 8.16 + i * 1.56, 0.14)], 0.07, 4, caps=False)
                k.pipe(cream, [T(1.6, 6.6 + i * 1.56, 0.14), T(-1.6, 8.16 + i * 1.56, 0.14)], 0.07, 4, caps=False)
            for s in (-1, 1):
                k.pipe(cream, [T(s * (w - 0.2), 15.8, -0.2), T(s * (w - 0.2), 19.2, -0.2)], 0.17, 6)
            k.pipe(cream, [T(s * 0.1 * (w - 0.3), 18.2 + 0.9 * math.sqrt(max(0, 1 - (s / 10) ** 2)), -0.2) for s in range(-10, 11, 2)], 0.13, 4)
        k.box(cream, (2 * w + 1.4, 0.6, 2 * w + 1.4), (x, 15.3, z))
        k.box(cream, (2 * w + 1.0, 0.6, 2 * w + 1.0), (x, 19.1, z))
        dome(k, silver, 2.7, (x, 19.7, z), 0.95, 18, 0.3)
        k.pipe(yellow, [(x, 22.4, z), (x, 25.4, z)], [0.12, 0.03], 5)
        k.box(red, (0.05, 0.7, 1.3), (x, 24.4, z + 0.7))
    # The wall either side, and the railway behind: white posts and braces under a track that rolls.
    for e in (-1, 1):
        k.box(cream, (0.6, 4.4, 15), (-1.2, 0, e * 20.4))
        for i in range(5):
            k.box((red, blue, yellow)[i % 3], (0.12, 2.6, 2.2), (-0.86, 0.9, e * (14.8 + i * 2.8)))
    loop = [(-6, 12), (-7, 30), (-20, 44), (-44, 50), (-66, 46), (-86, 34), (-93, 8), (-88, -18), (-72, -30), (-48, -31), (-26, -28), (-9, -22), (-6, -6)]
    pts = []
    for i in range(len(loop)):
        a, b, c, d = (loop[(i + j - 1) % len(loop)] for j in range(4))
        for j in range(5):
            t = j / 5
            pts.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    N = len(pts)
    high = [8.5 + 4.6 * math.sin(TAU * i / N * 5 + 0.6) * (0.75 + 0.25 * math.sin(TAU * i / N)) for i in range(N)]
    wood, tie = tone("lp_wood", 0xEDEBE2), tone("lp_tie", 0x8A6A4A)
    last = None
    for i in range(N + 1):
        (x, z), h = pts[i % N], high[i % N]
        p, q = pts[(i - 1) % N], pts[(i + 1) % N]
        w = math.dist(p, q)
        ox, oz = (q[1] - p[1]) / w * 1.5, -(q[0] - p[0]) / w * 1.5
        now = ((x + ox, z + oz), (x - ox, z - oz), h)
        for a, b in now[:2]:
            k.pipe(wood, [(a, 0, b), (a, h, b)], 0.13, 4, caps=False)
        k.pipe(wood, [(now[0][0], h * 0.5, now[0][1]), (now[1][0], h * 0.5, now[1][1])], 0.09, 4, caps=False)
        if last:
            for u in (0, 1):
                (a, b), (c, d) = last[u], now[u]
                k.pipe(red, [(a, last[2] + 0.2, b), (c, h + 0.2, d)], 0.12, 4, caps=False)
                k.pipe(wood, [(a, last[2] + 1.2, b), (c, h + 1.2, d)], 0.07, 4, caps=False)
                k.pipe(wood, [(a, 0.3, b), (c, h - 0.2, d)] if i % 2 else [(a, last[2] - 0.2, b), (c, 0.3, d)], 0.09, 4, caps=False)
            k.poly(tie, (last[0][0], last[2], last[0][1]), (last[1][0], last[2], last[1][1]), (now[1][0], h, now[1][1]), (now[0][0], h, now[0][1]))
        last = now
    return k.node("luna-park-melbourne", 5.0, 0.5, 9)


def palais():
    # The picture palace of 1927: a cream box with two square towers at its front, each under a little dome, and its name in lights.
    k = Kit()
    cream, trim, pane, copper = tone("pt_cream", 0xE8DCBB), tone("pt_trim", 0xF4ECD4), glass(0x3E464C), tone("pt_dome", 0xD8B56A, 0.6)
    k.box(cream, (62, 17, 34), (-8, 0, 0))
    k.grid(tone("pt_roof", 0x9C9A92), [[(x, 17 + 5.5 * math.sin(math.pi * i / 10) ** 0.8, mix(-17, 17, i / 10)) for i in range(11)] for x in (-39, 23)], angle=60)
    for x in (-39, 23):
        k.poly(cream, *[(x, 17 + 5.5 * math.sin(math.pi * i / 10) ** 0.8, mix(-17, 17, i / 10)) for i in range(11)])
    for e in (-1, 1):
        S = facing(-8, e * 17, 0, e)
        for i in range(9):
            k.box(trim, (1.2, 16, 0.7), (mix(-29, 29, i / 8), 0, 0.2), S)
        ledge(k, trim, S, -31, 31, 16.2, 0.8, 0.8)
    mass(k, cream, trim, pane, (23, 38, -11, 11), [(0, 5, "door"), (5, 13.4, "arch"), (13.4, 17.5, "blank")], 4.4, 0.55, 0.6, None, 1.4)
    F = facing(38, 0, 1, 0)
    k.box(trim, (22, 0.7, 5), (0, 4.6, 2.4), F)
    for i in range(12):
        k.ball(tone("pt_bulb", 0xFFF1C0, 0.3), 0.22, F(-10 + i * 1.82, 4.5, 4.8), segs=6, rings=4)
    words(k, tone("pt_sign", 0x2F5F8A, 0.5), F, "PALAIS", 0, 14.4, 2.2, 0.5, 0.2)
    for e in (-1, 1):
        z = sorted((e * 11, e * 18))
        mass(k, cream, trim, pane, (30.5, 38.6, *z), [(0, 5, "door"), (5, 13.4, "arch"), (13.4, 20, "arch")], 7.0, 0.4, 0.6, None, 1.2, (0, 20, 0.6))
        c = (34.5, e * 14.5)
        for t in range(8):
            a = TAU * (t + 0.5) / 8
            k.pipe(trim, [(c[0] + math.cos(a) * 2.6, 20.6, c[1] + math.sin(a) * 2.6), (c[0] + math.cos(a) * 2.6, 24, c[1] + math.sin(a) * 2.6)], 0.28, 6)
        k.turned(trim, [(3.1, 23.8), (3.3, 24.2), (3.0, 24.7)], 16, (c[0], 0, c[1]), angle=25)
        cupola(k, copper, c, 2.9, 24.7, 2.7, 8, trim, 1.6, copper, 16)
        k.turned(tone("shade", 0x3E3630), [(1.6, 20.6), (1.6, 24)], 8, (c[0], 0, c[1]))
    return k.node("palais-theatre", 7.0, 0.48, 12)


def forum():
    # The Moorish picture palace of 1929: sandy walls pierced with horseshoe arches, twisted columns, copper domes and a minaret with a clock. x toward Flinders Street.
    k = Kit()
    sand, trim, pane, copper = tone("fo_sand", 0xDCC49A), tone("fo_trim", 0xEEDDB9), glass(0x34393D), tone("fo_copper", 0x6FA08C, 0.7, 0.1)
    mass(k, sand, trim, pane, (-29, 27, -18.5, 18.5), [(0, 5, "door"), (5, 12, "arch"), (12, 17, "arch")], 4.6, 0.4, 0.6, tone("fo_roof", 0x8C8478), 0.6, None, (0, 1, 2, 3))
    for ax, az, w, o in ((1, 0, 18.5, 27), (0, 1, 28, 18.5), (0, -1, 28, 18.5)):
        F = facing(ax * o - (0 if ax else 1), az * o, ax, az)
        n = round(2 * w / 1.7)
        for i in range(n):
            s = mix(-w + 0.6, w - 0.6, i / (n - 1))
            k.box(trim, (0.95, 1.5, 0.7), (s, 17.6, -0.2), F)
            k.box(trim, (0.5, 0.7, 0.7), (s, 19.1, -0.2), F)
    for x, z in ((22, -13.5), (22, 0), (-22, 13)):
        k.turned(sand, [(4.4, 17), (4.4, 20.4), (4.8, 20.8), (4.8, 21.3)], 16, (x, 0, z), angle=25)
        dome(k, copper, 4.3, (x, 21.3, z), 1.0, 20, 0.18)
        k.pipe(trim, [(x, 25.8, z), (x, 28, z)], [0.14, 0.03], 5)
    x, z, w = 22.5, 14.0, 3.6
    for ax, az in SIDES:
        T = facing(x + ax * w, z + az * w, ax, az)
        front(k, sand, trim, pane, T, -w, w, [(17, 24, "arch")], 2 * w, 0.3, 0.5)
        k.poly(sand, T(-w, 24), T(w, 24), T(w, 29), T(-w, 29))
        clock(k, T, 0, 26.6, 1.7)
        ledge(k, trim, T, -w - 0.8, w + 0.8, 28.8, 0.8, 0.9)
        for s in (-1, 1):
            k.pipe(trim, [T(s * w, 17, 0), T(s * w, 28.8, 0)], 0.42, 6)
        k.arch(sand, T, -2.4, 2.4, 29.6, 34.6, 0, 1.0, 32.2, 30.2, 0.4, 8, (0.2, 0.15), tone("shade", 0x3E3630)) if False else None
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(trim, [(x + math.cos(a) * 2.5, 29.6, z + math.sin(a) * 2.5), (x + math.cos(a) * 2.5, 34, z + math.sin(a) * 2.5)], 0.26, 6)
    k.turned(tone("shade", 0x3E3630), [(1.7, 29.6), (1.7, 34)], 8, (x, 0, z))
    k.turned(trim, [(3.0, 33.8), (3.2, 34.3), (2.8, 34.8)], 16, (x, 0, z), angle=25)
    dome(k, copper, 2.7, (x, 34.8, z), 1.15, 18, 0.3)
    k.pipe(trim, [(x, 38, z), (x, 41, z)], [0.12, 0.03], 5)
    F = facing(27, -4, 1, 0)
    k.box(trim, (18, 0.6, 4.6), (0, 4.6, 2.2), F)
    return k.node("forum-melbourne", 7.0, 0.46, 12)


def beach_boxes():
    # Brighton's bathing boxes: twenty wooden huts shoulder to shoulder on the sand, each under its own gable and painted its owner's way. x toward the bay.
    k = Kit()
    rnd = random.Random(11)
    paints = [0x2F6FB5, 0xE23B2E, 0xF5C52C, 0x2F9A6A, 0xF08A2A, 0x7FC4DC, 0xE86FA0, 0x5B4A9A, 0xF4F1E6, 0x1F8A8A, 0xC8D94A, 0x26406E]
    tin, white, stump = tone("bb_tin", 0xC3C8CA, 0.5, 0.2), tone("bb_white", 0xF6F4EC), tone("bb_stump", 0x8A7A66)
    old = None
    for i in range(20):
        a = rnd.choice([p for p in paints if p != old])
        b = rnd.choice([p for p in paints if p != a])
        old = a
        A, B = tone("bb_%06x" % a, a, 0.75), tone("bb_%06x" % b, b, 0.75)
        z, w, l, y0, y1 = (i - 9.5) * 2.75, 1.15, 1.5, 0.55, 2.7 + rnd.uniform(-0.1, 0.2)
        for p in (-1, 1):
            for q in (-1, 1):
                k.box(stump, (0.2, y0 + 0.5, 0.2), (p * 1.3, -0.5, z + q * 0.95))
        F, G = facing(l, z, 1, 0), facing(-l, z, -1, 0)
        kind = i % 5
        if kind in (0, 3):
            # Stripes, upright or across.
            for j in range(6):
                if kind == 0:
                    k.box((A, B)[j % 2], (w / 3, y1 - y0, 0.06), ((j - 2.5) * w / 3, y0, 0), F)
                else:
                    k.box((A, B)[j % 2], (2 * w, (y1 - y0) / 6, 0.06), (0, y0 + j * (y1 - y0) / 6, 0), F)
        elif kind == 2:
            # A sun coming up.
            k.box(A, (2 * w, y1 - y0, 0.06), (0, y0, 0), F)
            for j in range(7):
                t = math.pi * (j + 0.5) / 7
                k.poly(B, F(0, y0 + 0.1, 0.05), F(math.cos(t - 0.13) * 1.05, y0 + 0.1 + math.sin(t - 0.13) * 1.7, 0.05), F(math.cos(t + 0.13) * 1.05, y0 + 0.1 + math.sin(t + 0.13) * 1.7, 0.05))
        else:
            k.box(A, (2 * w, y1 - y0, 0.06), (0, y0, 0), F)
            for s in (-1, 1):
                k.box(white if kind == 1 else B, (0.8, 1.9, 0.05), (s * 0.42, y0 + 0.1, 0.04), F)
        k.poly(A, G(-w, y0), G(w, y0), G(w, y1), G(-w, y1))
        for s in (-1, 1):
            S = facing(0, z + s * w, 0, s)
            k.poly(A if kind != 3 else B, S(-l, y0), S(l, y0), S(l, y1), S(-l, y1))
            k.add(tin if i % 3 else B, [(l + 0.2, y1 - 0.12, z + s * (w + 0.16)), (-l - 0.2, y1 - 0.12, z + s * (w + 0.16)), (-l - 0.2, y1 + 0.85, z), (l + 0.2, y1 + 0.85, z)], [(0, 1, 2, 3)], 10)
            k.pipe(white, [(l + 0.22, y1 - 0.12, z + s * (w + 0.16)), (l + 0.22, y1 + 0.85, z)], 0.07, 4)
        for H in (F, G):
            k.poly(B if kind != 3 else A, H(-w, y1, 0.03), H(w, y1, 0.03), H(0, y1 + 0.8, 0.03))
        k.poly(stump, (-l, y0, z - w), (l, y0, z - w), (l, y0, z + w), (-l, y0, z + w))
        for j in range(3):
            k.box(stump, (0.34, 0.06, 0.9), (l + 0.2 + j * 0.32, y0 - 0.14 - j * 0.17, z))
    return k.node("brighton-boxes", 3.0, 0.55, 12)


BUILD = {
    "flinders-street-station": flinders_street_station, "st-pauls-melbourne": st_pauls, "st-patricks-melbourne": st_patricks, "royal-exhibition-building": royal_exhibition,
    "parliament-melbourne": parliament, "shrine-of-remembrance": shrine, "mcg": mcg, "state-library-victoria": state_library, "melbourne-town-hall": town_hall, "ngv-international": ngv,
    "federation-square": federation_square, "arts-centre-melbourne": arts_centre, "hamer-hall": hamer_hall, "eureka-tower": eureka, "australia-108": australia_108, "rialto-towers": rialto,
    "southern-cross-station": southern_cross, "luna-park-melbourne": luna_park, "palais-theatre": palais, "forum-melbourne": forum, "brighton-boxes": beach_boxes,
}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])
