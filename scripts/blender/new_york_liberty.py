"""Liberty State Park, across the water from Lower Manhattan, for City Drive (new-york.py makes it): the railroad terminal of 1889, red brick under steep slate
roofs, a clock four metres wide in its gable and a cupola on the tallest of them; the long concourse behind it that led to its trains.
Metres, y up, +x out toward the Hudson from the middle of its front, +z to the right of that. On its mapped outline, its heights and details from photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_corners import spread  # noqa: E402
from new_york_harbor import words  # noqa: E402
from new_york_midtown import aside, flat, y  # noqa: E402

HALF, DEEP, EAVES, MID, TALL = 33.3, 13.0, 10.6, 11.2, 16.4           # (Half its front, how deep that range is; the wings' eaves; half the middle block, its eaves.)


def liberty_terminal():
    k = Kit()
    brick, rust, stone = mat("lt_brick", 0xA4543F, 0.88), mat("lt_rust", 0x874132, 0.88), mat("lt_stone", 0x8E5444, 0.85)
    slate, copper, green = mat("lt_slate", 0x596067, 0.72), mat("lt_copper", 0x5E8F7E, 0.65), mat("lt_green", 0x35534A, 0.55)
    pane, warm, dark = mat("lt_pane", 0x4F6069, 0.12, 0.3), mat("lt_room_door_beam_w", 0xD8AE6E, 0.3), mat("lt_dark", 0x201D1B, 0.9)
    face, ink, white = mat("lt_dial_beam_w", 0xF1ECDD, 0.4), mat("lt_ink", 0x1D1B1A, 0.6), mat("lt_urn", 0xC9C0B0, 0.7)
    base, tin = mat("lt_base", 0x9A958B, 0.85), mat("lt_tin", 0x6F7B78, 0.6, 0.2)
    lit = [0]

    def glass(share=3):
        lit[0] += 1
        return warm if (lit[0] * 7) % 10 < share else pane

    def opening(F, a, b, v0, v1, c, half, foot, spring, cols=2, rows=1, hood=0.3, thick=0.42, back=None, wall=None, door=False):
        """A stretch of wall with a round-headed window in it, and the window's green bars."""
        k.arch(wall or brick, F, a, b, y(v0), y(v1), c, half, y(spring), foot=y(foot), thick=thick, n=10, back=back or glass(), hood=None)
        if hood:
            n = 12
            arc = lambda r, d: [F(c - r * math.cos(math.pi * i / n), y(spring) + r * math.sin(math.pi * i / n), d) for i in range(n + 1)]  # noqa: E731
            k.grid(rust, [arc(half + hood * 0.1, 0.0), arc(half + hood * 0.1, 0.05), arc(half + hood * 0.85, 0.05), arc(half + hood, 0.12), arc(half + hood * 1.25, 0.12), arc(half + hood * 1.3, 0.0)], angle=25)
        if back is dark:
            return
        d, w = 0.08 - thick, 0.09 + half * 0.03
        for i in range(cols + 1):
            s = mix(c - half + w / 2, c + half - w / 2, i / cols)
            top = spring + math.sqrt(max(0.0, half * half - (s - c) ** 2)) * 0.98
            k.box(green, (w, top - foot, 0.12), (s, y(foot), d), F)
        for i in range(rows + 1):
            k.box(green, (half * 2, 0.12 if i else 0.2, 0.12), (c, y(mix(foot, spring, i / rows)), d), F)
        n = 10
        k.pipe(green, [F(c - (half - 0.05) * math.cos(math.pi * i / n), y(spring) + (half - 0.05) * math.sin(math.pi * i / n), d) for i in range(n + 1)], 0.08, 4, caps=False)
        if door:                                                      # (Doors to a man's height and a half, the lights over them.)
            flat(k, green, F, c - half, c + half, foot, foot + 2.5, d + 0.03)
            for i in range(cols):
                s = mix(c - half, c + half, (i + 0.5) / cols)
                flat(k, warm, F, s - half / cols * 0.55, s + half / cols * 0.55, foot + 1.35, foot + 2.2, d + 0.05)
        else:
            k.box(base, (half * 2 + 0.4, 0.16, 0.24), (c, y(foot - 0.16), 0.04), F)

    def eave(F, s0, s1, v, ends=True, out=0.7):
        k.cornice(rust, F, s0, s1, [(0, y(v - 0.55)), (0.12, y(v - 0.5)), (0.14, y(v - 0.2)), (0.3, y(v - 0.12)), (0.3, y(v))], ends)
        k.cornice(green, F, s0, s1, [(0.3, y(v)), (out, y(v + 0.02)), (out + 0.06, y(v + 0.18)), (out - 0.05, y(v + 0.24)), (0.2, y(v + 0.3))], ends)

    def hip(m, x0, x1, z0, z1, v, x2, x3, z2, z3, top, out=0.65, bell=0.35):
        """A steep hipped roof, its foot kicked out a little, up to a small flat."""
        a = [(x0 - out, z0 - out), (x1 + out, z0 - out), (x1 + out, z1 + out), (x0 - out, z1 + out)]
        c = [(x2, z2), (x3, z2), (x3, z3), (x2, z3)]
        b = [(mix(p[0], q[0], 0.13), mix(p[1], q[1], 0.13)) for p, q in zip(a, c)]
        h = mix(v, top, 0.13) - bell
        for j in range(4):
            i = (j + 1) % 4
            for lo, hi, l, u in ((a, b, v, h), (b, c, h, top)):
                k.poly(m, (lo[j][0], y(l), lo[j][1]), (lo[i][0], y(l), lo[i][1]), (hi[i][0], y(u), hi[i][1]), (hi[j][0], y(u), hi[j][1]))
            k.pipe(copper, [(a[j][0], y(v + 0.05), a[j][1]), (b[j][0], y(h + 0.05), b[j][1]), (c[j][0], y(top + 0.05), c[j][1])], 0.12, 5, caps=False)
        k.poly(copper, *[(p[0], y(top), p[1]) for p in c])
        return a, c

    def dormer(F, s, d, v, wide, high, peak, back, lights=2):
        """A slate-sided dormer with a pair of sashes and a steep little roof of its own, its front d out, running back into the roof."""
        w = wide / 2
        flat(k, green, F, s - w, s + w, v, v + high, d)
        for a, b in zip(spread(s - w + 0.12, s + w - 0.12, lights), spread(s - w + 0.12, s + w - 0.12, lights)[1:]):
            flat(k, glass(4), F, a + 0.08, b - 0.08, v + 0.22, v + high - 0.75, d + 0.03)
            flat(k, pane, F, a + 0.08, b - 0.08, v + high - 0.65, v + high - 0.18, d + 0.03)
            k.box(green, (b - a - 0.16, 0.08, 0.05), ((a + b) / 2, y(v + high * 0.42), d + 0.04), F)
        for e in (-1, 1):
            k.poly(slate, F(s + e * w, y(v), d), F(s + e * w, y(v + high), d), F(s + e * w, y(v + high), d - back), F(s + e * w, y(v), d - back))
            o = w + 0.28
            k.poly(slate, F(s + e * o, y(v + high - 0.05), d + 0.3), F(s, y(v + peak), d - w * 0.55), F(s, y(v + peak), d - back - 1.2), F(s + e * o, y(v + high - 0.05), d - back - 0.6))
        o = w + 0.28
        k.poly(slate, F(s - o, y(v + high - 0.05), d + 0.3), F(s + o, y(v + high - 0.05), d + 0.3), F(s, y(v + peak), d - w * 0.55))
        k.box(green, (o * 2, 0.14, 0.2), (s, y(v + high - 0.12), d + 0.22), F)
        k.pipe(copper, [F(s, y(v + peak), d - w * 0.55), F(s, y(v + peak + 0.7), d - w * 0.55)], [0.05, 0.02], 4)

    F = Frame((0, 0, 0), (0, -1), (1, 0))
    # ---- The front: a wing of three bays and an end pavilion either side of the middle.
    for e in (-1, 1):
        for i in range(3):
            a, b = sorted((e * (MID + i * 4.1), e * (MID + (i + 1) * 4.1)))
            opening(F, a, b, 0.0, 6.2, (a + b) / 2, 1.4, 0.12, 3.35, 3, 3, 0.34, door=i == 1)
            opening(F, a, b, 6.2, EAVES, (a + b) / 2, 0.98, 7.15, 8.35, 2, 2, 0.34)
            dormer(F, (a + b) / 2, -0.05, EAVES + 0.75, 2.3, 2.75, 5.0, 3.6)
        a, b = sorted((e * (MID + 12.3), e * HALF))
        opening(F, a, b, 0.0, 6.4, (a + b) / 2, 2.25, 0.0, 3.55, thick=3.5, back=dark, hood=0.5)
        for q in (-1, 1):
            c = (a + b) / 2 + q * 1.75
            opening(F, min(c - 1.75, a) if q < 0 else c - 1.75, max(c + 1.75, b) if q > 0 else c + 1.75, 6.4, EAVES, c, 0.98, 7.15, 8.35, 2, 2, 0.34)
        # The pavilion's side, and its walls above the low wing behind.
        S = Frame((-DEEP / 2, 0, -e * HALF), (e, 0), (0, -e))
        for i in range(3):
            c = (i - 1) * 4.1
            opening(S, c - 2.05 - (i == 0) * 0.35, c + 2.05 + (i == 2) * 0.35, 0.0, 6.2, c, 1.15, 0.85, 3.4, 2, 3, 0.34)
            opening(S, c - 2.05 - (i == 0) * 0.35, c + 2.05 + (i == 2) * 0.35, 6.2, EAVES, c, 0.98, 7.15, 8.35, 2, 2, 0.34)
        eave(S, -DEEP / 2, DEEP / 2, EAVES)
        eave(F, min(e * MID, e * HALF), max(e * MID, e * HALF), EAVES)
        z0, z1 = sorted((-e * (MID + 12.0), -e * HALF))
        _, top = hip(slate, -DEEP, 0, z0, z1, EAVES + 0.25, -DEEP / 2 - 1.5, -DEEP / 2 + 1.5, (z0 + z1) / 2 - 0.5, (z0 + z1) / 2 + 0.5, 22.3)
        for x in (-DEEP / 2 - 1.5, -DEEP / 2 + 1.5):
            k.pipe(copper, [(x, y(22.3), (z0 + z1) / 2), (x, y(23.4), (z0 + z1) / 2), (x, y(24.4), (z0 + z1) / 2)], [0.12, 0.06, 0.02], 5)
            k.ball(copper, 0.2, (x, y(23.3), (z0 + z1) / 2), (1, 1, 1), 6, 5)
        dormer(F, (a + b) / 2, -0.15, EAVES + 1.3, 2.8, 3.2, 6.6, 3.4)
        dormer(S, 0, -0.15, EAVES + 1.3, 2.8, 3.2, 6.6, 3.0)
        # The wing's roof, steep to the front and to the back, flat on top.
        z0, z1 = -e * MID, -e * (MID + 13.5)
        for x0, x1 in ((0.65, -4.4), (-DEEP - 0.65, -DEEP + 4.4)):
            k.poly(slate, (x0, y(EAVES + 0.25), z0), (x0, y(EAVES + 0.25), z1), (x1, y(16.2), z1), (x1, y(16.2), z0))
        k.poly(tin, (-4.4, y(16.2), z0), (-4.4, y(16.2), z1), (-DEEP + 4.4, y(16.2), z1), (-DEEP + 4.4, y(16.2), z0))
        for x in (-4.4, -DEEP + 4.4):
            k.box(copper, (0.25, 0.3, abs(z1 - z0)), (x, y(16.1), (z0 + z1) / 2))
        # Behind it, brick to the eaves.
        R = Frame((-DEEP, 0, 0), (0, 1), (-1, 0))
        flat(k, brick, R, *sorted((-e * MID, -e * HALF)), 0, EAVES)
        k.box(base, (abs(HALF - MID) + 0.1, 0.6, 0.12), (e * (HALF + MID) / 2, y(0), 0.02), F)
    # ---- The middle block, a storey taller: a great door either side of the clock's tower, two windows over it, then three small ones under one arch.
    M = aside(F, 0, 0.35)
    for e in (-1, 1):
        a, b = sorted((e * 4.2, e * MID))
        c = (a + b) / 2
        opening(M, a, b, 0.0, 6.3, c, 2.1, 0.0, 3.35, 4, 3, 0.45, door=True)
        for q in (-1, 1):
            s = c + q * 1.42
            opening(M, a if q < 0 else c, c if q < 0 else b, 6.3, 11.2, s, 0.86, 7.4, 9.0, 2, 2, 0.4)
        stops = [a, c - 0.62, c + 0.62, b]
        for i in range(3):
            opening(M, stops[i], stops[i + 1], 11.2, 15.0, c + (i - 1) * 1.24, 0.42, 12.0, 13.4, 1, 1, 0.0)
        n = 12
        arc = lambda r, d, c=c: [M(c - r * math.cos(math.pi * i / n), y(13.35) + r * 0.72 * math.sin(math.pi * i / n), d) for i in range(n + 1)]  # noqa: E731
        k.grid(rust, [arc(2.1, 0.0), arc(2.1, 0.1), arc(2.4, 0.1), arc(2.4, 0.0)], angle=25)
        flat(k, brick, M, a, b, 15.0, TALL)
        for v in (11.15, 6.25):
            k.box(rust, (b - a, 0.16, 0.12), (c, y(v), 0.04), M)
        for s in (a, b):
            k.pipe(green, [M(s, y(0.2), 0.12), M(s, y(TALL - 0.3), 0.12)], 0.07, 5)
        S = Frame((-DEEP / 2 + 0.1, 0, -e * MID), (e, 0), (0, -e))
        flat(k, brick, S, -DEEP / 2 - 0.35, DEEP / 2 + 0.25, EAVES, TALL)
        eave(S, -DEEP / 2 - 0.35, DEEP / 2 + 0.25, TALL)
        eave(M, a, b, TALL)
    eave(Frame((-DEEP - 0.3, 0, 0), (0, 1), (-1, 0)), -MID, MID, TALL)
    flat(k, brick, Frame((-DEEP - 0.3, 0, 0), (0, 1), (-1, 0)), -MID, MID, EAVES - 1, TALL)
    hip(slate, -DEEP - 0.3, 0.35, -MID, MID, TALL + 0.25, -DEEP / 2 - 1.5, -DEEP / 2 + 1.5, -1.5, 1.5, 28.6)
    # ---- The clock's tower.
    T, W = aside(F, 0, 0.95), 4.2
    flat(k, brick, T, -W, W, 0, 1.0)
    for s0, s1, v0, v1 in ((-W, -1.75, 1.0, 3.2), (1.75, W, 1.0, 3.2), (-W, W, 3.2, 4.9), (-W, -2.2, 4.9, 6.4), (2.2, W, 4.9, 6.4), (-W, W, 6.4, 11.0)):
        flat(k, brick, T, s0, s1, v0, v1)
    flat(k, warm, T, -1.75, 1.75, 1.0, 3.2, -0.25)
    for i in range(7):
        k.box(green, (0.1 if i % 2 else 0.18, 2.2, 0.12), (mix(-1.75, 1.75, i / 6), y(1.0), -0.18), T)
    for v in (1.0, 2.1, 3.1):
        k.box(green, (3.5, 0.12, 0.12), (0, y(v), -0.18), T)
    k.box(base, (3.9, 0.2, 0.3), (0, y(0.8), 0.06), T)
    k.box(rust, (4.1, 0.35, 0.12), (0, y(3.25), 0.04), T)
    for i in range(3):
        c = (i - 1) * 1.45
        flat(k, glass(4), T, c - 0.45, c + 0.45, 4.9, 6.4, -0.3)
        k.box(green, (0.08, 1.5, 0.1), (c, y(4.9), -0.24), T)
        for q in (-0.6, 0.6):
            k.box(brick, (0.32, 1.5, 0.3), (c + q, y(4.9), -0.15), T)
    # Its balcony, green iron on two brackets.
    k.box(green, (5.6, 0.22, 1.5), (0, y(4.15), 0.75), T)
    for v in (4.5, 5.2):
        for a, b in (((-2.75, 1.45), (2.75, 1.45)), ((-2.75, 0), (-2.75, 1.45)), ((2.75, 0), (2.75, 1.45))):
            k.pipe(green, [T(a[0], y(v), a[1]), T(b[0], y(v), b[1])], 0.035, 4, caps=False)
    for i in range(23):
        k.box(green, (0.03, 0.75, 0.03), (mix(-2.75, 2.75, i / 22), y(4.42), 1.45), T)
    for s in (-2.3, 2.3):
        k.poly(green, T(s, y(4.15), 0), T(s, y(4.15), 1.4), T(s, y(3.1), 0))
        k.poly(green, T(s + 0.12, y(4.15), 0), T(s + 0.12, y(4.15), 1.4), T(s + 0.12, y(3.1), 0))
    # Two blind arches, three small windows under one more, then the clock in its carved square.
    n = 12
    for c, r, v, q in ((-1.9, 1.75, 8.1, 1.0), (1.9, 1.75, 8.1, 1.0), (0, 2.5, 13.1, 0.62)):
        arc = lambda w, d: [T(c - w * math.cos(math.pi * i / n), y(v) + w * q * math.sin(math.pi * i / n), d) for i in range(n + 1)]  # noqa: E731
        k.grid(rust, [arc(r, 0.0), arc(r, 0.09), arc(r + 0.28, 0.09), arc(r + 0.28, 0.0)], angle=25)
    stops = [-W, -0.75, 0.75, W]
    for i in range(3):
        opening(T, stops[i], stops[i + 1], 11.0, 15.2, (i - 1) * 1.5, 0.45, 11.8, 13.3, 1, 1, 0.0)
    flat(k, brick, T, -W, W, 15.2, 23.6)
    for e in (-1, 1):                                                 # (Piers at its corners, banded, on carved brackets.)
        k.box(rust, (0.95, 12.6, 0.28), (e * 3.72, y(11.0), 0.14), T)
        k.box(stone, (1.05, 0.9, 0.42), (e * 3.72, y(10.3), 0.16), T, 1.0)
        for i in range(8):
            k.box(stone, (1.02, 0.42, 0.36), (e * 3.72, y(16.2 + i * 0.9), 0.16), T)
        D = Frame((0.95 - 3.4, 0, -e * W), (e, 0), (0, -e))
        flat(k, brick, D, -3.4, 3.4, 0, 23.6)
        k.cornice(stone, D, -3.4, 3.4, [(0, y(23.0)), (0.2, y(23.1)), (0.3, y(23.5)), (0.55, y(23.6)), (0.55, y(23.85)), (0, y(23.9))], False)
        k.turned(white, [(0.42, 0), (0.45, 0.25), (0.22, 0.45), (0.34, 0.8), (0.42, 1.2), (0.24, 1.6), (0.3, 1.8), (0.12, 2.2), (0.0, 2.7)], 8, T(e * 3.75, y(23.9), 0.1))
    k.box(stone, (6.0, 6.0, 0.16), (0, y(16.8), 0.04), T)
    for a, b, w, h in ((-3.0, 16.8, 0.3, 6.0), (2.7, 16.8, 0.3, 6.0)):
        k.box(rust, (w, h, 0.34), (a + w / 2, y(b), 0.1), T)
    for i in range(9):
        k.box(rust, (0.44, 0.26, 0.2), (mix(-2.45, 2.45, i / 8), y(22.45), 0.14), T)
    dial(k, aside(T, 0, 0.12), 19.8, 2.15, white, face, ink)
    k.cornice(stone, T, -W, W, [(0, y(23.0)), (0.2, y(23.1)), (0.3, y(23.5)), (0.55, y(23.6)), (0.55, y(23.85)), (0, y(23.9))], False)
    # The gable, its name in it, and the roof it ends.
    apex = 29.4
    k.poly(brick, T(-W, y(23.85), 0.0), T(W, y(23.85), 0.0), T(0, y(apex), 0.0))
    for e in (-1, 1):
        k.grid(stone, [[T(e * q, y(v), d) for q, v in ((W + 0.15, 23.85), (0, apex + 0.1), (0, apex + 0.75), (W + 0.7, 23.85))] for d in (0.0, 0.4)], True, 20)
        k.poly(stone, *[T(e * q, y(v), 0.4) for q, v in ((W + 0.15, 23.85), (0, apex + 0.1), (0, apex + 0.75), (W + 0.7, 23.85))])
        k.poly(slate, T(e * (W + 0.4), y(23.8), 0.1), T(0, y(apex + 0.35), 0.1), T(0, y(apex + 0.35), -7.4), T(e * (W + 0.4), y(23.8), -5.6))
    k.box(rust, (4.4, 1.25, 0.12), (0, y(24.35), 0.05), T)
    words(k, stone, T, "CENTRAL", 0, 24.62, 0.72, 0.13, 0.12)
    cupola(k, (-DEEP / 2, 28.4), slate, copper, green, dark)
    # ---- The waiting room behind, under a steep roof with lights in it, and the low halls either side of that.
    x0, x1 = -DEEP - 0.3, -40.4
    for e in (-1, 1):
        S = Frame(((x0 + x1) / 2, 0, -e * MID), (e, 0), (0, -e))
        flat(k, brick, S, (x1 - x0) / 2, (x0 - x1) / 2, 6.0, 9.6)
        k.poly(slate, (x0, y(9.6), -e * (MID + 0.6)), (x1, y(9.6), -e * (MID + 0.6)), (x1, y(20.6), 0), (x0, y(20.6), 0))
        for i in range(5):
            u0, u1 = (i + 0.2) / 5, (i + 0.8) / 5
            P = lambda u, q, e=e: (mix(x0 - 1, x1, u), y(mix(9.6, 20.6, q)) + 0.12, -e * (MID + 0.6) * (1 - q))  # noqa: E731
            k.poly(warm, P(u0, 0.62), P(u1, 0.62), P(u1, 0.86), P(u0, 0.86))
        # The low hall.
        L = Frame(((-DEEP + x1) / 2, 0, -e * HALF), (e, 0), (0, -e))
        long = -DEEP - x1
        stops = spread(-long / 2, long / 2, 6)
        for a, b in zip(stops, stops[1:]):
            opening(L, a, b, 0.0, 6.0, (a + b) / 2, 1.2, 0.85, 3.4, 2, 3, 0.34)
        k.cornice(rust, L, -long / 2, long / 2, [(0, y(6.0)), (0.16, y(6.05)), (0.2, y(6.3)), (0.34, y(6.4)), (0.34, y(6.7)), (-0.4, y(6.75)), (-0.4, y(6.0))], False)
        z0, z1 = sorted((-e * MID, -e * HALF))
        k.poly(tin, (-DEEP, y(6.05), z0), (-DEEP, y(6.05), z1), (x1, y(6.05), z1), (x1, y(6.05), z0))
    k.poly(brick, (x1 - 0.02, y(8), -MID), (x1 - 0.02, y(8), MID), (x1 - 0.02, y(9.6), MID), (x1 - 0.02, y(20.6), 0), (x1 - 0.02, y(9.6), -MID))
    k.box(copper, (x0 - x1, 0.25, 0.4), ((x0 + x1) / 2, y(20.55), 0))
    # ---- The concourse the trains came in to: brick to a man's height, green iron and glass over it, a long low arched roof with a row of lights along it.
    a, b, near, far = -65.5, 47.4, -40.5, -58.5                       # (Along it to the right as the front has it; toward the river, and away.)
    n = 24
    for x, out in ((near, 1), (far, -1)):
        G = Frame((x, 0, 0), (0, -out), (out, 0))
        s0, s1 = (a, b) if out > 0 else (-b, -a)
        k.box(brick, (s1 - s0, 1.4, 0.3), ((s0 + s1) / 2, y(0), -0.1), G)
        for i, (p, q) in enumerate(zip(spread(s0, s1, n), spread(s0, s1, n)[1:])):
            k.box(green, (0.34, 6.4, 0.34), (p, y(0), 0), G)
            hidden = out > 0 and p > -34 and q < 34
            if hidden:
                continue
            for v0, v1 in ((1.4, 3.6), (3.75, 5.9)):
                flat(k, glass(3), G, p, q, v0, v1, -0.1)
            for j in range(1, 4):
                k.box(green, (0.08, 4.6, 0.1), (mix(p, q, j / 4), y(1.4), -0.04), G)
            k.box(green, (q - p, 0.2, 0.14), ((p + q) / 2, y(3.58), -0.04), G)
        k.box(green, (0.34, 6.4, 0.34), (s1, y(0), 0), G)
        k.box(green, (s1 - s0 + 0.6, 0.55, 0.5), ((s0 + s1) / 2, y(5.9), 0), G)
    m = 10
    span = [(mix(near + 0.5, far - 0.5, i / m), 6.4 + 2.6 * math.sin(math.pi * i / m)) for i in range(m + 1)]
    k.grid(tin, [[(x, y(v), -s) for x, v in span] for s in (a - 0.3, b + 0.3)], angle=40)
    for s, e in ((a, -1), (b, 1)):
        k.poly(green, *[(x, y(v - 0.02), -s) for x, v in span])
        E = Frame(((near + far) / 2, 0, -s), (e, 0), (0, -e))
        half = (near - far) / 2
        k.box(brick, (half * 2, 1.4, 0.3), (0, y(0), 0), E)
        for i in range(5):
            p, q = mix(-half, half, i / 5), mix(-half, half, (i + 1) / 5)
            flat(k, dark if i == 2 else glass(3), E, p, q, 0 if i == 2 else 1.4, 6.0, 0.02)
            k.box(green, (0.3, 6.4, 0.3), (p, y(0), 0.05), E)
            if i != 2:
                for j in (1, 2, 3):
                    k.box(green, (0.08, 4.6, 0.1), (mix(p, q, j / 4), y(1.4), 0.06), E)
                k.box(green, (q - p, 0.2, 0.14), ((p + q) / 2, y(3.6), 0.06), E)
        k.box(green, (0.3, 6.4, 0.3), (half, y(0), 0.05), E)
        k.box(green, (half * 2 + 0.6, 0.5, 0.4), (0, y(5.95), 0.05), E)
    x = (near + far) / 2
    k.box(green, (3.6, 1.3, b - a - 6), (x, y(8.6), -(a + b) / 2))
    for e in (-1, 1):
        G = Frame((x + e * 1.82, 0, 0), (0, -e), (e, 0))
        s0, s1 = (a + 3.5, b - 3.5) if e > 0 else (-b + 3.5, -a - 3.5)
        flat(k, warm, G, s0, s1, 9.05, 9.7)
        for i in range(37):
            k.box(green, (0.1, 0.8, 0.06), (mix(s0, s1, i / 36), y(9.0), 0.02), G)
        k.poly(tin, (x, y(10.5), -a - 2.8), (x, y(10.5), -b + 2.8), (x + e * 2.1, y(9.85), -b + 2.8), (x + e * 2.1, y(9.85), -a - 2.8))
    return k.node("liberty-terminal", 5.0, 0.4, 12)


