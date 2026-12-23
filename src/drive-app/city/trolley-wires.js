import { BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments } from 'three';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { box, drum } from './rooftops.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Trolleybus wires over the streets that have them (street-character.js's `trolley`: lines from the open
// map): two pairs, one over each side of the street, held up by a wire across it between posts at the
// kerbs every 34 m or so. They follow the game's own streets, those that lie along the lines.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 200;
// Seen from this far (m): a line's a pixel wide however far off it is, and a mile of them is a smear.
const TO = TOUCH ? 140 : 260;
const HIGH = 5.65, SPAN = 34, POST = 7.4;

// Whether a stretch of street lies along one of the lines: ( a, b: its ends ) => boolean.
function alongLines( lines ) {

	const grid = new Map(), SIDE = 60;
	const each = ( x0, y0, x1, y1, fn ) => { for ( let x = Math.floor( ( Math.min( x0, x1 ) - 12 ) / SIDE ); x <= Math.floor( ( Math.max( x0, x1 ) + 12 ) / SIDE ); x ++ ) for ( let y = Math.floor( ( Math.min( y0, y1 ) - 12 ) / SIDE ); y <= Math.floor( ( Math.max( y0, y1 ) + 12 ) / SIDE ); y ++ ) fn( `${ x },${ y }` ); };
	for ( const line of lines ) for ( let i = 2; i + 1 < line.length; i += 2 ) {

		const piece = [ line[ i - 2 ], line[ i - 1 ], line[ i ], line[ i + 1 ] ];
		each( ...piece, key => { if ( ! grid.has( key ) ) grid.set( key, [] ); grid.get( key ).push( piece ); } );

	}

	return ( ax, ay, bx, by ) => {

		const long = Math.hypot( bx - ax, by - ay ) || 1, ux = ( bx - ax ) / long, uy = ( by - ay ) / long, x = ( ax + bx ) / 2, y = ( ay + by ) / 2;
		return ( grid.get( `${ Math.floor( x / SIDE ) },${ Math.floor( y / SIDE ) }` ) ?? [] ).some( ( [ px, py, qx, qy ] ) => {

			const l = Math.hypot( qx - px, qy - py ) || 1, vx = ( qx - px ) / l, vy = ( qy - py ) / l;
			if ( Math.abs( ux * vy - uy * vx ) > 0.3 ) return false;
			const t = ( x - px ) * vx + ( y - py ) * vy;
			return t > - 6 && t < l + 6 && Math.abs( ( x - px ) * vy - ( y - py ) * vx ) < 8;

		} );

	};

}

let postMade = null;
const post = () => postMade ??= mergeGeometries( [ drum( 0.13, POST, 0xffffff, 0, 0, 0, 8 ), drum( 0.19, 0.3, 0xffffff, 0, 0, 0, 8 ), box( 0.1, 0.12, 0.1, 0xffffff, 0, POST, 0 ) ] );

/**
 * @param lines [ [ e, n, ... ] ], m
 * @param roads the city's; at the ground's height
 * @param group what they go in; squares streetlife.js's list of meshes to show when near
 * @param clear( e, n ) whether a post can stand there
 * @returns { wires (m of street), posts }
 */
