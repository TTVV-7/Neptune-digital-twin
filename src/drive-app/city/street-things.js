import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { roadGrid } from './build.js';
import { CABINETS, NAME_SIGNS, bladesFit, nameSpot } from './kerb-kit.js';
import { INSTEAD } from './kerb-finds-plan.js';
import { carless } from './regions.js';
import { KERBS, hasKerb } from './new-york-plan.js';
import { hash } from './shop-fronts.js';
import { box, bush, drum, part, ownPaint, soft } from './rooftops.js';
import { setGoods } from './york-goods.js';

// What stands along the streets of a built place, where the map says little: by the rules of the kerb
// and of the country. At the kerb, where there are shops: bins, benches with their backs to the
// traffic, bollards, planters, news boxes, hydrants and letter boxes in the country's own shape and
// colour, and in the far east the white railing between the street and the sidewalk. Against the
// shops' walls: a French café's tables under its awning, a greengrocer's crates, drinks machines,
// a board by the door. Never on a street, near a junction or in a doorway. A street of houses gets a
// hydrant now and then and no more. The bigger things and the country's own (kerb-kit.js: phone boxes,
// poster columns, newsstands, name signs at the corners) go only where there's the room for them.
// Drawn as the rest of streetlife.js is.

const WHITE = 0xffffff, DARK = 0x2b2e31, IRON = 0x1f2428;

