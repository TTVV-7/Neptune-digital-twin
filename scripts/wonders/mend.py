# Puts right what the open elevation tiles have wrong in a wonder's country (bake.py). Each: mend(h, half, step, at, level),
# h rows from the north, `half` m to each side of `at`; the map round it from map.mjs, kept as ~/.cache/wonders/<id>-map.json.
import json, os, re, subprocess
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

CACHE = os.path.expanduser('~/.cache/wonders')
HERE = os.path.dirname(os.path.abspath(__file__))
maps = {}

def map_of(name, at, half):
    if name not in maps:
        f = f'{CACHE}/{name}-map.json'
        if not os.path.exists(f):
            with open(f, 'w') as out: subprocess.run(['node', f'{HERE}/map.mjs', str(at[0]), str(at[1]), str(half), 'base,buildings'], stdout=out, check=True, env={**os.environ, 'NODE_USE_ENV_PROXY': '1'})
        maps[name] = json.load(open(f))
    return maps[name]

def painted(rings, half, step, n):
    im = Image.new('L', (n, n)); d = ImageDraw.Draw(im)
    for r in rings:
        if len(r) > 2: d.polygon([((x + half) / step, (half - y) / step) for x, y in r], fill=1)
    return np.asarray(im).astype(bool)

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# The tiles have the river above the falls as low as the one below them. Its real surface: 154 m at the lip, up the
# rapids to 171 m a little over a kilometre back. And the gorge's sides, smeared over 150 m, stand up again.
# The falls' lips, m east and north of the middle, the drop on each line's left (wonder-sights.js draws the water).
FALLS = [
    {'lip': [[-258, -92], [-240, -122], [-222, -166], [-192, -200], [-145, -230], [-114, -246], [-84, -256], [-41, -284], [0, -286], [24, -276], [48, -256], [64, -226], [74, -196], [76, -164], [62, -124], [50, -84], [45, -42], [32, -14], [30, 4], [34, 20], [36, 40]], 'thick': 1, 'out': 15, 'from': 3, 'foot': 0, 'mist': 1.6, 'plume': 1.9, 'back': 30, 'pool': 55},
    {'lip': [[385, 500], [399, 520], [415, 528], [426, 537], [437, 560], [447, 580], [452, 598], [454, 620], [455, 636], [451, 652], [466, 666], [486, 682]], 'thick': .8, 'out': 9, 'from': 3, 'mist': .6, 'plume': .5, 'back': 26, 'pool': 24},
    {'lip': [[340, 440], [346, 457]], 'thick': .7, 'out': 6, 'from': 2, 'mist': .5, 'plume': .5, 'step': 3, 'back': 24, 'pool': 14}]
def niagara_extras(at, heights_at): return {'falls': FALLS}

# How far each spot is upstream (+) or down (-) of a lip, where it's beside it at all (else far off).
def beside(line, half, step, n):
    x = (np.arange(n) * step - half)[None, :]; y = (half - np.arange(n) * step)[:, None]; near, side = np.full((n, n), 1e9), np.full((n, n), 1e9)
    for i, ((ax, ay), (bx, by)) in enumerate(zip(line, line[1:])):
        l = np.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / l, (by - ay) / l; t = (x - ax) * ux + (y - ay) * uy; s = (x - ax) * uy - (y - ay) * ux
        ok = (t >= (0 if i == 0 else -4)) & (t <= l + (0 if i == len(line) - 2 else 4)); d = np.where(ok, np.abs(s), 1e9); k = d < near
        near = np.where(k, d, near); side = np.where(k, s, side)
    # (Round a bend, the spots no stretch has square beside it: by the nearest corner, on its neighbours' side.)
    for (ax, ay), (bx, by), (cx, cy) in zip(line, line[1:], line[2:]):
        d = np.hypot(x - bx, y - by); turn = (cx - bx) * (by - ay) - (cy - by) * (bx - ax); k = d < near - 1
        near = np.where(k, d, near); side = np.where(k, d * (1 if turn < 0 else -1), side)
    return side

