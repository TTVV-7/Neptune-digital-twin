"""World Drive's live planes (src/drive-app/planes.js), modelled in Blender: one model of each kind
the game sorts aircraft into (feeds-rules.js's planeKind), at that kind's usual size (its SIZES),
nose along +z, up +y, the left wing +x, as planes.js has them. Lofted fuselages that taper into a
nose and a raised tailcone, swept wings with an airfoil's thickness and winglets, round nacelles
on pylons, a swept fin, windows and a cheatline cut into the skin, cockpit glass; the props'
blades, the helicopter's rotors and skids.

    python scripts/blender/planes.py OUT_DIR
    node scripts/pack-ride-art.mjs OUT_DIR/planes.glb

Nodes: light, small, regional, jet, heavy, jumbo, jumbo-hump (a 747), jumbo-double (an A380),
heli. Each node's extras carry its size (length, span) and its lights' places (m): planes.js
stretches a node to each aircraft's real length and span and paints it in the airline's colours
by its materials' names: hull, belly, fin, stripe, engines (the livery's), grey, dark, glass.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bake_ao, g, link, mat, reset, shoot, studio, tris
import bpy
import bmesh

OUT = sys.argv[-1]
reset()

SIZES = {"heli": (13, 11), "jumbo": (70, 65), "heavy": (64, 62), "light": (8.5, 11), "small": (27, 26), "regional": (30, 24), "jet": (38, 35)}

# The livery's slots, by material: planes.js colours each one (these colours are only for previews).
M = {
    "hull": mat("hull", 0xf4f5f7, 0.4, 0.15),
    "belly": mat("belly", 0xc9ccd1, 0.4, 0.15),
    "fin": mat("fin", 0x0a2a5e, 0.4, 0.15),
    "stripe": mat("stripe", 0xc8102e, 0.4, 0.15),
    "engines": mat("engines", 0xc9ccd1, 0.35, 0.3),
    "grey": mat("grey", 0xc3c7cd, 0.45, 0.3),
    "dark": mat("dark", 0x2a2d31, 0.6, 0.2),
    "glass": mat("glass", 0x16202c, 0.1, 0.3),
}
SLOT = {name: i for i, name in enumerate(M)}


class Mesh:
    """One kind's mesh, built in bmesh: every part's faces carry their slot's material."""

    def __init__(self, name):
        self.bm = bmesh.new()
        self.name = name

    def face(self, verts, slot):
        try:
            f = self.bm.faces.new(verts)
        except ValueError:
            return None
        f.material_index = SLOT[slot]
        f.smooth = True
        return f

    def loft(self, rings, slot, cap_start=True, cap_end=True, painter=None):
        """Rings of game points (each the same count, going round) joined into a skin; capped by a
        fan to its middle at each end. painter( i, j, centre ) may give a face its own slot."""
        vs = [[self.bm.verts.new(g(*p)) for p in ring] for ring in rings]
        n = len(rings[0])
        for i in range(len(vs) - 1):
            for j in range(n):
                a, b = vs[i][j], vs[i][(j + 1) % n]
                c, d = vs[i + 1][(j + 1) % n], vs[i + 1][j]
                centre = [sum(p[k] for p in (rings[i][j], rings[i][(j + 1) % n], rings[i + 1][j])) / 3 for k in range(3)]
                self.face((a, b, c, d), painter(i, j, centre) if painter else slot)
        for ring, pts, flip in ((vs[0], rings[0], True), (vs[-1], rings[-1], False)):
            if (flip and not cap_start) or (not flip and not cap_end):
                continue
            mid = [sum(p[k] for p in pts) / n for k in range(3)]
            m = self.bm.verts.new(g(*mid))
            for j in range(n):
                a, b = ring[j], ring[(j + 1) % n]
                self.face((m, b, a) if flip else (m, a, b), slot)

    def object(self, extras):
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        for m in M.values():
            me.materials.append(m)
        o = link(bpy.data.objects.new(self.name, me))
        for k, v in extras.items():
            o[k] = v
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(50))
        for mod in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)
        o.select_set(False)
        return o


