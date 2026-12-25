"""Himeji Castle's keep for City Drive: the stone base, five white tiers under grey tile roofs, the small keeps.
  python himeji.py OUT id    ( x east, z south, metres from 34.839328, 134.69402; heading 90 in icon-places.js )
Shapes from OpenStreetMap; photos looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


def build(name):
    k = Kit()
    stone = mat("hj_stone", 0x8a8378, 0.97)
    white = mat("hj_white", 0xf1efe8, 0.8)
    tile = mat("hj_tile", 0x5d646c, 0.6)
    ridge = mat("hj_ridge", 0xc9ccce, 0.7)
    glass = mat("hj_glass", 0x2c3036, 0.5)
    gold = mat("hj_gold", 0xc9a548, 0.4, 0.7)

    def rect(cx, cz, w, d, y):
        return [(cx - w, y, cz - d), (cx + w, y, cz - d), (cx + w, y, cz + d), (cx - w, y, cz + d)]

    def band(m, a, b):
        for i in range(4):
            j = (i + 1) % 4
            k.poly(m, a[i], a[j], b[j], b[i])

    def base(cx, cz, w, d, high, flare):
        """A dry-stone base that sweeps out toward its foot."""
        levels = [(-6.0, flare * 1.5), (0.0, flare), (high * 0.35, flare * 0.55), (high * 0.7, flare * 0.2), (high, 0.0)]
        for (y0, f0), (y1, f1) in zip(levels, levels[1:]):
            band(stone, rect(cx, cz, w + f0, d + f0, y0), rect(cx, cz, w + f1, d + f1, y1))
        k.poly(stone, *rect(cx, cz, w, d, high))

    def windows(cx, cz, w, d, y0, y1, step):
        for face in range(4):
            half = w if face % 2 == 0 else d
            n = max(2, int(half * 2 / step))
            for i in range(n):
                u = -half + half * 2 * (i + 0.5) / n
                if face % 2 == 0:
                    v = cz + (-d - 0.06 if face == 0 else d + 0.06)
                    k.poly(glass, (cx + u - 0.45, y0, v), (cx + u + 0.45, y0, v), (cx + u + 0.45, y1, v), (cx + u - 0.45, y1, v))
                else:
                    v = cx + (w + 0.06 if face == 1 else -w - 0.06)
                    k.poly(glass, (v, y0, cz + u - 0.45), (v, y0, cz + u + 0.45), (v, y1, cz + u + 0.45), (v, y1, cz + u - 0.45))

    def eaves(cx, cz, w, d, y, inner_w, inner_d, rise, over=2.0):
        """A skirt of tile round a tier, its corners kicked up, with pale ridge lines."""
        low = rect(cx, cz, w + over, d + over, y)
        high = rect(cx, cz, inner_w, inner_d, y + rise)
        mids = []
        for i in range(4):
            j = (i + 1) % 4
            mids.append(((low[i][0] + low[j][0]) / 2, y - 0.35, (low[i][2] + low[j][2]) / 2))
        lifted = [(x, y + 0.45, z) for x, _, z in low]
        for i in range(4):
            j = (i + 1) % 4
            k.poly(tile, lifted[i], mids[i], high[j], high[i])
            k.poly(tile, mids[i], lifted[j], high[j])
            k.poly(white, lifted[i], mids[i], (mids[i][0], y - 0.75, mids[i][2]), (lifted[i][0], y, lifted[i][2]))
            k.poly(white, mids[i], lifted[j], (lifted[j][0], y, lifted[j][2]), (mids[i][0], y - 0.75, mids[i][2]))
            k.pipe(ridge, [lifted[i], high[i]], 0.22, 4)
        for i in range(4):
            j = (i + 1) % 4
            k.poly(white, (lifted[i][0], y, lifted[i][2]), (mids[i][0], y - 0.75, mids[i][2]), (lifted[j][0], y, lifted[j][2]), (cx, y - 0.2, cz))

    def gable(cx, cz, dx, dz, at, wide, high, y, depth):
        """A triangular gable dormer on the face looking ( dx, dz )."""
        ux, uz = -dz, dx
        ex, ez = cx + dx * at, cz + dz * at
        a, b, c = (ex - ux * wide, y, ez - uz * wide), (ex + ux * wide, y, ez + uz * wide), (ex, y + high, ez)
        ix, iz = -dx * depth, -dz * depth
        back = lambda p: (p[0] + ix, p[1] + 0.6, p[2] + iz)
        k.poly(white, a, b, c)
        k.poly(tile, a, c, back(c), back(a))
        k.poly(tile, c, b, back(b), back(c))
        k.pipe(ridge, [a, c, b], 0.2, 4)
        k.pipe(ridge, [c, back(c)], 0.22, 4)
        k.poly(gold, (ex + dx * 0.08 - ux * 0.35, y + high * 0.6, ez + dz * 0.08 - uz * 0.35), (ex + dx * 0.08 + ux * 0.35, y + high * 0.6, ez + dz * 0.08 + uz * 0.35), (ex + dx * 0.08, y + high * 0.82, ez + dz * 0.08))

    def top_roof(cx, cz, w, d, y, rise):
        eaves(cx, cz, w, d, y, w * 0.72, d * 0.55, rise * 0.45, 1.8)
        a = rect(cx, cz, w * 0.72, d * 0.55, y + rise * 0.45)
        r0, r1 = (cx - w * 0.6, y + rise, cz), (cx + w * 0.6, y + rise, cz)
        k.poly(tile, a[0], a[1], r1, r0)
        k.poly(tile, a[2], a[3], r0, r1)
        k.poly(white, a[1], a[2], r1)
        k.poly(white, a[3], a[0], r0)
        k.pipe(ridge, [r0, r1], 0.35, 4)
        for x, s in ((r0[0], 1), (r1[0], -1)):  # the golden-grey fish at each end of the ridge
            k.pipe(gold, [(x, y + rise, cz), (x + s * 0.5, y + rise + 1.0, cz), (x - s * 0.1, y + rise + 1.7, cz)], 0.28, 5, r1=0.08)

    def keep(cx, cz, base_high, flare, tiers, gables=True):
        w, d = tiers[0][0], tiers[0][1]
        base(cx, cz, w + 0.3, d + 0.3, base_high, flare)
        y = base_high
        for i, (w, d, h) in enumerate(tiers):
            band(white, rect(cx, cz, w, d, y), rect(cx, cz, w, d, y + h))
            windows(cx, cz, w, d, y + h * 0.3, y + h * 0.68, 2.6)
            y += h
            if i + 1 < len(tiers):
                iw, idp = tiers[i + 1][0], tiers[i + 1][1]
                eaves(cx, cz, w, d, y, iw, idp, 1.7)
                if gables:
                    if i % 2 == 0:
                        for dz in (-1, 1):
                            gable(cx, cz, 0, dz, d + 1.2, w * 0.36, 3.0, y + 0.4, 3.5)
                    else:
                        for dx in (-1, 1):
                            gable(cx, cz, dx, 0, w + 1.2, d * 0.45, 3.2, y + 0.4, 3.5)
        top_roof(cx, cz, tiers[-1][0], tiers[-1][1], y, 4.6)

    keep(2, 0, 13.0, 5.0, [(12.5, 10.5, 5.6), (11.6, 9.6, 5.2), (9.6, 7.8, 5.0), (7.8, 6.2, 4.6), (6.0, 4.6, 4.4)])
    for cx, cz, tall in ((-19, -9, 4.2), (-19, 9, 3.8), (-4, -18, 3.6)):
        keep(cx, cz, 11.0, 3.0, [(5.0, 4.6, tall), (4.2, 3.8, 3.6), (3.2, 2.9, 3.4)], gables=False)
    # the long two-storey galleries that tie them together
    for x0, x1, z0, z1 in ((-21, -16, -8, 9), (-18, -3, -19, -14), (-18, -10, 7, 12), (-6, 0, -17, -10)):
        cx, cz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
        base(cx, cz, w, d, 11.0, 1.5)
        band(white, rect(cx, cz, w, d, 11), rect(cx, cz, w, d, 16.5))
        windows(cx, cz, w, d, 13.0, 14.4, 2.4)
        eaves(cx, cz, w, d, 16.5, w * 0.6, d * 0.3, 2.2, 1.2)
        k.poly(tile, *rect(cx, cz, w * 0.6, d * 0.3, 18.7))
    return k.node(name, 6, ground=False)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
