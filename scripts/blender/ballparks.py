"""New York's two ballparks for City Drive (new-york.py makes them): each a ring of wall on its mapped outline, tiers of seats
round a real field's measures, and a way in for a car through the outfield.

Drawn north up: +x is north, +z east, from the middle they're given in src/drive-app/city/icon-places.js.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from vancouver import wall  # noqa: E402

G = 0.5  # (A landmark's own floor is sunk half a metre: landmarks.js.)


def struck(poly, c, a):
    """How far a line from c at an angle goes before it meets an outline ( x, z )."""
    ux, uz = math.cos(a), math.sin(a)
    best = None
    for i, p in enumerate(poly):
        q = poly[(i + 1) % len(poly)]
        ex, ez = q[0] - p[0], q[1] - p[1]
        d = ux * ez - uz * ex
        if abs(d) < 1e-9:
            continue
        wx, wz = p[0] - c[0], p[1] - c[1]
        t, s = (wx * ez - wz * ex) / d, (wx * uz - wz * ux) / d
        if t > 0 and -1e-6 <= s <= 1 + 1e-6 and (best is None or t < best):
            best = t
    return best


def clip(poly, nx, nz, d, keep=1):
    """An outline cut along a line."""
    out = []
    for i, p in enumerate(poly):
        q = poly[(i + 1) % len(poly)]
        a, b = (p[0] * nx + p[1] * nz - d) * keep, (q[0] * nx + q[1] * nz - d) * keep
        if a >= 0:
            out.append(p)
        if a * b < 0:
            t = a / (a - b)
            out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out


class Park:
    """A ballpark's measures: home plate, the way it looks out (a heading), its fences [ ( degrees right of that, m ) ]."""

    def __init__(self, k, outline, home, az, fences, gate, back=16.0, middle=62.0):
        self.k, self.az = k, math.radians(az)
        self.home = home
        u, v = (math.cos(self.az), math.sin(self.az)), (-math.sin(self.az), math.cos(self.az))
        self.at = lambda a, b: (home[0] + u[0] * a + v[0] * b, home[1] + u[1] * a + v[1] * b)
        half = math.sqrt(0.5)
        foul = lambda pole, side: [(half * (t - o), side * half * (t + o)) for t, o in ((0, back * 1.05), (24, 17.5), (48, 14), (72, 7.5), (pole - 4, 1.6))]  # noqa: E731
        right, left = fences[0][1], fences[-1][1]
        flat = [(-back, 0)] + foul(right, 1) + [(math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r) for a, r in fences] + foul(left, -1)[::-1]
        self.edge = [self.at(*p) for p in flat]
        self.c = self.at(middle, 0)
        self.poles = [self.at(math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r) for a, r in (fences[0], fences[-1])]
        turn = lambda p: math.atan2(p[1] - self.c[1], p[0] - self.c[0])  # noqa: E731
        # Round from the right field pole behind home to the left one, then the outfield.
        self.a0 = turn(self.poles[0])
        self.a1 = self.a0 + (turn(self.poles[1]) - self.a0) % TAU
        self.gate = math.radians(gate[0])
        self.gate = self.a1 + (self.gate - self.a1) % TAU
        self.open = math.radians(gate[1])
        # The way in cuts the outer wall: two corners more, and a bay that's a gateway.
        cut = [self.on(outline, self.gate + e * self.open) for e in (-1, 1)]
        self.outline = []
        for i, p in enumerate(outline):
            self.outline.append(p)
            q = outline[(i + 1) % len(outline)]
            on = sorted(((math.dist(p, c), c) for c in cut if abs(math.dist(p, c) + math.dist(c, q) - math.dist(p, q)) < 0.02))
            self.outline += [c for _, c in on]
        self.cut = cut

    def on(self, poly, a):
        r = struck(poly, self.c, a)
        return (self.c[0] + math.cos(a) * r, self.c[1] + math.sin(a) * r)

    def spot(self, a, r, y):
        return (self.c[0] + math.cos(a) * r, y, self.c[1] + math.sin(a) * r)

    def inner(self, a):
        return struck(self.edge, self.c, a)

    def outer(self, a):
        return struck(self.outline, self.c, a)

    def angles(self, a, b, step=5.0):
        n = max(1, round(math.degrees(b - a) / step))
        return [mix(a, b, i / n) for i in range(n + 1)]

    def decked(self, p):
        """Whether a spot on the outside wall is behind the big stands, not the outfield."""
        a = math.atan2(p[1] - self.c[1], p[0] - self.c[0])
        return (a - self.a0) % TAU < self.a1 - self.a0

    def tier(self, turns, r0, r1, y0, y1, rows, seat, floor, front=1.0, under=0.7, aisle=2, face=None):
        """Steps of seats between two distances ( of the angle ), their front wall, underside and aisles."""
        k = self.k
        lines = []
        for i in range(rows):
            lines += [(i / rows, i / rows), ((i + 1) / rows, i / rows)]
        lines.append((1, 1))
        k.grid(seat, [[self.spot(a, mix(r0(a), r1(a), f), mix(y0, y1, h)) for a in turns] for f, h in lines], angle=20)
        k.grid(face or floor, [[self.spot(a, r0(a) - o, y) for a in turns] for o, y in ((-0.25, y0), (-0.25, y0 + front), (0.0, y0 + front), (0.0, y0 - under))], angle=20)
        k.grid(floor, [[self.spot(a, r0(a), y0 - under) for a in turns], [self.spot(a, r1(a), y1 - under * 1.6) for a in turns]], angle=20)
        for a in (turns[0], turns[-1]):
            k.poly(floor, self.spot(a, r0(a), y0 - under), self.spot(a, r0(a), y0 + front), self.spot(a, r1(a), y1 + front), self.spot(a, r1(a), y1 - under * 1.6))
        for a in turns[1:-1:aisle]:
            e0, e1 = 0.6 / r0(a), 0.6 / r1(a)
            k.poly(floor, self.spot(a - e0, r0(a) + 0.3, y0 + 0.1), self.spot(a + e0, r0(a) + 0.3, y0 + 0.1), self.spot(a + e1, r1(a), y1 + 0.06), self.spot(a - e1, r1(a), y1 + 0.06))

    def ring(self, m, turns, line, angle=20):
        """A surface round part of the park: [ ( distance( angle ), y ) ]."""
        self.k.grid(m, [[self.spot(a, r(a) if callable(r) else r, y) for a in turns] for r, y in line], angle=angle)

    def field(self, fence, pad):
        """Grass cut in stripes, the dirt of the infield, the warning track, the lines, the mound and the poles."""
        k = self.k
        greens = [mat("park_grass_%d" % i, c, 0.95) for i, c in enumerate((0x4F8A3A, 0x5F9C46))]
        dirt, chalk, yellow = mat("park_dirt", 0xA8703F, 0.95), mat("park_chalk", 0xF4F2EA, 0.9), mat("park_pole", 0xE8C531, 0.6)
        y = G + 0.12
        lay = lambda m, pts, up: k.poly(m, *[(p[0], y + up, p[1]) for p in pts])  # noqa: E731
        lay(dirt, self.edge, 0.0)
        # (Everything but the track is grass, cut toward the outfield and back.)
        grass = [(self.c[0] + (p[0] - self.c[0]) * q, self.c[1] + (p[1] - self.c[1]) * q) for p in self.edge for q in (1 - 4.6 / math.dist(p, self.c),)]
        ux, uz = math.cos(self.az), math.sin(self.az)
        from_ = self.home[0] * ux + self.home[1] * uz
        for i in range(-3, 21):
            strip = clip(clip(grass, ux, uz, from_ + i * 6.5), ux, uz, from_ + (i + 1) * 6.5, -1)
            if len(strip) > 2:
                lay(greens[i % 2], strip, 0.05)
        # The infield: an arc of dirt 29 m from the mound, its grass diamond, the plate and the mound.
        arc = [(18.4 + math.cos(a) * 29, math.sin(a) * 29) for a in [math.radians(mix(-92, 92, i / 22)) for i in range(23)]]
        s = math.sqrt(0.5)
        within = [p for p in arc if abs(p[1]) <= p[0] + 3.2]
        lay(dirt, [self.at(*p) for p in [(-0.6, -2.6)] + within + [(-0.6, 2.6)]], 0.1)
        lay(greens[1], [self.at(*p) for p in ((4.0, 0), (4.0 + 15.4, 15.4), (4.0 + 30.8, 0), (4.0 + 15.4, -15.4))], 0.15)
        disc = lambda a, b, r, n=20: [self.at(a + math.cos(TAU * i / n) * r, b + math.sin(TAU * i / n) * r) for i in range(n)]  # noqa: E731
        lay(dirt, disc(0, 0, 4.2), 0.2)
        k.grid(dirt, [[(p[0], y + h, p[1]) for p in disc(18.4, 0, r)] for r, h in ((2.8, 0.18), (1.2, 0.42), (0.01, 0.44))], True, 40)
        for side, pole in ((1, self.poles[0]), (-1, self.poles[1])):
            a, b = self.home, pole
            w = math.dist(a, b)
            nx, nz = -(b[1] - a[1]) / w * 0.09, (b[0] - a[0]) / w * 0.09
            lay(chalk, [(a[0] - nx, a[1] - nz), (b[0] - nx, b[1] - nz), (b[0] + nx, b[1] + nz), (a[0] + nx, a[1] + nz)], 0.24)
            k.pipe(yellow, [(b[0], y, b[1]), (b[0], y + 21, b[1])], 0.14, 6)
            bx, bz = self.at(27.4 * s, side * 27.4 * s)
            k.box(chalk, (0.9, 0.12, 0.9), (bx, y + 0.24, bz))
        bx, bz = self.at(38.8, 0)
        k.box(chalk, (0.9, 0.12, 0.9), (bx, y + 0.24, bz))
        lay(chalk, [self.at(a, b) for a, b in ((0.25, -0.25), (0.25, 0.25), (-0.05, 0.25), (-0.3, 0), (-0.05, -0.25))], 0.25)
        # The fence round it, but for the way in; its padding.
        for a, b in ((self.a0, self.a1), (self.a1, self.gate - self.open), (self.gate + self.open, self.a0 + TAU)):
            self.ring(pad, self.angles(a, b, 4), [(lambda t: self.inner(t), G - 0.4), (lambda t: self.inner(t), G + fence), (lambda t: self.inner(t) + 0.35, G + fence), (lambda t: self.inner(t) + 0.35, G)])

    def screen(self, m, lit, r, wide, y0, y1, off=0.0):
        """A board over the outfield facing home: `off` degrees round from the middle."""
        k = self.k
        a = self.az + math.radians(off)
        x, _, z = self.spot(a, r, 0)
        F = Frame((x, 0, z), (-math.sin(a), math.cos(a)), (-math.cos(a), -math.sin(a)))
        k.box(m, (wide, y1 - y0, 2.0), (0, y0, -1.0), F)
        k.poly(lit, F(-wide / 2 + 0.5, y0 + 0.5, 0.06), F(wide / 2 - 0.5, y0 + 0.5, 0.06), F(wide / 2 - 0.5, y1 - 0.5, 0.06), F(-wide / 2 + 0.5, y1 - 0.5, 0.06))
        n = max(2, round(wide / 9))
        for i in range(n):
            k.box(m, (0.8, y0 - G, 1.0), (mix(-wide / 2 + 1.5, wide / 2 - 1.5, i / (n - 1)), G, -1.2), F)
        return F