def ellipse(cx, cy, z, rx, ry, n=24, top=None):
    """A ring round ( cx, cy ) at z: rx across, ry up (top: ry above the middle, if not ry)."""
    out = []
    for j in range(n):
        a = 2 * math.pi * j / n
        s, c = math.sin(a), math.cos(a)
        out.append((cx + rx * s, cy + (top if top is not None and c > 0 else ry) * c, z))
    return out


def fuselage(m, L, r, tall=1.0, nose=0.11, tail=0.3, tail_lift=0.55, droop=0.15, rings=44, windows=(0.34, -0.3), cockpit=True, hump=None, slots=True):
    """A fuselage L long (nose at +L/2) and r round (tall times as high): the nose an ogive over
    `nose` of the length, drooping a little; the tail tapering over `tail` of it up to a tailcone
    `tail_lift` r over the middle. Windows (faces) from z windows[0] L to windows[1] L, and a
    cheatline under them; the belly below. hump: ( from, to, height ) of a 747's upper deck."""
    sections = []
    for i in range(rings + 1):
        t = i / rings  # 0 nose .. 1 tail
        z = L / 2 - t * L
        if t < nose:
            u = t / nose
            k = math.sqrt(max(0.0, 1 - (1 - u) ** 2.2))
            yc = -droop * r * (1 - u) ** 1.5
        elif t > 1 - tail:
            u = (t - (1 - tail)) / tail
            k = 1 - 0.85 * (u ** 1.35)
            yc = tail_lift * r * (u ** 1.6)
        else:
            k, yc = 1.0, 0.0
        rx = max(0.004, r * k)
        ry = max(0.004, r * k * tall)
        top = None
        if hump:
            a, b, h = hump
            zf = z / L
            if b < zf < a:
                v = (a - zf) / (a - b)  # 0 at the front of the hump .. 1 at its back
                rise = math.sin(min(1, v / 0.18) * math.pi / 2) if v < 0.18 else (1 - ((v - 0.18) / 0.82) ** 3)
                top = ry + h * r * rise
        sections.append(ellipse(0, yc, z, rx, ry, 32, top))

    def paint(i, j, c):
        if not slots:
            return "hull"
        x, y, z = c
        t = i / rings
        sect = sections[i]
        yc = (sect[0][1] + sect[16][1]) / 2
        rr = abs(sect[8][0]) + 1e-6
        rel = (y - yc) / rr
        if cockpit and nose * 0.6 < t < nose * 0.98 and 0.22 < rel < 0.5 and abs(x) > rr * 0.1:
            return "glass"
        if windows and windows[1] * L < z < windows[0] * L and j in (6, 25):
            return "glass"
        if (hump or tall > 1.1) and windows and windows[1] * L < z < windows[0] * L and j in (3, 28) and (not hump or hump[1] * L + 0.02 * L < z < hump[0] * L - 0.04 * L):
            return "glass"
        if windows and windows[1] * L - 0.04 * L < z < windows[0] * L + 0.03 * L and j in (7, 24):
            return "stripe"
        if rel < -0.35:
            return "belly"
        return "hull"

    m.loft(sections, "hull", painter=paint)
    return sections


def airfoil(chord, thick, n=10):
    """An airfoil's outline: ( along, up ) from the leading edge (0) to the trailing edge (chord),
    round over the top and back under."""
    top, bottom = [], []
    for i in range(n + 1):
        x = (1 - math.cos(math.pi * i / n)) / 2
        t = 5 * thick * (0.2969 * math.sqrt(x) - 0.126 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4)
        top.append((x * chord, t * chord + 0.02 * chord * math.sin(math.pi * x)))
        bottom.append((x * chord, -t * chord * 0.7 + 0.02 * chord * math.sin(math.pi * x)))
    return top + bottom[::-1][1:-1]


