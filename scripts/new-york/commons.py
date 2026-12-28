#!/usr/bin/env python3
"""
Finds photos on Wikimedia Commons and fetches them slowly, one at a time, as its robot rules ask:

  python3 -I scripts/new-york/commons.py search "Chrysler Building" [20]      titles, sizes and licences
  python3 -I scripts/new-york/commons.py near 40.7516,-73.9755 [100]          those taken within so many metres
  python3 -I scripts/new-york/commons.py fetch list.txt <folder>              a line each: title|width|subfolder

Widths Commons keeps ready: 330, 500, 960, 1280, 1920, 3840. Only those are asked for, so nothing is made just for us.
A refusal (429) is waited out as long as it says and more; a photo refused twice goes to the back of the list,
and six refusals running stop it: leave it a good while then. Never two of these at once, from any thread
of work: the limit is for all of us together. GAP=30 (seconds between photos, 12 by default) goes slower.
The photos are only looked at and measured (photos.py); none goes into the game. Their licences are in <folder>/sources.jsonl.
"""
import fcntl, hashlib, html, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

HOME = os.environ.get( 'CITY_PHOTOS', os.path.expanduser( '~/.cache/city-photos' ) )
# (Its rules ask for a way to reach whoever runs this. The game's address, and nothing about anybody.)
AGENT = 'CityPhotoReference/1.0 (https://worlddrive.app) python-urllib/3'
STEPS = [ 3840, 1920, 1280, 960, 500, 330 ]
GAP = float( os.environ.get( 'GAP', 12 ) )


def say( *what ):

	line = time.strftime( '%H:%M:%S ' ) + ' '.join( str( w )[ :120 ] for w in what )
	print( line, flush = True )
	open( os.path.join( HOME, 'log.txt' ), 'a' ).write( line + '\n' )


def get( url, tries, gap ):

	"""One request at a time, never before the time the last refusal asked for; answers are kept."""
	os.makedirs( os.path.join( HOME, 'kept' ), exist_ok = True )
	kept = os.path.join( HOME, 'kept', hashlib.sha1( url.encode() ).hexdigest() )
	if os.path.exists( kept ):
		return open( kept, 'rb' ).read()
	host = urllib.parse.urlparse( url ).netloc
	until = os.path.join( HOME, 'until-' + host )
	with open( os.path.join( HOME, 'lock-' + host ), 'w' ) as lock:
		fcntl.flock( lock, fcntl.LOCK_EX )
		for i in range( tries ):
			if os.path.exists( until ):
				time.sleep( max( 0, float( open( until ).read() ) - time.time() ) )
			try:
				body = urllib.request.urlopen( urllib.request.Request( url, headers = { 'User-Agent': AGENT } ), timeout = 60 ).read()
				open( kept, 'wb' ).write( body )
				time.sleep( gap )
				return body
			except urllib.error.HTTPError as e:
				if e.code not in ( 429, 503 ):
					raise
				wait = int( e.headers.get( 'retry-after' ) or 10 ) + 5 + 10 * i
				say( e.code, 'waiting', wait, 's' )
				open( until, 'w' ).write( str( time.time() + wait ) )
	raise RuntimeError( 'refused' )


def ask( **q ):

	url = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode( dict( format = 'json', formatversion = 2, maxlag = 5, action = 'query', prop = 'imageinfo|coordinates', iiprop = 'url|size|mime|extmetadata', iiextmetadatafilter = 'LicenseShortName|Artist|DateTimeOriginal|ImageDescription', **q ) )
	answer = json.loads( get( url, 6, 1.5 ) )
	if 'error' in answer:
		os.remove( os.path.join( HOME, 'kept', hashlib.sha1( url.encode() ).hexdigest() ) )
		raise RuntimeError( answer[ 'error' ].get( 'info' ) )
	found = []
	for p in answer.get( 'query', {} ).get( 'pages', [] ):
		i = ( p.get( 'imageinfo' ) or [ {} ] )[ 0 ]
		if not i.get( 'mime', '' ).startswith( 'image/' ):
			continue
		known = lambda k: re.sub( '<[^>]+>', '', html.unescape( ( i.get( 'extmetadata' ) or {} ).get( k, {} ).get( 'value', '' ) ) ).strip()
		found.append( dict( title = p[ 'title' ].removeprefix( 'File:' ), size = [ i[ 'width' ], i[ 'height' ] ], licence = known( 'LicenseShortName' ), author = known( 'Artist' )[ :80 ], date = known( 'DateTimeOriginal' )[ :20 ], about = known( 'ImageDescription' )[ :160 ].replace( '\n', ' ' ) ) )
	return found


