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
	// (The tubby little ones that go round a harbour from dock to dock.)
	hopper: { long: 7.2, beam: 2.7, speed: 4, ease: 34 },
};
// Ones known by their route's name.
const KNOWN = [ { name: /staten island ferry/i, boat: 'orange' }, { name: /\bseabus\b/i, boat: 'seabus' }, { name: /(central|wan chai) - tsim sha tsui/i, boat: 'star' } ];
const PAST = 500, STEP = 10, REST = 24, CALL = 9, MOST = 8;	// how far past the square's edge one's followed; between spots looked at; a stop (s), and at a dock on the way; routes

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
 * Whether a dock is at a spot, or so near that a little boat would touch it.
 * @param lines the docks the map has as lines: [ [ x1, y1, x2, y2 ... ] (dm), width (m) ]; rings the ones it has as areas: [ [ x, y ] ... ]
 */
export function dockTest( lines, rings = [], room = 2.2 ) {

	const parts = lines.flatMap( ( [ flat, wide ] ) => Array.from( { length: flat.length / 2 - 1 }, ( _, i ) => [ flat.slice( i * 2, i * 2 + 4 ).map( v => v / 10 ), wide / 2 + room ] ) );
	for ( const ring of rings ) ring.forEach( ( q, i ) => { const p = ring[ ( i || ring.length ) - 1 ]; parts.push( [ [ p[ 0 ], p[ 1 ], q[ 0 ], q[ 1 ] ], room ] ); } );
	return ( x, y ) => parts.some( ( [ [ ax, ay, bx, by ], r ] ) => { const l = ( bx - ax ) ** 2 + ( by - ay ) ** 2 || 1, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ( bx - ax ) + ( y - ay ) * ( by - ay ) ) / l ) ); return Math.hypot( ax + ( bx - ax ) * t - x, ay + ( by - ay ) * t - y ) < r; } )
		|| rings.some( ring => { let hit = false; ring.forEach( ( a, i ) => { const b = ring[ ( i || ring.length ) - 1 ]; if ( a[ 1 ] > y !== b[ 1 ] > y && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } ); return hit; } );

}

/**
 * The little boats that go round a harbour from dock to dock: where three or more short routes of the map meet at their ends, the
 * longest way through them.
 * @param pieces, half, wet, driven as planFerries has them, a piece with the map's own `id` of its route
 * @param dock( x, y ): whether there's a dock there, or nearly: a boat stops beside one, not in it
 * @returns { routes: [ { boat, name, line, gone, landings, calls: [ how far along it stops (m) ] } ], left: the pieces that aren't theirs }
 */