def wing(m, root, tip, slot="grey", mirror=True, vertical=False, extra=None):
    """A lofted wing between airfoil sections: root and tip ( x, y, z of the leading edge, chord,
    thickness ); extra: more sections out past the tip (a winglet). Chords run toward -z (back).
    vertical: a fin, its span up (x of the section is its height)."""
    sects = [root, tip] + (extra or [])
    for side in ((1, -1) if mirror else (1,)):
        rings = []
        for (x, y, z, chord, thick) in sects:
            pts = airfoil(chord, thick)
            if vertical:
                rings.append([(up, y + x, z - a) for a, up in pts])
            else:
                rings.append([(side * x, y + up, z - a) for a, up in pts])
        if side < 0:
            rings = [r[::-1] for r in rings]
        m.loft(rings, slot)


def nacelle(m, x, y, z, r, length, slot="engines", fan=True, pylon=None):
    """A turbofan's nacelle along z, its intake at z: a lip, a fat cowl, a nozzle and a cone."""
    prof = [(r * 0.86, 0), (r, -0.06 * length), (r * 1.02, -0.3 * length), (r * 0.92, -0.75 * length), (r * 0.7, -length)]
    rings = [ellipse(x, y, z + dz, rr, rr, 20) for rr, dz in prof]
    m.loft(rings, slot, cap_start=False, cap_end=False)
    # The intake's inside, dark, and the fan's face; the exhaust's cone.
    inner = [ellipse(x, y, z - 0.02 * length, r * 0.86, r * 0.86, 20), ellipse(x, y, z - 0.12 * length, r * 0.8, r * 0.8, 20)]
    m.loft([prof_ring[::-1] for prof_ring in inner], "dark", cap_start=False, cap_end=True)
    cone = [ellipse(x, y, z - length + 0.02, r * 0.45, r * 0.45, 16), ellipse(x, y, z - length - 0.35 * r, r * 0.2, r * 0.2, 16), ellipse(x, y, z - length - 0.6 * r, 0.02, 0.02, 16)]
    m.loft(cone, "grey", cap_start=True, cap_end=True)
    # Closing the lip to the intake.
    m.loft([ellipse(x, y, z, r * 0.86, r * 0.86, 20), ellipse(x, y, z - 0.02 * length, r * 0.86, r * 0.86, 20)], slot, cap_start=False, cap_end=False)
    if pylon:
        top, chord = pylon  # the wing's underside's height, the pylon's length
        px = x
        rings = [[(px + 0.08 * r, y + r * 0.7, z - 0.25 * length), (px + 0.08 * r, top + 0.1, z - 0.25 * length - chord * 0.1), (px + 0.08 * r, top + 0.1, z - 0.25 * length - chord), (px + 0.08 * r, y + r * 0.7, z - 0.9 * length)],
                 [(px - 0.08 * r, y + r * 0.7, z - 0.25 * length), (px - 0.08 * r, top + 0.1, z - 0.25 * length - chord * 0.1), (px - 0.08 * r, top + 0.1, z - 0.25 * length - chord), (px - 0.08 * r, y + r * 0.7, z - 0.9 * length)]]
        m.loft(rings, "grey")


def blades(m, x, y, z, radius, count, chord, slot="dark", axis="z", spin=0.0, pitch=0.35):
    """A propeller's (or a rotor's) blades: thin, twisted a little, round a hub at ( x, y, z );
    axis the way the shaft points (z: forward; y: up; x: sideways)."""
    for k in range(count):
        a = spin + 2 * math.pi * k / count
        rings = []
        for s in (0.08, 1.0):
            rr = radius * s
            c = chord * (1.0 if s < 0.5 else 0.7)
            th = c * 0.12
            # In the blade's own frame: out along u, chord along v (twisted by pitch), thin along w.
            pts = [(-c / 2, -th), (c / 2, -th), (c / 2, th), (-c / 2, th)]
            ring = []
            for v, w in pts:
                vv = v * math.cos(pitch) - w * math.sin(pitch)
                ww = v * math.sin(pitch) + w * math.cos(pitch)
                cu, su = math.cos(a), math.sin(a)
                if axis == "z":
                    ring.append((x + rr * cu - vv * su, y + rr * su + vv * cu, z + ww))
                elif axis == "y":
                    ring.append((x + rr * cu - vv * su, y + ww, z + rr * su + vv * cu))
                else:
                    ring.append((x + ww, y + rr * su + vv * cu, z + rr * cu - vv * su))
            rings.append(ring)
        m.loft(rings, slot)


