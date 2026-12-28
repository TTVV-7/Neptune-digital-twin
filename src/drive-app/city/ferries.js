// The ferries of the open map: which of its routes are sailed in a square, by what kind of boat, and where one is at a time of its
// day (ferry-boats.js draws them). Plain JS, tested in node (scripts/test-city-ferries.mjs).
import { joinTracks } from './coasters.js';

// long, beam (m), speed (m/s); both: the same at each end, so that it goes back the way it came without turning round.
export const BOATS = {
	orange: { long: 94, beam: 21, speed: 8, both: true },
	seabus: { long: 34, beam: 12.6, speed: 6, both: true },
	star: { long: 34, beam: 8.8, speed: 5.5, both: true },
	cat: { long: 27, beam: 8.4, speed: 9.5 },
	small: { long: 18, beam: 4.6, speed: 5 },
	car: { long: 78, beam: 17, speed: 7, both: true },
};
// Ones known by their route's name.
const KNOWN = [ { name: /staten island ferry/i, boat: 'orange' }, { name: /\bseabus\b/i, boat: 'seabus' }, { name: /(central|wan chai) - tsim sha tsui/i, boat: 'star' } ];
const PAST = 500, STEP = 10, REST = 24, MOST = 8;	// how far past the square's edge one's followed; between spots looked at; a stop (s); routes

export const isFerry = p => p.subtype === 'water';

const lengths = line => { const out = [ 0 ]; for ( let i = 1; i < line.length; i ++ ) out.push( out[ i - 1 ] + Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) ); return out; };

// A line's spots, one every STEP m or so.
function spots( line ) {

	const far = lengths( line ), n = Math.max( 1, Math.round( far.at( - 1 ) / STEP ) ), out = [];
	for ( let i = 0, k = 1; i <= n; i ++ ) {

		const d = far.at( - 1 ) * i / n;
		while ( k < line.length - 1 && far[ k ] < d ) k ++;
		const t = ( d - far[ k - 1 ] ) / ( far[ k ] - far[ k - 1 ] || 1 );
		out.push( [ line[ k - 1 ][ 0 ] + ( line[ k ][ 0 ] - line[ k - 1 ][ 0 ] ) * t, line[ k - 1 ][ 1 ] + ( line[ k ][ 1 ] - line[ k - 1 ][ 1 ] ) * t ] );

	}

	return out;

}

/**
 * The routes sailed in a square.
 * @param pieces { name, line: [ [ x, y ] ... ] }: a line can be cut where a tile of the map ends
 * @param half the square's half side; wet( x, y ): whether there's open water there, in the square
 * @param driven( x, y ): whether a road that cars drive on ends there: the route takes them
 * @param theirs( x, y ): whether a landmark's own berth is there, with its own ships in it: no other car ferry comes in
 * @returns [ { boat, name, line: [ [ x, y ] ... ], gone: which ends go on out of sight (1 its start, 2 its end), landings: where it comes in: [ { shore: [ x, y ], bow: [ x, y ] (as near as the boat's bow comes), piles } ] } ], the known ones first
 */
