"""What the District of North Vancouver's own records say of its buildings: the year each was built, what it's for and
how many floors it has (Open Government Licence - North Vancouver). facts.py asks here for a spot the City of Vancouver
has nothing on.

    sh scripts/vancouver/records.sh ~/.cache/vancouver-records      (fetches them into <folder>/shore)

The city beside it (Lonsdale) and West Vancouver give out no years: theirs are told from their size and their roofs.
"""

import os
import struct

import shapely
from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon

HOUSE = { 'DETACHED', 'CABIN', 'COACH', 'HOUSEBOAT', 'DUPLEX' }
# West Vancouver, North Vancouver City (south, west, north, east), roughly: the District is all round the second.
WEST = [ ( 49.318, -123.300, 49.400, -123.1345 ) ]
CITY = [ ( 49.3020, -123.0960, 49.3345, -123.0400 ) ]
# Their shopping streets, where a small building is a shop and no house: metres either side, and a line of latitudes and longitudes.
SHOPS = [
	( 75, 49.3105, -123.0797, 49.3212, -123.0723, 49.3305, -123.0720 ),	# Lonsdale Avenue
	( 45, 49.3119, -123.0880, 49.3118, -123.0700 ),	# Esplanade
	( 55, 49.3238, -123.1180, 49.3205, -123.1000, 49.3200, -123.0900 ),	# Marine Drive, North Vancouver
	( 95, 49.3273, -123.1475, 49.3283, -123.1590 ),	# Marine Drive and Bellevue, Ambleside
	( 60, 49.3345, -123.1795, 49.3352, -123.1850 ),	# Dundarave
]


def rows( path ):

	"""A dbf's rows, as words."""

	b = open( path, 'rb' ).read()
	count, head, long = struct.unpack( '<IHH', b[ 4:12 ] )
	fields, i = [], 32
	while b[ i ] != 13:
		fields.append( ( b[ i:i + 11 ].split( b'\0' )[ 0 ].decode(), b[ i + 16 ] ) )
		i += 32
	out = []
	for k in range( count ):
		q, row = head + k * long + 1, {}
		for name, wide in fields:
			row[ name ] = b[ q:q + wide ].decode( 'utf-8', 'ignore' ).strip()
			q += wide
		out.append( row )
	return out


def rings( path ):

	"""A shapefile's polygons: each one's first ring, or None."""

	b, i, out = open( path, 'rb' ).read(), 100, []
	while i < len( b ):
		size = struct.unpack( '>I', b[ i + 4:i + 8 ] )[ 0 ] * 2
		c = b[ i + 8:i + 8 + size ]
		if struct.unpack( '<I', c[ :4 ] )[ 0 ] in ( 5, 15, 25 ):
			parts, points = struct.unpack( '<II', c[ 36:44 ] )
			starts = list( struct.unpack( f'<{ parts }I', c[ 44:44 + 4 * parts ] ) ) + [ points ]
			xy = struct.unpack( f'<{ points * 2 }d', c[ 44 + 4 * parts:44 + 4 * parts + 16 * points ] )
			out.append( [ ( xy[ 2 * j ], xy[ 2 * j + 1 ] ) for j in range( starts[ 0 ], starts[ 1 ] ) ] )
		else: out.append( None )
		i += 8 + size
	return out


class Shore:

	def __init__( self, folder ):

		self.lots, self.about, self.to = [], [], Transformer.from_crs( 4326, 26910, always_xy = True )
		path = f'{ folder }/shore/BldBuilding'
		if not os.path.exists( path + '.dbf' ): return
		for row, ring in zip( rows( path + '.dbf' ), rings( path + '.shp' ) ):
			if not ring or len( ring ) < 4: continue
			p = Polygon( ring )
			self.lots.append( p if p.is_valid else p.buffer( 0 ) )
			year, floors = int( row[ 'AM_DATE' ] or 0 ), int( row[ 'NUMSTORIES' ] or 0 )
			self.about.append( ( year if 1880 < year < 2030 else None, row[ 'BLDGTYPE' ], row[ 'BLDGSUBTYP' ], floors, row[ 'BLDG_NAME' ] ) )
		self.tree = shapely.STRtree( self.lots )

	def at( self, lon, lat ):

		"""( year, type, its kind, floors, name ) of the District's building at a spot, or None."""

		if not self.lots: return None
		p = Point( *self.to.transform( lon, lat ) )
		near = [ i for i in self.tree.query( p.buffer( 3 ) ) if self.lots[ i ].distance( p ) < 3 ]
		return self.about[ min( near, key = lambda i: self.lots[ i ].distance( p ) ) ] if near else None


