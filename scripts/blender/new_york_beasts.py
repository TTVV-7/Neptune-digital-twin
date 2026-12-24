"""The beasts of the natural history museum on Central Park West, for the halls City Drive drives through (new_york_museum.py): two dinosaurs' bones,
elephants, a blue whale and the small animals behind glass. All our own, worked out from what the animals were and are. Metres, y up; each is
built facing +u in a place of its own ( spot: where it stands, how it's turned, how big ), then put there.
"""
import math

from mathutils import Vector

from mason import TAU, limb, mix, table


def spot(at, turn=0.0, size=1.0):
    """Points ( forward, up, to its right ) of a beast that stands at ( x, y, z ), turned, in the hall's own axes."""
    c, s = math.cos(turn), math.sin(turn)
    return lambda u, v, w=0.0: (at[0] + (u * c - w * s) * size, at[1] + v * size, at[2] + (u * s + w * c) * size)


# ---------------------------------------------------------------- Bones.

def bone(k, m, a, b, r, ends=(1.7, 1.55), sides=6):
    """A long bone: a shaft that swells to a knob at each end."""
    a, b = Vector(a), Vector(b)
    k.pipe(m, [a.lerp(b, t) for t in (0, 0.07, 0.22, 0.5, 0.78, 0.93, 1)], [r * q for q in (ends[0] * 0.75, ends[0], 1.08, 0.92, 1.05, ends[1], ends[1] * 0.72)], sides)


def spine(k, m, P, line, n, r, tall, wide=None, under=None, lean=0.45, first=0.0, last=1.0):
    """A row of n vertebrae along line ( t 0..1 -> u, v, w ): r( t ) how thick, tall( t ) the blade on top of each, wide( t ) its side
    wings, under( t ) what hangs below it ( a tail's ). Gives each one's ( spot, along, up, side )."""
    at = [Vector(P(*line(mix(first, last, i / n)))) for i in range(n + 1)]
    out = []
    for i in range(n):
        t = mix(first, last, (i + 0.5) / n)
        a, b = at[i], at[i + 1]
        d = (b - a).normalized()
        side = d.cross(Vector((0, 1, 0))).normalized()
        up = side.cross(d).normalized()
        q, p = r(t), a.lerp(b, 0.5)
        k.pipe(m, [a.lerp(b, 0.06), p, a.lerp(b, 0.94)], [q, q * 0.76, q], 6)
        h = tall(t)
        if h > 0.02:
            k.pipe(m, [p + up * q * 0.5, p + up * (q + h * 0.55) - d * h * lean * 0.5, p + up * (q + h) - d * h * lean], [q * 0.62, q * 0.36, q * 0.5], 4, squash=0.3)
        if wide:
            w = wide(t)
            for e in (-1, 1) if w > 0.02 else ():
                k.pipe(m, [p + up * q * 0.4 + side * e * q * 0.5, p + up * (q * 0.55 + w * 0.12) + side * e * (q + w) - d * w * 0.25], q * 0.34, 4, q * 0.16)
        if under and under(t) > 0.02:
            h = under(t)
            k.pipe(m, [p - up * q * 0.7, p - up * (q + h) - d * h * 0.7], q * 0.36, 4, q * 0.16)
        out.append((p, d, up, side, t))
    return out


def ribs(k, m, back, long, r, broad, belly=1.0):
    """A pair of ribs from each of these vertebrae, curving out, down and in: long( i ), broad( i ) how far down and out."""
    n = len(back)
    for i, (p, d, up, side, _) in enumerate(back):
        h, w = long(i / max(1, n - 1)), broad(i / max(1, n - 1))
        for e in (-1, 1):
            pts = []
            for j in range(7):
                a = mix(-0.32, 2.35 * belly, j / 6)
                pts.append(p + side * e * math.sin(max(a, 0.0) if j else 0.12) * w + up * ((math.cos(a) - 1) * h * 0.56 + 0.06) - d * h * 0.26 * (j / 6))
            k.pipe(m, pts, [r * q for q in (0.9, 1.1, 1.0, 0.95, 0.9, 0.8, 0.5)], 4)


