"""One of the two concrete lions at the Stanley Park end of the Lions Gate Bridge, for City Drive: Charles Marega's
of 1939, lying with its head up, its mane in stepped plates, its claws over the edge of its slab. Sculpted ( sculpt.py )
from photos looked at only, and wearing painted concrete ( painted.py ).
  python lions-gate-lion.py OUT [preview folder]
Metres, y 0 the top of its plinth; it looks along +z."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import carve, look, noise, picture, rgb, together  # noqa: E402
from sculpt import egg, limb, melt  # noqa: E402

TALL, LONG = 2.35, 3.9
NAME = "lions_gate_lion"


def cut(a, b, k):
    """The first with the second taken out of it."""
    return -melt(-a, b, k)


def block(P, c, half, r):
    q = np.abs(P - np.array(c, float)) - (np.array(half, float) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def head(Q):
    """The face, looking along +z, its chin's foot near y -0.17 (x is folded: both sides the same)."""
    d = egg(Q, (0, 0.0, -0.03), (0.160, 0.150, 0.19))
    d = melt(d, limb(Q, (0.046, 0.074, 0.112), (0.045, 0.095, 0.02), 0.040, 0.055), 0.020)            # the forehead in two swells
    d = melt(d, limb(Q, (0.045, 0.048, 0.140), (0.118, 0.060, 0.082), 0.024, 0.018), 0.022)           # heavy brows, down toward the nose
    d = melt(d, egg(Q, (0.098, -0.035, 0.075), (0.056, 0.060, 0.080)), 0.03)                          # cheekbones
    d = melt(d, egg(Q, (0, -0.045, 0.095), (0.092, 0.072, 0.120)), 0.02)                              # what the muzzle stands on
    d = melt(d, limb(Q, (0, 0.062, 0.128), (0, 0.004, 0.212), 0.040, 0.043), 0.015)                   # the bridge of the nose, broad and straight
    d = cut(d, egg(Q, (0.090, 0.022, 0.178), (0.044, 0.025, 0.050)), 0.006)                           # eyes, deep under the brows
    d = np.minimum(d, egg(Q, *EYE))
    d = melt(d, egg(Q, (0.053, -0.058, 0.172), (0.060, 0.043, 0.076)), 0.012)                         # the two pads of the muzzle
    d = melt(d, block(Q, (0, -0.006, 0.238), (0.038, 0.016, 0.022), 0.010), 0.008)                    # the nose itself, a flat wedge
    d = cut(d, egg(Q, (0.026, -0.016, 0.264), (0.012, 0.008, 0.014)), 0.003)
    d = cut(d, limb(Q, (0, -0.026, 0.262), (0, -0.092, 0.245), 0.008, 0.010), 0.004)                  # the split lip
    d = melt(d, block(Q, (0, -0.128, 0.118), (0.058, 0.036, 0.085), 0.018), 0.008)                    # a square chin
    return d


BIG = 1.17                                                                                      # how much larger its head is than head() has it
EYE = (0.088, 0.020, 0.118), (0.030, 0.0155, 0.033)


def turned(P):
    """As its head has it, lifted a little."""
    q, a = (P - np.array((0, 0.760, 0.080))) / BIG, 0.20
    return np.stack([q[..., 0], q[..., 1] * np.cos(a) - q[..., 2] * np.sin(a), q[..., 1] * np.sin(a) + q[..., 2] * np.cos(a)], -1)


def eyes(P0):
    """Smooth dark inlays, a hair proud of the eyes in the stone."""
    P = P0.copy()
    P[..., 0] = np.abs(P[..., 0])
    return egg(turned(P), *EYE) - 0.002


