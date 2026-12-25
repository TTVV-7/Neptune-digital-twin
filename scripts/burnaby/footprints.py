"""Burnaby's and New Westminster's building outlines from the two cities' open data (City of Burnaby's Building Outlines and
New Westminster's Building Footprints, Open Government Licences), as scripts/vancouver/trees.py wants them, so no roof is
taken for a tree: <folder>/buildings.json, metres east and north of LAT, LON.

    python3 scripts/burnaby/footprints.py <folder>
"""
import json
import math
import sys
import urllib.parse
import urllib.request

LAYERS = ('https://gis.burnaby.ca/arcgis/rest/services/OpenData/OpenData4/MapServer/18/query',
          'https://services3.arcgis.com/A7O8YnTNtzRPIn7T/arcgis/rest/services/Building_Footprints2/FeatureServer/0/query')
LAT, LON, R = 49.25, -122.95, 6371008.8
COS = math.cos(math.radians(LAT))


def pages(layer):
    at = 0
    while True:
        q = urllib.parse.urlencode({'where': '1=1', 'outFields': 'OBJECTID', 'outSR': 4326, 'f': 'geojson', 'resultOffset': at, 'resultRecordCount': 2000, 'orderByFields': 'OBJECTID'})
        with urllib.request.urlopen(f'{layer}?{q}', timeout=120) as r:
            got = json.load(r)['features']
        if not got:
            return
        yield from got
        at += len(got)


out = []
for layer in LAYERS:
    for f in pages(layer):
        g = f.get('geometry')
        if not g:
            continue
        for rings in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
            q = rings[0][:-1]
            if len(q) < 3:
                continue
            out.append({'ring': [[round(math.radians(p[0] - LON) * R * COS, 2), round(math.radians(p[1] - LAT) * R, 2)] for p in q],
                        'lon': round(sum(p[0] for p in q) / len(q), 6), 'lat': round(sum(p[1] for p in q) / len(q), 6)})
    print(len(out), 'buildings so far')
json.dump(out, open(f'{sys.argv[1]}/buildings.json', 'w'), separators=(',', ':'))
