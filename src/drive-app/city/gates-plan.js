// Gates across the lanes, off the open map's points: car parks' and yards' boom gates, parks' and works' swing gates, toll booths and
// border posts' (and the canopy over a row of them),
// car parks' height bars, and the pairs of hoops that slow bicycles on a path.
// Which way each one's arm lies, on which side its post stands, and whether it's up.
export const BOOM = 0, SWING = 1, BOOTH = 2, BAR = 3, HOOP = 4;
const KIND = { lift_gate: BOOM, swing_gate: SWING, toll_booth: BOOTH, border_control: BOOTH, height_restrictor: BAR, cycle_barrier: HOOP };
/** Whether one of the map's things is any of these, and how high a height bar of its is (m; feet where it says so). */
export const isGate = p => KIND[ p.class ] !== undefined;
export function highOf( p ) {

	const said = `${ p.source_tags ?? '' }`.match( /"maxheight(?::physical|:signed)?\\?":\s*\\?"([^"\\]*)/ )?.[ 1 ] ?? '', feet = said.match( /^(\d+)\s*'\s*(\d*)/ );
	return feet ? feet[ 1 ] * 0.3048 + ( + feet[ 2 ] || 0 ) * 0.0254 : parseFloat( said ) || 0;

}

// How far off its lane the map may have a gate (m), how near another one's the same gate, and the longest an arm is.
const OFF = 5, SAME = 3, LONG = 6.5;
// How far apart along a lane the way in's gate and the way out's may be (m).
const PAIR = 9;

/**
 * @param points [ [ x, y, the map's class, how high a bar is ] ] (m); roads the record's: [ line (dm), width (m), class ]
 * @param hand 1 where they drive on the right, -1 on the left; free( x, y ) whether a booth has room at a spot; lane: how wide a service lane is (m); plain: hoops of bare steel, as in the Americas
 * @returns [ [ what, x, y of the post (dm), which way its arm lies (hundredths of a radian, clockwise from north), its length (dm; in a row short enough to stand up under the roof), 1 up or 0 down, 2 a booth on an island in a row of them (a bar: how high, dm; a hoop: 1 plain) ] ]
 */
