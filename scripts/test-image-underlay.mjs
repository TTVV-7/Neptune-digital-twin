// node --test scripts/test-image-underlay.mjs: an image underlay as plain data
// (src/image-underlay-design.js): a PNG's, JPEG's and WebP's pixels and dots per inch read from their
// headers; the room a project has for one; how it's made smaller to fit; a scan's width from its
// scale and dpi; calibrating by two points (the first stays put, turned or not); params made
// sensible; and get_project's summary without the picture.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { IMAGE_MAX_BYTES, MAX_SIDE, MIN_QUALITY, MIN_SIDE, QUALITY, calibrate, firstSide, fitSide, heightOf, imageBytes, imageCorners, imageInfo, imageOfSite, imageRoom, imageSummary, nextTry, normalizeImage, scanWidth, siteOfImage } from '../src/image-underlay-design.js';
import { LAYOUT_BYTES, ROOM_MARGIN } from '../src/cad-underlay-design.js';

const near = ( a, b, e = 1e-6 ) => assert.ok( Math.abs( a - b ) <= e, `${ a } ≈ ${ b }` );

function png( w, h, dpi = null ) {

	const chunk = ( type, data ) => {

		const head = Buffer.alloc( 4 );
		head.writeUInt32BE( data.length );
		return Buffer.concat( [ head, Buffer.from( type ), data, Buffer.alloc( 4 ) ] );

	};
	const ihdr = Buffer.alloc( 13 );
	ihdr.writeUInt32BE( w, 0 );
	ihdr.writeUInt32BE( h, 4 );
	ihdr.set( [ 8, 2, 0, 0, 0 ], 8 );
	const phys = Buffer.alloc( 9 );
	if ( dpi ) {

		phys.writeUInt32BE( Math.round( dpi / 0.0254 ), 0 );
		phys.writeUInt32BE( Math.round( dpi / 0.0254 ), 4 );
		phys[ 8 ] = 1;

	}

	return Buffer.concat( [ Buffer.from( [ 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a ] ), chunk( 'IHDR', ihdr ), ...dpi ? [ chunk( 'pHYs', phys ) ] : [], chunk( 'IDAT', deflateSync( Buffer.alloc( 4 ) ) ), chunk( 'IEND', Buffer.alloc( 0 ) ) ] );

}

function jpeg( w, h, { units = 1, density = 300, exif = false } = {} ) {

	const app0 = Buffer.from( [ 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, units, density >> 8, density & 0xff, density >> 8, density & 0xff, 0, 0 ] );
	const app1 = Buffer.from( [ 0xff, 0xe1, 0, 8, 0x45, 0x78, 0x69, 0x66, 0, 0 ] );
	const sof = Buffer.from( [ 0xff, 0xc2, 0, 17, 8, h >> 8, h & 0xff, w >> 8, w & 0xff, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1 ] );
	return Buffer.concat( [ Buffer.from( [ 0xff, 0xd8 ] ), app0, ...exif ? [ app1 ] : [], sof, Buffer.from( [ 0xff, 0xd9 ] ) ] );

}

function webp( kind, w, h ) {

	const body = Buffer.alloc( 30 );
	body.write( 'RIFF', 0 );
	body.write( 'WEBP', 8 );
	body.write( kind, 12 );
	if ( kind === 'VP8 ' ) {

		body.writeUInt16LE( w, 26 );
		body.writeUInt16LE( h, 28 );

	} else if ( kind === 'VP8L' ) {

		const bits = ( w - 1 ) | ( ( h - 1 ) << 14 );
		body[ 20 ] = 0x2f;
		body.writeUInt32LE( bits >>> 0, 21 );

	} else {

		body.writeUIntLE( w - 1, 24, 3 );
		body.writeUIntLE( h - 1, 27, 3 );

	}

	return body;

}

