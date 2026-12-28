import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, drum, part, ownPaint } from './rooftops.js';

// The bigger things of the kerb, and those a country's known by: street name signs at the corners,
// parked bikes, pay stations, recycling bins, power cabinets and maps of the neighbourhood nearly
// everywhere; a red phone box in Britain, a green poster column in France and Germany, a newsstand
// in the big cities, a steam stack in New York. Nobody's brand and no real words on any of them but the streets' names.
// Where each goes is street-things.js's (a built place) and streetlife.js's (the listed Vancouver).

const DARK = 0x2b2e31, STEEL = 0xa9aeb2, GREEN = 0x24503a, RED = 0xb3161b, PALE = 0xf0eee6, WHITE = 0xffffff;
const POSTERS = [ 0xd9483b, 0x2f6f9f, 0xe8b830, 0x7a4a9a, 0x3a8a6a, 0xe8742c ];

// A tube from a to b.
function tube( a, b, r, hex ) {

	const [ x, y, z ] = b.map( ( v, i ) => v - a[ i ] ), long = Math.hypot( x, y, z );
	const g = new CylinderGeometry( r, r, long, 5 ).rotateX( Math.acos( y / long ) ).rotateY( Math.atan2( x, z ) );
	return part( g, hex, ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2, ( a[ 2 ] + b[ 2 ] ) / 2 );

}

// A bicycle, its wheels along z, x across from the middle.
const bike = ( x, hex ) => [
	...[ - 0.5, 0.5 ].map( z => part( new TorusGeometry( 0.32, 0.022, 4, 14 ).rotateY( Math.PI / 2 ), 0x1c1d1f, x, 0.34, z ) ),
	tube( [ x, 0.34, - 0.5 ], [ x, 0.3, - 0.05 ], 0.018, hex ), tube( [ x, 0.3, - 0.05 ], [ x, 0.78, - 0.2 ], 0.02, hex ), tube( [ x, 0.34, - 0.5 ], [ x, 0.72, - 0.18 ], 0.016, hex ),
	tube( [ x, 0.3, - 0.05 ], [ x, 0.74, 0.36 ], 0.022, hex ), tube( [ x, 0.72, - 0.18 ], [ x, 0.78, 0.35 ], 0.02, hex ), tube( [ x, 0.34, 0.5 ], [ x, 0.92, 0.33 ], 0.02, hex ),
	box( 0.13, 0.05, 0.26, 0x17181a, x, 0.78, - 0.23 ), box( 0.42, 0.03, 0.03, 0x17181a, x, 0.91, 0.33 ),
];
const hoop = z => [ tube( [ 0, 0, z - 0.3 ], [ 0, 0.8, z - 0.3 ], 0.026, STEEL ), tube( [ 0, 0, z + 0.3 ], [ 0, 0.8, z + 0.3 ], 0.026, STEEL ), tube( [ 0, 0.8, z - 0.3 ], [ 0, 0.8, z + 0.3 ], 0.026, STEEL ) ];

