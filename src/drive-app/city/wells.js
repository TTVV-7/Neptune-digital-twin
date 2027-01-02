import { Group, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, frontMaterial, showCells } from './front-kit.js';
import { JACK } from './wells-plan.js';

// Oil wells (wells-plan.js says where): the pumping jack, nodding as it turns, over its wellhead; and the tanks its oil runs to, in a low
// wall, with the stair and the walkway over them. The nodding is done in the shader, so a field of them costs no more than one.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const STEEL = 0x9aa0a0, DARK = 0x3a3e3f, RUST = 0x7d5a42, CONCRETE = 0xb0ada3, WHITE = 0xffffff;
// What they're painted, and their weights with them: black and yellow, green, blue, sand, grey and orange.
const PAINTS = [ 0x35393a, 0x3f6b4a, 0x3a6489, 0xb79a68, 0x8f9696, 0xb8552c ], WEIGHTS = [ 0xe0a92a, 0xd9d9d2, 0xc8402c ];
// Where the beam rocks, how far it reaches to its head and its tail, where the crank turns and how far out its pin is (m).
export const PIVOT = 5.3, HEAD = 3.3, TAIL = 2.9, CRANK = [ 1.95, - 2.9 ], PIN = 0.95;
// What a point does: stands still, rocks with the beam, goes round with the crank, hangs between the two (pitman), or goes up and down with the rod.
const STILL = 0, BEAM = 1, TURNS = 2, LINK = 3, ROD = 4, STRAP = 5;

const box = ( s, x, y, z, w, h, l, hex, sides = 'lrtfn' ) => s.block( x - w / 2, x + w / 2, y, y + h, z - l / 2, z + l / 2, hex, { sides } );

