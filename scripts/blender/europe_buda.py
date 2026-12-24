"""Budapest's palace and its great square for City Drive, as europe.py: Buda Castle over the Danube; Heroes' Square, the Hall of Art, the Museum of Fine Arts.
  python europe_buda.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from bronzes import horse, person, rider  # noqa: E402
import europe_berlin  # noqa: E402
from europe_berlin import corinth, tympanum  # noqa: E402
from europe_flanders import wall  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_vienna import eaves, round_pane, urn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated, upright  # noqa: E402
from mason import Kit, around, mix  # noqa: E402
from paris import facing, rail, statue  # noqa: E402
from sculpt import steed  # noqa: E402

TAU = math.tau


# --------------------------------------------------------------------------------- Buda Castle
def buda_castle():
    # x to the Danube (north-east), z downstream; the dome at z = 4.5, a long wing with a mansard roof on either side of it.
    k = Kit()
    M = 4.5
    brick, trim, foot = mat("bc_wall", 0xC08E68, 0.93), mat("bc_trim", 0xDDCFB2, 0.9), mat("bc_foot", 0xB9A88C, 0.94)
    dark, slate, green = mat("bc_dark", 0x39444C, 0.4, 0.2), mat("bc_slate", 0x57504A, 0.9), mat("bc_green", 0x74AE93, 0.75)
    bronze, stone, lead = mat("bc_bronze", 0x668D7B, 0.65, 0.2), mat("bc_stone", 0xCFC4AC, 0.93), mat("bc_lead", 0x7C7870, 0.85)
    H = 19.0

    def front(F, half, n, y1=H, rich=True, base=-4.0, posts=True, far=False):
        """The palace's own front: a stone foot, two storeys of round-headed windows between tall pilasters, a square-headed one over them."""
        wall(k, brick, F, -half, half, base, y1, 0, 5)
        k.box(foot, (2 * half, 0.6 - base, 0.4), (0, base, 0.06), F)
        k.box(trim, (2 * half, 0.4, 0.55), (0, 0.6, 0.1), F)
        bay = 2 * half / n
        for i in range(n):
            s = -half + bay * (i + 0.5)
            if far:
                # (On the sides nobody comes up to: a pale patch and a dark one.)
                for y, h in ((1.9, 3.6), (7.2, 2.6), (13.7, 2.2))[:3 if y1 > 16 else 2]:
                    for m, w, d in ((trim, 1.05, 0.06), (dark, 0.78, 0.13)):
                        k.poly(m, F(s - w, y + 0.8 - w, d), F(s + w, y + 0.8 - w, d), F(s + w, y + h + w - 0.8, d), F(s - w, y + h + w - 0.8, d))
                continue
            if rich:
                round_pane(k, trim, dark, F, s, 1.9, 5.6, 0.9, 0.26, 0, 6)
                round_pane(k, trim, dark, F, s, 7.2, 9.9, 0.78, 0.24, 0, 6)
            else:
                pane(k, trim, dark, F, s, 1.9, 0.85, 3.5, 0.24)
                pane(k, trim, dark, F, s, 7.2, 0.75, 2.6, 0.22, 0, True, False)
            if y1 > 16:
                pane(k, trim, dark, F, s, 13.7, 0.72, 2.2, 0.24)
        if posts:
            for i in range(n + 1):
                s = max(-half + 0.5, min(half - 0.5, -half + bay * i))
                upright(k, trim, F, s, 1.0, 10.6, 0.85, 0, 0.26)
                k.box(trim, (1.25, 0.8, 0.55), (s, 10.4, 0.14), F)
                if y1 > 16:
                    upright(k, trim, F, s, 13.0, y1 - 1.0, 0.7, 0, 0.18)
        eaves(k, trim, F, half, 11.6, 1.0, 0.75)
        eaves(k, trim, F, half, y1 - 0.4, 1.2, 0.95)

    def crest(F, half, y, d=-0.3, step=1.1, each=6.0, far=False):
        if far:
            k.box(trim, (2 * half, 1.1, 0.4), (0, y, d), F)
        else:
            rail(k, trim, F, -half, half, y, 1.15, d, step)
        for s in [-half + 0.3, half - 0.3] + spread(-half, half, each):
            k.box(trim, (0.75, 1.35, 0.6), (s, y, d), F)

    def mansard(x0, x1, z0, z1, y, high=5.4, dormers=True):
        """Dark slate standing steep behind the parapet, a green copper hat on it, little copper windows along it."""
        a, b, c, e = x0 + 1.2, x1 - 1.2, z0 + 1.2, z1 - 1.2
        t = high * 0.6
        ring = lambda q, h: [(a + q, h, c + q), (b - q, h, c + q), (b - q, h, e - q), (a + q, h, e - q)]  # noqa: E731
        k.grid(slate, [ring(0, y), ring(t * 0.55, y + t)], True, 20)
        k.grid(green, [ring(t * 0.55 - 0.25, y + t - 0.1), ring(t * 0.55 - 0.25, y + t + 0.35), ring(min((b - a) / 2 - 0.8, t * 0.55 + 5.4), y + high)], True, 20)
        k.poly(green, *ring(min((b - a) / 2 - 0.8, t * 0.55 + 5.4), y + high))
        if dormers:
            for name, F, half in onto(a, b, c, e):
                for s in spread(-half + 2, half - 2, 4.6):
                    k.box(green, (1.5, 2.0, 1.8), (s, y + 0.5, -0.8), F)
                    k.poly(dark, F(s - 0.42, y + 0.9, 0.13), F(s + 0.42, y + 0.9, 0.13), F(s + 0.42, y + 2.1, 0.13), F(s - 0.42, y + 2.1, 0.13))
                    k.box(green, (1.9, 0.25, 2.1), (s, y + 2.5, -0.7), F)

    G = lambda x, z0, z1, e=1: (facing(x, (z0 + z1) / 2, e, 0), (z1 - z0) / 2)  # noqa: E731
    C = lambda x0, x1, z, e: (facing((x0 + x1) / 2, z, 0, e), (x1 - x0) / 2)  # noqa: E731

    # ---- the two long wings to the river, each with a pillared porch in its middle over an arcade.
    for z0, z1, e in ((-90.0, -31.0, -1), (40.0, 101.0, 1)):
        x0, x1 = -6.0, 29.0
        for (F, half), n in ((G(x1, z0, z1), 14), (C(x0, x1, z0, -1), 8), (C(x0, x1, z1, 1), 8), (G(x0, z0, z1, -1), 14)):
            front(F, half, n, far=F(0, 0, 0).out[0] < 0)
            crest(F, half, H + 0.3, far=F(0, 0, 0).out[0] < 0)
        k.poly(lead, (x0, H + 0.2, z0), (x1, H + 0.2, z0), (x1, H + 0.2, z1), (x0, H + 0.2, z1))
        mansard(x0, x1, z0, z1, H + 0.2)
        F, _ = G(x1, z0, z1)
        w = 12.6
        P = facing(x1 + 3.2, (z0 + z1) / 2, 1, 0)
        k.box(foot, (2 * w, 4.6, 3.2), (0, -4.0, 1.6), F)
        for i in range(8):
            s = mix(-w + 0.8, w - 0.8, i / 7)
            corinth(k, trim, P, s, -0.7, 0.6, 10.7, 0.5, 8)
            if i < 7:
                arched(k, dark, P, s + (w - 0.8) / 7, -3.6, 0.0, 1.2, 0.05, 8)
        k.box(trim, (2 * w + 0.6, 1.3, 3.8), (0, 10.7, 1.7), F)
        k.box(trim, (2 * w + 1.4, 0.35, 4.4), (0, 12.0, 1.8), F)
        rail(k, trim, P, -w, w, 12.35, 1.0, -0.2, 0.85)

    # ---- the lower range downstream, its corner pavilion; the one upstream of the north wing.
    for (F, half), n, y1 in ((G(10.6, 101.0, 148.0), 11, 15.6), (G(-37.0, 128.0, 160.0, -1), 7, 15.6), (G(11.6, 148.0, 160.2), 3, 16.6), (C(-37, 11.6, 160.2, 1), 10, 15.6),
                          (G(4.6, 160.2, 187.0), 5, 12.0), (C(-13.6, 4.6, 187.0, 1), 4, 12.0), (G(-13.6, 160.2, 187.0, -1), 5, 12.0)):
        front(F, half, n, y1, False, -7.0, far=F(0, 0, 0).out[0] < 0)
        crest(F, half, y1 + 0.3, far=F(0, 0, 0).out[0] <= 0)
    k.poly(lead, (-37, 15.8, 101), (11, 15.8, 101), (11, 15.8, 160), (-37, 15.8, 160))
    k.poly(lead, (-13.6, 12.2, 160), (4.6, 12.2, 160), (4.6, 12.2, 187), (-13.6, 12.2, 187))
    slated(k, slate, -34, 7.5, 104, 146, 15.8, 18.4, 6, "z")
    mansard(-1.0, 11.6, 147.6, 160.2, 16.8, 4.2)
    for (F, half), n in ((G(10.0, -152.6, -90.0), 13), (C(-43.0, 10.0, -152.6, -1), 11), (G(-43.0, -152.6, -99.0, -1), 11), (C(-43.0, -6.4, -99.0, 1), 8), (G(-6.4, -99.0, -18.6, -1), 17)):
        x_ = F(0, 0, 0)[0]
        front(F, half, n, 15.6, far=x_ < -40)
        crest(F, half, 15.9, far=x_ < -40)
    k.poly(lead, (-43, 15.8, -152.6), (10, 15.8, -152.6), (10, 15.8, -90), (-6.4, 15.8, -90), (-6.4, 15.8, -99), (-43, 15.8, -99))
    mansard(-43.0, -27.0, -152.6, -99.0, 15.8, 4.4)
    slated(k, slate, -24, 7.5, -150, -101, 15.8, 18.6, 6, "z")

    # ---- behind: the court of the lions, and the library that closes it to the west; a gateway into it from the north, open to drive through.
    X0, X1, Z0, Z1 = -62.0, -14.0, 38.0, 97.0
    for (F, half), n in ((G(-116.0, 17.0, 128.0, -1), 25), (C(-116.0, -37.0, 128.0, 1), 17)):
        front(F, half, n, H, False, -9.0, far=True)
        crest(F, half, H + 0.3, far=True)
    F, half = C(-116.0, -62.0, 17.0, -1)
    front(F, half, 11)
    crest(F, half, H + 0.3)
    for (F, half), n in ((G(X0, Z0, Z1, 1), 13), (C(X0, X1, Z1, -1), 10), (G(X1, Z0, Z1, -1), 13)):
        front(F, half, n, far=True)
        crest(F, half, H + 0.3, far=True)
    for z, e, x0, x1 in ((16.2, -1, -62.0, -7.4), (Z0, 1, X0, X1)):
        F, half = C(x0, x1, z, e)
        gate = (-50.0 - (x0 + x1) / 2) * (-e)
        for s0, s1 in ((-half, gate - 3.6), (gate + 3.6, half)):
            c, h = (s0 + s1) / 2, (s1 - s0) / 2
            Q = facing((x0 + x1) / 2 - c * e, z, 0, e)
            if h > 1:
                front(Q, h, max(1, round(2 * h / 4.4)), far=e > 0)
        k.arch(trim, F, gate - 3.6, gate + 3.6, 0, 11.0, gate, 2.9, 5.2, None, 1.6, 10, (0.6, 0.35))
        wall(k, brick, F, gate - 3.6, gate + 3.6, 11.0, H, 0, 4)
        pane(k, trim, dark, F, gate, 13.7, 0.9, 2.4, 0.24)
        crest(F, half, H + 0.3, far=e > 0)
    for x, e in ((-52.9, 1), (-47.1, -1)):
        F, half = G(x, 17.6, 36.6, e)
        wall(k, foot, F, -half, half, -1, 5.2, 0, 4)
    k.grid(foot, [[(-50 - 2.9 * math.cos(math.pi * i / 8), 5.2 + 2.9 * math.sin(math.pi * i / 8), z) for i in range(9)] for z in (17.6, 27, 36.6)], angle=60)
    for x0, x1, z0, z1 in ((-116, X0, 17, 128), (X0, X1, Z1, 128), (X0, -7.4, 16.2, Z0), (X1, -6, Z0, 101)):
        k.poly(lead, (x0, H + 0.2, z0), (x1, H + 0.2, z0), (x1, H + 0.2, z1), (x0, H + 0.2, z1))
    mansard(-112, -66, 20, 125, H + 0.2, 5.4, False)
    slated(k, slate, -60, -9, 19, 35, H + 0.2, H + 3.4, 6, "x")
    # (The king and his hunt, in bronze, in a niche of the court's south wall.)
    F = facing(-24.0, 16.2, 0, -1)
    k.box(trim, (13.0, 12.6, 0.9), (0, 0, 0.4), F)
    arched(k, foot, F, 0, 1.2, 10.4, 2.9, 0.92, 10)
    hoop(k, trim, F, 0, 7.5, 3.0, 0.6, 0.85, 1.3, 12)
    for s in (-5.4, -4.1, 4.1, 5.4):
        corinth(k, trim, F, s, 1.5, 0.8, 11.2, 0.42, 8)
    k.box(trim, (13.6, 1.4, 2.6), (0, 11.2, 1.0), F)
    k.box(stone, (12.0, 0.9, 6.0), (0, 0, 4.0), F)
    for s, y, d, q in ((0, 4.6, 2.2, 2.9), (-2.6, 2.4, 3.4, 2.4), (2.5, 2.4, 3.6, 2.4), (-4.6, 0.9, 4.6, 2.2), (4.7, 0.9, 4.8, 2.2)):
        k.box(stone, (2.6, y - 0.5, 2.4), (s, 0.4, d), F)
        x, _, z = F(s, 0, d)
        statue(k, bronze, (x, y - 0.1, z), q, -math.pi / 2, triangles=260)

    # ---- between the wings and the dome: a tall colonnade, an upper storey standing back over it.
    for z0, z1 in ((-31.0, M - 11.7), (M + 11.7, 40.0)):
        F, half = G(10.6, z0, z1)
        n = 6
        wall(k, brick, F, -half, half, -4, 17.2, 0, 5)
        for i in range(n):
            s = -half + 2 * half / n * (i + 0.5)
            round_pane(k, trim, dark, F, s, 1.2, 4.6, 0.85, 0.24, 0, 6)
            round_pane(k, trim, dark, F, s, 6.0, 8.5, 0.75, 0.22, 0, 6)
            pane(k, trim, dark, F, s, 12.9, 0.75, 2.2, 0.24)
            upright(k, trim, F, s - half / n, 12.2, 16.4, 0.6, 0, 0.2) if i else None
        eaves(k, trim, F, half, 16.8, 1.1, 0.9)
        crest(F, half, 17.4)
        P = facing(15.6, (z0 + z1) / 2, 1, 0)
        k.box(foot, (2 * half, 4.6, 5.4), (0, -4.0, 2.7), F)
        for i in range(n + 1):
            corinth(k, trim, P, max(-half + 0.7, min(half - 0.7, -half + 2 * half / n * i)), -0.8, 0.6, 9.2, 0.48, 8)
        k.box(trim, (2 * half, 1.5, 5.4), (0, 9.2, 2.7), F)
        k.box(trim, (2 * half, 0.35, 6.2), (0, 10.7, 3.0), F)
        rail(k, trim, P, -half, half, 11.05, 1.05, -0.3, 1.1)
        for s in spread(-half, half, 4.0):
            k.box(trim, (0.7, 1.25, 0.6), (s, 11.05, -0.3), P)
    for z0, z1 in ((-31.0, M - 11.7), (M + 11.7, 40.0)):
        k.poly(lead, (-6.4, 17.3, z0), (10.6, 17.3, z0), (10.6, 17.3, z1), (-6.4, 17.3, z1))
    front(*G(-6.4, -18.6, 16.2, -1), 7, 17.2, posts=False)

    # ---- the dome's own block: a porch of six columns and a pediment, an attic, the drum with its paired columns, the green dome.
    a0, a1 = -7.4, 16.0
    for name, F, half in onto(a0, a1, M - 11.7, M + 11.7):
        wall(k, stone if name == "E" else brick, F, -half, half, -4, 20.0, 0, 5)
        eaves(k, trim, F, half, 16.9, 1.2, 1.0)
        k.box(trim, (2 * half + 0.6, 0.6, 0.6), (0, 19.6, 0.1), F)
        if name != "E":
            for s in spread(-half, half, 3.9):
                pane(k, trim, dark, F, s, 12.9, 0.75, 2.2, 0.24)
    k.poly(trim, (a0, 20.2, M - 11.7), (a1, 20.2, M - 11.7), (a1, 20.2, M + 11.7), (a0, 20.2, M + 11.7))
    F = facing(a1, M, 1, 0)
    P = facing(a1 + 4.2, M, 1, 0)
    k.box(foot, (19.6, 4.6, 5.0), (0, -4.0, 2.5), F)
    k.box(foot, (15.0, 0.4, 2.0), (0, 0.0, 6.0), F)
    for s in (-8.6, -5.2, -1.75, 1.75, 5.2, 8.6):
        corinth(k, trim, P, s, -0.6, 0.6, 9.2, 0.55, 10)
    for s in (-6.9, -3.45, 0, 3.45, 6.9):
        round_pane(k, trim, dark, F, s, 1.2, 8.2, 1.1, 0.26)
    k.box(trim, (19.4, 1.5, 4.6), (0, 9.2, 2.2), F)
    k.box(trim, (20.6, 0.4, 5.6), (0, 10.7, 2.4), F)
    europe_berlin.k_roof[0] = lead
    tympanum(k, stone, trim, P, 9.6, 11.1, 4.0, 0.3, 4.4, 5)
    for s in (-9.9, 9.9):
        upright(k, trim, F, s, 0.6, 16.0, 1.2, 0, 0.3)
        pane(k, trim, dark, F, s * 1.0, 12.9, 0.7, 2.2, 0.22)
    x, R = 4.3, 8.3
    k.turned(trim, [(10.9, 20.1), (10.9, 21.4), (10.4, 21.7), (9.9, 21.7)], 32, (x, 0, M), angle=20)
    k.turned(stone, [(R, 21.6), (R, 34.2)], 32, (x, 0, M), angle=30)
    for i in range(8):
        F = around(TAU * i / 8, R, 0, x, M)
        round_pane(k, trim, dark, F, 0, 22.8, 26.2, 0.85, 0.26, 0.05, 8)
        pane(k, trim, dark, F, 0, 27.4, 0.65, 1.7, 0.22, 0.05)
        k.box(trim, (3.2, 0.28, 0.35), (0, 26.9, 0.1), F)
        arched(k, dark, F, 0, 32.0, 33.2, 0.6, 0.1, 8)
        F = around(TAU * (i + 0.5) / 8, R, 0, x, M)
        for s in (-0.95, 0.95):
            corinth(k, trim, F, s, 1.35, 21.7, 30.0, 0.46, 8)
        k.box(trim, (3.2, 1.0, 2.6), (0, 30.0, 0.9), F)
        k.box(trim, (3.7, 0.35, 3.0), (0, 31.0, 0.9), F)
        k.box(trim, (2.6, 2.4, 0.8), (0, 31.4, 0.2), F)
    k.turned(trim, [(R, 29.9), (R + 0.5, 30.1), (R + 0.5, 30.9), (R + 1.0, 31.1), (R + 1.0, 31.4), (R + 0.1, 31.5)], 32, (x, 0, M), angle=20)
    k.turned(trim, [(R, 33.6), (R + 0.3, 33.8), (R + 0.75, 34.3), (R + 0.75, 34.6), (R + 0.1, 34.8)], 32, (x, 0, M), angle=20)
    curve = [(8.35 * math.cos(t) + 0.02, 34.7 + 11.4 * math.sin(t)) for t in [math.pi / 2 * i / 9 for i in range(9)]]
    k.turned(green, curve, 32, (x, 0, M), angle=60)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        k.pipe(green, [(x + math.cos(a) * (r + 0.04), h, M + math.sin(a) * (r + 0.04)) for r, h in curve], 0.17, 4, caps=False)
    k.turned(green, [(2.0, 45.6), (2.1, 46.3), (1.5, 46.6), (1.3, 47.4), (1.9, 47.7), (2.0, 48.3), (1.2, 48.8), (0.6, 49.3), (0.16, 49.8), (0.05, 53.0)], 16, (x, 0, M), angle=35)

    # ---- on the terrace before it: Prince Eugene on his horse, the balustrade over the river.
    X = 27.2
    for y, w, l in ((-1.0, 8.0, 8.4), (0.0, 6.0, 7.0)):
        k.box(stone, (l, 1.0, w), (X, y, M))
    k.box(trim, (5.2, 4.4, 3.0), (X, 1.0, M))
    k.box(trim, (5.8, 0.5, 3.6), (X, 5.3, M))
    horse(k, bronze, (X, 5.8, M), 0.0, 1.5)
    rider(k, bronze, (X, 5.8, M), 0.0, 1.5, arm=0.7)
    for e in (-1, 1):
        statue(k, bronze, (X + 1.0, 1.0, M + e * 2.6), 2.2, e * 1.2, triangles=200)
    F, half = G(47.0, -30.0, 39.0)
    k.box(foot, (2 * half, 5.4, 0.9), (0, -5.0, 0), F)
    rail(k, trim, F, -half, half, 0.4, 1.05, 0, 1.1)
    for s in spread(-half, half, 5.8):
        k.box(trim, (0.8, 1.3, 0.8), (s, 0.4, 0), F)
    return k.node("buda-castle", 8.0, 0.5, 12)


