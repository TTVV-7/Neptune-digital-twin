"""What each building in Greater Vancouver is, from open records: when it was built and what its land is
zoned for (City of Vancouver's property tax report, parcels, zoning and heritage register), and how high it stands, its
roof and its steps (measure.py's lidar). North of the inlet: the District of North Vancouver's records (shore.py). One of KINDS below for each, which scripts/vancouver/kinds.mjs says the look of.

    sh scripts/vancouver/records.sh ~/.cache/vancouver-records      (the city's files)
    python3 scripts/vancouver/facts.py ~/.cache/vancouver-metro ~/.cache/vancouver-records

Writes drive/public/cities/records/vancouver/<row>_<column>.bin, a square of the map each, which real-looks.js reads,
and <folder>/facts.jsonl to look through. Records: Open Government Licence - Vancouver, Open Government Licence - North Vancouver; lidar: Open Government Licence - Canada.
"""

import collections
import csv
import json
import math
import os
import re
import sys

import numpy as np
import shapely
from shapely.geometry import Point, Polygon, shape

import shore

# What a building can be, by number (kinds.mjs has the same names, in the same order).
KINDS = [ None, 'old-house', 'bungalow', 'special', 'nineties-house', 'new-house', 'walk-up', 'old-apartments', 'wood-condo', 'new-lowrise', 'slab-tower', 'green-tower', 'glass-tower', 'old-office', 'modern-office', 'glass-office', 'warehouse', 'old-shops', 'plain-shops', 'shops-and-homes', 'works', 'chinatown', 'shore-bungalow', 'shore-cedar', 'shore-big', 'shore-modern', 'shore-rows' ]
R = 6371008.8
# A square of the map (degrees): about 3.3 km a side.
ROWS, COLUMNS = 0.03, 0.045
HOUSES = re.compile( r'^(R1|RS|RT|RA|FSD|R2)' )


def kind_of( year, zone, area, h, units, old, lon, lat ):

	"""One of KINDS for a building of the city's."""

	if not year: return None
	if h is not None and h < 2.2 or area < 45 or area < 80 and ( h or 0 ) < 4.6: return None
	tall = h or 0
	shops = zone.startswith( ( 'C-', 'FC', 'HA' ) )
	works = zone.startswith( ( 'M-', 'I-', 'IC-', 'MC-' ) )
	core = zone.startswith( ( 'DD', 'CWD', 'FCCDD', 'DEOD', 'BCPED' ) )
	if zone.startswith( 'HA-1' ) and year < 1950: return 'chinatown'
	if tall >= 27:
		if units > 8 or zone.startswith( ( 'RM', 'R3', 'R4', 'R5', 'FM' ) ): return 'old-apartments' if year < 1946 else 'slab-tower' if year < 1984 else 'green-tower' if year < 2011 else 'glass-tower'
		if year < 1946: return 'old-office'
		if year < 1984: return 'modern-office'
		return 'glass-office' if units <= 8 else 'glass-tower'
	if HOUSES.match( zone ) and tall < 12.5 and units <= 6 and area < 420:
		return 'old-house' if year < 1941 else 'bungalow' if year < 1964 else 'special' if year < 1987 else 'nineties-house' if year < 2009 else 'new-house'
	if works: return 'warehouse' if year < 1946 else 'works'
	if shops or core:
		if year < 1946: return 'warehouse' if zone.startswith( ( 'HA-3', 'HA-2' ) ) or core and tall > 14 else 'old-shops'
		if units > 6 and year >= 1980: return 'shops-and-homes' if year < 2006 else 'new-lowrise'
		if tall > 13: return 'modern-office' if year < 1984 else 'glass-office'
		return 'plain-shops' if year < 1995 else 'new-lowrise'
	# Homes for many, and the comprehensive zones: by age and height.
	if units <= 2 and tall < 11 and area < 330: return 'old-house' if year < 1941 else 'bungalow' if year < 1964 else 'special' if year < 1987 else 'nineties-house' if year < 2009 else 'new-house'
	if year < 1941: return 'old-apartments' if tall > 8.5 or area > 330 else 'old-house'
	if year < 1980: return 'walk-up'
	return 'wood-condo' if year < 2005 else 'new-lowrise'


