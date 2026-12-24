import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bogie, body, box, coloured } from './railcars.js';

// Streetcars a real city is known by, in place of the ones every place has (railcars.js): San Francisco's
// cable cars on their hills, and the rounded ones of the 1940s along Market Street and the waterfront, each
// in another city's old colours. trains.js asks here what runs on each line.

// By region (regions.js). `kinds`: the first whose outline ([ lat, lon ] corners) has most of a line in it.
const LINES = {
	// (Toronto's red ones.)
	toronto: { livery: 0xc4202b, kinds: [] },
	// (Melbourne's: dark green.)
	melbourne: { livery: 0x2c7a45, kinds: [] },
	// (Rio's little yellow open ones, up over the arches into Santa Teresa; the new silver ones downtown.)
	rio: { livery: 0xb9c2c8, kinds: [ { name: 'bonde', in: [ [ - 22.9088, - 43.1806 ], [ - 22.9088, - 43.1786 ], [ - 22.9130, - 43.1785 ], [ - 22.9200, - 43.1790 ], [ - 22.9340, - 43.1850 ], [ - 22.9340, - 43.2010 ], [ - 22.9160, - 43.1960 ], [ - 22.9130, - 43.1822 ] ] } ] },
	sanfrancisco: {
		livery: 0xc3c8ca,
		kinds: [
			// (Powell, Mason, Hyde and California Streets: north of Market Street, short of the waterfront.)
			{ name: 'cable', in: [ [ 37.7848, - 122.4081 ], [ 37.7935, - 122.3967 ], [ 37.7950, - 122.3961 ], [ 37.7995, - 122.4060 ], [ 37.8060, - 122.4118 ], [ 37.8064, - 122.4235 ], [ 37.7895, - 122.4235 ], [ 37.7885, - 122.4110 ] ] },
			// (Market Street from the Castro, and the Embarcadero.)
			{ name: 'pcc', in: [ [ 37.7610, - 122.4365 ], [ 37.7690, - 122.4300 ], [ 37.7850, - 122.4085 ], [ 37.7937, - 122.3967 ], [ 37.8062, - 122.4085 ], [ 37.8095, - 122.4235 ], [ 37.8110, - 122.4080 ], [ 37.7960, - 122.3890 ], [ 37.7775, - 122.3870 ], [ 37.7760, - 122.3950 ], [ 37.7930, - 122.3925 ], [ 37.7770, - 122.4140 ], [ 37.7660, - 122.4290 ], [ 37.7605, - 122.4345 ] ] },
		],
	},
	// New Orleans: the olive-green cars of 1923 up St Charles Avenue, their red cousins along Canal Street, Rampart Street and the river.
	neworleans: {
		livery: 0x9c2a24,
		kinds: [
			{ name: 'perley', in: [ [ 29.9519, - 90.0702 ], [ 29.9497, - 90.0676 ], [ 29.9200, - 90.0700 ], [ 29.9150, - 90.1100 ], [ 29.9400, - 90.1450 ], [ 29.9560, - 90.1290 ], [ 29.9440, - 90.0830 ] ] },
			{ name: 'canal', in: [ [ 29.9200, - 90.0300 ], [ 29.9200, - 90.1500 ], [ 30.0100, - 90.1500 ], [ 30.0100, - 90.0300 ] ] },
		],
	},
};
// Other cities' old colours: Chicago's green, Los Angeles's yellow, and so on.
export const HERITAGE = [ 0x2f6b45, 0xe2a92c, 0x2c5b96, 0xa9282c, 0x3b928c, 0xc4632a, 0x7a2230 ];
// What a kind runs at (m/s), and between which rails (m).
export const RUN = { cable: { fast: 4.3, gauge: 1.067, slot: true, every: 260 }, pcc: { fast: 9, gauge: 1.435 }, perley: { fast: 7, gauge: 1.588, hex: 0x4d5f41 }, canal: { fast: 7, gauge: 1.588, hex: 0xa52c25 }, bonde: { fast: 5, gauge: 1.1, every: 420 } };

