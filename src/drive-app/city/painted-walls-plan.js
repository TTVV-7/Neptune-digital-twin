import { topsOf } from './hung-signs-plan.js';

// Streets whose walls are painted from the sidewalk to the roof: Bushwick's, where the L train's warehouses are, Welling Court's
// in Astoria, and the wall at Houston Street and the Bowery, looked at in photos. What's painted is ours (scripts/new-york/murals.py).
// A low building's walls are painted all the way along; a tall one's only down its side, where it has no windows to speak of, and
// only where the street sees them. No drawing here, for the tests.

// along: the street's middle [ lat, lon ]; share: how many of its buildings are painted.
export const PAINTED = [
	{ id: 'troutman', name: 'Bushwick', share: 0.9, along: [ [ 40.708694, - 73.920699 ], [ 40.70762, - 73.921799 ], [ 40.706575, - 73.922861 ], [ 40.704823, - 73.924588 ] ] },
	{ id: 'saint-nicholas', name: 'Bushwick', share: 0.85, along: [ [ 40.70806, - 73.922539 ], [ 40.70769, - 73.921916 ], [ 40.707181, - 73.921053 ], [ 40.706743, - 73.920313 ] ] },
	{ id: 'jefferson', name: 'Bushwick', share: 0.7, along: [ [ 40.709129, - 73.92144 ], [ 40.70806, - 73.922539 ], [ 40.707031, - 73.92359 ], [ 40.70525, - 73.925339 ] ] },
	{ id: 'starr', name: 'Bushwick', share: 0.6, along: [ [ 40.709381, - 73.918811 ], [ 40.708251, - 73.919953 ], [ 40.707181, - 73.921053 ] ] },
	{ id: 'scott', name: 'Bushwick', share: 0.6, along: [ [ 40.707743, - 73.921846 ], [ 40.707812, - 73.921831 ], [ 40.708483, - 73.922104 ], [ 40.709333, - 73.922485 ] ] },
	{ id: 'welling-court', name: 'Astoria', share: 0.9, along: [ [ 40.771543, - 73.931368 ], [ 40.771369, - 73.933075 ], [ 40.771929, - 73.933295 ] ] },
	{ id: 'welling-30th', name: 'Astoria', share: 0.8, along: [ [ 40.772039, - 73.932232 ], [ 40.771543, - 73.931368 ] ] },
];

// The sheet: fifteen pictures and, last, a plain wall that takes any colour.
export const MURALS = 15, PLAIN = 15;
// What a wall's painted first.
export const COATS = [ '#1b1d22', '#1b1d22', '#22304f', '#f1efe8', '#2a7f86', '#d9a03a', '#c8573f', '#6a4a86', '#e9e4d6', '#3f6b52' ];
// The highest a coat goes (m): a low wall's, a tall building's side; how low a building counts as low; how far from the street's middle its walls may be.
const LOW = 7.4, SIDE = 11, SMALL = 9.6, REACH = 24, FOOT = 0.1;

const R = 111194.93;
const metres = origin => { const across = R * Math.cos( origin[ 0 ] * Math.PI / 180 ); return ( [ lat, lon ] ) => [ ( lon - origin[ 1 ] ) * across, ( lat - origin[ 0 ] ) * R ]; };
const chance = ( a, b ) => { const v = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return v - Math.floor( v ); };

/** Whether a place has any of it. */
export const paintedNear = ( origin, reach ) => PAINTED.filter( ( { along } ) => along.some( p => Math.max( ...metres( origin )( p ).map( Math.abs ) ) < reach + 60 ) );

/** A building's walls, each [ e, n, e, n ] with the outside on its right as it goes, and the ones that go straight on made one. */
export function wallsOf( ring ) {

	const p = [];
	for ( let i = 0; i < ring.length; i += 2 ) p.push( [ ring[ i ] / 10, ring[ i + 1 ] / 10 ] );
	if ( p.length > 2 && Math.hypot( p[ 0 ][ 0 ] - p.at( - 1 )[ 0 ], p[ 0 ][ 1 ] - p.at( - 1 )[ 1 ] ) < 0.05 ) p.pop();
	let area = 0;
	p.forEach( ( [ x, y ], i ) => { const [ u, v ] = p[ ( i + 1 ) % p.length ]; area += x * v - u * y; } );
	if ( area < 0 ) p.reverse();		// ( Round against the clock, the outside's on the right. )
	const straight = i => { const a = p.at( i - 1 ), b = p[ i ], c = p[ ( i + 1 ) % p.length ], u = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ], v = [ c[ 0 ] - b[ 0 ], c[ 1 ] - b[ 1 ] ]; return Math.abs( u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ) < 0.05 * Math.hypot( ...u ) * Math.hypot( ...v ) && u[ 0 ] * v[ 0 ] + u[ 1 ] * v[ 1 ] > 0; };
	const corners = p.filter( ( _, i ) => ! straight( i ) );
	return corners.map( ( a, i ) => [ ...a, ...corners[ ( i + 1 ) % corners.length ] ] );

}

