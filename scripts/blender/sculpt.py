"""People and horses in stone and bronze for the landmarks: each is worked out as a soft solid (limbs that
melt into one another, cloth with folds in it), turned to a mesh, and cut down to as many triangles as asked.

A person is 1 tall with feet at y 0, looking along +x, their left hand toward -z. A horse is 1 long (nose
to tail), looking along +x, feet at y 0.
"""
import math

import bpy
import numpy as np

TAU = math.tau
CACHE = {}


def melt(a, b, k):
    """The two solids as one, the seam between them filled k wide."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def limb(P, a, b, ra, rb):
    """How far each point is from a limb that narrows from ra at a to rb at b."""
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / max(1e-9, d @ d), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def egg(P, c, r):
    q = (P - np.array(c, float)) / np.array(r, float)
    n = np.linalg.norm(q, axis=-1)
    return (n - 1) * min(r)


def wing(P, root, out, long):
    """A wing half open from its root, reaching the way of out ( x, 0, z ) and up: one leaf, its edge cut in feathers."""
    o = np.array(out, float) / np.linalg.norm(out)
    q = P - np.array(root, float)
    u, v = q @ o, q[..., 1]
    w = q @ np.array((o[2], 0, -o[0])) + 0.10 * (u * u + v * v) / long
    r, a = np.hypot(u, v), np.arctan2(v, u)
    t = np.clip((a + 0.75) / 2.0, 0, 1)
    edge = long * (0.55 + 0.45 * t ** 0.7) + 0.022 * np.cos(a * 18)
    thick = 0.012 + 0.012 * (1 - np.clip(r / long, 0, 1)) + 0.004 * np.cos(a * 18)
    return np.maximum(np.maximum(np.abs(w) - thick, (r - edge) * 0.8), np.maximum((a - 1.25) * r, (-0.75 - a) * r)) * 0.9


def net(field, low, high, cell):
    """The surface where field( points ) is 0, as quads: a point in every cell it passes through."""
    n = [int(math.ceil((h - l) / cell)) + 1 for l, h in zip(low, high)]
    axes = [l + cell * np.arange(m) for l, m in zip(low, n)]
    P = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    v = field(P)
    shape = tuple(m - 1 for m in n)
    total, count = np.zeros(shape + (3,)), np.zeros(shape)
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    cut = lambda c: tuple(slice(o, o + s) for o, s in zip(c, shape))  # noqa: E731
    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = tuple(o + (q == axis) for q, o in enumerate(a))
            va, vb = v[cut(a)], v[cut(b)]
            on = (va < 0) != (vb < 0)
            t = np.where(on, va / np.where(va == vb, 1, va - vb), 0)
            total += on[..., None] * (P[cut(a)] + t[..., None] * (P[cut(b)] - P[cut(a)]))
            count += on
    live = count > 0
    index = np.full(shape, -1)
    index[live] = np.arange(live.sum())
    points = total[live] / count[live][:, None]
    faces = []
    for axis in range(3):
        u, w = (axis + 1) % 3, (axis + 2) % 3
        a = [slice(None)] * 3
        b = [slice(None)] * 3
        a[axis], b[axis] = slice(0, -1), slice(1, None)
        va, vb = v[tuple(a)], v[tuple(b)]
        where = np.argwhere((va < 0) != (vb < 0))
        for c in where:
            if c[u] == 0 or c[w] == 0 or c[u] > shape[u] - 1 or c[w] > shape[w] - 1:
                continue
            ring = []
            for du, dw in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
                o = c.copy()
                o[u] += du
                o[w] += dw
                ring.append(int(index[tuple(o)]))
            if min(ring) < 0:
                continue
            faces.append(ring if va[tuple(c)] < 0 else ring[::-1])
    return points, faces


def cutdown(points, faces, triangles):
    """The same surface in about that many triangles."""
    me = bpy.data.meshes.new("sculpt")
    me.from_pydata([tuple(p) for p in points], [], faces)
    o = bpy.data.objects.new("sculpt", me)
    bpy.context.scene.collection.objects.link(o)
    mod = o.modifiers.new("less", "DECIMATE")
    mod.ratio = min(1.0, triangles / (2 * len(faces)))
    mod.use_collapse_triangulate = True
    done = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    out = [tuple(v.co) for v in done.vertices], [tuple(p.vertices) for p in done.polygons]
    bpy.data.objects.remove(o)
    return out


# Where a person's joints are: ( forward, up, to their right ). What a pose leaves out is as in `stand`.
STAND = {
    "hips": (0, 0.52, 0.01), "chest": (0.0, 0.73, 0.0), "neck": (0.0, 0.835, 0.0), "head": (0.018, 0.925, 0.0),
    "arm_l": ((0.0, 0.80, -0.115), (-0.02, 0.64, -0.165), (0.06, 0.51, -0.17)),
    "arm_r": ((0.0, 0.80, 0.115), (-0.03, 0.645, 0.17), (0.03, 0.50, 0.175)),
    "leg_l": ((0.0, 0.50, -0.046), (0.045, 0.28, -0.075), (-0.02, 0.05, -0.085)),
    "leg_r": ((0.0, 0.50, 0.048), (0.005, 0.27, 0.065), (0.0, 0.05, 0.065)),
}
POSES = {
    # In a long gown, one hand at the breast, the other holding its cloth.
    "robe": {"robe": 1, "arm_l": ((0, 0.80, -0.11), (0.0, 0.645, -0.17), (0.12, 0.70, -0.06)), "arm_r": ((0, 0.80, 0.11), (-0.03, 0.64, 0.17), (0.09, 0.56, 0.17))},
    "veil": {"robe": 1, "veil": 1, "arm_l": ((0, 0.80, -0.11), (0.0, 0.65, -0.16), (0.12, 0.66, -0.04)), "arm_r": ((0, 0.80, 0.11), (0.0, 0.65, 0.16), (0.12, 0.67, 0.03))},
    # The same, one arm lifted to show the way or to bless.
    "bless": {"robe": 1, "arm_l": ((0, 0.80, -0.11), (0.02, 0.655, -0.17), (0.13, 0.60, -0.10)), "arm_r": ((0, 0.805, 0.11), (0.09, 0.76, 0.2), (0.17, 0.90, 0.22))},
    # Victory: a gown, an arm lifted with a wreath, wings half open.
    "victory": {"robe": 1, "wings": 1, "arm_l": ((0, 0.80, -0.11), (0.02, 0.655, -0.17), (0.13, 0.60, -0.12)), "arm_r": ((0, 0.805, 0.11), (0.08, 0.81, 0.19), (0.14, 0.97, 0.17))},
    # A mantle about the hips, bare above, a staff's arm held out before him.
    "god": {"wrap": 1, "beard": 1, "strong": 1.18, "arm_l": ((0, 0.805, -0.13), (0.07, 0.73, -0.235), (0.21, 0.74, -0.25)), "arm_r": ((0, 0.80, 0.13), (-0.06, 0.66, 0.22), (0.05, 0.56, 0.16)),
            "leg_l": ((0, 0.50, -0.06), (0.09, 0.30, -0.09), (0.03, 0.06, -0.10))},
    # Striding, one arm thrown up, the other back.
    "stride": {"strong": 1.12, "beard": 1, "chest": (0.03, 0.725, 0), "neck": (0.05, 0.83, 0), "head": (0.075, 0.915, 0.01),
               "arm_l": ((0.03, 0.795, -0.125), (0.13, 0.85, -0.21), (0.21, 0.98, -0.19)), "arm_r": ((0.02, 0.79, 0.125), (-0.07, 0.68, 0.22), (0.01, 0.58, 0.27)),
               "leg_l": ((0.0, 0.50, -0.06), (0.15, 0.33, -0.08), (0.13, 0.08, -0.09)), "leg_r": ((0, 0.50, 0.06), (-0.05, 0.27, 0.08), (-0.18, 0.07, 0.08))},
    # Bare, his weight on one leg.
    "nude": {"strong": 1.05, "arm_l": ((0, 0.80, -0.12), (-0.02, 0.65, -0.18), (0.05, 0.78, -0.13)), "head": (0.02, 0.925, -0.012)},
    # A soldier or a king in a short tunic and a cloak, a hand on his hip.
    "cloak": {"tunic": 1, "cloak": 1, "strong": 1.06, "arm_r": ((0, 0.80, 0.12), (-0.05, 0.66, 0.21), (0.03, 0.56, 0.11)), "arm_l": ((0, 0.80, -0.12), (0.05, 0.68, -0.2), (0.16, 0.72, -0.2))},
    # A smith in his apron, leaning back with a long hammer in both hands.
    "smith": {"wrap": 1, "strong": 1.16, "chest": (-0.03, 0.725, 0.0), "neck": (-0.035, 0.83, 0.0), "head": (-0.01, 0.915, 0.0),
              "arm_l": ((-0.02, 0.80, -0.12), (0.08, 0.69, -0.13), (0.19, 0.70, -0.02)), "arm_r": ((-0.02, 0.80, 0.12), (0.02, 0.65, 0.16), (0.12, 0.60, 0.05)),
              "leg_l": ((0.0, 0.50, -0.05), (0.13, 0.31, -0.07), (0.12, 0.06, -0.08)), "leg_r": ((0, 0.50, 0.05), (-0.05, 0.28, 0.08), (-0.17, 0.06, 0.09))},
    # On horseback.
    "ride": {"tunic": 1, "cloak": 0.6, "arm_r": ((0, 0.80, 0.12), (0.09, 0.73, 0.2), (0.24, 0.78, 0.17)), "arm_l": ((0, 0.80, -0.12), (0.02, 0.65, -0.17), (0.14, 0.60, -0.08)),
             "leg_l": ((0.0, 0.50, -0.07), (0.17, 0.40, -0.17), (0.10, 0.17, -0.19)), "leg_r": ((0, 0.50, 0.07), (0.17, 0.40, 0.17), (0.10, 0.17, 0.19))},
}


def body(pose, plain=False):
    J = {**STAND, **pose}
    ripple = 0.0 if plain else 1.0
    q = J.get("strong", 1.0)

    def field(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        hips, chest, neck, head = J["hips"], J["chest"], J["neck"], J["head"]
        d = egg(P, (chest[0], chest[1] + 0.005, chest[2]), (0.06 * q, 0.1, 0.092 * q))
        d = melt(d, egg(P, (hips[0], hips[1] + 0.02, hips[2]), (0.058, 0.065, 0.07)), 0.05)
        d = melt(d, limb(P, hips, chest, 0.069, 0.07), 0.03)
        for e in (-1, 1):
            d = melt(d, egg(P, (chest[0] + 0.042 * q, chest[1] + 0.022, chest[2] + e * 0.043), (0.024, 0.032, 0.038)), 0.016)
        d = melt(d, limb(P, (chest[0], chest[1] + 0.03, chest[2]), neck, 0.05, 0.027), 0.025)
        d = melt(d, limb(P, neck, (head[0] - 0.012, head[1], head[2]), 0.026, 0.026), 0.01)
        # A face with its nose and brow, hair behind and round it.
        d = melt(d, egg(P, head, (0.05, 0.062, 0.041)), 0.006)
        d = melt(d, egg(P, (head[0] + 0.05, head[1] - 0.004, head[2]), (0.014, 0.016, 0.008)), 0.01)
        d = melt(d, egg(P, (head[0] - 0.014, head[1] + 0.016, head[2]), (0.054, 0.056, 0.05)) + 0.004 * ripple * np.sin(y * 260 + z * 120), 0.008)
        if J.get("beard"):
            d = melt(d, egg(P, (head[0] + 0.03, head[1] - 0.052, head[2]), (0.026, 0.036, 0.03)) + 0.003 * np.sin(z * 300), 0.008)
        trunk = d
        for side in ("l", "r"):
            a, b, c = J["arm_" + side]
            d = melt(d, egg(P, (a[0], a[1] - 0.012, a[2]), (0.038 * q, 0.044 * q, 0.036 * q)), 0.025)
            d = melt(d, limb(P, a, b, 0.032 * q, 0.026 * q), 0.015)
            d = melt(d, limb(P, b, c, 0.03 * q, 0.019), 0.012)
            e = [c[i] + (c[i] - b[i]) * 0.22 for i in range(3)]
            d = melt(d, limb(P, c, e, 0.02, 0.017), 0.01)
            a, b, c = J["leg_" + side]
            d = melt(d, limb(P, a, b, 0.056 * q, 0.038), 0.025)
            d = melt(d, limb(P, b, c, 0.042 * q, 0.022), 0.014)
            m = [b[i] + (c[i] - b[i]) * 0.3 for i in range(3)]
            d = melt(d, egg(P, (m[0] - 0.012, m[1], m[2]), (0.036 * q, 0.075, 0.034 * q)), 0.02)
            d = melt(d, limb(P, (c[0] - 0.01, c[1] - 0.028, c[2]), (c[0] + 0.075, c[1] - 0.034, c[2] + (c[2] > 0) * 0.02 - (c[2] < 0) * 0.02), 0.024, 0.016), 0.02)
        if J.get("wings"):
            for e in (-1, 1):
                d = melt(d, wing(P, (chest[0] - 0.05, 0.79, e * 0.035), (-0.42, 0, e), 0.52), 0.012)
        turn = np.arctan2(z, x)

        def skirt(top, foot, r0, r1, folds, deep, lean=0.0):
            """Cloth hung from top to foot: r0 wide there, r1 at the hem, its folds deeper toward it."""
            t = np.clip((top - y) / (top - foot), 0, 1)
            r = r0 + (r1 - r0) * t ** 0.8
            wave = ripple * np.sin(turn * folds + 1.7 * np.sin(turn * 2 + y * 5) + y * 7) * deep * (0.25 + 0.75 * t)
            out = np.sqrt((x - lean * t) ** 2 * 1.25 + z ** 2) - r - wave
            return np.maximum(out * 0.8, np.maximum(y - top - 0.01, foot - y))
        if J.get("robe"):
            d = melt(d, skirt(0.66, 0.012, 0.07, 0.125, 8, 0.02), 0.02)
            # A mantle from one shoulder across to the other hip, a fall of it down the side.
            if plain:
                return melt(d, limb(P, (0.0, 0.83, 0.1), (0.03, 0.56, -0.11), 0.03, 0.04), 0.02)
            across = np.abs((y - 0.70) * 0.80 - (z) * 0.60) - 0.055
            over = np.maximum(np.minimum(trunk - 0.018, 1), across) + 0.006 * np.sin((y + z) * 95)
            d = melt(d, np.maximum(over, np.maximum(0.54 - y, y - 0.86)), 0.008)
            d = melt(d, limb(P, (0.04, 0.66, -0.09), (0.05, 0.28, -0.11), 0.026, 0.036) + 0.009 * np.sin(z * 170 + x * 90), 0.02)
            if J.get("veil"):
                d = melt(d, egg(P, (head[0] - 0.026, head[1] - 0.02, 0), (0.05, 0.085, 0.058)), 0.012)
        if J.get("wrap"):
            d = melt(d, skirt(0.56, 0.17, 0.08, 0.12, 7, 0.02, 0.03), 0.02)
            d = melt(d, limb(P, (0.05, 0.55, -0.10), (0.03, 0.56, 0.12), 0.032, 0.036) + 0.008 * np.sin(y * 210 + z * 60), 0.015)
            # And the end of it blown out behind him.
            d = melt(d, limb(P, (-0.05, 0.56, 0.12), (-0.13, 0.72, 0.24), 0.04, 0.05) + 0.012 * np.sin(y * 90 + z * 60), 0.03)
            d = melt(d, limb(P, (-0.13, 0.72, 0.24), (-0.10, 0.86, 0.17), 0.05, 0.02) + 0.01 * np.sin(y * 90 + z * 60), 0.03)
        if J.get("tunic"):
            d = melt(d, skirt(0.57, 0.33, 0.08, 0.115, 11, 0.009), 0.015)
        if J.get("cloak"):
            low = 0.12 if J["cloak"] == 1 else 0.42
            t = np.clip((0.82 - y) / (0.82 - low), 0, 1)
            back = np.abs(x + 0.065 + 0.05 * t + 0.6 * z ** 2 + 0.011 * np.sin(z * 75 + y * 6)) - 0.013
            d = melt(d, np.maximum(back * 0.8, np.maximum(np.abs(z) - 0.10 - 0.07 * t, np.maximum(y - 0.83, low - y))), 0.02)
        return d
    if J.get("wings"):
        return field, (-0.36, -0.02, -0.56), (0.30, 1.3, 0.56)
    return field, (-0.26, -0.02, -0.33), (0.30, 1.08, 0.33)


def beast(pose):
    """A horse: `rear` how high its forehand is thrown (0 to 1), `fish` for a sea horse's fins."""
    up = pose.get("rear", 0.0)
    a = up * 0.75
    c, s = math.cos(a), math.sin(a)

    def T(x, y, z=0.0):  # (Turned about its haunches.)
        dx, dy = x + 0.24, y - 0.47
        return (-0.24 + dx * c - dy * s, 0.47 + dx * s + dy * c, z)
    lifted = pose.get("lift", 0.0)

    def field(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        d = melt(limb(P, T(-0.24, 0.52), T(0.17, 0.515), 0.088, 0.09), limb(P, T(-0.12, 0.478), T(0.06, 0.462), 0.098, 0.105), 0.05)
        d = melt(d, egg(P, T(-0.25, 0.53), (0.115, 0.115, 0.1)), 0.03)
        d = melt(d, egg(P, T(0.17, 0.52), (0.1, 0.125, 0.088)), 0.03)
        # An arched neck, a long head bent to it, ears.
        n = [T(0.2, 0.58), T(0.29, 0.72), T(0.33, 0.82), T(0.36, 0.83)]
        d = melt(d, limb(P, n[0], n[1], 0.092, 0.062), 0.03)
        d = melt(d, limb(P, n[1], n[2], 0.064, 0.05), 0.02)
        poll, nose = np.array(n[3]), np.array(T(0.36, 0.83)) + np.array((0.115 * math.cos(a * 0.4), -0.135, 0))
        d = melt(d, limb(P, poll, nose, 0.047, 0.027), 0.02)
        d = melt(d, limb(P, poll * 0.7 + nose * 0.3 - np.array((0.02, 0.02, 0)), nose * 0.6 + poll * 0.4, 0.04, 0.02), 0.02)
        for e in (-1, 1):
            d = melt(d, limb(P, poll + np.array((-0.01, 0.03, e * 0.024)), poll + np.array((-0.005, 0.085, e * 0.03)), 0.014, 0.004), 0.006)
        # The mane: locks thrown to one side.
        for i in range(7):
            t = i / 6
            m = np.array(n[0]) * (1 - t) + np.array(n[2]) * t + np.array((-0.055 * (1 - 0.3 * t), 0.035, 0))
            d = melt(d, limb(P, m, m + np.array((-0.035, -0.055 - 0.02 * math.sin(i * 2), 0.045)), 0.026, 0.012), 0.01)
        d = melt(d, limb(P, poll + np.array((0, 0.03, 0)), poll + np.array((0.045, -0.01, 0.012)), 0.018, 0.008), 0.01)
        # Legs: ( shoulder or hip, knee or hock, fetlock, hoof ).
        fore = [(T(0.17, 0.45, e * 0.055), T(0.2 + 0.10 * k, 0.27 + 0.13 * k, e * 0.06), T(0.19 + 0.02 * k, 0.09 + 0.14 * k, e * 0.06), T(0.215 + 0.0 * k, 0.03 + 0.13 * k, e * 0.06)) for e, k in ((1, max(lifted, up)), (-1, up * 0.6))]
        hind = [((-0.24, 0.47, e * 0.06), (-0.22 - 0.02 * k, 0.33, e * 0.07), (-0.325 + 0.03 * k, 0.22, e * 0.065), (-0.30 + 0.06 * k, 0.07, e * 0.065), (-0.275 + 0.06 * k, 0.03, e * 0.065)) for e, k in ((1, 0), (-1, 1))]
        for q in fore:
            d = melt(d, limb(P, q[0], q[1], 0.055, 0.03), 0.03)
            d = melt(d, limb(P, q[1], q[2], 0.028, 0.018), 0.01)
            d = melt(d, limb(P, q[2], q[3], 0.02, 0.028), 0.008)
        if not pose.get("fish"):
            for q in hind:
                d = melt(d, limb(P, q[0], q[1], 0.085, 0.05), 0.03)
                d = melt(d, limb(P, q[1], q[2], 0.05, 0.026), 0.015)
                d = melt(d, limb(P, q[2], q[3], 0.026, 0.018), 0.01)
                d = melt(d, limb(P, q[3], q[4], 0.02, 0.028), 0.008)
        d = melt(d, limb(P, (-0.33, 0.55, 0), (-0.42, 0.50, 0.01), 0.03, 0.036), 0.02)
        d = melt(d, limb(P, (-0.42, 0.50, 0.01), (-0.44, 0.27, 0.02), 0.038, 0.014) + 0.004 * np.sin(z * 200 + y * 40), 0.02)
        if pose.get("wings"):
            for e in (-1, 1):
                d = melt(d, wing(P, T(0.10, 0.58, e * 0.07), (-1.0, 0, e * 0.45), 0.54), 0.02)
        return d
    return field, (-0.62, -0.02, -0.36 if pose.get("wings") else -0.16), (0.56, 1.3 if up or pose.get("wings") else 1.0, 0.36 if pose.get("wings") else 0.16)


BEASTS = {"stand": {}, "walk": {"lift": 0.8}, "rear": {"rear": 1.0}, "sea": {"rear": 0.8, "wings": 1, "fish": 1}, "wings": {"rear": 0.6, "wings": 1}}


def shape(kind, pose, triangles):
    key = (kind, pose, triangles)
    if key not in CACHE:
        field, low, high = body(POSES[pose], triangles < 250) if kind == "person" else beast(BEASTS[pose])
        fine = 0.0125 if triangles < 250 else 0.0105 if kind == "person" else 0.0125
        CACHE[key] = cutdown(*net(field, low, high, fine), triangles)
    return CACHE[key]


def place(k, m, kind, pose, at, size, turn=0.0, triangles=260, mirror=False, angle=62):
    """Stand one in the model: size its height (a person) or its length (a horse), looking along its turn."""
    points, faces = shape(kind, pose, triangles)
    c, s, e = math.cos(turn) * size, math.sin(turn) * size, -1 if mirror else 1
    verts = [(at[0] + x * c - z * e * s, at[1] + y * size, at[2] + x * s + z * e * c) for x, y, z in points]
    k.add(m, verts, [f[::e] for f in faces], angle)


def facing_of(at, turn):
    """Which way someone stands: as said, else out from the wall whose frame the spot was worked out in."""
    if turn is not None:
        return turn
    out = getattr(at, "out", None)
    return math.atan2(out[1], out[0]) if out else 0.0


STONE = ("robe", "bless", "veil", "robe", "cloak", "bless")


def someone(k, m, at, tall, turn=None, pose=None, triangles=200, mirror=None):
    """A statue; with no pose or side said, one of several by where it stands, so no two neighbours are the same."""
    pick = int(abs(at[0] * 7.3 + at[1] * 3.1 + at[2] * 5.7) * 10)
    few = triangles < 300  # (A veil or a cloak needs more than that to be read.)
    place(k, m, "person", pose or (STONE[pick % 2] if few else STONE[pick % len(STONE)]), at, tall, facing_of(at, turn), triangles, bool(pick // 7 % 2) if mirror is None else mirror)


def steed(k, m, at, long, turn=None, pose="walk", triangles=420, mirror=False):
    place(k, m, "horse", pose, at, long, facing_of(at, turn), triangles, mirror)
