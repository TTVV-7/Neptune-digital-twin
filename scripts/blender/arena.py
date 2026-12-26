"""Rogers Arena for City Drive: a great pale lid over a drum of dark glass and louvres, between the two viaducts; the grey offices along Griffiths
Way with their bright blue tower, the tall grey block by the other viaduct, blue awnings along the south walk.
  python arena.py OUT rogers-arena [preview]    ( x 127.2 degrees from north, z to the south-west; y 0 is 3.8 m over the sea )
The lid's curve is fitted to the public lidar and to OpenStreetMap's outline; its look is from photos looked at only. Banners are left plain."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, sheet  # noqa: E402
from hatley import Skin, solid  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT = -2.5
MID, LONG, WIDE, TILT, SQUARE = (-3.94, -6.07), 63.6, 48.4, -0.435, 2.583
LID = ((0.0, 38.55), (0.13, 38.5), (0.25, 38.35), (0.4, 37.75), (0.5, 36.9), (0.6, 35.6), (0.7, 33.75), (0.8, 31.3), (0.88, 29.2), (0.95, 27.3), (1.0, 26.2))
GREY = 0xb6b4ae


def tiles(name, tone, w, h, streak=0.07):
    """Panels w by h to the tile, a joint round each, no two quite one shade."""
    rnd = np.random.default_rng(len(name) + w)
    M = 512
    y, x = np.mgrid[0:M, 0:M]
    t = rnd.uniform(0.95, 1.05, (h, w))[y * h // M, x * w // M] * (1 + 0.02 * noise((M, M), 3, 3, rnd) - streak * np.clip(noise((M, M), 160, 9, rnd), 0, 1))
    t[(x * w % M < 3 * w) | (y * h % M < 3 * h)] *= 0.72
    return picture(name, np.clip(rgb(tone) * t[..., None], 0, 1), 0.7)


def ribs():
    """Grey cladding ribbed along its length."""
    rnd = np.random.default_rng(9)
    M = 256
    y, x = np.mgrid[0:M, 0:M]
    t = 0.92 + 0.13 * np.sin(y / M * 2 * math.pi * 16) + 0.04 * noise((M, M), 40, 60, rnd)
    t[x % 128 < 2] *= 0.75
    return picture("ra_ribs", np.clip(rgb(0x93959a) * t[..., None], 0, 1), 0.55)


def lights():
    """Left: a wall of dark glass, three sheets by eight. Top right: a pair of office windows. Bottom right: a shop's front."""
    N = 512
    rnd = np.random.default_rng(10)
    c = np.zeros((N, 2 * N, 3))

    def one(x0, x1, y0, y1, nx, ny, top, low, bar_):
        a = c[y0:y1, x0:x1]
        H, W = a.shape[:2]
        y, x = np.mgrid[0:H, 0:W]
        g = rgb(top) + (rgb(low) - rgb(top)) * np.clip(y / H, 0, 1)[..., None]
        g = g * (rnd.uniform(0.75, 1.2, (ny, nx))[y * ny // H, x * nx // W] * (1 + 0.14 * noise((H, W), 50, 50, rnd)))[..., None]
        g[(x * nx % W < 7 * nx) | (y * ny % H < 7 * ny) | (x > W - 8) | (y > H - 8)] = rgb(bar_)
        g[:12] *= 0.5
        a[:] = g

    one(0, N, 0, N, 3, 8, 0x4e5d68, 0x20272d, 0x1b1e20)
    one(N, 2 * N, 0, N // 2, 2, 1, 0x6f8c98, 0x2c3a42, 0x3a3d3f)
    one(N, 2 * N, N // 2, N, 4, 5, 0x2b2f33, 0x3f4a4c, 0x121314)
    return picture("ra_lights", np.clip(c, 0, 1), 0.2)


def membrane():
    """The lid: pale, a little blue, seams every couple of metres, rain-washed."""
    rnd = np.random.default_rng(11)
    M = 512
    y, x = np.mgrid[0:M, 0:M]
    t = 1 + 0.035 * noise((M, M), 90, 90, rnd) + 0.02 * noise((M, M), 60, 4, rnd)
    t[x % 64 < 2] *= 0.93
    return picture("ra_lid", np.clip(rgb(0xd3dedf) * t[..., None], 0, 1), 0.55)


def rim(i, n, q=1.0, out=0.0):
    a = 2 * math.pi * i / n
    c, s = math.cos(a), math.sin(a)
    r = 1 / (abs(c / LONG) ** SQUARE + abs(s / WIDE) ** SQUARE) ** (1 / SQUARE) * q + out
    u, v = c * r, s * r
    return (MID[0] + u * math.cos(TILT) - v * math.sin(TILT), MID[1] + u * math.sin(TILT) + v * math.cos(TILT))


def build(name):
    k = Painted()
    rnd = np.random.default_rng(4)
    wall, rib, blue, deep = Skin(tiles("ra_tiles", GREY, 4, 8), 8.0), Skin(ribs(), 4.0), Skin(tiles("ra_blue", 0x1482d8, 4, 5, 0.02), 9.0), Skin(tiles("ra_deep", 0x1665bd, 4, 5, 0.02), 9.0)
    pane, lid = Skin(lights(), 1.0), Skin(membrane(), 18.0)
    top = Skin(picture("ra_gravel", np.clip(rgb(0x8f8b83) * (1 + 0.09 * noise((128, 128), 6, 6, rnd))[..., None], 0, 1), 0.95), 9.0)
    dark, trim, red = mat("ra_pier", 0x4b4d50, 0.7), mat("ra_trim", 0xd2d3d1, 0.5), mat("ra_red", 0xd8202c, 0.45)
    navy, white, green, steel = mat("ra_navy", 0x27407e, 0.7), mat("ra_white", 0xf0f0ec, 0.7), mat("ra_green", 0x1f8a55, 0.7), mat("ra_steel", 0xa8abad, 0.4, 0.4)

    def flat(skin, F, s0, s1, y0, y1, d=0.0):
        skin.poly(F(s1, y0, d), F(s0, y0, d), F(s0, y1, d), F(s1, y1, d))

    def tall(F, s0, s1, y0, y1, d=0.04):
        sheet(pane, F, s0, s1, y0, y1, d, 0.002, 0.498, 0.002, 0.998)

    def pair(F, s, y, w=3.4, h=2.1):
        sheet(pane, F, s - w / 2, s + w / 2, y, y + h, 0.04, 0.502, 0.998, 0.504, 0.996)
        bar(wall, F, s - w / 2 - 0.1, s + w / 2 + 0.1, y - 0.18, y, 0, 0.12, False)

    def shop(F, s, w, y1):
        sheet(pane, F, s - w / 2, s + w / 2, FOOT + 2.0, y1, 0.04, 0.502, 0.998, 0.004, 0.496)
        bar(wall, F, s - w / 2 - 0.35, s - w / 2, FOOT, y1 + 0.35, 0, 0.3, False)
        bar(wall, F, s + w / 2, s + w / 2 + 0.35, FOOT, y1 + 0.35, 0, 0.3, False)
        bar(wall, F, s - w / 2, s + w / 2, y1, y1 + 0.35, 0, 0.3)

    def banner(F, s, y0, y1, w=1.5):
        """Cloth on two arms, square to the wall."""
        for m, a, b in ((navy, y0 + 1.3, y1 - 0.5), (green, y0, y0 + 1.3), (white, y1 - 0.5, y1)):
            k.box(m, (0.1, b - a, w), (s, a, 0.55 + w / 2), F)
        for y in (y0, y1):
            k.box(steel, (0.08, 0.08, w + 0.6), (s, y, 0.3 + w / 2), F)

    def crown(ring, y, high=0.7, skin=None):
        """A roof with a kerb round it. The ring runs with its outside on the left."""
        for a, b in zip(ring, ring[1:] + ring[:1]):
            F = edge(a, b)
            h = F.long / 2
            bar(skin or rib, F, -h, h, y - 0.02, y + high, -0.35, 0.06, False)
        top.poly(*[(x, y, z) for x, z in reversed(ring)])

    # ---- The lid, in one skin, its seams running down it, and the plant along its ridge.
    n = 108
    pts, at, faces = [], [], []
    for q, y in LID:
        q = max(q, 0.02)
        for i in range(n + 1):
            x, z = rim(i, n, q)
            pts.append((x, y, z))
            u, v = (x - MID[0]) * math.cos(TILT) + (z - MID[1]) * math.sin(TILT), -(x - MID[0]) * math.sin(TILT) + (z - MID[1]) * math.cos(TILT)
            at.append((u / 18, v / 18))
    for j in range(len(LID) - 1):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    cover = solid("ra-lid", pts, faces, lid.m, lambda _: np.array(at), 60)
    ridge = lambda u, v: (MID[0] + u * math.cos(TILT) - v * math.sin(TILT), MID[1] + u * math.sin(TILT) + v * math.cos(TILT))  # noqa: E731
    box = [ridge(-14, -5.5), ridge(14, -5.5), ridge(14, 5.5), ridge(-14, 5.5)]
    for a, b in zip(box, box[1:] + box[:1]):
        F = edge(a, b)
        flat(rib, F, -F.long / 2, F.long / 2, 37.6, 41.2)
        if F.long > 20:
            for i in range(14):
                s = -13 + 2 * i
                k.poly(dark, F(s - 0.95, 41.3, 0.05), F(s + 0.95, 41.3, 0.05), F(s + 0.95, 40.0, 1.9), F(s - 0.95, 40.0, 1.9))
                k.poly(dark, F(s - 0.95, 40.0, 1.9), F(s + 0.95, 40.0, 1.9), F(s + 0.95, 41.3, 0.05), F(s - 0.95, 41.3, 0.05))
    top.poly(*[(x, 41.2, z) for x, z in reversed(box)])

    # ---- The drum: two storeys of glass, a band of louvres, piers standing clear of it.
    for i in range(n):
        a, b = rim(i, n, 1.0, -0.7), rim(i + 1, n, 1.0, -0.7)
        F = edge(a, b)
        h = F.long / 2 + 0.01
        flat(wall, F, -h, h, FOOT, 5.0)
        for y0, y1 in ((5.0, 12.6), (13.4, 19.8)):
            tall(F, -h, h, y0, y1, 0.0)
        flat(rib, F, -h, h, 12.6, 13.4, 0.05)
        flat(rib, F, -h, h, 19.8, 25.4, 0.35)
        rib.poly(F(-h, 19.8, 0.35), F(h, 19.8, 0.35), F(h, 19.8, 0), F(-h, 19.8, 0))
        k.box(trim, (2 * h, 0.8, 1.3), (0, 25.4, 0.3), F)
        if i % 3 == 0:
            k.box(dark, (0.95, 28.6, 1.5), (h, FOOT, 0.9), F)
        # Blue awnings on the walk by the south viaduct.
        if a[1] > 14 and -36 < a[0] < 30:
            s0, s1 = -h + 0.12, h - 0.12
            for turn in (1, -1):
                blue.poly(*[(F(s0, 14.2, 4.6), F(s1, 14.2, 4.6), F(s1, 18.0, 0.9), F(s0, 18.0, 0.9)), (F(s0, 18.0, 0.9), F(s1, 18.0, 0.9), F(s1, 14.2, 4.6), F(s0, 14.2, 4.6))][turn < 0])
        elif a[1] > 0 and 30 <= a[0] < 47 and i % 3 != 1:
            deep.poly(F(h - 0.5, 8.5, 0.6), F(-h + 0.5, 8.5, 0.6), F(-h + 0.5, 19.0, 0.6), F(h - 0.5, 19.0, 0.6))

    # ---- The offices on the street.
    NEAR, FAR, SIDE = (83.0, -2.8), (42.8, -57.7), (56.8, 14.4)
    F = edge(FAR, NEAR)
    h = F.long / 2
    S = lambda s: h - s  # noqa: E731 ( metres from the near corner )
    flat(wall, F, -h, h, FOOT, 20.6)
    flat(rib, F, -h, h, 20.6, 25.0, -0.35)
    bar(wall, F, -h, h, 20.3, 20.7, -0.4, 0.1, False)
    for s in (9.2, 16.2):
        shop(F, S(s), 5.2, 6.4)
        for q in (-1.9, 1.9):
            pair(F, S(s + q), 8.4, 2.7)
            sheet(pane, F, S(s + q) - 1.1, S(s + q) + 1.1, 21.4, 23.6, -0.31, 0.502, 0.998, 0.504, 0.996)
        k.box(dark, (1.3, 9.5, 0.12), (S(s), 9.6, 0.7), F)
    for s in (35.4, 43.6, 51.8, 60.0):
        shop(F, S(s), 5.6, 6.6)
        for q in (-1.95, 1.95):
            for y in (8.4, 12.8):
                pair(F, S(s + q), y, 2.7)
            sheet(pane, F, S(s + q) - 1.1, S(s + q) + 1.1, 21.4, 23.6, -0.31, 0.502, 0.998, 0.504, 0.996)
        banner(F, S(s + 4.1), 8.6, 18.6)
    # ( The slanting eaves of its top floor, one to a bay. )
    for s0, s1 in ((0.3, 6.6), (6.6, 13.2), (13.2, 19.9), (31.0, 39.5), (39.5, 47.7), (47.7, 55.9), (55.9, 64.1)):
        a, b = S(s0), S(s1)
        k.poly(trim, F(a, 25.0, 0.0), F(b, 25.0, 0.0), F(b, 23.6, -0.3), F(a, 25.0, -0.3))
        rib.poly(F(a, 25.0, 0.0), F(b, 25.0, 0.0), F(b, 23.4, 0.0))
        k.box(trim, (0.22, 4.5, 0.4), (b, 20.6, -0.1), F)
    # Its near corner, cut away for a strip of dark glass, both ways.
    tall(F, S(5.0), S(0.5), 4.6, 20.0)
    G = edge(NEAR, SIDE)
    g = G.long / 2
    flat(wall, G, -g, g, FOOT, 21.6)
    flat(rib, G, -g, g, 21.6, 25.0, -0.02)
    tall(G, -g + 0.5, -g + 4.6, 4.6, 20.0)
    for i in range(3):
        s = -g + 9.4 + 7.4 * i
        for y in (3.6, 8.2, 12.8):
            pair(G, s, y, 3.2)
        sheet(pane, G, s - 1.6, s + 1.6, 22.0, 24.2, 0.03, 0.502, 0.998, 0.504, 0.996)
        banner(G, s + 3.2, 8.0, 18.8, 1.7)
    J = edge((36.2, -53.7), FAR)
    flat(wall, J, -J.long / 2, J.long / 2, FOOT, 25.0)
    crown([FAR, NEAR, SIDE, (47.0, 6.0), (36.0, -44.0)], 25.0)
    # The higher block at its corner, chimneys on it, and the screen beside.
    ring = [(52.0, -1.5), (70.6, -1.5), (73.5, 3.6), SIDE, (50.0, 14.0)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        E_ = edge(a, b)
        flat(rib, E_, -E_.long / 2, E_.long / 2, 24.9, 29.2, 0.02)
    crown(ring, 29.2, 0.4)
    for x, z in ((62.0, 5.6), (63.2, 5.0)):
        k.pipe(steel, [(x, 29.2, z), (x, 34.0, z)], 0.5, 10)
    k.box(steel, (4.0, 1.6, 2.6), (59.0, 29.2, 7.5))
    for a, b in (((61.5, -9.5), (72.0, -9.5)), ((72.0, -9.5), (77.0, -5.2)), ((77.0, -5.2), (68.0, -3.5))):
        E_ = edge(a, b)
        bar(rib, E_, -E_.long / 2, E_.long / 2, 25.6, 29.0, -0.3, 0.0)
    # The blue tower, with its name, and the blue stripe under it down to the street.
    P = lambda s, d: F(S(s), 0, d)[::2]  # noqa: E731
    ring = [P(36.2, 0.7), P(14.0, 0.7), P(14.0, -14.0), P(36.2, -14.0)]
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        E_ = edge(a, b)
        flat(rib if i else blue, E_, -E_.long / 2, E_.long / 2, 24.6, 35.0)
    crown(ring, 35.0, 0.45, blue)
    blue.poly(F(S(36.2), 24.6, 0.7), F(S(14.0), 24.6, 0.7), F(S(14.0), 24.6, -0.4), F(S(36.2), 24.6, -0.4))
    bar(blue, F, S(30.6), S(20.4), FOOT, 24.7, 0.0, 0.7, False)
    flat(deep, F, S(29.6), S(21.4), 25.6, 35.0, 0.74)
    k.box(white, (5.6, 13.0, 0.1), (S(25.5), 7.6, 1.0), F)
    k.box(navy, (4.2, 1.2, 0.04), (S(25.5), 17.6, 1.07), F)
    k.box(steel, (4.0, 1.4, 2.4), tuple(np.array([P(25, -7)[0], 35.0, P(25, -7)[1]])))
    k.box(steel, (2.4, 1.2, 2.4), tuple(np.array([P(19, -9)[0], 35.0, P(19, -9)[1]])))
    for text, y in (("ROGERS", 30.6), ("ARENA", 28.0)):
        letters(k, red, text, 2.35, lambda u, v, w, y=y: F(S(25.1) - u, y + v, 0.76 + w))

    # ---- The tall grey block by the north viaduct.
    ring = [(-62.5, -28.5), (-57.8, -47.7), (-49.7, -60.7), (-41.1, -51.9), (-25.6, -60.2), (-1.5, -60.6), (-2.5, -56.0), (-52.0, -29.0)]
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        E_ = edge(a, b)
        e = E_.long / 2
        flat(wall, E_, -e, e, FOOT, 26.6)
        flat(rib, E_, -e, e, 26.6, 35.2, -0.05)
        bar(wall, E_, -e, e, 26.4, 26.8, -0.1, 0.12, False)
        for j in range(int(E_.long // 8) + 1):
            s = -e + 0.2 + j * (2 * e - 0.4) / max(1, int(E_.long // 8))
            if i < 5:
                k.box(trim, (0.24, 8.6, 0.24), (s, 26.6, 0.06), E_)
        if i < 5 and E_.long > 10:
            for j in range(int((E_.long - 3) // 6)):
                s = -e + 4 + j * 6.0
                for y in (4.0, 9.0, 17.2, 21.4):
                    if (j + int(y)) % 3:
                        pair(E_, s, y, 2.6, 1.7)
    crown(ring, 35.2, 0.4)
    E_ = edge(ring[4], ring[5])
    for text, m, y in (("ROGERS", red, 23.6), ("ARENA", white, 20.9)):
        letters(k, m, text, 2.5, lambda u, v, w, y=y: E_(-E_.long / 2 + 7.2 - u, y + v, 0.06 + w))
    k.box(navy, (7.0, 7.0, 0.12), (E_.long / 2 - 5.4, 17.6, 0.08), E_)
    k.box(white, (7.0, 0.8, 0.12), (E_.long / 2 - 5.4, 18.6, 0.12), E_)
    k.box(steel, (6.0, 2.0, 3.0), (-46.0, 35.2, -46.0))
    k.box(steel, (3.0, 1.4, 3.0), (-34.0, 35.2, -50.0))
    for x, z in ((-22.0, -57.0), (-18.5, -57.6), (-15.0, -58.0)):
        k.pipe(steel, [(x, 35.2, z), (x, 36.6, z)], 0.1, 6)
        k.turned(white, [(0.0, 0.0), (0.7, 0.12), (1.25, 0.5)], 12, (x, 36.6, z))
        k.turned(white, [(1.25, 0.5), (0.7, 0.10), (0.0, -0.03)], 12, (x, 36.6, z))

    # ---- What fills in at its west end, under the lid, and by the tower.
    for ring, y in (([(-75.0, 13.0), (-62.7, -28.4), (-54.0, -28.0), (-52.0, 13.0)], 14.6), ([(-37.6, 44.0), (-26.0, 47.0), (-26.4, 53.8), (-37.6, 57.3)], 30.0)):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            E_ = edge(a, b)
            e = E_.long / 2
            flat(wall, E_, -e, e, FOOT, y - 4.0)
            flat(rib, E_, -e, e, y - 4.0, y)
            for j in range(int(E_.long // 7)):
                shop(E_, -e + 3.6 + 7 * j, 4.6, 4.6)
        crown(ring, y)

    o = join([cover] + [skin.solid("ra" + str(i)) for i, skin in enumerate((wall, rib, blue, deep, pane, top))] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8.0, 0.55, 12, False)
    return o


def letters(k, m, text, tall, to):
    """Raised letters, centred: to( across to the right, up, out ) sets each point."""
    c = bpy.data.curves.new(text, "FONT")
    c.body, c.size, c.extrude, c.align_x, c.resolution_u = text, tall / 0.7, 0.12, "CENTER", 2
    c.offset = 0.03
    o = bpy.data.objects.new(text, c)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    k.add(m, [to(v.co.x, v.co.y, v.co.z) for v in me.vertices], [tuple(p.vertices) for p in me.polygons], 20)
    bpy.data.objects.remove(o)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (5, 14, 0), 130, ((62, 24), (120, 20)), 900)
