"""What icons.py and city-landmarks.py build landmarks from: flat walls with real arches through them,
columns, cornices, reliefs, draped robes and faces, gathered by material and joined into one node.

The frame is the game's: metres, y up. A wall is worked on in a Frame: s along it, y up, d out from
its face. What each corner sees of the sky is worked out here too (shade) and kept in the model's
vertex colours, so its arches, coffers and folds read without any texture.
"""
import math
import os
import random

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from lib import g, join, link, smooth

TAU = math.tau


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def mix(a, b, t):
    return a + (b - a) * t


def ease(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def table(rows, at):
    """A row's values between [ ( at, values... ) ], eased by a monotone cubic so a lofted form has no kinks."""
    if at <= rows[0][0]:
        return rows[0][1:]
    if at >= rows[-1][0]:
        return rows[-1][1:]
    for i in range(1, len(rows)):
        if at <= rows[i][0]:
            break
    a, b = rows[i - 1], rows[i]
    p, q = rows[max(0, i - 2)], rows[min(len(rows) - 1, i + 1)]
    h = b[0] - a[0]
    t = (at - a[0]) / h
    out = []
    for k in range(1, len(a)):
        d = (b[k] - a[k]) / h
        d0 = (a[k] - p[k]) / (a[0] - p[0]) if p is not a else d
        d1 = (q[k] - b[k]) / (q[0] - b[0]) if q is not b else d
        m0 = 0 if d0 * d <= 0 else 2 * d0 * d / (d0 + d)
        m1 = 0 if d1 * d <= 0 else 2 * d1 * d / (d1 + d)
        out.append((2 * t ** 3 - 3 * t * t + 1) * a[k] + (t ** 3 - 2 * t * t + t) * h * m0 + (3 * t * t - 2 * t ** 3) * b[k] + (t ** 3 - t * t) * h * m1)
    return out


class Spot(tuple):
    """A point worked out in a wall's frame, that knows which way ( x, z ) the wall faces."""


class Frame:
    """A flat wall: o its foot's middle, along its direction ( x, z ), out where it faces ( x, z )."""

    def __init__(self, o, along, out):
        self.o, self.t, self.n = o, along, out

    def __call__(self, s, y, d=0.0):
        spot = Spot((self.o[0] + self.t[0] * s + self.n[0] * d, self.o[1] + y, self.o[2] + self.t[1] * s + self.n[1] * d))
        spot.out = self.n
        return spot


def around(angle, r, y=0.0, x=0.0, z=0.0):
    """A wall's frame facing out at an angle round a middle."""
    c, s = math.cos(angle), math.sin(angle)
    return Frame((x + c * r, y, z + s * r), (-s, c), (c, s))


class Kit:
    def __init__(self):
        self.parts = {}

    def add(self, m, verts, faces, angle=35):
        v, f = self.parts.setdefault((m.name, angle), (m, [], []))[1:]
        k = len(v)
        v += verts
        f += [tuple(i + k for i in face) for face in faces]

    def poly(self, m, *pts):
        self.add(m, list(pts), [tuple(range(len(pts)))])

    def grid(self, m, rows, closed=False, angle=35, caps=False):
        """A surface through rows of points, each row as many; closed: each row runs round."""
        n = len(rows[0])
        verts = [p for row in rows for p in row]
        faces = []
        for i in range(len(rows) - 1):
            for j in range(n if closed else n - 1):
                q = (j + 1) % n
                faces.append((i * n + j, i * n + q, (i + 1) * n + q, (i + 1) * n + j))
        if caps:
            faces += [tuple(range(n)), tuple(range((len(rows) - 1) * n, len(rows) * n))]
        self.add(m, verts, faces, angle)

    def turned(self, m, profile, n=24, at=(0, 0, 0), scale=(1, 1), a0=0.0, a1=TAU, turn=0.0, angle=35):
        """A profile [ ( r, y ) ] turned about the upright axis (scale: an oval's x and z)."""
        whole = abs(a1 - a0 - TAU) < 1e-6
        k = n if whole else n + 1
        self.grid(m, [[(at[0] + math.cos(turn + a0 + (a1 - a0) * j / n) * r * scale[0], at[1] + y, at[2] + math.sin(turn + a0 + (a1 - a0) * j / n) * r * scale[1]) for j in range(k)] for r, y in profile], whole, angle)

    def box(self, m, size, at, F=None, taper=1.0):
        """A box ( s, y, d ), its bottom's middle at ( s, y, d ), in a wall's frame or the world's (x, y, z)."""
        F = F or (lambda s, y, d: (s, y, d))
        w, h, l = size[0] / 2, size[1], size[2] / 2
        s, y, d = at
        v = [F(s + a * w * k, y + b, d + c * l * k) for b, k in ((0, 1), (h, taper)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.add(m, v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])

    def pipe(self, m, pts, r, sides=6, r1=None, caps=True, squash=1.0, angle=60):
        """A round bar through points: r a radius, or one for each point."""
        pts = [Vector(p) for p in pts]
        n = len(pts)
        rows = []
        up = None
        for i, p in enumerate(pts):
            d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
            if up is None:
                up = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
            side = d.cross(up).normalized()
            up = side.cross(d).normalized()
            rr = r[i] if isinstance(r, (list, tuple)) else (mix(r, r1, i / (n - 1)) if r1 is not None else r)
            rows.append([tuple(p + (side * math.cos(TAU * k / sides) * squash + up * math.sin(TAU * k / sides)) * rr) for k in range(sides)])
        self.grid(m, rows, True, angle, caps)

    def ball(self, m, r, at, scale=(1, 1, 1), segs=12, rings=8, angle=70):
        self.grid(m, [[(at[0] + r * scale[0] * math.sin(math.pi * i / rings) * math.cos(TAU * j / segs), at[1] + r * scale[1] * math.cos(math.pi * i / rings), at[2] + r * scale[2] * math.sin(math.pi * i / rings) * math.sin(TAU * j / segs)) for j in range(segs)] for i in range(rings + 1)], True, angle)

    def column(self, m, F, s, d, y0, y1, r, sides=8, cap=True, taper=0.85):
        """A column standing at ( s, d ) in a frame, with a foot and a capital."""
        h = min(r * 0.9, (y1 - y0) * 0.12) if cap else 0
        rows = [[F(s + math.cos(TAU * k / sides) * q, y, d + math.sin(TAU * k / sides) * q) for k in range(sides)] for y, q in ((y0 + h * 0.6, r), (y1 - h * 1.5, r * taper))]
        if cap:
            rows.append([F(s + math.cos(TAU * k / sides) * r * 1.25, y1 - h * 0.6, d + math.sin(TAU * k / sides) * r * 1.25) for k in range(sides)])
        self.grid(m, rows, True, 50)
        if cap:
            self.box(m, (r * 2.7, h * 0.6, r * 2.7), (s, y0, d), F)
            self.box(m, (r * 2.7, h * 0.6, r * 2.7), (s, y1 - h * 0.6, d), F)

    def cornice(self, m, F, s0, s1, profile, ends=True):
        """A moulding along a wall: its section [ ( d, y ) ] from the bottom up."""
        self.grid(m, [[F(s0, y, d) for d, y in profile], [F(s1, y, d) for d, y in profile]], angle=20)
        if ends:
            for s in (s0, s1):
                self.poly(m, *[F(s, y, d) for d, y in profile], F(s, profile[-1][1], 0), F(s, profile[0][1], 0))

    def band(self, m, corners, profile):
        """A moulding right round a closed run of ( x, z ) corners, mitred at each: section [ ( out, y ) ]."""
        cut = []
        for i, (x, z) in enumerate(corners):
            q = corners[(i + 1) % len(corners)]
            parts = max(1, round(math.dist((x, z), q) / 4))
            cut += [(mix(x, q[0], j / parts), mix(z, q[1], j / parts)) for j in range(parts)]
        corners = cut
        n = len(corners)
        rows = [[] for _ in profile]
        for i in range(n):
            a, b, c = Vector(corners[i - 1]), Vector(corners[i]), Vector(corners[(i + 1) % n])
            u, w = (b - a).normalized(), (c - b).normalized()
            n0, n1 = Vector((u.y, -u.x)), Vector((w.y, -w.x))
            o = (n0 + n1) / (1 + n0.dot(n1))
            for row, (d, y) in zip(rows, profile):
                row.append((b.x + o.x * d, y, b.y + o.y * d))
        self.grid(m, rows, True, 20)

    def arch(self, m, F, s0, s1, y0, y1, mid, half, spring, foot=None, thick=1.0, n=8, hood=None, back=None, rear=False, inside=None, rise=1.0):
        """A stretch of wall from s0 to s1, y0 to y1, with a round-headed opening through it: its middle,
        half its width, where its head springs from and its sill. thick: how deep its sides go. hood:
        ( how wide, how proud ) a moulding round its head. back: a material closing it at the back.
        rear: the wall's back face too."""
        foot = y0 if foot is None else foot
        top = [(mid - half * math.cos(math.pi * k / n), spring + half * rise * math.sin(math.pi * k / n)) for k in range(n + 1)]
        for d in ((0.0, -thick) if rear else (0.0,)):
            for a, b in ((s0, mid - half), (mid + half, s1)):
                if b - a > 1e-4:
                    self.poly(m, F(a, y0, d), F(b, y0, d), F(b, spring, d), F(b, y1, d), F(a, y1, d))
            self.grid(m, [[F(s, y, d) for s, y in top], [F(s, y1, d) for s, y in top]])
            if foot > y0 + 1e-4:
                self.poly(m, F(mid - half, y0, d), F(mid + half, y0, d), F(mid + half, foot, d), F(mid - half, foot, d))
        ring = [(mid - half, foot)] + top + [(mid + half, foot)]
        if inside is not False:
            self.grid(inside or m, [[F(s, y, 0) for s, y in ring], [F(s, y, -thick) for s, y in ring]], angle=40)
        if foot > y0 + 1e-4:
            self.poly(m, F(mid - half, foot, 0), F(mid + half, foot, 0), F(mid + half, foot, -thick), F(mid - half, foot, -thick))
        if back:
            self.poly(back, *[F(s, y, -thick) for s, y in ring])
        if hood:
            w, p = hood
            outer = [(mid - (half + w) * math.cos(math.pi * k / n), spring + (half * rise + w) * math.sin(math.pi * k / n)) for k in range(n + 1)]
            self.grid(m, [[F(s, y, 0) for s, y in top], [F(s, y, p) for s, y in top], [F(s, y, p) for s, y in outer], [F(s, y, 0) for s, y in outer]], angle=30)

    def relief(self, m, F, s0, s1, y0, y1, nx, ny, fn, angle=80):
        """Carving that stands out of a wall by fn( s, y ), its edges eased."""
        at = lambda j, i: (mix(s0, s1, j / nx), mix(y0, y1, i / ny))  # noqa: E731
        high = [[fn(*at(j, i)) for j in range(nx + 1)] for i in range(ny + 1)]
        near = lambda i, j: high[clamp(i, 0, ny)][clamp(j, 0, nx)]  # noqa: E731
        soft = [[near(i, j) * 0.5 + (near(i - 1, j) + near(i + 1, j) + near(i, j - 1) + near(i, j + 1)) * 0.125 for j in range(nx + 1)] for i in range(ny + 1)]
        self.grid(m, [[F(*at(j, i), soft[i][j]) for j in range(nx + 1)] for i in range(ny + 1)], angle=angle)

    def panels(self, m, at, nu, nv, frame=0.2, deep=0.5, base=None):
        """A surface at( u, v, d ), u and v 0..1, sunk into coffers nu by nv (or raised: deep under 0)."""
        fx, fy = frame if isinstance(frame, tuple) else (frame, frame)
        for i in range(nu):
            for j in range(nv):
                q = ((0, 0), (1, 0), (1, 1), (0, 1))
                a = [at((i + s) / nu, (j + t) / nv, 0) for s, t in q]
                b = [at((i + mix(fx, 1 - fx, s)) / nu, (j + mix(fy, 1 - fy, t)) / nv, 0) for s, t in q]
                c = [at((i + mix(fx, 1 - fx, s)) / nu, (j + mix(fy, 1 - fy, t)) / nv, -deep) for s, t in q]
                faces = [(k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k) for k in range(4)] + [(4 + k, 4 + (k + 1) % 4, 8 + (k + 1) % 4, 8 + k) for k in range(4)]
                self.add(m, a + b + c, faces, 20)
                self.add(base or m, c, [(0, 1, 2, 3)], 20)

    def facade(self, m, glass, F, s0, s1, y0, y1, nu, nv, frame=(0.12, 0.2), deep=0.35):
        """A wall of windows, nu along and nv up, each set into it."""
        self.panels(m, lambda u, v, d: F(mix(s0, s1, u), mix(y0, y1, v), d), nu, nv, frame, deep, glass)

    def tower(self, m, glass, size, at, nx, nz, ny, frame=(0.12, 0.2), deep=0.35, turn=0.0, roof=None):
        """A block ( x, y, z ), its bottom's middle at `at`, all windows, its roof with a parapet round it."""
        w, h, l = size[0] / 2, size[1], size[2] / 2
        c, s = math.cos(turn), math.sin(turn)
        for ax, az, half, far, n in ((1, 0, l, w, nz), (-1, 0, l, w, nz), (0, 1, w, l, nx), (0, -1, w, l, nx)):
            ox, oz = ax * c - az * s, ax * s + az * c
            F = Frame((at[0] + ox * far, at[1], at[2] + oz * far), (-oz, ox), (ox, oz))
            self.facade(m, glass, F, -half, half, 0, h, n, ny, frame, deep)
            self.cornice(m, F, -half - 0.25, half + 0.25, [(0, h - 0.5), (0.25, h - 0.4), (0.25, h + 0.9), (-0.35, h + 0.9), (-0.35, h)], False)
        self.poly(roof or m, *[(at[0] + x * c - z * s, at[1] + h, at[2] + x * s + z * c) for x, z in ((w, l), (-w, l), (-w, -l), (w, -l))])

    def bent(self, mark, fn):
        """Everything added since mark() moved by fn( x, y, z )."""
        for key, (m, v, f) in self.parts.items():
            for i in range(mark.get(key, 0), len(v)):
                v[i] = fn(*v[i])

    def mark(self):
        return {key: len(p[1]) for key, p in self.parts.items()}

    def node(self, name, reach=6.0, floor=0.42, rays=20, ground=True, broad=False):
        objects = []
        for (_, angle), (m, verts, faces) in self.parts.items():
            me = bpy.data.meshes.new(name)
            me.from_pydata([g(*p) for p in verts], [], faces)
            me.materials.append(m)
            me.validate()
            o = link(bpy.data.objects.new(name, me))
            smooth(o, angle)
            objects.append(o)
        o = join(objects, name)
        if os.environ.get("AO") != "0":
            shade(o, reach, floor, rays, ground, broad)
        return o


def shade(o, reach, floor, rays, ground, broad=False):
    """How open to the sky and the street each corner is, into its vertex colour (on whichever side of its
    face is the more open). broad: a big plain face, its corners all tucked in behind mouldings, is lit
    mostly as its middle is."""
    me = o.data
    # (Rows of people drawn on strips throw no shade: a hall's crowd.)
    strips = {i for i, m in enumerate(me.materials) if m and "_crowd_" in m.name}
    tree = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons if p.material_index not in strips], epsilon=0.0)
    rnd = random.Random(7)
    dirs = []
    for k in range(rays):
        r, a = math.sqrt((k + 0.5) / rays), k * 2.399963
        dirs.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - r * r)))
    attr = me.color_attributes.new("ao", "BYTE_COLOR", "CORNER")
    me.color_attributes.active_color = attr
    known = {}

    def open_to(p, n):
        side = n.orthogonal().normalized()
        up = n.cross(side)
        spin = rnd.random() * TAU
        c, s = math.cos(spin), math.sin(spin)
        seen = 0.0
        for x, y, z in dirs:
            d = side * (x * c - y * s) + up * (x * s + y * c) + n * z
            if ground and d.z < 0 and p.z / -d.z < reach:
                seen += 0.35
                continue
            hit = tree.ray_cast(p, d, reach)[3]
            seen += 1 if hit is None else 0.5 * hit / reach
        return seen / rays

    normals = [Vector(c.vector) for c in me.corner_normals]
    places = [v.co.copy() for v in me.vertices]
    corners = [c.vertex_index for c in me.loops]
    faces = [(p.center.copy(), tuple(p.loop_indices), p.area, p.normal.copy()) for p in me.polygons]
    shades = [1.0] * (4 * len(corners))
    for middle, loops, area, flat in faces:
        amid, much = 0.0, 0.0
        if broad and area > 3:
            much = min(0.75, area / 16)
            amid = max(open_to(middle + flat * 0.03, flat), open_to(middle - flat * 0.03, -flat))
            amid = floor + (1 - floor) * clamp(amid * 1.12)
        for i in loops:
            co, n = places[corners[i]], normals[i]
            key = (round(co.x, 2), round(co.y, 2), round(co.z, 2), round(abs(n.x), 1), round(abs(n.y), 1), round(abs(n.z), 1))
            v = known.get(key)
            if v is None:
                # (From just inside the face, so a corner touching another wall isn't all black.)
                p = co.lerp(middle, min(0.3, 0.15 / max(0.01, (middle - co).length)))
                v = max(open_to(p + n * 0.03, n), open_to(p - n * 0.03, -n))
                # (One behind something else shows only as the wall round it does.)
                v = 0.75 if v < 0.12 else v
                v = known[key] = floor + (1 - floor) * clamp(v * 1.12)
            v = mix(v, max(v, amid), much)
            shades[i * 4:i * 4 + 3] = (v, v, v)
    attr.data.foreach_set("color_srgb", shades)


