"""The Moon base's buildings (src/drive-app/moon-base.js), modelled in Blender: each to the same
sizes and in the same place as the code draws it, so the walls the car hits, the meters over them
and the green collect rings stay where they were. One GLB per building, base-<id>.glb:

    python scripts/blender/moon-base.py OUT_DIR greenhouse
    node scripts/pack-ride-art.mjs OUT_DIR/base-greenhouse.glb

Its top nodes are the parts moon-base.js's dress() puts in: a body where the code's fixed meshes
were, and parts that go into the groups the game moves (the harvester's scoop, the drill's pipe, a
solar stand, the hauler's truck, the lander, the trade port's trolleys, the rocket). What blinks,
glows on a timer or flies (lamps, coils, the canister, the rocket's flame) stays the code's.

Ids: greenhouse, helium, solar, drill, observatory, refinery, habitat, hauler, lander,
mass-driver, dome-city, trade-port, launch; life (the astronauts, base-life.js).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import apply_mods, bake_ao as _bake_ao, blob, box, cylinder, export, g, lathe, mat, node, reset, sphere, tube
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

OUT, ID = sys.argv[-2], sys.argv[-1]
reset()
random.seed(11)

STEEL = mat("steel", 0xb9bec6, 0.42, 0.65)
DARK = mat("dark", 0x30343c, 0.6, 0.3)
BLACK = mat("black", 0x15171b, 0.7, 0.2)
WHITE = mat("white", 0xeef0f3, 0.5, 0.15)
PANEL = mat("panel", 0xd9dde2, 0.55, 0.15)
ORANGE = mat("orange", 0xf07a1a, 0.55, 0.2)
YELLOW = mat("yellow", 0xf2c230, 0.5, 0.1)
GOLD = mat("gold", 0xffd23f, 0.35, 0.1)
FOIL = mat("foil", 0xd8a838, 0.3, 0.8)
CONCRETE = mat("concrete", 0x6b6f76, 0.95)
PAD = mat("pad", 0x55595f, 0.9)
GLASS = mat("glass", 0xc8ecff, 0.05, 0.1, alpha=0.26)
WINDOW = mat("window", 0x9ff3ff, 0.2, emit=0x6fd8ff, strength=1.2)
LIT = mat("lit", 0xffd98a, 0.4, emit=0xffc860, strength=1.4)
UNLIT = mat("unlit", 0x34404f, 0.25, 0.4)
ICE = mat("ice", 0xbfeaff, 0.15, 0.1, emit=0x2a7fa8, strength=0.45)
RED = mat("redlamp", 0xff3a3a, 0.4, emit=0xff2020, strength=1.5)
GREEN = mat("greenlamp", 0x5dff7a, 0.4, emit=0x3fff60, strength=1.2)


def bake_ao(nodes, **kw):
    """The rides' shade bake, kept lighter (floor 0.55): buildings stand in the open."""
    kw.setdefault("floor", 0.55)
    _bake_ao(nodes, **kw)


def tag_faces(o, material):
    o.data.materials.clear()
    o.data.materials.append(material)
    return o


class Acc:
    """Lots of small pieces (plants, windows, bolts) built into one mesh with bmesh: much faster
    than a Blender object each. Sizes and places in the game's frame."""

    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.mats = []

    def _put(self, verts, material):
        if material not in self.mats:
            self.mats.append(material)
        i = self.mats.index(material)
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = i

    @staticmethod
    def _m(at, size=(1, 1, 1), rot=(0, 0, 0)):
        return Matrix.Translation(g(*at)) @ Euler((rot[0], -rot[2], rot[1])).to_matrix().to_4x4() @ Matrix.Diagonal((size[0], size[2], size[1], 1))

    def box(self, size, at, material, rot=(0, 0, 0)):
        r = bmesh.ops.create_cube(self.bm, size=1, matrix=self._m(at, size, rot))
        self._put(r["verts"], material)

    def cyl(self, r, h, at, material, segs=12, r2=None, rot=(0, 0, 0), cap=True):
        """Upright (game y) unless rot turns it."""
        res = bmesh.ops.create_cone(self.bm, cap_ends=cap, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=h, matrix=self._m(at, (1, 1, 1), rot) @ Matrix.Rotation(-math.pi / 2, 4, "X") @ Matrix.Rotation(math.pi / 2, 4, "X"))
        self._put(res["verts"], material)

    def ico(self, r, at, material, scale=(1, 1, 1), sub=1):
        res = bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=r, matrix=self._m(at, scale))
        self._put(res["verts"], material)

    def quad(self, corners, material):
        vs = [self.bm.verts.new(g(*c)) for c in corners]
        f = self.bm.faces.new(vs)
        self._put(vs, material)
        return f

    def obj(self, smooth=False):
        me = bpy.data.meshes.new(self.name)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        for m in self.mats:
            me.materials.append(m)
        if smooth:
            # Smooth all over (round things: leaves, bolts), so their points are shared.
            for poly in me.polygons:
                poly.use_smooth = True
            o["soft"] = True
        return o


def hemisphere(r, at, material, sub=3, name="dome"):
    """A geodesic half-sphere (an icosphere cut at its middle), standing at `at`."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
    # (The cut leaves slivers by the rim: merged away, so the frame's struts don't spike.)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=r * 0.06)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=r * 0.01)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(material)
    o.location = g(*at)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True)
    return o


def wire(o, thickness, material, name="frame"):
    """The edges of a mesh as struts (a copy of it, through the wireframe modifier)."""
    c = o.copy()
    c.data = o.data.copy()
    c.name = name
    bpy.context.scene.collection.objects.link(c)
    tag_faces(c, material)
    m = c.modifiers.new("wire", "WIREFRAME")
    m.thickness = thickness
    m.use_even_offset = False
    m.use_boundary = True
    apply_mods(c)
    c["soft"] = False
    return c


def ring(r, h, y, material, segs=48, thick=0.3, name="ring"):
    """A flat band round an upright axis: a short tube r..r+thick, from y to y+h."""
    return lathe([(r, y), (r + thick, y), (r + thick, y + h), (r, y + h), (r, y)], material, segs, name, axis="Y")


def torus(R, r, at, material, rot=(0, 0, 0), major=32, minor=8, name="torus"):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=major, minor_segments=minor)
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = (rot[0], -rot[2], rot[1])
    o.location = g(*at)
    bpy.ops.object.transform_apply(location=True, rotation=True)
    o.data.materials.append(material)
    return o


def cyl_x(r, length, at, material, verts=24, name="cyl"):
    return cylinder(r, length, at, material, axis="X", verts=verts, name=name)


def cyl_y(r, h, at, material, verts=24, r2=None, name="cyl", cap=True):
    return cylinder(r, h, at, material, axis="Y", verts=verts, r2=r2, name=name, cap=cap)


def cyl_z(r, length, at, material, verts=24, name="cyl"):
    return cylinder(r, length, at, material, axis="Z", verts=verts, name=name)


def capsule_tank(r, length, at, material, axis="X", band=STEEL, bands=2):
    """A tank with rounded ends and bands round it, lying along x (or z), or upright (y)."""
    x, y, z = at
    half = length / 2 - r * 0.6
    prof = [(0.001, -half - r * 0.6)]
    for i in range(1, 7):
        a = math.pi / 2 * i / 6
        prof.append((r * math.sin(a), -half - r * 0.6 * math.cos(a)))
    for i in range(0, 7):
        a = math.pi / 2 * i / 6
        prof.append((r * math.cos(a), half + r * 0.6 * math.sin(a)))
    prof[-1] = (0.001, prof[-1][1])
    if axis == "Y":
        o = lathe(prof, material, 28, "tank", axis="Y")
        o.location = g(x, y, z)
    else:
        o = lathe(prof, material, 28, "tank", axis="X")
        if axis == "Z":
            o.data.transform(Matrix.Rotation(-math.pi / 2, 4, "Z"))
        o.location = g(x, y, z)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True)
    out = [o]
    for k in range(bands):
        t = -half + (k + 0.5) / bands * 2 * half if bands > 1 else 0
        if axis == "X":
            out.append(cyl_x(r * 1.04, r * 0.18, (x + t, y, z), band, 28))
        elif axis == "Z":
            out.append(cyl_z(r * 1.04, r * 0.18, (x, y, z + t), band, 28))
        else:
            out.append(cyl_y(r * 1.04, r * 0.18, (x, y + t, z), band, 28))
    return out


def beam(a, b, w, h, material, name="beam"):
    """A square beam w x h from a to b (game points)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    yaw = math.atan2(-d.x, -d.z)
    pitch = math.atan2(d.y, math.hypot(d.x, d.z))
    mid = (a + b) / 2
    o = box((w, h, d.length), tuple(mid), material, bevel=min(w, h) * 0.12, segs=1, name=name)
    # (box turns by game x then y: pitch the length up, then yaw it round.)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    o.data.transform(Matrix.Translation(-g(*mid)))
    o.data.transform(Euler((0, 0, yaw)).to_matrix().to_4x4() @ Euler((pitch, 0, 0)).to_matrix().to_4x4())
    o.data.transform(Matrix.Translation(g(*mid)))
    return o


