// Horse racecourses, off the open map's own tracks (its land use, sport horse_racing): which are dirt and which turf, where their white
// rails run, and where the winning post, the furlong poles, the board and the starting gate stand; racing.js draws them. Plain sums.
const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return sum / 2; };
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ a, b ] = ring[ i ], [ c, d ] = ring[ j ]; if ( b > y !== d > y && x < ( c - a ) * ( y - b ) / ( d - b ) + a ) hit = ! hit; } return hit; };
export const PIECE = 4, FURLONG = 201.2;
export const WINNING = 0, POLE = 1, BOARD = 2, GATE = 3;

/** Whether the map's land use is a racecourse's own running track: 'dirt', 'turf', or null. */
export function courseOf( p, american = false ) {

	const tags = `${ p.source_tags ?? '' }`.replace( /\\/g, '' );
	if ( p.class !== 'track' || ! /"sport":"[^"]*horse_rac/.test( tags ) || /"(indoor|covered)":"yes"/.test( tags ) ) return null;
	const said = /"surface":"([^"]+)"/.exec( tags )?.[ 1 ] ?? '';
	return /dirt|sand|ground|earth|gravel|clay|artificial|synthetic|fibre|polytrack|tartan/.test( said ) ? 'dirt' : /grass|turf/.test( said ) ? 'turf' : american ? 'dirt' : 'turf';

}

/** A ring's line gone along every `step` metres: [ [ x, y, heading, how far ] ]. */
export function along( ring, step ) {

	const out = [];
	let left = 0, far = 0;
	for ( let i = 0; i < ring.length; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( ! l ) continue;
		const turn = Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( left >= l ) { left -= l; far += l; continue; }
		for ( let at = left; at < l; at += step ) out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * at / l, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * at / l, turn, far + at ] );
		left = ( step - ( l - left ) % step ) % step;
		far += l;

	}
	return out;

}

