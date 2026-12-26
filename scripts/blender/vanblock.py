"""The Vancouver Block for City Drive: Granville Street's cream terracotta tower of 1912 with its great clock.
  python vanblock.py OUT vancouver-block [preview]    ( x north-east along Granville Street, -z out to that street; y 0 that street )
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

FOOT, ROOF, HEAD = -4.0, 50.3, 51.6
ROWS = [15.7 + 3.27 * i for i in range(10)]


def build(name):
    k = Painted()
    rnd = np.random.default_rng(52)
    tile = Skin(picture("vbk_tile", np.clip(ashlar(512, 512, 64, rnd, 0xe6e0d0), 0, 1), 0.7), 4.4)
    trim = Skin(picture("vbk_trim", np.clip(np.ones((64, 64, 3)) * rgb(0xebe5d6) * (1 + 0.05 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.7), 4.0)
    brick = Skin(picture("vbk_brick", np.clip(bricks(512, 512, 16, rnd, 0xcfc4ac, 0xbdb096), 0, 1), 0.9), 2.8)
    plaster = Skin(picture("vbk_plaster", np.clip(np.ones((128, 128, 3)) * rgb(0x8f8e8a) * (1 + 0.08 * noise((128, 128), 30, 30, rnd))[..., None], 0, 1), 0.95), 4.0)
    pane = Skin(panes(), 1.0)
    top = Skin(picture("vbk_top", np.clip(np.ones((128, 128, 3)) * rgb(0x99948a) * (1 + 0.12 * noise((128, 128), 19, 19, rnd))[..., None], 0, 1), 0.95), 12.0)
    carved, dark, green = mat("vbk_carved", 0xe9e2d2, 0.75), mat("vbk_dark", 0x2b2b2a, 0.6), mat("vbk_green", 0x27403a, 0.6)
    glass, face, hand = mat("vbk_glass", 0x4c5f68, 0.25), mat("vbk_face", 0xf6f2e4, 0.5), mat("vbk_hand", 0x23262b, 0.5)

    def window(F, s, y, d=0.0, w=2.0, h=1.95):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2, y + h / 2, d + 0.03, i / 8 + 0.002, (i + 1) / 8 - 0.002, 2 / 3 + 0.03, 0.999)
        bar(trim, F, s - w / 2 - 0.05, s + w / 2 + 0.05, y - h / 2 - 0.18, y - h / 2, d, d + 0.16)

    X0, X1, Z0, Z1 = -11.5, 11.5, -7.6, 4.0
    fore = rect(X0, X1, Z0, Z1)
    massed(tile, fore, FOOT, HEAD - 0.1, False)
    top.poly(*[(x, ROOF, z) for x, z in reversed(fore)])
    front, right, left = edge((X0, Z0), (X1, Z0)), edge((X1, Z0), (X1, Z1)), edge((X0, Z1), (X0, Z0))
    waist, aft = rect(-7.6, 7.5, Z1 - 0.2, 21.2), rect(-12.2, 11.3, 20.9, 30.6)
    for F in (right, left):                                   # its two ends are only plastered, dark, with a few windows
        L = F.long / 2 - 0.35
        sheet(plaster, F, -L, L, 9.4, 46.9, 0.04, 0, L / 2, 0, 9)
        sheet(plaster, F, -L, L, 47.6, 50.3, 0.04, 0, L / 2, 0, 0.7)
        for y in ROWS + [48.6]:
            for s in (-1.9, 1.9):
                window(F, s, y, 0.05, 1.2, 1.9)
    massed(brick, waist, FOOT, 50.6, False)
    massed(brick, aft, FOOT, 49.8, False)
    for ring, y in ((waist, 50.0), (aft, 49.3)):
        top.poly(*[(x, y, z) for x, z in reversed(ring)])
    k.band(carved, aft, [(0, 49.0), (0.15, 49.05), (0.2, 49.5), (0.2, 49.9), (-0.3, 49.9), (-0.3, 49.3)])

    # The terracotta front: piers from the frieze to the top, a panel under every window.
    for F, n in ((front, 7),):
        L, step = F.long, F.long / n if n == 7 else 3.27
        at = [(i - (n - 1) / 2) * step for i in range(n)]
        rims = [-L / 2] + [(a + b) / 2 for a, b in zip(at, at[1:])] + [L / 2]
        for i, s in enumerate(rims):
            a, b = s - 0.62, s + 0.62
            if i == 0:
                a, b = -L / 2, at[0] - 1.02
            elif i == n:
                a, b = at[-1] + 1.02, L / 2
            y = 14.0
            while y < 46.9:                                   # the piers' blocks, a joint between each two
                bar(tile, F, a, b, y + 0.03, min(y + 1.06, 47.0), 0, 0.28, False)
                y += 1.09
        for s in at:
            for y in ROWS:
                window(F, s, y, 0.0)
                bar(trim, F, s - 0.75, s + 0.75, y + 1.18, y + 1.92, 0, 0.09)
            window(F, s, 10.6, 0.0, 2.0, 2.0)
            window(F, s, 48.45, 0.0, 1.9, 1.3)
        for q in range(n + 1):                                # great scrolled brackets under the cornice
            s = max(-L / 2 + 0.45, min(L / 2 - 0.45, rims[q]))
            k.pipe(carved, [F(s, 47.9, 0.2), F(s, 48.4, 0.42), F(s, 49.1, 0.5), F(s, 49.8, 0.85), F(s, 50.3, 1.1)], 0.36, 6, 0.42)
            k.ball(carved, 0.42, F(s, 47.95, 0.3), (1, 1, 1), 8, 6)
            bar(trim, F, s - 0.45, s + 0.45, 50.1, 50.45, 0, 1.45)
        m = int(L / 0.62)
        for i in range(m):                                    # and small blocks between
            s = (i - (m - 1) / 2) * L / m
            bar(trim, F, s - 0.15, s + 0.15, 50.12, 50.4, 0, 0.75)
    k.band(carved, fore, [(0, 46.95), (0.3, 47.0), (0.42, 47.25), (0.42, 47.4), (0, 47.55)])
    k.band(carved, fore, [(0.02, 50.4), (1.5, 50.45), (1.62, 50.75), (1.75, 51.2), (1.8, 51.5), (-0.5, 51.6), (-0.5, ROOF)])
    k.band(carved, fore, [(0, 13.55), (0.16, 13.6), (0.4, 13.9), (0.4, 14.05), (0, 14.2)])
    k.band(carved, fore, [(0, 11.95), (0.1, 12.0), (0.1, 12.1), (0, 12.2)])
    k.band(carved, fore, [(0, 8.35), (0.16, 8.45), (0.5, 8.8), (0.5, 9.0), (0, 9.2)])
    letters(k, dark, "VANCOUVER BLOCK", 1.0, lambda a, h, o: front(-a, 12.35 + h, 0.02 + o * 0.4))

    # The foot: glass two floors high between pilasters with scrolled heads, a green canopy between the floors.
    step = front.long / 7
    for a, b in ((-3.5, -0.5), (-0.5, 0.5), (0.5, 3.5)):
        s0, s1 = max(a * step, -10.7), min(b * step, 10.7)
        k.poly(glass, front(s1, 0.4, 0.03), front(s0, 0.4, 0.03), front(s0, 7.3, 0.03), front(s1, 7.3, 0.03))
        bar(trim, front, s0, s1, -0.3, 0.4, 0, 0.1)
        n = max(2, round((s1 - s0) / 1.6))
        for i in range(n + 1):
            s = s0 + (s1 - s0) * i / n
            k.pipe(green, [front(s, 0.4, 0.08), front(s, 7.3, 0.08)], 0.07, 4)
        for y in (3.5, 4.9, 7.3):
            k.pipe(green, [front(s0, y, 0.08), front(s1, y, 0.08)], 0.1, 4)
        k.poly(green, front(s1, 3.5, 0.06), front(s0, 3.5, 0.06), front(s0, 4.6, 0.06), front(s1, 4.6, 0.06))
        bar(top, front, s0 + 0.2, s1 - 0.2, 3.9, 4.1, 0, 1.9)
        k.pipe(green, [front(s0 + 0.2, 4.0, 1.9), front(s1 - 0.2, 4.0, 1.9)], 0.15, 4)
    for s in (-10.95, -0.5 * step, 0.5 * step, 10.95):
        bar(tile, front, s - 0.5, s + 0.5, -0.5, 6.5, 0, 0.35, False)
        bar(trim, front, s - 0.75, s + 0.75, 7.15, 7.45, 0, 0.6)
        for q in (-1, 1):
            k.ball(carved, 0.36, front(s + q * 0.48, 6.85, 0.3), (1, 1, 1), 8, 6)
        bar(trim, front, s - 0.5, s + 0.5, 6.5, 7.15, 0, 0.42)
    bar(trim, front, -11.5, 11.5, 7.45, 8.35, 0, 0.12)

    # Plain brick behind, with its windows.
    for (a, b), n in ((((7.5, Z1), (7.5, 21.0)), 4), (((-7.6, 21.0), (-7.6, Z1)), 4), (((11.3, 21.0), (11.3, 30.6)), 3), (((11.3, 30.6), (-12.2, 30.6)), 7), (((-12.2, 30.6), (-12.2, 20.9)), 3)):
        F = edge(a, b)
        for i in range(n):
            for j in range(14):
                window(F, (i - (n - 1) / 2) * F.long / n, 4.4 + 3.27 * j, 0, 1.6, 1.9)

    clocktower(k, tile, trim, brick, top, carved, glass, face, hand, dark)
    massed(brick, rect(-6.6, 3.8, 11.5, 15.6), 50, 53.4, True, 0.3, top)
    massed(brick, rect(-2.4, 1.2, 26.0, 29.8), 49, 52.4, True, 0.3, top)
    for x, z in ((5.4, 18), (-8.5, 26), (7.5, 27)):
        k.box(dark, (2.0, 1.2, 1.6), (x, 49.4 if z > 21 else 50.1, z))

    skins = [skin.solid("vbk" + str(i)) for i, skin in enumerate((tile, trim, brick, pane, top, plaster))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8.0, 0.55, 12, False)
    return o


def clocktower(k, tile, trim, brick, top, carved, glass, face, hand, dark):
    """A broad stage with a studded frieze, and on it the square of the clock, a dial seven metres wide on every side."""
    red, white = mat("vbk_red", 0xc8202c, 0.7), mat("vbk_white", 0xf4f4f0, 0.7)
    low, high = rect(-6.0, 9.6, -4.3, 11.4), rect(-3.5, 6.3, -2.9, 6.9)
    massed(tile, low, 50.0, 59.6, False)
    top.poly(*[(x, 59.3, z) for x, z in reversed(low)])
    massed(tile, high, 59.0, 71.2, False)
    top.poly(*[(x, 70.9, z) for x, z in reversed(high)])
    k.band(carved, low, [(0, 57.0), (0.16, 57.05), (0.22, 57.3), (0.1, 57.4)])
    k.band(carved, low, [(0.1, 58.6), (0.3, 58.7), (0.55, 59.1), (0.6, 59.5), (0.55, 59.65), (-0.3, 59.65), (-0.3, 59.3)])
    k.band(carved, high, [(0, 69.0), (0.15, 69.05), (0.3, 69.4), (0.5, 69.8), (0.75, 70.0), (0.8, 70.35), (0.35, 70.5), (0.35, 71.25), (-0.3, 71.25), (-0.3, 70.9)])
    k.band(carved, high, [(0, 60.6), (0.14, 60.65), (0.14, 60.85), (0, 60.95)])

    def horn(x, z, y, big):
        """The curled leaf standing on each corner."""
        k.ball(carved, 0.5 * big, (x, y + 0.45 * big, z), (0.9, 1.3, 0.9), 8, 6)
        k.ball(carved, 0.3 * big, (x, y + 1.15 * big, z), (1.0, 0.9, 1.0), 7, 5)

    def fence(ring, y, inset):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            n = int(F.long / 1.6)
            L = F.long / 2 - inset
            for h in (0.45, 0.9):
                k.pipe(dark, [F(-L, y + h, -inset), F(L, y + h, -inset)], 0.035, 4)
            for i in range(n + 1):
                s = -L + 2 * L * i / n
                k.pipe(dark, [F(s, y, -inset), F(s, y + 0.9, -inset)], 0.03, 3)

    for ring, y, big in ((low, 59.65, 1.0), (high, 71.2, 0.75)):
        fence(ring, y, 0.35)
        for x, z in ring:
            horn(x, z, y - 0.1, big)
    for a, b in zip(low, low[1:] + low[:1]):
        F = edge(a, b)
        for i in range(13):
            s = (i - 6) * F.long / 13.4
            k.ball(carved, 0.27, F(s, 58.0, 0.06), (1, 1, 1), 8, 6)
        for s in (-5, 0, 5):                                  # small windows low down, a little gable over each
            k.poly(glass, F(s + 0.8, 52.2, 0.03), F(s - 0.8, 52.2, 0.03), F(s - 0.8, 53.9, 0.03), F(s + 0.8, 53.9, 0.03))
            for q in (-1, 1):
                bar(trim, F, s + q * 0.95 - 0.15, s + q * 0.95 + 0.15, 52.0, 54.0, 0, 0.16, False)
                k.pipe(carved, [F(s + q * 1.35, 54.1, 0.16), F(s, 54.85, 0.16)], 0.16, 4)
            bar(trim, F, s - 1.3, s + 1.3, 53.95, 54.2, 0, 0.25)
            bar(trim, F, s - 1.15, s + 1.15, 51.8, 52.05, 0, 0.22)
    y, r = 65.1, 3.45
    for a, b in zip(high, high[1:] + high[:1]):
        F = edge(a, b)
        ring = lambda q, d, n=48: [F(q * math.cos(math.tau * i / n), y + q * math.sin(math.tau * i / n), d) for i in range(n)]
        k.poly(hand, *ring(r, 0.06))
        k.poly(face, *ring(r - 0.36, 0.1))
        for rim, wide in ((r - 0.02, 0.09), (r - 0.36, 0.06), (1.12, 0.07)):
            c = ring(rim, 0.13)
            k.pipe(hand, c + c[:1], wide, 4)
        for i in range(60):                                   # the minutes, pale dots on the black rim
            t = math.tau * i / 60
            c, q = F((r - 0.19) * math.cos(t), y + (r - 0.19) * math.sin(t), 0.09), 0.06
            k.ball(face, q, c, (1, 1, 1), 5, 4)
        for i in range(12):
            t = math.tau * i / 12
            k.pipe(hand, [F(1.15 * math.cos(t), y + 1.15 * math.sin(t), 0.13), F(3.1 * math.cos(t), y + 3.1 * math.sin(t), 0.13)], 0.12, 4)
        for t, long, wide in ((math.radians(90 - 305), 1.95, 0.17), (math.radians(90 - 60), 2.95, 0.12)):    # ten past ten
            k.pipe(hand, [F(-0.6 * math.cos(t), y - 0.6 * math.sin(t), 0.24), F(long * math.cos(t), y + long * math.sin(t), 0.24)], wide, 4, 0.04)
        k.ball(hand, 0.26, F(0, y, 0.22), (1, 1, 1), 8, 6)
        for q in (-1, 1):
            for h in (-1, 1):                                 # leaves in the four corners round the dial
                k.pipe(carved, [F(q * 4.5, y + h * 1.9, 0.05), F(q * 4.25, y + h * 3.1, 0.12), F(q * 3.3, y + h * 3.55, 0.05)], 0.16, 4)
                k.ball(carved, 0.3, F(q * 4.2, y + h * 3.3, 0.05), (1, 1, 1), 7, 5)
        for i in range(17):
            s = (i - 8) * F.long / 17
            bar(trim, F, s - 0.15, s + 0.15, 69.45, 69.8, 0, 0.55)
        for q in (-1, 1):                                     # a scrolled crest on the middle of the parapet
            k.ball(carved, 0.42, F(q * 0.5, 71.6, 0.1), (1, 1, 1), 8, 6)
        k.ball(carved, 0.45, F(0, 72.1, 0.1), (1, 1, 1), 8, 6)
    x, z = 1.4, 2.0
    k.pipe(dark, [(x, 70.9, z), (x, 80.5, z)], 0.09, 6, 0.05)
    k.ball(dark, 0.14, (x, 80.6, z), (1, 1, 1), 6, 4)
    for a, b, m in ((0.1, 0.95, red), (0.95, 2.65, white), (2.65, 3.5, red)):
        for turn in (1, -1):
            wave = lambda u: 0.16 * math.sin(u * 2.2) + turn * 0.012
            p = [(x + a, 78.5, z + wave(a)), (x + b, 78.5, z + wave(b)), (x + b, 80.3, z + wave(b)), (x + a, 80.3, z + wave(a))]
            k.poly(m, *(p if turn > 0 else p[::-1]))
    for turn in (1, -1):                                      # its leaf
        p = [(x + 1.8 + c * math.cos(t), 79.4 + c * math.sin(t), z + 0.16 * math.sin((1.8 + c * math.cos(t)) * 2.2) + turn * 0.04) for t, c in ((math.pi / 2 + math.tau * i / 10, 0.55 if i % 2 == 0 else 0.26) for i in range(10))]
        k.poly(red, *(p if turn > 0 else p[::-1]))


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 38, 6), 105, ((245, 4), (300, 12), (100, 25), (240, 38)), 900)
