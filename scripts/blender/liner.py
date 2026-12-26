"""The cruise ship alongside Canada Place for City Drive: a white liner 260 m long, flared bow, a row of lifeboats under six decks of balconies,
a glass-fronted bridge, terraces down the stern, the swept funnel and the mast with its domes.
  python liner.py OUT canada-place-ship [preview]    ( +x to the bow, z to starboard, metres; y 0 is the water )
A made-up ship: no name, no line's colours. Its shape is from photos of ships that call there, looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import edge, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

HALF, MAIN, BOATS, STOREY, DECKS = 16.0, 15.0, 18.8, 2.9, 6
TOP = BOATS + STOREY * DECKS
WHITE, NAVY = 0xeceeee, 0x1f3f66


def plates(name, ports):
    """The hull, 32 m of it by 17 from the keel up: white plates, a navy foot, a thin line, and rows of round and square lights."""
    rnd = np.random.default_rng(3)
    W, H = 1024, 544
    y, x = np.mgrid[0:H, 0:W]
    up = (H - 1 - y) / 32 - 1.0
    t = 1 + 0.012 * noise((H, W), 60, 90, rnd) - 0.03 * np.clip(noise((H, W), 220, 7, rnd), 0, 1) * (up < 8)
    t[(x % 256 < 1) | (y % 86 < 1)] *= 0.96
    c = rgb(WHITE) * t[..., None]
    c[up < 1.0] = rgb(NAVY) * (0.95 + 0.05 * t[up < 1.0][:, None])
    c[(up > 1.25) & (up < 1.5)] = rgb(NAVY)
    c[up < -0.2] = rgb(0x7d2c28)
    c[(up > 13.2) & (up < 13.5)] = rgb(0x4f7fa8)
    if ports:
        for row, every, r in ((4.4, 64, 0.36), (7.2, 64, 0.36)):
            u = (x % every - every / 2 + 0.5) / 32
            d = np.hypot(u, up - row)
            c[d < r + 0.11] = rgb(0xb9bfc3)
            c[d < r] = rgb(0x1d2a35)
        u = np.abs(x % 96 - 47.5) / 32
        v = np.abs(up - 10.4)
        c[(u < 0.98) & (v < 0.78)] = rgb(0xb9bfc3)
        c[(u < 0.88) & (v < 0.68)] = rgb(0x263846)
        c[(u < 0.88) & (v < 0.68) & (up > 10.6)] = rgb(0x46606f)
        door = (x > 500) & (x < 620) & (up > 2.3) & (up < 5.6)
        c[door] = rgb(WHITE) * 0.97
        c[door & ((x < 503) | (x > 617) | (up < 2.4) | (up > 5.5))] = rgb(0x9aa2a8)
    return picture(name, np.clip(c, 0, 1), 0.4, 0.05)


def cabins():
    """Three strips, 11.6 m to the tile: the backs of balconies ( top half ), a band of windows, a lounge's tall glass."""
    rnd = np.random.default_rng(5)
    W, H = 1024, 512
    c = np.zeros((H, W, 3))
    y, x = np.mgrid[0:256, 0:256]
    for i in range(4):
        a = np.ones((256, 256, 3)) * rgb(0xc9cfd1)
        g = (x > 34) & (x < 206) & (y > 26)
        shade_ = 1 - 0.35 * y / 256
        a[g] = (rgb(0x33485a) * (shade_ * rnd.uniform(0.75, 1.25))[..., None])[g]
        side = rnd.integers(0, 3)
        if side:
            w = rnd.integers(25, 75)
            cur = g & ((x < 34 + w) if side == 1 else (x > 206 - w))
            a[cur] = (rgb(0xd8d2c4) * (0.72 + 0.1 * np.sin(x / 3.5))[..., None])[cur]
        a[g & (np.abs(x - 120) < 3)] = rgb(0xe4e7e8)
        a[:18] *= 0.55
        c[:256, i * 256:(i + 1) * 256] = a
    y, x = np.mgrid[0:128, 0:W]
    for top, n, hi, lo in ((256, 8, 0x5f7f90, 0x22323e), (384, 12, 0x6d93a4, 0x2b404d)):
        g = rgb(hi) + (rgb(lo) - rgb(hi)) * (y / 128)[..., None]
        g = g * rnd.uniform(0.82, 1.15, n)[x * n // W][..., None]
        g[(x * n % W < 5 * n)] = rgb(0xdfe3e4)
        if top == 384:
            g[np.abs(y - 40) < 2] = rgb(0xdfe3e4)
        c[top:top + 128] = g
    return picture("ln_cabins", np.clip(c, 0, 1), 0.25)


def planks():
    rnd = np.random.default_rng(6)
    y, x = np.mgrid[0:256, 0:256]
    t = rnd.uniform(0.9, 1.08, (32, 2))[y // 8, (x + (y // 8 % 3) * 40) % 256 // 128] * (1 + 0.05 * noise((256, 256), 3, 40, rnd))
    t[y % 8 < 1] *= 0.75
    return picture("ln_teak", np.clip(rgb(0xb8946a) * t[..., None], 0, 1), 0.85)


def stem(y):
    """How far forward the bow comes at a height."""
    return 107.0 + 24.5 * max(0.0, (y + 1) / 17) ** 1.15


def wide(x, y):
    """Half the hull's width: straight sides, drawn in to the bow ( fuller higher up ) and a little to the stern."""
    e = min(1.0, max(0.0, (y + 1) / 17))
    t = min(1.0, max(0.0, (stem(y) - x) / (74 - 26 * e)))
    fore = (1 - (1 - t) ** (1.9 + 0.5 * e)) ** (1.12 - 0.3 * e)
    aft = min(1.0, max(0.0, (x + 124) / 26))
    return max(0.05, HALF * fore * (0.86 + 0.14 * (1 - (1 - aft) ** 2)))


def ring(back, front, half, nose, tail, n=9):
    """A deck from above, its outside on the left going round: straight sides, a rounded nose and a rounded tail."""
    a = [(front - nose + nose * math.sin(math.pi / 2 * i / n), -half * math.cos(math.pi / 2 * i / n)) for i in range(n)]
    b = [(back + tail - tail * math.sin(math.pi / 2 * i / n), half * math.cos(math.pi / 2 * i / n)) for i in range(n)]
    return a + [(front, 0.0)] + [(x, -z) for x, z in a[::-1]] + b + [(back, 0.0)] + [(x, -z) for x, z in b[::-1]]


def build(name):
    k = Painted()
    side, bow = Skin(plates("ln_hull", True), 1.0), Skin(plates("ln_bow", False), 1.0)
    cabin, teak = Skin(cabins(), 1.0), Skin(planks(), 5.0)
    white, rail, navy, grey = mat("ln_white", WHITE, 0.45, 0.05), mat("ln_rail", 0x8fb3bf, 0.12, 0.2), mat("ln_navy", NAVY, 0.4, 0.1), mat("ln_grey", 0xa9b0b4, 0.5, 0.2)
    dark, orange, blue, green, track = mat("ln_dark", 0x1c252c, 0.4), mat("ln_orange", 0xe07a24, 0.5), mat("ln_pool", 0x2fb0cf, 0.1), mat("ln_court", 0x3f7f62, 0.9), mat("ln_track", 0x4c7fa3, 0.9)

    # ---- The hull: lines of points from stern to stem, laid at even heights.
    rows = [-1.0, 0.0, 1.0, 2.6, 5.0, 8.0, 11.0, 13.6, 16.2]
    us = list(np.linspace(0, 0.6, 13)) + list(1 - 0.4 * np.linspace(1, 0, 27)[1:] ** 1.35)
    for sgn in (-1, 1):
        for skin, u0, u1 in ((side, 0, 26), (bow, 26, len(us) - 1)):
            pts, at, faces = [], [], []
            for y in rows:
                tail = -124.0 - 0.18 * y
                for u in us[u0:u1 + 1]:
                    x = tail + (stem(y) - tail) * u
                    pts.append((x, y, sgn * wide(x, y)))
                    at.append((-sgn * x / 32, (y + 1) / 17.3 + 0.001))
            m = u1 - u0 + 1
            for j in range(len(rows) - 1):
                for i in range(m - 1):
                    a = j * m + i
                    q = (a, a + 1, a + m + 1, a + m)
                    faces.append(q if sgn > 0 else q[::-1])
            i = len(skin.pts)
            skin.pts += pts
            skin.at += at
            skin.faces += [tuple(i + v for v in f) for f in faces]
    # The stern, flat, its own lights and a mooring slot.
    for y0, y1 in zip(rows, rows[1:]):
        a, b = -124.0 - 0.18 * y0, -124.0 - 0.18 * y1
        wa, wb = wide(a, y0), wide(b, y1)
        i = len(bow.pts)
        bow.pts += [(a, y0, -wa), (a, y0, wa), (b, y1, wb), (b, y1, -wb)]
        bow.at += [(z / 32, (y + 1) / 17.3 + 0.001) for z, y in ((-wa, y0), (wa, y0), (wb, y1), (-wb, y1))]
        bow.faces.append((i, i + 1, i + 2, i + 3))
    for z in (-9, -3, 3, 9):
        k.box(dark, (0.3, 1.5, 4.0), (-125.9, 9.6, z))
    # The main deck, inside a bulwark.
    xs = list(np.linspace(-126.4, 60, 12)) + list(np.linspace(70, stem(16.2) - 0.8, 18))
    for a, b in zip(xs, xs[1:]):
        wa, wb = max(0.02, wide(a, 16.2) - 0.25), max(0.02, wide(b, 16.2) - 0.25)
        teak.poly((a, MAIN, wa), (b, MAIN, wb), (b, MAIN, -wb), (a, MAIN, -wa))
        for s in (-1, 1):
            q = [(a, MAIN, s * wa), (b, MAIN, s * wb), (b, 16.25, s * wb), (a, 16.25, s * wa)]
            k.poly(white, *(q[::-1] if s > 0 else q))
            q = [(a, 16.25, s * wa), (b, 16.25, s * wb), (b, 16.25, s * (wb + 0.25)), (a, 16.25, s * (wa + 0.25))]
            k.poly(white, *(q if s < 0 else q[::-1]))

    def band(rg, y0, y1, strip, d=0.0, skin=cabin, metres=11.6):
        """A painted strip run right round a deck. Strips: 0 balconies' backs, 1 windows, 2 a lounge."""
        v0, v1 = ((0.502, 0.998), (0.252, 0.498), (0.002, 0.248))[strip]
        run = 0.0
        for a, b in zip(rg, rg[1:] + rg[:1]):
            F = edge(a, b)
            h = F.long / 2
            sheet(skin, F, -h, h, y0, y1, d, -(run + F.long) / metres, -run / metres, v0, v1)
            run += F.long

    def wall(rg, y0, y1, m=white, lean=0.0):
        for a, b in zip(rg, rg[1:] + rg[:1]):
            F = edge(a, b)
            h = F.long / 2 + 0.01
            k.poly(m, F(h, y0, 0), F(-h, y0, 0), F(-h, y1, lean), F(h, y1, lean))

    def lid(rg, y, m=white, up=True):
        q = [(x, y, z) for x, z in (rg[::-1] if up else rg)]
        m.poly(*q) if isinstance(m, Skin) else k.poly(m, *q)

    def slab(rg, y0, y1, m=white, top=None):
        wall(rg, y0, y1, m)
        lid(rg, y0, m, False)
        lid(rg, y1, top or m)

    # ---- The boat deck: glass set well back, posts, boats hung between them.
    rg = ring(-112, 97, 11.4, 16, 8)
    band(rg, MAIN, BOATS - 0.4, 2)
    for x in range(-104, 66, 17):
        for s in (-1, 1):
            k.box(white, (0.7, BOATS - 16.0, 1.0), (x, 16.0, s * 15.3))
            if x < 48:
                boat(k, white, orange, dark, grey, x + 8.5, 16.3, s * 14.6)
    slab(ring(-116, 98, HALF, 18, 9), BOATS - 0.4, BOATS)
    # The white shoulder before the boats, from the hull up, with its windows.
    for s in (-1, 1):
        a, b = ((66, s * HALF), (84, s * (HALF - 0.05)))
        F = edge(a, b) if s < 0 else edge(b, a)
        h = F.long / 2
        k.poly(white, F(h, 15.2, 0), F(-h, 15.2, 0), F(-h, BOATS, 0), F(h, BOATS, 0))
        sheet(cabin, F, -h + 2, h - 2, 16.6, 18.0, 0.03, 0, 1.2, 0.252, 0.498)
    front = ring(-60, 98, 15.96, 18, 5)[:19]
    for a, b in zip(front, front[1:]):
        if a[0] > 79:
            F = edge(a, b)
            h = F.long / 2 + 0.01
            k.poly(white, F(h, MAIN, 0), F(-h, MAIN, 0), F(-h, BOATS, 0), F(h, BOATS, 0))

    # ---- Six decks of cabins: slabs, blue glass rails, walls between neighbours, a white front stepping back to the bridge.
    for i in range(DECKS):
        y = BOATS + STOREY * i
        back, fore = -113 + 4.2 * i, 97 - 1.7 * i
        inner, outer = ring(back + 3.4, fore, HALF - 1.7, 17, 6), ring(back, fore + 0.35, HALF, 18, 7)
        band(inner, y, y + STOREY - 0.28, 0)
        slab(outer, y + STOREY - 0.28, y + STOREY, white, teak if i < DECKS - 1 else None)
        # Forward of the cabins the side is plate, flush, with windows let in.
        plate = 74 - 3.5 * i
        nose = [p for p in outer[:19]]
        path = [(plate, -HALF)] + nose + [(plate, HALF)]
        run = 0.0
        for a, b in zip(path, path[1:]):
            F = edge(a, b)
            h = F.long / 2 + 0.01
            k.poly(white, F(h, y, 0), F(-h, y, 0), F(-h, y + STOREY, 0), F(h, y + STOREY, 0))
            if i != 4:
                sheet(cabin, F, -h + 0.02, h - 0.02, y + 0.95, y + 2.05, 0.04, -(run + F.long) / 9, -run / 9, 0.252, 0.498)
            run += F.long
        for s in (-1, 1):
            k.poly(white, *[(plate, y, s * HALF), (plate, y, s * 14.2), (plate, y + STOREY, s * 14.2), (plate, y + STOREY, s * HALF)][::s])
        # Rails and party walls.
        x0, x1 = back + 8, plate
        for s in (-1, 1):
            for a, b in ((x0, -13.0), (9.0, x1)):
                k.box(rail, (b - a, 1.0, 0.08), ((a + b) / 2, y + 0.06, s * (HALF - 0.06)))
                k.box(white, (b - a, 0.07, 0.14), ((a + b) / 2, y + 1.06, s * (HALF - 0.06)))
                n = int((b - a) / 2.9)
                for j in range(n + 1):
                    k.box(white, (0.12, STOREY - 0.28, 1.6), (a + (b - a) * j / n, y, s * (HALF - 0.92)))
        aft = [p for p in outer if p[0] < back + 7.5]
        for a, b in zip(aft, aft[1:]):
            F = edge(a, b)
            k.box(rail, (F.long, 1.0, 0.06), (0, y + 0.06, -0.08), F)
    # The lifts' tall bay of glass, standing a little proud amidships.
    for s in (-1, 1):
        a, b = (-13, s * (HALF + 0.35)), (9, s * (HALF + 0.35))
        F = edge(a, b) if s < 0 else edge(b, a)
        for i in range(DECKS):
            y = BOATS + STOREY * i
            sheet(cabin, F, -10.2, 10.2, y, y + STOREY - 0.2, 0, 0, 1.75, 0.002, 0.248)
            k.box(white, (20.4, 0.24, 0.3), (0, y + STOREY - 0.22, 0.05), F)
        for q in (-10.6, 10.6):
            k.box(white, (0.8, TOP - BOATS + 0.8, 2.6), (q, BOATS - 0.4, -1.0), F)
        k.box(white, (22.0, 0.5, 2.6), (0, TOP, -1.0), F)

    # ---- The bridge: a leaning band of dark glass from wing to wing.
    y = BOATS + STOREY * 4
    fore = 97 - 1.7 * 4
    wing = [(fore - 12, -17.9), (fore - 6.5, -17.9), (fore - 2.0, -9.5), (fore + 1.4, 0.0), (fore - 2.0, 9.5), (fore - 6.5, 17.9), (fore - 12, 17.9), (fore - 12, 0)]
    slab(wing, y - 0.1, y + 0.7)
    for a, b in zip(wing[:7], wing[1:7]):
        F = edge(a, b)
        h = F.long / 2
        n = max(2, int(F.long / 1.7))
        k.poly(dark, F(h, y + 0.7, 0), F(-h, y + 0.7, 0), F(-h, y + 2.5, 0.5), F(h, y + 2.5, 0.5))
        for j in range(n + 1):
            q = -h + 2 * h * j / n
            k.poly(white, F(q + 0.07, y + 0.7, 0.05), F(q - 0.07, y + 0.7, 0.05), F(q - 0.07, y + 2.5, 0.55), F(q + 0.07, y + 2.5, 0.55))
    over = [(x + (0.9 if x > fore - 11 else 0), z * 1.03) for x, z in wing]
    slab(over, y + 2.5, y + 3.0)

    # ---- On top: glass screens round a sunny deck, two pools, a glasshouse, a court, a lounge over the bridge.
    deck = ring(-91, 87, HALF - 0.4, 17, 7)
    lid(deck, TOP + 0.06, teak)
    for a, b in zip(deck, deck[1:] + deck[:1]):
        F = edge(a, b)
        n = max(1, int(F.long / 6))
        k.box(rail, (F.long, 1.7, 0.06), (0, TOP + 0.1, 0), F)
        k.box(white, (F.long, 0.1, 0.14), (0, TOP + 1.8, 0), F)
        for j in range(n):
            k.box(white, (0.1, 1.7, 0.12), (-F.long / 2 + F.long * j / n, TOP + 0.1, 0), F)

    def house(back, front, half, nose, tail, y, h, strip=2, roof=None, over_=0.7):
        rg = ring(back, front, half, nose, tail, 6)
        wall(rg, y, y + 0.5)
        band(rg, y + 0.5, y + h, strip)
        slab(ring(back - over_, front + over_, half + over_, nose + over_, tail + over_, 6), y + h, y + h + 0.45, white, roof)
        return y + h + 0.45

    y = house(44, 82, 12.0, 14, 4, TOP + 0.06, 3.2)
    y2 = house(52, 74, 8.6, 9, 3, y, 2.7, 1)
    # ( The mast, its bars, scanners and domes. )
    k.pipe(white, [(62, y2, 0), (60.6, y2 + 5, 0), (59.6, y2 + 11, 0)], [1.5, 0.9, 0.35], 8)
    for h, w in ((3.4, 4.6), (6.0, 3.4), (8.6, 2.2)):
        k.box(white, (0.5, 0.22, 2 * w), (61.0 - h * 0.13, y2 + h, 0))
        k.box(grey, (0.3, 0.3, w * 1.1), (62.1 - h * 0.13, y2 + h + 0.5, 0))
    for x, z, r in ((55.0, -5.0, 1.9), (55.0, 5.0, 1.9), (69.0, 0.0, 1.1)):
        k.turned(white, [(r * 0.5, 0), (r * 0.5, 0.8)], 12, (x, y2, z))
        k.ball(white, r, (x, y2 + 0.6 + r, z), segs=16, rings=10)
    # Pools, and the raised decks along them.
    for x, l, w in ((26, 12, 6), (-32, 9, 5)):
        slab(ring(x - l / 2 - 1.4, x + l / 2 + 1.4, w / 2 + 1.4, 3, 3, 4), TOP + 0.08, TOP + 0.75, white)
        lid(ring(x - l / 2, x + l / 2, w / 2, 2, 2, 4), TOP + 0.79, blue)
    for s in (-1, 1):
        k.box(white, (66, 0.35, 4.2), (4, TOP + 2.75, s * 12.7))
        lid([(-28.8, s * 12.7 - 2.0), (36.8, s * 12.7 - 2.0), (36.8, s * 12.7 + 2.0), (-28.8, s * 12.7 + 2.0)], TOP + 3.13, track)
        for x in range(-26, 38, 6):
            k.box(white, (0.25, 2.7, 0.25), (x, TOP + 0.06, s * 11.0))
        k.box(rail, (66, 1.0, 0.06), (4, TOP + 3.1, s * 14.8))
        for x in range(-24, 36, 2):
            for z in (6.6, 9.0):
                k.box(blue if (x + int(z)) % 3 else white, (0.7, 0.35, 1.8), (x, TOP + 0.1, s * z))
    # The glasshouse: a vaulted roof over the middle.
    for j in range(8):
        a0, a1 = math.pi * j / 8, math.pi * (j + 1) / 8
        p, q = (7.5 * math.cos(a0), 2.8 + 3.0 * math.sin(a0)), (7.5 * math.cos(a1), 2.8 + 3.0 * math.sin(a1))
        k.poly(rail, (-22, TOP + p[1], p[0]), (14, TOP + p[1], p[0]), (14, TOP + q[1], q[0]), (-22, TOP + q[1], q[0]))
        for x in range(-22, 15, 4):
            k.pipe(white, [(x, TOP + p[1], p[0]), (x, TOP + q[1], q[0])], 0.12, 4)
    for x, s in ((14, 1), (-22, -1)):
        q = [(x, TOP + 2.8 + 3.0 * math.sin(math.pi * j / 8), -7.5 * math.cos(math.pi * j / 8)) for j in range(9)]
        k.poly(rail, *(q[::-1] if s > 0 else q))
    rg = [(-22, -7.5), (14, -7.5), (14, 7.5), (-22, 7.5)]
    band(rg, TOP + 0.06, TOP + 2.8, 2)
    # The funnel on its house: swept back, a navy band, fins and black pipes.
    y = house(-68, -40, 9.5, 5, 5, TOP + 0.06, 3.4, 1)
    secs = [(0.0, -62, -43, 4.8), (3.5, -63.5, -46, 4.5), (6.2, -66, -49.5, 4.2), (8.6, -69, -53, 3.9), (11.0, -72.5, -57.5, 3.5)]
    shape = lambda b, f, w: [(b + (f - b) * (0.5 + 0.5 * math.cos(t)), w * math.copysign(abs(math.sin(t)) ** 0.75, math.sin(t))) for t in np.linspace(0, 2 * math.pi, 25)[:-1]]  # noqa: E731
    lofts = [[(x, y + h, z) for x, z in shape(b, f, w)] for h, b, f, w in secs]
    k.grid(white, lofts[:3], True, 50)
    k.grid(navy, lofts[2:4], True, 50)
    k.grid(white, lofts[3:], True, 50)
    k.poly(dark, *lofts[-1][::-1])
    k.poly(dark, *lofts[-1])
    for z in (-1.7, 0, 1.7):
        for x in (-68.5, -64.5):
            k.pipe(dark, [(x, y + 10.6, z), (x - 1.2, y + 12.8, z)], 0.55, 8)
    for s in (-1, 1):
        for q in (1, -1):
            f = [(-71, y + 8.7, s * 3.0), (-57, y + 7.4, s * 3.2), (-62, y + 8.4, s * 8.4), (-70, y + 9.4, s * 8.4)]
            k.poly(white, *[(a, b + 0.12 * q, c) for a, b, c in f[::q * s]])
    # A court with its net abaft the funnel, and the terraces' pool below.
    lid([(-88, -7), (-73, -7), (-73, 7), (-88, 7)], TOP + 0.12, green)
    for x, z in ((-88, -7), (-73, -7), (-88, 7), (-73, 7), (-80.5, -7), (-80.5, 7)):
        k.pipe(white, [(x, TOP, z), (x, TOP + 4, z)], 0.09, 5)
    for z in (-7, 7):
        k.box(white, (15, 0.1, 0.1), (-80.5, TOP + 4, z))
    # ---- The foredeck: the ring for a helicopter, winches, the little mast.
    lid([(110 + 6.0 * math.cos(t), -6.0 * math.sin(-t)) for t in np.linspace(0, 2 * math.pi, 25)[:-1]], MAIN + 0.05, green)
    k.box(white, (0.7, 0.02, 4.0), (108.8, MAIN + 0.06, 0))
    k.box(white, (0.7, 0.02, 4.0), (111.2, MAIN + 0.06, 0))
    k.box(white, (2.4, 0.02, 0.7), (110, MAIN + 0.06, 0))
    for s in (-1, 1):
        k.pipe(grey, [(119, MAIN + 0.9, s * 1.2), (119, MAIN + 0.9, s * 3.6)], 0.75, 10)
        k.box(navy, (1.4, 1.3, 0.8), (119, MAIN, s * 4.1))
        for x in (102, 116, 122):
            k.pipe(grey, [(x, MAIN, s * (wide(x, 16.2) - 1.3)), (x, MAIN + 0.9, s * (wide(x, 16.2) - 1.3))], 0.3, 8)
        # Anchors in their pockets.
        w = wide(112, 9.0)
        k.box(dark, (2.4, 2.6, 0.5), (112, 7.8, s * (w - 0.1)))
        k.box(grey, (0.5, 2.2, 0.4), (112, 8.0, s * (w + 0.2)))
        k.box(grey, (2.0, 0.5, 0.5), (112, 7.9, s * (w + 0.1)))
    k.pipe(white, [(126.5, MAIN, 0), (126.5, MAIN + 7.5, 0)], [0.28, 0.1], 6)

    o = join([s.solid("ln" + str(i)) for i, s in enumerate((side, bow, cabin, teak))] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.55, 12, False)
    return o


def boat(k, white, orange, dark, grey, x, y, z):
    """A covered lifeboat 12 m long, hung from two arms."""
    n = 10
    low, top = [], []
    for i in range(n + 1):
        t = -1 + 2 * i / n
        w = max(0.06, (1 - abs(t) ** 3.2) ** 0.6)
        q = x + 6.0 * t
        low.append([(q, y + 1.35 - 1.35 * w * math.sin(a), z + 1.75 * w * math.cos(a)) for a in np.linspace(0, math.pi, 7)])
        top.append([(q, y + 1.35 + 1.25 * w ** 0.7 * math.sin(a) ** 0.7, z + 1.75 * w * math.cos(a)) for a in np.linspace(0, math.pi, 7)])
    k.grid(white, low, angle=50)
    k.grid(orange, [r[::-1] for r in top], angle=50)
    for s in (-1, 1):
        for q in (-2.8, -1.1, 0.6, 2.3):
            k.box(dark, (1.1, 0.5, 0.1), (x + q, y + 1.62, z + s * 1.72))
        k.box(grey, (0.35, 0.35, 3.4), (x + s * 4.4, y + 2.75, z - math.copysign(1.0, z)))


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 20, 0), 150, ((40, 18), (140, 12)), 900)
