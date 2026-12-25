// The bridges that are drawn in shapes of their own: where each one's towers stand, how high its road is from end to end, and
// where on it the map's ways run. place.js lays the roads by it, landmarks.js draws the bridge over them (golden-gate.js,
// new-york-bridges.js). Plain JS, tested in node (scripts/test-city-new-york-bridges.mjs).
//
// `at`: its first and last tower ( lat, lon ), `top` m over the water; its side spans `side` m long ( [ before, after ] where they
// differ ); `called`: its name, where the map's ways have several; its road `high` m up at the middle and `ends` where the side spans stop; `lead` m more of it before the first.
// `lanes( way, d, b )`, on those whose ways are laid afresh: for one of the map's ways ( { path, bike, name, level, side }: which side of
// the middle it's on ), `d` m along: how far from the middle it runs and how high over the road, or null for one that isn't drawn;
// `foot`: how far past its ends its anchorages reach; `walks`: from and to how far out the map has its walks, where they've no name; `under`: how far below its road its lower floor's underside is; `piers`: its other towers, from the first; `start`: a drive that begins on it does so far past
// its last tower, in that lane. `wide( way )`: how wide; `lost( way, d, s )`: whether one off its ends isn't drawn either;
// `profile`: its road's height every `step` m, for one that isn't an even curve; `lies`: how much of its start lies on the ground; `settles`: how soon its ways are where it
// has them (60 m); `sections( along )`: its lanes, as street-section.js writes them, on a line going its way or back; `begin`: a drive that
// begins on it starts so far along instead, in that lane, going on over it;
// `approach`: the streets on from it with the same lanes, if they go both ways.
// `dug( way, d )`: whether one off them goes in a tunnel there (which begins or ends at one of its `cuts`), its `floor( d, ground )` so high.
const ease = t => { t = Math.min( 1, Math.max( 0, t ) ); return t * t * ( 3 - 2 * t ); };
const sign = v => v < 0 ? - 1 : 1;
// (A two-floored bridge's upper road, by its name: near its ends the map has either at any level.)
const upper = ( name, level ) => /upper/i.test( name ?? '' ) || ! /lower/i.test( name ?? '' ) && level > 1;

// Brooklyn's promenade: how high over the road, in how many metres it climbs there, and how far from the middle it goes round a pier.
export const PROMENADE = { up: 5.4, climb: 100, round: 5.3 };
export const roundPier = ( d, b ) => ease( ( 14 - Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) ) / 9 );
export const climbing = ease;
// The Triborough's walks: how far from the middle, out round its towers' legs.
export const roundLeg = ( d, b ) => 16.55 + 1.9 * ease( ( 15 - Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) ) / 9 );

// The Lions Gate's walks: outside its cables, and round its towers' legs.
export const LIONS_WALK = { out: 7.7, round: 1.55, wide: 2.4 };
export const roundLions = ( d, b ) => LIONS_WALK.out + LIONS_WALK.round * ease( ( 13 - Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) ) / 9 );