// A jack looks down +z, its wellhead at z = HEAD. Each part's its own shape with what it does written on every point.
function jack( fine, weight ) {

	const s = new Shape(), moves = [];
	const does = ( kind, along = 0 ) => { while ( moves.length < s.position.length / 3 * 2 ) moves.push( kind, along ); };
	s.own = true;
	box( s, 0, - 0.5, - 1.1, 2.3, 0.75, 7.4, CONCRETE );
	s.own = false;
	for ( const x of [ - 0.75, 0.75 ] ) box( s, x, 0.25, - 1.1, 0.24, 0.34, 7.2, WHITE, 'lrtfn' );
	// The post: two legs forward and one back, with rungs up it, and the saddle the beam rocks in.
	for ( const x of [ - 1, 1 ] ) {

		s.bar( [ x * 0.85, 0.5, 1.25 ], [ x * 0.24, PIVOT - 0.35, 0.08 ], 0.22, 0.22, WHITE );
		s.bar( [ x * 0.85, 0.5, - 1.3 ], [ x * 0.24, PIVOT - 0.35, - 0.08 ], 0.18, 0.18, WHITE );
		if ( fine ) s.bar( [ x * 0.68, 1.85, 0.93 ], [ x * 0.68, 1.85, - 0.97 ], 0.1, 0.1, WHITE );

	}
	for ( const y of fine ? [ 1.1, 1.7, 2.3, 2.9, 3.5, 4.1 ] : [ 1.7, 3.3 ] ) { const w = 0.85 - 0.61 * ( y - 0.5 ) / 4.45, z = 1.25 - 1.17 * ( y - 0.5 ) / 4.45; s.bar( [ - w, y, z ], [ w, y, z ], 0.07, 0.07, WHITE ); }
	box( s, 0, PIVOT - 0.42, 0, 0.75, 0.2, 0.6, WHITE );
	// The gearbox on its stand, the motor and the belt's guard behind.
	box( s, 0, 0.5, CRANK[ 1 ], 1.15, 0.8, 1.5, WHITE );
	box( s, 0, 1.3, CRANK[ 1 ], 0.95, 1.2, 1.35, WHITE );
	box( s, 0.1, 0.55, - 4.35, 0.75, 0.7, 0.85, WHITE );
	s.own = true;
	box( s, - 0.62, 0.7, - 3.75, 0.16, 1.55, 2.2, STEEL );
	if ( fine ) { box( s, 1.25, 0, - 4.6, 0.5, 1.5, 0.25, STEEL ); box( s, 1.25, - 0.4, - 4.6, 0.1, 0.5, 0.1, DARK ); }
	// The wellhead: a fat valve on a flange, its pipe off to one side.
	s.turned( 0, HEAD, [ [ 0.42, - 0.3 ], [ 0.42, 0.12 ], [ 0.2, 0.14 ], [ 0.2, 0.62 ], [ 0.3, 0.64 ], [ 0.3, 0.8 ], [ 0.13, 0.82 ], [ 0.13, 1.35 ], [ 0.17, 1.37 ], [ 0.17, 1.55 ], [ 0, 1.56 ] ], RUST, { sides: fine ? 8 : 5 } );
	s.bar( [ 0, 0.98, HEAD ], [ 1.25, 0.98, HEAD ], 0.14, 0.14, RUST ); s.bar( [ 1.25, 1.05, HEAD ], [ 1.25, - 0.4, HEAD ], 0.14, 0.14, RUST );
	if ( fine ) s.turned( 0.72, HEAD, [ [ 0.16, 1.12 ], [ 0.16, 1.17 ], [ 0, 1.18 ] ], 0xb0332a, { sides: 8 } );
	does( STILL );

	// The beam, and the horse's head on its end, whose face is an arc round the pivot so the rod goes straight down.
	s.own = false;
	s.block( - 0.17, 0.17, PIVOT - 0.18, PIVOT + 0.34, - TAIL - 0.25, HEAD - 0.55, WHITE, { sides: 'lrtbfn' } );
	for ( const y of [ PIVOT - 0.2, PIVOT + 0.34 ] ) s.block( - 0.24, 0.24, y, y + 0.06, - TAIL - 0.25, HEAD - 0.55, WHITE, { sides: 'lrtb' } );
	const arc = Array.from( { length: fine ? 7 : 4 }, ( _, i, n = fine ? 6 : 3 ) => { const t = - 0.42 + 0.66 * i / n; return [ PIVOT + 0.1 + Math.sin( t ) * HEAD, Math.cos( t ) * HEAD ]; } ), back = ( [ y ] ) => HEAD - 0.62 - Math.max( 0, y - PIVOT - 0.35 ) * 0.1 + Math.max( 0, PIVOT - 0.2 - y ) * 0.32;
	for ( let i = 0; i + 1 < arc.length; i ++ ) {

		const [ a, b ] = [ arc[ i ], arc[ i + 1 ] ];
		for ( const x of [ - 0.22, 0.22 ] ) s.face( [ [ x, a[ 0 ], back( a ) ], [ x, a[ 0 ], a[ 1 ] ], [ x, b[ 0 ], b[ 1 ] ], [ x, b[ 0 ], back( b ) ] ], WHITE );
		s.face( [ [ - 0.22, a[ 0 ], a[ 1 ] ], [ 0.22, a[ 0 ], a[ 1 ] ], [ 0.22, b[ 0 ], b[ 1 ] ], [ - 0.22, b[ 0 ], b[ 1 ] ] ], WHITE );
		s.face( [ [ - 0.22, a[ 0 ], back( a ) ], [ 0.22, a[ 0 ], back( a ) ], [ 0.22, b[ 0 ], back( b ) ], [ - 0.22, b[ 0 ], back( b ) ] ], WHITE );

	}
	for ( const p of [ arc[ 0 ], arc.at( - 1 ) ] ) s.face( [ [ - 0.22, p[ 0 ], back( p ) ], [ 0.22, p[ 0 ], back( p ) ], [ 0.22, p[ 0 ], p[ 1 ] ], [ - 0.22, p[ 0 ], p[ 1 ] ] ], WHITE );
	s.bar( [ - 0.95, PIVOT - 0.25, - TAIL ], [ 0.95, PIVOT - 0.25, - TAIL ], 0.22, 0.22, WHITE );
	does( BEAM );

	// The cranks each side with their weights, drawn with the pin straight back.
	const [ cy, cz ] = CRANK;
	for ( const x of [ - 0.66, 0.66 ] ) {

		s.own = false;
		s.block( x - 0.07, x + 0.07, cy - 0.26, cy + 0.26, cz - PIN - 0.3, cz + 1.75, WHITE, { sides: 'lrtbfn' } );
		s.own = true;
		for ( const side of [ - 1, 1 ] ) s.face( Array.from( { length: fine ? 9 : 5 }, ( _, i, n = fine ? 8 : 4 ) => { const t = Math.PI * i / n; return [ x + side * 0.17, cy + Math.cos( t ) * 0.95, cz + 0.7 + Math.sin( t ) * 1.15 ]; } ), weight );
		for ( let i = 0, n = fine ? 8 : 4; i < n; i ++ ) { const at = k => { const t = Math.PI * k / n; return [ cy + Math.cos( t ) * 0.95, cz + 0.7 + Math.sin( t ) * 1.15 ]; }, [ a, b ] = [ at( i ), at( i + 1 ) ]; s.face( [ [ x - 0.17, ...a ], [ x + 0.17, ...a ], [ x + 0.17, ...b ], [ x - 0.17, ...b ] ], weight ); }
		s.face( [ [ x - 0.17, cy - 0.95, cz + 0.7 ], [ x + 0.17, cy - 0.95, cz + 0.7 ], [ x + 0.17, cy + 0.95, cz + 0.7 ], [ x - 0.17, cy + 0.95, cz + 0.7 ] ], weight );

	}
	does( TURNS );

	// The arms from the crank's pin up to the beam's tail (each point says how far up it is; its height here is only what's over its end).
	s.own = false;
	for ( const x of [ - 0.86, 0.86 ] ) {

		const from = s.position.length;
		s.bar( [ x, 0, 0 ], [ x, 1, 0 ], 0.11, 0.16, WHITE );
		for ( let i = from; i < s.position.length; i += 3 ) { moves.push( LINK, s.position[ i + 1 ] ); s.position[ i + 1 ] = 0; }

	}
	// The bridle off the head, the bar it holds, and the bright rod that goes down the well.
	s.own = true;
	for ( const x of [ - 0.14, 0.14 ] ) { const from = s.position.length; s.bar( [ x, 2.45, HEAD + 0.03 ], [ x, PIVOT, HEAD + 0.03 ], 0.03, 0.03, DARK ); for ( let i = from; i < s.position.length; i += 3 ) moves.push( s.position[ i + 1 ] > 3 ? STILL : STRAP, 0 ); }
	box( s, 0, 2.36, HEAD, 0.45, 0.14, 0.14, DARK, 'lrtbfn' ); s.bar( [ 0, 0.4, HEAD ], [ 0, 2.4, HEAD ], 0.06, 0.06, 0xd9dcdc );
	does( ROD );
	const g = s.geometry();
	g.setAttribute( 'moves', new ( g.attributes.position.constructor )( new Float32Array( moves ), 2 ) );
	g.userData.triangles = s.triangles;
	return g;

}

