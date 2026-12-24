#!/usr/bin/env python3
"""The real ground of the Fraser's delta (Richmond, Sea Island and Ladner's shore), for City Drive's
places built on demand (src/drive-app/city/real-ground.js):

    pip install rasterio numpy
    python3 scripts/vancouver/delta-ground.py

The world's open elevation tiles have it 3 to 5 m too high (roofs, trees and an older survey), which
matters where a whole city lies about a metre above the sea behind its dikes. This is Natural
Resources Canada's bare-earth lidar (HRDEM, Open Government Licence - Canada), averaged down to a
file a map tile (zoom 14): SIDE x SIDE heights in dm, each less the one before it, 16 bits, gzipped.
"""
import gzip, json, math, os
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.warp import transform
from rasterio.windows import from_bounds

DEM = '/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/2_3-mosaic-1m-dtm.tif'
# (real-ground.js has the same box, and eases into the tiles' heights inside its edge.)
SOUTH, WEST, NORTH, EAST = 49.085, -123.235, 49.215, -122.925
Z, SIDE = 14, 256
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../drive/public/cities/ground-heights/vancouver')

n = 2 ** Z
across = lambda lon: (lon + 180) / 360 * n
down = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
os.makedirs(OUT, exist_ok=True)
has, total = {}, 0
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_CACHEMAX=512):
    dem = rasterio.open(DEM)
    for tx in range(int(across(WEST)), int(across(EAST)) + 1):
        for ty in range(int(down(NORTH)), int(down(SOUTH)) + 1):
            c, r = np.meshgrid((np.arange(SIDE) + 0.5) / SIDE, (np.arange(SIDE) + 0.5) / SIDE)
            lon = (tx + c) / n * 360 - 180
            lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (ty + r) / n))))
            px, py = (np.array(v) for v in transform('EPSG:4326', dem.crs, lon.ravel(), lat.ravel()))
            w = from_bounds(px.min() - 20, py.min() - 20, px.max() + 20, py.max() + 20, dem.transform)
            f = 4
            a = dem.read(1, window=w, out_shape=(int(w.height / f), int(w.width / f)), resampling=Resampling.average, masked=True)
            t = dem.window_transform(w)
            h = a.filled(np.nan)[np.clip(((py - t.f) / t.e / f).astype(int), 0, a.shape[0] - 1), np.clip(((px - t.c) / t.a / f).astype(int), 0, a.shape[1] - 1)]
            if np.isfinite(h).mean() < 0.02:
                continue
            # (No lidar: open water.)
            dm = np.round(np.nan_to_num(h, nan=0) * 10).astype(np.int32)
            packed = gzip.compress(np.diff(dm, prepend=0).astype('<i2').tobytes(), 9, mtime=0)
            with open(os.path.join(OUT, f'{tx}-{ty}.bin'), 'wb') as out:
                out.write(packed)
            has.setdefault(str(tx), []).append(ty)
            total += len(packed)
print(json.dumps(has), round(total / 1e6, 2), 'MB')
