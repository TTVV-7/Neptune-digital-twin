"""Chichén Itzá for City Drive: the stepped pyramid in its weathered limestone, and the ruins round it.
  python chichen.py OUT id [preview]    ( x east, z south, metres from 20.6830, -88.5686; heading 90 in icon-places.js ) Shapes
from OpenStreetMap; photos looked at only, the stone is painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402


def blocks(name, colour, rows, stain, seed, joint=0.35):
    """Limestone in level courses, gone grey and black where the rain runs."""
    N = 768
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N]
    row = y * rows // N
    c = np.ones((N, N, 3)) * rgb(colour)
    v = (y * rows / N) % 1
    near = np.minimum(v, 1 - v) * N / rows
    own = np.zeros((N, N))
    for i in range(rows):
        cuts = np.sort(rnd.uniform(0, N, int(rows * 0.62)))
        a, line = np.searchsorted(cuts, np.arange(N)) % len(cuts), np.abs(np.arange(N)[:, None] - cuts[None]).min(1)
        at = row == i
        own[at] = rnd.uniform(-1, 1, len(cuts))[a][x[at]]
        near[at] = np.minimum(near[at], line[x[at]])
    c *= (1 + 0.10 * own + 0.07 * noise((N, N), 5, 5, rnd) + 0.05 * noise((N, N), 1.5, 1.5, rnd))[..., None]
    dirt = np.clip(0.55 * noise((N, N), 60, 14, rnd) + 0.5 * noise((N, N), 45, 60, rnd) + 0.25 * noise((N, N), 6, 6, rnd) - 0.12, 0, 1)
    c += (rgb(0x55534f) - c) * (stain * dirt)[..., None]
    c *= (1 - joint * np.clip(1 - near / 2.6, 0, 1))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.95)


class Site:
    """Things placed about a middle ( east, north ), turned `turn` degrees clockwise: u to the right, v ahead."""

    def __init__(self, k, east, north, turn):
        a = math.radians(turn)
        self.k, self.e, self.n, self.c, self.s = k, east, north, math.cos(a), math.sin(a)

    def at(self, u, y, v):
        return (self.e + u * self.c + v * self.s, y, -(self.n - u * self.s + v * self.c))

    def face(self, m, *pts):
        m.poly(*pts) if isinstance(m, Skin) else self.k.poly(m, *pts)

    def box(self, m, u0, u1, y0, y1, v0, v1, taper=0.0):
        """A block; taper: how far its top is drawn in all round."""
        low = [self.at(u, y0, v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
        top = [self.at(u, y1, v) for u, v in ((u0 + taper, v0 + taper), (u1 - taper, v0 + taper), (u1 - taper, v1 - taper), (u0 + taper, v1 - taper))]
        for i in range(4):
            j = (i + 1) % 4
            self.face(m, low[i], low[j], top[j], top[i])
        self.face(m, *top)

    def stair(self, m, rail, width, y0, y1, v_low, v_top, steps, side=0, wide=1.1):
        """Steps up one face (side: 0 north, 1 east, 2 south, 3 west), from v_low out to v_top in, with their cheeks."""
        def p(u, y, v):
            for _ in range(side):
                u, v = v, -u
            return self.at(u, y, v)

        rise, run = (y1 - y0) / steps, (v_low - v_top) / steps
        h = width / 2
        for i in range(steps):
            a, b, v0, v1 = y0 + i * rise, y0 + (i + 1) * rise, v_low - i * run, v_low - (i + 1) * run
            self.face(m, p(-h, a, v0), p(h, a, v0), p(h, b, v0), p(-h, b, v0))
            self.face(m, p(-h, b, v0), p(h, b, v0), p(h, b, v1), p(-h, b, v1))
        for x0, x1 in ((-h - wide, -h), (h, h + wide)):
            q = [p(x0, y0, v_low + 0.3), p(x1, y0, v_low + 0.3), p(x1, y1 + 0.4, v_top), p(x0, y1 + 0.4, v_top)]
            self.face(rail, *q)
            for x in (x0, x1):
                tri = [p(x, y0, v_low + 0.3), p(x, y1 + 0.4, v_top), p(x, y0, v_top)]
                self.face(rail, *(tri if x < 0 else tri[::-1]))

    def pyramid(self, mats, half, top_half, height, tiers, stair=0.0, sides=(0, 1, 2, 3)):
        stone, shade, rail = mats
        each, inset = height / tiers, (half - top_half) / tiers
        for i in range(tiers):
            h = half - i * inset
            self.box(stone, -h, h, i * each, (i + 1) * each - 0.35, -h, h, taper=inset * 0.45)
            self.box(shade, -h + inset * 0.3, h - inset * 0.3, (i + 1) * each - 0.35, (i + 1) * each, -h + inset * 0.3, h - inset * 0.3)
        if stair:
            for side in sides:
                self.stair(shade, rail, stair, 0.0, height, half + 2.0, top_half, int(height * 1.5), side)


def temple(site, stone, dark, rail, u, v, w, d, y, h, doors=3):
    site.box(stone, u - w / 2, u + w / 2, y, y + h * 0.66, v - d / 2, v + d / 2)
    site.box(rail, u - w / 2 - 0.4, u + w / 2 + 0.4, y + h * 0.66, y + h * 0.76, v - d / 2 - 0.4, v + d / 2 + 0.4)
    site.box(stone, u - w / 2, u + w / 2, y + h * 0.76, y + h, v - d / 2, v + d / 2, taper=0.3)
    site.box(rail, u - w / 2 - 0.3, u + w / 2 + 0.3, y + h, y + h + 0.5, v - d / 2 - 0.3, v + d / 2 + 0.3)
    step = w / (doors + 1)
    for i in range(doors):
        x = u - w / 2 + step * (i + 1)
        for face in (v + d / 2 + 0.05, v - d / 2 - 0.25):
            site.box(dark, x - 0.8, x + 0.8, y, y + h * 0.5, face, face + 0.2)


def ruins():
    k = Kit()
    stone, shade, rail = Skin(blocks("ci_ashlar", 0xbcb6a8, 16, 1.0, 1), 6.0), Skin(blocks("ci_steps", 0xb3ab97, 20, 0.45, 2, 0.35), 5.0), Skin(blocks("ci_trimmed", 0xc4bcaa, 9, 0.6, 3, 0.2), 6.0)
    warm = Skin(blocks("ci_temple", 0xc6b698, 14, 0.55, 4), 6.0)
    plain = mat("ci_lime", 0xaaa28e, 0.97)
    dark, grass = mat("ci_dark", 0x2F2B25, 1.0), mat("ci_court", 0xB7A67E, 1.0)
    m = (stone, shade, rail)

    # the Castillo: nine terraces with round corners and hanging panels, a stair up each face and the temple on top
    castle = Site(k, -4.5, -1.0, 24.0)
    half, top_half, tall = 27.7, 10.2, 24.0
    each, inset = tall / 9, (half - top_half) / 8

    def ring(h, r):
        """A square with rounded corners."""
        pts = []
        for i, (a, b) in enumerate(((1, -1), (1, 1), (-1, 1), (-1, -1))):
            for j in range(4):
                t = math.radians(-90 + i * 90 + j * 30)
                pts.append((a * (h - r) + r * math.cos(t), b * (h - r) + r * math.sin(t)))
        return pts

    def course(m, a, y0, b, y1):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            m.poly(castle.at(a[i][0], y0, a[i][1]), castle.at(a[j][0], y0, a[j][1]), castle.at(b[j][0], y1, b[j][1]), castle.at(b[i][0], y1, b[i][1]))

    for i in range(9):
        h, y = half - i * inset, i * each
        r = 1.9 - i * 0.12
        foot, under, lip, top = ring(h, r), ring(h - 0.42, r), ring(h - 0.14, r), ring(h - 0.24, r)
        course(stone, foot, y, under, y + each - 0.62)
        course(shade, under, y + each - 0.62, lip, y + each - 0.60)
        course(stone, lip, y + each - 0.60, top, y + each)
        flat = ring(max(h - inset - 0.2, 5), r)
        course(shade, top, y + each, flat, y + each + 0.01)
        n = (4, 4, 3, 3, 3, 2, 2, 2, 1)[i]                                                     # panels hung from the lip each side of the stairs
        room = h - 0.6 - r - 6.7
        for side in range(4):
            for e in (-1, 1):
                for j in range(n):
                    w = room / n * 0.68
                    u = e * (6.9 + room * (j + 0.5) / n)
                    c = [(u - w / 2, h - 0.12), (u + w / 2, h - 0.12), (u + w / 2, h - 1.2), (u - w / 2, h - 1.2)]
                    for _ in range(side):
                        c = [(b, -a) for a, b in c]
                    q0, q1 = [castle.at(a, y + each - 1.65, b) for a, b in c], [castle.at(a, y + each - 0.55, b) for a, b in c]
                    for a in (0, 1, 3):
                        b = (a + 1) % 4
                        stone.poly(q0[b], q0[a], q1[a], q1[b])
    for side in range(4):
        castle.stair(shade, rail, 8.9, 0.0, tall, half + 4.6, top_half + 0.1, 60, side, 1.15)
    stone.poly(*[castle.at(a, tall + 0.02, b) for a, b in ring(top_half - 0.25, 0.9)])
    w, d, y = 6.9, 8.1, tall
    castle.box(warm, -w - 0.35, w + 0.35, y, y + 0.9, -d - 0.35, d + 0.35, taper=0.3)
    castle.box(warm, -w, w, y + 0.9, y + 3.3, -d, d)
    castle.box(rail, -w - 0.45, w + 0.45, y + 3.3, y + 3.6, -d - 0.45, d + 0.45)
    castle.box(rail, -w - 0.2, w + 0.2, y + 3.6, y + 3.95, -d - 0.2, d + 0.2, taper=0.15)
    castle.box(warm, -w, w, y + 3.95, y + 5.6, -d, d)
    castle.box(rail, -w - 0.3, w + 0.3, y + 5.6, y + 5.85, -d - 0.3, d + 0.3)
    castle.box(rail, -w - 0.5, w + 0.5, y + 5.85, y + 6.2, -d - 0.5, d + 0.5, taper=0.12)
    for u in (-4.6, 0.0, 4.6):                                                                  # the frieze's raised panels
        for v in (-1, 1):
            castle.box(rail, u - 1.6, u + 1.6, y + 4.3, y + 5.25, v * d - 0.12, v * d + 0.12)
            castle.box(rail, v * w - 0.12, v * w + 0.12, y + 4.3, y + 5.25, u * 1.15 - 1.6, u * 1.15 + 1.6)
    castle.box(dark, -2.9, 2.9, y + 0.5, y + 3.0, d - 0.1, d + 0.06)                              # north: three ways in between two serpent columns
    for u in (-1.0, 1.0):
        castle.box(rail, u - 0.36, u + 0.36, y + 0.4, y + 3.0, d - 0.1, d + 0.4)
    for a, b, c, e in ((-0.8, 0.8, -d - 0.06, -d + 0.1), (w - 0.1, w + 0.06, -0.8, 0.8), (-w - 0.06, -w + 0.1, -0.8, 0.8)):
        castle.box(dark, a, b, y + 0.6, y + 2.9, c, e)
    for e in (-1, 1):                                                                           # the serpents' heads at the foot of the north stair, jaws open
        u, v = e * 5.03, half + 4.6
        castle.box(rail, u - 0.62, u + 0.62, 0.0, 0.55, v, v + 2.5)
        castle.box(rail, u - 0.66, u + 0.66, 1.0, 1.75, v - 0.2, v + 2.3, taper=0.12)
        castle.box(dark, u - 0.5, u + 0.5, 0.5, 1.05, v, v + 1.7)
        castle.box(rail, u - 0.35, u + 0.35, 1.7, 2.05, v + 1.7, v + 2.3, taper=0.1)
    castle.box(dark, 5.55, 5.72, 0.0, 2.2, half + 0.7, half + 1.9)

    # the Temple of the Warriors, its stair and the pillars before it
    war = Site(k, 148.0, 13.0, -22.0)
    war.pyramid((stone, shade, rail), 20.0, 14.0, 11.0, 4)
    war.stair(shade, rail, 9.0, 0.0, 11.0, 0.0 + 22.0, 14.0, 18, side=3)
    temple(war, stone, dark, rail, 2.0, 0.0, 19.0, 20.0, 11.0, 5.0)
    for u in (-24.0, -27.5, -31.0):
        for i in range(-9, 10):
            war.box(rail if i % 4 else stone, u - 0.55, u + 0.55, 0.0, 3.1, i * 2.7 - 0.55, i * 2.7 + 0.55)

    # the thousand columns, in rows along their two long sides
    def rows(a, b, count, deep, gap=3.4):
        dx, dn = b[0] - a[0], b[1] - a[1]
        long = math.hypot(dx, dn)
        ux, un = dx / long, dn / long
        for r in range(deep):
            for i in range(count):
                t = long * (i + 0.5) / count
                e, n = a[0] + ux * t - un * r * gap, a[1] + un * t + ux * r * gap
                Site(k, e, n, 20.0).box(stone if (i + r) % 3 else shade, -0.5, 0.5, 0.0, 2.9 - 0.9 * ((i * 7 + r * 3) % 5 == 0), -0.5, 0.5)

    rows((127.0, 46.0), (84.0, -68.0), 34, 4, -3.4)
    rows((126.0, -5.0), (244.0, -52.0), 34, 2)
    rows((240.0, -128.0), (250.0, -62.0), 18, 2)

    # the great ball court: two long walls with their rings, a temple at each end
    court = Site(k, -152.0, 176.0, 16.0)
    court.box(grass, -15.0, 15.0, 0.0, 0.08, -70.0, 70.0)
    for side in (-1, 1):
        court.box(stone, side * 15.0 - 4.5, side * 15.0 + 4.5, 0.0, 8.0, -48.0, 48.0)
        court.box(rail, side * 15.0 - 4.9, side * 15.0 + 4.9, 8.0, 8.6, -48.4, 48.4)
        court.box(shade, side * 10.2 - 0.3, side * 10.2 + 0.3, 0.0, 1.6, -48.0, 48.0)
        u = side * 10.3
        hoop = [court.at(u, 6.0 + 1.0 * math.sin(a * math.pi / 6), 1.0 * math.cos(a * math.pi / 6)) for a in range(13)]
        k.pipe(plain, hoop, 0.28, 5)
    for v in (-66.0, 64.0):
        court.box(shade, -15.0, 15.0, 0.0, 2.6, v - 5.0, v + 5.0, taper=0.5)
        temple(court, stone, dark, rail, 0.0, v, 18.0, 6.0, 2.6, 4.6)
    jaguars = Site(k, -131.0, 160.0, 16.0)
    temple(jaguars, stone, dark, rail, 3.0, 0.0, 7.0, 12.0, 8.6, 6.0, doors=1)

    # the Caracol: the round watchtower on its two terraces
    car = Site(k, -228.0, -422.0, -24.0)
    car.box(stone, -30.0, 30.0, 0.0, 5.0, -24.0, 24.0, taper=1.4)
    car.box(shade, -15.0, 15.0, 5.0, 8.0, -13.0, 13.0, taper=0.6)
    car.stair(shade, rail, 10.0, 0.0, 5.0, 29.0, 22.0, 10, side=3)
    centre = car.at(0.0, 8.0, 0.0)
    k.turned(plain, [(7.2, 0.0), (7.0, 4.2), (7.7, 4.6), (7.7, 5.4), (6.6, 5.8), (6.4, 8.0), (5.0, 9.0), (0.1, 9.2)], 20, at=centre)
    for a in range(4):
        ang = math.radians(a * 90 + 20)
        Site(k, centre[0] + 7.1 * math.sin(ang), -centre[2] + 7.1 * math.cos(ang), a * 90 + 20).box(dark, -0.7, 0.7, 8.0, 10.6, -0.2, 0.2)

    # the Osario, a smaller pyramid
    osa = Site(k, -231.0, -178.0, 22.0)
    osa.pyramid(m, 16.0, 7.0, 9.0, 7, stair=6.0)
    temple(osa, stone, dark, rail, 0.0, 0.0, 8.0, 8.0, 9.0, 3.4, doors=1)

    # low platforms: of Venus, of the skulls, of the eagles
    venus = Site(k, 30.0, 110.0, 20.0)
    venus.pyramid(m, 10.0, 8.6, 3.4, 2, stair=4.0)
    eagles = Site(k, -76.0, 116.0, 20.0)
    eagles.pyramid(m, 6.0, 5.0, 2.6, 2, stair=3.0)
    Site(k, -81.0, 149.0, 16.0).box(shade, -8.0, 8.0, 0.0, 2.0, -28.0, 28.0, taper=0.4)

    # the Nunnery's great block, and the temple at the court's north end
    nun = Site(k, -281.0, -531.0, -22.0)
    nun.box(stone, -30.0, 30.0, 0.0, 10.0, -16.0, 16.0, taper=1.2)
    nun.stair(shade, rail, 14.0, 0.0, 10.0, 26.0, 14.8, 16)
    temple(nun, stone, dark, rail, -6.0, -2.0, 30.0, 12.0, 10.0, 6.5, doors=5)
    return together("chichen-itza", [stone.solid("stone"), shade.solid("shade"), rail.solid("rail"), warm.solid("warm"), k.node("solid", ground=False)], 3.0, 0.5)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = ruins()
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/ci", (-4, 12, 0), 34, [(150, 6), (120, 25)], 1000)
    export(os.path.join(out, name + ".glb"), [node])