def on_shore( lat, lon ): return lat > 49.2965 and ( lat > 49.318 if lon < -123.1345 else lat > 49.302 or lon > -123.02 ) and lon > -123.30 and lon < -122.93


MAPPED = { 'retail': 'plain-shops', 'commercial': 'plain-shops', 'industrial': 'works', 'warehouse': 'works', 'apartments': 'walk-up', 'terrace': 'shore-rows', 'school': 'modern-office', 'civic': 'modern-office', 'office': 'modern-office', 'library': 'modern-office', 'hospital': 'modern-office', 'fire_station': 'modern-office', 'university': 'modern-office', 'church': None, 'parking': None, 'roof': None, 'garage': None, 'garages': None, 'shed': None, 'carport': None }


def shopping( lat, lon ):

	x, y = lambda a: a * 72500, lambda a: a * 111195
	return any( LineString( [ ( x( line[ i + 1 ] ), y( line[ i ] ) ) for i in range( 0, len( line ), 2 ) ] ).distance( Point( x( lon ), y( lat ) ) ) < wide for wide, *line in SHOPS )


def kind_of( known, area, h, roof, flat, lat, lon, mapped = None ):

	"""One of facts.py's KINDS for a building of the North Shore's. `roof`: [ which, eaves, rise ] where the lidar fits one; `flat`: it says there's none."""

	tall = h or 0
	if area < 45 or tall and tall < 2.2 or area < 80 and tall < 4.6: return None
	year, what, sub, floors, _ = known or ( None, '', '', 0, '' )
	# (A tower of no known year: its neighbourhood's, in hoods.mjs.)
	if tall >= 27 or floors >= 9: return None if not year else 'slab-tower' if year < 1984 else 'green-tower' if year < 2011 else 'glass-tower'
	west = any( s <= lat <= n and w <= lon <= e for s, w, n, e in WEST )
	city = any( s <= lat <= n and w <= lon <= e for s, w, n, e in CITY )
	# (What the open map calls it, where the District says nothing.)
	if not known and mapped in MAPPED: return MAPPED[ mapped ] if mapped != 'apartments' or tall < 15 else None
	if what == 'SINGLE FAMILY' or sub == 'DUPLEX' or not known and area < 420 and tall < 11.5 and not shopping( lat, lon ):
		if year: return 'old-house' if year < 1941 else 'shore-bungalow' if year < 1962 else 'shore-cedar' if year < 1986 else 'shore-big' if year < 2009 else 'shore-modern'
		if known or area < 60: return 'shore-bungalow'
		# (No year: a big footprint under a steep or a flat roof is a newer house; a small low one an old one.)
		rise = roof[ 2 ] if roof else 0
		if area > 215: return 'shore-modern' if flat else 'shore-big'
		if tall and tall < 5.6: return 'shore-bungalow'
		if city and area < 130 and rise > 2.4: return 'old-house'
		return 'shore-cedar' if west or area > 125 else 'shore-bungalow'
	if not known: return 'plain-shops' if shopping( lat, lon ) and tall < 9.5 else None
	if sub in ( 'TOWNHOUSE', 'TRIPLEX', 'FOURPLEX' ): return 'shore-rows' if not year or year < 2000 else 'new-lowrise'
	if sub == 'LOW RISE APARTMENT' or what == 'MULTI FAMILY': return 'walk-up' if not year or year < 1981 else 'wood-condo' if year < 2005 else 'new-lowrise'
	if what == 'MIXED USE': return 'shops-and-homes' if not year or year < 2006 else 'new-lowrise'
	if what == 'COMMERCIAL BUILDING': return 'plain-shops' if not year or year < 2000 else 'new-lowrise'
	if what in ( 'INDUSTRIAL BUILDING', 'UTILITY BUILDING', 'TRANSPORT BUILDING', 'OPERATIONS CENTRE' ): return 'works'
	if what in ( 'SCHOOL', 'COMMUNITY CENTRE', 'RECREATION FACILITY', 'LIBRARY', 'FIRE' ): return 'modern-office'
	return None
