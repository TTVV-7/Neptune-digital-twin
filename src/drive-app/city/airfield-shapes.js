// An airport's pavement and its paint (airfields.js has where it all is), laid on the ground where the streets are shaped
// (build.js, in the background worker): aprons, taxiways over them, runways over those, each a little higher, and drawn on
// top of the one under it from however high up. `pave`, four numbers a point, is for ground-materials.js: what it's made of
// (airfields.js's PAVED), how far across a runway it is (-1 to 1), how much rubber's been left there, and 1 on a runway.
import { ShapeUtils, Vector2 } from 'three';
import { headingOf, PAVED } from './airfields.js';
import { Sheet } from './pavement.js';

export const LIFT = { apron: 0.06, taxi: 0.09, runway: 0.12, paint: 0.135 };
const STEP = 20;

/**
 * @param at ( e, n ) => the ground's height; half the square's half side: nothing past it (the next square's has the rest)
 * @returns { apron, taxi, runway, white, yellow }, a Sheet each
 */
export function layAirfield( airport, { at, half } ) {

	const paved = () => new Sheet( [ [ 'pave', 4 ] ] ), sheets = { apron: paved(), taxi: paved(), runway: paved(), white: new Sheet( [] ), yellow: new Sheet( [] ) };
	const put = ( sheet, lift, ring, extra = () => [] ) => {

		let cut = ring;
		for ( const [ axis, sign ] of [ [ 0, 1 ], [ 0, - 1 ], [ 1, 1 ], [ 1, - 1 ] ] ) if ( cut.some( p => p[ axis ] * sign > half ) ) cut = band( cut, axis, sign );
		if ( cut.length > 2 ) sheet.fan( cut.map( ( [ x, y, ...more ] ) => [ - x, at( x, y ) + lift, y, ...extra( x, y, more ) ] ) );

	};
	function band( ring, axis, sign ) {

		const out = [];
		for ( let i = 0; i < ring.length; i ++ ) {

			const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], va = half - a[ axis ] * sign, vb = half - b[ axis ] * sign;
			if ( va >= 0 ) out.push( a );
			if ( va >= 0 !== vb >= 0 ) { const t = va / ( va - vb ); out.push( a.map( ( v, k ) => v + ( b[ k ] - v ) * t ) ); }

		}

		return out;

	}

	const white = ring => put( sheets.white, LIFT.paint, ring ), yellow = ring => put( sheets.yellow, LIFT.paint, ring );

	for ( const [ flat, kind ] of airport.aprons ) {

		// (Cut into squares, so that it follows the ground.)
		let ring = Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ 2 * i ] / 10, flat[ 2 * i + 1 ] / 10 ] );
		const xs = ring.map( p => p[ 0 ] ), ys = ring.map( p => p[ 1 ] ), x1 = Math.min( half, Math.max( ...xs ) ), y1 = Math.min( half, Math.max( ...ys ) );
		if ( ring.length < 3 ) continue;
		const convex = ring.length < 5 ? [ ring ] : ShapeUtils.triangulateShape( ring.map( p => new Vector2( ...p ) ), [] ).map( three => three.map( i => ring[ i ] ) );
		for ( const piece of convex ) {

			const px = piece.map( p => p[ 0 ] ), py = piece.map( p => p[ 1 ] ), ex = Math.min( x1, Math.max( ...px ) ), ey = Math.min( y1, Math.max( ...py ) );
			for ( let y = Math.floor( Math.max( - half, Math.min( ...py ) ) / STEP ) * STEP; y < ey; y += STEP ) {

				const row = strip( strip( piece, 1, y, 1 ), 1, y + STEP, - 1 );
				if ( row.length > 2 ) for ( let x = Math.floor( Math.max( - half, Math.min( ...px ) ) / STEP ) * STEP; x < ex; x += STEP ) { const cell = strip( strip( row, 0, x, 1 ), 0, x + STEP, - 1 ); if ( cell.length > 2 ) put( sheets.apron, LIFT.apron, cell, () => [ kind, 0, 0, 0 ] ); }

			}

		}

	}

	for ( const [ flat, width, kind ] of airport.strips ) {

		const line = along( flat ), sides = edges( line, width / 2 ), pave = () => [ kind, 0, 0, 0 ];
		for ( let i = 1; i < line.length; i ++ ) for ( const side of [ 0, 1 ] ) {

			const a = side ? line[ i - 1 ] : sides[ i - 1 ][ 0 ], b = side ? sides[ i - 1 ][ 1 ] : line[ i - 1 ], c = side ? sides[ i ][ 1 ] : line[ i ], d = side ? line[ i ] : sides[ i ][ 0 ];
			put( sheets.taxi, LIFT.taxi, [ a, b, c, d ], pave );

		}

		// (Round ends, where it meets others.)
		for ( const [ x, y ] of [ line[ 0 ], line[ line.length - 1 ] ] ) put( sheets.taxi, LIFT.taxi, Array.from( { length: 12 }, ( _, k ) => [ x + Math.sin( k / 6 * Math.PI ) * width / 2, y + Math.cos( k / 6 * Math.PI ) * width / 2 ] ), pave );
		if ( kind > PAVED.concrete ) continue;
		// Its yellow line, but across a runway.
		const thin = edges( line, 0.16 );
		for ( let i = 1; i < line.length; i ++ ) if ( ! onRunway( airport, ( line[ i ][ 0 ] + line[ i - 1 ][ 0 ] ) / 2, ( line[ i ][ 1 ] + line[ i - 1 ][ 1 ] ) / 2, 2 ) ) yellow( [ thin[ i - 1 ][ 0 ], thin[ i - 1 ][ 1 ], thin[ i ][ 1 ], thin[ i ][ 0 ] ] );
		// Where it comes up to a runway: two lines and two rows of dashes across, for a plane to wait at.
		for ( const r of airport.runways ) {

			if ( r.kind > PAVED.concrete ) continue;
			const back = Math.max( 24, r.width * 0.75 ), off = line.map( p => offRunway( r, ...p ) );
			for ( let i = 1; i < line.length; i ++ ) if ( off[ i - 1 ] > back !== off[ i ] > back && Math.min( off[ i - 1 ], off[ i ] ) < back ) {

				const t = ( back - off[ i - 1 ] ) / ( off[ i ] - off[ i - 1 ] ), x = line[ i - 1 ][ 0 ] + ( line[ i ][ 0 ] - line[ i - 1 ][ 0 ] ) * t, y = line[ i - 1 ][ 1 ] + ( line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) * t;
				const long = Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) || 1, turn = off[ i ] > off[ i - 1 ] ? 1 : - 1, ux = ( line[ i ][ 0 ] - line[ i - 1 ][ 0 ] ) / long * turn, uy = ( line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) / long * turn;
				const bar = ( d, s0, s1 ) => yellow( [ [ d, s0 ], [ d, s1 ], [ d + 0.3, s1 ], [ d + 0.3, s0 ] ].map( ( [ f, s ] ) => [ x + ux * f + uy * s, y + uy * f - ux * s ] ) );
				// (Not on one that runs on beside the runway.)
				if ( Math.abs( off[ i ] - off[ i - 1 ] ) < long * 0.3 ) continue;
				for ( const d of [ 1.8, 2.4 ] ) bar( d, - width / 2 + 0.6, width / 2 - 0.6 );
				for ( const d of [ 0, 0.6 ] ) for ( let s = - width / 2 + 0.6; s < width / 2 - 1.4; s += 1.8 ) bar( d, s, s + 0.9 );

			}

		}

	}

	for ( const r of airport.runways ) {

		const long = Math.hypot( r.b[ 0 ] - r.a[ 0 ], r.b[ 1 ] - r.a[ 1 ] ), ux = ( r.b[ 0 ] - r.a[ 0 ] ) / long, uy = ( r.b[ 1 ] - r.a[ 1 ] ) / long, w = r.width;
		// (f m on from its first end, s m to the right of its middle.)
		const spot = ( f, s ) => [ r.a[ 0 ] + ux * f + uy * s, r.a[ 1 ] + uy * f - ux * s ];
		if ( ! [ spot( 0, 0 ), spot( long, 0 ) ].some( p => Math.max( ...p.map( Math.abs ) ) < half + w ) && ! passes( r, half + w ) ) continue;
		// Rubber where wheels touch down, 200 to 900 m in from each end, on a busy one.
		const worn = long > 1500 && r.kind <= PAVED.concrete ? long > 2300 ? 1 : 0.6 : 0, bump = x => Math.exp( - x * x ), laid = f => worn * Math.min( 1, bump( ( f - r.shift[ 0 ] - 480 ) / 260 ) + bump( ( long - r.shift[ 1 ] - f - 480 ) / 260 ) );
		const across = Math.max( 2, Math.round( w / 11 ) ), rows = Math.ceil( long / STEP );
		for ( let k = 0; k < rows; k ++ ) for ( let j = 0; j < across; j ++ ) {

			const f0 = long * k / rows, f1 = long * ( k + 1 ) / rows, s0 = - w / 2 + w * j / across, s1 = - w / 2 + w * ( j + 1 ) / across;
			put( sheets.runway, LIFT.runway, [ [ ...spot( f0, s0 ), s0, laid( f0 ) ], [ ...spot( f1, s0 ), s0, laid( f1 ) ], [ ...spot( f1, s1 ), s1, laid( f1 ) ], [ ...spot( f0, s1 ), s1, laid( f0 ) ] ], ( x, y, [ s, rubber ] ) => [ r.kind, s / w * 2, rubber, 1 ] );

		}

		if ( r.kind > PAVED.concrete ) continue;
		// The paint, a rectangle at a time: [ from, to ] along and [ from, to ] across.
		const box = ( f0, f1, s0, s1, paint = white ) => { const parts = Math.max( 1, Math.ceil( ( f1 - f0 ) / STEP ) ); for ( let k = 0; k < parts; k ++ ) { const p = f0 + ( f1 - f0 ) * k / parts, q = f0 + ( f1 - f0 ) * ( k + 1 ) / parts; paint( [ spot( p, s0 ), spot( q, s0 ), spot( q, s1 ), spot( p, s1 ) ] ); } };
		const from = r.shift[ 0 ], to = long - r.shift[ 1 ], small = w < 28;
		if ( ! small ) for ( const side of [ - 1, 1 ] ) box( from, to, side * ( w / 2 - 1.9 ) - 0.45, side * ( w / 2 - 1.9 ) + 0.45 );
		let start = 0;
		for ( const end of [ 0, 1 ] ) {

			// (In from this end's threshold, right of the middle as it's landed on.)
			const mark = ( f0, f1, s0, s1, paint ) => end ? box( to - f1, to - f0, - s1, - s0, paint ) : box( from + f0, from + f1, s0, s1, paint );
			const bars = w >= 58 ? 16 : w >= 44 ? 12 : w >= 29 ? 8 : w >= 22 ? 6 : 4, wide = ( w - 6 ) / ( bars * 2 + 1 );
			const barLong = small ? 15 : 30;
			for ( let k = 0; k < bars / 2; k ++ ) for ( const side of [ - 1, 1 ] ) { const s = side * ( wide * 1.4 + k * wide * 2 + wide / 2 ); mark( 6, 6 + barLong, s - wide / 2, s + wide / 2 ); }
			const name = r.names[ end ], digits = name.replace( /\D/g, '' ), letter = name.replace( /\d/g, '' ), size = small ? 9 : 16;
			let f = 6 + barLong + 12;
			const sign = ( text, f ) => [ ...text ].forEach( ( c, i ) => { for ( const ring of glyph( c, size, ( i - ( text.length - 1 ) / 2 ) * size * 0.56 ) ) white( ring.map( ( [ s, up ] ) => end ? spot( to - f - up, - s ) : spot( from + f + up, s ) ) ); } );
			if ( letter ) { sign( letter, f ); f += size + 6; }
			sign( digits, f );
			f += size + 12;
			if ( ! end ) start = from + f; else dashes( start, to - f );
			const half_ = ( to - from ) / 2 - 60;
			// Where to aim for, and pairs of bars either side of it, 150 m apart.
			const aim = long > 2300 ? 400 : long > 1400 ? 300 : 0;
			if ( aim && aim + 60 < half_ ) for ( const side of [ - 1, 1 ] ) mark( aim, aim + 50, Math.min( side * 5.5, side * ( 5.5 + w * 0.17 ) ), Math.max( side * 5.5, side * ( 5.5 + w * 0.17 ) ) );
			if ( long > 1800 ) [ [ 150, 3 ], [ 300, 2 ], [ 450, 2 ], [ 600, 2 ], [ 750, 1 ], [ 900, 1 ] ].forEach( ( [ d, n ] ) => {

				if ( d + 25 > half_ || Math.abs( d - aim ) < 60 ) return;
				for ( let k = 0; k < n; k ++ ) for ( const side of [ - 1, 1 ] ) mark( d, d + 22, side * ( 7.5 + k * 3.3 ) - 0.9, side * ( 7.5 + k * 3.3 ) + 0.9 );

			} );
			// Before where it may be landed on: a bar right across, and arrows up to it.
			const shift = r.shift[ end ];
			if ( shift > 40 ) {

				mark( - 0.2, 1.6, - w / 2 + 2, w / 2 - 2 );
				for ( let d = 25; d + 20 < shift; d += 55 ) {

					mark( - d - 14, - d, - 0.45, 0.45 );
					const tip = [ [ - 2.6, - d - 4 ], [ 0, - d + 3 ], [ 2.6, - d - 4 ] ];
					white( tip.map( ( [ s, f ] ) => end ? spot( to - f, - s ) : spot( from + f, s ) ) );

				}

			}

		}

		function dashes( f0, f1 ) {

			const n = Math.max( 1, Math.round( ( f1 - f0 + 20 ) / 50 ) ), each = ( f1 - f0 + 20 ) / n;
			for ( let k = 0; k < n; k ++ ) box( f0 + k * each, f0 + ( k + 1 ) * each - 20, - 0.45, 0.45 );

		}

	}

	// Helipads: a ring and an H.
	for ( const [ e, n, r ] of airport.pads ) {

		const turn = 0, spot = ( a, d ) => [ e + Math.sin( a + turn ) * d, n + Math.cos( a + turn ) * d ];
		put( sheets.taxi, LIFT.taxi, Array.from( { length: 20 }, ( _, k ) => spot( k / 10 * Math.PI, r ) ), () => [ PAVED.concrete, 0, 0, 0 ] );
		for ( let k = 0; k < 24; k ++ ) { const a = k / 12 * Math.PI, b = ( k + 1 ) / 12 * Math.PI; yellow( [ spot( a, r - 1 ), spot( a, r - 0.55 ), spot( b, r - 0.55 ), spot( b, r - 1 ) ] ); }
		const h = r * 0.42, t = r * 0.11;
		for ( const [ x0, x1, y0, y1 ] of [ [ - h * 0.7 - t, - h * 0.7 + t, - h, h ], [ h * 0.7 - t, h * 0.7 + t, - h, h ], [ - h * 0.7, h * 0.7, - t, t ] ] ) white( [ [ e + x0, n + y0 ], [ e + x0, n + y1 ], [ e + x1, n + y1 ], [ e + x1, n + y0 ] ] );

	}

	return sheets;

}