export function planFerries( pieces, { half, wet, driven = () => false, theirs = () => false } ) {

	const made = [], inBox = ( [ x, y ], more = 0 ) => Math.abs( x ) <= half + more && Math.abs( y ) <= half + more;
	const sea = ( x, y ) => ! inBox( [ x, y ] ) || wet( x, y );
	for ( const { name, line } of joinTracks( pieces ) ) {

		const all = spots( line );
		if ( all.length < 12 ) continue;
		// (Its longest stretch in reach.)
		let from = 0, to = - 1;
		for ( let i = 0, start = 0; i <= all.length; i ++ ) if ( i === all.length || ! inBox( all[ i ], PAST ) ) { if ( i - start > to - from + 1 ) from = start, to = i - 1; start = i + 1; }
		let run = all.slice( from, to + 1 );
		if ( run.filter( p => inBox( p ) ).length * STEP < 200 ) continue;
		const known = KNOWN.find( k => k.name.test( name ) );
		// (On a canal or a narrow river, a small one.)
		const across = run.filter( ( _, i ) => i % 4 === 2 ).map( p => { const i = run.indexOf( p ), q = run[ Math.min( run.length - 1, i + 1 ) ], b = run[ i - 1 ], l = Math.hypot( q[ 0 ] - b[ 0 ], q[ 1 ] - b[ 1 ] ) || 1, [ nx, ny ] = [ - ( q[ 1 ] - b[ 1 ] ) / l, ( q[ 0 ] - b[ 0 ] ) / l ]; return [ - 45, - 30, - 15, 0, 15, 30, 45 ].filter( s => sea( p[ 0 ] + nx * s, p[ 1 ] + ny * s ) ).length; } ).sort( ( a, b ) => a - b );
		const takes = ( inBox( run[ 0 ] ) && driven( ...run[ 0 ] ) || inBox( run.at( - 1 ) ) && driven( ...run.at( - 1 ) ) ) && ( across[ across.length >> 1 ] ?? 7 ) >= 5;
		if ( takes && ( theirs( ...run[ 0 ] ) || theirs( ...run.at( - 1 ) ) ) ) continue;
		const boat = known?.boat ?? ( takes ? 'car' : ( across[ across.length >> 1 ] ?? 7 ) < 6 ? 'small' : 'cat' ), room = BOATS[ boat ].long / 2 + 2;
		// Each end: out of sight past the edge, or as near its landing as the boat has water under all of it.
		// (Or where the map's line just stops, out on the water: a car ferry has only the ends with a road.)
		const stops = p => boat === 'car' && ! driven( ...p ), gone = ( inBox( run[ 0 ] ) && ! stops( run[ 0 ] ) ? 0 : 1 ) + ( inBox( run.at( - 1 ) ) && ! stops( run.at( - 1 ) ) ? 0 : 2 ), n = Math.ceil( room / STEP );
		const afloat = i => { for ( let k = - n; k <= n; k ++ ) { const p = run[ i + k ]; if ( p && ! sea( ...p ) ) return false; if ( ! p && ( i + k < 0 ? ! ( gone & 1 ) : ! ( gone & 2 ) ) ) return false; } return true; };
		let a = 0, b = run.length - 1;
		if ( ! ( gone & 1 ) ) while ( a < run.length && ! afloat( a ) ) a ++;
		if ( ! ( gone & 2 ) ) while ( b > a && ! afloat( b ) ) b --;
		if ( a > 30 || run.length - 1 - b > 30 ) continue;
		const ends = [ run[ 0 ], run.at( - 1 ) ];
		run = run.slice( a, b + 1 );
		if ( run.length * STEP < 180 || run.filter( p => ! sea( ...p ) ).length > run.length * 0.08 ) continue;
		const landings = [ 0, 1 ].filter( k => ! ( gone & ( k ? 2 : 1 ) ) ).map( k => { const shore = ends[ k ], [ x, y ] = k ? run.at( - 1 ) : run[ 0 ], l = Math.hypot( shore[ 0 ] - x, shore[ 1 ] - y ), off = BOATS[ boat ].long / 2; return { shore, bow: [ x + ( shore[ 0 ] - x ) / ( l || 1 ) * off, y + ( shore[ 1 ] - y ) / ( l || 1 ) * off ], gap: l - off }; } );
		// (The piles a car ferry comes in between, wider farther out: [ m past its bow, across ]; none on a quay beside it.)
		if ( boat === 'car' ) for ( const one of landings ) {

			const l = Math.hypot( one.bow[ 0 ] - one.shore[ 0 ], one.bow[ 1 ] - one.shore[ 1 ] ) || 1, c = ( one.bow[ 0 ] - one.shore[ 0 ] ) / l, s = ( one.bow[ 1 ] - one.shore[ 1 ] ) / l;
			one.piles = [ 1, - 1 ].flatMap( side => [ [ 3, 2.4 ], [ 24, 3 ], [ 46, 4.2 ] ].map( ( [ d, more ] ) => [ d, side * ( BOATS.car.beam / 2 + more ) ] ) ).filter( ( [ d, z ] ) => [ [ 0, 0 ], [ 3, 0 ], [ - 3, 0 ], [ 0, 3 ], [ 0, - 3 ] ].every( ( [ u, v ] ) => sea( one.bow[ 0 ] + c * ( d + u ) - s * ( z + v ), one.bow[ 1 ] + s * ( d + u ) + c * ( z + v ) ) ) ).map( q => q.map( v => Math.round( v * 10 ) / 10 ) );

		}

		made.push( { boat, name, line: run, gone, landings, first: known ? 1 : 0 } );

	}

	// The known ones, then the longest; not two along the same water.
	made.sort( ( p, q ) => q.first - p.first || q.line.length - p.line.length );
	const kept = [];
	for ( const { first, line, ...rest } of made ) {

		if ( kept.length >= MOST ) break;
		const beside = other => line.filter( ( _, i ) => i % 3 === 0 ).filter( p => other.line.some( q => Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) < 35 ) ).length > line.length / 3 * 0.6;
		if ( ! kept.some( beside ) ) kept.push( { ...rest, line } );

	}

	return kept;

}

