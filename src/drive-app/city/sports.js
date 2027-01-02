import { Group, MeshLambertMaterial, Vector2 } from 'three';
import { Solid } from './district.js';
import { groundsTest } from './grounds-plan.js';
import { Wires, drawBallpark } from './ballpark.js';
import { BOX_FLOOR, drawFieldGear, drawHockeyBox, drawRidingRing, drawTennisGear } from './pitch-gear.js';
import { drawBmx, planBmx } from './bmx-track.js';
import { racersOn } from './bmx-riders.js';
import { drawSkatePark, planSkatePark } from './skate-park.js';
import { childrenOn, ridersOn } from './skate-riders.js';
import { drawWaterSlides, planWaterSlides } from './water-slides.js';
import { drawSplashPad, planSplashPad } from './splash-pad.js';

// The parks' sports pitches (OpenStreetMap's leisure=pitch, make-extras.py's smallest rectangle
// round each), drawn by their sport: mown soccer and rugby fields with their lines and goals,
// tennis courts (as many as fit the rectangle) with nets and a fence, basketball courts with keys,
// arcs and hoops, a baseball diamond's dirt infield and backstop, sand volleyball courts, bowling
// greens, concrete skate parks, cricket ovals, hockey, riding arenas, running tracks round a field.
// All one mesh, laid over the ground. A place built on the spot has its list from sports-plan.js.

// (Two greens a mown field's stripes are in: as near the lawns round it as a real one is.)
const WHITE = 0xf4f4ee, MOWN = [ 0x65844d, 0x5a7845 ];

/**
 * @param pitches make-extras.py's [ east, north, half length, half width, heading, sport, underfoot, lit ] (dm, m, rad / 100; the last two sports-plan.js's)
 * @param at the ground's height at (east, north)
 * @param built whether a spot is in a building; graded whether the ground's been made even under them already (sports-plan.js)
 * @param stands the place's grandstands (stands-plan.js, as place.js keeps them)
 * @param gear false leaves out what stands round a ball diamond, and the wire in the fences
 */