def lattice(a, b, w, material, bays=8, r=0.08, name="lattice"):
    """A square lattice mast from a to b: four chords and zig-zag bracing on each face."""
    a, b = Vector(a), Vector(b)
    d = (b - a)
    up = d.normalized()
    side = up.cross(Vector((0, 0, 1))) if abs(up.z) < 0.9 else up.cross(Vector((1, 0, 0)))
    side.normalize()
    other = up.cross(side).normalized()
    corners = [side * sx * w / 2 + other * sz * w / 2 for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    parts = [tube(tuple(a + c), tuple(b + c), r * 1.6, material, name) for c in corners]
    for i in range(bays):
        p0, p1 = a + d * (i / bays), a + d * ((i + 1) / bays)
        for k in range(4):
            c0, c1 = corners[k], corners[(k + 1) % 4]
            if i % 2:
                c0, c1 = c1, c0
            parts.append(tube(tuple(p0 + c0), tuple(p1 + c1), r, material, name))
            parts.append(tube(tuple(p0 + c0), tuple(p0 + c1), r, material, name))
    return parts


def deck_lines(acc, w, d, y, material, step=2.0):
    """Shallow seams across a flat top, w by d, at height y."""
    x = -w / 2 + step
    while x < w / 2 - 0.1:
        acc.box((0.06, 0.02, d - 0.2), (x, y, 0), material)
        x += step


def lit_at(i):
    return (i * 7 + 3) % 10 < 7


# --- The buildings ---


def greenhouse():
    # (Remade 2026-12-23: a real farm under glass. White ribs in big panes in place of a wire ball,
    # tall crops in rows, planted towers and fruit trees lit from within, and the glow it makes.)
    RIB = mat("rib", 0xf2f4f7, 0.38, 0.1, emit=0x7a4468, strength=0.35)
    HULL = mat("hull", 0xdfe4ea, 0.42, 0.1)
    TRIM = mat("trim", 0xff7a1f, 0.5, 0.1)
    PANE = mat("pane", 0xd8f4ff, 0.04, 0.0, alpha=0.14)
    SOIL = mat("soil", 0x4a2f1c, 1.0, emit=0x2a170c, strength=0.35)
    LEAF = mat("leaf", 0x2f9a35, 0.7, emit=0x1c7a22, strength=1.0)
    LEAF2 = mat("leaf2", 0x8fe04a, 0.7, emit=0x5fae24, strength=1.1)
    LEAF3 = mat("leaf3", 0x1c6b3a, 0.75, emit=0x12552a, strength=0.9)
    FLOWER = mat("flower", 0xffffff, 0.6, emit=0xfff0c8, strength=0.8)
    FRUIT = mat("fruit", 0xff5a2a, 0.5, emit=0xff3a10, strength=0.8)
    BARK = mat("bark", 0x6b4a30, 0.9, emit=0x2c1a0e, strength=0.4)
    GROW = mat("growlight", 0xffb8ee, 0.4, emit=0xff6fdc, strength=5.0)
    WARM = mat("warmlight", 0xffe2b0, 0.4, emit=0xffb85e, strength=4.0)
    FLOOR = mat("deck", 0x8a8f96, 0.7, 0.1, emit=0x3a2c30, strength=0.5)

    def frond(acc, at, length, lean, turn, material, w=0.16):
        """A leaf: a folded blade out from `at`, bending over."""
        x, y, z = at
        dx, dz = math.cos(turn), math.sin(turn)
        px, pz = -dz * w, dx * w
        a = (x, y, z)
        m = (x + dx * length * 0.55 * lean, y + length * 0.75, z + dz * length * 0.55 * lean)
        t = (x + dx * length * lean, y + length * (1.0 - 0.45 * lean), z + dz * length * lean)
        l = (m[0] + px, m[1] - 0.03, m[2] + pz)
        r = (m[0] - px, m[1] - 0.03, m[2] - pz)
        for tri in ((a, l, m), (a, m, r), (l, t, m), (m, t, r)):
            acc.quad(tri, material)

    def crop(acc, soft, x, y, z, kind):
        if kind == 0:  # potatoes: a low bush in flower
            for k in range(7):
                frond(acc, (x, y, z), random.uniform(0.45, 0.7), random.uniform(0.5, 0.95), k / 7 * math.tau + random.random(), LEAF if k % 3 else LEAF2, 0.15)
            if random.random() < 0.6:
                soft.ico(0.06, (x + random.uniform(-0.1, 0.1), y + 0.58, z + random.uniform(-0.1, 0.1)), FLOWER)
        elif kind == 1:  # corn: tall blades and a cob
            h = random.uniform(1.25, 1.65)
            acc.cyl(0.035, h, (x, y + h / 2, z), LEAF2, 5)
            for k in range(6):
                frond(acc, (x, y + h * (0.2 + 0.13 * k), z), 0.62, 0.9, k * 2.4, LEAF2 if k % 2 else LEAF, 0.07)
            soft.ico(0.08, (x + 0.08, y + h * 0.6, z), FRUIT, (1, 2.2, 1))
        else:  # lettuce
            for ring_, n, le in ((0.9, 7, 0.36), (0.45, 5, 0.3)):
                for k in range(n):
                    frond(acc, (x, y, z), le, ring_, k / n * math.tau, LEAF2 if ring_ < 0.6 else LEAF, 0.13)

    def half(o):
        """Keeps the top half of a mesh (above its own middle)."""
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
        bm.to_mesh(o.data)
        return o

    def along_z(o, at):
        o.data.transform(Matrix.Rotation(-math.pi / 2, 4, "Z"))
        o.location = g(*at)
        return o

    def dome(r, big):
        parts = []
        base = 1.15
        # The collar: a sloped skirt, a white wall with a lit strip in it, an orange line, a rail.
        parts.append(lathe([(r + 0.95, 0), (r + 1.0, 0.18), (r + 0.55, 0.55), (r + 0.3, 0.55)], DARK, 64, "skirt", axis="Y"))
        parts.append(lathe([(r + 0.32, 0.3), (r + 0.32, base), (r - 0.12, base + 0.1), (r - 0.12, 0.3)], HULL, 64, "collar", axis="Y"))
        parts.append(ring(r + 0.3, 0.1, 0.92, TRIM, 64, 0.05))
        parts.append(ring(r + 0.29, 0.12, 0.66, WARM, 64, 0.045))
        parts.append(cyl_y(r - 0.05, 0.1, (0, 0.76, 0), FLOOR, 48))
        glass = hemisphere(r, (0, base, 0), PANE, 2)
        parts.append(glass)
        # The frame: a square rib along every pane's edge, a round hub at every corner.
        acc = Acc("beds")
        soft = Acc("leaves")
        t = 0.13 if big else 0.1
        verts = [Vector((v.co.x, v.co.z, -v.co.y)) for v in glass.data.vertices]
        for e in glass.data.edges:
            a, b = verts[e.vertices[0]], verts[e.vertices[1]]
            if a.y < base + 0.05 and b.y < base + 0.05:
                continue
            parts.append(tube(tuple(a), tuple(b), t, RIB))
        for v in verts:
            if v.y > base + 0.05:
                soft.ico(t * 2.1, tuple(v), RIB, sub=2)
        # The beds: white troughs in rows with a walkway down the middle, a different crop each row.
        rows = 7 if big else 5
        for row in range(rows):
            z = (row - (rows - 1) / 2) * (r * 1.62 / rows)
            reach = math.sqrt(max(0, (r - 0.9) ** 2 - z * z))
            if reach < 1.6:
                continue
            for s in (-1, 1):
                w = reach - 0.75
                x = s * (0.75 + w / 2)
                acc.box((w, 0.62, 1.05), (x, 1.05, z), HULL)
                acc.box((w - 0.12, 0.05, 0.92), (x, 1.36, z), SOIL)
                acc.box((w - 0.3, 0.05, 0.04), (x, 0.86, z - 0.54), GROW)
                kind = (row + (s > 0)) % 3
                step = (0.62, 0.42, 0.5)[kind]
                n = max(1, int((w - 0.3) / step))
                for k in range(n):
                    px = x - w / 2 + 0.25 + (k + 0.5) * (w - 0.5) / n
                    for dz in (-0.24, 0.24):
                        crop(acc, soft, px + random.uniform(-0.05, 0.05), 1.38, z + dz, kind)
        # A tree in the middle (two in the big dome), and planted towers: columns of leaf round a light.
        def tree(x, z, h):
            acc.cyl(0.13, h, (x, 0.8 + h / 2, z), BARK, 8, r2=0.08)
            acc.cyl(0.75, 0.5, (x, 1.0, z), HULL, 20)
            acc.cyl(0.66, 0.06, (x, 1.26, z), SOIL, 20)
            for k in range(9):
                a, q = k * 2.4, 0.55 + 0.5 * random.random()
                soft.ico(0.62 + 0.25 * random.random(), (x + math.cos(a) * q, 0.8 + h + random.uniform(-0.35, 0.65), z + math.sin(a) * q), [LEAF, LEAF3, LEAF2][k % 3], (1, 0.8, 1), sub=2)
            for k in range(11):
                a, q = k * 1.9, 1.05
                soft.ico(0.11, (x + math.cos(a) * q, 0.8 + h + random.uniform(-0.45, 0.4), z + math.sin(a) * q), FRUIT, sub=1)

        for x, z, h in (((0, 0.2, 3.6), (0, 6.0, 2.6), (0, -5.4, 2.6)) if big else ((0, 0.2, 2.5),)):
            tree(x, z, h)
        for k in range(6 if big else 4):
            a = (k + 0.5) / (6 if big else 4) * math.tau
            q = r * 0.56
            x, z, h = math.cos(a) * q, math.sin(a) * q, r * 0.44
            acc.cyl(0.1, h, (x, 1.3 + h / 2, z), GROW, 8)
            for ring_ in range(int(h / 0.42)):
                y = 1.6 + ring_ * 0.42
                acc.cyl(0.36, 0.09, (x, y, z), HULL, 14)
                for j in range(8):
                    frond(acc, (x + math.cos(j / 8 * math.tau) * 0.24, y, z + math.sin(j / 8 * math.tau) * 0.24), 0.36, 1.0, j / 8 * math.tau, [LEAF2, LEAF][(ring_ + j) % 2], 0.12)
        # Grow lights: a ring hung under the top, and one lower and wider in the big dome.
        for q, y in (((r * 0.34, base + r * 0.76), (r * 0.62, base + r * 0.52)) if big else ((r * 0.42, base + r * 0.7),)):
            parts.append(torus(q, 0.09, (0, y, 0), GROW, major=48, minor=8))
            parts.append(torus(q, 0.13, (0, y + 0.13, 0), HULL, major=48, minor=8))
            for k in range(4):
                a = k * math.pi / 2 + 0.4
                x, z = math.cos(a) * q, math.sin(a) * q
                parts.append(tube((x, y + 0.1, z), (x, base + math.sqrt(max(0, r * r - q * q)) - 0.05, z), 0.025, STEEL))
        acc.box((1.3, 0.06, r * 1.86), (0, 0.84, 0), PANEL)
        for s in (-1, 1):
            acc.box((0.05, 0.05, r * 1.8), (s * 0.64, 0.88, 0), WARM)
        parts.append(acc.obj())
        parts.append(soft.obj(smooth=True))
        # The airlock out the front (-z): a ribbed white tube, its end wall and hatch, lamps and a step.
        z0 = -r - 1.35
        parts.append(along_z(half(lathe([(1.55, -1.9), (1.62, -1.9), (1.62, 1.9), (1.55, 1.9)], HULL, 28, "lock", axis="X")), (0, 0.85, z0)))
        for k, dz in enumerate((-1.75, -0.6, 0.6)):
            parts.append(along_z(half(lathe([(1.6, -0.14), (1.78, -0.14), (1.78, 0.14), (1.6, 0.14)], TRIM if k == 0 else STEEL, 28, "rib", axis="X")), (0, 0.85, z0 + dz)))
        for s in (-1, 1):
            parts.append(box((0.35, 0.9, 3.8), (s * 1.5, 0.45, z0), HULL, bevel=0.06))
        parts.append(box((3.2, 2.7, 0.22), (0, 1.35, z0 - 1.95), HULL, bevel=0.18, segs=3))
        parts.append(box((1.5, 2.1, 0.1), (0, 1.2, z0 - 2.08), DARK, bevel=0.12, segs=3))
        parts.append(box((1.2, 1.8, 0.06), (0, 1.2, z0 - 2.14), STEEL, bevel=0.1, segs=3))
        parts.append(cyl_z(0.3, 0.06, (0, 1.65, z0 - 2.19), WARM, 24))
        parts.append(torus(0.32, 0.05, (0, 1.65, z0 - 2.19), DARK, (0, 0, 0), 24, 6))
        parts[-1].data.transform(Matrix.Translation(g(0, 1.65, z0 - 2.19)) @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Translation(-g(0, 1.65, z0 - 2.19)))
        parts.append(box((1.7, 0.1, 0.16), (0, 2.5, z0 - 2.12), WARM, bevel=0.03))
        for s in (-1, 1):
            parts.append(box((0.1, 1.5, 0.06), (s * 1.05, 1.2, z0 - 2.09), GREEN, bevel=0.02))
        parts.append(box((2.4, 0.18, 1.2), (0, 0.09, z0 - 2.7), DARK, bevel=0.04))
        # Pipes and a pump box round the back.
        parts.append(box((1.6, 1.3, 0.9), (r * 0.72, 0.65, r * 0.86), HULL, bevel=0.08))
        parts.append(box((0.8, 0.08, 0.05), (r * 0.72, 0.95, r * 0.86 + 0.46), GREEN))
        parts.append(bent_pipe((r * 0.72, 1.3, r * 0.86), (r * 0.6, 1.0, r * 0.7), STEEL))
        if big:
            algae = mat("algae", 0x2fe08a, 0.2, emit=0x18c060, strength=1.3, alpha=0.9)
            for i in range(3):
                x, z = r + 3.5, (i - 1) * 3.4
                parts.append(cyl_y(1.0, 4.6, (x, 2.95, z), algae, 28))
                parts.append(cyl_y(1.2, 4.7, (x, 2.95, z), PANE, 28, cap=False))
                parts.append(lathe([(1.7, 0), (1.7, 0.2), (1.42, 0.35), (1.42, 0.7), (0.9, 0.7)], HULL, 28, "foot", axis="Y"))
                parts[-1].location = g(x, 0, z)
                parts.append(lathe([(1.42, 5.2), (1.42, 5.55), (0.9, 5.95), (0.02, 6.05)], HULL, 28, "cap", axis="Y"))
                parts[-1].location = g(x, 0, z)
                parts.append(ring(1.4, 0.12, 5.28, TRIM, 28, 0.06))
                parts[-1].location = g(x, 0, z)
                for a in range(4):
                    ang = a * math.pi / 2 + 0.4
                    parts.append(tube((x + math.cos(ang) * 1.27, 0.5, z + math.sin(ang) * 1.27), (x + math.cos(ang) * 1.27, 5.4, z + math.sin(ang) * 1.27), 0.06, RIB))
                parts.append(tube((x - 1.2, 0.95, z), (r - 0.3, 0.95, z * 0.9), 0.16, STEEL))
        return node("greenhouse_big" if big else "greenhouse_small", parts, angle=40)

    def bent_pipe(a, b, material):
        return tube(a, b, 0.14, material)

    small = dome(7, False)
    small.location = g(60, 0, 0)
    big = dome(11, True)
    tunnels = []
    for x, z in ((-8, -19), (10, -20)):
        a = Vector((x * 0.45, 1.4, z * 0.45))
        b = Vector((x * 0.7, 1.4, z * 0.7))
        d = b - a
        tunnels.append(tube(tuple(a - d * 0.4), tuple(b + d * 0.25), 1.25, HULL))
        for k in range(6):
            p = a - d * 0.3 + d * (k / 5) * 1.45
            n = d.normalized()
            tunnels.append(torus(1.32, 0.1, tuple(p), TRIM if k in (0, 5) else STEEL, (math.pi / 2, math.atan2(n.x, n.z), 0), 24, 6))
        for k in (0.1, 0.9):
            p = a + d * k
            tunnels.append(box((2.4, 0.4, 1.0), (p.x, 0.2, p.z), CONCRETE, bevel=0.05, rot=(0, math.atan2(d.x, d.z), 0)))
    tun = node("greenhouse_tunnels", tunnels, angle=40)
    nodes = [small, big, tun]
    bake_ao(nodes, samples=48, distance=1.0, ground_size=200)
    small.location = (0, 0, 0)
    return nodes


def life():
    """The people: an astronaut in parts the game swings (base-life.js), facing -z, feet at y = 0."""
    SUIT = mat("suit", 0xf1f3f6, 0.72)
    SOFT = mat("suitgrey", 0x9aa2ad, 0.8)
    TRIM = mat("trim", 0xff7a1f, 0.55)
    VISOR = mat("visor", 0xffb52e, 0.12, 0.9, emit=0x5a3000, strength=0.6)
    BLACKR = mat("rubber", 0x24272d, 0.85)
    LAMP = mat("lampblue", 0x9fe6ff, 0.4, emit=0x59ccff, strength=5.0)
    b = []
    b.append(blob("torso", [("capsule", (0, 1.12, 0), (0, 1.42, 0), 0.36), ("ball", (-0.17, 1.42, 0), 0.24), ("ball", (0.17, 1.42, 0), 0.24), ("ball", (0, 0.98, 0), 0.31)], SUIT, 0.045))
    b[-1]["soft"] = True
    b.append(sphere(0.235, (0, 1.76, -0.01), SUIT, name="helmet", segs=28, rings=18))
    b.append(sphere(0.205, (0, 1.765, -0.062), VISOR, scale=(0.98, 0.8, 0.98), name="visor", segs=28, rings=16))
    b.append(torus(0.2, 0.045, (0, 1.565, 0), SOFT, major=28, minor=8))
    b.append(torus(0.27, 0.04, (0, 1.03, 0), SOFT, major=28, minor=8))
    b.append(box((0.5, 0.66, 0.24), (0, 1.34, 0.33), SUIT, bevel=0.07, segs=3))
    b.append(box((0.36, 0.1, 0.03), (0, 1.52, 0.455), TRIM, bevel=0.01))
    b.append(box((0.1, 0.1, 0.03), (0.12, 1.3, 0.455), LAMP, bevel=0.01))
    b.append(tube((-0.13, 1.66, 0.36), (-0.13, 1.66, 0.42), 0.05, SOFT))
    b.append(box((0.3, 0.2, 0.09), (0, 1.27, -0.29), SOFT, bevel=0.03))
    b.append(box((0.07, 0.05, 0.02), (-0.07, 1.3, -0.342), LAMP))
    b.append(box((0.07, 0.05, 0.02), (0.05, 1.3, -0.342), TRIM))
    for s in (-1, 1):
        b.append(box((0.07, 0.06, 0.1), (s * 0.235, 1.83, -0.03), SOFT, bevel=0.015))
        b.append(box((0.05, 0.045, 0.02), (s * 0.235, 1.83, -0.09), LAMP))
    body = node("astro_body", b)
    # An arm and a leg, hung from the shoulder and the hip (used on both sides).
    arm = [blob("arm", [("capsule", (0, 1.44, 0), (0.05, 1.16, 0.0), 0.15), ("capsule", (0.05, 1.16, 0), (0.05, 0.92, -0.08), 0.135)], SUIT, 0.04)]
    arm[0]["soft"] = True
    arm.append(torus(0.098, 0.028, (0.05, 0.915, -0.075), TRIM, major=18, minor=6))
    arm.append(sphere(0.092, (0.05, 0.83, -0.09), BLACKR, scale=(0.9, 1.15, 1.0), segs=14, rings=10))
    arm = node("astro_arm", arm, pivot=(0, 1.44, 0))
    leg = [blob("leg", [("capsule", (0, 0.92, 0), (0, 0.55, -0.02), 0.19), ("capsule", (0, 0.55, -0.02), (0, 0.24, 0), 0.16)], SUIT, 0.045)]
    leg[0]["soft"] = True
    leg.append(torus(0.13, 0.03, (0, 0.3, 0), TRIM, major=18, minor=6))
    leg.append(torus(0.14, 0.022, (0, 0.56, -0.02), SOFT, major=18, minor=6))
    leg.append(box((0.23, 0.2, 0.36), (0, 0.13, -0.04), SUIT, bevel=0.06, segs=3))
    leg.append(box((0.25, 0.07, 0.39), (0, 0.035, -0.04), BLACKR, bevel=0.02))
    leg = node("astro_leg", leg, pivot=(0, 0.92, 0))
    return [body, arm, leg]


def helium():
    parts = []
    tread = mat("tread", 0x23262c, 0.9)
    body = mat("bodywhite", 0xe6e8ec, 0.5, 0.3)
    acc = Acc("bits")
    for side in (-4, 4):
        # The track: a loop round two sprockets, pads all round it, road wheels inside.
        parts.append(box((1.9, 1.6, 10.4), (side, 1.0, 0), tread, bevel=0.75, segs=6))
        for z in (-5.2, 5.2):
            parts.append(cyl_x(0.95, 1.95, (side, 1.0, z), tread, 24))
        for k in range(36):
            t = k / 36
            per = 2 * 10.4 + 2 * math.pi * 0.95
            s = t * per
            if s < 10.4:
                p, rot = (side, 0.05, -5.2 + s), 0
            elif s < 10.4 + math.pi * 0.95:
                a = (s - 10.4) / 0.95
                p, rot = (side, 1.0 - math.cos(a) * 0.95, 5.2 + math.sin(a) * 0.95), a
            elif s < 20.8 + math.pi * 0.95:
                p, rot = (side, 1.95, 5.2 - (s - 10.4 - math.pi * 0.95)), math.pi
            else:
                a = (s - 20.8 - math.pi * 0.95) / 0.95
                p, rot = (side, 1.0 + math.cos(a) * 0.95, -5.2 - math.sin(a) * 0.95), math.pi + a
            acc.box((2.0, 0.16, 0.5), p, DARK, (rot, 0, 0))
        for z in (-3.4, -1.2, 1.2, 3.4):
            acc.cyl(0.55, 2.0, (side, 0.75, z), STEEL, 16, rot=(0, 0, math.pi / 2))
    # The hull, a deck with a rail, the cab at the front with its windows.
    parts.append(box((7.4, 2.6, 10), (0, 3.4, 0), body, bevel=0.35, segs=3))
    parts.append(box((7.8, 0.45, 10.2), (0, 4.9, 0), ORANGE, bevel=0.12))
    for x in (-3.7, 3.7):
        acc.box((0.08, 0.9, 9.6), (x, 5.6, 0), STEEL)
        for z in range(-4, 5, 2):
            acc.box((0.12, 0.9, 0.12), (x, 5.55, z), STEEL)
    for z in (-4.6, 4.6):
        acc.box((7.4, 0.08, 0.08), (0, 6.0, z), STEEL)
    parts.append(box((3.6, 2.2, 2.6), (-1.8, 6.1, -3.4), body, bevel=0.3, segs=3))
    parts.append(box((3.2, 0.9, 0.1), (-1.8, 6.5, -4.72), WINDOW, bevel=0.03))
    for x in (-3.62, 0.02):
        parts.append(box((0.1, 0.8, 1.6), (x, 6.5, -3.5), WINDOW, bevel=0.02))
    # Vents and panels on the hull's side, hazard stripes at its front.
    for side in (-3.72, 3.72):
        for z in (-2.5, 0, 2.5):
            acc.box((0.06, 1.4, 1.8), (side, 3.4, z), DARK)
            for k in range(5):
                acc.box((0.08, 0.06, 1.6), (side * 1.004, 2.9 + k * 0.25, z), STEEL)
    for k in range(7):
        acc.box((0.6, 1.6, 0.06), (-3.3 + k * 1.1, 3.2, -5.04), YELLOW if k % 2 else BLACK, (0, 0, 0.6))
    # The arms out to the scoop, the scoop's chute up to the hopper.
    for x in (-3, 3):
        parts.append(beam((x, 4.0, -4.0), (x, 2.6, -7.4), 0.55, 0.7, ORANGE))
    parts.append(beam((0, 2.8, -6.0), (0, 5.4, -3.6), 1.6, 0.6, STEEL))
    hopper = cylinder(1.8, 1.6, (0, 0, 0), STEEL, axis="Y", verts=4, r2=0.9)
    hopper.rotation_euler = (0, 0, math.pi / 4)
    hopper.location = g(1.5, 6.0, -0.2)
    parts.append(hopper)
    # The helium-3 tank: glowing, in a cage of bands and struts, a pipe to the hull.
    he3 = mat("helium3", 0x6fe7ff, 0.2, 0.4, emit=0x1aa8d6, strength=1.4)
    parts += capsule_tank(2.0, 6.2, (0, 8.4, 2), he3, "Y", STEEL, 3)
    for k in range(6):
        a = k / 6 * math.pi * 2
        parts.append(tube((math.cos(a) * 2.15, 5.4, 2 + math.sin(a) * 2.15), (math.cos(a) * 2.15, 11.4, 2 + math.sin(a) * 2.15), 0.07, STEEL))
    parts.append(cyl_y(2.4, 0.4, (0, 5.4, 2), DARK, 32))
    parts.append(cyl_y(1.0, 0.5, (0, 11.7, 2), STEEL, 20))
    # The mast for the lamp (the lamp's the game's).
    parts.append(tube((2.6, 5.2, 4.5), (3.4, 11.0, 4.5), 0.16, STEEL))
    parts.append(cyl_y(0.35, 0.3, (3.4, 11.05, 4.5), DARK, 12))
    # A dish and an antenna on the cab.
    dish = lathe([(0.001, 0), (0.4, 0.04), (0.8, 0.18), (0.82, 0.22)], WHITE, 20, "dish", axis="Y")
    dish.location = g(-2.8, 7.55, -2.8)
    dish.rotation_euler = (0.5, 0, 0.6)
    parts.append(dish)
    parts.append(tube((-2.8, 7.2, -2.8), (-2.8, 7.55, -2.8), 0.06, STEEL))
    parts.append(tube((-0.4, 7.2, -4.2), (-0.4, 9.0, -4.2), 0.03, STEEL))
    parts.append(acc.obj())
    hull = node("harvester", parts, angle=40)
    # The scoop wheel (turning about x at its middle): a rim each side, spokes, eight buckets.
    sc = []
    for x in (-2.9, 2.9):
        sc.append(torus(2.2, 0.28, (x, 0, 0), ORANGE, (0, 0, math.pi / 2), 32, 8))
        for k in range(6):
            a = k / 6 * math.pi * 2
            sc.append(tube((x, 0, 0), (x, math.sin(a) * 2.1, math.cos(a) * 2.1), 0.12, ORANGE))
    sc.append(cyl_x(0.5, 6.4, (0, 0, 0), STEEL, 16))
    for k in range(8):
        a = k / 8 * math.pi * 2
        y, z = math.sin(a) * 2.3, math.cos(a) * 2.3
        # A bucket: a scoop open to the way it turns, with teeth on its lip.
        b = box((5.6, 0.9, 1.0), (0, y, z), STEEL, bevel=0.12, rot=(a, 0, 0))
        sc.append(b)
        for t in range(5):
            sc.append(box((0.18, 0.35, 0.18), (-2.2 + t * 1.1, y + math.sin(a) * 0.55 + math.cos(a) * 0.35, z + math.cos(a) * 0.55 - math.sin(a) * 0.35), DARK, rot=(a, 0, 0)))
    scoop = node("harvester_scoop", sc, angle=40)
    bake_ao([hull], samples=64, distance=1.0, ground_size=60)
    bake_ao([scoop], samples=48, distance=0.6, ground=False)
    return [hull, scoop]


def solar():
    cell = mat("cells", 0x1b2f6e, 0.2, 0.7, emit=0x050a1c, strength=1)
    parts = []
    # The post, a tilt bracket, and a panel (4 x 2.6, tilted 0.35 to the south) at 1.8 m.
    parts.append(cyl_y(0.4, 0.15, (0, 0.075, 0), DARK, 16))
    parts.append(cyl_y(0.09, 1.7, (0, 0.95, 0), STEEL, 12))
    parts.append(box((0.5, 0.2, 0.3), (0, 1.72, 0), DARK, bevel=0.04))
    tilt = Matrix.Translation(g(0, 1.8, 0)) @ Matrix.Rotation(-0.35, 4, "X")
    acc = Acc("panel")
    acc.box((4.0, 0.08, 2.6), (0, 0, 0), cell)
    for x in (-2.0, 2.0):
        acc.box((0.08, 0.14, 2.66), (x, 0, 0), STEEL)
    for z in (-1.3, 1.3):
        acc.box((4.08, 0.14, 0.08), (0, 0, z), STEEL)
    # Lines between the cells: a grid of fine strips on top.
    for i in range(1, 8):
        acc.box((0.02, 0.09, 2.58), (-2 + i * 0.5, 0.005, 0), PANEL)
    for i in range(1, 4):
        acc.box((3.98, 0.09, 0.02), (0, 0.005, -1.3 + i * 0.65), PANEL)
    for x in (-1.4, 1.4):
        acc.box((0.08, 0.1, 2.4), (x, -0.1, 0), STEEL)
    acc.box((3.0, 0.1, 0.1), (0, -0.12, 0), STEEL)
    p = acc.obj()
    p.data.transform(Matrix.Rotation(-0.35, 4, "X") if False else Matrix.Identity(4))
    p.matrix_world = tilt
    bpy.ops.object.select_all(action="DESELECT")
    p.select_set(True)
    bpy.context.view_layer.objects.active = p
    bpy.ops.object.transform_apply(location=True, rotation=True)
    parts.append(p)
    stand = node("solar_stand", parts, angle=40)
    # The battery: a yellow cabinet with fins, a door, a gauge, and a cable run down to the ground.
    b = [box((2.4, 1.6, 1.6), (0, 0.85, 0), YELLOW, bevel=0.08)]
    b.append(box((2.6, 0.12, 1.8), (0, 1.7, 0), DARK, bevel=0.03))
    b.append(box((2.6, 0.12, 1.8), (0, 0.06, 0), DARK, bevel=0.03))
    for k in range(7):
        b.append(box((0.06, 1.2, 0.4), (-0.9 + k * 0.3, 0.85, 0.85), DARK))
    b.append(box((0.8, 1.0, 0.05), (0.5, 0.85, -0.82), mat("door", 0xd9a820, 0.5)))
    b.append(box((0.3, 0.12, 0.04), (0.5, 1.2, -0.85), GREEN))
    b.append(tube((1.2, 0.3, 0), (2.2, 0.08, 0), 0.08, BLACK))
    b.append(box((0.3, 0.4, 0.3), (-0.8, 1.95, 0.3), STEEL, bevel=0.03))
    battery = node("solar_battery", b, angle=40)
    bake_ao([stand], samples=48, distance=0.5, ground_size=20)
    bake_ao([battery], samples=48, distance=0.5, ground_size=20)
    return [stand, battery]


def drill():
    parts = []
    acc = Acc("bits")
    H = 14
    # The pad: steel plates, a hazard edge, a hole for the pipe.
    parts.append(box((8, 0.6, 8), (0, 0.3, 0), DARK, bevel=0.1))
    deck_lines(acc, 8, 8, 0.61, STEEL, 1.6)
    for k in range(16):
        x = -3.75 + k * 0.5
        for z in (-3.95, 3.95):
            acc.box((0.25, 0.04, 0.1), (x, 0.6, z), YELLOW if k % 2 else BLACK)
    # The derrick: four legs to the crown, girders and X braces between them.
    for x, z in ((-3, -3), (3, -3), (3, 3), (-3, 3)):
        parts.append(tube((x, 0.6, z), (x * 0.12, H, z * 0.12), 0.24, ORANGE))
        parts.append(box((0.8, 0.3, 0.8), (x, 0.75, z), STEEL, bevel=0.05))
    lev = [0.6, 4, 8, 11.5, H]
    s_at = lambda y: 3 * (1 - (y - 0.6) / (H - 0.6)) + 0.36 * (y - 0.6) / (H - 0.6)
    for i, y in enumerate(lev[1:-1]):
        s = s_at(y)
        for a, b in (((-s, s), (s, s)), ((s, s), (s, -s)), ((s, -s), (-s, -s)), ((-s, -s), (-s, s))):
            parts.append(tube((a[0], y, a[1]), (b[0], y, b[1]), 0.13, ORANGE))
    for y0, y1 in zip(lev[:-2], lev[1:-1]):
        s0, s1 = s_at(y0), s_at(y1)
        for a0, a1, b0, b1 in (((-s0, s0), (s1, s1), (s0, s0), (-s1, s1)), ((s0, s0), (s1, -s1), (s0, -s0), (s1, s1)), ((s0, -s0), (-s1, -s1), (-s0, -s0), (s1, -s1)), ((-s0, -s0), (-s1, s1), (-s0, s0), (-s1, -s1))):
            parts.append(tube((a0[0], y0, a0[1]), (a1[0], y1, a1[1]), 0.07, ORANGE))
            parts.append(tube((b0[0], y0, b0[1]), (b1[0], y1, b1[1]), 0.07, ORANGE))
    # A ladder up one leg, a platform half way.
    for k in range(18):
        y = 1 + k * 0.6
        s = s_at(y)
        acc.box((0.6, 0.05, 0.05), (s + 0.1, y, -s * 0.2), STEEL)
    acc.box((2.2, 0.1, 2.2), (0, 8.0, 0), STEEL)
    # The crown block, its sheave, and the motor box.
    parts.append(box((2.2, 1.4, 2.2), (0, H + 0.4, 0), ORANGE, bevel=0.12))
    parts.append(cyl_x(0.6, 0.4, (0, H + 1.0, 0), STEEL, 20))
    parts.append(box((1.2, 0.8, 0.9), (0.6, 1.0, -1.8), YELLOW, bevel=0.06))
    parts.append(box((1.6, 1.0, 1.2), (-1.6, 1.1, 1.8), mat("motor", 0x6a737f, 0.5, 0.5), bevel=0.08))
    parts.append(tube((-1.6, 1.6, 1.2), (-0.3, 2.2, 0.3), 0.1, BLACK))
    # The ice tank on its cradle, frosty; a hose to the derrick.
    parts += capsule_tank(1.3, 4.6, (6.5, 1.9, 0), ICE, "X", STEEL, 3)
    for x in (5.2, 7.8):
        parts.append(box((0.35, 1.0, 2.6), (x, 0.5, 0), STEEL, bevel=0.05))
    parts.append(tube((1.0, 1.2, 0), (4.3, 1.9, 0), 0.16, STEEL))
    parts.append(cyl_y(0.18, 0.5, (6.5, 3.35, 0), STEEL, 10))
    parts.append(acc.obj())
    body = node("drill", parts, angle=40)
    # The second tank (Big tanks), on the other side.
    t2 = capsule_tank(1.3, 4.6, (-6.5, 1.9, 0), ICE, "X", STEEL, 3)
    for x in (-5.2, -7.8):
        t2.append(box((0.35, 1.0, 2.6), (x, 0.5, 0), STEEL, bevel=0.05))
    t2.append(tube((-1.0, 1.2, 0), (-4.3, 1.9, 0), 0.16, STEEL))
    tank2 = node("drill_tank2", t2, angle=40)
    # Shackleton's: a long pipe down over the rim on trestles, a flag.
    pole = []
    pipe = mat("pipe", 0xe8eef4, 0.4, 0.5)
    pole.append(tube((0, 0.6, 3), (0, -6, 40), 0.35, pipe))
    for k in range(1, 6):
        t = k / 6
        y, z = 0.6 + (-6.6) * t, 3 + 37 * t
        pole.append(tube((-0.8, y - 1.5, z), (0, y - 0.35, z), 0.08, STEEL))
        pole.append(tube((0.8, y - 1.5, z), (0, y - 0.35, z), 0.08, STEEL))
        pole.append(cyl_z(0.42, 0.3, (0, y, z), STEEL, 16))
    pole.append(cyl_y(0.06, 7, (-5, 3.5, -4), STEEL, 8))
    flag = bpy.data.meshes.new("flag")
    bm = bmesh.new()
    cols, rows_ = 8, 3
    vs = [[bm.verts.new(g(-5 + 2.6 * i / cols, 5.45 + 1.5 * j / rows_, -4 + math.sin(i / cols * 4) * 0.15 * i / cols)) for i in range(cols + 1)] for j in range(rows_ + 1)]
    for j in range(rows_):
        for i in range(cols):
            bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    bm.to_mesh(flag)
    fo = bpy.data.objects.new("flag", flag)
    bpy.context.scene.collection.objects.link(fo)
    flag.materials.append(GOLD)
    pole.append(fo)
    pole_node = node("drill_pole", pole, angle=40)
    # The pipe (turning about y): the drill string, a kelly collar, the bit at the bottom.
    sp = [cyl_y(0.25, H - 1, (0, (H - 1) / 2, 0), STEEL, 12)]
    sp.append(cyl_y(0.7, 1.4, (0, 2.2, 0), DARK, 6))
    for y in (3.5, 6.5, 9.5):
        sp.append(cyl_y(0.34, 0.3, (0, y, 0), DARK, 12))
    sp.append(cyl_y(0.5, 0.6, (0, 0.5, 0), ORANGE, 8, r2=0.3))
    for k in range(3):
        a = k / 3 * math.pi * 2
        sp.append(box((0.12, 0.6, 0.12), (math.cos(a) * 0.5, 2.2, math.sin(a) * 0.5), YELLOW))
    pipe_node = node("drill_pipe", sp, angle=40)
    bake_ao([body, tank2], samples=64, distance=1.0, ground_size=40)
    bake_ao([pole_node, pipe_node], samples=32, distance=0.6, ground=False)
    return [body, tank2, pole_node, pipe_node]


def observatory():
    parts = []
    acc = Acc("bits")
    obsw = mat("obswhite", 0xf2f3f5, 0.55, 0.1)
    domem = mat("domemetal", 0xdfe3e8, 0.32, 0.6)
    # The drum: a slightly flared white wall with panel seams, a dark band, a door and steps.
    parts.append(cyl_y(6.0, 5.0, (0, 2.5, 0), obsw, 48, r2=6.0))
    parts.append(lathe([(6.45, 0), (6.45, 0.35), (6.1, 0.5), (6.0, 0.5)], CONCRETE, 48, "plinth", axis="Y"))
    for k in range(16):
        a = k / 16 * math.pi * 2
        acc.box((0.08, 4.6, 0.06), (math.cos(a) * 6.02, 2.7, math.sin(a) * 6.02), PANEL, (0, -a + math.pi / 2, 0))
    parts.append(ring(6.0, 0.45, 4.85, DARK, 48, 0.4))
    for k in range(8):
        a = (k + 0.5) / 8 * math.pi * 2
        if abs(math.sin(a)) > 0.9 and math.sin(a) < 0:
            continue
        acc.box((0.7, 0.7, 0.1), (math.cos(a) * 6.03, 3.6, math.sin(a) * 6.03), UNLIT, (0, -a + math.pi / 2, 0))
    parts.append(box((1.8, 2.6, 0.3), (0, 1.3, -6.05), STEEL, bevel=0.06))
    parts.append(box((1.4, 2.3, 0.1), (0, 1.2, -6.2), DARK, bevel=0.03))
    parts.append(box((0.5, 0.12, 0.05), (0, 2.7, -6.22), WINDOW))
    parts.append(box((2.4, 0.25, 1.2), (0, 0.12, -6.7), CONCRETE, bevel=0.03))
    # The dome: a slit open toward -x, where the telescope points, with rails either side of it.
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=6.0)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
    gone = [f for f in bm.faces if abs(f.calc_center_median().y) < 1.25 and f.calc_center_median().x < 1.5]
    bmesh.ops.delete(bm, geom=gone, context="FACES")
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.15)
    me = bpy.data.meshes.new("dome")
    bm.to_mesh(me)
    dome = bpy.data.objects.new("dome", me)
    bpy.context.scene.collection.objects.link(dome)
    me.materials.append(domem)
    dome.location = g(0, 5.3, 0)
    bpy.ops.object.select_all(action="DESELECT")
    dome.select_set(True)
    bpy.context.view_layer.objects.active = dome
    bpy.ops.object.transform_apply(location=True)
    parts.append(dome)
    from lib import bent
    for zs in (-1.3, 1.3):
        rr = math.sqrt(6.1 ** 2 - zs ** 2)
        parts.append(bent([(-rr * math.cos(t), 5.3 + rr * math.sin(t), zs) for t in [i / 20 * (math.pi / 2 + 0.25) for i in range(21)]], 0.16, STEEL, smooth=False))
    # The telescope: a white tube on a fork, a gold ring at its mouth, tipped 24 degrees to -x.
    sc = []
    sc.append(cyl_y(0.95, 7.0, (0, 2.6, 0), obsw, 28, r2=0.75))
    sc.append(cyl_y(1.0, 0.4, (0, 6.0, 0), GOLD, 28))
    sc.append(cyl_y(0.82, 0.3, (0, 6.2, 0), BLACK, 28))
    for y in (0.4, 3.2):
        sc.append(cyl_y(1.0, 0.25, (0, y, 0), DARK, 28))
    sc.append(cyl_x(0.35, 2.4, (0, 0.5, 0), STEEL, 16))
    scope = node("scope", sc, angle=40)
    scope.data.transform(Matrix.Rotation(math.radians(-24), 4, "Y"))
    scope.location = g(0, 6.5, 0)
    bpy.ops.object.select_all(action="DESELECT")
    scope.select_set(True)
    bpy.context.view_layer.objects.active = scope
    bpy.ops.object.transform_apply(location=True)
    parts.append(scope)
    parts.append(cyl_y(1.6, 1.4, (0, 5.4, 0), DARK, 20))
    for x in (-1.1, 1.1):
        parts.append(box((0.3, 1.8, 0.5), (0, 6.3, x), STEEL, bevel=0.04))
    parts.append(acc.obj())
    o = node("observatory", parts, angle=40)
    bake_ao([o], samples=64, distance=1.2, ground_size=40)
    return [o]