def main():

	metro, records = map( os.path.expanduser, sys.argv[ 1:3 ] )
	taxed = collections.defaultdict( list )
	for x in csv.DictReader( open( f'{ records }/tax.csv', encoding = 'utf-8-sig' ), delimiter = ';' ): taxed[ x[ 'land_coordinate' ] ].append( x )
	lots, about = [], []
	for f in json.load( open( f'{ records }/parcels.geojson' ) )[ 'features' ]:
		rows = taxed.get( f[ 'properties' ][ 'tax_coord' ] )
		if not rows or not f[ 'geometry' ]: continue
		years = collections.Counter( int( x[ 'year_built' ] ) for x in rows if x[ 'year_built' ] )
		if 1800 in years: years.pop( 1800 )
		zone = collections.Counter( x[ 'zoning_district' ] for x in rows ).most_common( 1 )[ 0 ][ 0 ]
		lots.append( shape( f[ 'geometry' ] ) )
		about.append( ( years.most_common( 1 )[ 0 ][ 0 ] if years else None, zone, len( rows ) ) )
	tree = shapely.STRtree( lots )
	print( len( lots ), 'lots' )
	old = []
	for x in csv.DictReader( open( f'{ records }/heritage.csv', encoding = 'utf-8-sig' ), delimiter = ';' ):
		if x[ 'category' ] == 'Buildings' and x[ 'geo_point_2d' ]: old.append( Point( *map( float, reversed( x[ 'geo_point_2d' ].split( ',' ) ) ) ) )
	print( len( old ), 'on the heritage register' )

	north = shore.Shore( records )
	print( len( north.lots ), 'buildings of the District of North Vancouver' )

	lat0, lon0 = 49.245, -123.03
	cos = math.cos( math.radians( lat0 ) )
	place = lambda e, n: ( lat0 + math.degrees( n / R ), lon0 + math.degrees( e / ( R * cos ) ) )
	mapped = { b[ 'id' ]: b for b in json.load( open( f'{ metro }/buildings.json' ) ) }
	squares, count, raised, stepped = collections.defaultdict( list ), collections.Counter(), 0, 0
	out = open( f'{ metro }/facts.jsonl', 'w' )
	for line in open( f'{ metro }/measured.jsonl' ):
		if not line.strip(): continue
		m = json.loads( line )
		b = mapped[ m[ 'id' ] ]
		p = Polygon( b[ 'ring' ] )
		if not p.is_valid: p = p.buffer( 0 )
		if p.geom_type != 'Polygon': continue
		spot = p.representative_point()
		lat, lon = place( spot.x, spot.y )
		fits = m.get( 'roof' ) and m[ 'roof' ][ 3 ] > 0.42 and m[ 'area' ] < 700
		peak = m[ 'roof' ][ 1 ] + m[ 'roof' ][ 2 ] if fits else None
		h = peak if fits else m[ 'h' ] if m[ 'area' ] < 700 else max( m[ 'h' ], min( m[ 'hi' ], m[ 'h' ] * 1.25 ) ) if m[ 'h' ] > 3 else m[ 'hi' ]
		# The map's own height is kept where it's about right, or where what stands there is newer than the lidar.
		known = m[ 'top' ] or ( m[ 'floors' ] * 3.2 + 1 if m[ 'floors' ] else None )
		give = None
		if h > 2.4 and not b.get( 'parts' ):
			if known is None: give = h
			elif not m[ 'top' ] and abs( h - known ) > 1.5 and h > known * 0.6: give = h
			elif h > known * 1.25 + 1 and not ( m[ 'area' ] < 400 and h > 13 ): give = h
			elif known < 13 and abs( h - known ) > 1.6 and fits: give = h
		at = shapely.Point( lon, lat )
		lot = next( ( i for i in tree.query( at ) if lots[ i ].contains( at ) ), None )
		year, zone, units = about[ lot ] if lot is not None else ( None, '', 0 )
		now = give or known or h
		kind = kind_of( year, zone, m[ 'area' ], now, units, None, lon, lat )
		if lot is None and shore.on_shore( lat, lon ):
			told = north.at( lon, lat )
			# (Its floors, where neither the map nor the lidar has a height: what's gone up since.)
			if told and told[ 3 ] and not give and not known and h < 2.4: give = now = told[ 3 ] * 3 + 1.5
			year, zone = told[ 0 ] if told else None, 'shore'
			kind = shore.kind_of( told, m[ 'area' ], now, m[ 'roof' ][ :3 ] if fits else None, m[ 'hi' ] - m[ 'lo' ] < 1.5, lat, lon, m[ 'cls' ] )
		# (Lidar older than the building says nothing about it.)
		if year and year >= 2018 and known: give, fits = None, False
		roof = 0
		if fits and now < 14:
			k, eaves, rise, _ = m[ 'roof' ]
			roof = k * 4 + min( 3, int( rise / 1.1 ) )
		elif m[ 'area' ] < 700 and now < 14 and m[ 'hi' ] - m[ 'lo' ] < 1.1: roof = 1  # (Flat.)
		steps = m.get( 'steps' ) if not b.get( 'parts' ) and ( not known or m[ 'hi' ] > known * 0.75 ) and m[ 'hi' ] > 16 else None
		if steps and not ( year and year >= 2018 ): stepped += 1
		else: steps = None
		if give: raised += 1
		if not ( kind or give or roof or steps ) or not kind and m[ 'area' ] < 75: continue
		count[ kind ] += 1
		rec = dict( id = m[ 'id' ], lat = lat, lon = lon, kind = kind, year = year, zone = zone, units = units, h = give and round( give, 1 ), roof = roof, steps = steps, area = m[ 'area' ], known = known )
		out.write( json.dumps( rec ) + '\n' )
		squares[ ( math.floor( lat / ROWS ), math.floor( lon / COLUMNS ) ) ].append( rec )
	print( sum( count.values() ), 'buildings;', raised, 'given a height;', stepped, 'given steps;', dict( count.most_common() ) )
	write( squares )


