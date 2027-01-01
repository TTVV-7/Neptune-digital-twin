// Tankers at the oil docks: any pier out over the sea by an oil yard or a refinery (refinery-plan.js), anywhere, with room for one alongside.
// The ships are models of their own (scripts/blender/tankship.py), set down as a dock's are (docks-plan.js).
export const TANKERS = [ { id: 'port-tanker', long: 228, beam: 40 }, { id: 'port-tanker-small', long: 174, beam: 28.6 } ];
const NEAR = 450, GAP = 4, MOST = 3;

const inside = ( ring, x, y ) => { let is = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) is = ! is; } return is; };
const spots = ( line, every ) => line.slice( 1 ).flatMap( ( b, i ) => { const a = line[ i ], n = Math.max( 1, Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / every ) ); return Array.from( { length: n + 1 }, ( _, k ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n ] ); } );
// Whether two ships' boxes touch: { at, dir, long, beam }, by the corners of each in the other and a row down its middle.
const within = ( ship, [ x, y ], more ) => { const dx = x - ship.at[ 0 ], dy = y - ship.at[ 1 ]; return Math.abs( dx * ship.dir[ 0 ] + dy * ship.dir[ 1 ] ) < ship.long / 2 + more && Math.abs( dx * ship.dir[ 1 ] - dy * ship.dir[ 0 ] ) < ship.beam / 2 + more; };
const sample = ship => [ - 0.5, - 0.3, - 0.1, 0.1, 0.3, 0.5 ].flatMap( t => [ - 0.5, 0, 0.5 ].map( s => [ ship.at[ 0 ] + ship.dir[ 0 ] * ship.long * t - ship.dir[ 1 ] * ship.beam * s, ship.at[ 1 ] + ship.dir[ 1 ] * ship.long * t + ship.dir[ 0 ] * ship.beam * s ] ) );

/**
 * @param yards the oil yards' rings (m)
 * @param piers [ { points (m), ring: whether it's an outline or a line down its middle, wide (m, a line's) } ]
 * @param half the square's half side (m); wet( east, north ): the sea; free( east, north ): whether nothing of a landmark's own is there
 * @param arms filled with where the loading arms go, one platform beside each ship: [ east, north, heading ] (rad; the ship on its left)
 * @return [ { id, code, at, heading, size, parts } ] as landmarks.js takes a dock
 */
export function planTankers( yards, piers, { half, wet, free = () => true, arms = [] } ) {

	if ( ! yards.length || ! piers.length ) return [];
	const shores = yards.map( ring => spots( [ ...ring, ring[ 0 ] ], 25 ) ), ships = [];
	const all = piers.map( pier => ( { ...pier, on: spots( pier.ring ? [ ...pier.points, pier.points[ 0 ] ] : pier.points, 5 ) } ) );
	const berths = [];
	for ( const pier of all ) {

		const xs = pier.on.map( q => q[ 0 ] ), ys = pier.on.map( q => q[ 1 ] );
		if ( Math.hypot( Math.max( ...xs ) - Math.min( ...xs ), Math.max( ...ys ) - Math.min( ...ys ) ) < 30 ) continue;
		const yard = shores.findIndex( ( shore, i ) => pier.on.some( ( q, k ) => k % 3 === 0 && ( inside( yards[ i ], ...q ) || shore.some( s => Math.hypot( s[ 0 ] - q[ 0 ], s[ 1 ] - q[ 1 ] ) < NEAR ) ) ) );
		if ( yard < 0 ) continue;
		const line = pier.ring ? [ ...pier.points, pier.points[ 0 ] ] : pier.points;
		for ( let i = 1; i < line.length; i ++ ) {

			const a = line[ i - 1 ], b = line[ i ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			if ( l < 14 ) continue;
			const dir = [ ( b[ 0 ] - a[ 0 ] ) / l, ( b[ 1 ] - a[ 1 ] ) / l ];
			for ( const side of [ 1, - 1 ] ) {

				const out = [ - dir[ 1 ] * side, dir[ 0 ] * side ], m = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
				if ( pier.ring && inside( pier.points, m[ 0 ] + out[ 0 ], m[ 1 ] + out[ 1 ] ) ) continue;
				berths.push( { yard, m, dir, out, l, off: GAP + ( pier.ring ? 0 : pier.wide / 2 ) } );

			}

		}

	}

	// The longest faces first: a berth's own, before a corner's.
	const count = {};
	for ( const { yard, m, dir, out, l, off } of berths.sort( ( a, b ) => b.l - a.l ) ) for ( const shift of l > 120 ? [ 0, l / 2 - 40, 40 - l / 2 ] : [ 0 ] ) {

		if ( ( count[ yard ] ?? 0 ) >= MOST ) break;
		for ( const kind of TANKERS ) {

			const at = [ 0, 1 ].map( i => m[ i ] + dir[ i ] * shift + out[ i ] * ( off + kind.beam / 2 ) ), ship = { ...kind, at, dir };
			if ( Math.max( Math.abs( at[ 0 ] ), Math.abs( at[ 1 ] ) ) > half - 30 ) continue;
			// (Water all round her, and open water beyond for her to come in by; no other pier in her way, no other ship.)
			if ( ! sample( { ...ship, long: ship.long + 30, beam: ship.beam + 2 } ).every( q => wet( ...q ) && free( ...q ) ) ) continue;
			if ( ! [ - 0.5, 0, 0.5 ].every( t => [ 25, 60, 95 ].every( v => wet( at[ 0 ] + dir[ 0 ] * ship.long * t + out[ 0 ] * ( ship.beam / 2 + v ), at[ 1 ] + dir[ 1 ] * ship.long * t + out[ 1 ] * ( ship.beam / 2 + v ) ) ) ) ) continue;
			if ( all.some( pier => pier.on.some( q => within( ship, q, 1.5 ) ) ) ) continue;
			if ( ships.some( other => sample( ship ).some( q => within( other, q, 14 ) ) || sample( other ).some( q => within( ship, q, 14 ) ) ) ) continue;
			ships.push( ship );
			// (The arms by her middle, where her pipes come up: out over the water or on the pier, not on land.)
			const foot = [ 0, 1 ].map( i => m[ i ] + dir[ i ] * shift + out[ i ] * ( off - 2.6 ) ), under = [ 0, 1 ].map( i => foot[ i ] - out[ i ] * 6 );
			if ( all.some( pier => pier.ring && inside( pier.points, ...under ) ) || wet( ...under ) ) arms.push( [ ...foot, Math.atan2( out[ 1 ], - out[ 0 ] ) ] );
			count[ yard ] = ( count[ yard ] ?? 0 ) + 1;
			break;

		}

	}

	return ships.map( ship => ( { id: 'dock', code: true, at: ship.at.map( v => Math.round( v * 10 ) / 10 ), heading: Math.round( ( Math.atan2( ship.dir[ 0 ], ship.dir[ 1 ] ) * 180 / Math.PI + 360 ) % 360 * 10 ) / 10, size: [ Math.round( ship.beam ), ship.long ], parts: [ [ ship.id, 0, 0, 0, 0 ] ] } ) );

}
