// The working places along a main road, drawn on the plain buildings they're in (trade-plan.js says which and where): a car dealer's glass
// front, flags and tall sign; a garage's doors, one of them up; a drive-through's lane, window and menu board; a car wash's tunnel;
// self-storage's rows of bright doors. Their names are in plain letters. The cars are extras.js's.
import { CanvasTexture, Float32BufferAttribute, BufferGeometry, Group, Mesh, MeshLambertMaterial, SRGBColorSpace, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';
import { baysOf } from './trade-plan.js';

const FAR = 520;
const WHITE = 0xf1f1ec, DARK = 0x1b1d20, GLASS = 0x3a4d58, PALE = 0x9fb3bb, STEEL = 0xb9bec0, TYRE = 0x1a1b1d, TAR = 0x45464a, YELLOW = 0xe7b92a, LIFT = 0x2b62b0;
// Each one's colour: deep enough for white letters.
const PAINTS = { dealer: [ 0x1f2c3c, 0x8e1b20, 0x1d4f8c, 0x2b2d30, 0x0f5a4a ], repair: [ 0x1d4f8c, 0x9c2320, 0x2b2d30, 0x2d6a3e, 0xa8581a ], fast: [ 0xa82222, 0x8a3b16, 0x1f6b45, 0x5a2434, 0x20528c ], wash: [ 0x1577a8, 0x1d4f8c, 0x15807a ], storage: [ 0xc4541a, 0x1d5fa8, 0x2c7a46, 0xa82222 ] };
const DOORS = [ 0xdfe1de, 0xc8cdcf, 0xe6e2d6 ];
export const paintOfTrade = ( { kind, seed } ) => PAINTS[ kind ][ seed % PAINTS[ kind ].length ];

// A roller or panel door in a wall, its foot at y0; `up` of it open.
function door( here, x0, x1, y0, y1, hex, rows = 5, glazed = - 1 ) {

	for ( let r = 0; r < rows; r ++ ) {

		const lo = y0 + ( y1 - y0 ) * r / rows, hi = y0 + ( y1 - y0 ) * ( r + 1 ) / rows;
		here.quad( [ x0, lo + 0.03, 0.09 ], [ x1, lo + 0.03, 0.09 ], [ x1, hi, 0.09 ], [ x0, hi, 0.09 ], [ 0, 0, 1 ], hex );
		here.quad( [ x0, lo, 0.07 ], [ x1, lo, 0.07 ], [ x1, lo + 0.03, 0.09 ], [ x0, lo + 0.03, 0.09 ], [ 0, 0, 1 ], DARK );
		if ( r === glazed ) for ( let q = 0; q < 3; q ++ ) { const l = ( x1 - x0 ) / 3; here.quad( [ x0 + q * l + 0.12, lo + 0.13, 0.1 ], [ x0 + ( q + 1 ) * l - 0.12, lo + 0.13, 0.1 ], [ x0 + ( q + 1 ) * l - 0.12, hi - 0.1, 0.1 ], [ x0 + q * l + 0.12, hi - 0.1, 0.1 ], [ 0, 0, 1 ], GLASS ); }

	}

}
const pane = ( here, x0, x1, y0, y1, z, hex ) => here.quad( [ x0, y0, z ], [ x1, y0, z ], [ x1, y1, z ], [ x0, y1, z ], [ 0, 0, 1 ], hex );
// A tyre lying flat, in a stack.
function tyres( here, x, z, y, many ) {

	const N = 10, ring = q => Array.from( { length: N }, ( _, k ) => [ x + Math.cos( k / N * Math.PI * 2 ) * q, z + Math.sin( k / N * Math.PI * 2 ) * q ] );
	for ( let k = 0; k < many; k ++ ) { here.upright( ring( 0.33 ), y + k * 0.23, y + k * 0.23 + 0.2, TYRE ); here.upright( ring( 0.27 ), y + k * 0.23 + 0.2, y + ( k + 1 ) * 0.23, 0x0e0f10 ); }

}

/** One of them into `parts`; at( e, n ) the ground's height. @returns signs: [ { at: [ e, y, n ], out, wide, tall, text, hex, back (m to its other face, or 0) } ] */
export function layTrade( parts, one, at ) {

	const signs = [], colour = paintOfTrade( one ), { kind, name, seed, long, high, room } = one;
	// A frame on a wall: x along it, up from the ground at its middle, z out.
	const on = ( { at: [ e, n ], out: [ ox, oy ] } ) => {

		const y = Math.max( at( e + ox, n + oy ), at( e, n ) ), spot = ( x, z ) => [ e - oy * x + ox * z, n + ox * x + oy * z ];
		return {
			here: parts.within( ( [ x, up, z ] ) => { const [ a, b ] = spot( x, z ); return [ a, y + up, b ]; } ), lie: ( x, z ) => at( ...spot( x, z ) ) - y,
			sign: ( x, up, z, wide, tall, text = name, back = 0, hex = colour ) => { const [ a, b ] = spot( x, z ); signs.push( { at: [ a, y + up, b ], out: [ ox, oy ], wide, tall, text, hex, back } ); },
		};

	};
	const { here, lie, sign } = on( one );
	// A strip of paving that lies on the ground, x0 to x1 by z0 to z1.
	const laid = ( { here, lie }, x0, x1, z0, z1, hex, up = 0.05 ) => { const n = Math.max( 1, Math.ceil( ( x1 - x0 ) / 4 ) ); for ( let k = 0; k < n; k ++ ) { const a = x0 + ( x1 - x0 ) * k / n, b = x0 + ( x1 - x0 ) * ( k + 1 ) / n; here.quad( [ a, lie( a, z0 ) + up, z0 ], [ b, lie( b, z0 ) + up, z0 ], [ b, lie( b, z1 ) + up, z1 ], [ a, lie( a, z1 ) + up, z1 ], [ 0, 1, 0 ], hex ); } };
	const letters = ( wide, tall ) => Math.min( wide, Math.max( tall * 2.4, name.length * tall * 0.62 + tall ) );
	// A tall sign by the road, read from both ways along it: a board across the front, on two legs.
	const tallSign = ( x, z, h, wide, tall ) => {

		const g = lie( x, z );
		for ( const s of [ - 1, 1 ] ) here.box( x - 0.1, x + 0.1, g - 0.6, g + h - tall, z + s * wide * 0.3 - 0.1, z + s * wide * 0.3 + 0.1, STEEL );
		here.box( x - 0.16, x + 0.16, g + h - tall - 0.1, g + h + 0.1, z - wide / 2 - 0.1, z + wide / 2 + 0.1, colour );
		const [ ox, oy ] = one.out, [ e, n ] = one.at, y = Math.max( at( e + ox, n + oy ), at( e, n ) );
		for ( const s of [ 1, - 1 ] ) signs.push( { at: [ e - oy * ( x + s * 0.175 ) + ox * z, y + g + h - tall / 2, n + ox * ( x + s * 0.175 ) + oy * z ], out: [ - oy * s, ox * s ], wide, tall, text: name, hex: colour, back: 0 } );

	};

	if ( kind === 'dealer' ) {

		const W = Math.min( long - 0.3, 36 ), top = Math.min( high - 0.15, 5.6 ), band = Math.min( 1.25, top * 0.26 ), glass = top - band;
		pane( here, - W / 2, W / 2, 0.12, glass, 0.1, GLASS );
		here.box( - W / 2, W / 2, - 0.6, 0.14, 0, 0.2, STEEL );
		const n = Math.max( 2, Math.round( W / 2.3 ) );
		for ( let k = 0; k <= n; k ++ ) here.box( - W / 2 + k * W / n - 0.045, - W / 2 + k * W / n + 0.045, 0.1, glass, 0.08, 0.2, WHITE );
		here.box( - W / 2, W / 2, glass * 0.62, glass * 0.62 + 0.08, 0.08, 0.17, WHITE );
		// (Its doors, and the light bands of a ceiling seen through the glass.)
		pane( here, - 1.1, 1.1, 0.12, 2.5, 0.13, PALE ); here.box( - 0.04, 0.04, 0.1, 2.5, 0.12, 0.22, WHITE ); here.box( - 1.25, 1.25, 2.5, 2.64, 0.05, 1.2, colour );
		for ( let k = 0; k < n; k ++ ) pane( here, - W / 2 + ( k + 0.2 ) * W / n, - W / 2 + ( k + 0.8 ) * W / n, glass - 0.34, glass - 0.26, 0.115, 0xf4f0dc );
		here.box( - W / 2 - 0.25, W / 2 + 0.25, glass, top + 0.12, 0, 0.55, WHITE );
		for ( const s of [ - 1, 1 ] ) here.box( s * ( W / 2 + 0.05 ) - 0.2, s * ( W / 2 + 0.05 ) + 0.2, - 0.6, glass, 0, 0.55, WHITE );
		const wide = letters( W * 0.7, band * 0.72 );
		sign( 0, glass + band / 2 + 0.04, 0.565, wide, band * 0.8 );
		if ( room > 7 ) {

			// Flags down the edge of the lot, and the tall sign at its corner.
			const z = Math.min( room - 1.1, 15 ), half = Math.min( 19, W / 2 + 4 );
			for ( let k = 0, x = - half; x <= half; x += 7.6, k ++ ) { const g = lie( x, z ); here.box( x - 0.04, x + 0.04, g - 0.5, g + 5.4, z - 0.04, z + 0.04, WHITE ); for ( const s of [ 1, - 1 ] ) { here.quad( [ x + 0.05, g + 2.6, z + s * 0.01 ], [ x + 0.72, g + 2.9, z + s * 0.01 ], [ x + 0.78, g + 4.9, z + s * 0.01 ], [ x + 0.05, g + 5.35, z + s * 0.01 ], [ 0, 0, s ], k % 2 ? colour : WHITE ); } }
			tallSign( ( seed % 2 ? 1 : - 1 ) * ( half + 1.4 ), z - 1, 7.4, 3.6, 1.5 );

		}

	} else if ( kind === 'repair' ) {

		const { n, W, office, shift } = baysOf( one ), tall = Math.min( 3.5, high - 0.65 ), x0 = shift - n * W / 2, paint = DOORS[ seed % DOORS.length ], up = room > 5 ? ( seed >>> 2 ) % n : - 1;
		for ( let k = 0; k <= n; k ++ ) here.box( x0 + k * W - 0.17, x0 + k * W + 0.17, - 0.6, tall, 0, 0.16, colour );
		for ( let k = 0; k < n; k ++ ) {

			const a = x0 + k * W + 0.17, b = a + W - 0.34, foot = Math.min( 0, lie( ( a + b ) / 2, 0.5 ) );
			if ( k !== up ) { door( here, a, b, foot, tall, paint, 5, 2 ); continue; }
			// (Open: dark inside, the posts and arms of its lift, a light at the back.)
			pane( here, a, b, foot, tall, 0.03, DARK ); here.box( a, b, tall - 0.34, tall, 0.03, 0.15, paint );
			for ( const x of [ a + 0.35, b - 0.35 ] ) here.box( x - 0.13, x + 0.13, foot, tall - 0.5, 0.04, 0.12, LIFT );
			here.box( a + 0.35, b - 0.35, 1.5, 1.64, 0.04, 0.1, LIFT ); pane( here, a + 0.7, b - 0.7, tall - 0.62, tall - 0.54, 0.05, 0xf6f2dc );

		}
		const top = Math.min( high - 0.05, tall + 1.15 );
		here.box( x0 - 0.17, x0 + n * W + 0.17, tall, top, 0, 0.22, colour );
		sign( shift, ( tall + top ) / 2, 0.235, letters( n * W - 0.2, ( top - tall ) * 0.62 ), ( top - tall ) * 0.86 );
		if ( office ) { const x = shift + ( shift > 0 ? - 1 : 1 ) * ( n * W / 2 + 0.4 + office / 2 ); pane( here, x - 1.5, x + 1.5, 0.6, 2.5, 0.05, GLASS ); pane( here, x - 0.5, x + 0.5, 0, 2.3, 0.07, PALE ); here.box( x - 1.65, x + 1.65, 2.5, 2.66, 0, 0.9, colour ); if ( room > 3 ) tyres( here, x - 1.2, 0.5, lie( x - 1.2, 0.5 ), 3 + seed % 4 ); }

	} else if ( kind === 'fast' ) {

		const W = long - 0.2, tall = Math.min( 2.9, high - 0.9 );
		pane( here, - W / 2 + 0.4, W / 2 - 0.4, 0.45, tall, 0.05, GLASS );
		for ( let x = - W / 2 + 0.4; x < W / 2; x += ( W - 0.8 ) / Math.max( 2, Math.round( W / 2 ) ) ) here.box( x - 0.05, x + 0.05, 0.4, tall, 0.03, 0.14, WHITE );
		pane( here, - 0.95, 0.95, 0, 2.35, 0.08, PALE );
		// (The coloured band round the eaves, leaning out.)
		const top = high + 0.15, foot = Math.max( tall + 0.05, top - 1.5 );
		here.quad( [ - W / 2 - 0.1, foot, 0.75 ], [ W / 2 + 0.1, foot, 0.75 ], [ W / 2 + 0.1, top, 0.15 ], [ - W / 2 - 0.1, top, 0.15 ], [ 0, 0.3, 1 ], colour );
		here.quad( [ - W / 2 - 0.1, foot, 0 ], [ W / 2 + 0.1, foot, 0 ], [ W / 2 + 0.1, foot, 0.75 ], [ - W / 2 - 0.1, foot, 0.75 ], [ 0, - 1, 0 ], WHITE );
		for ( const s of [ - 1, 1 ] ) here.quad( [ s * ( W / 2 + 0.1 ), foot, 0 ], [ s * ( W / 2 + 0.1 ), foot, 0.75 ], [ s * ( W / 2 + 0.1 ), top, 0.15 ], [ s * ( W / 2 + 0.1 ), top, 0 ], [ s, 0, 0 ], colour );
		sign( 0, ( foot + top ) / 2, 0.8, letters( W * 0.8, 0.8 ), 0.95 );
		if ( room > 5 ) tallSign( ( seed % 2 ? 1 : - 1 ) * Math.min( long / 2 + 2, 12 ), Math.min( room - 1.4, 12 ), 7, 3, 1.3 );
		if ( one.lane ) {

			// Round the side: the lane, the window with its little roof, and before it the bar to clear and the board to order from.
			const side = on( one.lane ), { here: by } = side, L = Math.min( one.lane.long, 24 ), a = - L / 2, b = L / 2, back = a + 1.2;
			laid( side, a, b, 0.9, 4.2, TAR, 0.05 );
			for ( const z of [ 0.9, 4.1 ] ) laid( side, a, b, z, z + 0.12, YELLOW, 0.065 );
			for ( let x = a + 1.4; x < b - 2; x += 6 ) { const g = side.lie( x, 2.5 ) + 0.075; by.quad( [ x, g, 2.42 ], [ x + 1.3, g, 2.42 ], [ x + 1.3, g, 2.58 ], [ x, g, 2.58 ], [ 0, 1, 0 ], WHITE ); by.quad( [ x + 1.3, g, 2.15 ], [ x + 2, g, 2.5 ], [ x + 2, g, 2.5 ], [ x + 1.3, g, 2.85 ], [ 0, 1, 0 ], WHITE ); }
			pane( by, 1.2, 2.9, 1.0, 2.1, 0.06, PALE ); by.box( 1.1, 3, 0.9, 1, 0, 0.3, STEEL ); by.box( 0.6, 3.5, 2.4, 2.75, 0, 1.3, colour );
			const g = side.lie( back, 4.6 ), h = side.lie( back + 3.4, 4.9 );
			by.box( back - 0.07, back + 0.07, g - 0.5, g + 3.1, 4.53, 4.67, YELLOW ); by.box( back - 0.05, back + 0.05, g + 2.95, g + 3.1, 1.2, 4.6, YELLOW );
			by.box( back + 2.2, back + 4.6, h + 0.7, h + 2.1, 4.84, 4.98, DARK ); by.box( back + 2.4, back + 2.55, h - 0.4, h + 0.7, 4.86, 4.96, STEEL ); by.box( back + 4.25, back + 4.4, h - 0.4, h + 0.7, 4.86, 4.96, STEEL );
			for ( let k = 0; k < 3; k ++ ) by.quad( [ back + 2.3 + k * 0.78, h + 0.8, 4.83 ], [ back + 2.98 + k * 0.78, h + 0.8, 4.83 ], [ back + 2.98 + k * 0.78, h + 2, 4.83 ], [ back + 2.3 + k * 0.78, h + 2, 4.83 ], [ 0, 0, - 1 ], [ 0xf3ead0, 0xe9c98a, 0xf3ead0 ][ k ] );

		}

	} else if ( kind === 'wash' ) {

		const tall = Math.min( 3.2, high - 0.5 ), ways = long > 13 ? 2 : 1, step = Math.min( 5.2, long / ways );
		for ( let k = 0; k < ways; k ++ ) {

			const x = ( k - ( ways - 1 ) / 2 ) * step, w = Math.min( 1.9, step / 2 - 0.35 );
			pane( here, x - w, x + w, 0, tall, 0.03, DARK );
			for ( const s of [ - 1, 1 ] ) { here.box( x + s * w - 0.16, x + s * w + 0.16, - 0.5, tall + 0.3, 0, 0.35, colour ); for ( const [ u, hex ] of [ [ 0.55, 0xc22b2b ], [ 0.98, 0x1f63b4 ] ] ) here.box( x + s * ( w - u ) - 0.19, x + s * ( w - u ) + 0.19, 0.1, tall - 0.35, 0.04, 0.16, hex ); }
			here.box( x - w - 0.16, x + w + 0.16, tall, tall + 0.3, 0, 0.35, YELLOW );
			if ( room > 4 ) { const g = lie( x + w + 0.7, 3 ); here.box( x + w + 0.5, x + w + 0.9, g - 0.3, g + 1.5, 2.8, 3.2, colour ); pane( here, x + w + 0.56, x + w + 0.84, g + 0.9, g + 1.3, 3.21, PALE ); }

		}
		if ( high > tall + 0.9 ) sign( 0, Math.min( high - 0.45, tall + 0.85 ), 0.1, letters( long * 0.85, 0.65 ), 0.8 );
		else if ( room > 5 ) tallSign( long / 2 + 1, Math.min( room - 1.4, 8 ), 5.4, 2.8, 1 );

	} else {

		// Self-storage: door after door, all one colour.
		let n = 0;
		for ( const wall of one.doors ) {

			const side = on( wall ), many = Math.floor( ( wall.long - 1 ) / 3.1 );
			for ( let k = 0; k < many && n < 70; k ++ ) {

				const x = ( k - ( many - 1 ) / 2 ) * 3.1, foot = side.lie( x, 0.6 );
				if ( wall.at === one.at && Math.abs( x ) < 2.2 && many > 3 || foot > 0.8 || foot < - 2.5 ) continue;
				door( side.here, x - 1.3, x + 1.3, foot, Math.min( foot + 2.4, high - 0.4 ), colour, 4 ); n ++;

			}

		}
		pane( here, - 1.6, 1.6, 0, Math.min( 2.5, high - 0.8 ), 0.06, GLASS ); here.box( - 0.05, 0.05, 0, Math.min( 2.5, high - 0.8 ), 0.05, 0.13, WHITE ); here.box( - 1.9, 1.9, Math.min( 2.5, high - 0.8 ), Math.min( 2.68, high - 0.62 ), 0, 1.2, colour );
		const size = Math.min( 1.7, ( high - 2.8 ) * 0.7 );
		if ( size > 0.45 ) sign( 0, Math.min( high - size / 2 - 0.15, 2.9 + size ), 0.06, letters( long * 0.8, size * 0.75 ), size );

	}
	return signs;

}

// The names, in pictures of 2 by 10: [ one mesh each picture ].
const COLUMNS = 2, ROWS = 10, CELL = [ 512, 96 ];
function lettered( signs ) {

	const sheets = [], known = new Map();
	for ( const s of signs ) {

		// (A board's own shape is kept: its words aren't stretched.)
		const shape = Math.round( Math.min( 5.3, s.wide / s.tall ) * 4 ) / 4, key = `${ s.text }|${ s.hex }|${ shape }`;
		let cell = known.get( key );
		if ( cell === undefined ) { cell = known.size; known.set( key, cell ); if ( cell % ( COLUMNS * ROWS ) === 0 ) sheets.push( { cells: [], position: [], uv: [], normal: [], x: 0, z: 0 } ); sheets.at( - 1 ).cells.push( { ...s, shape } ); }
		const sheet = sheets[ Math.floor( cell / ( COLUMNS * ROWS ) ) ], i = cell % ( COLUMNS * ROWS ), u0 = ( i % COLUMNS ) / COLUMNS, u1 = u0 + CELL[ 1 ] * shape / ( CELL[ 0 ] * COLUMNS ), v1 = 1 - Math.floor( i / COLUMNS ) / ROWS, v0 = v1 - 1 / ROWS;
		// (From outside, the words run to the reader's right.)
		const [ e, y, n ] = s.at, [ ox, oy ] = s.out, at = ( a, b ) => [ - ( e - oy * a * s.wide / 2 ), y + b * s.tall / 2, n + ox * a * s.wide / 2 ], p = [ at( - 1, - 1 ), at( 1, - 1 ), at( 1, 1 ), at( - 1, 1 ) ], t = [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ];
		for ( const k of [ 0, 1, 2, 0, 2, 3 ] ) { sheet.position.push( ...p[ k ] ); sheet.uv.push( ...t[ k ] ); sheet.normal.push( - ox, 0, oy ); }

	}
	return sheets.map( ( { cells, position, uv, normal } ) => {

		const canvas = Object.assign( document.createElement( 'canvas' ), { width: CELL[ 0 ] * COLUMNS, height: CELL[ 1 ] * ROWS } ), c = canvas.getContext( '2d' );
		c.textAlign = 'center'; c.textBaseline = 'middle';
		cells.forEach( ( { text, hex, shape }, i ) => {

			const w = CELL[ 1 ] * shape, x = ( i % COLUMNS ) * CELL[ 0 ], y = Math.floor( i / COLUMNS ) * CELL[ 1 ];
			c.fillStyle = `#${ hex.toString( 16 ).padStart( 6, '0' ) }`; c.fillRect( x, y, w, CELL[ 1 ] );
			c.fillStyle = '#ffffff';
			// (On as many lines as lets it be biggest.)
			const words = text.split( ' ' ), set = ( many, size ) => { c.font = `700 ${ size }px "Helvetica Neue", Arial, sans-serif`; const lines = [ '' ], room = c.measureText( text ).width / many * 1.12; for ( const word of words ) { const on = lines.at( - 1 ), both = on ? `${ on } ${ word }` : word; if ( on && lines.length < many && c.measureText( both ).width > room ) lines.push( word ); else lines[ lines.length - 1 ] = both; } return { size, lines, fits: lines.every( line => c.measureText( line ).width < w - 18 ) }; };
			let best = null;
			for ( const many of [ 1, 2, 3 ] ) for ( let size = Math.floor( ( CELL[ 1 ] - 14 ) / ( many + ( many - 1 ) * 0.12 ) * 0.86 ); size > 11; size -= 2 ) { const one = set( many, size ); if ( one.fits ) { if ( ! best || size > best.size ) best = one; break; } }
			best ??= set( 2, 12 );
			c.font = `700 ${ best.size }px "Helvetica Neue", Arial, sans-serif`;
			best.lines.forEach( ( line, k ) => c.fillText( line, x + w / 2, y + CELL[ 1 ] / 2 + 2 + ( k - ( best.lines.length - 1 ) / 2 ) * best.size * 1.1, w - 10 ) );

		} );
		const map = new CanvasTexture( canvas ), geometry = new BufferGeometry();
		map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
		geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) ); geometry.setAttribute( 'normal', new Float32BufferAttribute( normal, 3 ) ); geometry.setAttribute( 'uv', new Float32BufferAttribute( uv, 2 ) );
		const mesh = new Mesh( geometry, new MeshLambertMaterial( { map } ) );
		mesh.name = 'trade-names';
		return mesh;

	} );

}