const DEGREE = 111195;
/** What runs on this city's street rails: { livery, kindAt( e, n ) => a name of MAKE's or null }, or null for the usual. */
export function streetcarsOf( city ) {

	const own = LINES[ city?.region ];
	if ( ! own ) return null;
	const [ lat0, lon0 ] = city.origin, cos = city.cos ?? Math.cos( lat0 * Math.PI / 180 );
	const outlines = own.kinds.map( kind => [ kind.name, kind.in.map( ( [ lat, lon ] ) => [ ( lon - lon0 ) * DEGREE * cos, ( lat - lat0 ) * DEGREE ] ) ] );
	const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit; return hit; };
	return { livery: own.livery, names: own.kinds.map( kind => kind.name ), kindAt: ( e, n ) => outlines.find( ( [ , ring ] ) => inside( ring, e, n ) )?.[ 0 ] ?? null };

}

const MAROON = 0x6f1b24, CREAM = 0xeee2c4, GOLD = 0xc79a3c, WOOD = 0x8a5a32, DARK = 0x24272a, STEEL = 0x8f969b, GLASS = 0x1d2a33, ROOF = 0xd9d5c8, SKY = 0x4f86ad;
const rod = ( r, long, hex, x, y, z, sides = 6 ) => coloured( new CylinderGeometry( r, r, long, sides, 1, true ).translate( x, y + long / 2, z ), hex );

// Somebody aboard: sitting facing out (side: 1 or - 1), or standing on the running board holding on.
function rider( x, y, z, side, coat, legs, skin, sits ) {

	const at = ( w, h, d, hex, dx, dy, dz ) => box( w, h, d, hex, x + side * dx, y + dy, z + dz );
	const head = coloured( new SphereGeometry( 0.12, 7, 5 ).translate( x, y + ( sits ? 0.78 : 1.6 ), z ), skin ), hair = coloured( new SphereGeometry( 0.128, 7, 3, 0, Math.PI * 2, 0, 1.5 ).translate( x - side * 0.015, y + ( sits ? 0.8 : 1.62 ), z ), [ 0x2a1d14, 0x5a3d22, 0x17120f, 0xb08a4e ][ Math.abs( Math.round( z * 7 ) ) % 4 ] );
	return sits ? [ at( 0.24, 0.6, 0.4, coat, 0, 0.02, 0 ), at( 0.44, 0.15, 0.36, legs, 0.24, 0, 0 ), at( 0.13, 0.5, 0.34, legs, 0.42, - 0.48, 0 ), head, hair ]
		: [ at( 0.22, 0.62, 0.42, coat, 0, 0.84, 0 ), at( 0.17, 0.86, 0.32, legs, 0, 0, 0 ), box( 0.34, 0.09, 0.09, coat, x - side * 0.24, y + 1.32, z + 0.2 ), head, hair ];

}