const near = ( ring, x, y ) => {

	let best = null;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const [ a, b ] = ring[ j ], [ c, d ] = ring[ i ], dx = c - a, dy = d - b, t = Math.max( 0, Math.min( 1, ( ( x - a ) * dx + ( y - b ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ), px = a + dx * t, py = b + dy * t, far = Math.hypot( px - x, py - y );
		if ( ! best || far < best.far ) best = { x: px, y: py, far };

	}
	return best;

};
const whole = ring => { const last = ring.at( - 1 ), same = Math.hypot( last[ 0 ] - ring[ 0 ][ 0 ], last[ 1 ] - ring[ 0 ][ 1 ] ) < 0.01; return same ? ring.slice( 0, - 1 ) : ring; };
// (Where a map's tile was cut, a ring has an edge dead straight north or east: no rail along that.)
const cut = ( a, b ) => Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) > 2.5 && ( Math.abs( a[ 0 ] - b[ 0 ] ) < 0.02 || Math.abs( a[ 1 ] - b[ 1 ] ) < 0.02 );

/**
 * @param uses the map's land_use: [ kind of shape, ring (m), properties ]
 * @param free( x, y ) whether a rail's post can stand there (off the streets and out of the buildings)
 * @returns { courses: [ [ dirt (1) or turf (0), outer ring (dm, flat), inner ring or null ] ], rails: [ [ x, y (dm), heading (hundredths of a radian) ] ], things: [ [ x, y, heading, what, how big ] ] }, or null
 */
export function planRacing( uses, { american = false, half = Infinity, free = () => true } = {} ) {

	const byId = new Map(), rails = [], things = [], courses = [], held = new Map();
	for ( const [ type, ring, p ] of uses ?? [] ) {

		const kind = type === 3 && ring.length > 5 ? courseOf( p, american ) : null;
		if ( ! kind ) continue;
		const key = p.id ?? `${ ring[ 0 ] }`, one = byId.get( key ) ?? { kind, rings: [] };
		one.rings.push( whole( ring ) ); byId.set( key, one );

	}
	const here = ( x, y ) => Math.abs( x ) < half && Math.abs( y ) < half, flat = ring => ring.flatMap( q => q.map( v => Math.round( v * 10 ) ) );
	const crowded = ( x, y ) => { const i = Math.floor( x / 3 ), j = Math.floor( y / 3 ); for ( let a = - 1; a < 2; a ++ ) for ( let b = - 1; b < 2; b ++ ) if ( held.get( `${ i + a },${ j + b }` )?.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < 2.4 ) ) return true; return false; };
	const sets = [ ...byId.values() ];
	for ( const { rings } of sets ) rings.sort( ( a, b ) => Math.abs( area2( b ) ) - Math.abs( area2( a ) ) );
	// (Some are drawn as two whole ovals, the track what's between them.)
	for ( const one of sets ) if ( one.rings.length === 1 ) { const mate = sets.find( o => o !== one && o.rings.length === 1 && o.rings[ 0 ].every( q => inside( one.rings[ 0 ], ...q ) ) && Math.abs( area2( o.rings[ 0 ] ) ) > Math.abs( area2( one.rings[ 0 ] ) ) * 0.25 ); if ( mate ) { one.rings.push( mate.rings[ 0 ] ); mate.rings = []; } }
	for ( const one of sets ) {

		if ( ! one.rings.length ) continue;
		const { kind, rings } = one;
		const outer = rings[ 0 ], size = Math.abs( area2( outer ) ), split = rings.slice( 1 ).some( r => ! inside( outer, ...r[ 0 ] ) ), inner = split ? null : rings[ 1 ] && Math.abs( area2( rings[ 1 ] ) ) > size * 0.2 ? rings[ 1 ] : null;
		if ( size < 5000 ) continue;
		courses.push( [ kind === 'dirt' ? 1 : 0, flat( outer ), inner && flat( inner ) ] );
		const mine = [];
		for ( const ring of split ? rings : inner ? [ outer, inner ] : [ outer ] ) {

			// (A course drawn in two halves, end to end: nothing runs across it where they meet.)
			const others = inner ? [] : sets.filter( o => o !== one && o.rings.length === 1 ).map( o => o.rings[ 0 ] );
			const edges = ring.map( ( a, i ) => ! inner && cut( a, ring[ ( i + 1 ) % ring.length ] ) );
			if ( split && ! edges.some( Boolean ) && Math.abs( area2( ring ) ) < 3000 ) continue;
			for ( const [ x, y, turn ] of along( ring, PIECE ) ) {

				// (A piece runs on from its post: its middle's what is asked about.)
				const mx = x + Math.sin( turn ) * PIECE / 2, my = y + Math.cos( turn ) * PIECE / 2;
				if ( ! here( mx, my ) || edges.some( Boolean ) && edges.some( ( e, i ) => e && near( [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ], mx, my ).far < 0.6 ) || others.some( o => near( o, mx, my ).far < 1.5 || inside( o, mx, my ) ) || crowded( mx, my ) || ! free( x, y ) || ! free( mx, my ) ) continue;
				mine.push( [ mx, my ] );
				rails.push( [ Math.round( x * 10 ), Math.round( y * 10 ), Math.round( turn * 100 ) ] );

			}

		}
		for ( const q of mine ) { const key = `${ Math.floor( q[ 0 ] / 3 ) },${ Math.floor( q[ 1 ] / 3 ) }`; if ( held.has( key ) ) held.get( key ).push( q ); else held.set( key, [ q ] ); }
		if ( ! inner ) continue;

		// The home straight: where the inner rail runs longest without turning; the post is two thirds of the way down it.
		const line = along( inner, 10 ), n = line.length, bend = ( i, k ) => { const d = line[ ( i + k ) % n ][ 2 ] - line[ i ][ 2 ]; return Math.abs( Math.atan2( Math.sin( d ), Math.cos( d ) ) ); };
		let best = { l: 0, i: 0 };
		for ( let i = 0; i < n; i ++ ) { let k = 1; while ( k < n && bend( i, k ) < 0.1 ) k ++; if ( k > best.l ) best = { l: k, i }; }
		if ( best.l < 8 || n < 40 ) continue;
		const inward = area2( inner ) > 0 ? - 1 : 1, put = ( x, y, turn, what, much = 0 ) => { if ( here( x, y ) && free( x, y ) ) things.push( [ Math.round( x * 10 ), Math.round( y * 10 ), Math.round( turn * 100 ), what, much ] ); };
		const at = Math.round( best.i + best.l * 0.67 ), [ x, y, turn ] = line[ at % n ], rx = Math.cos( turn ) * inward, ry = - Math.sin( turn ) * inward, wide = near( outer, x, y ).far;
		// ( r points to the infield. )
		put( x + rx * 0.9, y + ry * 0.9, turn, WINNING ); put( x - rx * ( wide + 1.2 ), y - ry * ( wide + 1.2 ), turn, WINNING );
		// (Courses one inside another share the rest.)
		if ( things.some( t => t[ 3 ] === BOARD && Math.hypot( t[ 0 ] / 10 - x, t[ 1 ] / 10 - y ) < 200 ) ) continue;
		put( x + rx * 22, y + ry * 22, Math.atan2( - rx, - ry ), BOARD );
		for ( let far = FURLONG, k = 1; far < n * 10 - 60; far += FURLONG, k ++ ) { const q = line[ ( at - Math.round( far / 10 ) % n + n * 4 ) % n ]; put( q[ 0 ] + Math.cos( q[ 2 ] ) * inward * 0.8, q[ 1 ] - Math.sin( q[ 2 ] ) * inward * 0.8, q[ 2 ], POLE, k ); }
		// The gate's on the far side, across the track from its outer rail.
		const q = line[ ( at + ( n >> 1 ) ) % n ], ax = - Math.cos( q[ 2 ] ) * inward, ay = Math.sin( q[ 2 ] ) * inward, room = near( outer, q[ 0 ], q[ 1 ] ).far, stalls = Math.min( 14, Math.floor( ( room - 4 ) / 1.15 ) );
		if ( stalls >= 6 ) put( q[ 0 ] + ax * ( room - 1.5 - stalls * 0.575 ), q[ 1 ] + ay * ( room - 1.5 - stalls * 0.575 ), q[ 2 ], GATE, stalls );

	}
	return rails.length ? { courses, rails, things } : null;

}