# Figures carved in relief, and in the round.

def capsule(s, y, a, b, r0, r1):
    """How far out a limb from a to b stands at ( s, y )."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = clamp(((s - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1e-9))
    r = mix(r0, r1, t)
    q = (s - a[0] - dx * t) ** 2 + (y - a[1] - dy * t) ** 2
    return math.sqrt(r * r - q) if q < r * r else 0.0


def figure(x, foot, tall, rnd, robed=None, wings=False):
    """A standing figure for a relief: a function of ( s, y )."""
    h = tall
    lean = rnd.uniform(-0.12, 0.12) * h
    robed = rnd.random() < 0.6 if robed is None else robed
    hip, chest, head = (x + lean * 0.3, foot + h * 0.5), (x + lean * 0.7, foot + h * 0.78), (x + lean, foot + h * 0.93)
    limbs = [(hip, chest, h * 0.1, h * 0.12), (head, (head[0], head[1] + h * 0.02), h * 0.065, h * 0.065)]
    if robed:
        limbs.append(((x, foot), hip, h * 0.15, h * 0.1))
    else:
        gap = rnd.uniform(0.08, 0.2) * h
        limbs += [((x - gap, foot), hip, h * 0.045, h * 0.075), ((x + gap, foot), hip, h * 0.045, h * 0.075)]
    for side in (-1, 1):
        shoulder = (chest[0] + side * h * 0.1, chest[1] + h * 0.02)
        a = rnd.uniform(-1.3, 1.2)
        elbow = (shoulder[0] + side * math.cos(a) * h * 0.16, shoulder[1] + math.sin(a) * h * 0.16)
        b = a + rnd.uniform(0.2, 1.4)
        limbs += [(shoulder, elbow, h * 0.045, h * 0.038), (elbow, (elbow[0] + side * math.cos(b) * h * 0.15, elbow[1] + math.sin(b) * h * 0.15), h * 0.036, h * 0.028)]
        if wings:
            limbs.append((shoulder, (shoulder[0] + side * h * 0.35, shoulder[1] + h * 0.3), h * 0.09, h * 0.04))
    phase = rnd.random() * 6

    def out(s, y):
        d = max(capsule(s, y, *limb) for limb in limbs)
        if d > 0 and robed and y < chest[1]:
            d += math.sin((s - x) / h * 60 + phase) * h * 0.008
        return d
    return out


def robe(kit, m, levels, fold, n=72, rows=60, drape=None, at=(0, 0, 0)):
    """A draped body: levels [ ( y, half depth (x), half width (z), middle x, middle z ) ], fold( angle, y )
    how far its cloth stands out (a part of its width), drape the same for a second cloth over it."""
    y0, y1 = levels[0][0], levels[-1][0]
    out = []
    for i in range(rows + 1):
        y = mix(y0, y1, i / rows)
        rx, rz, cx, cz = table(levels, y)
        row = []
        for k in range(n):
            a = TAU * k / n
            q = 1 + fold(a, y) + (drape(a, y) if drape else 0)
            row.append((at[0] + cx + math.cos(a) * rx * q, at[1] + y, at[2] + cz + math.sin(a) * rz * q))
        out.append(row)
    kit.grid(m, out, True, 75, True)


def limb(kit, m, points, fold=None, n=28, rows=30):
    """An arm or a sleeve along points ( x, y, z, radius ), its cloth standing out by fold( angle, along )."""
    line = [(i / (len(points) - 1), *p) for i, p in enumerate(points)]
    out = []
    up = Vector((1, 0, 0))
    for i in range(rows + 1):
        t = i / rows
        x, y, z, r = table(line, t)
        a, b = table(line, max(0, t - 0.02)), table(line, min(1, t + 0.02))
        d = (Vector(b[:3]) - Vector(a[:3])).normalized()
        side = d.cross(up).normalized()
        up = side.cross(d).normalized()
        row = []
        for k in range(n):
            q = TAU * k / n
            row.append(tuple(Vector((x, y, z)) + (up * math.cos(q) + side * math.sin(q)) * r * (1 + (fold(q, t) if fold else 0))))
        out.append(row)
    kit.grid(m, out, True, 75, True)


def head(kit, m, at, r, tilt=0.0, beard=False, hair=0.1, turn=0.0, long=False, segs=96, rings=80, bun=False):
    """A face looking along +x: brow, sockets, nose, lips and chin raised out of an egg, with hair (and a
    beard) in waves. tilt: how far it bows."""
    def bump(a, b, a0, b0, sa, sb, h):
        return h * math.exp(-((a - a0) / sa) ** 2 - ((b - b0) / sb) ** 2)

    ct, st = math.cos(tilt), math.sin(tilt)
    cu, su = math.cos(turn), math.sin(turn)
    rows = []
    for i in range(rings + 1):
        b = math.pi / 2 - math.pi * i / rings
        row = []
        for j in range(segs):
            # More of them across the face.
            u = -1 + 2 * j / segs
            a = math.pi * (0.55 * u + 0.45 * u ** 3)
            f = abs(a)
            q = 1.0
            # The nose's bridge, tip and nostrils; the brow; the sockets with an eye and its lids in each.
            q += bump(a, b, 0, 0.06, 0.075, 0.2, 0.12) + bump(a, b, 0, -0.13, 0.085, 0.08, 0.17) + bump(f, b, 0.11, -0.17, 0.05, 0.045, 0.06)
            q += bump(f, b, 0.32, 0.27, 0.27, 0.05, 0.075)
            q -= bump(f, b, 0.31, 0.1, 0.17, 0.085, 0.12)
            eye = math.exp(-((f - 0.32) / 0.13) ** 2)
            q += eye * (0.06 * math.exp(-((b - 0.085) / 0.05) ** 2) + 0.035 * math.exp(-((b - 0.145) / 0.016) ** 2) + 0.022 * math.exp(-((b - 0.04) / 0.014) ** 2))
            q += bump(f, b, 0.6, -0.14, 0.2, 0.14, 0.05) - bump(f, b, 0.5, -0.45, 0.16, 0.16, 0.04)
            # The lips either side of the mouth's line, the hollow under them, the chin and the jaw.
            q += bump(a, b, 0, -0.415, 0.17, 0.035, 0.085) + bump(a, b, 0, -0.51, 0.13, 0.04, 0.09)
            q -= bump(a, b, 0, -0.462, 0.2, 0.014, 0.055) + bump(a, b, 0, -0.6, 0.16, 0.035, 0.05)
            q += bump(a, b, 0, -0.78, 0.24, 0.13, 0.12)
            line = 0.62 - 0.95 * ease((f - 0.55) / 0.6)
            locks = ease((b - line) / 0.12) if b > line else 0.0
            if f > 1.02:
                locks = max(locks, ease((f - 1.02) / 0.14)) if (long or b > -0.55) else locks
            q += locks * (hair + (0.035 * math.sin(f * 9 + b * 16) + 0.02 * math.sin(b * 40 + f * 5)) * min(1, math.cos(b) * 1.6))
            if beard:
                w = ease((-0.3 - b) / 0.14) * ease((1.25 - f) / 0.2)
                w = max(w, ease((f - 0.7) / 0.15) * ease((1.25 - f) / 0.2) * ease((0.05 - b) / 0.15))
                w *= 1 - math.exp(-(a / 0.2) ** 2 - ((b + 0.47) / 0.07) ** 2)
                q += w * (0.13 + 0.03 * math.sin(a * 14 + b * 9))
            x, y, z = math.cos(b) * math.cos(a) * 0.86 * q, math.sin(b) * 1.12 * q, math.cos(b) * math.sin(a) * 0.76 * q
            if bun:
                x -= 0.38 * math.exp(-((a - math.pi) / 0.5) ** 2 - ((b - 0.05) / 0.35) ** 2) if a > 0 else 0.38 * math.exp(-((a + math.pi) / 0.5) ** 2 - ((b - 0.05) / 0.35) ** 2)
            x, y = x * ct + y * st, y * ct - x * st
            x, z = x * cu - z * su, x * su + z * cu
            row.append((at[0] + x * r, at[1] + y * r, at[2] + z * r))
        rows.append(row)
    kit.grid(m, rows, True, 80)


def hand(kit, m, wrist, along, up, face, size, curl=0.0):
    """An open hand: from the wrist, its fingers `along`, its thumb `up`, its palm toward `face`."""
    w, a, u, f = Vector(wrist), Vector(along).normalized(), Vector(up).normalized(), Vector(face).normalized()
    P = lambda x, y, z=0.0: tuple(w + a * x * size + u * y * size + f * z * size)  # noqa: E731
    kit.grid(m, [[P(x, math.cos(TAU * k / 12) * h, math.sin(TAU * k / 12) * t) for k in range(12)] for x, h, t in ((-0.1, 0.17, 0.13), (0.1, 0.2, 0.11), (0.35, 0.27, 0.1), (0.5, 0.25, 0.08), (0.55, 0.2, 0.05))], True, 70, True)
    for k, (y, l) in enumerate(((0.19, 0.4), (0.065, 0.46), (-0.065, 0.43), (-0.185, 0.33))):
        kit.pipe(m, [P(0.45, y), P(0.5 + l * 0.5, y * 1.08, curl * 0.08), P(0.5 + l, y * 1.12, curl * 0.3)], [0.088, 0.08, 0.058], 7)
    kit.pipe(m, [P(0.08, 0.12), P(0.27, 0.36, 0.06), P(0.45, 0.47, 0.1 + curl * 0.1)], [0.1, 0.085, 0.06], 7)
