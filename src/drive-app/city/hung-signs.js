import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
import { ASIA_SIGNS } from './asia-signs.js';
import { blade, board as boardAt } from './tokyo-signs.js';
import { BLADE, BOARD, signedNear, signsAlong, topsOf } from './hung-signs-plan.js';

// The signs up the walls of Koreatown, Chinatown and Flushing (hung-signs-plan.js), lit after dark: lit boxes, a street's worth
// in a few meshes, each drawn when near.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 90, TO = TOUCH ? 190 : 420, THICK = 0.11, DARK = 0.1;

/**
 * @param city the place's ( buildings, origin ); at the ground's height
 * @param group what they go in; squares streetlife.js's list of meshes to show when near
 * @returns { hungSigns } how many
 */
export function buildHungSigns( city, at, group, squares, { built } ) {

	const half = ( city.size?.[ 0 ] ?? 2200 ) / 2, streets = city.origin ? signedNear( city.origin, half ) : [];
	if ( ! streets.length ) return {};
	const topAt = topsOf( city.buildings );
	// (Squares of a sheet's signs, whichever streets they're on.)
	const cells = new Map();
	let count = 0;
	for ( const street of streets ) {

		const signs = signsAlong( street, city.origin, half, built, topAt, TOUCH ? 3 : 9 );
		count += signs.length;
		for ( const { board, pick, e, n, up, out: [ oe, on ] } of signs ) {

			const key = `${ street.sheet },${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
			if ( ! cells.has( key ) ) cells.set( key, { position: [], normal: [], uv: [], color: [] } );
			const into = cells.get( key ), foot = at( e, n ) + up;
			// A face: its middle ( from the wall's spot: so far out, so far along it ), the way it looks, how wide and tall, its picture (or none: a dark side).
			const face = ( o, a, [ fe, fn ], wide, tall, y, picture ) => {

				const ce = e + oe * o - on * a, cn = n + on * o + oe * a, re = - fn * wide / 2, rn = fe * wide / 2;	// (To the right of who looks at it.)
				const [ u0, v0, u1, v1 ] = picture ?? [ 0.38, 0.99, 0.38, 0.99 ], shade = picture ? 1 : DARK;
				for ( const [ s, t ] of [ [ - 1, 0 ], [ 1, 0 ], [ 1, 1 ], [ - 1, 0 ], [ 1, 1 ], [ - 1, 1 ] ] ) {

					into.position.push( - ( ce + re * s ), y + tall * t, cn + rn * s );
					into.normal.push( - fe, 0, fn );
					into.uv.push( s < 0 ? u0 : u1, t ? v1 : v0 );
					into.color.push( shade, shade, shade );

				}

			};
			if ( board ) {

				const [ wide, tall ] = BOARD;
				face( 0.24, 0, [ oe, on ], wide, tall, foot, boardAt( pick ) );
				for ( const s of [ - 1, 1 ] ) face( 0.12, s * wide / 2, [ - on * s, oe * s ], 0.24, tall, foot );

			} else {

				const [ wide, tall ] = BLADE, mid = 0.2 + wide / 2, picture = blade( pick );
				for ( const s of [ - 1, 1 ] ) face( mid, s * THICK, [ - on * s, oe * s ], wide, tall, foot, picture );
				face( mid + wide / 2, 0, [ oe, on ], THICK * 2, tall, foot );
				face( mid - wide / 2, 0, [ - oe, - on ], THICK * 2, tall, foot );
				// (The two irons it hangs by.)
				for ( const t of [ 0.35, tall - 0.4 ] ) for ( const s of [ - 1, 1 ] ) face( 0.1, s * 0.02, [ - on * s, oe * s ], 0.2, 0.06, foot + t );

			}

		}

	}

	for ( const [ key, parts ] of cells ) {

		const geometry = new BufferGeometry(), [ sheet, x, y ] = key.split( ',' ).map( ( v, i ) => i ? Number( v ) : v );
		for ( const [ name, size ] of [ [ 'position', 3 ], [ 'normal', 3 ], [ 'uv', 2 ], [ 'color', 3 ] ] ) geometry.setAttribute( name, new Float32BufferAttribute( parts[ name ], size ) );
		const mesh = new Mesh( geometry, ASIA_SIGNS[ sheet ]() );
		mesh.name = 'hung signs';
		mesh.visible = false;
		group.add( mesh );
		squares.push( { mesh, range: TO, half: CELL * 0.75, x: - ( x + 0.5 ) * CELL, z: ( y + 0.5 ) * CELL } );

	}

	return { hungSigns: count };

}
