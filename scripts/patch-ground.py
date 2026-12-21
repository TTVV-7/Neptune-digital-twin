"""City Drive's ground graded to its streets: a street across a slope is level from one side to the
other, as a real one is cut into the hill, and so are its sidewalks and what stands along them.

The ground is a 10 m grid of heights off a terrain model, which knows nothing of streets: one that
runs along a hillside lay tilted on it, sidewalks and all. Here each point of the grid near a street
takes the height of the street's middle line beside it (as the ungraded ground has it), fully within
FLAT m of the street's edge and less and less out to BLEND m further, where the ground's its own
again. Between two streets it's shared out by how near each is. Bridges, paths and water are left
as they are; so is anything more than LIMIT m from where it was.

Run once on make-city.py's output, before patch-bridges.py (which measures from the ground):

    pip install numpy scipy
    python scripts/patch-ground.py drive/public/cities/vancouver.json

It rewrites the ground's file beside the city's and marks the city (`ground.graded`), and won't run
on one that's marked.
"""
import json, math, os, sys
import numpy as np
from scipy.spatial import cKDTree

FLAT = 13.0    # m from a street's edge where the ground is the street's height: its sidewalk and the grid's squares that reach it
BLEND = 14.0   # m further over which it goes back to its own
LIMIT = 6.0    # m: the most a point moves
EASE = 16.0   # m each way a street's height is averaged over along its length
STEP = 2.0     # m between the points taken along a street


def main():
	path = sys.argv[ 1 ]
	city = json.load( open( path ) )
	g = city[ 'ground' ]
	if g.get( 'graded' ):
		sys.exit( 'already graded' )
	columns, rows, spacing, west, north = g[ 'columns' ], g[ 'rows' ], g[ 'spacing' ], g[ 'west' ], g[ 'north' ]
	file = os.path.join( os.path.dirname( path ), g[ 'file' ] )
	raw = open( file, 'rb' ).read()
	n = columns * rows
	heights = np.frombuffer( raw, dtype = '<i2', count = n ).astype( np.float64 ).reshape( rows, columns ) / 10
	kinds = np.frombuffer( raw, dtype = np.uint8, count = n, offset = n * 2 ).reshape( rows, columns )
	names = g.get( 'kinds', [ 'land', 'sea', 'green', 'sand', 'lake' ] )
	wet = np.isin( kinds, [ names.index( k ) for k in ( 'sea', 'lake' ) if k in names ] )

	def at( x, y ):
		# (As the client's groundHeight: on the two triangles a square is drawn as.)
		c = np.clip( ( x - west ) / spacing, 0, columns - 1.001 )
		r = np.clip( ( north - y ) / spacing, 0, rows - 1.001 )
		c0, r0 = np.floor( c ).astype( int ), np.floor( r ).astype( int )
		fc, fr = c - c0, r - r0
		a, b, d, e = heights[ r0, c0 ], heights[ r0, c0 + 1 ], heights[ r0 + 1, c0 ], heights[ r0 + 1, c0 + 1 ]
		return np.where( fc + fr <= 1, a + ( b - a ) * fc + ( d - a ) * fr, e + ( d - e ) * ( 1 - fc ) + ( b - e ) * ( 1 - fr ) )

	# Points along every street's middle line: where, the street's half width, which street.
	px, py, half, which = [], [], [], []
	for index, road in enumerate( city[ 'roads' ] ):
		if len( road ) < 3 or road[ 2 ] == 'path' or ( len( road ) > 3 and road[ 3 ] ):
			continue
		line, width = road[ 0 ], road[ 1 ]
		for i in range( 0, len( line ) - 2, 2 ):
			x0, y0, x1, y1 = line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10
			steps = max( 1, math.ceil( math.hypot( x1 - x0, y1 - y0 ) / STEP ) )
			for s in range( steps + ( 1 if i == len( line ) - 4 else 0 ) ):
				t = s / steps
				px.append( x0 + ( x1 - x0 ) * t ); py.append( y0 + ( y1 - y0 ) * t ); half.append( width / 2 ); which.append( index )
	px, py, half, which = np.array( px ), np.array( py ), np.array( half ), np.array( which )
	pz = at( px, py )
	# A street's own line eased along its length (the mean over EASE m each way), so it rises and
	# falls evenly instead of following every bump of the terrain model.
	starts = np.flatnonzero( np.r_[ True, which[ 1 : ] != which[ : - 1 ], True ] )
	reach = int( EASE / STEP )
	for a, b in zip( starts[ : - 1 ], starts[ 1 : ] ):
		if b - a < 3:
			continue
		r = min( reach, ( b - a ) // 2 )
		padded = np.r_[ np.full( r, pz[ a ] ), pz[ a : b ], np.full( r, pz[ b - 1 ] ) ]
		sums = np.cumsum( np.r_[ 0, padded ] )
		eased = ( sums[ 2 * r + 1 : ] - sums[ : - 2 * r - 1 ] ) / ( 2 * r + 1 )
		# (Its ends stay nearer their own height, where it meets other streets.)
		ends = np.minimum( np.arange( b - a ), np.arange( b - a )[ : : - 1 ] ) * STEP
		share = np.clip( ends / EASE, 0.35, 1 )
		pz[ a : b ] = pz[ a : b ] + ( eased - pz[ a : b ] ) * share
	tree = cKDTree( np.c_[ px, py ] )

	gx = west + np.arange( columns ) * spacing
	gy = north - np.arange( rows ) * spacing
	X, Y = np.meshgrid( gx, gy )
	reach = FLAT + BLEND + half.max()
	K = 24
	dist, near = tree.query( np.c_[ X.ravel(), Y.ravel() ], k = K, distance_upper_bound = reach )
	found = np.isfinite( dist )
	near = np.where( found, near, 0 )
	edge = np.where( found, dist - half[ near ], np.inf )
	# Each street once, by its nearest point: the rest of its points count for nothing.
	road = np.where( found, which[ near ], - 1 )
	order = np.argsort( edge, axis = 1, kind = 'stable' )
	edge, road, near = np.take_along_axis( edge, order, 1 ), np.take_along_axis( road, order, 1 ), np.take_along_axis( near, order, 1 )
	first = np.ones_like( road, dtype = bool )
	for k in range( 1, K ):
		first[ :, k ] = ( road[ :, k : k + 1 ] != road[ :, : k ] ).all( axis = 1 )
	t = np.clip( ( edge - FLAT ) / BLEND, 0, 1 )
	w = np.where( first & np.isfinite( edge ), 1 - t * t * ( 3 - 2 * t ), 0 )
	most = w.max( axis = 1 )
	total = ( w * w ).sum( axis = 1 )
	street = np.where( total > 0, ( w * w * pz[ near ] ).sum( axis = 1 ) / np.maximum( total, 1e-9 ), 0 )
	own = heights.ravel()
	graded = own + np.clip( ( street - own ) * most, - LIMIT, LIMIT )
	graded = np.where( wet.ravel() | ( most <= 0 ), own, graded )
	moved = np.abs( graded - own )
	out = np.round( graded * 10 ).astype( '<i2' )
	open( file, 'wb' ).write( out.tobytes() + raw[ n * 2 : ] )
	g[ 'graded' ] = 1
	json.dump( city, open( path, 'w' ), separators = ( ',', ':' ) )
	print( f'{ len( px ) } points along { len( set( which.tolist() ) ) } streets; { int( ( moved > 0.05 ).sum() ) } of { n } ground points moved, { int( ( moved > 1 ).sum() ) } by over 1 m, the most { moved.max():.1f} m' )


if __name__ == '__main__':
	main()