def gear(m, x, y, z, r, w, leg_top):
    """A fixed wheel with a fairing and a leg up to leg_top."""
    tyre = [ellipse(x - w / 2, y, z, 0.001, 0.001, 16)]
    rings = []
    for dx in (-w / 2, w / 2):
        rings.append([(x + dx, y + r * math.cos(2 * math.pi * j / 16), z + r * math.sin(2 * math.pi * j / 16)) for j in range(16)])
    m.loft(rings, "dark")
    m.loft([[(x - 0.03, y + 0.05, z + 0.08), (x + 0.03, y + 0.05, z + 0.08), (x + 0.03, y + 0.05, z - 0.08), (x - 0.03, y + 0.05, z - 0.08)],
            [(x * 0.3 - 0.03, leg_top, z + 0.1), (x * 0.3 + 0.03, leg_top, z + 0.1), (x * 0.3 + 0.03, leg_top, z - 0.1), (x * 0.3 - 0.03, leg_top, z - 0.1)]], "grey")


def airliner(name, kind, L, S, r, tall=1.0, engines=(0.33,), hump=None, deck_windows=False):
    """A low-winged airliner: twin (or four) engines under swept wings, a swept fin and tailplane."""
    m = Mesh(name)
    fuselage(m, L, r, tall, hump=hump)
    half = S / 2
    wide = kind in ("heavy", "jumbo")
    croot = L * (0.2 if wide else 0.19)
    ctip = croot * 0.24
    sweep = math.radians(31 if wide else 26)
    wy = -r * 0.42 * tall
    wz = L * 0.06  # the root's leading edge
    tip_y = wy + (half - r) * math.tan(math.radians(6))
    tip_z = wz - (half - r) * math.tan(sweep)
    winglet = [(half + 0.1 * croot * 0.1, tip_y + 0.12 * L * 0.05, tip_z - ctip * 0.35, ctip * 0.65, 0.08),
               (half + 0.05, tip_y + L * 0.035, tip_z - ctip * 0.85, ctip * 0.35, 0.08)] if kind in ("jet", "heavy") else None
    wing(m, (r * 0.8, wy, wz, croot, 0.15), (half, tip_y, tip_z, ctip, 0.1), extra=winglet)
    # The wing-body fairing: a flattened bulge under the middle.
    m.loft([ellipse(0, wy - r * 0.05, wz + 0.02 * L - k * croot * 1.2 / 6, r * 0.92, r * 0.35 * (0.6 + 0.4 * math.sin(math.pi * k / 6)), 20) for k in range(7)], "belly")
    for e in engines:
        ex = half * e
        er = r * (0.48 if wide else 0.42) * (0.92 if len(engines) > 1 and e > 0.3 else 1)
        local_y = wy + (ex - r) * math.tan(math.radians(6))
        local_z = wz - (ex - r) * math.tan(sweep)
        for side in (1, -1):
            nacelle(m, side * ex, local_y - er * 1.15, local_z + er * 1.7, er, L * (0.11 if wide else 0.1), pylon=(local_y - 0.05, croot * 0.55))
    # The tailplane, swept and a little up.
    ht = S * 0.18
    hz = -L / 2 + L * 0.13
    hy = r * 0.25
    wing(m, (r * 0.25, hy, hz, L * 0.085, 0.1), (ht, hy + ht * 0.08, hz - ht * math.tan(math.radians(33)), L * 0.035, 0.09))
    # The fin.
    fin_tall = L * 0.165
    fz = -L / 2 + L * 0.2
    wing(m, (r * 0.45, 0, fz, L * 0.15, 0.11), (r * 0.45 + fin_tall, 0, fz - fin_tall * math.tan(math.radians(38)), L * 0.055, 0.09), slot="fin", mirror=False, vertical=True)
    lights = dict(left=[half, tip_y, tip_z - ctip * 0.5], right=[-half, tip_y, tip_z - ctip * 0.5], back=[0, r * 0.5, -L / 2 - 0.2],
                  top=[0, r * tall + (hump[2] * r if hump else 0), L * 0.1], low=[0, -r * tall, 0], nose=[0, -r * 0.5, L / 2 - L * 0.06])
    return m.object(dict(kind=kind, length=L, span=S, lights=json.dumps(lights)))


