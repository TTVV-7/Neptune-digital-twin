"""Saint Nicholas, the white marble church by the World Trade Center, with its folded dome that glows gold after dark, on its terrace. For City Drive: new-york.py makes it.
Metres, y up, +x to Liberty Street, +z from its doors to its apse; the outline is the city's own (NYC Open Data), the rest from photos anyone may look at.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_midtown import y  # noqa: E402

UP = 5.0      # how high its terrace is over the street
TOP = 10.9    # its corner blocks


def st_nicholas_shrine():
    k = Kit()
    white, band, glow, joint = mat("sn_marble", 0xEFEEEA, 0.5), mat("sn_band", 0xA9ACAE, 0.6), mat("sn_dome_glow_gold", 0xF1F0EC, 0.5), mat("sn_joint", 0xC3C3BF, 0.7)
    pane, door, gold, rim, dark = mat("sn_pane", 0x55605E, 0.15, 0.35), mat("sn_door_beam_w", 0xDCE6E0, 0.35), mat("sn_gold", 0xE2B75A, 0.3, 0.7), mat("sn_rim", 0xF4F3EF, 0.45), mat("sn_shade", 0x6F7376, 0.5, 0.2)
    slab, slab2, line, wall, step = mat("sn_paving", 0x8E8C88, 0.85), mat("sn_paving2", 0x777674, 0.85), mat("sn_line", 0xDAD8D1, 0.8), mat("sn_stone", 0x85878A, 0.8), mat("sn_step", 0x6E7073, 0.85)
    wood, hedge, rail, glass, lamp = mat("sn_wood", 0xB0693A, 0.7), mat("sn_hedge", 0x47672F, 0.95), mat("sn_rail", 0x9FA5A8, 0.4, 0.6), mat("sn_guard", 0xBFD4D2, 0.08, 0.1, alpha=0.2), mat("sn_globe_beam_w", 0xFFF1D8, 0.4)
    rnd = random.Random(1916)

    def Y(v):
        return y(UP + v)

    def ring(m, pts, v0, v1, angle=25):
        """An upright wall round points ( x, z ), in as many courses as it needs."""
        n = max(1, round((v1 - v0) / 2.2))
        k.grid(m, [[(px, Y(mix(v0, v1, j / n)), pz) for px, pz in pts] for j in range(n + 1)], angle=angle)

    def courses(pts, v0, v1, each=1.5, thin=0.17):
        """White marble in broad courses, a sunk grey band between each two."""
        n = round((v1 - v0) / each)
        for i in range(n):
            a, b = mix(v0, v1, i / n), mix(v0, v1, (i + 1) / n)
            ring(white, pts, a + (thin if i else 0), b)
            if i:
                inner = [(px - (px - mx) * 0.012, pz - (pz - mz) * 0.012) for (px, pz) in pts for mx, mz in [(sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))]]
                ring(band, inner, a, a + thin)

    # ---- The drum and the dome: forty folds that run from the floor to the crown.
    N, R = 40, 8.45
    def fold(j, r):
        a = TAU * j / (2 * N)
        q = r * (1.0 if j % 2 else 0.955)
        return math.cos(a) * q, math.sin(a) * q
    walls = [0, 2.0, 4.0, 6.0, 8.0, 9.9]
    k.grid(glow, [[(fold(j, R)[0], Y(v), fold(j, R)[1]) for j in range(2 * N)] for v in walls], closed=True, angle=8)
    for v in (1.0, 3.0, 5.0, 7.0, 9.0):
        k.grid(joint, [[(fold(j, R + 0.012)[0], Y(v + w), fold(j, R + 0.012)[1]) for j in range(2 * N)] for w in (0, 0.035)], closed=True, angle=8)
    # ( A ring of light under the dome, between the folds. )
    k.grid(pane, [[(math.cos(TAU * j / 60) * R * 0.93, Y(v), math.sin(TAU * j / 60) * R * 0.93) for j in range(60)] for v in (9.8, 10.7)], closed=True)
    for j in range(N):
        a = TAU * (j + 0.5) / N * 1.0
        k.box(glow, (0.24, 0.95, 0.5), (math.cos(a) * R * 0.975, Y(9.85), math.sin(a) * R * 0.975), None)
    crown = []
    for t in (0, 0.09, 0.19, 0.3, 0.42, 0.55, 0.68, 0.81, 0.93):
        a = t * math.pi / 2
        crown.append((R * 1.01 * math.cos(a) ** 0.93, 10.6 + 6.0 * math.sin(a)))
    k.grid(glow, [[(fold(j, r)[0], Y(v), fold(j, r)[1]) for j in range(2 * N)] for r, v in crown], closed=True, angle=8)
    for r, v in crown[1:-1]:
        k.grid(joint, [[(fold(j, r + 0.03)[0], Y(v + 0.02 + w), fold(j, r + 0.03)[1]) for j in range(2 * N)] for w in (0, 0.03)], closed=True, angle=8)
    k.grid(rim, [[(fold(j, crown[-1][0])[0], Y(crown[-1][1]), fold(j, crown[-1][0])[1]) for j in range(2 * N)], [(math.cos(TAU * j / 80) * 0.25, Y(16.75), math.sin(TAU * j / 80) * 0.25) for j in range(80)]], closed=True, angle=30, caps=True)
    k.box(gold, (0.14, 1.7, 0.14), (0, Y(16.7), 0)); k.box(gold, (1.0, 0.14, 0.14), (0, Y(17.75), 0)); k.box(gold, (0.14, 0.14, 1.0), (0, Y(17.75), 0))

    # ---- The blocks at its corners, flat to the apse's side and square; those by the doors end in round towers.
    for e in (1, -1):
        def turn(pts):
            return pts if e > 0 else pts[::-1]
        for z0, z1 in ((3.0, 10.3), (-10.2, -3.2)):
            back = z0 > 0
            pts = [(e * 4.5, z1), (e * 9.35, z1), (e * 9.35, z0), (e * 4.5, z0)] if back else [(e * 4.5, z1), (e * 9.35, z1), (e * 9.35, z0)]
            courses(turn(pts) if back else turn(pts), 0, TOP)
            if back:
                courses(turn([(e * 4.5, z0), (e * 4.5, z1)]), 0, TOP)
            k.poly(white, *[(px, Y(TOP - 0.02), pz) for px, pz in (((4.5 * e, z0), (9.35 * e, z0), (9.35 * e, z1), (4.5 * e, z1)) if e < 0 else ((4.5 * e, z1), (9.35 * e, z1), (9.35 * e, z0), (4.5 * e, z0)))])
        # A small window in the block by the street.
        F = Frame((e * 9.35, 0, -6.4), (0, -e), (e, 0))
        for a in range(2):
            for b in range(2):
                k.box(pane, (0.85, 1.15, 0.05), (-0.5 + a, Y(4.9 + b * 1.3), 0.0), F)
        # The tower: courses round it, a dome like half an egg.
        cx, cz, r = e * 6.25, -10.2, 3.1
        a0, a1 = (-math.pi, 0.0)
        arc = [(cx + math.cos(mix(a0, a1, i / 16)) * r, cz + math.sin(mix(a0, a1, i / 16)) * r) for i in range(17)]
        courses(arc[::-1], 0, TOP)
        dome = [(r, 0.0), (r * 0.97, 0.75), (r * 0.86, 1.45), (r * 0.66, 2.0), (r * 0.38, 2.35), (0.02, 2.45)]
        k.grid(white, [[(cx + math.cos(TAU * i / 32) * q, Y(TOP + h), cz + math.sin(TAU * i / 32) * q) for i in range(32)] for q, h in dome], closed=True, angle=40)
        for q, h in dome[1:4]:
            k.grid(joint, [[(cx + math.cos(TAU * i / 32) * (q + 0.02), Y(TOP + h + w), cz + math.sin(TAU * i / 32) * (q + 0.02)) for i in range(32)] for w in (0, 0.04)], closed=True, angle=40)

    # ---- The front between the towers: folds that swell out, windows two storeys high between them, over one wide low arch.
    def bow(x, out=0.0):
        t = x / 5.2
        return -12.3 - 2.3 * (1 - t * t) - out
    n = 18
    xs = [mix(-5.0, 5.0, i / n) for i in range(n + 1)]
    face = [(x, bow(x, 0.34 if i % 2 else 0.0)) for i, x in enumerate(xs)]
    for v0, v1 in ((3.4, 4.7), (8.0, 8.5), (11.9, 12.6)):
        k.grid(white, [[(px, Y(v), pz) for px, pz in face[::-1]] for v in (v0, v1)], angle=8)
    k.grid(white, [[(px, Y(v), pz + back) for px, pz in face[::-1]] for v, back in ((12.6, 0.0), (13.05, 0.5), (13.3, 1.3), (13.4, 2.6))], angle=8)
    k.poly(white, *[(x, Y(13.38), bow(x) + 2.6) for x in xs], (4.0, Y(12.6), -4), (-4.0, Y(12.6), -4))
    for v0, v1 in ((4.7, 8.0), (8.5, 11.9)):
        for i in range(n):
            (ax, az), (bx, bz) = face[i], face[i + 1]
            # ( Every fold's a pair of leaves: between each two of them, glass set back. )
            m = white if i in (0, n - 1) else pane if (i // 1) % 2 else white
            k.poly(m, (bx, Y(v0), bz), (ax, Y(v0), az), (ax, Y(v1), az), (bx, Y(v1), bz))
            if m is pane:
                mx, mz = (ax + bx) / 2, (az + bz) / 2 - 0.03
                k.box(rail, (0.05, v1 - v0, 0.05), (mx, Y(v0), mz))
    for i in range(1, n, 2):
        px, pz = face[i]
        k.box(rim, (0.14, 8.4, 0.24), (px, Y(4.1), pz - 0.05))
    for v in (5.9, 7.1, 9.6, 10.8):
        k.grid(joint, [[(px, Y(v + w), pz - 0.012) for px, pz in face[::-1]] for w in (0, 0.03)], angle=8)

    # The arch: a thin shell that comes forward over the doors, wall either side of it down to its springing.
    def crownline(x):
        return 0.35 + 3.15 * math.sqrt(max(0.0, 1 - (x / 7.6) ** 2)) ** 1.35
    XS = [mix(-7.6, 7.6, i / 24) for i in range(25)]
    lip = lambda x: -15.3 - 1.3 * (1 - (x / 7.6) ** 2)  # noqa: E731
    k.grid(rim, [[(x, Y(crownline(x)), lip(x)) for x in XS[::-1]], [(x, Y(crownline(x) + 0.32 + 0.35 * (1 - abs(x) / 7.6)), lip(x) + 0.12) for x in XS[::-1]], [(x, Y(max(crownline(x) + 0.75, 1.0) + 0.55 * (1 - abs(x) / 7.6)), max(lip(x) + 2.2, bow(x) if abs(x) < 5.2 else -12.6)) for x in XS[::-1]]], angle=30)
    k.grid(white, [[(x, Y(crownline(x)), -12.4) for x in XS[::-1]], [(x, Y(crownline(x)), lip(x)) for x in XS[::-1]]], angle=40)
    k.grid(white, [[(x, Y(0), -12.45) for x in XS[::-1]], [(x, Y(crownline(x)), -12.45) for x in XS[::-1]]], angle=20)
    for i in range(5):
        x = -2.6 + i * 1.3
        k.box(lamp, (0.16, 0.03, 0.16), (x, Y(crownline(x) - 0.06), -14.2))
    D = Frame((0, 0, -12.5), (-1, 0), (0, -1))
    for i in range(6):
        s = -2.7 + i * 1.08
        k.box(door, (1.0, 2.55, 0.06), (s, Y(0.05), 0.0), D)
        for w, h, ds, dv in ((0.05, 2.55, 0, 0), (1.0, 0.05, 0, 1.55), (1.0, 0.05, 0, 0.75)):
            k.box(rail, (w, h, 0.03), (s + ds, Y(0.05 + dv), 0.07), D)
    for i in range(7):
        k.box(rim, (0.08, 2.7, 0.14), (-3.24 + i * 1.08, Y(0), 0.02), D)
    for i in range(3):
        s = -2.16 + i * 2.16
        k.box(dark, (0.07, 1.5, 0.04), (s, Y(0.55), 0.13), D); k.box(dark, (0.55, 0.07, 0.04), (s, Y(1.45), 0.13), D)
    k.box(rim, (6.7, 0.16, 0.2), (0, Y(2.62), 0.02), D)

    # ---- The terrace it stands on: grey paving with a white ring and lines before the doors, hedges at its edges, walls down to the streets.
    X0, X1, Z0, Z1 = -15.5, 15.5, -37.0, 18.0
    S0, S1 = 7.0, 18.0      # the stairs up from the corner of Liberty and Greenwich Streets: from z = S1 below to S0 above, x from 9.9 on
    for i in range(13):
        for j in range(20):
            a, b = mix(X0, X1, i / 13), mix(X0, X1, (i + 1) / 13)
            c, d = mix(Z0, Z1, j / 20), mix(Z0, Z1, (j + 1) / 20)
            if a > 9.8 and c > S0 - 0.5:
                continue
            k.poly(slab if rnd.random() < 0.62 else slab2, (a, Y(0), d), (b, Y(0), d), (b, Y(0), c), (a, Y(0), c))
    def flat(m, pts, up=0.012):
        k.poly(m, *[(px, Y(up), pz) for px, pz in pts])
    M = 40
    for i in range(M):
        a, b = TAU * i / M, TAU * (i + 1) / M
        q = [(math.cos(t) * r, -26.4 + math.sin(t) * r) for t, r in ((a, 9.0), (b, 9.0), (b, 8.45), (a, 8.45))]
        flat(line, q)
    for i in range(-3, 4):
        x = i * 3.7
        flat(line, [(x - 0.2, -17.4), (x + 0.2, -17.4), (x + 0.2, Z0), (x - 0.2, Z0)][::1], 0.014)
    F = {"n": Frame((X1, 0, 0), (0, -1), (1, 0)), "s": Frame((X0, 0, 0), (0, 1), (-1, 0)), "e": Frame((0, 0, Z1), (1, 0), (0, 1)), "w": Frame((0, 0, Z0), (-1, 0), (0, -1))}
    def face_(f, s0, s1, v0=-1.5, v1=UP, m=wall):
        n = max(1, round((s1 - s0) / 5))
        for i in range(n):
            a, b = mix(s0, s1, i / n), mix(s0, s1, (i + 1) / n)
            for w0, w1 in ((v0, mix(v0, v1, 0.5)), (mix(v0, v1, 0.5), v1)):
                k.poly(m, F[f](a, y(w0)), F[f](b, y(w0)), F[f](b, y(w1)), F[f](a, y(w1)))
    face_("s", Z0, Z1); face_("e", X0, 9.9)
    # On Liberty Street a wide arch in the wall, the hall for the coaches behind it.
    mid, half, high = 14.0, 7.2, 3.9
    pts = [(mid + math.cos(math.pi * i / 20) * half, math.sin(math.pi * i / 20) ** 0.8 * high) for i in range(21)]
    face_("n", -S0, mid - half); face_("n", mid + half, -Z0)
    for (a, va), (b, vb) in zip(pts, pts[1:]):
        k.poly(wall, F["n"](b, y(vb)), F["n"](a, y(va)), F["n"](a, y(UP)), F["n"](b, y(UP)))
        k.poly(line, F["n"](a, y(va), -1.6), F["n"](a, y(va), 0.25), F["n"](b, y(vb), 0.25), F["n"](b, y(vb), -1.6))
        k.poly(line, F["n"](a, y(va), 0.25), F["n"](a, y(va + 0.42), 0.25), F["n"](b, y(vb + 0.42), 0.25), F["n"](b, y(vb), 0.25))
        k.poly(pane, F["n"](a, y(0), -1.6), F["n"](a, y(va), -1.6), F["n"](b, y(vb), -1.6), F["n"](b, y(0), -1.6))
    for s in (-4.6, -2.3, 0, 2.3, 4.6):
        k.box(rail, (0.1, high * math.sqrt(1 - (s / half) ** 2) ** 0.8, 0.1), (mid + s, y(0), -1.55), F["n"])
    k.box(rail, (half * 1.8, 0.1, 0.1), (mid, y(2.4), -1.55), F["n"])
    # ( The rest of that wall's a garden standing up: thousands of plants in long slanting drifts of green. )
    greens = [mat("sn_ivy_leaves", 0x4E7A33, 0.95), mat("sn_fern_leaves", 0x6C9440, 0.95), mat("sn_moss_leaves", 0x35592B, 0.95), mat("sn_lime_leaves", 0x8FA94E, 0.95), mat("sn_rust_leaves", 0x7C5A3A, 0.95)]
    S, V = [-S0 + 0.35 + i * 0.85 for i in range(52)], [0.35 + j * 0.62 for j in range(8)]
    lie = {(i, j): (S[i] + rnd.uniform(-0.2, 0.2), V[j] + (rnd.uniform(-0.14, 0.14) if 0 < j < 7 else 0), rnd.uniform(0.1, 0.42) if 0 < j < 7 else 0.06) for i in range(52) for j in range(8)}
    for i in range(51):
        for j in range(7):
            s_, v_ = (S[i] + S[i + 1]) / 2, (V[j] + V[j + 1]) / 2
            if abs(s_ - mid) < half + 0.9 and v_ < 0.9 + high * max(0, 1 - (abs(s_ - mid) / (half + 0.9)) ** 2) ** 0.4:
                continue
            drift = math.sin(s_ * 0.31 + v_ * 1.1) + 0.6 * math.sin(s_ * 0.83 - v_ * 0.7 + 2) + rnd.uniform(-0.35, 0.35)
            m = greens[0 if abs(drift) < 0.35 else 1 if 0 < drift < 0.95 else 3 if drift >= 0.95 else 2 if drift > -1.2 else 4]
            q = [lie[c] for c in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            k.poly(m, *[F["n"](a, y(b), d) for a, b, d in q])
    # The stairs: stone ones to walk on, broad ones of wood beside them to sit on.
    n = 28
    for i in range(n):
        z1 = mix(S1, S0, i / n); z0 = mix(S1, S0, (i + 1) / n); v = UP * (i + 1) / n
        k.poly(step, (9.9, y(v - UP / n), z1), (12.9, y(v - UP / n), z1), (12.9, y(v), z1), (9.9, y(v), z1))
        k.poly(slab, (9.9, y(v), z1), (12.9, y(v), z1), (12.9, y(v), z0), (9.9, y(v), z0))
    n = 9
    for i in range(n):
        z1 = mix(S1, S0, i / n); z0 = mix(S1, S0, (i + 1) / n); v = UP * (i + 1) / n
        k.box(wood, (2.5, UP / n - 0.02, 0.1), (14.2, y(v - UP / n), z1 - 0.05))
        k.poly(wood, (12.95, y(v), z1), (X1, y(v), z1), (X1, y(v), z0), (12.95, y(v), z0))
        k.poly(wall, (X1, y(0), z1), (X1, y(0), z0), (X1, y(v), z0), (X1, y(v), z1))
    k.poly(wall, (9.9, y(0), S1), (9.9, y(UP), S1), (9.9, y(UP), S0), (9.9, y(0), S0))
    k.poly(wall, (9.9, y(0), S0), (9.9, y(UP), S0), (9.9, y(UP), S1), (9.9, y(0), S1))
    k.pipe(rail, [(11.4, y(0.95), S1), (11.4, y(UP + 0.95), S0)], 0.03, 5)
    k.pipe(rail, [(12.92, y(0.95), S1), (12.92, y(UP + 0.95), S0)], 0.03, 5)
    # To the park, a bank of grass with steps down its middle.
    Z2 = Z0 - 9.5
    for a, b in ((X0, -3.2), (3.2, X1)):
        for i in range(-1, 3):
            k.poly(hedge, *[(px, y(v), pz) for px, v, pz in ((a, mix(0, UP, i / 3), mix(Z2, Z0, i / 3)), (a, mix(0, UP, (i + 1) / 3), mix(Z2, Z0, (i + 1) / 3)), (b, mix(0, UP, (i + 1) / 3), mix(Z2, Z0, (i + 1) / 3)), (b, mix(0, UP, i / 3), mix(Z2, Z0, i / 3)))])
    for e in (X0, X1):
        p = [(e, y(-UP / 3), Z2 - 9.5 / 3), (e, y(-UP / 3), Z0), (e, y(UP), Z0)]
        k.poly(wall, *(p if e < 0 else p[::-1]))
    n = 28
    for i in range(-9, n):
        a, b = mix(Z2, Z0, i / n), mix(Z2, Z0, (i + 1) / n)
        v = UP * (i + 1) / n
        k.poly(step, (3.2, y(v - UP / n), a), (-3.2, y(v - UP / n), a), (-3.2, y(v), a), (3.2, y(v), a))
        k.poly(slab, (-3.2, y(v), a), (-3.2, y(v), b), (3.2, y(v), b), (3.2, y(v), a))
    for s in (-3.2, 0, 3.2):
        k.pipe(rail, [(s, y(0.95), Z2), (s, y(UP + 0.95), Z0)], 0.035, 5)
    # Hedges in planters along the sides, a guard of glass at the edges, lamps.
    for x0, x1, z0, z1 in ((X0 + 0.6, X0 + 2.6, -35, -17), (X1 - 2.6, X1 - 0.6, -35, -17), (X0 + 0.6, X0 + 2.6, -14, 16), (X0 + 3, 8.6, 14.4, 16.8)):
        k.box(line, (x1 - x0 + 0.3, 0.5, z1 - z0 + 0.3), ((x0 + x1) / 2, Y(0), (z0 + z1) / 2))
        m = max(2, round(max(x1 - x0, z1 - z0) / 1.6))
        for i in range(m):
            t = (i + 0.5) / m
            at = ((x0 + x1) / 2, mix(z0, z1, t)) if z1 - z0 > x1 - x0 else (mix(x0, x1, t), (z0 + z1) / 2)
            k.ball(hedge, 1.0, (at[0], Y(0.75), at[1]), (1.15 + rnd.random() * 0.2, 0.62 + rnd.random() * 0.25, 1.15 + rnd.random() * 0.2), 9, 5)
    for f, a, b in (("n", -S0 + 0.4, -Z0), ("s", Z0, Z1), ("e", X0, 9.9)):
        k.poly(glass, F[f](a, Y(0.05), -0.12), F[f](b, Y(0.05), -0.12), F[f](b, Y(1.05), -0.12), F[f](a, Y(1.05), -0.12))
        k.pipe(rail, [F[f](a, Y(1.08), -0.12), F[f](b, Y(1.08), -0.12)], 0.035, 5)
        m = round((b - a) / 3)
        for i in range(m + 1):
            k.box(rail, (0.05, 1.05, 0.05), (mix(a, b, i / m), Y(0), -0.12), F[f])
    for px, pz in ((-11.6, -30), (11.6, -30), (-11.6, -19), (11.6, -19)):
        k.pipe(rail, [(px, Y(0), pz), (px, Y(7.2), pz)], 0.09, 8, 0.06)
        for e in (-1, 1):
            k.box(lamp, (0.5, 0.12, 0.26), (px + e * 0.35, Y(6.9), pz))
    return k.node("st-nicholas-shrine", 30)
