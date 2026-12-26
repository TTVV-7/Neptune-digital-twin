"""Walls for the brick towers ( marine.py, suntower.py, dominion.py ): frames along an edge of a plan, blocks standing out of a wall, whole masses over
a plan, and a picture of sash windows laid on a wall a pane at a time. Everything in metres, x and z the plan, y up."""
import math

import numpy as np
from hatley import Skin  # noqa: F401
from painted import blur, noise, picture, rgb

V = np.array


def lit(high, colour, deep=1.0):
    """A cast clay relief: heights 0 to 1 to a picture lit from its top left."""
    gy, gx = np.gradient(blur(high, 1))
    c = rgb(colour) * np.clip(0.93 - deep * (gx * 2.2 + gy * 3.4) - 0.16 * (1 - high), 0.35, 1.25)[..., None]
    return np.clip(c, 0, 1)


def panes():
    """Eight sash windows and, under them, four tall ones; each with the shade of its reveal and its sill."""
    H, W = 768, 1024
    rnd = np.random.default_rng(8)
    c = np.ones((H, W, 3)) * rgb(0xd8ccb4)
    for i in range(8):
        a = c[0:256, 128 * i:128 * (i + 1)]
        y, x = np.mgrid[0:256, 0:128]
        g = rgb(0x6f8797) + (rgb(0x1d252c) - rgb(0x6f8797)) * np.clip(y / 235, 0, 1)[..., None] ** 0.6
        g = g * (1 + 0.16 * noise((256, 128), 60, 40, rnd))[..., None]
        if i % 8 in (1, 2, 4, 5, 7):
            g = np.where((y < rnd.uniform(60, 190))[..., None], rgb(0xb9b3a2) * rnd.uniform(0.78, 1.0), g)
        a[:238] = g[:238]
        bar = (x < 9) | (x > 118) | (y < 8) | (np.abs(y - 122) < 5) | (y > 229)
        a[bar & (y < 238)] = rgb(0x4a4238)
        a[(y < 16) | ((x < 7) & (y < 238))] *= 0.45
        a[250:] *= 0.62
    for i in range(4):
        a = c[256:, 256 * i:256 * (i + 1)]
        y, x = np.mgrid[0:512, 0:256]
        g = rgb(0x637a88) + (rgb(0x1a2026) - rgb(0x637a88)) * np.clip(y / 500, 0, 1)[..., None]
        g = g * (1 + 0.2 * noise((512, 256), 90, 60, rnd))[..., None]
        a[:] = g
        a[(x < 10) | (x > 246) | (np.abs(x % 82 - 4) < 4) | (y % 100 < 7) | (y > 500)] = rgb(0x4b4334)
        panel = (y > 215) & (y < 300)
        a[panel] = (rgb(0x5d6a55) * (0.9 + 0.3 * (np.abs((x + y) % 40 - 20) / 20))[..., None])[panel]
        a[(y < 14) | (x < 9)] *= 0.45
    return picture("brk_panes", np.clip(c, 0, 1), 0.24)


def edge(a, b):
    """A wall's own frame going a to b in ( x, z ), its outside on the left: s along from its middle, y, d out of it."""
    a, b = V(a, float), V(b, float)
    t = (b - a) / np.linalg.norm(b - a)
    out, mid = V((t[1], -t[0])), (a + b) / 2
    F = lambda s, y, d=0.0: (mid[0] + t[0] * s + out[0] * d, y, mid[1] + t[1] * s + out[1] * d)  # noqa: E731
    F.long = float(np.linalg.norm(b - a))
    return F


def sheet(skin, F, s0, s1, y0, y1, d, u0, u1, v0, v1):
    i = len(skin.pts)
    skin.pts += [F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d)]
    skin.at += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    skin.faces.append((i + 3, i + 2, i + 1, i))


def bar(skin, F, s0, s1, y0, y1, d0, d1, under=True):
    """A block on a wall from d0 out to d1: its front, sides, top and underside."""
    skin.poly(F(s1, y0, d1), F(s0, y0, d1), F(s0, y1, d1), F(s1, y1, d1))
    skin.poly(F(s0, y0, d1), F(s0, y0, d0), F(s0, y1, d0), F(s0, y1, d1))
    skin.poly(F(s1, y0, d0), F(s1, y0, d1), F(s1, y1, d1), F(s1, y1, d0))
    skin.poly(F(s0, y1, d0), F(s1, y1, d0), F(s1, y1, d1), F(s0, y1, d1))
    if under:
        skin.poly(F(s0, y0, d1), F(s1, y0, d1), F(s1, y0, d0), F(s0, y0, d0))


def mass(skin, ring, y0, y1, roof=True, drop=0.0, top=None):
    """A block over a plan that runs with its outside on the left ( clockwise seen from above, z down the page )."""
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        h = F.long / 2
        skin.poly(F(h, y0), F(-h, y0), F(-h, y1), F(h, y1))
    if roof:
        for tri in ([0, 1, 2, 3],) if len(ring) == 4 else roof:
            top.poly(*[(ring[i][0], y1 - drop, ring[i][1]) for i in reversed(tri)])


def rect(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def arched(frame, pane, u, F, s, y0, spring, r, d, wide=0.42, out=0.3, across=0.25, mullion=True):
    """A round-headed window on a wall: its glass from a quarter of a picture ( from u, across wide ), a ring standing out of the wall, a keystone."""
    n = 10
    fan = [(r * math.cos(math.pi * i / n), spring + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    big = [((r + wide) * math.cos(math.pi * i / n), spring + (r + wide) * math.sin(math.pi * i / n)) for i in range(n + 1)]
    pts = [(-r, y0)] + fan[::-1] + [(r, y0)]
    i = len(pane.pts)
    pane.pts += [F(s + a, y, d + 0.03) for a, y in pts]
    pane.at += [(u + across * (a + r) / (2 * r), 0.02 + 0.6 * (y - y0) / (spring + r - y0)) for a, y in pts]
    pane.faces.append(tuple(range(i, i + len(pts))))
    for a, b, c, e in zip(fan, fan[1:], big[1:], big):
        frame.poly(F(s + e[0], e[1], d + out), F(s + c[0], c[1], d + out), F(s + b[0], b[1], d + out), F(s + a[0], a[1], d + out))
        frame.poly(F(s + b[0], b[1], d + out), F(s + b[0], b[1], d), F(s + a[0], a[1], d), F(s + a[0], a[1], d + out))
        frame.poly(F(s + e[0], e[1], d), F(s + c[0], c[1], d), F(s + c[0], c[1], d + out), F(s + e[0], e[1], d + out))
    for q in (-1, 1):
        a, b = sorted((q * r, q * (r + wide)))
        bar(frame, F, s + a, s + b, spring - 0.35, spring, d, d + out + 0.04)
    if mullion:
        bar(frame, F, s - 0.22, s + 0.22, spring + r - 0.15, spring + r + wide + 0.33, d + out - 0.1, d + out + 0.2)
        bar(frame, F, s - 0.13, s + 0.13, y0, spring + r, d, d + 0.16, False)
