"""Gives dump.mjs's buildings the heights and steps the laser measured, where the map has none of its own, so
that photos.py lines a photo up with the city as it stands:

    python3 scripts/vancouver/laser.py ~/.cache/vancouver/buildings.json 49.283,-123.12 ~/.cache/vancouver-metro/facts.jsonl 49.245,-123.03

facts.jsonl is facts.py's; the last spot is the one its steps are measured from.
"""

import json
import math
import sys

R = 6371008.8
file, spot, facts, centre = sys.argv[ 1: ]
( lat, lon ), ( la, lo ) = ( map( float, q.split( ',' ) ) for q in ( spot, centre ) )


def moved( ring ):

	return [ [ round( math.radians( lo + math.degrees( x / ( R * math.cos( math.radians( la ) ) ) ) - lon ) * R * math.cos( math.radians( lat ) ), 1 ), round( math.radians( la + math.degrees( y / R ) - lat ) * R, 1 ) ] for x, y in ring ]


known = {}
for line in open( facts ):
	f = json.loads( line )
	if f[ 'h' ] or f[ 'steps' ]: known[ f[ 'id' ] ] = f
city = json.load( open( file ) )
high = stepped = 0
for b in city:
	f = known.get( b[ 'id' ] )
	if not f or any( p.get( 'h' ) for p in b.get( 'parts' ) or [] ): continue
	if f[ 'h' ]: b[ 'h' ] = b[ 'top' ] = f[ 'h' ]; high += 1
	if f[ 'steps' ]:
		b[ 'parts' ] = [ dict( ring = moved( r ), min = low, h = to ) for r, low, to in f[ 'steps' ] ]
		b[ 'top' ] = max( to for _, _, to in f[ 'steps' ] )
		stepped += 1
json.dump( city, open( file, 'w' ), separators = ( ',', ':' ) )
print( high, 'given a height,', stepped, 'their steps' )
