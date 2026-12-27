"""Halifax's Town Clock ( 1803 ) at the foot of Citadel Hill, for City Drive: a long low white wooden block, a round colonnade on it, an eight-sided clock tower, open belfry and copper dome.
  python townclock.py OUT halifax-town-clock [preview]
x along compass 68.6, out of its front to the harbour, z to the right; y 0 the grass before its front. Metres.
Its plan is the open map's; heights and parts are measured off a photo, looked at only. Its back and ends are plain guesses."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from brickwork import bar, edge  # noqa: E402
from glasstower import lid, out, right  # noqa: E402
from lib import export, join, reset  # noqa: E402
from lonsdaleold import Block, boards  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402
from cabot import rubble  # noqa: E402

TAU = math.tau
NUMERALS = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"]


def octagon(half, face):
    """Eight sides, the four square ones `face` either side of their middles."""
    a, b = half, face
    return right([(a, -b), (a, b), (b, a), (-b, a), (-a, b), (-a, -b), (-b, -a), (b, -a)])


def edges(ring):
    return [edge(p, q) for p, q in zip(ring, ring[1:] + ring[:1])]


def dial(k, face, gold, F, y, r, d):
    """A blue clock face, gilt numerals, its hands at three minutes to two."""
    n = 40
    face_in = F(0, 0, 1)[0] - F(0, 0, 0)[0], F(0, 0, 1)[2] - F(0, 0, 0)[2]
    a, b = F(1, 0, 0)[0] - F(0, 0, 0)[0], F(1, 0, 0)[2] - F(0, 0, 0)[2]
    front = b * face_in[0] - a * face_in[1]                                                  # ( which way round it is seen from outside )

    def poly(pts):
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
        return pts if (area > 0) == (front < 0) else pts[::-1]

    def flat(m, pts, up):
        k.poly(m, *[F(-s, t, d + up) for s, t in poly(pts)[::-1]])              # ( a frame runs from right to left, seen from outside )
    flat(face, [(r * math.sin(TAU * i / n), y + r * math.cos(TAU * i / n)) for i in range(n)], 0)

    def stroke(m, p, q, w, up):
        dx, dy = q[0] - p[0], q[1] - p[1]
        e = math.hypot(dx, dy)
        nx, ny = -dy / e * w / 2, dx / e * w / 2
        flat(m, [(p[0] + nx, p[1] + ny), (p[0] - nx, p[1] - ny), (q[0] - nx, q[1] - ny), (q[0] + nx, q[1] + ny)], up)
    for h, word in enumerate(NUMERALS):
        t = TAU * h / 12
        cx, cy = 0.80 * r * math.sin(t), y + 0.80 * r * math.cos(t)
        wide = {"I": 0.06, "V": 0.13, "X": 0.13}
        s = -sum(wide[c] for c in word) / 2
        for c in word:
            m_, w = s + wide[c] / 2, 0.036
            hi, lo = 0.125, -0.125
            e = wide[c] / 2 - 0.02
            for p, q in {"I": [((m_, lo), (m_, hi))], "V": [((m_ - e, hi), (m_, lo)), ((m_ + e, hi), (m_, lo))], "X": [((m_ - e, hi), (m_ + e, lo)), ((m_ + e, hi), (m_ - e, lo))]}[c]:
                stroke(gold, (cx + p[0], cy + p[1]), (cx + q[0], cy + q[1]), w, 0.012 + 0.002 * (p[0] < q[0]))
            s += wide[c]
    for t, far, near, w, up in ((TAU * (57 / 60), 0.80, 0.24, 0.05, 0.03), (TAU * ((1 + 57 / 60) / 12), 0.52, 0.1, 0.07, 0.022)):
        c, s = math.cos(t), math.sin(t)
        stroke(gold, (-near * r * s, y - near * r * c), (far * r * s, y + far * r * c), w, up)


def clock():
    b = Block()
    k, m = b.k, b.m
    white = b.skin(boards("tc_boards", 0xf3f2ec), 1.6, "boards")
    stone = b.skin(rubble(), 5.0, "rubble")
    trim, roofed = m("tctrim", 0xf6f5ef, 0.75), b.even("tarred", 0x77706a, 0.95)
    copper, lead, dark = m("tcopper", 0x86bfae, 0.6), m("tcshade", 0x9fcabb, 0.6), m("tcdark", 0x24282c, 0.8)
    face, gold, clay = m("tcface", 0x2c3f9c, 0.45), m("tcgold", 0xf4e6b4, 0.5), m("tcclay", 0x8e5648, 0.9)
    bronze, gilt = m("tcbell", 0x57604f, 0.5), m("tcball", 0xd9c7a4, 0.55)
    X, Z = 5.75, 7.62
    ring = right([(-X, -Z), (X, -Z), (X, Z), (-X, Z)])
    TOP = 5.3
    # The long low block.
    for F in edges(ring):
        look_ = F(0, 0, 1)[0] - F(0, 0, 0)[0], F(0, 0, 1)[2] - F(0, 0, 0)[2]
        front, rear = look_[0] > 0.9, look_[0] < -0.9
        stone.poly(F(F.long / 2, -4, -0.06), F(-F.long / 2, -4, -0.06), F(-F.long / 2, 0.85, -0.06), F(F.long / 2, 0.85, -0.06))
        win = lambda s, y=2.4: (s - 0.42, s + 0.42, y, y + 1.6)  # noqa: E731
        holes = [win(s) for s in (-6.0, -3.4, 3.4, 6.0)] if front else [win(s, 3.0) for s in (-5.4, -2.7, 2.7, 5.4)] if rear else [win(s, 2.7) for s in (-3.2, 0.0, 3.2)]
        b.wall(white, F, 0.8, TOP - 0.1, holes + ([(-0.68, 0.68, 1.42, 3.3)] if front else []))
        for q in holes:
            b.light(white, F, q, trim, 0.12, sill=trim, bars=4, up=4, t=0.045, which=0)
            for s in (q[0] - 0.05, q[1] + 0.05):
                k.box(trim, (0.1, 1.74, 0.05), (s, q[2] - 0.02, 0.02), F)
            k.box(trim, (1.04, 0.12, 0.07), ((q[0] + q[1]) / 2, q[3], 0.025), F)
        h = F.long / 2
        k.box(trim, (2 * h + 0.1, 0.2, 0.12), (0, 0.76, 0.0), F)
        k.box(trim, (2 * h + 0.06, 0.62, 0.1), (0, 4.62, 0.0), F)
        k.box(trim, (2 * h + 0.24, 0.1, 0.26), (0, 4.98, 0.0), F)
        k.box(trim, (2 * h + 0.5, 0.14, 0.5), (0, 5.16, 0.0), F)
        for e in (-1, 1):                                                                    # its corner pilasters
            k.box(trim, (0.55, 3.72, 0.09), (e * (h - 0.25), 0.93, 0.015), F)
            k.box(trim, (0.66, 0.1, 0.16), (e * (h - 0.26), 4.42, 0.03), F)
        if front:
            q = (-0.68, 0.68, 1.42, 3.3)
            k.poly(dark, F(q[1], q[2], -0.3), F(q[0], q[2], -0.3), F(q[0], q[3], -0.3), F(q[1], q[3], -0.3))
            b.light(white, F, q, trim, 0.32, up=0, t=0.06, which=0, bars=2)
            for s in (-0.76, 0.76):
                k.box(trim, (0.16, 1.96, 0.08), (s, 1.4, 0.03), F)
            k.box(trim, (1.76, 0.18, 0.1), (0, 3.3, 0.035), F)
            stairs(k, trim, dark, F)
            k.box(dark, (1.05, 0.62, 0.05), (3.4, 0.12, -0.05), F)                          # a way in under it
            k.box(trim, (1.15, 0.08, 0.08), (3.4, 0.74, -0.03), F)
        if rear:
            k.box(m("tcdoor", 0x5c6f84, 0.7), (1.0, 2.05, 0.06), (0, 2.6, 0.02), F)
            k.box(trim, (1.3, 0.14, 0.12), (0, 4.66 - 0.0, 0.04), F)
    lid(roofed, out(ring, 0.18), TOP + 0.01)
    for x, z in ((-3.0, -7.0), (-3.0, 7.0), (3.9, 6.9), (3.9, -6.9)):                        # its chimneys, red clay
        k.box(clay, (0.55, 0.75, 0.55), (x, TOP - 0.1, z))
        k.box(clay, (0.68, 0.12, 0.68), (x, TOP + 0.6, z))
    # The round colonnade about the tower's foot.
    H, W = 2.3, 1.2
    low = octagon(H, W)
    for F in edges(low):
        half = 0.4 if F.long > 2 else 0.27
        q = (-half, half, 6.15, 7.75)
        b.wall(white, F, TOP - 0.1, 9.0, [q])
        b.light(white, F, q, trim, 0.1, sill=trim, bars=4 if half > 0.3 else 3, up=4, t=0.04, which=0)
        for e in (-1, 1):
            k.box(trim, (0.07, 1.72, 0.05), (e * (half + 0.04), 6.1, 0.015), F)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        x, z = 3.4 * math.cos(a), 3.4 * math.sin(a)
        k.box(clay, (0.5, 0.34, 0.5), (x, TOP - 0.02, z))
        k.turned(trim, [(0.0, 0), (0.23, 0), (0.23, 0.1), (0.17, 0.16), (0.165, 1.2), (0.135, 2.95), (0.2, 3.0), (0.2, 3.1), (0.0, 3.1)], 10, at=(x, TOP + 0.3, z))
    k.turned(trim, [(3.18, 9.0), (3.18, 8.62), (3.62, 8.62), (3.62, 9.02), (3.7, 9.06), (3.92, 9.18), (3.98, 9.28)], 40)
    k.turned(copper, [(3.98, 9.28), (4.0, 9.36), (3.6, 9.46), (2.2, 9.66)], 40)
    k.turned(trim, [(2.2, 8.72), (3.3, 8.72)], 40)
    # The clock stage.
    for i, F in enumerate(edges(low)):
        h = F.long / 2
        if F.long > 2:
            b.wall(white, F, 9.4, 12.5, [])
            k.box(trim, (2.36, 2.44, 0.05), (0, 9.86, 0.0), F)
            k.box(trim, (2.5, 0.07, 0.12), (0, 12.28, 0.02), F)
            dial(k, face, gold, F, 11.08, 1.14, 0.05)
        else:
            q = (-0.27, 0.27, 10.1, 11.75)
            b.wall(white, F, 9.4, 12.5, [q])
            b.light(white, F, q, trim, 0.1, sill=trim, bars=3, up=4, t=0.04, which=0)
            for e in (-1, 1):
                k.box(trim, (0.07, 1.77, 0.05), (e * 0.31, 10.05, 0.015), F)
    for r0, r1, y0, y1, c in ((0.0, 0.1, 12.36, 12.5, trim), (0.1, 0.22, 12.5, 12.62, trim), (0.26, 0.26, 12.62, 12.78, copper)):
        rows = [[(x, y, z) for x, z in out(low, r)] for r, y in ((r0, y0), (r1, y1))]
        k.grid(c, rows, closed=True, angle=20)
    k.grid(copper, [[(x, 12.78, z) for x, z in out(low, 0.26)], [(x, 12.92, z) for x, z in out(low, -0.12)]], closed=True, angle=20)
    # The belfry, open all round.
    top = octagon(2.2, 1.17)
    for F in edges(top):
        wide = F.long > 2
        half, spring = (0.75, 14.2) if wide else (0.36, 14.05)
        s = F.long / 2
        k.arch(trim, F, -s, s, 12.85, 15.2, 0, half, spring, thick=0.24, n=10, rear=True)
        for e in (-1, 1):
            k.box(trim, (s - half + 0.02, 0.09, 0.1), (e * (s + half) / 2, spring - 0.1, 0.02), F)
    lid(roofed, octagon(2.0, 1.05), 12.95)
    k.poly(trim, *[(x, 15.1, z) for x, z in octagon(2.0, 1.05)])
    k.poly(trim, *[(x, 15.1, z) for x, z in octagon(2.0, 1.05)[::-1]])
    # Its bells on their beams.
    for z in (-0.75, 0.0, 0.75):
        k.box(dark, (3.6, 0.14, 0.14), (0, 14.78, z))
        big = 0.42 if z == 0 else 0.3
        x = 0.35 if z else -0.1
        k.turned(bronze, [(big * r, 14.72 - 1.9 * big + 1.9 * big * y) for r, y in ((0.0, 0.3), (0.86, 0.02), (1.0, 0.0), (0.82, 0.12), (0.62, 0.4), (0.5, 0.78), (0.32, 0.98), (0.0, 1.0))], 14, at=(x, 0, z))
    # Its dome, eight copper gores; the little gallery and the ball.
    eave = [(2.2, 15.06), (2.34, 15.1), (2.38, 15.3), (2.3, 15.34)]
    dome = [(2.3, 15.34), (2.24, 15.6), (2.12, 15.9), (1.92, 16.22), (1.66, 16.52), (1.34, 16.78), (1.0, 16.98), (0.86, 17.05), (0.0, 17.08)]
    at = lambda r, y: [(x, y, z) for x, z in octagon(r, r * 0.53)]  # noqa: E731
    k.grid(copper, [at(*q) for q in eave], closed=True, angle=20)
    k.grid(lead, [at(max(r, 0.01), y) for r, y in dome], closed=True, angle=16)
    for i in range(8):
        k.pipe(copper, [at(r + 0.01, y)[i] for r, y in dome[:-1]], 0.035, 5)
    k.turned(trim, [(0.0, 17.04), (0.98, 17.04), (0.98, 17.12), (0.0, 17.12)], 20)
    for i in range(16):
        a = TAU * i / 16
        k.turned(trim, [(0.05, 17.1), (0.075, 17.25), (0.045, 17.4), (0.06, 17.6)], 6, at=(0.88 * math.cos(a), 0, 0.88 * math.sin(a)))
    k.turned(copper, [(0.78, 17.58), (0.98, 17.58), (0.98, 17.68), (0.78, 17.68), (0.78, 17.58)], 20)
    k.turned(dark, [(0.46, 17.1), (0.46, 17.7), (0.0, 17.72)], 8)
    k.turned(trim, [(0.0, 17.7), (0.5, 17.7), (0.46, 17.8), (0.2, 17.84)], 12)
    k.ball(gilt, 0.4, (0, 18.16, 0), segs=16, rings=10)
    return b


def stairs(k, trim, dark, F):
    """Two flights up to its door from either side, a wide arch under the landing."""
    deep, top, n = 1.35, 1.4, 7
    k.box(trim, (2.3, 0.14, deep), (0, top - 0.14, deep / 2 + 0.03), F)
    foot, half = 2.95, 1.15
    # The front of them: a string that runs down either way over a half-round arch.
    steps = 16
    arc = [(-1.75 * math.cos(math.pi * i / steps), max(-0.6, 0.02 + 1.02 * math.sin(math.pi * i / steps))) for i in range(steps + 1)]

    def over(s):
        return top - 0.13 if abs(s) <= half else top - 0.13 - (top - 0.05) * (abs(s) - half) / (foot - half)
    for (a, ya), (c, yc) in zip(arc, arc[1:]):
        for d, flip in ((deep, False), (deep - 0.2, True)):
            q = [F(c, yc, d), F(a, ya, d), F(a, over(a), d), F(c, over(c), d)]
            k.poly(trim, *(q[::-1] if flip else q))
        k.poly(trim, F(a, ya, deep), F(c, yc, deep), F(c, yc, deep - 0.2), F(a, ya, deep - 0.2))
    for e in (-1, 1):
        q = [F(e * 1.75, -0.7, deep), F(e * foot, -0.7, deep), F(e * foot, over(foot), deep), F(e * 1.75, over(1.75), deep)]
        k.poly(trim, *(q[::-1] if e > 0 else q))
        for i in range(n):
            s = half + (foot - half) * (i + 0.5) / n
            y = top - (i + 1) * top / (n + 0.4)
            k.box(trim, ((foot - half) / n + 0.03, 0.07, deep - 0.05), (e * s, y, deep / 2 + 0.03), F)
            k.box(trim, (0.05, top / n, deep - 0.1), (e * (s - (foot - half) / n / 2), y, deep / 2 + 0.03), F)
        rail = [(e * half, top + 0.95), (e * foot, 0.98)]
        for d in (deep - 0.08,):
            k.pipe(trim, [F(s, y, d) for s, y in rail], 0.035, 5)
            for i in range(11):
                t = i / 10
                s = half + (foot - half) * t
                k.box(trim, (0.035, 0.98, 0.035), (e * s, over(s) + 0.05, d), F)
        k.box(trim, (0.12, 1.15, 0.12), (e * foot, -0.05, deep - 0.08), F)
        k.box(trim, (0.1, 1.05, 0.1), (e * half, top - 0.02, deep - 0.08), F)
    k.box(trim, (2 * half, 0.07, 0.07), (0, top + 0.92, deep - 0.08), F)
    for i in range(1, 14):
        k.box(trim, (0.035, 0.94, 0.035), (-half + 2 * half * i / 14, top - 0.01, deep - 0.08), F)
    k.poly(dark, F(1.9, -0.6, 0.0), F(-1.9, -0.6, 0.0), F(-1.9, 1.15, 0.0), F(1.9, 1.15, 0.0))


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    b = clock()
    o = join([s.solid(t) for s, t in b.skins if s.faces] + [b.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 4.0, 0.55, 14, True)
    export(os.path.join(out_, name + ".glb"), [o])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "0,8.6,0,24").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((90, 3), (50, 25), (-90, 12), (180, 20)), 900)
