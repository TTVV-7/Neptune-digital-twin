// The gates across the lanes, drawn (gates-plan.js says where): boom gates with their red and white arm, steel swing gates, toll booths
// each with its own arm, height bars over car parks' ways in, hoops across a path. All of it can be driven through (smash.js).
import { CylinderGeometry, Group } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BAR, BOOTH, HOOP, SWING, planCanopies } from './gates-plan.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { box, drum, part } from './rooftops.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FAR = 320, HIGH = 0.98, UP = 1.36;
const WHITE = 0xf2f1ec, RED = 0xc4241f, STEEL = 0xa4abaf, GREEN = 0x355c40, DARK = 0x24282b, GLASS = 0x3b4a55, CREAM = 0xe4dfd2;
let models = null;

// Each a metre long where it's stretched, its middle over the origin; arms along z.
function kit() {

	if ( models ) return models;
	const bands = Array.from( { length: 9 }, ( _, i ) => box( 0.05, 0.12, 1 / 9, i % 2 ? RED : WHITE, 0, - 0.06, ( i - 4 ) / 9 ) );
	const rail = ( y, t = 0.06 ) => box( t, t, 1, GREEN, 0, y, 0 ), bar = ( z, hex = GREEN ) => box( 0.05, 0.92, 0.012, hex, 0, 0.14, z );
	return models = {
		// (The arm's weight at its post's end, and the box it turns on.)
		boomArm: mergeGeometries( bands ),
		boomRaised: mergeGeometries( bands ),
		boomPost: mergeGeometries( [ box( 0.34, 1.06, 0.3, WHITE, 0, 0.06, 0 ), box( 0.38, 0.08, 0.34, DARK, 0, 1.12, 0 ), box( 0.5, 0.06, 0.46, 0x9c9a93, 0, 0, 0 ), box( 0.36, 0.16, 0.32, RED, 0, 0.72, 0 ), box( 0.1, 0.18, 0.4, DARK, 0.2, 0.89, - 0.3 ) ] ),
		swingGate: mergeGeometries( [ rail( 0.14 ), rail( 0.42, 0.045 ), rail( 0.72, 0.045 ), rail( 1.02 ), ...[ - 0.485, - 0.25, 0, 0.25, 0.485 ].map( z => bar( z ) ), box( 0.02, 0.3, 0.14, WHITE, 0, 0.5, 0 ), box( 0.024, 0.1, 0.142, RED, 0, 0.6, 0 ) ] ),
		swingPost: mergeGeometries( [ drum( 0.07, 1.25, GREEN, 0, 0, 0, 8 ), drum( 0.085, 0.05, STEEL, 0, 1.25, 0, 8 ) ] ),
		// (A beam in red and white over two posts, a sign in its middle; the post's a metre high, to stretch.)
		heightBar: mergeGeometries( [ ...bands.map( b => b.clone().scale( 1.6, 1.5, 1 ) ) ] ),
		heightSign: mergeGeometries( [ - 1, 1 ].flatMap( s => [ [ 0.24, 0.012, RED, 0 ], [ 0.185, 0.014, WHITE, 0.001 ] ].map( ( [ r, t, hex, off ] ) => part( new CylinderGeometry( r, r, t, 18 ).rotateZ( Math.PI / 2 ), hex, s * ( 0.055 + off ), 0, 0 ) ).concat( [ - 0.075, 0, 0.075 ].map( z => box( 0.01, 0.09, 0.05, DARK, s * 0.066, - 0.045, z ) ) ) ) ),
		heightPost: box( 0.12, 1, 0.12, STEEL, 0, 0, 0 ),
		// (A steel hoop over a board in red and white, open below it. By a level crossing in Germany.)
		cycleHoop: mergeGeometries( [ ...[ - 0.49, 0.49 ].map( z => drum( 0.027, 1.02, STEEL, 0, 0, z, 7 ) ), ...[ 1.03, 0.68 ].map( y => part( new CylinderGeometry( 0.027, 0.027, 1, 7 ).rotateX( Math.PI / 2 ), STEEL, 0, y, 0 ) ), ...Array.from( { length: 7 }, ( _, i ) => box( 0.02, 0.27, 0.95 / 7, i % 2 ? RED : WHITE, 0, 0.72, ( i - 3 ) * 0.95 / 7 ) ) ] ),
		cycleRail: mergeGeometries( [ ...[ - 0.49, 0.49 ].map( z => drum( 0.03, 1.02, STEEL, 0, 0, z, 7 ) ), ...[ 1.03, 0.55 ].map( y => part( new CylinderGeometry( 0.03, 0.03, 1, 7 ).rotateX( Math.PI / 2 ), STEEL, 0, y, 0 ) ) ] ),
		// (Over a row of booths: a flat roof with a band round it, a metre long to stretch along z; its posts, a metre high; the lamps over each lane.)
		canopyRoof: mergeGeometries( [ box( 12, 0.55, 1, WHITE, 0, 0, 0 ), box( 12.08, 0.24, 1.001, 0x2f5f86, 0, 0.16, 0 ), box( 11.4, 0.05, 0.99, 0xcfd2d0, 0, - 0.05, 0 ) ] ),
		// (Between two lanes of a row: a kerb with a yellow and black nose at either end.)
		boothIsland: mergeGeometries( [ box( 1.3, 0.17, 9.6, 0xaaa79e, 0, 0, 0 ), ...[ - 1, 1 ].flatMap( z => [ box( 1.0, 0.75, 0.5, 0xe7b92a, 0, 0.17, z * 4.3 ), box( 1.02, 0.16, 0.52, DARK, 0, 0.42, z * 4.3 ) ] ) ] ),
		canopyPost: box( 0.36, 1, 0.36, STEEL, 0, 0, 0 ),
		canopyLamp: mergeGeometries( [ - 1, 1 ].flatMap( x => [ box( 0.1, 0.62, 0.62, DARK, x * 6.1, - 0.02, 0 ), box( 0.04, 0.4, 0.4, x < 0 ? 0x3fbf62 : 0xd2392f, x * 6.16, 0.09, 0 ) ] ) ),
		tollBooth: mergeGeometries( [
			box( 1.5, 0.2, 2.7, 0xb4b0a6, 0, 0, 0 ), box( 1.2, 0.95, 1.9, CREAM, 0, 0.2, 0 ), box( 1.12, 1.0, 1.82, GLASS, 0, 1.15, 0 ), box( 1.55, 0.18, 2.3, WHITE, 0, 2.25, 0 ), box( 1.57, 0.08, 2.32, RED, 0, 2.23, 0 ),
			...[ - 1, 1 ].flatMap( x => [ - 1, 1 ].map( z => box( 0.1, 1.05, 0.1, CREAM, x * 0.56, 1.12, z * 0.91 ) ) ), ...[ - 1, 1 ].map( x => box( 0.3, 0.05, 0.6, STEEL, x * 0.68, 1.14, 0.3 ) ),
			...[ - 1, 1 ].map( z => drum( 0.09, 0.95, 0xe7b92a, 0, 0.1, z * 1.2, 8 ) ),
		] ),
	};

}