export function buildSports( pitches, groundAt, { built = () => false, roadsNear = () => false, graded = false, stands = null, gear = ! /[?&]ballparks=0/.test( globalThis.location?.search ?? '' ) } = {} ) {

	const group = new Group();
	group.name = 'sports';
	const layers = [ new Solid(), new Solid(), new Solid(), new Solid() ], tall = new Solid(), hard = new Solid(), wires = new Wires();
	const grounds = ( pitches ?? [] ).map( ( [ x, y, l, w, h ] ) => [ x / 10, y / 10, Math.sin( h / 100 ), Math.cos( h / 100 ), l, w ] );
	const seats = ( stands?.list ?? [] ).map( one => one.columns.filter( Boolean ).map( c => [ c[ 0 ] / 10, c[ 1 ] / 10 ] ) ), onSeats = groundsTest( stands );
	const boxes = [], tracks = [];
	const up = [ 0, 1, 0 ];
	const count = {};

	for ( const [ index, [ e10, n10, longHalf, wideHalf, h100, sport, on = '', lit = 0 ] ] of ( pitches ?? [] ).entries() ) {

		let ce = e10 / 10, cn = n10 / 10;
		const heading = h100 / 100, loose = sport === 'skateboard' || sport === 'splash';
		if ( ! loose && sport !== 'slides' && ( built( ce, cn ) || roadsNear( ce, cn ) ) ) continue;
		const dir = new Vector2( Math.sin( heading ), Math.cos( heading ) ), across = new Vector2( dir.y, - dir.x );
		const spot = ( u, v ) => [ ce + dir.x * u + across.x * v, cn + dir.y * u + across.y * v ];
		// A road wins over a pitch: one that would lie across a road (with its run-off) is drawn
		// smaller until it's clear, and left out if it can't be.
		const fits = ( k, x = 0, y = 0 ) => {

			if ( loose && built( ...spot( x, y ) ) ) return false;
			// (A look every 4 m or less: a footpath's 2 m wide.)
			const nl = Math.max( 4, Math.ceil( ( longHalf * k + 2.5 ) / 2 ) ), nw = Math.max( 3, Math.ceil( ( wideHalf * k + 2.5 ) / 2 ) );
			for ( let i = - nl; i <= nl; i ++ ) for ( let j = - nw; j <= nw; j ++ ) {

				if ( roadsNear( ...spot( x + i / nl * ( longHalf * k + 2.5 ), y + j / nw * ( wideHalf * k + 2.5 ) ), 0.5 ) ) return false;

			}

			return true;

		};

		// (A path runs in over a running track to the field: it's as it is.)
		let shrink = /^(track|slides)$/.test( sport ) ? 1 : [ 1, 0.88, 0.76, 0.64, 0.5 ].find( k => fits( k ) );
		// (A skate park's any shape, and often has a path round part of it: it goes to whichever side of its ground there's room.)
		if ( ! shrink && loose ) for ( const k of [ 0.76, 0.64, 0.5, 0.4 ] ) {

			const aside = [ - 1, 0, 1 ].flatMap( i => [ - 1, 0, 1 ].map( j => [ i * longHalf * ( 1 - k ), j * wideHalf * ( 1 - k ) ] ) ).find( ( [ x, y ] ) => fits( k, x, y ) );
			if ( ! aside || longHalf * k < ( sport === 'splash' ? 3 : 5 ) || wideHalf * k < 3 ) continue;
			[ ce, cn ] = spot( ...aside );
			shrink = k;
			break;

		}

		if ( ! shrink ) continue;
		const halfL = longHalf * shrink, halfW = wideHalf * shrink;
		// A pitch is graded level where its ground is near enough so (most are); on a real slope it
		// lies on the ground.
		let high = - Infinity, low = Infinity;
		for ( let i = 0; i <= 6; i ++ ) for ( let j = 0; j <= 4; j ++ ) {

			const [ e, n ] = spot( ( i / 3 - 1 ) * ( halfL + 3 ), ( j / 2 - 1 ) * ( halfW + 3 ) ), y = groundAt( e, n );
			high = Math.max( high, y ); low = Math.min( low, y );

		}

		// (The field in a running track lies as high as the track.)
		const round = sport !== 'track' && tracks.find( t => Math.abs( ( ce - t.ce ) * t.dir.x + ( cn - t.cn ) * t.dir.y ) < t.long && Math.abs( ( ce - t.ce ) * t.dir.y - ( cn - t.cn ) * t.dir.x ) < t.wide );
		if ( round && ( ! graded || high - round.high < 0.3 && round.high - low < 0.6 ) ) low = high = round.high;
		const level = high - low < ( loose ? 1 : sport === 'slides' ? 2.5 : graded ? 0.3 : sport === 'track' ? 3.5 : 2.2 );
		if ( sport === 'track' && level ) tracks.push( { ce, cn, dir, long: halfL, wide: halfW, high } );
		const at = level ? () => high : groundAt;
		boxes.push( [ ce, cn, dir.x, dir.y, halfL + 2.5, halfW + 2.5 ] );
		let flat = layers[ 0 ];
		const pt = ( u, v, lift ) => {

			const [ e, n ] = spot( u, v );
			return [ - e, at( e, n ) + lift, n ];

		};

		// A stretch of the playing surface, in pieces small enough to lie on the ground; `bands`
		// alternates two greens along it, as a mown field's stripes.
		const surface = ( u0, v0, u1, v1, hex, { lift = 0.06, bands = 0, other = hex, layer = 0 } = {} ) => {

			flat = layers[ layer ];
			// (The bank down to the ground round a levelled pitch.)
			if ( level && layer === 0 ) for ( const [ a, c, b, d ] of [ [ u0, v0, u1, v0 ], [ u1, v0, u1, v1 ], [ u1, v1, u0, v1 ], [ u0, v1, u0, v0 ] ] ) {

				const steps = Math.max( 1, Math.ceil( Math.hypot( b - a, d - c ) / 6 ) );
				for ( let k = 0; k < steps; k ++ ) {

					const p = [ a + ( b - a ) * k / steps, c + ( d - c ) * k / steps ], q = [ a + ( b - a ) * ( k + 1 ) / steps, c + ( d - c ) * ( k + 1 ) / steps ];
					const [ pe, pn ] = spot( ...p ), [ qe, qn ] = spot( ...q );
					const top0 = pt( ...p, lift ), top1 = pt( ...q, lift );
					tall.quad( top0, top1, [ - qe, Math.min( groundAt( qe, qn ), high ) - 0.3, qn ], [ - pe, Math.min( groundAt( pe, pn ), high ) - 0.3, pn ], up, 0x56703f );
					tall.quad( top1, top0, [ - pe, Math.min( groundAt( pe, pn ), high ) - 0.3, pn ], [ - qe, Math.min( groundAt( qe, qn ), high ) - 0.3, qn ], up, 0x56703f );

				}

			}

			// (A level one needs no more pieces than its stripes.)
			const nu = level && ! bands ? 1 : Math.max( 1, Math.round( ( u1 - u0 ) / ( bands || 6 ) ) ), nv = level ? 1 : Math.max( 1, Math.ceil( ( v1 - v0 ) / 7 ) );
			for ( let i = 0; i < nu; i ++ ) for ( let j = 0; j < nv; j ++ ) {

				const a = u0 + ( u1 - u0 ) * i / nu, b = u0 + ( u1 - u0 ) * ( i + 1 ) / nu, c = v0 + ( v1 - v0 ) * j / nv, d = v0 + ( v1 - v0 ) * ( j + 1 ) / nv;
				flat.quad( pt( a, c, lift ), pt( b, c, lift ), pt( b, d, lift ), pt( a, d, lift ), up, bands && i % 2 ? other : hex );

			}

		};

		const line = ( u0, v0, u1, v1, hex = WHITE, wide = 0.11, lift = 0.085 ) => {

			const length = Math.hypot( u1 - u0, v1 - v0 );
			if ( length < 0.05 ) return;
			flat = layers[ 2 ];
			const steps = level ? 1 : Math.max( 1, Math.ceil( length / 5 ) ), nx = - ( v1 - v0 ) / length * wide / 2, ny = ( u1 - u0 ) / length * wide / 2;
			for ( let s = 0; s < steps; s ++ ) {

				const a = s / steps, b = ( s + 1 ) / steps;
				const ua = u0 + ( u1 - u0 ) * a, va = v0 + ( v1 - v0 ) * a, ub = u0 + ( u1 - u0 ) * b, vb = v0 + ( v1 - v0 ) * b;
				flat.quad( pt( ua + nx, va + ny, lift ), pt( ua - nx, va - ny, lift ), pt( ub - nx, vb - ny, lift ), pt( ub + nx, vb + ny, lift ), up, hex );

			}

		};

		const rect = ( u0, v0, u1, v1, hex, wide ) => {

			line( u0, v0, u1, v0, hex, wide ); line( u1, v0, u1, v1, hex, wide ); line( u1, v1, u0, v1, hex, wide ); line( u0, v1, u0, v0, hex, wide );

		};

		const arc = ( cu, cv, r, a0, a1, hex, wide ) => {

			const steps = Math.max( 6, Math.ceil( Math.abs( a1 - a0 ) * r / 1.2 ) );
			for ( let s = 0; s < steps; s ++ ) {

				const a = a0 + ( a1 - a0 ) * s / steps, b = a0 + ( a1 - a0 ) * ( s + 1 ) / steps;
				line( cu + Math.cos( a ) * r, cv + Math.sin( a ) * r, cu + Math.cos( b ) * r, cv + Math.sin( b ) * r, hex, wide );

			}

		};

		// An upright box: its middle (u, v), from `y0` to `y1` above the ground there, half its size
		// along and across the pitch.
		const post = ( u, v, y0, y1, hl, hw, hex ) => {

			const [ e, n ] = spot( u, v ), y = at( e, n );
			tall.box( e, n, y + y0, y + y1, dir, hl, hw, hex );

		};

		// Chain link from one spot to another, from y0 up to y1 (over other spots, where it leans).
		const wire = ( p, q, y0, y1, a = p, b = q ) => { if ( gear ) wires.panel( pt( ...p, y0 ), pt( ...q, y0 ), pt( ...b, y1 ), pt( ...a, y1 ) ); };

		// What stands round a pitch is made with these (ballpark.js, pitch-gear.js). `middle`: where what's painted on a thing is seen from.
		const blockFrom = middle => ( u, v, turn, y0, y1, hl, hw, hex, solid = false ) => {

			const [ e, n ] = spot( u, v ), y = at( e, n ), c = Math.cos( turn ), s = Math.sin( turn ), way = { x: dir.x * c + across.x * s, y: dir.y * c + across.y * s };
			if ( solid || hl > 0.06 && hw > 0.06 && y0 < 0.2 ) { ( solid ? hard : tall ).box( e, n, y + y0, y + y1, way, hl, hw, hex ); return; }
			// (A thin one without what nobody sees of it: a post's top, a rail's ends, all but the front of what's painted on a board.)
			const ax = - way.y, ay = way.x, p = ( l, w, h ) => [ - ( e + way.x * l + ax * w ), y + h, n + way.y * l + ay * w ];
			const face = ( l0, w0, l1, w1, nx, ny, shade ) => tall.quad( p( l0, w0, y0 ), p( l1, w1, y0 ), p( l1, w1, y1 ), p( l0, w0, y1 ), [ - nx, 0, ny ], hex, shade );
			const front = ( middle[ 0 ] - e ) * ax + ( middle[ 1 ] - n ) * ay > 0 ? 1 : - 1;
			face( - hl, hw * front, hl, hw * front, ax * front, ay * front, 1 );
			if ( hw < 0.014 ) return;
			face( - hl, - hw * front, hl, - hw * front, - ax * front, - ay * front, 1 );
			if ( hl < 0.06 ) { face( hl, - hw, hl, hw, way.x, way.y, 0.86 ); face( - hl, - hw, - hl, hw, - way.x, - way.y, 0.86 ); } else tall.quad( p( - hl, - hw, y1 ), p( hl, - hw, y1 ), p( hl, hw, y1 ), p( - hl, hw, y1 ), [ 0, 1, 0 ], hex );

		};
		const tools = {
			block: blockFrom( [ ce, cn ] ),
			wire,
			slab: ( corners, [ u, v, y ], hex, solid = false ) => {

				const q = corners.map( ( [ a, b, h ] ) => pt( a, b, h ) ), k = q[ 1 ].map( ( x, i ) => x - q[ 0 ][ i ] ), m = q[ 3 ].map( ( x, i ) => x - q[ 0 ][ i ] );
				const normal = [ k[ 1 ] * m[ 2 ] - k[ 2 ] * m[ 1 ], k[ 2 ] * m[ 0 ] - k[ 0 ] * m[ 2 ], k[ 0 ] * m[ 1 ] - k[ 1 ] * m[ 0 ] ], long = Math.hypot( ...normal ) || 1;
				const way = - ( dir.x * u + across.x * v ) * normal[ 0 ] + y * normal[ 1 ] + ( dir.y * u + across.y * v ) * normal[ 2 ] < 0 ? - 1 / long : 1 / long;
				( solid ? hard : tall ).quad( ...q, normal.map( x => x * way ), hex );

			},
			free: ( u, v, room ) => {

				const [ e, n ] = spot( u, v );
				return ! built( e, n, null, room ) && ! roadsNear( e, n, room ) && ! onSeats?.( e, n ) && ! grounds.some( g => g !== self && Math.abs( ( e - g[ 0 ] ) * g[ 2 ] + ( n - g[ 1 ] ) * g[ 3 ] ) < g[ 4 ] + 0.5 && Math.abs( ( e - g[ 0 ] ) * g[ 3 ] - ( n - g[ 1 ] ) * g[ 2 ] ) < g[ 5 ] + 0.5 );

			},
		};
		const self = grounds[ index ], seed = Math.abs( e10 + n10 );
		const seated = () => seats.some( list => list.some( ( [ e, n ] ) => Math.abs( ( e - ce ) * dir.x + ( n - cn ) * dir.y ) < halfL + 20 && Math.abs( ( e - ce ) * dir.y - ( n - cn ) * dir.x ) < halfW + 20 ) );

		// A fence round a rectangle: posts, two rails and wire.
		const fence = ( u0, v0, u1, v1, height, hex = 0x2f4a3a ) => {

			const side = ( a, b, c, alongU ) => {

				const steps = Math.max( 1, Math.round( Math.abs( b - a ) / 3 ) );
				for ( let s = 0; s <= steps; s ++ ) alongU ? post( a + ( b - a ) * s / steps, c, 0, height, 0.04, 0.04, hex ) : post( c, a + ( b - a ) * s / steps, 0, height, 0.04, 0.04, hex );
				for ( const y of [ height - 0.05, height / 2 ] ) alongU ? post( ( a + b ) / 2, c, y, y + 0.05, Math.abs( b - a ) / 2, 0.02, hex ) : post( c, ( a + b ) / 2, y, y + 0.05, 0.02, Math.abs( b - a ) / 2, hex );

			};

			side( u0, u1, v0, true ); side( u0, u1, v1, true ); side( v0, v1, u0, false ); side( v0, v1, u1, false );
			if ( height > 2 ) { const c = [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ]; c.forEach( ( p, i ) => wire( p, c[ ( i + 1 ) % 4 ], 0, height ) ); }

		};

		// A net across the pitch at `u`, from v0 to v1.
		const net = ( u, v0, v1, height, from = 0 ) => {

			post( u, v0, 0, height + 0.1, 0.05, 0.05, 0x3a3d40 ); post( u, v1, 0, height + 0.1, 0.05, 0.05, 0x3a3d40 );
			post( u, ( v0 + v1 ) / 2, from, height - 0.06, 0.012, Math.abs( v1 - v0 ) / 2, 0x26292c );
			post( u, ( v0 + v1 ) / 2, height - 0.06, height, 0.02, Math.abs( v1 - v0 ) / 2, WHITE );

		};

		// As many courts as fit, each `long` by `wide` with room round it: fn( its middle u, v, whether it lies along the pitch ).
		const courts = ( long, wide, fn ) => {

			const along = halfW * 2 < long * 0.9;
			const nu = Math.max( 1, Math.round( halfL * 2 / ( along ? long : wide ) ) ), nv = Math.max( 1, Math.round( halfW * 2 / ( along ? wide : long ) ) );
			for ( let i = 0; i < nu; i ++ ) for ( let j = 0; j < nv; j ++ ) fn( ( ( i + 0.5 ) / nu - 0.5 ) * halfL * 2, ( ( j + 0.5 ) / nv - 0.5 ) * halfW * 2, along );

		};

		// An oval's edge: its middle's half length and half width, as [ u, v ]s; and the ring between two of them, or all of one.
		const oval = ( L, W, square = false, steps = 14 ) => {

			const out = [];
			if ( ! square ) for ( let s = 0; s < steps * 2; s ++ ) out.push( [ Math.cos( s / steps * Math.PI ) * L, Math.sin( s / steps * Math.PI ) * W ] );
			else for ( const end of [ 1, - 1 ] ) for ( let s = 0; s <= steps; s ++ ) { const a = ( s / steps - 0.5 ) * Math.PI; out.push( [ end * ( L - W + Math.cos( a ) * W ), end * Math.sin( a ) * W ] ); }
			return out;

		};
		const ringed = ( outer, inner, hex, lift, layer ) => outer.forEach( ( a, i ) => { const j = ( i + 1 ) % outer.length; layers[ layer ].quad( pt( ...a, lift ), pt( ...outer[ j ], lift ), pt( ...inner[ j ], lift ), pt( ...inner[ i ], lift ), up, hex ); } );
		// All that's in an edge, out from a spot in it: in rings where it lies on uneven ground.
		const filled = ( edge, [ cu, cv ], hexes, lift, layer ) => {

			const rings = level ? 1 : Math.ceil( halfW / 6 ), to = ( [ u, v ], k ) => pt( cu + ( u - cu ) * k / rings, cv + ( v - cv ) * k / rings, lift );
			edge.forEach( ( a, i ) => { const b = edge[ ( i + 1 ) % edge.length ]; for ( let k = 1; k <= rings; k ++ ) layers[ layer ].quad( to( a, k ), to( b, k ), to( b, k - 1 ), to( a, k - 1 ), up, hexes[ i % hexes.length ] ); } );

		};
		// (The bank down from it to the ground.)
		const banked = outer => { if ( level ) outer.forEach( ( a, i ) => {

			const b = outer[ ( i + 1 ) % outer.length ], [ ae, an ] = spot( ...a ), [ be, bn ] = spot( ...b ), p = pt( ...a, 0.05 ), q = pt( ...b, 0.05 );
			const p0 = [ - ae, Math.min( groundAt( ae, an ), high ) - 0.3, an ], q0 = [ - be, Math.min( groundAt( be, bn ), high ) - 0.3, bn ];
			tall.quad( p, q, q0, p0, up, 0x56703f ); tall.quad( q, p, p0, q0, up, 0x56703f );

		} ); };
		// A goal: posts, bar, and its net, as a few of its cords.
		const goal = ( x, end, wide, tallness, deep, hex = WHITE ) => {

			for ( const v of [ - wide, wide ] ) { post( x, v, 0, tallness, 0.06, 0.06, hex ); post( x + end * deep / 2, v, 0.02, 0.07, deep / 2, 0.025, hex ); }
			post( x, 0, tallness - 0.06, tallness + 0.06, 0.06, wide, hex );
			const back = tallness * 0.72;
			for ( let k = 0; k <= 6; k ++ ) post( x + end * deep, ( k / 3 - 1 ) * wide, 0, back, 0.012, 0.012, 0xe4e4e0 );
			for ( const y of [ 0.05, back * 0.36, back * 0.68, back ] ) post( x + end * deep, 0, y - 0.012, y + 0.012, 0.012, wide, 0xe4e4e0 );
			for ( const v of [ - wide, wide ] ) for ( const y of [ back * 0.5, back ] ) post( x + end * deep / 2, v, y - 0.012, y + 0.012, deep / 2, 0.012, 0xe4e4e0 );

		};

		// (Bare earth, clay or a hard court, where the map says so.)
		const bare = { dirt: 0xb59c74, clay: 0xb8683f, hard: 0x67757a }[ on ];
		const mown = bare ? [ bare, {} ] : [ MOWN[ 0 ], { bands: 5.5, other: MOWN[ 1 ] } ];
		// Its lamps, on four masts at the sides of a big one that's lit.
		if ( lit && sport !== 'track' && halfL > 24 ) for ( const end of [ - 0.6, 0.6 ] ) for ( const side of [ - 1, 1 ] ) {

			// (Past the dugouts, beside a ball diamond.)
			const u = gear && side < 0 && end < 0 && /^(base|soft)ball$/.test( sport ) ? 0 : end;
			const tallness = halfL > 40 ? 18 : 11, v = side * ( halfW + 1.8 );
			post( u * halfL, v, 0, tallness, 0.13, 0.13, 0x8f979c );
			post( u * halfL, v - side * 0.25, tallness - 0.9, tallness + 0.5, 1.5, 0.14, 0x4c5357 );
			// (Two rows of lamps on it.)
			for ( let k = 0; k < 8; k ++ ) tools.block( u * halfL + ( k % 4 - 1.5 ) * 0.72, v - side * 0.41, 0, tallness - 0.78 + ( k >> 2 ) * 0.64, tallness - 0.26 + ( k >> 2 ) * 0.64, 0.27, 0.012, 0xf3f6f2 );

		}

		count[ sport ] = ( count[ sport ] ?? 0 ) + 1;
		if ( sport === 'tennis' || sport === 'pickleball' ) {

			// (Mapped as the court alone: room round it for the run-off and the fence.)
			const room = halfW < 7.5 ? 3.2 : 0;
			surface( - halfL - room, - halfW - room, halfL + room, halfW + room, on === 'clay' ? 0xa55a36 : on === 'grass' ? 0x55734a : 0x3f7f5a );
			fence( - halfL - room, - halfW - room, halfL + room, halfW + room, 3 );
			courts( 34, 16.5, ( u, v, along ) => {

				// (Drawn in its own frame: x along the court, y across.)
				const P = ( x, y ) => along ? [ u + x, v + y ] : [ u + y, v + x ];
				const ln = ( x0, y0, x1, y1 ) => line( ...P( x0, y0 ), ...P( x1, y1 ) );
				const [ a0, b0 ] = P( - 11.885, - 5.485 ), [ a1, b1 ] = P( 11.885, 5.485 );
				surface( Math.min( a0, a1 ), Math.min( b0, b1 ), Math.max( a0, a1 ), Math.max( b0, b1 ), on === 'clay' ? 0xbd6b42 : on === 'grass' ? 0x6a8a54 : 0x2f6690, { lift: 0.07, layer: 1 } );
				for ( const y of [ - 5.485, - 4.115, 4.115, 5.485 ] ) ln( - 11.885, y, 11.885, y );
				for ( const x of [ - 11.885, 11.885 ] ) ln( x, - 5.485, x, 5.485 );
				for ( const x of [ - 6.4, 6.4 ] ) ln( x, - 4.115, x, 4.115 );
				ln( - 6.4, 0, 6.4, 0 );
				if ( along ) net( u, v - 6.4, v + 6.4, 1.0 );
				else {

					const [ e, n ] = spot( u, v ), y = at( e, n );
					tall.box( e, n, y, y + 0.94, dir, 6.4, 0.012, 0x26292c ); tall.box( e, n, y + 0.94, y + 1, dir, 6.4, 0.02, WHITE );

				}

				if ( ! gear || sport !== 'tennis' ) return;
				// (Mesh against the wind on some, on the fence behind it where that's the next thing there.)
				const screens = [], ends = along ? halfL + room : halfW + room;
				if ( seed % 3 ) for ( const end of [ - 1, 1 ] ) if ( ends - end * ( along ? u : v ) < 24 ) screens.push( [ ...[ - 6, 6 ].map( y => along ? [ end * ends, v + y ] : [ u + y, end * ends ] ), along ? [ end, 0 ] : [ 0, end ] ] );
				drawTennisGear( { u, v, along, seed }, tools, screens );

			} );

		} else if ( sport === 'basketball' || sport === 'multi' || sport === 'street_hockey' || sport === 'netball' ) {

			const tone = [ 0x566878, 0x8a4f3f, 0x4f6f5a, 0x5f6266 ][ index % 4 ];
			surface( - halfL, - halfW, halfL, halfW, tone );
			courts( 30, 16.5, ( u, v, along ) => {

				const L = Math.min( 14, ( along ? halfL : halfW ) - 0.6 ), W = Math.min( 7.5, ( along ? halfW : halfL ) - 0.6 );
				if ( L < 4 || W < 3 ) return;
				const P = ( x, y ) => along ? [ u + x, v + y ] : [ u + y, v + x ];
				const ln = ( x0, y0, x1, y1 ) => line( ...P( x0, y0 ), ...P( x1, y1 ) );
				ln( - L, - W, L, - W ); ln( L, - W, L, W ); ln( L, W, - L, W ); ln( - L, W, - L, - W );
				if ( L > 9 ) {

					ln( 0, - W, 0, W );
					const ring = ( cx, r ) => { for ( let s = 0; s < 14; s ++ ) ln( cx + Math.cos( s / 14 * 6.283 ) * r, Math.sin( s / 14 * 6.283 ) * r, cx + Math.cos( ( s + 1 ) / 14 * 6.283 ) * r, Math.sin( ( s + 1 ) / 14 * 6.283 ) * r ); };
					ring( 0, 1.8 );

				}

				for ( const end of L > 9 ? [ - 1, 1 ] : [ 1 ] ) {

					const x = end * L, key = Math.min( 2.45, W - 0.5 );
					ln( x, - key, x - end * 5.8, - key ); ln( x - end * 5.8, - key, x - end * 5.8, key ); ln( x - end * 5.8, key, x, key );
					for ( let s = 0; s < 10; s ++ ) {

						const a = - 1.2 + 2.4 * s / 10, b = - 1.2 + 2.4 * ( s + 1 ) / 10, r = Math.min( 6.75, W - 0.3 );
						ln( x - end * ( 1.6 + Math.cos( a ) * r ), Math.sin( a ) * r, x - end * ( 1.6 + Math.cos( b ) * r ), Math.sin( b ) * r );

					}

					// The hoop: a post behind the line, the board, the ring.
					const [ pu, pv ] = P( x + end * 0.6, 0 ), [ bu, bv ] = P( x - end * 0.9, 0 ), [ ru, rv ] = P( x - end * 1.25, 0 );
					post( pu, pv, 0, 3.4, 0.07, 0.07, 0x3a3d40 );
					post( ( pu + bu ) / 2, ( pv + bv ) / 2, 3.3, 3.4, along ? 0.8 : 0.05, along ? 0.05 : 0.8, 0x3a3d40 );
					post( bu, bv, 2.9, 3.95, along ? 0.03 : 0.9, along ? 0.9 : 0.03, 0xf0f0ea );
					if ( ! gear ) { post( ru, rv, 3.03, 3.07, 0.24, 0.24, 0xe8742c ); continue; }
					// (The square to aim at, a ring that's round, and its net.)
					const [ fu, fv ] = P( x - end * 0.935, 0 ), turn = along ? Math.PI / 2 : 0, [ nu, nv ] = P( x - end * 1.2, 0 );
					for ( const [ a, y0, y1, half ] of [ [ 0, 3.48, 3.53, 0.3 ], [ 0, 3.05, 3.1, 0.3 ], [ - 0.28, 3.05, 3.53, 0.025 ], [ 0.28, 3.05, 3.53, 0.025 ] ] ) tools.block( fu + ( along ? 0 : a ), fv + ( along ? a : 0 ), turn, y0, y1, half, 0.008, 0xb0392f );
					for ( let k = 0; k < 8; k ++ ) {

						const a = k * Math.PI / 4, b = a + Math.PI / 4, at = ( t, r, y ) => [ nu + Math.cos( t ) * r, nv + Math.sin( t ) * r, y ], out = [ Math.cos( a + 0.39 ), Math.sin( a + 0.39 ), 0 ];
						for ( const s of [ 1, - 1 ] ) { tools.slab( [ at( a, 0.24, 3.02 ), at( b, 0.24, 3.02 ), at( b, 0.24, 3.06 ), at( a, 0.24, 3.06 ) ], out.map( q => q * s ), 0xe8642c ); if ( k % 2 === 0 ) tools.slab( [ at( a, 0.15, 2.62 ), at( a + 0.22, 0.15, 2.62 ), at( b - 0.1, 0.23, 3.02 ), at( a, 0.23, 3.02 ) ], out.map( q => q * s ), 0xe9e9e4 ); }

					}

				}

			} );

		} else if ( sport === 'beachvolleyball' || sport === 'volleyball' ) {

			surface( - halfL, - halfW, halfL, halfW, 0xdccb9e );
			courts( 20, 12, ( u, v, along ) => {

				const P = ( x, y ) => along ? [ u + x, v + y ] : [ u + y, v + x ];
				const c = [ P( - 8, - 4 ), P( 8, - 4 ), P( 8, 4 ), P( - 8, 4 ) ];
				for ( let i = 0; i < 4; i ++ ) line( ...c[ i ], ...c[ ( i + 1 ) % 4 ], 0x2f6f9f, 0.08 );
				if ( along ) net( u, v - 4.6, v + 4.6, 2.43, 1.4 );
				else {

					const [ e, n ] = spot( u, v ), y = at( e, n );
					tall.box( e, n, y + 1.4, y + 2.37, dir, 4.6, 0.012, 0x26292c ); tall.box( e, n, y + 2.37, y + 2.43, dir, 4.6, 0.02, WHITE );
					for ( const s of [ - 4.6, 4.6 ] ) post( u + s, v, 0, 2.5, 0.05, 0.05, 0x3a3d40 );

				}

			} );

		} else if ( sport === 'baseball' || sport === 'softball' ) {

			// Home plate in one corner, the diamond opening out across the field.
			const hu = - halfL + 5, hv = - halfW + 5, side = Math.min( 27.4, halfW * 1.1, halfL * 1.1 );
			const D = ( x, y ) => [ hu + x, hv + y ];
			const steps = 8, out = 12;
			// The outfield, fanned out from home to its round fence and mown in rays; and a strip of grass behind the foul lines.
			const edge = [ [ - halfL, - halfW ], [ halfL, - halfW ] ];
			for ( let s = 0; s <= out; s ++ ) { const a = s / out * Math.PI / 2, k = 1 + 0.07 * Math.sin( 2 * a ); edge.push( [ hu + Math.cos( a ) * ( halfL * 2 - 5 ) * k, hv + Math.sin( a ) * ( halfW * 2 - 5 ) * k ].map( ( p, i ) => Math.min( p, i ? halfW : halfL ) ) ); }
			edge.push( [ - halfL, halfW ] );
			filled( edge, [ hu, hv ], MOWN, 0.06, 0 );
			banked( edge );
			flat = layers[ 1 ];
			for ( let s = 0; s < steps; s ++ ) {

				// The infield's dirt: a quarter circle out from home.
				const a = s / steps * Math.PI / 2, b = ( s + 1 ) / steps * Math.PI / 2, r = side * 1.25;
				flat.quad( pt( hu, hv, 0.075 ), pt( hu + Math.cos( a ) * r, hv + Math.sin( a ) * r, 0.075 ), pt( hu + Math.cos( b ) * r, hv + Math.sin( b ) * r, 0.075 ), pt( hu, hv, 0.075 ), up, 0xad8b66 );

			}

			surface( hu + side * 0.22, hv + side * 0.22, hu + side * 0.82, hv + side * 0.82, MOWN[ 0 ], { lift: 0.08, layer: 2 } );
			line( ...D( 0, 0 ), ...D( Math.min( halfL * 2 - 8, side * 3 ), 0 ) ); line( ...D( 0, 0 ), ...D( 0, Math.min( halfW * 2 - 8, side * 3 ) ) );
			for ( const [ x, y ] of [ [ 0, 0 ], [ side, 0 ], [ side, side ], [ 0, side ] ] ) surface( hu + x - 0.25, hv + y - 0.25, hu + x + 0.25, hv + y + 0.25, WHITE, { lift: 0.09, layer: 2 } );
			surface( hu + side / 2 - 0.8, hv + side / 2 - 0.8, hu + side / 2 + 0.8, hv + side / 2 + 0.8, 0xad8b66, { lift: 0.09, layer: 2 } );
			if ( ! gear ) {

				// The backstop behind home.
				for ( let s = 0; s <= 4; s ++ ) { post( hu - 3, hv - 3 + s * 2.5, 0, 4.5, 0.05, 0.05, 0x3a3d40 ); post( hu - 3 + s * 2.5, hv - 3, 0, 4.5, 0.05, 0.05, 0x3a3d40 ); }
				for ( const y of [ 1.5, 3, 4.45 ] ) { post( hu - 3, hv + 2, y, y + 0.05, 0.02, 5, 0x3a3d40 ); post( hu + 2, hv - 3, y, y + 0.05, 5, 0.02, 0x3a3d40 ); }
				continue;

			}

			// What stands round it (ballpark.js): a grand one has a long stand by its infield.
			const near = seats.filter( list => list.some( ( [ e, n ] ) => Math.hypot( e - spot( hu, hv )[ 0 ], n - spot( hu, hv )[ 1 ] ) < 60 ) );
			const fence = [];
			for ( let s = 0; s <= out * 2; s ++ ) { const a = s / out / 2 * Math.PI / 2, k = 1 + 0.07 * Math.sin( 2 * a ); fence.push( [ Math.min( halfL, hu + Math.cos( a ) * ( halfL * 2 - 5 ) * k ), Math.min( halfW, hv + Math.sin( a ) * ( halfW * 2 - 5 ) * k ) ] ); }
			drawBallpark( { home: [ hu, hv ], side, edge: fence, grand: side > 22 && near.some( list => list.length > 14 ), seated: near.length > 0, seed }, { ...tools, block: blockFrom( spot( hu, hv ) ) } );

		} else if ( sport === 'skateboard' || sport === 'bmx' || sport === 'splash' || sport === 'slides' ) {

			// (skate-park.js: its pieces, in the pitch's own metres.)
			const to = ( [ u, v, y ] ) => pt( u, v, 0.06 + y );
			const face = ( corners, [ u, v, y ], hex ) => {

				const [ a, b, c, d ] = corners.map( to ), p = [ c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ], c[ 2 ] - a[ 2 ] ], q = [ d[ 0 ] - b[ 0 ], d[ 1 ] - b[ 1 ], d[ 2 ] - b[ 2 ] ];
				const normal = [ p[ 1 ] * q[ 2 ] - p[ 2 ] * q[ 1 ], p[ 2 ] * q[ 0 ] - p[ 0 ] * q[ 2 ], p[ 0 ] * q[ 1 ] - p[ 1 ] * q[ 0 ] ], long = Math.hypot( ...normal ) || 1;
				const way = - ( dir.x * u + across.x * v ) * normal[ 0 ] + y * normal[ 1 ] + ( dir.y * u + across.y * v ) * normal[ 2 ] < 0 ? - 1 / long : 1 / long;
				tall.quad( a, b, c, d, normal.map( n => n * way ), hex );

			};
			if ( sport === 'splash' ) {

				const plan = planSplashPad( halfL, halfW, index );
				group.add( drawSplashPad( plan, { face, to } ), childrenOn( plan, { to, seed: index } ) );

			} else if ( sport === 'slides' ) {

				const plan = planWaterSlides( index );
				surface( - halfL, - halfW, halfL, halfW, 0xc3beb1 );
				group.add( drawWaterSlides( plan, { face, to, box: ( u, v, y0, y1, hl, hw, hex ) => post( u, v, 0.06 + y0, 0.06 + y1, hl, hw, hex ) } ), childrenOn( plan, { to, seed: index } ) );

			} else if ( sport === 'bmx' ) {

				const plan = planBmx( halfL, halfW, index );
				surface( - halfL, - halfW, halfL, halfW, MOWN[ 0 ], { layer: 3 } );
				drawBmx( plan, { face, box: ( u, v, y0, y1, hl, hw, hex ) => post( u, v, 0.06 + y0, 0.06 + y1, hl, hw, hex ) } );
				group.add( racersOn( plan, halfL, halfW, { to, seed: index } ) );

			} else {

				surface( - halfL, - halfW, halfL, halfW, 0xb0aea6 );
				// (The slab's joints.)
				for ( let u = - halfL + 4; u < halfL - 1; u += 4 ) line( u, - halfW, u, halfW, 0x8f8d86, 0.04, 0.07 );
				for ( let v = - halfW + 4; v < halfW - 1; v += 4 ) line( - halfL, v, halfL, v, 0x8f8d86, 0.04, 0.07 );
				const plan = planSkatePark( halfL, halfW, index );
				group.add( ridersOn( plan, halfL, halfW, { to, seed: index } ) );
				drawSkatePark( plan, halfL, halfW, { face, box: ( u, v, y0, y1, hl, hw, hex ) => post( u, v, 0.06 + y0, 0.06 + y1, hl, hw, hex ) } );

			}

		} else if ( sport === 'track' ) {

			// A running track: the red lanes round, their white lines, and grass in the middle.
			const lanes = halfW > 38 ? 8 : 6, wide = 1.22 * lanes, outer = oval( halfL, halfW, true ), inner = oval( halfL - wide, halfW - wide, true );
			ringed( outer, inner, bare && on !== 'hard' ? bare : 0xa8604e, 0.05, 1 );
			filled( inner, [ 0, 0 ], [ 0x5c7a48 ], 0.04, 3 );
			banked( outer );
			for ( let k = 0; k <= lanes; k ++ ) ringed( oval( halfL - 0.06 - k * 1.2, halfW - 0.06 - k * 1.2, true ), oval( halfL - 0.14 - k * 1.2, halfW - 0.14 - k * 1.2, true ), WHITE, 0.085, 2 );
			line( halfL - halfW, - halfW, halfL - halfW, - halfW + wide, WHITE, 0.2 );

		} else if ( sport === 'cricket' && halfL > 25 ) {

			// The oval, its boundary rope, and the pale strip with its creases and stumps.
			const edge = oval( halfL, halfW, false, 18 );
			filled( edge, [ 0, 0 ], [ bare ?? MOWN[ 0 ] ], 0.06, 0 );
			banked( edge );
			ringed( oval( halfL - 1.5, halfW - 1.5, false, 18 ), oval( halfL - 1.75, halfW - 1.75, false, 18 ), WHITE, 0.085, 2 );
			surface( - 15, - 11, 15, 11, bare ?? 0x718f58, { lift: 0.07, layer: 1 } );
			surface( - 11.5, - 1.52, 11.5, 1.52, 0xcdbb8c, { lift: 0.08, layer: 2 } );
			for ( const end of [ - 1, 1 ] ) {

				line( end * 10.06, - 1.32, end * 10.06, 1.32, WHITE, 0.06, 0.1 ); line( end * 8.84, - 1.8, end * 8.84, 1.8, WHITE, 0.06, 0.1 );
				for ( const v of [ - 0.11, 0, 0.11 ] ) post( end * 10.06, v, 0, 0.72, 0.02, 0.02, 0xe8d9ae );

			}

		} else if ( sport === 'australian_football' && halfL > 40 ) {

			const edge = oval( halfL, halfW, false, 18 );
			filled( edge, [ 0, 0 ], [ bare ?? MOWN[ 0 ] ], 0.06, 0 );
			banked( edge );
			ringed( oval( halfL - 3, halfW - 3, false, 18 ), oval( halfL - 3.15, halfW - 3.15, false, 18 ), WHITE, 0.085, 2 );
			rect( - 25, - 25, 25, 25 );
			arc( 0, 0, 5, 0, Math.PI * 2 );
			for ( const end of [ - 1, 1 ] ) for ( const [ v, y ] of [ [ - 3.2, 13 ], [ 3.2, 13 ], [ - 9.6, 8 ], [ 9.6, 8 ] ] ) post( end * ( halfL - 3 ), v, 0, y, 0.09, 0.09, WHITE );

		} else if ( sport === 'field_hockey' && halfL > 30 ) {

			surface( - halfL, - halfW, halfL, halfW, on === 'hard' ? 0x2f6690 : bare ?? 0x4c7a50 );
			const L = halfL - 2, W = halfW - 2;
			rect( - L, - W, L, W );
			for ( const u of [ 0, - L * 0.5, L * 0.5 ] ) line( u, - W, u, W );
			for ( const end of [ - 1, 1 ] ) {

				arc( end * L, 0, Math.min( 14.6, W * 0.6 ), end > 0 ? Math.PI / 2 : - Math.PI / 2, end > 0 ? Math.PI * 1.5 : Math.PI / 2 );
				goal( end * L, end, 1.83, 2.14, 1.2 );

			}

		} else if ( sport === 'hockey_box' ) {

			// (Its floor cut to its boards' round corners.)
			const r = Math.min( 6, halfW * 0.5 ), edge = [];
			for ( let k = 0; k < 20; k ++ ) { const q = Math.floor( k / 5 ), t = ( q + ( k % 5 ) / 4 ) * Math.PI / 2; edge.push( [ ( q % 3 ? - 1 : 1 ) * ( halfL - r ) + Math.cos( t ) * r, ( q < 2 ? 1 : - 1 ) * ( halfW - r ) + Math.sin( t ) * r ] ); }
			filled( edge, [ 0, 0 ], [ BOX_FLOOR ], 0.06, 0 );
			banked( edge );
			drawHockeyBox( { halfL, halfW, seed }, { ...tools, paint: ( p, q, hex, wide ) => line( ...p, ...q, hex, wide ), goal: ( x, end ) => goal( x, end, 0.92, 1.22, 0.9, 0xc23431 ) } );

		} else if ( sport === 'equestrian' ) {

			surface( - halfL, - halfW, halfL, halfW, 0xcbb48c );
			fence( - halfL, - halfW, halfL, halfW, 1.25, 0xe9e4d6 );
			if ( gear ) drawRidingRing( { halfL, halfW, seed }, tools );

		} else if ( sport === 'boules' ) {

			surface( - halfL, - halfW, halfL, halfW, 0xc4b696 );
			for ( const s of [ - 1, 1 ] ) { post( 0, s * halfW, 0, 0.2, halfL, 0.08, 0x7a5a3c ); post( s * halfL, 0, 0, 0.2, 0.08, halfW, 0x7a5a3c ); }

		} else if ( sport === 'bowls' ) {

			surface( - halfL, - halfW, halfL, halfW, 0x68894f );
			rect( - halfL + 0.4, - halfW + 0.4, halfL - 0.4, halfW - 0.4, 0xe8e4d8, 0.3 );

		} else {

			// A field: soccer's markings unless it's rugby's or too small for them.
			surface( - halfL, - halfW, halfL, halfW, ...mown );
			const L = halfL - 2, W = halfW - 2;
			if ( L < 12 || W < 8 || sport === 'cricket' ) continue;
			rect( - L, - W, L, W );
			line( 0, - W, 0, W );
			if ( sport === 'american_football' || sport === 'canadian_football' ) {

				// (A line every ten yards, the end zones, and a goal on one leg.)
				for ( let k = - 5; k <= 5; k ++ ) if ( k ) line( L * k / 6, - W, L * k / 6, W );
				for ( const end of [ - 1, 1 ] ) {

					surface( Math.min( end * L, end * L * 5 / 6 ), - W, Math.max( end * L, end * L * 5 / 6 ), W, 0x3d6f86, { lift: 0.07, layer: 1 } );
					post( end * ( L + 1 ), 0, 0, 3.05, 0.12, 0.12, 0xe2c23a );
					post( end * L, 0, 3, 3.12, 0.06, 2.8, 0xe2c23a );
					post( end * ( L + 0.5 ), 0, 2.95, 3.08, 0.55, 0.07, 0xe2c23a );
					for ( const v of [ - 2.8, 2.8 ] ) post( end * L, v, 3, 10, 0.05, 0.05, 0xe2c23a );

				}

			} else if ( sport === 'rugby' || sport === 'gaelic_games' ) {

				for ( const f of [ - 0.56, 0.56, - 0.8, 0.8 ] ) line( L * f, - W, L * f, W );
				for ( const end of [ - 1, 1 ] ) {

					// (H posts.)
					for ( const v of [ - 2.8, 2.8 ] ) post( end * L * 0.8, v, 0, 9, 0.07, 0.07, WHITE );
					post( end * L * 0.8, 0, 3, 3.12, 0.06, 2.8, WHITE );

				}

			} else {

				arc( 0, 0, Math.min( 9.15, W * 0.4 ), 0, Math.PI * 2 );
				for ( const end of [ - 1, 1 ] ) {

					const x = end * L, box = Math.min( 20.16, W * 0.62 ), deep = Math.min( 16.5, L * 0.32 ), six = Math.min( 9.16, W * 0.3 );
					line( x, - box, x - end * deep, - box ); line( x - end * deep, - box, x - end * deep, box ); line( x - end * deep, box, x, box );
					line( x, - six, x - end * 5.5, - six ); line( x - end * 5.5, - six, x - end * 5.5, six ); line( x - end * 5.5, six, x, six );
					goal( x, end, Math.min( 3.66, W * 0.2 ), W > 18 ? 2.44 : 2, 1.7 );

				}

				if ( gear && sport === 'soccer' && L > 24 ) drawFieldGear( { halfL, halfW, seated: seated(), seed }, tools );

			}

		}

	}

	layers.forEach( ( flat, i ) => {

		if ( ! flat.position.length ) return;
		const ground = flat.mesh( new MeshLambertMaterial( { vertexColors: true, polygonOffset: true, polygonOffsetFactor: i > 2 ? - 1 : - 2 - i * 2, polygonOffsetUnits: i > 2 ? - 1 : - 2 - i * 2 } ), 'pitches' );
		ground.receiveShadow = true;
		group.add( ground );

	} );

	if ( tall.position.length ) {

		const things = tall.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'goals' );
		things.receiveShadow = true;
		group.add( things );

	}

	let solid = null;
	if ( hard.position.length ) { solid = hard.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'ballparks' ); solid.receiveShadow = true; group.add( solid ); }
	if ( wires.position.length ) group.add( wires.mesh( 'wire' ) );

	// Whether a spot is on a pitch (no trees or park benches there). The pitches filed by 50 m square: a big
	// city has hundreds, and everything set out in it asks.
	const SQUARE = 50, squares = new Map(), keyOf = ( x, y ) => ( x + 32768 ) * 65536 + y + 32768;
	for ( const box of boxes ) {

		const [ ce, cn, dx, dy, hl, hw ] = box, w = Math.abs( dx ) * hl + Math.abs( dy ) * hw, h = Math.abs( dy ) * hl + Math.abs( dx ) * hw;
		for ( let x = Math.floor( ( ce - w ) / SQUARE ); x <= Math.floor( ( ce + w ) / SQUARE ); x ++ ) for ( let y = Math.floor( ( cn - h ) / SQUARE ); y <= Math.floor( ( cn + h ) / SQUARE ); y ++ ) {

			const key = keyOf( x, y );
			if ( ! squares.has( key ) ) squares.set( key, [] );
			squares.get( key ).push( box );

		}

	}

	const on = ( e, n ) => !! squares.get( keyOf( Math.floor( e / SQUARE ), Math.floor( n / SQUARE ) ) )?.some( ( [ ce, cn, dx, dy, hl, hw ] ) => Math.abs( ( e - ce ) * dx + ( n - cn ) * dy ) < hl && Math.abs( ( e - ce ) * dy - ( n - cn ) * dx ) < hw );
	return { group, solid, count, on };

}
