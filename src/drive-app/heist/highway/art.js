// Highway Heist's own drawn things, on the same sheet as Hometown Heist's (sprites.js): your five cars, the
// big trucks, what lies on the road, and what grows beside it.

export function drawMore( { g, put, box, disc, shape, car, INK, CREAM, GLASS } ) {

	const RED = '#ff3b30', line = ( pts, w, c = INK ) => { g.beginPath(); pts.forEach( ( p, i ) => g[ i ? 'lineTo' : 'moveTo' ]( ...p ) ); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };

	// Yours.
	car( 'my-banger', '#b98d5a', { w: 1.9, l: 4.3, cab: [ - 0.5, 1.2 ], extra: ( w, l ) => { g.fillStyle = '#8a5f3c'; g.beginPath(); g.ellipse( - 0.5, - 1.5, 0.3, 0.22, 0.4, 0, 7 ); g.fill(); g.beginPath(); g.ellipse( 0.55, 1.6, 0.22, 0.3, 0, 0, 7 ); g.fill(); box( 0.1, - l / 2 + 0.25, w / 2 - 0.2, 0.75, 0.12, '#7fa3a0', 0.07 ); } } );
	car( 'my-estate', '#3f8f6b', { w: 2, l: 5, cab: [ - 0.75, 1.75 ], extra: () => { for ( const s of [ - 0.55, 0.45 ] ) box( s, - 0.5, 0.1, 2.1, 0.04, CREAM, 0.05 ); box( - 0.42, 0, 0.84, 0.75, 0.08, '#cf8148', 0.08 ); box( - 0.3, 0.85, 0.7, 0.5, 0.08, '#e9b44c', 0.08 ); } } );
	car( 'my-wedge', '#ffc629', { w: 2.05, l: 4.5, cab: [ - 0.2, 0.95 ], extra: ( w, l ) => { shape( [ [ - 0.12, - l / 2 + 0.12 ], [ 0.12, - l / 2 + 0.12 ], [ 0.34, - 0.85 ], [ - 0.34, - 0.85 ] ], INK, 0 ); box( - w / 2 - 0.05, l / 2 - 0.5, w + 0.1, 0.34, 0.06, INK, 0 ); for ( const s of [ - 1, 1 ] ) box( s * 0.55 - 0.2, 1.4, 0.4, 0.32, 0.05, '#4a4460', 0.06 ); } } );
	car( 'my-tank', '#6a86a0', { w: 2.3, l: 5.6, cab: [ - 1.55, 2.2 ], roof: '#8fa8bd', extra: ( w ) => { g.fillStyle = CREAM; g.fillRect( - w / 2 + 0.12, 0.9, w - 0.24, 0.34 ); disc( 0, - 0.1, 0.5, '#e9b44c', 0.1 ); g.fillStyle = INK; g.font = '900 0.75px sans-serif'; g.textAlign = 'center'; g.fillText( '$', 0, 0.17 ); for ( const s of [ - 0.95, 0.78 ] ) for ( const y of [ - 0.8, 1.7 ] ) disc( s + 0.08, y, 0.08, INK, 0 ); } } );
	// (The Red Stripe is Hometown Heist's own car: 'player'.)

	// The big ones: a cab, and what it pulls. All 2.6 m wide, 13 long.
	const cab = paint => { box( - 1.15, - 6.4, 2.3, 2.4, [ 0.5, 0.5, 0.15, 0.15 ], paint ); box( - 0.95, - 5.95, 1.9, 0.6, 0.12, GLASS, 0.1 ); box( - 0.8, - 5.2, 1.6, 0.95, 0.1, CREAM, 0.08 ); box( - 0.5, - 4.05, 1, 0.5, 0, INK, 0 ); for ( const s of [ - 0.95, 0.6 ] ) box( s, - 6.36, 0.36, 0.18, 0.06, '#ffe58a', 0.05 ); };
	const lorry = ( name, paint, bed ) => put( name, 3.1, 13.4, () => { for ( const y of [ - 5.2, 2.8, 4.2, 5.5 ] ) box( - 1.36, y - 0.45, 2.72, 0.9, 0.1, INK, 0 ); cab( paint ); bed(); for ( const s of [ - 1.05, 0.65 ] ) box( s, 6.28, 0.4, 0.17, 0.05, '#ff4d4d', 0.04 ); }, 20 );
	lorry( 'truck', RED, () => { box( - 1.28, - 3.7, 2.56, 10.1, 0.15, '#f7f0e2' ); for ( let i = 1; i < 7; i ++ ) line( [ [ - 1.15, - 3.7 + i * 1.44 ], [ 1.15, - 3.7 + i * 1.44 ] ], 0.06, '#d3c5b0' ); g.fillStyle = '#e8603c'; g.fillRect( - 0.75, - 2.6, 1.5, 7.9 ); } );
	lorry( 'truck2', '#2ea7b3', () => { box( - 1.28, - 3.7, 2.56, 10.1, 0.15, '#7a6ea8' ); for ( let i = 1; i < 12; i ++ ) line( [ [ - 1.15, - 3.7 + i * 0.84 ], [ 1.15, - 3.7 + i * 0.84 ] ], 0.08, '#5f5490' ); } );
	lorry( 'tanker', '#e9b44c', () => { box( - 1.2, - 3.6, 2.4, 9.9, 1.1, '#c9d5dc' ); g.fillStyle = '#eef4f4'; g.beginPath(); g.roundRect( - 0.7, - 3, 0.5, 8.6, 0.25 ); g.fill(); for ( const y of [ - 1.6, 1.3, 4.2 ] ) disc( 0.25, y, 0.36, '#8fa3b0', 0.09 ); } );
	lorry( 'logger', '#6fa552', () => { box( - 1.25, - 3.7, 2.5, 10.1, 0.1, '#5b4a3e' ); for ( let i = 0; i < 5; i ++ ) box( - 1.1 + i * 0.45, - 3.4 + i % 2 * 0.25, 0.42, 9.3, 0.18, i % 2 ? '#a9713f' : '#c08a4f', 0.07 ); for ( const y of [ - 1.6, 1.4, 4.4 ] ) line( [ [ - 1.2, y ], [ 1.2, y ] ], 0.13 ); } );
	put( 'log', 0.8, 5, () => { box( - 0.26, - 2.3, 0.52, 4.6, 0.12, '#c08a4f', 0.09 ); line( [ [ - 0.08, - 1.9 ], [ - 0.08, 1.7 ] ], 0.05, '#8f5f35' ); disc( 0, - 2.05, 0.17, '#e8c590', 0.05 ); }, 40 );

	// On the road.
	put( 'wrench', 2.2, 2.2, () => { disc( 0, 0, 0.95, '#2ea7b3', 0.13 ); g.save(); g.rotate( 0.7 ); box( - 0.14, - 0.45, 0.28, 1.15, 0.1, CREAM, 0.08 ); shape( [ [ - 0.36, - 0.72 ], [ - 0.12, - 0.72 ], [ - 0.12, - 0.42 ], [ 0.12, - 0.42 ], [ 0.12, - 0.72 ], [ 0.36, - 0.72 ], [ 0.36, - 0.3 ], [ 0.14, - 0.08 ], [ - 0.14, - 0.08 ], [ - 0.36, - 0.3 ] ], CREAM, 0.08 ); g.restore(); }, 70 );
	put( 'can', 2.2, 2.2, () => { disc( 0, 0, 0.95, '#7a6ea8', 0.13 ); shape( [ [ 0.2, - 0.7 ], [ - 0.42, 0.12 ], [ - 0.04, 0.12 ], [ - 0.2, 0.72 ], [ 0.42, - 0.12 ], [ 0.05, - 0.12 ] ], '#ffe14d', 0.1 ); }, 70 );
	put( 'spikes', 3.9, 1.2, () => { box( - 1.85, - 0.32, 3.7, 0.64, 0.1, INK, 0 ); for ( let i = 0; i < 9; i ++ ) shape( [ [ - 1.72 + i * 0.41, 0.3 ], [ - 1.55 + i * 0.41, - 0.5 ], [ - 1.38 + i * 0.41, 0.3 ] ], i % 2 ? '#ffe14d' : CREAM, 0.06 ); }, 40 );
	put( 'oil', 5, 5, () => { g.fillStyle = 'rgba(36,29,61,.92)'; for ( const [ a, b, r ] of [ [ 0, 0, 1.5 ], [ 0.9, 0.8, 0.8 ], [ - 1, 0.6, 0.75 ], [ 0.4, - 1.2, 0.8 ], [ - 0.7, - 0.9, 0.6 ], [ 1.7, 1.5, 0.25 ], [ - 1.8, - 0.2, 0.3 ] ] ) { g.beginPath(); g.arc( a, b, r, 0, 7 ); g.fill(); } g.lineWidth = 0.16; for ( const [ r, c ] of [ [ 0.95, '#7a6ea8' ], [ 0.7, '#2ea7b3' ], [ 0.45, '#e57a5a' ] ] ) { g.strokeStyle = c; g.beginPath(); g.arc( - 0.15, - 0.15, r, 3.4, 5.2 ); g.stroke(); } }, 30 );
	put( 'ramp', 3.6, 7, () => { box( - 1.6, - 3.3, 3.2, 6.6, 0.1, '#e9b44c' ); for ( let i = 0; i < 4; i ++ ) { const y = 2.6 - i * 1.55; shape( [ [ - 1.3, y ], [ 0, y - 1 ], [ 1.3, y ], [ 1.3, y - 0.55 ], [ 0, y - 1.55 ], [ - 1.3, y - 0.55 ] ], i % 2 ? RED : CREAM, 0.07 ); } box( - 1.6, - 3.35, 3.2, 0.42, 0.05, INK, 0 ); }, 40 );
	put( 'board', 3.8, 1, () => { box( - 1.8, - 0.28, 3.6, 0.56, 0.08, CREAM ); for ( let i = 0; i < 5; i ++ ) shape( [ [ - 1.65 + i * 0.72, 0.22 ], [ - 1.35 + i * 0.72, - 0.22 ], [ - 1 + i * 0.72, - 0.22 ], [ - 1.3 + i * 0.72, 0.22 ] ], RED, 0 ); for ( const s of [ - 1.5, 1.5 ] ) disc( s, - 0.05, 0.2, '#ffc629', 0.07 ); }, 50 );
	put( 'digger', 3, 6, () => { for ( const s of [ - 1.2, 0.75 ] ) box( s, - 1.1, 0.45, 3.6, 0.12, INK, 0 ); box( - 0.95, - 0.9, 1.9, 3.1, 0.25, '#ffb02e' ); box( - 0.75, - 0.6, 1, 1.2, 0.12, GLASS, 0.1 ); box( 0.32, - 2.6, 0.4, 2.8, 0.1, '#e98a1c', 0.1 ); box( 0.05, - 2.9, 0.95, 0.55, 0.12, '#57527a', 0.1 ); }, 40 );
	put( 'sign', 2, 0.9, () => { box( - 0.85, - 0.22, 1.7, 0.44, 0.06, '#3f8f4f' ); box( - 0.6, - 0.06, 1.2, 0.1, 0, CREAM, 0 ); }, 60 );
	put( 'hay', 1.8, 1.8, () => { disc( 0, 0, 0.75, '#e9c25a', 0.1 ); disc( 0, 0, 0.48, null, 0.07 ); disc( 0, 0, 0.22, null, 0.07 ); }, 50 );
	put( 'heli', 4, 9, () => { box( - 0.2, 0.8, 0.4, 3.2, 0.12, '#2b3a8c' ); box( - 0.75, 3.5, 1.5, 0.35, 0.08, '#f7f0e2', 0.1 ); g.beginPath(); g.ellipse( 0, - 0.6, 1.05, 1.9, 0, 0, 7 ); g.fillStyle = '#2b3a8c'; g.fill(); g.lineWidth = 0.13; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.ellipse( 0, - 1.45, 0.75, 0.75, 0, Math.PI, 0 ); g.fillStyle = '#8fd0dc'; g.fill(); g.stroke(); box( - 0.5, - 0.5, 1, 0.8, 0.1, '#f7f0e2', 0.1 ); }, 36 );
	put( 'blades', 10, 1, () => { box( - 4.8, - 0.13, 9.6, 0.26, 0.1, INK, 0 ); disc( 0, 0, 0.35, '#57527a', 0.08 ); }, 24 );

	// Beside it: `tree10` up (render.js), each 2.2 m across here and grown to size.
	const S = 80;
	put( 'tree10', 2.4, 2.4, () => { for ( let i = 0; i < 8; i ++ ) { g.save(); g.rotate( i / 8 * Math.PI * 2 + 0.2 ); shape( [ [ - 0.08, 0 ], [ - 0.26, - 0.5 ], [ - 0.12, - 1.1 ], [ 0.1, - 1.12 ], [ 0.22, - 0.55 ], [ 0.08, 0 ] ], i % 2 ? '#5f9e4c' : '#7fb04a', 0.06 ); line( [ [ 0, - 0.1 ], [ 0, - 0.95 ] ], 0.05, '#3f7a45' ); g.restore(); } disc( 0, 0, 0.16, '#a9713f', 0.06 ); }, S );
	const pine = ( name, a, b, c ) => put( name, 2.4, 2.4, () => { [ [ 1.12, a ], [ 0.76, b ], [ 0.4, c ] ].forEach( ( [ r, col ], k ) => { const pts = []; for ( let i = 0; i < 22; i ++ ) { const t = i / 22 * Math.PI * 2 + k * 0.4, q = i % 2 ? r * 0.72 : r; pts.push( [ Math.cos( t ) * q - k * 0.05, Math.sin( t ) * q - k * 0.05 ] ); } shape( pts, col, 0.07 ); } ); }, S );
	pine( 'tree11', '#2b6b58', '#3f8f6b', '#67b583' );
	pine( 'tree13', '#4c7f86', '#b7d3da', '#ffffff' );
	pine( 'tree14', '#3f7a45', '#4f8f4a', '#79b05c' );
	put( 'tree12', 2.4, 2.4, () => { g.lineCap = 'round'; const arm = pts => { line( pts, 0.52 ); line( pts, 0.36, '#6fa552' ); }; arm( [ [ - 0.75, - 0.35 ], [ - 0.72, 0.1 ], [ 0, 0.12 ] ] ); arm( [ [ 0.75, 0.45 ], [ 0.7, - 0.1 ], [ 0, - 0.08 ] ] ); disc( 0, 0, 0.46, '#7fb657', 0.09 ); for ( let i = 0; i < 6; i ++ ) { const t = i * Math.PI / 3; line( [ [ Math.cos( t ) * 0.12, Math.sin( t ) * 0.12 ], [ Math.cos( t ) * 0.36, Math.sin( t ) * 0.36 ] ], 0.05, '#4d8a45' ); } }, S );
	put( 'tree15', 2.4, 2.4, () => { shape( [ [ 0, - 1.1 ], [ 0.36, - 0.4 ], [ 0.34, 1 ], [ - 0.34, 1 ], [ - 0.36, - 0.4 ] ], '#f7f0e2', 0.07 ); box( - 0.2, - 0.2, 0.4, 0.75, 0.06, '#cf8148', 0.05 ); g.beginPath(); g.moveTo( 0, - 0.6 ); g.quadraticCurveTo( 0.75, 0.1, 0.1, 0.75 ); g.closePath(); g.fillStyle = RED; g.fill(); g.lineWidth = 0.06; g.strokeStyle = INK; g.stroke(); }, S );
	const rock = ( name, a, b ) => put( name, 2.4, 2.4, () => { shape( [ [ - 0.9, 0.3 ], [ - 0.6, - 0.65 ], [ 0.15, - 0.95 ], [ 0.9, - 0.35 ], [ 0.8, 0.55 ], [ 0, 0.9 ] ], a, 0.09 ); shape( [ [ - 0.7, 0.15 ], [ - 0.48, - 0.5 ], [ 0.1, - 0.72 ], [ 0.4, - 0.2 ], [ - 0.05, 0.25 ] ], b, 0 ); }, S );
	rock( 'tree16', '#b0643f', '#d98a58' );
	rock( 'tree17', '#8a93b5', '#ffffff' );
	rock( 'tree18', '#7d7690', '#a59fb8' );

}