const strip = ( ring, axis, line, sign ) => {

	const out = [];
	for ( let i = 0; i < ring.length; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], va = ( a[ axis ] - line ) * sign, vb = ( b[ axis ] - line ) * sign;
		if ( va >= 0 ) out.push( a );
		if ( va >= 0 !== vb >= 0 ) { const t = va / ( va - vb ); out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] ); }

	}

	return out;

};

// A line of dm as points no further apart than STEP.
function along( flat ) {

	const out = [ [ flat[ 0 ] / 10, flat[ 1 ] / 10 ] ];
	for ( let i = 2; i < flat.length; i += 2 ) {

		const [ x0, y0 ] = [ flat[ i - 2 ] / 10, flat[ i - 1 ] / 10 ], [ x1, y1 ] = [ flat[ i ] / 10, flat[ i + 1 ] / 10 ], long = Math.hypot( x1 - x0, y1 - y0 ), n = Math.ceil( long / STEP );
		if ( long < 0.2 ) continue;
		for ( let k = 1; k <= n; k ++ ) out.push( [ x0 + ( x1 - x0 ) * k / n, y0 + ( y1 - y0 ) * k / n ] );

	}

	return out;

}

// Its two edges, `by` m to the left and right, mitred at the bends.
function edges( line, by ) {

	return line.map( ( p, i ) => {

		const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ];
		let ux = p[ 0 ] - a[ 0 ], uy = p[ 1 ] - a[ 1 ], vx = b[ 0 ] - p[ 0 ], vy = b[ 1 ] - p[ 1 ];
		const u = Math.hypot( ux, uy ), v = Math.hypot( vx, vy );
		if ( u ) ux /= u, uy /= u; else ux = vx / ( v || 1 ), uy = vy / ( v || 1 );
		if ( v ) vx /= v, vy /= v; else vx = ux, vy = uy;
		const mx = ux + vx, my = uy + vy, m = Math.hypot( mx, my ) || 1, wide = by / Math.max( 0.6, ( mx * ux + my * uy ) / m );
		return [ [ p[ 0 ] - my / m * wide, p[ 1 ] + mx / m * wide ], [ p[ 0 ] + my / m * wide, p[ 1 ] - mx / m * wide ] ];

	} );

}

