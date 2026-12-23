import { CylinderGeometry, ShapeUtils, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, bush, drum, part } from './rooftops.js';

// The squares made out of street, where the city lists them (city.street.plazas, from street-records.js): Broadway at Times
// Square, and on down to Union Square. Paved a kerb's height up between the sidewalks (layPlazas, called where the streets
// are shaped, build.js), with chairs and tables, benches, planters and people standing about (planPlazas: the
// things are streetlife.js's to put out, the people walkers.js's).
//
// A plaza: [ what it's laid with, x, y, x, y ... ] in dm, east and north. 0 dark planks of stone (Times Square's), 1 pale gravel.

// How far in from a kerb it starts (the sidewalk's own edge stays), and how high it lies over the ground.
const IN = 1.72, TOP = 0.342, DOWN = 0.3, STEP = 3;
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const cornersOf = ( [ , ...flat ] ) => Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ 2 * i ] / 10, flat[ 2 * i + 1 ] / 10 ] );
const within = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit;
	return hit;

};

const boxOf = ring => { let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity; for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); y0 = Math.min( y0, y ); x1 = Math.max( x1, x ); y1 = Math.max( y1, y ); } return [ x0, y0, x1, y1 ]; };

/** Whether a spot's on a plaza ( e, n ), or null where there are none. */
export function plazaTest( city ) {

	const plazas = ( city.street?.plazas ?? [] ).map( cornersOf ).map( ring => ( { ring, box: boxOf( ring ) } ) );
	if ( ! plazas.length ) return null;
	const grid = new Map();
	for ( const plaza of plazas ) for ( let x = Math.floor( plaza.box[ 0 ] / 50 ); x <= Math.floor( plaza.box[ 2 ] / 50 ); x ++ ) for ( let y = Math.floor( plaza.box[ 1 ] / 50 ); y <= Math.floor( plaza.box[ 3 ] / 50 ); y ++ ) {

		const key = x * 65536 + y;
		if ( grid.has( key ) ) grid.get( key ).push( plaza ); else grid.set( key, [ plaza ] );

	}
	return ( e, n ) => !! grid.get( Math.floor( e / 50 ) * 65536 + Math.floor( n / 50 ) )?.some( ( { ring, box: [ x0, y0, x1, y1 ] } ) => e > x0 && e < x1 && n > y0 && n < y1 && within( ring, e, n ) );

}

// A ring cut to a band: x (axis 0) or y (1) from `low` to `high`.
function band( ring, axis, low, high ) {

	for ( const [ at, sign ] of [ [ low, 1 ], [ high, - 1 ] ] ) {

		const out = [];
		for ( let i = 0; i < ring.length; i ++ ) {

			const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], va = ( a[ axis ] - at ) * sign, vb = ( b[ axis ] - at ) * sign;
			if ( va >= 0 ) out.push( a );
			if ( va >= 0 !== vb >= 0 ) { const t = va / ( va - vb ); out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] ); }

		}

		ring = out;
		if ( ring.length < 3 ) return [];

	}

	return ring;

}

/**
 * Their paving, into a sheet of pavement.js's with uv (m along the plaza and across it) and `laid`.
 * @param field pavement.js's streetField(), at the ground's height
 * @param keep pavement.js's: the part of a ring where a value's over 0
 */
