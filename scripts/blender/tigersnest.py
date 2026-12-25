"""Paro Taktsang, the Tiger's Nest, for City Drive: white temples under red and gilded roofs on a ledge of a black-streaked cliff.
  python tigersnest.py OUT tigers-nest [preview]
Metres; +z its front (west by north, to the lookout on the path), +x to the south, y 0 the foot of its crag. The plan is
OpenStreetMap's, heights measured from photos looked at only; the rock is painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from painted import blur, look, noise, picture, rgb, solid, together  # noqa: E402
from sculpt import cutdown, melt, net  # noqa: E402

V = np.array
B = 26.0                    # the floor of the main temple's terrace


def both(a, b, k):
    return -melt(-a, -b, k)


def worn(x, y, z):
    big = np.sin(x * 0.13 + 1.6 * np.sin(y * 0.05 + 0.6) + z * 0.11) * np.sin(z * 0.12 + y * 0.055 + 0.8)
    mid = np.sin(x * 0.37 + 1.9 * np.sin(y * 0.09 + z * 0.15)) * np.sin(y * 0.16 + 1.4 * np.sin(x * 0.21 + z * 0.17))
    small = np.sin(x * 0.95 + 2 * np.sin(y * 0.31) + z * 0.8) * np.sin(y * 0.6 + 1.5 * np.sin(z * 0.5 + x * 0.4))
    split = np.abs(np.sin(x * 0.115 + z * 0.10 + 0.9 * np.sin(y * 0.045 + 1)))                     # upright cracks, and slabs come away along a slant
    slab = np.abs(np.sin((y * 0.8 + x * 0.55) * 0.075 + 0.8 * np.sin(x * 0.08)))
    # broken faces: flat blocks at odd angles, each a step in or out of the next
    p, q, r = x * 0.16 + 0.10 * y + 0.5 * np.sin(y * 0.07), y * 0.115 - 0.05 * x + 0.6 * np.sin(x * 0.09 + z * 0.1), z * 0.14 + 0.05 * y
    step = lambda t: np.floor(t) + np.clip((t - np.floor(t)) / 0.30, 0, 1)  # noqa: E731
    a, b, c = step(p), step(q + 0.37 * step(p)), step(r)
    block = np.sin(a * 2.4 + 1.3 * b) * np.cos(b * 1.9 - 0.8 * c) + 0.3 * np.sin(p * TAU) * np.sin(b * 3.1)
    ridge = 1 - np.abs(np.sin(x * 0.33 + 0.9 * np.sin(y * 0.12 + z * 0.1) + y * 0.06))
    return 1.5 * big + 0.6 * mid + 0.4 * small + 1.5 * block + 0.9 * ridge ** 3 + 1.3 * np.exp(-(split / 0.14) ** 2) + 0.9 * np.exp(-(slab / 0.12) ** 2)


def crag(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    h = y - B
    w = worn(x, y, z)
    # the wall behind: it leans out over the roofs, and comes forward on the left
    face = -9.5 + 5.5 * np.exp(-((h - 36) / 15) ** 2) - 0.16 * np.clip(h - 44, 0, 60) + 0.95 * np.clip(-24 - x, 0, 60) + 0.12 * np.clip(-h, 0, 40)
    edge = 14.5 + 6.5 * np.exp(-((h - 31) / 13) ** 2) - 0.42 * np.clip(h - 40, 0, 60) - 4.0 * np.exp(-((h - 9) / 8) ** 2) + 0.18 * np.clip(-z - 25, 0, 60)
    d = both(z - face, x - edge, 4.0)
    d = both(d, y - (B + 76 + 3 * np.sin(x * 0.13) + 0.25 * np.clip(-x - 20, 0, 60)), 7.0)
    d = both(d, -z - 58 + 0.25 * y, 8.0)
    d = both(d, -x - 78, 8.0) + 0.9 * w
    # what the temples stand on, the yard's shelf below on the left, and the tower's own rock beyond the cleft
    def ledge(cx, cz, rx, rz, top, lean, n=3.0):
        r = (np.abs((x - cx) / rx) ** n + np.abs((z - cz) / rz) ** n) ** (1 / n)
        return both((r - 1) * min(rx, rz) - lean * np.clip(top - y, 0, 60) + 0.55 * w * np.clip((top - y) / 4, 0, 1), y - top, 0.8)
    d = melt(d, ledge(-0.4, -3.6, 14.6, 13.6, B - 0.8, 0.10), 1.2)
    d = melt(d, ledge(-17.5, 5.0, 14.5, 13.0, B - 10.2, 0.16), 1.5)
    d = melt(d, ledge(12.5, -27.0, 9.5, 11.0, B + 9.4, 0.05), 1.0)
    d = melt(d, ledge(-6, -6, 40, 25, 3.0, 0.7, 2.0), 5.0)
    return d * 0.8


def unroll(q):
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    u = x - 0.75 * z * np.clip((x - 2) / 10, 0, 1)
    return np.stack([np.clip((u + 85) / 170, 0.003, 0.997), np.clip((y + 14) / 128, 0.003, 0.997)], -1)


def rockface():
    W, H = 1280, 1024
    rnd = np.random.default_rng(1692)
    y = (114 - (np.arange(H) + 0.5) / H * 128)[:, None] - B
    c = np.ones((H, W, 3)) * rgb(0x837a6e)
    big = noise((H, W), 120, 90, rnd)
    mid = noise((H, W), 34, 22, rnd)
    pale = np.clip(1.6 * noise((H, W), 95, 42, rnd) + 0.7 * mid + 0.10, 0, 1)
    c += (rgb(0xb8a283) - c) * (0.80 * pale)[..., None]
    c += (rgb(0xa9794f) - c) * (0.55 * np.clip(noise((H, W), 60, 30, rnd) * 1.5 - 0.45, 0, 1))[..., None]
    # black water stains, running down from the top, their edges sharp
    run = 0.9 * noise((H, W), 170, 24, rnd) + 0.75 * noise((H, W), 85, 7, rnd) + 0.5 * noise((H, W), 40, 4, rnd) + 0.75 * big + 0.35 * mid + 0.010 * (y - 26)
    stain = np.clip((run - 0.02) / 0.35, 0, 1)
    c += (rgb(0x33302f) - c) * (0.84 * stain)[..., None]
    white = np.clip((noise((H, W), 190, 5, rnd) - 0.48) / 0.2, 0, 1) * np.clip(1.2 * noise((H, W), 80, 60, rnd), 0, 1)
    c += (rgb(0xd5cbb8) - c) * (0.7 * white)[..., None]
    for down, over, thin, much in ((62, 20, 0.035, 0.55), (26, 34, 0.045, 0.45), (14, 9, 0.05, 0.28)):
        line = np.exp(-(noise((H, W), down, over, rnd) / thin) ** 2) * (noise((H, W), 40, 40, rnd) > -0.15)
        c *= (1 - much * blur(line, 1))[..., None]
    moss = np.clip(1.6 * noise((H, W), 30, 46, rnd) + 0.5 * noise((H, W), 6, 6, rnd) - 0.55, 0, 1) * np.clip(np.abs(y - 22) / 26, 0.25, 1)
    c += (rgb(0x55632f) - c) * (0.75 * moss)[..., None]
    c *= (1 + 0.10 * noise((H, W), 1.6, 1.6, rnd) + 0.09 * noise((H, W), 6, 5, rnd))[..., None]
    return picture("tn_cliffface", c, 0.95)


def leaves():
    N = 256
    rnd = np.random.default_rng(3)
    c = np.ones((N, N, 3)) * rgb(0x4d6a2b)
    spot = 0.6 * noise((N, N), 14, 14, rnd) + 0.7 * noise((N, N), 5, 5, rnd) + 0.7 * noise((N, N), 2, 2, rnd)
    c += (rgb(0x8ea04a) - c) * np.clip(spot, 0, 1)[..., None]
    c += (rgb(0x223616) - c) * np.clip(-spot * 1.2, 0, 1)[..., None]
    return picture("tn_leaves", c, 0.95)


def growth(field):
    """Bushes: rough lumps of leaves wherever the rock has a ledge to hold them, none against the temples."""
    rnd = np.random.default_rng(11)
    pts, faces, at = [], [], []
    ring, tiers = 7, 4

    def bush(x, y, z, r, tall):
        i = len(pts)
        for a in range(tiers + 1):
            t = a / tiers
            for b in range(ring):
                q = TAU * (b + 0.5 * (a % 2)) / ring
                s = math.sin(math.pi * (0.10 + 0.88 * t)) * r * rnd.uniform(0.80, 1.14)
                pts.append((x + math.cos(q) * s, y + (t - 0.22) * tall * rnd.uniform(0.9, 1.1), z + math.sin(q) * s))
                at.append((abs(2 * b / ring - 1) * r * 0.45 + x * 0.1, t * tall * 0.30 + z * 0.1))
        for a in range(tiers):
            for b in range(ring):
                c = (b + 1) % ring
                p, q, u, v = i + a * ring + b, i + a * ring + c, i + a * ring + ring + c, i + a * ring + ring + b
                faces.extend([(p, u, q), (p, v, u)] if a % 2 == 0 else [(p, v, q), (q, v, u)])
        faces.append(tuple(i + tiers * ring + b for b in range(ring))[::-1])

    def clump(x, y, z, r, tall):
        for i in range(3 if r > 2.0 else 2):
            q = rnd.uniform(0, TAU)
            s = r * rnd.uniform(0.45, 0.78)
            bush(x + math.cos(q) * r * 0.6, y + rnd.uniform(-0.3, 0.35) * tall, z + math.sin(q) * r * 0.6, s, s * rnd.uniform(1.3, 2.0))

    def drop(x, z, top):
        ys = np.arange(top, -4, -0.4)
        f = field(np.stack([np.full(len(ys), x), ys, np.full(len(ys), z)], -1))
        hit = np.argmax(f < 0)
        return ys[hit] if f[hit] < 0 else None
    # along the lip under the terrace, tumbling over it
    for i in range(34):
        a = math.radians(rnd.uniform(-12, 118))
        r = rnd.uniform(0.98, 1.12)
        x, z = 0.5 + math.cos(a) * 14.6 * r, -4 + math.sin(a) * 15.0 * r
        if x < -5.5 and z > 4:
            continue
        s = rnd.uniform(1.1, 2.2)
        clump(x, B - rnd.uniform(1.8, 9.0) * (1 if i % 3 else 1.5), z, s, s * 1.7)
    for i in range(46):                                                                           # round the yard's shelf and on down
        a = math.radians(rnd.uniform(20, 200))
        x, z = -17.5 + math.cos(a) * 16.0, 5 + math.sin(a) * 14.6
        s = rnd.uniform(1.4, 2.9)
        clump(x, B - 11.0 - rnd.uniform(0.3, 11), z, s, s * 1.6)
    n = 0
    while n < 60:                                                                                  # and anywhere on the rock there's a hold
        x, z = rnd.uniform(-72, 24), rnd.uniform(-45, 36)
        if -32 < x < 20 and -18 < z < 19 or 3 < x < 20 and -38 < z < -14:
            top = B + 80
            if rnd.uniform() > 0.12:
                continue
        y = drop(x, z, B + 90)
        n += 1
        if y is None or (y < B + 26 and -32 < x < 20 and -40 < z < 18):
            continue
        s = rnd.uniform(1.2, 3.2)
        clump(x, y, z, s, s * rnd.uniform(1.2, 2.2))
    return solid("growth", pts, faces, leaves(), lambda _: V(at), 180)


def temples(k):
    white, soot = mat("tn_limewash", 0xece7dc, 0.92), mat("tn_limewash_low", 0xd8cfbf, 0.95)
    red, disc = mat("tn_kemar", 0x7c2c20, 0.85), mat("tn_disc", 0xd9a441, 0.55)
    wood, ochre, dark = mat("tn_timber", 0x5e3420, 0.8), mat("tn_ochre", 0xc58a35, 0.7), mat("tn_window", 0x1d1512, 0.6)
    tin, tin2, gilt = mat("tn_tin", 0x9c4238, 0.55), mat("tn_tin_edge", 0x74302a, 0.7), mat("tn_gilt", 0xd6a53c, 0.42, 0.25)
    paving = mat("tn_yard", 0xa89c88, 0.95)

    def side(b, which):
        """A wall's frame, of the four of a box ( x0, z0, x1, z1 ): s along it from its middle, y over the terrace, d out."""
        x0, z0, x1, z1 = b
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        o, t, n = {"front": ((mx, z1), (1, 0), (0, 1)), "back": ((mx, z0), (-1, 0), (0, -1)), "right": ((x1, mz), (0, -1), (1, 0)), "left": ((x0, mz), (0, 1), (-1, 0))}[which]
        return (lambda s, y, d=0.0: (o[0] + t[0] * s + n[0] * d, B + y, o[1] + t[1] * s + n[1] * d)), (x1 - x0 if which in ("front", "back") else z1 - z0)

    def pane(F, s, y, w, h, d=0.0):
        k.box(wood, (w + 0.35, h + 0.3, 0.22), (s, y - 0.12, d + 0.02), F)
        k.box(dark, (w, h, 0.06), (s, y, d + 0.13), F)
        for i in range(1, max(2, round(w / 0.55))):
            k.box(ochre, (0.09, h, 0.06), (s - w / 2 + w * i / max(2, round(w / 0.55)), y, d + 0.16), F)
        k.box(ochre, (w, 0.09, 0.06), (s, y + h * 0.6, d + 0.16), F)
        k.box(ochre, (w + 0.55, 0.16, 0.34), (s, y + h + 0.18, d + 0.06), F)

    def rabsel(F, s, y, w, h, out=0.7, d=0.0):
        """A timber bay hung out from the wall: painted beams, a row of arched lights, a solid foot."""
        k.box(wood, (w, h, out), (s, y, d + out / 2), F)
        k.box(ochre, (w + 0.3, 0.22, out + 0.25), (s, y - 0.2, d + out / 2), F)
        k.box(red, (w * 0.96, h * 0.26, 0.04), (s, y + 0.12, d + out + 0.02), F)
        n = max(2, round(w / 0.75))
        for i in range(n):
            u = s - w / 2 + w * (i + 0.5) / n
            k.box(ochre, (w / n * 0.86, h * 0.50, 0.05), (u, y + h * 0.34, d + out + 0.01), F)
            k.box(dark, (w / n * 0.60, h * 0.42, 0.05), (u, y + h * 0.36, d + out + 0.04), F)
            k.box(ochre, (w / n * 0.40, h * 0.12, 0.04), (u, y + 0.2, d + out + 0.04), F)
        for i, (g, m) in enumerate(((0.25, ochre), (0.45, wood), (0.65, ochre))):
            k.box(m, (w + g, 0.17, out + g / 2), (s, y + h + i * 0.17, d + out / 2 + g / 4), F)

    def block(b, y0, y1, batter=0.035, kemar=1.5, discs=True, sides=("front", "left", "right"), base=white):
        """White walls leaning in as they rise, the red band round their head with its gilt discs."""
        x0, z0, x1, z1 = b
        high = y1 - y0
        lean = batter * high
        k.poly(white, *[(x, B + y1, z) for x, z in ((x0, z0), (x0, z1), (x1, z1), (x1, z0))])
        foot = [(x0 - lean, z0 - lean), (x1 + lean, z0 - lean), (x1 + lean, z1 + lean), (x0 - lean, z1 + lean)]
        head = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        for i in range(4):
            j = (i + 1) % 4
            k.poly(base, (foot[j][0], B + y0, foot[j][1]), (foot[i][0], B + y0, foot[i][1]), (head[i][0], B + y1, head[i][1]), (head[j][0], B + y1, head[j][1]))
        if kemar:
            for w in sides:
                F, long = side(b, w)
                k.box(red, (long + 0.16, kemar, 0.16), (0, y1 - kemar, 0.03), F)
                k.box(ochre, (long + 0.30, 0.16, 0.30), (0, y1 - kemar - 0.14, 0.05), F)
                if discs:
                    n = max(2, round(long / 2.4))
                    for i in range(n):
                        s = -long / 2 + long * (i + 0.5) / n
                        c = [F(s + 0.36 * math.cos(TAU * q / 12), y1 - kemar / 2 + 0.36 * math.sin(TAU * q / 12), 0.14) for q in range(12)]
                        k.poly(disc, *c)

    def under(b, y):
        """The painted beam ends that carry a roof."""
        x0, z0, x1, z1 = b
        for i, (g, m) in enumerate(((0.10, ochre), (0.35, wood), (0.60, ochre))):
            k.box(m, (x1 - x0 + g * 2, 0.20, z1 - z0 + g * 2), ((x0 + x1) / 2, B + y + i * 0.2, (z0 + z1) / 2))

    def roof(b, y, over=1.9, rise=1.5, m=None, lift=0.25, ridge=0.35, thick=0.16):
        """Low and hipped, floating over the walls on posts, its corners a little up. ridge: how much of its length is ridge."""
        m = m or tin
        x0, z0, x1, z1 = b
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        for px in (x0 + 0.3, cx, x1 - 0.3):
            for pz in (z0 + 0.3, z1 - 0.3):
                k.box(wood, (0.24, 0.62, 0.24), (px, B + y - 0.02, pz))
        y += 0.55
        X0, X1, Z0, Z1 = x0 - over, x1 + over, z0 - over, z1 + over
        long = X1 - X0 >= Z1 - Z0
        r = (X1 - X0 if long else Z1 - Z0) * ridge / 2
        top = [(cx - r, cz), (cx + r, cz)] if long else [(cx, cz - r), (cx, cz + r)]
        n = 6
        ring = []
        for (ax, az), (bx, bz) in zip(((X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)), ((X1, Z0), (X1, Z1), (X0, Z1), (X0, Z0))):
            for i in range(n):
                t = i / n
                ring.append((ax + (bx - ax) * t, B + y + lift * abs(2 * t - 1) ** 3, az + (bz - az) * t))
        def head(p):
            q = min(top, key=lambda o: (o[0] - p[0]) ** 2 + (o[1] - p[2]) ** 2) if ridge > 0 else top[0]
            if long:
                q = (min(max(p[0], top[0][0]), top[1][0]), cz)
            else:
                q = (cx, min(max(p[2], top[0][1]), top[1][1]))
            return q
        for i, p in enumerate(ring):
            o = ring[(i + 1) % len(ring)]
            a, c = head(p), head(o)
            A, C = (a[0], B + y + rise, a[1]), (c[0], B + y + rise, c[1])
            k.add(m, [p, o, C, A] if a != c else [p, o, C], [(3, 2, 1, 0)] if a != c else [(2, 1, 0)], 12)
            k.poly(tin2 if m is tin else ochre, (p[0], p[1] - thick, p[2]), (o[0], o[1] - thick, o[2]), o, p)
        k.poly(wood if m is tin else ochre, *[(p[0], p[1] - thick, p[2]) for p in ring])
        return cx, y + rise, cz

    def pinnacle(x, y, z, s=1.0):
        k.turned(gilt, [(0.42 * s, 0), (0.30 * s, 0.25 * s), (0.48 * s, 0.55 * s), (0.22 * s, 0.85 * s), (0.30 * s, 1.1 * s), (0.10 * s, 1.5 * s), (0.02, 2.3 * s)], 10, at=(x, B + y, z), angle=50)

    def lantern(x, y, z, w, high=1.3, over=1.0, m=None, top=None, rise=0.85):
        """The little storey that stands on a temple's roof."""
        b = (x - w / 2, z - w / 2, x + w / 2, z + w / 2)
        k.box(wood, (w, high, w), (x, B + y - 0.4, z))
        for q in ("front", "left", "right"):
            F, long = side(b, q)
            n = 3
            for i in range(n):
                k.box(ochre, (long / n * 0.8, high * 0.5, 0.06), (-long / 2 + long * (i + 0.5) / n, y + 0.12, 0.02), F)
                k.box(dark, (long / n * 0.45, high * 0.36, 0.06), (-long / 2 + long * (i + 0.5) / n, y + 0.18, 0.05), F)
        under(b, y + high - 0.5)
        _, t, _ = roof(b, y + high - 0.1, over, rise, m or gilt, 0.22, 0.0, 0.10)
        if top:
            pinnacle(x, t - 0.1, z, top)
        return t

    # ---- the big lower house on the left, its white wall falling to the rock
    a = (-10.6, -8.0, -2.6, 5.4)
    block(a, -4.2, 7.6, 0.05, 2.5)
    for s in (-2.9, -1.0, 1.1, 3.0):
        pane(side(a, "front")[0], s, 2.9, 0.72, 1.5, 0.12)
    for s in (-1.6, 1.9):
        pane(side(a, "front")[0], s, 5.5, 1.1, 1.5, 0.1)
    F = side(a, "left")[0]
    for s in (-4.0, 0, 3.6):
        pane(F, s, 2.9, 0.75, 1.5, 0.15)
        rabsel(F, s, 5.0, 2.2, 1.9, 0.5)
    under(a, 7.6)
    # ---- the middle, set back over the round terrace, its gallery open
    m = (-3.2, -8.5, 5.4, 1.6)
    block(m, -0.8, 7.6, 0.0, 0.0, sides=())
    F = side(m, "front")[0]
    k.box(dark, (7.4, 2.9, 0.1), (0.2, 4.4, 0.05), F)
    rabsel(F, 0.2, 3.3, 7.2, 0.9, 1.7)
    for s in (-3.2, -1.1, 1.1, 3.4):
        k.box(wood, (0.26, 3.4, 0.26), (s, 4.2, 1.5), F)
        k.box(ochre, (0.95, 0.25, 0.4), (s, 7.0, 1.5), F)
    k.box(ochre, (7.6, 0.4, 0.4), (0.2, 7.25, 1.5), F)
    pane(F, -1.2, 0.5, 1.2, 2.0)
    pane(F, 1.6, 0.9, 1.0, 1.4)
    # the terrace: a low round white wall, red along its head
    arc = []
    for i in range(21):
        t = i / 20
        q = math.radians(150 - 138 * t)
        arc.append((1.6 + math.cos(q) * 9.6, 0.2 + math.sin(q) * 6.6))
    for (x0, z0), (x1, z1) in zip(arc, arc[1:]):
        for m2, y0, y1, o0, o1 in ((white, -2.6, 0.55, 0.16, 0.05), (red, 0.55, 1.05, 0.10, 0.10), (tin2, 1.05, 1.17, 0.22, 0.22)):
            e = [(1 + o / 9.6) for o in (o0, o1)]
            p = lambda x, z, f, y: (1.6 + (x - 1.6) * f, B + y, 0.2 + (z - 0.2) * f)  # noqa: E731
            k.poly(m2, p(x0, z0, e[0], y0), p(x1, z1, e[0], y0), p(x1, z1, e[1], y1), p(x0, z0, e[1], y1))
            if y1 > 1:
                k.poly(m2, p(x0, z0, e[1], y1), p(x1, z1, e[1], y1), p(x1, z1, 0.95, y1), p(x0, z0, 0.95, y1))
    k.poly(paving, *[(x, B + 0.05, z) for x, z in arc], (11, B + 0.05, -9), (-8, B + 0.05, -9))
    # ---- the right-hand house
    r = (5.2, -8.6, 11.8, 2.6)
    block(r, -1.6, 7.4, 0.02, 1.6)
    rabsel(side(r, "front")[0], 0.2, 3.7, 4.0, 2.3, 0.75)
    pane(side(r, "front")[0], -1.4, 0.6, 1.2, 1.7)
    F = side(r, "right")[0]
    for s in (-3.4, 2.6):
        rabsel(F, s, 3.6, 2.6, 2.2, 0.6)
        pane(F, s, 0.6, 0.9, 1.4)
    under(r, 7.4)
    # ---- one broad red roof over the three, in overlapping sheets
    roof((-10.6, -8.0, -2.4, 5.4), 7.9, 2.0, 2.3, lift=0.1)
    roof((-3.0, -9.0, 5.4, 2.6), 8.0, 1.5, 2.4, lift=0.1)
    roof((4.6, -8.6, 11.8, 2.6), 7.7, 2.0, 2.3, lift=0.1)
    # ---- the golden temple standing up through it
    u = (-3.4, -8.0, 6.2, 0.2)
    block(u, 8.4, 13.0, 0.0, 1.5)
    F = side(u, "front")[0]
    rabsel(F, 0.6, 9.7, 2.1, 2.3, 0.55)
    F = side(u, "right")[0]
    rabsel(F, 0.4, 9.7, 2.3, 2.3, 0.5)
    under(u, 13.0)
    cx, t, cz = roof(u, 13.4, 2.2, 2.4, gilt, 0.35, 0.18)
    t = lantern(cx, t - 0.1, cz, 3.5, 1.7, 1.3, rise=1.1)
    lantern(cx, t - 0.1, cz, 1.7, 1.1, 0.9, top=0.95)
    # ---- the smaller temples behind, against the rock
    b = (-10.4, -15.5, -4.0, -8.6)
    block(b, 4.0, 11.4, 0.0, 1.5)
    pane(side(b, "front")[0], -1.2, 9.0, 1.0, 1.2, 0.1)
    under(b, 11.4)
    cx, t, cz = roof(b, 11.8, 1.8, 1.5, ridge=0.3)
    lantern(cx, t - 0.1, cz, 1.9, 1.2, 0.9, top=0.6)
    b = (5.2, -17.5, 11.6, -10.0)
    block(b, 8.0, 14.0, 0.0, 1.4)
    for w in ("front", "right"):
        rabsel(side(b, w)[0], 0, 10.6, 3.6, 1.9, 0.5)
    under(b, 14.0)
    cx, t, cz = roof(b, 14.4, 1.7, 1.3, ridge=0.3)
    lantern(cx, t - 0.1, cz, 1.8, 1.1, 0.9, top=0.6)
    # ---- the tower on its own rock past the cleft
    b = (9.6, -34.0, 17.2, -20.4)
    block(b, 8.6, 18.4, 0.03, 2.2)
    F = side(b, "front")[0]
    rabsel(F, 0.3, 15.2, 3.2, 2.0, 0.7)
    pane(F, 0.3, 11.6, 1.5, 2.0, 0.1)
    F = side(b, "right")[0]
    for s in (-4, 0, 4):
        rabsel(F, s, 15.2, 2.4, 1.9, 0.6)
        pane(F, s, 11.4, 1.0, 1.6, 0.12)
    under(b, 18.4)
    cx, t, cz = roof(b, 18.8, 2.4, 1.5, ridge=0.3)
    lantern(cx, t - 0.1, cz + 3.0, 2.4, 1.3, 1.2, top=0.8)
    # the stair and the covered way across to it
    for i in range(9):
        k.box(paving, (2.2, 0.5, 0.9), (9.4 + i * 0.12, B + 8.2 + i * 0.22, -12.0 - i * 0.9))
    # ---- the yard below on the left: a long low house, its flagpole and white fence
    b = (-24.5, 3.0, -12.4, 9.0)
    block(b, -10.6, -5.6, 0.02, 0.0)
    F = side(b, "front")[0]
    for i in range(6):
        pane(F, -4.6 + i * 1.75, -8.0, 0.85, 1.3)
    under(b, -5.6)
    roof(b, -5.2, 1.6, 1.4, ridge=0.6)
    b = (-13.8, 7.6, -8.8, 12.4)
    block(b, -11.4, -7.4, 0.0, 0.0)
    for w in ("front", "right", "left"):
        rabsel(side(b, w)[0], 0, -9.4, 3.2, 1.5, 0.4)
    roof(b, -7.4, 1.2, 1.0, ridge=0.3)
    k.pipe(white, [(-16.5, B - 10.4, 13.2), (-16.5, B + 1.2, 13.2)], 0.11, 6)
    pinnacle(-16.5, 1.2, 13.2, 0.35)
    cloth = [mat("tn_flag%d" % i, c, 0.85) for i, c in enumerate((0x2f63b5, 0xf0efe8, 0xc53a2c, 0x3f8c4b, 0xe5bd35))]
    for i in range(5):
        k.poly(cloth[i], (-16.4, B - 0.2 - i * 1.9, 13.2), (-15.7, B - 0.3 - i * 1.9, 13.3), (-15.7, B - 2.1 - i * 1.9, 13.25), (-16.4, B - 2.1 - i * 1.9, 13.2))
    post = []
    for i in range(31):
        q = math.radians(195 - 170 * i / 30)
        post.append((-17.5 + math.cos(q) * 12.8, 6.0 + math.sin(q) * 10.6))
    for (x0, z0), (x1, z1) in zip(post, post[1:]):
        k.box(white, (0.28, 1.0, 0.28), (x0, B - 10.4, z0))
        k.pipe(white, [(x0, B - 9.7, z0), (x1, B - 9.7, z1)], 0.05, 4)
    b = (-37.0, 9.0, -31.5, 13.5)
    block(b, -14.0, -6.8, 0.0, 1.2)
    pane(side(b, "front")[0], 0, -10.6, 2.0, 1.3)
    roof(b, -6.8, 1.3, 1.2, ridge=0.3)
    # ---- prayer flags, strung from the cliff
    for p, q, sag in (((-46, 36, 17), (-9, -6.5, 15.0), 5.0), ((-34, 0, 14), (-12, -5.2, 13.6), 2.2), ((-28, 40, 0), (12, 16.8, -19), 5.0)):
        n = int(math.dist(p, q) / 0.85)
        P = [tuple(p[j] + (q[j] - p[j]) * i / n - (sag * math.sin(math.pi * i / n) if j == 1 else 0) + (B if j == 1 else 0) for j in range(3)) for i in range(n + 1)]
        for i in range(n):
            u, v = P[i], P[i + 1]
            e = 0.16 * math.sin(i * 1.7)
            k.poly(cloth[i % 5], u, tuple(u[j] + (v[j] - u[j]) * 0.82 for j in range(3)), (u[0] + (v[0] - u[0]) * 0.82, v[1] - 0.72, v[2] + e), (u[0], u[1] - 0.72, u[2] + e))


def build(name, fine=0.72, tris=11000):
    p, f = cutdown(*net(crag, (-84, -8, -64), (32, 114, 54), fine), tris)
    k = Kit()
    temples(k)
    return together(name, [solid("crag", p, f, rockface(), unroll, 50), growth(crag), k.node("temples", ground=False)], 5.0, 0.4)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    if len(sys.argv) > 3:
        node = build(name, 1.0, 14000)
        look("/tmp/sf/prev/tn", (-6, 38, 0), 62, [(0, 2), (-25, 6), (40, 12)], 1000)
        look("/tmp/sf/prev/tnclose", (0, 32, 0), 30, [(-14, 4)], 1200)
    else:
        node = build(name)
    export(os.path.join(out, name + ".glb"), [node])