function offRunway( { a, b, width }, x, y ) {

	const ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * ex + ( y - a[ 1 ] ) * ey ) / ( ex * ex + ey * ey ) ) );
	return Math.hypot( a[ 0 ] + ex * t - x, a[ 1 ] + ey * t - y ) - width / 2;

}
const onRunway = ( airport, x, y, by ) => airport.runways.some( r => offRunway( r, x, y ) < by );
const passes = ( r, half ) => { const n = 40; for ( let k = 0; k <= n; k ++ ) if ( Math.max( Math.abs( r.a[ 0 ] + ( r.b[ 0 ] - r.a[ 0 ] ) * k / n ), Math.abs( r.a[ 1 ] + ( r.b[ 1 ] - r.a[ 1 ] ) * k / n ) ) < half ) return true; return false; };

// The numbers as they're painted: strokes on a grid 2 wide and 4 high.
const STROKES = { 0: [ [ 0, 0, 0, 4, 2, 4, 2, 0, 0, 0 ] ], 1: [ [ 1, 0, 1, 4, 0.35, 3.3 ] ], 2: [ [ 0, 3.2, 0, 4, 2, 4, 2, 2.4, 0, 0.8, 0, 0, 2, 0 ] ], 3: [ [ 0, 4, 2, 4, 2, 0, 0, 0 ], [ 0.5, 2.1, 2, 2.1 ] ], 4: [ [ 1.5, 0, 1.5, 4, 0, 1.3, 2.2, 1.3 ] ], 5: [ [ 2, 4, 0, 4, 0, 2.3, 2, 2.3, 2, 0, 0, 0 ] ], 6: [ [ 2, 4, 0, 4, 0, 0, 2, 0, 2, 2.2, 0, 2.2 ] ], 7: [ [ 0, 4, 2, 4, 0.8, 0 ] ], 8: [ [ 0, 0, 0, 4, 2, 4, 2, 0, 0, 0 ], [ 0, 2.1, 2, 2.1 ] ], 9: [ [ 0, 0, 2, 0, 2, 4, 0, 4, 0, 1.9, 2, 1.9 ] ], L: [ [ 0, 4, 0, 0, 2, 0 ] ], R: [ [ 0, 0, 0, 4, 2, 4, 2, 2, 0, 2 ], [ 0.9, 2, 2, 0 ] ], C: [ [ 2, 3.3, 2, 4, 0, 4, 0, 0, 2, 0, 2, 0.7 ] ] };
function glyph( c, size, across ) {

	const k = size / 4.5, by = k * 0.27, out = [];
	for ( const flat of STROKES[ c ] ?? [] ) for ( let i = 2; i < flat.length; i += 2 ) {

		const x0 = ( flat[ i - 2 ] - 1 ) * k * 0.85 + across, y0 = flat[ i - 1 ] * k + by, x1 = ( flat[ i ] - 1 ) * k * 0.85 + across, y1 = flat[ i + 1 ] * k + by, long = Math.hypot( x1 - x0, y1 - y0 ), ux = ( x1 - x0 ) / long * by, uy = ( y1 - y0 ) / long * by;
		out.push( [ [ x0 - ux - uy, y0 - uy + ux ], [ x1 + ux - uy, y1 + uy + ux ], [ x1 + ux + uy, y1 + uy - ux ], [ x0 - ux + uy, y0 - uy - ux ] ] );

	}

	return out;

}

