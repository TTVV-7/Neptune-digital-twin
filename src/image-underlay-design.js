// An image underlay as plain data: a picture (a site plan screenshot, a scanned or photographed
// drawing, a marked-up sketch, an aerial photo) kept in a placed item's params and laid on the site
// at a scale. No three.js and no page, so Node tests and the MCP server (worker/drive/mcp-shapes.js)
// can import it; image-underlays.js draws it and its import card.
//
// The item's config: { kind: 'image-underlay', name, east, north, up, heading, params }: east and
// north are where the image's middle is on the site (metres east and north of the site point),
// heading turns it (degrees clockwise, as any item's), and up is null for an image draped on the
// ground or the level it lies flat at (m above the site point). params:
//   file: the file's name
//   image: the picture as a data URL (data:image/webp;base64,..., or png or jpeg), as kept: made
//          smaller in the browser to fit the project (below)
//   px: [ width, height ] the kept picture's pixels; original: [ width, height ] the file's
//   width: how wide it is on the ground (m); its height on the ground follows (heightOf)
//   opacity: 0.1 to 1
//
// A project saves at up to 1 MB (worker/drive/build.js), and there's nowhere else to keep a
// project's files (no blob store: the DWG cache's R2 bucket is optional and for converted DXFs), so
// the picture is kept in the layout itself, made small enough for the room the project has left
// (imageRoom: cad-underlay-design.js's underlayRoom, and IMAGE_MAX_BYTES at the most): its longest
// side MAX_SIDE px at most, re-encoded as WebP (JPEG where the browser can't, PNG for one with
// see-through parts it can't keep as WebP) at a quality, smaller and smaller until it fits
// (nextTry). One that doesn't fit even at MIN_SIDE is refused.

import { underlayRoom } from './cad-underlay-design.js';

export const IMAGE_KIND = 'image-underlay';
// The files taken, by name.
export const IMAGE_FILES = /\.(png|jpe?g|webp)$/i;
// The most (bytes, as saved) a picture takes in an empty project, and the sides (px) it's kept at.
export const IMAGE_MAX_BYTES = 600000;
export const MAX_SIDE = 4096;
export const MIN_SIDE = 256;
// Where it starts: this wide on the ground (m), this see-through.
export const DEFAULT_WIDTH = 100;
export const DEFAULT_OPACITY = 0.85;
// Quality it's encoded at first, and the least it's taken to before it's made smaller instead.
export const QUALITY = 0.82;
export const MIN_QUALITY = 0.55;
const DEG = Math.PI / 180;
const DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

// The room (bytes, as saved) a project of projectBytes (without this image, or the one it replaces)
// has for an image.
export function imageRoom( projectBytes ) {

	return Math.min( IMAGE_MAX_BYTES, underlayRoom( projectBytes ) );

}

// What's tried next when a picture at `side` px (its longest) and `quality` came out at `bytes`, over
// `target`: { side, quality } (quality first, down to MIN_QUALITY, while it's nearly there; else the
// side, by the square root of how far over it is, a little more), or null when it can't get smaller.
export function nextTry( { side, quality }, bytes, target ) {

	const over = bytes / Math.max( 1, target );
	if ( over < 1.35 && quality - 0.1 >= MIN_QUALITY - 1e-9 ) return { side, quality: round( quality - 0.1, 2 ) };
	const next = Math.floor( side / Math.sqrt( over ) * 0.94 );
	if ( side <= MIN_SIDE ) return null;
	return { side: Math.max( MIN_SIDE, Math.min( side - 1, next ) ), quality };

}

// The size (px) a picture w x h is first kept at: its own, its longest side MAX_SIDE at the most.
export function firstSide( w, h ) {

	return Math.min( MAX_SIDE, Math.max( w, h ) );

}

// w x h scaled so its longest side is `side` (never bigger than it is).
export function fitSide( w, h, side ) {

	const k = Math.min( 1, side / Math.max( w, h ) );
	return [ Math.max( 1, Math.round( w * k ) ), Math.max( 1, Math.round( h * k ) ) ];

}

// How wide (m) a scan is on the ground: its width in pixels at dpi, drawn at 1:ratio.
export function scanWidth( pixels, dpi, ratio ) {

	return pixels / dpi * 0.0254 * ratio;

}