// (Made once: every square uses the same shapes. Each stands on y = 0, its front, where it has one, toward +z.)
let made = null;
export const kerbKit = () => made ??= named( makeKerbKit() );
const named = kit => { for ( const name in kit ) kit[ name ].name = name; return kit; };
function makeKerbKit() {

	// A row of a few pale marks for the words on a sign or a map: too small to read from a car anyway.
	const words = ( list, y, z, h = 0.05, hex = PALE ) => list.map( ( [ x, w ] ) => box( w, h, 0.008, hex, x, y, z ) );
	// (The streets' names are laid over these: corner-names.js.)
	const blade = ( turn, hex ) => box( 1.1, 0.24, 0.025, hex, 0, 0, 0 ).rotateY( turn );
	const signpost = hex => mergeGeometries( [ drum( 0.032, 2.86, 0x9a9fa3, 0, 0, 0, 6 ), blade( 0, hex ).translate( 0, 2.84, 0 ), blade( Math.PI / 2, hex ).translate( 0, 3.1, 0 ), drum( 0.02, 0.52, 0x9a9fa3, 0, 2.84, 0, 5 ) ] );
	const rounded = ( r, h, hex, y, sides = 14 ) => drum( r, h, hex, 0, y, 0, sides );
	return {
		// (Green in North America, blue elsewhere: a copy's own colour would tint the words and post too.)
		nameblades: signpost( 0x14603a ), nameblue: signpost( 0x23508c ),
		bikehoops: mergeGeometries( [ ...hoop( - 0.1 ), ...bike( 0.17, 0xc8322a ), ...bike( - 0.2, 0x3f7fb8 ) ] ),
		bikehoops2: mergeGeometries( [ ...hoop( - 0.1 ), ...bike( 0.17, 0xe8b02a ), ...bike( - 0.2, 0xdededa ) ] ),
		// (A hoop with nothing locked to it.)
		barehoop: mergeGeometries( hoop( - 0.1 ) ),
		// A bay of a bicycle shelter: two steel posts at the back, a curved clear roof out over the bikes, a glazed back.
		bikeroof: mergeGeometries( [ ...[ - 1.15, 1.15 ].flatMap( x => [ tube( [ x, 0, - 1.05 ], [ x, 2.1, - 1.05 ], 0.04, 0x6d7478 ), tube( [ x, 2.1, - 1.05 ], [ x, 2.42, - 0.3 ], 0.035, 0x6d7478 ), tube( [ x, 2.42, - 0.3 ], [ x, 2.4, 1.05 ], 0.035, 0x6d7478 ) ] ),
			part( new BoxGeometry( 2.4, 0.025, 0.84 ).rotateX( - 0.4 ), 0xa9bcc2, 0, 2.27, - 0.68 ), box( 2.4, 0.025, 1.4, 0xb4c6cb, 0, 2.42, 0.37 ), box( 2.4, 0.07, 0.05, 0x6d7478, 0, 2.38, 1.06 ), box( 2.24, 1.3, 0.02, 0xb4c6cb, 0, 0.5, - 1.05 ), box( 2.3, 0.05, 0.05, 0x6d7478, 0, 0.45, - 1.05 ), box( 2.3, 0.05, 0.05, 0x6d7478, 0, 1.8, - 1.05 ) ] ),
		// What keeps cars off a path or a square: a cast post with a collar and a cap, a stone one, one that folds down, a block, a rock.
		// (Ski runs' markers: a pole with an orange top, and the signs of how hard a run is.)
		runpole: mergeGeometries( [ drum( 0.025, 1.5, 0xc9b27a, 0, 0, 0, 6 ), drum( 0.03, 0.45, 0xf0641e, 0, 1.5, 0, 6 ) ] ),
		...Object.fromEntries( Object.entries( {
			runcircle: [ part( new CylinderGeometry( 0.2, 0.2, 0.012, 16 ).rotateX( Math.PI / 2 ), 0x1f8f45, 0, 1.95, 0.05 ) ], runsquare: [ box( 0.35, 0.35, 0.012, 0x1c5fb4, 0, 1.775, 0.05 ) ],
			rundiamond: [ part( new BoxGeometry( 0.29, 0.29, 0.012 ).rotateZ( Math.PI / 4 ), 0x121314, 0, 1.95, 0.05 ) ],
			rundiamonds: [ - 0.12, 0.12 ].map( x => part( new BoxGeometry( 0.17, 0.17, 0.012 ).rotateZ( Math.PI / 4 ), 0x121314, x, 1.95, 0.05 ) ),
		} ).map( ( [ name, sign ] ) => [ name, mergeGeometries( [ box( 0.07, 2.2, 0.05, 0x6d5338, 0, 0, 0 ), box( 0.54, 0.54, 0.03, 0xf4f4f0, 0, 1.68, 0.03 ), box( 0.54, 0.16, 0.03, 0xe8e2cf, 0, 1.48, 0.03 ), ...sign ] ) ] ) ),
		rundisc: ownPaint( mergeGeometries( [ drum( 0.03, 2, 0x8d9296, 0, 0, 0, 6 ), part( new CylinderGeometry( 0.26, 0.26, 0.03, 18 ).rotateX( Math.PI / 2 ), 0xffffff, 0, 1.95, 0.045 ), drum( 0.034, 0.3, 0xf0641e, 0, 2.2, 0, 6 ) ] ) ),
		// (Britain's: cast iron, black, tapering from a foot to a collar and a domed cap. Copperfield Street, London; a white band on some.)
		...Object.fromEntries( [ [ 'ironpost', 0x1b1d1f ], [ 'ironpostwhite', 0xe9e9e4 ] ].map( ( [ name, shaft ] ) => [ name, mergeGeometries( [ drum( 0.125, 0.08, 0x1b1d1f, 0, 0, 0, 10 ), drum( 0.105, 0.17, 0x1b1d1f, 0, 0.08, 0, 10 ), part( new CylinderGeometry( 0.072, 0.09, 0.52, 10 ), shaft, 0, 0.51, 0 ),
			drum( 0.092, 0.035, 0x1b1d1f, 0, 0.77, 0, 10 ), drum( 0.074, 0.11, 0x1b1d1f, 0, 0.805, 0, 10 ), drum( 0.1, 0.035, 0x1b1d1f, 0, 0.915, 0, 10 ), part( new SphereGeometry( 0.082, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2 ), 0x1b1d1f, 0, 0.95, 0 ) ] ) ] ) ),
		steelpost: mergeGeometries( [ drum( 0.075, 0.1, 0x2a2f31, 0, 0, 0, 10 ), drum( 0.055, 0.8, 0x33393b, 0, 0.1, 0, 10 ), drum( 0.066, 0.035, 0x2a2f31, 0, 0.72, 0, 10 ), drum( 0.057, 0.07, 0xdfe3e2, 0, 0.78, 0, 10 ), part( new SphereGeometry( 0.062, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2 ), 0x33393b, 0, 0.9, 0 ) ] ),
		stonepost: mergeGeometries( [ part( new CylinderGeometry( 0.14, 0.17, 0.62, 10 ), 0xaaa59a, 0, 0.31, 0 ), part( new SphereGeometry( 0.14, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2 ), 0xb5b0a5, 0, 0.62, 0 ) ] ),
		foldpost: mergeGeometries( [ box( 0.16, 0.03, 0.26, 0x6d7478, 0, 0, 0 ), ...[ 0, 1, 2, 3, 4 ].map( k => box( 0.07, 0.19, 0.07, k % 2 ? 0xf0efe9 : 0xc2261f, 0, 0.03 + k * 0.19, 0 ) ), box( 0.05, 0.05, 0.03, 0x8d9498, 0, 0.12, 0.045 ) ] ),
		roadblock: mergeGeometries( [ box( 1, 0.5, 0.5, 0xaeaaa0, 0, 0, 0 ), part( new CylinderGeometry( 0.3, 0.7071, 0.1, 4, 1 ).rotateY( Math.PI / 4 ).scale( 1, 1, 0.5 ), 0xb6b2a8, 0, 0.55, 0 ) ] ),
		boulder: mergeGeometries( [ part( new SphereGeometry( 0.52, 7, 5 ).scale( 1.1, 0.78, 0.86 ).rotateY( 0.4 ), 0x8f8b82, 0, 0.4, 0 ), part( new SphereGeometry( 0.3, 6, 4 ).scale( 1, 0.8, 1 ), 0x99958b, 0.22, 0.52, 0.1 ) ] ),
		// A lookout: a steel railing (its middle at the copy's spot, the view toward +z), a slanted board of what's in view,
		// and what to look through.
		lookrail: mergeGeometries( [ ...[ - 2.1, - 0.7, 0.7, 2.1 ].flatMap( x => [ box( 0.05, 1.06, 0.05, 0x5c6468, x, 0, 0 ), box( 0.14, 0.02, 0.14, 0x4c5357, x, 0, 0 ) ] ), part( new CylinderGeometry( 0.03, 0.03, 4.3, 7 ).rotateZ( Math.PI / 2 ), 0x6d767b, 0, 1.08, 0 ), ...[ 0.22, 0.42, 0.62, 0.82 ].map( y => box( 4.2, 0.022, 0.022, 0x6d767b, 0, y, 0 ) ) ] ),
		// (A telescope on a post with a round step at its foot, as on the cliffs at Carvoeiro and by the church in Montresta.)
		spyglass: ownPaint( mergeGeometries( [ drum( 0.27, 0.05, 0x6d757a, 0, 0, 0, 14 ), drum( 0.3, 0.035, 0x8d969b, 0, 0.27, 0, 14 ), ...[ 0, 1, 2 ].map( k => box( 0.03, 0.24, 0.03, 0x8d969b, 0.2 * Math.sin( k * 2.1 ), 0.04, 0.2 * Math.cos( k * 2.1 ) ) ), drum( 0.08, 1, WHITE, 0, 0.05, 0, 12 ),
			part( new CylinderGeometry( 0.235, 0.1, 0.12, 16 ), WHITE, 0, 1.05, 0 ), part( new CylinderGeometry( 0.1, 0.235, 0.13, 16 ), WHITE, 0, 1.175, 0 ), part( new BoxGeometry( 0.2, 0.115, 0.01 ).rotateX( 0.8 ), 0x24384c, 0, 1.18, - 0.168 ), box( 0.15, 0.1, 0.15, WHITE, 0, 1.22, 0 ),
			...[ - 0.095, 0.095 ].map( x => part( new CylinderGeometry( 0.075, 0.075, 0.03, 12 ).rotateZ( Math.PI / 2 ), WHITE, x, 1.38, 0 ) ),
			...[ [ 0.092, 0.092, 0.3, WHITE, - 0.02 ], [ 0.062, 0.078, 0.24, WHITE, 0.24 ], [ 0.085, 0.085, 0.14, WHITE, - 0.22 ], [ 0.05, 0.05, 0.012, 0x1b2a33, 0.36 ], [ 0.034, 0.03, 0.07, 0xa8864a, - 0.32 ] ].map( ( [ a, b, long, hex, z ] ) => part( new CylinderGeometry( a, b, long, 12 ).rotateX( Math.PI / 2 ).translate( 0, 0, z ).rotateX( 0.1 ), hex, 0, 1.4, 0 ) ) ] ) ),
		viewboard: mergeGeometries( [ ...[ - 0.42, 0.42 ].map( x => box( 0.06, 0.84, 0.06, 0x4f4a40, x, 0, 0 ) ), part( new BoxGeometry( 1.16, 0.04, 0.6 ).rotateX( - 0.6 ), 0x4f4a40, 0, 0.92, 0 ), part( new BoxGeometry( 1.06, 0.012, 0.5 ).rotateX( - 0.6 ), 0x9fc0d4, 0, 0.945, - 0.018 ), part( new BoxGeometry( 1.06, 0.014, 0.2 ).rotateX( - 0.6 ), 0x5f7f56, 0, 0.862, - 0.142 ), part( new BoxGeometry( 0.9, 0.014, 0.03 ).rotateX( - 0.6 ), PALE, 0, 1.055, 0.14 ) ] ),
		// A signpost where trails meet: arms with a pointed end and lines of print, a stack to each way, clamped to a steel pole with a
		// white plate on top (by Zermatt's church). The arms are the copy's colour.
		guidepost: ownPaint( mergeGeometries( [ drum( 0.034, 2.62, 0x858c90, 0, 0, 0, 8 ), box( 0.17, 0.2, 0.012, 0xf6f5f0, 0, 2.62, 0.03 ), ...[ [ 0, [ 0, 1, 2 ] ], [ Math.PI + 0.12, [ 0.4, 3 ] ], [ 0.95, [ 1.3, 2.3 ] ] ].flatMap( ( [ turn, rows ] ) => rows.flatMap( row => {

			const y = 2.4 - row * 0.165, at = ( geometry, x, z = 0 ) => geometry.translate( x, y, z ).rotateY( turn );
			return [ part( at( new BoxGeometry( 0.5, 0.15, 0.012 ), 0.3 ), 0xffffff, 0, 0, 0 ), part( at( new BoxGeometry( 0.1061, 0.1061, 0.012 ).rotateZ( Math.PI / 4 ), 0.55 ), 0xffffff, 0, 0, 0 ),
				...[ 1, - 1 ].flatMap( s => [ [ 0.035, 0.3 ], [ 0, 0.24 ], [ - 0.035, 0.28 ] ].map( ( [ up, long ] ) => part( at( new BoxGeometry( long, 0.014, 0.004 ), 0.32 - ( 0.3 - long ) / 2, s * 0.007 ).translate( 0, up, 0 ), 0x35291a, 0, 0, 0 ) ) ),
				...[ 1, - 1 ].map( s => part( at( new BoxGeometry( 0.006, 0.15, 0.004 ), 0.13, s * 0.007 ), 0x5a4520, 0, 0, 0 ) ), part( at( new BoxGeometry( 0.05, 0.05, 0.03 ), 0.05 ), 0x6d7478, 0, 0, 0 ) ];

		} ) ) ] ) ),
		// Britain's: a post in bands of black and white with a collar and a knob, its arms white with black edges (Millbeck, by the A591).
		fingerpost: mergeGeometries( [ ...[ 0, 1, 2, 3, 4, 5 ].map( k => drum( 0.066, 0.29, k % 2 ? 0xf1f0ea : 0x1b1d1f, 0, k * 0.29, 0, 12 ) ), drum( 0.082, 0.05, 0x1b1d1f, 0, 1.74, 0, 12 ), drum( 0.072, 0.42, 0xf1f0ea, 0, 1.79, 0, 12 ), drum( 0.076, 0.02, 0xd4d3cc, 0, 1.98, 0, 12 ), part( new CylinderGeometry( 0.045, 0.072, 0.05, 12 ), 0xf1f0ea, 0, 2.235, 0 ), part( new SphereGeometry( 0.045, 10, 6 ), 0xf1f0ea, 0, 2.29, 0 ),
			...[ [ 0, 1.99 ], [ 2.5, 1.81 ] ].flatMap( ( [ turn, y ] ) => { const at = ( geometry, x, z = 0 ) => geometry.translate( x, y + 0.08, z ).rotateY( turn ); return [ part( at( new BoxGeometry( 0.72, 0.18, 0.02 ), 0.43 ), 0x1b1d1f, 0, 0, 0 ), part( at( new BoxGeometry( 0.7, 0.15, 0.03 ), 0.43 ), 0xf1f0ea, 0, 0, 0 ), ...[ 1, - 1 ].flatMap( s => [ [ 0.33, 0.4 ], [ 0.68, 0.06 ] ].map( ( [ x, w ] ) => part( at( new BoxGeometry( w, 0.06, 0.004 ), x, s * 0.016 ), 0x1b1d1f, 0, 0, 0 ) ) ) ]; } ) ] ),
		// A board by a trail: two square posts and a shingled roof leaning both ways, sheets of print and pictures on tan wood
		// between them (by the Rachelsee in the Bavarian Forest). It's read from +z.
		infohut: mergeGeometries( [ ...[ - 0.86, 0.86 ].map( x => box( 0.13, 2.16, 0.13, 0x6a6259, x, 0, 0 ) ), box( 1.6, 0.06, 0.09, 0x5e564c, 0, 0.92, 0 ), box( 1.6, 0.22, 0.07, 0x7a5f40, 0, 2.0, 0 ), box( 1.58, 1.03, 0.04, 0x5a4a35, 0, 0.98, 0 ),
			...[ 1, - 1 ].map( s => part( new BoxGeometry( 2.16, 0.045, 0.44 ).rotateX( s * 0.5 ), 0x6e7378, 0, 2.27, s * 0.18 ) ), ...[ 1, - 1 ].map( s => part( new BoxGeometry( 2.18, 0.03, 0.2 ).rotateX( s * 0.5 ), 0x5f6469, 0, 2.27, s * 0.25 ) ), box( 2.18, 0.05, 0.1, 0x565b5f, 0, 2.34, 0 ),
			...[ [ - 0.24, 1.6, 0.98, 0.36 ], [ - 0.24, 1.32, 0.98, 0.25 ], [ - 0.24, 1.0, 0.98, 0.29 ], [ 0.52, 1.46, 0.48, 0.5 ], [ 0.52, 1.0, 0.48, 0.43 ] ].map( ( [ x, y, w, h ] ) => box( w, h, 0.012, 0xcaa04c, x, y, 0.024 ) ),
			...words( [ [ - 0.42, 0.5 ] ], 1.87, 0.032, 0.05, 0x4a3a1e ), ...[ 1.79, 1.74, 1.69, 1.64, 1.5, 1.45, 1.4 ].flatMap( y => words( [ [ - 0.24, 0.86 ] ], y, 0.032, 0.018, 0x7a6233 ) ), ...[ 1.78, 1.73, 1.68, 1.63, 1.58, 1.34, 1.29, 1.24, 1.19 ].flatMap( y => words( [ [ 0.5, 0.36 ] ], y, 0.032, 0.018, 0x7a6233 ) ),
			box( 0.26, 0.17, 0.012, 0x7f9a86, - 0.54, 1.08, 0.028 ), box( 0.3, 0.17, 0.012, 0x8fae9c, 0.02, 1.08, 0.028 ), box( 0.13, 0.12, 0.012, 0x3f7a4a, 0.66, 1.8, 0.028 ) ] ),
		// A motor scooter on its stand, its nose toward +z, the copy's colour on its panels.
		scooter: ownPaint( mergeGeometries( [ ...[ - 0.62, 0.62 ].flatMap( z => [ part( new TorusGeometry( 0.18, 0.062, 6, 14 ).rotateY( Math.PI / 2 ), 0x17181a, 0, 0.24, z ), part( new CylinderGeometry( 0.12, 0.12, 0.07, 8 ).rotateZ( Math.PI / 2 ), 0x9ba1a5, 0, 0.24, z ) ] ),
			box( 0.3, 0.09, 0.62, 0x26292c, 0, 0.26, 0.08 ), box( 0.32, 0.34, 0.62, 0xffffff, 0, 0.36, - 0.46 ), box( 0.26, 0.12, 0.3, 0xffffff, 0, 0.44, - 0.84 ), box( 0.29, 0.11, 0.72, 0x1b1c1e, 0, 0.71, - 0.42 ), box( 0.12, 0.07, 0.03, 0xb3261e, 0, 0.58, - 1 ),
			part( new BoxGeometry( 0.4, 0.62, 0.07 ).rotateX( - 0.22 ), 0xffffff, 0, 0.62, 0.42 ), part( new BoxGeometry( 0.17, 0.09, 0.4 ), 0xffffff, 0, 0.47, 0.64 ), tube( [ 0, 0.24, 0.62 ], [ 0, 0.98, 0.36 ], 0.035, 0x35393c ),
			box( 0.24, 0.14, 0.16, 0xffffff, 0, 0.92, 0.37 ), box( 0.14, 0.09, 0.03, 0xf4f0dc, 0, 0.94, 0.455 ), tube( [ - 0.33, 1.03, 0.28 ], [ 0.33, 1.03, 0.28 ], 0.018, 0x17181a ), ...[ - 0.28, 0.28 ].flatMap( x => [ tube( [ x, 1.03, 0.29 ], [ x * 1.15, 1.22, 0.31 ], 0.008, 0x17181a ), box( 0.12, 0.08, 0.02, 0x2a2d30, x * 1.15, 1.2, 0.31 ) ] ) ] ) ),
		// A ticket machine: a painted case on a dark steel plinth, its head leaning out a little over a grey panel with a screen, a slot
		// for coins, a card reader and a tray (Dresden's; Munich's and Erfurt's are much the same).
		ticketpost: ownPaint( mergeGeometries( [ box( 0.7, 0.42, 0.5, 0x4b4e50, 0, 0, 0 ), box( 0.76, 1.24, 0.56, WHITE, 0, 0.42, 0 ), box( 0.78, 0.27, 0.62, WHITE, 0, 1.68, 0.02 ), box( 0.77, 0.012, 0.6, 0x3a3d3f, 0, 1.664, 0.01 ), box( 0.6, 0.05, 0.02, 0xfdf3c8, 0, 1.86, 0.324 ), box( 0.34, 0.07, 0.01, 0x24292c, - 0.12, 1.74, 0.334 ),
			box( 0.7, 0.62, 0.012, 0xa9afb2, 0, 0.88, 0.283 ), box( 0.38, 0.46, 0.01, 0x7d8488, - 0.13, 0.97, 0.291 ), part( new BoxGeometry( 0.32, 0.34, 0.012 ).rotateX( - 0.08 ), 0x14212b, - 0.13, 1.21, 0.302 ), part( new BoxGeometry( 0.28, 0.28, 0.012 ).rotateX( - 0.08 ), 0x9cc8d8, - 0.13, 1.22, 0.309 ),
			box( 0.14, 0.24, 0.012, 0x2b2f33, 0.23, 1.19, 0.291 ), box( 0.09, 0.05, 0.05, 0xd5d9da, 0.23, 1.08, 0.3 ), box( 0.05, 0.05, 0.02, 0x2b2f33, 0.23, 0.97, 0.292 ), box( 0.4, 0.14, 0.02, 0x22262a, - 0.12, 0.66, 0.274 ), box( 0.36, 0.02, 0.05, 0x8d9498, - 0.12, 0.66, 0.29 ) ] ) ),
		// Parcel lockers: five columns of doors with dark seams between, small ones at the top and the foot and big ones between, one of them
		// a screen, on a dark plinth under a grey cap (a parcel station in Villach). The doors are the copy's colour.
		parcels: ownPaint( mergeGeometries( [ box( 2.4, 0.14, 0.58, 0x2a2d30, 0, 0, 0 ), box( 2.42, 1.9, 0.6, 0x34383c, 0, 0.14, 0 ), box( 2.46, 0.07, 0.66, 0x8d979c, 0, 2.04, 0.01 ), ...[ - 1.22, 1.22 ].map( x => box( 0.014, 1.88, 0.58, WHITE, x, 0.15, 0 ) ),
			...[ 0, 1, 2, 3, 4 ].flatMap( c => ( c ? [ [ 0.15, 0.2 ], [ 0.36, 0.2 ], [ 0.57, 0.2 ], [ 0.78, 0.41 ], [ 1.2, 0.2 ], [ 1.41, 0.2 ], [ 1.62, 0.2 ], [ 1.83, 0.2 ] ] : [ [ 0.15, 0.2 ], [ 0.36, 0.1 ], [ 0.47, 0.1 ], [ 0.58, 0.1 ], [ 0.69, 0.42 ], [ 1.12, 0.36 ], [ 1.49, 0.12 ], [ 1.62, 0.41 ] ] ).map( ( [ y, h ] ) => box( 0.468, h, 0.016, WHITE, - 0.96 + c * 0.48, y, 0.303 ) ) ),
			box( 0.27, 0.27, 0.012, 0xc9cdce, - 0.96, 1.165, 0.316 ), box( 0.2, 0.15, 0.012, 0x3f78b0, - 0.96, 1.24, 0.323 ), box( 0.06, 0.02, 0.012, 0x17191b, - 0.96, 1.19, 0.323 ) ] ) ),
		// A street recycling container: a rounded steel box with a lid of its own colour (the copy's) and a hatch.
		bottlebank: ownPaint( mergeGeometries( [ box( 1.5, 0.12, 1.2, 0x33373a, 0, 0, 0 ), box( 1.62, 1.08, 1.3, 0x8d9396, 0, 0.12, 0 ), box( 1.66, 0.42, 1.34, WHITE, 0, 1.2, 0 ), part( new CylinderGeometry( 0.67, 0.67, 1.66, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ).scale( 1, 0.42, 1 ), WHITE, 0, 1.62, 0 ),
			box( 0.86, 0.26, 0.03, 0x1b1d1f, 0, 1.28, 0.67 ), box( 1.1, 0.46, 0.012, 0xf0f0ea, 0, 0.52, 0.654 ), box( 0.5, 0.05, 0.05, 0x2b2f33, 0, 1.14, 0.69 ), ...[ - 0.86, 0.86 ].map( x => box( 0.08, 0.1, 0.5, 0x33373a, x, 0.98, 0 ) ) ] ) ),
		// A dumpster: a ribbed steel box on wheels, its front lower than its back, two black lids, sleeves for the truck's forks.
		dumpster: ownPaint( mergeGeometries( [ box( 1.84, 0.95, 1.16, WHITE, 0, 0.18, 0 ), part( new BoxGeometry( 1.84, 0.34, 0.6 ), WHITE, 0, 1.27, - 0.28 ), ...[ - 0.6, - 0.2, 0.2, 0.6 ].map( x => box( 0.06, 0.86, 0.04, WHITE, x, 0.22, 0.59 ) ), ...[ - 0.46, 0.46 ].map( x => part( new BoxGeometry( 0.88, 0.05, 1.24 ).rotateX( 0.27 ), 0x1d1f21, x, 1.32, 0.02 ) ),
			...[ - 0.97, 0.97 ].map( x => box( 0.1, 0.16, 0.9, WHITE, x, 0.74, 0 ) ), ...[ [ - 0.78, 0.45 ], [ 0.78, 0.45 ], [ - 0.78, - 0.45 ], [ 0.78, - 0.45 ] ].map( ( [ x, z ] ) => part( new CylinderGeometry( 0.09, 0.09, 0.06, 8 ).rotateZ( Math.PI / 2 ), 0x1d1f21, x, 0.09, z ) ) ] ) ),
		// A public toilet: a cabin with rounded ends, a sliding door, a lit sign over it, a flat overhanging roof.
		toiletbox: mergeGeometries( [ box( 1.9, 0.1, 2, 0x77797a, 0, 0, 0 ), ...[ - 0.95, 0.95 ].map( x => part( new CylinderGeometry( 1, 1, 0.1, 14 ), 0x77797a, x, 0.05, 0 ) ), box( 1.9, 2.4, 1.9, 0x5d6a66, 0, 0.1, 0 ), ...[ - 0.95, 0.95 ].map( x => part( new CylinderGeometry( 0.95, 0.95, 2.4, 14 ), 0x5d6a66, x, 1.3, 0 ) ), box( 2.5, 0.12, 2.15, 0x3c4543, 0, 2.5, 0 ), ...[ - 1.25, 1.25 ].map( x => part( new CylinderGeometry( 1.075, 1.075, 0.12, 14 ), 0x3c4543, x * 0.8, 2.56, 0 ) ),
			box( 0.95, 2.02, 0.03, 0xb9c0c0, - 0.2, 0.12, 0.955 ), box( 0.05, 2.02, 0.04, 0x39403e, 0.29, 0.12, 0.957 ), box( 0.24, 0.5, 0.05, 0x2b3032, 0.6, 1, 0.955 ), box( 0.1, 0.06, 0.02, 0x6fd07a, 0.6, 1.36, 0.985 ), box( 1.2, 0.2, 0.04, 0x2f6fa8, - 0.05, 2.22, 0.955 ), box( 0.012, 0.13, 0.012, 0xf4f4ee, - 0.05, 2.255, 0.98 ), ...[ - 0.2, 0.1 ].flatMap( ( x, i ) => [ box( 0.035, 0.035, 0.012, 0xf4f4ee, x, 2.36, 0.98 ), box( i ? 0.085 : 0.06, 0.06, 0.012, 0xf4f4ee, x, 2.29, 0.98 ), box( 0.035, 0.04, 0.012, 0xf4f4ee, x, 2.25, 0.98 ) ] ) ] ),
		// A drinking fountain: a cast post with a bowl and a spout.
		// (Round the Alps: a flared stone trough, water to its brim, under a spout from a stone post. Hallwylplatz, Zurich.)
		trough: mergeGeometries( [ box( 2, 0.08, 1.5, 0x8d8a82, 0, 0, 0 ), part( new CylinderGeometry( 0.7071, 0.6, 0.6, 4 ).rotateY( Math.PI / 4 ).scale( 1.7, 1, 0.78 ), 0x9d9a92, 0, 0.38, 0.22 ), box( 1.72, 0.06, 0.8, 0xaeaba2, 0, 0.66, 0.22 ), box( 1.5, 0.012, 0.58, 0x4c6468, 0, 0.714, 0.22 ),
			box( 0.38, 1.36, 0.36, 0xa5a299, 0, 0.08, - 0.4 ), box( 0.46, 0.1, 0.44, 0xb3b0a7, 0, 1.44, - 0.4 ), part( new CylinderGeometry( 0.05, 0.3, 0.16, 4 ).rotateY( Math.PI / 4 ), 0xb3b0a7, 0, 1.62, - 0.4 ), tube( [ 0, 1.12, - 0.24 ], [ 0, 1.1, 0.06 ], 0.022, 0x8a6a35 ), tube( [ 0, 1.1, 0.06 ], [ 0, 1.03, 0.09 ], 0.02, 0x8a6a35 ), tube( [ 0, 1.03, 0.09 ], [ 0, 0.71, 0.13 ], 0.009, 0xc4d8dc ) ] ),
		watertap: mergeGeometries( [ drum( 0.2, 0.06, 0x2f3a36, 0, 0, 0, 10 ), drum( 0.11, 0.84, 0x2f5a4a, 0, 0.06, 0, 10 ), drum( 0.21, 0.1, 0x2f5a4a, 0, 0.9, 0.04, 12 ), drum( 0.17, 0.012, 0x9fb4b8, 0, 1, 0.04, 12 ), tube( [ 0, 0.98, - 0.13 ], [ 0, 1.12, - 0.1 ], 0.018, 0xb9bfc2 ), tube( [ 0, 1.12, - 0.1 ], [ 0, 1.13, 0 ], 0.018, 0xb9bfc2 ) ] ),
		paypost: mergeGeometries( [ box( 0.34, 0.06, 0.3, DARK, 0, 0, 0 ), box( 0.28, 1.45, 0.24, 0x4b545c, 0, 0.06, 0 ), box( 0.3, 0.2, 0.26, 0x2f6f9f, 0, 1.5, 0 ), box( 0.18, 0.12, 0.01, 0xbfd6cf, 0, 1.24, 0.122 ), box( 0.16, 0.05, 0.02, 0x15171a, 0, 1.06, 0.122 ), box( 0.12, 0.16, 0.01, 0x9aa1a6, 0, 0.84, 0.122 ),
			part( new BoxGeometry( 0.34, 0.02, 0.3 ), 0x1d2f55, 0, 1.76, 0, 0 ) ] ),
		recycle: mergeGeometries( [ [ - 0.52, 0x3c4146 ], [ 0, 0x2c62a0 ], [ 0.52, 0x3a7a4a ] ].flatMap( ( [ x, hex ] ) => [ box( 0.48, 1.03, 0.5, 0x54595d, x, 0, 0 ), box( 0.5, 0.16, 0.52, hex, x, 1.03, 0 ), box( 0.28, 0.12, 0.012, 0x0e0f10, x, 0.82, 0.252 ), box( 0.3, 0.3, 0.008, hex, x, 0.36, 0.252 ) ] ) ),
		cabinet: mergeGeometries( [ box( 1.16, 0.1, 0.5, 0x85837d, 0, 0, 0 ), box( 1.08, 1.2, 0.42, 0xffffff, 0, 0.1, 0 ), box( 1.14, 0.05, 0.48, 0xe6e6e6, 0, 1.3, 0 ), box( 0.012, 1.1, 0.01, 0x4a4d4a, 0, 0.15, 0.212 ), box( 0.03, 0.14, 0.02, 0x2b2e31, 0.07, 0.68, 0.215 ),
			...[ - 0.28, 0.28 ].flatMap( x => [ 0.24, 0.3, 0.36 ].map( y => box( 0.32, 0.02, 0.01, 0x5a5e5a, x, y, 0.212 ) ) ) ] ),
		mapboard: mergeGeometries( [ box( 0.78, 2.15, 0.16, 0x23364a, 0, 0, 0 ), box( 0.8, 0.09, 0.18, 0xe0b030, 0, 2.15, 0 ), ...[ 1, - 1 ].flatMap( s => [
			box( 0.64, 0.86, 0.008, 0xe9e4d2, 0, 0.86, s * 0.083 ), box( 0.2, 0.2, 0.01, 0x8fbf8a, - 0.17, 1.44, s * 0.086 ), box( 0.64, 0.14, 0.01, 0x9cc4dc, 0, 0.92, s * 0.086 ), box( 0.03, 0.86, 0.012, 0xffffff, 0.08, 0.86, s * 0.086 ), box( 0.64, 0.03, 0.012, 0xffffff, 0, 1.24, s * 0.086 ), box( 0.05, 0.05, 0.014, 0xd0342c, 0.08, 1.22, s * 0.087 ),
			...words( [ [ - 0.14, 0.32 ], [ 0.16, 0.2 ] ], 1.92, s * 0.084, 0.07 ), ...words( [ [ - 0.1, 0.4 ] ], 0.6, s * 0.084, 0.035 ), ...words( [ [ - 0.06, 0.48 ] ], 0.5, s * 0.084, 0.035 ) ] ) ] ),
		// Red, a crown of a roof, a door and two sides of small panes.
		phonebox: mergeGeometries( [ box( 0.94, 0.12, 0.94, 0x4a4a48, 0, 0, 0 ), box( 0.76, 2.06, 0.76, 0xb9cdd0, 0, 0.12, 0 ), box( 0.92, 0.3, 0.92, RED, 0, 2.12, 0 ), box( 0.98, 0.05, 0.98, RED, 0, 2.4, 0 ), part( new SphereGeometry( 0.62, 12, 4, 0, Math.PI * 2, 0, 0.8 ).scale( 1, 0.62, 1 ), RED, 0, 2.2, 0 ),
			...[ [ - 0.41, - 0.41 ], [ 0.41, - 0.41 ], [ 0.41, 0.41 ], [ - 0.41, 0.41 ] ].map( ( [ x, z ] ) => box( 0.1, 2.02, 0.1, RED, x, 0.12, z ) ),
			...[ 0, 1, 2, 3 ].flatMap( side => mergeGeometries( [ box( 0.74, 0.42, 0.03, RED, 0, 0.12, 0.4 ), box( 0.62, 0.14, 0.012, 0xf6f2e2, 0, 2.2, 0.462 ), ...[ 0.82, 1.1, 1.38, 1.66, 1.94 ].map( y => box( 0.74, 0.03, 0.03, RED, 0, y, 0.395 ) ), ...[ - 0.2, 0.2 ].map( x => box( 0.035, 1.6, 0.03, RED, x, 0.52, 0.395 ) ) ] ).rotateY( side * Math.PI / 2 ) ) ] ),
		// A poster column: a drum of posters under a little green dome.
		adcolumn: mergeGeometries( [ rounded( 0.72, 0.4, GREEN, 0, 18 ), rounded( 0.62, 2.35, 0xd9d4c4, 0.4, 18 ),
			...POSTERS.map( ( hex, i ) => part( new CylinderGeometry( 0.632, 0.632, 1.5 + i % 2 * 0.25, 4, 1, true, i * Math.PI / 3 + 0.08, 0.88 ), hex, 0, 1.55, 0 ) ),
			...POSTERS.map( ( hex, i ) => part( new CylinderGeometry( 0.64, 0.64, i % 2 ? 0.3 : 0.55, 3, 1, true, i * Math.PI / 3 + 0.2, 0.62 ), i % 3 ? PALE : 0x22262a, 0, i % 2 ? 2.0 : 1.3, 0 ) ),
			rounded( 0.76, 0.26, GREEN, 2.75, 18 ), rounded( 0.82, 0.06, 0x1b3d2c, 3.01, 18 ), part( new SphereGeometry( 0.7, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2 ).scale( 1, 0.75, 1 ), GREEN, 0, 3.05, 0 ), part( new ConeGeometry( 0.07, 0.42, 8 ), 0x1b3d2c, 0, 3.75, 0 ) ] ),
		// A newsstand: open to the sidewalk (+z), its papers and magazines in rows under its awning.
		newsstand: mergeGeometries( [ box( 2.5, 0.08, 1.4, 0x5b5d5e, 0, 0, 0 ), box( 2.4, 2.3, 0.06, 0x2c4038, 0, 0.08, - 0.64 ), box( 0.06, 2.3, 1.28, 0x2c4038, - 1.17, 0.08, 0 ), box( 0.06, 2.3, 1.28, 0x2c4038, 1.17, 0.08, 0 ), box( 2.6, 0.12, 1.5, 0x22312b, 0, 2.38, 0 ), box( 2.4, 0.86, 0.4, 0x2c4038, 0, 0.08, 0.3 ),
			part( new BoxGeometry( 2.6, 0.03, 0.8 ), 0xa8322a, 0, 2.24, 1.02, 0.42 ), box( 2.6, 0.16, 0.02, PALE, 0, 1.92, 1.385 ),
			...[ 0, 1 ].flatMap( row => Array.from( { length: 8 }, ( _, i ) => box( 0.22, 0.29, 0.02, [ ...POSTERS, PALE, 0x9fc4d8 ][ ( i * 3 + row * 2 ) % 8 ], - 0.98 + i * 0.28, 1.22 + row * 0.42, - 0.58 ) ) ),
			...Array.from( { length: 6 }, ( _, i ) => box( 0.3, 0.06 + i % 3 * 0.04, 0.32, i % 2 ? 0xe6e4dc : 0xd2d0c8, - 0.92 + i * 0.37, 0.94, 0.3 ) ),
			...Array.from( { length: 6 }, ( _, i ) => box( 0.26, 0.34, 0.012, [ ...POSTERS ][ ( i * 5 + 2 ) % 6 ], - 0.92 + i * 0.37, 0.46, 0.505 ) ) ] ),
	};

}