// Three tanks in a low wall, the walkway over them and the stair up to it, and the heater beside them.
function tanks( fine ) {

	const s = new Shape(), sides = fine ? 16 : 9;
	s.own = true;
	for ( const [ x0, x1, z0, z1 ] of [ [ - 8.5, 8.5, - 4.1, - 3.9 ], [ - 8.5, 8.5, 3.9, 4.1 ], [ - 8.5, - 8.3, - 3.9, 3.9 ], [ 8.3, 8.5, - 3.9, 3.9 ] ] ) s.block( x0, x1, - 0.8, 0.7, z0, z1, 0xa9aca6, { sides: 'lrtfn' } );
	s.own = false;
	for ( const x of [ - 5.4, - 1.3, 2.8 ] ) s.turned( x, - 0.6, [ [ 1.85, - 0.5 ], [ 1.85, 4.8 ], [ 0.35, 5.25 ], [ 0.35, 5.45 ], [ 0, 5.46 ] ], WHITE, { sides } );
	s.turned( 6.6, - 0.6, [ [ 0.75, - 0.5 ], [ 0.75, 5.6 ], [ 0.4, 6.1 ], [ 0, 6.2 ] ], WHITE, { sides: Math.ceil( sides * 0.7 ) } );
	s.own = true;
	s.turned( 7.15, 0.5, [ [ 0.12, 0 ], [ 0.12, 7.4 ], [ 0.2, 7.5 ], [ 0, 7.7 ] ], STEEL, { sides: 5 } );
	s.block( - 7, 4.6, 4.5, 4.58, 1.3, 2.2, STEEL, { sides: 'lrtbfn' } );
	for ( const y of fine ? [ 5.05, 5.6 ] : [ 5.6 ] ) s.bar( [ - 7, y, 2.18 ], [ 4.6, y, 2.18 ], 0.06, 0.06, 0xd8b53a );
	for ( let x = - 7; x < 4.7; x += fine ? 1.93 : 5.8 ) s.angle( [ x, 4.55, 2.18 ], [ x, 5.6, 2.18 ], 0.06, 0.06, 0xd8b53a );
	for ( const x of [ - 6.9, - 1.3, 4.5 ] ) s.bar( [ x, - 0.5, 2.1 ], [ x, 4.5, 2.1 ], 0.12, 0.12, STEEL );
	for ( const z of [ 1.35, 2.15 ] ) { s.bar( [ 4.6, 4.5, z ], [ 7.9, 0.5, z ], 0.07, 0.25, STEEL ); if ( fine ) s.bar( [ 4.6, 5.55, z ], [ 7.9, 1.55, z ], 0.05, 0.05, 0xd8b53a ); }
	if ( fine ) for ( let i = 0; i < 13; i ++ ) { const t = ( i + 0.5 ) / 13, x = 4.6 + 3.3 * t, y = 4.5 - 4 * t; s.face( [ [ x - 0.14, y, 1.35 ], [ x + 0.14, y, 1.35 ], [ x + 0.14, y, 2.15 ], [ x - 0.14, y, 2.15 ] ], STEEL ); }
	s.bar( [ - 7.4, 0.35, - 2.7 ], [ 6.6, 0.35, - 2.7 ], 0.14, 0.14, RUST );
	const g = s.geometry();
	g.userData.triangles = s.triangles;
	return g;

}

