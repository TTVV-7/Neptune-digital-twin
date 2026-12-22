import { Mesh } from 'three';
import { FrontCopies, frontMaterial, knockable, Shape } from './front-kit.js';
import { chance, WALK_UP } from './front-walls.js';

// The long cloth canopies from the doors of big old apartment houses to the kerb, on brass poles, with the house's
// number on the front and nothing else. Which houses have one is front-walls.js's.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 120, CANOPIES_TO = TOUCH ? 80 : 190;

// As built, LONG metres out from the wall; y 0 is the sidewalk.
const LONG = 5, HALF = 1.05, EAVES = 2.42, CROWN = 0.5, VALANCE = 0.3;
let kit = null;
function shape() {

	if ( kit ) return kit;
	const s = new Shape(), CLOTH = 0xffffff;
	const arch = TOUCH ? 4 : 7, at = i => { const t = i / arch * Math.PI; return [ - Math.cos( t ) * HALF, EAVES + Math.sin( t ) * CROWN ]; };
	for ( let i = 0; i < arch; i ++ ) {

		const [ x0, y0 ] = at( i ), [ x1, y1 ] = at( i + 1 );
		s.face( [ [ x0, y0, 0 ], [ x0, y0, LONG ], [ x1, y1, LONG ], [ x1, y1, 0 ] ], [ CLOTH, CLOTH ] );
		// (The front end, closed.)
		s.face( [ [ x0, EAVES, LONG ], [ x1, EAVES, LONG ], [ x1, y1, LONG ], [ x0, y0, LONG ] ], CLOTH );

	}
	// The valance hanging along its sides and across its front, its foot cut in scallops.
	const scallops = ( a, b, many ) => {

		for ( let i = 0; i < many; i ++ ) {

			const p = t => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ], [ x0, z0 ] = p( i / many ), [ xm, zm ] = p( ( i + 0.5 ) / many ), [ x1, z1 ] = p( ( i + 1 ) / many );
			s.face( [ [ x0, EAVES - VALANCE * 0.78, z0 ], [ xm, EAVES - VALANCE, zm ], [ x1, EAVES - VALANCE * 0.78, z1 ], [ x1, EAVES, z1 ], [ x0, EAVES, z0 ] ], CLOTH );

		}

	};
	for ( const k of [ - 1, 1 ] ) scallops( [ k * HALF, 0 ], [ k * HALF, LONG ], TOUCH ? 3 : 14 );
	scallops( [ - HALF, LONG ], [ HALF, LONG ], TOUCH ? 2 : 6 );
	// Its brass poles at the kerb, and the rails they carry.
	const BRASS = 0xb08d4c, UNDER = 0x4a4438, z = LONG - 0.12;
	s.own = true;
	for ( const k of [ - 1, 1 ] ) {

		s.turned( k * ( HALF - 0.04 ), z, TOUCH ? [ [ 0.03, 0 ], [ 0.03, EAVES ] ] : [ [ 0.075, 0 ], [ 0.07, 0.07 ], [ 0.03, 0.12 ], [ 0.03, EAVES ] ], BRASS, { sides: TOUCH ? 4 : 6 } );
		s.angle( [ k * ( HALF - 0.04 ), EAVES - 0.02, 0 ], [ k * ( HALF - 0.04 ), EAVES - 0.02, z ], 0.04, 0.04, UNDER );

	}
	for ( const at of TOUCH ? [ z ] : [ z, z - 1.55, z - 3.1 ] ) s.angle( [ - HALF + 0.04, EAVES - 0.02, at ], [ HALF - 0.04, EAVES - 0.02, at ], 0.04, 0.04, UNDER );
	return kit = s.geometry();

}

// Dark green, burgundy, navy and black, a few brown or grey.
const CLOTHS = [ 0x1d3d2c, 0x1d3d2c, 0x4f1822, 0x4f1822, 0x1b2745, 0x1b2745, 0x1a1a1c, 0x3a2b22, 0x3f4347 ];

