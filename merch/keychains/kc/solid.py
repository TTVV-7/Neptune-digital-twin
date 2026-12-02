"""Small solid-modelling helpers on top of manifold3d."""
from manifold3d import CrossSection, JoinType, Manifold

from .params import SEGMENTS


def poly(points):
    return CrossSection([list(points)])


def extrude(cs: CrossSection, z0: float, z1: float) -> Manifold:
    """A 2D outline (x, y) extruded along z from z0 to z1."""
    return Manifold.extrude(cs, z1 - z0).translate((0, 0, z0))


def revolve(profile, x: float, y: float, segments: int = SEGMENTS) -> Manifold:
    """A profile of (r, z) points revolved about the vertical line through (x, y)."""
    return Manifold.revolve(poly(profile), segments).translate((x, y, 0))


def offset_profile(profile, d: float) -> CrossSection:
    """A (r, z) profile grown by d all round (round joins), mirrored across r = 0 first so the
    growth doesn't open a hole on the axis. Revolve the result: only r >= 0 is used."""
    mirrored = [(-r, z) for r, z in reversed(profile)]
    whole = CrossSection([list(profile)]) + CrossSection([mirrored])
    return whole.offset(d, JoinType.Round, 2.0, SEGMENTS)


def cylinder(x, y, r, z0, z1, segments=SEGMENTS) -> Manifold:
    return Manifold.cylinder(z1 - z0, r, r, segments).translate((x, y, z0))


def rotate_about(m: Manifold, x: float, y: float, deg: float) -> Manifold:
    """Turn a solid about the vertical line through (x, y)."""
    return m.translate((-x, -y, 0)).rotate((0, 0, deg)).translate((x, y, 0))


# A blocky 3 x 5 pixel font: rows top to bottom.
_FONT = {
    "0": ["###", "#.#", "#.#", "#.#", "###"],
    "1": [".#.", "##.", ".#.", ".#.", "###"],
    "2": ["###", "..#", "###", "#..", "###"],
    "3": ["###", "..#", ".##", "..#", "###"],
    "4": ["#.#", "#.#", "###", "..#", "..#"],
    "5": ["###", "#..", "###", "..#", "###"],
    "6": ["###", "#..", "###", "#.#", "###"],
    "7": ["###", "..#", ".#.", ".#.", ".#."],
    "8": ["###", "#.#", "###", "#.#", "###"],
    "9": ["###", "#.#", "###", "..#", "###"],
    ".": ["...", "...", "...", "...", ".#."],
    "W": ["#.#", "#.#", "#.#", "###", "#.#"],
    "D": ["##.", "#.#", "#.#", "#.#", "##."],
    "N": ["##.", "#.#", "#.#", "#.#", "#.#"],
    "S": ["###", "#..", "###", "..#", "###"],
    " ": ["...", "...", "...", "...", "..."],
}


def text(s: str, height: float) -> CrossSection:
    """Text in the pixel font, its baseline at y = 0 and left edge at x = 0."""
    cell = height / 5
    out = CrossSection()
    x0 = 0.0
    for ch in s.upper():
        rows = _FONT[ch]
        for row, line in enumerate(rows):
            for col, c in enumerate(line):
                if c == "#":
                    out += CrossSection.square((cell * 1.02, cell * 1.02)).translate(
                        (x0 + col * cell, (4 - row) * cell))
        x0 += 4 * cell
    return out
