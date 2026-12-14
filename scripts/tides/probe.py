# Checks which NOAA sea ice servers answer from outside (the dev container can't reach them),
# and saves small samples to build the Worker's parser against.
import os, sys, time, urllib.request
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
log = open(os.path.join(out, 'probe-ice.log'), 'w')
def get(url, timeout=60):
	req = urllib.request.Request(url, headers={ 'User-Agent': 'worlddrive.app (sea ice build)' })
	return urllib.request.urlopen(req, timeout=timeout).read()
def save(name, url, keep=200000):
	t = time.time()
	try:
		body = get(url); open(os.path.join(out, name), 'wb').write(body[:keep])
		print(name, 'ok', len(body), 'bytes', round(time.time() - t, 1), 's', url, file=log)
	except Exception as e:
		print(name, 'failed', round(time.time() - t, 1), 's', url, e, file=log)
	log.flush()
P = 'https://psl.noaa.gov/thredds/dodsC/Datasets/noaa.oisst.v2.highres/icec.day.mean.2026.nc'
save('psl-icec.dds', P + '.dds')
save('psl-icec.das', P + '.das')
save('psl-icec-time.ascii', P + '.ascii?time')
save('psl-icec-global.ascii', P + '.ascii?icec%5B340:1:340%5D%5B0:4:719%5D%5B0:4:1439%5D', 3000000)
save('psl-icec-baltic.ascii', P + '.ascii?icec%5B340:1:340%5D%5B612:620%5D%5B84:92%5D')
N = 'https://www.ncei.noaa.gov/thredds'
save('ncei-catalog.xml', N + '/catalog/OisstBase/NetCDF/V2.1/AVHRR/202612/catalog.xml')
save('ncei-day.dds', N + '/dodsC/OisstBase/NetCDF/V2.1/AVHRR/202612/oisst-avhrr-v02r01.20261212_preliminary.nc.dds')
save('ncei-day-baltic.ascii', N + '/dodsC/OisstBase/NetCDF/V2.1/AVHRR/202612/oisst-avhrr-v02r01.20261212_preliminary.nc.ascii?ice%5B0%5D%5B0%5D%5B612:620%5D%5B84:92%5D')
save('ncei-access-list.html', 'https://www.ncei.noaa.gov/data/sea-surface-temperature-optimum-interpolation/v2.1/access/avhrr/202612/')
for host in ('https://coastwatch.pfeg.noaa.gov', 'https://upwell.pfeg.noaa.gov', 'https://psl.noaa.gov', 'https://www.ncei.noaa.gov'):
	save('erddap-' + host.split('//')[1] + '.json', host + '/erddap/griddap/ncdcOisst21NrtAgg.json?ice%5B(last)%5D%5B(0.0)%5D%5B(63.0):(64.0)%5D%5B(21.0):(22.0)%5D')
save('nsidc-g02135.html', 'https://noaadata.apps.nsidc.org/NOAA/G02135/north/daily/geotiff/2026/12_Dec/')
save('nsidc-g10016.html', 'https://noaadata.apps.nsidc.org/NOAA/G10016_V3/CDR/daily/2026/')
log.close()
