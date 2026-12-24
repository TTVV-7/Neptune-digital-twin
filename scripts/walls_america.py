# The walls of four American cities, read into make-walls.py (its brushes and kinds are this file's too): Boston's and
# Washington's brick rows, New Orleans's plastered townhouses and shotgun houses, Boston's three-deckers and Seattle's
# bungalows. Their stoops, bays, galleries and porches are fronts-america.js's; these are only what's flat.
#
# A brick row's tile is one window wide (2.5 m of wall: a tile's 3.6 is squeezed into that, so things here are drawn wide).


def us_kinds():

	ldn_kinds()
	k( 'brownsill', '#8a6350', pattern = 'render' )
	k( 'granitesill', '#c9c4ba', pattern = 'render' )
	k( 'blackpaint', '#22252a', pattern = 'render' )
	k( 'plaster', '#f4f0e8', pattern = 'render', tint = 1 )
	k( 'lap', '#f7f6f2', pattern = 'boards', tint = 1 )
	k( 'laptrim', '#f3f1ea', pattern = 'render' )
	k( 'shingles', '#d8d3ca', pattern = 'slates', tint = 1 )
	k( 'oak', '#6d4527', pattern = 'grain' )
	k( 'metalcornice', '#e9e6df', pattern = 'render', accent = 0.75 )


