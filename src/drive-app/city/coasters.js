// Roller coasters: the map says where their tracks run, not how high, so that's worked out here as such a ride is made: up a chain
// lift, down the big drop, then hills that shrink as it loses speed, the track up off the ground in its turns. The best known have
// their real height, colours and make (KNOWN). fair.js draws them. Plain JS, tested in node (scripts/test-city-fair.mjs).
const STEP = 2;		// m between a track's points

// `wood`: a lattice of timber (or white steel made to look it) under all of it; else a tube on legs.
const KNOWN = [
	{ test: /^coney island cyclone$|^cyclone$/i, tall: 26, wood: true, rail: 0xb23a36, frame: 0xe9e6dc },
	{ test: /thunderbolt/i, tall: 35, rail: 0xe0702c, frame: 0xf0eee8 },
	{ test: /giant dipper/i, tall: 21, wood: true, rail: 0xc23b36, frame: 0xf1efe8 },
	{ test: /big apple|roller coaster at new york/i, tall: 62, rail: 0xb5302c, frame: 0xb5302c },
	{ test: /millennium force/i, tall: 94, rail: 0x2f66b0, frame: 0x2f66b0 }, { test: /top thrill/i, tall: 128, rail: 0xc8302c, frame: 0xf0eee8 },
	{ test: /space mountain|big thunder/i, tall: 15 },
	// a sled on a low rail that follows the hillside
	{ test: /(alpine|mountain|gravity) coaster|sommerrodel|rodelbahn/i, tall: 2.4, rail: 0x8d969c, frame: 0x6d747a },
];
const PAINTS = [ [ 0xd8433a, 0xf0ece2 ], [ 0x2f7fc4, 0xeceae4 ], [ 0xe0a52a, 0x3f6fa8 ], [ 0x3f9a6a, 0xf0ece2 ], [ 0x8a55b0, 0xe6e4ee ] ];
const ease = t => { t = Math.min( 1, Math.max( 0, t ) ); return t * t * ( 3 - 2 * t ); };

/**
 * The map's pieces of track joined end to end.
 * @param pieces [ { name, line: [ [ x, y ], ... ] } ]
 * @returns [ { name, line, closed } ]
 */
export function joinTracks( pieces ) {

	const left = pieces.filter( p => p.line.length > 1 ).map( p => ( { name: p.name ?? '', line: p.line.slice() } ) ), made = [];
	const apart = ( p, q ) => Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] );
	while ( left.length ) {

		const track = left.shift();
		for ( let found = true; found; ) {

			found = false;
			const head = track.line[ 0 ], tail = track.line.at( - 1 );
			if ( track.line.length > 3 && apart( head, tail ) < 2 ) break;
			for ( let i = 0; i < left.length && ! found; i ++ ) {

				const { name, line } = left[ i ];
				if ( name && track.name && name !== track.name ) continue;
				const [ a, b ] = [ line[ 0 ], line.at( - 1 ) ];
				if ( apart( tail, a ) < 2 ) track.line.push( ...line.slice( 1 ) );
				else if ( apart( tail, b ) < 2 ) track.line.push( ...line.slice( 0, - 1 ).reverse() );
				else if ( apart( head, b ) < 2 ) track.line.unshift( ...line.slice( 0, - 1 ) );
				else if ( apart( head, a ) < 2 ) track.line.unshift( ...line.slice( 1 ).reverse() );
				else continue;
				track.name ||= name;
				left.splice( i, 1 );
				found = true;

			}

		}

		const closed = track.line.length > 3 && apart( track.line[ 0 ], track.line.at( - 1 ) ) < 12;
		made.push( { ...track, closed } );

	}

	return made;

}

