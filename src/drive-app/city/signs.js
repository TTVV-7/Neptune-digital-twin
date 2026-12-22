import { BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';

// The big lit screens of the few squares known for them (Times Square, where more people drop in than
// anywhere else): hung on the mapped buildings' own walls that face a street, with made-up adverts
// drawn here (nobody's brand), changing every few seconds. Four draw calls in all.

// lat, lon: the middle; reach: how far round it (m) walls carry screens; share: how many of the walls.
export const SIGN_PLACES = [
	{ id: 'times-square', lat: 40.7578, lon: - 73.98565, reach: 270, share: 0.85 },
	{ id: 'shibuya', lat: 35.6595, lon: 139.7005, reach: 130, share: 0.7 },
	{ id: 'dotonbori', lat: 34.66873, lon: 135.50135, reach: 120, share: 0.6 },
	{ id: 'piccadilly', lat: 51.51, lon: - 0.1347, reach: 55, share: 0.6 },
];

const WORDS = [
	[ 'WORLD DRIVE', '#ff2d55', '#ffcf33' ], [ 'DRIFT', '#101018', '#36f1cd' ], [ 'BOOST', '#ff6a00', '#fff3d6' ], [ 'PIZZA', '#c81d25', '#fff1c9' ],
	[ 'SHOWTIME', '#2b0a3d', '#ff9ff3' ], [ 'MOON TOURS', '#0b1b3a', '#dfe9ff' ], [ 'SODA', '#00a6fb', '#ffffff' ], [ 'OPEN LATE', '#111111', '#ffe600' ],
	[ 'ENCORE', '#6a040f', '#ffba08' ], [ 'TACOS', '#0a9396', '#ffe8b6' ], [ 'NEW KICKS', '#f8f9fa', '#e5383b' ], [ 'JAZZ', '#1d3557', '#f1faee' ],
	[ 'MARS OR BUST', '#9c2c13', '#ffdcc2' ], [ 'HOTEL', '#240046', '#c77dff' ], [ 'ARCADE', '#031d44', '#04e762' ], [ 'GO GO GO', '#f72585', '#ffffff' ],
];
const TILES = 4;

// The adverts, 4 by 4 on one picture.
function advertPicture( size ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = size;
	const c = canvas.getContext( '2d' ), t = size / TILES;
	WORDS.forEach( ( [ words, back, front ], i ) => {

		c.save();
		c.translate( i % TILES * t, Math.floor( i / TILES ) * t );
		c.beginPath(); c.rect( 0, 0, t, t ); c.clip();
		c.fillStyle = back; c.fillRect( 0, 0, t, t );
		c.fillStyle = front;
		c.globalAlpha = 0.16;
		// A different pattern behind each: rays, dots, bars or rings.
		for ( let k = 0; k < 12; k ++ ) {

			c.beginPath();
			if ( i % 4 === 0 ) { c.moveTo( t / 2, t * 1.1 ); c.arc( t / 2, t * 1.1, t * 1.6, k * Math.PI / 6, k * Math.PI / 6 + 0.26 ); }
			else if ( i % 4 === 1 ) c.arc( ( k % 4 + 0.5 ) * t / 4, ( Math.floor( k / 4 ) + 0.5 ) * t / 3, t * 0.09, 0, 7 );
			else if ( i % 4 === 2 ) c.rect( k * t / 6 - t / 4, 0, t / 14, t );
			else { c.arc( t / 2, t / 2, t * ( 0.08 + k * 0.07 ), 0, 7 ); c.lineWidth = t * 0.02; c.strokeStyle = front; c.stroke(); continue; }
			c.fill();

		}

		c.globalAlpha = 1;
		c.textAlign = 'center'; c.textBaseline = 'middle';
		const lines = words.split( ' ' );
		const most = Math.min( t * 0.6 / lines.length, t * 0.32 );
		lines.forEach( ( line, n ) => {

			c.font = `900 ${ most }px system-ui, sans-serif`;
			const wide = c.measureText( line ).width, fit = Math.min( most, most * t * 0.74 / wide );
			c.font = `900 ${ fit }px system-ui, sans-serif`;
			c.fillText( line, t / 2, t / 2 + ( n - ( lines.length - 1 ) / 2 ) * most * 1.02 );

		} );
		c.restore();

	} );
	return canvas;

}

// The screens for a city record: null where it's not one of the places. footprints: build.js's (each
// building's ring and heights); built( east, north ): in a building; road( east, north, margin ): on
// a street; small: a phone's (a smaller picture). Answers { group, count, update( seconds ) }.
export function buildSigns( data, { footprints, built, road, small = false } ) {

	const [ lat0, lon0 ] = data.origin, cos = data.cos ?? Math.cos( lat0 * Math.PI / 180 );
	const half = data.size[ 0 ] / 2, screens = [];
	for ( const place of SIGN_PLACES ) {

		const e = ( place.lon - lon0 ) * Math.PI / 180 * 6371008.8 * cos, n = ( place.lat - lat0 ) * Math.PI / 180 * 6371008.8;
		if ( Math.abs( e ) > half || Math.abs( n ) > half ) continue;
		for ( const f of footprints ) screens.push( ...screensOn( f, e, n, place, built, road ) );

	}

	if ( ! screens.length ) return null;
	const picture = advertPicture( small ? 1024 : 2048 );
	const group = new Group();
	group.name = 'signs';
	const sets = [ 0, 1, 2 ].map( which => {

		const map = new CanvasTexture( picture );
		map.colorSpace = SRGBColorSpace;
		map.wrapS = map.wrapT = RepeatWrapping;
		map.anisotropy = 4;
		// (Lit by themselves, day and night; a little over white, so they glow after dark.)
		const mesh = new Mesh( quads( screens.filter( ( _, i ) => i % 3 === which ), 0.45, true ), new MeshBasicMaterial( { map, color: 0xffffff } ) );
		mesh.name = 'signs';
		group.add( mesh );
		return map;

	} );
	const frames = new Mesh( boxes( screens ), new MeshStandardMaterial( { color: 0x17181b, roughness: 0.7 } ) );
	frames.name = 'sign-frames';
	group.add( frames );
	return {
		group, count: screens.length,
		// Each set steps on to its next advert in turn.
		update( seconds ) {

			sets.forEach( ( map, i ) => {

				const step = Math.floor( ( seconds + i * 2.3 ) / 7 ) + i * 5;
				map.offset.set( step % TILES / TILES, - Math.floor( step / TILES ) % TILES / TILES );

			} );

		},
	};

}

// The screens on one building's walls: { x, y (its middle, m), ux, uy (along), nx, ny (out), wide, low, high, tile }.
function screensOn( f, e, n, place, built, road ) {

	const out = [], ring = f.p, base = f.foot ?? 0, tall = f.top;
	if ( ! ( tall - base > 7 ) || Math.hypot( ring[ 0 ].x - e, ring[ 0 ].y - n ) > place.reach + 60 ) return out;
	for ( let i = 0; i < ring.length; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( b.x - a.x, b.y - a.y );
		const mx = ( a.x + b.x ) / 2, my = ( a.y + b.y ) / 2;
		if ( long < 7 || Math.hypot( mx - e, my - n ) > place.reach ) continue;
		const ux = ( b.x - a.x ) / long, uy = ( b.y - a.y ) / long;
		// Which side's outside, and whether it looks onto a street and not another wall.
		let nx = uy, ny = - ux;
		if ( built( mx + nx * 0.7, my + ny * 0.7 ) ) { nx = - nx; ny = - ny; }
		if ( [ 0.7, 5, 9 ].some( d => built( mx + nx * d, my + ny * d ) ) || ! [ 6, 12, 18 ].some( d => road( mx + nx * d, my + ny * d, 0.5 ) ) ) continue;
		// (A wall's own number: the same screens there every time.)
		const seed = Math.abs( Math.round( mx * 7.3 ) * 31 + Math.round( my * 5.1 ) * 17 );
		if ( seed % 100 >= place.share * 100 ) continue;
		const across = Math.max( 1, Math.round( long / 22 ) ), room = long / across;
		for ( let k = 0; k < across; k ++ ) {

			let low = base + 5.5;
			for ( let level = 0; level < 3; level ++ ) {

				const pick = ( seed + k * 13 + level * 29 ) % 97;
				const wide = Math.min( room - 1.2, 20 ), high = Math.min( wide * [ 0.6, 1, 0.8, 1.35 ][ pick % 4 ], 24, tall - low - 1 );
				if ( wide < 5 || high < 3.5 || low > base + 48 ) break;
				const at = ( k + 0.5 ) * room;
				out.push( { x: a.x + ux * at, y: a.y + uy * at, ux, uy, nx, ny, wide, low, high, tile: pick % ( TILES * TILES ) } );
				low += high + 1.4;
				// (Not every wall is covered to the top.)
				if ( pick % 5 === 0 ) break;

			}

		}

	}

	return out;

}

// A flat panel for each screen, `off` m out from its wall, each showing its own tile of the picture.
function quads( screens, off ) {

	const position = [], uv = [], normal = [];
	for ( const s of screens ) {

		// Left to right as seen from the street: along the wall, whichever way round it was drawn.
		const flip = s.ux * s.ny - s.uy * s.nx < 0 ? 1 : - 1, hx = s.ux * s.wide / 2 * flip, hy = s.uy * s.wide / 2 * flip;
		const x = s.x + s.nx * off, y = s.y + s.ny * off, top = s.low + s.high;
		const L = [ x - hx, y - hy ], R = [ x + hx, y + hy ];
		const corners = [ [ L, s.low ], [ R, s.low ], [ R, top ], [ L, s.low ], [ R, top ], [ L, top ] ];
		const u0 = s.tile % TILES / TILES, v0 = 1 - ( Math.floor( s.tile / TILES ) + 1 ) / TILES;
		// (The advert's cut to the screen's shape, not stretched much.)
		const shape = s.wide / s.high, cu = Math.min( 1, Math.max( 0.8, shape ) ), cv = Math.min( 1, Math.max( 0.62, 1 / shape ) );
		const us = [ 0, 1, 1, 0, 1, 0 ], vs = [ 0, 0, 1, 0, 1, 1 ];
		corners.forEach( ( [ p, h ], i ) => {

			position.push( p[ 0 ], h, - p[ 1 ] );
			normal.push( s.nx, 0, - s.ny );
			uv.push( u0 + ( 0.5 + ( us[ i ] - 0.5 ) * cu * 0.98 ) / TILES, v0 + ( 0.5 + ( vs[ i ] - 0.5 ) * cv * 0.98 ) / TILES );

		} );

	}

	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	g.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	g.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
	return g;

}

// The dark box each screen's face stands on: its four edges (the face covers the front, the wall the back).
function boxes( screens ) {

	const position = [], normal = [];
	const face = ( a, b, c, d, n ) => { for ( const p of [ a, b, c, a, c, d ] ) { position.push( ...p ); normal.push( ...n ); } };
	for ( const s of screens ) {

		const flip = s.ux * s.ny - s.uy * s.nx < 0 ? 1 : - 1, ax = s.ux * flip, ay = s.uy * flip, w = s.wide / 2 + 0.25;
		const at = ( along, out, h ) => [ s.x + ax * along + s.nx * out, h, - ( s.y + ay * along + s.ny * out ) ];
		const lo = s.low - 0.25, hi = s.low + s.high + 0.25, o = 0.42, N = [ s.nx, 0, - s.ny ];
		face( at( - w, o, lo ), at( w, o, lo ), at( w, o, hi ), at( - w, o, hi ), N );
		face( at( - w, 0, hi ), at( - w, o, hi ), at( w, o, hi ), at( w, 0, hi ), [ 0, 1, 0 ] );
		face( at( - w, o, lo ), at( - w, 0, lo ), at( w, 0, lo ), at( w, o, lo ), [ 0, - 1, 0 ] );
		face( at( w, o, lo ), at( w, 0, lo ), at( w, 0, hi ), at( w, o, hi ), [ ax, 0, - ay ] );
		face( at( - w, 0, lo ), at( - w, o, lo ), at( - w, o, hi ), at( - w, 0, hi ), [ - ax, 0, ay ] );

	}

	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	g.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	return g;

}
