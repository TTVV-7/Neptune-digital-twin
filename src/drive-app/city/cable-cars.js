// Cable cars, gondolas and chairlifts drawn (cableways.js says where): towers of steel, their cables, and the cabins on the
// move. The towers are solid.
import { BufferGeometry, Euler, Group, InstancedMesh, Matrix4, Quaternion, Sphere, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Parts, hangers, steelPaint } from './bridge-parts.js';
import { LIFTS, hang } from './cableways.js';
import { runs } from './turning.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const STEEL = 0x3d3c44, PALE = 0xa9adb0, GLASS = 0x26323a, SILVER = 0xc9cccd, SEAT = 0x33363a;
const PAINT = [ 0xb3202a, 0x1f5f9f, 0xe0a41c, 0x2f7f4f, 0xd8dcdc, 0xd9632a ];
const REST = 14;		// how long a cable car waits at each end (s)

export function buildCableways( list ) {

	const group = new Group(), parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 400 ), ropes = [];
	group.name = 'cableways';
	list.forEach( ( lift, which ) => {

		const { wide, sag } = LIFTS[ lift.kind ], { stops } = lift, last = stops.length - 1;
		const way = i => { const p = stops[ Math.max( 0, i - 1 ) ], q = stops[ Math.min( last, i + 1 ) ], l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1; return [ ( q[ 0 ] - p[ 0 ] ) / l, ( q[ 1 ] - p[ 1 ] ) / l ]; };
		for ( let i = 0; i <= last; i ++ ) {

			// (A tower's own measures: along the line, up from the ground, to its left.)
			const [ e, n, ground, top ] = stops[ i ], [ c, s ] = way( i ), here = parts.within( ( [ d, y, a ] ) => [ e + d * c - a * s, ground + y, n + d * s + a * c ] );
			if ( i && i < last ) ( lift.kind === 'cable_car' ? lattice : post )( here, top - ground, wide );
			else if ( lift.kind !== 'cable_car' ) landing( here, top - ground, wide, i ? - 1 : 1, lift.paint ?? PAINT[ ( which + lift.name.length ) % PAINT.length ] );

		}

		const line = path( stops, sag, way );
		for ( const side of [ - 1, 1 ] ) for ( const off of lift.kind === 'cable_car' ? [ - 0.42, 0.42 ] : [ 0 ] ) for ( let k = 1; k < line.length; k ++ )
			ropes.push( [ line[ k - 1 ], line[ k ] ].map( p => new Vector3( - ( p.e - p.s * ( side * wide / 2 + off ) ), p.y, p.n + p.c * ( side * wide / 2 + off ) ) ) );
		group.add( cabins( lift, line, which ) );

	} );
	group.add( ...parts.meshes( steelPaint(), 'cableway' ) );
	if ( ropes.length ) { const mesh = hangers( ropes, { colour: 0x24262a, thick: 0.06, name: 'cableway-ropes' } ); mesh.raycast = () => {}; group.add( mesh ); }
	return group;

}

// Its cable, in steps: { d: how far along, e, n, y, c, s: which way it goes there }.
function path( stops, sag, way ) {

	const out = [];
	let gone = 0;
	for ( let i = 1; i < stops.length; i ++ ) {

		const p = stops[ i - 1 ], q = stops[ i ], far = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), n = Math.max( 3, Math.min( 30, Math.round( far / 14 ) ) ), a = way( i - 1 ), b = way( i );
		for ( let k = i > 1 ? 1 : 0; k <= n; k ++ ) {

			const t = k / n, c = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, s = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, l = Math.hypot( c, s ) || 1;
			out.push( { d: gone + far * t, e: p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, n: p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t, y: hang( p, q, t, sag ), c: c / l, s: s / l } );

		}

		gone += far;

	}

	return out;

}