// The digits, as strokes on a grid 2 wide and 4 high: lines through points.
const DIGITS = [
	[ [ 0.5, 0, 0, 0.7, 0, 3.3, 0.5, 4, 1.5, 4, 2, 3.3, 2, 0.7, 1.5, 0, 0.5, 0 ] ],
	[ [ 0.3, 3.3, 1.1, 4, 1.1, 0 ], [ 0.4, 0, 1.8, 0 ] ],
	[ [ 0, 3.2, 0.5, 4, 1.5, 4, 2, 3.2, 2, 2.6, 0, 0, 2, 0 ] ],
	[ [ 0, 3.5, 0.6, 4, 1.5, 4, 2, 3.3, 1.9, 2.6, 1.3, 2.15, 0.7, 2.15 ], [ 1.3, 2.15, 2, 1.6, 2, 0.7, 1.5, 0, 0.6, 0, 0, 0.6 ] ],
	[ [ 1.5, 0, 1.5, 4, 0, 1.3, 2, 1.3 ] ],
	[ [ 1.9, 4, 0.3, 4, 0.1, 2.2, 1, 2.5, 1.7, 2.2, 2, 1.3, 1.7, 0.4, 1, 0, 0, 0.4 ] ],
	[ [ 1.8, 3.6, 1.1, 4, 0.4, 3.5, 0, 2, 0, 0.8, 0.5, 0, 1.5, 0, 2, 0.8, 1.9, 1.8, 1.2, 2.3, 0.1, 1.7 ] ],
	[ [ 0, 4, 2, 4, 0.7, 0 ] ],
	[ [ 1, 2.2, 0.2, 2.9, 0.4, 3.8, 1, 4, 1.6, 3.8, 1.8, 2.9, 1, 2.2, 0, 1.2, 0.3, 0.2, 1, 0, 1.7, 0.2, 2, 1.2, 1, 2.2 ] ],
	[ [ 1.9, 2.3, 0.8, 1.7, 0.1, 2.2, 0, 3.2, 0.5, 4, 1.5, 4, 2, 3.2, 2, 2, 1.6, 0.5, 0.9, 0, 0.2, 0.4 ] ],
];

// A number written on a shape: its middle's bottom ( x, y, z ), how high, along `across` (a direction, level).
export function writeNumber( s, text, at, high, across, out, hex ) {

	const k = high / 4, step = 2.9 * k, w = k * 0.32, x0 = - ( text.length * step - 0.9 * k ) / 2;
	const spot = ( u, v ) => [ at[ 0 ] + across[ 0 ] * u + out[ 0 ] * 0.015, at[ 1 ] + v, at[ 2 ] + across[ 1 ] * u + out[ 1 ] * 0.015 ];
	[ ...text ].forEach( ( digit, i ) => {

		for ( const line of DIGITS[ digit ] ) for ( let j = 0; j + 3 < line.length; j += 2 ) {

			const u0 = x0 + i * step + line[ j ] * k, v0 = line[ j + 1 ] * k, u1 = x0 + i * step + line[ j + 2 ] * k, v1 = line[ j + 3 ] * k, l = Math.hypot( u1 - u0, v1 - v0 ), du = ( u1 - u0 ) / l * w * 0.7, dv = ( v1 - v0 ) / l * w * 0.7, nu = - ( v1 - v0 ) / l * w, nv = ( u1 - u0 ) / l * w;
			s.face( [ spot( u0 - du - nu, v0 - dv - nv ), spot( u1 + du - nu, v1 + dv - nv ), spot( u1 + du + nu, v1 + dv + nv ), spot( u0 - du + nu, v0 - dv + nv ) ], hex );

		}

	} );

}

/**
 * The canopies of a square's apartment houses, a part at a time (slices.js).
 * @param opts road( e, n, margin ) whether a street's there, built( e, n, but, margin ) a building, taken( e, n ) something else (a shop's front)
 */