// A Powell Street car: 8.4 m, its front half open with benches facing out over running boards, a cabin behind.
function cablecar() {

	const parts = [], put = ( ...a ) => parts.push( box( ...a ) ), W = 1.02;
	put( 1.7, 0.24, 7.4, DARK, 0, 0.36, 0 );
	for ( const z of [ 2.4, - 2.4 ] ) {

		put( 1.35, 0.26, 1.5, DARK, 0, 0.2, z );
		for ( const dz of [ - 0.5, 0.5 ] ) for ( const s of [ - 1, 1 ] ) parts.push( coloured( new CylinderGeometry( 0.29, 0.29, 0.1, 12 ).rotateZ( Math.PI / 2 ).translate( s * 0.53, 0.29, z + dz ), STEEL ) );

	}

	put( 2.04, 0.08, 8.1, WOOD, 0, 0.62, 0 );
	for ( const s of [ - 1, 1 ] ) {

		// The running boards, and what they hang from.
		put( 0.34, 0.05, 4.1, WOOD, s * 1.18, 0.36, 2.0 );
		put( 0.02, 0.22, 4.1, MAROON, s * W, 0.42, 2.0 );
		// The open part's benches, their slatted backs, and the poles to hold on to.
		put( 0.46, 0.06, 3.5, WOOD, s * 0.72, 1.04, 2.05 );
		put( 0.4, 0.36, 3.5, MAROON, s * 0.62, 0.7, 2.05 );
		for ( const y of [ 1.18, 1.34, 1.5 ] ) put( 0.04, 0.11, 3.5, WOOD, s * 0.46, y, 2.05 );
		for ( let i = 0; i < 5; i ++ ) parts.push( rod( 0.028, 1.98, i % 4 ? 0xd8c79a : CREAM, s * 0.98, 0.7, 0.32 + i * 0.89 ) );
		// The cabin's side: a panel with a gold line, a row of windows with cream posts, and the board over them.
		put( 0.07, 0.72, 3.5, MAROON, s * W, 0.68, - 1.62 );
		put( 0.02, 0.03, 3.3, GOLD, s * ( W + 0.04 ), 1.24, - 1.62 );
		put( 0.02, 0.03, 3.3, GOLD, s * ( W + 0.04 ), 0.78, - 1.62 );
		put( 0.1, 0.07, 3.56, CREAM, s * W, 1.4, - 1.62 );
		put( 0.03, 0.98, 3.4, GLASS, s * ( W - 0.02 ), 1.46, - 1.62 );
		for ( let i = 0; i <= 6; i ++ ) put( 0.07, 0.98, i % 6 ? 0.06 : 0.12, CREAM, s * W, 1.46, - 3.34 + i * 0.573 );
		put( 0.06, 0.04, 3.4, CREAM, s * W, 2.12, - 1.62 );
		// Its name board, the length of the roof.
		put( 0.06, 0.2, 7.9, MAROON, s * 1.06, 2.5, 0.05 );
		put( 0.02, 0.09, 3.1, CREAM, s * 1.1, 2.555, - 1.62 );
		put( 0.02, 0.025, 7.8, GOLD, s * 1.095, 2.51, 0.05 );
		// The raised roof's little windows.
		put( 0.05, 0.22, 6.5, SKY, s * 0.6, 2.86, 0 );
		for ( let i = 0; i <= 8; i ++ ) put( 0.06, 0.22, 0.08, CREAM, s * 0.605, 2.86, - 3.25 + i * 0.81 );

	}

	// The cabin's ends, with a door in each, and the dashes at the front and the back.
	for ( const [ z, out ] of [ [ 0.12, 1 ], [ - 3.38, - 1 ] ] ) {

		for ( const s of [ - 1, 1 ] ) { put( 0.62, 0.72, 0.06, MAROON, s * 0.7, 0.68, z ); put( 0.56, 0.98, 0.03, GLASS, s * 0.7, 1.46, z ); put( 0.62, 0.06, 0.08, CREAM, s * 0.7, 1.4, z ); }
		put( 0.76, 1.84, 0.05, WOOD, 0, 0.68, z );
		put( 0.5, 0.9, 0.02, GLASS, 0, 1.46, z + out * 0.03 );
		for ( const x of [ - 1, - 0.4, 0.4, 1 ] ) put( 0.07, 1.84, 0.08, CREAM, x, 0.68, z );

	}

	for ( const [ z, out ] of [ [ 4.03, 1 ], [ - 4.03, - 1 ] ] ) {

		put( 1.98, 0.86, 0.07, MAROON, 0, 0.6, z );
		put( 1.86, 0.03, 0.02, GOLD, 0, 1.36, z + out * 0.04 );
		put( 1.86, 0.03, 0.02, GOLD, 0, 0.7, z + out * 0.04 );
		put( 0.42, 0.28, 0.02, CREAM, 0, 0.8, z + out * 0.045 );
		put( 2.04, 0.07, 0.12, CREAM, 0, 1.46, z );
		put( 1.7, 0.12, 0.14, DARK, 0, 0.42, z + out * 0.08 );
		for ( const x of [ - 0.98, - 0.34, 0.34, 0.98 ] ) put( 0.06, 1.0, 0.06, CREAM, x, 1.5, z );
		put( 2.1, 0.2, 0.06, MAROON, 0, 2.5, z );
		put( 1.3, 0.1, 0.02, CREAM, 0, 2.55, z + out * 0.04 );

	}

	parts.push( coloured( new CylinderGeometry( 0.15, 0.12, 0.16, 12 ).rotateX( Math.PI / 2 ).translate( 0, 1.2, 4.16 ), DARK ), coloured( new CylinderGeometry( 0.125, 0.125, 0.02, 12 ).rotateX( Math.PI / 2 ).translate( 0, 1.2, 4.25 ), 0xfff3cf ) );
	for ( const s of [ - 1, 1 ] ) put( 0.12, 0.1, 0.05, 0xb3202c, s * 0.8, 1.2, - 4.08 );
	// The grip and the brake, in the middle of the open part.
	for ( const [ x, z, lean ] of [ [ 0, 1.7, 0.2 ], [ 0.13, 1.2, - 0.1 ], [ - 0.13, 1.2, 0.05 ] ] ) parts.push( coloured( new CylinderGeometry( 0.025, 0.035, 1.25, 6 ).rotateX( lean ).translate( x, 1.3, z ), DARK ) );
	// The roof: a shallow curve each side of the raised middle, over both ends.
	const slope = ( x0, y0, x1, y1, long, thick, hex ) => { const w = Math.hypot( x1 - x0, y1 - y0 ), tilt = Math.atan2( y1 - y0, x1 - x0 ); parts.push( coloured( new BoxGeometry( w, thick, long ).rotateZ( tilt ).translate( ( x0 + x1 ) / 2, ( y0 + y1 ) / 2, 0 ), hex ) ); };
	for ( const s of [ - 1, 1 ] ) {

		slope( s * 1.2, 2.7, s * 0.98, 2.79, 8.5, 0.04, ROOF );
		slope( s * 1.0, 2.785, s * 0.58, 2.87, 8.5, 0.04, ROOF );
		slope( s * 0.72, 3.07, s * 0.36, 3.16, 7.1, 0.04, ROOF );

	}

	put( 1.18, 0.03, 8.4, CREAM, 0, 2.66, 0 );
	put( 0.76, 0.05, 7.1, ROOF, 0, 3.135, 0 );
	for ( const z of [ 3.76, - 3.76 ] ) put( 1.2, 0.04, 0.98, ROOF, 0, 2.85, z );
	for ( const z of [ 3.27, - 3.27 ] ) put( 1.2, 0.24, 0.05, MAROON, 0, 2.86, z );
	for ( const z of [ - 1.8, 0.4 ] ) put( 0.22, 0.12, 0.22, DARK, 0, 3.18, z );
	// Who's riding.
	for ( const [ side, z, coat, legs, skin, sits ] of [
		[ 1, 3.3, 0x35506e, 0x2a2d33, 0xd2a07c, 1 ], [ 1, 2.55, 0xb8443a, 0x3b4252, 0x8d5b3e, 1 ], [ 1, 1.25, 0xd9b13f, 0x31343a, 0xe0b594, 1 ],
		[ - 1, 3.0, 0x4d6b4a, 0x4b4238, 0xe0b594, 1 ], [ - 1, 1.6, 0x8b8f97, 0x22252b, 0x6e452f, 1 ], [ - 1, 0.95, 0x2e6f86, 0x393c42, 0xd2a07c, 1 ],
		[ 1, 0.62, 0x3f3a52, 0x39424f, 0xd2a07c, 0 ], [ - 1, 3.95, 0xa85a2c, 0x2b3038, 0x8d5b3e, 0 ],
	] ) parts.push( ...rider( side * ( sits ? 0.62 : 1.2 ), sits ? 1.1 : 0.41, z, side, coat, legs, skin, sits ) );
	return { geometry: mergeGeometries( parts ), length: 8.4, width: 2.4, height: 3.2 };

}