def row_house( col, sill, bars, capital ):

	"""One window to a tile. sill: what its lintels, steps' feet and base are cut from; bars: panes across and down to a sash;
	capital: Washington's (pressed-metal cornice, arched heads) rather than Boston's (stone lintels, a brick one)."""
	us_kinds()
	b, t, j = g[ 'tbrick' ], g[ sill ], g[ 'joinery' ]

	def light( q, back = 0.2 ):
		if bars == ( 1, 2 ):
			sash( *q, j, back, 0.085 )
		else:
			frame( *q, j, g[ 'pane' ], back, 0.07, 1, () )
			for i in range( 1, bars[ 0 ] ):
				x = q[ 0 ] + ( q[ 1 ] - q[ 0 ] ) * i / bars[ 0 ]
				C.paint( j, x - 0.02, x + 0.02, q[ 2 ], q[ 3 ], - back + 0.03 )
			for i in range( 1, bars[ 1 ] ):
				z = q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * i / bars[ 1 ]
				meet = i * 2 == bars[ 1 ]
				C.paint( j, q[ 0 ], q[ 1 ], z - ( 0.035 if meet else 0.014 ), z + ( 0.035 if meet else 0.014 ), - back + ( 0.08 if meet else 0.03 ) )

	def dressed( q ):
		if capital:
			# A brick arch, low, with a stone key and two rows of headers standing out.
			m, half = ( q[ 0 ] + q[ 1 ] ) / 2, ( q[ 1 ] - q[ 0 ] ) / 2
			arch( b, q[ 0 ], q[ 1 ], q[ 3 ] - 0.2, q[ 3 ], 0.0 )
			ring_ = lambda u, v, r: ( ( u - m ) / ( half + r ) ) ** 2 + ( ( v - q[ 3 ] + 0.2 ) / ( 0.2 + r ) ) ** 2
			C.paint( b, q[ 0 ] - 0.3, q[ 1 ] + 0.3, q[ 3 ] - 0.2, q[ 3 ] + 0.2, 0.07, lambda u, v: ( ring_( u, v, 0.16 ) < 1 ) & ( ring_( u, v, 0 ) > 1 ) )
			C.paint( t, m - 0.1, m + 0.1, q[ 3 ] - 0.02, q[ 3 ] + 0.24, 0.11 )
		else:
			C.paint( t, q[ 0 ] - 0.16, q[ 1 ] + 0.16, q[ 3 ], q[ 3 ] + 0.28, 0.05 )
		block( q[ 0 ] - 0.13, q[ 1 ] + 0.13, q[ 2 ] - 0.13, q[ 2 ], - 0.09, 0, t, 'drip' )

	if col == 'ground':
		q = ( 0.98, 2.62, 0.55, 2.62 )
		hole_wall( b, [ q ] )
		light( q ); dressed( q )
		C.paint( t, 0, W, 3.02, 3.14, 0.07 )
		return
	if col == 'entrance':
		# The door back in its opening, up at the head of the steps, a light over it, pilasters and a hood.
		q = ( 0.72, 2.88, 0, 2.7 )
		hole_wall( b, [ q ], depth = 0.9 )
		C.paint( t, *q, - 0.7 )
		panelled( 0.98, 2.62, 0.04, 2.12, - 0.6, g[ 'adoor' ], 2, ( 0.4, ), 1 )
		frame( 0.98, 2.62, 2.18, 2.58, j, g[ 'pane' ], 0.62, 0.05, 1, () )
		frame_ = t if capital else j
		for a in ( 0.42, 2.88 ):
			C.paint( frame_, a, a + 0.3, 0, 2.7, 0.1 )
			C.paint( frame_, a - 0.05, a + 0.35, 0, 0.26, 0.15 )
			C.paint( frame_, a - 0.05, a + 0.35, 2.5, 2.7, 0.16 )
		C.paint( frame_, 0.34, 3.26, 2.7, 2.94, 0.14 )
		C.paint( frame_, 0.2, 3.4, 2.92, 3.04, 0.36 )
		brackets( 0.42, 3.18, 2.7, 2.94, 0.32, frame_, 0.55, 0.12 )
		return
	if col == 'bay':
		# A bay opened out flat: a window in each side and two in front.
		o = [ ( 0.22, 0.68, 0.62, 2.55 ), ( 1.06, 1.66, 0.62, 2.55 ), ( 1.94, 2.54, 0.62, 2.55 ), ( 2.92, 3.38, 0.62, 2.55 ) ]
		hole_wall( b, o )
		for q in o:
			sash( *q, j, 0.14, 0.05 )
			C.paint( t, q[ 0 ] - 0.07, q[ 1 ] + 0.07, q[ 3 ], q[ 3 ] + 0.2, 0.05 )
			C.paint( t, q[ 0 ] - 0.05, q[ 1 ] + 0.05, q[ 2 ] - 0.1, q[ 2 ], 0.08 )
		if capital:
			# (A panel of moulded brick between the floors.)
			for x0, x1 in ( ( 0.2, 0.7 ), ( 1.02, 2.58 ), ( 2.9, 3.4 ) ):
				C.paint( b, x0, x1, 0.08, 0.44, 0.05 )
				C.paint( b, x0 + 0.06, x1 - 0.06, 0.14, 0.38, 0.0 )
				for x in np.arange( x0 + 0.13, x1 - 0.08, 0.12 ):
					C.paint( b, x - 0.035, x + 0.035, 0.17, 0.35, 0.045 )
		C.paint( t, 0, W, 2.98, 3.08, 0.06 )
		return
	q = ( 1.0, 2.6, 0.5, 2.5 ) if col == 'upper' else ( 1.0, 2.6, 0.55, 2.35 )
	if col == 'upper2':
		# (Brick and nothing else: behind a bay, and between.)
		wall( b )
		return
	if col == 'top':
		q = ( 1.0, 2.6, 0.45, 1.95 )
	hole_wall( b, [ q ] )
	light( q ); dressed( q )
	if col == 'top' and capital:
		m = g[ 'metalcornice' ]
		C.paint( m, 0, W, 2.5, H, 0.08 )
		C.paint( m, 0, W, 2.44, 2.52, 0.13 )
		for i in range( 4 ):
			panel( i * 0.9 + 0.2, i * 0.9 + 0.7, 2.58, 2.84, m, g[ 'aflat' ], 0.1, 0.03 )
			C.paint( m, i * 0.9 - 0.07, i * 0.9 + 0.07, 2.5, 3.04, lambda u, v: 0.14 + 0.26 * np.clip( ( v - 2.5 ) / 0.5, 0, 1 ) ** 1.4 )
		C.paint( m, 0, W, 2.94, H, 0.34 )
	elif col == 'top':
		# Bricks set on edge and stepped out in rows.
		for z, out in ( ( 2.42, 0.05 ), ( 2.86, 0.14 ), ( 3.02, 0.22 ) ):
			C.paint( b, 0, W, z, H if out > 0.2 else z + 0.1, out )
		for i in range( 14 ):
			x = ( i + 0.5 ) * W / 14
			C.paint( b, x - 0.075, x + 0.075, 2.52, 2.86, 0.11 )


