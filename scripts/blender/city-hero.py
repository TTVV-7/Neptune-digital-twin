"""Run with ~/bl/bin/python scripts/blender/city-hero.py [preview-directory]."""
import json
import sys
from math import cos, sin, atan2, pi
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

root = Path(__file__).resolve().parents[2] / 'drive/public/cities'
city = json.loads((root / 'vancouver.json').read_text())
g = city['ground']
grid = np.fromfile(root / g['file'], '<i2', g['columns'] * g['rows']).reshape(-1, g['columns'])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
angle = atan2(-49.1, 174.4)
c, s = cos(angle), sin(angle)


# Local x runs from Cambie to Abbott. Blender exports (x, z, -y).
def local(e, n):
	e, n = e + 819.7, n + 2021.6
	return complex(c*e + s*n, c*n - s*e)


def ground(p):
	e, n = (p * complex(c, s)).real - 819.7, (p * complex(c, s)).imag - 2021.6
	x, y = (e - g['west'])/10, (g['north'] - n)/10
	i, j = int(x), int(y)
	return float(np.array([1-y+j, y-j]) @ grid[j:j+2, i:i+2] @ [1-x+i, x-i])/10


# Bake staggered courses, individual unit colours and grain into repeating swatches.
rng = np.random.default_rng(81)
materials = []
scales = []


