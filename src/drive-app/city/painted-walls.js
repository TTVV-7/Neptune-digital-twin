import { BufferGeometry, Color, Float32BufferAttribute, Mesh } from 'three';
import { paintedNear, paintedWalls, PLAIN } from './painted-walls-plan.js';
import { sheetMaterial } from './tokyo-signs.js';

// Bushwick's painted walls, and other streets' like them (painted-walls-plan.js): a coat of paint over the wall that's there, and
// murals on it. A street's worth in a few meshes, each drawn when near.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 110, TO = TOUCH ? 240 : 520, EDGE = 0.0012, TILE = 6;
// (How far off the wall the coat is, the pictures, the doors: walls have ledges and piers of their own.)
const COAT = 0.1, ART = 0.13, DOOR = 0.15;

let material = null;
const paint = () => material ??= sheetMaterial( 'ny-murals', '0.02 + signDark * 0.1' );

/** The painted walls of a place, as street things: see hung-signs.js, which this goes beside. */
export function buildPaintedWalls( city, at, group, squares ) {

	const half = ( city.size?.[ 0 ] ?? 2200 ) / 2;
	if ( ! city.origin || ! paintedNear( city.origin, half ).length ) return {};
	const cells = new Map(), colour = new Color(), walls = paintedWalls( city, half );
	let murals = 0;
	for ( const { a, b, long, out: [ oe, on ], high, coat, pictures, doors, foot } of walls ) {

		const ue = ( b[ 0 ] - a[ 0 ] ) / long, un = ( b[ 1 ] - a[ 1 ] ) / long;
		const key = `${ Math.floor( ( a[ 0 ] + b[ 0 ] ) / 2 / CELL ) },${ Math.floor( ( a[ 1 ] + b[ 1 ] ) / 2 / CELL ) }`;
		if ( ! cells.has( key ) ) cells.set( key, { position: [], normal: [], uv: [], color: [] } );
		const into = cells.get( key );
		// (Its foot goes with the ground; its top is level, from the wall's own ground as the building's is.)
		const grounds = [ 0, 0.5, 1 ].map( t => at( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ) ), base = Math.min( ...grounds );
		// A piece of it: from s0 to s1 along, y0 to y1 over its base, the picture's part of the sheet.
		const piece = ( s0, s1, y0, y1, off, [ u0, v0, u1, v1 ], [ r, g, bl ] ) => {

			for ( const [ s, t ] of [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 0 ], [ 1, 1 ], [ 0, 1 ] ] ) {

				const d = s ? s1 : s0;
				into.position.push( - ( a[ 0 ] + ue * d + oe * off ), base + ( t ? y1 : y0 ), a[ 1 ] + un * d + on * off );
				into.normal.push( - oe, 0, on );
				into.uv.push( s ? u1 : u0, t ? v1 : v0 );
				into.color.push( r, g, bl );

			}

		};

		const cell = n => [ n % 4 / 4, 0.75 - Math.floor( n / 4 ) / 4 ];
		const part = ( n, s0, t0, s1, t1 ) => { const [ x, y ] = cell( n ), w = 0.25 - EDGE * 2; return [ x + EDGE + s0 * w, y + EDGE + t0 * w, x + EDGE + s1 * w, y + EDGE + t1 * w ]; };
		const tint = colour.set( coat ).toArray();
		for ( let s = 0; s < long; s += TILE ) for ( let y = foot; y < high; y += TILE ) {

			const s1 = Math.min( long, s + TILE ), y1 = Math.min( high, y + TILE );
			piece( s, s1, y === foot ? foot - 0.5 : y, y1, COAT, part( PLAIN, 0, 0, ( s1 - s ) / TILE, ( y1 - y ) / TILE ), tint );

		}

		for ( const { from, size, up, pick } of pictures ) piece( from, from + size, up, up + size, ART, part( pick, 0, 0, 1, 1 ), [ 1, 1, 1 ] ), murals ++;
		for ( const s of doors ) {

			piece( s - 0.62, s + 0.62, foot, 2.42, DOOR, part( PLAIN, 0.1, 0.7, 0.3, 0.9 ), [ 0.03, 0.035, 0.045 ] );
			piece( s - 0.52, s + 0.52, foot + 0.04, 2.32, DOOR + 0.02, part( PLAIN, 0.1, 0.7, 0.3, 0.9 ), [ 0.12, 0.13, 0.15 ] );

		}

	}

	for ( const [ key, parts ] of cells ) {

		const geometry = new BufferGeometry(), [ x, y ] = key.split( ',' ).map( Number );
		for ( const [ name, size ] of [ [ 'position', 3 ], [ 'normal', 3 ], [ 'uv', 2 ], [ 'color', 3 ] ] ) geometry.setAttribute( name, new Float32BufferAttribute( parts[ name ], size ) );
		const mesh = new Mesh( geometry, paint() );
		mesh.name = 'painted walls';
		mesh.visible = false;
		mesh.receiveShadow = true;
		group.add( mesh );
		squares.push( { mesh, range: TO, half: CELL * 0.8, x: - ( x + 0.5 ) * CELL, z: ( y + 0.5 ) * CELL } );

	}

	return { murals };

}
