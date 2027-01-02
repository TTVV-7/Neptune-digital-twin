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
// It's drawn with pictures of City Drive's own cars, walls, trees and street things (/warmup/*.webp, made by
// scripts/blender/loading-games.py): a sheet for the scene, and one for each kind of game. Till they're in, or
// where they can't be had, the same game is drawn plainly: how it plays never waits for a picture.
//
// The page talks to it with messages: { canvas, width, height, ratio, top, bests, city, mode }, { size },
// { tap: [ x, y ], at }, { progress, label }, { ready }, { boards }, { beat }, { stop }. It answers
// { best, game } when the record is beaten, { run: { game, score, seconds } } as a run gets past the
// best of this page, { alive: { game, score } } at each tap in a run (or that starts one), so the page
// knows someone's playing, { over: { game, score } } when a run ends and { game } when another game's picked.
( function () {

	const inWorker = typeof document === 'undefined';
	const now = () => performance.timeOrigin + performance.now();

	// Where each picture is on its sheet: x, y, width, height. What takes a colour is there twice: as it is in
	// black paint, and (+) how much of a colour shows, so its shine stays white whatever it's painted.
	// (pack-loading-art.py writes these.)
	const SHEETS = {
		scene: { 'tower-2': [0, 0, 106, 737], 'tower-0': [108, 0, 106, 502], 'tower-4': [216, 0, 106, 463], 'night-2': [324, 0, 66, 460], 'tower-5': [392, 0, 106, 454], 'tower-7': [500, 0, 106, 426], 'tower-3': [608, 0, 106, 346], 'night-0': [716, 0, 66, 314], 'night-4': [784, 0, 66, 290], 'night-5': [852, 0, 66, 284], 'night-7': [920, 0, 66, 266], 'tower-1': [0, 739, 106, 262], 'night-3': [108, 739, 66, 216], 'tree-2': [176, 739, 150, 203], 'tree-0': [328, 739, 150, 174], 'night-1': [480, 739, 66, 164], 'tower-6': [548, 739, 106, 158], 'tree-1': [656, 739, 150, 146], 'asphalt': [808, 739, 128, 128], 'cloud-0': [0, 1003, 380, 120], 'cloud-1': [382, 1003, 380, 120], 'cloud-2': [0, 1125, 380, 120], 'night-6': [382, 1125, 66, 99] },
		air: { 'ball': [0, 0, 224, 224], 'tyre': [226, 0, 224, 224], 'cone': [452, 0, 224, 224], 'donut': [678, 0, 224, 224], 'hubcap': [0, 226, 224, 224], 'balloon': [226, 226, 224, 224], 'balloon+': [452, 226, 224, 224] },
		stack: { 'podium': [0, 0, 720, 294], 'floor-0': [0, 296, 720, 204], 'floor-1': [0, 502, 720, 204], 'floor-2': [0, 708, 720, 204], 'floor-3': [0, 914, 720, 204], 'floor-4': [0, 1120, 720, 204], 'floor-5': [0, 1326, 720, 204], 'floor-6': [0, 1532, 720, 204], 'floor-7': [0, 1738, 720, 204] },
		lights: { 'signal': [0, 0, 640, 640], 'lit-0': [642, 0, 278, 278], 'lit-1': [0, 642, 278, 278], 'lit-2': [280, 642, 278, 278], 'lit-3': [560, 642, 278, 278] },
		cars: { 'treetop-0': [0, 0, 220, 220], 'treetop-1': [222, 0, 220, 220], 'treetop-2': [444, 0, 220, 220], 'top-compact': [666, 0, 288, 142], 'top-compact+': [0, 222, 288, 142], 'top-sport': [290, 222, 288, 130], 'top-sport+': [580, 222, 288, 130], 'top-sedan': [0, 366, 288, 128], 'top-sedan+': [290, 366, 288, 128], 'top-coupe': [580, 366, 288, 128], 'top-coupe+': [0, 496, 288, 128], 'top-wagon': [290, 496, 288, 128], 'top-wagon+': [580, 496, 288, 128], 'top-hatchback': [0, 626, 288, 126], 'top-hatchback+': [290, 626, 288, 126], 'top-citybus': [0, 754, 493, 125], 'top-garbage': [495, 754, 353, 121], 'top-postvan': [0, 881, 288, 117], 'top-minivan': [290, 881, 288, 116], 'top-minivan+': [580, 881, 288, 116], 'top-pickup': [0, 1000, 288, 115], 'top-pickup+': [290, 1000, 288, 115], 'top-taxi': [580, 1000, 288, 113], 'top-police': [0, 1117, 288, 111], 'top-ambulance': [290, 1117, 288, 108] },
		jump: { 'block-barricade': [0, 0, 200, 330], 'block-dumpster': [202, 0, 240, 189], 'block-bricks': [444, 0, 200, 188], 'block-drum': [646, 0, 120, 145], 'side-sport': [0, 332, 400, 110], 'side-sport+': [402, 332, 400, 110], 'block-cone': [804, 332, 150, 99], 'block-barrier': [0, 444, 300, 78] },
		gears: { 'dial': [0, 0, 640, 640], 'hub': [642, 0, 128, 128] },
	};
	const DRAWN = 'bbd008bc';	// (a new one with new pictures, so a browser's old ones aren't cut up by the new list)

	// A canvas to draw on out of sight, or null where there's none to be had.
	const canvasOf = ( w, h ) => {

		if ( typeof OffscreenCanvas !== 'undefined' ) return new OffscreenCanvas( w, h );
		const made = typeof document !== 'undefined' && document.createElement?.( 'canvas' );
		return made ? Object.assign( made, { width: w, height: h } ) : null;

	};

	// The pictures: want( sheet ) asks for one, has( sheet ) is whether it's in, and the rest draw from it.
	function createArt() {

		const sheets = {}, tints = new Map(), can = typeof fetch !== 'undefined' && !! canvasOf( 1, 1 );
		const at = {};
		for ( const [ sheet, pictures ] of Object.entries( SHEETS ) ) for ( const [ name, spot ] of Object.entries( pictures ) ) at[ name ] = { sheet, spot };
		const open = async url => {

			if ( ! inWorker ) { const image = new Image(); image.src = url; await image.decode(); return image; }
			const answer = await fetch( url );
			if ( ! answer.ok ) throw new Error( url );
			return createImageBitmap( await answer.blob() );

		};
		const art = {
			changed: 0,		// (goes up as each sheet comes in)
			want( sheet ) {

				if ( ! can || sheets[ sheet ] !== undefined ) return sheets[ sheet ]?.ready;
				const kept = sheets[ sheet ] = { image: null };
				kept.ready = open( `/warmup/${ sheet }.webp?v=${ DRAWN }` ).then( image => { kept.image = image; art.changed ++; } ).catch( () => {} );
				return kept.ready;

			},
			has: sheet => !! sheets[ sheet ]?.image,
			// A picture's height for a width of one.
			tall: name => at[ name ].spot[ 3 ] / at[ name ].spot[ 2 ],
			// The picture (or from `from` to `to` across it, and `foot` to `head` down it) into a box.
			draw( ctx, name, x, y, w, h, from = 0, to = 1, head = 0, foot = 1 ) {

				const { sheet, spot: [ sx, sy, sw, sh ] } = at[ name ];
				ctx.drawImage( sheets[ sheet ].image, sx + sw * from, sy + sh * head, sw * ( to - from ), sh * ( foot - head ), x, y, w, h );

			},
			// The picture painted a colour, as a canvas of its own (the last few are kept).
			tinted( name, colour ) {

				const key = name + colour;
				let made = tints.get( key );
				if ( made ) return made;
				const { spot: [ , , w, h ] } = at[ name ];
				made = canvasOf( w, h );
				const on = made.getContext( '2d' );
				art.draw( on, name + '+', 0, 0, w, h );
				on.globalCompositeOperation = 'multiply'; on.fillStyle = colour; on.fillRect( 0, 0, w, h );
				on.globalCompositeOperation = 'destination-in'; art.draw( on, name + '+', 0, 0, w, h );
				on.globalCompositeOperation = 'lighter'; art.draw( on, name, 0, 0, w, h );
				if ( tints.size > 23 ) tints.delete( tints.keys().next().value );
				tints.set( key, made );
				return made;

			},
			// A picture by itself, to lay as a pattern.
			piece( name ) {

				let made = tints.get( name );
				if ( made ) return made;
				const { spot: [ , , w, h ] } = at[ name ];
				made = canvasOf( w, h );
				art.draw( made.getContext( '2d' ), name, 0, 0, w, h );
				tints.set( name, made );
				return made;

			},
		};
		return art;

	}

	function createGame( canvas, post ) {

		const ctx = canvas.getContext( '2d' );
		const art = createArt();
		// The sheet each game's drawn with (all have the scene's).
		const SHEET = { keepup: 'air', balloons: 'air', targets: 'air', stack: 'stack', lights: 'lights', park: 'cars', odd: 'cars', dodge: 'cars', jump: 'jump', gears: 'gears' };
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
			dodge: { name: 'Rush hour', hint: 'Tap left or right of your car to change lanes', unit: 'rows passed' },
			jump: { name: 'Road jump', hint: 'Tap to jump over the road works', unit: 'jumped' },
			gears: { name: 'Shift up', hint: 'Tap when the needle is in the green', unit: 'shifts' },
		};
		const ORDER = Object.keys( GAMES );
		let mode = 'keepup';
		const FLYING = new Set( [ 'keepup', 'balloons', 'targets' ] );	// (played with `things`)
		const bests = {}, sent = {};
		let boards = {}, begun = 0, over = null, heard = Infinity;
		const CONFETTI = [ '#ff5d5d', '#ffd60a', '#4aa8ff', '#7be08a', '#ffffff' ];
		const BALLOONS = [ '#ff5d5d', '#ffd60a', '#4aa8ff', '#7be08a', '#ff7fb6', '#b48cff' ];
		let progress = 0, shown = 0, label = '', ready = false, readyAt = 0;
		let running = true, last = now(), seed = 7;
		const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
		const things = [], puffs = [], rings = [], scraps = [];
		let pop = 0;	// (the score's jump as it goes up)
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

			streak = score; played = true; pop = 1;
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

			over = null; streak = 0; record = false; begun = now(); hold = null;
			things.length = scraps.length = 0;
			if ( FLYING.has( mode ) ) spawn( 'ball' );
			else BOARD[ mode ].begin();

		}

		// This game's pictures, and then the next one's.
		function wantArt() {

			const next = ORDER[ ( ORDER.indexOf( mode ) + 1 ) % ORDER.length ];
			Promise.all( [ art.want( 'scene' ), art.want( SHEET[ mode ] ) ] ).then( () => art.want( SHEET[ next ] ) );

		}

		function pick( next ) {

			if ( over === null && streak > 0 ) post( { over: { game: mode, score: streak } } );
			mode = next; played = false;
			puffs.length = rings.length = scraps.length = 0;
			wantArt();
			begin();
			post( { game: mode } );
			alive();

		}

		// Whether the page is too busy to be heard from: a tap now would only reach us later.
		const deaf = () => now() - heard > 450;
		const clamp = ( v, a, b ) => Math.max( a, Math.min( b, v ) );
		const burst = ( x, y, colour, count = 10 ) => { for ( let i = 0; i < count; i ++ ) puffs.push( { x: x + ( random() - 0.5 ) * 40 * unit(), y: y + ( random() - 0.5 ) * 40 * unit(), vx: ( random() - 0.5 ) * 320, vy: ( random() - 0.7 ) * 260, age: 0, colour, turn: random() * 6, spin: ( random() - 0.5 ) * 14 } ); };
		// Where the middle of the play is, clear of the bar along the top and the Enter button.
		// (A phone on its side has no height to spare: the words go down the left there, clear of a board
		// in the middle.)
		const squat = () => H < 480;
		const above = () => ( squat() ? 92 : 156 ) + notch;
		const below = () => Math.max( above() + 150, floor() - ( squat() ? 24 : 135 ) );
		const middle = () => ( above() + below() ) / 2;
		const space = () => Math.max( 150, Math.min( W - 32, below() - above() ) );

		function carShape( x, y, long, colour, turn = 0, kind = 'sedan' ) {

			// A car from above, facing right.
			const wide = long * 0.46;
			if ( art.has( 'cars' ) ) {

				const name = `top-${ kind }`, deep = long * art.tall( name );
				shade( x + long * 0.02, y + long * 0.035, long * 1.16, deep * 1.34, turn, 0.62 );
				ctx.save(); ctx.translate( x, y ); ctx.rotate( turn );
				if ( SHEETS.cars[ name + '+' ] ) ctx.drawImage( art.tinted( name, colour ), - long / 2, - deep / 2, long, deep );
				else art.draw( ctx, name, - long / 2, - deep / 2, long, deep );
				ctx.restore();
				return;

			}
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

		// A soft round spot of a colour: shadows, glows, smoke.
		const spots = {};
		function soft( colour ) {

			if ( spots[ colour ] !== undefined ) return spots[ colour ];
			const made = canvasOf( 64, 64 );
			if ( made ) {

				const on = made.getContext( '2d' ), fade = on.createRadialGradient( 32, 32, 0, 32, 32, 32 );
				for ( const [ at, a ] of [ [ 0, 1 ], [ 0.3, 0.78 ], [ 0.6, 0.3 ], [ 0.82, 0.07 ], [ 1, 0 ] ] ) fade.addColorStop( at, `rgba(${ colour },${ a })` );
				on.fillStyle = fade; on.fillRect( 0, 0, 64, 64 );

			}
			return spots[ colour ] = made;

		}

		function shade( x, y, w, h, turn = 0, strength = 0.5 ) {

			const spot = soft( '0,0,0' );
			if ( ! spot ) return;
			ctx.save(); ctx.translate( x, y ); ctx.rotate( turn ); ctx.globalAlpha = strength;
			ctx.drawImage( spot, - w / 2, - h / 2, w, h ); ctx.restore();

		}

		function glow( x, y, r, colour, strength = 1 ) {

			const spot = soft( colour );
			if ( ! spot || strength <= 0 ) return;
			ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min( 1, strength );
			ctx.drawImage( spot, x - r, y - r, r * 2, r * 2 ); ctx.restore();

		}

		// A dark pane of glass, for the words and the boards.
		function pane( x, y, w, h, r = 14, strength = 0.8, shadow = true ) {

			if ( shadow ) { ctx.fillStyle = 'rgba(0,0,0,0.16)'; for ( const d of [ 2, 5 ] ) { ctx.beginPath(); ctx.roundRect( x - d / 2, y + 3, w + d, h + d, r + d ); ctx.fill(); } }
			const fill = ctx.createLinearGradient( 0, y, 0, y + h );
			fill.addColorStop( 0, `rgba(30,44,68,${ strength })` ); fill.addColorStop( 1, `rgba(9,15,28,${ Math.min( 1, strength + 0.08 ) })` );
			ctx.beginPath(); ctx.roundRect( x, y, w, h, r ); ctx.fillStyle = fill; ctx.fill();
			const edge = ctx.createLinearGradient( 0, y, 0, y + h );
			edge.addColorStop( 0, 'rgba(255,255,255,0.34)' ); edge.addColorStop( 0.4, 'rgba(255,255,255,0.1)' ); edge.addColorStop( 1, 'rgba(255,255,255,0.05)' );
			ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect( x + 0.5, y + 0.5, w - 1, h - 1, r ); ctx.stroke();

		}

		// Road in a box (or whatever path's been made), moved along by dx, dy.
		function road( x, y, w, h, dx = 0, dy = 0 ) {

			if ( art.has( 'scene' ) ) {

				ctx.save(); ctx.beginPath(); ctx.rect( x, y, w, h ); ctx.clip();
				ctx.translate( dx % 128, dy % 128 );
				ctx.fillStyle = ctx.createPattern( art.piece( 'asphalt' ), 'repeat' ); ctx.fillRect( x - 128, y - 128, w + 256, h + 256 );
				ctx.restore();

			} else { ctx.fillStyle = '#2f353d'; ctx.fillRect( x, y, w, h ); }

		}

		const ring = ( x, y, r, colour, width ) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); ctx.arc( x, y, r, 0, 7 ); ctx.stroke(); };

		// --- the games that aren't things in the air: { begin, tap( x, y, time, late ), step( dt ), draw() } ---

		const stack = { floors: [], block: null, lift: 0 };
		const lights = { order: [], phase: 'show', at: 0, clock: 0, lit: - 1, glow: 0 };
		const park = { x: 0, dir: 1, speed: 0, trail: [], born: 0, bay: null, parked: null };
		const odd = { cars: [], across: 2, which: 0, life: 1, full: 1, wrong: - 1, born: 0, kind: 'sedan' };
		const dodge = { lane: 1, x: 1, rows: [], gone: 0, speed: 0, next: 0, hit: null };
		const jump = { up: 0, air: 0, high: 0, blocks: [], gone: 0, speed: 0, next: 0, again: 0, roll: 0, hit: null, land: 9 };
		const gears = { x: 0, rate: 0, zone: null, trail: [], born: 0, drop: 0, flash: 0, miss: 0 };
		const ROOMY = [ 'sedan', 'hatchback', 'coupe', 'compact', 'wagon', 'minivan', 'sport', 'pickup' ];
		// Something hit while the page hadn't been heard from: a tap that would have saved it may still be on its
		// way, so all stands still till the page speaks. { at, save( late ) }, or null.
		let hold = null;
		const crash = save => { if ( heard < now() - 40 ) hold = { at: now(), save }; else end(); };

		const BOARD = {

			stack: {
				begin() {

					const w = Math.min( W * 0.42, 250 * unit() + 40 );
					stack.floors = [ { x: W / 2, w, hue: 205, style: Math.floor( random() * 8 ) } ];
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
					stack.block = { w: under.w, x: 0, phase: n % 2 ? 0 : Math.PI, rate: 1.7 + Math.min( n, 40 ) * 0.055 + Math.max( 0, n - 40 ) * 0.015, hue: ( 205 + n * 9 ) % 360, style: n % 3 ? under.style : ( under.style + 3 ) % 8, trail: [], born: now() };
					this.step( 0 );

				},
				tap( x, y, time, late ) {

					const block = stack.block, under = stack.floors[ stack.floors.length - 1 ];
					// (A second tap from before this floor came is no tap at it.)
					if ( ! block || ( late > 50 && time < block.born ) ) return;
					const at = late > 50 && late < 5000 ? then( block, time )[ 1 ] : block.x;
					let off = at - under.x;
					const top = this.base() - stack.floors.length * this.tall() + stack.lift;
					// What's cut off goes tumbling (all of it, when it's missed).
					const scrap = ( x, w, away ) => scraps.push( { x, y: top - this.tall() / 2, w, hue: block.hue, style: block.style, vx: away * ( 40 + random() * 50 ), vy: - 40, turn: 0, spin: away * ( 0.8 + random() * 1.4 ), age: 0 } );
					if ( Math.abs( off ) >= block.w ) {

						scrap( at, block.w, Math.sign( off ) );
						puffs.push( ...Array.from( { length: 12 }, () => ( { x: at + ( random() - 0.5 ) * block.w, y: top, vx: ( random() - 0.5 ) * 120, vy: random() * 160, age: 0, colour: `hsl(${ block.hue } 70% 60%)`, turn: random() * 6, spin: ( random() - 0.5 ) * 14 } ) ) );
						stack.block = null;
						return end();

					}
					// Near enough is dead on: nothing's cut off.
					const neat = Math.abs( off ) < Math.max( 4, 7 * unit() );
					if ( neat ) off = 0;
					const w = block.w - Math.abs( off );
					stack.floors.push( { x: under.x + off / 2, w, hue: block.hue, style: block.style, age: 0 } );
					if ( ! neat ) scrap( under.x + Math.sign( off ) * ( under.w / 2 + Math.abs( off ) / 2 ), Math.abs( off ), Math.sign( off ) );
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
					const top = stack.floors[ stack.floors.length - 1 ];
					top.age = ( top.age ?? 1 ) + dt;
					if ( ! block ) return;
					block.phase += block.rate * dt;
					block.x = W / 2 - Math.cos( block.phase ) * this.reach();
					remember( block );

				},
				// A storey, its foot at y: as many of its picture's bays as fit, the end ones at the ends.
				slab( x, w, y, { hue, style = 0 } ) {

					const tall = this.tall();
					if ( art.has( 'stack' ) ) {

						const name = `floor-${ style }`, high = tall / 0.664, n = Math.max( 1, Math.round( w / ( tall * 1.064 ) ) ), each = w / n;
						if ( n === 1 ) { const part = Math.min( 0.1, 0.1 * w / ( tall * 0.8 ) ); art.draw( ctx, name, x - w / 2, y + tall - high, w / 2, high, 0, part ); art.draw( ctx, name, x, y + tall - high, w / 2, high, 1 - part, 1 ); return; }
						for ( let i = 0; i < n; i ++ ) { const bay = i === 0 ? 0 : i === n - 1 ? 4 : 1 + ( i - 1 ) % 3; art.draw( ctx, name, x - w / 2 + i * each, y + tall - high, each + ( i < n - 1 ? 0.5 : 0 ), high, bay / 5, ( bay + 1 ) / 5 ); }
						return;

					}
					ctx.fillStyle = `hsl(${ hue } 45% 46%)`; ctx.fillRect( x - w / 2, y, w, tall );
					ctx.fillStyle = `hsl(${ hue } 55% 62%)`; ctx.fillRect( x - w / 2, y, w, 3 );
					ctx.fillStyle = 'rgba(255,232,160,0.85)';
					const step = tall * 0.62, count = Math.floor( ( w - 8 ) / step );
					for ( let i = 0; i < count; i ++ ) ctx.fillRect( x - count * step / 2 + ( i + 0.25 ) * step, y + tall * 0.32, step * 0.5, tall * 0.42 );

				},
				draw() {

					const tall = this.tall(), ground = this.base(), first = stack.floors[ 0 ], foot = floor();
					if ( art.has( 'stack' ) ) {

						// What it stands on: shops at the street, and storeys of stone over them.
						const w = first.w + 28, high = w * art.tall( 'podium' ), face = high * 0.806, left = foot - ground - face;
						if ( foot - ground > 8 ) {

							shade( first.x, foot + 3, w * 1.25, 26, 0, 0.6 );
							const rows = left > 4 ? Math.max( 1, Math.round( left / ( tall * 1.1 ) ) ) : 0;
							ctx.save(); ctx.beginPath(); ctx.rect( 0, 0, W, foot ); ctx.clip();
							art.draw( ctx, 'podium', first.x - w / 2, foot - high, w, high );
							for ( let i = 0; i < rows; i ++ ) { const each = left / rows; art.draw( ctx, 'floor-4', first.x - w / 2, foot - face - each * ( i + 1 ) - each * 0.5, w, each * 1.5 ); }
							ctx.restore();

						}

					} else {

						ctx.fillStyle = '#39424d'; ctx.fillRect( first.x - first.w / 2 - 14, ground, first.w + 28, foot - ground );
						ctx.fillStyle = '#5b6168'; ctx.fillRect( first.x - first.w / 2 - 14, ground, first.w + 28, 4 );

					}
					const at = i => ground - ( i + 1 ) * tall + stack.lift;
					ctx.save(); ctx.beginPath(); ctx.rect( 0, 0, W, ground ); ctx.clip();
					const from = Math.max( 0, Math.floor( stack.lift / tall ) - 1 );
					for ( let i = from; i < stack.floors.length; i ++ ) this.slab( stack.floors[ i ].x, stack.floors[ i ].w, at( i ), stack.floors[ i ] );
					const top = stack.floors[ stack.floors.length - 1 ], { block } = stack;
					if ( top.age < 0.25 ) { ctx.globalAlpha = 0.35 * ( 1 - top.age / 0.25 ); ctx.fillStyle = '#ffffff'; ctx.fillRect( top.x - top.w / 2, at( stack.floors.length - 1 ), top.w, tall ); ctx.globalAlpha = 1; }
					ctx.restore();
					if ( ! block ) return;
					const y = at( stack.floors.length ), hook = y - tall * 0.52 - 30 * unit() - 16;
					// The crane's line, its hook and the slings down to the floor's corners.
					ctx.strokeStyle = 'rgba(20,24,30,0.9)'; ctx.lineWidth = 2;
					ctx.beginPath(); for ( const d of [ - 3, 3 ] ) { ctx.moveTo( block.x + d, 0 ); ctx.lineTo( block.x + d, hook - 9 ); } ctx.stroke();
					ctx.lineWidth = 1.4; ctx.beginPath();
					for ( const d of [ - 0.46, 0.46 ] ) { ctx.moveTo( block.x, hook + 7 ); ctx.lineTo( block.x + d * block.w, y - tall * 0.3 ); }
					ctx.stroke();
					ctx.fillStyle = '#e8a800'; ctx.beginPath(); ctx.roundRect( block.x - 7, hook - 11, 14, 15, 3 ); ctx.fill();
					ctx.fillStyle = '#16191d'; ctx.fillRect( block.x - 7, hook - 5, 14, 3 );
					ctx.strokeStyle = '#c9ced3'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc( block.x, hook + 7, 4, - 1.2, 2.6 ); ctx.stroke();
					// Where it would land: its shadow on the floor below.
					const under = Math.max( block.x - block.w / 2, top.x - top.w / 2 ), till = Math.min( block.x + block.w / 2, top.x + top.w / 2 );
					if ( till > under ) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect( under, at( stack.floors.length - 1 ) - tall * 0.42, till - under, tall * 0.42 ); }
					this.slab( block.x, block.w, y, block );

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

					const a = this.lamp( 0 ), d = this.lamp( 3 ), pad = a.r * 1.3, rgb = [ '255,60,44', '255,200,40', '40,230,100', '60,150,255' ];
					if ( art.has( 'lights' ) ) {

						const all = a.r * 5.3;
						shade( W / 2, middle() + a.r * 0.3, all * 1.35, all * 1.35, 0, 0.7 );
						art.draw( ctx, 'signal', W / 2 - all / 2, middle() - all / 2, all, all );
						if ( lights.lit >= 0 ) {

							const { x, y, r } = this.lamp( lights.lit ), up = middle() + ( y - middle() ) * 0.974;
							art.draw( ctx, `lit-${ lights.lit }`, x - r * 1.15, up - r * 1.15, r * 2.3, r * 2.3 );
							glow( x, up, r * 0.9, '255,255,255', 0.5 );
							glow( x, up, r * 3, rgb[ lights.lit ], 0.75 );

						}

					} else {

						ctx.beginPath(); ctx.roundRect( a.x - pad, a.y - pad, d.x - a.x + pad * 2, d.y - a.y + pad * 2, a.r * 0.5 ); ctx.fillStyle = 'rgba(12,16,22,0.92)'; ctx.fill();
						for ( let i = 0; i < 4; i ++ ) {

							const { x, y, r } = this.lamp( i ), on = lights.lit === i, colour = this.colours[ i ];
							ctx.globalAlpha = on ? 1 : 0.24;
							ctx.beginPath(); ctx.arc( x, y, r, 0, 7 ); ctx.fillStyle = colour; ctx.fill();
							ctx.globalAlpha = 1;
							if ( on ) ring( x, y, r + 3, '#ffffff', 4 );

						}

					}
					if ( over ) return;
					const words = lights.phase === 'show' ? 'Watch' : `${ lights.at } / ${ lights.order.length }`, size = Math.round( a.r * 0.26 + 6 );
					ctx.font = `800 ${ size }px system-ui, sans-serif`;
					const wide = ctx.measureText( words ).width + size * 1.3;
					pane( W / 2 - wide / 2, middle() - size * 0.85, wide, size * 1.7, size * 0.85, 0.92, false );
					ctx.fillStyle = lights.phase === 'show' ? '#ffffff' : '#ffd60a'; ctx.fillText( words, W / 2, middle() + 1 );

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
					park.kind = [ 'sport', 'coupe', 'sedan', 'hatchback' ][ n % 4 ]; park.row = Math.floor( random() * 40 );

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
					const top = y - long * 0.45, kerb = y + long * 0.97, left = bay.x - bay.w / 2, deep = wide * 1.4, head = row - wide * 0.7;
					// The street from above: the road, the kerb, and a sidewalk with its trees.
					shade( W / 2, y + long * 0.4, W * 1.5, long * 2.9, 0, 0.5 );
					road( 0, top, W, kerb - top );
					const walk = long * 0.34;
					const stone = ctx.createLinearGradient( 0, kerb, 0, kerb + walk );
					stone.addColorStop( 0, '#b9b6ae' ); stone.addColorStop( 1, '#8d8b86' );
					ctx.fillStyle = stone; ctx.fillRect( 0, kerb, W, walk );
					ctx.fillStyle = 'rgba(0,0,0,0.16)'; for ( let x = ( W / 2 ) % ( walk * 0.9 ); x < W; x += walk * 0.9 ) ctx.fillRect( x, kerb + 5, 1, walk - 5 );
					ctx.fillStyle = '#d8d5cc'; ctx.fillRect( 0, kerb, W, 4 ); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect( 0, kerb - 3, W, 3 );
					ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect( 0, top + 5, W, 2 );
					ctx.fillStyle = 'rgba(255,214,10,0.75)'; for ( let x = 10; x < W; x += long * 0.6 ) ctx.fillRect( x, top + 11, long * 0.3, 3 );
					// The parked row, and the space in it.
					const beat = 0.5 + 0.5 * Math.sin( now() / 260 );
					const lit = ctx.createLinearGradient( 0, head, 0, head + deep );
					lit.addColorStop( 0, `rgba(255,214,10,${ 0.1 + beat * 0.08 })` ); lit.addColorStop( 1, `rgba(255,214,10,${ 0.26 + beat * 0.12 })` );
					ctx.fillStyle = lit; ctx.fillRect( left, head, bay.w, deep );
					ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3; ctx.strokeRect( left, head, bay.w, deep );
					ctx.fillStyle = `rgba(255,255,255,${ park.parked?.good ? 0 : 0.5 })`; ctx.font = `800 ${ Math.round( wide * 0.8 ) }px system-ui, sans-serif`; ctx.fillText( 'P', bay.x, row + 2 );
					const greys = [ '#8b959e', '#3b424a', '#c9ced2', '#5d3a36', '#33495f', '#e6e4dc' ];
					for ( let side = - 1; side <= 1; side += 2 ) for ( let k = 0, x = bay.x + side * ( bay.w / 2 + long * 0.56 ); x > - long && x < W + long; x += side * long * 1.14, k ++ ) { const which = ( park.row ?? 0 ) + k * 5 + ( side > 0 ? 3 : 0 ); carShape( x, row, long, greys[ which % 6 ], 0, ROOMY[ which % 7 ] ); }
					if ( art.has( 'cars' ) ) for ( let i = 0, x = long * 0.5; x < W + long; i ++, x += long * 1.9 ) { const size = long * ( 0.62 + ( i * 37 % 10 ) * 0.014 ); shade( x + 5, kerb + walk * 0.95 + 7, size * 1.15, size * 1.1, 0, 0.5 ); art.draw( ctx, `treetop-${ i % 3 }`, x - size / 2, kerb + walk * 0.95 - size / 2, size, size ); }
					const into = park.parked?.good ? Math.min( 1, park.parked.age / 0.25 ) : 0, cx = park.x + ( bay.x - park.x ) * into, cy = y + ( row - y ) * into;
					// (Its headlamps on the road.)
					for ( const side of [ - 0.3, 0.3 ] ) glow( cx + ( park.dir < 0 ? - 1 : 1 ) * long * 0.68, cy + side * wide, long * 0.3, '255,236,190', 0.3 * ( 1 - into ) );
					carShape( cx, cy, long, park.colour, park.dir < 0 ? Math.PI : 0, park.kind );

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
					odd.kind = ROOMY[ Math.floor( random() * 7 ) ];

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
					const left = W / 2 - all / 2 - 8, top = middle() - all / 2 - 8;
					// A car park from above, a bay to a car.
					shade( W / 2, middle() + 10, all * 1.35, all * 1.35, 0, 0.6 );
					ctx.save(); ctx.beginPath(); ctx.roundRect( left, top, all + 16, all + 16, 16 ); ctx.clip();
					road( left, top, all + 16, all + 16 );
					ctx.fillStyle = 'rgba(255,255,255,0.55)';
					const each = all / odd.across;
					for ( let row = 0; row < odd.across; row ++ ) for ( let i = 0; i <= odd.across; i ++ ) ctx.fillRect( W / 2 - all / 2 + i * each - 1, middle() - all / 2 + row * each + each * 0.12, 2, each * 0.76 );
					ctx.restore();
					ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect( left, top, all + 16, all + 16, 16 ); ctx.stroke();
					for ( let i = 0; i < odd.across * odd.across; i ++ ) {

						const { x, y, size } = this.cell( i );
						if ( over && ( i === odd.which || i === odd.wrong ) ) { glow( x, y, size * 0.8, i === odd.which ? '255,214,10' : '255,80,80', 0.7 ); ring( x, y, size * 0.46, i === odd.which ? '#ffd60a' : '#ff5d5d', 4 ); }
						carShape( x, y, size * 0.74, i === odd.which ? odd.other : odd.colour, - Math.PI / 2, odd.kind );

					}
					bar( W / 2 - all / 2, middle() + all / 2 + 13, all, 8, share, share > 0.35 ? [ '#ffb300', '#ffe14d' ] : [ '#ff3d3d', '#ff8a5d' ] );

				},
			},

			// Three lanes seen from above, traffic ahead, and your car going faster than all of it.
			dodge: {
				box() { const top = above() + ( squat() ? 0 : 10 ), h = below() + ( squat() ? 0 : 60 * unit() ) - top, w = Math.min( W - 24, Math.max( 210, h * 0.95 ), 460 ); return { x: W / 2 - w / 2, y: top, w, h, lane: w * 0.28 }; },
				at( lane, box ) { return W / 2 + ( lane - 1 ) * box.lane; },
				long: box => box.lane * 1.02,
				you( box ) { return box.y + box.h - this.long( box ) * 0.72; },
				begin() {

					dodge.lane = dodge.x = dodge.free = 1; dodge.rows = []; dodge.gone = 0; dodge.next = 0.35; dodge.hit = null;
					dodge.paint = [ '#ff3b30', '#ffd60a', '#2f9bff', '#30d158' ][ Math.floor( random() * 4 ) ];

				},
				// A row: one lane or two taken, and always a way through no more than a lane from the last row's.
				row() {

					const n = streak + dodge.rows.length, near = [ 0, 1, 2 ].filter( lane => Math.abs( lane - dodge.free ) < 2 );
					// (More often than not it's your lane that's taken, or there'd be nothing to do.)
					const shut = random() < 0.6, ways = near.filter( lane => ! shut || lane !== dodge.lane ), free = ways[ Math.floor( random() * ways.length ) ];
					const taken = [ 0, 1, 2 ].map( lane => lane !== free ), other = ( free + 1 + Math.floor( random() * 2 ) ) % 3;
					if ( ! ( shut && other === dodge.lane ) && random() > Math.min( 0.75, 0.2 + n * 0.03 ) ) taken[ other ] = false;
					dodge.free = free;
					const KINDS = [ ...ROOMY, 'taxi', 'taxi', 'police', 'postvan' ], PAINTS = [ '#e8e9ea', '#23272c', '#9aa3ab', '#a3242b', '#24507f', '#4f6b52', '#d98b2b', '#efe6d2' ];
					dodge.rows.push( { y: - 0.25, safe: false, passed: false, cars: taken.map( ( on, lane ) => on && { lane, kind: KINDS[ Math.floor( random() * KINDS.length ) ], paint: PAINTS[ Math.floor( random() * PAINTS.length ) ], off: ( random() - 0.5 ) * 0.05 } ).filter( Boolean ) } );

				},
				tap( x, y, time, late ) {

					const before = dodge.lane, to = x < this.at( dodge.lane, this.box() ) ? - 1 : 1;
					dodge.lane = Math.max( 0, Math.min( 2, dodge.lane + to ) );
					if ( hold && time <= hold.at && dodge.lane !== before && ! hold.save.cars.some( car => car.lane === dodge.lane ) ) { hold.save.safe = true; hold = null; dodge.x = dodge.lane; }

				},
				step( dt ) {

					if ( hold || deaf() ) return;
					const box = this.box(), n = streak;
					// (Heights of the road a second, and seconds between rows.)
					dodge.speed = 0.62 * ( 1 + Math.min( n, 40 ) * 0.02 + Math.max( 0, n - 40 ) * 0.005 );
					dodge.gone += dodge.speed * box.h * dt;
					const way = dodge.lane - dodge.x;
					dodge.x += Math.sign( way ) * Math.min( Math.abs( way ), dt * 8.5 );
					if ( ( dodge.next -= dt ) <= 0 ) { this.row(); dodge.next = Math.max( 0.58, 1.15 - n * 0.016 ); }
					const long = this.long( box ), you = this.you( box );
					for ( const row of dodge.rows ) {

						row.y += dodge.speed * dt;
						const y = box.y + row.y * box.h;
						if ( ! row.safe && ! row.passed && Math.abs( y - you ) < long * 0.84 ) for ( const car of row.cars ) if ( Math.abs( car.lane - dodge.x ) < 0.5 ) {

							row.safe = true;
							dodge.hit = { x: this.at( ( car.lane + dodge.x ) / 2, box ), y: ( y + you ) / 2 };
							burst( dodge.hit.x, dodge.hit.y, '#ff9f1a', 14 );
							return crash( row );

						}
						if ( ! row.passed && y > you + long * 0.84 ) { row.passed = true; point(); }

					}
					while ( dodge.rows.length && dodge.rows[ 0 ].y > 1.3 ) dodge.rows.shift();

				},
				draw() {

					const box = this.box(), long = this.long( box ), { x, y, w, h, lane } = box, verge = ( w - lane * 3 ) / 2;
					shade( W / 2, y + h / 2 + 8, w * 1.35, h * 1.3, 0, 0.55 );
					ctx.save(); ctx.beginPath(); ctx.roundRect( x, y, w, h, 16 ); ctx.clip();
					ctx.fillStyle = '#4e7a3c'; ctx.fillRect( x, y, w, h );
					road( x + verge, y, lane * 3, h, 0, dodge.gone );
					for ( const side of [ 0, 1 ] ) { ctx.fillStyle = '#c9c6bd'; ctx.fillRect( side ? x + w - verge : x + verge - 5, y, 5, h ); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect( side ? x + w - verge - 7 : x + verge + 5, y, 2, h ); }
					const dash = h * 0.19, off = dodge.gone % dash;
					ctx.fillStyle = 'rgba(255,255,255,0.72)';
					for ( const i of [ 1, 2 ] ) for ( let at = off - dash; at < h; at += dash ) ctx.fillRect( x + verge + lane * i - 1.5, y + at, 3, dash * 0.45 );
					for ( const row of dodge.rows ) for ( const car of row.cars ) carShape( this.at( car.lane + car.off, box ), y + row.y * h, long, car.paint, - Math.PI / 2, car.kind );
					const you = this.you( box ), at = this.at( dodge.x, box ), lean = ( dodge.lane - dodge.x ) * 0.34;
					for ( const side of [ - 1, 1 ] ) glow( at + side * long * 0.14, you - long * 0.85, long * 0.42, '255,236,190', 0.28 );
					carShape( at, you, long, dodge.paint, - Math.PI / 2 + lean, 'sport' );
					// The trees along both sides, over the kerb.
					const gap = h * 0.36;
					for ( const side of [ 0, 1 ] ) for ( let i = Math.floor( - dodge.gone / gap ) - 1, t = i * gap + dodge.gone; t < h + gap; i ++, t += gap ) {

						const size = Math.max( verge * 1.5, lane * 0.55 ), tx = side ? x + w - verge * 0.3 : x + verge * 0.3, ty = y + t + side * gap * 0.5;
						if ( art.has( 'cars' ) ) { shade( tx + 4, ty + 6, size * 1.15, size * 1.15, 0, 0.5 ); art.draw( ctx, `treetop-${ ( ( i * 2 + side ) % 3 + 3 ) % 3 }`, tx - size / 2, ty - size / 2, size, size ); }
						else { ctx.fillStyle = '#355e2b'; ctx.beginPath(); ctx.arc( tx, ty, size * 0.42, 0, 7 ); ctx.fill(); }

					}
					ctx.restore();
					ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect( x, y, w, h, 16 ); ctx.stroke();

				},
			},

			// Your car from the side on a road above the street, and the road works it has to clear.
			jump: {
				AIR: 0.72,
				long: () => 150 * unit() + 20,
				base: () => squat() ? nextButton().y - 14 : below(),
				here() { return Math.max( this.long() * 0.62, W * 0.2 ); },
				high() { return this.long() * 1.02; },
				// (How wide and tall each is, by the car's length.)
				BLOCKS: { cone: [ 0.25, 0.165 ], drum: [ 0.2, 0.235 ], barrier: [ 0.5, 0.13 ], barricade: [ 0.2, 0.32 ], bricks: [ 0.24, 0.2 ], dumpster: [ 0.44, 0.34 ] },
				begin() { Object.assign( jump, { up: 0, air: 0, blocks: [], gone: 0, next: 0.5, again: 0, roll: 0, hit: null, land: 9 } ); jump.paint = [ '#ff3b30', '#ffd60a', '#2f9bff', '#30d158', '#ff7a1a' ][ Math.floor( random() * 5 ) ]; },
				rise( since ) { const t = since / this.AIR; return t <= 0 || t >= 1 ? 0 : 4 * t * ( 1 - t ) * this.high(); },
				tap( x, y, time, late ) {

					const ago = late > 50 ? Math.min( 0.5, ( hold ? Math.max( 0, hold.at - time ) : late ) / 1000 ) : 0;
					if ( jump.air > 0 ) { if ( jump.air > this.AIR * 0.72 ) jump.again = 1; return; }
					if ( hold && time > hold.at ) return;
					jump.air = Math.max( 0.001, ago );
					if ( hold ) { hold.save.safe = true; hold = null; }
					puff( this.here() - this.long() * 0.3, this.base(), 5 );

				},
				step( dt ) {

					if ( hold || deaf() ) return;
					const long = this.long(), here = this.here(), n = streak;
					jump.speed = long * 3.7 * ( 1 + Math.min( n, 40 ) * 0.014 + Math.max( 0, n - 40 ) * 0.004 );
					jump.gone += jump.speed * dt; jump.roll += jump.speed * dt; jump.land += dt;
					if ( jump.air > 0 && ( jump.air += dt ) >= this.AIR ) { jump.air = jump.again ? 0.001 : 0; jump.again = 0; jump.land = 0; puff( here - long * 0.3, this.base(), 6 ); puff( here + long * 0.3, this.base(), 4 ); }
					jump.up = this.rise( jump.air );
					if ( ( jump.next -= dt ) <= 0 ) {

						const names = Object.keys( this.BLOCKS ), name = names[ Math.floor( random() * Math.min( names.length, 3 + n / 3 ) ) ];
						jump.blocks.push( { name, x: W + long * 0.5, safe: false, passed: false } );
						jump.next = Math.max( 1.02, 1.5 - n * 0.012 ) + random() * 0.75;

					}
					for ( const block of jump.blocks ) {

						block.x -= jump.speed * dt;
						const [ w, h ] = this.BLOCKS[ block.name ];
						// (A little kinder than it looks.)
						if ( ! block.safe && ! block.passed && Math.abs( block.x - here ) < long * ( 0.36 + w * 0.36 ) && jump.up < long * h * 0.8 ) {

							block.safe = true;
							jump.hit = { block };
							burst( here + long * 0.42, this.base() - long * 0.15, '#ff9f1a', 14 );
							return crash( block );

						}
						if ( ! block.passed && block.x < here - long * ( 0.4 + w * 0.5 ) ) { block.passed = true; point(); }

					}
					while ( jump.blocks.length && jump.blocks[ 0 ].x < - long ) jump.blocks.shift();

				},
				draw() {

					const long = this.long(), here = this.here(), base = this.base(), foot = floor(), deep = 16 * unit() + 6;
					// The road it's on, on its posts over the street.
					if ( foot - base > 30 ) {

						const span = long * 2.1;
						for ( let x = - ( jump.gone % span ) - span; x < W + span; x += span ) {

							const post = ctx.createLinearGradient( x - 12, 0, x + 12, 0 );
							post.addColorStop( 0, '#8f8d88' ); post.addColorStop( 0.35, '#b5b2aa' ); post.addColorStop( 1, '#5f5e5b' );
							ctx.fillStyle = post; ctx.fillRect( x - 11, base + deep, 22, foot - base - deep );
							ctx.beginPath(); ctx.moveTo( x - 34, base + deep ); ctx.lineTo( x + 34, base + deep ); ctx.lineTo( x + 11, base + deep + 18 ); ctx.lineTo( x - 11, base + deep + 18 ); ctx.fill();
							shade( x, foot + 2, 70, 14, 0, 0.5 );

						}

					}
					road( 0, base - 7, W, 9, - jump.gone );
					ctx.fillStyle = 'rgba(255,255,255,0.7)'; for ( let x = - ( jump.gone % ( long * 0.8 ) ); x < W; x += long * 0.8 ) ctx.fillRect( x, base - 4, long * 0.36, 2 );
					const side = ctx.createLinearGradient( 0, base, 0, base + deep );
					side.addColorStop( 0, '#c9c6bd' ); side.addColorStop( 0.25, '#a19e97' ); side.addColorStop( 1, '#6c6a66' );
					ctx.fillStyle = side; ctx.fillRect( 0, base + 1, W, deep );
					ctx.fillStyle = 'rgba(0,0,0,0.25)'; for ( let x = - ( jump.gone % ( long * 1.05 ) ); x < W; x += long * 1.05 ) ctx.fillRect( x, base + 1, 1.5, deep );
					for ( const { name, x } of jump.blocks ) {

						const [ w, h ] = this.BLOCKS[ name ];
						shade( x, base - 2, long * w * 1.35, long * 0.09, 0, 0.6 );
						if ( art.has( 'jump' ) ) { const high = long * w * art.tall( `block-${ name }` ); art.draw( ctx, `block-${ name }`, x - long * w / 2, base - high + 1, long * w, high ); }
						else { ctx.fillStyle = name === 'dumpster' ? '#2c6b4b' : '#ff7a1a'; ctx.fillRect( x - long * w / 2, base - long * h, long * w, long * h ); ctx.fillStyle = '#ffffff'; ctx.fillRect( x - long * w / 2, base - long * h * 0.65, long * w, long * h * 0.25 ); }

					}
					// The car: its nose up as it leaves, down as it lands, and low on its springs for a moment.
					const t = jump.air / this.AIR, lean = jump.air > 0 ? - 0.2 * Math.cos( t * Math.PI ) : 0, sink = jump.land < 0.25 ? Math.sin( jump.land / 0.25 * Math.PI ) * long * 0.018 : 0;
					const y = base - jump.up + sink, high = long * ( art.has( 'jump' ) ? art.tall( 'side-sport' ) : 0.28 );
					shade( here, base - 2, long * ( 1.15 - 0.35 * jump.up / this.high() ), long * 0.11, 0, 0.7 * ( 1 - 0.6 * jump.up / this.high() ) );
					if ( jump.air > 0 ) for ( let i = 1; i < 4; i ++ ) glow( here - long * ( 0.42 + i * 0.13 ), base - this.rise( jump.air - i * 0.035 ) - high * 0.35, long * 0.1, '255,120,40', 0.34 - i * 0.08 );
					ctx.save(); ctx.translate( here, y - high * 0.4 ); ctx.rotate( lean );
					if ( art.has( 'jump' ) ) {

						ctx.drawImage( art.tinted( 'side-sport', jump.paint ), - long / 2, - high * 0.6, long, high );
						// (Its wheels blur round.)
						ctx.strokeStyle = 'rgba(225,230,235,0.5)'; ctx.lineWidth = 1.2;
						for ( const wheel of [ - 0.338, 0.33 ] ) for ( let i = 0; i < 3; i ++ ) { const a = jump.roll / ( long * 0.075 ) + i * 2.09; ctx.beginPath(); ctx.arc( long * wheel, high * 0.155, long * 0.05, a, a + 0.7 ); ctx.stroke(); }

					} else {

						ctx.fillStyle = jump.paint; ctx.beginPath(); ctx.roundRect( - long / 2, - high * 0.25, long, high * 0.5, high * 0.2 ); ctx.fill();
						ctx.fillStyle = '#10161f'; ctx.beginPath(); ctx.roundRect( - long * 0.2, - high * 0.6, long * 0.42, high * 0.4, high * 0.18 ); ctx.fill();
						for ( const wheel of [ - 0.33, 0.33 ] ) { ctx.beginPath(); ctx.arc( long * wheel, high * 0.18, high * 0.24, 0, 7 ); ctx.fill(); }

					}
					ctx.restore();
					glow( here + long * 0.52, y - high * 0.42, long * 0.2, '255,240,200', 0.4 );

				},
			},

			// A rev counter: change up while the needle's in the green, a little less of it each time.
			gears: {
				radius: () => space() * 0.46,
				angle: x => ( 0.75 + x * 1.5 ) * Math.PI,
				begin() { gears.x = 0; gears.flash = gears.miss = 0; this.next( 0.1 ); },
				next( from ) {

					const n = streak, half = Math.max( 0.03, 0.095 * Math.pow( 0.955, n ) );
					gears.zone = { x: 0.6 + random() * ( 0.3 - half ), half };
					gears.rate = 0.42 * ( 1 + Math.min( n, 40 ) * 0.035 + Math.max( 0, n - 40 ) * 0.008 );
					gears.drop = gears.x; gears.x = from; gears.trail = []; gears.born = now();

				},
				tap( x, y, time, late ) {

					if ( late > 50 && time < gears.born ) return;
					const at = late > 50 && late < 5000 ? then( gears, time )[ 1 ] : gears.x;
					if ( Math.abs( at - gears.zone.x ) > gears.zone.half + 0.008 ) { gears.x = at; gears.miss = 1; return end(); }
					const a = this.angle( gears.x ), r = this.radius() * 0.8;
					burst( W / 2 + Math.cos( a ) * r, middle() + Math.sin( a ) * r, '#30d158', 8 );
					point(); gears.flash = 1;
					this.next( 0.16 + random() * 0.1 );

				},
				step( dt ) {

					gears.flash = Math.max( 0, gears.flash - dt * 2.4 );
					gears.drop += ( gears.x - gears.drop ) * Math.min( 1, dt * 22 );
					if ( deaf() ) return;
					gears.x += gears.rate * dt;
					if ( gears.x >= 1 ) { gears.x = gears.drop = 1; gears.miss = 1; return end(); }
					remember( gears );

				},
				draw() {

					const r = this.radius(), x = W / 2, y = middle(), { zone } = gears;
					const arc = ( from, to, at, width, colour ) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); ctx.arc( x, y, r * at, this.angle( from ), this.angle( to ) ); ctx.stroke(); };
					shade( x, y + r * 0.12, r * 2.9, r * 2.9, 0, 0.7 );
					if ( art.has( 'gears' ) ) art.draw( ctx, 'dial', x - r * 1.05, y - r * 1.05, r * 2.1, r * 2.1 );
					else { ctx.fillStyle = '#11151a'; ctx.beginPath(); ctx.arc( x, y, r, 0, 7 ); ctx.fill(); ring( x, y, r, '#c9ced3', r * 0.05 ); }
					if ( gears.flash > 0 ) glow( x, y, r * 1.1, '48,209,88', gears.flash * 0.35 );
					if ( gears.miss && over ) glow( x, y, r * 1.1, '255,50,40', 0.4 );
					arc( 0, 1, 0.84, r * 0.02, 'rgba(255,255,255,0.22)' );
					arc( 0.93, 1, 0.8, r * 0.09, '#e5322b' );
					arc( zone.x - zone.half, zone.x + zone.half, 0.8, r * 0.13, 'rgba(48,209,88,0.3)' );
					arc( zone.x - zone.half, zone.x + zone.half, 0.8, r * 0.085, '#30d158' );
					// The marks, 0 to 8 thousand.
					ctx.font = `700 ${ Math.round( r * 0.13 ) }px system-ui, sans-serif`;
					for ( let i = 0; i <= 40; i ++ ) {

						const a = this.angle( i / 40 ), big = i % 5 === 0, c = Math.cos( a ), d = Math.sin( a );
						ctx.strokeStyle = i > 36 ? '#ff6a5e' : big ? '#ffffff' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = r * ( big ? 0.018 : 0.009 );
						ctx.beginPath(); ctx.moveTo( x + c * r * 0.86, y + d * r * 0.86 ); ctx.lineTo( x + c * r * ( big ? 0.75 : 0.8 ), y + d * r * ( big ? 0.75 : 0.8 ) ); ctx.stroke();
						if ( big ) { ctx.fillStyle = i > 36 ? '#ff6a5e' : '#ffffff'; ctx.fillText( String( i / 5 ), x + c * r * 0.62, y + d * r * 0.62 ); }

					}
					ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = `600 ${ Math.round( r * 0.07 ) }px system-ui, sans-serif`; ctx.fillText( 'x1000 rpm', x, y - r * 0.3 );
					const inside = gears.x > zone.x - zone.half && gears.x < zone.x + zone.half && ! over;
					ctx.fillStyle = inside ? '#4dff88' : '#ffd60a'; ctx.font = `800 ${ Math.round( r * 0.3 ) }px system-ui, sans-serif`; ctx.fillText( String( streak % 8 + 1 ), x, y + r * 0.56 );
					ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = `600 ${ Math.round( r * 0.075 ) }px system-ui, sans-serif`; ctx.fillText( 'GEAR', x, y + r * 0.78 );
					// The needle, and where it's just been.
					const a = this.angle( gears.drop ), needle = ( turn, strength ) => {

						ctx.save(); ctx.translate( x, y ); ctx.rotate( turn ); ctx.globalAlpha = strength;
						ctx.fillStyle = '#ff4a30'; ctx.beginPath(); ctx.moveTo( - r * 0.16, - r * 0.028 ); ctx.lineTo( r * 0.83, - r * 0.008 ); ctx.lineTo( r * 0.83, r * 0.008 ); ctx.lineTo( - r * 0.16, r * 0.028 ); ctx.fill();
						ctx.restore();

					};
					for ( let i = 3; i > 0; i -- ) needle( a - i * 0.035, 0.12 );
					shade( x + Math.cos( a ) * r * 0.42, y + Math.sin( a ) * r * 0.42 + r * 0.04, r * 0.9, r * 0.1, a, 0.5 );
					needle( a, 1 );
					glow( x + Math.cos( a ) * r * 0.8, y + Math.sin( a ) * r * 0.8, r * 0.14, '255,90,50', 0.6 );
					if ( art.has( 'gears' ) ) art.draw( ctx, 'hub', x - r * 0.12, y - r * 0.12, r * 0.24, r * 0.24 );
					else { ctx.fillStyle = '#c9ced3'; ctx.beginPath(); ctx.arc( x, y, r * 0.1, 0, 7 ); ctx.fill(); }

				},
			},

		};

		// A bar with some of it filled.
		function bar( x, y, w, h, share, colours ) {

			ctx.fillStyle = 'rgba(4,8,16,0.55)'; ctx.beginPath(); ctx.roundRect( x, y, w, h, h / 2 ); ctx.fill();
			if ( share <= 0 ) return;
			const fill = ctx.createLinearGradient( x, 0, x + w, 0 );
			fill.addColorStop( 0, colours[ 0 ] ); fill.addColorStop( 1, colours[ 1 ] );
			ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect( x + 1, y + 1, Math.max( h - 2, ( w - 2 ) * share ), h - 2, h / 2 ); ctx.fill();
			ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect( x + h / 2, y + 2, Math.max( 0, w * share - h ), Math.max( 1, h * 0.18 ) );

		}

		function puff( x, y, count ) { for ( let i = 0; i < count; i ++ ) puffs.push( { x: x + ( random() - 0.5 ) * 30 * unit(), y, vx: - 40 - random() * 120, vy: - random() * 70, age: 0 } ); }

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
				for ( let i = 0; i < 10; i ++ ) puffs.push( { x: thing.x + ( random() - 0.5 ) * thing.r, y: thing.y + ( random() - 0.5 ) * thing.r, vx: ( random() - 0.5 ) * 320, vy: ( random() - 0.7 ) * 260, age: 0, colour: thing.colour ?? CONFETTI[ i % 5 ], turn: random() * 6, spin: ( random() - 0.5 ) * 16 } );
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
			thing.squash = 1;
			rings.push( { x: thing.x, y: thing.y, age: 0 } );
			// Another thing joins in as you get going: up to four (three on a small screen).
			const most = W < 520 ? 3 : 4;
			if ( things.length < most && streak >= things.length * 6 ) spawn( KINDS[ things.length % KINDS.length ] );

		}

		function step( dt ) {

			const g = gravity(), ground = floor();
			pop = Math.max( 0, pop - dt * 4 );
			for ( const scrap of scraps ) { scrap.age += dt; scrap.vy += g * 0.9 * dt; scrap.x += scrap.vx * dt; scrap.y += scrap.vy * dt; scrap.turn += scrap.spin * dt; }
			while ( scraps.length && scraps[ 0 ].age > 1.6 ) scraps.shift();
			for ( const thing of things ) if ( thing.squash ) thing.squash = Math.max( 0, thing.squash - dt * 5 );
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
			for ( const puff of puffs ) { puff.age += dt; puff.x += puff.vx * dt; puff.y += puff.vy * dt; puff.vy += ( puff.colour ? 420 : 40 ) * dt; puff.turn += puff.spin * dt; }
			for ( const ring of rings ) ring.age += dt;
			while ( puffs.length && puffs[ 0 ].age > 0.6 ) puffs.shift();
			while ( rings.length && rings[ 0 ].age > 0.4 ) rings.shift();
			shown += ( ( ready ? 1 : progress ) - shown ) * Math.min( 1, dt * 3 );

		}

		function drawThing( thing ) {

			const { r, kind } = thing;
			ctx.save();
			ctx.translate( thing.x, thing.y );
			// (Flattened for a moment by the tap that sends it up.)
			if ( thing.squash ) ctx.scale( 1 + thing.squash * 0.16, 1 - thing.squash * 0.16 );
			ctx.rotate( thing.turn );
			if ( art.has( 'air' ) ) {

				if ( kind === 'balloon' ) {

					const string = at => r * 0.16 * Math.sin( ( thing.sway ?? 0 ) * 2 + at );
					ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.3;
					ctx.beginPath(); ctx.moveTo( 0, r * 1.12 ); ctx.bezierCurveTo( string( 0 ), r * 1.5, string( 2 ), r * 1.9, string( 4 ), r * 2.4 ); ctx.stroke();
					ctx.drawImage( art.tinted( 'balloon', thing.colour ), - r * 1.16, - r * 1.16, r * 2.32, r * 2.32 );

				} else if ( kind === 'ball' ) {

					// It turns; the light on it stays where the sun is.
					art.draw( ctx, 'ball', - r * 1.03, - r * 1.03, r * 2.06, r * 2.06 );
					ctx.rotate( - thing.turn );
					const light = ctx.createRadialGradient( - r * 0.35, - r * 0.45, r * 0.1, - r * 0.1, - r * 0.1, r * 1.05 );
					light.addColorStop( 0, 'rgba(255,255,255,0.3)' ); light.addColorStop( 0.35, 'rgba(255,255,255,0)' ); light.addColorStop( 0.7, 'rgba(10,20,50,0.05)' ); light.addColorStop( 1, 'rgba(10,20,50,0.4)' );
					ctx.fillStyle = light; ctx.beginPath(); ctx.arc( 0, 0, r, 0, 7 ); ctx.fill();

				} else art.draw( ctx, kind, - r * 1.03, - r * 1.03, r * 2.06, r * 2.06 );

			} else if ( kind === 'balloon' ) {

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

		// The sky and the city behind the game, drawn to canvases of their own and only again as the load moves on:
		// night turning to morning, and each tower rising when the load reaches its turn.
		const back = { sky: canvasOf( 1, 1 ), city: canvasOf( 1, 1 ), at: '' };
		const stars = Array.from( { length: 70 }, ( _, i ) => ( { x: ( i * 0.618 + 0.13 ) % 1, y: ( i * 0.377 ) % 0.62, r: 0.5 + ( i * 7 % 10 ) * 0.09 } ) );
		const mixed = ( a, b, day ) => `rgb(${ a.map( ( v, i ) => Math.round( v + ( b[ i ] - v ) * day ) ).join() })`;

		function paintSky( on ) {

			const ground = floor(), day = shown;
			const sky = on.createLinearGradient( 0, 0, 0, ground );
			sky.addColorStop( 0, mixed( [ 5, 9, 24 ], [ 38, 96, 170 ], day ) );
			sky.addColorStop( 0.55, mixed( [ 16, 28, 56 ], [ 132, 172, 214 ], day ) );
			sky.addColorStop( 0.86, mixed( [ 42, 48, 84 ], [ 255, 205, 158 ], day ) );
			sky.addColorStop( 1, mixed( [ 74, 62, 92 ], [ 255, 178, 122 ], day ) );
			on.fillStyle = sky; on.fillRect( 0, 0, W, H );
			for ( const star of stars ) { on.globalAlpha = Math.max( 0, 0.8 - day * 1.6 ) * star.r; on.fillStyle = '#ffffff'; on.beginPath(); on.arc( star.x * W, star.y * ground, star.r * 1.2, 0, 7 ); on.fill(); }
			on.globalAlpha = 1;
			// The sun, coming up behind the towers.
			const sx = W * 0.72, sy = ground * ( 1.02 - 0.42 * day ), r = Math.max( W, H ) * 0.55, sun = on.createRadialGradient( sx, sy, 0, sx, sy, r );
			sun.addColorStop( 0, `rgba(255,244,214,${ 0.95 * day })` ); sun.addColorStop( 0.045, `rgba(255,236,190,${ 0.9 * day })` ); sun.addColorStop( 0.07, `rgba(255,205,140,${ 0.42 * day })` ); sun.addColorStop( 0.35, `rgba(255,180,120,${ 0.16 * day })` ); sun.addColorStop( 1, 'rgba(255,170,110,0)' );
			on.fillStyle = sun; on.fillRect( 0, 0, W, H );

		}

		function paintCity( on ) {

			const u = unit(), ground = floor(), rich = art.has( 'scene' ), dark = 1 - shown;
			// A far row in the haze, then the towers.
			for ( let i = 0; i < 34; i ++ ) {

				const grown = Math.max( 0, Math.min( 1, ( shown - ( i * 7 % 10 ) * 0.06 ) / 0.2 ) );
				if ( ! grown ) continue;
				const w = W * ( 0.022 + ( i * 13 % 7 ) * 0.004 ) + 6, h = ground * ( 0.1 + ( i * 29 % 17 ) * 0.014 ) * grown;
				on.fillStyle = mixed( [ 30, 38, 68 ], [ 176, 170, 178 ], shown ); on.globalAlpha = 0.6; on.fillRect( i / 33 * W - w / 2, ground - h, w, h );

			}
			on.globalAlpha = 1;
			for ( const tower of towers ) {

				const grown = Math.max( 0, Math.min( 1, ( shown - tower.at ) / 0.15 ) );
				if ( grown <= 0 ) continue;
				const eased = 1 - ( 1 - grown ) * ( 1 - grown );
				const w = tower.w * W + 10, full = tower.h * ground * 0.8, h = full * eased, x = tower.x * W - w / 2;
				if ( rich ) {

					// The picture nearest its height: as much of it as there's height for, from its top down.
					const which = full / w > 3.4 ? [ 2, 0, 4, 5 ][ Math.floor( tower.shade * 4 ) ] : full / w > 1.9 ? [ 5, 7, 3, 4 ][ Math.floor( tower.shade * 4 ) ] : [ 1, 6, 3, 1 ][ Math.floor( tower.shade * 4 ) ];
					const name = `tower-${ which }`, tall = art.tall( name ) * w, wide = tall < full ? full / tall : 1, show = Math.min( 1, h / ( tall * wide ) );
					const at = x - w * ( wide - 1 ) / 2;
					art.draw( on, name, at, ground - h, w * wide, h, 0, 1, 0, show );
					// Night on it, its rooms lit; or the morning's warmth.
					on.globalCompositeOperation = 'source-atop';
					on.globalAlpha = 0.16 + 0.64 * dark; on.fillStyle = mixed( [ 9, 15, 36 ], [ 214, 168, 140 ], shown ); on.fillRect( at, ground - h, w * wide, h );
					on.globalCompositeOperation = 'source-over';
					on.globalAlpha = Math.max( 0.05, Math.min( 1, dark * 1.5 - 0.35 ) ) * ( 0.5 + tower.lit * 0.5 );
					art.draw( on, `night-${ which }`, at, ground - h, w * wide, h, 0, 1, 0, show );
					on.globalAlpha = 1;
					continue;

				}
				const tone = 16 + tower.shade * 16;
				on.fillStyle = `rgb(${ tone },${ tone + 8 },${ tone + 20 })`;
				on.fillRect( x, ground - h, w, h );
				if ( tower.lit > 0.35 ) {

					on.fillStyle = 'rgba(255,214,120,0.55)';
					const step = 9 * u + 3;
					for ( let wy = ground - h + step; wy < ground - step; wy += step * 1.6 ) for ( let wx = x + 4; wx < x + w - 6; wx += step ) if ( ( ( wx * 13 + wy * 7 + tower.lit * 97 ) | 0 ) % 3 ) on.fillRect( wx, wy, step * 0.45, step * 0.6 );

				}

			}
			// Haze lying in the streets.
			const haze = on.createLinearGradient( 0, ground * 0.55, 0, ground ), tint = shown > 0.5 ? '255,206,168' : '70,84,130';
			haze.addColorStop( 0, `rgba(${ tint },0)` ); haze.addColorStop( 1, `rgba(${ tint },0.5)` );
			on.fillStyle = haze; on.fillRect( 0, ground * 0.55, W, ground * 0.45 );
			// Street trees, the sidewalk and the road along the bottom.
			if ( rich ) for ( let i = 0, x = 30 * u; x < W; i ++, x += ( 92 + ( i * 37 % 50 ) ) * u + 26 ) {

				const name = `tree-${ i % 5 === 3 ? 1 : i % 2 * 2 }`, w = ( 58 + ( i * 23 % 20 ) ) * u + 12, h = w * art.tall( name );
				art.draw( on, name, x - w / 2, ground - 4 - h, w, h );

			}
			if ( rich && dark > 0.02 ) { on.globalCompositeOperation = 'source-atop'; const dusk = on.createLinearGradient( 0, ground - 130 * u - 30, 0, ground - 60 * u ); dusk.addColorStop( 0, 'rgba(9,15,36,0)' ); dusk.addColorStop( 1, `rgba(9,15,36,${ 0.5 * dark })` ); on.fillStyle = dusk; on.fillRect( 0, ground - 130 * u - 30, W, 130 * u + 30 ); on.globalCompositeOperation = 'source-over'; }
			if ( rich ) { on.fillStyle = on.createPattern( art.piece( 'asphalt' ), 'repeat' ); on.fillRect( 0, ground, W, H - ground ); } else { on.fillStyle = '#22272e'; on.fillRect( 0, ground, W, H - ground ); }
			const wet = on.createLinearGradient( 0, ground, 0, H );
			wet.addColorStop( 0, `rgba(255,190,140,${ 0.05 + 0.2 * shown })` ); wet.addColorStop( 0.5, 'rgba(0,0,0,0.1)' ); wet.addColorStop( 1, 'rgba(0,0,0,0.5)' );
			on.fillStyle = wet; on.fillRect( 0, ground, W, H - ground );
			on.fillStyle = mixed( [ 92, 96, 108 ], [ 214, 205, 192 ], shown ); on.fillRect( 0, ground - 5, W, 6 );
			on.fillStyle = mixed( [ 52, 55, 64 ], [ 140, 132, 124 ], shown ); on.fillRect( 0, ground + 1, W, 4 );
			on.fillStyle = '#e9b949';
			for ( let x = 20; x < W; x += 70 * u + 30 ) on.fillRect( x, ground + ( H - ground ) * 0.52 - 2, 34 * u + 12, 3.5 );

		}

		function scenery() {

			if ( ! back.sky || ! back.city ) { paintSky( ctx ); paintCity( ctx ); return; }
			const want = `${ W } ${ H } ${ ratio } ${ art.changed } ${ Math.round( shown * 250 ) }`;
			if ( back.at !== want ) {

				back.at = want;
				for ( const [ layer, scale, paint ] of [ [ back.sky, ratio / 2, paintSky ], [ back.city, ratio, paintCity ] ] ) {

					const w = Math.max( 1, Math.round( W * scale ) ), h = Math.max( 1, Math.round( H * scale ) );
					if ( layer.width !== w || layer.height !== h ) { layer.width = w; layer.height = h; }
					const on = layer.getContext( '2d' );
					on.setTransform( scale, 0, 0, scale, 0, 0 );
					if ( layer === back.city ) on.clearRect( 0, 0, W, H );
					paint( on );

				}

			}
			ctx.drawImage( back.sky, 0, 0, W, H );
			if ( art.has( 'scene' ) ) for ( let i = 0; i < 5; i ++ ) {

				// Clouds going over, slowly.
				const w = ( 260 + i * 47 % 120 ) * ( unit() + 0.35 ), x = ( ( i * 0.237 + now() / 1000 * ( 0.0035 + i * 0.0007 ) ) % 1.3 - 0.15 ) * ( W + w ) - w / 2;
				ctx.globalAlpha = 0.16 + 0.7 * shown;
				art.draw( ctx, `cloud-${ i % 3 }`, x, floor() * ( 0.08 + ( i * 0.37 % 1 ) * 0.4 ), w, w * 0.316 );

			}
			ctx.globalAlpha = 1;
			ctx.drawImage( back.city, 0, 0, W, H );

		}

		function draw() {

			const u = unit(), ground = floor();
			ctx.setTransform( ratio, 0, 0, ratio, 0, 0 );
			ctx.imageSmoothingQuality = 'high';
			scenery();

			// The score: big and faint behind the things in the air, along the top for the others.
			const { name, hint, unit: counted } = GAMES[ mode ], board = boards[ mode ], first = board?.top?.[ 0 ];
			const best = bests[ mode ] ?? 0, narrow = W < 900;
			ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
			const flying = FLYING.has( mode );
			if ( flying ) {

				const big = Math.round( 170 * u * ( 1 + pop * 0.12 ) ), faint = ctx.createLinearGradient( 0, H * 0.42 - big / 2, 0, H * 0.42 + big / 2 );
				faint.addColorStop( 0, `rgba(255,255,255,${ 0.5 + pop * 0.3 })` ); faint.addColorStop( 1, `rgba(255,255,255,${ 0.12 + pop * 0.2 })` );
				ctx.fillStyle = faint;
				ctx.font = `800 ${ big }px system-ui, sans-serif`;
				ctx.fillText( String( streak ), W / 2, H * 0.42 );

			}
			const aside = squat() && ( mode === 'lights' || mode === 'odd' || mode === 'dodge' || mode === 'gears' );
			if ( ! flying ) BOARD[ mode ].draw();
			ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
			const lineY = flying ? H * 0.42 + 105 * u : aside ? middle() - 12 : 118 + notch;
			const lineX = aside ? ( W - space() ) / 4 : W / 2, lineW = aside ? ( W - space() ) / 2 - 24 : W - 24;
			ctx.font = `600 ${ flying ? Math.round( 15 * u + 6 ) : 16 }px system-ui, sans-serif`;
			const words = played ? `${ flying ? '' : `${ streak } ` }${ counted }${ best ? `  ·  your best ${ best }` : '' }` : hint;
			// (A pane behind the words, so they read on any sky.)
			const wordsW = Math.min( lineW, Math.max( ctx.measureText( words ).width, narrow && first ? 190 : 0 ) + 30 );
			pane( lineX - wordsW / 2, lineY - 17, wordsW, narrow && first ? 58 : 34, 17, 0.5, false );
			ctx.fillStyle = '#ffffff';
			ctx.fillText( words, lineX, lineY + 1, lineW - 20 );
			if ( narrow && first ) {

				ctx.fillStyle = '#ffd60a'; ctx.font = '600 14px system-ui, sans-serif';
				ctx.fillText( `All-time best ${ first.score }  ·  ${ first.name }`, lineX, lineY + 24, lineW - 20 );

			}

			for ( const thing of things ) {

				if ( thing.down ) continue;
				if ( mode === 'targets' ) {

					// Its ring runs down as its time does.
					const share = Math.max( 0, thing.life / thing.full );
					const urgent = share > 0.35 ? [ '#ffd60a', '255,214,10' ] : [ '#ff5d5d', '255,80,70' ], grow = Math.min( 1, ( thing.age ?? 1 ) / 0.14 );
					shade( thing.x, thing.y, thing.r * 3.3, thing.r * 3.3, 0, 0.5 );
					glow( thing.x, thing.y, thing.r * 2, urgent[ 1 ], 0.3 );
					ctx.fillStyle = 'rgba(10,18,34,0.5)'; ctx.beginPath(); ctx.arc( thing.x, thing.y, thing.r * 1.35, 0, 7 ); ctx.fill();
					ring( thing.x, thing.y, thing.r * 1.35, 'rgba(255,255,255,0.2)', 6 * u + 2 );
					ctx.strokeStyle = urgent[ 0 ]; ctx.lineWidth = 6 * u + 2; ctx.lineCap = 'round';
					ctx.beginPath(); ctx.arc( thing.x, thing.y, thing.r * 1.35, - Math.PI / 2, - Math.PI / 2 + Math.max( 0.001, share ) * Math.PI * 2 ); ctx.stroke(); ctx.lineCap = 'butt';
					if ( grow < 1 ) { ctx.save(); ctx.translate( thing.x, thing.y ); ctx.scale( grow, grow ); ctx.translate( - thing.x, - thing.y ); drawThing( thing ); ctx.restore(); continue; }

				} else if ( mode === 'keepup' ) {

					// Its shadow on the road, smaller the higher it is.
					const high = Math.max( 0, Math.min( 1, ( ground - thing.y ) / ground ) );
					ctx.fillStyle = `rgba(0,0,0,${ 0.35 * ( 1 - high ) })`;
					ctx.beginPath(); ctx.ellipse( thing.x, ground + 8 * u, thing.r * ( 1 - high * 0.6 ), thing.r * 0.18 * ( 1 - high * 0.6 ), 0, 0, 7 ); ctx.fill();

				}
				drawThing( thing );

			}
			for ( const scrap of scraps ) {

				ctx.save(); ctx.translate( scrap.x, scrap.y ); ctx.rotate( scrap.turn ); ctx.globalAlpha = Math.min( 1, ( 1.6 - scrap.age ) * 3 );
				BOARD.stack.slab( 0, scrap.w, - BOARD.stack.tall() / 2, scrap ); ctx.restore();

			}
			const smoke = soft( '222,214,204' );
			for ( const puff of puffs ) {

				const left = Math.max( 0, 1 - puff.age / 0.6 );
				if ( puff.colour ) {

					// A scrap of what it was, turning as it falls.
					const size = ( 9 + ( Math.abs( puff.spin ?? 0 ) % 5 ) ) * u + 2;
					ctx.save(); ctx.translate( puff.x, puff.y ); ctx.rotate( puff.turn ?? 0 ); ctx.scale( 1, Math.cos( puff.age * 9 + ( puff.turn ?? 0 ) ) * 0.7 + 0.3 );
					ctx.globalAlpha = Math.min( 1, left * 2 ); ctx.fillStyle = puff.colour; ctx.beginPath(); ctx.roundRect( - size / 2, - size * 0.32, size, size * 0.64, size * 0.14 ); ctx.fill(); ctx.restore();

				} else if ( smoke ) { const size = ( 26 + puff.age * 130 ) * u; ctx.globalAlpha = left * 0.55; ctx.drawImage( smoke, puff.x - size / 2, puff.y - size / 2, size, size ); ctx.globalAlpha = 1; }

			}
			for ( const spread of rings ) {

				const left = Math.max( 0, 1 - spread.age / 0.4 ), r = ( spread.miss ? 10 : 30 ) * u + spread.age * 200 * u;
				if ( ! spread.miss ) glow( spread.x, spread.y, r * 1.5, '255,220,120', left * 0.5 );
				ring( spread.x, spread.y, r, spread.miss ? `rgba(255,255,255,${ 0.35 * left })` : `rgba(255,224,90,${ 0.95 * left })`, spread.miss ? 2 : 1 + 5 * left );

			}

			if ( ! narrow ) drawBoard( 24, 96 + notch, 236, 5 );
			if ( over && over.wait > 1 ) {

				// How the run went, till the next.
				const rows = narrow ? Math.min( 3, board?.top?.length ?? 0 ) : 0, w = Math.min( 330, W - 40 ), h = 104 + ( rows ? 46 + rows * 26 + 24 : 0 ), y = Math.max( 150 + notch, H * 0.42 - h / 2 );
				pane( W / 2 - w / 2, y, w, h, 18, 0.95 );
				if ( over.record ) glow( W / 2, y + 36, 90, '255,200,60', 0.35 + 0.1 * Math.sin( now() / 160 ) );
				ctx.fillStyle = '#ffd60a'; ctx.font = '800 34px system-ui, sans-serif'; ctx.fillText( `${ over.score }`, W / 2, y + 34 );
				ctx.fillStyle = '#ffffff'; ctx.font = '600 16px system-ui, sans-serif';
				ctx.fillText( over.record ? `${ counted }: your new best!` : `${ counted }  ·  your best ${ best }`, W / 2, y + 66 );
				ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '13px system-ui, sans-serif'; ctx.fillText( 'Tap to go again', W / 2, y + 88 );
				if ( rows ) drawBoard( W / 2 - w / 2 + 12, y + 100, w - 24, rows, false );

			}
			ctx.textAlign = 'center';
			const button = nextButton();
			pane( button.x, button.y, button.w, button.h, 13, 0.9 );
			ctx.fillStyle = '#ffffff'; ctx.font = '700 15px system-ui, sans-serif'; ctx.fillText( 'Next game ›', button.x + button.w / 2, button.y + button.h / 2 + 1 );
			const wide = ctx.measureText( name ).width + 28;
			pane( 12, button.y, wide, button.h, 13, 0.9 );
			ctx.fillStyle = '#ffd60a'; ctx.fillText( name, 12 + wide / 2, button.y + button.h / 2 + 1 );

			// How the city's coming along, across the top.
			const shadeTop = ctx.createLinearGradient( 0, 0, 0, 96 + notch );
			shadeTop.addColorStop( 0, 'rgba(5,10,22,0.6)' ); shadeTop.addColorStop( 1, 'rgba(5,10,22,0)' );
			ctx.fillStyle = shadeTop; ctx.fillRect( 0, 0, W, 96 + notch );
			const barW = Math.min( 420, W - 48 ), barX = ( W - barW ) / 2, barY = 54 + notch;
			ctx.fillStyle = 'rgba(255,255,255,0.92)';
			ctx.font = '600 15px system-ui, sans-serif';
			ctx.fillText( ready ? `${ city } is ready` : `Building ${ city }…  ${ Math.round( shown * 100 ) }%`, W / 2, 30 + notch );
			bar( barX, barY - 5, barW, 10, shown, [ '#ff9f1a', '#ffe14d' ] );
			if ( ! ready ) glow( barX + barW * shown, barY, 16, '255,225,120', 0.7 );
			if ( label && ! ready ) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '13px system-ui, sans-serif'; ctx.fillText( label, W / 2, barY + 20 ); }

		}

		// This game's all-time bests, and where you are on them.
		function drawBoard( x, y, w, most, back = true ) {

			const board = boards[ mode ];
			if ( ! board ) return;
			const rows = board.top.slice( 0, most ), me = board.me;
			const below = me && me.rank > rows.length;
			if ( back ) { pane( x, y, w, 46 + Math.max( 1, rows.length ) * 26 + ( below ? 26 : 0 ), 14, 0.72 ); }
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
				wantArt();
				begin();
				last = now(); frame( tick );

			},
			size, tap,
			progress( value, text ) { progress = Math.max( progress, value ); label = text || label; },
			// The boards ({ [ game ]: { top: [ { name, score } ], total, me } }): your own best there too, set
			// on another device perhaps.
			boards( next ) { boards = next; for ( const id of ORDER ) if ( next[ id ]?.me?.score > ( bests[ id ] ?? 0 ) ) bests[ id ] = next[ id ].me.score; },
			beat() { heard = now(); if ( hold ) { hold = null; end(); } },
			ready() { ready = true; readyAt = now(); },
			stop() { running = false; },
			// (For the tests: what's in play.)
			look: () => ( { mode, streak, over, bests, things, stack, lights, park, odd, dodge, jump, gears, here: BOARD.jump.here(), hopes: BOARD.jump.long(), floor: floor(), next: nextButton(), lamp: i => BOARD.lights.lamp( i ), cell: i => BOARD.odd.cell( i ), long: BOARD.park.long() } ),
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