def material(name, rgb, tile=1, pattern='', rough=.8):
	m = bpy.data.materials.new(name)
	m.use_nodes = True
	tree = m.node_tree
	shader = tree.nodes.get('Principled BSDF')
	shader.inputs['Roughness'].default_value = rough
	color = np.array(list(bytes.fromhex(rgb))) / 255
	shader.inputs['Base Color'].default_value = (*color**2.2, 1)
	if pattern:
		size = 256 if pattern == 'brick' else 128
		y, x = np.indices((size, size))
		v = rng.normal(0, .042, x.shape)
		if pattern in ('brick', 'slab'):
			h, w = (256/20, 32) if pattern == 'brick' else (64, 64)
			row = (y//h).astype(int)
			u = (x + (row%2)*w//2) % size
			v += rng.normal(0, .09, (21, 8))[row, u//w]
			v[(u%w < 1) | (y%h < 1.2)] += .32 if pattern == 'brick' else -.32
		elif pattern == 'wood':
			v += .065*np.sin(x*2 + np.sin(y*.049))
		elif pattern == 'pane':
			v = .65*y/size - .25 + v*.2
		pixels = np.ones((size, size, 4), dtype='f')
		pixels[:,:,:3] = np.clip(color*(1+v[:,:,None]), 0, 1)
		img = bpy.data.images.new(name, size, size, alpha=False)
		img.pixels.foreach_set(pixels.ravel())
		img.pack()
		tex = tree.nodes.new('ShaderNodeTexImage')
		tex.image = img
		tree.links.new(tex.outputs[0], shader.inputs['Base Color'])
	materials.append(m)
	scales.append(tile)
	return len(materials)-1


brick = [material('Warehouse', col, 2, 'brick') for col in ('994b36','713f33','ba7049','9e8163')]
# Bricks matched to the heritage register's photos: red, iron-spot brown, buff, pale grey-buff, cream terracotta.
BRICK = {name: material('Brick '+name, col, 2, 'brick') for name,col in (
	('red','8e3f2c'),('brown','6b4632'),('buff','b8936a'),('pale','b5a48c'),('cream','d9d0bd'))}
TRIM = {name: material('Trim '+name, col, 1, 'wood') for name,col in (
	('green','2c4a3c'),('black','1e2224'),('red','6e2a22'),('cream','cfc4a8'),('grey','5d6266'))}
pave = material('Clinker', '995347', 1.8, 'brick')
stone = material('Sandstone', 'd1b99a', 2, 'grain')
walk = material('Flags', 'ada59a', 2, 'slab')
iron = material('Cast iron', '232e31', rough=.4)
wood = [material('Joinery', col, 1, 'wood') for col in ('21423e','572a29','263545')]
glass = material('Smoked glass', '263846', 3, 'pane', .19)
gold = material('Lettering', 'ffda91')
canvas = material('Canvas', '9c3628')
verts, faces, slots, uv = [], [], [], []
origin, axis, level = 0j, 1+0j, 0


def point(x, y, z):
	p = origin + axis*complex(x,y)
	return (p.real, p.imag, level+z)


def face(m, *points):
	start = len(verts)
	verts.extend(points)
	faces.append(tuple(range(start, len(verts))))
	slots.append(m)
	a, b, d = map(Vector, points[:3])
	normal = (b-a).cross(d-a)
	i, j = ((0,1) if abs(normal.z) > .5*normal.length else
		(0 if abs(normal.y)>abs(normal.x) else 1, 2))
	uv.extend((p[i]/scales[m], p[j]/scales[m]) for p in points)


# Street-facing sections with the hidden back omitted.
def panel(m, l, r, bottom, top, front, back=None):
	a,b,c1,d = [point(x,front,z) for x,z in ((l,bottom),(r,bottom),(r,top),(l,top))]
	face(m,a,b,c1,d)
	if back is None:
		return
	e,f,h,k = [point(x,back,z) for x,z in ((l,bottom),(r,bottom),(r,top),(l,top))]
	face(m,a,d,k,e)
	face(m,b,f,h,c1)
	face(m,d,c1,h,k)
	face(m,a,e,f,b)


def lamp(x,y,z):
	for radius,lo,hi,m in [(.17,0,.48,iron),(.085,.48,z,iron),(.23,z,z+.12,iron),
			(.19,z+.12,z+.56,gold),(.26,z+.56,z+.65,iron),(.09,z+.65,z+.79,iron)]:
		if z < 1 and lo >= z:
			break
		ring = [complex(x,y)+radius*complex(cos(i*pi/4),sin(i*pi/4)) for i in range(8)]
		for a,b in zip(ring,ring[1:]+ring[:1]):
			face(m, *[point(p.real,p.imag,t) for p,t in [(a,lo),(b,lo),(b,hi),(a,hi)]])
		face(m, *[point(p.real,p.imag,hi) for p in ring])


def lettering(name, location, width, height, turn=0):
	font = bpy.data.curves.new(name,'FONT')
	font.body = name
	font.resolution_u = 3
	font.align_x = font.align_y = 'CENTER'
	font.materials.append(materials[gold])
	obj = bpy.data.objects.new(name,font)
	scene.collection.objects.link(obj)
	bpy.context.view_layer.update()
	font.size = min(width/obj.dimensions.x,height/obj.dimensions.y)
	obj.location = location
	# Local +x reads left to right looking into the shop.
	obj.rotation_euler = (pi/2,0,atan2(axis.imag,axis.real)+turn)


def sign(x, name):
	panel(iron,x-.05,x+.05,3.81,3.9,-1.65,0)
	panel(gold,x-.07,x+.07,2.99,3.8,-1.52,-.16)
	for side in (-1,1):
		# The blade is visible from either approach.
		a,b = (-1.48,-.2) if side > 0 else (-.2,-1.48)
		face(iron, *[point(x+side*.075,y,z) for y,z in [(a,3.04),(b,3.04),(b,3.75),(a,3.75)]])
		lettering(name,point(x+side*.08,-.84,3.39),1.19,.56,side*pi/2)


def window(x, width, bottom, top, m, rise):
	l,r = x-width/2,x+width/2
	panel(glass,l,r,bottom,top+rise,.25)
	panel(iron,x-.034,x+.034,bottom,top+rise,.19,.25)
	panel(iron,l,r,top-.55,top-.48,.18,.25)
	panel(stone,l-.14,r+.14,bottom-.16,bottom,-.16,.26)
	# Segmental head, soffit and raised voussoir band.
	for i in range(6):
		a,b = l+width*i/6,l+width*(i+1)/6
		u,v = [top+rise*(1-(2*(q-x)/width)**2) for q in (a,b)]
		def strip(mat,y,z,Y,Z):
			face(mat,point(a,y,u+z),point(b,y,v+z),point(b,Y,v+Z),point(a,Y,u+Z))
		strip(stone,-.07,0,-.07,.19)
		strip(stone,.26,0,-.07,0)
		face(m,point(a,0,u+.19),point(b,0,v+.19),point(b,0,top+rise+.24),point(a,0,top+rise+.24))


# Each modelled front, by its order in `fronts`, as the Canadian Register of Historic Places photographs
# and describes it (historicplaces.ca; the photos are only looked at, never used as textures). Fronts
# with no register entry keep the generic look (style None).
STYLES = {
	# 220 Cambie, the Leckie Building (1908): six storeys of red brick, paired sash windows between piers.
	6: dict(brick='red', trim='black', floors=6, window='flat', bay=3.4, piers=True, cornice='simple'),
	# 102 Water, Hotel Winters (1907): four storeys of brown brick, plain rows of single windows.
	11: dict(brick='brown', trim='red', floors=4, window='flat', bay=2.6, cornice='simple'),
	# 110 Water, the Thompson rooming house: seven storeys of cream terracotta, wide three-part windows.
	12: dict(brick='cream', trim='grey', floors=7, window='chicago', bay=4.6, cornice='metal'),
	# 171 Water, Brown and Company (1903): three storeys of buff brick, big multi-pane warehouse windows.
	0: dict(brick='buff', trim='green', floors=3, window='chicago', bay=4.8, cornice='metal'),
	# 165 Water, Pither and Leiser (1903): pale brick, paired windows under a red corbelled cornice.
	7: dict(brick='pale', trim='red', floors=3, window='paired', bay=4.4, piers=True, cornice='corbel'),
	# 151 Water, the Harper Warehouse: two storeys of buff brick over wide green shopfronts.
	14: dict(brick='buff', trim='green', floors=2, window='paired', bay=4.8, cornice='simple'),
	# 131 Water, the Lovell Block (1886): Victorian red brick, tall paired windows, bracketed metal cornice.
	10: dict(brick='red', trim='black', floors=2, window='arch', bay=3.6, cornice='metal'),
	# 134 Abbott, Leeson Dickie Gross (1909): iron-spot brown brick, ribbon windows, granite at the base.
	1: dict(brick='brown', trim='black', floors=6, window='ribbon', bay=5.2, piers=True, cornice='simple'),
}


def opening(kind, x, width, bottom, top, m, trim):
	"""One window of a given kind, set 25 cm into the wall with a stone sill and head."""
	l,r = x-width/2,x+width/2
	panel(glass,l,r,bottom,top,.25)
	panel(stone,l-.12,r+.12,bottom-.14,bottom,-.12,.26)
	if kind == 'flat':
		panel(stone,l-.1,r+.1,top,top+.28,-.06,.26)
		panel(trim,x-.035,x+.035,bottom,top,.19,.25)
		panel(trim,l,r,(bottom+top)/2-.035,(bottom+top)/2+.035,.19,.25)
	elif kind == 'chicago':
		panel(trim,l,r,top,top+.12,.12,.26)
		for q in (l+width/3,l+2*width/3):
			panel(trim,q-.06,q+.06,bottom,top,.17,.25)
		panel(trim,l,r,top-(top-bottom)*.28,top-(top-bottom)*.28+.06,.18,.25)
	# Reveals: the wall's own depth round the glass.
	panel(m,l-.02,l,bottom,top,0,.25)
	panel(m,r,r+.02,bottom,top,0,.25)


def styled(length, height, k, look):
	"""The upper floors of a front modelled after its register photo."""
	m, trim = BRICK[look['brick']], TRIM[look['trim']]
	count = max(1,round(length/look['bay']))
	w = length/count
	floors = look['floors']
	top = max(height, 4.1+floors*3.3+.9)
	step = (top-.9-4.1)/floors
	panel(m,0,length,4.1,top,.31)
	for i in range(count):
		a,b,x = i*w,(i+1)*w,(i+.5)*w
		pier = .5 if look.get('piers') else .22
		if look.get('piers'):
			panel(m,a,a+pier,4.1,top-.9,-.14,0)
		for j in range(floors):
			z = 4.1+j*step
			if look['window'] == 'ribbon':
				panel(glass,a+pier,b,z+.95,z+step-.35,.25)
				panel(stone,a+pier,b,z+.85,z+.95,-.1,.26)
				for q in range(1,4):
					u = a+pier+(w-pier)*q/4
					panel(trim,u-.04,u+.04,z+.95,z+step-.35,.19,.25)
				panel(m,a,a+pier,z,z+step,0,.25)
				panel(m,a+pier,b,z,z+.95,0,.25)
				panel(m,a+pier,b,z+step-.35,z+step,0,.25)
			elif look['window'] == 'paired':
				width = (w-pier-.9)/2
				for q in (a+pier+.3+width/2,b-.3-width/2):
					opening('flat',q,width,z+.75,z+step-.45,m,trim)
				panel(m,a,b,z,z+.75,0,.25)
				panel(m,a,b,z+step-.45,z+step,0,.25)
				for l2,r2 in ((a,a+pier+.3),(a+pier+.3+width,b-.3-width),(b-.3,b)):
					panel(m,l2,r2,z+.75,z+step-.45,0,.25)
			elif look['window'] == 'arch':
				width = w*.42
				rise = .3
				window(x,width,z+.7,z+step-rise-.3,m,rise)
				panel(m,a,x-width/2,z,z+step,0,.3)
				panel(m,x+width/2,b,z,z+step,0,.3)
				panel(m,x-width/2,x+width/2,z,z+.7,0)
			else:
				width = w*(.62 if look['window'] == 'chicago' else .46)
				opening(look['window'],x,width,z+.8,z+step-.42,m,trim)
				panel(m,a,x-width/2,z,z+step,0,.25)
				panel(m,x+width/2,b,z,z+step,0,.25)
				panel(m,x-width/2,x+width/2,z,z+.8,0,.25)
				panel(m,x-width/2,x+width/2,z+step-.42,z+step,0,.25)
	# Cornices: a deep bracketed sheet-metal one, a corbelled brick one, or a plain stone band.
	z = top-.9
	if look['cornice'] == 'metal':
		panel(trim,0,length,z+.35,z+.9,-.75,.3)
		panel(trim,0,length,z+.2,z+.35,-.45,.3)
		for j in range(int(length/1.2)+1):
			q = min(length-.2,j*1.2+.1)
			panel(trim,q,q+.18,z-.25,z+.35,-.7,0)
		panel(m,0,length,z,z+.35,0,.3)
	elif look['cornice'] == 'corbel':
		panel(trim,0,length,z+.6,z+.9,-.45,.3)
		for j in range(int(length/.5)):
			panel(trim,j*.5,j*.5+.26,z+.25,z+.6,-.3,0)
		panel(m,0,length,z,z+.6,0,.3)
	else:
		panel(stone,0,length,z+.6,z+.9,-.25,.3)
		panel(m,0,length,z,z+.6,0,.3)
	# The storefront band's cap and the band between shops and upper floors.
	panel(stone,0,length,4.05,4.24,-.31,.4)
	return top


def facade(length, height, k, shops):
	look = STYLES.get(k)
	m, trim = (BRICK[look['brick']], TRIM[look['trim']]) if look else (brick[k%4], wood[k%3])
	count = max(2,round(length/(2.65+.31*(k%3))))
	w = length/count
	floors = min(5,max(2,round((height-4.8)/3.65)))
	step = (height-4.75)/floors
	if not look:
		panel(m,0,length,4.1,height,.31)
	panel(trim,0,length,-1,4.1,.72)
	for i in range(count):
		a,b,x = i*w,(i+1)*w,(i+.5)*w
		door = i%4 == 1
		depth = .61 if door else .15
		panel(glass,a,b,.25,3.65,depth)
		panel(trim,a,b,-1,.38 if door else .81,depth-.09,depth)
		panel(trim,a,b,2.75,2.89,depth-.09,depth)
		for q in (x-w*.25,x,x+w*.25):
			panel(trim,q-.04,q+.04,.38 if door or q==x else 2.89,3.68,depth-.08,depth)
		panel(trim,a,a+.24,-1,4,-.12,.72)
		panel(stone,a,a+.3,-1,.63,-.16,.74)
		if look:
			continue
		width = w*(.53+.055*(k%3))
		l,r = x-width/2,x+width/2
		panel(m,a,l,4.1,height,0,.3)
		panel(m,r,b,4.1,height,0,.3)
		if i%2 == 0 or k%2:
			panel(m,a,a+.34,4.12,height,-.15,0)
			panel(stone,a,a+.41,height-.74,height-.44,-.26,0)
		for j in range(floors):
			z = 4.1+j*step
			rise = min(.22+.12*(k%3),step*.13)
			panel(m,l,r,z,z+.56,0)
			window(x,width,z+.56,z+step-rise-.24,m,rise)
		if (look is None and k%3 != 1 or look and look['trim'] in ('green','red')) and i%3 == 0:
			face(canvas, point(a,-1.6,2.88),point(b,-1.6,2.88),point(b,0,3.52),point(a,0,3.52))
			panel(canvas,a,b,2.65,2.88,-1.6)
			panel(gold,a,b,2.66,2.7,-1.61)
	panel(trim,length-.18,length,-1,4,-.12,.72)
	panel(trim,0,length,3.6,4.1,-.15,.72)
	if look:
		height = styled(length,height,k,look)
	else:
		panel(stone,0,length,4.05,4.24,-.31,.4)
		panel(m,0,length,height-.65,height+.28,-.015,.42)
		for j in range(int(length/.56)):
			panel(m,j*.56,j*.56+.27,height-.51,height-.2,-.34,0)
		for z,d in [(-.22,.4),(-.1,.55+.1*(k%3)),(.25,.21)]:
			panel(stone if k%2 else trim,0,length,height+z,height+z+.13,-d,.46)
	available = list(range(count))
	for distance,name in sorted(shops):
		i = min(available,key=lambda j: abs((j+.5)*w-distance))
		available.remove(i)
		x = (i+.5)*w
		print(k,i,name,flush=True)
		panel(iron if k%2 else trim,x-w/2+.05,x+w/2-.05,3.51,4.04,-.21,-.14)
		lettering(name,point(x,-.225,3.77),w-.28,.37)
		if k%2 or k == 8:
			sign(i*w+.12,name.replace(' ','\n',1) if len(name)>10 else name)
	panel(iron,length-.55,length-.47,3.25,3.34,-.94,0)
	panel(gold,length-.62,length-.4,2.94,3.25,-.94,-.72)
	if k in (0,6) and not look or k == 6:
		for j in range(1,floors):
			z = 4.42+j*step
			panel(iron,.4,4.4,z,z+.1,-1.4,0)
			panel(iron,.4,4.4,z+1,z+1.08,-1.4,-1.32)
			for t in range(17):
				x = .4+t*.25
				panel(iron,x,x+.035,z,z+1,-1.4)
			for x in (.6,1.26):
				panel(iron,x,x+.06,z-step,z,-1.25,-1.19)
			for t in range(12):
				panel(iron,.6,1.3,z-step*t/12,z-step*t/12+.04,-1.25)
	return height


# Only edges on the two building lines, parallel to the block and inside the intersections.
fronts = {}
exclude = []
for index,(ring,base,top,*_) in enumerate(city['buildings']):
	if base:
		continue
	p = [local(e/10,n/10) for e,n in zip(ring[::2],ring[1::2])]
	for a,b in zip(p,p[1:]+p[:1]):
		if not all(5 < q.real < 176 and 8 < abs(q.imag) < 12 for q in (a,b)):
			continue
		if abs(a.real-b.real)<4 or abs(a.imag-b.imag)>.6:
			continue
		exclude.append(index)
		fronts[tuple(p)] = max(fronts.get(tuple(p),(0,)), (top/10,a,b))
		break

# OpenStreetMap names, projected as in make-city.py. Prefer the containing
# footprint, then the nearest Water Street edge within six metres.
shops = {p: [] for p in fronts}
lat,lon = city['origin']
metres = 6371008.8*pi/180
for place in json.loads(Path(__file__).with_name('gastown-places.json').read_text()):
	if place['street'] != 'Water Street' or place['kind'] in (
			'parking','charging_station','bicycle_rental','clock','school','college','company','it'):
		continue
	q = local((place['lon']-lon)*metres*cos(lat*pi/180),(place['lat']-lat)*metres)
	candidates = []
	for p,(_,a,b) in fronts.items():
		if q.imag*a.imag <= 0:
			continue
		inside = sum(u.real+(q.imag-u.imag)*(v.real-u.real)/(v.imag-u.imag) > q.real
			for u,v in zip(p,p[1:]+p[:1]) if (u.imag>q.imag) != (v.imag>q.imag))%2
		t = max(0,min(1,((q-a)/(b-a)).real))
		d = abs(q-a-t*(b-a))
		if inside or d <= 6:
			candidates.append((not inside,d,p))
	if candidates:
		p = min(candidates,key=lambda item: item[:2])[2]
		shops[p].append((q,place['name']))

print('Replacing',exclude,flush=True)
for k,(p,(height,a,b)) in enumerate(fronts.items()):
	level = ground((a+b)/2)
	if (b-a).real*a.imag < 0:
		a,b = b,a
	origin, axis = a,(b-a)/abs(b-a)
	height = facade(abs(b-a),height,k,[(((q-a)/axis).real,name) for q,name in shops[p]])
	for u,v in zip(p,p[1:]+p[:1]):
		if {u,v} != {a,b}:
			face(brick[k%4], *[(q.real,q.imag,level+z) for q,z in [(u,-2),(v,-2),(v,height),(u,height)]])
	face(walk,*[(q.real,q.imag,level+height) for q in reversed(p)])

origin, axis, level = 0j, 1+0j, 0
for i in range(181):
	def road(x,y,h):
		return (x,y,ground(x)+h)
	def ribbon(m,y,z,Y,Z):
		face(m,road(i,y,z),road(i+1,y,z),road(i+1,Y,Z),road(i,Y,Z))
	ribbon(pave,-3.55,.31,3.55,.31)
	if 6 <= i < 175:
		for side in (-1,1):
			if side < 0 and 43 <= i < 54:
				continue
			ribbon(stone,side*3.55,.27,side*3.55,.45)
			ribbon(stone,side*3.55,.45,side*3.9,.45)
			ribbon(walk,side*3.9,.44,10.85 if side>0 else -9.35,.44)
			if i%20 in (9,13,17):
				level = ground(i)+.44
				lamp(i,side*4.35,3.58 if i%20==13 else .85)
				level = 0

mesh = bpy.data.meshes.new('Water Street')
mesh.from_pydata(verts,[],faces)
for m in materials:
	mesh.materials.append(m)
mesh.polygons.foreach_set('material_index',np.array(slots,dtype='i'))
mesh.uv_layers.new().data.foreach_set('uv',np.array(uv,dtype='f').ravel())
block = bpy.data.objects.new(mesh.name,mesh)
scene.collection.objects.link(block)
block['replaces'] = exclude
parent = bpy.data.objects.new('Gastown',None)
for obj in list(scene.objects):
	obj.parent = parent
scene.collection.objects.link(parent)
parent.rotation_euler.z = pi+angle
parent.location = (819.7,2021.6,0)
bpy.ops.export_scene.gltf(filepath=str(root/'kit/hero-gastown.glb'),export_extras=True,
	export_image_format='JPEG',export_jpeg_quality=87)

if len(sys.argv)>1:
	parent.rotation_euler.z = 0
	parent.location = (0,0,0)
	scene.render.engine = 'CYCLES'
	scene.cycles.samples = 4
	scene.cycles.use_denoising = True
	scene.render.resolution_x, scene.render.resolution_y = 1600,900
	scene.world = bpy.data.worlds.new('Sky')
	scene.world.use_nodes = True
	background = scene.world.node_tree.nodes.get("Background")
	background.inputs[0].default_value = (.54,.73,1,1)
	background.inputs[1].default_value = 1.25
	bpy.ops.object.light_add(type='SUN')
	sun = bpy.context.object
	sun.data.energy = 4
	sun.rotation_euler = (.48,-.6,-.42)
	bpy.ops.object.camera_add()
	camera = scene.camera = bpy.context.object
	camera.data.lens = 22
	for i,(eye,target) in enumerate([((7,-1,7.8),(43,3,11)),((53,1,8.3),(40,11,9.6)),((170,1,7.8),(132,-2,12))],1):
		camera.location = eye
		camera.rotation_euler = (Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
		scene.render.filepath = str(Path(sys.argv[1])/f'hero-names-{i}.png')
		bpy.ops.render.render(write_still=True)