def regional(L, S):
    """A rear-engined regional jet (a CRJ, a Fokker): low wing, T-tail, engines on the tail."""
    m = Mesh("regional")
    r = L * 0.045
    fuselage(m, L, r, nose=0.1, tail=0.26, tail_lift=0.45)
    half = S / 2
    croot, ctip = L * 0.17, L * 0.05
    sweep = math.radians(25)
    wy, wz = -r * 0.45, L * 0.0
    tip_y = wy + (half - r) * math.tan(math.radians(5))
    tip_z = wz - (half - r) * math.tan(sweep)
    wing(m, (r * 0.8, wy, wz, croot, 0.14), (half, tip_y, tip_z, ctip, 0.1), extra=[(half + 0.05, tip_y + L * 0.04, tip_z - ctip * 0.6, ctip * 0.45, 0.08)])
    m.loft([ellipse(0, wy - r * 0.05, wz + 0.02 * L - k * croot * 1.15 / 6, r * 0.92, r * 0.32 * (0.6 + 0.4 * math.sin(math.pi * k / 6)), 20) for k in range(7)], "belly")
    er = r * 0.42
    ez = -L * 0.2
    for side in (1, -1):
        ex = side * (r + er * 1.25)
        nacelle(m, ex, r * 0.35, ez, er, L * 0.15)
        # The stub that holds it.
        m.loft([[(side * r * 0.7, r * 0.45 + d, ez - L * 0.04), (side * r * 0.7, r * 0.45 + d, ez - L * 0.1)] + [(ex - side * er * 0.8, r * 0.35 + d, ez - L * 0.1), (ex - side * er * 0.8, r * 0.35 + d, ez - L * 0.04)] for d in (-0.08, 0.08)], "grey")
    fin_tall = L * 0.2
    fz = -L / 2 + L * 0.21
    fin_top = r * 0.4 + fin_tall
    fin_back = fz - fin_tall * math.tan(math.radians(40))
    wing(m, (r * 0.4, 0, fz, L * 0.16, 0.11), (fin_top, 0, fin_back, L * 0.09, 0.1), slot="fin", mirror=False, vertical=True)
    ht = S * 0.17
    wing(m, (0.05, fin_top, fin_back + 0.01, L * 0.085, 0.09), (ht, fin_top + 0.1, fin_back - ht * math.tan(math.radians(30)), L * 0.035, 0.08), slot="fin")
    lights = dict(left=[half, tip_y, tip_z - ctip * 0.5], right=[-half, tip_y, tip_z - ctip * 0.5], back=[0, r * 0.4, -L / 2 - 0.2], top=[0, r, L * 0.1], low=[0, -r, 0], nose=[0, -r * 0.5, L / 2 - L * 0.06])
    return m.object(dict(kind="regional", length=L, span=S, lights=json.dumps(lights)))


