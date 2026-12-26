"""The Gulf of Georgia Cannery (1894) at Steveston for City Drive: its great sheds of white clapboard under old cedar shingle, standing
over the river on piles; the grey gable with the name on it and the white one beside it at the way in; two steel tanks.
  python cannery.py OUT steveston-cannery [preview]    ( x east, z south, metres; heading 90 in icon-places.js )
The outline is OpenStreetMap's, the rest measured from photos looked at only; every picture on it is painted here."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import look, noise, picture, rgb, solid, together  # noqa: E402

FONT = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"


def clapboard():
    """White boards lapped one over the next, 0.16 m to the course; 5 m square."""
    N = 512
    rnd = np.random.default_rng(1894)
    y = np.mgrid[0:N, 0:N][0]
    k = N // 32
    c = np.ones((N, N, 3)) * rgb(0xe9e7df) * (1 + 0.03 * rnd.uniform(-1, 1, 32)[(y // k) % 32] + 0.04 * noise((N, N), 90, 50, rnd))[..., None]
    c *= (1 - 0.22 * (y % k >= k - 2))[..., None]
    c += (rgb(0xb3ab9a) - c) * (0.35 * np.clip(noise((N, N), 70, 9, rnd) - 0.5, 0, 1))[..., None]
    return picture("cn_clapboard", c, 0.85)


def shakes():
    """Cedar shingle weathered to a grey brown, courses of 0.24 m; 3.4 m."""
    N, rows = 512, 14
    rnd = np.random.default_rng(14)
    y, x = np.mgrid[0:N, 0:N]
    row = y * rows // N
    at = (x * 18 / N + rnd.uniform(0, 1, rows)[row]) % 18
    v = (y * rows / N) % 1
    c = np.ones((N, N, 3)) * rgb(0x777064) * (1 + 0.15 * rnd.uniform(-1, 1, (rows, 18))[row, at.astype(int)] + 0.12 * noise((N, N), 12, 3, rnd))[..., None]
    c *= (1 - 0.42 * (v > 0.88) - 0.22 * ((at % 1) < 0.07))[..., None]
    return picture("cn_shakes", np.clip(c, 0, 1), 0.95)


def planks():
    """Old deck planks, 4 m."""
    N = 512
    rnd = np.random.default_rng(6)
    x = np.mgrid[0:N, 0:N][1]
    k = N // 16
    c = np.ones((N, N, 3)) * rgb(0x8c8374) * (1 + 0.14 * rnd.uniform(-1, 1, 16)[(x // k) % 16] + 0.10 * noise((N, N), 60, 2, rnd))[..., None]
    c[x % k < 2] *= 0.45
    return picture("cn_planks", c, 0.95)


def panes():
    """One window: old glass in small panes, a red frame round it."""
    H, W = 160, 128
    rnd = np.random.default_rng(3)
    y, x = np.mgrid[0:H, 0:W]
    c = np.ones((H, W, 3)) * rgb(0x3c484e) * (1 + 0.3 * noise((H, W), 30, 30, rnd) + 0.25 * (1 - y / H))[..., None]
    cx, cy = (x - 12) * 3 // (W - 24), (y - 12) * 4 // (H - 24)
    c *= (1 + 0.22 * rnd.uniform(-1, 1, (6, 6))[np.clip(cy, 0, 5), np.clip(cx, 0, 5)])[..., None]
    c[(((x - 12) * 3) % (W - 24) < 10) | (((y - 12) * 4) % (H - 24) < 13)] = rgb(0xe4e1d6)
    c[(x < 12) | (x >= W - 12) | (y < 12) | (y >= H - 12)] = rgb(0x96302a)
    return picture("cn_panes", c, 0.4)


WIDE, HIGH = 12.9, 11.6                                                              # the grey gable: it leans to the south
PEAK, SOUTH, NORTH = 4.9, 6.5, 2.7


def gable():
    """The grey gable, from its south corner: asbestos sheets with dark red battens, the name on a long board, its doors and windows."""
    PX = 78
    W, H = int(WIDE * PX), int(HIGH * PX)
    rnd = np.random.default_rng(17)
    im = Image.new("RGB", (W, H), (190, 193, 189))
    d = ImageDraw.Draw(im)
    at = lambda u, y: (u * PX, H - y * PX)  # noqa: E731
    red, cream = (138, 43, 38), (222, 219, 208)

    def box(u0, y0, u1, y1, fill):
        d.rectangle((*at(u0, y1), *at(u1, y0)), fill=fill)

    for y in (1.75, 3.55, 5.35, 7.15, 8.95):
        box(0, y - 0.05, WIDE, y + 0.05, (140, 66, 60))
    for i in range(12):
        box(i * 1.22, 0, i * 1.22 + 0.025, HIGH, (174, 177, 173))

    def window(u, y, w, h, n, m):
        box(u - 0.13, y - 0.13, u + w + 0.13, y + h + 0.13, red)
        box(u, y, u + w, y + h, (52, 62, 66))
        for i in range(n + 1):
            box(u + w * i / n - 0.022, y, u + w * i / n + 0.022, y + h, cream)
        for j in range(m + 1):
            box(u, y + h * j / m - 0.022, u + w, y + h * j / m + 0.022, cream)

    window(7.0, 2.15, 1.15, 1.1, 4, 3)
    window(9.35, 2.15, 1.15, 1.1, 4, 3)
    window(4.55, 8.75, 0.75, 1.4, 3, 4)
    box(0.15, 0, 3.55, 3.5, red)
    box(0.35, 0, 3.35, 3.3, (56, 58, 58))
    for i in range(14):
        box(0.35, i * 0.24, 3.35, i * 0.24 + 0.05, (86, 88, 88))
    box(0.55, 0, 1.75, 2.3, (30, 34, 36))
    box(0.2, 4.0, 4.2, 4.95, cream)
    d.text(at(2.2, 4.47), "ENTRANCE", font=ImageFont.truetype(FONT, 36), fill=(120, 40, 38), anchor="mm")
    box(2.0, 5.65, 9.1, 6.6, red)
    box(2.07, 5.72, 9.03, 6.53, cream)
    size = 40
    while ImageFont.truetype(FONT, size).getlength("GULF OF GEORGIA CANNERY") < 6.5 * PX:
        size += 1
    d.text(at(5.55, 6.12), "GULF OF GEORGIA CANNERY", font=ImageFont.truetype(FONT, size - 1), fill=(142, 38, 38), anchor="mm")
    c = np.asarray(im, float) / 255
    c = c * (1 + 0.04 * noise((H, W), 120, 60, rnd))[..., None]
    return picture("cn_gable", np.clip(c, 0, 1), 0.85)


def build(name):
    k = Painted()
    white, roof, deck = Skin(clapboard(), 5.0), Skin(shakes(), 3.4), Skin(planks(), 4.0)
    red, dark, steel, black = mat("cn_red", 0x96302a, 0.7), mat("cn_dark", 0x33302c, 0.95), mat("cn_steel", 0xa9aeb1, 0.45, 0.35), mat("cn_iron", 0x25272a, 0.6, 0.3)
    louvre, pile = mat("cn_louvre", 0xb9b7ae, 0.8), mat("cn_pile", 0x43382d, 0.95)
    glass = ([], [])

    def face(x, z, nx, nz):
        """A wall's frame: u to the right of someone looking at it, d out from it."""
        return lambda u, y, d=0.0: (x + nz * u + nx * d, y, z - nx * u + nz * d)

    def window(F, u, y, w=1.35, h=1.6):
        i = len(glass[0])
        glass[0].extend(F(u + a * w / 2, y + b * h, 0.05) for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1)))
        glass[1].append((i, i + 1, i + 2, i + 3))

    def shed(x0, x1, z0, z1, eave, peak, along="z", ridge=None, foot=-0.4, over=0.55, ends=(True, True), two=None):
        """A gabled shed; its ridge at `ridge` across ( its middle otherwise ), eaves at `eave` or at ( one, other )."""
        L = (z0, z1) if along == "z" else (x0, x1)
        A = (x0, x1) if along == "z" else (z0, z1)
        e = eave if isinstance(eave, tuple) else (eave, eave)
        m = (A[0] + A[1]) / 2 if ridge is None else ridge
        P = (lambda a, y, b: (a, y, b)) if along == "z" else (lambda a, y, b: (b, y, a))
        turn = along == "z"

        def put(skin, *q):
            skin.poly(*(q if turn else q[::-1]))
        for i, a in enumerate(A):                                                     # long walls
            q = [P(a, foot, L[1]), P(a, foot, L[0]), P(a, e[i], L[0]), P(a, e[i], L[1])]
            put(white, *(q if i else q[::-1]))
        for j, b in enumerate(L):
            if ends[j]:
                q = [P(A[0], foot, b), P(A[1], foot, b), P(A[1], e[1], b), P(m, peak, b), P(A[0], e[0], b)]
                put(white, *(q if j else q[::-1]))
        for i, a in enumerate(A):                                                     # slopes, their eaves and their verges
            s = 1 if i else -1
            fall = (peak - e[i]) / abs(a - m)
            out, low = a + s * over, e[i] - fall * over + 0.12
            b0, b1 = L[0] - over, L[1] + over
            q = [P(out, low, b1), P(out, low, b0), P(m, peak + 0.12, b0), P(m, peak + 0.12, b1)]
            put(roof, *(q if i else q[::-1]))
            under = [(x, y - 0.14, z) for x, y, z in q]
            q2 = under[::-1] if i else under
            k.poly(dark, *(q2 if turn else q2[::-1]))
            k.pipe(red, [P(out, low - 0.07, b0), P(out, low - 0.07, b1)], 0.11, 4)
            for b in (b0, b1):
                k.pipe(red, [P(out, low - 0.05, b), P(m, peak + 0.06, b)], 0.15, 4)
        for i, a in enumerate(A):                                                     # corner boards
            for b in L:
                x, _, z = P(a, 0, b)
                k.box(red, (0.2, e[i] - foot, 0.2), (x, foot, z))

    # ---- the great sheds on the river
    shed(-38.3, -12.0, -54.2, 27.6, 7.4, 14.2)
    shed(-12.0, 8.1, -54.2, 25.2, 6.6, 11.6)
    shed(-17.1, -2.0, -67.2, -54.2, 4.6, 7.2)
    shed(8.1, 15.5, -15.6, -8.3, 3.6, 6.4, "x", ends=(False, True))
    shed(8.1, 18.4, -8.3, -2.0, 3.9, 6.2, "x", ends=(False, True))
    # a louvred monitor along the ridge of the larger, and stepped ones on the other
    for x, y, z0, z1, w in ((-25.15, 12.7, -34.0, 6.0, 5.0), (-1.95, 10.3, -20.0, -6.0, 4.2)):
        for e in (-1, 1):
            q = [(x + e * w / 2, y - 1.6, z1), (x + e * w / 2, y - 1.6, z0), (x + e * w / 2, y + 1.7, z0), (x + e * w / 2, y + 1.7, z1)]
            white.poly(*(q if e > 0 else q[::-1]))
            for j in range(5):
                k.box(louvre, (0.12, 0.10, z1 - z0 - 1.2), (x + e * (w / 2 + 0.05), y + 0.35 + 0.24 * j, (z0 + z1) / 2))
            q = [(x + e * (w / 2 + 0.5), y + 1.6, z1 + 0.5), (x + e * (w / 2 + 0.5), y + 1.6, z0 - 0.5), (x, y + 3.0, z0 - 0.5), (x, y + 3.0, z1 + 0.5)]
            roof.poly(*(q if e > 0 else q[::-1]))
            k.pipe(red, [q[0], q[1]], 0.10, 4)
            for a, b in ((q[0], q[3]), (q[1], q[2])):
                k.pipe(red, [a, b], 0.11, 4)
        for z, e in ((z1, 1), (z0, -1)):
            q = [(x - w / 2, y - 1.6, z), (x + w / 2, y - 1.6, z), (x + w / 2, y + 1.75, z), (x, y + 2.95, z), (x - w / 2, y + 1.75, z)]
            white.poly(*(q if e > 0 else q[::-1]))
    # their windows
    river, small, north, north2 = face(-25.15, 27.6, 0, 1), face(-1.95, 25.2, 0, 1), face(-25.15, -54.2, 0, -1), face(-1.95, -54.2, 0, -1)
    for F, half in ((river, 12), (small, 9), (north, 12), (north2, 9)):
        n = 6 if half == 12 else 5
        for i in range(n):
            u = -half + 1.6 + (2 * half - 3.2) * i / (n - 1)
            window(F, u, 1.3)
            window(F, u, 4.5)
        for u in ((-3.2, 0, 3.2) if half == 12 else (-1.6, 1.6)):
            window(F, u, 8.0 if half == 12 else 7.4)
        k.box(red, (2.0, 0.12, 0.2), F(0, 11.0 if half == 12 else 9.6, 0.05))
    west, east = face(-38.3, -13.3, -1, 0), face(8.1, -13.3, 1, 0)
    for i in range(17):
        u = -38 + 4.75 * i
        window(west, u, 1.3)
        window(west, u, 4.6)
        z = -13.3 - u
        if not -17 < z < 22:
            window(east, u, 1.3)
            window(east, u, 4.1)
        elif z > 11:
            window(east, u, 4.1)

    # ---- the way in, on 4th Avenue: the grey gable and the white one
    x, z0, z1 = 34.0, 11.0, -1.9
    m = z0 - PEAK
    shed(8.1, x - 0.02, z1, z0, (NORTH, SOUTH), HIGH, "x", ridge=m, ends=(False, False))
    q = [(0, 0), (WIDE, 0), (WIDE, NORTH), (PEAK, HIGH), (0, SOUTH)]
    front = solid("gable", [(x, y - (0.4 if y == 0 else 0), z0 - u) for u, y in q], [(0, 1, 2, 3, 4)], gable(), lambda _: np.array([(u / WIDE, y / HIGH) for u, y in q]), 20)
    G = face(x, z0, 1, 0)
    k.box(dark, (0.5, 0.18, 0.5), G(7.2, 7.9, 0.5))
    k.pipe(black, [G(4.9, 8.2, 0), G(5.6, 8.3, 1.3)], 0.05, 5)
    F = face(8.1, 4.55, 1, 0)
    for u in (-10.5, -6, -1, 4):
        window(face(21.0, z1, 0, -1), u, 0.9, 1.2, 1.2)
    window(face(31.5, z0, 0, 1), 0, 5.0, 1.1, 1.3)
    shed(12.0, 35.6, 11.0, 20.4, 3.7, 8.3, "x", ends=(True, True))
    W = face(35.6, 15.7, 1, 0)
    for u in (-2.15, 2.15):
        k.box(red, (0.10, 1.75, 3.3), W(u, 1.45, 0.05))
        for t in (-0.75, 0.75):
            window(W, u + t, 1.55, 1.5, 1.55)
    k.box(red, (0.10, 1.5, 1.7), W(0, 5.0, 0.05))
    for j in range(7):
        k.box(louvre, (0.14, 0.09, 1.4), W(0, 5.15 + j * 0.18, 0.09))
    for u in (-9.5, -4.0, 2.0, 7.5):
        window(face(23.5, 20.4, 0, 1), u, 1.3, 1.2, 1.3)
    for px, pz, h in ((22.0, 8.5, 12.6), (26.0, 6.8, 13.4)):                           # stovepipes
        k.pipe(black, [(px, 7.5, pz), (px, h, pz)], 0.24, 10)
        k.turned(black, [(0.32, 0), (0.32, 0.35), (0.0, 0.42)], 10, (px, h, pz))
    for u in (8.6, 10.3):                                                             # blue pumps by the wall, planters
        k.ball(mat("cn_blue", 0x2f6fb0, 0.5), 0.45, G(u, 0.5, 1.2), (1, 1, 1), 10, 7)
        k.pipe(mat("cn_blue", 0x2f6fb0, 0.5), [G(u - 0.55, 0.9, 1.2), G(u + 0.4, 0.45, 1.2)], 0.22, 8)
    k.box(louvre, (1.2, 0.7, 1.2), G(5.4, 0, 1.3))
    k.box(louvre, (0.06, 0.06, 0.06), G(5.4, 0, 1.3))

    # ---- two steel tanks south of them, a stair winding up between
    for cx, cz, r, h in ((26.5, 25.2, 2.75, 9.6), (20.2, 25.0, 2.5, 8.7)):
        k.turned(steel, [(r, -0.4), (r, h), (r - 0.1, h + 0.06), (0.4, h + 0.75), (0.0, h + 0.8)], 32, (cx, 0, cz))
        for y in (0.1, h * 0.33, h * 0.66, h):
            k.turned(steel, [(r, y - 0.06), (r + 0.06, y - 0.05), (r + 0.06, y + 0.05), (r, y + 0.06)], 32, (cx, 0, cz))
        for i in range(20):
            a, b = [math.tau * j / 20 for j in (i, i + 1)]
            k.pipe(black, [(cx + r * math.cos(a), h + 1.05, cz + r * math.sin(a)), (cx + r * math.cos(b), h + 1.05, cz + r * math.sin(b))], 0.03, 4)
            if i % 2 == 0:
                k.pipe(black, [(cx + r * math.cos(a), h, cz + r * math.sin(a)), (cx + r * math.cos(a), h + 1.05, cz + r * math.sin(a))], 0.03, 4)
    for i in range(34):
        a = math.pi * 1.15 + i * 0.075
        r, y = 3.25, 0.28 * (i + 1)
        k.box(black, (0.75, 0.05, 0.30), (26.5 + r * math.cos(a), y, 25.2 + r * math.sin(a)))
        if i % 3 == 0:
            k.pipe(black, [(26.5 + 3.6 * math.cos(a), y, 25.2 + 3.6 * math.sin(a)), (26.5 + 3.6 * math.cos(a), y + 1.0, 25.2 + 3.6 * math.sin(a))], 0.03, 4)
    k.turned(steel, [(0.1, 9.9), (0.75, 10.7), (0.75, 12.0), (0.45, 12.4), (0.45, 12.9), (0.0, 13.0)], 14, (25.6, 0, 25.0))
    k.pipe(mat("cn_green", 0x3f9a78, 0.6), [(28.8, 0, 28.3), (28.8, 9.3, 28.3), (26.6, 10.2, 26.0)], 0.10, 6)

    # ---- the wharf along the water, on its piles, and the flagpole by the way in
    x0, x1, z0, z1 = -40.0, 12.0, 27.6, 33.2
    deck.poly((x0, -0.12, z1), (x1, -0.12, z1), (x1, -0.12, z0), (x0, -0.12, z0))
    for a, b in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x0, z0), (x0, z1))):
        deck.poly((a[0], -0.65, a[1]), (b[0], -0.65, b[1]), (b[0], -0.12, b[1]), (a[0], -0.12, a[1]))
    for i in range(19):
        px = x0 + 0.5 + i * 2.83
        for z in (28.6, 32.7):
            k.pipe(pile, [(px, -5.0, z), (px, -0.2, z)], 0.21, 7)
    for i in range(21):
        k.box(deck, (0.12, 1.05, 0.12), (x0 + 0.1 + i * 2.59, -0.12, z1 - 0.15))
    for y in (0.45, 0.88):
        k.box(deck, (x1 - x0, 0.12, 0.08), ((x0 + x1) / 2, y, z1 - 0.15))
    k.box(louvre, (2.2, 0.55, 2.2), (39.5, -0.1, 7.5))
    k.pipe(mat("cn_pole", 0xd8d9d6, 0.4), [(39.5, 0.4, 7.5), (39.5, 12.6, 7.5)], 0.09, 8, 0.05)
    k.ball(mat("cn_pole", 0xd8d9d6, 0.4), 0.14, (39.5, 12.7, 7.5), (1, 1, 1), 8, 6)

    uv = np.array([(0, 0), (1, 0), (1, 1), (0, 1)] * len(glass[1]), float)
    parts = [front, white.solid("walls"), roof.solid("roofs"), deck.solid("deck"), solid("windows", glass[0], glass[1], panes(), lambda _: uv, 20)]
    parts.append(k.node("cn-kit", 0.01, 1.0, 1, ground=False))
    from lib import join
    from mason import shade
    o = join(parts, name)
    shade(o, 3.5, 0.45, 24, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (33, 5, 9), 20, [(68, 4), (115, 8)], 900)
        look("/tmp/sf/prev/" + name + "-b", (-5, 4, -8), 62, [(35, 26), (205, 20)], 900)