// A cable car's tower: four legs of latticed steel, and a head across them that the cables run over.
function lattice( p, high, wide ) {

	const foot = 2.4 + high * 0.036, neck = 1.7, under = high - 3.2, half = y => foot + ( neck - foot ) * Math.min( 1, y / under );
	const corner = ( k, y ) => [ ( k === 0 || k === 3 ? 1 : - 1 ) * half( y ), y, ( k < 2 ? 1 : - 1 ) * half( y ) ];
	for ( let k = 0; k < 4; k ++ ) { p.beam( corner( k, - 3 ), corner( k, under ), 0.62, 0.62, STEEL ); const [ d, , a ] = corner( k, 0 ); p.box( d - 1.1, d + 1.1, - 3, 0.7, a - 1.1, a + 1.1, 0x9b978e, { under: false } ); }
	for ( let y = 0.6; y < under - 1.5; ) {

		const to = Math.min( under, y + half( y ) * 1.75 );
		for ( let k = 0; k < 4; k ++ ) {

			const m = ( k + 1 ) % 4;
			p.beam( corner( k, y ), corner( m, to ), 0.24, 0.24, STEEL );
			p.beam( corner( m, y ), corner( k, to ), 0.24, 0.24, STEEL );
			p.beam( corner( k, to ), corner( m, to ), 0.26, 0.26, STEEL );

		}

		y = to;

	}

	// The head: two girders across, braced, a walkway with its rail, and a long curved shoe each side for the cables.
	const out = wide / 2 + 2.6;
	for ( const d of [ - 1.7, 1.7 ] ) {

		p.box( d - 0.22, d + 0.22, high - 1.1, high - 0.4, - out, out, STEEL );
		p.box( d - 0.2, d + 0.2, high + 1.5, high + 1.9, - out + 1.2, out - 1.2, STEEL );
		for ( let k = 0; k < 8; k ++ ) { const a = - out + 1.2 + ( out - 1.2 ) * k / 4, b = a + ( out - 1.2 ) / 4; p.beam( [ d, high - 0.5, k % 2 ? b : a ], [ d, high + 1.6, k % 2 ? a : b ], 0.2, 0.2, STEEL ); }
		for ( const a of [ - 0.5, 0.5 ] ) p.beam( [ d, high - 3.2, a * 3.2 ], [ d, high + 1.6, a * 3.2 ], 0.34, 0.34, STEEL );
		p.box( d - 0.05, d + 0.05, high + 0.6, high + 0.7, - out, out, PALE );

	}

	p.box( - 1.9, 1.9, high - 0.4, high - 0.32, - out, out, 0x55555c );
	for ( const side of [ - 1, 1 ] ) for ( const off of [ - 0.42, 0.42 ] ) {

		const a = side * wide / 2 + off;
		for ( let k = - 4; k < 4; k ++ ) { const y = v => high - 0.12 - ( v / 4 ) ** 2 * 1.1; p.beam( [ k * 0.85, y( k ), a ], [ ( k + 1 ) * 0.85, y( k + 1 ), a ], 0.24, 0.2, PALE ); }

	}

	for ( const side of [ - 1, 1 ] ) p.beam( [ 0, high - 1, side * out * 0.8 ], [ 0, high - 4.4, side * neck ], 0.3, 0.3, STEEL );

}

// A gondola's or a chairlift's: one round post, an arm, and a row of wheels under each cable.
function post( p, high, wide ) {

	const r = 0.28 + high * 0.016;
	p.box( - r - 0.5, r + 0.5, - 2, 0.35, - r - 0.5, r + 0.5, 0x9b978e, { under: false } );
	for ( let k = 0; k < 8; k ++ ) {

		const a = k * Math.PI / 4, b = a + Math.PI / 4, m = a + Math.PI / 8, w = r * 0.62;
		p.quad( [ Math.cos( a ) * r, - 1, Math.sin( a ) * r ], [ Math.cos( b ) * r, - 1, Math.sin( b ) * r ], [ Math.cos( b ) * w, high + 0.5, Math.sin( b ) * w ], [ Math.cos( a ) * w, high + 0.5, Math.sin( a ) * w ], [ Math.cos( m ), 0, Math.sin( m ) ], 0x8d9396 );

	}

	p.beam( [ 0, high + 0.45, - wide / 2 - 0.3 ], [ 0, high + 0.45, wide / 2 + 0.3 ], 0.34, 0.42, 0x8d9396 );
	for ( const side of [ - 1, 1 ] ) { p.box( - 1.7, 1.7, high - 0.28, high - 0.06, side * wide / 2 - 0.12, side * wide / 2 + 0.12, SEAT ); p.box( - 0.1, 0.1, high - 0.1, high + 0.4, side * wide / 2 - 0.1, side * wide / 2 + 0.1, 0x8d9396 ); }

}