// (Made once: the squares past a built place's first, dress.js, use the same shapes.)
let streetKitMade = null;
export const streetKit = () => streetKitMade ??= makeStreetKit();
function makeStreetKit() {

	const fruit = [ 0xc8301e, 0xe8862a, 0x7aa83a, 0xe8c838, 0x5a2a4a, 0xd8483a, 0x4f8f3f, 0xf0d060 ];
	const crate = ( x, y, z, k ) => [ part( new BoxGeometry( 0.52, 0.16, 0.4 ), 0xb08a58, x, y, z, 0.32 ), part( new BoxGeometry( 0.44, 0.1, 0.33 ), fruit[ k % 8 ], x, y + 0.08, z + 0.02, 0.32 ),
		...[ 0, 1, 2, 3 ].map( i => part( new IcosahedronGeometry( 0.065, 0 ), fruit[ k % 8 ], x - 0.15 + ( i % 2 ) * 0.28 + ( i > 1 ? 0.04 : 0 ), y + 0.15 + ( i < 2 ? 0.05 : - 0.02 ), z + ( i < 2 ? - 0.08 : 0.1 ) ) ) ];
	const chair = x => [ box( 0.4, 0.035, 0.38, 0xc9a56a, x, 0.45, 0 ), part( new BoxGeometry( 0.38, 0.38, 0.03 ), 0xc9a56a, x, 0.72, - 0.19, - 0.1 ), ...[ [ - 0.17, - 0.17 ], [ 0.17, - 0.17 ], [ - 0.17, 0.17 ], [ 0.17, 0.17 ] ].map( ( [ a, b ] ) => box( 0.03, 0.45, 0.03, 0x5a4630, x + a, 0, b ) ) ];
	return {
		// (Its front, where it has one, toward +z.)
		firehydrant: mergeGeometries( [ drum( 0.17, 0.08, 0xffffff, 0, 0, 0, 10 ), drum( 0.12, 0.52, WHITE, 0, 0.05, 0, 10 ), part( new IcosahedronGeometry( 0.135, 1 ), WHITE, 0, 0.58, 0 ), drum( 0.045, 0.1, 0xd8d8d4, 0, 0.66, 0, 6 ),
			part( new CylinderGeometry( 0.065, 0.065, 0.4, 8 ).rotateZ( Math.PI / 2 ), 0xd8d8d4, 0, 0.42, 0 ), part( new CylinderGeometry( 0.085, 0.085, 0.16, 8 ).rotateX( Math.PI / 2 ), 0xd8d8d4, 0, 0.4, 0.13 ) ] ),
		kerbpost: mergeGeometries( [ drum( 0.075, 0.92, IRON, 0, 0, 0, 8 ), drum( 0.1, 0.1, IRON, 0, 0, 0, 8 ), drum( 0.09, 0.05, IRON, 0, 0.8, 0, 8 ), part( new IcosahedronGeometry( 0.085, 1 ), IRON, 0, 0.96, 0 ), drum( 0.079, 0.07, 0xc9ccc8, 0, 0.66, 0, 8 ) ] ),
		pillarbox: ownPaint( mergeGeometries( [ drum( 0.24, 0.12, 0x17181a, 0, 0, 0, 14 ), drum( 0.22, 1.32, WHITE, 0, 0.1, 0, 14 ), drum( 0.26, 0.07, WHITE, 0, 1.4, 0, 14 ), part( new ConeGeometry( 0.25, 0.1, 14 ), WHITE, 0, 1.52, 0 ), box( 0.24, 0.045, 0.02, 0x101010, 0, 1.2, 0.215 ), box( 0.18, 0.13, 0.012, 0xf0eee6, 0, 0.96, 0.217 ) ] ) ),
		letterbox: ownPaint( mergeGeometries( [ box( 0.1, 0.75, 0.1, DARK, 0, 0, 0 ), box( 0.3, 0.03, 0.26, DARK, 0, 0, 0 ), soft( 0.46, 0.64, 0.36, WHITE, 0, 0.72, 0, 0.05 ), soft( 0.5, 0.09, 0.42, WHITE, 0, 1.31, 0.01, 0.04 ), box( 0.34, 0.05, 0.02, 0x15161a, 0, 1.19, 0.176 ), box( 0.38, 0.02, 0.05, WHITE, 0, 1.245, 0.19 ), box( 0.2, 0.14, 0.012, 0xf0eee6, 0, 0.94, 0.182 ), box( 0.03, 0.05, 0.02, 0x9aa0a3, 0.17, 0.84, 0.178 ) ] ) ),
		usmail: mergeGeometries( [ ...[ [ - 0.24, - 0.2 ], [ 0.24, - 0.2 ], [ 0.24, 0.2 ], [ - 0.24, 0.2 ] ].map( ( [ x, z ] ) => box( 0.06, 0.16, 0.06, 0x20355a, x, 0, z ) ), box( 0.62, 0.86, 0.54, 0x25447c, 0, 0.14, 0 ),
			part( new CylinderGeometry( 0.27, 0.27, 0.62, 12, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), 0x25447c, 0, 1, 0 ), box( 0.44, 0.05, 0.02, 0x121a2a, 0, 0.98, 0.268 ) ] ),
		// (A dark frame round a lit window of three rows of bottles and cans, a button under each, the coins at the right, the hatch at the foot.)
		drinks: ownPaint( mergeGeometries( [ box( 1.02, 0.09, 0.62, 0x1c1d20, 0, 0, - 0.02 ), box( 1.02, 1.74, 0.7, WHITE, 0, 0.09, 0 ), box( 0.94, 0.98, 0.012, 0x23262a, 0, 0.76, 0.35 ), box( 0.9, 0.94, 0.014, 0xf4f8f8, 0, 0.78, 0.352 ),
			...[ 0, 1, 2 ].flatMap( r => [ box( 0.9, 0.05, 0.02, 0x9aa3a8, 0, 0.82 + r * 0.31, 0.355 ), ...[ 0, 1, 2, 3, 4, 5, 6, 7 ].flatMap( i => { const tall = r === 2 || ( i + r ) % 3 === 0, hex = [ 0xc8301e, 0x2f6f9f, 0x4f8f3f, 0xe8a030, 0x3a2a20, 0xd8d4c8, 0x7ab0d0, 0x8a5a2a ][ ( i * 5 + r * 3 ) % 8 ]; return [ box( 0.07, tall ? 0.17 : 0.12, 0.02, hex, - 0.385 + i * 0.11, 0.87 + r * 0.31, 0.362 ), ...tall ? [ box( 0.03, 0.045, 0.02, 0xf0f0ec, - 0.385 + i * 0.11, 1.04 + r * 0.31, 0.362 ) ] : [], box( 0.06, 0.022, 0.012, ( i + r ) % 4 ? 0x2c6fb4 : 0xc83a2a, - 0.385 + i * 0.11, 0.832 + r * 0.31, 0.364 ) ]; } ) ] ),
			box( 0.6, 0.2, 0.02, 0x1c1d20, - 0.12, 0.2, 0.35 ), box( 0.56, 0.1, 0.02, 0x4a4f54, - 0.12, 0.29, 0.356 ), box( 0.15, 0.4, 0.02, 0xb4babd, 0.37, 0.3, 0.35 ), box( 0.09, 0.05, 0.02, 0x14161a, 0.37, 0.6, 0.358 ), box( 0.08, 0.08, 0.02, 0x14161a, 0.37, 0.34, 0.358 ) ] ) ),
		rail: mergeGeometries( [ ...[ - 0.95, 0.95 ].map( z => box( 0.05, 0.85, 0.05, 0xd4d6d4, 0, 0, z ) ), ...[ 0.3, 0.56, 0.8 ].map( y => box( 0.04, 0.05, 1.98, 0xe2e4e2, 0, y, 0 ) ) ] ),
		// A café's own: a little round table with a chair either side, both looking at the street.
		terrace: mergeGeometries( [ drum( 0.3, 0.03, 0x9a2a2a, 0, 0.72, 0.12, 12 ), drum( 0.03, 0.72, IRON, 0, 0, 0.12, 6 ), drum( 0.18, 0.03, IRON, 0, 0, 0.12, 8 ), drum( 0.03, 0.09, 0xf4f2ea, 0.1, 0.75, 0.15, 6 ), ...chair( - 0.5 ), ...chair( 0.5 ) ] ),
		// Paris's: a marble top with a brass edge on one iron foot, and cane chairs with a woven seat and back in cream and red.
		bistro: mergeGeometries( [ drum( 0.31, 0.02, 0xb08a3c, 0, 0.715, 0.12, 12 ), drum( 0.295, 0.025, 0xece8df, 0, 0.725, 0.12, 12 ), drum( 0.03, 0.72, IRON, 0, 0, 0.12, 6 ), drum( 0.19, 0.03, IRON, 0, 0, 0.12, 8 ), drum( 0.03, 0.08, 0xfaf8f2, 0.1, 0.75, 0.15, 6 ), drum( 0.025, 0.12, 0xb8463a, - 0.09, 0.75, 0.05, 6 ), ...[ - 0.52, 0.52 ].flatMap( x => [
			...[ 0, 1, 2 ].map( i => box( 0.42, 0.035, 0.125, i % 2 ? 0xa8322a : 0xf0e6cc, x, 0.45, - 0.125 + i * 0.125 ) ), ...[ 0, 1, 2, 3 ].map( i => part( new BoxGeometry( 0.4 - i * 0.035, 0.105, 0.03 ), i % 2 ? 0xa8322a : 0xf0e6cc, x, 0.56 + i * 0.105, - 0.2 - i * 0.012, - 0.1 ) ),
			...[ [ - 0.18, - 0.17 ], [ 0.18, - 0.17 ], [ - 0.18, 0.17 ], [ 0.18, 0.17 ] ].map( ( [ a, b ] ) => box( 0.032, 0.45, 0.032, 0xa8743c, x + a, 0, b ) ), ...[ - 0.2, 0.2 ].map( a => box( 0.03, 0.5, 0.03, 0xa8743c, x + a * 0.96, 0.45, - 0.21 ) ) ] ) ] ),
		// Rome's: a square table under a white cloth with a checked one laid cornerwise over it, a carafe, two rush-seated chairs.
		trattoria: mergeGeometries( [ box( 0.68, 0.26, 0.68, 0xf6f2e8, 0, 0.5, 0.12 ), box( 0.05, 0.5, 0.05, 0x4a3524, 0, 0, 0.12 ), box( 0.4, 0.03, 0.4, 0x4a3524, 0, 0, 0.12 ), ...[ 0, 1, 2, 3 ].flatMap( i => [ 0, 1, 2, 3 ].map( j => box( 0.165, 0.008, 0.165, ( i + j ) % 2 ? 0xb8302a : 0xf6f2e8, - 0.2475 + i * 0.165, 0.76, - 0.1275 + j * 0.165 ) ) ),
			drum( 0.045, 0.2, 0x7a1f2a, - 0.06, 0.765, 0.1, 6 ), drum( 0.03, 0.1, 0xe6eef0, 0.16, 0.765, 0.2, 6 ), drum( 0.03, 0.1, 0xe6eef0, - 0.2, 0.765, 0.02, 6 ),
			...[ - 0.62, 0.62 ].flatMap( x => [ box( 0.4, 0.04, 0.4, 0xd2b071, x, 0.44, 0.12 ), ...[ 0, 1 ].map( i => box( 0.03, 0.1, 0.36, 0x5a3d26, x + Math.sign( x ) * 0.19, 0.6 + i * 0.2, 0.12 ) ), ...[ [ - 0.17, - 0.05 ], [ 0.17, - 0.05 ], [ - 0.17, 0.29 ], [ 0.17, 0.29 ] ].map( ( [ a, b ] ) => box( 0.035, a * Math.sign( x ) > 0 ? 0.92 : 0.45, 0.035, 0x5a3d26, x + a, 0, b ) ) ] ) ] ),
		// The big square parasol over two of them, cream canvas on a wooden pole in a heavy foot.
		parasol: mergeGeometries( [ drum( 0.035, 2.75, 0x7a5533, 0, 0, 0, 6 ), box( 0.5, 0.09, 0.5, 0x8d8a83, 0, 0, 0 ), part( new ConeGeometry( 2.05, 0.62, 4, 1, true ).rotateY( Math.PI / 4 ), WHITE, 0, 2.62, 0 ), part( new ConeGeometry( 2.03, 0.6, 4, 1, true ).rotateY( Math.PI / 4 ).scale( 1, - 1, 1 ).rotateX( Math.PI ), 0xd8d0bd, 0, 2.6, 0 ),
			...[ 0, 1, 2, 3 ].map( i => { const a = i * Math.PI / 2; return part( new BoxGeometry( 2.9, 0.2, 0.02 ).translate( 0, 0, 1.45 ).rotateY( a ), 0xf3ede0, 0, 2.23, 0 ); } ) ] ),
		stall: mergeGeometries( [ box( 1.62, 0.32, 0.5, 0x6a4a32, 0, 0, - 0.14 ), box( 1.62, 0.62, 0.1, 0x6a4a32, 0, 0, - 0.38 ), ...[ 0, 1, 2 ].flatMap( i => [ ...crate( - 0.54 + i * 0.54, 0.42, 0.2, i * 3 + 1 ), ...crate( - 0.54 + i * 0.54, 0.7, - 0.2, i * 5 + 2 ) ] ) ] ),
		doortub: mergeGeometries( [ part( new CylinderGeometry( 0.24, 0.18, 0.46, 10 ), 0x3a3d40, 0, 0.23, 0 ), bush( 0.3, 0x3f7a35, 0, 0.72, 0 ), bush( 0.24, 0x4f8f3f, 0.04, 1.02, 0.02 ) ] ),
	};

}