export function layPlazas( plazas, { field, at, sheet, keep } ) {

	const edgeAt = ( x, y ) => { const q = field.near( x, y ); return q ? q.edge : 9; };
	const topAt = ( x, y ) => {

		// (Beside a street it meets the sidewalk, which lies by the street's height, not the ground's.)
		const own = at( x, y ) + TOP, q = field.near( x, y );
		return q ? own + Math.max( 0, field.height( q.s, x, y ) + 0.122 - own ) * Math.max( 0, Math.min( 1, ( 9 - q.edge ) / 5 ) ) : own;

	};
	for ( const plaza of plazas ) {

		const ring = cornersOf( plaza ), [ x0, y0, x1, y1 ] = boxOf( ring ), laid = plaza[ 0 ];
		const [ ux, uy ] = alongOf( ring ), spot = ( x, y, e ) => [ - x, topAt( x, y ), y, x * ux + y * uy, x * uy - y * ux, laid ];
		for ( let y = Math.floor( y0 / STEP ) * STEP; y < y1; y += STEP ) {

			const row = band( ring, 1, y, y + STEP );
			if ( row.length ) for ( let x = Math.floor( x0 / STEP ) * STEP; x < x1; x += STEP ) {

				const cell = band( row, 0, x, x + STEP );
				if ( cell.length < 3 ) continue;
				const valued = cell.map( ( [ x, y ] ) => [ x, y, edgeAt( x, y ) - IN ] );
				if ( valued.every( p => p[ 2 ] < 0 ) ) continue;
				const pieces = cell.length < 5 ? [ valued ] : ShapeUtils.triangulateShape( cell.map( p => new Vector2( ...p ) ), [] ).map( three => three.map( i => valued[ i ] ) );
				for ( const piece of pieces ) { const kept = keep( piece, p => p[ 2 ] ); if ( kept.length > 2 ) sheet.fan( kept.map( ( [ x, y ] ) => spot( x, y ) ) ); }

			}

		}

		// Its stone edge, down to the ground, where no sidewalk runs along it.
		const turn = Math.sign( ring.reduce( ( sum, [ x, y ], i ) => { const [ a, b ] = ring[ ( i + 1 ) % ring.length ]; return sum + x * b - a * y; }, 0 ) );
		ring.forEach( ( [ ax, ay ], i ) => {

			const [ bx, by ] = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( bx - ax, by - ay ), parts = Math.max( 1, Math.ceil( long / 2 ) );
			const nx = ( by - ay ) / long * turn, ny = - ( bx - ax ) / long * turn;
			for ( let k = 0; k < parts; k ++ ) {

				const p = [ k, k + 1 ].map( j => [ ax + ( bx - ax ) * j / parts, ay + ( by - ay ) * j / parts ] );
				if ( p.some( ( [ x, y ] ) => edgeAt( x, y ) < IN + 0.4 ) ) continue;
				const [ a, b ] = p.map( ( [ x, y ] ) => spot( x, y ) ), low = q => [ q[ 0 ], q[ 1 ] - TOP - DOWN, ...q.slice( 2 ) ];
				sheet.fan( [ low( a ), low( b ), b, a ], [ - nx, ny ] );

			}

		} );

	}

	return sheet;

}

// The way it runs: its longest edge's.
function alongOf( ring ) {

	let most = 0, way = [ 0, 1 ];
	ring.forEach( ( [ ax, ay ], i ) => { const [ bx, by ] = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( bx - ax, by - ay ); if ( long > most ) most = long, way = [ ( bx - ax ) / long, ( by - ay ) / long ]; } );
	return way;

}

// --- what stands on them ---------------------------------------------------------------------
const DARK = 0x26282b, STONE = 0x55575a;
let made = null;
// (Each on y = 0; a copy's own colour paints what's white.)
export const plazaKit = () => made ??= {
	// A folding café chair, its back at -z; a little round table; Times Square's long stone benches; a round tub of green.
	plazachair: mergeGeometries( [ box( 0.4, 0.035, 0.38, 0xffffff, 0, 0.44, 0 ), box( 0.4, 0.09, 0.025, 0xffffff, 0, 0.78, - 0.2 ), box( 0.4, 0.07, 0.025, 0xffffff, 0, 0.62, - 0.19 ),
		...[ - 0.185, 0.185 ].flatMap( x => [ box( 0.028, 0.87, 0.028, 0xffffff, x, 0, - 0.19 ), box( 0.028, 0.44, 0.028, 0xffffff, x, 0, 0.17 ) ] ) ] ),
	plazatable: mergeGeometries( [ drum( 0.36, 0.03, 0xffffff, 0, 0.7, 0, 14 ), drum( 0.025, 0.7, 0xffffff, 0, 0, 0, 6 ), drum( 0.21, 0.025, 0xffffff, 0, 0, 0, 10 ) ] ),
	stonebench: mergeGeometries( [ box( 1.05, 0.34, 5.6, STONE, 0, 0.1, 0 ), box( 0.85, 0.1, 5.3, DARK, 0, 0, 0 ), box( 0.5, 0.36, 1.9, 0x494b4e, 0.26, 0.44, - 1.8 ), ...[ - 1.9, - 0.2, 1.5 ].map( z => box( 1.056, 0.02, 0.03, 0x3a3c3e, 0, 0.43, z ) ) ] ),
	stoneblock: mergeGeometries( [ box( 0.75, 0.55, 1.15, 0x9c968b, 0, 0, 0 ), box( 0.66, 0.05, 1.06, 0xaaa499, 0, 0.55, 0 ) ] ),
	plazatub: mergeGeometries( [ part( new CylinderGeometry( 0.72, 0.52, 0.85, 14 ), 0xffffff, 0, 0.425, 0 ), drum( 0.64, 0.03, 0x33261a, 0, 0.84, 0, 14 ), bush( 0.52, 0x3f7a35, 0, 1.16, 0 ), bush( 0.34, 0x55913f, 0.36, 0.98, 0.14 ), bush( 0.32, 0x2f6a3a, - 0.32, 0.98, - 0.2 ), bush( 0.2, 0xd9486a, 0.12, 0.98, 0.46 ), bush( 0.2, 0xe8b830, - 0.26, 0.96, 0.4 ) ] ),
};

/**
 * What goes where on a city's plazas: { things: [ [ name, e, n, heading, colour, size ] ], stands: [ [ e, n, heading ] ] }.
 * @param built whether a spot's in a building; roadsNear( e, n, margin ) whether it's on a road
 */