// Where it starts or ends: a deck, the big wheel the cable goes round, and a roof over them.
function landing( p, high, wide, face, paint ) {

	const w = wide / 2 + 1.6, back = - face * 5.5, front = face * 3.5, [ d0, d1 ] = [ Math.min( back, front ), Math.max( back, front ) ];
	p.box( d0, d1, - 2.5, high - 3.4 > 0.3 ? 0.3 : 0.12, - w, w, 0x9b978e, { under: false } );
	for ( const a of [ - w + 0.3, w - 0.3 ] ) for ( const d of [ d0 + 0.6, d1 - 0.9 ] ) p.box( d - 0.16, d + 0.16, 0, high + 0.6, a - 0.16, a + 0.16, 0x8d9396 );
	p.box( d0 - 0.4, d1 + 0.4, high + 0.5, high + 1.5, - w - 0.3, w + 0.3, paint );
	p.box( d0 - 0.4, d1 + 0.4, high + 1.5, high + 1.62, - w - 0.3, w + 0.3, 0xd9dcdc, { under: false } );
	const mid = - face * 0.6;
	for ( let k = 0; k < 16; k ++ ) { const a = k * Math.PI / 8, b = a + Math.PI / 8, r = wide / 2; p.beam( [ mid + Math.cos( a ) * r, high - 0.06, Math.sin( a ) * r ], [ mid + Math.cos( b ) * r, high - 0.06, Math.sin( b ) * r ], 0.2, 0.24, SEAT ); }
	p.beam( [ mid - wide / 2, high - 0.06, 0 ], [ mid + wide / 2, high - 0.06, 0 ], 0.16, 0.16, SEAT );

}

const kept = {};

// One of what hangs from it, its cable at the top (y 0): along x, up, across.
function hung( kind, paint ) {

	return kept[ `${ kind } ${ paint }` ] ??= ( () => {

		const p = new Parts( ( [ x, y, z ] ) => new Vector3( - x, y, z ) );
		( { cable_car: bigCabin, gondola: smallCabin, chair_lift: chair } )[ kind ]( p, paint );
		const made = p.meshes( null, '' ).map( mesh => mesh.geometry );
		return made.length > 1 ? mergeGeometries( made ) : made[ 0 ] ?? new BufferGeometry();

	} )();

}

