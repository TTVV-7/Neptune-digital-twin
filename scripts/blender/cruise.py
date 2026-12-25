"""A cruise ship alongside Canada Place for City Drive.
  python cruise.py OUT id    ( +x to the bow, z to starboard, metres; 0 is the water ) A made-up ship: no
lettering or line's colours; photos looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


def outline(back, front, half, nose=34.0):
    """Looking down: a squared stern, straight sides and a drawn-out bow."""
    side = [(back, half * 0.82), (back + 8, half), (front - nose, half), (front - nose * 0.6, half * 0.86), (front - nose * 0.25, half * 0.5), (front, 0.6)]
    return side + [(x, -z) for x, z in side[::-1]]


def prism(k, m, low, top, y0, y1, cap=None):
    n = len(low)
    for i in range(n):
        j = (i + 1) % n
        (ax, az), (bx, bz), (cx, cz), (dx, dz) = low[i], low[j], top[j], top[i]
        k.poly(m, (ax, y0, az), (bx, y0, bz), (cx, y1, cz), (dx, y1, dz))
    k.poly(cap or m, *[(x, y1, z) for x, z in top])


def ship():
    k = Kit()
    white, hull, keel = mat("cr_white", 0xF1F2F2, 0.45, 0.1), mat("cr_hull", 0x1F3A5C, 0.5, 0.2), mat("cr_keel", 0x8E2F2A, 0.6)
    glass, deck, gold, orange = mat("cr_glass", 0x27394A, 0.2, 0.4), mat("cr_deck", 0xB59C78, 0.9), mat("cr_stripe", 0xC9A24A, 0.5, 0.3), mat("cr_boat", 0xD9702B, 0.6)
    prism(k, keel, outline(-124, 118, 15.0), outline(-125, 122, 15.6), -2.0, 0.7)
    prism(k, hull, outline(-125, 122, 15.6), outline(-126, 128, 16.0), 0.7, 8.0)
    prism(k, gold, outline(-126, 128, 16.02), outline(-126, 128.5, 16.05), 8.0, 8.5)
    prism(k, white, outline(-126, 128.5, 16.0), outline(-127, 132, 16.4), 8.5, 13.0, deck)
    for x in range(-112, 100, 7):
        for z in (-16.3, 16.3):
            k.box(glass, (3.0, 1.3, 0.3), (x, 10.2, z))
    # cabin decks, each a band of glass under a white slab
    y = 13.0
    for i, (back, front) in enumerate(((-118, 100), (-118, 98), (-116, 96), (-114, 94), (-112, 92), (-106, 88))):
        prism(k, glass, outline(back + 1, front - 1, 14.4, 20), outline(back + 1, front - 1, 14.4, 20), y, y + 2.1)
        prism(k, white, outline(back, front, 15.6, 20), outline(back, front, 15.6, 20), y + 2.1, y + 3.0, deck if i == 5 else None)
        for x in range(back + 10, front - 22, 6):
            for z in (-14.9, 14.9):
                k.box(white, (0.5, 2.1, 1.4), (x, y, z))
        y += 3.0
    # the bridge, the funnel, a glass lounge aft and the mast
    prism(k, white, outline(56, 90, 17.5, 12), outline(56, 90, 17.5, 12), y - 3.0, y - 2.4)
    prism(k, glass, outline(60, 86, 13.0, 14), outline(60, 84, 12.6, 14), y, y + 3.0)
    prism(k, white, outline(60, 84, 13.2, 14), outline(60, 84, 13.2, 14), y + 3.0, y + 3.7)
    funnel = [(-76, -6), (-52, -6), (-52, 6), (-76, 6)]
    top = [(-78, -4.5), (-60, -4.5), (-60, 4.5), (-78, 4.5)]
    prism(k, white, funnel, [(a[0] * 0.5 + b[0] * 0.5, b[1]) for a, b in zip(funnel, top)], y, y + 7.0)
    prism(k, hull, [(a[0] * 0.5 + b[0] * 0.5, b[1]) for a, b in zip(funnel, top)], top, y + 7.0, y + 13.0)
    k.box(glass, (26.0, 2.6, 18.0), (-20.0, y, 0.0))
    k.box(white, (28.0, 0.6, 20.0), (-20.0, y + 2.6, 0.0))
    k.box(mat("cr_pool", 0x3AA6C4, 0.2), (14.0, 0.2, 8.0), (20.0, y, 0.0))
    k.pipe(white, [(66, y + 3.7, 0), (63, y + 13.0, 0)], [0.9, 0.25], 6)
    k.pipe(white, [(64.5, y + 9.0, -4), (64.5, y + 9.0, 4)], 0.2, 4)
    k.ball(white, 2.2, (48.0, y + 1.8, 0.0))
    # lifeboats hung along both sides
    for x in range(-80, 50, 16):
        for z in (-16.6, 16.6):
            k.pipe(orange, [(x - 5.2, 14.4, z), (x - 3.8, 14.4, z), (x + 3.8, 14.4, z), (x + 5.2, 14.4, z)], [0.3, 1.45, 1.45, 0.3], 8)
            k.box(white, (8.0, 0.8, 2.4), (x, 15.4, z))
    return k.node("canada-place-ship", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [ship()])