/** @param plan planTrades'; at( e, n ) the ground's height */
export function buildTrades( plan, at ) {

	const group = new Group(), solid = new Group(), cells = [], count = { cars: plan.cars.length }, parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 240 ), signs = [];
	group.name = 'trades'; solid.name = 'trades to run into';
	for ( const one of plan.list ) { signs.push( ...layTrade( parts, one, at ) ); count[ one.kind ] = ( count[ one.kind ] ?? 0 ) + 1; }
	const seen = mesh => { mesh.geometry.computeBoundingSphere(); const { center, radius } = mesh.geometry.boundingSphere; cells.push( { mesh, x: center.x, z: center.z, r: radius } ); };
	for ( const mesh of parts.meshes( steelPaint(), 'trade' ) ) {

		mesh.castShadow = mesh.receiveShadow = true;
		group.add( mesh ); seen( mesh );
		const hard = new Mesh( mesh.geometry, mesh.material );
		hard.name = 'trade'; hard.visible = false;
		solid.add( hard );

	}
	if ( typeof document !== 'undefined' ) for ( const mesh of lettered( signs ) ) { group.add( mesh ); seen( mesh ); }
	return { group, solid: solid.children.length ? solid : null, count, signs, update( camera ) { for ( const { mesh, x, z, r } of cells ) mesh.visible = Math.hypot( x - camera.x, z - camera.z ) < FAR + r; } };

}
