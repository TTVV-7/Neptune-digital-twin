"""The statues that stand wherever the map has one and City Drive has no model of its own for it: nobody in particular,
each on its plinth. python statues.py OUT.glb [preview]
Metres, on the ground, looking along +z. The figure is white (the game tints it bronze, green bronze or stone); the
plinth's in its own granite."""
import json
import math
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402
import numpy as np  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from sculpt import cutdown, egg, limb, melt, net, place  # noqa: E402
from beasts import lion  # noqa: E402

AHEAD = math.pi / 2
MADE = {}
# Joints as in sculpt.py ( forward, up, to their right ), someone 1 tall.
SUITS = {
    # A statesman in a long coat, one hand at his lapel, the other at his side with a roll of papers.
    "coat": {"skirt": 0.30, "beard": 1, "roll": 1, "arm_l": ((0, 0.795, -0.108), (-0.02, 0.645, -0.165), (0.098, 0.715, -0.075)), "arm_r": ((0, 0.795, 0.108), (-0.03, 0.635, 0.155), (0.025, 0.49, 0.16)),
             "leg_l": ((0, 0.49, -0.045), (0.055, 0.28, -0.07), (0.06, 0.05, -0.08)), "leg_r": ((0, 0.49, 0.045), (0, 0.27, 0.06), (-0.02, 0.05, 0.065))},
    # Speaking, an arm held out, a cloak off his shoulders.
    "speaks": {"skirt": 0.36, "cape": 1, "arm_l": ((0, 0.795, -0.108), (-0.03, 0.645, -0.15), (0.03, 0.51, -0.135)), "arm_r": ((0, 0.795, 0.108), (0.07, 0.70, 0.19), (0.2, 0.755, 0.2)),
               "leg_l": ((0, 0.49, -0.045), (0.075, 0.28, -0.07), (0.075, 0.05, -0.08)), "leg_r": ((0, 0.49, 0.045), (-0.01, 0.27, 0.06), (-0.04, 0.05, 0.07))},
    # Sat with a book on his knees.
    "sits": {"skirt": 0.27, "beard": 1, "sat": 0.165, "arm_l": ((0, 0.63, -0.108), (0.0, 0.475, -0.165), (0.145, 0.43, -0.07)), "arm_r": ((0, 0.63, 0.108), (0.0, 0.475, 0.165), (0.15, 0.42, 0.085)),
             "leg_l": ((0.0, 0.335, -0.05), (0.225, 0.33, -0.08), (0.205, 0.05, -0.08)), "leg_r": ((0.0, 0.335, 0.05), (0.23, 0.33, 0.08), (0.26, 0.05, 0.085))},
    # An officer, a hand on his hip and the other on the hilt of a sword stood before him.
    "soldier": {"skirt": 0.40, "cape": 1, "sword": 1, "arm_l": ((0, 0.795, -0.108), (-0.045, 0.655, -0.2), (0.04, 0.575, -0.115)), "arm_r": ((0, 0.795, 0.108), (0.0, 0.645, 0.17), (0.135, 0.575, 0.115)),
                "leg_l": ((0, 0.49, -0.045), (0.06, 0.28, -0.075), (0.065, 0.05, -0.085)), "leg_r": ((0, 0.49, 0.045), (0, 0.27, 0.065), (-0.02, 0.05, 0.075))},
    # In the saddle, one hand on the reins, the other showing the way.
    "rides": {"skirt": 0.40, "cape": 0.45, "arm_l": ((0, 0.795, -0.108), (0.0, 0.65, -0.165), (0.14, 0.62, -0.06)), "arm_r": ((0, 0.795, 0.108), (0.08, 0.72, 0.2), (0.225, 0.78, 0.2)),
              "leg_l": ((0.0, 0.50, -0.06), (0.165, 0.405, -0.16), (0.09, 0.17, -0.185)), "leg_r": ((0, 0.50, 0.06), (0.165, 0.405, 0.16), (0.09, 0.17, 0.185))},
    # A woman in a long dress and a shawl, a book held to her.
    "dress": {"dress": 1, "arm_l": ((0, 0.79, -0.092), (-0.01, 0.65, -0.14), (0.1, 0.655, -0.03)), "arm_r": ((0, 0.79, 0.092), (-0.02, 0.64, 0.14), (0.06, 0.53, 0.115))},
}


