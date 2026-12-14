# Saves what the dev container can't fetch: NOAA sea ice samples from CoastWatch's ERDDAP (and a
# search of it), NOAA CO-OPS tide predictions to check the page's sums against, and NOAA's harmonic
# constants for every US tide station (public domain), for the places EOT20's grid is too coarse.
import json, os, sys, time, urllib.request
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
log = open(os.path.join(out, 'probe.log'), 'w')
def get(url, timeout=120):
	req = urllib.request.Request(url, headers={ 'User-Agent': 'worlddrive.app (tides build)' })
	return urllib.request.urlopen(req, timeout=timeout).read()
def save(name, url):
	try:
		body = get(url); open(os.path.join(out, name), 'wb').write(body); print(name, len(body), file=log)
	except Exception as e:
		print(name, 'failed', url, e, file=log)
E = 'https://coastwatch.pfeg.noaa.gov/erddap'
save('erddap-search-oisst.csv', E + '/search/index.csv?page=1&itemsPerPage=200&searchFor=oisst')
save('erddap-search-ice.csv', E + '/search/index.csv?page=1&itemsPerPage=200&searchFor=sea%20ice%20concentration')
for ds in ('ncdcOisst21NrtAgg', 'ncdcOisst21NrtAgg_LonPM180', 'ncdcOisst21Agg', 'ncdcOisst21Agg_LonPM180'):
	save(f'ice-info-{ds}.csv', f'{E}/info/{ds}/index.csv')
	save(f'ice-global-{ds}.asc', f'{E}/griddap/{ds}.asc?ice%5B(last)%5D%5B(0.0)%5D%5B(-89.875):4:(89.875)%5D%5B(0.125):4:(359.875)%5D')
	save(f'ice-baltic-{ds}.json', f'{E}/griddap/{ds}.json?ice%5B(last)%5D%5B(0.0)%5D%5B(63.0):(65.0)%5D%5B(21.0):(23.0)%5D')
	save(f'ice-hudson-{ds}.json', f'{E}/griddap/{ds}.json?ice%5B(last)%5D%5B(0.0)%5D%5B(59.0):(61.0)%5D%5B(273.0):(275.0)%5D')
# NOAA CO-OPS: every harmonic station's constants (MSL-relative amplitudes, Greenwich phases).
try:
	stations = json.loads(get('https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=harcon'))['stations']
	print('harcon stations', len(stations), file=log)
	harcons = {}
	WANT = { 'M2', 'S2', 'N2', 'K2', 'K1', 'O1', 'P1', 'Q1', 'M4' }
	for i, s in enumerate(stations):
		try:
			h = json.loads(get(f"https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations/{s['id']}/harcon.json?units=metric", 30))
			cons = { c['name']: [c['amplitude'], c['phase_GMT']] for c in h.get('HarmonicConstituents', []) if c['name'] in WANT }
			if len(cons) == len(WANT): harcons[s['id']] = { 'name': s.get('name'), 'lat': s['lat'], 'lng': s['lng'], 'cons': cons }
		except Exception as e:
			print('harcon', s['id'], 'failed', e, file=log)
		if i % 100 == 0: log.flush()
	json.dump(harcons, open(os.path.join(out, 'noaa-harcons.json'), 'w'), separators=(',', ':'))
	print('harcons kept', len(harcons), file=log)
except Exception as e:
	print('harcon list failed', e, file=log)
for st in ('9447130', '9414290', '8443970', '9455920', '1612340', '9449424', '9449880', '9444900'):
	save(f'noaa-{st}.json', f'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=worlddrive&begin_date=20261214&end_date=20261217&datum=MSL&station={st}&time_zone=gmt&units=metric&interval=h&format=json')
log.close()
