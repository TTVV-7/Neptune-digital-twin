// Flown high, the ground made simple. Past about three quarters of the draw range up, the haze has closed over the
// streets below: every tree and house of theirs was still fetched and built, 150 asks of our server a minute, for
// nobody to see. So up there the squares (outskirts.js) are neither asked for nor drawn, and the land is this:
// hills, shores and what grows there, a point every 500 m, in pieces of 20 km set round the ride wherever it goes
// (far.js's own country ends 30 km from where the drive began). A picture of heights does for 100 km of it.
import { buildFar, movedAt, openSea } from './far.js';
import * as SPACE from './land-cover.js';
import { readSite, wrapLon } from './records.js';

const R = 6371008.8, ELEVATION = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium', Z = 8;
// A piece's side and how far apart its points are (m). (One more row of points all round, let down a little, covers the joins.)
export const PIECE = 20000, SPACING = 500;
const HEM = 20;
// How far out it's laid (m), and how much further off it's let go.
export const WIDE = { small: 36000, large: 46000 };
const KEEP = 12000;
// far.js's country, where there is one, is this many pieces each way from the middle one.
const OWN = 1;
// Pictures and covers kept to be read again, how long (ms) before one that failed is asked for again, and
// how long between two pieces.
const KEPT = 24, AGAIN = 20000, EVERY = 60;

// Where the squares stop being drawn (of the draw range, m over the ground), and where they're drawn again coming down;
// from how high they're asked for again on the way down, and how fast (m/s) that is; how fast across the ground (m/s) no more are asked
// for (they'd be behind before they're built), from what height, and how fast they are again.
const HIGH = 0.75, LOW = 0.68, EARLY = 1.5, FALLING = 15, FAST = 250, FAST_FROM = 400, SLOWER = 210;

/**
 * Whether the ground's drawn simple just now: { high: the squares aren't drawn, asking: whether more are asked for }.
 */
// (falling: out of the plane, on its way down: where it lands is asked for at once.)
export function createSoaring() {

	const state = { high: false, asking: true };
	let was = null, sinking = 0, fast = false;
	return {
		state,
		update( { flying, falling = false, height = 0, speed = 0, range, dt } ) {

			if ( ! flying ) { was = null; sinking = 0; fast = false; return Object.assign( state, { high: false, asking: true } ); }
			if ( was !== null && dt > 0 ) sinking += ( ( was - height ) / dt - sinking ) * Math.min( 1, dt * 3 );
			was = height;
			state.high = height > range * ( state.high ? LOW : HIGH );
			fast = height > FAST_FROM && Math.abs( speed ) > ( fast ? SLOWER : FAST );
			state.asking = falling || ! fast && ( ! state.high || height < range * EARLY && sinking > FALLING );
			return state;

		},
	};

}

// How fast (m/s) it may fall at a height (m) over ground that isn't built yet, to give that time to be: a drop's 700 m/s
// would have it down in seconds.
export const easedFall = height => height > 1500 ? Infinity : Math.max( 40, height * 0.45 );

/**
 * The heights and cover of the piece ( i, j ) of the country, as buildFar takes them; null for open sea.
 * @param data place.js's city; picture( z, x, y ) => { width, data }, read( path ) => a site file's bytes
 */
