"""Your Mars colony's buildings (src/drive-app/mars-colony.js), modelled in Blender, two of them
round models from Sketchfab (credited in drive/public/rides/CREDITS-colony.md): each to the size and
place the code draws it at, so the walls the car hits stay where they were. One GLB per building,
colony-<id>.glb:

    SKETCHFAB_DIR=dir python scripts/blender/mars-colony.py OUT_DIR solar
    node scripts/pack-ride-art.mjs --textures OUT_DIR/colony-solar.glb

The Sketchfab ones (hq: "Habitat Lander Pod", depot: "Classic Shipping Container") are read from
SKETCHFAB_DIR/<uid>/model.glb (scripts/fetch-colony-models.mjs gets them).

Top nodes are what mars-colony.js's dress() puts in: a body where the code's fixed meshes were, and
parts for the groups the game moves (a solar row that tilts, the drill's bit, the lander's dish,
the digger and its arms). What glows on a timer (the smelter's door, the reactor's core, the lander's lamp, the
smoke) stays the code's.

Ids: hq, solar, drill, smelter, depot, digger, reactor, chapter 2's habitat, electrolyser,
greenhouse, chapter 3's lab, silo, methane, hauler, and chapter 5's spaceport, terraformer.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import apply_mods, bake_ao as _bake_ao, box, cylinder, export, g, lathe, mat, node, reset, tube
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

OUT, ID = sys.argv[-2], sys.argv[-1]
SKETCHFAB = os.environ.get("SKETCHFAB_DIR", "")
reset()
random.seed(17)

STEEL = mat("steel", 0xb9bec6, 0.42, 0.65)
DARK = mat("dark", 0x30343c, 0.6, 0.3)
BLACK = mat("black", 0x15171b, 0.7, 0.2)
WHITE = mat("white", 0xeceae6, 0.5, 0.15)
PANEL = mat("panel", 0xd5d8dc, 0.55, 0.15)
ORANGE = mat("orange", 0xe8741e, 0.55, 0.2)
YELLOW = mat("yellow", 0xf2c230, 0.5, 0.1)
FOIL = mat("foil", 0xd8a838, 0.3, 0.8)
RUST = mat("rust", 0x8a5a3c, 0.9, 0.2)
CORRUGATED = mat("corrugated", 0x9c6a48, 0.7, 0.45)
CONCRETE = mat("concrete", 0x6e6259, 0.95)
PAD = mat("pad", 0x5d544d, 0.95)
CELLS = mat("cells", 0x1b2f6e, 0.18, 0.7, emit=0x050a1c, strength=1)
ICE = mat("ice", 0xdff3ff, 0.2, 0.1, emit=0x4a8ab0, strength=0.35)
WATER = mat("water", 0x5ec8ff, 0.2, 0.1, emit=0x1e78b0, strength=0.6)
WINDOW = mat("window", 0x9ff3ff, 0.2, emit=0x6fd8ff, strength=1.2)
LIT = mat("lit", 0xffd98a, 0.4, emit=0xffc860, strength=1.4)
HAZARD = mat("hazard", 0xffd23f, 0.5, 0.1)
RADIATOR = mat("radiator", 0x3c4048, 0.4, 0.7)


def bake_ao(nodes, **kw):
    kw.setdefault("floor", 0.55)
    kw.setdefault("samples", 48)
    _bake_ao(nodes, **kw)


class Acc:
    """Lots of small pieces built into one mesh with bmesh (game frame)."""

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
        res = bmesh.ops.create_cone(self.bm, cap_ends=cap, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=h, matrix=self._m(at, (1, 1, 1), rot) @ Matrix.Rotation(-math.pi / 2, 4, "X") @ Matrix.Rotation(math.pi / 2, 4, "X"))
        self._put(res["verts"], material)

    def rod(self, a, b, r, material, segs=8):
        """A round rod from a to b (game points)."""
        a, b = Vector(a), Vector(b)
        d = b - a
        ga, gb = g(*a), g(*b)
        gd = gb - ga
        q = Vector((0, 0, 1)).rotation_difference(gd.normalized())
        m = Matrix.Translation((ga + gb) / 2) @ q.to_matrix().to_4x4()
        res = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=d.length, matrix=m)
        self._put(res["verts"], material)

    def obj(self):
        me = bpy.data.meshes.new(self.name)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        for m in self.mats:
            me.materials.append(m)
        return o


def cyl_y(r, h, at, material, verts=24, r2=None, name="cyl", cap=True):
    return cylinder(r, h, at, material, axis="Y", verts=verts, r2=r2, name=name, cap=cap)


def cyl_x(r, length, at, material, verts=24, name="cyl"):
    return cylinder(r, length, at, material, axis="X", verts=verts, name=name)


def cyl_z(r, length, at, material, verts=24, name="cyl"):
    return cylinder(r, length, at, material, axis="Z", verts=verts, name=name)


def pad(acc, size=12.4):
    """The cell's concrete pad: a slab with a kerb, seams, and hazard corners."""
    acc.box((size, 0.3, size), (0, 0.1, 0), CONCRETE)
    for s in (-1, 1):
        acc.box((size, 0.12, 0.25), (0, 0.3, s * (size / 2 - 0.12)), PAD)
        acc.box((0.25, 0.12, size), (s * (size / 2 - 0.12), 0.3, 0), PAD)
    for k in range(1, 4):
        t = -size / 2 + k * size / 4
        acc.box((0.05, 0.02, size - 0.6), (t, 0.26, 0), PAD)
        acc.box((size - 0.6, 0.02, 0.05), (0, 0.26, t), PAD)
    for sx in (-1, 1):
        for sz in (-1, 1):
            for k in range(3):
                acc.box((0.9, 0.03, 0.18), (sx * (size / 2 - 0.9) , 0.27, sz * (size / 2 - 0.5 - k * 0.35)), HAZARD if k % 2 == 0 else BLACK)


def capsule(r, length, at, material, axis="Y", segs=28):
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
    o = lathe(prof, material, segs, "tank", axis="Y" if axis == "Y" else "X")
    if axis == "Z":
        o.data.transform(Matrix.Rotation(-math.pi / 2, 4, "Z"))
    o.data.transform(Matrix.Translation(g(x, y, z)))
    return o


def lattice_tower(acc, base, top, w0, w1, bays, r, material):
    """A tapering square lattice from a base (y) to a top, round x, z."""
    (bx, by, bz), (tx, ty, tz) = base, top
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    pts = []
    for i in range(bays + 1):
        t = i / bays
        w = (w0 + (w1 - w0) * t) / 2
        cx, cy, cz = bx + (tx - bx) * t, by + (ty - by) * t, bz + (tz - bz) * t
        pts.append([(cx + sx * w, cy, cz + sz * w) for sx, sz in corners])
    for k in range(4):
        acc.rod(pts[0][k], pts[-1][k], r * 1.5, material)
    for i in range(bays):
        for k in range(4):
            a0, a1 = pts[i][k], pts[i][(k + 1) % 4]
            b0, b1 = pts[i + 1][k], pts[i + 1][(k + 1) % 4]
            acc.rod(a0, a1, r, material)
            acc.rod(a0, b1, r, material) if i % 2 == 0 else acc.rod(a1, b0, r, material)


def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    objs = [o for o in bpy.data.objects if o not in before]
    bpy.ops.object.select_all(action="DESELECT")
    return objs


