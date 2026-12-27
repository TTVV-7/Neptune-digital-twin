// Hill railways drawn (inclines-plan.js says where): the track on its bed or its trestle up the hill, steps beside it, a tin-walled
// station at each end, and two cars on one cable, one up as the other's down. Track and stations are solid.
import { BufferGeometry, Group, InstancedMesh, Matrix4, Sphere, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Parts, steelPaint } from './bridge-parts.js';
import { apart } from './inclines-plan.js';
import { runs } from './turning.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const BED = 0x9c958a, STONE = 0x8a8378, STEEL = 0x54504c, TIE = 0x6a5e52, RAIL = 0x8b8480, STEP = 0xb0a99c, TRIM = 0xe6dfcd, WOOD = 0x9a6a3c, GLASS = 0x2a363d, DARK = 0x2c2a29, TIN = 0x8b8f90, ROOF = 0x33363a;
const REST = 12;		// how long the cars wait at each end (s)

export function buildInclines( list ) {

	const group = new Group(), parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 400 );
	group.name = 'inclines';
	list.forEach( ( one, which ) => {

		const way = wayOf( one.spots ), here = parts.within( ( [ d, y, a ] ) => { const p = way.at( d ); return [ p.e - p.s * a, y, p.n + p.c * a ]; } );
		track( here, one, way );
		for ( const k of [ 0, 1 ] ) if ( one.ends[ k ] ) station( parts, one, way, k );
		group.add( cars( one, way, which ) );

	} );
	group.add( ...parts.meshes( steelPaint(), 'incline' ) );
	return group;

}

// The line by how far along it: { e, n, y the track's height, g the ground's, dark, c, s which way it goes, tan how steep }.
export function wayOf( spots ) {

	const d = [ 0 ];
	for ( let i = 1; i < spots.length; i ++ ) d.push( d[ i - 1 ] + Math.hypot( spots[ i ][ 0 ] - spots[ i - 1 ][ 0 ], spots[ i ][ 1 ] - spots[ i - 1 ][ 1 ] ) );
	const last = spots.length - 1, all = d[ last ], turn = spots.map( ( _, i ) => { const p = spots[ Math.max( 0, i - 1 ) ], q = spots[ Math.min( last, i + 1 ) ], l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1; return [ ( q[ 0 ] - p[ 0 ] ) / l, ( q[ 1 ] - p[ 1 ] ) / l, ( q[ 2 ] - p[ 2 ] ) / l ]; } );
	return { all, d, at( x ) {

		// (Past its ends, straight on, level.)
		const i = Math.max( 1, Math.min( last, 1 + d.findIndex( ( v, k ) => k === last - 1 || d[ k + 1 ] >= x ) ) ), t = ( x - d[ i - 1 ] ) / ( d[ i ] - d[ i - 1 ] || 1 ), k = Math.max( 0, Math.min( 1, t ) ), p = spots[ i - 1 ], q = spots[ i ], a = turn[ i - 1 ], b = turn[ i ];
		const mix = ( u, v, w ) => u + ( v - u ) * w, c = mix( a[ 0 ], b[ 0 ], k ), s = mix( a[ 1 ], b[ 1 ], k ), l = Math.hypot( c, s ) || 1;
		return { e: mix( p[ 0 ], q[ 0 ], t ), n: mix( p[ 1 ], q[ 1 ], t ), y: mix( p[ 2 ], q[ 2 ], k ), g: mix( p[ 5 ] ?? p[ 3 ], q[ 5 ] ?? q[ 3 ], k ), dark: !! ( p[ 4 ] && q[ 4 ] ), mouth: !! ( p[ 4 ] || q[ 4 ] ), c: c / l, s: s / l, tan: mix( a[ 2 ], b[ 2 ], k ) };

	} };

}

