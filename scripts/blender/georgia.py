"""The Hotel Georgia for City Drive: twelve floors of pale buff brick of 1927 on a stone foot, a carved stone floor along the top, its long upright sign.
  python georgia.py OUT hotel-georgia [preview]    ( x north-east, z south-east to Howe Street; its front on Georgia Street looks along -x; y 0 that street )
Its plan is the open map's, its heights the public lidar's; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from arena import letters  # noqa: E402
from brickwork import bar, edge, mass as massed, panes, rect, sheet  # noqa: E402
from grand import ashlar, bricks  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT, ROOF, HEAD = -4.0, 42.4, 43.7
FLOORS = [11.5 + 2.95 * i for i in range(10)]              # the middles of ten rows of windows


def build(name):
    k = Painted()
    rnd = np.random.default_rng(41)
    brick = Skin(picture("hge_brick", np.clip(bricks(512, 512, 16, rnd, 0xd0b48c, 0xc09c6e), 0, 1), 0.88), 2.8)
    stone = Skin(picture("hge_ash", np.clip(ashlar(512, 512, 64, rnd, 0xeadcba), 0, 1), 0.85), 7.0)
    trim = Skin(picture("hge_trim", np.clip(np.ones((64, 64, 3)) * rgb(0xecdfc0) * (1 + 0.06 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.8), 4.0)
    pane = Skin(panes(), 1.0)
    top = Skin(picture("hge_top", np.clip(np.ones((128, 128, 3)) * rgb(0x9f998e) * (1 + 0.12 * noise((128, 128), 19, 19, rnd))[..., None], 0, 1), 0.95), 12.0)
    carved, dark, bronze = mat("hge_carved", 0xe8dabb, 0.85), mat("hge_dark", 0x33302c, 0.7), mat("hge_sign", 0x8a6a35, 0.55)
    gold, glass, awning = mat("hge_letters", 0xf3e3b0, 0.5), mat("hge_glass", 0x567079, 0.25), mat("hge_canopy", 0x4c4a40, 0.7)

    def window(F, s, y, d=0.0, w=1.35, h=1.85, sill=True):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2, y + h / 2, d + 0.03, i / 8 + 0.002, (i + 1) / 8 - 0.002, 2 / 3 + 0.03, 0.999)
        if sill:
            bar(trim, F, s - w / 2 - 0.12, s + w / 2 + 0.12, y - h / 2 - 0.2, y - h / 2, d, d + 0.14)

    def medal(F, s, y, big=1.0):
        """A carved shield in a wreath, its scrolls to each side."""
        p = [F(s + 0.52 * big * math.cos(math.tau * i / 14), y + 0.68 * big * math.sin(math.tau * i / 14), 0.1) for i in range(15)]
        k.pipe(carved, p, 0.13 * big, 5)
        k.ball(carved, 0.42 * big, F(s, y, 0.03), (0.9, 1.15, 0.9), 8, 6)
        for q in (-1, 1):
            k.pipe(carved, [F(s + q * 0.55 * big, y + 0.35 * big, 0.08), F(s + q * 0.95 * big, y + 0.1 * big, 0.1), F(s + q * 0.72 * big, y - 0.5 * big, 0.08)], 0.12 * big, 4, 0.05)
        k.pipe(carved, [F(s, y - 0.6 * big, 0.08), F(s, y - 1.0 * big, 0.06)], 0.16 * big, 5, 0.04)

    def urn(x, z, y):
        k.turned(carved, [(0.62, y), (0.62, y + 0.5), (0.3, y + 0.62), (0.26, y + 0.85), (0.6, y + 1.2), (0.64, y + 1.55), (0.36, y + 1.85), (0.42, y + 2.0), (0.12, y + 2.4), (0, y + 2.6)], 10, (x, 0, z))

    def tall(F, s, d=0.0):
        """One of the tall windows of the great rooms, in many small panes."""
        k.poly(glass, F(s + 0.98, 5.0, d + 0.03), F(s - 0.98, 5.0, d + 0.03), F(s - 0.98, 8.85, d + 0.03), F(s + 0.98, 8.85, d + 0.03))
        for q in (-0.5, 0, 0.5):
            k.pipe(dark, [F(s + q, 5.0, d + 0.05), F(s + q, 8.85, d + 0.05)], 0.035 if q else 0.06, 3)
        for y in (5.6, 6.4, 7.2, 8.0):
            k.pipe(dark, [F(s - 0.98, y, d + 0.05), F(s + 0.98, y, d + 0.05)], 0.04, 3)
        for q in (-1, 1):
            bar(trim, F, s + q * 1.15 - 0.18, s + q * 1.15 + 0.18, 4.8, 9.1, d, d + 0.15, False)
        bar(trim, F, s - 1.33, s + 1.33, 8.85, 9.2, d, d + 0.2)
        bar(trim, F, s - 1.33, s + 1.33, 4.7, 5.0, d, d + 0.24)

    X0, X1, Z0, Z1, XM, ZM = -27.8, 17.3, -16.9, 18.3, -10.6, 0.4
    ring = [(X0, Z0), (XM, Z0), (XM, ZM), (X1, ZM), (X1, Z1), (X0, Z1)]
    massed(stone, ring, FOOT, 10.2, False)
    massed(brick, ring, 10.2, 41.6, False)
    massed(stone, ring, 41.6, HEAD, False)
    top.poly(*[(x, ROOF, z) for x, z in reversed(ring)])
    k.band(carved, ring, [(0, 3.7), (0.12, 3.75), (0.2, 3.95), (0, 4.1)])
    k.band(carved, ring, [(0, 9.85), (0.12, 9.9), (0.34, 10.25), (0.36, 10.45), (0, 10.6)])
    k.band(carved, ring, [(0, 12.85), (0.1, 12.9), (0.24, 13.1), (0.24, 13.25), (0, 13.38)])
    k.band(carved, ring, [(0, 36.2), (0.12, 36.25), (0.4, 36.55), (0.42, 36.8), (0, 36.95)])
    k.band(carved, ring, [(0, 41.55), (0.14, 41.6), (0.55, 41.95), (0.58, 42.2), (0.08, 42.35)])
    k.band(carved, ring, [(0.08, HEAD - 0.25), (0.2, HEAD - 0.2), (0.2, HEAD), (-0.45, HEAD), (-0.45, ROOF)])

    howe, front = edge((X1, Z1), (X0, Z1)), edge((X0, Z1), (X0, Z0))
    west, inner, back, east = edge((X0, Z0), (XM, Z0)), edge((XM, Z0), (XM, ZM)), edge((XM, ZM), (X1, ZM)), edge((X1, ZM), (X1, Z1))
    for F, n, show in ((howe, 12, True), (front, 10, True), (west, 4, False), (inner, 4, False), (back, 7, False), (east, 4, False)):
        step = F.long / n
        for i in range(n):
            s = (i - (n - 1) / 2) * step
            for j, y in enumerate(FLOORS):
                if not show and y < 17:
                    continue
                window(F, s, y)
            if not show:
                window(F, s, 40.2)
                continue
            for q in (-1, 1):                                 # the top floor's: a stone frame, a carved slab above
                bar(trim, F, s + q * 0.86 - 0.2, s + q * 0.86 + 0.2, 37.0, 39.3, 0, 0.1)
            bar(trim, F, s - 1.06, s + 1.06, 39.0, 39.3, 0, 0.12)
            bar(trim, F, s - 0.98, s + 0.98, 39.5, 41.5, 0, 0.1)
            bar(trim, F, s - 1.2, s + 1.2, 39.35, 39.55, 0, 0.3)
            medal(lambda a, y, d, F=F: F(a, y, d + 0.1), s, 40.6, 0.8)
            for q in range(5):                                # and the parapet pierced over each
                p = s + (q - 2) * 0.42
                k.poly(dark, F(p + 0.11, 42.65, 0.012), F(p - 0.11, 42.65, 0.012), F(p - 0.11, 43.3, 0.012), F(p + 0.11, 43.3, 0.012))
        if show:
            for q in (-1, 1):                                 # stone at the corners, in courses
                for lo, hi in ((36.95, 41.55), (10.6, 12.85)):
                    y = lo
                    while y < hi - 0.1:
                        a = q * (F.long / 2 - 0.62)
                        bar(trim, F, a - 0.6, a + 0.6, y + 0.02, min(y + 0.55, hi), 0, 0.09, False)
                        y += 0.575

    # The three lowest floors of the two street sides: the middle six windows in pale stone, brick at each end; tall windows; dark shops under a canopy.
    for F, n, ends in ((howe, 12, 3), (front, 10, 2)):
        step = F.long / n
        for i in range(n):
            s = (i - (n - 1) / 2) * step
            if ends <= i < n - ends:
                for a, b in ((s - step / 2, s - 0.72), (s + 0.72, s + step / 2)):
                    sheet(trim, F, a, b, 10.55, 12.9, 0.05, a / 4, b / 4, 0, 0.6)
                for q in (-1, 1):
                    bar(trim, F, s + q * 0.85 - 0.12, s + q * 0.85 + 0.12, 10.6, 12.85, 0.05, 0.14, False)
                if i > ends:                                  # a stone urn on the ledge between them
                    c = F(s - step / 2, 13.3, 0.14)
                    k.turned(carved, [(0.3, 0), (0.16, 0.2), (0.16, 0.4), (0.46, 0.7), (0.5, 1.0), (0.38, 1.15), (0.44, 1.3), (0, 1.4)], 8, c)
                places = [s]
            else:
                for q in (-1, 1):
                    bar(trim, F, s + q * 0.8 - 0.12, s + q * 0.8 + 0.12, 10.6, 12.6, 0, 0.1, False)
                places = []
            for c in places:
                tall(F, c)
        for q in (-1, 1):                                     # at each end a panel of brick with its windows
            c, half = q * (F.long / 2 - ends * step / 2), ends * step / 2 - 1.35
            sheet(brick, F, c - half, c + half, 4.6, 9.6, 0.05, 0, half * 2 / 2.8, 0, 5 / 2.8)
            if ends == 3:
                tall(F, c - 2.5, 0.05)
                tall(F, c + 2.5, 0.05)
                medal(lambda a, y, d, F=F: F(a, y, d + 0.05), c, 7.7, 1.25)
            else:
                tall(F, c, 0.05)
        shops = int(F.long / 4)
        for i in range(shops):
            s = (i - (shops - 1) / 2) * F.long / shops
            k.poly(glass, F(s + 1.6, 0.2, 0.03), F(s - 1.6, 0.2, 0.03), F(s - 1.6, 2.9, 0.03), F(s + 1.6, 2.9, 0.03))
            k.poly(dark, F(s + 1.6, 2.9, 0.03), F(s - 1.6, 2.9, 0.03), F(s - 1.6, 3.2, 0.03), F(s + 1.6, 3.2, 0.03))
            for q in (-1.6, 0, 1.6):
                k.pipe(dark, [F(s + q, 0.2, 0.06), F(s + q, 2.9, 0.06)], 0.06, 4)
    # The canopy, all along Georgia Street and round into Howe Street, and the name on it.
    for F, a, b, deep in ((front, -front.long / 2 + 1.5, front.long / 2 - 0.2, 2.6), (howe, -howe.long / 2 + 0.2, -6.5, 1.7)):
        bar(top, F, a, b, 3.3, 3.55, 0.1, deep)
        k.pipe(awning, [F(a, 3.42, deep), F(b, 3.42, deep)], 0.17, 4)
    letters(k, bronze, "HOTEL GEORGIA", 0.62, lambda a, h, o: front(-a, 3.62 + h, 2.45 + o * 0.5))

    # The long upright sign at the corner, round at its head.
    F = edge((X0 - 0.35, Z1 - 0.9), (X0 - 2.35, Z1 - 0.9))        # ( seen from Howe Street's side, and the other )
    for z, turn in ((0.28, 1), (-0.28, -1)):
        face = [F(1.0, 9.6, z), F(-1.0, 9.6, z), F(-1.0, 24.0, z)] + [F(-math.cos(math.pi * i / 8), 24.0 + 1.5 * math.sin(math.pi * i / 8), z) for i in range(1, 8)] + [F(1.0, 24.0, z)]
        k.poly(bronze, *(face if turn > 0 else face[::-1]))
        for i, c in enumerate("GEORGIA"):
            letters(k, gold, c, 1.15, lambda a, h, o, i=i, z=z, turn=turn: F(-a * turn, 21.0 - i * 1.72 + h, z + turn * (0.05 + o * 0.4)))
        k.pipe(gold, [F(0.88, 9.75, z), F(0.88, 23.9, z), F(0, 25.3, z), F(-0.88, 23.9, z), F(-0.88, 9.75, z), F(0.88, 9.75, z)], 0.05, 4)
    rim = [(1.0, 9.6), (1.0, 24.0)] + [(math.cos(math.pi * i / 8), 24.0 + 1.5 * math.sin(math.pi * i / 8)) for i in range(1, 8)] + [(-1.0, 24.0), (-1.0, 9.6), (1.0, 9.6)]
    for (a, y), (b, h) in zip(rim, rim[1:]):
        k.poly(bronze, F(a, y, 0.28), F(b, h, 0.28), F(b, h, -0.28), F(a, y, -0.28))
        k.poly(bronze, F(a, y, -0.28), F(b, h, -0.28), F(b, h, 0.28), F(a, y, 0.28))
    for y in (11, 16, 21):
        k.pipe(dark, [F(0.9, y, 0), F(-0.0 + 1.5, y, 0)], 0.09, 4)

    # On the roof: urns at the corners, the lift house, plant.
    for x, z in ((X0 + 0.3, Z0 + 0.3), (X0 + 0.3, Z1 - 0.3), (X1 - 0.3, Z1 - 0.3)):
        urn(x, z, HEAD)
    house = [(-18.6, -1.6), (-11.5, -1.6), (-11.5, 1.6), (15.2, 3.0), (15.2, 11.6), (1.0, 11.6), (1.0, 9.0), (-18.6, 10.2)]
    massed(brick, house, ROOF - 0.5, 46.4, False)
    top.poly(*[(x, 46.4, z) for x, z in reversed(house)])
    k.band(carved, house, [(0, 46.1), (0.15, 46.15), (0.15, 46.55), (-0.3, 46.55), (-0.3, 46.4)])
    for a, b in zip(house, house[1:] + house[:1]):
        F = edge(a, b)
        n = int(F.long / 3.6)
        for i in range(n):
            window(F, (i - (n - 1) / 2) * 3.6, 44.4, 0, 1.3, 1.7)
    massed(brick, rect(-17.0, -11.5, 2.0, 7.0), 46, 50.8, True, 0.0, top)
    for x, z in ((-23, -10), (-19, -11.5), (-22, 13), (6, 14.5)):
        k.box(dark, (2.4, 1.4, 1.8), (x, ROOF, z))
    # The court behind, filled when the tower beside it went up: a plain pale block with a garden on it.
    massed(stone, rect(XM - 0.4, X1 + 1.2, Z0 - 0.1, ZM + 0.4), FOOT, 15.6, True, 0.6, top)
    F = edge((XM, Z0 - 0.1), (X1 + 1.2, Z0 - 0.1))
    for y in (3.0, 7.2, 11.4):
        for i in range(6):
            s = (i - 2.5) * 4.6
            k.poly(glass, F(s + 2.0, y - 1.4, 0.03), F(s - 2.0, y - 1.4, 0.03), F(s - 2.0, y + 1.5, 0.03), F(s + 2.0, y + 1.5, 0.03))
            k.pipe(dark, [F(s, y - 1.4, 0.05), F(s, y + 1.5, 0.05)], 0.06, 4)

    skins = [skin.solid("hge" + str(i)) for i, skin in enumerate((brick, stone, trim, pane, top))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-5, 22, 0), 85, ((315, 5), (225, 14), (60, 25), (300, 40)), 900)
