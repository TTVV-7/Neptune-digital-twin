// Hot-air balloons, paragliders and kites, drawn in code and moved about: aloft-plan.js says which and where.
import { DoubleSide, Group, Mesh, MeshLambertMaterial } from 'three';
import { balloonAt } from './aloft-plan.js';
import { Shape } from './front-kit.js';

const TAU = Math.PI * 2, LINE = 0x3a3a38, WICKER = 0x8a6237, WICKER_DARK = 0x5f4226;
// A balloon's cloths: its main one, its second and its third.
const CLOTHS = [ [ 0xc8352b, 0xf0c33c, 0x24447a ], [ 0x2d62a8, 0xf2f0e8, 0xe08a2a ], [ 0xe9b42d, 0xc23a2e, 0x2a7a55 ], [ 0x2f8a5c, 0xf1dc6a, 0xd8512e ], [ 0x6d3f92, 0xef8fb0, 0xf3e6c8 ], [ 0xe2702a, 0x2b2f4a, 0xf4e9cf ], [ 0x2aa3a8, 0xf4efe2, 0xb8313a ], [ 0xb52a50, 0xf0a63a, 0x3a2a5a ] ];
const WINGS = [ [ 0xd8432f, 0xf3efe4 ], [ 0x2f6fbe, 0xf2c53a ], [ 0xf08a24, 0x2c2f3a ], [ 0x3aa35c, 0xf1efe6 ] ];

// Out from its middle (share of its widest) at each height up its cloth (m over its mouth).
const SIDE = [ [ 0, 0.13 ], [ 1.6, 0.24 ], [ 3.6, 0.4 ], [ 6, 0.6 ], [ 8.6, 0.79 ], [ 11.2, 0.93 ], [ 13.6, 0.995 ], [ 15.6, 0.99 ], [ 17.6, 0.9 ], [ 19.4, 0.72 ], [ 20.7, 0.48 ], [ 21.3, 0.24 ], [ 21.5, 0 ] ], WIDEST = 9.2, GORES = 24, MOUTH = 5.2;

function person( s, x, y, z, hex, tall = 1.7 ) {

	s.block( x - 0.2, x + 0.2, y + 0.75, y + tall - 0.3, z - 0.13, z + 0.13, hex );
	s.block( x - 0.1, x + 0.1, y + tall - 0.28, y + tall, z - 0.1, z + 0.1, 0xb98a6a, { top: 0x3a2a20 } );

}

