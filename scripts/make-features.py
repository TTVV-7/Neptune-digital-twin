"""City Drive's small mapped features, and courtyards for the bare ground between big buildings,
for src/drive-app/city/features.js to draw.

    pip install osmium shapely numpy pillow scipy
    python scripts/make-features.py vancouver.osm.pbf --city drive/public/cities/vancouver.json \
        --out drive/public/cities/vancouver.features.json

Lengths in tenths of a metre (east, north of the city's origin) unless said:
- plazas: the mapped squares and pedestrian areas, as rings;
- courts: made-up courtyards [ east, north, radius (m) ] in open ground among big buildings that
  the map says nothing of (no road, walk, car park, garden, pitch, yard or works within their radius);
- fountains [ east, north, radius (m) ]; pools: swimming pools as rings;
- fuel: gas stations' canopies [ east, north, heading x100 (of the long side), half length, half
  width (m), 1 as mapped / 2 a clear spot found on the lot / 0 only a point is known ];
- rv: RV parks [ ring, pitches ( east, north, heading x100 the RV points, ... ) ];
- greens, tees, bunkers, fairways: golf, as rings; pins: [ east, north ];
- poles: power and utility poles [ east, north ];
- barriers: [ line, kind ] with kind 0 a fence, 1 a wall, 2 a hedge; steps: [ line, width (m) ];
- rows: rows of trees, as lines;
- points: bollard, artwork, flagpole, postbox, bikes (bike racks), bin, bikeshare, memorial,
  billboard, each a flat list of east, north.
"""
import argparse, json, math
import numpy as np
import osmium
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely import wkb as wkblib
from shapely.geometry import LineString, Point, Polygon, box
from shapely.strtree import STRtree
from shapely.ops import transform

R = 6371008.8  # as make-city.py
CELL = 2  # the courtyard search's grid, m
POINTS = {
	( 'barrier', 'bollard' ): 'bollard', ( 'tourism', 'artwork' ): 'artwork', ( 'man_made', 'flagpole' ): 'flagpole',
	( 'amenity', 'post_box' ): 'postbox', ( 'amenity', 'bicycle_parking' ): 'bikes', ( 'amenity', 'waste_basket' ): 'bin',
	( 'amenity', 'bicycle_rental' ): 'bikeshare', ( 'historic', 'memorial' ): 'memorial', ( 'advertising', 'billboard' ): 'billboard',
}


