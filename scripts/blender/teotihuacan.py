"""Teotihuacan for City Drive: the pyramids of the Sun and the Moon in grey-brown rubble, and the avenue's stepped platforms
( sloping foot, framed panel over it, four times ) in dark volcanic stone.
  python teotihuacan.py OUT id [preview]    ( ids teo-sun, teo-moon, teo-platform; x east, z south, metres from each one's own
middle; heading 90 in icon-places.js ) Outlines from OpenStreetMap, photos looked at only; the stone is painted ( painted.py )."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from chichen import Site  # noqa: E402
from hatley import Skin, cells  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402


def rough(name, stone, mortar, across, seed, spread, moss=0.0):
    """Small uneven stones set thick in mortar."""
    N = 768
    rnd = np.random.default_rng(seed)
    gap, own = cells(N, across, rnd, 1.5)
    c = rgb(stone) * (1 + spread * (own[..., :1] - 0.5)) + (own[..., 1:2] > 0.8) * (rgb(0x8e6452) - rgb(stone)) * 0.32
    c = c * (1 + 0.10 * noise((N, N), 4, 4, rnd) + 0.10 * noise((N, N), 20, 110, rnd) + 0.07 * noise((N, N), 90, 90, rnd))[..., None]
    c += (rgb(mortar) - c) * (0.75 * np.clip(1 - gap / 0.16, 0, 1))[..., None]
    if moss:
        c += (rgb(0x6c6f45) - c) * (moss * np.clip(noise((N, N), 40, 60, rnd), 0, 1))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.97)


def slope(site, m, hu, hv, y0, y1, iu, iv):
    a = [(-hu, -hv), (hu, -hv), (hu, hv), (-hu, hv)]
    b = [(-hu + iu, -hv + iv), (hu - iu, -hv + iv), (hu - iu, hv - iv), (-hu + iu, hv - iv)]
    for i in range(4):
        j = (i + 1) % 4
        m.poly(site.at(a[i][0], y0, a[i][1]), site.at(a[j][0], y0, a[j][1]), site.at(b[j][0], y1, b[j][1]), site.at(b[i][0], y1, b[i][1]))


def deck(site, m, hu, hv, y):
    m.poly(site.at(-hu, y, -hv), site.at(hu, y, -hv), site.at(hu, y, hv), site.at(-hu, y, hv))


def mound(site, stone, lip, top, hu, hv, tiers):
    """The great slopes, a narrow walk between each and the next with a course of stone along its edge."""
    slope(site, stone, hu, hv, -14, 0.4, 0, 0)
    y = 0.4
    walks = []
    for rise, inset, ledge in tiers:
        slope(site, stone, hu, hv, y, y + rise, inset, inset)
        walks.append((y, hu, hu - inset))
        y, hu, hv = y + rise, hu - inset, hv - inset
        slope(site, lip, hu + 0.35, hv + 0.35, y - 0.9, y + 0.1, 0.1, 0.1)
        deck(site, top, hu + 0.25, hv + 0.25, y + 0.1)
        hu, hv = hu - ledge, hv - ledge
    return y, walks


def panelled(site, stone, lip, top, hu, hv, y, tiers, each, step):
    """Tier on tier: a sloping foot, and over it an upright panel in a frame that stands out."""
    for i in range(tiers):
        foot, high = each * 0.38, each * 0.62
        slope(site, stone, hu, hv, y, y + foot, 0.55, 0.55)
        a, b = hu - 0.35, hv - 0.35
        slope(site, lip, a, b, y + foot, y + foot + 0.28, 0, 0)
        slope(site, stone, a - 0.22, b - 0.22, y + foot + 0.28, y + each - 0.3, 0, 0)
        slope(site, lip, a, b, y + each - 0.3, y + each, 0, 0)
        deck(site, lip, a, b, y + foot + 0.28)
        deck(site, top, a, b, y + each)
        y, hu, hv = y + each, hu - step, hv - step
    return y


def sun(site, grey, dark, lip, top, steps):
    tiers = ((13.6, 20, 5), (20, 28, 3), (13, 17, 3), (7, 4.5, 3.5), (9, 11, 0))
    high, walks = mound(site, grey, lip, top, 112, 112, tiers)
    for (y, foot, head), (rise, _, _), w in zip(walks, tiers, (17, 12, 10, 8, 8)):
        site.stair(steps, lip, w, y, y + rise + 0.1, foot + (9 if y < 1 else 1.2), head - 0.6, int(rise / 0.42), 3, 1.3)
    # the platform built against its foot, with a stair of its own
    f = Site(site.k, *[site.at(-118, 0, 0)[i] * (1 if i == 0 else -1) for i in (0, 2)], 15.5)
    panelled(f, dark, lip, top, 11, 22, -1.0, 3, 2.4, 1.4)
    f.stair(steps, lip, 14, 0, 6.2, 17.5, 7.5, 16, 3, 1.2)
    site.box(lip, -5, 5, high, high + 0.7, -4, 4, taper=1.2)


def moon(site, grey, dark, lip, top, steps):
    tiers = ((12, 14, 5), (12, 14, 4), (10, 12, 3), (9, 9, 0))
    high, walks = mound(site, grey, lip, top, 74, 66, tiers)
    off = 74 - 66
    for (y, foot, head), (rise, _, _), w in zip(walks[1:3], tiers[1:3], (12, 10)):
        site.stair(steps, lip, w, y, y + rise + 0.1, foot - off + 1.2, head - off - 0.6, int(rise / 0.42), 2, 1.2)
    f = Site(site.k, *[site.at(0, 0, -72)[i] * (1 if i == 0 else -1) for i in (0, 2)], 15.5)
    top_y = panelled(f, dark, lip, top, 25, 18, -1.5, 5, 3.0, 2.2)
    f.stair(steps, lip, 16, 0, top_y, 30, 8.5, 36, 2, 1.4)


def platform(site, grey, dark, lip, top, steps):
    slope(site, dark, 13, 13, -8, -0.3, 0, 0)
    y = panelled(site, dark, lip, top, 13, 13, -0.3, 4, 1.75, 1.75)
    site.stair(steps, lip, 7.6, -0.3, y, 14.8, 7.0, 20, 1, 1.0)


PLACES = {"teo-sun": (sun, 15.5, 130, 8), "teo-moon": (moon, 15.5, 85, 6), "teo-platform": (platform, 0, 15, 2.5)}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    build, turn, size, reach = PLACES[name]
    small = name == "teo-platform"
    k = Kit()
    grey = Skin(rough("teo_rubble", 0x94897a, 0xaaa08e, 26, 1, 0.55), 13.0)
    dark = Skin(rough("teo_basalt", 0x62584f, 0x8f8677, 20, 2, 0.5), 4.5)
    lip = Skin(rough("teo_edging", 0x7f756a, 0x9d9485, 20, 3, 0.4), 5.0)
    top = Skin(rough("teo_walks", 0x9a8f7e, 0xa59b88, 22, 4, 0.3, 0.35), 9.0)
    steps = Skin(rough("teo_treads", 0xa0958a, 0xa89e90, 20, 5, 0.3), 4.5)
    build(Site(k, 0, 0, turn), grey, dark, lip, top, steps)
    skins = [m.solid("s%d" % i) for i, m in enumerate((grey, dark, lip, top, steps)) if m.pts]
    node = together(name, skins, reach, 0.55)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (0, size * 0.2, 0), size, [({"teo-sun": 250, "teo-moon": 340, "teo-platform": 65}[name], 14)], 800)
    export(os.path.join(out, name + ".glb"), [node])
