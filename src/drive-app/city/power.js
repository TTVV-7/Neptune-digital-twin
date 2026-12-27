import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Group, LineBasicMaterial, LineSegments, MeshLambertMaterial, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { box, drum, part } from './rooftops.js';

// The standard wind turbine, pylon and solar panels, put wherever the world map has them (power-plan.js). One small model of each, instanced by
// square and stretched to size; the turbines' blades turn in their shader, and the wires are lines, hanging as wires do from pylon to pylon.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 600, WHITE = 0xf1f3f3, STEEL = 0x8b9498, DARK = 0x3a4046;
const FAR = { turbine: 6000, pylon: 2200, wires: 1300, panels: 700 };

function strut( a, b, t, hex ) {

	const from = new Vector3( ...a ), to = new Vector3( ...b ), long = from.distanceTo( to ), g = new BoxGeometry( t, t, long );
	g.lookAt( to.clone().sub( from ) );
	const mid = from.add( to ).multiplyScalar( 0.5 );
	return part( g, hex, mid.x, mid.y, mid.z );

}

// --- the models ----------------------------------------------------------------------
// A turbine's tower and the housing on it, for a hub 80 m up: its blades look down +z.
const HUB = 80, ROTOR = 82;
function towerShape() {

	const wall = part( new CylinderGeometry( 1.15, 2.05, HUB - 0.6, 16, 1, true ), WHITE, 0, ( HUB - 2.6 ) / 2, 0 );
	return mergeGeometries( [ wall, drum( 3.4, 0.5, 0xb5b2a8, 0, - 0.3, 0, 16 ), box( 0.9, 2.1, 0.3, 0x59636a, 0, 0.3, 1.95 ) ] );

}

// (The housing's own copy, since it doesn't stretch with a taller tower.)
function housingShape() {

	const shell = part( new CylinderGeometry( 1.75, 1.5, 9.5, 12 ).rotateX( Math.PI / 2 ).scale( 1, 1.05, 1 ), WHITE, 0, 0, - 1.6 );
	return mergeGeometries( [ shell, part( new CylinderGeometry( 1.35, 1.35, 1.6, 12 ), WHITE, 0, - 1.8, 0 ), box( 0.06, 1.1, 0.06, DARK, 0.5, 1.5, - 5 ), box( 0.06, 0.9, 0.06, DARK, - 0.5, 1.5, - 5 ), box( 1.5, 0.6, 1.4, 0xd9dcdc, 0, 1.55, - 3.4 ) ] );

}

// Three blades on their boss: each a thin wing, broad near its root and twisted, tapering to the tip.
function rotorShape() {

	const blade = [], r = ROTOR / 2, at = [ [ 1.1, 0.95, 0.95, 0 ], [ 3.2, 1, 0.85, 0.25 ], [ 8, 1.75, 0.5, 0.3 ], [ 16, 1.4, 0.32, 0.18 ], [ 28, 0.95, 0.2, 0.08 ], [ 37, 0.62, 0.12, 0.03 ], [ r, 0.18, 0.05, 0 ] ];
	// (Each spot out along it: how far, how broad, how thick, and how far it's turned.)
	const ring = ( [ y, wide, thick, twist ] ) => [ [ - 0.36, 0 ], [ 0, 0.5 ], [ 0.64, 0 ], [ 0, - 0.5 ] ].map( ( [ u, v ] ) => { const x = u * wide, z = v * thick; return [ x * Math.cos( twist ) - z * Math.sin( twist ), y, x * Math.sin( twist ) + z * Math.cos( twist ) ]; } );
	for ( let i = 0; i + 1 < at.length; i ++ ) { const a = ring( at[ i ] ), b = ring( at[ i + 1 ] ); for ( let k = 0; k < 4; k ++ ) { const l = ( k + 1 ) % 4; blade.push( ...a[ k ], ...b[ k ], ...b[ l ], ...a[ k ], ...b[ l ], ...a[ l ] ); } }
	const one = () => { const g = new BufferGeometry(); g.setAttribute( 'position', new BufferAttribute( new Float32Array( blade ), 3 ) ); g.setAttribute( 'uv', new BufferAttribute( new Float32Array( blade.length / 3 * 2 ), 2 ) ); g.computeVertexNormals(); g.setIndex( Array.from( { length: blade.length / 3 }, ( _, i ) => i ) ); return g; };
	return mergeGeometries( [ 0, 1, 2 ].map( k => part( one().rotateZ( k * Math.PI * 2 / 3 ), WHITE, 0, 0, 0 ) ).concat( [
		part( new CylinderGeometry( 1.25, 1.45, 1.8, 12 ).rotateX( Math.PI / 2 ), WHITE, 0, 0, 0 ), part( new SphereGeometry( 1.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2 ).rotateX( Math.PI / 2 ), WHITE, 0, 0, 0.9 ),
	] ) );

}