def turboprop(L, S):
    """A high-winged twin turboprop (a Dash 8, an ATR): T-tail, engines on the wing, six blades."""
    m = Mesh("small")
    r = L * 0.05
    fuselage(m, L, r, nose=0.12, tail=0.3, tail_lift=0.5, droop=0.2)
    half = S / 2
    croot, ctip = L * 0.11, L * 0.055
    wy, wz = r * 0.92, L * 0.08
    tip_y = wy - 0.1
    wing(m, (0.01, wy, wz, croot, 0.16), (half, tip_y, wz - 0.03 * L, ctip, 0.13))
    # The fairing over the fuselage where the wing sits.
    m.loft([ellipse(0, wy - r * 0.25, wz + 0.01 * L - k * croot * 1.1 / 6, r * 0.55, r * 0.3 * (0.5 + 0.5 * math.sin(math.pi * k / 6)), 16) for k in range(7)], "hull")
    for side in (1, -1):
        ex = side * half * 0.31
        nr = r * 0.34
        prof = [(nr * 0.5, 0.15), (nr * 0.9, -0.05), (nr * 1.05, -0.12 * L), (nr * 0.95, -0.2 * L), (nr * 0.4, -0.27 * L)]
        rings = [ellipse(ex, wy - nr * 0.55, wz + 0.09 * L + dz, rr, rr * 1.2, 16) for rr, dz in prof]
        m.loft(rings, "engines")
        # The spinner and six blades.
        m.loft([ellipse(ex, wy - nr * 0.55, wz + 0.09 * L + 0.15 + dz, rr, rr, 12) for rr, dz in ((nr * 0.5, 0), (nr * 0.35, 0.25), (0.02, 0.45))], "grey")
        blades(m, ex, wy - nr * 0.55, wz + 0.09 * L + 0.2, L * 0.075, 6, 0.26, spin=0.3 * side)
    # Main gear pods under the nacelles are tucked away: none.
    fin_tall = L * 0.21
    fz = -L / 2 + L * 0.22
    fin_top = r * 0.5 + fin_tall
    fin_back = fz - fin_tall * math.tan(math.radians(34))
    wing(m, (r * 0.5, 0, fz, L * 0.17, 0.12), (fin_top, 0, fin_back, L * 0.1, 0.1), slot="fin", mirror=False, vertical=True)
    ht = S * 0.16
    wing(m, (0.05, fin_top, fin_back + 0.01, L * 0.08, 0.1), (ht, fin_top + 0.05, fin_back - ht * 0.12, L * 0.045, 0.09), slot="fin")
    lights = dict(left=[half, tip_y, wz - 0.03 * L - ctip * 0.5], right=[-half, tip_y, wz - 0.03 * L - ctip * 0.5], back=[0, r * 0.5, -L / 2 - 0.2], top=[0, r, 0], low=[0, -r, 0], nose=[0, -r * 0.5, L / 2 - L * 0.06])
    return m.object(dict(kind="small", length=L, span=S, lights=json.dumps(lights)))


def light_plane(L, S):
    """A high-winged single (a Cessna 172): a strutted wing, a prop on the nose, fixed gear."""
    m = Mesh("light")
    r = 0.6
    # The cabin: deeper than wide, flat-sided, the nose tapering to the cowl, the tail boom thin.
    sections = []
    for i in range(29):
        t = i / 28
        z = L / 2 - t * L
        if t < 0.14:
            u = t / 0.14
            rx, ry, yc = 0.32 + 0.18 * u, 0.32 + 0.22 * u, -0.05
        elif t < 0.48:
            u = (t - 0.14) / 0.34
            rx, ry, yc = 0.5 + 0.06 * math.sin(u * math.pi * 0.6), 0.55 + 0.15 * math.sin(min(1, u * 1.4) * math.pi / 2), 0.0 + 0.12 * math.sin(min(1, u * 1.4) * math.pi / 2)
        else:
            u = (t - 0.48) / 0.52
            rx = 0.53 * (1 - u) + 0.07 * u
            ry = 0.66 * (1 - u) + 0.12 * u
            yc = 0.1 + 0.25 * u
        sections.append(ellipse(0, yc, z, rx, ry, 20))

    def paint(i, j, c):
        t = i / 28
        x, y, z = c
        if 0.18 < t < 0.4 and y > 0.28 and j not in (0, 1, 19):
            return "glass"
        if 0.12 < t < 0.75 and j in (6, 14):
            return "stripe"
        if y < -0.25:
            return "belly"
        return "hull"

    m.loft(sections, "hull", painter=paint)
    half = S / 2
    wy = 0.78
    chord = 1.5
    wz = L / 2 - L * 0.3
    wing(m, (0.05, wy, wz, chord, 0.13), (half, wy + 0.12, wz - 0.05, chord * 0.8, 0.12))
    # The struts, from the cabin's foot up to the wing.
    for side in (1, -1):
        m.loft([[(side * 0.45, -0.3, wz - 0.4 + dz), (side * 0.45, -0.3 + 0.05, wz - 0.4 + dz)] + [(side * half * 0.48, wy - 0.05 + 0.05, wz - 0.4 + dz), (side * half * 0.48, wy - 0.05, wz - 0.4 + dz)] for dz in (0.06, -0.06)], "grey")
    # Prop and spinner.
    m.loft([ellipse(0, -0.05, L / 2 + dz, rr, rr, 12) for rr, dz in ((0.3, 0), (0.22, 0.2), (0.02, 0.35))], "fin")
    blades(m, 0, -0.05, L / 2 + 0.12, 0.95, 2, 0.13, spin=0.6)
    # The gear: two mains on spring legs and the nosewheel.
    for side in (1, -1):
        gear(m, side * 1.1, -0.95, wz - 0.6, 0.22, 0.14, -0.4)
    gear(m, 0.0, -0.95, L / 2 - 0.5, 0.17, 0.1, -0.3)
    # Tail: fin and tailplane.
    fz = -L / 2 + 1.25
    wing(m, (0.25, 0.25, fz, 1.2, 0.1), (1.6, 0.35, fz - 0.6, 0.6, 0.09), slot="fin", mirror=False, vertical=True)
    wing(m, (0.05, 0.38, -L / 2 + 0.9, 0.8, 0.1), (1.7, 0.38, -L / 2 + 0.75, 0.55, 0.09))
    lights = dict(left=[half, wy + 0.12, wz - 0.6], right=[-half, wy + 0.12, wz - 0.6], back=[0, 1.9, -L / 2 + 0.2], top=[0, 1.95, -L / 2 + 0.45], low=[0, -0.6, 0], nose=[0, 0.75, wz])
    return m.object(dict(kind="light", length=L, span=S, lights=json.dumps(lights)))