def meshes_of(objs):
    """The imported meshes made real (parents' transforms applied) and unparented."""
    out = []
    for o in objs:
        if o.type != "MESH":
            continue
        w = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = w
        out.append(o)
    for o in objs:
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in out:
        o.select_set(True)
    bpy.context.view_layer.objects.active = out[0]
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return out


def fit(objs, size=None, scale=None, at=(0, 0, 0), turn=0.0):
    """Imported meshes scaled (to `size` on their longest side across, or by `scale`), turned by
    `turn` about up, stood on y=0 and centred on `at` (game frame)."""
    mn = Vector((1e9,) * 3)
    mx = Vector((-1e9,) * 3)
    for o in objs:
        for v in o.data.vertices:
            mn = Vector(map(min, mn, v.co))
            mx = Vector(map(max, mx, v.co))
    span = max(mx.x - mn.x, mx.y - mn.y)
    s = scale if scale else size / span
    centre = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    m = Matrix.Translation(g(*at)) @ Matrix.Rotation(-turn, 4, "Z") @ Matrix.Scale(s, 4) @ Matrix.Translation(-centre)
    for o in objs:
        o.data.transform(m)
    return s


def sketchfab(uid):
    path = os.path.join(SKETCHFAB, uid, "model.glb")
    if not os.path.exists(path):
        raise SystemExit(f"Missing {path}: run scripts/fetch-colony-models.mjs first (SKETCHFAB_DIR)")
    return path


# --- the buildings ---

def solar():
    acc = Acc("solar_base")
    pad(acc)
    # Posts under each row's torque tube, a cable tray between the rows, and an inverter cabinet.
    for z in (-3, 3):
        for x in (-4.5, -1.5, 1.5, 4.5):
            acc.box((0.22, 1.9, 0.22), (x, 1.2, z), STEEL)
            acc.box((0.6, 0.12, 0.6), (x, 0.32, z), DARK)
    acc.box((11, 0.18, 0.5), (0, 0.4, 0), DARK)
    acc.box((1.4, 1.5, 0.8), (5.4, 1.05, 0), mat("cabinet", 0xd8dadc, 0.55, 0.2))
    acc.box((1.0, 0.15, 0.04), (5.4, 1.5, -0.42), mat("greenled", 0x5dff7a, 0.4, emit=0x3fff60, strength=1.2))
    for k in range(5):
        acc.box((0.04, 1.0, 0.3), (4.85 + k * 0.25, 1.05, 0.41), DARK)
    base = node("solar_base", [acc.obj()], angle=30)
    # One row (the game tilts it about x at its middle): 11 x 4.2 of cells in a frame, a torque tube.
    row = Acc("solar_row")
    row.box((11, 0.1, 4.2), (0, 0, 0), CELLS)
    for x in (-5.5, 5.5):
        row.box((0.1, 0.16, 4.26), (x, 0.02, 0), STEEL)
    for z in (-2.1, 2.1):
        row.box((11.1, 0.16, 0.1), (0, 0.02, z), STEEL)
    for i in range(1, 22):
        row.box((0.025, 0.11, 4.15), (-5.5 + i * 0.5, 0.005, 0), PANEL)
    for i in range(1, 6):
        row.box((10.95, 0.11, 0.025), (0, 0.005, -2.1 + i * 0.7), PANEL)
    row.rod((-5.6, -0.2, 0), (5.6, -0.2, 0), 0.12, STEEL, 12)
    for x in (-4.5, -1.5, 1.5, 4.5):
        row.box((0.12, 0.12, 3.6), (x, -0.12, 0), STEEL)
    rows = node("solar_row", [row.obj()], angle=30)
    bake_ao([base], ground_size=30)
    bake_ao([rows], ground=False)
    return [base, rows]


def drill():
    acc = Acc("drill")
    pad(acc)
    # The frosty bore, a derrick over it, a work deck, a water tank with a pump and pipes.
    acc.cyl(3.0, 0.12, (-2, 0.33, 0), ICE, 28)
    acc.cyl(1.2, 0.5, (-2, 0.45, 0), DARK, 20)
    lattice_tower(acc, (-2, 0.3, 0), (-2, 10.5, 0), 4.2, 1.2, 7, 0.09, ORANGE)
    acc.box((4.6, 0.15, 4.6), (-2, 3.2, 0), DARK)
    for s in (-1, 1):
        acc.box((4.6, 0.8, 0.06), (-2, 3.7, s * 2.3), HAZARD)
        acc.box((0.06, 0.8, 4.6), (-2 + s * 2.3, 3.7, 0), HAZARD)
    acc.box((1.8, 1.3, 1.8), (-2, 10.0, 0), DARK)
    acc.box((0.5, 0.8, 0.5), (-2, 11.0, 0), mat("redlamp", 0xff3a3a, 0.4, emit=0xff2020, strength=1.5))
    # Motor and gearbox on the deck.
    acc.box((1.3, 1.0, 1.0), (-0.3, 3.8, 1.2), YELLOW)
    acc.cyl(0.35, 1.2, (-0.3, 3.8, 0.4), STEEL, 12, rot=(math.pi / 2, 0, 0))
    acc.rod((-0.3, 3.3, -1.5), (-0.3, 0.3, -2.4), 0.08, STEEL)
    # Pump, pipes up and over to the tank.
    acc.box((1.2, 1.0, 1.2), (1.6, 0.8, -1.8), mat("pump", 0x3a7ac8, 0.5, 0.3))
    acc.rod((-0.8, 0.6, 0), (1.6, 0.6, -1.4), 0.18, STEEL)
    acc.rod((1.6, 1.3, -1.8), (1.6, 6.0, -1.8), 0.16, STEEL)
    acc.rod((1.6, 6.0, -1.8), (4.0, 6.0, -1.2), 0.16, STEEL)
    for k in range(3):
        acc.box((0.5, 0.08, 0.5), (4 + math.cos(k * 2.1) * 1.8, 0.33, math.sin(k * 2.1) * 1.8), DARK)
    parts = [acc.obj()]
    tank = capsule(2.1, 5.6, (4, 3.3, 0.3), WHITE)
    parts.append(tank)
    for y in (1.6, 3.3, 5.0):
        parts.append(cyl_y(2.16, 0.22, (4, y, 0.3), STEEL, 32))
    # A water gauge: a blue window up its side.
    parts.append(box((0.5, 3.2, 0.1), (4, 3.3, -1.86), WATER))
    legs = Acc("legs")
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        legs.rod((4 + math.cos(a) * 1.4, 0.3, 0.3 + math.sin(a) * 1.4), (4 + math.cos(a) * 1.9, 1.5, 0.3 + math.sin(a) * 1.9), 0.12, STEEL)
    parts.append(legs.obj())
    body = node("drill_body", parts, angle=30)
    # The bit (turned by the game about its own axis, from its foot at the bore).
    bit = Acc("drill_bit")
    bit.cyl(0.25, 9.0, (0, 4.5, 0), STEEL, 12)
    steps = 40
    for i in range(steps):
        a = i / steps * math.pi * 2 * 5
        y = 0.6 + i * 0.12
        bit.box((1.4, 0.08, 0.35), (math.cos(a) * 0.55, y, math.sin(a) * 0.55), DARK, (0, -a, 0.25))
    bit.cyl(0.6, 0.8, (0, 8.6, 0), YELLOW, 16)
    bits = node("drill_bit", [bit.obj()], angle=30)
    bake_ao([body], ground_size=30)
    bake_ao([bits], ground=False)
    return [body, bits]