function track( p, one, way ) {

	const { all } = way, { street } = one, step = all > 500 ? 6 : 3, n = Math.max( 4, Math.round( all / step ) ), tie = all > 500 ? 1.5 : 0.8;
	const wide = d => one.loop ? apart( one, d, all ) + 1.35 : one.span / 2 + 1.35, slope = ( d0, d1, y0, y1, a0, a1, b0, b1, hex, out = [ 0, 1, 0 ] ) => p.quad( [ d0, y0, a0 ], [ d0, y0, b0 ], [ d1, y1, b1 ], [ d1, y1, a1 ], out, hex );
	for ( let i = 0; i < n; i ++ ) {

		const d0 = all * i / n, d1 = all * ( i + 1 ) / n, P = way.at( d0 ), Q = way.at( d1 );
		if ( P.dark && Q.dark ) continue;
		// The rails, two to a track; where the tracks are one, only that.
		for ( const side of [ - 1, 1 ] ) {

			const a0 = side * apart( one, d0, all ), a1 = side * apart( one, d1, all );
			if ( side > 0 && ! a0 && ! a1 ) continue;
			for ( const r of [ - 0.72, 0.72 ] ) {

				const top = street ? 0.03 : 0.16;
				slope( d0, d1, P.y + top, Q.y + top, a0 + r - 0.05, a1 + r - 0.05, a0 + r + 0.05, a1 + r + 0.05, RAIL );
				if ( ! street ) for ( const e of [ - 1, 1 ] ) p.quad( [ d0, P.y - 0.02, a0 + r + e * 0.05 ], [ d1, Q.y - 0.02, a1 + r + e * 0.05 ], [ d1, Q.y + top, a1 + r + e * 0.05 ], [ d0, P.y + top, a0 + r + e * 0.05 ], [ 0, 0, e ], RAIL );

			}

			// (The cable, and the wheels it runs over.)
			slope( d0, d1, P.y + 0.05, Q.y + 0.05, a0 - 0.03, a1 - 0.03, a0 + 0.03, a1 + 0.03, DARK );

		}
		if ( street ) continue;
		const w0 = wide( d0 ), w1 = wide( d1 ), up = Math.max( P.y - P.g, Q.y - Q.g );
		if ( up < 2.2 ) {

			// On a bed of stone.
			slope( d0, d1, P.y - 0.1, Q.y - 0.1, - w0, - w1, w0 + 1.15, w1 + 1.15, BED );
			for ( const [ a, b, e ] of [ [ - w0, - w1, - 1 ], [ w0 + 1.15, w1 + 1.15, 1 ] ] ) p.quad( [ d0, P.g - 1.5, a ], [ d1, Q.g - 1.5, b ], [ d1, Q.y - 0.1, b ], [ d0, P.y - 0.1, a ], [ 0, 0, e ], STONE );

		} else {

			// On a trestle: girders under the rails, legs down to the hill, braced.
			for ( const a of [ - w0 + 0.7, 0, w0 - 0.7 ] ) p.beam( [ d0, P.y - 0.4, a ], [ d1, Q.y - 0.4, a ], 0.24, 0.5, STEEL );
			slope( d0, d1, P.y - 0.1, Q.y - 0.1, w0 - 0.1, w1 - 0.1, w0 + 1.1, w1 + 1.1, BED );
			slope( d0, d1, P.y - 0.16, Q.y - 0.16, w0 - 0.1, w1 - 0.1, w0 + 1.1, w1 + 1.1, STEEL, [ 0, - 1, 0 ] );
			if ( i % 3 === 0 ) {

				const lean = 0.09 * ( P.y - P.g ), foot = P.g - 1;
				for ( const e of [ - 1, 1 ] ) { p.beam( [ d0, foot, e * ( w0 + lean ) ], [ d0, P.y - 0.6, e * ( w0 - 0.4 ) ], 0.3, 0.3, STEEL ); p.box( d0 - 0.6, d0 + 0.6, foot - 1, P.g + 0.35, e * ( w0 + lean ) - 0.6, e * ( w0 + lean ) + 0.6, STONE, { under: false } ); }
				p.beam( [ d0, P.y - 0.72, - w0 ], [ d0, P.y - 0.72, w0 + 1 ], 0.26, 0.34, STEEL );
				for ( const e of [ - 1, 1 ] ) p.beam( [ d0, P.g + 0.4, e * ( w0 + lean ) ], [ d0, P.y - 0.8, - e * ( w0 - 0.5 ) ], 0.14, 0.14, STEEL );

			}

		}

	}

	if ( street ) return;
	const ties = Math.round( all / tie );
	for ( let i = 0; i <= ties; i ++ ) {

		const d = Math.min( all - 0.12, Math.max( 0.12, all * i / ties ) ), P = way.at( d ), w = one.loop ? 0.5 * Math.round( apart( one, d, all ) * 2 ) : apart( one, d, all );
		if ( P.dark ) continue;
		// (Right across the two, or one to a track where they part.)
		for ( const [ a, b ] of one.loop && w > 0.7 ? [ [ - w - 1.1, - w + 1.1 ], [ w - 1.1, w + 1.1 ] ] : [ [ - w - 1.1, w + 1.1 ] ] ) p.box( d - 0.13, d + 0.13, P.y - 0.16, P.y + 0.02, a, b, TIE, { under: false } );

	}

	// The steps beside it, and their rail.
	const treads = Math.round( all / ( all > 500 ? 1.4 : 0.8 ) ), rail = [];
	for ( let i = 0; i < treads; i ++ ) {

		const d0 = all * i / treads, d1 = all * ( i + 1 ) / treads, P = way.at( d0 ), Q = way.at( d1 ), a = wide( ( d0 + d1 ) / 2 ) + 0.1;
		if ( P.mouth || Q.mouth ) continue;
		p.box( d0, d1, Math.min( P.y, Q.y ) - 0.1, Math.max( P.y, Q.y ) + 0.02, a, a + 0.95, STEP, { under: false } );
		if ( i % 3 === 0 ) rail.push( [ d0, P.y, a + 0.98 ] );

	}
	rail.forEach( ( [ d, y, a ], i ) => {

		p.beam( [ d, y - 0.1, a ], [ d, y + 1, a ], 0.05, 0.05, DARK );
		const q = rail[ i + 1 ];
		if ( q && q[ 0 ] - d < 6 ) for ( const h of [ 0.55, 1 ] ) p.beam( [ d, y + h, a ], [ q[ 0 ], q[ 1 ] + h, q[ 2 ] ], 0.05, 0.05, DARK );

	} );

}