/**
 * A route's timetable.
 * @returns { round (s), at( t ): { x, y, heading (radians from north), speed, share: how much of it's still in sight, 0 to 1 } }
 */
export function sailing( { boat, line, gone } ) {

	const { long, beam, speed, both } = BOATS[ boat ], far = lengths( line ), all = far.at( - 1 ), n = Math.max( 8, Math.round( all / 8 ) ), when = [ 0 ];
	// (Slowly in and out of a landing.)
	const pace = d => speed * Math.min( 1, 0.16 + ( gone & 1 ? 9 : d / 130 ), 0.16 + ( gone & 2 ? 9 : ( all - d ) / 130 ) );
	for ( let i = 1; i <= n; i ++ ) when.push( when[ i - 1 ] + all / n / pace( all * ( i - 0.5 ) / n ) );
	const trip = when[ n ], round = 2 * ( trip + REST );
	const spot = d => {

		let k = 1;
		while ( k < line.length - 1 && far[ k ] < d ) k ++;
		const t = Math.max( 0, Math.min( 1, ( d - far[ k - 1 ] ) / ( far[ k ] - far[ k - 1 ] || 1 ) ) );
		return [ line[ k - 1 ][ 0 ] + ( line[ k ][ 0 ] - line[ k - 1 ][ 0 ] ) * t, line[ k - 1 ][ 1 ] + ( line[ k ][ 1 ] - line[ k - 1 ][ 1 ] ) * t ];

	};

	const along = t => { let i = Math.min( n, Math.max( 1, Math.floor( t / trip * n ) ) ); while ( i > 1 && when[ i - 1 ] > t ) i --; while ( i < n && when[ i ] < t ) i ++; return all / n * ( i - 1 + ( t - when[ i - 1 ] ) / ( when[ i ] - when[ i - 1 ] ) ); };
	return { round, // (When it has just come in, at an end that isn't out of sight.)
		docked: gone & 2 ? gone & 1 ? null : round - REST + 1 : trip + 1, at( time ) {

		const t = ( time % round + round ) % round, half = round / 2, out = t < half, gone_ = ( t % half ), under = gone_ < trip, s = under ? along( gone_ ) : all, d = out ? s : all - s;
		// (By where its two ends would be on the line, so that it comes round a bend as it goes.)
		const reach = Math.min( long * 0.45, all / 4 ), p = spot( Math.max( 0, d - reach ) ), q = spot( Math.min( all, d + reach ) ), way = Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );
		let heading = out ? way : way + Math.PI;
		// (Waiting at a landing it turns round, if it has a front and a back.)
		if ( ! under && ! both ) heading += Math.PI * Math.min( 1, Math.max( 0, ( gone_ - trip - 4 ) / ( REST - 8 ) ) );
		// (To the right of the line, for the one coming the other way; less near its ends.)
		const aside = beam * 1.1 * Math.min( 1, d / 200, ( all - d ) / 200 ), side = out ? 1 : - 1, mid = spot( d );
		const fades = Math.min( 1, gone & 1 ? d / 70 : 1, gone & 2 ? ( all - d ) / 70 : 1 );
		return { x: mid[ 0 ] + Math.cos( way ) * aside * side, y: mid[ 1 ] - Math.sin( way ) * aside * side, heading, speed: under ? pace( d ) : 0, share: Math.max( 0, fades ) };

	} };

}