def smelter():
    acc = Acc("smelter")
    pad(acc)
    # The hall: corrugated walls on a frame, a roof with a ridge, columns at the corners.
    W, H, D = 10.0, 6.0, 8.0
    zc = 0.5
    acc.box((W, H, D), (0, 0.3 + H / 2, zc), CORRUGATED)
    for i in range(int(W / 0.5) + 1):
        x = -W / 2 + i * 0.5
        for s in (-1, 1):
            acc.box((0.12, H - 0.2, 0.08), (x, 0.3 + H / 2, zc + s * (D / 2 + 0.03)), CORRUGATED)
    for i in range(int(D / 0.5) + 1):
        z = zc - D / 2 + i * 0.5
        for s in (-1, 1):
            acc.box((0.08, H - 0.2, 0.12), (s * (W / 2 + 0.03), 0.3 + H / 2, z), CORRUGATED)
    for sx in (-1, 1):
        for sz in (-1, 1):
            acc.box((0.45, H + 0.3, 0.45), (sx * (W / 2 + 0.1), 0.3 + H / 2, zc + sz * (D / 2 + 0.1)), DARK)
    acc.box((W + 0.6, 0.35, D + 0.6), (0, 0.3 + H + 0.15, zc), DARK)
    for i in range(5):
        x = -W / 2 + 1 + i * 2
        acc.box((0.3, 0.6, D + 0.6), (x, 0.3 + H + 0.5, zc), STEEL)
    # The door frame (the game's glowing door goes in it), hazard stripes over it.
    front = zc - D / 2
    acc.box((3.2, 3.0, 0.05), (0, 2.0, front - 0.02), BLACK)
    for sx in (-1, 1):
        acc.box((0.4, 3.6, 0.35), (sx * 1.8, 2.1, front - 0.17), DARK)
    acc.box((4.0, 0.45, 0.35), (0, 3.72, front - 0.17), DARK)
    for k in range(8):
        acc.box((0.5, 0.4, 0.05), (-1.75 + k * 0.5, 4.2, zc - D / 2 - 0.3), HAZARD if k % 2 == 0 else BLACK, (0, 0, 0.6))
    # Windows lit along the side, vents on the roof.
    for k in range(4):
        acc.box((1.2, 0.6, 0.06), (W / 2 + 0.08, 4.6, zc - 2.7 + k * 1.8), LIT, (0, math.pi / 2, 0))
    for x in (-3, 0):
        acc.cyl(0.6, 0.8, (x, 0.3 + H + 1.0, zc + 1.5), STEEL, 14)
        acc.cyl(0.8, 0.12, (x, 0.3 + H + 1.45, zc + 1.5), DARK, 14)
    # The stack, with bands and a ladder.
    acc.cyl(1.1, 0.6, (3, 0.3 + H + 0.6, 2.5), DARK, 20)
    acc.cyl(0.95, 9.0, (3, 9.5, 2.5), RUST, 20, r2=0.85)
    for y in (7.5, 10.0, 12.5):
        acc.cyl(1.0, 0.25, (3, y, 2.5), ORANGE, 20)
    for y in range(int(7.0 * 2), int(13.6 * 2)):
        acc.box((0.6, 0.05, 0.05), (3, y / 2, 2.5 + 1.05), STEEL)
    acc.rod((2.7, 7.0, 3.55), (2.7, 13.8, 3.55), 0.04, STEEL, 6)
    acc.rod((3.3, 7.0, 3.55), (3.3, 13.8, 3.55), 0.04, STEEL, 6)
    # The ore hopper on its legs, a conveyor up to it from the ground, and two gas tanks.
    acc.cyl(2.2, 3.0, (-3.5, 8.0, -1.0), STEEL, 4, r2=0.8, rot=(0, math.pi / 4, 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            acc.rod((-3.5 + sx * 1.2, 6.5, -1.0 + sz * 1.2), (-3.5 + sx * 1.2, 9.6, -1.0 + sz * 1.2), 0.1, DARK)
    acc.box((1.2, 0.3, 8.0), (-6.0, 4.4, -1.0), DARK, (0.95, 0, 0))
    for k in range(12):
        acc.box((1.0, 0.08, 0.15), (-6.0, 1.4 + k * 0.52, -4.0 + k * 0.6), ORANGE, (0.95, 0, 0))
    parts = [acc.obj()]
    for z in (-2.5, -0.6):
        parts.append(capsule(0.7, 3.2, (-5.6, 1.0, z), WHITE, axis="X"))
    body = node("smelter", parts, angle=30)
    bake_ao([body], ground_size=34, distance=0.8)
    return [body]


def depot():
    """Five shipping containers (Sketchfab), stacked as the code stacks its boxes."""
    objs = meshes_of(import_glb(sketchfab("772f4be391a245f699c54e6cf157c58d")))
    fit(objs, size=5.4)
    # (17k triangles each, most in the ribs: a fifth of that looks the same at a building's size.)
    for o in objs:
        m = o.modifiers.new("dec", "DECIMATE")
        m.ratio = 0.2
        apply_mods(o)
    acc = Acc("depot_pad")
    pad(acc)
    parts = [acc.obj()]
    for x, y, z, turn in [(-2.8, 0, -2.6, 0), (2.8, 0, -2.6, 0), (-2.8, 0, 2.6, 0), (2.8, 0, 2.6, 0), (0, 1, 0, 1)]:
        for o in objs:
            c = o.copy()
            c.data = o.data.copy()
            bpy.context.scene.collection.objects.link(c)
            c.data.transform(Matrix.Translation(g(x, 0.3 + y * 2.6, z)) @ Matrix.Rotation(-(math.pi / 2 if turn else 0), 4, "Z"))
            parts.append(c)
    for o in objs:
        bpy.data.objects.remove(o)
    return [node("depot", parts, angle=30)]


def hq():
    """The lander: the Sketchfab pod on Blender legs and a deck, a ramp to the south, an antenna."""
    objs = meshes_of(import_glb(sketchfab("9a55af34f7654097bd72f0642d83ccce")))
    keep = [o for o in objs if not o.name.startswith("Ladder")]
    for o in objs:
        if o.name.startswith("Ladder"):
            bpy.data.objects.remove(o)
    # The pod is 16 m across: to 11.4, standing on a deck 2.6 m up.
    fit(keep, size=11.4, at=(0, 2.6, 0))
    acc = Acc("hq_base")
    acc.box((26, 0.35, 26), (0, 0.17, 0), PAD)
    for k in range(1, 6):
        t = -13 + k * 26 / 6
        acc.box((0.06, 0.04, 25.6), (t, 0.36, 0), CONCRETE)
        acc.box((25.6, 0.04, 0.06), (0, 0.36, t), CONCRETE)
    acc.cyl(6.4, 0.5, (0, 2.4, 0), DARK, 32)
    acc.cyl(6.6, 0.2, (0, 2.7, 0), FOIL, 32)
    for k in range(4):
        a = (k + 0.5) * math.pi / 2
        c, s = math.cos(a), math.sin(a)
        acc.rod((c * 5, 2.4, s * 5), (c * 9, 0.6, s * 9), 0.32, STEEL, 12)
        acc.rod((c * 6, 2.0, s * 6), (c * 8.4, 0.9, s * 8.4), 0.14, STEEL, 8)
        acc.rod((c * 4.2, 2.2, s * 4.2), (c * 6, 1.2, s * 6), 0.2, DARK, 8)
        acc.cyl(1.1, 0.35, (c * 9, 0.5, s * 9), STEEL, 16, r2=1.3)
        acc.cyl(0.5, 1.6, (c * 9, 1.3, s * 9), DARK, 12)
    # Engine bells under the deck.
    for k in range(4):
        a = k * math.pi / 2
        acc.cyl(0.6, 1.0, (math.cos(a) * 2.2, 1.6, math.sin(a) * 2.2), BLACK, 16, r2=0.3)
    # The ramp down to the south (-z), with rails.
    acc.box((3.2, 0.22, 7.4), (0, 1.5, -9.2), STEEL, (-0.33, 0, 0))
    for sx in (-1, 1):
        acc.rod((sx * 1.6, 3.4, -6.2), (sx * 1.6, 1.4, -12.2), 0.06, HAZARD, 6)
        acc.rod((sx * 1.6, 2.6, -5.6), (sx * 1.6, 3.4, -6.2), 0.06, HAZARD, 6)
    for k in range(10):
        acc.box((3.0, 0.04, 0.12), (0, 1.62 + 0.0, -6.2 - k * 0.7 + 0.0), BLACK, (-0.33, 0, 0))
    # Tanks and boxes round the deck, a solar wing folded on top.
    for k in range(3):
        a = k / 3 * math.pi * 2 + 0.6
        acc.box((1.4, 1.1, 1.0), (math.cos(a) * 7.2, 3.0, math.sin(a) * 7.2), mat("hqbox", 0xd0d2d6, 0.5, 0.2), (0, -a, 0))
    # The antenna mast and dish (the game turns the dish).
    mast = Acc("hq_mast")
    mast.rod((0, 9.2, 0), (0, 15, 0), 0.12, STEEL)
    mast.box((0.8, 0.3, 0.8), (0, 9.3, 0), DARK)
    mast_o = mast.obj()
    dish = lathe([(0.001, 0.0), (0.6, 0.06), (1.2, 0.25), (1.7, 0.55)], WHITE, 32, "dish", axis="Y")
    feed = Acc("feed")
    for k in range(3):
        a = k / 3 * math.pi * 2
        feed.rod((math.cos(a) * 1.5, 0.5, math.sin(a) * 1.5), (0, 1.3, 0), 0.03, STEEL, 6)
    feed.cyl(0.12, 0.3, (0, 1.35, 0), DARK, 8)
    dish_o = node("hq_dish", [dish, feed.obj()], angle=50)
    dish_o.data.transform(Matrix.Rotation(math.pi * 0.75, 4, "X"))
    body = node("hq_body", [acc.obj(), mast_o], angle=30)
    bake_ao([body], ground=False, distance=0.8)
    bake_ao([dish_o], ground=False)
    # (The pod keeps its own textures and UVs: a node of its own, not joined to the rest.)
    pod = node("hq_pod", keep, angle=30)
    return [body, pod, dish_o]


def digger():
    """The regolith digger: a rover with a bucket drum on an arm at each end, as the drum diggers
    built for the Moon and Mars are; the game turns the rover a little and swings the arms."""
    acc = Acc("digger_base")
    pad(acc)
    base = node("digger_base", [acc.obj()], angle=30)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=2.6)
    for v in bm.verts:
        v.co.z = max(v.co.z, 0) * 0.6
        v.co.x *= 1 + random.uniform(-0.12, 0.12)
        v.co.y *= 1 + random.uniform(-0.12, 0.12)
    me = bpy.data.meshes.new("heap")
    bm.to_mesh(me)
    heap = bpy.data.objects.new("heap", me)
    bpy.context.scene.collection.objects.link(heap)
    me.materials.append(RUST)
    heap.data.transform(Matrix.Translation(g(3.6, 0.3, 3.6)))
    heap["soft"] = True
    base = node("digger_base", [base, heap], angle=60)
    # The rover (its frame: the pad's top, y 0.3, is 0): a body on four wheels, a mast and camera.
    r = Acc("rover")
    r.box((3.0, 1.1, 4.0), (0, 1.55, 0), WHITE)
    r.box((3.1, 0.25, 4.1), (0, 2.2, 0), ORANGE)
    r.box((2.6, 0.08, 3.4), (0, 2.36, 0.1), CELLS)
    for sx in (-1, 1):
        r.box((0.1, 0.7, 3.2), (sx * 1.52, 1.5, 0), DARK)
        for sz in (-1, 1):
            r.cyl(0.75, 0.6, (sx * 1.95, 0.75, sz * 1.45), BLACK, 20, rot=(0, 0, math.pi / 2))
            r.cyl(0.42, 0.64, (sx * 1.95, 0.75, sz * 1.45), STEEL, 12, rot=(0, 0, math.pi / 2))
            for k in range(10):
                a = k / 10 * math.pi * 2
                r.box((0.62, 0.12, 0.1), (sx * 1.95, 0.75 + math.sin(a) * 0.75, sz * 1.45 + math.cos(a) * 0.75), DARK, (a, 0, 0))
            r.rod((sx * 1.5, 1.4, sz * 1.45), (sx * 1.95, 0.75, sz * 1.45), 0.1, STEEL)
    r.rod((1.0, 2.3, 1.4), (1.0, 3.6, 1.4), 0.07, STEEL, 8)
    r.box((0.6, 0.35, 0.3), (1.0, 3.75, 1.4), DARK)
    r.box((0.4, 0.2, 0.05), (1.0, 3.75, 1.24), WINDOW)
    for sz in (-1, 1):
        r.box((0.8, 0.6, 0.4), (0, 1.6, sz * 2.15), DARK)
    rover = node("digger", [r.obj()], angle=30)
    bake_ao([rover], ground_size=20)
    # An arm (from its hinge at the rover's end, reaching out along -z) and its drum: a slotted
    # cylinder with scoops.
    a = Acc("arm")
    for sx in (-1, 1):
        a.box((0.22, 0.35, 2.4), (sx * 1.1, -0.3, -1.1), ORANGE, (-0.25, 0, 0))
    a.cyl(0.2, 2.4, (0, 0, 0), STEEL, 12, rot=(0, 0, math.pi / 2))
    dz, dy = -2.2, -0.9
    a.cyl(0.75, 2.0, (0, dy, dz), mat("drum", 0xcfd3d8, 0.45, 0.5), 24, rot=(0, 0, math.pi / 2))
    for k in range(8):
        t = k / 8 * math.pi * 2
        a.box((1.9, 0.12, 0.3), (0, dy + math.sin(t) * 0.76, dz + math.cos(t) * 0.76), BLACK, (t, 0, 0))
    for sx in (-1, 1):
        a.cyl(0.8, 0.08, (sx * 1.02, dy, dz), DARK, 24, rot=(0, 0, math.pi / 2))
    arm = node("digger_arm", [a.obj()], angle=30)
    bake_ao([arm], ground=False)
    return [base, rover, arm]


def reactor():
    acc = Acc("reactor")
    pad(acc)
    # A compact fission plant: the core vessel in a shield cask, a radiator umbrella of fins, and
    # a fence of hazard posts.
    acc.cyl(3.4, 0.4, (0, 0.5, 0), DARK, 32)
    for k in range(10):
        a = k / 10 * math.pi * 2
        acc.box((0.35, 1.2, 0.35), (math.cos(a) * 5.4, 0.9, math.sin(a) * 5.4), HAZARD if k % 2 == 0 else BLACK)
    for k in range(8):
        a = k / 8 * math.pi * 2
        acc.box((0.12, 4.2, 0.4), (math.cos(a) * 3.35, 2.8, math.sin(a) * 3.35), STEEL, (0, -a, 0))
    parts = [acc.obj()]
    parts.append(cyl_y(3.2, 4.6, (0, 2.8, 0), WHITE, 40, r2=3.0))
    parts.append(cyl_y(3.26, 0.5, (0, 4.0, 0), HAZARD, 40))
    parts.append(lathe([(3.0, 0), (2.8, 1.2), (2.1, 2.2), (1.0, 2.8), (0.001, 2.95)], WHITE, 40, "cap", axis="Y"))
    parts[-1].data.transform(Matrix.Translation(g(0, 5.1, 0)))
    # The radiator fins, fanning out on struts.
    fins = Acc("fins")
    for k in range(12):
        a = k / 12 * math.pi * 2
        c, s = math.cos(a), math.sin(a)
        fins.box((3.6, 3.4, 0.08), (c * 4.9, 4.1, s * 4.9), RADIATOR, (0, -a, 0))
        fins.box((3.7, 0.08, 0.14), (c * 4.9, 5.85, s * 4.9), STEEL, (0, -a, 0))
        fins.rod((c * 3.1, 5.2, s * 3.1), (c * 6.6, 5.8, s * 6.6), 0.06, STEEL, 6)
        fins.rod((c * 3.1, 2.4, s * 3.1), (c * 6.6, 2.4, s * 6.6), 0.06, STEEL, 6)
    parts.append(fins.obj())
    # Pipes to a heat exchanger box, and the trefoil sign on it.
    ex = Acc("exchanger")
    ex.box((2.2, 1.8, 1.6), (0, 1.2, -5.2), mat("exch", 0xc8ccd2, 0.5, 0.3))
    ex.box((0.9, 0.9, 0.05), (0, 1.4, -6.03), HAZARD)
    for k in range(3):
        a = k / 3 * math.pi * 2 + math.pi / 2
        ex.box((0.18, 0.3, 0.06), (math.cos(a) * 0.22, 1.4 + math.sin(a) * 0.22, -6.06), BLACK, (0, 0, a))
    ex.rod((-0.5, 1.8, -4.4), (-0.5, 2.2, -3.1), 0.14, STEEL)
    ex.rod((0.5, 1.8, -4.4), (0.5, 2.2, -3.1), 0.14, STEEL)
    parts.append(ex.obj())
    body = node("reactor", parts, angle=30)
    bake_ao([body], ground_size=30, distance=0.8)
    return [body]


BLUE = mat("blue", 0x2f7fd8, 0.4, 0.35)
REGOLITH = mat("regolith", 0x9a5c3a, 1.0)
GLASSFRAME = mat("glassframe", 0xdfe3e8, 0.35, 0.6)
SOIL = mat("soil", 0x3a2a20, 1.0)


def habitat():
    """Chapter 2's habitat: a ribbed white dome bedded in a regolith berm, lit windows round it,
    an airlock tunnel to the south (-z), a mast. The beacon on the mast stays the code's."""
    acc = Acc("habitat_pad")
    pad(acc)
    # Ribs over the dome (8 meridians) and a base ring with bolts.
    for k in range(8):
        a = k / 8 * math.pi * 2
        pts = []
        for i in range(9):
            e = i / 8 * math.pi / 2 * 0.97
            pts.append((math.cos(a) * 5.04 * math.cos(e), 0.3 + 4.04 * math.sin(e), math.sin(a) * 5.04 * math.cos(e)))
        for i in range(8):
            acc.rod(pts[i], pts[i + 1], 0.07, GLASSFRAME, 6)
    for k in range(16):
        a = k / 16 * math.pi * 2
        acc.box((0.22, 0.22, 0.22), (math.cos(a) * 5.08, 1.35, math.sin(a) * 5.08), STEEL)
    # Lit windows, set on the dome's skin, leaning back with it.
    e = 0.5
    for k in range(10):
        a = (k + 0.5) / 10 * math.pi * 2
        r = 5.0 * math.cos(e) + 0.03
        acc.box((1.1, 0.6, 0.06), (math.cos(a) * r, 0.3 + 4.0 * math.sin(e), math.sin(a) * r), LIT, (e * 0.9, math.pi / 2 - a, 0))
        acc.box((1.25, 0.08, 0.08), (math.cos(a) * (r + 0.02), 0.3 + 4.0 * math.sin(e) + 0.34, math.sin(a) * (r + 0.02)), STEEL, (e * 0.9, math.pi / 2 - a, 0))
    # The airlock: a tunnel, its door, hazard frame, a step.
    acc.box((1.8, 2.2, 0.25), (0, 1.4, -7.25), DARK)
    acc.box((1.2, 1.7, 0.06), (0, 1.25, -7.39), mat("door", 0x5a6270, 0.5, 0.4))
    acc.box((2.0, 0.18, 0.3), (0, 2.6, -7.3), HAZARD)
    acc.box((2.4, 0.3, 1.0), (0, 0.4, -7.9), PAD)
    for z in (-4.6, -5.6, -6.6):
        acc.cyl(1.38, 0.18, (0, 1.5, z), STEEL, 16, rot=(math.pi / 2, 0, 0))
    # A mast with a dish.
    acc.rod((2, 3.6, 1), (2, 6.3, 1), 0.08, STEEL)
    acc.cyl(0.5, 0.08, (2, 5.6, 1.4), WHITE, 14, rot=(1.2, 0, 0))
    parts = [acc.obj()]
    dome = lathe([(5.0 * math.cos(i / 16 * math.pi / 2), 0.3 + 4.0 * math.sin(i / 16 * math.pi / 2)) for i in range(16)] + [(0.001, 4.3)], WHITE, 40, "dome", axis="Y")
    parts.append(dome)
    parts.append(cyl_y(5.05, 1.2, (0, 0.9, 0), PANEL, 40))
    berm = lathe([(6.2, 0.25), (5.7, 0.9), (5.2, 1.35), (5.02, 1.4)], REGOLITH, 40, "berm", axis="Y")
    parts.append(berm)
    parts.append(cyl_z(1.3, 3.2, (0, 1.5, -5.6), WHITE, 20))
    body = node("habitat", parts, angle=30)
    bake_ao([body], ground_size=30, distance=0.8)
    return [body]


def electrolyser():
    """Chapter 2's oxygen plant: two tall oxygen tanks with blue bands and ladders, an electrolysis
    unit with louvres and a blue roof, pipes, a vent stack. The puff and the glowing panels on the
    unit's front stay the code's."""
    acc = Acc("electrolyser_pad")
    pad(acc)
    for x in (-3.2, 0):
        acc.cyl(1.55, 0.3, (x, 0.45, 2.4), DARK, 20)
        for y in (1.6, 3.2, 4.8):
            acc.cyl(1.44, 0.06, (x, y + 0.25, 2.4), STEEL, 20)
        # A ladder up each tank's side.
        for dx in (-0.25, 0.25):
            acc.rod((x + dx, 0.5, 2.4 - 1.5), (x + dx, 7.0, 2.4 - 1.5), 0.03, STEEL, 6)
        for k in range(12):
            acc.rod((x - 0.25, 0.8 + k * 0.5, 0.9), (x + 0.25, 0.8 + k * 0.5, 0.9), 0.025, STEEL, 6)
        acc.box((0.4, 0.6, 0.06), (x, 3.0, 0.95), BLUE)
    # Pipes from the tanks into the unit, with flanges.
    for x in (-3.2, 0):
        acc.rod((x, 1.4, 1.0), (x, 1.4, 0.2), 0.16, STEEL)
        acc.rod((x, 1.4, 0.2), (1.0, 1.4, 0.2), 0.16, STEEL)
        acc.cyl(0.26, 0.12, (x, 1.4, 0.6), DARK, 12, rot=(math.pi / 2, 0, 0))
    acc.rod((1.0, 1.4, 0.2), (1.0, 1.4, -0.4), 0.16, STEEL)
    # Louvres on the unit's sides and a railing on its roof.
    for k in range(6):
        acc.box((0.05, 0.12, 2.6), (5.02, 1.0 + k * 0.3, -2.2), DARK)
        acc.box((0.05, 0.12, 2.6), (-0.22, 1.0 + k * 0.3, -2.2), DARK)
    for x in (0.0, 1.6, 3.2, 4.8):
        acc.rod((x, 3.55, -4.0), (x, 4.4, -4.0), 0.035, YELLOW, 6)
        acc.rod((x, 3.55, -0.4), (x, 4.4, -0.4), 0.035, YELLOW, 6)
    acc.rod((0.0, 4.4, -4.0), (4.8, 4.4, -4.0), 0.035, YELLOW, 6)
    acc.rod((0.0, 4.4, -0.4), (4.8, 4.4, -0.4), 0.035, YELLOW, 6)
    # The vent stack.
    acc.cyl(0.32, 2.9, (4.4, 4.9, -1.0), DARK, 14)
    acc.cyl(0.42, 0.25, (4.4, 6.3, -1.0), STEEL, 14)
    # A water feed from the ground with a valve wheel.
    acc.rod((-4.8, 0.5, -3.5), (-0.4, 0.5, -3.5), 0.14, mat("pipeblue", 0x4a8ab0, 0.4, 0.5))
    acc.cyl(0.35, 0.06, (-2.2, 0.95, -3.5), YELLOW, 14)
    acc.rod((-2.2, 0.5, -3.5), (-2.2, 0.95, -3.5), 0.05, STEEL, 6)
    parts = [acc.obj()]
    for x in (-3.2, 0):
        parts.append(capsule(1.4, 7.6, (x, 3.85, 2.4), WHITE))
        parts.append(cyl_y(1.43, 0.5, (x, 5.0, 2.4), BLUE, 28))
    parts.append(box((5.2, 3.0, 3.6), (2.4, 1.8, -2.2), PANEL, name="unit"))
    parts.append(box((5.3, 0.3, 3.7), (2.4, 3.4, -2.2), BLUE, name="roof"))
    body = node("electrolyser", parts, angle=30)
    bake_ao([body], ground_size=30, distance=0.8)
    return [body]


def greenhouse():
    """Chapter 2's greenhouse: two arched tunnels' frames (the glass, the plants and the grow lights
    stay the code's), planter beds, airlock doors at the south ends, a pump and pipes."""
    acc = Acc("greenhouse")
    pad(acc)
    for x in (-3, 3):
        # Arch ribs along the tunnel, a ridge and sills.
        for k in range(11):
            z = -5.5 + k * 1.1
            prev = None
            for i in range(13):
                a = i / 12 * math.pi
                pt = (x + math.cos(a) * 2.63, 0.3 + math.sin(a) * 2.63, z)
                if prev:
                    acc.rod(prev, pt, 0.06, GLASSFRAME, 6)
                prev = pt
        for a in (0.0, math.pi / 4, math.pi / 2, 3 * math.pi / 4, math.pi):
            acc.rod((x + math.cos(a) * 2.63, 0.3 + math.sin(a) * 2.63, -5.5), (x + math.cos(a) * 2.63, 0.3 + math.sin(a) * 2.63, 5.5), 0.05, GLASSFRAME, 6)
        acc.box((5.6, 0.3, 11.2), (x, 0.4, 0), DARK)
        # Planter beds the code's leaves sit in.
        for dx in (-1.2, 0, 1.2):
            acc.box((0.95, 0.45, 10.2), (x + dx, 0.5, 0), SOIL)
            acc.box((1.0, 0.08, 10.3), (x + dx, 0.75, 0), STEEL)
        # The airlock door at the south end.
        acc.box((1.6, 2.1, 0.5), (x, 1.35, -5.8), WHITE)
        acc.box((1.0, 1.7, 0.06), (x, 1.2, -6.07), mat("door", 0x5a6270, 0.5, 0.4))
        acc.box((1.7, 0.15, 0.55), (x, 2.45, -5.8), HAZARD)
    # A pump between the tunnels, and pipes along them.
    acc.box((1.1, 1.0, 1.4), (0, 0.8, -4.6), mat("pump", 0x3a9a5a, 0.5, 0.3))
    acc.cyl(0.35, 0.8, (0, 1.4, -4.6), STEEL, 12)
    for x in (-0.55, 0.55):
        acc.rod((x * 1.0, 0.5, -4.6), (x * 1.0, 0.5, 5.4), 0.08, mat("pipeblue", 0x4a8ab0, 0.4, 0.5))
    body = node("greenhouse", [acc.obj()], angle=30)
    bake_ao([body], ground_size=30, distance=0.8)
    return [body]


def lab():
    """Chapter 3's research lab: a long white block with a glass front (the glass stays the code's),
    vents and an antenna on the roof, a pressure door at the west end; and its dish, which turns."""
    acc = Acc("lab")
    pad(acc)
    acc.box((9.0, 3.6, 6.0), (0, 2.1, 0.8), WHITE)
    acc.box((9.1, 0.35, 6.1), (0, 4.05, 0.8), ORANGE)
    for x in (-4.2, 4.2):
        acc.box((0.4, 3.7, 6.2), (x, 2.1, 0.8), PANEL)
    acc.box((7.2, 1.8, 0.12), (0, 2.4, -2.22), DARK)
    for x in (-2.4, 0, 2.4):
        acc.box((0.14, 1.9, 0.2), (x, 2.4, -2.28), STEEL)
    acc.box((1.4, 2.4, 0.8), (-5.0, 1.5, 0.8), WHITE)
    acc.box((1.0, 2.0, 0.06), (-5.71, 1.4, 0.8), mat("door", 0x5a6270, 0.5, 0.4), (0, math.pi / 2, 0))
    acc.box((1.5, 0.15, 0.9), (-5.0, 2.75, 0.8), HAZARD)
    for x in (-2.8, -1.2):
        acc.box((1.0, 0.6, 1.0), (x, 4.5, 2.2), STEEL)
        acc.box((0.8, 0.08, 0.8), (x, 4.82, 2.2), BLACK)
    acc.rod((-3.6, 4.2, -0.6), (-3.6, 7.2, -0.6), 0.06, STEEL, 6)
    acc.box((0.6, 0.15, 0.15), (-3.6, 6.8, -0.6), STEEL)
    body = node("lab", [acc.obj()], angle=30)
    bake_ao([body], ground_size=24)
    d = Acc("dish")
    d.rod((0, 0, 0), (0, 1.6, 0), 0.15, STEEL, 10)
    d.box((0.6, 0.4, 0.6), (0, 0.2, 0), DARK)
    # The bowl: a shallow cone tipped toward the sky, a feed on three struts over it.
    tilt = math.pi * 0.25
    at = (0, 1.9, 0)
    d.cyl(1.6, 0.45, at, mat("dishwhite", 0xf2f2f2, 0.4, 0.3), 28, r2=0.25, rot=(tilt + math.pi, 0, 0))
    up = (0, math.cos(tilt), -math.sin(tilt))
    feed = tuple(a + u * 1.1 for a, u in zip(at, up))
    for k in range(3):
        a = k / 3 * math.pi * 2
        side = (math.cos(a) * 1.2, math.sin(a) * 1.2 * math.sin(tilt), math.sin(a) * 1.2 * math.cos(tilt))
        d.rod(tuple(p + q for p, q in zip(at, side)), feed, 0.04, STEEL, 6)
    d.box((0.25, 0.25, 0.25), feed, DARK)
    dish = node("lab_dish", [d.obj()], angle=30)
    bake_ao([dish], ground=False)
    return [body, dish]


def silo():
    """Chapter 3's big silo: three tall tanks with orange bands, ladders, a catwalk over them and
    pipes down to a pump."""
    acc = Acc("silo")
    pad(acc)
    for x, z in ((-2.8, -1.6), (2.8, -1.6), (0, 3)):
        acc.cyl(2.3, 9, (x, 4.8, z), WHITE, 28)
        acc.cyl(2.33, 0.6, (x, 7.0, z), ORANGE, 28)
        acc.cyl(2.33, 0.25, (x, 2.0, z), STEEL, 28)
        acc.cyl(2.3, 1.0, (x, 9.8, z), WHITE, 28, r2=0.8)
        acc.cyl(0.5, 0.4, (x, 10.4, z), STEEL, 12)
        for k in range(6):
            a = k / 6 * math.pi * 2
            acc.box((0.3, 0.6, 0.3), (x + math.cos(a) * 2.1, 0.6, z + math.sin(a) * 2.1), DARK)
        # A ladder up its south side.
        for sx in (-0.3, 0.3):
            acc.rod((x + sx, 0.4, z - 2.4), (x + sx, 9.6, z - 2.4), 0.04, STEEL, 6)
        for k in range(18):
            acc.rod((x - 0.3, 0.8 + k * 0.5, z - 2.4), (x + 0.3, 0.8 + k * 0.5, z - 2.4), 0.03, STEEL, 4)
    for a, b in (((-2.8, 10.6, -1.6), (2.8, 10.6, -1.6)), ((0, 10.6, -1.6), (0, 10.6, 3))):
        acc.rod(a, b, 0.2, STEEL, 8)
        mid = tuple((p + q) / 2 for p, q in zip(a, b))
        length = math.dist(a, b)
        acc.box((length if a[2] == b[2] else 0.9, 0.1, 0.9 if a[2] == b[2] else length), (mid[0], 10.85, mid[2]), mat("grating", 0x6a6e76, 0.6, 0.5))
    acc.box((1.4, 1.2, 1.4), (4.6, 0.9, 3.8), mat("pump", 0x3a9a5a, 0.5, 0.3))
    acc.rod((2.8, 1.0, -1.6), (4.6, 1.0, 3.8), 0.15, DARK)
    acc.rod((0, 1.0, 3.0), (4.6, 1.0, 3.8), 0.15, DARK)
    body = node("silo", [acc.obj()], angle=30)
    bake_ao([body], ground_size=26)
    return [body]


def methane():
    """Chapter 3's methane plant: a ribbed Sabatier column, two round fuel tanks on legs, pipes and a
    flare stack (its flame stays the code's)."""
    acc = Acc("methane")
    pad(acc)
    acc.cyl(1.2, 6, (-3, 3.3, 1.5), STEEL, 20)
    acc.cyl(1.25, 0.6, (-3, 6.6, 1.5), DARK, 20, r2=0.5)
    for i in range(5):
        acc.cyl(1.42, 0.25, (-3, 1.2 + i * 1.1, 1.5), DARK, 20)
    for x, z in ((1.6, -2), (1.6, 2.6)):
        bm = acc.bm
        res = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=2.1, matrix=Matrix.Translation(g(x, 3.0, z)))
        acc._put(res["verts"], WHITE)
        acc.cyl(2.12, 0.3, (x, 3.0, z), ORANGE, 24)
        for k in range(4):
            a = k / 4 * math.pi * 2 + math.pi / 4
            acc.rod((x + math.cos(a) * 1.6, 0.3, z + math.sin(a) * 1.6), (x + math.cos(a) * 1.3, 2.0, z + math.sin(a) * 1.3), 0.12, STEEL)
    acc.rod((-3, 4.0, 1.5), (1.6, 3.0, -2), 0.15, STEEL)
    acc.rod((-3, 2.0, 1.5), (1.6, 3.0, 2.6), 0.15, STEEL)
    acc.rod((1.6, 1.0, -2), (4.6, 1.0, -4.4), 0.12, DARK)
    acc.rod((4.6, 0.3, -4.4), (4.6, 8.0, -4.4), 0.22, DARK, 10)
    acc.cyl(0.32, 0.3, (4.6, 8.0, -4.4), STEEL, 10)
    for k in range(3):
        a = k / 3 * math.pi * 2
        acc.rod((4.6, 6.5, -4.4), (4.6 + math.cos(a) * 2.2, 0.3, -4.4 + math.sin(a) * 2.2), 0.05, STEEL, 4)
    acc.box((1.6, 1.4, 1.2), (-0.6, 1.0, -3.8), mat("control", 0x5a6270, 0.5, 0.4))
    acc.box((0.8, 0.4, 0.05), (-0.6, 1.3, -4.42), WINDOW)
    body = node("methane", [acc.obj()], angle=30)
    bake_ao([body], ground_size=24)
    return [body]


