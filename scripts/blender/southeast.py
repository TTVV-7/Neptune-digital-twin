"""What the landmark scripts of Kuala Lumpur, Jakarta and Manila (kuala-lumpur.py, jakarta.py, manila.py) share: rows of arches,
a town church's front and bell tower, a Chinatown's gate, and the running of each script. (mason.py's Kit draws them; metres, y up.)"""
import math
import os

import lib
from lib import export, mat, reset
from mason import TAU, Frame, mix
from tokyo import SIDES, facing, skirt
from towers import ccw, walls


def build(names, made, args):
    """OUT_DIR [id ...]: a file for each."""
    out, *ids = args
    todo = {names.get(f.__name__, f.__name__.replace("_", "-")): f for f in made}
    for i in ids or todo:
        reset()
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [todo[i]()])
        print("made", i, flush=True)


def sides_of(pts):
    """The sides of a plan: ( frame, half its length ), the frames facing out."""
    return walls(ccw(pts))


def moved(F, d):
    """The same wall, moved out by d."""
    return Frame((F.o[0] + F.n[0] * d, F.o[1], F.o[2] + F.n[1] * d), F.t, F.n)


def arches(k, wall, F, s0, s1, y0, y1, n, fill=0.62, head=0.6, thick=0.8, hood=None, back=None, trim=None, rise=1.0, sill=None):
    """A stretch of wall cut by n arched openings: fill of each bay's width, `head` how far up they spring, rise over 1 taller than round."""
    w = (s1 - s0) / n
    for i in range(n):
        a = s0 + i * w
        half = w * fill / 2
        spring = min(y0 + (y1 - y0) * head, y1 - half * rise - 0.12)
        spring = max(spring, y0 + 0.2)
        r = min(rise, (y1 - spring - 0.1) / half)
        k.arch(wall, F, a, a + w, y0, y1, a + w / 2, half, spring, None if sill is None else y0 + sill, thick, 6, None, back, False, None, r)
        if hood:
            t, p = hood
            top = [(a + w / 2 - half * math.cos(math.pi * j / 6), spring + half * r * math.sin(math.pi * j / 6)) for j in range(7)]
            out = [(a + w / 2 - (half + t) * math.cos(math.pi * j / 6), spring + (half * r + t) * math.sin(math.pi * j / 6)) for j in range(7)]
            k.grid(trim or wall, [[F(s, y, p) for s, y in top], [F(s, y, p) for s, y in out], [F(s, y, 0) for s, y in out]], angle=30)


def canopy_tower(k, skin, post, at, r, y):
    """An umbrella of cloth on one post, open."""
    k.pipe(post, [(at[0], 0, at[1]), (at[0], y, at[1])], 0.16, 6)
    ring = [(at[0] + math.cos(TAU * i / 8) * r, y + 1.4 - (0 if i % 2 else 0.5), at[1] + math.sin(TAU * i / 8) * r) for i in range(8)]
    for i in range(8):
        k.poly(skin, (at[0], y - 0.4, at[1]), ring[i], ring[(i + 1) % 8])


def pediment(k, m, F, half, y, rise, d=0.6):
    """A triangular gable with its mouldings."""
    k.poly(m, F(-half, y, d * 0.4), F(half, y, d * 0.4), F(0, y + rise, d * 0.4))
    for s in (-1, 1):
        k.grid(m, [[F(s * half * 1.04, y + q, e) for q, e in ((-0.1, d), (0.6, d), (0.6, 0))], [F(0, y + rise + q, e) for q, e in ((0.1, d), (0.8, d), (0.8, 0))]], angle=15)
    k.box(m, (2 * half * 1.04, 0.6, d), (0, y - 0.3, d / 2), F)


def pilasters(k, m, F, at, y0, y1, w=0.8, d=0.4):
    for s in at:
        k.box(m, (w, y1 - y0, d), (s, y0, d / 2), F)
        k.box(m, (w * 1.4, 0.5, d * 1.5), (s, y1 - 0.5, d * 0.6), F)
        k.box(m, (w * 1.4, 0.6, d * 1.5), (s, y0, d * 0.6), F)


def octagon(k, m, at, r, y0, y1, trim=None, cap=0.4):
    k.turned(m, [(r, y0), (r, y1)], 8, (at[0], 0, at[1]), turn=TAU / 16, angle=10)
    if trim:
        k.turned(trim, [(r, y1 - 0.5), (r + cap, y1 - 0.3), (r + cap, y1 + 0.1), (0.05, y1 + 0.12)], 8, (at[0], 0, at[1]), turn=TAU / 16, angle=10)