def refinery():
    parts = []
    acc = Acc("bits")
    parts.append(box((14, 0.5, 10), (0, 0.25, 0), DARK, bevel=0.08))
    deck_lines(acc, 14, 10, 0.51, STEEL, 2.0)
    # The melt house: white with ribs, an orange roof, a roll-up door, a vent stack.
    parts.append(box((6, 4, 6), (-3, 2.5, 0), WHITE, bevel=0.15))
    for k in range(5):
        x = -5.4 + k * 1.2
        for z in (-3.02, 3.02):
            acc.box((0.12, 3.8, 0.06), (x, 2.5, z), PANEL)
    parts.append(box((6.4, 0.4, 6.4), (-3, 4.7, 0), ORANGE, bevel=0.08))
    parts.append(box((3.0, 2.8, 0.12), (-3, 2.0, -3.05), STEEL, bevel=0.04))
    for k in range(9):
        acc.box((2.9, 0.04, 0.06), (-3, 0.8 + k * 0.3, -3.12), DARK)
    parts.append(cyl_y(0.4, 3.5, (-5, 6.5, 2), STEEL, 12))
    parts.append(cyl_y(0.55, 0.3, (-5, 8.3, 2), DARK, 12))
    # The hopper on top, where the ice is tipped in, on legs.
    hop = cylinder(2.4, 2.5, (0, 0, 0), ORANGE, axis="Y", verts=4, r2=0.8)
    hop.rotation_euler = (0, 0, math.pi / 4)
    hop.location = g(-3, 6.25, 0)
    parts.append(hop)
    parts.append(box((3.5, 0.25, 3.5), (-3, 7.5, 0), STEEL, bevel=0.04))
    # The towers: water (blue) and rocket fuel (amber), glowing through windows in their banding,
    # each with a ladder, a cap and a walkway, and pipes to the melt house.
    water = mat("water", 0x7fd8ff, 0.2, 0.3, emit=0x1a6a9a, strength=0.8)
    fuel = mat("fuel", 0xffb347, 0.2, 0.3, emit=0x8a4a00, strength=0.8)
    for x, z, h, m in ((3.5, -2.5, 9, water), (3.5, 2.5, 11, fuel)):
        parts.append(cyl_y(1.6, h, (x, h / 2 + 0.5, z), m, 32))
        for k in range(int(h // 2)):
            parts.append(cyl_y(1.66, 0.25, (x, 1.5 + k * 2, z), STEEL, 32))
        parts.append(lathe([(1.7, 0), (1.7, 0.2), (1.2, 0.6), (0.3, 0.75), (0.001, 0.75)], STEEL, 32, "cap", axis="Y"))
        parts[-1].location = g(x, h + 0.5, z)
        parts.append(cyl_y(0.12, 0.4, (x, h + 1.4, z), STEEL, 8))
        parts.append(torus(1.95, 0.05, (x, h * 0.6, z), STEEL, (0, 0, 0), 32, 6))
        for k in range(int(h * 2.5)):
            acc.box((0.5, 0.04, 0.04), (x + 1.75, 0.8 + k * 0.4, z), STEEL)
        for dz in (-0.25, 0.25):
            acc.box((0.04, h, 0.04), (x + 1.75, h / 2 + 0.5, z + dz), STEEL)
        parts.append(tube((0, 3.5, z * 0.4), (x - 1.5, 3.5, z), 0.25, STEEL))
        parts.append(tube((0, 1.5, z * 0.4), (x - 1.5, 1.2, z), 0.18, ORANGE))
        parts.append(box((0.4, 0.4, 0.4), (x - 1.55, 3.5, z), DARK, bevel=0.05))
    # Red lamps atop the towers (steady).
    for x, z, h in ((3.5, -2.5, 9), (3.5, 2.5, 11)):
        parts.append(cyl_y(0.25, 0.4, (x, h + 1.8, z), RED, 12))
    # Pipe rack along the back.
    for x in (-6, -3, 0):
        acc.box((0.2, 2.5, 0.2), (x, 1.75, 4.5), STEEL)
        acc.box((0.2, 0.2, 0.8), (x, 3.0, 4.5), STEEL)
    for y, m in ((2.8, ORANGE), (3.2, STEEL)):
        parts.append(tube((-6.5, y, 4.5), (1.9, y, 4.5), 0.14, m))
    parts.append(acc.obj())
    o = node("refinery", parts, angle=40)
    bake_ao([o], samples=64, distance=1.2, ground_size=40)
    return [o]


def habitat():
    parts = []
    acc = Acc("bits")
    for n, (y, long) in enumerate(((4, 26), (12, 20), (20, 14))):
        # A module lying along x: panelled, rounded ends, orange bands, a row of windows each side.
        parts.append(cyl_x(4.0, long - 1.6, (0, y, 0), WHITE, 40))
        for end in (-1, 1):
            cap = lathe([(4.0, 0), (3.6, 0.55), (2.4, 0.9), (0.001, 1.0)], WHITE, 40, "end", axis="X")
            if end < 0:
                cap.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
            cap.location = g(end * (long / 2 - 0.8), y, 0)
            parts.append(cap)
            parts.append(cyl_x(4.3, 0.6, (end * (long / 2 - 0.9), y, 0), ORANGE, 40))
            parts.append(cyl_x(1.0, 0.4, (end * (long / 2 + 0.1), y, 0), DARK, 20))
        for k in range(int((long - 2) // 4.8)):
            x = -long / 2 + 3.4 + k * 4.8
            acc.cyl(4.03, 0.06, (x, y, 0), PANEL, 40, rot=(0, 0, math.pi / 2), cap=False)
        i = 0
        while i < long / 3 - 1:
            for side in (-1, 1):
                x = -long / 2 + 2.5 + i * 3
                on = lit_at(i + n * 5 + (2 if side > 0 else 0))
                acc.box((1.4, 1.1, 0.3), (x, y + 0.6, side * 3.86), STEEL)
                acc.box((1.15, 0.85, 0.1), (x, y + 0.6, side * 4.0), LIT if on else UNLIT)
            i += 1
    # The frame the modules rest on: legs, cradles under each module, braces.
    for x in (-9, 9):
        for z in (-3, 3):
            parts.append(tube((x, 0, z), (x * 0.6, 20, z * 0.5), 0.5, STEEL))
            parts.append(box((1.6, 0.4, 1.6), (x, 0.2, z), CONCRETE, bevel=0.05))
    for y, half in ((0.6, 12), (8.0, 9), (16.0, 6)):
        for z in (-2.2, 2.2):
            parts.append(box((half * 2, 0.5, 0.6), (0, y, z), DARK, bevel=0.06))
    # A walkway and stairs up the side.
    parts.append(box((4.0, 0.2, 1.4), (-13.5, 8.2, -5.2), STEEL, bevel=0.03))
    for k in range(14):
        acc.box((0.6, 0.1, 1.2), (-24 + k * 0.62, 0.5 + k * 0.55, -5.2), STEEL)
    parts.append(tube((-24.3, 0.5, -5.85), (-15.6, 8.2, -5.85), 0.06, STEEL))
    # The mast with its dish, ribbed.
    parts.append(cyl_y(2.2, 24, (15, 12, 0), STEEL, 20))
    for y in (4, 10, 16, 22):
        parts.append(cyl_y(2.35, 0.4, (15, y, 0), DARK, 20))
    dish = lathe([(0.001, 0), (1.5, 0.12), (3.0, 0.55), (4.0, 1.05), (4.1, 1.15)], mat("dishwhite", 0xf2f3f5, 0.4), 32, "dish", axis="Y")
    dish.location = g(15, 25.8, 0)
    dish.rotation_euler = (0.9, 0, 0)
    parts.append(dish)
    parts.append(tube((15, 25.6, 0), (15, 27.5, -1.6), 0.1, STEEL))
    parts.append(cyl_y(0.9, 1.6, (15, 24.9, 0), DARK, 16))
    parts.append(acc.obj())
    o = node("habitat", parts, angle=40)
    bake_ao([o], samples=48, distance=1.5, ground_size=80)
    return [o]


def hauler():
    bay = []
    acc = Acc("bits")
    bay.append(lathe([(9.5, 0), (9.0, 0.4), (0.001, 0.4)], PAD, 64, "pad", axis="Y"))
    bay.append(lathe([(7.6, 0.41), (8.4, 0.41), (8.4, 0.46), (7.6, 0.46)], GOLD, 64, "stripe", axis="Y"))
    for k in range(12):
        a = k / 12 * math.pi * 2
        acc.box((0.25, 0.04, 1.2), (math.cos(a) * 5.5, 0.42, math.sin(a) * 5.5), PANEL, (0, -a, 0))
    # A charging post with its cable, by the bay.
    bay.append(box((0.8, 2.6, 0.6), (6.0, 1.7, 3.5), WHITE, bevel=0.1))
    bay.append(box((0.5, 0.3, 0.05), (6.0, 2.4, 3.18), GREEN))
    bay.append(tube((5.7, 2.0, 3.2), (3.5, 1.0, 1.0), 0.08, BLACK))
    bay.append(acc.obj())
    bay_node = node("hauler_bay", bay, angle=40)
    # The truck (it sways on its springs): chassis, cab, six wheels, two ice tanks on a rack.
    tk = []
    acc = Acc("truckbits")
    body = mat("bodywhite", 0xe6e8ec, 0.5, 0.3)
    tread = mat("tread", 0x23262c, 0.9)
    tk.append(box((3.0, 0.8, 8.6), (0, 1.5, 0), DARK, bevel=0.12))
    tk.append(box((3.3, 2.1, 2.5), (0, 2.95, -3.0), body, bevel=0.35, segs=3))
    tk.append(box((3.0, 0.8, 0.12), (0, 3.25, -4.25), WINDOW, bevel=0.04))
    for x in (-1.68, 1.68):
        tk.append(box((0.1, 0.7, 1.4), (x, 3.2, -3.3), WINDOW, bevel=0.03))
    for x in (-1.2, 1.2):
        tk.append(box((0.6, 0.25, 0.1), (x, 2.2, -4.28), mat("headlamp", 0xf2f8ff, 0.2, emit=0xdfefff, strength=1.5), bevel=0.03))
    tk.append(box((3.4, 0.25, 6.2), (0, 2.0, 1.0), STEEL, bevel=0.05))
    for z in (0.3, 2.9):
        tk += capsule_tank(1.1, 2.8, (0, 3.2, z), ICE, "X", ORANGE, 2)
        tk.append(box((2.8, 0.5, 0.25), (0, 2.25, z), DARK, bevel=0.04))
    for x in (-1.75, 1.75):
        acc.box((0.08, 0.08, 6.0), (x, 3.8, 1.2), STEEL)
        for z in (-1.6, 1.6, 4.0):
            acc.box((0.08, 1.7, 0.08), (x, 3.0, z), STEEL)
    for z in (-3, 0, 3):
        for x in (-1.8, 1.8):
            tk.append(cyl_x(0.9, 0.7, (x, 0.95, z), tread, 24))
            tk.append(cyl_x(0.55, 0.74, (x, 0.95, z), STEEL, 16))
            tk.append(cyl_x(0.2, 0.8, (x, 0.95, z), DARK, 10))
            for k in range(16):
                a = k / 16 * math.pi * 2
                acc.box((0.72, 0.12, 0.2), (x, 0.95 + math.sin(a) * 0.9, z + math.cos(a) * 0.9), BLACK, (a, 0, 0))
    # Sensor bar on the cab, an antenna.
    tk.append(box((2.2, 0.25, 0.35), (0, 4.15, -3.9), BLACK, bevel=0.05))
    tk.append(tube((1.3, 4.0, -2.2), (1.3, 5.4, -2.2), 0.03, STEEL))
    tk.append(acc.obj())
    truck = node("hauler_truck", tk, angle=40)
    bake_ao([bay_node], samples=48, distance=1.0, ground_size=40)
    bake_ao([truck], samples=48, distance=0.6, ground_size=30)
    return [bay_node, truck]


def lander():
    pad = []
    acc = Acc("bits")
    pad.append(lathe([(21, 0), (20, 0.6), (0.001, 0.6)], PAD, 72, "pad", axis="Y"))
    pad.append(lathe([(14, 0.61), (15.5, 0.61), (15.5, 0.67), (14, 0.67)], GOLD, 72, "ring", axis="Y"))
    for x0 in (-3.5, 3.5):
        acc.box((2, 0.08, 10), (x0, 0.64, 9), GOLD)
    acc.box((5, 0.08, 2), (0, 0.64, 9), GOLD)
    # Blast plates in the middle, seams across the pad.
    for k in range(6):
        a = k / 6 * math.pi
        acc.box((0.12, 0.04, 39), (0, 0.61, 0), DARK, (0, a, 0))
    acc.cyl(6, 0.06, (0, 0.62, -5), mat("scorch", 0x2a2c30, 0.95), 32)
    # Sockets for the edge lights (the lights are the game's).
    for k in range(16):
        a = k / 16 * math.pi * 2
        acc.cyl(0.5, 0.25, (math.cos(a) * 19.5, 0.7, math.sin(a) * 19.5), DARK, 10)
    pad.append(acc.obj())
    pad_node = node("lander_pad", pad, angle=40)
    # The lander (stood at its middle, its feet on the pad): a gold-foiled descent stage, the white
    # cabin with its window, a bell, four legs on struts with pads, tanks, a hatch and a ladder.
    L = []
    acc = Acc("landerbits")
    stage = cyl_y(3.2, 3.0, (0, 4.5, 0), FOIL, 8)
    L.append(stage)
    for k in range(8):
        a = k / 8 * math.pi * 2 + math.pi / 8
        acc.box((0.08, 3.0, 0.08), (math.cos(a) * 3.0, 4.5, math.sin(a) * 3.0), STEEL)
    L.append(box((4.5, 3.4, 4.0), (0, 7.7, 0), WHITE, bevel=0.45, segs=3))
    L.append(box((1.4, 0.9, 0.15), (0, 8.3, 2.0), WINDOW, bevel=0.06))
    L.append(box((1.2, 1.8, 0.1), (0, 7.0, -2.0), STEEL, bevel=0.06))
    L.append(cyl_y(0.6, 0.6, (0, 9.7, 0), DARK, 16))
    L.append(lathe([(0.8, 0), (1.0, 0.6), (1.4, 1.9), (1.45, 2.0)], DARK, 24, "bell", axis="Y"))
    L[-1].data.transform(Matrix.Scale(-1, 4, (0, 0, 1)))
    L[-1].location = g(0, 3.0, 0)
    for k in range(4):
        a = k / 4 * math.pi * 2 + math.pi / 4
        foot = (math.cos(a) * 6, 0.9, math.sin(a) * 6)
        L.append(tube((math.cos(a) * 2.6, 4.5, math.sin(a) * 2.6), foot, 0.2, STEEL))
        L.append(tube((math.cos(a) * 3.1, 3.2, math.sin(a) * 3.1), (math.cos(a) * 4.8, 1.8, math.sin(a) * 4.8), 0.12, STEEL))
        L.append(lathe([(0.001, 0), (0.85, 0), (0.8, 0.2), (0.3, 0.35), (0.001, 0.35)], STEEL, 16, "foot", axis="Y"))
        L[-1].location = g(foot[0], 0.62, foot[2])
        b = (math.cos(a + math.pi / 4) * 3.4, 6.3, math.sin(a + math.pi / 4) * 3.4)
        L.append(cyl_y(0.6, 1.4, b, mat("tankwhite", 0xf4f4f0, 0.4, 0.2), 16))
    for k in range(6):
        acc.box((0.9, 0.06, 0.06), (0, 1.6 + k * 0.5, 4.3 - k * 0.12), STEEL)
    L.append(acc.obj())
    lander_node = node("lander", L, angle=40)
    bake_ao([pad_node], samples=48, distance=1.5, ground=False)
    bake_ao([lander_node], samples=48, distance=1.0, ground_size=30)
    return [pad_node, lander_node]


def mass_driver():
    parts = []
    acc = Acc("bits")
    L, rise = 170, 0.24
    for i in range(18):
        z, y = -i * 10, 3 + i * 10 * rise
        # A pylon: two legs, a cross tie, a cradle under the rail, footings.
        for s in (-1, 1):
            parts.append(beam((s * 3, 0, z), (s * 1.5, y, z), 0.6, 0.6, STEEL))
            acc.box((1.4, 0.4, 1.4), (s * 3, 0.2, z), CONCRETE)
        acc.box((3.4, 0.5, 0.6), (0, y - 0.3, z), DARK)
        if y > 8:
            acc.box((4.5, 0.35, 0.4), (0, y * 0.5, z), STEEL)
        if i % 2 == 0:
            # A steel guide ring (the odd ones are the game's coils, which light up).
            parts.append(torus(2.6, 0.32, (0, y + 2, z), STEEL, (-math.atan(rise), 0, 0), 24, 8))
            acc.box((0.4, 2.0, 0.4), (-2.0, y + 0.6, z), STEEL)
            acc.box((0.4, 2.0, 0.4), (2.0, y + 0.6, z), STEEL)
        else:
            acc.box((0.5, 1.7, 0.5), (-2.0, y + 0.5, z), DARK)
            acc.box((0.5, 1.7, 0.5), (2.0, y + 0.5, z), DARK)
    # The rail: a box girder and two running rails on top.
    parts.append(beam((0, 3, 0), (0, 3 + L * rise, -L), 1.3, 1.0, DARK))
    for x in (-1.4, 1.4):
        parts.append(beam((x, 3.6, 0), (x, 3.6 + L * rise, -L), 0.35, 0.45, STEEL))
    # The loader: a white hall with an orange roof, a big door to the rail, vents; canisters waiting.
    parts.append(box((14, 8, 12), (0, 4, 8), WHITE, bevel=0.2))
    parts.append(box((14.4, 1.0, 12.4), (0, 8.4, 8), ORANGE, bevel=0.1))
    parts.append(box((5, 5, 0.2), (0, 2.5, 1.95), DARK, bevel=0.05))
    for k in range(12):
        acc.box((4.9, 0.05, 0.08), (0, 0.3 + k * 0.4, 1.86), STEEL)
    for x in (-5.5, 5.5):
        acc.box((1.6, 1.0, 0.1), (x, 6.0, 1.95), UNLIT)
    for side in (-7.03, 7.03):
        for z in (4, 8, 12):
            acc.box((0.08, 5.5, 2.4), (side, 4.0, z), PANEL)
    for x in (-4, 0, 4):
        parts.append(cyl_y(0.7, 1.4, (x, 9.6, 10), STEEL, 16))
    for i in range(4):
        parts += capsule_tank(1.0, 3.0, (-4.5 + i * 3, 1, 17), ICE, "Z", ORANGE, 2)
        acc.box((2.4, 0.3, 3.0), (-4.5 + i * 3, 0.1, 17), DARK)
    parts.append(acc.obj())
    o = node("mass_driver", parts, angle=40)
    bake_ao([o], samples=32, distance=1.5, ground_size=400)
    return [o]


def dome_city():
    R = 60
    parts = []
    acc = Acc("towers")
    # The ring wall, with buttresses and a gate on each side.
    parts.append(lathe([(R + 2.5, 0), (R + 1.2, 2.4), (R - 0.4, 2.4), (R - 0.4, 0.3)], CONCRETE, 128, "wall", axis="Y"))
    parts.append(ring(R - 0.2, 0.4, 2.3, STEEL, 128, 0.6))
    for k in range(24):
        a = k / 24 * math.pi * 2
        acc.box((1.4, 3.2, 3.5), (math.cos(a) * (R + 2.2), 1.6, math.sin(a) * (R + 2.2)), CONCRETE, (0, -a, 0))
    for k in range(4):
        a = k / 4 * math.pi * 2
        acc.box((10, 5, 5), (math.cos(a) * (R + 1), 2.5, math.sin(a) * (R + 1)), WHITE, (0, -a + math.pi / 2, 0))
        acc.box((7, 3.6, 5.2), (math.cos(a) * (R + 1), 1.9, math.sin(a) * (R + 1)), DARK, (0, -a + math.pi / 2, 0))
    # The park: grass, a ring road and four paths in to the middle, a pond, trees.
    grass = mat("grass", 0x2f8a3a, 0.9)
    road = mat("cityroad", 0x8d9096, 0.85)
    water = mat("pond", 0x3a8fd0, 0.1, 0.3)
    parts.append(cyl_y(R * 0.95, 0.4, (0, 0.2, 0), grass, 96))
    parts.append(lathe([(R * 0.72, 0.41), (R * 0.8, 0.41), (R * 0.8, 0.45), (R * 0.72, 0.45)], road, 96, "ring", axis="Y"))
    for k in range(4):
        a = k / 4 * math.pi * 2 + math.pi / 4
        acc.box((3.5, 0.06, R * 0.95), (math.cos(a) * R * 0.47, 0.42, math.sin(a) * R * 0.47), road, (0, -a + math.pi / 2, 0))
    parts.append(cyl_y(9, 0.1, (0, 0.44, 0), water, 48))
    # The dome: glass on a frame of meridians and rings.
    glass = hemisphere(R, (0, 2.4, 0), GLASS, 4, "glass")
    parts.append(glass)
    frame = mat("ribs", 0xdfe3e8, 0.35, 0.7)
    for k in range(16):
        a = k / 16 * math.pi
        parts.append(torus(R, 0.35, (0, 2.4, 0), frame, (0, a, math.pi / 2), 96, 6))
    for lat in (0.25, 0.5, 0.75, 1.0):
        y = math.sin(lat * math.pi / 2 * 0.98) * R
        rr = math.cos(lat * math.pi / 2 * 0.98) * R
        if rr > 2:
            parts.append(torus(rr, 0.3, (0, 2.4 + y, 0), frame, (0, 0, 0), 96, 6))
    # The towers, as the code lays them out (its own random numbers): setbacks, roof gear, windows.
    seed = [7]

    def nxt():
        seed[0] = (seed[0] * 16807) % 2147483647
        return seed[0] / 2147483647

    shells = [mat("tower", 0xeef0f3, 0.5, 0.1, emit=0x30343a, strength=0.6), mat("tower2", 0xb9c4d4, 0.4, 0.4, emit=0x262c36, strength=0.6)]
    spots = []
    for i in range(26):
        a = nxt() * math.pi * 2
        r = 8 + nxt() * R * 0.6
        h = 8 + nxt() * min(38, (R - r) * 0.9)
        w = 5 + nxt() * 4
        x, z = math.cos(a) * r, math.sin(a) * r
        spots.append((x, z, w))
        shell = shells[0 if i % 3 else 1]
        # Main block, a setback block on top for the taller ones, a roof plant.
        acc.box((w, h, w), (x, 2 + h / 2, z), shell)
        acc.box((w + 0.4, 0.5, w + 0.4), (x, 2.25, z), DARK)
        acc.box((w + 0.2, 0.3, w + 0.2), (x, 2 + h, z), DARK)
        top = 2 + h
        if h > 20:
            hw = w * 0.65
            hh = 3 + (i % 4)
            acc.box((hw, hh, hw), (x, top + hh / 2, z), shell)
            top += hh
        acc.box((w * 0.35, 1.2, w * 0.3), (x + w * 0.1, top + 0.6, z - w * 0.1), STEEL)
        if i % 4 == 0:
            acc.cyl(0.12, 4, (x, top + 2, z), STEEL, 6)
        # Windows: three columns a side, rows up the height, the code's lit pattern.
        rows = max(2, round(h / 3))
        for side in range(4):
            rot = side * math.pi / 2
            ca, sa = math.cos(rot), math.sin(rot)
            for row in range(rows):
                for col in range(3):
                    lx = -w / 2 + (col + 0.5) * w / 3
                    ly = 2 + (row + 0.5) * h / rows
                    ww, wh = w / 3 * 0.6, h / rows * 0.5
                    fz = w / 2 + 0.03
                    corners = []
                    for dx, dy in ((-ww / 2, -wh / 2), (ww / 2, -wh / 2), (ww / 2, wh / 2), (-ww / 2, wh / 2)):
                        px, pz = lx + dx, fz
                        corners.append((x + px * ca + pz * sa, ly + dy, z - px * sa + pz * ca))
                    acc.quad(corners, LIT if lit_at(i + row * 3 + col + side) else UNLIT)
    # Trees in the park, clear of the towers and the roads.
    leaf = mat("treeleaf", 0x3c9a3c, 0.8)
    leaf2 = mat("treeleaf2", 0x5cb84a, 0.8)
    trunk = mat("trunk", 0x6a4a2a, 0.9)
    random.seed(5)
    placed = 0
    while placed < 140:
        a, rr = random.random() * math.pi * 2, 11 + random.random() * (R * 0.9 - 11)
        x, z = math.cos(a) * rr, math.sin(a) * rr
        if R * 0.7 < rr < R * 0.82:
            continue
        if any(math.hypot(x - tx, z - tz) < tw * 0.8 + 2 for tx, tz, tw in spots):
            continue
        if any(abs(math.sin(a - (k * math.pi / 2 + math.pi / 4))) * rr < 3.5 and math.cos(a - (k * math.pi / 2 + math.pi / 4)) > 0 for k in range(4)):
            continue
        s = 0.8 + random.random() * 0.7
        acc.cyl(0.18 * s, 2.2 * s, (x, 0.4 + 1.1 * s, z), trunk, 6)
        acc.ico(1.4 * s, (x, 0.4 + 2.8 * s, z), leaf if placed % 2 else leaf2, (1, 1.15, 1))
        placed += 1
    # The mast in the middle (its light's the game's).
    parts.append(lathe([(2.5, 0), (1.5, 52)], WHITE, 16, "mast", axis="Y"))
    parts[-1].location = g(0, 2, 0)
    for y in (14, 28, 42):
        parts.append(cyl_y(2.6 - y / 52, 0.6, (0, 2 + y, 0), DARK, 16))
    parts.append(acc.obj())
    o = node("dome_city", parts, angle=40)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
    bm.to_mesh(o.data)
    bake_ao([o], samples=24, distance=4.0, ground_size=200)
    return [o]


def trade_port():
    parts = []
    acc = Acc("bits")
    parts.append(box((50, 1, 30), (0, 0.5, 0), CONCRETE, bevel=0.15))
    deck_lines(acc, 50, 30, 1.01, DARK, 5.0)
    for x0 in range(-24, 25, 2):
        acc.box((1.0, 0.03, 0.3), (x0, 1.01, 14.7), YELLOW)
    colours = [0xd8432e, 0x2e7dd8, 0xf2c230, 0x3fae4a, 0xeef0f3, 0xf07a1a]
    paints = [mat(f"box{c:06x}", c, 0.6, 0.2) for c in colours]

    def container(at, m, a=acc):
        x, y, z = at
        a.box((6, 2.5, 2.4), (x, y, z), m)
        for k in range(11):
            a.box((0.1, 2.3, 2.44), (x - 2.5 + k * 0.5, y, z), m)
        for s in (-1, 1):
            a.box((0.08, 2.5, 2.48), (x + s * 3.0, y, z), DARK)
            a.box((6.1, 0.12, 0.12), (x, y + s * 1.2, z - 1.2), DARK)
            a.box((6.1, 0.12, 0.12), (x, y + s * 1.2, z + 1.2), DARK)

    n = 0
    for x in (-18, -11, -4):
        for z in (-9, -3, 3, 9):
            high = 1 + ((n * 5) % 3)
            for k in range(high):
                container((x, 2.25 + k * 2.6, z), paints[(n + k * 2) % len(paints)])
            n += 1
    # The cranes: lattice legs, a box girder across, a cab, ladders.
    for z in (-12, 12):
        for x in (-22, 8):
            parts += lattice((x, 1, z), (x, 19, z), 1.4, ORANGE, 9, 0.07)
            parts.append(box((2.2, 0.8, 2.2), (x, 1.4, z), DARK, bevel=0.06))
        parts.append(box((33, 1.6, 1.8), (-7, 19, z), ORANGE, bevel=0.1))
        for k in range(16):
            acc.box((0.1, 1.5, 1.9), (-22.5 + k * 2, 19, z), mat("girderdark", 0xb85a10, 0.6, 0.2))
        parts.append(box((2.4, 2.0, 2.0), (8.0, 16.8, z), WHITE, bevel=0.15))
        parts.append(box((2.0, 0.8, 0.1), (8.0, 17.0, z - 1.02 * (1 if z < 0 else -1)), WINDOW))
    # The ship on its pad at the dock's end: a stubby freighter with a cargo door, windows, engines.
    parts.append(lathe([(9.5, 0), (9.0, 0.6), (0.001, 0.6)], CONCRETE, 48, "pad", axis="Y"))
    parts[-1].location = g(19, 1.0, 0)
    sx, sy = 19, 1.6
    hullm = mat("hullwhite", 0xf2f4f6, 0.45, 0.2)
    parts.append(lathe([(0.001, 2.0), (2.6, 2.4), (4.0, 3.5), (3.6, 14.0), (3.2, 15.0)], hullm, 32, "hull", axis="Y"))
    parts[-1].location = g(sx, sy, 0)
    parts.append(lathe([(3.2, 0), (2.5, 2.5), (1.2, 4.3), (0.001, 5.0)], hullm, 32, "nose", axis="Y"))
    parts[-1].location = g(sx, sy + 15.0, 0)
    parts.append(box((2.6, 2.6, 0.3), (sx, sy + 7.4, 3.9), YELLOW, bevel=0.06))
    for k in range(6):
        a = k / 6 * math.pi * 2
        acc.box((0.6, 0.4, 0.1), (sx + math.cos(a) * 3.38, sy + 13.2, math.sin(a) * 3.38), WINDOW, (0, -a + math.pi / 2, 0))
    for k in range(3):
        a = k / 3 * math.pi * 2 + 0.5
        parts.append(lathe([(0.5, 0), (0.9, 1.6)], DARK, 16, "bell", axis="Y"))
        parts[-1].location = g(sx + math.cos(a) * 1.6, sy + 0.4, math.sin(a) * 1.6)
    for i in range(3):
        a = i * 2.1
        parts.append(tube((sx + math.cos(a) * 3.5, sy + 4, math.sin(a) * 3.5), (sx + math.cos(a) * 6.5, sy, math.sin(a) * 6.5), 0.3, STEEL))
        parts.append(cyl_y(0.9, 0.25, (sx + math.cos(a) * 6.5, sy + 0.1, math.sin(a) * 6.5), STEEL, 12))
    for y in (6, 11):
        parts.append(cyl_y(3.75, 0.3, (sx, sy + y, 0), mat("shipband", 0x2e7dd8, 0.5, 0.2), 32))
    parts.append(acc.obj())
    o = node("trade_port", parts, angle=40)
    # The trolleys: a carriage, its cables, and the container it's lifting.
    trolleys = []
    for name, m in (("trolley_red", paints[0]), ("trolley_blue", paints[1])):
        a2 = Acc(name + "bits")
        t = [box((3, 1.4, 2.4), (0, 0, 0), STEEL, bevel=0.1)]
        for x in (-0.6, 0.6):
            t.append(tube((x, -0.7, 0), (x, -8.4, 0), 0.05, DARK))
        t.append(box((5.6, 0.4, 2.2), (0, -8.3, 0), YELLOW, bevel=0.05))
        container((0, -9.7, 0), m, a2)
        t.append(a2.obj())
        trolleys.append(node(name, t, angle=40))
    bake_ao([o], samples=32, distance=2.0, ground_size=120)
    bake_ao(trolleys, samples=32, distance=0.8, ground=False)
    return [o] + trolleys


def launch():
    parts = []
    acc = Acc("bits")
    parts.append(box((40, 3, 40), (0, 1.5, 0), PAD, bevel=0.3))
    parts.append(box((10, 3.2, 30), (0, 1.6, 10), DARK, bevel=0.1))
    deck_lines(acc, 40, 40, 3.01, DARK, 4.0)
    for k in range(20):
        acc.box((1.0, 0.04, 0.6), (-19 + k * 2, 3.02, -19.6), YELLOW if k % 2 else BLACK)
    # The flame deflector in the trench under the rocket.
    acc.box((6, 2.4, 6), (0, 2.1, 0), mat("scorch", 0x2a2c30, 0.95), (0.6, 0, 0))
    # The tower: four lattice legs, girders and X bracing, a lift shaft, platforms, the lamp's mast.
    H = 80
    for x, z in ((10, -5), (18, -5), (10, 3), (18, 3)):
        parts.append(beam((x, 3, z), (x, H, z), 1.0, 1.0, ORANGE))
    for y in range(6, H, 6):
        for a, b in (((10, -5), (18, -5)), ((18, -5), (18, 3)), ((18, 3), (10, 3)), ((10, 3), (10, -5))):
            parts.append(tube((a[0], y, a[1]), (b[0], y, b[1]), 0.22, ORANGE))
        for a, b in (((10, -5), (18, 3)), ((18, -5), (10, 3))):
            parts.append(tube((a[0], y, a[1]), (b[0], y + 6, b[1]), 0.22, ORANGE))
    parts.append(box((3, H - 3, 3), (14, 3 + (H - 3) / 2, -1), mat("shaft", 0x6a737f, 0.5, 0.5), bevel=0.1))
    for y in (30, 55, 72):
        parts.append(box((10, 0.3, 10), (14, y - 0.8, -1), STEEL, bevel=0.03))
    parts.append(box((10, 3, 10), (14, H + 1.5, -1), WHITE, bevel=0.2))
    parts.append(cyl_y(0.3, 2, (14, H + 3.5, -1), STEEL, 8))
    # Arm pivots (the arms are the game's).
    for y in (30, 55, 72):
        acc.box((1.2, 1.6, 3.4), (10.2, y, -1), DARK)
    # Fuel tanks off to the side.
    for z in (-14, -8):
        parts += capsule_tank(2.2, 9, (-12, 5.5, z), mat("lox", 0xf4f4f0, 0.4, 0.2), "X", DARK, 3)
        acc.box((8, 1.4, 3), (-12, 3.7, z), STEEL)
    parts.append(tube((-7, 5.5, -11), (9.5, 5, -1), 0.3, STEEL))
    parts.append(acc.obj())
    pad = node("launch_pad", parts, angle=40)
    # The rocket (from its foot, which the game stands 4 m up): a white body with black bands and a
    # roll pattern, a crew cabin under the nose, fins, an engine skirt and bells.
    R = []
    acc = Acc("rocketbits")
    R.append(cyl_y(3.5, 58, (0, 29, 0), WHITE, 40))
    R.append(lathe([(3.5, 0), (3.3, 4), (2.6, 8), (1.4, 11), (0.001, 12.4)], WHITE, 40, "nose", axis="Y"))
    R[-1].location = g(0, 58, 0)
    for y in (12, 38):
        R.append(cyl_y(3.56, 1.2, (0, y, 0), BLACK, 40))
    for k in range(4):
        a = k / 4 * math.pi * 2
        acc.box((0.1, 6, 3.5), (math.cos(a) * 3.52, 24, math.sin(a) * 3.52), BLACK, (0, -a, 0))
    for k in range(5):
        a = k / 5 * math.pi * 2 + 0.3
        acc.box((0.8, 0.5, 0.1), (math.cos(a) * 3.53, 52, math.sin(a) * 3.53), WINDOW, (0, -a + math.pi / 2, 0))
    R.append(box((1.2, 1.8, 0.2), (0, 50, 3.5), STEEL, bevel=0.05))
    for k in range(4):
        fin = mat("fin", 0x15171b, 0.6, 0.3)
        a = k * math.pi / 2
        f = box((0.4, 8, 5), (0, 5, 5.5), fin, bevel=0.1)
        f.data.transform(Matrix.Rotation(-a, 4, "Z"))
        R.append(f)
    R.append(lathe([(3.5, 0), (3.0, -1.2), (2.6, -2.5)], DARK, 40, "skirt", axis="Y"))
    for k in range(5):
        a = k / 5 * math.pi * 2
        rr = 0 if k == 0 else 1.7
        bell = lathe([(0.5, 0), (0.7, -0.8), (1.0, -2.2)], STEEL, 20, "bell", axis="Y")
        bell.location = g(math.cos(a) * rr if k else 0, -1.0, math.sin(a) * rr if k else 0)
        R.append(bell)
    R.append(acc.obj())
    rocket = node("rocket", R, angle=40)
    bake_ao([pad], samples=32, distance=2.0, ground=False)
    bake_ao([rocket], samples=32, distance=1.0, ground=False)
    return [pad, rocket]


MAKERS = {
    "life": life, "greenhouse": greenhouse, "helium": helium, "solar": solar, "drill": drill, "observatory": observatory,
    "refinery": refinery, "habitat": habitat, "hauler": hauler, "lander": lander, "mass-driver": mass_driver,
    "dome-city": dome_city, "trade-port": trade_port, "launch": launch,
}
nodes = MAKERS[ID]()
export(os.path.join(OUT, f"base-{ID}.glb"), nodes)
