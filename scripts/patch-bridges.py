"""City Drive's bridges, set right after make-city.py: run on a city's JSON (it's changed in place;
run it once, on make-city.py's own output, after patch-ground.py).

    pip install shapely numpy
    python scripts/patch-bridges.py drive/public/cities/vancouver.json

1. A footway or cycleway mapped as its own bridge alongside a street's bridge is taken out (its
   points emptied, so nothing's renumbered) and the street's bridge marked (a fifth entry, 1) to
   carry sidewalks itself: one deck, kerb to railing, instead of two with a gap between.
2. A bridge's deck clears what's driven under it. Where a street at grade crosses under a bridge,
   the deck is lifted to CLEAR m over the ground there (room for a truck and the deck's own
   depth), easing down along the bridge at GRADE each way. make-city.py's decks rise only by
   their own length, and the ground's 10 m grid has neither the cutting nor the embankment a real
   overpass stands on, so a short one was left a metre or two over the street beneath it.
3. Where the deck is still high at the bridge's end, the street it carries on as becomes a ramp:
   the first stretch of that street (as far as its next junction, no steeper than RAMP) is split
   off as a deck of its own from the bridge's height down to the ground, marked (a sixth entry,
   1) for the client to draw with walls down to the ground rather than piers.
4. Where there's no room to climb even to LEAST m (a junction right at the bridge's end), the
   street beneath is dug under instead: the ground's grid is lowered in a dip along it (the
   ground's file is rewritten), and each stretch of a street that leads to the bridge through the
   dip becomes a walled deck at the height it had (see dig()). Run patch-ground.py first.
5. A footbridge that can't clear what's under it is laid on the ground there, as a crossing.
"""
import json, math, sys
from collections import defaultdict
import numpy as np
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree

# For streets, then for paths (a footbridge climbs steeper, by its stairs).
DEEPEST = 5.0                  # m: the most a street's dug down under a bridge
DIP_GRADE = 0.08               # how steeply a dug street comes back up
DIP_SIDE = 13.0                # m from a dug street's edge that's as deep as it is (the grid's squares that reach it)
DIP_BANK = 12.0                # m further over which the ground comes back up
CLEAR = 6.0                    # m from the ground under a deck up to its top (5 m to its underside)
LEAST = { False: 3.6, True: 3.4 }   # the least worth having: a car's height and the deck's depth
GRADE = { False: 0.08, True: 0.12 }  # a deck's fall from where it's lifted
STEEP = { False: 0.12, True: 0.22 }  # the steepest a bridge climbs from its end
RAMP = { False: 0.13, True: 0.22 }   # the steepest ramp up to it
REACH = { False: 130, True: 60 }     # the longest ramp, m


