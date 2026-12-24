"""The guild houses round Brussels' Grand-Place for City Drive, as europe.py, the King's House and the Dukes of Brabant's among them.
  python europe_guilds.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_halls import pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_north import dormer, fence, tall_window  # noqa: E402
from europe_towers import pinnacle  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402
from rome import flat  # noqa: E402


def cut_out(k, m, F, half, d0, d1, trim=None):
    """A gable cut to half an outline [ ( s, y ) ] from its foot to its middle, between two depths; trim: a moulding along its edge."""
    ring = [(-s, y) for s, y in half] + [(s, y) for s, y in half[::-1]]
    for d in (d1, d0):
        k.poly(m, *[F(s, y, d) for s, y in ring])
    k.grid(trim or m, [[F(s, y, d) for s, y in ring] for d in (d1 + (0.14 if trim else 0), d0)], angle=40)
    if trim:
        k.grid(trim, [[F(s, y, d1 + 0.14) for s, y in ring], [F(s * 0.95, y - 0.28, d1 + 0.14) for s, y in ring], [F(s * 0.95, y - 0.28, d1) for s, y in ring]], angle=40)


def scroll(w, y, h, neck=0.42):
    """The curling shoulders of a baroque gable, from its foot up."""
    out = [(w, y), (w, y + h * 0.1)]
    for i in range(6):
        a = math.pi / 2 * i / 5
        out.append((w * neck + (w - w * neck) * (1 - math.sin(a)) * 0.96, y + h * (0.1 + 0.42 * (1 - math.cos(a)))))
    out += [(w * neck, y + h * 0.62), (w * neck * 1.16, y + h * 0.66), (w * neck * 1.16, y + h * 0.72)]
    out += [(w * neck * math.cos(math.pi / 2 * i / 5), y + h * (0.72 + 0.28 * math.sin(math.pi / 2 * i / 5))) for i in range(6)]
    return out


def guild_houses():
    # x north-east, z south-east; the town hall (its own model) stands to the south-west, the King's House across from it.
    k = Kit()
    stones = [mat(f"gh_stone{i}", c, 0.92) for i, c in enumerate((0xC4B99F, 0xB3A88F, 0xCFC6B0, 0xBBAF92, 0xD6CEBC))]
    white, trim = mat("gh_white", 0xE3DDCE, 0.9), mat("gh_trim", 0xDBD3C0, 0.9)
    dark, sash, wood = mat("gh_glass", 0x2C3135, 0.35, 0.2), mat("gh_sash", 0x8B867A, 0.8), mat("gh_wood", 0x6E2F25, 0.8)
    gold, slate, tile = mat("gh_gold", 0xE0B23F, 0.3, 0.55), mat("gh_slate", 0x545A60, 0.75, 0.1), mat("gh_tile", 0x8C5545, 0.9)
    grey, green = mat("gh_grey", 0x8E8B82, 0.93), mat("gh_awning", 0x2E5A44, 0.85)

    def light(F, s, y, w, h, bars=2, m=sash):
        """A tall window with a stone cross in it, many small panes."""
        k.poly(dark, F(s - w, y, 0.05), F(s + w, y, 0.05), F(s + w, y + h, 0.05), F(s - w, y + h, 0.05))
        for i in range(1, bars):
            q = mix(-w, w, i / bars)
            k.poly(m, F(s + q - 0.07, y, 0.09), F(s + q + 0.07, y, 0.09), F(s + q + 0.07, y + h, 0.09), F(s + q - 0.07, y + h, 0.09))
        for t in (0.36, 0.68):
            k.poly(m, F(s - w, y + h * t - 0.07, 0.09), F(s + w, y + h * t - 0.07, 0.09), F(s + w, y + h * t + 0.07, 0.09), F(s - w, y + h * t + 0.07, 0.09))

    def front(x, z, ax, az, w, deep, floors, n, m, kind, rise, wide=0.36, frames=sash, roof=slate, tan=None, shop=green):
        """One house: its front's middle, which way that faces, half its width, how deep it is, its floors' levels, n windows on each."""
        F = facing(x, z, ax, az)
        H = floors[-1]
        k.box(m, (2 * w, H + 1, deep), (0, -1, -deep / 2), F)
        ridge = H + rise * 0.82
        for e in (-1, 1):
            k.poly(roof, F(e * w, H, -0.3), F(e * w, H, -deep), F(0, ridge, -deep), F(0, ridge, -0.3))
        k.poly(m, F(-w, H, -deep), F(w, H, -deep), F(0, ridge, -deep))
        bay = 2 * w / n
        # The ground floor: a door, shop windows, a green awning over them.
        for i in range(n):
            s = -w + (i + 0.5) * bay
            k.poly(dark, F(s - bay * 0.36, 0.25, 0.05), F(s + bay * 0.36, 0.25, 0.05), F(s + bay * 0.36, floors[0] - 1.0, 0.05), F(s - bay * 0.36, floors[0] - 1.0, 0.05))
            k.poly(frames, F(s - bay * 0.36, floors[0] - 2.0, 0.09), F(s + bay * 0.36, floors[0] - 2.0, 0.09), F(s + bay * 0.36, floors[0] - 1.84, 0.09), F(s - bay * 0.36, floors[0] - 1.84, 0.09))
        if shop:
            k.poly(shop, F(-w * 0.9, floors[0] - 0.9, 0.1), F(w * 0.9, floors[0] - 0.9, 0.1), F(w * 0.9, floors[0] - 1.7, 1.5), F(-w * 0.9, floors[0] - 1.7, 1.5))
        for j, (y0, y1) in enumerate(zip(floors, floors[1:])):
            for i in range(n):
                light(F, -w + (i + 0.5) * bay, y0 + 0.55, bay * wide, y1 - y0 - 1.15, 2, frames)
            for i in range(n + 1):
                s = max(-w + 0.24, min(w - 0.24, -w + i * bay))
                k.box(trim, (0.42, y1 - y0, 0.34), (s, y0, 0.14), F)
                k.box(gold, (0.56, 0.26, 0.42), (s, y1 - 0.62, 0.16), F)
        for y in floors:
            k.cornice(trim, F, -w - 0.05, w + 0.05, [(0, y - 0.32), (0.34, y - 0.1), (0.42, y + 0.1), (0, y + 0.24)], True)
        k.box(gold, (1.5, 0.7, 0.16), (0, floors[1] - 0.45 if len(floors) > 1 else H, 0.3), F)
        # What it ends in.
        if kind == "scroll":
            cut_out(k, m, F, scroll(w, H, rise), -0.5, 0.1, trim)
            light(off(F, 0.1), 0, H + rise * 0.14, w * 0.2, rise * 0.36, 2, frames)
            k.poly(dark, *disc(F, rise * 0.075, 0.13, 0, H + rise * 0.82, 10))
            for e in (-1, 1):
                light(off(F, 0.1), e * w * 0.5, H + rise * 0.05, w * 0.13, rise * 0.17, 1, frames)
                k.turned(gold, [(0.12, 0), (0.42, 0.5), (0.2, 0.95), (0.34, 1.2), (0.03, 1.8)], 6, F(e * (w - 0.4), H + 0.2, -0.1), angle=50)
            k.turned(gold, [(0.4, 0), (0.5, 0.5), (0.16, 1.0), (0.3, 1.4), (0.03, 2.2)], 8, F(0, H + rise, -0.2), angle=50)
        elif kind == "stern":
            # (The boatmen's: the back of a ship, its windows in a row, a curved top.)
            out = [(w, H), (w, H + rise * 0.3), (w * 0.8, H + rise * 0.36), (w * 0.86, H + rise * 0.62), (w * 0.7, H + rise * 0.68), (w * 0.62, H + rise * 0.86), (w * 0.3, H + rise * 0.97), (0, H + rise)]
            cut_out(k, m, F, out, -0.9, 0.5, trim)
            G = off(F, 0.5)
            for s in (-0.5, 0, 0.5):
                light(G, s * w, H + rise * 0.38, w * 0.17, rise * 0.2, 1, frames)
            light(G, 0, H + rise * 0.06, w * 0.3, rise * 0.2, 2, frames)
            k.poly(gold, *disc(G, rise * 0.1, 0.12, 0, H + rise * 0.8, 10))
            for e in (-1, 1):
                k.ball(gold, 0.4, F(e * w * 0.8, H + rise * 0.72, 0.3), segs=6, rings=4)
        elif kind == "point":
            k.poly(m, F(-w, H + 0.2, -0.4), F(w, H + 0.2, -0.4), F(0, H + rise, -0.4))
            k.poly(m, F(-w * 0.9, H + 0.3, 0.12), F(w * 0.9, H + 0.3, 0.12), F(0, H + rise * 0.88, 0.12))
            for e in (-1, 1):
                k.add(trim, [F(e * (w + 0.3), H + 0.2, 0.5), F(0, H + rise + 0.2, 0.5), F(0, H + rise - 0.35, 0.5), F(e * (w - 0.6), H + 0.2, 0.5), F(e * (w + 0.3), H + 0.2, -0.5), F(0, H + rise + 0.2, -0.5), F(0, H + rise - 0.35, 0.1), F(e * (w - 0.6), H + 0.2, 0.1)],
                      [(0, 1, 2, 3), (0, 1, 5, 4), (3, 2, 6, 7)], 20)
            k.ball(gold, 0.6, F(0, H + rise * 0.42, 0.2), (1, 1, 1), 8, 5)
            k.turned(gold, [(0.3, 0), (0.5, 0.6), (0.1, 1.2), (0.03, 2.4)], 6, F(0, H + rise + 0.1, 0), angle=50)
        elif kind == "saint":
            # (A round-topped attic, a saint on it.)
            out = [(w, H), (w, H + rise * 0.12), (w * 0.56, H + rise * 0.3), (w * 0.52, H + rise * 0.62)] + [(w * 0.62 * math.cos(math.pi / 2 * i / 4), H + rise * (0.66 + 0.2 * math.sin(math.pi / 2 * i / 4))) for i in range(5)]
            cut_out(k, m, F, out, -0.6, 0.1, trim)
            bowed(k, dark, trim, off(F, 0.08), 0, H + rise * 0.16, H + rise * 0.6, w * 0.24, 0.16, True, 5)
            statue(k, trim, F(0, H + rise * 0.86, -0.25), 2.7, triangles=90)
            for e in (-1, 1):
                k.turned(gold, [(0.12, 0), (0.4, 0.5), (0.2, 0.9), (0.03, 1.6)], 6, F(e * (w - 0.4), H + rise * 0.14, -0.2), angle=50)
        elif kind == "dome":
            fence(k, trim, F, -w, w, H + 0.2, 1.1, 0.1, 0.8)
            for i in range(6):
                statue(k, trim, F(mix(-w + 0.6, w - 0.6, i / 5), H + 1.2, 0), 2.0, triangles=60)
            at = F(0, 0, -5.4)
            k.turned(white, [(3.6, H), (3.6, H + 5.4), (4.0, H + 5.7), (4.0, H + 6.2)], 8, (at[0], 0, at[2]), turn=TAU / 16, angle=20)
            for i in range(8):
                Q = around(TAU * i / 8, 3.6 * math.cos(TAU / 16), 0, at[0], at[2])
                light(Q, 0, H + 1.2, 0.8, 3.6, 2, frames)
            k.turned(slate, [(3.9, H + 6.1), (3.8, H + 7.6), (3.2, H + 9.2), (2.0, H + 10.4), (0.9, H + 10.9)], 16, (at[0], 0, at[2]), angle=30)
            for i in range(8):
                a = TAU * (i + 0.5) / 8
                k.pipe(gold, [(at[0] + math.cos(a) * r, y, at[2] + math.sin(a) * r) for r, y in ((3.95, H + 6.2), (3.85, H + 7.6), (3.25, H + 9.2), (2.05, H + 10.4), (0.9, H + 11.0))], 0.12, 4)
            k.turned(gold, [(0.9, H + 10.8), (0.7, H + 11.8), (0.2, H + 12.2), (0.5, H + 12.8), (0.05, H + 13.4)], 8, (at[0], 0, at[2]), angle=40)
            statue(k, gold, (at[0], H + 13.3, at[2]), 2.4, triangles=90)

    A = stones
    # Along the north-west: the Fox, the Horn, the She-Wolf, the Sack, the Wheelbarrow, the King of Spain.
    F4 = [4.6, 9.0, 13.2, 16.8]
    front(-22.6, -51.4, 0.12, 1, 3.8, 23, [4.6, 9.2, 13.4, 16.6], 3, A[3], "saint", 7.0)
    front(-15.4, -49.4, 0.12, 1, 3.5, 24, [4.6, 9.0, 13.0, 16.4], 3, A[1], "stern", 8.4, frames=wood)
    front(-8.4, -48.2, 0, 1, 3.8, 26, [4.8, 9.6, 14.2, 18.2], 3, A[2], "point", 3.6)
    front(-0.9, -47.8, 0, 1, 3.6, 20, F4, 3, A[0], "scroll", 8.2)
    front(6.5, -47.3, 0, 1, 3.85, 20, F4, 3, A[4], "scroll", 7.6)
    front(17.6, -47.0, 0, 1, 7.3, 24, [5.2, 10.4, 15.0], 7, A[2], "dome", 4.0, 0.34)
    # North-east, up to the King's House: the Ass, Saint Barbara, the Oak and the Little Fox, the Peacock, the Helmet.
    front(31.6, -49.0, -1, 0, 2.8, 20, [4.0, 7.6, 11.0], 2, A[1], "scroll", 5.0, shop=None)
    front(31.5, -44.6, -1, 0, 2.3, 20, [4.2, 8.0, 11.6], 2, white, "scroll", 5.0)
    front(31.5, -40.4, -1, 0, 2.3, 22, [4.4, 8.4, 12.2], 2, A[4], "scroll", 5.2, frames=wood)
    front(31.2, -34.8, -1, 0, 3.2, 19, [4.4, 8.6, 12.6, 15.6], 3, A[0], "scroll", 5.6)
    front(30.7, -29.0, -1, 0, 2.5, 16, [4.4, 8.4, 12.2], 2, white, "scroll", 5.4)
    front(30.2, -22.8, -1, 0, 3.6, 17, [4.6, 9.0, 13.0], 3, A[2], "scroll", 6.0)
    # And past it: the Gold Merchant, the Pigeon (Victor Hugo's), the Golden Boat of the tailors, the Angel, Joseph and Anne, the Stag.
    front(27.6, 23.9, -1, 0.1, 2.9, 19, [4.4, 8.6, 12.4], 2, A[1], "scroll", 5.6)
    front(27.0, 30.6, -1, 0.1, 3.9, 19, [4.4, 8.6, 12.6], 4, white, "scroll", 6.4, frames=wood)
    front(26.3, 38.9, -1, 0.05, 4.3, 21, [4.8, 9.4, 13.8], 5, A[0], "saint", 9.0)
    front(25.8, 46.1, -1, 0.1, 2.9, 21, [4.6, 9.2, 13.4], 3, A[4], "point", 3.6)
    front(25.0, 52.4, -1, 0.1, 3.3, 20, [4.2, 8.0, 11.6, 14.6], 4, A[2], "scroll", 5.0)
    front(24.2, 58.8, -1, 0.1, 3.0, 18, [4.2, 8.0, 11.6], 2, A[3], "scroll", 4.8)
    # South-west beside the town hall: the Star, the Swan, the brewers' Golden Tree, the Rose, Mount Tabor.
    front(-34.8, 23.7, 1, -0.2, 3.2, 14, [5.0, 9.0, 12.6], 2, A[1], "scroll", 5.6)
    front(-36.2, 31.2, 1, -0.15, 4.2, 17, [5.0, 10.2, 15.0], 3, A[4], "dormer", 6.0)
    front(-35.6, 39.8, 1, -0.3, 4.4, 17, [5.0, 10.0, 15.2], 3, A[2], "saint", 8.6)
    front(-33.6, 47.4, 1, -0.2, 3.3, 14, [4.4, 8.6, 12.4], 3, A[0], "scroll", 5.8)
    front(-32.2, 53.4, 1, -0.3, 2.8, 13, [4.2, 8.0, 11.4], 3, white, "scroll", 5.0, frames=wood)
    # (The Swan has a round-topped dormer in a tall slate roof.)
    G = facing(-36.2, 31.2, 1, -0.15)
    for e in (-1, 1):
        k.poly(slate, G(e * 4.2, 15.2, 0.1), G(0, 15.2, 0.1), G(0, 21.4, -3.4), G(e * 4.2, 21.4, -3.4))
    k.box(trim, (3.4, 2.6, 1.2), (0, 15.2, -0.4), G)
    cut_out(k, trim, off(G, 0.1), [(2.1, 17.6)] + [(2.1 * math.cos(math.pi / 2 * i / 5), 17.8 + 1.5 * math.sin(math.pi / 2 * i / 5)) for i in range(6)], -0.9, 0.3)
    light(off(G, 0.2), 0, 15.7, 0.8, 1.9)
    # The corner by the Rue des Chapeliers.
    front(-30.4, 62.4, 0.35, -1, 4.6, 18, [4.4, 8.4, 12.0, 15.0], 4, A[3], "scroll", 6.0)
    front(-38.0, 65.0, 0.45, -1, 3.6, 17, [4.2, 8.0, 11.6], 3, A[4], "scroll", 5.4)

    # The Dukes of Brabant's: seven houses behind one great front, a bowed gable in its middle.
    F, w, H = facing(-1.2, 63.4, 0.128, -0.992), 23.4, 18.0
    k.box(A[1], (2 * w, H + 1, 17), (0, -1, -8.5), F)
    rows = [[F(s, y, d) for s in (-w, w)] for y, d in ((H + 0.8, 0.1), (H + 6.4, -2.6), (H + 7.8, -8.5), (H + 6.4, -14.6), (H + 0.6, -17.2))]
    k.grid(slate, rows, angle=20)
    for e in (-1, 1):
        k.poly(slate, *[F(e * w, y, d) for y, d in ((H + 0.8, 0.1), (H + 6.4, -2.6), (H + 7.8, -8.5), (H + 6.4, -14.6), (H + 0.6, -17.2))])
    n = 19
    bay = 2 * w / n
    for i in range(n):
        s = -w + (i + 0.5) * bay
        for y, h in ((1.6, 2.6), (6.2, 3.5), (10.9, 3.0), (14.6, 1.9)):
            light(F, s, y, bay * 0.3, h)
            k.box(trim, (bay * 0.72, 0.22, 0.3), (s, y + h, 0.1), F)
        if i % 2 == 0 and abs(i - 9) > 3:
            dormer(k, trim, slate, dark, F, s, H + 1.2, -0.6, 0.7, 1.9, 2.4)
    for i in range(n + 1):
        s = max(-w + 0.5, min(w - 0.5, -w + i * bay))
        flat(k, trim, F, s, 5.4, H - 1.2, 0.6, 0.4)
        k.box(gold, (0.8, 0.5, 0.5), (s, H - 1.9, 0.2), F)
    for y, d in ((5.2, 0.6), (H - 0.6, 0.9)):
        k.cornice(trim, F, -w - 0.2, w + 0.2, [(0, y - 0.6), (d * 0.6, y - 0.2), (d, y), (d, y + 0.4), (0, y + 0.6)])
    out = [(7.6, H)] + [(7.6 * math.cos(math.pi / 2 * i / 8), H + 0.6 + 4.4 * math.sin(math.pi / 2 * i / 8)) for i in range(9)]
    cut_out(k, A[1], F, out, -1.2, 0.5, trim)
    k.ball(gold, 1.2, F(0, H + 2.4, 0.5), (0.8, 1.15, 0.3), 10, 6)
    for e in (-1, 1):
        for q in (2.4, 4.4):
            statue(k, trim, F(e * q, H + 0.7, 0.7), 2.0 - abs(q - 2.4) * 0.3, triangles=70)
    for s in (-14.6, 0, 14.6):
        for i in range(5):
            k.box(grey, (4.6 - i * 0.4, 0.26, 2.6 - i * 0.45), (s, i * 0.26 - 0.05, 0.9 - i * 0.1), F)
    for s in (-w + 1.6, -8.6, 8.6, w - 1.6):
        k.box(tile, (1.4, 3.6, 2.6), (s, H + 5.6, -8.5), F)
    block(k, A[1], 3, 22, 80, 95, 14.6, -1)
    slated(k, slate, 2.6, 22.4, 79.6, 95.4, 14.6, 18.6, 4.0, "x")
    front(25.2, 66.8, 0, -1, 2.9, 26, [4.4, 8.8, 13.0], 3, A[2], "scroll", 6.0)

    # The King's House: two open galleries one over the other, a third row of windows, a tall roof thick with dormers, a lantern tower.
    x0, x1, z0, z1, H = 28.6, 50, -15.4, 17.0, 17.4
    zm, w = (z0 + z1) / 2, (z1 - z0) / 2
    block(k, grey, x0, x1, z0, z1, H, -1)
    slated(k, slate, x0 - 0.2, x1 + 0.2, z0 + 0.4, z1 - 0.4, H + 0.4, H + 12.4, 0.0, "z")
    for z, e in ((z0, -1), (z1, 1)):
        G = facing((x0 + x1) / 2, z, 0, e)
        h2 = (x1 - x0) / 2
        for i in range(6):
            k.box(grey, (2 * h2 * (1 - i / 6) + 0.5, 12.6 / 6 + 0.5, 0.9), (0, H + 12.6 * i / 6, -0.3), G)
            for c in (-1, 1):
                p = G(c * h2 * (1 - i / 6), H + 12.6 * (i + 1) / 6 + 0.4, -0.3)
                pinnacle(k, trim, p[0], p[1], p[2], 2.2, 0.3)
        for y, h in ((2, 3.4), (7.4, 3.6), (12.6, 3.4)):
            for s in spread(-h2 + 1.6, h2 - 1.6, 3.6):
                tall_window(k, trim, dark, G, s, y, y + h, 0.95, 1, 0.06, True, 0.14)
        for s, y in ((-2.4, H + 2), (2.4, H + 2), (0, H + 6)):
            tall_window(k, trim, dark, G, s, y, y + 2.6, 0.7, 1, 0.12, True, 0.12)
    F = facing(x0, zm, -1, 0)
    n = 9
    bay = 2 * w / n
    out = 2.6
    for i in range(n):
        s = -w + (i + 0.5) * bay
        if i != 4:
            k.arch(grey, off(F, out), s - bay / 2, s + bay / 2, 0, 6.6, s, bay * 0.38, 3.6, 0, 0.7, 7, (0.2, 0.14), None, rise=1.1)
            k.arch(grey, off(F, out), s - bay / 2, s + bay / 2, 6.6, 12.0, s, bay * 0.38, 9.4, 7.7, 0.7, 7, (0.2, 0.14), None, rise=0.8)
        for y, y1 in ((0.4, 5.4), (7.4, 11.2)):
            tall_window(k, trim, dark, F, s, y, y1, bay * 0.3, 2, 0.06, False, 0.14)
        tall_window(k, trim, dark, F, s, 13.0, 16.6, bay * 0.3, 2, 0.06, True, 0.14)
        k.box(trim, (bay * 0.6, 0.16, 0.16), (s, 14.8, 0.1), F)
        dormer(k, trim, slate, dark, F, s, H + 1.2, -0.7, 0.75, 2.2, 2.6)
        if i % 2 == 0:
            dormer(k, slate, slate, dark, F, s, H + 6.2, -5.0, 0.55, 1.5, 2.0)
    for i in range(n + 1):
        s = -w + i * bay
        p = F(s, 12.0, out - 0.2)
        k.box(grey, (0.5, 12.0, 0.5), (s, 0, out + 0.1), F)
        pinnacle(k, trim, p[0], p[1], p[2], 3.0, 0.32)
        p = F(s, H + 0.4, 0.2)
        pinnacle(k, trim, p[0], p[1], p[2], 3.4, 0.32)
        if i % 2:
            statue(k, trim, F(s, 13.4, 0.5), 1.7, triangles=60)
    for y in (6.6, 12.0):
        k.poly(grey, F(-w, y, 0), F(w, y, 0), F(w, y, out), F(-w, y, out))
        k.cornice(trim, off(F, out), -w, w, [(0, y - 0.3), (0.3, y - 0.1), (0.3, y + 0.15), (0, y + 0.2)])
    for e in (-1, 1):
        for y0, y1, spring in ((0, 6.6, 3.6), (6.6, 12.0, 9.4)):
            G = facing(*F(e * w, 0, out / 2)[::2], 0, -e)
            k.arch(grey, G, -out / 2 - 0.1, out / 2 + 0.1, y0, y1, 0, 0.9, spring, y0, 0.5, 5, None, None)
    fence(k, trim, off(F, out), -w, w, 12.1, 1.1, 0, 0.8)
    fence(k, trim, F, -w, w, H + 0.2, 1.2, 0.2, 0.8)
    k.cornice(trim, F, -w, w, [(0, H - 0.4), (0.4, H - 0.1), (0.4, H + 0.2), (0, H + 0.3)])
    # The stair up to its porch, the tower over it.
    for i in range(7):
        k.box(grey, (6.4 - i * 0.2, 0.22, 3.8 - i * 0.42), (0, i * 0.22 - 0.05, out + 1.9 - i * 0.21), F)
    G = off(F, out + 0.6)
    k.arch(grey, G, -2.4, 2.4, 0, 7.4, 0, 1.5, 4.4, 0, 3.2, 8, (0.3, 0.25), None, rise=1.2)
    k.arch(grey, G, -2.4, 2.4, 7.4, 13.4, 0, 1.4, 10.4, 8.6, 3.2, 8, (0.3, 0.25), dark, rise=1.0)
    cut_out(k, grey, G, [(2.4, 13.4), (1.5, 15.6), (1.7, 16.0), (0.7, 18.0), (0, 18.4)], -0.6, 0.0, trim)
    for e in (-1, 1):
        p = G(e * 2.4, 0, -0.1)
        k.turned(grey, [(0.55, 0), (0.55, 14.6)], 8, (p[0], 0, p[2]), angle=20)
        pinnacle(k, trim, p[0], 14.4, p[2], 5.4, 0.55)
    at = F(0, 0, -2.4)
    k.box(grey, (4.8, 14, 4.8), (at[0], H, at[2]))
    for name, Q, half in onto(at[0] - 2.4, at[0] + 2.4, at[2] - 2.4, at[2] + 2.4):
        for y in (H + 2.0, H + 7.6):
            for s in (-1.05, 1.05):
                tall_window(k, trim, dark, Q, s, y, y + 4.4, 0.62, 1, 0.05, True, 0.14)
        for y in (H + 7.0, H + 13.6):
            k.cornice(trim, Q, -half, half, [(0, y - 0.3), (0.4, y), (0.4, y + 0.3), (0, y + 0.4)])
        fence(k, trim, Q, -half, half, H + 14, 1.2, 0.2, 0.8)
    for a in (-1, 1):
        for b in (-1, 1):
            k.turned(grey, [(0.6, H), (0.6, H + 16)], 8, (at[0] + a * 2.4, 0, at[2] + b * 2.4), angle=20)
            pinnacle(k, trim, at[0] + a * 2.4, H + 15.8, at[2] + b * 2.4, 5.0, 0.6)
    k.turned(grey, [(2.0, H + 14), (2.0, H + 20)], 8, (at[0], 0, at[2]), turn=TAU / 16, angle=20)
    for i in range(8):
        Q = around(TAU * i / 8, 2.0 * math.cos(TAU / 16), 0, at[0], at[2])
        tall_window(k, trim, dark, Q, 0, H + 15.4, H + 19.2, 0.42, 1, 0.05, False, 0.1)
        a = TAU * (i + 0.5) / 8
        pinnacle(k, trim, at[0] + math.cos(a) * 2.0, H + 19.6, at[2] + math.sin(a) * 2.0, 3.0, 0.26)
    k.turned(slate, [(2.2, H + 20), (1.7, H + 21.6), (1.9, H + 22.6), (1.1, H + 24.2), (0.6, H + 25.2), (0.75, H + 25.8), (0.08, H + 29.4)], 8, (at[0], 0, at[2]), turn=TAU / 16, angle=25)
    k.ball(gold, 0.36, (at[0], H + 29.6, at[2]), segs=8, rings=5)
    for z in (z0, z1):
        k.turned(grey, [(1.1, 0), (1.1, H + 6)], 8, (x0, 0, z), turn=TAU / 16, angle=20)
        for y in (6.6, 12.0, H, H + 5.6):
            k.turned(trim, [(1.1, y - 0.2), (1.4, y), (1.4, y + 0.3), (1.1, y + 0.4)], 8, (x0, 0, z), turn=TAU / 16, angle=20)
        k.turned(slate, [(1.3, H + 6), (0.06, H + 12)], 8, (x0, 0, z), turn=TAU / 16, angle=20)
        k.ball(gold, 0.25, (x0, H + 12.1, z), segs=6, rings=4)
    return k.node("guild-houses", 5.0, 0.5, 12)


BUILD = {"guild-houses": guild_houses}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