def bos_row( col, rng ):

	"""Boston: Beacon Hill's, Back Bay's and the South End's red brick, brownstone lintels, a cornice of brick teeth."""
	row_house( col, 'brownsill', ( 1, 2 ), False )


def bos_hill( col, rng ):

	"""Beacon Hill's older ones, flat to the street: granite lintels, small panes, black shutters."""
	row_house( col, 'granitesill', ( 3, 4 ), False )
	if col in ( 'ground', 'upper', 'top' ):
		z0, z1 = { 'ground': ( 0.55, 2.62 ), 'upper': ( 0.5, 2.5 ), 'top': ( 0.45, 1.95 ) }[ col ]
		for a in ( 0.24, 2.66 ):
			C.paint( g[ 'blackpaint' ], a, a + 0.7, z0, z1, 0.06 )
			for z in np.arange( z0 + 0.12, z1 - 0.08, 0.07 ):
				C.paint( g[ 'iron' ], a + 0.09, a + 0.61, z, z + 0.03, 0.061 )
			C.paint( g[ 'blackpaint' ], a, a + 0.7, ( z0 + z1 ) / 2 - 0.05, ( z0 + z1 ) / 2 + 0.05, 0.07 )


def dc_row( col, rng ):

	"""Washington: the rows of the 1880s and 1890s, brick arches, a metal cornice with panels and brackets."""
	row_house( col, 'granitesill', ( 1, 2 ), True )


