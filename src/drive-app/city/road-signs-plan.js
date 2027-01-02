// The signs along the roads, besides the stop signs (streetlife.js) and a motorway's exits (exit-signs.js): speed limits where the open map
// says what it is, a school's zone, people crossing where there are no lights, no entry to a one-way street from its far end, and arrows round a sharp bend out
// of town. Plain sums: road-signs.js draws them.

/** A road's speed limit by the open map (Overture's speed_limits): km/h, or under 0 for miles an hour; 0 for none said, or one that changes. */
export function limitOf( p ) {

	if ( ! p.speed_limits ) return 0;
	try {

		const rules = JSON.parse( p.speed_limits ).filter( rule => rule.max_speed && ! rule.when && ! rule.is_max_speed_variable );
		const long = ( { between } ) => between ? between[ 1 ] - between[ 0 ] : 1, rule = rules.sort( ( a, b ) => long( b ) - long( a ) )[ 0 ];
		if ( ! rule || long( rule ) < 0.6 ) return 0;
		const { value, unit } = rule.max_speed;
		return value >= 5 && value <= 140 && value % 5 === 0 ? unit === 'mph' ? - value : value : 0;

	} catch { return 0; }

}

/** Whose signs they are: 'canada', 'usa', or 'world' (the ring of red, near enough everywhere else). */
export const signsOf = ( lat, lon ) => lon > - 169 && lon < - 52 && lat > 24.4 && ! ( lat < 32.5 && lon < - 97 && lat < 32.5 - ( lon + 117.1 ) * 0.62 ) ? lat > 49 && lon > - 141 || [ [ 48.3, 49, - 125.5, - 123.25 ], [ 45, 49, - 75.5, - 71 ], [ 46, 49, - 71, - 69.9 ], [ 43, 49, - 67, - 52 ], [ 42.95, 45.4, - 82.4, - 78.95 ], [ 43.6, 45.4, - 79, - 76.6 ], [ 45, 49, - 84, - 75 ], [ 41.6, 42.95, - 83, - 79 ] ].some( ( [ s, n, w, e ] ) => lat > s && lat < n && lon > w && lon < e ) ? 'canada' : 'usa' : 'world';

/**
 * @param city { roads (place.js's: [ line (dm), width, kind, deck heights or null, ... , [ 7 ] 1 for a motorway ]), limits (the first two points of a road's line => limitOf()), lanes (=> [ ..., flags: 16 one way ]), services }
 * @param net roadnet.js's: its junctions and ways in, and which side they drive on
 * @param street( x, y, by ) whether a road's within so much; free( x, y ) whether nothing stands there; crossings [ [ x, y ] ] where people cross with no lights; lived( x, y ) whether there are houses by
 * @returns [ { kind: 'limit' | 'school' | 'walkers' | 'noentry' | 'bend', at: [ x, y ], heading (from north: the way it looks), value } ] (value: limitOf()'s, or for an arrow -1 left, 1 right as you look at it)
 */