const made = new Map(), once = ( key, make ) => made.get( key ) ?? made.set( key, make() ).get( key );
const jackOf = k => ( { near: once( `jack${ k }`, () => jack( ! TOUCH, WEIGHTS[ k ] ) ), far: once( `jack${ k }far`, () => jack( false, WEIGHTS[ k ] ) ) } ), tanksOf = () => ( { near: once( 'tanks', () => tanks( ! TOUCH ) ), far: once( 'tanksfar', () => tanks( false ) ) } );
/** One of each, to look at. */
export const wellShapes = () => ( { jack: jackOf( 0 ), other: jackOf( 1 ), tanks: tanksOf() } );

// The street fronts' own material, with the jack's parts moved first: the crank turns, its pin draws the beam's tail down, its head lifts the rod.
const clock = { value: 0 };
let nods = null;
const MOVES = /* glsl */`
attribute vec2 moves;
uniform float wellClock;
mat2 wellTurn( float a ) { return mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ); }
// ( How far round its crank is, and how far its beam's nodded, head up. )
vec2 wellAt() {
	#ifdef USE_INSTANCING
	float from = instanceMatrix[ 3 ].x * 0.37 + instanceMatrix[ 3 ].z * 0.53;
	#else
	float from = 0.0;
	#endif
	float a = from + wellClock * ( 0.72 + 0.22 * fract( from * 7.3 ) );
	return vec2( a, asin( ${ PIN.toFixed( 3 ) } * sin( a ) / ${ TAIL.toFixed( 3 ) } ) );
}`;
export function noddingMaterial() {

	if ( nods ) return nods;
	const base = frontMaterial();
	nods = new MeshLambertMaterial( { vertexColors: true, side: 2 } );
	nods.onBeforeCompile = shader => {

		base.onBeforeCompile( shader );
		shader.uniforms.wellClock = clock;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>\n${ MOVES }` )
			.replace( '#include <beginnormal_vertex>', `#include <beginnormal_vertex>
{ vec2 well = wellAt(); if ( moves.x == ${ BEAM }.0 ) objectNormal.yz = wellTurn( - well.y ) * objectNormal.yz; else if ( moves.x == ${ TURNS }.0 ) objectNormal.yz = wellTurn( - well.x ) * objectNormal.yz; }` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
{
	vec2 well = wellAt(), pivot = vec2( ${ PIVOT.toFixed( 3 ) }, 0.0 ), crank = vec2( ${ CRANK.map( v => v.toFixed( 3 ) ).join( ', ' ) } );
	if ( moves.x == ${ BEAM }.0 ) transformed.yz = pivot + wellTurn( - well.y ) * ( transformed.yz - pivot );
	else if ( moves.x == ${ TURNS }.0 ) transformed.yz = crank + wellTurn( - well.x ) * ( transformed.yz - crank );
	else if ( moves.x == ${ LINK }.0 ) transformed.yz += mix( crank + wellTurn( - well.x ) * vec2( 0.0, - ${ PIN.toFixed( 3 ) } ), pivot + wellTurn( - well.y ) * vec2( - 0.25, - ${ TAIL.toFixed( 3 ) } ), moves.y );
	else if ( moves.x >= ${ ROD }.0 ) transformed.y += ${ HEAD.toFixed( 3 ) } * well.y;
}` );

	};
	nods.customProgramCacheKey = () => 'street-fronts-wells';
	return nods;

}