def dial(k, F, v, r, rim, face, ink):
    """The clock: Roman strokes round a white face, its minute track, a boss behind the hands."""
    n = 36
    ring = lambda q, e: [F(q * math.cos(TAU * i / n), y(v) + q * math.sin(TAU * i / n), e) for i in range(n)]  # noqa: E731
    k.grid(rim, [ring(r * 1.12, 0), ring(r * 1.12, 0.14), ring(r * 1.0, 0.2), ring(r * 0.98, 0.1)], True, 40)
    k.poly(face, *ring(r * 0.99, 0.1))
    k.grid(ink, [ring(r * 0.955, 0.112), ring(r * 0.93, 0.112)], True)
    k.grid(ink, [ring(r * 0.6, 0.112), ring(r * 0.575, 0.112)], True)
    strokes = (3, 1, 2, 3, 3, 2, 3, 4, 4, 3, 2, 3)                    # (How many strokes each hour's numeral has.)
    for i, many in enumerate(strokes):
        t = TAU * i / 12
        for j in range(many):
            u = t + (j - (many - 1) / 2) * 0.075
            c, s, w = math.cos(u), math.sin(u), 0.028 * r / 2.15 * 1.4
            k.poly(ink, *[F(s * a * r + c * b * w, y(v) + c * a * r - s * b * w, 0.115) for a, b in ((0.64, -1), (0.64, 1), (0.9, 1), (0.9, -1))])
    for t, long, w in ((TAU * (4 + 38 / 60) / 12, 0.56, 0.05), (TAU * 38 / 60, 0.86, 0.034)):
        c, s = math.cos(t), math.sin(t)
        k.poly(ink, *[F((s * a + c * b) * r, y(v) + (c * a - s * b) * r, 0.14) for a, b in ((-0.18, -w), (-0.18, w), (long, w * 0.35), (long, -w * 0.35))])


