"""Every street in the world with a bike lane or a bus lane of its own, as OpenStreetMap has it, for City Drive.

    pip install osmium numpy
    python scripts/world-lanes/make.py ways <work folder>     (31 GB read, some 12 minutes)
    python scripts/world-lanes/make.py nodes <work folder>    (65 GB read: where they are)
    python scripts/world-lanes/make.py pack <work folder>     (a minute; the only one to run again after a change to rules.py)

Overture's map, which City Drive's streets come from, says nothing of either, but it does say which of OpenStreetMap's ways
each street is. So this keeps the numbers of the ways that have them, by where they are, and place.js looks its streets up
(lane-records.js). It reads the planet file OpenStreetMap keeps on Amazon's open data (osm-pds), a part at a time, never all of
it on the disk. Out: drive/public/cities/lanes/<z>-<x>-<y>.bin, a map tile each, as small a one as keeps a file under some
40 KB, and src/drive-app/city/looks/lanes-index.js, which ones there are.

A file: for each way, in the order of their numbers, how much its number is over the one before (a varint), then the two bytes
of rules.py.
"""
import glob, json, math, os, re, struct, sys, time, urllib.request
from multiprocessing import Pool

sys.path.insert( 0, os.path.dirname( os.path.abspath( __file__ ) ) )
from rules import lanes_of

PLANET = 'https://osm-pds.s3.amazonaws.com/planet-latest.osm.pbf'
PART = 128 * 1024 * 1024
MARK = b'\n\x07OSMData'
REPO = os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), '..', '..' )
MOST, DEEPEST = 9000, 13		# ways to a file, and the smallest tile
STREETS = { 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'busway' }
KEYS = [ p + s for p in ( 'cycleway', 'busway' ) for s in ( '', ':left', ':right', ':both' ) ] + [ p + s for p in ( 'lanes:bus', 'lanes:psv', 'bus:lanes', 'psv:lanes' ) for s in ( '', ':forward', ':backward' ) ]
KEEP = re.compile( r'^(cycleway.*|busway.*|lanes.*|bus:lanes.*|psv:lanes.*|oneway.*|highway|junction|parking:(left|right|both).*|parking:lane.*)$' )
WORK = sys.argv[ 2 ] if len( sys.argv ) > 2 else None


def get( a, b ):
	for k in range( 8 ):
		try:
			d = urllib.request.urlopen( urllib.request.Request( PLANET, headers={ 'Range': f'bytes={ a }-{ b - 1 }' } ), timeout=120 ).read()
			if len( d ) == b - a: return d
		except OSError: pass
		time.sleep( 2 * k + 1 )
	raise RuntimeError( f'the planet file did not come, at { a }' )


def varint( b, i ):
	r = s = 0
	while True:
		c = b[ i ]; i += 1; r |= ( c & 127 ) << s; s += 7
		if c < 128: return r, i


def size():
	with urllib.request.urlopen( urllib.request.Request( PLANET, method='HEAD' ) ) as r: return int( r.headers[ 'Content-Length' ] )


def kind( at ):
	"""What the first block from `at` on holds: 2 nodes, 3 ways, 4 relations."""
	import zlib
	d = get( at, at + 40_000_000 ); k = d.find( MARK ); h = struct.unpack( '>I', d[ k - 4:k ] )[ 0 ]
	i = k + h
	while True:
		t, i = varint( d, i )
		if t & 7 == 0: _, i = varint( d, i ); continue
		n, i = varint( d, i )
		if t >> 3 == 3: p = zlib.decompressobj().decompress( d[ i:i + n ], 4_000_000 ); break
		i += n
	i = 0
	while True:
		t, i = varint( p, i )
		if t & 7 == 0: _, i = varint( p, i ); continue
		n, i = varint( p, i )
		if t >> 3 == 2: return p[ i ] >> 3
		i += n