export function planPlazas( city, { built = () => false, roadsNear = () => false } = {} ) {

	const things = [], stands = [];
	for ( const plaza of city.street?.plazas ?? [] ) {

		const ring = cornersOf( plaza ), [ laid ] = plaza, [ x0, y0, x1, y1 ] = boxOf( ring ), [ ux, uy ] = alongOf( ring ), way = Math.atan2( ux, uy );
		const own = hash( Math.round( x0 + y1 ), 3 ), seats = laid === 0 ? 0xb9202c : own < 0.4 ? 0x2f6a45 : own < 0.7 ? 0xe9e6dc : 0x3a5f8a, cloth = own < 0.5 ? 0xf0ead8 : 0x2f6a45, tub = laid === 0 ? 0x3a3c40 : 0x8f8a80;
		const clear = ( e, n, r ) => within( ring, e, n ) && ! built( e, n ) && ! roadsNear( e, n, 2.2 ) && [ [ r, 0 ], [ - r, 0 ], [ 0, r ], [ 0, - r ] ].every( ( [ x, y ] ) => within( ring, e + x, n + y ) && ! built( e + x, n + y ) );
		// (In rows along it, a spot every four or five metres, none quite in line.)
		const across = Math.hypot( x1 - x0, y1 - y0 ), mx = ( x0 + x1 ) / 2, my = ( y0 + y1 ) / 2;
		for ( let a = - across / 2; a < across / 2; a += 4.6 ) for ( let b = - across / 2; b < across / 2; b += 4.1 ) {

			const seed = Math.round( mx + a * 3 ) * 57 + Math.round( my + b * 7 ), da = a + ( hash( seed, 1 ) - 0.5 ) * 1.6, db = b + ( hash( seed, 2 ) - 0.5 ) * 1.4;
			const e = mx + ux * da + uy * db, n = my + uy * da - ux * db, roll = hash( seed, 4 );
			if ( e < x0 || e > x1 || n < y0 || n > y1 || ! clear( e, n, 1.5 ) ) continue;
			const table = laid === 0 ? 0.17 : 0.2, tubs = table + ( laid === 0 ? 0.045 : 0.11 ), stone = tubs + 0.05;
			if ( roll < table ) {

				things.push( [ 'plazatable', e, n, 0, seats ] );
				if ( laid && hash( seed, 5 ) < 0.55 ) things.push( [ 'umbrella', e, n, own * 6, cloth ] );
				const chairs = 2 + Math.floor( hash( seed, 6 ) * 2.4 ), turn = hash( seed, 7 ) * 6.28;
				for ( let k = 0; k < chairs; k ++ ) {

					const h = turn + k / chairs * 6.28 + ( hash( seed, 8 + k ) - 0.5 ) * 0.5, r = 0.72 + hash( seed, 12 + k ) * 0.25, ce = e + Math.sin( h ) * r, cn = n + Math.cos( h ) * r;
					things.push( [ 'plazachair', ce, cn, h + Math.PI + ( hash( seed, 16 + k ) - 0.5 ) * 0.5, seats ] );
					if ( hash( seed, 20 + k ) < 0.42 ) things.push( [ 'sitter', ce, cn, h + Math.PI, 0, 0.95 + hash( seed, 24 + k ) * 0.1 ] );

				}

			} else if ( roll < tubs ) things.push( [ 'plazatub', e, n, roll * 90, tub, 0.9 + hash( seed, 5 ) * 0.35 ] );
			else if ( roll < stone ) {

				if ( laid ) for ( const k of [ - 0.8, 0.8 ] ) things.push( [ 'stoneblock', e + ux * k, n + uy * k, way + hash( seed, k ) * 0.2 ] );
				else if ( clear( e + ux * 2.8, n + uy * 2.8, 1 ) && clear( e - ux * 2.8, n - uy * 2.8, 1 ) ) things.push( [ 'stonebench', e, n, way ] );

			} else if ( roll < stone + 0.02 ) things.push( [ 'bin', e, n, way ] );
			else if ( roll < ( laid ? 0.5 : 0.82 ) ) {

				// People: by themselves, or two to four of them turned to each other.
				const many = Math.max( 1, Math.round( hash( seed, 9 ) * ( laid ? 2.4 : 4 ) ) ), turn = hash( seed, 10 ) * 6.28;
				if ( many === 1 ) stands.push( [ e, n, turn ] );
				else for ( let k = 0; k < many; k ++ ) { const h = turn + k / many * 6.28, r = 0.55 + many * 0.09; stands.push( [ e + Math.sin( h ) * r, n + Math.cos( h ) * r, h + Math.PI + ( hash( seed, 30 + k ) - 0.5 ) * 1.6 ] ); }

			}

		}

	}

	return { things, stands };

}
