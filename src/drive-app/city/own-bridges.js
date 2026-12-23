// The bridges that are drawn in shapes of their own: where each one's towers stand, how high its road is from end to end, and
// where on it the map's ways run. place.js lays the roads by it, landmarks.js draws the bridge over them (golden-gate.js,
// new-york-bridges.js). Plain JS, tested in node (scripts/test-city-new-york-bridges.mjs).
//
// `at`: its first and last tower ( lat, lon ), `top` m over the water; its side spans `side` m long ( [ before, after ] where they
// differ ); its road `high` m up at the middle and `ends` where the side spans stop; `lead` m more of it before the first.
// `lanes( way, d, b )`, on those whose ways are laid afresh: for one of the map's ways ( { path, bike, level, side }: which side of
// the middle it's on ), `d` m along: how far from the middle it runs and how high over the road, or null for one that isn't drawn;
// `foot`: how far past its ends its anchorages reach; `piers`: its other towers, from the first; `start`: a drive that begins on it does so far past
// its last tower, in that lane. `wide( way )`: how wide; `lost( way, d, s )`: whether one off its ends isn't drawn either.
const ease = t => { t = Math.min( 1, Math.max( 0, t ) ); return t * t * ( 3 - 2 * t ); };
const sign = v => v < 0 ? - 1 : 1;

// Brooklyn's promenade: how high over the road, in how many metres it climbs there, and how far from the middle it goes round a pier.
export const PROMENADE = { up: 5.4, climb: 100, round: 5.3 };
export const roundPier = ( d, b ) => ease( ( 14 - Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) ) / 9 );
export const climbing = ease;

export const OWN_BRIDGES = [
	{ own: 'golden-gate', test: /golden gate/i, at: [ [ 37.814013, - 122.477892 ], [ 37.825503, - 122.479235 ] ], top: 227, side: 343, high: 72, ends: [ 67, 50 ], lead: 100, half: 13.7 },
	// Two roads with the promenade up between them, which goes round the towers' middle piers. (The bicycle path: on the map it's
	// where the inner lane was until 2021. It's part of the road here.)
	{ own: 'brooklyn', test: /^brook[a-z]+ bridge( promenade| bicycle path)?$/i, at: [ [ 40.707269, - 73.998335 ], [ 40.704104, - 73.994355 ] ], top: 84.3, side: 283.5, high: 41.5, ends: [ 29, 29 ], half: 13.1, foot: [ 45, 45 ], start: [ 215, 8.1 ],
		lanes: ( { path, bike, side }, d, b ) => {

			if ( ! path ) return [ sign( side ) * 8.1, 0 ];
			if ( bike ) return null;
			return [ Math.abs( side ) < 0.8 ? 0 : sign( side ) * PROMENADE.round * roundPier( d, b ), PROMENADE.up * ease( Math.min( d, b.long - d ) / PROMENADE.climb ) ];

		},
		wide: ( { path }, across ) => path ? across > 1.2 ? 2.8 : 4.4 : 9,
		lost: ( { bike }, d, s ) => bike && Math.abs( s ) < 8 && d > - 440 && d < 1290 },
	// Its lower road down the middle, a subway line and over it an upper road either side of that, a walk outside each.
	{ own: 'manhattan', test: /^manhattan bridge$/i, at: [ [ 40.708807, - 73.991497 ], [ 40.705114, - 73.98944 ] ], top: 102.4, side: 221, high: 42.5, ends: [ 35, 35 ], half: 18.4, foot: [ 62, 62 ], start: [ 170, 0 ],
		lanes: ( { path, level, side }, d, b ) => {

			if ( path ) return [ sign( side ) * ( 16.75 + 2.5 * ease( 2 - Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) / 9 ) ), 0 ];
			return level > 2 ? [ sign( side ) * 10.35, 5.6 * ease( Math.min( d, b.long - d ) / 170 ) ] : [ 0, 0 ];

		},
		wide: ( { path, level } ) => path ? 3 : level > 2 ? 7 : 10.6 },
	// Two roads each side, one within its trusses and one outside; the subway down the middle, the walks over that.
	{ own: 'williamsburg', test: /^williamsburg bridge$/i, at: [ [ 40.714352, - 73.974688 ], [ 40.712719, - 73.969313 ] ], top: 102, side: 182, high: 43.5, ends: [ 38, 38 ], half: 17.9, foot: [ 40, 40 ], start: [ 130, 8 ],
		lanes: ( { path, side } ) => path ? [ sign( side ) * 2.6, 6.4 ] : [ sign( side ) * ( Math.abs( side ) > 10.6 ? 14.7 : 8 ), 0 ],
		wide: ( { path } ) => path ? 3.4 : 6.1 },
	// A steel bridge that holds itself up, on four piers: two roads between its trusses, two over those, a walk outside each.
	{ own: 'queensboro', test: /^queensboro bridge$/i, at: [ [ 40.758839, - 73.959019 ], [ 40.755026, - 73.950246 ] ], top: 107, side: [ 143, 140 ], high: 42, ends: [ 30, 34 ], half: 14.4, foot: [ 12, 12 ], piers: [ 360, 552 ], start: [ 100, 4.5 ],
		lanes: ( { path, level, side } ) => path ? [ sign( side ) * 12.35, 0 ] : level > 2 ? [ sign( side ) * 3.95, 7.4 ] : [ sign( side ) * 4.5, 0 ],
		wide: ( { path, level } ) => path ? 3.4 : level > 2 ? 7.4 : 8.6 },
];