// How often each thing comes at the kerb by a shop, a step of 9 m at a time.
const KERB = {
	us: { bin: 0.07, newsbox: 0.05, firehydrant: 0.08, usmail: 0.018, planterbox: 0.07, bench: 0.06, paypost: 0.05, bikehoops: 0.07, recycle: 0.035, newsstand: 0.014, cabinet: 0.025, mapboard: 0.02 },
	uk: { bin: 0.08, kerbpost: 0.12, pillarbox: 0.025, planterbox: 0.05, bench: 0.07, phonebox: 0.018, bikehoops: 0.07, paypost: 0.03, cabinet: 0.03, mapboard: 0.025, recycle: 0.02 },
	fr: { bin: 0.07, kerbpost: 0.24, letterbox: 0.02, planterbox: 0.05, bench: 0.08, adcolumn: 0.022, newsstand: 0.014, bikehoops: 0.07, paypost: 0.03, cabinet: 0.02, mapboard: 0.015 },
	jp: { rail: 0.62, letterbox: 0.012, planterbox: 0.05, bikehoops: 0.08, cabinet: 0.04, mapboard: 0.02 },
	// (New York's own things are new-york-kerb.js's: only what those leave out.)
	york: { planterbox: 0.03, cabinet: 0.015, mapboard: 0.012 },
	// (And Paris's: paris-plan.js.)
	paris: { letterbox: 0.03, planterbox: 0.03, paypost: 0.03, cabinet: 0.02, mapboard: 0.012 },
	// (And Rome's: rome-plan.js.)
	rome: { letterbox: 0.03, planterbox: 0.07, paypost: 0.03, cabinet: 0.02, recycle: 0.02 },
	// (And London's: london-plan.js.)
	london: { planterbox: 0.03, paypost: 0.03, cabinet: 0.03, recycle: 0.015 },
	// (Where there are no cars: Venice.)
	carless: { bin: 0.06, planterbox: 0.05, bench: 0.06, mapboard: 0.015 },
	// (India's: india-plan.js's own stand among these.)
	india: { bin: 0.04, letterbox: 0.012, bench: 0.03, cabinet: 0.05 },
	// (Hong Kong's, Singapore's and Dubai's: asia-plan.js's own stand among these.)
	asia: { planterbox: 0.05, bench: 0.05, cabinet: 0.04, mapboard: 0.02, bin: 0.03 },
	// (Shanghai's and Beijing's, Bangkok's, Cairo's: east-plan.js's own stand among these.)
	china: { bin: 0.07, bench: 0.04, planterbox: 0.05, letterbox: 0.006, cabinet: 0.05, mapboard: 0.02 },
	bangkok: { bin: 0.03, planterbox: 0.1, letterbox: 0.01, bench: 0.02, cabinet: 0.06 },
	cairo: { bin: 0.03, letterbox: 0.006, bench: 0.02, cabinet: 0.05, planterbox: 0.02 },
	southeast: { bin: 0.04, planterbox: 0.08, letterbox: 0.006, bench: 0.03, cabinet: 0.06 },
	any: { bin: 0.07, kerbpost: 0.1, letterbox: 0.015, planterbox: 0.08, bench: 0.07, bikehoops: 0.05, newsstand: 0.012, cabinet: 0.03, paypost: 0.03, mapboard: 0.015 },
};
// How deep a sidewalk the big ones need (m from the kerb to a wall), and how far in from it they stand.
const BIG = { newsstand: [ 3.4, 1.05, 1.5 ], adcolumn: [ 3.2, 1.1, 0.9 ], phonebox: [ 2.6, 0.85, 0.6 ], recycle: [ 2, 0.6, 0.8 ], bikehoops: [ 2, 0.55, 1.1 ] };
const TINT = { pillarbox: 0xc2201f, letterbox: 0xe8b818, firehydrant: 0xc0322a };

