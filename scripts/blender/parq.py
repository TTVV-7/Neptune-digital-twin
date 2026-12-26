"""The Parq ( 2017, ACDF and Architecture49 ) beside the stadium for City Drive: a slab of copper glass over a corner cut open on white pillars, a pale
hotel with round corners that steps up to a drum by the water side, a garden between them on the roof of the hall, and white ribbons folding down
to the pavement.
  python parq.py OUT id [preview]    ( x 44.9 degrees from north: Smithe Street z minus, Pacific Boulevard z plus, the stadium x plus )
Its plan and heights are off the public lidar and OpenStreetMap; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Skin, bar, beam, clump, curtain, edge, gravel, leaves, lid, noise, np, out, parapet, picture, plain, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

HALL = right([(-29.3, 28.2), (-29.3, -105.4), (-6.6, -107.1), (0.4, -107.5), (10.5, -105.4), (25.1, -102.4), (26.3, -100.8), (23.0, -85.0), (20.5, -63.1), (20.7, -38.5), (14.9, -37.6), (14.8, -29.6), (27.5, 1.7), (29.8, 10.2), (37.9, 20.4), (21.9, 29.6), (-18.8, 30.4)])
COPPER = right([(-29.5, -105.4), (-13.8, -106.5), (-11.2, -104.6), (-10.9, -43.1), (-12.2, -41.4), (-25.4, -37.4), (-27.4, -38.2), (-29.5, -40.2)])
ROOF, FLOOR = 29.0, 3.4


def copper():
    """Bronze and plum glass in narrow upright sheets, no two rows alike, a few let clear."""
    rnd = np.random.default_rng(17)
    H, W, rows, cols = 768, 768, 8, 24
    y, x = np.mgrid[0:H, 0:W]
    r, c = y * rows // H, x * cols // W
    tones = np.stack([rgb(t) for t in (0x6b4a4c, 0x60444a, 0x74504e, 0x5a4148, 0x674650, 0x7a5653)])
    pick = tones[rnd.integers(0, len(tones), (rows, cols))][r, c]
    fy = (y * rows / H) % 1
    a = pick * (1.08 - 0.28 * fy + 0.12 * noise((H, W), 120, 60, rnd))[..., None]
    clear = (rnd.random((rows, cols)) < 0.035)[r, c] & (fy > 0.1) & (fy < 0.8)
    a[clear] = rgb(0xb7a08d) * 0.95
    a[(x * cols % W < cols * 1.6)] *= 0.86
    a[fy < 0.03] = rgb(0x3a2829)
    return picture("prq_copper", np.clip(a, 0, 1), 0.14)


def rounded(ring, r, n=5):
    """A plan with its corners rounded; `r` a radius for each."""
    ring, got = right(ring), []
    for i, d in zip(range(len(ring)), r):
        a, b, c = (np.array(ring[(i + j) % len(ring)], float) for j in (-1, 0, 1))
        if not d:
            got.append(tuple(b))
            continue
        p, q = b + (a - b) / np.linalg.norm(a - b) * d, b + (c - b) / np.linalg.norm(c - b) * d
        got += [tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q) for t in np.linspace(0, 1, n)]
    return got


def build(name):
    rnd = np.random.default_rng(3)
    red = Skin(copper(), 1.0)
    pale = Skin(curtain("prq_pale", 0xb4c6cc, 0x8ea5ae, 0xc9d3d6, 4, 6, bar_=0.035, blinds=0.28, blind=0xd3dcdc, vary=0.07, band=0x97a9b2, deep=0.10, seed=61, gleam=0.4), 1.0)
    dark = Skin(curtain("prq_dark", 0x5a6c75, 0x242d33, 0x8d989c, 2, 6, bar_=0.045, blinds=0.05, lamps=0.10, vary=0.18, band=0x9aa5a8, deep=0.10, seed=62), 1.0)
    shop = Skin(curtain("prq_shop", 0xa7bcc2, 0x55666d, 0xd7dcdc, 1, 5, bar_=0.03, blinds=0.05, lamps=0.25, seed=63), 1.0)
    white, steel, top = Skin(plain("prq_white", 0xe2e4e2, 0.5), 4.0), Skin(plain("prq_steel", 0x9aa3a7, 0.5), 4.0), Skin(gravel("prq_roof", 0x8f9088), 8.0)
    wood, lawn = Skin(plain("prq_wood", 0xa98a66, 0.8, 0.1), 3.0), Skin(leaves("prq_lawn", 0x6b8a42, 5), 3.0)
    leaf, light = Skin(leaves("prq_leaf", 0x4e6c33), 2.0), Skin(leaves("prq_light", 0x7e9a48, 8), 2.0)

    def ribbon(line, thick=0.5, wide=1.4):
        """A white band folded along points."""
        for p, q in zip(line, line[1:]):
            beam(white, p, q, wide, thick)

    # The hall: dark glass over a pale street floor, white bands between them, the roof a garden.
    wrap(shop, HALL, HALL, -3, 6.6, 10.0, 9.6)
    wrap(dark, out(HALL, -0.3), out(HALL, -0.3), 6.6, ROOF, 12.0, 11.2)
    slab(white, out(HALL, 0.5), 6.2, 7.2)
    parapet(white, top, out(HALL, 0.3), ROOF, 1.3, 0.5)
    slab(white, out(HALL, 0.3), ROOF - 1.0, ROOF, True, False)

    # The copper slab: from its roof down over the hall's side to the street floor, its Smithe Street corner cut open for a terrace.
    a, b = 16.8, 28.6
    cut = -86.0
    whole = COPPER
    wrap(red, whole, whole, b, 59.2, 24 * 0.95, 8 * FLOOR)
    lid(white, whole, b, False)
    parapet(red, top, whole, 59.2, 0.7, 0.5)
    F = edge((-29.7, -40), (-29.7, cut))
    G = edge((-29.7, cut), (-29.7, -105.4))
    H = edge((-29.7, -105.5), (-10, -105.5))
    for q, y0, y1 in ((F, 7.4, b), (G, 7.4, a), (H, 7.4, a)):
        k, h = len(red.pts), q.long / 2
        red.pts += [q(-h, y0, 0.35), q(h, y0, 0.35), q(h, y1, 0.35), q(-h, y1, 0.35)]
        red.at += [(0, 0), (q.long / 22.8, 0), (q.long / 22.8, (y1 - y0) / 27.2), (0, (y1 - y0) / 27.2)]
        red.faces.append((k + 3, k + 2, k + 1, k))
    bar(red, F, F.long / 2 - 0.4, F.long / 2, 7.4, b, -0.3, 0.35, False)
    # ( The terrace: a wooden floor and white frame, its pillars, dark glass behind. )
    slab(white, [(-30.4, -106.2), (-9.6, -106.2), (-9.6, cut), (-30.4, cut)], a - 0.5, a + 0.4)
    wood.poly((-30, a + 0.42, -106), (-30, a + 0.42, cut), (-10, a + 0.42, cut), (-10, a + 0.42, -106))
    for x, z in ((-28.6, -104.4), (-28.6, -95.5), (-19.8, -104.4), (-11.2, -104.4)):
        beam(white, (x, a, z), (x, b, z), 0.8)
    line = [(-30.2, b - 0.1, cut - 0.2), (-30.2, a + 3.0, cut + 0.0), (-30.2, a + 0.8, cut - 1.2), (-30.2, a - 0.05, cut - 3.4)]
    ribbon(line, 0.7, 0.7)
    slab(white, out([(-29.6, -105.4), (-10, -105.4), (-10, cut), (-29.6, cut)], 0.35), b - 0.5, b + 0.35, True, False)

    # The pale hotel, its corners round, and the taller end by the stadium with a white drum on it.
    low = rounded([(-29.3, 10.1), (29.8, 10.1), (37.9, 20.4), (21.9, 29.4), (-18.8, 30.4), (-29.4, 28.2)], (4.0, 0, 0, 0, 0, 3.0))
    high = rounded([(18.0, 37.0), (22.9, 29.7), (25.5, 26.3), (37.0, 19.8), (44.1, 28.1), (70.6, 48.6), (68.0, 51.0), (54.1, 48.2), (23.8, 42.7)], (3.0, 0, 3.0, 6.0, 5.0, 2.0, 2.0, 0, 5.0))
    wrap(pale, low, low, ROOF - 0.5, 57.6, 13.5, 4 * FLOOR)
    parapet(steel, top, low, 57.6, 0.8, 0.4)
    wrap(shop, high, high, -3, 6.6, 10.0, 9.6)
    wrap(pale, high, high, 6.6, 77.6, 13.5, 4 * FLOOR)
    parapet(steel, top, high, 77.6, 0.8, 0.4)
    drum = rounded([(26.5, 31.0), (28.5, 26.8), (37.0, 21.4), (43.6, 28.8), (41.0, 34.4), (28.0, 34.4)], (2.0, 2.5, 5.0, 3.0, 2.5, 2.5))
    wrap(white, drum, drum, 77.6, 83.4, 5, 5)
    lid(white, drum, 83.4)
    # A white eave over the garden door that swells out toward the middle.
    n = 14
    for i in range(n):
        s, t = (-29 + 58 * (i + e) / n for e in (0, 1))
        p, q = (3.0 + 5.5 * math.sin(math.pi * (u + 29) / 58) for u in (s, t))
        white.poly((s, 33.6, 10.3), (t, 33.6, 10.3), (t, 33.1, 10.3 - q), (s, 33.1, 10.3 - p))
        white.poly((s, 33.0, 10.3), (s, 32.6, 10.3 - p), (t, 32.6, 10.3 - q), (t, 33.0, 10.3))
        white.poly((t, 33.1, 10.3 - q), (t, 32.6, 10.3 - q), (s, 32.6, 10.3 - p), (s, 33.1, 10.3 - p))
    for i in range(7):
        beam(white, (-25 + i * 8.2, ROOF, 5.6), (-25 + i * 8.2, 33.0, 5.6), 0.35)

    # The garden: lawns, clumps of shrub and small pines, a walk between them.
    beds = ([(-7, -100), (12, -98), (10, -80), (-6, -78)], [(-6, -74), (8, -76), (11, -56), (2, -46), (-7, -52)], [(-26, -30), (-4, -28), (-8, -12), (-25, -10)], [(2, -26), (12, -27), (20, -6), (4, -8)])
    for bed in beds:
        bed = right(bed)
        slab(lawn, out(bed, 0.4), ROOF, ROOF + 0.55, False)
        mx, mz = (sum(p[i] for p in bed) / len(bed) for i in (0, 1))
        for i in range(13):
            c = bed[i % len(bed)]
            t = rnd.uniform(0.25, 0.92)
            x, z, r = mx + (c[0] - mx) * t, mz + (c[1] - mz) * t, rnd.uniform(0.8, 1.7)
            if i % 4 == 0:
                for j in range(3):
                    clump(leaf, rnd, x, ROOF + 1.8 + j * 1.5, z, 1.7 - 0.45 * j, 0.7, 7, 3)
            else:
                clump(light if i % 3 == 0 else leaf, rnd, x, ROOF + 0.9, z, r, 0.7, 7, 3)
    # Rooms and plant on the hall's roof by the stadium.
    for x0, x1, z0, z1, y in ((13.5, 20, -98, -44, 34.5), (17, 27, -20, 6, 33)):
        ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        wrap(steel, ring, ring, ROOF, y, 5, 5)
        parapet(steel, top, ring, y, 0.4)

    # The ribbons that fold down from the hall's edge to the pavement, by the doors on the west side.
    for z, w in ((-33.0, 1.0), (-27.5, 1.3), (-21.0, 1.1)):
        ribbon([(-29.4, 14.5, z + 6), (-31.8, 15.0, z + 1.5), (-33.0, 7.2, z - 1.0), (-36.2, 6.4, z - 3.0), (-37.0, -1, z - 4.6)], 0.45, 1.6 * w)
        ribbon([(-29.4, 9.0, z - 3), (-33.0, 7.2, z - 1.0), (-35.6, -1, z + 2.6)], 0.4, 1.2 * w)
    eave = right([(-29.0, -34), (-33.6, -30), (-34.4, -20), (-33.2, -12), (-29.0, -9)])
    slab(white, eave, 13.8, 14.6)
    skins = (red, pale, dark, shop, white, steel, top, wood, lawn, leaf, light)
    o = join([s.solid("prq" + str(i)) for i, s in enumerate(skins)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (10, 34, -30), 190, ((225, 8), (315, 10), (45, 28)), 900)
