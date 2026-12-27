"""The boxes in the yards of Vancouver's container docks for City Drive, standing where the lidar found them (port-stacks.json, scripts/vancouver/port-stacks.py).
  python portstacks.py OUT vanterm|centerm|deltaport|deltaport-east|fraser [preview]
Each on its dock's own axes (icon-places.js), y 0 the yard; the cranes and ships beside them are portkit.py's. Metres."""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from hatley import Skin  # noqa: E402
from lib import export, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402
from portkit import boxes_paint, stack  # noqa: E402

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "port-stacks.json")) as f:
    YARDS = json.load(f)


def yard(name):
    dock = name.split("-")[0]
    s, roll = Skin(boxes_paint(), 1.0), random.Random(len(name))
    for x, z, turn, cells in YARDS[dock]:
        if dock == "deltaport" and (x > 0) != name.endswith("east"):
            continue
        a = math.radians(turn)
        stack(s, (x, z), (math.cos(a), math.sin(a)), len(cells), len(cells[0]), lambda i, j: int(cells[i][j]), 0.0, 0.56, 0.18, roll=roll)
    o = s.solid(name)
    print(name, len(o.data.polygons), "faces")
    shade(o, 5.0, 0.5, 10, True)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [yard(name)])
    if len(sys.argv) > 3:
        mid = {"vanterm": (-170, 0, 110), "centerm": (-100, 0, 100), "deltaport": (-360, 0, 110), "deltaport-east": (270, 0, -80), "fraser": (580, 0, 180)}[name]
        look(sys.argv[3], mid, 420, ((20, 50), (200, 20)), 1100)