def head(P, at, beard=False, bun=False):
    """A head with brow, sockets, nose, jaw, ears and combed hair, looking along +x."""
    x, y, z = P[..., 0] - at[0], P[..., 1] - at[1], P[..., 2] - at[2]
    Q = np.stack([x, y, z], -1)
    d = egg(Q, (-0.004, 0.012, 0), (0.054, 0.052, 0.043))
    d = melt(d, egg(Q, (0.014, -0.028, 0), (0.034, 0.038, 0.032)), 0.018)
    for e in (-1, 1):
        d = -melt(-d, egg(Q, (0.05, 0.004, e * 0.018), (0.012, 0.008, 0.011)), 0.006)
        d = melt(d, egg(Q, (-0.004, -0.004, e * 0.043), (0.01, 0.015, 0.006)), 0.004)
        d = melt(d, limb(Q, (0.045, 0.014, e * 0.006), (0.036, 0.013, e * 0.029), 0.007, 0.005), 0.005)
    d = melt(d, limb(Q, (0.049, 0.008, 0), (0.058, -0.013, 0), 0.005, 0.0085), 0.006)
    d = melt(d, limb(Q, (0.046, -0.03, -0.009), (0.046, -0.03, 0.009), 0.005, 0.005), 0.005)
    d = melt(d, egg(Q, (0.038, -0.052, 0), (0.013, 0.011, 0.015)), 0.01)
    # Hair: a cap over the crown and back, parted at one side, in locks.
    lock = 0.0025 * np.sin(z * 330 + x * 90) + 0.002 * np.sin(y * 260 + x * 200)
    cap = np.maximum(egg(Q, (-0.012, 0.018, 0), (0.057, 0.055, 0.05)) + lock, x - 0.036 - 0.9 * np.abs(z + 0.012) * (y < 0.05) + 1.6 * np.maximum(0, 0.036 - y))
    d = melt(d, cap, 0.004)
    if bun:
        d = melt(d, egg(Q, (-0.062, 0.02, 0), (0.026, 0.028, 0.028)) + lock, 0.006)
    if beard:
        chin = egg(Q, (0.028, -0.055, 0), (0.028, 0.035, 0.032)) + 0.003 * np.sin(z * 420 + y * 80)
        d = melt(d, chin, 0.006)
        for e in (-1, 1):
            d = melt(d, limb(Q, (0.052, -0.024, e * 0.003), (0.042, -0.032, e * 0.022), 0.0075, 0.004), 0.003)
    return d