def heli(L, S):
    """A light twin helicopter (an H135): a rounded pod with a big glazed nose, a boom, a fin and its
    tail rotor, skids, a four-bladed rotor on its mast."""
    m = Mesh("heli")
    r = 1.15
    sections = []
    n = 22
    for i in range(n + 1):
        t = i / n
        z = 2.9 - t * 5.6
        if t < 0.5:
            u = t / 0.5
            k = math.sqrt(max(0.0, 1 - (1 - u) ** 2.4))
            rx, ry, yc = r * 0.95 * k, r * k, -0.05 * (1 - u)
        else:
            u = (t - 0.5) / 0.5
            rx = r * 0.95 * (1 - 0.55 * u ** 1.2)
            ry = r * (1 - 0.45 * u)
            yc = 0.25 * u
        sections.append(ellipse(0, yc, z, max(0.01, rx), max(0.01, ry), 22, top=max(0.01, ry * (1.08 if 0.25 < t < 0.85 else 1))))

    def paint(i, j, c):
        t = i / n
        x, y, z = c
        if 0.06 < t < 0.3 and y > -0.35 and abs(x) > 0.12:
            return "glass"
        if 0.36 <= t < 0.56 and 0.05 < y < 0.65 and abs(x) > 0.8:
            return "glass"
        if y < -0.6:
            return "belly"
        return "hull"

    m.loft(sections, "hull", painter=paint)
    # The tail boom, tapering, rising a little.
    m.loft([ellipse(0, 0.3 + 0.25 * t, -2.5 - t * L * 0.4, 0.32 - 0.16 * t, 0.36 - 0.18 * t, 14) for t in (0, 0.5, 1)], "hull")
    tz = -2.5 - L * 0.4
    # The engine cowl on top and the mast.
    m.loft([ellipse(0, r + 0.05, 0.9 - k * 0.5, 0.55 * math.sin(math.pi * (k + 0.5) / 7), 0.32 * math.sin(math.pi * (k + 0.5) / 7), 14) for k in range(7)], "hull")
    m.loft([ellipse(0, r + 0.3 + dy, -0.4, 0.12, 0.12, 10) for dy in (0, 0.55)], "dark")
    blades(m, 0, r + 0.85, -0.4, S / 2, 4, 0.32, axis="y", spin=0.4, pitch=0.12)
    m.loft([ellipse(0, r + 0.85 + dy, -0.4, rr, rr, 12) for rr, dy in ((0.25, -0.08), (0.25, 0.08), (0.05, 0.15))], "dark")
    # The fin (a Fenestron's shroud would be finer; a fin and a rotor read better from the ground).
    wing(m, (0.55, 0, tz + 0.5, 1.0, 0.14), (1.9, 0, tz - 0.25, 0.7, 0.12), slot="fin", mirror=False, vertical=True)
    wing(m, (0.1, 0.62, tz + 0.9, 0.55, 0.12), (1.0, 0.6, tz + 0.8, 0.4, 0.1), slot="fin")
    blades(m, 0.28, 1.25, tz + 0.15, 0.85, 2, 0.15, axis="x", spin=0.9, pitch=0.2)
    # The skids and their cross tubes.
    for side in (1, -1):
        x = side * 1.15
        rings = [ellipse(x, -1.55 + (0.25 if z > 1.6 else 0) * min(1, (z - 1.6) / 0.6) if z > 1.6 else -1.55, z, 0.06, 0.06, 8) for z in (-1.9, -1, 0, 1, 1.6, 2.2)]
        m.loft(rings, "dark")
    for z in (-0.7, 1.0):
        m.loft([ellipse(0, -1.55 + 0.6 * (1 - abs(x) / 1.15), z, 0.05, 0.05, 8) for x in ()] or [[(x, -1.55 + 0.6 * (1 - abs(x) / 1.15) + 0.05 * math.cos(a), z + 0.05 * math.sin(a)) for a in (0, 2.1, 4.2)] for x in (-1.15, -0.6, 0, 0.6, 1.15)], "dark")
    lights = dict(left=[0.95, 0, 0], right=[-0.95, 0, 0], back=[0, 1.1, tz - 0.4], top=[0, r + 0.25, -1.0], low=[0, -r, 0], nose=[0, -r * 0.6, 2.5])
    return m.object(dict(kind="heli", length=L, span=S, lights=json.dumps(lights)))