// The name signs a part of the world has at its corners (Europe's and the far east's are on the walls).
export const NAME_SIGNS = { us: 'nameblades', any: 'nameblue' };
// Whether there's room for one's blades: no wall, nor what hangs on it, within reach of their ends.
const ENDS = [ [ 0, 0 ], [ 0.95, 0 ], [ - 0.95, 0 ], [ 0, 0.95 ], [ 0, - 0.95 ], [ 0.67, 0.67 ], [ - 0.67, 0.67 ], [ 0.67, - 0.67 ], [ - 0.67, - 0.67 ] ];
export const bladesFit = ( built, e, n ) => ! ENDS.some( ( [ x, y ] ) => built( e + x, n + y ) );
export const CABINETS = [ 0x77806f, 0x8f9491, 0x5f6f62, 0xa8a69a ];

/**
 * The corner each junction's name sign stands at: { at: [ east, north, heading ], approach (the way in it stands by) }, or null where there's no room.
 * @param clear( e, n ) whether a sign could stand there
 */
export function nameSpot( junction, clear, hand = 1 ) {

	// (Its ways in alone may be two: one-way streets.)
	const { approaches } = junction;
	if ( ! approaches.some( a => a.edge.width >= 7 ) ) return null;
	for ( const approach of approaches ) {

		const { edge, node, way, heading } = approach;
		// On an approach's far side, back from the corner (the side they drive on is the stop sign's or the light's).
		const ux = Math.sin( heading ), uy = Math.cos( heading ), out = - ( edge.width / 2 + 0.6 ) * hand;
		for ( const back of [ 2, 3.4, 0.8 ] ) {

			const far = edge.trim[ way ? 0 : 1 ] + back;
			const e = node.e - ux * far + uy * out, n = node.n - uy * far - ux * out;
			if ( far < edge.length && clear( e, n ) ) return { at: [ e, n, heading ], approach };

		}

	}

	return null;

}
