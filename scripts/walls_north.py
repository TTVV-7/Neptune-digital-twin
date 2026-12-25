# The walls of Montreal's and Philadelphia's houses, read into make-walls.py after walls_america.py (whose kinds these use):
# Montreal's flats one over another, stone or brick, each with a door of its own to the street, and Philadelphia's
# brick rows. Montreal's outside stairs and balconies are fronts-north.js's, Philadelphia's marble steps fronts-america.js's.
#
# A tile is one window wide (2.5 m of wall: a tile's 3.6 is squeezed into that, so things here are drawn wide).


def north_kinds():

	us_kinds()
	k( 'greysill', '#c4c2bc', pattern = 'render' )
	k( 'marblesill', '#efede6', pattern = 'render' )
	k( 'paintedshutter', '#e9e9e6', pattern = 'render', accent = 0.9 )


def mtl_plex( col, rng ):

	"""Montreal: a sash under a flat lintel, two narrow doors side by side with a light over each, a brick parapet with a panel."""
	north_kinds()
	b, t, j = g[ 'tbrick' ], g[ 'greysill' ], g[ 'joinery' ]
	def lintel( q ):
		C.paint( t, q[ 0 ] - 0.2, q[ 1 ] + 0.2, q[ 3 ], q[ 3 ] + 0.26, 0.05 )
	def window( q ):
		sash( *q, j, 0.18, 0.075 )
		lintel( q )
		block( q[ 0 ] - 0.14, q[ 1 ] + 0.14, q[ 2 ] - 0.13, q[ 2 ], - 0.09, 0, t, 'drip' )
	if col in ( 'entrance', 'upper2' ):
		doors = [ ( 0.5, 1.62, 0.02, 2.55 ), ( 1.98, 3.1, 0.02, 2.55 ) ]
		hole_wall( b, doors )
		for q in doors:
			C.paint( j, *q, - 0.16 )
			C.paint( g[ 'adoor' ], q[ 0 ] + 0.09, q[ 1 ] - 0.09, 0.04, 2.02, - 0.12 )
			# (Glass in the top half of it, a panel in the bottom.)
			frame( q[ 0 ] + 0.26, q[ 1 ] - 0.26, 0.86, 1.86, g[ 'adoor' ], g[ 'pane' ], 0.13, 0.03, 1, () )
			C.paint( g[ 'adoor' ], q[ 0 ] + 0.26, q[ 1 ] - 0.26, 0.2, 0.68, - 0.09 )
			frame( q[ 0 ] + 0.09, q[ 1 ] - 0.09, 2.1, 2.5, j, g[ 'pane' ], 0.14, 0.04, 1, () )
			lintel( q )
	elif col == 'ground':
		q = ( 0.86, 2.74, 0.62, 2.55 )
		hole_wall( b, [ q ] )
		window( q )
		C.paint( j, 1.76, 1.84, q[ 2 ], q[ 3 ], - 0.1 )
	elif col == 'upper':
		q = ( 1.05, 2.55, 0.55, 2.5 )
		hole_wall( b, [ q ] )
		window( q )
	else:
		# The parapet's brickwork over the top floor's window: a panel of bricks set on their corners between two courses.
		q = ( 1.05, 2.55, 0.42, 1.98 )
		hole_wall( b, [ q ] )
		window( q )
		for z in ( 2.36, 2.94 ):
			C.paint( b, 0, W, z, z + 0.09, 0.09 )
		for i in range( 18 ):
			x = ( i + 0.5 ) * W / 18
			C.paint( b, x - 0.055, x + 0.055, 2.5, 2.9, 0.06 )
			C.paint( b, x - 0.1, x + 0.1, 2.63, 2.77, 0.06 )


def phl_row( col, rng ):

	"""Philadelphia: flat red brick, white marble lintels and sills, small panes, panelled shutters below and a painted cornice."""
	north_kinds()
	row_house( col, 'greysill', ( 2, 2 ), False )
	if col not in ( 'ground', 'upper', 'top' ):
		return
	m, z0, z1 = g[ 'marblesill' ], *{ 'ground': ( 0.55, 2.62 ), 'upper': ( 0.5, 2.5 ), 'top': ( 0.45, 1.95 ) }[ col ]
	a, b = ( 0.98, 2.62 ) if col == 'ground' else ( 1.0, 2.6 )
	C.paint( m, a - 0.18, b + 0.18, z1, z1 + 0.3, 0.07 )
	C.paint( m, a - 0.15, b + 0.15, z0 - 0.14, z0, 0.1 )
	if col == 'ground':
		for x in ( 0.2, 2.68 ):
			C.paint( g[ 'paintedshutter' ], x, x + 0.72, z0, z1, 0.06 )
			for c, d in ( ( z0 + 0.12, z0 + 0.62 ), ( z0 + 0.74, z0 + 1.34 ), ( z0 + 1.46, z1 - 0.12 ) ):
				C.paint( g[ 'paintedshutter' ], x + 0.11, x + 0.61, c, d, 0.03 )
	if col == 'top':
		c = g[ 'metalcornice' ]
		C.paint( c, 0, W, 2.5, H, 0.1 )
		C.paint( c, 0, W, 2.46, 2.56, 0.16 )
		brackets( 0, W, 2.6, 3.0, 0.3, c, 0.6, 0.12 )
		C.paint( c, 0, W, 2.98, H, 0.36 )


NORTH = { 'mtl_plex': mtl_plex, 'phl_row': phl_row }
NEW.update( NORTH )
COLUMNS[ 'mtl_plex' ] = [ *FOUR, 'top' ]
COLUMNS[ 'phl_row' ] = [ *FOUR, 'top', 'bay' ]