export async function wideLand( data, i, j, { picture, read, space = true, seaUnder = 0.3 } ) {

	const [ lat0, lon0 ] = data.origin, cos = data.cos ?? Math.cos( lat0 * Math.PI / 180 ), across = 2 ** Z * 256;
	const columns = PIECE / SPACING + 3, rows = columns, west = ( i - 0.5 ) * PIECE - SPACING, north = ( j + 0.5 ) * PIECE + SPACING;
	const lonAt = c => lon0 + ( west + c * SPACING ) / ( R * cos ) * 180 / Math.PI, latAt = r => lat0 + ( north - r * SPACING ) / R * 180 / Math.PI;
	if ( Math.max( Math.abs( latAt( 0 ) ), Math.abs( latAt( rows - 1 ) ) ) > 84 ) return null;
	const xs = Array.from( { length: columns }, ( _, c ) => ( lonAt( c ) + 180 ) / 360 * across - 0.5 );
	const ys = Array.from( { length: rows }, ( _, r ) => ( 1 - Math.asinh( Math.tan( latAt( r ) * Math.PI / 180 ) ) / Math.PI ) / 2 * across - 0.5 );
	const pictures = new Map(), asks = [];
	for ( let x = Math.floor( xs[ 0 ] / 256 ); x <= Math.floor( ( xs[ columns - 1 ] + 1 ) / 256 ); x ++ ) for ( let y = Math.floor( ys[ 0 ] / 256 ); y <= Math.floor( ( ys[ rows - 1 ] + 1 ) / 256 ); y ++ )
		asks.push( picture( Z, ( x % 2 ** Z + 2 ** Z ) % 2 ** Z, y ).then( got => pictures.set( `${ x },${ y }`, got ) ) );
	const seen = space ? SPACE.landCover( { columns, rows, latAt, lonAt: c => wrapLon( lonAt( c ) ) }, { detail: 16, canopy: false, read } ).catch( () => null ) : null;
	await Promise.all( asks );
	const point = ( x, y ) => {

		const tx = Math.floor( x / 256 ), ty = Math.floor( y / 256 ), { width, data: d } = pictures.get( `${ tx },${ ty }` ), k = ( ( y - ty * 256 ) * width + x - tx * 256 ) * 4;
		return Math.min( 8900, d[ k ] * 256 + d[ k + 1 ] + d[ k + 2 ] / 256 - 32768 );

	};
	const cover = ( await seen )?.cover, moved = movedAt( data ), real = new Float32Array( columns * rows ), heights = new Float32Array( columns * rows );
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const x = Math.floor( xs[ c ] ), y = Math.floor( ys[ r ] ), ax = xs[ c ] - x, ay = ys[ r ] - y;
		real[ r * columns + c ] = ( point( x, y ) * ( 1 - ax ) + point( x + 1, y ) * ax ) * ( 1 - ay ) + ( point( x, y + 1 ) * ( 1 - ax ) + point( x + 1, y + 1 ) * ax ) * ay;

	}

	const open = openSea( { columns, rows, cover, real, seaUnder } );
	let land = false;
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c, sea = real[ i ] < seaUnder || open[ i ], hem = r === 0 || c === 0 || r === rows - 1 || c === columns - 1 ? HEM : 0;
		if ( ! sea ) land = true;
		heights[ i ] = sea ? - 4 : Math.max( 0.25, real[ i ] - moved( west + c * SPACING, north - r * SPACING ) - 1 ) - hem;

	}

	return land ? { columns, rows, spacing: SPACING, west, north, heights, cover } : null;

}

// How high a grid's land ( buildFar's ) is at a spot (m), or null off it.
export function heightOn( { columns, rows, spacing, west, north: top, heights }, east, north ) {

	const fx = ( east - west ) / spacing, fy = ( top - north ) / spacing;
	if ( ! ( fx >= 0 && fy >= 0 && fx <= columns - 1 && fy <= rows - 1 ) ) return null;
	const x = Math.min( columns - 2, Math.floor( fx ) ), y = Math.min( rows - 2, Math.floor( fy ) ), ax = fx - x, ay = fy - y, i = y * columns + x;
	return Math.max( 0, ( heights[ i ] * ( 1 - ax ) + heights[ i + 1 ] * ax ) * ( 1 - ay ) + ( heights[ i + columns ] * ( 1 - ax ) + heights[ i + columns + 1 ] * ax ) * ay );

}

/**
 * The pieces round the ride.
 * @param decode a picture's address => { width, data }; own() => far.js's country (its middle pieces are left to it), or null
 * @param look haze, snowLine, look, squares: buildFar's
 */