nodes = []
nodes.append(light_plane(*SIZES["light"]))
nodes.append(turboprop(*SIZES["small"]))
nodes.append(regional(*SIZES["regional"]))
L, S = SIZES["jet"]
nodes.append(airliner("jet", "jet", L, S, max(0.6, L * 0.045)))
L, S = SIZES["heavy"]
nodes.append(airliner("heavy", "heavy", L, S, L * 0.05))
L, S = SIZES["jumbo"]
nodes.append(airliner("jumbo", "jumbo", L, S, L * 0.05, engines=(0.2, 0.36)))
nodes.append(airliner("jumbo-hump", "jumbo", L, S, L * 0.05, engines=(0.21, 0.37), hump=(0.42, 0.12, 0.42)))
nodes.append(airliner("jumbo-double", "jumbo", 72.7, 79.8, 72.7 * 0.052, tall=1.3, engines=(0.2, 0.35)))
nodes.append(heli(*SIZES["heli"]))

if os.environ.get("AO", "1") == "1":
    bake_ao(nodes, samples=48, floor=0.55, distance=2.5, ground=False)

for o in nodes:
    print("NODE", o.name, "tris", tris(o))
print("TOTAL_TRIS", sum(tris(o) for o in nodes))
bpy.ops.object.select_all(action="DESELECT")
for o in nodes:
    o.select_set(True)
os.makedirs(OUT, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "planes.glb"), export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_extras=True)

if os.environ.get("PREVIEW"):
    # Each kind on its own, from the front quarter and a little above.
    cam = studio()
    for o in nodes:
        o.hide_render = True
    for o in nodes:
        o.hide_render = False
        L = o["length"]
        o.location = (0, 0, L * 0.1)
        shoot(cam, os.path.join(OUT, f"plane-{o.name}.png"), (L * 0.62, L * 0.3, L * 0.7), (0, 0, -L * 0.05), lens=35)
        o.hide_render = True
