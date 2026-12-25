"""Surrey's building outlines from the city's open data (OpenData map, Buildings; Open Government Licence - City of Surrey), as
scripts/vancouver/trees.py wants them, so no roof is taken for a tree: <folder>/buildings.json, metres east and north of LAT, LON.
White Rock isn't Surrey's: its outlines come from scripts/overture/footprints.mjs (the same LAT, LON), named after the folder.

    node scripts/overture/footprints.mjs <other> 49.005,-122.86,49.045,-122.765 49.11,-122.80
    python3 scripts/surrey/footprints.py <folder> <other>/buildings.json
"""
import json
import math
import sys
import urllib.parse
import urllib.request

LAYER = 'https://gisservices.surrey.ca/arcgis/rest/services/OpenData/MapServer/155/query'
LAT, LON, R = 49.11, -122.80, 6371008.8
COS = math.cos(math.radians(LAT))


def pages():
    after = -1
    while True:
        q = urllib.parse.urlencode({'where': f'OBJECTID > {after}', 'outFields': 'OBJECTID', 'outSR': 4326, 'f': 'geojson', 'resultRecordCount': 2000, 'orderByFields': 'OBJECTID'})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(f'{LAYER}?{q}', timeout=120) as r:
                    got = json.load(r)['features']
                break
            except Exception:
                if attempt == 4:
                    raise
        if not got:
            return
        yield from got
        after = max(f['properties']['OBJECTID'] for f in got)


out = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else []
for f in pages():
    g = f.get('geometry')
    if not g:
        continue
    for rings in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
        q = rings[0][:-1]
        if len(q) < 3:
            continue
        out.append({'ring': [[round(math.radians(p[0] - LON) * R * COS, 2), round(math.radians(p[1] - LAT) * R, 2)] for p in q],
                    'lon': round(sum(p[0] for p in q) / len(q), 6), 'lat': round(sum(p[1] for p in q) / len(q), 6)})
json.dump(out, open(f'{sys.argv[1]}/buildings.json', 'w'), separators=(',', ':'))
print(len(out), 'buildings')
