"""City Drive's lanes: what OpenStreetMap says about each street's surface, lanes and paint, for
src/drive-app/city/build.js to lay concrete and paver streets and paint lane lines and turn arrows.

    pip install osmium
    python scripts/make-lanes.py vancouver.osm.pbf --bbox 49.270,-123.160,49.335,-123.035 \
        --out drive/public/cities/vancouver.lanes.json

Same frame as make-city.py. The file is { "x0,y0,x1,y1": [ surface, forward, backward, flags, turns
forward, turns backward ] }: the key is the street's first two points as <city>.json has them (east
and north, tenths of a metre), so the two files need no shared numbering. surface: 0 asphalt,
1 concrete, 2 pavers, 3 gravel. forward / backward: lanes each way along the line (0: not mapped).
flags: 1 no lane paint, 2 a quiet street with no lanes mapped (no centre line), 4 a painted bike lane
on the right, 8 on the left, 16 one way. turns: one entry a lane, left to right as driven, of the
letters l, t, r ('' for none), joined by '|'. (The rules are the ones OSM2World reads these tags by.)
"""
import argparse, json, math
import osmium

R = 6371008.8  # as make-city.py
ROADS = { 'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link',
	'secondary_link', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'pedestrian', 'track' }
QUIET = { 'unclassified', 'residential', 'living_street', 'service', 'pedestrian', 'track' }
SURFACES = { 'concrete': 1, 'concrete:plates': 1, 'concrete:lanes': 1,
	'paving_stones': 2, 'sett': 2, 'cobblestone': 2, 'unhewn_cobblestone': 2, 'bricks': 2, 'brick': 2,
	'gravel': 3, 'fine_gravel': 3, 'compacted': 3, 'unpaved': 3, 'dirt': 3, 'ground': 3, 'earth': 3, 'pebblestone': 3, 'sand': 3 }


def whole( v ):
	try:
		return max( 0, min( 6, int( float( v.split( ';' )[ 0 ] ) ) ) )
	except ( AttributeError, ValueError ):
		return 0


def turns( v ):
	if not v: return ''
	out = []
	for lane in v.split( '|' ):
		letters = ''
		for part in lane.split( ';' ):
			if 'left' in part and 'merge' not in part and 'l' not in letters: letters += 'l'
			elif part == 'through' and 't' not in letters: letters += 't'
			elif 'right' in part and 'merge' not in part and 'r' not in letters: letters += 'r'
		out.append( ''.join( sorted( letters, key = 'ltr'.index ) ) )
	return '|'.join( out ) if any( out ) else ''


def main():
	parser = argparse.ArgumentParser()
	parser.add_argument( 'pbf' )
	parser.add_argument( '--bbox', required = True )
	parser.add_argument( '--out', required = True )
	args = parser.parse_args()
	s, w, n, e = map( float, args.bbox.split( ',' ) )
	lat0, lon0 = ( s + n ) / 2, ( w + e ) / 2
	cos0 = math.cos( math.radians( lat0 ) )
	project = lambda lat, lon: ( math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R )
	out = {}

	class Ways( osmium.SimpleHandler ):
		def way( self, o ):
			t = o.tags
			kind = t.get( 'highway' )
			if kind not in ROADS: return
			try:
				points = [ ( nd.lat, nd.lon ) for nd in o.nodes ]
			except osmium.InvalidLocationError:
				return
			if len( points ) < 2 or not any( s <= lat <= n and w <= lon <= e for lat, lon in points ): return
			( x0, y0 ), ( x1, y1 ) = project( *points[ 0 ] ), project( *points[ 1 ] )
			surface = SURFACES.get( t.get( 'surface' ), 0 )
			oneway = t.get( 'oneway' ) in ( 'yes', '1', 'true' ) or ( t.get( 'oneway' ) != 'no' and ( kind in ( 'motorway', 'motorway_link' ) or t.get( 'junction' ) == 'roundabout' ) )
			lanes = whole( t.get( 'lanes' ) )
			forward, backward = whole( t.get( 'lanes:forward' ) ), whole( t.get( 'lanes:backward' ) )
			if oneway:
				forward, backward = lanes, 0
			elif lanes and not ( forward and backward ):
				forward = forward or ( lanes - backward if backward else ( lanes + 1 ) // 2 )
				backward = max( 0, lanes - forward )
			flags = 0
			if t.get( 'lane_markings' ) == 'no' or surface == 3: flags |= 1
			if kind in QUIET and not lanes and t.get( 'lane_markings' ) != 'yes': flags |= 2
			if t.get( 'cycleway:right' ) == 'lane' or t.get( 'cycleway:both' ) == 'lane' or t.get( 'cycleway' ) == 'lane': flags |= 4
			if not oneway and ( t.get( 'cycleway:left' ) == 'lane' or t.get( 'cycleway:both' ) == 'lane' or t.get( 'cycleway' ) == 'lane' ): flags |= 8
			if oneway: flags |= 16
			ahead = turns( t.get( 'turn:lanes:forward' ) or ( t.get( 'turn:lanes' ) if oneway else None ) )
			back = turns( t.get( 'turn:lanes:backward' ) )
			if not ( surface or forward or backward or flags or ahead or back ): return
			entry = [ surface, forward, backward, flags ]
			if ahead or back: entry += [ ahead, back ]
			out[ f'{ round( x0 * 10 ) },{ round( y0 * 10 ) },{ round( x1 * 10 ) },{ round( y1 * 10 ) }' ] = entry

	Ways().apply_file( args.pbf, locations = True )
	with open( args.out, 'w' ) as f:
		json.dump( out, f, separators = ( ',', ':' ) )
	print( len( out ), 'streets' )


if __name__ == '__main__':
	main()