/** A smooth line through points, one every STEP m: [ { x, y } ] (centripetal, so no loops at sharp corners). */
function smooth( line, closed ) {

	const pts = line.filter( ( p, i ) => ! i || Math.hypot( p[ 0 ] - line[ i - 1 ][ 0 ], p[ 1 ] - line[ i - 1 ][ 1 ] ) > 0.5 );
	if ( closed && pts.length > 3 && Math.hypot( pts[ 0 ][ 0 ] - pts.at( - 1 )[ 0 ], pts[ 0 ][ 1 ] - pts.at( - 1 )[ 1 ] ) < 2 ) pts.pop();
	const n = pts.length, at = i => closed ? pts[ ( i + n ) % n ] : pts[ Math.min( n - 1, Math.max( 0, i ) ) ], fine = [];
	for ( let i = 0; i < ( closed ? n : n - 1 ); i ++ ) {

		const [ p0, p1, p2, p3 ] = [ at( i - 1 ), at( i ), at( i + 1 ), at( i + 2 ) ], gap = ( p, q ) => Math.max( 1e-3, Math.sqrt( Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) ) );
		const [ a, b, c ] = [ gap( p0, p1 ), gap( p1, p2 ), gap( p2, p3 ) ], slope = k => {

			const m1 = ( p1[ k ] - p0[ k ] ) / a - ( p2[ k ] - p0[ k ] ) / ( a + b ) + ( p2[ k ] - p1[ k ] ) / b, m2 = ( p2[ k ] - p1[ k ] ) / b - ( p3[ k ] - p1[ k ] ) / ( b + c ) + ( p3[ k ] - p2[ k ] ) / c;
			return [ m1 * b, m2 * b ];

		}, sx = slope( 0 ), sy = slope( 1 ), steps = Math.max( 2, Math.ceil( Math.hypot( p2[ 0 ] - p1[ 0 ], p2[ 1 ] - p1[ 1 ] ) / 0.7 ) );
		for ( let j = 0; j < steps; j ++ ) {

			const t = j / steps, h1 = ( 1 + 2 * t ) * ( 1 - t ) ** 2, h2 = t * ( 1 - t ) ** 2, h3 = t * t * ( 3 - 2 * t ), h4 = t * t * ( t - 1 );
			fine.push( [ 0, 1 ].map( k => h1 * p1[ k ] + h2 * ( k ? sy : sx )[ 0 ] + h3 * p2[ k ] + h4 * ( k ? sy : sx )[ 1 ] ) );

		}

	}

	fine.push( closed ? fine[ 0 ] : at( n - 1 ) );
	const along = [ 0 ];
	for ( let i = 1; i < fine.length; i ++ ) along.push( along[ i - 1 ] + Math.hypot( fine[ i ][ 0 ] - fine[ i - 1 ][ 0 ], fine[ i ][ 1 ] - fine[ i - 1 ][ 1 ] ) );
	const long = along.at( - 1 ), count = Math.max( 4, Math.round( long / STEP ) ), out = [];
	for ( let k = 0, i = 1; k < count + ( closed ? 0 : 1 ); k ++ ) {

		const s = long * k / count;
		while ( i < along.length - 1 && along[ i ] < s ) i ++;
		const t = Math.min( 1, ( s - along[ i - 1 ] ) / ( along[ i ] - along[ i - 1 ] || 1 ) );
		out.push( { x: fine[ i - 1 ][ 0 ] + ( fine[ i ][ 0 ] - fine[ i - 1 ][ 0 ] ) * t, y: fine[ i - 1 ][ 1 ] + ( fine[ i ][ 1 ] - fine[ i - 1 ][ 1 ] ) * t } );

	}

	return { points: out, long };

}

/**
 * A track with its heights over the ground.
 * @param track { name, line (m), closed }
 * @param least( x, y ) the lowest it may be there: over a road, high enough to drive under
 * @returns { name, long, closed, tall, wood, rail, frame, points: [ { x, y, h, dx, dy, lean } ], lift: [ from, to ] } (dx, dy: the way it runs; lean: how far it's banked, -1 to 1)
 */