// A streamlined car of the 1940s: round at both ends, one lamp, a pole up to the wire.
function pcc() {

	const parts = [ body( { width: 2.54, height: 3.12, floor: 0.34, belt: 1.32, sill: 2.42, length: 14, noseFront: 1.9, noseBack: 1.7, doors: [ 4.4, - 0.8 ], pane: 0.95, trim: CREAM, roof: 0xd8d2bf } ), ...bogie( 3.9, 1.435 ), ...bogie( - 3.9, 1.435 ) ];
	parts.push( coloured( new CylinderGeometry( 0.17, 0.17, 0.08, 12 ).rotateX( Math.PI / 2 ).translate( 0, 1.0, 6.98 ), STEEL ), coloured( new CylinderGeometry( 0.13, 0.13, 0.1, 12 ).rotateX( Math.PI / 2 ).translate( 0, 1.0, 7 ), 0xfff6da ) );
	parts.push( box( 1.1, 0.16, 5.2, 0xc9c2ac, 0, 3.1, 0.6 ), box( 1.0, 0.22, 0.05, 0xf2e9c8, 0, 2.5, 6.3 ), box( 0.5, 0.12, 0.7, DARK, 0, 3.1, - 2.9 ) );
	parts.push( coloured( new CylinderGeometry( 0.025, 0.035, 4.6, 5 ).rotateX( - 1.18 ).translate( 0, 4.1, - 5 ), DARK ) );
	for ( const s of [ - 1, 1 ] ) parts.push( box( 0.16, 0.12, 0.06, 0xb3202c, s * 0.75, 0.95, - 6.86 ) );
	return { geometry: mergeGeometries( parts ), length: 14, width: 2.54, height: 3.2 };

}

