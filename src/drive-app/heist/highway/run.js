import { bump } from '../bodies.js';
import { ARMS, BLAST, dent, FALLS, GUNS, RATTLE, SOUND, SPRINGS } from './jobs.js';
import { LANE } from './road.js';

// Highway Heist's rules: one run down the road from A to B. Your car, the traffic, what's on the road, the
// police, what hurts and what pays. createRun( { road, job, rig, view, sound, say, luck } ) keeps it all;
// step( dt, { steer, gas, nitro, jump, blast, fire } ) moves it on (steer: 1 is right) and draw() hands its sprites to the
// picture. Without a view it still runs, which is how the tests and the balance robot drive it.
//
// Everything keeps its place on the road (off: metres right of its middle; y: along it), so bends come free;
// x, vx, vy are the same in the picture, for cars knocking into each other (bodies.js).

const TAU = Math.PI * 2, UP = Math.PI / 2, clamp = ( v, a, b ) => v < a ? a : v > b ? b : v;
const wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a < - Math.PI ? a + TAU : a; };
const CARS = [ 'car0', 'car1', 'car2', 'car3', 'car4', 'car5', 'taxi', 'pickup', 'van' ], BIG = [ 'truck', 'truck2', 'tanker', 'logger', 'bus' ];
const SIZE = { bike: [ 2.4, 0.9, 0.35 ], swat0: [ 6, 2.4, 2.6 ], bus: [ 11, 2.6, 5 ], van: [ 5.6, 2.2, 1.6 ], pickup: [ 5.1, 2.05, 1.2 ], truck: [ 13, 2.6, 9 ], truck2: [ 13, 2.6, 9 ], tanker: [ 13, 2.6, 9 ], logger: [ 13, 2.6, 9 ] };
const PARKED = t => t.kind === 'block' || t.kind === 'stall';
const silent = { shot() {}, rocket() {}, drip() {}, boing() {}, whoomp() {}, bang() {}, pop() {}, till() {}, star() {}, over() {} };