def bounds():
	"""Where the ways start, and the relations."""
	whole = size(); out = []
	for want in ( 3, 4 ):
		lo, hi = 0, whole - 50_000_000
		while hi - lo > 60_000_000:
			mid = ( lo + hi ) // 2
			if kind( mid ) < want: lo = mid
			else: hi = mid
		out.append( ( lo, hi ) )
	return out[ 0 ][ 0 ], out[ 0 ][ 1 ], out[ 1 ][ 1 ]


def part( a, end ):
	"""The blocks that start in a part of the planet, as a file of their own."""
	head = get( 0, 187 ); d = get( a, min( a + PART + 8_000_000, end + 8_000_000 ) ); k = i = d.find( MARK ) - 4
	while i < min( PART, end - a ):
		h = struct.unpack( '>I', d[ i:i + 4 ] )[ 0 ]
		if d[ i + 4:i + 13 ] != MARK: raise RuntimeError( 'lost its place' )
		n, _ = varint( d, d.index( b'\x18', i + 13 ) + 1 ); i += 4 + h + n
		if i > len( d ): d += get( a + len( d ), a + i + 1000 )
	path = f'{ WORK }/{ a }.osm.pbf'
	with open( path, 'wb' ) as o: o.write( head ); o.write( d[ k:i ] )
	return path


def ways( job ):
	import osmium, osmium.filter
	a, end = job; out = f'{ WORK }/ways/{ a }.tsv'
	if os.path.exists( out ): return 0
	path = part( a, end ); many = 0
	with open( out + '.t', 'w' ) as o:
		for w in osmium.FileProcessor( path, osmium.osm.WAY ).with_filter( osmium.filter.KeyFilter( *KEYS ) ):
			t = dict( w.tags ); ns = w.nodes; m = len( ns )
			if 'highway' not in t or not m: continue
			o.write( f"{ w.id }\t{ ns[ 0 ].ref }\t{ ns[ m // 2 ].ref }\t{ ns[ m - 1 ].ref }\t{ json.dumps( { k: v for k, v in t.items() if KEEP.match( k ) }, ensure_ascii=False ) }\n" ); many += 1
	os.remove( path ); os.rename( out + '.t', out )
	return many


def wanted():
	"""The streets that have either: ( number, its three nodes, tags )."""
	for f in sorted( glob.glob( f'{ WORK }/ways/*.tsv' ), key=lambda f: int( os.path.basename( f )[ :-4 ] ) ):
		for line in open( f ):
			i, a, b, c, tags = line.rstrip( '\n' ).split( '\t', 4 ); t = json.loads( tags )
			if t[ 'highway' ] in STREETS and lanes_of( t ): yield int( i ), ( int( a ), int( b ), int( c ) ), t


IDS = None
def nodes( job ):
	import osmium, osmium.filter
	global IDS
	a, end = job; out = f'{ WORK }/nodes/{ a }.tsv'
	if os.path.exists( out ): return 0
	if IDS is None: IDS = osmium.filter.IdFilter( [ int( v ) for v in open( f'{ WORK }/nodes.txt' ) ] )
	path = part( a, end ); many = 0
	with open( out + '.t', 'w' ) as o:
		for n in osmium.FileProcessor( path, osmium.osm.NODE ).with_filter( IDS ): o.write( f'{ n.id }\t{ n.lat }\t{ n.lon }\n' ); many += 1
	os.remove( path ); os.rename( out + '.t', out )
	return many


def all_of( job, start, end ):
	parts = [ ( a, end ) for a in range( start, end, PART ) ]; t = time.time(); total = 0
	with Pool() as pool:
		for i, many in enumerate( pool.imap_unordered( job, parts ) ): total += many; print( i + 1, 'of', len( parts ), total, f'{ time.time() - t:.0f} s', flush=True )


