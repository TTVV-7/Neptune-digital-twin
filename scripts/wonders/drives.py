#!/usr/bin/env python3
# The famous roads and race tracks among the wonders (src/drive-app/city/wonders.js: `drive`): each one's line from
# OpenStreetMap (ODbL), rounded as it's driven, with its heights fitted to the open elevation tiles along it.
#   python3 scripts/wonders/drives.py <id>...   writes drive/public/cities/wonders/<id>-road.json (drives.js reads it)
# Then bake.py <id>, which sets the land round it to it (mend.py's carve).
import json, math, os, sys, time, urllib.request, xml.etree.ElementTree as ET
import numpy as np
from scipy import ndimage as ndi
from scipy.sparse import diags, csc_matrix
from scipy.sparse.linalg import spsolve

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../drive/public/cities/wonders')
CACHE = os.path.expanduser('~/.cache/wonders'); os.makedirs(CACHE, exist_ok=True)
PLACES = json.load(open(os.path.join(HERE, 'places.json')))
R = 6371008.8; RAD = math.pi / 180

# box: what to ask OpenStreetMap for ([ south, west, north, east ], in so many tiles); pick: which of its ways;
# rel: or the relation they're listed in; first: where it starts; clockwise: a circuit's way round; wide: where the
# map doesn't say; east: the part of it between these longitudes, driven eastward; bores: its tunnels are kept, each with the land's height over it; soft: how far (m) its heights are evened out; steep: the most it climbs; bank: the most it leans in a bend.
DRIVES = {
    'stelvio': {'box': [46.51, 10.40, 46.575, 10.535, 3, 3], 'pick': lambda t: 'Statale 38' in t.get('name', ''), 'wide': 6.4, 'soft': 150, 'steep': .125, 'bank': .035, 'round': 3.4, 'bend': 1.6},
    'big-sur': {'box': [36.25, -121.92, 36.436, -121.80, 4, 2], 'pick': lambda t: t.get('ref') == 'CA 1', 'cut': [36.306, 36.424], 'north': True, 'wide': 8.2, 'soft': 90, 'steep': .08, 'bank': .05, 'round': 5},
    'amalfi-coast': {'box': [40.606, 14.470, 40.640, 14.625, 2, 5], 'pick': lambda t: t.get('ref') == 'SS163' and t.get('highway') == 'primary', 'east': [14.4905, 14.5958], 'wide': 6.6, 'soft': 240, 'steep': .07, 'bank': .035, 'round': 3.4, 'bores': True},
    'nordschleife': {'box': [50.32, 6.92, 50.385, 7.02, 4, 4], 'rel': '38566', 'first': [50.34640, 6.96640], 'clockwise': True, 'wide': 8.6, 'soft': 32, 'steep': .175, 'bank': .055, 'round': 4},
    'spa': {'box': [50.42, 5.95, 50.452, 5.985, 2, 2], 'rel': '284560', 'first': [50.44400, 5.96560], 'clockwise': True, 'wide': 12.5, 'soft': 32, 'steep': .175, 'bank': .05, 'round': 4},
}

ROOF = [30, 22, 15, 9, 4.5, 0, -4.5, -9, -15, -22, -30]

def osm(name):
    f = f'{CACHE}/{name}-osm.json'
    if os.path.exists(f): return json.load(open(f))
    s, w, n, e, ny, nx = DRIVES[name]['box']; nodes, ways, rels = {}, {}, {}
    for i in range(ny):
        for j in range(nx):
            b = f'{w + (e - w) * j / nx:.5f},{s + (n - s) * i / ny:.5f},{w + (e - w) * (j + 1) / nx:.5f},{s + (n - s) * (i + 1) / ny:.5f}'
            d = urllib.request.urlopen(urllib.request.Request('https://api.openstreetmap.org/api/0.6/map?bbox=' + b, headers={'User-Agent': 'map-bake/1.0'}), timeout=120).read(); time.sleep(1.5)
            r = ET.fromstring(d); tags = lambda x: {t.get('k'): t.get('v') for t in x.iter('tag')}
            for x in r.iter('node'): nodes[x.get('id')] = (float(x.get('lat')), float(x.get('lon')), tags(x))
            for x in r.iter('way'): ways[x.get('id')] = ([t.get('ref') for t in x.iter('nd')], tags(x))
            for x in r.iter('relation'): rels[x.get('id')] = ([(m.get('type'), m.get('ref'), m.get('role')) for m in x.iter('member')], tags(x))
    json.dump({'nodes': nodes, 'ways': ways, 'rels': rels}, open(f, 'w'))
    return json.load(open(f))

