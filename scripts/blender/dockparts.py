"""Parts shared by the docks' models: boxes along any line, round bars, a plain ship's hull and house, and the paints. x east, z south, y up; metres."""
from lib import mat


def paints():
    return {
        "c_red": mat("dp_c_red", 0x9A3B2E, 0.8), "c_blue": mat("dp_c_blue", 0x2D5C87, 0.8), "c_green": mat("dp_c_green", 0x3B7257, 0.8), "c_orange": mat("dp_c_orange", 0xC4662B, 0.8),
        "c_white": mat("dp_c_white", 0xD9D9D4, 0.8), "c_grey": mat("dp_c_grey", 0x767D84, 0.8), "c_navy": mat("dp_c_navy", 0x1F2C45, 0.8), "c_rust": mat("dp_c_rust", 0x7C4B36, 0.85),
        "crane": mat("dp_crane", 0xE4E6E8, 0.6), "crane_red": mat("dp_crane_red", 0xB23A2C, 0.6), "steel": mat("dp_steel", 0x4A5056, 0.5, 0.5), "glass": mat("dp_glass", 0x2A3A44, 0.25, 0.4),
        "coal": mat("dp_coal", 0x151517, 0.95), "coal2": mat("dp_coal2", 0x222226, 0.9), "stacker": mat("dp_stacker", 0xC99A2E, 0.7), "hull": mat("dp_hull", 0x1B2736, 0.6),
        "black": mat("dp_black", 0x16181A, 0.6), "bottom": mat("dp_bottom", 0x8E2B23, 0.7), "deck": mat("dp_deck", 0x8A8D8C, 0.9), "white": mat("dp_white", 0xECEDEA, 0.7),
    }


def slab(k, m, c, u, half_u, half_v, y0, y1, bottom=False):
    """A box centred on c, its sides along u and across it."""
    v = (-u[1], u[0])
    ring = [(c[0] + u[0] * a * half_u + v[0] * b * half_v, c[1] + u[1] * a * half_u + v[1] * b * half_v) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        (ax, az), (bx, bz) = ring[i], ring[(i + 1) % 4]
        k.poly(m, (ax, y0, az), (ax, y1, az), (bx, y1, bz), (bx, y0, bz))
    k.poly(m, *[(x, y1, z) for x, z in ring[::-1]])
    if bottom:
        k.poly(m, *[(x, y0, z) for x, z in ring])


def beam(k, m, a, b, r=0.6, sides=4):
    k.pipe(m, [a, b], r, sides)


def hull(k, p, c, u, long, beamw, deck, m):
    v = (-u[1], u[0])
    ring = [(-0.5, -0.42), (-0.47, -0.5), (0.34, -0.5), (0.45, -0.3), (0.5, 0.0), (0.45, 0.3), (0.34, 0.5), (-0.47, 0.5), (-0.5, 0.42)]
    pts = [(c[0] + u[0] * a * long + v[0] * b * beamw, c[1] + u[1] * a * long + v[1] * b * beamw) for a, b in ring]
    for i in range(len(pts)):
        (ax, az), (bx, bz) = pts[i], pts[(i + 1) % len(pts)]
        k.poly(p["bottom"], (ax, -1.0, az), (ax, 2.6, az), (bx, 2.6, bz), (bx, -1.0, bz))
        k.poly(m, (ax, 2.6, az), (ax, deck, az), (bx, deck, bz), (bx, 2.6, bz))
    k.poly(p["deck"], *[(x, deck, z) for x, z in pts[::-1]])


def house(k, p, c, u, beamw, deck, high):
    """The white superstructure aft, with its bridge wings and funnel."""
    slab(k, p["white"], c, u, 8.0, beamw * 0.34, deck, deck + high)
    for y in range(int(deck) + 3, int(deck + high) - 1, 3):
        slab(k, p["glass"], c, u, 8.06, beamw * 0.34 + 0.06, y, y + 1.0)
    slab(k, p["white"], c, u, 3.5, beamw * 0.54, deck + high, deck + high + 3.0, True)
    slab(k, p["glass"], c, u, 3.56, beamw * 0.54 + 0.06, deck + high + 1.0, deck + high + 2.2)
    f = (c[0] - u[0] * 13, c[1] - u[1] * 13)
    slab(k, p["hull"], f, u, 3.5, 3.0, deck, deck + high + 5.0)