export const OWN_BRIDGES = [
	// (lions-gate.js) From the bluff in Stanley Park to the end of its viaduct on the North Shore, its road's height every 40 m by the city's lidar: up to
	// 67 m over the water and all the way down again. Three lanes, the middle one either way; a walk outside each cable.
	{ own: 'lions-gate', called: 'Lions Gate Bridge', test: /^([ns]b )?(lions gate bridge|stanley park causeway bike route)/i, approach: /^(lions gate bridge|stanley park causeway)$/i, at: [ [ 49.313249, - 123.140577 ], [ 49.316898, - 123.137222 ] ], top: 111, side: [ 187, 894 ], high: 67.2, ends: [ 51.4, 19.2 ], half: 9.1, foot: [ 0, 0 ], start: [ 300, 3.6 ], begin: [ - 46, - 3.6 ], walks: [ 5, 10 ], lies: 32, settles: 24, sections: along => along ? 'L36- S36 L36' : 'L36- S36- L36',
		profile: { step: 40, high: [ 51.41, 51.86, 53.64, 55.38, 57.19, 58.98, 60.68, 62.32, 63.86, 65.3, 66.51, 67.12, 67.12, 66.52, 65.25, 63.79, 62.28, 60.68, 59.02, 57.21, 55.41, 53.62, 51.81, 49.96, 48.05, 46.06, 44.15, 42.21, 40.26, 38.36, 36.4, 34.45, 32.51, 30.61, 28.65, 26.71, 24.76, 22.85, 20.91, 18.95 ] },
		lanes: ( { path, side }, d, b ) => path ? [ sign( side ) * roundLions( d, b ), 0.15 ] : [ 0, 0 ],
		wide: ( { path } ) => path ? LIONS_WALK.wide : 10.8 },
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
	// Two floors: four lanes each way on the upper, its road here, three each way within its trusses; a walk between each pair of cables,
	// which goes through the towers' legs. Its cables' far ends are in the rock of the Palisades, over in New Jersey: so's the lower road,
	// till it's out from under the upper one.
	{ own: 'george-washington', called: 'George Washington Bridge', test: /^(george washington bridge( (upper|lower) level)?|north ?walk|south ?walk)$/i, at: [ [ 40.852863, - 73.95877 ], [ 40.850469, - 73.946529 ] ], top: 184, side: [ 184, 183 ], high: 77, ends: [ 76, 62 ], half: 18.2, foot: [ 12, 78 ], under: 9.9, start: [ 170, 6.9 ],
		lanes: ( { path, name, level, side }, d, b ) => {

			if ( path ) return [ sign( side ) * ( 16.15 + 5.9 * ease( 2.2 - Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) / 13 ) ), 0 ];
			return upper( name, level ) ? [ sign( side ) * 7, 0 ] : [ sign( side ) * 6.3, - 8.7 ];

		},
		wide: ( { path, name, level } ) => path ? 2.3 : upper( name, level ) ? 13 : 11,
		cuts: [ - 430 ], dug: ( { path, name, level }, d ) => ! path && ! upper( name, level ) && d < 0 && d > - 430,
		// (Up from the bridge's lower floor to the ground, and out into the open where it's well to the side of the upper road.)
		floor: ( d, ground ) => 67.3 + ( ground - 67.3 ) * ( Math.min( 430, Math.max( 0, - d ) ) / 430 ) ** 1.6 },
	// Two floors again, the longest bridge in the country: on the upper one a lane down the middle too, which goes whichever way's the busier.
	{ own: 'verrazzano', test: /^verrazz?ano.narrows bridge$/i, at: [ [ 40.604062, - 74.052498 ], [ 40.608627, - 74.03837 ] ], top: 211, side: [ 345, 356 ], high: 78, ends: [ 58, 57 ], half: 16, foot: [ 88, 90 ], under: 8, start: [ 260, 6.85 ],
		lanes: ( { level, side } ) => level > 2 ? [ Math.abs( side ) < 3.6 ? 0 : sign( side ) * 6.85, 0 ] : [ sign( side ) * 6, - 6.8 ],
		wide: ( { level }, across ) => level > 2 ? across < 1 ? 3.3 : 10 : 10.8 },
	// The three up the East River (east-river-bridges.js). The Triborough's hung part, from Astoria to Wards Island: four lanes each way, a
	// walk outside each truss that goes round its towers' legs (on the map it has no name: `walks`).
	{ own: 'triborough', called: 'Triborough Bridge', test: /^(robert f\.? kennedy|rfk|triboro(ugh)?) bridge$/i, at: [ [ 40.78131, - 73.927951 ], [ 40.778027, - 73.925445 ] ], top: 96, side: 213, high: 50.5, ends: [ 41, 40 ], half: 17.8, foot: [ 58, 58 ], start: [ 120, 6.5 ], walks: [ 14, 19.5 ],
		lanes: ( { path, side }, d, b ) => path ? [ sign( side ) * roundLeg( d, b ), 0 ] : [ sign( side ) * 6.5, 0 ],
		wide: ( { path } ) => path ? 2.4 : 12.1 },
	// Three lanes each way, no walks.
	{ own: 'whitestone', test: /^bronx.{0,3}whitestone bridge$/i, at: [ [ 40.804888, - 73.831576 ], [ 40.799214, - 73.827929 ] ], top: 115, side: 224, high: 44.5, ends: [ 33, 33 ], half: 11.4, foot: [ 60, 60 ], start: [ 150, 5.4 ],
		lanes: ( { side } ) => [ sign( side ) * 5.35, 0 ], wide: () => 9.8 },
	{ own: 'throgs-neck', test: /^throgs neck bridge$/i, at: [ [ 40.802748, - 73.793643 ], [ 40.797802, - 73.793595 ] ], top: 109.7, side: 169, high: 52, ends: [ 42.5, 42.5 ], half: 14.2, foot: [ 46, 46 ], start: [ 120, 6.6 ],
		lanes: ( { side } ) => [ sign( side ) * 6.6, 0 ], wide: () => 12.2 },
	// A steel arch, whose road goes up through it (bayonne-bridge.js): two lanes each way, and a walk outside its eastern truss. Its `at` are the arch's feet.
	{ own: 'bayonne', test: /^bayonne bridge$/i, at: [ [ 40.6396, - 74.143151 ], [ 40.64393, - 74.141376 ] ], top: 98.2, side: 320, high: 67, ends: [ 48, 48 ], half: 16, foot: [ 4, 4 ], start: [ 200, 5.4 ],
		lanes: ( { path, side } ) => path ? [ - 14.1, 0 ] : [ sign( side ) * 5.3, 0 ],
		wide: ( { path } ) => path ? 2.8 : 9.6 },
	// The two over the Harlem River (harlem-river-bridges.js), each `at` the far ends of its steel: the Washington Bridge, three lanes each way and a walk
	// either side; and the High Bridge, a walk (as wide as a road here: nobody minds), whose ends are in the hills.
	{ own: 'washington', test: /^washington bridge$/i, at: [ [ 40.8472613, - 73.9289756 ], [ 40.8457968, - 73.9257322 ] ], top: 48, side: [ 81, 114 ], high: 46.5, ends: [ 46, 40.5 ], half: 12.6, foot: [ 4, 4 ], start: [ 60, 5.5 ],
		lanes: ( { path, side } ) => path ? [ sign( side ) * 11.35, 0.16 ] : [ sign( side ) * 5.5, 0 ],
		wide: ( { path } ) => path ? 1.8 : 10.3 },
	{ own: 'high-bridge', called: 'High Bridge', test: /^high bridge$/i, at: [ [ 40.842423, - 73.9313 ], [ 40.842281, - 73.929764 ] ], top: 42, side: [ 67, 263 ], high: 37.5, ends: [ 37.5, 37.5 ], half: 4, foot: [ 4, 4 ], start: [ 180, 0 ],
		lanes: () => [ 0, 0 ], wide: () => 5.6 },
];

