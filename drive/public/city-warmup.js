// Keep-it-up: the little game City Drive shows while a city is built. Tap the things to keep them
// in the air; a skyline grows behind them as the city loads. Nothing ends it: a dropped one comes
// back, and when the city's ready the page offers its Enter button while the game carries on.
//
// It runs in a worker on an OffscreenCanvas where the browser can, because building a city keeps
// the page's own thread busy for seconds at a time: here the things keep falling smoothly all the
// same. A tap that reaches us late (the page was busy) is judged against where the thing was when
// the finger came down, from a short history, so it still counts.
//
// The page talks to it with messages: { canvas, width, height, ratio, top, best, city }, { size },
// { tap: [ x, y ], at }, { progress, label }, { ready }, { stop }. It answers { best } when the
// record is beaten.
( function () {

	const inWorker = typeof document === 'undefined';
	const now = () => performance.timeOrigin + performance.now();

	function createGame( canvas, post ) {

		const ctx = canvas.getContext( '2d' );
		let W = 800, H = 600, ratio = 1, notch = 0;
		let best = 0, streak = 0, total = 0, city = 'the city';
		// Which game: 'keepup' (tap things to keep them in the air), 'balloons' (pop them before they
		// float away) or 'targets' (tap each before its ring runs out).
		let mode = 'keepup';
		const HINTS = { keepup: 'Tap them to keep them in the air', balloons: 'Pop the balloons before they get away', targets: 'Tap each one before its ring runs out' };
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
				thing.vx = 0; thing.vy = - ( 150 + Math.min( total, 60 ) * 3 + random() * 60 ) * ( H / 700 );
				thing.sway = random() * 6; thing.turn = 0; thing.spin = 0;

			} else {

				thing.kind = KINDS[ 1 + Math.floor( random() * ( KINDS.length - 1 ) ) ]; thing.r = 42 * u;
				thing.x = W * ( 0.12 + random() * 0.76 ); thing.y = H * 0.2 + random() * Math.max( 10, floor() - thing.r - 16 - H * 0.2 );
				thing.vx = thing.vy = 0; thing.turn = ( random() - 0.5 ) * 0.5; thing.spin = 0;
				thing.full = thing.life = Math.max( 0.95, 2.1 - total * 0.02 ); thing.age = 0;

			}

		}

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
				streak ++; total ++;
				if ( streak > best ) { best = streak; post( { best } ); }
				const most = W < 520 ? 3 : mode === 'balloons' ? 5 : 3;
				if ( things.length < most && total >= things.length * 5 ) spawn( 'ball' );
				return;

			}
			const rise = H * ( 0.42 + random() * 0.14 );
			thing.vy = - Math.sqrt( 2 * gravity() * rise );
			thing.vx = Math.max( - 1, Math.min( 1, ( px - x ) / thing.r ) ) * 260 * unit() + ( random() - 0.5 ) * 60 * unit();
			thing.spin = thing.vx / thing.r * 1.4 + ( random() - 0.5 ) * 2;
			thing.y = Math.min( thing.y, floor() - thing.r - 2 );
			streak ++; total ++;
			rings.push( { x: thing.x, y: thing.y, age: 0 } );
			if ( streak > best ) { best = streak; post( { best } ); }
			// Another thing joins in as you get going: up to four (three on a small screen).
			const most = W < 520 ? 3 : 4;
			if ( things.length < most && total >= things.length * 6 ) spawn( KINDS[ things.length % KINDS.length ] );

		}

		function step( dt ) {

			const g = gravity(), ground = floor(), time = now();
			for ( const thing of things ) {

				if ( thing.down ) {

					thing.down -= dt;
					if ( thing.down <= 0 && mode !== 'keepup' ) place( thing );
					else if ( thing.down <= 0 ) { thing.down = 0; thing.x = W * ( 0.2 + random() * 0.6 ); thing.y = - thing.r * 1.5; thing.vx = ( random() - 0.5 ) * 100 * unit(); thing.vy = 0; thing.trail.length = 0; }
					continue;

				}
				if ( mode === 'balloons' ) {

					// Up it floats, swaying; away over the top ends the run.
					thing.sway += dt * 2;
					thing.x += Math.sin( thing.sway ) * 34 * unit() * dt; thing.y += thing.vy * dt; thing.turn = Math.sin( thing.sway ) * 0.12;
					if ( thing.y < - thing.r * 1.4 ) { thing.down = 0.5; streak = 0; }
					thing.trail.push( [ time, thing.x, thing.y ] );
					while ( thing.trail.length > 2 && time - thing.trail[ 0 ][ 0 ] > 5000 ) thing.trail.shift();
					continue;

				}
				if ( mode === 'targets' ) {

					thing.life -= dt; thing.age += dt;
					if ( thing.life <= 0 ) { thing.down = 0.5; streak = 0; rings.push( { x: thing.x, y: thing.y, age: 0, miss: true } ); }
					thing.trail.push( [ time, thing.x, thing.y ] );
					while ( thing.trail.length > 2 && time - thing.trail[ 0 ][ 0 ] > 5000 ) thing.trail.shift();
					continue;

				}
				thing.vy += g * dt;
				thing.x += thing.vx * dt; thing.y += thing.vy * dt; thing.turn += thing.spin * dt;
				if ( thing.x < thing.r ) { thing.x = thing.r; thing.vx = Math.abs( thing.vx ) * 0.8; }
				if ( thing.x > W - thing.r ) { thing.x = W - thing.r; thing.vx = - Math.abs( thing.vx ) * 0.8; }
				if ( thing.y > ground - thing.r ) {

					// Dropped: a puff of dust, the run's over, and it's back from the top in a moment.
					for ( let i = 0; i < 9; i ++ ) puffs.push( { x: thing.x + ( random() - 0.5 ) * thing.r, y: ground, vx: ( random() - 0.5 ) * 160, vy: - random() * 120, age: 0 } );
					thing.down = 0.7; streak = 0;

				}
				thing.trail.push( [ time, thing.x, thing.y ] );
				while ( thing.trail.length > 2 && time - thing.trail[ 0 ][ 0 ] > 5000 ) thing.trail.shift();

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

			// The score, big and faint behind the play.
			ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
			ctx.fillStyle = 'rgba(255,255,255,0.16)';
			ctx.font = `800 ${ Math.round( 170 * u ) }px system-ui, sans-serif`;
			ctx.fillText( String( streak ), W / 2, H * 0.42 );
			ctx.fillStyle = 'rgba(255,255,255,0.75)';
			ctx.font = `600 ${ Math.round( 15 * u + 6 ) }px system-ui, sans-serif`;
			ctx.fillText( total ? `in a row  ·  best ${ best }` : HINTS[ mode ], W / 2, H * 0.42 + 105 * u );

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

			// How the city's coming along, across the top.
			const barW = Math.min( 420, W - 48 ), barX = ( W - barW ) / 2, barY = 54 + notch;
			ctx.fillStyle = 'rgba(255,255,255,0.92)';
			ctx.font = '600 15px system-ui, sans-serif';
			ctx.fillText( ready ? `${ city } is ready` : `Building ${ city }…  ${ Math.round( shown * 100 ) }%`, W / 2, 30 + notch );
			ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect( barX, barY - 3, barW, 6 );
			ctx.fillStyle = '#ffd60a'; ctx.fillRect( barX, barY - 3, barW * shown, 6 );
			if ( label && ! ready ) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '13px system-ui, sans-serif'; ctx.fillText( label, W / 2, barY + 20 ); }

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
				best = options.best || 0; city = options.city || city;
				if ( HINTS[ options.mode ] ) mode = options.mode;
				spawn( 'ball' );
				last = now(); frame( tick );

			},
			size, tap,
			progress( value, text ) { progress = Math.max( progress, value ); label = text || label; },
			ready() { ready = true; readyAt = now(); },
			stop() { running = false; },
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
			if ( data.stop ) { game.stop(); self.close(); }

		};

	} else window.createCityWarmup = createGame;

} )();
