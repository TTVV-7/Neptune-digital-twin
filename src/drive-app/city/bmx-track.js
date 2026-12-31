import { dirtTrack } from './skate-park.js';

// A BMX track (sports.js draws it as its pitch): where there's room, a race track as they're built: a hill with a gate to start from, straights of
// jumps and rollers doubling back on themselves through banked turns, a line to finish at, and a trodden way back round to the hill. On a small
// piece of ground, the loop or line of humps skate-park.js has. All in the ground's own metres: u along it, v across, y up.

const PACKED = 0xb3a184, LOOSE = 0x8f7757, TIMBER = 0x8a6a45, STEEL = 0x7f868c, WORN = 0x9d8f63, SLOPE = 1.05, STEP = 0.65;

const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * ( 3 - 2 * x );
/** Up, along the top, down. */
const mound = ( s, up, top, down ) => smooth( s / up ) * ( 1 - smooth( ( s - up - top ) / down ) );

// What stands on the straights: how long it is, and how high it is so far along.
const JUMPS = [
	{ long: 9, y: s => 1.15 * mound( s, 3, 2.6, 3.4 ) },
	{ long: 14, y: s => 0.6 * ( 1 - Math.cos( s / 14 * Math.PI * 8 ) ) / 2 },
	{ long: 10.4, y: s => 1.05 * mound( s, 2.6, 0.5, 1.9 ) + 1.05 * mound( s - 5.4, 1.9, 0.5, 2.6 ) },
	{ long: 11, y: s => 0.55 * mound( s, 2, 1.6, 0.1 ) * ( s < 3.6 ? 1 : 0 ) + ( s < 3.6 ? 0 : 0.55 + 0.65 * smooth( ( s - 3.6 ) / 2 ) ) * ( 1 - smooth( ( s - 7.2 ) / 3.8 ) ) },
];

/** The track that fits: `points` along its middle [ u, v, y, bank, across u, across v ] (its left is across; bank is how much higher that side is, or less than nothing the other), and the way `back`. */
export function planBmx( halfL, halfW, seed = 0 ) {

	if ( halfW < 6.6 || halfL < 14 ) {

		const { line, closed, wide } = dirtTrack( halfL, halfW );
		return { small: true, closed, wide, points: line.map( ( [ u, v, y, more, ou, ov ] ) => [ u, v, y, more, ou, ov ] ) };

	}

	let rows = 2, apart = 0, wide = 1.8, from = 0;
	for ( let k = 0; k < 3; k ++ ) {

		const room = rows => halfW * 2 - 0.4 - ( rows % 2 ? 1.9 : 0.4 ) - 2 * ( SLOPE + wide );
		if ( ! k ) for ( rows = 5; rows > 2 && room( rows ) / ( rows - 1 ) < 5.4; ) rows --;
		apart = room( rows ) / ( rows - 1 );
		wide = Math.min( 2.3, apart / 2 - 0.95 );
		from = - halfW + 0.4 + SLOPE + wide;

	}

	const r = apart / 2, near = - halfL + 1.9 + SLOPE + wide + r, far = halfL - 0.4 - SLOPE - wide - r, points = [], back = [], start = - halfL + 1.9;
	const high = Math.min( 2.4, halfL * 0.085 ), hill = { up: 3.2, top: 2.6, down: 6.5 }, base = 0.2;
	let pick = seed;
	for ( let row = 0; row < rows; row ++ ) {

		const way = row % 2 ? - 1 : 1, v = from + row * apart, last = row === rows - 1, a = row ? ( way > 0 ? near : far ) : start, b = last ? ( way > 0 ? halfL - 0.5 : start ) : way > 0 ? far : near, long = Math.abs( b - a );
		// Its jumps, one after another with room to land between them.
		const set = [];
		for ( let s = row ? 2.5 : hill.up + hill.top + hill.down + 3; ; ) {

			const fits = JUMPS.map( ( _, i ) => JUMPS[ ( pick + i ) % JUMPS.length ] ).find( j => s + j.long < long - ( last ? 6 : 2 ) );
			if ( ! fits ) break;
			set.push( [ s, fits ] ); s += fits.long + 3.2; pick ++;

		}

		const n = Math.max( 2, Math.ceil( long / STEP ) );
		for ( let i = 0; i <= n; i ++ ) {

			const s = i / n * long;
			let y = base;
			for ( const [ at, jump ] of set ) if ( s > at && s < at + jump.long ) y += jump.y( s - at );
			if ( ! row ) y += high * mound( s, hill.up, hill.top, hill.down );
			points.push( [ a + way * s, v, y, 0, 0, way ] );

		}

		// Round into the next, its outside banked up.
		if ( ! last ) for ( let i = 1, n = Math.max( 10, Math.round( r * 4 ) ); i < n; i ++ ) {

			const t = i / n * Math.PI, c = Math.sin( t ), across = - Math.cos( t );
			points.push( [ b + way * c * r, v + r + across * r, base, - 1.25 * c ** 0.8, - way * c, - across ] );

		}

	}

	const [ u, v ] = points.at( - 1 ), edge = halfW - 0.95, behind = - halfL + 0.95;
	back.push( [ u, v ] );
	if ( rows % 2 ) back.push( [ u, edge ] );
	back.push( [ behind, rows % 2 ? edge : v ], [ behind, from ], [ start, from ] );
	return { small: false, closed: false, wide, high, hill, start, gate: hill.up + hill.top - 0.5, rows, points, back };

}