export function planCoaster( track, least = () => 0 ) {

	const { closed, name } = track, { points, long } = smooth( track.line, closed ), n = points.length;
	const own = KNOWN.find( k => k.test.test( name ) ), seed = Math.abs( Math.round( points[ 0 ].x * 7 + points[ 0 ].y * 13 ) );
	const tall = own?.tall ?? Math.round( Math.min( 45, Math.max( 5, long * 0.045 + 3 ) ) ), low = Math.min( 2.4, tall * 0.3 );
	const [ rail, frame ] = own?.rail ? [ own.rail, own.frame ] : PAINTS[ seed % PAINTS.length ], wood = !! own?.wood;
	const get = i => closed ? points[ ( i % n + n ) % n ] : points[ Math.min( n - 1, Math.max( 0, i ) ) ];
	points.forEach( ( p, i ) => { const a = get( i - 1 ), b = get( i + 1 ), l = Math.hypot( b.x - a.x, b.y - a.y ) || 1; p.dx = ( b.x - a.x ) / l; p.dy = ( b.y - a.y ) / l; } );
	// How sharply it turns, over 12 m (to its left, above 0).
	const turn = points.map( ( _, i ) => { const a = get( i - 3 ), b = get( i + 3 ); return Math.atan2( a.dx * b.dy - a.dy * b.dx, a.dx * b.dx + a.dy * b.dy ); } );
	// The lift goes up the straightest stretch that's long enough for it.
	const rise = Math.min( n - 4, Math.max( 4, Math.round( Math.min( long * 0.3, tall / Math.tan( ( tall > 32 ? 50 : 27 ) * Math.PI / 180 ) ) / STEP ) ) );
	let from = 0, least_ = Infinity;
	for ( let i = 0; i < ( closed ? n : Math.max( 1, n - rise ) ); i ++ ) { let sum = 0; for ( let k = 0; k <= rise; k ++ ) sum += Math.abs( turn[ ( i + k ) % n ] ); if ( ! closed ) sum += i * 0.002; if ( sum < least_ - 1e-6 ) { least_ = sum; from = i; } }
	const after = Math.max( 1, n - rise ), wave = Math.min( 90, Math.max( 24, tall * 1.9 + 14 ) ), hills = Math.max( 0.5, Math.round( after * STEP / wave ) - 0.5 );
	points.forEach( ( p, i ) => {

		const j = closed ? ( i - from + n ) % n : i - from;
		if ( j < 0 ) { p.h = low; return; }
		if ( j <= rise ) { p.h = low + ( tall - low ) * ( 0.35 * ease( j / rise ) + 0.65 * j / rise ); return; }
		const f = ( j - rise ) / after, top = tall * ( 1 - 0.62 * f ** 0.8 ), bottom = low + 1.5 * f * ( 1 - f );
		const bent = ease( ( Math.abs( turn[ i ] ) - 0.25 ) / 0.6 ) * ease( f * 9 );
		p.h = Math.max( bottom + ( top - bottom ) * ( 0.5 + 0.5 * Math.cos( Math.PI * 2 * hills * f ) ), bottom + ( top - bottom ) * 0.42 * bent );

	} );
	points.forEach( p => { p.h = Math.max( p.h, least( p.x, p.y ) ); } );
	for ( let pass = 0; pass < 3; pass ++ ) { const was = points.map( p => p.h ), h = i => closed ? was[ ( i + n ) % n ] : was[ Math.min( n - 1, Math.max( 0, i ) ) ]; points.forEach( ( p, i ) => { p.h = Math.max( least( p.x, p.y ), ( h( i - 1 ) + 2 * h( i ) + h( i + 1 ) ) / 4 ); } ); }
	points.forEach( ( p, i ) => { p.lean = Math.max( - 1, Math.min( 1, turn[ i ] * 0.9 ) ) * ( wood ? 0.24 : p.h > 3 ? 0.95 : 0.3 ); } );
	return { name, long, closed, tall, wood, rail, frame, points, lift: [ from, ( from + rise ) % n ] };

}