def fetch( title, width, folder ):

	"""A photo by its title alone: where Commons keeps it follows from the title's MD5."""
	name = title.replace( ' ', '_' )
	h, q = hashlib.md5( name.encode() ).hexdigest(), urllib.parse.quote( name, safe = "()!*',;:@$" )
	file = re.sub( r'[^A-Za-z0-9]+', '-', re.sub( r'\.\w+$', '', title ) ).strip( '-' )[ :90 ] + '.jpg'
	if os.path.exists( os.path.join( folder, file ) ):
		return file
	os.makedirs( folder, exist_ok = True )
	for w in [ s for s in STEPS if s <= width ]:
		try:
			body = get( f'https://upload.wikimedia.org/wikipedia/commons/thumb/{ h[ 0 ] }/{ h[ :2 ] }/{ q }/{ w }px-{ q }', 2, GAP )
		except urllib.error.HTTPError as e:
			if e.code in ( 400, 404 ):  # (The photo itself is smaller than that.)
				continue
			raise
		open( os.path.join( folder, file ), 'wb' ).write( body )
		open( os.path.join( folder, 'sources.jsonl' ), 'a' ).write( json.dumps( dict( file = file, title = title, width = w, page = 'https://commons.wikimedia.org/wiki/File:' + q ) ) + '\n' )
		return file
	return None


def fetch_all( lines, folder ):

	todo, refused = [ l.strip() for l in lines if l.count( '|' ) == 2 ], 0
	while todo:
		line = todo.pop( 0 )
		title, width, sub = line.split( '|' )
		if not re.fullmatch( r'[a-z0-9-]+', sub ):
			say( 'no such subfolder', sub )
			continue
		try:
			say( len( todo ), 'left', fetch( title.replace( 'File:', '' ).strip(), int( width ), os.path.join( folder, sub ) ) or 'not there', title )
			refused = 0
		except RuntimeError:
			todo.append( line )
			refused += 1
			if refused >= 6:
				say( 'stopped: refused six photos running. Leave it a good while.' )
				return
		except Exception as e:
			say( 'no', title, e )


if __name__ == '__main__':

	os.makedirs( HOME, exist_ok = True )
	what, *more = sys.argv[ 1: ]
	if what == 'fetch':
		fetch_all( open( more[ 0 ] ).read().splitlines(), more[ 1 ] )
	else:
		# (A category's own photos: that list isn't the search, which is often shut when Commons is busy.)
		given = dict( generator = 'categorymembers', gcmtitle = 'Category:' + more[ 0 ], gcmtype = 'file', gcmlimit = 40 ) if what == 'category' else dict( generator = 'search', gsrsearch = more[ 0 ] + ' filetype:bitmap', gsrnamespace = 6, gsrlimit = more[ 1 ] if len( more ) > 1 else 20 ) if what == 'search' else dict( generator = 'geosearch', ggscoord = more[ 0 ].replace( ',', '|' ), ggsradius = more[ 1 ] if len( more ) > 1 else 100, ggslimit = 50, ggsnamespace = 6 )
		for p in ask( **given ):
			print( p[ 'title' ], '|', *p[ 'size' ], '|', p[ 'licence' ], '|', p[ 'date' ], '|', p[ 'about' ][ :90 ] )