export function createWideLand( { data, scene, decode, own, small = false, space = true, read = readSite, build = buildFar, ...look } ) {

	const pieces = new Map(), kept = new Map(), reach = small ? WIDE.small : WIDE.large;
	let busy = false, gone = false, last = - Infinity;
	// Each asked for once while it's kept; one that failed not again for a while.
	const once = ( key, ask ) => {

		const had = kept.get( key );
		if ( had && ! ( had.failed && performance.now() - had.failed > AGAIN ) ) { kept.delete( key ); kept.set( key, had ); return had.answer; }
		const entry = { answer: ask(), failed: 0 };
		entry.answer.catch( () => { entry.failed = performance.now(); } );
		kept.set( key, entry );
		if ( kept.size > KEPT ) kept.delete( kept.keys().next().value );
		return entry.answer;

	};
	const from = {
		space,
		picture: ( z, x, y ) => once( `${ z }/${ x }/${ y }`, () => decode( `${ ELEVATION }/${ z }/${ x }/${ y }.png` ) ),
		read: path => once( path, async () => { const bytes = await read( path ); if ( ! bytes ) throw new Error( 'none' ); return bytes; } ),
	};
	const away = ( piece, east, north ) => Math.hypot( Math.max( 0, Math.abs( east - piece.i * PIECE ) - PIECE / 2 ), Math.max( 0, Math.abs( north - piece.j * PIECE ) - PIECE / 2 ) );
	const ours = ( i, j ) => ! ( own() && Math.max( Math.abs( i ), Math.abs( j ) ) <= OWN );

	async function make( piece ) {

		busy = true;
		try {

			const land = await wideLand( data, piece.i, piece.j, { ...from, seaUnder: own()?.seaUnder } );
			if ( gone || piece.dropped ) return;
			piece.state = 'ready';
			if ( ! land ) return;
			piece.land = land;
			piece.mesh = build( land, look );
			piece.mesh.name = 'wide land';
			piece.mesh.matrixAutoUpdate = false;
			scene.add( piece.mesh );

		} catch ( err ) {

			piece.failed = performance.now();
			console.warn( 'City Drive: no land further off', err?.message ?? err );

		} finally { busy = false; }

	}

	function drop( key, piece ) {

		piece.dropped = true;
		pieces.delete( key );
		if ( ! piece.mesh ) return;
		scene.remove( piece.mesh );
		piece.mesh.geometry.dispose();
		piece.mesh.material.dispose();

	}

	return {
		reach, pieces,
		// The simple land's height at a spot (m), null where it isn't laid.
		heightAt( east, north ) {

			const piece = pieces.get( `${ Math.round( east / PIECE ) },${ Math.round( north / PIECE ) }` );
			return piece?.state !== 'ready' ? null : piece.land ? heightOn( piece.land, east, north ) : 0;

		},
		// Each frame. wanted: whether more is laid (flying, or a long way out).
		update( { east, north, wanted } ) {

			const now = performance.now();
			if ( now - last < EVERY ) return;
			last = now;
			for ( const [ key, piece ] of [ ...pieces ] ) if ( away( piece, east, north ) > reach + KEEP || piece.failed && now - piece.failed > AGAIN || ! ours( piece.i, piece.j ) ) drop( key, piece );
			if ( busy || ! wanted ) return;
			const i0 = Math.round( east / PIECE ), j0 = Math.round( north / PIECE ), span = Math.ceil( reach / PIECE );
			let best = null, least = reach;
			for ( let i = i0 - span; i <= i0 + span; i ++ ) for ( let j = j0 - span; j <= j0 + span; j ++ ) {

				if ( ! ours( i, j ) || pieces.has( `${ i },${ j }` ) ) continue;
				const off = away( { i, j }, east, north );
				if ( off < least ) { least = off; best = { i, j, state: 'making' }; }

			}

			if ( ! best ) return;
			pieces.set( `${ best.i },${ best.j }`, best );
			make( best );

		},
		dispose() {

			gone = true;
			for ( const [ key, piece ] of [ ...pieces ] ) drop( key, piece );
			kept.clear();

		},
	};

}