def lion(P0):
    P = P0.copy()
    P[..., 0] = np.abs(P[..., 0])
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    # ---- lying down behind: the back, the haunches, a hind paw along each side
    d = limb(P, (0, 0.40, -0.10), (0, 0.32, -1.08), 0.250, 0.245)
    d = melt(d, egg(P, (0.165, 0.245, -1.02), (0.150, 0.250, 0.320)), 0.05)
    d = melt(d, limb(P, (0.270, 0.075, -1.12), (0.300, 0.065, -0.66), 0.075, 0.062), 0.03)
    for i in range(3):                                                                                # ribs, cut as three shallow lines
        d = cut(d, limb(P, (0.27, 0.46 - 0.02 * i, -0.52 - 0.11 * i), (0.27, 0.20, -0.42 - 0.11 * i), 0.012, 0.010), 0.02)
    # ---- the breast, standing straight up, narrow at its foot
    w = np.interp(y, [0, 0.12, 0.35, 0.60, 0.80], [0.170, 0.205, 0.265, 0.255, 0.20])
    breast = (np.sqrt((x / w) ** 2 + ((z + 0.08) / 0.235) ** 2) - 1) * 0.20
    d = melt(d, np.maximum(breast, y - 0.78), 0.03)
    # ---- the mane: plates in tiers, each flaring out over the next, hanging lower toward the front's middle
    front = np.clip((z + 0.02) / 0.22, 0, 1) * np.clip(1 - x / 0.26, 0, 1)
    down = 0.965 - y - 0.13 * front + 0.05 * np.clip(-z, 0, 0.5)
    tier = np.clip(down, 0, 0.779) / 0.156
    part = tier - np.floor(tier)
    grow = np.interp(down, [0, 0.05, 0.16, 0.32, 0.50, 0.70], [0.125, 0.200, 0.256, 0.282, 0.290, 0.268])
    r = grow - 0.022 + 0.040 * part ** 1.2
    mane = (np.sqrt((x / r) ** 2 + ((z + 0.075) / (r * 0.93)) ** 2) - 1) * r * 0.80
    mane = np.maximum(mane, np.maximum(-down, down - 0.624 - 0.156 * np.clip(front * 1.5, 0, 1)))
    d = np.minimum(d, mane)
    d = cut(d, limb(P, (0, 0.60, 0.215), (0, 0.10, 0.165), 0.010, 0.010), 0.008)                       # the line down its middle
    # ---- a deep collar round the face, and the face, lifted a little
    Q = turned(P)
    ring = np.hypot(Q[..., 0] / 0.94, Q[..., 1] + 0.02)
    collar = np.maximum(np.abs(ring - 0.196) - 0.026 - 0.05 * np.clip(-Q[..., 2] - 0.02, 0, 0.2), np.abs(Q[..., 2] + 0.03 - 0.25 * (ring - 0.19)) - 0.085)
    collar = np.maximum(collar, -Q[..., 1] - 0.10)
    d = cut(d / BIG, egg(Q, (0, -0.045, 0.16), (0.170, 0.190, 0.13)), 0.01)
    d = np.minimum(d, collar)
    ear = np.maximum(egg(Q, (0.190, 0.120, -0.020), (0.050, 0.060, 0.045)), -egg(Q, (0.200, 0.128, 0.024), (0.033, 0.042, 0.036)))
    d = np.minimum(d, ear)
    d = melt(d, head(Q), 0.006) * BIG
    # ---- forelegs out in front, big knuckles, claws hooked down over the slab's edge
    leg = limb(P, (0.245, 0.40, -0.10), (0.272, 0.150, 0.080), 0.085, 0.105)
    leg = melt(leg, limb(P, (0.272, 0.120, 0.060), (0.272, 0.095, 0.340), 0.100, 0.082), 0.03)
    d = melt(d, leg, 0.015)
    for i in range(4):
        u = (i - 1.5) * 0.056
        toe = 0.272 + u * 1.12
        reach = 0.445 - 6.0 * u * u
        d = melt(d, limb(P, (0.272 + u, 0.125, reach - 0.12), (toe, 0.108, reach), 0.033, 0.036), 0.010)
        d = melt(d, limb(P, (toe, 0.095, reach + 0.010), (toe, 0.045, reach + 0.030), 0.032, 0.026), 0.008)
        d = melt(d, limb(P, (toe, 0.030, reach + 0.042), (toe, -0.062, reach + 0.040), 0.023, 0.007), 0.004)
    # ---- the slab it lies on
    d = np.minimum(d, block(P, (0, -0.030, -0.500), (0.440, 0.060, 0.935), 0.008))
    d = np.maximum(d, -0.088 - y)
    grain = np.sin(x * 210 + 3 * np.sin(y * 90)) * np.sin(y * 190 + 2 * np.sin(z * 130)) * np.sin(z * 200)
    return d + 0.0010 * grain


def concrete():
    """Old concrete, its fine gravel showing, dark and green where the rain sits."""
    N = 768
    rnd = np.random.default_rng(1939)
    c = np.ones((N, N, 3)) * rgb(0x7f8079)
    c += (rgb(0x5e6059) - c) * np.clip(0.9 * noise((N, N), 90, 60, rnd), 0, 1)[..., None]
    c += (rgb(0x6d7059) - c) * (0.6 * np.clip(noise((N, N), 130, 40, rnd) - 0.1, 0, 1))[..., None]
    stones = noise((N, N), 2.6, 2.6, rnd)
    c += (rgb(0xb5b4aa) - c) * (0.75 * np.clip(stones * 1.6 - 0.55, 0, 1))[..., None]
    c += (rgb(0x4c4a44) - c) * (0.75 * np.clip(-stones * 1.6 - 0.55, 0, 1))[..., None]
    return picture("lion_concrete", c * (1 + 0.06 * noise((N, N), 1.2, 1.2, rnd))[..., None], 0.96)


def wrapped(o, metres=1.15):
    """Its picture laid on from whichever side each face looks to, so its gravel never stretches."""
    lay = o.data.uv_layers.new(name="UVMap")
    for face in o.data.polygons:
        a = max(range(3), key=lambda i: abs(face.normal[i]))
        for i in face.loop_indices:
            c = o.data.vertices[o.data.loops[i].vertex_index].co
            lay.data[i].uv = (c[(a + 1) % 3] / metres, c[(a + 2) % 3] / metres)
    return o


if __name__ == "__main__":
    reset()
    stretch = LONG / TALL / 1.91                                                                    # (1.91: how long the lion above is, 1 tall)
    size = np.array((TALL * 0.88, TALL, TALL * stretch))
    face = len(sys.argv) > 3                                                                        # (a third word: its face alone, for a look)
    low, high = ((-0.36, 0.45, -0.30), (0.36, 1.06, 0.44)) if face else ((-0.46, -0.10, -1.46), (0.46, 1.06, 0.52))
    o = carve("lion", lion, low, high, 0.0085, 13000, concrete(), angle=50, move=lambda p: p * size)
    node = together(NAME, [wrapped(o), carve("eyes", eyes, (-0.17, 0.72, 0.12), (0.17, 0.90, 0.34), 0.005, 360, mat("lion_eyes", 0x565d66, 0.5), move=lambda p: p * size)], 0.8, 0.30)
    if len(sys.argv) > 2:
        os.makedirs(sys.argv[2], exist_ok=True)
        look(os.path.join(sys.argv[2], "lion"), (0, 1.75 if face else 1.05, 0.0), 1.3 if face else 2.6, [(0, 0), (40, 4)] if face else [(0, 2), (38, 8), (90, 10)], 600)
    export(os.path.join(sys.argv[1], NAME.replace("_", "-") + ".glb"), [node])