/** A balloon, its basket's floor at 0. @param look 0 striped, 1 banded, 2 a zigzag round it, 3 a star's points */
export function balloonShape( look, hex ) {

	const s = new Shape(), [ main, second, third ] = CLOTHS[ hex ];
	const spot = ( k, g ) => { const [ up, r ] = SIDE[ k ], a = g / GORES * TAU; return [ Math.sin( a ) * r * WIDEST, MOUTH + up, Math.cos( a ) * r * WIDEST ]; };
	const shade = ( k, g ) => {

		if ( k === 0 ) return third;
		if ( look === 0 ) return [ main, main, second, third ][ ( g >> 1 ) % 4 ];
		if ( look === 1 ) return k < 3 || k > 9 ? main : k === 5 || k === 7 ? third : k === 6 ? second : main;
		if ( look === 2 ) { const d = Math.abs( g % 6 - 2.5 ) - 0.5; return k - 4 - d < 0 ? main : k - 4 - d < 1.6 ? second : k - 4 - d < 3.2 ? third : main; }
		return g % 4 < 2 === ( k > 6 ) ? ( k > 9 || k < 3 ? third : second ) : main;

	};
	for ( let k = 0; k + 1 < SIDE.length; k ++ ) for ( let g = 0; g < GORES; g ++ ) {

		const corners = k + 2 === SIDE.length ? [ spot( k, g ), spot( k, g + 1 ), spot( k + 1, g ) ] : [ spot( k, g ), spot( k, g + 1 ), spot( k + 1, g + 1 ), spot( k + 1, g ) ];
		s.face( corners, shade( k, g ) );

	}
	// Lit as the round thing it is, not by its flats; each strip swells a little between its seams.
	const slope = SIDE.map( ( _, k ) => { const [ u0, r0 ] = SIDE[ Math.max( 0, k - 1 ) ], [ u1, r1 ] = SIDE[ Math.min( SIDE.length - 1, k + 1 ) ]; return Math.atan2( ( r0 - r1 ) * WIDEST, u1 - u0 ); } );
	for ( let i = 0; i < s.position.length; i += 9 ) {

		const mid = Math.atan2( s.position[ i ] + s.position[ i + 3 ] + s.position[ i + 6 ], s.position[ i + 2 ] + s.position[ i + 5 ] + s.position[ i + 8 ] );
		for ( let j = i; j < i + 9; j += 3 ) {

			const up = s.position[ j + 1 ] - MOUTH, k = SIDE.findIndex( ( [ u ] ) => Math.abs( u - up ) < 0.01 ), own = Math.atan2( s.position[ j ], s.position[ j + 2 ] ), swell = k === SIDE.length - 1 ? 0 : Math.atan2( Math.sin( own - mid ), Math.cos( own - mid ) ) * 0.9, a = ( k === SIDE.length - 1 ? mid : own ) + swell, lean = k === SIDE.length - 1 ? 1.45 : slope[ k ];
			s.normal[ j ] = Math.sin( a ) * Math.cos( lean ); s.normal[ j + 1 ] = Math.sin( lean ); s.normal[ j + 2 ] = Math.cos( a ) * Math.cos( lean );

		}

	}
	// Its basket, the frame of its burner and the lines up to the cloth.
	s.block( - 0.8, 0.8, 0, 1.1, - 0.6, 0.6, WICKER, { sides: 'lrnfb', foot: WICKER_DARK } );
	for ( const [ x0, x1, z0, z1 ] of [ [ - 0.88, 0.88, 0.54, 0.68 ], [ - 0.88, 0.88, - 0.68, - 0.54 ], [ - 0.88, - 0.74, - 0.54, 0.54 ], [ 0.74, 0.88, - 0.54, 0.54 ] ] ) s.block( x0, x1, 1.06, 1.18, z0, z1, 0x3c2618, { sides: 'lrnftb' } );
	for ( const x of [ - 0.76, 0.76 ] ) for ( const z of [ - 0.56, 0.56 ] ) { s.bar( [ x, 1.1, z ], [ x * 0.6, 2.5, z * 0.6 ], 0.05, 0.05, LINE ); s.bar( [ x * 0.6, 2.5, z * 0.6 ], [ x * 1.4, MOUTH + 0.1, z * 1.9 ], 0.035, 0.035, LINE ); }
	s.block( - 0.46, 0.46, 2.46, 2.54, - 0.34, 0.34, 0x8d9094, { sides: 'lrnftb' } );
	for ( const x of [ - 0.2, 0.2 ] ) s.block( x - 0.12, x + 0.12, 2.5, 2.95, - 0.12, 0.12, 0xb4b8bb );
	person( s, - 0.4, 0.05, 0.15, 0x2d4a78 ); person( s, 0.35, 0.05, - 0.2, 0xb33a34, 1.62 ); person( s, 0.1, 0.05, 0.3, 0xd9d2c0, 1.55 );
	return s;

}