def foot(k, m, P, at, toes, long, r, claw=0.16, spread=0.42, flat=0.03):
    """Toes from an ankle, down and forward, each ending in a claw."""
    for i in range(toes):
        a = (i - (toes - 1) / 2) * spread
        c, s = math.cos(a), math.sin(a)
        to = lambda f, v: P(at[0] + c * long * f, v, at[2] + s * long * f)  # noqa: E731, B023
        k.pipe(m, [P(*at), to(0.38, at[1] * 0.42 + flat), to(0.72, flat + r * 1.2), to(0.95, flat + r)], [r * 1.25, r, r * 1.12, r * 0.85], 5)
        k.pipe(m, [to(0.95, flat + r), to(0.95 + claw / long * 0.6, flat + r * 1.5), to(0.95 + claw / long, flat * 0.4)], [r * 0.8, r * 0.6, r * 0.05], 4)


def tyrannosaur(k, m, teeth, at, turn=0.0, size=1.0, jaw=0.5):
    """The big hunter, 12 m of it, striding with its jaws open."""
    P = spot(at, turn, size)
    keys = [(0.0, -6.9, 3.75, 0.9), (0.18, -4.6, 3.35, 0.42), (0.34, -2.3, 3.2, 0.1), (0.46, -0.6, 3.25, 0.0), (0.54, 0.4, 3.35, 0.0), (0.7, 2.2, 3.55, 0.0), (0.78, 2.95, 3.9, 0.0), (0.88, 3.45, 4.5, 0.0), (1.0, 4.0, 4.75, 0.0)]
    line = lambda t: tuple(table(keys, t))  # noqa: E731
    thick = lambda t: table([(0, 0.022), (0.2, 0.085), (0.44, 0.16), (0.7, 0.16), (0.8, 0.155), (1.0, 0.14)], t)[0]  # noqa: E731
    spine(k, m, P, line, 30, thick, lambda t: 0.42 * (t / 0.42) ** 1.2, lambda t: 0.3 * max(0, t / 0.42 - 0.35), lambda t: 0.34 * min(1, t / 0.2) * (1 - t * 1.4), 0.5, 0.0, 0.42)
    spine(k, m, P, line, 5, thick, lambda t: 0.5, lambda t: 0.2, None, 0.1, 0.42, 0.54)
    back = spine(k, m, P, line, 12, thick, lambda t: 0.44, lambda t: 0.24, None, 0.12, 0.54, 0.76)
    spine(k, m, P, line, 8, thick, lambda t: mix(0.36, 0.22, (t - 0.76) / 0.24), lambda t: 0.16, None, 0.0, 0.76, 1.0)
    ribs(k, m, back, lambda i: mix(0.7, 1.75, min(1, (1 - i) * 1.6 + 0.35)) if i > 0.25 else mix(0.75, 1.7, i / 0.25), 0.045, lambda i: mix(0.45, 0.66, math.sin(math.pi * min(1, i + 0.2))))
    # Its hips: a long blade along the back each side, and the two bones that point down between its legs.
    for e in (-1, 1):
        k.grid(m, [[P(u, v, e * (0.22 + b)) for b in (0.0, 0.07)] for u, v in ((-0.95, 3.32), (-0.9, 3.75), (-0.2, 4.0), (0.55, 3.98), (0.95, 3.6), (0.72, 3.15), (0.1, 2.95), (-0.6, 3.05), (-0.95, 3.32))], angle=30)
        for b in (0.0, 0.07):
            k.poly(m, *[P(u, v, e * (0.22 + b)) for u, v in ((-0.95, 3.32), (-0.9, 3.75), (-0.2, 4.0), (0.55, 3.98), (0.95, 3.6), (0.72, 3.15), (0.1, 2.95), (-0.6, 3.05))])
        bone(k, m, P(0.35, 3.0, e * 0.2), P(0.62, 1.95, e * 0.07), 0.07)
        bone(k, m, P(-0.2, 3.0, e * 0.2), P(-1.0, 2.1, e * 0.07), 0.055)
        # The legs, one before the other.
        f = 0.62 if e < 0 else -0.5
        knee, ankle, ball = (0.95 + f * 0.75, 2.15, e * 0.5), (0.1 + f * 1.05, 1.12, e * 0.5), (0.45 + f * 1.3, 0.36, e * 0.5)
        bone(k, m, P(0.05, 3.08, e * 0.34), P(*knee), 0.13, (1.6, 1.7), 7)
        bone(k, m, P(*knee), P(*ankle), 0.1, (1.7, 1.35))
        bone(k, m, P(knee[0] - 0.1, knee[1] - 0.05, e * 0.6), P(ankle[0] - 0.02, ankle[1] + 0.1, e * 0.57), 0.04)
        for w in (-0.1, 0.0, 0.1):
            bone(k, m, P(ankle[0], ankle[1], e * 0.5 + w), P(ball[0], ball[1], e * 0.5 + w * 1.7), 0.052, (1.3, 1.3), 5)
        foot(k, m, P, ball, 3, 0.75, 0.062, 0.24, 0.45)
        # The small arms, and the shoulder blade each hangs from.
        k.grid(m, [[P(u, v, e * (w + b)) for b in (0.0, 0.05)] for u, v, w in ((1.55, 3.75, 0.5), (1.75, 3.55, 0.56), (2.45, 3.0, 0.5), (2.78, 2.62, 0.3), (2.6, 2.5, 0.3), (2.25, 2.85, 0.5), (1.5, 3.52, 0.56), (1.55, 3.75, 0.5))], angle=30)
        k.poly(m, *[P(u, v, e * w) for u, v, w in ((1.55, 3.75, 0.5), (1.75, 3.55, 0.56), (2.45, 3.0, 0.5), (2.78, 2.62, 0.3), (2.6, 2.5, 0.3), (2.25, 2.85, 0.5), (1.5, 3.52, 0.56))])
        bone(k, m, P(2.62, 2.66, e * 0.42), P(2.42, 2.28, e * 0.46), 0.045)
        bone(k, m, P(2.42, 2.28, e * 0.46), P(2.72, 2.12, e * 0.42), 0.032)
        for w in (-0.04, 0.05):
            k.pipe(m, [P(2.72, 2.12, e * 0.42 + w), P(2.86, 2.04, e * 0.42 + w * 1.6), P(2.93, 1.9, e * 0.42 + w * 1.5)], [0.026, 0.024, 0.004], 4)
    # The head: 1.5 m of it, tipped a little to look down at whoever's coming.
    big, tip = 1.16, -0.16
    neck = line(1.0)

    def H(x, y, z, open_=0.0):
        if open_:
            hx, hy = 0.04, -0.06
            c, s = math.cos(-open_), math.sin(-open_)
            x, y = hx + (x - hx) * c - (y - hy) * s, hy + (x - hx) * s + (y - hy) * c
        c, s = math.cos(tip), math.sin(tip)
        return P(neck[0] + (x * c - y * s) * big, neck[1] - 0.12 + (x * s + y * c) * big, z * big)

    wide = lambda x: table([(0.0, 0.33), (0.3, 0.33), (0.55, 0.24), (0.9, 0.17), (1.2, 0.13), (1.36, 0.05)], x)[0]  # noqa: E731
    low = lambda x: table([(0.0, -0.1), (0.25, -0.02), (0.6, -0.05), (0.95, -0.06), (1.36, 0.02)], x)[0]  # noqa: E731
    high = lambda x: table([(0.0, 0.5), (0.3, 0.52), (0.5, 0.5), (0.8, 0.42), (1.1, 0.36), (1.28, 0.26), (1.36, 0.1)], x)[0]  # noqa: E731
    xs = [mix(0.0, 1.36, i / 11) for i in range(12)]
    # (The roof of its skull, its snout shut at the front, and the bars round the holes in its sides.)
    k.grid(m, [[H(x, high(x) - 0.05 * abs(q) ** 2, wide(x) * q * 0.86) for q in (-1, -0.5, 0, 0.5, 1)] for x in xs], angle=50)
    k.grid(m, [[H(x, high(x) - 0.12, wide(x) * q * 0.7) for q in (-1, 0, 1)] for x in xs], angle=50)
    for e in (-1, 1):
        side = lambda x, y, q=1.0, e=e: H(x, y, e * wide(x) * q)  # noqa: E731
        k.grid(m, [[side(x, mix(low(x), min(high(x) - 0.02, low(x) + h), t), 1.0) for t in (0, 0.5, 1)] for x, h in ((0.5, 0.13), (0.62, 0.15), (0.74, 0.17), (0.86, 0.24), (0.96, 0.5), (1.1, 0.5), (1.24, 0.5), (1.36, 0.5))], angle=50)
        k.grid(m, [[side(x, mix(low(x), min(high(x) - 0.03, low(x) + h), t), 0.72) for t in (0, 1)] for x, h in ((0.5, 0.13), (0.74, 0.17), (0.96, 0.5), (1.24, 0.5), (1.36, 0.5))], angle=50)
        for pts, r in ((((0.5, 0.02), (0.55, 0.25), (0.5, 0.47)), 0.055), (((0.5, 0.0), (0.28, 0.0), (0.05, -0.02)), 0.062), (((0.3, 0.04), (0.27, 0.26), (0.3, 0.49)), 0.052), (((0.03, -0.06), (0.05, 0.22), (0.02, 0.47)), 0.062), (((0.3, 0.47), (0.14, 0.45), (0.02, 0.46)), 0.05), (((0.5, 0.47), (0.75, 0.38), (0.98, 0.3)), 0.055), (((0.5, 0.45), (0.38, 0.5), (0.28, 0.46)), 0.06)):
            k.pipe(m, [side(x, y) for x, y in pts], r * big * size, 5)
        for i in range(12):
            x = mix(0.55, 1.33, i / 11)
            h = (0.1 + 0.075 * math.sin(i * 2.1 + 1)) * (1.25 if 4 < i < 10 else 0.85)
            k.pipe(teeth, [side(x, low(x) + 0.02, 0.94), side(x - 0.012, low(x) - h * 0.6, 0.97), side(x - 0.045, low(x) - h, 0.9)], [0.026 * big * size, 0.02 * big * size, 0.002], 4)
        # The lower jaw, swung open.
        deep = lambda x: table([(0.0, 0.12), (0.2, 0.24), (0.5, 0.2), (0.9, 0.15), (1.2, 0.15), (1.3, 0.07)], x)[0]  # noqa: E731
        J = lambda x, y, q=1.0, e=e: H(x, y, e * wide(x + 0.04) * q * 0.9, jaw)  # noqa: E731
        js = [mix(0.0, 1.3, i / 9) for i in range(10)]
        top = lambda x: -0.09 + 0.05 * (x / 1.3) ** 2 + (0.05 if 0.12 < x < 0.4 else 0)  # noqa: E731
        k.grid(m, [[J(x, top(x), 0.86), J(x, top(x), 1.0), J(x, top(x) - deep(x) * 0.5, 1.06), J(x, top(x) - deep(x), 0.94), J(x, top(x) - deep(x), 0.8), J(x, top(x) - deep(x) * 0.5, 0.82)] for x in js], True, 50, True)
        for i in range(11):
            x = mix(0.5, 1.26, i / 10)
            h = 0.075 + 0.04 * math.sin(i * 1.7)
            k.pipe(teeth, [J(x, top(x) - 0.01, 0.94), J(x - 0.02, top(x) + h, 0.96)], 0.02 * big * size, 4, 0.002)


