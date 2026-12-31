"""510 Burrard Street in Vancouver: a stout office block in level bands of pink stone and dark glass, a deep notch in its front with one wall of it
set askew, and a zigzag of tilted shop windows at its feet with a hedge on top. Its plan is from OpenStreetMap and its heights from the public
lidar; the photo was only looked at, and the sign is left off. python burrard510.py OUT id [preview]. x runs north-east along Burrard Street, whose
side is -z; y 0 is its sidewalk."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brickwork import bar, edge  # noqa: E402
from glasstower import Even, Skin, curtain, gravel, lid, out, plain, right, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

FOOT, FLOOR, SILL, N = 5.8, 3.65, 1.95, 13
TOP = FOOT + N * FLOOR + SILL
# From the north corner, along the front: the prow, its askew wall, the notch's back, the notch's side, the other wing, then round the back.
LOW = [(0.7, 0.0), (0.6, 27.0), (-1.3, 27.0), (-1.3, 29.6), (0.6, 29.6), (0.5, 49.8), (-14.5, 49.8), (-14.5, 43.5), (-24.0, 43.5), (-24.0, 49.7), (-33.0, 49.7), (-33.6, -0.6), (-18.6, -0.6), (-18.6, 5.4), (-7.3, 5.6), (-1.6, -0.2)]
HIGH = [p for p in LOW if p not in ((-18.6, 5.4), (-7.3, 5.6))]
HIGH[HIGH.index((-18.6, -0.6)) + 1:HIGH.index((-18.6, -0.6)) + 1] = [(-18.6, 11.0), (-12.6, 11.0)]
ZIG = [(-33.8, -0.6), (-33.8, -21.5), (-30.5, -21.5), (-30.5, -18.4), (-27.5, -18.4), (-27.5, -15.4), (-24.5, -15.4), (-24.5, -12.6), (-21.6, -12.6), (-21.6, -9.5), (-18.6, -9.5), (-18.6, -0.6)]


def ledge(skin, a, b, y, up):
    """The strip between a plan and the same drawn in, at one height."""
    for p, q, r, s in zip(a, a[1:] + a[:1], b[1:] + b[:1], b):
        pts = [(s[0], y, s[1]), (r[0], y, r[1]), (q[0], y, q[1]), (p[0], y, p[1])]
        skin.poly(*(pts if up else pts[::-1]))


def build(name):
    stone = Skin(curtain("bu_pink", 0xb5968a, 0xb08f82, 0x8a6d61, 1, 4, None, 0.1, 0.012, 0, 0, 0, 0.035, 0.5, 0.45, 11, 128, 128, None, 0.0), 1.0)
    glass = Skin(curtain("bu_glass", 0x5b6d7c, 0x2b343d, 0x1b1e21, 3, 8, None, 0.1, 0.04, 0.10, 0xb7b4a8, 0.05, 0.16, None, 0.1, 12, 64, 64), 1.0)
    shop = Skin(curtain("bu_shop", 0x5a5750, 0x2c2a28, 0x4a3b35, 1, 4, None, 0.1, 0.03, 0, 0, 0.5, 0.1, 0.25, 0.15, 13), 1.0)
    bay = Skin(curtain("bu_bay", 0x7f9bb4, 0x4a6076, 0x8f6d5e, 1, 2, None, 0.1, 0.03, 0, 0, 0, 0.08, None, 0.1, 14), 1.0)
    pink = Even(plain("bu_trim", 0xab8b7e, 0.5), 6.0)
    dark = Even(plain("bu_dark", 0x33302e, 0.6), 6.0)
    top = Even(gravel("bu_roof", 0x9a958d), 6.0)
    hedge = Even(plain("bu_hedge", 0x3f5a2c, 0.95, 0.2), 6.0)

    step = 9                                                    # ( the notch's back stops at a terrace on this floor )
    for i in range(N + 1):
        ring = right(LOW if i <= step else HIGH)
        y = FOOT + i * FLOOR
        wrap(stone, ring, ring, y, y + SILL, 6.4, SILL, v=0)
        if i == N:
            break
        above = right(LOW if i < step else HIGH)
        inn = out(above, -0.38)
        wrap(glass, inn, inn, y + SILL, y + FLOOR, 9.6, 3 * (FLOOR - SILL), v=(i % 3) / 3)
        ledge(pink, above, inn, y + SILL, True)
        ledge(pink, above, inn, y + FLOOR, False)
    lid(top, [(-18.6, 5.4), (-7.3, 5.6), (-12.6, 11.0), (-18.6, 11.0)], FOOT + step * FLOOR + SILL - 0.5)
    inside = out(right(HIGH), -0.5)
    wrap(dark, inside[::-1], inside[::-1], TOP - 1.2, TOP, 6, 6)
    ledge(pink, right(HIGH), inside, TOP, True)
    lid(top, HIGH, TOP - 1.0)
    house = right([(-21.5, 14.5), (-9.8, 14.5), (-9.8, 35.0), (-21.5, 35.0)])
    wrap(pink, house, house, TOP - 1, TOP + 4.2, 6, 6)
    lid(top, house, TOP + 4.2)
    for z in (18, 24.5, 31):
        ring = right([(-15.6 + 2.2 * math.cos(t * math.pi / 6), z + 2.2 * math.sin(t * math.pi / 6)) for t in range(12)])
        wrap(pink, ring, ring, TOP + 4.2, TOP + 5, 6, 6)
        lid(dark, ring, TOP + 5)

    # the ground floor under it: shopfronts set back between stone piers
    base = right(LOW)
    back = out(base, -1.6)
    wrap(shop, back, back, -3, FOOT, 9, FOOT + 3, v=0)
    ledge(pink, base, back, FOOT, False)
    for a, b in zip(base, base[1:] + base[:1]):
        F = edge(a, b)
        h, n = F.long / 2, max(1, round(F.long / 7))
        for i in range(n + 1):
            s = -h + F.long * i / n
            bar(pink, F, max(-h, s - 0.55), min(h, s + 0.55), -3, FOOT, -1.0, 0.0, False)

    # along Pender Street a long awning of sloping glass over the shops, in frames of stone
    F = edge((0.6, 49.0), (0.6, 7.5)) if edge((0.6, 49.0), (0.6, 7.5))(0, 0, 1)[0] > 0.6 else edge((0.6, 7.5), (0.6, 49.0))
    h, n = F.long / 2, 14
    for i in range(n):
        s0, s1 = -h + F.long * i / n + 0.08, -h + F.long * (i + 1) / n - 0.08
        for up in (True, False):
            k = len(bay.pts)
            bay.pts += [F(s0, 3.7, 2.0), F(s1, 3.7, 2.0), F(s1, 5.7, 0.05), F(s0, 5.7, 0.05)]
            bay.at += [(0, 0), (1, 0), (1, 1), (0, 1)]
            bay.faces.append((k + 3, k + 2, k + 1, k) if up else (k, k + 1, k + 2, k + 3))
    for i in range(n + 1):
        s = -h + F.long * i / n
        pink.poly(F(s + 0.08, 3.74, 2.04), F(s - 0.08, 3.74, 2.04), F(s - 0.08, 5.78, 0.05), F(s + 0.08, 5.78, 0.05))
    for e in (-1, 1):
        pts = [F(e * h, 3.7, 2.0), F(e * h, 3.7, 0), F(e * h, 5.75, 0)]
        pink.poly(*(pts if e < 0 else pts[::-1]))
        pink.poly(*(pts if e > 0 else pts[::-1]))
    bar(pink, F, -h, h, 3.45, 3.72, 1.8, 2.06)

    # the low front: under a hedge, windows that lean out in frames of stone, one to each step of the zigzag
    zig = ZIG
    if edge(zig[1], zig[2])(0, 0, 1)[1 + 1] > -21.5:            # ( its outside must be on the left )
        zig = ZIG[::-1]
    for a, b in zip(zig, zig[1:]):
        F = edge(a, b)
        h, long = F.long / 2, F.long > 6
        n = max(1, round(F.long / 4.2))
        k = len(shop.pts)
        shop.pts += [F(-h, -3, -0.9), F(h, -3, -0.9), F(h, 2.9, -0.9), F(-h, 2.9, -0.9)]
        shop.at += [(0, 0), (F.long / 9, 0), (F.long / 9, 0.7), (0, 0.7)]
        shop.faces.append((k + 3, k + 2, k + 1, k))
        lean = 0.75
        bar(pink, F, -h - (0 if long else 0.0), h, 2.7, 3.1, -0.95, lean)
        bar(pink, F, -h, h, 4.9, 5.5, -0.95, 0.12)
        for i in range(n):
            s0, s1 = -h + F.long * i / n + 0.14, -h + F.long * (i + 1) / n - 0.14
            k = len(bay.pts)
            bay.pts += [F(s0, 3.1, lean - 0.1), F(s1, 3.1, lean - 0.1), F(s1, 4.9, 0.0), F(s0, 4.9, 0.0)]
            bay.at += [(0, 0), (1, 0), (1, 1), (0, 1)]
            bay.faces.append((k + 3, k + 2, k + 1, k))
        for i in range(n + 1):                                  # ( the leaning ribs between them )
            s = -h + F.long * i / n
            s0, s1 = max(-h, s - 0.16), min(h, s + 0.16)
            pink.poly(F(s1, 3.1, lean), F(s0, 3.1, lean), F(s0, 4.95, 0.1), F(s1, 4.95, 0.1))
            for e, t in ((s0, 1), (s1, -1)):
                pts = [F(e, 3.1, lean), F(e, 3.1, -0.9), F(e, 4.95, -0.9), F(e, 4.95, 0.1)]
                pink.poly(*(pts if t > 0 else pts[::-1]))
            bar(pink, F, s0, s1, -3, 2.7, -0.9, -0.35, False)
    lid(top, ZIG, 5.5)
    r1, r2 = out(right(ZIG), -0.25), out(right(ZIG), -1.15)
    wrap(hedge, r1, r1, 5.5, 6.25, 6, 6)
    wrap(hedge, r2[::-1], r2[::-1], 5.5, 6.25, 6, 6)
    ledge(hedge, r1, r2, 6.25, True)
    o = join([s.solid("bu" + str(i)) for i, s in enumerate((stone, glass, shop, bay, pink, dark, top, hedge))], name)
    shade(o, 6.0, 0.5, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-16, 26, 14), 80, ((140, 2), (215, 25)), 900)
        look(sys.argv[3] + "-low", (-24, 5, -8), 34, ((150, 5),), 900)