/** One of them laid on a map: `project( lat, lon )` its metres east and north. */
export function layBridge( entry, project ) {

	const { at, side, lead = 0, high, ends } = entry, [ before, after ] = Array.isArray( side ) ? side : [ side, side ];
	const [ [ px, py ], [ qx, qy ] ] = at.map( spot => project( ...spot ) ), apart = Math.hypot( qx - px, qy - py ), ux = ( qx - px ) / apart, uy = ( qy - py ) / apart;
	const t0 = before + lead, t1 = t0 + apart, long = t1 + after, ax = px - ux * t0, ay = py - uy * t0, mid = ( t0 + t1 ) / 2;
	return { ...entry, t0, t1, long, lead, ax, ay, ux, uy, piers: [ t0, ...( entry.piers ?? [] ).map( d => t0 + d ), t1 ],
		// How high its road is, `d` m along it.
		road: d => d <= lead ? ends[ 0 ] : d >= long ? ends[ 1 ] : d < mid ? high - ( high - ends[ 0 ] ) * ( ( mid - d ) / ( mid - lead ) ) ** 2 : high - ( high - ends[ 1 ] ) * ( ( d - mid ) / ( long - mid ) ) ** 2,
		// How far along it a spot is and how far to its left, and the other way.
		spot: ( x, y ) => [ ( x - ax ) * ux + ( y - ay ) * uy, - ( x - ax ) * uy + ( y - ay ) * ux ],
		place: ( d, s ) => [ ax + ux * d - uy * s, ay + uy * d + ux * s ],
		// How much of it is in a square `half` m to a side of the middle: from and to, along it.
		within: half => {

			let from = 0, to = long;
			for ( const [ a, u ] of [ [ ax, ux ], [ ay, uy ] ] ) { const m = ( - half - a ) / ( u || 1e-9 ), n = ( half - a ) / ( u || 1e-9 ); from = Math.max( from, Math.min( m, n ) ); to = Math.min( to, Math.max( m, n ) ); }
			return [ from, to ];

		} };

}

/**
 * One of the map's ways that a bridge carries, cut where the bridge begins and ends: what's off it as the map has it, what's on it
 * where that bridge has it.
 * @param line [ [ x, y ], ... ]
 * @param way { path, bike, level }
 * @returns [ { line, on: { wide, rise( x, y ): its height } or null, by } ], or null if it isn't on the bridge at all. `by`, on the
 * road just off it: { wide, t }, on its way from the bridge's width ( t 0 ) to its own ( 1 ), a step narrower every few metres
 */
const TAPER = 6, STEP = 5;
export function layWay( b, line, way ) {

	const at = line.map( p => b.spot( ...p ) );
	if ( b.lost && at.every( ( [ d, s ] ) => b.lost( way, d, s ) ) ) return [];
	// Its points closer together, one of them at each end of the bridge.
	const fine = [], ends = [ 0, b.long ];
	if ( ! way.path ) for ( let k = 1; k <= TAPER; k ++ ) ends.push( - k * STEP, b.long + k * STEP );
	for ( let i = 0; i < line.length; i ++ ) {

		if ( i ) {

			const [ d0, s0 ] = at[ i - 1 ], [ d1, s1 ] = at[ i ], n = Math.ceil( Math.abs( d1 - d0 ) / 6 ), cuts = [];
			for ( let k = 1; k < n; k ++ ) cuts.push( k / n );
			for ( const end of ends ) if ( ( d0 - end ) * ( d1 - end ) < 0 ) cuts.push( ( end - d0 ) / ( d1 - d0 ) );
			for ( const t of cuts.sort( ( p, q ) => p - q ) ) fine.push( [ d0 + ( d1 - d0 ) * t, s0 + ( s1 - s0 ) * t, null ] );

		}

		fine.push( [ ...at[ i ], line[ i ] ] );

	}

	if ( ! fine.some( ( [ d, s ] ) => d > 1 && d < b.long - 1 && Math.abs( s ) < b.half + 14 ) ) return null;
	const pieces = [];
	let piece = null;
	// (-1 on it; off it, how many steps from it.)
	const on = d => d > 1e-6 && d < b.long - 1e-6 ? - 1 : way.path ? TAPER : Math.min( TAPER, Math.floor( Math.max( - d, d - b.long ) / STEP ) );
	for ( let i = 1; i < fine.length; i ++ ) {

		const step = on( ( fine[ i - 1 ][ 0 ] + fine[ i ][ 0 ] ) / 2 );
		if ( ! piece || piece.step !== step ) pieces.push( piece = { step, points: [ fine[ i - 1 ] ] } );
		piece.points.push( fine[ i ] );

	}

	return pieces.flatMap( ( { step, points } ) => {

		if ( step >= TAPER ) return [ { line: points.map( ( [ d, s, p ] ) => p ?? b.place( d, s ) ), on: null } ];
		const side = points.reduce( ( sum, p ) => sum + p[ 1 ], 0 ) / points.length;
		if ( step >= 0 ) return [ { line: points.map( ( [ d, s, p ] ) => p ?? b.place( d, s ) ), on: null, by: { wide: b.wide( { ...way, side }, 0 ), t: ( step + 0.5 ) / TAPER } } ];
		let across = 0;
		const laid = points.map( ( [ d, s ] ) => {

			const to = b.lanes( { ...way, side }, d, b );
			if ( ! to ) return null;
			across = Math.max( across, Math.abs( to[ 0 ] ) );
			// (Over its first and last metres, from where the map has it.)
			const t = ease( Math.min( d, b.long - d ) / 60 );
			return b.place( d, s + ( to[ 0 ] - s ) * t );

		} );
		if ( laid.includes( null ) ) return [];
		return [ { line: laid, on: { bridge: b.own, path: way.path, wide: b.wide( { ...way, side }, across ), rise: ( x, y ) => { const [ d ] = b.spot( x, y ); return b.road( d ) + b.lanes( { ...way, side }, Math.min( b.long, Math.max( 0, d ) ), b )[ 1 ]; } } } ];

	} );

}