// Its height on the ground (m), from its width and its picture's shape.
export function heightOf( params ) {

	const [ w, h ] = params.px;
	return params.width * h / Math.max( 1, w );

}

// --- reading a file's header ------------------------------------------------------------------------

// A PNG's, JPEG's or WebP's type, pixels and dots per inch (null when the file doesn't say) from its
// bytes, or null if it's none of them: { type, width, height, dpi }.
export function imageInfo( bytes ) {

	const b = bytes instanceof Uint8Array ? bytes : new Uint8Array( bytes );
	const u16 = i => ( b[ i ] << 8 ) | b[ i + 1 ];
	const u32 = i => ( ( b[ i ] << 24 ) >>> 0 ) + ( b[ i + 1 ] << 16 ) + ( b[ i + 2 ] << 8 ) + b[ i + 3 ];
	const tag = ( i, n = 4 ) => String.fromCharCode( ...b.subarray( i, i + n ) );
	if ( b.length >= 24 && b[ 0 ] === 0x89 && tag( 1, 3 ) === 'PNG' ) {

		let dpi = null;
		for ( let i = 8; i + 8 <= b.length; ) {

			const length = u32( i ), type = tag( i + 4 );
			if ( type === 'pHYs' && i + 17 <= b.length && b[ i + 16 ] === 1 ) dpi = Math.round( u32( i + 8 ) * 0.0254 );
			if ( type === 'IDAT' || type === 'IEND' ) break;
			i += 12 + length;

		}

		return { type: 'png', width: u32( 16 ), height: u32( 20 ), dpi };

	}

	if ( b.length >= 4 && b[ 0 ] === 0xff && b[ 1 ] === 0xd8 ) {

		let dpi = null;
		for ( let i = 2; i + 9 < b.length; ) {

			if ( b[ i ] !== 0xff ) return null;
			const marker = b[ i + 1 ];
			if ( marker === 0xff ) {

				i ++;
				continue;

			}

			if ( marker === 0xd8 || ( marker >= 0xd0 && marker <= 0xd7 ) || marker === 0x01 ) {

				i += 2;
				continue;

			}

			const length = u16( i + 2 );
			// JFIF's density: units 1 dots per inch, 2 per centimetre.
			if ( marker === 0xe0 && tag( i + 4, 5 ) === 'JFIF\0' ) {

				const units = b[ i + 11 ], x = u16( i + 12 );
				if ( x > 1 && units === 1 ) dpi = x;
				else if ( x > 1 && units === 2 ) dpi = Math.round( x * 2.54 );

			}

			// A start of frame (not DHT, JPG or DAC): its size.
			if ( marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc ) return { type: 'jpeg', width: u16( i + 7 ), height: u16( i + 5 ), dpi };
			i += 2 + length;

		}

		return null;

	}

	if ( b.length >= 30 && tag( 0 ) === 'RIFF' && tag( 8 ) === 'WEBP' ) {

		const chunk = tag( 12 );
		if ( chunk === 'VP8 ' ) return { type: 'webp', width: ( b[ 26 ] | ( b[ 27 ] << 8 ) ) & 0x3fff, height: ( b[ 28 ] | ( b[ 29 ] << 8 ) ) & 0x3fff, dpi: null };
		if ( chunk === 'VP8L' ) return { type: 'webp', width: 1 + ( ( ( b[ 22 ] & 0x3f ) << 8 ) | b[ 21 ] ), height: 1 + ( ( ( b[ 24 ] & 0xf ) << 10 ) | ( b[ 23 ] << 2 ) | ( ( b[ 22 ] & 0xc0 ) >> 6 ) ), dpi: null };
		if ( chunk === 'VP8X' ) return { type: 'webp', width: 1 + ( b[ 24 ] | ( b[ 25 ] << 8 ) | ( b[ 26 ] << 16 ) ), height: 1 + ( b[ 27 ] | ( b[ 28 ] << 8 ) | ( b[ 29 ] << 16 ) ), dpi: null };

	}

	return null;

}

// --- placing it ---------------------------------------------------------------------------------------

// A point of the image (u, v: metres right and up from its middle, as if it faced north) on the site.
export function siteOfImage( { east = 0, north = 0, heading = 0 }, [ u, v ] ) {

	const cos = Math.cos( heading * DEG ), sin = Math.sin( heading * DEG );
	return [ east + u * cos + v * sin, north - u * sin + v * cos ];

}