def belfry(k, m, trim, dark, at, r, y0, tiers, step=0.9, roof=None, tall=3.0, sides=8):
    """An eight-sided bell tower: `tiers` heights, each narrower than the last, an arch in every side, a cap."""
    x, z = at
    y = y0
    for h in tiers:
        q = r * math.cos(math.pi / sides)
        half = r * math.sin(math.pi / sides)
        for i in range(sides):
            t = TAU * i / sides
            F = facing(x + math.cos(t) * q, z + math.sin(t) * q, math.cos(t), math.sin(t))
            arches(k, m, F, -half, half, y, y + h, 1, 0.5, 0.52, 0.4, (0.12, 0.08), dark, trim)
        k.turned(trim, [(r, y + h - 0.35), (r + 0.4, y + h - 0.15), (r + 0.4, y + h + 0.15), (r * step * 0.9, y + h + 0.25)], sides, (x, 0, z), turn=math.pi / sides, angle=10)
        y += h
        r *= step
    k.turned(roof or trim, [(r * 1.0 * math.cos(i / 6 * math.pi / 2) + 0.02, y + tall * 0.7 * math.sin(i / 6 * math.pi / 2)) for i in range(7)], sides * 2, (x, 0, z), angle=50)
    k.pipe(trim, [(x, y + tall * 0.6, z), (x, y + tall * 1.2, z)], 0.14, 5)
    k.pipe(trim, [(x, y + tall, z - 0.5), (x, y + tall, z + 0.5)], 0.1, 4)
    return y


def gate(k, spans, y, tile=None, body=None, high=2.6, roof=1.0):
    """A Chinatown's gate across a street: +x the way through. spans: the posts' z, from one side to the other, the widest gap the road.
    Red posts, a lintel in green and gold over each opening, a roof of glazed tile on every one."""
    red, gold, green, m = body or mat("cn_red", 0x8F2A20, 0.7), mat("cn_gold", 0xD2A23C, 0.35, 0.7), mat("cn_green", 0x2F6A62, 0.7), mat("cn_marble", 0xE3E0D6, 0.8)
    tile = tile or mat("cn_tile_yellow", 0xD69A28, 0.42, 0.12)
    wide = max(b - a for a, b in zip(spans, spans[1:]))
    for z in spans:
        inner = any(abs(z - a) < 0.01 or abs(z - b) < 0.01 for a, b in zip(spans, spans[1:]) if b - a > wide - 0.01)
        for x in (-1.3, 1.3):
            k.turned(m, [(0.85, 0), (0.85, 1.0), (0.6, 1.3)], 10, (x, 0, z))
            k.turned(red, [(0.45, 1.2), (0.42, y + (2 if inner else 0))], 10, (x, 0, z))
    for a, b in zip(spans, spans[1:]):
        c, h = (a + b) / 2, (b - a) / 2
        top = y + (2.4 if b - a > wide - 0.01 else 0)
        for q, mm, t in ((0, green, 0.7), (0.9, red, high - 1.4), (high - 0.5, green, 0.5)):
            k.box(mm, (3.2, t, 2 * h), (0, top + q, c))
        for x in (-1, 1):
            k.box(gold, (0.1, max(0.5, high - 1.9), h * 1.3), (x * 1.64, top + 1.1, c))
            for i in range(max(2, round(h / 1.2))):
                k.box(gold, (0.12, 0.3, 0.7), (x * 1.64, top + 0.2, mix(c - h * 0.8, c + h * 0.8, i / max(1, round(h / 1.2) - 1))))
        skirt(k, tile, red, 3.4 * roof, h + 1.0, 0.25, max(0.4, h - 0.7), top + high, top + high + 2.0 * roof, (0, c), 0.9, 0.9, 5, 1.4, 0.3)
        k.box(tile, (0.45, 0.6, max(0.8, 2 * h - 1.2)), (0, top + high + 1.95 * roof, c))
        for s in (-1, 1):
            k.pipe(gold, [(0, top + high + 2.3 * roof, c + s * max(0.3, h - 0.9)), (0, top + high + 3.3 * roof, c + s * max(0.5, h - 0.2))], 0.18, 5, 0.05)


