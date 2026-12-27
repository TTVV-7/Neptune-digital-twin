// Highway Heist's own drawn things, on the same sheet as Hometown Heist's (sprites.js): your five cars, the
// big trucks, what lies on the road, and what grows beside it.

export function drawMore( { g, at, put, redo, coach, box, disc, shape, INK, CREAM, GLASS } ) {

	const RED = '#ff3b30', line = ( pts, w, c = INK ) => { g.beginPath(); pts.forEach( ( p, i ) => g[ i ? 'lineTo' : 'moveTo' ]( ...p ) ); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };

	// Yours, as they come out of the showroom: paint, and coach()'s look. (The Red Stripe is Hometown Heist's own.)
	const MINE = {
		banger: [ '#b98d5a', { w: 1.9, l: 4.3, cab: [ - 0.5, 1.2 ], extra: ( w, l ) => { g.fillStyle = '#8a5f3c'; g.beginPath(); g.ellipse( - 0.5, - 1.5, 0.3, 0.22, 0.4, 0, 7 ); g.fill(); g.beginPath(); g.ellipse( 0.55, 1.6, 0.22, 0.3, 0, 0, 7 ); g.fill(); box( 0.1, - l / 2 + 0.25, w / 2 - 0.2, 0.75, 0.12, '#7fa3a0', 0.07 ); } } ],
		estate: [ '#3f8f6b', { w: 2, l: 5, cab: [ - 0.75, 1.75 ], extra: () => { for ( const s of [ - 0.55, 0.45 ] ) box( s, - 0.5, 0.1, 2.1, 0.04, CREAM, 0.05 ); box( - 0.42, 0, 0.84, 0.75, 0.08, '#cf8148', 0.08 ); box( - 0.3, 0.85, 0.7, 0.5, 0.08, '#e9b44c', 0.08 ); } } ],
		wedge: [ '#ffc629', { w: 2.05, l: 4.5, cab: [ - 0.2, 0.95 ], extra: ( w, l ) => { shape( [ [ - 0.12, - l / 2 + 0.12 ], [ 0.12, - l / 2 + 0.12 ], [ 0.34, - 0.85 ], [ - 0.34, - 0.85 ] ], INK, 0 ); box( - w / 2 - 0.05, l / 2 - 0.5, w + 0.1, 0.34, 0.06, INK, 0 ); for ( const s of [ - 1, 1 ] ) box( s * 0.55 - 0.2, 1.4, 0.4, 0.32, 0.05, '#4a4460', 0.06 ); } } ],
		tank: [ '#6a86a0', { w: 2.3, l: 5.6, cab: [ - 1.55, 2.2 ], roof: '#8fa8bd', extra: ( w ) => { g.fillStyle = CREAM; g.fillRect( - w / 2 + 0.12, 0.9, w - 0.24, 0.34 ); disc( 0, - 0.1, 0.5, '#e9b44c', 0.1 ); g.fillStyle = INK; g.font = '900 0.75px sans-serif'; g.textAlign = 'center'; g.fillText( '$', 0, 0.17 ); for ( const s of [ - 0.95, 0.78 ] ) for ( const y of [ - 0.8, 1.7 ] ) disc( s + 0.08, y, 0.08, INK, 0 ); } } ],
		muscle: [ RED, { w: 2.05, l: 4.6, extra: ( w, l ) => { for ( const o of [ - 0.26, 0.26 ] ) { g.fillStyle = CREAM; g.fillRect( o - 0.13, - l / 2 + 0.1, 0.26, 1.15 ); g.fillRect( o - 0.13, - 0.4, 0.26, 1.6 ); g.fillRect( o - 0.13, l / 2 - 0.55, 0.26, 0.3 ); } box( - w / 2 + 0.02, l / 2 - 0.42, w - 0.04, 0.3, 0.08, '#c4242c', 0.1 ); } } ],
	};
	const STEEL = '#a9b7c4', IRON = '#6d6585', GOLD = '#e9b44c', TEAL = '#2ea7b3';
	// One of them with everything that's been bolted on it, each level something you can see.
	function dressed( id, ups = {} ) {

		const [ paint, look ] = MINE[ id ], w = look.w, l = look.l, [ c0, c1 ] = look.cab ?? [ - 0.55, 1.35 ], KEYS = [ 'engine', 'armour', 'tyres', 'nitro', 'ram', 'boot', 'springs', 'blast', 'oil', 'mines', 'rocket', 'slam' ], [ engine, armour, tyres, nitro, ram, boot, springs, blast, oil, mines, rocket, slam ] = KEYS.map( ( k, i ) => Math.min( i > 5 ? 3 : 5, ups[ k ] ?? 0 ) ),
			// (Past those it's all on there, so it's what it's made of that goes up: copper, blue steel, gold.)
			metal = ( k, plain, from = 5 ) => [ plain, '#d9824a', '#7fc4ee', '#ffcf3f' ][ Math.max( 0, Math.min( 3, ( ups[ k ] ?? 0 ) - from ) ) ], both = f => { f( - 1 ); f( 1 ); }, x = w / 2, front = - l / 2, back = l / 2, bolt = ( a, b ) => disc( a, b, 0.055, INK, 0 );
		// Under it: springs at the corners, fat tyres, the shockwave's ring of coils.
		if ( springs ) both( s => { for ( const y of [ front + 0.55, back - 0.55 ] ) for ( let k = 0; k <= springs; k ++ ) box( s * ( x + 0.1 + k * 0.1 ) - 0.09, y - 0.26, 0.18, 0.52, 0.09, k % 2 ? GOLD : metal( 'springs', '#ffe14d', 3 ), 0.07 ); } );
		if ( tyres ) both( s => { for ( const y of [ - l * 0.31, l * 0.3 ] ) { const fat = 0.3 + tyres * 0.07, long = 0.86 + tyres * 0.05, x0 = s > 0 ? x - 0.16 : - x + 0.16 - fat; box( x0, y - long / 2, fat, long, 0.1, INK, 0 ); if ( tyres > 2 ) for ( let k = 0; k < 4; k ++ ) box( x0, y - long / 2 + 0.08 + k * long / 4, fat, 0.07, 0, metal( 'tyres', IRON ), 0 ); } } );
		// Behind: a pipe for each level, and flames painted round the last of them.
		for ( let k = 0; k < nitro; k ++ ) { const p = ( k - ( nitro - 1 ) / 2 ) * 0.34; box( p - 0.11, back - 0.12, 0.22, 0.42, 0.05, metal( 'nitro', STEEL ), 0.07 ); disc( p, back + 0.24, 0.05, INK, 0 ); }
		coach( paint, look );
		// Armour: plates down the sides, then over the back, the bonnet and the glass.
		if ( armour ) both( s => { const n = Math.min( 3, armour ); for ( let k = 0; k < n; k ++ ) { const long = ( l - 1.5 ) / 3, y = - ( l - 1.5 ) / 2 + 0.15 + k * long; box( s > 0 ? x - 0.24 : - x - 0.06, y, 0.3, long - 0.05, 0.04, metal( 'armour', STEEL ), 0.07 ); bolt( s * ( x - 0.09 ), y + 0.13 ); bolt( s * ( x - 0.09 ), y + long - 0.2 ); } } );
		if ( armour > 3 ) { box( - x + 0.3, c1 + 0.02, w - 0.6, 0.42, 0.05, metal( 'armour', STEEL ), 0.07 ); both( s => bolt( s * ( x - 0.44 ), c1 + 0.22 ) ); }
		if ( armour > 4 ) for ( let k = - 2; k < 3; k ++ ) box( k * 0.27 - 0.035, c0 - 0.62, 0.07, 0.72, 0, INK, 0 );
		// The engine, coming up through the bonnet.
		const nose = ( front + c0 - 0.6 ) / 2, deep = Math.max( 0.5, c0 - 0.75 - front );
		if ( engine === 1 ) both( s => box( s * 0.3 - 0.08, nose - 0.25, 0.16, 0.5, 0.05, INK, 0 ) );
		if ( engine > 1 ) { const e = Math.min( 0.95, deep * 0.62 ) * ( 0.7 + engine * 0.07 ); if ( engine > 3 ) both( s => { for ( let k = 0; k < 3; k ++ ) box( s > 0 ? 0.3 : - 0.72, nose - e / 2 + 0.03 + k * e / 3, 0.42, e / 3 - 0.09, 0.05, GOLD, 0.05 ); } ); box( - 0.36, nose - e / 2, 0.72, e, 0.08, engine > 2 ? metal( 'engine', STEEL ) : IRON, 0.09 ); box( - 0.24, nose - e / 2 + 0.08, 0.48, 0.17, 0.05, INK, 0 ); if ( engine > 2 ) for ( let k = 0; k < 2; k ++ ) box( - 0.24, nose + k * 0.17, 0.48, 0.07, 0, IRON, 0 ); if ( engine > 4 ) both( s => disc( s * 0.17, nose - e / 2 + 0.16, 0.13, RED, 0.06 ) ); }
		// The ram bar.
		if ( ram ) { const out = 0.1 + ram * 0.05; box( - x + 0.1 - ram * 0.03, front - out, w - 0.2 + ram * 0.06, 0.12 + ram * 0.035, 0.05, ram > 3 ? metal( 'ram', RED ) : IRON, 0.08 ); both( s => box( s * 0.5 - 0.07, front - out + 0.05, 0.14, 0.4, 0.03, IRON, 0.05 ) ); if ( ram > 2 ) for ( let k = 0; k < ( ram > 4 ? 5 : 3 ); k ++ ) { const n = ram > 4 ? 5 : 3, p = ( k - ( n - 1 ) / 2 ) * ( w - 0.3 ) / n; shape( [ [ p - 0.16, front - out + 0.03 ], [ p, front - out - 0.34 ], [ p + 0.16, front - out + 0.03 ] ], CREAM, 0.07 ); } }
		// What the boot won't hold goes on the roof: a rack, then more and more under a net.
		const y0 = Math.max( c0 + 0.5, 0.35 ), room = c1 - y0;
		if ( boot ) { for ( const y of [ y0, y0 + room * 0.85 ] ) box( - x + 0.32, y, w - 0.64, 0.09, 0, INK, 0 ); [ [ - 0.38, 0.22, 0.32, '#6fbf5a' ], [ 0.32, 0.3, 0.3, '#cf8148' ], [ - 0.3, 0.78, 0.29, GOLD ], [ 0.34, 0.8, 0.32, '#6fbf5a' ], [ 0, 0.5, 0.36, '#8fd873' ] ].slice( 0, boot ).forEach( ( [ a, b, r, c ], k ) => { if ( k % 2 ) box( a - r, y0 + b * room - r * 0.8, r * 2, r * 1.6, 0.06, c, 0.08 ); else { disc( a, y0 + b * room, r, c, 0.08 ); box( a - 0.05, y0 + b * room - 0.12, 0.1, 0.24, 0, CREAM, 0 ); } } ); }
		// What you fire: a drum of oil and a rack of mines on the back bumper, and tubes down the bonnet's edges.
		if ( oil ) { disc( - x + 0.3, back - 0.02, 0.2 + oil * 0.035, INK, 0.06 ); disc( - x + 0.3, back - 0.02, 0.11 + oil * 0.02, '#7a6ea8', 0.04 ); }
		for ( let k = 0; k < mines; k ++ ) { disc( x - 0.28, back + 0.1 - k * 0.3, 0.16, IRON, 0.06 ); disc( x - 0.28, back + 0.1 - k * 0.3, 0.06, RED, 0 ); }
		if ( slam ) both( s => box( s > 0 ? x - 0.1 : - x - 0.1 - slam * 0.05, l * 0.02, 0.2 + slam * 0.05, 0.5 + slam * 0.1, 0.05, GOLD, 0.07 ) );
		if ( rocket ) both( s => { const wide = 0.16 + rocket * 0.04; box( s * ( x - 0.2 ) - wide / 2, front + 0.15, wide, 1.05, 0.05, '#4d8a45', 0.07 ); shape( [ [ s * ( x - 0.2 ) - wide / 2, front + 0.15 ], [ s * ( x - 0.2 ), front - 0.12 ], [ s * ( x - 0.2 ) + wide / 2, front + 0.15 ] ], RED, 0.05 ); } );
		// The shockwave's dish, behind the glass at the back.
		if ( blast ) { const y = Math.min( back - 0.42, c1 + 0.62 ), r = 0.24 + blast * 0.05; disc( 0, y, r, metal( 'blast', TEAL, 3 ), 0.09 ); disc( 0, y, r * 0.6, '#8fd0dc', 0.06 ); disc( 0, y, r * 0.25, CREAM, 0 ); if ( blast > 1 ) both( s => box( s * ( r + 0.16 ) - 0.07, y - 0.2, 0.14, 0.4, 0.05, TEAL, 0.06 ) ); if ( blast > 2 ) both( s => disc( s * ( r + 0.16 ), y - 0.26, 0.09, '#ffe14d', 0.04 ) ); }

	}
	// (Room for the widest and longest of it: put down once here, and drawn again as it's dressed.)
	put( 'mine', 3.6, 7.4, () => dressed( 'banger' ), 84 );

	// The crew from above, looking up the page: out of the window with
	// something that gets bigger. Not anybody real.
	const HAIR = { dot: [ '#d8352f', '#8a4b2a', TEAL ], mack: [ '#3b2a4a', '#c98a4a', '#e98a1c' ] };
	for ( const id of [ 'dot', 'mack' ] ) for ( let n = 2; n < 5; n ++ ) put( `${ id }${ n - 1 }`, 1.5, 3, () => {

		const [ hat, skin, coat ] = HAIR[ id ];
		{ const long = [ 0, 0, 0.75, 0.95, 1.1 ][ n ], wide = [ 0, 0, 0.13, 0.15, 0.22 ][ n ]; box( - wide / 2, - 0.35 - long, wide, long, 0.03, n > 3 ? GOLD : IRON, 0.06 ); if ( n > 2 ) box( - 0.13, - 0.62, 0.26, 0.2, 0.05, INK, 0 ); if ( n > 3 ) box( - 0.16, - 0.42 - long, 0.32, 0.14, 0.03, IRON, 0.05 ); for ( const s of [ - 1, 1 ] ) { line( [ [ s * 0.3, 0.02 ], [ s * 0.08, - 0.5 ] ], 0.24 ); line( [ [ s * 0.3, 0.02 ], [ s * 0.08, - 0.5 ] ], 0.14, coat ); disc( s * 0.08, - 0.52, 0.09, skin, 0.04 ); } }
		box( - 0.42, - 0.18, 0.84, 0.42, 0.2, coat, 0.07 ); disc( 0, 0, 0.25, hat, 0.07 );
		if ( id === 'dot' ) { shape( [ [ - 0.1, 0.18 ], [ 0.1, 0.18 ], [ 0.17, 0.46 ], [ - 0.17, 0.46 ] ], hat, 0.05 ); for ( const [ a, b ] of [ [ - 0.09, - 0.08 ], [ 0.1, 0 ], [ - 0.02, 0.12 ] ] ) disc( a, b, 0.035, CREAM, 0 ); } else { box( - 0.24, - 0.3, 0.48, 0.13, 0.05, hat, 0.05 ); disc( 0, 0, 0.07, '#e98a1c', 0.03 ); }

	}, 100 );
	// The hijackers' car.
	put( 'rival0', 2.7, 5, () => coach( '#3a2f58', { w: 2, l: 4.6, roof: '#2c2346', extra: ( w, l ) => { box( - 0.32, - l / 2 + 0.12, 0.64, l - 0.3, 0.05, '#c6f04a', 0 ); box( - w / 2 + 0.02, l / 2 - 0.4, w - 0.04, 0.26, 0.06, '#c6f04a', 0.08 ); } } ) );
	at.rival1 = at.rival0;
	// More police: a motorbike, an unmarked car that isn't fooling anybody, and one with somebody up through the roof.
	const lit = ( n, y, s = 1 ) => { box( - 0.5 * s, y, 0.5 * s, 0.3, 0.06, n ? '#8f1d36' : '#ff6b6b', 0.07 ); box( 0, y, 0.5 * s, 0.3, 0.06, n ? '#7cc7ff' : '#1d3f9f', 0.07 ); };
	for ( const n of [ 0, 1 ] ) {

		put( `bike${ n }`, 1.7, 3, () => { box( - 0.13, - 1.2, 0.26, 2.4, 0.1, INK, 0 ); box( - 0.3, - 0.75, 0.6, 1.5, 0.22, '#f7f0e2' ); line( [ [ - 0.5, - 0.62 ], [ 0.5, - 0.62 ] ], 0.13 ); lit( n, 0.72, 0.75 ); for ( const s of [ - 1, 1 ] ) { line( [ [ s * 0.3, 0.1 ], [ s * 0.44, - 0.55 ] ], 0.24 ); line( [ [ s * 0.3, 0.1 ], [ s * 0.44, - 0.55 ] ], 0.13, '#2b3a8c' ); } box( - 0.4, - 0.12, 0.8, 0.5, 0.2, '#2b3a8c', 0.08 ); disc( 0, 0, 0.27, '#f7f0e2', 0.08 ); g.fillStyle = '#ffc629'; g.fillRect( - 0.05, - 0.24, 0.1, 0.48 ); }, 46 );
		put( `sly${ n }`, 2.7, 5, () => coach( '#3b3650', { w: 2, l: 4.7, roof: '#2a2540', extra: ( w, l ) => { box( - 0.62, - l / 2 + 0.3, 0.5, 0.2, 0.05, n ? '#7cc7ff' : '#1d3f9f', 0.06 ); box( 0.12, - l / 2 + 0.3, 0.5, 0.2, 0.05, n ? '#8f1d36' : '#ff6b6b', 0.06 ); line( [ [ 0.5, 0.95 ], [ 0.75, 1.75 ] ], 0.06 ); } } ) );
		put( `gun${ n }`, 2.7, 5, () => coach( '#2b3a8c', { w: 2.05, l: 4.7, roof: '#f7f0e2', extra: () => { lit( n, - 0.42, 1.35 ); disc( 0, 0.55, 0.5, INK, 0 ); box( - 0.36, 0.38, 0.72, 0.4, 0.2, '#57527a', 0.07 ); disc( 0, 0.52, 0.24, '#2b3a8c', 0.07 ); box( - 0.06, 0.38, 0.12, 0.2, 0.02, '#ffc629', 0 ); } } ) );

	}
	put( 'ring', 2.1, 2.1, () => { g.lineWidth = 0.13; g.strokeStyle = '#fff'; g.beginPath(); g.arc( 0, 0, 0.95, 0, 7 ); g.stroke(); }, 120 );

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
	put( 'bomb', 1.5, 1.5, () => { for ( let i = 0; i < 6; i ++ ) { g.save(); g.rotate( i * Math.PI / 3 ); box( - 0.08, - 0.66, 0.16, 0.3, 0.04, IRON, 0.05 ); g.restore(); } disc( 0, 0, 0.44, '#4a4460', 0.09 ); disc( 0, 0, 0.17, RED, 0.06 ); }, 40 );
	put( 'rocket', 1.1, 2.5, () => { shape( [ [ - 0.45, 1 ], [ - 0.2, 0.3 ], [ 0.2, 0.3 ], [ 0.45, 1 ] ], RED, 0.07 ); box( - 0.21, - 0.6, 0.42, 1.6, 0.05, CREAM, 0.08 ); shape( [ [ - 0.21, - 0.58 ], [ 0, - 1.14 ], [ 0.21, - 0.58 ] ], RED, 0.08 ); }, 40 );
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

	return { dress: ( id, ups ) => redo( 'mine', () => dressed( id, ups ) ) };

}