export function planHoppers( pieces, { half, wet, driven = () => false, dock = () => false } ) {

	// (Only within the square: past its edge the shore isn't drawn where it is.)
	const [ w, h ] = Array.isArray( half ) ? half : [ half, half ], inBox = ( [ x, y ] ) => Math.abs( x ) < w - 2 && Math.abs( y ) < h - 2;
	const tracks = joinTracks( pieces.map( ( { id, name, line } ) => ( { name: String( id ?? name ), line } ) ) ).map( ( { name, line } ) => ( { name, line, long: lengths( line ).at( - 1 ) } ) ), hops = tracks.filter( ( { line, long } ) => long > 60 && long < 1800 && line.every( inBox ) && ! driven( ...line[ 0 ] ) && ! driven( ...line.at( - 1 ) ) && ( all => all.filter( p => wet( ...p ) ).length > all.length * 0.6 )( spots( line ) ) );
	const docks = [], near = p => { let i = docks.findIndex( q => Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) < 30 ); if ( i < 0 ) i = docks.push( p ) - 1; return i; };
	const edges = [];
	for ( const hop of hops ) {

		const a = near( hop.line[ 0 ] ), b = near( hop.line.at( - 1 ) );
		Object.assign( hop, { a, b } );
		if ( a !== b && ! edges.some( e => e.a === a && e.b === b || e.a === b && e.b === a ) ) edges.push( hop );

	}

	const routes = [], taken = new Set(), met = new Set();
	while ( routes.length < 4 ) {

		// (The longest way that calls at no dock twice; a harbour with very many isn't looked at to the end.)
		let best = { long: 0, way: [] }, looks = 0;
		const go = ( at, way, seen, long ) => {

			if ( ++ looks > 20000 ) return;
			if ( long > best.long ) best = { long, way: way.slice() };
			for ( const e of edges ) if ( ! taken.has( e ) && ( e.a === at || e.b === at ) ) { const to = e.a === at ? e.b : e.a; if ( seen.has( to ) ) continue; seen.add( to ); way.push( [ e, e.a === at ] ); go( to, way, seen, long + e.long ); way.pop(); seen.delete( to ); }

		};

		const linked = new Set( docks.flatMap( ( p, i ) => [ ...met ].some( k => Math.hypot( docks[ k ][ 0 ] - p[ 0 ], docks[ k ][ 1 ] - p[ 1 ] ) < 1500 ) ? [ i ] : [] ) );
		docks.forEach( ( _, i ) => ( ! routes.length || linked.has( i ) ) && go( i, [], new Set( [ i ] ), 0 ) );
		// (Once there's one, the other hops near it are its boats' too: a branch.)
		if ( best.way.length < ( routes.length ? 1 : 3 ) || best.long < ( routes.length ? 250 : 350 ) ) break;
		const legs = best.way.map( ( [ e, on ] ) => on ? e.line : e.line.slice().reverse() ), line = [], calls = [];
		legs.forEach( ( leg, i ) => { line.push( ...leg.slice( i ? 1 : 0, - 1 ) ); if ( i < legs.length - 1 ) calls.push( line.length ); line.push( leg.at( - 1 ) ); } );
		// Beside each dock: out on the water the boat comes and goes by.
		const stops = [ 0, ...calls, line.length - 1 ], put = stops.map( i => {

			const p = line[ i ], to = q => { if ( ! q ) return [ 0, 0 ]; const l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1; return [ ( q[ 0 ] - p[ 0 ] ) / l, ( q[ 1 ] - p[ 1 ] ) / l ]; }, a = to( line[ i - 1 ] ), b = to( line[ i + 1 ] ), way = Math.atan2( a[ 1 ] + b[ 1 ], a[ 0 ] + b[ 0 ] );
			for ( let r = 3; r <= 40; r += 1.5 ) for ( const turn of [ 0, 0.5, - 0.5, 1, - 1, 1.6, - 1.6 ] ) { const x = p[ 0 ] + Math.cos( way + turn ) * r, y = p[ 1 ] + Math.sin( way + turn ) * r; if ( wet( x, y ) && ! dock( x, y ) ) return [ x, y ]; }
			return p;

		} );
		stops.forEach( ( i, k ) => { line[ i ] = put[ k ]; } );
		const far = lengths( line );
		// (A floating stage where the map has no dock: from the nearest shore out to the boat's side.)
		const landings = put.flatMap( p => {

			if ( [ 5, 10, 16, 24 ].some( r => Array.from( { length: 12 }, ( _, k ) => k * Math.PI / 6 ).some( a => dock( p[ 0 ] + Math.cos( a ) * r, p[ 1 ] + Math.sin( a ) * r ) ) ) ) return [];
			for ( let r = 8; r <= 60; r += 2 ) for ( let k = 0; k < 24; k ++ ) { const u = Math.cos( k * Math.PI / 12 ), v = Math.sin( k * Math.PI / 12 ), shore = [ p[ 0 ] + u * r, p[ 1 ] + v * r ]; if ( ! wet( ...shore ) ) return [ { shore, bow: [ p[ 0 ] + u * 2, p[ 1 ] + v * 2 ], gap: r - 2 } ]; }
			return [];

		} );
		routes.push( { boat: 'hopper', name: '', line, gone: 0, landings, calls: calls.map( i => Math.round( far[ i ] * 10 ) / 10 ) } );
		for ( const [ e ] of best.way ) { taken.add( e ); met.add( e.a ); met.add( e.b ); }

	}

	// (Nor does a bigger boat sail a short one that runs on past the edge from one of their docks.)
	const theirs = new Set( tracks.filter( ( { line, long } ) => long < 1800 && [ line[ 0 ], line.at( - 1 ) ].some( p => [ ...met ].some( k => Math.hypot( docks[ k ][ 0 ] - p[ 0 ], docks[ k ][ 1 ] - p[ 1 ] ) < 30 ) ) ).map( t => t.name ) );
	return { routes, left: pieces.filter( ( { id, name } ) => ! theirs.has( String( id ?? name ) ) ) };

}

/**
 * The routes sailed in a square.
 * @param pieces { name, line: [ [ x, y ] ... ] }: a line can be cut where a tile of the map ends
 * @param half the square's half side, or its [ east, north ]; wet( x, y ): whether there's open water there, in the square
 * @param driven( x, y ): whether a road that cars drive on ends there: the route takes them
 * @param theirs( x, y ): whether a landmark's own berth is there, with its own ships in it: no other car ferry comes in
 * @returns [ { boat, name, line: [ [ x, y ] ... ], gone: which ends go on out of sight (1 its start, 2 its end), landings: where it comes in: [ { shore: [ x, y ], bow: [ x, y ] (as near as the boat's bow comes), piles } ] } ], the known ones first
 */