/** How far a spot is from a line of points, and the way to the nearest of it. */
function toLine( line, e, n ) {

	let best = [ Infinity, 0, 0 ];
	for ( let i = 1; i < line.length; i ++ ) {

		const [ a, b ] = line[ i - 1 ], u = line[ i ][ 0 ] - a, v = line[ i ][ 1 ] - b, t = Math.max( 0, Math.min( 1, ( ( e - a ) * u + ( n - b ) * v ) / ( u * u + v * v ) ) ), x = a + u * t - e, y = b + v * t - n, far = Math.hypot( x, y );
		if ( far < best[ 0 ] ) best = [ far, x / ( far || 1 ), y / ( far || 1 ) ];

	}

	return best;

}

/**
 * The painted walls within `reach` m of the origin: [ { a: [ e, n ], b: [ e, n ] (left to right for who looks at it), out: [ e, n ],
 * high (m), coat, pictures: [ { from, size, up, pick } ] (m along it from a), doors: [ m along it ] } ].
 * @param city its ( buildings, origin ); topAt hung-signs-plan.js's topsOf
 */
export function paintedWalls( city, reach, topAt = topsOf( city.buildings ) ) {

	const to = metres( city.origin ), walls = [], done = new Set();
	let turn = 0;
	for ( const street of paintedNear( city.origin, reach ) ) {

		const line = street.along.map( to );
		city.buildings.forEach( ( [ ring, , tenths ], index ) => {

			if ( done.has( index ) || ! tenths ) return;
			const high = tenths / 10, e0 = ring[ 0 ] / 10, n0 = ring[ 1 ] / 10;
			if ( high < 3 || Math.max( Math.abs( e0 ), Math.abs( n0 ) ) > reach + 40 || toLine( line, e0, n0 )[ 0 ] > 90 ) return;
			const seed = Math.round( e0 * 3 + city.origin[ 1 ] * 9e4 ) + Math.round( n0 * 7 + city.origin[ 0 ] * 9e4 );
			const own = [];
			for ( const [ ae, an, be, bn ] of wallsOf( ring ) ) {

				const long = Math.hypot( be - ae, bn - an );
				if ( long < 4 ) continue;
				const ue = ( be - ae ) / long, un = ( bn - an ) / long, out = [ un, - ue ], [ far, te, tn ] = toLine( line, ( ae + be ) / 2, ( an + bn ) / 2 ), facing = out[ 0 ] * te + out[ 1 ] * tn;
				const front = facing > 0.75 && far < 19;
				// (A side wall counts by its end nearest the street, and only the part the street sees.)
				const near = Math.min( toLine( line, ae, an )[ 0 ], toLine( line, be, bn )[ 0 ] ), side = ! front && Math.abs( facing ) < 0.5 && near < 15;
				if ( ( ! front && ! side ) || far > REACH + long / 2 || ( front && high > SMALL ) ) continue;
				const seen = side ? Math.min( long, 24 ) : long, back = side && toLine( line, be, bn )[ 0 ] < toLine( line, ae, an )[ 0 ] ? long - seen : 0;
				// (Nothing built against it.)
				if ( [ 0.1, 0.35, 0.65, 0.9 ].some( t => [ 0.5, 2.6 ].some( o => topAt( ae + ue * ( back + seen * t ) + out[ 0 ] * o, an + un * ( back + seen * t ) + out[ 1 ] * o ) > 0 ) ) ) continue;
				own.push( { a: [ ae + ue * back, an + un * back ], b: [ ae + ue * ( back + seen ), an + un * ( back + seen ) ], long: seen, out, front, high: Math.min( high - 0.25, front || high <= SMALL ? LOW : SIDE ) } );

			}

			if ( ! own.length ) return;
			done.add( index );
			if ( chance( seed, 1 ) > street.share ) return;
			const coat = COATS[ Math.floor( chance( seed, 2 ) * COATS.length ) ];
			own.forEach( ( w, k ) => {

				const most = Math.min( w.high - 0.35, 8.4 ), many = Math.max( 1, Math.floor( ( w.long - 0.5 ) / ( most * 1.06 ) ) ), size = Math.min( most, w.long - 0.5 ), gap = ( w.long - many * size ) / many;
				w.coat = coat;
				w.pictures = [];
				w.doors = [];
				for ( let i = 0; i < many; i ++ ) {

					const from = gap / 2 + i * ( size + gap );
					// (Now and then only the coat of paint; on a front there's a door in it.)
					if ( many > 2 && chance( seed + i, 5 + k ) < 0.2 ) { if ( w.front ) w.doors.push( from + size * 0.5 ); continue; }
					w.pictures.push( { from, size, up: Math.max( 0.18, ( w.high - size ) * 0.45 ), pick: ( turn = ( turn + 1 + Math.floor( chance( seed + i, 7 + k ) * 3 ) ) % MURALS ) } );
					if ( w.front && i < many - 1 && gap > 1.7 ) w.doors.push( from + size + gap / 2 );
					else if ( w.front && i === many - 1 && gap > 3.2 ) w.doors.push( from + size + gap / 4 );

				}

				walls.push( { a: w.a, b: w.b, long: w.long, out: w.out, high: w.high, coat: w.coat, pictures: w.pictures, doors: w.doors, foot: FOOT } );

			} );

		} );

	}

	return walls;

}