export function planGates( points, roads, { hand = 1, half = Infinity, free = () => true, lane = 5, plain = false } = {} ) {

	const CELL = 40, near = new Map(), key = ( x, y ) => Math.floor( x / CELL ) * 65536 + Math.floor( y / CELL );
	for ( const [ line, wide, cls ] of roads ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const a = [ line[ i ] / 10, line[ i + 1 ] / 10 ], b = [ line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], piece = [ a, b, wide, cls ], seen = new Set();
		const n = Math.max( 1, Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 15 ) );
		const pad = Math.max( OFF, wide / 2 );
		for ( let k = 0; k <= n; k ++ ) for ( const dx of [ - pad, pad ] ) for ( const dy of [ - pad, pad ] ) seen.add( key( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n + dx, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n + dy ) );
		for ( const at of seen ) { const list = near.get( at ); if ( list ) list.push( piece ); else near.set( at, [ piece ] ); }

	}

	// Whether a spot is out on a street: no post stands there.
	const driven = ( x, y ) => ( near.get( key( x, y ) ) ?? [] ).some( ( [ a, b, wide, kind ] ) => {

		if ( kind === 'path' || wide <= lane + 0.5 ) return false;
		const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * dx + ( y - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		return Math.hypot( a[ 0 ] + dx * t - x, a[ 1 ] + dy * t - y ) < wide / 2 - 0.1;

	} );
	// How far it is across to the next booth, where at least three stand side by side.
	const booths = points.filter( p => KIND[ p[ 2 ] ] === BOOTH );
	const beside = ( x, y, ux, uy ) => {

		const off = booths.map( ( [ bx, by ] ) => [ ( bx - x ) * uy - ( by - y ) * ux, ( bx - x ) * ux + ( by - y ) * uy ] ).filter( ( [ across, along ] ) => Math.abs( along ) < 6 && Math.abs( across ) > 3.6 && Math.abs( across ) < 15 ).map( ( [ across ] ) => Math.abs( across ) ).sort( ( a, b ) => a - b );
		return off.length > 1 && off[ 0 ] < 8 ? off[ 0 ] : 0;

	};
	const gates = [], kept = [], single = [];
	for ( const [ x, y, cls, high ] of points ) {

		const what = KIND[ cls ];
		if ( what === undefined || Math.abs( x ) > half || Math.abs( y ) > half || kept.some( q => q[ 2 ] === what && Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < SAME ) ) continue;
		let best = null, least = OFF;
		for ( const [ a, b, wide, kind ] of near.get( key( x, y ) ) ?? [] ) {

			const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], l = Math.hypot( dx, dy );
			if ( l < 0.2 ) continue;
			const t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * dx + ( y - a[ 1 ] ) * dy ) / l / l ) ), px = a[ 0 ] + dx * t, py = a[ 1 ] + dy * t, d = Math.hypot( px - x, py - y );
			if ( d < least ) { least = d; best = { px, py, ux: dx / l, uy: dy / l, wide, kind }; }

		}

		if ( ! best ) continue;
		kept.push( [ x, y, what ] );
		const { px, py, ux, uy, wide, kind } = best, street = kind !== 'path' && wide > lane + 0.5;
		// (To the right of the way the lane's drawn.)
		const rx = uy, ry = - ux, put = ( side, length, up ) => gates.push( [ what, Math.round( ( px + rx * side * ( wide / 2 + 0.45 ) ) * 10 ), Math.round( ( py + ry * side * ( wide / 2 + 0.45 ) ) * 10 ), Math.round( Math.atan2( - rx * side, - ry * side ) * 100 ), Math.round( length * 10 ), up ? 1 : 0 ] );
		if ( what === BOOTH ) {

			// (In a row of them each lane is as wide as it's far to the next, whatever its street's width: the booth stands on an island between the two, by the driver's window.)
			// (None for a path past them.)
			if ( kind === 'path' ) continue;
			const row = beside( x, y, ux, uy );
			if ( row ) {

				const bx = px - rx * hand * row / 2, by = py - ry * hand * row / 2;
				if ( gates.some( g => g[ 0 ] === BOOTH && Math.hypot( g[ 1 ] / 10 - bx, g[ 2 ] / 10 - by ) < 2.4 ) ) continue;
				gates.push( [ BOOTH, Math.round( bx * 10 ), Math.round( by * 10 ), Math.round( Math.atan2( rx * hand, ry * hand ) * 100 ), Math.round( Math.min( 3.3, row * 0.85 ) * 10 ), 2 ] );
				continue;

			}

			// (By the driver's window, or the other side where there's no room for it.)
			const room = side => free( px + rx * side * ( wide / 2 + 1.1 ), py + ry * side * ( wide / 2 + 1.1 ) ), side = [ - hand, hand ].find( room );
			if ( side ) put( side, Math.min( LONG, wide ), true );
			continue;

		}

		// (On a post either side.)
		if ( what === BAR ) { put( 1, Math.min( 14, wide + 0.9 ), true ); gates.at( - 1 )[ 5 ] = Math.round( Math.max( 1.8, Math.min( 4.5, high || 2.1 ) ) * 10 ); continue; }
		// (One from either side, one a bike's length after the other, each a little past the middle. Not over a street.)
		if ( what === HOOP ) {

			if ( ! street ) for ( const side of [ 1, - 1 ] ) { put( side, Math.min( 2.4, wide / 2 + 0.6 ), plain ); const gate = gates.at( - 1 ); gate[ 1 ] += Math.round( ux * side * 9 ); gate[ 2 ] += Math.round( uy * side * 9 ); }
			continue;

		}

		// (A street's is up for the traffic, and too wide for one arm: one from either side.)
		// (No post out on a street beside it, as where two of a tunnel's mouths or of an avenue's halves run into each other.)
		const clear = side => ! driven( px + rx * side * ( wide / 2 + 0.45 ), py + ry * side * ( wide / 2 + 0.45 ) );
		if ( wide + 0.6 > LONG ) for ( const side of [ 1, - 1 ].filter( clear ) ) put( side, Math.min( LONG, wide / 2 + 0.2 ), street );
		else {

			// (Two of them a car's length apart: the way in's and the way out's, each over its own half.)
			const other = what === BOOM && single.find( q => ! q.pair && Math.hypot( q.px - px, q.py - py ) < PAIR && Math.abs( q.ux * uy - q.uy * ux ) < 0.35 );
			if ( other ) { other.pair = true; other.gate[ 4 ] = Math.round( other.wide * 5 + 1 ); }
			// (On the side the first's isn't, whichever way this bit of the lane's drawn.)
			let across = other ? Math.sign( ( other.gate[ 1 ] / 10 - other.px ) * rx + ( other.gate[ 2 ] / 10 - other.py ) * ry ) || hand : - hand;
			if ( ! clear( - across ) ) across = - across;
			if ( ! clear( - across ) ) continue;
			put( - across, other ? wide / 2 + 0.1 : wide + 0.5, street );
			if ( what === BOOM && ! other ) single.push( { px, py, ux, uy, wide, gate: gates.at( - 1 ) } );

		}

	}

	// (A lane that has a booth in a row of them has no second gate just before it or past it.)
	const rows = gates.filter( g => g[ 0 ] === BOOTH && g[ 5 ] === 2 );
	return rows.length ? gates.filter( g => g[ 0 ] !== BOOM || ! rows.some( q => Math.hypot( q[ 1 ] - g[ 1 ], q[ 2 ] - g[ 2 ] ) < 160 ) ) : gates;

}

