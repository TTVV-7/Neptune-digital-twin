"""Chichén Itzá for City Drive: the stepped pyramid and the ruins round it.
  python chichen.py OUT id    ( x east, z south, metres from 20.6830, -88.5686; heading 90 in icon-places.js ) Shapes
from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


class Site:
    """Things placed about a middle ( east, north ), turned `turn` degrees clockwise: u to the right, v ahead."""

    def __init__(self, k, east, north, turn):
        a = math.radians(turn)
        self.k, self.e, self.n, self.c, self.s = k, east, north, math.cos(a), math.sin(a)

    def at(self, u, y, v):
        return (self.e + u * self.c + v * self.s, y, -(self.n - u * self.s + v * self.c))

    def box(self, m, u0, u1, y0, y1, v0, v1, taper=0.0):
        """A block; taper: how far its top is drawn in all round."""
        low = [self.at(u, y0, v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
        top = [self.at(u, y1, v) for u, v in ((u0 + taper, v0 + taper), (u1 - taper, v0 + taper), (u1 - taper, v1 - taper), (u0 + taper, v1 - taper))]
        for i in range(4):
            j = (i + 1) % 4
            self.k.poly(m, low[i], low[j], top[j], top[i])
        self.k.poly(m, *top)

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
            self.k.poly(m, p(-h, a, v0), p(h, a, v0), p(h, b, v0), p(-h, b, v0))
            self.k.poly(m, p(-h, b, v0), p(h, b, v0), p(h, b, v1), p(-h, b, v1))
        for x0, x1 in ((-h - wide, -h), (h, h + wide)):
            q = [p(x0, y0, v_low + 0.3), p(x1, y0, v_low + 0.3), p(x1, y1 + 0.4, v_top), p(x0, y1 + 0.4, v_top)]
            self.k.poly(rail, *q)
            for x in (x0, x1):
                self.k.poly(rail, p(x, y0, v_low + 0.3), p(x, y1 + 0.4, v_top), p(x, y0, v_top))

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
    stone, shade, rail = mat("ci_stone", 0xB0A68F, 0.97), mat("ci_shade", 0x8D846F, 0.98), mat("ci_trim", 0xC3B99F, 0.95)
    dark, grass = mat("ci_dark", 0x2F2B25, 1.0), mat("ci_court", 0xB7A67E, 1.0)
    m = (stone, shade, rail)

    # the Castillo: nine terraces, a stair up each face and the temple on top
    castle = Site(k, -4.5, -1.0, 24.0)
    castle.pyramid(m, 27.7, 9.8, 24.0, 9, stair=11.0)
    temple(castle, stone, dark, rail, 0.0, 0.0, 13.5, 14.5, 24.0, 6.0)
    for u in (-6.6, 6.6):  # the serpents' heads at the foot of the north stair
        castle.box(rail, u - 0.7, u + 0.7, 0.0, 1.2, 29.6, 32.4)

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
        ring = [court.at(u, 6.0 + 1.0 * math.sin(a * math.pi / 6), 1.0 * math.cos(a * math.pi / 6)) for a in range(13)]
        k.pipe(rail, ring, 0.28, 5)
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
    k.turned(stone, [(7.2, 0.0), (7.0, 4.2), (7.7, 4.6), (7.7, 5.4), (6.6, 5.8), (6.4, 8.0), (5.0, 9.0), (0.1, 9.2)], 20, at=centre)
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
    return k.node("chichen-itza", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [ruins()])
