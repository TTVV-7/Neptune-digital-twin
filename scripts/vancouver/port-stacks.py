"""Where the boxes stand at Vancouver's container docks, read off Canada's open 1 m lidar surface (HRDEM), for scripts/blender/portstacks.py.
  python port-stacks.py FOLDER OUT.json    ( FOLDER: NAME.npy, the surface on each dock's own axes, 1 m a cell )
Each yard: strips of rows, [ x, z (its middle), turn (degrees from the dock's x), length by length: how many high in each row ]."""
import json
import math
import sys

import numpy as np

PITCH, ROW, HIGH = 12.75, 2.62, 2.59
# Each dock: its surfaces ( file, x0, z0, turned from the dock's own axes by ), and the boxes of yard in each ( x0, z0, x1, z1, rows run along z ).
DOCKS = {
    "vanterm": [("vanr", -500, -110, 0, [(-480, -12, -415, 38, 0), (-375, 18, 5, 112, 0), (-345, 148, 12, 214, 0), (-320, 250, -140, 299, 0), (25, -40, 84, -10, 0), (15, 8, 146, 88, 0), (18, 92, 116, 146, 1)])],
    "centerm": [("cenr", -620, -100, 0, [(-470, 50, 226, 198, 0)]), ("cen", -620, -420, -23, [(122, -70, 180, 46, 1), (224, -45, 285, 122, 1), (300, 8, 375, 126, 1), (222, 158, 285, 258, 1), (338, 148, 378, 258, 1)])],
    "deltaport": [("dpr", -620, -700, 0, [(-600, -74, -130, 292, 0), (45, -470, 497, -182, 0), (62, -36, 497, 256, 0), (272, 284, 470, 330, 0)])],
    "fraser": [("frr", 80, -100, 0, [(544, -75, 652, -1, 0), (325, 104, 535, 218, 0), (370, 200, 760, 357, 0)])],
}


def runs(on, least):
    out, a = [], None
    for i, v in enumerate(list(on) + [False]):
        if v and a is None:
            a = i
        elif not v and a is not None:
            if i - a >= least:
                out.append((a, i))
            a = None
    return out


def strips(h):
    """Boxes along the picture's x: h, heights over the ground."""
    out = []
    low = h > 1.7
    for a, b in runs(low.sum(1) >= 9, 2):
        n = max(1, round((b - a) / ROW))
        band = np.clip(h[a:b], 0, 16)
        jump = np.abs(np.diff(np.median(band, 0) if b - a < 5 else band.mean(0)))
        best = max(np.arange(0, PITCH, 0.5), key=lambda o: sum(jump[int(q)] for q in np.arange(o, h.shape[1] - 1, PITCH)))
        first = best - PITCH if best > 6 else best
        cells = []
        for c in np.arange(first, h.shape[1] - 5, PITCH):
            col = []
            for j in range(n):
                z0 = (a + b) / 2 + (j - n / 2) * ROW
                cell = h[max(0, round(z0)):max(1, round(z0 + ROW)), max(0, round(c + 1.5)):max(1, round(c + PITCH - 1.5))]
                col.append(int(min(6, round(float(np.percentile(cell, 40)) / HIGH))) if cell.size and (cell > 1.7).mean() > 0.55 else 0)
            cells.append(col)
        keep = [i for i, col in enumerate(cells) if any(col)]
        if not keep:
            continue
        cells = cells[keep[0]:keep[-1] + 1]
        out.append([first + PITCH * (keep[0] + keep[-1] + 1) / 2, (a + b) / 2, cells])
    return out


out = {}
for dock, sources in DOCKS.items():
    found = out[dock] = []
    for name, x0, z0, turn, yards in sources:
        h = np.load(f"{sys.argv[1]}/{name}.npy", allow_pickle=False)
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        for a, b, p, q, along in yards:
            part = h[b - z0:q - z0, a - x0:p - x0]
            part = part - np.percentile(part, 12)
            tall = np.pad(part > 14.8, 2)                                                 # (a yard crane standing over them: what's within a step of its frame is not a box)
            part = np.where(np.logical_or.reduce([np.roll(tall, (i, j), (0, 1)) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)])[2:-2, 2:-2], 0, part)
            for u, v, cells in strips(part.T if along else part):
                x, z = (a + v, b + u) if along else (a + u, b + v)
                # (Along z: the rows' own x is the dock's z, their own z its -x.)
                if along:
                    cells = [col[::-1] for col in cells]
                found.append([round(x * c - z * s, 1), round(x * s + z * c, 1), turn + 90 * along, ["".join(map(str, col)) for col in cells]])
    print(dock, len(found), "strips", sum(int(n) for f in found for col in f[3] for n in col), "boxes", sum(n != "0" for f in found for col in f[3] for n in col), "piles")
json.dump(out, open(sys.argv[2], "w"), separators=(",", ":"))
