"""One Bentall Centre ( 1967 ) for City Drive: a square tower of dark bronze glass between tall cream fins that round over into a crown pierced with small
square openings, all standing on its fins over a glass lobby.
  python bentallone.py OUT id [preview]    ( x 44.5 degrees from north, the way Burrard Street's towers stand )
Its plan is the open map's, its heights the public lidar's; its look is from a photo looked at only. The sign is left off."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, bar, curtain, edge, gravel, lid, parapet, plain, rect, right, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

H, LOBBY, HEAD, TOP, FLOOR = 18.7, 7.0, 81.6, 87.0, 3.55
OUT, FIN, BAYS = 1.15, 0.62, 5


def build(name):
    glass = Skin(curtain("bn1_glass", 0x63605f, 0x45413f, 0x2e2b29, 6, 5, 0x54504d, 0.26, 0.03, 0.06, 0xa39a8a, 0.12, 0.14, seed=41), 1.0)
    lobby = Skin(curtain("bn1_lobby", 0x7a7f80, 0x565a5a, 0x8d877c, 1, 6, bar_=0.03, blinds=0, lamps=0.6, seed=42), 1.0)
    stone, dark, top = Skin(plain("bn1_cream", 0xdedacf, 0.75, 0.05), 6.0), Even(plain("bn1_dark", 0x3a3836, 0.8), 6.0), Even(gravel("bn1_roof"), 8.0)
    body, inner = right(rect(-H + OUT, H - OUT, -H + OUT, H - OUT)), right(rect(-H + 4, H - 4, -H + 4, H - 4))
    wrap(glass, body, body, LOBBY, HEAD + 0.5, 2 * (H - OUT) / 5, 6 * FLOOR)
    wrap(lobby, inner, inner, -3, LOBBY, 9, 7.0, True, 0, 0)
    lid(stone, body, LOBBY, False)
    for a, b in zip(body, body[1:] + body[:1]):
        F = edge(a, b)
        L, r = F.long / 2, 1.9
        at = [-L + 2 * L * i / BAYS for i in range(BAYS + 1)]
        for i, s in enumerate(at[1:-1]):
            bar(stone, F, s - FIN / 2 - 0.12, s + FIN / 2 + 0.12, -3, LOBBY + 0.3, -0.6, OUT)
            bar(stone, F, s - FIN / 2, s + FIN / 2, LOBBY + 0.3, HEAD, -0.2, OUT)
        # the heads round over from fin to fin
        for i, (p, q) in enumerate(zip(at, at[1:])):
            p, q = p + (FIN / 2 if i else 0.75), q - (FIN / 2 if i < BAYS - 1 else 0.75)
            y1 = HEAD
            for e, s in ((1, p), (-1, q)):
                fan = [(s + e * (r - r * math.cos(t)), y1 - r + r * math.sin(t)) for t in [math.pi / 2 * j / 5 for j in range(6)]]
                for (u0, v0), (u1, v1) in zip(fan, fan[1:]):
                    f = [F(u0, v0, OUT), F(u1, v1, OUT), F(s, y1, OUT)]
                    stone.poly(*(f if e < 0 else f[::-1]))
                    g = [F(u0, v0, OUT), F(u0, v0, 0), F(u1, v1, 0), F(u1, v1, OUT)]
                    stone.poly(*(g if e < 0 else g[::-1]))
            stone.poly(F(p + r, y1, OUT), F(q - r, y1, OUT), F(q - r, y1, 0), F(p + r, y1, 0))
        # the crown: a sill, small openings between blocks, a lintel, all a little proud
        D, W = OUT + 0.45, L + OUT + 0.45
        sheet = [F(W, HEAD, D), F(-W, HEAD, D), F(-W, HEAD + 1.35, D), F(W, HEAD + 1.35, D)]
        stone.poly(*sheet)
        stone.poly(F(-W, HEAD, D), F(W, HEAD, D), F(L + OUT, HEAD - 0.01, OUT), F(-L - OUT, HEAD - 0.01, OUT))
        stone.poly(F(W, HEAD + 3.55, D), F(-W, HEAD + 3.55, D), F(-W, TOP, D), F(W, TOP, D))
        n = 19
        step = 2 * W / n
        dark.poly(F(W, HEAD + 1.3, D - 0.7), F(-W, HEAD + 1.3, D - 0.7), F(-W, HEAD + 3.6, D - 0.7), F(W, HEAD + 3.6, D - 0.7))
        stone.poly(F(W, HEAD + 1.35, D), F(-W, HEAD + 1.35, D), F(-W, HEAD + 1.35, D - 0.7), F(W, HEAD + 1.35, D - 0.7))
        stone.poly(F(-W, HEAD + 3.55, D), F(W, HEAD + 3.55, D), F(W, HEAD + 3.55, D - 0.7), F(-W, HEAD + 3.55, D - 0.7))
        for e in (-1, 1):                                       # ( the corner blocks: only a front and the side to the first opening )
            q, r1 = e * (W - 0.95), e * W
            u0, u1 = min(q, r1), max(q, r1)
            stone.poly(F(u1, HEAD + 1.35, D), F(u0, HEAD + 1.35, D), F(u0, HEAD + 3.55, D), F(u1, HEAD + 3.55, D))
            g = [F(q, HEAD + 1.35, D), F(q, HEAD + 1.35, D - 0.7), F(q, HEAD + 3.55, D - 0.7), F(q, HEAD + 3.55, D)]
            stone.poly(*(g if e > 0 else g[::-1]))
        for i in range(1, n):
            s = -W + i * step
            s0, s1 = s - 0.45, s + 0.45
            bar(stone, F, s0, s1, HEAD + 1.35, HEAD + 3.55, D - 0.7, D, False)
    # the four corners, one broad fin each
    for x in (-1, 1):
        for z in (-1, 1):
            c = right(rect(*sorted((x * H, x * (H - OUT - 0.75))), *sorted((z * H, z * (H - OUT - 0.75)))))
            wrap(stone, c, c, -3, HEAD, 6, 6)
    parapet(stone, top, right(rect(-H - 0.42, H + 0.42, -H - 0.42, H + 0.42)), TOP - 1.0, 1.0, 0.6)
    house = right(rect(-3, 13, -3, 6))
    wrap(dark, house, house, TOP - 1.0, TOP + 3.6, 6, 6)
    lid(top, house, TOP + 3.6)
    o = join([s.solid("bn1" + str(i)) for i, s in enumerate((glass, lobby, stone, dark, top))], name)
    shade(o, 6.0, 0.5, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 44, 0), 135, ((210, -5), (60, 20)), 900)
        look(sys.argv[3] + "-low", (0, 8, 0), 45, ((210, 2),), 900)
        look(sys.argv[3] + "-top", (0, 82, 0), 45, ((210, -5),), 900)
