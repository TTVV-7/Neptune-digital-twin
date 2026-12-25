"""Ahu Tongariki's fifteen moai on Easter Island for City Drive, each sculpted ( sculpt.py ) and wearing painted tuff ( painted.py ).
  python moai.py OUT ahu-tongariki [preview]
Metres; x east, z south. The platform's line is OpenStreetMap's, the statues' build measured from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin, cells  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from painted import blur, look, noise, picture, rgb, solid, together  # noqa: E402
from sculpt import cutdown, egg, limb, melt, net  # noqa: E402

V = np.array
ALONG, OUT = V((0.516, -0.857)), V((-0.857, -0.516))           # the platform's own line ( x, z ), and inland, the way they look


def slab(P, c, half, r):
    q = np.abs(P - V(c, float)) - (V(half, float) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def moai(seed, head=0.39, wide=1.0, nod=0.0, jaw=1.0):
    """One, 1 tall, looking along +z. head: how much of it is head."""
    rnd = np.random.default_rng(seed)
    ph = rnd.uniform(0, 6, 6)
    sh = 1 - head                                                                                 # the shoulders' height

    def field(P0):
        P = P0.copy()
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        t = np.clip(y / sh, 0, 1.3)
        w = np.interp(t, [0, 0.12, 0.45, 0.80, 0.93, 1.0, 1.06], [0.188, 0.192, 0.196, 0.222, 0.212, 0.165, 0.10]) * wide
        dp = np.interp(t, [0, 0.18, 0.40, 0.75, 0.93, 1.0, 1.06], [0.135, 0.158, 0.150, 0.128, 0.112, 0.095, 0.08])
        mid = np.interp(t, [0, 0.2, 0.7, 1.0], [0.0, 0.018, 0.0, -0.01])
        r = (np.abs(x / w) ** 2.7 + np.abs((z - mid) / dp) ** 2.5) ** (1 / 2.6)
        d = np.maximum((r - 1) * dp * 0.9, np.maximum(-y, y - sh * 1.05))
        d = melt(d, limb(P, (0, sh * 0.9, 0), (0, sh + 0.08, 0.0), 0.10, 0.095), 0.03)
        for e in (-1, 1):
            a, b, c = (e * 0.212 * wide, sh * 0.86, -0.005), (e * 0.208 * wide, sh * 0.32, 0.005), (e * 0.070 * wide, sh * 0.17, 0.150)
            arm = limb(P, a, b, 0.046, 0.034)
            groove = limb(P, (e * 0.172 * wide, sh * 0.80, 0.10), (e * 0.178 * wide, sh * 0.30, 0.115), 0.016, 0.014)
            d = -melt(-melt(d, arm, 0.02), groove, 0.02)
            d = melt(d, limb(P, b, c, 0.028, 0.016), 0.018)                                       # forearm and long fingers, low on the belly
            d = -melt(-d, egg(P, (e * 0.09 * wide, sh * 0.70, 0.150), (0.055, 0.010, 0.020)) + 0.004, 0.02)
        d = melt(d, egg(P, (0, sh * 0.30, 0.150), (0.012, 0.012, 0.014)), 0.008)
        # ---- the head: a long block, flat on top, its face leaning a little back from the chin
        h = head / 0.39
        q = P - V((0, sh, 0.012))
        q = np.stack([q[..., 0], (q[..., 1]) / h, q[..., 2] - nod * q[..., 1]], -1)
        X, Y, Z = q[..., 0], q[..., 1], q[..., 2]
        k = 0.150 + 0.012 * np.clip((Y - 0.1) / 0.2, 0, 1)
        block = slab(np.stack([X * 0.150 / (k * (0.94 if jaw < 1 else 1.0)), Y, Z], -1), (0, 0.215, -0.005), (0.150, 0.178, 0.122), 0.045)
        block = np.maximum(block, Y - 0.386 - 0.10 * np.clip(-Z, 0, 0.1))
        m = block
        m = -melt(-m, egg(q, (0, 0.028, 0.150), (0.20, 0.030, 0.060)), 0.02)                      # in under the chin
        m = melt(m, slab(q, (0, 0.078, 0.112), (0.098 * jaw, 0.034, 0.030), 0.024), 0.030)        # the chin
        m = -melt(-m, egg(q, (0.115, 0.150, 0.135), (0.050, 0.075, 0.030)), 0.03)
        m = -melt(-m, egg(q, (-0.115, 0.150, 0.135), (0.050, 0.075, 0.030)), 0.03)
        for e in (-1, 1):
            m = melt(m, limb(q, (e * 0.018, 0.312, 0.128), (e * 0.128, 0.306, 0.106), 0.028, 0.026), 0.018)      # a heavy brow
            m = -melt(-m, egg(q, (e * 0.078, 0.262, 0.142), (0.054, 0.033, 0.066)), 0.010)                       # its deep sockets
            m = melt(m, egg(q, (e * 0.027, 0.170, 0.150), (0.024, 0.020, 0.026)), 0.010)                          # nostrils
            m = melt(m, limb(q, (e * 0.160, 0.300, -0.020), (e * 0.158, 0.105, -0.010), 0.020, 0.024), 0.012)     # long ears
            m = -melt(-m, limb(q, (e * 0.186, 0.275, -0.018), (e * 0.186, 0.150, -0.010), 0.008, 0.008), 0.008)
        m = melt(m, limb(q, (0, 0.305, 0.128), (0, 0.178, 0.164), 0.019, 0.030), 0.012)            # the nose
        for up, rr in ((0.128, 0.0125), (0.106, 0.0135)):                                            # thin lips, pushed out
            m = melt(m, limb(q, (-0.058, up, 0.124), (0.058, up, 0.124), rr, rr) - 0.006 * np.exp(-(X / 0.04) ** 2), 0.007)
        d = melt(d, m, 0.010)
        # five hundred years of weather
        rough = np.sin(x * 23 + ph[0] + 2 * np.sin(y * 17 + ph[1])) * np.sin(y * 29 + ph[2]) * np.sin(z * 25 + ph[3])
        pits = np.sin(x * 61 + ph[4] + 2 * np.sin(y * 40)) * np.sin(y * 55 + 1.5 * np.sin(z * 47 + ph[5]))
        chip = np.clip(np.sin(x * 9 + ph[5]) * np.sin(y * 11 + ph[4]) * np.sin(z * 8 + ph[2]) - 0.35, 0, 1)
        return d + 0.0055 * rough + 0.0022 * pits + 0.022 * chip
    return net(field, (-0.30, -0.02, -0.22), (0.30, 1.04, 0.24), 0.0125)


def tuff():
    N = 768
    rnd = np.random.default_rng(1200)
    c = np.ones((N, N, 3)) * rgb(0x786043)
    big, mid, small = noise((N, N), 90, 70, rnd), noise((N, N), 26, 22, rnd), noise((N, N), 7, 7, rnd)
    c += (rgb(0x5a4a36) - c) * np.clip(0.75 * big + 0.55 * mid, 0, 1)[..., None]
    c += (rgb(0xb9a883) - c) * (0.62 * np.clip((0.75 * noise((N, N), 80, 60, rnd) + 0.5 * mid + 0.4 * small + 0.25 * noise((N, N), 3, 3, rnd) - 0.22) / 0.40, 0, 1))[..., None]     # pale lichen, in ragged crusts
    c += (rgb(0x3d342a) - c) * (0.5 * np.clip(noise((N, N), 70, 14, rnd) * 1.4 - 0.35, 0, 1))[..., None]
    pit = np.clip(noise((N, N), 3, 3, rnd) - 0.45, 0, 1) * 2
    c *= (1 - 0.35 * pit + 0.10 * noise((N, N), 1.5, 1.5, rnd))[..., None]
    return picture("moai_tuffa", c, 0.96)


def cobbles():
    N = 512
    rnd = np.random.default_rng(4)
    gap, own = cells(N, 22, rnd)
    c = rgb(0x4e453b) * (0.75 + 0.6 * own[..., :1]) + (own[..., 1:2] > 0.8) * 0.06
    c *= (0.45 + 0.55 * np.clip(gap / 0.35, 0, 1))[..., None] * (1 + 0.10 * noise((N, N), 2, 2, rnd))[..., None]
    return picture("moai_cobbles", c, 0.97)


# how tall (m), its shape, which way it leans; from the north end
KINDS = [dict(head=0.39), dict(head=0.40, wide=1.02, jaw=0.95), dict(head=0.35, wide=0.88, nod=-0.10), dict(head=0.37, wide=0.94, jaw=0.92, nod=0.06), dict(head=0.41, wide=1.06)]
ROW = [(5.7, 0), (6.4, 3), (7.4, 2), (6.6, 1), (7.0, 4), (7.3, 0), (6.9, 3), (7.6, 2), (7.2, 1), (8.0, 0), (6.5, 4), (6.3, 1), (6.1, 3), (8.6, 2), (6.9, 0)]


def build(name, tris=1500):
    stone = tuff()
    shapes = [cutdown(*moai(i + 1, **kind), tris) for i, kind in enumerate(KINDS)]
    objects = []
    top = 2.6
    k = Kit()
    slabs, red = mat("moai_plinth", 0x4b443b, 0.97), mat("moai_topknot", 0x7d3a26, 0.97)
    side = -ALONG                                                                                 # a statue's own left to right ( x ) as it looks inland
    if side[0] * OUT[1] - side[1] * OUT[0] < 0:
        side = ALONG
    for i, (tall, kind) in enumerate(ROW):
        rnd = np.random.default_rng(i + 40)
        p, f = shapes[kind]
        p = V(p)
        turn = rnd.uniform(-0.06, 0.06)
        c, s = math.cos(turn), math.sin(turn)
        q = V([p[:, 0] * c + p[:, 2] * s, p[:, 1], -p[:, 0] * s + p[:, 2] * c]).T
        q[:, 2] += q[:, 1] * rnd.uniform(-0.03, 0.02)
        fat = rnd.uniform(1.04, 1.14)
        at = ALONG * (-44 + i * 6.3)
        pts = np.stack([at[0] + (side[0] * q[:, 0] * fat + OUT[0] * q[:, 2]) * tall, top + 0.42 + q[:, 1] * tall, at[1] + (side[1] * q[:, 0] * fat + OUT[1] * q[:, 2]) * tall], -1)
        round_ = np.arctan2(p[:, 0], p[:, 2]) / math.tau + 0.5                                     # its picture goes once round, meeting itself down the back
        pts, round_, up, f = list(pts), list(round_), list(p[:, 1]), [list(face) for face in f]
        for face in f:
            if max(round_[v] for v in face) - min(round_[v] for v in face) > 0.5:
                for j, v in enumerate(face):
                    if round_[v] < 0.5:
                        pts.append(pts[v])
                        round_.append(round_[v] + 1)
                        up.append(up[v])
                        face[j] = len(pts) - 1
        uv = np.stack([V(round_) + rnd.uniform(0, 1), V(up) * 0.95 + rnd.uniform(0, 1)], -1)
        objects.append(solid("moai%d" % i, pts, f, stone, lambda _, uv=uv: uv, 70))
        F = lambda u, y, o, at=at: (at[0] + side[0] * u + OUT[0] * o, y, at[1] + side[1] * u + OUT[1] * o)  # noqa: E731
        w = tall * 0.21
        for u0, u1 in ((-1.08, -0.3), (-0.28, 0.42), (0.44, 1.1)):                                 # flat stones wedged under it
            k.box(slabs, ((u1 - u0) * w, rnd.uniform(0.38, 0.46), tall * 0.36), ((u0 + u1) / 2 * w, top - 0.02, rnd.uniform(-0.05, 0.05)), F)
        if i == 13:                                                                                # the one that has its red topknot back
            hat = F(0, top + 0.42 + tall * 0.992, -0.05 * tall)
            r = tall * 0.135
            k.turned(red, [(r * 0.95, 0), (r * 1.10, r * 0.18), (r * 1.12, r * 0.85), (r * 0.98, r * 1.02), (r * 0.62, r * 1.06), (r * 0.58, r * 1.45), (r * 0.45, r * 1.55), (0.02, r * 1.55)], 18, at=hat, angle=40)
    # ---- the platform: a long dressed wall, cobbles sloping down before it to a row of kerb slabs
    pave = Skin(cobbles(), 4.2)
    G = lambda u, y, o: (ALONG[0] * u + OUT[0] * o, y, ALONG[1] * u + OUT[1] * o)  # noqa: E731
    sheet = [(-4.2, top), (3.6, top), (9.6, 0.75), (9.7, -0.5)]
    for u0, u1, drop in ((-49.5, 49.5, 1.0), (-66, -49.5, 0.45), (49.5, 66, 0.45)):
        for (a, ya), (b, yb) in zip(sheet, sheet[1:]):
            ya, yb = (ya * drop if ya > 0 else ya), (yb * drop if yb > 0 else yb)
            n = 12
            for j in range(n if u1 - u0 > 50 else 3):
                m = n if u1 - u0 > 50 else 3
                p0, p1 = u0 + (u1 - u0) * j / m, u0 + (u1 - u0) * (j + 1) / m
                quad = [G(p0, ya, a), G(p0, yb, b), G(p1, yb, b), G(p1, ya, a)]
                nrm = np.cross(V(quad[1]) - V(quad[0]), V(quad[2]) - V(quad[0]))
                pave.poly(*(quad if nrm[1] >= 0 and not (abs(nrm[1]) < 1e-6 and nrm[0] * OUT[0] + nrm[2] * OUT[1] < 0) else quad[::-1]))
        y = top * drop
        for e in (u0, u1):
            quad = [G(e, -0.5, -4.2), G(e, -0.5, 9.7), G(e, 0.75 * drop, 9.6), G(e, y, 3.6), G(e, y, -4.2)]
            pave.poly(*(quad if (e < 0) == (np.cross(V(quad[1]) - V(quad[0]), V(quad[2]) - V(quad[0])) @ V((ALONG[0], 0, ALONG[1])) < 0) else quad[::-1]))
        rnd = np.random.default_rng(int(u0 + 100))
        u = u0
        while u < u1 - 0.3:
            w = min(u1 - u, rnd.uniform(1.5, 3.0))
            k.box(slabs, (w - 0.05, 0.95 * (0.7 if drop < 1 else 1) + rnd.uniform(-0.08, 0.08), 0.55), (u + w / 2, -0.15, 9.8), G)
            k.box(slabs, (w - 0.05, y + 0.5 + rnd.uniform(-0.1, 0.06), 0.6), (u + w / 2, -0.5, -4.4), G)
            u += w
    return together(name, objects + [pave.solid("cobbles"), k.node("stones", ground=False)], 2.5, 0.42)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        a = math.degrees(math.atan2(OUT[0], OUT[1]))
        look("/tmp/sf/prev/moai", (ALONG[0] * 38, 6, ALONG[1] * 38), 12, [(a + 25, 3), (a - 60, 6)], 900)
    export(os.path.join(out, name + ".glb"), [node])