// A station at the foot ( k 0 ) or the head ( 1 ): tin walls, wooden windows, open to the cars.
function station( parts, one, way, k ) {

	const p = way.at( k ? way.all : 0 ), u = k ? 1 : - 1, floor = p.y + 0.35, w = one.span / 2 + 2.1, deep = 5.6, top = floor + 3.5, { house } = one;
	const here = parts.within( ( [ d, y, a ] ) => [ p.e + u * ( p.c * d ) - p.s * a, y, p.n + u * ( p.s * d ) + p.c * a ] );
	here.box( - 0.4, deep + 0.6, p.g - 2.5, floor, - w - 0.4, w + 0.4, STONE );
	const wall = ( a, b, c, d, out ) => here.quad( a, b, c, d, out, house );
	for ( const e of [ - 1, 1 ] ) {

		wall( [ 0, floor, e * w ], [ deep, floor, e * w ], [ deep, top, e * w ], [ 0, top, e * w ], [ 0, 0, e ] );
		here.quad( [ 0, floor, e * ( w - 0.15 ) ], [ deep, floor, e * ( w - 0.15 ) ], [ deep, top, e * ( w - 0.15 ) ], [ 0, top, e * ( w - 0.15 ) ], [ 0, 0, - e ], TRIM );
		for ( const d of [ 1.6, 4 ] ) sash( here, 'side', d, e * w, e, floor + 1, 1.3, 1.6 );
		here.box( - 0.1, 0.1, floor, top, e * w - 0.12, e * w + 0.12, WOOD, { under: false } );
		here.box( deep - 0.1, deep + 0.1, floor, top, e * w - 0.12, e * w + 0.12, TRIM, { under: false } );

	}
	wall( [ deep, floor, - w ], [ deep, floor, w ], [ deep, top, w ], [ deep, top, - w ], [ 1, 0, 0 ] );
	here.quad( [ deep - 0.15, floor, - w ], [ deep - 0.15, floor, w ], [ deep - 0.15, top, w ], [ deep - 0.15, top, - w ], [ - 1, 0, 0 ], TRIM );
	// Its door to the street, a window each side.
	here.box( deep, deep + 0.06, floor, floor + 2.35, - 0.85, 0.85, WOOD );
	here.box( deep + 0.04, deep + 0.09, floor + 0.1, floor + 2.2, - 0.7, 0.7, DARK );
	for ( const a of [ - w * 0.62, w * 0.62 ] ) sash( here, 'end', deep, a, 1, floor + 0.95, 1.1, 1.55 );
	here.box( deep, deep + 0.05, floor + 2.75, floor + 3.2, - w * 0.7, w * 0.7, TRIM );
	// Open to the cars: posts, a beam, gates.
	for ( const a of [ - one.span / 2 - 1.3, 0, one.span / 2 + 1.3 ] ) here.box( - 0.1, 0.1, floor, top, a - 0.1, a + 0.1, WOOD, { under: false } );
	here.box( - 0.16, 0.16, top - 0.5, top, - w, w, house );
	for ( const a of [ - one.span / 2, one.span / 2 ] ) { for ( let i = - 3; i <= 3; i ++ ) here.beam( [ 0.2, floor, a + i * 0.3 ], [ 0.2, floor + 1.15, a + i * 0.3 ], 0.05, 0.05, DARK ); here.beam( [ 0.2, floor + 1.15, a - 1 ], [ 0.2, floor + 1.15, a + 1 ], 0.07, 0.07, DARK ); }
	// The tin roof, hipped at the street's end, deep wooden eaves.
	const x0 = - 1.1, x1 = deep + 0.7, W = w + 0.7, ridge = top + W * 0.42;
	here.box( x0, x1, top - 0.02, top + 0.2, - W, W, WOOD );
	for ( const e of [ - 1, 1 ] ) here.quad( [ x0, top + 0.2, e * W ], [ x1, top + 0.2, e * W ], [ x1 - W * 0.8, ridge, 0 ], [ x0, ridge, 0 ], [ 0, 1, e * 0.5 ], TIN );
	here.quad( [ x1, top + 0.2, - W ], [ x1, top + 0.2, W ], [ x1 - W * 0.8, ridge, 0 ], [ x1 - W * 0.8, ridge, 0 ], [ 1, 1, 0 ], TIN );
	here.quad( [ x0, top + 0.2, - W ], [ x0, top + 0.2, W ], [ x0, ridge, 0 ], [ x0, ridge, 0 ], [ - 1, 0, 0 ], house );

}

