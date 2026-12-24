"""Fountains' water and figures in the round, for the New York landmarks (new-york.py, new_york_more.py)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, mix  # noqa: E402

GROUND = 0.5        # (a landmark's own floor is sunk half a metre: landmarks.js.)


def ring(k, m, profile, a0=0.0, a1=TAU, n=48, at=(0, 0, 0), angle=30):
    """A wall round part of a circle: its closed section [ ( r, y ) ], its two ends shut."""
    whole = abs(a1 - a0 - TAU) < 1e-6
    k.turned(m, profile + profile[:1], n, at, a0=a0, a1=a1, angle=angle)
    if not whole:
        for a in (a0, a1):
            k.poly(m, *[(at[0] + math.cos(a) * r, at[1] + y, at[2] + math.sin(a) * r) for r, y in profile])


def pool(k, m, r0, r1, y, a0=0.0, a1=TAU, n=48, at=(0, 0, 0)):
    k.turned(m, [(max(r0, 0.01), y), (r1, y)], n, at, a0=a0, a1=a1)


def jet(k, m, a, b, rise, r=0.05, n=14):
    """Water thrown from one spot to another, `rise` over them at the top, breaking up as it goes."""
    pts = [(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n) + 4 * rise * (i / n) * (1 - i / n), mix(a[2], b[2], i / n)) for i in range(n + 1)]
    k.pipe(m, pts, [r * (0.7 + 1.6 * i / n) for i in range(n + 1)], 5, caps=False, angle=179)


def plume(k, m, at, tall, r=0.16):
    """A jet straight up, falling back round itself."""
    x, y, z = at
    k.turned(m, [(r * 2.6, 0), (r * 1.5, tall * 0.3), (r * 0.8, tall * 0.75), (r * 1.1, tall * 0.92), (0.01, tall)], 9, at, angle=179)


def put(at, turn=0.0, size=1.0):
    """A figure's own measures ( x forward, y up, z right ) set down at a spot, turned and scaled."""
    c, s = math.cos(turn), math.sin(turn)
    return lambda x, y, z=0.0: (at[0] + (x * c - z * s) * size, at[1] + y * size, at[2] + (x * s + z * c) * size)


def limbs(k, m, P, size, *runs):
    """Rounded limbs: each a list of ( x, y, z, radius )."""
    for run in runs:
        fine = smoothed(run) if size > 0.9 or len(run) > 4 else run
        k.pipe(m, [P(x, y, z) for x, y, z, _ in fine], [max(0.004, r) * size for *_, r in fine], 9 if fine is not run else 7)


def smoothed(run, parts=3):
    """The same limb with its bends rounded (a curve through each of its points)."""
    out = []
    for i in range(len(run) - 1):
        a, b, c, d = run[max(0, i - 1)], run[i], run[i + 1], run[min(len(run) - 1, i + 2)]
        for j in range(parts):
            u = j / parts
            out.append(tuple(0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3) for p, q, r, s in zip(a, b, c, d)))
    return out + [run[-1]]


def horse(k, m, at, turn, size, step=1.0):
    P = put(at, turn, size)
    limbs(k, m, P, size,
          [(-1.12, 1.42, 0, 0.12), (-0.98, 1.4, 0, 0.3), (-0.5, 1.36, 0, 0.35), (0.1, 1.3, 0, 0.34), (0.6, 1.38, 0, 0.36), (0.92, 1.46, 0, 0.26), (1.02, 1.5, 0, 0.1)],
          [(0.7, 1.5, 0, 0.3), (1.0, 1.85, 0, 0.22), (1.22, 2.2, 0, 0.17), (1.32, 2.36, 0, 0.13)],
          [(1.22, 2.34, 0, 0.13), (1.45, 2.24, 0, 0.14), (1.7, 1.98, 0, 0.09), (1.8, 1.86, 0, 0.07)],
          [(-1.1, 1.55, 0, 0.08), (-1.36, 1.3, 0, 0.11), (-1.42, 0.8, 0.02, 0.09), (-1.36, 0.45, 0.02, 0.02)],
          [(0.72, 1.7, 0, 0.1), (0.92, 2.02, 0, 0.09), (1.08, 2.36, 0, 0.05)])
    for x, z, knee, foot, lift in ((0.72, 0.17, 0.34 * step, 0.16 * step, 0.42 * step), (0.72, -0.17, -0.02, -0.08, 0), (-0.84, 0.17, 0.1, -0.22 * step, 0), (-0.84, -0.17, 0.26, 0.2 * step, 0)):
        limbs(k, m, P, size, [(x, 1.3, z, 0.2), (x + knee * 0.6, 1.0, z, 0.13), (x + knee, 0.68 + lift * 0.6, z, 0.075), (x + foot, 0.2 + lift, z, 0.055), (x + foot + 0.04, 0.03 + lift, z, 0.09)])
    for z in (-0.06, 0.06):
        k.pipe(m, [P(1.3, 2.4, z), P(1.32, 2.56, z * 1.5)], [0.045 * size, 0.012 * size], 5)
    return P


