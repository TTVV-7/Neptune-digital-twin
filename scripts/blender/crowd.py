"""City Drive's people, out of Microsoft's Rocketbox avatars (MIT): thinned, their pictures put together in one,
and the moves caught from real people cut down to the few they make on a street. scripts/make-city-crowd.mjs packs
what this writes.

  ~/bl/bin/python scripts/blender/crowd.py <microsoft-rocketbox> <out folder>
"""
import glob, json, math, os, sys
import bpy
import numpy as np
from PIL import Image

ROOT, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
# A phone has the first twelve; women and men turn about.
WHO = '''Female_Adult_01 Male_Adult_04 Business_Female_03 Male_Adult_16 Female_Adult_14 Business_Male_02 Female_Adult_17 Male_Adult_06
Female_Adult_09 Male_Adult_12 Female_Adult_15 Male_Adult_14 Female_Adult_07 Delivery_Male_01 Female_Adult_05 Male_Adult_01
Female_Adult_06 Male_Adult_13 Female_Adult_03 Business_Male_07 Female_Adult_08 Male_Adult_17 Business_Female_02 Male_Adult_08'''.split()
# These keep their own colours: a pattern, a suit, a coat to the knees.
PLAIN = {'Female_Adult_06', 'Male_Adult_13', 'Male_Adult_17', 'Delivery_Male_01', 'Business_Male_02', 'Business_Female_03'}
LEVELS = {'near': 3200, 'mid': 1150, 'far': 620}
B = 'Bip01 '
KEPT = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [f'{s} {b}' for s in 'LR' for b in ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0']]
WALKS = {'f': ['walk_neutral_01', 'walk_self-assured', 'walk_neutral_03', 'walk_stroll_01'], 'm': ['walk_neutral_01', 'walk_cool_01', 'walk_neutral_02', 'walk_stroll_01']}
# name: [ clip, frames kept ]
STANDS = {'idle': 'idle_neutral_02', 'look': 'idle_look_around_01', 'phone': 'cell_phone_textmessage', 'talk': 'gestic_talk_neutral_02'}
STEPS, LONG = 32, 48


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load(path):
    clear()
    bpy.ops.import_scene.fbx(filepath=path)
    return next(o for o in bpy.data.objects if o.type == 'ARMATURE')


def rigid(m):
    """A bone's place without its size: metres stay metres."""
    m = np.array(m)
    m[:3, :3] /= np.linalg.norm(m[:3, :3], axis=0)
    return m


def quat(r):
    from mathutils import Matrix
    q = Matrix(r[:3, :3].tolist()).to_quaternion()
    return np.array([q.x, q.y, q.z, q.w])


inv = np.linalg.inv

# ---- the moves ---------------------------------------------------------------------------


def clip(sex, name):
    """Every frame's { bone: its turn from its parent's }, and the hips' place and turn in the world."""
    [path] = glob.glob(f'{ROOT}/Assets/Animations/*/{sex}_{name}.max.fbx')
    arm = load(path)
    first, last = (int(x) for x in next(a for a in bpy.data.actions if 'Foot' not in a.name).frame_range)
    frames = []
    for f in range(first, last + 1):
        bpy.context.scene.frame_set(f)
        world = {b.name: rigid(arm.matrix_world @ b.matrix) for b in arm.pose.bones}
        up = {b.name: b.parent.name if b.parent else None for b in arm.pose.bones}
        frames.append({'turn': {b: inv(world[up[b]]) @ m if up[b] else m for b, m in world.items()}, 'hips': world[B + 'Pelvis'], 'world': world})
    leg = sum(np.linalg.norm(frames[0]['turn'][B + b][:3, 3]) for b in ['L Calf', 'L Foot'])
    return frames, leg


def mixed(a, b, t):
    """Between two rows of turns ( [ bones, 4 ] )."""
    b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b)
    q = a * (1 - t) + b * t
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def row(frame):
    return np.array([quat(frame['turn'][B + b]) for b in KEPT])


def sampled(rows, hips, at):
    i = int(at)
    t = at - i
    j = min(i + 1, len(rows) - 1)
    return mixed(rows[i], rows[j], t), hips[i] * (1 - t) + hips[j] * t