// A pylon 40 m high: four legs leaning in to a waist, a straight head, three arms a side with the insulators its wires hang from. Its line runs along z.
const PYLON = 40, ARMS = [ [ 25.5, 7.2 ], [ 30.5, 9.2 ], [ 35.5, 6.4 ] ], DROP = 2.6;
function pylonShape() {

	const out = [], waist = 24, wide = y => y < waist ? 3.6 - 2.6 * y / waist : 1 - 0.75 * Math.max( 0, y - 35.5 ) / 4.5;
	const corner = ( s, y ) => { const w = wide( y ), [ x, z ] = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ][ s & 3 ]; return [ x * w, y, z * w ]; };
	const levels = [ - 0.6, 7, 13, 17.6, 21, 24, 27.5, 31.5, 35.5, 40 ];
	for ( let k = 0; k + 1 < levels.length; k ++ ) for ( let s = 0; s < 4; s ++ ) {

		const [ y0, y1 ] = [ levels[ k ], levels[ k + 1 ] ];
		out.push( strut( corner( s, y0 ), corner( s, y1 ), k < 5 ? 0.24 : 0.17, STEEL ), strut( corner( s, y0 ), corner( s + 1, y1 ), 0.1, STEEL ) );
		if ( k < 8 ) out.push( strut( corner( s + 1, y0 ), corner( s, y1 ), 0.1, STEEL ) );
		if ( k === 4 || k === 7 ) out.push( strut( corner( s, y1 ), corner( s + 1, y1 ), 0.12, STEEL ) );

	}

	for ( const [ y, reach ] of ARMS ) for ( const side of [ - 1, 1 ] ) {

		const tip = [ side * reach, y, 0 ];
		for ( const z of [ - 1, 1 ] ) out.push( strut( [ side * wide( y ), y, z * wide( y ) ], tip, 0.13, STEEL ), strut( [ side * wide( y + 2.2 ), y + 2.2, z * wide( y + 2.2 ) ], tip, 0.1, STEEL ) );
		const mid = side * ( reach + wide( y ) ) / 2;
		out.push( strut( [ mid, y, 0.5 ], [ mid, y, - 0.5 ], 0.08, STEEL ), strut( [ mid, y, 0 ], [ mid, y + 1.05, 0 ], 0.08, STEEL ), drum( 0.11, DROP, 0x5a4238, side * reach, y - DROP, 0, 6 ) );

	}

	return mergeGeometries( out );

}

// A table of solar panels, facing +z: tilted glass with its frames' pale lines, on two posts.
function panelShape() {

	const tilt = 0.44, slab = ( w, l, t, hex, x, along, up ) => part( new BoxGeometry( w, t, l ).translate( x, up, along ).rotateX( tilt ), hex, 0, 1.5, 0 );
	return mergeGeometries( [ slab( 10, 3.9, 0.07, 0x24344f, 0, 0, 0 ), ...[ - 5, - 4, - 3, - 2, - 1, 0, 1, 2, 3, 4, 5 ].map( x => slab( 0.05, 3.92, 0.02, 0x8e9aa4, x, 0, 0.045 ) ), ...[ - 1.95, 0, 1.95 ].map( z => slab( 10.05, 0.05, 0.02, 0x8e9aa4, 0, z, 0.045 ) ), ...[ - 3.4, 3.4 ].map( x => box( 0.13, 1.9, 0.13, STEEL, x, - 0.4, 0 ) ) ] );

}

