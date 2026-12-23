#!/usr/bin/env python3
# Bakes a wonder's country (src/drive-app/city/wonders.js): its shape from the open Terrarium elevation tiles
# and its colours measured from cloud-free Copernicus Sentinel-2 passes (surface reflectance, 10 m), the
# hillsides' own shade taken back out. python3 scripts/wonders/bake.py <id> (needs rasterio, numpy, scipy, pillow)
# Writes drive/public/cities/wonders/<id>-{near,far}.gz (heights) and .webp (colour, small ones for phones),
# and prints the cliffs' colours by height for wonders.js... which it keeps in <id>.json.
import gzip, io, json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from PIL import Image
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mend
R = 6371008.8
# id: middle, near half side and spacing (m), far half side and spacing, passes (near first)
PLACES = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'places.json')))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../drive/public/cities/wonders')
CACHE = os.path.expanduser('~/.cache/wonders'); os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'

def scene_url(scene):
    t, d = scene.split('_')[1:3]
    return f'{S2}{t[:-3]}/{t[-3]}/{t[-2:]}/{d[:4]}/{int(d[4:6])}/{scene}/'

def lands(lat, lon, half, step):
    n = int(round(2 * half / step)) + 1
    dy = np.degrees(step / R); dx = dy / math.cos(math.radians(lat))
    return n, lat + half / R * 180 / math.pi - np.arange(n) * dy, lon - half / R * 180 / math.pi / math.cos(math.radians(lat)) + np.arange(n) * dx

def tile(z, x, y):
    f = f'{CACHE}/t-{z}-{x}-{y}.png'
    if not os.path.exists(f):
        for k in range(4):
            try: b = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', timeout=40).read(); break
            except Exception:
                if k == 3: raise
        open(f, 'wb').write(b)
    a = np.asarray(Image.open(f).convert('RGB')).astype('f4')
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

