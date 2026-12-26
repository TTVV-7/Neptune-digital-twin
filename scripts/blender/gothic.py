"""Pieces of a stone church in the pointed style, for any that needs them: windows, props, gabled halls with their roofs, boards up a gable.
( after christchurch.py, holyrosary.py; walls are frames of brickwork.py's `edge`, F(s along to the right, y, d out) )"""
import math
from types import SimpleNamespace

from brickwork import bar, mass as massed, rect


def gothic(k, stone, trim, roof, board, glass, ridge_of, base=-5.0):
    """stone, trim, roof: painted Skins. board, glass, ridge_of: plain materials. base: how deep the walls stand."""
    def arch(w, y0, spring, n=6, grow=0.0):
        """The outline of a pointed window, from its right foot over its head to its left foot: (across, up)."""
        r = w * 1.06                                          # each side a part of a circle struck from beyond the middle
        c, top = r - w / 2, []
        end = math.acos(c / r)
        for i in range(n + 1):
            a = end * i / n
            top.append((-c + r * math.cos(a), spring + r * math.sin(a)))
        side = [(w / 2, y0)] + top
        pts = side + [(-a, y) for a, y in reversed(side[:-1])]
        return [(a * (1 + grow / w * 2), y + (grow if y > y0 else 0)) for a, y in pts]

    def lancet(F, s, y0, spring, w, d=0.0, rim=0.14, fill=None):
        pts = arch(w, y0, spring)
        k.poly(fill or glass, *[F(s + a, y, d + 0.03) for a, y in pts])
        path = arch(w, y0, spring, 6, rim * 0.6)
        for (a, y), (b, h) in zip(path, path[1:]):
            trim.poly(F(s + a, y, d + 0.1), F(s + a * (1 + 2 * rim / w), y + (rim if y > y0 else 0), d + 0.1), F(s + b * (1 + 2 * rim / w), h + (rim if h > y0 else 0), d + 0.1), F(s + b, h, d + 0.1))
            trim.poly(F(s + b, h, d + 0.1), F(s + b, h, d), F(s + a, y, d), F(s + a, y, d + 0.1))
        bar(trim, F, s - w / 2 - 0.2, s + w / 2 + 0.2, y0 - 0.22, y0, d, d + 0.2)

    def buttress(F, s, high, deep=0.95, wide=0.75):
        """A stone prop against the wall, its head sloped, with a step half way."""
        for lo, hi, out in ((base, high * 0.55, deep), (high * 0.55 - 0.1, high, deep * 0.6)):
            a, b = s - wide / 2, s + wide / 2
            stone.poly(F(b, lo, out), F(a, lo, out), F(a, hi, out), F(b, hi, out))
            stone.poly(F(b, lo, 0), F(b, lo, out), F(b, hi, out), F(b, hi + out * 0.9, 0))
            stone.poly(F(a, lo, out), F(a, lo, 0), F(a, hi + out * 0.9, 0), F(a, hi, out))
            trim.poly(F(b + 0.05, hi, out + 0.06), F(a - 0.05, hi, out + 0.06), F(a - 0.05, hi + out * 0.9 + 0.06, 0), F(b + 0.05, hi + out * 0.9 + 0.06, 0))

    def leaf(*p):
        """A sheet of the roof: its metal above, dark boards below."""
        roof.poly(*p)
        k.poly(board, *[(x, y - 0.22, z) for x, y, z in reversed(p)])
        for a, b in zip(p, p[1:] + p[:1]):
            k.poly(board, a, (a[0], a[1] - 0.22, a[2]), (b[0], b[1] - 0.22, b[2]), b)

    def hall(x0, x1, z0, z1, eave, ridge, along, over=0.5, ends=(0.5, 0.5)):
        """Four walls with two gables, and a roof standing out past them."""
        ring = rect(x0, x1, z0, z1)
        massed(stone, ring, base, eave, False)
        if along == "x":
            mid, half = (z0 + z1) / 2, (z1 - z0) / 2
            low = eave - over * (ridge - eave) / half + 0.12
            for x, turn in ((x0, 1), (x1, -1)):
                p = [(x, eave, z0), (x, eave, z1), (x, ridge, mid)]
                stone.poly(*(p if turn > 0 else p[::-1]))
            a, b = x0 - ends[0], x1 + ends[1]
            leaf((b, low, z0 - over), (a, low, z0 - over), (a, ridge + 0.12, mid), (b, ridge + 0.12, mid))
            leaf((a, low, z1 + over), (b, low, z1 + over), (b, ridge + 0.12, mid), (a, ridge + 0.12, mid))
            k.pipe(ridge_of, [(a, ridge + 0.14, mid), (b, ridge + 0.14, mid)], 0.13, 5)
        else:
            mid, half = (x0 + x1) / 2, (x1 - x0) / 2
            low = eave - over * (ridge - eave) / half + 0.12
            for z, turn in ((z0, 1), (z1, -1)):
                p = [(x1, eave, z), (x0, eave, z), (mid, ridge, z)]
                stone.poly(*(p if turn > 0 else p[::-1]))
            a, b = z0 - ends[0], z1 + ends[1]
            leaf((x0 - over, low, a), (x0 - over, low, b), (mid, ridge + 0.12, b), (mid, ridge + 0.12, a))
            leaf((x1 + over, low, b), (x1 + over, low, a), (mid, ridge + 0.12, a), (mid, ridge + 0.12, b))
            k.pipe(ridge_of, [(mid, ridge + 0.14, a), (mid, ridge + 0.14, b)], 0.13, 5)
        return ring

    def verge(F, half, eave, ridge, d):
        """The broad dark boards up the slopes of a gable."""
        for q in (-1, 1):
            p = [F(q * (half + 0.55), eave - 0.75, d), F(0, ridge - 0.12, d), F(0, ridge - 0.72, d), F(q * (half + 0.55), eave - 1.35, d)]
            k.poly(board, *(p if q > 0 else p[::-1]))

    return SimpleNamespace(arch=arch, lancet=lancet, buttress=buttress, leaf=leaf, hall=hall, verge=verge)
