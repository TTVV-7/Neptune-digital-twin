"""Siltbell, a tripod with fan filters and luminous pollen freckles."""
import sys
from lib import bpy, reset, mat, sphere, node, export, studio, shoot, g, apply_mods
from mathutils import Matrix

reset()
clay = mat("Clay", 0xBD4931, rough=.92)
gold = mat("Loess", 0xFFA43D, rough=.84)
ink = mat("Basalt", 0x22152E, rough=.25)
light = mat("Pollen", 0xFFF6AD, emit=0xFFDF67, strength=2)

def skinned(name, pts, edges, material, sub=2):
    """A body grown round a stick figure (Blender's skin modifier): pts are ( at, ( rx, ry ) ), rx
    across and ry front to back on an upright stick; edges join them by index."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([g(*p[0]) for p in pts], edges, [])
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.modifiers.new("skin", "SKIN")
    for i, p in enumerate(pts):
        r = p[1] if isinstance(p[1], tuple) else (p[1], p[1])
        me.skin_vertices[0].data[i].radius = r
    me.skin_vertices[0].data[0].use_root = True
    m = o.modifiers.new("sub", "SUBSURF")
    m.levels = m.render_levels = sub
    o.data.materials.append(material)
    return apply_mods(o)


def stick(name, chain, material):
    """One limb or part as a chain of ( at, r )."""
    return skinned(name, chain, [(i, i + 1) for i in range(len(chain) - 1)], material)


def oval(at, radii, material, n=8):
    return sphere(1, at, material, radii, segs=n, rings=n//2+1)


parts = [node("body", [stick("pear", [
    ((0,.23,-.04),.14), ((0,.41,-.05),.34), ((0,.57,0),.23),
    ((0,.68,.06),.08), ((0,.91,.14),.09)], clay)], angle=75)]
for i, (x,z) in enumerate([(-.17,.09),(.17,.09),(0,-.23)]):
    hip = (x,.4,z)
    foot = (1.55*x,.048,1.42*z)
    parts.append(node(f"leg_{i}", [skinned("limb", [(hip,.078),
        ((x*1.6,.22,z*1.65),.048),(foot,.04)], [(0,1),(1,2)], clay, 1),
        oval(foot,(.078,.05,.105),gold)], hip, 75))

face = [oval((0,.933,.14),(.302,.202,.222),gold,14)]
spots = [oval((0,1.12,.17),(.082,.046,.074),light)]
for s in (-1,1):
    face.append(oval((s*.117,.96,.333),(.069,.088,.05),ink,10))
    spots.append(oval((s*.117-.014,.994,.375),(.021,)*3,light,6))
    for j in range(3):
        fan = oval((s*.302,.87+j*.092,.093),(.155-j*.012,.058,.078),clay)
        centre = g(s*.302,.87+j*.092,.093)
        fan.data.transform(Matrix.Translation(centre) @ Matrix.Rotation(
            s*(j-1)*.54,4,'Y') @ Matrix.Translation(-centre))
        face.append(fan)
        spots.append(oval((s*(.073+j*.043),1.055+j*.006,.304-j*.019),(.019,)*3,light,6))
for name, pieces in [("head",face),("glow",spots)]:
    parts.append(node(name,pieces,(0,.85,.14),80))
export(sys.argv[1],parts)
cam = studio()
scene = bpy.context.scene
scene.cycles.samples = 5
scene.render.resolution_x, scene.render.resolution_y = 640,480
for i, eye in enumerate([(1.12,2.52,1.9),(-.6,1.2,2.86)]):
    shoot(cam,f"/tmp/claude-0/brief/previews/martian-{i}.png",eye,(0,.59,0),55)