function sash( p, face, at, a, e, y, w, h ) {

	const put = ( u0, u1, y0, y1, o0, o1, hex ) => face === 'side' ? p.box( at + u0, at + u1, y0, y1, Math.min( a + e * o0, a + e * o1 ), Math.max( a + e * o0, a + e * o1 ), hex ) : p.box( at + o0, at + o1, y0, y1, a + u0, a + u1, hex );
	put( - w / 2 - 0.12, w / 2 + 0.12, y - 0.12, y + h + 0.12, 0, 0.05, WOOD );
	put( - w / 2, w / 2, y, y + h, 0.02, 0.07, GLASS );
	put( - 0.04, 0.04, y, y + h, 0.05, 0.1, WOOD );
	put( - w / 2, w / 2, y + h * 0.62, y + h * 0.62 + 0.07, 0.05, 0.1, WOOD );

}

// The shape of a car, uphill along its own x: level on a wedge up a short steep line, or long, leaning with the hill ( its matrix leans it ).
function shape( paint, tan, long, L ) {

	const p = new Parts( ( [ x, y, z ] ) => new Vector3( x, y, z ) ), w = 1.42, floor = long ? 0.62 : L / 2 * tan + 0.62, sill = floor + 0.95, head = floor + 2.2, roof = floor + 2.55, x0 = - L / 2, x1 = L / 2;
	if ( long ) p.box( x0 + 0.3, x1 - 0.3, 0.3, floor, - 0.95, 0.95, DARK );
	else for ( const e of [ - 1, 1 ] ) {

		// The wedge: a girder down each rail, posts up from it to the level floor.
		const y = x => x * tan + 0.34;
		p.beam( [ x0, y( x0 ), e * 0.85 ], [ x1, y( x1 ), e * 0.85 ], 0.16, 0.3, STEEL );
		for ( let i = 0; i < 4; i ++ ) { const x = x0 + 0.15 + ( L - 0.3 ) * i / 4; p.beam( [ x, y( x ), e * 0.85 ], [ x, floor, e * 0.85 ], 0.14, 0.14, STEEL ); const q = x + ( L - 0.3 ) / 4; p.beam( [ x, floor - 0.1, e * 0.85 ], [ q, y( q ), e * 0.85 ], 0.1, 0.1, STEEL ); }

	}
	for ( const t of [ - 0.36, 0.36 ] ) for ( const e of [ - 1, 1 ] ) { const x = t * L, y = ( long ? 0 : x * tan ) + 0.38; p.box( x - 0.3, x + 0.3, y - 0.3, y + 0.24, e * 0.72 - 0.07, e * 0.72 + 0.07, DARK ); }
	p.box( x0, x1, floor - 0.14, floor, - w, w, DARK );
	p.box( x0 + 0.02, x1 - 0.02, sill, head, - w + 0.06, w - 0.06, GLASS );
	p.box( x0, x1, floor, sill - 0.1, - w, w, paint );
	p.box( x0 - 0.02, x1 + 0.02, sill - 0.1, sill, - w - 0.02, w + 0.02, TRIM );
	p.box( x0, x1, head, roof, - w, w, TRIM );
	const bays = Math.round( L / 1.15 );
	for ( let i = 0; i <= bays; i ++ ) for ( const e of [ - 1, 1 ] ) { const x = x0 + 0.08 + ( L - 0.16 ) * i / bays; p.box( x - 0.07, x + 0.07, sill, head, Math.min( e * ( w - 0.1 ), e * w ), Math.max( e * ( w - 0.1 ), e * w ), paint, { under: false } ); }
	for ( const x of [ x0 + 0.05, x1 - 0.05 ] ) for ( const z of [ - 0.42, 0.42 ] ) p.box( x - 0.05, x + 0.05, sill, head, z - 0.05, z + 0.05, paint, { under: false } );
	// Its doors, a dark line round each.
	for ( const x of long ? [ - L / 3, 0, L / 3 ] : [ 0 ] ) for ( const e of [ - 1, 1 ] ) p.box( x - 0.48, x + 0.48, floor + 0.04, head - 0.05, Math.min( e * w, e * ( w + 0.035 ) ), Math.max( e * w, e * ( w + 0.035 ) ), x ? paint : TRIM ), p.box( x - 0.34, x + 0.34, sill + 0.08, head - 0.15, Math.min( e * w, e * ( w + 0.05 ) ), Math.max( e * w, e * ( w + 0.05 ) ), GLASS );
	// Its dark roof, an edge of its own colour, rounded down at the ends; a raised one along the middle.
	p.box( x0 - 0.1, x1 + 0.1, roof - 0.02, roof + 0.05, - w - 0.14, w + 0.14, paint );
	for ( const e of [ - 1, 1 ] ) p.quad( [ x0 + 0.3, roof + 0.05, e * ( w + 0.14 ) ], [ x1 - 0.3, roof + 0.05, e * ( w + 0.14 ) ], [ x1 - 0.3, roof + 0.32, e * 0.75 ], [ x0 + 0.3, roof + 0.32, e * 0.75 ], [ 0, 1, e * 0.4 ], ROOF );
	for ( const e of [ - 1, 1 ] ) { const a = e > 0 ? x1 : x0; for ( const [ r0, y0, r1, y1 ] of [ [ - 0.3, 0.32, 0.12, 0.2 ], [ 0.12, 0.2, 0.32, 0.03 ] ] ) p.quad( [ a + e * r0, roof + y0, - 0.75 ], [ a + e * r0, roof + y0, 0.75 ], [ a + e * r1, roof + y1, 0.8 ], [ a + e * r1, roof + y1, - 0.8 ], [ e * 0.4, 1, 0 ], ROOF ); for ( const z of [ - 1, 1 ] ) p.quad( [ a - e * 0.3, roof + 0.32, z * 0.75 ], [ a - e * 0.3, roof + 0.05, z * ( w + 0.14 ) ], [ a + e * 0.12, roof + 0.05, z * ( w + 0.1 ) ], [ a + e * 0.32, roof + 0.03, z * 0.8 ], [ e * 0.3, 1, z * 0.3 ], ROOF ); }
	p.box( x0 + 0.35, x1 - 0.35, roof + 0.3, roof + 0.52, - 0.7, 0.7, paint, { under: false } );
	p.box( x0 + 0.2, x1 - 0.2, roof + 0.52, roof + 0.6, - 0.82, 0.82, ROOF );
	const made = p.meshes( null, '' ).map( mesh => mesh.geometry );
	return made.length > 1 ? mergeGeometries( made ) : made[ 0 ] ?? new BufferGeometry();

}