/** How far along each point of a line is. */
export const lengths = ( line, closed = false ) => { const out = [ 0 ]; for ( let i = 1; i < line.length + ( closed ? 1 : 0 ); i ++ ) out.push( out[ i - 1 ] + Math.hypot( line[ i % line.length ][ 0 ] - line[ i - 1 ][ 0 ], line[ i % line.length ][ 1 ] - line[ i - 1 ][ 1 ] ) ); return out; };

/** The spot so far along a line: which stretch it's on, and how far along that. */
export function along( far, s ) {

	let a = 0, b = far.length - 1;
	while ( b - a > 1 ) { const m = a + b >> 1; if ( far[ m ] <= s ) a = m; else b = m; }
	return [ a, Math.max( 0, Math.min( 1, ( s - far[ a ] ) / ( far[ b ] - far[ a ] || 1 ) ) ) ];

}

export function drawBmx( plan, { face, box } ) {

	const { points, wide } = plan;
	// (Across it, from its right to its left: the ground, its two edges, the ground.)
	const cut = ( [ u, v, y, bank, au, av ] ) => { const l = y + Math.max( 0, bank ), r = y + Math.max( 0, - bank ); return [ [ - wide - SLOPE, 0 ], [ - wide, r ], [ wide, l ], [ wide + SLOPE, 0 ] ].map( ( [ d, h ] ) => [ u + au * d, v + av * d, h ] ); };
	const end = plan.closed ? points.length : points.length - 1;
	for ( let i = 0; i < end; i ++ ) {

		const p = points[ i ], q = points[ ( i + 1 ) % points.length ], a = cut( p ), b = cut( q );
		for ( let k = 0; k < 3; k ++ ) face( [ a[ k ], b[ k ], b[ k + 1 ], a[ k + 1 ] ], [ ( k - 1 ) * p[ 4 ], ( k - 1 ) * p[ 5 ], k === 1 ? 1 : 0.6 ], k === 1 ? PACKED : LOOSE );

	}

	if ( plan.small ) return;

	// The way back, trodden into the grass.
	plan.back.forEach( ( [ u, v ], i ) => { const next = plan.back[ i + 1 ]; if ( next ) { const [ a, b ] = [ Math.min( u, next[ 0 ] ) - 0.5, Math.max( u, next[ 0 ] ) + 0.5 ], [ c, d ] = [ Math.min( v, next[ 1 ] ) - 0.5, Math.max( v, next[ 1 ] ) + 0.5 ]; face( [ [ a, c, 0.03 ], [ b, c, 0.03 ], [ b, d, 0.03 ], [ a, d, 0.03 ] ], [ 0, 0, 1 ], WORN ); } } );

	// On the hill: its gate, laid back a little, a rail down each side, and boards to hold up its sides.
	const v = points[ 0 ][ 1 ], y = points[ 0 ][ 2 ] + plan.high, gate = plan.start + plan.gate, top = plan.start + plan.hill.up;
	face( [ [ gate, v - wide, y ], [ gate, v + wide, y ], [ gate + 0.16, v + wide, y + 0.5 ], [ gate + 0.16, v - wide, y + 0.5 ] ], [ - 1, 0, 0.3 ], STEEL );
	face( [ [ gate + 0.03, v - wide, y ], [ gate + 0.03, v + wide, y ], [ gate + 0.19, v + wide, y + 0.5 ], [ gate + 0.19, v - wide, y + 0.5 ] ], [ 1, 0, - 0.3 ], STEEL );
	for ( const side of [ - 1, 1 ] ) {

		const w = v + side * ( wide + 0.08 );
		box( top + plan.hill.top / 2, w, 0, y + 0.05, plan.hill.top / 2 + 0.4, 0.07, TIMBER );
		for ( const u of [ top, top + plan.hill.top / 2, top + plan.hill.top ] ) box( u, w, y, y + 1.05, 0.04, 0.04, STEEL );
		for ( const up of [ 0.55, 1 ] ) box( top + plan.hill.top / 2, w, y + up, y + up + 0.05, plan.hill.top / 2, 0.03, STEEL );

	}

	// The finish: a row of black and white across it.
	const line = points.at( - 1 ), before = points.at( - 5 ), way = Math.sign( line[ 0 ] - before[ 0 ] );
	for ( let i = 0, n = 8, w = wide * 2 / n; i < n; i ++ ) for ( const k of [ 0, 1 ] ) { const u = before[ 0 ] - way * k * 0.45, c = before[ 1 ] - wide + i * w, h = before[ 2 ] + 0.03; face( [ [ u, c, h ], [ u - way * 0.45, c, h ], [ u - way * 0.45, c + w, h ], [ u, c + w, h ] ], [ 0, 0, 1 ], ( i + k ) % 2 ? 0x26282a : 0xf0efe8 ); }

}