const kit = new Map(), modelOf = ( name, make ) => { if ( ! kit.has( name ) ) kit.set( name, make() ); return kit.get( name ); };
const clock = { value: 0 };
let spinning = null, wire = null;

// The blades' own paint: turned about their hub by the clock, each from where it happens to be. (A big one turns slower: by its size.)
function spinningMaterial() {

	if ( spinning ) return spinning;
	spinning = new MeshLambertMaterial( { vertexColors: true } );
	spinning.onBeforeCompile = shader => {

		shader.uniforms.bladeClock = clock;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
uniform float bladeClock;
mat2 bladeTurn() {
	#ifdef USE_INSTANCING
	float size = length( instanceMatrix[ 1 ].xyz ), from = instanceMatrix[ 3 ].x * 0.37 + instanceMatrix[ 3 ].z * 0.11;
	#else
	float size = 1.0, from = 0.0;
	#endif
	float a = from - bladeClock * 1.35 / max( size, 0.2 );
	return mat2( cos( a ), sin( a ), - sin( a ), cos( a ) );
}` )
			.replace( '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.xy = bladeTurn() * objectNormal.xy;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xy = bladeTurn() * transformed.xy;' );

	};

	spinning.customProgramCacheKey = () => 'blades';
	return spinning;

}

/** Where a pylon's six wires and the one along its top are held: [ east, up, north ], from its own foot. */
export function holds( height, turn ) {

	const k = height / PYLON, spot = ( w, y ) => [ - w * Math.cos( turn ) * k, y * k, w * Math.sin( turn ) * k ];
	return [ ...ARMS.flatMap( ( [ y, reach ] ) => [ spot( - reach, y - DROP ), spot( reach, y - DROP ) ] ), spot( 0, PYLON ) ];

}

/**
 * @param power a place's own: { turbines: [ [ e, n (dm), hub, rotor (m), pick ] ], pylons: [ [ e, n (dm), height (m), turn (rad × 100) ] ], spans: [ [ ...pylon, ...pylon ] ], panels: [ e, n (dm), e, n ... ], facing (rad × 100) }
 * @param at the ground's height at (east, north)
 * @return { group, count, update( camera ) }
 */
export function buildPower( power, at ) {

	const group = new Group(), cells = [], reach = TOUCH ? 0.6 : 1, ground = ( e, n ) => Math.max( 0, at( e, n ) );
	group.name = 'power';
	const lay = ( name, make, material, list, shadow, far ) => { if ( ! list.length ) return; const copies = new Copies( modelOf( name, make ), material, CELL ); for ( const one of list ) copies.add( ...one ); copies.build( group, cells, shadow && ! TOUCH, far * reach ); };
	const { turbines = [], pylons = [], spans = [], panels = [], facing = 0 } = power;
	// (They all look into the same wind, near enough.)
	const stand = turbines.map( ( [ e, n, hub, rotor, pick ] ) => { const turn = 4.1 + ( pick % 9 - 4 ) * 0.02, size = rotor / ROTOR; return { e: e / 10, n: n / 10, y: ground( e / 10, n / 10 ), hub, turn, size }; } );
	lay( 'turbine', towerShape, paintedMaterial(), stand.map( t => [ t.e, t.y, t.n, t.turn, 0, Math.max( 0.35, t.size ), t.hub / HUB, Math.max( 0.35, t.size ), 0xffffff ] ), true, FAR.turbine );
	lay( 'housing', housingShape, paintedMaterial(), stand.map( t => [ t.e, t.y + t.hub, t.n, t.turn, 0, t.size, t.size, t.size, 0xffffff ] ), true, FAR.turbine );
	lay( 'rotor', rotorShape, spinningMaterial(), stand.map( t => [ t.e + Math.sin( t.turn ) * 4 * t.size, t.y + t.hub, t.n + Math.cos( t.turn ) * 4 * t.size, t.turn, 0, t.size, t.size, t.size, 0xffffff ] ), false, FAR.turbine );
	for ( const child of group.children ) if ( child.material === spinning ) child.onBeforeRender = () => { clock.value = performance.now() / 1000 % 36000; };
	lay( 'pylon', pylonShape, paintedMaterial(), pylons.map( ( [ e, n, high, turn ] ) => [ e / 10, ground( e / 10, n / 10 ), n / 10, turn / 100, 0, high / PYLON, high / PYLON, high / PYLON, 0xffffff ] ), true, FAR.pylon );
	const rows = [];
	for ( let i = 0; i + 1 < panels.length; i += 2 ) rows.push( [ panels[ i ] / 10, ground( panels[ i ] / 10, panels[ i + 1 ] / 10 ), panels[ i + 1 ] / 10, facing / 100, 0, 1, 1, 1, 0xffffff ] );
	lay( 'panels', panelShape, paintedMaterial(), rows, true, FAR.panels );

	// The wires, by square: each sags by what's between its pylons, and the one along the top less.
	const strung = new Map(), STEPS = TOUCH ? 6 : 10;
	for ( const [ ae, an, ah, aturn, be, bn, bh, bturn ] of spans ) {

		const a = [ ae / 10, an / 10 ], b = [ be / 10, bn / 10 ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), ay = ground( ...a ), by = ground( ...b );
		// (A pylon turned the other way about has its left for its right.)
		const flip = Math.cos( ( aturn - bturn ) / 100 ) < 0, from = holds( ah, aturn / 100 ), to = holds( bh, bturn / 100 + ( flip ? Math.PI : 0 ) );
		const key = `${ Math.floor( ( a[ 0 ] + b[ 0 ] ) / 2 / CELL ) },${ Math.floor( ( a[ 1 ] + b[ 1 ] ) / 2 / CELL ) }`, list = strung.get( key ) ?? strung.set( key, [] ).get( key );
		from.forEach( ( p, i ) => {

			const q = to[ i ], sag = Math.min( long * ( i === 6 ? 0.02 : 0.032 ), ah * 0.3 );
			let last = null;
			for ( let s = 0; s <= STEPS; s ++ ) {

				const t = s / STEPS, spot = [ - ( a[ 0 ] + p[ 0 ] + ( b[ 0 ] + q[ 0 ] - a[ 0 ] - p[ 0 ] ) * t ), ay + p[ 1 ] + ( by + q[ 1 ] - ay - p[ 1 ] ) * t - sag * 4 * t * ( 1 - t ), a[ 1 ] + p[ 2 ] + ( b[ 1 ] + q[ 2 ] - a[ 1 ] - p[ 2 ] ) * t ];
				if ( last ) list.push( ...last, ...spot );
				last = spot;

			}

		} );

	}

	for ( const [ key, list ] of strung ) {

		const shape = new BufferGeometry(), [ cx, cy ] = key.split( ',' ).map( Number );
		shape.setAttribute( 'position', new BufferAttribute( new Float32Array( list ), 3 ) );
		const mesh = new LineSegments( shape, wire ??= new LineBasicMaterial( { color: 0x30363a, transparent: true, opacity: 0.6, depthWrite: false } ) );
		mesh.name = 'pylon wires';
		mesh.visible = false;
		group.add( mesh );
		cells.push( { mesh, range: FAR.wires * reach, half: CELL * 0.8, x: - ( cx + 0.5 ) * CELL, z: ( cy + 0.5 ) * CELL } );

	}

	return { group, count: { turbines: turbines.length, pylons: pylons.length, spans: spans.length, panels: rows.length }, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