def niagara(h, half, step, at, level):
    if step > 60: return h
    n = len(h); m = map_of('niagara', at, 7000)
    # (A tile's polygons are cut at its edges, holes after what they're in: islands are what's land in the tiles' own heights.)
    area = lambda r: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))
    river, isles, falls = [], [], []
    for layer, kind, ring, p in m:
        if layer != 'water' or kind != 3: continue
        if p.get('class') == 'waterfall': falls.append(ring)
        elif p.get('class') == 'river': (isles if area(ring) > 0 else river).append(ring)
    fall = painted(falls, half, step, n)
    wet = painted(river, half, step, n) & ~painted(isles, half, step, n)
    # Upstream and down: parted by the falls (shut to either side of them, by a spot).
    shut = ndi.binary_dilation(fall, iterations=max(1, round(9 / step)))
    marks, _ = ndi.label(wet & ~shut)
    spot = lambda e, y: marks[int(round((half - y) / step)), int(round((e + half) / step))]
    up = np.isin(marks, [k for k in {spot(400, -330), spot(800, 330)} if k]); down = np.isin(marks, [k for k in {spot(-100, 200), spot(230, 700)} if k])
    print('  niagara: above', up.sum() * step * step // 10000, 'ha, below', down.sum() * step * step // 10000, 'ha')
    Image.fromarray((up * 100 + down * 200).astype('u1')).save(f'{CACHE}/niagara-parts.png')
    assert up.any() and down.any() and not (up & down).any()
    lip = ndi.distance_transform_edt(~shut) * step
    face = shut & ~up & ~down & (wet | fall)
    # (Which of the falls' own spots are the river above still: those nearest it.)
    du, dd = ndi.distance_transform_edt(~up) * step, ndi.distance_transform_edt(~down) * step
    up = up | face & (du <= 5); down = down | face & ~up
    above = 154 + 17 * smooth(0, 1250, lip)
    out = h.copy()
    d, i = ndi.distance_transform_edt(~up, return_indices=True); d *= step
    bank = above[tuple(i)] + 1.6 + np.minimum(d, 60) * .03
    land = ~(up | down)
    k = 1 - smooth(110, 320, d); out = np.where(land & (out < bank), out + (bank - out) * k, out)
    d2 = ndi.distance_transform_edt(~down) * step
    pit = land & (d < 900) & (d2 > 300) & (out < bank); out = np.where(pit, bank, out)
    # The gorge: up from the river's edge over broken rock, then a cliff, to the height of what's behind.
    top = ndi.percentile_filter(out[::1], 80, size=max(3, round(260 / step) | 1)) if step > 10 else ndi.zoom(ndi.percentile_filter(out[::2, ::2], 80, size=max(3, round(130 / step) | 1)), 2, order=1)[:n, :n]
    if top.shape != out.shape: top = np.pad(top, ((0, n - top.shape[0]), (0, n - top.shape[1])), mode='edge')
    rise = np.clip((out - 94) / np.maximum(top - 94, 5), 0, 1)
    cut = np.where(rise < .3, rise * .9, np.where(rise < .62, .27 + (rise - .3) * 2.1, .942 + (rise - .62) * .153))
    near = land & (d2 < 260) & (top > 120)
    out = np.where(near, 94 + (top - 94) * cut * (1 - smooth(180, 260, d2)) + (out - 94) * smooth(180, 260, d2), out)
    out[up] = above[up]; out[down] = 86
    # (The American Falls come down on their own broken rock.)
    xx = np.arange(n) * step - half; rocks = down & (dd > 0) & (dd < 400) & (xx[None, :] > 250) & fall
    out[rocks] = 90 + np.minimum(dd[rocks], 80) * .36
    # (Cut back behind the falling water, so no corner of the rock comes through it: the sheet reaches over the gap.)
    if step < 20:
        for f in FALLS:
            s = beside(f['lip'], half, step, n); hole = (s > 0) & (s < 110) & (out < 140) & ~land; out[hole] = 154.5; behind = (s > -2) & (s < f['back'] - 14); out[behind] = 87 if f['out'] > 10 else 96
            front = (s > -26) & (s <= -2); out[front] = np.minimum(out[front], 86 if f['out'] > 10 else 104)
    return out.astype('f4')

# The pyramids themselves are in the tiles, melted: the ground goes on under them, and they're built apart (landmarks).
def giza(h, half, step, at, level):
    if step > 60: return h
    n = len(h); hole = np.zeros((n, n), bool); yy, xx = np.mgrid[0:n, 0:n]; e, y = xx * step - half, half - yy * step
    for ce, cn, side in GIZA: hole |= (abs(e - ce) < side / 2 + 22) & (abs(y - cn) < side / 2 + 22)
    out = h.copy(); i = ndi.distance_transform_edt(hole, return_distances=False, return_indices=True); out[hole] = h[tuple(i)][hole]
    # (Relaxed to a smooth sheet between its edges.)
    for _ in range(int(4000 / step)): out[hole] = ((np.roll(out, 1, 0) + np.roll(out, -1, 0) + np.roll(out, 1, 1) + np.roll(out, -1, 1)) / 4)[hole]
    return out
GIZA = [(164.5, 241.5, 230.3), (-170, -112.5, 215.5), (-408, -499.5, 104)]

# What else a wonder's file (<id>.json) has: outlines from the map for wonder-models.js, in 0.1 m.
def ring_of(r): r = r[:-1] if r[0] == r[-1] else r; return [int(round(v * 10)) for p in r for v in p]

def giza_extras(at, heights_at):
    # The tombs round the pyramids: low blocks of stone, where the map has them.
    out, temples, seen = [], [], set(); skip = [(561, -237, 3), (578, -256, 3), (572, -198, 3)] + [(e, n, s / 2 + 8) for e, n, s in GIZA] + [(357, 149, 30), (357, 208, 30), (357, 97, 30), (-451, -597, 24), (-168, -258, 16), (-404, -597, 22), (-499, -597, 22), (490, -190, 45), (-400, -597, 24)]
    for layer, kind, ring, p in map_of('giza', at, 2500):
        if layer != 'building' or kind != 3 or len(ring) < 4: continue
        e, n = np.mean(ring[:-1], 0)
        if not (-760 < e < 580 and -760 < n < 430) or (e > 300 and n > 300): continue
        if any(abs(e - a) < s and abs(n - b) < s for a, b, s in skip): continue
        key = (round(e / 2), round(n / 2))
        if key in seen: continue
        seen.add(key); (temples if e > 520 and n < -100 and len(ring) and max(np.ptp(ring, 0)) > 25 else out).append(ring_of(ring))
    return {'tombs': out, 'temples': temples}

# The town and its terraces are kept as lawns; from space, 10 m at a time, they come out as stone and shade.
def machu_picchu_tint(c, half, step):
    if step > 30: return c
    n = len(c); x = ((np.arange(n) + .5) * step - half)[None, :]; y = (half - (np.arange(n) + .5) * step)[:, None]
    k = np.clip((1.25 - np.hypot((x - 30 - (y + 80) * -.25) / 215, (y + 80) / 300)) / .4, 0, 1)[..., None] * .8
    return c * (1 - k) + np.array([.165, .235, .075]) * (.75 + .25 * np.clip(c.mean(-1, keepdims=True) / .08, .4, 1.6)) * k

def machu_picchu_extras(at, heights_at):
    from skimage import measure
    m = map_of('machu-picchu', at, 3000); houses, seen = [], set()
    for layer, kind, ring, p in m:
        if layer != 'building' or kind != 3 or len(ring) < 4: continue
        e, n = np.mean(ring[:-1], 0)
        if not (-190 < e < 190 and -205 < n < 190) or p.get('class'): continue
        key = (round(e), round(n))
        if key in seen: continue
        seen.add(key); houses.append(ring_of(ring))
    # The terraces: level steps held up by walls, along the hill's own contours, on the slopes that have them.
    fields = [[(-40, -165), (60, -150), (150, -190), (175, -205), (215, -290), (160, -330), (60, -330), (-60, -300), (-60, -220)],
              [(50, -145), (190, -195), (250, -190), (240, -110), (110, -90), (60, -110)],
              [(60, 60), (100, 80), (125, 20), (100, -60), (70, -110), (120, -130), (180, -60), (170, 60), (120, 130), (50, 130)],
              [(-60, 90), (-130, 20), (-120, -40), (-60, -110), (-40, -190), (-90, -200), (-150, -110), (-170, 0), (-190, 150), (-140, 170)]]
    half, step = 420, 2.0; n = int(2 * half / step) + 1
    h = ndi.gaussian_filter(heights_at(half, step), 2.5); yy, xx = np.mgrid[0:n, 0:n]
    mask = painted(fields, half, step, n); gy, gx = np.gradient(h, step); slope = np.hypot(gx, gy); mask &= (slope > .22) & (slope < 1.7)
    lines = []
    for level in np.arange(np.floor(h[mask].min() / 3) * 3, h[mask].max(), 3):
        for c in measure.find_contours(np.where(ndi.binary_dilation(mask, iterations=2), h, np.nan), level):
            c = measure.approximate_polygon(c, .35)
            run = []
            for r, k in c:
                a, b = int(round(r)), int(round(k))
                if mask[a, b]: run.append([k * step - half, half - r * step]); continue
                if len(run) > 2: lines.append([round(float(level), 1), run])
                run = []
            if len(run) > 2: lines.append([round(float(level), 1), run])
    out = []
    for level, run in lines:
        if sum(np.hypot(a[0] - b[0], a[1] - b[1]) for a, b in zip(run, run[1:])) < 14: continue
        # (Uphill on the left of the line.)
        i = len(run) // 2; a, b = run[i - 1], run[i]; mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; l = max(np.hypot(b[0] - a[0], b[1] - a[1]), .1)
        q = lambda e, y: h[int(np.clip(round((half - y) / step), 0, n - 1)), int(np.clip(round((e + half) / step), 0, n - 1))]
        ox, oy = -(b[1] - a[1]) / l * 5, (b[0] - a[0]) / l * 5
        if q(mx + ox, my + oy) < q(mx - ox, my - oy): run = run[::-1]
        out.append([level, *[int(round(v * 10)) for p in run for v in p]])
    print('  houses', len(houses), 'terraces', len(out), 'points', sum(len(o) // 2 for o in out))
    return {'houses': houses, 'terraces': out}

# Yosemite's falls: [ where the map has them, how high (m), how wide, how thick ], each run down the cliff the way water would.
FALLS_OF_YOSEMITE = [('Upper Yosemite', -1035, 2444, 436, 20, .6), ('Lower Yosemite', -1067, 1828, 98, 10, .55), ('Bridalveil', -5433, -2023, 188, 14, .55), ('Ribbon', -5521, 112, 470, 6, .3), ('Sentinel', -1011, -1122, 500, 6, .3),
    ('Vernal', 3628, -828, 97, 24, .75), ('Nevada', 4541, -1123, 181, 16, .7), ('Illilouette', 2071, -2344, 113, 12, .5), ('Royal Arch', 1228, 1623, 370, 5, .28), ('Horsetail', -3799, -412, 450, 4, .25), ('Snow Creek', 4410, 3390, 300, 8, .4)]
def yosemite_extras(at, heights_at):
    falls = []; half, step, level = 8000, 20, 550; grid = ndi.gaussian_filter(heights_at(half, step), .6) - level
    hi = lambda p: float(ndi.map_coordinates(grid, [[(half - p[1]) / step], [(p[0] + half) / step]], order=1)[0])
    for name, e, n, tall, wide, thick in FALLS_OF_YOSEMITE:
        # The steepest drop of about that height within reach of where the map has it, straight down the wall.
        best = None
        for de in range(-140, 141, 28):
            for dn in range(-140, 141, 28):
                for a in np.arange(0, 2 * np.pi, np.pi / 12):
                    o = (e + de, n + dn); u = (np.sin(a), np.cos(a)); top = hi(o)
                    for reach in (60, 100, 160, 240, 340, 480):
                        drop = top - hi((o[0] + u[0] * reach, o[1] + u[1] * reach))
                        if drop < tall * .8: continue
                        back = hi((o[0] - u[0] * 60, o[1] - u[1] * 60)) - top
                        score = -reach / tall - np.hypot(de, dn) / 260 - abs(drop - tall) / tall - max(0, back) / 60
                        if best is None or score > best[0]: best = (score, o, u, reach, top, drop)
                        break
        if best is None: print('  no wall for', name); continue
        score, o, u, reach, top, drop = best; path = []; high = top + 1
        for k in range(17):
            t = k / 16 * reach; p = (o[0] + u[0] * t, o[1] + u[1] * t); high = min(high, hi(p)); path.append([round(p[0] + u[0] * 5, 1), round(p[1] + u[1] * 5, 1), round(high + 3, 1)])
        print('  %s: top %d, drop %d over %d m, score %.2f, heading %d' % (name, top, drop, reach, score, np.degrees(np.arctan2(*u))))
        falls.append({'path': path, 'wide': wide, 'thick': thick, 'mist': .6 if tall > 90 else .4, 'plume': .35})
    return {'falls': falls}

# The land set to a famous road (drives.py): just under it as far as its verges, cut into the slope over it and banked up
# from the slope below, each spot by the stretch nearest it; and under any other stretch that comes near. drives.js's
# setLand does the same, finer, to the squares built near the car.
def carve(name, h, half, step, level, under=.35, bank=1.05, cut=1.25):
    from scipy.spatial import cKDTree
    z = np.load(f'{CACHE}/{name}-line.npz'); X, Y, H, W, B, S = z['X'][::2], z['Y'][::2], z['H'][::2] + level, z['wide'][::2] / 2, np.abs(z['bank'][::2]), z['span'][::2]
    n = len(h); x = np.arange(n) * step - half; y = half - np.arange(n) * step; gx, gy = np.meshgrid(x, y); FAR = 45 + step
    i0 = np.where((gx > X.min() - FAR) & (gx < X.max() + FAR) & (gy > Y.min() - FAR) & (gy < Y.max() + FAR)); P = np.c_[gx[i0], gy[i0]]
    tree = cKDTree(np.c_[X, Y]); d, k = tree.query(P, distance_upper_bound=FAR); ok = d < FAR; P, d, k = P[ok], d[ok], k[ok]; at = (i0[0][ok], i0[1][ok]); own = h[at].astype('f8')
    ex, ey = np.gradient(X)[k], np.gradient(Y)[k]; side = np.where(ex * (P[:, 1] - Y[k]) - ey * (P[:, 0] - X[k]) > 0, z['left'][::2][k], z['right'][::2][k])
    flat = W[k] + side + step * .72; bed = H[k] - under - B[k] * W[k]; off = np.maximum(d - flat, 0)
    new = np.where(S[k], np.minimum(own, H[k] - 3), np.clip(own, bed - off * bank, bed + off * (np.where(z['bore'][::2][k], 6, cut) if 'bore' in z else cut)))
    # (Whatever else of the road comes within a spot's reach isn't buried by it.)
    near = tree.query_ball_point(P, W.max() + 1.2 + step * .9); new = np.array([min(v, min((H[j] - under - B[j] * W[j] for j in js), default=v)) for v, js in zip(new, near)])
    out = h.copy(); out[at] = new; return out

# The road itself in the picture from above, for as far off as it isn't drawn.
def road_tint(name, c, half, step, colour):
    from scipy.spatial import cKDTree
    z = np.load(f'{CACHE}/{name}-line.npz'); n = len(c); x = (np.arange(n) + .5) * step - half; gx, gy = np.meshgrid(x, -x); d, k = cKDTree(np.c_[z['X'], z['Y']]).query(np.c_[gx.ravel(), gy.ravel()], distance_upper_bound=30)
    a = np.where(d < 30, np.clip((np.r_[z['wide'], 0][np.minimum(k, len(z['wide']))] / 2 + step * .5 - d) / step, 0, 1), 0).reshape(n, n, 1); return c * (1 - a) + np.array(colour) * a

def stelvio(h, half, step, at, level): return h if step > 60 else carve('stelvio', h, half, step, level)
def nordschleife(h, half, step, at, level): return h if step > 60 else carve('nordschleife', h, half, step, level)
def spa(h, half, step, at, level): return h if step > 60 else carve('spa', h, half, step, level)
def big_sur(h, half, step, at, level):
    # (The sea's floor, well under its waves; the tiles have the surf anywhere from 3 m down to 2 m up.)
    sea = ndi.binary_opening(h < .6, iterations=2); parts, count = ndi.label(sea); big = np.bincount(parts.ravel()) * step * step > 3e5; big[0] = False; sea = big[parts]
    out = np.where(sea, np.minimum(h, -8), np.maximum(h, 1.2)); return out if step > 60 else carve('big-sur', out, half, step, level)
# The fjord at Furore: where its water and its gorge run (m east and north of the middle of the bridge over it), how high their floor is, and half how wide.
FURORE = {'at': (40.61396, 14.55425), 'line': [(2, -120, -12, 30), (2, -45, -8, 22), (3, -10, -5, 13), (5, 14, -4, 12), (20, 34, -2, 13), (40, 58, 1.2, 15), (68, 86, 2.6, 13), (105, 100, 6, 9), (150, 130, 17, 7), (190, 175, 34, 6), (215, 260, 70, 6), (225, 360, 125, 6)]}
def fjord(h, half, step, at):
    n = len(h); m = 6371008.8 * np.pi / 180; e0, n0 = (FURORE['at'][1] - at[1]) * m * np.cos(np.radians(at[0])), (FURORE['at'][0] - at[0]) * m
    gx, gy = np.meshgrid(np.arange(n) * step - half, half - np.arange(n) * step); out = h.copy(); at_ = (np.abs(gx - e0 - 100) < 330) & (np.abs(gy - n0 - 100) < 330); x, y = gx[at_] - e0, gy[at_] - n0
    best, floor, wide = np.full(len(x), 1e9), np.zeros(len(x)), np.zeros(len(x))
    for (x0, y0, f0, w0), (x1, y1, f1, w1) in zip(FURORE['line'], FURORE['line'][1:]):
        ex, ey = x1 - x0, y1 - y0; t = np.clip(((x - x0) * ex + (y - y0) * ey) / (ex * ex + ey * ey), 0, 1); d = np.hypot(x - x0 - ex * t, y - y0 - ey * t); k = d < best
        best[k], floor[k], wide[k] = d[k], (f0 + (f1 - f0) * t)[k], (w0 + (w1 - w0) * t)[k]
    cap = floor + np.maximum(best - wide, 0) * 2.6; out[at_] = np.minimum(out[at_], cap); return out
# The rock a road's tunnels go through, where the elevation has it worn down: a spur over each, falling away gently inland and steeply to the sea.
def spurs(name, h, half, step, level):
    z = np.load(f'{CACHE}/{name}-line.npz'); n = len(h); gx, gy = np.meshgrid(np.arange(n) * step - half, half - np.arange(n) * step); out = h.copy(); edge = np.where(np.diff(np.r_[0, z['bore'].astype(int), 0]))[0]
    tx, ty = np.gradient(z['X']), np.gradient(z['Y'])
    for a, b in zip(edge[::2], edge[1::2]):
        X, Y, H = z['X'][a:b], z['Y'][a:b], z['H'][a:b] + level; near = (gx > X.min() - 90) & (gx < X.max() + 90) & (gy > Y.min() - 90) & (gy < Y.max() + 90); x, y = gx[near], gy[near]
        d = np.hypot(x[:, None] - X, y[:, None] - Y); k = d.argmin(1); d = d.min(1); m = (a + b) // 2
        # (Uphill's whichever side of it stands higher, over the whole of it.)
        def side(s): i = [np.clip(int(round(v / step)), 0, n - 1) for v in (half - Y[len(Y) // 2] - s * tx[m] * 28, X[len(X) // 2] - s * ty[m] * 28 + half)]; return h[i[0], i[1]]
        up = 1 if side(1) > side(-1) else -1; off = up * (tx[m] * (y - Y[k]) - ty[m] * (x - X[k])) / np.hypot(tx[m], ty[m])
        out[near] = np.maximum(out[near], H[k] + 12 - np.maximum(d - 12, 0) * np.where(off > 0, .5, 1.2))
    return out
def amalfi_coast(h, half, step, at, level):
    sea = ndi.binary_opening(h < .6, iterations=2); parts, count = ndi.label(sea); big = np.bincount(parts.ravel()) * step * step > 3e5; big[0] = False; sea = big[parts]
    out = np.where(sea, np.minimum(h, -8), np.maximum(h, 1.2)); return out if step > 60 else fjord(carve('amalfi-coast', spurs('amalfi-coast', out, half, step, level), half, step, level, bank=1.5, cut=2.2), half, step, at)
def amalfi_coast_tint(c, half, step): return c if half > 9000 else road_tint('amalfi-coast', c, half, step, (.17, .17, .165))
def stelvio_tint(c, half, step): return c if half > 9000 else road_tint('stelvio', c, half, step, (.16, .16, .16))
def nordschleife_tint(c, half, step): return c if half > 9000 else road_tint('nordschleife', paved('nordschleife', c, half, step, 60), half, step, (.12, .12, .125))
def paved(name, c, half, step, reach):
    # (A track's painted run-off and paddocks, brown or red at 10 m a pixel: asphalt's grey.)
    from scipy.spatial import cKDTree
    z = np.load(f'{CACHE}/{name}-line.npz'); n = len(c); x = (np.arange(n) + .5) * step - half; gx, gy = np.meshgrid(x, -x); d, _ = cKDTree(np.c_[z['X'], z['Y']]).query(np.c_[gx.ravel(), gy.ravel()], distance_upper_bound=reach)
    near = np.clip((reach - np.minimum(d, reach)) / (reach * .3), 0, 1).reshape(n, n, 1); bare = np.clip((c[..., :1] / np.maximum(c[..., 1:2], 1e-3) - .82) / .12, 0, 1); grey = c.mean(-1, keepdims=True) * np.array((.98, 1, 1.0))
    return c + (grey - c) * near * bare
def spa_tint(c, half, step): return c if half > 9000 else road_tint('spa', paved('spa', c, half, step, 260), half, step, (.12, .12, .125))
def big_sur_tint(c, half, step): return c if half > 9000 else road_tint('big-sur', c, half, step, (.15, .15, .15))
