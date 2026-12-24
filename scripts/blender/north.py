"""What Montreal's, Philadelphia's, Honolulu's and San Diego's buildings share."""
from americas import tone


def laid(k, m, F, s0, s1, y0, y1, mid, half, spring, foot=None, thick=0.3, n=8, hood=None, back=None, lift=0.0):
    """A round-headed window or door laid on a solid wall: Kit.arch cuts a hole and closes it `thick` behind, which on a
    wall that is already there puts the glass inside it. lift: how far the frame F already stands off the wall."""
    front = max(0.0, 0.28 - lift)
    G = lambda s, y, d=0.0: F(s, y, d + front)  # noqa: E731
    k.arch(m, G, s0, s1, y0, y1, mid, half, spring, foot, min(thick, front + lift - 0.06), n, hood, back)
    for a, b in (((s0, y0), (s0, y1)), ((s0, y1), (s1, y1)), ((s1, y1), (s1, y0))):
        k.poly(m, G(*a), G(*b), F(*b, -lift), F(*a, -lift))


def flag(k, at, h, stripes, canton, w=3.8, t=2.1, high=0.54, wide=0.4, cross=()):
    """A striped flag on its pole with its canton in the corner. cross: colours of bars laid across the canton, widest first."""
    x, y, z = at
    k.pipe(tone("pole", 0xD5D5D0, 0.4), [(x, y, z), (x, y + h, z)], 0.09, 5)
    top = y + h - 0.2
    for i, c in enumerate(stripes):
        k.box(tone("flag_%06x" % c, c, 0.85), (w, t / len(stripes), 0.05), (x + w / 2, top - t * (i + 1) / len(stripes), z))
    k.box(tone("flag_%06x" % canton, canton, 0.85), (w * wide, t * high, 0.08), (x + w * wide / 2, top - t * high, z))
    for i, c in enumerate(cross):
        q, m = t * high * (0.34 - 0.16 * i), tone("flag_%06x" % c, c, 0.85)
        k.box(m, (w * wide, q, 0.1 + 0.02 * i), (x + w * wide / 2, top - t * high / 2 - q / 2, z))
        k.box(m, (q, t * high, 0.1 + 0.02 * i), (x + w * wide / 2, top - t * high, z))


def stars_and_stripes(k, at, h, w=3.8, t=2.1):
    flag(k, at, h, [0xB22234, 0xF2F0EA] * 6 + [0xB22234], 0x3C3B6E, w, t)


def hawaii(k, at, h, w=3.4, t=1.9):
    flag(k, at, h, [0xF2F0EA, 0xC8283C, 0x27408B] * 2 + [0xF2F0EA, 0xC8283C], 0x27408B, w, t, 0.5, 0.45, (0xF2F0EA, 0xC8283C))