def suited(J):
    """Someone in clothes with some weight to them: sleeves, lapels, trousers over the shoe."""
    sat = J.get("sat", 0.0)

    def field(P):
        x, y, z = P[..., 0], P[..., 1] + sat, P[..., 2]
        T = np.stack([x, y, z], -1)
        woman = J.get("dress")
        q = 0.86 if woman else 1.0
        d = egg(T, (-0.004, 0.725, 0), (0.07 * q, 0.115, 0.1 * q))
        d = melt(d, egg(T, (0.004, 0.60, 0), (0.066 * (0.84 if woman else 1), 0.09, 0.078 * (0.8 if woman else 1))), 0.04)
        for e in (-1, 1):
            d = melt(d, limb(T, (-0.008, 0.835, e * 0.03), (0, 0.80, e * 0.098 * q), 0.03, 0.04 * q), 0.03)
        if woman:
            d = melt(d, egg(T, (0.045, 0.735, 0), (0.035, 0.035, 0.07)), 0.03)
        d = melt(d, limb(T, (-0.004, 0.83, 0), (0.004, 0.885, 0), 0.031 * q, 0.027 * q), 0.012)
        d = melt(d, head(T, (0.012, 0.935, 0), J.get("beard"), woman), 0.006)
        turn = np.arctan2(z, x)
        if woman:
            t = np.clip((0.60 - y) / 0.59, 0, 1)
            r = 0.062 + 0.085 * t ** 0.75 + 0.012 * np.sin(turn * 9 + 1.3 * np.sin(turn * 2)) * t
            d = melt(d, np.maximum((np.sqrt((x + 0.02 * t) ** 2 * 1.1 + z ** 2) - r) * 0.85, np.maximum(y - 0.62, 0.006 - y)), 0.03)
            # A shawl over both arms, its two ends hanging in front.
            shawl = np.maximum(np.sqrt((x * 1.25) ** 2 + z ** 2) - 0.055 - 0.42 * (0.86 - y) + 0.005 * np.sin(turn * 14), np.maximum(y - 0.85, 0.70 + 0.12 * np.clip(x / 0.08, 0, 1) - y))
            d = melt(d, shawl * 0.85, 0.012)
            for e in (-1, 1):
                d = melt(d, limb(T, (0.068, 0.80, e * 0.03), (0.092, 0.44, e * 0.055), 0.018, 0.024) + 0.004 * np.sin(z * 260), 0.01)
        else:
            # His coat below the waist, open in front, then collar, lapels and buttons.
            foot, top = J["skirt"] + sat, 0.64
            t = np.clip((top - y) / 0.34, 0, 1)
            r = 0.076 + 0.036 * t + 0.0045 * np.sin(turn * 7) * t
            shell = np.maximum(np.sqrt((x * 1.12 + 0.012 * t) ** 2 + z ** 2) - r, np.maximum(y - top, foot - y))
            d = melt(d, np.maximum(shell, np.minimum(0.006 + 0.075 * np.clip((0.58 - y) / 0.28, 0, 1) - np.abs(z), x - 0.02)), 0.012)
            for e in (-1, 1):
                d = melt(d, limb(T, (0.046, 0.835, e * 0.034), (0.078, 0.665, e * 0.007), 0.014, 0.007), 0.005)
                d = melt(d, limb(T, (-0.034, 0.862, e * 0.014), (0.03, 0.846, e * 0.032), 0.013, 0.012), 0.006)
            d = melt(d, limb(T, (0.044, 0.845, -0.012), (0.044, 0.845, 0.012), 0.009, 0.009), 0.004)
        if J.get("cape"):
            low = 0.16 if J["cape"] == 1 else J["cape"]
            t = np.clip((0.84 - y) / 0.66, 0, 1)
            back = np.abs(x + 0.075 + 0.06 * t + 0.5 * z ** 2 - 4.2 * np.maximum(0, np.abs(z) - 0.1) ** 1.5 + 0.012 * t * np.sin(z * 70)) - 0.015
            d = melt(d, np.maximum(back * 0.75, np.maximum(np.abs(z) - 0.115 - 0.06 * t, np.maximum(y - 0.85, low - y))), 0.02)
        for side in ("l", "r"):
            a, b, c = (np.array(v, float) for v in J["arm_" + side])
            d = melt(d, limb(P, a, b, 0.043 * q, 0.036 * q), 0.02)
            d = melt(d, limb(P, b, c, 0.036 * q, 0.031 * q) + 0.002 * np.sin(y * 160), 0.012)
            u = (c - b) / np.linalg.norm(c - b)
            d = melt(d, limb(P, c - u * 0.012, c + u * 0.002, 0.034 * q, 0.034 * q), 0.004)
            d = melt(d, limb(P, c + u * 0.012, c + u * 0.042, 0.021, 0.021), 0.004)
            d = melt(d, limb(P, c + u * 0.045, c + u * 0.066, 0.017, 0.012), 0.008)
            if not woman:
                a, b, c = (np.array(v, float) for v in J["leg_" + side])
                d = melt(d, limb(P, a, b, 0.056, 0.044), 0.02)
                d = melt(d, limb(P, b, c - np.array((0, 0.012, 0)), 0.043, 0.036) + 0.002 * np.sin(y * 140), 0.015)
                e = 0.02 if c[2] > 0 else -0.02
                d = melt(d, limb(P, c + np.array((-0.012, -0.028, 0)), c + np.array((0.078, -0.034, e)), 0.025, 0.017), 0.008)
        if J.get("roll"):
            c = np.array(J["arm_r"][2])
            d = melt(d, limb(P, c + np.array((-0.05, -0.05, 0.0)), c + np.array((0.085, -0.03, 0.0)), 0.013, 0.013), 0.003)
        if J.get("sword"):
            c = np.array(J["arm_r"][2]) + np.array((0.03, 0, -0.02))
            d = melt(d, limb(P, c + np.array((0, 0.03, 0)), np.array((c[0] + 0.03, 0.01, c[2])), 0.012, 0.007), 0.003)
            d = melt(d, limb(P, c + np.array((0, -0.02, -0.045)), c + np.array((0, -0.02, 0.045)), 0.008, 0.008), 0.003)
        if woman:
            c = np.array(J["arm_l"][2])
            b = np.abs(P - c - np.array((0.012, 0.012, 0.035))) - np.array((0.012, 0.052, 0.036))
            d = np.minimum(d, np.max(b, axis=-1))
        return np.maximum(d, -P[..., 1])
    return field