/**
 * Its runways' lights and signs, for airport.js: { lights: [ [ e, n, colour, way it shines or null ] ], slopes: [ [ e, n, heading ] ], signs: [ [ e, n, heading, words ] ] }.
 */
export function runwayLights( airport, half ) {

	const lights = [], slopes = [], signs = [], inside = ( [ x, y ] ) => Math.abs( x ) <= half && Math.abs( y ) <= half;
	for ( const r of airport.runways ) {

		const long = Math.hypot( r.b[ 0 ] - r.a[ 0 ], r.b[ 1 ] - r.a[ 1 ] ), ux = ( r.b[ 0 ] - r.a[ 0 ] ) / long, uy = ( r.b[ 1 ] - r.a[ 1 ] ) / long, spot = ( f, s ) => [ r.a[ 0 ] + ux * f + uy * s, r.a[ 1 ] + uy * f - ux * s ], add = ( f, s, colour ) => { const p = spot( f, s ); if ( inside( p ) ) lights.push( [ ...p, colour ] ); };
		if ( long < 600 || r.kind > PAVED.concrete ) continue;
		const side = r.width / 2 + 1.5, n = Math.round( long / 60 );
		for ( let k = 0; k <= n; k ++ ) for ( const s of [ - side, side ] ) add( long * k / n, s, 'white' );
		if ( long > 2000 ) for ( let f = 30; f < long; f += 30 ) add( f, 0, 'white' );
		for ( const end of [ 0, 1 ] ) {

			const at = f => end ? long - r.shift[ 1 ] - f : r.shift[ 0 ] + f;
			for ( let s = - r.width / 2 + 1; s <= r.width / 2; s += 3 ) { add( at( - 1 ), s, 'green' ); add( end ? long + 1.5 : - 1.5, s + 1.2, 'red' ); }
			// (Out in front of a long one: a line of them to follow in, with a bar across at 300 m.)
			if ( long > 1700 ) for ( let f = 30; f <= ( long > 2300 ? 720 : 420 ); f += 30 ) for ( let s = f === 300 ? - 15 : - 2; s <= ( f === 300 ? 15 : 2 ); s += 2 ) add( at( - f ), s, 'white' );
			const heading = headingOf( r.a, r.b ) + ( end ? 180 : 0 );
			if ( long > 1000 ) { const p = spot( at( 300 ), ( end ? 1 : - 1 ) * ( r.width / 2 + 15 ) ); if ( inside( p ) ) slopes.push( [ ...p, heading ] ); }
			const p = spot( end ? long - 60 : 60, ( end ? 1 : - 1 ) * ( r.width / 2 + 22 ) );
			if ( inside( p ) ) signs.push( [ ...p, heading, r.names[ end ] ] );

		}

	}

	return { lights, slopes, signs };

}