def longneck(k, m, at, turn=0.0, size=1.0, detail=1.0):
    """The long-necked one, reared up on its hind legs, its head 15 m up and its tail swept round behind."""
    P = spot(at, turn, size)
    keys = [(0.0, -7.3, 2.3, 2.3), (0.1, -6.5, 1.35, 2.1), (0.2, -5.1, 0.85, 1.4), (0.3, -3.5, 0.95, 0.6), (0.38, -2.2, 1.7, 0.15), (0.46, -0.6, 2.65, 0.0), (0.51, 0.1, 3.3, 0.0), (0.58, 0.85, 4.55, 0.0), (0.65, 1.75, 5.85, 0.0), (0.7, 2.15, 6.7, 0.0), (0.8, 2.45, 9.2, 0.05), (0.9, 2.75, 12.0, 0.15), (0.96, 3.2, 13.7, 0.2), (1.0, 3.85, 14.35, 0.2)]
    line = lambda t: tuple(table(keys, t))  # noqa: E731
    thick = lambda t: table([(0, 0.018), (0.12, 0.05), (0.3, 0.13), (0.45, 0.2), (0.6, 0.2), (0.7, 0.19), (0.85, 0.14), (1.0, 0.085)], t)[0]  # noqa: E731
    n = lambda q: max(4, round(q * detail))  # noqa: E731
    spine(k, m, P, line, n(40), thick, lambda t: 0.42 * (t / 0.45) ** 1.6, lambda t: 0.36 * max(0, t / 0.45 - 0.4), lambda t: 0.3 * min(1, t / 0.18) * (1 - t * 1.6), 0.5, 0.0, 0.45)
    spine(k, m, P, line, 5, thick, lambda t: 0.52, lambda t: 0.24, None, 0.1, 0.45, 0.52)
    back = spine(k, m, P, line, n(9), thick, lambda t: 0.46, lambda t: 0.34, None, 0.1, 0.52, 0.66)
    spine(k, m, P, line, n(16), thick, lambda t: mix(0.3, 0.07, (t - 0.66) / 0.34), lambda t: mix(0.34, 0.09, (t - 0.66) / 0.34), lambda t: mix(0.12, 0.05, (t - 0.66) / 0.34), 0.1, 0.66, 0.985)
    ribs(k, m, back, lambda i: mix(1.5, 2.15, math.sin(math.pi * min(1, i * 0.8 + 0.2))), 0.055, lambda i: mix(0.7, 0.98, math.sin(math.pi * min(1, i * 0.8 + 0.2))))
    for e in (-1, 1):
        k.grid(m, [[P(u, v, e * (0.3 + b)) for b in (0.0, 0.09)] for u, v in ((-0.75, 2.75), (-0.75, 3.35), (-0.15, 3.95), (0.45, 4.15), (0.72, 3.7), (0.4, 3.05), (0.0, 2.7), (-0.75, 2.75))], angle=30)
        for b in (0.0, 0.09):
            k.poly(m, *[P(u, v, e * (0.3 + b)) for u, v in ((-0.75, 2.75), (-0.75, 3.35), (-0.15, 3.95), (0.45, 4.15), (0.72, 3.7), (0.4, 3.05), (0.0, 2.7))])
        bone(k, m, P(0.45, 3.0, e * 0.28), P(0.95, 2.2, e * 0.1), 0.085)
        bone(k, m, P(-0.3, 2.8, e * 0.28), P(-0.7, 1.75, e * 0.12), 0.07)
        # Its hind legs, thick as posts.
        f = 0.35 if e > 0 else -0.25
        knee, ankle = (0.42 + f, 1.62, e * 0.72), (0.02 + f, 0.42, e * 0.74)
        bone(k, m, P(0.0, 3.0, e * 0.5), P(*knee), 0.15, (1.55, 1.6), 7)
        bone(k, m, P(*knee), P(*ankle), 0.115, (1.55, 1.5))
        bone(k, m, P(knee[0] - 0.1, knee[1] - 0.05, e * 0.86), P(ankle[0], ankle[1] + 0.06, e * 0.86), 0.05)
        foot(k, m, P, ankle, 4, 0.55, 0.075, 0.15, 0.42)
        # The shoulder blade, and its fore legs flung out before it.
        k.grid(m, [[P(u, v, e * (w + b)) for b in (0.0, 0.06)] for u, v, w in ((0.75, 5.55, 0.62), (1.05, 5.75, 0.62), (2.0, 5.2, 0.82), (2.6, 4.75, 0.6), (2.35, 4.45, 0.6), (1.7, 4.9, 0.86), (0.75, 5.55, 0.62))], angle=30)
        k.poly(m, *[P(u, v, e * w) for u, v, w in ((0.75, 5.55, 0.62), (1.05, 5.75, 0.62), (2.0, 5.2, 0.82), (2.6, 4.75, 0.6), (2.35, 4.45, 0.6), (1.7, 4.9, 0.86))])
        el, wr = (3.35, 4.55 + 0.35 * e, e * 1.05), (4.25, 5.0 + 0.7 * e, e * 1.0)
        bone(k, m, P(2.45, 4.7, e * 0.74), P(*el), 0.095, (1.6, 1.5))
        bone(k, m, P(*el), P(*wr), 0.062, (1.5, 1.4))
        bone(k, m, P(el[0], el[1] - 0.1, el[2] + e * 0.08), P(wr[0], wr[1] - 0.1, wr[2] + e * 0.05), 0.045)
        for i in range(5):
            a = (i - 2) * 0.33
            tipd = P(wr[0] + 0.5 * math.cos(a), wr[1] + 0.12 + 0.5 * math.sin(a) * 0.9, wr[2] + 0.07 * (i - 2))
            k.pipe(m, [P(*wr), tuple(Vector(P(*wr)).lerp(Vector(tipd), 0.62)), tipd], [0.055 * size, 0.045 * size, 0.012 * size], 4)
    # A small long head.
    u, v, w = line(1.0)
    k.grid(m, [[P(u + x, v + y + math.cos(TAU * j / 8) * b, w + math.sin(TAU * j / 8) * c) for j in range(8)] for x, y, b, c in ((-0.22, -0.02, 0.05, 0.06), (-0.12, 0.02, 0.17, 0.13), (0.06, 0.02, 0.18, 0.13), (0.2, -0.04, 0.12, 0.1), (0.42, -0.12, 0.085, 0.1), (0.52, -0.15, 0.04, 0.07))], True, 50, True)
    k.pipe(m, [P(u - 0.12, v - 0.17, w), P(u + 0.15, v - 0.26, w), P(u + 0.46, v - 0.27, w)], [0.05 * size, 0.055 * size, 0.04 * size], 5, squash=1.6)