function cars( one, way, which ) {

	const { all } = way, steep = ( way.at( all ).y - way.at( 0 ).y ) / all, long = all > 320 || steep < 0.3, L = long ? 9 : all < 80 ? 4.8 : 6.6, geometry = shape( one.paint, steep, long, L );
	const mesh = new InstancedMesh( geometry, steelPaint(), 2 ), middle = way.at( all / 2 ), centre = new Vector3( - middle.e, middle.y, middle.n );
	mesh.name = 'incline-cars';
	mesh.castShadow = ! TOUCH;
	mesh.receiveShadow = true;
	mesh.raycast = () => {};
	mesh.boundingSphere = new Sphere( centre, Math.max( ...one.spots.map( s => centre.distanceTo( new Vector3( - s[ 0 ], s[ 2 ], s[ 1 ] ) ) ) ) + 12 );
	const matrix = new Matrix4(), x = new Vector3(), y = new Vector3( 0, 1, 0 ), z = new Vector3(), from = L / 2 + 0.4, far = Math.max( 1, all - 2 * from ), trip = far / ( all > 300 ? 5 : 2.4 ) + 3, round = 2 * ( trip + REST );
	let clock = which * 31 % round;
	const put = ( i, d, side ) => {

		const p = way.at( d ), a = side * apart( one, d, all );
		x.set( - p.c, long ? p.tan : 0, p.s );
		z.set( - p.s, 0, - p.c );
		mesh.setMatrixAt( i, matrix.makeBasis( x, y, z ).setPosition( - ( p.e - p.s * a ), p.y + 0.1, p.n + p.c * a ) );

	};
	const step = dt => {

		clock = ( clock + dt ) % round;
		// There, a wait, back, a wait; slow at each end.
		const half = round / 2, t = Math.min( 1, clock % half / trip ), ease = 0.12, e = t < ease ? t * t / ease / 2 : t > 1 - ease ? 1 - ease - ( 1 - t ) ** 2 / ease / 2 : t - ease / 2, gone = from + far * Math.min( 1, e / ( 1 - ease ) ), d = clock < half ? gone : all - gone;
		put( 0, d, 1 );
		put( 1, all - d, - 1 );
		mesh.instanceMatrix.needsUpdate = true;

	};
	step( 0 );
	runs( mesh, step );
	return mesh;

}