export function planFerries( pieces, { half, wet, driven = () => false, theirs = () => false } ) {

	const made = [], [ w, h ] = Array.isArray( half ) ? half : [ half, half ], inBox = ( [ x, y ], more = 0 ) => Math.abs( x ) <= w + more && Math.abs( y ) <= h + more;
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
export function sailing( { boat, line, gone, calls = [] } ) {

	const { long, beam, speed, both, ease = 130 } = BOATS[ boat ], far = lengths( line ), all = far.at( - 1 ), n = Math.max( 8, Math.round( all / ( ease < 100 ? 3 : 8 ) ) ), when = [ 0 ];
	// (Slowly in and out of a landing.)
	const pace = d => speed * Math.min( 1, 0.16 + ( gone & 1 ? 9 : d / ease ), 0.16 + ( gone & 2 ? 9 : ( all - d ) / ease ), ...calls.map( c => 0.16 + Math.abs( d - c ) / ease ) );
	// (How far it is at each of those times: at a dock on the way the same twice, while it waits there.)
	const at_ = [ 0 ], halts = calls.slice();
	for ( let i = 1; i <= n; i ++ ) {

		const to = all * i / n;
		for ( ; halts.length && halts[ 0 ] <= to; halts.shift() ) { const c = halts[ 0 ], b = at_.at( - 1 ); at_.push( c, c ); when.push( when.at( - 1 ) + ( c - b ) / pace( ( b + c ) / 2 ) ); when.push( when.at( - 1 ) + CALL ); }
		const b = at_.at( - 1 );
		at_.push( to ); when.push( when.at( - 1 ) + ( to - b ) / pace( ( b + to ) / 2 ) );

	}

	const last = when.length - 1, trip = when[ last ], round = 2 * ( trip + REST );
	const spot = d => {

		let k = 1;
		while ( k < line.length - 1 && far[ k ] < d ) k ++;
		const t = Math.max( 0, Math.min( 1, ( d - far[ k - 1 ] ) / ( far[ k ] - far[ k - 1 ] || 1 ) ) );
		return [ line[ k - 1 ][ 0 ] + ( line[ k ][ 0 ] - line[ k - 1 ][ 0 ] ) * t, line[ k - 1 ][ 1 ] + ( line[ k ][ 1 ] - line[ k - 1 ][ 1 ] ) * t ];

	};

	const along = t => { let i = Math.min( last, Math.max( 1, Math.floor( t / trip * last ) ) ); while ( i > 1 && when[ i - 1 ] > t ) i --; while ( i < last && when[ i ] < t ) i ++; return at_[ i - 1 ] + ( at_[ i ] - at_[ i - 1 ] ) * ( t - when[ i - 1 ] ) / ( when[ i ] - when[ i - 1 ] || 1 ); };
	return { round, // (When it has just come in, at an end that isn't out of sight.)
		docked: gone & 2 ? gone & 1 ? null : round - REST + 1 : trip + 1, at( time ) {

		const t = ( time % round + round ) % round, half = round / 2, out = t < half, gone_ = ( t % half ), under = gone_ < trip, d = under ? along( out ? gone_ : trip - gone_ ) : out ? all : 0;
		// (By where its two ends would be on the line, so that it comes round a bend as it goes.)
		const reach = Math.min( long * 0.45, all / 4 ), p = spot( Math.max( 0, d - reach ) ), q = spot( Math.min( all, d + reach ) ), way = Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );
		let heading = out ? way : way + Math.PI;
		// (Waiting at a landing it turns round, if it has a front and a back.)
		if ( ! under && ! both ) heading += Math.PI * Math.min( 1, Math.max( 0, ( gone_ - trip - 4 ) / ( REST - 8 ) ) );
		// (To the right of the line, for the one coming the other way; less near its ends.)
		const aside = beam * 1.1 * Math.min( 1, d / ease / 1.54, ( all - d ) / ease / 1.54, ...calls.map( c => Math.abs( d - c ) / ease / 1.54 ) ), side = out ? 1 : - 1, mid = spot( d );
		const fades = Math.min( 1, gone & 1 ? d / 70 : 1, gone & 2 ? ( all - d ) / 70 : 1 );
		return { x: mid[ 0 ] + Math.cos( way ) * aside * side, y: mid[ 1 ] - Math.sin( way ) * aside * side, heading, speed: ! under || calls.some( c => Math.abs( d - c ) < 0.01 ) ? 0 : pace( d ), share: Math.max( 0, fades ) };

	} };

}
