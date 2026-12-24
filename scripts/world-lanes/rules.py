"""What OpenStreetMap's tags say of a street's bike and bus lanes, as two bytes (see make.py, and
src/drive-app/city/lane-records.js, which reads them)."""

PAINTED, KEPT = 1, 2		# a bike lane: painted, or kept from the traffic by a kerb, posts or parked cars
KERB, MIDDLE = 1, 3		# a bus lane: at the kerb, or the one nearest the street's middle
KINDS = { 'lane': PAINTED, 'opposite_lane': PAINTED, 'track': KEPT, 'opposite_track': KEPT, 'buffered_lane': KEPT }


def _count( v ):
	try: return max( 0, min( 7, int( float( v ) ) ) )
	except ( TypeError, ValueError ): return 0


def _strip( value ):
	"""Where the buses' lane is among `value` ( 'no|no|designated', from the left ): None if there's none."""
	if not value: return None
	each = value.split( '|' )
	has = [ i for i, v in enumerate( each ) if v == 'designated' ]
	if not has or len( has ) == len( each ) and len( each ) > 1: return None
	return ( has[ 0 ], has[ -1 ], len( each ) )


def lanes_of( t, left = False ):
	"""( first byte, second byte ) or None.
	first: the bike lane on the right ( along the way ), on the left, the bus lane on the right, on the left: two bits each.
	second: lanes ( 3 bits, 0 not said ), cars parked on the right, on the left, which way the bike lane against a one-way
	street's traffic goes ( 0 with it, 1 against it, 2 both ways ). `left`: whether they drive on the left there."""
	oneway = t.get( 'oneway' ) in ( 'yes', '1', 'true', '-1' ) or t.get( 'junction' ) in ( 'roundabout', 'circular' )
	back = t.get( 'oneway' ) == '-1'
	near, far = ( 'l', 'r' ) if left else ( 'r', 'l' )
	bike, against = { 'r': 0, 'l': 0 }, 0
	base = t.get( 'cycleway' )
	if base in KINDS:
		if base.startswith( 'opposite' ):
			bike[ far ], against = KINDS[ base ], 1
		elif oneway: bike[ near ] = KINDS[ base ]
		else: bike[ 'r' ] = bike[ 'l' ] = KINDS[ base ]
	both = t.get( 'cycleway:both' )
	if both is not None: bike[ 'r' ] = bike[ 'l' ] = KINDS.get( both, 0 )
	if both is not None: against = 0
	for key, name in ( ( 'r', 'right' ), ( 'l', 'left' ) ):
		v = t.get( 'cycleway:' + name )
		if v is None: continue
		bike[ key ] = KINDS.get( v, 0 )
		way = t.get( f'cycleway:{ name }:oneway' )
		if not bike[ key ]: continue
		if way == 'no': against, bike[ key ] = 2, KEPT
		elif oneway and ( v.startswith( 'opposite' ) or way == '-1' and not back ): against = max( against, 1 )

	bus = { 'r': 0, 'l': 0 }
	base = t.get( 'busway' )
	if base == 'lane':
		bus[ near ] = KERB
		if not oneway: bus[ far ] = KERB
	if t.get( 'busway:both' ) == 'lane': bus = { 'r': KERB, 'l': KERB }
	for key, name in ( ( 'r', 'right' ), ( 'l', 'left' ) ):
		if 'busway:' + name in t: bus[ key ] = KERB if t[ 'busway:' + name ] == 'lane' else 0
	for kind in ( 'bus', 'psv' ):
		one = _strip( t.get( kind + ':lanes' ) )
		if one and oneway:
			first, last, many = one
			if last == many - 1: bus[ 'r' ] = KERB
			if first == 0 and many > 1: bus[ 'l' ] = KERB
			if not bus[ 'r' ] and not bus[ 'l' ]: bus[ near ] = KERB
		elif one and not one[ 2 ] == 1:
			if one[ 1 ] == one[ 2 ] - 1: bus[ 'r' ] = KERB
			if one[ 0 ] == 0: bus[ 'l' ] = KERB
		for key, name in ( ( near, 'forward' ), ( far, 'backward' ) ):
			said = _strip( t.get( f'{ kind }:lanes:{ name }' ) )
			# ( From its own drivers' left. One with a turning lane beside it, at the kerb, counts as the kerb's too. )
			if said: bus[ key ] = MIDDLE if said[ 2 ] > 1 and ( said[ 0 ] == 0 and said[ 1 ] < said[ 2 ] - 1 and not left or said[ 1 ] == said[ 2 ] - 1 and said[ 0 ] > 0 and left ) else KERB
			elif _count( t.get( f'lanes:{ kind }:{ name }' ) ) and not bus[ key ]: bus[ key ] = KERB
		many = _count( t.get( 'lanes:' + kind ) )
		if many and not bus[ 'r' ] and not bus[ 'l' ]:
			bus[ near ] = KERB
			if many > 1 and not oneway: bus[ far ] = KERB

	if not ( bike[ 'r' ] or bike[ 'l' ] or bus[ 'r' ] or bus[ 'l' ] ): return None
	park = lambda name: any( t.get( k ) in ( 'lane', 'parallel', 'diagonal', 'perpendicular' ) for k in ( f'parking:{ name }', 'parking:both', f'parking:lane:{ name }', 'parking:lane:both' ) )
	first = bike[ 'r' ] | bike[ 'l' ] << 2 | bus[ 'r' ] << 4 | bus[ 'l' ] << 6
	second = _count( t.get( 'lanes' ) ) | ( 8 if park( 'right' ) else 0 ) | ( 16 if park( 'left' ) else 0 ) | against << 5
	return first, second
