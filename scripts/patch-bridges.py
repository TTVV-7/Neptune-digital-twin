"""City Drive's bridges, set right after make-city.py: run on a city's JSON (it's changed in place).

    pip install shapely numpy
    python scripts/patch-bridges.py drive/public/cities/vancouver.json

1. A bridge's deck clears what's driven under it: where a street at grade crosses under a bridge's
   way, the deck is at least CLEAR m over the ground there (room for a truck and the deck's own
   depth), easing back down along the bridge at GRADE each way. (make-city.py's decks rise only by
   their own length, so a short overpass left a metre or two beneath it.)
2. A footway or cycleway mapped as its own bridge alongside a street's bridge is taken out (its
   points emptied, so nothing's renumbered) and the street's bridge marked (a fifth entry, 1) to
   carry sidewalks itself: one deck, kerb to railing, instead of two with a gap between.

   A street that crosses within NEAR m of where the bridge's run ends can't be cleared at any
   grade a car climbs: there the deck is laid on the ground instead, so the two meet as a junction.

Safe to run twice.
"""
import json, math, sys
from collections import defaultdict
import numpy as np
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree

CLEAR = 6.2   # m from the ground under a deck up to its top (5.2 m to its underside)
GRADE = 0.08
NEAR = 34


def main():
	path = sys.argv[ 1 ]
	city = json.load( open( path ) )
	g = city[ 'ground' ]
	raw = np.fromfile( path.rsplit( '/', 1 )[ 0 ] + '/' + g[ 'file' ], dtype = '<i2', count = g[ 'columns' ] * g[ 'rows' ] ).reshape( g[ 'rows' ], g[ 'columns' ] ) / 10

	def ground_at( x, y ):
		c = min( max( ( x - g[ 'west' ] ) / g[ 'spacing' ], 0 ), g[ 'columns' ] - 1.001 )
		r = min( max( ( g[ 'north' ] - y ) / g[ 'spacing' ], 0 ), g[ 'rows' ] - 1.001 )
		c0, r0 = int( c ), int( r )
		fc, fr = c - c0, r - r0
		a, b, d, e = raw[ r0, c0 ], raw[ r0, c0 + 1 ], raw[ r0 + 1, c0 ], raw[ r0 + 1, c0 + 1 ]
		return a + ( b - a ) * fc + ( d - a ) * fr if fc + fr <= 1 else e + ( d - e ) * ( 1 - fc ) + ( b - e ) * ( 1 - fr )

	roads = city[ 'roads' ]
	pts = lambda r: [ ( r[ 0 ][ i ] / 10, r[ 0 ][ i + 1 ] / 10 ) for i in range( 0, len( r[ 0 ] ), 2 ) ]
	is_bridge = lambda r: len( r ) > 3 and r[ 3 ] and len( r[ 0 ] ) >= 4
	bridges = [ i for i, r in enumerate( roads ) if is_bridge( r ) ]
	lines = { i: LineString( pts( roads[ i ] ) ) for i in bridges }

	# 2. Footways alongside a street's bridge.
	decks = [ i for i in bridges if roads[ i ][ 2 ] != 'path' and roads[ i ][ 1 ] >= 7 ]
	tree = STRtree( [ lines[ i ] for i in decks ] )
	gone = 0
	for i in bridges:
		if roads[ i ][ 2 ] != 'path':
			continue
		p = pts( roads[ i ] )
		beside = defaultdict( int )
		for x, y in p:
			for k in tree.query( Point( x, y ).buffer( 20 ) ):
				j = decks[ int( k ) ]
				if lines[ j ].distance( Point( x, y ) ) < roads[ j ][ 1 ] / 2 + 6:
					beside[ j ] += 1
		if beside and sum( 1 for x, y in p if any( lines[ j ].distance( Point( x, y ) ) < roads[ j ][ 1 ] / 2 + 6 for j in beside ) ) >= 0.7 * len( p ):
			for j in beside:
				roads[ j ][ 4: ] = [ 1 ]
			roads[ i ][ 0 ], roads[ i ][ 3 ] = [], []
			gone += 1
	bridges = [ i for i in bridges if is_bridge( roads[ i ] ) ]

	# 1. Room under each deck for the streets that cross under it. Bridges joined end to end are one
	# run: a rise on one carries on down the next.
	parent = { i: i for i in bridges }
	def find( i ):
		while parent[ i ] != i:
			parent[ i ] = parent[ parent[ i ] ]
			i = parent[ i ]
		return i
	ends = defaultdict( list )
	for i in bridges:
		f = roads[ i ][ 0 ]
		for key in ( ( f[ 0 ], f[ 1 ] ), ( f[ -2 ], f[ -1 ] ) ):
			ends[ key ].append( i )
	for same in ends.values():
		for j in same[ 1: ]:
			parent[ find( j ) ] = find( same[ 0 ] )
	runs = defaultdict( list )
	for i in bridges:
		runs[ find( i ) ].append( i )

	# Each run's free ends (points only one of its ways ends at).
	free = defaultdict( list )
	for key, same in ends.items():
		if len( same ) == 1:
			free[ find( same[ 0 ] ) ].append( ( key[ 0 ] / 10, key[ 1 ] / 10 ) )

	def put( i, at, height = None ):
		"""A point `at` m along bridge way i (a new one unless one's within 1.5 m), at `height` or the
		deck's own there: decks are mapped with few points, and a rise or a dip needs one where it is."""
		p = pts( roads[ i ] )
		line = lines[ i ]
		at = min( max( at, 0 ), line.length )
		along = [ line.project( Point( q ) ) for q in p ]
		own = float( np.interp( at, along, [ h / 10 for h in roads[ i ][ 3 ] ] ) )
		value = round( ( own if height is None else height ) * 10 )
		k = min( range( len( along ) ), key = lambda n: abs( along[ n ] - at ) )
		if abs( along[ k ] - at ) < 1.5:
			if height is not None:
				roads[ i ][ 3 ][ k ] = value
			return
		n = next( n for n in range( len( along ) ) if along[ n ] > at )
		q = line.interpolate( at )
		roads[ i ][ 0 ][ n * 2:n * 2 ] = [ round( q.x * 10 ), round( q.y * 10 ) ]
		roads[ i ][ 3 ].insert( n, value )

	under = [ i for i, r in enumerate( roads ) if not ( len( r ) > 3 and r[ 3 ] ) and r[ 2 ] != 'path' and len( r[ 0 ] ) >= 4 and r[ 1 ] >= 4.5 ]
	under_lines = [ LineString( pts( roads[ i ] ) ) for i in under ]
	under_tree = STRtree( under_lines )
	raised = crossings = low = flat = 0
	laid = []
	for i in bridges:
		line = lines[ i ]
		node = set( zip( roads[ i ][ 0 ][ ::2 ], roads[ i ][ 0 ][ 1::2 ] ) )
		for k in under_tree.query( line ):
			other = under_lines[ int( k ) ]
			if not line.crosses( other ) and not line.intersects( other ):
				continue
			hit = line.intersection( other )
			for q in ( hit.geoms if hasattr( hit, 'geoms' ) else [ hit ] ):
				if q.geom_type != 'Point':
					continue
				# (A shared point is a junction at the deck's own level, not a street beneath.)
				f = roads[ under[ int( k ) ] ][ 0 ]
				if any( ( x, y ) in node and math.hypot( x / 10 - q.x, y / 10 - q.y ) < 0.5 for x, y in zip( f[ ::2 ], f[ 1::2 ] ) ):
					continue
				crossings += 1
				need = ground_at( q.x, q.y ) + CLEAR
				at = line.project( q )
				deck = np.interp( at, [ line.project( Point( p ) ) for p in pts( roads[ i ] ) ], [ h / 10 for h in roads[ i ][ 3 ] ] )
				if deck >= need - 0.05:
					continue
				low += 1
				if any( math.hypot( ex - q.x, ey - q.y ) < NEAR for ex, ey in free[ find( i ) ] ):
					laid.append( ( i, at, q ) )
					flat += 1
					continue
				put( i, at, max( need, deck ) )
				for j in runs[ find( i ) ]:
					h = roads[ j ][ 3 ]
					for n, ( x, y ) in enumerate( pts( roads[ j ] ) ):
						want = need - GRADE * math.hypot( x - q.x, y - q.y )
						if want * 10 > h[ n ]:
							h[ n ] = round( want * 10 )
							raised += 1
	for i, at, q in laid:
		for d in ( - 20, 20 ):
			put( i, at + d )
		for d in ( - 9, 0, 9 ):
			spot = lines[ i ].interpolate( min( max( at + d, 0 ), lines[ i ].length ) )
			put( i, at + d, ground_at( spot.x, spot.y ) + 0.3 )
		for j in runs[ find( i ) ]:
			h = roads[ j ][ 3 ]
			for n, ( x, y ) in enumerate( pts( roads[ j ] ) ):
				if math.hypot( x - q.x, y - q.y ) < 9.5:
					h[ n ] = round( ( ground_at( x, y ) + 0.3 ) * 10 )
	json.dump( city, open( path, 'w' ), separators = ( ',', ':' ) )
	print( f'{ len( bridges ) } bridge ways, { gone } footways alongside taken out, { crossings } streets under them, { low } were too low ({ flat } by a bridge end, laid on the ground), { raised } deck points raised' )


if __name__ == '__main__':
	main()
