# City Drive's ground close up: tileable pictures of each kind of surface, from square pictures looking
# straight down at it. Each comes out as two greys side by side: how light each spot is beside what's round
# it (half grey: just as light), and how much warmer (redder) its colour is. Nothing wide is left in them, so
# a tile's repeat doesn't show from afar; ground-materials.js gives them their own colours, wide
# variation and shine, and works out which way each spot leans from its light and dark.
#   python3 scripts/make-ground-textures.py <folder of asphalt.png, concrete.png ...>
#     -> drive/public/cities/ground/<name>.webp (1024 px a tile) and <name>-512.webp (phones)
import os
import sys
import numpy as np
from PIL import Image

N, OVER = 1024, 170
FROM = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'drive', 'public', 'cities', 'ground')
os.makedirs(OUT, exist_ok=True)


def blur(a, px):
    """A wide soft blur, the picture mirrored past its edges."""
    p = min(a.shape[0], a.shape[1]) - 1
    q = np.pad(a, p, mode='reflect')
    fy, fx = np.fft.fftfreq(q.shape[0])[:, None], np.fft.rfftfreq(q.shape[1])[None, :]
    q = np.fft.irfft2(np.fft.rfft2(q) * np.exp(-2 * (np.pi * px * np.hypot(fx, fy)) ** 2), s=q.shape)
    return q[p:-p, p:-p]


def wrap(a, over, mean):
    """Tileable: its far edges laid over the near ones, keeping the contrast where they mix."""
    for axis in (0, 1):
        a = np.moveaxis(a, axis, 0)
        n = a.shape[0] - over
        t = np.linspace(0, 1, over)[:, None]
        t = np.clip((t - 0.5) * 1.6 + 0.5, 0, 1); t = t * t * (3 - 2 * t)
        head = ((a[:over] - mean) * t + (a[n:] - mean) * (1 - t)) / np.sqrt(t * t + (1 - t) ** 2) + mean
        a = np.moveaxis(np.concatenate([head, a[over:n]]), 0, axis)
    return a


def joints(profile, least):
    """The dark lines of a grid: where each is, along a profile."""
    p = np.convolve(profile, np.ones(5) / 5, 'same')
    return [i for i in range(12, len(p) - 12) if p[i] == p[max(0, i - least):i + least].min() and p[i] < p.mean() * 0.8]


def make(name, green=False, wide=60, grid=False, warmth=0.5, contrast=1.0):
    rgb = np.asarray(Image.open(f'{FROM}/{name}.png').convert('RGB'), np.float64) / 255
    rgb = np.where(rgb < 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4) + 0.003
    if grid:
        g = rgb.mean(2)
        xs, ys = joints(g.mean(0), 40), joints(g.mean(1), 40)
        rgb = rgb[ys[0]:ys[-1], xs[0]:xs[-1]]
        print(name, len(xs) - 1, 'by', len(ys) - 1, 'stones')
    light = rgb @ [0.2126, 0.7152, 0.0722]
    tone = light / blur(light, wide)
    warm = np.log(rgb[..., 0] / rgb[..., 1 if green else 2])
    warm = blur(warm, 1.5) if green else warm
    warm -= blur(warm, wide)
    if not grid:
        tone, warm = wrap(tone, OVER, 1), wrap(warm, OVER, 0)
    def fit(a):
        return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((N, N), Image.LANCZOS), np.float64)
    tone, warm = fit(tone), fit(warm)
    tone = 1 + (tone / tone.mean() - 1) * contrast
    # (Kept as half: up to twice as light as the middle, the brightest eased in.)
    v = np.where(tone > 1.4, 1.4 + 0.6 * np.tanh((tone - 1.4) / 0.6), tone) * 0.5
    big = np.clip(np.hstack([v, 0.5 + warm * warmth]), 0, 1)
    print(name, 'spread', round(float(tone.std()), 3), 'warmth', round(float(warm.std()), 3), end=' ')
    im = Image.fromarray((big * 255).round().astype(np.uint8), 'L')
    im.save(f'{OUT}/{name}.webp', quality=60, method=6)
    im.resize((N, N // 2), Image.BOX).save(f'{OUT}/{name}-512.webp', quality=60, method=6)
    print(os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'kB', os.path.getsize(f'{OUT}/{name}-512.webp') // 1024, 'kB')


make('asphalt')
make('concrete')
make('lawn', green=True)
make('litter')
make('rock', wide=150)
make('grit')
make('setts', grid=True)
make('meadow', green=True, wide=90)
make('soil')