// ---------------------------------------------------------------------------------------------------- who rides it

/** Those riding: a race of four on a real track, a couple going round a small one. */
export function racersOf( plan, touch = false ) {

	const n = plan.small ? plan.closed ? 2 : 0 : touch ? 3 : 4, far = plan.far ??= lengths( plan.points, plan.closed );
	if ( ! plan.small ) plan.home ??= lengths( plan.back );
	return Array.from( { length: n }, ( _, id ) => ( { id, state: plan.small ? 'round' : 'race', s: plan.small ? id * far.at( - 1 ) * 0.4 : plan.gate - 0.9 + id * 9, side: n > 1 ? ( id / ( n - 1 ) * 2 - 1 ) * plan.wide * 0.68 : 0, top: 6.3 + 0.45 * ( ( id * 2 + 1 ) % 4 ), speed: plan.small ? 3.6 : 4, y: null, vy: 0, rolled: 0, pitch: 0, lean: 0 } ) );

}

/** One of them on by dt: where it is ( u, v, y ), and which way it goes ( du, dv ). */
export function race( who, all, dt, plan, out = {} ) {

	const { points, wide } = plan, n = points.length, far = plan.far, full = far.at( - 1 );
	if ( who.state === 'back' ) {

		// Round to the hill, and up it to the gate.
		who.speed += ( 2.7 - who.speed ) * Math.min( 1, dt * 1.5 );
		who.s += who.rolled = who.speed * dt;
		if ( who.s >= plan.home.at( - 1 ) ) { who.state = 'up'; who.s = 0; }
		else {

			const [ i, t ] = along( plan.home, who.s ), p = plan.back[ i ], q = plan.back[ i + 1 ], long = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1;
			// (Over from where it crossed the line to the one way back.)
			const over = who.side * points.at( - 1 )[ 5 ] * ( 1 - smooth( who.s / 6 ) );
			return Object.assign( out, { u: p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, v: p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t + over, y: who.y = 0.04, du: ( q[ 0 ] - p[ 0 ] ) / long, dv: ( q[ 1 ] - p[ 1 ] ) / long, pitch: who.pitch = 0, lean: who.lean = 0 } );

		}

	}

	const line = plan.gate - 0.95;
	if ( who.state === 'gate' ) { who.speed = who.rolled = 0; who.wait = ( who.wait ?? 0 ) + dt; if ( who.wait > 4 && all.every( w => w.state === 'gate' || w.state === 'race' && w.s < plan.gate + 12 ) ) { who.state = 'race'; who.wait = 0; } }
	else {

		const want = who.state === 'up' ? 2.2 : who.state === 'round' ? 3.8 : who.top;
		who.speed += ( want - who.speed ) * Math.min( 1, dt * ( who.state === 'race' ? 0.9 : 2 ) );
		who.s += who.rolled = who.speed * dt;
		if ( who.state === 'up' && who.s >= line ) { who.s = line; who.state = 'gate'; who.wait = 0; }
		if ( who.state === 'round' ) who.s %= full;
		else if ( who.s >= full ) { who.state = 'back'; who.s = 0; who.y = null; return race( who, all, 0, plan, out ); }

	}

	const [ i, t ] = along( far, who.s ), p = points[ i % n ], q = points[ ( i + 1 ) % n ], mix = k => p[ k ] + ( q[ k ] - p[ k ] ) * t, bank = mix( 3 );
	// (Off the way back they're in one line, and spread along the gate as they come up to it. A bank's taken high.)
	const side = who.state === 'up' ? who.side * smooth( who.s / line ) : who.side, long = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1;
	const ground = mix( 2 ) + Math.abs( bank ) * ( bank < 0 ? wide - side : wide + side ) / ( wide * 2 ) , slope = ( q[ 2 ] - p[ 2 ] ) / long;
	// Off a jump faster than the ground falls away, it's in the air till it comes down.
	const flown = who.y === null || ! dt ? - Infinity : who.y + who.vy * dt - 4.9 * dt * dt;
	if ( flown > ground + 0.01 && who.state !== 'gate' ) { who.y = flown; who.vy -= 9.8 * dt; } else { who.y = ground; who.vy = slope * who.speed; }
	const ease = Math.min( 1, dt * 9 );
	who.pitch += ( Math.max( - 0.7, Math.min( 0.7, Math.atan2( who.vy, Math.max( 2, who.speed ) ) ) ) - who.pitch ) * ease;
	who.lean += ( Math.max( - 0.55, Math.min( 0.55, bank * 0.5 ) ) - who.lean ) * ease;
	return Object.assign( out, { u: mix( 0 ) + mix( 4 ) * side, v: mix( 1 ) + mix( 5 ) * side, y: who.y, du: ( q[ 0 ] - p[ 0 ] ) / long, dv: ( q[ 1 ] - p[ 1 ] ) / long, pitch: who.pitch, lean: who.lean } );

}