/** A paraglider, its pilot's seat at 0, flying the way +z. */
export function gliderShape( k ) {

	const s = new Shape(), [ main, second ] = WINGS[ k % WINGS.length ], CELLS = 20, HALF = 5.6, UP = 6.9;
	const edge = ( i, z, lift ) => { const a = ( i / CELLS * 2 - 1 ), bend = a * 1.02; return [ Math.sin( bend ) * HALF / Math.sin( 1.02 ), UP - ( 1 - Math.cos( bend ) ) * 4.2 + lift, z * Math.sqrt( 1 - ( a * 0.93 ) ** 2 ) ]; };
	for ( let i = 0; i < CELLS; i ++ ) {

		const hex = i === 0 || i === CELLS - 1 || i % 10 === 4 || i % 10 === 5 ? second : main;
		for ( const [ z0, l0, z1, l1 ] of [ [ 1.35, 0, 0.95, 0.3 ], [ 0.95, 0.3, 0.1, 0.32 ], [ 0.1, 0.32, - 1.35, 0 ] ] ) s.face( [ edge( i, z0, l0 ), edge( i + 1, z0, l0 ), edge( i + 1, z1, l1 ), edge( i, z1, l1 ) ], hex );
		s.face( [ edge( i, - 1.35, 0 ), edge( i + 1, - 1.35, 0 ), edge( i + 1, 1.35, 0 ), edge( i, 1.35, 0 ) ], [ second, main ] );

	}
	for ( const i of [ 1, 4, 7, 9, 11, 13, 16, 19 ] ) for ( const z of [ 0.9, - 0.9 ] ) s.bar( [ i < 10 ? - 0.22 : 0.22, 0.5, 0 ], edge( i, z, 0 ), 0.018, 0.018, LINE );
	// Lying back in the harness, the feet out in front.
	s.block( - 0.24, 0.24, - 0.35, 0.12, - 0.5, 0.25, 0x24262b, { sides: 'lrnftb' } );
	s.block( - 0.2, 0.2, - 0.05, 0.5, - 0.3, 0, main, { sides: 'lrnft' } );
	s.block( - 0.13, 0.13, 0.5, 0.78, - 0.24, 0.02, 0xf2f2ee, { sides: 'lrnftb' } );
	s.block( - 0.18, 0.18, - 0.22, - 0.02, 0.25, 1.1, 0x33405a, { sides: 'lrnftb' } );
	return s;

}