// New Orleans' car of 1923: straight sides, a row of tall windows that open, a door at each end, a low arched roof with a pole on it.
function perley() {

	const BROWN = 0x6e2f22, parts = [ body( { width: 2.52, height: 3.4, floor: 0.46, belt: 1.42, sill: 2.5, length: 14.4, noseFront: 0.75, noseBack: 0.75, doors: [ 6.1, - 6.1 ], pane: 0.86, trim: 0xd9c79a, roof: 0x8d8f7c } ), ...bogie( 3.7, 1.588 ), ...bogie( - 3.7, 1.588 ) ];
	for ( const s of [ - 1, 1 ] ) {

		parts.push( box( 0.03, 0.07, 11, BROWN, s * 1.275, 1.36, 0 ), box( 0.03, 0.05, 11, 0xc9a24a, s * 1.275, 0.62, 0 ) );
		for ( const z of [ 6.1, - 6.1 ] ) parts.push( box( 0.04, 2.0, 0.98, BROWN, s * 1.262, 0.5, z ), box( 0.05, 0.95, 0.34, GLASS, s * 1.266, 1.45, z - 0.23 ), box( 0.05, 0.95, 0.34, GLASS, s * 1.266, 1.45, z + 0.23 ) );

	}

	for ( const z of [ 7.2, - 7.2 ] ) {

		const out = Math.sign( z );
		parts.push( box( 0.9, 0.2, 0.06, 0xf4ecd2, 0, 2.62, z - out * 0.12 ), box( 1.6, 0.16, 0.2, DARK, 0, 0.34, z ) );
		parts.push( coloured( new CylinderGeometry( 0.16, 0.16, 0.1, 12 ).rotateX( Math.PI / 2 ).translate( 0, 1.12, z + out * 0.02 ), STEEL ), coloured( new CylinderGeometry( 0.125, 0.125, 0.12, 12 ).rotateX( Math.PI / 2 ).translate( 0, 1.12, z + out * 0.04 ), 0xfff6da ) );

	}

	for ( const z of [ - 4, 0, 4 ] ) parts.push( box( 0.5, 0.14, 0.5, DARK, 0.4, 3.36, z ) );
	parts.push( box( 0.6, 0.12, 1.6, DARK, 0, 3.38, - 1.4 ), coloured( new CylinderGeometry( 0.025, 0.035, 5, 5 ).rotateX( - 1.18 ).translate( 0, 4.35, - 3.7 ), DARK ) );
	return { geometry: mergeGeometries( parts ), length: 14.4, width: 2.52, height: 3.5 };

}