def write( squares ):

	"""Each square as columns of numbers, lowest first, so they pack small: how far on in y (half metres; 255 for more to come), x, kind, height, roof."""

	folder = os.path.join( os.path.dirname( __file__ ), '../../drive/public/cities/records/vancouver' )
	os.makedirs( folder, exist_ok = True )
	for f in os.listdir( folder ): os.remove( f'{ folder }/{ f }' )
	total = 0
	for ( row, column ), list_ in sorted( squares.items() ):
		if len( list_ ) < 20: continue
		south, west = row * ROWS, column * COLUMNS
		cos = math.cos( math.radians( south ) )
		dots = sorted( ( ( round( math.radians( r[ 'lat' ] - south ) * R * 2 ), round( math.radians( r[ 'lon' ] - west ) * R * cos * 2 ), r ) for r in list_ ), key = lambda q: q[ :2 ] )
		ys, xs, kinds, heights, roofs, was, steps = [], [], [], [], [], 0, []
		for i, ( y, x, r ) in enumerate( dots ):
			d = y - was
			while d >= 255:
				ys.append( 255 )
				d -= 255
			ys.append( d )
			was = y
			xs.append( x )
			kinds.append( KINDS.index( r[ 'kind' ] ) )
			# (Half metres to 60 m, then by the metre.)
			h = r[ 'h' ]
			heights.append( 0 if not h else min( 120, round( h * 2 ) ) if h < 60 else min( 255, round( h + 60 ) ) )
			roofs.append( r[ 'roof' ] )
			if r[ 'steps' ]:
				cx, cy = [ math.radians( r[ 'lon' ] + 123.03 ) * R * math.cos( math.radians( 49.245 ) ), math.radians( r[ 'lat' ] - 49.245 ) * R ]
				steps.append( [ i, [ [ [ round( v * 10 ) for q in ring for v in ( q[ 0 ] - cx, q[ 1 ] - cy ) ], round( a * 10 ), round( z * 10 ) ] for ring, a, z in r[ 'steps' ] ] ] )
		xs = np.array( xs, '<u2' )
		body = bytes( ys ) + ( xs & 255 ).astype( 'u1' ).tobytes() + ( xs >> 8 ).astype( 'u1' ).tobytes() + bytes( kinds ) + bytes( heights ) + bytes( roofs )
		words = json.dumps( dict( south = round( south, 4 ), west = round( west, 4 ), n = len( dots ), ny = len( ys ), steps = steps ), separators = ( ',', ':' ) ).encode()
		total += 4 + len( words ) + len( body )
		open( f'{ folder }/{ row }_{ column }.bin', 'wb' ).write( len( words ).to_bytes( 4, 'little' ) + words + body )
	print( len( os.listdir( folder ) ), 'squares,', total // 1024, 'KB' )


if __name__ == '__main__': main()