/** A kite, its bridle at 0, its face to +z and down. @param kind 0 a delta, 1 a diamond, 2 a long-tailed dragon */
export function kiteShape( kind ) {

	const s = new Shape(), tail = ( n, x, y, wide, step, hexes ) => { for ( let i = 0; i < n; i ++ ) { const a = [ x + Math.sin( i * 0.9 ) * 0.16, y - i * step, - i * 0.07 ], b = [ x + Math.sin( i * 0.9 + 0.9 ) * 0.16, y - ( i + 1 ) * step, - i * 0.07 - 0.07 ], w = wide * ( 1 - i / n * 0.7 ) / 2; s.face( [ [ a[ 0 ] - w, a[ 1 ], a[ 2 ] ], [ b[ 0 ] - w, b[ 1 ], b[ 2 ] ], [ b[ 0 ] + w, b[ 1 ], b[ 2 ] ], [ a[ 0 ] + w, a[ 1 ], a[ 2 ] ] ], hexes[ i % hexes.length ] ); } };
	if ( kind === 0 ) {

		for ( const k of [ - 1, 1 ] ) { s.face( [ [ 0, 0.9, 0 ], [ k * 0.75, 0, - 0.1 ], [ 0, - 0.55, 0 ] ], 0xd23a2c ); s.face( [ [ k * 0.75, 0, - 0.1 ], [ k * 1.6, - 0.62, - 0.28 ], [ 0, - 0.55, 0 ] ], 0xf1c434 ); s.face( [ [ 0, 0.5, 0 ], [ 0, - 0.4, 0 ], [ 0, - 0.1, 0.35 ] ], 0x2c5fae ); tail( 9, k * 0.5, - 0.56, 0.1, 0.34, [ 0xd23a2c, 0xf1c434 ] ); }

	} else if ( kind === 1 ) {

		s.face( [ [ 0, 1, 0 ], [ - 0.75, 0.25, - 0.1 ], [ 0, 0.25, 0 ] ], 0x2f74c4 ).face( [ [ 0, 1, 0 ], [ 0, 0.25, 0 ], [ 0.75, 0.25, - 0.1 ] ], 0xf0ede2 ).face( [ [ - 0.75, 0.25, - 0.1 ], [ 0, - 1.1, 0 ], [ 0, 0.25, 0 ] ], 0xf0ede2 ).face( [ [ 0, 0.25, 0 ], [ 0, - 1.1, 0 ], [ 0.75, 0.25, - 0.1 ] ], 0x2f74c4 );
		tail( 14, 0, - 1.1, 0.16, 0.32, [ 0xe2572e, 0xf0ede2, 0x2f74c4 ] );

	} else {

		const P = 12; for ( let i = 0; i < P; i ++ ) { const a = i / P * TAU, b = ( i + 1 ) / P * TAU; s.face( [ [ 0, 0, 0.12 ], [ Math.cos( a ) * 0.7, Math.sin( a ) * 0.7, 0 ], [ Math.cos( b ) * 0.7, Math.sin( b ) * 0.7, 0 ] ], i % 2 ? 0x3aa35c : 0xf4b62c ); }
		tail( 26, 0, - 0.66, 0.62, 0.4, [ 0x3aa35c, 0x3aa35c, 0xf4b62c, 0xe2572e, 0xe2572e, 0xf4b62c ] );

	}
	return s;

}
// A kite's line, a metre of it up from 0: it's stretched to its kite.
const lineShape = () => new Shape().bar( [ 0, 0, 0 ], [ 0, 1, 0 ], 0.022, 0.022, 0xe8e6de ).bar( [ 0, 0, 0 ], [ 0, 1, 0 ], 0.022, 0.022, 0xe8e6de );
// Whoever's flying it, looking up it (+z).
const flyerShape = () => { const s = new Shape(); person( s, 0, 0, 0, 0x3a6ea5 ); s.block( - 0.19, - 0.02, 0, 0.8, - 0.1, 0.1, 0x2c3340 ).block( 0.02, 0.19, 0, 0.8, - 0.1, 0.1, 0x2c3340 ); for ( const k of [ - 1, 1 ] ) s.bar( [ k * 0.22, 1.35, 0 ], [ k * 0.05, 1.4, 0.45 ], 0.09, 0.09, 0xb98a6a ); return s; };

let cloth = null;
const material = () => cloth ??= new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.02 } );

/**
 * @param plan planAloft()'s · at( e, n ) the ground's height
 * @returns { group, count, update( dt, camera, { calm } ) } (`calm` whether it's a day for it: nothing's up at night, in rain, snow or a storm), or null
 */
