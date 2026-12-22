import { BIT, PROPS } from './look.js';

// Hometown Heist's rules (the 2D game): your car, the town's traffic and people, the police, what's hit and
// what it pays. createGame( { world, view, sound, say } ) keeps it all; step( dt, input ) moves it on
// and draw() hands its sprites to the picture.

const TAU = Math.PI * 2, rand = ( a, b ) => a + Math.random() * ( b - a ), clamp = ( v, a, b ) => v < a ? a : v > b ? b : v;
const wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a < - Math.PI ? a + TAU : a; };
const WORTH = { hydrant: 150, bin: 50, bench: 80, lamp: 100, cone: 40, crate: 60, cafe: 250, fruit: 300, post: 120, cycle: 80, bollard: 30, signal: 150, stop: 250 };
const WORDS = { cafe: 'TABLE FOR NONE', fruit: 'FRUIT SALAD', hydrant: 'SPLASH', stop: 'BUS STOPPED' };
const BITS = { hydrant: [ 0.55, 0.85, 0.95 ], fruit: [ 1, 0.55, 0.15 ], cafe: [ 0.95, 0.4, 0.25 ], bin: [ 0.95, 0.9, 0.8 ], crate: [ 0.85, 0.6, 0.35 ], bench: [ 0.8, 0.5, 0.3 ] };
const STARS = [ 3, 10, 24, 46, 80 ];	// heat for each star
const POLICE = [ 0, 2, 3, 5, 6, 8 ];
const KINDS = [ 'car0', 'car1', 'car2', 'car3', 'car4', 'car5', 'taxi', 'taxi', 'pickup', 'van', 'bus' ];
const SIZE = { swat0: [ 6, 2.4, 2.6 ], bus: [ 11, 2.6, 5 ], van: [ 5.6, 2.2, 1.6 ], pickup: [ 5.1, 2.05, 1.2 ] };