def dig( city, roads, digs, raw, path, at_point, is_bridge, pts, count ):
	"""3. Streets dug under bridges that couldn't be raised over them. The ground's lowered in a dip
	along the street beneath (the grid's own heights, so the street, its sidewalks and whatever's
	beside it follow it down), `deep` m at the crossing and back up at DIP_GRADE either way. The
	streets that lead to the bridge stay at the height they had: each stretch of one in the dip is
	made a deck of its own on walls (as a ramp is)."""
	g = city[ 'ground' ]
	file = path.rsplit( '/', 1 )[ 0 ] + '/' + g[ 'file' ]
	whole = open( file, 'rb' ).read()
	n = g[ 'columns' ] * g[ 'rows' ]
	kinds = np.frombuffer( whole, dtype = np.uint8, count = n, offset = n * 2 ).reshape( g[ 'rows' ], g[ 'columns' ] )
	names = g.get( 'kinds', [ 'land', 'sea', 'green', 'sand', 'lake' ] )
	wet = np.isin( kinds, [ names.index( k ) for k in ( 'sea', 'lake' ) if k in names ] )
	before = raw.copy()
	field = np.zeros_like( raw )
	plain = lambda j: not is_bridge( roads[ j ] ) and roads[ j ][ 2 ] != 'path' and len( roads[ j ][ 0 ] ) >= 4
	ends_of = lambda j: ( ( roads[ j ][ 0 ][ 0 ], roads[ j ][ 0 ][ 1 ] ), ( roads[ j ][ 0 ][ -2 ], roads[ j ][ 0 ][ -1 ] ) )
	beneath = set()
	digs = [ d for d in digs if len( roads[ d[ 'under' ] ][ 0 ] ) >= 4 ]
	for d in digs:
		# The street beneath, carried on each way through its joins (the straightest way on) for as
		# far as the dip runs.
		reach = d[ 'over' ] + 8 + d[ 'deep' ] / DIP_GRADE + 30
		p = pts( roads[ d[ 'under' ] ] )
		chain = { d[ 'under' ] }
		for end in ( 0, 1 ):
			tip_key = ends_of( d[ 'under' ] )[ end ]
			q = p[ :: -1 ] if end == 0 else p[ : ]   # (running toward this end)
			grown = 0
			while grown < reach:
				here, back = q[ -1 ], q[ -2 ]
				best = None
				for j in at_point[ tip_key ]:
					if j in chain or not plain( j ) or tip_key not in ends_of( j ):
						continue
					r = pts( roads[ j ] )
					if ends_of( j )[ 0 ] != tip_key:
						r.reverse()
					a = math.atan2( here[ 1 ] - back[ 1 ], here[ 0 ] - back[ 0 ] ) - math.atan2( r[ 1 ][ 1 ] - r[ 0 ][ 1 ], r[ 1 ][ 0 ] - r[ 0 ][ 0 ] )
					a = abs( ( a + math.pi ) % ( 2 * math.pi ) - math.pi )
					if a < 0.7 and ( best is None or a < best[ 0 ] ):
						best = ( a, j, r )
				if not best:
					break
				chain.add( best[ 1 ] )
				grown += LineString( best[ 2 ] ).length
				q += best[ 2 ][ 1: ]
				tip_key = ( round( q[ -1 ][ 0 ] * 10 ), round( q[ -1 ][ 1 ] * 10 ) )
			p = q[ :: -1 ] if end == 0 else q
		beneath |= chain
		line = LineString( p )
		at = line.project( Point( d[ 'x' ], d[ 'y' ] ) )
		half = roads[ d[ 'under' ] ][ 1 ] / 2
		x0, y0, x1, y1 = line.buffer( half + DIP_SIDE + DIP_BANK ).bounds
		c0, c1 = max( 0, int( ( x0 - g[ 'west' ] ) / g[ 'spacing' ] ) ), min( g[ 'columns' ] - 1, int( ( x1 - g[ 'west' ] ) / g[ 'spacing' ] ) + 1 )
		r0, r1 = max( 0, int( ( g[ 'north' ] - y1 ) / g[ 'spacing' ] ) ), min( g[ 'rows' ] - 1, int( ( g[ 'north' ] - y0 ) / g[ 'spacing' ] ) + 1 )
		for r in range( r0, r1 + 1 ):
			for c in range( c0, c1 + 1 ):
				v = Point( g[ 'west' ] + c * g[ 'spacing' ], g[ 'north' ] - r * g[ 'spacing' ] )
				off = line.distance( v )
				if off > half + DIP_SIDE + DIP_BANK:
					continue
				along = abs( line.project( v ) - at )
				deep = d[ 'deep' ] - max( 0, along - d[ 'over' ] - 8 ) * DIP_GRADE
				t = min( 1, max( 0, ( off - half - DIP_SIDE ) / DIP_BANK ) )
				deep *= 1 - t * t * ( 3 - 2 * t )
				field[ r, c ] = max( field[ r, c ], deep )
	field[ wet ] = 0
	# (Not down to the sea.)
	field = np.minimum( field, np.maximum( 0, before - 0.6 ) )
	raw -= field
	field_at = lambda x, y: float( before_at( x, y ) - after_at( x, y ) )

	def sample( grid, x, y ):
		c = min( max( ( x - g[ 'west' ] ) / g[ 'spacing' ], 0 ), g[ 'columns' ] - 1.001 )
		r = min( max( ( g[ 'north' ] - y ) / g[ 'spacing' ], 0 ), g[ 'rows' ] - 1.001 )
		c0, r0 = int( c ), int( r )
		fc, fr = c - c0, r - r0
		a, b, dd, e = grid[ r0, c0 ], grid[ r0, c0 + 1 ], grid[ r0 + 1, c0 ], grid[ r0 + 1, c0 + 1 ]
		return float( a + ( b - a ) * fc + ( dd - a ) * fr if fc + fr <= 1 else e + ( dd - e ) * ( 1 - fc ) + ( b - e ) * ( 1 - fr ) )
	before_at = lambda x, y: sample( before, x, y )
	after_at = lambda x, y: sample( raw, x, y )

	# The streets leading to the bridges, out from each bridge's ends while they're in a dip.
	queue = [ key for d in digs for key in d[ 'tips' ] ]
	seen_keys, done, extra = set(), set(), []
	while queue:
		key = queue.pop()
		if key in seen_keys:
			continue
		seen_keys.add( key )
		if field_at( key[ 0 ] / 10, key[ 1 ] / 10 ) < 0.25:
			continue
		for j in list( at_point[ key ] ):
			if j in done or j in beneath or not plain( j ) or key not in ends_of( j ):
				continue
			done.add( j )
			q = pts( roads[ j ] )
			back = ends_of( j )[ 0 ] != key
			if back:
				q.reverse()
			line = LineString( q )
			# Where it leaves the dip.
			out, s = None, 3.0
			while s < line.length:
				v = line.interpolate( s )
				if field_at( v.x, v.y ) < 0.25:
					out = s
					break
				s += 3.0
			length = out if out is not None else line.length
			marks = sorted( set( [ 0.0, length ] + [ m for m in ( line.project( Point( v ) ) for v in q ) if m < length ] + [ k * 6.0 for k in range( 1, int( length / 6 ) + 1 ) if k * 6.0 < length - 2 ] ) )
			flat, heights = [], []
			for m in marks:
				v = line.interpolate( m )
				flat += [ key[ 0 ], key[ 1 ] ] if m == 0 else [ round( v.x * 10 ), round( v.y * 10 ) ]
				heights.append( round( before_at( v.x, v.y ) * 10 ) )
			rest = None
			if out is not None and line.length - out > 1:
				rest = [ ( flat[ -2 ] / 10, flat[ -1 ] / 10 ) ] + [ v for v in q if line.project( Point( v ) ) > out + 0.5 ]
			else:
				far = ( round( q[ -1 ][ 0 ] * 10 ), round( q[ -1 ][ 1 ] * 10 ) )
				flat[ -2: ] = far
				queue.append( far )
			if back:
				flat = [ v for k in range( len( flat ) - 2, -2, -2 ) for v in flat[ k : k + 2 ] ]
				heights.reverse()
				if rest:
					rest.reverse()
			width, kind = roads[ j ][ 1 ], roads[ j ][ 2 ]
			if rest:
				roads[ j ][ 0 ] = [ round( v * 10 ) for xy in rest for v in xy ]
				extra.append( [ flat, width, kind, heights, 0, 1 ] )
			else:
				roads[ j ] = [ flat, width, kind, heights, 0, 1 ]
			count[ 'walled' ] += 1
	roads += extra
	out = np.round( raw * 10 ).astype( '<i2' )
	open( file, 'wb' ).write( out.tobytes() + whole[ n * 2 : ] )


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
		return float( a + ( b - a ) * fc + ( d - a ) * fr if fc + fr <= 1 else e + ( d - e ) * ( 1 - fc ) + ( b - e ) * ( 1 - fr ) )

	roads = city[ 'roads' ]
	if any( len( r ) > 5 and r[ 5 ] for r in roads ):
		sys.exit( 'already patched: run on make-city.py\'s output' )
	pts = lambda r: [ ( r[ 0 ][ i ] / 10, r[ 0 ][ i + 1 ] / 10 ) for i in range( 0, len( r[ 0 ] ), 2 ) ]
	is_bridge = lambda r: len( r ) > 3 and r[ 3 ] and len( r[ 0 ] ) >= 4
	bridges = [ i for i, r in enumerate( roads ) if is_bridge( r ) ]
	lines = { i: LineString( pts( roads[ i ] ) ) for i in bridges }

	# 1. Footways alongside a street's bridge.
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

	# Bridges joined end to end are one run: a rise on one carries on down the next.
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
	free = defaultdict( list )   # each run's free ends: points only one of its ways ends at
	for key, same in ends.items():
		if len( same ) == 1:
			free[ find( same[ 0 ] ) ].append( key )

	# Every way's points, to find what joins where.
	at_point = defaultdict( set )
	for i, r in enumerate( roads ):
		for x, y in zip( r[ 0 ][ ::2 ], r[ 0 ][ 1::2 ] ):
			at_point[ ( x, y ) ].add( i )
	used = set()

	def approach( key, path_run ):
		"""The street a bridge's free end carries on as, and how far along it a ramp may run: to its
		next junction (through any point where it's merely split in two) or its end.
		( [ ( road, whether it's run from its last point back ) ], metres )"""
		chain, reach, seen = [], 0, set()
		while True:
			on = [ j for j in at_point[ key ] if j not in seen and not is_bridge( roads[ j ] ) and len( roads[ j ][ 0 ] ) >= 4 and ( path_run or roads[ j ][ 2 ] != 'path' ) and ( ( roads[ j ][ 0 ][ 0 ], roads[ j ][ 0 ][ 1 ] ) == key or ( roads[ j ][ 0 ][ -2 ], roads[ j ][ 0 ][ -1 ] ) == key ) ]
			if len( on ) != 1 or on[ 0 ] in used:
				break
			j = on[ 0 ]
			f = roads[ j ][ 0 ]
			back = ( f[ 0 ], f[ 1 ] ) != key
			p = list( zip( f[ ::2 ], f[ 1::2 ] ) )
			if back:
				p.reverse()
			chain.append( ( j, back ) )
			seen.add( j )
			stop = False
			for n in range( 1, len( p ) ):
				reach += math.hypot( p[ n ][ 0 ] - p[ n - 1 ][ 0 ], p[ n ][ 1 ] - p[ n - 1 ][ 1 ] ) / 10
				others = [ k for k in at_point[ p[ n ] ] if k not in seen and ( path_run or roads[ k ][ 2 ] != 'path' ) ]
				if reach >= REACH[ path_run ] or others and n < len( p ) - 1 or len( others ) > 1 or n == len( p ) - 1 and not others:
					stop = True
					break
			if stop:
				break
			key = p[ -1 ]
		return ( chain, min( reach, REACH[ path_run ] ) ) if chain else None

	def densify( i ):
		"""A point every 8 m or less along bridge way i, each at the deck's own height there."""
		f, h = roads[ i ][ 0 ], roads[ i ][ 3 ]
		nf, nh = [ f[ 0 ], f[ 1 ] ], [ h[ 0 ] ]
		for n in range( 1, len( h ) ):
			x0, y0, x1, y1 = f[ n * 2 - 2 ], f[ n * 2 - 1 ], f[ n * 2 ], f[ n * 2 + 1 ]
			steps = max( 1, math.ceil( math.hypot( x1 - x0, y1 - y0 ) / 80 ) )
			for s in range( 1, steps + 1 ):
				t = s / steps
				nf += [ round( x0 + ( x1 - x0 ) * t ), round( y0 + ( y1 - y0 ) * t ) ] if s < steps else [ x1, y1 ]
				nh.append( round( h[ n - 1 ] + ( h[ n ] - h[ n - 1 ] ) * t ) )
		roads[ i ][ 0 ], roads[ i ][ 3 ] = nf, nh

	under = [ i for i, r in enumerate( roads ) if not ( len( r ) > 3 and r[ 3 ] ) and r[ 2 ] != 'path' and len( r[ 0 ] ) >= 4 and r[ 1 ] >= 4.5 ]
	under_lines = [ LineString( pts( roads[ i ] ) ) for i in under ]
	under_tree = STRtree( under_lines )
	count = defaultdict( int )
	added = []
	digs = []
	for root, ways in runs.items():
		path_run = all( roads[ i ][ 2 ] == 'path' for i in ways )
		# The streets crossing under this run.
		crossings = []
		for i in ways:
			line = lines[ i ]
			node = set( zip( roads[ i ][ 0 ][ ::2 ], roads[ i ][ 0 ][ 1::2 ] ) )
			along = [ line.project( Point( q ) ) for q in pts( roads[ i ] ) ]
			for k in under_tree.query( line ):
				hit = line.intersection( under_lines[ int( k ) ] )
				for q in ( hit.geoms if hasattr( hit, 'geoms' ) else [ hit ] ):
					if q.geom_type != 'Point':
						continue
					# (A shared point is a junction at the deck's own level, not a street beneath.)
					f = roads[ under[ int( k ) ] ][ 0 ]
					if any( ( x, y ) in node and math.hypot( x / 10 - q.x, y / 10 - q.y ) < 0.5 for x, y in zip( f[ ::2 ], f[ 1::2 ] ) ):
						continue
					deck = float( np.interp( line.project( q ), along, [ h / 10 for h in roads[ i ][ 3 ] ] ) )
					crossings.append( ( q.x, q.y, ground_at( q.x, q.y ), deck, under[ int( k ) ], roads[ i ][ 1 ] ) )
		count[ 'crossings' ] += len( crossings )
		low = [ c for c in crossings if c[ 3 ] < c[ 2 ] + CLEAR - 0.05 ]
		if not low:
			continue
		count[ 'low' ] += len( low )
		# How high each free end may stand: what a ramp up the street beyond can reach.
		tips = []
		for key in free[ root ]:
			x, y = key[ 0 ] / 10, key[ 1 ] / 10
			way = approach( key, path_run )
			tips.append( { 'key': key, 'x': x, 'y': y, 'ground': ground_at( x, y ), 'way': way, 'most': ground_at( x, y ) + max( 0.5, RAMP[ path_run ] * ( way[ 1 ] if way else 0 ) ) } )
		cap = lambda x, y: min( [ t[ 'most' ] + STEEP[ path_run ] * math.hypot( x - t[ 'x' ], y - t[ 'y' ] ) for t in tips ] or [ 1e9 ] )
		lifts, flats = [], []
		for x, y, ground, deck, beneath, over_width in low:
			top = min( ground + CLEAR, cap( x, y ) )
			if top < ground + LEAST[ path_run ] and not path_run:
				# A street that can't be cleared from above is dug under: the street beneath goes
				# down into a dip (step 3, below), the bridge stays where it was.
				if deck < ground + LEAST[ path_run ] + 0.3:
					digs.append( { 'x': x, 'y': y, 'deep': min( DEEPEST, ground + LEAST[ path_run ] + 0.9 - deck ), 'under': beneath, 'over': over_width / 2, 'tips': [ t[ 'key' ] for t in tips ] } )
					count[ 'dug' ] += 1
			elif top < ground + LEAST[ path_run ]:
				flats.append( ( x, y ) )
				if '--why' in sys.argv: print( 'flat', round( x ), round( y ), 'path' if path_run else 'road', round( top - ground, 1 ), [ ( round( math.hypot( x - t[ 'x' ], y - t[ 'y' ] ) ), t[ 'way' ] and round( t[ 'way' ][ 1 ] ), len( [ j for j in at_point[ t[ 'key' ] ] if not is_bridge( roads[ j ] ) ] ) ) for t in tips ] )
				count[ 'flat' ] += 1
			elif top > deck:
				lifts.append( ( x, y, top ) )
				count[ 'lifted' ] += 1
		for i in ways:
			densify( i )
			h = roads[ i ][ 3 ]
			for n, ( x, y ) in enumerate( pts( roads[ i ] ) ):
				want = max( [ top - GRADE[ path_run ] * max( 0, math.hypot( x - cx, y - cy ) - 6 ) for cx, cy, top in lifts ] or [ - 1e9 ] )
				want = min( want, cap( x, y ) )
				if want * 10 > h[ n ]:
					h[ n ] = round( want * 10 )
				# (Down on the ground where the street under can't be cleared: a junction.)
				if any( math.hypot( x - fx, y - fy ) < 10 for fx, fy in flats ):
					h[ n ] = round( ( ground_at( x, y ) + 0.3 ) * 10 )
		# The ramps: from each free end left standing high, down the street beyond.
		for t in tips:
			if not t[ 'way' ]:
				continue
			i = ends[ t[ 'key' ] ][ 0 ]
			f = roads[ i ][ 0 ]
			top = roads[ i ][ 3 ][ 0 if ( f[ 0 ], f[ 1 ] ) == t[ 'key' ] else -1 ] / 10
			rise = top - t[ 'ground' ]
			if rise < 0.8:
				continue
			chain, room = t[ 'way' ]
			length = min( room, max( 14, rise / GRADE[ path_run ] ) )
			# The streets it runs down, as one line from the bridge's end.
			p = []
			for j, back in chain:
				q = pts( roads[ j ] )
				if back:
					q.reverse()
				p += q[ 1 if p else 0: ]
			line = LineString( p )
			length = min( length, line.length )
			# Its points: the streets' own, and one every 6 m, out to the ramp's foot.
			marks = sorted( set( [ 0.0, length ] + [ d for d in ( line.project( Point( q ) ) for q in p ) if d < length ] + [ s * 6.0 for s in range( 1, int( length / 6 ) + 1 ) if s * 6.0 < length - 2 ] ) )
			flat, heights = [], []
			for d in marks:
				q = line.interpolate( d )
				flat += [ t[ 'key' ][ 0 ], t[ 'key' ][ 1 ] ] if d == 0 else [ round( q.x * 10 ), round( q.y * 10 ) ]
				heights.append( round( ( ground_at( q.x, q.y ) + rise * ( 1 - d / length ) ) * 10 ) if d else round( top * 10 ) )
			j0 = chain[ 0 ][ 0 ]
			added.append( [ flat, roads[ j0 ][ 1 ], roads[ j0 ][ 2 ], heights, 0, 1 ] )
			# What's left of each street past the ramp's foot.
			gone_by = 0
			for j, back in chain:
				q = pts( roads[ j ] )
				if back:
					q.reverse()
				own = LineString( q )
				used.add( j )
				if gone_by + own.length <= length + 0.5:
					roads[ j ][ 0 ] = []
				elif gone_by < length:
					rest = [ ( flat[ -2 ] / 10, flat[ -1 ] / 10 ) ] + [ v for v in q if gone_by + own.project( Point( v ) ) > length + 0.5 ]
					if back:
						rest.reverse()
					roads[ j ][ 0 ] = [ round( v * 10 ) for xy in rest for v in xy ]
				gone_by += own.length
			count[ 'ramps' ] += 1
	roads += added
	if digs:
		dig( city, roads, digs, raw, path, at_point, is_bridge, pts, count )
	json.dump( city, open( path, 'w' ), separators = ( ',', ':' ) )
	print( f'{ len( bridges ) } bridge ways, { gone } footways alongside taken out, { count[ "crossings" ] } streets under them, { count[ "low" ] } too low: { count[ "lifted" ] } lifted, { count[ "flat" ] } paths laid on the ground as crossings, { count[ "dug" ] } streets dug under ({ count[ "walled" ] } stretches of street by them held up on walls); { count[ "ramps" ] } ramps' )


if __name__ == '__main__':
	main()
