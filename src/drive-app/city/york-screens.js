// Times Square's own, from just over its shopfronts up (signs.js hangs them): wide pictures from corner to
// corner, a ribbon of moving words under them, tall two-sided signs out over the sidewalk. Here are the
// adverts and the words ( nobody's brand, no real news ), drawn on one picture each, and where they hang.

// The wide adverts, two across and four down.
export const WIDE = { across: 2, down: 4 };
const F = 'system-ui, "Helvetica Neue", Arial, sans-serif';
const ground = ( c, w, h, ...stops ) => { const g = c.createLinearGradient( 0, 0, w * 0.35, h ); stops.forEach( ( s, i ) => g.addColorStop( i / ( stops.length - 1 ), s ) ); c.fillStyle = g; c.fillRect( 0, 0, w, h ); };
const glow = ( c, x, y, r, colour, alpha = 1 ) => { const g = c.createRadialGradient( x, y, 0, x, y, r ); g.addColorStop( 0, colour ); g.addColorStop( 1, 'rgba( 0, 0, 0, 0 )' ); c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect( x - r, y - r, r * 2, r * 2 ); c.restore(); };
const say = ( c, text, x, y, size, colour, { weight = 900, wide = 1e4, align = 'left', face = F, style = '' } = {} ) => { c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle'; c.font = `${ style } ${ weight } ${ size }px ${ face }`; const l = c.measureText( text ).width; if ( l > wide ) c.font = `${ style } ${ weight } ${ size * wide / l }px ${ face }`; c.fillText( text, x, y ); };
const blob = ( c, colour, ...points ) => { c.fillStyle = colour; c.beginPath(); points.forEach( ( p, i ) => i ? p.length > 2 ? c.bezierCurveTo( ...p ) : c.lineTo( ...p ) : c.moveTo( ...p ) ); c.closePath(); c.fill(); };

const SCENES = [
	// A face in two colours of light, looking away: scent.
	( c, w, h ) => {

		ground( c, w, h, '#1a0633', '#5b0f5e', '#ff3d77' );
		glow( c, w * 0.2, h * 0.3, h * 0.9, '#ff9a5a', 0.8 );
		blob( c, '#13041f', [ w * 0.1, h ], [ w * 0.12, h * 0.78, w * 0.2, h * 0.84, w * 0.2, h * 0.7 ], [ w * 0.1, h * 0.62, w * 0.09, h * 0.14, w * 0.24, h * 0.08 ], [ w * 0.36, h * 0.04, w * 0.39, h * 0.22, w * 0.375, h * 0.33 ], [ w * 0.375, h * 0.38, w * 0.41, h * 0.47, w * 0.405, h * 0.5 ], [ w * 0.4, h * 0.53, w * 0.385, h * 0.52, w * 0.387, h * 0.56 ], [ w * 0.39, h * 0.6, w * 0.38, h * 0.6, w * 0.382, h * 0.64 ], [ w * 0.385, h * 0.72, w * 0.34, h * 0.73, w * 0.31, h * 0.72 ], [ w * 0.3, h * 0.84, w * 0.38, h * 0.86, w * 0.42, h ] );
		c.strokeStyle = '#ffb36b'; c.lineWidth = 5; c.beginPath(); c.moveTo( w * 0.3, h * 0.075 ); c.bezierCurveTo( w * 0.375, h * 0.1, w * 0.385, h * 0.25, w * 0.375, h * 0.33 ); c.bezierCurveTo( w * 0.375, h * 0.38, w * 0.41, h * 0.47, w * 0.405, h * 0.5 ); c.stroke();
		say( c, 'velours', w * 0.47, h * 0.45, h * 0.34, '#ffffff', { weight: 400, face: 'Georgia, serif', style: 'italic', wide: w * 0.5 } );
		say( c, 'THE NEW NIGHT', w * 0.49, h * 0.7, h * 0.085, '#ffd9c0', { weight: 600 } );

	},
	// A beach at sunset, palms: get away.
	( c, w, h ) => {

		ground( c, w, h, '#ff7a3c', '#ffb347', '#ffe08a' );
		c.fillStyle = '#fff3c0'; c.beginPath(); c.arc( w * 0.74, h * 0.52, h * 0.2, 0, 7 ); c.fill(); glow( c, w * 0.74, h * 0.52, h * 0.7, '#ff8c42', 0.8 );
		c.fillStyle = '#0f6f86'; c.fillRect( 0, h * 0.62, w, h * 0.38 );
		c.fillStyle = 'rgba( 255, 230, 160, 0.75 )'; for ( let k = 0; k < 12; k ++ ) c.fillRect( w * ( 0.74 - 0.02 - k * 0.008 + ( k % 3 ) * 0.012 ), h * ( 0.64 + k * 0.03 ), w * ( 0.05 + k * 0.012 ), h * 0.012 );
		c.strokeStyle = c.fillStyle = '#1b2a2f'; c.lineCap = 'round';
		for ( const [ x, y, s ] of [ [ 0.9, 0.26, 1 ], [ 0.965, 0.4, 0.7 ] ] ) { c.lineWidth = h * 0.028 * s; c.beginPath(); c.moveTo( w * ( x + 0.05 ), h ); c.quadraticCurveTo( w * ( x + 0.02 ), h * 0.6, w * x, h * y ); c.stroke(); for ( let k = 0; k < 7; k ++ ) { const a = - Math.PI * ( 0.02 + k * 0.16 ); c.lineWidth = h * 0.03 * s; c.beginPath(); c.moveTo( w * x, h * y ); c.quadraticCurveTo( w * x + Math.cos( a ) * h * 0.16 * s, h * y + Math.sin( a ) * h * 0.2 * s, w * x + Math.cos( a ) * h * 0.3 * s, h * y + Math.sin( a ) * h * 0.1 * s + h * 0.1 * s ); c.stroke(); } }
		say( c, 'WARMER', w * 0.06, h * 0.3, h * 0.27, '#ffffff', { wide: w * 0.56 } );
		say( c, 'THAN THIS CORNER. FLY SOUTH AIR', w * 0.065, h * 0.5, h * 0.075, '#5b1d0a', { weight: 800, wide: w * 0.52 } );

	},
	// Only words, as big as they'll go.
	( c, w, h ) => { ground( c, w, h, '#e3000f', '#c4000c' ); say( c, 'LUMEN', w / 2, h * 0.54, h * 0.72, '#ffffff', { align: 'center', wide: w * 0.92 } ); },
	// The town at night: a series.
	( c, w, h ) => {

		ground( c, w, h, '#050a1c', '#14275c', '#e2572b' );
		for ( let k = 0; k < 26; k ++ ) { const x = k / 26 * w, up = h * ( 0.28 + ( ( k * 37 ) % 11 ) / 11 * 0.42 ); c.fillStyle = '#070b18'; c.fillRect( x, h - up, w / 24, up ); c.fillStyle = '#ffce6b'; for ( let r = 0; r < up / 13 - 1; r ++ ) for ( let q = 0; q < 3; q ++ ) if ( ( k * 7 + r * 5 + q * 3 ) % 4 === 0 ) c.fillRect( x + 3 + q * 6, h - up + 6 + r * 13, 3.4, 6 ); }
		blob( c, '#02040a', [ w * 0.42, h ], [ w * 0.43, h * 0.62, w * 0.45, h * 0.6, w * 0.478, h * 0.57 ], [ w * 0.45, h * 0.42, w * 0.47, h * 0.3, w * 0.5, h * 0.3 ], [ w * 0.53, h * 0.3, w * 0.55, h * 0.42, w * 0.522, h * 0.57 ], [ w * 0.55, h * 0.6, w * 0.57, h * 0.62, w * 0.58, h ] );
		say( c, 'NIGHT SHIFT', w / 2, h * 0.68, h * 0.24, '#ffffff', { align: 'center', wide: w * 0.86 } );
		say( c, 'NEW SERIES · STREAMING FRIDAY', w / 2, h * 0.87, h * 0.075, '#ffb08a', { align: 'center', weight: 700 } );

	},
	// A drink, a splash.
	( c, w, h ) => {

		ground( c, w, h, '#b7f000', '#4fc400', '#078a3c' );
		glow( c, w * 0.72, h * 0.5, h * 0.75, '#ffffff', 0.75 );
		c.fillStyle = 'rgba( 255, 255, 255, 0.8 )'; for ( let k = 0; k < 30; k ++ ) { const a = k * 2.4, r = h * ( 0.24 + ( k % 7 ) * 0.045 ); c.beginPath(); c.arc( w * 0.72 + Math.cos( a ) * r * 1.3, h * 0.5 + Math.sin( a ) * r, h * ( 0.012 + ( k % 4 ) * 0.011 ), 0, 7 ); c.fill(); }
		c.save(); c.translate( w * 0.72, h * 0.52 ); c.rotate( 0.2 ); const g = c.createLinearGradient( - h * 0.16, 0, h * 0.16, 0 ); g.addColorStop( 0, '#0b5c2c' ); g.addColorStop( 0.35, '#e9ffd0' ); g.addColorStop( 1, '#0a4a24' ); c.fillStyle = g; c.beginPath(); c.roundRect( - h * 0.16, - h * 0.4, h * 0.32, h * 0.8, h * 0.05 ); c.fill(); c.fillStyle = '#ff2d2d'; c.fillRect( - h * 0.16, - h * 0.13, h * 0.32, h * 0.26 ); c.restore();
		say( c, 'zing', w * 0.05, h * 0.45, h * 0.62, '#ffffff', { style: 'italic', wide: w * 0.48 } );
		say( c, 'LIME. LOTS OF IT.', w * 0.07, h * 0.82, h * 0.09, '#07421f', { weight: 800 } );

	},
	// A line of dancers' legs: a musical.
	( c, w, h ) => {

		ground( c, w, h, '#3a0008', '#a0101c', '#ff5a1f' );
		glow( c, w / 2, h * 1.05, h, '#ffd27a', 0.9 );
		c.strokeStyle = '#17060a'; c.lineCap = 'round';
		for ( let k = 0; k < 9; k ++ ) { const x = w * ( 0.08 + k * 0.105 ); c.lineWidth = h * 0.05; c.beginPath(); c.moveTo( x, h * 0.5 ); c.lineTo( x + h * 0.03, h * 0.94 ); c.stroke(); c.beginPath(); c.moveTo( x, h * 0.5 ); c.lineTo( x + h * 0.26, h * 0.34 ); c.stroke(); c.fillStyle = '#ffd27a'; c.beginPath(); c.ellipse( x, h * 0.47, h * 0.07, h * 0.055, 0, 0, 7 ); c.fill(); }
		say( c, 'TAP CITY', w / 2, h * 0.2, h * 0.32, '#ffe6a8', { align: 'center', wide: w * 0.9, face: 'Georgia, serif' } );
		c.fillStyle = '#ffe9b0'; for ( let k = 0; k < 40; k ++ ) for ( const y of [ 0.03, 0.97 ] ) { c.beginPath(); c.arc( w * ( k + 0.5 ) / 40, h * y, h * 0.012, 0, 7 ); c.fill(); }

	},
	// A cat in sunglasses: a telephone.
	( c, w, h ) => {

		ground( c, w, h, '#22d3ee', '#3b6cff', '#7a2cff' );
		c.fillStyle = '#ff9f43'; c.beginPath(); c.ellipse( w * 0.25, h * 0.68, h * 0.36, h * 0.33, 0, 0, 7 ); c.fill();
		blob( c, '#ff9f43', [ w * 0.12, h * 0.56 ], [ w * 0.115, h * 0.16 ], [ w * 0.215, h * 0.42 ] ); blob( c, '#ff9f43', [ w * 0.38, h * 0.56 ], [ w * 0.385, h * 0.16 ], [ w * 0.285, h * 0.42 ] );
		c.fillStyle = '#0b0d14'; c.beginPath(); c.roundRect( w * 0.12, h * 0.5, w * 0.12, h * 0.17, h * 0.05 ); c.roundRect( w * 0.26, h * 0.5, w * 0.12, h * 0.17, h * 0.05 ); c.rect( w * 0.22, h * 0.52, w * 0.06, h * 0.03 ); c.fill();
		c.fillStyle = 'rgba( 255, 255, 255, 0.55 )'; blob( c, 'rgba( 255, 255, 255, 0.5 )', [ w * 0.14, h * 0.52 ], [ w * 0.17, h * 0.52 ], [ w * 0.15, h * 0.65 ], [ w * 0.135, h * 0.65 ] );
		c.strokeStyle = '#0b0d14'; c.lineWidth = 4; for ( const s of [ - 1, 1 ] ) for ( const d of [ - 0.03, 0.03 ] ) { c.beginPath(); c.moveTo( w * ( 0.25 + s * 0.05 ), h * ( 0.77 + d * 0.4 ) ); c.lineTo( w * ( 0.25 + s * 0.17 ), h * ( 0.76 + d ) ); c.stroke(); }
		say( c, 'PURR 9', w * 0.47, h * 0.42, h * 0.38, '#ffffff', { wide: w * 0.5 } );
		say( c, 'THE PHONE THAT LANDS ON ITS FEET', w * 0.475, h * 0.68, h * 0.08, '#dff6ff', { weight: 700, wide: w * 0.48 } );

	},
	// Bands of colour: sound.
	( c, w, h ) => {

		c.fillStyle = '#08080c'; c.fillRect( 0, 0, w, h );
		for ( let k = 0; k < 48; k ++ ) { const up = h * ( 0.12 + 0.74 * Math.abs( Math.sin( k * 0.42 ) * Math.cos( k * 0.13 + 0.4 ) ) ); const g = c.createLinearGradient( 0, h / 2 - up / 2, 0, h / 2 + up / 2 ); g.addColorStop( 0, `hsl( ${ k * 7 }, 100%, 62% )` ); g.addColorStop( 1, `hsl( ${ k * 7 + 70 }, 100%, 52% )` ); c.fillStyle = g; c.beginPath(); c.roundRect( w * ( k + 0.2 ) / 48, h / 2 - up / 2, w * 0.6 / 48, up, 4 ); c.fill(); }
		c.fillStyle = 'rgba( 8, 8, 12, 0.72 )'; c.fillRect( w * 0.25, h * 0.33, w * 0.5, h * 0.34 );
		say( c, 'LOUDER', w / 2, h * 0.51, h * 0.3, '#ffffff', { align: 'center', wide: w * 0.46 } );

	},
];

export function widePicture( size = 1024 ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = size;
	const c = canvas.getContext( '2d' ), w = size / WIDE.across, h = size / WIDE.down;
	SCENES.forEach( ( scene, i ) => { c.save(); c.translate( i % 2 * w, Math.floor( i / 2 ) * h ); c.beginPath(); c.rect( 0, 0, w, h ); c.clip(); scene( c, w, h ); c.restore(); } );
	return canvas;

}

// The ribbons' words: four rows of small lamps, which run along. ( No news of anyone's. )
const NEWS = [
	[ 'ALL TRAINS RUNNING ◆ BRIDGES CLEAR ◆ SNOW IN THE BRONX BY SUNDAY ◆ ', '#ffb13d' ],
	[ 'TAP CITY SELLS OUT AGAIN ★ A CAB IN THE RAIN HELD OVER ★ ', '#ffffff' ],
	[ 'HARBOR 41.20 ▲ KESTREL 18.75 ▼ LUMEN 88.10 ▲ ZING 9.45 ▲ PURR 120.3 ▼ ', '#46ff8a' ],
	[ 'WELCOME TO NEW YORK ◆ HOT PRETZELS ◆ LAST SHOW AT ELEVEN ◆ ', '#ff5548' ],
];
export const RIBBON = { rows: NEWS.length, shape: 16 }; // how many times its height a row is long
export function ribbonPicture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 1024; canvas.height = 256;
	const c = canvas.getContext( '2d' );
	NEWS.forEach( ( [ words, colour ], i ) => {

		c.save();
		c.translate( 0, i * 64 );
		c.fillStyle = [ '#0d0806', '#0a1a4a', '#04110a', '#120505' ][ i ];
		c.fillRect( 0, 0, 1024, 64 );
		c.font = `800 44px "Arial Narrow", ${ F }`;
		c.textBaseline = 'middle';
		c.fillStyle = colour;
		// ( Fitted to the row's length exactly, so it runs on into itself. )
		c.scale( 1024 / c.measureText( words ).width, 1 );
		c.fillText( words, 0, 34 );
		c.restore();
		c.fillStyle = [ '#ffb13d', '#ff4fa0', '#46ff8a', '#ff5548' ][ i ];
		c.fillRect( 0, i * 64, 1024, 3 ); c.fillRect( 0, i * 64 + 61, 1024, 3 );

	} );
	return canvas;

}