export function createGame( { world, view, sound, say = () => {} } ) {

	const { under, over, lights } = view;
	let you, cars, cops, people, bits, flying, puffs, floats, marks, bag, state, time = 0, shake = 0, dark = 0, flow = null, flowAt = 0;
	const spray = [];

	const body = ( kind, x, y, a, more = {} ) => { const [ l, w, m ] = SIZE[ kind ] ?? [ 4.5, 1.95, 1 ]; return { kind, x, y, a, vx: 0, vy: 0, w: 0, l, wide: w, m, hp: 100, ...more }; };

	function reset( x, y, a ) {

		you = body( 'player', x, y, a, { m: 1.25, l: 4.6, wide: 2.05 } );
		cars = []; cops = []; people = []; flying = []; puffs = []; floats = []; marks = []; bits = []; spray.length = 0;
		bag = null; flow = null;
		state = { on: true, over: null, cash: 0, combo: 0, comboFor: 0, best: 0, heat: 0, stars: 0, top: 0, held: 0, clear: 0, bags: 0, smashed: 0, wrecks: 0, time: 0, air: 0, drift: 0, slip: 0, gas: 0, wet: 0, dry: { x, y, a }, hurt: 0 };

	}

	// --- moving a car: gas and steering in -1..1, tyres that let go when asked to ---

	function drive( c, dt, gas, steer, brake, top, push ) {

		const ca = Math.cos( c.a ), sa = Math.sin( c.a );
		let f = c.vx * ca + c.vy * sa, s = - c.vx * sa + c.vy * ca;
		const ground = world.bits( c.x, c.y ), soft = ground & BIT.green && ! ( ground & ( BIT.road | BIT.walk ) );
		const most = soft ? top * 0.62 : top;
		if ( gas > 0 ) f += ( f < 0 ? 30 : push * Math.max( 0, 1 - f / most ) ) * gas * dt; else if ( gas < 0 ) f += ( f > 0.5 ? 34 : 13 * Math.max( 0, 1 + f / 11 ) ) * gas * dt;
		if ( f > most ) f -= ( f - most ) * 2 * dt;
		f *= Math.exp( - ( gas ? 0.05 : 0.7 ) * dt );
		if ( brake ) f *= Math.exp( - 0.75 * dt );
		s *= Math.exp( - ( brake ? 1.5 : soft ? 3.6 : 6.8 ) * dt );
		// (Your own car turns a little even when it can't move, so it's never wedged across a narrow street.)
		const roll = c === you && gas && Math.abs( f ) < 2.8 ? Math.sign( gas ) * 0.35 : clamp( f / 8, - 1, 1 );
		const turn = steer * ( brake ? 3.7 : 2.75 ) * roll / ( 1 + Math.max( 0, Math.abs( f ) - 14 ) / 46 );
		c.w += ( turn - c.w ) * Math.min( 1, 11 * dt );
		c.a = wrap( c.a + c.w * dt );
		c.vx = ca * f - sa * s; c.vy = sa * f + ca * s;
		c.x += c.vx * dt; c.y += c.vy * dt;
		c.f = f; c.s = s;

	}

	function coast( c, dt ) { const k = Math.exp( - 1.5 * dt ); c.vx *= k; c.vy *= k; c.w *= Math.exp( - 2 * dt ); c.x += c.vx * dt; c.y += c.vy * dt; c.a = wrap( c.a + c.w * dt ); }

	const circles = c => { const r = c.wide / 2 * 0.98, n = c.l > 8 ? 4 : c.l > 5.4 ? 3 : 2, reach = c.l / 2 - r, ca = Math.cos( c.a ), sa = Math.sin( c.a ), out = []; for ( let i = 0; i < n; i ++ ) { const o = - reach + 2 * reach * i / ( n - 1 ); out.push( [ c.x + ca * o, c.y + sa * o ] ); } if ( n === 2 ) out.push( [ c.x, c.y ] ); return { r, at: out }; };

	// A push at a point of a car: moves it and turns it.
	function knock( c, px, py, ix, iy ) { c.vx += ix / c.m; c.vy += iy / c.m; c.w += clamp( ( ( px - c.x ) * iy - ( py - c.y ) * ix ) / ( c.m * c.l * c.l * 0.28 ), - 5, 5 ); }

	// Against the walls: how hard it hit.
	function walls( c ) {

		let hard = 0, hx = 0, hy = 0;
		for ( let pass = 0; pass < 2; pass ++ ) {

			const { r, at } = circles( c );
			for ( const [ x, y ] of at ) world.wallsNear( x, y, r, w => {

				const dx = w.bx - w.ax, dy = w.by - w.ay, k = clamp( ( ( x - w.ax ) * dx + ( y - w.ay ) * dy ) / ( dx * dx + dy * dy || 1 ), 0, 1 ), qx = w.ax + dx * k, qy = w.ay + dy * k;
				let nx = x - qx, ny = y - qy;
				const d = Math.hypot( nx, ny );
				if ( d >= r || d < 1e-4 ) return;
				nx /= d; ny /= d;
				c.x += nx * ( r - d ); c.y += ny * ( r - d );
				const v = c.vx * nx + c.vy * ny;
				if ( v < 0 ) { if ( - v > hard ) { hard = - v; hx = qx; hy = qy; } const tx = - ny, ty = nx, vt = c.vx * tx + c.vy * ty; c.vx -= nx * v * 1.25 + tx * vt * 0.04; c.vy -= ny * v * 1.25 + ty * vt * 0.04; c.w += clamp( ( ( qx - c.x ) * ny - ( qy - c.y ) * nx ) * - v * 0.035, - 1.5, 1.5 ); }

			} );

		}

		// (Slipped right inside a building: back out to the last good spot.)
		if ( world.bits( c.x, c.y ) & BIT.building ) { c.inside = ( c.inside ?? 0 ) + 1; if ( c.inside > 20 && c.good ) { [ c.x, c.y ] = c.good; c.vx = c.vy = 0; c.inside = 0; } } else { c.inside = 0; if ( world.open( c.x, c.y ) && ! hard ) c.good = [ c.x, c.y ]; }
		return hard ? { hard, x: hx, y: hy } : null;

	}

	// Two cars: how hard they met, or 0.
	function bump( a, b ) {

		const reach = ( a.l + b.l ) / 2;
		if ( Math.abs( a.x - b.x ) > reach || Math.abs( a.y - b.y ) > reach ) return null;
		const A = circles( a ), B = circles( b );
		let best = null;
		for ( const p of A.at ) for ( const q of B.at ) { const nx = q[ 0 ] - p[ 0 ], ny = q[ 1 ] - p[ 1 ], d = Math.hypot( nx, ny ) || 0.01, deep = A.r + B.r - d; if ( deep > 0 && ( ! best || deep > best.deep ) ) best = { deep, nx: nx / d, ny: ny / d, x: ( p[ 0 ] + q[ 0 ] ) / 2, y: ( p[ 1 ] + q[ 1 ] ) / 2 }; }
		if ( ! best ) return null;
		const { nx, ny, deep, x, y } = best, share = b.m / ( a.m + b.m );
		a.x -= nx * deep * share; a.y -= ny * deep * share; b.x += nx * deep * ( 1 - share ); b.y += ny * deep * ( 1 - share );
		const v = ( b.vx - a.vx ) * nx + ( b.vy - a.vy ) * ny;
		if ( v >= 0 ) return { hard: 0, x, y };
		const j = - 1.35 * v / ( 1 / a.m + 1 / b.m );
		knock( a, x, y, - nx * j, - ny * j ); knock( b, x, y, nx * j, ny * j );
		return { hard: - v, x, y };

	}

	// --- what it pays ---

	function pay( n, x, y, word = '' ) {

		state.combo ++; state.comboFor = 2.6; state.best = Math.max( state.best, state.combo );
		const many = 1 + Math.min( 9, Math.floor( state.combo / 4 ) ), got = Math.round( n * many / 10 ) * 10;
		state.cash += got;
		floats.push( { x, y, text: `$${ got.toLocaleString( 'en-US' ) }`, word, age: 0, big: got >= 500 || !! word } );
		if ( floats.length > 14 ) floats.shift();

	}

	function hotter( n ) {

		state.heat = Math.min( 110, state.heat + n ); state.clear = 0;
		const stars = STARS.filter( s => state.heat >= s ).length;
		if ( stars > state.stars ) { state.stars = stars; state.top = Math.max( state.top, stars ); sound.star(); say( [ '', 'THE POLICE ARE ON TO YOU', 'MORE COPS', 'THEY MEAN IT NOW', 'SWAT IS COMING', 'THE WHOLE CITY IS AFTER YOU' ][ stars ] ); }

	}

	const crumbs = ( x, y, n, [ r, g, b ], fast = 9 ) => { for ( let i = 0; i < n; i ++ ) { const a = Math.random() * TAU, v = rand( 0.3, 1 ) * fast; bits.push( { x, y, z: 0.5, vx: Math.cos( a ) * v + you.vx * 0.35, vy: Math.sin( a ) * v + you.vy * 0.35, vz: rand( 3, 9 ), a, w: rand( - 9, 9 ), r, g, b, s: rand( 0.5, 1.2 ), age: 0 } ); } if ( bits.length > 400 ) bits.splice( 0, bits.length - 400 ); };
	const puff = ( x, y, s, c = [ 0.98, 0.93, 0.82 ], alpha = 0.7, long = 0.7, rise = 1.4 ) => { puffs.push( { x, y, s, c, alpha, long, rise, a: Math.random() * TAU, age: 0 } ); if ( puffs.length > 260 ) puffs.shift(); };
	const boom = ( x, y ) => { for ( let i = 0; i < 16; i ++ ) { const a = Math.random() * TAU, d = rand( 0, 2.6 ); puff( x + Math.cos( a ) * d, y + Math.sin( a ) * d, rand( 0.8, 1.9 ), i % 3 ? [ 1, 0.55 + Math.random() * 0.3, 0.2 ] : [ 0.25, 0.2, 0.32 ], 0.95, rand( 0.5, 1.2 ), 2.2 ); } crumbs( x, y, 16, [ 0.35, 0.3, 0.42 ], 16 ); sound.bang( 1.5 ); shake = Math.max( shake, 1.3 ); };

	function wreck( c, by ) {

		if ( c.dead ) return;
		c.dead = true; c.gone = 0; c.lane = null;
		boom( c.x, c.y );
		if ( ! by ) return;
		state.wrecks ++;
		pay( c.cop ? 1000 : 400, c.x, c.y, c.cop ? 'PATROL CAR TOTALLED' : 'WRECKED' );
		hotter( c.cop ? 4 : 2.5 );

	}

	function hitThings( cell, c, mine ) {

		const reach = 2.7;
		if ( c.x < cell.box[ 0 ] - 4 || c.x > cell.box[ 2 ] + 4 || c.y < cell.box[ 1 ] - 4 || c.y > cell.box[ 3 ] + 4 ) return;
		const ca = Math.cos( c.a ), sa = Math.sin( c.a );
		for ( let i = 0; i < cell.props.length; i += 4 ) {

			if ( cell.gone.has( i ) ) continue;
			const x = cell.props[ i + 1 ], y = cell.props[ i + 2 ], dx = x - c.x, dy = y - c.y;
			if ( Math.abs( dx ) > reach || Math.abs( dy ) > reach ) continue;
			if ( Math.abs( dx * ca + dy * sa ) > c.l / 2 + 0.4 || Math.abs( - dx * sa + dy * ca ) > c.wide / 2 + 0.4 ) continue;
			const v = Math.hypot( c.vx, c.vy );
			if ( v < 2 ) continue;
			const kind = PROPS[ cell.props[ i ] ];
			cell.gone.add( i ); cell.drawn.drop( i / 4 );
			flying.push( { kind, x, y, z: 0.6, a: cell.props[ i + 3 ], w: rand( - 12, 12 ), vx: c.vx * rand( 0.8, 1.2 ) + dx * 2, vy: c.vy * rand( 0.8, 1.2 ) + dy * 2, vz: rand( 5, 11 ), age: 0 } );
			crumbs( x, y, kind === 'fruit' ? 22 : 8, BITS[ kind ] ?? [ 0.5, 0.44, 0.58 ], kind === 'fruit' ? 12 : 8 );
			if ( kind === 'hydrant' ) spray.push( { x, y, left: 9 } );
			const slow = kind === 'cone' || kind === 'bollard' ? 0.995 : 0.965;
			c.vx *= slow; c.vy *= slow;
			if ( ! mine ) continue;
			state.smashed ++;
			pay( WORTH[ kind ], x, y, WORDS[ kind ] ); hotter( WORTH[ kind ] / 260 );
			sound.pop( state.combo ); sound.bang( 0.35 ); shake = Math.max( shake, 0.25 );

		}

	}

	// --- the police: the way to you, from anywhere near, over the ground they can drive on ---

	const N = 150, S = 4;
	function findWay() {

		const ox = Math.floor( you.x / S ) - N / 2, oy = Math.floor( you.y / S ) - N / 2;
		const far = flow?.far ?? new Uint16Array( N * N ), line = flow?.line ?? new Int32Array( N * N );
		far.fill( 65535 );
		let head = 0, tail = 0;
		const start = N / 2 * N + N / 2;
		far[ start ] = 0; line[ tail ++ ] = start;
		while ( head < tail ) {

			const k = line[ head ++ ], i = k % N, j = k / N | 0, d = far[ k ] + 1;
			for ( const [ di, dj ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

				const p = i + di, q = j + dj;
				if ( p < 0 || q < 0 || p >= N || q >= N ) continue;
				const m = q * N + p;
				if ( far[ m ] !== 65535 || ! world.open( ( ox + p + 0.5 ) * S, ( oy + q + 0.5 ) * S ) ) continue;
				far[ m ] = d; line[ tail ++ ] = m;

			}

		}

		flow = { ox, oy, far, line };

	}

	function wayFrom( x, y ) {

		if ( ! flow ) return null;
		let i = Math.floor( x / S ) - flow.ox, j = Math.floor( y / S ) - flow.oy;
		// Four steps down the slope, for a line that isn't all corners.
		for ( let n = 0; n < 4; n ++ ) {

			let best = 65535, bi = i, bj = j;
			for ( let dj = - 1; dj <= 1; dj ++ ) for ( let di = - 1; di <= 1; di ++ ) { const p = i + di, q = j + dj; if ( p < 0 || q < 0 || p >= N || q >= N ) continue; if ( di && dj && ( flow.far[ j * N + p ] === 65535 || flow.far[ q * N + i ] === 65535 ) ) continue; const v = flow.far[ q * N + p ]; if ( v < best ) { best = v; bi = p; bj = q; } }
			if ( best === 65535 ) return null;
			i = bi; j = bj;

		}

		return [ ( flow.ox + i + 0.5 ) * S, ( flow.oy + j + 0.5 ) * S ];

	}

	function police( dt ) {

		const want = POLICE[ state.stars ];
		if ( cops.filter( c => ! c.dead ).length < want && Math.random() < dt * 1.6 ) {

			const s = world.someStreet( you.x + you.vx * 1.5, you.y + you.vy * 1.5, 75, 150 );
			if ( s && Math.hypot( s.x - you.x, s.y - you.y ) > 62 ) { const swat = state.stars >= 4 && Math.random() < 0.4, k = swat ? 'swat0' : 'cop0'; cops.push( body( k, s.x, s.y, Math.atan2( you.y - s.y, you.x - s.x ), { cop: true, swat, hp: swat ? 160 : 70, side: rand( - 1, 1 ), stuck: 0, back: 0 } ) ); }

		}

		flowAt -= dt;
		if ( cops.length && flowAt <= 0 ) { flowAt = 0.3; findWay(); }
		const top = 25 + state.stars * 2.1;
		let nearest = Infinity;
		for ( const c of cops ) {

			if ( c.dead ) { coast( c, dt ); walls( c ); c.gone += dt; continue; }
			const dx = you.x - c.x, dy = you.y - c.y, d = Math.hypot( dx, dy );
			nearest = Math.min( nearest, d );
			let tx = you.x, ty = you.y;
			if ( d > 14 ) { const way = wayFrom( c.x, c.y ); if ( way ) [ tx, ty ] = way; if ( d < 45 && clearLine( c.x, c.y, you.x, you.y ) ) { const t = Math.min( 0.9, d / 40 ); tx = you.x + you.vx * t - you.vy * 0.12 * c.side; ty = you.y + you.vy * t + you.vx * 0.12 * c.side; } }
			for ( const o of cops ) if ( o !== c && ! o.dead ) { const ex = c.x - o.x, ey = c.y - o.y, e = Math.hypot( ex, ey ); if ( e < 7 && e > 0.1 ) { tx += ex / e * 4; ty += ey / e * 4; } }
			const off = wrap( Math.atan2( ty - c.y, tx - c.x ) - c.a ), v = Math.hypot( c.vx, c.vy );
			// Beside you and you've all but stopped (or it's over): it stops too, not shoving you along the street.
			const boxed = d < ( state.on ? 8 : 30 ) && ( ! state.on || Math.hypot( you.vx, you.vy ) < 5 );
			if ( boxed ) { const k = Math.exp( - 5 * dt ); c.vx *= k; c.vy *= k; c.stuck = 0; c.back = 0; }
			c.stuck = v < 2 && d > 7 ? c.stuck + dt : 0;
			if ( c.stuck > 1.1 ) { c.back = 0.8; c.stuck = 0; }
			if ( boxed ) coast( c, dt ); else if ( c.back > 0 ) { c.back -= dt; drive( c, dt, - 1, - Math.sign( off ), false, top, 20 ); } else drive( c, dt, Math.abs( off ) > 1.2 && v > 9 ? - 0.4 : 1, clamp( off * 2.6, - 1, 1 ), Math.abs( off ) > 1 && v > 12, c.swat ? top - 3 : top, c.swat ? 15 : 19 );
			const w = walls( c );
			if ( w?.hard > 11 ) { c.hp -= w.hard * 1.4; crumbs( w.x, w.y, 6, [ 1, 0.85, 0.4 ] ); if ( c.hp <= 0 ) wreck( c, d < 60 ); }
			const wet = world.bits( c.x, c.y );
			if ( wet & BIT.water && ! ( wet & BIT.road ) ) { splash( c.x, c.y ); c.sunk = true; if ( d < 70 ) { state.wrecks ++; pay( 1200, c.x, c.y, 'WENT SWIMMING' ); } }

		}

		cops = cops.filter( c => ! c.sunk && Math.hypot( c.x - you.x, c.y - you.y ) < ( c.dead ? 120 : 210 ) && ! ( c.dead && c.gone > 14 ) );
		if ( state.stars > POLICE.length ) state.stars = 5;

		// Caught: hardly moving with one beside you. Away: none near for a while.
		const v = Math.hypot( you.vx, you.vy );
		if ( nearest < 7.5 && v < 3.2 ) state.held += dt / 2.1; else state.held = Math.max( 0, state.held - dt * 0.9 );
		if ( state.held >= 1 ) finish( 'BUSTED' );
		if ( state.stars && nearest > 80 ) { state.clear += dt; if ( state.clear > 9 ) { state.heat = 0; state.clear = 0; pay( 500 * state.stars, you.x, you.y, 'LOST THEM' ); say( 'YOU LOST THEM' ); state.stars = 0; cops = []; sound.till(); } } else state.clear = 0;
		state.nearest = nearest;

	}

	function clearLine( ax, ay, bx, by ) { const d = Math.hypot( bx - ax, by - ay ), n = Math.ceil( d / 3 ); for ( let i = 1; i < n; i ++ ) if ( ! world.open( ax + ( bx - ax ) * i / n, ay + ( by - ay ) * i / n ) ) return false; return true; }
	const splash = ( x, y ) => { for ( let i = 0; i < 14; i ++ ) { const a = Math.random() * TAU, d = rand( 0, 3 ); puff( x + Math.cos( a ) * d, y + Math.sin( a ) * d, rand( 0.6, 1.4 ), [ 0.8, 0.96, 0.94 ], 0.9, rand( 0.5, 1 ), 2 ); } sound.bang( 0.7 ); };

	// --- the traffic, in its lanes till something hits it ---

	function traffic( dt ) {

		if ( cars.filter( c => ! c.dead && ! c.parked ).length < 20 && Math.random() < dt * 14 ) {

			const s = world.someStreet( you.x, you.y, state.time < 0.5 ? 25 : 78, 170, { tries: 25 } );
			if ( s && s.street.half >= 3.4 ) {

				const flip = s.b.to.some( t => t.n === s.a ) && Math.random() < 0.5, from = flip ? s.b : s.a, to = flip ? s.a : s.b;
				let kind = KINDS[ Math.random() * KINDS.length | 0 ];
				if ( kind === 'bus' && s.street.half < 5 ) kind = 'car1';
				const a = Math.atan2( to.y - from.y, to.x - from.x ), off = laneOf( s.street );
				const c = body( kind, s.x + Math.sin( a ) * off, s.y - Math.cos( a ) * off, a, { lane: { from, to, street: s.street }, pace: rand( 7, 11 ), v: 6, hp: kind === 'bus' ? 220 : 60 } );
				if ( ! cars.some( o => Math.hypot( o.x - c.x, o.y - c.y ) < 9 ) ) cars.push( c );

			}

		}

		for ( const c of cars ) {

			if ( c.parked ) continue;
			if ( ! c.lane ) { coast( c, dt ); walls( c ); c.gone = ( c.gone ?? 0 ) + dt; if ( c.dead && Math.random() < dt * 7 ) puff( c.x, c.y, 0.8, [ 0.3, 0.26, 0.38 ], 0.6, 1.5, 1.6 ); continue; }
			const { to, street } = c.lane, off = laneOf( street ), a = Math.atan2( to.y - c.lane.from.y, to.x - c.lane.from.x ), gx = to.x + Math.sin( a ) * off, gy = to.y - Math.cos( a ) * off;
			const left = ( to.x - c.x ) * Math.cos( a ) + ( to.y - c.y ) * Math.sin( a );
			if ( left < 3.2 ) {

				// On to the next piece: mostly straight on, now and then a turn.
				const ways = to.to.filter( t => t.n !== c.lane.from && ! t.street.service );
				if ( ! ways.length ) { if ( Math.hypot( c.x - you.x, c.y - you.y ) > 70 ) c.sunk = true; else { c.v = 0; } continue; }
				ways.sort( ( p, q ) => Math.abs( wrap( Math.atan2( p.n.y - to.y, p.n.x - to.x ) - a ) ) - Math.abs( wrap( Math.atan2( q.n.y - to.y, q.n.x - to.x ) - a ) ) );
				const next = Math.random() < 0.72 ? ways[ 0 ] : ways[ Math.random() * ways.length | 0 ];
				c.lane = { from: to, to: next.n, street: next.street };
				continue;

			}

			// Something in the way: slow, and hoot no more than that.
			let room = 30;
			const ca = Math.cos( c.a ), sa = Math.sin( c.a );
			for ( const list of [ cars, cops, [ you ] ] ) for ( const o of list ) { if ( o === c || o.parked ) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * ca + dy * sa; if ( f > 0 && f < 18 && Math.abs( - dx * sa + dy * ca ) < 1.9 ) room = Math.min( room, f - ( c.l + o.l ) / 2 ); }
			const off2 = wrap( Math.atan2( gy - c.y, gx - c.x ) - c.a );
			const want = room < 2.5 ? 0 : Math.min( c.pace, room ) * ( Math.abs( off2 ) > 0.5 ? 0.55 : 1 );
			c.v += clamp( want - c.v, - 22 * dt, 5 * dt );
			c.a = wrap( c.a + clamp( off2, - 2.4 * dt, 2.4 * dt ) * Math.min( 1, c.v / 2 ) );
			c.vx = Math.cos( c.a ) * c.v; c.vy = Math.sin( c.a ) * c.v;
			c.x += c.vx * dt; c.y += c.vy * dt;

		}

		cars = cars.filter( c => ! c.sunk && ( c.parked ? ! c.lost : Math.hypot( c.x - you.x, c.y - you.y ) < ( c.lane ? 210 : 130 ) ) );

	}
	const laneOf = street => street.half > 6 ? street.half * 0.36 : Math.min( 2.1, street.half * 0.42 );

	// --- people: on the pavement, and out of the way in time, always ---

	function folk( dt ) {

		if ( people.length < 34 && Math.random() < dt * 20 ) {

			const s = world.someStreet( you.x, you.y, state.time < 0.5 ? 10 : 60, 120, { tries: 12 } );
			if ( s ) { const a = Math.atan2( s.b.y - s.a.y, s.b.x - s.a.x ), o = ( s.street.half + 1.5 ) * ( Math.random() < 0.5 ? 1 : - 1 ), x = s.x - Math.sin( a ) * o, y = s.y + Math.cos( a ) * o; if ( ! ( world.bits( x, y ) & ( BIT.building | BIT.water | BIT.road ) ) ) people.push( { x, y, a: Math.random() < 0.5 ? a : a + Math.PI, look: Math.random() * 5 | 0, pace: rand( 1, 1.7 ), run: 0, walk: Math.random() * 9 } ); }

		}

		for ( const p of people ) {

			for ( const c of [ you, ...cops ] ) {

				const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot( dx, dy ), v = Math.hypot( c.vx, c.vy );
				if ( d > 5 + v * 0.45 || v < 3 || ( dx * c.vx + dy * c.vy < 0 && d > 5 ) ) continue;
				// Sideways out of its way, whichever side is nearer.
				const side = Math.sign( c.vx * dy - c.vy * dx ) || 1;
				p.a = Math.atan2( c.vx * side, - c.vy * side ); p.run = 1.1;
				if ( d < 3.2 ) { const nx = - c.vy / v * side, ny = c.vx / v * side; p.x += nx * ( 3.2 - d ); p.y += ny * ( 3.2 - d ); if ( c === you && ! p.told && v > 12 ) { p.told = true; pay( 100, p.x, p.y, 'CLOSE' ); } }

			}

			const v = p.run > 0 ? 7.5 : p.pace;
			p.run -= dt; p.walk += v * dt * 2.2;
			const x = p.x + Math.cos( p.a ) * v * dt, y = p.y + Math.sin( p.a ) * v * dt, b = world.bits( x + Math.cos( p.a ), y + Math.sin( p.a ) );
			if ( ! ( b & ( BIT.building | BIT.water ) ) && ( p.run > 0 || ! ( b & BIT.road ) || world.bits( p.x, p.y ) & BIT.road ) ) { p.x = x; p.y = y; } else p.a += rand( 1.4, 3.4 );

		}

		people = people.filter( p => Math.hypot( p.x - you.x, p.y - you.y ) < 135 );

	}

	// --- the cash to go for ---

	function bags() {

		if ( ! bag || Math.hypot( bag.x - you.x, bag.y - you.y ) > 620 ) { const far = 140 + Math.min( 160, state.bags * 25 ), s = world.someStreet( you.x, you.y, far, far + 170, { tries: 40 } ); if ( s && ( ! flow || ! cops.length || wayKnown( s.x, s.y ) ) ) bag = { x: s.x, y: s.y, name: s.street.name }; return; }
		if ( Math.hypot( bag.x - you.x, bag.y - you.y ) > 3.6 ) return;
		state.bags ++; you.hp = Math.min( 100, you.hp + 30 );
		pay( 1000 + 500 * state.bags, bag.x, bag.y, 'CASH' ); hotter( 5 ); sound.till(); crumbs( bag.x, bag.y, 18, [ 0.45, 0.8, 0.4 ], 9 ); bag = null;

	}
	const wayKnown = ( x, y ) => { const i = Math.floor( x / S ) - flow.ox, j = Math.floor( y / S ) - flow.oy; return i < 0 || j < 0 || i >= N || j >= N || flow.far[ j * N + i ] < 65535; };

	function finish( how ) { if ( state.over ) return; state.over = how; state.on = false; sound.over(); }

	function step( dt, input ) {

		time += dt;
		if ( state.on ) {

			state.time += dt;
			drive( you, dt, input.gas, input.steer, input.brake, 35, 21 );
			state.gas = Math.abs( input.gas );
			const v = Math.hypot( you.vx, you.vy );
			state.slip = Math.abs( you.s ) > 2.4 ? Math.abs( you.s ) : 0;
			if ( state.slip && v > 7 ) {

				state.drift += dt;
				if ( state.drift > 0.9 ) { state.drift = 0; pay( 120, you.x, you.y, 'DRIFT' ); }
				const ca = Math.cos( you.a ), sa = Math.sin( you.a );
				for ( const o of [ - 0.8, 0.8 ] ) { const x = you.x - ca * 1.5 - sa * o, y = you.y - sa * 1.5 + ca * o; marks.push( { x, y, a: Math.atan2( you.vy, you.vx ), l: v * dt + 0.25 } ); if ( Math.random() < dt * 24 ) puff( x, y, 0.45, [ 1, 0.97, 0.9 ], 0.55, 0.6, 2.4 ); }
				if ( marks.length > 520 ) marks.splice( 0, marks.length - 520 );

			} else state.drift = Math.max( 0, state.drift - dt );

			const w = walls( you );
			if ( w?.hard > 5 ) { crumbs( w.x, w.y, Math.min( 14, w.hard ), [ 0.93, 0.85, 0.7 ] ); sound.bang( Math.min( 1.2, w.hard / 20 ) ); shake = Math.max( shake, w.hard / 24 ); if ( w.hard > 11 ) hurt( ( w.hard - 9 ) * 0.75 ); }
			for ( const list of [ cars, cops ] ) for ( const c of list ) {

				const was = Math.hypot( c.vx, c.vy ), hit = bump( you, c );
				if ( ! hit ) continue;
				if ( hit.hard < 3 ) continue;
				sound.bang( Math.min( 1.3, hit.hard / 16 ) ); shake = Math.max( shake, hit.hard / 22 );
				crumbs( hit.x, hit.y, Math.min( 16, 3 + hit.hard * 0.7 ), [ 1, 0.88, 0.45 ] );
				puffs.push( { x: hit.x, y: hit.y, s: Math.min( 1.6, 0.5 + hit.hard / 18 ), star: true, c: [ 1, 1, 1 ], alpha: 1, long: 0.16, rise: 0.8, a: Math.random() * TAU, age: 0 } );
				if ( c.dead ) continue;
				const mine = v > was * 0.8;
				c.hp -= hit.hard * ( c.cop ? 2.1 : 2.9 );
				if ( c.cop ) hurt( clamp( hit.hard * ( mine ? 0.18 : 0.5 ), 0, 9 ) ); else { hurt( hit.hard * 0.12 ); if ( ! c.hit || c.parked ) pay( c.parked ? 150 : 200, hit.x, hit.y ); c.hit = true; c.lane = null; c.parked = false; hotter( 0.9 ); }
				if ( c.hp <= 0 ) wreck( c, true );

			}

			for ( const cell of near ) hitThings( cell, you, true );
			bags();
			if ( state.comboFor > 0 && ( state.comboFor -= dt ) <= 0 ) state.combo = 0;

			// In the drink: fished out where you last were dry, a little the worse for it.
			const b = world.bits( you.x, you.y );
			if ( b & BIT.water && ! ( b & BIT.road ) ) { state.wet += dt; you.vx *= Math.exp( - 3 * dt ); you.vy *= Math.exp( - 3 * dt ); if ( Math.random() < dt * 20 ) puff( you.x + rand( - 1.5, 1.5 ), you.y + rand( - 1.5, 1.5 ), 0.6, [ 0.85, 0.98, 0.95 ], 0.8, 0.6, 2 ); if ( state.wet > 1 ) { splash( you.x, you.y ); hurt( 22, true ); const s = world.streetAt( state.dry.x, state.dry.y, 400 ) ?? state.dry; you.x = s.x; you.y = s.y; you.vx = you.vy = you.w = 0; state.wet = 0; say( 'FISHED OUT' ); } } else { state.wet = 0; if ( b & BIT.road ) { state.dry.x = you.x; state.dry.y = you.y; } }
			if ( you.hp < 45 && Math.random() < dt * ( 50 - you.hp ) * 0.6 ) puff( you.x + Math.cos( you.a ) * 1.6, you.y + Math.sin( you.a ) * 1.6, 0.7, you.hp < 20 ? [ 0.25, 0.2, 0.3 ] : [ 0.75, 0.72, 0.72 ], 0.7, 1, 2 );

		} else { coast( you, dt ); walls( you ); state.gas = 0; state.slip = 0; if ( state.over === 'WRECKED' && Math.random() < dt * 12 ) puff( you.x, you.y, 1, [ 0.28, 0.22, 0.34 ], 0.8, 1.4, 2 ); }

		police( state.on ? dt : dt * 0.4 );
		traffic( dt ); folk( dt );
		const all = [ ...cars, ...cops ];
		for ( let i = 0; i < all.length; i ++ ) for ( let j = i + 1; j < all.length; j ++ ) {

			const a = all[ i ], b = all[ j ];
			if ( a.parked && b.parked ) continue;
			const hit = bump( a, b );
			if ( ! hit || hit.hard < 4 ) continue;
			const seen = Math.hypot( hit.x - you.x, hit.y - you.y ) < 70;
			if ( seen ) { sound.bang( Math.min( 0.8, hit.hard / 25 ) ); crumbs( hit.x, hit.y, 6, [ 1, 0.88, 0.45 ] ); }
			for ( const c of [ a, b ] ) { if ( c.dead ) continue; c.hp -= hit.hard * 2; if ( ! c.cop ) { c.lane = null; c.parked = false; } if ( c.hp <= 0 ) wreck( c, seen && state.on ); }

		}

		for ( const c of cops ) if ( ! c.dead ) for ( const cell of near ) hitThings( cell, c, false );
		for ( const list of [ flying, bits ] ) for ( const f of list ) { f.age += dt; f.vz -= 26 * dt; f.z += f.vz * dt; if ( f.z < 0.2 ) { f.z = 0.2; f.vz = Math.abs( f.vz ) > 3 ? - f.vz * 0.35 : 0; f.vx *= 0.6; f.vy *= 0.6; f.w *= 0.5; } const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt; if ( list === flying && world.bits( nx, ny ) & BIT.building ) { f.vx *= - 0.4; f.vy *= - 0.4; } else { f.x = nx; f.y = ny; } f.a += f.w * dt; }
		flying = flying.filter( f => f.age < 7 ); bits = bits.filter( f => f.age < 1.7 );
		for ( const p of puffs ) p.age += dt;
		puffs = puffs.filter( p => p.age < p.long );
		for ( const f of floats ) f.age += dt;
		floats = floats.filter( f => f.age < 1.15 );
		for ( let i = spray.length - 1; i >= 0; i -- ) { const s = spray[ i ]; if ( ( s.left -= dt ) < 0 ) { spray.splice( i, 1 ); continue; } for ( let k = 0; k < 2; k ++ ) puff( s.x + rand( - 0.5, 0.5 ), s.y + rand( - 0.5, 0.5 ), rand( 0.35, 0.8 ), [ 0.75, 0.95, 0.97 ], 0.8, 0.5, 3.4 ); }
		shake *= Math.exp( - 7 * dt );

	}

	function hurt( n, wet = false ) { if ( n <= 0 || ! state.on ) return; you.hp -= n; state.hurt = time; if ( you.hp > 0 ) return; you.hp = 0; if ( ! wet ) boom( you.x, you.y ); finish( 'WRECKED' ); }

	// --- the cells that have come in: their things, and their parked cars ---

	let near = new Set();
	function cellIn( cell ) { near.add( cell ); for ( let i = 0; i < cell.parked.length; i += 4 ) { const [ x, y, a, v ] = cell.parked.subarray( i, i + 4 ); if ( world.bits( x, y ) & BIT.building || ! cars || Math.hypot( x - you.x, y - you.y ) < 7 ) continue; const c = body( KINDS[ v % 10 ], x, y, a, { parked: true, cell, hp: 45 } ); if ( c.kind !== 'van' || v % 3 === 0 ) cars.push( c ); } }
	function cellOut( cell ) { near.delete( cell ); for ( const c of cars ?? [] ) if ( c.cell === cell && c.parked ) c.lost = true; }

	function draw( playing = true ) {

		under.begin(); over.begin(); lights.begin();
		marks.forEach( ( m, i ) => under.put( 'white', m.x, m.y, 0.17, m.a, 0.5, 0.14, 0.11, 0.24, 0.34 * Math.min( 1, i / 80 ), m.l / 0.6 ) );
		if ( bag ) { const p = 1 + Math.sin( time * 5 ) * 0.09; under.put( 'round', bag.x, bag.y, 0.2, 0, 2.1 * p, 1, 0.88, 0.3, 0.35 ); under.put( 'round', bag.x, bag.y, 0.21, 0, 1.3 * p, 1, 0.88, 0.3, 0.5 ); under.put( 'bag', bag.x, bag.y, 0.5, Math.PI / 2 + Math.sin( time * 3 ) * 0.14, 1.5 * p ); if ( dark ) lights.put( 'glow', bag.x, bag.y, 1, 0, 2, 1, 0.85, 0.3, 0.4 ); }
		const seen = 95, flash = Math.floor( time * 7 ) % 2;
		for ( const p of people ) { under.put( 'round', p.x + 0.25, p.y - 0.25, 0.18, 0, 0.3, 0.14, 0.11, 0.24, 0.35 ); under.put( `man${ p.look }${ Math.floor( p.walk ) % 2 }`, p.x, p.y, 0.4, p.a, 1.5 ); }
		for ( const list of [ cars, cops, playing ? [ you ] : [] ] ) for ( const c of list ) {

			if ( Math.abs( c.x - you.x ) > seen || Math.abs( c.y - you.y ) > seen ) continue;
			under.put( 'shade', c.x + 0.42, c.y - 0.42, 0.19, c.a, c.wide / 2, 0.14, 0.11, 0.24, 0.38, c.l / 4.6 );
			const wrecked = c.dead || c === you && state.over === 'WRECKED';
			const hurtBy = c === you ? 0 : clamp( 1 - c.hp / 60, 0, 0.3 ), t = 1 - hurtBy;
			if ( wrecked ) under.put( 'wreck', c.x, c.y, 0.5, c.a, c.wide / 1.96, 1, 1, 1, 1, c.l / 4.5 ); else under.put( c.cop ? c.kind.slice( 0, - 1 ) + flash : c.kind, c.x, c.y, 0.5, c.a, 1, t, t, t );
			if ( wrecked || c.parked ) continue;
			if ( dark ) lights.put( 'beam', c.x + Math.cos( c.a ) * ( c.l / 2 + 6.6 ), c.y + Math.sin( c.a ) * ( c.l / 2 + 6.6 ), 0.6, c.a, 1, 1, 1, 1, ( c === you ? 0.55 : 0.34 ) * dark );
			if ( c.cop ) lights.put( 'glow', c.x, c.y, 0.7, 0, 2.6, flash ? 0.2 : 1, 0.25, flash ? 1 : 0.2, 0.28 + dark * 0.3 );

		}

		for ( const f of flying ) { over.put( 'round', f.x + f.z * 0.4, f.y - f.z * 0.4, 0.2, 0, 0.4, 0.14, 0.11, 0.24, 0.3 * Math.min( 1, 7 - f.age ) ); over.put( f.kind, f.x, f.y, f.z, f.a, 1 + f.z * 0.05, 1, 1, 1, Math.min( 1, 7 - f.age ) ); }
		for ( const b of bits ) over.put( 'white', b.x, b.y, b.z, b.a, b.s * 0.75, b.r, b.g, b.b, Math.min( 1, ( 1.7 - b.age ) * 3 ) );
		for ( const p of puffs ) { const k = p.age / p.long; over.put( p.star ? 'star' : 'puff', p.x, p.y, 2.2, p.a, p.s * ( 1 + k * p.rise ), ...p.c, p.alpha * ( p.star ? 1 : 1 - k ) ); }
		if ( bag && state.on ) { const dx = bag.x - you.x, dy = bag.y - you.y, d = Math.hypot( dx, dy ); if ( d > 16 ) { const a = Math.atan2( dy, dx ), r = 6.2 + Math.sin( time * 6 ) * 0.35; over.put( 'arrow', you.x + Math.cos( a ) * r, you.y + Math.sin( a ) * r, 3, a, 0.95 ); } }
		under.end(); over.end(); lights.end();

	}

	return {
		reset, step, draw, cellIn, cellOut, finish,
		night( d ) { dark = d; },
		get you() { return you; }, get state() { return state; }, get floats() { return floats; }, get bag() { return bag; }, get shake() { return shake; }, get cops() { return cops; }, get cars() { return cars; }, get people() { return people; },
	};

}
