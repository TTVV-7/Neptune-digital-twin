"""The big car ferries at Tsawwassen and Horseshoe Bay for City Drive, and the cars waiting in Tsawwassen's lanes.
  python bcferries.py OUT id...    ( one id a run; x east, z south of the place's own middle; metres; icon-places.js with heading 90 )
Berths and lanes from OpenStreetMap; no names or logos."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


def paints():
    return {
        "white": mat("bf_white", 0xECEEEC, 0.7), "blue": mat("bf_blue", 0x1D4E89, 0.6), "glass": mat("bf_glass", 0x24313C, 0.25, 0.4), "deck": mat("bf_deck", 0x6E7377, 0.9),
        "dark": mat("bf_dark", 0x1A1D22, 0.7), "orange": mat("bf_orange", 0xD8641F, 0.7), "steel": mat("bf_steel", 0x8B9196, 0.5, 0.5), "tyre": mat("bf_tyre", 0x141517, 0.9),
        "c_red": mat("bf_c_red", 0xA13A32, 0.5, 0.3), "c_blue": mat("bf_c_blue", 0x2F5A8C, 0.5, 0.3), "c_white": mat("bf_c_white", 0xDADBD8, 0.5, 0.3),
        "c_grey": mat("bf_c_grey", 0x71767C, 0.5, 0.3), "c_black": mat("bf_c_black", 0x23262A, 0.5, 0.3), "c_green": mat("bf_c_green", 0x3E6B52, 0.5, 0.3),
    }


def prism(k, m, c, u, ring, y0, y1, top=True):
    """An upright solid: ring of (along, across) round c, along the way u."""
    v = (-u[1], u[0])
    pts = [(c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b) for a, b in ring]
    for i in range(len(pts)):
        (ax, az), (bx, bz) = pts[i], pts[(i + 1) % len(pts)]
        k.poly(m, (ax, y0, az), (ax, y1, az), (bx, y1, bz), (bx, y0, bz))
    if top:
        k.poly(m, *[(x, y1, z) for x, z in pts[::-1]])


def oval(long, wide, nose=0.16):
    a, b, n = long / 2, wide / 2, long * nose
    return [(-a, -b * 0.45), (-a + n, -b), (a - n, -b), (a, -b * 0.45), (a, b * 0.45), (a - n, b), (-a + n, b), (-a, b * 0.45)]


def rect(long, wide):
    return [(-long / 2, -wide / 2), (long / 2, -wide / 2), (long / 2, wide / 2), (-long / 2, wide / 2)]


def ferry(k, p, c, u, long, wide):
    """A double-ended car ferry: a blue-banded hull, the open-sided car deck, two decks of windows, a bridge at each end and two funnels."""
    v = (-u[1], u[0])

    def q(a, b):
        return (c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b)
    prism(k, p["dark"], c, u, oval(long, wide), -1.0, 0.9, False)
    prism(k, p["blue"], c, u, oval(long + 0.4, wide + 0.4), 0.9, 3.2, False)
    prism(k, p["white"], c, u, oval(long + 0.4, wide + 0.4), 3.2, 5.0)
    body = long * 0.8
    prism(k, p["dark"], c, u, rect(body, wide - 1.6), 5.0, 8.6, False)                          # the car deck, open along its sides
    x = -body / 2
    while x <= body / 2:
        for side in (-1, 1):
            prism(k, p["white"], q(x, side * (wide / 2 - 0.8)), u, rect(1.0, 0.5), 5.0, 8.6, False)
        x += 5.5
    prism(k, p["white"], c, u, oval(body + 6, wide, 0.08), 8.6, 9.6)
    for y, shrink in ((9.6, 0.0), (13.0, 9.0)):
        l, w = body - shrink * 2, wide - 3 - shrink * 0.3
        prism(k, p["white"], c, u, oval(l, w, 0.08), y, y + 3.4)
        prism(k, p["glass"], c, u, oval(l + 0.2, w + 0.2, 0.08), y + 1.1, y + 2.4, False)
        x = -l / 2 + 6
        while x < l / 2 - 5:
            for side in (-1, 1):
                prism(k, p["white"], q(x, side * (w / 2 + 0.12)), u, rect(0.35, 0.12), y + 1.0, y + 2.5, False)
            x += 3.6
    for end in (-1, 1):                                                                        # the two bridges and their wings
        a = end * (body / 2 - 16)
        prism(k, p["white"], q(a, 0), u, rect(8, wide * 0.55), 16.4, 19.6)
        prism(k, p["glass"], q(a, 0), u, rect(8.2, wide * 0.55 + 0.2), 17.6, 18.9, False)
        prism(k, p["white"], q(a, 0), u, rect(2.4, wide * 0.86), 16.4, 17.4)
        k.pipe(p["steel"], [(q(a, 0)[0], 19.6, q(a, 0)[1]), (q(a, 0)[0], 27.0, q(a, 0)[1])], 0.25, 5)
        k.pipe(p["steel"], [(q(a, -3)[0], 24.0, q(a, -3)[1]), (q(a, 3)[0], 24.0, q(a, 3)[1])], 0.12, 4)
    for a in (-9.0, 9.0):
        prism(k, p["white"], q(a, 0), u, rect(6.5, 5.0), 16.4, 21.0)
        prism(k, p["blue"], q(a, 0), u, rect(6.8, 5.3), 21.0, 23.2)
    for side in (-1, 1):                                                                       # lifeboats along the upper deck
        for a in (-22.0, -12.0, 12.0, 22.0):
            at = q(a, side * (wide / 2 - 1.0))
            prism(k, p["orange"], at, u, oval(8.0, 2.4, 0.2), 13.4, 15.2)


def unit(x, z):
    d = math.hypot(x, z)
    return (x / d, z / d)


def tsawwassen_ships():
    """Three at their berths, bows to the ramps. Origin: 49.0068, -123.1315."""
    k, p = Kit(), paints()
    ferry(k, p, (-185.0, 55.0), unit(-0.66, 0.75), 140.0, 26.0)
    ferry(k, p, (-78.0, 152.0), unit(-0.68, 0.74), 160.0, 28.0)
    ferry(k, p, (186.0, 152.0), unit(0.0, 1.0), 130.0, 25.0)
    return k.node("tsawwassen-ferries", 4.0, ground=False)


LANES = [[342, -373, 284, -310], [284, -310, 231, -253], [231, -253, 178, -196], [178, -196, 135, -150], [135, -150, 36, -42], [544, -464, 513, -435], [132, -81, 105, -51], [420, -218, 483, -284], [329, -126, 420, -218], [361, -316, 323, -275], [308, -259, 270, -218], [270, -218, 190, -132], [369, -273, 326, -248], [296, -225, 254, -161], [544, -464, 517, -425], [544, -464, 515, -430], [367, -314, 328, -271], [312, -255, 275, -214], [364, -315, 325, -273], [310, -257, 273, -216], [273, -216, 192, -130], [358, -317, 321, -277], [306, -261, 268, -221], [268, -221, 188, -134], [355, -319, 319, -279], [304, -263, 266, -223], [266, -223, 186, -136], [245, -169, 210, -131], [246, -175, 203, -128], [247, -180, 196, -126], [325, -431, 246, -346], [246, -346, 193, -289], [193, -289, 137, -228], [137, -228, 85, -172], [85, -172, 27, -110], [350, -347, 301, -294], [301, -294, 248, -237], [248, -237, 195, -179], [195, -179, 152, -134], [349, -351, 299, -297], [299, -297, 246, -240], [246, -240, 192, -182], [192, -182, 150, -136], [150, -136, 61, -39], [348, -355, 296, -299], [296, -299, 243, -242], [243, -242, 190, -184], [190, -184, 147, -138], [147, -138, 58, -42], [347, -358, 294, -301], [294, -301, 241, -244], [241, -244, 188, -186], [188, -186, 145, -140], [145, -140, 56, -44], [346, -362, 291, -304], [291, -304, 239, -246], [239, -246, 185, -189], [185, -189, 142, -143], [142, -143, 53, -46], [344, -366, 289, -306], [289, -306, 236, -249], [236, -249, 183, -191], [183, -191, 140, -145], [140, -145, 51, -49], [343, -369, 287, -308], [287, -308, 234, -251], [234, -251, 180, -193], [180, -193, 138, -147], [138, -147, 38, -40], [341, -377, 282, -313], [282, -313, 229, -256], [229, -256, 175, -198], [175, -198, 133, -152], [133, -152, 33, -44], [340, -380, 279, -315], [279, -315, 226, -258], [226, -258, 173, -200], [173, -200, 130, -154], [130, -154, 31, -47], [339, -384, 277, -317], [277, -317, 224, -260], [224, -260, 170, -202], [170, -202, 128, -156], [128, -156, 28, -49], [338, -388, 274, -320], [274, -320, 221, -263], [221, -263, 168, -205], [168, -205, 125, -159], [125, -159, 40, -67], [337, -392, 272, -322], [272, -322, 219, -265], [219, -265, 166, -207], [166, -207, 123, -161], [123, -161, 38, -69], [335, -395, 269, -324], [269, -324, 217, -267], [217, -267, 163, -209], [163, -209, 121, -163], [121, -163, 72, -111], [72, -111, 35, -71], [334, -399, 267, -327], [267, -327, 214, -269], [214, -269, 160, -212], [160, -212, 118, -166], [118, -166, 72, -116], [254, -192, 194, -128], [326, -427, 249, -343], [249, -343, 196, -286], [196, -286, 139, -225], [139, -225, 88, -170], [88, -170, 30, -107], [324, -435, 243, -348], [243, -348, 190, -291], [190, -291, 134, -230], [134, -230, 82, -175], [82, -175, 25, -112], [323, -439, 241, -351], [241, -351, 188, -294], [188, -294, 131, -233], [131, -233, 80, -177], [80, -177, 22, -115], [322, -443, 238, -353], [238, -353, 185, -296], [185, -296, 129, -235], [129, -235, 77, -179], [77, -179, 19, -117], [321, -447, 236, -355], [236, -355, 183, -298], [183, -298, 126, -237], [126, -237, 75, -182], [75, -182, 17, -119], [320, -450, 233, -357], [233, -357, 181, -300], [181, -300, 124, -240], [124, -240, 72, -184], [72, -184, 15, -121], [319, -454, 231, -359], [231, -359, 178, -302], [178, -302, 122, -242], [122, -242, 70, -186], [70, -186, 13, -123], [318, -457, 229, -361], [229, -361, 176, -304], [176, -304, 120, -244], [120, -244, 68, -188], [68, -188, 10, -125], [317, -460, 227, -363], [227, -363, 174, -306], [174, -306, 118, -246], [118, -246, 66, -190], [66, -190, 8, -128], [316, -464, 225, -366], [225, -366, 172, -309], [172, -309, 115, -248], [115, -248, 64, -192], [64, -192, 6, -130], [246, -161, 215, -128], [128, -108, 63, -37]]


def car(k, p, roll, c, u):
    paint = p[roll.choice(["c_white", "c_white", "c_grey", "c_grey", "c_black", "c_black", "c_red", "c_blue", "c_green"])]
    long = roll.uniform(4.2, 4.9)
    prism(k, p["tyre"], c, u, rect(long * 0.82, 1.9), 0.05, 0.5, False)
    prism(k, paint, c, u, rect(long, 1.85), 0.45, 1.05)
    back = (c[0] - u[0] * 0.45, c[1] - u[1] * 0.45)
    prism(k, p["glass"], back, u, rect(long * 0.52, 1.72), 1.05, 1.5, False)
    prism(k, paint, back, u, rect(long * 0.44, 1.74), 1.5, 1.62)


def queue():
    """The cars and trucks waiting to board, down every third holding lane. Origin: 49.0068, -123.1315."""
    k, p, roll = Kit(), paints(), random.Random(4)
    taken = []
    for ax, az, bx, bz in LANES:
        u = unit(bx - ax, bz - az)
        long = math.hypot(bx - ax, bz - az)
        s = 3.0
        while s < long - 3:
            c = (ax + u[0] * s, az + u[1] * s)
            if all(math.hypot(c[0] - x, c[1] - z) > 5.6 for x, z in taken) and roll.random() < 0.6:
                car(k, p, roll, c, u)
                taken.append(c)
            s += 6.2
        if len(taken) > 420:
            break
    return k.node("tsawwassen-queue", 1.0, ground=False)


BUILD = {"tsawwassen-ferries": tsawwassen_ships, "tsawwassen-queue": queue}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])