export function createRun( { road, job, rig, view = null, sound = silent, say = () => {}, luck = Math.random } ) {

	const { under, over, lights } = view ?? {};
	const rand = ( a, b ) => a + luck() * ( b - a ), pick = list => list[ Math.floor( luck() * list.length ) ], S = road.side, night = job.hour === 'night' ? 1 : job.hour === 'dusk' ? 0.55 : 0;
	const place = c => { c.x = road.xAt( c.y ) + c.off; c.vx = road.slopeAt( c.y ) * c.vy + c.vo; return c; };
	const unplace = c => { c.off = c.x - road.xAt( c.y ); c.vo = c.vx - road.slopeAt( c.y ) * c.vy; };
	const body = ( kind, off, y, vy, more = {} ) => { const [ l, w, m ] = SIZE[ kind ] ?? SIZE[ kind.slice( 0, - 1 ) ] ?? [ 4.5, 1.95, 1 ]; return place( { kind, off, y, vy, vo: 0, a: vy < 0 ? - UP : UP, w: 0, l, wide: w, m, hp: l > 10 ? 200 : SOUND, ...more } ); };

	const you = body( 'mine', road.lanes[ Math.floor( road.lanes.length / 2 ) ], 0, 16, { l: rig.l, wide: rig.wide, m: rig.m, hp: rig.hp, spin: 0 } );
	const state = { on: true, over: null, cash: 0, bags: 0, hp: rig.hp, nitro: rig.tank, burning: false, combo: 0, comboFor: 0, best: 0, time: 0, air: 0, flat: 0, slick: 0, held: 0, wrecks: 0, close: 0, fell: [], rattled: 0, gas: 0, slip: 0, nearest: 999, wrong: 0, soft: false, top: 0, jumpIn: 0, blastIn: 0, shot: 0, hits: 0, punch: 0, armIn: 0, arm: null, ...Object.fromEntries( Object.keys( ARMS ).map( k => [ k, ARMS[ k ][ rig[ k ] ?? 0 ] ] ) ) };
	const tough = job.tough ?? 1;
	// The crew, each at their own side: level, what they shoot with, seconds to the next shot, where they're looking.
	const crew = [ [ 'dot', - 1 ], [ 'mack', 1 ] ].filter( ( [ id ] ) => rig[ id ] ).map( ( [ id, side ] ) => ( { id, side, level: rig[ id ], gun: GUNS[ rig[ id ] ], in: 1, look: UP - side * 1.2, kick: 0, out: false } ) ), aboard = id => crew.some( c => c.id === id && ! c.out ), guns = crew.filter( c => c.gun ).length, armed = guns + Object.keys( ARMS ).filter( k => rig[ k ] ).length * 0.6;
	let cars = [], cops = [], logs = [], bits = [], puffs = [], floats = [], marks = [], flying = [], shots = [], rings = [], dropped = [], rockets = [], time = 0, shake = 0, copIn = 7, rivalIn = 16, dropIn = 24, dripped = 0;
	const things = [], goodies = [], purse = Math.max( 50, Math.round( ( job.plain ?? job.pay ) * 0.007 / 10 ) * 10 );	// what a bag on the road holds

	// --- what's waiting on the way ---

	function layOut() {

		const list = Object.entries( job.things ).flatMap( ( [ kind, n ] ) => Array( n ).fill( kind ) );
		for ( let i = list.length - 1; i > 0; i -- ) { const k = Math.floor( luck() * ( i + 1 ) ); [ list[ i ], list[ k ] ] = [ list[ k ], list[ i ] ]; }
		// (A roadblock isn't the first thing anyone meets.)
		if ( list[ 0 ] === 'block' ) { const k = list.findIndex( t => t !== 'block' ); if ( k > 0 ) [ list[ 0 ], list[ k ] ] = [ list[ k ], list[ 0 ] ]; }
		const gap = ( job.long - 620 ) / list.length;
		list.forEach( ( kind, i ) => {

			const y = 330 + gap * ( i + rand( 0.1, 0.6 ) ), n = road.lanes.length, t = { kind, y, lane: Math.floor( luck() * n ), parts: [] };
			const part = ( sprite, off, dy, hold, more = {} ) => t.parts.push( { sprite, off, y: y + dy, a: 0, r: 1, hold, ...more } );
			if ( kind === 'block' ) {

				// One lane left open, and the hard shoulder shut. (Off-road is a way round, if a slow one.)
				road.lanes.forEach( ( off, k ) => { if ( k === t.lane ) { part( 'cone', off - 1.75, - 7, 0 ); part( 'cone', off + 1.75, - 7, 0 ); } else t.parts.push( { car: body( job.heat > 3 && k % 2 ? 'swat0' : 'cop0', off, y + rand( - 0.8, 0.8 ), 0, { a: k % 2 ? 0.12 : Math.PI - 0.1, cop: true, still: true, hp: 60, m: 2.2 } ) } ); } );
				part( 'board', S * ( road.mine + 1.2 ), - 1.5, 5, { a: 0, r: 1.5 } );

			} else if ( kind === 'spikes' ) { t.wide = n > 2 ? 2 : 1; t.lane = Math.min( t.lane, n - t.wide ); }
			else if ( kind === 'works' ) {

				t.lane = luck() < 0.7 ? n - 1 : 0; t.long = rand( 26, 44 );
				const off = road.lanes[ t.lane ], in_ = t.lane ? - S : S;
				for ( let k = 0; k < 6; k ++ ) part( 'cone', off - in_ * 1.7 + in_ * k * 0.68, - 26 + k * 4.4, 0 );
				for ( let d = 0; d < t.long; d += 5 ) part( 'cone', off + in_ * 1.7, d, 0 );
				part( 'board', off, 1, 6, { r: 1.7 } ); part( 'digger', off, t.long * 0.55, 30, { r: 1.5, a: UP + rand( - 0.5, 0.5 ), hard: true } );

			}
			things.push( t );

		} );
		// Cash along the way, in lines worth steering for; now and then a wrench, or a can of nitro.
		for ( let y = 150, i = 0; y < job.long - 60; y += rand( 85, 150 ), i ++ ) {

			const wrong = road.coming.length && ! job.split && luck() < 0.3, off = pick( wrong ? road.coming : road.lanes ), kind = i % 6 === 4 ? 'wrench' : i % 6 === 2 ? 'can' : 'bag';
			const shut = things.some( t => t.kind !== 'oil' && t.kind !== 'ramp' && y > t.y - 40 && y < t.y + 60 );
			if ( shut ) continue;
			for ( let k = 0; k < ( kind === 'bag' ? wrong ? 3 : 2 : 1 ); k ++ ) goodies.push( { kind, off, y: y + k * 9, a: luck() * 9 } );

		}
		for ( const t of things ) if ( t.kind === 'ramp' ) for ( let k = 0; k < 3; k ++ ) goodies.push( { kind: 'bag', off: road.lanes[ t.lane ], y: t.y + 24 + k * 9, a: k, high: true } );
		// The shoulder isn't a lane: somebody's broken down on it every so often, and some of them are waiting for you.
		if ( job.stalls ) for ( let y = 170 + rand( 0, 60 ); y < job.long - 80; y += job.stalls * rand( 0.6, 1.3 ) ) for ( const s of ! job.split && luck() < 0.5 ? [ S, - S ] : [ S ] ) {

			if ( things.some( t => ( t.kind === 'block' || t.kind === 'works' ) && y > t.y - 34 && y < t.y + ( t.long ?? 0 ) + 20 ) ) continue;
			const mine = s === S, trap = mine && job.police?.includes( 'trap' ) && luck() < 0.35, off = s * ( ( mine ? road.mine : road.theirs ) + 1.3 ), kind = trap ? 'cop0' : luck() < 0.14 ? pick( BIG.slice( 0, 3 ) ) : pick( CARS );
			const t = { kind: 'stall', trap, y, lane: 0, parts: [ { car: body( kind, off, y, 0, { still: true, stalled: true, cop: trap, hp: 60, m: 1.6, a: UP - s * rand( 0, 0.12 ), l: ( SIZE[ kind ] ?? [ 4.5 ] )[ 0 ] } ) } ] };
			if ( ! trap ) for ( const d of [ 9, 15 ] ) t.parts.push( { sprite: 'cone', off: off - s * 0.5, y: y - d - ( SIZE[ kind ]?.[ 0 ] ?? 4.5 ) / 2, a: 0, r: 1, hold: 0 } );
			things.push( t );

		}
		things.sort( ( a, b ) => a.y - b.y );

	}
	layOut();

	// --- what's seen: bits, smoke, the figures that float up ---

	const cap = ( list, n ) => { if ( list.length > n ) list.splice( 0, list.length - n ); };
	const crumbs = ( x, y, n, [ r, g, b ], fast = 9 ) => { for ( let i = 0; i < n; i ++ ) { const a = Math.random() * TAU, v = ( 0.3 + Math.random() * 0.7 ) * fast; bits.push( { x, y, z: 0.5, vx: Math.cos( a ) * v + you.vx * 0.45, vy: Math.sin( a ) * v + you.vy * 0.45, vz: 3 + Math.random() * 6, a, w: Math.random() * 18 - 9, r, g, b, s: 0.5 + Math.random() * 0.7, age: 0 } ); } cap( bits, 400 ); };
	const puff = ( x, y, s, c = [ 0.98, 0.93, 0.82 ], alpha = 0.7, long = 0.7, rise = 1.4, vy = 0 ) => { puffs.push( { x, y, s, c, alpha, long, rise, vy, a: Math.random() * TAU, age: 0 } ); cap( puffs, 280 ); };
	const jolt = n => { shake = Math.max( shake, n ); };
	const boom = c => { for ( let i = 0; i < 18; i ++ ) { const a = Math.random() * TAU, d = Math.random() * 2.8; puff( c.x + Math.cos( a ) * d, c.y + Math.sin( a ) * d, 0.8 + Math.random() * 1.2, i % 3 ? [ 1, 0.55 + Math.random() * 0.3, 0.2 ] : [ 0.25, 0.2, 0.32 ], 0.95, 0.5 + Math.random() * 0.7, 2.2, c.vy * 0.4 ); } crumbs( c.x, c.y, 16, [ 0.35, 0.3, 0.42 ], 16 ); sound.bang( 1.5 ); jolt( 1.3 ); };
	function float( x, y, text, word = '', big = false ) { for ( const f of floats ) if ( f.age < 0.5 ) f.lift = ( f.lift ?? 0 ) + ( word ? 46 : 28 ); floats.push( { x, y, text, word, age: 0, big } ); cap( floats, 9 ); }

	// --- nerve, which fills the nitro, and what a knock costs ---

	const many = () => 1 + Math.min( 4, Math.floor( state.combo / 3 ) );
	// (n: what it's worth, more in a run of them; nitro: what it puts in the tank.)
	function pay( n, x, y, word, nitro = 0, big = false ) { state.combo ++; state.comboFor = 3.2; state.best = Math.max( state.best, many() ); fuel( nitro * ( 0.85 + many() * 0.15 ) ); const got = Math.max( 10, Math.round( n * many() / 10 ) * 10 ); state.cash += got; float( x, y, `$${ got.toLocaleString( 'en-US' ) }`, word, big ); }
	const fuel = n => { state.nitro = Math.min( rig.tank, state.nitro + n ); };
	function hurt( n ) {

		if ( n <= 0 || ! state.on ) return;
		state.combo = 0;
		const was = state.hp / rig.hp;
		state.hp -= n;
		if ( n >= 3 ) { float( you.x, you.y + 3, `-${ Math.round( n ) }` ); floats[ floats.length - 1 ].bad = true; }
		for ( const at of FALLS ) if ( was > at && state.hp / rig.hp <= at && state.hp > 0 ) fall();
		if ( state.hp > 0 ) return;
		state.hp = 0; boom( you ); finish( 'WRECKED' );

	}
	const toss = ( sprite, x, y, vx, vy ) => { flying.push( { sprite, x, y, z: 1, a: 1, w: rand( - 9, 9 ), vx, vy, vz: rand( 5, 9 ), age: 0 } ); cap( flying, 60 ); };
	// Hurt this badly, one of the crew goes out of their window: the one with more to lose first. They're
	// waiting at home for the next job, but they're no more use on this one.
	function fall() {

		const c = crew.filter( c => ! c.out ).sort( ( a, b ) => b.level - a.level )[ 0 ];
		if ( ! c ) return;
		const p = seat( c );
		c.out = true; state.fell.push( c.id ); toss( `${ c.id }${ Math.min( 3, c.level ) }`, p.x, p.y, c.side * 11, you.vy * 0.6 ); say( `${ c.id.toUpperCase() } FELL OUT` ); sound.boing();

	}
	// Worn away, not knocked: no figure, but it counts.
	function wear( n ) { if ( ! state.on ) return; const was = state.hp / rig.hp; state.hp -= n; for ( const at of FALLS ) if ( was > at && state.hp / rig.hp <= at && state.hp > 0 ) fall(); if ( state.hp <= 0 ) { state.hp = 0; boom( you ); finish( 'WRECKED' ); } }
	function finish( how ) { if ( state.over ) return; state.over = how; state.on = false; state.burning = false; if ( how === 'MADE IT' ) sound.till(); else sound.over(); }
	function wreck( c, mine ) { if ( c.dead ) return; c.dead = true; c.loose = true; c.gone = 0; boom( c ); if ( ! mine || ! state.on ) return; state.wrecks ++; if ( ! c.cop ) { float( c.x, c.y, 'KNOCKED OUT' ); return; } reward( c, c.rival ? 'HIJACKERS OUT' : 'POLICE CAR OUT' ); if ( c.rival ) { rivalIn = Math.max( rivalIn, 7 ); } else if ( c.cop ) { copIn = Math.max( copIn, respawn() ); } }
	function reward( c, word ) { pay( purse * 1.5, c.x, c.y, word, 0.6, true ); }
	// (Word gets round about a car with guns in it: they come quicker, and one more of them.)
	// (The first few jobs, they've not got the hang of it: fewer from up the road or on your bumper, longer between goes.)
	const green = Math.exp( - ( job.n ?? 9 ) / 4 );
	const respawn = () => 5 * green + Math.max( 1.6, 7.5 - job.heat * 0.9 - ( tough - 1 ) * 0.8 ) * ( 1 - armed * 0.13 );

	// --- your car ---

	function drive( dt, { steer, gas, nitro } ) {

		const v = you.vy, soft = state.soft = ! state.air && road.soft( you.off );
		state.burning = nitro && state.nitro > 0 && state.on && ( state.burning || state.nitro > 0.15 );
		const flat = state.flat > 0 ? 0.8 : 1, top = ( soft ? rig.top * 0.58 : rig.top * flat ) + ( state.burning ? soft ? 8 : 17 : 0 ), want = gas > 0 || state.burning ? top : gas < 0 ? 0 : top * 0.74;
		if ( ! state.air ) {

			if ( gas < 0 && ! state.burning ) you.vy = Math.max( 0, v - ( job.wet ? 22 : 30 ) * dt );
			else if ( v < want ) you.vy = Math.min( want, v + ( rig.push + ( state.burning ? 24 : 0 ) ) * clamp( 1.25 - v / want, 0.12, 1 ) * dt );
			else you.vy = v + ( want - v ) * Math.min( 1, ( soft ? 2.2 : 0.9 ) * dt );

		}
		if ( state.burning ) { state.nitro = Math.max( 0, state.nitro - dt ); if ( Math.random() < dt * 60 ) puff( you.x + Math.random() - 0.5, you.y - you.l / 2, 0.5, [ 1, 0.7, 0.25 ], 0.95, 0.25, 1.2, you.vy * 0.5 ); }
		// Sideways: the tyres take you over at so many metres a second, quicker the better they bite.
		const bite = rig.bite * ( state.air ? 0.12 : state.slick > 0 ? 0.16 : ( job.wet ? Math.min( 0.96, 0.62 + rig.tyres * 0.055 ) : 1 ) * flat * ( soft ? 0.7 : 1 ) );
		const side = steer * rig.side * clamp( you.vy / 13, 0, 1 ) * ( state.burning ? 0.85 : 1 ) * ( state.air ? 0.7 : 1 );
		const slide = side - you.vo;
		you.vo += slide * Math.min( 1, bite * dt );
		state.slip = ! state.air && you.vy > 12 && Math.abs( slide ) > 9 ? Math.abs( slide ) * 0.6 : 0;
		if ( gas < 0 && you.vy > 16 && ! state.air ) state.slip = Math.max( state.slip, 5 );
		if ( state.slick > 0 ) state.slip = 5;
		you.y += you.vy * dt; you.off += you.vo * dt;
		you.w *= Math.exp( - 5 * dt ); you.spin = ( you.spin + you.w * dt ) * Math.exp( - 4.5 * dt );
		if ( state.slick > 0 ) you.spin += Math.sin( time * 9 ) * 1.6 * dt;
		// The edges: a fence, or a wall. Along it you scrape; into it you hit.
		const r = you.wide / 2;
		for ( const [ edge, dir ] of [ [ road.left + r, 1 ], [ road.right - r, - 1 ] ] ) if ( ( you.off - edge ) * dir < 0 ) { const hard = - you.vo * dir; you.off = edge; if ( hard > 0 ) you.vo = - you.vo * 0.35; if ( ! state.air && hard > 1.5 ) { hurt( ( hard - 1.5 ) * 0.55 * rig.soak ); sound.bang( hard / 14 ); jolt( hard / 16 ); crumbs( you.x - dir * r, you.y, 7, [ 1, 0.85, 0.5 ] ); you.vy *= 0.93; } }
		// The shoulder's no lane either: the rumble strip, or the dirt past it, shakes the car to bits.
		if ( ! state.air && you.vy > 9 && road.rough( you.off ) ) { if ( ( state.rattled += dt ) > RATTLE.after ) { jolt( 0.22 ); wear( rig.hp * ( soft ? RATTLE.soft : RATTLE.rough ) * dt ); if ( ! state.warned ) { state.warned = true; say( 'RUMBLE STRIP' ); } } } else state.rattled = Math.max( 0, state.rattled - dt * 2 );
		place( you );
		you.a = Math.atan2( Math.max( 8, you.vy ), you.vx * 0.9 ) + you.spin;
		if ( ( state.slip || state.flat > 0 ) && ! state.air ) { for ( const o of [ - 0.75, 0.75 ] ) { marks.push( { x: you.x + o, y: you.y - 1.4, a: Math.atan2( you.vy, you.vx ), l: you.vy * dt + 0.3 } ); if ( Math.random() < dt * 22 ) puff( you.x + o, you.y - 1.6, 0.45, [ 1, 0.97, 0.9 ], 0.5, 0.5, 2.2 ); } cap( marks, 420 ); }
		if ( soft && you.vy > 8 && Math.random() < dt * 45 ) puff( you.x + Math.random() * 1.6 - 0.8, you.y - 2, 0.7, job.land === 'snow' ? [ 1, 1, 1 ] : [ 0.86, 0.72, 0.5 ], 0.7, 0.7, 2 );
		if ( job.wet && ! soft && ! state.air && you.vy > 15 && Math.random() < dt * 26 ) puff( you.x + Math.random() * 1.4 - 0.7, you.y - 2.4, 0.5, [ 0.86, 0.94, 0.98 ], 0.42, 0.5, 2.4 );

	}

	// --- the crew, and what's bolted on ---

	function helpers( dt, input ) {

		for ( const k of [ 'jumpIn', 'blastIn', 'armIn' ] ) state[ k ] = Math.max( 0, state[ k ] - dt );
		if ( input.jump && rig.springs && ! state.jumpIn && ! state.air && you.vy > 8 ) { const s = SPRINGS[ rig.springs ]; state.jumpIn = s.again; state.air = state.flew = s.air; state.slick = 0; you.spin = 0; you.w = 0; sound.boing(); for ( const o of [ - 1, 1 ] ) for ( const e of [ - 1.6, 1.6 ] ) puff( you.x + o, you.y + e, 0.6, undefined, 0.8, 0.45, 2, you.vy * 0.4 ); }
		if ( input.blast && rig.blast && ! state.blastIn ) shove( BLAST[ rig.blast ] );
		state.arm = pickArm();
		const arm = input.fire === true ? state.arm : input.fire;
		if ( arm && state[ arm ] > 0 && ! state.armIn && ! state.air ) fire( arm );
		if ( aboard( 'mack' ) && state.hp < rig.hp * 0.5 ) state.hp += dt * 0.4;
		for ( const c of crew ) {

			c.kick = Math.max( 0, c.kick - dt * 6 );
			if ( ! c.gun || c.out ) continue;
			// (Whoever's after you on their own side, and either of them has a go at what's straight behind or ahead.)
			let at = null, near = 30;
			for ( const o of cops ) { const dx = o.off - you.off, d = Math.hypot( dx, o.y - you.y ); if ( ! o.dead && dx * c.side > - 1.6 && Math.abs( dx ) < 15 && d < near ) { near = d; at = o; } }
			const from = seat( c ), to = at ? Math.atan2( at.y - from.y, at.x - from.x ) : you.a - c.side * 1.2;
			c.look += wrap( to - c.look ) * Math.min( 1, 12 * dt );
			c.in -= dt;
			// (Not stood still: nobody gets rich parked on the hard shoulder.)
			if ( ! at || c.in > 0 || state.air || you.vy < 12 ) continue;
			c.in = c.gun.every * rand( 0.85, 1.15 ); c.kick = 1; state.shot ++;
			const hit = luck() < c.gun.sure, m = { x: from.x + Math.cos( c.look ) * 1.1, y: from.y + Math.sin( c.look ) * 1.1 }, end = { x: at.x + ( hit ? rand( - 0.5, 0.5 ) : rand( 1.4, 2.4 ) * ( luck() < 0.5 ? 1 : - 1 ) ), y: at.y + rand( - 1, 1 ) + ( hit ? 0 : 4 ) };
			shots.push( { ...m, dx: end.x - m.x, dy: end.y - m.y, vy: you.vy, age: 0 } ); sound.shot();
			if ( ! hit ) continue;
			at.hp -= c.gun.hit; crumbs( end.x, end.y, 3, [ 1, 0.88, 0.45 ], 7 );
			if ( at.hp <= 0 ) wreck( at, true );

		}

	}
	// --- what you fire yourself ---

	const parkedNear = far => things.filter( t => PARKED( t ) && t.y > you.y && t.y < you.y + far ).flatMap( t => t.parts.filter( p => p.car ).map( p => p.car ) );
	// Who a rocket would go for: the nearest of the police ahead, and more or less in front.
	const ahead = () => [ ...cops, ...parkedNear( 85 ) ].filter( c => c.cop && ! c.dead && c.y > you.y + 7 && c.y < you.y + 85 && Math.abs( c.off - you.off ) < 3.4 && ! rockets.some( r => r.to === c ) ).sort( ( a, b ) => a.y - b.y )[ 0 ];
	// The one button: whichever of them there's somebody for just now, or none, so none are wasted.
	function pickArm() {

		if ( state.rocket && ahead() ) return 'rocket';
		if ( state.slam && beside().length ) return 'slam';
		const behind = ( state.mines || state.oil ) && cops.some( c => ! c.dead && ! c.loose && c.y < you.y - 6 && c.y > you.y - 22 && Math.abs( c.off - you.off ) < 2.6 );
		return ! behind ? null : state.mines ? 'mines' : 'oil';

	}
	const beside = () => cops.filter( c => ! c.dead && ! c.loose && Math.abs( c.y - you.y ) < 5.5 && Math.abs( c.off - you.off ) < 6.6 );
	function fire( arm ) {

		state[ arm ] --; state.armIn = 0.4;
		const y = you.y - you.l / 2 - 1.6;
		if ( arm === 'rocket' ) { rockets.push( { off: you.off, y: you.y + you.l / 2 + 1, vy: you.vy + 46, to: ahead(), age: 0 } ); sound.rocket(); jolt( 0.3 ); }
		else if ( arm === 'slam' ) {

			// Out of both doors at once, and whoever's there goes the way they were leaning.
			state.punch = 0.28; sound.bang( 1 ); jolt( 0.5 );
			for ( const c of [ ...beside(), ...cars.filter( c => Math.abs( c.y - you.y ) < 5 && Math.abs( c.off - you.off ) < 5 && c.l < 10 ) ] ) { const side = Math.sign( c.off - you.off ) || 1; c.loose = true; c.gone = 0; c.hitAt = time; c.ramming = 0; c.vo = side * 15; c.w = side * rand( - 5, - 2 ); if ( c.cop ) c.hp -= 70; place( c ); crumbs( c.x - side, c.y, 9, [ 1, 0.88, 0.45 ] ); if ( c.hp <= 0 ) wreck( c, true ); }

		} else if ( arm === 'oil' ) { dropped.push( { kind: 'oil', off: you.off, y, a: luck() * TAU, hit: new Set() } ); sound.drip(); }
		else { for ( const o of [ - 3, 0, 3 ] ) if ( ! road.soft( you.off + o ) ) dropped.push( { kind: 'bomb', off: you.off + o, y: y - Math.abs( o ) * 0.4, a: 0, hit: new Set() } ); sound.drip(); }

	}
	// What's been dropped and who drives over it, and what's in the air.
	function arms( dt ) {

		state.punch = Math.max( 0, state.punch - dt );
		for ( const d of dropped ) for ( const c of cops ) {

			if ( c.dead || d.gone || d.hit.has( c ) || Math.abs( c.y - d.y ) > 1.4 + c.l / 2 || Math.abs( c.off - d.off ) > ( d.kind === 'oil' ? 2.9 : 0.9 + c.wide / 2 ) ) continue;
			d.hit.add( c );
			const way = luck() < 0.5 ? - 1 : 1;
			c.loose = true; c.hitAt = time; c.ramming = 0;
			if ( d.kind === 'oil' ) { c.gone = - 0.9; c.w = way * rand( 4, 7 ); c.vo = way * rand( 5, 9 ); c.hp -= 16; if ( c.hp > 0 ) pay( purse * 0.5, c.x, c.y, 'SPUN OUT', 0.2 ); }
			else { d.gone = true; c.gone = - 0.4; c.w = way * 5; c.vo = way * 6; c.vy *= 0.6; c.hp -= 125; if ( c.hp > 0 ) boom( { ...c, vy: c.vy } ); }
			place( c );
			if ( c.hp <= 0 ) wreck( c, true );

		}
		dropped = dropped.filter( d => ! d.gone && d.y > you.y - 120 );
		for ( const r of rockets ) {

			r.age += dt; r.y += r.vy * dt;
			if ( r.to && ! r.to.dead ) r.off += clamp( r.to.off - r.off, - 16 * dt, 16 * dt );
			if ( Math.random() < dt * 90 ) puff( road.xAt( r.y ) + r.off, r.y - 1.2, 0.4, [ 1, 0.75, 0.35 ], 0.9, 0.35, 1.8, you.vy * 0.4 );
			const parked = parkedNear( 130 ), c = [ ...all(), ...parked ].find( c => ! c.dead && Math.abs( c.y - r.y ) < c.l / 2 + 1.2 && Math.abs( c.off - r.off ) < c.wide / 2 + 0.6 );
			if ( ! c ) continue;
			r.gone = true;
			if ( parked.includes( c ) ) { freed( c ); boom( c ); if ( c.cop ) reward( c, 'POLICE CAR OUT' ); } else { c.hp -= 170; c.loose = true; c.gone = 0; c.vy = Math.max( c.vy, 0 ) + 6; c.w = rand( - 5, 5 ); place( c ); if ( c.hp <= 0 ) wreck( c, true ); else boom( c ); }
			// (A roadblock's more than one car: the bang takes its neighbour too.)
			for ( const o of parked ) if ( o !== c && ! o.dead && Math.abs( o.y - c.y ) < 3 && Math.abs( o.off - c.off ) < 4 ) { freed( o ); boom( o ); if ( o.cop ) reward( o, 'AND ANOTHER' ); }

		}
		rockets = rockets.filter( r => ! r.gone && r.age < 2.2 );

	}
	const seat = c => { const ca = Math.cos( you.a ), sa = Math.sin( you.a ), o = c.side * ( you.wide / 2 - ( c.gun ? 0.02 : 0.22 ) ), f = rig.seat; return { x: you.x + ca * f + sa * o, y: you.y + sa * f - ca * o }; };
	// Everything near is pushed off you, a roadblock's cars and all. The big lorries only rock.
	function shove( { reach, again } ) {

		state.blastIn = again; rings.push( { reach, age: 0 } ); sound.whoomp(); jolt( 0.8 );
		const parked = things.filter( t => PARKED( t ) && Math.abs( t.y - you.y ) < reach + 4 ).flatMap( t => t.parts.filter( p => p.car ).map( p => p.car ) );
		for ( const c of [ ...all(), ...parked ] ) {

			const dx = c.off - you.off, dy = c.y - you.y, d = Math.hypot( dx, dy );
			if ( c.dead || d > reach + c.l / 4 || c.l >= 10 ) continue;
			const hard = 1 - d / ( reach + 3 ), side = Math.abs( dx ) < 0.6 ? ( luck() < 0.5 ? - 1 : 1 ) : Math.sign( dx );
			if ( parked.includes( c ) ) { freed( c ); boom( c ); }
			c.loose = true; c.gone = 0; c.hitAt = time; c.vo = side * ( 8 + 11 * hard ); c.vy = you.vy + ( dy > 0 ? 9 : - 13 ) * ( 0.4 + hard ); c.w = side * rand( - 4, - 1.5 ); c.hp -= 20 + 24 * hard; place( c );
			if ( c.hp <= 0 ) wreck( c, true );

		}
		for ( const t of things ) for ( const p of t.parts ) if ( ! p.car && ! p.gone && ! p.hard && Math.hypot( p.off - you.off, p.y - you.y ) < reach ) { p.gone = true; flying.push( { ...p, x: road.xAt( p.y ) + p.off, z: 0.6, w: rand( - 12, 12 ), vx: ( p.off - you.off ) * 2.5, vy: you.vy + rand( 2, 9 ), vz: rand( 5, 10 ), age: 0 } ); }
		for ( const l of logs ) if ( Math.abs( l.y - you.y ) < reach ) l.vo += Math.sign( l.off - you.off || 1 ) * 14;

	}

	// --- the traffic ---

	const all = () => [ ...cars, ...cops ];
	const shutLane = ( off, y, far = 70 ) => things.find( t => { if ( t.kind === 'oil' || t.kind === 'spikes' || t.kind === 'stall' || t.y - y > far || t.y + ( t.long ?? 0 ) + 4 < y ) return false; return t.kind === 'block' ? off * S > 0 : Math.abs( road.lanes[ t.lane ] - off ) < 2; } );

	function traffic( dt ) {

		const from = you.y - 75, to = you.y + 235;
		for ( const [ lanes, way ] of [ [ road.lanes, 1 ], [ road.coming, - 1 ] ] ) {

			if ( ! lanes.length ) continue;
			// (Quiet at the start, busier as it goes on.)
			const busy = job.traffic * ( 0.62 + 0.38 * Math.min( 1, you.y / job.long * 1.6 ) ) * ( way < 0 ? 0.62 : 1 ), want = lanes.length * busy * 3.1;
			let here = cars.filter( c => c.way === way ).length;
			for ( let tries = 0; here < want && tries < 3; tries ++ ) {

				const first = state.time < 0.1, slow = way > 0 && you.vy < 17 && ! first, big = luck() < job.trucks, lane = Math.floor( luck() * lanes.length ), pace = way > 0 ? rand( 17, 24 ) + ( lanes.length - 1 - lane ) * 1.8 : rand( 14, 20 );
				const y = first ? you.y + rand( 38, 230 ) : slow ? from + 8 : to - rand( 0, 25 ), off = lanes[ lane ];
				if ( y > job.long + 120 || cars.some( c => c.way === way && Math.abs( c.off - off ) < 2 && Math.abs( c.y - y ) < ( big ? 30 : 21 ) ) || way > 0 && shutLane( off, y, 100 ) ) continue;
				// (Never a wall of them, side by side.)
				if ( cars.filter( c => c.way === way && Math.abs( c.y - y ) < 13 ).length >= lanes.length - 1 && lanes.length > 1 ) continue;
				const kind = big ? pick( job.land === 'city' ? BIG : BIG.slice( 0, 4 ) ) : pick( CARS );
				cars.push( body( kind, off, y, way * ( big ? pace - 3 : pace ), { way, lane, pace: big ? pace - 3 : pace, think: rand( 1, 5 ), blink: 0 } ) ); here ++;

			}

		}

		for ( const c of cars ) {

			if ( c.loose ) { loosen( c, dt ); continue; }
			const lanes = c.way > 0 ? road.lanes : road.coming, seen = Math.abs( c.y - you.y ) < 85;
			let room = 40;
			for ( const o of [ ...all(), ...( state.air ? [] : [ you ] ) ] ) { if ( o === c || Math.abs( o.off - c.off ) > 2.1 ) continue; const d = ( o.y - c.y ) * c.way - ( o.l + c.l ) / 2; if ( d > - 2 && d < room && ( o !== you || c.way > 0 ) ) room = d; }
			let want = room < 3 ? 0 : Math.min( c.pace, room * 1.5 );
			const shut = c.way > 0 && shutLane( c.off, c.y );
			if ( shut ) {

				if ( ! seen ) { c.lost = true; continue; }
				if ( shut.kind === 'block' ) { c.pull = true; want = Math.min( want, 9 ); } else if ( ! c.blink ) c.think = 0;
				want = Math.min( want, Math.max( 0, ( shut.y - c.y - 32 ) * 0.5 + 6 ) );

			}
			// Over a lane, now and then, or when it has to: the blinker goes first.
			if ( c.pull ) { c.goal = S * ( road.mine + 1 ); if ( Math.abs( c.goal - c.off ) < 0.4 ) want = 0; } else if ( ( c.think -= dt ) < 0 && lanes.length > 1 ) {

				c.think = shut ? 0.4 : rand( 2.5, 9 );
				const to = c.lane + ( c.lane === 0 ? 1 : c.lane === lanes.length - 1 ? - 1 : luck() < 0.5 ? 1 : - 1 ), off = lanes[ to ];
				if ( ! all().some( o => o !== c && Math.abs( o.off - off ) < 2.2 && Math.abs( o.y - c.y ) < 11 + ( o.l + c.l ) / 2 ) && ! ( Math.abs( you.off - off ) < 2.4 && Math.abs( you.y - c.y ) < 9 ) && ! ( c.way > 0 && shutLane( off, c.y ) ) ) { c.lane = to; c.blink = shut ? 0.35 : 0.9; c.goal = off; c.turn = Math.sign( off - c.off ); }

			}
			if ( c.blink > 0 ) c.blink = Math.max( 0, c.blink - dt );
			if ( c.goal !== undefined && ! c.blink ) { const d = c.goal - c.off; c.vo = clamp( d * 2.2, - 3.6, 3.6 ); if ( Math.abs( d ) < 0.06 ) { c.goal = undefined; c.turn = 0; } } else c.vo = 0;
			c.vy += clamp( c.way * want - c.vy, - ( c.way > 0 ? 17 : 8 ) * dt, ( c.way > 0 ? 6 : 17 ) * dt );
			c.y += c.vy * dt; c.off += c.vo * dt; place( c );
			c.a = Math.atan2( c.vy || c.way, c.vx ); if ( Math.abs( c.vy ) < 1 ) c.a = c.way * UP;
			// The log lorry's straps: they go when you're right behind it.
			if ( c.kind === 'logger' && ! c.shed && c.way > 0 && job.heat > 1 && c.y - you.y > 20 && c.y - you.y < 44 && Math.abs( c.off - you.off ) < 4.5 ) { c.shed = true; if ( luck() < 0.65 ) for ( let k = 0; k < 2; k ++ ) logs.push( { off: c.off + rand( - 0.9, 0.9 ), y: c.y - 8 - k * 5, vy: c.vy * 0.82, vo: rand( - 1.4, 1.4 ), a: rand( - 0.4, 0.4 ), w: rand( - 1.5, 1.5 ), z: 1.4 } ); if ( state.on && c.shed ) say( 'MIND THE LORRY' ); }
			passed( c );

		}
		// (What you've gone past is out of sight and out of the way: the police have a clear road behind you.)
		cars = cars.filter( c => ! c.lost && ! ( c.way > 0 && you.vy > 24 && c.y < you.y - 24 && ! c.loose ) && c.y > from - 25 && c.y < to + 40 && ! ( c.dead && c.gone > 9 ) );

	}

	// Knocked loose: it slides and spins till it stops.
	function loosen( c, dt ) { const k = Math.exp( - ( c.dead ? 1.5 : 1 ) * dt ); c.vx *= k; c.vy *= k; c.w *= Math.exp( - 1.6 * dt ); c.x += c.vx * dt; c.y += c.vy * dt; c.a = wrap( c.a + c.w * dt ); unplace( c ); if ( c.off < road.left + 1 ) { c.off = road.left + 1; c.vo = Math.abs( c.vo ) * 0.4; } else if ( c.off > road.right - 1 ) { c.off = road.right - 1; c.vo = - Math.abs( c.vo ) * 0.4; } place( c ); c.gone = ( c.gone ?? 0 ) + dt; if ( c.dead && Math.random() < dt * 8 ) puff( c.x, c.y, 0.8, [ 0.3, 0.26, 0.38 ], 0.6, 1.4, 1.8 ); }

	// Went by with a coat of paint to spare: that's what fills the nitro.
	function passed( c ) {

		const ahead = c.y > you.y, was = c.ahead; c.ahead = ahead;
		if ( was === undefined || was === ahead || c.told || ! state.on || state.air || Math.abs( you.vy - c.vy ) < 6 || time - ( c.hitAt ?? - 9 ) < 1 ) return;
		const room = Math.abs( c.off - you.off ) - ( c.wide + you.wide ) / 2;
		if ( room > 1.15 ) return;
		c.told = true; state.close ++; pay( purse * ( c.way < 0 ? 0.35 : 0.16 ), ( c.x + you.x ) / 2, you.y, c.way < 0 ? 'HEAD-ON' : 'CLOSE', c.way < 0 ? 0.55 : 0.32 ); sound.pop( state.combo );

	}

	// --- the police ---

	function police( dt ) {

		hijack( dt ); fromAbove( dt );
		const far = you.y / job.long, want = Math.min( 5 + armed / 2 + ( tough - 1 ), Math.round( 0.45 + job.heat * ( 0.42 + 0.5 * far ) + armed * 0.5 ) ), alive = cops.filter( c => ! c.dead && ! c.rival && ! c.head ).length;
		// A speed trap wakes up as you go by.
		for ( const t of things ) if ( t.trap && t.y < you.y - 4 && t.parts.length && state.on ) { const c = t.parts[ 0 ].car; t.parts = []; t.trap = false; if ( you.y - t.y > 30 ) continue; Object.assign( c, { still: false, stalled: false, m: 1, vy: Math.max( 14, you.vy * 0.7 ), flank: S, mood: rand( 1.5, 2.5 ), ramming: 0, hp: SOUND * ( 0.6 + 0.4 * tough ) } ); cops.push( c ); say( 'SPEED TRAP' ); state.met = true; sound.star(); }
		if ( state.on && you.y < job.long - 120 && ( copIn -= dt ) < 0 && alive < want ) {

			copIn = respawn();
			const type = luck() < 0.62 ? pick( ( job.police ?? [] ).filter( p => p !== 'trap' ) ) : null;
			if ( type ) special( type ); else {

			const swat = job.heat > 3 && luck() < 0.35, off = pick( road.lanes );
			// (Not all of them come from behind: some are waiting up the road, and drop back onto you.)
			const front = luck() < 0.4 * ( 1 - green ) && you.y < job.long - 320 && ! things.some( t => t.kind === 'block' && Math.abs( t.y - you.y - 100 ) < 60 );
			cops.push( body( swat ? 'swat0' : 'cop0', off, front ? you.y + 100 : you.y - 32, front ? Math.max( 18, you.vy * 0.7 ) : Math.max( 24, you.vy + 10 ), { cop: true, swat, tail: luck() < 0.4 * ( 1 - green ), hp: ( swat ? 140 : SOUND ) * ( 0.6 + 0.4 * tough ), flank: luck() < 0.5 ? 1 : - 1, mood: rand( 1.5, 3 ), ramming: 0 } ) );

			}
			if ( ! state.met ) { state.met = true; say( 'POLICE' ); sound.star(); }

		}
		let nearest = 999;
		for ( const c of cops ) {

			if ( c.dead ) { loosen( c, dt ); continue; }
			if ( c.loose ) { loosen( c, dt ); if ( c.gone > 0.75 ) { c.loose = false; c.gone = 0; } continue; }
			// (Dropped right out of the picture, one's back at the bottom of it: they don't give up.)
			if ( you.y - c.y > 48 && state.on && ! c.head ) { c.y = you.y - 34; c.vy = Math.max( c.vy, you.vy + 6 ); }
			const dy = you.y - c.y, dx = you.off - c.off, d = Math.hypot( dx, dy );
			if ( c.head ) { headOn( c, dt, dy ); continue; }
			if ( ! c.rival ) nearest = Math.min( nearest, d );
			// Alongside, then over into you. It gets its breath back between goes.
			c.mood -= dt;
			if ( c.ramming > 0 ) c.ramming -= dt; else if ( c.shoots ) shootBack( c, dt, dx, dy ); else if ( c.mood < 0 && ! c.sly && ( c.tail ? dy > 0 && dy < 13 && Math.abs( dx ) < 2 : Math.abs( dy ) < 5.5 && Math.abs( dx ) < 6 ) && state.on ) { c.ramming = c.tail ? 0.9 : 0.65; c.mood = rand( 2.8, 4.6 ) - job.heat * 0.35 + 3 * green; if ( luck() < 0.4 ) c.flank *= - 1; }
			const wide = c.rival || c.gun ? 5.2 : c.bike ? 2.9 : 3.4, beside = clamp( you.off + c.flank * wide, road.left + 1.2, road.right - 1.2 );
			let to = c.ramming > 0 || c.tail && dy > 5 && dy < 30 ? you.off : Math.abs( dy ) < 22 ? Math.abs( beside - you.off ) < 2 ? you.off - c.flank * wide : beside : c.off;
			// The unmarked one goes past, gets in your lane, and stops.
			if ( c.sly && dy < - 7 ) { to = you.off; if ( ( c.brake = ( c.brake ?? 1.2 ) - dt ) < - 0.85 ) c.brake = rand( 1.5, 2.8 ); }
			const stamping = c.sly && c.brake < 0 && dy < - 5;
			// Round what's in front, if it sees it in time.
			const look = 10 + c.vy * 0.42;
			let slow = false;
			for ( const o of [ ...cars, ...cops ] ) { if ( o === c ) continue; const f = o.y - c.y; if ( f > 0 && f < look && Math.abs( o.off - c.off ) < ( c.bike ? 1.6 : 2.3 ) && o.vy < c.vy - 1 ) { const s = Math.sign( c.off - o.off || c.flank ); to = clamp( o.off + s * ( c.bike ? 1.9 : 3.4 ), road.left + 1.2, road.right - 1.2 ); slow = f < 7; } }
			for ( const t of things ) if ( t.kind === 'block' && t.y > c.y && t.y - c.y < 60 ) to = road.lanes[ t.lane ]; else if ( t.kind === 'works' && t.y - 25 < c.y + 25 && t.y + t.long > c.y && Math.abs( road.lanes[ t.lane ] - to ) < 2.6 ) to = road.lanes[ t.lane ? t.lane - 1 : 1 ];
			// (It keeps up with anything, a shade faster than you are.)
			const top = clamp( you.vy + ( c.tail && c.ramming > 0 && dy > 0 ? 9 : c.tail && dy > 0 && dy < 9 ? - 1.5 : dy > 4 ? Math.min( 17, 2 + dy * 0.7 ) : dy < - 25 ? - 13 : c.sly && dy > - 15 ? 12 : dy < - 1 ? c.sly ? stamping ? - you.vy * 0.6 : 0 : - 5 : 0.5 ), state.on && you.vy > 6 ? 8 : 0, Math.max( 47 + job.heat * 2.6, rig.top + 4 + Math.max( 1, job.heat ), you.vy + 5 ) - ( c.swat ? 2 : 0 ) );
			c.vy += clamp( ( slow ? Math.min( top, Math.max( 24, you.vy * 0.8 ) ) : top ) - c.vy, - ( stamping ? 34 : 26 ) * dt, 23 * dt );
			c.vo += clamp( clamp( ( to - c.off ) * 2.6, - 9, 9 ) * Math.min( 1, c.vy / 12 ) + ( c.ramming > 0 ? Math.sign( dx ) * 3 : 0 ) - c.vo, - 38 * dt, 38 * dt );
			c.y += c.vy * dt; c.off += c.vo * dt;
			if ( c.off < road.left + 1 || c.off > road.right - 1 ) { c.off = clamp( c.off, road.left + 1, road.right - 1 ); if ( Math.abs( c.vo ) > 7 ) { c.hp -= 12; crumbs( c.x, c.y, 6, [ 1, 0.85, 0.4 ] ); if ( c.hp <= 0 ) wreck( c, d < 40 ); } c.vo *= - 0.3; }
			place( c ); c.a = Math.atan2( Math.max( 6, c.vy ), c.vx );

		}
		cops = cops.filter( c => c.y > you.y - 130 && c.y < you.y + ( c.head ? 260 : 170 ) && ! ( c.dead && c.gone > 9 ) );
		state.nearest = nearest;
		if ( state.on && nearest < 8 && you.vy < 5 ) state.held += dt / 1.7; else state.held = Math.max( 0, state.held - dt );
		if ( state.held >= 1 ) finish( 'BUSTED' );

	}

	// The ones who don't go by the book (jobs.js POLICE).
	function special( type ) {

		const strong = 0.6 + 0.4 * tough, from = { cop: true, flank: luck() < 0.5 ? 1 : - 1, mood: rand( 1.2, 2.4 ), ramming: 0 }, fast = Math.max( 26, you.vy + 9 ), word = { bike: 'MOTORBIKE COP', gun: 'THAT ONE\'S GOT A GUN', sly: 'UNMARKED CAR', head: 'WRONG WAY PATROL' }[ type ];
		if ( type === 'head' ) {

			// (In a lane, from far enough off to see it coming; it picks yours, then can't change its mind.)
			const y = you.y + 210;
			if ( y > job.long - 40 || things.some( t => t.kind === 'block' && Math.abs( t.y - y ) < 120 ) ) return;
			const lane = road.lanes.reduce( ( a, off ) => Math.abs( off - you.off ) < Math.abs( a - you.off ) ? off : a );
			cops.push( body( 'cop0', lane, y, - 21, { ...from, head: true, hp: SOUND * strong } ) );

		} else if ( type === 'bike' ) cops.push( body( 'bike0', S * ( road.mine + 0.9 ), you.y - 32, fast, { ...from, bike: true, shoots: { hurt: 2.4, every: [ 1, 1.9 ] }, hp: 40 * strong } ) );
		else if ( type === 'gun' ) cops.push( body( 'gun0', pick( road.lanes ), you.y - 32, fast, { ...from, gun: true, shoots: { hurt: 4.2, every: [ 1.3, 2.2 ] }, hp: SOUND * strong } ) );
		else cops.push( body( 'sly0', pick( road.lanes ), you.y - 32, fast, { ...from, sly: true, hp: SOUND * strong } ) );
		if ( ! told.has( type ) || type === 'head' ) { told.add( type ); say( word ); if ( state.met ) sound.star(); }

	}
	const told = new Set();
	function headOn( c, dt, dy ) {

		c.vy += clamp( - 23 - c.vy, - 20 * dt, 20 * dt );
		c.vo = - dy > 78 ? clamp( ( you.off - c.off ) * 1.2, - 4, 4 ) : c.vo * Math.exp( - 5 * dt );
		c.y += c.vy * dt; c.off = clamp( c.off + c.vo * dt, road.left + 1.2, road.right - 1.2 );
		place( c ); c.a = Math.atan2( c.vy, c.vx );
		c.way = - 1; passed( c );

	}
	// The hijackers: somebody else who wants the haul. They sit further out than the police and shoot.
	function hijack( dt ) {

		if ( ! job.rivals || ! state.on || you.y > job.long - 200 || ( rivalIn -= dt ) > 0 || cops.filter( c => c.rival && ! c.dead ).length >= job.rivals ) return;
		rivalIn = Math.max( 6, 17 - job.n * 0.2 );
		cops.push( body( 'rival0', pick( road.lanes ), you.y - 48, Math.max( 24, you.vy + 9 ), { cop: true, rival: true, shoots: { hurt: 3.2, every: [ 0.8, 1.5 ] }, hp: 70 * tough, flank: luck() < 0.5 ? 1 : - 1, mood: 1.5, ramming: 0 } ) );
		if ( ! state.robbed ) { state.robbed = true; say( 'HIJACKERS' ); sound.star(); }

	}
	function shootBack( c, dt, dx, dy ) {

		if ( c.mood > 0 || ! state.on || state.air || Math.hypot( dx, dy ) > 17 ) return;
		c.mood = rand( ...c.shoots.every ); c.lit = time;
		const hit = luck() < 0.6, x = c.x + Math.sign( dx ) * 1.1, to = { x: you.x + ( hit ? 0 : rand( - 3, 3 ) ), y: you.y + ( hit ? rand( - 1.4, 1.4 ) : rand( 3, 6 ) ) };
		shots.push( { x, y: c.y, dx: to.x - x, dy: to.y - c.y, vy: you.vy, age: 0, theirs: true } ); sound.shot();
		if ( hit ) { hurt( c.shoots.hurt * ( 0.5 + 0.5 * rig.soak ) ); crumbs( to.x, to.y, 4, [ 1, 0.6, 0.4 ], 7 ); }

	}
	// On the biggest jobs the helicopter does more than watch: spikes, down in front of you.
	function fromAbove( dt ) {

		if ( ( job.n ?? 0 ) < 18 || ! state.met || ! state.on || you.y > job.long - 260 || ( dropIn -= dt ) > 0 ) return;
		dropIn = Math.max( 9, 24 - job.n * 0.25 );
		const y = you.y + 88, lane = road.lanes.reduce( ( a, off, k ) => Math.abs( off - you.off ) < Math.abs( road.lanes[ a ] - you.off ) ? k : a, 0 );
		if ( things.some( t => Math.abs( t.y - y ) < 60 ) ) { dropIn = 2; return; }
		things.push( { kind: 'spikes', y, lane, wide: 1, parts: [], told: true } ); say( 'SPIKES FROM ABOVE' );

	}

	// --- knocks ---

	function knocks() {

		const list = all(), still = things.filter( t => PARKED( t ) && Math.abs( t.y - you.y ) < 90 ).flatMap( t => t.parts.filter( p => p.car ).map( p => p.car ) );
		if ( ! state.air ) for ( const c of [ ...list, ...still ] ) {

			if ( Math.abs( c.y - you.y ) > 12 ) continue;
			const hit = bump( you, c );
			if ( ! hit ) continue;
			unplace( you ); unplace( c ); you.vy = Math.max( 0, you.vy ); you.w = clamp( you.w, - 2.2, 2.2 );
			if ( hit.hard < 1.5 ) continue;
			const again = time - ( c.hitAt ?? - 9 ) < 0.3; c.hitAt = time;
			sound.bang( Math.min( 1.3, hit.hard / 15 ) ); jolt( Math.min( 1.4, hit.hard / 18 ) );
			crumbs( hit.x, hit.y, Math.min( 16, 3 + hit.hard * 0.7 ), [ 1, 0.88, 0.45 ] );
			puffs.push( { x: hit.x, y: hit.y, vy: you.vy, s: Math.min( 1.7, 0.5 + hit.hard / 18 ), star: true, c: [ 1, 1, 1 ], alpha: 1, long: 0.16, rise: 0.8, a: Math.random() * TAU, age: 0 } );
			// (The same knock takes the same off both cars; a ram bar's what tips it.)
			if ( ! again ) { const knock = dent( hit.hard ) * tough; c.hp -= knock * ( 1 + rig.ram * 0.2 ); if ( ! c.dead ) hurt( knock * rig.soak ); }
			c.still = false;
			if ( c.l < 10 ) { c.loose = true; c.gone = 0; }
			if ( still.includes( c ) ) freed( c );
			if ( c.hp <= 0 ) wreck( c, true );

		}
		for ( let i = 0; i < list.length; i ++ ) for ( let j = i + 1; j < list.length; j ++ ) {

			const a = list[ i ], b = list[ j ];
			if ( Math.abs( a.y - b.y ) > 13 || a.lane === b.lane && ! a.loose && ! b.loose && ! a.cop && ! b.cop ) continue;
			const hit = bump( a, b );
			if ( ! hit ) continue;
			unplace( a ); unplace( b );
			if ( hit.hard < 4 ) continue;
			const seen = Math.abs( hit.y - you.y ) < 70;
			if ( seen ) { sound.bang( Math.min( 0.8, hit.hard / 25 ) ); crumbs( hit.x, hit.y, 6, [ 1, 0.88, 0.45 ] ); }
			for ( const c of [ a, b ] ) { c.hp -= dent( hit.hard ); c.hitAt = time; if ( c.l < 10 ) { c.loose = true; c.gone = 0; } if ( c.hp <= 0 ) wreck( c, seen && c.cop ); }

		}

	}
	// A roadblock's car, knocked out of its place, is a wreck like any other.
	function freed( c ) { for ( const t of things ) t.parts = t.parts.filter( p => p.car !== c ); c.dead = true; c.loose = true; c.gone = 0; cops.push( c ); }

	// --- what's on the road ---

	function meet( dt ) {

		for ( const t of things ) {

			if ( Math.abs( t.y - you.y ) > 90 ) continue;
			const off = road.lanes[ t.lane ];
			if ( ! t.told && t.y - you.y < 85 && t.y > you.y && state.on ) { t.told = true; const word = { block: 'ROADBLOCK AHEAD', spikes: 'SPIKES AHEAD', works: 'ROADWORKS' }[ t.kind ]; if ( word ) say( word ); }
			for ( const p of t.parts ) if ( p.car ) place( p.car );
			if ( state.air ) continue;
			const near = Math.abs( t.y - you.y );
			if ( t.kind === 'spikes' && ! t.done && near < you.l / 2 + 0.4 && you.off > Math.min( off, road.lanes[ t.lane + t.wide - 1 ] ) - 1.9 - you.wide / 3 && you.off < Math.max( off, road.lanes[ t.lane + t.wide - 1 ] ) + 1.9 + you.wide / 3 ) { t.done = true; state.flat = 5.5 - rig.tyres * 0.5; hurt( 7 ); say( 'TYRES GONE' ); sound.bang( 0.8 ); }
			if ( t.kind === 'oil' && near < 2.6 && Math.abs( off - you.off ) < 2.3 ) state.slick = Math.max( state.slick, 1.1 - rig.tyres * 0.1 );
			if ( t.kind === 'ramp' && ! t.done && Math.abs( t.y - 0 - you.y ) < 2.5 && Math.abs( off - you.off ) < 1.9 ) { t.done = true; if ( you.vy > 18 ) { state.air = state.flew = clamp( you.vy / 34, 0.7, 1.7 ); state.flat = 0; you.spin = 0; you.w = 0; sound.star(); pay( purse * 0.5, you.x, you.y, 'AIRBORNE', 0.3, true ); } }
			for ( const p of t.parts ) {

				if ( p.car || p.gone || Math.abs( p.y - you.y ) > you.l / 2 + p.r * 0.5 || Math.abs( p.off - you.off ) > you.wide / 2 + ( p.sprite === 'cone' ? 0.3 : p.r ) ) continue;
				if ( p.hard ) { if ( you.vy > 4 ) { hurt( clamp( you.vy * 0.95 * rig.soak, 5, 45 ) ); boom( you ); } you.vy *= 0.2; you.off += you.off < p.off ? - 1.4 : 1.4; you.y -= 1.5; p.gone = true; flying.push( { ...p, x: road.xAt( p.y ) + p.off, z: 0.6, w: 2, vx: 0, vy: 12, vz: 8, age: 0 } ); continue; }
				p.gone = true; hurt( p.hold * rig.soak ); you.vy *= p.hold ? 0.85 : 0.985; sound.bang( p.hold ? 0.7 : 0.25 ); jolt( p.hold ? 0.5 : 0.15 );
				flying.push( { ...p, x: road.xAt( p.y ) + p.off, z: 0.6, w: rand( - 12, 12 ), vx: ( p.off - you.off ) * 4, vy: you.vy * rand( 0.9, 1.3 ), vz: rand( 5, 10 ), age: 0 } );

			}

		}

		for ( const g of goodies ) {

			if ( g.gone || Math.abs( g.y - you.y ) > you.l / 2 + 1.3 || Math.abs( g.off - you.off ) > you.wide / 2 + 1.25 + ( aboard( 'dot' ) ? 1 : 0 ) || g.high && ! state.air || ! state.on ) continue;
			g.gone = true;
			if ( g.kind === 'bag' ) { state.bags ++; pay( purse, you.x, g.y, '', 0, true ); sound.pop( state.combo ); crumbs( you.x, g.y, 9, [ 0.45, 0.8, 0.4 ], 8 ); } else if ( g.kind === 'wrench' ) { state.hp = Math.min( rig.hp, state.hp + 25 ); float( you.x, g.y, 'MENDED' ); sound.till(); } else { fuel( 1.2 ); float( you.x, g.y, 'NITRO' ); sound.till(); }

		}

		for ( const l of logs ) {

			l.vy *= Math.exp( - 0.55 * dt ); l.y += l.vy * dt; l.off += l.vo * dt; l.vo *= Math.exp( - 0.9 * dt ); l.a += l.w * dt; l.w *= Math.exp( - dt ); l.z = Math.max( 0.3, l.z - 3 * dt );
			if ( ! l.gone && ! state.air && Math.abs( l.y - you.y ) < you.l / 2 + 1 && Math.abs( l.off - you.off ) < you.wide / 2 + 1.7 ) { l.gone = true; hurt( 9 * rig.soak ); you.vy *= 0.82; sound.bang( 0.9 ); jolt( 0.7 ); flying.push( { sprite: 'log', x: road.xAt( l.y ) + l.off, y: l.y, z: 0.8, a: l.a, w: rand( - 9, 9 ), vx: rand( - 6, 6 ), vy: you.vy, vz: 8, age: 0 } ); }

		}
		logs = logs.filter( l => ! l.gone && l.y > you.y - 70 );

	}

	function land() {

		// Down on whatever's there. Worse for it than for you.
		jolt( 0.6 ); sound.bang( 0.5 ); for ( let i = 0; i < 8; i ++ ) puff( you.x + rand( - 1.5, 1.5 ), you.y + rand( - 2, 2 ), 0.7, undefined, 0.6, 0.6, 2 );
		for ( const c of all() ) if ( ! c.dead && c.l < 10 && Math.abs( c.y - you.y ) < 4.6 && Math.abs( c.off - you.off ) < 2 ) { c.vy = you.vy * 0.4; wreck( c, true ); you.vy *= 0.85; }

	}

	function step( dt, input ) {

		time += dt;
		const was = you.y;
		if ( state.on ) {

			state.time += dt; state.gas = input.gas < 0 ? 0 : input.nitro ? 1 : 0.4 + input.gas * 0.6;
			drive( dt, input ); helpers( dt, input );
			state.top = Math.max( state.top, you.vy );
			for ( const k of [ 'flat', 'slick' ] ) state[ k ] = Math.max( 0, state[ k ] - dt );
			if ( state.air > 0 && ( state.air -= dt ) <= 0 ) { state.air = 0; land(); }
			if ( ( state.comboFor -= dt ) <= 0 ) state.combo = 0;
			if ( road.wrongWay( you.off ) && you.vy > 22 && ! state.air ) { if ( ( state.wrong += dt ) > 1 ) { state.wrong -= 1; pay( purse * 0.22, you.x, you.y, 'WRONG WAY', 0.15 ); } } else state.wrong = 0;
			if ( state.hp < rig.hp * 0.42 && Math.random() < dt * 26 ) puff( you.x, you.y + 1.6, 0.7, state.hp < rig.hp * 0.2 ? [ 0.25, 0.2, 0.3 ] : [ 0.75, 0.72, 0.72 ], 0.7, 0.9, 2, you.vy * 0.3 );
			if ( was < job.long && you.y >= job.long ) finish( 'MADE IT' );

		} else { state.gas = state.slip = 0; you.vy *= Math.exp( - ( state.over === 'MADE IT' ? 0.7 : 1.7 ) * dt ); you.vo *= Math.exp( - 3 * dt ); you.y += you.vy * dt; you.off = clamp( you.off + you.vo * dt, road.left + 1, road.right - 1 ); place( you ); if ( state.over === 'WRECKED' && Math.random() < dt * 14 ) puff( you.x, you.y, 1, [ 0.28, 0.22, 0.34 ], 0.8, 1.4, 2 ); }

		traffic( dt ); police( dt ); knocks(); meet( dt ); arms( dt );
		for ( const list of [ flying, bits ] ) for ( const f of list ) { f.age += dt; f.vz -= 26 * dt; f.z += f.vz * dt; if ( f.z < 0.2 ) { f.z = 0.2; f.vz = Math.abs( f.vz ) > 3 ? - f.vz * 0.35 : 0; f.vx *= 0.6; f.vy *= 0.6; f.w *= 0.5; } f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.w * dt; }
		flying = flying.filter( f => f.age < 4 ); bits = bits.filter( f => f.age < 1.5 );
		for ( const p of puffs ) { p.age += dt; p.y += p.vy * dt; }
		puffs = puffs.filter( p => p.age < p.long );
		for ( const f of floats ) f.age += dt;
		for ( const r of rings ) r.age += dt;
		rings = rings.filter( r => r.age < 0.45 );
		for ( const s of shots ) { s.age += dt; s.y += s.vy * dt; }
		shots = shots.filter( s => s.age < 0.09 );
		floats = floats.filter( f => f.age < 1.15 );
		shake *= Math.exp( - 7 * dt );

	}

	// --- the picture ---

	const shadeOf = ( x, y, a, w, l, d = 0.42, alpha = 0.38 ) => under.put( 'shade', x + d, y - d, 0.19, a, w / 2, 0.14, 0.11, 0.24, alpha, l / 4.6 );
	function draw( { playing = true, lamps = [] } = {} ) {

		under.begin(); over.begin(); lights.begin();
		const flash = Math.floor( time * 7 ) % 2, seen = y => y > you.y - 75 && y < you.y + 125;
		marks.forEach( ( m, i ) => { if ( seen( m.y ) ) under.put( 'white', m.x, m.y, 0.17, m.a, 0.5, 0.14, 0.11, 0.24, 0.34 * Math.min( 1, i / 80 ), m.l / 0.6 ); } );
		for ( const t of things ) {

			if ( ! seen( t.y ) && ! seen( t.y + ( t.long ?? 0 ) ) ) continue;
			const off = road.lanes[ t.lane ], x = road.xAt( t.y ) + off;
			if ( t.kind === 'oil' ) under.put( 'oil', x, t.y, 0.18, 0.4, 0.95 );
			else if ( t.kind === 'ramp' ) { under.put( 'shade', x + 0.7, t.y - 0.3, 0.19, UP, 1.75, 0.14, 0.11, 0.24, 0.38, 1.5 ); under.put( 'ramp', x, t.y, 0.3 ); }
			else if ( t.kind === 'spikes' ) for ( let k = 0; k < t.wide; k ++ ) under.put( 'spikes', road.xAt( t.y ) + road.lanes[ t.lane + k ], t.y, 0.2, UP );
			for ( const p of t.parts ) if ( ! p.gone && ! p.car ) { const px = road.xAt( p.y ) + p.off; under.put( 'round', px + 0.3, p.y - 0.3, 0.18, 0, Math.min( 1.4, p.r * 0.7 ) * ( p.sprite === 'cone' ? 0.6 : 1 ), 0.14, 0.11, 0.24, 0.3 ); under.put( p.sprite, px, p.y, 0.45, p.a || UP, p.sprite === 'cone' ? 1.35 : 1 ); if ( p.sprite === 'board' && flash ) lights.put( 'glow', px, p.y, 0.7, 0, 0.8, 1, 0.6, 0.1, 0.5 ); }

		}
		for ( const d of dropped ) { const x = road.xAt( d.y ) + d.off; if ( d.kind === 'oil' ) under.put( 'oil', x, d.y, 0.18, d.a, 1.35 ); else { shadeOf( x, d.y, UP, 1, 1, 0.2 ); under.put( 'bomb', x, d.y, 0.3 ); if ( flash ) lights.put( 'glow', x, d.y, 0.8, 0, 0.9, 1, 0.15, 0.1, 0.8 ); } }
		for ( const r of rockets ) { const x = road.xAt( r.y ) + r.off; shadeOf( x, r.y, UP, 0.7, 2, 1 ); over.put( 'rocket', x, r.y, 2, UP + Math.atan( - road.slopeAt( r.y ) ) ); lights.put( 'glow', x, r.y - 1.3, 2, 0, 1.4, 1, 0.6, 0.2, 0.8 ); }
		for ( const g of goodies ) if ( ! g.gone && seen( g.y ) ) { const x = road.xAt( g.y ) + g.off, p = 1 + Math.sin( time * 5 + g.a ) * 0.09, z = g.high ? 3 : 0.5; under.put( 'round', x, g.y, 0.2, 0, 1.35 * p, 1, 0.88, 0.3, g.high ? 0.2 : 0.42 ); under.put( g.kind, x, g.y, z, UP + Math.sin( time * 3 + g.a ) * 0.14, ( g.kind === 'bag' ? 1.35 : 1.1 ) * p ); if ( night ) lights.put( 'glow', x, g.y, 1, 0, 1.3, 1, 0.85, 0.3, 0.35 * night ); }
		for ( const l of logs ) { const x = road.xAt( l.y ) + l.off; shadeOf( x, l.y, UP + l.a, 0.6, 5, 0.25 + l.z * 0.3, 0.3 ); under.put( 'log', x, l.y, 0.4 + l.z, UP + l.a, 1.1 ); }
		const parked = things.filter( t => PARKED( t ) && seen( t.y ) ).flatMap( t => t.parts.filter( p => p.car ).map( p => p.car ) );
		for ( const list of [ cars, parked, cops ] ) for ( const c of list ) {

			if ( ! seen( c.y ) ) continue;
			shadeOf( c.x, c.y, c.a, c.wide, c.l );
			const t = 1 - clamp( 1 - c.hp / SOUND, 0, 0.3 ), ca = Math.cos( c.a ), sa = Math.sin( c.a );
			if ( c.dead ) { under.put( 'wreck', c.x, c.y, 0.5, c.a, c.wide / 1.96, 1, 1, 1, 1, c.l / 4.5 ); continue; }
			under.put( c.cop ? c.kind.slice( 0, - 1 ) + ( c.stalled ? 0 : flash ) : c.kind, c.x, c.y, 0.5, c.a, 1, t, t, t );
			if ( c.turn && Math.floor( time * 5 ) % 2 ) for ( const e of [ 1, - 1 ] ) { const side = c.turn * c.way; under.put( 'round', c.x + ca * c.l * 0.45 * e + sa * c.wide * 0.5 * side, c.y + sa * c.l * 0.45 * e - ca * c.wide * 0.5 * side, 0.9, 0, 0.32, 1, 0.65, 0.1, 1 ); }
			if ( night && ! c.loose && ! c.stalled ) lights.put( 'beam', c.x + ca * ( c.l / 2 + 6.6 ), c.y + sa * ( c.l / 2 + 6.6 ), 0.6, c.a, 1, 1, 1, 1, 0.32 * night );
			if ( c.shoots && time - ( c.lit ?? - 9 ) < 0.07 ) over.put( 'star', c.x + Math.sign( you.x - c.x ) * ( c.bike ? 0.8 : 1.3 ), c.y, 1, time * 40, 0.3 );
			if ( c.sly && c.brake < 0 ) for ( const o of [ - 0.65, 0.65 ] ) lights.put( 'glow', c.x + o, c.y - 2.4, 0.8, 0, 1.1, 1, 0.12, 0.1, 0.9 );
			if ( ! c.dead && c.hp < SOUND * 0.4 && Math.random() < 0.3 ) puff( c.x, c.y + 1.2, 0.6, [ 0.6, 0.57, 0.6 ], 0.6, 0.8, 2, c.vy * 0.6 );
			if ( c.stalled && ! c.cop ) { if ( Math.floor( time * 2.6 ) % 2 ) for ( const e of [ - 1, 1 ] ) under.put( 'round', c.x + e * c.wide * 0.42, c.y - c.l * 0.45, 0.9, 0, 0.36, 1, 0.65, 0.1, 1 ); } else if ( ! c.rival && c.cop && ! c.stalled ) lights.put( 'glow', c.x, c.y, 0.7, 0, 2.6, flash ? 0.2 : 1, 0.25, flash ? 1 : 0.2, 0.28 + night * 0.3 );

		}

		if ( playing ) {

			const up = state.air ? Math.sin( clamp( 1 - state.air / state.flew, 0, 1 ) * Math.PI ) : 0, ca = Math.cos( you.a ), sa = Math.sin( you.a );
			shadeOf( you.x, you.y, you.a, you.wide, you.l, 0.42 + up * 3.4, 0.38 - up * 0.12 );
			if ( state.over === 'WRECKED' ) under.put( 'wreck', you.x, you.y, 0.5, you.a, you.wide / 1.96, 1, 1, 1, 1, you.l / 4.5 );
			else ( up ? over : under ).put( you.kind, you.x, you.y + up * 0.6, 0.55 + up * 4, you.a, 1 + up * 0.3 );
			if ( state.over !== 'WRECKED' ) for ( const c of crew ) if ( ! c.out ) { const p = seat( c ), z = ( up ? over : under ), back = c.kick * 0.18; z.put( `${ c.id }${ Math.min( 3, c.level ) }`, p.x - Math.cos( c.look ) * back, p.y + up * 0.6 - Math.sin( c.look ) * back, 0.62 + up * 4, c.gun ? c.look : you.a, 1 + up * 0.3 ); if ( c.kick > 0.7 ) over.put( 'star', p.x + Math.cos( c.look ) * 1.35, p.y + Math.sin( c.look ) * 1.35, 1, time * 40, 0.3 ); }
			if ( state.punch ) for ( const s of [ - 1, 1 ] ) { const out = Math.sin( state.punch / 0.28 * Math.PI ) * 1.9, m = s * ( you.wide / 2 + out / 2 ); under.put( 'white', you.x + sa * m, you.y - ca * m, 0.6, you.a + UP, 1.5, 0.43, 0.4, 0.52, 1, out / 0.6 ); under.put( 'white', you.x + sa * s * ( you.wide / 2 + out ), you.y - ca * s * ( you.wide / 2 + out ), 0.62, you.a, 0.6, 1, 0.77, 0.16, 1, 2.6 ); }
			if ( state.burning ) for ( const o of [ - 0.45, 0.45 ] ) over.put( 'puff', you.x - ca * ( you.l / 2 + 0.7 ) + sa * o, you.y - sa * ( you.l / 2 + 0.7 ) - ca * o, 0.8 + up * 4, time * 30, 0.55 + Math.random() * 0.35, 1, 0.75, 0.25, 0.95 );
			if ( night && state.over !== 'WRECKED' ) lights.put( 'beam', you.x + ca * ( you.l / 2 + 6.6 ), you.y + sa * ( you.l / 2 + 6.6 ), 0.6, you.a, 1.25, 1, 1, 1, 0.6 * night, 1.25 );
			// The eye in the sky, on the big jobs: it's only watching.
			if ( job.heat > 3 && state.met && state.on ) { const hx = you.x + Math.sin( time * 0.6 ) * 9, hy = you.y - 13 + Math.sin( time * 0.43 ) * 4; over.put( 'shade', hx + 7, hy - 7, 0.6, UP, 1.2, 0.14, 0.11, 0.24, 0.3, 1.8 ); lights.put( 'glow', you.x + Math.sin( time * 1.1 ) * 2, you.y + 3, 0.8, 0, 3.4, 0.9, 0.95, 1, 0.16 + night * 0.16 ); over.put( 'heli', hx, hy, 14, UP + Math.sin( time * 0.6 ) * 0.2, 1.1 ); over.put( 'blades', hx, hy + 0.7, 14.2, time * 27, 1.1, 1, 1, 1, 0.75 ); }

		}
		for ( const s of shots ) for ( const layer of night ? [ over, lights ] : [ over ] ) layer.put( 'white', s.x + s.dx / 2, s.y + s.dy / 2, 1, Math.atan2( s.dy, s.dx ), 0.42, 1, s.theirs ? 0.45 : 0.92, s.theirs ? 0.35 : 0.45, 0.95, Math.hypot( s.dx, s.dy ) / 0.6 );
		for ( const r of rings ) { const k = r.age / 0.45, big = r.reach * ( 0.25 + 0.75 * Math.sqrt( k ) ); for ( const [ s, a ] of [ [ 1, 0.95 ], [ 0.78, 0.45 ] ] ) over.put( 'ring', you.x, you.y, 1.2, 0, big * s, 0.55, 0.9, 0.95, a * ( 1 - k ) ); }
		if ( night ) for ( const [ x, y ] of lamps ) if ( seen( y ) ) lights.put( 'glow', x, y, 1, 0, 2.7, 1, 0.8, 0.45, 0.32 * night );

		for ( const f of flying ) { over.put( 'round', f.x + f.z * 0.4, f.y - f.z * 0.4, 0.2, 0, 0.4, 0.14, 0.11, 0.24, 0.3 ); over.put( f.sprite, f.x, f.y, f.z, f.a || UP, 1 + f.z * 0.05, 1, 1, 1, Math.min( 1, 4 - f.age ) ); }
		for ( const b of bits ) over.put( 'white', b.x, b.y, b.z, b.a, b.s * 0.75, b.r, b.g, b.b, Math.min( 1, ( 1.5 - b.age ) * 3 ) );
		for ( const p of puffs ) { const k = p.age / p.long; over.put( p.star ? 'star' : 'puff', p.x, p.y, 2.2, p.a, p.s * ( 1 + k * p.rise ), ...p.c, p.alpha * ( p.star ? 1 : 1 - k ) ); }
		under.end(); over.end(); lights.end();

	}

	return { step, draw, hurt, you, state, crew, things, goodies, rig, job, road, many, get cars() { return cars; }, get cops() { return cops; }, get logs() { return logs; }, get dropped() { return dropped; }, get rockets() { return rockets; }, get floats() { return floats; }, get shake() { return shake; } };

}
// Steering for a finger, or a robot: over towards a place on the road, easing off as it gets there.
export const steerTo = ( run, off ) => clamp( ( off - run.you.off ) * 0.62 - run.you.vo * 0.045, - 1, 1 );
export { LANE };
