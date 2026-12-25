"""Antwerp for City Drive, as europe.py: the cathedral with its one great tower, the town hall, the guild houses of the Grote Markt, Brabo throwing the giant's hand, the Steen, the railway cathedral.
  python europe_antwerp.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bronzes import jet, person, water  # noqa: E402
from europe_flanders import crocket, lancet, ogive, wall  # noqa: E402
from europe_guilds import cut_out, scroll  # noqa: E402
from europe_marseille import Marseille  # noqa: E402
from europe_york import buttress, great  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, lion  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402
from sculpt import steed  # noqa: E402


def stones():
    return {
        "stone": mat("aw_stone", 0xD3CBB8, 0.93), "trim": mat("aw_pale", 0xDDD6C5, 0.9), "old": mat("aw_old", 0xB3A995, 0.95), "dim": mat("aw_wall", 0xA79C89, 0.95), "slate": mat("aw_slate", 0x474C52, 0.78), "lead": mat("aw_lead", 0x4A5054, 0.6, 0.25),
        "pane": mat("aw_pane", 0x232A30, 0.3, 0.25), "dark": mat("aw_dark", 0x15161A, 0.95), "gold": mat("aw_gilt", 0xE4B33C, 0.28, 0.85), "sash": mat("aw_sash", 0xD9D3C2, 0.75), "iron": mat("aw_iron", 0x2A2C2E, 0.6, 0.4), "wood": mat("aw_wood", 0x4C372A, 0.85),
        "brown": mat("aw_base", 0x9C8C70, 0.95), "white": mat("aw_front", 0xE3DECF, 0.9), "bronze": mat("aw_bronze", 0x5F9482, 0.6, 0.3), "rock": mat("aw_rubble", 0x6F6555, 0.97), "green": mat("aw_green", 0x7FA592, 0.7, 0.2),
        "shade": mat("aw_awning", 0x2A2B2D, 0.9), "tile": mat("aw_tile", 0x9A5B45, 0.9), "brick": mat("aw_brick", 0x9A5744, 0.93), "grey": mat("aw_quoin", 0xA8A394, 0.94), "steel": mat("aw_steel", 0x7C3230, 0.55, 0.4), "glass": mat("aw_glass_pane", 0x6F8791, 0.25, 0.3), "light": mat("aw_inner", 0xE6E1D3, 0.9),
        "scale": mat("aw2_slate", 0x5B6D7E, 0.7), "butter": mat("aw_butter", 0xE3D29B, 0.85), "granite": mat("aw_granite", 0x7A3B30, 0.4), "pink": mat("aw3_base", 0xB59C82, 0.95), "umbra": mat("aw3_slate", 0x4A3F38, 0.75), "sky": mat("aw_sky_pane", 0x86A0A8, 0.2, 0.3), "teal": mat("aw_teal", 0x4E6E66, 0.7),
        "rub": mat("aw2_rubble", 0xC4B48F, 0.95), "rub2": mat("aw3_rubble", 0x8C7C66, 0.97), "mod": mat("aw4_brick", 0x9D988C, 0.93), "road": mat("aw_cobble", 0x7D776D, 0.95), "timber": mat("aw_timber", 0x3E3129, 0.9), "flag": mat("aw_flag", 0x2B2D3A, 0.85),
        "rose": mat("aw_rose", 0xB79C8F, 0.6), "foot": mat("aw2_wall", 0x9B8680, 0.95), "foot2": mat("aw3_wall", 0x8E7A75, 0.95), "umber": mat("aw2_base", 0x8F7C5C, 0.95), "umber2": mat("aw2_pale", 0xA5936F, 0.93), "red": mat("aw_red", 0x6B2F28, 0.8),
    }


class Antwerp(Marseille):
    def __init__(self):
        super().__init__()
        self.m = {**self.m, **stones()}

    def lights(self, F, s0, s1, y0, y1, n, m="trim", d=0.0, head="flat", post=0.3, cross=0.6, half=True, order=False, deep=0.28):
        """A whole floor of tall windows side by side, only slim posts between them: each with a mullion and a crossbar."""
        k, m, f = self.k, self.m[m], self.m["sash"]
        w = (s1 - s0) / n
        k.poly(self.m["pane"], F(s0, y0, d - deep), F(s1, y0, d - deep), F(s1, y1, d - deep), F(s0, y1, d - deep))
        for i in range(n + 1):
            s = min(s1 - post / 2, max(s0 + post / 2, s0 + w * i))
            k.box(m, (post, y1 - y0, deep + 0.1), (s, y0, d - deep / 2 + 0.05), F)
            if order:
                k.pipe(m, [F(s, y0 + 0.25, d + 0.16), F(s, y1 - 0.35, d + 0.16)], [post * 0.46, post * 0.38], 6, caps=False)
                k.box(m, (post * 1.3, 0.35, 0.34), (s, y1 - 0.35, d + 0.14), F)
                k.box(m, (post * 1.2, 0.25, 0.32), (s, y0, d + 0.14), F)
        for i in range(n):
            a, b = s0 + w * i + post / 2, s0 + w * (i + 1) - post / 2
            c, g = (a + b) / 2, d - deep + 0.07
            if half:
                k.poly(f, F(c - 0.055, y0, g), F(c + 0.055, y0, g), F(c + 0.055, y1, g), F(c - 0.055, y1, g))
            for t in (cross if isinstance(cross, tuple) else (cross,)):
                y = mix(y0, y1, t)
                k.poly(f, F(a, y - 0.06, g), F(b, y - 0.06, g), F(b, y + 0.06, g), F(a, y + 0.06, g))
            if head != "flat":
                r = (b - a) / 2
                rise = r if head == "round" else r * 0.42
                arc = [(c - r * math.cos(math.pi * j / 8), y1 - rise + rise * math.sin(math.pi * j / 8)) for j in range(9)]
                k.grid(m, [[F(p, q, d) for p, q in arc], [F(p, y1, d) for p, _ in arc]])
                k.grid(m, [[F(p, q, d) for p, q in arc], [F(p, q, d - deep) for p, q in arc]], angle=40)

    def needle(self, m, F, s, y, d, h, r=0.22):
        """A little stone obelisk."""
        self.k.turned(m, [(r, 0), (r, h * 0.12), (r * 1.4, h * 0.14), (r * 1.1, h * 0.22), (r * 0.7, h * 0.26), (0.03, h)], 4, F(s, y, d), turn=math.pi / 4, angle=20)

    def clock(self, F, s, y, r, d=0.12):
        k, m = self.k, self.m
        k.poly(m["dark"], *disc(F, r * 0.72, d, s, y, 20))
        k.grid(m["gold"], [disc(F, q, d + 0.05, s, y, 20) for q in (r * 0.72, r)], True, 20)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(m["gold"], [F(s + math.cos(a) * r * 0.5, y + math.sin(a) * r * 0.5, d + 0.07), F(s + math.cos(a) * r * 0.76, y + math.sin(a) * r * 0.76, d + 0.07)], 0.07, 4)
        for a, l in ((2.1, 0.5), (0.7, 0.68)):
            k.pipe(m["gold"], [F(s, y, d + 0.1), F(s + math.cos(a) * r * l, y + math.sin(a) * r * l, d + 0.1)], 0.08, 4)


# ------------------------------------------------------------------------ the cathedral of Our Lady
def cathedral():
    # heading 98.5: x to the choir, z to the south ( Groenplaats ); its towers stand over the Handschoenmarkt at x-.
    b = Antwerp()
    k, m = b.k, b.m
    P, T, G, R = m["stone"], m["trim"], m["pane"], m["slate"]
    AX = 1.0

    def corner(x, z, h, y, tall, r=0.55, knobs=3):
        for a in (-1, 1):
            for c in (-1, 1):
                crocket(k, T, x + a * h, y, z + c * h, r, tall, knobs)

    def band(faces, y, h=0.5, out=0.4):
        for F, w in faces:
            ledge(k, T, F, -w - out, w + out, y, h, 0, out)

    def pierce(faces, y, high=1.5, step=1.2):
        """A pierced parapet: a rail, its posts, small trefoils between."""
        for F, w in faces:
            k.box(T, (2 * w, 0.22, 0.24), (0, y + high - 0.22, 0.1), F)
            n = max(2, round(2 * w / step))
            for i in range(n):
                s, g = mix(-w, w, (i + 0.5) / n), w / n
                k.grid(T, [[F(s - g, y, 0.1), F(s, y + high * 0.8, 0.1), F(s + g, y, 0.1)], [F(s - g + 0.2, y, 0.1), F(s, y + high * 0.8 - 0.35, 0.1), F(s + g - 0.2, y, 0.1)]], angle=20)
                k.box(T, (0.14, high, 0.16), (s - g, y, 0.1), F)

    def square(x, z, h):
        return [(facing(x + a * h, z + c * h, a, c), h) for a, c in ((1, 0), (-1, 0), (0, 1), (0, -1))]

    def tower(x, z, top):
        """The square storeys both towers share."""
        faces = square(x, z, 7.7)
        levels = [(0, 21), (21, 44), (44, 66)] if top > 60 else [(0, 21), (21, 38), (38, top)]
        for F, h in faces:
            wall(k, P, F, -h, h, 0, top, 0, 5.5)
            for i, (y0, y1) in enumerate(levels):
                if i == 0:
                    lancet(k, T, G, F, 0, 7.0, 18.6, 2.5, 0.08, 0.5, 3, (12.6,))
                    b.lights(F, -5.2, 5.2, 2.0, 5.0, 8, "trim", 0.1, "round", 0.3, (), False, deep=0.1)
                else:
                    for s in (-2.75, 2.75):
                        lancet(k, T, G, F, s, y0 + 3.4, y1 - 2.6, 1.75, 0.1, 0.4, 2, (mix(y0 + 3.4, y1 - 2.6, 0.4),))
                        k.grid(T, [[F(s - 2.2, y1 - 3.4, 0.3), F(s, y1 + 0.6, 0.3), F(s + 2.2, y1 - 3.4, 0.3)], [F(s - 1.85, y1 - 3.6, 0.3), F(s, y1 - 0.1, 0.3), F(s + 1.85, y1 - 3.6, 0.3)]], angle=20)
                        k.ball(T, 0.32, F(s, y1 + 0.9, 0.3), (1, 1.4, 1), 6, 4)
                    k.box(T, (0.5, y1 - y0 - 1.0, 0.5), (0, y0 + 0.4, 0.2), F)
                    b.lights(F, -5.2, 5.2, y0 + 0.7, y0 + 2.8, 9, "trim", 0.08, "round", 0.26, (), False, deep=0.1)
                    for s in (-5.1, 5.1):                                              # slim shafts up the wall
                        k.box(T, (0.3, y1 - y0 - 0.6, 0.34), (s, y0 + 0.3, 0.14), F)
                ledge(k, T, F, -h - 0.4, h + 0.4, y1 - 0.4, 0.6, 0, 0.55)
            for e in (-1, 1):                                                         # the buttresses: they step back at every floor, a pinnacle on each step
                steps, d = [], 3.3
                for i, (y0, y1) in enumerate(levels):
                    steps.append((y0, y1 + 0.2, d))
                    crocket(k, T, *[F(e * (h - 1.0), 0, d - 0.55)[q] for q in (0,)], y1 - 1.2, F(e * (h - 1.0), 0, d - 0.55)[2], 0.42, 6.0, 2)
                    b.lights(lambda s, y, q, e=e, F=F, d=d: F(e * (h - 1.0) + s, y, d + q), -0.75, 0.75, y0 + 2.0, y1 - 3.0, 1, "trim", 0.08, "round", 0.22, (), True, deep=0.06)
                    d -= 0.85
                buttress(k, P, F, e * (h - 1.0), 1.9, steps)
        return faces

    # ---- the north tower, all the way up
    x, z = -46.6, -15.7
    faces = tower(x, z, 66)
    pierce([(F, h + 0.3) for F, h in faces], 66.4, 1.6)
    up = square(x, z, 6.0)
    for F, h in up:
        wall(k, P, F, -h, h, 66, 80, 0, 4)
        b.clock(F, 0, 72.2, 2.9, 0.5)
        k.poly(T, *disc(F, 3.2, 0.3, 0, 72.2, 20))
        for s in (-1.4, 1.4):
            lancet(k, T, G, F, s, 75.8, 80.6, 0.95, 0.12, 0.3, 1)
        for s in (-4.6, 4.6):
            lancet(k, T, m["dark"], F, s, 68.4, 78, 0.6, 0.1, 0.24, 0)
        ledge(k, T, F, -h - 0.3, h + 0.3, 79.6, 0.6, 0, 0.4)
    for a in (-1, 1):                                                                 # four turrets, free of the octagon, tied to it with flying arches
        for c in (-1, 1):
            cx, cz = x + a * 6.7, z + c * 6.7
            k.turned(P, [(1.25, 66), (1.25, 84)], 8, (cx, 0, cz), angle=20)
            for q in range(4):
                Q = facing(cx + math.cos(q * TAU / 4) * 1.0, cz + math.sin(q * TAU / 4) * 1.0, math.cos(q * TAU / 4), math.sin(q * TAU / 4))
                k.box(T, (0.3, 17.5, 0.5), (0, 66.4, 0.2), Q)
            crocket(k, T, cx, 83.6, cz, 0.95, 11.5, 4)
            for q in range(4):
                an = q * TAU / 4 + TAU / 8
                crocket(k, T, cx + math.cos(an) * 1.35, 82.4, cz + math.sin(an) * 1.35, 0.25, 4.6, 1)
            for y in (81.0, 88.0):
                pts = [(mix(cx, x + a * 3.6, t), y + 3.4 * math.sin(t * math.pi / 2), mix(cz, z + c * 3.6, t)) for t in (0, 0.25, 0.5, 0.75, 1)]
                k.pipe(T, pts, 0.34, 4)
    eight = b.prism(P, x, z, 5.3, 8, 80, 98, TAU / 16)
    for F, h, a in eight:
        lancet(k, T, m["dark"], F, 0, 82.0, 95.6, h * 0.62, 0.08, 0.3, 1, (87.5,))
        ledge(k, T, F, -h - 0.15, h + 0.15, 97.6, 0.5, 0, 0.45)
        k.grid(T, [[F(-h, 95.4, 0.3), F(0, 99.8, 0.3), F(h, 95.4, 0.3)], [F(-h + 0.3, 95.1, 0.3), F(0, 99.0, 0.3), F(h - 0.3, 95.1, 0.3)]], angle=20)
    for i in range(8):
        a = TAU * i / 8
        cx, cz = x + math.cos(a) * 5.5, z + math.sin(a) * 5.5
        k.box(T, (0.8, 18, 0.8), (cx, 80, cz))
        crocket(k, T, cx, 97.2, cz, 0.5, 8.6, 3)
        k.pipe(T, [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in ((5.2, 100.0), (4.3, 102.2), (3.5, 103.4))], 0.24, 4)
    pierce([(F, h) for F, h, a in eight], 98.1, 1.4, 1.1)
    for F, h, a in b.prism(P, x, z, 3.5, 8, 98, 109, TAU / 16):
        lancet(k, T, m["dark"], F, 0, 99.6, 107.4, h * 0.62, 0.06, 0.24, 1)
        ledge(k, T, F, -h - 0.1, h + 0.1, 108.7, 0.4, 0, 0.35)
    for i in range(8):                                                                # the crown: eight ribs bending in to the cross, knots and rings about them
        a = TAU * i / 8
        rib = [(3.7, 108), (3.3, 110.4), (2.4, 112.6), (1.9, 114.6), (1.6, 116.2), (0.9, 118.4), (0.35, 120.6)]
        k.pipe(T, [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in rib], [0.36, 0.33, 0.3, 0.27, 0.24, 0.2, 0.16], 4)
        crocket(k, T, x + math.cos(a) * 3.6, 107.8, z + math.sin(a) * 3.6, 0.34, 5.4, 2)
        for r, y in rib[2:6]:
            k.ball(T, 0.34, (x + math.cos(a) * (r + 0.25), y, z + math.sin(a) * (r + 0.25)), (1, 0.9, 1), 5, 4)
    for r, y in ((2.7, 112.0), (1.75, 115.6), (1.0, 118.2)):
        k.turned(T, [(r - 0.22, y), (r + 0.25, y), (r + 0.25, y + 0.35), (r - 0.22, y + 0.35)], 8, (x, 0, z), angle=20)
    k.turned(T, [(0.5, 119.4), (0.75, 120.2), (0.3, 120.8), (0.12, 121.6)], 8, (x, 0, z), angle=40)
    b.cross(m["gold"], x, 121.2, z, 3.0)
    # ---- the south tower, never finished: a low roof and a little spire on it
    x, z = -46.6, 17.7
    faces = tower(x, z, 54)
    pierce([(F, h + 0.3) for F, h in faces], 54.4, 1.7)
    corner(x, z, 7.9, 53.6, 7.5, 0.6)
    k.turned(R, [(10.6, 54.4), (4.2, 60.2), (2.6, 61.0)], 4, (x, 0, z), turn=math.pi / 4, angle=20)
    k.turned(m["lead"], [(2.2, 60.6), (2.2, 64.4), (2.6, 64.6), (2.5, 65.0), (1.0, 68.2), (0.25, 75.0), (0.06, 78)], 8, (x, 0, z), angle=25)
    for i in range(8):
        Q = facing(x + math.cos(TAU * i / 8 + TAU / 16) * 2.05, z + math.sin(TAU * i / 8 + TAU / 16) * 2.05, math.cos(TAU * i / 8 + TAU / 16), math.sin(TAU * i / 8 + TAU / 16))
        lancet(k, m["lead"], m["dark"], Q, 0, 61.6, 64.2, 0.5, 0.06, 0.12, 0)
    b.cross(m["gold"], x, 77.4, z, 2.4)
    # ---- the front between them: the door, the great window, the gable
    F = facing(-52.8, AX, -1, 0)
    w = 6.4
    wall(k, P, F, -w, w, 0, 36, 0, 4.5)
    for i in range(4):
        k.grid(T if i % 2 else P, [ogive(F, 0, 0, 11.2 - i * 0.7, 4.0 - i * 0.42, 1.6 - i * 0.4, 6), ogive(F, 0, 0, 11.2 - i * 0.7 - 0.7, 4.0 - i * 0.42 - 0.42, 1.6 - i * 0.4, 6), ogive(F, 0, 0, 11.2 - i * 0.7 - 0.7, 4.0 - i * 0.42 - 0.42, 1.2 - i * 0.4, 6)], angle=30)
    k.poly(T, *ogive(F, 0, 5.2, 8.6, 2.5, 0.12, 6))
    k.poly(m["wood"], F(-2.3, 0, 0.12), F(2.3, 0, 0.12), F(2.3, 5.0, 0.12), F(-2.3, 5.0, 0.12))
    k.box(T, (0.5, 5.2, 0.4), (0, 0, 0.3), F)
    statue(k, T, tuple(F(0, 5.4, 0.3)), 2.4, math.pi, pose="robe", triangles=240)
    k.grid(T, [[F(-4.6, 9.0, 1.7), F(0, 16.0, 1.7), F(4.6, 9.0, 1.7)], [F(-4.1, 8.8, 1.7), F(0, 14.9, 1.7), F(4.1, 8.8, 1.7)]], angle=20)
    great(k, T, G, F, 0, 16.6, 33.2, 4.4, 6, 0.1, (22.0,), 8)
    ledge(k, T, F, -w, w, 35.4, 0.7, 0, 0.6)
    pierce([(F, w)], 36.1, 1.5)
    k.poly(P, F(-w, 36, -1.0), F(w, 36, -1.0), F(0, 46.5, -1.0))
    great(k, T, G, F, 0, 37.4, 42.6, 1.6, 2, -0.9)
    b.cross(T, -51.8, 46.4, AX, 2.2)
    # ---- the long body: the nave and choir under one high slate roof, three aisles a side in the nave
    EAVE, RIDGE = 27.5, 40.0

    def high(F, s0, s1, n):
        """The upper walls: a pointed window in every bay, a thin buttress and flying arch between."""
        wall(k, P, F, s0, s1, 15.5, EAVE, 0, 5)
        for i in range(n):
            s = mix(s0, s1, (i + 0.5) / n)
            lancet(k, T, G, F, s, 18.0, 26.2, (s1 - s0) / n * 0.3, 0.08, 0.35, 2)
        for i in range(n + 1):
            s = mix(s0, s1, i / n)
            k.box(T, (0.7, EAVE - 15, 0.7), (s, 15, 0.3), F)
            crocket(k, T, F(s, 0, 0.35)[0], EAVE - 0.6, F(s, 0, 0.35)[2], 0.35, 4.4, 2)
        ledge(k, T, F, s0, s1, EAVE - 0.5, 0.6, 0, 0.5)

    def aisle(F, s0, s1, n, deep, gables=True, y1=13.6):
        """The chapels along the outside: a window in each, a buttress and pinnacle between, a slate gable roof over every one."""
        wall(k, P, F, s0, s1, 0, y1, 0, 4.6)
        ledge(k, T, F, s0, s1, 2.4, 0.3, 0, 0.3)
        ledge(k, T, F, s0, s1, y1 - 0.3, 0.55, 0, 0.45)
        for i in range(n):
            s, g = mix(s0, s1, (i + 0.5) / n), (s1 - s0) / n
            great(k, T, G, F, s, 3.6, 11.8, g * 0.3, 4, 0.08, (), 5)
            if gables:
                k.grid(R, [[F(s - g / 2, y1 + 0.2, d), F(s, y1 + 4.4, d * 0.55 + (-deep) * 0.05 - (0 if d else 1.6)), F(s + g / 2, y1 + 0.2, d)] for d in (0.1, -deep)], angle=20)
                k.poly(R, F(s - g / 2, y1 + 0.2, 0.1), F(s + g / 2, y1 + 0.2, 0.1), F(s, y1 + 4.4, -1.6 + 0.055))
        for i in range(n + 1):
            s = mix(s0, s1, i / n)
            buttress(k, P, F, s, 1.1, [(0, 8, 1.7), (8, y1 + 0.6, 1.1)])
            crocket(k, T, F(s, 0, 0.6)[0], y1 - 0.2, F(s, 0, 0.6)[2], 0.4, 5.2, 1)

    for e in (-1, 1):
        N = lambda x, d, e=e: facing(x, AX + e * d, 0, e)  # noqa: E731
        sg = lambda a, c, e=e: sorted((-e * a, -e * c))  # noqa: E731
        high(N(0, 6.6), *sg(-38.5, 8.2), 7)
        high(N(0, 6.6), *sg(22.6, 48.0), 4)
        aisle(N(0, 29.6), *sg(-38.4, 8.0), 7, 6.0)
        aisle(N(0, 28.6), *sg(23.0, 47.6), 4, 6.0)
        for x0, x1, d1 in ((-38.5, 8.2, 23.6), (22.6, 48.0, 22.6)):                    # the inner aisles' flat lead roofs and the arches over them
            k.poly(R, (x0, 17.2, AX + e * 6.6), (x1, 17.2, AX + e * 6.6), (x1, 13.8, AX + e * (d1 + 0.4)), (x0, 13.8, AX + e * (d1 + 0.4)))
            n = 7 if x0 < 0 else 4
            for i in range(1, n):
                x = mix(x0, x1, i / n)
                k.pipe(T, [(x, mix(23.6, 16.4, t) - 1.6 * math.sin(math.pi * t) * 0.5, AX + e * mix(6.8, 17.5, t)) for t in (0, 0.25, 0.5, 0.75, 1)], 0.42, 4)
                k.box(P, (1.0, 5.4, 1.6), (x, 14.2, AX + e * 18))
                crocket(k, T, x, 19.2, AX + e * 18, 0.45, 5.0, 2)
    b.tent(R, -52.6, 48.0, AX - 6.6, AX + 6.6, EAVE, RIDGE, "x", 0.6)
    k.poly(P, (-38.8, EAVE, AX - 6.6), (-38.8, EAVE, AX + 6.6), (-38.8, RIDGE, AX))
    for i in range(25):
        x = mix(-52, 47.6, i / 24)
        if not 6 < x < 25:
            k.box(m["lead"], (0.16, 0.8, 0.1), (x, RIDGE - 0.1, AX))
    # ---- the transept, a great window at either end
    X = 15.4
    for e in (-1, 1):
        out = 36.4 if e > 0 else 36.6
        F = facing(X, AX + e * out, 0, e)
        w = 7.3
        wall(k, P, F, -w, w, 0, EAVE, 0, 4.6)
        k.poly(P, F(-w, EAVE, 0), F(w, EAVE, 0), F(0, RIDGE + 1.6, 0))
        k.grid(T, [[F(-w - 0.3, EAVE - 0.2, q), F(0, RIDGE + 2.4, q), F(w + 0.3, EAVE - 0.2, q)] for q in (0.45, -0.5)], angle=20)
        k.grid(T, [[F(-w - 0.3, EAVE - 0.2, 0.45), F(0, RIDGE + 2.4, 0.45), F(w + 0.3, EAVE - 0.2, 0.45)], [F(-w + 0.6, EAVE - 0.4, 0.45), F(0, RIDGE + 1.0, 0.45), F(w - 0.6, EAVE - 0.4, 0.45)]], angle=20)
        great(k, T, G, F, 0, 9.4, 25.6, 4.9, 6, 0.1, (15.0, 19.4), 8)
        k.grid(T, [ogive(F, 0, 9.4, 26.4, 5.6, 0.3, 8), ogive(F, 0, 9.4, 25.7, 4.95, 0.3, 8), ogive(F, 0, 9.4, 25.7, 4.95, 0.06, 8)], angle=30)
        k.poly(T, *ogive(F, 0, 0, 7.8, 2.5, 0.35, 6))
        k.poly(m["wood"], *ogive(F, 0, 0, 6.6, 1.8, 0.4, 6))
        for s, y in ((-1.7, 29.0), (1.7, 29.0), (0, 32.4)):
            lancet(k, T, G, F, s, y, y + 4.2, 1.05, 0.08, 0.3, 1)
        for s in (-4.4, 4.4):
            lancet(k, T, T, F, s, 28.2, 31.6, 0.7, 0.08, 0.2, 1)
        b.lights(F, -w + 1.4, w - 1.4, 26.2, 27.6, 14, "trim", 0.1, "round", 0.18, (), False, deep=0.1)
        for q in (-1, 1):
            buttress(k, P, F, q * (w - 0.7), 1.5, [(0, 10, 2.4), (10, 20, 1.7), (20, EAVE + 0.8, 1.1)])
            crocket(k, T, F(q * (w - 0.6), 0, 0.4)[0], EAVE, F(q * (w - 0.6), 0, 0.4)[2], 0.55, 8.4, 3)
            for i in range(1, 6):
                t = i / 6
                k.ball(T, 0.36, F(q * mix(w, 0, t), mix(EAVE, RIDGE + 2.6, t), 0.2), (1, 1.2, 1), 5, 4)
        b.cross(T, X, RIDGE + 2.2, AX + e * out, 3.2, "x")
        for q in (-1, 1):
            S = facing(X + q * 7.3, AX + e * 21.8, q, 0)
            high(S, *sorted((q * e * -14.6, q * e * 14.4)), 4)
            wall(k, P, S, *sorted((q * e * 7.6, q * e * 14.6)), 0, 15.6, 0, 4)
    b.tent(R, X - 7.3, X + 7.3, AX - 36.4, AX + 36.2, EAVE, RIDGE, "z", 0.5)
    # ---- over the crossing: a dark timber lantern in three storeys, a bulb on top
    L = m["lead"]
    for r, y0, y1, hw in ((6.0, 34, 46.5, 1.2), (3.9, 49.0, 54.5, 0.85)):
        for F, h, a in b.prism(L, X, AX, r, 8, y0, y1, TAU / 16):
            for s in ((-h * 0.45, h * 0.45) if r > 5 else (0,)):
                lancet(k, m["slate"], m["dark"], F, s, y1 - 4.6, y1 - 0.9, hw * 0.7, 0.05, 0.16, 1)
            ledge(k, L, F, -h - 0.3, h + 0.3, y1 - 0.4, 0.5, 0, 0.6)
            ledge(k, L, F, -h - 0.2, h + 0.2, y1 - 5.6, 0.4, 0, 0.35)
    k.turned(L, [(7.0, 46.4), (6.2, 47.2), (4.4, 48.2), (3.9, 49.2)], 8, (X, 0, AX), turn=TAU / 16, angle=20)
    k.turned(L, [(4.7, 54.4), (3.6, 55.2), (2.1, 56.0), (1.8, 57.4), (2.5, 58.4), (2.9, 59.8), (2.5, 61.4), (1.4, 62.8), (0.5, 64.2), (0.25, 66.4), (0.06, 69.5)], 8, (X, 0, AX), turn=TAU / 16, angle=25)
    k.ball(m["gold"], 0.5, (X, 66.6, AX), (1, 1, 1), 8, 6)
    b.cross(m["gold"], X, 68.6, AX, 2.6)
    # ---- the choir's round end, and the ring of chapels about it
    n = 7
    for i in range(n):
        a = mix(-math.pi / 2, math.pi / 2, (i + 0.5) / n)
        ca, sa = math.cos(a), math.sin(a)
        r = 6.6
        F = facing(48 + ca * r * 0.97, AX + sa * r * 0.97, ca, sa)
        h = r * math.sin(math.pi / 2 / n)
        wall(k, P, F, -h, h, 13, EAVE, 0, 5)
        lancet(k, T, G, F, 0, 17, 26, h * 0.62, 0.08, 0.3, 1)
        ledge(k, T, F, -h - 0.1, h + 0.1, EAVE - 0.5, 0.6, 0, 0.5)
        k.poly(R, F(-h - 0.2, EAVE, 0.4), F(h + 0.2, EAVE, 0.4), (48, RIDGE, AX))
    for i in range(5):
        a = mix(-math.pi / 2, math.pi / 2, (i + 0.5) / 5)
        cx, cz, r = 48 + math.cos(a) * 11.0, AX + math.sin(a) * 11.6, 4.7
        for j in range(5):
            q = a + mix(-1.35, 1.35, j / 4)
            F = facing(cx + math.cos(q) * r, cz + math.sin(q) * r, math.cos(q), math.sin(q))
            h = r * math.tan(1.35 / 4)
            wall(k, P, F, -h, h, 0, 12.6, 0, 4.4)
            lancet(k, T, G, F, 0, 3.6, 11.2, h * 0.58, 0.08, 0.3, 1)
            ledge(k, T, F, -h, h, 12.2, 0.5, 0, 0.4)
            k.poly(R, F(-h, 12.6, 0.3), F(h, 12.6, 0.3), (cx, 17.2, cz))
        for q in (-1.6, 1.6):
            p = (cx + math.cos(a + q) * r, cz + math.sin(a + q) * r)
            k.box(P, (1.3, 15.5, 1.3), (p[0], 0, p[1]))
            crocket(k, T, p[0], 15, p[1], 0.55, 5.6, 2)
        k.pipe(T, [(48 + math.cos(a + 0.31) * r2, y, AX + math.sin(a + 0.31) * r2) for r2, y in ((6.9, 23.6), (9.5, 21.0), (13.0, 17.6))], 0.4, 4)
    k.turned(R, [(16.4, 12.2), (6.6, 17.4)], 14, (48, 0, AX), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    for e in (-1, 1):
        wall(k, P, facing(48.2, AX + e * 20.5, 1, 0), -8.2, 8.2, 0, 13.6, 0, 4)
    # ---- the small houses that lean on its walls along the Handschoenmarkt stay the map's
    return b.node("antwerp-cathedral", 14.0)


class Hall(Antwerp):
    """The Renaissance ones: the town hall and the guild houses across from it."""

    def balusters(self, F, s0, s1, y, high=0.95, d=0.0, step=0.42, m="trim"):
        k, m = self.k, self.m[m]
        for h, q in ((0, 0.14), (high - 0.16, 0.16)):
            k.box(m, (s1 - s0, q, 0.26), ((s0 + s1) / 2, y + h, d), F)
        n = max(2, round((s1 - s0) / step))
        for i in range(n):
            k.box(m, (0.15, high - 0.3, 0.15), (mix(s0, s1, (i + 0.5) / n), y + 0.14, d), F)

    def plinth(self, F, s0, s1, y0, y1, holes, d=0.0, pale="foot", dark="foot2", pitch=0.95):
        self.bands(F, s0, s1, y0, y1, holes, d, pitch, 0.5, self.m[pale], self.m[dark])

    def flat(self, F, s0, s1, y0, y1, holes, m, d=0.0, pitch=2.2):
        self.bands(F, s0, s1, y0, y1, holes, d, pitch, 0.5, self.m[m], self.m[m])

    def pilaster(self, F, s, y0, y1, d=0.0, w=0.42, m="trim", round_=False):
        k, m, t = self.k, self.m[m], self.m["trim"]
        if round_:
            k.pipe(m, [F(s, y0 + 0.4, d + 0.24), F(s, y1 - 0.45, d + 0.24)], [w * 0.5, w * 0.42], 8, caps=False)
        else:
            k.box(m, (w, y1 - y0, 0.3), (s, y0, d + 0.05), F)
        k.box(t, (w * 1.35, 0.4, 0.62 if round_ else 0.4), (s, y0, d + (0.2 if round_ else 0.08)), F)
        k.box(t, (w * 1.45, 0.45, 0.62 if round_ else 0.42), (s, y1 - 0.45, d + (0.2 if round_ else 0.08)), F)

    def curl(self, w0, w1, y0, y1, n=6):
        """The hollow shoulder of a gable, from its foot's width in to its next stage's."""
        return [(w1 + (w0 - w1) * (1 - math.sin(math.pi / 2 * i / n)), y0 + (y1 - y0) * (1 - math.cos(math.pi / 2 * i / n))) for i in range(n + 1)]

    def eagle(self, m, F, s, y, d, h):
        k = self.k
        k.pipe(m, [F(s, y, d), F(s, y + h * 0.35, d), F(s, y + h * 0.7, d + 0.05), F(s, y + h * 0.88, d + h * 0.06), F(s, y + h, d + h * 0.05)], [h * 0.05, h * 0.15, h * 0.13, h * 0.06, h * 0.07], 8)
        for e in (-1, 1):
            tips = [(0.08, 0.68), (0.36, 0.9), (0.56, 1.02), (0.62, 0.78), (0.55, 0.58), (0.45, 0.42), (0.33, 0.32), (0.1, 0.34)]
            for q in (0.0, -h * 0.07):
                k.poly(m, *[F(s + e * a * h, y + b * h, d + q) for a, b in tips])
            k.pipe(m, [F(s + e * h * 0.04, y + h * 0.36, d), F(s + e * h * 0.1, y + h * 0.05, d + 0.05)], h * 0.05, 5)


# ------------------------------------------------------------------------ the town hall
def town_hall():
    # heading 110.4: x out over the Grote Markt, z along its front to the south.
    b = Hall()
    k, m = b.k, b.m
    T, G = m["trim"], m["gold"]
    W, C, X, B = 33.65, 7.9, 10.9, -13.0
    EAVE, RIDGE = 19.5, 26.6

    def side(F, s0, s1, n, loggia=True):
        """A length of the wall: rusticated arches, two floors of cross windows, the open gallery under the eaves."""
        w = (s1 - s0) / n
        at = [s0 + w * (i + 0.5) for i in range(n)]
        b.plinth(F, s0, s1, 0, 4.7, [b.round(F, s, 0.35, 0.82, 2.35, 0, 0.55, "dark", 0.34, 0.08, 6, 7, "foot", "foot", 2) for s in at])
        ledge(k, T, F, s0 - 0.1, s1 + 0.1, 4.6, 0.45, 0, 0.32)
        for y0, y1, top, low in ((5.6, 9.6, 10.25, 5.05), (12.1, 15.3, 15.85, 11.45)):
            holes = []
            for i, s in enumerate(at):
                for c, h in ((-w * 0.16, w * 0.27), (w * 0.33, w * 0.1)):                # a broad window and a narrow one, bay by bay
                    holes.append([s + c - h, s + c + h, y0, y1])
                    b.lights(F, s + c - h, s + c + h, y0, y1, 1, "trim", 0.05, "flat", 0.14, 0.6, h > 0.5, False, 0.4)
            b.flat(F, s0, s1, low, top, holes, "stone")
            for i in range(n + 1):
                s = s0 + w * i
                b.pilaster(F, min(s1 - 0.25, max(s0 + 0.25, s - w * 0.06)), low + 0.1, top, 0.0, 0.42, "rose")
                if i < n:
                    b.pilaster(F, s + w * 0.68, low + 0.1, top, 0.0, 0.3, "rose")
            ledge(k, T, F, s0 - 0.15, s1 + 0.15, top, 0.35, 0, 0.3)
            b.flat(F, s0, s1, top + 0.3, top + 0.85, [], "light", 0.02)
            ledge(k, T, F, s0 - 0.35, s1 + 0.35, top + 0.85, 0.35, 0, 0.55)
        # the gallery: its back wall in the shade, short columns, a rail between them
        k.poly(m["red"], F(s0, 16.7, -1.5), F(s1, 16.7, -1.5), F(s1, 18.9, -1.5), F(s0, 18.9, -1.5))
        k.poly(T, F(s0, 16.7, 0), F(s1, 16.7, 0), F(s1, 16.7, -1.5), F(s0, 16.7, -1.5))
        for i in range(n):
            for c in (0.28, 0.72):
                s = s0 + w * (i + c)
                k.poly(m["pane"], F(s - 0.5, 16.9, -1.46), F(s + 0.5, 16.9, -1.46), F(s + 0.5, 18.5, -1.46), F(s - 0.5, 18.5, -1.46))
        b.balusters(F, s0, s1, 16.75, 0.85, -0.05, 0.46)
        for i in range(2 * n + 1):
            s = min(s1 - 0.2, max(s0 + 0.2, s0 + w * i / 2))
            k.box(T, (0.34, 0.95, 0.36), (s, 16.75, -0.05), F)
            k.pipe(T, [F(s, 17.6, -0.05), F(s, 18.7, -0.05)], [0.16, 0.13], 6, caps=False)
            k.box(T, (0.4, 0.22, 0.4), (s, 18.6, -0.05), F)
        k.box(m["wood"], (s1 - s0, 0.45, 0.4), ((s0 + s1) / 2, 18.8, -0.05), F)
        for i in range(4 * n):
            s = mix(s0, s1, (i + 0.5) / (4 * n))
            k.box(m["wood"], (0.22, 0.26, 1.5), (s, 19.1, 0.55), F)
        k.poly(m["wood"], F(s0, 19.36, -1.5), F(s1, 19.36, -1.5), F(s1, 19.36, 1.35), F(s0, 19.36, 1.35))
        k.box(m["wood"], (s1 - s0, 0.28, 0.12), ((s0 + s1) / 2, 19.3, 1.36), F)

    front = facing(X, 0, 1, 0)
    for e in (-1, 1):
        side(front, *sorted((e * C, e * W)), 8)
        N = facing(0, e * W, 0, e)
        side(N, *sorted((-e * X, -e * B)), 7)
    side(facing(B, 0, -1, 0), -W, W, 18)
    # ---- the great roof, its foot flared, hipped at the ends; dormers and end chimneys
    rows = []
    for t, y in ((0.0, EAVE), (0.13, EAVE + 0.75), (0.3, EAVE + 2.0), (0.6, EAVE + 4.3), (1.0, RIDGE)):
        o = 1.4 * (1 - t)
        rows.append((mix(X + 1.4, -1.05, t), mix(B - 1.4, -1.05, t), mix(W + 1.4, W - 9.5, t), y))
    for (a1, a0, z, y), (c1, c0, v, u) in zip(rows, rows[1:]):
        for p, q in (((a1, y, -z), (a1, y, z)), ((a0, y, z), (a0, y, -z)), ((a1, y, z), (a0, y, z)), ((a0, y, -z), (a1, y, -z))):
            f = lambda g: (c1 if g[0] == a1 else c0, u, math.copysign(v, g[2]))  # noqa: E731
            n = 10 if p[2] != q[2] else 4
            k.grid(m["slate"], [[tuple(mix(p[c], q[c], i / n) for c in range(3)) for i in range(n + 1)], [tuple(mix(f(p)[c], f(q)[c], i / n) for c in range(3)) for i in range(n + 1)]], angle=30)
    k.box(m["lead"], (0.4, 0.3, 2 * W - 19), (-1.05, RIDGE - 0.1, 0))
    for e in (-1, 1):
        for x0, sx in ((X, 1), (B, -1)):
            F = facing(x0, 0, sx, 0)
            for i in range(7):
                s, up = e * mix(C + 2.6, W - 5.5, i / 6), i % 2
                y, d = EAVE + (3.6 if up else 1.5), -(5.9 if up else 2.4)
                k.box(m["slate"], (0.9, 1.1, 1.8), (s, y, d - 0.5), F)
                k.poly(m["dark"], F(s - 0.3, y + 0.25, d + 0.42), F(s + 0.3, y + 0.25, d + 0.42), F(s + 0.3, y + 0.95, d + 0.42), F(s - 0.3, y + 0.95, d + 0.42))
                k.grid(m["slate"], [[F(s - 0.65, y + 1.0, q), F(s, y + 1.75, q), F(s + 0.65, y + 1.0, q)] for q in (d + 0.6, d - 1.8)], angle=20)
                k.poly(m["slate"], F(s - 0.6, y + 1.05, d + 0.42), F(s + 0.6, y + 1.05, d + 0.42), F(s, y + 1.7, d + 0.42))
                k.ball(G, 0.12, F(s, y + 1.9, d + 0.55), (1, 1.5, 1), 5, 4)
        k.box(m["stone"], (2.3, 6.6, 1.7), (-1.05, RIDGE - 3.4, e * (W - 9.0)))
        k.box(T, (2.7, 0.4, 2.1), (-1.05, RIDGE + 3.1, e * (W - 9.0)))
        k.box(T, (2.5, 0.3, 1.9), (-1.05, RIDGE + 1.2, e * (W - 9.0)))
        k.pipe(m["lead"], [(-1.05, RIDGE, e * (W - 7.4)), (-1.05, RIDGE + 3.4, e * (W - 7.4))], 0.08, 5)
        k.ball(G, 0.3, (-1.05, RIDGE + 2.6, e * (W - 7.4)), segs=7, rings=5)
    # ---- the middle: three great bays standing forward, triumphal arch over triumphal arch
    F = facing(X + 2.0, 0, 1, 0)
    for e in (-1, 1):
        S = facing(X + 1.0, e * C, 0, e)
        wall(k, m["stone"], S, -1.0, 1.0, 0, 22.8, 0, 3)
        for y, h, o in ((4.6, 0.45, 0.3), (10.25, 0.35, 0.3), (11.1, 0.35, 0.5), (15.85, 0.35, 0.3), (16.7, 0.35, 0.5), (22.4, 0.5, 0.5)):
            ledge(k, T, S, -1.0 - o, 1.0 + o, y, h, 0, o)
    BAY = (-5.0, 0.0, 5.0)
    b.plinth(F, -C, C, 0, 4.7, [b.round(F, s, 0.3, 1.25, 2.2, 0, 0.7, "dark", 0.4, 0.1, 8, 9, "foot", "foot", 3) for s in BAY])
    ledge(k, T, F, -C - 0.1, C + 0.1, 4.6, 0.45, 0, 0.35)
    for y0, spring, top, low in ((5.95, 8.45, 10.25, 5.05), (12.35, 14.05, 15.85, 11.45)):
        holes = [b.round(F, s, y0 - 0.5, 1.2, spring, 0, 0.7, "pane", 0.24, 0.1, 8, 1, "light", "light") for s in BAY]
        b.flat(F, -C, C, low, top, holes, "light")
        for s in BAY:
            b.balusters(F, s - 1.15, s + 1.15, y0 - 0.5, 0.95, -0.05, 0.36)
            k.box(m["sash"], (0.12, spring - y0 + 1.6, 0.1), (s, y0 - 0.5, -0.6), F)
            k.box(m["sash"], (2.4, 0.14, 0.1), (s, spring - 0.1, -0.6), F)
            k.box(T, (0.4, 0.55, 0.3), (s, spring + 1.12, 0.1), F)
        for s in (-7.3, -2.95, -2.05, 2.05, 2.95, 7.3):
            b.pilaster(F, s, low + 0.05, top, 0.12, 0.5, "rose", True)
        for s in (-2.5, 2.5):                                                         # small niches between the pairs
            k.poly(m["dim"], *disc(F, 0.26, 0.03, s, top - 0.95, 10))
        ledge(k, T, F, -C - 0.15, C + 0.15, top, 0.35, 0, 0.6)
        b.flat(F, -C, C, top + 0.3, top + 0.85, [], "light", 0.3)
        ledge(k, T, F, -C - 0.4, C + 0.4, top + 0.85, 0.35, 0, 0.9)
    # third storey: Wisdom and Justice in their niches, the arms between and at the ends
    b.flat(F, -C, C, 17.0, 22.5, [], "light", 0)
    for e in (-1, 1):
        s = e * 4.3
        b.round(F, s, 17.7, 1.1, 20.6, 0.02, 0.0, "grey", 0.3, 0.16, 8, 9, False, "trim")
        statue(k, T, tuple(F(s, 17.8, 0.55)), 3.0, 0.0, pose="robe", triangles=320)
        k.box(T, (1.5, 0.45, 0.9), (s, 17.35, 0.4), F)
        for q in (2.3, 6.1):
            b.pilaster(F, e * q, 17.1, 22.4, 0.1, 0.42, "rose", True)
        k.box(m["dark"], (1.3, 3.0, 0.16), (e * 7.05, 18.4, 0.1), F)
        shield = [(-0.62, 21.0), (0.62, 21.0), (0.6, 19.5), (0.35, 18.8), (0, 18.4), (-0.35, 18.8), (-0.6, 19.5)]
        k.poly(G, *[F(e * 7.05 + a, y, 0.22) for a, y in shield])
        k.poly(m["dark"], *[F(e * 7.05 + a * 0.7, 19.9 + (y - 19.9) * 0.7, 0.26) for a, y in shield])
        k.ball(G, 0.32, F(e * 7.05, 21.4, 0.2), (1.4, 1, 0.8), 7, 5)
        lancet(k, T, m["dark"], F, e * 1.65, 17.8, 19.6, 0.32, 0.03, 0.14, 0)
        k.poly(m["dim"], *disc(F, 0.3, 0.04, e * 1.65, 20.8, 10))
    arms = [(-1.0, 21.4), (1.0, 21.4), (0.98, 19.6), (0.6, 18.6), (0, 18.0), (-0.6, 18.6), (-0.98, 19.6)]
    k.poly(G, *[F(a, y, 0.3) for a, y in arms])
    k.poly(m["red"], *[F(a * 0.76, 19.9 + (y - 19.9) * 0.76, 0.35) for a, y in arms])
    k.poly(G, *[F(a * 0.4, 19.9 + (y - 19.9) * 0.4, 0.4) for a, y in arms])
    k.turned(G, [(0.7, 21.4), (0.8, 21.9), (0.3, 22.2), (0.05, 22.4)], 8, (X + 2.4, 0, 0), angle=30)
    ledge(k, T, F, -C - 0.15, C + 0.15, 22.4, 0.5, 0, 0.7)
    k.poly(T, F(-C, 22.9, 0.6), F(C, 22.9, 0.6), F(C, 22.9, -2.0), F(-C, 22.9, -2.0))
    b.tent(m["slate"], -1.0, X + 1.4, -C, C, EAVE, RIDGE, "x", 0.0)
    k.poly(m["stone"], F(-C, 22.6, -0.6), F(C, 22.6, -0.6), F(1.5, RIDGE + 0.1, -0.6), F(-1.5, RIDGE + 0.1, -0.6))
    # the gable's next stage: Our Lady in the middle, scrolls and lying figures at its shoulders
    ring = [(4.3, 22.9), (4.3, 23.3)] + b.curl(4.3, 3.6, 23.3, 24.4) + [(3.6, 27.4)]
    cut_out(k, m["light"], F, ring, -2.2, 0.0)
    b.round(F, 0, 23.4, 0.95, 25.6, 0.02, 0.0, "dim", 0.28, 0.16, 8, 9, False, "trim")
    statue(k, T, tuple(F(0, 23.5, 0.5)), 2.6, 0.0, pose="veil", triangles=320)
    for e in (-1, 1):
        for q in (1.5, 3.25):
            b.pilaster(F, e * q, 23.1, 27.2, 0.08, 0.36, "trim", True)
        lancet(k, T, m["dark"], F, e * 2.4, 23.7, 25.4, 0.34, 0.03, 0.14, 0)
        k.poly(m["dark"], *disc(F, 0.28, 0.04, e * 2.4, 26.4, 10))
        person(k, m["dim"], F(e * 5.2, 23.0, 0.1), math.pi / 2 * e, 2.1, ((0.35, 0.5, 0.25), (0.2, 0.9, -0.3)), 0.12, False, 0.0, -0.3)
        k.ball(m["dim"], 0.75, F(e * 5.4, 23.3, 0.0), (1.2, 0.8, 0.9), 8, 6)
        # the obelisks
        k.box(m["light"], (1.7, 1.7, 1.7), (e * 7.0, 22.9, -0.6), F)
        k.box(T, (2.0, 0.3, 2.0), (e * 7.0, 24.5, -0.6), F)
        k.turned(m["green"], [(0.72, 24.8), (0.72, 25.2), (0.58, 25.3), (0.12, 31.6), (0.02, 32.0)], 4, F(e * 7.0, 0, -0.6), turn=math.pi / 4, angle=20)
        k.ball(G, 0.16, F(e * 7.0, 32.1, -0.6), segs=6, rings=4)
        k.box(m["stone"], (1.3, 5.0, 1.3), (e * 6.0, 22.9, -3.4), F)
        k.box(T, (1.6, 0.3, 1.6), (e * 6.0, 27.8, -3.4), F)
    ledge(k, T, F, -4.0, 4.0, 27.2, 0.5, 0, 0.55)
    k.poly(T, F(-3.7, 27.7, 0.5), F(3.7, 27.7, 0.5), F(3.7, 27.7, -2.0), F(-3.7, 27.7, -2.0))
    # and the last: an open arch with a rail, a pediment, the eagle
    b.flat(F, -2.6, 2.6, 27.7, 31.6, [b.round(F, 0, 28.0, 1.05, 29.9, 0, 1.0, "dark", 0.24, 0.08, 8, 7, "light", "light")], "light")
    for e in (-1, 1):
        wall(k, m["light"], facing(X + 2.0 - 1.1, e * 2.6, 0, e), -1.1, 1.1, 27.7, 31.6, 0, 2)
        b.pilaster(F, e * 1.55, 27.8, 31.4, 0.08, 0.34, "trim", True)
        b.pilaster(F, e * 2.35, 27.8, 31.4, 0.08, 0.34, "trim", True)
        cut = [F(e * a, y, -0.4) for a, y in ((2.6, 27.7), (3.7, 27.7), (3.5, 28.3), (3.0, 29.0), (2.85, 30.2), (2.6, 30.8))]
        k.poly(m["light"], *cut)
        k.ball(m["dim"], 0.42, F(e * 3.3, 28.1, 0.0), (1, 1.5, 1), 7, 5)
        k.ball(m["dim"], 0.36, F(e * 2.9, 31.4, 0.0), (1, 1.5, 1), 7, 5)
    wall(k, m["light"], facing(X - 0.2, 0, -1, 0), -2.6, 2.6, 26.0, 31.6, 0, 3)
    b.balusters(F, -1.0, 1.0, 28.0, 0.85, 0.05, 0.32)
    ledge(k, T, F, -3.0, 3.0, 31.4, 0.45, 0, 0.5)
    for d in (0.45, -2.3):
        k.poly(m["light"], F(-3.0, 31.8, d), F(3.0, 31.8, d), F(0, 33.3, d))
    k.grid(T, [[F(-3.3, 31.7, d), F(0, 33.6, d), F(3.3, 31.7, d)] for d in (0.65, -2.4)], angle=20)
    k.poly(G, *disc(F, 0.42, 0.5, 0, 32.35, 10))
    k.box(m["light"], (2.0, 1.5, 1.7), (0, 33.0, -0.8), F, taper=0.86)
    k.box(G, (1.1, 0.6, 0.2), (0, 33.5, 0.1), F)
    k.box(T, (2.1, 0.3, 1.9), (0, 34.4, -0.8), F)
    k.box(m["light"], (1.2, 1.0, 1.1), (0, 34.7, -0.8), F, taper=0.8)
    b.eagle(G, F, 0, 35.6, -0.8, 2.6)
    # flags over the door, a lamp or two
    for s, c in ((-2.5, "red"), (0, "gold"), (2.5, "white")):
        k.pipe(m["wood"], [F(s, 6.4, 0.2), F(s, 9.2, 1.8)], 0.06, 5)
        k.grid(m[c], [[F(s + 0.04 * math.sin(j * 2.2), mix(9.1, 6.9, j / 4) - 0.2, mix(1.75, 1.2, q)) for j in range(5)] for q in (0, 0.5, 1)], angle=60)
    return b.node("antwerp-town-hall", 12.0)


# ------------------------------------------------------------------------ the guild houses of the Grote Markt
FRONTS = [(-16.1, -36.5), (-9.8, -35.4), (-3.4, -33.9), (5.1, -32.0), (13.4, -29.8), (21.2, -27.5), (27.2, -24.2), (32.4, -21.5)]


def guilds():
    # x east, z south: seven houses along the north side of the square, from the west: the Mirror, the Golden Angel, the Archers' with St George on it, the Coopers', the Mercers', a plain one, and a curly one.
    b = Hall()
    k, m = b.k, b.m
    T, G = m["trim"], m["gold"]

    def house(i, stone, top, deep, ridge, side="brick"):
        """The body of a house behind its front; gives the front's frame and half its width."""
        (x0, z0), (x1, z1) = FRONTS[i], FRONTS[i + 1]
        l = math.hypot(x1 - x0, z1 - z0)
        F = facing((x0 + x1) / 2, (z0 + z1) / 2, -(z1 - z0) / l, (x1 - x0) / l)
        w = l / 2 - 0.04
        for e in (-1, 1):
            k.grid(m[side], [[F(e * w, y, d) for d in (-0.02, -deep / 2, -deep)] for y in (0, top / 2, top)], angle=20)
            k.grid(m["slate"], [[F(e * w, top, mix(-0.5, -deep, j / 4)) for j in range(5)], [F(0, ridge, mix(-0.5, -deep, j / 4)) for j in range(5)]], angle=20)
        k.poly(m[side], F(-w, 0, -deep), F(w, 0, -deep), F(w, top, -deep), F(0, ridge, -deep), F(-w, top, -deep))
        k.box(m[side], (1.3, 3.4, 0.9), (w - 1.0, top + 1.0, -deep * 0.55), F)
        return F, w

    def spandrel(F, w, y0, y1, stone, d=0.0, step=2.0):
        wall(k, m[stone], F, -w, w, y0, y1, d, step)

    def awning(F, w, y, c="shade"):
        k.grid(m[c], [[F(s, y, 0.1), F(s, y - 0.75, 2.6), F(s, y - 1.0, 2.62)] for s in (-w * 0.96, 0, w * 0.96)], angle=20)
        for s in (-w * 0.9, w * 0.9):
            k.poly(m[c], F(s, y, 0.1), F(s, y - 0.75, 2.6), F(s, y - 0.8, 0.1))

    def shop(F, w, y1, n):
        b.lights(F, -w + 0.2, w - 0.2, 0.3, y1, n, "grey", 0.0, "flat", 0.3, 0.72, False, False, 0.4)
        k.box(m["grey"], (2 * w, 0.32, 0.3), (0, 0, 0), F)

    def stage(F, w, y0, y1, n, stone, m2="trim", cross=(0.36, 0.7), gild=False, post=0.34, head="flat"):
        """One floor: a row of tall windows, a figure or a scroll cut on every post, mouldings over."""
        b.lights(F, -w + 0.05, w - 0.05, y0, y1, n, m2, 0.06, head, post, cross, True, False, 0.34)
        if gild:
            for i in range(n + 1):
                s = min(w - 0.24, max(-w + 0.24, mix(-w + 0.05, w - 0.05, i / n)))
                k.pipe(m["light"], [F(s, y0 + 0.5, 0.22), F(s, y1 - 0.7, 0.22)], [0.12, 0.17], 6, caps=False)
                k.box(G, (0.36, 0.2, 0.36), (s, y1 - 0.62, 0.16), F)
                k.ball(G, 0.13, F(s, y0 + 0.36, 0.26), segs=5, rings=4)

    def crest(F, w, y, h, stone, line="trim", gild=False):
        spandrel(F, w, y, y + h, stone, 0.02)
        ledge(k, m[line], F, -w, w, y, 0.18, 0, 0.26)
        ledge(k, m[line], F, -w - 0.03, w + 0.03, y + h - 0.24, 0.24, 0, 0.42)
        if gild:
            for i in range(5):
                k.box(G, (0.7, 0.12, 0.1), (mix(-w + 0.9, w - 0.9, i / 4), y + h * 0.5, 0.06), F)

    def swirl(F, s, y, r):
        """The rolled end of a scroll."""
        k.grid(T, [disc(F, q, d, s, y, 14) for q, d in ((r, -0.3), (r, 0.22), (r * 0.72, 0.22), (r * 0.6, 0.1), (r * 0.3, 0.1), (r * 0.22, 0.26), (0.02, 0.26))], True, 40)

    def gilt(F, s, y, d, h, pose="robe"):
        k.box(T, (0.7, 0.35, 0.7), (s, y, d), F)
        statue(k, G, tuple(F(s, y + 0.35, d)), h, math.pi / 2, pose=pose, triangles=240)

    # 1, the Mirror: grey stone, two shoulders to its gable
    F, w = house(0, "grey", 15.6, 20, 20.6)
    shop(F, w, 2.8, 4)
    awning(F, w, 3.2)
    crest(F, w, 2.8, 0.9, "grey")
    stage(F, w, 3.7, 6.0, 6, "grey", "light", (0.5,))
    crest(F, w, 6.0, 1.2, "grey", gild=True)
    stage(F, w, 7.2, 10.4, 6, "grey", "light", (0.42,))
    crest(F, w, 10.4, 1.0, "grey")
    stage(F, w, 11.4, 14.6, 6, "grey", "light", (0.42,))
    crest(F, w, 14.6, 1.1, "grey")
    cut_out(k, m["grey"], F, [(w, 15.7), (w, 16.3)] + b.curl(w, w * 0.62, 16.3, 18.3) + [(w * 0.68, 18.35), (w * 0.68, 18.6)] + b.curl(w * 0.6, w * 0.3, 18.6, 20.4) + [(w * 0.4, 20.45), (w * 0.4, 20.8), (0, 21.7)], -0.5, 0.06, T)
    for e in (-1, 1):
        swirl(F, e * w * 0.82, 16.7, 0.55)
        b.lights(F, *sorted((e * 0.75, e * 1.75)), 16.2, 17.9, 1, "trim", 0.2, "flat", 0.14, 0.5, False, False, 0.1)
        b.needle(T, F, e * (w - 0.35), 16.3, -0.2, 2.6, 0.2)
        b.needle(T, F, e * w * 0.62, 18.6, -0.2, 2.0, 0.16)
    b.lights(F, -0.55, 0.55, 16.2, 18.3, 1, "trim", 0.22, "round", 0.14, 0.5, False, False, 0.1)
    ledge(k, T, F, -w * 0.66, w * 0.66, 18.3, 0.3, 0, 0.35)
    k.poly(m["dark"], *disc(F, 0.4, 0.1, 0, 19.6, 10))
    gilt(F, 0, 21.5, -0.2, 2.3)
    # 2, the Golden Angel: windows from side to side, bluish stone
    F, w = house(1, "grey", 16.0, 22, 21.0)
    shop(F, w, 2.7, 3)
    awning(F, w, 3.1)
    crest(F, w, 2.7, 0.7, "dim")
    stage(F, w, 3.4, 5.5, 8, "dim", "grey", (0.5,), post=0.24)
    crest(F, w, 5.5, 1.5, "dim", gild=True)
    for s in (-1.8, 0, 1.8):
        k.grid(G, [disc(F, q, 0.3, s, 6.3, 12) for q in (0.24, 0.42)], True, 20)
    stage(F, w, 7.0, 11.0, 7, "dim", "grey", (0.42, 0.7), post=0.24)
    crest(F, w, 11.0, 0.9, "dim", gild=True)
    stage(F, w, 11.9, 15.0, 7, "dim", "grey", (0.42,), post=0.24)
    crest(F, w, 15.0, 1.1, "dim")
    cut_out(k, m["grey"], F, [(w, 16.1), (w, 17.0)] + b.curl(w, w * 0.6, 17.0, 18.9) + [(w * 0.66, 18.95), (w * 0.66, 19.2)] + b.curl(w * 0.56, w * 0.26, 19.2, 21.2) + [(w * 0.36, 21.25), (w * 0.36, 21.5), (0, 22.4)], -0.5, 0.06, T)
    stage(F, 1.7, 16.5, 18.5, 4, "grey", "grey", (0.5,), post=0.22)
    b.lights(F, -0.5, 0.5, 19.2, 20.8, 1, "wood", 0.2, "round", 0.14, 0.5, False, False, 0.08)
    ledge(k, T, F, -w * 0.64, w * 0.64, 18.9, 0.3, 0, 0.35)
    for e in (-1, 1):
        swirl(F, e * w * 0.8, 17.2, 0.52)
        b.needle(G, F, e * (w - 0.35), 17.0, -0.2, 2.6, 0.18)
        b.needle(G, F, e * w * 0.6, 19.2, -0.2, 1.8, 0.14)
    gilt(F, 0, 22.2, -0.2, 2.3, "victory")
    # 3, the Archers' Great Crossbow: the tallest, gilt on every post, St George on the top
    F, w = house(2, "grey", 21.8, 24, 26.4)
    b.plinth(F, -w, w, 0, 3.2, [b.round(F, s, 0.4 if abs(s) > 0.2 else 0.0, 0.62, 1.95, 0, 0.35, "dark" if abs(s) > 0.2 else "wood", 0.2, 0.06, 6, 7, "grey", "grey", 1) for s in (-3.35, -1.68, 0, 1.68, 3.35)], 0.0, "grey", "stone", 0.8)
    crest(F, w, 3.2, 0.5, "grey")
    stage(F, w, 3.7, 6.3, 10, "grey", "trim", (0.55,), post=0.26)
    crest(F, w, 6.3, 0.9, "grey")
    for y0, y1, n in ((7.2, 11.6, 10), (12.6, 16.4, 10), (17.4, 20.8, 10)):
        stage(F, w, y0, y1, n, "trim", "trim", (0.4, 0.7), True, 0.27)
        crest(F, w, y1, 1.0, "light", gild=True)
    cut_out(k, m["light"], F, [(w, 21.8), (w, 22.4)] + b.curl(w, w * 0.66, 22.4, 24.6) + [(w * 0.74, 24.7), (w * 0.74, 25.1)] + b.curl(w * 0.7, w * 0.42, 25.1, 27.0) + [(w * 0.5, 27.1), (w * 0.5, 27.6)] + b.curl(w * 0.44, w * 0.22, 27.6, 29.6) + [(w * 0.3, 29.65), (w * 0.3, 30.0), (0, 30.0)], -0.6, 0.06, T)
    stage(F, 2.7, 21.95, 24.4, 6, "light", "trim", (0.45,), post=0.24)
    stage(F, 1.5, 25.2, 26.9, 4, "light", "trim", (0.5,), post=0.24)
    swirl(F, 0, 28.6, 0.75)
    for y, h in ((24.6, 0.72), (27.1, 0.48)):
        ledge(k, T, F, -w * h - 0.1, w * h + 0.1, y, 0.34, 0, 0.4)
    for e in (-1, 1):
        swirl(F, e * w * 0.82, 23.0, 0.82)
        for q, y, h in ((w - 0.3, 22.4, 3.2), (w * 0.68, 25.1, 3.0), (w * 0.44, 27.6, 3.0)):
            b.needle(G, F, e * q, y, -0.25, h, 0.2)
    k.box(T, (2.4, 0.7, 1.0), (0, 30.0, -0.2), F)
    top = tuple(F(0, 30.6, -0.2))
    steed(k, G, top, 3.2, 0.25, "rear", 460)
    person(k, G, (top[0] - 0.35, top[1] + 1.05, top[2] - 0.08), 0.25, 2.0, ((0.35, 0.55, 0.2), (0.2, 1.05, -0.25)), 0.05)
    k.pipe(G, [(top[0] + 0.3, top[1] + 3.4, top[2] + 0.4), (top[0] + 1.5, top[1] + 0.1, top[2] + 0.6)], 0.05, 5)
    k.pipe(m["dim"], [(top[0] - 1.2, top[1] + 0.2, top[2]), (top[0], top[1] + 0.35, top[2] + 0.2), (top[0] + 1.3, top[1] + 0.2, top[2] + 0.3)], [0.12, 0.32, 0.14], 7)
    # 4, the Coopers': brown stone, low Gothic arches in rows, a stepped gable
    F, w = house(3, "umber", 19.6, 22, 26.5)
    for y0, y1, n in ((1.4, 6.2, 5), (7.2, 11.2, 6), (12.3, 15.4, 6), (16.2, 18.8, 6)):
        b.lights(F, -w + 0.1, w - 0.1, y0, y1, n, "umber", 0.05, "low", 0.4, (0.36, 0.68), True, False, 0.4)
        for i in range(n):
            s, g = mix(-w + 0.1, w - 0.1, (i + 0.5) / n), w / n
            k.pipe(m["umber2"], [F(s - g * math.cos(math.pi * j / 8), y1 - 0.32 + 0.5 * math.sin(math.pi * j / 8), 0.16) for j in range(9)], 0.08, 5)
        for i in range(n + 1):
            s = min(w - 0.2, max(-w + 0.2, mix(-w + 0.1, w - 0.1, i / n)))
            crocket(k, m["umber2"], F(s, 0, 0.1)[0], y1 - 0.1, F(s, 0, 0.1)[2], 0.13, 1.3, 1)
    for y0, y1 in ((0, 1.4), (6.2, 7.2), (11.2, 12.3), (15.4, 16.2), (18.8, 19.7)):
        spandrel(F, w, y0, y1, "umber")
        ledge(k, m["umber2"], F, -w, w, y1 - 0.25, 0.25, 0, 0.3)
    k.poly(m["wood"], *ogive(F, -w + 1.0, 0.1, 3.4, 0.75, 0.1, 5))
    steps, n = [], 7
    for i in range(n):
        a, y = mix(w, 0.85, i / n), 20.5 + i * 1.12
        steps += [(a, 19.7 if i == 0 else y - 1.12), (a, y)]
    steps += [(0.85, 28.4), (0.0, 28.4)]
    cut_out(k, m["umber"], F, steps, -0.6, 0.0)
    for i in range(n):
        a, y = mix(w, 0.85, i / n), 20.5 + i * 1.12
        for e in (-1, 1):
            k.box(m["umber2"], (0.72, 0.16, 0.8), (e * (a - 0.22), y, -0.28), F)
            if i in (0, 3, 6):
                crocket(k, m["umber2"], F(e * (a - 0.2), 0, -0.2)[0], y, F(e * (a - 0.2), 0, -0.2)[2], 0.27, 3.0, 2)
    k.pipe(m["umber2"], [F(s * w * 0.86, y, 0.1) for s, y in ((-1, 20.6), (-0.8, 22.6), (-0.5, 24.0), (-0.2, 25.0), (0, 26.0), (0.2, 25.0), (0.5, 24.0), (0.8, 22.6), (1, 20.6))], 0.16, 5)
    b.lights(F, -0.75, 0.75, 20.5, 23.4, 1, "umber2", 0.12, "low", 0.16, 0.5, True, False, 0.06)
    for e in (-1, 1):
        lancet(k, m["umber2"], m["dark"], F, e * 2.0, 20.5, 22.3, 0.38, 0.05, 0.14, 0)
        lancet(k, m["umber2"], m["umber"], F, e * 3.1, 20.3, 21.8, 0.4, 0.05, 0.14, 0)
    k.box(m["umber2"], (1.0, 0.4, 0.8), (0, 25.5, 0.3), F)
    statue(k, G, tuple(F(0, 25.9, 0.4)), 2.1, math.pi / 2, pose="robe", triangles=240)
    # 5, the Mercers': white Gothic, tracery rails between the floors, an eagle on the point
    F, w = house(4, "white", 18.0, 22, 24.6)
    for y0, y1, n, head in ((0.9, 6.0, 4, "low"), (7.5, 11.9, 4, "round"), (13.4, 16.6, 4, "flat")):
        b.lights(F, -w + 0.1, w - 0.1, y0, y1, n, "light", 0.05, head, 0.5, (0.4, 0.7), True, False, 0.42)
        for i in range(n + 1):
            s = min(w - 0.25, max(-w + 0.25, mix(-w + 0.1, w - 0.1, i / n)))
            k.pipe(m["white"], [F(s, y0, 0.2), F(s, y1 + 0.2, 0.2)], 0.12, 6, caps=False)
            crocket(k, m["white"], F(s, 0, 0.2)[0], y1, F(s, 0, 0.2)[2], 0.16, 1.8, 1)
    for y0, y1 in ((0, 0.9), (6.0, 7.5), (11.9, 13.4), (16.6, 18.1)):
        spandrel(F, w, y0, y1, "white")
        if y0:
            ledge(k, m["light"], F, -w - 0.03, w + 0.03, y0 + 0.2, 0.22, 0, 0.42)
            ledge(k, m["light"], F, -w - 0.03, w + 0.03, y1 - 0.24, 0.22, 0, 0.42)
            for i in range(9):                                                        # the tracery: hoops and drops along it
                s, g = mix(-w, w, (i + 0.5) / 9), w / 9
                k.pipe(m["light"], [F(s - g * math.cos(math.pi * j / 6), y0 + 0.42 + 0.72 * math.sin(math.pi * j / 6), 0.34) for j in range(7)], 0.07, 4)
                k.ball(m["light"], 0.13, F(s, y0 + 0.62, 0.34), segs=5, rings=4)
    k.poly(m["wood"], *ogive(F, -w + 1.05, 0.1, 3.6, 0.72, 0.1, 5))
    for d in (0.02, -0.6):
        k.poly(m["white"], F(-w, 18.1, d), F(w, 18.1, d), F(0, 27.0, d))
    k.grid(m["light"], [[F(-w - 0.2, 18.0, d), F(0, 27.5, d), F(w + 0.2, 18.0, d)] for d in (0.4, -0.8)], angle=20)
    k.grid(m["light"], [[F(-w - 0.2, 18.0, 0.4), F(0, 27.5, 0.4), F(w + 0.2, 18.0, 0.4)], [F(-w + 0.55, 18.0, 0.4), F(0, 26.3, 0.4), F(w - 0.55, 18.0, 0.4)]], angle=20)
    for s, y0, y1, h in ((-1.05, 18.7, 21.4, 0.8), (1.05, 18.7, 21.4, 0.8), (-1.3, 22.2, 23.4, 0.42), (0, 22.2, 24.0, 0.46), (1.3, 22.2, 23.4, 0.42)):
        lancet(k, m["light"], m["pane"] if h > 0.5 else m["dark"], F, s, y0, y1, h, 0.06, 0.2, 1 if h > 0.5 else 0)
    k.grid(m["light"], [disc(F, q, 0.16, 0, 24.9, 12) for q in (0.3, 0.46)], True, 20)
    for i in range(1, 7):
        for e in (-1, 1):
            t = i / 7
            k.ball(m["light"], 0.26, F(e * mix(w + 0.2, 0, t), mix(18.0, 27.5, t) + 0.12, 0.1), (1, 1.2, 1), 5, 4)
    for e in (-1, 1):
        for s, y, h in ((w - 0.1, 18.1, 3.2), (w * 0.5, 22.7, 3.4)):
            p = F(e * s, 0, 0.1)
            crocket(k, m["light"], p[0], y, p[2], 0.26, h, 2)
            statue(k, G, tuple(F(e * s, y + h - 0.1, 0.1)), 1.5, math.pi / 2, pose="robe", triangles=240)
    crocket(k, m["light"], F(0, 0, -0.1)[0], 26.8, F(0, 0, -0.1)[2], 0.3, 2.6, 2)
    b.eagle(G, F, 0, 29.2, -0.1, 1.7)
    # 6, a plain grey one, steps to its gable
    F, w = house(5, "dim", 15.2, 20, 21.0)
    for y0, y1, n in ((0.5, 4.6, 5), (6.0, 8.4, 4), (9.6, 11.8, 4), (12.6, 14.5, 4)):
        b.lights(F, -w + 0.4, w - 0.4, y0, y1, n, "grey", 0.03, "flat", 0.5 if y0 > 1 else 0.3, 0.5, True, False, 0.35)
        for e in (-1, 1):
            wall(k, m["grey"], F, *sorted((e * w, e * (w - 0.4))), y0, y1, 0.0, 3)
    for y0, y1 in ((0, 0.5), (4.6, 6.0), (8.4, 9.6), (11.8, 12.6), (14.5, 15.3)):
        spandrel(F, w, y0, y1, "grey")
        ledge(k, T, F, -w, w, y1 - 0.18, 0.16, 0, 0.14)
    steps, n = [], 5
    for i in range(n):
        a, y = mix(w, 0.8, i / n), 16.2 + i * 1.55
        steps += [(a, 15.3 if i == 0 else y - 1.55), (a, y)]
    steps += [(0.8, 23.4), (0, 23.4)]
    cut_out(k, m["grey"], F, steps, -0.5, 0.0)
    for i in range(n):
        a, y = mix(w, 0.8, i / n), 16.2 + i * 1.55
        for e in (-1, 1):
            k.box(T, (0.86, 0.16, 0.7), (e * (a - 0.28), y, -0.24), F)
            if i in (1, 3):
                k.turned(T, [(0.2, y + 0.16), (0.24, y + 0.7), (0.1, y + 0.9), (0.02, y + 1.5)], 6, F(e * (a - 0.3), 0, -0.24), angle=40)
    b.lights(F, -1.7, 1.7, 15.9, 18.0, 3, "trim", 0.1, "flat", 0.4, 0.5, True, False, 0.06)
    b.lights(F, -0.6, 0.6, 19.2, 20.9, 1, "wood", 0.1, "flat", 0.16, 0.5, False, False, 0.06)
    k.poly(m["dark"], *disc(F, 0.35, 0.05, 0, 22.2, 10))
    gilt(F, 0, 23.4, -0.2, 1.4)
    # 7, the last, plastered, a way through under it
    F, w = house(6, "dim", 14.0, 20, 19.4)
    b.flat(F, -w, w, 0, 5.2, [b.round(F, 0, 0.0, 2.0, 2.3, 0, 2.2, "dark", 0.4, 0.08, 10, 11, "dim", "dim")], "dim")
    for y0, y1 in ((6.2, 8.4), (10.0, 12.2)):
        b.lights(F, -w + 0.7, w - 0.7, y0, y1, 3, "dim", 0.02, "flat", 0.8, 0.5, True, False, 0.3)
        for e in (-1, 1):
            wall(k, m["dim"], F, *sorted((e * w, e * (w - 0.7))), y0, y1, 0.0, 3)
    for y0, y1 in ((5.2, 6.2), (8.4, 10.0), (12.2, 14.1)):
        spandrel(F, w, y0, y1, "dim")
    ledge(k, T, F, -w, w, 5.4, 0.24, 0, 0.2)
    ledge(k, T, F, -w, w, 13.8, 0.3, 0, 0.3)
    cut_out(k, m["dim"], F, [(w, 14.1), (w, 15.0)] + b.curl(w, w * 0.56, 15.0, 18.2) + [(w * 0.62, 18.3), (w * 0.62, 18.6)] + b.curl(w * 0.52, w * 0.3, 18.6, 20.6) + [(w * 0.4, 20.7), (w * 0.4, 21.0), (0, 22.2)], -0.5, 0.0, T)
    for s, y0, y1, h in ((-1.35, 14.9, 16.6, 0.42), (0, 14.9, 17.4, 0.5), (1.35, 14.9, 16.6, 0.42)):
        b.lights(F, s - h, s + h, y0, y1, 1, "trim", 0.18, "round", 0.14, 0.5, False, False, 0.08)
    b.lights(F, -0.4, 0.4, 18.9, 20.2, 1, "wood", 0.18, "flat", 0.12, 0.5, False, False, 0.08)
    k.turned(T, [(0.35, 22.0), (0.42, 22.4), (0.12, 22.7), (0.28, 23.1), (0.02, 23.7)], 8, F(0, 0, -0.2), angle=40)
    return b.node("grote-markt-antwerp", 10.0)


