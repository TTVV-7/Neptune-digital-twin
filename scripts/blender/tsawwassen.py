"""The Tsawwassen ferry terminal for City Drive: glazed walkways from the passenger building to the berths, the waiting halls, the boarding towers, the ramps' hoists,
the fender walls the ferries slide in between, and the breakwaters of round steel cells.
  python tsawwassen.py OUT tsawwassen-berths [preview]    ( x east, z south of 49.0068, -123.1315; y 0 the water )
Plan and heights are from OpenStreetMap and Canada's public lidar; the look is from photos looked at only. The car ramps themselves are the game's own roads."""
import math
import os
import sys
from types import SimpleNamespace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from glasstower import Skin, curtain, lid, out, plain, right, slab, wrap  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

LAND = 5.2


def strip(line, wide):
    """The two sides of a way along a line: left and right points at each of its corners, mitred."""
    L, R = [], []
    for i, (x, z) in enumerate(line):
        a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        p, q = np.array((x - a[0], z - a[1])), np.array((b[0] - x, b[1] - z))
        p, q = (v / np.linalg.norm(v) if np.linalg.norm(v) > 0 else None for v in (p, q))
        p, q = (q if p is None else p), (p if q is None else q)
        m = p + q
        m = m / np.linalg.norm(m)
        half = wide / 2 / max(0.5, float(m @ p))
        L.append((x + m[1] * half, z - m[0] * half))
        R.append((x - m[1] * half, z + m[0] * half))
    return L, R


def steps(line, gap):
    """Spots every `gap` metres or so along a line of ( x, z ), with the way it runs there."""
    for (a, b), (c, d) in zip(line, line[1:]):
        long = math.hypot(c - a, d - b)
        n = max(1, round(long / gap))
        for i in range(n):
            yield a + (c - a) * (i + 0.5) / n, b + (d - b) * (i + 0.5) / n, (c - a) / long, (d - b) / long