function bigCabin( p, paint ) {

	// The carriage on the cables, and two arms down to the roof.
	for ( const z of [ - 0.42, 0.42 ] ) p.box( - 1.9, 1.9, - 0.05, 0.28, z - 0.09, z + 0.09, SEAT );
	p.box( - 0.9, 0.9, - 0.5, 0.12, - 0.36, 0.36, 0x8d9396 );
	for ( const x of [ - 1.7, 1.7 ] ) for ( const z of [ - 1.1, 1.1 ] ) p.beam( [ x * 0.42, - 0.3, z * 0.3 ], [ x, - 4.3, z ], 0.17, 0.2, PALE );
	const x0 = - 2.75, x1 = 2.75, roof = - 4.3, sill = - 5.75, floor = - 6.6, w = 1.75;
	p.box( x0 + 0.2, x1 - 0.2, roof, roof + 0.14, - w + 0.25, w - 0.25, 0xa3a7a9 );
	// Its long sides: silver, a band of glass, leaning in to the roof and in again to the floor; its ends painted.
	const long = ( y0, z0, y1, z1, hex, from = x0, to = x1 ) => { for ( const s of [ - 1, 1 ] ) p.quad( [ from, y0, s * z0 ], [ to, y0, s * z0 ], [ to, y1, s * z1 ], [ from, y1, s * z1 ], [ 0, 0.1, s ], hex ); };
	long( floor, w - 0.45, sill, w, SILVER );
	long( sill, w, roof - 0.14, w - 0.24, GLASS );
	long( roof - 0.14, w - 0.24, roof, w - 0.3, SILVER );
	for ( const x of [ - 0.95, 0.95 ] ) for ( const s of [ - 1, 1 ] ) p.beam( [ x, sill, s * ( w + 0.02 ) ], [ x, roof - 0.1, s * ( w - 0.22 ) ], 0.1, 0.1, SILVER );
	for ( const s of [ - 1, 1 ] ) {

		const x = s > 0 ? x1 : x0, end = ( y0, z0, y1, z1, hex, out = 0 ) => p.quad( [ x + s * out, y0, - z0 ], [ x + s * out, y0, z0 ], [ x + s * out, y1, z1 ], [ x + s * out, y1, - z1 ], [ s, 0, 0 ], hex );
		end( floor, w - 0.45, sill, w, paint );
		end( sill, w, roof, w - 0.3, paint );
		end( sill + 0.08, w - 0.22, roof - 0.18, w - 0.42, GLASS, 0.03 );
		for ( const z of [ - 0.5, 0.5 ] ) p.beam( [ x + s * 0.05, sill, z ], [ x + s * 0.05, roof - 0.1, z ], 0.08, 0.08, paint );
		for ( const z of [ - 1, 1 ] ) { p.beam( [ x - s * 0.1, sill, z * w ], [ x - s * 0.1, roof, z * ( w - 0.28 ) ], 0.22, 0.12, paint ); p.beam( [ x - s * 0.1, floor, z * ( w - 0.45 ) ], [ x - s * 0.1, sill, z * w ], 0.22, 0.12, paint ); }

	}

	p.quad( [ x0, floor, - w + 0.45 ], [ x1, floor, - w + 0.45 ], [ x1, floor, w - 0.45 ], [ x0, floor, w - 0.45 ], [ 0, - 1, 0 ], paint );

}

function smallCabin( p, paint ) {

	p.box( - 0.5, 0.5, - 0.12, 0.12, - 0.1, 0.1, SEAT );
	p.beam( [ 0, 0, 0 ], [ 0, - 1.9, 0 ], 0.12, 0.12, PALE );
	const roof = - 1.9, sill = - 2.95, floor = - 3.85, r = [ 0.72, 1.02, 0.86 ];
	const ring = ( y0, r0, y1, r1, hex ) => { for ( const [ i, j, k, l ] of [ [ 1, - 1, 1, 1 ], [ - 1, - 1, - 1, 1 ], [ - 1, 1, 1, 1 ], [ - 1, - 1, 1, - 1 ] ] ) p.quad( [ i * r0, y0, j * r0 ], [ k * r0, y0, l * r0 ], [ k * r1, y1, l * r1 ], [ i * r1, y1, j * r1 ], [ ( i + k ) / 2, 0.1, ( j + l ) / 2 ], hex ); };
	p.box( - r[ 0 ], r[ 0 ], roof, roof + 0.1, - r[ 0 ], r[ 0 ], paint );
	ring( sill, r[ 1 ], roof, r[ 0 ], GLASS );
	ring( floor, r[ 2 ], sill, r[ 1 ], paint );
	for ( const x of [ - 1, 1 ] ) for ( const z of [ - 1, 1 ] ) p.beam( [ x * r[ 1 ], sill, z * r[ 1 ] ], [ x * r[ 0 ], roof, z * r[ 0 ] ], 0.1, 0.1, paint );
	p.quad( [ - r[ 2 ], floor, - r[ 2 ] ], [ r[ 2 ], floor, - r[ 2 ] ], [ r[ 2 ], floor, r[ 2 ] ], [ - r[ 2 ], floor, r[ 2 ] ], [ 0, - 1, 0 ], SEAT );

}