# ------------------------------------------------------------------------ Brabo, throwing the giant's hand
def brabo():
    # x the way he faces, out over the square to the guild houses; the water runs away between the cobbles.
    b = Hall()
    k, m = b.k, b.m
    D, R, W = m["bronze"], m["rock"], water()
    rng = random.Random(3)
    for i in range(120):                                                             # a hill of split rock
        a, q = rng.random() * TAU, rng.random() ** 0.65
        r = q * 6.0
        h = 0.35 + 3.7 * (1 - q) ** 0.72 * (0.85 + rng.random() * 0.25)
        x, z = math.cos(a) * r * 1.12, math.sin(a) * r * 0.95
        l, wide, t = 1.2 + rng.random() * 1.5, 0.9 + rng.random() * 0.9, rng.random() * TAU
        c, s = math.cos(t), math.sin(t)
        base, lid = [], []
        for u, v in ((-1, -0.7), (-0.2, -1), (0.9, -0.6), (1, 0.5), (0.1, 1), (-0.9, 0.6)):
            u2, v2 = u * l * 0.62 * (0.85 + rng.random() * 0.3), v * wide * 0.62 * (0.85 + rng.random() * 0.3)
            base.append((x + u2 * c - v2 * s, max(-0.2, h - 1.5), z + u2 * s + v2 * c))
            lid.append((x + (u2 * c - v2 * s) * 0.74, h + (rng.random() - 0.5) * 0.4, z + (u2 * s + v2 * c) * 0.74))
        k.grid(R, [base, lid], True, 15)
        k.poly(R, *lid)
    for a, r, h in ((0.5, 8.2, 0.7), (1.9, 7.6, 0.55), (3.6, 8.4, 0.8), (5.3, 7.9, 0.6)):
        k.box(R, (1.5, h, 1.0), (math.cos(a) * r, 0, math.sin(a) * r), taper=0.8)
    k.turned(D, [(2.3, 3.2), (2.5, 3.6), (2.35, 4.0), (1.3, 4.4), (0.7, 5.2)], 14, (0, 0, 0), angle=50)
    for i in range(3):                                                               # the river's beasts at the foot: necks over the edge, spouting
        a = TAU * i / 3 + 0.4
        P = lambda r, y, o=0.0, a=a: (math.cos(a) * r - math.sin(a) * o, y, math.sin(a) * r + math.cos(a) * o)  # noqa: E731
        k.pipe(D, [P(1.4, 3.6), P(2.4, 4.2), P(3.2, 4.0), P(3.8, 3.5), P(4.2, 3.4)], [0.5, 0.52, 0.4, 0.28, 0.2], 9)
        k.pipe(D, [P(1.8, 3.9), P(1.6, 3.5, 1.2), P(2.0, 3.0, 2.0), P(1.6, 2.7, 2.7)], [0.42, 0.34, 0.22, 0.06], 8)
        for e in (-1, 1):
            k.pipe(D, [P(2.7, 4.0, 0.3 * e), P(3.1, 3.4, 0.9 * e), P(3.5, 3.2, 1.1 * e)], [0.2, 0.15, 0.1], 6)
        jet(k, W, P(4.2, 3.4), P(5.6, 0.7), 0.5, 0.05)
    for i in range(3):                                                               # three river maids hold the ship of the city up
        a = TAU * i / 3 + 1.4
        at = (math.cos(a) * 0.95, 4.3, math.sin(a) * 0.95)
        person(k, D, at, a, 3.3, ((0.12, 1.12, 0.3), (0.12, 1.12, -0.3)), 0.06, False, 0.0, 0.05)
        c, s = math.cos(a), math.sin(a)
        k.pipe(D, [(at[0], 5.6, at[2]), (at[0] + c * 0.5 - s * 0.7, 4.9, at[2] + s * 0.5 + c * 0.7), (at[0] + c * 0.9 - s * 1.3, 4.0, at[2] + s * 0.9 + c * 1.3)], [0.3, 0.26, 0.08], 8)
    k.pipe(D, [(0, 4.0, 0), (0, 8.0, 0)], [0.8, 0.45], 9)
    n = 20
    hull = [(1.0, 0.35, 7.55), (1.55, 0.62, 7.75), (2.05, 0.85, 8.25), (2.2, 0.95, 8.55), (2.05, 0.85, 8.55)]
    k.grid(D, [[(math.cos(TAU * i / n) * u, y + 0.5 * abs(math.cos(TAU * i / n)) ** 3, math.sin(TAU * i / n) * v) for i in range(n)] for u, v, y in hull], True, 40)
    k.poly(D, *[(math.cos(TAU * i / n) * 1.9, 8.45, math.sin(TAU * i / n) * 0.8) for i in range(n)][::-1])
    k.box(D, (1.5, 1.4, 1.2), (0, 8.3, 0), taper=0.85)                                # the castle on it
    for x in (-0.62, 0.62):
        for z in (-0.5, 0.5):
            k.turned(D, [(0.26, 8.3), (0.23, 10.0), (0.3, 10.05), (0.3, 10.3), (0.0, 10.7)], 8, (x, 0, z), angle=30)
    k.turned(D, [(0.62, 9.6), (0.5, 10.5), (0.62, 10.6), (0.62, 10.8), (0.0, 10.8)], 10, (0, 0, 0), angle=30)
    # the soldier: running, one arm flung back over his head with the hand in it
    H = 3.2
    G = lambda x, y, z=0.0: (x * H, 10.75 + y * H, z * H)  # noqa: E731
    from bronzes import limbs
    limbs(k, D, G, H,
          [(0.02, 0.5, 0, 0.078), (0.05, 0.6, 0, 0.07), (0.1, 0.73, 0, 0.092), (0.13, 0.8, 0, 0.06), (0.15, 0.86, 0, 0.032)],
          [(0.02, 0.5, 0.05, 0.066), (0.2, 0.33, 0.07, 0.05), (0.14, 0.12, 0.07, 0.036), (0.1, 0.02, 0.07, 0.024), (0.19, 0.0, 0.07, 0.018)],
          [(0.0, 0.5, -0.05, 0.066), (-0.1, 0.28, -0.07, 0.05), (-0.24, 0.12, -0.07, 0.036), (-0.36, 0.03, -0.07, 0.024), (-0.3, -0.03, -0.07, 0.018)],
          [(0.11, 0.78, 0.1, 0.04), (0.24, 0.66, 0.2, 0.032), (0.4, 0.68, 0.18, 0.022), (0.46, 0.69, 0.17, 0.026)],
          [(0.1, 0.78, -0.1, 0.04), (0.0, 0.9, -0.2, 0.034), (-0.12, 1.06, -0.18, 0.024), (-0.14, 1.12, -0.17, 0.03), (-0.13, 1.2, -0.17, 0.02)])
    k.ball(D, 0.068 * H, G(0.17, 0.93), (0.95, 1.2, 0.9), 10, 8)
    k.ball(D, 0.075 * H, G(0.155, 0.955), (1.05, 0.95, 1.0), 9, 7)
    return b.node("brabo", 6.0)


