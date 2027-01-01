import { Box3 } from 'three';

// What stands behind buildings isn't drawn. From a downtown street most of what's near enough to be seen
// isn't: the next block's yards, the roofs over there, a landmark eight blocks away. This keeps the map's
// buildings as a grid of how high each square of it is filled, and looks along it from the camera to the top
// of each thing; one that can't be seen over or between them is left out of its parent's list (only-seen.js).

const CELL = 6;
// Nearer than this (m) everything's drawn: it may throw its shadow round a corner.
const NEAR = 130;
// How far apart the spots looked for on a thing are, at most this many each way.
const APART = 14, MOST = 9;

// footprints: build.js's ({ p: its ring, top }); half: how far the map goes each way from its middle.
export function createBehind( footprints, half ) {

	const wide = Math.ceil( half * 2 / CELL ), filled = new Float32Array( wide * wide ).fill( - Infinity );
	for ( const { p, top, raised, wet } of footprints ) {

		if ( raised || wet || ! ( top > 0 ) ) continue;
		fill( p, top );

	}

	// The squares wholly inside a ring: every one whose middle is, and no side of it comes near.
	function fill( ring, top ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const { x, y } of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		const i0 = Math.max( 0, Math.floor( ( x0 + half ) / CELL ) ), i1 = Math.min( wide - 1, Math.floor( ( x1 + half ) / CELL ) );
		const j0 = Math.max( 0, Math.floor( ( y0 + half ) / CELL ) ), j1 = Math.min( wide - 1, Math.floor( ( y1 + half ) / CELL ) );
		for ( let j = j0; j <= j1; j ++ ) for ( let i = i0; i <= i1; i ++ ) {

			const x = ( i + 0.5 ) * CELL - half, y = ( j + 0.5 ) * CELL - half;
			let inside = false, close = false;
			for ( let k = 0, l = ring.length - 1; k < ring.length && ! close; l = k ++ ) {

				const a = ring[ k ], b = ring[ l ];
				if ( ( a.y > y ) !== ( b.y > y ) && x < ( b.x - a.x ) * ( y - a.y ) / ( b.y - a.y ) + a.x ) inside = ! inside;
				const dx = b.x - a.x, dy = b.y - a.y, t = Math.max( 0, Math.min( 1, ( ( x - a.x ) * dx + ( y - a.y ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
				close = Math.hypot( a.x + dx * t - x, a.y + dy * t - y ) < CELL * 0.55;

			}

			if ( inside && ! close ) filled[ j * wide + i ] = Math.max( filled[ j * wide + i ], top );

		}

	}

	// Whether anything stands between (e, n, y) and a spot, short of the last `short` m.
	function hidden( e, n, y, toE, toN, toY, short ) {

		const dx = toE - e, dy = toN - n, far = Math.hypot( dx, dy ), to = far - short;
		if ( to <= 0 ) return false;
		const step = CELL * 0.8, sx = dx / far * step / CELL, sy = dy / far * step / CELL, rise = ( toY - y ) / far * step;
		let i = ( e + half ) / CELL, j = ( n + half ) / CELL, h = y;
		for ( let along = 0; along < to; along += step ) {

			i += sx; j += sy; h += rise;
			if ( i < 0 || j < 0 || i >= wide || j >= wide ) return false;
			if ( filled[ ( j | 0 ) * wide + ( i | 0 ) ] > h ) return true;

		}

		return false;

	}

	const things = [];
	let next = 0;
	const box = new Box3();
	return {
		// The children of `group`, which must stand still.
		watch( group ) {

			for ( const thing of group?.children ?? [] ) {

				box.setFromObject( thing );
				if ( box.isEmpty() || box.max.x - box.min.x > 450 || box.max.z - box.min.z > 450 ) continue;
				things.push( { thing, e0: - box.max.x, e1: - box.min.x, n0: box.min.z, n1: box.max.z, top: box.max.y, was: false } );

			}

		},
		get count() { return things.length; },
		// A share of them each frame, those that could be seen alone: all of them some four times a second.
		update( camera, range ) {

			const e = - camera.position.x, n = camera.position.z, y = camera.position.y;
			for ( let asked = 0, looked = 0; asked < things.length / 12 && looked < 60; asked ++ ) {

				next = ( next + 1 ) % things.length;
				const one = things[ next ], { thing, e0, e1, n0, n1, top } = one;
				if ( ! thing.visible ) { if ( one.was ) set( one, false ); continue; }
				const away = Math.hypot( Math.max( e0 - e, 0, e - e1 ), Math.max( n0 - n, 0, n - n1 ) );
				if ( away < NEAR || away > range ) { set( one, false ); continue; }
				looked ++;
				const a = Math.min( MOST, Math.ceil( ( e1 - e0 ) / APART ) ), b = Math.min( MOST, Math.ceil( ( n1 - n0 ) / APART ) );
				let seen = false;
				for ( let i = 0; i <= a && ! seen; i ++ ) for ( let j = 0; j <= b && ! seen; j ++ ) seen = ! hidden( e, n, y, e0 + ( e1 - e0 ) * i / Math.max( a, 1 ), n0 + ( n1 - n0 ) * j / Math.max( b, 1 ), top, 0 );
				set( one, ! seen );

			}

		},
	};

	function set( one, was ) {

		if ( one.was === was ) return;
		one.was = one.thing.isBehind = was;
		if ( one.thing.parent ) one.thing.parent.seenStale = true;

	}

}
