"""New Westminster's buildings from the city's open data (Buildings - Inventory, Open Government Licence - City of New Westminster),
as scripts/vancouver/trees.py wants them: <folder>/buildings.json, [ { ring: [ [ e, n ] m from LAT, LON ], lat, lon, h (m), floors, year, name } ].

    python3 scripts/newwest/footprints.py <folder>
"""
import json
import math
import sys
import urllib.parse
import urllib.request

LAYER = 'https://services3.arcgis.com/A7O8YnTNtzRPIn7T/arcgis/rest/services/Building_Footprints2/FeatureServer/0/query'
LAT, LON, R = 49.21, -122.92, 6371008.8
COS = math.cos(math.radians(LAT))


def pages():
    at = 0
    while True:
        q = urllib.parse.urlencode({'where': '1=1', 'outFields': 'M_BLDGHGT,NUM_A_GRND,BLDGAGE,BLDGNAM', 'outSR': 4326, 'f': 'geojson', 'resultOffset': at, 'resultRecordCount': 2000, 'orderByFields': 'OBJECTID'})
        with urllib.request.urlopen(f'{LAYER}?{q}', timeout=120) as r:
            got = json.load(r)['features']
        if not got:
            return
        yield from got
        at += len(got)


out = []
for f in pages():
    g = f.get('geometry')
    if not g:
        continue
    for rings in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
        ring = [[round(math.radians(x - LON) * R * COS, 2), round(math.radians(y - LAT) * R, 2)] for x, y in rings[0][:-1]]
        if len(ring) < 3:
            continue
        p = f['properties']
        out.append({'ring': ring, 'lon': round(sum(x for x, _ in rings[0][:-1]) / len(ring), 6), 'lat': round(sum(y for _, y in rings[0][:-1]) / len(ring), 6),
                    'h': p.get('M_BLDGHGT'), 'floors': p.get('NUM_A_GRND'), 'year': p.get('BLDGAGE'), 'name': p.get('BLDGNAM')})
json.dump(out, open(f'{sys.argv[1]}/buildings.json', 'w'), separators=(',', ':'))
print(len(out), 'buildings,', sum(1 for b in out if b['h']), 'with a height,', sum(1 for b in out if b['floors']), 'with floors,', sum(1 for b in out if b['year']), 'with a year')