def cloth(k, m, pose, at, size, triangles):
    if pose not in MADE:
        MADE[pose] = cutdown(*net(suited(SUITS[pose]), (-0.24, -0.015, -0.27), (0.34, 1.03, 0.28), 0.0078), triangles)
    points, faces = MADE[pose]
    k.add(m, [(at[0] - z * size, at[1] + y * size, at[2] + x * size) for x, y, z in points], faces, 62)


def plinth(k, m, w, d, h, steps=1):
    """A block with its base and cap moulded, on steps. Returns the height of its top."""
    y = 0.0
    for i in range(steps):
        out = 0.34 * (steps - i)
        k.box(m, (w + 0.36 + out * 2, 0.16 + (0.3 if i == 0 else 0), d + 0.36 + out * 2), (0, y - (0.3 if i == 0 else 0), 0))
        y += 0.16
    k.box(m, (w + 0.32, 0.22, d + 0.32), (0, y, 0))
    k.box(m, (w + 0.32, 0.1, d + 0.32), (0, y + 0.22, 0), taper=(w + 0.02) / (w + 0.32))
    k.box(m, (w, h - 0.5, d), (0, y + 0.3, 0), taper=0.95)
    top = y + h - 0.2
    k.box(m, (w * 0.95, 0.1, d * 0.95), (0, top, 0), taper=1.16)
    k.box(m, (w * 1.12, 0.1, d * 1.12), (0, top + 0.1, 0))
    return top + 0.2


def tablet(k, m, w, h, y, z):
    k.box(m, (w, h, 0.03), (0, y, z))