export function buildTrolleyWires( lines, roads, at, group, squares, { clear = () => true } = {} ) {

	const count = { wires: 0, posts: 0 };
	if ( ! lines?.length ) return count;
	const under = alongLines( lines ), cells = new Map();
	const posts = new Copies( post(), paintedMaterial(), CELL );
	const line = ( ax, ay, az, bx, by, bz ) => {

		const key = `${ Math.floor( ( ax + bx ) / 2 / CELL ) },${ Math.floor( ( ay + by ) / 2 / CELL ) }`;
		if ( ! cells.has( key ) ) cells.set( key, [] );
		cells.get( key ).push( - ax, az, ay, - bx, bz, by );

	};

	for ( const [ road, width, kind, deck ] of roads ) {

		if ( kind === 'path' || width < 7 || ( Array.isArray( deck ) && deck.length ) || typeof deck === 'number' && deck ) continue;
		// Its wires: a pair 60 cm apart over each side (over the middle where it's narrow).
		const side = width > 9 ? Math.min( width / 2 - 2.1, 4.2 ) : 1.3;
		let left = 6, before = null;
		for ( let i = 2; i + 1 < road.length; i += 2 ) {

			const ax = road[ i - 2 ] / 10, ay = road[ i - 1 ] / 10, bx = road[ i ] / 10, by = road[ i + 1 ] / 10, long = Math.hypot( bx - ax, by - ay );
			if ( long < 0.5 || ! under( ax, ay, bx, by ) ) { before = null; left = 6; continue; }
			const ux = ( bx - ax ) / long, uy = ( by - ay ) / long, pieces = Math.max( 1, Math.round( long / 20 ) );
			for ( const across of [ - side - 0.3, - side + 0.3, side - 0.3, side + 0.3 ] ) {

				const ox = uy * across, oy = - ux * across;
				// (From where this street's last piece left off, so there's no gap at a bend.)
				let x = before ? before[ 0 ] + before[ 3 ] * across : ax + ox, y = before ? before[ 1 ] - before[ 2 ] * across : ay + oy, z = at( ax, ay ) + HIGH;
				for ( let k = 1; k <= pieces; k ++ ) {

					const t = k / pieces, ex = ax + ( bx - ax ) * t + ox, ey = ay + ( by - ay ) * t + oy, ez = at( ax + ( bx - ax ) * t, ay + ( by - ay ) * t ) + HIGH;
					line( x, y, z, ex, ey, ez );
					[ x, y, z ] = [ ex, ey, ez ];

				}

			}

			before = [ bx, by, ux, uy ];
			count.wires += long;
			for ( ; left < long; left += SPAN ) {

				const x = ax + ux * left, y = ay + uy * left, off = width / 2 + 0.55, ends = [ - 1, 1 ].map( s => [ x + uy * off * s, y - ux * off * s ] );
				if ( ! ends.every( ( [ e, n ] ) => clear( e, n ) ) ) continue;
				const [ [ e0, n0 ], [ e1, n1 ] ] = ends, g0 = at( e0, n0 ), g1 = at( e1, n1 ), low = at( x, y ) + HIGH + 0.12;
				// The wire across, sagging to the level part it's hung from; the posts it's tied to.
				const s0 = [ x - uy * ( side + 0.6 ), y + ux * ( side + 0.6 ) ], s1 = [ x + uy * ( side + 0.6 ), y - ux * ( side + 0.6 ) ];
				line( e0, n0, g0 + POST - 0.2, ...s0, low );
				line( ...s0, low, ...s1, low );
				line( ...s1, low, e1, n1, g1 + POST - 0.2 );
				for ( const [ e, n, g ] of [ [ e0, n0, g0 ], [ e1, n1, g1 ] ] ) { posts.add( e, g, n, 0, 0, 1, 1, 1, 0x4a5150 ); count.posts ++; }

			}

			left -= long;

		}

	}

	const material = new LineBasicMaterial( { color: 0x16191c, transparent: true, opacity: 0.8 } );
	for ( const [ key, list ] of cells ) {

		const geometry = new BufferGeometry(), [ cx, cy ] = key.split( ',' ).map( Number );
		geometry.setAttribute( 'position', new Float32BufferAttribute( list, 3 ) );
		const mesh = new LineSegments( geometry, material );
		mesh.name = 'trolley wires';
		mesh.visible = false;
		group.add( mesh );
		squares.push( { mesh, range: TO, half: CELL * 0.7, x: - ( cx + 0.5 ) * CELL, z: ( cy + 0.5 ) * CELL } );

	}

	posts.smash = 'lamp';
	posts.build( group, squares, false, TO );
	return count;

}