def person(k, m, at, h, face=0.0, left=None, right=None, stride=0.0, skirted=False):
    """Someone cast in bronze, h tall, standing on `at` looking along `face` (radians from +x toward +z). left, right: where a hand
    is, in body heights ( forward, up, out ) from the shoulder; stride: how far apart the feet are, fore and aft."""
    c, s = math.cos(face), math.sin(face)
    P = lambda f, u, o: (at[0] + (f * c - o * s) * h, at[1] + u * h, at[2] + (f * s + o * c) * h)  # noqa: E731
    r = lambda q: q * h  # noqa: E731
    for o, f in ((-0.055, stride / 2), (0.055, -stride / 2)):
        k.pipe(m, [P(0, 0.52, o), P(f * 0.62 + 0.02, 0.28, o * 1.1), P(f, 0.03, o * 1.15)], [r(0.062), r(0.046), r(0.03)], 8)
        k.pipe(m, [P(f - 0.03, 0.02, o * 1.15), P(f + 0.09, 0.015, o * 1.3)], [r(0.026), r(0.02)], 6)
    if skirted:
        k.turned(m, [(r(0.12), 0.02 * h), (r(0.1), 0.3 * h), (r(0.095), 0.52 * h)], 12, at)
    k.pipe(m, [P(0, 0.48, 0), P(0, 0.56, 0), P(0.005, 0.68, 0), P(0.01, 0.78, 0), P(0, 0.83, 0)], [r(0.085), r(0.076), r(0.09), r(0.1), r(0.05)], 10)
    k.pipe(m, [P(0, 0.8, -0.1), P(0, 0.81, 0.1)], r(0.045), 8)
    k.pipe(m, [P(0, 0.82, 0), P(0.01, 0.88, 0)], r(0.032), 8)
    k.ball(m, r(0.058), P(0.012, 0.93, 0), (0.95, 1.2, 0.9), 12, 8)
    for o, hand in ((-0.115, left), (0.115, right)):
        f, u, w = hand or (0.05, -0.33, 0.04)
        sg = 1 if o > 0 else -1
        mid = P(f * 0.5 - 0.02, 0.8 + u * 0.5 - (0.04 if abs(u) < 0.2 else 0), o + sg * (w * 0.5 + 0.03))
        k.pipe(m, [P(0, 0.805, o), mid, P(f, 0.8 + u, o + sg * w)], [r(0.036), r(0.03), r(0.022)], 7)
        k.ball(m, r(0.026), P(f * 1.04, 0.8 + u * 1.04, o + sg * w * 1.04), (1, 1, 1), 6, 5)


def ringed(k, m, at, r0, r1, y0, y1, n=48, rake=0.0):
    """A flat ring with sides: r may be ( x, z ) for an oval."""
    a = r0 if isinstance(r0, tuple) else (r0, r0)
    b = r1 if isinstance(r1, tuple) else (r1, r1)
    P = lambda q, i, y: (at[0] + math.cos(TAU * i / n) * q[0], y, at[1] + math.sin(TAU * i / n) * q[1])  # noqa: E731
    k.grid(m, [[P(b, i, y0) for i in range(n)], [P(b, i, y1) for i in range(n)], [P(a, i, y1 + rake) for i in range(n)], [P(a, i, y0 + rake) for i in range(n)], [P(b, i, y0) for i in range(n)]], True, 25)


def tiled(k, tile, x0, x1, z0, z1, y, rise, over=0.7, dormers=0, wall=None, along=None):
    """A hipped roof of red tile, small dormers along its long sides."""
    x0, x1, z0, z1 = x0 - over, x1 + over, z0 - over, z1 + over
    long_z = (z1 - z0) > (x1 - x0) if along is None else along
    r = min(x1 - x0, z1 - z0) / 2
    P = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    if long_z:
        a, b = (cx, y + rise, z0 + r), (cx, y + rise, z1 - r)
        for f in ((P[0], P[1], a), (P[1], P[2], b, a), (P[2], P[3], b), (P[3], P[0], a, b)):
            k.poly(tile, *f)
    else:
        a, b = (x0 + r, y + rise, cz), (x1 - r, y + rise, cz)
        for f in ((P[0], P[1], b, a), (P[1], P[2], b), (P[2], P[3], a, b), (P[3], P[0], a)):
            k.poly(tile, *f)
    for i in range(dormers):
        for s in (-1, 1):
            t = (i + 0.5) / dormers
            if long_z:
                F = facing(cx + s * r * 0.62, mix(z0 + r, z1 - r, t), s, 0)
            else:
                F = facing(mix(x0 + r, x1 - r, t), cz + s * r * 0.62, 0, s)
            y0 = y + rise * 0.36
            k.box(wall, (1.3, 1.6, 1.6), (0, y0, -0.8), F)
            k.box(mat("col_dark", 0x33413A, 0.9), (0.8, 1.0, 0.1), (0, y0 + 0.3, 0.02), F)
            pediment(k, wall, F, 0.8, y0 + 1.6, 0.7, 0.2)


def colonial(k, wall, trim, shut, dark, F, h, floors, n, y0=0.8, door=(), tall=0.6, wide=0.42, bars=2):
    """Rows of tall sash windows with green shutters open beside them."""
    for y, H in floors:
        for i in range(n):
            if (y, i) in door:
                continue
            s = mix(-h, h, (i + 0.5) / n)
            w = 2 * h / n * wide
            t = H * tall
            k.box(trim, (w + 0.36, t + 0.36, 0.16), (s, y + H * 0.2 - 0.18, 0.04), F)
            k.box(dark, (w, t, 0.12), (s, y + H * 0.2, 0.09), F)
            if bars > 0:
                k.box(trim, (0.1, t, 0.14), (s, y + H * 0.2, 0.12), F)
            if bars > 1:
                k.box(trim, (w, 0.1, 0.14), (s, y + H * 0.2 + t * 0.55, 0.12), F)
            if shut:
                for q in (-1, 1):
                    k.box(shut, (w * 0.5, t, 0.1), (s + q * w * 0.8, y + H * 0.2, 0.14), F)