# ------------------------------------------------------------------------ het Steen, the castle by the river
def steen():
    # x east, z south: its gate looks south, up a ramp from the quay; the Scheldt lies along its west side.
    b = Hall()
    k, m = b.k, b.m
    A, D, T, R = m["rub"], m["rub2"], m["trim"], m["slate"]
    MID = 8.6

    def face(p, q, top, low=0.0, holes=(), split=MID, pale="rub", dark="rub2", d=0.0):
        """A wall from p to q ( its outside to the left of the way ), dark old stone below and paler above."""
        l = math.hypot(q[0] - p[0], q[1] - p[1])
        nx, nz = (q[1] - p[1]) / l, -(q[0] - p[0]) / l
        F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, nx, nz)
        for y0, y1, mm in ((low, min(split, top), dark), (min(split, top), top, pale)):
            if y1 > y0:
                b.flat(F, -l / 2, l / 2, y0, y1, [h for h in holes if h[2] < y1 and h[3] > y0], mm, d, 2.8)
        return F, l / 2

    def slit(F, s, y, w=0.32, h=0.62, frame=True):
        k.poly(m["dark"], F(s - w, y - h, 0.03), F(s + w, y - h, 0.03), F(s + w, y + h, 0.03), F(s - w, y + h, 0.03))
        if frame:
            k.box(T, (2 * w + 0.3, 0.16, 0.14), (s, y - h - 0.14, 0.03), F)
            k.box(T, (2 * w + 0.3, 0.16, 0.14), (s, y + h, 0.03), F)

    def stepped(F, w, y0, y1, n, mm="rub", d0=-0.6, d1=0.0, s0=0.0, cap=True):
        """A crow-stepped gable."""
        P = lambda s, y, d: F(s0 + s, y, d)  # noqa: E731
        out, high = [], (y1 - y0) / n
        for i in range(n):
            a = mix(w, 0.55, i / (n - 1))
            out += [(a, y0 + high * i), (a, y0 + high * (i + 1))]
        out.append((0, y1))
        cut_out(k, m[mm], P, out, d0, d1)
        for i in range(n if cap else 0):
            a = mix(w, 0.55, i / (n - 1))
            for e in (-1, 1):
                k.box(T, (0.75, 0.16, d1 - d0 + 0.2), (e * (a - 0.3), y0 + high * (i + 1), (d0 + d1) / 2), P)
        return P

    def cone(x, z, r, y0, y1, n=14):
        k.turned(R, [(r + 0.5, y0 - 0.2), (r * 0.78, y0 + (y1 - y0) * 0.32), (r * 0.42, y0 + (y1 - y0) * 0.66), (0.06, y1)], n, (x, 0, z), angle=30)
        k.pipe(m["iron"], [(x, y1 - 0.1, z), (x, y1 + 1.6, z)], 0.05, 5)
        k.ball(m["iron"], 0.14, (x, y1 + 0.7, z), segs=6, rings=4)

    def tower(x, z, r, top, low=5.6, n=16):
        """A round tower, corbelled out over a narrower foot with arches in it."""
        k.turned(D, [(r - 0.45, 0), (r - 0.45, low - 0.9), (r - 0.05, low - 0.25)], n, (x, 0, z), angle=40)
        k.turned(T, [(r - 0.1, low - 0.3), (r + 0.18, low - 0.1), (r + 0.18, low + 0.12), (r, low + 0.2)], n, (x, 0, z), angle=40)
        k.turned(D, [(r, low + 0.15), (r, MID)], n, (x, 0, z), angle=40)
        k.turned(A, [(r, MID), (r, (MID + top) / 2), (r, top)], n, (x, 0, z), angle=40)
        for y in (MID + 0.6,):
            k.turned(T, [(r, y), (r + 0.12, y + 0.06), (r + 0.12, y + 0.2), (r, y + 0.26)], n, (x, 0, z), angle=40)
        for i, y in ((3, 7.2), (5, 7.2), (4, 11.0), (2, 14.0), (5, 14.6), (4, top - 2.0)):
            a = TAU * i / n + TAU / n / 2
            Q = facing(x + math.cos(a) * r, z + math.sin(a) * r, math.cos(a), math.sin(a))
            slit(Q, 0, y, 0.1, 0.55, False)
        for i in (2, 4, 6):                                                          # the arches at the foot
            a = TAU * i / n
            Q = facing(x + math.cos(a) * (r - 0.4), z + math.sin(a) * (r - 0.4), math.cos(a), math.sin(a))
            k.poly(m["dark"], *ogive(Q, 0, 2.6, 4.9, 0.55, 0.08, 4))
            k.grid(T, [ogive(Q, 0, 2.6, 4.9, 0.55, 0.12, 4), ogive(Q, 0, 2.6, 5.15, 0.78, 0.12, 4)], angle=30)

    # ---- the south front: three round towers, the wall between the first two, the gate between the others
    Z = 18.0
    F, h = face((9.0, Z), (-6.4, Z), 13.2)                                          # ( s runs to the west )
    ledge(k, T, F, -h, h, 13.0, 0.25, 0, 0.2)
    for x, y in ((-3.9, 6.6), (-1.7, 6.6), (0.6, 6.6), (-1.6, 3.2), (0.7, 3.2), (5.6, 3.2), (7.2, 10.8)):
        slit(F, 1.3 - x, y, 0.24, 0.44)
    G = stepped(F, 3.4, 13.2, 20.6, 7, s0=1.3 + 1.8)
    for y in (14.9, 17.1):
        k.poly(m["pane"], G(-0.55, y - 0.7, 0.03), G(0.55, y - 0.7, 0.03), G(0.55, y + 0.7, 0.03), G(-0.55, y + 0.7, 0.03))
        k.box(T, (1.4, 0.18, 0.16), (0, y - 0.85, 0.05), G)
        k.box(T, (1.4, 0.2, 0.16), (0, y + 0.7, 0.05), G)
        k.box(T, (0.12, 1.4, 0.1), (0, y - 0.7, 0.06), G)
    k.box(T, (0.24, 0.24, 0.2), (0, 18.9, 0.05), G)
    b.tent(R, -5.2, 1.6, 2.0, Z - 0.5, 13.2, 19.8, "z", 0.0)
    b.tent(R, 1.6, 9.0, 10.5, Z - 0.6, 13.0, 16.6, "x", 0.0)
    stepped(facing(4.4, 14.0, 1, 0), 3.4, 13.2, 17.6, 5, "rub", -0.45, 0.0)
    tower(-6.4, 18.3, 1.95, 18.0, 5.4)
    cone(-6.4, 18.3, 2.0, 18.0, 23.0)
    tower(10.4, 18.0, 2.4, 16.8, 5.6)
    cone(10.4, 18.0, 2.45, 16.8, 21.8)
    stepped(facing(10.4, 14.6, 0, 1), 2.7, 15.0, 22.6, 7, "rub", -0.6, 0.0)
    for s in (-1, 1):
        wall(k, A, facing(10.4 + s * 2.7, 11.0, s, 0), -4.0, 4.0, 8, 15.2, 0, 4)
    b.tent(R, 7.7, 13.1, 6.0, 14.2, 15.0, 21.6, "z", 0.0)
    slit(facing(-5.2 + 3.4, Z, 0, 1), 0, 21.0 - 9, 0.2, 0.3)
    # the gate: a pointed arch at the head of the ramp, a gallery on corbels over it
    F = facing(15.6, 17.6, 0, 1)
    W = 3.4
    hole = [-1.45, 1.45, 2.4, 7.0]
    b.flat(F, -W, W, 0, MID, [hole], "rub2", 0, 2.8)
    b.flat(F, -W, W, MID, 12.0, [], "rub", 0, 2.8)
    edge = ogive(F, 0, 2.4, 7.0, 1.45, 0.0, 6)
    k.grid(D, [edge, [F(-1.45, 7.0, 0.0) if q[1] > 5 and i < len(edge) / 2 else F(1.45, 7.0, 0.0) if q[1] > 5 else q for i, q in enumerate(edge)]], angle=30)
    k.grid(T, [ogive(F, 0, 2.4, 7.0, 1.45, 0.14, 6), ogive(F, 0, 2.4, 7.4, 1.85, 0.14, 6)], angle=30)
    k.grid(m["old"], [edge, ogive(F, 0, 2.4, 7.0, 1.45, -4.2, 6)], angle=40)
    k.poly(m["dark"], *ogive(F, 0, 2.4, 7.0, 1.45, -4.2, 6))
    k.poly(m["road"], F(-1.45, 2.4, 0.1), F(1.45, 2.4, 0.1), F(1.45, 2.4, -4.2), F(-1.45, 2.4, -4.2))
    lancet(k, T, m["dim"], F, 0, 9.2, 10.9, 0.5, 0.05, 0.16, 0)
    statue(k, T, tuple(F(0, 9.3, 0.25)), 1.2, math.pi / 2, pose="robe", triangles=240)
    b.corbels(T, F, -W, W, 11.2, 1.1, 0.75, 0.78)
    b.flat(facing(15.6, 18.35, 0, 1), -W, W, 12.2, 14.4, [], "rub", 0, 1.2)
    k.box(T, (2 * W, 0.22, 1.0), (0, 14.4, 0.5), F)
    G = facing(15.6, 18.36, 0, 1)
    for i in range(7):
        s = mix(-W + 0.6, W - 0.6, i / 6)
        k.poly(m["dark"], G(s - 0.11, 12.8, 0.02), G(s + 0.11, 12.8, 0.02), G(s + 0.11, 13.8, 0.02), G(s - 0.11, 13.8, 0.02))
    k.poly(m["lead"], F(-W, 14.0, 0.7), F(W, 14.0, 0.7), F(W, 14.0, -5.0), F(-W, 14.0, -5.0))
    wall(k, A, facing(15.6, 12.6, 0, -1), -W, W, 2.4, 14.4, 0, 4)
    # the flag tower: round to the front, square behind, battlements
    tower(20.6, 17.4, 2.35, 19.2, 5.6)
    for F2, w in ((facing(22.9, 14.6, 1, 0), 2.6), (facing(18.3, 14.6, -1, 0), 2.6), (facing(20.6, 12.0, 0, -1), 2.3)):
        b.flat(F2, -w, w, 0, MID, [], "rub2", 0, 2.8)
        b.flat(F2, -w, w, MID, 19.2, [], "rub", 0, 2.8)
        b.crown(A, F2, -w, w, 19.0, 1.5, 1.6, 0.05, 0.5)
        ledge(k, T, F2, -w, w, 18.4, 0.3, 0, 0.25)
        for y in (11, 15.5):
            slit(F2, 0, y, 0.3, 0.55)
    k.turned(T, [(2.35, 18.2), (2.65, 18.5), (2.65, 18.8), (2.45, 18.9)], 16, (20.6, 0, 17.4), angle=40)
    for i in range(6):
        a = math.pi * (i + 0.5) / 6
        Q = facing(20.6 + math.cos(a) * 2.3, 17.4 + math.sin(a) * 2.3, math.cos(a), math.sin(a))
        k.box(A, (1.25, 0.9, 0.45), (0, 19.0, 0), Q)
        if i % 2 == 0:
            k.box(A, (0.8, 0.95, 0.45), (0, 19.9, 0), Q)
            k.box(T, (0.95, 0.14, 0.6), (0, 20.85, 0), Q)
    k.poly(m["lead"], *[(20.6 + math.cos(TAU * i / 16) * 2.3, 19.1, 17.2 + math.sin(TAU * i / 16) * 2.3) for i in range(16)][::-1])
    k.pipe(m["white"], [(20.6, 19, 17), (20.6, 27.4, 17)], [0.09, 0.05], 6)
    k.grid(m["flag"], [[(20.7 + 3.0 * j / 6, y - 0.12 * j * 0.6, 17 + 0.28 * math.sin(j * 1.25 + y)) for j in range(7)] for y in (27.2, 26.2, 25.2)], angle=60)
    # the old wall stepping down on the right
    for x0, x1, y in ((22.9, 23.8, 12.4), (23.8, 24.7, 11.4), (24.7, 25.6, 10.4), (25.6, 26.4, 9.4)):
        k.box(D, (x1 - x0, y, 1.7), ((x0 + x1) / 2, 0, 16.6))
        k.box(T, (x1 - x0 + 0.1, 0.2, 1.9), ((x0 + x1) / 2, y, 16.6))
    # ---- the ramp up to it, stone rails either side
    r0, r1 = 18.2, 46.0
    def deck(t):
        return (15.6 - 5.0 * t * t, 2.4 * (1 - t) ** 0.92, mix(r0, r1, t))
    n = 10
    way = [deck(i / n) for i in range(n + 1)]
    k.grid(m["road"], [[(x + e * mix(2.7, 3.4, i / n), y + 0.06, z) for e in (-1, 0, 1)] for i, (x, y, z) in enumerate(way)], angle=30)
    for e in (-1, 1):
        rail = [(x + e * mix(2.8, 3.5, i / n), y, z) for i, (x, y, z) in enumerate(way)]
        k.grid(D, [[(x, -0.2, z) for x, y, z in rail], [(x, y + 0.2, z) for x, y, z in rail]], angle=30)
        for h, w in ((0.15, 0.3), (0.95, 0.36)):
            k.grid(m["old"], [[(x - w / 2, y + h, z), (x + w / 2, y + h, z), (x + w / 2, y + h + 0.2, z), (x - w / 2, y + h + 0.2, z)] for x, y, z in rail], angle=20)
            k.grid(m["old"], [[(x + w / 2, y + h + 0.2, z), (x - w / 2, y + h + 0.2, z)] for x, y, z in rail], angle=20)
        for i in range(56):
            t = (i + 0.5) / 56 * n
            a, c = rail[int(t)], rail[int(t) + 1]
            x, y, z = (mix(a[j], c[j], t % 1) for j in range(3))
            k.box(m["old"], (0.15, 0.7, 0.15), (x, y + 0.3, z), taper=0.8)
        for i in (0, 3, 6, 10):
            x, y, z = rail[i]
            k.box(m["old"], (0.8, 1.5, 0.8), (x, y - 0.1, z))
            k.box(T, (1.0, 0.2, 1.0), (x, y + 1.4, z))
    # ---- the river side: the old outer wall
    for p, q, top in (((-7.6, 17.0), (-11.6, 8.7), 12.6), ((-11.6, 8.7), (-12.7, 5.4), 14.0), ((-12.7, 5.4), (-18.3, -8.1), 11.2), ((-18.3, -8.1), (-20.5, -10.3), 11.2)):
        F, h = face(p, q, top)
        ledge(k, T, F, -h, h, top - 0.2, 0.22, 0, 0.2)
        for i in range(max(1, round(h / 1.6))):
            s = mix(-h, h, (i + 0.5) / max(1, round(h / 1.6)))
            slit(F, s, 6.4, 0.3, 0.55)
            slit(F, s, 10.0, 0.35, 0.7)
    # its roofs, within
    for x0, x1, z0, z1, y0, y1, along in ((-11.5, -4.6, -8.0, 8.0, 12.2, 17.4, "z"), (-4.6, 9.4, -2.0, 6.0, 12.6, 18.4, "x")):
        b.tent(R, x0, x1, z0, z1, y0, y1, along, 0.3)
        for e in (0, 1):
            if along == "z":
                Q = facing((x0 + x1) / 2, (z0, z1)[e], 0, 2 * e - 1)
                stepped(Q, (x1 - x0) / 2, y0 - 0.3, y1 + 1.2, 7, "rub", -0.5, 0.1)
            else:
                Q = facing((x0, x1)[e], (z0 + z1) / 2, 2 * e - 1, 0)
                stepped(Q, (z1 - z0) / 2, y0 - 0.3, y1 + 1.2, 7, "rub", -0.5, 0.1)
            wall(k, A, Q, -((x1 - x0) if along == "z" else (z1 - z0)) / 2, ((x1 - x0) if along == "z" else (z1 - z0)) / 2, 0, y0, 0, 4)
    # the slate turret behind: a square stone shaft, a tall broach spire
    k.box(A, (2.8, 15.5, 2.8), (2.6, 4, -2.8))
    k.turned(R, [(2.5, 19.4), (1.6, 20.6), (1.2, 22.0), (0.7, 26.0), (0.08, 30.0)], 8, (2.6, 0, -2.8), turn=TAU / 16, angle=25)
    k.pipe(m["iron"], [(2.6, 29.8, -2.8), (2.6, 33.0, -2.8)], 0.06, 5)
    k.ball(m["gold"], 0.2, (2.6, 31.4, -2.8), segs=7, rings=5)
    # ---- the city side: the court front, and the pavilion with its timber gallery
    X = 18.6
    F = facing(X, 7.6, 1, 0)                                                         # ( s runs south: 3 .. 12.4 is -4.6 .. 4.8 )
    holes = [[-0.9, 1.5, 3.0, 5.6], [-4.2, -1.8, 3.0, 5.4], [-4.2, -1.8, 6.6, 10.0], [-0.9, 0.2, 7.0, 10.0], [0.5, 1.6, 7.0, 10.0], [2.6, 3.6, 3.4, 5.4], [2.6, 3.6, 7.2, 9.6]]
    b.flat(F, -4.6, 4.8, 0, 11.6, holes, "old", 0, 2.4)
    for s0, s1, y0, y1 in holes:
        b.lights(F, s0, s1, y0, y1, 3 if s1 - s0 > 2 else 1, "trim", 0.04, "round" if y0 == 7.0 else "flat", 0.18, 0.5, False, False, 0.35)
    ledge(k, T, F, -4.6, 4.8, 6.0, 0.25, 0, 0.3)
    ledge(k, T, F, -4.6, 4.8, 11.4, 0.3, 0, 0.35)
    stepped(facing(X - 0.1, 4.6, 1, 0), 1.7, 11.6, 16.4, 5, "rub", -0.5, 0.05)
    b.tent(R, 9.4, X, 3.4, 12.2, 11.6, 16.0, "x", 0.1)
    k.turned(R, [(1.9, 11.6), (1.0, 13.6), (0.05, 15.4)], 8, (X - 0.2, 0, 7.9), angle=25)
    k.box(m["old"], (3.4, 2.4, 12.6), (X + 1.5, 0, 9.0))                              # the terrace before it
    b.balusters(facing(X + 3.1, 9.0, 1, 0), -6.2, 6.2, 2.4, 0.95, 0, 0.5, "old")
    px, pz, w = 16.4, -0.9, 3.95
    sides = [(facing(px + w, pz, 1, 0), True), (facing(px, pz - w, 0, -1), True), (facing(px, pz + w, 0, 1), True), (facing(px - w, pz, -1, 0), False)]
    for F, rich in sides:
        holes = []
        for y0, y1 in ((3.2, 5.6), (7.2, 9.6), (11.0, 13.2)):
            for s in ((-2.2, 0, 2.2) if y0 < 11 else (-1.6, 1.6)):
                holes.append([s - 0.62, s + 0.62, y0, y1])
        holes = holes if rich else []
        b.flat(F, -w, w, 0, 13.8, holes, "white", 0, 2.6)
        for s0, s1, y0, y1 in holes:
            b.lights(F, s0, s1, y0, y1, 1, "trim", 0.05, "flat", 0.18, 0.55, True, False, 0.3)
        for y in (2.4, 6.4, 10.3):
            ledge(k, T, F, -w - 0.1, w + 0.1, y, 0.26, 0, 0.24)
        # the timber gallery hung round its top
        k.box(m["timber"], (2 * w + 1.4, 0.3, 0.9), (0, 13.8, 0.3), F)
        k.box(m["timber"], (2 * w + 1.4, 0.9, 0.16), (0, 14.1, 0.62), F)
        k.poly(m["dark"], F(-w - 0.6, 15.0, 0.4), F(w + 0.6, 15.0, 0.4), F(w + 0.6, 16.2, 0.4), F(-w - 0.6, 16.2, 0.4))
        k.box(m["timber"], (2 * w + 1.4, 0.3, 0.3), (0, 16.1, 0.62), F)
        for i in range(9):
            s = mix(-w - 0.55, w + 0.55, i / 8)
            k.box(m["timber"], (0.2, 2.2, 0.24), (s, 14.0, 0.66), F)
            if i < 8:
                c = s + (w + 0.55) / 8
                k.pipe(m["timber"], [F(c - 0.42, 15.5, 0.62), F(c, 16.0, 0.62), F(c + 0.42, 15.5, 0.62)], 0.07, 4)
            k.pipe(m["timber"], [F(s, 12.7, 0.02), F(s, 13.8, 0.6)], 0.09, 4)
        slate_low, slate_high = 5.6, 1.4
        k.grid(R, [[F(-a, y, a - w), F(0, y, a - w), F(a, y, a - w)] for a, y in ((slate_low, 16.3), (3.7, 18.2), (2.6, 20.2), (slate_high, 22.6))], angle=20)
        k.box(m["dark"], (0.9, 0.8, 0.5), (0, 18.9, -0.9), F)
        k.grid(R, [[F(-0.7, 19.6, q), F(0, 20.2, q), F(0.7, 19.6, q)] for q in (-0.5, -1.8)], angle=20)
        k.box(R, (1.5, 1.4, 0.2), (0, 22.6, 0.75 - w), F)
    k.turned(R, [(1.6, 24.0), (0.7, 25.0), (0.5, 26.0), (0.05, 27.6)], 8, (px, 0, pz), angle=25)
    k.pipe(m["iron"], [(px, 27.4, pz), (px, 29.6, pz)], 0.05, 5)
    for e in (-1, 1):
        for q in (-1, 1):
            k.box(T, (0.8, 3.4, 0.8), (px + e * (w - 0.4), 16.4, pz + q * (w - 0.4)))
    # ---- the plain new wing to the north, grey brick
    ring = [(12.3, -5.0), (10.9, -11.5), (-12.7, -22.3), (-22.4, -25.7), (-25.0, -17.8), (-18.7, -14.8), (-20.5, -10.3), (-11.5, -8.0), (12.0, -4.0)]
    for i in range(len(ring) - 2):
        p, q = ring[i], ring[i + 1]
        l = math.hypot(q[0] - p[0], q[1] - p[1])
        F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -(q[1] - p[1]) / l * -1, -(q[0] - p[0]) / l * 1)
        c = F(0, 0, 0.5)
        if math.hypot(c[0] + 3, c[2] + 12) < math.hypot((p[0] + q[0]) / 2 + 3, (p[1] + q[1]) / 2 + 12):
            F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -(q[1] - p[1]) / l, (q[0] - p[0]) / l)
        bays = max(1, round(l / 3.6))
        holes = [[mix(-l / 2, l / 2, (j + 0.5) / bays) - 0.85, mix(-l / 2, l / 2, (j + 0.5) / bays) + 0.85, y, y + 2.1] for j in range(bays) for y in (1.0, 4.8, 8.4)] if l > 6 else []
        b.flat(F, -l / 2, l / 2, 0, 12.0, holes, "mod", 0, 3.0)
        for s0, s1, y0, y1 in holes:
            b.lights(F, s0, s1, y0, y1, 1, "mod", 0.0, "flat", 0.1, 0.99, False, False, 0.3)
    k.poly(m["lead"], *[(x, 11.6, z) for x, z in ring][::-1])
    k.poly(m["lead"], (-11.5, 12.0, -8.0), (12.0, 12.0, -4.0), (12.6, 12.0, 6.0), (-11.5, 12.0, 8.0))
    return b.node("het-steen", 10.0)


