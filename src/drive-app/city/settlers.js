import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';
import { DOWN } from './settlers-plan.js';

// A sewage works' tanks (settlers-plan.js says which and where): round concrete ones with a bridge out to the middle, a drum the water
// comes up in and the notched trough it runs off over; and long ones in lanes, walkways and rails between them, the big ones foaming with
// the air that's blown through. A car stops at their walls, or lands in the water.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CONCRETE = 0xb5b2a8, WORN = 0x9d9a90, STEEL = 0xaab2b5, DARK = 0x3d4345, PALE = 0xd5d8d4, FOAM = 0xb9ab8c;
// The sizes the round ones are made in (their radius, m): each tank's the nearest of them, stretched to fit.
const SIZES = [ 4, 6, 8.5, 12, 16, 20, 26, 33 ];

// A rail along a walk from one spot to another, a metre high.
function rail( s, a, b, fine ) {

	for ( const y of fine ? [ 1.05, 0.55 ] : [ 1.05 ] ) s.bar( [ a[ 0 ], a[ 1 ] + y, a[ 2 ] ], [ b[ 0 ], b[ 1 ] + y, b[ 2 ] ], 0.05, 0.05, STEEL );
	const long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ), n = Math.max( 1, Math.round( long / ( fine ? 1.9 : 3.8 ) ) );
	for ( let i = 0; i <= n; i ++ ) { const q = a.map( ( v, k ) => v + ( b[ k ] - v ) * i / n ); s.angle( q, [ q[ 0 ], q[ 1 ] + 1.05, q[ 2 ] ], 0.05, 0.05, STEEL ); }

}

// All heights are from the rim (0), the ground a metre and more under it. The bridge runs out along +z.
function round( s, r, fine ) {

	const sides = Math.round( ( fine ? 18 : 12 ) + r * ( fine ? 1.1 : 0.5 ) ), ring = ( rings, hex, stone = 0.5, n = sides ) => s.turned( 0, 0, rings, hex, { sides: n, stone } );
	ring( [ [ r, - 5 ], [ r, - 0.16 ], [ r + 0.12, - 0.16 ], [ r + 0.12, 0 ], [ r - 0.28, 0 ], [ r - 0.28, - 0.75 ] ], CONCRETE );
	// (The trough it runs off into, and the plate with the notches.)
	const weir = Math.max( r * 0.8, r - 1.25 );
	ring( [ [ r - 0.28, - 0.62 ], [ weir + 0.14, - 0.62 ], [ weir + 0.14, - 0.2 ], [ weir, - 0.2 ], [ weir, - 0.9 ] ], WORN );
	if ( fine ) ring( [ [ weir - 0.03, - 0.3 ], [ weir - 0.05, - 0.14 ] ], PALE, 0, sides );
	// (The drum in the middle, its post and its motor.)
	const drum = Math.max( 0.7, r * 0.15 );
	ring( [ [ drum, - 0.9 ], [ drum, - 0.06 ], [ drum - 0.08, - 0.06 ], [ drum - 0.08, - 0.9 ] ], 0x7d8d8a, 0.3, fine ? 18 : 10 );
	ring( [ [ 0.24, - 0.9 ], [ 0.24, 0.5 ] ], CONCRETE, 0.3, 8 );
	s.block( - 0.38, 0.38, 0.62, 1.15, - 0.45, 0.3, 0x2f6a58, { sides: 'lrtnf' } ); s.turned( 0, - 0.1, [ [ 0.2, 1.15 ], [ 0.2, 1.6 ], [ 0, 1.66 ] ], 0x2f6a58, { sides: 8 } );
	// (The bridge, its rails, and the stair down.)
	const w = 0.55, out = r + 0.5;
	s.block( - w, w, 0.44, 0.6, - 0.9, out, STEEL, { sides: 'lrtbnf' } );
	for ( const x of [ - w, w ] ) { s.block( x - 0.05, x + 0.05, 0.3, 0.62, - 0.9, out, 0x8b9498, { sides: 'lrb' } ); rail( s, [ x, 0.6, - 0.9 ], [ x, 0.6, out ], fine ); }
	rail( s, [ - w, 0.6, - 0.9 ], [ w, 0.6, - 0.9 ], false );
	s.block( - w, w, 0, 0.44, r - 0.25, r + 0.05, CONCRETE, { sides: 'lrnf' } );
	const foot = out + 1.75;
	for ( const x of [ - w, w ] ) { s.bar( [ x, 0.5, out ], [ x, - 1.1, foot ], 0.06, 0.26, 0x8b9498 ); rail( s, [ x, 0.55, out ], [ x, - 1.05, foot ], false ); }
	for ( let i = 1; i < 8; i ++ ) { const y = 0.6 - i * 0.205, z = out + i * 0.218; s.block( - w, w, y - 0.03, y, z - 0.14, z + 0.12, STEEL, { sides: fine ? 'tnf' : 't' } ); }
	// (The arm that sweeps what floats.)
	s.bar( [ drum, - 0.3, 0 ], [ weir - 0.1, - 0.3, 0 ], 0.08, 0.2, DARK );
	s.bar( [ - drum, - 0.3, 0 ], [ 0.1 - weir, - 0.3, 0 ], 0.08, 0.2, DARK );
	if ( fine ) { s.bar( [ w + 0.05, 0.6, r * 0.5 ], [ w + 0.05, 3.9, r * 0.5 ], 0.09, 0.09, STEEL ); s.block( w - 0.25, w + 0.35, 3.86, 3.98, r * 0.5 - 0.14, r * 0.5 + 0.14, PALE, { sides: 'lrtbnf' } ); }

}

