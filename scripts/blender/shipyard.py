"""What boats.py builds its boats and ships from: a hull lofted from a boat's own lines, cabins with
glazed windows set into their walls, pipes and rails that follow a hull's edge.

The frame is the ships': the bow along +z, port +x, up +y, the waterline at y 0, metres (lib.g turns
it into Blender's). DETAIL says which of a boat's two models is being built: the full one, or the
light one it's drawn with far off (fewer sides, and none of the small things).
"""
import math

import bpy
import bmesh
from mathutils import Vector

from lib import g, link, mat, smooth


class State:
    detail = True


def full():
    return State.detail


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def mesh(name, verts, faces, materials, index=None, angle=35):
    """A mesh of game-frame points; `materials` a material or a list of them with each face's index."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([g(*v) for v in verts], [], faces)
    for m in materials if isinstance(materials, list) else [materials]:
        me.materials.append(m)
    if index:
        me.polygons.foreach_set("material_index", index)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0004)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=0.0004)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    if angle:
        smooth(o, angle)
    o["soft"] = True
    return o


class Hull:
    """A boat's hull from its lines. L, B: its length and beam (m) at the deck's edge. free: the
    deck edge's height over the water at the stern, the middle and the bow. draft: how deep.
    plan: ( the widest point's place, the transom's width as a part of the beam, how full the bow is ).
    water: the same for the waterline's width (a finer bow than the deck's is its flare), with how wide
    it is. stem: how far the stem leans back at the waterline, and under it. v: a planing boat's
    V bottom with a hard chine, or a round one."""

    def __init__(self, L, B, free, draft, plan=(0.45, 0.85, 2.2), water=(0.42, 0.85, 1.6, 0.9), stem=(0.1, 0.1), transom=0.0, v=False, keel=0.55, flare=1.0):
        self.L, self.B, self.free, self.draft = L, B, free, draft
        self.plan, self.water, self.stem, self.transom, self.v, self.keel, self.flare = plan, water, stem, transom, v, keel, flare

    def u(self, z):
        return clamp(z / self.L + 0.5)

    def sheer(self, u):
        a, m, b = self.free
        return m + (b - m) * clamp((u - 0.4) / 0.6) ** 2 if u > 0.4 else m + (a - m) * (1 - u / 0.4) ** 2

    def _wide(self, u, shape):
        most, stern, full_ = shape[:3]
        if u < most:
            return stern + (1 - stern) * math.sin(u / most * math.pi / 2)
        return max(0.0, 1 - ((u - most) / (1 - most)) ** full_)

    def bottom(self, u):
        t = clamp((u - self.keel) / (1 - self.keel))
        return -self.draft * (1 - t ** 2.4 * 0.75)

    def half(self, u, y):
        """Half the hull's width at `u` along it ( 0 the stern, 1 the bow ), at height y."""
        s = self.sheer(u)
        deck = self._wide(u, self.plan) * self.B / 2
        wl = self._wide(u, self.water) * self.B / 2 * self.water[3]
        if y >= 0:
            return mix(wl, deck, clamp(y / s) ** self.flare)
        t = clamp(y / self.bottom(u))
        if self.v:
            chine = 0.12
            return wl * mix(1, 0.94, t / chine) if t < chine else wl * 0.94 * (1 - (t - chine) / (1 - chine))
        return wl * (1 - t ** 3.2) ** 0.5

    def z(self, u, y):
        """Where along the boat a point at `u` and height y is: the stem and the transom lean."""
        s1, s0 = self.sheer(1), self.sheer(0)
        lean = self.stem[0] * self.L * (1 - clamp(y / s1)) ** 1.4 if y >= 0 else self.stem[0] * self.L + self.stem[1] * self.L * clamp(-y / self.draft) ** 0.8
        back = self.transom * self.L * clamp(y / s0, -0.6, 1)
        return mix(-self.L / 2 + back - self.transom * self.L, self.L / 2 - lean, u)

    def at(self, u, y=None, out=0.0):
        """A point on the port side at `u`, height y (the deck's edge if not given), `out` m off it."""
        y = self.sheer(u) if y is None else y
        return (self.half(u, y) + out, y, self.z(u, y))

    def edge(self, u0, u1, n, up=0.0, out=0.0, side=1):
        """Points along the deck's edge, `up` over it and `out` from it."""
        pts = []
        for i in range(n + 1):
            u = mix(u0, u1, i / n)
            x, y, z = self.at(u, None, out)
            pts.append((side * max(0.0, x), y + up, z))
        return pts

    def fit(self, parts, margin=0.05):
        """Things inside the hull, where it narrows: pushed in to clear its sides."""
        for o in parts:
            for v in o.data.vertices:
                y, z, x = v.co.z, -v.co.y, v.co.x
                if 0 <= y < self.free[2]:
                    a, b = self.z(0, y), self.z(1, y)
                    most = max(0.02, self.half(clamp((z - a) / (b - a)), min(y, self.sheer(clamp((z - a) / (b - a))))) - margin)
                    v.co.x = math.copysign(min(abs(x), most), x)
        return parts

    def build(self, paint, inner, breaks=(), stations=30, band=0.25, boot=0.1, sides=3):
        """The hull's mesh. paint: its materials { hull, band, boot, bottom }. inner( u, half, sheer ):
        what's inside its edge, from the edge to the middle: [ ( x, y, material of the strip that
        comes in to it ) ], always as many; `breaks`: where along it that jumps (a cockpit's ends)."""
        n = stations if full() else max(7, stations // 4)
        us = sorted({round(i / n if i / n < 0.6 else 0.6 + 0.4 * (1 - (1 - (i / n - 0.6) / 0.4) ** 1.35), 5) for i in range(n + 1)} - {1.0})
        us = [u for u in us if all(abs(u - b) > 0.25 / n for b in breaks)]
        us = sorted(us + [b - 1e-5 for b in breaks] + [b + 1e-5 for b in breaks]) + [1.0]
        mats, rings, strips = [], [], []

        def slot(m):
            if m not in mats:
                mats.append(m)
            return mats.index(m)

        for u in us:
            s, low = self.sheer(u), self.bottom(u)
            k = sides if full() else 1
            top = s * (1 - band)
            ys = [s, top] + [mix(top, boot, i / k) for i in range(1, k + 1)] + [0.0]
            under = [0.12, 1.0] if self.v else ([0.3, 0.6, 0.85, 0.96, 1.0] if full() else [0.7, 1.0])
            ys += [low * t for t in under]
            ring = [(self.half(u, y), y, self.z(u, y)) for y in ys]
            kinds = [slot(paint["band"])] + [slot(paint["hull"])] * k + [slot(paint["boot"])] + [slot(paint["bottom"])] * len(under)
            inside = []
            w = self.half(u, s)
            for x, y, m in inner(u, w, s):
                inside.append((clamp(x, 0, w), y, self.z(u, max(y, 0.0)), slot(m)))
            rings.append([p[:3] for p in reversed(inside)] + ring)
            strips.append([p[3] for p in reversed(inside)] + kinds)
        verts, faces, index = [], [], []
        for side in (1, -1):
            start = len(verts)
            m = len(rings[0])
            for ring in rings:
                verts += [(side * x, y, z) for x, y, z in ring]
            for i in range(len(rings) - 1):
                for j in range(m - 1):
                    a, b = start + i * m + j, start + (i + 1) * m + j
                    faces.append((a, b, b + 1, a + 1))
                    index.append(strips[i][j])
            # The transom: the first ring, closed down the middle.
            faces.append(tuple(start + j for j in range(m)))
            index.append(slot(paint.get("transom", paint["hull"])))
        return mesh("hull", verts, faces, mats, index, 32)


def outline(zb, zf, wb, wf, rb, rf, ns, nf, nb, bow=0.0):
    """A cabin's outline seen from above, from the back's port corner forward and round: its back at
    zb and front at zf, wb and wf half as wide there, its corners' radii, its sides, front and back
    cut into ns, nf and nb panels; bow: how far the front's middle stands out. [ ( x, z ) ], and what
    each stretch is: 'side', 'front', 'back' or 'corner'."""
    pts, what = [], []
    arc = 3 if full() else 1
    rb, rf = max(rb, 0.002), max(rf, 0.002)

    def corner(cx, cz, r, a0, a1):
        for i in range(arc + 1):
            a = mix(a0, a1, i / arc)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
            what.append("corner")

    def run(a, b, n, kind):
        what[-1] = kind
        for i in range(1, n):
            t = i / n
            x, z = mix(a[0], b[0], t), mix(a[1], b[1], t)
            if kind == "front":
                z += bow * (1 - (2 * t - 1) ** 2)
            pts.append((x, z))
            what.append(kind)

    h = math.pi / 2
    corner(wb - rb, zb + rb, rb, -h, 0)
    run((wb, zb + rb), (wf, zf - rf), ns, "side")
    corner(wf - rf, zf - rf, rf, 0, h)
    run((wf - rf, zf), (-wf + rf, zf), nf, "front")
    corner(-wf + rf, zf - rf, rf, h, 2 * h)
    run((-wf, zf - rf), (-wb, zb + rb), ns, "side")
    corner(-wb + rb, zb + rb, rb, 2 * h, 3 * h)
    run((-wb + rb, zb), (wb - rb, zb), nb, "back")
    return pts, what


def cabin(levels, strips, ns=4, nf=3, nb=1, frame=0.05, deep=0.02, roof=None):
    """A cabin (a deckhouse, a wheelhouse, a cushion): outlines one over another, walls between.
    levels: [ ( y, zb, zf, wb, wf, rb, rf[, bow] ) ] from the bottom up. strips: the wall between each
    level and the next: a material, or ( glass, wall, where ): windows, one to a panel, set `deep` into
    the wall with `frame` of it round each, on the stretches named in where ('side front back')."""
    rows = [outline(l[1], l[2], l[3], l[4], l[5], l[6], ns, nf, nb, l[7] if len(l) > 7 else 0.0) for l in levels]
    mats = []

    def slot(m):
        if m not in mats:
            mats.append(m)
        return mats.index(m)

    bm = bmesh.new()
    verts = [[bm.verts.new(g(x, l[0], z)) for x, z in row[0]] for l, row in zip(levels, rows)]
    what = rows[0][1]
    n = len(what)
    panes = []
    for i, strip in enumerate(strips):
        glazed = isinstance(strip, tuple)
        for j in range(n):
            k = (j + 1) % n
            f = bm.faces.new((verts[i][j], verts[i][k], verts[i + 1][k], verts[i + 1][j]))
            f.material_index = slot(strip[1] if glazed else strip)
            if glazed and what[j] in strip[2]:
                panes.append((f, slot(strip[0])))
    top = strips[-1][1] if isinstance(strips[-1], tuple) else strips[-1]
    bm.faces.new(verts[-1]).material_index = slot(roof or top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    fx, fy = frame if isinstance(frame, tuple) else (frame, frame)
    for f, m in panes:
        if not full() or not (fx or fy):
            f.material_index = m
            continue
        # Set into the wall: a smaller pane, its reveal round it.
        outer = list(f.verts)
        if abs(outer[0].co.z - outer[1].co.z) > abs(outer[1].co.z - outer[2].co.z):
            outer = outer[1:] + outer[:1]
        a, b, c, d = [v.co.copy() for v in outer]
        f.normal_update()
        into = f.normal * -deep
        across, up = ((b - a).length + (c - d).length) / 2, ((d - a).length + (c - b).length) / 2
        tx, ty = min(0.45, fx / across), min(0.45, fy / up)
        at = lambda s, t: a.lerp(b, s).lerp(d.lerp(c, s), t) + into  # noqa: E731
        inner = [bm.verts.new(at(*q)) for q in ((tx, ty), (1 - tx, ty), (1 - tx, 1 - ty), (tx, 1 - ty))]
        wall = f.material_index
        bm.faces.remove(f)
        for q in range(4):
            r = (q + 1) % 4
            bm.faces.new((outer[q], outer[r], inner[r], inner[q])).material_index = wall
        bm.faces.new(inner).material_index = m
    me = bpy.data.meshes.new("cabin")
    for m in mats:
        me.materials.append(m)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new("cabin", me))
    smooth(o, 32)
    o["soft"] = True
    return o


def block(size, at, material, r=0.0, top=0.0):
    """A box `size` ( x, y, z ), its bottom's middle at `at`, its upright edges rounded by r, its top
    edge by `top`: a cushion, a locker, a hatch."""
    w, h, l = size[0] / 2, size[1], size[2] / 2
    x, y, z = at
    levels = [(y, z - l, z + l, w, w, r, r)]
    if top and full():
        levels += [(y + h - top, z - l, z + l, w, w, r, r), (y + h, z - l + top, z + l - top, w - top, w - top, max(0, r - top), max(0, r - top))]
    else:
        levels.append((y + h, z - l, z + l, w, w, r, r))
    o = cabin(levels, [material] * (len(levels) - 1), 1, 1, 1)
    if x:
        for v in o.data.vertices:
            v.co.x += x
    return o


def pipe(points, r, material, sides=5, r1=None, closed=False):
    """A round pipe through points, thinning to r1 at its end."""
    sides = sides if full() else 3
    pts = [Vector(p) for p in points]
    verts, faces = [], []
    n = len(pts)
    for i, p in enumerate(pts):
        a = pts[i - 1] if i or closed else p
        b = pts[(i + 1) % n] if i < n - 1 or closed else p
        d = (b - a).normalized()
        side = d.cross(Vector((0, 1, 0)))
        if side.length < 0.05:
            side = d.cross(Vector((1, 0, 0)))
        side.normalize()
        up = side.cross(d)
        rr = mix(r, r1, i / (n - 1)) if r1 is not None else r
        verts += [tuple(p + (side * math.cos(2 * math.pi * k / sides) + up * math.sin(2 * math.pi * k / sides)) * rr) for k in range(sides)]
    for i in range(n if closed else n - 1):
        for k in range(sides):
            q = (k + 1) % sides
            j = (i + 1) % n
            faces.append((i * sides + k, i * sides + q, j * sides + q, j * sides + k))
    if not closed:
        faces += [tuple(range(sides)), tuple(range((n - 1) * sides, n * sides))]
    return mesh("pipe", verts, faces, material, None, 60)


def drum(r, depth, at, material, axis="Y", sides=14, r1=None):
    """A cylinder (or a cone to r1), its middle at `at`."""
    i = "XYZ".index(axis)
    a, b = list(at), list(at)
    a[i] -= depth / 2
    b[i] += depth / 2
    sides = sides if full() else 6
    o = pipe([a, b], r, material, sides, r1)
    return o


def rail(points, high, material, posts=1, r=0.018, mid=1):
    """A guard rail over points on the deck: posts at every `posts`th, a top rail and `mid` wires."""
    top = [(x, y + high, z) for x, y, z in points]
    out = [pipe(top, r, material, 5)]
    if full():
        for k in range(mid):
            t = (k + 1) / (mid + 1)
            out.append(pipe([(x, y + high * t, z) for x, y, z in points], r * 0.6, material, 3))
        for p in points[::posts]:
            out.append(pipe([p, (p[0], p[1] + high, p[2])], r, material, 4))
    return out


def ring(r, tube, at, material, axis="X", n=16, sides=6):
    """A ring (a lifebuoy, a steering wheel, a tyre)."""
    n = n if full() else 8
    pts = []
    for k in range(n):
        c, s = math.cos(2 * math.pi * k / n) * r, math.sin(2 * math.pi * k / n) * r
        pts.append({"X": (at[0], at[1] + s, at[2] + c), "Y": (at[0] + c, at[1], at[2] + s), "Z": (at[0] + c, at[1] + s, at[2])}[axis])
    return pipe(pts, tube, material, sides, closed=True)


def ball(r, at, material, scale=(1, 1, 1), segs=14, rings=8):
    if not full():
        segs, rings = 7, 4
    verts, faces = [], []
    for i in range(rings + 1):
        a = math.pi * i / rings
        for j in range(segs):
            b = 2 * math.pi * j / segs
            verts.append((at[0] + r * scale[0] * math.sin(a) * math.cos(b), at[1] + r * scale[1] * math.cos(a), at[2] + r * scale[2] * math.sin(a) * math.sin(b)))
    for i in range(rings):
        for j in range(segs):
            q = (j + 1) % segs
            faces.append((i * segs + j, i * segs + q, (i + 1) * segs + q, (i + 1) * segs + j))
    return mesh("ball", verts, faces, material, None, 70)


def sheet(rows, material, thick=0.02):
    """A surface through rows of points, seen from both sides: a sail, a windscreen, an awning."""
    n = len(rows[0])
    verts, faces = [], []
    for s in (1, -1):
        start = len(verts)
        for row in rows:
            verts += [(p[0] + s * thick / 2, p[1], p[2]) for p in row]
        for i in range(len(rows) - 1):
            for j in range(n - 1):
                a = start + i * n + j
                f = (a, a + 1, a + n + 1, a + n)
                faces.append(f if s > 0 else f[::-1])
    me = bpy.data.meshes.new("sheet")
    me.from_pydata([g(*v) for v in verts], [], faces)
    me.materials.append(material)
    o = link(bpy.data.objects.new("sheet", me))
    smooth(o, 60)
    o["soft"] = True
    return o


def moved(objects, dx=0.0, dy=0.0, dz=0.0):
    for o in objects:
        for v in o.data.vertices:
            v.co += g(dx, dy, dz)
    return objects