def yankee_stadium():
    """Yankee Stadium in the Bronx: limestone all round, tall arches in threes, two gate towers with flaring cornices, the
    steel of the upper deck set back over it and the white scalloped frieze along its rim."""
    k = Kit()
    stone, trim = mat("bx_limestone", 0xCFC6B2, 0.85), mat("bx_trim", 0xDCD4C2, 0.85)
    dark, steel, white = mat("bx_glass", 0x2A333B, 0.2, 0.3), mat("bx_steel", 0x9BA5AB, 0.55, 0.3), mat("bx_white", 0xEFEEE8, 0.6)
    navy, seat, floor = mat("bx_navy", 0x1C2A4C, 0.7), mat("bx_seat", 0x27427A, 0.75), mat("bx_concrete", 0xB4B1A8, 0.9)
    board, lit, black = mat("bx_board", 0x1A2130, 0.6), mat("bx_lit", 0x3A5C94, 0.35, 0.0, 0x33558C, 0.5), mat("bx_black", 0x15191C, 0.8)
    outline = [(-134, -12), (-130, -12), (-127, -24), (-123, -36), (-119, -48), (-92, -101), (-82, -119), (-74, -130), (-64, -138), (-59, -142), (-47, -148), (-21, -154), (-14, -152), (2, -148), (11, -144), (23, -137), (109, -72), (116, -66), (122, -61), (122, 16), (93, 83), (73, 74), (62, 100), (52, 95), (31, 102), (28, 109), (-130, 38), (-132, 21), (-132, 10), (-136, 9)]
    P = Park(k, outline, (-26, -88), 75, [(45, 95.7), (33, 107.5), (22, 117.3), (11, 122), (0, 124.4), (-11, 124), (-22, 121.6), (-33, 111), (-45, 97)], (100, 3.6))
    H, L, back = G + 24.6, G + 15.2, 10.0

    def bay(F, a, b, high, door):
        # Between two broad piers: a plain storey with doors, three tall arches, a row of small windows, the cornice.
        pier = 1.25
        s0, s1 = a + pier, b - pier
        w = (s1 - s0) / 3
        base, foot, spring, top = G + 6.0, G + 7.2, (G + 16.2 if high > 20 else G + 10.2), (G + 18.8 if high > 20 else G + 12.6)
        k.poly(stone, F(a, -1.5), F(b, -1.5), F(b, base), F(a, base))
        for i in range(3):
            m = s0 + w * (i + 0.5)
            k.arch(stone, F, s0 + w * i, s0 + w * (i + 1), base, top, m, 1.22, spring, foot, 0.9, 5, None, dark)
            k.box(steel, (0.12, spring + 1.1 - foot, 0.1), (m, foot, -0.8), F)
            if door:
                k.box(dark, (1.9, 3.1, 0.08), (m, G, 0.02), F)
        if door:
            k.add(navy, [F(s0 + 0.2, G + 4.6, 0.05), F(s1 - 0.2, G + 4.6, 0.05), F(s1 - 0.2, G + 3.5, 1.7), F(s0 + 0.2, G + 3.5, 1.7), F(s0 + 0.2, G + 3.1, 1.7), F(s1 - 0.2, G + 3.1, 1.7)], [(0, 1, 2, 3), (3, 2, 5, 4)], 20)
        k.poly(stone, F(s0, top), F(s1, top), F(s1, high), F(s0, high))
        if high > 20:
            for i in range(5):
                m = mix(s0, s1, (i + 0.5) / 5)
                k.poly(dark, *[F(m + e * 0.55, y, 0.03) for e, y in ((-1, top + 1.0), (1, top + 1.0), (1, top + 2.9), (-1, top + 2.9))])
        for s in (a, b):
            e = 1 if s == a else -1
            k.poly(stone, F(s, base), F(s + e * pier, base), F(s + e * pier, high), F(s, high))
            k.box(trim, (pier * 0.9, high - 1.2, 0.55), (s + e * pier * 0.5, -0.2, 0.25), F)
        k.cornice(trim, F, a, b, [(0, base - 0.5), (0.3, base - 0.35), (0.3, base), (0, base + 0.15)], False)

    def side(p, q):
        F, h = wall(p, q, P.c)
        high = H if P.decked(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) else L
        if p in P.cut and q in P.cut:
            # The way in for whoever's driving: one wide arch, open to the field.
            k.arch(stone, F, -h, h, -1.5, high, 0, 4.6, G + 5.0, -1.5, 1.4, 14, (0.6, 0.3), None, True)
        elif 2 * h < 7:
            k.poly(stone, F(-h, -1.5), F(h, -1.5), F(h, high), F(-h, high))
        else:
            n = max(1, round(2 * h / 12.4))
            for i in range(n):
                bay(F, mix(-h, h, i / n), mix(-h, h, (i + 1) / n), high, i % 2 == 0)
        k.cornice(trim, F, -h - 0.1, h + 0.1, [(0, high - 1.5), (0.35, high - 1.35), (0.35, high - 0.8), (0.9, high - 0.35), (1.0, high + 0.1), (0.1, high + 0.35), (-0.5, high + 0.35), (-0.5, high - 0.9)], False)
    for i, p in enumerate(P.outline):
        side(p, P.outline[(i + 1) % len(P.outline)])

    def tower(p, q, w, out=1.8, top=G + 31.0):
        # A gate: three arches nearly its whole height, steps of moulding over them, the cornice flaring out on every side.
        F, _ = wall(p, q, P.c)
        h, edge = w / 2, 6.6
        k.poly(stone, F(-h, -1.5, out), F(-edge, -1.5, out), F(-edge, top, out), F(-h, top, out))
        k.poly(stone, F(edge, -1.5, out), F(h, -1.5, out), F(h, top, out), F(edge, top, out))
        k.poly(stone, F(-edge, G + 23.6, out), F(edge, G + 23.6, out), F(edge, top, out), F(-edge, top, out))
        O = Frame(F(0, 0, out - 0.5), F.t, F.n)
        for i in (-1, 0, 1):
            k.arch(stone, O, i * 4.4 - 2.2, i * 4.4 + 2.2, G + 7.4, G + 23.6, i * 4.4, 1.55, G + 20.2, G + 7.8, 1.6, 10, None, dark)
            for q_ in (-0.52, 0.52):
                k.box(steel, (0.12, 13.4, 0.12), (i * 4.4 + q_, G + 7.8, -1.45), O)
            for y in (G + 11.0, G + 14.2, G + 17.4, G + 20.2):
                k.box(steel, (3.0, 0.16, 0.12), (i * 4.4, y, -1.45), O)
            k.box(dark, (3.4, 4.6, 0.1), (i * 4.4, G, 0.0), O)
            k.box(trim, (0.5, 5.4, 0.5), (i * 4.4 - 2.2, G, 0.1), O)
        k.poly(stone, O(-edge, -1.5), O(edge, -1.5), O(edge, G + 7.4), O(-edge, G + 7.4))
        for j in range(4):
            k.box(trim, (13.6 - j * 0.5, 0.42, 0.7 - j * 0.12), (0, G + 23.8 + j * 0.55, out + 0.02), F)
        for e in (-1, 1):
            k.poly(stone, F(e * h, -1.5, out), F(e * h, -1.5, -7), F(e * h, top, -7), F(e * h, top, out))
            k.box(trim, (0.5, top - G - 2.0, 0.3), (e * (edge + 0.5), G, out), F)
        k.poly(stone, F(-h, H - 1, -7), F(h, H - 1, -7), F(h, top, -7), F(-h, top, -7))
        rim = [(-h, out), (h, out), (h, -7), (-h, -7)]
        rows = [[F(s + (0.0 if abs(s) < 0.01 else math.copysign(o, s)), y, d + (o if d > 0 else -o)) for s, d in rim] for o, y in ((0, top - 1.6), (0.35, top - 1.5), (0.35, top - 0.9), (2.7, top + 0.1), (2.9, top + 0.7), (0.0, top + 1.1))]
        k.grid(trim, rows, True, 20, True)
        # The canopy over its doors.
        k.box(black, (17.5, 0.5, 4.6), (0, G + 6.0, out + 2.3), F)
        for s in (-8.2, 8.2):
            k.pipe(black, [F(s, G + 6.4, out + 4.2), F(s, G + 9.6, out + 0.1)], 0.07, 4)
        for i in range(9):
            k.box(white, (0.35, 0.12, 3.8), (mix(-7.6, 7.6, i / 8), G + 5.92, out + 2.3), F)
    tower((-47, -148), (-21, -154), 27.0)
    tower((-134, -12), (-136, 9), 25.0)
    tower((109, -72), (122, -61), 21.0, 1.2)

    # Behind the big wall: the concourse's roof, a band of grey panels, the raking struts, the back of the top seats, all white.
    ring = P.angles(P.a0 - 0.02, P.a1 + 0.02, 4.4)
    out = P.outer
    rim = lambda o: (lambda a: out(a) - o)  # noqa: E731
    P.ring(floor, ring, [(rim(0.4), H - 0.8), (rim(back - 4), H - 0.8)])
    P.ring(steel, ring, [(rim(back - 4), H - 1), (rim(back - 4), H + 5.6), (rim(back), H + 5.6)])
    for y in (1.8, 3.6):
        P.ring(white, ring, [(rim(back - 4.06), H + y), (rim(back - 4.06), H + y + 0.18)])
    P.ring(steel, ring, [(rim(back), H + 5.6), (rim(back), H + 12.4)])
    P.ring(white, ring, [(rim(back - 4.6), H + 11.0), (rim(back - 5.4), H + 11.2), (rim(back - 5.4), H + 17.2), (rim(back - 4.4), H + 17.4), (rim(back + 6.5), H + 18.6), (rim(back + 6.5), H + 18.0), (rim(back - 4.6), H + 16.8), (rim(back - 4.6), H + 11.0)])
    for i, a in enumerate(ring):
        k.pipe(white, [P.spot(a, out(a) - back + 0.1, H + 5.6), P.spot(a, out(a) - back + 4.9, H + 11.2)], 0.3, 4)
        if i % 2 == 0:
            k.pipe(white, [P.spot(a, out(a) - back + 5.4, H + 17.2), P.spot(a, out(a) - back + 5.4, H + 24.5)], 0.09, 4)
            b = a + 0.012
            k.poly(navy if i % 4 else white, P.spot(a, out(a) - back + 5.4, H + 24.3), P.spot(b, out(b) - back + 5.4, H + 24.1), P.spot(b, out(b) - back + 5.4, H + 22.9), P.spot(a, out(a) - back + 5.4, H + 23.0))
    for a, b in zip(ring, ring[1:]):
        # A bank of lights, the ribs of the white panels, two scallops of the frieze.
        for f in (0.25, 0.5, 0.75):
            t = mix(a, b, f)
            k.pipe(steel, [P.spot(t, out(t) - back + 5.46, H + 11.3), P.spot(t, out(t) - back + 5.46, H + 17.1)], 0.07, 3, caps=False)
        p, q = P.spot(a, out(a) - back - 6.5, 0), P.spot(b, out(b) - back - 6.5, 0)
        F, h = wall((p[0], p[2]), (q[0], q[2]), P.c)
        n = max(1, round(2 * h / 4.4))
        for i in range(n):
            s0, s1 = mix(-h, h, i / n), mix(-h, h, (i + 1) / n)
            k.arch(white, F, s0, s1, H + 14.6, H + 18.2, (s0 + s1) / 2, (s1 - s0) / 2 - 0.28, H + 14.9, None, 0.3, 6, None, None, False, False)
            k.box(white, (0.5, 0.8, 0.2), (s0, H + 13.9, 0), F, 1.0)
        L_ = Frame(((p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2), F.t, F.n)
        k.box(steel, (2 * h * 0.82, 1.5, 0.5), (0, H + 18.9, -0.4), L_)
        for i in range(8):
            k.box(white, (0.62, 0.9, 0.1), (mix(-h * 0.74, h * 0.74, i / 7), H + 19.2, -0.7), L_)

    # The seats: field, main and terrace levels from pole to pole.
    turns = P.angles(P.a0 + 0.02, P.a1 - 0.02, 5)
    top_ = rim(back + 0.4)
    P.tier(turns, lambda a: P.inner(a) + 0.35, lambda a: top_(a) - 17, G + 1.3, G + 11.5, 8, seat, floor, 0.3)
    P.tier(turns, lambda a: top_(a) - 32, lambda a: top_(a) - 13, G + 15.0, G + 21.5, 5, seat, floor, 1.0, 1.0, 2, navy)
    P.tier(turns, lambda a: top_(a) - 22, top_, G + 25.5, G + 39.0, 9, seat, floor, 1.0, 1.4, 2, navy)
    P.ring(floor, turns, [(lambda a: top_(a) - 17, G + 11.5), (lambda a: top_(a) - 17, G + 15.6)])
    P.ring(dark, turns, [(lambda a: top_(a) - 13, G + 21.5), (lambda a: top_(a) - 13, G + 26.8)])
    # (The two ends of the big stands, over the poles.)
    for a in (turns[0], turns[-1]):
        k.poly(steel, *[P.spot(a, top_(a) - o, y) for o, y in ((13, G), (0, G), (0, H + 12.4), (0, G + 38), (13, G + 28))])
        k.poly(stone, *[P.spot(a, out(a) - o, y) for o, y in ((0.2, G), (13, G), (13, H - 0.8), (0.2, H - 0.8))])

    # The outfield: bleachers either side of a black wall for the batters to see the ball against, the big board over it.
    dim = math.radians(17)
    mid = P.a1 + (P.az - P.a1) % TAU
    for a, b in ((P.a1 + 0.02, mid - dim), (mid + dim, P.gate - P.open), (P.gate + P.open, P.a0 + TAU - 0.02)):
        t = P.angles(a, b, 5)
        P.tier(t, lambda a: P.inner(a) + 0.35, lambda a: min(P.inner(a) + 27, out(a) - 6), G + 2.6, G + 12.0, 8, seat, floor, 0.3, 0.7, 1)
        P.ring(floor, t, [(lambda a: min(P.inner(a) + 27, out(a) - 6), G + 11), (lambda a: min(P.inner(a) + 27, out(a) - 6), L - 1), (rim(0.4), L - 1)])
        for e in (a, b):
            k.poly(floor, *[P.spot(e, r, y) for r, y in ((P.inner(e), G), (out(e) - 0.5, G), (out(e) - 0.5, L - 1), (min(P.inner(e) + 27, out(e) - 6), L - 1), (P.inner(e), G + 2.6))])
    t = P.angles(mid - dim, mid + dim, 5)
    P.ring(black, t, [(lambda a: P.inner(a) + 6, G), (lambda a: P.inner(a) + 6, L - 1), (rim(0.4), L - 1)])
    r = P.inner(mid) + 20
    P.screen(board, lit, r, 32, L + 3, L + 22)
    for off, w in ((-19, 15), (19, 15)):
        P.screen(board, lit, r + 2, w, L + 3, L + 13, off)
    P.field(2.6, navy)
    return k.node("yankee-stadium", 14.0, 0.5, 10, True, True)


def citi_field():
    """Citi Field in Queens: the round brick front with its two tiers of arches trimmed in limestone, the long brick arcades
    running back from it, dark steel over them and the light towers standing up like bridge parts."""
    k = Kit()
    brick, stone = mat("qn_brick", 0x8E4B3A, 0.88), mat("qn_limestone", 0xD3C8B2, 0.85)
    dark, steel, panel = mat("qn_glass", 0x26323A, 0.18, 0.35), mat("qn_steel", 0x2C353C, 0.6, 0.4), mat("qn_panel", 0x3A464F, 0.65, 0.3)
    seat, floor, fence = mat("qn_seat", 0x1F4B3B, 0.75), mat("qn_concrete", 0xACA99F, 0.9), mat("qn_fence", 0x1D3F63, 0.7)
    board, lit, black, white = mat("qn_board", 0x1B2530, 0.6), mat("qn_lit", 0x4A6E8C, 0.35, 0.0, 0x3E6384, 0.5), mat("qn_black", 0x14191A, 0.8), mat("qn_white", 0xEDEDE8, 0.6)
    tip = [(-146 + math.cos(a) * 22.5, -42 + math.sin(a) * 22.5) for a in [math.radians(mix(131.6, 260, i / 7)) for i in range(8)]]
    outline = tip + [(56, -139), (60, -126), (52, -122), (62, -95), (71, -88), (100, -14), (94, -4), (92, 20), (100, 52), (116, 74), (9, 117), (-20, 129), (-26, 119), (-32, 121), (-78, 68)]
    P = Park(k, outline, (-58, -14), 13, [(45, 100.6), (33, 110), (22, 116), (11, 121), (0, 124.4), (-11, 120), (-22, 113), (-33, 108), (-45, 102)], (24, 4.0), 14.0, 60.0)
    H, L, back = G + 22.4, G + 12.6, 9.0
    front = lambda p, q: p in tip and q in tip  # noqa: E731

    def bay(F, a, b, high, big):
        m, w = (a + b) / 2, (b - a) / 2
        half = min(2.5, w - 1.05)
        # The street's own arches, dark behind; a band of limestone; the tall arches with their steel windows; the cornice.
        k.arch(brick, F, a, b, -1.5, G + 7.4, m, half, G + 3.6, -1.5, 1.4, 7, (0.42, 0.22), dark)
        k.box(stone, (0.7, 1.0, 0.35), (m, G + 3.6 + half - 0.25, 0.15), F, 1.15)
        k.box(stone, (2 * w, 0.9, 0.45), (m, G + 7.3, 0.1), F)
        for s in (a, b):
            k.box(stone, (1.7, 1.3, 1.0), (s, G - 0.3, 0.2), F)
            k.box(brick, (1.35, high - G - 1.0, 0.75), (s, G + 0.6, 0.15), F)
            k.box(stone, (1.6, 0.7, 1.0), (s, G + 7.4, 0.2), F)
        if high < 16:
            for e in (-1, 0, 1):
                k.poly(dark, *[F(m + e * w * 0.5 + i * w * 0.17, y, 0.03) for i, y in ((-1, G + 8.9), (1, G + 8.9), (1, G + 10.9), (-1, G + 10.9))])
            k.poly(brick, F(a, G + 7.4), F(b, G + 7.4), F(b, high), F(a, high))
            return
        k.arch(brick, F, a, b, G + 7.4, high - 1.2, m, half, G + 16.6, G + 8.6, 1.1, 9, (0.55, 0.28), dark)
        k.box(stone, (0.8, 1.2, 0.45), (m, G + 16.6 + half - 0.2, 0.2), F, 1.15)
        k.box(stone, (half * 2 + 0.7, 0.35, 0.5), (m, G + 8.3, 0.1), F)
        for e in (-0.5, 0, 0.5):
            k.box(steel, (0.13, 8.4, 0.12), (m + e * half, G + 8.6, -0.95), F)
        for y in (G + 11.2, G + 13.9, G + 16.6):
            k.box(steel, (half * 2, 0.16, 0.14), (m, y, -0.95), F)
        for s in (a, b):
            k.box(stone, (1.55, 0.8, 0.95), (s, high - 2.2, 0.18), F)
        if big:
            # (The rotunda's own crown: a deep plain band of brick over the cornice.)
            k.poly(brick, F(a, high), F(b, high), F(b, high + 4.0), F(a, high + 4.0))
            k.cornice(stone, F, a, b, [(0, high + 3.6), (0.4, high + 3.8), (0.4, high + 4.4), (-0.6, high + 4.4)], False)
            k.box(steel, (2 * w, 0.4, 3.6), (m, G + 6.5, 1.9), F)
            k.pipe(steel, [F(a, G, 3.4), F(a, G + 6.6, 3.4)], 0.12, 5)
            k.pipe(steel, [F(a, G + 9.4, 0.4), F(a, G + 6.8, 3.4)], 0.06, 4)

    for i, p in enumerate(P.outline):
        q = P.outline[(i + 1) % len(P.outline)]
        F, h = wall(p, q, P.c)
        high = H if P.decked(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) else L
        if p in P.cut and q in P.cut:
            k.arch(brick, F, -h, h, -1.5, high, 0, 4.6, G + 5.0, -1.5, 1.4, 14, (0.6, 0.3), None, True)
        elif 2 * h < 5:
            k.poly(brick, F(-h, -1.5), F(h, -1.5), F(h, high), F(-h, high))
        else:
            n = max(1, round(2 * h / 7.3))
            for j in range(n):
                bay(F, mix(-h, h, j / n), mix(-h, h, (j + 1) / n), high, front(p, q))
        k.cornice(stone, F, -h - 0.1, h + 0.1, [(0, high - 1.4), (0.35, high - 1.2), (0.35, high - 0.5), (0.95, high - 0.2), (1.05, high + 0.25), (0.1, high + 0.45), (-0.5, high + 0.45), (-0.5, high - 0.9)], False)
    top = [(x, H + 3.4, z) for x, z in tip]
    k.poly(floor, *top, (-120, H + 3.4, -72), (-128, H + 3.4, -20))
    k.poly(brick, (tip[-1][0], H - 0.6, tip[-1][1]), (tip[-1][0], H + 4.4, tip[-1][1]), (-120, H + 4.4, -72), (-120, H - 0.6, -72))
    k.poly(brick, (tip[0][0], H - 0.6, tip[0][1]), (tip[0][0], H + 4.4, tip[0][1]), (-128, H + 4.4, -20), (-128, H - 0.6, -20))
    k.poly(brick, (-120, H - 0.6, -72), (-120, H + 4.4, -72), (-128, H + 4.4, -20), (-128, H - 0.6, -20))
    for i in range(5):
        x, z = mix(tip[1][0], tip[-2][0], i / 4) + 4, mix(tip[1][1], tip[-2][1], i / 4)
        k.pipe(white, [(x, H + 3, z), (x, H + 13, z)], 0.09, 4)

    # The stands stand clear of the arcades: a roof between, their dark steel backs with the bracing showing.
    out = P.outer
    # (Behind home the outline runs far out to the rotunda; the stands keep to their own bowl.)
    deep = lambda a: min(out(a) - back, P.inner(a) + 52)  # noqa: E731
    ring = P.angles(P.a0 - 0.02, P.a1 + 0.02, 4.4)
    P.ring(floor, ring, [(lambda a: out(a) - 0.4, H - 0.7), (deep, H - 0.7)])
    P.ring(panel, ring, [(deep, G + 12), (deep, H + 6.4), (lambda a: deep(a) + 3.0, H + 9.6), (lambda a: deep(a) + 3.0, H + 14.6), (lambda a: deep(a) - 6.5, H + 16.2), (lambda a: deep(a) - 6.5, H + 15.7), (lambda a: deep(a) + 2.4, H + 14.0)])
    for q in (H + 6.4, H + 9.7, H + 12.0, H + 14.5):
        o = 0.1 if q < H + 7 else 3.1
        P.ring(steel, ring, [(lambda a: deep(a) + o, q), (lambda a: deep(a) + o + 0.35, q), (lambda a: deep(a) + o + 0.35, q + 0.4), (lambda a: deep(a) + o, q + 0.4)])
    for a, b in zip(ring, ring[1:]):
        k.pipe(steel, [P.spot(a, deep(a) + 0.4, H - 0.7), P.spot(a, deep(a) + 3.4, H + 9.8), P.spot(a, deep(a) + 3.4, H + 14.8)], 0.26, 4)
        k.pipe(steel, [P.spot(a, deep(a) + 3.4, H + 9.8), P.spot(b, deep(b) + 0.4, H + 0.2)], 0.16, 4)
        k.pipe(steel, [P.spot(b, deep(b) + 3.4, H + 9.8), P.spot(a, deep(a) + 0.4, H + 0.2)], 0.16, 4)

    turns = P.angles(P.a0 + 0.02, P.a1 - 0.02, 5)
    P.tier(turns, lambda a: P.inner(a) + 0.35, lambda a: deep(a) - 16, G + 1.3, G + 10.5, 8, seat, floor, 0.3)
    P.tier(turns, lambda a: deep(a) - 27, lambda a: deep(a) - 12, G + 13.6, G + 19.5, 5, seat, floor, 1.0, 1.0, 2, fence)
    P.tier(turns, lambda a: deep(a) - 20, lambda a: deep(a) - 0.3, G + 23.5, G + 35.0, 8, seat, floor, 1.0, 1.4, 2, fence)
    P.ring(floor, turns, [(lambda a: deep(a) - 16, G + 10.5), (lambda a: deep(a) - 16, G + 14.6)])
    P.ring(dark, turns, [(lambda a: deep(a) - 12, G + 19.5), (lambda a: deep(a) - 12, G + 24.8)])
    for a in (turns[0], turns[-1]):
        k.poly(panel, *[P.spot(a, deep(a) - o, y) for o, y in ((12, G), (0, G), (0, H + 6.4), (-3, H + 9.6), (-3, H + 14.6), (0, G + 35), (12, G + 25))])
        k.poly(brick, *[P.spot(a, r, y) for r, y in ((out(a) - 0.2, G), (deep(a), G), (deep(a), H - 0.7), (out(a) - 0.2, H - 0.7))])

    # Six light towers: open steel frames, their lamps in rows.
    for i, f in enumerate((0.06, 0.24, 0.4, 0.6, 0.76, 0.94)):
        a = mix(P.a0, P.a1, f)
        x, _, z = P.spot(a, deep(a) + 1.2, 0)
        F = Frame((x, H + 14.4, z), (-math.sin(a), math.cos(a)), (-math.cos(a), -math.sin(a)))
        for s in (-6.5, -2.2, 2.2, 6.5):
            for d in (-1.6, 1.0):
                k.pipe(steel, [F(s, -4, d), F(s, 13.4, d)], 0.2, 4)
            for j in range(3):
                k.pipe(steel, [F(s, j * 4.4, -1.6), F(s, (j + 1) * 4.4, 1.0)], 0.1, 3)
        for j in range(3):
            for s in (-6.5, 2.2):
                k.pipe(steel, [F(s, j * 4.4, 1.0), F(s + 4.3, (j + 1) * 4.4, 1.0)], 0.1, 3)
                k.pipe(steel, [F(s + 4.3, j * 4.4, 1.0), F(s, (j + 1) * 4.4, 1.0)], 0.1, 3)
            k.box(steel, (13.6, 0.35, 0.35), (0, j * 4.4, 1.0), F)
        for j in range(3):
            y = 6.6 + j * 2.4
            k.box(steel, (14.2, 0.3, 0.9), (0, y - 0.3, 1.2), F)
            for s in range(9):
                k.box(white, (1.1, 1.25, 0.35), (mix(-6.2, 6.2, s / 8), y, 1.5), F)

    # The outfield: seats, a dark wall for the batters' eyes, two boards over it, and the way out between.
    dim = math.radians(7)
    mid = P.a1 + (P.az - P.a1) % TAU
    room = lambda a: min(P.inner(a) + 24, out(a) - 5)  # noqa: E731
    for a, b in ((P.a1 + 0.02, mid - dim), (mid + dim, P.gate - P.open), (P.gate + P.open, P.a0 + TAU - 0.02)):
        if b - a < 0.05:
            continue
        t = P.angles(a, b, 5)
        P.tier(t, lambda a: P.inner(a) + 0.35, room, G + 3.2, G + 10.6, 7, seat, floor, 0.3, 0.7, 1)
        P.ring(floor, t, [(room, G + 9.8), (room, L - 0.8), (lambda a: out(a) - 0.4, L - 0.8)])
        for e in (a, b):
            k.poly(floor, *[P.spot(e, r, y) for r, y in ((P.inner(e), G), (out(e) - 0.5, G), (out(e) - 0.5, L - 0.8), (room(e), L - 0.8), (P.inner(e), G + 3.2))])
    t = P.angles(mid - dim, mid + dim, 5)
    P.ring(black, t, [(lambda a: P.inner(a) + 8, G), (lambda a: P.inner(a) + 8, L + 1), (lambda a: out(a) - 0.4, L - 0.8)])
    # (The top hat and the big red apple that comes up out of it for a home run.)
    apple, leaf = mat("qn_apple", 0xC0282C, 0.35), mat("qn_leaf", 0x3F7A35, 0.7)
    ax, _, az = P.spot(mid, P.inner(mid) + 4.2, 0)
    k.turned(black, [(2.9, G), (2.7, G + 1.6), (2.7, G + 1.9)], 18, (ax, 0, az))
    k.ball(apple, 2.5, (ax, G + 3.9, az), (1.05, 0.95, 1.05), 16, 10)
    k.pipe(leaf, [(ax, G + 6.0, az), (ax + 0.3, G + 7.3, az)], 0.14, 5)
    k.ball(leaf, 0.7, (ax + 0.8, G + 6.9, az), (1.2, 0.25, 0.6), 8, 5)
    P.screen(board, lit, P.inner(mid) + 26, 27, L + 3, L + 19, -19)
    P.screen(board, lit, P.inner(mid) + 26, 16, L + 3, L + 13, 26)
    P.field(3.0, fence)
    return k.node("citi-field", 14.0, 0.5, 10, True, True)
