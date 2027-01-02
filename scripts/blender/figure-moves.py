"""Your own character's walking, running and standing (src/drive-app/rides/figure-moves.js): moves caught from real
people (Microsoft's Rocketbox avatars, MIT), fitted to the figure's skeleton (figure.py's).
  ~/bl/bin/python scripts/blender/figure-moves.py <microsoft-rocketbox> [drive/public/rides/figure-moves.json]

Each move's a row of moments; each moment, how far every bone's turned from how the figure was made (sitting), in the
game's axes (x right, y up, -z ahead), and where its hips are over its feet. Every stride starts as the left foot's
furthest ahead, so any two can be mixed.
"""
import base64, glob, json, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else 'drive/public/rides/figure-moves.json'
B = 'Bip01 '
GAITS = ['walk_slow_01', 'walk_neutral', 'walk_fast_02', 'run_neutral_02', 'run_fast_01']
STANDS = {'idle': 'idle_neutral_02', 'look': 'idle_look_around_01', 'leg': 'idle_shake_leg_01'}
STEPS = 32
# (figure.py's joints.)
J = {'hips': (0, 0, .02), 'spine': (0, .12, .03), 'chest': (0, .32, .04), 'neck': (0, .56, .04), 'head': (0, .66, .03)}
for s, n in ((-1, 'L'), (1, 'R')):
    J |= {f'shoulder_{n}': (s * .07, .5, .04), f'upperarm_{n}': (s * .19, .5, .04), f'forearm_{n}': (s * .21, .24, .03), f'hand_{n}': (s * .2, .25, -.22), f'hand_end_{n}': (s * .2, .25, -.31),
          f'thigh_{n}': (s * .1, 0, .02), f'shin_{n}': (s * .11, .02, -.42), f'foot_{n}': (s * .11, -.4, -.44), f'toe_{n}': (s * .11, -.45, -.6)}
J = {k: np.array(v, float) for k, v in J.items()}
UP = {'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for n in 'LR': UP |= {f'shoulder_{n}': 'chest', f'upperarm_{n}': f'shoulder_{n}', f'forearm_{n}': f'upperarm_{n}', f'hand_{n}': f'forearm_{n}', f'thigh_{n}': 'hips', f'shin_{n}': f'thigh_{n}', f'foot_{n}': f'shin_{n}'}
BONES = ['hips', *UP]
THEIRS = {'hips': 'Pelvis', 'spine': 'Spine1', 'chest': 'Spine2', 'neck': 'Neck', 'head': 'Head'}
for n in 'LR': THEIRS |= {f'shoulder_{n}': f'{n} Clavicle', f'foot_{n}': f'{n} Foot'}
AXES = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], float)     # Blender's (walking to -y) to the game's
unit = lambda v: v / np.linalg.norm(v)
SOLE = ((0, -.082, .05), (0, -.082, -.17))     # a boot's heel and toe, from its ankle
HIGH = -.035                                    # the figure's hips from where the real ones' would be, its size


def between_ways(a, b):
    return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())


def frame(along, hinge):
    """Axes for a limb's bone: along it, its joint's hinge, and the third."""
    x = unit(along)
    y = unit(hinge - x * (hinge @ x))
    return np.stack([x, y, np.cross(x, y)], 1)


def clip(name):
    [path] = glob.glob(f'{ROOT}/Assets/Animations/*/m_{name}.max.fbx')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path)
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')

    def places(get):
        out = {}
        for b in arm.pose.bones:
            m = AXES @ np.array(arm.matrix_world @ get(b))[:3]
            m[:, :3] /= np.linalg.norm(m[:, :3], axis=0)
            out[b.name[len(B):]] = m
        return out
    first, last = (int(x) for x in next(a for a in bpy.data.actions if 'Foot' not in a.name).frame_range)
    frames = []
    for f in range(first, last + 1):
        bpy.context.scene.frame_set(f)
        frames.append(places(lambda b: b.matrix))
    return places(lambda b: b.bone.matrix_local), frames