def hauler():
    """Chapter 3's auto-hauler: a robot dump truck with no cab windows (a sensor mast instead), its
    bed full of ore, on a charging pad with a charger post. The truck is a part the game rocks back
    and forth; its amber lamp stays the code's."""
    acc = Acc("hauler_pad")
    pad(acc)
    acc.box((4.6, 0.12, 9.4), (0, 0.36, 0), mat("charge", 0x3a6a4a, 0.8, 0.2))
    for z in (-4.5, 4.5):
        acc.box((4.6, 0.14, 0.3), (0, 0.38, z), HAZARD)
    acc.box((0.8, 2.6, 0.8), (3.6, 1.6, -3.6), DARK)
    acc.box((0.5, 0.5, 0.08), (3.6, 2.4, -4.02), mat("chargelit", 0x5dff7a, 0.4, emit=0x5dff7a, strength=1.5))
    acc.rod((3.6, 2.2, -3.6), (1.6, 1.6, -2.4), 0.06, BLACK, 6)
    pad_node = node("hauler_pad", [acc.obj()], angle=30)
    bake_ao([pad_node], ground_size=20)
    t = Acc("truck")
    t.box((3.0, 1.0, 7.0), (0, 1.4, 0), DARK)
    t.box((2.8, 1.6, 1.8), (0, 2.6, -2.4), WHITE)
    t.box((2.9, 0.2, 1.9), (0, 3.45, -2.4), ORANGE)
    t.box((2.4, 0.4, 0.05), (0, 2.9, -3.32), BLACK)
    for sx in (-0.8, 0.8):
        t.box((0.4, 0.25, 0.06), (sx, 2.2, -3.32), WINDOW)
    # The bed, a tipping tray with ore heaped in it.
    t.box((3.2, 0.2, 4.4), (0, 2.0, 1.1), ORANGE)
    for sx in (-1, 1):
        t.box((0.15, 1.2, 4.4), (sx * 1.55, 2.6, 1.1), ORANGE)
    t.box((3.2, 1.2, 0.15), (0, 2.6, 3.25), ORANGE)
    t.box((3.2, 1.6, 0.15), (0, 2.8, -1.05), ORANGE)
    for k in range(14):
        t.box((0.55, 0.45, 0.55), (random.uniform(-1.1, 1.1), 3.1 + random.uniform(0, 0.3), random.uniform(-0.6, 2.8)), RUST, (random.uniform(0, 3), random.uniform(0, 3), 0))
    for sx in (-1.7, 1.7):
        for z in (-2.4, 0.4, 2.6):
            t.cyl(0.75, 0.6, (sx, 0.75, z), BLACK, 20, rot=(0, 0, math.pi / 2))
            t.cyl(0.4, 0.64, (sx, 0.75, z), STEEL, 12, rot=(0, 0, math.pi / 2))
    t.rod((0.9, 3.5, -2.4), (0.9, 4.4, -2.4), 0.05, STEEL, 6)
    t.box((0.5, 0.3, 0.3), (0.9, 4.5, -2.4), DARK)
    truck = node("hauler", [t.obj()], angle=30)
    bake_ao([truck], ground_size=16)
    return [pad_node, truck]