/**
 * The canopies over rows of three booths or more, as at a toll plaza or a border: each row's booths are beside one another, a lane between.
 * @param gates planGates's, those with a roof over them on the map marked with a 1 at the end
 * @returns [ { e, n (m, its middle), turn (rad, the way the row runs), long (m), booths: [ how far along the row each is ], gates: theirs } ]
 */
export function planCanopies( gates ) {

	const booths = gates.filter( g => g[ 0 ] === BOOTH && ! g[ 6 ] ).map( g => ( { e: g[ 1 ] / 10, n: g[ 2 ] / 10, turn: g[ 3 ] / 100, gate: g, row: null } ) ), out = [];
	const beside = ( a, b ) => {

		const s = Math.sin( a.turn ), c = Math.cos( a.turn ), de = b.e - a.e, dn = b.n - a.n;
		return Math.abs( Math.sin( a.turn - b.turn ) ) < 0.3 && Math.abs( de * s + dn * c ) < 10 && Math.abs( de * c - dn * s ) < 5;

	};
	for ( const first of booths ) {

		if ( first.row ) continue;
		const row = first.row = [ first ];
		for ( let i = 0; i < row.length; i ++ ) for ( const b of booths ) if ( ! b.row && beside( row[ i ], b ) ) { b.row = row; row.push( b ); }
		if ( row.length < 3 ) continue;
		// (The way it runs: from one end to the other.)
		let ends = [ row[ 0 ], row[ 1 ] ], most = 0;
		for ( const a of row ) for ( const b of row ) { const d = Math.hypot( a.e - b.e, a.n - b.n ); if ( d > most ) { most = d; ends = [ a, b ]; } }
		const turn = Math.atan2( ends[ 1 ].e - ends[ 0 ].e, ends[ 1 ].n - ends[ 0 ].n ), e = ( ends[ 0 ].e + ends[ 1 ].e ) / 2, n = ( ends[ 0 ].n + ends[ 1 ].n ) / 2;
		out.push( { e, n, turn, long: most + 9, booths: row.map( b => ( b.e - e ) * Math.sin( turn ) + ( b.n - n ) * Math.cos( turn ) ).sort( ( a, b ) => a - b ), gates: row.map( b => b.gate ) } );

	}

	return out;

}
