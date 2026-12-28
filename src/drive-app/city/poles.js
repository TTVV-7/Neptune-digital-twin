// The poles along streets and lanes and the wires between them, drawn (poles-plan.js says where): wooden ones with arms across them, a
// transformer on some; and Europe's wood, concrete and steel ones with one thick bundled cable and the telephone's under it.
import { BoxGeometry, CylinderGeometry, Group } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { box, drum, part } from './rooftops.js';
import { TIMBER } from './poles-plan.js';
import { buildWires } from './wires.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FAR = 420, WIRES = 340, CELL = 200;
const CREOSOTE = 0x6a5644, ARM = 0x75624e, GLASS = 0xb9c2c6, CAN = 0x8f979b, PALE = 0xada390, ZINC = 0x98a0a4, DARK = 0x33373a;
// Where the wires sit: [ m across its arm, m up ].
const ARMS = [ [ - 1, 9.05 ], [ - 0.5, 9.05 ], [ 0.5, 9.05 ], [ 1, 9.05 ], [ 0, 7.05 ] ], CABLE = [ [ 0.16, 7.75 ], [ 0.17, 7.72 ], [ 0.15, 7.73 ], [ - 0.14, 6.7 ] ];
const taper = ( r0, r1, h, hex, sides = 7 ) => part( new CylinderGeometry( r1, r0, h, sides, 1, false ), hex, 0, h / 2 - 0.4, 0 );
let models = null;

// Each stands on y = 0, its arms along x.
function kit() {

	if ( models ) return models;
	const hook = x => [ box( Math.abs( x ) + 0.06, 0.04, 0.05, DARK, x / 2, x > 0 ? 7.76 : 6.7, 0 ), box( 0.07, 0.1, 0.07, DARK, x, x > 0 ? 7.68 : 6.62, 0 ) ];
	return models = [
		mergeGeometries( [ taper( 0.17, 0.115, 10.1, CREOSOTE ), box( 2.3, 0.12, 0.1, ARM, 0, 8.76, 0.12 ), ...[ - 1, - 0.5, 0.5, 1 ].map( x => drum( 0.045, 0.17, GLASS, x, 8.88, 0.12, 5 ) ), ...[ - 1, 1 ].map( s => part( new BoxGeometry( 0.03, 0.86, 0.03 ).rotateZ( s * 0.96 ), DARK, s * 0.36, 8.5, 0.16 ) ), box( 0.07, 0.12, 0.3, DARK, 0, 7, 0 ) ] ),
		mergeGeometries( [ taper( 0.13, 0.09, 8.7, 0x7a6750 ), ...hook( 0.16 ), ...hook( - 0.14 ) ] ),
		// (The square kind, thinner toward its top, with a row of hollows cast in two of its sides.)
		mergeGeometries( [ part( new CylinderGeometry( 0.115, 0.24, 9, 4, 1 ).rotateY( Math.PI / 4 ).scale( 1, 1, 0.72 ), PALE, 0, 4.1, 0 ),
			...Array.from( { length: 9 }, ( _, i ) => { const y = 0.75 + i * 0.78, w = 0.24 + ( 0.115 - 0.24 ) * ( y + 0.4 ) / 9; return box( w * 1.43, 0.44, w * 0.42, 0x6f695c, 0, y - 0.22, 0 ); } ), ...hook( 0.16 ), ...hook( - 0.14 ) ] ),
		mergeGeometries( [ taper( 0.105, 0.065, 8.7, ZINC, 8 ), drum( 0.17, 0.04, 0x8d9498, 0, 0, 0, 8 ), ...hook( 0.16 ), ...hook( - 0.14 ) ] ),
		// A transformer, on the pole's side away from its arms.
		mergeGeometries( [ drum( 0.25, 0.82, CAN, 0, 7.35, - 0.42, 10 ), drum( 0.27, 0.05, 0x7e868a, 0, 8.17, - 0.42, 10 ), box( 0.1, 0.5, 0.14, DARK, 0, 7.5, - 0.18 ), ...[ - 0.12, 0.12 ].map( x => drum( 0.03, 0.2, GLASS, x, 8.2, - 0.42, 5 ) ) ] ),
	];

}
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/** @param plan poles-plan.js's; at( e, n ) the ground's height */
export function buildPoles( { poles, spans }, at ) {

	const group = new Group(), cells = [], material = paintedMaterial(), copies = kit().map( shape => new Copies( shape, material, 40 ) );
	group.name = 'street poles';
	for ( const list of copies ) list.smash = 'pole';
	const pole = i => [ poles[ i * 4 ] / 10, poles[ i * 4 + 1 ] / 10, poles[ i * 4 + 2 ] / 100, poles[ i * 4 + 3 ] ];
	for ( let i = 0; i * 4 < poles.length; i ++ ) {

		const [ e, n, turn, style ] = pole( i ), y = at( e, n );
		copies[ style ].add( e, y, n, turn, 0, 1, 1, 1, 0xffffff );
		if ( style === TIMBER && hash( poles[ i * 4 ], poles[ i * 4 + 1 ] ) < 0.22 ) copies[ 4 ].add( e, y, n, turn, 0, 1, 1, 1, 0xffffff );

	}
	for ( const list of copies ) list.build( group, cells, ! TOUCH, FAR * ( TOUCH ? 0.6 : 1 ) );
	// The wires, a square of them at a time: thin lines, that only shimmer from far off.
	const squares = new Map();
	for ( let i = 0; i + 1 < spans.length; i += 2 ) {

		const [ ae, an, aTurn, aStyle ] = pole( spans[ i ] ), [ be, bn, bTurn, bStyle ] = pole( spans[ i + 1 ] ), cx = Math.floor( ( ae + be ) / 2 / CELL ), cy = Math.floor( ( an + bn ) / 2 / CELL ), key = `${ cx },${ cy }`;
		if ( ! squares.has( key ) ) squares.set( key, { cx, cy, list: [] } );
		squares.get( key ).list.push( [ ae, an, aTurn, aStyle === TIMBER ? ARMS : CABLE, be, bn, bTurn, bStyle === TIMBER ? ARMS : CABLE ] );

	}
	for ( const { cx, cy, list } of squares.values() ) {

		const mesh = buildWires( { spans: list, towers: [] }, at ).group.children[ 0 ];
		if ( ! mesh ) continue;
		mesh.name = 'street wires';
		mesh.geometry.computeBoundingSphere();
		mesh.frustumCulled = true;
		group.add( mesh );
		cells.push( { mesh, range: WIRES * ( TOUCH ? 0.6 : 1 ), half: CELL * 0.75, x: - ( cx + 0.5 ) * CELL, z: ( cy + 0.5 ) * CELL } );

	}
	return { group, count: poles.length / 4, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
