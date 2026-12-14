# Saves samples the dev container can't fetch: NOAA OISST sea ice from CoastWatch's ERDDAP, and
# NOAA CO-OPS tide predictions to check the page's EOT20 sums against.
import sys, urllib.request, os
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
E = 'https://coastwatch.pfeg.noaa.gov/erddap/griddap/ncdcOisst21NrtAgg'
asks = {
	'ice-info.csv': 'https://coastwatch.pfeg.noaa.gov/erddap/info/ncdcOisst21NrtAgg/index.csv',
	'ice-global.asc': E + '.asc?ice%5B(last)%5D%5B(0.0)%5D%5B(-89.875):4:(89.875)%5D%5B(0.125):4:(359.875)%5D',
	'ice-baltic.json': E + '.json?ice%5B(last)%5D%5B(0.0)%5D%5B(63.0):(65.0)%5D%5B(21.0):(23.0)%5D',
	'ice-time.json': E + '.json?time%5B(last)%5D',
}
for st in ('9447130', '9414290', '8443970', '9455920', '1612340', '9449424'):
	asks[f'noaa-{st}.json'] = f'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=worlddrive&begin_date=20261214&end_date=20261217&datum=MSL&station={st}&time_zone=gmt&units=metric&interval=h&format=json'
for name, url in asks.items():
	try:
		req = urllib.request.Request(url, headers={ 'User-Agent': 'worlddrive.app (tides build)' })
		body = urllib.request.urlopen(req, timeout=120).read()
		open(os.path.join(out, name), 'wb').write(body)
		print(name, len(body))
	except Exception as e:
		print(name, 'failed', e)