def rider(k, m, at, turn, size, hat=False, arm=0.0):
    """On a horse of the same size: sat down at its back."""
    P = put(at, turn, size)
    limbs(k, m, P, size, [(-0.12, 1.66, 0, 0.17), (-0.12, 1.95, 0, 0.17), (-0.08, 2.25, 0, 0.22), (-0.06, 2.42, 0, 0.12), (-0.05, 2.5, 0, 0.07)],
          *[[(-0.1, 1.72, e * 0.12, 0.14), (0.22, 1.6, e * 0.36, 0.12), (0.14, 1.15, e * 0.44, 0.08), (0.12, 0.96, e * 0.44, 0.07), (0.3, 0.92, e * 0.44, 0.05)] for e in (-1, 1)],
          [(-0.06, 2.36, 0.22, 0.09), (0.02, 2.06, 0.32, 0.07), (0.32, 1.96, 0.16, 0.05)],
          [(-0.06, 2.36, -0.22, 0.09), (0.12 + arm * 0.2, mix(2.06, 2.34, arm), -0.34, 0.07), (mix(0.3, 0.75, arm), mix(1.96, 2.5, arm), -0.24, 0.05)])
    k.ball(m, 0.125 * size, P(-0.02, 2.64), (1, 1.2, 0.95), 9, 7)
    if hat:
        k.turned(m, [(0.24 * size, 0), (0.12 * size, 0.05 * size), (0.09 * size, 0.14 * size), (0.01, 0.15 * size)], 9, P(-0.02, 2.74), angle=60)
    return P


def person(k, m, at, turn, tall, arms=((0.25, 0.5, 0.35), (0.25, 0.5, -0.35)), stride=0.0, gown=False, wings=0.0, lean=0.0):
    """Someone in bronze: arms: where each hand is ( forward, up, right ), in shares of their height."""
    P = put(at, turn, tall)
    if gown:
        k.grid(m, [[P(math.cos(TAU * j / 10) * r * 0.8 - stride * (1 - y * 1.6) * 0.5 + lean * y, y, math.sin(TAU * j / 10) * r) for j in range(10)] for y, r in ((0, 0.17), (0.12, 0.15), (0.32, 0.115), (0.52, 0.1), (0.6, 0.075))], True, 60, True)
    else:
        limbs(k, m, P, tall, *[[(lean * 0.5, 0.5, e * 0.05, 0.062), (lean * 0.3 + e * stride * 0.6 + 0.02, 0.27, e * 0.06, 0.042), (e * stride - 0.02, 0.05, e * 0.065, 0.028), (e * stride + 0.07, 0.015, e * 0.07, 0.02)] for e in (-1, 1)])
    limbs(k, m, P, tall, [(lean * 0.5, 0.48, 0, 0.08), (lean * 0.62, 0.6, 0, 0.068), (lean * 0.75, 0.74, 0, 0.09), (lean * 0.82, 0.81, 0, 0.055), (lean * 0.88, 0.86, 0, 0.03)])
    k.ball(m, 0.058 * tall, P(lean * 0.95 + 0.01, 0.925), (1, 1.2, 0.95), 9, 7)
    for e, (x, y, z) in zip((1, -1), arms):
        limbs(k, m, P, tall, [(lean * 0.8, 0.79, e * 0.09, 0.036), (lean * 0.8 + x * 0.42 - 0.02, (0.79 + y) / 2 - 0.03, (e * 0.1 + z) / 2 + e * 0.03, 0.028), (x, y, z, 0.02)])
    if wings:
        for e in (-1, 1):
            tip = [P(-0.07, 0.78, e * 0.04), P(-0.22, 0.78 + wings * 0.42, e * 0.22), P(-0.3, 0.74 + wings * 0.36, e * 0.42), P(-0.3, 0.5 + wings * 0.14, e * 0.36), P(-0.2, 0.36, e * 0.2), P(-0.08, 0.5, e * 0.05)]
            k.add(m, tip, [tuple(range(6))], 50)
            k.add(m, [(x, y - 0.02 * tall, z) for x, y, z in tip][::-1], [tuple(range(6))], 50)
    return P


def bronze():
    return mat("ny_bronze", 0x5A6A58, 0.5, 0.35)


def gilt():
    return mat("ny_gold", 0xE2B64A, 0.3, 0.8)


def water():
    return mat("ny_water", 0x47717C, 0.12, 0.0)


def spray():
    return mat("ny_spray", 0xE9F2F4, 0.35)