# --------------------------------------------------------------------------------- Heroes' Square
def heroes_square():
    # x to the city down the avenue (south-west), the park behind; the column in the middle, a curved colonnade either side behind it.
    k = Kit()
    stone, trim, foot = mat("hs_stone", 0xE0CDA2, 0.92), mat("hs_trim", 0xEBDCB8, 0.9), mat("hs_foot", 0xD9CDB3, 0.93)
    bronze = mat("hs_bronze", 0x74A590, 0.7, 0.15)

    # ---- the column, on its plinth of steps; Gabriel at the top with the crown and the cross.
    ring = lambda w: [(w, -w * 0.62), (w * 0.62, -w), (-w * 0.62, -w), (-w, -w * 0.62), (-w, w * 0.62), (-w * 0.62, w), (w * 0.62, w), (w, w * 0.62)]  # noqa: E731
    for w, y0, y1 in ((9.4, 0, 0.35), (8.8, 0.35, 0.7), (8.2, 0.7, 2.9), (8.5, 2.9, 3.25)):
        k.grid(foot, [[(x, y, z) for x, z in ring(w)] for y in (y0, y1)], True, 20)
        k.poly(foot, *[(x, y1, z) for x, z in ring(w)])
    k.box(stone, (6.0, 1.0, 6.0), (0, 3.2, 0))
    k.box(stone, (5.2, 5.4, 5.2), (0, 4.2, 0))
    for y, w, h in ((8.7, 5.7, 0.35), (9.6, 5.9, 0.3), (9.9, 6.5, 0.5)):
        k.box(trim, (w, h, w), (0, y, 0))
    for a, c in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(2.6 * a, 2.6 * c, a, c)
        k.box(trim, (3.6, 3.4, 0.12), (0, 4.9, 0.05), F)
        for s in (-3.0, 3.0):
            k.pipe(bronze, [F(s, 9.7, 0.1), F(s, 9.9, 0.7), F(s, 10.5, 1.0)], [0.28, 0.22, 0.05], 5)
    n = 40
    flute = lambda r, y: [(math.cos(TAU * i / n) * r * (1 - 0.055 * (i % 2)), y, math.sin(TAU * i / n) * r * (1 - 0.055 * (i % 2))) for i in range(n)]  # noqa: E731
    k.turned(trim, [(1.9, 10.4), (1.95, 10.7), (1.75, 11.0), (1.5, 11.2)], 24, (0, 0, 0), angle=30)
    k.grid(stone, [flute(1.4, 11.1), flute(1.38, 17), flute(1.18, 27.6)], True, 30)
    k.turned(trim, [(1.2, 27.5), (1.35, 27.7), (1.2, 27.9)], 20, (0, 0, 0))
    leaf = lambda r, y, q: [(math.cos(TAU * i / 16) * r * (1 + q * (i % 2)), y, math.sin(TAU * i / 16) * r * (1 + q * (i % 2))) for i in range(16)]  # noqa: E731
    k.grid(bronze, [leaf(1.15, 27.8, 0), leaf(1.55, 28.7, 0.18), leaf(1.25, 28.8, 0), leaf(1.95, 29.8, 0.25), leaf(1.6, 29.9, 0)], True, 25)
    k.box(bronze, (3.7, 0.4, 3.7), (0, 29.9, 0))
    k.ball(bronze, 0.75, (0, 30.8, 0), segs=12, rings=8)
    person(k, bronze, (0, 31.3, 0), 0.0, 4.3, ((0.12, 1.14, 0.3), (0.12, 1.12, -0.3)), 0.05, True, 1.5)
    k.pipe(bronze, [(0.5, 36.0, 1.35), (0.5, 37.2, 1.35)], 0.05, 4)
    for y, w in ((36.6, 0.55), (36.95, 0.36)):
        k.box(bronze, (0.08, 0.08, w), (0.5, y, 1.35))
    k.turned(bronze, [(0.34, 0), (0.36, 0.25), (0.05, 0.42)], 8, (0.5, 36.0, -1.35))

    # ---- the seven chieftains riding round its foot.
    riders = ((6.6, 0.0, 0.0, 1.62), (4.9, 3.7, 0.35, 1.46), (4.9, -3.7, -0.35, 1.46), (1.4, 5.5, 0.9, 1.46), (1.4, -5.5, -0.9, 1.46), (-2.8, 5.4, 1.25, 1.42), (-2.8, -5.4, -1.25, 1.42))
    for i, (x, z, a, size) in enumerate(riders):
        horse(k, bronze, (x, 3.25, z), a, size, 1.0 if i % 2 else 0.7)
        P = rider(k, bronze, (x, 3.25, z), a, size, i % 3 == 1, 0.2 + 0.3 * (i % 3))
        # (Their cloaks, a feather in the cap, a spear or a mace.)
        k.grid(bronze, [[P(-0.16 - 0.1 * q, 2.4 - 0.75 * q, e * (0.2 + 0.2 * q)) for e in (-1, -0.4, 0.4, 1)] for q in (0, 0.5, 1.0)], angle=60)
        k.pipe(bronze, [P(-0.02, 2.76, 0), P(-0.12, 3.02, 0.05), P(-0.22, 3.12, 0.08)], [0.05, 0.04, 0.01], 4)
        if i in (1, 4, 5):
            k.pipe(bronze, [P(0.35, 0.9, -0.42), P(0.42, 3.1, -0.42)], 0.03 * size, 4)
    # ---- the heroes' stone in front, a low chain round it.
    k.box(trim, (3.4, 0.55, 5.2), (15.0, 0, 0))
    for a, c in ((-4, -5), (-4, 0), (-4, 5), (4, -5), (4, 5), (4, 0), (0, -5), (0, 5)):
        k.box(foot, (0.4, 0.9, 0.4), (15 + a, 0, c))

    # ---- a colonnade: a wall with green reliefs, seven kings standing on it between coupled columns, a pier at each end.
    A, B, X, Z = 20.0, 30.0, -6.0, 12.0

    def along(t):
        """A spot on the curve and which way is out ( to the back )."""
        x, z = X - A * math.sin(t), Z + B * math.cos(t)
        nx, nz = -math.sin(t) / A, math.cos(t) / B
        q = math.hypot(nx, nz)
        return x, z, nx / q, nz / q

    # (Even steps along the curve.)
    fine = [along(math.pi / 2 * i / 200) for i in range(201)]
    run = [0.0]
    for p, q in zip(fine, fine[1:]):
        run.append(run[-1] + math.dist(p[:2], q[:2]))
    at = lambda u: fine[min(range(201), key=lambda i: abs(run[i] - u * run[-1]))]  # noqa: E731
    for e in (-1, 1):
        def sweep(m, u0, u1, sec, parts=28, closed=True):
            k.grid(m, [[(p[0] + p[2] * d, y, e * (p[1] + p[3] * d)) for d, y in sec] for p in [at(mix(u0, u1, i / parts)) for i in range(parts + 1)]], closed, 25)  # noqa: B023
        sweep(foot, 0, 1, [(-2.6, 0), (-2.6, 0.5), (-2.0, 0.6), (-2.0, 2.6), (-2.25, 2.7), (-2.25, 3.0), (2.25, 3.0), (2.25, 2.7), (2.0, 2.6), (2.0, 0)])
        sweep(trim, 0, 1, [(-1.7, 9.5), (-1.7, 10.4), (-1.95, 10.5), (-1.95, 11.2), (-2.6, 11.7), (-2.6, 12.0), (-1.6, 12.3), (1.6, 12.3), (2.6, 12.0), (2.6, 11.7), (1.95, 11.2), (1.95, 10.5), (1.7, 10.4), (1.7, 9.5)])
        u0, u1 = 0.085, 0.915
        for i in range(8):
            x, z, nx, nz = at(mix(u0, u1, i / 7))
            F = facing(x, e * z, -nx, -e * nz)
            for d in (-1.15, 1.15):
                k.column(stone, F, 0, d, 3.0, 9.5, 0.44, 10)
            if i < 7:
                x, z, nx, nz = at(mix(u0, u1, (i + 0.5) / 7))
                F = facing(x, e * z, -nx, -e * nz)
                k.box(trim, (1.5, 0.55, 1.5), (0, 3.0, 0.9), F)
                a = math.atan2(-e * nz, -nx)
                bx, _, bz = F(0, 0, 0.9)
                statue(k, bronze, (bx, 3.55, bz), 2.75, a, triangles=300)
                k.box(bronze, (2.6, 1.25, 0.14), (0, 1.0, 2.0), F)
                for s in (-0.8, 0, 0.8):
                    k.ball(bronze, 0.36, F(s, 1.6, 2.02), (0.6, 1.2, 0.6), 6, 5)
        # The pier at the outer end, the one by the axis; on them Work and Knowledge, War and Peace.
        for u, w, high in ((0.0, 5.0, 13.0), (1.0, 5.4, 12.6)):
            x, z, nx, nz = at(u)
            F = facing(x, e * z, -nx, -e * nz)
            k.box(foot, (w + 1.4, 0.6, w + 1.4), (0, 0, 0), F)
            k.box(foot, (w + 0.6, 2.4, w + 0.6), (0, 0.6, 0), F)
            k.box(stone, (w, high - 4.4, w), (0, 3.0, 0), F)
            for y, q, h in ((high - 1.4, 0.4, 0.5), (high - 0.9, 0.9, 0.4), (high - 0.5, 1.7, 0.5)):
                k.box(trim, (w + q, h, w + q), (0, y, 0), F)
            cx, cz = x, e * z
            if u:
                # (Columns stand before the inner ones; a round base carries a chariot.)
                for s in (-1.9, 1.9):
                    k.column(stone, F, s, w / 2 + 0.75, 3.0, high - 1.4, 0.42, 10)
                k.box(trim, (w + 0.6, 1.8, 2.2), (0, high - 1.4, w / 2 + 0.5), F)
                k.box(foot, (w + 1.2, 3.0, 2.0), (0, 0, w / 2 + 0.6), F)
                k.turned(trim, [(2.5, high), (2.5, high + 1.2), (2.75, high + 1.4), (2.75, high + 1.7), (0.1, high + 1.75)], 20, (cx, 0, cz), angle=25)
                y = high + 1.75
                turn = -e * math.pi / 2
                f = lambda a, b, c, cx=cx, cz=cz, turn=turn, y=y: (cx + a * math.cos(turn) - c * math.sin(turn), y + b, cz + a * math.sin(turn) + c * math.cos(turn))  # noqa: E731
                for c in (-0.75, 0.75):
                    steed(k, bronze, f(1.1, 0, c), 3.1, turn, "rear" if e < 0 else "walk", 520)
                k.box(bronze, (1.3, 0.9, 1.7), f(-1.5, 0.45, 0))
                for c in (-1.0, 1.0):
                    k.pipe(bronze, [f(-1.5, 0.62, c - 0.08), f(-1.5, 0.62, c + 0.08)], 0.62, 10)
                person(k, bronze, f(-1.5, 0.9, 0), turn, 2.5, ((0.45, 0.95, 0.2), (0.2, 1.0, -0.4)), wings=0.9 if e > 0 else 0.0)
            else:
                k.box(trim, (3.4, 1.3, 3.4), (0, high, 0), F)
                k.box(trim, (2.6, 0.8, 2.6), (0, high + 1.3, 0), F)
                a = math.atan2(-e * nz, -nx)
                for s, q in ((-0.6, 3.0), (0.65, 2.7)):
                    bx, _, bz = F(s, 0, 0.1)
                    person(k, bronze, (bx, high + 2.1, bz), a + s * 0.5, q, ((0.3, 0.85 if s < 0 else 0.5, 0.25), (0.25, 0.5, -0.3)), 0.06, s > 0)
    return k.node("heroes-square", 6.0, 0.5, 14)