export function* canopyParts( footprints, at, { road, built, taken = () => false, group, cells } ) {

	const copies = new FrontCopies( shape(), { size: CELL } ), numbers = new Map(), before = [], written = [];
	let count = 0;
	for ( const f of footprints ) {

		const door = f.front?.entrance;
		if ( ! door?.canopy ) continue;
		yield;
		const { e, n, heading } = door, ox = Math.sin( heading ), oy = Math.cos( heading ), rx = - oy, ry = ox;
		// Out to the kerb.
		let out = 0;
		for ( let d = 1; d < 9.5; d += 0.25 ) { if ( road( e + ox * d, n + oy * d, 0 ) ) { out = d; break; } if ( built( e + ox * d, n + oy * d, f, 0 ) ) break; }
		if ( out < 2.6 || taken( e + ox * 0.6, n + oy * 0.6 ) ) continue;
		const long = Math.min( 7.5, out - 0.45 ), y = Math.max( at( e + ox * 0.5, n + oy * 0.5 ), at( e + ox * long, n + oy * long ) ) + WALK_UP;
		const luck = i => chance( e, n, 80 + i ), hex = CLOTHS[ Math.floor( luck( 1 ) * CLOTHS.length ) ], wide = 0.92 + 0.22 * luck( 2 );
		copies.add( e, y, n, heading, 0, wide, 1, long / LONG, hex );
		// Its number: made up, the same every visit; on its front, and small on the valance either side.
		const text = String( Math.floor( luck( 4 ) < 0.7 ? 100 + luck( 5 ) * 880 : 10 + luck( 5 ) * 88 ) ), key = `${ Math.floor( e / 200 ) },${ Math.floor( n / 200 ) }`;
		if ( ! numbers.has( key ) ) numbers.set( key, new Shape() );
		// (In the scene's own frame: x is west.)
		const s = numbers.get( key ), first = s.position.length, spot = ( x, z ) => [ - ( e + rx * x + ox * z ), n + ry * x + oy * z ], front = spot( 0, long );
		writeNumber( s, text, [ front[ 0 ], y + EAVES + 0.07, front[ 1 ] ], 0.27, [ - rx, ry ], [ - ox, oy ], 0xe9e2cc );
		if ( ! TOUCH ) for ( const k of [ - 1, 1 ] ) { const side = spot( k * HALF * wide, long - 0.55 ); writeNumber( s, text, [ side[ 0 ], y + EAVES - VALANCE * 0.74, side[ 1 ] ], 0.17, k > 0 ? [ ox, - oy ] : [ - ox, oy ], [ - rx * k, ry * k ], 0xe9e2cc ); }
		written.push( { e, n, key, first, last: s.position.length, at: spot( 0, long - 0.12 ), hex } );
		before.push( [ e, n, heading, HALF * wide + 0.3, long ] );
		count ++;

	}

	const from = cells.length, meshes = new Map();
	yield* copies.building( group, cells, ! TOUCH, CANOPIES_TO );
	const drawn = cells.slice( from );
	for ( const [ key, s ] of numbers ) {

		const mesh = new Mesh( s.geometry(), frontMaterial() ), [ x, y ] = key.split( ',' ).map( Number );
		mesh.visible = false;
		cells.push( { mesh, range: TOUCH ? 40 : 80, half: 140, x: - ( x + 0.5 ) * 200, z: ( y + 0.5 ) * 200 } );
		group.add( mesh );
		meshes.set( key, mesh );

	}
	// Hit a pole and the whole of it goes, number and all.
	for ( const cell of drawn ) for ( let i = 0; i < cell.list.length / 9; i ++ ) {

		const one = written.find( w => w.e === cell.list[ i * 9 ] && w.n === cell.list[ i * 9 + 2 ] ), spots = meshes.get( one.key ).geometry.attributes.position, was = spots.array.slice( one.first, one.last );
		knockable( { cell, i, name: 'canopypole', geometry: kit, e: - one.at[ 0 ], n: one.at[ 1 ], hex: one.hex, also( gone ) { if ( gone ) spots.array.fill( 0, one.first, one.last ); else spots.array.set( was, one.first ); spots.needsUpdate = true; } } );

	}
	return { count, before };

}
