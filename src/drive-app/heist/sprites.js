// Hometown Heist's drawn things (src/drive-app/heist/): every car, tree, street thing and person is drawn here
// in code, onto one sheet, seen from straight above. No picture files. Each has its size in metres,
// and lies on the sheet nose up.

const INK = '#241d3d', CREAM = '#fff0cc', GLASS = '#3a4a78', SHINE = '#8fd0dc';
const SHEET = 2048, PX = 28;	// pixels a metre, for cars (small things get more)

// more( tools ): another game's own things, drawn after these on the same sheet (highway/art.js).
export function drawSheet( more = null ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = SHEET;
	const g = canvas.getContext( '2d' );
	g.lineJoin = g.lineCap = 'round';
	const at = {};
	let x = 4, y = 4, row = 0, below = null;
	// w, h: metres. draw( g ) works in metres round the thing's middle, y down (nose at -y).
	const put = ( name, w, h, draw, px = PX ) => {

		const pw = Math.ceil( w * px ), ph = Math.ceil( h * px );
		// (Under the last one, if it's short and this fits there; or next to it; or in a new row.)
		const tuck = below && pw <= below.w && below.y + ph <= y + row, x1 = x, y1 = y;
		if ( tuck ) { x = below.x; y = below.y; below.y += ph + 6; } else { if ( x + pw + 6 > SHEET ) { x = 4; y += row + 6; row = 0; } row = Math.max( row, ph ); below = { x, y: y + ph + 6, w: pw }; }
		g.save();
		g.beginPath(); g.rect( x, y, pw, ph ); g.clip();
		g.translate( x + pw / 2, y + ph / 2 ); g.scale( px, px );
		draw( g );
		g.restore();
		at[ name ] = { u0: x / SHEET, v0: 1 - ( y + ph ) / SHEET, u1: ( x + pw ) / SHEET, v1: 1 - y / SHEET, w, h, px };
		if ( tuck ) { x = x1; y = y1; } else x += pw + 6;

	};
	// One of them again, drawn over what it was (a car that's had something bolted on).
	const redo = ( name, draw ) => { const s = at[ name ], px = s.px, x0 = s.u0 * SHEET, y0 = ( 1 - s.v1 ) * SHEET, pw = ( s.u1 - s.u0 ) * SHEET, ph = ( s.v1 - s.v0 ) * SHEET; g.save(); g.clearRect( x0, y0, pw, ph ); g.beginPath(); g.rect( x0, y0, pw, ph ); g.clip(); g.translate( x0 + pw / 2, y0 + ph / 2 ); g.scale( px, px ); draw( g ); g.restore(); };
	const box = ( x0, y0, w, h, r, fill, line = 0.13 ) => { g.beginPath(); g.roundRect( x0, y0, w, h, r ); if ( fill ) { g.fillStyle = fill; g.fill(); } if ( line ) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
	const disc = ( cx, cy, r, fill, line = 0.1 ) => { g.beginPath(); g.arc( cx, cy, r, 0, 7 ); if ( fill ) { g.fillStyle = fill; g.fill(); } if ( line ) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
	const shape = ( pts, fill, line = 0.1 ) => { g.beginPath(); pts.forEach( ( p, i ) => g[ i ? 'lineTo' : 'moveTo' ]( ...p ) ); g.closePath(); g.fillStyle = fill; g.fill(); if ( line ) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
	const dark = ( hex, k = 0.78 ) => { const n = parseInt( hex.slice( 1 ), 16 ); return `rgb(${ [ n >> 16, n >> 8 & 255, n & 255 ].map( v => Math.round( v * k ) ).join() })`; };

	// A car: body, glass, roof, lights, and whatever's on top.
	const car = ( name, paint, look = {} ) => put( name, ( look.w ?? 1.95 ) + 0.7, ( look.l ?? 4.5 ) + 0.4, () => coach( paint, look ) );
	const coach = ( paint, { w = 1.95, l = 4.5, roof = paint, cab = [ - 0.55, 1.35 ], extra = () => {} } = {} ) => {

		for ( const s of [ - 1, 1 ] ) for ( const wy of [ - l * 0.31, l * 0.3 ] ) box( s * w / 2 - 0.16, wy - 0.4, 0.32, 0.8, 0.1, INK, 0 );
		box( - w / 2, - l / 2, w, l, [ 0.62, 0.62, 0.36, 0.36 ], paint );
		g.save(); g.beginPath(); g.roundRect( - w / 2 + 0.06, - l / 2 + 0.06, w - 0.12, l - 0.12, 0.5 ); g.clip(); g.fillStyle = dark( paint ); g.fillRect( w / 2 - 0.34, - l / 2, 0.4, l ); g.restore();
		const [ c0, c1 ] = cab;
		shape( [ [ - w / 2 + 0.22, c0 - 0.62 ], [ w / 2 - 0.22, c0 - 0.62 ], [ w / 2 - 0.36, c0 + 0.12 ], [ - w / 2 + 0.36, c0 + 0.12 ] ], GLASS );
		shape( [ [ - w / 2 + 0.36, c1 - 0.05 ], [ w / 2 - 0.36, c1 - 0.05 ], [ w / 2 - 0.26, c1 + 0.45 ], [ - w / 2 + 0.26, c1 + 0.45 ] ], GLASS );
		g.fillStyle = SHINE; g.beginPath(); g.moveTo( - 0.5, c0 - 0.5 ); g.lineTo( - 0.15, c0 - 0.5 ); g.lineTo( - 0.35, c0 ); g.lineTo( - 0.6, c0 ); g.fill();
		box( - w / 2 + 0.3, c0 + 0.08, w - 0.6, c1 - c0 - 0.1, 0.22, roof, 0.1 );
		extra( w, l );
		for ( const s of [ - 1, 1 ] ) { box( s * ( w / 2 - 0.38 ) - 0.2, - l / 2 + 0.06, 0.4, 0.2, 0.08, '#ffe58a', 0.05 ); box( s * ( w / 2 - 0.36 ) - 0.2, l / 2 - 0.24, 0.4, 0.17, 0.06, '#ff4d4d', 0.05 ); }

	};

	car( 'player', '#ff3b30', { w: 2.05, l: 4.6, extra: ( w, l ) => { for ( const o of [ - 0.26, 0.26 ] ) { g.fillStyle = CREAM; g.fillRect( o - 0.13, - l / 2 + 0.1, 0.26, 1.15 ); g.fillRect( o - 0.13, - 0.4, 0.26, 1.6 ); g.fillRect( o - 0.13, l / 2 - 0.55, 0.26, 0.3 ); } box( - w / 2 + 0.02, l / 2 - 0.42, w - 0.04, 0.3, 0.08, '#c4242c', 0.1 ); } } );
	const cop = lit => () => { box( - 0.72, 0.1, 0.72, 0.42, 0.1, lit === 0 ? '#ff6b6b' : '#8f1d36', 0.09 ); box( 0, 0.1, 0.72, 0.42, 0.1, lit === 1 ? '#7cc7ff' : '#1d3f9f', 0.09 ); g.fillStyle = '#fff'; };
	for ( const lit of [ 0, 1 ] ) {

		car( `cop${ lit }`, '#2b3a8c', { w: 2, l: 4.7, roof: '#f7f0e2', extra: cop( lit ) } );
		car( `swat${ lit }`, '#3a3558', { w: 2.4, l: 6, cab: [ - 1.6, 2.2 ], roof: '#57527a', extra: () => { cop( lit )(); g.fillStyle = CREAM; g.font = '900 0.72px sans-serif'; g.textAlign = 'center'; g.fillText( 'SWAT', 0, 1.6 ); } } );

	}
	[ '#f4b942', '#2ea7b3', '#f7f0e2', '#7a6ea8', '#6fa552', '#e57a5a' ].forEach( ( c, i ) => car( `car${ i }`, c ) );
	car( 'taxi', '#ffc629', { extra: () => { box( - 0.42, 0.2, 0.84, 0.34, 0.08, CREAM, 0.08 ); g.fillStyle = INK; for ( let i = 0; i < 6; i ++ ) g.fillRect( - 0.62 + i * 0.22, i % 2 ? 0.95 : 0.85, 0.12, 0.1 ); } } );
	car( 'pickup', '#3f8f9c', { w: 2.05, l: 5.1, cab: [ - 0.9, 0.25 ], extra: ( w, l ) => { box( - w / 2 + 0.2, 0.8, w - 0.4, l / 2 - 1.05, 0.1, '#2b6370', 0.1 ); g.strokeStyle = INK; g.lineWidth = 0.05; for ( let i = 0; i < 4; i ++ ) { g.beginPath(); g.moveTo( - 0.6 + i * 0.4, 0.85 ); g.lineTo( - 0.6 + i * 0.4, l / 2 - 0.3 ); g.stroke(); } } } );
	car( 'van', '#f7f0e2', { w: 2.2, l: 5.6, cab: [ - 1.55, 2.2 ], extra: () => { g.fillStyle = '#e8603c'; g.fillRect( - 0.8, 0, 1.6, 0.5 ); } } );
	put( 'bus', 3.3, 11.4, () => { box( - 1.3, - 5.5, 2.6, 11, 0.4, '#e8603c' ); box( - 1.05, - 5.3, 2.1, 0.7, 0.15, GLASS, 0.1 ); box( - 0.95, - 4.3, 1.9, 9.2, 0.25, '#f28d57', 0.1 ); for ( const a of [ - 2.5, 1.5 ] ) box( - 0.6, a, 1.2, 1.5, 0.15, CREAM, 0.1 ); }, 20 );
	put( 'wreck', 2.7, 4.9, () => { box( - 0.98, - 2.25, 1.96, 4.5, 0.5, '#4a4460' ); box( - 0.7, - 0.5, 1.4, 1.8, 0.2, '#2f2946', 0.1 ); g.strokeStyle = '#6d6585'; g.lineWidth = 0.08; for ( const [ a, b, c, d ] of [ [ - 0.7, - 2, - 0.1, - 1.2 ], [ 0.5, - 1.9, 0.1, - 1 ], [ - 0.6, 1.7, 0.4, 2 ] ] ) { g.beginPath(); g.moveTo( a, b ); g.lineTo( c, d ); g.stroke(); } } );
	put( 'shade', 2.7, 5, () => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect( - 1.05, - 2.3, 2.1, 4.6, 0.6 ); g.fill(); } );
	put( 'round', 2.4, 2.4, () => { g.fillStyle = '#fff'; g.beginPath(); g.arc( 0, 0, 1.1, 0, 7 ); g.fill(); } );
	put( 'white', 0.6, 0.6, () => { g.fillStyle = '#fff'; g.fillRect( - 0.3, - 0.3, 0.6, 0.6 ); } );

	// Trees: scalloped crowns, sunny on the north-west.
	const crown = ( name, base, light, deep, bumps ) => put( name, 2.4, 2.4, () => {

		const lobes = r => { g.beginPath(); for ( let i = 0; i <= 96; i ++ ) { const a = i / 96 * Math.PI * 2, k = r * ( 0.9 + 0.1 * Math.abs( Math.sin( a * bumps / 2 ) ) ); g[ i ? 'lineTo' : 'moveTo' ]( Math.cos( a ) * k, Math.sin( a ) * k ); } g.closePath(); };
		lobes( 1.12 ); g.fillStyle = deep; g.fill(); g.lineWidth = 0.09; g.strokeStyle = INK; g.stroke();
		g.save(); lobes( 1.08 ); g.clip();
		g.translate( - 0.1, - 0.1 ); lobes( 0.98 ); g.fillStyle = base; g.fill();
		g.translate( - 0.16, - 0.16 ); lobes( 0.62 ); g.fillStyle = light; g.fill();
		g.restore();
		g.strokeStyle = deep; g.lineWidth = 0.07;
		for ( const [ a, b ] of [ [ 0.3, 0.1 ], [ - 0.2, 0.45 ], [ 0.45, 0.55 ], [ - 0.6, 0.05 ], [ 0.1, - 0.6 ] ] ) { g.beginPath(); g.arc( a, b, 0.14, 0.3, 2.6 ); g.stroke(); }

	}, 90 );
	crown( 'tree0', '#5f9e4c', '#8cc05f', '#3f7a45', 11 );
	crown( 'tree1', '#7fb04a', '#b3d066', '#578a3f', 9 );
	crown( 'tree2', '#3f8f6b', '#67b583', '#2b6b58', 13 );
	crown( 'tree3', '#e9a03c', '#f7c765', '#c4702f', 10 );
	crown( 'tree4', '#e57a8a', '#f7b0ae', '#b8536f', 12 );

	// Things to hit.
	const S = 80;
	put( 'hydrant', 1, 1, () => { box( - 0.42, - 0.13, 0.84, 0.26, 0.08, '#d8352f', 0.07 ); disc( 0, 0, 0.29, '#ff4b3e', 0.07 ); disc( - 0.04, - 0.04, 0.12, '#ffb0a0', 0.05 ); }, S );
	put( 'bin', 1.1, 1.1, () => { disc( 0, 0, 0.45, '#3f8f6b', 0.08 ); disc( 0, 0, 0.29, '#241d3d', 0 ); disc( - 0.08, 0.05, 0.12, '#f7f0e2', 0.03 ); disc( 0.1, - 0.06, 0.09, '#f4b942', 0.03 ); }, S );
	put( 'bench', 2.2, 1, () => { for ( let i = 0; i < 3; i ++ ) box( - 1, - 0.36 + i * 0.25, 2, 0.21, 0.05, i === 2 ? '#a65e35' : '#cf8148', 0.06 ); }, S );
	put( 'lamp', 1.2, 2.4, () => { box( - 0.06, - 0.9, 0.12, 1.6, 0.05, INK, 0 ); disc( 0, 0.75, 0.2, '#6a5a78', 0.07 ); disc( 0, - 0.85, 0.27, '#ffe58a', 0.07 ); }, S );
	put( 'cone', 0.9, 0.9, () => { box( - 0.36, - 0.36, 0.72, 0.72, 0.08, '#d85a24', 0.07 ); disc( 0, 0, 0.28, '#ff7a35', 0.05 ); disc( 0, 0, 0.18, CREAM, 0 ); disc( 0, 0, 0.09, '#ff7a35', 0 ); }, S );
	put( 'crate', 1.3, 1.3, () => { box( - 0.55, - 0.55, 1.1, 1.1, 0.05, '#d29a58', 0.08 ); g.strokeStyle = '#8f5f35'; g.lineWidth = 0.09; for ( const s of [ - 0.27, 0, 0.27 ] ) { g.beginPath(); g.moveTo( s, - 0.48 ); g.lineTo( s, 0.48 ); g.stroke(); } g.beginPath(); g.moveTo( - 0.48, - 0.48 ); g.lineTo( 0.48, 0.48 ); g.stroke(); }, S );
	put( 'cafe', 2.6, 2.6, () => { for ( let i = 0; i < 8; i ++ ) { g.beginPath(); g.moveTo( 0, 0 ); g.arc( 0, 0, 1.15, i * Math.PI / 4, ( i + 1 ) * Math.PI / 4 ); g.closePath(); g.fillStyle = i % 2 ? '#e8603c' : CREAM; g.fill(); } disc( 0, 0, 1.15, null, 0.09 ); disc( 0, 0, 0.1, INK, 0 ); }, 60 );
	put( 'fruit', 2.6, 1.6, () => { box( - 1.15, - 0.65, 2.3, 1.3, 0.08, '#a65e35', 0.09 ); [ '#ff9a2e', '#e33d3d', '#9ccf3f' ].forEach( ( c, k ) => { for ( let i = 0; i < 9; i ++ ) disc( - 0.98 + k * 0.72 + i % 3 * 0.25, - 0.36 + Math.floor( i / 3 ) * 0.36, 0.15, c, 0.04 ); } ); }, 60 );
	put( 'post', 0.9, 0.9, () => { box( - 0.33, - 0.3, 0.66, 0.6, 0.12, '#2f6fd0', 0.07 ); box( - 0.22, - 0.06, 0.44, 0.1, 0.03, CREAM, 0 ); }, S );
	put( 'cycle', 1, 2, () => { box( - 0.05, - 0.85, 0.1, 0.6, 0.05, INK, 0 ); box( - 0.05, 0.25, 0.1, 0.6, 0.05, INK, 0 ); box( - 0.05, - 0.5, 0.1, 1, 0.04, '#e8603c', 0.03 ); box( - 0.32, - 0.45, 0.64, 0.07, 0.03, INK, 0 ); box( - 0.09, 0.2, 0.18, 0.26, 0.06, INK, 0 ); }, S );
	put( 'bollard', 0.5, 0.5, () => { disc( 0, 0, 0.18, '#6a5a78', 0.06 ); disc( 0, 0, 0.08, CREAM, 0 ); }, S );
	put( 'signal', 0.9, 1.4, () => { box( - 0.25, - 0.6, 0.5, 1.2, 0.1, INK, 0 ); disc( 0, - 0.35, 0.14, '#ff4b3e', 0 ); disc( 0, 0, 0.14, '#ffc629', 0 ); disc( 0, 0.35, 0.14, '#5fd06a', 0 ); }, S );
	put( 'stop', 2.6, 1.6, () => { box( - 1.15, - 0.6, 2.3, 1.2, 0.1, '#8fd0dc', 0.09 ); g.strokeStyle = CREAM; g.lineWidth = 0.08; for ( const s of [ - 0.4, 0.4 ] ) { g.beginPath(); g.moveTo( s, - 0.5 ); g.lineTo( s, 0.5 ); g.stroke(); } }, 60 );

	// People, from above: shoulders and a head, each foot forward in turn.
	[ [ '#e8603c', '#4a2f27' ], [ '#2ea7b3', '#241d3d' ], [ '#f4b942', '#8a4b2a' ], [ '#f7f0e2', '#c98a4a' ], [ '#7a6ea8', '#241d3d' ] ].forEach( ( [ coat, hair ], i ) => { for ( const step of [ 0, 1 ] ) put( `man${ i }${ step }`, 0.9, 0.9, () => { const s = step ? 1 : - 1; box( - 0.2, - 0.12 - s * 0.16, 0.14, 0.3, 0.06, INK, 0 ); box( 0.06, - 0.12 + s * 0.16, 0.14, 0.3, 0.06, INK, 0 ); box( - 0.33, - 0.15, 0.66, 0.32, 0.15, coat, 0.06 ); disc( 0, 0, 0.17, hair, 0.05 ); }, S ); } );

	// What there is to go for, and what flies about.
	put( 'bag', 2.2, 2.2, () => { shape( [ [ - 0.75, 0.75 ], [ - 0.88, 0.2 ], [ - 0.35, - 0.42 ], [ 0.35, - 0.42 ], [ 0.88, 0.2 ], [ 0.75, 0.75 ] ], '#6fbf5a', 0.12 ); shape( [ [ - 0.45, - 0.85 ], [ 0.45, - 0.85 ], [ 0.28, - 0.42 ], [ - 0.28, - 0.42 ] ], '#8fd873', 0.1 ); g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 0.16; g.font = '900 1px sans-serif'; g.textAlign = 'center'; g.strokeText( '$', 0, 0.56 ); g.fillText( '$', 0, 0.56 ); }, S );
	put( 'arrow', 2, 2.4, () => shape( [ [ 0, - 1 ], [ 0.8, 0.75 ], [ 0, 0.35 ], [ - 0.8, 0.75 ] ], '#ffe14d', 0.16 ), S );
	put( 'puff', 2.4, 2.4, () => { g.fillStyle = '#fff'; for ( const [ a, b, r ] of [ [ 0, 0, 0.7 ], [ 0.55, 0.1, 0.5 ], [ - 0.5, 0.2, 0.5 ], [ 0.1, - 0.55, 0.5 ], [ - 0.2, 0.55, 0.45 ] ] ) { g.beginPath(); g.arc( a, b, r, 0, 7 ); g.fill(); } }, 50 );
	put( 'star', 2.4, 2.4, () => { const p = []; for ( let i = 0; i < 20; i ++ ) { const a = i / 20 * Math.PI * 2, r = i % 2 ? 0.55 : i % 4 ? 0.95 : 1.12; p.push( [ Math.cos( a ) * r, Math.sin( a ) * r ] ); } shape( p, '#ffe14d', 0.1 ); const q = p.map( ( [ a, b ] ) => [ a * 0.55, b * 0.55 ] ); shape( q, '#ff7a35', 0 ); }, 70 );
	put( 'beam', 8, 14, () => { const f = g.createLinearGradient( 0, 7, 0, - 7 ); f.addColorStop( 0, 'rgba(255,240,190,.95)' ); f.addColorStop( 1, 'rgba(255,240,190,0)' ); g.fillStyle = f; for ( const s of [ - 0.7, 0.7 ] ) { g.beginPath(); g.moveTo( s - 0.2, 7 ); g.lineTo( s - 2.3, - 7 ); g.lineTo( s + 2.3, - 7 ); g.lineTo( s + 0.2, 7 ); g.fill(); } }, 16 );
	put( 'glow', 6, 6, () => { const f = g.createRadialGradient( 0, 0, 0, 0, 0, 3 ); f.addColorStop( 0, 'rgba(255,255,255,1)' ); f.addColorStop( 0.5, 'rgba(255,255,255,.35)' ); f.addColorStop( 1, 'rgba(255,255,255,0)' ); g.fillStyle = f; g.fillRect( - 3, - 3, 6, 6 ); }, 24 );
	const kit = more?.( { g, at, put, redo, coach, box, disc, shape, car, dark, INK, CREAM, GLASS, SHINE } );
	if ( y + row > SHEET ) throw new Error( `the sheet is full: ${ y + row }` );
	return { canvas, at, kit };

}