def hinges(frames):
    """Which way each elbow and knee folds, as its own upper bone has it: where it's most bent."""
    out = {}
    for n in 'LR':
        for a, b, c in ((f'{n} UpperArm', f'{n} Forearm', f'{n} Hand'), (f'{n} Thigh', f'{n} Calf', f'{n} Foot')):
            up = low = 0
            for f in frames:
                h = np.cross(f[b][:, 3] - f[a][:, 3], f[c][:, 3] - f[b][:, 3])
                up, low = up + f[a][:, :3].T @ h, low + f[b][:, :3].T @ h
            out[a], out[b] = unit(up), unit(low)
    return out


def fitted(rest, frames, hinge):
    """The figure's turns ( [ moments, bones, 3, 3 ] ) and its hips' place, for a clip."""
    ours = {}
    for s, n in ((-1, 'L'), (1, 'R')):
        for a, b, c in ((f'upperarm_{n}', f'forearm_{n}', f'hand_{n}'), (f'thigh_{n}', f'shin_{n}', f'foot_{n}')):
            h = np.cross(J[b] - J[a], J[c] - J[b])
            ours[a], ours[b] = frame(J[b] - J[a], h), frame(J[c] - J[b], h)
        ours[f'hand_{n}'] = frame(J[f'hand_end_{n}'] - J[f'hand_{n}'], np.array([-s, .5, 0]))
    size = .86 / sum(np.linalg.norm(rest[a][:, 3] - rest[b][:, 3]) for a, b in (('L Thigh', 'L Calf'), ('L Calf', 'L Foot')))
    turns, hips, short = [], [], []
    for f in frames:
        p = {k: m[:, 3] for k, m in f.items()}
        d = {b: f[t][:, :3] @ rest[t][:, :3].T for b, t in THEIRS.items()}
        for n in 'LR':
            for b, x, y in ((f'upperarm_{n}', f'{n} UpperArm', f'{n} Forearm'), (f'forearm_{n}', f'{n} Forearm', f'{n} Hand'), (f'thigh_{n}', f'{n} Thigh', f'{n} Calf'), (f'shin_{n}', f'{n} Calf', f'{n} Foot')):
                d[b] = frame(p[y] - p[x], f[x][:, :3] @ hinge[x]) @ ours[b].T
            knuckles = np.mean([p[f'{n} Finger{i}'] for i in (1, 2, 3)], 0)
            d[f'hand_{n}'] = frame(knuckles - p[f'{n} Hand'], p[f'{n} Finger0'] - p[f'{n} Hand']) @ ours[f'hand_{n}'].T
        # Its hips as high as the real ones were; each boot's sole (it has no toes to bend) put as far over the ground as
        # the real foot was, the knee giving for it.
        hip = np.array([p['Pelvis'][0] * size, p['Pelvis'][1] * size + HIGH, p['Pelvis'][2] * size])
        for s, n in ((-1, 'L'), (1, 'R')):
            th, sh, ft = f'thigh_{n}', f'shin_{n}', f'foot_{n}'
            root = hip + d['hips'] @ J[th]
            knee = root + d[th] @ (J[sh] - J[th])
            ankle = knee + d[sh] @ (J[ft] - J[sh])
            sole = min((ankle + d[ft] @ np.array(q))[1] for q in SOLE)
            over = min(f[f'{n} {b}'][1, 3] - rest[f'{n} {b}'][1, 3] for b in ('Foot', 'Toe0')) * size
            goal = ankle + [0, max(0, over - .012) - sole, 0]
            A, C = np.linalg.norm(J[sh] - J[th]), np.linalg.norm(J[ft] - J[sh])
            along = goal - root
            far = min(np.linalg.norm(along), (A + C) * .998)
            short.append(np.linalg.norm(along) - far)
            along = unit(along)
            bend = knee - root
            bend = unit(bend - along * (bend @ along))
            x = (A * A - C * C + far * far) / (2 * far)
            knee2 = root + along * x + bend * np.sqrt(max(0, A * A - x * x))
            ankle2 = root + along * far
            d[th] = between_ways(knee - root, knee2 - root) @ d[th]
            d[sh] = between_ways(d[sh] @ (J[ft] - J[sh]), ankle2 - knee2) @ d[sh]
        turns.append([d[b] for b in BONES])
        hips.append(hip)
    print('  legs too short by', round(max(short), 3))
    return np.array(turns), np.array(hips), size