def cupola(k, at, slate, copper, green, dark):
    """On the tallest roof: a slate skirt, a gallery, an open belfry of eight arches, a slate spire drawn in like a candlestick, a lantern on that."""
    x, foot = at
    turn = TAU / 16
    P = lambda r, v: [(x + math.cos(turn + TAU * j / 8) * r, y(v), math.sin(turn + TAU * j / 8) * r) for j in range(8)]  # noqa: E731
    k.grid(slate, [P(2.7, foot - 1.4), P(2.1, foot + 0.4), P(1.9, foot + 2.6)], True, 20)
    k.grid(copper, [P(1.9, foot + 2.5), P(2.5, foot + 2.7), P(2.55, foot + 2.95), P(1.6, foot + 3.0)], True, 20)
    for v in (3.35, 3.8):
        k.pipe(copper, P(2.42, foot + v) + P(2.42, foot + v)[:1], 0.045, 4, caps=False)
    ring = P(2.42, foot)
    for j in range(8):
        a, b = ring[j], ring[(j + 1) % 8]
        for q in range(4):
            u, v = mix(a[0], b[0], q / 4), mix(a[2], b[2], q / 4)
            k.box(copper, (0.05, 0.85, 0.05), (u, y(foot + 2.95), v))
    k.grid(dark, [P(1.35, foot + 3.0), P(1.35, foot + 6.0)], True, 20)
    inner = P(1.85, 0)
    for j in range(8):
        a, b = inner[j], inner[(j + 1) % 8]
        long = math.dist(a, b)
        t = ((a[0] - b[0]) / long, (a[2] - b[2]) / long)
        W = Frame(((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2), t, (-t[1], t[0]))
        if (W.n[0] * (W(0, 0, 0)[0] - x) + W.n[1] * W(0, 0, 0)[2]) < 0:
            W = Frame(((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2), (-t[0], -t[1]), (t[1], -t[0]))
        k.arch(green, W, -long / 2, long / 2, y(foot + 3.0), y(foot + 6.0), 0, long * 0.33, y(foot + 5.0), thick=0.35, n=8, hood=(0.1, 0.08))
        k.pipe(copper, [(a[0] * 1.0 + (a[0] - x) * 0.06, y(foot + 3.0), a[2] * 1.06), (a[0] + (a[0] - x) * 0.06, y(foot + 6.0), a[2] * 1.06)], 0.13, 6)
        top = (x + (a[0] - x) * 1.16, y(foot + 6.35), a[2] * 1.16)
        k.turned(copper, [(0.17, 0), (0.1, 0.2), (0.17, 0.45), (0.05, 0.75), (0.0, 0.95)], 6, top)
    k.grid(copper, [P(1.95, foot + 5.95), P(2.3, foot + 6.1), P(2.35, foot + 6.35), P(1.5, foot + 6.5)], True, 20)
    k.grid(slate, [P(1.75, foot + 6.35), P(1.35, foot + 7.6), P(1.05, foot + 9.2), P(0.82, foot + 11.2), P(0.74, foot + 12.2)], True, 20)
    k.turned(copper, [(0.7, foot + 12.1), (1.05, foot + 12.3), (1.05, foot + 12.5), (0.45, foot + 12.55)], 14, (x, y(0), 0))
    k.turned(dark, [(0.5, foot + 12.5), (0.5, foot + 14.2)], 10, (x, y(0), 0))
    for j in range(8):
        t = TAU * j / 8
        k.pipe(copper, [(x + math.cos(t) * 0.78, y(foot + 12.5), math.sin(t) * 0.78), (x + math.cos(t) * 0.78, y(foot + 14.2), math.sin(t) * 0.78)], 0.09, 5)
    k.turned(copper, [(0.85, foot + 14.1), (1.0, foot + 14.25), (1.0, foot + 14.45), (0.8, foot + 14.5), (0.72, foot + 14.9), (0.45, foot + 15.25), (0.12, foot + 15.4), (0.05, foot + 15.9), (0.0, foot + 16.2)], 14, (x, y(0), 0))
