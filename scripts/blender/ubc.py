"""The Museum of Anthropology at UBC ( Arthur Erickson 1976 ) for City Drive: the great hall's concrete frames, each a pair of
tall posts under a long beam, the front one highest and narrowest and every one behind it lower and wider, with glass between;
then low galleries in steps, the round gallery, the newer north wing and the two Haida houses. The carved poles are left out.
  python ubc.py OUT id [preview]    ( x out to the east side, z south, metres; heading 112 in icon-places.js; the hall looks toward -x, over the pool )
The outline is OpenStreetMap's, heights measured from photos looked at only; concrete and glass are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from grand import grand  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402

# the footprint behind the hall, ( east, north ) turned square to the building, the open side on the left going along
RING = [(-49.3, -53.4), (-45.8, -56.0), (-26.2, -55.9), (-26.2, -59.7), (2.3, -59.7), (2.3, -32.7), (11.6, -32.7), (11.5, -6.3), (35.1, -6.2),
        (35.0, 82.6), (14.6, 82.6), (14.6, 71.1), (-6.4, 71.1), (-6.4, 54.0), (-28.3, 54.0), (-28.3, 37.5), (-32.4, 37.5), (-32.4, 46.3),
        (-43.8, 46.2), (-43.8, 29.8), (-50.8, 29.8), (-50.8, -4.0), (-46.0, -4.0), (-46.0, -53.4)]
LOW = 5.2
MID = -28.7                                                                        # north of the hall's middle line
# the hall's frames: x, the top of the beam, half between the posts' middles
FRAMES = [(-62.7, 15.2, 5.6), (-59.5, 13.7, 9.3), (-56.2, 12.2, 13.0), (-52.9, 10.7, 16.7), (-49.6, 9.2, 20.4), (-46.2, 7.7, 24.0)]


def concrete():
    """Bush-hammered concrete, warm, rubbed darker where rain runs, poured in lifts."""
    N = 768
    rnd = np.random.default_rng(1976)
    y, x = np.mgrid[0:N, 0:N]
    c = np.ones((N, N, 3)) * rgb(0xc2b6a4) * (1 + 0.05 * noise((N, N), 2, 2, rnd) + 0.05 * noise((N, N), 90, 60, rnd))[..., None]
    c *= (1 + 0.035 * np.sin(x * math.tau / 12) * (0.6 + 0.4 * noise((N, N), 30, 3, rnd)))[..., None]
    run = np.clip(0.8 * noise((N, N), 130, 7, rnd) + 0.35 * noise((N, N), 50, 40, rnd) - 0.25, 0, 1)[..., None]
    c += (rgb(0x857d70) - c) * run * 0.45
    joint = np.minimum(y % (N // 2), x % (N // 2)) < 3
    c *= (1 - 0.22 * joint)[..., None]
    return picture("moa_concrete", np.clip(c, 0, 1), 0.93)


def panes():
    """Tall glass with the sky at its top, the dark hall behind it and the hall's lit beams crossing it."""
    H, W = 768, 512
    rnd = np.random.default_rng(4)
    y, x = np.mgrid[0:H, 0:W]
    d = (y / H)[..., None]
    c = rgb(0x9db8c0) * (1 - d) ** 1.3 + rgb(0x4d6064) * (1 - (1 - d) ** 1.3)
    c *= (1 + 0.10 * noise((H, W), 60, 90, rnd))[..., None]
    for i in range(6):                                                              # the beams further in
        at = 60 + i * 92
        band = np.exp(-((y - at) / 6.0) ** 2)[..., None]
        c += (rgb(0xb9bdab) - c) * band * (0.55 - 0.05 * i)
    for i, u in enumerate((70, 190, 330, 440)):                                     # posts standing in the hall
        col = (np.abs(x - u) < 15) & (y > 230 + 60 * (i % 2))
        c[col] += (rgb(0x7a6048) * (1 + 0.25 * np.sin(y / 11.0 + i))[..., None] - c)[col] * 0.5
    c += (rgb(0x6d5a48) - c) * np.clip((y - H * 0.93) / (H * 0.07), 0, 1)[..., None] * 0.6
    return picture("moa_panes", np.clip(c, 0, 1), 0.22, 0.1)