def sides():
	"""driving-side.js's boxes."""
	text = open( f'{ REPO }/src/drive-app/city/driving-side.js' ).read()
	boxes = lambda name: [ [ float( v.replace( ' ', '' ) ) for v in m.split( ',' ) ] for m in re.findall( r'\[([^\[\]]+)\]', re.search( rf'const { name } = \[(.*?)\n\];', text, re.S ).group( 1 ) ) ]
	left, right = boxes( 'LEFT' ), boxes( 'RIGHT' ); within = lambda b, la, lo: b[ 0 ] < la < b[ 1 ] and b[ 2 ] < lo < b[ 3 ]
	return lambda la, lo: any( within( b, la, lo ) for b in left ) and not any( within( b, la, lo ) for b in right )


def pack():
	at = {}
	for f in glob.glob( f'{ WORK }/nodes/*.tsv' ):
		for line in open( f ): i, la, lo = line.split( '\t' ); at[ int( i ) ] = ( float( la ), float( lo ) )
	left, tiles, lost = sides(), {}, 0
	def tile( la, lo ):
		la = max( -85, min( 85, la ) ); n = 2 ** DEEPEST
		return int( ( lo + 180 ) / 360 * n ) % n, int( ( 1 - math.asinh( math.tan( math.radians( la ) ) ) / math.pi ) / 2 * n )
	total = 0
	for i, three, t in wanted():
		spots = [ at[ n ] for n in three if n in at ]
		if not spots: lost += 1; continue
		said = lanes_of( t, left( *spots[ 0 ] ) )
		if said is None: continue
		total += 1
		for x, y in { tile( *s ) for s in spots }: tiles.setdefault( ( x, y ), {} )[ i ] = said
	# ( Four tiles make one, as long as that isn't too much for a file. One may lie over smaller ones, without what's in them: the
	# reader asks for a spot's at every zoom. )
	z, done = DEEPEST, {}
	while tiles:
		up = {}
		for ( x, y ), own in tiles.items(): up.setdefault( ( x >> 1, y >> 1 ), [] ).append( ( x, y, own ) )
		tiles = {}
		for key, four in up.items():
			whole = {}
			for _, _, own in four: whole.update( own )
			if len( whole ) > MOST or z <= 5:
				for x, y, own in four: done[ ( z, x, y ) ] = own
			else: tiles[ key ] = whole
		z -= 1
	out = f'{ REPO }/drive/public/cities/lanes'; os.makedirs( out, exist_ok=True )
	for f in glob.glob( out + '/*.bin' ): os.remove( f )
	index, most, size = {}, 0, 0
	for ( z, x, y ), own in sorted( done.items() ):
		b, last = bytearray(), 0
		for i in sorted( own ):
			d = i - last; last = i
			while d > 127: b.append( d & 127 | 128 ); d >>= 7
			b.append( d ); b.extend( own[ i ] )
		with open( f'{ out }/{ z }-{ x }-{ y }.bin', 'wb' ) as o: o.write( b )
		index.setdefault( z, {} ).setdefault( x, [] ).append( y ); most = max( most, len( b ) ); size += len( b )
	text = ',\n'.join( f"\t{ z }: '" + ' '.join( f"{ x }:{ ','.join( map( str, ys ) ) }" for x, ys in sorted( row.items() ) ) + "'" for z, row in sorted( index.items() ) )
	with open( f'{ REPO }/src/drive-app/city/looks/lanes-index.js', 'w' ) as o: o.write( '// Which files of bike and bus lanes there are, by zoom: x:y,y... (made by scripts/world-lanes/make.py).\nexport default {\n' + text + ',\n};\n' )
	print( total, 'streets,', lost, 'lost,', len( done ), 'files,', round( size / 1e6, 1 ), 'MB, the biggest', most )


if __name__ == '__main__':
	what = sys.argv[ 1 ]; os.makedirs( f'{ WORK }/{ what }', exist_ok=True )
	if what == 'ways': first, _, last = bounds(); all_of( ways, first, last )
	if what == 'nodes':
		with open( f'{ WORK }/nodes.txt', 'w' ) as o: o.write( '\n'.join( map( str, sorted( { n for _, three, _ in wanted() for n in three } ) ) ) )
		all_of( nodes, 0, bounds()[ 1 ] )
	if what == 'pack': pack()