def phone_in(world):
    """A phone lying in the right hand of somebody looking at one: its eight corners from the hand's own place."""
    hand, head = world[B + 'R Hand'], world[B + 'Head'][:3, 3]
    knuckles = np.mean([world[f'{B}R Finger{f}'][:3, 3] for f in '1234'], 0)
    along = knuckles - hand[:3, 3]
    along /= np.linalg.norm(along)
    up = head - knuckles
    up -= along * (up @ along)
    up /= np.linalg.norm(up)
    side, middle = np.cross(along, up), knuckles + along * 0.02 + up * 0.03
    corners = [middle + along * a * 0.075 + side * b * 0.037 + up * c * 0.005 for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    return [(inv(hand) @ np.array([*c, 1]))[:3] for c in corners]


def moves(sex):
    out, relaxed, held = {}, None, None
    for n, name in enumerate(WALKS[sex] + ['run_neutral_01']):
        frames, leg = clip(sex, name)
        rows, hips = [row(f) for f in frames], np.array([f['hips'][:3, 3] for f in frames])
        if relaxed is None:
            relaxed = {b: m for b, m in frames[0]['turn'].items() if 'Finger' in b}
        span = len(frames) - 1
        travel = hips[-1] - hips[0]
        print(sex, name, 'goes', travel.round(3), 'm in', round(span / 30, 2), 's; ends off by', round(float(np.abs(mixed(rows[0], rows[-1], 1) - mixed(rows[0], rows[0], 1)).max()), 3))
        q, p = [], []
        for k in range(STEPS):
            a, h = sampled(rows, hips, span * k / STEPS)
            h = h - hips[0] - travel * k / STEPS
            h[2] += hips[0][2]
            q.append(a), p.append(h)
        p = np.array(p)
        p[:, :2] -= p[:, :2].mean(0)
        out[f'walk{n}' if n < 4 else 'run'] = {'q': np.array(q), 'p': p / leg, 'goes': float(np.linalg.norm(travel[:2])) / leg, 'takes': span / 30}
    for key, name in STANDS.items():
        frames, leg = clip(sex, name)
        rows, hips = np.array([row(f) for f in frames]), np.array([f['hips'][:3, 3] for f in frames])
        best = None
        for s in range(0, len(rows) - 90, 5):
            for l in range(90 if len(rows) < 200 else 200, min(260, len(rows) - s - 1), 5):
                d = 1 - np.abs((rows[s] * rows[s + l]).sum(-1)).mean() + np.linalg.norm(hips[s] - hips[s + l])
                # (The phone up and being looked at, not on its way out of a pocket.)
                if key == 'phone' and not 0.3 < s / len(rows) < 0.6: d += 1
                if best is None or d < best[0]: best = (d, s, l)
        d, s, l = best
        if key == 'phone': held = phone_in(frames[s]['world'])
        q, p = [], []
        for k in range(LONG):
            a, h = sampled(rows, hips, s + l * k / LONG)
            # (The last of it eased into how it starts.)
            t = max(0, (k / LONG - 0.8) / 0.2)
            if t and s + l * (k / LONG - 1) >= 0:
                b, g = sampled(rows, hips, s + l * (k / LONG - 1))
                a, h = mixed(a, b, t), h * (1 - t) + g * t
            q.append(a), p.append(h)
        p = np.array(p)
        p[:, :2] -= p[:, :2].mean(0)
        out[key] = {'q': np.array(q), 'p': p / leg, 'goes': 0, 'takes': l / 30}
        print(sex, key, 'from', s, 'for', l, 'off by', round(float(d), 4))
    # Walking with the phone: the legs and back of a stroll, the arm and head of somebody reading one.
    walk, phone = out['walk3'], out['phone']
    q = walk['q'].copy()
    for b in ['Neck', 'Head', 'R Clavicle', 'R UpperArm', 'R Forearm', 'R Hand']:
        i = KEPT.index(b)
        for k in range(STEPS): q[k, i] = mixed(phone['q'][0][i:i + 1], walk['q'][k][i:i + 1], 0.06)[0]
    out['reading'] = {**walk, 'q': q}
    return out, relaxed, held


# ---- the people --------------------------------------------------------------------------
CELL, FACE = 512, 256       # a person's own part of the picture: body 512 x 512, face and hair 256 x 256 under it


def picture(folder, kind):
    path = next((p for p in sorted(glob.glob(f'{folder}/Textures/*_{kind}_color.tga')) if 'glasses' not in p), None)
    return Image.open(path) if path else None


def person(name, relaxed, held):
    [folder] = glob.glob(f'{ROOT}/Assets/Avatars/*/{name}')
    arm = load(f'{folder}/Export/{name}.fbx')
    mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
    for m in [m for m in mesh.modifiers if m.type == 'ARMATURE']: mesh.modifiers.remove(m)
    bones = {b.name: b.parent.name if b.parent else None for b in arm.data.bones}
    rest = {b.name: rigid(arm.matrix_world @ b.matrix_local) for b in arm.data.bones}
    posed, keep = {}, {}
    for b in bones:
        up = bones[b]
        local = inv(rest[up]) @ rest[b] if up else rest[b]
        if b in relaxed:
            local = local.copy()
            local[:3, :3] = relaxed[b][:3, :3]
        posed[b] = posed[up] @ local if up else local
        k = b
        while k and k[len(B):] not in KEPT: k = bones[k]
        keep[b] = KEPT.index(k[len(B):]) if k else 0
    groups = [g.name for g in mesh.vertex_groups]
    shift = np.array([posed[g] @ inv(rest[g]) if g in rest else np.eye(4) for g in groups])
    onto = np.array([keep.get(g, 0) for g in groups])
    world = np.array(mesh.matrix_world)
    made = {}
    for level, tris in LEVELS.items():
        ob = mesh.copy()
        ob.data = mesh.data.copy()
        bpy.context.scene.collection.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        mod = ob.modifiers.new('thin', 'DECIMATE')
        mod.ratio = tris / sum(len(p.vertices) - 2 for p in ob.data.polygons)
        mod.use_collapse_triangulate = True
        if level != 'near':
            # (The face and hair keep more of theirs than the legs do.)
            g = ob.vertex_groups.new(name='head')
            heads = {i for i, n in enumerate(groups) if keep.get(n) in (4, 5)}
            for v in ob.data.vertices:
                w = sum(x.weight for x in v.groups if x.group in heads)
                g.add([v.index], 1 - w * 0.45, 'REPLACE')
            mod.vertex_group = 'head'
            mod.vertex_group_factor = 0.5
        bpy.ops.object.modifier_apply(modifier='thin')
        me = ob.data
        me.calc_loop_triangles()
        uv = me.uv_layers[0].data
        pos, nor, joints, weights = [], [], [], []
        for v in me.vertices:
            w = np.zeros(len(KEPT))
            m = np.zeros((4, 4))
            for x in v.groups:
                if x.group < len(groups) and x.weight > 0:
                    w[onto[x.group]] += x.weight
                    m += shift[x.group] * x.weight
            m = m / w.sum() if w.sum() > 0 else np.eye(4)
            m = m @ world
            pos.append((m @ np.array([*v.co, 1]))[:3])
            nor.append(m[:3, :3])
            top = np.argsort(-w)[:4]
            joints.append(top)
            weights.append(w[top] / w[top].sum())
        corners, index, seen = [], [], {}
        for t in me.loop_triangles:
            kind = me.materials[t.material_index].name.split('.')[0].split('_')[-1]
            # (A pair of glasses has a picture of its own: too small to be seen from a car.)
            if kind not in ('body', 'head', 'opacity'): continue
            for l in t.loops:
                v = me.loops[l].vertex_index
                n = nor[v] @ np.array(me.corner_normals[l].vector)
                n = n / (np.linalg.norm(n) or 1)
                u = uv[l].uv
                key = (v, round(u[0], 4), round(u[1], 4), kind, *(n * 6).round())
                if key not in seen:
                    seen[key] = len(corners)
                    corners.append((v, n, (u[0], u[1]), kind))
                index.append(seen[key])
        # Where in the person's own cell ( 512 wide, 768 tall ) each kind of skin is.
        where = {'body': (0, 0, CELL, CELL), 'head': (0, CELL, FACE, FACE), 'opacity': (FACE, CELL, FACE, FACE)}
        P = np.array([pos[c[0]] for c in corners])
        U = np.array([[where[c[3]][0] + np.clip(c[2][0], 0.002, 0.998) * where[c[3]][2], where[c[3]][1] + (1 - np.clip(c[2][1], 0.002, 0.998)) * where[c[3]][3]] for c in corners])
        N, J, W = np.array([c[1] for c in corners]), np.array([joints[c[0]] for c in corners]), np.array([weights[c[0]] for c in corners])
        skinned = np.array([c[3] == 'body' for c in corners])
        if level != 'far':
            # The phone, on a bone of its own (one past the rest) that's only there while they're reading it.
            at = np.array([(posed[B + 'R Hand'] @ np.array([*c, 1]))[:3] for c in held])
            for face in [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]:
                n = np.cross(at[face[1]] - at[face[0]], at[face[2]] - at[face[0]])
                n /= np.linalg.norm(n)
                if n @ (at[list(face)].mean(0) - at.mean(0)) < 0: n = -n
                first = len(P)
                P, N = np.vstack([P, at[list(face)]]), np.vstack([N, [n] * 4])
                U, J, W = np.vstack([U, [[FACE - 4, CELL + FACE - 4]] * 4]), np.vstack([J, [[len(KEPT), 0, 0, 0]] * 4]), np.vstack([W, [[1, 0, 0, 0]] * 4])
                skinned = np.append(skinned, [False] * 4)
                index += [first, first + 1, first + 2, first, first + 2, first + 3]
        made[level] = {'p': P, 'n': N, 'uv': U, 'j': J, 'w': W, 'i': np.array(index), 'body': skinned}
        print(name, level, len(index) // 3, 'triangles', len(corners), 'points', 'uv', min(c[2][0] for c in corners), max(c[2][0] for c in corners), min(c[2][1] for c in corners), max(c[2][1] for c in corners))
    # Its bones: each one's place from its parent's, as it was made, and the way back from the world.
    ups = [-1] + [next(KEPT.index(bones[B + b][len(B):]) for _ in [0]) for b in KEPT[1:]]
    local = [np.linalg.norm(0) if u < 0 else (inv(posed[B + KEPT[u]]) @ posed[B + b])[:3, 3] for b, u in zip(KEPT, ups)]
    local[0] = np.zeros(3)
    leg = sum(np.linalg.norm(local[KEPT.index(b)]) for b in ['L Calf', 'L Foot'])
    back = [inv(posed[B + b]) for b in KEPT]
    high = made['near']['p'][:, 2].max() - made['near']['p'][:, 2].min()
    return made, {'name': name, 'local': local, 'back': back, 'leg': leg, 'high': high, 'ups': ups}, cell(folder, made['near'])


def cell(folder, near):
    """A person's pictures in one, and in its see-through channel which of it is cloth that can be dyed: 255 none, 190 a top."""
    out = Image.new('RGBA', (CELL, CELL + FACE))
    body = picture(folder, 'body').convert('RGB').resize((CELL, CELL), Image.LANCZOS)
    head = picture(folder, 'head').convert('RGB').resize((FACE, FACE), Image.LANCZOS)
    hair = picture(folder, 'opacity')
    out.paste(body, (0, 0)), out.paste(head, (0, CELL))
    if hair:
        h = np.array(hair.convert('RGBA').resize((FACE, FACE), Image.BOX)).astype(float)
        # (Colour run on under the see-through parts, so that the hair's edges don't go pale far off.)
        a = h[..., 3:] / 255
        mean = (h[..., :3] * a).sum((0, 1)) / max(1, a.sum())
        h[..., :3] = h[..., :3] * a + mean * (1 - a)
        out.paste(Image.fromarray(h.astype(np.uint8), 'RGBA'), (FACE, CELL))
    px = np.array(out)
    lower = {KEPT.index(b) for b in ['Pelvis', 'L Thigh', 'R Thigh', 'L Calf', 'R Calf']}
    upper = {KEPT.index(b) for b in ['Spine', 'Spine1', 'Spine2', 'L Clavicle', 'R Clavicle', 'L UpperArm', 'R UpperArm', 'L Forearm', 'R Forearm']}
    mask = Image.new('L', (CELL, CELL), 255)
    from PIL import ImageDraw
    draw = ImageDraw.Draw(mask)
    # (A piece of the picture at a time, each all top or none of it, by the bones most of it moves with.)
    tops, tris = near['j'][:, 0], [t for t in near['i'].reshape(-1, 3) if near['body'][t].all()]
    piece = {}

    def root(k):
        while piece.setdefault(k, k) != k: k = piece[k]
        return k
    spot = [tuple(near['uv'][v].round(1)) for v in range(len(tops))]
    for t in tris:
        for v in t[1:]: piece[root(spot[v])] = root(spot[t[0]])
    votes = {}
    for t in tris:
        vote = votes.setdefault(root(spot[t[0]]), [0, 0, 0])
        for v in t: vote[0 if int(tops[v]) in upper else 1 if int(tops[v]) in lower else 2] += 1
    for t in [] if os.path.basename(folder) in PLAIN else tris:
        vote = votes[root(spot[t[0]])]
        if np.argmax(vote): continue
        draw.polygon([tuple(near['uv'][v]) for v in t], fill=190, outline=190)
    mask = np.array(mask)
    # Skin's never dyed: the face's own colour, and whatever in the body's picture is near it.
    face = np.array(head.crop((FACE // 4, FACE // 3, FACE * 3 // 4, FACE * 2 // 3))).reshape(-1, 3).astype(float)
    tone = np.median(face, 0)
    rgb = np.array(body).astype(float)
    flat = rgb / (rgb.sum(-1, keepdims=True) + 1)
    skin = (np.linalg.norm(flat - tone / tone.sum(), axis=-1) < 0.045) & (rgb.max(-1) > tone.max() * 0.45)
    skin = np.array(Image.fromarray((skin * 255).astype(np.uint8)).filter(__import__('PIL.ImageFilter').ImageFilter.MedianFilter(5))) > 0
    mask[skin] = 255
    px[:CELL, :CELL, 3] = mask
    px[CELL:, :FACE, 3] = 255
    px[-8:, FACE - 8:FACE, :3] = (16, 17, 20)
    # (How bright the top is, as light: what its dye is measured against.)
    light = (np.where(rgb / 255 <= 0.04045, rgb / 255 / 12.92, ((rgb / 255 + 0.055) / 1.055) ** 2.4) @ [0.2126, 0.7152, 0.0722])[mask == 190]
    return Image.fromarray(px, 'RGBA'), float(light.mean()) if light.size else 0


told, blob, at = {'bones': KEPT, 'steps': STEPS, 'long': LONG, 'moves': {}, 'people': []}, [], 0


def put(a, kind):
    global at
    b = np.asarray(a).astype(kind).tobytes()
    b += b'\0' * (-len(b) % 4)
    blob.append(b)
    at += len(b)
    return [at - len(b), int(np.size(a)), np.dtype(kind).name]


relaxed, held = {}, {}
for sex in 'fm':
    made, relaxed[sex], held[sex] = moves(sex)
    told['moves'][sex] = {k: {'q': put(m['q'], 'float32'), 'p': put(m['p'], 'float32'), 'goes': m['goes'], 'takes': m['takes']} for k, m in made.items()}
ACROSS = 8
sheet = Image.new('RGBA', (CELL * ACROSS, (CELL + FACE) * math.ceil(len(WHO) / ACROSS)))
for n, name in enumerate(WHO):
    sex = 'f' if 'Female' in name else 'm'
    made, about, (cells, top) = person(name, relaxed[sex], held[sex])
    sheet.paste(cells, (n % ACROSS * CELL, n // ACROSS * (CELL + FACE)))
    told['ups'] = about['ups']
    told['people'].append({'name': name, 'sex': sex, 'leg': float(about['leg']), 'high': float(about['high']), 'top': top, 'local': put(about['local'], 'float32'), 'back': put(about['back'], 'float32'),
                           'levels': {k: {a: put(m[a], t) for a, t in [('p', 'float32'), ('n', 'float32'), ('uv', 'float32'), ('j', 'uint8'), ('w', 'float32'), ('i', 'uint32')]} for k, m in made.items()}})
sheet.save(f'{OUT}/crowd.png')
open(f'{OUT}/crowd.bin', 'wb').write(b''.join(blob))
json.dump({**told, 'cell': [CELL, CELL + FACE], 'sheet': list(sheet.size)}, open(f'{OUT}/crowd.json', 'w'), default=float)
print('done', at)