def main():
	parser = argparse.ArgumentParser()
	parser.add_argument( 'pbf' )
	parser.add_argument( '--city', required = True )
	parser.add_argument( '--out', required = True )
	args = parser.parse_args()
	city = json.load( open( args.city ) )
	lat0, lon0 = city[ 'origin' ]
	half_w, half_h = city[ 'size' ][ 0 ] / 2, city[ 'size' ][ 1 ] / 2
	cos0 = math.cos( math.radians( lat0 ) )
	frame = box( - half_w, - half_h, half_w, half_h )
	project = lambda lon, lat, z = None: ( math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R )
	factory = osmium.geom.WKBFactory()
	out = { 'plazas': [], 'courts': [], 'fountains': [], 'pools': [], 'fuel': [], 'rv': [], 'greens': [], 'tees': [], 'bunkers': [], 'fairways': [], 'pins': [], 'poles': [], 'barriers': [], 'steps': [], 'rows': [], 'points': { name: [] for name in POINTS.values() } }
	ring = lambda poly: [ round( v * 10 ) for xy in list( poly.exterior.coords )[ : -1 ] for v in xy ]
	# What a courtyard mustn't sit on, beyond the city file's own roads and buildings.
	taken = []
	roofs, stations, camps = [], [], []
	inside = lambda x, y: abs( x ) < half_w - 5 and abs( y ) < half_h - 5

	def polygons( area ):
		try:
			shape = transform( project, wkblib.loads( factory.create_multipolygon( area ), hex = True ) )
		except Exception:
			return []
		shape = shape.intersection( frame )
		parts = getattr( shape, 'geoms', [ shape ] )
		return [ p for p in parts if isinstance( p, Polygon ) and p.area > 4 ]

	def line_of( w ):
		try:
			line = LineString( [ project( n.lon, n.lat ) for n in w.nodes ] ).intersection( frame )
		except Exception:
			return None
		return line if isinstance( line, LineString ) and not line.is_empty and line.length > 1.5 else None

	flat = lambda line, tolerance = 0.3: [ round( v * 10 ) for xy in line.simplify( tolerance ).coords for v in xy ]

	class Handler( osmium.SimpleHandler ):
		def area( self, a ):
			t = a.tags
			building = t.get( 'building' ) not in ( None, 'no' )
			golf = t.get( 'golf' )
			square = ( t.get( 'highway' ) in ( 'pedestrian', 'footway' ) or t.get( 'place' ) == 'square' ) and not building
			pool = t.get( 'leisure' ) == 'swimming_pool' and t.get( 'location' ) not in ( 'indoor', 'roof' ) and t.get( 'indoor' ) != 'yes' and not building
			fountain = t.get( 'amenity' ) == 'fountain'
			fuel = t.get( 'amenity' ) == 'fuel'
			# A roof over nothing (the city draws none): a gas station's canopy, where one's by.
			if t.get( 'building' ) == 'roof' or t.get( 'man_made' ) == 'canopy':
				roofs.extend( p for p in polygons( a ) if 25 < p.area < 1200 )
			if t.get( 'tourism' ) == 'caravan_site' or t.get( 'residential' ) == 'trailer_park':
				camps.extend( p for p in polygons( a ) if p.area > 600 )
			# Ground that's spoken for: no courtyard there.
			spoken = t.get( 'landuse' ) in ( 'industrial', 'port', 'railway', 'harbour', 'construction', 'cemetery', 'residential_yard', 'military', 'brownfield' ) or t.get( 'amenity' ) in ( 'parking', 'school', 'kindergarten', 'fuel' ) or t.get( 'leisure' ) in ( 'pitch', 'park', 'garden', 'playground', 'golf_course', 'swimming_pool', 'marina', 'track', 'sports_centre' ) or t.get( 'natural' ) in ( 'water', 'wood', 'scrub', 'beach', 'sand' ) or t.get( 'power' ) in ( 'substation', 'plant' ) or t.get( 'man_made' ) in ( 'pier', 'works', 'wastewater_plant' ) or 'aeroway' in t or square or golf
			if not ( golf or square or pool or fountain or fuel or spoken ): return
			for poly in polygons( a ):
				if spoken: taken.append( poly )
				if square and 40 < poly.area < 60000: out[ 'plazas' ].append( ring( poly.simplify( 0.4 ) ) )
				if pool and 12 < poly.area < 3000: out[ 'pools' ].append( ring( poly.simplify( 0.3 ) ) )
				if fountain and poly.area < 2500:
					c = poly.centroid
					out[ 'fountains' ].append( [ round( c.x * 10 ), round( c.y * 10 ), round( min( 9, max( 1.2, math.sqrt( poly.area / math.pi ) ) ), 1 ) ] )
				if fuel and poly.area > 60: stations.append( poly )
				if golf in ( 'green', 'tee', 'bunker', 'fairway' ) and poly.area > 8:
					out[ { 'green': 'greens', 'tee': 'tees', 'bunker': 'bunkers', 'fairway': 'fairways' }[ golf ] ].append( ring( poly.simplify( 0.5 if golf != 'fairway' else 1.5 ) ) )

		def node( self, n ):
			t = n.tags
			if not len( t ): return
			x, y = project( n.location.lon, n.location.lat )
			if not inside( x, y ): return
			at = [ round( x * 10 ), round( y * 10 ) ]
			if t.get( 'power' ) == 'pole' or t.get( 'man_made' ) == 'utility_pole': out[ 'poles' ].append( at )
			elif t.get( 'golf' ) == 'pin': out[ 'pins' ].append( at )
			elif t.get( 'amenity' ) == 'fountain': out[ 'fountains' ].append( at + [ 2.2 ] )
			elif t.get( 'amenity' ) == 'fuel': stations.append( Point( x, y ) )
			else:
				for ( key, value ), name in POINTS.items():
					if t.get( key ) == value and t.get( 'location' ) not in ( 'indoor', 'underground' ) and t.get( 'indoor' ) != 'yes':
						out[ 'points' ][ name ] += at
						break

		def way( self, w ):
			t = w.tags
			barrier = { 'fence': 0, 'wall': 1, 'retaining_wall': 1, 'city_wall': 1, 'hedge': 2 }.get( t.get( 'barrier' ) )
			steps = t.get( 'highway' ) == 'steps' and t.get( 'indoor' ) != 'yes' and t.get( 'tunnel' ) in ( None, 'no' ) and t.get( 'level' ) is None and t.get( 'layer', '0' ) == '0'
			row = t.get( 'natural' ) == 'tree_row'
			if barrier is None and not steps and not row: return
			line = line_of( w )
			if line is None: return
			if steps:
				try: width = float( t.get( 'width', '' ).split()[ 0 ] )
				except ( ValueError, IndexError ): width = 2
				out[ 'steps' ].append( [ flat( line, 0.2 ), round( min( 8, max( 1.2, width ) ), 1 ) ] )
			elif row: out[ 'rows' ].append( flat( line, 0.5 ) )
			elif line.length > 3: out[ 'barriers' ].append( [ flat( line, 0.4 ), barrier ] )

	Handler().apply_file( args.pbf, locations = True )

	# Courtyards. A picture of the frame, a point every 2 m: what's taken, then how far each free
	# point is from anything taken; a courtyard goes where that's furthest, among big buildings.
	columns, rows = int( city[ 'size' ][ 0 ] / CELL ), int( city[ 'size' ][ 1 ] / CELL )
	px = lambda x, y: ( ( x + half_w ) / CELL, ( half_h - y ) / CELL )
	mask = Image.new( '1', ( columns, rows ), 0 )
	big = Image.new( '1', ( columns, rows ), 0 )
	draw, draw_big = ImageDraw.Draw( mask ), ImageDraw.Draw( big )
	pairs = lambda flat: [ ( flat[ i ] / 10, flat[ i + 1 ] / 10 ) for i in range( 0, len( flat ) - 1, 2 ) ]
	buildings = list( city[ 'buildings' ] )
	for more in ( '.infill.json', '.more.json' ):
		try: buildings += json.load( open( args.city.replace( '.json', more ) ) )
		except OSError: pass

	# Gas stations and RV parks: laid out here, where what's built and what's road is all known.
	walls = [ Polygon( pairs( b[ 0 ] ) ).buffer( 0 ) for b in buildings if len( b[ 0 ] ) >= 6 ]
	wall_tree = STRtree( walls )
	lanes = [ ( LineString( pairs( r[ 0 ] ) ), r[ 1 ], r[ 2 ] ) for r in city[ 'roads' ] if len( r[ 0 ] ) >= 4 ]
	lane_tree = STRtree( [ l[ 0 ] for l in lanes ] )

	def free( shape, margin = 1.5, road_margin = 1.0 ):
		for i in wall_tree.query( shape, predicate = 'intersects' ): shape = shape.difference( walls[ i ].buffer( margin ) )
		for i in lane_tree.query( shape.buffer( 12 ), predicate = 'intersects' ):
			line, width, kind = lanes[ i ]
			shape = shape.difference( line.buffer( ( width if kind != 'path' else 1.5 ) / 2 + road_margin ) )
		return shape

	def oblong( poly ):
		xs = list( poly.minimum_rotated_rectangle.exterior.coords )
		e0 = ( xs[ 1 ][ 0 ] - xs[ 0 ][ 0 ], xs[ 1 ][ 1 ] - xs[ 0 ][ 1 ] ); e1 = ( xs[ 2 ][ 0 ] - xs[ 1 ][ 0 ], xs[ 2 ][ 1 ] - xs[ 1 ][ 1 ] )
		l0, l1 = math.hypot( *e0 ), math.hypot( *e1 )
		long_, half_l, half_s = ( e0, l0 / 2, l1 / 2 ) if l0 >= l1 else ( e1, l1 / 2, l0 / 2 )
		return math.atan2( long_[ 0 ], long_[ 1 ] ), half_l, half_s

	def biggest( shape ):
		parts = [ p for p in getattr( shape, 'geoms', [ shape ] ) if isinstance( p, Polygon ) and not p.is_empty ]
		return max( parts, key = lambda p: p.area ) if parts else None

	lots = [ s for s in stations if isinstance( s, Polygon ) ]
	stations = lots + [ s for s in stations if isinstance( s, Point ) and not any( lot.distance( s ) < 45 for lot in lots ) ]
	used = []
	for station in stations:
		reach = station if isinstance( station, Polygon ) else station.buffer( 40 )
		over = [ r for r in roofs if r.intersects( reach ) and not any( r is u for u in used ) ]
		if over:
			# Its canopy as mapped.
			roof = max( over, key = lambda r: r.area )
			used.append( roof )
			heading, half_l, half_s = oblong( roof )
			c = roof.minimum_rotated_rectangle.centroid
			out[ 'fuel' ].append( [ round( c.x * 10 ), round( c.y * 10 ), round( heading * 100 ), round( half_l, 1 ), round( half_s, 1 ), 1 ] )
			continue
		# None mapped: the biggest clear piece of its lot (or of the ground round its point).
		room = biggest( free( reach, 2.5, 2.5 ).buffer( - 4 ) )
		if room is None or room.area < 30:
			if isinstance( station, Point ): out[ 'fuel' ].append( [ round( station.x * 10 ), round( station.y * 10 ), 0, 0, 0, 0 ] )
			continue
		heading, half_l, half_s = oblong( room )
		c = room.minimum_rotated_rectangle.centroid
		if not room.contains( c ): c = room.representative_point()
		out[ 'fuel' ].append( [ round( c.x * 10 ), round( c.y * 10 ), round( heading * 100 ), round( min( 10, half_l + 2 ), 1 ), round( min( 5, half_s + 2 ), 1 ), 2 ] )

	# RV parks: pitches along the park's own lanes, both sides, each [ east, north, heading x100 ]
	# (the heading the RV points: toward its lane).
	for camp in camps:
		ground = free( camp, 1.0, 0.8 )
		pitches, shapes = [], []
		for i in lane_tree.query( camp, predicate = 'intersects' ):
			line, width, kind = lanes[ i ]
			if kind == 'path': continue
			d = 5
			while d < line.length - 4:
				p, q = line.interpolate( d - 1 ), line.interpolate( d + 1 )
				tx, ty = q.x - p.x, q.y - p.y
				norm = math.hypot( tx, ty ) or 1
				tx, ty = tx / norm, ty / norm
				mid = line.interpolate( d )
				for side in ( 1, - 1 ):
					nx, ny = - ty * side, tx * side
					back = width / 2 + 1.2 + 5
					cx, cy = mid.x + nx * back, mid.y + ny * back
					pitch = Polygon( [ ( cx + tx * a * 2.6 + nx * b * 5, cy + ty * a * 2.6 + ny * b * 5 ) for a, b in ( ( - 1, - 1 ), ( 1, - 1 ), ( 1, 1 ), ( - 1, 1 ) ) ] )
					if not ground.contains( pitch ) or any( pitch.intersects( other ) for other in shapes ): continue
					shapes.append( pitch )
					pitches += [ round( cx * 10 ), round( cy * 10 ), round( math.atan2( - nx, - ny ) * 100 ) ]
				d += 6.4
		out[ 'rv' ].append( [ ring( camp.simplify( 0.5 ) ), pitches ] )
	for b in buildings:
		points = pairs( b[ 0 ] )
		if len( points ) < 3: continue
		poly = Polygon( points )
		small = poly.area < 260 or ( b[ 2 ] - b[ 1 ] ) < 80
		# (A house keeps its yard: 9 m round it.)
		shape = poly.buffer( 9 if small else 0.5 )
		if shape.is_empty or not isinstance( shape, Polygon ): continue
		draw.polygon( [ px( x, y ) for x, y in shape.exterior.coords ], fill = 1 )
		if not small: draw_big.polygon( [ px( x, y ) for x, y in points ], fill = 1 )
	for road in city[ 'roads' ]:
		points = pairs( road[ 0 ] )
		if len( points ) < 2: continue
		width = road[ 1 ] + ( 1.5 if road[ 2 ] == 'path' else 7 )
		draw.line( [ px( x, y ) for x, y in points ], fill = 1, width = max( 1, round( width / CELL ) ) )
	try:
		for flat_, width, _ in json.load( open( args.city.replace( '.json', '.passages.json' ) ) ):
			draw.line( [ px( x, y ) for x, y in pairs( flat_ ) ], fill = 1, width = max( 1, round( ( width + 3 ) / CELL ) ) )
	except OSError: pass
	for poly in taken:
		draw.polygon( [ px( x, y ) for x, y in poly.buffer( 1 ).exterior.coords ], fill = 1 )
	try:
		extras = json.load( open( args.city.replace( '.json', '.extras.json' ) ) )
		for key in ( 'lots', 'piers', 'gardens', 'sites' ):
			for r in extras.get( key, [] ): draw.polygon( [ px( x, y ) for x, y in pairs( r ) ], fill = 1 )
		for r, _ in extras.get( 'industrial', [] ): draw.polygon( [ px( x, y ) for x, y in pairs( r ) ], fill = 1 )
		for r in extras.get( 'rails', [] ): draw.line( [ px( x, y ) for x, y in pairs( r ) ], fill = 1, width = 4 )
		for x, y, *_ in extras.get( 'entrances', [] ): draw.ellipse( [ px( x / 10 - 7, y / 10 + 7 ), px( x / 10 + 7, y / 10 - 7 ) ], fill = 1 )
	except OSError: pass
	blocked = np.array( mask, dtype = bool )
	# The ground's own kinds (sea, green, sand, lake: not land), from its 10 m grid.
	g = city[ 'ground' ]
	n = g[ 'columns' ] * g[ 'rows' ]
	raw = np.fromfile( args.city.rsplit( '/', 1 )[ 0 ] + '/' + g[ 'file' ], dtype = np.uint8 )
	kinds = raw[ n * 2 : n * 3 ].reshape( g[ 'rows' ], g[ 'columns' ] )
	heights = raw[ : n * 2 ].view( '<i2' ).reshape( g[ 'rows' ], g[ 'columns' ] ) / 10
	ys, xs = np.mgrid[ 0 : rows, 0 : columns ]
	east, north = xs * CELL - half_w, half_h - ys * CELL
	gc = np.clip( np.round( ( east - g[ 'west' ] ) / g[ 'spacing' ] ).astype( int ), 0, g[ 'columns' ] - 1 )
	gr = np.clip( np.round( ( g[ 'north' ] - north ) / g[ 'spacing' ] ).astype( int ), 0, g[ 'rows' ] - 1 )
	blocked |= kinds[ gr, gc ] != g[ 'kinds' ].index( 'land' )
	# (Level ground only: a courtyard on a slope would need walls.)
	gy, gx = np.gradient( heights, g[ 'spacing' ] )
	blocked |= np.hypot( gx, gy )[ gr, gc ] > 0.07
	blocked[ 0, : ] = blocked[ - 1, : ] = blocked[ :, 0 ] = blocked[ :, - 1 ] = True
	clear = ndimage.distance_transform_edt( ~ blocked ) * CELL
	# Among big buildings: a fifth of the ground within 50 m under them.
	among = ndimage.uniform_filter( np.array( big, dtype = np.float32 ), size = round( 100 / CELL ) ) > 0.2
	peaks = ( clear == ndimage.maximum_filter( clear, size = 9 ) ) & ( clear >= 6.5 ) & ( clear <= 30 ) & among
	spots = sorted( ( ( float( clear[ r, c ] ), int( r ), int( c ) ) for r, c in zip( *np.nonzero( peaks ) ) ), reverse = True )
	kept = []
	for d, r, c in spots:
		x, y = c * CELL - half_w, half_h - r * CELL
		radius = min( 13, d - 1.5 )
		if any( math.hypot( x - kx, y - ky ) < radius + kr + 8 for kx, ky, kr in kept ): continue
		kept.append( ( x, y, radius ) )
	out[ 'courts' ] = [ [ round( x * 10 ), round( y * 10 ), round( radius, 1 ) ] for x, y, radius in kept ]

	json.dump( out, open( args.out, 'w' ), separators = ( ',', ':' ) )
	print( { k: ( len( v ) if isinstance( v, list ) else { name: len( p ) // 2 for name, p in v.items() } ) for k, v in out.items() }, '->', args.out )


if __name__ == '__main__':
	main()
