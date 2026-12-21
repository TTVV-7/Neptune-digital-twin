import { Group, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { Solid } from './district.js';
import { HEADROOM } from './build.js';

// The ways through buildings (scripts/make-passages.py's streets: a lane under an office block, a
// car park's drive-through, a covered loading street). build.js lays them as streets and leaves
// the walls they cross open; this lines each stretch that's inside a building, so what shows
// through the opening is a passage and not the building's hollow inside:
// - a concrete wall down each side (solid: the car stays in the passage), a kerb strip at its foot;
// - a ceiling at the opening's headroom, a beam across every few metres;
// - a row of light panels along the ceiling.
// One mesh (and one more, unlit, for the lights).

const WALL = 0x8f8e88, CEILING = 0x6f6e6a, KERB = 0xb9b8b0, LIGHT = 0xfff3cf;

// Whether a spot is within a passage's width (and a margin) of its line, other than passage `but`'s.
export function passageTest( passages ) {

	const grid = new Map();
	for ( const [ index, [ flat, width ] ] of ( passages ?? [] ).entries() ) for ( let i = 0; i + 3 < flat.length; i += 2 ) {

		const seg = { ax: flat[ i ] / 10, ay: flat[ i + 1 ] / 10, bx: flat[ i + 2 ] / 10, by: flat[ i + 3 ] / 10, half: width / 2 + 0.45, index };
		for ( let x = Math.floor( ( Math.min( seg.ax, seg.bx ) - 12 ) / 50 ); x <= Math.floor( ( Math.max( seg.ax, seg.bx ) + 12 ) / 50 ); x ++ ) for ( let y = Math.floor( ( Math.min( seg.ay, seg.by ) - 12 ) / 50 ); y <= Math.floor( ( Math.max( seg.ay, seg.by ) + 12 ) / 50 ); y ++ ) {

			const key = `${ x },${ y }`;
			if ( ! grid.has( key ) ) grid.set( key, [] );
			grid.get( key ).push( seg );

		}

	}

	return ( e, n, margin = 0, but = - 1 ) => {

		for ( const s of grid.get( `${ Math.floor( e / 50 ) },${ Math.floor( n / 50 ) }` ) ?? [] ) {

			if ( s.index === but ) continue;
			const dx = s.bx - s.ax, dy = s.by - s.ay, t = Math.min( 1, Math.max( 0, ( ( e - s.ax ) * dx + ( n - s.ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
			if ( Math.hypot( e - s.ax - dx * t, n - s.ay - dy * t ) < s.half + margin ) return true;

		}

		return false;

	};

}

/**
 * @param passages [ line (east, north, dm), width (m), kind ] each
 * @param at the ground's height at (east, north)
 * @param built whether a spot is in a building
 */
export function buildPassages( passages, at, built ) {

	const group = new Group();
	group.name = 'passages';
	const solid = new Solid(), lights = new Solid();
	const spots = [];
	let count = 0;
	const crossing = passageTest( passages );
	for ( const [ index, [ flat, width ] ] of ( passages ?? [] ).entries() ) {

		const half = width / 2 + 0.45;
		// The line, a point every metre or so, each with how far along it is.
		const line = [];
		let along = 0;
		for ( let i = 0; i + 3 < flat.length; i += 2 ) {

			const ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, bx = flat[ i + 2 ] / 10, by = flat[ i + 3 ] / 10;
			const l = Math.hypot( bx - ax, by - ay );
			if ( l < 0.1 ) continue;
			const steps = Math.max( 1, Math.ceil( l ) );
			for ( let s = i ? 1 : 0; s <= steps; s ++ ) line.push( { e: ax + ( bx - ax ) * s / steps, n: ay + ( by - ay ) * s / steps, d: along + l * s / steps } );
			along += l;

		}

		if ( line.length < 2 ) continue;
		for ( const q of line ) q.in = built( q.e, q.n );
		// Where it goes in or out between two points: the wall's own line, found by halving.
		const edge = ( a, b ) => {

			let lo = a, hi = b;
			for ( let k = 0; k < 6; k ++ ) {

				const m = { e: ( lo.e + hi.e ) / 2, n: ( lo.n + hi.n ) / 2, d: ( lo.d + hi.d ) / 2 };
				if ( built( m.e, m.n ) === a.in ) lo = m; else hi = m;

			}

			return { e: ( lo.e + hi.e ) / 2, n: ( lo.n + hi.n ) / 2, d: ( lo.d + hi.d ) / 2, in: true };

		};
		// Its stretches inside.
		let run = null;
		const runs = [];
		for ( let i = 0; i < line.length; i ++ ) {

			const q = line[ i ], before = line[ i - 1 ];
			if ( q.in ) {

				if ( ! run ) runs.push( run = before ? [ edge( before, q ) ] : [] );
				run.push( q );

			} else if ( run ) {

				run.push( edge( before, q ) );
				run = null;

			}

		}

		for ( const r of runs ) {

			if ( r.length < 2 || r[ r.length - 1 ].d - r[ 0 ].d < 2 ) continue;
			count ++;
			// Each point's sides, square to the way there.
			for ( const [ i, q ] of r.entries() ) {

				const a = r[ Math.max( 0, i - 1 ) ], b = r[ Math.min( r.length - 1, i + 1 ) ];
				const l = Math.hypot( b.e - a.e, b.n - a.n ) || 1;
				q.dx = ( b.e - a.e ) / l; q.dy = ( b.n - a.n ) / l;
				q.y = at( q.e, q.n );

			}

			// (A level ceiling over each piece would step; it follows the ground instead.)
			const side = ( q, w, y ) => [ - ( q.e - q.dy * w ), y, q.n + q.dx * w ];
			for ( let i = 0; i + 1 < r.length; i ++ ) {

				const a = r[ i ], b = r[ i + 1 ];
				const top0 = a.y + HEADROOM, top1 = b.y + HEADROOM;
				for ( const s of [ - 1, 1 ] ) {

					const w = half * s, inward = [ a.dy * s, 0, - a.dx * s ];
					// (No wall across another passage that meets this one.)
					if ( crossing( ( a.e + b.e ) / 2 - a.dy * w, ( a.n + b.n ) / 2 + a.dx * w, - 0.3, index ) ) continue;
					solid.quad( side( a, w, a.y - 0.6 ), side( b, w, b.y - 0.6 ), side( b, w, top1 ), side( a, w, top0 ), inward, WALL, 0.92 );
					// A kerb strip along its foot.
					const k = ( half - 0.3 ) * s;
					solid.quad( side( a, w, a.y + 0.16 ), side( b, w, b.y + 0.16 ), side( b, k, b.y + 0.16 ), side( a, k, a.y + 0.16 ), [ 0, 1, 0 ], KERB );
					solid.quad( side( a, k, a.y - 0.1 ), side( b, k, b.y - 0.1 ), side( b, k, b.y + 0.16 ), side( a, k, a.y + 0.16 ), inward, KERB, 0.85 );

				}

				solid.quad( side( a, - half, top0 ), side( b, - half, top1 ), side( b, half, top1 ), side( a, half, top0 ), [ 0, - 1, 0 ], CEILING );
				// A beam across every 6 m, a light panel between them.
				const at6 = Math.floor( b.d / 6 ) !== Math.floor( a.d / 6 );
				if ( at6 ) {

					const y = top1 - 0.35, c = { ...b, e: b.e + b.dx * 0.4, n: b.n + b.dy * 0.4 };
					solid.quad( side( b, - half, y ), side( b, half, y ), side( b, half, top1 ), side( b, - half, top1 ), [ b.dx, 0, - b.dy ], CEILING, 0.8 );
					solid.quad( side( c, - half, y ), side( c, half, y ), side( c, half, top1 ), side( c, - half, top1 ), [ - b.dx, 0, b.dy ], CEILING, 0.8 );
					solid.quad( side( b, - half, y ), side( b, half, y ), side( c, half, y ), side( c, - half, y ), [ 0, - 1, 0 ], CEILING, 0.7 );

				}

				if ( Math.floor( ( b.d + 3 ) / 6 ) !== Math.floor( ( a.d + 3 ) / 6 ) ) {

					const y = top1 - 0.06, c = { ...b, e: b.e + b.dx * 1.4, n: b.n + b.dy * 1.4 };
					lights.quad( side( b, - 0.22, y ), side( b, 0.22, y ), side( c, 0.22, y ), side( c, - 0.22, y ), [ 0, - 1, 0 ], LIGHT );

				}

			}

			const mid = r[ r.length >> 1 ], first = r[ 0 ];
			// Where to look at it from: 14 m back out of one end, its compass heading in; then a spot just inside, its length and width.
			spots.push( [ first.e - first.dx * 14, first.n - first.dy * 14, Math.atan2( first.dx, first.dy ), first.e + first.dx * 3, first.n + first.dy * 3, r[ r.length - 1 ].d - first.d, width ] );

		}

	}

	if ( solid.size ) {

		const mesh = solid.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'passages' );
		mesh.receiveShadow = true;
		group.add( mesh );

	}

	if ( lights.size ) group.add( lights.mesh( new MeshBasicMaterial( { vertexColors: true } ), 'passage-lights' ) );
	return { group, count, spots };

}
