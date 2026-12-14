# Builds drive/public/tides from DGFI-TUM's EOT20 global ocean tide model (CC BY 4.0, Hart-Davis
# et al. 2021, SEANOE doi:10.17882/79489): each constituent's in-phase and quadrature parts
# (A cos G, A sin G, mm), as int16, for the 9 that make almost all of a tide. Run once by a one-off
# GitHub workflow in December 2026 (the dev container can't reach SEANOE):
#   python scripts/tides/make-tides.py <EOT20 unzipped> drive/public/tides scripts/tides/out
#   python scripts/tides/harcons.py scripts/tides/out && node scripts/tides/calibrate.mjs
#
#   fine tiles: <row>_<col>.bin, 5° squares (row = floor(lat/5), col = floor(lon/5), lon -180..180),
#     'TID1', a 40x40 bit mask (row-major from the south-west, LSB first) of the 1/8° grid points
#     kept (the sea's within NEAR points of the coast), then each kept point's 9x2 int16 LE.
#   coarse.bin: 'TID1', then 180x360 points (1°, from 89.5 S / 179.5 W... nearest sea point of the
#     1/8° grid in each 1° square) each 9x2 int16 LE, 32767 where a square has no sea.
#   index.json: the tiles there are, constituents, scale, credit.
import glob, json, os, struct, sys
import numpy as np
from netCDF4 import Dataset
from scipy import ndimage

src, out, notes = sys.argv[1:4]
os.makedirs(out, exist_ok=True); os.makedirs(notes, exist_ok=True)
CONS = ['M2', 'S2', 'N2', 'K2', 'K1', 'O1', 'P1', 'Q1', 'M4']
files = sorted(glob.glob(os.path.join(src, '**', '*.nc'), recursive=True))
print('nc files:', len(files)); [print(' ', f) for f in files[:80]]

def find(c):
	hits = [f for f in files if os.path.basename(f).upper().startswith(c + '_') and 'load' not in f.lower()]
	if not hits: hits = [f for f in files if ('_' + c + '_') in os.path.basename(f).upper() and 'load' not in f.lower()]
	if not hits: raise SystemExit('no file for ' + c)
	return hits[0]

info = {}
re = None
for k, c in enumerate(CONS):
	f = find(c)
	ds = Dataset(f)
	if k == 0:
		for name, v in ds.variables.items(): info[name] = { 'shape': list(v.shape), 'attrs': { a: str(v.getncattr(a)) for a in v.ncattrs() } }
		print(json.dumps(info, indent=1))
	lat = np.array(ds['lat'][:], dtype=float); lon = np.array(ds['lon'][:], dtype=float)
	amp = np.ma.filled(ds['amplitude'][:].astype(float), np.nan)
	ph = np.ma.filled(ds['phase'][:].astype(float), np.nan)
	units = str(getattr(ds['amplitude'], 'units', 'cm')).lower()
	scale = 10.0 if 'cm' in units else 1000.0 if units.strip() in ('m', 'meter', 'meters', 'metre') else 1.0
	if amp.shape != (lat.size, lon.size): amp = amp.T; ph = ph.T
	if re is None:
		re = np.full((len(CONS), 2, lat.size, lon.size), np.nan, dtype=np.float32)
	re[k, 0] = amp * scale * np.cos(np.radians(ph))
	re[k, 1] = amp * scale * np.sin(np.radians(ph))
	print(c, f, 'units', units, 'max mm', np.nanmax(amp) * scale, 'lat', lat[0], lat[-1], lat.size, 'lon', lon[0], lon[-1], lon.size)

# Longitudes -180..180, latitudes ascending.
order = np.argsort(((lon + 180) % 360) - 180); lon = ((lon[order] + 180) % 360) - 180; re = re[..., order]
if lat[0] > lat[-1]: lat = lat[::-1]; re = re[..., ::-1, :]
step = float(lat[1] - lat[0]); print('step', step)
sea = np.isfinite(re[0, 0])
dist = ndimage.distance_transform_edt(sea)  # points to the nearest non-sea point
q = np.clip(np.round(np.nan_to_num(re)), -32767, 32766).astype('<i2')