/** @param list planWells()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, solid, count, update( camera ) }, or null */
export function* wellParts( list, at ) {

	if ( ! list?.length ) return null;
	const group = new Group(), cells = [], solid = new Solid(), count = { jacks: 0, tanks: 0 };
	group.name = 'oil wells';
	const jacks = WEIGHTS.map( ( _, k ) => new FrontCopies( jackOf( k ).near, { plain: jackOf( k ).far, near: 90, paint: noddingMaterial() } ) ), store = new FrontCopies( tanksOf().near, { plain: tanksOf().far, near: 110 } );
	for ( const [ x, y, turn, what, pick ] of list ) {

		const e = x / 10, n = y / 10, heading = turn / 100, dir = { x: Math.sin( heading ), y: Math.cos( heading ) }, spot = ( l, s ) => [ e + dir.x * l + dir.y * s, n + dir.y * l - dir.x * s ];
		const jacked = what === JACK, feet = ( jacked ? [ [ 3, 0 ], [ - 4, 1 ], [ - 4, - 1 ], [ 0, 0 ] ] : [ [ 4, 8 ], [ 4, - 8 ], [ - 4, 8 ], [ - 4, - 8 ] ] ).map( q => at( ...spot( ...q ) ) ), high = Math.max( ...feet );
		// (Neither stands on a hillside.)
		if ( high - Math.min( ...feet ) > ( jacked ? 1.3 : 1.6 ) ) continue;
		if ( jacked ) {

			const size = 0.8 + 0.45 * ( pick % 10 ) / 9, k = pick % 3;
			jacks[ k ].add( e, high, n, heading, 0, size, size, size, PAINTS[ Math.floor( pick / 10 ) % PAINTS.length ] );
			solid.box( ...spot( - 1.2 * size, 0 ), high - 1, high + 2.4 * size, dir, 3.6 * size, 1 * size, 0xffffff );
			solid.box( ...spot( HEAD * size, 0 ), high - 1, high + 1.5 * size, dir, 0.3, 0.3, 0xffffff );
			count.jacks ++;

		} else {

			store.add( e, high, n, heading, 0, 1, 1, 1, [ 0xd9dad2, 0x8d9a86, 0xbfae8c, 0x5d6668 ][ pick % 4 ] );
			solid.box( e, n, high - 1, high + 5, dir, 4.1, 8.5, 0xffffff );
			count.tanks ++;

		}
		yield;

	}
	if ( ! count.jacks && ! count.tanks ) return null;
	for ( const copies of [ ...jacks, store ] ) yield* copies.building( group, cells, 'near', TOUCH ? 700 : 1400 );
	for ( const mesh of group.children ) { Object.assign( mesh.userData, { square: true, clear: true } ); if ( mesh.material === nods ) mesh.onBeforeRender = () => { clock.value = performance.now() / 1000 % 36000; }; }
	const hard = new Group(), walls = solid.mesh( new MeshBasicMaterial(), 'oil wells' );
	hard.name = 'oil wells'; walls.visible = false; hard.add( walls );
	return { group, solid: hard, count, update( camera ) { showCells( cells, camera ); } };

}