# Its ways end to end: the nodes, and which way each stretch is of.
def joined(d, ids):
    W = [(i, list(d['ways'][i][0])) for i in ids if i in d['ways']]; i, line = W.pop(0); of = [i] * (len(line) - 1)
    while W:
        for i, w in W:
            for c in (w, w[::-1]):
                if c[0] == line[-1]: line += c[1:]; of += [i] * (len(c) - 1); break
                if c[-1] == line[0]: line = c[:-1] + line; of = [i] * (len(c) - 1) + of; break
            else: continue
            W.remove((i, w)); break
        else: break
    return line, of, len(W)

def heights_along(la, lo, z=14):
    sys.argv = ['bake', '--more']; sys.path.insert(0, HERE); import bake
    m = 2 ** z * 256; px = (lo + 180) / 360 * m - .5; py = (1 - np.arcsinh(np.tan(la * RAD)) / math.pi) / 2 * m - .5
    X, Y = np.floor(px).astype(int), np.floor(py).astype(int); got = {}
    def g(x, y):
        out = np.zeros(len(x))
        for k in {(a // 256, b // 256) for a, b in zip(x, y)}:
            if k not in got: got[k] = bake.tile(z, *k)
            i = (x // 256 == k[0]) & (y // 256 == k[1]); out[i] = got[k][y[i] % 256, x[i] % 256]
        return out
    fx, fy = px - X, py - Y
    return (g(X, Y) * (1 - fx) + g(X + 1, Y) * fx) * (1 - fy) + (g(X, Y + 1) * (1 - fx) + g(X + 1, Y + 1) * fx) * fy

# The smoothest road (m apart 1) near heights h, weighed w, with no more than `steep` to the metre.
def fitted(h, w, soft, steep, loop):
    n = len(h); lam = (soft / 2.2) ** 4 / 4
    if loop:
        k = min(800, n // 3); g = fitted(np.r_[h[-k:], h, h[:k]], np.r_[w[-k:], w, w[:k]], soft, steep, False); return g[k:-k]
    D = diags([1., -2., 1.], [0, 1, 2], shape=(n - 2, n)); G = diags([-1., 1.], [0, 1], shape=(n - 1, n)); A = lam * (D.T @ D); q = np.zeros(n - 1); want = np.zeros(n - 1)
    for _ in range(26):
        y = spsolve(csc_matrix(diags(w) + A + G.T @ diags(q) @ G), w * h + G.T @ (q * want))
        s = np.diff(y); over = abs(s) > steep
        if not (over & (abs(s) > steep * 1.02)).any(): break
        q = np.where(over, q * 3 + 200, q); want = np.where(q > 0, np.sign(s) * steep * .98, 0)
    return y

def route(name):
    q = DRIVES[name]; d = osm(name); at = PLACES[name]['at']; level = PLACES[name]['level']
    ids = [r for t, r, _ in d['rels'][q['rel']][0] if t == 'way'] if 'rel' in q else [k for k, (_, t) in d['ways'].items() if q['pick'](t)]
    if 'rel' in q: ids = [i for i in ids if i in d['ways'] and not d['ways'][i][1].get('name', '').lower().startswith(('pit', 'box'))]
    line, of, missed = joined(d, ids); loop = line[0] == line[-1]
    P = np.array([d['nodes'][n][:2] for n in line]); m = R * RAD; cos = math.cos(at[0] * RAD)
    x, y = (P[:, 1] - at[1]) * m * cos, (P[:, 0] - at[0]) * m
    back = False
    if loop: back = (np.sum(x[:-1] * y[1:] - x[1:] * y[:-1]) < 0) != q.get('clockwise', True)
    elif q.get('north'): back = y[-1] < y[0]
    elif 'east' in q: back = x[-1] < x[0]
    if back: x, y, of = x[::-1], y[::-1], of[::-1]
    s = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]; total = int(s[-1]); one = np.arange(total) * (s[-1] / total)
    X, Y = np.interp(one, s, x), np.interp(one, s, y); way = np.searchsorted(s, one, side='right') - 1; tags = [d['ways'][i][1] for i in of]
    if loop:
        fx, fy = (q['first'][1] - at[1]) * m * cos, (q['first'][0] - at[0]) * m; k = int(np.argmin(np.hypot(X - fx, Y - fy))); X, Y, way = np.roll(X, -k), np.roll(Y, -k), np.roll(way, -k)
    if 'cut' in q:
        lat = Y / m + at[0]; keep = (lat > q['cut'][0]) & (lat < q['cut'][1]); a, b = np.where(keep)[0][[0, -1]]; X, Y, way = X[a:b + 1], Y[a:b + 1], way[a:b + 1]
    if 'east' in q:
        lon = X / (m * cos) + at[1]; a = int(np.argmax(lon > q['east'][0])); b = len(lon) - 1 - int(np.argmax(lon[::-1] < q['east'][1])); X, Y, way = X[a:b + 1], Y[a:b + 1], way[a:b + 1]
    # Rounded: the map's corners as a driver takes them.
    mode = 'wrap' if loop else 'nearest'
    X0, Y0 = X, Y
    for sig in (q['round'],): X, Y = ndi.gaussian_filter1d(X0, sig, mode=mode), ndi.gaussian_filter1d(Y0, sig, mode=mode)
    # (What the rounding took off the bends put back once.)
    X, Y = X + ndi.gaussian_filter1d(X0 - X, sig, mode=mode), Y + ndi.gaussian_filter1d(Y0 - Y, sig, mode=mode)
    if not loop: X[0], Y[0], X[-1], Y[-1] = X0[0], Y0[0], X0[-1], Y0[-1]
    g_ = lambda v: (np.roll(v, -1) - np.roll(v, 1)) / 2 if loop else np.gradient(v)
    # (No tighter than a car can turn.)
    # (Pushed outwards, off the bend's middle, rather than rounded off, which would cut the corner.)
    for _ in range(400):
        d1, d2 = g_(X), g_(Y); l = np.maximum(np.hypot(d1, d2), 1e-6); k = ndi.gaussian_filter1d((d1 * g_(d2) - d2 * g_(d1)) / l ** 3, 2.5, mode=mode)
        over = np.sign(k) * np.clip(np.abs(k) - 1 / 7.6, 0, .1)
        if np.abs(over).max() < .004: break
        push = over - ndi.gaussian_filter1d(over, 9, mode=mode) * 1.0; push = ndi.gaussian_filter1d(push, 2, mode=mode)
        X, Y = X - d2 / l * push * 1.2, Y + d1 / l * push * 1.2
    # (Metre by metre again, along what it's become.)
    cx, cy = (np.r_[X, X[0]], np.r_[Y, Y[0]]) if loop else (X, Y); s = np.r_[0, np.cumsum(np.hypot(np.diff(cx), np.diff(cy)))]; n = int(round(s[-1])); one = np.arange(n) * s[-1] / n
    X, Y, way = np.interp(one, s, cx), np.interp(one, s, cy), way[np.clip(np.searchsorted(s, one, side='right') - 1, 0, len(way) - 1)]
    g = lambda v: (np.roll(v, -1) - np.roll(v, 1)) / 2 if loop else np.gradient(v)
    dx, dy = g(X), g(Y); turn = (dx * g(dy) - dy * g(dx)) / np.maximum((dx ** 2 + dy ** 2) ** 1.5, 1e-6)   # (+: to the left)
    turn = ndi.gaussian_filter1d(turn, 5, mode=mode)
    span = np.array(['bridge' in tags[i] and tags[i]['bridge'] != 'no' for i in way])
    bore = np.array([q.get('bores', False) and tags[i].get('tunnel') == 'yes' for i in way])
    h = heights_along(Y / m + at[0], X / (m * cos) + at[1])
    # (Under a bridge the tiles have the valley, and so they do a little to each side of it.)
    w = np.where(ndi.binary_dilation(span, iterations=22 if name == 'big-sur' else 10), 1e-5, 1.)
    w = np.where(ndi.binary_dilation(bore, iterations=8), 1e-5, w)
    if name in ('big-sur', 'stelvio', 'amalfi-coast'):
        # (On a shelf on a mountainside: a spot read a little off its line is metres low or high, so what's odd counts for less.)
        for _ in range(3): f = fitted(h, w, 200, q['steep'], loop); w = np.where(w < .01, w, 1 / (1 + ((h - f) / 4) ** 2))
    H = fitted(h, w, q['soft'], q['steep'], loop)
    wide = np.array([float(tags[i].get('width', q['wide']) or q['wide']) for i in way])
    if name == 'stelvio':
        wide = np.full(n, q['wide']); wide += np.clip((np.abs(turn) - .03) / .05, 0, 1) * q['bend'] * 1.6
    wide = ndi.gaussian_filter1d(wide, 8, mode=mode)
    bank = np.clip(turn * (14 if name in ('nordschleife', 'spa') else 1.2), -1, 1) * q['bank']; bank = ndi.gaussian_filter1d(bank, 10, mode=mode)
    # What's level beside it (m past its edge, to the left and to the right): run-off outside a track's bends, a lay-by here and there on the coast.
    k = ndi.gaussian_filter1d(ndi.maximum_filter1d(np.abs(turn), 25, mode=mode), 12, mode=mode); inner = np.sign(ndi.gaussian_filter1d(turn, 12, mode=mode)); t = np.clip((k - 1 / 260) / (1 / 70), 0, 1); t = t * t * (3 - 2 * t)
    base, more = {'spa': (3.2, 10), 'nordschleife': (1.6, 2.6), 'stelvio': (.9, .9), 'big-sur': (1.3, 0), 'amalfi-coast': (.9, .6)}[name]
    left, right = base + more * t * np.where(inner < 0, 1, .2), base + more * t * np.where(inner > 0, 1, .2)
    if name == 'big-sur':
        nx, ny = -g(Y), g(X); sea = heights_along((Y + ny * 9) / m + at[0], (X + nx * 9) / (m * cos) + at[1]) - H   # (Northbound, the sea's to the left.)
        last = -900; bump = np.zeros(n); near_bridge = ndi.binary_dilation(span, iterations=70)
        for i in range(60, n - 60, 10):
            if i - last > 620 and not span[i - 45:i + 45].any() and sea[i - 25:i + 25].min() > -5.5 and np.abs(turn[i - 30:i + 30]).max() < 1 / 60: bump[i - 28:i + 28] = 7.5; last = i
        for a in np.where(np.diff(span.astype(int)) == 1)[0]:
            if a > 160 and span[a + 5:a + 150].all(): bump[a - 95:a - 35] = 9
        for b in np.where(np.diff(span.astype(int)) == -1)[0]:
            if b < n - 160 and span[b - 150:b - 5].all(): bump[b + 35:b + 100] = 10
        left = left + ndi.gaussian_filter1d(bump, 6); print('   lay-bys', int((np.diff((bump > 0).astype(int)) == 1).sum()))
    # Sampled: closer where it bends, or rises and dips.
    lift = np.abs(ndi.gaussian_filter1d(np.gradient(np.gradient(H)), 3)); step = np.clip(np.sqrt(8 * .035 / np.maximum(np.maximum(np.abs(turn), lift * 1.5), 1e-5)), 2, 9)
    keep, a = [0], 0.
    while a < n - 1: a += step[min(n - 1, int(a))]; keep.append(min(n - 1, int(round(a))))
    k = np.array(sorted(set(keep)));
    if loop and n - k[-1] < 2: k = k[:-1]
    names = []
    for i in k:
        t = tags[way[i]].get('name', '')
        if 'rel' in q and t and 'Nürburgring' not in t and 'NGK' not in t and (not names or names[-1][1] != t): names.append([int(np.searchsorted(k, i)), t])
    grade = np.abs(np.diff(H))
    print(name, 'left out', missed, 'loop', loop, n, 'm,', len(k), 'points, heights', H.min().round(), H.max().round(), 'grade 50/95/max', np.percentile(grade, [50, 95, 100]).round(3), 'off the tiles', np.sqrt(np.mean((H - h)[w > .5] ** 2)).round(2), np.abs((H - h)[w > .5]).max().round(1), 'tightest', (1 / np.abs(turn).max()).round(1), 'm; spans', int(span.sum()))
    out = {'loop': bool(loop), 'long': n, 'names': names, 'spans': [], 'points': {}}
    edge = np.where(np.diff(np.r_[0, span[k].astype(int), 0]))[0]; out['spans'] = [[int(a), int(b)] for a, b in zip(edge[::2], edge[1::2])]
    # (A tunnel: which points, and how high the hill stands over it, at so far to the left of its middle, less where the road is.)
    if bore.any():
        edge = np.where(np.diff(np.r_[0, bore[k].astype(int), 0]))[0]; nx, ny = -g(Y), g(X); l = np.hypot(nx, ny); nx, ny = nx / l, ny / l
        out['bores'] = [{'from': int(a), 'to': int(b - 1), 'roof': [[round(float(v), 1) for v in heights_along((Y[k[a:b]] + ny[k[a:b]] * o) / m + at[0], (X[k[a:b]] + nx[k[a:b]] * o) / (m * cos) + at[1]) - H[k[a:b]]] for o in ROOF]} for a, b in zip(edge[::2], edge[1::2])]
        print('   tunnels', [(b['from'], b['to'], int(k[b['to']] - k[b['from']]), max(b['roof'][len(ROOF) // 2])) for b in out['bores']])
    step_of = lambda v: np.diff(np.round(v).astype(int), prepend=0).tolist()
    out['points'] = {'along': step_of(k), 'east': step_of(X[k] * 100), 'north': step_of(Y[k] * 100), 'high': step_of((H[k] - level) * 100), 'wide': step_of(wide[k] * 100), 'bank': step_of(bank[k] * 1000), 'turn': step_of(turn[k] * 1e4), 'left': step_of(left[k] * 10), 'right': step_of(right[k] * 10)}
    f = f'{OUT}/{name}-road.json'; json.dump(out, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('  ', os.path.getsize(f) // 1024, 'KB', names[:4], out['spans'])
    np.savez(f'{CACHE}/{name}-line.npz', X=X, Y=Y, H=H - level, wide=wide, bank=bank, span=span, left=left, right=right, h=h - level, bore=bore)

if __name__ == '__main__':
    for one in sys.argv[1:]: route(one)