/** @returns ( e, n ) whether that's on a course's track or by a thing of its, or null: nothing is planted there, nor where a tree would hide the board or the finish */
export function racingTest( racing ) {

	if ( ! racing ) return null;
	const rings = racing.courses.map( ( [ , outer, inner ] ) => [ outer, inner ].map( f => f && Array.from( { length: f.length / 2 }, ( _, i ) => [ f[ i * 2 ] / 10, f[ i * 2 + 1 ] / 10 ] ) ) ).map( ( [ outer, inner ] ) => ( { outer, inner, box: [ Math.min( ...outer.map( q => q[ 0 ] ) ), Math.min( ...outer.map( q => q[ 1 ] ) ), Math.max( ...outer.map( q => q[ 0 ] ) ), Math.max( ...outer.map( q => q[ 1 ] ) ) ] } ) );
	return ( e, n ) => rings.some( ( { outer, inner, box } ) => e > box[ 0 ] && n > box[ 1 ] && e < box[ 2 ] && n < box[ 3 ] && inside( outer, e, n ) && ! ( inner && inside( inner, e, n ) ) ) || racing.things.some( ( [ x, y, , what ] ) => Math.hypot( x / 10 - e, y / 10 - n ) < ( what === BOARD ? 34 : what === WINNING ? 20 : 3 ) );

}