def cedar():
    """Wide split cedar boards on end, gone grey and brown, dark in the gaps."""
    N, boards = 512, 9
    rnd = np.random.default_rng(1962)
    y, x = np.mgrid[0:N, 0:N]
    w = ((x + 3 * noise((N, N), 90, 30, rnd)) * boards / N) % boards
    i, u = w.astype(int) % boards, w % 1
    c = np.ones((N, N, 3)) * rgb(0x6d5847) * (1 + 0.18 * rnd.uniform(-1, 1, boards)[i] + 0.14 * noise((N, N), 90, 2, rnd))[..., None]
    c += (rgb(0x86807a) - c) * np.clip(0.4 + 0.5 * noise((N, N), 110, 14, rnd), 0, 0.8)[..., None]
    c *= (1 - 0.6 * np.clip(1 - np.minimum(u, 1 - u) * N / boards / 2.5, 0, 1))[..., None]
    return picture("moa_cedar", np.clip(c, 0, 1), 0.95)


def pole(k, m, a, b, r, sides):
    """A straight round log between two points."""
    a, b = np.array(a, float), np.array(b, float)
    t = (b - a) / np.linalg.norm(b - a)
    u = np.cross(t, (0, 1, 0) if abs(t[1]) < 0.9 else (1, 0, 0))
    u /= np.linalg.norm(u)
    v = np.cross(t, u)
    ring = [r * (math.cos(math.tau * i / sides) * u + math.sin(math.tau * i / sides) * v) for i in range(sides)]
    for i in range(sides):
        c, d = ring[i], ring[(i + 1) % sides]
        k.poly(m, *[tuple(q) for q in (a + c, a + d, b + d, b + c)])
    k.poly(m, *[tuple(a + c) for c in ring[::-1]])
    k.poly(m, *[tuple(b + c) for c in ring])


def house(k, plank, log, dark, x, n, w, d, eave, ridge):
    """A Haida plank house: low gable to the pool, a round doorway, great logs along the roof with their ends standing out."""
    a = math.radians(21.9)
    e, f = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))                   # along the front; out of the front ( east, north )

    def p(u, y, v):
        return (x + u * e[0] + v * f[0], y, -(n + u * e[1] + v * f[1]))

    LO, h = -5.0, w / 2
    for v, turn in ((d / 2, -1), (-d / 2, 1)):
        plank.poly(*[p(*q, v) for q in ((-h, LO), (h, LO), (h, eave), (0, ridge), (-h, eave))][::turn])
    for u, turn in ((h, -1), (-h, 1)):
        plank.poly(*[p(u, y, v) for y, v in ((LO, -d / 2), (LO, d / 2), (eave, d / 2), (eave, -d / 2))][::-turn])
    out, over = 0.8, d / 2 + 0.7
    rise = (ridge - eave) / h
    for t in (-1, 1):
        q = [p(0, ridge + 0.42, over), p(t * (h + out), eave - out * rise + 0.42, over), p(t * (h + out), eave - out * rise + 0.42, -over), p(0, ridge + 0.42, -over)]
        plank.poly(*(q if t > 0 else q[::-1]))
        low = [(a, b - 0.16, c) for a, b, c in q]
        plank.poly(*(low[::-1] if t > 0 else low))
        for i in (0, 2):
            r = [q[i], low[i], low[i + 1], q[i + 1]]
            k.poly(log, *(r if t < 0 else r[::-1]))
        r = [q[1], low[1], low[2], q[2]]
        k.poly(log, *(r if t < 0 else r[::-1]))
    for u in (-0.92, -0.5, 0.5, 0.92):                                              # the logs that carry the roof
        pole(k, log, *[p(u * h, ridge - abs(u) * h * rise - 0.02, v) for v in (-over - 0.6, over + 0.6)], 0.33, 10)
    for u in (-h, h):
        for v in (-d / 2, d / 2):
            pole(k, log, p(u, LO, v), p(u, eave + 0.1, v), 0.3, 8)
    ring = [p(0.62 * math.cos(math.tau * i / 14), DOWN + 1.05 + 0.85 * math.sin(math.tau * i / 14), d / 2 + 0.06) for i in range(14)]
    k.poly(dark, *ring[::-1])