def spaceport():
    """Chapter 5's spaceport: a round launch mount with a flame trench, a lattice service tower with
    arms, fuel tanks and lights; and the rocket the game launches."""
    acc = Acc("spaceport")
    pad(acc)
    acc.cyl(5.4, 0.8, (0, 0.6, 0), CONCRETE, 40, r2=5.6)
    acc.cyl(2.0, 0.1, (0, 1.05, 0), BLACK, 24)
    acc.box((2.4, 0.2, 5.0), (0, 1.0, 3.8), BLACK)
    for k in range(8):
        a = k / 8 * math.pi * 2
        acc.box((0.6, 0.8, 0.6), (math.cos(a) * 1.9, 1.4, math.sin(a) * 1.9), STEEL)
    lattice_tower(acc, (4.4, 1.0, 0), (4.4, 21.0, 0), 1.6, 1.2, 10, 0.07, ORANGE)
    for y in (6, 12, 16):
        acc.rod((4.4, y, 0), (1.4, y, 0), 0.14, STEEL)
        acc.box((0.4, 0.6, 0.8), (1.3, y, 0), DARK)
    acc.box((1.2, 0.3, 1.2), (4.4, 21.2, 0), DARK)
    acc.box((0.3, 0.3, 0.3), (4.4, 21.6, 0), mat("beacon", 0xff3030, 0.4, emit=0xff3030, strength=2))
    for x, z in ((-4.4, -3.6), (-4.4, 3.6)):
        acc.cyl(0.9, 3.4, (x, 2.0, z), WHITE, 16)
        acc.cyl(0.92, 0.3, (x, 2.6, z), ORANGE, 16)
    for k in range(4):
        a = k / 4 * math.pi * 2 + math.pi / 4
        acc.rod((math.cos(a) * 5.8, 0.3, math.sin(a) * 5.8), (math.cos(a) * 5.8, 3.2, math.sin(a) * 5.8), 0.08, STEEL, 6)
        acc.box((0.4, 0.3, 0.4), (math.cos(a) * 5.8, 3.3, math.sin(a) * 5.8), LIT)
    body = node("spaceport", [acc.obj()], angle=30)
    bake_ao([body], ground_size=26)
    # The rocket (its frame's 0 the mount's top): body, nose, bands, four fins and engine bells.
    r = Acc("rocket")
    r.cyl(1.2, 12, (0, 6, 0), WHITE, 28)
    r.cyl(1.2, 3.4, (0, 13.7, 0), WHITE, 28, r2=0.05)
    r.cyl(1.22, 0.8, (0, 9.5, 0), ORANGE, 28)
    r.cyl(1.22, 0.3, (0, 2.0, 0), BLACK, 28)
    for k in range(6):
        a = k / 6 * math.pi * 2
        r.box((0.3, 0.5, 0.05), (math.cos(a) * 1.21, 11.2, math.sin(a) * 1.21), WINDOW, (0, -a + math.pi / 2, 0))
    for k in range(4):
        a = k / 4 * math.pi * 2
        r.box((0.12, 2.4, 1.6), (math.cos(a) * 1.4, 1.4, math.sin(a) * 1.4), DARK, (0, -a, 0))
    for k in range(3):
        a = k / 3 * math.pi * 2
        r.cyl(0.3, 0.7, (math.cos(a) * 0.55, -0.3, math.sin(a) * 0.55), STEEL, 12, r2=0.5)
    rocket = node("rocket", [r.obj()], angle=30)
    bake_ao([rocket], ground=False)
    return [body, rocket]