def quats(turns):
    return np.array([[(lambda q: [q.x, q.y, q.z, q.w])(Matrix(m.tolist()).to_quaternion()) for m in t] for t in turns])


def between(a, b, t):
    b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b)
    q = a * (1 - t) + b * t
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def sample(q, h, at):
    i = int(np.floor(at)); j = min(i + 1, len(q) - 1)
    return between(q[i], q[j], at - i), h[i] * (1 - at + i) + h[j] * (at - i)


told = {'bones': BONES, 'from': "Microsoft Rocketbox (MIT)", 'gaits': [], 'stands': {}}
clips = {name: clip(name) for name in [*GAITS, *STANDS.values()]}
hinge = hinges([f for name in GAITS for f in clips[name][1]])
pack = lambda a, by: base64.b64encode((np.clip(np.round(np.asarray(a) * by), -32767, 32767)).astype('<i2').tobytes()).decode()


def told_of(q, h, **more):
    return {**more, 'turns': pack(q, 32767), 'hips': pack(h, 16384)}


for name in GAITS:
    turns, hips, size = fitted(*clips[name], hinge)
    q, span = quats(turns), len(turns) - 1
    goes = hips[-1] - hips[0]
    goes[1] = 0
    # Where the left foot is furthest ahead of the right: the start of the stride.
    legs = [f['L Foot'][2, 3] - f['R Foot'][2, 3] for f in clips[name][1][:-1]]
    wave = np.fft.rfft(legs)[1]
    start = (np.angle(-wave) / (2 * np.pi) * -span) % span
    Q, H = [], []
    for k in range(STEPS):
        at = start + span * k / STEPS
        round_, at = divmod(at, span)
        a, h = sample(q, hips, at)
        Q.append(a), H.append(h - goes * at / span)
    H = np.array(H)
    H[:, [0, 2]] -= H[:, [0, 2]].mean(0)
    told['gaits'].append(told_of(Q, H, name=name, goes=round(float(np.linalg.norm(goes)), 4), takes=round(span / 30, 4), steps=STEPS))
    print('GAIT', name, 'goes', round(float(np.linalg.norm(goes)), 3), 'at', round(float(np.linalg.norm(goes)) * 30 / span, 2), 'm/s; hips', H[:, 1].min().round(3), H[:, 1].max().round(3))

base = None
for key, name in STANDS.items():
    turns, hips, size = fitted(*clips[name], hinge)
    q, n = quats(turns), len(turns)
    if key == 'idle':
        # A stretch of it that ends about as it starts.
        d, s, l = min((1 - np.abs((q[s] * q[s + l]).sum(-1)).mean() + np.linalg.norm(hips[s] - hips[s + l]), s, l) for s in range(30, n - 180, 5) for l in range(170, min(300, n - s), 5))
    else: d, s, l = 0, 0, n - 1
    steps = max(8, round(l / 5))
    Q, H = [], []
    for k in range(steps):
        a, h = sample(q, hips, s + l * k / steps)
        t = max(0, (k / steps - .8) / .2)
        if key == 'idle' and t and s + l * (k / steps - 1) >= 0:
            b, g = sample(q, hips, s + l * (k / steps - 1))
            a, h = between(a, b, t), h * (1 - t) + g * t
        Q.append(a), H.append(h)
    H = np.array(H)
    H[:, [0, 2]] -= H[0, [0, 2]] if key != 'idle' else H[:, [0, 2]].mean(0)
    told['stands'][key] = told_of(Q, H, name=name, takes=round(l / 30, 3), steps=steps)
    print('STAND', key, s, l, 'off by', round(float(d), 4), 'steps', steps, 'hips', H[:, 1].min().round(3), H[:, 1].max().round(3))
json.dump(told, open(OUT, 'w'))