// The other way.
export function imageOfSite( { east = 0, north = 0, heading = 0 }, [ e, n ] ) {

	const cos = Math.cos( heading * DEG ), sin = Math.sin( heading * DEG );
	const de = e - east, dn = n - north;
	return [ de * cos - dn * sin, de * sin + dn * cos ];

}

// Its four corners on the site (bottom left, bottom right, top right, top left).
export function imageCorners( params, at ) {

	const w = params.width / 2, h = heightOf( params ) / 2;
	return [ [ - w, - h ], [ w, - h ], [ w, h ], [ - w, h ] ].map( p => siteOfImage( at, p ) );

}

// Calibrated by two points of it (a and b, where they are on the site now) that are `distance` (m)
// apart: { east, north, width } scaled about a, which stays where it is. null if a and b are the
// same point or the distance isn't one.
export function calibrate( params, at, a, b, distance ) {

	const now = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
	if ( ! ( now > 1e-6 ) || ! ( distance > 0 ) ) return null;
	const k = distance / now;
	const [ u, v ] = imageOfSite( at, a );
	const [ e, n ] = siteOfImage( { east: 0, north: 0, heading: at.heading }, [ u * k, v * k ] );
	return { east: round( a[ 0 ] - e ), north: round( a[ 1 ] - n ), width: round( params.width * k, 4 ) };

}

// --- params as saved ----------------------------------------------------------------------------------

// Params filled in and made sensible (kinds.js normalize). A picture that isn't a PNG, JPEG or WebP
// data URL is none (drawn as a grey sheet).
export function normalizeImage( p = {} ) {

	const pair = ( v, fallback ) => Array.isArray( v ) && v.length === 2 && v.every( x => Number.isFinite( x ) && x > 0 ) ? [ Math.round( v[ 0 ] ), Math.round( v[ 1 ] ) ] : fallback;
	const image = typeof p.image === 'string' && DATA_URL.test( p.image ) ? p.image : '';
	const px = pair( p.px, [ 1, 1 ] );
	return {
		file: typeof p.file === 'string' ? p.file : 'image.png',
		image,
		px,
		original: pair( p.original, px ),
		width: Number.isFinite( p.width ) && p.width > 0 ? Math.min( 100000, p.width ) : DEFAULT_WIDTH,
		opacity: Number.isFinite( p.opacity ) ? Math.max( 0.1, Math.min( 1, p.opacity ) ) : DEFAULT_OPACITY,
	};

}

export function saveImage( params ) {

	return normalizeImage( params );

}

// How many bytes the picture takes, decoded (from its base64).
export function imageBytes( params ) {

	const data = params.image.slice( params.image.indexOf( ',' ) + 1 );
	return Math.floor( data.length * 3 / 4 ) - ( data.endsWith( '==' ) ? 2 : data.endsWith( '=' ) ? 1 : 0 );

}

// --- what the MCP server says of it -------------------------------------------------------------------

// get_project's description of an image (its saved config), without the picture.
export function imageSummary( item ) {

	const params = normalizeImage( item.params );
	const at = { east: Number( item.east ) || 0, north: Number( item.north ) || 0, heading: Number( item.heading ) || 0 };
	const corners = imageCorners( params, at );
	const es = corners.map( c => c[ 0 ] ), ns = corners.map( c => c[ 1 ] );
	return {
		file: params.file,
		width: round( params.width ),
		height: round( heightOf( params ) ),
		pixels: `${ params.px[ 0 ] } × ${ params.px[ 1 ] }${ params.original[ 0 ] !== params.px[ 0 ] ? ` (from ${ params.original[ 0 ] } × ${ params.original[ 1 ] })` : '' }`,
		metres_per_pixel: round( params.width / params.px[ 0 ], 4 ),
		middle: { east: round( at.east ), north: round( at.north ) },
		rotation: round( at.heading ),
		opacity: params.opacity,
		elevation: item.up === null || item.up === undefined ? 'on the ground' : `flat at ${ round( item.up ) } m above the site point`,
		extents: { east: [ round( Math.min( ...es ) ), round( Math.max( ...es ) ) ], north: [ round( Math.min( ...ns ) ), round( Math.max( ...ns ) ) ] },
		kb: Math.round( imageBytes( params ) / 1000 ),
	};

}

function round( v, places = 3 ) {

	return Math.round( v * 10 ** places ) / 10 ** places;

}