// Santa Teresa's yellow tram: 8.6 m, open sides, a bench right across between each pair of posts, running boards, a pole to the wire.
function bonde() {

	const parts = [], put = ( ...a ) => parts.push( box( ...a ) ), YELLOW = 0xf0b51e, BLUE = 0x24508c, W = 1.04;
	put( 1.7, 0.26, 7.8, DARK, 0, 0.34, 0 );
	parts.push( ...bogie( 2.3, 1.1 ), ...bogie( - 2.3, 1.1 ) );
	put( 2.1, 0.09, 8.3, WOOD, 0, 0.62, 0 );
	for ( const s of [ - 1, 1 ] ) {

		put( 0.32, 0.05, 6.8, WOOD, s * 1.2, 0.36, 0 );
		put( 0.03, 0.24, 6.8, YELLOW, s * W, 0.42, 0 );
		put( 0.05, 0.26, 8.5, YELLOW, s * 1.08, 2.56, 0 );
		put( 0.02, 0.04, 8.4, BLUE, s * 1.11, 2.6, 0 );
		put( 0.02, 0.04, 8.4, BLUE, s * 1.11, 2.74, 0 );
		for ( let i = 0; i < 8; i ++ ) put( 0.08, 1.92, 0.09, YELLOW, s * ( W - 0.02 ), 0.7, - 3.36 + i * 0.96 );

	}

	// Its benches and who's on them, all facing the way it goes.
	for ( let i = 0; i < 7; i ++ ) {

		const z = - 2.95 + i * 0.96;
		put( 1.94, 0.06, 0.4, WOOD, 0, 1.06, z );
		put( 1.94, 0.36, 0.05, WOOD, 0, 0.7, z - 0.1 );
		for ( const y of [ 1.24, 1.42 ] ) put( 1.94, 0.13, 0.04, WOOD, 0, y, z - 0.2 );
		for ( const [ x, k ] of [ [ - 0.62, i * 3 ], [ 0.05, i * 3 + 1 ], [ 0.66, i * 3 + 2 ] ] ) {

			if ( ( k * 7 ) % 5 > 2 ) continue;
			const coat = [ 0xd8443a, 0xf2efe6, 0x3f7fb0, 0x5f9a58, 0xe2a63a, 0x31343a ][ k % 6 ], skin = [ 0x8d5b3e, 0xd2a07c, 0x5f3b28, 0xe0b594 ][ k % 4 ];
			put( 0.4, 0.56, 0.24, coat, x, 1.12, z );
			put( 0.34, 0.14, 0.42, 0x2f3947, x, 1.1, z + 0.22 );
			parts.push( coloured( new SphereGeometry( 0.12, 7, 5 ).translate( x, 1.86, z ), skin ), coloured( new SphereGeometry( 0.13, 7, 3, 0, Math.PI * 2, 0, 1.5 ).translate( x, 1.88, z - 0.02 ), 0x21170f ) );

		}

	}

	// Its two ends alike: a yellow dash with a blue band, three panes, one lamp, a board over them.
	for ( const [ z, out ] of [ [ 4.1, 1 ], [ - 4.1, - 1 ] ] ) {

		put( 2.0, 0.92, 0.08, YELLOW, 0, 0.6, z );
		put( 2.02, 0.09, 0.02, BLUE, 0, 1.3, z + out * 0.045 );
		put( 1.8, 0.94, 0.03, GLASS, 0, 1.54, z );
		for ( const x of [ - 0.98, - 0.33, 0.33, 0.98 ] ) put( 0.08, 1.08, 0.08, YELLOW, x, 1.5, z );
		put( 2.1, 0.3, 0.07, YELLOW, 0, 2.54, z );
		put( 0.9, 0.18, 0.02, CREAM, 0, 2.6, z + out * 0.045 );
		put( 1.8, 0.14, 0.14, DARK, 0, 0.42, z + out * 0.08 );
		parts.push( coloured( new CylinderGeometry( 0.17, 0.14, 0.14, 12 ).rotateX( Math.PI / 2 ).translate( 0, 1.0, z + out * 0.1 ), STEEL ), coloured( new CylinderGeometry( 0.13, 0.13, 0.02, 12 ).rotateX( Math.PI / 2 ).translate( 0, 1.0, z + out * 0.18 ), 0xfff3cf ) );

	}

	put( 2.3, 0.06, 8.9, CREAM, 0, 2.82, 0 );
	put( 1.9, 0.06, 8.7, CREAM, 0, 2.88, 0 );
	put( 1.2, 0.05, 8.3, ROOF, 0, 2.94, 0 );
	parts.push( coloured( new CylinderGeometry( 0.025, 0.035, 4, 5 ).rotateX( - 1.05 ).translate( 0, 3.9, - 1.8 ), DARK ) );
	return { geometry: mergeGeometries( parts ), length: 8.6, width: 2.5, height: 3 };

}

const MAKE = { cable: cablecar, pcc, perley, canal: perley, bonde };
const made = {};
/** A kind's car, shaped the first time it's asked for. */
export const streetcar = name => made[ name ] ??= MAKE[ name ]();
