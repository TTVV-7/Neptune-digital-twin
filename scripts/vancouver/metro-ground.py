#!/usr/bin/env python3
"""The real ground of the rest of Metro Vancouver, round what delta-ground.py does (the North Shore up to Grouse Mountain,
Vancouver, Burnaby, New Westminster, Port Moody and Coquitlam), for City Drive's places built on demand
(src/drive-app/city/real-ground.js):

    pip install rasterio numpy
    python3 scripts/vancouver/metro-ground.py      (into a folder without its own files: it eases what it finds there)

The world's open elevation tiles have the waterfront 3 to 6 m too high, and every big shed and tower as a hill of its own.
The same lidar as delta-ground.py's (Natural Resources Canada's HRDEM, Open Government Licence - Canada), at half its
detail (a height each 12 m): SIDE x SIDE of them in dm to a map tile (zoom 14), each less the one before it, 16 bits,
gzipped. NONE where the lidar has nothing: the open tiles' own height is used there, and up in the mountains, where what's
been flown over ends on a hillside, the lidar eases into the tiles' heights over the half kilometre past its edge.
"""
import gzip, io, math, os, urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.warp import transform
from rasterio.windows import from_bounds

DEM = '/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/2_3-mosaic-1m-dtm.tif'
# (real-ground.js has the same box.)
SOUTH, WEST, NORTH, EAST = 49.085, -123.30, 49.40, -122.70
Z, SIDE, NONE = 14, 128, -32000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../drive/public/cities/ground-heights/vancouver')
n = 2 ** Z
across = lambda lon: (lon + 180) / 360 * n
down = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
# (delta-ground.py's own tiles.)
DELTA = (2584, 2597, 5611, 5620)
TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/{}/{}.png'
# (The mountains' rows of tiles, how far past the lidar's edge it eases, in heights, and how high (m) counts as mountain.)
HILLS, PAST, HIGH = 5608, 40, 25


def pack(dm):
    # (A jump over 16 bits wraps round, and wraps back as it's summed.)
    return gzip.compress((np.diff(dm.ravel(), prepend=0) & 0xffff).astype('<u2').tobytes(), 9, mtime=0)


def ease(xs, ys):
    from PIL import Image
    from scipy import ndimage
    where = [(x, y) for x in xs for y in ys]
    whole = np.full((len(ys) * SIDE, len(xs) * SIDE), NONE, np.int32)
    tiles = np.zeros(whole.shape)
    spot = lambda x, y: (slice((y - ys[0]) * SIDE, (y - ys[0] + 1) * SIDE), slice((x - xs[0]) * SIDE, (x - xs[0] + 1) * SIDE))

    def theirs(job):
        with urllib.request.urlopen(TILES.format(*job), timeout=60) as r:
            a = np.asarray(Image.open(io.BytesIO(r.read())).convert('RGB')).astype(float)
        h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        tiles[spot(*job)] = h.reshape(SIDE, 2, SIDE, 2).mean((1, 3))

    with ThreadPoolExecutor(12) as pool:
        list(pool.map(theirs, where))
    for job in where:
        path = os.path.join(OUT, '{}-{}.bin'.format(*job))
        if os.path.exists(path):
            whole[spot(*job)] = np.cumsum(np.frombuffer(gzip.decompress(open(path, 'rb').read()), '<i2').astype(np.int64)).astype(np.int16).reshape(SIDE, SIDE)
    known = whole != NONE
    off = np.where(known, whole / 10 - tiles, 0)
    # (How far out the tiles are, round about: not what one tree or cliff has it.)
    near = ndimage.gaussian_filter(off, 3) / np.maximum(1e-6, ndimage.gaussian_filter(known.astype(float), 3))
    away, (r, c) = ndimage.distance_transform_edt(~known, return_indices=True)
    fill = ~known & (away < PAST) & (tiles > HIGH)
    t = 1 - np.clip(away / PAST, 0, 1)
    eased = tiles + ndimage.gaussian_filter(near[r, c], 4) * t * t * (3 - 2 * t)
    print('eased', int(fill.sum()), 'the tiles out by', np.percentile(np.abs(near[r, c][fill]), [50, 90, 99]).round(1), 'm', flush=True)
    whole[fill] = np.round(eased[fill] * 10)
    for job in where:
        if fill[spot(*job)].any():
            with open(os.path.join(OUT, '{}-{}.bin'.format(*job)), 'wb') as out:
                out.write(pack(whole[spot(*job)]))


def tile(job):
    tx, ty = job
    path = os.path.join(OUT, f'{tx}-{ty}.bin')
    if os.path.exists(path):
        return tx, ty, os.path.getsize(path)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_CACHEMAX=256, GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_RETRY_DELAY=2):
        with rasterio.open(DEM) as dem:
            c, r = np.meshgrid((np.arange(SIDE) + 0.5) / SIDE, (np.arange(SIDE) + 0.5) / SIDE)
            lon = (tx + c) / n * 360 - 180
            lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (ty + r) / n))))
            px, py = (np.array(v) for v in transform('EPSG:4326', dem.crs, lon.ravel(), lat.ravel()))
            w = from_bounds(px.min() - 20, py.min() - 20, px.max() + 20, py.max() + 20, dem.transform)
            f = 8
            a = dem.read(1, window=w, out_shape=(int(w.height / f), int(w.width / f)), resampling=Resampling.average, masked=True, boundless=False)
            t = dem.window_transform(w)
    a = a.filled(np.nan).astype(float)
    a[(a < -50) | (a > 5000)] = np.nan
    u, v = (px - t.c) / t.a / f - 0.5, (py - t.f) / t.e / f - 0.5
    c0, r0 = np.clip(np.floor(u).astype(int), 0, a.shape[1] - 2), np.clip(np.floor(v).astype(int), 0, a.shape[0] - 2)
    s, q = np.clip(u - c0, 0, 1), np.clip(v - r0, 0, 1)
    h = (a[r0, c0] * (1 - s) + a[r0, c0 + 1] * s) * (1 - q) + (a[r0 + 1, c0] * (1 - s) + a[r0 + 1, c0 + 1] * s) * q
    h = np.where(np.isfinite(h), h, a[np.clip(np.rint(v).astype(int), 0, a.shape[0] - 1), np.clip(np.rint(u).astype(int), 0, a.shape[1] - 1)])
    known = np.isfinite(h)
    if known.mean() < 0.01:
        return tx, ty, 0
    dm = np.where(known, np.round(np.nan_to_num(h, nan=0) * 10), NONE).astype(np.int32)
    packed = pack(dm)
    with open(path, 'wb') as out:
        out.write(packed)
    return tx, ty, len(packed)


if __name__ == '__main__':
    jobs = [(x, y) for x in range(int(across(WEST)), int(across(EAST)) + 1) for y in range(int(down(NORTH)), int(down(SOUTH)) + 1) if not (DELTA[0] <= x <= DELTA[1] and DELTA[2] <= y <= DELTA[3])]
    print(len(jobs), 'tiles', jobs[0], jobs[-1], flush=True)
    total = 0
    with ProcessPoolExecutor(6) as pool:
        for i, (x, y, size) in enumerate(pool.map(tile, jobs)):
            total += size
            if i % 40 == 0:
                print(i, x, y, round(total / 1e6, 2), 'MB', flush=True)
    print('done', round(total / 1e6, 2), 'MB', flush=True)
    ease(range(jobs[0][0], jobs[-1][0] + 1), range(jobs[0][1], HILLS + 1))