def tools(LAND):
    """A ferry terminal's pieces, on ground LAND m over the water; horseshoe.py builds with them too."""
    k, rnd = Painted(), np.random.default_rng(17)

    def poured():
        c = np.ones((256, 256, 3)) * rgb(0xb4b1a9) * (1 + 0.07 * noise((256, 256), 40, 40, rnd) + 0.06 * noise((256, 256), 90, 4, rnd))[..., None]
        c[::128] *= 0.8
        c[:, ::128] *= 0.86
        return Skin(picture("tsw_concrete", np.clip(c, 0, 1), 0.9), 6.0)

    def piling():
        """Sheet steel: a rib every 0.7 m, rust running down to the weed at the tide's edge. 5.6 m by 8 m ( its foot 1.4 m under )."""
        y, x = np.mgrid[0:256, 0:256]
        up = 1 - y / 256
        c = np.ones((256, 256, 3)) * rgb(0x7b5a45) * (1 + 0.16 * noise((256, 256), 60, 5, rnd) + 0.1 * noise((256, 256), 14, 14, rnd))[..., None]
        c += (rgb(0x9a8878) - c) * np.clip((up - 0.7) * 2.2, 0, 0.55)[..., None]
        c += (rgb(0x3b3d2c) - c) * np.clip((0.46 + 0.05 * noise((256, 256), 30, 6, rnd) - up) * 6, 0, 0.9)[..., None]
        c *= (0.72 + 0.4 * np.abs(((x % 32) / 32) * 2 - 1))[..., None]
        return Skin(picture("tsw_piling", np.clip(c, 0, 1), 0.85), 5.6)

    conc, steel = poured(), piling()

    def truss():
        """A walkway's side, 9 m of it: glass behind a blue truss, white cladding along the top."""
        y, x = np.mgrid[0:256, 0:576]
        up, w = 1 - y / 256, 576 / 4
        c = rgb(0x6f8d98) + (rgb(0xa9c3ca) - rgb(0x6f8d98)) * up[..., None]
        c = c * (1 + 0.12 * noise((256, 576), 40, 60, rnd))[..., None]
        c[(x % 72) < 4] = rgb(0x44617f)
        z = np.abs(((x % w) / w) * 2 - 1)                                  # 0 mid-bay, 1 at its ends
        c[np.abs(z - (0.1 + 0.8 * np.clip((up - 0.08) / 0.66, 0, 1))) < 0.055] = rgb(0x6f9cc4)
        c[(up < 0.09) | (np.abs(up - 0.73) < 0.03)] = rgb(0x24427c)
        c[up > 0.76] = (rgb(0xe3e5e3) * (1 + 0.02 * noise((256, 576), 30, 30, rnd))[..., None])[up > 0.76]
        c[(up > 0.76) & (x % 48 < 2)] *= 0.86
        return picture("tsw_truss", np.clip(c, 0, 1), 0.35)

    def plates():
        """A fender's steel face, white once, rust running from its bolts. 4 m."""
        g = np.ones((256, 256, 3)) * rgb(0xcfcfc8) * (1 + 0.06 * noise((256, 256), 30, 30, rnd))[..., None]
        run = np.clip(noise((256, 256), 110, 5, rnd) * 0.9 + noise((256, 256), 24, 9, rnd) * 0.7 - 0.55, 0, 1)
        g += (rgb(0x7a4a2e) - g) * np.clip(run * 1.6, 0, 0.85)[..., None]
        return picture("tsw_plates", np.clip(g, 0, 1), 0.8)

    glass, face = Skin(truss(), 1.0), Skin(plates(), 4.0)
    hall = Skin(curtain("tsw_hall", 0x9db4ba, 0x5c757d, 0x33507f, 2, 6, band=0xdfe2e0, deep=0.1, blinds=0, vary=0.16, seed=5, px=128, wide=80), 1.0)
    clad, top = Skin(plain("tsw_white", 0xe4e6e3, 0.6, 0.015), 6.0), Skin(plain("tsw_roof", 0xb7bab8, 0.85, 0.02), 9.0)
    gravel = Skin(plain("tsw_gravel", 0x86817a, 0.95, 0.22, 8), 5.0)
    tar = Skin(plain("tsw_deck", 0x55575a, 0.95, 0.03, 9), 7.0)
    white, grey, dark, pile, yellow, frame = (mat("tsw_" + n, c, r) for n, c, r in (
        ("steel", 0xe2e4e1, 0.5), ("grey", 0x8d9294, 0.6), ("black", 0x25282a, 0.7), ("pile", 0xa3a7a6, 0.6), ("yellow", 0xd9a92a, 0.6), ("frame", 0xb4b8b7, 0.5)))

    red = mat("tsw_red", 0xb3322b, 0.6)

    def walkway(line, floor, high, wide=3.6, base=None, gap=11.0, sides=True):
        """A glazed walkway: `floor` at each corner, `high` from floor to roof, on pairs of steel legs."""
        floor = floor if isinstance(floor, (list, tuple)) else [floor] * len(line)
        L, R = strip(line, wide)
        l2, r2 = strip(line, wide + 0.7)
        run = 0.0
        for i in range(len(line) - 1):
            (a, b), (y0, y1) = (i, i + 1), floor[i:i + 2]
            at = lambda p, y: (p[0], y, p[1])  # noqa: E731
            long = math.dist(line[a], line[b])
            for p, q, s in ((R[a], R[b], 1), (L[b], L[a], -1)):
                ya, yb = (y0, y1) if s > 0 else (y1, y0)
                conc.poly(at(p, ya - 0.55), at(q, yb - 0.55), at(q, yb), at(p, ya))
                if sides:
                    n = len(glass.pts)
                    glass.pts += [at(p, ya), at(q, yb), at(q, yb + high - 0.3), at(p, ya + high - 0.3)]
                    glass.at += [(run / 9, 0), ((run + long) / 9, 0), ((run + long) / 9, 1), (run / 9, 1)]
                    glass.faces.append((n, n + 1, n + 2, n + 3))
            for p, q, s in ((r2[a], r2[b], 1), (l2[b], l2[a], -1)):
                ya, yb = (y0, y1) if s > 0 else (y1, y0)
                clad.poly(at(p, ya + high - 0.3), at(q, yb + high - 0.3), at(q, yb + high), at(p, ya + high))
            for y, up, s in ((-0.55, False, conc), (high, True, top), (high - 0.31, False, clad)):
                l, r = (L, R) if y < 0 else (l2, r2)
                q = [at(r[a], y0 + y), at(r[b], y1 + y), at(l[b], y1 + y), at(l[a], y0 + y)]
                s.poly(*(q if up else q[::-1]))
            run += long
            n = max(1, round(long / gap))
            for j in range(n):
                t = (j + 0.5) / n
                x, z = line[a][0] + (line[b][0] - line[a][0]) * t, line[a][1] + (line[b][1] - line[a][1]) * t
                y = y0 + (y1 - y0) * t - 0.55
                nx, nz = -(line[b][1] - line[a][1]) / long, (line[b][0] - line[a][0]) / long
                foot = -3.0 if base is None else base
                for d in (-1, 1):
                    k.pipe(white, [(x + nx * d * wide * 0.36, foot, z + nz * d * wide * 0.36), (x + nx * d * wide * 0.36, y - 0.35, z + nz * d * wide * 0.36)], 0.24, 8)
                k.pipe(white, [(x - nx * wide * 0.5, y - 0.25, z - nz * wide * 0.5), (x + nx * wide * 0.5, y - 0.25, z + nz * wide * 0.5)], 0.22, 6)
        for i in (0, -1):                                             # its two ends
            q = [(R[i][0], floor[i], R[i][1]), (L[i][0], floor[i], L[i][1]), (L[i][0], floor[i] + high - 0.3, L[i][1]), (R[i][0], floor[i] + high - 0.3, R[i][1])]
            clad.poly(*(q if i else q[::-1]))

    def room(ring, floor, roof, base=None, tall=None, eave=0.9, legs=()):
        """A glazed hall on a deck, its roof carried out all round."""
        ring = right(ring)
        slab(conc, out(ring, 0.5), floor - 0.7, floor)
        u = 0.0
        wrap(hall, ring, ring, floor, roof - 0.5, 9.0, roof - 0.5 - floor)
        slab(clad, out(ring, eave), roof - 0.5, roof, over=False)
        lid(top, out(ring, eave), roof)
        for x, z in legs:
            k.pipe(grey, [(x, -3.0 if base is None else base, z), (x, floor - 0.7, z)], 0.45, 10)
        return u

    def tower(x, z, turn, high, bridge=None):
        """A boarding tower: a steel frame on a round footing, the cab that slides up and down it, and the bridge to the ship's door."""
        a = math.radians(turn)
        at = lambda u, v, y: (x + u * math.cos(a) - v * math.sin(a), y, z + u * math.sin(a) + v * math.cos(a))  # noqa: E731
        for u in (-2.6, 2.6):
            for v in (-2.6, 2.6):
                k.pipe(frame, [at(u, v, -3), at(u, v, high)], 0.26, 8)
        lv = np.linspace(4.5, high, 5)
        for y0, y1 in zip(lv, lv[1:]):
            for u, v, u1, v1 in ((-2.6, -2.6, 2.6, -2.6), (2.6, -2.6, 2.6, 2.6), (2.6, 2.6, -2.6, 2.6), (-2.6, 2.6, -2.6, -2.6)):
                k.pipe(frame, [at(u, v, y1), at(u1, v1, y1)], 0.15, 6)
                k.pipe(frame, [at(u, v, y0), at(u1, v1, y1)], 0.1, 5)
        ring = [at(u, v, 0)[::2] for u, v in ((-3.2, -3.2), (3.2, -3.2), (3.2, 3.2), (-3.2, 3.2))]
        slab(conc, ring, 3.6, 4.5)
        cab = right([at(u, v, 0)[::2] for u, v in ((-2.2, -2.2), (2.2, -2.2), (2.2, 2.2), (-2.2, 2.2))])
        wrap(glass, cab, cab, 14.6, 17.6, 9.0, 3.0)
        slab(clad, out(cab, 0.3), 17.6, 17.95)
        slab(clad, out(cab, 0.3), 14.2, 14.6)
        slab(clad, out(cab, 1.0), high, high + 0.35)
        k.pipe(grey, [at(-1.6, 0, high + 0.9), at(1.6, 0, high + 0.9)], 0.75, 10)            # the winch
        k.pipe(white, [at(2.4, 0, 15), at(6.0, 0, high + 1.5)], 0.32, 8)
        for i in range(5):
            y0, y1 = 14.4 + i * 1.5, 15.9 + i * 1.5
            for v in (-0.9, 0.9):
                k.pipe(red if i % 2 else white, [at(3.4 + i * 0.6, v, y0), at(4.0 + i * 0.6, v, y1)], 0.16, 6)
            k.pipe(red, [at(3.4 + i * 0.6, -0.9, y0), at(3.4 + i * 0.6, 0.9, y0)], 0.1, 5)
        if bridge:
            walkway([(x + (bridge[0] - x) * 0.25, z + (bridge[1] - z) * 0.25), bridge], [14.7, 14.4], 2.7, 2.4, base=14.0, gap=60)

    def hoist(line, high, half=5.6, along=3.0):
        """The frame that lifts a car ramp's outer end: a leg each side, joined over the top if it's tall enough to drive under."""
        (a, b), (c, d) = line
        long = math.dist(*line)
        ux, uz = (c - a) / long, (d - b) / long
        for s in (-1, 1):
            x, z = c - ux * along - uz * s * half, d - uz * along + ux * s * half
            for t in (-1.4, 1.4):
                k.pipe(frame, [(x + ux * t, -3, z + uz * t), (x + ux * t, high, z + uz * t)], 0.3, 8)
            for y in np.arange(5.5, high, 3.0):
                k.pipe(frame, [(x - ux * 1.4, y, z - uz * 1.4), (x + ux * 1.4, min(high, y + 3), z + uz * 1.4)], 0.14, 6)
            box = [(x + ux * t + -uz * v, z + uz * t + ux * v) for t, v in ((-2.2, -1.4), (2.2, -1.4), (2.2, 1.4), (-2.2, 1.4))]
            slab(conc, box, 2.6, 3.8)
            slab(clad, box, high, high + 1.7)
        if high > 15:
            for t in (-1.4, 1.4):
                p, q = ((c - ux * (along - t) - uz * s * half, d - uz * (along - t) + ux * s * half) for s in (-1, 1))
                k.pipe(frame, [(p[0], high - 0.4, p[1]), (q[0], high - 0.4, q[1])], 0.42, 8)
            box = [(c - ux * (along - t) - uz * v, d - uz * (along - t) + ux * v) for t, v in ((-2.4, -10), (2.4, -10), (2.4, 10), (-2.4, 10))]
            slab(clad, box, high, high + 2.3)
            lid(top, box, high + 2.31)

    def fender(line, faces=(-1, 1), wide=2.2, y=4.5, gap=17.0):
        """A fender wall: a walk on piles, with black-faced frames standing out from it where a ship's side rubs."""
        L, R = strip(line, wide)
        ring = L + R[::-1]
        slab(conc, ring, y - 0.7, y)
        for x, z, ux, uz in steps(line, 5.6):
            for s in (-1, 1):
                k.pipe(pile, [(x - uz * s * 0.8, -3, z + ux * s * 0.8), (x - uz * s * 0.8, y - 0.6, z + ux * s * 0.8)], 0.3, 7)
        for S in (L, R):                                              # a rail along each edge
            for h in (0.55, 1.05):
                k.pipe(yellow, [(p[0], y + h, p[1]) for p in S], 0.045, 4)
            for x, z, _, _ in steps(S, 5.0):
                k.pipe(yellow, [(x, y, z), (x, y + 1.05, z)], 0.045, 4)
        for x, z, ux, uz in steps(line, gap):
            for s in faces:
                c = lambda t, v: (x + ux * t - uz * s * v, z + uz * t + ux * s * v)  # noqa: E731
                ring = [c(-3.2, 1.0), c(3.2, 1.0), c(3.2, 4.4), c(-3.2, 4.4)]
                slab(conc, ring, y - 0.9, y + 0.1)
                for t in (-2.4, 0, 2.4):
                    for v in (1.8, 3.7):
                        p = c(t, v)
                        k.pipe(pile, [(p[0], -3, p[1]), (p[0], y - 0.8, p[1])], 0.36, 8)
                for t in (-2.2, 2.2):                                 # tall steel panels, a strip of black rubber down each
                    slab(face, [c(t - 1.15, 4.4), c(t + 1.15, 4.4), c(t + 1.15, 5.0), c(t - 1.15, 5.0)], -0.6, y + 2.2)
                    slab_dark([c(t - 0.5, 5.0), c(t + 0.5, 5.0), c(t + 0.5, 5.25), c(t - 0.5, 5.25)], -0.4, y + 1.3)
                for t in (-1.6, 1.6):
                    p, q = c(t, 1.4), c(t, -2.6)
                    k.pipe(pile, [(p[0], y - 0.8, p[1]), (q[0], -3, q[1])], 0.36, 8)

    def slab_dark(ring, y0, y1):
        ring = right(ring)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            k.poly(dark, (b[0], y0, b[1]), (a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1]))
        k.poly(dark, *[(x, y1, z) for x, z in ring[::-1]])

    def cell(x, z, r=7.6, y=6.4, lamp=False):
        """One round cell of the breakwater: sheet steel filled with gravel, a concrete rim."""
        n = 28
        ring = [(x + r * math.cos(math.tau * i / n), z + r * math.sin(math.tau * i / n)) for i in range(n)]
        ring = right(ring)
        wrap(steel, ring, ring, -1.6, y, 5.6, 8.0)
        lid(gravel, ring, y - 0.02)
        rim = out(ring, 0.12)
        slab(conc, rim, y - 0.35, y + 0.25, over=False, under=False)
        small = out(ring, -0.6)
        for i in range(n):
            j = (i + 1) % n
            a, b, c, d = rim[i], rim[j], small[j], small[i]
            conc.poly(*[(p[0], y + 0.25, p[1]) for p in (d, c, b, a)])
        if lamp:
            k.pipe(white, [(x, y, z), (x, y + 6.5, z)], [0.3, 0.2], 8)
            k.box(yellow, (1.5, 1.5, 1.5), (x, y + 6.5, z))

    def cells(line, gap=14.2, **kw):
        long = sum(math.dist(a, b) for a, b in zip(line, line[1:]))
        n = round(long / gap)
        at = 0.0
        want = [long * i / n for i in range(n + 1)]
        for a, b in zip(line, line[1:]):
            d = math.dist(a, b)
            while want and want[0] <= at + d + 1e-6:
                t = (want.pop(0) - at) / d
                cell(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, lamp=not want, r=7.6 if want else 8.4, **kw)
            at += d

    def floor(ring, y):
        tilt = y if callable(y) else (lambda x, z: y)
        r = right(ring)
        lid(tar, r, 0, tilt=tilt)
        for a, b in zip(r, r[1:] + r[:1]):
            ya, yb = tilt(*a), tilt(*b)
            conc.poly((b[0], yb - 1.0, b[1]), (a[0], ya - 1.0, a[1]), (a[0], ya, a[1]), (b[0], yb, b[1]))
        lid(conc, r, 0, False, tilt=lambda x, z: tilt(x, z) - 1.0)
        for x, z, _, _ in steps(out(r, -1.6) + [out(r, -1.6)[0]], 11):
            k.pipe(grey, [(x, -3, z), (x, tilt(x, z) - 1.0, z)], 0.5, 10)

    def finish(name):
        parts = [s.solid("tsw_" + str(i)) for i, s in enumerate((conc, steel, glass, hall, clad, top, gravel, tar, face)) if s.faces]
        o = join(parts + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
        shade(o, 7, 0.55, 10, False)
        return o

    return SimpleNamespace(**locals())


def berths(name):
    t = tools(LAND)
    floor, room, walkway, tower, hoist, fender, cell, cells = t.floor, t.room, t.walkway, t.tower, t.hoist, t.fender, t.cell, t.cells
    k, conc, clad, top, hall, tar, white, slab_dark = t.k, t.conc, t.clad, t.top, t.hall, t.tar, t.white, t.slab_dark
    # ---- Floors round the car ramps, just under the game's own roads: the wide head of the first ramp, and the two crossings.
    floor([(-82, -72), (-57, -84), (-58, -62), (-48, -51), (-56, -44), (-76, -55), (-84, -58)], lambda x, z: 11.35 + max(0, (x + 70)) * 0.02)
    floor([(-36, -16), (-31, -21), (-25, -30), (-19, -34), (-10, -26), (-8, -17), (-16, -6), (-23, -2)], 12.7)
    floor([(16, 33), (19, 28), (34, 23), (41, 29), (50, 29), (50, 37), (30, 43), (22, 51), (13, 48)], 12.6)

    # ---- Halls and walkways.
    a = [(-76, -41), (-62.5, -20), (-72, -7.6), (-93, -25)]
    room(a, 9.4, 17.0, legs=[(-88, -25), (-76, -36), (-67, -22), (-72, -12), (-80, -19)])
    walkway([(-68, -30), (-47, -9)], 9.4, 4.4, 7.0)
    walkway([(-47, -9), (-28, 12)], 9.2, 3.1, 5.0)
    walkway([(-89, -23), (-104, -9), (-118, 6)], [13.2, 14.6, 15.4], 3.6)
    tower(-120.4, 6.4, 45, 23.8, (-128, 3.5))
    walkway([(-28, 12), (-46, 34), (-60, 50)], [9.4, 12.4, 14.6], 3.6)
    tower(-62, 47.4, 45, 23.2, (-69, 45))
    walkway([(-28, 12), (-10, 28)], 9.4, 4.0, 5.6)
    b = [(-6.5, 23), (2, 29), (6.6, 43), (-2, 47), (-16, 31)]
    room(b, 9.4, 14.4, legs=[(-10, 30), (-3, 27), (1, 40), (-2, 44)])
    walkway([(0, 45.5), (-12, 59), (-30, 76.5)], [9.6, 10.6, 11.2], 3.6)
    tower(-31.4, 77.4, 45, 20.2, (-27, 84))
    walkway([(3, 42), (13, 50), (22, 56), (47, 54), (80, 48.6)], 9.0, 3.0, 4.4, base=None)
    room([(82, 53), (89, 48.6), (101, 53), (103.5, 58), (98, 64.6), (84, 59.6)], 9.2, 13.6, legs=[(88, 52), (98, 55), (96, 61), (87, 57)])
    walkway([(102, 58), (129, 71)], [9.4, 10.6], 3.0, 3.0)
    tower(131.5, 72.6, 26, 18.6, (139, 75.6))
    walkway([(47, 53), (44.4, 31.6)], [9.0, 9.2], 3.0, 4.0, base=LAND - 1)
    walkway([(44.4, 31.6), (71, 4)], [9.2, 9.8], 3.4, 4.6, base=LAND - 1)
    # The passenger building over the drop-off, its two lower wings.
    q = [(70, -29), (84, -28.6), (96, -18.6), (102.4, -10.8), (102.4, 2), (74.4, 3.4), (70.4, -0.6)]
    room(q, 9.8, 15.0, base=LAND - 1, legs=())
    ground = right(out(q, -2.0))
    wrap(hall, ground, ground, LAND - 0.8, 9.1, 9.0, 4.7)
    for ring in ([(70, -30), (69, -33.6), (75.6, -43), (83.4, -44.6), (89, -39), (89, -25.6), (84, -29.4)], [(101.4, -13), (112.6, -13), (115.2, -6.8), (104.8, 1.6), (103.2, 1.6)]):
        r = right(ring)
        slab(clad, r, 10.1, 10.8, over=False)
        lid(top, r, 10.8)
        for x, z in out(r, -1.0):
            k.pipe(white, [(x, LAND - 1, z), (x, 10.1, z)], 0.28, 8)
    for x, z, w, d in ((94, -20, 3.4, 3), (90, -15.6, 5, 3.4), (80, -8, 6, 2.6), (76, -2, 2.4, 2.4)):
        slab(clad, [(x - w / 2, z - d / 2), (x + w / 2, z - d / 2), (x + w / 2, z + d / 2), (x - w / 2, z + d / 2)], 15.0, 16.6, under=False)
    # Two workshops by the shore.
    for ring, h in (([(34, 71), (43.6, 60), (54, 71), (46, 82)], 9.9), ([(51, 78), (59.4, 68), (69, 75.6), (59, 85.4)], 11.3), ([(61, 66.4), (69, 57), (75.4, 68), (69.4, 74.6)], 8.6)):
        r = right(ring)
        wrap(clad, r, r, LAND - 1.2, h, 6.0, 6.0)
        slab(top, out(r, 0.4), h, h + 0.3)
        c = np.mean(np.array(r), 0)
        for i in (0, 2):
            p, q_ = np.array(r[i]), np.array(r[(i + 1) % 4])
            n = np.array(((q_ - p)[1], -(q_ - p)[0])) / np.linalg.norm(q_ - p)
            m = (p + q_) / 2
            e = (q_ - p) / np.linalg.norm(q_ - p)
            n = n if (m - c) @ n > 0 else -n
            pts = [tuple(m + e * s * 2.2 + n * d) for s, d in ((-1, 0.0), (1, 0.0), (1, 0.12), (-1, 0.12))]
            slab_dark(pts, LAND - 1, LAND + 4)

    # ---- The ramps' hoists.
    hoist([(-98, -45), (-122, -18)], 12.2)
    hoist([(-51, 12), (-66, 31)], 13.6)
    hoist([(16, 52), (-3, 72)], 17.0, half=8.5, along=3.0)
    for x, z, h in ((162, 60, 11.5), (186, 52, 11.5)):
        hoist([(x, z - 20), (x, z)], h, half=5.2)
    for x, ends in ((162, (32, 66)), (186, (30, 57))):                # the two small berths' own ramps
        ring = [(x - 4, ends[0]), (x + 4, ends[0]), (x + 4, ends[1]), (x - 4, ends[1])]
        lid(tar, ring, LAND + 0.35)
        slab(conc, ring, LAND - 0.7, LAND + 0.3, over=False)
        for s in (-3.9, 3.9):
            k.box(white, (0.14, 0.9, ends[1] - ends[0]), (x + s, LAND + 0.35, sum(ends) / 2))

    # ---- Fender walls, end cells, breakwaters.
    fender([(-112, 20), (-126, 32), (-184, 101)])
    cell(-188, 105, 6.0, 5.6, lamp=True)
    fender([(-20, 33), (-42, 60), (-129, 151)])
    cell(-133, 155, 5.6, 5.6, lamp=True)
    fender([(-42, 60), (-62, 47)], faces=(), gap=9)
    fender([(-67, 83), (-49, 97), (-36, 84)], faces=())
    fender([(22, 70), (-24, 137.5), (-92, 228)], faces=(1,), gap=22)
    fender([(145, 52), (106, 118), (62, 200)], faces=(-1,))
    fender([(172, 40), (163, 104), (155, 168)], faces=(1,), gap=22)
    cells([(-115, -60), (-134, -52), (-146, -34), (-350, 175)])
    cells([(-95, 233), (-120, 268), (-159, 319)])
    for x, z, r in ((211.6, 125, 5.4), (214.6, 148, 5.6), (203, 92.6, 3.0), (212, 180, 5.0)):
        cell(x, z, r, 5.4)

    return t.finish(name)


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [berths(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 5, 10), 130, ((200, 35), (140, 30), (320, 30), (20, 30)), 1200)