test( 'a PNG\'s, JPEG\'s and WebP\'s pixels and dots per inch from their headers', () => {

	assert.deepEqual( imageInfo( png( 2000, 1000 ) ), { type: 'png', width: 2000, height: 1000, dpi: null } );
	assert.deepEqual( imageInfo( png( 2480, 3508, 300 ) ), { type: 'png', width: 2480, height: 3508, dpi: 300 } );
	assert.deepEqual( imageInfo( jpeg( 4032, 3024 ) ), { type: 'jpeg', width: 4032, height: 3024, dpi: 300 } );
	assert.deepEqual( imageInfo( jpeg( 640, 480, { units: 2, density: 118 } ) ), { type: 'jpeg', width: 640, height: 480, dpi: 300 } );
	// Aspect only (units 0): no dpi; an Exif segment before the frame is passed over.
	assert.deepEqual( imageInfo( jpeg( 640, 480, { units: 0, density: 1, exif: true } ) ), { type: 'jpeg', width: 640, height: 480, dpi: null } );
	assert.deepEqual( imageInfo( webp( 'VP8 ', 1920, 1080 ) ), { type: 'webp', width: 1920, height: 1080, dpi: null } );
	assert.deepEqual( imageInfo( webp( 'VP8L', 1500, 700 ) ), { type: 'webp', width: 1500, height: 700, dpi: null } );
	assert.deepEqual( imageInfo( webp( 'VP8X', 5000, 3000 ) ), { type: 'webp', width: 5000, height: 3000, dpi: null } );
	assert.equal( imageInfo( Buffer.from( 'GIF89a.........................' ) ), null );
	assert.equal( imageInfo( Buffer.from( '%PDF-1.7' ) ), null );
	assert.equal( imageInfo( new Uint8Array( 0 ) ), null );

} );

test( 'the room a project has for an image: its 1 MB less the project and a margin, 600 kB at most', () => {

	assert.equal( imageRoom( 2000 ), IMAGE_MAX_BYTES );
	assert.equal( imageRoom( 600000 ), LAYOUT_BYTES - 600000 - ROOM_MARGIN );
	assert.equal( imageRoom( LAYOUT_BYTES ), 0 );

} );

test( 'made smaller to fit: quality first while it\'s nearly there, then its size, never under 256 px', () => {

	assert.equal( firstSide( 6000, 4000 ), MAX_SIDE );
	assert.equal( firstSide( 1200, 800 ), 1200 );
	assert.deepEqual( fitSide( 6000, 4000, 2048 ), [ 2048, 1365 ] );
	assert.deepEqual( fitSide( 800, 600, 2048 ), [ 800, 600 ], 'never made bigger' );
	// 10 % over: less quality.
	assert.deepEqual( nextTry( { side: 2048, quality: QUALITY }, 660000, 600000 ), { side: 2048, quality: 0.72 } );
	// Four times over: half the side, a little less.
	const smaller = nextTry( { side: 4096, quality: QUALITY }, 2400000, 600000 );
	assert.equal( smaller.quality, QUALITY );
	assert.ok( smaller.side < 2048 && smaller.side > 1800, `${ smaller.side }` );
	// At the least quality, nearly there: smaller.
	assert.ok( nextTry( { side: 1000, quality: MIN_QUALITY }, 620000, 600000 ).side < 1000 );
	// Down to MIN_SIDE, and then no more.
	assert.equal( nextTry( { side: 300, quality: MIN_QUALITY }, 6e6, 600000 ).side, MIN_SIDE );
	assert.equal( nextTry( { side: MIN_SIDE, quality: MIN_QUALITY }, 6e6, 600000 ), null );
	// A picture whose bytes go with its pixels comes in within a few tries.
	let attempt = { side: 4096, quality: QUALITY }, tries = 0;
	const bytesAt = a => a.side * a.side * 0.75 * a.quality * 0.5;
	while ( bytesAt( attempt ) > 500000 && tries < 16 ) {

		attempt = nextTry( attempt, bytesAt( attempt ), 500000 );
		tries ++;

	}

	assert.ok( bytesAt( attempt ) <= 500000 && tries <= 6, `${ tries } tries to ${ attempt.side } px at ${ attempt.quality }` );

} );

test( 'a scan\'s width: its pixels at its dpi, at its scale', () => {

	near( scanWidth( 1575, 200, 100 ), 20.0025 );
	// An A1 sheet (841 mm) scanned at 300 dpi at 1:200 is 168.2 m.
	near( scanWidth( Math.round( 841 / 25.4 * 300 ), 300, 200 ), 168.2, 0.02 );

} );