export function planRoadSigns( city, net, { half = Infinity, hand = net?.hand ?? 1, street = () => false, free = () => true, crossings = [], lived = () => true, most = 900 } = {} ) {

	const list = [], cells = new Map(), CELL = 60;
	const near = ( x, y, by, test ) => { const r = Math.ceil( by / CELL ), cx = Math.floor( x / CELL ), cy = Math.floor( y / CELL ); for ( let b = - r; b <= r; b ++ ) for ( let a = - r; a <= r; a ++ ) for ( const one of cells.get( `${ cx + a },${ cy + b }` ) ?? [] ) if ( Math.hypot( one.at[ 0 ] - x, one.at[ 1 ] - y ) < by && test( one ) ) return true; return false; };
	const turned = ( a, b ) => Math.abs( Math.atan2( Math.sin( a - b ), Math.cos( a - b ) ) );
	// One beside a road at x, y, seen by whoever goes along ux, uy: on their own side, or `over` the other.
	const put = ( kind, x, y, ux, uy, width, value = 0, over = false, faces = null ) => {

		const side = over ? - hand : hand;
		for ( const out of [ 0.75, 1.15, 1.6 ] ) {

			const e = x + uy * side * ( width / 2 + out ), n = y - ux * side * ( width / 2 + out );
			if ( Math.max( Math.abs( e ), Math.abs( n ) ) > half - 4 || street( e, n, 0.35 ) || ! free( e, n ) || near( e, n, kind === 'bend' ? 4 : 2.6, () => true ) ) continue;
			const one = { kind, at: [ e, n ], heading: faces ?? Math.atan2( - ux, - uy ), value }, key = `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
			list.push( one );
			cells.has( key ) ? cells.get( key ).push( one ) : cells.set( key, [ one ] );
			return one;

		}
		return null;

	};
	// Along a road's line: its points so far apart.
	const spots = ( line, from, step ) => { const out = []; let left = from; for ( let i = 0; i + 3 < line.length; i += 2 ) { const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, dx = line[ i + 2 ] / 10 - ax, dy = line[ i + 3 ] / 10 - ay, d = Math.hypot( dx, dy ); if ( d < 0.05 ) continue; for ( ; left < d; left += step ) out.push( [ ax + dx * left / d, ay + dy * left / d, dx / d, dy / d ] ); left -= d; } return out; };
	const keyOf = line => line.slice( 0, 4 ).join(), plain = road => ! road[ 3 ] && ! road[ 6 ] && road[ 2 ] !== 'path' && road[ 1 ] >= 5;

	// Where a one-way street comes out: no entry to it there.
	for ( const { nodes, approaches } of net?.junctions ?? [] ) for ( const node of nodes ) for ( const { edge, way } of node.arms ) {

		// (An arm driven to here and never from: its other end is the way in.)
		if ( ! edge.oneway || edge.bridge || edge.tunnel || edge.highway || edge.length < 18 || ! way || approaches.length < 2 && node.arms.length < 3 ) continue;
		const d = Math.min( edge.trim[ 1 ] + 2.5, edge.length / 2 ), { p } = edge.middle, line = Array.from( p, v => v * 10 ).reduce( ( all, v, i, a ) => { if ( i % 2 === 0 ) all.unshift( v, a[ i + 1 ] ); return all; }, [] );
		const [ spot ] = spots( line, d, 1e9 );
		if ( ! spot ) continue;
		for ( const over of edge.width > 9 ? [ false, true ] : [ false ] ) put( 'noentry', ...spot, edge.width, 0, over );

	}
	for ( const road of city.roads ) {

		const [ line, width ] = road, oneway = ( city.lanes?.[ keyOf( line ) ]?.[ 3 ] ?? 0 ) & 16, value = city.limits?.[ keyOf( line ) ];
		if ( ! value || ! plain( road ) || road[ 7 ] ) continue;
		// A limit a little past each corner it's met at, and again every third of a kilometre.
		for ( const dir of oneway ? [ 1 ] : [ 1, - 1 ] ) {

			const way = dir > 0 ? line : line.reduce( ( all, v, i ) => { if ( i % 2 === 0 ) all.unshift( v, line[ i + 1 ] ); return all; }, [] );
			for ( const [ x, y, ux, uy ] of spots( way, 22, 30 ) ) {

				const looks = Math.atan2( - ux, - uy );
				if ( ! near( x, y, 330, one => one.kind === 'limit' && one.value === value && turned( one.heading, looks ) < 0.9 ) ) put( 'limit', x, y, ux, uy, width, value );

			}

		}

	}
	// A school: its sign on the streets by it, before you get there.
	const schools = ( city.services?.list ?? [] ).filter( one => one.kind === 'school' ).map( one => one.at );
	for ( const [ sx, sy ] of schools ) for ( const road of city.roads ) {

		const [ line, width ] = road;
		if ( ! plain( road ) || road[ 7 ] || width < 6 ) continue;
		const oneway = ( city.lanes?.[ keyOf( line ) ]?.[ 3 ] ?? 0 ) & 16;
		for ( const [ x, y, ux, uy ] of spots( line, 8, 16 ) ) {

			const d = Math.hypot( x - sx, y - sy ), to = ( ( sx - x ) * ux + ( sy - y ) * uy ) / ( d || 1 );
			if ( d < 55 || d > 105 || Math.abs( to ) < 0.6 || to < 0 && oneway ) continue;
			const k = Math.sign( to ), looks = Math.atan2( - ux * k, - uy * k );
			if ( ! near( x, y, 120, one => one.kind === 'school' && turned( one.heading, looks ) < 1 ) ) put( 'school', x, y, ux * k, uy * k, width );

		}

	}
	for ( const { x, y, ux, uy, width, oneway } of crossings ) for ( const k of oneway ? [ 1 ] : [ 1, - 1 ] ) if ( ! near( x, y, 9, one => one.kind === 'walkers' && turned( one.heading, Math.atan2( - ux * k, - uy * k ) ) < 1 ) ) put( 'walkers', x - ux * k * 2.6, y - uy * k * 2.6, ux * k, uy * k, width, hand );
	// Round the outside of a bend that turns more than half a right angle inside fifty metres, where nobody lives: an arrow every so often.
	for ( const road of city.roads ) {

		const [ line, width ] = road;
		if ( ! plain( road ) || road[ 7 ] || width < 5.5 ) continue;
		const all = spots( line, 2, 4 );
		for ( let i = 6; i + 6 < all.length; i ++ ) {

			const [ x, y, ux, uy ] = all[ i ], [ , , ax, ay ] = all[ i - 6 ], [ , , bx, by ] = all[ i + 6 ], turn = Math.atan2( ax * by - ay * bx, ax * bx + ay * by );
			if ( Math.abs( turn ) < 0.85 || lived( x, y ) ) continue;
			// (On the outside: the right of a bend to the left. They look back along the road at whoever comes, both ways by turns.)
			const s = turn > 0 ? 1 : - 1, k = Math.round( i / 3 ) % 2 ? 1 : - 1;
			if ( i % 3 ) continue;
			put( 'bend', x, y, ux * k, uy * k, width, turn > 0 === k > 0 ? - 1 : 1, ( s * k > 0 ) !== hand > 0 );

		}

	}
	// (The nearest the middle first, when there are too many.)
	return list.length > most ? list.sort( ( a, b ) => Math.hypot( ...a.at ) - Math.hypot( ...b.at ) ).slice( 0, most ) : list;

}

/** Where people cross a road with no lights or stop sign there to hold the traffic, from roadnet.js's: planRoadSigns()'s `crossings`. */
export function crossingsOf( net ) {

	const out = [];
	for ( const [ x, y, turn ] of net?.crossings ?? [] ) {

		const spot = net.nearest( x / 10, y / 10, 6, edge => ! edge.bridge && ! edge.tunnel && ! edge.highway && edge.width >= 7 );
		if ( ! spot ) continue;
		const { edge, d } = spot, way = net.headingFrom( edge, 0 );
		if ( Math.abs( Math.cos( turn / 10 * Math.PI / 180 - way ) ) < 0.7 ) continue;
		if ( [ edge.a, edge.b ].some( ( node, end ) => ( end ? edge.length - d : d ) < edge.trim[ end ] + 8 && node.junction && edge.ways.some( way => way?.node === node && way.rule !== 'go' ) ) ) continue;
		const p = edge.middle.p; let at = 0, k = 2;
		for ( ; k + 2 < p.length; k += 2 ) { at += Math.hypot( p[ k ] - p[ k - 2 ], p[ k + 1 ] - p[ k - 1 ] ); if ( at > d ) break; }
		const ux = p[ k ] - p[ k - 2 ], uy = p[ k + 1 ] - p[ k - 1 ], l = Math.hypot( ux, uy ) || 1;
		out.push( { x: x / 10, y: y / 10, ux: ux / l, uy: uy / l, width: edge.width, oneway: edge.oneway } );

	}
	return out;

}