def creole( col, rng ):

	"""A New Orleans townhouse: soft plaster over brick, tall French doors between louvred shutters on every floor."""
	us_kinds()
	p, t, j = g[ 'plaster' ], g[ 'laptrim' ], g[ 'joinery' ]

	def doors( q, open_ = True ):
		frame( *q, j, g[ 'pane' ], 0.22, 0.07, 2, ( q[ 2 ] + 0.55, q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * 0.5, q[ 3 ] - 0.55 ) )
		C.paint( j, q[ 0 ], q[ 1 ], q[ 2 ], q[ 2 ] + 0.5, - 0.17 )
		for a in ( q[ 0 ] + 0.09, ( q[ 0 ] + q[ 1 ] ) / 2 + 0.06 ):
			C.paint( t, a + 0.03, a + ( q[ 1 ] - q[ 0 ] ) / 2 - 0.18, q[ 2 ] + 0.1, q[ 2 ] + 0.42, - 0.15 )
		if open_:
			shutters( *q, 0.62, 0.06 )

	if col == 'ground':
		q = ( 1.12, 2.48, 0.06, 2.62 )
		hole_wall( p, [ q ] )
		doors( q )
		C.paint( t, 0, W, 2.96, 3.06, 0.05 )
	elif col == 'entrance':
		# The carriageway: a low arch with green doors standing in it, a fanlight.
		q = ( 0.6, 3.0, 0, 2.72 )
		hole_wall( p, [ q ], depth = 0.7 )
		C.paint( g[ 'plinth' ], *q, - 0.6 )
		panelled( 0.72, 2.88, 0, 2.02, - 0.5, g[ 'adoor' ], 2, ( 0.3, 0.66 ) )
		C.paint( g[ 'panedark' ], 0.72, 2.88, 2.08, 2.66, - 0.5 )
		for i in range( - 4, 5 ):
			C.paint( j, 0.72, 2.88, 2.08, 2.66, - 0.47, lambda u, v, i = i: np.abs( ( u - 1.8 ) * math.cos( i * 0.35 ) - ( v - 2.0 ) * math.sin( i * 0.35 ) ) < 0.018 )
		arch( p, *q[ :2 ], 2.05, 2.72 )
		for a in ( 0.34, 3.0 ):
			C.paint( t, a, a + 0.26, 0, 2.1, 0.06 )
		C.paint( t, 0, W, 2.96, 3.06, 0.05 )
	elif col == 'upper':
		q = ( 1.15, 2.45, 0.05, 2.5 )
		hole_wall( p, [ q ] )
		doors( q )
		C.paint( t, q[ 0 ] - 0.1, q[ 1 ] + 0.1, q[ 3 ], q[ 3 ] + 0.14, 0.06 )
	elif col == 'upper2':
		wall( p )
	else:
		# Under the roof: low windows, a row of dentils, a cornice.
		q = ( 1.15, 2.45, 0.08, 2.0 )
		hole_wall( p, [ q ] )
		doors( q )
		C.paint( t, 0, W, 2.4, 2.5, 0.06 )
		for x in np.arange( 0.09, W, 0.18 ):
			C.paint( t, x - 0.05, x + 0.05, 2.7, 2.86, 0.12 )
		C.paint( t, 0, W, 2.62, 2.7, 0.08 )
		C.paint( t, 0, W, 2.86, 3.0, 0.2 )
		C.paint( t, 0, W, 2.98, H, 0.3 )