test( 'its corners and points on the site, turned', () => {

	const params = normalizeImage( { px: [ 2000, 1000 ], width: 100 } );
	assert.equal( heightOf( params ), 50 );
	assert.deepEqual( imageCorners( params, { east: 10, north: 20, heading: 0 } ), [ [ - 40, - 5 ], [ 60, - 5 ], [ 60, 45 ], [ - 40, 45 ] ] );
	// Turned 90° clockwise: its right is south.
	const [ e, n ] = siteOfImage( { east: 0, north: 0, heading: 90 }, [ 10, 0 ] );
	near( e, 0 );
	near( n, - 10 );
	const back = imageOfSite( { east: 3, north: 4, heading: 37 }, siteOfImage( { east: 3, north: 4, heading: 37 }, [ 12, - 7 ] ) );
	near( back[ 0 ], 12 );
	near( back[ 1 ], - 7 );

} );

test( 'calibrated by two points a known distance apart: scaled about the first, which stays put', () => {

	const params = normalizeImage( { px: [ 2000, 1000 ], width: 100 } );
	// Its points at 40 m west and east of its middle are really 40 m apart.
	const at = { east: 0, north: 0, heading: 0 };
	const c = calibrate( params, at, [ - 40, 0 ], [ 40, 0 ], 40 );
	assert.deepEqual( c, { east: - 20, north: 0, width: 50 } );
	// The first point is where it was.
	const a = siteOfImage( { ...at, east: c.east, north: c.north }, [ - 20, 0 ] );
	near( a[ 0 ], - 40 );
	// Turned and off the middle: the first point still stays put.
	const turned = { east: 15, north: - 8, heading: 30 };
	const p = siteOfImage( turned, [ 10, 12 ] ), q = siteOfImage( turned, [ - 22, 3 ] );
	const t = calibrate( params, turned, p, q, Math.hypot( 32, 9 ) * 2 );
	near( t.width, 200, 1e-3 );
	const moved = siteOfImage( { ...turned, east: t.east, north: t.north }, [ 20, 24 ] );
	near( moved[ 0 ], p[ 0 ], 1e-3 );
	near( moved[ 1 ], p[ 1 ], 1e-3 );
	// The same point twice, or no distance: nothing.
	assert.equal( calibrate( params, at, [ 1, 1 ], [ 1, 1 ], 5 ), null );
	assert.equal( calibrate( params, at, [ 0, 0 ], [ 1, 1 ], 0 ), null );

} );

test( 'params made sensible; its picture only a PNG, JPEG or WebP data URL', () => {

	const image = `data:image/webp;base64,${ Buffer.from( 'not really a webp' ).toString( 'base64' ) }`;
	const p = normalizeImage( { file: 'plan.png', image, px: [ 800, 600 ], width: 42, opacity: 0.5 } );
	assert.deepEqual( p, { file: 'plan.png', image, px: [ 800, 600 ], original: [ 800, 600 ], width: 42, opacity: 0.5 } );
	assert.equal( imageBytes( p ), 17 );
	const odd = normalizeImage( { image: 'javascript:alert(1)', px: [ - 1, 'x' ], width: - 4, opacity: 7 } );
	assert.deepEqual( odd, { file: 'image.png', image: '', px: [ 1, 1 ], original: [ 1, 1 ], width: 100, opacity: 1 } );
	assert.equal( normalizeImage( { image: 'data:image/svg+xml;base64,PHN2Zy8+' } ).image, '', 'no SVG (it could carry script)' );
	assert.equal( normalizeImage( {} ).opacity, 0.85 );
	assert.equal( normalizeImage( { opacity: 0 } ).opacity, 0.1 );

} );

test( 'get_project\'s summary: what it is and where, not its picture', () => {

	const item = { kind: 'image-underlay', name: 'aerial', east: 10, north: 5, heading: 90, up: null, params: { file: 'aerial.jpg', image: `data:image/jpeg;base64,${ 'A'.repeat( 4000 ) }`, px: [ 2048, 1365 ], original: [ 6000, 4000 ], width: 120, opacity: 0.7 } };
	const s = imageSummary( item );
	assert.deepEqual( s, { file: 'aerial.jpg', width: 120, height: 79.98, pixels: '2048 × 1365 (from 6000 × 4000)', metres_per_pixel: 0.0586, middle: { east: 10, north: 5 }, rotation: 90, opacity: 0.7, elevation: 'on the ground', extents: { east: [ - 29.99, 49.99 ], north: [ - 55, 65 ] }, kb: 3 } );
	assert.ok( ! JSON.stringify( s ).includes( 'AAAA' ) );

} );