def heights(lats, lons, z):
    m = 2 ** z * 256
    px = (lons + 180) / 360 * m - .5
    py = (1 - np.arcsinh(np.tan(np.radians(lats))) / math.pi) / 2 * m - .5
    x0, x1, y0, y1 = int(px.min()) // 256, int(px.max() + 1) // 256, int(py.min()) // 256, int(py.max() + 1) // 256
    jobs = [(z, x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with ThreadPoolExecutor(16) as t: got = list(t.map(lambda j: tile(*j), jobs))
    w = x1 - x0 + 1
    big = np.concatenate([np.concatenate(got[i * w:(i + 1) * w], 1) for i in range(y1 - y0 + 1)], 0)
    big = np.where((big < -450) | (big > 8900), np.nan, big)
    if np.isnan(big).any(): big = big[tuple(ndi.distance_transform_edt(np.isnan(big), return_distances=False, return_indices=True))]
    med = ndi.median_filter(big, 5); big = np.where(abs(big - med) > 90, med, big)
    # (averaged over a cell where the grid is coarser than the tiles)
    s = max(0, (px[1] - px[0]) / 2 - .5)
    if s > 0: big = ndi.gaussian_filter(big, s)
    yy, xx = np.meshgrid(py - y0 * 256, px - x0 * 256, indexing='ij')
    return ndi.map_coordinates(big, [yy, xx], order=1, mode='nearest').astype('f4')

def colours(scenes, lat, lon, half, n):
    step = 2 * half / n
    dy = step / R * 180 / math.pi; dx = dy / math.cos(math.radians(lat))
    tr = from_origin(lon - dx * n / 2, lat + dy * n / 2, dx, dy)
    level = -1 if step < 16 else 0 if step < 33 else 1 if step < 70 else 2
    def band(job):
        scene, b = job
        f = f'{CACHE}/s-{scene}-{b}-{lat}-{lon}-{half}-{n}.npy'
        if os.path.exists(f): return np.load(f)
        a = np.zeros((n, n), 'f4')
        for k in range(4):
            try:
                with rasterio.open(scene_url(scene) + b + '.tif', **({'OVERVIEW_LEVEL': level} if level >= 0 else {})) as s:
                    reproject(rasterio.band(s, 1), a, dst_transform=tr, dst_crs='EPSG:4326', src_nodata=0, dst_nodata=0, resampling=Resampling.bilinear, num_threads=2)
                break
            except Exception:
                if k == 3: raise
        np.save(f, a); return a
    bands = ['B04', 'B03', 'B02', 'B08', 'B11']
    with ThreadPoolExecutor(8) as t: got = list(t.map(band, [(s, b) for s in scenes for b in bands]))
    out = np.zeros((n, n, 5), 'f4'); suns = np.zeros((n, n, 2), 'f4')
    for i, s in enumerate(scenes):
        a = np.stack(got[i * 5:i * 5 + 5], -1) / 10000
        p = json.load(urllib.request.urlopen(scene_url(s) + s + '.json', timeout=40))['properties']
        m = (out[..., :4].min(-1) <= 0) & (a[..., :4].min(-1) > 0)
        if i:
            # (Another day's light: brought to the first one's where they overlap.)
            both = (out[..., :4].min(-1) > 0) & (a[..., :4].min(-1) > 0)
            if both.sum() > 500: a = a * np.clip(np.median(out[both], 0) / np.median(a[both], 0), .6, 1.6)
        out[m] = a[m]; suns[m] = [p['view:sun_azimuth'], p['view:sun_elevation']]
    hole = out[..., :4].min(-1) <= 0
    print('  no picture of', round(float(hole.mean()) * 100, 2), '%')
    if hole.any() and not hole.all():
        i = ndi.distance_transform_edt(hole, return_distances=False, return_indices=True); out = out[tuple(i)]; suns = suns[tuple(i)]
    return out, suns

# What the place has besides its land (mend.py): python3 bake.py --more <id> does just that again.
def more(name, keep):
    find = getattr(mend, name.replace('-', '_') + '_extras', None); q = PLACES[name]
    def high(half, step):
        n, la, lo = lands(*q['at'], half, step); return heights(la, lo, 15)
    if find: keep.update(find(q['at'], high))

def bake(name):
    q = PLACES[name]; lat, lon = q['at']; keep = {'at': [lat, lon], 'level': q['level']}
    fixed = getattr(mend, name.replace('-', '_'), lambda h, *_: h)
    for part in ('far', 'near'):
        half, step, z = q[part]['half'], q[part]['step'], q[part]['z']
        n, la, lo = lands(lat, lon, half, step)
        h = fixed(heights(la, lo, z), half, step, q['at'], q['level'])
        c = q[part]['colour']
        cn, cla, clo = lands(lat, lon, half, 2 * half / c)
        ch = heights((cla[:-1] + cla[1:]) / 2, (clo[:-1] + clo[1:]) / 2, z)
        ch = fixed(ch, half, 2 * half / c, q['at'], q['level'])
        rgb, suns = colours(q['scenes'], lat, lon, half, c)
        px = 2 * half / c
        gy, gx = np.gradient(ndi.gaussian_filter(ch, .8), px)
        ny = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
        az, el = np.radians(suns[..., 0]), np.radians(suns[..., 1])
        # (gx: up to the east; gy: up to the south)
        lit = np.clip((-gx * np.sin(az) * np.cos(el) + gy * np.cos(az) * np.cos(el) + np.sin(el)) * ny, 0, None) / np.sin(el)
        vis = rgb[..., :3]
        fix = np.clip((1 + .28) / (np.clip(lit, .1, None) + .28), .7, 2)
        albedo = np.clip(vis * fix[..., None] ** q.get('unshade', .45), .004, .95)
        if hasattr(mend, name.replace('-', '_') + '_tint'): albedo = getattr(mend, name.replace('-', '_') + '_tint')(albedo, half, px)
        water = (rgb[..., 1] - rgb[..., 4]) / np.maximum(rgb[..., 1] + rgb[..., 4], .01)
        slope = np.sqrt(gx ** 2 + gy ** 2)
        wet = np.clip((water - .12) / .2, 0, 1) * (slope < .8) * (rgb[..., 3] < .15)
        wet = ndi.median_filter(wet, 3)
        srgb = np.where(albedo <= .0031308, albedo * 12.92, 1.055 * albedo ** (1 / 2.4) - .055)
        img = Image.fromarray((np.dstack([np.clip(srgb, 0, 1), 1 - wet * .5]) * 255 + .5).astype('u1'), 'RGBA')
        img.save(f'{OUT}/{name}-{part}.webp', quality=q.get('quality', 78), alpha_quality=60, method=6)
        img.resize((c // 2, c // 2), Image.LANCZOS).save(f'{OUT}/{name}-{part}-small.webp', quality=74, alpha_quality=50, method=6)
        img.convert('RGB').resize((1000, 1000)).save(f'{CACHE}/{name}-{part}.png')
        for small in (0, 1):
            a = h[::2, ::2] if small else h
            scale = .2 if h.max() - q['level'] > 3000 else .1
            k = np.round((a - q['level']) / scale).astype('i4')
            d = np.diff(k, axis=1, prepend=0).astype('<i4'); d[:, 0] = np.diff(k[:, 0], prepend=0)
            assert abs(d).max() < 32768, abs(d).max()
            b = d.astype('<i2').view('u1').reshape(-1, 2)
            data = gzip.compress(b[:, 0].tobytes() + b[:, 1].tobytes(), 9, mtime=0)
            open(f'{OUT}/{name}-{part}{"-small" if small else ""}.gz', 'wb').write(data)
        keep[part] = {'half': half, 'side': int(n), 'scale': scale}
        print(' ', part, n, 'heights', round(float(h.min())), round(float(h.max())), [(f, os.path.getsize(f'{OUT}/{f}') // 1024) for f in sorted(os.listdir(OUT)) if f.startswith(f'{name}-{part}')])
        if part == 'near':
            # The cliffs' colours, by height: 48 steps from the level up.
            steep = (slope > .7) & (wet < .1) & (lit > .5)
            top = float(np.percentile(ch, 99.8)); y = (ch - q['level']) / (top - q['level']) * 48
            rows = []
            for i in range(48):
                m = steep & (y >= i - .4) & (y < i + 1.4)
                rows.append(np.median(albedo[m], 0) if m.sum() > 60 else np.full(3, np.nan))
            rows = np.array(rows); ok = ~np.isnan(rows[:, 0])
            if ok.sum() > 4:
                for k in range(3): rows[:, k] = np.interp(np.arange(48), np.where(ok)[0], rows[ok, k])
                keep['cliffs'] = {'top': round(top - q['level']), 'colours': ['%02x%02x%02x' % tuple(int(round(min(1, max(0, 12.92 * v if v < .0031 else 1.055 * v ** (1 / 2.4) - .055)) * 255)) for v in r) for r in rows]}
    # Which way the near country faces, finer than its grid: its slopes to the east and to the north, side by side in greys.
    side = q.get('faces', 2048); half = q['near']['half']
    n, la, lo = lands(lat, lon, half, 2 * half / side)
    fine = heights((la[:-1] + la[1:]) / 2, (lo[:-1] + lo[1:]) / 2, q.get('fine', 14))
    fine = fixed(fine, half, 2 * half / side, q['at'], q['level'])
    down, east = np.gradient(fine, 2 * half / side); steepest = 4
    grey = np.concatenate([east, -down], 1).clip(-steepest, steepest) / steepest
    grey = np.sign(grey) * np.sqrt(abs(grey)) * 127 + 128
    Image.fromarray(np.round(grey).astype('u1')).save(f'{OUT}/{name}-faces.webp', quality=q.get('faces_quality', 60), method=6)
    keep['faces'] = {'steepest': steepest}
    print('  faces', os.path.getsize(f'{OUT}/{name}-faces.webp') // 1024)
    more(name, keep)
    json.dump(keep, open(f'{OUT}/{name}.json', 'w'))
    print(name, json.dumps(keep)[:400])

if sys.argv[1] == '--more':
    for one in sys.argv[2:]:
        keep = json.load(open(f'{OUT}/{one}.json')); more(one, keep); json.dump(keep, open(f'{OUT}/{one}.json', 'w'))
else:
    for one in sys.argv[1:]: bake(one)