// One bay of a lane, a metre each way, stretched to fit: sort 0 still, 1 stirred.
const LANE = 7, BAY = 13;
function cell( s, fine ) {

	const w = LANE / 2, d = BAY / 2;
	s.block( - w, w, - 5, 0, - d, d, CONCRETE, { sides: 'lrnf', stone: 0.5 } );
	// (Half a wall each side, a walk on the left one's.)
	for ( const [ x0, x1, z0, z1 ] of [ [ - w, - w + 0.16, - d, d ], [ w - 0.5, w, - d, d ], [ - w, w, - d, - d + 0.16 ], [ - w, w, d - 0.16, d ] ] ) s.block( x0, x1, - 0.9, 0, z0, z1, CONCRETE, { sides: 'lrtnf', stone: 0.5 } );
	rail( s, [ w - 0.45, 0, - d ], [ w - 0.45, 0, d ], fine );
	if ( fine ) rail( s, [ w - 0.02, 0, - d ], [ w - 0.02, 0, d ], false );
	s.only( 0 );
	// (A walk across, the pipe that takes the scum.)
	s.block( - w, w, 0, 0.08, - 0.45, 0.45, STEEL, { sides: 'tbnf' } ); for ( const z of [ - 0.45, 0.45 ] ) rail( s, [ - w, 0.05, z ], [ w - 0.5, 0.05, z ], false );
	s.bar( [ - w + 0.16, - 0.3, d - 1.6 ], [ w - 0.5, - 0.3, d - 1.6 ], 0.3, 0.3, DARK );
	s.only( 1 );
	// (The air's main along the walk, and a pipe down from it every so often; what it stirs up.)
	s.bar( [ w - 0.75, 0.3, - d ], [ w - 0.75, 0.3, d ], 0.26, 0.26, 0xc9cfcf );
	for ( const z of fine ? [ - 5, - 2.5, 0, 2.5, 5 ] : [ - 4, 0, 4 ] ) { s.bar( [ w - 0.75, 0.3, z ], [ w - 1.15, 0.3, z ], 0.12, 0.12, 0xc9cfcf ); s.bar( [ w - 1.15, 0.36, z ], [ w - 1.15, - 0.7, z ], 0.12, 0.12, 0xc9cfcf ); }
	if ( fine ) for ( let k = 0; k < 9; k ++ ) {

		const x = - w + 0.9 + ( k * 0.618 % 1 ) * ( LANE - 2.6 ), z = - d + 0.9 + ( k + 0.5 ) / 9 * ( BAY - 1.8 ), r = 0.5 + ( k * 0.37 % 1 ) * 0.9;
		s.face( Array.from( { length: 7 }, ( _, i ) => { const t = i / 7 * Math.PI * 2, q = r * ( 0.75 + 0.4 * ( ( i * 0.73 + k * 0.31 ) % 1 ) ); return [ x + Math.sin( t ) * q * 0.7, - DOWN + 0.02, z + Math.cos( t ) * q * 1.3 ]; } ), FOAM, 0.8 );

	}
	s.only();

}

const kits = new Map();
const kitOf = ( key, make ) => { if ( ! kits.has( key ) ) { const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); s.own = true; make( s, fine ); return s; } ); kits.set( key, { near: near.geometry(), far: far.geometry(), triangles: near.triangles } ); } return kits.get( key ); };
const roundKit = size => kitOf( `round${ size }`, ( s, fine ) => round( s, size, fine ) ), cellKit = () => kitOf( 'cell', cell );
/** One of each, to look at. */
export const settlerShapes = () => ( { small: roundKit( 6 ), round: roundKit( 20 ), cell: cellKit() } );

let water = null;
const waterMaterial = () => water ??= new MeshStandardMaterial( { vertexColors: true, roughness: 0.16, metalness: 0, envMapIntensity: 1.1, side: 2 } );

