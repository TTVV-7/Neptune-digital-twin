// The little games City Drive shows while a city is built, a different one each load (GAMES below):
// a skyline grows behind them as the city loads. A run ends when you miss; another starts a moment
// later, and when the city's ready the page offers its Enter button while the game carries on. Each
// game has an all-time board (src/drive-app/loading-games.js), which the page sends in to be drawn.
//
// It runs in a worker on an OffscreenCanvas where the browser can, because building a city keeps
// the page's own thread busy for seconds at a time: here the things keep moving smoothly all the
// same. A tap that reaches us late (the page was busy) is judged against where the thing was when
// the finger came down, from a short history, so it still counts; and a countdown stands still while
// the page isn't heard from (its { beat }s stop), as no tap could get through.
//
// The page talks to it with messages: { canvas, width, height, ratio, top, bests, city, mode }, { size },
// { tap: [ x, y ], at }, { progress, label }, { ready }, { boards }, { beat }, { stop }. It answers
// { best, game } when the record is beaten, { run: { game, score, seconds } } as a run gets past the
// best of this page, { alive: { game, score } } at each tap in a run (or that starts one), so the page
// knows someone's playing, { over: { game, score } } when a run ends and { game } when another game's picked.
( function () {

	const inWorker = typeof document === 'undefined';
	const now = () => performance.timeOrigin + performance.now();

	function createGame( canvas, post ) {

		const ctx = canvas.getContext( '2d' );
		let W = 800, H = 600, ratio = 1, notch = 0;
		let streak = 0, played = false, city = 'the city';
		// The games by id, in the order they come round: { name, hint, unit: what's counted }.
		// (The ids and names are loading-games.js's; scripts/test-loading-games.mjs checks they match.)
		const GAMES = {
			keepup: { name: 'Keep it up', hint: 'Tap them to keep them in the air', unit: 'in a row' },
			stack: { name: 'Tower stack', hint: 'Tap to drop each floor on the one below', unit: 'floors' },
			balloons: { name: 'Balloon pop', hint: 'Pop the balloons before they get away', unit: 'in a row' },
			lights: { name: 'Traffic lights', hint: 'Watch the lights, then tap them in the same order', unit: 'lights remembered' },
			targets: { name: 'Quick tap', hint: 'Tap each one before its ring runs out', unit: 'in a row' },
			park: { name: 'Park it', hint: 'Tap when the car is beside the empty space', unit: 'parked' },
			odd: { name: 'Odd one out', hint: 'Tap the car that\'s a different colour', unit: 'in a row' },
		};
		const ORDER = Object.keys( GAMES );
		let mode = 'keepup';
		const FLYING = new Set( [ 'keepup', 'balloons', 'targets' ] );	// (played with `things`)
		const bests = {}, sent = {};
		let boards = {}, begun = 0, over = null, heard = Infinity;
		const BALLOONS = [ '#ff5d5d', '#ffd60a', '#4aa8ff', '#7be08a', '#ff7fb6', '#b48cff' ];
		let progress = 0, shown = 0, label = '', ready = false, readyAt = 0;
		let running = true, last = now(), seed = 7;
		const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
		const things = [], puffs = [], rings = [];
		const KINDS = [ 'ball', 'tyre', 'cone', 'donut', 'hubcap' ];
		const towers = [];
		for ( let i = 0; i < 46; i ++ ) towers.push( { x: i / 46 + ( random() - 0.5 ) * 0.01, w: 0.016 + random() * 0.022, h: 0.12 + random() * random() * 0.5, at: random() * 0.85, shade: random(), lit: random() } );

		const unit = () => Math.min( W, H * 1.25 ) / 800;	// everything's size, from the screen's
		const gravity = () => 1050 * ( H / 700 );
		const floor = () => H - 54 * unit();

		function spawn( kind ) {

			const u = unit();
			const thing = { kind, r: ( kind === 'ball' ? 46 : 40 ) * u, x: W * ( 0.25 + random() * 0.5 ), y: - 60 * u, vx: ( random() - 0.5 ) * 120 * u, vy: 0, spin: ( random() - 0.5 ) * 3, turn: random() * 6, down: 0, trail: [] };
			things.push( thing );
			if ( mode !== 'keepup' ) place( thing );

		}

		// A balloon let go from the road, or a target set somewhere new.
		function place( thing ) {

			const u = unit();
			thing.trail.length = 0; thing.down = 0;
			if ( mode === 'balloons' ) {

				thing.kind = 'balloon'; thing.r = 44 * u; thing.colour = BALLOONS[ Math.floor( random() * BALLOONS.length ) ];
				thing.x = W * ( 0.12 + random() * 0.76 ); thing.y = floor() + thing.r;
				thing.vx = 0; thing.vy = - ( 150 + Math.min( streak, 60 ) * 3 + Math.max( 0, streak - 60 ) + random() * 60 ) * ( H / 700 );
				thing.sway = random() * 6; thing.turn = 0; thing.spin = 0;

			} else {

				thing.kind = KINDS[ 1 + Math.floor( random() * ( KINDS.length - 1 ) ) ]; thing.r = 42 * u;
				thing.x = W * ( 0.12 + random() * 0.76 ); thing.y = H * 0.2 + random() * Math.max( 10, Math.min( floor() - 16, ready ? H - 150 : H ) - thing.r - H * 0.2 );	// (clear of the Enter button)
				thing.vx = thing.vy = 0; thing.turn = ( random() - 0.5 ) * 0.5; thing.spin = 0;
				thing.full = thing.life = Math.max( 0.95, 2.1 - streak * 0.02 ) * Math.max( 0.6, 1 - Math.max( 0, streak - 60 ) * 0.004 ); thing.age = 0;

			}

		}

		// --- runs ---

		// One thing done right: the count goes up (to `score`, or by one), and a record is told.
		function point( score = streak + 1 ) {

			streak = score; played = true;
			const game = mode;
			if ( streak > ( sent[ game ] ?? 0 ) ) { sent[ game ] = streak; post( { run: { game, score: streak, seconds: Math.max( 0.1, ( now() - begun ) / 1000 ) } } ); }
			if ( streak > ( bests[ game ] ?? 0 ) ) { bests[ game ] = streak; record = true; post( { best: streak, game } ); }

		}

		const alive = () => post( { alive: { game: mode, score: streak } } );

		// Missed: the run's over, and the next starts in a moment (a tap brings it sooner).
		let record = false;
		function end() {

			if ( over ) return;
			over = { score: streak, record: record && streak > 1, age: 0, wait: streak >= 3 ? 2.2 : 0.8 };
			post( { over: { game: mode, score: streak } } );

		}

		function begin() {

			over = null; streak = 0; record = false; begun = now();
			things.length = 0;
			if ( FLYING.has( mode ) ) spawn( 'ball' );
			else BOARD[ mode ].begin();

		}

		function pick( next ) {

			if ( over === null && streak > 0 ) post( { over: { game: mode, score: streak } } );
			mode = next; played = false;
			puffs.length = rings.length = 0;
			begin();
			post( { game: mode } );
			alive();

		}

		// Whether the page is too busy to be heard from: a tap now would only reach us later.
		const deaf = () => now() - heard > 450;
		const clamp = ( v, a, b ) => Math.max( a, Math.min( b, v ) );
		const burst = ( x, y, colour, count = 10 ) => { for ( let i = 0; i < count; i ++ ) puffs.push( { x: x + ( random() - 0.5 ) * 40 * unit(), y: y + ( random() - 0.5 ) * 40 * unit(), vx: ( random() - 0.5 ) * 320, vy: ( random() - 0.7 ) * 260, age: 0, colour } ); };
		// Where the middle of the play is, clear of the bar along the top and the Enter button.
		// (A phone on its side has no height to spare: the words go down the left there, clear of a board
		// in the middle.)
		const squat = () => H < 480;
		const above = () => ( squat() ? 92 : 156 ) + notch;
		const below = () => Math.max( above() + 150, floor() - ( squat() ? 24 : 135 ) );
		const middle = () => ( above() + below() ) / 2;
		const space = () => Math.max( 150, Math.min( W - 32, below() - above() ) );

		function carShape( x, y, long, colour, turn = 0 ) {

			// A car from above, facing right.
			const wide = long * 0.46;
			ctx.save(); ctx.translate( x, y ); ctx.rotate( turn );
			ctx.fillStyle = '#15181c';
			for ( const [ a, b ] of [ [ - 0.3, - 0.5 ], [ 0.3, - 0.5 ], [ - 0.3, 0.5 ], [ 0.3, 0.5 ] ] ) ctx.fillRect( a * long - long * 0.09, b * wide - wide * 0.09, long * 0.18, wide * 0.18 );
			ctx.beginPath(); ctx.roundRect( - long / 2, - wide / 2, long, wide, wide * 0.3 ); ctx.fillStyle = colour; ctx.fill();
			ctx.fillStyle = 'rgba(10,16,26,0.82)';
			ctx.beginPath(); ctx.roundRect( - long * 0.27, - wide * 0.39, long * 0.47, wide * 0.78, wide * 0.18 ); ctx.fill();
			ctx.beginPath(); ctx.roundRect( - long * 0.17, - wide * 0.36, long * 0.25, wide * 0.72, wide * 0.12 ); ctx.fillStyle = colour; ctx.fill();
			ctx.fillStyle = '#fff3c4';
			ctx.fillRect( long * 0.45, - wide * 0.4, long * 0.05, wide * 0.18 ); ctx.fillRect( long * 0.45, wide * 0.22, long * 0.05, wide * 0.18 );
			ctx.restore();

		}

		// --- the games that aren't things in the air: { begin, tap( x, y, time, late ), step( dt ), draw() } ---

		const stack = { floors: [], block: null, lift: 0 };
		const lights = { order: [], phase: 'show', at: 0, clock: 0, lit: - 1, glow: 0 };
		const park = { x: 0, dir: 1, speed: 0, trail: [], born: 0, bay: null, parked: null };
		const odd = { cars: [], across: 2, which: 0, life: 1, full: 1, wrong: - 1, born: 0 };

		const BOARD = {

			stack: {
				begin() {

					const w = Math.min( W * 0.42, 250 * unit() + 40 );
					stack.floors = [ { x: W / 2, w, hue: 205 } ];
					stack.lift = 0;
					this.next();

				},
				// (It stands on a block of its own, up clear of the buttons.)
				base: () => squat() ? floor() : below(),
				tall: () => 38 * unit() + 6,
				reach: () => Math.min( W / 2 - 10, 330 * unit() + 40 ),
				next() {

					const under = stack.floors[ stack.floors.length - 1 ], n = stack.floors.length;
					// (From either side in turn, across and back, quicker the higher it is.)
					stack.block = { w: under.w, x: 0, phase: n % 2 ? 0 : Math.PI, rate: 1.7 + Math.min( n, 40 ) * 0.055 + Math.max( 0, n - 40 ) * 0.015, hue: ( 205 + n * 9 ) % 360, trail: [], born: now() };
					this.step( 0 );

				},
				tap( x, y, time, late ) {

					const block = stack.block, under = stack.floors[ stack.floors.length - 1 ];
					// (A second tap from before this floor came is no tap at it.)
					if ( ! block || ( late > 50 && time < block.born ) ) return;
					const at = late > 50 && late < 5000 ? then( block, time )[ 1 ] : block.x;
					let off = at - under.x;
					const top = this.base() - stack.floors.length * this.tall() + stack.lift;
					if ( Math.abs( off ) >= block.w ) {

						puffs.push( ...Array.from( { length: 12 }, () => ( { x: at + ( random() - 0.5 ) * block.w, y: top, vx: ( random() - 0.5 ) * 120, vy: random() * 160, age: 0, colour: `hsl(${ block.hue } 70% 60%)` } ) ) );
						stack.block = null;
						return end();

					}
					// Near enough is dead on: nothing's cut off.
					const neat = Math.abs( off ) < Math.max( 4, 7 * unit() );
					if ( neat ) off = 0;
					const w = block.w - Math.abs( off );
					stack.floors.push( { x: under.x + off / 2, w, hue: block.hue } );
					if ( neat ) rings.push( { x: under.x, y: top, age: 0 } );
					else burst( under.x + off / 2 + Math.sign( off ) * ( w / 2 + Math.abs( off ) / 2 ), top, `hsl(${ block.hue } 70% 60%)`, 6 );
					point();
					this.next();

				},
				step( dt ) {

					const block = stack.block;
					// The tower sinks as it grows, so its top stays in view.
					const want = Math.max( 0, stack.floors.length * this.tall() - ( this.base() - middle() ) );
					stack.lift += ( want - stack.lift ) * Math.min( 1, dt * 6 );
					if ( ! block ) return;
					block.phase += block.rate * dt;
					block.x = W / 2 - Math.cos( block.phase ) * this.reach();
					remember( block );

				},
				draw() {

					const tall = this.tall(), ground = this.base(), first = stack.floors[ 0 ];
					ctx.fillStyle = '#39424d'; ctx.fillRect( first.x - first.w / 2 - 14, ground, first.w + 28, floor() - ground );
					ctx.fillStyle = '#5b6168'; ctx.fillRect( first.x - first.w / 2 - 14, ground, first.w + 28, 4 );
					const slab = ( x, w, y, hue ) => {

						if ( y > ground ) return;
						ctx.fillStyle = `hsl(${ hue } 45% 46%)`; ctx.fillRect( x - w / 2, y, w, tall );
						ctx.fillStyle = `hsl(${ hue } 55% 62%)`; ctx.fillRect( x - w / 2, y, w, 3 );
						ctx.fillStyle = 'rgba(255,232,160,0.85)';
						const step = tall * 0.62, count = Math.floor( ( w - 8 ) / step );
						for ( let i = 0; i < count; i ++ ) ctx.fillRect( x - count * step / 2 + ( i + 0.25 ) * step, y + tall * 0.32, step * 0.5, tall * 0.42 );

					};
					ctx.save(); ctx.beginPath(); ctx.rect( 0, 0, W, ground ); ctx.clip();
					stack.floors.forEach( ( f, i ) => slab( f.x, f.w, ground - ( i + 1 ) * tall + stack.lift, f.hue ) );
					if ( stack.block ) slab( stack.block.x, stack.block.w, ground - ( stack.floors.length + 1 ) * tall + stack.lift, stack.block.hue );
					ctx.restore();

				},
			},

			lights: {
				colours: [ '#ff453a', '#ffd60a', '#30d158', '#4aa8ff' ],
				begin() { lights.order = []; this.more( 0.7 ); },
				more( wait ) { lights.order.push( Math.floor( random() * 4 ) ); lights.phase = 'show'; lights.at = 0; lights.clock = - wait; lights.lit = - 1; },
				lamp( i ) { const r = space() * 0.2; return { x: W / 2 + ( i % 2 ? 1 : - 1 ) * r * 1.2, y: middle() + ( i > 1 ? 1 : - 1 ) * r * 1.2, r }; },
				tap( x, y ) {

					if ( lights.phase !== 'tap' ) return;
					for ( let i = 0; i < 4; i ++ ) {

						const lamp = this.lamp( i );
						if ( Math.hypot( lamp.x - x, lamp.y - y ) > lamp.r * 1.15 ) continue;
						lights.lit = i; lights.glow = 0.28;
						if ( lights.order[ lights.at ] !== i ) { burst( lamp.x, lamp.y, '#ff5d5d' ); lights.phase = 'done'; return end(); }
						lights.at ++;
						if ( lights.at < lights.order.length ) return;
						point( lights.order.length );
						this.more( 0.75 );
						lights.lit = i; lights.glow = 0.28;
						return;

					}

				},
				step( dt ) {

					if ( lights.glow > 0 && ( lights.glow -= dt ) <= 0 ) lights.lit = - 1;
					if ( lights.phase !== 'show' ) return;
					lights.clock += dt;
					// Each lit in turn, a little quicker as the row grows.
					const each = Math.max( 0.3, 0.62 - lights.order.length * 0.02 );
					if ( lights.clock < 0 ) return;
					const i = Math.floor( lights.clock / each );
					if ( i >= lights.order.length ) { lights.phase = 'tap'; lights.at = 0; lights.lit = - 1; return; }
					lights.lit = lights.clock / each - i < 0.72 ? lights.order[ i ] : - 1;

				},
				draw() {

					const a = this.lamp( 0 ), d = this.lamp( 3 ), pad = a.r * 1.3;
					ctx.beginPath(); ctx.roundRect( a.x - pad, a.y - pad, d.x - a.x + pad * 2, d.y - a.y + pad * 2, a.r * 0.5 ); ctx.fillStyle = 'rgba(12,16,22,0.92)'; ctx.fill();
					for ( let i = 0; i < 4; i ++ ) {

						const { x, y, r } = this.lamp( i ), on = lights.lit === i, colour = this.colours[ i ];
						ctx.globalAlpha = on ? 1 : 0.24;
						ctx.beginPath(); ctx.arc( x, y, r, 0, 7 ); ctx.fillStyle = colour; ctx.fill();
						ctx.globalAlpha = 1;
						if ( on ) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc( x, y, r + 3, 0, 7 ); ctx.stroke(); }

					}
					ctx.fillStyle = '#ffffff'; ctx.font = `700 ${ Math.round( a.r * 0.3 + 6 ) }px system-ui, sans-serif`;
					ctx.fillText( over ? '' : lights.phase === 'show' ? 'Watch' : `${ lights.at } / ${ lights.order.length }`, W / 2, middle() );

				},
			},

			park: {
				long: () => Math.min( W * 0.2, 120 * unit() + 20 ),
				begin() { park.x = this.long(); park.dir = 1; this.next(); },
				next() {

					const long = this.long(), n = streak;
					// The space: less room to spare and a quicker car each time.
					const w = long * ( 1.12 + 0.6 * Math.pow( 0.9, n ) );
					let x;
					do x = w / 2 + long * 0.4 + random() * ( W - w - long * 0.8 ); while ( Math.abs( x - park.x ) < W * 0.2 && random() < 0.95 );
					park.bay = { x, w };
					park.speed = ( W * 0.34 + 90 ) * ( 1 + Math.min( n, 30 ) * 0.045 + Math.max( 0, n - 30 ) * 0.01 );
					park.trail = []; park.born = now(); park.parked = null;
					park.colour = [ '#ff5d5d', '#4aa8ff', '#ffd60a', '#7be08a', '#ff7fb6', '#ffffff' ][ n % 6 ];

				},
				tap( x, y, time, late ) {

					if ( park.parked || ( late > 50 && time < park.born ) ) return;
					const at = late > 50 && late < 5000 ? then( park, time )[ 1 ] : park.x;
					const room = ( park.bay.w - this.long() ) / 2;
					const good = Math.abs( at - park.bay.x ) <= room + 2;
					park.x = at; park.parked = { good, age: 0 };
					if ( good ) { point(); rings.push( { x: park.bay.x, y: middle() + this.long() * 0.5, age: 0 } ); }
					else { burst( at, middle() + this.long() * 0.2, '#ff9f1a' ); end(); }

				},
				step( dt ) {

					if ( park.parked ) { park.parked.age += dt; if ( park.parked.good && park.parked.age > 0.55 ) this.next(); return; }
					const edge = this.long() * 0.55;
					park.x += park.dir * park.speed * dt;
					if ( park.x > W - edge ) { park.x = W - edge; park.dir = - 1; }
					if ( park.x < edge ) { park.x = edge; park.dir = 1; }
					remember( park );

				},
				draw() {

					const long = this.long(), wide = long * 0.46, y = middle(), row = y + long * 0.55, { bay } = park;
					ctx.fillStyle = '#2a3038'; ctx.fillRect( 0, y - long * 0.45, W, long * 1.42 );
					ctx.fillStyle = '#8d949c'; ctx.fillRect( 0, y + long * 0.97, W, 6 );
					ctx.fillStyle = 'rgba(255,255,255,0.35)';
					for ( let x = 10; x < W; x += long * 0.6 ) ctx.fillRect( x, y - long * 0.45, long * 0.3, 3 );
					// The parked row, and the space in it.
					ctx.fillStyle = 'rgba(255,214,10,0.16)'; ctx.fillRect( bay.x - bay.w / 2, row - wide * 0.7, bay.w, wide * 1.4 );
					ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3; ctx.strokeRect( bay.x - bay.w / 2, row - wide * 0.7, bay.w, wide * 1.4 );
					const greys = [ '#6c757e', '#59626b', '#7a828a' ];
					for ( let side = - 1; side <= 1; side += 2 ) for ( let k = 0, x = bay.x + side * ( bay.w / 2 + long * 0.56 ); x > - long && x < W + long; x += side * long * 1.14, k ++ ) carShape( x, row, long, greys[ k % 3 ] );
					const into = park.parked?.good ? Math.min( 1, park.parked.age / 0.25 ) : 0;
					carShape( park.x + ( bay.x - park.x ) * into, y + ( row - y ) * into, long, park.colour, park.dir < 0 ? Math.PI : 0 );

				},
			},

			odd: {
				begin() { this.next(); },
				next() {

					odd.across = Math.min( W < 520 ? 5 : 6, 2 + Math.floor( streak / 3 ) );
					odd.which = Math.floor( random() * odd.across * odd.across );
					const hue = Math.floor( random() * 360 ), light = 48 + random() * 10, far = Math.max( 7, 26 - streak * 0.9 ) * ( random() < 0.5 ? - 1 : 1 );
					odd.colour = `hsl(${ hue } 68% ${ light }%)`; odd.other = `hsl(${ hue } 68% ${ light + far }%)`;
					odd.full = odd.life = Math.max( 2.4, 7 - streak * 0.16 ); odd.wrong = - 1; odd.born = now();

				},
				cell( i ) { const size = space() / odd.across, n = odd.across; return { x: W / 2 + ( i % n - ( n - 1 ) / 2 ) * size, y: middle() + ( Math.floor( i / n ) - ( n - 1 ) / 2 ) * size, size }; },
				tap( x, y, time, late ) {

					if ( late > 50 && time < odd.born ) return;
					for ( let i = 0; i < odd.across * odd.across; i ++ ) {

						const cell = this.cell( i );
						if ( Math.abs( cell.x - x ) > cell.size / 2 || Math.abs( cell.y - y ) > cell.size / 2 ) continue;
						if ( i !== odd.which ) { odd.wrong = i; return end(); }
						burst( cell.x, cell.y, odd.other );
						point();
						return this.next();

					}

				},
				step( dt ) { if ( ! deaf() && ( odd.life -= dt ) <= 0 ) end(); },
				draw() {

					const all = space(), share = Math.max( 0, odd.life / odd.full );
					ctx.fillStyle = 'rgba(12,16,22,0.72)'; ctx.beginPath(); ctx.roundRect( W / 2 - all / 2 - 8, middle() - all / 2 - 8, all + 16, all + 16, 16 ); ctx.fill();
					for ( let i = 0; i < odd.across * odd.across; i ++ ) {

						const { x, y, size } = this.cell( i );
						if ( over && ( i === odd.which || i === odd.wrong ) ) { ctx.strokeStyle = i === odd.which ? '#ffd60a' : '#ff5d5d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc( x, y, size * 0.46, 0, 7 ); ctx.stroke(); }
						carShape( x, y, size * 0.74, i === odd.which ? odd.other : odd.colour, - Math.PI / 2 );

					}
					ctx.fillStyle = share > 0.35 ? '#ffd60a' : '#ff5d5d'; ctx.fillRect( W / 2 - all / 2, middle() + all / 2 + 14, all * share, 6 );

				},
			},

		};

		function remember( thing ) {

			const time = now();
			thing.trail.push( [ time, thing.x, thing.y ?? 0 ] );
			while ( thing.trail.length > 2 && time - thing.trail[ 0 ][ 0 ] > 5000 ) thing.trail.shift();

		}

		// The button along the bottom for another game.
		const nextButton = () => ( { x: W - 142 - 12, y: H - 44 - 14, w: 142, h: 44 } );

		// (top: how much of the top is under a phone's notch.)
		function size( width, height, r, top = notch ) {

			W = width; H = height; ratio = r; notch = top;
			canvas.width = Math.round( W * ratio ); canvas.height = Math.round( H * ratio );

		}

		// Where a thing was at a moment gone by.
		function then( thing, at ) {

			const trail = thing.trail;
			for ( let i = trail.length - 1; i >= 0; i -- ) if ( trail[ i ][ 0 ] <= at ) return trail[ i ];
			return trail[ 0 ] ?? [ at, thing.x, thing.y ];

		}

		function tap( x, y, at ) {

			const time = Math.min( now(), at ?? now() );
			const button = nextButton();
			if ( x > button.x && x < button.x + button.w && y > button.y && y < button.y + button.h ) return pick( ORDER[ ( ORDER.indexOf( mode ) + 1 ) % ORDER.length ] );
			if ( over ) { if ( over.age > 0.7 && now() - time < 300 ) { begin(); alive(); } return; }
			alive();
			if ( ! FLYING.has( mode ) ) return BOARD[ mode ].tap( x, y, time, now() - time );
			let hit = null, nearest = Infinity;
			for ( const thing of things ) {

				if ( thing.down ) continue;
				// Where it is now, or where it was when the finger came down (a tap heard late, up to 3 s:
				// past that the clocks don't agree and only now is believed): either counts.
				const late = now() - time;
				const [ , px, py ] = late > 50 && late < 3000 ? then( thing, time ) : [ 0, thing.x, thing.y ];
				const d = Math.min( Math.hypot( px - x, py - y ), Math.hypot( thing.x - x, thing.y - y ) );
				if ( d < thing.r * 1.9 + 18 && d < nearest ) { nearest = d; hit = { thing, px }; }

			}
			if ( ! hit ) { rings.push( { x, y, age: 0, miss: true } ); return; }
			const { thing, px } = hit;
			if ( mode !== 'keepup' ) {

				// Popped, or hit in time: gone in a puff, and another is along in a moment.
				for ( let i = 0; i < 10; i ++ ) puffs.push( { x: thing.x + ( random() - 0.5 ) * thing.r, y: thing.y + ( random() - 0.5 ) * thing.r, vx: ( random() - 0.5 ) * 320, vy: ( random() - 0.7 ) * 260, age: 0, colour: thing.colour } );
				rings.push( { x: thing.x, y: thing.y, age: 0 } );
				thing.down = 0.25 + random() * 0.5;
				point();
				const most = W < 520 ? 3 : mode === 'balloons' ? 5 : 3;
				if ( things.length < most && streak >= things.length * 5 ) spawn( 'ball' );
				return;

			}
			// (Hit again at once: it's still going up from the last.)
			if ( now() - ( thing.hitAt ?? 0 ) < 200 ) return;
			thing.hitAt = now();
			const rise = H * ( 0.42 + random() * 0.14 );
			thing.vy = - Math.sqrt( 2 * gravity() * rise );
			thing.vx = Math.max( - 1, Math.min( 1, ( px - x ) / thing.r ) ) * 260 * unit() + ( random() - 0.5 ) * 60 * unit();
			thing.spin = thing.vx / thing.r * 1.4 + ( random() - 0.5 ) * 2;
			thing.y = Math.min( thing.y, floor() - thing.r - 2 );
			point();
			rings.push( { x: thing.x, y: thing.y, age: 0 } );
			// Another thing joins in as you get going: up to four (three on a small screen).
			const most = W < 520 ? 3 : 4;
			if ( things.length < most && streak >= things.length * 6 ) spawn( KINDS[ things.length % KINDS.length ] );

		}

		function step( dt ) {

			const g = gravity(), ground = floor();
			if ( over ) { over.age += dt; if ( over.age > over.wait ) begin(); }
			else if ( ! FLYING.has( mode ) ) BOARD[ mode ].step( dt );
			if ( ! over ) for ( const thing of things ) {

				if ( over ) break;

				if ( thing.down ) {

					thing.down -= dt;
					if ( thing.down <= 0 && mode !== 'keepup' ) place( thing );
					continue;

				}
				if ( mode === 'balloons' ) {

					// Up it floats, swaying; away over the top ends the run.
					thing.sway += dt * 2;
					thing.x += Math.sin( thing.sway ) * 34 * unit() * dt; thing.y += thing.vy * dt; thing.turn = Math.sin( thing.sway ) * 0.12;
					if ( thing.y < - thing.r * 1.4 ) { thing.down = 0.5; end(); }
					remember( thing );
					continue;

				}
				if ( mode === 'targets' ) {

					if ( ! deaf() ) thing.life -= dt;
					thing.age += dt;
					if ( thing.life <= 0 ) { thing.down = 0.5; rings.push( { x: thing.x, y: thing.y, age: 0, miss: true } ); end(); }
					remember( thing );
					continue;

				}
				thing.vy += g * dt;
				thing.x += thing.vx * dt; thing.y += thing.vy * dt; thing.turn += thing.spin * dt;
				if ( thing.x < thing.r ) { thing.x = thing.r; thing.vx = Math.abs( thing.vx ) * 0.8; }
				if ( thing.x > W - thing.r ) { thing.x = W - thing.r; thing.vx = - Math.abs( thing.vx ) * 0.8; }
				if ( thing.y > ground - thing.r ) {

					// Dropped: a puff of dust, the run's over, and it's back from the top in a moment.
					for ( let i = 0; i < 9; i ++ ) puffs.push( { x: thing.x + ( random() - 0.5 ) * thing.r, y: ground, vx: ( random() - 0.5 ) * 160, vy: - random() * 120, age: 0 } );
					thing.down = 0.7; end();

				}
				remember( thing );

			}
			for ( const puff of puffs ) { puff.age += dt; puff.x += puff.vx * dt; puff.y += puff.vy * dt; puff.vy += 200 * dt; }
			for ( const ring of rings ) ring.age += dt;
			while ( puffs.length && puffs[ 0 ].age > 0.6 ) puffs.shift();
			while ( rings.length && rings[ 0 ].age > 0.4 ) rings.shift();
			shown += ( ( ready ? 1 : progress ) - shown ) * Math.min( 1, dt * 3 );

		}

		function drawThing( thing ) {

			const { r, kind } = thing;
			ctx.save();
			ctx.translate( thing.x, thing.y );
			ctx.rotate( thing.turn );
			if ( kind === 'balloon' ) {

				ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
				ctx.beginPath(); ctx.moveTo( 0, r * 1.15 ); ctx.quadraticCurveTo( r * 0.25, r * 1.7, 0, r * 2.3 ); ctx.stroke();
				ctx.beginPath(); ctx.ellipse( 0, 0, r * 0.86, r * 1.08, 0, 0, 7 ); ctx.fillStyle = thing.colour; ctx.fill();
				ctx.beginPath(); ctx.moveTo( - r * 0.12, r * 1.05 ); ctx.lineTo( r * 0.12, r * 1.05 ); ctx.lineTo( 0, r * 1.22 ); ctx.closePath(); ctx.fill();
				ctx.beginPath(); ctx.ellipse( - r * 0.32, - r * 0.42, r * 0.16, r * 0.3, 0.5, 0, 7 ); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();

			} else if ( kind === 'ball' ) {

				const colours = [ '#ff5d5d', '#ffffff', '#ffd60a', '#ffffff', '#4aa8ff', '#ffffff' ];
				for ( let i = 0; i < 6; i ++ ) { ctx.beginPath(); ctx.moveTo( 0, 0 ); ctx.arc( 0, 0, r, i * Math.PI / 3, ( i + 1 ) * Math.PI / 3 ); ctx.closePath(); ctx.fillStyle = colours[ i ]; ctx.fill(); }
				ctx.beginPath(); ctx.arc( 0, 0, r * 0.16, 0, 7 ); ctx.fillStyle = '#ffffff'; ctx.fill();

			} else if ( kind === 'tyre' ) {

				ctx.beginPath(); ctx.arc( 0, 0, r, 0, 7 ); ctx.fillStyle = '#1b1e23'; ctx.fill();
				ctx.strokeStyle = '#34393f'; ctx.lineWidth = r * 0.09;
				for ( let i = 0; i < 14; i ++ ) { const a = i * Math.PI / 7; ctx.beginPath(); ctx.moveTo( Math.cos( a ) * r * 0.78, Math.sin( a ) * r * 0.78 ); ctx.lineTo( Math.cos( a + 0.16 ) * r, Math.sin( a + 0.16 ) * r ); ctx.stroke(); }
				ctx.beginPath(); ctx.arc( 0, 0, r * 0.58, 0, 7 ); ctx.fillStyle = '#c9d0d6'; ctx.fill();
				ctx.fillStyle = '#1b1e23';
				for ( let i = 0; i < 5; i ++ ) { const a = i * Math.PI * 0.4; ctx.beginPath(); ctx.arc( Math.cos( a ) * r * 0.34, Math.sin( a ) * r * 0.34, r * 0.11, 0, 7 ); ctx.fill(); }
				ctx.beginPath(); ctx.arc( 0, 0, r * 0.12, 0, 7 ); ctx.fillStyle = '#8b949c'; ctx.fill();

			} else if ( kind === 'cone' ) {

				ctx.fillStyle = '#2a2d31'; ctx.fillRect( - r * 0.85, r * 0.72, r * 1.7, r * 0.22 );
				ctx.beginPath(); ctx.moveTo( - r * 0.62, r * 0.72 ); ctx.lineTo( - r * 0.14, - r ); ctx.lineTo( r * 0.14, - r ); ctx.lineTo( r * 0.62, r * 0.72 ); ctx.closePath(); ctx.fillStyle = '#ff7a1a'; ctx.fill();
				ctx.save(); ctx.clip(); ctx.fillStyle = '#ffffff'; ctx.fillRect( - r, - r * 0.38, r * 2, r * 0.3 ); ctx.fillRect( - r, r * 0.2, r * 2, r * 0.26 ); ctx.restore();

			} else if ( kind === 'donut' ) {

				ctx.beginPath(); ctx.arc( 0, 0, r, 0, 7 ); ctx.arc( 0, 0, r * 0.34, 0, 7, true ); ctx.fillStyle = '#d9a45b'; ctx.fill( 'evenodd' );
				ctx.beginPath(); ctx.arc( 0, 0, r * 0.86, 0, 7 ); ctx.arc( 0, 0, r * 0.42, 0, 7, true ); ctx.fillStyle = '#ff7fb6'; ctx.fill( 'evenodd' );
				const dots = [ '#ffffff', '#ffd60a', '#4aa8ff', '#7be08a' ];
				for ( let i = 0; i < 12; i ++ ) { const a = i * 0.55 + ( i % 3 ) * 0.2, d = r * ( 0.52 + ( i % 3 ) * 0.12 ); ctx.fillStyle = dots[ i % 4 ]; ctx.fillRect( Math.cos( a ) * d - r * 0.05, Math.sin( a ) * d - r * 0.02, r * 0.11, r * 0.05 ); }

			} else {

				ctx.beginPath(); ctx.arc( 0, 0, r, 0, 7 ); ctx.fillStyle = '#dfe5ea'; ctx.fill();
				ctx.beginPath(); ctx.arc( 0, 0, r * 0.86, 0, 7 ); ctx.fillStyle = '#aab3bb'; ctx.fill();
				ctx.fillStyle = '#eef2f5';
				for ( let i = 0; i < 7; i ++ ) { ctx.save(); ctx.rotate( i * Math.PI * 2 / 7 ); ctx.beginPath(); ctx.moveTo( - r * 0.09, 0 ); ctx.lineTo( - r * 0.16, - r * 0.84 ); ctx.lineTo( r * 0.16, - r * 0.84 ); ctx.lineTo( r * 0.09, 0 ); ctx.fill(); ctx.restore(); }
				ctx.beginPath(); ctx.arc( 0, 0, r * 0.2, 0, 7 ); ctx.fillStyle = '#ffd60a'; ctx.fill();

			}
			ctx.restore();

		}

		function draw() {

			const u = unit(), ground = floor();
			ctx.setTransform( ratio, 0, 0, ratio, 0, 0 );
			// Night turning to morning as the city fills in.
			const sky = ctx.createLinearGradient( 0, 0, 0, ground );
			const day = shown;
			const mix = ( a, b ) => `rgb(${ a.map( ( v, i ) => Math.round( v + ( b[ i ] - v ) * day ) ).join() })`;
			sky.addColorStop( 0, mix( [ 7, 12, 22 ], [ 46, 92, 150 ] ) );
			sky.addColorStop( 1, mix( [ 24, 36, 58 ], [ 255, 190, 130 ] ) );
			ctx.fillStyle = sky; ctx.fillRect( 0, 0, W, H );
			// The skyline: each tower rises when the load reaches its turn.
			for ( const tower of towers ) {

				const grown = Math.max( 0, Math.min( 1, ( shown - tower.at ) / 0.15 ) );
				if ( grown <= 0 ) continue;
				const eased = 1 - ( 1 - grown ) * ( 1 - grown );
				const w = tower.w * W + 10, h = tower.h * ground * 0.8 * eased, x = tower.x * W - w / 2;
				const tone = 16 + tower.shade * 16;
				ctx.fillStyle = `rgb(${ tone },${ tone + 8 },${ tone + 20 })`;
				ctx.fillRect( x, ground - h, w, h );
				if ( tower.lit > 0.35 ) {

					ctx.fillStyle = 'rgba(255,214,120,0.55)';
					const step = 9 * u + 3;
					for ( let wy = ground - h + step; wy < ground - step; wy += step * 1.6 ) for ( let wx = x + 4; wx < x + w - 6; wx += step ) if ( ( ( wx * 13 + wy * 7 + tower.lit * 97 ) | 0 ) % 3 ) ctx.fillRect( wx, wy, step * 0.45, step * 0.6 );

				}

			}
			// The road along the bottom.
			ctx.fillStyle = '#22272e'; ctx.fillRect( 0, ground, W, H - ground );
			ctx.fillStyle = '#5b6168'; ctx.fillRect( 0, ground, W, 3 );
			ctx.fillStyle = '#ffd60a';
			for ( let x = 20; x < W; x += 70 * u + 30 ) ctx.fillRect( x, ground + ( H - ground ) * 0.5 - 2, 34 * u + 12, 4 );

			// The score: big and faint behind the things in the air, along the top for the others.
			const { name, hint, unit: counted } = GAMES[ mode ], board = boards[ mode ], first = board?.top?.[ 0 ];
			const best = bests[ mode ] ?? 0, narrow = W < 900;
			ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
			const flying = FLYING.has( mode );
			if ( flying ) {

				ctx.fillStyle = 'rgba(255,255,255,0.16)';
				ctx.font = `800 ${ Math.round( 170 * u ) }px system-ui, sans-serif`;
				ctx.fillText( String( streak ), W / 2, H * 0.42 );

			}
			const aside = squat() && ( mode === 'lights' || mode === 'odd' );
			const lineY = flying ? H * 0.42 + 105 * u : aside ? middle() - 12 : 118 + notch;
			const lineX = aside ? ( W - space() ) / 4 : W / 2, lineW = aside ? ( W - space() ) / 2 - 24 : W - 24;
			ctx.fillStyle = 'rgba(255,255,255,0.88)';
			ctx.font = `600 ${ flying ? Math.round( 15 * u + 6 ) : 16 }px system-ui, sans-serif`;
			ctx.fillText( played ? `${ flying ? '' : `${ streak } ` }${ counted }${ best ? `  ·  your best ${ best }` : '' }` : hint, lineX, lineY, lineW );
			if ( narrow && first ) {

				ctx.fillStyle = '#ffd60a'; ctx.font = '600 14px system-ui, sans-serif';
				ctx.fillText( `All-time best ${ first.score }  ·  ${ first.name }`, lineX, lineY + 24, lineW );

			}

			if ( ! flying ) BOARD[ mode ].draw();
			for ( const thing of things ) {

				if ( thing.down ) continue;
				if ( mode === 'targets' ) {

					// Its ring runs down as its time does.
					const share = Math.max( 0, thing.life / thing.full );
					ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 6 * u + 2;
					ctx.beginPath(); ctx.arc( thing.x, thing.y, thing.r * 1.35, 0, 7 ); ctx.stroke();
					ctx.strokeStyle = share > 0.35 ? '#ffd60a' : '#ff5d5d';
					ctx.beginPath(); ctx.arc( thing.x, thing.y, thing.r * 1.35, - Math.PI / 2, - Math.PI / 2 + share * Math.PI * 2 ); ctx.stroke();

				} else if ( mode === 'keepup' ) {

					// Its shadow on the road, smaller the higher it is.
					const high = Math.max( 0, Math.min( 1, ( ground - thing.y ) / ground ) );
					ctx.fillStyle = `rgba(0,0,0,${ 0.35 * ( 1 - high ) })`;
					ctx.beginPath(); ctx.ellipse( thing.x, ground + 8 * u, thing.r * ( 1 - high * 0.6 ), thing.r * 0.18 * ( 1 - high * 0.6 ), 0, 0, 7 ); ctx.fill();

				}
				drawThing( thing );

			}
			for ( const puff of puffs ) { ctx.globalAlpha = puff.colour ? 1 - puff.age / 0.6 : 1; ctx.fillStyle = puff.colour ?? `rgba(200,205,212,${ 0.5 * ( 1 - puff.age / 0.6 ) })`; ctx.beginPath(); ctx.arc( puff.x, puff.y, ( 6 + puff.age * 30 ) * u, 0, 7 ); ctx.fill(); ctx.globalAlpha = 1; }
			for ( const ring of rings ) { ctx.strokeStyle = ring.miss ? `rgba(255,255,255,${ 0.25 * ( 1 - ring.age / 0.4 ) })` : `rgba(255,214,10,${ 0.9 * ( 1 - ring.age / 0.4 ) })`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc( ring.x, ring.y, ( ring.miss ? 10 : 30 ) * u + ring.age * 160 * u, 0, 7 ); ctx.stroke(); }

			if ( ! narrow ) drawBoard( 24, 96 + notch, 236, 5 );
			if ( over && over.wait > 1 ) {

				// How the run went, till the next.
				const rows = narrow ? Math.min( 3, board?.top?.length ?? 0 ) : 0, w = Math.min( 330, W - 40 ), h = 104 + ( rows ? 46 + rows * 26 + 24 : 0 ), y = Math.max( 150 + notch, H * 0.42 - h / 2 );
				ctx.fillStyle = 'rgba(11,19,34,0.94)'; ctx.beginPath(); ctx.roundRect( W / 2 - w / 2, y, w, h, 16 ); ctx.fill();
				ctx.fillStyle = '#ffd60a'; ctx.font = '800 34px system-ui, sans-serif'; ctx.fillText( `${ over.score }`, W / 2, y + 34 );
				ctx.fillStyle = '#ffffff'; ctx.font = '600 16px system-ui, sans-serif';
				ctx.fillText( over.record ? `${ counted }: your new best!` : `${ counted }  ·  your best ${ best }`, W / 2, y + 66 );
				ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '13px system-ui, sans-serif'; ctx.fillText( 'Tap to go again', W / 2, y + 88 );
				if ( rows ) drawBoard( W / 2 - w / 2 + 12, y + 100, w - 24, rows, false );

			}
			ctx.textAlign = 'center';
			const button = nextButton();
			ctx.fillStyle = 'rgba(11,19,34,0.85)'; ctx.beginPath(); ctx.roundRect( button.x, button.y, button.w, button.h, 12 ); ctx.fill();
			ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ctx.stroke();
			ctx.fillStyle = '#ffffff'; ctx.font = '700 15px system-ui, sans-serif'; ctx.fillText( 'Next game ›', button.x + button.w / 2, button.y + button.h / 2 + 1 );
			const wide = ctx.measureText( name ).width + 28;
			ctx.fillStyle = 'rgba(11,19,34,0.85)'; ctx.beginPath(); ctx.roundRect( 12, button.y, wide, button.h, 12 ); ctx.fill();
			ctx.fillStyle = '#ffd60a'; ctx.fillText( name, 12 + wide / 2, button.y + button.h / 2 + 1 );

			// How the city's coming along, across the top.
			const barW = Math.min( 420, W - 48 ), barX = ( W - barW ) / 2, barY = 54 + notch;
			ctx.fillStyle = 'rgba(255,255,255,0.92)';
			ctx.font = '600 15px system-ui, sans-serif';
			ctx.fillText( ready ? `${ city } is ready` : `Building ${ city }…  ${ Math.round( shown * 100 ) }%`, W / 2, 30 + notch );
			ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect( barX, barY - 3, barW, 6 );
			ctx.fillStyle = '#ffd60a'; ctx.fillRect( barX, barY - 3, barW * shown, 6 );
			if ( label && ! ready ) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '13px system-ui, sans-serif'; ctx.fillText( label, W / 2, barY + 20 ); }

		}

		// This game's all-time bests, and where you are on them.
		function drawBoard( x, y, w, most, back = true ) {

			const board = boards[ mode ];
			if ( ! board ) return;
			const rows = board.top.slice( 0, most ), me = board.me;
			const below = me && me.rank > rows.length;
			if ( back ) { ctx.fillStyle = 'rgba(11,19,34,0.72)'; ctx.beginPath(); ctx.roundRect( x, y, w, 46 + Math.max( 1, rows.length ) * 26 + ( below ? 26 : 0 ), 14 ); ctx.fill(); }
			ctx.textAlign = 'left'; ctx.fillStyle = '#ffd60a'; ctx.font = '800 13px system-ui, sans-serif';
			ctx.fillText( 'ALL-TIME BESTS', x + 14, y + 22 );
			const line = ( rank, name, score, at, mine ) => {

				ctx.font = `${ mine ? 800 : 500 } 15px system-ui, sans-serif`; ctx.fillStyle = mine ? '#ffd60a' : '#ffffff';
				ctx.textAlign = 'left'; ctx.fillText( `${ rank }`, x + 14, at, 30 ); ctx.fillText( name, x + 44, at, w - 110 );
				ctx.textAlign = 'right'; ctx.fillText( `${ score }`, x + w - 14, at );

			};
			if ( ! rows.length ) { ctx.font = '500 14px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText( 'No one yet. Be the first!', x + 14, y + 50, w - 28 ); }
			rows.forEach( ( row, i ) => line( i + 1, row.name, row.score, y + 50 + i * 26, me?.rank === i + 1 ) );
			if ( below ) line( me.rank, me.name, me.score, y + 50 + rows.length * 26, true );
			ctx.textAlign = 'center';

		}

		const frame = inWorker ? ( self.requestAnimationFrame ? fn => self.requestAnimationFrame( fn ) : fn => setTimeout( fn, 16 ) ) : fn => requestAnimationFrame( fn );
		function tick() {

			if ( ! running ) return;
			const time = now(), dt = Math.min( 0.05, ( time - last ) / 1000 );
			last = time;
			step( dt ); draw();
			frame( tick );

		}

		return {
			start( options ) {

				size( options.width, options.height, options.ratio, options.top );
				Object.assign( bests, options.bests ); city = options.city || city;
				if ( GAMES[ options.mode ] ) mode = options.mode;
				seed = 1 + Math.floor( Math.random() * 2147483645 );
				begin();
				last = now(); frame( tick );

			},
			size, tap,
			progress( value, text ) { progress = Math.max( progress, value ); label = text || label; },
			// The boards ({ [ game ]: { top: [ { name, score } ], total, me } }): your own best there too, set
			// on another device perhaps.
			boards( next ) { boards = next; for ( const id of ORDER ) if ( next[ id ]?.me?.score > ( bests[ id ] ?? 0 ) ) bests[ id ] = next[ id ].me.score; },
			beat() { heard = now(); },
			ready() { ready = true; readyAt = now(); },
			stop() { running = false; },
			// (For the tests: what's in play.)
			look: () => ( { mode, streak, over, bests, things, stack, lights, park, odd, floor: floor(), next: nextButton(), lamp: i => BOARD.lights.lamp( i ), cell: i => BOARD.odd.cell( i ), long: BOARD.park.long() } ),
		};

	}

	if ( inWorker ) {

		let game = null;
		self.onmessage = ( { data } ) => {

			if ( data.canvas ) { game = createGame( data.canvas, message => self.postMessage( message ) ); game.start( data ); }
			if ( ! game ) return;
			if ( data.size ) game.size( ...data.size );
			if ( data.tap ) game.tap( data.tap[ 0 ], data.tap[ 1 ], data.at );
			if ( data.progress !== undefined ) game.progress( data.progress, data.label );
			if ( data.ready ) game.ready();
			if ( data.boards ) game.boards( data.boards );
			game.beat();
			if ( data.stop ) { game.stop(); self.close(); }

		};

	} else window.createCityWarmup = createGame;

} )();