export function buildAloft( { balloons, gliders, kites }, at ) {

	if ( ! balloons.length && ! gliders.length && ! kites.length ) return null;
	const group = new Group(), made = new Map(), all = [], mesh = ( key, make, shadow = false ) => { if ( ! made.has( key ) ) made.set( key, make().geometry() ); const one = new Mesh( made.get( key ), material() ); one.castShadow = shadow; one.visible = false; group.add( one ); return one; };
	group.name = 'aloft';
	// The wind's the same all day, for the balloons and the kites.
	const from = ( ( balloons[ 0 ] ?? kites[ 0 ] ?? gliders[ 0 ] ).seed ) * TAU, wind = [ Math.sin( from ) * 2.1, Math.cos( from ) * 2.1 ];
	for ( const one of balloons ) {

		const body = mesh( `balloon ${ one.look } ${ one.hex }`, () => balloonShape( one.look, one.hex ) );
		body.rotation.y = one.seed * TAU;
		let under = null;
		all.push( { far: 6000, bodies: [ body ], move( t, dt ) {

			const [ e, n, there ] = balloonAt( one, wind, t ), high = at( e, n );
			// (Up and over a hill a little at a time.)
			under = under === null ? high : under + ( Math.max( high, under - 40 ) - under ) * Math.min( 1, dt * 0.25 );
			body.position.set( - e, Math.max( under, high - 40 ) + one.up + Math.sin( t * 0.05 + one.seed * 9 ) * 6, n );
			body.rotation.y += dt * 0.02;
			body.scale.setScalar( Math.max( 0.01, there ) );

		} } );

	}
	gliders.forEach( ( one, i ) => {

		const body = mesh( `glider ${ i % 4 }`, () => gliderShape( i ) ), way = one.seed > 0.5 ? 1 : - 1;
		body.rotation.order = 'YXZ';
		all.push( { far: 3000, bodies: [ body ], move( t ) {

			const a = way * t * 9 / one.r + one.seed * TAU, e = one.at[ 0 ] + Math.sin( a ) * one.r + Math.sin( t * 0.013 + i ) * 90, n = one.at[ 1 ] + Math.cos( a ) * one.r + Math.cos( t * 0.011 + i ) * 90;
			body.position.set( - e, Math.max( one.up + Math.sin( t * 0.04 + i * 2 ) * 18, at( e, n ) + 20 ), n );
			// (The way it's going, in the scene, whose x is west; and leaned into its turn.)
			body.rotation.set( 0, Math.atan2( - Math.cos( a ) * way, - Math.sin( a ) * way ), 0.42 * way );

		} } );

	} );
	for ( const one of kites ) {

		const body = mesh( `kite ${ one.kind }`, () => kiteShape( one.kind ) ), line = mesh( 'line', lineShape ), flyer = mesh( 'flyer', flyerShape, true ), [ e, n ] = one.at, foot = at( e, n ), hand = foot + 1.4;
		flyer.position.set( - e, foot, n );
		all.push( { far: 700, bodies: [ body, line, flyer ], move( t ) {

			const swing = Math.sin( t * 0.5 + one.seed * 20 ) * 0.22 + Math.sin( t * 0.17 + one.seed * 7 ) * 0.2, lift = 0.85 + Math.sin( t * 0.33 + one.seed * 11 ) * 0.12, a = from + swing, out = Math.cos( lift ) * one.long, up = Math.sin( lift ) * one.long, x = - Math.sin( a ) * out, z = Math.cos( a ) * out;
			body.position.set( - e + x, hand + up, n + z );
			flyer.rotation.y = Math.atan2( x, z );
			// (Its face to whoever has it, and leaning as it swings.)
			body.rotation.set( 0.5, Math.atan2( - x, - z ), Math.cos( t * 0.5 + one.seed * 20 ) * 0.35, 'YXZ' );
			line.position.set( - e + Math.sin( flyer.rotation.y ) * 0.45, hand, n + Math.cos( flyer.rotation.y ) * 0.45 );
			line.scale.set( 1, one.long, 1 );
			line.rotation.set( Math.PI / 2 - lift, flyer.rotation.y, 0, 'YXZ' );

		} } );

	}
	let t = 0;
	return { group, all, count: { balloons: balloons.length, gliders: gliders.length, kites: kites.length }, update( dt, camera, { calm = true } = {} ) {

		t += Math.min( dt, 0.1 );
		if ( group.visible !== calm ) group.visible = calm;
		if ( ! calm ) return;
		for ( const { far, bodies, move } of all ) { move( t, dt ); const near = Math.hypot( bodies[ 0 ].position.x - camera.x, bodies[ 0 ].position.z - camera.z ) < far; for ( const one of bodies ) one.visible = near; }

	} };

}
/** All of them, to look at. */
export const aloftShapes = () => Object.fromEntries( [ [ 'glider', gliderShape( 0 ) ], ...[ 0, 1, 2 ].map( k => [ `kite${ k }`, kiteShape( k ) ] ), ...[ 0, 1, 2, 3 ].map( k => [ `b${ k }`, balloonShape( k, k ) ] ) ].map( ( [ name, s ] ) => { const near = s.geometry(); return [ name, { near, far: near } ]; } ) );