/** Whether a nameless walk is on a bridge that has such ones: all along it where it has them, `walks` m out. */
export function walksOn( b, line ) {

	if ( ! b.walks ) return false;
	const at = line.map( p => b.spot( ...p ) ), on = at.filter( ( [ d ] ) => d > 5 && d < b.long - 5 );
	return on.length > 1 && on.every( ( [ , s ] ) => Math.abs( s ) > b.walks[ 0 ] && Math.abs( s ) < b.walks[ 1 ] );

}

/** The lanes of one that says what they are, on a line along it. */
export const sectionOn = ( b, line ) => { const [ x0, y0 ] = line[ 0 ], [ x1, y1 ] = line[ line.length - 1 ]; return b.sections( ( x1 - x0 ) * b.ux + ( y1 - y0 ) * b.uy > 0 ); };

/** One of them laid on a map: `project( lat, lon )` its metres east and north. */
export function layBridge( entry, project ) {

	const { at, side, lead = 0, high, ends } = entry, [ before, after ] = Array.isArray( side ) ? side : [ side, side ];
	const [ [ px, py ], [ qx, qy ] ] = at.map( spot => project( ...spot ) ), apart = Math.hypot( qx - px, qy - py ), ux = ( qx - px ) / apart, uy = ( qy - py ) / apart;
	const curve = entry.profile && ( d => {

		const { step, high: h } = entry.profile, i = Math.min( Math.max( d / step, 0 ), h.length - 1.001 ), k = Math.floor( i ), t = i - k, p = n => h[ Math.min( h.length - 1, Math.max( 0, n ) ) ];
		return p( k ) + 0.5 * t * ( p( k + 1 ) - p( k - 1 ) + t * ( 2 * p( k - 1 ) - 5 * p( k ) + 4 * p( k + 1 ) - p( k + 2 ) + t * ( 3 * ( p( k ) - p( k + 1 ) ) + p( k + 2 ) - p( k - 1 ) ) ) );

	} );
	const t0 = before + lead, t1 = t0 + apart, long = t1 + after, ax = px - ux * t0, ay = py - uy * t0, mid = ( t0 + t1 ) / 2;
	return { ...entry, t0, t1, long, lead, ax, ay, ux, uy, piers: [ t0, ...( entry.piers ?? [] ).map( d => t0 + d ), t1 ],
		// How high its road is, `d` m along it.
		road: curve ? d => curve( Math.min( long, d ) ) : d => d <= lead ? ends[ 0 ] : d >= long ? ends[ 1 ] : d < mid ? high - ( high - ends[ 0 ] ) * ( ( mid - d ) / ( mid - lead ) ) ** 2 : high - ( high - ends[ 1 ] ) * ( ( d - mid ) / ( long - mid ) ) ** 2,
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
 * @param way { path, bike, name, level }
 * @returns [ { line, on: { wide, rise( x, y ): its height } or null, by, dug( x, y, ground ): a tunnel's floor } ], or null if it isn't on the bridge at all. `by`, on the
 * road just off it: { wide, t }, on its way from the bridge's width ( t 0 ) to its own ( 1 ), a step narrower every few metres
 */
const TAPER = 6, STEP = 5, DUG = 99;
export function layWay( b, line, way ) {

	const at = line.map( p => b.spot( ...p ) );
	if ( b.lost && at.every( ( [ d, s ] ) => b.lost( way, d, s ) ) ) return [];
	// Its points closer together, one of them at each end of the bridge.
	const fine = [], ends = [ 0, b.long, ...b.cuts ?? [] ];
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

		const d = ( fine[ i - 1 ][ 0 ] + fine[ i ][ 0 ] ) / 2, dug = !! b.dug?.( way, d ), step = dug ? DUG : on( d );
		if ( ! piece || piece.step !== step ) pieces.push( piece = { step, points: [ fine[ i - 1 ] ] } );
		piece.points.push( fine[ i ] );

	}

	return pieces.flatMap( ( { step, points } ) => {

		if ( step === DUG ) return [ { line: points.map( ( [ d, s, p ] ) => p ?? b.place( d, s ) ), on: null, dug: ( x, y, ground ) => b.floor( b.spot( x, y )[ 0 ], ground ), by: { wide: b.wide( way, 0 ), t: 0 } } ];
		if ( step >= TAPER ) return [ { line: points.map( ( [ d, s, p ] ) => p ?? b.place( d, s ) ), on: null } ];
		const side = points.reduce( ( sum, p ) => sum + p[ 1 ], 0 ) / points.length;
		if ( step >= 0 ) return [ { line: points.map( ( [ d, s, p ] ) => p ?? b.place( d, s ) ), on: null, by: { wide: b.wide( { ...way, side }, 0 ), t: ( step + 0.5 ) / TAPER } } ];
		let across = 0;
		const laid = points.map( ( [ d, s ] ) => {

			const to = b.lanes( { ...way, side }, d, b );
			if ( ! to ) return null;
			across = Math.max( across, Math.abs( to[ 0 ] ) );
			// (Over its first and last metres, from where the map has it.)
			const t = ease( Math.min( d, b.long - d ) / ( b.settles ?? 60 ) );
			return b.place( d, s + ( to[ 0 ] - s ) * t );

		} );
		if ( laid.includes( null ) ) return [];
		return [ { line: laid, on: { bridge: b.own, path: way.path, ...! way.path && b.sections && { section: q => sectionOn( b, q ) }, wide: b.wide( { ...way, side }, across ), rise: ( x, y ) => { const [ d ] = b.spot( x, y ); return b.road( d ) + b.lanes( { ...way, side }, Math.min( b.long, Math.max( 0, d ) ), b )[ 1 ]; } } } ];

	} );

}

/** The ground kept clear at the way onto a bridge that lions guard, as inYard() has one: no tree before them, and none of the map's own marks for them ( the two are on it as works of art ). */
export const lionYards = bridges => ( bridges ?? [] ).filter( b => b.own === 'lions-gate' ).map( ( { line: [ x0, y0, x1, y1 ] } ) => ( { at: [ x0, y0 ], heading: Math.atan2( x1 - x0, y1 - y0 ) * 180 / Math.PI, yard: [ - 30, - 15.5, 20, 15.5 ] } ) );