/** @param plan planSettlers()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, solid, count, update( camera ) }, or null */
export function* settlerParts( { round: rounds, long } ) {

	if ( ! rounds.length && ! long.length ) return null;
	const group = new Group(), cells = [], solid = new Solid(), bySize = new Map(), spots = [], colours = [], c = new Color();
	group.name = 'sewage works';
	const wet = ( corners, hex ) => { c.set( hex ); for ( let i = 1; i + 1 < corners.length; i ++ ) for ( const k of [ 0, i + 1, i ] ) { spots.push( - corners[ k ][ 0 ], corners[ k ][ 2 ], corners[ k ][ 1 ] ); colours.push( c.r, c.g, c.b ); } };
	for ( const { at: [ e, n ], r, rim, turn } of rounds ) {

		const size = SIZES.reduce( ( a, b ) => Math.abs( b - r ) < Math.abs( a - r ) ? b : a ), k = r / size;
		if ( ! bySize.has( size ) ) bySize.set( size, new FrontCopies( roundKit( size ).near, { plain: roundKit( size ).far, near: 110 } ) );
		bySize.get( size ).add( e, rim, n, turn, 0, k, 1, k, 0xffffff );
		wet( Array.from( { length: 32 }, ( _, i ) => { const t = i / 16 * Math.PI; return [ e + Math.sin( t ) * ( r - 0.2 ), n + Math.cos( t ) * ( r - 0.2 ), rim - DOWN ]; } ), 0x4a5140 );
		for ( let i = 0; i < 16; i ++ ) { const t = i / 8 * Math.PI, x = Math.sin( t ), y = Math.cos( t ); solid.box( e + x * ( r - 0.1 ), n + y * ( r - 0.1 ), rim - 5, rim, { x: y, y: - x }, r * 0.2, 0.2, 0xffffff ); }
		solid.box( e, n, rim - 5, rim - DOWN - 0.3, { x: 1, y: 0 }, r * 0.72, r * 0.72, 0xffffff );
		// (Its bridge is over a car's bonnet: the post on the rim and the stair's foot are what stop it.)
		solid.box( e + Math.sin( turn ) * ( r + 1.3 ), n + Math.cos( turn ) * ( r + 1.3 ), rim - 3, rim + 0.5, { x: Math.sin( turn ), y: Math.cos( turn ) }, 1, 0.55, 0xffffff );
		yield;

	}
	const lanes = long.length ? new FrontCopies( cellKit().near, { plain: cellKit().far, near: 90 } ) : null;
	for ( const { at: [ e, n ], heading, halfL, halfS, rim, stirred, cells: bays } of long ) {

		const dir = { x: Math.sin( heading ), y: Math.cos( heading ) }, spot = ( l, s, y ) => [ e + dir.x * l - dir.y * s, n + dir.y * l + dir.x * s, y ];
		for ( const { at: [ x, y ], wide, deep } of bays ) lanes.add( x, rim, y, heading, 0, wide / LANE, 1, deep / BAY, 0xffffff, stirred ? 1 : 0 );
		const l = halfL - 0.1, s = halfS - 0.1;
		wet( [ spot( - l, - s, rim - DOWN ), spot( l, - s, rim - DOWN ), spot( l, s, rim - DOWN ), spot( - l, s, rim - DOWN ) ], stirred ? 0x7a6a4c : 0x4a5140 );
		for ( const k of [ - 1, 1 ] ) { solid.box( ...spot( k * ( halfL - 0.15 ), 0 ).slice( 0, 2 ), rim - 5, rim, dir, 0.16, halfS, 0xffffff ); solid.box( ...spot( 0, k * ( halfS - 0.15 ) ).slice( 0, 2 ), rim - 5, rim, dir, halfL, 0.16, 0xffffff ); }
		solid.box( e, n, rim - 5, rim - DOWN - 0.3, dir, halfL, halfS, 0xffffff );
		yield;

	}
	for ( const copies of [ ...bySize.values(), ...lanes ? [ lanes ] : [] ] ) yield* copies.building( group, cells, 'near', TOUCH ? 450 : 900 );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, clear: true } );
	const sheet = new BufferGeometry();
	sheet.setAttribute( 'position', new BufferAttribute( new Float32Array( spots ), 3 ) ); sheet.setAttribute( 'color', new BufferAttribute( new Float32Array( colours ), 3 ) );
	sheet.setAttribute( 'normal', new BufferAttribute( new Float32Array( spots.length ).map( ( _, i ) => i % 3 === 1 ? 1 : 0 ), 3 ) );
	const mesh = new Mesh( sheet, waterMaterial() );
	mesh.name = 'sewage works water'; mesh.receiveShadow = true; Object.assign( mesh.userData, { square: true, flat: true, clear: true } );
	group.add( mesh );
	const hard = new Group(), walls = solid.mesh( new MeshBasicMaterial(), 'sewage works' );
	hard.name = 'sewage works'; walls.visible = false; hard.add( walls );
	return { group, solid: hard, count: { round: rounds.length, long: long.length }, update( camera ) { showCells( cells, camera ); } };

}