# ---------------------------------------------------------------- Hides.

def tube(k, m, P, pts, n=10, rows=10, flat=1.0, caps=True):
    """A smooth limb or body along ( u, v, w, radius ), flat: how much narrower than tall it is."""
    line = [(i / (len(pts) - 1), *p) for i, p in enumerate(pts)]
    out = []
    for i in range(rows + 1):
        t = i / rows
        u, v, w, r = table(line, t)
        a, b = table(line, max(0, t - 0.03)), table(line, min(1, t + 0.03))
        d = (Vector(b[:3]) - Vector(a[:3])).normalized()
        side = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.92 else Vector((1, 0, 0))).normalized()
        up = side.cross(d).normalized()
        out.append([P(*(Vector((u, v, w)) + (up * math.cos(TAU * j / n) + side * math.sin(TAU * j / n) * flat) * r)) for j in range(n)])
    k.grid(m, out, True, 75, caps)


def elephant(k, hide, ivory, at, turn=0.0, size=1.0, trunk=0, stride=1):
    """An African elephant, 3.2 m at the shoulder. trunk: 0 hanging, 1 curled up before it, 2 held out."""
    P = spot(at, turn, size)
    tube(k, hide, P, [(-1.75, 1.75, 0, 0.3), (-1.55, 2.05, 0, 0.8), (-0.8, 2.15, 0, 1.04), (0.1, 2.1, 0, 1.08), (0.9, 2.3, 0, 1.0), (1.35, 2.5, 0, 0.78), (1.65, 2.65, 0, 0.5)], 12, 10, 0.8)
    for u, w, f in ((-1.2, 0.48, 0.25 * stride), (-1.3, -0.48, -0.22 * stride), (0.85, 0.46, -0.28 * stride), (0.95, -0.46, 0.22 * stride)):
        tube(k, hide, P, [(u, 1.85, w, 0.48), (u + f * 0.4, 1.25, w, 0.34), (u + f * 0.75, 0.6, w, 0.25), (u + f, 0.12, w, 0.29), (u + f, 0.0, w, 0.3)], 8, 5)
    tube(k, hide, P, [(1.35, 2.75, 0, 0.55), (1.7, 3.0, 0, 0.62), (2.1, 2.95, 0, 0.56), (2.4, 2.6, 0, 0.38)], 10, 5, 0.86)
    way = [[(2.25, 2.65, 0, 0.32), (2.6, 2.2, 0, 0.24), (2.68, 1.5, 0, 0.18), (2.62, 0.85, 0, 0.13), (2.8, 0.45, 0, 0.09)],
           [(2.25, 2.65, 0, 0.32), (2.65, 2.15, 0, 0.24), (2.85, 1.55, 0, 0.18), (3.2, 1.3, 0, 0.14), (3.45, 1.6, 0, 0.11), (3.25, 1.85, 0, 0.08)],
           [(2.25, 2.7, 0, 0.32), (2.8, 2.6, 0, 0.24), (3.4, 2.75, 0, 0.17), (3.95, 3.05, 0, 0.12), (4.25, 3.0, 0, 0.08)]][trunk]
    tube(k, hide, P, way, 8, 10)
    for e in (-1, 1):
        # (Ears like sails, hung from behind the eye.)
        rows = []
        for i in range(6):
            t = i / 5
            rows.append([P(1.75 - t * 1.05 + 0.1 * math.sin(q * 3), mix(3.35 - t * 0.15, 1.75 + t * 0.5, q) + 0.12 * math.sin(math.pi * t), e * (0.52 + 0.62 * t * (1 - 0.45 * q) + 0.08 * math.sin(math.pi * q))) for q in (0, 0.2, 0.45, 0.7, 1)])
        k.grid(hide, rows, angle=60)
        k.pipe(ivory, [P(2.2, 2.2, e * 0.26), P(2.65, 1.85, e * 0.36), P(3.05, 1.82, e * 0.36), P(3.35, 2.0, e * 0.3)], [0.075 * size, 0.07 * size, 0.055 * size, 0.012 * size], 6)
    k.pipe(hide, [P(-1.85, 2.2, 0), P(-2.0, 1.6, 0), P(-1.95, 0.95, 0)], [0.06 * size, 0.04 * size, 0.05 * size], 4)


