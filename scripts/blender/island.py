"""Vancouver Island's old landmarks for City Drive: Nanaimo's Bastion, Fisgard Lighthouse, Craigdarroch Castle.
  python island.py OUT id       ( one a run )   ( x east, z south, metres from each one's own middle; heading 90 in icon-places.js )
Footprints from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


class Block:
    """A frame turned about ( x, z ): u along its front, v toward its back."""

    def __init__(self, k, x, z, turn=0.0):
        a = math.radians(turn)
        self.k, self.x, self.z, self.c, self.s = k, x, z, math.cos(a), math.sin(a)

    def at(self, u, y, v):
        return (self.x + u * self.c - v * self.s, y, self.z + u * self.s + v * self.c)

    def quad(self, m, *pts):
        self.k.poly(m, *[self.at(*p) for p in pts])

    def walls(self, m, u0, u1, v0, v1, y0, y1):
        c = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        for i in range(4):
            a, b = c[i], c[(i + 1) % 4]
            self.quad(m, (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]))

    def windows(self, glass, trim, u0, u1, v0, v1, ys, step=3.0, w=1.1, h=1.7):
        for y in ys:
            for a0, a1, fixed, along, out in ((u0, u1, v0, "u", -1), (u0, u1, v1, "u", 1), (v0, v1, u0, "v", -1), (v0, v1, u1, "v", 1)):
                n = max(1, int((a1 - a0) / step))
                for i in range(n):
                    a = a0 + (a1 - a0) * (i + 0.5) / n
                    for m, grow, off in ((trim, 0.18, 0.05), (glass, 0.0, 0.09)):
                        lo, hi, b, t = a - w / 2 - grow, a + w / 2 + grow, y - grow, y + h + grow
                        d = fixed + out * off
                        if along == "u":
                            self.quad(m, (lo, b, d), (hi, b, d), (hi, t, d), (lo, t, d))
                        else:
                            self.quad(m, (d, b, lo), (d, b, hi), (d, t, hi), (d, t, lo))

    def gable(self, roof, end, u0, u1, v0, v1, eave, rise, axis="u", over=0.5):
        if axis == "u":
            m = (v0 + v1) / 2
            for v, s in ((v0, -1), (v1, 1)):
                self.quad(roof, (u0 - over, eave, v + s * over), (u1 + over, eave, v + s * over), (u1 + over, eave + rise, m), (u0 - over, eave + rise, m))
            for u in (u0, u1):
                self.k.poly(end, self.at(u, eave, v0), self.at(u, eave + rise, m), self.at(u, eave, v1))
        else:
            m = (u0 + u1) / 2
            for u, s in ((u0, -1), (u1, 1)):
                self.quad(roof, (u + s * over, eave, v0 - over), (u + s * over, eave, v1 + over), (m, eave + rise, v1 + over), (m, eave + rise, v0 - over))
            for v in (v0, v1):
                self.k.poly(end, self.at(u0, eave, v), self.at(m, eave + rise, v), self.at(u1, eave, v))


def bastion(k):
    white = mat("vi_white", 0xeeeae0, 0.85)
    dark = mat("vi_dark", 0x3a3330, 0.8)
    roof = mat("vi_shingle", 0x7a3a30, 0.8)
    stone = mat("vi_stone", 0x8d857a, 0.95)
    eight = dict(n=8, turn=TAU / 16, angle=20)
    k.turned(stone, [(5.6, 0), (5.5, 0.9), (0.1, 0.9)], **eight)
    k.turned(white, [(4.5, 0.9), (4.5, 6.4)], **eight)
    k.turned(dark, [(4.55, 3.6), (4.55, 3.85)], **eight)
    k.turned(dark, [(4.5, 6.4), (5.35, 6.7)], **eight)
    k.turned(white, [(5.35, 6.7), (5.35, 9.9)], **eight)
    k.turned(dark, [(5.4, 9.9), (6.1, 10.2)], **eight)
    k.turned(roof, [(6.1, 10.2), (0.15, 14.2)], **eight)
    k.pipe(dark, [(0, 14, 0), (0, 18.5, 0)], 0.09, 5)
    k.poly(mat("vi_flag", 0xc33a32, 0.8), (0.1, 18.4, 0), (2.2, 18.2, 0), (2.2, 17.0, 0), (0.1, 17.2, 0))
    for i in range(8):
        a = TAU * i / 8
        for y, r, w, h in ((2.0, 4.5, 0.35, 0.9), (4.8, 4.5, 0.35, 0.9), (7.9, 5.35, 0.45, 0.8)):
            d = r * math.cos(TAU / 16) + 0.05
            cx, cz = math.cos(a) * d, math.sin(a) * d
            ux, uz = -math.sin(a) * w, math.cos(a) * w
            k.poly(dark, (cx - ux, y, cz - uz), (cx + ux, y, cz + uz), (cx + ux, y + h, cz + uz), (cx - ux, y + h, cz - uz))


def fisgard(k):
    white = mat("vi_white", 0xeeeae0, 0.85)
    brick = mat("vi_brick", 0x9b4535, 0.9)
    roof = mat("vi_slate", 0x57535a, 0.8)
    red = mat("vi_red", 0xb8352b, 0.6)
    glass = mat("vi_glass", 0x2b3940, 0.3)
    dark = mat("vi_dark", 0x3a3330, 0.8)
    # the keeper's house: red brick, white trim, two gables
    house = Block(k, 0, -3.2, 18)
    house.walls(brick, -4.6, 4.6, -3.8, 3.8, -0.2, 6.4)
    house.windows(glass, white, -4.6, 4.6, -3.8, 3.8, (1.0, 3.9), 2.8, 0.9, 1.5)
    house.gable(roof, brick, -4.6, 4.6, -3.8, 3.8, 6.4, 3.4)
    for u in (-3.2, 3.2):
        house.walls(brick, u - 0.45, u + 0.45, -0.45, 0.45, 8.2, 11.2)
        house.quad(dark, (u - 0.45, 11.2, -0.45), (u + 0.45, 11.2, -0.45), (u + 0.45, 11.2, 0.45), (u - 0.45, 11.2, 0.45))
    # the tower
    at = (0, 0, 3.6)
    k.turned(white, [(2.7, -0.2), (2.25, 11.2), (2.55, 11.5), (2.55, 11.8)], 16, at=at)
    k.turned(red, [(2.9, 11.8), (2.9, 12.1), (0.1, 12.1)], 16, at=at)
    k.turned(glass, [(1.55, 12.1), (1.55, 13.9)], 12, at=at, angle=20)
    k.turned(red, [(1.9, 13.9), (1.5, 14.5), (0.35, 15.3), (0.3, 15.7), (0.05, 16.1)], 16, at=at)
    for i in range(12):
        a = TAU * i / 12
        x, z = math.cos(a), math.sin(a)
        k.pipe(red, [(x * 2.75, 12.1, 3.6 + z * 2.75), (x * 2.75, 13.1, 3.6 + z * 2.75)], 0.05, 4)
        k.pipe(red, [(x * 1.57, 12.1, 3.6 + z * 1.57), (x * 1.57, 13.9, 3.6 + z * 1.57)], 0.05, 4)
    k.turned(red, [(2.75, 13.05), (2.8, 13.15)], 24, at=at)
    for y in (2.5, 6.0, 9.2):
        r = 2.7 - 0.45 * y / 11.2 + 0.05
        k.poly(glass, (-0.35, y, 3.6 + r), (0.35, y, 3.6 + r), (0.35, y + 0.9, 3.6 + r), (-0.35, y + 0.9, 3.6 + r))


def craigdarroch(k):
    stone = mat("vi_sandstone", 0xa89b86, 0.95)
    pale = mat("vi_pale", 0xcbbfa6, 0.9)
    roof = mat("vi_tile", 0x97452f, 0.75)
    glass = mat("vi_glass", 0x2b3940, 0.3)
    dark = mat("vi_dark", 0x3a3330, 0.8)
    main = Block(k, -1, 0, 12)
    main.walls(stone, -12, 12, -9, 9, -0.5, 13)
    main.windows(glass, pale, -12, 12, -9, 9, (1.6, 5.6, 9.6), 3.4, 1.3, 2.2)
    for y in (4.6, 8.6, 12.6):
        main.walls(pale, -12.15, 12.15, -9.15, 9.15, y, y + 0.4)
    # the great hipped roof
    eave, top = 13.0, 20.5
    low = [(-12.6, -9.6), (12.6, -9.6), (12.6, 9.6), (-12.6, 9.6)]
    high = [(-5, -1.5), (5, -1.5), (5, 1.5), (-5, 1.5)]
    for i in range(4):
        j = (i + 1) % 4
        main.quad(roof, (low[i][0], eave, low[i][1]), (low[j][0], eave, low[j][1]), (high[j][0], top, high[j][1]), (high[i][0], top, high[i][1]))
    main.quad(roof, *[(u, top, v) for u, v in high])
    # the front and side gables
    for u0, u1, v0, v1, axis in ((-9, -2, -11.5, -3, "v"), (3, 10, -10.6, -3, "v"), (6, 14.5, -2, 5, "u"), (-4, 4, 3, 11, "v")):
        main.walls(stone, u0, u1, v0, v1, -0.5, 14.5)
        main.windows(glass, pale, u0, u1, v0, v1, (1.6, 5.6, 9.6), 2.6, 1.2, 2.2)
        main.gable(roof, pale, u0, u1, v0, v1, 14.5, 4.8, axis)
    # turrets with witch's-hat roofs, and the square tower
    for u, v, r, h in ((-12, -9, 2.9, 16), (12, 8.5, 2.3, 17), (-12, 8, 1.9, 15)):
        p = main.at(u, 0, v)
        k.turned(stone, [(r, -0.5), (r, h)], 14, at=(p[0], 0, p[2]))
        k.turned(pale, [(r + 0.25, h - 0.5), (r + 0.3, h)], 14, at=(p[0], 0, p[2]))
        k.turned(roof, [(r + 0.5, h), (0.12, h + r * 2.3)], 14, at=(p[0], 0, p[2]))
        k.pipe(dark, [(p[0], h + r * 2.3 - 0.2, p[2]), (p[0], h + r * 2.3 + 1.6, p[2])], 0.07, 4)
        for y in (2.0, 6.0, 10.0):
            for i in range(14):
                if i % 2:
                    continue
                a = TAU * (i + 0.5) / 14
                d = r * math.cos(TAU / 28) + 0.05
                cx, cz = p[0] + math.cos(a) * d, p[2] + math.sin(a) * d
                ux, uz = -math.sin(a) * 0.35, math.cos(a) * 0.35
                k.poly(glass, (cx - ux, y, cz - uz), (cx + ux, y, cz + uz), (cx + ux, y + 1.7, cz + uz), (cx - ux, y + 1.7, cz - uz))
    main.walls(stone, -16, -11, -3, 2.5, -0.5, 21)
    main.windows(glass, pale, -16, -11, -3, 2.5, (1.6, 5.6, 9.6, 14, 17.5), 2.5, 1.0, 2.0)
    for u, v in ((-13.5, -0.25),):
        for a, b in (((-16.4, -3.4), (-10.6, -3.4)), ((-10.6, -3.4), (-10.6, 2.9)), ((-10.6, 2.9), (-16.4, 2.9)), ((-16.4, 2.9), (-16.4, -3.4))):
            k.poly(roof, main.at(a[0], 21, a[1]), main.at(b[0], 21, b[1]), main.at(u, 27, v))
    for u, v in ((-6, 0), (2, 2), (8, -3), (-2, -5)):
        main.walls(stone, u - 0.6, u + 0.6, v - 0.5, v + 0.5, 15, 23)
        main.walls(dark, u - 0.7, u + 0.7, v - 0.6, v + 0.6, 23, 23.5)
    # the porch
    main.walls(pale, -1.5, 2.5, -13.2, -9, 3.6, 4.4)
    main.gable(roof, pale, -1.5, 2.5, -13.2, -9, 4.4, 1.8, "v", 0.3)
    for u in (-1.3, 2.3):
        k.pipe(pale, [main.at(u, -0.3, -13), main.at(u, 3.6, -13)], 0.3, 8)


PLACES = {"nanaimo-bastion": (bastion, 5), "fisgard-light": (fisgard, 5), "craigdarroch-castle": (craigdarroch, 8)}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    build, reach = PLACES[name]
    build(k)
    export(os.path.join(out, name + ".glb"), [k.node(name, reach, ground=False)])
