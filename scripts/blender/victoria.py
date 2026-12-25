"""The big railway hotel on Victoria's Inner Harbour for City Drive: brick wings, steep slate roofs, stone
pavilions and turrets, the arcaded porch and ivy. The map already draws the Parliament Buildings.
  python victoria.py OUT id    ( x out from the back, z south, metres; heading 99 in icon-places.js ) Shape from
OpenStreetMap; photos looked at only. No lettering."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402

# the footprint, ( east, north ) turned square to the building
RING = [(19.6, 36.7), (16.3, 37.0), (16.0, 50.0), (-8.2, 49.7), (-17.0, 44.0), (-17.1, 50.5), (-40.7, 50.1), (-40.6, 43.6), (-42.9, 43.6),
        (-42.7, 33.8), (-40.5, 33.9), (-40.4, 27.4), (-16.9, 27.8), (-17.0, 35.4), (-7.1, 35.5), (-6.9, 18.3), (-10.2, 18.2), (-10.2, 16.3),
        (-24.5, 16.1), (-24.6, 19.8), (-39.8, 19.6), (-39.8, 15.7), (-44.9, 15.7), (-44.9, -38.2), (-39.3, -38.2), (-39.3, -42.2),
        (-34.3, -42.2), (-34.3, -51.0), (-29.0, -51.0), (-29.0, -42.2), (-24.2, -42.2), (-24.2, -37.9), (-10.1, -37.9), (-10.1, -63.0),
        (6.4, -63.0), (6.3, -24.3), (12.6, -24.3), (12.5, -18.5), (19.8, -18.4)]
# the conference hall built on at the north end
HALL = [(-16.0, 50.0), (-8.2, 50.0), (16.0, 59.9), (46.8, 51.5), (53.1, 71.8), (-6.8, 90.3), (-12.7, 71.9), (-19.8, 71.8), (-19.7, 64.3), (-16.4, 64.0)]
WALL = 23.0


def walls(k, p, ring, top, floors, brick, spacing=3.1):
    pts = [(x, -n) for x, n in ring]
    area = sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts)))
    sign = 1.0 if area < 0 else -1.0
    for i, (ax, az) in enumerate(pts):
        bx, bz = pts[(i + 1) % len(pts)]
        L = math.hypot(bx - ax, bz - az)
        if L < 0.5:
            continue
        tx, tz = (bx - ax) / L, (bz - az) / L
        nx, nz = sign * tz, -sign * tx

        def at(s, y, d, ax=ax, az=az, tx=tx, tz=tz, nx=nx, nz=nz):
            return (ax + tx * s + nx * d, y, az + tz * s + nz * d)

        def panel(m, s0, s1, y0, y1, d):
            k.poly(p[m], at(s0, y0, d), at(s1, y0, d), at(s1, y1, d), at(s0, y1, d))

        panel(brick, 0, L, 0, top, 0)
        panel("stone", 0, L, 0, 4.6, 0.05)
        for y, h in ((4.6, 0.6), (top - 4.0, 0.35), (top - 0.7, 0.9)):
            k.box(p["stone"], (L + 0.3, h, 0.5), (L / 2, y, 0.05), at)
        count = int(L / spacing)
        for j in range(count):
            s = L * (j + 0.5) / count
            panel("glass", s - 0.75, s + 0.75, 1.0, 3.7, 0.09)
            for f in range(floors):
                y = 5.9 + f * (top - 6.2) / floors
                panel("stone", s - 0.78, s + 0.78, y - 0.2, y + 2.15, 0.06)
                panel("glass", s - 0.55, s + 0.55, y, y + 1.9, 0.1)
        # pale stone at the corners
        for s in (0.35, L - 0.35):
            panel("stone", s - 0.35, s + 0.35, 4.6, top, 0.07)


def hip(k, m, x0, x1, n0, n1, y0, y1):
    """A steep roof over a wing, its ridge along the longer side."""
    z0, z1 = -n1, -n0
    w, d = x1 - x0, z1 - z0
    inset = min(w, d) * 0.36
    if w >= d:
        r0, r1 = (x0 + inset, y1, (z0 + z1) / 2), (x1 - inset, y1, (z0 + z1) / 2)
        k.poly(m, (x0, y0, z0), (x1, y0, z0), r1, r0)
        k.poly(m, (x1, y0, z1), (x0, y0, z1), r0, r1)
        k.poly(m, (x0, y0, z1), (x0, y0, z0), r0)
        k.poly(m, (x1, y0, z0), (x1, y0, z1), r1)
    else:
        r0, r1 = ((x0 + x1) / 2, y1, z0 + inset), ((x0 + x1) / 2, y1, z1 - inset)
        k.poly(m, (x0, y0, z1), (x0, y0, z0), r0, r1)
        k.poly(m, (x1, y0, z0), (x1, y0, z1), r1, r0)
        k.poly(m, (x0, y0, z0), (x1, y0, z0), r0)
        k.poly(m, (x1, y0, z1), (x0, y0, z1), r1)
    return r0, r1


def dormer(k, p, x, n, y, face):
    """A gabled stone dormer, facing ( dx, dn )."""
    dx, dn = face
    fx, fz, sx, sz = dx, -dn, dn, dx

    def at(s, h, d):
        return (x + sx * s + fx * d, y + h, -n + sz * s + fz * d)

    k.box(p["stone"], (2.2, 2.4, 1.4), (0, 0, -0.5), at)
    k.poly(p["glass"], at(-0.6, 0.5, 0.25), at(0.6, 0.5, 0.25), at(0.6, 2.0, 0.25), at(-0.6, 2.0, 0.25))
    k.poly(p["stone"], at(-1.1, 2.4, 0.2), at(1.1, 2.4, 0.2), at(0, 4.4, 0.2))
    k.poly(p["roof"], at(-1.3, 2.3, 0.3), at(0, 4.6, 0.3), at(0, 4.6, -2.4), at(-1.3, 2.3, -2.4))
    k.poly(p["roof"], at(1.3, 2.3, 0.3), at(0, 4.6, 0.3), at(0, 4.6, -2.4), at(1.3, 2.3, -2.4))


def turret(k, p, x, n, r, base, top, tip):
    k.turned(p["stone"], [(r * 0.55, base - 3.0), (r, base), (r, top), (r * 1.18, top), (r * 1.18, top + 0.6)], 10, (x, 0, -n), angle=25)
    for i in range(10):
        a = TAU * i / 10
        for y in (top - 2.6, top - 6.0):
            if y > base:
                k.box(p["glass"], (0.5, 1.6, 0.5), (x + math.cos(a) * r * 0.96, y, -n + math.sin(a) * r * 0.96))
    k.turned(p["roof"], [(r * 1.15, top + 0.6), (r * 0.5, top + (tip - top) * 0.55), (0.06, tip)], 10, (x, 0, -n), angle=25)
    k.pipe(p["iron"], [(x, tip - 0.2, -n), (x, tip + 1.6, -n)], 0.08, 3)


def hotel():
    k = Kit()
    p = {"brick": mat("ev_brick", 0x9D5C47, 0.93), "stone": mat("ev_stone", 0xC6BAA4, 0.9), "glass": mat("ev_glass", 0x34404C, 0.3, 0.3),
         "roof": mat("ev_slate", 0x485560, 0.6, 0.2), "green": mat("ev_copper", 0x6F9E8B, 0.55, 0.3), "iron": mat("ev_iron", 0x3E4245, 0.5, 0.6),
         "ivy": mat("ev_ivy", 0x4E6A35, 0.98), "pale": mat("ev_hall", 0xB9B1A2, 0.9), "flag": mat("ev_flag", 0xB8322C, 0.8), "white": mat("ev_white", 0xE8E6E0, 0.8)}
    walls(k, p, RING, WALL, 6, "brick")
    walls(k, p, HALL, 10.0, 1, "pale", 5.0)
    k.poly(p["roof"], *[(x, 10.0, -n) for x, n in HALL])
    k.poly(p["roof"], *[(x, WALL - 0.05, -n) for x, n in RING])
    wings = [(-44.9, -24.0, -38.2, 15.7, 36.0), (-24.0, 19.8, -18.5, 16.2, 34.0), (-10.1, 6.4, -63.0, -18.5, 33.0),
             (-7.0, 19.8, 16.2, 37.0, 33.0), (-42.8, -7.0, 33.8, 50.0, 31.0), (-7.0, 16.0, 36.0, 49.8, 29.0), (-34.3, -29.0, -51.0, -38.0, 28.0)]
    for x0, x1, n0, n1, top in wings:
        r0, r1 = hip(k, p["roof"], x0, x1, n0, n1, WALL + 0.1, top)
        k.pipe(p["green"], [r0, r1], 0.22, 4)
        for end in (r0, r1):
            k.pipe(p["iron"], [end, (end[0], end[1] + 2.2, end[2])], 0.09, 3)
        # chimneys beside the ridge
        for t in (0.25, 0.75):
            cx, cz = r0[0] + (r1[0] - r0[0]) * t, r0[2] + (r1[2] - r0[2]) * t
            k.box(p["brick"], (1.6, 3.6, 1.0), (cx + 1.6, top - 2.0, cz))
            k.box(p["stone"], (1.9, 0.4, 1.3), (cx + 1.6, top + 1.6, cz))
    # dormers along the front and the ends
    for n in (-19.0, -14.0, -9.0, -4.0):
        dormer(k, p, -43.6, n, WALL, (-1, 0))
    for n in (-33.0, 8.0):
        dormer(k, p, -25.0, n, WALL, (1, 0))
    for n in (-58.0, -50.0, -42.0, -33.0):
        dormer(k, p, -9.0, n, WALL, (-1, 0))
        dormer(k, p, 5.3, n, WALL, (1, 0))
    for x in (-2.0, 6.0, 14.0):
        dormer(k, p, x, -17.2, WALL, (0, -1))
    for x in (-36.0, -29.0, -22.0, -15.0):
        dormer(k, p, x, 49.0, WALL, (0, 1))
    # the two tall pavilions that frame the harbour front, a turret on each outer corner
    for n0, n1 in ((-38.6, -24.0), (1.5, 16.1)):
        ring = [(-46.8, n0), (-46.8, n1), (-31.0, n1), (-31.0, n0)]
        walls(k, p, ring, 27.0, 7, "brick", 2.9)
        r0, r1 = hip(k, p["roof"], -47.4, -30.4, n0 - 0.6, n1 + 0.6, 27.1, 43.0)
        k.pipe(p["green"], [r0, r1], 0.25, 4)
        for end in (r0, r1):
            k.pipe(p["iron"], [end, (end[0], end[1] + 3.0, end[2])], 0.1, 3)
        # a tall stone gable over the middle of each
        mid = (n0 + n1) / 2
        k.poly(p["stone"], (-47.0, 27.0, -(mid - 3.6)), (-47.0, 27.0, -(mid + 3.6)), (-47.0, 36.5, -mid))
        k.poly(p["glass"], (-47.15, 28.4, -(mid - 1.0)), (-47.15, 28.4, -(mid + 1.0)), (-47.15, 31.6, -(mid + 1.0)), (-47.15, 31.6, -(mid - 1.0)))
        for side in (-1, 1):
            edge = mid + side * 3.6
            k.poly(p["roof"], (-47.1, 27.0, -edge), (-47.1, 36.9, -mid), (-41.0, 36.9, -mid), (-41.0, 27.0, -edge))
        for n in (n0, n1):
            turret(k, p, -46.6, n, 1.7, 15.0, 28.5, 37.5)
    turret(k, p, -40.4, 47.0, 2.4, 0.5, 27.0, 36.0)
    turret(k, p, -9.6, -62.4, 1.6, 14.0, 26.5, 34.0)
    turret(k, p, 5.9, -62.4, 1.6, 14.0, 26.5, 34.0)
    # the porch: stone arches across the middle of the front, a terrace on top
    n0, n1 = -23.0, 0.5
    for i in range(8):
        n = n0 + (n1 - n0) * i / 7
        k.box(p["stone"], (1.1, 4.6, 0.9), (-49.6, 0, -n))
        if i < 7:
            step = (n1 - n0) / 7
            arch = [(-49.7, 4.6, -(n + 0.45))] + [(-49.7, 3.0 + math.sin(math.pi * t / 6) * 1.4, -(n + 0.45 + (step - 0.9) * t / 6)) for t in range(7)] + [(-49.7, 4.6, -(n + step - 0.45))]
            k.poly(p["stone"], *arch)
    k.box(p["stone"], (5.6, 0.9, n1 - n0 + 1.4), (-47.4, 4.6, -(n0 + n1) / 2))
    for i in range(24):
        k.box(p["stone"], (0.25, 1.0, 0.25), (-50.0, 5.5, -(n0 + (n1 - n0) * i / 23)))
    k.box(p["stone"], (0.4, 0.2, n1 - n0 + 1.4), (-50.0, 6.5, -(n0 + n1) / 2))
    # ivy climbing the north half of the front
    for i in range(130):
        n = 18.0 + (i * 7.31) % 1.0 * 0 + (i % 13) * 1.55
        y = (i // 13) * 1.5 + (i * 3 % 7) * 0.18
        if y < 4 + 9 * abs(math.sin(i % 13 * 0.55)):
            x = -40.55 if 19.6 < n < 27.4 else -42.95 if 33.8 < n < 43.6 else None
            if x is not None:
                k.poly(p["ivy"], (x, y, -n - 0.9), (x, y, -n + 0.9), (x, y + 1.7, -n + 0.7), (x, y + 1.9, -n - 0.5))
    # the flag on the middle of the roof
    k.pipe(p["iron"], [(-34.4, 36.0, 11.0), (-34.4, 45.0, 11.0)], 0.12, 4)
    for z0, z1, m in ((11.0, 12.0, "flag"), (12.0, 14.0, "white"), (14.0, 15.0, "flag")):
        k.poly(p[m], (-34.4, 42.6, z0), (-34.4, 42.6, z1), (-34.4, 44.8, z1), (-34.4, 44.8, z0))
    return k.node("victoria-empress", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [hotel()])
