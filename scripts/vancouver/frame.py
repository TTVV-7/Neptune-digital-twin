"""The frame each of World Drive Build's own cities is cut in (src/vancouver/frame.js is the same).

Metres east and north of a fixed point (LAT0, LON0), by the length of a degree there on the WGS84
ellipsoid: true to a millimetre a metre anywhere over the city, and the same for every site, so the
editor only slides the tiles to its own site point. A tile is TILE m square: tile ( i, j ) covers
east i * TILE to ( i + 1 ) * TILE and north j * TILE to ( j + 1 ) * TILE.

Which city is said by MAP_CITY in the environment: Vancouver where it isn't.
"""

import math
import os

# Each city's fixed point, and what's covered ( south, west, north, east ): Vancouver from UBC to Deep Cove
# and the Fraser to the North Shore's slopes; Surrey from the border to the Fraser.
CITIES = {
	'vancouver': ( ( 49.26, -123.1 ), ( 49.195, -123.28, 49.345, -122.89 ) ),
	'surrey': ( ( 49.11, -122.8 ), ( 49.0015, -122.928, 49.2215, -122.6745 ) ),
}
CITY = os.environ.get( 'MAP_CITY', 'vancouver' )
( LAT0, LON0 ), BOUNDS = CITIES[ CITY ]
TILE = 500
_p = math.radians( LAT0 )
MY = 111132.954 - 559.822 * math.cos( 2 * _p ) + 1.175 * math.cos( 4 * _p )
MX = 111412.84 * math.cos( _p ) - 93.5 * math.cos( 3 * _p ) + 0.118 * math.cos( 5 * _p )


def xy( lon, lat ):

	return ( lon - LON0 ) * MX, ( lat - LAT0 ) * MY


def lonlat( x, y ):

	return LON0 + x / MX, LAT0 + y / MY


def tile_range( bounds = BOUNDS ):

	s, w, n, e = bounds
	( x0, y0 ), ( x1, y1 ) = xy( w, s ), xy( e, n )
	f = lambda v: math.floor( v / TILE )
	return f( x0 ), f( y0 ), f( x1 ), f( y1 )
