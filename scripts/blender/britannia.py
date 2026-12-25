"""Britannia Mine's Mill No. 3 (1923) for City Drive: white corrugated walls and silver roofs in steps up the mountainside, a
long row of small-paned windows under each.
  python britannia.py OUT britannia-mill [preview]
x runs up the hill, z along the front to the right going up, metres from 49.622669, -123.203746; heading 139.1 in icon-places.js.
Footprint from OpenStreetMap, the steps measured from photos looked at only; the cladding is painted ( painted.py )."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402


def cladding(name, colour, ribs, streak, rough, metal=0.0):
    """Ribbed sheets, lapped every so often, a little weathered down their length."""
    N = 512
    rnd = np.random.default_rng(ribs)
    x, y = np.meshgrid((np.arange(N) + 0.5) / N, (np.arange(N) + 0.5) / N)
    c = np.ones((N, N, 3)) * rgb(colour)
    c *= (1 + 0.07 * np.sin(x * ribs * 2 * np.pi) + streak * noise((N, N), 150, 7, rnd) + 0.03 * noise((N, N), 40, 60, rnd))[..., None]
    own = rnd.uniform(-1, 1, (3, 6))[(y * 3).astype(int) % 3, (x * 6).astype(int) % 6]
    c *= (1 + 0.025 * own - 0.16 * (((y * 3) % 1) < 0.012) - 0.07 * (((x * 6) % 1) < 0.012))[..., None]
    return picture(name, c, rough, metal)


def panes():
    """One bay of the window rows: a wide frame of small panes in the white wall."""
    W, H = 512, 288                                                                             # 5.6 m by 3.15 m
    rnd = np.random.default_rng(1923)
    x, y = np.meshgrid((np.arange(W) + 0.5) / W * 5.6, (H - np.arange(H) - 0.5) / H * 3.15)
    c = np.ones((H, W, 3)) * rgb(0xd3d8d8) * (1 + 0.06 * np.sin(x * 2 * np.pi / 0.2))[..., None]
    u, v = (x - 0.75) / 4.1, (y - 0.45) / 2.2
    hole = (u > 0) & (u < 1) & (v > 0) & (v < 1)
    around = (u > -0.05) & (u < 1.05) & (v > -0.09) & (v < 1.09)
    c = np.where((around & ~hole)[..., None], rgb(0xf0f1ec), c)
    pane = rnd.uniform(0, 1, (4, 12))[np.clip((v * 4).astype(int), 0, 3), np.clip((u * 12).astype(int), 0, 11)]
    glass = rgb(0x39434a) * (0.8 + 0.6 * pane)[..., None]
    bars = (((u * 12) % 1) < 0.13) | (((v * 4) % 1) < 0.10) | (((u * 3) % 1) < 0.05)
    c = np.where(hole[..., None], np.where(bars[..., None], rgb(0xb9beba), glass), c)
    return picture("bm_panes", c, 0.45)


def build(name):
    k = Kit()
    wall, roof, glass = Skin(cladding("bm_sheets", 0xd3d8d8, 30, 0.05, 0.7), 6.0), Skin(cladding("bm_roofing", 0xa9b4bf, 14, 0.05, 0.42, 0.15), 7.0), Skin(panes(), 5.6)
    trim, steel, timber, foot = mat("bm_flashing", 0xe9ebe8, 0.6), mat("bm_steel", 0x4b4643, 0.8), mat("bm_timber", 0x4a3a2c, 0.95), mat("bm_footing", 0x8d8a83, 0.95)

    def rows(x, z0, z1, y, d=0.05, high=3.15):
        """The windows along a step's front ( it faces -x )."""
        n = max(1, round((z1 - z0) / 5.75))
        w = (z1 - z0) / n
        for j in range(n):
            i = len(glass.pts)
            a, b = z0 + j * w, z0 + (j + 1) * w
            glass.pts += [(x - d, y, a), (x - d, y, b), (x - d, y + high, b), (x - d, y + high, a)]
            glass.at += [(0, 0), (1, 0), (1, 1), (0, 1)]
            glass.faces.append((i, i + 1, i + 2, i + 3))

    # each step: where its front is, how high its eave and the back of its roof, how far along the hill
    steps = [(-40.7, -5.2, -1.7, -22.5, 44.0), (-29.8, 2.0, 5.4, -22.5, 44.0), (-19.2, 9.3, 12.4, -22.5, 44.0), (-8.9, 16.3, 19.4, -22.4, 44.0),
             (1.4, 23.2, 25.6, -22.4, 44.0), (11.7, 32.8, 35.2, -25.6, 44.0), (22.2, 39.4, 42.2, -25.6, 44.0), (33.4, 49.2, 51.2, -25.6, 20.0)]
    end = 44.0
    before = -30.0
    for i, (x, eave, top, z0, z1) in enumerate(steps):
        x1 = steps[i + 1][0] if i + 1 < len(steps) else end
        low = before if i else -24.0
        wall.poly((x, low - 0.3, z0), (x, low - 0.3, z1), (x, eave, z1), (x, eave, z0))
        rows(x, z0 + 0.6, z1 - 0.6, eave - 3.55)
        for z in (z0, z1):
            wall.poly((x, -24, z), (x1, -24, z), (x1, top, z), (x, eave, z))
            k.box(trim, (0.3, eave - low + 0.3, 0.3), (x, low - 0.3, z))
        rise = (top - eave) / (x1 - x)
        roof.poly((x - 0.7, eave - 0.7 * rise + 0.12, z0 - 0.5), (x - 0.7, eave - 0.7 * rise + 0.12, z1 + 0.5), (x1, top + 0.12, z1 + 0.5), (x1, top + 0.12, z0 - 0.5))
        k.box(trim, (0.12, 0.34, z1 - z0 + 1.0), (x - 0.72, eave - 0.7 * rise - 0.18, (z0 + z1) / 2))
        for z in (z0 - 0.5, z1 + 0.5):                                                               # its edge up each end
            k.poly(trim, (x - 0.7, eave - 0.7 * rise - 0.2, z), (x1, top - 0.2, z), (x1, top + 0.14, z), (x - 0.7, eave - 0.7 * rise + 0.14, z))
        before = top
    wall.poly((11.7, -24, -25.6), (11.7, -24, -22.4), (11.7, 25.6, -22.4), (11.7, 25.6, -25.6))
    wall.poly((end, 10, -25.6), (end, 10, 20.0), (end, 51.2, 20.0), (end, 51.2, -25.6))
    wall.poly((33.4, 20, 20.0), (33.4, 20, 44.0), (33.4, 42.2, 44.0), (33.4, 42.2, 20.0))
    k.box(foot, (1.0, 5.0, 67.0), (-40.6, -19.5, 10.75))
    # doors at its foot, and a dark slot of a window or two down the near side
    for z in (-14, 6, 30):
        k.box(steel, (0.2, 4.0, 4.4), (-40.8, -14.0, z))
        k.box(trim, (0.24, 0.3, 5.0), (-40.8, -10.0, z))
    for x, y in ((4.5, 8.5), (-14, -1.0), (14.5, 17)):
        for z in (-22.5 if x < 11 else -25.6, 44.0):
            k.box(steel, (1.1, 5.5, 0.16), (x, y, z))
    # the crusher house standing out from the side on its legs
    x0, x1, z0, z1, y0, y1 = 27.9, 38.2, -49.7, -25.6, 27.0, 36.6
    for a, b in (((x0, z0), (x0, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0))):
        wall.poly((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]))
    k.poly(steel, (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1))
    roof.poly((x0 - 0.5, y1 - 0.1, z0 - 0.5), (x0 - 0.5, y1 - 0.1, z1), (x1 + 0.4, y1 + 1.9, z1), (x1 + 0.4, y1 + 1.9, z0 - 0.5))
    wall.poly((x0, y1, z0), (x1, y1, z0), (x1, y1 + 1.8, z0))
    k.box(trim, (0.14, 0.34, z1 - z0 + 0.5), (x0 - 0.5, y1 - 0.4, (z0 + z1) / 2))
    for x in (x0 + 0.4, x1 - 0.4):
        for z in (z0 + 0.6, (z0 + z1) / 2, z1 - 0.8):
            k.box(steel, (0.45, y0 + 4, 0.45), (x, -4, z))
        k.pipe(steel, [(x, y0 - 9, z0 + 0.6), (x, y0, (z0 + z1) / 2)], 0.13, 4)
        k.pipe(steel, [(x, y0, z0 + 0.6), (x, y0 - 9, (z0 + z1) / 2)], 0.13, 4)
    # the tramway trestle that brought the ore to the top
    y = 44.6
    k.box(timber, (3.4, 0.5, 62), (38.6, y, -56.5))
    for x in (37.9, 39.3):
        k.box(steel, (0.12, 0.16, 62), (x, y + 0.5, -56.5))
    for e in (-1, 1):
        k.box(timber, (0.12, 0.12, 62), (38.6 + e * 1.65, y + 1.4, -56.5))
        for i in range(26):
            k.box(timber, (0.12, 1.4, 0.12), (38.6 + e * 1.65, y, -26.2 - i * 2.4))
    for z in range(-85, -26, 8):
        for e in (-1, 1):
            k.pipe(timber, [(38.6 + e * 3.2, 8, z), (38.6 + e * 1.3, y, z)], 0.24, 5)
        for h, g in ((22, 5.4), (30, 4.6), (38, 3.7)):
            k.box(timber, (g, 0.24, 0.2), (38.6, h, z))
        k.pipe(timber, [(36.3, 22, z), (40.6, 38, z)], 0.12, 4)
        k.pipe(timber, [(40.9, 22, z), (36.6, 38, z)], 0.12, 4)
    return together(name, [wall.solid("wall"), roof.solid("roof"), glass.solid("glass"), k.node("solid", ground=False)], 6.0, 0.5)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/bm", (0, 14, 0), 75, [(330, 12), (215, 12)], 800)
    export(os.path.join(out, name + ".glb"), [node])
