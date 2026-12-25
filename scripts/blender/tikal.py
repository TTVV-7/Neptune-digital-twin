"""Tikal for City Drive: the Great Plaza between Temple I and Temple II, the North Acropolis and its stelae, the long palaces to
the south, and Temples III and V out in the forest: steep dark limestone, white rooms on top, tall roof combs.
  python tikal.py OUT id [preview]    ( x east, z south, metres from 17.2223, -89.6235; heading 90 in icon-places.js )
Outlines from OpenStreetMap, proportions measured from photos looked at only; the stone is painted ( chichen.py, painted.py )."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from chichen import Site, blocks  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from painted import look, together  # noqa: E402


def build(name):
    k = Kit()
    dark = Skin(blocks("tk_weathered", 0x86827a, 18, 1.0, 21, 0.45), 7.0)
    pale = Skin(blocks("tk_limestone", 0xb5afa1, 16, 0.95, 22, 0.35), 6.0)
    white = Skin(blocks("tk_rooms", 0xcfcabd, 14, 0.6, 23, 0.2), 6.0)
    tread = Skin(blocks("tk_treads", 0x8f8b81, 22, 0.8, 24, 0.4), 5.5)
    shade, thatch, post = mat("tk_doorway", 0x1f1c19, 1.0), mat("tk_thatch", 0x8c7a5c, 1.0), mat("tk_post", 0x4c3b2a, 0.95)
    rnd = np.random.default_rng(700)

    def ring(hu, hv, n, front=0.0, wide=0.0):
        """A block's outline with its corners stepped in; front: how far its middle stands forward on the +v side."""
        p = [(hu, -hv + n), (hu, hv - n), (hu - n, hv - n), (hu - n, hv)]
        if front:
            p += [(wide, hv), (wide, hv + front), (-wide, hv + front), (-wide, hv)]
        p += [(-hu + n, hv), (-hu + n, hv - n), (-hu, hv - n), (-hu, -hv + n), (-hu + n, -hv + n), (-hu + n, -hv), (hu - n, -hv), (hu - n, -hv + n)]
        return p

    def rise(site, m, a, y0, b, y1):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            m.poly(site.at(a[i][0], y0, a[i][1]), site.at(a[j][0], y0, a[j][1]), site.at(b[j][0], y1, b[j][1]), site.at(b[i][0], y1, b[i][1]))

    def cap(site, m, hu, hv, y):
        m.poly(site.at(-hu, y, -hv), site.at(hu, y, -hv), site.at(hu, y, hv), site.at(-hu, y, hv))

    def temple(x, z, turn, hu, hv, tiers, tall, top, stair, comb, notch=1.7):
        """Its front toward its own +v ( turn 0 faces north )."""
        site = Site(k, x, -z, turn)
        site_up = tall / tiers
        du, dv = (hu - top[0]) / (tiers - 1), (hv - top[1]) / (tiers - 1)
        y, u, v = 0.0, hu, hv
        rise(site, dark, ring(u, v, notch), -6, ring(u, v, notch), 0)
        for i in range(tiers):
            n = notch * (1 - 0.4 * i / tiers)
            bulge = 1.1
            w = stair / 2 + 1.7
            foot, waist, lip, head = [ring(u - d, v - d, n, bulge, w) for d in (0.0, 0.75, 0.30, 0.55)]
            rise(site, dark, foot, y, waist, y + site_up * 0.52)                                   # a sloping foot, then the apron that overhangs it
            rise(site, dark, waist, y + site_up * 0.52, lip, y + site_up * 0.56)
            rise(site, dark, lip, y + site_up * 0.56, head, y + site_up)
            cap(site, pale, u - 0.55, v - 0.55 - n, y + site_up)
            cap(site, pale, u - 0.55 - n, v - 0.55, y + site_up + 0.01)
            y += site_up
            u, v = u - du, v - dv
        site.stair(tread, dark, stair, 0.0, y, hv + max(5.0, tall * 0.13), top[1] + 1.0, int(tall / 0.55), 0, 0.5)
        # its rooms, set back on a low step
        a, b = top[0] * 0.80, top[1] * 0.66
        c = -top[1] * 0.12
        site.box(pale, -a - 0.7, a + 0.7, y, y + 1.3, c - b - 0.6, c + b + 0.8, taper=0.15)
        site.box(white, -a, a, y + 1.3, y + 5.0, c - b, c + b, taper=0.1)
        site.box(pale, -a - 0.35, a + 0.35, y + 5.0, y + 5.4, c - b - 0.35, c + b + 0.35)
        site.box(dark, -a + 0.05, a - 0.05, y + 5.4, y + 8.2, c - b + 0.05, c + b - 0.05, taper=0.7)
        site.box(shade, -1.15, 1.15, y + 1.35, y + 4.3, c + b - 0.2, c + b + 0.05)
        site.stair(tread, dark, 3.4, y, y + 1.3, c + b + 2.6, c + b + 0.7, 4, 0, 0.3)
        # the roof comb, narrowing as it goes up, its face in panels
        y += 8.2
        w, d, back = a * 0.86, b * 0.44, c - b * 0.42
        parts = ((0.40, 1.0, 1.0), (0.34, 0.82, 0.84), (0.26, 0.56, 0.62))
        for part, f, g in parts:
            h = comb * part
            site.box(dark, -w * f, w * f, y, y + h - 0.35, back - d * g, back + d * g, taper=0.28)
            site.box(pale, -w * f, w * f, y + h - 0.35, y + h, back - d * g, back + d * g, taper=0.1)
            for e in (-1, 0, 1):
                site.box(pale if e else dark, e * w * f * 0.58 - w * f * 0.2, e * w * f * 0.58 + w * f * 0.2, y + h * 0.18, y + h * 0.72, back + d * g - 0.25, back + d * g + 0.12)
            y += h

    # Temple I ( the Great Jaguar ) and Temple II, face to face; III to the west, V to the south
    temple(46, 27, -90, 17.5, 15.5, 9, 31.0, (8.4, 7.2), 8.8, 8.6)
    temple(-70, 10, 90, 20.0, 18.0, 3, 20.5, (13.0, 11.0), 10.5, 9.5, 2.4)
    temple(-272, 34, 90, 25.0, 23.0, 9, 38.0, (10.0, 8.4), 11.0, 9.5)
    temple(-25, 286, 0, 25.0, 20.0, 7, 41.0, (10.5, 7.6), 18.0, 8.4, 3.2)

    # the North Acropolis: terrace on terrace, with small temples crowding its top
    acro = Site(k, 0, 0, 0)

    def terrace(m, u0, u1, z0, z1, y0, y1, slope=1.2, steps=None):
        acro.box(m, u0, u1, y0, y1 - 0.3, -z1, -z0, taper=slope)
        acro.box(pale, u0 + slope - 0.2, u1 - slope + 0.2, y1 - 0.3, y1, -z1 + slope - 0.2, -z0 - slope + 0.2)
        if steps:
            c, w = steps
            s = Site(k, c, -z1, 180)
            s.stair(tread, pale, w, y0, y1, 3.4 + (y1 - y0) * 0.5, -slope, max(4, int((y1 - y0) / 0.45)), 0, 0.8)

    terrace(dark, -42, 44, -96, -38, -3, 0.6, 0.2)
    terrace(pale, -40, 42, -95, -24, -2, 4.0, 1.6, (0, 26))
    terrace(dark, -34, 37, -93, -40, 4.0, 8.4, 1.8, (1, 16))
    terrace(pale, -26, 30, -90, -52, 8.4, 11.8, 1.6, (1, 11))

    def shrine(x, z, w, d, y0, high, top_only=False, face=180):
        s = Site(k, x, -z, face)
        n = 3
        for i in range(n if not top_only else 1):
            e = i * 1.3
            s.box(dark if i % 2 else pale, -w + e, w - e, y0 + high * i / n, y0 + high * (i + 1) / n, -d + e, d - e, taper=0.5)
        top = y0 + (high if not top_only else high / n)
        s.stair(tread, pale, w * 0.7, y0, top, d + high * 0.42, d - 3.6, max(5, int(high / 0.45)), 0, 0.7)
        a, b = w * 0.56, d * 0.42
        s.box(white, -a, a, top, top + 2.7, -b - 1, b - 1)
        s.box(pale, -a - 0.25, a + 0.25, top + 2.7, top + 3.0, -b - 1.25, b - 0.75)
        if rnd.uniform() > 0.35:
            s.box(dark, -a * 0.9, a * 0.9, top + 3.0, top + 3.0 + rnd.uniform(1.2, 3.2), -b - 0.9, -b * 0.1, taper=0.5)
        for e in (-0.55, 0, 0.55):
            s.box(shade, a * e - 0.55, a * e + 0.55, top, top + 2.1, b - 1.1, b - 0.95)

    for a in ((-27, -31, 9.5, 8, 4.0, 9.5), (0, -34, 9, 8, 4.0, 11.5), (27, -31, 9.5, 8, 4.0, 10.0), (-17, -72, 7.5, 7, 11.8, 6.5), (2, -80, 9, 7, 11.8, 9.0), (21, -72, 7.5, 7, 11.8, 6.5), (2, -59, 6, 5.5, 11.8, 4.5)):
        shrine(*a)

    # the palaces of the Central Acropolis: long, low, door after door, round their courts
    terrace(dark, -50, 102, 58, 96, -4, 3.6, 1.5)
    Site(k, 20, -59, 0).stair(tread, pale, 60, -0.5, 3.6, 5.0, -1.4, 9, 0, 0.8)

    def palace(x, z, w, d, y, floors=1, turn=0):
        s = Site(k, x, -z, turn)
        for f in range(floors):
            e = f * 1.8
            s.box(pale, -w + e, w - e, y, y + 3.0, -d + e * 0.6, d - e * 0.6)
            s.box(dark, -w + e - 0.25, w - e + 0.25, y + 3.0, y + 3.35, -d + e * 0.6 - 0.25, d - e * 0.6 + 0.25)
            s.box(white, -w + e, w - e, y + 3.35, y + 5.0, -d + e * 0.6, d - e * 0.6, taper=0.25)
            n = max(2, int((w - e) * 2 / 5.5))
            for i in range(n):
                u = -w + e + (i + 0.5) * (w - e) * 2 / n
                for v0 in (d - e * 0.6 - 0.1, -d + e * 0.6 - 0.05):
                    s.box(shade, u - 0.75, u + 0.75, y, y + 2.3, v0, v0 + 0.15)
            y += 5.0

    for a in ((-20, 70, 24, 4, 3.6, 2), (32, 68, 20, 4, 3.6, 1), (72, 74, 22, 4.5, 3.6, 2), (0, 87, 30, 3.8, 3.6, 1), (58, 88, 18, 3.8, 3.6, 2), (92, 86, 4.5, 8, 3.6, 1), (-44, 82, 4, 10, 3.6, 1)):
        palace(*a)
    for x, z, w, d in ((115, 125, 30, 7), (-120, 246, 18, 6), (-120, 274, 18, 6)):
        s = Site(k, x, -z, 0)
        s.box(dark, -w - 4, w + 4, -4, 3.0, -d - 5, d + 5, taper=1.4)
        palace(x, z, w, d, 3.0, 1)

    # stelae and their round altars in rows before the acropolis, and a few thatched shelters
    for i in range(16):
        x, z = -37 + i * 5.0 + rnd.uniform(-0.6, 0.6), -15.5 + (i % 2) * 4.5
        s = Site(k, x, -z, rnd.uniform(-8, 8))
        h = rnd.uniform(1.7, 2.8)
        s.box(pale, -0.55, 0.55, -0.4, h, -0.22, 0.22, taper=0.08)
        k.turned(post if False else mat("tk_altar", 0x97928a, 0.97), [(0.75, -0.2), (0.75, 0.42), (0.68, 0.5), (0.0, 0.5)], 10, at=(x, 0, z + 1.9))
    for x, z, w in ((-22, -9, 3.2), (15, -8, 2.6), (33, -11, 2.6), (-12, 47, 4.0)):
        s = Site(k, x, -z, 0)
        d = w * 0.62
        for u in (-w + 0.3, w - 0.3):
            for v in (-d + 0.3, d - 0.3):
                s.box(post, u - 0.09, u + 0.09, -0.2, 2.4, v - 0.09, v + 0.09)
        for e in (-1, 1):
            q = [s.at(-w * e, 2.1, d * e), s.at(w * e, 2.1, d * e), s.at(w * 0.55 * e, 4.3, 0), s.at(-w * 0.55 * e, 4.3, 0)]
            k.poly(thatch, *q[::-1])
            k.poly(thatch, *[s.at(w * e, 2.1, d * f) for f in (-e, e)][::-1], s.at(w * 0.55 * e, 4.3, 0))
    skins = [m.solid("s%d" % i) for i, m in enumerate((dark, pale, white, tread))]
    return together(name, skins + [k.node("solid", ground=False)], 5.0, 0.5)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/tk", (0, 14, 0), 75, [(290, 14), (20, 25)], 1000)
    export(os.path.join(out, name + ".glb"), [node])
