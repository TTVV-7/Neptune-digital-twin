#!/usr/bin/env python3
"""The utilities and streets of Vancouver's neighbours, fetched from each city's own open data as GeoJSON:

    python3 scripts/vancouver/neighbours.py <work folder>

Burnaby's from its ArcGIS server, New Westminster's from its ArcGIS Online services and the
District of North Vancouver's from GEOweb's shapefiles (which it renews weekly). Files already there
are kept, so remove one to have it again. All three publish under their own Open Government Licence.
"""

import io
import json
import os
import subprocess
import sys
import time
import zipfile

BURNABY = 'https://gis.burnaby.ca/arcgis/rest/services/OpenData/'
BURNABY_LAYERS = {
	'sanitary': 'OpenData2/MapServer/10', 'combined': 'OpenData2/MapServer/14', 'storm': 'OpenData2/MapServer/18', 'water': 'OpenData2/MapServer/6',
	'sanitary-fittings': 'OpenData2/MapServer/9', 'storm-fittings': 'OpenData2/MapServer/17', 'hydrants': 'OpenData2/MapServer/5', 'conduits': 'OpenData5/MapServer/20', 'lights': 'OpenData5/MapServer/2', 'streets': 'OpenData5/MapServer/8', 'lanes': 'OpenData5/MapServer/7',
}
WESTMINSTER = 'https://services3.arcgis.com/A7O8YnTNtzRPIn7T/arcgis/rest/services/'
WESTMINSTER_LAYERS = {
	'water': 'Water_Main_2/FeatureServer/11', 'hydrants': 'Water_Hydrants/FeatureServer/0',
	'sanitary': 'Sewer_Sanitary_Gravity_Main/FeatureServer/0', 'sanitary-forced': 'Sewer_Pressurized_Sanitary_Main/FeatureServer/0',
	'storm': 'Sewer_Stormwater_Gravity_Main/FeatureServer/0', 'storm-forced': 'Sewer_Stormwater_Pressurized_Main/FeatureServer/0', 'combined': 'Sewer_Combined_Gravity_Main/FeatureServer/0',
	'streets': 'Street/FeatureServer/0', 'road-class': 'Road_Class_Polygon/FeatureServer/0',
	'sanitary-fittings': 'Sewer_Sanitary_Manhole/FeatureServer/0', 'storm-fittings': 'Sewer_Stormwater_Manhole/FeatureServer/0', 'combined-fittings': 'Sewer_Combined_Manhole/FeatureServer/0',
}
DISTRICT = 'https://geoweb.dnv.org/Products/Data/SHP/{}_shp.zip'
DISTRICT_SETS = { 'water': 'WtrMain', 'sanitary': 'SanMain', 'storm': 'StmMain', 'conduits': 'LgtStreetLightConduit', 'sanitary-fittings': 'SanFitting', 'storm-fittings': 'StmFitting', 'hydrants': 'WtrHydrant', 'culverts': 'StmCulvert', 'streets': 'TrnStreets' }


def get( url, tries = 4 ):

	for n in range( tries ):
		done = subprocess.run( [ 'curl', '-sSL', '--fail', '-m', '180', url ], capture_output = True )
		if done.returncode == 0: return done.stdout
		time.sleep( 2 ** n )
	raise SystemExit( f'{ url }: { done.stderr.decode()[ :300 ] }' )


def layer( url ):

	"""Every feature of an ArcGIS server's layer, a page at a time."""

	about = json.loads( get( f'{ url }?f=json' ) )
	key = about.get( 'objectIdField' ) or next( f[ 'name' ] for f in about[ 'fields' ] if f[ 'type' ] == 'esriFieldTypeOID' )
	features, last = [], - 1
	while True:
		page = json.loads( get( f'{ url }/query?where={ key }%3E{ last }&outFields=*&orderByFields={ key }&outSR=4326&geometryPrecision=8&resultRecordCount=1000&f=geojson' ) )
		if 'features' not in page: raise SystemExit( f'{ url }: { str( page )[ :300 ] }' )
		if not page[ 'features' ]: return features
		features += page[ 'features' ]
		last = max( f[ 'properties' ][ key ] for f in page[ 'features' ] )


def district( name, work ):

	import geopandas
	folder = os.path.join( work, 'dnv-shp', name )
	os.makedirs( folder, exist_ok = True )
	with zipfile.ZipFile( io.BytesIO( get( DISTRICT.format( name ) ) ) ) as z:
		for entry in z.namelist():
			# Its own file name, whatever folders the archive says.
			with open( os.path.join( folder, os.path.basename( entry ) or '_' ), 'wb' ) as f: f.write( z.read( entry ) )
	shape = next( os.path.join( folder, f ) for f in os.listdir( folder ) if f.endswith( '.shp' ) )
	return json.loads( geopandas.read_file( shape ).to_crs( 4326 ).to_json() )[ 'features' ]


if __name__ == '__main__':

	work = sys.argv[ 1 ]
	jobs = [ ( f'burnaby-{ k }', lambda v = v: layer( BURNABY + v ) ) for k, v in BURNABY_LAYERS.items() ]
	jobs += [ ( f'westminster-{ k }', lambda v = v: layer( WESTMINSTER + v ) ) for k, v in WESTMINSTER_LAYERS.items() ]
	jobs += [ ( f'district-{ k }', lambda v = v: district( v, work ) ) for k, v in DISTRICT_SETS.items() ]
	for name, fetch in jobs:
		path = os.path.join( work, name + '.geojson' )
		if os.path.exists( path ): continue
		features = fetch()
		with open( path, 'w' ) as f: json.dump( { 'type': 'FeatureCollection', 'features': features }, f )
		print( name, len( features ), flush = True )