def build():
    fig, stone, dark = mat("figure", 0xFFFFFF, 0.6), mat("granite", 0xC2BAAE, 0.85), mat("dark", 0x5C5651, 0.7)
    out = []

    def one(name, make, floor=0.4):
        k = Kit()
        make(k)
        o = k.node(name, 1.6, floor, 24)
        # (Every face looking out: the game lights a figure by its normals as they are, not by the side seen.)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
        out.append(o)

    def standing(pose, tall=2.3, tris=1500, high=1.9, wide=1.05, steps=1):
        def make(k):
            top = plinth(k, stone, wide, wide, high, steps)
            k.box(fig, (0.86 * wide, 0.07, 0.86 * wide), (0, top, 0))
            if pose in SUITS:
                cloth(k, fig, pose, (0, top + 0.05, 0), tall, tris)
            else:
                place(k, fig, "person", pose, (0, top + 0.05, 0), tall, AHEAD, tris)
            tablet(k, dark, wide * 0.6, 0.45, top - 1.15, wide / 2 - 0.015)
        return make
    one("coat", standing("coat", 2.3, 2400))
    one("speaks", standing("speaks", 2.4, 2400, 2.4, 1.15, 2))
    one("dress", standing("dress", 2.1, 2000, 1.5))
    one("saint", standing("bless", 2.1, 1500, 1.7))
    one("soldier", standing("soldier", 2.3, 2500, 2.1))

    def sits(k):
        top = plinth(k, stone, 1.35, 1.5, 1.35, 1)
        k.box(fig, (1.15, 0.07, 1.3), (0, top, 0.0))
        cloth(k, fig, "sits", (0, top + 0.05, -0.12), 2.35, 2400)
        k.box(fig, (0.95, 0.66, 0.72), (0, top + 0.05, -0.3))
        k.box(fig, (0.95, 1.0, 0.12), (0, top + 0.7, -0.62), taper=0.86)
        for e in (-1, 1):
            k.box(fig, (0.1, 0.3, 0.68), (e * 0.45, top + 0.7, -0.28))
        k.box(fig, (0.46, 0.05, 0.32), (0, top + 0.97, 0.26))
        tablet(k, dark, 0.8, 0.4, top - 0.85, 0.74)
    one("sits", sits)

    def bust(k):
        k.box(stone, (0.8, 0.45, 0.8), (0, -0.3, 0))
        k.box(stone, (0.5, 1.35, 0.5), (0, 0.15, 0), taper=0.88)
        k.box(stone, (0.6, 0.08, 0.6), (0, 1.5, 0))
        k.turned(fig, [(0.15, 1.58), (0.13, 1.62), (0.075, 1.68), (0.09, 1.76), (0.01, 1.76)], 12)
        # Head and shoulders: the coat's figure, cut off at the breast and the arms.
        points, faces = shape_bust()
        s = 2.35
        verts = [(-z * s, 1.75 + (y - 0.70) * s, x * s) for x, y, z in points]
        k.add(fig, verts, faces, 62)
        tablet(k, dark, 0.32, 0.28, 0.95, 0.238)
    one("bust", bust)

    def rider(k):
        top = plinth(k, stone, 1.55, 3.3, 2.7, 2)
        k.box(fig, (1.3, 0.09, 3.0), (0, top, 0))
        place(k, fig, "horse", "walk", (0, top + 0.07, 0.1), 3.35, AHEAD, 2100)
        cloth(k, fig, "rides", (0, top + 0.07 + 0.62 * 3.35 - 0.47 * 2.35, 0.02), 2.35, 2300)
        for e in (-1, 1):
            k.box(dark, (0.03, 0.8, 1.7), (e * 0.765, top - 1.8, 0))
    one("rider", rider)

    # A garden's stone urn on its pedestal.
    def urn(k):
        k.box(stone, (0.95, 0.45, 0.95), (0, -0.3, 0))
        k.box(stone, (0.68, 0.8, 0.68), (0, 0.15, 0), taper=0.92)
        k.box(stone, (0.8, 0.08, 0.8), (0, 0.95, 0))
        k.turned(fig, [(0.24, 1.03), (0.24, 1.08), (0.1, 1.15), (0.09, 1.21), (0.24, 1.3), (0.37, 1.45), (0.41, 1.62), (0.37, 1.8), (0.3, 1.9), (0.31, 1.97), (0.43, 2.05), (0.43, 2.09), (0.33, 2.07), (0.27, 1.95), (0.01, 1.9)], 20, angle=40)
        for e in (-1, 1):
            k.pipe(fig, [(e * 0.36, 1.5, 0), (e * 0.5, 1.6, 0), (e * 0.52, 1.78, 0), (e * 0.42, 1.92, 0), (e * 0.32, 1.92, 0)], [0.03] * 5, 6)
    one("urn", urn)

    # Three that are only shapes: a ring stood on edge, two leaning blades, and rounded stones one on another.
    def ring(k):
        k.box(stone, (1.7, 0.45, 1.1), (0, -0.3, 0))
        rows = []
        for i in range(33):
            a = math.tau * i / 32
            r, w = 0.95, 0.2 + 0.13 * math.sin(a - 0.6)
            rows.append([(math.cos(a) * (r + math.cos(b) * w), 1.22 + math.sin(a) * (r + math.cos(b) * w), math.sin(b) * w * 1.25) for b in [math.tau * j / 10 for j in range(10)]])
        k.grid(fig, rows, True, 60)
    one("ring", ring)

    def blades(k):
        k.box(stone, (2.0, 0.42, 1.3), (0, -0.3, 0))
        for e, tall, z in ((1, 3.4, 0.14), (-1, 2.7, -0.16)):
            rows = []
            for i in range(15):
                t = i / 14
                w, lean = 0.46 * (1 - t) ** 0.6 * (0.6 + 1.3 * t * (1 - t) + 0.3) + 0.02, e * (0.42 - 0.95 * t + 0.75 * t * t)
                a = e * 0.9 * t
                rows.append([(lean + math.cos(a) * u * w - math.sin(a) * v * 0.07 * (1.1 - t), 0.1 + t * tall, z + math.sin(a) * u * w + math.cos(a) * v * 0.07 * (1.1 - t)) for u, v in ((-1, 0), (-0.4, -1), (0.4, -1), (1, 0), (0.4, 1), (-0.4, 1))])
            k.grid(fig, rows, True, 50, True)
    one("blades", blades)

    def stones(k):
        k.box(stone, (1.3, 0.4, 1.3), (0, -0.3, 0))
        y = 0.1
        for r, h, x, z in ((0.62, 0.72, 0, 0), (0.46, 0.62, 0.07, -0.03), (0.52, 0.42, -0.05, 0.02), (0.3, 0.5, 0.04, 0)):
            k.ball(fig, 1, (x, y + h / 2, z), (r, h / 2 + 0.02, r * 0.88), 16, 10)
            y += h
    one("stones", stones)

    # Animals: the two lions; and the game's own ones ( beasts.json: held still by three.js from cities/kit/wild ).
    def cast(k, points, faces, at, size):
        k.add(fig, [(at[0] + x * size, at[1] + y * size, at[2] + z * size) for x, y, z in points], faces, 62)

    def lying(lies, w, d, h, size, tris):
        def make(k):
            top = plinth(k, stone, w, d, h, 1)
            k.box(fig, (w * 0.86, 0.08, d * 0.93), (0, top, 0))
            cast(k, *cutdown(*net(*lion(lies), 0.0175), tris), (0, top + 0.07, 0), size)
        return make
    one("lion", lying(False, 1.35, 3.0, 1.5, 1.28, 4600))
    one("lionlies", lying(True, 1.45, 3.0, 1.3, 1.36, 4200))
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "beasts.json")) as f:
        still = json.load(f)

    def stands(name, w, d, h, size, back=0.0):
        def make(k):
            top = plinth(k, stone, w, d, h, 1)
            k.box(fig, (w * 0.86, 0.07, d * 0.92), (0, top, 0))
            cast(k, still[name]["points"], still[name]["faces"], (0, top + 0.065, back), size)
        return make
    one("bear", stands("bear", 1.35, 2.5, 0.9, 1.0))
    one("stag", stands("elk", 1.2, 2.5, 1.0, 1.0, -0.12))
    one("elephant", stands("elephant", 1.5, 3.0, 0.9, 1.4))

    def horse(k):
        top = plinth(k, stone, 1.3, 2.9, 1.3, 1)
        k.box(fig, (1.1, 0.08, 2.6), (0, top, 0))
        place(k, fig, "horse", "walk", (0, top + 0.07, 0.05), 2.7, AHEAD, 2300)
    one("horse", horse)
    return out


def shape_bust():
    coat = suited(SUITS["coat"])

    def cut(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        return np.maximum(coat(P), np.maximum(np.abs(z) - 0.118, np.maximum(0.70 + 3.2 * z * z - y, x - 0.082)))
    return cutdown(*net(cut, (-0.2, 0.66, -0.2), (0.2, 1.02, 0.2), 0.0062), 1500)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--"]
    reset()
    nodes = build()
    if len(args) > 1:
        from painted import look
        for i, o in enumerate(nodes):
            o.location.x = (i % 6) * 3.6 - 9
            o.location.y = (i // 6) * 5.5
        bpy.data.materials["figure"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.16, 0.22, 0.17, 1)
        look("/tmp/sf/prev/statuesd", (0, 2.4, -11), 15, [(28, 6), (118, 6)], 1500)
        look("/tmp/sf/prev/statues", (0, 2.4, -1.0), 15, [(0, 9)], 1500)
        look("/tmp/sf/prev/statuesb", (3, 4.0, -5.5), 6.5, [(40, 3), (120, 3)], 800)
        look("/tmp/sf/prev/statuesc", (5.4, 3.1, 0), 3.4, [(20, 4)], 800)
    else:
        export(args[0], nodes)