def beast(k, hide, dark, at, turn=0.0, size=1.0, horns=0, mane=False, neck=0.55, bulk=1.0):
    """A small four-legged one behind the glass: a deer, an antelope, a bison, by its horns and bulk."""
    P = spot(at, turn, size)
    tube(k, hide, P, [(-0.72, 0.98, 0, 0.12), (-0.55, 1.0, 0, 0.27 * bulk), (0.0, 0.98, 0, 0.27 * bulk), (0.5, 1.05 + 0.06 * bulk, 0, 0.29 * bulk), (0.72, 1.12, 0, 0.17)], 7, 6, 0.75)
    for u, w in ((-0.52, 0.13), (-0.46, -0.13), (0.45, 0.13), (0.52, -0.13)):
        k.pipe(hide, [P(u, 0.95, w), P(u + 0.03, 0.5, w), P(u, 0.0, w)], [0.1 * size * bulk, 0.05 * size, 0.045 * size], 4)
    hx, hy = 0.98, 1.0 + neck
    k.pipe(dark if mane else hide, [P(0.6, 1.1, 0), P(0.82, 1.1 + neck * 0.5, 0), P(hx, hy, 0)], [0.21 * size * bulk, 0.13 * size * bulk, 0.1 * size * bulk], 6)
    k.pipe(dark if mane else hide, [P(hx - 0.1, hy + 0.05, 0), P(hx + 0.1, hy, 0), P(hx + 0.36, hy - 0.14, 0)], [0.1 * size * bulk, 0.105 * size * bulk, 0.055 * size * bulk], 6)
    for e in (-1, 1) if horns else ():
        if horns == 1:
            k.pipe(dark, [P(hx - 0.02, hy + 0.1, e * 0.05), P(hx - 0.14, hy + 0.4, e * 0.14), P(hx - 0.06, hy + 0.72, e * 0.18)], 0.022 * size, 4, 0.006 * size)
        elif horns == 2:
            k.pipe(dark, [P(hx, hy + 0.08, e * 0.06), P(hx - 0.02, hy + 0.32, e * 0.28), P(hx + 0.12, hy + 0.62, e * 0.34)], 0.024 * size, 4, 0.01 * size)
            for q in (0.35, 0.7):
                k.pipe(dark, [P(hx - 0.02 + q * 0.05, hy + 0.1 + q * 0.42, e * (0.1 + q * 0.24)), P(hx + 0.2, hy + 0.3 + q * 0.42, e * (0.12 + q * 0.2))], 0.016 * size, 4, 0.005 * size)
        else:
            k.pipe(dark, [P(hx + 0.02, hy + 0.05, e * 0.1), P(hx, hy + 0.06, e * 0.3), P(hx, hy + 0.24, e * 0.34)], 0.04 * size, 4, 0.01 * size)