PER = int(round(5 / step))
sizes = {}
for near in (24, 16, 12, 8, 6, 4):
	keep = sea & (dist <= near)
	sizes[near] = int(keep.sum()) * len(CONS) * 4
print('bytes by NEAR', sizes)
NEAR = next(n for n in (24, 16, 12, 8, 6, 4) if sizes[n] <= 24e6)
keep = sea & (dist <= NEAR)
tiles = []
total = 0
for r in range(-18, 18):
	for c in range(-36, 36):
		i0 = np.searchsorted(lat, r * 5 - 1e-6); j0 = np.searchsorted(lon, c * 5 - 1e-6)
		block = keep[i0:i0 + PER, j0:j0 + PER]
		if block.shape != (PER, PER):
			pad = np.zeros((PER, PER), bool); pad[:block.shape[0], :block.shape[1]] = block; block = pad
		if not block.any(): continue
		bits = np.packbits(block.reshape(-1), bitorder='little').tobytes()
		vals = bytearray()
		for i, j in zip(*np.nonzero(block)):
			vals += q[:, :, i0 + i, j0 + j].reshape(-1).tobytes()
		name = f'{r}_{c}'
		with open(os.path.join(out, name + '.bin'), 'wb') as fh: fh.write(b'TID1' + bits + bytes(vals))
		tiles.append(name); total += 4 + len(bits) + len(vals)

coarse = np.full((180, 360, len(CONS), 2), 32767, dtype='<i2')
P = int(round(1 / step))
for r in range(180):
	for c in range(360):
		i0 = np.searchsorted(lat, -90 + r - 1e-6); j0 = np.searchsorted(lon, -180 + c - 1e-6)
		s = sea[i0:i0 + P, j0:j0 + P]
		if not s.any(): continue
		ii, jj = np.nonzero(s)
		m = np.argmin((ii - P / 2) ** 2 + (jj - P / 2) ** 2)
		coarse[r, c] = q[:, :, i0 + ii[m], j0 + jj[m]]
with open(os.path.join(out, 'coarse.bin'), 'wb') as fh: fh.write(b'TID1' + coarse.tobytes())

meta = { 'constituents': CONS, 'unit': 'mm', 'step': step, 'tile': 5, 'near': NEAR, 'tiles': tiles,
	'credit': 'EOT20 ocean tide model, DGFI-TUM (Hart-Davis et al. 2021, CC BY 4.0)' }
with open(os.path.join(out, 'index.json'), 'w') as fh: json.dump(meta, fh, separators=(',', ':'))
print('tiles', len(tiles), 'bytes', total, 'NEAR', NEAR)

# Reference points for the page's own sums (scripts/test-tides.mjs checks them against NOAA's).
REF = { 'seattle': (47.6026, -122.3393), 'point-atkinson': (49.3370, -123.2530), 'san-francisco': (37.8063, -122.4659),
	'boston': (42.3548, -71.0534), 'anchorage': (61.2380, -149.8900), 'honolulu': (21.3033, -157.8645), 'cherry-point': (48.8633, -122.7590) }
refs = {}
for name, (la, lo) in REF.items():
	i = np.searchsorted(lat, la); j = np.searchsorted(lon, lo)
	best = None
	for di in range(-12, 13):
		for dj in range(-12, 13):
			a, b = i + di, j + dj
			if 0 <= a < lat.size and 0 <= b < lon.size and sea[a, b]:
				d = di * di + dj * dj
				if best is None or d < best[0]: best = (d, a, b)
	if best: refs[name] = { 'lat': float(lat[best[1]]), 'lon': float(lon[best[2]]), 'cons': q[:, :, best[1], best[2]].tolist() }
with open(os.path.join(notes, 'refs.json'), 'w') as fh: json.dump({ 'info': info, 'refs': refs, 'sizes': sizes }, fh, indent=1)