// The crew's faces, for their cards in the hideout: 100 across, on a canvas of its own.
export function portrait( id, g ) {

	const INK = '#241d3d', fill = ( c, w = 4 ) => { g.fillStyle = c; g.fill(); if ( w ) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } }, oval = ( x, y, a, b, c, w ) => { g.beginPath(); g.ellipse( x, y, a, b, 0, 0, 7 ); fill( c, w ); }, path = ( d, c, w ) => { const p = new Path2D( d ); if ( c ) { g.fillStyle = c; g.fill( p ); } if ( w !== 0 ) { g.lineWidth = w ?? 4; g.strokeStyle = INK; g.stroke( p ); } };
	g.lineJoin = g.lineCap = 'round';
	g.fillStyle = id === 'dot' ? '#ffe14d' : '#8fd0dc'; g.fillRect( 0, 0, 100, 100 );
	if ( id === 'dot' ) {

		path( 'M18 104 Q20 78 50 78 Q80 78 82 104 Z', '#2ea7b3' );
		path( 'M20 60 Q14 88 28 92 L34 62 Z', '#5a2f1f' );
		oval( 50, 52, 26, 29, '#c98457' );
		path( 'M22 46 Q22 14 50 14 Q78 14 78 46 Q64 32 50 34 Q36 32 22 46 Z', '#d8352f' ); path( 'M76 40 Q92 40 94 54 Q84 54 77 47 Z', '#d8352f' );
		for ( const [ x, y ] of [ [ 34, 30 ], [ 48, 23 ], [ 63, 29 ] ] ) oval( x, y, 3, 3, '#fff0cc', 0 );
		oval( 40, 52, 3.4, 4.4, INK, 0 ); oval( 61, 52, 3.4, 4.4, INK, 0 );
		path( 'M33 44 L45 42', null, 4 ); path( 'M56 41 L68 45', null, 4 );
		path( 'M41 66 Q52 74 63 63', null, 4 );

	} else {

		path( 'M10 104 Q12 78 50 78 Q88 78 90 104 Z', '#e98a1c' );
		oval( 50, 52, 28, 28, '#f0b98a' );
		path( 'M22 52 Q20 88 50 90 Q80 88 78 52 Q70 62 50 61 Q30 62 22 52 Z', '#6b3f2a' );
		path( 'M20 44 Q18 12 50 12 Q82 12 80 44 Z', '#3b2a4a' ); path( 'M17 38 H83 V49 H17 Z', '#57407a' ); oval( 50, 11, 7, 7, '#e98a1c' );
		oval( 40, 56, 3.2, 3.8, INK, 0 ); oval( 61, 56, 3.2, 3.8, INK, 0 );
		path( 'M42 74 H60', '#fff0cc', 4 );

	}

}