# ------------------------------------------------------------------------ the railway cathedral
def station():
    # heading 2.5: x north, out over the square; z to the east. The hall under its dome is at the middle, the great train shed runs away south ( x- ).
    b = Hall()
    k, m = b.k, b.m
    S, P, T, G, R = m["grey"], m["pink"], m["light"], m["gold"], m["slate"]
    HI = 23.4

    def window(F, s, y, half, h, d=0.0, hood="flat"):
        """A window of the upper floors: a stone frame, a hood over it, a sill with a rail."""
        k.poly(m["pane"], F(s - half, y, d - 0.26), F(s + half, y, d - 0.26), F(s + half, y + h, d - 0.26), F(s - half, y + h, d - 0.26))
        for e in (-1, 1):
            k.box(S, (0.26, h, 0.44), (s + e * (half - 0.1), y, d - 0.06), F)
        k.box(m["sash"], (0.1, h, 0.06), (s, y, d - 0.22), F)
        k.box(m["sash"], (2 * half, 0.12, 0.06), (s, y + h * 0.66, d - 0.22), F)
        k.box(S, (2 * half + 0.7, 0.3, 0.4), (s, y + h, d + 0.12), F)
        k.box(S, (2 * half + 0.6, 0.22, 0.5), (s, y - 0.24, d + 0.14), F)
        if hood == "point":
            k.poly(S, F(s - half - 0.4, y + h + 0.3, d + 0.2), F(s + half + 0.4, y + h + 0.3, d + 0.2), F(s, y + h + 1.1, d + 0.2))

    def dormer(F, s, y, w=0.95, h=2.4, d=0.0):
        k.box(S, (2 * w + 0.5, h + 0.4, 1.9), (s, y, d - 0.95), F)
        k.poly(m["pane"], F(s - w * 0.6, y + 0.4, d + 0.03), F(s + w * 0.6, y + 0.4, d + 0.03), F(s + w * 0.6, y + h - 0.1, d + 0.03), F(s - w * 0.6, y + h - 0.1, d + 0.03))
        k.box(m["sash"], (0.1, h - 0.5, 0.06), (s, y + 0.4, d + 0.05), F)
        k.grid(S, [[F(s - w - 0.5, y + h + 0.35, q), F(s, y + h + 1.3, q), F(s + w + 0.5, y + h + 0.35, q)] for q in (d + 0.25, d - 2.2)], angle=20)
        k.poly(S, F(s - w - 0.4, y + h + 0.35, d + 0.12), F(s + w + 0.4, y + h + 0.35, d + 0.12), F(s, y + h + 1.2, d + 0.12))

    def wing(F, s0, s1, n, rich=True):
        """The long plain sides: arches below, two floors of windows, red granite under the eaves, dormers in the roof."""
        w = (s1 - s0) / n
        at = [s0 + w * (i + 0.5) for i in range(n)]
        b.bands(F, s0, s1, 0, 10.2, [b.round(F, s, 0.7, 1.25, 6.6, 0, 0.6, "pane", 0.55, 0.14, 7, 7, "grey", "grey", 0) for s in at], 0, 1.7, 0.85, S, m["dim"])
        for s in at:
            k.box(m["teal"], (2.3, 0.2, 0.12), (s, 4.6, -0.5), F)
            k.box(m["teal"], (0.14, 6.6, 0.12), (s, 0.7, -0.5), F)
        ledge(k, S, F, s0, s1, 10.1, 0.35, 0, 0.4)
        b.flat(F, s0, s1, 10.4, 11.4, [], "granite", 0.05, 3)
        ledge(k, S, F, s0, s1, 11.3, 0.35, 0, 0.5)
        b.flat(F, s0, s1, 11.6, HI - 0.6, [[s - 0.95, s + 0.95, y, y + 3.4] for s in at for y in (12.6, 17.8)], "pink", 0, 4.0)
        for s in at:
            window(F, s, 12.6, 0.95, 3.4)
            window(F, s, 17.8, 0.95, 3.4, 0, "point")
            for y in (12.4, 17.6):
                k.box(S, (2.9, 0.8, 0.3), (s, y - 0.85, 0.14), F)
        for i in range(n + 1):
            s = min(s1 - 0.4, max(s0 + 0.4, s0 + w * i))
            k.box(S, (0.8, 11.0, 0.14), (s, 11.7, 0.06), F)
            for j in range(4):
                k.box(S, (1.05, 1.1, 0.2), (s, 12.6 + j * 2.6, 0.06), F)
        b.flat(F, s0, s1, HI - 1.5, HI - 0.4, [], "granite", 0.06, 3)
        b.corbels(S, F, s0, s1, HI - 0.5, 0.5, 0.7, 1.9)
        rows = [(0.55, HI + 0.35), (0.25, HI + 2.0), (-0.9, HI + 4.4), (-2.6, HI + 6.0), (-4.2, HI + 6.5)]
        k.grid(R, [[F(mix(s0, s1, i / 8), y, d) for i in range(9)] for d, y in rows], angle=40)
        for i, s in enumerate(at):
            dormer(F, s, HI + 0.7, 0.9, 2.5, 0.3)
        for y in (0.35, 0.75):
            k.box(m["lead"], (s1 - s0, 0.08, 0.08), ((s0 + s1) / 2, HI + 6.4 + y, -4.2), F)
        for i in range(int((s1 - s0) / 2) + 1):
            k.box(m["lead"], (0.09, 0.95, 0.09), (min(s1, s0 + 2 * i), HI + 6.4, -4.2), F)

    for e in (-1, 1):
        wing(facing(22.6, 0, 1, 0), *sorted((e * 21.8, e * 38.5)), 3)
        k.poly(m["lead"], *[(x, HI + 6.5, e * z) for x, z in ((18.4, 14.0), (18.4, 34.3), (-47, 34.3), (-47, 14.0))])
        wall(k, m["dim"], facing(-13, e * 14.4, 0, -e), -34, 34, 15, HI + 6.5, 0, 6)
    wing(facing(0, 38.5, 0, 1), -22.6, 47.0, 13)
    wing(facing(0, -38.5, 0, -1), 9.0, 22.6, 3)
    wing(facing(0, -38.5, 0, -1), -47.0, -16.0, 6)
    for e in (-1, 1):                                                                # the corners of the roof
        k.turned(R, [(0.6, HI + 6.4), (0.3, HI + 7.4), (0.05, HI + 9.6)], 6, (18.4, 0, e * 34.3), angle=30)
        k.grid(R, [[(22.6 + d, y, e * (38.5 + d)), (22.6 + d * 0.9, y, e * (38.5 + d * 0.9))] for d, y in ((0.55, HI + 0.35), (-0.9, HI + 4.4), (-4.2, HI + 6.5))], angle=40)
    # ---- the front between the towers: five arches, a floor of windows, the great wall of glass, the clock
    F = facing(27.5, 0.1, 1, 0)
    C = 10.6
    b.bands(F, -C, C, 0, 10.2, [b.round(F, s, 0.0, 1.45, 6.5, 0, 2.2, "glass", 0.5, 0.14, 10, 11, "grey", "grey", 0) for s in (-8.2, -4.1, 0, 4.1, 8.2)], 0, 1.0, 0.5, S, m["dim"])
    for s in (-8.2, -4.1, 0, 4.1, 8.2):
        for q in (-0.5, 0.5):
            k.box(m["teal"], (0.1, 6.6, 0.12), (s + q, 0, -2.1), F)
        k.box(m["teal"], (2.9, 0.4, 0.16), (s, 3.2, -2.1), F)
    ledge(k, S, F, -C, C, 10.1, 0.35, 0, 0.45)
    b.flat(F, -C, C, 10.4, 11.4, [], "granite", 0.05, 3)
    for s in (-6, -2, 2, 6):
        k.box(G, (1.6, 0.14, 0.1), (s, 10.85, 0.08), F)
    ledge(k, S, F, -C, C, 11.3, 0.4, 0, 0.6)
    spots = [(-8.6, 1.0), (-4.3, 1.7), (0, 1.7), (4.3, 1.7), (8.6, 1.0)]
    b.flat(F, -C, C, 11.6, 17.4, [[s - h, s + h, 12.5, 16.4] for s, h in spots], "grey", 0, 2.4)
    for s, h in spots:
        b.lights(F, s - h, s + h, 12.5, 16.4, 2 if h > 1.5 else 1, "grey", 0.06, "flat", 0.3, 0.7, True, False, 0.4)
        b.balusters(F, s - h, s + h, 11.75, 0.8, 0.3, 0.4, "grey")
    for s in (-10.0, -7.0, -2.15, 2.15, 7.0, 10.0):
        b.pilaster(F, s, 11.8, 17.3, 0.12, 0.55, "grey", True)
    ledge(k, S, F, -C, C, 17.2, 0.5, 0, 0.7)
    b.balusters(F, -C, C, 17.7, 0.7, 0.4, 0.5, "teal")
    k.poly(m["sky"], F(-C, 17.6, -0.5), F(C, 17.6, -0.5), F(C, 29.2, -0.5), F(-C, 29.2, -0.5))
    for s in (-6.5, 6.5):
        k.box(m["granite"], (0.85, 11.6, 0.7), (s, 17.6, -0.15), F)
    for s in (-2.15, 2.15):
        k.box(m["granite"], (0.5, 11.6, 0.5), (s, 17.6, -0.25), F)
    for s in (-9.8, -8.6, -7.6, -5.3, -4.3, -3.3, -1.1, 0, 1.1, 3.3, 4.3, 5.3, 7.6, 8.6, 9.8):
        k.box(m["teal"], (0.1, 11.6, 0.14), (s, 17.6, -0.42), F)
    for y in (20.6, 24.6, 25.4, 27.8):
        k.box(m["teal"], (2 * C, 0.24 if 24 < y < 26 else 0.12, 0.2), (0, y, -0.4), F)
    ledge(k, S, F, -C, C, 29.1, 1.2, -0.6, 0.35)
    b.balusters(F, -C, C, 30.3, 0.9, 0.1, 0.5, "grey")
    k.box(S, (4.4, 4.0, 1.2), (0, 30.2, -0.2), F)
    k.grid(S, [[F(2.2 * math.cos(math.pi * i / 8), 34.2 + 1.2 * math.sin(math.pi * i / 8), d) for i in range(9)] for d in (0.42, -0.8)], angle=40)
    k.poly(S, *[F(2.2 * math.cos(math.pi * i / 8), 34.2 + 1.2 * math.sin(math.pi * i / 8), 0.42) for i in range(9)])
    b.clock(F, 0, 32.6, 1.75, 0.45)
    b.eagle(G, F, 0, 29.8, 0.6, 1.3)
    k.turned(m["bronze"], [(0.4, 35.4), (0.3, 36.2), (0.1, 38.6), (0.03, 39.6)], 6, F(0, 0, -0.2), angle=40)
    k.grid(R, [[(x, 30.4 + 4.6 * math.sin(math.pi * i / 10), 0.1 + 9.6 * math.cos(math.pi * i / 10)) for i in range(11)] for x in (27.0, 20.0, 13.0)], angle=40)
    k.poly(R, *[(26.8, 30.4 + 4.6 * math.sin(math.pi * i / 10), 0.1 + 9.6 * math.cos(math.pi * i / 10)) for i in range(11)])
    k.poly(m["lead"], (27.2, 30.3, -C), (27.2, 30.3, C), (12, 30.3, C + 4), (12, 30.3, -C - 4))
    # ---- the two towers either side of it
    def tower(x, z):
        r = 6.0
        for F, h, a in b.prism(S, x, z, r, 8, 0, 11.5, TAU / 16):
            if math.cos(a) < -0.5:
                continue
            if abs(math.sin(a)) < 0.5 or math.cos(a) > 0.5:
                b.round(F, 0, 0.0, 1.15, 6.4, 0.05, 0.0, "dark", 0.5, 0.2, 8, 9, False, "grey")
            for j in range(6):
                k.box(S, (2 * h + 0.06, 0.95, 0.16), (0, 0.2 + j * 1.65, 0.03), F) if j > 4 else [k.box(S, (h - 1.7, 0.95, 0.16), (e * (h - (h - 1.7) / 2), 0.2 + j * 1.65, 0.03), F) for e in (-1, 1)]
            ledge(k, S, F, -h - 0.2, h + 0.2, 10.4, 0.5, 0, 0.5)
            b.balusters(F, -h, h, 10.9, 0.8, 0.3, 0.5, "grey")
        for F, h, a in b.prism(P, x, z, r - 0.4, 8, 11.5, 24.3, TAU / 16):
            if math.cos(a) < -0.5:
                continue
            window(F, 0, 12.7, 0.85, 3.8)
            k.grid(S, [disc(F, q, d, 0, 20.9, 14) for q, d in ((1.0, 0.06), (1.0, 0.3), (1.45, 0.3), (1.45, 0.02))], True, 30)
            k.poly(m["pane"], *disc(F, 1.0, 0.06, 0, 20.9, 14))
            k.grid(S, [[F(q * math.cos(math.pi * i / 10), 20.9 + q * math.sin(math.pi * i / 10), 0.34) for i in range(11)] for q in (h - 0.55, h - 0.05)], angle=30)
            for e in (-1, 1):
                k.box(T, (0.42, 9.4, 0.42), (e * (h - 0.2), 11.6, 0.1), F)
                for j in range(5):
                    k.box(S, (0.5, 1.1, 0.5), (e * (h - 0.2), 11.6 + j * 1.9, 0.12), F)
            ledge(k, S, F, -h - 0.25, h + 0.25, 23.9, 0.5, 0, 0.55)
        for F, h, a in b.prism(S, x, z, r - 0.6, 8, 24.3, 33.0, TAU / 16):
            for y in (24.9, 25.5):
                for i in range(4):
                    k.poly(m["dark"], *[F(mix(-0.9, 0.9, i / 3) + u, y + v, 0.03) for u, v in ((-0.2, 0), (0.2, 0), (0.2, 0.4), (-0.2, 0.4))])
            window(F, 0, 27.2, 0.8, 3.7, 0, "point")
            b.balusters(F, -1.2, 1.2, 26.5, 0.7, 0.35, 0.4, "grey")
            for e in (-1, 1):
                b.pilaster(F, e * (h - 0.12), 26.4, 32.4, 0.06, 0.5, "light")
            for y, o in ((26.0, 0.4), (32.4, 0.8)):
                ledge(k, S, F, -h - o * 0.4, h + o * 0.4, y, 0.5, 0, o)
            dormer(F, 0, 33.0, 0.8, 2.9, 0.35)
            k.turned(S, [(0.42, 32.9), (0.42, 34.6), (0.56, 34.7), (0.3, 35.2), (0.42, 35.9), (0.05, 36.8)], 6, F(h, 0, 0.05), angle=35)
        k.turned(m["scale"], [(5.3, 33.0), (5.3, 35.0), (4.9, 37.2), (4.0, 39.4), (2.7, 41.2), (2.1, 41.8)], 16, (x, 0, z), angle=35)
        for i in range(8):
            a = TAU * i / 8
            k.pipe(S, [(x + math.cos(a) * q, y, z + math.sin(a) * q) for q, y in ((5.35, 35.0), (4.95, 37.2), (4.05, 39.4), (2.75, 41.2))], 0.13, 4)
        k.turned(S, [(2.0, 41.4), (2.7, 41.8), (2.7, 42.2), (1.9, 42.3)], 8, (x, 0, z), turn=TAU / 16, angle=25)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            k.box(S, (0.42, 4.2, 0.42), (x + math.cos(a) * 1.7, 42.3, z + math.sin(a) * 1.7))
            k.ball(G, 0.16, (x + math.cos(a) * 2.0, 47.4, z + math.sin(a) * 2.0), (1, 1.8, 1), 5, 4)
        k.turned(m["dark"], [(1.2, 42.3), (1.2, 46.2)], 8, (x, 0, z), angle=25)
        k.turned(S, [(1.7, 46.0), (2.2, 46.4), (2.2, 46.9), (1.8, 47.0)], 8, (x, 0, z), turn=TAU / 16, angle=25)
        k.turned(m["lead"], [(1.85, 46.9), (1.75, 48.0), (1.1, 49.3), (0.45, 49.9)], 12, (x, 0, z), angle=40)
        k.turned(G, [(0.45, 49.8), (0.7, 50.2), (0.2, 50.8), (0.34, 51.2), (0.08, 51.8), (0.03, 54.4)], 8, (x, 0, z), angle=40)
        for i in range(8):
            a = TAU * i / 8
            k.pipe(G, [(x + math.cos(a) * q, y, z + math.sin(a) * q) for q, y in ((1.9, 47.0), (1.8, 48.0), (1.15, 49.3))], 0.07, 4)

    tower(25.4, -15.9)
    tower(25.4, 16.1)
    # ---- the hall behind: a great arch on each of its four sides, the dome, the lantern
    Z0 = 1.0
    k.box(S, (26.0, 24.0, 29.0), (0, 14, Z0))
    for ax, az, out, half in ((1, 0, 13.0, 14.5), (-1, 0, 13.0, 14.5), (0, 1, 14.5, 13.0), (0, -1, 14.5, 13.0)):
        F = facing(ax * out, Z0 + az * out, ax, az)
        n, spring, r = 18, 37.6, 10.6
        arc = lambda q, d: [F(q * math.cos(math.pi * i / n), spring + q * math.sin(math.pi * i / n), d) for i in range(n + 1)]  # noqa: E731
        k.poly(m["glass"], *arc(r, -0.6))
        for q in (3.4, 6.8):
            k.pipe(m["sash"], arc(q, -0.5), 0.13, 4, caps=False)
        for i in range(1, 14):
            a = math.pi * i / 14
            k.pipe(m["sash"], [F(math.cos(a) * 0.5, spring + math.sin(a) * 0.5, -0.5), F(math.cos(a) * r, spring + math.sin(a) * r, -0.5)], 0.09, 4, caps=False)
            if i % 2:
                k.pipe(m["sash"], [F(math.cos(a) * 8.7 + 1.1 * math.cos(TAU * j / 8), spring + math.sin(a) * 8.7 + 1.1 * math.sin(TAU * j / 8), -0.5) for j in range(9)], 0.08, 4, caps=False)
        k.grid(m["butter"], [arc(r, -0.6), arc(r, 0.5), arc(r + 0.5, 0.5), arc(r + 0.7, 0.2), arc(r + 1.5, 0.2), arc(r + 1.7, 0.6)], angle=30)
        k.grid(m["lead"], [arc(r + 1.7, 0.6), arc(r + 2.1, 0.9), arc(r + 2.2, 0.3), arc(r + 2.0, -5.5)], angle=30)
        for i in range(1, n, 2):
            a = math.pi * i / n
            k.ball(m["lead"], 0.5, F(math.cos(a) * (r + 2.2), spring + math.sin(a) * (r + 2.2), 0.4), (1, 1, 1), 6, 4)
        k.box(S, (2 * r + 4.4, 1.1, 1.6), (0, spring - 1.1, 0.2), F)
        for e in (-1, 1):
            k.box(S, (2.2, 5.2, 2.4), (e * (half - 1.0), spring - 2.0, -0.6), F)
            k.turned(m["lead"], [(1.5, spring + 3.2), (1.2, spring + 4.4), (0.4, spring + 5.4), (0.08, spring + 7.4)], 8, F(e * (half - 1.0), 0, -0.6), angle=35)
    D = m["umbra"]
    n = 32
    shell = []
    for t, y in ((1.0, 38.2), (0.98, 42.0), (0.9, 46.4), (0.76, 50.6), (0.58, 54.4), (0.42, 57.6), (0.36, 59.0)):
        row = []
        for i in range(n):
            a = TAU * i / n
            q = 1 / max(abs(math.cos(a)), abs(math.sin(a))) if t > 0.5 else mix(1.0, 1 / max(abs(math.cos(a)), abs(math.sin(a))), max(0, (t - 0.36) / 0.3))
            q = min(q, 1.24)
            row.append((math.cos(a) * 12.6 * t * q, y, Z0 + math.sin(a) * 13.6 * t * q))
        shell.append(row)
    k.grid(D, shell, True, 40)
    for i in range(16):
        k.pipe(m["lead"], [shell[j][i * 2] for j in range(1, 7)], 0.12, 4, caps=False)
    k.turned(m["lead"], [(4.4, 58.6), (5.3, 59.2), (5.3, 59.8), (4.3, 60.0)], 8, (0, 0, Z0), turn=TAU / 16, angle=25)
    for F, h, a in b.prism(m["butter"], 0, Z0, 4.0, 8, 59.8, 66.2, TAU / 16):
        b.lights(F, -0.8, 0.8, 60.9, 65.0, 1, "butter", 0.12, "round", 0.24, (0.5,), True, False, 0.08)
        ledge(k, m["butter"], F, -h - 0.2, h + 0.2, 65.8, 0.5, 0, 0.5)
        k.box(m["butter"], (0.7, 5.6, 0.7), (h, 60.0, 0.1), F)
        k.turned(m["butter"], [(0.4, 66.2), (0.5, 66.8), (0.2, 67.2), (0.36, 67.8), (0.04, 68.8)], 6, F(h, 0, 0.1), angle=40)
        k.poly(m["butter"], F(-1.1, 66.3, 0.3), F(1.1, 66.3, 0.3), F(0, 67.3, 0.3))
    k.turned(D, [(3.9, 66.2), (3.8, 67.6), (3.2, 69.8), (2.0, 71.8), (0.8, 73.0)], 16, (0, 0, Z0), angle=40)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(G, [(math.cos(a) * q, y, Z0 + math.sin(a) * q) for q, y in ((3.95, 66.4), (3.85, 67.6), (3.25, 69.8), (2.05, 71.8), (0.85, 73.0))], 0.13, 4)
    k.turned(G, [(0.8, 72.8), (1.1, 73.3), (0.4, 74.0), (0.62, 74.7), (0.2, 75.3), (0.08, 76.4), (0.03, 79.4)], 8, (0, 0, Z0), angle=40)
    # ---- the way in from the avenue, on the west: a deep arch, a gallery between two turrets, the clock
    F = facing(-3.4, -40.0, 0, -1)                                                   # ( s runs north )
    W = 12.4
    b.flat(F, -W, W, 0, 23.4, [b.round(F, 0, 0.0, 5.2, 8.6, 0, 2.4, "glass", 1.3, 0.3, 14, 15, "grey", "grey", 0), [-10.2, -8.2, 13.0, 17.4], [8.2, 10.2, 13.0, 17.4], [-10.2, -8.2, 2.0, 6.4], [8.2, 10.2, 2.0, 6.4]], "grey", 0, 3.4)
    for s in (-3.6, -1.8, 0, 1.8, 3.6):
        k.box(m["teal"], (0.14, 13.4, 0.14), (s, 0, -2.3), F)
    for y in (4.0, 8.6):
        k.box(m["teal"], (10.4, 0.3, 0.2), (0, y, -2.3), F)
    for s in (-9.2, 9.2):
        for y in (13.0, 2.0):
            b.lights(F, s - 1.0, s + 1.0, y, y + 4.4, 3, "grey", 0.05, "flat", 0.26, (0.33, 0.66), False, False, 0.4)
    for e in (-1, 1):
        wall(k, S, facing(-3.4 + e * W, -39.0, e, 0), -1.2, 1.2, 0, 23.4, 0, 4)
        for j in range(10):
            for s in (6.7, 11.8):
                k.box(S, (1.1, 1.3, 0.2), (e * s, 0.2 + j * 2.32, 0.08), F)
    k.box(m["granite"], (9.0, 1.9, 0.3), (0, 17.4, 0.15), F)
    k.box(S, (9.8, 0.4, 0.5), (0, 19.3, 0.2), F)
    b.corbels(S, F, -W, W, 21.6, 1.3, 0.8, 1.0)
    for i in range(12):
        k.box(G, (0.5, 0.5, 0.12), (mix(-W + 1, W - 1, i / 11), 21.0, 0.05), F)
    b.balusters(F, -7.0, 7.0, 23.5, 0.95, 0.3, 0.45, "grey")
    k.poly(m["dim"], F(-7.2, 23.4, -2.6), F(7.2, 23.4, -2.6), F(7.2, 29.4, -2.6), F(-7.2, 29.4, -2.6))
    b.flat(F, -7.2, 7.2, 24.4, 29.2, [b.round(F, s, 24.4, 0.75, 27.2, 0, 0.5, None, 0.2, 0.08, 8, 7, "light", "light") for s in (-6.2, -4.5, -2.8, 2.8, 4.5, 6.2)], "light", 0, 2.4)
    ledge(k, S, F, -7.4, 7.4, 29.1, 0.4, 0, 0.6)
    for i in range(14):
        k.box(G, (0.7, 0.35, 0.12), (mix(-6.8, 6.8, i / 13), 29.55, 0.45), F)
    b.tent(R, -11.0, 4.2, -39.6, -31.0, 29.5, 33.6, "x", 0.0)
    k.box(S, (4.4, 8.6, 1.4), (0, 23.6, 0.1), F)
    for e in (-1, 1):
        b.pilaster(F, e * 1.9, 24.0, 31.6, 0.85, 0.5, "light", True)
    ledge(k, S, F, -2.6, 2.6, 31.9, 0.5, 0.4, 1.3)
    k.poly(S, F(-2.6, 32.4, 1.0), F(2.6, 32.4, 1.0), F(0, 34.0, 1.0))
    k.grid(S, [[F(-2.8, 32.3, d), F(0, 34.3, d), F(2.8, 32.3, d)] for d in (1.3, -0.6)], angle=20)
    b.clock(F, 0, 28.6, 1.85, 0.85)
    k.grid(G, [disc(F, q, 0.7, 0, 35.2, 14) for q in (0.55, 0.95)], True, 20)
    k.poly(m["granite"], *disc(F, 0.6, 0.66, 0, 35.2, 14))
    k.turned(G, [(0.6, 36.0), (0.7, 36.5), (0.2, 37.0), (0.05, 37.4)], 8, F(0, 0, 0.5), angle=40)
    for e in (-1, 1):
        lion(k, m["bronze"], tuple(F(e * 2.0, 33.4, 0.5)), 0 if e < 0 else math.pi, 1.7)
        # the turrets
        x, z = -3.4 + e * 9.6, -37.6
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            Q = facing(x + ax * 2.6, z + az * 2.6, ax, az)
            b.flat(Q, -2.6, 2.6, 23.4, 31.0, [b.round(Q, 0, 24.6, 1.15, 28.4, 0, 0.5, None, 0.3, 0.1, 8, 9, "grey", "grey")], "grey", 0, 2.4)
            ledge(k, S, Q, -2.9, 2.9, 30.8, 0.6, 0, 0.6)
            b.balusters(Q, -1.1, 1.1, 24.6, 0.8, 0.1, 0.4, "grey")
            k.poly(S, *[Q(2.0 * math.cos(math.pi * i / 8), 31.4 + 2.3 * math.sin(math.pi * i / 8), 0.3) for i in range(9)])
            k.poly(m["dark"], *disc(Q, 0.85, 0.35, 0, 32.4, 12))
            k.grid(T, [disc(Q, q, 0.4, 0, 32.4, 12) for q in (0.85, 1.15)], True, 20)
            for s in (-1.6, 1.6):
                k.box(G, (0.8, 0.35, 0.14), (s, 31.6, 0.45), Q)
        k.poly(m["dim"], (x - 2.5, 24.3, z - 2.5), (x + 2.5, 24.3, z - 2.5), (x + 2.5, 24.3, z + 2.5), (x - 2.5, 24.3, z + 2.5))
        k.poly(m["dim"], (x - 2.5, 30.8, z - 2.5), (x + 2.5, 30.8, z - 2.5), (x + 2.5, 30.8, z + 2.5), (x - 2.5, 30.8, z + 2.5))
        k.turned(m["lead"], [(3.2, 31.3), (3.1, 33.0), (2.5, 35.2), (1.5, 36.8), (1.0, 37.2)], 12, (x, 0, z), angle=40)
        for i in range(4):
            a = TAU * (i + 0.5) / 4
            k.box(S, (0.36, 3.2, 0.36), (x + math.cos(a) * 0.95, 37.2, z + math.sin(a) * 0.95))
        k.turned(S, [(1.3, 37.0), (1.5, 37.3), (1.0, 37.4)], 8, (x, 0, z), angle=30)
        k.turned(m["lead"], [(1.5, 40.3), (1.4, 40.7), (1.2, 41.6), (0.4, 42.6), (0.2, 43.4)], 8, (x, 0, z), angle=40)
        k.turned(G, [(0.2, 43.2), (0.5, 43.8), (0.15, 44.4), (0.32, 44.9), (0.06, 45.5), (0.02, 48.0)], 8, (x, 0, z), angle=40)
    # (Its south end, where the trains come in: the shed is a model of its own.)
    wall(k, P, facing(-47.0, 0, -1, 0), -38.5, 38.5, 0, 7.6, 0, 6)
    return b.node("antwerp-central", 16.0)


