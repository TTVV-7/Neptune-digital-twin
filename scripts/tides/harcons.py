# NOAA CO-OPS harmonic constants (public domain) for every US station with at least the main four
# constituents (M2, S2, K1, O1): the ones a station doesn't publish are left out of its entry.
import json, os, sys, urllib.request
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
def get(url, timeout=30):
	req = urllib.request.Request(url, headers={ 'User-Agent': 'worlddrive.app (tides build)' })
	return urllib.request.urlopen(req, timeout=timeout).read()
WANT = { 'M2', 'S2', 'N2', 'K2', 'K1', 'O1', 'P1', 'Q1', 'M4' }
MAIN = { 'M2', 'S2', 'K1', 'O1' }
stations = json.loads(get('https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=harcon', 120))['stations']
harcons = {}
for s in stations:
	try:
		h = json.loads(get(f"https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations/{s['id']}/harcon.json?units=metric"))
		cons = { c['name']: [c['amplitude'], c['phase_GMT']] for c in h.get('HarmonicConstituents', []) if c['name'] in WANT }
		if MAIN <= set(cons): harcons[s['id']] = { 'name': s.get('name'), 'lat': s['lat'], 'lng': s['lng'], 'cons': cons }
	except Exception as e:
		print('harcon', s['id'], 'failed', e)
json.dump(harcons, open(os.path.join(out, 'noaa-harcons.json'), 'w'), separators=(',', ':'))
print('harcons kept', len(harcons), 'of', len(stations))