def clad( col, rng, look ):

	"""A wooden house in lap boards. look: 'shotgun' (openings to the floor, shutters), 'decker' (Boston), 'bungalow' (Seattle)."""
	us_kinds()
	b, t, j = g[ 'lap' ], g[ 'laptrim' ], g[ 'joinery' ]
	trim = lambda q: ( surround( *q, t, 0.15, 0.05, 0.08 if look != 'decker' else 0, 0.1 ) )
	if col == 'entrance':
		q = ( 1.15, 2.45, 0.02, 2.62 )
		hole_wall( b, [ q ] )
		C.paint( t, *q, - 0.2 )
		if look == 'bungalow':
			C.paint( g[ 'oak' ], 1.25, 2.35, 0.02, 2.5, - 0.1 )
			frame( 1.36, 2.24, 1.72, 2.36, g[ 'oak' ], g[ 'pane' ], 0.09, 0.05, 3, () )
			for x in ( 1.42, 1.72, 2.02 ):
				C.paint( g[ 'wood' ], x, x + 0.2, 0.2, 1.5, - 0.12 )
				C.paint( g[ 'wood' ], x, x + 0.2, 0.2, 1.5, - 0.085, lambda u, v, x = x: np.abs( u - x - 0.1 ) > 0.07 )
		else:
			panelled( 1.25, 2.35, 0.02, 2.1, - 0.1, g[ 'adoor' ], 1, ( 0.36, ), 1 )
			frame( 1.25, 2.35, 2.16, 2.56, j, g[ 'pane' ], 0.12, 0.05, 1, () )
		surround( *q, t, 0.17, 0.05, 0.1, 0 )
		if look == 'shotgun':
			shutters( 1.02, 2.58, 0.02, 2.62, 0.5, 0.06 )
	elif col == 'bay':
		if look == 'shotgun':
			# A door and a window beside it, both to the floor, both shuttered.
			o = [ ( 0.52, 1.3, 0.04, 2.6 ), ( 2.3, 3.08, 0.04, 2.6 ) ]
			hole_wall( b, o )
			C.paint( t, *o[ 0 ], - 0.2 )
			panelled( 0.52, 1.3, 0.04, 2.1, - 0.1, g[ 'adoor' ], 1, ( 0.36, ), 1 )
			frame( 0.52, 1.3, 2.14, 2.6, j, g[ 'pane' ], 0.12, 0.05, 1, () )
			sash( *o[ 1 ], j, 0.12, 0.055 )
			for q in o:
				surround( *q, t, 0.07, 0.05, 0.12, 0 )
				shutters( q[ 0 ] - 0.06, q[ 1 ] + 0.06, q[ 2 ], q[ 3 ], 0.34, 0.06 )
			return
		o = [ ( 0.18, 0.72, 0.72, 2.45 ), ( 1.05, 1.72, 0.72, 2.45 ), ( 1.88, 2.55, 0.72, 2.45 ), ( 2.88, 3.42, 0.72, 2.45 ) ]
		hole_wall( b, o )
		for q in o:
			sash( *q, j, 0.1, 0.05 )
			surround( *q, t, 0.1, 0.04, 0, 0.08 )
		C.paint( t, 0, W, 2.86, 2.98, 0.05 )
		for x in ( 0, 0.9, 2.7, W ):
			C.paint( t, x - 0.06, x + 0.06, 0, H, 0.035 )
	elif col == 'upper2':
		wall( b )
	elif look == 'bungalow':
		# A wide window: a big pane between two narrow ones, small lights along its head.
		q = ( 0.62, 2.98, 0.85, 2.4 ) if col != 'top' else ( 1.05, 2.55, 0.8, 2.15 )
		hole_wall( b if col != 'top' else g[ 'shingles' ], [ q ] )
		frame( *q, j, g[ 'pane' ], 0.1, 0.06, 1, ( q[ 3 ] - 0.42, ) )
		for x in ( ( 1.12, 2.48 ) if col != 'top' else ( 1.8, ) ):
			C.paint( j, x - 0.045, x + 0.045, q[ 2 ], q[ 3 ], - 0.04 )
		for x in np.arange( q[ 0 ] + 0.2, q[ 1 ] - 0.1, 0.22 ):
			C.paint( j, x - 0.012, x + 0.012, q[ 3 ] - 0.42, q[ 3 ], - 0.06 )
		trim( q )
		if col != 'top':
			C.paint( t, 0, W, 2.98, 3.1, 0.05 )
	else:
		tall = look == 'shotgun'
		q = ( 1.2, 2.4, 0.42 if tall else 0.78, 2.5 if col != 'top' else 2.15 )
		hole_wall( b, [ q ] )
		sash( *q, j, 0.11, 0.06, 1 if not tall else 2 )
		trim( q )
		if tall:
			shutters( q[ 0 ] - 0.13, q[ 1 ] + 0.13, q[ 2 ], q[ 3 ], 0.5, 0.06 )
		if col == 'top':
			C.paint( t, 0, W, 2.55, H, 0.05 )
			brackets( 0, W, 2.62, 3.0, 0.24, t, 0.6, 0.1 )
			C.paint( t, 0, W, 2.98, H, 0.34 )


def shotgun( col, rng ):

	"""New Orleans's long narrow houses."""
	clad( col, rng, 'shotgun' )


def decker( col, rng ):

	"""Boston's three flats one over another."""
	clad( col, rng, 'decker' )


def bungalow( col, rng ):

	"""Seattle's houses of 1905 to 1925."""
	clad( col, rng, 'bungalow' )


AMERICA = { 'bos_row': bos_row, 'bos_hill': bos_hill, 'dc_row': dc_row, 'creole': creole, 'shotgun': shotgun, 'decker': decker, 'bungalow': bungalow }
NEW.update( AMERICA )
for style in AMERICA:
	COLUMNS[ style ] = [ *FOUR, 'top' ] + ( [ 'bay' ] if style != 'creole' else [] )