# --------------------------------------------------------------------------------- the Hall of Art
def mucsarnok():
    # x over the square (north-west): red brick banded with majolica, a porch of six pale columns with gilt capitals, a mosaic in its gable.
    k = Kit()
    brick, trim, band = mat("mc_brick", 0xA85C43, 0.93), mat("mc_trim", 0xDCC79A, 0.88), mat("mc_band", 0xC98D63, 0.9)
    foot, dark, roof = mat("mc_foot", 0xC9BCA2, 0.94), mat("mc_dark", 0x2F2B2A, 0.45, 0.15), mat("mc_roof", 0x4F5557, 0.85)
    pale, gold, field = mat("mc_pale", 0xE2DCCB, 0.85), mat("mc_gold", 0xD9A63A, 0.45, 0.4), mat("mc_field", 0xC59A45, 0.7)
    inks = [mat("mc_" + n, c, 0.8) for n, c in (("red", 0xA23A2C), ("blue", 0x3D5C86), ("green", 0x5E7B4C), ("white", 0xE8DDC6), ("rose", 0xC98B74))]
    H = 11.6

    def side(F, half, n, y1=H, doors=()):
        wall(k, brick, F, -half, half, -1.0, y1, 0, 4)
        k.box(foot, (2 * half + 0.3, 2.3, 0.4), (0, -1.0, 0.1), F)
        k.box(trim, (2 * half + 0.2, 0.35, 0.4), (0, 6.6, 0.08), F)
        k.poly(band, F(-half, 7.1, 0.09), F(half, 7.1, 0.09), F(half, y1 - 1.9, 0.09), F(-half, y1 - 1.9, 0.09))
        k.box(trim, (2 * half + 0.2, 0.3, 0.36), (0, y1 - 1.9, 0.08), F)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            if y1 > 8:
                pane(k, trim, dark, F, s, 2.4, 0.85, 2.7, 0.34)
            pane(k, trim, dark, F, s, 7.5, 0.6, 1.5, 0.2, 0.08, True, False)
            for e in (-1, 1):
                x = s + e * half / n * 0.62
                k.poly(trim, *[F(x + 0.5 * math.cos(TAU * j / 8), 8.2 + 0.5 * math.sin(TAU * j / 8), 0.14) for j in range(8)])
                k.poly(brick, *[F(x + 0.3 * math.cos(TAU * j / 8), 8.2 + 0.3 * math.sin(TAU * j / 8), 0.18) for j in range(8)])
        for e in (-1, 1):
            upright(k, trim, F, e * (half - 0.35), 1.3, y1 - 0.6, 0.7, 0, 0.2)
        eaves(k, trim, F, half, y1 - 0.4, 1.2, 0.95)

    # The front range, its ends; the galleries behind, lower; the round end to the park.
    for z0, z1 in ((-24.8, -11.7), (11.9, 26.4)):
        F = facing(40.0, (z0 + z1) / 2, 1, 0)
        side(F, (z1 - z0) / 2, 3)
    for z, e in ((-24.8, -1), (26.4, 1)):
        side(facing(33.4, z, 0, e), 6.6, 3)
    side(facing(26.8, 0.8, -1, 0), 25.6, 8)
    slated(k, roof, 26.2, 40.6, -25.6, 27.2, H + 0.4, H + 3.6, 0, "z")
    for z, e in ((-25.2, -1), (26.8, 1)):
        k.poly(brick, (26.8, H + 0.4, z), (40, H + 0.4, z), (33.4, H + 3.4, z))
    for z in spread(-23, -13, 2.4) + spread(13, 25, 2.4):
        k.poly(dark, (35.4, H + 3.05, z - 0.95), (38.6, H + 1.5, z - 0.95), (38.6, H + 1.5, z + 0.95), (35.4, H + 3.05, z + 0.95))
    for z, e in ((-19.1, -1), (22.2, 1)):
        side(facing(5.4, z, 0, e), 21.6, 9, 10.4)
    for z, e in ((-22.7, -1), (27.0, 1)):
        side(facing(-23.4, z, 0, e), 6.8, 3, 10.8)
        for x, q in ((-16.4, 1), (-30.2, -1)):
            zz = sorted((z, z - e * 4.2))
            side(facing(x, sum(zz) / 2, q, 0), 2.1, 1, 10.8)
    slated(k, roof, -30, 27, -19.6, 22.8, 10.8, 15.0, 6, "x")
    slated(k, roof, -30.8, -15.8, -23.4, 27.6, 11.0, 14.4, 6, "z")
    for i in range(9):
        a = math.pi / 2 + math.pi * (i + 0.5) / 9
        F = around(a, 20.4, 0, -31.0, 1.6)
        h = 20.4 * math.tan(math.pi / 18)
        wall(k, brick, F, -h, h, -1, 10.2, 0, 4)
        k.box(foot, (2 * h + 0.2, 2.3, 0.4), (0, -1, 0.1), F)
        round_pane(k, trim, dark, F, 0, 2.6, 7.8, 1.5, 0.4)
        eaves(k, trim, F, h, 9.8, 1.0, 0.8)
        k.poly(roof, F(-h, 10.6, 0), F(h, 10.6, 0), (-31.0, 14.4, 1.6))

    # ---- the porch.
    Z = -0.4
    F = facing(50.6, Z, 1, 0)
    k.box(foot, (24.0, 2.7, 12.0), (0, -1.0, -5.6), F)
    for i in range(6):
        k.box(foot, (18.0 - 0.0 * i, 0.29, 0.4), (0, 1.7 - 0.29 * (i + 1), 0.6 + 0.38 * i), F)
        k.box(foot, (18.0, 1.7 - 0.29 * i + 0.6, 0.4), (0, -0.89, 0.6 + 0.38 * i), F)
    T = 12.5
    for d in (-0.9, -6.0):
        for i in range(6):
            if d < -1 and 0 < i < 5:
                continue
            s = -10.6 + 21.2 * i / 5
            r = 0.72
            k.turned(pale, [(r * 1.35, 1.7), (r * 1.35, 2.0), (r * 1.1, 2.2), (r, 2.4), (r, 6), (r * 0.86, T - 1.9)], 14, (F(s, 0, d)[0], 0, F(s, 0, d)[2]), angle=40)
            q = lambda w, y, leaf=0.0, s=s, d=d: [F(s + math.cos(TAU * j / 12) * w * (1 + leaf * (j % 2)), y, d + math.sin(TAU * j / 12) * w * (1 + leaf * (j % 2))) for j in range(12)]  # noqa: E731
            k.grid(gold, [q(r * 0.88, T - 1.9), q(r * 1.15, T - 1.25, 0.2), q(r * 0.95, T - 1.15), q(r * 1.45, T - 0.35, 0.2), q(r * 1.1, T - 0.25)], True, 25)
            k.box(gold, (2.3, 0.26, 2.3), (s, T - 0.26, d), F)
    back = facing(40.2, Z, 1, 0)
    wall(k, brick, back, -11.4, 11.4, 1.7, T, 0, 4)
    k.box(trim, (4.6, 7.0, 0.5), (0, 1.7, 0.2), back)
    arched(k, dark, back, 0, 1.8, 6.4, 1.3, 0.5, 10)
    for s0, s1 in ((-10.4, -3.6), (-2.9, 2.9), (3.6, 10.4)):
        k.poly(field, back(s0, 9.2, 0.1), back(s1, 9.2, 0.1), back(s1, 11.8, 0.1), back(s0, 11.8, 0.1))
        for i, s in enumerate(spread(s0 + 0.4, s1 - 0.4, 0.8)):
            m = inks[(i * 3 + int(s0)) % 5]
            k.poly(m, back(s - 0.28, 9.3, 0.16), back(s + 0.28, 9.3, 0.16), back(s + 0.12, 11.1, 0.16), back(s - 0.12, 11.1, 0.16))
    k.box(trim, (23.6, 1.9, 11.2), (0, T, -5.2), F)
    k.poly(band, F(-11.8, T + 0.5, 0.45), F(11.8, T + 0.5, 0.45), F(11.8, T + 1.5, 0.45), F(-11.8, T + 1.5, 0.45))
    k.box(trim, (25.4, 0.6, 12.6), (0, T + 1.9, -5.4), F)
    n = 30
    for i in range(n):
        k.box(trim, (0.4, 0.35, 0.5), (mix(-12.0, 12.0, (i + 0.5) / n), T + 1.55, 0.6), F)
    y, rise = T + 2.5, 4.7
    k.poly(field, F(-12.8, y, 0.1), F(12.8, y, 0.1), F(0, y + rise + 0.3, 0.1))
    for e in (-1, 1):
        k.add(trim, [F(e * 12.8, y, 0.95), F(e * 12.8, y + 0.8, 0.95), F(0, y + rise + 0.9, 0.95), F(0, y + rise, 0.95), F(e * 12.8, y + 0.8, 0), F(0, y + rise + 0.9, 0), F(e * 12.8, y, 0), F(0, y + rise, 0)], [(0, 1, 2, 3), (1, 4, 5, 2), (0, 3, 7, 6)], 20)
        k.poly(brick, F(e * 12.8, y + 0.8, -11.6), F(0, y + rise + 0.9, -11.6), F(0, y, -11.6), F(e * 12.8, y, -11.6))
        k.grid(roof, [[F(e * 12.8, y + 0.8, d), F(0, y + rise + 0.9, d)] for d in (0.4, -17)], angle=20)
        k.turned(gold, [(0.2, 0), (0.75, 0.5), (0.8, 1.2), (0.3, 1.9), (0.02, 2.1)], 7, F(e * 12.2, y + 0.9, 0.2), (1, 0.45), angle=30)
    k.turned(gold, [(0.3, 0), (0.9, 0.6), (0.85, 1.3), (0.02, 2.2)], 7, F(0, y + rise + 0.8, 0.2), (1, 0.45), angle=30)
    # (The mosaic: Saint Stephen in the middle, people of his either side, smaller to the corners.)
    for i in range(23):
        s = mix(-10.0, 10.0, i / 22)
        tall = (rise - 0.6) * (1 - abs(s) / 11.9) * (0.92 if i == 11 else 0.62 + 0.14 * ((i * 7) % 3))
        m = inks[0] if i == 11 else inks[(i * 2 + i // 3) % 5]
        w = 0.62 if i != 11 else 0.95
        d = 0.36 if i == 11 else 0.17 + 0.07 * (i % 2)
        k.poly(m, F(s - w, y + 0.1, d), F(s + w, y + 0.1, d), F(s + w * 0.42, y + tall * 0.82, d), F(s - w * 0.42, y + tall * 0.82, d))
        k.poly(inks[4], *[F(s + 0.24 * math.cos(TAU * j / 6), y + tall * 0.9 + 0.26 * math.sin(TAU * j / 6), d + 0.04) for j in range(6)])
    k.poly(gold, *[F(0.62 * math.cos(TAU * j / 10), y + (rise - 0.6) * 0.84 + 0.62 * math.sin(TAU * j / 10), 0.14) for j in range(10)])
    return k.node("mucsarnok", 6.0, 0.48, 14)


# --------------------------------------------------------------------------------- the Museum of Fine Arts
def szepmuveszeti():
    # x over the square (south-east): a temple front of eight columns between two long low colonnades, a smaller temple at each end.
    k = Kit()
    stone, trim, foot = mat("sm_stone", 0xCFC1A4, 0.93), mat("sm_trim", 0xDDD1B8, 0.9), mat("sm_foot", 0xC2B597, 0.94)
    dark, roof, step = mat("sm_dark", 0x34322F, 0.5, 0.1), mat("sm_roof", 0x68757A, 0.8, 0.15), mat("sm_step", 0xC9C0AE, 0.94)
    europe_berlin.k_roof[0] = roof
    L = 3.4

    def temple(F, s0, half, deep, y1, rise, n, r, figures, sides=0):
        """Columns under a gable, standing `deep` m before the wall behind them."""
        P = facing(*[F(s0, 0, 0)[i] for i in (0, 2)], *F(0, 0, 0).out)
        k.box(foot, (2 * half + 0.8, L + 1.4, deep + 0.8), (0, -1.4, -deep / 2 + 0.2), P)
        for i in range(n):
            corinth(k, trim, P, mix(-half + r * 1.6, half - r * 1.6, i / (n - 1)), -r * 1.5, L, y1, r, 12)
        for e in (-1, 1):
            for j in range(1, sides + 1):
                corinth(k, trim, P, e * (half - r * 1.6), -r * 1.5 - (deep - r * 3) * j / (sides + 1), L, y1, r, 12)
        t = rise * 0.42 + 1.0
        k.box(trim, (2 * half, t * 0.72, deep + 0.6), (0, y1, -deep / 2 + 0.1), P)
        k.box(trim, (2 * half + 1.6, t * 0.28, deep + 1.4), (0, y1 + t * 0.72, -deep / 2 + 0.3), P)
        tympanum(k, stone, trim, P, half + 0.2, y1 + t, rise, 0.6, deep + 9, figures)
        return P

    def plain(F, half, y0, y1, n=0, high=True):
        wall(k, stone, F, -half, half, y0, y1, 0, 5)
        k.box(foot, (2 * half + 0.3, L + 1.6 if y0 < 1 else 0.4, 0.5), (0, y0, 0.12), F)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            pane(k, trim, dark, F, s, L + 1.6, 1.0, 3.6, 0.32)
            upright(k, trim, F, s + half / n, L, y1 - 1.2, 0.8, 0, 0.25) if i < n - 1 else None
        eaves(k, trim, F, half, y1 - 0.4, 1.3, 1.0)

    E = lambda x, z0, z1, e=1: (facing(x, (z0 + z1) / 2, e, 0), (z1 - z0) / 2)  # noqa: E731
    # ---- the great porch and its steps.
    F, _ = E(53.3, -18.6, 11.9)
    temple(F, 0, 15.2, 13.6, 17.4, 4.6, 8, 0.95, 9, 1)
    for i in range(10):
        k.box(step, (22.0, L - 0.34 * i, 0.45), (0, -0.34, 0.6 + 0.42 * i), F)
    B, half = E(39.7, -18.6, 11.9)
    wall(k, stone, B, -half, half, L, 18, 0, 5)
    k.box(trim, (5.6, 9.2, 0.6), (0, L, 0.2), B)
    k.poly(dark, B(-1.7, L, 0.55), B(1.7, L, 0.55), B(1.7, L + 7.0, 0.55), B(-1.7, L + 7.0, 0.55))
    # ---- the low colonnades between it and the end temples, their lean-to roofs, the galleries' high wall behind with its balustrade.
    for z0, z1, e in ((-37.8, -18.6, -1), (11.9, 32.3, 1)):
        F, half = E(39.4, z0, z1)
        k.box(foot, (2 * half, L + 1.4, 6.0), (0, -1.4, -2.8), F)
        W, _ = E(34.6, z0, z1)
        wall(k, stone, W, -half, half, L, 12, 0, 5)
        for i in range(8):
            s = mix(-half + 1.2, half - 1.2, i / 7)
            corinth(k, trim, F, s, -0.6, L, 9.3, 0.4, 10)
        k.box(trim, (2 * half, 1.3, 5.6), (0, 9.3, -2.6), F)
        k.box(trim, (2 * half, 0.4, 6.4), (0, 10.6, -2.6), F)
        k.poly(roof, F(-half, 11.0, 0.5), F(half, 11.0, 0.5), F(half, 13.0, -6.5), F(-half, 13.0, -6.5))
    F, half = E(33.0, -52.6, 49.8)
    wall(k, stone, F, -half, half, 9, 16.6, 0, 6)
    eaves(k, trim, F, half, 16.2, 1.3, 1.0)
    rail(k, trim, F, -half, half, 17.0, 1.1, -0.3, 0.9)
    for s in spread(-half, half, 6.4):
        k.box(trim, (0.9, 1.4, 0.7), (s, 17.0, -0.3), F)
        upright(k, trim, F, s, 13, 15.8, 0.9, 0, 0.25)
    # ---- the end temples, four columns each.
    for z0, z1 in ((-55.3, -37.8), (32.3, 49.9)):
        F, half = E(44.6, z0, z1)
        temple(F, 0, half, 6.4, 13.4, 3.0, 4, 0.72, 5)
        B, _ = E(38.4, z0, z1)
        wall(k, stone, B, -half, half, L, 14, 0, 5)
        k.box(trim, (3.6, 5.6, 0.5), (0, L, 0.2), B)
        k.poly(dark, B(-1.1, L, 0.5), B(1.1, L, 0.5), B(1.1, L + 4.4, 0.5), B(-1.1, L + 4.4, 0.5))
    # ---- the sides and the back; the roofs, long skylights in them.
    for z, e, z2 in ((-55.3, -1, -69.8), (49.9, 1, 59.3)):
        plain(facing(24.4, z, 0, e), 14.0, -1.4, 16.6, 5)
        plain(facing(-27.0, z2, 0, e), 28.2, -1.4, 16.6, 10)
        zz = sorted((z, z2))
        plain(facing(1.2, sum(zz) / 2, 1, 0), (zz[1] - zz[0]) / 2, -1.4, 16.6, 2)
        rail(k, trim, facing(24.4, z, 0, e), -14, 14, 17.0, 1.1, -0.3, 0.9)
        rail(k, trim, facing(-27.0, z2, 0, e), -28.2, 28.2, 17.0, 1.1, -0.3, 0.9)
    plain(*E(-55.2, -69.8, 59.3, -1), -1.4, 16.6, 22)
    k.poly(roof, (-55.2, 16.9, -69.8), (1.2, 16.9, -69.8), (1.2, 16.9, 59.3), (-55.2, 16.9, 59.3))
    k.poly(roof, (1.2, 16.9, -55.3), (33, 16.9, -55.3), (33, 16.9, 49.9), (1.2, 16.9, 49.9))
    glass_ = mat("sm_glass", 0x8FA3A8, 0.3, 0.2)
    for x0, x1, z0, z1, way in ((-51, -36, -66, 55, "z"), (-20, -5, -66, 55, "z"), (8, 28, -51, -24, "x"), (8, 28, 17, 46, "x"), (4, 36, -18, 11.3, "x")):
        slated(k, glass_ if way == "z" else roof, x0, x1, z0, z1, 16.95, 20.4, 4, way)
    return k.node("szepmuveszeti", 7.0, 0.5, 12)


BUILD = {"buda-castle": buda_castle, "heroes-square": heroes_square, "mucsarnok": mucsarnok, "szepmuveszeti": szepmuveszeti}


if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
