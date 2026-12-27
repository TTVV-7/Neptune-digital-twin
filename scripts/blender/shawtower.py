"""The Shaw Tower ( 2004 ) on Coal Harbour for City Drive: a tall pale-blue glass tower, offices in broad silver bands under homes in thin ones, balconies
stacked in its folds, a wide louvred brim leaning out over the harbour side and a glass box on top.
  python shawtower.py OUT id [preview]    ( x 44.5 degrees from north: the harbour z minus )
Its plan and heights are off the open map and the public lidar; its look is from photos looked at only. The sign on its crown is left off."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, beam, clump, curtain, edge, gravel, leaves, lid, noise, np, out, parapet, picture, plain, right, rgb, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

OFFICE, HOME, LOUVRE = 3.9, 2.95, 66.3
HOMES = LOUVRE + 3.9
ROOF = HOMES + 23 * HOME            # ( 138 )
TOWER = [(-13, -2), (-9.5, -2.1), (-9.4, -3.6), (19.9, -4.1), (26, -4.4), (26.2, 2.1), (30.4, 6.2), (23, 13.6), (2.1, 32.1), (-8.3, 22), (-12.2, 23.7), (-16.5, 14.1), (-13, 12.6)]
CROWN = [(24.5, 2.6), (17.8, 2.4), (18, -0.2), (-9, -0.1), (-9, 2.4), (-10.3, 2.5), (-10.6, 11.2), (-6.4, 20.9), (-0.2, 27), (1.6, 25.3), (3, 26.8), (21.5, 9), (20, 7.4)]
WING = [(-14.5, 24.8), (-5.9, 44.5), (29.8, 29.6), (23, 13.6)]


def storeys(name, glass, foot, band, deep, seed, floors=4, bays=8, thin=0xb4c3cb, px=112, wide=56, sill=False):
    """Rows of panes under a pale band: `deep` of the storey is band. `sill` splits the band with two dark joints."""
    H, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    own = rnd.uniform(0.82, 1.2, (floors, bays))[row, col]
    c = (rgb(glass) + (rgb(foot) - rgb(glass)) * np.clip((fy - deep) / (1 - deep), 0, 1)[..., None]) * (own * (1 + 0.12 * noise((H, W), 50, 90, rnd)))[..., None]
    blind = ((rnd.random((floors, bays)) < 0.16)[row, col]) & (fy < deep + (1 - deep) * rnd.uniform(0.3, 1.0, (floors, bays))[row, col])
    c[blind] = rgb(0xbccad0)
    c[(fx < 0.035) | (fx > 0.965)] = rgb(thin)
    on = fy < deep
    c[on] = (rgb(band) * (0.97 + 0.06 * noise((H, W), 80, 40, rnd))[..., None])[on]
    if sill:
        c[on & ((np.abs(fy - deep * 0.36) < 0.009) | (np.abs(fy - deep * 0.68) < 0.009))] = rgb(0x7d868b)
        c[on & ((fx < 0.012) | (fx > 0.988)) & (col % 2 == 0)] = rgb(0x8d969b)
    c[(fy > deep) & (fy < deep + 0.018)] = rgb(0x5d6b75)
    return picture(name, np.clip(c, 0, 1), 0.2)


def build(name):
    rnd = np.random.default_rng(4)
    homes = Skin(storeys("shw_homes", 0x8fb4d2, 0x6b93b8, 0xd3dcdf, 0.24, 5), 1.0)
    office = Skin(storeys("shw_office", 0x5a7287, 0x3f5568, 0xb9bfc1, 0.46, 6, thin=0x9aa5ab, sill=True), 1.0)
    brown = Skin(curtain("shw_louvre", 0x54514c, 0x3d3b38, 0x8e9698, 1, 8, bar_=0.05, blinds=0, vary=0.1, seed=7), 1.0)
    box = Skin(curtain("shw_box", 0xbcd2d8, 0x9dbcc8, 0xdde5e6, 4, 6, bar_=0.045, blinds=0.1, vary=0.12, seed=8), 1.0)
    stone = Skin(storeys("shw_foot", 0x4c5a63, 0x35424b, 0xa9a79f, 0.44, 9, 4, 6, 0xa19f97), 1.0)
    white, soffit, top = Even(plain("shw_white", 0xd6d8d2, 0.6), 4.0), Even(plain("shw_soffit", 0x9a9c98, 0.8), 4.0), Even(gravel("shw_roof"), 8.0)
    rail, green = Even(plain("shw_rail", 0xa5c0cf, 0.2), 4.0), Skin(leaves("shw_leaves", 0x4c6a34), 2.0)

    def block(ring, y0, y1, skin=office, storey=OFFICE, bay=8 * 1.5):
        n = round((y1 - y0) / storey)
        wrap(skin, ring, ring, y0, y1, bay, 4 * (y1 - y0) / n)

    tower = right(TOWER)
    block(tower, 0, LOUVRE)
    wrap(brown, tower, tower, LOUVRE, HOMES, 12, HOMES - LOUVRE)
    block(tower, HOMES, ROOF, homes, HOME)
    parapet(white, top, tower, ROOF, 0.9, 0.3)
    crown = right(CROWN)
    wrap(box, crown, crown, ROOF, 147.6, 9, 9.7)
    parapet(white, top, crown, 147.6, 0.4, 0.3)
    for ring in (tower,):
        slab(white, out(ring, 0.1), HOMES - 0.25, HOMES + 0.15)
    # Balconies: two stacks on the harbour side, one in the fold of the south-west side and one down the south-east.
    def balcony(a, b, deep, floors=range(23), sharp=False):
        F = edge(a, b)
        h = F.long / 2
        for k in floors:
            y = HOMES + k * HOME
            p = [F(-h, 0, -0.05), F(h, 0, -0.05), F(h, 0, deep * (0.25 if sharp else 1)), F(-h, 0, deep)]
            ring = right([(q[0], q[2]) for q in p])
            slab(white, ring, y - 0.14, y + 0.14)
            s1, d1 = h - 0.05, deep * (0.25 if sharp else 1) - 0.06
            for u, v in (((-h + 0.05, deep - 0.06), (s1, d1)), ((-h + 0.05, 0), (-h + 0.05, deep - 0.06)), ((s1, d1), (s1, 0))):
                q = [F(u[0], y + 0.14, u[1]), F(v[0], y + 0.14, v[1]), F(v[0], y + 1.15, v[1]), F(u[0], y + 1.15, u[1])]
                rail.poly(*q)
                g = 0.04 if u[1] == v[1] or abs(u[0] - v[0]) > 1 else 0
                o_ = [F(w[0] - (0 if g else 0.04 * np.sign(u[0])), y + e, w[1] - g) for w, e in ((u, 0.14), (v, 0.14), (v, 1.15), (u, 1.15))]
                rail.poly(*o_[::-1])

    def way(p, q):                                              # ( the outside must be on the wall's own side )
        cx, cz = 6.0, 10.0
        F = edge(p, q)
        a, b = F(0, 0, 1), F(0, 0, 0)
        return (p, q) if (a[0] - b[0]) * (b[0] - cx) + (a[2] - b[2]) * (b[2] - cz) > 0 else (q, p)
    balcony(*way((-6.0, -3.66), (-1.8, -3.73)), 1.7)
    balcony(*way((10.5, -3.94), (16.5, -4.04)), 1.7)
    balcony(*way((-13, 8.2), (-13, 12.5)), 2.6)
    balcony(*way((20.5, 15.8), (14.5, 21.1)), 1.7)
    # The wing and the steps down to the harbour.
    wing = right(WING)
    block(wing, 0, 65.5)
    parapet(white, top, wing, 65.5, 0.8, 0.3)
    for ring, high in (([(19.9, -3), (19.4, -11.4), (-9.6, -10.9), (-9.5, -3)], 40.0), ([(15.8, -10), (15.8, -19.7), (-9.8, -19.6), (-9.7, -10)], 29.0)):
        r = right(ring)
        block(r, 0, high)
        parapet(white, top, r, high, 0.9, 0.3)
    foot = right([(12.2, -26.9), (-33.1, -26.3), (-16.9, 14.3), (-12, 12), (-8, -8), (15.9, -12), (16.0, -19.9), (12.3, -20)])
    wrap(stone, foot, foot, -3, 16.6, 13.5, 16.6 + 3, v=None)
    parapet(white, top, foot, 16.6, 0.9, 0.4)
    slab(white, out(foot, 0.25), 11.6, 12.0)
    for i in range(3):
        a, b = ((-31.6, -24.8), (10.6, -25.4), (-16.2, 11.4), (0, 0))[i:i + 2] if i < 1 else (((-31.4, -24.6), (-17, 11.0)) if i == 1 else ((-12, -21.4), (10, -21.6)))
        m = int(np.hypot(b[0] - a[0], b[1] - a[1]) / 2.2)
        for j in range(m):
            t = (j + rnd.uniform(0.1, 0.9)) / m
            clump(green, rnd, a[0] + (b[0] - a[0]) * t, 17.2, a[1] + (b[1] - a[1]) * t, rnd.uniform(0.7, 1.3), 1.0, 6, 3)

    def brim(a, b, y, deep, rise, louvres=True, back=1.2, tips=1.5):
        """A leaning brim along a wall: a pale frame with louvres across, or a solid plate."""
        F = edge(*way(a, b))
        h = F.long / 2
        A, B, C, D = F(-h, y, -back), F(h, y, -back), F(h + tips, y + rise, deep), F(-h - tips, y + rise, deep)
        for p, q in ((A, B), (B, C), (C, D), (D, A)):
            beam(white, p, q, 0.45, 0.6)
        if louvres:
            n = int(deep / 0.55)
            for i in range(1, n):
                t = i / n
                p, q = ([A[k] + (D[k] - A[k]) * t for k in range(3)], [B[k] + (C[k] - B[k]) * t for k in range(3)])
                beam(soffit, p, q, 0.12, 0.3)
            m = max(2, int(F.long / 4.5))
            for i in range(1, m):
                t = i / m
                beam(white, [A[k] + (B[k] - A[k]) * t for k in range(3)], [D[k] + (C[k] - D[k]) * t for k in range(3)], 0.3, 0.45)
        else:
            up = [(p[0], p[1] + 0.2, p[2]) for p in (A, B, C, D)]
            for skin, q in ((white, up), (white, up[::-1]), (soffit, (A, B, C, D)), (soffit, (D, C, B, A))):
                skin.poly(*q)
    brim((-9.4, -3.6), (26, -4.4), ROOF + 0.9, 5.2, 2.2)
    brim((-16.5, 14.1), (-12.2, 23.7), ROOF + 0.9, 2.6, 0.9, False, 3.0, 1.4)
    brim((-14.5, 24.8), (-5.9, 44.5), 67.4, 2.2, 0.8, True, 3.0, 0.8)
    for x, z in ((-13.2, 25.6), (-9.4, 34.2), (-5.4, 43.0)):
        beam(white, (x, 65.5, z), (x, 67.4, z), 0.3)
    o = join([s.solid("shw" + str(i)) for i, s in enumerate((homes, office, brown, box, stone, white, soffit, top, rail, green))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (4, 72, 6), 215, ((262, -6), (180, -2), (30, 6), (225, 30)), 1100)
        look(sys.argv[3] + "-low", (0, 128, 4), 75, ((262, -10), (180, 10)), 900)