/**
 * @param city the place's record; put( name, e, n, heading, colour, size ) places one (streetlife.js's,
 *   without its own test for roads); fronts: buildShops()'s; net: roadnet.js's streets
 * @param built( e, n ) whether a spot's in a building
 */
// ( sign( kind, spot, stand ): puts a corner's name sign down with stand(), if there's a name for it; without one, it's only put down. )
export function furnish( { city, put, fronts, net, built, coats, sign = ( kind, spot, stand ) => stand() } ) {

	if ( city.calm ) return;
	const { region } = fronts;
	const europe = [ 'fr', 'it', 'es', 'de', 'eu' ].includes( region );
	const york = hasKerb( city ), paris = KERBS[ city.region ]?.beside === 'paris', rome = city.region === 'rome', rules = york ? KERB.york : carless( city.region ) ? KERB.carless : KERB[ KERBS[ city.region ]?.beside ] ?? KERB[ region ] ?? ( region === 'cn' || region === 'kr' ? KERB.jp : europe ? KERB.fr : KERB.any );
	// (What the map has here is where it is, and no more of it is made up: kerb-finds-plan.js.)
	const mapped = new Set( Object.entries( city.finds?.kinds ?? {} ).flatMap( ( [ kind, n ] ) => n > 3 ? INSTEAD[ kind ] ?? [] : [] ) ), guessed = Object.entries( rules ).filter( ( [ name ] ) => ! mapped.has( name ) );
	// (Australia and New Zealand go by Britain's rules, but for its phone boxes.)
	const south = ( city.origin?.[ 0 ] ?? 0 ) < 0;
	const streets = city.roads.filter( road => road[ 2 ] !== 'path' );
	const road = roadGrid( { roads: streets, trams: city.trams } );
	// (Its sidewalk's strip is raised a little beside the street: build.js's LIFT.)
	const set = ( name, e, n, heading, colour = WHITE, size = 1 ) => ! road( e, n, 0.3 ) && ! built( e, n ) && put( name, e, n, heading, colour, size, road( e, n, 2.4 ) ? 0.15 : 0.02 );

	// The fronts by 40 m squares.
	const near = new Map();
	const cell = ( e, n ) => Math.floor( e / 40 ) * 1e5 + Math.floor( n / 40 );
	for ( const f of fronts.fronts ) { const k = cell( ...f.at ); near.set( k, ( near.get( k ) ?? 0 ) + 1 ); }
	const shops = ( e, n ) => { let sum = 0; for ( const dx of [ - 25, 0, 25 ] ) for ( const dy of [ - 25, 0, 25 ] ) sum += near.get( cell( e + dx, n + dy ) ) ?? 0; return sum; };
	const corners = new Map();
	for ( const node of net?.junctions ?? [] ) { const k = cell( node.e, node.n ); if ( ! corners.has( k ) ) corners.set( k, [] ); corners.get( k ).push( node ); }
	const corner = ( e, n, reach ) => { for ( const dx of [ - 40, 0, 40 ] ) for ( const dy of [ - 40, 0, 40 ] ) if ( ( corners.get( cell( e + dx, n + dy ) ) ?? [] ).some( c => Math.hypot( c.e - e, c.n - n ) < reach ) ) return true; return false; };

	// What the map (or props.js) has put at the kerb already: a big thing keeps off it.
	const taken = new Set();
	for ( const name of [ 'lamp', 'stop', 'signal', 'hydrant', 'bench', 'tree' ] ) for ( let list = city.props?.[ name ] ?? [], i = 0; i + 1 < list.length; i += 2 ) taken.add( `${ Math.floor( list[ i ] / 20 ) },${ Math.floor( list[ i + 1 ] / 20 ) }` );
	const free = ( e, n ) => { const x = Math.floor( e / 2 ), y = Math.floor( n / 2 ); for ( let i = - 1; i < 2; i ++ ) for ( let j = - 1; j < 2; j ++ ) if ( taken.has( `${ x + i },${ y + j }` ) ) return false; return true; };

	// --- at the kerb -------------------------------------------------------------------------
	const STEP = 9;
	for ( const [ id, [ line, width, , decks, , , , highway ] ] of streets.entries() ) {

		if ( decks || highway || width < 6.5 ) continue;
		let left = 5 + hash( id ) * 5;
		for ( let i = 2; i + 1 < line.length; i += 2 ) {

			const ax = line[ i - 2 ] / 10, ay = line[ i - 1 ] / 10, bx = line[ i ] / 10, by = line[ i + 1 ] / 10;
			const length = Math.hypot( bx - ax, by - ay );
			if ( length < 0.01 ) continue;
			const ux = ( bx - ax ) / length, uy = ( by - ay ) / length;
			for ( ; left < length; left += STEP ) for ( const side of [ - 1, 1 ] ) {

				const seed = id * 811 + Math.round( ( ax + ux * left ) * 3 ) * 13 + Math.round( ( ay + uy * left ) * 3 ) * 7 + side;
				const spot = ( along, out ) => [ ax + ux * ( left + along ) + uy * side * ( width / 2 + out ), ay + uy * ( left + along ) - ux * side * ( width / 2 + out ) ];
				const [ e, n ] = spot( 0, 0.65 );
				// Away from the street, and along it.
				const away = Math.atan2( uy * side, - ux * side ), way = Math.atan2( ux, uy );
				let roll = hash( seed );
				const busy = shops( e, n );
				// (Asked of every few metres of a city's streets: the quick question first.)
				if ( busy < 3 && ( region !== 'us' || york || roll >= 0.04 ) || corner( e, n, width / 2 + 9 ) ) continue;
				if ( busy < 3 ) {

					set( 'firehydrant', e, n, away + Math.PI, TINT.firehydrant );
					continue;

				}

				for ( const [ name, share ] of guessed ) {

					if ( ( roll -= share ) >= 0 ) continue;
					if ( name === 'phonebox' && south ) break;
					if ( name === 'kerbpost' ) for ( let k = 0; k < 5; k ++ ) set( name, ...spot( ( k - 2 ) * 1.6, 0.45 ), way );
					else if ( name === 'rail' ) { if ( width >= 8 ) for ( let k = 0; k < 4; k ++ ) set( name, ...spot( ( k - 1.5 ) * 2, 0.35 ), way ); }
					else if ( BIG[ name ] ) {

						// (Room behind it to walk by, both its ends off the street, and nothing there already.)
						const [ deep, out, half ] = BIG[ name ];
						if ( [ - half, 0, half ].some( a => built( ...spot( a, deep ) ) || built( ...spot( a, deep / 2 ) ) || road( ...spot( a, out ), 0.25 ) || road( ...spot( a, deep ), 0.2 ) ) || ! free( ...spot( 0, out ) ) ) break;
						if ( name === 'bikehoops' ) for ( let k = 0, racks = 1 + Math.floor( hash( seed + 4 ) * 3 ); k < racks; k ++ ) set( hash( seed + 5 + k ) < 0.5 ? name : 'bikehoops2', ...spot( ( k - ( racks - 1 ) / 2 ) * 0.95, 1.15 ), away );
						else set( name, ...spot( 0, out ), away );

					} else if ( name === 'cabinet' ) set( name, ...spot( 0, 0.5 ), away, CABINETS[ Math.floor( hash( seed + 4 ) * CABINETS.length ) ] );
					else if ( name === 'mapboard' ) set( name, ...spot( 0, 0.7 ), way + Math.PI / 2 );
					else if ( name === 'newsbox' ) for ( let k = 0, boxes = 2 + Math.floor( hash( seed + 1 ) * 3 ); k < boxes; k ++ ) set( name, ...spot( k * 0.56, 0.6 ), away, [ 0x2b5675, 0x93382f, 0xb08838, 0x335a46, 0xcfccc0 ][ Math.floor( hash( seed + 2 + k ) * 5 ) ] );
					// (Its back to the traffic; its seat's to its own +x.)
					else if ( name === 'bench' ) { if ( set( name, ...spot( 0, 0.95 ), away + Math.PI / 2 ) && hash( seed + 3 ) < 0.6 && ! mapped.has( 'bin' ) ) set( 'bin', ...spot( 1.5, 0.75 ), away ); }
					else if ( name === 'planterbox' ) for ( let k = 0; k < 2; k ++ ) set( name, ...spot( k * 1.9, 0.6 ), way + Math.PI / 2 );
					else set( name, e, n, away + ( name === 'firehydrant' ? Math.PI : 0 ), region === 'jp' && name === 'letterbox' ? 0xc8281e : TINT[ name ] ?? WHITE );
					break;

				}

			}
			left -= length;

		}

	}

	// --- the corners -------------------------------------------------------------------------
	// Name signs on posts, where the country has them.
	if ( NAME_SIGNS[ region ] && ! york ) for ( const junction of net?.junctions ?? [] ) {

		const spot = nameSpot( junction, ( e, n ) => ! road( e, n, 0.3 ) && bladesFit( built, e, n ), net.hand );
		if ( spot ) sign( NAME_SIGNS[ region ], spot, () => set( NAME_SIGNS[ region ], ...spot.at ) );

	}

	// --- against the shops -------------------------------------------------------------------
	for ( const [ i, front ] of fronts.fronts.entries() ) {

		const { at: [ e, n ], out: [ ox, oy ], right: [ rx, ry ], width, room, kind, door, shut } = front;
		if ( shut ) continue;
		const roll = hash( i * 7 + 3 ), street = Math.atan2( ox, oy );
		// m along the front from its left end, m out from its wall.
		const spot = ( along, o ) => [ e + rx * ( along - width / 2 ) + ox * o, n + ry * ( along - width / 2 ) + oy * o ];
		const clear = along => Math.abs( along - door ) > 0.95;
		// How deep the sidewalk is here.
		let deep = 0;
		while ( deep < 6 && ! road( ...spot( width / 2, deep + 0.5 ), 0.2 ) && ! built( ...spot( width / 2, deep + 0.5 ) ) ) deep += 0.5;
		if ( front.type && setGoods( front, i, deep, ( name, along, o ) => set( name, ...spot( along, o ), street ) ) ) continue;
		if ( ( room === 'cafe' || room === 'food' ) && deep > ( paris || rome ? 1.6 : 2.2 ) && ( paris || rome ? roll < 0.92 : europe ? roll < 0.75 : roll < 0.14 ) ) {

			const rows = deep > 4.4 && roll < ( paris ? 0.75 : 0.35 ) ? 2 : 1, first = deep > 2.2 ? 0.72 : 0.5, cloth = coats[ Math.floor( hash( i ) * coats.length ) ];
			for ( let row = 0; row < rows; row ++ ) for ( let along = 0.95; along < width - 0.8; along += 1.72 ) {

				if ( Math.abs( along - door ) < 1.5 ) continue;
				if ( ! set( paris ? 'bistro' : rome ? 'trattoria' : 'terrace', ...spot( along, first + row * 1.25 ), street ) ) continue;
				for ( const s of [ - 0.5, 0.5 ] ) if ( hash( i * 31 + along * 10 + s * 4 + row * 3 ) < 0.32 ) set( 'sitter', ...spot( along - s, first + row * 1.25 ), street, cloth );

			}

			// (Rome's tables are out in the sun: a parasol over each pair, where the sidewalk's deep enough.)
			if ( rome && deep > 2.6 ) for ( let along = 1.8; along < width - 1; along += 3.44 ) set( 'parasol', ...spot( along, Math.min( first + 0.7, deep - 1.5 ) ), street, hash( i, 7 ) < 0.7 ? 0xf6efdf : [ 0x8a2f2a, 0x2f5a44, 0xd9a24e ][ Math.floor( hash( i, 8 ) * 3 ) ] );

		} else if ( room === 'grocery' && deep > 2 && roll < 0.7 ) {

			for ( const along of [ 0.95, width - 0.95 ] ) if ( Math.abs( along - door ) > 1.5 ) set( 'stall', ...spot( along, 0.62 ), street );

		} else if ( ( region === 'jp' || region === 'kr' ) && ! mapped.has( 'drinks' ) && roll < 0.16 && deep > 1.4 ) {

			const from = door < width / 2 ? width - 0.62 : 0.62;
			for ( let k = 0; k < ( roll < 0.09 ? 2 : 1 ); k ++ ) set( 'drinks', ...spot( from + ( door < width / 2 ? - 1.06 : 1.06 ) * k, 0.52 ), street, [ 0xc8281e, 0xf2f2ee, 0x2a5fa8, 0xf2f2ee ][ Math.floor( hash( i + 9 + k ) * 4 ) ] );

		} else if ( kind !== 'bank' && deep > 2 && roll > 0.86 ) { for ( const along of [ door - 0.95, door + 0.95 ] ) if ( along > 0.2 && along < width - 0.2 ) set( 'doortub', ...spot( along, 0.45 ), street ); }
		else if ( deep > 2.4 && roll > 0.74 && clear( door + 1.3 ) ) set( 'board', ...spot( Math.min( width, door + 1.3 ), 1.25 ), street + Math.PI / 2, [ 0xf4f0e6, 0x2c3238, 0xe8d8a8 ][ i % 3 ] );

	}

}
