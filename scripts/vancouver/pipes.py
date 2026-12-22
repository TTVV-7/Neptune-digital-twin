"""What each of Vancouver's neighbours calls its pipes, put the one way tiles.py writes them.

read( work ) yields ( 'line', kind, points, facts ) and ( 'point', kind, ( x, y ), facts ), in the tiles' own
frame. A line runs the way its city drew it, which is downstream (measured: an end's published invert is
its neighbour's to a few centimetres that way round, and metres out the other). facts are:
  type, mat, mm, year   as published ( '' or 0 where not )
  up, down              a sewer's inverts at its first and last points, m above the sea, or None
  guessed               which of them the city itself says it estimated: 1 mat, 2 year, 4 mm, 8 the inverts
  by                    whose data it is: 1 Burnaby, 2 New Westminster, 3 the District of North Vancouver
The levels are used as they come: New Westminster's published manhole rims are the lidar's ground to
1 cm in the middle of 3,515 of them.
"""

import datetime
import json

import numpy as np
from frame import xy

# Each city's frame against the lidar's, m east and north: its building outlines matched to the lidar's.
SHIFT = { 'burnaby': ( 0., 0. ), 'westminster': ( -1.0, 0.5 ), 'district': ( -1.0, 0.15 ) }
BY = { 'burnaby': 1, 'westminster': 2, 'district': 3 }
MATERIALS = {
	'ACP': 'AC', 'STL': 'ST', 'SP': 'ST', 'STEEL': 'ST', 'CONC': 'CONC', 'CONCRETE': 'CONC', 'RCP': 'RC', 'RC': 'RC', 'NCP': 'CONC', 'NON REINF CONC': 'CONC', 'REINF CONC': 'RC',
	'VCP': 'VC', 'VIT': 'VC', 'CLAY': 'VC', 'DIP': 'DI', 'CAS': 'CI', 'CIP': 'CI', 'COP': 'CU', 'COPPER': 'CU', 'PEP': 'PE', 'CMP': 'CMP', 'CSP': 'CMP', 'GI': 'GI', 'GALVANIZED': 'GI',
	'UNK': '', 'UNKNOWN': '', 'WOODSTAVE': 'WOOD', 'PLASTIC': 'plastic', 'PERFORATED': 'perforated', 'GLASSRES': 'FRP', 'POLYRES': 'polyester resin',
}


def number( v, least = -1e9 ):

	try: n = float( v )
	except ( TypeError, ValueError ): return None
	return n if n > least and n != -99 else None


def material( v ):

	v = str( v or '' ).strip().upper()
	return MATERIALS.get( v, v )


def year( v ):

	"""Of milliseconds since 1970, or a year already. 1900 stands for not known."""

	n = number( v )
	if n is None: return 0
	if abs( n ) > 3000: n = ( datetime.datetime( 1970, 1, 1 ) + datetime.timedelta( milliseconds = n + 12 * 3600e3 ) ).year
	return int( n ) if 1901 <= n <= 2030 else 0


def estimated( v ):

	"""The District's AM_ESTIMAT names the facts it estimated, spelt several ways."""

	v = str( v or '' ).upper()
	if v == 'EVERYTHING': return 15
	return ( 1 if 'MATERIAL' in v else 0 ) | ( 2 if 'DATE' in v else 0 ) | ( 4 if 'SIZE' in v else 0 ) | ( 8 if 'ELEV' in v or 'SLOPE' in v else 0 )


def levels( a, b ):

	"""Both inverts, or neither: 0 is what's put for not known."""

	a, b = number( a ), number( b )
	return ( None, None ) if not a or not b else ( a, b )


