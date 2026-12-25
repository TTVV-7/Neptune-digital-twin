"""City Drive's walls: one bay of one floor of every building style, as pictures for a texture array
(src/drive-app/city/walls.js), one file a style so a place loads only the styles its part of the world has.

    python3 scripts/make-walls.py [style,style...]

Writes drive/public/cities/kit/walls/<style>.webp (512 px tiles) and walls-small/<style>.webp (256 px, for
phones). Side by side, the style's tiles (COLUMNS); top to bottom, for each tile of T px:
- T high: its colour, with its own shading (reveals, ledges, what's under a balcony);
- T high: how much of it is glass, in grey;
- T/2 high: which way it faces, across | up, in grey, two T/2 squares;
- T/2 high: how much takes the building's colour | its second colour (shutters, doors), the same.
(Grey, not colour channels: WebP keeps colour at half the size of brightness, and blurs it.)

Also the roofs' surfaces (walls/roofs.webp, one after another; `roofs` alone makes just those).

Nothing is rendered: a tile is drawn as rectangles at depths, seen straight on, and its shading worked
out from the depths; what it's made of (brick, stone, render, slate) comes from scripts/walls-art. The styles of scripts/blender/city-kit.py (Vancouver's) are drawn from its own code.
"""
import math
import os
import random
import sys
import types

import numpy as np
from PIL import Image

HERE = os.path.dirname( os.path.abspath( __file__ ) )
OUT = os.path.join( HERE, '..', 'drive', 'public', 'cities', 'kit' )
W, H = 3.6, 3.2
S = 1024  # px a tile is drawn at
M = 224  # px of its neighbours round it
N = S + 2 * M
PX, PZ = W / S, H / S
X, Z = np.meshgrid( ( np.arange( N ) - M + 0.5 ) * PX, H - ( np.arange( N ) - M + 0.5 ) * PZ )
XU, ZU = X % W, Z % H  # the same, wrapped into the tile: patterns made of these repeat

# city-kit.py's styles, without Blender.
for name in ( 'bpy', 'bmesh' ):
	sys.modules.setdefault( name, types.ModuleType( name ) )
import importlib.util
spec = importlib.util.spec_from_file_location( 'citykit', os.path.join( HERE, 'blender', 'city-kit.py' ) )
ck = importlib.util.module_from_spec( spec )
spec.loader.exec_module( ck )
hexc = ck.hexc


class Kind( ck.Kind ):

	def __init__( self, name, colour, rough = 0.8, glass = 0.0, tint = 0.0, night = 0.0, brick = None, noise = 0.0, pattern = None, accent = 0.0 ):

		super().__init__( name, colour, rough, glass, tint, night, brick, noise )
		self.pattern, self.accent = pattern, accent


ck.Kind = Kind


# --- painted surfaces (scripts/walls-art/): photographic, seamless, evened out here ----------------

def art( name ):

	"""A surface in linear light, its broad light and dark (which would show as repeats) mostly taken out, 1 on average."""
	a = ( np.asarray( Image.open( os.path.join( HERE, 'walls-art', f'{ name }.webp' ) ).convert( 'RGB' ), np.float32 ) / 255 ) ** 2.2
	n = a.shape[ 0 ]
	broad = np.fft.irfft2( np.fft.rfft2( a, axes = ( 0, 1 ) ) * np.exp( - ( ( np.fft.fftfreq( n )[ :, None ] ** 2 + np.fft.rfftfreq( n )[ None ] ** 2 ) * n * n / 10 ) )[ ..., None ], s = ( n, n ), axes = ( 0, 1 ) )
	a = a / np.maximum( 0.35 * a.mean( ( 0, 1 ) ) + 0.65 * broad, 1e-3 )
	return a / a.mean( ( 0, 1 ) )


def laid( a, across = 1, up = 1, hue = 1.0 ):

	"""A surface over the tile, repeated so many times each way; `hue`: how much of its colour differences are kept."""
	n = a.shape[ 0 ]
	u, v = ( XU / W * across ) % 1 * n, ( 1 - ( ZU / H * up ) % 1 ) * n
	i, j = np.floor( u ).astype( int ), np.floor( v ).astype( int )
	fu, fv = ( u - i )[ ..., None ], ( v - j )[ ..., None ]
	g = lambda p, q: a[ ( j + q ) % n, ( i + p ) % n ]
	out = ( g( 0, 0 ) * ( 1 - fu ) + g( 1, 0 ) * fu ) * ( 1 - fv ) + ( g( 0, 1 ) * ( 1 - fu ) + g( 1, 1 ) * fu ) * fv
	grey = out.mean( - 1, keepdims = True )
	return grey + ( out - grey ) * hue


# --- patterns: ( how much lighter or darker, how far out (m) ) over the tile --------------------

def cells( w, h, stagger = 0.5, joint = 0.006 ):

	"""Blocks w by h (rounded so they repeat), rows staggered: each block's own number, and its joints."""
	nx, nz = max( 1, round( W / w ) ), max( 1, round( H / h ) )
	w, h = W / nx, H / nz
	row = np.floor( ZU / h ).astype( int ) % nz
	x = XU / w + ( row % 2 ) * stagger
	col = np.floor( x ).astype( int ) % nx
	fx, fz = ( x % 1 ) * w, ZU % h
	edge = np.minimum( np.minimum( fx, w - fx ), np.minimum( fz, h - fz ) )
	open_ = np.clip( ( joint - edge ) / joint * 1.5 + 0.5, 0, 1 )
	return np.random.default_rng( nx * 100 + nz ).random( ( nz, nx ) )[ row, col ], open_, fz / h


_noise = {}


def noise( scale, seed = 0, octaves = 4 ):

	key = ( scale, seed, octaves )
	if key not in _noise:
		rng = np.random.default_rng( seed + int( scale * 100 ) )
		total, amp, sum_ = np.zeros( ( N, N ) ), 1.0, 0.0
		n = max( 1, int( round( scale ) ) )
		for _ in range( octaves ):
			grid = rng.random( ( n, n ) )
			u, v = XU / W * n, ZU / H * n
			i, j = np.floor( u ).astype( int ), np.floor( v ).astype( int )
			fu, fv = u - i, v - j
			fu, fv = fu * fu * ( 3 - 2 * fu ), fv * fv * ( 3 - 2 * fv )
			g = lambda a, b: grid[ ( j + b ) % n, ( i + a ) % n ]
			total += amp * ( ( g( 0, 0 ) * ( 1 - fu ) + g( 1, 0 ) * fu ) * ( 1 - fv ) + ( g( 0, 1 ) * ( 1 - fu ) + g( 1, 1 ) * fu ) * fv )
			sum_ += amp
			amp *= 0.55
			n *= 2
		_noise[ key ] = total / sum_
	return _noise[ key ]


_patterns = {}


def pattern( name ):

	if name not in _patterns:
		_patterns[ name ] = PATTERNS[ name ]()
	return _patterns[ name ]


def painted( name, across = 1, up = 1, hue = 1.0, strong = 1.0, relief = 0.0 ):

	# (The colours are multiplied as they're stored, not in linear light.)
	tone = np.maximum( 1 + ( laid( art( name ), across, up, hue ) - 1 ) * strong, 0.02 ) ** ( 1 / 2.2 )
	return tone / tone.mean(), ( tone.mean( - 1 ) - 1 ) * relief


def bricks():

	tone, _ = painted( 'brick', hue = 0.75, strong = 0.85 )
	n, joint, _ = cells( 0.225, 0.08, 0.5, 0.0075 )
	# (A little under full, so the mortar has room to be lighter; mortar stands back.)
	light = tone.mean( - 1 )
	return tone * 0.92, - 0.03 * np.clip( light - 1.08, 0, 0.3 )


def ashlar( w = 0.9, h = 0.4, deep = 0.012, spread = 0.12 ):

	n, joint, _ = cells( w, h, 0.5, 0.009 )
	tone, _ = painted( 'stone', strong = 0.7 )
	return ( 1 - spread * 0.5 + spread * n )[ ..., None ] * tone * ( 1 - 0.3 * joint )[ ..., None ] * 0.97, - deep * joint


def rustic():

	n, joint, _ = cells( 1.2, 0.4, 0.5, 0.03 )
	return ( ( 0.95 + 0.1 * n ) * ( 1 - 0.25 * joint ) )[ ..., None ] * painted( 'stone', strong = 0.7 )[ 0 ] * 0.97, - 0.05 * joint


def small_tiles():

	n, joint, _ = cells( 0.2, 0.1, 0.0, 0.006 )
	return ( 0.95 + 0.1 * n ) * ( 1 - 0.22 * joint ), - 0.003 * joint


def boards( step = 0.16 ):

	k = round( H / step )
	f = ( ZU / H * k ) % 1
	n = ( np.floor( ZU / H * k ) * 37 % 11 ) / 11
	return ( 0.97 + 0.05 * n ) * ( 1 - 0.38 * ( f > 0.92 ) - 0.1 * ( f < 0.1 ) ), - 0.022 * f


def upright( step = 0.15 ):

	k = round( W / step )
	f = ( XU / W * k ) % 1
	n = ( np.floor( XU / W * k ) * 53 % 13 ) / 13
	edge = np.minimum( f, 1 - f )
	return ( 0.92 + 0.12 * n + 0.12 * ( noise( 30, 5 ) - 0.5 ) ) * ( 1 - 0.4 * ( edge < 0.06 ) ), - 0.015 * ( edge < 0.08 )


def slates():

	return painted( 'slate', relief = 0.03 )


def zinc():

	# (The old roof's seams, eight to its picture: one and a half pictures a bay would cut one, so one.)
	return painted( 'zinc', strong = 0.8, relief = 0.08 )


def louvres():

	f = ( ZU / 0.062 ) % 1
	return 1 - 0.42 * ( f > 0.72 ), 0.012 * ( 1 - f )


def render_():

	return painted( 'stucco', strong = 0.6, relief = 0.012 )


def concrete():

	n, joint, _ = cells( W, H / 1, 0, 0.008 )
	tone, out = painted( 'concrete', strong = 0.7, relief = 0.01 )
	return tone * ( 1 - 0.2 * joint )[ ..., None ], out - 0.01 * joint


def rubble():

	"""Rough stones of every width in uneven courses, pale mortar between: castle walls."""
	tone, _ = painted( 'stone', strong = 1.0 )
	rng, shift = np.random.default_rng( 77 ), 0.07 * ( noise( 9, 41 ) - 0.5 )
	# (Courses from 0.2 to 0.36 m that come to a floor's height, and stones from 0.22 to 0.7 m along each.)
	highs = rng.uniform( 0.2, 0.36, 12 )
	tops = np.cumsum( highs / highs.sum() * H )
	z, x = ( ZU + shift ) % H, ( XU + 0.06 * ( noise( 11, 43 ) - 0.5 ) ) % W
	row = np.minimum( np.searchsorted( tops, z ), 11 )
	light, edge = np.ones_like( z ), np.minimum( tops[ row ] - z, z - np.concatenate( ( [ 0 ], tops ) )[ row ] )
	for r in range( 12 ):
		wide = rng.uniform( 0.22, 0.7, 8 )
		ends, off, here = np.cumsum( wide / wide.sum() * W ), rng.uniform( 0, W ), row == r
		u = ( x + off ) % W
		i = np.minimum( np.searchsorted( ends, u ), 7 )
		light = np.where( here, rng.uniform( 0.78, 1.16, 8 )[ i ], light )
		edge = np.where( here, np.minimum( edge, np.minimum( ends[ i ] - u, u - np.concatenate( ( [ 0 ], ends ) )[ i ] ) ), edge )
	joint = np.clip( 1.4 - edge / 0.02, 0, 1 )
	return ( light * ( 1 - joint ) + 1.06 * joint )[ ..., None ] * tone * 0.95, 0.02 * noise( 40, 47 ) - 0.03 * joint


PATTERNS = {
	'rubble': rubble, 'brick': bricks, 'ashlar': ashlar, 'bigstone': lambda: ashlar( 1.2, 0.64, 0.01, 0.09 ), 'rustic': rustic, 'tiles': small_tiles,
	'boards': boards, 'upright': upright, 'slates': slates, 'zinc': zinc, 'louvres': louvres, 'render': render_, 'concrete': concrete,
	'grain': lambda: ( 1 + 0.2 * ( noise( 30, 11 ) - 0.5 ), 0 * X ),
}


# --- drawing ------------------------------------------------------------------------------------

class Canvas:

	def __init__( self ):

		self.h = np.full( ( N, N ), - 3.0, np.float32 )
		self.colour = np.zeros( ( N, N, 3 ), np.float32 )
		self.mask = np.zeros( ( N, N, 3 ), np.float32 )  # glass, tint, accent
		self.drip = []
		self.dx = self.dz = 0.0

	def span( self, x0, x1, z0, z1 ):

		a, b = sorted( ( x0 + self.dx, x1 + self.dx ) )
		c, d = sorted( ( z0 + self.dz, z1 + self.dz ) )
		i0, i1 = max( 0, int( round( a / PX ) ) + M ), min( N, int( round( b / PX ) ) + M )
		j0, j1 = max( 0, int( round( ( H - d ) / PZ ) ) + M ), min( N, int( round( ( H - c ) / PZ ) ) + M )
		return ( slice( j0, max( j0, j1 ) ), slice( i0, max( i0, i1 ) ) )

	def paint( self, kind, x0, x1, z0, z1, height, where = None ):

		s = self.span( x0, x1, z0, z1 )
		if self.h[ s ].size == 0:
			return
		h = height( X[ s ] - self.dx, Z[ s ] - self.dz ) if callable( height ) else np.full( self.h[ s ].shape, height, np.float32 )
		colour = np.broadcast_to( np.array( kind.colour, np.float32 ), h.shape + ( 3, ) ).copy()
		name = kind.pattern or ( 'brick' if kind.brick and kind.brick[ 3 ] > 1.5 else 'ashlar' if kind.brick else 'grain' if kind.noise else None )
		if name:
			tone, out = pattern( name )
			tone = np.clip( tone[ s ], 0, 1.6 )
			colour *= tone if tone.ndim == 3 else tone[ ..., None ]
			h = h + out[ s ]
		front = h > self.h[ s ]
		if where is not None:
			front &= where( X[ s ] - self.dx, Z[ s ] - self.dz )
		self.h[ s ] = np.where( front, h, self.h[ s ] )
		self.colour[ s ] = np.where( front[ ..., None ], colour, self.colour[ s ] )
		self.mask[ s ] = np.where( front[ ..., None ], np.array( ( kind.glass, kind.tint, kind.accent ), np.float32 ), self.mask[ s ] )


C = None
K = ck.K


def block( x0, x1, z0, z1, y0, y1, kind, name = 'b' ):

	C.paint( kind, x0, x1, z0, z1, - min( y0, y1 ) )
	if name == 'drip' and not C.dx and not C.dz:
		C.drip.append( ( x0, x1, z0 ) )


def cyl( x, z0, z1, y, r, kind ):

	C.paint( kind, x - r, x + r, z0, z1, lambda u, v: - y + np.sqrt( np.maximum( r * r - ( u - x ) ** 2, 0 ) ) )


def glazing( a, b, bottom, top, y, glass, rng ):

	# (No blinds or lit panes painted in: walls.js draws those, a room at a time.)
	C.paint( glass, a, b, bottom, top, - y )


def awning( x0, x1, z0, z1, out, kind ):

	C.paint( kind, x0, x1, z0, z1, lambda u, v: 0.02 + ( z1 - v ) / ( z1 - z0 ) * out )
	C.paint( kind, x0, x1, z0 - 0.16, z0, out )


def arch( kind, x0, x1, z0, z1, h = 0.0 ):

	"""The wall over a round head: a rectangle less the half ellipse that's open."""
	mid, r = ( x0 + x1 ) / 2, ( x1 - x0 ) / 2
	C.paint( kind, x0, x1, z0, z1, h, lambda u, v: ( ( u - mid ) / r ) ** 2 + ( ( v - z0 ) / ( z1 - z0 ) ) ** 2 > 1 )


for module in ( ck, ):
	module.block, module.cyl, module.glazing = block, cyl, glazing
	module.pane = lambda glass, rng: glass
wall, hole_wall = ck.wall, ck.hole_wall


def k( name, colour, **kw ):

	if name not in K:
		K[ name ] = Kind( name, hexc( colour ), **kw )
	return K[ name ]


def kinds():

	K.clear()
	ck.kinds()
	# Brick that takes the building's colour, where city-kit.py has fixed ones.
	k( 'tbrick', '#efeae4', pattern = 'brick', tint = 1 )
	k( 'tashlar', '#f3efe8', pattern = 'ashlar', tint = 1 )
	k( 'tstone', '#f4f0e9', pattern = 'bigstone', tint = 1 )
	k( 'trustic', '#efebe3', pattern = 'rustic', tint = 1 )
	k( 'ttrim', '#f7f4ee', pattern = 'render', tint = 0.9 )
	k( 'render', '#f3f0ea', pattern = 'render', tint = 1 )
	k( 'ttiles', '#f0eeea', pattern = 'tiles', tint = 1 )
	k( 'tconcrete', '#eceae5', pattern = 'concrete', tint = 1 )
	k( 'tboards', '#f4f4f1', pattern = 'boards', tint = 1 )
	k( 'tupright', '#f0ece6', pattern = 'upright', tint = 1 )
	k( 'white', '#efeee9', pattern = 'render' )
	k( 'whiteframe', '#ecebe6' )
	k( 'stonewhite', '#dcd6c9', pattern = 'render' )
	k( 'iron', '#1d1f22' )
	k( 'steel', '#8f9598' )
	k( 'shutter', '#eeeeee', pattern = 'louvres', accent = 1 )
	k( 'shutterframe', '#dedede', accent = 1 )
	k( 'adoor', '#e4e4e4', accent = 1 )
	k( 'aflat', '#e8e8e8', accent = 1 )
	k( 'pane', '#2c353b', glass = 1 )
	k( 'panedark', '#1b2126', glass = 1 )
	k( 'shopglass', '#30383c', glass = 0.85 )
	k( 'slate', '#5f666e', pattern = 'slates' )
	k( 'zinc', '#8d979f', pattern = 'zinc' )
	k( 'timber', '#6b4a30', pattern = 'upright' )
	k( 'wood', '#5a4330', pattern = 'grain' )
	k( 'dark', '#26292c' )
	k( 'acwhite', '#d9dad6' )
	k( 'bronze', '#4a4038' )
	k( 'cladding', '#3b3f43' )
	k( 'plinth', '#a9a398', pattern = 'render' )


g = K


def frame( x0, x1, z0, z1, kind, glass, back = 0.18, bar = 0.06, up = 1, across = (), deep = 0.05 ):

	"""Glass `back` behind the wall's face, a frame round it, `up` lights side by side, bars across at `across`."""
	C.paint( glass, x0, x1, z0, z1, - back )
	h = - back + deep
	for a, b, c, d in ( ( x0, x1, z0, z0 + bar ), ( x0, x1, z1 - bar, z1 ), ( x0, x0 + bar, z0, z1 ), ( x1 - bar, x1, z0, z1 ) ):
		C.paint( kind, a, b, c, d, h )
	for i in range( 1, up ):
		x = x0 + ( x1 - x0 ) * i / up
		C.paint( kind, x - bar * 0.45, x + bar * 0.45, z0, z1, h )
	for z in across:
		C.paint( kind, x0, x1, z - bar * 0.4, z + bar * 0.4, h - 0.005 )


def surround( x0, x1, z0, z1, kind, wide = 0.12, out = 0.04, head = 0.0, sill = 0.08 ):

	C.paint( kind, x0 - wide, x0, z0, z1, out )
	C.paint( kind, x1, x1 + wide, z0, z1, out )
	C.paint( kind, x0 - wide, x1 + wide, z1, z1 + wide, out )
	if head:
		C.paint( kind, x0 - wide - 0.07, x1 + wide + 0.07, z1 + wide, z1 + wide + head, out + 0.1 )
		C.paint( kind, x0 - wide - 0.1, x1 + wide + 0.1, z1 + wide + head * 0.55, z1 + wide + head, out + 0.16 )
	if sill:
		block( x0 - wide, x1 + wide, z0 - sill, z0, - out - 0.08, 0, kind, 'drip' )


def rail( x0, x1, z0, z1, out, step = 0.1, kind = None, fancy = False ):

	kind = kind or g[ 'iron' ]
	n = max( 2, round( ( x1 - x0 ) / step ) )
	for i in range( n + 1 ):
		x = x0 + ( x1 - x0 ) * i / n
		C.paint( kind, x - 0.011, x + 0.011, z0, z1, out )
	for z in ( z0 + 0.04, z1 - 0.02 ):
		C.paint( kind, x0, x1, z - 0.018, z + 0.018, out + 0.015 )
	if fancy:
		mid, r = ( z0 + z1 ) / 2, min( 0.2, ( z1 - z0 ) * 0.3 )
		for i in range( max( 1, round( ( x1 - x0 ) / 0.42 ) ) ):
			cx = x0 + ( i + 0.5 ) * ( x1 - x0 ) / max( 1, round( ( x1 - x0 ) / 0.42 ) )
			C.paint( kind, cx - r, cx + r, mid - r, mid + r, out + 0.01, lambda u, v: np.abs( np.hypot( u - cx, v - mid ) - r * 0.8 ) < 0.02 )
		C.paint( kind, x0, x1, z1 - 0.16, z1 - 0.13, out + 0.01 )


def cornice( z0, z1, out, kind, steps = 3, brackets = 0.0 ):

	for i in range( steps ):
		C.paint( kind, 0, W, z0 + ( z1 - z0 ) * i / steps, z1, out * ( i + 1 ) / steps )
	if brackets:
		n = round( W / brackets )
		for i in range( n ):
			x = ( i + 0.5 ) * W / n
			C.paint( kind, x - 0.05, x + 0.05, z0 - 0.22, z0 + ( z1 - z0 ) * 0.5, out * 0.75 )


def ac( x, z, kind = None ):

	C.paint( kind or g[ 'acwhite' ], x, x + 0.72, z, z + 0.52, 0.32 )
	C.paint( g[ 'dark' ], x + 0.06, x + 0.46, z + 0.06, z + 0.46, 0.33, lambda u, v: np.hypot( u - x - 0.26, v - z - 0.26 ) < 0.19 )
	C.paint( g[ 'steel' ], x + 0.06, x + 0.46, z + 0.06, z + 0.46, 0.34, lambda u, v: ( np.hypot( u - x - 0.26, v - z - 0.26 ) < 0.2 ) & ( ( np.hypot( u - x - 0.26, v - z - 0.26 ) / 0.05 ) % 1 < 0.28 ) )


def shutters( x0, x1, z0, z1, wide = None, out = 0.045 ):

	wide = wide or ( x1 - x0 ) * 0.5
	for a in ( x0 - wide - 0.02, x1 + 0.02 ):
		C.paint( g[ 'shutterframe' ], a, a + wide, z0, z1, out )
		mid = ( z0 + z1 ) / 2
		for c, d in ( ( z0 + 0.06, mid - 0.03 ), ( mid + 0.03, z1 - 0.06 ) ):
			C.paint( g[ 'shutter' ], a + 0.045, a + wide - 0.045, c, d, out + 0.002 )


def shop( skin, col, trim = None, top = 2.6, x0 = 0.3, x1 = 3.3, blind = None ):

	"""A plain shop between piers: a wood or metal front with a stall riser and a fascia over it."""
	trim = trim or g[ 'dark' ]
	hole_wall( skin, [ ( x0, x1, 0.0, top + 0.42 ) ] )
	C.paint( trim, x0, x1, top, top + 0.42, - 0.03 )
	C.paint( trim, x0, x1, top + 0.36, top + 0.42, 0.06 )
	if col == 'entrance':
		frame( x0, x1, 0.0, top, trim, g[ 'shopglass' ], 0.16, 0.07, 3, ( top - 0.45, ) )
		a = x0 + ( x1 - x0 ) / 3
		C.paint( trim, a, a + ( x1 - x0 ) / 3, 0, 0.22, - 0.1 )
		C.paint( g[ 'steel' ], a + ( x1 - x0 ) / 3 - 0.14, a + ( x1 - x0 ) / 3 - 0.1, 0.8, 1.3, - 0.05 )
	else:
		C.paint( trim, x0, x1, 0, 0.5, - 0.06 )
		frame( x0, x1, 0.5, top, trim, g[ 'shopglass' ], 0.16, 0.07, 2, ( top - 0.45, ) )


def garage( skin, extra = None ):

	hole_wall( skin, [ ( 0.35, 3.25, 0, 2.25 ) ], depth = 0.2 )
	C.paint( g[ 'trim' ], 0.35, 3.25, 0, 2.25, - 0.12 )
	for i in range( 4 ):
		for j in range( 4 ):
			a, c = 0.42 + i * 0.7, 0.06 + j * 0.55
			C.paint( g[ 'pane' ] if j == 3 else g[ 'trim' ], a + 0.05, a + 0.6, c + 0.05, c + 0.46, - 0.11 if j == 3 else - 0.145 )
		C.paint( g[ 'steel' ], 0.35, 3.25, 0.03 + i * 0.55, 0.04 + i * 0.55, - 0.119 )
	for a, b in ( ( 0.23, 0.35 ), ( 3.25, 3.37 ) ):
		C.paint( g[ 'trim' ], a, b, 0, 2.37, 0.04 )
	C.paint( g[ 'trim' ], 0.23, 3.37, 2.25, 2.4, 0.05 )


# --- the world's styles -----------------------------------------------------------------------------

def haussmann( col, rng ):

	"""Paris: cream ashlar, tall windows on a line, iron rails, a balcony right along the 2nd and 5th floors."""
	stone = g[ 'tashlar' ]
	if col in ( 'ground', 'entrance' ):
		if col == 'entrance':
			hole_wall( g[ 'trustic' ], [ ( 1.05, 2.55, 0, 2.75 ) ] )
			C.paint( g[ 'adoor' ], 1.05, 2.55, 0, 2.1, - 0.2 )
			for a in ( 1.12, 1.84 ):
				for c, d in ( ( 0.12, 0.8 ), ( 0.92, 2.0 ) ):
					C.paint( g[ 'adoor' ], a + 0.06, a + 0.56, c, d, - 0.165 )
			C.paint( g[ 'dark' ], 1.79, 1.81, 0, 2.1, - 0.17 )
			frame( 1.05, 2.55, 2.1, 2.75, g[ 'iron' ], g[ 'panedark' ], 0.2, 0.04, 5 )
			arch( g[ 'trustic' ], 1.05, 2.55, 2.2, 2.75 )
			C.paint( g[ 'tstone' ], 1.62, 1.98, 2.68, 3.0, 0.09 )
		else:
			shop( g[ 'trustic' ], col, g[ 'adoor' ], 2.45, 0.28, 3.32 )
		cornice( 2.98, 3.2, 0.14, g[ 'ttrim' ], 2 )
		return
	hole_wall( stone, [ ( 0.52, 1.28, 0.12, 2.5 ), ( 2.32, 3.08, 0.12, 2.5 ) ] )
	for x0, x1 in ( ( 0.52, 1.28 ), ( 2.32, 3.08 ) ):
		frame( x0, x1, 0.12, 2.5, g[ 'whiteframe' ], g[ 'pane' ], 0.2, 0.05, 2, ( 0.75, 1.95 ) )
		surround( x0, x1, 0.12, 2.5, g[ 'ttrim' ], 0.1, 0.035, 0.16 if col in ( 'upper', 'noble' ) else 0, 0 )
		if col in ( 'upper', 'upper2' ):
			rail( x0 - 0.02, x1 + 0.02, 0.12, 0.98, 0.08, 0.085, fancy = True )
			C.paint( g[ 'ttrim' ], x0 - 0.12, x1 + 0.12, 0.0, 0.12, 0.14 )
	if col in ( 'noble', 'top' ):
		C.paint( g[ 'ttrim' ], 0, W, 0, 0.14, 0.62 )
		rail( 0, W, 0.14, 1.02, 0.6, 0.0818, fancy = True )
	else:
		C.paint( g[ 'ttrim' ], 0, W, 3.08, 3.2, 0.05 )
	if col == 'top':
		cornice( 2.84, 3.2, 0.34, g[ 'ttrim' ], 3, 0.3 )


def mansard( col, rng ):

	"""A steep roof of zinc or slate: dormers in it (ground, upper2) or none (upper, entrance)."""
	skin = g[ 'slate' ] if col in ( 'ground', 'upper' ) else g[ 'zinc' ]
	wall( skin )
	C.paint( g[ 'zinc' ], 0, W, 3.0, 3.2, 0.06 )
	C.paint( g[ 'zinc' ], 0, W, 0.0, 0.12, 0.05 )
	if col in ( 'ground', 'upper2' ):
		for x0, x1 in ( ( 0.52, 1.28 ), ( 2.32, 3.08 ) ):
			C.paint( g[ 'stonewhite' ], x0 - 0.16, x1 + 0.16, 0.25, 2.3, 0.42 )
			C.paint( g[ 'zinc' ], x0 - 0.26, x1 + 0.26, 2.3, 2.62, 0.55, lambda u, v: ( v - 2.3 ) / 0.32 < 1 - np.abs( u - ( x0 + x1 ) / 2 ) / 0.72 )
			C.paint( g[ 'stonewhite' ], x0 - 0.22, x1 + 0.22, 2.24, 2.34, 0.52 )
			# (Its window stands out of the roof with it: drawn over the front, not behind.)
			C.paint( g[ 'pane' ], x0, x1, 0.45, 2.15, 0.43 )
			for a, b, c, d in ( ( x0, x1, 0.42, 0.48 ), ( x0, x1, 2.1, 2.16 ), ( x0 - 0.03, x0 + 0.03, 0.42, 2.15 ), ( x1 - 0.03, x1 + 0.03, 0.42, 2.15 ), ( ( x0 + x1 ) / 2 - 0.03, ( x0 + x1 ) / 2 + 0.03, 0.42, 2.15 ), ( x0, x1, 1.55, 1.6 ) ):
				C.paint( g[ 'whiteframe' ], a, b, c, d, 0.45 )
			C.paint( g[ 'pane' ], x0 + 0.03, x1 - 0.03, 0.5, 0.5, 0.43 )


def shuttered( col, rng ):

	"""The Mediterranean, and old towns from Lisbon to Lima: painted plaster, louvred shutters, small iron balconies."""
	skin = g[ 'render' ]
	if col == 'ground':
		hole_wall( skin, [ ( 0.55, 3.05, 0, 2.7 ) ] )
		C.paint( g[ 'wood' ], 0.55, 3.05, 0, 0.55, - 0.1 )
		frame( 0.55, 3.05, 0.5, 2.7, g[ 'wood' ], g[ 'shopglass' ], 0.18, 0.08, 3, ( 2.05, ) )
		arch( skin, 0.55, 3.05, 1.95, 2.7 )
		C.paint( g[ 'plinth' ], 0, 0.55, 0, 0.7, 0.03 )
		C.paint( g[ 'plinth' ], 3.05, W, 0, 0.7, 0.03 )
	elif col == 'entrance':
		hole_wall( skin, [ ( 1.2, 2.4, 0, 2.6 ) ] )
		C.paint( g[ 'adoor' ], 1.2, 2.4, 0, 2.1, - 0.18 )
		for a in ( 1.26, 1.83 ):
			for c, d in ( ( 0.15, 0.9 ), ( 1.0, 2.0 ) ):
				C.paint( g[ 'adoor' ], a + 0.05, a + 0.46, c, d, - 0.15 )
		frame( 1.2, 2.4, 2.1, 2.6, g[ 'iron' ], g[ 'panedark' ], 0.18, 0.03, 6 )
		surround( 1.2, 2.4, 0, 2.6, g[ 'stonewhite' ], 0.17, 0.04, 0, 0 )
		C.paint( g[ 'plinth' ], 0, 1.03, 0, 0.7, 0.03 )
		C.paint( g[ 'plinth' ], 2.57, W, 0, 0.7, 0.03 )
	elif col in ( 'upper', 'top', 'noble' ):
		low = 0.12 if col == 'noble' else 0.75
		hole_wall( skin, [ ( 0.62, 1.22, low, 2.4 ), ( 2.38, 2.98, low, 2.4 ) ] )
		for x0, x1 in ( ( 0.62, 1.22 ), ( 2.38, 2.98 ) ):
			frame( x0, x1, low, 2.4, g[ 'whiteframe' ], g[ 'pane' ], 0.18, 0.05, 2, ( 1.85, ) )
			surround( x0, x1, low, 2.4, g[ 'stonewhite' ], 0.06, 0.02, 0, 0.07 )
			shutters( x0, x1, low, 2.4, 0.36 )
			if col == 'noble':
				C.paint( g[ 'stonewhite' ], x0 - 0.4, x1 + 0.4, 0, 0.12, 0.6 )
				rail( x0 - 0.38, x1 + 0.38, 0.12, 1.02, 0.58, 0.09, fancy = True )
		if col == 'top':
			cornice( 2.86, 3.2, 0.3, g[ 'stonewhite' ], 3 )
	else:
		# Its shutters pulled to on one, washing or a lamp beside the other.
		hole_wall( skin, [ ( 1.45, 2.15, 0.75, 2.4 ) ] )
		C.paint( g[ 'shutterframe' ], 1.45, 2.15, 0.75, 2.4, - 0.03 )
		for a in ( 1.45, 1.8 ):
			C.paint( g[ 'shutter' ], a + 0.04, a + 0.31, 0.82, 2.33, - 0.026 )
		surround( 1.45, 2.15, 0.75, 2.4, g[ 'stonewhite' ], 0.06, 0.02, 0, 0.07 )


def ornate( col, rng ):

	"""Central and northern Europe before 1914: plaster with cornices over every window, a rusticated ground floor."""
	if col in ( 'ground', 'entrance' ):
		if col == 'entrance':
			hole_wall( g[ 'trustic' ], [ ( 1.0, 2.6, 0, 2.8 ) ] )
			C.paint( g[ 'adoor' ], 1.0, 2.6, 0, 2.0, - 0.22 )
			for a in ( 1.08, 1.86 ):
				for c, d in ( ( 0.12, 0.7 ), ( 0.82, 1.9 ) ):
					C.paint( g[ 'adoor' ], a + 0.05, a + 0.6, c, d, - 0.185 )
			frame( 1.0, 2.6, 2.0, 2.8, g[ 'whiteframe' ], g[ 'panedark' ], 0.22, 0.05, 4 )
			arch( g[ 'trustic' ], 1.0, 2.6, 2.05, 2.8 )
		else:
			shop( g[ 'trustic' ], col, g[ 'wood' ], 2.4, 0.4, 3.2 )
		cornice( 3.0, 3.2, 0.12, g[ 'ttrim' ], 2 )
		return
	openings = [ ( 0.5, 1.3, 0.62, 2.35 ), ( 2.3, 3.1, 0.62, 2.35 ) ]
	hole_wall( g[ 'render' ], openings )
	for x0, x1, z0, z1 in openings:
		frame( x0, x1, z0, z1, g[ 'whiteframe' ], g[ 'pane' ], 0.17, 0.06, 2, ( 1.75, ) )
		surround( x0, x1, z0, z1, g[ 'white' ], 0.13, 0.05, 0.14 if col != 'upper2' else 0, 0.1 )
		if col == 'noble':
			mid = ( x0 + x1 ) / 2
			C.paint( g[ 'white' ], x0 - 0.23, x1 + 0.23, z1 + 0.27, z1 + 0.58, 0.16, lambda u, v: ( v - z1 - 0.27 ) / 0.31 < 1 - np.abs( u - mid ) / 0.63 )
		C.paint( g[ 'white' ], x0 - 0.1, x1 + 0.1, z0 - 0.42, z0 - 0.14, 0.03 )
	if col in ( 'upper', 'noble' ):
		C.paint( g[ 'white' ], 0, W, 0, 0.09, 0.07 )
	if col == 'top':
		cornice( 2.72, 3.2, 0.42, g[ 'white' ], 4, 0.26 )


def terrace( col, rng, georgian = False ):

	"""A British terrace: brick (the building's own colour), white sashes, coloured front doors, a bay on the ground floor."""
	brick, white = g[ 'tbrick' ], g[ 'white' ]
	stucco = g[ 'white' ] if georgian else brick
	def sash( x0, x1, z0, z1 ):
		frame( x0, x1, z0, z1, g[ 'whiteframe' ], g[ 'pane' ], 0.14, 0.055, 2 if x1 - x0 > 0.7 else 1, ( ( z0 + z1 ) / 2, ) + ( ( ( z0 * 3 + z1 ) / 4, ( z0 + z1 * 3 ) / 4 ) if georgian else () ) )
		if not georgian:
			C.paint( white, x0 - 0.1, x1 + 0.1, z1, z1 + 0.2, 0.03 )
		else:
			# A flat arch of gauged brick.
			C.paint( brick, x0 - 0.08, x1 + 0.08, z1, z1 + 0.24, 0.012, lambda u, v: np.abs( u - ( x0 + x1 ) / 2 ) < ( x1 - x0 ) / 2 + ( v - z1 ) * 0.35 )
		block( x0 - 0.08, x1 + 0.08, z0 - 0.09, z0, - 0.09, 0, white, 'drip' )
	if col == 'entrance':
		hole_wall( stucco, [ ( 0.42, 1.42, 0, 2.62 ), ( 2.2, 3.05, 0.75, 2.45 ) ] )
		C.paint( g[ 'adoor' ], 0.42, 1.42, 0, 2.1, - 0.14 )
		for a in ( 0.53, 0.97 ):
			for c, d in ( ( 0.2, 0.85 ), ( 1.0, 1.95 ) ):
				C.paint( g[ 'adoor' ], a, a + 0.34, c, d, - 0.16 )
		C.paint( g[ 'steel' ], 0.86, 0.98, 1.02, 1.06, - 0.12 )
		frame( 0.42, 1.42, 2.1, 2.62, g[ 'whiteframe' ], g[ 'panedark' ], 0.14, 0.05, 4 if georgian else 1 )
		if georgian:
			arch( stucco, 0.42, 1.42, 2.15, 2.62 )
		for a in ( 0.28, 1.42 ):
			C.paint( white, a, a + 0.14, 0, 2.66, 0.07 )
		C.paint( white, 0.2, 1.64, 2.64, 2.84, 0.2 )
		sash( 2.2, 3.05, 0.75, 2.45 )
	elif col == 'ground':
		if georgian:
			hole_wall( stucco, [ ( 0.55, 1.35, 0.7, 2.5 ), ( 2.25, 3.05, 0.7, 2.5 ) ] )
			sash( 0.55, 1.35, 0.7, 2.5 )
			sash( 2.25, 3.05, 0.7, 2.5 )
		else:
			# The bay: three lights standing out from the wall, a lead roof over it.
			wall( brick )
			C.paint( white, 0.55, 3.05, 0, 2.75, 0.55 )
			C.paint( brick, 0.62, 2.98, 0, 0.72, 0.57 )
			for a, b in ( ( 0.68, 1.12 ), ( 1.32, 2.28 ), ( 2.48, 2.92 ) ):
				C.paint( g[ 'pane' ], a, b, 0.86, 2.5, 0.565 )
				C.paint( g[ 'whiteframe' ], a, b, 1.64, 1.71, 0.585 )
			C.paint( g[ 'slate' ], 0.45, 3.15, 2.75, 3.05, lambda u, v: 0.68 - ( v - 2.75 ) * 2 )
	elif col in ( 'upper', 'top', 'noble' ):
		openings = [ ( 0.55, 1.35, 0.62, 2.35 ), ( 2.25, 3.05, 0.62, 2.35 ) ] if col != 'noble' else [ ( 0.55, 1.35, 0.15, 2.5 ), ( 2.25, 3.05, 0.15, 2.5 ) ]
		if col == 'top' and georgian:
			openings = [ ( a, b, 0.62, 1.8 ) for a, b, _, _ in openings ]
		hole_wall( brick, openings )
		for o in openings:
			sash( *o )
		if col == 'noble':
			C.paint( white, 0, W, 0, 0.12, 0.5 )
			rail( 0, W, 0.12, 0.98, 0.48, 0.1 )
		if col == 'top':
			if georgian:
				cornice( 2.5, 2.74, 0.24, white, 3 )
				C.paint( white, 0, W, 3.1, 3.2, 0.06 )
			else:
				C.paint( brick, 0, W, 2.8, 2.9, 0.04 )
				C.paint( white, 0, W, 2.98, 3.2, 0.14 )
				for i in range( 12 ):
					C.paint( brick, i * 0.3 + 0.06, i * 0.3 + 0.18, 2.72, 3.0, 0.08 )
	else:
		hole_wall( brick, [ ( 1.4, 2.2, 0.62, 2.35 ) ] )
		sash( 1.4, 2.2, 0.62, 2.35 )


def tenement( col, rng ):

	"""New York's and other old American cities' walk-ups: brick, stone heads and sills, fire escapes, a heavy tin cornice."""
	brick, stone = g[ 'tbrick' ], g[ 'stonewhite' ]
	if col in ( 'ground', 'entrance' ):
		if col == 'entrance':
			hole_wall( brick, [ ( 0.5, 1.5, 0.45, 2.75 ), ( 2.15, 3.05, 0.95, 2.6 ) ] )
			C.paint( g[ 'adoor' ], 0.5, 1.5, 0.45, 2.3, - 0.18 )
			for a in ( 0.6, 1.05 ):
				C.paint( g[ 'panedark' ], a, a + 0.34, 1.1, 2.15, - 0.16 )
			frame( 0.5, 1.5, 2.3, 2.75, g[ 'dark' ], g[ 'panedark' ], 0.18, 0.05 )
			surround( 0.5, 1.5, 0.45, 2.75, stone, 0.16, 0.07, 0.18, 0 )
			for i in range( 3 ):
				C.paint( stone, 0.3, 1.7, 0, 0.45 - i * 0.15, 0.25 + i * 0.25 )
			frame( 2.15, 3.05, 0.95, 2.6, g[ 'dark' ], g[ 'pane' ], 0.16, 0.06, 1, ( 1.78, ) )
			surround( 2.15, 3.05, 0.95, 2.6, stone, 0.08, 0.05, 0, 0.1 )
		else:
			shop( brick, col, g[ 'aflat' ], 2.35, 0.25, 3.35 )
		C.paint( stone, 0, W, 2.98, 3.2, 0.1 )
		return
	openings = [ ( 0.52, 1.3, 0.72, 2.5 ), ( 2.3, 3.08, 0.72, 2.5 ) ]
	hole_wall( brick, openings )
	for x0, x1, z0, z1 in openings:
		frame( x0, x1, z0, z1, g[ 'whiteframe' if col != 'upper2' else 'dark' ], g[ 'pane' ], 0.16, 0.06, 1, ( 1.62, ), 0.06 )
		C.paint( stone, x0 - 0.12, x1 + 0.12, z1, z1 + 0.22, 0.045 )
		block( x0 - 0.1, x1 + 0.1, z0 - 0.12, z0, - 0.1, 0, stone, 'drip' )
	if col == 'noble':
		# The fire escape: a slatted landing, its rail, and the ladder on up.
		C.paint( g[ 'iron' ], 0.1, 3.5, 0.44, 0.52, 0.9 )
		rail( 0.1, 3.5, 0.52, 1.35, 0.88, 0.14 )
		C.paint( g[ 'iron' ], 0.6, 2.9, 0.52, 3.2, 0.7, lambda u, v: np.abs( ( v - 0.52 ) / 2.68 - ( u - 0.7 ) / 1.9 ) < 0.022 )
		C.paint( g[ 'iron' ], 0.9, 3.3, 0.52, 3.2, 0.72, lambda u, v: np.abs( ( v - 0.52 ) / 2.68 - ( u - 1.1 ) / 1.9 ) < 0.022 )
		C.paint( g[ 'iron' ], 0.6, 3.3, 0.52, 3.2, 0.68, lambda u, v: ( ( v / 0.22 ) % 1 < 0.16 ) & ( ( v - 0.52 ) / 2.68 < ( u - 0.7 ) / 1.9 ) & ( ( v - 0.52 ) / 2.68 > ( u - 1.1 ) / 1.9 ) )
	if col == 'top':
		cornice( 2.72, 3.2, 0.55, g[ 'aflat' ], 4, 0.45 )


def deco( col, rng ):

	"""Between the wars: brick or limestone piers running up unbroken, dark spandrels between them, a carved crown."""
	pier, stone = g[ 'tbrick' ], g[ 'tstone' ]
	if col in ( 'ground', 'entrance' ):
		hole_wall( stone, [ ( 0.45, 3.15, 0, 2.7 ) ] )
		frame( 0.45, 3.15, 0 if col == 'entrance' else 0.4, 2.7, g[ 'bronze' ], g[ 'shopglass' ], 0.2, 0.08, 4 if col == 'entrance' else 3, ( 2.1, ) )
		if col == 'entrance':
			C.paint( g[ 'bronze' ], 0.3, 3.3, 2.7, 2.95, 0.9 )
			C.paint( g[ 'steel' ], 0.3, 3.3, 2.78, 2.82, 0.91 )
		else:
			C.paint( stone, 0.45, 3.15, 0, 0.4, - 0.1 )
			C.paint( g[ 'bronze' ], 0.45, 3.15, 2.42, 2.7, - 0.1 )
		C.paint( stone, 0, W, 3.0, 3.2, 0.06 )
		return
	skin = stone if col in ( 'noble', 'top' ) else pier
	for a, b in ( ( - 0.32, 0.32 ), ( 1.66, 1.94 ), ( 3.28, 3.92 ) ):
		C.paint( skin, a, b, 0, H, 0.1 if a != 1.66 else 0.02 )
	C.paint( skin, 0, W, 0, H, - 0.04 )
	for x0, x1 in ( ( 0.42, 1.56 ), ( 2.04, 3.18 ) ):
		C.paint( g[ 'bronze' ] if col != 'noble' else stone, x0, x1, 0.0, 0.92, - 0.03 )
		for i in range( 3 ):
			C.paint( g[ 'bronze' ] if col != 'noble' else stone, x0 + 0.14 + i * 0.32, x0 + 0.34 + i * 0.32, 0.18, 0.74, 0.0 )
		C.paint( g[ 'pane' ], x0, x1, 0.92, 2.95, 0.0 )
	# (Glass is behind: cut it back into the wall.)
	for x0, x1 in ( ( 0.42, 1.56 ), ( 2.04, 3.18 ) ):
		s = C.span( x0, x1, 0.92, 2.95 )
		C.h[ s ] = np.where( C.mask[ s ][ ..., 0 ] > 0.5, - 0.22, C.h[ s ] )
		frame( x0, x1, 0.92, 2.95, g[ 'bronze' ], g[ 'pane' ], 0.22, 0.06, 2, ( 1.95, ) )
		block( x0 - 0.04, x1 + 0.04, 0.86, 0.93, - 0.04, 0, stone, 'drip' )
	if col == 'top':
		C.paint( stone, 0, W, 2.6, 3.2, 0.12 )
		for i in range( 9 ):
			C.paint( stone, i * 0.4 + 0.1, i * 0.4 + 0.3, 2.68, 3.05, 0.2 )
		C.paint( stone, 0, W, 3.08, 3.2, 0.3 )


def loft( col, rng ):

	"""Cast iron and terracotta lofts, and Chicago's first tall offices: one wide window to a bay, columns, a deep cornice."""
	skin = g[ 'tstone' ]
	if col in ( 'ground', 'entrance' ):
		hole_wall( skin, [ ( 0.34, 3.26, 0, 2.75 ) ] )
		if col == 'ground':
			C.paint( g[ 'aflat' ], 0.34, 3.26, 0, 0.55, - 0.08 )
		frame( 0.34, 3.26, 0 if col == 'entrance' else 0.5, 2.75, g[ 'aflat' ], g[ 'shopglass' ], 0.2, 0.08, 3, ( 2.1, ) )
	else:
		openings = [ ( 0.42, 3.18, 0.7, 2.62 ) ]
		hole_wall( skin, openings )
		x0, x1, z0, z1 = openings[ 0 ]
		if col == 'top':
			frame( x0, x1, z0, z1, g[ 'aflat' ], g[ 'pane' ], 0.24, 0.07, 3, ( 1.75, ) )
			arch( skin, x0, x1, 1.75, z1 )
		else:
			C.paint( g[ 'pane' ], x0, x1, z0, z1, - 0.24 )
			frame( x0, x1, z0, z1, g[ 'aflat' ], g[ 'pane' ], 0.24, 0.07, 1 )
			for x in ( 1.02, 2.58 ):
				C.paint( g[ 'aflat' ], x - 0.05, x + 0.05, z0, z1, - 0.14 )
			for a, b in ( ( x0, 1.02 ), ( 2.58, x1 ) ):
				C.paint( g[ 'aflat' ], a, b, 1.6, 1.67, - 0.18 )
		surround( x0, x1, z0, z1, g[ 'ttrim' ], 0.07, 0.03, 0, 0.1 )
		for i in range( 8 ):
			C.paint( g[ 'ttrim' ], 0.52 + i * 0.33, 0.77 + i * 0.33, 0.16, 0.46, 0.03 )
	for x in ( 0, W ):
		cyl( x, 0.3, 2.75, 0.02, 0.17, g[ 'ttrim' ] )
		C.paint( g[ 'ttrim' ], x - 0.24, x + 0.24, 0, 0.3, 0.2 )
		C.paint( g[ 'ttrim' ], x - 0.25, x + 0.25, 2.75, 2.95, 0.22 )
	if col == 'top':
		cornice( 2.72, 3.2, 0.6, g[ 'ttrim' ], 5, 0.36 )
	else:
		cornice( 2.95, 3.2, 0.2 if col in ( 'ground', 'entrance' ) else 0.13, g[ 'ttrim' ], 3 )


def japan_flats( col, rng ):

	"""Tokyo's narrow flats: small tiles, a balcony the width of the flat with a solid or railed front, an air conditioner on it."""
	skin = g[ 'ttiles' ]
	if col in ( 'ground', 'entrance' ):
		if col == 'ground':
			hole_wall( skin, [ ( 0.25, 3.35, 0, 2.55 ) ] )
			C.paint( g[ 'aflat' ], 0.1, 3.5, 2.5, 3.08, 0.3 )
			frame( 0.25, 3.35, 0, 2.5, g[ 'steel' ], g[ 'shopglass' ], 0.2, 0.05, 4 )
			# A noren or a half-drawn shutter.
			for i in range( 5 ):
				C.paint( g[ 'aflat' ], 0.4 + i * 0.32, 0.7 + i * 0.32, 1.95, 2.5, - 0.05 )
		else:
			hole_wall( skin, [ ( 0.5, 2.0, 0, 2.3 ) ] )
			frame( 0.5, 2.0, 0, 2.3, g[ 'steel' ], g[ 'panedark' ], 0.5, 0.06, 2 )
			C.paint( g[ 'steel' ], 2.35, 3.2, 1.0, 1.7, 0.06 )
			for i in range( 4 ):
				C.paint( g[ 'dark' ], 2.38, 3.17, 1.03 + i * 0.165, 1.05 + i * 0.165, 0.07 )
			C.paint( skin, 0.3, 2.3, 2.45, 2.65, 0.6 )
		return
	if col == 'upper2':
		# The stair side: a small frosted window or two, pipes.
		hole_wall( skin, [ ( 0.55, 1.25, 1.2, 2.2 ), ( 2.2, 2.9, 0.9, 2.2 ) ] )
		frame( 0.55, 1.25, 1.2, 2.2, g[ 'steel' ], g[ 'pane' ], 0.12, 0.045, 1 )
		frame( 2.2, 2.9, 0.9, 2.2, g[ 'steel' ], g[ 'pane' ], 0.12, 0.045, 2 )
		cyl( 3.32, 0, H, - 0.06, 0.05, g[ 'steel' ] )
		C.paint( skin, 0, W, 0, 0.1, 0.03 )
		return
	C.paint( g[ 'dark' ], 0, W, 0, H, - 1.1 )
	hole = [ ( 0.4, 3.2, 0.1, 2.2 ) ]
	C.paint( skin, 0, 0.4, 0, H, - 0.9 )
	C.paint( skin, 3.2, W, 0, H, - 0.9 )
	C.paint( skin, 0.4, 3.2, 2.2, H, - 0.9 )
	frame( 0.4, 3.2, 0.1, 2.2, g[ 'steel' ], g[ 'pane' ], 1.0, 0.05, 4 )
	C.paint( g[ 'white' ], 0, W, 2.86, H, 0.0 )
	if col == 'upper':
		C.paint( skin, 0, W, 0, 1.12, 0.04 )
		C.paint( g[ 'steel' ], 0, W, 1.12, 1.2, 0.07 )
	else:
		C.paint( g[ 'white' ], 0, W, 0, 0.16, 0.06 )
		rail( 0, W, 0.16, 1.15, 0.03, 0.1, g[ 'steel' ] )
		ac( 2.6, 0.16 )
	for x in ( - 0.08, W - 0.08 ):
		C.paint( skin, x, x + 0.16, 0, H, 0.08 )
	if col == 'top':
		C.paint( skin, 0, W, 2.7, H, 0.1 )


def japan_office( col, rng ):

	"""A small city building in Japan, Korea or Taiwan: ribbon windows, a panelled wall, a stack of signs up one side."""
	skin = g[ 'ttiles' ]
	if col in ( 'ground', 'entrance' ):
		japan_flats( 'ground' if col == 'ground' else 'entrance', rng )
		return
	hole_wall( skin, [ ( 0.2, 2.85, 0.95, 2.6 ) ] )
	frame( 0.2, 2.85, 0.95, 2.6, g[ 'steel' ], g[ 'pane' ], 0.12, 0.05, 3 if col == 'upper' else 4, ( 2.1, ) if col == 'upper' else () )
	C.paint( g[ 'steel' ], 0, W, 0.0, 0.05, 0.02 )
	if col != 'upper2':
		C.paint( g[ 'dark' ], 2.95, 3.55, 0.12, 3.08, 0.5 )
		C.paint( g[ 'aflat' ], 2.99, 3.51, 0.17, 3.03, 0.52 )
		for i in range( 4 ):
			C.paint( g[ 'whiteframe' ], 3.1, 3.4, 0.4 + i * 0.62, 0.8 + i * 0.62, 0.53, lambda u, v, i = i: ( ( ( u * 9 + i ) % 1 < 0.35 ) | ( ( v * 8 + i * 0.3 ) % 1 < 0.3 ) ) )
	else:
		ac( 2.88, 0.95 )
	if col == 'top':
		C.paint( skin, 0, W, 2.8, H, 0.06 )
		C.paint( g[ 'steel' ], 0, W, 3.12, H, 0.1 )


def slabs( col, rng ):

	"""Big panel-built flats, from Warsaw to Seoul: concrete panels and their joints, loggias, air conditioners."""
	skin = g[ 'tconcrete' ]
	if col in ( 'ground', 'entrance' ):
		o = [ ( 0.6, 1.6, 0.9, 2.3 ), ( 2.1, 3.0, 0.9, 2.3 ) ] if col == 'ground' else [ ( 1.1, 2.5, 0, 2.3 ) ]
		hole_wall( skin, o )
		for x0, x1, z0, z1 in o:
			frame( x0, x1, z0, z1, g[ 'whiteframe' ] if col == 'ground' else g[ 'steel' ], g[ 'pane' ], 0.14, 0.06, 2 )
		if col == 'entrance':
			C.paint( g[ 'plinth' ], 0.7, 2.9, 2.5, 2.7, 1.0 )
		C.paint( g[ 'plinth' ], 0, W, 0, 0.5, 0.03 )
		return
	if col == 'upper':
		hole_wall( skin, [ ( 0.55, 1.55, 0.85, 2.35 ), ( 2.1, 3.05, 0.85, 2.35 ) ] )
		for x0, x1 in ( ( 0.55, 1.55 ), ( 2.1, 3.05 ) ):
			frame( x0, x1, 0.85, 2.35, g[ 'whiteframe' ], g[ 'pane' ], 0.13, 0.06, 2 )
			block( x0 - 0.05, x1 + 0.05, 0.79, 0.85, - 0.06, 0, g[ 'plinth' ], 'drip' )
		ac( 1.44, 0.2 )
		return
	hole_wall( skin, [ ( 0.35, 3.25, 0.1, 2.75 ) ] )
	C.paint( g[ 'render' ], 0.35, 3.25, 0.1, 2.75, - 1.0 )
	frame( 0.7, 2.9, 0.1, 2.3, g[ 'whiteframe' ], g[ 'pane' ], 1.05, 0.06, 3 )
	s = C.span( 0.7, 2.9, 0.1, 2.3 )
	C.paint( g[ 'pane' ], 0.76, 2.84, 0.16, 2.24, - 0.98 )
	for x in ( 0.7, 1.43, 2.16, 2.84 ):
		C.paint( g[ 'whiteframe' ], x, x + 0.06, 0.1, 2.3, - 0.95 )
	C.paint( g[ 'aflat' ], 0.35, 3.25, 0.1, 1.1, 0.03 )
	C.paint( skin, 0.3, 3.3, 1.08, 1.16, 0.06 )


def pale( col, rng ):

	"""Dry and hot places: flat pale render, small deep windows, hoods over them, solid balconies, air conditioners."""
	skin = g[ 'render' ]
	if col in ( 'ground', 'entrance' ):
		if col == 'ground':
			hole_wall( skin, [ ( 0.4, 3.2, 0, 2.6 ) ] )
			frame( 0.4, 3.2, 0, 2.6, g[ 'steel' ], g[ 'shopglass' ], 0.25, 0.06, 3, ( 2.1, ) )
			C.paint( g[ 'aflat' ], 0.25, 3.35, 2.62, 3.1, 0.1 )
		else:
			hole_wall( skin, [ ( 1.1, 2.5, 0, 2.5 ) ] )
			C.paint( g[ 'adoor' ], 1.1, 2.5, 0, 2.5, - 0.2 )
			C.paint( g[ 'iron' ], 1.1, 2.5, 0, 2.5, - 0.18, lambda u, v: ( ( u * 7 ) % 1 < 0.14 ) | ( ( v * 3.2 ) % 1 < 0.05 ) )
			surround( 1.1, 2.5, 0, 2.5, g[ 'stonewhite' ], 0.15, 0.05, 0, 0 )
		return
	if col in ( 'upper', 'top' ):
		for_ = [ ( 0.6, 1.35, 0.95, 2.3 ), ( 2.25, 3.0, 0.95, 2.3 ) ]
		hole_wall( skin, for_ )
		for x0, x1, z0, z1 in for_:
			frame( x0, x1, z0, z1, g[ 'steel' ], g[ 'panedark' ], 0.22, 0.05, 2 )
			C.paint( skin, x0 - 0.12, x1 + 0.12, z1 + 0.06, z1 + 0.16, 0.35 )
			block( x0 - 0.06, x1 + 0.06, z0 - 0.07, z0, - 0.07, 0, g[ 'stonewhite' ], 'drip' )
		ac( 1.44, 0.45 )
		if col == 'top':
			C.paint( skin, 0, W, 3.05, H, 0.08 )
		return
	hole_wall( skin, [ ( 0.9, 2.7, 0.1, 2.35 ) ] )
	C.paint( skin, 0.35, 3.25, 0, 0.14, 0.9 )
	frame( 0.9, 2.7, 0.1, 2.35, g[ 'steel' ], g[ 'panedark' ], 0.22, 0.06, 3 )
	C.paint( skin, 0.35, 3.25, 0.14, 0.95, 0.88 )
	C.paint( g[ 'aflat' ], 0.35, 3.25, 0.95, 1.02, 0.9 )


def shophouse( col, rng ):

	"""Singapore, Penang, Hanoi: a painted house a few metres wide, three tall shuttered windows, a covered way at the street."""
	skin = g[ 'render' ]
	if col in ( 'ground', 'entrance' ):
		C.paint( g[ 'dark' ], 0, W, 0, H, - 1.4 )
		C.paint( skin, 0, 0.32, 0, H, 0 )
		C.paint( skin, 3.28, W, 0, H, 0 )
		C.paint( skin, 0, W, 2.6, H, 0 )
		C.paint( g[ 'adoor' ], 0.32, 3.28, 0, 2.6, - 1.3 )
		for a, b in ( ( 0.4, 1.3 ), ( 2.3, 3.2 ) ):
			C.paint( g[ 'pane' ], a, b, 0.9, 2.2, - 1.28 )
			C.paint( g[ 'whiteframe' ], a, b, 0.9, 2.2, - 1.26, lambda u, v: ( u * 7 ) % 1 < 0.16 )
		C.paint( g[ 'pane' ] if col == 'ground' else g[ 'adoor' ], 1.45, 2.15, 0.05, 2.3, - 1.26 )
		C.paint( g[ 'aflat' ], 0.45, 3.15, 2.66, 3.05, 0.08 )
		return
	wall( skin )
	for i in range( 3 ):
		x = 0.42 + i * 1.0
		C.paint( g[ 'white' ], x - 0.06, x + 0.82, 0.3, 2.62, 0.04 )
		C.paint( g[ 'shutterframe' ], x, x + 0.76, 0.35, 2.05, 0.05 )
		if col == 'upper2' and i == 1:
			C.paint( g[ 'pane' ], x + 0.04, x + 0.72, 0.4, 2.0, 0.055 )
			C.paint( g[ 'whiteframe' ], x + 0.35, x + 0.41, 0.4, 2.0, 0.07 )
		else:
			for a in ( x + 0.05, x + 0.41 ):
				C.paint( g[ 'shutter' ], a, a + 0.3, 0.42, 1.98, 0.06 )
		C.paint( g[ 'pane' ], x, x + 0.76, 2.1, 2.55, 0.05 )
		C.paint( g[ 'white' ], x, x + 0.76, 2.1, 2.55, 0.06, lambda u, v, x = x: ( np.abs( ( np.arctan2( v - 2.1, u - x - 0.38 ) / math.pi * 5 ) % 1 - 0.5 ) > 0.42 ) )
		arch( g[ 'white' ], x, x + 0.76, 2.1, 2.56, 0.07 )
	for x in ( 0, W ):
		C.paint( g[ 'white' ], x - 0.16, x + 0.16, 0, H, 0.12 )
	C.paint( g[ 'white' ], 0, W, 0, 0.14, 0.1 )
	if col == 'top':
		cornice( 2.8, H, 0.35, g[ 'white' ], 3 )


def house_brick( col, rng ):

	"""A brick house of the suburbs: brick in the building's colour, white windows between shutters, a panelled door."""
	brick = g[ 'tbrick' ]
	if col == 'garage':
		garage( brick )
		return
	if col == 'entrance':
		hole_wall( brick, [ ( 1.05, 2.55, 0, 2.35 ) ] )
		C.paint( g[ 'adoor' ], 1.3, 2.3, 0, 2.2, - 0.12 )
		for a in ( 1.4, 1.85 ):
			for c, d in ( ( 0.2, 0.9 ), ( 1.05, 1.6 ), ( 1.7, 2.05 ) ):
				C.paint( g[ 'adoor' ], a, a + 0.34, c, d, - 0.145 )
		for a in ( 1.05, 2.3 ):
			frame( a, a + 0.25, 0.1, 2.2, g[ 'trim' ], g[ 'pane' ], 0.12, 0.04, 1, ( 0.8, 1.5 ) )
		surround( 1.05, 2.55, 0, 2.3, g[ 'trim' ], 0.14, 0.06, 0.16, 0 )
		return
	if col == 'upper2':
		wall( brick )
		return
	hole_wall( brick, [ ( 1.25, 2.35, 0.85, 2.4 ) ] )
	frame( 1.25, 2.35, 0.85, 2.4, g[ 'trim' ], g[ 'pane' ], 0.1, 0.06, 2, ( 1.24, 1.63, 2.01 ) )
	shutters( 1.25, 2.35, 0.82, 2.43, 0.42 )
	C.paint( g[ 'stonewhite' ], 1.1, 2.5, 2.4, 2.62, 0.03 )
	block( 1.15, 2.45, 0.74, 0.85, - 0.08, 0, g[ 'stonewhite' ], 'drip' )


def house_japan( col, rng ):

	"""A Japanese house: siding panels, sliding windows, a small balcony, the air conditioner outside."""
	skin = g[ 'ttiles' ]
	if col == 'entrance':
		hole_wall( skin, [ ( 1.2, 2.3, 0, 2.2 ) ] )
		C.paint( g[ 'wood' ], 1.2, 2.3, 0, 2.2, - 0.4 )
		C.paint( g[ 'pane' ], 2.0, 2.2, 0.2, 2.0, - 0.39 )
		C.paint( g[ 'steel' ], 1.35, 1.39, 0.8, 1.6, - 0.35 )
		C.paint( g[ 'white' ], 0.9, 2.6, 2.35, 2.5, 0.8 )
		return
	if col == 'upper2':
		hole_wall( skin, [ ( 1.4, 2.2, 1.35, 2.1 ) ] )
		frame( 1.4, 2.2, 1.35, 2.1, g[ 'steel' ], g[ 'pane' ], 0.08, 0.05, 2 )
		ac( 2.6, 0.1 )
		return
	if col == 'ground':
		hole_wall( skin, [ ( 0.8, 2.8, 0.15, 2.15 ) ] )
		frame( 0.8, 2.8, 0.15, 2.15, g[ 'dark' ], g[ 'pane' ], 0.08, 0.05, 2 )
		C.paint( g[ 'steel' ], 0.7, 2.9, 2.15, 2.4, 0.12 )
		return
	hole_wall( skin, [ ( 0.9, 2.7, 0.5, 2.2 ) ] )
	frame( 0.9, 2.7, 0.5, 2.2, g[ 'dark' ], g[ 'pane' ], 0.08, 0.05, 2 )
	C.paint( g[ 'wood' ], 0.5, 3.1, 0.0, 1.0, 0.5 )
	C.paint( g[ 'dark' ], 0.5, 3.1, 1.0, 1.06, 0.52 )


def house_timber( col, rng ):

	"""Painted boards upright, white round the windows: Scandinavia and New England's barns and cottages."""
	skin = g[ 'tupright' ]
	if col == 'entrance':
		hole_wall( skin, [ ( 1.3, 2.3, 0, 2.15 ) ] )
		C.paint( g[ 'adoor' ], 1.3, 2.3, 0, 2.15, - 0.08 )
		C.paint( g[ 'pane' ], 1.5, 2.1, 1.3, 1.95, - 0.07 )
		surround( 1.3, 2.3, 0, 2.15, g[ 'trim' ], 0.13, 0.05, 0.12, 0 )
		return
	if col == 'upper2':
		wall( skin )
		return
	hole_wall( skin, [ ( 1.1, 2.5, 0.85, 2.3 ) ] )
	frame( 1.1, 2.5, 0.85, 2.3, g[ 'trim' ], g[ 'pane' ], 0.08, 0.07, 2, ( 1.8, ) )
	surround( 1.1, 2.5, 0.85, 2.3, g[ 'trim' ], 0.13, 0.05, 0.08, 0.13 )


def chalet( col, rng ):

	"""The Alps: white plaster below, dark timber above with a balcony right across, shutters and flower boxes."""
	if col in ( 'ground', 'entrance' ):
		o = [ ( 1.35, 2.25, 0.85, 2.05 ) ] if col == 'ground' else [ ( 1.3, 2.3, 0, 2.15 ) ]
		hole_wall( g[ 'render' ], o )
		if col == 'ground':
			frame( 1.35, 2.25, 0.85, 2.05, g[ 'trim' ], g[ 'pane' ], 0.2, 0.06, 2, ( 1.45, ) )
			shutters( 1.35, 2.25, 0.85, 2.05, 0.42 )
		else:
			C.paint( g[ 'timber' ], 1.3, 2.3, 0, 2.15, - 0.18 )
			C.paint( g[ 'pane' ], 1.55, 2.05, 1.2, 1.9, - 0.17 )
		C.paint( g[ 'plinth' ], 0, 1.3, 0, 0.5, 0.05 )
		C.paint( g[ 'plinth' ], 2.3, W, 0, 0.5, 0.05 )
		return
	o = [ ( 0.75, 1.45, 0.75, 2.05 ), ( 2.15, 2.85, 0.75, 2.05 ) ]
	hole_wall( g[ 'timber' ], o )
	for x0, x1, z0, z1 in o:
		frame( x0, x1, z0, z1, g[ 'trim' ], g[ 'pane' ], 0.12, 0.06, 2, ( 1.4, ) )
		shutters( x0, x1, z0, z1, 0.3 )
	if col == 'upper':
		C.paint( g[ 'wood' ], 0, W, 0, 0.14, 0.9 )
		C.paint( g[ 'timber' ], 0, W, 0.18, 0.95, 0.86, lambda u, v: ( u / 0.12 ) % 1 < 0.72 )
		C.paint( g[ 'wood' ], 0, W, 0.93, 1.03, 0.9 )
		for a in ( 0.6, 2.0 ):
			C.paint( Kind( 'flowers', hexc( '#b3363c' ), pattern = 'grain' ), a, a + 1.0, 0.98, 1.16, 0.95 )


def glass_fins( col, rng ):

	"""A new office tower: clear grey glass floor to ceiling, slim upright fins, a thin line at each floor."""
	if col in ( 'ground', 'entrance' ):
		C.paint( g[ 'shopglass' ], 0, W, 0, H, - 0.2 )
		for i in range( 5 ):
			C.paint( g[ 'dark' ], i * 0.9 - 0.03, i * 0.9 + 0.03, 0, H, - 0.12 )
		C.paint( g[ 'dark' ], 0, W, 2.75, H, 0 )
		if col == 'entrance':
			C.paint( g[ 'steel' ], 0.4, 3.2, 2.5, 2.7, 1.2 )
			for x in ( 1.7, 1.86 ):
				C.paint( g[ 'steel' ], x, x + 0.04, 0.7, 1.4, - 0.1 )
		return
	C.paint( k( 'greyglass', '#3a474d', glass = 1 ), 0, W, 0, H, 0 )
	C.paint( k( 'greyspandrel', '#2b3438', glass = 0.75 ), 0, W, 0, 0.62, 0.002 )
	C.paint( g[ 'steel' ], 0, W, 0, 0.05, 0.03 )
	C.paint( g[ 'cladding' ], 0, W, 0.6, 0.64, 0.02 )
	for i in range( 4 ):
		C.paint( g[ 'steel' ], i * 0.9 - 0.025, i * 0.9 + 0.025, 0, H, 0.22 )
	C.paint( g[ 'steel' ], W - 0.025, W + 0.025, 0, H, 0.22 )


def rough_brick( col, rng ):

	"""Unplastered brick in a concrete frame, tin and mismatched windows: how much of the world builds its own."""
	b = g[ 'tbrick' ]
	if col in ( 'ground', 'entrance' ):
		hole_wall( g[ 'render' ], [ ( 0.5, 3.1, 0, 2.4 ) ] )
		C.paint( g[ 'aflat' ], 0.5, 3.1, 0, 2.4, - 0.1 )
		for z in np.arange( 0.05, 2.4, 0.13 ):
			C.paint( g[ 'aflat' ], 0.5, 3.1, z, z + 0.1, - 0.07 )
		if col == 'entrance':
			C.paint( g[ 'dark' ], 1.0, 2.0, 0, 2.1, - 0.06 )
		return
	o = [ ( 1.0, 2.4, 0.9, 2.2 ) ] if col == 'upper' else []
	hole_wall( b, o )
	for q in o:
		frame( *q, g[ 'steel' ], g[ 'panedark' ], 0.1, 0.05, 2 )
	C.paint( g[ 'plinth' ], 0, W, 0, 0.26, 0.02 )
	for x in ( 0, W ):
		C.paint( g[ 'plinth' ], x - 0.14, x + 0.14, 0, H, 0.02 )


# --- New York's own (from photos: scripts/new-york/) ------------------------------------------------

def mies( col, rng ):

	"""The Seagram's children: a metal and glass wall, slim I-beams running up it, a metal panel at each floor. The metal takes the colour."""
	m = k( 'tmetal', '#f1f0ee', tint = 1 )
	low = k( 'tmetaldark', '#b9b8b6', tint = 1 )
	if col in ( 'ground', 'entrance' ):
		# A lobby set back behind the columns the tower stands on.
		C.paint( g[ 'shopglass' ], 0, W, 0, H, - 0.7 )
		for i in range( 4 ):
			C.paint( m, i * 1.2 - 0.03, i * 1.2 + 0.03, 0, H, - 0.62 )
		C.paint( g[ 'plinth' ], 0, W, 0, 0.12, - 0.6 )
		for x in ( 0, W ):
			C.paint( m, x - 0.36, x + 0.36, 0, H, 0.0 )
			C.paint( low, x - 0.02, x + 0.02, 0, H, 0.03 )
		C.paint( m, 0, W, 2.78, H, 0.02 )
		if col == 'entrance':
			C.paint( m, 0.5, 3.1, 2.3, 2.42, 0.7 )
			for x in ( 1.68, 1.88 ):
				C.paint( g[ 'steel' ], x, x + 0.04, 0.7, 1.5, - 0.58 )
		return
	C.paint( g[ 'pane' ], 0, W, 0, H, 0 )
	C.paint( low, 0, W, 0, 0.72, 0.012 )
	C.paint( m, 0, W, 0.7, 0.78, 0.04 )
	C.paint( m, 0, W, 0, 0.06, 0.04 )
	for i in range( 3 ):
		x = i * 1.8
		C.paint( m, x - 0.055, x + 0.055, 0, H, 0.05 )
		C.paint( m, x - 0.022, x + 0.022, 0, H, 0.17 )
		C.paint( m, x - 0.07, x + 0.07, 0, H, 0.06 )


def piers_glass( col, rng ):

	"""Sixth Avenue: flat stone piers running the whole height, strips of dark glass and dark panels between them."""
	stone = k( 'tslab', '#f2eee7', pattern = 'bigstone', tint = 1 )
	if col in ( 'ground', 'entrance' ):
		C.paint( g[ 'shopglass' ], 0, W, 0, H, - 0.6 )
		for x in ( 1.28, 1.8, 2.32 ):
			C.paint( g[ 'bronze' ], x - 0.03, x + 0.03, 0, H, - 0.5 )
		C.paint( g[ 'bronze' ], 0, W, 2.62, 2.74, - 0.45 )
		if col == 'entrance':
			C.paint( g[ 'bronze' ], 0.5, 3.1, 2.45, 2.66, 0.5 )
	else:
		C.paint( g[ 'panedark' ], 0, W, 0, H, - 0.24 )
		C.paint( k( 'spandrel', '#23272a', glass = 0.6 ), 0, W, 0, 0.95, - 0.225 )
		C.paint( g[ 'bronze' ], 0, W, 0.93, 0.99, - 0.19 )
		C.paint( g[ 'bronze' ], 1.77, 1.83, 0, H, - 0.18 )
	for x in ( 0, W ):
		C.paint( stone, x - 0.72, x + 0.72, 0, H, 0.12 )


def ribbon( col, rng ):

	"""Strip windows right round, and smooth bands of brick, stone or metal between them."""
	band = k( 'tband', '#f1eee8', pattern = 'render', tint = 1 )
	if col in ( 'ground', 'entrance' ):
		hole_wall( band, [ ( 0.12, 3.48, 0, 2.6 ) ] )
		C.paint( band, 0.12, 3.48, 0, 0.36, - 0.08 )
		frame( 0.12, 3.48, 0 if col == 'entrance' else 0.35, 2.6, g[ 'dark' ], g[ 'shopglass' ], 0.22 if col == 'ground' else 0.05, 0.07, 3, ( 2.1, ) )
		if col == 'entrance':
			C.paint( g[ 'steel' ], 0.3, 3.3, 2.5, 2.72, 1.0 )
		return
	C.paint( band, 0, W, 0, H, 0 )
	s = C.span( 0, W, 1.12, 2.86 )
	C.h[ s ] = - 0.3
	C.paint( g[ 'pane' ], 0, W, 1.12, 2.86, - 0.16 )
	for i in range( 5 ):
		C.paint( g[ 'steel' ], i * 0.9 - 0.025, i * 0.9 + 0.025, 1.12, 2.86, - 0.12 )
	C.paint( g[ 'steel' ], 0, W, 2.36, 2.41, - 0.125 )
	C.paint( g[ 'steel' ], 0, W, 1.12, 1.18, - 0.11 )
	C.paint( band, 0, W, 1.04, 1.13, 0.05 )
	for x in ( 0, 1.8 ):
		C.paint( k( 'joint', '#8a867f', tint = 0.6 ), x - 0.008, x + 0.008, 0, 1.04, 0.001 )
	if not C.dx and not C.dz:
		C.drip.append( ( 0, W, 1.04 ) )


def white_brick( col, rng ):

	"""The apartment houses of the sixties: glazed brick, wide low windows with an air conditioner under them."""
	b = g[ 'tbrick' ]
	if col in ( 'ground', 'entrance' ):
		skin = k( 'tpolished', '#d8d4cc', pattern = 'bigstone', tint = 0.5 )
		hole_wall( skin, [ ( 0.4, 3.2, 0 if col == 'entrance' else 0.6, 2.5 ) ] )
		frame( 0.4, 3.2, 0 if col == 'entrance' else 0.6, 2.5, g[ 'steel' ], g[ 'shopglass' ], 0.22, 0.06, 3 )
		if col == 'entrance':
			C.paint( g[ 'aflat' ], 0.9, 2.7, 2.5, 2.8, 1.6 )
		return
	o = [ ( 0.42, 2.62, 1.0, 2.62 ) ] if col == 'upper' else [ ( 0.35, 1.55, 1.0, 2.62 ), ( 2.05, 3.25, 1.0, 2.62 ) ]
	hole_wall( b, o )
	for x0, x1, z0, z1 in o:
		wide = x1 - x0 > 1.6
		frame( x0, x1, z0, z1, g[ 'steel' ], g[ 'pane' ], 0.14, 0.05, 1 )
		for x in ( ( x0 + 0.5, x1 - 0.5 ) if wide else ( ( x0 + x1 ) / 2, ) ):
			C.paint( g[ 'steel' ], x - 0.03, x + 0.03, z0, z1, - 0.09 )
		block( x0 - 0.05, x1 + 0.05, z0 - 0.07, z0, - 0.06, 0, g[ 'plinth' ], 'drip' )
		a = ( x0 + x1 ) / 2 - 0.36
		C.paint( g[ 'dark' ], a, a + 0.72, 0.34, 0.8, 0.012 )
		C.paint( k( 'acgrille', '#b9bab6', pattern = 'louvres' ), a + 0.03, a + 0.69, 0.37, 0.77, 0.03 )


def granite( col, rng ):

	"""Offices of the eighties: polished stone, square windows one to a bay, a shiny line round each."""
	stone = k( 'tgranite', '#efeae3', pattern = 'bigstone', tint = 1 )
	if col in ( 'ground', 'entrance' ):
		hole_wall( stone, [ ( 0.6, 3.0, 0, 2.8 ) ] )
		frame( 0.6, 3.0, 0 if col == 'entrance' else 0.4, 2.8, g[ 'bronze' ], g[ 'shopglass' ], 0.3, 0.09, 2, ( 2.15, ) )
		if col == 'ground':
			C.paint( stone, 0.6, 3.0, 0, 0.4, - 0.1 )
		else:
			C.paint( g[ 'bronze' ], 0.45, 3.15, 2.5, 2.75, 0.8 )
		C.paint( stone, 0, W, 2.98, 3.2, 0.08 )
		return
	o = ( 0.75, 2.85, 0.8, 2.7 )
	hole_wall( stone, [ o ] )
	frame( *o, g[ 'bronze' ], g[ 'pane' ], 0.22, 0.07, 2 )
	surround( *o, k( 'tgranitelight', '#ffffff', tint = 0.85 ), 0.09, 0.02, 0, 0 )
	C.paint( k( 'tgranitedark', '#a9a49d', pattern = 'render', tint = 0.9 ), 0, W, 0, 0.3, 0.02 )


def brownstone( col, rng ):

	"""A rowhouse a bay wide: brown stone, three tall windows with heavy hoods, a cornice on brackets. Its door is a floor up."""
	# (The steps up to it are real ones: src/drive-app/city/stoops.js. So the ground floor's tile is half as tall again as
	# the others, 5 m: the garden floor's low barred windows, then the parlour's. BROWN_SILL there is the 1.06 here.)
	stone, trim = k( 'tbrown', '#efe9e2', pattern = 'render', tint = 1 ), k( 'tbrowntrim', '#ffffff', pattern = 'render', tint = 0.95 )
	base = k( 'tbrownbase', '#e2dcd4', pattern = 'ashlar', tint = 1 )
	xs = [ ( 0.36, 0.98 ), ( 1.49, 2.11 ), ( 2.62, 3.24 ) ]
	if col in ( 'ground', 'entrance' ):
		door = col == 'ground'
		low = [ ( a, b, 0.22, 0.76 ) for a, b in xs[ : 2 if door else 3 ] ]
		high = [ ( a, b, 1.26, 2.62 ) for a, b in xs[ : 2 if door else 3 ] ]
		way = ( 2.5, 3.3, 1.06, 2.74 )
		hole_wall( stone, low + high + ( [ way ] if door else [] ) )
		# The garden floor's stone, round its windows.
		edges = [ 0 ] + [ v for q in low for v in ( q[ 0 ], q[ 1 ] ) ] + [ W ]
		for a, b in zip( edges[ 0::2 ], edges[ 1::2 ] ):
			C.paint( base, a, b, 0, 0.98, 0.05 )
		for q in low:
			C.paint( base, q[ 0 ], q[ 1 ], 0, 0.22, 0.05 )
			C.paint( base, q[ 0 ], q[ 1 ], 0.76, 0.98, 0.05 )
			frame( *q, g[ 'dark' ], g[ 'pane' ], 0.12, 0.05, 2 )
			rail( q[ 0 ] + 0.03, q[ 1 ] - 0.03, 0.22, 0.76, 0.04, 0.085 )
			block( q[ 0 ] - 0.06, q[ 1 ] + 0.06, 0.16, 0.22, - 0.1, 0, trim, 'drip' )
		C.paint( trim, 0, W, 0.96, 1.06, 0.13 )
		for q in high:
			frame( *q, g[ 'dark' ], g[ 'pane' ], 0.18, 0.055, 1, ( 1.94, ) )
			surround( *q, trim, 0.1, 0.06, 0.11, 0.08 )
			for x in ( q[ 0 ] - 0.13, q[ 1 ] + 0.03 ):
				C.paint( trim, x, x + 0.1, q[ 3 ] - 0.1, q[ 3 ] + 0.14, 0.14 )
		if door:
			# Two leaves with a pane in each, a light over them, and a hood on brackets.
			frame( 2.5, 3.3, 2.4, 2.74, g[ 'adoor' ], g[ 'pane' ], 0.2, 0.05, 1 )
			for a, b in ( ( 2.5, 2.895 ), ( 2.905, 3.3 ) ):
				C.paint( g[ 'adoor' ], a, b, 1.06, 2.4, - 0.2 )
				C.paint( g[ 'adoor' ], a + 0.07, b - 0.07, 1.16, 1.46, - 0.17 )
				C.paint( g[ 'dark' ], a + 0.07, b - 0.07, 1.56, 2.3, - 0.19 )
				C.paint( g[ 'pane' ], a + 0.1, b - 0.1, 1.59, 2.27, - 0.185 )
			C.paint( g[ 'steel' ], 2.86, 2.885, 1.66, 1.76, - 0.13 )
			for a, b in ( ( 2.33, 2.5 ), ( 3.3, 3.47 ) ):
				C.paint( trim, a, b, 1.06, 2.76, 0.1 )
				C.paint( trim, a - 0.02, b + 0.02, 1.06, 1.24, 0.13 )
				C.paint( trim, a + 0.02, b - 0.02, 2.56, 2.84, 0.24 )
			C.paint( trim, 2.33, 3.47, 2.74, 2.86, 0.12 )
			C.paint( trim, 2.26, 3.54, 2.84, 2.92, 0.3 )
			C.paint( trim, 2.23, 3.57, 2.92, 2.98, 0.36 )
		C.paint( trim, 0, W, 3.06, 3.17, 0.1 )
		return
	if col == 'noble':
		# One whose steps were taken away: the door at the sidewalk.
		o = [ ( a, b, 0.78, 2.42 ) for a, b in xs[ : 2 ] ]
		hole_wall( stone, o + [ ( 2.5, 3.3, 0, 2.5 ) ] )
		C.paint( base, 0, 2.38, 0, 0.62, 0.05 )
		C.paint( base, 3.42, W, 0, 0.62, 0.05 )
		C.paint( trim, 0, 2.38, 0.6, 0.68, 0.09 )
		C.paint( trim, 3.42, W, 0.6, 0.68, 0.09 )
		for q in o:
			frame( *q, g[ 'dark' ], g[ 'pane' ], 0.18, 0.055, 1, ( 1.6, ) )
			surround( *q, trim, 0.1, 0.05, 0.1, 0.08 )
			rail( q[ 0 ] + 0.02, q[ 1 ] - 0.02, 0.8, 2.4, 0.03, 0.1 )
		C.paint( g[ 'adoor' ], 2.5, 3.3, 0, 2.05, - 0.2 )
		C.paint( g[ 'dark' ], 2.62, 3.18, 0.9, 1.9, - 0.19 )
		C.paint( g[ 'pane' ], 2.65, 3.15, 0.93, 1.87, - 0.185 )
		C.paint( g[ 'adoor' ], 2.62, 3.18, 0.16, 0.7, - 0.17 )
		frame( 2.5, 3.3, 2.05, 2.5, g[ 'adoor' ], g[ 'pane' ], 0.2, 0.05, 1 )
		surround( 2.5, 3.3, 0, 2.5, trim, 0.13, 0.1, 0.16, 0 )
		C.paint( trim, 0, W, 2.98, 3.14, 0.1 )
		return
	o = [ ( a, b, 0.62, 2.62 ) for a, b in xs ]
	hole_wall( stone, o )
	for q in o:
		frame( *q, g[ 'dark' ] if col == 'upper' else g[ 'whiteframe' ], g[ 'pane' ], 0.18, 0.06, 1, ( 1.6, ) )
		surround( *q, trim, 0.11, 0.06, 0.12 if col != 'upper2' else 0.0, 0.09 )
	if col == 'upper2':
		ac( xs[ 1 ][ 0 ] - 0.05, 0.62 )
	if col == 'top':
		cornice( 2.86, 3.2, 0.5, k( 'browncornice', '#4a382c', pattern = 'render' ), 4, 0.45 )


def cast_iron( col, rng ):

	"""SoHo: a painted iron front, slim columns and big arched windows, a ledge at every floor."""
	p = k( 'tiron', '#f6f4ef', pattern = 'render', tint = 1 )
	xs = ( ( 0.2, 1.6 ), ( 2.0, 3.4 ) )
	if col in ( 'ground', 'entrance' ):
		C.paint( p, 0, W, 0, H, - 0.32 )
		for i, ( a, b ) in enumerate( xs ):
			door = col == 'entrance' and i
			frame( a, b, 0 if door else 0.5, 2.72, g[ 'aflat' ], g[ 'shopglass' ], 0.26, 0.07, 2, ( 2.2, ) )
			if not door:
				C.paint( g[ 'aflat' ], a, b, 0, 0.5, - 0.18 )
	else:
		C.paint( p, 0, W, 0, H, - 0.32 )
		for a, b in xs:
			C.paint( p, a - 0.05, b + 0.05, 0.2, 0.52, - 0.1 )
			C.paint( p, a + 0.12, b - 0.12, 0.26, 0.46, - 0.06 )
			frame( a, b, 0.52, 2.66, g[ 'aflat' ], g[ 'pane' ], 0.26, 0.06, 2, ( 1.6, ) )
			if col != 'upper2':
				arch( p, a, b, 2.1, 2.7, - 0.1 )
	for x in ( 0, 1.8, W ):
		C.paint( p, x - 0.2, x + 0.2, 0, H, - 0.12 )
		cyl( x, 0.35, 2.56, 0.0, 0.12, p )
		C.paint( p, x - 0.17, x + 0.17, 0.12, 0.36, 0.13 )
		C.paint( p, x - 0.18, x + 0.18, 2.54, 2.74, 0.15 )
		C.paint( p, x - 0.13, x + 0.13, 2.46, 2.56, 0.12 )
	if col == 'top':
		cornice( 2.72, 3.2, 0.62, p, 5, 0.3 )
	else:
		cornice( 2.76, 3.0, 0.24, p, 3 )
		C.paint( p, 0, W, 3.0, H, 0.02 )


def prewar( col, rng ):

	"""The big apartment houses of the twenties: brick over a stone base, paired sash windows, a carved stone cornice."""
	b, stone = g[ 'tbrick' ], k( 'limestone', '#cfc5b1', pattern = 'bigstone' )
	if col in ( 'ground', 'entrance' ):
		o = [ ( 0.55, 1.45, 0.75, 2.55 ), ( 2.15, 3.05, 0.75, 2.55 ) ] if col == 'ground' else [ ( 0.95, 2.65, 0, 2.6 ) ]
		hole_wall( stone, o )
		for q in o:
			if col == 'ground':
				frame( *q, g[ 'dark' ], g[ 'pane' ], 0.18, 0.06, 1, ( 1.65, ) )
				surround( *q, stone, 0.1, 0.05, 0, 0.1 )
			else:
				frame( *q, g[ 'iron' ], g[ 'shopglass' ], 0.3, 0.09, 2, ( 2.1, ) )
				surround( *q, stone, 0.2, 0.12, 0.16, 0 )
				C.paint( g[ 'aflat' ], 1.0, 2.6, 2.2, 2.62, 2.0 )
		C.paint( stone, 0, W, 2.96, 3.2, 0.1 )
		return
	o = [ ( 0.34, 1.02, 0.8, 2.5 ), ( 1.14, 1.82, 0.8, 2.5 ), ( 2.5, 3.18, 0.8, 2.5 ) ] if col != 'upper2' else [ ( 0.42, 1.1, 0.8, 2.5 ), ( 1.78, 2.46, 0.8, 2.5 ), ( 2.58, 3.26, 0.8, 2.5 ) ]
	hole_wall( b, o )
	for i, q in enumerate( o ):
		frame( *q, g[ 'dark' ] if col == 'top' else g[ 'whiteframe' ], g[ 'pane' ], 0.14, 0.05, 1, ( 1.65, ) )
		C.paint( g[ 'dark' ] if col == 'top' else g[ 'whiteframe' ], ( q[ 0 ] + q[ 1 ] ) / 2 - 0.018, ( q[ 0 ] + q[ 1 ] ) / 2 + 0.018, 1.65, 2.5, - 0.1 )
		block( q[ 0 ] - 0.06, q[ 1 ] + 0.06, 0.7, 0.8, - 0.07, 0, stone, 'drip' )
		C.paint( b, q[ 0 ] - 0.06, q[ 1 ] + 0.06, 2.5, 2.7, 0.015 )
	if col == 'upper2':
		C.paint( g[ 'acwhite' ], 0.46, 1.06, 0.82, 1.2, 0.25 )
		C.paint( g[ 'dark' ], 0.52, 1.0, 0.87, 1.15, 0.255 )
	if col == 'top':
		C.paint( stone, 0, W, 0, 0.3, 0.07 )
		cornice( 2.76, 3.2, 0.42, stone, 4, 0.3 )


def gothic( col, rng ):

	"""Woolworth's kind: cream terracotta, bundles of slim ribs running up, tracery over each pair of windows."""
	t, light = k( 'tterra', '#f4efe5', pattern = 'render', tint = 1 ), k( 'tterralight', '#ffffff', pattern = 'render', tint = 0.92 )
	if col in ( 'ground', 'entrance' ):
		hole_wall( k( 'tterrabase', '#efe9dd', pattern = 'bigstone', tint = 1 ), [ ( 0.55, 3.05, 0, 2.7 ) ] )
		frame( 0.55, 3.05, 0 if col == 'entrance' else 0.45, 2.7, g[ 'bronze' ], g[ 'shopglass' ], 0.3, 0.08, 3, ( 1.9, ) )
		if col == 'ground':
			C.paint( t, 0.55, 3.05, 0, 0.45, - 0.08 )
		arch( light, 0.55, 3.05, 1.95, 2.7, - 0.06 )
		C.paint( light, 0, W, 2.9, 3.2, 0.12 )
	else:
		C.paint( t, 0, W, 0, H, - 0.12 )
		for a, b in ( ( 0.42, 1.62 ), ( 1.98, 3.18 ) ):
			C.paint( g[ 'pane' ], a, b, 0.85, 2.7, - 0.1 )
			s = C.span( a, b, 0.85, 2.7 )
			C.h[ s ] = np.where( C.mask[ s ][ ..., 0 ] > 0.5, - 0.28, C.h[ s ] )
			frame( a, b, 0.85, 2.7, g[ 'bronze' ], g[ 'pane' ], 0.28, 0.05, 2, ( 1.8, ) )
			C.paint( light, a, b, 0.0, 0.8, - 0.06 )
			for i in range( 4 ):
				x = a + 0.15 + i * 0.3
				C.paint( t, x - 0.1, x + 0.1, 0.12, 0.66, - 0.02, lambda u, v, x = x: ( ( u - x ) / 0.1 ) ** 2 + ( ( v - 0.2 ) / 0.46 ) ** 2 < 1 )
			if col in ( 'upper2', 'top' ):
				mid = ( a + b ) / 2
				for c, d in ( ( a, mid ), ( mid, b ) ):
					arch( light, c, d, 2.2, 2.7, - 0.1 )
	for x, r, out in ( ( 0, 0.3, 0.06 ), ( 1.8, 0.13, 0.03 ), ( W, 0.3, 0.06 ) ):
		if col in ( 'ground', 'entrance' ) and x == 1.8:
			continue
		C.paint( t, x - r, x + r, 0, H, out - 0.06 )
		for d in ( ( - 0.2, 0, 0.2 ) if r > 0.2 else ( 0, ) ):
			cyl( x + d, 0, H, - out, 0.07, light )
	if col == 'top':
		C.paint( light, 0, W, 2.84, 3.2, 0.1 )
		for i in range( 6 ):
			C.paint( light, i * 0.6 + 0.12, i * 0.6 + 0.48, 2.5, 3.2, 0.2, lambda u, v, x = i * 0.6 + 0.3: ( v - 2.5 ) / 0.7 > np.abs( u - x ) / 0.18 * 0.6 )


def eggcrate( col, rng ):

	"""A deep grid of pale concrete, a window at the back of each square."""
	c = k( 'tcast', '#f3f1ec', pattern = 'concrete', tint = 1 )
	if col in ( 'ground', 'entrance' ):
		C.paint( g[ 'shopglass' ], 0, W, 0, H, - 0.9 )
		for i in range( 4 ):
			C.paint( g[ 'dark' ], i * 1.2 - 0.03, i * 1.2 + 0.03, 0, H, - 0.82 )
		for x in ( 0, W ):
			C.paint( c, x - 0.38, x + 0.38, 0, H, 0.05 )
		C.paint( c, 0, W, 2.8, H, 0.05 )
		if col == 'entrance':
			C.paint( g[ 'steel' ], 0.6, 3.0, 2.35, 2.5, 0.5 )
		return
	hole_wall( c, [ ( 0.36, 3.24, 0.42, 2.84 ) ], depth = 0.42 )
	frame( 0.36, 3.24, 0.42, 2.84, g[ 'dark' ], g[ 'pane' ], 0.42, 0.07, 2 if col == 'upper2' else 1 )
	C.paint( c, 0.36, 3.24, 0.42, 0.56, - 0.2 )


def rockefeller( col, rng ):

	"""The slabs of the thirties: narrow limestone piers without a break from street to sky, windows and cast aluminium panels in the slots."""
	stone = k( 'tlime', '#f4efe6', pattern = 'bigstone', tint = 1 )
	metal = k( 'castmetal', '#6f7270', pattern = 'render' )
	if col in ( 'ground', 'entrance' ):
		hole_wall( stone, [ ( 0.5, 3.1, 0, 2.7 ) ] )
		frame( 0.5, 3.1, 0 if col == 'entrance' else 0.45, 2.7, g[ 'bronze' ], g[ 'shopglass' ], 0.26, 0.08, 4, ( 2.05, ) )
		if col == 'entrance':
			C.paint( g[ 'bronze' ], 0.4, 3.2, 2.5, 2.72, 0.7 )
		else:
			C.paint( stone, 0.5, 3.1, 0, 0.45, - 0.08 )
		C.paint( stone, 0, W, 2.94, 3.2, 0.06 )
		return
	C.paint( stone, 0, W, 0, H, - 0.4 )
	for a, b in ( ( 0.36, 1.44 ), ( 2.16, 3.24 ) ):
		C.paint( metal, a, b, 0, 0.98, - 0.2 )
		for i in range( 4 ):
			C.paint( metal, a + 0.1 + i * 0.25, a + 0.2 + i * 0.25, 0.1, 0.86, - 0.16 )
		frame( a, b, 0.98, H, g[ 'steel' ], g[ 'pane' ], 0.26, 0.05, 1, ( 2.1, ) )
		C.paint( stone, a, b, 0.94, 1.0, - 0.1 )
	for x, r, out in ( ( 0, 0.36, 0.12 ), ( 1.8, 0.36, 0.06 ), ( W, 0.36, 0.12 ) ):
		C.paint( stone, x - r, x + r, 0, H, out )
	if col == 'top':
		C.paint( stone, 0, W, 2.5, H, 0.02 )
		for x in ( 0, 1.8, W ):
			C.paint( stone, x - 0.24, x + 0.24, 2.3, H, 0.2 )
		C.paint( stone, 0, W, 3.08, H, 0.16 )


def theatre( col, rng ):

	"""Broadway's houses: a wide wall of brick and terracotta with hardly a window, a lit canopy and poster cases at the pavement."""
	b, trim = g[ 'tbrick' ], g[ 'ttrim' ]
	if col in ( 'ground', 'entrance' ):
		C.paint( trim, 0, W, 0, H, 0 )
		s = C.span( 0.3, 3.3, 0, 2.35 )
		C.h[ s ] = - 0.3
		if col == 'entrance':
			frame( 0.3, 3.3, 0, 2.35, g[ 'steel' ], g[ 'shopglass' ], 0.28, 0.07, 4, ( 2.05, ) )
		else:
			C.paint( g[ 'aflat' ], 0.3, 3.3, 0, 2.35, - 0.28 )
			for x in ( 0.5, 1.9 ):
				C.paint( g[ 'steel' ], x, x + 1.2, 0.5, 2.1, - 0.2 )
				C.paint( g[ 'shopglass' ], x + 0.07, x + 1.13, 0.57, 2.03, - 0.19 )
		lamp = k( 'lamp', '#fff1cc' )
		C.paint( g[ 'dark' ], 0, W, 2.4, 3.05, 1.6 )
		C.paint( g[ 'white' ], 0, W, 2.5, 2.95, 1.62 )
		for i in range( 18 ):
			for z in ( 2.44, 3.0 ):
				C.paint( lamp, i * 0.2 + 0.07, i * 0.2 + 0.13, z - 0.03, z + 0.03, 1.66 )
		return
	if col != 'upper2':
		C.paint( b, 0, W, 0, H, 0 )
	for x in ( 0, W ):
		C.paint( trim, x - 0.3, x + 0.3, 0, H, 0.12 )
	if col == 'upper2':
		o = ( 1.15, 2.45, 0.6, 2.7 )
		hole_wall( b, [ o ] )
		frame( *o, g[ 'aflat' ], g[ 'pane' ], 0.18, 0.06, 2, ( 1.9, ) )
		surround( *o, trim, 0.14, 0.07, 0.16, 0.1 )
	else:
		C.paint( trim, 0.7, 2.9, 0.35, 2.85, 0.04 )
		C.paint( b, 0.82, 2.78, 0.47, 2.73, 0.045 )
	if col == 'top':
		cornice( 2.7, 3.2, 0.6, trim, 5, 0.36 )


# San Francisco's: rows of wooden houses 7.6 m wide, a garage below, a bay window up the front (city/fronts.js builds
# the bays out from the wall: `bay` is one opened out flat, its left side, its face and its right side).

def sash( x0, x1, z0, z1, kind = None, back = 0.12, wide = 0.055, up = 1, meet = 0.5 ):

	"""A sash window: the upper half stands a little out from the lower one."""
	kind = kind or g[ 'trim' ]
	frame( x0, x1, z0, z1, kind, g[ 'pane' ], back, wide, up, () )
	mid = z0 + ( z1 - z0 ) * meet
	C.paint( kind, x0, x1, mid - 0.035, mid + 0.035, - back + 0.07 )


def turned( x, z0, z1, r, kind, y = 0.0 ):

	"""A little turned column, on a block, with a cap."""
	C.paint( kind, x - r, x + r, z0, z1, lambda u, v: y + np.sqrt( np.maximum( r * r - ( u - x ) ** 2, 0 ) ) * ( 0.8 + 0.2 * np.abs( np.cos( ( v - z0 ) * 5 ) ) ) )
	for a, b, w in ( ( z0, z0 + 0.12, 1.35 ), ( z1 - 0.1, z1, 1.45 ), ( z0 + ( z1 - z0 ) * 0.38, z0 + ( z1 - z0 ) * 0.38 + 0.05, 1.2 ) ):
		C.paint( kind, x - r * w, x + r * w, a, b, y + r * 1.15 )


def brackets( x0, x1, z0, z1, out, kind, step = 0.36, wide = 0.08 ):

	n = max( 1, round( ( x1 - x0 ) / step ) )
	for i in range( n ):
		x = x0 + ( i + 0.5 ) * ( x1 - x0 ) / n
		C.paint( kind, x - wide / 2, x + wide / 2, z0, z1, lambda u, v: out * ( 0.35 + 0.65 * np.clip( ( v - z0 ) / ( z1 - z0 ), 0, 1 ) ** 0.6 ) )


def panel( x0, x1, z0, z1, frame_, inner, out = 0.04, rim = 0.05 ):

	C.paint( frame_, x0, x1, z0, z1, out )
	C.paint( inner, x0 + rim, x1 - rim, z0 + rim, z1 - rim, out + 0.002 )
	C.paint( frame_, x0 + rim * 1.9, x1 - rim * 1.9, z0 + rim * 1.9, z1 - rim * 1.9, out + 0.02 )


def flight( x0, x1, up, back, n, kind, z0 = 0.0 ):

	"""Steps going back into a porch."""
	for i in range( n ):
		C.paint( kind, x0, x1, z0 + up * i / n, z0 + up * ( i + 1 ) / n - 0.03, - back * i / n )
		C.paint( g[ 'plinth' ], x0, x1, z0 + up * ( i + 1 ) / n - 0.03, z0 + up * ( i + 1 ) / n, - back * i / n + 0.02 )


def panelled( x0, x1, z0, z1, y, kind, up = 2, rows = ( 0.42, ), glass = 0.0 ):

	"""A panelled door, or a pair; `glass`: how much of its top is a light."""
	C.paint( kind, x0, x1, z0, z1, y )
	w = ( x1 - x0 ) / up
	for i in range( up ):
		a, b = x0 + i * w + 0.09, x0 + ( i + 1 ) * w - 0.09
		edges = [ z0 + 0.12, *( z0 + ( z1 - z0 ) * r for r in rows ), z1 - 0.1 ]
		for j in range( len( edges ) - 1 ):
			lit = glass and j == len( edges ) - 2
			C.paint( g[ 'pane' ] if lit else kind, a, b, edges[ j ] + 0.05, edges[ j + 1 ] - 0.02, y + ( 0.004 if lit else - 0.035 ), None )
			if lit:
				C.paint( g[ 'pane' ], a, b, edges[ j ] + 0.05, edges[ j + 1 ] - 0.02, y + 0.005 )
		if i:
			C.paint( kind, x0 + i * w - 0.012, x0 + i * w + 0.012, z0, z1, y + 0.02 )
	C.paint( k( 'brass', '#b08d4a' ), ( x0 + x1 ) / 2 - 0.11, ( x0 + x1 ) / 2 - 0.05, z0 + ( z1 - z0 ) * 0.42, z0 + ( z1 - z0 ) * 0.47, y + 0.06 )


def roller( x0, x1, top, kind, back = 0.18, rows = 4, cols = 4, lights = True, planks = False ):

	"""A garage door in its opening: panels in rows, the top one glazed; or upright planks."""
	C.paint( kind, x0, x1, 0, top, - back )
	if planks:
		n = round( ( x1 - x0 ) / 0.16 )
		for i in range( 1, n ):
			x = x0 + ( x1 - x0 ) * i / n
			C.paint( g[ 'dark' ], x - 0.006, x + 0.006, 0.04, top - 0.04, - back + 0.001 )
		for z in ( 0.2, top - 0.28 ):
			C.paint( kind, x0 + 0.05, x1 - 0.05, z, z + 0.12, - back + 0.03 )
	else:
		w, h = ( x1 - x0 ) / cols, top / rows
		for j in range( rows ):
			for i in range( cols ):
				a, c = x0 + i * w, j * h
				lit = lights and j == rows - 1
				C.paint( g[ 'trimshade' ], a + 0.07, a + w - 0.07, c + 0.07, c + h - 0.07, - back + 0.003 )
				C.paint( g[ 'pane' ] if lit else kind, a + 0.09, a + w - 0.09, c + 0.09, c + h - 0.09, - back + ( 0.004 if lit else 0.012 ) )
			C.paint( g[ 'dark' ], x0, x1, j * h - 0.006, j * h + 0.006, - back + 0.013 )
	C.paint( g[ 'steel' ], ( x0 + x1 ) / 2 - 0.1, ( x0 + x1 ) / 2 + 0.1, 0.78, 0.82, - back + 0.05 )


def sf_kinds():

	k( 'sboards', '#f6f6f3', pattern = 'boards', tint = 1 )
	k( 'smooth', '#f6f5f1', pattern = 'render', tint = 1 )
	k( 'trimshade', '#c9c6bf', pattern = 'render' )
	k( 'cream', '#eee7d6', pattern = 'render' )
	k( 'brass', '#b08d4a' )
	k( 'clay', '#a8694e', pattern = 'render' )
	k( 'terrazzo', '#a9a19a', pattern = 'render' )
	k( 'stucco', '#f6f3ec', pattern = 'render', tint = 1 )
	k( 'tstep', '#8f8378', pattern = 'render' )
	k( 'grille', '#22252a' )
	k( 'halftint', '#f3f1ec', pattern = 'render', tint = 0.55 )


def victorian( col, rng ):

	"""An Italianate or Queen Anne house: lap boards, tall sash windows under heavy hoods, a porch on columns, a bay window dressed all over."""
	sf_kinds()
	b, trim, second = g[ 'sboards' ], g[ 'trim' ], g[ 'aflat' ]
	belt = lambda: ( C.paint( trim, 0, W, 3.02, 3.2, 0.06 ), C.paint( trim, 0, W, 3.12, 3.2, 0.13 ), C.paint( second, 0, W, 2.94, 3.0, 0.03 ) )
	if col == 'garage':
		hole_wall( b, [ ( 0.55, 3.05, 0, 2.3 ) ] )
		roller( 0.55, 3.05, 2.3, g[ 'halftint' ], 0.16, 4, 4 )
		for a in ( 0.38, 3.05 ):
			C.paint( trim, a, a + 0.17, 0, 2.42, 0.05 )
			C.paint( trim, a - 0.03, a + 0.2, 0, 0.28, 0.07 )
		C.paint( trim, 0.32, 3.28, 2.3, 2.52, 0.06 )
		C.paint( trim, 0.26, 3.34, 2.5, 2.58, 0.13 )
		belt()
		return
	if col == 'entrance':
		# (The door stands back at the top of a few steps, under a porch on two columns.)
		hole_wall( b, [ ( 0.85, 2.75, 0, 2.62 ) ], depth = 1.4 )
		C.paint( g[ 'halftint' ], 0.85, 2.75, 0, 2.62, - 1.35 )
		flight( 0.85, 2.75, 0.62, 0.95, 4, g[ 'tstep' ] )
		panelled( 1.12, 2.48, 0.62, 2.2, - 1.25, g[ 'adoor' ], 2, ( 0.4, ), 1 )
		frame( 1.12, 2.48, 2.24, 2.56, trim, g[ 'pane' ], 1.25, 0.05, 1, () )
		for x in ( 0.98, 2.62 ):
			turned( x, 0.62, 2.5, 0.075, trim, 0.0 )
			C.paint( trim, x - 0.13, x + 0.13, 0, 0.62, 0.04 )
			C.paint( second, x - 0.08, x + 0.08, 0.1, 0.52, 0.045 )
		for a, s in ( ( 0.62, 1 ), ( 2.74, 1 ) ):
			C.paint( trim, a, a + 0.24, 0, 2.62, 0.05 )
		arch( trim, 1.06, 2.54, 2.28, 2.62, 0.03 )
		C.paint( trim, 0.55, 3.05, 2.6, 2.86, 0.16 )
		brackets( 0.62, 2.98, 2.5, 2.74, 0.24, trim, 0.4, 0.09 )
		C.paint( second, 0.7, 2.9, 2.68, 2.78, 0.165 )
		C.paint( trim, 0.46, 3.14, 2.84, 2.96, 0.34 )
		belt()
		return
	if col == 'ground':
		hole_wall( b, [ ( 1.25, 2.35, 0.95, 2.35 ) ] )
		sash( 1.25, 2.35, 0.95, 2.35, trim, 0.12, 0.05, 2 )
		surround( 1.25, 2.35, 0.95, 2.35, trim, 0.12, 0.05, 0.1, 0.09 )
		for x in np.arange( 1.32, 2.35, 0.13 ):
			C.paint( g[ 'grille' ], x - 0.009, x + 0.009, 0.95, 2.35, 0.02 )
		C.paint( trim, 0, W, 0, 0.3, 0.05 )
		belt()
		return
	if col == 'bay':
		# Its corners are posts, a panel under each window, a hood on brackets over it.
		o = [ ( 0.2, 0.7, 0.72, 2.55 ), ( 1.12, 1.72, 0.72, 2.55 ), ( 1.88, 2.48, 0.72, 2.55 ), ( 2.9, 3.4, 0.72, 2.55 ) ]
		hole_wall( trim, o )
		for q in o:
			sash( *q, trim, 0.1, 0.045 )
			C.paint( trim, q[ 0 ] - 0.05, q[ 1 ] + 0.05, q[ 2 ] - 0.08, q[ 2 ], 0.09 )
			panel( q[ 0 ] - 0.02, q[ 1 ] + 0.02, 0.2, 0.6, trim, second, 0.02, 0.05 )
			arch( trim, q[ 0 ], q[ 1 ], q[ 3 ] - 0.16, q[ 3 ], - 0.02 )
			C.paint( second, q[ 0 ] + 0.04, q[ 1 ] - 0.04, 2.63, 2.75, 0.03 )
		for x in ( 0.06, 0.84, 0.96, 1.8, 2.64, 2.76, 3.54 ):
			turned( x, 0.66, 2.62, 0.045, trim, 0.01 )
		C.paint( trim, 0, W, 2.78, 2.9, 0.1 )
		brackets( 0, W, 2.6, 2.8, 0.13, trim, 0.45, 0.07 )
		C.paint( trim, 0, W, 2.88, 2.96, 0.17 )
		C.paint( trim, 0, W, 0, 0.12, 0.09 )
		return
	if col == 'upper2':
		wall( b )
		belt()
		return
	q = ( 1.33, 2.27, 0.62, 2.45 )
	hole_wall( b, [ q ] )
	sash( *q, trim, 0.12, 0.06 )
	arch( trim, q[ 0 ], q[ 1 ], q[ 3 ] - 0.2, q[ 3 ], - 0.02 )
	surround( *q, trim, 0.13, 0.05, 0, 0.1 )
	panel( q[ 0 ] - 0.1, q[ 1 ] + 0.1, 0.14, 0.5, trim, second, 0.03, 0.05 )
	brackets( q[ 0 ] - 0.18, q[ 1 ] + 0.18, 2.4, 2.66, 0.2, trim, 1.2, 0.09 )
	C.paint( trim, q[ 0 ] - 0.24, q[ 1 ] + 0.24, 2.64, 2.72, 0.2 )
	C.paint( trim, q[ 0 ] - 0.28, q[ 1 ] + 0.28, 2.72, 2.79, 0.27 )
	belt()


def edwardian( col, rng ):

	"""Flats of 1905 to 1915: narrow boards, plain wide windows with one pane over another, dentils, a doorway with a flight behind it."""
	sf_kinds()
	b, trim, second = g[ 'smooth' ], g[ 'trim' ], g[ 'aflat' ]

	def belt():
		C.paint( trim, 0, W, 3.0, 3.2, 0.05 )
		C.paint( trim, 0, W, 3.1, 3.2, 0.12 )
		for x in np.arange( 0.06, W, 0.12 ):
			C.paint( trim, x - 0.03, x + 0.03, 3.02, 3.1, 0.095 )

	if col == 'garage':
		hole_wall( b, [ ( 0.5, 3.1, 0, 2.3 ) ] )
		roller( 0.5, 3.1, 2.3, g[ 'trim' ], 0.16, 4, 5, False )
		C.paint( trim, 0.38, 0.5, 0, 2.42, 0.04 )
		C.paint( trim, 3.1, 3.22, 0, 2.42, 0.04 )
		C.paint( trim, 0.38, 3.22, 2.3, 2.44, 0.05 )
		belt()
		return
	if col == 'entrance':
		# (Two flats' doors side by side at the top of marble steps, a pediment on consoles over them.)
		hole_wall( b, [ ( 0.75, 2.85, 0, 2.6 ) ], depth = 1.4 )
		C.paint( g[ 'cream' ], 0.75, 2.85, 0, 2.6, - 1.35 )
		flight( 0.75, 2.85, 0.7, 1.05, 5, g[ 'cream' ] )
		for a in ( 0.92, 1.88 ):
			panelled( a, a + 0.8, 0.7, 2.25, - 1.25, g[ 'adoor' ], 1, ( 0.4, ), 1 )
			frame( a, a + 0.8, 2.28, 2.55, trim, g[ 'pane' ], 1.25, 0.05, 1, () )
		for a in ( 0.5, 2.85 ):
			C.paint( trim, a, a + 0.25, 0, 2.66, 0.08 )
			C.paint( trim, a - 0.04, a + 0.29, 0, 0.3, 0.12 )
			C.paint( trim, a - 0.04, a + 0.29, 2.42, 2.56, 0.13 )
		C.paint( trim, 0.4, 3.2, 2.6, 2.84, 0.1 )
		for x in np.arange( 0.5, 3.15, 0.13 ):
			C.paint( trim, x - 0.035, x + 0.035, 2.72, 2.82, 0.17 )
		C.paint( trim, 0.32, 3.28, 2.84, 2.94, 0.3 )
		belt()
		return
	if col == 'ground':
		hole_wall( b, [ ( 1.1, 2.5, 1.0, 2.4 ) ] )
		sash( 1.1, 2.5, 1.0, 2.4, trim, 0.12, 0.05, 2 )
		surround( 1.1, 2.5, 1.0, 2.4, trim, 0.11, 0.04, 0, 0.09 )
		C.paint( trim, 0, W, 0, 0.45, 0.04 )
		belt()
		return
	if col == 'bay':
		o = [ ( 0.13, 0.77, 0.78, 2.55 ), ( 1.05, 2.55, 0.78, 2.55 ), ( 2.83, 3.47, 0.78, 2.55 ) ]
		hole_wall( trim, o )
		for q in o:
			sash( *q, trim, 0.1, 0.05, 1, 0.62 )
			C.paint( trim, q[ 0 ] - 0.06, q[ 1 ] + 0.06, q[ 2 ] - 0.08, q[ 2 ], 0.08 )
			C.paint( b, q[ 0 ] - 0.02, q[ 1 ] + 0.02, 0.2, 0.64, 0.004 )
			C.paint( trim, q[ 0 ] - 0.06, q[ 1 ] + 0.06, 2.6, 2.7, 0.05 )
		# A garland in the frieze.
		C.paint( b, 0, W, 2.74, 2.98, 0.01 )
		for x in ( 0.45, 1.3, 1.8, 2.3, 3.15 ):
			C.paint( trim, x - 0.22, x + 0.22, 2.75, 2.95, 0.03, lambda u, v, x = x: np.abs( v - 2.79 - ( ( u - x ) / 0.22 ) ** 2 * 0.12 ) < 0.03 )
		C.paint( trim, 0, W, 2.98, 3.12, 0.08 )
		for x in np.arange( 0.06, W, 0.12 ):
			C.paint( trim, x - 0.03, x + 0.03, 3.0, 3.08, 0.12 )
		C.paint( trim, 0, W, 3.12, 3.2, 0.16 )
		return
	if col == 'upper2':
		wall( b )
		belt()
		return
	q = ( 1.2, 2.4, 0.78, 2.5 )
	hole_wall( b, [ q ] )
	sash( *q, trim, 0.12, 0.055, 1, 0.6 )
	surround( *q, trim, 0.13, 0.05, 0, 0.1 )
	C.paint( trim, q[ 0 ] - 0.2, q[ 1 ] + 0.2, 2.63, 2.72, 0.12 )
	belt()


def marina( col, rng ):

	"""A stucco house of the twenties and thirties (the Marina, the Sunset): a garage, a stair in an arch, wide steel windows in a bay, a string of moulding."""
	sf_kinds()
	s, trim, second = g[ 'stucco' ], g[ 'ttrim' ], g[ 'aflat' ]
	steel = g[ 'trim' ]
	if col == 'garage':
		hole_wall( s, [ ( 0.55, 3.05, 0, 2.25 ) ] )
		roller( 0.55, 3.05, 2.25, g[ 'halftint' ], 0.22, 4, 4, True )
		# (Its top corners cut off, as these are.)
		for a, d in ( ( 0.55, 1 ), ( 3.05, - 1 ) ):
			C.paint( s, min( a, a + d * 0.4 ), max( a, a + d * 0.4 ), 1.9, 2.25, 0, lambda u, v, a = a, d = d: ( v - 1.9 ) / 0.35 > np.abs( u - a ) / 0.4 )
		C.paint( trim, 0, W, 2.98, 3.08, 0.05 )
		return
	if col == 'entrance':
		# (An arch, tiled steps going up behind it to the door.)
		hole_wall( s, [ ( 1.0, 2.6, 0, 2.62 ) ], depth = 1.5 )
		C.paint( g[ 'cream' ], 1.0, 2.6, 0, 2.62, - 1.45 )
		flight( 1.0, 2.6, 0.95, 1.3, 6, g[ 'clay' ] )
		arch( s, 1.0, 2.6, 1.95, 2.62 )
		C.paint( g[ 'adoor' ], 1.35, 2.25, 0.95, 2.55, - 1.4 )
		frame( 1.62, 1.98, 1.75, 2.2, g[ 'grille' ], g[ 'pane' ], 1.38, 0.04 )
		mid = 1.8
		C.paint( trim, 0.8, 2.8, 0, 2.9, 0.06, lambda u, v: ( ( ( u - mid ) / 0.98 ) ** 2 + ( np.maximum( v - 1.95, 0 ) / 0.86 ) ** 2 < 1 ) & ( ( ( u - mid ) / 0.8 ) ** 2 + ( np.maximum( v - 1.95, 0 ) / 0.67 ) ** 2 > 1 ) )
		for i in range( 9 ):
			C.paint( g[ 'grille' ], 1.0 + i * 0.2 - 0.012, 1.0 + i * 0.2 + 0.012, 0, 1.9, - 0.1 )
		C.paint( g[ 'grille' ], 1.0, 2.6, 1.86, 1.92, - 0.09 )
		C.paint( g[ 'brass' ], 2.92, 3.06, 1.85, 2.15, 0.12 )
		C.paint( trim, 0, W, 2.98, 3.08, 0.05 )
		return
	if col == 'ground':
		hole_wall( s, [ ( 1.3, 2.3, 1.1, 2.1 ) ] )
		frame( 1.3, 2.3, 1.1, 2.1, steel, g[ 'pane' ], 0.14, 0.05, 2 )
		for x in np.arange( 1.38, 2.3, 0.14 ):
			C.paint( g[ 'grille' ], x - 0.009, x + 0.009, 1.0, 2.2, 0.05 )
		C.paint( trim, 0, W, 2.98, 3.08, 0.05 )
		return
	if col == 'bay':
		o = [ ( 0.12, 0.78, 0.8, 2.45 ), ( 1.02, 2.58, 0.8, 2.45 ), ( 2.82, 3.48, 0.8, 2.45 ) ]
		hole_wall( s, o )
		for n, q in enumerate( o ):
			frame( *q, steel, g[ 'pane' ], 0.1, 0.045, 3 if n == 1 else 1, ( 2.02, ) )
			C.paint( trim, q[ 0 ] - 0.04, q[ 1 ] + 0.04, q[ 2 ] - 0.1, q[ 2 ], 0.07 )
		C.paint( trim, 0, W, 2.62, 2.7, 0.05 )
		C.paint( trim, 0, W, 0.06, 0.22, 0.05 )
		# A shield, or a swag, under the middle light.
		C.paint( trim, 1.5, 2.1, 0.34, 0.6, 0.04, lambda u, v: ( ( u - 1.8 ) / 0.3 ) ** 2 + ( ( v - 0.47 ) / 0.13 ) ** 2 < 1 )
		return
	if col == 'upper2':
		wall( s )
		return
	q = ( 1.15, 2.45, 0.85, 2.4 )
	hole_wall( s, [ q ] )
	frame( *q, steel, g[ 'pane' ], 0.14, 0.05, 2, ( 1.95, ) )
	arch( s, q[ 0 ], q[ 1 ], q[ 3 ] - 0.3, q[ 3 ] )
	C.paint( trim, q[ 0 ] - 0.1, q[ 1 ] + 0.1, q[ 2 ] - 0.1, q[ 2 ], 0.1 )
	rail( q[ 0 ] - 0.06, q[ 1 ] + 0.06, 0.8, 1.45, 0.22, 0.12, g[ 'grille' ] )


def sf_flats( col, rng ):

	"""Apartment houses of 1910 to 1930 (Nob Hill, the Tenderloin, the Marina's corners): stucco or brick over a stone base, windows in pairs, a big cornice."""
	sf_kinds()
	w_, base, trim = g[ 'tbrick' ], k( 'tbase', '#efe9de', pattern = 'bigstone', tint = 0.45 ), g[ 'cream' ]
	if col == 'ground':
		hole_wall( base, [ ( 0.45, 3.15, 0.55, 2.55 ) ] )
		sash( 0.45, 1.75, 0.55, 2.55, g[ 'dark' ], 0.16, 0.06, 2, 0.7 )
		sash( 1.85, 3.15, 0.55, 2.55, g[ 'dark' ], 0.16, 0.06, 2, 0.7 )
		C.paint( base, 1.75, 1.85, 0.55, 2.55, - 0.04 )
		C.paint( trim, 0, W, 2.9, 3.08, 0.1 )
		return
	if col == 'entrance':
		hole_wall( base, [ ( 0.85, 2.75, 0, 2.55 ) ], depth = 0.9 )
		C.paint( trim, 0.85, 2.75, 0, 2.55, - 0.85 )
		flight( 0.85, 2.75, 0.34, 0.4, 2, g[ 'cream' ] )
		frame( 1.0, 2.6, 0.34, 2.45, g[ 'bronze' ], g[ 'shopglass' ], 0.8, 0.07, 2, ( 1.95, ) )
		for a in ( 0.6, 2.75 ):
			C.paint( trim, a, a + 0.25, 0, 2.6, 0.1 )
		C.paint( trim, 0.5, 3.1, 2.56, 2.84, 0.14 )
		C.paint( trim, 0.42, 3.18, 2.8, 2.92, 0.26 )
		awning( 0.7, 2.9, 2.2, 2.5, 0.9, g[ 'awncloth' ] if 'awncloth' in g else k( 'awncloth', '#efefec', pattern = 'render', accent = 1 ) )
		return
	if col == 'garage' or col == 'bay':
		s = trim
		o = [ ( 0.13, 0.77, 0.75, 2.5 ), ( 1.05, 1.75, 0.75, 2.5 ), ( 1.85, 2.55, 0.75, 2.5 ), ( 2.83, 3.47, 0.75, 2.5 ) ]
		hole_wall( s, o )
		for q in o:
			sash( *q, g[ 'trim' ], 0.1, 0.05 )
			C.paint( s, q[ 0 ] - 0.04, q[ 1 ] + 0.04, q[ 2 ] - 0.08, q[ 2 ], 0.07 )
		for a, b_ in ( ( 0.1, 0.8 ), ( 1.05, 2.55 ), ( 2.8, 3.5 ) ):
			panel( a, b_, 0.14, 0.58, s, g[ 'halftint' ], 0.02, 0.05 )
		C.paint( s, 0, W, 2.72, 2.8, 0.05 )
		C.paint( s, 0, W, 2.96, 3.06, 0.09 )
		return
	o = [ ( 0.62, 1.52, 0.75, 2.45 ), ( 2.08, 2.98, 0.75, 2.45 ) ]
	hole_wall( w_, o )
	for q in o:
		sash( *q, g[ 'trim' ], 0.16, 0.055 )
		C.paint( trim, q[ 0 ] - 0.08, q[ 1 ] + 0.08, q[ 2 ] - 0.1, q[ 2 ], 0.08 )
		C.paint( trim, q[ 0 ] - 0.06, q[ 1 ] + 0.06, q[ 3 ], q[ 3 ] + 0.2, 0.02 )
	if col == 'upper2':
		# A fire escape down the front.
		iron = g[ 'grille' ]
		C.paint( iron, 0.3, 3.3, 0.5, 0.58, 0.9 )
		rail( 0.3, 3.3, 0.58, 1.45, 0.9, 0.13, iron )
		C.paint( iron, 0.5, 2.9, 0.58, 3.2, 0.5, lambda u, v: np.abs( ( v - 0.58 ) - ( u - 0.5 ) * 1.09 ) < 0.07 )
	if col == 'top':
		C.paint( trim, 0, W, 2.55, 2.64, 0.06 )
		cornice( 2.78, 3.2, 0.5, trim, 5, 0.3 )


def sf_trim( col, rng ):

	"""Not a wall: strips and panels the fronts are dressed with (fronts.js), and the ground floors under flats."""
	sf_kinds()
	trim, second, b = g[ 'trim' ], g[ 'aflat' ], g[ 'sboards' ]
	if col == 'ground':
		# Two friezes, one over the other: the lower one an Italianate's, on brackets with panels between; the upper an Edwardian's dentils and garlands.
		C.paint( g[ 'smooth' ], 0, W, 0, 1.6, 0 )
		C.paint( trim, 0, W, 0, 0.16, 0.06 )
		for i in range( 4 ):
			x = ( i + 0.5 ) * W / 4
			panel( x - 0.3, x + 0.3, 0.3, 0.95, trim, second, 0.02, 0.06 )
			C.paint( trim, x - 0.1, x + 0.1, 0.52, 0.72, 0.05, lambda u, v, x = x: np.hypot( u - x, v - 0.62 ) < 0.1 )
			C.paint( trim, i * W / 4 - 0.075, i * W / 4 + 0.075, 0.16, 1.3, lambda u, v: 0.1 + 0.3 * np.clip( ( v - 0.16 ) / 1.1, 0, 1 ) ** 0.7 )
			C.paint( trim, ( i + 1 ) * W / 4 - 0.075, ( i + 1 ) * W / 4 + 0.075, 0.16, 1.3, lambda u, v: 0.1 + 0.3 * np.clip( ( v - 0.16 ) / 1.1, 0, 1 ) ** 0.7 )
		C.paint( trim, 0, W, 1.06, 1.3, 0.18 )
		for x in np.arange( 0.075, W, 0.15 ):
			C.paint( trim, x - 0.04, x + 0.04, 1.12, 1.24, 0.26 )
		C.paint( trim, 0, W, 1.3, 1.6, 0.42 )
		C.paint( trim, 0, W, 1.6, 3.2, 0 )
		C.paint( g[ 'smooth' ], 0, W, 1.86, 2.4, 0.003 )
		for i in range( 4 ):
			x = ( i + 0.5 ) * W / 4
			C.paint( trim, x - 0.36, x + 0.36, 1.92, 2.36, 0.03, lambda u, v, x = x: np.abs( v - 1.98 - ( ( u - x ) / 0.36 ) ** 2 * 0.26 ) < 0.045 )
			C.paint( trim, x - 0.42, x - 0.34, 2.1, 2.36, 0.05 )
			C.paint( trim, x + 0.34, x + 0.42, 2.1, 2.36, 0.05 )
		C.paint( trim, 0, W, 2.42, 2.6, 0.1 )
		for x in np.arange( 0.06, W, 0.12 ):
			C.paint( trim, x - 0.034, x + 0.034, 2.6, 2.74, 0.2 )
		C.paint( trim, 0, W, 2.74, 2.96, 0.3 )
		C.paint( trim, 0, W, 2.96, 3.2, 0.42 )
		return
	if col == 'upper':
		# A gable: scales of cut shingle, a sunburst over a pair of little windows.
		C.paint( b, 0, W, 0, H, - 0.03 )
		row = 0.16
		for j in range( 20 ):
			for i in range( - 1, 24 ):
				x, z = ( i + 0.5 * ( j % 2 ) ) * W / 22, j * row
				C.paint( b, x - 0.075, x + 0.075, z, z + row + 0.05, 0.03 - 0.002 * 0, lambda u, v, x = x, z = z: ( np.abs( u - x ) < 0.07 ) & ( ( v > z + 0.07 ) | ( np.hypot( u - x, v - z - 0.07 ) < 0.07 ) ) )
		C.paint( trim, 0.95, 2.65, 0.12, 1.5, 0.05 )
		for a in ( 1.08, 1.86 ):
			C.paint( g[ 'dark' ], a, a + 0.66, 0.24, 1.32, 0.02 )
			C.paint( g[ 'pane' ], a, a + 0.66, 0.24, 1.32, 0.06 )
			for q in ( ( a, a + 0.05, 0.24, 1.32 ), ( a + 0.61, a + 0.66, 0.24, 1.32 ), ( a, a + 0.66, 0.76, 0.82 ), ( a, a + 0.66, 1.27, 1.32 ), ( a, a + 0.66, 0.24, 0.3 ) ):
				C.paint( trim, *q, 0.09 )
		C.paint( trim, 0.82, 2.78, 1.5, 1.62, 0.16 )
		C.paint( trim, 0.85, 2.75, 1.62, 2.6, 0.06, lambda u, v: np.hypot( u - 1.8, v - 1.62 ) < 0.92 )
		C.paint( second, 0.9, 2.7, 1.64, 2.5, 0.08, lambda u, v: ( np.hypot( u - 1.8, v - 1.62 ) < 0.84 ) & ( np.hypot( u - 1.8, v - 1.62 ) > 0.24 ) & ( ( np.arctan2( v - 1.62, u - 1.8 ) / math.pi * 9 ) % 1 > 0.22 ) )
		return
	if col in ( 'upper2', 'entrance' ):
		# A shop under flats: a tiled stall riser, a recessed door, small lights over the big ones, a board.
		sill, top = 0.55, 2.35
		hole_wall( g[ 'halftint' ], [ ( 0.12, 3.48, 0, 2.98 ) ], depth = 1.1 )
		ink = g[ 'aflat' ]
		C.paint( ink, 0.12, 3.48, 0, sill, - 0.05 )
		C.paint( k( 'glazedtile', '#e9e9e6', pattern = 'tiles', accent = 1 ), 0.16, 3.44, 0.06, sill - 0.06, - 0.045 )
		if col == 'upper2':
			frame( 0.12, 3.48, sill, top, ink, g[ 'shopglass' ], 0.14, 0.06, 2 )
		else:
			C.paint( g[ 'dark' ], 1.25, 2.35, 0, top, - 1.0 )
			C.paint( g[ 'terrazzo' ], 1.25, 2.35, 0, 0.12, - 0.4 )
			for a, c in ( ( 0.12, 1.25 ), ( 2.35, 3.48 ) ):
				frame( a, c, sill, top, ink, g[ 'shopglass' ], 0.14, 0.06, 1 )
			frame( 1.35, 2.25, 0.06, top - 0.05, ink, g[ 'shopglass' ], 0.8, 0.1, 1, ( 0.5, ) )
		frame( 0.12, 3.48, top, 2.98, ink, g[ 'shopglass' ], 0.12, 0.05, 8 )
		C.paint( g[ 'sign' ], 0, W, 2.72, 3.16, 0.1 )
		C.paint( g[ 'trim' ], 0, W, 3.1, 3.2, 0.2 )
		return
	if col == 'top':
		# (Clay tiles in a short sloping row over a stucco front, seen from in front, and the wall over them.)
		C.paint( g[ 'stucco' ], 0, W, 0, H, 0 )
		n = 16
		for i in range( n ):
			x = ( i + 0.5 ) * W / n
			for j in range( 8 ):
				z = j * 0.4
				C.paint( g[ 'clay' ], x - 0.115, x + 0.115, z, z + 0.44, lambda u, v, x = x, z = z: 0.05 + np.sqrt( np.maximum( 0.0132 - ( u - x ) ** 2, 0 ) ) + 0.05 * ( 1 - ( v - z ) / 0.44 ) )
		return


def paris_trim( col, rng ):

	"""Not a wall: what Paris's fronts are dressed with (fronts-paris.js). A painted wooden shopfront, the tall windows
	behind a balcony, a dormer's face, a carriage door, a cafe's folding glass doors."""
	stone, trim, ink = g[ 'trustic' ], g[ 'ttrim' ], g[ 'adoor' ]
	if col in ( 'ground', 'top' ):
		cafe = col == 'top'
		hole_wall( stone, [ ( 0.1, 3.5, 0, 3.0 ) ], depth = 0.5 )
		C.paint( g[ 'aflat' ], 0.1, 3.5, 2.42, 3.0, 0.02 )
		for q in ( ( 0.1, 3.5, 0, 2.42 ), ) if cafe else ( ( 0.1, 1.3, 0, 2.42 ), ( 2.3, 3.5, 0, 2.42 ), ( 0.1, 3.5, 2.0, 2.42 ) ):
			C.paint( ink, *q, - 0.14 )
		if cafe:
			# (Glass from a low panel to the top, in folding leaves, brass at hand height.)
			for i in range( 5 ):
				a = 0.32 + i * 0.592
				frame( a + 0.02, a + 0.57, 0.42, 2.0, ink, g[ 'shopglass' ], 0.1, 0.05, 1 )
				C.paint( g[ 'aflat' ], a + 0.08, a + 0.51, 0.1, 0.34, - 0.1 )
				C.paint( g[ 'aflat' ], a + 0.13, a + 0.46, 0.15, 0.29, - 0.12 )
				C.paint( k( 'brass', '#b08d4a' ), a + 0.1, a + 0.49, 0.98, 1.015, - 0.02 )
			frame( 0.32, 3.28, 2.04, 2.4, ink, g[ 'shopglass' ], 0.1, 0.045, 10 )
		else:
			for a, b in ( ( 0.36, 1.27 ), ( 2.33, 3.24 ) ):
				frame( a, b, 0.66, 1.98, ink, g[ 'shopglass' ], 0.12, 0.05, 1 )
				C.paint( ink, a, b, 0.05, 0.6, - 0.06 )
				C.paint( g[ 'aflat' ], a + 0.09, b - 0.09, 0.13, 0.52, - 0.1 )
				C.paint( ink, a + 0.16, b - 0.16, 0.2, 0.45, - 0.07 )
				C.paint( ink, a - 0.03, b + 0.03, 0.6, 0.67, 0.02 )
			C.paint( g[ 'dark' ], 1.3, 2.3, 0, 2.02, - 0.48 )
			frame( 1.36, 2.24, 0.0, 2.0, ink, g[ 'shopglass' ], 0.42, 0.09, 1, ( 0.5, ) )
			C.paint( ink, 1.44, 2.16, 0.06, 0.48, - 0.38 )
			C.paint( k( 'brass', '#b08d4a' ), 1.48, 1.52, 0.85, 1.3, - 0.3 )
			frame( 0.36, 3.24, 2.04, 2.4, ink, g[ 'shopglass' ], 0.12, 0.045, 7 )
		# Its fluted posts, the board for the name with a moulding round it, a little cornice.
		for a in ( 0.1, 3.28 ):
			C.paint( ink, a, a + 0.22, 0, 2.42, 0.05 )
			C.paint( g[ 'aflat' ], a + 0.05, a + 0.17, 0.62, 2.2, 0.03 )
			for x in ( 0.075, 0.11, 0.145 ):
				C.paint( ink, a + x - 0.008, a + x + 0.008, 0.66, 2.16, 0.055 )
			C.paint( ink, a - 0.01, a + 0.23, 0, 0.5, 0.075 )
			C.paint( ink, a - 0.015, a + 0.235, 2.3, 2.42, 0.1 )
			C.paint( ink, a, a + 0.22, 2.42, 2.86, 0.09 )
		C.paint( ink, 0.1, 3.5, 2.42, 2.47, 0.06 )
		C.paint( ink, 0.1, 3.5, 2.8, 2.86, 0.07 )
		C.paint( ink, 0.05, 3.55, 2.86, 2.94, 0.14 )
		C.paint( ink, 0.02, 3.58, 2.94, 3.02, 0.22 )
		C.paint( trim, 0, W, 3.06, 3.2, 0.1 )
		return
	if col == 'upper':
		# (As the wall's own floors, with nothing in front of the windows: they open on a balcony.)
		hole_wall( g[ 'tashlar' ], [ ( 0.46, 1.34, 0.06, 2.56 ), ( 2.26, 3.14, 0.06, 2.56 ) ] )
		for x0, x1 in ( ( 0.46, 1.34 ), ( 2.26, 3.14 ) ):
			frame( x0, x1, 0.06, 2.56, g[ 'whiteframe' ], g[ 'pane' ], 0.22, 0.055, 2, ( 0.72, 1.98 ) )
			C.paint( g[ 'whiteframe' ], x0 + 0.05, x1 - 0.05, 0.1, 0.68, - 0.185 )
			surround( x0, x1, 0.06, 2.56, trim, 0.13, 0.05, 0, 0 )
			# (A hood on two scrolled brackets, a keystone under it.)
			for a in ( x0 - 0.13, x1 + 0.02 ):
				C.paint( trim, a, a + 0.11, 2.42, 2.76, lambda u, v: 0.06 + 0.14 * np.clip( ( v - 2.42 ) / 0.3, 0, 1 ) )
			C.paint( trim, x0 - 0.2, x1 + 0.2, 2.76, 2.84, 0.2 )
			C.paint( trim, x0 - 0.24, x1 + 0.24, 2.84, 2.92, 0.27 )
			C.paint( trim, ( x0 + x1 ) / 2 - 0.09, ( x0 + x1 ) / 2 + 0.09, 2.5, 2.76, 0.12 )
		C.paint( trim, 0, W, 3.1, 3.2, 0.05 )
		return
	if col == 'upper2':
		# A dormer's face, the whole tile: stone posts, a casement, a small pediment.
		hole_wall( g[ 'stonewhite' ], [ ( 0.72, 2.88, 0.3, 2.5 ) ], depth = 0.3 )
		frame( 0.72, 2.88, 0.3, 2.5, g[ 'whiteframe' ], g[ 'pane' ], 0.16, 0.13, 2, ( 0.95, 1.95 ) )
		for a in ( 0.12, 3.0 ):
			C.paint( g[ 'stonewhite' ], a, a + 0.48, 0.12, 2.56, 0.09 )
			C.paint( g[ 'stonewhite' ], a + 0.12, a + 0.36, 0.36, 2.34, 0.05 )
		C.paint( g[ 'stonewhite' ], 0, W, 0, 0.16, 0.16 )
		C.paint( g[ 'stonewhite' ], 0, W, 2.56, 2.72, 0.2 )
		C.paint( g[ 'stonewhite' ], 0, W, 2.72, 2.84, 0.32 )
		C.paint( g[ 'zinc' ], 0, W, 2.84, 3.2, 0.36 )
		return
	# A carriage door: two tall panelled leaves under an arch, a head carved over it.
	hole_wall( stone, [ ( 0.72, 2.88, 0, 2.82 ) ], depth = 0.5 )
	arch( stone, 0.72, 2.88, 1.86, 2.82 )
	C.paint( ink, 0.72, 2.88, 0, 2.02, - 0.3 )
	frame( 0.72, 2.88, 2.02, 2.82, g[ 'iron' ], g[ 'panedark' ], 0.3, 0.05, 6 )
	C.paint( ink, 0.72, 2.88, 1.98, 2.1, - 0.2 )
	for a in ( 0.78, 1.84 ):
		for c, d in ( ( 0.1, 0.62 ), ( 0.72, 1.42 ), ( 1.5, 1.92 ) ):
			C.paint( ink, a, a + 0.98, c, d, - 0.25 )
			C.paint( g[ 'aflat' ], a + 0.1, a + 0.88, c + 0.07, d - 0.07, - 0.28 )
			C.paint( ink, a + 0.18, a + 0.8, c + 0.13, d - 0.13, - 0.24 )
	C.paint( g[ 'dark' ], 1.79, 1.81, 0, 1.98, - 0.23 )
	for x in ( 1.62, 1.98 ):
		C.paint( k( 'brass', '#b08d4a' ), x - 0.05, x + 0.05, 0.98, 1.1, - 0.17, lambda u, v, x = x: np.abs( np.hypot( u - x, v - 1.04 ) - 0.04 ) < 0.013 )
	for r, out in ( ( 1.2, 0.07 ), ( 1.12, 0.1 ) ):
		C.paint( trim, 1.8 - r, 1.8 + r, 1.86, 3.0, out, lambda u, v, r = r: ( np.hypot( ( u - 1.8 ) / r, ( v - 1.86 ) / ( r * 0.89 ) ) < 1 ) & ( ( ( u - 1.8 ) / 1.08 ) ** 2 + ( ( v - 1.86 ) / 0.96 ) ** 2 > 1 ) )
	for a in ( 0.6, 2.88 ):
		C.paint( trim, a, a + 0.12, 0.5, 1.86, 0.07 )
		C.paint( g[ 'plinth' ], a - 0.04, a + 0.16, 0, 0.5, 0.12 )
	C.paint( trim, 1.62, 1.98, 2.62, 3.06, 0.2, lambda u, v: np.abs( u - 1.8 ) < 0.1 + ( v - 2.62 ) * 0.16 )
	C.paint( trim, 0, W, 3.06, 3.2, 0.12 )


def ldn_kinds():

	sf_kinds()
	# (London's own: white glazing bars, Portland stone, the pub's tiles and gilt.)
	k( 'joinery', '#f1f0ec' )
	k( 'pstone', '#f4f2ec', pattern = 'ashlar', tint = 1 )
	k( 'psmooth', '#f6f4ee', pattern = 'render', tint = 0.95 )
	k( 'bandstone', '#ece6d8', pattern = 'render' )
	k( 'glaze', '#e6e6e6', pattern = 'tiles', accent = 1 )
	k( 'gilt', '#c39a45' )
	k( 'lead', '#767e84', pattern = 'zinc' )
	k( 'etched', '#5b6468', glass = 0.6 )


def hood( x0, x1, z, kind, shape = 'flat', out = 0.2 ):

	"""Over a window: a shelf on two scrolled brackets, or with a pediment or a round top on it."""
	for a in ( x0 - 0.12, x1 + 0.02 ):
		C.paint( kind, a, a + 0.1, z - 0.34, z, lambda u, v: 0.05 + ( out - 0.05 ) * np.clip( ( v - z + 0.34 ) / 0.3, 0, 1 ) )
	C.paint( kind, x0 - 0.16, x1 + 0.16, z, z + 0.07, out )
	C.paint( kind, x0 - 0.2, x1 + 0.2, z + 0.05, z + 0.12, out + 0.06 )
	mid, half = ( x0 + x1 ) / 2, ( x1 - x0 ) / 2 + 0.2
	if shape == 'gable':
		C.paint( kind, x0 - 0.2, x1 + 0.2, z + 0.12, z + 0.42, out - 0.06, lambda u, v: v - z - 0.12 < 0.3 * ( 1 - np.abs( u - mid ) / half ) )
		C.paint( kind, x0 - 0.2, x1 + 0.2, z + 0.12, z + 0.45, out + 0.05, lambda u, v: np.abs( v - z - 0.12 - 0.3 * ( 1 - np.abs( u - mid ) / half ) ) < 0.05 )
	elif shape == 'round':
		rise = lambda u: 0.3 * np.sqrt( np.maximum( 1 - ( ( u - mid ) / half ) ** 2, 0 ) )
		C.paint( kind, x0 - 0.2, x1 + 0.2, z + 0.12, z + 0.42, out - 0.06, lambda u, v: v - z - 0.12 < rise( u ) )
		C.paint( kind, x0 - 0.2, x1 + 0.2, z + 0.1, z + 0.46, out + 0.05, lambda u, v: np.abs( v - z - 0.12 - rise( u ) ) < 0.045 )


def balusters( x0, x1, z0, z1, out, kind, step = 0.17 ):

	"""A stone balustrade: a row of turned balusters under a rail."""
	C.paint( kind, x0, x1, z0, z0 + 0.1, out + 0.03 )
	C.paint( kind, x0, x1, z1 - 0.12, z1, out + 0.05 )
	n = round( ( x1 - x0 ) / step )
	for i in range( n ):
		x = x0 + ( i + 0.5 ) * ( x1 - x0 ) / n
		C.paint( kind, x - 0.06, x + 0.06, z0 + 0.1, z1 - 0.12, out, lambda u, v: np.abs( u - x ) < 0.028 + 0.03 * np.sin( np.clip( ( v - z0 - 0.1 ) / ( z1 - z0 - 0.22 ), 0, 1 ) * math.pi ) ** 2 * ( 1.5 - np.clip( ( v - z0 - 0.1 ) / ( z1 - z0 - 0.22 ), 0, 1 ) ) )


def barred( x0, x1, z0, z1, back = 0.14, across = 3, down = 4 ):

	"""A sash with glazing bars: panes `across` by `down`, the upper sash standing a little out."""
	j = g[ 'joinery' ]
	frame( x0, x1, z0, z1, j, g[ 'pane' ], back, 0.05, 1, () )
	for i in range( 1, across ):
		x = x0 + ( x1 - x0 ) * i / across
		C.paint( j, x - 0.012, x + 0.012, z0, z1, - back + 0.03 )
	for i in range( 1, down ):
		z = z0 + ( z1 - z0 ) * i / down
		meet = i * 2 == down
		C.paint( j, x0, x1, z - ( 0.03 if meet else 0.012 ), z + ( 0.03 if meet else 0.012 ), - back + ( 0.075 if meet else 0.03 ) )


def ldn_stucco( col, rng ):

	"""Belgravia, Kensington, Notting Hill: painted stucco, the ground floor cut in deep courses, tall windows with hoods on
	the first floor behind a balustrade, plainer ones over that, a cornice. Two windows a tile, the entrance's left half the door."""
	ldn_kinds()
	s, t, r = g[ 'stucco' ], g[ 'psmooth' ], g[ 'trustic' ]
	two = ( ( 0.5, 1.4 ), ( 2.2, 3.1 ) )
	if col in ( 'ground', 'entrance' ):
		door = col == 'entrance'
		o = [ ( a, b, 0.72, 2.6 ) for a, b in two ]
		hole_wall( r, [ ( 0.34, 1.56, 0, 2.86 ), o[ 1 ] ] if door else o )
		for i, q in enumerate( o ):
			if door and not i:
				continue
			barred( *q, 0.18, 2, 2 )
			C.paint( t, q[ 0 ] - 0.1, q[ 1 ] + 0.1, q[ 2 ] - 0.1, q[ 2 ], 0.09 )
			# (The courses fan out over it to a keystone.)
			C.paint( t, 2.65 - 0.12 if i else 0.95 - 0.12, 2.65 + 0.12 if i else 0.95 + 0.12, 2.6, 2.94, 0.07, lambda u, v, m = 2.65 if i else 0.95: np.abs( u - m ) < 0.07 + ( v - 2.6 ) * 0.12 )
		if door:
			C.paint( t, 0.34, 1.56, 0, 2.86, - 0.34 )
			panelled( 0.5, 1.4, 0, 2.12, - 0.26, g[ 'adoor' ], 1, ( 0.36, 0.62 ) )
			for x in ( 0.72, 1.18 ):
				C.paint( g[ 'adoor' ], x - 0.012, x + 0.012, 0.1, 2.0, - 0.27 )
			C.paint( g[ 'joinery' ], 0.42, 1.48, 2.12, 2.2, - 0.16 )
			frame( 0.46, 1.44, 2.2, 2.78, g[ 'joinery' ], g[ 'panedark' ], 0.28, 0.05, 1 )
			for q in range( - 3, 4 ):
				C.paint( g[ 'joinery' ], 0.46, 1.44, 2.2, 2.78, - 0.24, lambda u, v, q = q: np.abs( ( u - 0.95 ) * math.cos( q * 0.42 ) - ( v - 2.2 ) * math.sin( q * 0.42 ) ) < 0.014 )
			for a in ( 0.3, 1.44 ):
				C.paint( t, a, a + 0.16, 0, 2.86, 0.08 )
				C.paint( t, a - 0.03, a + 0.19, 0, 0.24, 0.11 )
				C.paint( t, a - 0.03, a + 0.19, 2.74, 2.9, 0.12 )
		C.paint( t, 0, W, 3.0, 3.2, 0.1 )
		return
	if col == 'noble':
		o = [ ( a, b, 0.12, 2.36 ) for a, b in two ]
		hole_wall( s, o )
		for i, q in enumerate( o ):
			barred( *q, 0.18, 2, 4 )
			surround( *q, t, 0.11, 0.05, 0, 0 )
			hood( q[ 0 ] - 0.1, q[ 1 ] + 0.1, 2.56, t, 'gable' if i else 'round', 0.2 )
		C.paint( t, 0, W, 0, 0.08, 0.45 )
		balusters( 0, W, 0.08, 0.92, 0.42, t )
		return
	if col == 'top':
		o = [ ( a + 0.03, b - 0.03, 0.42, 1.66 ) for a, b in two ]
		hole_wall( s, o )
		for q in o:
			barred( *q, 0.16, 2, 2 )
			surround( *q, t, 0.09, 0.04, 0, 0.09 )
		C.paint( t, 0, W, 2.0, 2.08, 0.05 )
		cornice( 2.34, 2.78, 0.42, t, 5, 0.3 )
		C.paint( t, 0, W, 3.08, 3.2, 0.08 )
		return
	o = [ ( a, b, 0.5, 2.36 ) for a, b in two ]
	hole_wall( s, o )
	for q in o:
		barred( *q, 0.16, 2, 4 )
		surround( *q, t, 0.1, 0.045, 0 if col == 'upper2' else 0.12, 0.09 )
	if col == 'upper2':
		C.paint( t, 0, W, 0, 0.1, 0.06 )


def portland( col, rng ):

	"""Regent Street, Whitehall, the City: pale Portland stone, tall windows between flat columns, pediments along the first floor,
	a deep cornice and an attic over it."""
	ldn_kinds()
	s, t = g[ 'pstone' ], g[ 'psmooth' ]
	two = ( ( 0.44, 1.42 ), ( 2.18, 3.16 ) )
	if col in ( 'ground', 'entrance' ):
		door = col == 'entrance'
		hole_wall( g[ 'trustic' ], [ ( 0.62, 2.98, 0, 2.94 ) ], depth = 0.6 )
		arch( g[ 'trustic' ], 0.62, 2.98, 1.82, 2.94 )
		if door:
			C.paint( t, 0.62, 2.98, 0, 2.94, - 0.5 )
			panelled( 1.0, 2.6, 0, 2.05, - 0.42, k( 'oak', '#4a3324', pattern = 'grain' ), 2, ( 0.36, 0.7 ) )
			C.paint( t, 0.62, 2.98, 2.05, 2.2, - 0.3 )
		else:
			frame( 0.62, 2.98, 0.5, 2.94, g[ 'bronze' ], g[ 'shopglass' ], 0.42, 0.07, 3, ( 1.98, ) )
			C.paint( t, 0.62, 2.98, 0, 0.5, - 0.2 )
		if door:
			frame( 0.62, 2.98, 2.2, 2.94, g[ 'bronze' ], g[ 'panedark' ], 0.42, 0.05, 5 )
		for r, out in ( ( 1.32, 0.06 ), ( 1.24, 0.1 ) ):
			C.paint( t, 1.8 - r, 1.8 + r, 1.82, 3.12, out, lambda u, v, r = r: ( np.hypot( ( u - 1.8 ) / r, ( v - 1.82 ) / ( r * 0.95 ) ) < 1 ) & ( ( ( u - 1.8 ) / 1.18 ) ** 2 + ( ( v - 1.82 ) / 1.12 ) ** 2 > 1 ) )
		C.paint( t, 1.62, 1.98, 2.72, 3.12, 0.2, lambda u, v: np.abs( u - 1.8 ) < 0.09 + ( v - 2.72 ) * 0.18 )
		C.paint( t, 0, W, 3.06, 3.2, 0.14 )
		return
	if col == 'noble':
		o = [ ( a, b, 0.1, 2.34 ) for a, b in two ]
		hole_wall( s, o )
		for i, q in enumerate( o ):
			barred( *q, 0.24, 2, 4 )
			surround( *q, t, 0.13, 0.07, 0, 0 )
			hood( q[ 0 ] - 0.13, q[ 1 ] + 0.13, 2.56, t, 'round' if i else 'gable', 0.26 )
			C.paint( t, q[ 0 ] - 0.2, q[ 1 ] + 0.2, 0, 0.08, 0.3 )
			balusters( q[ 0 ] - 0.18, q[ 1 ] + 0.18, 0.08, 0.82, 0.26, t )
		return
	if col == 'top':
		o = [ ( a + 0.06, b - 0.06, 1.5, 2.62 ) for a, b in two ]
		hole_wall( s, o )
		cornice( 0.12, 0.62, 0.6, t, 5, 0.26 )
		for q in o:
			barred( *q, 0.2, 2, 2 )
			surround( *q, t, 0.1, 0.05, 0, 0.08 )
		C.paint( t, 0, W, 2.94, 3.06, 0.12 )
		C.paint( t, 0, W, 3.04, 3.2, 0.2 )
		return
	o = [ ( a, b, 0.5, 2.5 ) for a, b in two ]
	hole_wall( s, o )
	for q in o:
		barred( *q, 0.24, 2, 4 )
		surround( *q, t, 0.12, 0.06, 0.1 if col == 'upper' else 0, 0.1 )
		if col == 'upper2':
			mid = ( q[ 0 ] + q[ 1 ] ) / 2
			C.paint( t, mid - 0.14, mid + 0.14, 2.46, 2.86, 0.13, lambda u, v: np.abs( u - mid ) < 0.08 + ( v - 2.46 ) * 0.14 )
	# (A flat column on the tile's edge, half of it each side.)
	for a, b in ( ( 0, 0.17 ), ( W - 0.17, W ) ):
		C.paint( t, a, b, 0, H, 0.09 )


def ldn_mansion( col, rng ):

	"""Mansion flats: red brick striped with white stone, white windows in pairs, bays from bottom to top."""
	ldn_kinds()
	b, t = g[ 'tbrick' ], g[ 'bandstone' ]
	two = ( ( 0.56, 1.44 ), ( 2.16, 3.04 ) )
	between = ( ( 0, 0.56 ), ( 1.44, 2.16 ), ( 3.04, W ) )
	bands = lambda zs, out = 0.025: [ C.paint( t, *q, z, z + 0.12, out ) for z in zs for q in ( between if 0.5 < z < 2.4 else ( ( 0, W ), ) ) ]
	if col == 'ground':
		o = [ ( a, c, 0.62, 2.5 ) for a, c in two ]
		hole_wall( g[ 'bandstone' ], o )
		for i in range( 1, 8 ):
			for q in between if 0.6 < i * 0.4 < 2.5 else ( ( 0, W ), ):
				C.paint( g[ 'plinth' ], *q, i * 0.4 - 0.01, i * 0.4 + 0.01, 0.003 )
		for q in o:
			barred( *q, 0.18, 2, 4 )
			C.paint( t, q[ 0 ] - 0.1, q[ 1 ] + 0.1, q[ 2 ] - 0.1, q[ 2 ], 0.1 )
			m = ( q[ 0 ] + q[ 1 ] ) / 2
			C.paint( t, m - 0.12, m + 0.12, 2.5, 2.86, 0.06 )
		C.paint( t, 0, W, 2.96, 3.2, 0.1 )
		return
	if col == 'entrance':
		hole_wall( g[ 'bandstone' ], [ ( 0.8, 2.8, 0, 2.7 ) ], depth = 0.9 )
		arch( g[ 'bandstone' ], 0.8, 2.8, 1.75, 2.7 )
		C.paint( g[ 'glaze' ], 0.8, 2.8, 0, 2.7, - 0.85 )
		flight( 0.8, 2.8, 0.34, 0.45, 2, t )
		panelled( 1.15, 2.45, 0.34, 2.1, - 0.7, k( 'mahogany', '#4b2a1c', pattern = 'grain' ), 2, ( 0.4, ), 1 )
		frame( 0.95, 2.65, 2.14, 2.66, g[ 'joinery' ], g[ 'etched' ], 0.75, 0.05, 4 )
		for a in ( 0.44, 2.8 ):
			C.paint( t, a, a + 0.36, 0, 2.86, 0.14 )
			C.paint( t, a - 0.05, a + 0.41, 0, 0.3, 0.2 )
			C.paint( t, a - 0.05, a + 0.41, 1.66, 1.8, 0.2 )
		C.paint( t, 0.36, 3.24, 2.86, 3.02, 0.2 )
		C.paint( t, 0.3, 3.3, 3.0, 3.12, 0.3 )
		return
	if col == 'bay':
		o = [ ( 0.14, 0.76, 0.72, 2.5 ), ( 1.04, 1.74, 0.72, 2.5 ), ( 1.86, 2.56, 0.72, 2.5 ), ( 2.84, 3.46, 0.72, 2.5 ) ]
		hole_wall( b, o )
		for q in o:
			barred( *q, 0.12, 2, 4 )
		for x0, x1 in ( ( 0.02, 0.14 ), ( 0.76, 1.04 ), ( 1.74, 1.86 ), ( 2.56, 2.84 ), ( 3.46, 3.58 ) ):
			C.paint( t, x0, x1, 0.62, 2.62, 0.03 )
		C.paint( t, 0, W, 0.6, 0.72, 0.09 )
		C.paint( t, 0, W, 2.5, 2.72, 0.05 )
		C.paint( t, 0, W, 2.7, 2.78, 0.1 )
		bands( ( 0.16, ) )
		return
	top = col == 'top'
	o = [ ( a, c, 0.6, 2.2 if top else 2.4 ) for a, c in two ]
	hole_wall( b, o )
	bands( ( 0.2, 1.0, 1.8 ) if col == 'upper2' else ( 0.16, 2.86 ) )
	for q in o:
		barred( *q, 0.16, 2, 4 )
		surround( *q, t, 0.12, 0.04, 0.1 if col == 'upper' else 0, 0.1 )
	if top:
		cornice( 2.62, 2.86, 0.3, t, 3, 0.36 )
		C.paint( t, 0, W, 3.1, 3.2, 0.1 )


def gauged( x0, x1, z1, kind, deep = 0.26 ):

	"""A flat arch of rubbed bricks over a window: a fan of thin joints."""
	mid, half = ( x0 + x1 ) / 2, ( x1 - x0 ) / 2
	inside = lambda u, v: np.abs( u - mid ) < half + ( v - z1 ) * 0.42
	C.paint( kind, x0 - 0.12, x1 + 0.12, z1, z1 + deep, 0.008, inside )
	for i in range( - 6, 7 ):
		C.paint( g[ 'gaugeline' ], x0 - 0.12, x1 + 0.12, z1, z1 + deep, 0.006, lambda u, v, i = i: inside( u, v ) & ( np.abs( u - mid - i / 6.5 * ( half + ( v - z1 ) * 0.42 ) ) < 0.006 ) )


def ldn_brick( col, rng ):

	"""A Georgian terrace in London's yellow stock brick: a stuccoed ground floor, the door under a fanlight, tall windows on the
	first floor, smaller ones the higher they are, flat brick arches, a stone coping. The balconies are fronts-london.js's."""
	ldn_kinds()
	k( 'gauge', '#f7ede0', pattern = 'render', tint = 0.8 )
	k( 'gaugeline', '#d9cfc0', tint = 0.8 )
	b, t, s = g[ 'tbrick' ], g[ 'bandstone' ], g[ 'white' ]
	two = ( ( 0.5, 1.4 ), ( 2.2, 3.1 ) )
	if col in ( 'ground', 'entrance' ):
		door = col == 'entrance'
		o = [ ( a, c, 0.7, 2.5 ) for a, c in two ]
		hole_wall( s, [ ( 0.36, 1.54, 0, 2.78 ), o[ 1 ] ] if door else o )
		for i in range( 1, 8 ):
			for q in ( ( 0, 0.5 ), ( 1.4, 2.2 ), ( 3.1, W ) ) if 0.6 < i * 0.4 < 2.55 else ( ( 0, W ), ):
				if not ( door and q[ 0 ] < 0.4 ):
					C.paint( g[ 'plinth' ], max( q[ 0 ], 1.72 ) if door else q[ 0 ], q[ 1 ], i * 0.4 - 0.008, i * 0.4 + 0.008, 0.002 )
		for i, q in enumerate( o ):
			if not ( door and not i ):
				barred( *q, 0.16, 3, 4 )
				C.paint( t, q[ 0 ] - 0.08, q[ 1 ] + 0.08, q[ 2 ] - 0.09, q[ 2 ], 0.08 )
		if door:
			C.paint( s, 0.36, 1.54, 0, 2.78, - 0.3 )
			arch( s, 0.36, 1.54, 2.2, 2.78 )
			panelled( 0.5, 1.4, 0, 2.08, - 0.24, g[ 'adoor' ], 2, ( 0.38, 0.72 ), 0 )
			C.paint( g[ 'brass' ], 0.93, 0.97, 1.32, 1.46, - 0.17 )
			C.paint( g[ 'joinery' ], 0.4, 1.5, 2.08, 2.17, - 0.14 )
			fan = lambda u, v: ( ( u - 0.95 ) / 0.53 ) ** 2 + ( ( v - 2.17 ) / 0.53 ) ** 2 < 1
			C.paint( g[ 'panedark' ], 0.4, 1.5, 2.17, 2.74, - 0.26, fan )
			for r in ( 0.5, 0.2 ):
				C.paint( g[ 'joinery' ], 0.4, 1.5, 2.17, 2.74, - 0.23, lambda u, v, r = r: np.abs( np.hypot( u - 0.95, v - 2.17 ) - r ) < 0.02 )
			for q in range( - 3, 4 ):
				C.paint( g[ 'joinery' ], 0.4, 1.5, 2.17, 2.74, - 0.23, lambda u, v, q = q: fan( u, v ) & ( np.hypot( u - 0.95, v - 2.17 ) > 0.2 ) & ( np.abs( ( u - 0.95 ) * math.cos( q * 0.45 ) - ( v - 2.17 ) * math.sin( q * 0.45 ) ) < 0.012 ) )
			for a in ( 0.42, 1.36 ):
				C.paint( g[ 'joinery' ], a, a + 0.12, 0, 2.1, lambda u, v, a = a: - 0.18 + np.sqrt( np.maximum( 0.0036 - ( u - a - 0.06 ) ** 2, 0 ) ) )
		C.paint( t, 0, W, 2.98, 3.2, 0.06 )
		C.paint( t, 0, W, 3.1, 3.2, 0.1 )
		return
	z = { 'noble': ( 0.12, 2.5 ), 'upper': ( 0.55, 2.4 ), 'upper2': ( 0.55, 2.25 ), 'top': ( 0.5, 1.6 ) }[ col ]
	o = [ ( a, c, *z ) for a, c in two ]
	hole_wall( b, o )
	for q in o:
		# (The brick's thickness seen in the opening is plastered white.)
		C.paint( g[ 'joinery' ], q[ 0 ], q[ 1 ], q[ 2 ], q[ 3 ], - 0.1, lambda u, v, q = q: ( u < q[ 0 ] + 0.05 ) | ( u > q[ 1 ] - 0.05 ) | ( v > q[ 3 ] - 0.05 ) )
		barred( q[ 0 ] + 0.05, q[ 1 ] - 0.05, q[ 2 ], q[ 3 ] - 0.05, 0.14, 3 if col != 'top' else 3, 4 if col != 'top' else 2 )
		gauged( q[ 0 ], q[ 1 ], q[ 3 ], g[ 'gauge' ] )
		C.paint( t, q[ 0 ] - 0.08, q[ 1 ] + 0.08, q[ 2 ] - 0.09, q[ 2 ], 0.08 )
	if col == 'top':
		C.paint( t, 0, W, 2.2, 2.3, 0.1 )
		C.paint( t, 0, W, 2.28, 2.36, 0.16 )
		C.paint( t, 0, W, 3.06, 3.2, 0.08 )


def ldn_villa( col, rng ):

	"""A Victorian terraced house, one window or door to a tile: brick, stone lintels with a leaf cut in them, a bay below and a pair
	of windows over it, the door back in an arch, brackets under the eaves."""
	ldn_kinds()
	b, t = g[ 'tbrick' ], g[ 'bandstone' ]
	def stoned( q, light = 1 ):
		sash( *q, g[ 'joinery' ], 0.15, 0.06, light )
		C.paint( t, q[ 0 ] - 0.16, q[ 1 ] + 0.16, q[ 3 ], q[ 3 ] + 0.3, 0.05 )
		C.paint( t, q[ 0 ] - 0.2, q[ 1 ] + 0.2, q[ 3 ] + 0.28, q[ 3 ] + 0.35, 0.1 )
		m = ( q[ 0 ] + q[ 1 ] ) / 2
		C.paint( t, m - 0.14, m + 0.14, q[ 3 ] + 0.02, q[ 3 ] + 0.28, 0.09, lambda u, v: np.hypot( ( u - m ) / 0.14, ( v - q[ 3 ] - 0.13 ) / 0.13 ) < 1 )
		C.paint( t, q[ 0 ] - 0.14, q[ 1 ] + 0.14, q[ 2 ] - 0.12, q[ 2 ], 0.09 )
		for a in ( q[ 0 ] - 0.08, q[ 1 ] - 0.06 ):
			C.paint( t, a, a + 0.14, q[ 2 ] - 0.24, q[ 2 ] - 0.12, 0.05 )
	if col == 'ground':
		o = [ ( 0.36, 0.86, 0.75, 2.4 ), ( 1.12, 2.48, 0.75, 2.4 ), ( 2.74, 3.24, 0.75, 2.4 ) ]
		hole_wall( b, o )
		for q in o:
			sash( *q, g[ 'joinery' ], 0.14, 0.06 )
		for x0, x1 in ( ( 0.12, 0.36 ), ( 0.86, 1.12 ), ( 2.48, 2.74 ), ( 3.24, 3.48 ) ):
			C.paint( t, x0, x1, 0.66, 2.45, 0.05 )
			C.paint( t, x0 - 0.03, x1 + 0.03, 2.24, 2.45, 0.1 )
		C.paint( t, 0.06, 3.54, 0.64, 0.75, 0.12 )
		C.paint( t, 0.06, 3.54, 2.42, 2.72, 0.08 )
		C.paint( t, 0.02, 3.58, 2.7, 2.84, 0.18 )
		return
	if col == 'entrance':
		return ldn_trim( 'noble', rng )
	if col == 'upper2':
		o = [ ( 1.18, 2.42, 0.62, 2.3 ) ]
		hole_wall( b, o )
		stoned( o[ 0 ], 1 )
		return
	o = [ ( 0.42, 1.36, 0.62, 2.2 if col == 'top' else 2.3 ), ( 2.24, 3.18, 0.62, 2.2 if col == 'top' else 2.3 ) ]
	hole_wall( b, o )
	for q in o:
		stoned( q )
	if col == 'top':
		C.paint( t, 0, W, 2.86, 2.94, 0.05 )
		brackets( 0, W, 2.94, 3.14, 0.24, g[ 'joinery' ], 0.36, 0.1 )
		C.paint( g[ 'joinery' ], 0, W, 3.12, 3.2, 0.3 )


def ldn_trim( col, rng ):

	"""Not a wall: what London's fronts are dressed with (fronts-london.js). A painted wooden shopfront, a pub's, a chain's, a
	terraced house's bay window opened out flat, a dormer, its front door in a porch."""
	ldn_kinds()
	ink, t = g[ 'adoor' ], g[ 'bandstone' ]
	if col in ( 'ground', 'upper' ):
		pub = col == 'upper'
		hole_wall( g[ 'tbrick' ], [ ( 0.06, 3.54, 0, 3.12 ) ], depth = 0.5 )
		for a, b in ( ( 0.06, 1.4 if pub else 1.34 ), ( 2.2 if pub else 2.26, 3.54 ) ):
			C.paint( ink, a, b, 0, 2.5, - 0.14 )
		C.paint( ink, 1.3, 2.3, 2.42, 2.5, - 0.14 )
		# The board for the name, leaning out a little over a moulding.
		C.paint( g[ 'aflat' ], 0.3, 3.3, 2.5, 3.0, lambda u, v: 0.02 + ( v - 2.5 ) * 0.2 )
		C.paint( g[ 'gilt' ] if pub else ink, 0.24, 3.36, 2.44, 2.5, 0.07 )
		C.paint( ink, 0.02, 3.58, 3.0, 3.08, 0.2 )
		C.paint( ink, 0, W, 3.07, 3.16, 0.28 )
		for a in ( 0.06, 3.28 ):
			# Its flat columns, each with a bracket at the top that stops the board.
			C.paint( ink, a, a + 0.26, 0, 2.44, 0.05 )
			C.paint( ink, a - 0.02, a + 0.28, 0, 0.4, 0.08 )
			C.paint( g[ 'aflat' ], a + 0.06, a + 0.2, 0.52, 2.24, 0.025 )
			C.paint( ink, a + 0.1, a + 0.16, 0.6, 2.16, 0.045 )
			C.paint( ink, a - 0.01, a + 0.27, 2.4, 3.04, lambda u, v: 0.08 + 0.2 * np.clip( ( v - 2.4 ) / 0.6, 0, 1 ) ** 1.6 )
			C.paint( g[ 'gilt' ] if pub else ink, a + 0.05, a + 0.21, 2.96, 3.1, 0.3 )
		if pub:
			for a, b in ( ( 0.32, 1.4 ), ( 2.2, 3.28 ) ):
				C.paint( g[ 'glaze' ], a, b, 0, 0.86, - 0.02 )
				C.paint( g[ 'gilt' ], a, b, 0.86, 0.9, 0.02 )
				C.paint( ink, a, b, 0.9, 0.98, 0.05 )
			for a, b in ( ( 0.38, 1.36 ), ( 2.24, 3.22 ) ):
				frame( a, b, 0.98, 2.4, ink, g[ 'etched' ], 0.12, 0.06, 2, ( 1.86, ) )
				C.paint( g[ 'gilt' ], a + 0.12, b - 0.12, 1.94, 1.96, - 0.08 )
				arch( ink, a + 0.05, ( a + b ) / 2, 2.1, 2.36, - 0.08 )
				arch( ink, ( a + b ) / 2, b - 0.05, 2.1, 2.36, - 0.08 )
			C.paint( ink, 1.4, 2.2, 0, 2.42, - 0.36 )
			panelled( 1.44, 2.16, 0.1, 2.0, - 0.3, ink, 2, ( 0.4, ), 1 )
			frame( 1.44, 2.16, 2.06, 2.4, ink, g[ 'etched' ], 0.32, 0.05, 2 )
			C.paint( g[ 'dark' ], 1.4, 2.2, 0, 0.1, - 0.04 )
		else:
			for a, b in ( ( 0.36, 1.32 ), ( 2.28, 3.24 ) ):
				frame( a, b, 0.66, 2.06, ink, g[ 'shopglass' ], 0.12, 0.05, 2 )
				frame( a, b, 2.1, 2.42, ink, g[ 'shopglass' ], 0.12, 0.04, 4 )
				C.paint( ink, a, b, 0.05, 0.6, - 0.06 )
				C.paint( g[ 'aflat' ], a + 0.09, b - 0.09, 0.14, 0.52, - 0.1 )
				C.paint( ink, a + 0.16, b - 0.16, 0.21, 0.45, - 0.07 )
				C.paint( ink, a - 0.03, b + 0.03, 0.6, 0.67, 0.03 )
			C.paint( g[ 'dark' ], 1.34, 2.26, 0, 2.08, - 0.48 )
			frame( 1.4, 2.2, 0, 2.06, ink, g[ 'shopglass' ], 0.42, 0.1, 1, ( 0.55, ) )
			C.paint( ink, 1.5, 2.1, 0.08, 0.5, - 0.38 )
			C.paint( g[ 'brass' ], 1.52, 1.56, 0.9, 1.3, - 0.3 )
			frame( 1.34, 2.26, 2.1, 2.42, ink, g[ 'shopglass' ], 0.12, 0.04, 3 )
		return
	if col == 'upper2':
		# A chain's: glass from the pavement to a flat board, thin dark frames.
		hole_wall( g[ 'psmooth' ], [ ( 0.08, 3.52, 0, 3.05 ) ], depth = 0.4 )
		C.paint( g[ 'aflat' ], 0.08, 3.52, 2.42, 3.05, 0.03 )
		C.paint( g[ 'dark' ], 0.08, 3.52, 2.38, 2.42, 0.05 )
		frame( 0.08, 2.3, 0.12, 2.38, g[ 'cladding' ], g[ 'shopglass' ], 0.14, 0.045, 2 )
		C.paint( g[ 'cladding' ], 0.08, 2.3, 0, 0.12, - 0.06 )
		C.paint( g[ 'dark' ], 2.34, 3.52, 0, 2.38, - 0.36 )
		frame( 2.36, 3.5, 0.0, 2.38, g[ 'cladding' ], g[ 'shopglass' ], 0.3, 0.05, 2, ( 2.06, ) )
		for x in ( 2.86, 3.0 ):
			C.paint( g[ 'steel' ], x - 0.015, x + 0.015, 0.8, 1.5, - 0.2 )
		return
	if col == 'entrance':
		# The bay: a light in each slanting side, two in front, stone posts with leafy caps between them.
		b = g[ 'tbrick' ]
		o = [ ( 0.2, 0.72, 0.78, 2.44 ), ( 1.08, 1.7, 0.78, 2.44 ), ( 1.9, 2.52, 0.78, 2.44 ), ( 2.88, 3.4, 0.78, 2.44 ) ]
		hole_wall( b, o )
		for q in o:
			sash( *q, g[ 'joinery' ], 0.14, 0.06 )
		for x0, x1 in ( ( 0.0, 0.2 ), ( 0.72, 1.08 ), ( 1.7, 1.9 ), ( 2.52, 2.88 ), ( 3.4, 3.6 ) ):
			C.paint( t, x0, x1, 0.7, 2.5, 0.03 )
			m = ( x0 + x1 ) / 2
			C.paint( t, m - 0.07, m + 0.07, 0.78, 2.3, lambda u, v, m = m: 0.03 + np.sqrt( np.maximum( 0.0049 - ( u - m ) ** 2, 0 ) ) )
			C.paint( t, x0, x1, 2.28, 2.5, lambda u, v: 0.06 + 0.08 * np.clip( ( v - 2.28 ) / 0.2, 0, 1 ) + 0.02 * np.sin( u * 90 ) * np.sin( v * 60 ) )
		C.paint( t, 0, W, 0.66, 0.78, 0.1 )
		C.paint( t, 0, W, 2.5, 2.8, 0.05 )
		C.paint( t, 0, W, 2.78, 2.9, 0.12 )
		C.paint( t, 0, W, 2.88, 2.98, 0.18 )
		C.paint( t, 0, W, 0.0, 0.1, 0.05 )
		return
	if col == 'top':
		# A dormer's face, the whole tile: a white sash between lead cheeks, a little pediment.
		hole_wall( g[ 'joinery' ], [ ( 0.66, 2.94, 0.3, 2.62 ) ], depth = 0.3 )
		frame( 0.66, 2.94, 0.3, 2.62, g[ 'joinery' ], g[ 'pane' ], 0.16, 0.1, 3, ( 0.9, 2.04 ) )
		C.paint( g[ 'joinery' ], 0.66, 2.94, 1.4, 1.56, - 0.06 )
		for a in ( 0.1, 3.02 ):
			C.paint( g[ 'joinery' ], a, a + 0.48, 0.12, 2.66, 0.06 )
		C.paint( g[ 'joinery' ], 0, W, 0, 0.16, 0.14 )
		C.paint( g[ 'joinery' ], 0, W, 2.66, 2.8, 0.16 )
		C.paint( g[ 'lead' ], 0, W, 2.8, 3.2, 0.3 )
		return
	# A front door back in its porch: an arch on two stone caps, a coloured door with lights of coloured glass.
	b = g[ 'tbrick' ]
	hole_wall( b, [ ( 0.85, 2.75, 0, 2.72 ) ], depth = 0.9 )
	arch( b, 0.85, 2.75, 1.96, 2.72 )
	C.paint( t, 0.85, 2.75, 0, 2.72, - 0.8 )
	C.paint( g[ 'glaze' ], 0.85, 2.75, 0, 1.0, - 0.78 )
	C.paint( g[ 'tstep' ], 0.85, 2.75, 0, 0.12, - 0.3 )
	panelled( 1.16, 2.44, 0.12, 2.0, - 0.66, ink, 2, ( 0.42, ), 1 )
	frame( 0.98, 2.62, 2.04, 2.66, g[ 'joinery' ], g[ 'etched' ], 0.72, 0.06, 3 )
	for r, out in ( ( 1.2, 0.05 ), ( 1.1, 0.09 ) ):
		C.paint( t, 1.8 - r, 1.8 + r, 1.96, 3.0, out, lambda u, v, r = r: ( np.hypot( ( u - 1.8 ) / r, ( v - 1.96 ) / ( r * 0.82 ) ) < 1 ) & ( ( ( u - 1.8 ) / 0.95 ) ** 2 + ( ( v - 1.96 ) / 0.76 ) ** 2 > 1 ) )
	C.paint( t, 1.6, 2.0, 2.66, 3.06, 0.16, lambda u, v: np.abs( u - 1.8 ) < 0.1 + ( v - 2.66 ) * 0.2 )
	for a in ( 0.58, 2.75 ):
		C.paint( t, a, a + 0.27, 1.78, 1.98, 0.13 )
		C.paint( t, a + 0.04, a + 0.23, 0, 1.78, 0.04 )
		C.paint( t, a, a + 0.27, 0, 0.3, 0.08 )


def syd_kinds():

	ldn_kinds()
	# (Sydney's own: the cement render its terraces' ornaments are cast in, painted; timber doors and louvres in the building's second colour.)
	k( 'cast', '#f7f5f0', pattern = 'render', tint = 0.55 )
	k( 'casting', '#fbfaf6', tint = 0.25 )


def dressed( x0, x1, z0, z1, kind, rise = 0.3 ):

	"""An opening with a round head: the wall's corners back over it, a moulding round it, a keystone."""
	arch( g[ 'render' ], x0, x1, z1 - rise, z1 )
	mid, half = ( x0 + x1 ) / 2, ( x1 - x0 ) / 2
	ring = lambda u, v, r: ( ( u - mid ) / ( half + r ) ) ** 2 + ( np.maximum( v - z1 + rise, 0 ) / ( rise + r ) ) ** 2
	C.paint( kind, x0 - 0.12, x1 + 0.12, z0, z1 + 0.12, 0.05, lambda u, v: ( ring( u, v, 0.11 ) < 1 ) & ( ring( u, v, 0 ) > 1 ) )
	C.paint( kind, x0 - 0.15, x1 + 0.15, z1 - rise - 0.05, z1 + 0.16, 0.09, lambda u, v: ( ring( u, v, 0.15 ) < 1 ) & ( ring( u, v, 0.1 ) > 1 ) )
	C.paint( kind, mid - 0.09, mid + 0.09, z1 - 0.03, z1 + 0.2, 0.12, lambda u, v: np.abs( u - mid ) < 0.045 + ( v - z1 + 0.03 ) * 0.18 )
	for a in ( x0 - 0.15, x1 - 0.01 ):
		C.paint( kind, a, a + 0.16, z1 - rise - 0.1, z1 - rise, 0.1 )


def sill( q, kind ):

	block( q[ 0 ] - 0.16, q[ 1 ] + 0.16, q[ 2 ] - 0.1, q[ 2 ], - 0.12, 0, kind, 'drip' )


def syd_terrace( col, rng ):

	"""A terrace house of Paddington, Glebe or Surry Hills: cement render painted, a door under a fanlight beside a tall window, glazed
	doors with louvres out onto the balcony, round heads with mouldings; and the parapet that hides the roof (`noble`): brackets,
	a row of rings, and over it the shell and scrolls of the middle. The balcony with its iron lace is fronts-sydney.js's."""
	syd_kinds()
	s, t, j = g[ 'render' ], g[ 'cast' ], g[ 'joinery' ]
	if col in ( 'ground', 'entrance' ):
		door = col == 'entrance'
		o = [ ( 0.42, 1.36, 0, 2.72 ), ( 1.98, 3.14, 0.42, 2.72 ) ] if door else [ ( 0.46, 1.42, 0.42, 2.72 ), ( 2.18, 3.14, 0.42, 2.72 ) ]
		hole_wall( s, o )
		for i, q in enumerate( o ):
			if door and not i:
				C.paint( j, q[ 0 ], q[ 1 ], 0, 2.72, - 0.2 )
				panelled( 0.5, 1.28, 0.04, 2.06, - 0.17, g[ 'adoor' ], 2, ( 0.42, ), 0 )
				C.paint( g[ 'brass' ], 1.18, 1.23, 0.98, 1.05, - 0.1 )
				C.paint( g[ 'panedark' ], 0.5, 1.28, 2.16, 2.66, - 0.19, lambda u, v: ( ( u - 0.89 ) / 0.39 ) ** 2 + ( np.maximum( v - 2.36, 0 ) / 0.3 ) ** 2 < 1 )
				C.paint( j, 0.88, 0.9, 2.16, 2.66, - 0.17 )
				C.paint( j, q[ 0 ], q[ 1 ], 2.06, 2.16, - 0.12 )
			else:
				frame( *q, j, g[ 'pane' ], 0.16, 0.055, 2 if door else 1 )
				C.paint( j, q[ 0 ], q[ 1 ], 1.5, 1.57, - 0.08 )
				sill( q, t )
			dressed( *q, t, 0.34 )
		for a, b in ( ( 0, 0.26 ), ( 1.52, W ) ) if door else ( ( 0, W ), ):
			C.paint( g[ 'plinth' ], a, b, 0, 0.26, 0.02 )
		C.paint( t, 0, W, 2.98, 3.08, 0.05 )
		return
	if col == 'noble':
		# The parapet, from the eaves up: 1.3 m of it, and what stands on its middle over that.
		C.paint( s, 0, W, 0, H, 0.0 )
		C.paint( t, 0, W, 0, 0.1, 0.1 )
		C.paint( t, 0, W, 0.08, 0.2, 0.2 )
		brackets( 0, W, - 0.02, 0.1, 0.16, t, 0.36, 0.1 )
		n = 9
		for i in range( n ):
			x = ( i + 0.5 ) * W / n
			C.paint( g[ 'dark' ], x - 0.17, x + 0.17, 0.32, 0.9, - 0.12, lambda u, v: np.hypot( u - x, v - 0.6 ) < 0.15 )
			C.paint( s, x - 0.17, x + 0.17, 0.42, 0.78, - 0.02, lambda u, v: np.hypot( u - x, v - 0.6 ) > 0.15 )
			C.paint( t, x - 0.2, x + 0.2, 0.36, 0.84, 0.04, lambda u, v: np.abs( np.hypot( u - x, v - 0.6 ) - 0.17 ) < 0.035 )
			C.paint( t, x - 0.06, x + 0.06, 0.54, 0.66, - 0.06, lambda u, v: np.hypot( u - x, v - 0.6 ) < 0.05 )
			C.paint( t, x + 0.12, x + 0.28, 0.3, 0.9, 0.02, lambda u, v: np.abs( u - x - 0.2 ) < 0.03 )
		C.paint( t, 0, W, 0.24, 0.34, 0.05 )
		C.paint( t, 0, W, 0.92, 1.04, 0.08 )
		C.paint( t, 0, W, 1.02, 1.16, 0.18 )
		C.paint( t, 0, W, 1.14, 1.3, 0.24 )
		# (The shell under a round head, for fronts-sydney.js to cut out: 1.3 m and up, a tile's middle.)
		mid, foot = 1.8, 1.42
		C.paint( t, 0.7, 2.9, 1.3, 1.42, 0.12 )
		fan = lambda u, v: np.hypot( ( u - mid ) / 0.62, ( v - foot ) / 0.74 )
		C.paint( t, 0.9, 2.7, 1.42, 2.4, 0.1, lambda u, v: ( fan( u, v ) < 1.16 ) & ( fan( u, v ) > 0.98 ) )
		C.paint( t, 0.9, 2.7, 1.42, 2.4, lambda u, v: - 0.02 + 0.07 * np.abs( np.cos( np.arctan2( ( v - foot ) / 0.74, ( u - mid ) / 0.62 ) * 5.5 ) ), lambda u, v: ( fan( u, v ) < 0.98 ) & ( fan( u, v ) > 0.12 ) )
		C.paint( t, mid - 0.14, mid + 0.14, 1.42, 1.6, 0.12, lambda u, v: np.hypot( ( u - mid ) / 0.14, ( v - foot ) / 0.16 ) < 1 )
		for side in ( - 1, 1 ):
			x = mid + side * 0.86
			C.paint( t, x - 0.24, x + 0.24, 1.42, 1.9, 0.08, lambda u, v: ( np.hypot( u - x, v - 1.56 ) * 9 - np.arctan2( v - 1.56, ( u - x ) * side ) / 2 / math.pi ) % 1 < 0.62 )
		return
	if col == 'upper':
		o = [ ( 0.62, 1.36, 0.04, 2.56 ), ( 2.24, 2.98, 0.04, 2.56 ) ]
		hole_wall( s, o )
		for q in o:
			C.paint( j, q[ 0 ], q[ 1 ], q[ 2 ], q[ 3 ], - 0.16 )
			for a in ( q[ 0 ] + 0.05, ( q[ 0 ] + q[ 1 ] ) / 2 + 0.01 ):
				C.paint( g[ 'pane' ], a + 0.03, a + 0.28, 0.62, 2.0, - 0.15 )
				C.paint( j, a + 0.03, a + 0.28, 1.28, 1.31, - 0.13 )
				C.paint( j, a + 0.04, a + 0.27, 0.14, 0.5, - 0.13 )
			C.paint( g[ 'pane' ], q[ 0 ] + 0.07, q[ 1 ] - 0.07, 2.14, 2.5, - 0.15 )
			C.paint( j, q[ 0 ], q[ 1 ], 2.05, 2.13, - 0.1 )
			dressed( *q, t, 0.3 )
			shutters( q[ 0 ] - 0.08, q[ 1 ] + 0.08, 0.06, 2.24, 0.38, 0.06 )
		C.paint( t, 0, W, 3.06, 3.2, 0.06 )
		return
	low, up = ( 0.62, 2.3 ) if col == 'upper2' else ( 0.6, 2.06 )
	o = [ ( 0.52, 1.34, low, up ), ( 2.26, 3.08, low, up ) ]
	hole_wall( s, o )
	for q in o:
		sash( *q, j, 0.14, 0.055 )
		dressed( *q, t, 0.2 )
		sill( q, t )
		for a in ( q[ 0 ] - 0.1, q[ 1 ] - 0.02 ):
			C.paint( t, a, a + 0.12, q[ 2 ] - 0.24, q[ 2 ] - 0.1, 0.08 )
	if col == 'top':
		C.paint( t, 0, W, 2.5, 2.58, 0.05 )
		C.paint( t, 0, W, 2.96, 3.06, 0.06 )
	else:
		C.paint( t, 0, W, 0, 0.08, 0.06 )


def cape_row( col, rng ):

	"""A house of Bo-Kaap: smooth plaster in one strong colour with everything round it white, a small-paned sash either side of a
	panelled door under its fanlight. The steps, the ledge and the shaped wall over it are fronts-cape-town.js's. ( `top`: that wall. )"""
	syd_kinds()
	s, t, j = g[ 'render' ], k( 'cape_white', '#f6f4ee', pattern = 'render' ), g[ 'trim' ]
	def window( q ):
		sash( *q, j, 0.13, 0.05 )
		for i in ( 1, 2 ):
			x = q[ 0 ] + ( q[ 1 ] - q[ 0 ] ) * i / 3
			C.paint( j, x - 0.012, x + 0.012, q[ 2 ], q[ 3 ], - 0.07 )
		for i in ( 1, 3 ):
			z = q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * i / 4
			C.paint( j, q[ 0 ], q[ 1 ], z - 0.012, z + 0.012, - 0.07 )
		surround( *q, t, 0.1, 0.035, 0, 0.1 )
	if col == 'top':
		C.paint( s, 0, W, 0, H, 0.0 )
		C.paint( t, 0, W, 0, 0.12, 0.08 )
		for a, b in ( ( 0.2, 1.0 ), ( 1.2, 2.4 ), ( 2.6, 3.4 ) ):
			for c, d, e, f in ( ( a, b, 0.42, 0.47 ), ( a, b, 0.95, 1.0 ), ( a, a + 0.05, 0.42, 1.0 ), ( b - 0.05, b, 0.42, 1.0 ) ):
				C.paint( t, c, d, e, f, 0.03 )
		return
	if col in ( 'ground', 'entrance' ):
		door = col == 'entrance'
		o = [ ( 0.34, 1.04, 0.75, 2.42 ), ( 1.42, 2.18, 0.06, 2.62 ), ( 2.56, 3.26, 0.75, 2.42 ) ] if door else [ ( 0.42, 1.2, 0.75, 2.42 ), ( 2.4, 3.18, 0.75, 2.42 ) ]
		hole_wall( s, o )
		for i, q in enumerate( o ):
			if door and i == 1:
				C.paint( j, q[ 0 ], q[ 1 ], q[ 2 ], q[ 3 ], - 0.18 )
				panelled( q[ 0 ] + 0.05, q[ 1 ] - 0.05, 0.08, 2.08, - 0.15, g[ 'adoor' ], 2, ( 0.42, ), 0 )
				C.paint( g[ 'brass' ], 2.03, 2.08, 1.0, 1.07, - 0.08 )
				C.paint( g[ 'pane' ], q[ 0 ] + 0.06, q[ 1 ] - 0.06, 2.2, 2.56, - 0.16 )
				C.paint( j, 1.79, 1.81, 2.2, 2.56, - 0.13 )
				surround( *q, t, 0.13, 0.05, 0.1, 0 )
			else:
				window( q )
		C.paint( t, 0, W, 0, 0.22, 0.03 )
		if door:
			C.paint( g[ 'adoor' ], 1.47, 2.13, 0.08, 0.24, - 0.12 )
		C.paint( t, 0, W, 3.06, 3.2, 0.05 )
		return
	o = [ ( 0.36, 1.06, 0.62, 2.3 ), ( 1.45, 2.15, 0.62, 2.3 ), ( 2.54, 3.24, 0.62, 2.3 ) ] if col == 'upper' else [ ( 0.52, 1.28, 0.62, 2.3 ), ( 2.32, 3.08, 0.62, 2.3 ) ]
	hole_wall( s, o )
	for q in o:
		window( q )


def worn():

	"""Old lime plaster: washed out in patches by the rain, darker where it stays damp."""
	tone, out = painted( 'stucco', strong = 0.8, relief = 0.014 )
	broad, fine = noise( 2, 71, 5 ), noise( 7, 73, 5 )
	patch = np.clip( ( broad - 0.56 ) * 9, 0, 1 ) * np.clip( ( fine - 0.42 ) * 6, 0, 1 )
	return tone * ( 0.86 + 0.26 * broad + 0.1 * ( fine - 0.5 ) + 0.1 * patch )[ ..., None ], out - 0.004 * patch


PATTERNS[ 'worn' ] = worn


def rome_kinds():

	ldn_kinds()
	# (Travertine for whatever is stone, grey tufa at the foot of a wall, wooden doors in the building's second colour or brown.)
	k( 'oldwall', '#f4f1ea', pattern = 'worn', tint = 1 )
	k( 'trav', '#e4dac6', pattern = 'render', tint = 0.12 )
	k( 'travblock', '#ded3be', pattern = 'rustic', tint = 0.15 )
	k( 'tufa', '#a39a8c', pattern = 'render' )
	k( 'oak', '#5a3d28', pattern = 'grain' )
	k( 'pinewood', '#8a6a48', pattern = 'grain' )
	k( 'casement', '#e6e0d2' )


def persiane( x0, x1, z0, z1, how = 'open' ):

	"""Louvred shutters: folded back against the wall, both pulled to, one of the two pulled to, or their lower halves pushed out."""
	mid, wide = ( x0 + x1 ) / 2, ( x1 - x0 ) / 2
	leaf = lambda a, out: (
		C.paint( g[ 'shutterframe' ], a, a + wide, z0, z1, out ),
		[ C.paint( g[ 'shutter' ], a + 0.05, a + wide - 0.05, c, d, out + 0.004 ) for c, d in ( ( z0 + 0.07, z0 + ( z1 - z0 ) * 0.36 ), ( z0 + ( z1 - z0 ) * 0.36 + 0.06, z0 + ( z1 - z0 ) * 0.68 ), ( z0 + ( z1 - z0 ) * 0.68 + 0.06, z1 - 0.07 ) ) ] )
	if how in ( 'open', 'half' ):
		leaf( x0 - wide - 0.03, 0.085 )
	if how == 'open':
		leaf( x1 + 0.03, 0.085 )
	if how in ( 'shut', 'half', 'flap' ):
		leaf( mid, - 0.05 )
	if how in ( 'shut', 'flap' ):
		leaf( x0, - 0.05 )
	if how == 'flap':
		z = z0 + ( z1 - z0 ) * 0.36
		C.paint( g[ 'shutter' ], x0 + 0.04, x1 - 0.04, z0 + 0.05, z, lambda u, v: 0.04 + ( z - v ) / ( z - z0 ) * 0.3 )
	# (Its iron hooks.)
	for a in ( x0 - 0.05, x1 + 0.02 ):
		for z in ( z0 + 0.2, z1 - 0.26 ):
			C.paint( g[ 'iron' ], a, a + 0.03, z, z + 0.06, 0.1 )


def casements( q, bars = 2 ):

	frame( *q, g[ 'casement' ], g[ 'pane' ], 0.2, 0.05, 2, tuple( q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * ( i + 1 ) / ( bars + 1 ) for i in range( bars ) ) )


def grated( x0, x1, z0, z1, step = 0.15 ):

	"""The iron bars over a ground floor's window, a ring where they cross."""
	n, m = max( 2, round( ( x1 - x0 ) / step ) ), max( 2, round( ( z1 - z0 ) / step / 1.6 ) )
	for i in range( n + 1 ):
		x = x0 + ( x1 - x0 ) * i / n
		C.paint( g[ 'iron' ], x - 0.013, x + 0.013, z0, z1, 0.06 )
	for j in range( m + 1 ):
		z = z0 + ( z1 - z0 ) * j / m
		C.paint( g[ 'iron' ], x0, x1, z - 0.013, z + 0.013, 0.065 )


def portone( x0, x1, spring, rise, wall_, stone, door, blocks = True, back = 0.34 ):

	"""A palazzo's great door: a round arch of blocks long and short, wooden leaves with bosses, a fanlight in iron."""
	mid, half, top = ( x0 + x1 ) / 2, ( x1 - x0 ) / 2, spring + rise
	hole_wall( wall_, [ ( x0, x1, 0, top ) ], depth = 0.5 )
	arch( wall_, x0, x1, spring, top )
	C.paint( door, x0, x1, 0, top, - back )
	w = half / 2
	for i in range( 4 ):
		for c, d in ( ( 0.12, 0.62 ), ( 0.72, 1.32 ), ( 1.42, spring - 0.1 ) ):
			a = x0 + i * w + 0.06
			C.paint( door, a, a + w - 0.12, c, d, - back - 0.05 )
			C.paint( door, a + 0.06, a + w - 0.18, c + 0.06, d - 0.06, - back + 0.01 )
	C.paint( g[ 'dark' ], mid - 0.012, mid + 0.012, 0, spring, - back + 0.03 )
	for x in ( mid - 0.14, mid + 0.14 ):
		C.paint( g[ 'brass' ], x - 0.05, x + 0.05, 1.02, 1.14, - back + 0.08, lambda u, v, x = x: np.hypot( u - x, v - 1.08 ) < 0.045 )
	C.paint( stone, x0, x1, spring - 0.06, spring + 0.06, - back + 0.12 )
	C.paint( g[ 'panedark' ], x0, x1, spring + 0.06, top, - back + 0.01 )
	for i in range( 1, 8 ):
		a = math.pi * i / 8
		C.paint( g[ 'iron' ], x0, x1, spring + 0.06, top, - back + 0.05, lambda u, v, a = a: np.abs( ( u - mid ) / half * math.sin( a ) - ( v - spring ) / rise * math.cos( a ) ) < 0.03 )
	C.paint( g[ 'iron' ], x0, x1, spring + 0.06, top, - back + 0.05, lambda u, v: np.abs( np.hypot( ( u - mid ) / half, ( v - spring ) / rise ) - 0.5 ) < 0.035 )
	# The arch's stones, alternately long and short, and its keystone.
	n = round( spring / 0.34 )
	for i in range( n ):
		z0, z1, wide = i * spring / n, ( i + 1 ) * spring / n, 0.34 if i % 2 == 0 or not blocks else 0.22
		for a, b in ( ( x0 - wide, x0 ), ( x1, x1 + wide ) ):
			C.paint( stone, a, b, z0 + 0.012, z1 - 0.012, 0.07 )
	stones = 11
	def ring( u, v ):
		return np.hypot( ( u - mid ) / half, ( v - spring ) / rise )
	for i in range( stones ):
		wide = 1.42 if i % 2 == 0 else 1.28
		a0, a1 = math.pi * i / stones, math.pi * ( i + 1 ) / stones
		C.paint( stone, x0 - 0.6, x1 + 0.6, spring, top + 0.6, 0.07, lambda u, v, a0 = a0, a1 = a1, wide = wide: ( ring( u, v ) > 1 ) & ( ring( u, v ) < wide ) & ( np.arctan2( ( v - spring ) / rise, ( u - mid ) / half ) > a0 + 0.012 ) & ( np.arctan2( ( v - spring ) / rise, ( u - mid ) / half ) < a1 - 0.012 ) )
	C.paint( stone, mid - 0.16, mid + 0.16, top - 0.04, top + 0.3, 0.16, lambda u, v: np.abs( u - mid ) < 0.09 + ( v - top + 0.04 ) * 0.2 )


def roma( col, rng ):

	"""A house or a small palazzo of Rome's old middle: ochre plaster gone soft with age, travertine round every window, green-grey
	louvred shutters, a great arched door, little windows up under the eaves."""
	rome_kinds()
	s, t = g[ 'oldwall' ], g[ 'trav' ]
	two = ( ( 0.52, 1.28 ), ( 2.32, 3.08 ) )
	if col == 'ground':
		o = [ ( a + 0.02, b - 0.02, 1.0, 2.3 ) for a, b in two ]
		hole_wall( s, o )
		for q in o:
			casements( q, 1 )
			surround( *q, t, 0.13, 0.05, 0.09, 0.12 )
			grated( q[ 0 ] - 0.02, q[ 1 ] + 0.02, q[ 2 ], q[ 3 ] )
		C.paint( g[ 'tufa' ], 0, W, 0, 0.62, 0.05 )
		C.paint( t, 0, W, 0.6, 0.7, 0.08 )
		C.paint( t, 0, W, 3.0, 3.2, 0.08 )
		C.paint( t, 0, W, 3.1, 3.2, 0.12 )
		return
	if col == 'entrance':
		portone( 0.98, 2.62, 1.86, 0.78, s, t, g[ 'oak' ] )
		for a, b in ( ( 0, 0.64 ), ( 2.96, W ) ):
			C.paint( g[ 'tufa' ], a, b, 0, 0.62, 0.05 )
			C.paint( t, a, b, 0.6, 0.7, 0.08 )
		# (A number on its little marble plate, two lamps.)
		C.paint( g[ 'white' ], 3.1, 3.28, 1.86, 2.0, 0.03 )
		for x in ( 0.46, 3.14 ):
			C.paint( g[ 'iron' ], x - 0.02, x + 0.02, 2.3, 2.5, 0.2 )
			C.paint( k( 'lampglass', '#f3e6c4' ), x - 0.08, x + 0.08, 2.1, 2.34, 0.2 )
			C.paint( g[ 'iron' ], x - 0.1, x + 0.1, 2.33, 2.4, 0.22 )
		C.paint( t, 0, W, 3.0, 3.2, 0.08 )
		C.paint( t, 0, W, 3.1, 3.2, 0.12 )
		return
	if col == 'top':
		o = [ ( a + 0.05, b - 0.05, 0.62, 1.66 ) for a, b in two ]
		hole_wall( s, o )
		for i, q in enumerate( o ):
			casements( q, 1 )
			surround( *q, t, 0.1, 0.04, 0, 0.09 )
			persiane( *q, 'open' if i else 'half' )
		C.paint( t, 0, W, 2.3, 2.38, 0.06 )
		# The cornice under the eaves: a row of small brackets.
		brackets( 0, W, 2.62, 2.9, 0.26, t, 0.3, 0.12 )
		C.paint( t, 0, W, 2.52, 2.62, 0.08 )
		C.paint( t, 0, W, 2.88, 3.04, 0.32 )
		C.paint( t, 0, W, 3.02, 3.2, 0.42 )
		return
	if col == 'noble':
		o = [ ( a, b, 0.4, 2.24 ) for a, b in two ]
		hole_wall( s, o )
		for i, q in enumerate( o ):
			casements( q, 2 )
			surround( *q, t, 0.15, 0.06, 0, 0 )
			hood( q[ 0 ] - 0.12, q[ 1 ] + 0.12, 2.5, t, 'round' if i else 'gable', 0.22 )
			C.paint( t, q[ 0 ] - 0.24, q[ 1 ] + 0.24, 0.28, 0.4, 0.16 )
			for a in ( q[ 0 ] - 0.14, q[ 1 ] ):
				C.paint( t, a, a + 0.14, 0.06, 0.28, 0.1 )
		C.paint( t, 0, W, 0, 0.07, 0.07 )
		return
	upper = col == 'upper'
	o = [ ( a, b, 0.5, 2.24 ) for a, b in two ]
	hole_wall( s, o )
	for i, q in enumerate( o ):
		casements( q, 2 )
		surround( *q, t, 0.11, 0.045, 0.1 if upper else 0, 0.1 )
		persiane( *q, ( 'open', 'half' )[ i ] if upper else ( 'flap', 'open' )[ i ] )
	if upper:
		C.paint( t, 0, W, 0, 0.1, 0.06 )
	else:
		# (A drainpipe, and a line somebody's hung out.)
		C.paint( k( 'copper', '#7d6a52' ), 1.76, 1.84, 0, H, lambda u, v: 0.04 + np.sqrt( np.maximum( 0.0016 - ( u - 1.8 ) ** 2, 0 ) ) )


def roma_grand( col, rng ):

	"""The capital's streets of the 1880s (Prati, Via Nazionale, the Esquilino): five tall floors, a rusticated ground floor of arches,
	a window with a pediment and a balustrade to every bay, a cornice like a palace's."""
	rome_kinds()
	s, t, r = g[ 'render' ], g[ 'trav' ], g[ 'travblock' ]
	two = ( ( 0.5, 1.3 ), ( 2.3, 3.1 ) )
	if col == 'entrance':
		portone( 0.92, 2.68, 1.9, 0.84, r, t, g[ 'oak' ], False )
		C.paint( t, 0, W, 2.98, 3.2, 0.1 )
		C.paint( t, 0, W, 3.08, 3.2, 0.18 )
		return
	if col == 'ground':
		hole_wall( r, [ ( 0.62, 2.98, 0, 2.78 ) ], depth = 0.5 )
		arch( r, 0.62, 2.98, 1.78, 2.78 )
		frame( 0.62, 2.98, 0.42, 2.78, g[ 'oak' ], g[ 'shopglass' ], 0.32, 0.07, 3, ( 1.84, ) )
		C.paint( t, 0.62, 2.98, 0, 0.42, - 0.12 )
		ring = lambda u, v: np.hypot( ( u - 1.8 ) / 1.18, ( v - 1.78 ) / 1.0 )
		C.paint( t, 0.4, 3.2, 1.78, 3.0, 0.08, lambda u, v: ( ring( u, v ) > 1 ) & ( ring( u, v ) < 1.12 ) )
		C.paint( t, 1.64, 1.96, 2.7, 3.02, 0.16, lambda u, v: np.abs( u - 1.8 ) < 0.09 + ( v - 2.7 ) * 0.2 )
		C.paint( t, 0, W, 2.98, 3.2, 0.1 )
		C.paint( t, 0, W, 3.08, 3.2, 0.18 )
		return
	if col == 'top':
		o = [ ( a + 0.04, b - 0.04, 0.5, 1.72 ) for a, b in two ]
		hole_wall( s, o )
		for i, q in enumerate( o ):
			casements( q, 1 )
			surround( *q, t, 0.11, 0.05, 0, 0.1 )
			persiane( *q, 'half' if i else 'open' )
		C.paint( t, 0, W, 0, 0.12, 0.08 )
		C.paint( t, 0, W, 2.04, 2.14, 0.08 )
		# A frieze with roses in it between the brackets of the great cornice.
		for i in range( 6 ):
			x = ( i + 0.5 ) * W / 6
			C.paint( t, x - 0.1, x + 0.1, 2.28, 2.48, 0.07, lambda u, v, x = x: np.hypot( u - x, v - 2.38 ) < 0.08 + 0.02 * np.cos( np.arctan2( v - 2.38, u - x ) * 6 ) )
			C.paint( t, x + 0.2, x + 0.4, 2.2, 2.78, lambda u, v: 0.06 + 0.5 * np.clip( ( v - 2.2 ) / 0.5, 0, 1 ) ** 1.8 )
		C.paint( t, 0, W, 2.6, 2.78, 0.12 )
		C.paint( t, 0, W, 2.78, 2.94, 0.6 )
		C.paint( t, 0, W, 2.92, 3.08, 0.7 )
		C.paint( t, 0, W, 3.06, 3.2, 0.78 )
		return
	if col == 'noble':
		o = [ ( a, b, 0.24, 2.2 ) for a, b in two ]
		hole_wall( s, o )
		for i, q in enumerate( o ):
			casements( q, 2 )
			surround( *q, t, 0.1, 0.05, 0, 0 )
			for a in ( q[ 0 ] - 0.26, q[ 1 ] + 0.12 ):
				# (A half column either side.)
				C.paint( t, a, a + 0.14, 0.24, 2.3, lambda u, v, a = a: 0.06 + 0.1 * np.sqrt( np.maximum( 1 - ( ( u - a - 0.07 ) / 0.07 ) ** 2, 0 ) ) )
				C.paint( t, a - 0.03, a + 0.17, 2.26, 2.4, 0.2 )
			hood( q[ 0 ] - 0.18, q[ 1 ] + 0.18, 2.4, t, 'gable', 0.28 )
			C.paint( t, q[ 0 ] - 0.3, q[ 1 ] + 0.3, 0, 0.1, 0.34 )
			balusters( q[ 0 ] - 0.28, q[ 1 ] + 0.28, 0.1, 0.78, 0.3, t )
		return
	o = [ ( a, b, 0.48, 2.3 ) for a, b in two ]
	hole_wall( s, o )
	for i, q in enumerate( o ):
		casements( q, 2 )
		surround( *q, t, 0.13, 0.055, 0, 0.11 )
		if col == 'upper':
			hood( q[ 0 ] - 0.08, q[ 1 ] + 0.08, 2.62, t, 'flat', 0.2 )
		else:
			mid = ( q[ 0 ] + q[ 1 ] ) / 2
			C.paint( t, mid - 0.13, mid + 0.13, 2.28, 2.62, 0.13, lambda u, v: np.abs( u - mid ) < 0.07 + ( v - 2.28 ) * 0.16 )
			C.paint( t, q[ 0 ] - 0.2, q[ 1 ] + 0.2, 2.56, 2.66, 0.14 )
		persiane( *q, ( 'open', 'open' )[ i ] if col == 'upper' else ( 'half', 'flap' )[ i ] )
	C.paint( t, 0, W, 0, 0.09, 0.07 )
	C.paint( t, 0, W, 0.09, 0.14, 0.04 )


def roma_trim( col, rng ):

	"""Not a wall: what Rome's fronts are dressed with (fronts-rome.js). A shop in a travertine frame, a bar with folding wooden doors under
	two arches, a workshop with its shutters thrown back, a palazzo's carriage door, the underside of the eaves, and a sheet of
	small things: a shutter, a street shrine, a flower box."""
	rome_kinds()
	s, t = g[ 'oldwall' ], g[ 'trav' ]
	if col == 'ground':
		hole_wall( s, [ ( 0.48, 3.12, 0, 2.52 ) ], depth = 0.5 )
		C.paint( t, 0.2, 0.48, 0, 2.52, 0.08 )
		C.paint( t, 3.12, 3.4, 0, 2.52, 0.08 )
		C.paint( t, 0.2, 3.4, 2.52, 2.82, 0.08 )
		C.paint( t, 0.14, 3.46, 2.82, 2.96, 0.17 )
		C.paint( g[ 'aflat' ], 0.48, 3.12, 2.1, 2.52, - 0.1 )
		C.paint( g[ 'brass' ], 0.48, 3.12, 2.1, 2.13, - 0.08 )
		for a, b in ( ( 0.48, 1.3 ), ( 2.3, 3.12 ) ):
			frame( a, b, 0.44, 2.1, g[ 'adoor' ], g[ 'shopglass' ], 0.2, 0.05 )
			C.paint( t, a, b, 0, 0.44, - 0.12 )
		C.paint( g[ 'dark' ], 1.3, 2.3, 0, 2.1, - 0.46 )
		frame( 1.34, 2.26, 0, 2.1, g[ 'adoor' ], g[ 'shopglass' ], 0.42, 0.07, 1, () )
		C.paint( g[ 'brass' ], 1.46, 1.5, 0.85, 1.3, - 0.32 )
		C.paint( t, 1.3, 2.3, 0, 0.08, - 0.02 )
	elif col == 'upper':
		o = [ ( 0.34, 1.62 ), ( 1.98, 3.26 ) ]
		hole_wall( s, [ ( a, b, 0, 2.6 ) for a, b in o ], depth = 0.5 )
		for a, b in o:
			mid, half = ( a + b ) / 2, ( b - a ) / 2
			arch( s, a, b, 1.96, 2.6 )
			ring = lambda u, v: np.hypot( ( u - mid ) / half, np.maximum( v - 1.96, 0 ) / 0.64 )
			C.paint( t, a - 0.18, b + 0.18, 0, 2.86, 0.07, lambda u, v: ( ring( u, v ) > 1 ) & ( ring( u, v ) < 1.26 ) )
			C.paint( t, mid - 0.1, mid + 0.1, 2.56, 2.86, 0.14, lambda u, v: np.abs( u - mid ) < 0.06 + ( v - 2.56 ) * 0.14 )
			C.paint( g[ 'dark' ], a, b, 0, 2.6, - 0.44 )
			for i in range( 4 ):
				x = a + i * ( b - a ) / 4
				frame( x, x + ( b - a ) / 4, 0 if i in ( 1, 2 ) else 0.5, 1.96, g[ 'oak' ], g[ 'shopglass' ], 0.3 if i in ( 0, 3 ) else 0.36, 0.05 )
				if i in ( 0, 3 ):
					C.paint( g[ 'oak' ], x, x + ( b - a ) / 4, 0, 0.5, - 0.26 )
			C.paint( g[ 'oak' ], a, b, 1.92, 2.02, - 0.2 )
			frame( a, b, 2.02, 2.6, g[ 'oak' ], g[ 'panedark' ], 0.3, 0.05, 4 )
			C.paint( t, a, b, 0, 0.07, 0.02 )
		for a, b in ( ( 0, 0.16 ), ( 1.8, 1.8 ), ( 3.44, W ) ):
			C.paint( g[ 'tufa' ], a, b, 0, 0.5, 0.04 )
	elif col == 'upper2':
		hole_wall( s, [ ( 1.02, 2.58, 0, 2.5 ) ], depth = 0.5 )
		C.paint( t, 0.84, 1.02, 0, 2.5, 0.07 )
		C.paint( t, 2.58, 2.76, 0, 2.5, 0.07 )
		C.paint( t, 0.84, 2.76, 2.5, 2.74, 0.07 )
		C.paint( g[ 'dark' ], 1.02, 2.58, 0, 2.5, - 0.46 )
		frame( 1.02, 2.58, 0, 2.5, g[ 'casement' ], g[ 'shopglass' ], 0.4, 0.06, 2, ( 2.0, ) )
		# The shutters that close it, thrown back on the wall: planks, with an iron strap.
		for a in ( 0.06, 2.78 ):
			C.paint( k( 'planks', '#e4e4e4', pattern = 'upright', accent = 1 ), a, a + 0.76, 0.04, 2.46, 0.11 )
			for z in ( 0.4, 1.96 ):
				C.paint( g[ 'iron' ], a, a + 0.7, z, z + 0.06, 0.13 )
		C.paint( t, 1.02, 2.58, 0, 0.08, 0.02 )
	elif col == 'entrance':
		portone( 0.74, 2.86, 1.72, 1.02, s, t, g[ 'oak' ] )
		C.paint( t, 0.1, 3.5, 3.04, 3.2, 0.14 )
	elif col == 'top':
		# (From the wall, at the tile's foot, out to the gutter at half its height: boards and the rafters under them. Over that a flower box's leaves.)
		C.paint( g[ 'pinewood' ], 0, W, 0, 1.6, - 0.14 )
		for i in range( 1, 16 ):
			C.paint( g[ 'dark' ], 0, W, i * 0.1 - 0.004, i * 0.1 + 0.004, - 0.139 )
		for i in range( 9 ):
			x = ( i + 0.5 ) * W / 9
			C.paint( g[ 'oak' ], x - 0.07, x + 0.07, 0, 1.6, 0 )
		C.paint( g[ 'oak' ], 0, W, 1.48, 1.6, 0.02 )
		C.paint( k( 'leaf', '#4c6a34', pattern = 'grain' ), 0, W, 1.6, H, lambda u, v: 0.22 * noise( 14, 81, 3 )[ C.span( 0, W, 1.6, H ) ] )
		C.paint( k( 'leaf2', '#6b8a45', pattern = 'grain' ), 0, W, 1.6, H, lambda u, v: 0.3 * noise( 17, 83, 3 )[ C.span( 0, W, 1.6, H ) ] - 0.055 )
		blossom = noise( 26, 87, 2 )[ C.span( 0, W, 1.6, H ) ]
		C.paint( k( 'geranium', '#b8323a' ), 0, W, 2.2, H, 0.2, lambda u, v: noise( 26, 87, 2 )[ C.span( 0, W, 2.2, H ) ] > 0.68 )
	else:
		wall( s )
		# A shutter filling the first quarter.
		C.paint( g[ 'shutterframe' ], 0, 0.9, 0, H, 0.1 )
		for c, d in ( ( 0.14, 1.12 ), ( 1.24, 2.1 ), ( 2.22, 3.06 ) ):
			C.paint( g[ 'shutter' ], 0.1, 0.8, c, d, 0.104 )
		# The street shrine: a painting of a mother and child under glass, in a frame with a little roof and rays.
		C.paint( g[ 'white' ], 1.3, 2.5, 0.5, 2.7, 0.06, lambda u, v: ( ( u - 1.9 ) / 0.58 ) ** 2 + ( ( v - 1.6 ) / 1.05 ) ** 2 < 1 + 0.1 * np.cos( np.arctan2( v - 1.6, u - 1.9 ) * 24 ) )
		C.paint( g[ 'gilt' ], 1.4, 2.4, 0.7, 2.5, 0.12, lambda u, v: ( ( u - 1.9 ) / 0.42 ) ** 2 + ( ( v - 1.6 ) / 0.74 ) ** 2 < 1 )
		C.paint( k( 'icon', '#3d4a66' ), 1.5, 2.3, 0.9, 2.3, 0.125, lambda u, v: ( ( u - 1.9 ) / 0.34 ) ** 2 + ( ( v - 1.6 ) / 0.64 ) ** 2 < 1 )
		C.paint( k( 'robe', '#26407a' ), 1.6, 2.2, 0.98, 1.9, 0.13, lambda u, v: np.abs( u - 1.9 ) < 0.24 - ( v - 1.0 ) * 0.14 )
		C.paint( k( 'skin', '#d9ab86' ), 1.8, 2.0, 1.78, 2.02, 0.135, lambda u, v: np.hypot( ( u - 1.9 ) / 0.075, ( v - 1.9 ) / 0.1 ) < 1 )
		C.paint( k( 'skin', '#d9ab86' ), 1.94, 2.1, 1.44, 1.64, 0.135, lambda u, v: np.hypot( u - 2.02, v - 1.54 ) < 0.07 )
		C.paint( t, 1.2, 2.6, 2.72, 2.84, 0.4 )
		C.paint( t, 1.4, 2.4, 0.4, 0.5, 0.2 )
		C.paint( g[ 'trav' ], 2.75, W, 0, H, 0.02 )


def euro_kinds():

	rome_kinds()
	# (Painted plaster with its mouldings in white, windows painted white or left brown; canal houses' dark brick, sandstone and green doors.)
	k( 'putz', '#f3efe6', pattern = 'render', tint = 1 )
	k( 'putzrust', '#ebe6da', pattern = 'rustic', tint = 1 )
	k( 'stuck', '#f4efe2', pattern = 'render', tint = 0.22 )
	k( 'kasten', '#f0ece2' )
	k( 'nut', '#6a4a30', pattern = 'grain' )
	k( 'bluestone', '#8d9294', pattern = 'render' )
	k( 'zandsteen', '#dcd3bf', pattern = 'render', tint = 0.06 )
	k( 'lijst', '#f1eee4' )
	k( 'gdoor', '#e8e8e8', pattern = 'grain', accent = 1 )
	k( 'blind', '#d8d3c6', accent = 0.75 )


def boxed( q, kind = None, at = 0.68, back = 0.17 ):

	"""A double casement with two small lights over it: a window of Vienna, Prague, Berlin and Budapest."""
	frame( *q, kind or g[ 'kasten' ], g[ 'pane' ], back, 0.055, 2, ( q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * at, ) )
	C.paint( kind or g[ 'kasten' ], q[ 0 ], q[ 1 ], q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * at - 0.045, q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * at + 0.045, - back + 0.08 )


def garland( x0, x1, z0, z1, kind, y = 0.03 ):

	"""A panel of plaster relief: a frame, a swag of leaves hung from its corners, a boss in the middle."""
	mid, half, tall = ( x0 + x1 ) / 2, ( x1 - x0 ) / 2, z1 - z0
	panel( x0, x1, z0, z1, kind, kind, y, 0.035 )
	sag = lambda u: z1 - 0.07 - tall * 0.5 * ( 1 - ( ( u - mid ) / half ) ** 2 )
	C.paint( kind, x0 + 0.06, x1 - 0.06, z0 + 0.04, z1 - 0.03, lambda u, v: y + 0.045 * ( 0.75 + 0.25 * np.sin( u * 60 ) ), lambda u, v: np.abs( v - sag( u ) ) < 0.035 + 0.035 * ( 1 - ( ( u - mid ) / half ) ** 2 ) )
	C.paint( kind, mid - 0.09, mid + 0.09, z0 + 0.03, z1 - 0.02, y + 0.075, lambda u, v: np.hypot( u - mid, v - ( z0 + z1 ) / 2 ) < min( 0.085, tall * 0.4 ) )


def wien( col, rng ):

	"""An apartment house of the 1870s to 1900s from Berlin to Budapest: a ground floor cut like stone blocks, plaster mouldings in white on
	a painted wall, a window with a gable or a round top over it on the first floor, plainer ones above, a deep cornice on brackets."""
	euro_kinds()
	s, r, t = g[ 'putz' ], g[ 'putzrust' ], g[ 'stuck' ]
	two = ( ( 0.5, 1.3 ), ( 2.3, 3.1 ) )
	if col == 'ground':
		o = [ ( a, b, 0.86, 2.42 ) for a, b in two ]
		hole_wall( r, o )
		for q in o:
			mid = ( q[ 0 ] + q[ 1 ] ) / 2
			boxed( q, None, 0.7 )
			C.paint( t, q[ 0 ] - 0.12, q[ 1 ] + 0.12, 0.74, 0.86, 0.12 )
			C.paint( r, q[ 0 ] - 0.05, q[ 1 ] + 0.05, 0.3, 0.74, 0.03 )
			# (Its head: wedge-shaped stones, the middle one carved.)
			for i in range( - 2, 3 ):
				C.paint( t, mid - 0.7, mid + 0.7, 2.42, 2.86, 0.05 if i else 0.12, lambda u, v, i = i: np.abs( ( u - mid ) / ( 1 + ( v - 2.42 ) * 0.5 ) - i * 0.172 ) < 0.08 )
			C.paint( t, mid - 0.09, mid + 0.09, 2.5, 2.8, 0.17, lambda u, v: np.hypot( ( u - mid ) / 0.08, ( v - 2.66 ) / 0.13 ) < 1 )
		C.paint( g[ 'bluestone' ], 0, W, 0, 0.42, 0.06 )
		C.paint( t, 0, W, 2.94, 3.2, 0.08 )
		C.paint( t, 0, W, 3.08, 3.2, 0.18 )
		return
	if col == 'entrance':
		portone( 0.95, 2.65, 1.84, 0.8, r, t, g[ 'nut' ], False )
		# (Its fanlight and the leaves' upper halves are glazed behind iron; a half column and its bracket either side.)
		for a, b in ( ( 1.06, 1.68 ), ( 1.92, 2.54 ) ):
			C.paint( g[ 'panedark' ], a, b, 0.92, 1.66, - 0.3 )
			for i in range( 1, 5 ):
				x = a + ( b - a ) * i / 5
				C.paint( g[ 'iron' ], x - 0.01, x + 0.01, 0.92, 1.66, - 0.28 )
			C.paint( g[ 'iron' ], a, b, 1.26, 1.3, - 0.28 )
		for x in ( 0.4, 3.2 ):
			C.paint( t, x - 0.17, x + 0.17, 0, 0.5, 0.16 )
			C.paint( t, x - 0.13, x + 0.13, 0.5, 2.5, lambda u, v, x = x: 0.05 + 0.13 * np.sqrt( np.maximum( 1 - ( ( u - x ) / 0.13 ) ** 2, 0 ) ) )
			C.paint( t, x - 0.18, x + 0.18, 2.46, 2.66, lambda u, v: 0.16 + 0.05 * np.sin( ( v - 2.46 ) * 40 ) )
		C.paint( t, 0.14, 3.46, 2.66, 2.92, 0.16 )
		C.paint( t, 0, W, 2.94, 3.2, 0.2 )
		C.paint( t, 0, W, 3.08, 3.2, 0.3 )
		return
	if col == 'top':
		o = [ ( a + 0.04, b - 0.04, 0.42, 1.74 ) for a, b in two ]
		hole_wall( s, o )
		for q in o:
			boxed( q )
			surround( *q, t, 0.11, 0.05, 0.09, 0.1 )
		C.paint( t, 0, W, 0, 0.1, 0.07 )
		C.paint( t, 0, W, 2.0, 2.1, 0.09 )
		# The frieze, a wreath between every two brackets, and the cornice they carry.
		for i in range( 6 ):
			x = ( i + 0.5 ) * W / 6
			C.paint( t, x - 0.12, x + 0.12, 2.2, 2.62, 0.055, lambda u, v, x = x: np.abs( np.hypot( u - x, ( v - 2.41 ) * 0.8 ) - 0.1 ) < 0.03 )
			C.paint( t, x + 0.2, x + 0.4, 2.12, 2.74, lambda u, v: 0.06 + 0.48 * np.clip( ( v - 2.12 ) / 0.54, 0, 1 ) ** 1.7 )
		C.paint( t, 0, W, 2.62, 2.74, 0.12 )
		C.paint( t, 0, W, 2.74, 2.9, 0.56 )
		C.paint( t, 0, W, 2.88, 3.06, 0.66 )
		C.paint( t, 0, W, 3.04, 3.2, 0.74 )
		return
	if col == 'noble':
		o = [ ( a, b, 0.42, 2.24 ) for a, b in two ]
		hole_wall( s, o )
		# (Flat strips between the bays, a leafy head to each.)
		for x in ( 0.0, 1.8, 3.6 ):
			C.paint( t, x - 0.13, x + 0.13, 0.1, 2.72, 0.05 )
			C.paint( t, x - 0.17, x + 0.17, 2.72, 2.98, lambda u, v: 0.08 + 0.04 * np.abs( np.sin( u * 34 ) ) * np.clip( ( v - 2.72 ) * 5, 0, 1 ) )
		for i, q in enumerate( o ):
			boxed( q )
			surround( *q, t, 0.1, 0.05, 0, 0 )
			hood( q[ 0 ] - 0.1, q[ 1 ] + 0.1, 2.44, t, 'round' if i else 'gable', 0.26 )
			C.paint( t, q[ 0 ] - 0.2, q[ 1 ] + 0.2, 0.34, 0.42, 0.17 )
			garland( q[ 0 ] - 0.1, q[ 1 ] + 0.1, 0.1, 0.33, t, 0.05 )
		C.paint( t, 0, W, 0, 0.08, 0.1 )
		C.paint( t, 0, W, 3.04, 3.2, 0.09 )
		return
	upper = col == 'upper'
	o = [ ( a, b, 0.5, 2.3 ) for a, b in two ]
	hole_wall( s, o )
	for q in o:
		mid = ( q[ 0 ] + q[ 1 ] ) / 2
		boxed( q )
		surround( *q, t, 0.12, 0.055, 0.09 if not upper else 0, 0 )
		if upper:
			garland( q[ 0 ], q[ 1 ], 2.42, 2.62, t, 0.05 )
			hood( q[ 0 ] - 0.08, q[ 1 ] + 0.08, 2.66, t, 'flat', 0.2 )
			C.paint( t, q[ 0 ] - 0.18, q[ 1 ] + 0.18, 0.4, 0.5, 0.15 )
			for a in ( q[ 0 ] - 0.12, q[ 1 ] ):
				C.paint( t, a, a + 0.12, 0.2, 0.4, 0.1 )
		else:
			# (Ears at its corners, a keystone, a ledge.)
			for a in ( q[ 0 ] - 0.2, q[ 1 ] + 0.02 ):
				C.paint( t, a, a + 0.18, 2.16, 2.44, 0.055 )
			C.paint( t, mid - 0.12, mid + 0.12, 2.26, 2.64, 0.12, lambda u, v: np.abs( u - mid ) < 0.06 + ( v - 2.26 ) * 0.14 )
			C.paint( t, q[ 0 ] - 0.22, q[ 1 ] + 0.22, 2.56, 2.66, 0.13 )
	C.paint( t, 0, W, 0, 0.08, 0.06 )


def sgraffito( kind, z0, z1, holes, y = 0.004 ):

	"""Plaster cut in two layers: diamonds with a flower in each, the ground a little darker."""
	C.paint( kind, 0, W, z0, z1, y, lambda u, v: np.all( [ ( u < q[ 0 ] ) | ( u > q[ 1 ] ) | ( v > q[ 3 ] ) for q in holes ], axis = 0 ) & ( ( np.abs( np.abs( ( u / 0.45 ) % 1 - 0.5 ) + np.abs( ( v / 0.533 ) % 1 - 0.5 ) - 0.42 ) < 0.035 ) | ( np.hypot( ( ( u / 0.45 ) % 1 - 0.5 ) * 0.45, ( ( v / 0.533 ) % 1 - 0.5 ) * 0.533 ) < 0.06 + 0.025 * np.cos( np.arctan2( ( v / 0.533 ) % 1 - 0.5, ( u / 0.45 ) % 1 - 0.5 ) * 6 ) ) ) )


def shell( x, z, wide, tall, kind, out ):

	"""A fan of carved leaves, a boss at its foot."""
	fan = lambda u, v: np.arctan2( ( v - z ) / tall, ( u - x ) / wide )
	C.paint( kind, x - wide, x + wide, z, z + tall, lambda u, v: out * ( 0.55 + 0.45 * np.abs( np.sin( fan( u, v ) * 6.5 ) ) ), lambda u, v: ( np.hypot( ( u - x ) / wide, ( v - z ) / tall ) < 0.86 + 0.14 * np.abs( np.sin( fan( u, v ) * 6.5 ) ) ) & ( np.abs( np.sin( fan( u, v ) * 6.5 ) ) > 0.22 ) )
	C.paint( kind, x - 0.08, x + 0.08, z - 0.02, z + 0.1, out + 0.03, lambda u, v: np.hypot( u - x, v - z - 0.03 ) < 0.07 )


def tall_doors( q, down = 0.0, kind = None ):

	"""A balcony's glazed doors, a slatted blind let down `down` of the way over them."""
	z0, z1 = q[ 2 ], q[ 3 ]
	frame( *q, kind or g[ 'gdoor' ], g[ 'pane' ], 0.24, 0.06, 2, ( z0 + ( z1 - z0 ) * 0.78, ) )
	for a, b in ( ( q[ 0 ], ( q[ 0 ] + q[ 1 ] ) / 2 ), ( ( q[ 0 ] + q[ 1 ] ) / 2, q[ 1 ] ) ):
		C.paint( kind or g[ 'gdoor' ], a + 0.05, b - 0.05, z0 + 0.04, z0 + 0.46, - 0.19 )
	if down:
		z = z1 - ( z1 - z0 ) * down
		C.paint( g[ 'shutter' ], q[ 0 ] + 0.02, q[ 1 ] - 0.02, z, z1, - 0.1 )
		C.paint( g[ 'shutterframe' ], q[ 0 ] + 0.02, q[ 1 ] - 0.02, z - 0.05, z, - 0.08 )
	C.paint( g[ 'shutterframe' ], q[ 0 ], q[ 1 ], z1 - 0.12, z1, - 0.05 )


def eixample( col, rng ):

	"""Barcelona's grid of the 1880s to 1910s, and the same years in Madrid and Valencia: tall doors onto a balcony at every bay,
	stone carved round them, patterns cut in the plaster between, blinds of green slats, a stone ground floor, a balustrade on the roof."""
	euro_kinds()
	k( 'pstucco', '#efe9dd', pattern = 'render', tint = 1 )
	k( 'pattern2', '#f3eee2', tint = 0.8 )
	k( 'cut', '#ded3bd', pattern = 'ashlar', tint = 0.35 )
	k( 'carved', '#e6dcc8', pattern = 'render', tint = 0.3 )
	s, t, c = g[ 'pstucco' ], g[ 'carved' ], g[ 'cut' ]
	two = ( ( 0.52, 1.28 ), ( 2.32, 3.08 ) )
	if col == 'ground':
		# (A shop in each of two stone openings, under one lintel; small windows over them.)
		o = [ ( 0.28, 1.6, 0, 2.62 ), ( 2.0, 3.32, 0, 2.62 ) ]
		hole_wall( c, o, depth = 0.4 )
		for i, q in enumerate( o ):
			C.paint( g[ 'aflat' ], q[ 0 ], q[ 1 ], 2.12, 2.62, - 0.14 )
			C.paint( g[ 'brass' ], q[ 0 ], q[ 1 ], 2.1, 2.13, - 0.12 )
			mid = ( q[ 0 ] + q[ 1 ] ) / 2
			if i:
				frame( q[ 0 ], q[ 1 ], 0.42, 2.1, g[ 'adoor' ], g[ 'shopglass' ], 0.22, 0.05 )
				C.paint( g[ 'adoor' ], q[ 0 ], q[ 1 ], 0, 0.42, - 0.2 )
			else:
				frame( q[ 0 ], mid - 0.02, 0.42, 2.1, g[ 'adoor' ], g[ 'shopglass' ], 0.22, 0.05 )
				C.paint( g[ 'adoor' ], q[ 0 ], mid - 0.02, 0, 0.42, - 0.2 )
				frame( mid + 0.02, q[ 1 ], 0, 2.1, g[ 'adoor' ], g[ 'shopglass' ], 0.38, 0.07, 1, () )
				C.paint( g[ 'brass' ], mid + 0.12, mid + 0.16, 0.85, 1.3, - 0.3 )
			C.paint( t, mid - 0.13, mid + 0.13, 2.6, 2.94, 0.1, lambda u, v: np.abs( u - mid ) < 0.08 + ( v - 2.6 ) * 0.14 )
		C.paint( t, 0, W, 2.94, 3.08, 0.12 )
		C.paint( t, 0, W, 3.06, 3.2, 0.2 )
		return
	if col == 'entrance':
		portone( 0.98, 2.62, 2.0, 0.6, c, t, g[ 'nut' ], False )
		# (Iron scrolls over glass in the doors.)
		for a, b in ( ( 1.06, 1.72 ), ( 1.88, 2.54 ) ):
			C.paint( g[ 'panedark' ], a, b, 0.7, 1.84, - 0.3 )
			mid = ( a + b ) / 2
			C.paint( g[ 'iron' ], a, b, 0.7, 1.84, - 0.27, lambda u, v: ( np.abs( np.hypot( u - mid, ( v - 1.27 ) * 0.62 ) - 0.22 ) < 0.016 ) | ( np.abs( np.hypot( np.abs( u - mid ) - 0.2, np.abs( v - 1.27 ) - 0.4 ) - 0.09 ) < 0.014 ) | ( np.abs( u - mid ) < 0.012 ) )
		C.paint( t, 0, W, 2.94, 3.08, 0.12 )
		C.paint( t, 0, W, 3.06, 3.2, 0.2 )
		return
	if col == 'top':
		o = [ ( a + 0.03, b - 0.03, 0.06, 1.78 ) for a, b in two ]
		hole_wall( s, o, depth = 0.32 )
		sgraffito( g[ 'pattern2' ], 0.05, 1.9, o )
		for i, q in enumerate( o ):
			C.paint( t, q[ 0 ] - 0.16, q[ 1 ] + 0.16, 0, 1.96, 0.05, lambda u, v, q = q: ( u < q[ 0 ] ) | ( u > q[ 1 ] ) | ( v > q[ 3 ] ) )
			tall_doors( q, 0.5 if i else 0.2 )
		C.paint( t, 0, W, 2.04, 2.14, 0.1 )
		brackets( 0, W, 2.14, 2.34, 0.3, t, 0.3, 0.1 )
		C.paint( t, 0, W, 2.34, 2.46, 0.38 )
		C.paint( t, 0, W, 2.44, 2.54, 0.46 )
		# Over the cornice the roof terrace's balustrade.
		C.paint( t, 0, W, 2.54, 3.2, 0.1 )
		balusters( 0.2, 1.6, 2.58, 3.16, 0.14, t, 0.175 )
		balusters( 2.0, 3.4, 2.58, 3.16, 0.14, t, 0.175 )
		for x in ( 0, 1.8, 3.6 ):
			C.paint( t, x - 0.2, x + 0.2, 2.54, 3.2, 0.24 )
		return
	noble = col == 'noble'
	o = [ ( a, b, 0.06, 2.36 ) for a, b in two ]
	hole_wall( s, o, depth = 0.32 )
	if not noble:
		sgraffito( g[ 'pattern2' ], 0.1, 3.1, o )
	else:
		C.paint( c, 0, W, 0, H, 0.002, lambda u, v: np.all( [ ( u < q[ 0 ] ) | ( u > q[ 1 ] ) | ( v > q[ 3 ] ) for q in o ], axis = 0 ) )
	for i, q in enumerate( o ):
		mid = ( q[ 0 ] + q[ 1 ] ) / 2
		C.paint( t, q[ 0 ] - 0.17, q[ 1 ] + 0.17, 0, 2.54, 0.055, lambda u, v, q = q: ( u < q[ 0 ] ) | ( u > q[ 1 ] ) | ( v > q[ 3 ] ) )
		tall_doors( q, ( ( 0.12, 0.45 ), ( 0.6, 0.15 ), ( 0, 0.3 ) )[ ( 'upper', 'upper2', 'noble' ).index( col ) ][ i ] )
		if noble:
			hood( q[ 0 ] - 0.12, q[ 1 ] + 0.12, 2.66, t, 'round', 0.24 )
			# (Carved leaves in its round top.)
			shell( mid, 2.44, 0.3, 0.2, t, 0.12 )
		else:
			C.paint( t, q[ 0 ] - 0.24, q[ 1 ] + 0.24, 2.54, 2.86, 0.07, lambda u, v: v - 2.54 < 0.3 * np.sqrt( np.maximum( 1 - ( ( u - mid ) / 0.62 ) ** 2, 0 ) ) )
			shell( mid, 2.57, 0.42, 0.24, t, 0.13 )
	C.paint( t, 0, W, 3.12, 3.2, 0.05 )


def fachwerk( col, rng ):

	"""A half-timbered house of Alsace, Franconia, Normandy or York: oak posts, rails and crossed braces with painted plaster between them,
	small-paned windows in pairs, louvred shutters in the building's second colour; plaster and pink sandstone on the ground floor."""
	euro_kinds()
	k( 'fachputz', '#f4efe4', pattern = 'render', tint = 1 )
	k( 'eiche', '#5b4636', pattern = 'grain', tint = 0.1 )
	k( 'eichedark', '#40312a', pattern = 'grain', tint = 0.06 )
	k( 'gres', '#c9a08c', pattern = 'render', tint = 0.05 )
	p, t, d, s = g[ 'fachputz' ], g[ 'eiche' ], g[ 'eichedark' ], g[ 'gres' ]

	def beam( a, b, wide = 0.085, out = 0.045, bow = 0.0 ):
		# A brace from one spot to another, bent like the oak it was cut from.
		( x0, z0 ), ( x1, z1 ) = a, b
		long = math.hypot( x1 - x0, z1 - z0 )
		ux, uz = ( x1 - x0 ) / long, ( z1 - z0 ) / long
		def where( u, v ):
			along = ( u - x0 ) * ux + ( v - z0 ) * uz
			off = - ( u - x0 ) * uz + ( v - z0 ) * ux
			return ( np.abs( off - bow * 4 * along / long * ( 1 - along / long ) ) < wide ) & ( along > - 0.05 ) & ( along < long + 0.05 )
		C.paint( t, min( x0, x1 ) - 0.2, max( x0, x1 ) + 0.2, min( z0, z1 ), max( z0, z1 ), out, where )

	def casement( q ):
		x0, x1, z0, z1 = q
		at = z0 + ( z1 - z0 ) * 0.68
		frame( *q, g[ 'kasten' ], g[ 'pane' ], 0.1, 0.05, 2, ( at, z0 + ( z1 - z0 ) * 0.35 ) )
		C.paint( g[ 'kasten' ], x0, x1, at - 0.03, at + 0.03, - 0.02 )

	if col in ( 'ground', 'entrance' ):
		if col == 'ground':
			o = [ ( 0.52, 1.3, 0.95, 2.35 ), ( 2.3, 3.08, 0.95, 2.35 ) ]
			hole_wall( p, o, depth = 0.24 )
			for q in o:
				frame( *q, g[ 'kasten' ], g[ 'pane' ], 0.16, 0.055, 2, ( 1.4, 1.88 ) )
				surround( *q, s, 0.14, 0.05, 0.0, 0.12 )
				mid, half = ( q[ 0 ] + q[ 1 ] ) / 2, 0.42
				for a in ( q[ 0 ] - 0.14 - half, q[ 1 ] + 0.14 ):
					C.paint( g[ 'shutterframe' ], a, a + half, q[ 2 ], q[ 3 ], 0.07 )
					for c, e in ( ( q[ 2 ] + 0.07, q[ 2 ] + 0.66 ), ( q[ 2 ] + 0.73, q[ 3 ] - 0.07 ) ):
						C.paint( g[ 'shutter' ], a + 0.05, a + half - 0.05, c, e, 0.075 )
		else:
			o = [ ( 1.18, 2.42, 0.0, 2.5 ) ]
			hole_wall( p, o, depth = 0.3 )
			mid, r = 1.8, 0.62
			round_ = lambda u, v, r_: np.where( v > 1.88, np.hypot( u - mid, v - 1.88 ) > r_, np.abs( u - mid ) > r_ )
			# (A door under a round head of sandstone, its keystone carved, a light over it.)
			C.paint( s, 1.18, 2.42, 1.7, 2.5, 0.0, lambda u, v: round_( u, v, r - 0.02 ) )
			C.paint( s, 0.94, 2.66, 0.0, 2.76, 0.07, lambda u, v: round_( u, v, r - 0.02 ) & ~ round_( u, v, r + 0.24 ) )
			C.paint( s, 1.68, 1.92, 2.42, 2.86, 0.12, lambda u, v: np.abs( u - mid ) < 0.07 + ( v - 2.42 ) * 0.1 )
			panelled( 1.2, 2.4, 0.06, 1.82, - 0.14, g[ 'gdoor' ], 2, ( 0.34, 0.66 ) )
			C.paint( g[ 'panedark' ], 1.2, 2.4, 1.88, 2.5, - 0.18, lambda u, v: ~ round_( u, v, r ) )
			C.paint( g[ 'gdoor' ], 1.2, 2.4, 1.8, 1.9, - 0.08 )
			C.paint( s, 1.1, 2.5, 0.0, 0.08, 0.14 )
		C.paint( s, 0, W, 0, 0.52, 0.05, None if col == 'ground' else lambda u, v: np.abs( u - 1.8 ) > 0.84 )
		# The beam the floor above stands on, the ends of its joists along it.
		C.paint( d, 0, W, 2.92, 3.2, 0.06 )
		for i in range( 6 ):
			C.paint( t, i * 0.6 + 0.2, i * 0.6 + 0.4, 2.96, 3.16, 0.15 )
		return

	posts = ( 0.0, 0.66, 1.8, 2.94, 3.6 )
	pair = ( ( 0.76, 1.7 ), ( 1.9, 2.84 ) )
	low, high = ( 0.95, 2.4 ) if col != 'top' else ( 0.95, 2.2 )
	hole_wall( p, [ ( a, b, low, high ) for a, b in pair ], depth = 0.16 )
	for a, b in pair:
		casement( ( a, b, low, high ) )
	for x in posts:
		C.paint( t, x - 0.1, x + 0.1, 0, H, 0.05 )
	for z0, z1 in ( ( 0.0, 0.24 ), ( low - 0.17, low ), ( high, high + 0.16 ), ( H - 0.2, H ) ):
		C.paint( t, 0, W, z0, z1, 0.055 )
	# (A sill under the windows, a red flower box now and then: those stand out, built by fronts-europe.js.)
	C.paint( t, 0.68, 2.92, low - 0.05, low + 0.02, 0.13 )
	foot, sill = 0.24, low - 0.17
	if col == 'upper':
		# Under the windows Saint Andrew's crosses; beside them the "man", a post with bent arms and legs.
		for a, b in ( ( 0.76, 1.7 ), ( 1.9, 2.84 ) ):
			beam( ( a, foot ), ( b, sill ), 0.055, 0.042 )
			beam( ( b, foot ), ( a, sill ), 0.055, 0.046 )
		beam( ( 0.1, foot ), ( 0.58, 1.5 ), 0.07, 0.044, 0.09 )
		beam( ( 3.5, foot ), ( 3.02, 1.5 ), 0.07, 0.044, - 0.09 )
		beam( ( 0.1, H - 0.2 ), ( 0.58, 1.9 ), 0.06, 0.044, - 0.06 )
		beam( ( 3.5, H - 0.2 ), ( 3.02, 1.9 ), 0.06, 0.044, 0.06 )
	elif col == 'upper2':
		# Lozenges, a curved chair's crossed legs, and long braces the height of the floor.
		for a, b in pair:
			m, z = ( a + b ) / 2, ( foot + sill ) / 2
			for q, r_ in ( ( ( a, z ), ( m, sill ) ), ( ( m, sill ), ( b, z ) ), ( ( b, z ), ( m, foot ) ), ( ( m, foot ), ( a, z ) ) ):
				beam( q, r_, 0.05, 0.043 )
		beam( ( 0.1, foot ), ( 0.58, high ), 0.07, 0.044 )
		beam( ( 3.5, foot ), ( 3.02, high ), 0.07, 0.044 )
	else:
		for a, b in pair:
			C.paint( t, ( a + b ) / 2 - 0.06, ( a + b ) / 2 + 0.06, foot, sill, 0.045 )
		beam( ( 0.1, foot ), ( 0.58, 1.6 ), 0.07, 0.044 )
		beam( ( 3.5, foot ), ( 3.02, 1.6 ), 0.07, 0.044 )
		C.paint( d, 0, W, H - 0.42, H - 0.2, 0.1 )
	for x in posts:
		C.paint( d, x - 0.1, x - 0.075, 0, H, 0.052 )


def arcade_tile( wall, pier, half, spring, rise, back, deep = 1.5 ):

	"""An arch over the sidewalk filling most of the bay, a shop in the shade behind it. fronts-europe.js cuts the same arch out of the picture
	and builds what's behind it (its KINDS have these numbers): here it's as it looks from further off."""
	mid = W / 2
	inside = lambda u, v, more = 0.0: ( np.abs( u - mid ) < half + more ) & ( ( v < spring ) | ( np.hypot( ( u - mid ) / ( half + more ), ( v - spring ) / ( rise + more ) ) < 1 ) )
	C.paint( wall, 0, W, 0, H, 0 )
	C.h[ C.span( mid - half, mid + half, 0, spring + rise ) ] = - deep
	C.paint( back, mid - half, mid + half, 0, spring + rise, - deep + 0.05 )
	frame( mid - half + 0.1, mid + half - 0.1, 0.0, min( 2.2, spring + rise - 0.3 ), g[ 'dark_trim' ], g[ 'shopglass' ], deep - 0.1, 0.09, 3, ( 1.72, 0.5 ) )
	C.paint( wall, mid - half, mid + half, spring, spring + rise + 0.02, 0, lambda u, v: ~ inside( u, v ) )
	# The stones round its head, long and short by turns, joints between them.
	def ring( u, v ):
		a = np.arctan2( ( v - spring ) / rise, ( u - mid ) / half )
		n = np.floor( a / np.pi * 15 )
		return ( v > spring ) & ~ inside( u, v ) & inside( u, v, np.where( n % 2 == 0, 0.34, 0.26 ) ) & ( np.abs( a / np.pi * 15 - np.round( a / np.pi * 15 ) ) > 0.05 )
	C.paint( pier, mid - half - 0.4, mid + half + 0.4, spring, spring + rise + 0.4, 0.035, ring )


def lauben( col, rng ):

	"""Bern's old town: houses of grey-green sandstone, each standing over the sidewalk on round arches, tall white windows with a
	stone frame and a little iron rail of flowers, a ledge at every floor."""
	euro_kinds()
	k( 'molasse', '#f1eee4', pattern = 'ashlar', tint = 1 )
	k( 'molasse2', '#fbf9f1', pattern = 'render', tint = 0.92 )
	k( 'laubenwand', '#b9b2a2', pattern = 'render', tint = 0.3 )
	k( 'blumen', '#b43a40' )
	k( 'blaetter', '#4f6a3a' )
	s, t = g[ 'molasse' ], g[ 'molasse2' ]
	two = ( ( 0.52, 1.3 ), ( 2.3, 3.08 ) )
	if col == 'ground':
		arcade_tile( s, t, 1.36, 1.5, 1.1, g[ 'laubenwand' ] )
		C.paint( t, 0, W, 2.98, 3.08, 0.07 )
		C.paint( t, 0, W, 3.08, 3.2, 0.12 )
		return
	if col == 'entrance':
		# (The wall in the shade behind the arches: a house door, a shop's small window, a notice in a glazed box.)
		o = [ ( 0.4, 1.36, 0.0, 2.34 ), ( 1.96, 3.2, 0.7, 2.3 ) ]
		hole_wall( g[ 'laubenwand' ], o, depth = 0.24 )
		panelled( 0.42, 1.34, 0.02, 2.0, - 0.14, g[ 'nut' ], 1, ( 0.36, 0.7 ) )
		C.paint( g[ 'panedark' ], 0.42, 1.34, 2.04, 2.32, - 0.18 )
		frame( *o[ 1 ], g[ 'nut' ], g[ 'shopglass' ], 0.16, 0.07, 2, ( 1.86, ) )
		for q in o:
			surround( *q, t, 0.12, 0.05, 0, 0 )
		C.paint( g[ 'iron' ], 1.52, 1.8, 1.3, 1.72, 0.05 )
		C.paint( g[ 'white' ], 1.55, 1.77, 1.33, 1.69, 0.055 )
		C.paint( t, 0, W, 0, 0.16, 0.04, lambda u, v: ( u < 0.4 ) | ( u > 1.36 ) )
		return

	low, high = { 'upper': ( 0.5, 2.36 ), 'upper2': ( 0.5, 2.24 ), 'top': ( 0.52, 1.82 ) }[ col ]
	o = [ ( a, b, low, high ) for a, b in two ]
	hole_wall( s, o, depth = 0.24 )
	for q in o:
		mid, half = ( q[ 0 ] + q[ 1 ] ) / 2, ( q[ 1 ] - q[ 0 ] ) / 2
		at = q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * 0.7
		frame( *q, g[ 'kasten' ], g[ 'pane' ], 0.15, 0.055, 2, ( at, q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * 0.35 ) )
		C.paint( g[ 'kasten' ], q[ 0 ], q[ 1 ], at - 0.04, at + 0.04, - 0.07 )
		surround( *q, t, 0.13, 0.05, 0, 0 )
		if col == 'upper':
			# A low arch for a head, a carved keystone, a bent ledge over it.
			bow = lambda u, m = mid: 0.17 * ( 1 - ( ( u - m ) / 0.66 ) ** 2 )
			C.paint( s, q[ 0 ], q[ 1 ], high - 0.16, high, 0, lambda u, v: v > high - 0.15 + 0.15 * ( 1 - ( ( u - mid ) / half ) ** 2 ) )
			C.paint( t, q[ 0 ] - 0.2, q[ 1 ] + 0.2, high + 0.06, high + 0.46, 0.12, lambda u, v: np.abs( v - high - 0.18 - bow( u ) ) < 0.055 )
			C.paint( t, mid - 0.1, mid + 0.1, high - 0.02, high + 0.3, 0.1, lambda u, v: np.abs( u - mid ) < 0.055 + ( v - high ) * 0.1 )
		elif col == 'upper2':
			C.paint( t, q[ 0 ] - 0.2, q[ 1 ] + 0.2, high + 0.13, high + 0.21, 0.13 )
		C.paint( t, q[ 0 ] - 0.18, q[ 1 ] + 0.18, low - 0.1, low, 0.12 )
		# The little rail across its foot, its flowers.
		if col != 'top':
			rail( q[ 0 ] - 0.04, q[ 1 ] + 0.04, low, low + 0.36, 0.13, 0.07 )
		if col == 'upper' or q is o[ 1 ]:
			C.paint( g[ 'blaetter' ], q[ 0 ] - 0.02, q[ 1 ] + 0.02, low + 0.22, low + 0.42, 0.17, lambda u, v: v < low + 0.36 + 0.05 * np.sin( u * 41 ) + 0.03 * np.sin( u * 97 ) )
			C.paint( g[ 'blumen' ], q[ 0 ] - 0.02, q[ 1 ] + 0.02, low + 0.28, low + 0.46, 0.2, lambda u, v: np.sin( u * 63 ) * np.sin( v * 71 + u * 20 ) > 0.35 )
	# Flat strips at the house's seams, a ledge at the floor.
	for a, b in ( ( 0.0, 0.1 ), ( W - 0.1, W ) ):
		C.paint( t, a, b, 0, H, 0.04 )
	C.paint( t, 0, W, 0, 0.1, 0.06 )
	if col == 'top':
		C.paint( t, 0, W, 2.2, 2.32, 0.09 )
		C.paint( t, 0, W, 2.32, 3.2, 0.03 )


def portici( col, rng ):

	"""Bologna: plaster in every red and ochre, the house standing over the sidewalk on columns and round arches of brick, louvred
	shutters, brick mouldings under a deep wooden eave."""
	euro_kinds()
	k( 'rosso', '#f3ece0', pattern = 'render', tint = 1 )
	k( 'cotto', '#b87050', pattern = 'brick', tint = 0.25 )
	k( 'arenaria', '#d8c9a6', pattern = 'render', tint = 0.08 )
	k( 'volta', '#e6d3ae', pattern = 'render', tint = 0.4 )
	s, t, c = g[ 'rosso' ], g[ 'arenaria' ], g[ 'cotto' ]
	two = ( ( 0.56, 1.26 ), ( 2.34, 3.04 ) )
	if col == 'ground':
		arcade_tile( s, c, 1.44, 1.86, 0.98, g[ 'volta' ], 1.7 )
		for x in ( 0.0, W ):
			C.paint( t, x - 0.24, x + 0.24, 0.24, 1.68, lambda u, v, x = x: 0.02 + 0.22 * np.sqrt( np.maximum( 1 - ( ( u - x ) / 0.24 ) ** 2, 0 ) ) )
			C.paint( t, x - 0.36, x + 0.36, 0, 0.24, 0.26 )
			C.paint( t, x - 0.36, x + 0.36, 1.64, 1.88, lambda u, v: 0.2 + 0.05 * np.sin( ( v - 1.64 ) * 34 ) )
		C.paint( c, 0, W, 2.98, 3.2, 0.07 )
		C.paint( t, 0, W, 3.12, 3.2, 0.11 )
		return
	if col == 'entrance':
		o = [ ( 0.42, 1.5, 0.0, 2.5 ), ( 2.2, 3.1, 1.0, 2.2 ) ]
		hole_wall( g[ 'volta' ], o, depth = 0.24 )
		panelled( 0.44, 1.48, 0.02, 2.48, - 0.14, g[ 'oak' ], 2, ( 0.34, 0.68 ) )
		frame( *o[ 1 ], g[ 'nut' ], g[ 'panedark' ], 0.16, 0.06, 2, ( 1.6, ) )
		grated( o[ 1 ][ 0 ], o[ 1 ][ 1 ], o[ 1 ][ 2 ], o[ 1 ][ 3 ] )
		for q in o:
			surround( *q, t, 0.14, 0.05, 0, 0 )
		C.paint( t, 0, W, 0, 0.3, 0.05, lambda u, v: ( u < 0.42 ) | ( u > 1.5 ) )
		return
	low, high = { 'upper': ( 0.62, 2.3 ), 'upper2': ( 0.62, 2.16 ), 'top': ( 0.6, 1.5 ) }[ col ]
	o = [ ( a, b, low, high ) for a, b in two ]
	hole_wall( s, o )
	for i, q in enumerate( o ):
		casements( q, 2 if col != 'top' else 1 )
		surround( *q, t if col == 'upper' else c, 0.11, 0.045, 0.09 if col == 'upper' else 0, 0.1 )
		if col != 'top':
			persiane( *q, ( 'open', 'half', 'flap', 'open' )[ i + ( 0 if col == 'upper' else 2 ) ] )
		else:
			persiane( *q, 'open' )
	C.paint( c, 0, W, 0, 0.12, 0.06 )
	if col == 'top':
		# Mouldings of brick under the eave, a row of little dentils.
		C.paint( c, 0, W, 2.3, 2.42, 0.08 )
		brackets( 0, W, 2.42, 2.66, 0.2, c, 0.2, 0.09 )
		C.paint( c, 0, W, 2.66, 2.8, 0.24 )
		C.paint( g[ 'oak' ], 0, W, 2.8, 3.2, 0.3 )


def salted():

	"""Soft limestone in low courses, its joints washed out, the wall stained in patches."""
	tone, out = ashlar( 0.9, 0.32, 0.007, 0.13 )
	old_, sunk = worn()
	return ( tone if tone.ndim == 3 else tone[ ..., None ] ) * ( 0.35 + 0.65 * old_ ), out + sunk * 0.4


PATTERNS[ 'salted' ] = salted


def gallarija( col, rng ):

	"""Valletta: big blocks of honey limestone worn by the salt, closed balconies of painted wood on stone brackets, louvred shutters in the
	same paint, arched doors with a moulded frame and a little oval window over them, a flat top with a plain ledge. ( The closed balcony is on
	`upper`, from 0.85 to 2.75 across and up to 2.62: fronts-europe.js builds it out from there, near a drive's start. )"""
	rome_kinds()
	k( 'franka', '#f8f4ec', pattern = 'salted', tint = 1 )
	k( 'frankatrim', '#efe6d2', pattern = 'render', tint = 0.55 )
	k( 'weather', '#8d8474', pattern = 'render', tint = 0.4 )
	s, t = g[ 'franka' ], g[ 'frankatrim' ]

	def oval( x, z, rx, rz ):
		inside = lambda u, v, r = 1.0: ( ( u - x ) / rx ) ** 2 + ( ( v - z ) / rz ) ** 2 < r
		C.paint( t, x - rx * 1.5, x + rx * 1.5, z - rz * 1.5, z + rz * 1.5, 0.05, lambda u, v: inside( u, v, 1.75 ) )
		C.paint( t, x - rx * 1.5, x + rx * 1.5, z - rz * 1.5, z + rz * 1.5, 0.085, lambda u, v: inside( u, v, 1.75 ) & ~ inside( u, v, 1.35 ) )
		C.h[ C.span( x - rx, x + rx, z - rz, z + rz ) ] = np.where( inside( X, Z )[ C.span( x - rx, x + rx, z - rz, z + rz ) ], - 3.0, C.h[ C.span( x - rx, x + rx, z - rz, z + rz ) ] )
		C.paint( g[ 'panedark' ], x - rx, x + rx, z - rz, z + rz, - 0.16, inside )
		for i in range( - 2, 3 ):
			C.paint( g[ 'iron' ], x + i * 0.09 - 0.012, x + i * 0.09 + 0.012, z - rz, z + rz, 0.03, inside )
		for i in range( - 2, 3 ):
			C.paint( g[ 'iron' ], x - rx, x + rx, z + i * 0.13 - 0.012, z + i * 0.13 + 0.012, 0.035, inside )

	def louvred( q ):
		# A window or a balcony's door with both its leaves shut, or one of them open.
		x0, x1, z0, z1 = q
		persiane( x0, x1, z0, z1, 'shut' )
		surround( x0, x1, z0, z1, t, 0.13, 0.05, 0.09, 0.1 )

	if col == 'ground':
		o = [ ( 0.55, 1.35, 1.1, 2.2 ), ( 2.2, 3.1, 0.0, 2.42 ) ]
		hole_wall( s, o )
		casements( o[ 0 ], 1 )
		surround( *o[ 0 ], t, 0.12, 0.05, 0.08, 0.12 )
		grated( o[ 0 ][ 0 ] - 0.02, o[ 0 ][ 1 ] + 0.02, 1.1, 2.2 )
		arch( s, 2.2, 3.1, 1.98, 2.42 )
		C.paint( g[ 'adoor' ], 2.2, 3.1, 0, 1.96, - 0.16 )
		panelled( 2.24, 3.06, 0.02, 1.94, - 0.12, g[ 'adoor' ], 2, ( 0.38, 0.7 ) )
		C.paint( g[ 'panedark' ], 2.2, 3.1, 1.96, 2.42, - 0.15 )
		for x in ( 2.42, 2.65, 2.88 ):
			C.paint( g[ 'iron' ], x - 0.014, x + 0.014, 1.96, 2.42, - 0.08 )
		for a, b in ( ( 2.02, 2.2 ), ( 3.1, 3.28 ) ):
			C.paint( t, a, b, 0, 2.0, 0.05 )
		C.paint( t, 2.0, 3.3, 1.96, 2.64, 0.05, lambda u, v: ( ( ( u - 2.65 ) / 0.45 ) ** 2 + ( np.maximum( v - 1.98, 0 ) / 0.44 ) ** 2 > 1 ) & ( ( ( u - 2.65 ) / 0.64 ) ** 2 + ( np.maximum( v - 1.98, 0 ) / 0.64 ) ** 2 < 1 ) )
		C.paint( g[ 'weather' ], 0, W, 0, 0.42, 0.05, lambda u, v: ( u < 2.02 ) | ( u > 3.28 ) )
		C.paint( t, 0, W, 3.06, 3.2, 0.06 )
		return
	if col == 'entrance':
		# The great door in its moulded frame, an oval window over the hood.
		o = [ ( 1.25, 2.35, 0.0, 2.08 ) ]
		hole_wall( s, o, depth = 0.4 )
		arch( s, 1.25, 2.35, 1.6, 2.08 )
		C.paint( g[ 'adoor' ], 1.25, 2.35, 0, 2.08, - 0.24 )
		panelled( 1.29, 2.31, 0.02, 1.58, - 0.2, g[ 'adoor' ], 2, ( 0.34, 0.68 ) )
		C.paint( g[ 'adoor' ], 1.25, 2.35, 1.56, 1.64, - 0.14 )
		C.paint( g[ 'panedark' ], 1.3, 2.3, 1.64, 2.08, - 0.2 )
		for i in range( 1, 6 ):
			a = math.pi * i / 6
			C.paint( g[ 'iron' ], 1.25, 2.35, 1.64, 2.08, - 0.12, lambda u, v, a = a: np.abs( ( u - 1.8 ) / 0.55 * math.sin( a ) - ( v - 1.62 ) / 0.46 * math.cos( a ) ) < 0.035 )
		for a, b in ( ( 0.98, 1.25 ), ( 2.35, 2.62 ) ):
			C.paint( t, a, b, 0, 2.3, 0.08 )
			C.paint( t, a + 0.06, b - 0.06, 0.4, 2.1, 0.12 )
			C.paint( t, a - 0.03, b + 0.03, 0, 0.32, 0.14 )
		C.paint( t, 0.98, 2.62, 2.08, 2.34, 0.08 )
		C.paint( t, 1.68, 1.92, 2.0, 2.36, 0.16 )
		C.paint( t, 0.86, 2.74, 2.34, 2.42, 0.2 )
		C.paint( t, 0.8, 2.8, 2.42, 2.5, 0.27 )
		oval( 1.8, 2.82, 0.25, 0.2 )
		C.paint( g[ 'white' ], 2.86, 3.06, 1.6, 1.74, 0.03 )
		C.paint( g[ 'weather' ], 0, W, 0, 0.42, 0.05, lambda u, v: ( u < 0.95 ) | ( u > 2.65 ) )
		C.paint( t, 0, W, 3.1, 3.2, 0.06 )
		return
	if col == 'upper':
		# The closed balcony: three stone brackets, panels up to the sill, two rows of lights, a ledge and a little sloping roof.
		wall( s )
		a, b, out = 0.85, 2.75, 0.62
		f, d = g[ 'aflat' ], g[ 'shutterframe' ]
		for x in ( a + 0.24, ( a + b ) / 2, b - 0.24 ):
			C.paint( t, x - 0.11, x + 0.11, 0.0, 0.3, lambda u, v: 0.06 + ( out - 0.12 ) * np.clip( v / 0.3, 0, 1 ) ** 0.55 )
		C.paint( t, a - 0.08, b + 0.08, 0.28, 0.4, out + 0.05 )
		C.paint( f, a, b, 0.4, 2.44, out )
		n, w = 4, ( b - a ) / 4
		for i in range( n ):
			x0, x1 = a + i * w, a + ( i + 1 ) * w
			# (A panel below, a tall light, a small one over it.)
			C.paint( d, x0 + 0.055, x1 - 0.055, 0.52, 1.12, out + 0.02 )
			C.paint( f, x0 + 0.1, x1 - 0.1, 0.57, 1.07, out - 0.002 + 0.03 )
			C.paint( d, x0 + 0.14, x1 - 0.14, 0.62, 1.02, out + 0.05 )
			for z0, z1 in ( ( 1.3, 1.92 ), ( 2.02, 2.34 ) ):
				C.h[ C.span( x0 + 0.06, x1 - 0.06, z0, z1 ) ] = - 3.0
				C.paint( g[ 'pane' ], x0 + 0.06, x1 - 0.06, z0, z1, out - 0.09 )
				C.paint( g[ 'casement' ], x0 + 0.06, x1 - 0.06, z0, z1, out - 0.085, lambda u, v, x0 = x0, x1 = x1: ( np.abs( u - ( x0 + x1 ) / 2 ) > w * 0.5 - 0.13 ) & ( rng.random() < 0.6 ) )
		for x in [ a + i * w for i in range( n + 1 ) ]:
			C.paint( f, max( a, x - 0.045 ), min( b, x + 0.045 ), 0.4, 2.44, out + 0.05 )
		C.paint( f, a - 0.03, b + 0.03, 1.16, 1.26, out + 0.08 )
		C.paint( f, a, b, 1.94, 2.0, out + 0.045 )
		C.paint( f, a - 0.05, b + 0.05, 2.38, 2.46, out + 0.08 )
		C.paint( f, a - 0.09, b + 0.09, 2.46, 2.54, out + 0.15 )
		C.paint( g[ 'weather' ], a - 0.06, b + 0.06, 2.54, 2.72, lambda u, v: ( out + 0.12 ) * ( 1 - ( v - 2.54 ) / 0.2 ) )
		C.paint( t, 0, W, 0, 0.1, 0.05 )
		return
	if col == 'upper2':
		o = [ ( 0.5, 1.3, 0.62, 2.2 ), ( 2.3, 3.1, 0.62, 2.2 ) ]
		hole_wall( s, o )
		for q in o:
			louvred( q )
		C.paint( t, 0, W, 0, 0.1, 0.05 )
		C.paint( k( 'pipe', '#8f8a80' ), 1.76, 1.84, 0, H, lambda u, v: 0.05 + np.sqrt( np.maximum( 0.0016 - ( u - 1.8 ) ** 2, 0 ) ) )
		return
	# The top floor: smaller windows, a stone ledge on a row of blocks, a course of wall over it.
	o = [ ( 0.52, 1.28, 0.6, 1.85 ), ( 2.32, 3.08, 0.6, 1.85 ) ]
	hole_wall( s, o )
	louvred( o[ 0 ] )
	casements( o[ 1 ], 1 )
	surround( *o[ 1 ], t, 0.12, 0.05, 0, 0.1 )
	persiane( *o[ 1 ], 'open' )
	brackets( 0, W, 2.5, 2.68, 0.2, t, 0.45, 0.16 )
	C.paint( t, 0, W, 2.66, 2.78, 0.26 )
	C.paint( t, 0, W, 2.78, 2.86, 0.34 )


def gracht( col, rng ):

	"""A canal house of Amsterdam (Delft, Bruges, Copenhagen's and Hamburg's old quays): dark brick laid fine, tall white windows filling most
	of the wall, sandstone at their heads, a door up a flight of steps. Two bays to a tile, each used by itself: a house is three of them wide or two."""
	euro_kinds()
	k( 'fijn', '#e9e4dc', pattern = 'brick', tint = 1 )
	k( 'gaugeline', '#d9cfc0', tint = 0.8 )
	s, t, w = g[ 'fijn' ], g[ 'zandsteen' ], g[ 'lijst' ]
	two = ( ( 0.33, 1.47 ), ( 2.13, 3.27 ) )

	def window( q, down, across = 3, low = None ):
		# (Its frame flush with the brick, as they were built there.)
		i = ( q[ 0 ] + 0.09, q[ 1 ] - 0.09, q[ 2 ] + 0.1, q[ 3 ] - 0.09 )
		C.paint( w, q[ 0 ], q[ 1 ], q[ 2 ], q[ 3 ], 0.02, lambda u, v: ( u < i[ 0 ] ) | ( u > i[ 1 ] ) | ( v < i[ 2 ] ) | ( v > i[ 3 ] ) )
		mid = low or ( i[ 2 ] + i[ 3 ] ) / 2
		for a, b, y in ( ( i[ 2 ], mid - 0.03, - 0.09 ), ( mid + 0.03, i[ 3 ], - 0.05 ) ):
			C.paint( g[ 'pane' ], i[ 0 ] + 0.04, i[ 1 ] - 0.04, a + 0.04, b - 0.04, y )
			C.paint( w, i[ 0 ], i[ 1 ], a, b, y + 0.03, lambda u, v, a = a, b = b: ( u < i[ 0 ] + 0.04 ) | ( u > i[ 1 ] - 0.04 ) | ( v < a + 0.04 ) | ( v > b - 0.04 ) )
			for n in range( 1, across ):
				x = i[ 0 ] + ( i[ 1 ] - i[ 0 ] ) * n / across
				C.paint( w, x - 0.013, x + 0.013, a, b, y + 0.02 )
			for n in range( 1, down ):
				z = a + ( b - a ) * n / down
				C.paint( w, i[ 0 ], i[ 1 ], z - 0.013, z + 0.013, y + 0.02 )
		C.paint( w, i[ 0 ], i[ 1 ], mid - 0.035, mid + 0.035, - 0.03 )
		C.paint( g[ 'bluestone' ], q[ 0 ] - 0.06, q[ 1 ] + 0.06, q[ 2 ] - 0.09, q[ 2 ], 0.07 )

	def head( q, blocks = True ):
		mid = ( q[ 0 ] + q[ 1 ] ) / 2
		gauged( q[ 0 ] - 0.02, q[ 1 ] + 0.02, q[ 3 ], s, 0.24 )
		if blocks:
			for x in ( q[ 0 ] + 0.06, mid, q[ 1 ] - 0.06 ):
				C.paint( t, x - 0.1, x + 0.1, q[ 3 ] + 0.01, q[ 3 ] + 0.25, 0.03 if x != mid else 0.06 )

	if col in ( 'ground', 'entrance' ):
		q = ( 2.13, 3.27, 1.02, 2.92 )
		low = ( 2.23, 3.17, 0.14, 0.6 )
		# (Left the way in, its door up on the steps; right a window of the raised floor, a cellar's under it. `entrance`: the door with no steps.)
		up = 0.78 if col == 'ground' else 0.12
		door = ( 0.34, 1.46, up, 2.96 )
		hole_wall( s, [ door, q, low ], depth = 0.3 )
		C.paint( g[ 'bluestone' ], 0, W, 0, 0.72, 0.05, lambda u, v: ( ( u < low[ 0 ] ) | ( u > low[ 1 ] ) | ( v < low[ 2 ] ) | ( v > low[ 3 ] ) ) & ( ( u < door[ 0 ] ) | ( u > door[ 1 ] ) | ( v < up ) ) )
		C.paint( g[ 'bluestone' ], 0, W, 0.7, 0.78, 0.08, lambda u, v: ( u < door[ 0 ] ) | ( u > door[ 1 ] ) | ( v < up ) )
		window( q, 3 )
		head( q )
		frame( *low, w, g[ 'panedark' ], 0.12, 0.05, 2 )
		grated( low[ 0 ], low[ 1 ], low[ 2 ], low[ 3 ], 0.12 )
		# The door: a white frame of two flat columns and a cornice, a light over it with a lantern's bars.
		a, b = door[ 0 ], door[ 1 ]
		C.paint( w, a - 0.12, a + 0.1, up, 2.96, 0.07 )
		C.paint( w, b - 0.1, b + 0.12, up, 2.96, 0.07 )
		C.paint( w, a - 0.18, b + 0.18, 2.9, 3.02, 0.14 )
		C.paint( w, a - 0.24, b + 0.24, 3.0, 3.1, 0.22 )
		C.paint( g[ 'panedark' ], a + 0.1, b - 0.1, 2.42, 2.9, - 0.12 )
		C.paint( w, a + 0.1, b - 0.1, 2.34, 2.44, 0.02 )
		mid = ( a + b ) / 2
		C.paint( w, a + 0.1, b - 0.1, 2.44, 2.9, - 0.1, lambda u, v: ( np.abs( np.hypot( ( u - mid ) / 0.2, ( v - 2.67 ) / 0.2 ) - 1 ) < 0.08 ) | ( np.abs( np.abs( u - mid ) * 0.5 - np.abs( v - 2.67 ) ) < 0.012 ) )
		panelled( a + 0.1, b - 0.1, up, 2.34, - 0.16, g[ 'gdoor' ], 1, ( 0.3, 0.62 ) )
		C.paint( g[ 'white' ], b + 0.17, b + 0.31, 1.86, 1.98, 0.03 )
		return
	if col == 'noble':
		# The gable's own piece: a loading door in the middle, its shutters, the hoist's beam over it.
		q = ( 1.32, 2.28, 0.5, 2.3 )
		hole_wall( s, [ q ], depth = 0.2 )
		window( q, 2, 2, 1.5 )
		head( q )
		for a in ( 0.78, 2.32 ):
			C.paint( g[ 'gdoor' ], a, a + 0.5, 0.52, 2.28, 0.05 )
			for z in ( 0.8, 1.9 ):
				C.paint( g[ 'iron' ], a, a + 0.5, z, z + 0.05, 0.07 )
		for x in ( 0.36, 3.24 ):
			C.paint( t, x - 0.16, x + 0.16, 1.2, 1.62, 0.06, lambda u, v, x = x: np.hypot( ( u - x ) / 0.15, ( v - 1.41 ) / 0.2 ) < 1 )
		return
	if col == 'top':
		# (Low windows under a heavy white cornice on scrolled brackets.)
		o = [ ( a + 0.05, b - 0.05, 0.5, 1.72 ) for a, b in two ]
		hole_wall( s, o, depth = 0.2 )
		for q in o:
			window( q, 2 )
			head( q, False )
		C.paint( w, 0, W, 2.1, 2.2, 0.08 )
		C.paint( w, 0, W, 2.2, 2.72, 0.04 )
		for i in range( 4 ):
			x = ( i + 0.5 ) * W / 4
			C.paint( w, x - 0.09, x + 0.09, 2.18, 2.74, lambda u, v: 0.06 + 0.34 * np.clip( ( v - 2.18 ) / 0.5, 0, 1 ) ** 1.6 )
		C.paint( w, 0, W, 2.72, 2.88, 0.42 )
		C.paint( w, 0, W, 2.86, 3.04, 0.52 )
		C.paint( w, 0, W, 3.02, 3.2, 0.58 )
		return
	o = [ ( a, b, 0.42, 2.72 if col == 'upper' else 2.5 ) for a, b in two ]
	hole_wall( s, o, depth = 0.2 )
	for q in o:
		if col == 'upper':
			window( q, 3 )
		else:
			# (Later glass: two big panes and a light over them.)
			window( q, 1, 2, q[ 2 ] + 1.45 )
		head( q )
	if col == 'upper':
		C.paint( t, 0, W, 0.02, 0.12, 0.045 )



def point_tower( col, rng ):

	"""Vancouver's slim condo towers: white concrete, pale sea-green glass between its columns, a balcony with a glass rail."""
	c = k( 'tpaint', '#f6f5f1', pattern = 'render', tint = 1 )
	pane = k( 'seapane', '#4f6f70', glass = 1 )
	if col in ( 'ground', 'entrance' ):
		hole_wall( c, [ ( 0.5, 3.4, 0 if col == 'entrance' else 0.3, 2.65 ) ] )
		frame( 0.5, 3.4, 0 if col == 'entrance' else 0.3, 2.65, g[ 'steel' ], g[ 'shopglass' ], 0.3, 0.06, 3, ( 2.1, ) )
		if col == 'entrance':
			C.paint( g[ 'steel' ], 0.4, 3.5, 2.5, 2.66, 1.1 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.95, 3.5, 0.42, 2.86 ) ] )
		frame( 0.95, 3.5, 0.42, 2.86, g[ 'whiteframe' ], pane, 0.1, 0.055, 3, ( 1.0, ) )
		C.paint( c, 0, W, 2.94, H, 0.07 )
		return
	# The balcony: white behind, a glass door, the slab's white edge, a rail of clear glass.
	hole_wall( c, [ ( 0.3, 3.3, 0.16, 2.92 ) ] )
	C.paint( g[ 'render' ], 0.3, 3.3, 0.16, 2.92, - 0.7 )
	C.paint( pane, 0.95, 3.05, 0.16, 2.5, - 0.68 )
	for x in ( 0.95, 1.62, 2.32, 3.0 ):
		C.paint( g[ 'whiteframe' ], x, x + 0.06, 0.16, 2.5, - 0.64 )
	C.paint( c, 0, W, 2.94, H, 0.07 )
	C.paint( c, 0, W, 0, 0.16, 0.07 )
	C.paint( k( 'glassrail', '#b9cfcb', glass = 0.45 ), 0.3, 3.3, 0.16, 1.16, 0.0 )
	C.paint( g[ 'steel' ], 0.28, 3.32, 1.16, 1.21, 0.03 )
	for x in ( 0.3, 1.28, 2.28, 3.26 ):
		C.paint( g[ 'steel' ], x, x + 0.035, 0.16, 1.2, 0.03 )


def balcony_bands( col, rng ):

	"""The West End's flats of the sixties: bands of white balcony right across, windows in their shade behind."""
	c = k( 'tpaint', '#f6f5f1', pattern = 'render', tint = 1 )
	if col in ( 'ground', 'entrance' ):
		hole_wall( c, [ ( 0.4, 3.2, 0 if col == 'entrance' else 0.7, 2.5 ) ] )
		frame( 0.4, 3.2, 0 if col == 'entrance' else 0.7, 2.5, g[ 'steel' ], g[ 'shopglass' ], 0.25, 0.06, 3 )
		if col == 'entrance':
			C.paint( c, 0.3, 3.3, 2.52, 2.8, 1.4 )
		return
	if col == 'upper2':
		hole_wall( c, [ ( 0.5, 3.1, 0.95, 2.5 ) ] )
		frame( 0.5, 3.1, 0.95, 2.5, g[ 'steel' ], g[ 'pane' ], 0.12, 0.05, 3 )
		C.paint( c, 0, W, 2.95, H, 0.05 )
		return
	C.paint( g[ 'render' ], 0, W, 0, H, - 1.0 )
	C.paint( g[ 'pane' ], 0.35, 2.75, 0.1, 2.5, - 0.98 )
	for x in ( 0.35, 1.15, 1.95, 2.7 ):
		C.paint( g[ 'steel' ], x, x + 0.05, 0.1, 2.5, - 0.94 )
	C.paint( c, 0, W, 2.95, H, 0.05 )
	C.paint( c, 0, W, 0, 1.08, 0.05 )
	C.paint( g[ 'steel' ], 0, W, 1.14, 1.18, 0.05 )
	C.paint( k( 'joint', '#8a867f', tint = 0.6 ), - 0.01, 0.01, 0, 1.08, 0.052 )
	C.paint( c, - 0.1, 0.1, 0, H, - 0.1 )


def tokyo_office( col, rng ):

	"""A narrow building in the middle of Tokyo, a business to a floor: a band of sliding windows between tiled spandrels,
	the next floor's papered over with film. (Its signs are real ones, fronts-tokyo.js.)"""
	skin = g[ 'ttiles' ]
	if col in ( 'ground', 'entrance' ):
		japan_flats( col, rng )
		return
	z0, z1 = ( 0.9, 2.62 ) if col != 'upper2' else ( 0.75, 2.7 )
	hole_wall( skin, [ ( 0.22, 3.38, z0, z1 ) ] )
	if col == 'upper2':
		frame( 0.22, 3.38, z0, z1, g[ 'steel' ], g[ 'pane' ], 0.12, 0.05, 3 )
		# (Film on the glass: a pale band, its lettering too small to read.)
		C.paint( g[ 'white' ], 0.3, 3.3, z0 + 0.12, z0 + 0.72, - 0.09 )
		for i in range( 3 ):
			C.paint( g[ 'aflat' ], 0.42 + i * 1.02, 1.1 + i * 1.02, z0 + 0.3, z0 + 0.52, - 0.088 )
	else:
		frame( 0.22, 3.38, z0, z1, g[ 'steel' ], g[ 'pane' ], 0.12, 0.045, 4 )
		C.paint( g[ 'steel' ], 0.22, 3.38, 2.2, 2.24, - 0.07 )
	C.paint( g[ 'steel' ], 0.16, 3.44, z0 - 0.06, z0, 0.04 )
	C.paint( g[ 'steel' ], 0, W, 0.02, 0.05, 0.004 )
	if col == 'top':
		C.paint( skin, 0, W, 2.84, H, 0.07 )
		C.paint( g[ 'steel' ], 0, W, 3.12, H, 0.11 )


def machiya( col, rng ):

	"""A Kyoto townhouse: dark timber lattices from post to post below, earth plaster above with a low window of clay bars
	(mushiko) or a reed blind hung over a lattice; its way in a sliding door with a short curtain over it. (Its eaves are real, fronts-kyoto.js.)"""
	c = g[ 'render' ]
	oak, lath, deep = k( 'mwood', '#4b3527', pattern = 'grain' ), k( 'mlath', '#5a4130' ), k( 'mdark', '#17120e' )
	glow, reed, cloth = k( 'mglow', '#8d7046', glass = 0.35 ), k( 'mreed', '#b59a62' ), g[ 'aflat' ]

	def bars( x0, x1, z0, z1, step, w, d = 0.0, behind = deep ):
		C.paint( behind, x0, x1, z0, z1, d - 0.12 )
		n = max( 1, round( ( x1 - x0 ) / step ) )
		for i in range( n ):
			m = x0 + ( x1 - x0 ) * ( i + 0.5 ) / n
			C.paint( lath, m - w / 2, m + w / 2, z0, z1, d )

	def posts( z1 ):
		for x in ( 0, W ):
			C.paint( oak, x - 0.08, x + 0.08, 0, z1, 0.05 )

	if col == 'bay':
		# The tiles of the little roof over its ground floor, seen from above: round ones up every joint, rows across.
		grey, round_, under = k( 'mtile', '#5b6064' ), k( 'mtileround', '#6d7276' ), k( 'mtilejoint', '#3f4346' )
		C.paint( grey, 0, W, 0, H, 0 )
		for i in range( 5 ):
			C.paint( under, 0, W, i * H / 5, i * H / 5 + 0.09, - 0.03 )
		for i in range( 15 ):
			C.paint( round_, i * 0.24 + 0.07, i * 0.24 + 0.17, 0, H, 0.06 )
		C.paint( round_, 0, W, 0, 0.14, 0.1 )
		return
	if col in ( 'ground', 'entrance', 'garage' ):
		C.paint( oak, 0, W, 0, H, 0 )
		C.paint( c, 0, W, 2.72, H, - 0.03 )
		C.paint( oak, 0, W, 2.5, 2.72, 0.04 )
		if col == 'ground':
			# A lattice window that stands out from the wall, boards under it, a bamboo fender leant on the foot of the wall.
			bars( 0.16, 2.3, 0.78, 2.4, 0.075, 0.034, 0.12, glow )
			for z in ( 0.78, 1.3, 1.86, 2.4 ):
				C.paint( oak, 0.12, 2.34, z - 0.035, z + 0.035, 0.14 )
			C.paint( g[ 'timber' ], 0.12, 2.34, 0.14, 0.74, 0.08 )
			bars( 2.5, W - 0.14, 0.2, 2.4, 0.13, 0.06, 0.02 )
			C.paint( oak, 2.42, 2.52, 0, 2.5, 0.06 )
			C.paint( oak, 2.5, W - 0.1, 1.2, 1.28, 0.03 )
			for i in range( 22 ):
				C.paint( reed, 0.14 + i * 0.1, 0.21 + i * 0.1, 0, 0.56, 0.3 )
			C.paint( lath, 0.1, 2.36, 0.47, 0.52, 0.32 )
		elif col == 'entrance':
			C.h[ C.span( 0.75, 2.85, 0, 2.4 ) ] = - 0.4
			C.paint( deep, 0.75, 2.85, 0, 2.4, - 0.4 )
			for x0, d in ( ( 0.8, - 0.3 ), ( 1.78, - 0.24 ) ):
				C.paint( oak, x0, x0 + 1.02, 0.04, 2.1, d )
				bars( x0 + 0.08, x0 + 0.94, 0.62, 2.0, 0.085, 0.034, d + 0.01, glow )
				C.paint( oak, x0 + 0.06, x0 + 0.96, 1.28, 1.34, d + 0.02 )
			C.paint( oak, 0.7, 2.9, 2.1, 2.2, - 0.02 )
			for i in range( 4 ):
				C.paint( cloth, 0.86 + i * 0.48, 1.32 + i * 0.48, 1.56, 2.1, 0.02 )
			bars( 0.1, 0.66, 0.2, 2.4, 0.1, 0.045, 0.02 )
			bars( 2.95, W - 0.1, 0.2, 2.4, 0.1, 0.045, 0.02 )
		else:
			# A shop or a place to eat: open to the street behind a long curtain, a lit case, a lantern.
			C.h[ C.span( 0.14, 3.46, 0, 2.45 ) ] = - 0.35
			C.paint( k( 'mshop', '#d9b06a', glass = 0.3 ), 0.14, 3.46, 0, 2.45, - 0.33 )
			for x in ( 1.24, 2.34 ):
				C.paint( oak, x - 0.045, x + 0.045, 0, 2.45, - 0.1 )
			C.paint( oak, 0.14, 1.2, 0, 0.8, - 0.12 )
			C.paint( reed, 0.2, 1.14, 0.8, 0.86, - 0.05 )
			for z in ( 1.15, 1.5 ):
				C.paint( oak, 0.18, 1.18, z, z + 0.04, - 0.2 )
			bars( 2.4, 3.42, 0.5, 2.3, 0.1, 0.04, - 0.15, k( 'mshop', '#d9b06a', glass = 0.3 ) )
			C.paint( oak, 2.38, 3.44, 0, 0.5, - 0.12 )
			for i in range( 6 ):
				C.paint( cloth, 0.2 + i * 0.54, 0.72 + i * 0.54, 1.62, 2.42, 0.04 )
			C.paint( oak, 0.1, 3.5, 2.4, 2.46, 0.06 )
		C.paint( g[ 'plinth' ], 0, W, 0, 0.13, 0.1 )
		posts( 2.72 )
		return
	C.paint( c, 0, W, 0, H, 0 )
	C.paint( oak, 0, W, 0, 0.16, 0.05 )
	if col == 'upper':
		C.paint( c, 0.55, 3.05, 0.78, 1.92, 0.03 )
		C.h[ C.span( 0.66, 2.94, 0.88, 1.82 ) ] = - 0.1
		C.paint( deep, 0.66, 2.94, 0.88, 1.82, - 0.1 )
		for i in range( 15 ):
			m = 0.74 + i * 0.151
			C.paint( c, m - 0.042, m + 0.042, 0.88, 1.82, 0.02 )
	else:
		bars( 0.3, 3.3, 0.6, 2.2, 0.1, 0.04, 0.03, glow )
		for z in ( 0.6, 2.2 ):
			C.paint( oak, 0.22, 3.38, z - 0.05, z + 0.05, 0.08 )
		for x0, foot in ( ( 0.36, 1.02 ), ( 1.36, 1.3 ), ( 2.36, 0.94 ) ):
			C.paint( reed, x0, x0 + 0.9, foot, 2.18, 0.14 )
			for i in range( int( ( 2.18 - foot ) / 0.045 ) ):
				C.paint( k( 'mreedline', '#8f7747' ), x0, x0 + 0.9, foot + i * 0.045, foot + i * 0.045 + 0.012, 0.135 )
	C.paint( oak, 0, W, 2.86, 3.0, 0.06 )
	for x in ( 0, W ):
		C.paint( oak, x - 0.07, x + 0.07, 0, H, 0.045 )


def tokyo_trim( col, rng ):

	"""Not a wall: what Tokyo's street fronts are dressed with (fronts-tokyo.js). A small shop with its board, the sliding
	doors behind a balcony, a shutter that's down, a block of flats' way in, a wide window of a business upstairs."""
	skin, steel = g[ 'ttiles' ], g[ 'steel' ]
	if col == 'ground':
		hole_wall( skin, [ ( 0.12, 3.48, 0, 3.0 ) ], depth = 0.5 )
		C.paint( g[ 'aflat' ], 0.12, 3.48, 2.4, 3.02, 0.12 )
		C.paint( g[ 'white' ], 0.5, 3.1, 2.54, 2.88, 0.13 )
		frame( 0.12, 3.48, 0, 2.38, steel, g[ 'shopglass' ], 0.2, 0.05, 4, ( 1.98, ) )
		# Cloths over the door, a menu, crates.
		for i in range( 4 ):
			C.paint( g[ 'aflat' ], 1.86 + i * 0.36, 2.19 + i * 0.36, 1.62, 2.12, - 0.06 )
		C.paint( g[ 'white' ], 0.3, 0.82, 0.95, 1.7, - 0.15 )
		for i in range( 5 ):
			C.paint( g[ 'dark' ], 0.36, 0.76, 1.06 + i * 0.12, 1.09 + i * 0.12, - 0.148 )
		C.paint( g[ 'dark' ], 0.12, 3.48, 0, 0.1, - 0.02 )
		return
	if col == 'upper':
		hole_wall( skin, [ ( 0.35, 3.05, 0.08, 2.22 ) ] )
		frame( 0.35, 1.68, 0.08, 2.22, steel, g[ 'pane' ], 0.1, 0.055, 2 )
		frame( 1.72, 3.05, 0.08, 2.22, steel, g[ 'pane' ], 0.1, 0.055, 2 )
		C.paint( skin, 1.66, 1.74, 0.08, 2.22, - 0.02 )
		C.paint( steel, 0.3, 3.1, 2.22, 2.27, 0.03 )
		# (A clothes pole's brackets, a round vent, a pipe down.)
		for x in ( 0.7, 2.7 ):
			C.paint( steel, x - 0.02, x + 0.02, 2.4, 2.62, 0.12 )
		C.paint( steel, 3.2, 3.36, 2.3, 2.46, 0.06, lambda u, v: np.hypot( u - 3.28, v - 2.38 ) < 0.08 )
		cyl( 3.42, 0, H, - 0.04, 0.04, g[ 'white' ] )
		return
	if col == 'upper2':
		hole_wall( skin, [ ( 0.2, 3.4, 0, 2.75 ) ], depth = 0.4 )
		C.paint( g[ 'acwhite' ], 0.2, 3.4, 0, 2.5, - 0.2 )
		for i in range( 24 ):
			C.paint( steel, 0.24, 3.36, 0.1 + i * 0.1, 0.13 + i * 0.1, - 0.19 )
		C.paint( steel, 0.2, 3.4, 0, 0.09, - 0.15 )
		C.paint( g[ 'aflat' ], 0.2, 3.4, 2.5, 3.0, 0.04 )
		C.paint( steel, 0.2, 0.26, 0, 2.5, - 0.1 )
		C.paint( steel, 3.34, 3.4, 0, 2.5, - 0.1 )
		return
	if col == 'entrance':
		hole_wall( skin, [ ( 0.3, 3.3, 0, 2.6 ) ], depth = 0.9 )
		C.paint( g[ 'stonewhite' ], 0.3, 3.3, 0, 2.6, - 0.7 )
		frame( 0.55, 1.95, 0, 2.3, steel, g[ 'shopglass' ], 0.64, 0.06, 2 )
		C.paint( steel, 2.15, 3.15, 0.8, 1.75, - 0.55 )
		for i in range( 5 ):
			for j in range( 3 ):
				C.paint( g[ 'dark' ], 2.19 + j * 0.32, 2.47 + j * 0.32, 0.86 + i * 0.175, 0.88 + i * 0.175, - 0.54 )
				C.paint( g[ 'white' ], 2.19 + j * 0.32, 2.3 + j * 0.32, 0.93 + i * 0.175, 0.965 + i * 0.175, - 0.54 )
		C.paint( g[ 'white' ], 0, W, 2.62, 2.84, 0.5 )
		C.paint( steel, 1.0, 2.4, 2.9, 3.06, 0.05 )
		return
	hole_wall( skin, [ ( 0.1, 3.5, 0.55, 2.75 ) ] )
	frame( 0.1, 3.5, 0.55, 2.75, g[ 'dark_trim' ], g[ 'shopglass' ], 0.1, 0.05, 3, ( 2.25, ) )
	C.paint( g[ 'aflat' ], 0.2, 3.4, 0.62, 1.1, - 0.07 )
	C.paint( steel, 0, W, 0.02, 0.05, 0.004 )


def south_beach( col, rng ):

	"""Miami Beach's hotels of the thirties: smooth painted stucco, wide steel casements with bars across, a ledge over them
	to shade them (an "eyebrow"), three stripes. (Its street fronts are built out by fronts-miami.js.)"""
	c, white = g[ 'render' ], g[ 'whiteframe' ]
	if col in ( 'ground', 'entrance' ):
		o = ( 0.5, 3.1, 0 if col == 'entrance' else 0.55, 2.55 )
		hole_wall( c, [ o ] )
		frame( *o, white, g[ 'shopglass' ], 0.22, 0.06, 4 if col == 'entrance' else 3, ( 0.75, 1.35, 1.95 ) if col != 'entrance' else ( 2.1, ) )
		C.paint( white, 0.2, 3.4, 2.68, 2.84, 0.75 )
		if col == 'entrance':
			for x in ( 0.36, 3.24 ):
				C.paint( g[ 'aflat' ], x - 0.12, x + 0.12, 0, 2.68, 0.1 )
		C.paint( g[ 'aflat' ], 0, W, 0, 0.32, 0.05 )
		return
	if col == 'upper2':
		# A round window between three flutes, on some bays.
		hole_wall( c, [ ( 0.45, 1.35, 0.95, 2.45 ) ] )
		frame( 0.45, 1.35, 0.95, 2.45, white, g[ 'pane' ], 0.14, 0.05, 1, ( 1.32, 1.7, 2.08 ) )
		mid, at, r = 2.55, 1.72, 0.44
		s = C.span( mid - r, mid + r, at - r, at + r )
		C.paint( g[ 'pane' ], mid - r, mid + r, at - r, at + r, 0.02, lambda u, v: np.hypot( u - mid, v - at ) < r )
		C.paint( white, mid - r - 0.12, mid + r + 0.12, at - r - 0.12, at + r + 0.12, 0.08, lambda u, v: np.abs( np.hypot( u - mid, v - at ) - r - 0.03 ) < 0.075 )
		C.paint( white, mid - 0.025, mid + 0.025, at - r, at + r, 0.05 )
		C.paint( white, mid - r, mid + r, at - 0.025, at + 0.025, 0.05 )
		C.paint( white, 0.3, 1.5, 2.55, 2.68, 0.5 )
	else:
		o = ( 0.5, 3.1, 0.9, 2.42 )
		hole_wall( c, [ o ] )
		frame( *o, white, g[ 'pane' ], 0.14, 0.05, 3, ( 1.28, 1.66, 2.04 ) )
		block( 0.42, 3.18, 0.84, 0.91, - 0.08, 0, white, 'drip' )
		C.paint( white, 0, W, 2.54, 2.67, 0.55 )
	for i in range( 3 ):
		C.paint( g[ 'aflat' ], 0, W, 0.14 + i * 0.15, 0.21 + i * 0.15, 0.03 )
	if col == 'top':
		C.paint( c, 0, W, 2.86, H, 0.06 )
		C.paint( white, 0, W, 3.08, H, 0.14 )


def miami_condo( col, rng ):

	"""The towers along the bay and the beach: a white balcony right across every floor, a rail of clear glass, glass from
	floor to ceiling in its shade. Below, the garage floors behind their screens."""
	c = k( 'tpaint', '#f6f5f1', pattern = 'render', tint = 1 )
	pane, clear = k( 'baypane', '#46626c', glass = 1 ), k( 'bayrail', '#a9c9cf', glass = 0.5 )
	if col == 'ground':
		C.paint( c, 0, W, 0, H, 0 )
		s = C.span( 0.15, 3.45, 0.5, 2.85 )
		C.h[ s ] = - 0.5
		C.paint( g[ 'dark' ], 0.15, 3.45, 0.5, 2.85, - 0.45 )
		for i in range( 12 ):
			C.paint( c, 0.2 + i * 0.275, 0.32 + i * 0.275, 0.5, 2.85, 0.02 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.2, 3.4, 0, 2.9 ) ], depth = 0.6 )
		frame( 0.2, 3.4, 0, 2.9, g[ 'steel' ], g[ 'shopglass' ], 0.4, 0.06, 4, ( 2.3, ) )
		C.paint( c, 0, W, 2.72, 2.94, 1.5 )
		return
	C.paint( g[ 'render' ], 0, W, 0, H, - 1.3 )
	C.paint( pane, 0.1, 3.5, 0.14, 2.86, - 1.28 )
	for x in ( 0.1, 0.95, 1.8, 2.65, 3.44 ):
		C.paint( g[ 'whiteframe' ], x, x + 0.055, 0.14, 2.86, - 1.23 )
	C.paint( c, 0, W, 2.9, H, 0.06 )
	C.paint( c, 0, W, 0, 0.12, 0.06 )
	C.paint( clear, 0, W, 0.14, 1.14, 0.0 )
	C.paint( g[ 'steel' ], 0, W, 1.14, 1.19, 0.03 )
	for x in ( 0.02, 1.2, 2.4 ):
		C.paint( g[ 'steel' ], x, x + 0.03, 0.12, 1.16, 0.025 )
	if col == 'upper2':
		C.paint( c, - 0.12, 0.12, 0, H, 0.05 )
		C.paint( c, 3.48, 3.72, 0, H, 0.05 )


def miami_trim( col, rng ):

	"""Not a wall: what Miami's street fronts are dressed with (fronts-miami.js). A hotel's bar open to its terrace, a shop
	with a striped blind, a warehouse's roller door, a hotel's lit lobby, a screen of pierced blocks."""
	c, white = g[ 'render' ], g[ 'whiteframe' ]
	if col == 'ground':
		hole_wall( c, [ ( 0.12, 3.48, 0, 2.75 ) ], depth = 0.6 )
		frame( 0.12, 3.48, 0, 2.75, white, g[ 'shopglass' ], 0.3, 0.06, 4, ( 2.1, ) )
		for i in range( 4 ):
			C.paint( g[ 'aflat' ], 0.3 + i * 0.84, 0.32 + i * 0.84 + 0.3, 0.12, 1.0, - 0.2 )
		C.paint( white, 0, W, 2.85, 3.0, 0.06 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.2, 3.4, 0, 2.7 ) ] )
		C.paint( g[ 'dark_trim' ], 0.2, 3.4, 0, 0.35, - 0.06 )
		frame( 0.2, 3.4, 0.35, 2.7, white, g[ 'shopglass' ], 0.2, 0.06, 3, ( 2.2, ) )
		for i in range( 11 ):
			awning( 0.08 + i * 0.313, 0.08 + ( i + 1 ) * 0.313, 2.2, 2.72, 0.9, g[ 'aflat' ] if i % 2 else g[ 'white' ] )
		return
	if col == 'upper2':
		hole_wall( c, [ ( 0.25, 3.35, 0, 2.9 ) ], depth = 0.35 )
		for i in range( 19 ):
			C.paint( g[ 'steel' ], 0.25, 3.35, i * 0.152, i * 0.152 + 0.14, lambda u, v, z = i * 0.152: - 0.2 + 0.03 * np.sin( ( v - z ) / 0.14 * 3.14 ) )
		C.paint( g[ 'dark_trim' ], 0.2, 0.28, 0, 2.95, 0.03 )
		C.paint( g[ 'dark_trim' ], 3.32, 3.4, 0, 2.95, 0.03 )
		return
	if col == 'entrance':
		lamp = k( 'lobby', '#ffd9a0' )
		hole_wall( c, [ ( 0.3, 3.3, 0, 2.85 ) ], depth = 0.9 )
		frame( 0.3, 3.3, 0, 2.85, white, g[ 'shopglass' ], 0.5, 0.07, 4, ( 2.25, ) )
		for x in ( 0.75, 2.75 ):
			C.paint( lamp, x, x + 0.1, 1.2, 1.9, - 0.1 )
		for i in range( 3 ):
			C.paint( g[ 'aflat' ], 0, W, 2.92 + i * 0.09, 2.96 + i * 0.09, 0.05 )
		return
	C.paint( g[ 'dark' ], 0, W, 0, H, - 0.4 )
	n = 9
	step = W / n
	for i in range( - 1, n + 1 ):
		for j in range( 9 ):
			x, z = ( i + 0.5 ) * step, ( j + 0.5 ) * H / 8
			C.paint( c, x - step / 2, x + step / 2, z - 0.2, z + 0.2, 0.0, lambda u, v, x = x, z = z: ( np.abs( u - x ) > 0.165 ) | ( np.abs( v - z ) > 0.165 ) | ( np.abs( np.hypot( u - x, v - z ) - 0.13 ) < 0.025 ) )


# Chicago's (fronts-chicago.js builds their street fronts out).

def chi_window( x0, x1, z0, z1, kind, back = 0.2, up = 0.56 ):

	"""The "Chicago window": one wide pane that doesn't open between two narrow sashes that do."""
	w = ( x1 - x0 ) * 0.21
	frame( x0, x1, z0, z1, kind, g[ 'pane' ], back, 0.06 )
	for x in ( x0 + w, x1 - w ):
		C.paint( kind, x - 0.05, x + 0.05, z0, z1, - back + 0.08 )
	for a, b in ( ( x0, x0 + w ), ( x1 - w, x1 ) ):
		C.paint( kind, a, b, z0 + ( z1 - z0 ) * up - 0.035, z0 + ( z1 - z0 ) * up + 0.035, - back + 0.09 )


def chi_greystone( col, rng ):

	"""Chicago's greystones: a two- or three-flat faced in rough blocks of grey limestone, big sashes under heavy lintels, a
	carved band between floors, a round-arched door up a flight of steps, a pressed-metal cornice. The bay is fronts-chicago.js's."""
	rough = k( 'greyrough', '#efede6', pattern = 'ashlar', tint = 1 )
	smooth = k( 'greysmooth', '#f6f3ec', pattern = 'render', tint = 0.95 )
	line = k( 'greyline', '#8f8b82', tint = 0.6 )
	if col == 'entrance':
		hole_wall( rough, [ ( 0.95, 2.65, 0, 2.75 ) ], depth = 0.7 )
		C.paint( g[ 'dark_trim' ], 0.95, 2.65, 0, 2.75, - 0.66 )
		panelled( 1.25, 2.35, 0, 2.15, - 0.6, g[ 'adoor' ], 1, ( 0.36, 0.5 ), 0.5 )
		C.paint( g[ 'panedark' ], 1.05, 2.55, 2.22, 2.7, - 0.6 )
		arch( smooth, 0.95, 2.65, 1.95, 2.75, 0.02 )
		ring = lambda u, v: ( np.hypot( u - 1.8, ( v - 1.95 ) * 1.06 ) > 0.84 ) & ( np.hypot( u - 1.8, ( v - 1.95 ) * 1.06 ) < 1.16 ) & ( v > 1.95 )
		C.paint( smooth, 0.6, 3.0, 1.95, 3.1, 0.1, ring )
		for q in range( 9 ):
			a = math.pi * ( q + 0.5 ) / 9
			C.paint( line, 0.6, 3.0, 1.95, 3.1, 0.085, lambda u, v, a = a: ring( u, v ) & ( np.abs( ( u - 1.8 ) * math.sin( a ) - ( v - 1.95 ) * math.cos( a ) ) < 0.01 ) )
		for x in ( 0.78, 2.82 ):
			cyl( x, 0.2, 1.8, 0.02, 0.13, smooth )
			C.paint( smooth, x - 0.2, x + 0.2, 1.78, 1.98, 0.17 )
			C.paint( smooth, x - 0.2, x + 0.2, 0, 0.2, 0.17 )
		return
	if col == 'bay':
		# The bay opened out flat: its two slanting sides, one sash each, and its face, two.
		o = [ ( 0.16, 0.74, 0.72, 2.5 ), ( 1.08, 1.74, 0.72, 2.5 ), ( 1.86, 2.52, 0.72, 2.5 ), ( 2.86, 3.44, 0.72, 2.5 ) ]
	elif col == 'ground':
		o = [ ( 0.5, 1.5, 0.6, 2.4 ), ( 2.1, 3.1, 0.6, 2.4 ) ]
	else:
		o = [ ( 0.55, 1.55, 0.72, 2.5 ), ( 2.05, 3.05, 0.72, 2.5 ) ]
	hole_wall( rough, o )
	for q in o:
		sash( *q, g[ 'dark' ], 0.17, 0.06 )
		C.paint( smooth, q[ 0 ] - 0.13, q[ 1 ] + 0.13, q[ 3 ], q[ 3 ] + 0.32, 0.07 )
		block( q[ 0 ] - 0.1, q[ 1 ] + 0.1, q[ 2 ] - 0.14, q[ 2 ], - 0.12, 0, smooth, 'drip' )
	if col == 'ground':
		C.paint( smooth, 0, W, 0, 0.3, 0.1 )
	C.paint( smooth, 0, W, 2.98, 3.14, 0.09 )
	C.paint( smooth, 0, W, 3.08, 3.14, 0.14 )
	if col in ( 'upper2', 'bay' ):
		# Swags carved in the band under the sills.
		for i in range( 6 ):
			x = 0.3 + i * 0.6
			C.paint( smooth, x - 0.24, x + 0.24, 0.2, 0.5, 0.05, lambda u, v, x = x: np.abs( v - 0.27 - ( ( u - x ) / 0.24 ) ** 2 * 0.16 ) < 0.045 )
	if col == 'top':
		C.paint( smooth, 0, W, 2.62, 2.9, 0.05 )
		cornice( 2.82, 3.2, 0.5, k( 'greytin', '#7d8a80', pattern = 'render', tint = 0.35 ), 5, 0.3 )


def chi_brick( col, rng ):

	"""Chicago's brick two-flats and courtyard flats of the teens and twenties: hard face brick with limestone sills, a band
	and squares of it, windows in threes, a parapet with a stone coping and a tile or two let in."""
	b, s = g[ 'tbrick' ], k( 'limetrim', '#e6dfcf', pattern = 'render' )
	accent = k( 'chiterra', '#5f7f6c' )
	if col == 'entrance':
		hole_wall( b, [ ( 1.0, 2.6, 0, 2.45 ) ], depth = 0.5 )
		C.paint( g[ 'dark_trim' ], 1.0, 2.6, 0, 2.45, - 0.46 )
		frame( 1.12, 1.4, 0.1, 2.35, g[ 'wood' ], g[ 'shopglass' ], 0.4, 0.05, 1, ( 0.9, 1.6 ) )
		frame( 2.2, 2.48, 0.1, 2.35, g[ 'wood' ], g[ 'shopglass' ], 0.4, 0.05, 1, ( 0.9, 1.6 ) )
		frame( 1.42, 2.18, 0, 2.35, g[ 'wood' ], g[ 'shopglass' ], 0.38, 0.12, 1, ( 0.7, ) )
		for x in ( 0.72, 2.6 ):
			C.paint( s, x, x + 0.28, 0, 2.5, 0.1 )
		C.paint( s, 0.6, 3.0, 2.45, 2.85, 0.13 )
		C.paint( s, 0.5, 3.1, 2.8, 2.92, 0.22 )
		C.paint( accent, 1.6, 2.0, 2.52, 2.76, 0.15, lambda u, v: np.abs( u - 1.8 ) / 0.2 + np.abs( v - 2.64 ) / 0.12 < 1 )
		C.paint( s, 0, W, 0, 0.42, 0.06, lambda u, v: ( u < 0.72 ) | ( u > 2.88 ) )
		return
	if col == 'bay':
		o = [ ( 0.12, 0.8, 0.8, 2.4 ), ( 1.0, 1.44, 0.8, 2.4 ), ( 1.5, 2.1, 0.8, 2.4 ), ( 2.16, 2.6, 0.8, 2.4 ), ( 2.8, 3.48, 0.8, 2.4 ) ]
	else:
		o = [ ( 0.4, 1.0, 0.8, 2.4 ), ( 1.08, 2.52, 0.8, 2.4 ), ( 2.6, 3.2, 0.8, 2.4 ) ] if col != 'upper2' else [ ( 0.5, 1.35, 0.8, 2.4 ), ( 2.25, 3.1, 0.8, 2.4 ) ]
	hole_wall( b, o )
	for q in o:
		sash( *q, g[ 'dark' ] if rng.random() < 0.5 else g[ 'trim' ], 0.14, 0.055, 1 if q[ 1 ] - q[ 0 ] < 1 else 2 )
	C.paint( s, o[ 0 ][ 0 ] - 0.1, o[ - 1 ][ 1 ] + 0.1, 0.68, 0.8, 0.08 )
	# (Soldier bricks over them.)
	C.paint( k( 'soldier', '#d9cfc6', pattern = 'upright', tint = 1 ), o[ 0 ][ 0 ] - 0.1, o[ - 1 ][ 1 ] + 0.1, 2.4, 2.6, 0.015 )
	if col == 'ground':
		C.paint( s, 0, W, 0, 0.42, 0.06 )
		C.paint( s, 0, W, 2.95, 3.1, 0.07 )
	for x in ( ( 0.12, 3.48 ) if col in ( 'upper', 'top' ) else () ):
		C.paint( s, x - 0.09, x + 0.09, 2.62, 2.8, 0.02 )
	if col == 'top':
		C.paint( s, 0, W, 2.72, 2.8, 0.06 )
		C.paint( accent, 1.5, 2.1, 2.84, 3.02, 0.03 )
		C.paint( s, 0, W, 3.06, 3.2, 0.14 )


def chi_school( col, rng ):

	"""The Loop's skyscrapers of the 1890s and 1900s: a steel frame shown on the outside in white, buff or grey terracotta, a
	wide "Chicago window" filling each bay, thin ornamented spandrels, a cornice."""
	skin, orn = g[ 'tstone' ], g[ 'ttrim' ]
	if col in ( 'ground', 'entrance' ):
		hole_wall( orn, [ ( 0.26, 3.34, 0, 2.84 ) ], depth = 0.4 )
		bronze = k( 'verdigris', '#46584c' )
		if col == 'ground':
			C.paint( bronze, 0.26, 3.34, 0, 0.5, - 0.1 )
		frame( 0.26, 3.34, 0.5 if col == 'ground' else 0, 2.84, bronze, g[ 'shopglass' ], 0.24, 0.08, 1 if col == 'ground' else 4, ( 2.1, ) )
		for i in range( 9 ):
			C.paint( bronze, 0.3 + i * 0.34, 0.33 + i * 0.34, 2.14, 2.8, - 0.18 )
		if col == 'entrance':
			C.paint( bronze, 0.3, 3.3, 2.12, 2.4, 0.5 )
	else:
		o = ( 0.34, 3.26, 0.62, 2.62 )
		hole_wall( skin, [ o ] )
		if col == 'top':
			frame( *o, g[ 'dark' ], g[ 'pane' ], 0.24, 0.07, 3, ( 1.75, ) )
		else:
			chi_window( *o, g[ 'dark' ] if col == 'upper' else g[ 'bronze' ], 0.24 )
		surround( *o, orn, 0.06, 0.03, 0, 0.1 )
		# Leaves in the spandrel.
		for i in range( 10 ):
			x = 0.5 + i * 0.29
			C.paint( orn, x - 0.12, x + 0.12, 0.12, 0.46, 0.035, lambda u, v, x = x: ( np.hypot( ( u - x ), ( v - 0.29 ) * 0.8 ) < 0.12 ) & ( np.hypot( u - x, ( v - 0.29 ) * 0.8 ) > 0.055 ) )
	for x in ( 0, W ):
		C.paint( orn, x - 0.24, x + 0.24, 0, H, 0.07 )
		for a in ( - 0.15, 0, 0.15 ):
			C.paint( orn, x + a - 0.03, x + a + 0.03, 0, H, 0.11 )
	if col == 'top':
		cornice( 2.72, 3.2, 0.62, orn, 5, 0.3 )
	elif col in ( 'ground', 'entrance' ):
		cornice( 2.95, 3.2, 0.16, orn, 3 )


def chi_trim( col, rng ):

	"""Not a wall: what Chicago's street fronts are dressed with (fronts-chicago.js). A corner shop with a transom of small
	panes, a tavern with glass blocks and a lit window, an iron-and-glass shop, a two-flat's front door, a tiled diner."""
	c = g[ 'tbrick' ]
	lime = k( 'limetrim', '#e6dfcf', pattern = 'render' )
	if col == 'ground':
		hole_wall( c, [ ( 0.12, 3.48, 0, 2.84 ) ], depth = 0.35 )
		C.paint( g[ 'adoor' ], 0.12, 3.48, 0, 0.55, - 0.06 )
		frame( 0.12, 3.48, 0.55, 2.1, g[ 'aflat' ], g[ 'shopglass' ], 0.2, 0.07, 2 )
		frame( 0.12, 3.48, 2.16, 2.72, g[ 'aflat' ], g[ 'pane' ], 0.16, 0.05, 12 )
		C.paint( g[ 'aflat' ], 0.05, 3.55, 2.72, 3.0, 0.06 )
		C.paint( g[ 'aflat' ], 0.0, W, 2.96, 3.06, 0.16 )
		return
	if col == 'upper':
		blocks, lit = k( 'glassblock', '#b9ccc6', glass = 0.35 ), k( 'tavernlit', '#d99a4a' )
		hole_wall( c, [ ( 0.2, 1.7, 1.0, 2.5 ), ( 2.05, 3.1, 0, 2.5 ) ] )
		C.paint( blocks, 0.2, 1.7, 1.0, 2.5, - 0.1 )
		for i in range( 9 ):
			C.paint( lime, 0.2, 1.7, 1.0 + i * 0.19 - 0.008, 1.0 + i * 0.19 + 0.008, - 0.09 )
			C.paint( lime, 0.2 + i * 0.19 - 0.008, 0.2 + i * 0.19 + 0.008, 1.0, 2.5, - 0.09 )
		C.paint( lit, 0.6, 1.3, 1.5, 2.05, - 0.07 )
		panelled( 2.05, 3.1, 0, 2.15, - 0.14, g[ 'adoor' ], 1, ( 0.4, 0.6 ), 0.4 )
		C.paint( g[ 'aflat' ], 0, W, 2.6, 3.0, 0.08 )
		C.paint( lime, 0, W, 0, 0.6, 0.03, lambda u, v: ( u < 2.05 ) | ( u > 3.1 ) )
		return
	if col == 'upper2':
		hole_wall( lime, [ ( 0.1, 3.5, 0, 2.95 ) ], depth = 0.4 )
		dark = g[ 'dark' ]
		C.paint( dark, 0.1, 3.5, 0, 0.4, - 0.06 )
		frame( 0.1, 3.5, 0.4, 2.95, dark, g[ 'shopglass' ], 0.18, 0.055, 3, ( 2.3, ) )
		awning( 0.1, 3.5, 2.2, 2.62, 0.95, g[ 'aflat' ] )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.9, 2.7, 0, 2.7 ) ], depth = 0.5 )
		C.paint( g[ 'dark_trim' ], 0.9, 2.7, 0, 2.7, - 0.46 )
		for a in ( 0.96, 1.84 ):
			panelled( a, a + 0.8, 0, 2.1, - 0.4, g[ 'adoor' ], 1, ( 0.4, 0.45 ), 0.5 )
		C.paint( g[ 'pane' ], 0.98, 2.62, 2.2, 2.62, - 0.38 )
		C.paint( lime, 0.6, 3.0, 2.7, 3.0, 0.14 )
		for a in ( 0.66, 2.7 ):
			C.paint( lime, a, a + 0.24, 0, 2.72, 0.09 )
		return
	tile_ = k( 'dinertile', '#ece9df', pattern = 'tiles' )
	hole_wall( tile_, [ ( 0.2, 3.4, 0.9, 2.55 ) ] )
	frame( 0.2, 3.4, 0.9, 2.55, g[ 'steel' ], g[ 'shopglass' ], 0.14, 0.05, 3 )
	for i in range( 3 ):
		C.paint( g[ 'aflat' ], 0, W, 0.3 + i * 0.14, 0.38 + i * 0.14, 0.02 )
	C.paint( g[ 'aflat' ], 0, W, 2.7, 3.1, 0.12 )


# Los Angeles's (fronts-losangeles.js).

def la_spanish( col, rng ):

	"""Spanish courtyard flats of the twenties: hand-trowelled stucco, deep windows with dark wooden casements, an arch here
	and there, a little iron balcony, tile vents, a door in a carved surround."""
	c = k( 'trowelled', '#f3eee2', pattern = 'render', tint = 1 )
	wood, clay = k( 'laumber', '#4a3426', pattern = 'grain' ), k( 'laclay', '#b0623e' )
	if col == 'entrance':
		hole_wall( c, [ ( 0.9, 2.7, 0, 2.75 ) ], depth = 0.8 )
		C.paint( g[ 'dark_trim' ], 0.9, 2.7, 0, 2.75, - 0.76 )
		panelled( 1.15, 2.45, 0, 2.3, - 0.62, wood, 2, ( 0.3, 0.3, 0.3 ), 0 )
		arch( c, 0.9, 2.7, 1.9, 2.75, 0.0 )
		ring = lambda u, v: ( np.hypot( u - 1.8, ( v - 1.9 ) * 1.06 ) > 0.9 ) & ( np.hypot( u - 1.8, ( v - 1.9 ) * 1.06 ) < 1.1 ) & ( v > 1.9 )
		tiles_ = k( 'latile', '#2f7f8c' )
		C.paint( tiles_, 0.6, 3.0, 1.9, 3.1, 0.03, ring )
		for a in ( 0.7, 2.7 ):
			C.paint( tiles_, a, a + 0.2, 0, 1.9, 0.03 )
		for i in range( 9 ):
			C.paint( k( 'latile2', '#e3b04a' ), 0.6, 3.0, i * 0.21, i * 0.21 + 0.09, 0.035, lambda u, v: ( np.abs( u - 0.8 ) < 0.06 ) | ( np.abs( u - 2.8 ) < 0.06 ) )
		return
	if col == 'top':
		o = [ ( 0.55, 1.25, 0.7, 2.3 ), ( 1.45, 2.15, 0.7, 2.3 ), ( 2.35, 3.05, 0.7, 2.3 ) ]
		hole_wall( c, o, depth = 0.34 )
		for q in o:
			frame( *q, wood, g[ 'pane' ], 0.24, 0.06, 1, ( 1.2, 1.7 ) )
			arch( c, q[ 0 ], q[ 1 ], 1.95, 2.3 )
		for x in ( 1.35, 2.25 ):
			cyl( x, 0.7, 1.95, - 0.02, 0.07, g[ 'stonewhite' ] )
		return
	if col in ( 'ground', 'upper' ):
		o = ( 0.75, 2.85, 0.75, 2.3 )
		hole_wall( c, [ o ], depth = 0.34 )
		frame( *o, wood, g[ 'pane' ], 0.24, 0.06, 4, ( 1.27, 1.78 ) )
		C.paint( wood, 0.6, 3.0, 2.3, 2.5, 0.04 )
		if col == 'ground':
			for i in range( 12 ):
				C.paint( g[ 'iron' ], 0.72 + i * 0.194, 0.74 + i * 0.194, 0.7, 2.35, 0.1 )
			for z in ( 0.8, 2.25 ):
				C.paint( g[ 'iron' ], 0.7, 2.9, z, z + 0.03, 0.11 )
		return
	# A pair of doors on to an iron balcony, tile vents beside.
	o = ( 1.1, 2.5, 0.12, 2.4 )
	hole_wall( c, [ o ], depth = 0.34 )
	frame( *o, wood, g[ 'pane' ], 0.24, 0.08, 2, ( 0.8, 1.35, 1.9 ) )
	C.paint( wood, 0.85, 2.75, 0.0, 0.12, 0.5 )
	rail( 0.85, 2.75, 0.12, 1.05, 0.5, 0.12, g[ 'iron' ], True )
	for x in ( 0.35, 3.25 ):
		for i in ( 0, 1, 2 ):
			C.paint( clay, x - 0.07, x + 0.07, 1.9 + i * 0.17, 2.04 + i * 0.17, 0.02, lambda u, v, i = i: np.hypot( u - x, v - 1.97 - i * 0.17 ) < 0.07 )


def la_dingbat( col, rng ):

	"""The stucco boxes of the fifties and sixties: sparkly stucco, aluminium sliders, a band of another colour or of stone.
	The open carport under them is fronts-losangeles.js's: its ground here is the dark back of it."""
	c, al = k( 'popcorn', '#f1ede4', pattern = 'render', tint = 1 ), k( 'aluminium', '#c9cccb' )
	if col == 'ground':
		C.paint( k( 'carback', '#8d877c', pattern = 'render', tint = 0.5 ), 0, W, 0, H, 0 )
		for x in ( 0.35, 2.0 ):
			C.paint( k( 'cupboard', '#b9b2a4', tint = 0.5 ), x, x + 1.3, 1.25, 2.3, 0.45 )
			C.paint( g[ 'dark_trim' ], x + 0.63, x + 0.67, 1.25, 2.3, 0.455 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 1.1, 2.5, 0, 2.6 ) ], depth = 0.5 )
		stone = k( 'flagstone', '#c9b9a2', pattern = 'ashlar' )
		C.paint( stone, 0, W, 0, H, 0.05, lambda u, v: ( u < 1.1 ) | ( u > 2.5 ) )
		C.paint( g[ 'dark' ], 1.1, 2.5, 0, 2.6, - 0.48 )
		C.paint( g[ 'adoor' ], 1.3, 2.3, 0, 2.2, - 0.44 )
		C.paint( g[ 'steel' ], 1.4, 1.46, 0.95, 1.1, - 0.38 )
		C.paint( g[ 'aflat' ], 0.9, 2.7, 2.6, 2.75, 0.9 )
		return
	o = ( 0.7, 2.9, 0.95, 2.35 ) if col == 'upper' else ( 0.45, 1.55, 0.95, 2.35 )
	holes = [ o ] if col == 'upper' else [ o, ( 2.35, 3.0, 1.45, 2.35 ) ]
	hole_wall( c, holes )
	for q in holes:
		frame( *q, al, g[ 'pane' ], 0.07, 0.04, 2 )
		C.paint( al, q[ 0 ] - 0.05, q[ 1 ] + 0.05, q[ 2 ] - 0.05, q[ 2 ], 0.03 )
	if col == 'upper':
		C.paint( g[ 'aflat' ], 0.6, 3.0, 0.2, 0.9, 0.03 )
	if col == 'upper2':
		ac( 0.64, 0.4 )


def la_strip( col, rng ):

	"""Los Angeles's miles of low shops: painted stucco or block, a plate-glass front under a band for the sign, a roller
	grille's box; over it, plain windows."""
	c = g[ 'render' ]
	if col in ( 'ground', 'entrance' ):
		al = k( 'aluminium', '#c9cccb' )
		hole_wall( c, [ ( 0.1, 3.5, 0, 2.6 ) ], depth = 0.3 )
		C.paint( g[ 'aflat' ], 0.1, 3.5, 0, 0.45, - 0.08 )
		frame( 0.1, 3.5, 0.0 if col == 'entrance' else 0.45, 2.6, al if rng.random() < 0.6 else g[ 'dark' ], g[ 'shopglass' ], 0.18, 0.055, 4 if col == 'entrance' else 2, ( 2.05, ) )
		C.paint( g[ 'steel' ], 0.05, 3.55, 2.6, 2.82, 0.16 )
		return
	o = [ ( 0.4, 1.6, 0.9, 2.3 ), ( 2.0, 3.2, 0.9, 2.3 ) ] if col != 'upper2' else [ ( 0.4, 3.2, 1.0, 2.3 ) ]
	hole_wall( c, o )
	for q in o:
		frame( *q, g[ 'dark' ], g[ 'pane' ], 0.12, 0.05, 2 if col != 'upper2' else 5, ( 1.4, ) )
		block( q[ 0 ] - 0.05, q[ 1 ] + 0.05, q[ 2 ] - 0.09, q[ 2 ], - 0.07, 0, g[ 'ttrim' ], 'drip' )
	if col == 'top':
		C.paint( g[ 'ttrim' ], 0, W, 2.75, 2.85, 0.05 )
		C.paint( k( 'laclay', '#b0623e' ), 0, W, 3.0, 3.2, 0.16, lambda u, v: v < 3.2 )


def la_trim( col, rng ):

	"""Not a wall: what Los Angeles's fronts are dressed with (fronts-losangeles.js). A taco stand's hatch, a shop behind a
	roller grille, a boutique's black glass, a painted roller door, a bungalow court's arch."""
	c = g[ 'render' ]
	if col == 'ground':
		hole_wall( k( 'standtile', '#e8e4d8', pattern = 'tiles' ), [ ( 0.3, 3.3, 1.05, 2.3 ) ], depth = 0.42 )
		C.paint( g[ 'dark' ], 0.3, 3.3, 1.05, 2.3, - 0.4 )
		C.paint( k( 'standlit', '#f0c47a' ), 0.35, 3.25, 1.5, 2.25, - 0.36 )
		C.paint( g[ 'steel' ], 0.2, 3.4, 0.98, 1.06, 0.3 )
		C.paint( g[ 'aflat' ], 0, W, 0.25, 0.6, 0.02 )
		for i in range( 4 ):
			C.paint( g[ 'white' if i % 2 else 'aflat' ], 0.45 + i * 0.7, 1.03 + i * 0.7, 2.36, 2.72, 0.05 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.15, 3.45, 0, 2.65 ) ] )
		frame( 0.15, 3.45, 0.3, 2.65, g[ 'dark' ], g[ 'shopglass' ], 0.2, 0.06, 2 )
		for i in range( 22 ):
			C.paint( g[ 'steel' ], 0.15 + i * 0.15, 0.165 + i * 0.15, 0, 2.65, - 0.05 )
		for i in range( 12 ):
			C.paint( g[ 'steel' ], 0.15, 3.45, i * 0.22, i * 0.22 + 0.015, - 0.045 )
		C.paint( g[ 'aflat' ], 0, W, 2.7, 3.1, 0.1 )
		return
	if col == 'upper2':
		hole_wall( g[ 'dark' ], [ ( 0.15, 3.45, 0.1, 2.75 ) ] )
		frame( 0.15, 3.45, 0.1, 2.75, g[ 'bronze' ], g[ 'shopglass' ], 0.12, 0.045, 2 )
		C.paint( g[ 'white' ], 0, W, 2.86, 3.2, 0.05 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.35, 3.25, 0, 2.8 ) ], depth = 0.25 )
		for i in range( 18 ):
			C.paint( g[ 'aflat' ], 0.35, 3.25, i * 0.156, i * 0.156 + 0.146, lambda u, v, z = i * 0.156: - 0.14 + 0.03 * np.sin( ( v - z ) / 0.146 * 3.14 ) )
		return
	hole_wall( c, [ ( 0.5, 3.1, 0, 2.75 ) ], depth = 1.4 )
	C.paint( k( 'courtgreen', '#4f6a3a' ), 0.5, 3.1, 0, 1.1, - 1.3 )
	C.paint( k( 'courtlit', '#d9cdb4' ), 0.5, 3.1, 1.1, 2.75, - 1.38 )
	arch( c, 0.5, 3.1, 1.6, 2.75 )
	for i in range( 14 ):
		C.paint( g[ 'iron' ], 0.55 + i * 0.19, 0.57 + i * 0.19, 0, 2.0, - 0.1 )


# Las Vegas's (fronts-vegas.js).

def lv_tower( col, rng ):

	"""A resort's hotel tower: a sheer curtain of gold, bronze or silver mirror in thin frames, a band of the building's own
	colour at every floor. (The glass's colour is the building's: walls-names.js.)"""
	c = g[ 'render' ]
	glass = k( 'lvgold', '#7a6a4c', glass = 0.8, tint = 0.55 )
	bar = k( 'lvbar', '#d9cfb8', tint = 0.7 )
	if col in ( 'ground', 'entrance' ):
		hole_wall( c, [ ( 0.15, 3.45, 0, 2.9 ) ], depth = 0.5 )
		frame( 0.15, 3.45, 0, 2.9, g[ 'bronze' ], g[ 'shopglass' ], 0.3, 0.07, 4, ( 2.3, ) )
		C.paint( k( 'lvlight', '#ffd890' ), 0.15, 3.45, 2.82, 2.9, - 0.02 )
		if col == 'entrance':
			C.paint( bar, 0, W, 2.7, 2.95, 0.8 )
		return
	hole_wall( c, [ ( 0, W, 0.62, 2.9 ) ], depth = 0.08 )
	C.paint( glass, 0, W, 0.62, 2.9, - 0.05 )
	for i in range( 5 ):
		x = i * W / 4
		C.paint( bar, x - 0.028, x + 0.028, 0.62, 2.9, 0.02 )
	C.paint( bar, 0, W, 0.6, 0.67, 0.03 )
	C.paint( bar, 0, W, 2.86, 2.93, 0.03 )
	if col == 'upper2':
		C.paint( c, - 0.4, 0.4, 0, H, 0.12 )
		C.paint( c, W - 0.4, W + 0.4, 0, H, 0.12 )


def lv_casino( col, rng ):

	"""The long low halls the resorts stand on: smooth panels in sand and cream, a strip of light top and bottom, a lit
	colonnade at the sidewalk, no windows over it to speak of."""
	c = g[ 'render' ]
	lamp = k( 'lvlight', '#ffd890' )
	if col in ( 'ground', 'entrance' ):
		hole_wall( c, [ ( 0.3, 3.3, 0, 2.86 ) ], depth = 0.9 )
		frame( 0.3, 3.3, 0, 2.86, g[ 'bronze' ], g[ 'shopglass' ], 0.6, 0.07, 3 if col == 'ground' else 4, ( 2.2, ) )
		C.paint( lamp, 0.34, 3.26, 2.74, 2.84, - 0.06 )
		for x in ( 0.14, 3.46 ):
			C.paint( k( 'lvmarble', '#d9c4a0', pattern = 'render' ), x - 0.16, x + 0.16, 0, 2.95, 0.06 )
		C.paint( g[ 'aflat' ], 0, W, 2.95, 3.12, 0.12 )
		return
	hole_wall( c, [ ( 0.72, 1.08, 0, H ) ] if col == 'upper' else [], depth = 0.16 )
	for z in ( 0.0, 1.6 ):
		C.paint( g[ 'plinth' ], 0, W, z - 0.012, z + 0.012, 0.004 )
	for x in ( 0, 1.8, W ):
		C.paint( g[ 'plinth' ], x - 0.012, x + 0.012, 0, H, 0.004 )
	if col == 'upper':
		C.paint( g[ 'bronze' ], 0.72, 1.08, 0, H, - 0.12 )
		C.paint( lamp, 0.86, 0.94, 0, H, - 0.08 )


def lv_trim( col, rng ):

	"""Not a wall: what Las Vegas's street fronts are dressed with (fronts-vegas.js). An open casino mouth of mirrors and
	bulbs, a gift shop, a wedding chapel's door, a pawn shop, a motel room's door and window."""
	c, lamp, gold = g[ 'render' ], k( 'lvlight', '#ffd890' ), k( 'lvbrass', '#c99a4a' )
	if col == 'ground':
		hole_wall( c, [ ( 0, W, 0, 2.42 ) ], depth = 0.92 )
		C.paint( g[ 'dark' ], 0, W, 0, 2.42, - 0.9 )
		C.paint( g[ 'dark' ], 0, W, 2.42, H, 0.01 )
		C.paint( k( 'lvcarpet', '#8a2f3a' ), 0, W, 0, 0.5, - 0.8 )
		for i in range( 6 ):
			C.paint( k( [ 'lva', 'lvb', 'lvc' ][ i % 3 ], [ '#d9486a', '#4a8fe0', '#e8b23a' ][ i % 3 ] ), 0.1 + i * 0.6, 0.5 + i * 0.6, 0.7, 1.7, - 0.7 )
		for i in range( 24 ):
			for z in ( 2.5, 2.72, 2.94 ):
				C.paint( lamp, i * 0.15 + 0.03, i * 0.15 + 0.12, z, z + 0.09, 0.05, lambda u, v, i = i, z = z: np.hypot( u - i * 0.15 - 0.075, v - z - 0.045 ) < 0.04 )
		C.paint( gold, 0, W, 2.42, 2.47, 0.06 )
		C.paint( gold, 0, W, 3.05, 3.2, 0.1 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.1, 3.5, 0, 2.6 ) ] )
		frame( 0.1, 3.5, 0, 2.6, g[ 'steel' ], g[ 'shopglass' ], 0.2, 0.05, 3 )
		for i in range( 3 ):
			C.paint( k( [ 'lva', 'lvb', 'lvc' ][ i ], [ '#d9486a', '#4a8fe0', '#e8b23a' ][ i ] ), 0.3 + i * 1.12, 1.1 + i * 1.12, 0.3, 1.3, - 0.18 )
		C.paint( g[ 'aflat' ], 0, W, 2.62, 3.1, 0.1 )
		return
	if col == 'upper2':
		hole_wall( g[ 'white' ], [ ( 1.0, 2.6, 0, 2.6 ) ], depth = 0.4 )
		panelled( 1.0, 2.6, 0, 2.2, - 0.3, g[ 'white' ], 2, ( 0.5, 0.4 ), 0.4 )
		arch( g[ 'white' ], 1.0, 2.6, 1.9, 2.6 )
		for x in ( 0.6, 3.0 ):
			cyl( x, 0, 2.6, 0.02, 0.14, g[ 'white' ] )
		C.paint( g[ 'white' ], 0.3, 3.3, 2.6, 2.85, 0.2 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.2, 1.9, 0.8, 2.4 ), ( 2.2, 3.2, 0, 2.3 ) ] )
		frame( 0.2, 1.9, 0.8, 2.4, g[ 'dark' ], g[ 'shopglass' ], 0.14, 0.05, 2 )
		for i in range( 11 ):
			C.paint( g[ 'dark' ], 0.22 + i * 0.165, 0.24 + i * 0.165, 0.8, 2.4, 0.03 )
		C.paint( g[ 'adoor' ], 2.2, 3.2, 0, 2.3, - 0.1 )
		C.paint( g[ 'aflat' ], 0, W, 2.55, 3.05, 0.09 )
		return
	hole_wall( c, [ ( 0.25, 1.3, 0, 2.2 ), ( 1.7, 3.3, 0.8, 2.2 ) ] )
	C.paint( g[ 'adoor' ], 0.25, 1.3, 0, 2.2, - 0.08 )
	frame( 1.7, 3.3, 0.8, 2.2, g[ 'steel' ], g[ 'pane' ], 0.1, 0.05, 2 )
	ac( 2.1, 0.22 )


# India's (fronts-india.js builds their street fronts out).

def chajja( x0, x1, z, out = 0.5, kind = None ):

	"""The concrete slab over a window that keeps the sun and the rain off it."""
	block( x0, x1, z, z + 0.08, - out, 0, kind or g[ 'render' ], 'drip' )


def grille( x0, x1, z0, z1, out = 0.02, kind = None, step = 0.125, rings = False ):

	"""Painted iron bars over a window, as nearly every one has."""
	kind = kind or g[ 'aflat' ]
	n = max( 3, round( ( x1 - x0 ) / step ) )
	for i in range( n + 1 ):
		x = x0 + ( x1 - x0 ) * i / n
		C.paint( kind, x - 0.011, x + 0.011, z0, z1, out )
	for z in ( z0, z0 + ( z1 - z0 ) * 0.33, z0 + ( z1 - z0 ) * 0.67, z1 ):
		C.paint( kind, x0, x1, z - 0.015, z + 0.015, out + 0.01 )
	if rings:
		step = ( x1 - x0 ) / n
		for i in range( 0, n, 2 ):
			x, z = x0 + ( i + 1 ) * step, ( z0 + z1 ) / 2
			C.paint( kind, x - step, x + step, z - step, z + step, out + 0.01, lambda u, v, x = x, z = z: np.abs( np.hypot( u - x, v - z ) - step * 0.8 ) < 0.016 )


def pointed( kind, x0, x1, z0, z1, h = 0.0, cusps = 0 ):

	"""The wall over a pointed head, or one of scallops: a rectangle less what's open."""
	mid, r = ( x0 + x1 ) / 2, ( x1 - x0 ) / 2
	def shut( u, v ):
		t = np.clip( np.abs( u - mid ) / r, 0, 1 )
		head = np.sqrt( np.maximum( 1 - t ** 1.7, 0 ) ) * ( 1 - 0.12 * t ) + 0.04 * ( 1 - t )
		if cusps:
			head = head - 0.13 * np.abs( np.cos( np.arcsin( t ) * cusps ) ) + 0.02
		return ( v - z0 ) / ( z1 - z0 ) > head
	C.paint( kind, x0, x1, z0, z1, h, shut )


def india_flats( col, rng ):

	"""What most of an Indian city is: painted concrete, sliding windows behind iron bars, a slab over each against the
	monsoon, balconies closed in with more bars, washing on them."""
	c, band = g[ 'render' ], k( 'iband', '#e9e5dc', pattern = 'render', tint = 0.55 )
	if col == 'ground':
		shop( c, col, g[ 'aflat' ] )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.9, 2.7, 0, 2.5 ) ], depth = 0.5 )
		C.paint( g[ 'dark' ], 0.9, 2.7, 0, 2.5, - 0.45 )
		grille( 0.9, 2.7, 0.02, 2.48, - 0.12, g[ 'iron' ], 0.11 )
		chajja( 0.6, 3.0, 2.68, 0.7 )
		return
	if col in ( 'upper', 'top' ):
		hole_wall( c, [ ( 0.45, 2.15, 0.95, 2.3 ), ( 2.72, 3.22, 1.5, 2.3 ) ] )
		frame( 0.45, 2.15, 0.95, 2.3, g[ 'steel' ], g[ 'pane' ], 0.14, 0.045, 3 )
		C.paint( g[ 'pane' ], 2.72, 3.22, 1.5, 2.3, - 0.12 )
		for i in range( 6 ):
			C.paint( g[ 'whiteframe' ], 2.72, 3.22, 1.53 + i * 0.13, 1.6 + i * 0.13, - 0.06 )
		# (Its cage stands out a little, for plants and pans.)
		C.paint( c, 0.36, 2.24, 0.86, 0.95, 0.3 )
		grille( 0.4, 2.2, 0.95, 2.3, 0.26, None, 0.13, rings = col == 'upper' )
		chajja( 0.25, 2.4, 2.42 )
		chajja( 2.6, 3.34, 2.42, 0.4 )
		ac( 2.62, 0.52 )
		for x in ( 3.42, ):
			C.paint( g[ 'whiteframe' ], x, x + 0.09, 0, H, 0.1 )
	else:
		C.paint( g[ 'render' ], 0, W, 0, H, 0 )
		s = C.span( 0.2, 3.4, 0.2, 2.75 )
		C.h[ s ] = - 0.9
		C.paint( band, 0.2, 3.4, 0.2, 2.75, - 0.88 )
		frame( 0.6, 1.5, 0.2, 2.35, g[ 'aflat' ], g[ 'pane' ], 0.84, 0.07, 1, ( 1.2, ) )
		frame( 1.9, 3.0, 1.0, 2.35, g[ 'aflat' ], g[ 'pane' ], 0.84, 0.06, 2 )
		# Washing.
		for i, ( x, w, z, colour ) in enumerate( ( ( 0.35, 0.5, 1.35, '#c9463f' ), ( 0.95, 0.42, 1.5, '#f2efe6' ), ( 1.5, 0.62, 1.2, '#e0a83a' ), ( 2.25, 0.36, 1.55, '#3f77b0' ), ( 2.75, 0.5, 1.32, '#d8759a' ) ) ):
			C.paint( k( f'cloth{ i }', colour ), x, x + w, z, 2.35, lambda u, v: - 0.32 + 0.03 * np.sin( u * 26 ) )
		C.paint( c, 0, W, 0.1, 0.95, 0.04 )
		C.paint( band, 0, W, 0.9, 0.99, 0.09 )
		grille( 0.2, 3.4, 0.99, 2.75, 0.0, None, 0.15 )
	C.paint( band, 0, W, 2.92, 3.16, 0.07 )
	if col == 'top':
		C.paint( c, 0, W, 2.75, H, 0.09 )
		C.paint( band, 0, W, 3.08, H, 0.2 )


def bombay_stone( col, rng ):

	"""Bombay's Fort: grey-buff stone of the 1870s with pale trim, pointed arches in pairs, an arcade over the sidewalk."""
	c, trim = k( 'bstone', '#efe9dc', pattern = 'ashlar', tint = 1 ), k( 'btrim', '#e6d9bd', pattern = 'render', tint = 0.35 )
	red = k( 'bred', '#b4654a', pattern = 'render', tint = 0.2 )
	C.paint( c, 0, W, 0, H, 0 )
	if col in ( 'ground', 'entrance' ):
		s = C.span( 0.42, 3.18, 0, 2.75 )
		C.h[ s ] = - 1.6
		C.paint( g[ 'stonewhite' ], 0.42, 3.18, 0, 2.75, - 1.55 )
		frame( 0.75, 2.85, 0 if col == 'entrance' else 0.4, 2.3, g[ 'aflat' ], g[ 'shopglass' ], 1.5, 0.08, 2 if col == 'entrance' else 3, ( 1.75, ) )
		C.paint( c, 0.42, 3.18, 1.7, 2.8, 0, lambda u, v: np.zeros_like( u, bool ) )
		pointed( c, 0.42, 3.18, 1.55, 2.75 )
		pointed( trim, 0.26, 3.34, 1.5, 2.95, 0.05 )
		pointed( c, 0.12, 3.48, 1.45, 3.12, 0.0 )
		for x in ( 0.42, 3.18 ):
			cyl( x, 0.3, 1.45, 0, 0.13, trim )
			C.paint( trim, x - 0.2, x + 0.2, 1.42, 1.6, 0.2 )
			C.paint( trim, x - 0.18, x + 0.18, 0, 0.3, 0.18 )
		C.paint( trim, 0, W, 3.06, H, 0.14 )
		return
	for x0 in ( 0.5, 1.9 ):
		x1 = x0 + 1.2
		C.h[ C.span( x0, x1, 0.62, 2.6 ) ] = - 0.4
		frame( x0, x1, 0.62, 2.6, g[ 'aflat' ], g[ 'pane' ], 0.36, 0.07, 2, ( 1.75, ) )
		pointed( c, x0, x1, 1.85, 2.6 )
		pointed( red if col == 'upper2' else trim, x0 - 0.13, x1 + 0.13, 1.8, 2.76, 0.05 )
		pointed( c, x0 - 0.26, x1 + 0.26, 1.75, 2.93, 0.0 )
		C.paint( trim, x0 - 0.16, x1 + 0.16, 0.5, 0.62, 0.16 )
	for x in ( 0.42, 1.8, 3.18 ):
		cyl( x, 0.72, 1.72, - 0.04, 0.075, trim )
		C.paint( trim, x - 0.13, x + 0.13, 1.7, 1.84, 0.13 )
	if col == 'upper2':
		C.paint( trim, 0.3, 3.3, 0.18, 0.3, 0.7 )
		balusters( 0.3, 3.3, 0.3, 0.95, 0.62, trim )
		C.paint( trim, 0.3, 3.3, 0.95, 1.04, 0.68 )
	C.paint( trim, 0, W, 3.0, 3.14, 0.12 )
	C.paint( red, 0, W, 2.95, 3.0, 0.02 )
	if col == 'top':
		cornice( 2.86, H, 0.5, trim, 3, 0.4 )


def cp_white( col, rng ):

	"""Connaught Place: white plaster, a colonnade as deep as a room along the sidewalk, plain tall windows between
	columns over it."""
	c = k( 'cpwhite', '#f6f4ee', pattern = 'render', tint = 0.8 )
	C.paint( c, 0, W, 0, H, 0 )
	if col in ( 'ground', 'entrance' ):
		C.h[ C.span( 0.5, 3.1, 0, 2.9 ) ] = - 2.2
		C.paint( g[ 'stonewhite' ], 0.5, 3.1, 0, 2.9, - 2.15 )
		frame( 0.62, 2.98, 0, 2.2, g[ 'dark_trim' ], g[ 'shopglass' ], 2.05, 0.07, 3, ( 1.9, ) )
		C.paint( g[ 'aflat' ], 0.6, 3.0, 2.25, 2.7, - 1.95 )
		for x in ( 0.27, 3.33 ):
			cyl( x, 0.22, 2.72, - 0.05, 0.25, c )
			C.paint( c, x - 0.3, x + 0.3, 0, 0.22, 0.3 )
			C.paint( c, x - 0.31, x + 0.31, 2.72, 2.88, 0.32 )
		C.paint( c, 0, W, 2.88, H, 0.24 )
		return
	C.h[ C.span( 0.55, 3.05, 0.35, 2.7 ) ] = - 0.6
	C.paint( c, 0.55, 3.05, 0.35, 2.7, - 0.5 )
	for x0 in ( 0.75, 1.95 ):
		C.h[ C.span( x0, x0 + 0.9, 0.55 if col == 'upper2' else 0.9, 2.35 ) ] = - 0.7
	for x0 in ( 0.75, 1.95 ):
		frame( x0, x0 + 0.9, 0.55 if col == 'upper2' else 0.9, 2.35, g[ 'whiteframe' ], g[ 'pane' ], 0.62, 0.06, 2, ( 1.9, ) )
	for x in ( 0.27, 3.33 ):
		cyl( x, 0.3, 2.6, - 0.02, 0.2, c )
		C.paint( c, x - 0.26, x + 0.26, 2.6, 2.74, 0.26 )
		C.paint( c, x - 0.25, x + 0.25, 0.16, 0.3, 0.25 )
	if col == 'upper2':
		balusters( 0.55, 3.05, 0.3, 0.85, 0.05, c )
		C.paint( c, 0.5, 3.1, 0.85, 0.95, 0.1 )
	else:
		ac( 0.75, 0.36 )
	C.paint( c, 0, W, 2.76, 2.95, 0.22 )
	if col == 'top':
		cornice( 2.8, H, 0.5, c, 3 )


def haveli( col, rng ):

	"""Old Delhi's: thin brick and old plaster, scalloped arches with painted shutters, a stone balcony on carved brackets."""
	k( 'brass', '#b08a3c' )
	c, trim = k( 'hplaster', '#efe4d0', pattern = 'render', tint = 1 ), k( 'hstone', '#c98a6a', pattern = 'render', tint = 0.45 )
	if col == 'ground':
		shop( c, col, g[ 'aflat' ] )
		return
	C.paint( g[ 'tbrick' ] if col == 'upper2' else c, 0, W, 0, H, 0 )
	if col == 'entrance':
		C.h[ C.span( 0.75, 2.85, 0, 2.7 ) ] = - 0.45
		panelled( 0.75, 2.85, 0, 2.7, - 0.42, g[ 'adoor' ], 4, ( 0.35, 0.65 ) )
		pointed( c, 0.75, 2.85, 1.7, 2.7, 0.0, 5 )
		surround( 0.75, 2.85, 0, 2.8, trim, 0.2, 0.08, 0.1, 0 )
		return
	n = 3 if col == 'upper2' else 2
	wide = 0.82 if n == 3 else 0.98
	for i in range( n ):
		x0 = W * ( i + 0.5 ) / n - wide / 2
		x1 = x0 + wide
		C.h[ C.span( x0, x1, 0.4, 2.45 ) ] = - 0.3
		C.paint( g[ 'dark' ], x0, x1, 0.4, 2.45, - 0.28 )
		if ( i + ( col == 'top' ) ) % 2:
			frame( x0, x1, 0.4, 2.45, g[ 'aflat' ], g[ 'pane' ], 0.24, 0.07, 2, ( 1.2, 1.75 ) )
		else:
			for a in ( x0, ( x0 + x1 ) / 2 ):
				C.paint( g[ 'shutterframe' ], a, a + wide / 2 - 0.015, 0.4, 2.45, - 0.2 )
				C.paint( g[ 'shutter' ], a + 0.05, a + wide / 2 - 0.065, 0.48, 1.4, - 0.215 )
				C.paint( g[ 'shutter' ], a + 0.05, a + wide / 2 - 0.065, 1.48, 2.4, - 0.215 )
		pointed( trim, x0, x1, 1.85, 2.45, 0.02, 4 )
		C.paint( trim, x0 - 0.09, x0, 0.4, 2.5, 0.05 )
		C.paint( trim, x1, x1 + 0.09, 0.4, 2.5, 0.05 )
		C.paint( trim, x0 - 0.09, x1 + 0.09, 2.45, 2.56, 0.06 )
	if col == 'upper2':
		brackets( 0, W, 0.0, 0.26, 0.6, trim, 0.45, 0.1 )
		C.paint( trim, 0, W, 0.24, 0.36, 0.75 )
		# (A screen of cut stone along it.)
		C.paint( trim, 0, W, 0.36, 1.05, 0.68, lambda u, v: ( np.abs( ( u / 0.225 ) % 1 - 0.5 ) + np.abs( ( ( v - 0.36 ) / 0.23 ) % 1 - 0.5 ) > 0.33 ) )
		C.paint( trim, 0, W, 1.03, 1.12, 0.74 )
	chajja( 0, W, 2.72, 0.55, trim )
	if col == 'top':
		C.paint( c, 0, W, 2.95, H, 0.1 )
		C.paint( trim, 0, W, 3.1, H, 0.2 )


def india_trim( col, rng ):

	"""Not a wall: what India's street fronts are dressed with (fronts-india.js). A shop open to the street with its shelves full, a
	roller shutter pulled down, a cloth shop, a gate of folding iron, a wall of a closed balcony's bars."""
	c = g[ 'render' ]
	if col in ( 'ground', 'upper2' ):
		hole_wall( c, [ ( 0.1, 3.5, 0, 2.75 ) ], depth = 1.2 )
		C.paint( k( 'inshop', '#c9b68e' ), 0.1, 3.5, 0, 2.75, - 1.15 )
		if col == 'ground':
			hues = ( '#d23a2e', '#f0b323', '#2f6fb0', '#3f9a52', '#f2ede0', '#e2762b', '#8a3f8a', '#e7d23c' )
			for r in range( 6 ):
				z = 0.95 + r * 0.29
				C.paint( k( 'shelf', '#7a5a3a' ), 0.15, 3.45, z - 0.03, z, - 0.7 )
				x = 0.18
				while x < 3.35:
					w = 0.07 + rng.random() * 0.13
					hue = rng.randrange( len( hues ) )
					C.paint( k( f'pack{ hue }', hues[ hue ] ), x, min( 3.42, x + w * 0.92 ), z, z + 0.15 + rng.random() * 0.09, - 0.75 )
					x += w
			# Sacks and jars on its counter, strings of packets hung over it.
			C.paint( k( 'counter', '#8a6a48' ), 0.1, 2.5, 0, 0.88, - 0.15 )
			for i in range( 6 ):
				C.paint( k( f'pack{ ( i * 3 + 1 ) % 8 }', hues[ ( i * 3 + 1 ) % 8 ] ), 0.2 + i * 0.38, 0.48 + i * 0.38, 0.88, 1.16, - 0.2 )
			for i in range( 9 ):
				x = 0.22 + i * 0.4
				for j in range( 4 ):
					C.paint( k( f'pack{ ( i + j // 4 ) % 8 }', hues[ ( i + j // 4 ) % 8 ] ), x, x + 0.13, 2.68 - ( j + 1 ) * 0.17, 2.68 - j * 0.17 - 0.03, - 0.08 )
		else:
			hues = ( '#c2185b', '#f0b323', '#1f7a5a', '#6a2f9a', '#e2562b', '#2f6fb0', '#e8d9c0', '#a3161c', '#e57f9a', '#3fa0a0' )
			for r in range( 7 ):
				for i in range( 11 ):
					hue = rng.randrange( len( hues ) )
					C.paint( k( f'silk{ hue }', hues[ hue ] ), 0.16 + i * 0.3, 0.44 + i * 0.3, 0.72 + r * 0.29, 0.97 + r * 0.29, - 0.85 )
			C.paint( k( 'mattress', '#f2efe8' ), 0.1, 3.5, 0, 0.42, - 0.2 )
			for i in range( 7 ):
				hue = ( i * 3 ) % len( hues )
				C.paint( k( f'silk{ hue }', hues[ hue ] ), 0.2 + i * 0.47, 0.5 + i * 0.47, 1.0, 2.7, lambda u, v: - 0.12 + 0.03 * np.sin( u * 34 ) )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.15, 3.45, 0, 2.7 ) ], depth = 0.2 )
		for i in range( 26 ):
			C.paint( g[ 'aflat' ], 0.15, 3.45, i * 0.104, i * 0.104 + 0.096, lambda u, v, z = i * 0.104: - 0.12 + 0.025 * np.sin( ( v - z ) / 0.096 * 3.14 ) )
		C.paint( g[ 'steel' ], 0.15, 3.45, 0, 0.1, - 0.06 )
		for x in ( 0.5, 3.0 ):
			C.paint( g[ 'steel' ], x, x + 0.14, 0.1, 0.24, - 0.05 )
		C.paint( g[ 'steel' ], 0.1, 3.5, 2.7, 2.98, 0.2 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.5, 3.1, 0, 2.6 ) ], depth = 0.8 )
		C.paint( k( 'stairs', '#8f8676' ), 0.5, 3.1, 0, 2.6, - 0.78 )
		for i in range( 9 ):
			C.paint( k( 'step', '#b5ab98' ), 1.0, 2.6, i * 0.17, i * 0.17 + 0.12, - 0.76 )
		# (Folding bars that cross.)
		n = 13
		for i in range( n + 1 ):
			x = 0.5 + 2.6 * i / n
			C.paint( g[ 'aflat' ], x - 0.012, x + 0.012, 0, 2.6, - 0.05 )
		C.paint( g[ 'aflat' ], 0.5, 3.1, 0, 2.6, - 0.045, lambda u, v: ( np.abs( ( ( u - 0.5 ) / 0.2 + v / 0.4 ) % 1 - 0.5 ) > 0.462 ) | ( np.abs( ( ( u - 0.5 ) / 0.2 - v / 0.4 ) % 1 - 0.5 ) > 0.462 ) )
		chajja( 0.3, 3.3, 2.75, 0.6 )
		return
	C.paint( g[ 'dark' ], 0, W, 0, H, - 0.8 )
	C.paint( k( 'inshop', '#c9b68e' ), 0, W, 0.9, H, - 0.75 )
	for i, ( x, w, z ) in enumerate( ( ( 0.2, 0.5, 1.5 ), ( 0.8, 0.44, 1.3 ), ( 1.4, 0.6, 1.6 ), ( 2.2, 0.42, 1.4 ), ( 2.75, 0.55, 1.2 ) ) ):
		C.paint( k( f'silk{ i * 2 }', ( '#c2185b', '#1f7a5a', '#e2562b', '#e8d9c0', '#e57f9a' )[ i ] ), x, x + w, z, 2.75, lambda u, v: - 0.3 + 0.03 * np.sin( u * 26 ) )
	C.paint( c, 0, W, 0, 0.95, 0 )
	grille( 0.0, W, 0.95, 3.1, 0.02, None, 0.12 )
	C.paint( c, 0, W, 3.0, H, 0.03 )


# Rio's, Toronto's, Mexico City's and Buenos Aires's (fronts-americas.js builds their street fronts out).

def latin_flats( col, rng ):

	"""Flats from Copacabana to Palermo: a balcony right across each floor with a painted front, glass doors in its shade, aluminium
	windows and air conditioners in the bays between; the lobby behind a railing, shops beside it."""
	c, pale = k( 'tpaint', '#f6f5f1', pattern = 'render', tint = 1 ), k( 'lslab', '#ece7dc', pattern = 'render' )
	pane = k( 'baypane', '#46626c', glass = 1 )
	if col == 'ground':
		hole_wall( c, [ ( 0.25, 3.35, 0, 2.55 ) ], depth = 0.35 )
		frame( 0.25, 3.35, 0, 2.55, g[ 'steel' ], g[ 'shopglass' ], 0.3, 0.06, 3, ( 2.05, ) )
		C.paint( pale, 0, W, 2.86, 3.06, 0.12 )
		return
	if col == 'entrance':
		# (Granite round a pair of glass doors, bars before them.)
		C.paint( k( 'lgranite', '#6d625b', pattern = 'tiles' ), 0, W, 0, 2.9, 0 )
		C.paint( g[ 'dark' ], 0.4, 3.2, 0, 2.5, 0.001, lambda u, v: u < 0 )
		s = C.span( 0.4, 3.2, 0, 2.5 )
		C.h[ s ] = - 0.6
		frame( 0.4, 3.2, 0, 2.5, g[ 'bronze' ], g[ 'shopglass' ], 0.5, 0.07, 4, ( 2.1, ) )
		for i in range( 22 ):
			C.paint( g[ 'iron' ], 0.44 + i * 0.127, 0.465 + i * 0.127, 0, 2.5, 0.0 )
		for z in ( 0.12, 1.2, 2.42 ):
			C.paint( g[ 'iron' ], 0.4, 3.2, z, z + 0.05, 0.01 )
		C.paint( pale, 0, W, 2.86, 3.06, 0.12 )
		return
	if col == 'upper2':
		hole_wall( c, [ ( 0.45, 2.05, 0.95, 2.45 ), ( 2.65, 3.15, 1.6, 2.45 ) ] )
		frame( 0.45, 2.05, 0.95, 2.45, g[ 'steel' ], g[ 'pane' ], 0.14, 0.05, 2 )
		frame( 2.65, 3.15, 1.6, 2.45, g[ 'steel' ], g[ 'pane' ], 0.14, 0.04, 1 )
		block( 0.38, 2.12, 0.88, 0.95, - 0.08, 0, pale, 'drip' )
		# (A roller blind half down.)
		for i in range( 6 ):
			C.paint( g[ 'whiteframe' ], 0.45, 2.05, 1.98 + i * 0.08, 2.04 + i * 0.08, - 0.06 )
		ac( 2.5, 0.72 )
	else:
		C.paint( k( 'lshade', '#d8d2c6', pattern = 'render', tint = 0.6 ), 0, W, 0, H, - 1.1 )
		C.paint( pane, 0.2, 3.4, 0.12, 2.5, - 1.08 )
		for x in ( 0.2, 1.0, 1.8, 2.6, 3.34 ):
			C.paint( g[ 'whiteframe' ], x, x + 0.06, 0.12, 2.5, - 1.02 )
		C.paint( g[ 'whiteframe' ], 0.2, 3.4, 2.44, 2.52, - 1.02 )
		for x, w, colour in ( ( 0.4, 0.5, '#4d7a3c' ), ( 2.7, 0.42, '#5d8a45' ) ):
			C.paint( k( f'pot{ colour }', colour, pattern = 'grain' ), x, x + w, 0.95, 1.55, lambda u, v, x = x, w = w: - 0.4 + 0.1 * np.sin( u * 40 ) * np.cos( v * 31 ), lambda u, v, x = x, w = w: ( ( u - x - w / 2 ) / w * 2 ) ** 2 + ( ( v - 1.1 ) / 0.45 ) ** 2 < 1 )
		C.paint( c, 0, W, 0.08, 1.02, 0 )
		C.paint( pale, 0, W, 1.02, 1.09, 0.04 )
	C.paint( pale, 0, W, 2.86, 3.08, 0.05 )
	if col == 'top':
		C.paint( c, 0, W, 2.8, H, 0.05 )
		C.paint( pale, 0, W, 3.08, H, 0.14 )


def casona( col, rng ):

	"""The old houses of the Spanish and Portuguese cities: painted plaster over a stone foot, tall windows and doors in cut stone,
	iron balconies, a heavy ledge under the parapet."""
	skin, stone, wash = g[ 'render' ], k( 'cantera', '#cdbfae', pattern = 'render' ), k( 'dado', '#8d7f74', pattern = 'render', tint = 0.55 )
	leaf = lambda x0, x1, z0, z1, y: [ C.paint( g[ 'adoor' ], a, b, z0, z1, y ) or [ C.paint( g[ 'adoor' ], a + 0.06, b - 0.06, c, d, y - 0.03 ) for c, d in ( ( z0 + 0.08, z0 + 0.62 ), ) ] for a, b in ( ( x0, ( x0 + x1 ) / 2 - 0.01 ), ( ( x0 + x1 ) / 2 + 0.01, x1 ) ) ]
	if col == 'ground':
		hole_wall( skin, [ ( 1.1, 2.5, 0.55, 2.6 ) ], depth = 0.3 )
		frame( 1.1, 2.5, 0.55, 2.6, g[ 'aflat' ], g[ 'pane' ], 0.24, 0.07, 2, ( 1.4, 2.1 ) )
		surround( 1.1, 2.5, 0.55, 2.6, stone, 0.2, 0.05, 0.12, 0.1 )
		C.paint( wash, 0, 0.9, 0, 0.95, 0.03 )
		C.paint( wash, 2.7, W, 0, 0.95, 0.03 )
		C.paint( wash, 0, W, 0, 0.45, 0.03 )
		rail( 1.05, 2.55, 0.5, 2.62, 0.16, 0.125, fancy = True )
		C.paint( stone, 0, W, 3.0, 3.16, 0.09 )
		return
	if col == 'entrance':
		hole_wall( skin, [ ( 0.85, 2.75, 0, 2.85 ) ], depth = 0.4 )
		C.paint( g[ 'wood' ], 0.85, 2.75, 0, 2.85, - 0.3 )
		for a in ( 0.85, 1.81 ):
			for j in range( 4 ):
				C.paint( g[ 'timber' ], a + 0.09, a + 0.85, 0.12 + j * 0.62, 0.62 + j * 0.62, - 0.25 )
				for i in range( 4 ):
					C.paint( g[ 'bronze' ], a + 0.13 + i * 0.21, a + 0.17 + i * 0.21, 0.64 + j * 0.62, 0.68 + j * 0.62, - 0.23 )
		arch( skin, 0.85, 2.75, 2.3, 2.85, 0.0 )
		for a, b in ( ( 0.6, 0.85 ), ( 2.75, 3.0 ) ):
			C.paint( stone, a, b, 0, 2.3, 0.07 )
			C.paint( stone, a - 0.05, b + 0.05, 2.22, 2.36, 0.12 )
			C.paint( stone, a - 0.05, b + 0.05, 0, 0.3, 0.1 )
		C.paint( stone, 0.6, 3.0, 2.3, 3.08, 0.07, lambda u, v: ( np.hypot( ( u - 1.8 ) / 1.2, ( v - 2.3 ) / 0.78 ) < 1 ) & ( np.hypot( ( u - 1.8 ) / 0.95, ( v - 2.3 ) / 0.55 ) > 1 ) )
		C.paint( stone, 1.68, 1.92, 2.8, 3.12, 0.13 )
		C.paint( wash, 0, 0.6, 0, 0.95, 0.03 )
		C.paint( wash, 3.0, W, 0, 0.95, 0.03 )
		return
	low = 0.1 if col in ( 'upper', 'noble' ) else 0.8
	if col == 'upper2':
		hole_wall( skin, [ ( 1.15, 2.45, 0.1, 2.45 ) ], depth = 0.2 )
		C.paint( g[ 'shutterframe' ], 1.15, 2.45, 0.1, 2.45, - 0.1 )
		for a in ( 1.15, 1.8 ):
			for c, d in ( ( 0.2, 0.85 ), ( 0.95, 1.7 ), ( 1.8, 2.36 ) ):
				C.paint( g[ 'shutter' ], a + 0.07, a + 0.58, c, d, - 0.09 )
		surround( 1.15, 2.45, 0.1, 2.45, stone, 0.18, 0.05, 0.16, 0 )
	else:
		hole_wall( skin, [ ( 1.15, 2.45, low, 2.45 ) ], depth = 0.26 )
		frame( 1.15, 2.45, low, 2.45, g[ 'aflat' ], g[ 'pane' ], 0.2, 0.07, 2, ( 0.75, 1.95 ) )
		if low < 0.5:
			leaf( 1.15, 2.45, low, 0.78, - 0.14 )
		surround( 1.15, 2.45, low, 2.45, stone, 0.18, 0.05, 0.16, 0.08 if low > 0.5 else 0 )
	if low < 0.5 or col == 'upper2':
		C.paint( stone, 0.8, 2.8, - 0.04, 0.1, 0.38 )
		rail( 0.84, 2.76, 0.1, 1.05, 0.36, 0.1, fancy = True )
	if col == 'top':
		C.paint( stone, 0, W, 2.74, 2.82, 0.08 )
		cornice( 2.86, 3.2, 0.4, stone, 4, 0.36 )


def bay_gable( col, rng ):

	"""Toronto's own terraces, 1870 to 1900: red brick picked out in yellow, tall narrow sashes under arched heads, a bay window two
	floors high under a steep gable, a porch over the door beside it."""
	sf_kinds()
	b, buff, trim = g[ 'tbrick' ], k( 'buffbrick', '#dcc48e', pattern = 'brick' ), g[ 'trim' ]
	def head( x0, x1, z ):
		mid = ( x0 + x1 ) / 2
		r, h = ( x1 - x0 ) / 2 + 0.16, 0.34
		C.paint( buff, x0 - 0.16, x1 + 0.16, z - 0.02, z + h, 0.035, lambda u, v: ( v - z ) < h - ( ( u - mid ) / r ) ** 2 * 0.16 )
		C.paint( buff, mid - 0.07, mid + 0.07, z, z + h + 0.05, 0.06 )
	def window( x0, x1, z0, z1 ):
		sash( x0, x1, z0, z1, trim, 0.14, 0.055 )
		head( x0, x1, z1 )
		C.paint( g[ 'stone_trim' ], x0 - 0.1, x1 + 0.1, z0 - 0.12, z0, 0.07 )
	if col == 'ground':
		hole_wall( b, [ ( 0.55, 1.45, 0.85, 2.6 ), ( 2.15, 3.05, 0.85, 2.6 ) ] )
		window( 0.55, 1.45, 0.85, 2.6 ), window( 2.15, 3.05, 0.85, 2.6 )
		C.paint( g[ 'plinth' ], 0, W, 0, 0.5, 0.05 )
		C.paint( buff, 0, W, 0.56, 0.68, 0.012 )
		return
	if col == 'entrance':
		hole_wall( b, [ ( 1.15, 2.45, 0.35, 2.85 ) ], depth = 0.5 )
		C.paint( trim, 1.15, 2.45, 0.35, 2.85, - 0.3 )
		panelled( 1.3, 2.3, 0.35, 2.3, - 0.24, g[ 'adoor' ], 1, ( 0.42, ), 1.0 )
		C.paint( g[ 'pane' ], 1.3, 2.3, 2.38, 2.76, - 0.23 )
		head( 1.15, 2.45, 2.85 )
		C.paint( g[ 'plinth' ], 0, W, 0, 0.35, 0.05 )
		return
	if col == 'upper2':
		C.paint( b, 0, W, 0, H, 0 )
		C.paint( buff, 0, W, 0.72, 0.86, 0.012 )
		return
	if col == 'upper':
		hole_wall( b, [ ( 0.6, 1.4, 0.75, 2.5 ), ( 2.2, 3.0, 0.75, 2.5 ) ] )
		window( 0.6, 1.4, 0.75, 2.5 ), window( 2.2, 3.0, 0.75, 2.5 )
		C.paint( buff, 0, W, 0.1, 0.24, 0.014 )
		return
	# The bay opened out flat: a narrow sash on each slanting side and a pair between.
	holes = [ ( 0.2, 0.7 ), ( 1.12, 1.7 ), ( 1.9, 2.48 ), ( 2.9, 3.4 ) ]
	hole_wall( b, [ ( x0, x1, 0.8, 2.5 ) for x0, x1 in holes ] )
	for x0, x1 in holes:
		window( x0, x1, 0.8, 2.5 )
	for x in ( 0, 0.9, 2.7, W ):
		C.paint( buff, x - 0.06, x + 0.06, 0, H, 0.012 )
	C.paint( buff, 0, W, 0.18, 0.32, 0.014 )
	C.paint( trim, 0, W, 3.02, H, 0.05 )


def conventillo( col, rng ):

	"""La Boca's tenements: sheets of corrugated iron painted with what was left over from the ships, plank shutters, iron balconies."""
	def ribs( kind, x0, x1, z0, z1, y = 0.0 ):
		C.paint( kind, x0, x1, z0, z1, lambda u, v: y + 0.028 * np.sin( u * 2 * np.pi / 0.12 ) )
	skin = k( 'csheet', '#f2f0ec', tint = 1 )
	ribs( skin, 0, W, 0, H )
	for z in ( 0.02, 1.62 ):
		C.paint( k( 'cseam', '#c9c5bd', tint = 0.9 ), 0, W, z, z + 0.03, 0.036 )
	def opening( x0, x1, z0, z1, door = False ):
		C.paint( g[ 'dark' ], x0, x1, z0, z1, 0.04 )
		s = C.span( x0, x1, z0, z1 )
		C.h[ s ] = - 0.18
		if door or col == 'upper2':
			C.paint( g[ 'aflat' ], x0, x1, z0, z1, - 0.08 )
			n = round( ( x1 - x0 ) / 0.13 )
			for i in range( n + 1 ):
				x = x0 + ( x1 - x0 ) * i / n
				C.paint( g[ 'dark' ], x - 0.006, x + 0.006, z0, z1, - 0.079 )
		else:
			frame( x0, x1, z0, z1, g[ 'whiteframe' ], g[ 'pane' ], 0.12, 0.06, 2, ( z0 + ( z1 - z0 ) * 0.62, ) )
			for a, b in ( ( x0 - 0.42, x0 - 0.05 ), ( x1 + 0.05, x1 + 0.42 ) ):
				C.paint( g[ 'aflat' ], a, b, z0, z1, 0.09 )
				for i in range( 1, 9 ):
					C.paint( g[ 'dark' ], a + 0.04, b - 0.04, z0 + ( z1 - z0 ) * i / 9, z0 + ( z1 - z0 ) * i / 9 + 0.02, 0.092 )
		for a, b, c, d in ( ( x0 - 0.05, x0 + 0.03, z0, z1 + 0.08 ), ( x1 - 0.03, x1 + 0.05, z0, z1 + 0.08 ), ( x0 - 0.05, x1 + 0.05, z1, z1 + 0.09 ) ):
			C.paint( g[ 'aflat' ], a, b, c, d, 0.1 )
	if col == 'entrance':
		opening( 1.2, 2.4, 0, 2.5, True )
	elif col == 'ground':
		opening( 1.1, 2.5, 0.7, 2.4 )
		C.paint( g[ 'plinth' ], 0, W, 0, 0.4, 0.06 )
	else:
		opening( 1.25, 2.35, 0.1, 2.35 )
	C.paint( g[ 'aflat' ], 0, W, 3.06, H, 0.08 )


def americas_trim( col, rng ):

	"""Not a wall: what those cities' street fronts are dressed with (fronts-americas.js). A shop full of goods, one behind its
	rolled shutter, a café with its doors folded back, a Toronto shop window, the brick and boards of a gable."""
	c, dark = g[ 'render' ], g[ 'dark_trim' ]
	if col == 'ground':
		hole_wall( c, [ ( 0.15, 3.45, 0, 2.7 ) ], depth = 0.9 )
		C.paint( k( 'shopback', '#6b6257' ), 0.15, 3.45, 0, 2.7, - 0.88 )
		tones = [ '#c9463f', '#e0a83a', '#3f77b0', '#5d9a4a', '#efe8d8', '#d8759a', '#e07a2c' ]
		for j in range( 4 ):
			C.paint( g[ 'whiteframe' ], 0.2, 3.4, 0.62 + j * 0.5, 0.65 + j * 0.5, - 0.6 )
			x = 0.24
			while x < 3.3:
				w = 0.09 + rng.random() * 0.16
				C.paint( k( f'good{ int( rng.random() * 7 ) }', tones[ 0 ] ) if False else ( lambda i: k( f'good{ i }', tones[ i ] ) )( int( rng.random() * 7 ) ), x, min( 3.36, x + w ), 0.65 + j * 0.5, 0.65 + j * 0.5 + 0.18 + rng.random() * 0.2, - 0.55 )
				x += w + 0.03
		for i in range( 5 ):
			i0 = int( rng.random() * 7 )
			C.paint( k( f'good{ i0 }', tones[ i0 ] ), 0.25 + i * 0.64, 0.8 + i * 0.64, 0.05, 0.5, lambda u, v: - 0.15 + 0.04 * np.sin( u * 45 ) * np.sin( v * 45 ) )
		for i in range( 4 ):
			C.paint( g[ 'steel' ], 0.15, 3.45, 2.5 + i * 0.055, 2.54 + i * 0.055, - 0.02 )
		C.paint( g[ 'steel' ], 0.1, 0.18, 0, 2.75, 0.03 )
		C.paint( g[ 'steel' ], 3.42, 3.5, 0, 2.75, 0.03 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.2, 3.4, 0, 2.75 ) ], depth = 0.3 )
		for i in range( 26 ):
			C.paint( g[ 'aflat' ], 0.2, 3.4, i * 0.106, i * 0.106 + 0.098, lambda u, v, z = i * 0.106: - 0.14 + 0.026 * np.sin( ( v - z ) / 0.098 * 3.14 ) )
		# (A band of paint across it, some bright scrawl.)
		for i, colour in enumerate( ( '#2f8fb0', '#e8b23a', '#d9527a' ) ):
			C.paint( k( f'tag{ i }', colour ), 0.35, 3.25, 0.4, 1.9, - 0.105, lambda u, v, i = i: np.abs( v - 1.15 - 0.28 * np.sin( u * 5.2 + i * 0.5 ) - 0.12 * np.sin( u * 13 + i ) + ( i - 1 ) * 0.17 ) < 0.075 )
		C.paint( g[ 'steel' ], 0.12, 0.22, 0, 2.8, 0.03 )
		C.paint( g[ 'steel' ], 3.38, 3.48, 0, 2.8, 0.03 )
		return
	if col == 'upper2':
		hole_wall( c, [ ( 0.18, 3.42, 0, 2.75 ) ], depth = 0.7 )
		C.paint( k( 'cafewarm', '#7a5330' ), 0.18, 3.42, 0, 2.75, - 0.68 )
		for x in ( 0.6, 1.5, 2.4 ):
			C.paint( k( 'lamplit', '#ffdf9e' ), x, x + 0.22, 1.9, 2.1, - 0.4 )
		C.paint( g[ 'timber' ], 0.5, 3.1, 0, 1.05, - 0.5 )
		C.paint( g[ 'steel' ], 0.45, 3.15, 1.05, 1.12, - 0.42 )
		for i in range( 13 ):
			C.paint( k( f'bottle{ i % 4 }', ( '#3a6a48', '#a8642c', '#d8d2b8', '#7a2a2a' )[ i % 4 ] ), 0.6 + i * 0.19, 0.69 + i * 0.19, 1.32, 1.62, - 0.62 )
		for a, b in ( ( 0.18, 0.62 ), ( 2.98, 3.42 ) ):
			frame( a, b, 0, 2.3, g[ 'adoor' ], g[ 'shopglass' ], 0.04, 0.07, 1, ( 0.7, 1.5 ) )
		C.paint( g[ 'adoor' ], 0.18, 3.42, 2.3, 2.38, 0.02 )
		frame( 0.18, 3.42, 2.38, 2.75, g[ 'adoor' ], g[ 'shopglass' ], 0.1, 0.05, 6 )
		return
	if col == 'entrance':
		hole_wall( g[ 'tbrick' ], [ ( 0.1, 3.5, 0, 3.0 ) ], depth = 0.3 )
		C.paint( g[ 'aflat' ], 0.1, 3.5, 0, 3.0, - 0.08 )
		C.paint( g[ 'shopglass' ], 0.3, 2.2, 0.6, 2.35, - 0.075 )
		C.paint( g[ 'shopglass' ], 2.45, 3.25, 0.35, 2.35, - 0.074 )
		C.paint( g[ 'aflat' ], 2.38, 2.45, 0, 2.4, - 0.02 )
		C.paint( g[ 'aflat' ], 2.45, 3.25, 0, 0.35, - 0.06 )
		for x in ( 0.3, 0.93, 1.56, 2.14 ):
			C.paint( g[ 'aflat' ], x, x + 0.06, 0.6, 2.35, - 0.05 )
		for a in ( 0.36, 1.26 ):
			C.paint( g[ 'aflat' ], a, a + 0.8, 0.12, 0.5, - 0.05 )
		C.paint( g[ 'white' ], 0.1, 3.5, 2.4, 2.92, - 0.02 )
		C.paint( g[ 'aflat' ], 0.02, 3.58, 2.92, 3.08, 0.14 )
		return
	# The gable: brick, a window, and over them the carved boards (its picture runs from the eave up).
	b, trim = g[ 'tbrick' ], g[ 'trim' ]
	hole_wall( b, [ ( 1.45, 2.15, 0.35, 1.65 ) ] )
	sash( 1.45, 2.15, 0.35, 1.65, trim, 0.14, 0.055 )
	C.paint( k( 'buffbrick', '#dcc48e', pattern = 'brick' ), 1.3, 2.3, 1.65, 1.95, 0.035, lambda u, v: ( v - 1.65 ) < 0.3 - ( ( u - 1.8 ) / 0.5 ) ** 2 * 0.14 )
	C.paint( g[ 'stone_trim' ], 1.35, 2.25, 0.23, 0.35, 0.07 )
	C.paint( k( 'buffbrick', '#dcc48e', pattern = 'brick' ), 0, W, 0.02, 0.16, 0.014 )
	C.paint( g[ 'aflat' ], 1.0, 2.6, 2.3, 2.38, 0.08 )


# Hong Kong's, Singapore's, Seoul's and Dubai's (fronts-asia.js builds their street fronts out).

def hk_flats( col, rng ):

	"""Hong Kong's old blocks of flats: small mosaic tiles gone grey, steel windows with an iron cage over some, an air
	conditioner on a bracket under nearly every one, pipes down the wall between."""
	c, steel = g[ 'ttiles' ], g[ 'steel' ]
	if col == 'ground':
		hole_wall( c, [ ( 0.15, 3.45, 0, 2.6 ) ], depth = 0.3 )
		frame( 0.15, 3.45, 0, 2.6, steel, g[ 'shopglass' ], 0.2, 0.05, 3, ( 2.1, ) )
		C.paint( g[ 'aflat' ], 0.05, 3.55, 2.6, 3.12, 0.16 )
		C.paint( g[ 'white' ], 0.6, 3.0, 2.72, 3.0, 0.17 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.9, 2.5, 0, 2.5 ) ], depth = 0.5 )
		C.paint( g[ 'dark' ], 0.9, 2.5, 0, 2.5, - 0.45 )
		grille( 0.9, 2.5, 0.02, 2.48, - 0.1, steel, 0.12 )
		C.paint( steel, 2.75, 3.2, 0.7, 1.9, 0.08 )
		for i in range( 5 ):
			C.paint( g[ 'dark' ], 2.8, 3.15, 0.78 + i * 0.22, 0.8 + i * 0.22, 0.09 )
		return
	for x in ( 0.08, 3.44 ):
		cyl( x, 0, H, 0.06, 0.05, g[ 'pipe' ] if 'pipe' in g else g[ 'acwhite' ] )
	first, second = ( 0.4, 1.62, 0.95, 2.35 ), ( 2.0, 3.16, 0.95, 2.35 )
	hole_wall( c, [ first, second ] )
	frame( *first, steel, g[ 'pane' ], 0.1, 0.045, 3, ( 1.95, ) )
	frame( *second, steel, g[ 'pane' ], 0.1, 0.045, 3, ( 1.95, ) )
	for x0, x1, z0, z1 in ( first, second ):
		C.paint( c, x0 - 0.1, x1 + 0.1, z1 + 0.06, z1 + 0.16, 0.32 )
	if col != 'upper2':
		# (Its cage, with what won't fit indoors in it.)
		C.paint( steel, 1.94, 3.22, 0.85, 0.92, 0.4 )
		for i, hex in enumerate( ( '#7a9a6a', '#c9c2b0', '#a8543a', '#6f8fa8' ) ):
			C.paint( k( f'hkpot{ i }', hex ), 2.02 + i * 0.29, 2.24 + i * 0.29, 0.92, 1.12 + 0.07 * ( i % 3 ), 0.25 )
		grille( 1.96, 3.2, 0.92, 2.36, 0.38, steel, 0.11 )
		ac( 0.62, 0.34 )
	else:
		ac( 0.62, 0.34 )
		ac( 2.2, 0.34 )
		C.paint( g[ 'white' ], 0.45, 1.0, 1.0, 2.3, - 0.085 )
	if col == 'top':
		C.paint( c, 0, W, 2.8, H, 0.1 )


def hk_estate( col, rng ):

	"""The housing estates' and private towers' walls: thirty to sixty floors of the same small windows in pastel tiles, a
	recess up the middle of the flats with the pipes, washing and air conditioners in it."""
	c, steel = k( 'hkpaint', '#f2efe8', pattern = 'tiles', tint = 1 ), g[ 'whiteframe' ]
	if col in ( 'ground', 'entrance' ):
		C.paint( c, 0, W, 0, H, 0 )
		s = C.span( 0.1, 3.5, 0, 2.8 )
		C.h[ s ] = - 0.9
		C.paint( g[ 'dark' ] if col == 'ground' else g[ 'stonewhite' ], 0.1, 3.5, 0, 2.8, - 0.85 )
		if col == 'entrance':
			frame( 0.5, 3.1, 0, 2.4, g[ 'steel' ], g[ 'shopglass' ], 0.8, 0.06, 4 )
		else:
			for i in range( 5 ):
				C.paint( g[ 'aflat' ], 0.1, 3.5, 0.2 + i * 0.5, 0.42 + i * 0.5, - 0.5 )
		return
	hole_wall( c, [ ( 0.28, 1.3, 1.0, 2.35 ), ( 2.42, 3.32, 1.0, 2.35 ) ] )
	frame( 0.28, 1.3, 1.0, 2.35, steel, g[ 'pane' ], 0.1, 0.045, 2 )
	frame( 2.42, 3.32, 1.0, 2.35, steel, g[ 'pane' ], 0.1, 0.045, 2 )
	s = C.span( 1.52, 2.2, 0, H )
	C.h[ s ] = - 1.0
	C.paint( c, 1.52, 2.2, 0, H, - 0.95 )
	C.paint( g[ 'pane' ], 1.62, 2.1, 1.3, 2.2, - 0.93 )
	C.paint( g[ 'acwhite' ], 1.58, 2.14, 0.22, 0.7, - 0.35 )
	C.paint( g[ 'dark' ], 1.66, 2.0, 0.28, 0.64, - 0.34 )
	cyl( 2.16, 0, H, - 0.7, 0.04, g[ 'acwhite' ] )
	if col == 'upper2':
		for i, hex in enumerate( ( '#c94f4a', '#efeee8', '#4d7fb0' ) ):
			C.paint( k( f'hkwash{ i }', hex ), 1.55 + i * 0.21, 1.73 + i * 0.21, 1.0, 1.7, - 0.2 )
	C.paint( g[ 'white' ], 0, 1.52, 2.96, 3.06, 0.03 )
	C.paint( g[ 'white' ], 2.2, W, 2.96, 3.06, 0.03 )


def sg_shophouse( col, rng ):

	"""Singapore's painted shophouses, from Chinatown to Katong: three tall windows with louvred shutters side by side, half
	round lights over them, plaster garlands and pilasters, a band of patterned tiles under."""
	c, white = g[ 'render' ], k( 'sgtrim', '#f7f3ea', pattern = 'render', tint = 0.12 )
	if col in ( 'ground', 'entrance' ):
		# (In the shade of the five-foot way.)
		hole_wall( c, [ ( 0.3, 1.0, 0.9, 2.3 ), ( 1.3, 2.3, 0, 2.45 ), ( 2.6, 3.3, 0.9, 2.3 ) ] )
		for x0, x1 in ( ( 0.3, 1.0 ), ( 2.6, 3.3 ) ):
			C.paint( g[ 'pane' ], x0, x1, 0.9, 2.3, - 0.15 )
			grille( x0, x1, 0.9, 2.3, - 0.04, g[ 'aflat' ], 0.11 )
		if col == 'ground':
			frame( 1.3, 2.3, 0, 2.45, g[ 'aflat' ], g[ 'shopglass' ], 0.12, 0.09, 2, ( 0.8, ) )
		else:
			frame( 1.3, 2.3, 0, 2.45, g[ 'aflat' ], g[ 'panedark' ], 0.12, 0.11, 2, ( 0.9, 1.7 ) )
		for i in range( 12 ):
			for j in range( 3 ):
				C.paint( g[ 'aflat' ] if ( i + j ) % 2 else white, i * 0.3, i * 0.3 + 0.285, 0.05 + j * 0.27, 0.305 + j * 0.27, 0.02, lambda u, v: ( u < 1.2 ) | ( u > 2.4 ) )
		C.paint( white, 0.2, 3.4, 2.6, 2.72, 0.08 )
		return
	z0, z1 = 0.5, 2.2
	holes = [ ( 0.36, 1.06 ), ( 1.45, 2.15 ), ( 2.54, 3.24 ) ]
	hole_wall( c, [ ( a, b, z0, 2.55 ) for a, b in holes ] )
	for a, b in holes:
		mid, r = ( a + b ) / 2, ( b - a ) / 2
		C.paint( g[ 'panedark' ], a, b, z0, 2.55, - 0.16 )
		arch( c, a, b, z1, 2.55 )
		# Shutters: slats in two halves, one leaf open on some.
		for s, ( p, q ) in enumerate( ( ( a, mid - 0.01 ), ( mid + 0.01, b ) ) ):
			C.paint( g[ 'aflat' ], p, q, z0, z1, - 0.03 )
			for i in range( 15 ):
				C.paint( g[ 'aflat' ], p + 0.05, q - 0.05, z0 + 0.08 + i * 0.107, z0 + 0.15 + i * 0.107, 0.0 )
		C.paint( white, a - 0.04, b + 0.04, z1, z1 + 0.05, 0.03 )
		C.paint( white, a - 0.12, b + 0.12, z0, 2.72, 0.05, lambda u, v, mid = mid, r = r: ( np.abs( u - mid ) > np.where( v < z1, r, r * np.sqrt( np.clip( 1 - ( np.maximum( v - z1, 0 ) / 0.35 ) ** 2, 0, 1 ) ) ) + 0.02 ) & ( np.abs( u - mid ) < np.where( v < z1, r + 0.09, ( r + 0.1 ) * np.sqrt( np.clip( 1 - ( np.maximum( v - z1, 0 ) / 0.46 ) ** 2, 0, 1 ) ) ) ) )
	for x in ( 0.0, 1.255, 2.345, W ):
		C.paint( white, x - 0.1, x + 0.1, 0.42, 2.78, 0.08 )
		C.paint( white, x - 0.14, x + 0.14, 2.6, 2.78, 0.13 )
	C.paint( white, 0, W, 2.8, 2.9, 0.16 )
	C.paint( white, 0, W, 0.36, 0.44, 0.12 )
	if col == 'upper2':
		for i in range( 12 ):
			C.paint( g[ 'aflat' ], i * 0.3 + 0.02, i * 0.3 + 0.28, 0.07, 0.33, 0.03, lambda u, v, m = i * 0.3 + 0.15: np.abs( u - m ) + np.abs( v - 0.2 ) < 0.13 )
	else:
		for x in ( 0.71, 1.8, 2.89 ):
			C.paint( white, x - 0.36, x + 0.36, 0.06, 0.32, 0.05, lambda u, v, x = x: np.abs( v - 0.26 + 0.14 * np.cos( ( u - x ) / 0.36 * 1.57 ) ) < 0.035 )
	if col == 'top':
		C.paint( white, 0, W, 2.95, H, 0.28 )


def sg_hdb( col, rng ):

	"""The blocks most of Singapore lives in: long white slabs ten to forty floors high, a corridor or a row of windows to a
	floor between bands of bright paint, the ground floor open right through on pillars."""
	c, band = k( 'hdbpaint', '#f6f4ee', pattern = 'render', tint = 0.35 ), g[ 'aflat' ]
	if col in ( 'ground', 'entrance' ):
		C.paint( c, 0, W, 0, H, 0 )
		s = C.span( 0.3, 3.3, 0, 2.75 )
		C.h[ s ] = - 1.6
		C.paint( g[ 'dark' ], 0.3, 3.3, 0, 2.75, - 1.55 )
		C.paint( g[ 'stonewhite' ], 0.3, 3.3, 0.0, 1.0, - 1.5 )
		if col == 'entrance':
			C.paint( band, 0.7, 2.9, 0, 2.3, - 0.9 )
			C.paint( g[ 'steel' ], 1.0, 1.75, 0, 2.05, - 0.85 )
			C.paint( g[ 'steel' ], 1.85, 2.6, 0, 2.05, - 0.85 )
		C.paint( band, 0, 0.3, 0, 1.0, 0.03 )
		C.paint( band, 3.3, W, 0, 1.0, 0.03 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.3, 3.3, 1.02, 2.4 ) ] )
		frame( 0.3, 3.3, 1.02, 2.4, g[ 'whiteframe' ], g[ 'pane' ], 0.14, 0.05, 6, ( 1.98, ) )
		C.paint( g[ 'render' ], 0, W, 0.1, 0.9, 0.05 )
		C.paint( c, 0.2, 3.4, 2.44, 2.54, 0.4 )
		# (Washing on poles, out over the drop.)
		for i, hex in enumerate( ( '#d94f45', '#f2efe6', '#3f74b0', '#e6c04a' ) ):
			C.paint( k( f'hdbwash{ i }', hex ), 2.1 + i * 0.3, 2.34 + i * 0.3, 0.42, 0.95, 0.5 )
		ac( 0.5, 0.24 )
	else:
		# The corridor: a parapet, doors in the shade behind.
		s = C.span( 0, W, 1.05, 2.75 )
		C.paint( c, 0, W, 0, H, 0 )
		C.h[ s ] = - 1.3
		C.paint( g[ 'render' ], 0, W, 1.05, 2.75, - 1.25 )
		C.paint( band, 0.5, 1.3, 1.05, 2.2, - 1.2 )
		C.paint( g[ 'pane' ], 1.8, 3.0, 1.2, 2.2, - 1.2 )
		grille( 1.8, 3.0, 1.2, 2.2, - 1.18, g[ 'whiteframe' ], 0.12 )
		C.paint( g[ 'steel' ], 0, W, 1.08, 1.12, 0.03 )
		C.paint( band, 0, W, 0.75, 0.95, 0.03 )
	C.paint( c, 0, W, 2.86, H, 0.06 )


def seoul_villa( col, rng ):

	"""Seoul's back streets: red brick flats of four and five floors, stone round the windows, white frames of sliding glass,
	a boiler's flue and an air conditioner's box on the wall, parking under on pillars."""
	c, stone = k( 'svbrick', '#f0e8e2', pattern = 'brick', tint = 1 ), k( 'svstone', '#dad4c8', pattern = 'render', tint = 0.1 )
	if col == 'ground':
		C.paint( c, 0, W, 0, H, 0 )
		s = C.span( 0.25, 3.35, 0, 2.5 )
		C.h[ s ] = - 1.8
		C.paint( g[ 'dark' ], 0.25, 3.35, 0, 2.5, - 1.75 )
		C.paint( stone, 0.25, 3.35, 0, 1.2, - 1.7 )
		C.paint( stone, 0, 0.25, 0, 2.5, 0.04 )
		C.paint( stone, 3.35, W, 0, 2.5, 0.04 )
		C.paint( stone, 0, W, 2.5, 2.75, 0.05 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 1.0, 2.6, 0, 2.4 ) ], depth = 0.4 )
		C.paint( stone, 0.7, 2.9, 0, 2.75, 0.06, lambda u, v: ( np.abs( u - 1.8 ) > 0.8 ) | ( v > 2.4 ) )
		frame( 1.0, 2.6, 0, 2.4, g[ 'steel' ], g[ 'shopglass' ], 0.3, 0.07, 2, ( 2.0, ) )
		C.paint( stone, 0.6, 3.0, 2.75, 2.88, 0.8 )
		return
	o = [ ( 0.35, 2.05, 0.92, 2.4 ), ( 2.55, 3.2, 1.35, 2.4 ) ]
	hole_wall( c, o )
	for x0, x1, z0, z1 in o:
		frame( x0, x1, z0, z1, g[ 'whiteframe' ], g[ 'pane' ], 0.1, 0.065, 2 if x1 - x0 > 1 else 1 )
		C.paint( stone, x0 - 0.12, x1 + 0.12, z0 - 0.14, z0, 0.07 )
		C.paint( stone, x0 - 0.12, x1 + 0.12, z1, z1 + 0.16, 0.05 )
	grille( 0.35, 2.05, 0.92, 1.45, 0.03, g[ 'whiteframe' ], 0.14 )
	C.paint( stone, 0, W, 2.86, 3.06, 0.05 )
	cyl( 3.46, 0, H, 0.05, 0.045, g[ 'acwhite' ] )
	if col == 'upper2':
		ac( 2.5, 0.5 )
	else:
		C.paint( g[ 'steel' ], 2.8, 2.92, 0.9, 1.02, 0.3 )
	if col == 'top':
		C.paint( stone, 0, W, 3.0, H, 0.16 )


def seoul_flats( col, rng ):

	"""The slabs of flats Seoul's river is lined with: smooth cream paint, a glazed balcony right across each home, a plain
	band under it, thirty floors all alike."""
	c, band = k( 'sfpaint', '#f5f2ea', pattern = 'render', tint = 0.8 ), k( 'sfband', '#cfc8bb', pattern = 'render', tint = 0.5 )
	if col in ( 'ground', 'entrance' ):
		hole_wall( band, [ ( 0.4, 3.2, 0 if col == 'entrance' else 0.7, 2.5 ) ] )
		frame( 0.4, 3.2, 0 if col == 'entrance' else 0.7, 2.5, g[ 'steel' ], g[ 'shopglass' if col == 'entrance' else 'pane' ], 0.16, 0.06, 4 )
		if col == 'entrance':
			C.paint( band, 0.1, 3.5, 2.6, 2.8, 1.1 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.12, 3.48, 1.0, 2.62 ) ] )
		frame( 0.12, 3.48, 1.0, 2.62, g[ 'whiteframe' ], g[ 'pane' ], 0.06, 0.055, 6, ( 1.42, ) )
		C.paint( band, 0, W, 0.12, 0.86, 0.02 )
		C.paint( g[ 'steel' ], 0.12, 3.48, 1.22, 1.25, 0.04 )
	else:
		hole_wall( c, [ ( 0.5, 1.9, 1.0, 2.45 ), ( 2.5, 3.1, 1.35, 2.45 ) ] )
		frame( 0.5, 1.9, 1.0, 2.45, g[ 'whiteframe' ], g[ 'pane' ], 0.1, 0.055, 2 )
		frame( 2.5, 3.1, 1.35, 2.45, g[ 'whiteframe' ], g[ 'pane' ], 0.1, 0.055, 1 )
		cyl( 2.2, 0, H, 0.05, 0.05, c )
	C.paint( c, 0, W, 2.9, 3.0, 0.05 )
	C.paint( c, - 0.05, 0.05, 0, H, 0.07 )
	C.paint( c, 3.55, 3.65, 0, H, 0.07 )


def dxb_flats( col, rng ):

	"""Deira's and Karama's flats, and half the streets of the Gulf: sand-coloured render, a shallow arch over each pair of
	windows, a balcony with a rendered front, tinted glass, an air conditioner's grille."""
	c, pale = g[ 'render' ], k( 'dxtrim', '#f6efe0', pattern = 'render', tint = 0.35 )
	if col == 'ground':
		hole_wall( c, [ ( 0.12, 3.48, 0, 2.55 ) ], depth = 0.35 )
		frame( 0.12, 3.48, 0, 2.55, g[ 'steel' ], g[ 'shopglass' ], 0.25, 0.05, 3, ( 2.1, ) )
		C.paint( g[ 'aflat' ], 0.02, 3.58, 2.55, 3.1, 0.14 )
		C.paint( g[ 'white' ], 0.5, 3.1, 2.68, 2.98, 0.15 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.8, 2.8, 0, 2.6 ) ], depth = 0.5 )
		pointed( c, 0.8, 2.8, 1.7, 2.62, 0.0 )
		frame( 0.95, 2.65, 0, 2.1, g[ 'steel' ], g[ 'shopglass' ], 0.4, 0.06, 2 )
		C.paint( pale, 0.62, 2.98, 2.72, 2.84, 0.1 )
		return
	if col == 'upper2':
		# A balcony, its door in the shade.
		s = C.span( 0.35, 3.25, 0.1, 2.7 )
		C.paint( c, 0, W, 0, H, 0 )
		C.h[ s ] = - 1.0
		C.paint( pale, 0.35, 3.25, 0.1, 2.7, - 0.98 )
		frame( 0.9, 2.7, 0.1, 2.25, g[ 'steel' ], g[ 'pane' ], 0.97, 0.06, 2 )
		arch( c, 0.35, 3.25, 2.15, 2.72 )
		C.paint( pale, 0.25, 3.35, 0, 1.05, 0.22 )
		for i in range( 9 ):
			C.paint( g[ 'dark' ], 0.5 + i * 0.3, 0.66 + i * 0.3, 0.3, 0.85, 0.05 )
	else:
		o = ( ( 0.5, 1.5 ), ( 2.1, 3.1 ) )
		hole_wall( c, [ ( a, b, 0.85, 2.45 ) for a, b in o ] )
		for a, b in o:
			frame( a, b, 0.85, 2.45, g[ 'steel' ], g[ 'pane' ], 0.16, 0.05, 2 )
			pointed( c, a, b, 1.95, 2.47 )
			C.paint( pale, a - 0.08, b + 0.08, 0.76, 0.85, 0.12 )
		C.paint( g[ 'acwhite' ], 0.62, 1.38, 0.2, 0.66, 0.02 )
		for i in range( 6 ):
			C.paint( g[ 'dark' ], 0.66, 1.34, 0.24 + i * 0.07, 0.27 + i * 0.07, 0.025 )
	C.paint( pale, 0, W, 2.92, 3.04, 0.07 )
	if col == 'top':
		# (Stepped battlements along the parapet, on many.)
		C.paint( pale, 0, W, 2.8, H, 0.09 )
		for i in range( 6 ):
			C.paint( g[ 'dark' ], 0.2 + i * 0.6, 0.4 + i * 0.6, 2.9, 3.12, 0.05, lambda u, v, m = 0.3 + i * 0.6: np.abs( u - m ) < 0.1 - 0.1 * ( v - 2.9 ) / 0.22 )


def asia_trim( col, rng ):

	"""Not a wall: what these four cities' street fronts are dressed with (fronts-asia.js). A shop open to the street with its
	goods set out, a restaurant's wide window, a shutter that's down, a metal gate to the stairs, a glazed shop."""
	c = g[ 'ttiles' ]
	if col == 'ground':
		hues = ( '#d8412f', '#efb52a', '#3a78b8', '#4aa05a', '#f4efe2', '#e57a2c', '#b8475f', '#7ec0c4' )
		hole_wall( c, [ ( 0.08, 3.52, 0, 2.9 ) ], depth = 1.2 )
		C.paint( k( 'asin', '#efe7d2' ), 0.08, 3.52, 0, 2.9, - 1.15 )
		for r in range( 5 ):
			z = 1.05 + r * 0.32
			C.paint( k( 'asshelf', '#b9b4a8' ), 0.12, 3.48, z - 0.03, z, - 0.8 )
			x = 0.15
			while x < 3.35:
				w, hue = 0.08 + rng.random() * 0.16, rng.randrange( 8 )
				C.paint( k( f'aspack{ hue }', hues[ hue ] ), x, min( 3.45, x + w * 0.9 ), z, z + 0.16 + rng.random() * 0.1, - 0.85 )
				x += w
		# Crates of fruit and boxes in front, a strip of light over them.
		for i in range( 5 ):
			C.paint( k( 'ascrate', '#e9e3d2' if i % 2 else '#8a6a48' ), 0.12 + i * 0.68, 0.76 + i * 0.68, 0, 0.62, - 0.1 )
			for j in range( 5 ):
				C.paint( k( f'aspack{ ( i * 3 ) % 8 }', hues[ ( i * 3 ) % 8 ] ), 0.15 + i * 0.68 + j * 0.12, 0.26 + i * 0.68 + j * 0.12, 0.62, 0.76, - 0.12, lambda u, v, m = 0.205 + i * 0.68 + j * 0.12: np.hypot( u - m, v - 0.67 ) < 0.075 )
		C.paint( k( 'aslamp', '#fffbe8' ), 0.3, 3.3, 2.74, 2.8, - 0.3 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.1, 3.5, 0, 2.8 ) ], depth = 0.3 )
		frame( 0.1, 3.5, 0, 2.8, g[ 'dark_trim' ], g[ 'shopglass' ], 0.18, 0.06, 3, ( 2.25, ) )
		C.paint( g[ 'aflat' ], 0.16, 2.3, 0.05, 0.6, - 0.12 )
		for i in range( 4 ):
			C.paint( g[ 'white' ], 0.24 + i * 0.52, 0.66 + i * 0.52, 1.2, 1.75, - 0.14 )
			C.paint( k( f'asmenu{ i }', ( '#c9502f', '#d99a3a', '#7a9a4a', '#a8432f' )[ i ] ), 0.28 + i * 0.52, 0.62 + i * 0.52, 1.42, 1.71, - 0.138 )
		return
	if col == 'upper2':
		hole_wall( c, [ ( 0.12, 3.48, 0, 2.8 ) ], depth = 0.2 )
		for i in range( 28 ):
			C.paint( g[ 'acwhite' ], 0.12, 3.48, i * 0.1, i * 0.1 + 0.092, lambda u, v, z = i * 0.1: - 0.12 + 0.025 * np.sin( ( v - z ) / 0.092 * 3.14 ) )
		C.paint( g[ 'steel' ], 0.12, 3.48, 0, 0.09, - 0.06 )
		C.paint( g[ 'steel' ], 0.08, 3.52, 2.8, 3.05, 0.12 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.7, 2.9, 0, 2.7 ) ], depth = 0.9 )
		C.paint( g[ 'stonewhite' ], 0.7, 2.9, 0, 2.7, - 0.85 )
		for i in range( 11 ):
			C.paint( k( 'asstep', '#a9a498' ), 1.1, 2.5, i * 0.17, i * 0.17 + 0.12, - 0.82 )
		grille( 0.7, 2.9, 0.02, 2.68, - 0.08, g[ 'steel' ], 0.13 )
		C.paint( g[ 'steel' ], 0.1, 0.5, 0.9, 1.9, 0.1 )
		for i in range( 6 ):
			C.paint( g[ 'dark' ], 0.14, 0.46, 0.98 + i * 0.15, 1.0 + i * 0.15, 0.11 )
		return
	hole_wall( c, [ ( 0.05, 3.55, 0, 3.0 ) ], depth = 0.3 )
	C.paint( k( 'asroom', '#f0e6d0' ), 0.05, 3.55, 0, 3.0, - 0.28 )
	frame( 0.05, 3.55, 0, 3.0, g[ 'steel' ], g[ 'shopglass' ], 0.1, 0.05, 2, ( 2.5, ) )
	for x in ( 0.5, 1.1, 2.3, 2.9 ):
		C.paint( g[ 'dark' ], x, x + 0.3, 0.5, 1.9, - 0.09, lambda u, v, m = x + 0.15: np.abs( u - m ) < 0.05 + 0.1 * np.clip( ( v - 0.5 ) / 0.9, 0, 1 ) * ( v < 1.5 ) + 0.03 * ( v > 1.6 ) )


def castle( col, rng ):

	"""A castle's curtain walls and towers, the Tower of London's kind: rough stone, hardly a window."""
	t, dressed = k( 'trubble', '#efeae0', pattern = 'rubble', tint = 1 ), k( 'tquoin', '#f8f4ea', pattern = 'render', tint = 0.8 )
	deep = lambda x0, x1, z0, z1: C.paint( g[ 'panedark' ], x0, x1, z0, z1, - 0.42 )
	if col == 'entrance':
		hole_wall( t, [ ( 0.9, 2.7, 0, 2.5 ) ] )
		C.paint( t, 0.9, 2.7, 1.3, 2.5, 0, lambda u, v: np.abs( u - 1.8 ) > 0.9 * np.sqrt( np.clip( 1 - ( ( v - 1.3 ) / 1.2 ) ** 1.6, 0, 1 ) ) )
		C.paint( dressed, 0.68, 2.92, 0, 2.75, 0.04, lambda u, v: ( np.abs( u - 1.8 ) > np.where( v < 1.3, 0.9, 0.9 * np.sqrt( np.clip( 1 - ( np.maximum( v - 1.3, 0 ) / 1.2 ) ** 1.6, 0, 1 ) ) ) ) & ( np.abs( u - 1.8 ) < np.where( v < 1.3, 1.12, 1.12 * np.sqrt( np.clip( 1 - ( np.maximum( v - 1.3, 0 ) / 1.45 ) ** 1.6, 0, 1 ) ) ) ) )
		C.paint( g[ 'timber' ], 0.9, 2.7, 0, 2.5, - 0.4 )
		for z in ( 0.45, 1.25, 1.95 ):
			C.paint( g[ 'iron' ], 0.95, 2.65, z, z + 0.07, - 0.37 )
	elif col == 'upper':
		# (An arrow loop, or a pair of small lancets, in dressed stone.)
		hole_wall( t, [ ( 1.74, 1.86, 0.95, 2.25 ) ] )
		block( 1.52, 2.08, 0.8, 2.4, - 0.02, 0.2, dressed )
		deep( 1.735, 1.865, 0.95, 2.25 )
		C.h[ C.span( 1.735, 1.865, 0.95, 2.25 ) ] = - 0.42
		C.paint( dressed, 1.5, 2.1, 2.36, 2.46, 0.06 )
		s = C.span( 1.735, 1.865, 0.95, 2.25 )
		C.colour[ s ] = np.array( g[ 'panedark' ].colour, np.float32 )
		C.mask[ s ] = ( 0.4, 0, 0 )
	else:
		C.paint( t, 0, W, 0, H, 0 )
	if col == 'upper2':
		# (The holes its scaffolding was held in by.)
		for x in ( 0.6, 2.4 ):
			s = C.span( x, x + 0.16, 1.7, 1.86 )
			C.h[ s ], C.colour[ s ] = - 0.2, C.colour[ s ] * 0.35


# Shanghai's, Beijing's, Bangkok's and Cairo's (fronts-east.js builds their street fronts out).

def lattice( x0, x1, z0, z1, kind, y, step = 0.12, bar = 0.018, slant = False ):

	"""Thin bars that cross, over a window or a screen."""
	if slant:
		C.paint( kind, x0, x1, z0, z1, y, lambda u, v: ( np.abs( ( ( u + v ) / step ) % 1 - 0.5 ) > 0.5 - bar / step ) | ( np.abs( ( ( u - v ) / step ) % 1 - 0.5 ) > 0.5 - bar / step ) )
	else:
		C.paint( kind, x0, x1, z0, z1, y, lambda u, v: ( np.abs( ( ( u - x0 ) / step ) % 1 - 0.5 ) > 0.5 - bar / step ) | ( np.abs( ( ( v - z0 ) / step ) % 1 - 0.5 ) > 0.5 - bar / step ) )


def louvred( x0, x1, z0, z1, y, open_ = 0 ):

	"""A pair of louvred shutters, shut; `open_` of the way up from the foot propped out."""
	mid = ( x0 + x1 ) / 2
	for a, b in ( ( x0, mid - 0.012 ), ( mid + 0.012, x1 ) ):
		C.paint( g[ 'shutterframe' ], a, b, z0, z1, y )
		n = 2 if z1 - z0 > 1.3 else 1
		for i in range( n ):
			c, d = z0 + ( z1 - z0 ) * i / n, z0 + ( z1 - z0 ) * ( i + 1 ) / n
			C.paint( g[ 'shutter' ], a + 0.05, b - 0.05, c + 0.05, d - 0.05, y + ( 0.12 if open_ and i == 0 else - 0.01 ) )


def china_flats( col, rng ):

	"""Six floors without a lift, from the 1980s and 90s: small tiles or paint, every balcony glazed in by whoever lives there,
	windows behind steel cages, an air conditioner under each."""
	c, band = g[ 'ttiles' ], k( 'cnband', '#efece4', pattern = 'render', tint = 0.45 )
	alloy, blue = k( 'alloy', '#c9cdcd' ), k( 'bluepane', '#3a5a6c', glass = 1 )
	if col == 'ground':
		shop( c, col, g[ 'aflat' ] )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 1.0, 2.6, 0, 2.35 ) ], depth = 0.5 )
		C.paint( k( 'steeldoor', '#5b6b62' ), 1.0, 2.6, 0, 2.35, - 0.3 )
		grille( 1.06, 1.76, 0.95, 2.2, - 0.26, alloy, 0.1 )
		grille( 1.84, 2.54, 0.95, 2.2, - 0.26, alloy, 0.1 )
		C.paint( alloy, 1.78, 1.82, 0, 2.35, - 0.24 )
		C.paint( band, 0.7, 2.9, 2.52, 2.7, 0.9 )
		C.paint( g[ 'whiteframe' ], 2.8, 3.3, 1.1, 1.75, 0.08 )
		for i in range( 4 ):
			C.paint( g[ 'dark' ], 2.83, 3.27, 1.14 + i * 0.15, 1.155 + i * 0.15, 0.09 )
		return
	if col in ( 'upper', 'top' ):
		# The balcony, glazed in: a low wall and sliding windows over it, washing behind the glass.
		C.paint( c, 0, W, 0, H, 0 )
		C.paint( band, 0.1, 2.5, 0, 0.95, 0.62 )
		C.paint( alloy, 0.1, 2.5, 0.95, 2.72, 0.6 )
		for i in range( 4 ):
			C.paint( blue if i % 2 else g[ 'pane' ], 0.15 + i * 0.59, 0.68 + i * 0.59, 1.0, 2.2, 0.62 )
			C.paint( g[ 'pane' ], 0.15 + i * 0.59, 0.68 + i * 0.59, 2.27, 2.66, 0.62 )
		C.paint( band, 0.05, 2.55, 2.72, 2.95, 0.68 )
		C.paint( g[ 'pane' ], 2.78, 3.32, 1.35, 2.25, - 0.1 )
		C.paint( alloy, 2.78, 3.32, 1.35, 2.25, - 0.06, lambda u, v: ( u < 2.82 ) | ( u > 3.28 ) | ( v < 1.4 ) | ( v > 2.2 ) )
		ac( 2.68, 0.55 )
		cyl( 3.48, 0, H, - 0.05, 0.05, g[ 'whiteframe' ] )
	else:
		hole_wall( c, [ ( 0.35, 1.75, 0.95, 2.35 ), ( 2.2, 3.1, 0.95, 2.35 ) ] )
		frame( 0.35, 1.75, 0.95, 2.35, alloy, blue, 0.12, 0.045, 3 )
		frame( 2.2, 3.1, 0.95, 2.35, alloy, g[ 'pane' ], 0.12, 0.045, 2 )
		# A cage that stands out, with what they keep on it.
		C.paint( alloy, 0.27, 1.83, 0.83, 0.9, 0.42 )
		grille( 0.28, 1.82, 0.9, 2.45, 0.4, alloy, 0.13 )
		for i, hue in enumerate( ( '#4f7a3a', '#a4502f', '#5d8a45', '#d9d2c0' ) ):
			C.paint( k( f'pot{ i }', hue ), 0.36 + i * 0.34, 0.6 + i * 0.34, 0.9, 1.12 + ( i % 2 ) * 0.1, 0.3 )
		C.paint( band, 0.2, 1.9, 2.5, 2.58, 0.5 )
		ac( 2.3, 0.32 )
		cyl( 3.42, 0, H, - 0.05, 0.05, g[ 'whiteframe' ] )
	C.paint( band, 0, W, 3.04, H, 0.04 )
	if col == 'top':
		C.paint( c, 0, W, 2.95, H, 0.1 )


def lilong( col, rng ):

	"""Shanghai's lane houses (shikumen): grey brick in bands with red, a stone frame round black doors under a carved head,
	tall maroon casements with louvred shutters."""
	red = k( 'lred', '#a5553f', pattern = 'brick' )
	c, stone = k( 'lgrey', '#efeeea', pattern = 'brick', tint = 1 ), k( 'lstone', '#cfc6b4', pattern = 'render' )
	black = k( 'lblack', '#1c1a19' )
	C.paint( c, 0, W, 0, H, 0 )
	for z in ( 0.42, 1.5, 2.86 ):
		C.paint( red, 0, W, z, z + 0.2, 0.035 )
	if col == 'ground':
		C.h[ C.span( 0.75, 2.85, 0.75, 2.4 ) ] = - 0.2
		frame( 0.75, 2.85, 0.75, 2.4, g[ 'aflat' ], g[ 'pane' ], 0.16, 0.06, 4, ( 1.95, ) )
		grille( 0.75, 2.85, 0.75, 2.4, - 0.06, black, 0.14 )
		surround( 0.75, 2.85, 0.75, 2.4, stone, 0.12, 0.05, 0.12, 0.1 )
		C.paint( stone, 0, W, 0, 0.34, 0.05 )
		return
	if col == 'entrance':
		C.h[ C.span( 0.95, 2.65, 0, 2.3 ) ] = - 0.3
		C.paint( black, 0.95, 2.65, 0, 2.3, - 0.26 )
		C.paint( k( 'lseam', '#0b0a0a' ), 1.785, 1.815, 0, 2.3, - 0.25 )
		for x in ( 1.6, 2.0 ):
			C.paint( g[ 'brass' ] if 'brass' in g else k( 'brass', '#b08a3c' ), x - 0.09, x + 0.09, 1.02, 1.2, - 0.2, lambda u, v, x = x: np.abs( np.hypot( u - x, v - 1.11 ) - 0.065 ) < 0.02 )
		surround( 0.95, 2.65, 0, 2.3, stone, 0.28, 0.12, 0.2, 0 )
		# Its head: a half round of carved stone.
		C.paint( stone, 0.7, 2.9, 2.5, 3.14, 0.14, lambda u, v: ( ( u - 1.8 ) / 1.08 ) ** 2 + ( ( v - 2.5 ) / 0.62 ) ** 2 < 1 )
		C.paint( k( 'lcarve', '#b3a78f', pattern = 'render' ), 0.8, 2.8, 2.56, 3.08, 0.18, lambda u, v: ( ( ( u - 1.8 ) / 0.92 ) ** 2 + ( ( v - 2.54 ) / 0.48 ) ** 2 < 1 ) & ( np.sin( u * 24 ) * np.sin( v * 26 + np.abs( u - 1.8 ) * 6 ) > 0.1 ) )
		C.paint( stone, 0.8, 2.8, 0, 0.14, 0.2 )
		return
	for x0 in ( 0.5, 2.05 ):
		x1 = x0 + 1.05
		z0 = 0.35 if col == 'upper2' else 0.62
		C.h[ C.span( x0, x1, z0, 2.5 ) ] = - 0.2
		frame( x0, x1, z0, 2.5, g[ 'aflat' ], g[ 'pane' ], 0.16, 0.06, 2, ( 1.35, 2.02 ) )
		surround( x0, x1, z0, 2.5, stone, 0.1, 0.04, 0.12, 0.09 )
		if col != 'upper2':
			louvred( x0 - 0.46, x0 - 0.06, z0, 2.5, 0.05 )
			louvred( x1 + 0.06, min( W - 0.02, x1 + 0.4 ), z0, 2.5, 0.05 )
	if col == 'upper2':
		C.paint( stone, 0.35, 3.25, 0.12, 0.24, 0.62 )
		rail( 0.35, 3.25, 0.24, 1.08, 0.58, 0.11, black )
	if col == 'top':
		C.paint( k( 'leave', '#4c4f52', pattern = 'slates' ), 0, W, 2.98, H, 0.42 )
		C.paint( g[ 'aflat' ], 0, W, 2.9, 2.98, 0.34 )


def hutong( col, rng ):

	"""Beijing's courtyard houses, from their lanes: a wall of grey brick with a small window high in it, red doors with brass
	studs under a painted beam; or, where it's a shop, red timber and lattice from post to post."""
	c, red = k( 'hgrey', '#efeeeb', pattern = 'brick', tint = 1 ), k( 'hred', '#8e2a22' )
	dark, pale = k( 'hplinth', '#d3d2ce', pattern = 'bigstone', tint = 1 ), k( 'hpaper', '#d8cda8', glass = 0.5 )
	green, blue, gold = k( 'hgreen', '#2f6a58' ), k( 'hblue', '#2c4f86' ), k( 'hgold', '#c79a3e' )
	def beam( z0, z1, out ):
		C.paint( green, 0, W, z0, z1, out )
		for i in range( 4 ):
			a = 0.08 + i * 0.9
			C.paint( blue, a + 0.18, a + 0.62, z0 + 0.03, z1 - 0.03, out + 0.01 )
			C.paint( gold, a, a + 0.8, z0 + 0.02, z1 - 0.02, out + 0.02, lambda u, v, a = a: np.abs( np.abs( u - a - 0.4 ) / 0.36 + np.abs( v - ( z0 + z1 ) / 2 ) / ( ( z1 - z0 ) / 2 ) - 0.92 ) < 0.09 )
	C.paint( c, 0, W, 0, H, 0 )
	C.paint( dark, 0, W, 0, 0.55, 0.03 )
	if col == 'ground':
		C.h[ C.span( 1.15, 2.45, 1.55, 2.35 ) ] = - 0.18
		C.paint( pale, 1.15, 2.45, 1.55, 2.35, - 0.14 )
		lattice( 1.15, 2.45, 1.55, 2.35, red, - 0.1, 0.13, 0.022 )
		surround( 1.15, 2.45, 1.55, 2.35, k( 'htrim', '#b9b6ae', pattern = 'render' ), 0.08, 0.03, 0.08, 0.08 )
	elif col == 'entrance':
		C.h[ C.span( 0.6, 3.0, 0, 2.55 ) ] = - 0.6
		C.paint( red, 0.6, 3.0, 0, 2.55, - 0.5 )
		C.paint( k( 'hleaf', '#a8322a' ), 0.95, 2.65, 0.12, 2.1, - 0.42 )
		C.paint( k( 'lseam', '#0b0a0a' ), 1.785, 1.815, 0.12, 2.1, - 0.41 )
		for i in range( 6 ):
			for j in range( 5 ):
				x, z = 1.08 + i * 0.165 + ( 0.1 if i > 2 else - 0.0 ) + ( 0.42 if i > 2 else 0 ), 0.4 + j * 0.36
				C.paint( gold, x - 0.035, x + 0.035, z - 0.035, z + 0.035, - 0.38, lambda u, v, x = x, z = z: np.hypot( u - x, v - z ) < 0.034 )
		for x in ( 1.4, 1.8, 2.2 ):
			C.paint( green, x - 0.09, x + 0.09, 2.2, 2.42, - 0.4 )
		beam( 2.55, 2.88, 0.05 )
		for x in ( 0.75, 2.85 ):
			C.paint( k( 'hdrum', '#c4c0b6', pattern = 'render' ), x - 0.17, x + 0.17, 0, 0.62, 0.3, lambda u, v, x = x: ( v < 0.22 ) | ( np.hypot( u - x, v - 0.42 ) < 0.19 ) )
	else:
		# Red posts, lattice windows between.
		C.h[ : ] = - 0.6
		C.paint( red, 0, W, 0, H, - 0.2 )
		for a, b in ( ( 0.2, 1.7 ), ( 1.9, 3.4 ) ):
			C.paint( k( 'hpanel', '#7a221c' ), a, b, 0.1, 0.8, - 0.05 )
			C.paint( pale, a, b, 0.88, 2.4, - 0.12 )
			lattice( a, b, 0.88, 2.4, red, - 0.07, 0.125, 0.02 )
			for x in ( a, ( a + b ) / 2, b ):
				C.paint( red, x - 0.045, x + 0.045, 0.1, 2.45, 0.0 )
		beam( 2.45, 2.85, 0.06 )
		for x in ( 0.09, 1.8, 3.51 ):
			cyl( x, 0, 2.45, - 0.0, 0.11, k( 'hpost', '#b03a2e' ) )
	C.paint( k( 'heave', '#5b5f61', pattern = 'slates' ), 0, W, 2.98, H, 0.5 )
	for i in range( 12 ):
		x = 0.15 + i * 0.3
		C.paint( k( 'hend', '#6f7476' ), x - 0.09, x + 0.09, 2.92, 3.1, 0.55, lambda u, v, x = x: np.hypot( u - x, v - 3.01 ) < 0.085 )


def thai_shop( col, rng ):

	"""Bangkok's shophouses: four or five floors of painted concrete a room wide, windows from wall to wall behind bars, slabs
	over them, air conditioners and their pipes all down the front."""
	c, band = g[ 'render' ], k( 'tband', '#ece8de', pattern = 'render', tint = 0.5 )
	alloy, amber = k( 'alloy', '#c9cdcd' ), k( 'amber', '#4c4436', glass = 1 )
	if col == 'ground':
		shop( c, col, g[ 'aflat' ] )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.35, 3.25, 0, 2.7 ) ], depth = 0.35 )
		C.paint( g[ 'dark' ], 0.35, 3.25, 0, 2.7, - 0.32 )
		# A folding gate drawn across.
		for i in range( 25 ):
			x = 0.35 + i * 0.12
			C.paint( alloy, x - 0.014, x + 0.014, 0, 2.7, - 0.05 )
		lattice( 0.35, 3.25, 0, 2.7, alloy, - 0.06, 0.34, 0.012, True )
		C.paint( band, 0, W, 2.85, 3.1, 0.3 )
		return
	C.paint( c, 0, W, 0, H, 0 )
	if col in ( 'upper', 'top' ):
		C.h[ C.span( 0.3, 3.3, 0.85, 2.45 ) ] = - 0.3
		frame( 0.3, 3.3, 0.85, 2.45, alloy, amber, 0.26, 0.05, 4, ( 2.0, ) )
		grille( 0.3, 3.3, 0.85, 2.45, - 0.02, g[ 'aflat' ], 0.15, rings = col == 'upper' )
		C.paint( band, 0.15, 3.45, 2.5, 2.62, 0.6 )
		C.paint( band, 0.2, 3.4, 0.74, 0.84, 0.14 )
		ac( 0.4, 0.14 )
		if col == 'upper':
			ac( 2.3, 0.14 )
	else:
		C.h[ C.span( 0.25, 3.35, 0.1, 2.75 ) ] = - 1.0
		C.paint( band, 0.25, 3.35, 0.1, 2.75, - 0.95 )
		frame( 0.6, 2.4, 0.1, 2.3, g[ 'aflat' ], amber, 0.92, 0.07, 3 )
		C.paint( g[ 'aflat' ], 2.6, 3.2, 0.95, 2.1, - 0.9 )
		C.paint( c, 0, W, 0, 0.16, 0.06 )
		# Blocks with a hole in each, as its parapet.
		C.paint( band, 0.2, 3.4, 0.16, 1.02, 0.04, lambda u, v: np.hypot( ( ( u - 0.2 ) / 0.29 ) % 1 - 0.5, ( ( v - 0.16 ) / 0.29 ) % 1 - 0.5 ) > 0.33 )
		C.paint( band, 0.15, 3.45, 1.02, 1.12, 0.1 )
		for i, hue in enumerate( ( '#4f7a3a', '#3f6e33', '#6b8f43', '#4a7a40' ) ):
			C.paint( k( f'leafy{ i }', hue ), 0.4 + i * 0.72, 0.85 + i * 0.72, 1.12, 1.5 + ( i % 2 ) * 0.2, lambda u, v, i = i: - 0.1 + 0.06 * np.sin( u * 40 + i ) * np.sin( v * 37 ), lambda u, v, i = i: np.sin( u * 31 + i ) + np.sin( v * 27 ) > - 0.5 )
	for x in ( 3.42, 3.5 ):
		cyl( x, 0, H, - 0.03, 0.03, g[ 'whiteframe' ] )
	for x in ( - 0.07, W - 0.07 ):
		C.paint( band, x, x + 0.14, 0, H, 0.16 )
	C.paint( band, 0, W, 2.98, 3.14, 0.1 )
	if col == 'top':
		C.paint( c, 0, W, 2.9, H, 0.14 )


def cairo_flats( col, rng, bare = False ):

	"""Cairo's flats: dusty paint or, `bare`, a concrete frame filled in with red brick and left at that; louvred shutters,
	balconies with washing, air conditioners."""
	c = k( 'cbrick', '#a86a50', pattern = 'brick', tint = 0.25 ) if bare else g[ 'render' ]
	frame_ = k( 'cframe', '#b3aca0', pattern = 'concrete', tint = 0.15 ) if bare else k( 'cband', '#eae4d6', pattern = 'render', tint = 0.6 )
	if col == 'ground':
		shop( frame_ if bare else c, col, g[ 'aflat' ] )
		return
	if col == 'entrance':
		hole_wall( frame_ if bare else c, [ ( 0.9, 2.7, 0, 2.6 ) ], depth = 0.5 )
		C.paint( g[ 'dark' ], 0.9, 2.7, 0, 2.6, - 0.42 )
		grille( 0.9, 2.7, 0.02, 2.58, - 0.1, g[ 'iron' ], 0.12, rings = True )
		for x in ( 1.35, 2.25 ):
			C.paint( k( 'brass', '#b08a3c' ), x - 0.28, x + 0.28, 1.0, 1.6, - 0.06, lambda u, v, x = x: np.abs( np.hypot( u - x, v - 1.3 ) - 0.2 ) < 0.025 )
		surround( 0.9, 2.7, 0, 2.6, k( 'cmarble', '#cbbfa9', pattern = 'bigstone' ), 0.3, 0.06, 0.2, 0 )
		return
	C.paint( c, 0, W, 0, H, 0 )
	if col in ( 'upper', 'top' ):
		for i, ( x0, x1, z0 ) in enumerate( ( ( 0.5, 1.5, 0.9 ), ( 2.15, 3.05, 0.9 ) ) ):
			C.h[ C.span( x0, x1, z0, 2.4 ) ] = - 0.22
			if i or col == 'top':
				frame( x0, x1, z0, 2.4, g[ 'aflat' ], g[ 'pane' ], 0.18, 0.05, 2 )
			else:
				C.paint( g[ 'dark' ], x0, x1, z0, 2.4, - 0.2 )
				louvred( x0, x1, z0, 2.4, - 0.08, 1 )
			C.paint( frame_, x0 - 0.08, x1 + 0.08, z0 - 0.09, z0, 0.1 )
			if not bare:
				C.paint( frame_, x0 - 0.1, x1 + 0.1, 2.44, 2.54, 0.3 )
		ac( 1.45, 0.3 )
	else:
		C.h[ C.span( 0.2, 3.4, 0.14, 2.8 ) ] = - 1.05
		C.paint( c, 0.2, 3.4, 0.14, 2.8, - 1.0 )
		C.paint( g[ 'dark' ], 0.75, 1.95, 0.14, 2.4, - 0.98 )
		louvred( 0.75, 1.95, 0.14, 2.4, - 0.92 )
		frame( 2.3, 3.05, 1.0, 2.35, g[ 'aflat' ], g[ 'pane' ], 0.96, 0.05, 2 )
		for i, ( x, w, z, colour ) in enumerate( ( ( 0.35, 0.55, 1.4, '#e9e4d8' ), ( 1.0, 0.36, 1.55, '#7f2f36' ), ( 1.5, 0.6, 1.3, '#3f5f8a' ), ( 2.3, 0.4, 1.5, '#d9c9a0' ), ( 2.85, 0.42, 1.45, '#4a4a4e' ) ) ):
			C.paint( k( f'ccloth{ i }', colour ), x, x + w, z, 2.3, lambda u, v: - 0.24 + 0.03 * np.sin( u * 26 ) )
		C.paint( frame_, 0, W, 0, 0.2, 0.08 )
		C.paint( c, 0.05, 3.55, 0.2, 0.98, 0.03 )
		C.paint( frame_, 0, W, 0.98, 1.08, 0.08 )
	if bare:
		C.paint( frame_, 0, W, 2.86, H, 0.03 )
		for x in ( - 0.16, W - 0.16 ):
			C.paint( frame_, x, x + 0.32, 0, H, 0.03 )
	else:
		C.paint( frame_, 0, W, 3.0, 3.14, 0.06 )
		if col == 'top':
			C.paint( c, 0, W, 2.86, H, 0.1 )
			C.paint( frame_, 0, W, 3.08, H, 0.22 )


def khedivial( col, rng ):

	"""Downtown Cairo, 1880 to 1930: cream stone and stucco gone grey with dust, tall windows behind louvred shutters, iron
	balconies on scrolled brackets, garlands, a deep cornice."""
	c, trim = k( 'kstone', '#f1ece0', pattern = 'render', tint = 1 ), k( 'ktrim', '#f3ecdb', pattern = 'render', tint = 0.8 )
	dust = k( 'kdust', '#b5a78d', pattern = 'render', tint = 0.6 )
	if col == 'ground':
		shop( k( 'krustic', '#ece6d8', pattern = 'rustic', tint = 1 ), col, g[ 'aflat' ], 2.55 )
		return
	if col == 'entrance':
		C.paint( k( 'krustic', '#ece6d8', pattern = 'rustic', tint = 1 ), 0, W, 0, H, 0 )
		C.h[ C.span( 0.9, 2.7, 0, 2.85 ) ] = - 0.5
		C.paint( g[ 'dark' ], 0.9, 2.7, 0, 2.85, - 0.46 )
		C.paint( g[ 'iron' ], 0.9, 2.7, 0, 2.85, - 0.3, lambda u, v: ( np.abs( ( u * 7 ) % 1 - 0.5 ) > 0.42 ) | ( np.abs( np.hypot( u - 1.8, v - 2.0 ) - 0.42 ) < 0.03 ) )
		arch( k( 'krustic', '#ece6d8', pattern = 'rustic', tint = 1 ), 0.9, 2.7, 1.95, 2.85, 0.0 )
		C.paint( trim, 1.62, 1.98, 2.7, 3.12, 0.16 )
		return
	C.paint( c, 0, W, 0, H, 0 )
	for i, x0 in enumerate( ( 0.42, 2.14 ) ):
		x1 = x0 + 1.04
		z0 = 0.16 if col == 'upper2' else 0.62
		C.h[ C.span( x0, x1, z0, 2.5 ) ] = - 0.3
		if ( i + ( col == 'upper' ) ) % 2:
			C.paint( g[ 'dark' ], x0, x1, z0, 2.5, - 0.28 )
			louvred( x0, x1, z0, 2.5, - 0.16, 1 )
		else:
			frame( x0, x1, z0, 2.5, g[ 'shutterframe' ], g[ 'pane' ], 0.26, 0.06, 2, ( 1.95, ) )
		surround( x0, x1, z0, 2.5, trim, 0.13, 0.07, 0.14, 0.1 if col != 'upper2' else 0 )
		if col == 'upper':
			C.paint( trim, x0 - 0.16, x1 + 0.16, 2.62, 2.86, 0.16, lambda u, v, x0 = x0: ( v - 2.62 ) < 0.24 * ( 1 - np.abs( u - x0 - 0.52 ) / 0.72 ) + 0.06 )
		else:
			C.paint( trim, x0 + 0.1, x1 - 0.1, 2.62, 2.8, 0.08, lambda u, v, x0 = x0: np.abs( v - 2.76 + 0.1 * np.sin( ( u - x0 ) / 1.04 * math.pi ) ) < 0.045 )
	if col == 'upper2':
		brackets( 0.3, 3.3, - 0.02, 0.1, 0.5, trim, 0.5, 0.13 )
		C.paint( trim, 0.2, 3.4, 0.06, 0.17, 0.72 )
		C.paint( g[ 'iron' ], 0.24, 3.36, 0.17, 1.05, 0.66, lambda u, v: ( np.abs( ( u / 0.13 ) % 1 - 0.5 ) > 0.41 ) | ( np.abs( np.hypot( ( ( u / 0.52 ) % 1 - 0.5 ) * 0.52, v - 0.6 ) - 0.16 ) < 0.02 ) | ( v > 1.0 ) )
	else:
		C.paint( dust, 0.5, 1.4, 0.2, 0.5, 0.02 )
		C.paint( dust, 2.2, 3.1, 0.2, 0.5, 0.02 )
	for x in ( - 0.14, W - 0.14 ):
		C.paint( trim, x, x + 0.28, 0, H, 0.06 )
	C.paint( trim, 0, W, 3.0, 3.13, 0.14 )
	if col == 'top':
		cornice( 2.84, H, 0.55, trim, 3, 0.34 )


def cairo_old( col, rng ):

	"""Islamic Cairo: courses of honey and red stone, wooden bays of turned lattice (mashrabiya) on brackets, pointed arches."""
	c, red = k( 'ostone', '#efe6d2', pattern = 'ashlar', tint = 1 ), k( 'ored', '#b3745a', pattern = 'ashlar', tint = 0.2 )
	k( 'brass', '#b08a3c' )
	wood, deep = k( 'owood', '#6b4427', pattern = 'grain' ), k( 'odeep', '#2a1a10' )
	C.paint( c, 0, W, 0, H, 0 )
	if col in ( 'ground', 'entrance', 'upper2' ):
		for i in range( 4 ):
			C.paint( red, 0, W, 0.4 + i * 0.8, 0.8 + i * 0.8, 0.03 )
	if col == 'ground':
		s = C.span( 0.35, 3.25, 0, 2.6 )
		C.h[ s ] = - 0.8
		C.paint( deep, 0.35, 3.25, 0, 2.6, - 0.75 )
		C.paint( wood, 0.35, 3.25, 0, 0.7, - 0.2 )
		for i in range( 7 ):
			C.paint( k( f'owares{ i % 4 }', ( '#c79a3e', '#a3432c', '#2f6a78', '#d9c9a0' )[ i % 4 ] ), 0.45 + i * 0.4, 0.75 + i * 0.4, 0.7 + ( i % 3 ) * 0.05, 1.5 + ( i % 2 ) * 0.5, - 0.4 )
		C.paint( wood, 0.3, 3.3, 2.5, 2.75, 0.2 )
		return
	if col == 'entrance':
		C.h[ C.span( 0.8, 2.8, 0, 2.9 ) ] = - 0.5
		panelled( 0.8, 2.8, 0, 2.9, - 0.45, wood, 4, ( 0.3, 0.6 ) )
		C.paint( k( 'brass', '#b08a3c' ), 0.9, 2.7, 0.3, 2.0, - 0.4, lambda u, v: np.abs( np.hypot( ( ( u / 0.45 ) % 1 - 0.5 ) * 0.45, ( ( v / 0.45 ) % 1 - 0.5 ) * 0.45 ) - 0.12 ) < 0.018 )
		pointed( c, 0.8, 2.8, 1.8, 2.9, 0.0 )
		return
	if col == 'upper':
		# The bay: panels at its foot, turned lattice up to its hood.
		C.paint( wood, 0.5, 3.1, 0.1, 2.75, 0.75 )
		for a, b in ( ( 0.58, 1.38 ), ( 1.42, 2.18 ), ( 2.22, 3.02 ) ):
			C.paint( deep, a, b, 0.95, 2.1, 0.7 )
			C.paint( deep, a, b, 0.95, 2.1, 0.76 )
			lattice( a, b, 0.95, 2.1, wood, 0.78, 0.085, 0.02, True )
			lattice( a, b, 2.2, 2.6, k( 'owood2', '#8a5c36' ), 0.78, 0.11, 0.02 )
			C.paint( k( 'owood2', '#8a5c36' ), a + 0.06, b - 0.06, 0.25, 0.82, 0.79 )
		C.paint( wood, 0.4, 3.2, 2.75, 2.88, 0.95 )
		brackets( 0.5, 3.1, - 0.1, 0.12, 0.6, wood, 0.62, 0.14 )
	else:
		for x0 in ( 0.55, 2.05 ):
			x1 = x0 + 1.0
			C.h[ C.span( x0, x1, 0.55, 2.55 ) ] = - 0.3
			C.paint( deep, x0, x1, 0.55, 2.55, - 0.28 )
			lattice( x0, x1, 0.55, 2.55, wood, - 0.2, 0.11, 0.024, True )
			pointed( c, x0, x1, 1.8, 2.55, 0.0 )
			C.paint( c, x0 - 0.1, x1 + 0.1, 0.42, 0.55, 0.12 )
	if col == 'top':
		C.paint( c, 0, W, 2.72, H, 0.08 )
		C.paint( red, 0, W, 2.72, 2.86, 0.14 )


def east_trim( col, rng ):

	"""Not a wall: what these four cities' street fronts are dressed with (fronts-east.js). A shop with its goods to the door, a
	folding steel shutter, a noodle shop open to the street, a shop of glass and lights, a balcony glazed in or caged."""
	c, alloy = g[ 'render' ], k( 'alloy', '#c9cdcd' )
	hues = ( '#d23a2e', '#f0b323', '#2f6fb0', '#3f9a52', '#f2ede0', '#e2762b', '#d8759a', '#e7d23c' )
	if col == 'ground':
		hole_wall( c, [ ( 0.06, 3.54, 0, 2.8 ) ], depth = 1.4 )
		C.paint( k( 'inlit', '#e9e2cf' ), 0.06, 3.54, 0, 2.8, - 1.35 )
		for r in range( 7 ):
			z, x = 0.7 + r * 0.28, 0.1
			C.paint( k( 'shelfw', '#b9b4a8' ), 0.06, 3.54, z - 0.03, z, - 0.9 )
			while x < 3.42:
				w, hue = 0.06 + rng.random() * 0.12, rng.randrange( 8 )
				C.paint( k( f'epack{ hue }', hues[ hue ] ), x, min( 3.52, x + w * 0.92 ), z, z + 0.14 + rng.random() * 0.1, - 0.95 )
				x += w
		# Crates of fruit and drinks out at the door.
		for i in range( 7 ):
			C.paint( k( f'crate{ i % 3 }', ( '#c9a26a', '#3a6fb0', '#c0392b' )[ i % 3 ] ), 0.1 + i * 0.36, 0.42 + i * 0.36, 0, 0.42, - 0.05 )
			C.paint( k( f'fruit{ i % 4 }', ( '#e8842a', '#c9302a', '#7aa63a', '#f0c83a' )[ i % 4 ] ), 0.12 + i * 0.36, 0.4 + i * 0.36, 0.4, 0.62, lambda u, v: - 0.08 + 0.04 * np.sin( u * 60 ) * np.sin( v * 60 ) )
		C.paint( k( 'glowtube', '#ffffff' ), 0.3, 3.3, 2.62, 2.68, - 0.5 )
		return
	if col == 'upper':
		hole_wall( c, [ ( 0.06, 3.54, 0, 2.85 ) ], depth = 0.15 )
		C.paint( g[ 'aflat' ], 0.06, 3.54, 0, 2.85, lambda u, v: - 0.1 + 0.05 * np.abs( ( ( u / 0.16 ) % 1 ) - 0.5 ) * 2 )
		for z in ( 0.02, 1.0, 2.0, 2.8 ):
			C.paint( g[ 'steel' ], 0.06, 3.54, z, z + 0.05, - 0.02 )
		C.paint( g[ 'dark' ], 1.72, 1.88, 0.95, 1.12, 0.0 )
		return
	if col == 'upper2':
		hole_wall( c, [ ( 0.06, 3.54, 0, 2.8 ) ], depth = 1.6 )
		C.paint( k( 'tilewall', '#dfe5e2', pattern = 'tiles' ), 0.06, 3.54, 0, 2.8, - 1.5 )
		C.paint( k( 'menu', '#b3231c' ), 0.4, 3.2, 1.75, 2.4, - 1.45 )
		for i in range( 6 ):
			for j in range( 3 ):
				C.paint( k( 'menuink', '#f6e7b0' ), 0.5 + i * 0.45, 0.82 + i * 0.45, 1.84 + j * 0.18, 1.92 + j * 0.18, - 1.43, lambda u, v: ( ( u * 23 ) % 1 < 0.62 ) )
		# A steel counter with pots, and tables and stools behind.
		C.paint( alloy, 0.15, 1.7, 0, 0.95, - 0.12 )
		for i in range( 3 ):
			C.paint( k( 'potmetal', '#a9adad' ), 0.22 + i * 0.5, 0.62 + i * 0.5, 0.95, 1.25, - 0.2 )
		C.paint( k( 'glassbox', '#8fa09a', glass = 0.4 ), 0.15, 1.7, 1.28, 1.85, - 0.1 )
		for i in range( 4 ):
			C.paint( k( 'duck', '#8a3f1c' ), 0.25 + i * 0.35, 0.42 + i * 0.35, 1.34, 1.72, - 0.08 )
		for x in ( 2.0, 2.8 ):
			C.paint( k( 'table', '#c9a26a' ), x, x + 0.62, 0.7, 0.75, - 0.6 )
			C.paint( g[ 'steel' ], x + 0.28, x + 0.33, 0, 0.7, - 0.62 )
			C.paint( k( 'stool', '#c0392b' ), x - 0.05, x + 0.18, 0, 0.42, - 0.5 )
			C.paint( k( 'stool2', '#2f6fb0' ), x + 0.46, x + 0.68, 0, 0.42, - 0.5 )
		return
	if col == 'entrance':
		hole_wall( c, [ ( 0.06, 3.54, 0, 2.8 ) ], depth = 0.25 )
		frame( 0.06, 3.54, 0, 2.8, g[ 'aflat' ], g[ 'shopglass' ], 0.18, 0.06, 4, ( 2.25, ) )
		for i in range( 3 ):
			x = 0.35 + i * 1.0
			C.paint( k( f'poster{ i }', ( '#e23a4a', '#f4c542', '#2aa0a8' )[ i ] ), x, x + 0.5, 0.9, 1.7, - 0.15 )
			C.paint( g[ 'whiteframe' ], x + 0.08, x + 0.42, 1.0, 1.12, - 0.14 )
		C.paint( k( 'glowtube', '#ffffff' ), 0.1, 3.5, 2.7, 2.76, - 0.02 )
		return
	C.paint( g[ 'dark' ], 0, W, 0, H, - 0.4 )
	C.paint( c, 0, W, 0, 0.95, 0 )
	C.paint( alloy, 0, W, 0.95, H, - 0.02, lambda u, v: ( np.abs( ( u / 0.9 ) % 1 - 0.5 ) > 0.465 ) | ( v < 1.0 ) | ( np.abs( v - 2.3 ) < 0.03 ) | ( v > H - 0.1 ) )
	C.paint( k( 'bluepane', '#3a5a6c', glass = 1 ), 0, W, 0.95, H, - 0.05 )
	for i in range( 5 ):
		C.paint( k( f'epack{ ( i * 3 ) % 8 }', hues[ ( i * 3 ) % 8 ] ), 0.2 + i * 0.68, 0.55 + i * 0.68, 1.5, 2.25, - 0.046 )


NEW = {
	'castle': castle, 'haussmann': haussmann, 'mansard': mansard, 'shuttered': shuttered, 'ornate': ornate, 'terrace': terrace,
	'georgian': lambda col, rng: terrace( col, rng, True ), 'tenement': tenement, 'deco': deco, 'loft': loft, 'japan_flats': japan_flats,
	'japan_office': japan_office, 'slabs': slabs, 'pale': pale, 'shophouse': shophouse, 'house_brick': house_brick, 'house_japan': house_japan,
	'house_timber': house_timber, 'chalet': chalet, 'glass_fins': glass_fins, 'rough_brick': rough_brick,
	'mies': mies, 'piers_glass': piers_glass, 'ribbon': ribbon, 'white_brick': white_brick, 'granite': granite, 'brownstone': brownstone,
	'cast_iron': cast_iron, 'prewar': prewar, 'gothic': gothic, 'eggcrate': eggcrate, 'rockefeller': rockefeller, 'theatre': theatre,
	'victorian': victorian, 'edwardian': edwardian, 'marina': marina, 'sf_flats': sf_flats, 'sf_trim': sf_trim, 'paris_trim': paris_trim,
	'point_tower': point_tower, 'balcony_bands': balcony_bands, 'tokyo_office': tokyo_office, 'tokyo_trim': tokyo_trim, 'machiya': machiya,
	'south_beach': south_beach, 'miami_condo': miami_condo, 'miami_trim': miami_trim,
	'ldn_stucco': ldn_stucco, 'portland': portland, 'ldn_mansion': ldn_mansion, 'ldn_trim': ldn_trim,
	'ldn_brick': ldn_brick, 'ldn_villa': ldn_villa,
	'syd_terrace': syd_terrace,
	'cape_row': cape_row,
	'roma': roma, 'roma_grand': roma_grand, 'roma_trim': roma_trim,
	'wien': wien, 'eixample': eixample, 'gracht': gracht, 'fachwerk': fachwerk, 'lauben': lauben, 'portici': portici, 'gallarija': gallarija,
	'india_flats': india_flats, 'bombay_stone': bombay_stone, 'cp_white': cp_white, 'haveli': haveli, 'india_trim': india_trim,
	'latin_flats': latin_flats, 'casona': casona, 'bay_gable': bay_gable, 'conventillo': conventillo, 'americas_trim': americas_trim,
	'hk_flats': hk_flats, 'hk_estate': hk_estate, 'sg_shophouse': sg_shophouse, 'sg_hdb': sg_hdb, 'seoul_villa': seoul_villa, 'seoul_flats': seoul_flats, 'dxb_flats': dxb_flats, 'asia_trim': asia_trim,
	'chi_greystone': chi_greystone, 'chi_brick': chi_brick, 'chi_school': chi_school, 'chi_trim': chi_trim,
	'la_spanish': la_spanish, 'la_dingbat': la_dingbat, 'la_strip': la_strip, 'la_trim': la_trim,
	'lv_tower': lv_tower, 'lv_casino': lv_casino, 'lv_trim': lv_trim,
}
FOUR = [ 'ground', 'upper', 'upper2', 'entrance' ]
COLUMNS = { style: list( FOUR ) for style in [ *ck.STYLES, *NEW ] }
for style in ( 'haussmann', 'shuttered', 'ornate', 'terrace', 'georgian', 'tenement', 'deco', 'loft', 'japan_flats', 'pale', 'shophouse', 'japan_office',
	'brick_red', 'brick_brown', 'civic', 'masonry_cream', 'heritage_stone', 'brownstone', 'cast_iron', 'prewar', 'gothic', 'rockefeller', 'theatre' ):
	COLUMNS[ style ].append( 'top' )
# (A brownstone's is its ground floor with the door at the sidewalk, not a balcony.)
for style in ( 'haussmann', 'shuttered', 'ornate', 'georgian', 'tenement', 'deco', 'brownstone' ):
	COLUMNS[ style ].append( 'noble' )
for style in ( 'house_brick', 'house_siding', 'house_stucco', 'machiya' ):
	COLUMNS[ style ].append( 'garage' )
COLUMNS[ 'machiya' ].append( 'bay' )
for style in ( 'victorian', 'edwardian', 'marina' ):
	COLUMNS[ style ] += [ 'garage', 'bay' ]
COLUMNS[ 'sf_flats' ] += [ 'top', 'bay' ]
COLUMNS[ 'sf_trim' ].append( 'top' )
COLUMNS[ 'paris_trim' ].append( 'top' )
for style in ( 'tokyo_office', 'tokyo_trim', 'south_beach', 'miami_trim', 'fachwerk', 'lauben', 'portici', 'gallarija' ):
	COLUMNS[ style ].append( 'top' )
for style in ( 'ldn_stucco', 'portland', 'ldn_trim', 'syd_terrace', 'roma', 'roma_grand', 'roma_trim', 'wien', 'eixample', 'gracht' ):
	COLUMNS[ style ] += [ 'top', 'noble' ]
COLUMNS[ 'ldn_mansion' ] += [ 'top', 'bay' ]
COLUMNS[ 'ldn_brick' ] += [ 'top', 'noble' ]
COLUMNS[ 'ldn_villa' ].append( 'top' )
for style in ( 'chi_greystone', 'chi_brick' ):
	COLUMNS[ style ] += [ 'top', 'bay' ]
for style in ( 'chi_school', 'chi_trim', 'la_spanish', 'la_strip', 'la_trim', 'lv_trim' ):
	COLUMNS[ style ].append( 'top' )
for style in ( 'india_flats', 'bombay_stone', 'cp_white', 'haveli', 'india_trim' ):
	COLUMNS[ style ].append( 'top' )
for style in ( 'hk_flats', 'sg_shophouse', 'seoul_villa', 'dxb_flats', 'asia_trim' ):
	COLUMNS[ style ].append( 'top' )

# Four American cities' walls are in a file of their own, that shares this one's brushes.
with open( os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), 'walls_america.py' ) ) as america:
	exec( compile( america.read(), 'walls_america.py', 'exec' ) )
# So are Montreal's and Philadelphia's.
with open( os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), 'walls_north.py' ) ) as north:
	exec( compile( north.read(), 'walls_north.py', 'exec' ) )

for style in ( 'latin_flats', 'casona', 'americas_trim' ):
	COLUMNS[ style ].append( 'top' )
COLUMNS[ 'casona' ].append( 'noble' )
COLUMNS[ 'bay_gable' ].append( 'bay' )
COLUMNS[ 'cape_row' ].append( 'top' )


# (Shanghai's, Beijing's, Bangkok's and Cairo's.)
NEW.update( {
	'china_flats': china_flats, 'lilong': lilong, 'hutong': hutong, 'thai_shop': thai_shop, 'cairo_flats': cairo_flats,
	'cairo_brick': lambda col, rng: cairo_flats( col, rng, True ), 'khedivial': khedivial, 'cairo_old': cairo_old, 'east_trim': east_trim,
} )
for style in ( 'china_flats', 'lilong', 'hutong', 'thai_shop', 'cairo_flats', 'cairo_brick', 'khedivial', 'cairo_old', 'east_trim' ):
	COLUMNS[ style ] = [ *FOUR, 'top' ]


def old( style, col, rng ):

	"""A style of city-kit.py's, with what it couldn't have before: a top floor with a cornice, a garage."""
	if col == 'garage':
		garage( g[ 'tboards' if style == 'house_siding' else 'render' ] )
		return
	if style == 'shopfront' and not col.startswith( 'upper' ):
		hole_wall( g[ 'paint' ], [ ( 0.25, 3.35, 0, 2.7 ) ] )
		frame( 0.25, 3.35, 0 if col == 'entrance' else 0.45, 2.7, g[ 'dark_trim' ], g[ 'shopglass' ], 0.2, 0.08, 3 if col == 'entrance' else 2, ( 2.1, ) )
		if col == 'ground':
			C.paint( g[ 'dark_trim' ], 0.25, 3.35, 0, 0.45, - 0.1 )
		awning( 0.15, 3.45, 2.25, 2.62, 0.95, g[ 'awning_green' ] if col == 'entrance' else g[ 'awning_navy' ] )
		C.paint( g[ 'sign' ], 0.52, 3.08, 2.53, 2.82, 1.0 )
		return
	ck.build_tile( style, 'upper' if col == 'top' else col, rng )
	if not col.startswith( 'upper' ) and style.startswith( 'brick' ):
		C.paint( g[ 'dark_trim' ], 0.8, 2.8, 2.72, 2.91, 0.151 )
	if col == 'top':
		cornice( 2.9, 3.2, 0.4, g[ 'stone_trim' ], 4 )


# The lettering's drawn over the boards by walls.js: none here.
class _No:

	def __getattr__( self, name ):

		return _No()

	def __call__( self, *a, **kw ):

		return _No()

	def __setattr__( self, name, value ):

		pass


ck.bpy.data = _No()
ck.bpy.context = _No()


class _Parts( list ):

	def append( self, item ):

		pass


ck.PARTS = _Parts()


# --- shading ----------------------------------------------------------------------------------------

def shade( h ):

	"""How much sky each spot sees, more of it from above, with a little soft light from the upper left: from the depths alone."""
	small = h[ ::2, ::2 ]
	dirs, total, light = 14, 0.0, np.zeros_like( small )
	for i in range( dirs ):
		a = ( i + 0.5 ) / dirs * 2 * math.pi
		dx, dz = math.cos( a ), math.sin( a )
		weight = 0.55 + 0.45 * dz + 0.12 * max( 0, - dx )
		rise = np.zeros_like( small )
		for step in ( 1, 2, 4, 7, 12, 20, 32, 50 ):
			ox, oz = int( round( dx * step ) ), int( round( dz * step ) )
			if not ox and not oz:
				continue
			dist = math.hypot( ox * PX * 2, oz * PZ * 2 )
			# (Up the wall is toward row 0.)
			other = np.roll( np.roll( small, oz, 0 ), - ox, 1 )
			rise = np.maximum( rise, ( other - small ) / dist )
		light += weight * ( 1 - rise / np.sqrt( 1 + rise * rise ) )
		total += weight
	light = np.kron( light / total, np.ones( ( 2, 2 ), np.float32 ) )
	for axis in ( 0, 1 ):
		light = ( np.roll( light, 2, axis ) + np.roll( light, - 2, axis ) + 2 * np.roll( light, 1, axis ) + 2 * np.roll( light, - 1, axis ) + 3 * light ) / 9
	return light


def tile( style, col, seed ):

	global C
	C = Canvas()
	draw = NEW.get( style ) or ( lambda c, r: old( style, c, r ) )
	for dz in ( 1, - 1, 0 ):
		for dx in ( - 1, 1, 0 ):
			C.dx, C.dz = dx * W, dz * H
			low = col in ( 'ground', 'entrance', 'garage' )
			c = col
			if dz > 0:
				c = 'upper' if low else ( col if col != 'top' else None )
			elif dz < 0:
				c = None if low else ( 'upper' if col in ( 'top', 'noble' ) else col )
			if dx and not dz and col in ( 'entrance', 'garage' ):
				c = 'ground'
			if c:
				draw( c, random.Random( seed ) )
			else:
				C.paint( Kind( 'out', hexc( '#8f8c86' ) ) if dz < 0 else Kind( 'sky', ( 0.5, 0.5, 0.5 ) ), 0, W, 0, H, - 0.3 if dz > 0 else 0.0 )
	h = C.h
	light = shade( h )
	# A ledge catches the sky on its top edge; the bevel is what tells a frame from a drawn line.
	gx = np.gradient( h, axis = 1 ) / PX
	gz = - np.gradient( h, axis = 0 ) / PZ
	nx, nz = np.clip( - gx * 0.5, - 1.1, 1.1 ), np.clip( - gz * 0.5, - 1.1, 1.1 )
	inv = 1 / np.sqrt( 1 + nx * nx + nz * nz )
	nx, nz = nx * inv, nz * inv
	bevel = 1 + 0.26 * nz - 0.1 * nx
	dirt = 1 - 0.07 * noise( 4, 21, 5 ) * ( 1 - C.mask[ ..., 0 ] )
	for x0, x1, z in C.drip:
		d = z - Z
		streak = 0.6 + 0.8 * noise( 60, 5, 1 )[ M, : ][ None, : ]
		dirt = dirt - 0.13 * ( X > x0 ) * ( X < x1 ) * ( d > 0 ) * np.exp( - np.maximum( d, 0 ) * 3.2 ) * streak * ( 1 - C.mask[ ..., 0 ] )
	if col in ( 'ground', 'entrance', 'garage' ):
		dirt = dirt - 0.16 * np.exp( - np.maximum( Z, 0 ) * 5 )
	solid = 1 - C.mask[ ..., 0:1 ]
	colour = C.colour * ( ( light * 0.94 + 0.08 ) * bevel * dirt )[ ..., None ] * solid + C.colour * ( 0.35 + 0.65 * light[ ..., None ] ) * ( 1 - solid )
	cut = slice( M, M + S )
	colour = np.clip( colour[ cut, cut ], 0, 1 )
	return colour, C.mask[ cut, cut ], np.stack( ( nx, nz ), - 1 )[ cut, cut ]


def shrink( a, size ):

	n = a.shape[ 0 ] // size
	return a.reshape( size, n, size, n, - 1 ).mean( ( 1, 3 ) )


def encode( v ):

	return np.where( v <= 0.0031308, v * 12.92, 1.055 * np.maximum( v, 0 ) ** ( 1 / 2.4 ) - 0.055 )


def sheet( tiles, size ):

	columns = []
	grey = lambda a: np.repeat( a[ ..., None ], 3, - 1 )
	for colour, mask, normal in tiles:
		m, n = shrink( mask, size // 2 ), shrink( normal, size // 2 )
		columns.append( np.concatenate( [
			encode( shrink( colour, size ) ), grey( shrink( mask, size )[ ..., 0 ] ),
			grey( np.concatenate( [ n[ ..., 0 ] * 0.5 + 0.5, n[ ..., 1 ] * 0.5 + 0.5 ], 1 ) ),
			grey( np.concatenate( [ m[ ..., 1 ], m[ ..., 2 ] ], 1 ) ),
		], 0 ) )
	return Image.fromarray( ( np.clip( np.concatenate( columns, 1 ), 0, 1 ) * 255 + 0.5 ).astype( np.uint8 ) )


# The roofs' surfaces, in walls.js's ROOFING order: 1 on average is stored as half grey, so a roof's
# own colour can be laid over them.
ROOFS = [ 'gravel', 'shingle', 'zinc', 'clay', 'felt', 'paving', 'slate', 'dust' ]


def roofs():

	tiles = []
	for name in ROOFS:
		a = art( name )
		if name in ( 'gravel', 'felt', 'dust' ):
			a = 1 + ( a - 1 ) * 1.25
		tiles.append( Image.fromarray( ( np.clip( a * 0.42, 0, 1 ) ** ( 1 / 2.2 ) * 255 + 0.5 ).astype( np.uint8 ) ) )
	for size, quality in ( ( 512, 74 ), ( 256, 66 ) ):
		sheet = Image.new( 'RGB', ( size * len( tiles ), size ) )
		for i, tile_ in enumerate( tiles ):
			sheet.paste( tile_.resize( ( size, size ), Image.LANCZOS ), ( i * size, 0 ) )
		path = os.path.join( OUT, 'walls' if size == 512 else 'walls-small', 'roofs.webp' )
		sheet.save( path, 'WEBP', quality = quality, method = 6 )
		print( path, os.path.getsize( path ), flush = True )


def main():

	only = sys.argv[ 1 ].split( ',' ) if len( sys.argv ) > 1 else list( COLUMNS )
	for folder in ( 'walls', 'walls-small' ):
		os.makedirs( os.path.join( OUT, folder ), exist_ok = True )
	if only == [ 'roofs' ] or len( sys.argv ) < 2:
		roofs()
	if only == [ 'roofs' ]:
		return
	total = [ 0, 0 ]
	for style in only:
		kinds()
		seed = list( COLUMNS ).index( style ) * 31
		tiles = [ tile( style, col, seed + i ) for i, col in enumerate( COLUMNS[ style ] ) ]
		for i, ( folder, size, quality ) in enumerate( ( ( 'walls', 512, 66 ), ( 'walls-small', 256, 62 ) ) ):
			path = os.path.join( OUT, folder, f'{ style }.webp' )
			sheet( tiles, size ).save( path, 'WEBP', quality = quality, method = 6 )
			total[ i ] += os.path.getsize( path )
		print( style, COLUMNS[ style ], total, flush = True )


if __name__ == '__main__':

	main()