/**
 * What hangs on one wall of the square between its shopfronts and its big screens.
 * @param wall { a, b (its corners), long, ux, uy (along it), nx, ny (out), foot, tall (its top's height), from (m over the foot: its shopfronts' top), seed, ends: [ whether there's another such wall round each corner ], quiet (a side street's) }
 * @returns { screens, ribbons, fins, next } next: how high the big screens may start
 */
export function lowScreens( { a, long, ux, uy, nx, ny, foot, tall, from, seed, ends, quiet } ) {

	const screens = [], ribbons = [], fins = [], room = tall - foot - 0.8;
	const put = ( list, t0, t1, low, high, more ) => list.push( { x: a.x + ux * ( t0 + t1 ) / 2, y: a.y + uy * ( t0 + t1 ) / 2, ux, uy, nx, ny, wide: t1 - t0, low: foot + low, high, tile: seed % 97, ...more } );
	let up = from + 0.12;
	// ( Right to the corner where the next wall has them too, so they run round it. )
	const t0 = ends[ 0 ] ? - 0.42 : 0.3, t1 = long + ( ends[ 1 ] ? 0.42 : - 0.3 );
	if ( ( ! quiet || seed % 3 === 0 ) && up + 1.4 < room ) { put( ribbons, t0, t1, up, 1.3, { row: seed % RIBBON.rows } ); up += 1.36; }
	if ( up + 3.4 < room && ( ! quiet || seed % 5 < 3 ) ) {

		const across = Math.max( 1, Math.round( ( t1 - t0 ) / ( 13 + seed % 9 ) ) ), wide = ( t1 - t0 ) / across;
		const high = Math.min( room - up, Math.max( 3.4, Math.min( wide * ( across > 1 ? 0.62 : 0.5 ), 6.5 + seed % 3 ) ) );
		for ( let k = 0; k < across; k ++ ) put( screens, t0 + k * wide + ( k ? 0.08 : 0 ), t0 + ( k + 1 ) * wide - ( k < across - 1 ? 0.08 : 0 ), up + 0.1, high, { wideOne: true, tile: ( seed + k * 3 ) % 8 } );
		up += high + 0.5;

	}
	// Tall ones standing out from the wall, seen all the way down the street.
	const step = quiet ? 34 : 24;
	for ( let t = 3 + seed % 7; t < long - 2; t += step + ( seed * 7 + t ) % 9 | 0 ) {

		const low = from + 1.6, high = Math.min( 5.6 + ( seed + t | 0 ) % 4, room - low );
		if ( high < 4.5 ) break;
		fins.push( { x: a.x + ux * t, y: a.y + uy * t, ux, uy, nx, ny, low: foot + low, high, reach: 2.2, tile: ( seed + ( t | 0 ) * 5 ) % 16 } );

	}
	return { screens, ribbons, fins, next: up };

}