function chair( p ) {

	p.box( - 0.25, 0.25, - 0.08, 0.1, - 0.08, 0.08, SEAT );
	p.beam( [ 0, 0, 0 ], [ - 0.1, - 1.5, 0 ], 0.07, 0.07, PALE );
	p.beam( [ - 0.1, - 1.5, - 1.1 ], [ - 0.1, - 1.5, 1.1 ], 0.07, 0.07, PALE );
	for ( const z of [ - 1.1, 1.1 ] ) { p.beam( [ - 0.1, - 1.5, z ], [ - 0.3, - 2.9, z ], 0.06, 0.06, PALE ); p.beam( [ - 0.3, - 2.9, z ], [ 0.35, - 2.95, z ], 0.06, 0.06, PALE ); }
	p.box( - 0.3, 0.3, - 2.98, - 2.88, - 1.1, 1.1, SEAT );
	p.box( - 0.36, - 0.28, - 2.9, - 2.3, - 1.1, 1.1, SEAT );

}

// Its cabins on the move: two of a cable car's, one up as the other's down, or a gondola's round and round.
function cabins( lift, line, which ) {

	const { wide, speed, every } = LIFTS[ lift.kind ], all = line.at( - 1 ).d, shuttle = ! every;
	const n = shuttle ? 2 : Math.max( 4, Math.min( TOUCH ? 40 : 120, Math.round( 2 * all / every ) ) );
	const mesh = new InstancedMesh( hung( lift.kind, lift.paint ?? PAINT[ ( which + lift.name.length ) % PAINT.length ] ), steelPaint(), n );
	mesh.name = `cableway-${ lift.kind }`;
	mesh.castShadow = ! TOUCH;
	mesh.receiveShadow = true;
	mesh.raycast = () => {};
	const middle = line[ line.length >> 1 ], centre = new Vector3( - middle.e, middle.y, middle.n );
	mesh.boundingSphere = new Sphere( centre, line.reduce( ( far, p ) => Math.max( far, centre.distanceTo( new Vector3( - p.e, p.y, p.n ) ) ), 0 ) + 12 );
	const matrix = new Matrix4(), turn = new Quaternion(), spot = new Vector3(), one = new Vector3( 1, 1, 1 ), angles = new Euler();
	const trip = all / speed + 8, round = 2 * ( trip + REST ), marks = Array( n ).fill( 1 );
	let clock = which * 37 % round;

	const put = ( i, d, side, back ) => {

		let k = marks[ i ];
		while ( k < line.length - 1 && line[ k ].d < d ) k ++;
		while ( k > 1 && line[ k - 1 ].d > d ) k --;
		marks[ i ] = k;
		const a = line[ k - 1 ], b = line[ k ], t = Math.max( 0, Math.min( 1, ( d - a.d ) / ( b.d - a.d || 1 ) ) ), c = a.c + ( b.c - a.c ) * t, s = a.s + ( b.s - a.s ) * t, off = side * wide / 2;
		spot.set( - ( a.e + ( b.e - a.e ) * t - s * off ), a.y + ( b.y - a.y ) * t, a.n + ( b.n - a.n ) * t + c * off );
		// (Its own x, drawn at -x in the scene, along the line: turned about y from where it faces.)
		angles.set( 0, Math.atan2( s, c ) + ( back ? Math.PI : 0 ), 0 );
		mesh.setMatrixAt( i, matrix.compose( spot, turn.setFromEuler( angles ), one ) );

	};

	const step = dt => {

		clock = ( clock + dt ) % ( shuttle ? round : 2 * all / speed );
		if ( shuttle ) {

			// There, a wait, back, a wait; slow at each end.
			const half = round / 2, t = Math.min( 1, clock % half / trip ), ease = 0.06, e = t < ease ? t * t / ease / 2 : t > 1 - ease ? 1 - ease - ( 1 - t ) ** 2 / ease / 2 : t - ease / 2, gone = e / ( 1 - ease ) * ( all - 16 ) + 8, d = clock < half ? gone : all - gone;
			put( 0, d, 1, false );
			put( 1, all - d, - 1, false );

		} else for ( let i = 0; i < n; i ++ ) {

			const d = ( clock * speed + i * 2 * all / n ) % ( 2 * all ), back = d > all, at = back ? 2 * all - d : d;
			// (Round the wheel at each end.)
			put( i, at, ( back ? - 1 : 1 ) * Math.min( 1, Math.sqrt( Math.min( at, all - at ) / ( wide / 2 ) ) ), back );

		}

		mesh.instanceMatrix.needsUpdate = true;

	};

	step( 0 );
	runs( mesh, step );
	return mesh;

}