def blue_whale(k, back, belly, dark, P, rings=46, n=44):
    """A blue whale, 28.6 m, along +u from its tail (u -14.3) to its chin (u 14.3), bent a little as it dives: P puts its points where they go."""
    half = 14.3
    prof = [(-14.3, 0.16, 0.12), (-12.9, 0.28, 0.44), (-10.5, 0.55, 0.8), (-7.0, 1.12, 1.35), (-3.0, 1.75, 1.85), (1.5, 2.12, 2.1), (5.0, 2.12, 2.02), (8.0, 1.95, 1.75), (10.5, 1.68, 1.35), (12.5, 1.22, 0.92), (13.7, 0.7, 0.52), (14.3, 0.1, 0.1)]
    bend = lambda u: 0.0052 * (u + 2) ** 2 if u > -2 else 0.034 * (-u - 2) ** 1.95  # noqa: E731

    def skin(u, a, out=0.0):
        """a: round it, 0 on top, pi underneath."""
        w, h = table(prof, u)
        c, s = math.cos(a), math.sin(a)
        # (Its lower jaw is broad and full, the upper one flat.)
        front = max(0.0, (u - 4) / 10.3)
        y = c * h * (1 - 0.42 * front if c > 0 else 1.0 + 0.12 * front)
        x = s * w * (1 + 0.05 * front)
        r = 1 + out
        return P(u, y * r - bend(u), x * r)

    us = [half * math.sin(math.pi * (i / rings - 0.5)) for i in range(rings + 1)]
    us = [mix(-half, half, i / rings) * 0.35 + u * 0.65 for i, u in enumerate(us)]
    under = [j for j in range(n + 1) if abs(TAU * j / n - math.pi) < 1.42]
    pleat = lambda u, j: -0.028 if j % 2 and -1.5 < u < 13.4 else 0.0  # noqa: E731
    top = [j for j in range(n + 1) if abs(TAU * j / n - math.pi) >= 1.42 - TAU / n]
    k.grid(belly, [[skin(u, TAU * j / n, pleat(u, j)) for j in under] for u in us], angle=75)
    for part in ([j for j in top if j <= n / 2], [j for j in top if j > n / 2]):
        k.grid(back, [[skin(u, TAU * j / n) for j in part] for u in us], angle=75)
    # The line of its mouth, drooping to the eye.
    for e in (-1, 1):
        line = [(14.15, 1.45), (12.5, 1.4), (10.5, 1.34), (8.6, 1.36), (7.4, 1.5), (6.9, 1.72)]
        k.pipe(dark, [skin(u, e * a, 0.0) for u, a in line], [0.025, 0.04, 0.045, 0.045, 0.045, 0.02], 5)
        k.ball(dark, 0.11, skin(6.7, e * 1.6, 0.0), segs=8, rings=5)
        # The flippers, swept back.
        rows = []
        for i in range(8):
            t = i / 7
            w, h = table(prof, 4.6)
            cu, cv, cw = 4.6 - t * 1.9 - t * t * 0.7, -h * 0.55 - t * 1.35 - bend(4.6), e * (w * 0.86 + t * 2.6)
            wide = (1 - t) ** 0.6 * 0.72 + 0.04
            rows.append([P(cu + math.cos(TAU * j / 8) * wide, cv + math.sin(TAU * j / 8) * 0.13 * (1 - t * 0.7), cw) for j in range(8)])
        k.grid(back, rows, True, 60, True)
        # The flukes, 7 m across.
        rows = []
        for i in range(9):
            t = i / 8
            front, rear = -13.2 - t * 1.75 - 0.35 * t * t, -14.6 - 0.35 * math.sin(math.pi * min(1, t * 1.05)) - t * 0.95
            thick = 0.14 * (1 - t) + 0.015
            y = -bend(-13.8) + 0.12 * math.sin(t * 2.4)
            rows.append([P(front, y, e * t * 3.6), P(mix(front, rear, 0.35), y + thick, e * t * 3.6), P(rear, y, e * t * 3.6), P(mix(front, rear, 0.35), y - thick, e * t * 3.6)])
        k.grid(back, rows, True, 60)
    # The little fin far down its back.
    w, h = table(prof, -7.6)
    k.grid(back, [[P(u, v - bend(u) + table(prof, u)[1] * 0.93, z) for u, v, z in ((-6.9, 0.0, 0.07 * e), (-7.6, 0.34, 0.04 * e), (-8.15, 0.5, 0.0), (-8.3, 0.0, 0.05 * e))] for e in (-1, 1)], angle=40)
