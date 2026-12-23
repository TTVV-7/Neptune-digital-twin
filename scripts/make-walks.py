"""City Drive's sidewalks with curbs: the pavement each side of a city's streets, cut out of every street
it meets (so it never runs across a junction), from the streets make-city.py wrote, for
src/drive-app/city/streets.js to raise a curb's height above the road.

    pip install shapely numpy
    python scripts/make-walks.py drive/public/cities/vancouver.json

Writes <city>.walks.bin, little-endian Int32: a header [ points, triangles ], the points (east, north
in dm, the city's frame), then the triangles (3 point indices each). The pavement's edges, where the
curbs go, are the triangles' edges that only one triangle has.
"""
import json, os, sys
import numpy as np
from shapely import LineString, MultiPolygon, Polygon, constrained_delaunay_triangles, segmentize, unary_union
from shapely.geometry import GeometryCollection

SIDEWALK = 2.5  # as build.js


def main():
	path = sys.argv[ 1 ]
	city = json.load( open( path ) )
	walks, streets = [], []
	for road in city[ 'roads' ]:
		line, width, kind = road[ 0 ], road[ 1 ], road[ 2 ]
		bridge = len( road ) > 3 and road[ 3 ]
		if kind == 'path': continue
		coords = [ ( line[ i ] / 10, line[ i + 1 ] / 10 ) for i in range( 0, len( line ), 2 ) ]
		if len( coords ) < 2: continue
		ls = LineString( coords )
		streets.append( ls.buffer( width / 2, cap_style = 'flat', join_style = 'mitre', mitre_limit = 2 ) )
		# Round ends fill the junctions, so the pavement's cut there is the streets' meeting shape.
		streets.append( ls.buffer( width / 2, quad_segs = 3 ) )
		# (None beside a highway or its slip roads: patch-highways.mjs marks them.)
		if not bridge and width >= 6 and not ( len( road ) > 7 and road[ 7 ] ):
			walks.append( ls.buffer( width / 2 + SIDEWALK, quad_segs = 3 ) )
	print( len( walks ), 'walks', len( streets ), 'street pieces', flush = True )
	roadway = unary_union( streets )
	area = unary_union( walks ).difference( roadway ).buffer( 0 )
	# Slivers of ground between two streets' pavements that don't quite meet: closed up (and holes
	# too small to be a block's middle filled), then the streets cut out again.
	area = area.buffer( 0.6, join_style = 'mitre' ).buffer( - 0.6, join_style = 'mitre' ).difference( roadway ).buffer( 0 )
	area = area.simplify( 0.15 )
	polygons = [ Polygon( g.exterior, [ hole for hole in g.interiors if Polygon( hole ).area > 20 ] ) for g in getattr( area, 'geoms', [ area ] ) if isinstance( g, Polygon ) and g.area > 1.5 ]
	print( len( polygons ), 'pavement pieces', flush = True )
	points, index, triangles = [], {}, []

	def at( x, y ):
		key = ( round( x * 10 ), round( y * 10 ) )
		if key not in index:
			index[ key ] = len( points )
			points.append( key )
		return index[ key ]

	for polygon in polygons:
		fine = segmentize( polygon, 10 )  # the ground's spacing: enough to follow it
		for tri in getattr( constrained_delaunay_triangles( fine ), 'geoms', [] ):
			c = list( tri.exterior.coords )[ :3 ]
			ids = [ at( x, y ) for x, y in c ]
			if len( set( ids ) ) == 3: triangles.append( ids )
	out = os.path.splitext( path )[ 0 ] + '.walks.bin'
	header = np.array( [ len( points ), len( triangles ) ], '<i4' )
	with open( out, 'wb' ) as f:
		f.write( header.tobytes() )
		f.write( np.array( points, '<i4' ).tobytes() )
		f.write( np.array( triangles, '<i4' ).tobytes() )
	print( header.tolist(), os.path.getsize( out ), 'bytes' )


if __name__ == '__main__':
	main()