def terraformer():
    """Chapter 5's terraformer: a factory hall making greenhouse gas, a tall tapering stack with a
    green band, intake fans on the roof and pipes (its plume stays the code's)."""
    acc = Acc("terraformer")
    pad(acc)
    acc.box((8.0, 4.0, 7.0), (0, 2.3, 1.0), STEEL)
    acc.box((8.1, 0.3, 7.1), (0, 4.45, 1.0), DARK)
    for x in (-3.6, 3.6):
        acc.box((0.3, 4.1, 7.2), (x, 2.3, 1.0), PANEL)
    acc.cyl(2.2, 16, (-2, 8.3, -2), WHITE, 28, r2=1.6)
    acc.cyl(1.65, 0.8, (-2, 13.0, -2), mat("green", 0x3fae4a, 0.5, 0.2), 28)
    acc.cyl(1.7, 0.4, (-2, 16.2, -2), DARK, 28)
    for k in range(8):
        a = k / 8 * math.pi * 2
        acc.box((0.2, 15, 0.2), (-2 + math.cos(a) * 1.95, 8.3, -2 + math.sin(a) * 1.95), STEEL, (0, -a, 0.03))
    for x in (1.2, 3.0):
        for z in (0.0, 2.6):
            acc.cyl(0.8, 0.4, (x, 4.8, z), DARK, 16)
            acc.cyl(0.65, 0.1, (x, 5.02, z), BLACK, 16)
            for k in range(4):
                a = k / 4 * math.pi
                acc.box((1.2, 0.04, 0.2), (x, 5.06, z), STEEL, (0, a, 0))
    for y in (1.2, 2.4):
        acc.rod((3.9, y, -1.0), (6.0, y, -4.8), 0.18, mat("pipeblue", 0x4a8ab0, 0.4, 0.5))
    acc.box((1.2, 1.2, 1.2), (6.0, 0.9, -4.8), WHITE)
    body = node("terraformer", [acc.obj()], angle=30)
    bake_ao([body], ground_size=26)
    return [body]


MAKERS = {"hq": hq, "solar": solar, "drill": drill, "smelter": smelter, "depot": depot, "digger": digger, "reactor": reactor, "habitat": habitat, "electrolyser": electrolyser, "greenhouse": greenhouse,
          "lab": lab, "silo": silo, "methane": methane, "hauler": hauler, "spaceport": spaceport, "terraformer": terraformer}
nodes = MAKERS[ID]()
export(os.path.join(OUT, f"colony-{ID}.glb"), nodes)
