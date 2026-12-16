"""Packs scripts/blender/boost-fx.py's puffs into the pictures World Drive draws its smoke and fire
with (src/drive-fx-art.js): drive/public/fx/smoke.png and fire.png, four puffs side by side, each
128 px.

    python3 scripts/pack-boost-fx.py OUT
"""
import os
import sys

from PIL import Image

OUT = sys.argv[1]
DEST = os.path.join(os.path.dirname(__file__), "..", "drive", "public", "fx")
os.makedirs(DEST, exist_ok=True)
SIZE = 128
for kind in ("smoke", "fire"):
    atlas = Image.new("RGBA", (SIZE * 4, SIZE), (0, 0, 0, 0))
    for i in range(4):
        puff = Image.open(os.path.join(OUT, f"{kind}-{i}.png")).convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS)
        if kind == "fire":
            # A glow, drawn added: white, its shape all in how see-through it is.
            # (Blender's glow comes out white wherever there's any, its strength in its alpha.)
            alpha = Image.eval(puff.split()[3], lambda v: min(255, int(v * 1.4)))
            white = Image.new("L", puff.size, 255)
            puff = Image.merge("RGBA", (white, white, white, alpha))
        else:
            # Lifted towards white, so a white smoke picked stays white in its lit parts.
            r, g, b, a = puff.split()
            lift = lambda v: min(255, int(255 * (v / 255) ** 0.7))
            puff = Image.merge("RGBA", (Image.eval(r, lift), Image.eval(g, lift), Image.eval(b, lift), a))
        atlas.paste(puff, (i * SIZE, 0))
    path = os.path.join(DEST, f"{kind}.png")
    atlas.save(path, optimize=True)
    print(path, os.path.getsize(path))