/** @param gates gates-plan.js's; at( e, n ) the ground's height */
export function buildGates( gates, at ) {

	const group = new Group(), cells = [], material = paintedMaterial(), parts = kit(), copies = Object.fromEntries( Object.keys( parts ).map( name => [ name, new Copies( parts[ name ], material, 48 ) ] ) );
	group.name = 'gates';
	for ( const name in copies ) if ( ! /^canopy|Island$/.test( name ) ) copies[ name ].smash = name;
	for ( const [ what, e10, n10, turn, length10, up ] of gates ) {

		const e = e10 / 10, n = n10 / 10, heading = turn / 100, length = length10 / 10, sn = Math.sin( heading ), cs = Math.cos( heading ), y = at( e, n );
		// (`along` metres from its post toward the lane.)
		const put = ( name, along, high, pitch = 0, long = 1, across = 0 ) => copies[ name ].add( e + sn * along + cs * across, y + high, n + cs * along - sn * across, heading, pitch, 1, 1, long, 0xffffff );
		if ( what === SWING ) {

			put( 'swingPost', 0, 0 );
			// (A street's stands open, back along the kerb.)
			if ( up ) { copies.swingGate.add( e + cs * length / 2, y + 0.04, n - sn * length / 2, heading + Math.PI / 2, 0, 1, 1, length - 0.2, 0xffffff ); continue; }
		 put( 'swingPost', length, at( e + sn * length, n + cs * length ) - y ); put( 'swingGate', length / 2, 0.04, 0, length - 0.2 );
			continue;

		}

		if ( what === BAR ) {

			const high = up / 10, over = at( e + sn * length, n + cs * length ) - y;
			for ( const [ along, foot ] of [ [ 0, 0 ], [ length, over ] ] ) copies.heightPost.add( e + sn * along, y + foot, n + cs * along, heading, 0, 1, Math.max( 0.5, high + 0.2 + Math.max( 0, over ) - foot ), 1, 0xffffff );
			put( 'heightBar', length / 2, high + 0.09 + Math.max( 0, over ), 0, length + 0.1 ); put( 'heightSign', length / 2, high + 0.42 + Math.max( 0, over ) );
			continue;

		}

		if ( what === HOOP ) { put( up ? 'cycleRail' : 'cycleHoop', length / 2, 0, 0, length ); continue; }

		if ( what === BOOTH ) put( 'tollBooth', up === 2 ? 0 : - 1.05, 0 );
		if ( up === 2 ) put( 'boothIsland', 0, 0 );
		const ahead = what === BOOTH ? 1.9 : 0, pitch = up ? UP : 0;
		put( 'boomPost', 0, 0, 0, 1, ahead );
		put( up ? 'boomRaised' : 'boomArm', Math.cos( pitch ) * ( length / 2 + 0.1 ), HIGH + Math.sin( pitch ) * ( length / 2 + 0.1 ), pitch, length, ahead + 0.22 );

	}

	for ( const { e, n, turn, long, booths } of planCanopies( gates ) ) {

		const s = Math.sin( turn ), c = Math.cos( turn ), spot = ( along, across = 0 ) => [ e + s * along + c * across, n + c * along - s * across ];
		const y = Math.max( ...booths.map( b => at( ...spot( b ) ) ) ) + 5.3;
		copies.canopyRoof.add( e, y, n, turn, 0, 1, 1, long, 0xffffff );
		for ( const b of booths ) for ( const side of [ - 1, 1 ] ) { const [ pe, pn ] = spot( b, side * 3.4 ), foot = at( pe, pn ); copies.canopyPost.add( pe, foot, pn, turn, 0, 1, y - foot, 1, 0xffffff ); }
		// (A lamp over each lane, between one booth and the next.)
		booths.forEach( ( b, i ) => { if ( i ) copies.canopyLamp.add( ...( ( [ le, ln ] ) => [ le, y, ln ] )( spot( ( b + booths[ i - 1 ] ) / 2 ) ), turn, 0, 1, 1, 1, 0xffffff ); } );

	}

	for ( const list of Object.values( copies ) ) list.build( group, cells, ! TOUCH, FAR * ( TOUCH ? 0.55 : 1 ) );
	return { group, count: gates.length, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