DOWN = 0.0


def build(name):
    k = Painted()
    conc, clear = Skin(concrete(), 6.4), Skin(panes(), 1)
    pale, dark = mat("moa_pour", 0xbdb1a0, 0.93), mat("moa_shade", 0x5e5a53, 0.95)
    frame, glass, roof = mat("moa_frame", 0x3f4647, 0.6, 0.2), mat("moa_glass", 0x4c6069, 0.15, 0.1), mat("moa_gravel", 0x9b958a, 0.97)
    G = grand(k, conc, pale, dark, glass, frame, frame, pale, lambda s: frame)
    edge = G.edge

    def block(x0, x1, n0, n1, y0, y1):
        """A plain concrete box."""
        z0, z1 = -n1, -n0
        for a, b in (((x0, z0), (x0, z1)), ((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0))):
            conc.poly((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]))
        conc.poly((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0))
        conc.poly((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1))

    def glazed(F, s0, s1, y0, y1, across, up, u0=0.0, u1=1.0):
        """Painted glass in a grid of thin bars."""
        G.sheet(clear, [F(s0, y0), F(s1, y0), F(s1, y1), F(s0, y1)], [(u0, 0), (u1, 0), (u1, 1), (u0, 1)])
        for i in range(across + 1):
            k.box(frame, (0.10, y1 - y0, 0.16), (s0 + (s1 - s0) * i / across, y0, 0.05), F)
        for i in range(1, up):
            k.box(frame, (s1 - s0, 0.08, 0.13), ((s0 + s1) / 2, y0 + (y1 - y0) * i / up, 0.05), F)

    # ---- the great hall, front to back
    DEEP, THICK, BEAM = 2.3, 0.95, 1.95
    for i, (x, top, half) in enumerate(FRAMES):
        under = top - BEAM
        for e in (-1, 1):
            n = MID + e * half
            block(x, x + DEEP, n - THICK / 2, n + THICK / 2, -2.0, under)                 # a post, deep from front to back
        # the beam: a channel, its two sides standing up above its bed
        reach = half + 4.1
        block(x - 0.35, x + 0.25, MID - reach, MID + reach, under, top)
        block(x + DEEP - 0.35, x + DEEP + 0.25, MID - reach, MID + reach, under, top)
        block(x + 0.25, x + DEEP - 0.35, MID - reach + 0.02, MID + reach - 0.02, under + 0.5, top - 0.55)
        F = edge((x + 0.7, -(MID + half)), (x + 0.7, -(MID - half)))
        if i == 0:                                                                 # the great window, a sill beam low across it
            s = half - THICK / 2
            glazed(F, -s, s, 0.1, 2.0, 6, 1, 0.1, 0.9)
            block(x + 0.35, x + 0.95, MID - s, MID + s, 2.0, 2.55)
            glazed(F, -s, s, 2.55, under, 6, 6)
        else:                                                                      # a tall light either side, past the frame before
            inner = FRAMES[i - 1][2] + THICK / 2
            for e in (-1, 1):
                a, b = sorted((e * inner, e * (half - THICK / 2)))
                glazed(F, a, b, 0.1, under, 2, 6, 0.1 + 0.13 * i, 0.45 + 0.1 * i)
        # the glass side between this post and the frame behind, and the sloped glass over
        if i + 1 < len(FRAMES):
            x2, top2, _ = FRAMES[i + 1]
            for e in (-1, 1):
                z = -(MID + e * (half + 0.1))
                S = edge((x + DEEP, z), (x2 + 0.8, z)) if e < 0 else edge((x2 + 0.8, z), (x + DEEP, z))
                w = (x2 + 0.8 - x - DEEP) / 2
                glazed(S, -w, w, 0.1, under, 1, 6, 0.0, 0.2)
            a, b = x + DEEP + 0.25, x2 - 0.35
            z0, z1 = -(MID + half + 3.6), -(MID - half - 3.6)
            k.poly(glass, (a, top - 0.9, z1), (b, top2 - 0.35, z1), (b, top2 - 0.35, z0), (a, top - 0.9, z0))
            for e, z in ((-1, z1), (1, z0)):
                q = [(a, under, z), (b, under, z), (b, top2 - 0.35, z), (a, top - 0.9, z)]
                k.poly(glass, *(q if e < 0 else q[::-1]))
    # what lies behind the last frame
    x = FRAMES[-1][0] + DEEP
    block(x, -20.0, MID - 25.4, MID + 24.0, -2.0, 6.4)

    # ---- the low galleries: concrete walls with a deep band along the top and dark strips of glass
    k.poly(roof, *[(x, LOW, -n) for x, n in RING])
    for i, a in enumerate(RING):
        b = RING[(i + 1) % len(RING)]
        F, long = edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b)
        conc.poly(F(-long / 2, -4, 0), F(long / 2, -4, 0), F(long / 2, LOW, 0), F(-long / 2, LOW, 0))
        for d, turn in ((0.45, 1), (-0.15, -1)):
            conc.poly(*[F(s, y, d) for s, y in ((-long / 2 - 0.45, LOW - 0.9), (long / 2 + 0.45, LOW - 0.9), (long / 2 + 0.45, LOW + 0.9), (-long / 2 - 0.45, LOW + 0.9))][::turn])
        for y, m in ((LOW + 0.9, 1), (LOW - 0.9, -1)):
            q = [F(-long / 2 - 0.45, y, 0.45), F(long / 2 + 0.45, y, 0.45), F(long / 2 + 0.45, y, -0.15), F(-long / 2 - 0.45, y, -0.15)]
            k.poly(pale, *q[::m])
        n = int(long / 7.0)
        for j in range(n):
            s = -long / 2 + long * (j + 0.5) / n
            if (i + j) % 3 == 0:
                glazed(lambda u, y, d=0.0, F=F, s=s: F(s + u, y, d + 0.06), -2.2, 2.2, 0.4, LOW - 1.2, 3, 2, 0.2, 0.6)
            for e in (-1, 1):
                if (i + j) % 3 == 0:
                    k.box(pale, (0.6, LOW - 0.9, 0.7), (s + e * 2.6, 0, 0.2), F)

    # ---- the galleries step up behind the hall: boxes with a strip of glass under a heavy edge
    def raised(x0, x1, n0, n1, y0, high):
        for a, b in (((x0, n1), (x0, n0)), ((x0, n0), (x1, n0)), ((x1, n0), (x1, n1)), ((x1, n1), (x0, n1))):
            F, long = edge((a[0], -a[1]), (b[0], -b[1])), math.dist(a, b)
            k.poly(glass, F(-long / 2 + 0.7, y0, -0.7), F(long / 2 - 0.7, y0, -0.7), F(long / 2 - 0.7, y0 + high, -0.7), F(-long / 2 + 0.7, y0 + high, -0.7))
            n = max(2, round(long / 3.6))
            for j in range(n + 1):
                k.box(pale, (0.55, high, 0.7), (-long / 2 + 0.7 + (long - 1.4) * j / n, y0, -0.55), F)
        block(x0 - 0.4, x1 + 0.4, n0 - 0.4, n1 + 0.4, y0 + high, y0 + high + 1.35)

    raised(-38.0, -8.0, -50.0, -36.0, 6.4, 0.9)
    raised(-38.0, -14.0, -32.0, -10.0, 6.4, 1.6)
    raised(-44.0, -30.0, 0.0, 24.0, LOW, 1.1)
    raised(-10.0, 6.0, -28.0, -12.0, LOW, 1.2)
    raised(-24.0, 0.0, 26.0, 48.0, LOW, 1.3)
    # long rooflights over the newer wing
    raised(6.0, 32.0, 0.0, 16.0, LOW, 1.6)
    for n in (24.0, 35.0, 46.0, 57.0, 68.0):
        block(9.0, 31.0, n - 0.3, n + 0.3, LOW, LOW + 1.9)
        k.poly(glass, (9.0, LOW + 1.8, -n + 0.3), (31.0, LOW + 1.8, -n + 0.3), (31.0, LOW + 0.1, -n + 3.6), (9.0, LOW + 0.1, -n + 3.6))
        for x in (9.0, 31.0):
            q = [(x, LOW, -n + 0.3), (x, LOW, -n + 3.6), (x, LOW + 1.8, -n + 0.3)]
            k.poly(pale, *(q if x < 20 else q[::-1]))
    # the round gallery, with its own light at the top
    at = (-14.0, 0, -8.0)
    k.turned(conc, [(8.6, LOW), (8.6, LOW + 2.4), (8.0, LOW + 2.4), (8.0, LOW + 1.9)], 28, at)
    k.turned(roof, [(8.0, LOW + 1.9), (3.4, LOW + 2.2)], 28, at)
    k.turned(pale, [(3.4, LOW + 2.2), (3.4, LOW + 3.1), (3.0, LOW + 3.1)], 24, at)
    k.turned(glass, [(3.0, LOW + 3.1), (1.8, LOW + 3.8), (0.05, LOW + 4.1)], 24, at)

    # ---- the way in on the east side: the same posts and beams, small, one behind another
    for i in range(4):
        x, h = 11.6 + i * 2.6, 5.6 - i * 0.55
        for n in (-27.5, -17.5):
            block(x, x + 1.4, n - 0.35, n + 0.35, -3.0, h - 1.1)
        block(x - 0.15, x + 0.25, -30.2, -14.8, h - 1.1, h)
        block(x + 1.15, x + 1.55, -30.2, -14.8, h - 1.1, h)
        block(x + 0.25, x + 1.15, -30.2, -14.8, h - 0.95, h - 0.4)
    F = edge((11.7, 27.0), (11.7, 18.0))
    glazed(lambda u, y, d=0.0: F(u, y, d + 0.1), -4.4, 4.4, 0.1, 3.9, 5, 2, 0.2, 0.8)
    k.box(mat("moa_doors", 0x6a4630, 0.7), (3.0, 3.0, 0.2), (0, 0.1, 0.2), F)

    # the Haida house and the mortuary house by the pool
    plank, log = Skin(cedar(), 3.0), mat("moa_log", 0x7d5c43, 0.95)
    house(k, plank, log, dark, -80.8, -79.8, 12.4, 12.0, 2.6, 4.5)
    house(k, plank, log, dark, -69.4, -72.2, 7.0, 6.0, 1.9, 3.1)

    parts = [s.solid("moa-%d" % i) for i, s in enumerate((conc, clear, plank))]
    parts.append(k.node("moa-kit", 0.01, 1.0, 1, ground=False))
    return together(name, parts, 5.0, 0.45, 24)


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    o = build(name)
    export(os.path.join(out, name + ".glb"), [o])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (-50, 5, 28), 45, [(285, 3), (250, 14)], 1000)
        look("/tmp/sf/prev/" + name + "-b", (-76, 1, 76), 26, [(240, 12), (30, 25)], 1000)