def train_shed():
    """Behind the hall: iron and glass, a hundred and seventy metres of it, over tracks above the street. x runs north."""
    b = Hall()
    k, m = b.k, b.m
    P = m["pink"]
    X0, X1, H = -87.0, 87.0, 36.0
    N = 18
    red, glass, metal = m["steel"], m["glass"], m["lead"]
    bay = (X1 - X0) / N
    prof = [(35.0, 21.5), (30.0, 26.2), (24.0, 30.4), (17.0, 34.2), (9.0, 37.4)]
    for e in (-1, 1):
        F = facing((X0 + X1) / 2, e * H, 0, e)
        L = (X1 - X0) / 2
        b.flat(F, -L, L, 0, 6.2, [b.round(F, -L + bay * (i + 0.5), 0.0, 2.6, 2.4, 0, 0.7, "dark", 0.5, 0.12, 8, 9, "pink", "grey") for i in range(N)], "pink", 0, 6.2)
        ledge(k, red, F, -L, L, 6.1, 0.8, 0, 0.9)
        k.box(red, (2 * L, 0.12, 0.12), (0, 7.8, 0.85), F)
        for i in range(N):
            s = -L + bay * (i + 0.5)
            r = bay / 2 - 0.55
            arc = lambda q, d, s=s, F=F: [F(s + q * math.cos(math.pi * j / 10), 15.6 + q * math.sin(math.pi * j / 10), d) for j in range(11)]  # noqa: E731
            k.poly(glass, F(s - r, 7.0, -0.3), F(s + r, 7.0, -0.3), F(s + r, 15.6, -0.3), F(s - r, 15.6, -0.3))
            k.poly(glass, *arc(r, -0.3))
            k.grid(red, [arc(r - 0.3, -0.3), arc(r - 0.3, 0.3), arc(r + 0.45, 0.3), arc(r + 0.6, -0.2)], angle=30)
            k.grid(m["umbra"], [arc(r + 0.35, 0.1), arc(r + 0.35, -7.0)], angle=40)
            for q in (-0.5, 0, 0.5):
                k.box(red, (0.2, 8.6 + r * math.sqrt(1 - q * q), 0.2), (s + q * r, 7.0, -0.2), F)
            for y in (9.8, 12.6, 15.4):
                k.box(red, (2 * r, 0.3 if y > 15 else 0.14, 0.24), (s, y, -0.2), F)
        for i in range(N + 1):
            s = min(L - 0.6, max(-L + 0.6, -L + bay * i))
            k.box(m["dim"], (1.0, 8.4, 0.3), (s, 7.0, 0.1), F)
            for j in range(3):
                k.box(m["light"], (1.04, 1.35, 0.34), (s, 8.4 + j * 2.8, 0.1), F)
            k.box(red, (0.4, 9.6, 0.5), (s, 6.6, 0.3), F)
        # the long glass slopes and the raised lantern roof along the top
        k.grid(glass, [[(mix(X0, X1, i / N), y, e * z) for i in range(N + 1)] for z, y in prof], angle=30)
        for i in range(2 * N + 1):
            x = mix(X0, X1, i / (2 * N))
            k.pipe(metal if i % 2 else red, [(x, y + 0.12, e * z) for z, y in prof], 0.16 if i % 2 else 0.24, 4, caps=False)
        for a in range(len(prof) - 1):
            for t in (0.0, 0.5):
                z, y = mix(prof[a][0], prof[a + 1][0], t), mix(prof[a][1], prof[a + 1][1], t)
                k.box(metal, (X1 - X0, 0.2, 0.2), ((X0 + X1) / 2, y + 0.04, e * z))
        k.box(red, (X1 - X0, 0.8, 0.4), ((X0 + X1) / 2, 21.2, e * 35.0))
        Q = facing((X0 + X1) / 2, e * 9.0, 0, e)
        k.poly(m["dark"], Q(-L, 37.2, -0.1), Q(L, 37.2, -0.1), Q(L, 39.6, -0.1), Q(-L, 39.6, -0.1))
        for i in range(2 * N + 1):
            k.box(red, (0.22, 2.4, 0.2), (mix(-L, L, i / (2 * N)), 37.2, 0.02), Q)
        k.box(red, (2 * L, 0.3, 0.6), (0, 39.4, 0.1), Q)
        k.poly(m["glass"], (X0, 39.7, e * 9.6), (X1, 39.7, e * 9.6), (X1, 43.0, 0), (X0, 43.0, 0))
    for i in range(N + 1):
        x = mix(X0, X1, i / N)
        k.pipe(red, [(x, 39.8, -9.6), (x, 43.1, 0), (x, 39.8, 9.6)], 0.2, 4, caps=False)
    for x, ax in ((X0, -1), (X1, 1)):                                                # its ends, a fan of glass
        F = facing(x, 0, ax, 0)
        ring = [(z, y) for z, y in prof] + [(9.0, 39.6), (0, 43.0)] + [(-9.0, 39.6)] + [(-z, y) for z, y in prof[::-1]]
        k.poly(glass, *[F(z, y, 0) for z, y in ring])
        k.poly(glass, F(-35, 7.5, 0), F(35, 7.5, 0), F(35, 21.5, 0), F(-35, 21.5, 0))
        k.pipe(red, [F(z, y, 0.15) for z, y in ring], 0.5, 4, caps=False)
        for i in range(-8, 9):
            z = i * 4.0
            top = next((mix(y0, y1, (abs(z) - z0) / (z1 - z0)) for (z0, y0), (z1, y1) in zip(prof, prof[1:]) if z1 <= abs(z) <= z0), 40.5)
            k.box(red, (0.3, top - 7.5, 0.3), (z, 7.5, 0.1), F)
        for y in (12, 17, 21.5, 26, 30.5, 35):
            half = 35 if y <= 21.5 else next(mix(z0, z1, (y - y0) / (y1 - y0)) for (z0, y0), (z1, y1) in zip(prof, prof[1:]) if y0 <= y <= y1)
            k.box(red, (2 * half, 0.24, 0.26), (0, y, 0.1), F)
        wall(k, P, F, -H, H, 0, 7.6, 0, 6)
    k.poly(m["dim"], (X0, 7.4, -H), (X1, 7.4, -H), (X1, 7.4, H), (X0, 7.4, H))
    return b.node("antwerp-train-shed", 90.0)


BUILD = {"antwerp-train-shed": train_shed, "antwerp-central": station, "het-steen": steen, "antwerp-cathedral": cathedral, "antwerp-town-hall": town_hall, "grote-markt-antwerp": guilds, "brabo": brabo}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1521)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
