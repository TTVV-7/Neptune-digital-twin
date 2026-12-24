"""The bus station at the George Washington Bridge, all raw concrete struts, with fourteen great louvred wings on its roof. For City Drive: new-york.py makes it.
Metres, y up, +x to Broadway, +z to West 178th Street; its outline is the city's own (NYC Open Data), the rest from photos anyone may look at.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_harbor import words  # noqa: E402
from new_york_midtown import y  # noqa: E402

RING = [(53.5, 34.5), (63.6, 6.0), (54.1, -22.6), (-71.5, -23.2), (-81.8, 6.0), (-71.5, 34.5)]      # ( x, z ), from the south-east corner round by Broadway
MID, HALF = 5.65, 28.85


def bridge_bus_station():
    k = Kit()
    conc, conc2, under, floor = mat("gs_stone", 0xA59A87, 0.88), mat("gs_base", 0x8F8574, 0.9), mat("gs_soffit", 0x7B7264, 0.92), mat("gs_deck", 0x6E6A63, 0.92)
    blue, blue2, glass, pane, frame = mat("gs_band_glass", 0x8FC6DA, 0.22, 0.05), mat("gs_band_glass2", 0x7FB6CC, 0.22, 0.05), mat("gs_shop_pane", 0x55707C, 0.12, 0.35), mat("gs_dark", 0x39454C, 0.14, 0.35), mat("gs_frame", 0x8D9296, 0.4, 0.6)
    louvre, dark, panel, roof, sign = mat("gs_louvre", 0xA9A28F, 0.7), mat("gs_inside", 0x4A4640, 0.95), mat("gs_panel", 0xDDDCD6, 0.6), mat("gs_roof", 0x8C8475, 0.9), mat("gs_letters", 0xE8E6DF, 0.45, 0.3)
    poster, poster2, lamp, black, yellow = mat("gs_poster", 0x2E6C9C, 0.6), mat("gs_poster2", 0xE08A48, 0.6), mat("gs_lamp_beam_w", 0xFFF3DC, 0.4), mat("gs_plinth", 0x33343A, 0.6), mat("gs_yellow", 0xE8B629, 0.6)
    rnd = random.Random(1963)
    # Heights over Broadway's pavement: the shops' top, the concrete band and the blue glass on it, the roof's slab.
    SHOP, B0, B1, G1, R0, R1 = 3.5, 8.5, 10.4, 13.0, 17.5, 18.2

    def side(i, out=0.0):
        (x0, z0), (x1, z1) = RING[i], RING[(i + 1) % 6]
        long = math.hypot(x1 - x0, z1 - z0)
        ax, az = (x1 - x0) / long, (z1 - z0) / long
        # ( Seen from outside, s runs to the right: from the ring's next corner to this one. )
        ox, oz = az, -ax
        if (x0 + x1) / 2 * ox + ((z0 + z1) / 2 - MID) * oz < 0:
            ox, oz = -ox, -oz
        along = (oz, -ox)
        first = (x1, z1) if along[0] * ax + along[1] * az < 0 else (x0, z0)
        return Frame((first[0] + ox * out, 0, first[1] + oz * out), along, (ox, oz)), long

    def bar(m, F, a, b, w, d0=-0.45, d1=0.45):
        """A flat strut of concrete from ( s, v ) to ( s, v ), w wide in the wall's own face."""
        (s0, v0), (s1, v1) = a, b
        t = w / 2 * math.hypot(s1 - s0, v1 - v0) / max(0.01, abs(v1 - v0)) if abs(v1 - v0) > 0.6 else None
        if t is None:
            q = [(s0, v0 - w / 2), (s1, v1 - w / 2), (s1, v1 + w / 2), (s0, v0 + w / 2)]
        else:
            q = [(s0 - t, v0), (s0 + t, v0), (s1 + t, v1), (s1 - t, v1)]
            if v1 < v0:
                q = q[::-1]
                q = [q[1], q[0], q[3], q[2]] if False else [(s1 - t, v1), (s1 + t, v1), (s0 + t, v0), (s0 - t, v0)]
        front, back = [F(s, y(v), d1) for s, v in q], [F(s, y(v), d0) for s, v in q]
        k.poly(m, *front); k.poly(m, *back[::-1])
        for i in range(4):
            j = (i + 1) % 4
            k.poly(m, front[j], front[i], back[i], back[j])

    def beam(m, a, b, w, h):
        """A bar of concrete between two points of the world, w wide on the level and h deep."""
        dx, dz = b[0] - a[0], b[2] - a[2]
        l = math.hypot(dx, dz) or 1
        px, pz = dz / l * w / 2, -dx / l * w / 2
        A = [(a[0] + px, a[1], a[2] + pz), (a[0] - px, a[1], a[2] - pz), (a[0] - px, a[1] + h, a[2] - pz), (a[0] + px, a[1] + h, a[2] + pz)]
        Bq = [(b[0] + px, b[1], b[2] + pz), (b[0] - px, b[1], b[2] - pz), (b[0] - px, b[1] + h, b[2] - pz), (b[0] + px, b[1] + h, b[2] + pz)]
        for i in range(4):
            j = (i + 1) % 4
            k.poly(m, A[i], A[j], Bq[j], Bq[i])

    # The bands right round it: concrete below, blue glass above; open where the buses come in off the bridge.
    ramps = {3: [], 4: []}
    for i in range(6):
        F, long = side(i)
        n = max(2, round(long / 5))
        gates = []
        if i in (3, 4):
            for z in (-15.5, 23.5):
                p = min(((abs(F(s / 4, 0, 0)[2] - z), s / 4) for s in range(int(long * 4))), key=lambda q: q[0])
                if p[0] < 0.3:
                    gates.append(p[1])
        for a, b in zip([j / n for j in range(n)], [(j + 1) / n for j in range(n)]):
            s0, s1 = a * long, b * long
            for v0, v1, d in ((B0, (B0 + B1) / 2, 0.55), ((B0 + B1) / 2, B1, 0.55)):
                k.poly(conc, F(s0, y(v0), d), F(s1, y(v0), d), F(s1, y(v1), d), F(s0, y(v1), d))
            k.poly(conc, F(s0, y(B1), d), F(s1, y(B1), d), F(s1, y(B1), 0.1), F(s0, y(B1), 0.1))
            k.poly(under, F(s0, y(B0), -1.2), F(s1, y(B0), -1.2), F(s1, y(B0), 0.55), F(s0, y(B0), 0.55))
        m = round(long / 1.12)
        for j in range(m):
            s0, s1 = j / m * long, (j + 1) / m * long
            if any(abs((s0 + s1) / 2 - g) < 3.9 for g in gates):
                continue
            k.poly(blue if rnd.random() < 0.7 else blue2, F(s0, y(B1), 0.12), F(s1, y(B1), 0.12), F(s1, y(G1), 0.12), F(s0, y(G1), 0.12))
            k.poly(blue2, F(s1, y(B1), 0.0), F(s0, y(B1), 0.0), F(s0, y(G1), 0.0), F(s1, y(G1), 0.0))
            k.box(frame, (0.07, G1 - B1, 0.1), (s0, y(B1), 0.13), F)
        cuts = [0.0] + [v for g in gates for v in (g - 3.9, g + 3.9)] + [long]
        for a, b in zip(cuts[::2], cuts[1::2]):
            k.box(frame, (b - a, 0.16, 0.34), ((a + b) / 2, y(G1), 0.06), F)

    # ---- The two long sides: a zigzag of struts above the band, another below it, louvres and white panels between.
    N = 14
    for i, street in ((2, "north"), (5, "south")):
        F, long = side(i)
        P = long / N
        # ( Which way x runs along it: the avenue passes under its west end. )
        west = F(0, 0, 0)[0] < F(long, 0, 0)[0]
        X = lambda s: F(s, 0, 0)[0]  # noqa: E731
        for j in range(N + 1):
            c = j * P
            for e in (-1, 1):
                top = c + e * P / 2
                if 0 <= top <= long:
                    bar(conc, F, (c + e * 0.35, B1 - 0.1), (top - e * 0.35, R0), 0.95, -0.6, 0.62)
            k.box(conc, (1.9, B1 - B0, 0.3), (max(0.9, min(long - 0.9, c)), y(B0), 0.6), F)
            if X(c) < -52:
                continue
            for e in (-1, 1):
                foot = c + e * P / 2
                if 0 <= foot <= long and X(foot) > -57:
                    bar(conc, F, (foot - e * 0.4, SHOP + 0.35), (c + e * 0.5, B0 + 0.1), 1.05, -0.4, 0.66)
        for j in range(N):
            a, b = j * P, (j + 1) * P
            if min(X(a), X(b)) < -57:
                continue
            c = (a + b) / 2
            low = -0.6
            # The wall set back behind the struts: under the band a white panel, a point downward; louvres either side of it.
            white = rnd.random() < (0.75 if X(c) > 0 else 0.3)
            k.poly(panel if white else dark, F(c, y(SHOP + 0.5), 0.05), F(b, y(B0), 0.05), F(a, y(B0), 0.05))
            for s0, s1 in ((a, c), (b, c)):
                q = [F(s0, y(low), 0.05), F(s1, y(low), 0.05), F(s1, y(SHOP + 0.5), 0.05), F(s0, y(B0), 0.05)]
                k.poly(panel if rnd.random() < 0.25 else dark, *(q if s0 < s1 else q[::-1]))
            if white:
                for w in (0.33, 0.67):
                    v = mix(SHOP + 0.5, B0, w)
                    k.box(frame, (w * P, 0.05, 0.05), (c, y(v), 0.08), F)
                k.box(frame, (0.05, B0 - SHOP - 0.6, 0.05), (c, y(SHOP + 0.6), 0.08), F)
            else:
                for v in range(1, 12):
                    t = v / 12
                    k.box(louvre, (t * P * 0.94, 0.2, 0.18), (c, y(mix(SHOP + 0.5, B0, t)), 0.16), F)
            for s0 in (a, b):
                e = 1 if s0 == a else -1
                for v in range(1, 10):
                    t = v / 10
                    w = P / 2 * (1 - t) * 0.93
                    k.box(louvre, (w, 0.2, 0.18), (s0 + e * w / 2, y(mix(SHOP + 0.5, B0, t)), 0.16), F)
            # The street's own floor: shops toward Broadway, plain wall and doors up the hill.
            if X(c) > -14:
                k.box(conc2, (P, 0.55, 0.5), (c, y(SHOP), 0.72), F)
                k.box(black, (P - 0.7, 0.7, 0.2), (c, y(-0.4), 0.85), F)
                kinds = rnd.sample([poster, glass, glass, poster2 if rnd.random() < 0.4 else poster], 3)
                for g, m in enumerate(kinds):
                    w = (P - 1.2) / 3
                    k.box(m, (w - 0.14, SHOP - 0.75, 0.14), (a + 0.6 + (g + 0.5) * w, y(0.35), 0.78), F)
                    if m is glass:
                        k.box(frame, (0.07, SHOP - 0.75, 0.1), (a + 0.6 + (g + 0.5) * w, y(0.35), 0.86), F)
                        k.box(frame, (w - 0.14, 0.07, 0.1), (a + 0.6 + (g + 0.5) * w, y(2.5), 0.86), F)
            else:
                k.box(conc2, (P, SHOP + 3.6, 0.35), (c, y(-3.6), 0.55), F)
                if rnd.random() < 0.5:
                    k.box(frame, (2.6, 2.5, 0.1), (c, y(0.9 if X(c) > -30 else 1.7), 0.74), F)

    # ---- Its two ends, that come to a point: struts over them too; Broadway's a hall of glass.
    for i in (0, 1, 3, 4):
        F, long = side(i)
        n = 3
        P = long / n
        for j in range(n + 1):
            for e in (-1, 1):
                top = j * P + e * P / 2
                if 0 <= top <= long and not (i in (3, 4)):
                    bar(conc, F, (j * P + e * 0.35, B1 - 0.1), (top - e * 0.35, R0), 0.95, -0.6, 0.62)
        if i in (0, 1):
            m = 11
            for j in range(m):
                a, b = j / m * long, (j + 1) / m * long
                for v0, v1, t in ((0.55, 3.6, glass), (3.7, 6.2, glass if j % 3 else pane), (6.3, B0, pane)):
                    k.poly(t, F(a, y(v0), -0.9), F(b, y(v0), -0.9), F(b, y(v1), -0.9), F(a, y(v1), -0.9))
                k.box(frame, (0.12, B0, 0.2), (a, y(0), -0.85), F)
            for v, h in ((-0.6, 1.15), (3.6, 0.12), (6.2, 0.12)):
                k.box(black if h > 1 else frame, (long, h, 0.24), (long / 2, y(v), -0.85), F)
            k.poly(under, F(0, y(B0 - 0.02), -1.0), F(long, y(B0 - 0.02), -1.0), F(long, y(B0 - 0.02), 0.5), F(0, y(B0 - 0.02), 0.5))
            for j in range(7):
                k.box(lamp, (0.3, 0.05, 0.3), ((j + 0.5) / 7 * long, y(B0 - 0.09), -0.3), F)
            for s in (0.6, long - 0.6):
                k.box(conc, (1.3, B0 + 0.6, 1.3), (s, y(-0.6), -0.3), F)
    # Its name, where the shops' sign was; the porch below it, one sheet of concrete folded like a paper boat.
    F, long = side(1)
    words(k, sign, F, "GEORGE WASHINGTON BRIDGE", long / 2, B0 + 0.48, 0.95, 0.62, 0.2)
    F, long = side(0)
    words(k, sign, F, "BUS STATION", long / 2, B0 + 0.48, 0.95, 0.62, 0.2)
    px, pz = RING[1]
    C = Frame((px, 0, pz), (0, -1), (1, 0))
    up, dn = 4.5, 3.4
    pts = {"a": (-7.5, up, 2.4), "b": (0, dn, 3.6), "c": (7.5, up, 2.4), "d": (-7.5, up, -3.4), "e": (0, dn - 0.2, -3.0), "f": (7.5, up, -3.4)}
    p = {n_: C(s, y(v), d) for n_, (s, v, d) in pts.items()}
    q = {n_: C(s, y(v + 0.35), d) for n_, (s, v, d) in pts.items()}
    for a, b, c, d in (("a", "b", "e", "d"), ("b", "c", "f", "e")):
        k.poly(conc, q[a], q[b], q[c], q[d]); k.poly(under, p[d], p[c], p[b], p[a])
    for a, b in (("a", "b"), ("b", "c"), ("c", "f"), ("d", "a")):
        k.poly(conc, p[a], p[b], q[b], q[a])
    for s in (-3.2, 3.2):
        k.box(conc, (0.7, 3.9, 0.7), (s, y(0), -1.2), C, 1.25)

    # ---- The avenue that runs under its west end: a roof over it, walls both sides, lamps.
    zs = [mix(-23.2, 34.5, i / 8) for i in range(9)]
    east, west_ = (lambda z: mix(-54.2, -57.0, (z + 23.2) / 57.7)), (lambda z: mix(-71.3, -71.6, (z + 23.2) / 57.7))
    for z0, z1 in zip(zs, zs[1:]):
        k.poly(under, (west_(z0), y(B0 + 0.1), z0), (east(z0), y(B0 + 0.1), z0), (east(z1), y(B0 + 0.1), z1), (west_(z1), y(B0 + 0.1), z1))
        k.poly(conc2, (east(z0), y(-1), z0), (east(z1), y(-1), z1), (east(z1), y(B0 + 0.1), z1), (east(z0), y(B0 + 0.1), z0))
        k.poly(conc2, (west_(z1), y(-1), z1), (west_(z0), y(-1), z0), (west_(z0), y(B0 + 0.1), z0), (west_(z1), y(B0 + 0.1), z1))
        zc = (z0 + z1) / 2
        beam(conc2, (west_(z0), y(B0 - 0.6), z0), (east(z0), y(B0 - 0.6), z0), 0.7, 0.7)
        for f in (0.3, 0.7):
            k.box(lamp, (0.3, 0.06, 1.2), (mix(west_(zc), east(zc), f), y(B0), zc))
    for z, e in ((-23.2, -1), (34.5, 1)):
        a, b = (west_(z), z), (east(z), z)
        k.poly(conc, *([(a[0], y(B0 - 0.2), z), (b[0], y(B0 - 0.2), z), (b[0], y(B0 + 0.3), z), (a[0], y(B0 + 0.3), z)][::e]))
    for z, x0 in ((-23.0, -54.4), (34.3, -57.1)):
        k.box(conc, (-53.2 - x0, B0 + 3.6, 0.7), ((x0 - 53.2) / 2, y(-3.6), z))
    # ( The wedge beyond it, shut: louvres over a plain wall. )
    for i in (3, 4):
        F, long = side(i)
        k.poly(dark, F(0, y(-1), 0.0), F(long, y(-1), 0.0), F(long, y(B0), 0.0), F(0, y(B0), 0.0))
        k.box(conc2, (long, 5.0, 0.4), (long / 2, y(-1), 0.1), F)
        for v in range(12):
            k.box(louvre, (long - 1.2, 0.2, 0.18), (long / 2, y(4.2 + v * 0.35), 0.12), F)
        for s in (0.5, long / 3, long * 2 / 3, long - 0.5):
            k.box(conc, (0.9, B0 + 1, 0.8), (s, y(-1), 0.1), F)

    # ---- The buses' floor, open under the roof; a dark core set back in it.
    inner = lambda f: [(MIDX + (px - MIDX) * f[0], MID + (pz - MID) * f[1]) for px, pz in RING]  # noqa: E731
    MIDX = -9.0
    fl = inner((0.99, 0.99))
    k.poly(floor, *[(px, y(B1 + 0.6), pz) for px, pz in (fl if sum(fl[i][0] * fl[(i + 1) % 6][1] - fl[(i + 1) % 6][0] * fl[i][1] for i in range(6)) < 0 else fl[::-1])])
    co = inner((0.86, 0.74))
    for i in range(6):
        a, b = co[i], co[(i + 1) % 6]
        n = 6
        for j in range(n):
            p0, p1 = (mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)), (mix(a[0], b[0], (j + 1) / n), mix(a[1], b[1], (j + 1) / n))
            cxm, czm = (p0[0] + p1[0]) / 2 - MIDX, (p0[1] + p1[1]) / 2 - MID
            flip = (p1[1] - p0[1]) * cxm - (p1[0] - p0[0]) * czm > 0
            if not flip:
                p0, p1 = p1, p0
            k.poly(dark if j % 3 else conc2, (p1[0], y(B1), p1[1]), (p0[0], y(B1), p0[1]), (p0[0], y(R0), p0[1]), (p1[0], y(R0), p1[1]))
    for j in range(16):
        x = mix(-62, 44, j / 15)
        for z in (-21.0, 32.3):
            k.box(lamp, (1.3, 0.05, 0.16), (x, y(R0 - 0.5), z * 0.93 + 0.4))
            if j % 2:
                k.box(yellow, (0.5, 1.0, 0.5), (x + 2.0, y(B1 + 0.6), MID + (z - MID) * 0.86))

    # ---- The roof: a thin slab with its edge out over the struts, beams under it, and seven folded wings to a side.
    out = 1.7
    rim = []
    for i in range(6):
        (x0, z0) = RING[i]
        d = math.hypot(x0 + 9, z0 - MID)
        rim.append((x0 + (x0 + 9) / d * out * 1.35, z0 + (z0 - MID) / d * out * 1.35))
    rim[1], rim[4] = (RING[1][0] + 2.0, 6.0), (RING[4][0] - 2.0, 6.0)
    for i in range(6):
        a, b = rim[i], rim[(i + 1) % 6]
        n = 18 if i in (2, 5) else 5
        for j in range(n):
            p0, p1 = (mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)), (mix(a[0], b[0], (j + 1) / n), mix(a[1], b[1], (j + 1) / n))
            q0, q1 = [(MIDX + (p_[0] - MIDX) * 0.9, MID + (p_[1] - MID) * 0.8) for p_ in (p0, p1)]
            quad = [(p1[0], y(R0), p1[1]), (p0[0], y(R0), p0[1]), (p0[0], y(R1), p0[1]), (p1[0], y(R1), p1[1])]
            cxm, czm = (p0[0] + p1[0]) / 2 - MIDX, (p0[1] + p1[1]) / 2 - MID
            turn = (p1[1] - p0[1]) * cxm - (p1[0] - p0[0]) * czm > 0
            k.poly(conc, *(quad if turn else quad[::-1]))
            for h, m, ups in ((R0, under, False), (R1, roof, True)):
                w = [(p0[0], y(h), p0[1]), (p1[0], y(h), p1[1]), (q1[0], y(h), q1[1]), (q0[0], y(h), q0[1])]
                area = sum(w[g][0] * w[(g + 1) % 4][2] - w[(g + 1) % 4][0] * w[g][2] for g in range(4))
                k.poly(m, *(w if (area < 0) == ups else w[::-1]))
    inn = [(MIDX + (px - MIDX) * 0.9, MID + (pz - MID) * 0.8) for px, pz in rim]
    s_ = sum(inn[i][0] * inn[(i + 1) % 6][1] - inn[(i + 1) % 6][0] * inn[i][1] for i in range(6))
    k.poly(roof, *[(px, y(R1), pz) for px, pz in (inn if s_ < 0 else inn[::-1])]); k.poly(under, *[(px, y(R0), pz) for px, pz in (inn[::-1] if s_ < 0 else inn)])

    W = 125.3 / 14
    LOW, HIGH = 0.95, 6.6
    for f in range(7):
        cx = -71.5 + W * (2 * f + 1)
        for e in (-1, 1):
            tip = MID + e * (HALF + 0.9)
            r = 1.75
            left, right = (cx - W + 0.12, MID + e * 0.35), (cx + W - 0.12, MID + e * 0.35)
            # The round nose, leaning out a little as it rises; from its two shoulders a side runs in to the middle of the roof.
            arc = [(math.cos(math.pi * i / 10) * -r, math.sin(math.pi * i / 10) * r) for i in range(11)]
            nose = lambda v: [(cx + ax * mix(1.0, 1.12, v), tip - e * r + e * az * mix(1.0, 1.12, v) + e * 0.5 * v) for ax, az in arc]  # noqa: E731
            rows = [[(px, y(R1 + HIGH * v), pz) for px, pz in nose(v)] for v in (0, 0.25, 0.5, 0.75, 1.0)]
            k.grid(conc, rows if e < 0 else [row[::-1] for row in rows], angle=40)
            # The sheet over it, from the nose down to the middle, its edge out over the sides.
            top = [(px + (0.35 if px > cx else -0.35 if px < cx else 0), y(R1 + HIGH), pz + e * 0.4) for px, pz in nose(1.0)]
            low = [(mix(left[0] - 0.05, right[0] + 0.05, i / 10), y(R1 + LOW), MID + e * 0.05) for i in range(11)]
            rows = [[tuple(mix(a, b, w) for a, b in zip(p0, p1)) for p0, p1 in zip(top, low)] for w in (0, 0.25, 0.5, 0.75, 1.0)]
            k.grid(roof, [row[::-1] for row in rows] if e < 0 else rows, angle=30)
            thin = [[(px, py - 0.42, pz) for px, py, pz in row] for row in rows]
            k.grid(under, thin if e < 0 else [row[::-1] for row in thin], angle=30)
            k.grid(conc, [top, thin[0]] if e < 0 else [thin[0], top], angle=40)
            for col in (0, 10):
                a_, b_ = [row[col] for row in rows], [row[col] for row in thin]
                k.grid(conc, [a_, b_] if (col == 0) == (e < 0) else [b_, a_], angle=40)
            # Its two sides: a truss of concrete, louvres between its bars by the nose, glass further in.
            for h_, (bx, bz) in ((-1, left), (1, right)):
                ax, az = cx + h_ * r, tip - e * r
                long = math.hypot(bx - ax, bz - az)
                al = ((bx - ax) / long, (bz - az) / long)
                on = (al[1], -al[0])
                if on[0] * h_ < 0:
                    on = (-on[0], -on[1])
                S = lambda s, v, d, ax=ax, az=az, al=al, on=on: (ax + al[0] * s + on[0] * d, y(R1 + v), az + al[1] * s + on[1] * d)  # noqa: E731
                hi = lambda s, long=long: mix(HIGH - 0.35, LOW - 0.25, s / long)  # noqa: E731
                rt = al[0] * on[1] - al[1] * on[0] < 0   # does s run to a viewer's right?
                face = lambda m, *p_, S=S, rt=rt: k.poly(m, *[S(*c) for c in (p_ if rt else p_[::-1])])  # noqa: E731
                cells, s = [], 0.0
                while s < long - 2.2:
                    step = max(1.5, hi(s) * 0.92)
                    cells.append((s, min(long, s + step))); s += step
                face(conc, (0, 0, -0.3), (long, 0, -0.3), (long, hi(long), -0.3), (0, hi(0), -0.3))
                for c_, (s0, s1) in enumerate(cells):
                    sm = (s0 + s1) / 2
                    m = dark if c_ < 2 else pane
                    face(m, (s0, 0.3, -0.12), (s1, 0.3, -0.12), (s1, hi(s1), -0.12), (s0, hi(s0), -0.12))
                    if c_ < 2:
                        for v in range(1, 13):
                            h = 0.3 + v * 0.42
                            if h > hi(sm) - 0.2:
                                break
                            t = h / hi(sm)
                            # ( Between the two bars that rise to the middle, and over them at either side. )
                            for u0, u1 in ((s0 + (sm - s0) * t + 0.2, s1 - (s1 - sm) * t - 0.2), (s0 + 0.2, s0 + (sm - s0) * t - 0.25), (s1 - (s1 - sm) * t + 0.25, s1 - 0.2)):
                                if u1 - u0 > 0.3:
                                    face(louvre, (u0, h - 0.16, 0.12), (u1, h - 0.16, 0.12), (u1, h + 0.1, -0.08), (u0, h + 0.1, -0.08))
                    for (sa, va), (sb, vb) in (((s0, 0.2), (sm, hi(sm))), ((s1, 0.2), (sm, hi(sm)))):
                        w = 0.27
                        face(conc, (sa - w, va, 0.16), (sa + w, va, 0.16), (sb + w, vb, 0.16), (sb - w, vb, 0.16))
                        for g in (-w, w):
                            q_ = [(sa + g, va, 0.16), (sa + g, va, -0.12), (sb + g, vb, -0.12), (sb + g, vb, 0.16)]
                            face(under, *(q_ if g > 0 else q_[::-1]))
                    k.poly(conc, *[S(*c) for c in ([(s0, 0, 0.18), (s1, 0, 0.18), (s1, 0.42, 0.18), (s0, 0.42, 0.18)] if rt else [(s0, 0.42, 0.18), (s1, 0.42, 0.18), (s1, 0, 0.18), (s0, 0, 0.18)])])
                    face(conc, (s0, hi(s0) - 0.3, 0.18), (s1, hi(s1) - 0.3, 0.18), (s1, hi(s1) + 0.15, 0.18), (s0, hi(s0) + 0.15, 0.18))
                beam(under, (ax, y(R0 - 0.6), az), (bx, y(R0 - 0.6), bz), 0.6, 0.62)
    # A tower for the lifts and two thin flues on the roof's middle.
    for x, z in ((-20, MID + 1), (-26, MID - 1)):
        k.pipe(frame, [(x, y(R1), z), (x, y(R1 + 7.5), z)], 0.28, 8)
    return k.node("bridge-bus-station", reach=7.0, floor=0.42, rays=10, broad=True)