def read( work ):

	def features( city, name ):

		shift = SHIFT[ city ]
		for f in json.load( open( f'{ work }/{ city }-{ name }.geojson' ) )[ 'features' ]:
			g, p = f[ 'geometry' ], f[ 'properties' ]
			if not g or p.get( 'LIFECYCL00' ) == 'Removed' or p.get( 'SERVSTAT' ) in ( 'RMVD', 'DRMV', 'NETN', 'NI' ): continue
			p[ 'dead' ] = p.get( 'LIFECYCL00' ) == 'Abandoned' or p.get( 'SERVSTAT' ) == 'ABND' or p.get( 'FCODE' ) == 33
			lines = { 'LineString': [ g[ 'coordinates' ] ], 'MultiLineString': g[ 'coordinates' ], 'Point': [ [ g[ 'coordinates' ] ] ] }.get( g[ 'type' ], [] )
			for c in lines:
				a = np.array( [ q[ :2 ] for q in c ], float )
				if not np.isfinite( a ).all(): continue
				a = np.column_stack( xy( a[ :, 0 ], a[ :, 1 ] ) ) + shift
				# (Inverts are the whole line's: a line in pieces has none of its own.)
				yield a, dict( p, whole = len( lines ) == 1 )

	def pipe( city, kind, a, type_ = '', mat = '', mm = 0, laid = 0, up = None, down = None, guessed = 0 ):

		mm = number( mm, 9 ) or 0
		return 'line', kind, a, { 'type': type_, 'mat': material( mat ), 'mm': round( mm ) if mm <= 6000 else 0, 'year': laid, 'up': up, 'down': down, 'guessed': guessed, 'by': BY[ city ] }

	# ---------- Burnaby ----------
	for name, type_ in ( ( 'sanitary', 'Sanitary' ), ( 'storm', 'Storm' ), ( 'combined', 'Combined' ) ):
		for a, p in features( 'burnaby', name ):
			what = 'Forced' if name == 'sanitary' and p[ 'FCODE' ] == 36 else 'Culvert' if name == 'storm' and p[ 'UNITTYPE' ] == 'V' else type_
			up, down = levels( p[ 'UPSELEV' ], p[ 'DWNELEV' ] ) if p[ 'whole' ] else ( None, None )
			yield pipe( 'burnaby', 'dead-sewer' if p[ 'dead' ] else 'sewer', a, what, p[ 'PIPETYPE' ], p[ 'PIPEDIAM' ], year( p[ 'INSTDATE' ] ), up, down )
	for a, p in features( 'burnaby', 'water' ): yield pipe( 'burnaby', 'dead-water' if p[ 'dead' ] else 'water', a, '', p[ 'MATERIAL' ], p[ 'DIAMETER' ], year( p[ 'INSTDATE' ] ) )
	for a, p in features( 'burnaby', 'conduits' ): yield pipe( 'burnaby', 'duct', a, '', p[ 'MATERIAL' ], p[ 'DIA' ] )
	for name, letters, type_ in ( ( 'sanitary-fittings', 'SM', 'Sanitary' ), ( 'storm-fittings', 'DM', 'Storm' ) ):
		for a, p in features( 'burnaby', name ):
			if ( p[ 'UNITID' ] or '' )[ :2 ] == letters and not p[ 'dead' ]: yield 'point', 'manhole', a[ 0 ], { 'type': type_, 'el': None, 'deep': number( p.get( 'MHDPTH' ), 0.3 ), 'by': 1 }
			elif letters == 'DM' and p[ 'FCODE' ] in ( 38, 39 ): yield 'point', 'basin', a[ 0 ], {}
	for a, p in features( 'burnaby', 'hydrants' ): yield 'point', 'hydrant', a[ 0 ], { 'colour': '', 'id': p.get( 'UNITID' ) }
	for a, p in features( 'burnaby', 'lights' ): yield 'point', 'lamp', a[ 0 ], {}

	# ---------- New Westminster ----------
	for name, type_ in ( ( 'sanitary', 'Sanitary' ), ( 'storm', 'Storm' ), ( 'combined', 'Combined' ) ):
		for a, p in features( 'westminster', name ):
			up, down = levels( p[ 'UPELEV' ], p[ 'DOWNELEV' ] ) if p[ 'whole' ] else ( None, None )
			yield pipe( 'westminster', 'sewer', a, type_, p[ 'MATERIAL' ], p[ 'DIAMETER' ], year( p.get( 'INSTALLDATE' ) ), up, down )
	for a, p in features( 'westminster', 'sanitary-forced' ): yield pipe( 'westminster', 'sewer', a, 'Forced', p[ 'MATERIAL' ], p[ 'DIAMETER' ], year( p.get( 'INSTALLDATE' ) ) )
	for a, p in features( 'westminster', 'water' ): yield pipe( 'westminster', 'transmission' if p[ 'TRANSMISS' ] == 'Yes' else 'water', a, '', p[ 'MATERIAL' ], p[ 'DIAMETER' ], year( p.get( 'INSTALLDATE' ) ) )
	for name, type_ in ( ( 'sanitary', 'Sanitary' ), ( 'storm', 'Storm' ), ( 'combined', 'Combined' ) ):
		for a, p in features( 'westminster', f'{ name }-fittings' ):
			rim, invert = number( p[ 'RIMELEV' ] ), number( p[ 'INVERT' ] )
			rim = rim if rim not in ( 0, -1 ) else None
			deep = rim - invert if rim is not None and invert else number( p[ 'DEPTH' ], 0.3 )
			yield 'point', 'manhole', a[ 0 ], { 'type': type_, 'el': rim, 'deep': deep, 'by': 2 }
	for a, p in features( 'westminster', 'hydrants' ): yield 'point', 'hydrant', a[ 0 ], { 'colour': '', 'id': p.get( 'FACILITYID' ) }

	# ---------- the District of North Vancouver ----------
	for name in ( 'sanitary', 'storm' ):
		for a, p in features( 'district', name ):
			up, down = levels( p[ 'UP_ELEV' ], p[ 'DN_ELEV' ] ) if p[ 'whole' ] else ( None, None )
			regional = p[ 'AM_OWNER' ] == 'GVRD'
			type_ = 'Forced' if p[ 'AM_TYPE_DE' ] == 'FORCE MAIN' else name.capitalize()
			yield pipe( 'district', 'dead-sewer' if p[ 'dead' ] else 'trunk' if regional else 'sewer', a, type_, p[ 'AM_MATERIA' ], p[ 'AM_SIZE' ], year( p[ 'AM_DATE' ] ), up, down, guessed = estimated( p.get( 'AM_ESTIMAT' ) ) )
	for a, p in features( 'district', 'culverts' ):
		up, down = levels( p[ 'UP_ELEV' ], p[ 'DN_ELEV' ] )
		if not p[ 'dead' ]: yield pipe( 'district', 'sewer', a, 'Culvert', p[ 'AM_MATERIA' ], p[ 'AM_DIAMETE' ], year( p[ 'AM_DATE' ] ), up, down, guessed = estimated( p.get( 'AM_ESTIMAT' ) ) )
	for a, p in features( 'district', 'water' ): yield pipe( 'district', 'dead-water' if p[ 'dead' ] else 'transmission' if p[ 'AM_TYPE_DE' ] == 'SUPPLY MAIN' else 'water', a, '', p[ 'AM_MATERIA' ], p[ 'AM_SIZE' ], year( p[ 'AM_DATE' ] ), guessed = estimated( p.get( 'AM_ESTIMAT' ) ) )
	for a, p in features( 'district', 'conduits' ): yield pipe( 'district', 'duct', a, '', p[ 'AM_MATERIA' ], p[ 'AM_SIZE' ], guessed = estimated( p.get( 'AM_ESTIMAT' ) ) )
	for name, rim in ( ( 'sanitary', 'RIM_ELEV' ), ( 'storm', 'MANHOLE_RI' ) ):
		for a, p in features( 'district', f'{ name }-fittings' ):
			if p[ 'AM_TYPE_DE' ] != 'MANHOLE' or p[ 'dead' ]: continue
			top, invert = number( p[ rim ] ), number( p[ 'INV_ELEV' ] )
			yield 'point', 'manhole', a[ 0 ], { 'type': name.capitalize(), 'el': top or None, 'deep': top - invert if top and invert else None, 'by': 3 }
	for a, p in features( 'district', 'hydrants' ):
		if not p[ 'dead' ]: yield 'point', 'hydrant', a[ 0 ], { 'colour': '', 'id': p.get( 'HYDRANT_ID' ) }
