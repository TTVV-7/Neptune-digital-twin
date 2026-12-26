"""The old Shangri-La tower ( 2008, James Cheng ), Vancouver's tallest, for City Drive: a wedge of blue glass with one sharp corner, that corner held up on a
single post, saw-toothed balconies with golden undersides up its long slanted side, a box of glass hung high on its flank.
  python shangrila.py OUT id [preview]    ( x 44.3 degrees from north: Georgia Street z minus, Alberni Street z plus )
Its plan and heights are OpenStreetMap's and the public lidar's; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, bar, beam, curtain, edge, gravel, lid, np, out, parapet, plain, rect, right, slab, wrap  # noqa: E402,F401
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

FLOOR, FOOT, ROOF, BROW = 3.2, 14.0, 189.0, 196.0
TIP, WEST = (16.6, -32.0), (-19.1, 0.3)
BODY = right([TIP, (17.0, -31.4), (17.0, 12.4), (-16.8, 11.4), (-17.0, 2.4), WEST])


def build(name):
    rnd = np.random.default_rng(62)
    blue = Skin(curtain("sha_blue", 0xa3c3d4, 0x6f98b0, 0x86a3b2, 4, 8, bar_=0.03, blinds=0.0, vary=0.09, band=0x7f9fb0, deep=0.10, seed=62, gleam=0.5), 1.0)
    pale = Skin(curtain("sha_pale", 0xc3d9e0, 0x93b2c0, 0xdfe7e9, 4, 6, bar_=0.05, blinds=0.0, vary=0.10, band=0xd3dee1, deep=0.14, seed=63, gleam=0.5), 1.0)
    dark = Skin(curtain("sha_dark", 0x4f6470, 0x1c262c, 0x5b6a72, 2, 6, bar_=0.04, blinds=0, lamps=0.1, vary=0.2, seed=64), 1.0)
    white, gold = Even(plain("sha_white", 0xdfe5e6, 0.5), 4.0), Even(plain("sha_gold", 0xc79a5a, 0.7), 4.0)
    steel, rail, top = Even(plain("sha_steel", 0x59646b, 0.5), 4.0), Even(plain("sha_rail", 0xa9c3cc, 0.25), 4.0), Even(gravel("sha_roof"), 8.0)
    # The body. Its slanted side is set back a little for the balconies.
    a, b = np.array(TIP), np.array(WEST)
    t = (b - a) / np.linalg.norm(b - a)
    inward = np.array((-t[1], t[0]))
    inward = inward if inward @ (np.array((0.0, 0.0)) - a) > 0 else -inward
    back = [tuple(a + inward * 1.6 + t * -0.2), tuple(b + inward * 1.6)]
    n = len(BODY)
    for i in range(n):
        p, q = BODY[i], BODY[(i + 1) % n]
        slant = {tuple(np.round(p, 2)), tuple(np.round(q, 2))} == {tuple(np.round(TIP, 2)), tuple(np.round(WEST, 2))}
        skin, high = (pale, ROOF) if slant else ((blue if p[0] > 16 and q[0] > 16 else pale), BROW if p[0] > 16 or q[0] > 16 else ROOF)
        if slant:
            p, q = [min(back, key=lambda c: math.dist(c, e)) for e in (p, q)]
        elif p[0] < -16 and q[0] < -16:
            high = ROOF
        else:
            high = BROW
        wrap(skin, [p, q], [p, q], FOOT, high, 11.2 if skin is blue else 8.4, 4 * FLOOR, False, v=FOOT / (4 * FLOOR))
    lid(gold, BODY, FOOT, False)
    lid(top, BODY, ROOF)
    slab(gold, out(BODY, 0.1), FOOT - 0.35, FOOT + 0.25, False, False)
    # Balconies: at every floor a row of teeth, golden below, a pane of glass before each.
    F = edge(TIP, WEST)
    F = F if (np.array(F(0, 0, 1))[[0, 2]] - (a + b) / 2) @ inward < 0 else edge(WEST, TIP)
    teeth, long = 6, F.long
    way = 1 if math.dist(F(long / 2, 0)[::2], TIP) < 1 else -1
    for k in range(5, int(ROOF / FLOOR) + 1):
        y = k * FLOOR
        if y > ROOF:
            break
        for j in range(teeth):
            s0, s1 = way * (long / 2 - long * j / teeth), way * (long / 2 - long * (j + 1) / teeth)
            tip, root, end = F(s0, y, 0.7), F(s0, y, -1.6), F(s1, y, -1.2)
            down = lambda p: (p[0], y - 0.28, p[2])  # noqa: E731
            tri = [tip, root, end] if way < 0 else [tip, end, root]
            white.poly(*tri[::-1])
            gold.poly(*[down(p) for p in tri])
            for p, q in ((tip, end), (root, tip)):
                for u, v in ((p, q), (q, p)):
                    white.poly(down(u), down(v), v, u)
                    if k % 1 == 0:
                        up = lambda p: (p[0], y + 1.1, p[2])  # noqa: E731
                        rail.poly(u, v, up(v), up(u))
    # Plant floors: a paler belt two thirds up. The hotel ends there and the flats begin.
    for y in (46.6, 113.0):
        for i in range(n):
            p, q = BODY[i], BODY[(i + 1) % n]
            if p[1] > -31.9 and q[1] > -31.9 and not (p[0] < -18 or q[0] < -18):
                G = edge(p, q)
                bar(white, G, -G.long / 2, G.long / 2, y, y + 3.4 if y > 100 else y + 0.7, 0, 0.12)
                for j in range(int(G.long / 1.4)):
                    s = -G.long / 2 + 0.7 + 1.4 * j
                    if y > 100:
                        bar(steel, G, s - 0.05, s + 0.05, y + 0.2, y + 3.2, 0.12, 0.2, False)
    # Slender white fins up the side to Alberni Street.
    G = edge((17.0, 12.4), (-16.8, 11.4))
    G = G if G(0, 0, 1)[2] > 12 else edge((-16.8, 11.4), (17.0, 12.4))
    for s in np.linspace(-G.long / 2 + 0.2, G.long / 2 - 0.2, 7):
        bar(white, G, s - 0.09, s + 0.09, FOOT, BROW, 0, 0.35, False)
    # The box on its flank, the brow of glass over the roof, the rooms and the window-washers' crane up there.
    box = rect(10.9, 18.3, 6.6, 13.5)
    wrap(pale, box, box, 140, 160, 8.4, 4 * FLOOR, v=140 / (4 * FLOOR))
    slab(steel, box, 139.6, 140.1)
    slab(steel, box, 159.9, 160.4)
    for p, q in (((17.0, -29.0), (17.0, 12.4)), ((17.0, 12.4), (-16.8, 11.4))):
        wrap(blue, [(q[0] - 0.3, q[1] - 0.3), (p[0] - 0.3, p[1])], [(q[0] - 0.3, q[1] - 0.3), (p[0] - 0.3, p[1])], ROOF, BROW, 11.2, 4 * FLOOR, False)
        beam(white, (p[0] - 0.1, BROW, p[1]), (q[0] - 0.1, BROW, q[1] - 0.1), 0.45, 0.4)
    for r, h in ((rect(-13.5, 14.4, -4.6, 2.8), 9.0), (rect(1.5, 14.6, -16.2, -4.6), 12.0)):
        wrap(steel, r, r, ROOF, ROOF + h, 5, 5)
        parapet(steel, top, r, ROOF + h, 0.6)
    beam(steel, (4, ROOF + 12, -10), (4, ROOF + 14.4, -10), 1.2)
    beam(steel, (9, ROOF + 14.4, -7), (-8, ROOF + 14.8, -14), 0.6)
    # The post under the sharp corner, the lobby set back, and low wings on either side.
    beam(gold, (13.8, -3, -27.0), (13.8, FOOT, -27.0), 1.3)
    lobby = right([(13.5, -18.5), (13.5, 11.8), (-16.4, 11.0), (-16.6, 2.6), (-10.0, -4.0), (2.0, -13.0)])
    wrap(dark, lobby, lobby, -3, FOOT, 8, 7, v=0)
    for ring, h in ((right([(-5.6, -19.6), (-17.3, -2.3), (-18.9, -2.4), (-16.7, -24.0), (-16.6, -25.5), (-12.1, -23.1)]), 14.0), (rect(-20.5, 17.0, 11.6, 17.2), 13.0)):
        wrap(dark, ring, ring, -3, h, 8, 7, v=0)
        slab(white, out(ring, 0.25), h, h + 0.6)
        parapet(white, top, ring, h + 0.5, 0.6)
        slab(white, out(ring, 0.5), 5.0, 5.35)
    o = join([s.solid("sha" + str(i)) for i, s in enumerate((blue, pale, dark, white, gold, steel, rail, top))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 98, -6), 300, ((200, 0), (110, -4), (225, 6), (20, 14)), 900)
        look(sys.argv[3] + "-low", (6, 26, -14), 95, ((200, 0), (250, 4)), 900)