/** Draws one into `parts` ( [ east, up, north ] ): `ground( x, y )` its height, `clear( x, y )` whether a leg may stand there. */
export function drawCoaster( parts, plan, ground, clear = () => true ) {

	const { points, closed, wood, rail, frame } = plan, n = points.length, shade = darker( frame );
	const spots = points.map( p => {

		const up = ground( p.x, p.y ) + p.h, c = Math.cos( p.lean ), s = Math.sin( p.lean );
		// ( `side( across, up )`: a spot by the track, across it to its left, banked as it is.)
		return { ...p, up, side: ( a, u = 0 ) => [ p.x - p.dy * ( a * c - u * s ), up - a * s + u * c, p.y + p.dx * ( a * c - u * s ) ] };

	} );
	const pairs = closed ? n : n - 1;
	for ( let i = 0; i < pairs; i ++ ) {

		const p = spots[ i ], q = spots[ ( i + 1 ) % n ];
		for ( const a of [ - 0.62, 0.62 ] ) parts.beam( p.side( a, 0.1 ), q.side( a, 0.1 ), 0.14, 0.14, rail );
		if ( wood ) {

			// Boards under the rails and a handrail each side.
			parts.quad( p.side( - 1.5, - 0.05 ), q.side( - 1.5, - 0.05 ), q.side( 1.5, - 0.05 ), p.side( 1.5, - 0.05 ), [ 0, 1, 0 ], 0xb9ad96 );
			parts.quad( p.side( - 1.5, - 0.3 ), q.side( - 1.5, - 0.3 ), q.side( 1.5, - 0.3 ), p.side( 1.5, - 0.3 ), [ 0, - 1, 0 ], shade );
			for ( const a of [ - 1.5, 1.5 ] ) { parts.quad( p.side( a, - 0.3 ), q.side( a, - 0.3 ), q.side( a, - 0.05 ), p.side( a, - 0.05 ), [ - p.dy * a, 0, p.dx * a ], frame ); parts.beam( p.side( a, 1 ), q.side( a, 1 ), 0.09, 0.09, frame ); if ( i % 2 === 0 ) parts.beam( p.side( a, 0 ), p.side( a, 1 ), 0.08, 0.08, frame ); }

		} else {

			parts.beam( p.side( 0, - 0.42 ), q.side( 0, - 0.42 ), 0.42, 0.42, rail );
			if ( i % 2 === 0 ) for ( const a of [ - 0.62, 0.62 ] ) parts.beam( p.side( 0, - 0.4 ), p.side( a, 0.06 ), 0.1, 0.1, rail );

		}

	}

	// What holds it up.
	const every = wood ? 2 : 5, leg = ( p, a ) => { const x = p.x - p.dy * a, y = p.y + p.dx * a; return [ x, ground( x, y ), y ]; };
	let last = null;
	for ( let i = 0; i < n; i += every ) {

		const p = spots[ i ], ok = clear( p.x, p.y );
		if ( ! ok || p.h < 1 ) { last = null; continue; }
		if ( ! wood ) {

			const head = p.side( 0, - 0.55 ), w = Math.min( 5, p.h * 0.16 );
			if ( p.h < 9 ) parts.beam( leg( p, 0 ), head, 0.36, 0.36, frame );
			else {

				for ( const a of [ - w, w ] ) parts.beam( leg( p, a ), head, 0.4, 0.4, frame );
				const m = [ - w, w ].map( a => { const f = leg( p, a ); return [ ( f[ 0 ] + head[ 0 ] ) / 2, ( f[ 1 ] + head[ 1 ] ) / 2, ( f[ 2 ] + head[ 2 ] ) / 2 ]; } );
				parts.beam( m[ 0 ], m[ 1 ], 0.24, 0.24, frame );

			}

			continue;

		}

		// A bent: two posts leaning out a little as they go down, a ledger every 3.6 m, crossed between.
		const top = p.up - 0.3, base = ground( p.x, p.y ), high = top - base, floors = Math.max( 1, Math.round( high / 3.6 ) ), out = h => 1.5 + 0.07 * ( top - h );
		const spot = ( a, h ) => [ p.x - p.dy * a, h, p.y + p.dx * a ], levels = Array.from( { length: floors + 1 }, ( _, k ) => base + high * k / floors );
		for ( const e of [ - 1, 1 ] ) parts.beam( spot( e * out( base ), base ), spot( e * out( top ), top ), 0.26, 0.26, frame );
		for ( let k = 1; k <= floors; k ++ ) {

			const a = levels[ k - 1 ], b = levels[ k ];
			if ( k < floors ) parts.beam( spot( - out( b ), b ), spot( out( b ), b ), 0.16, 0.16, frame );
			parts.beam( spot( ( i / every + k ) % 2 ? - out( a ) : out( a ), a ), spot( ( i / every + k ) % 2 ? out( b ) : - out( b ), b ), 0.13, 0.13, shade );

		}

		// Along it to the bent before: a rail at every other floor, and a slope in every other bay.
		if ( last ) for ( const e of [ - 1, 1 ] ) {

			for ( let k = 1; k < Math.min( floors, last.floors ); k ++ ) parts.beam( last.spot( e * last.out( last.levels[ k ] ), last.levels[ k ] ), spot( e * out( levels[ k ] ), levels[ k ] ), 0.14, 0.14, k % 2 ? frame : shade );
			if ( ( i / every ) % 2 && high > 4 ) parts.beam( last.spot( e * last.out( last.base ), last.base ), spot( e * out( top ), top ), 0.13, 0.13, shade );

		}

		last = { spot, out, levels, floors, base };

	}

}

const darker = hex => [ 16, 8, 0 ].reduce( ( v, k ) => v | Math.round( ( hex >> k & 255 ) * 0.84 ) << k, 0 );
export { STEP as COASTER_STEP };
