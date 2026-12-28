// Yards and docks for loose goods drawn (bulk-plan.js says where): the long heaps, the machines on rails between them, the loaders on the
// quay with their arms out over the ships, and the conveyors on their trestles. All solid.
import { Group, Mesh, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';

const FAR = 1300;
// A heap's colour in the light and where it's damp.
const STUFF = { coal: [ 0x2b2b2d, 0x272729 ], iron: [ 0x7d4430, 0x744029 ], salt: [ 0xe9e8e2, 0xd9d8d0 ], sulphur: [ 0xe2cf3a, 0xd2bd2e ], bauxite: [ 0xa8593a, 0x9f5236 ], stone: [ 0xa79f90, 0x9e9687 ], mixed: [ 0x8d8272, 0x85796a ], indoors: [ 0x8d8272, 0x85796a ] };
const PAINTS = [ 0xd8a21c, 0x2f6ea5, 0xb9bfc2 ];
const DARK = 0x33373a, GREY = 0x8d9497, BELT = 0x26282a, PALE = 0xc9cfd0, GLASS = 0x2b3a44, BALLAST = 0x7c756b, CONCRETE = 0xb1ada3;

const random = seed => () => { seed = Math.imul( seed ^ seed >>> 15, 2246822519 ) + 0x9e3779b9 | 0; return ( ( seed ^ seed >>> 13 ) >>> 0 ) / 4294967296; };

// One heap, its middle at 0, along x: a ridge that rises and sinks a little, sides that aren't quite straight, round ends.
function heap( parts, { long, wide, high, stuff, seed } ) {

	const roll = random( seed ), N = Math.max( 3, Math.round( long / 11 ) ), H = long / 2, w = wide / 2, end = Math.min( w, H * 0.8 ), [ light, damp ] = STUFF[ stuff ] ?? STUFF.mixed, base = - 0.8;
	const at = Array.from( { length: N + 1 }, ( _, i ) => { const t = i / N, x = - H + end + ( long - end * 2 ) * t; return { x, y: high * ( 0.9 + roll() * 0.12 ), l: w * ( 0.94 + roll() * 0.08 ), r: w * ( 0.94 + roll() * 0.08 ), m: roll() * 1.4 - 0.7 }; } );
	for ( let i = 0; i < N; i ++ ) {

		const a = at[ i ], b = at[ i + 1 ];
		parts.quad( [ a.x, base, a.r ], [ b.x, base, b.r ], [ b.x, b.y, b.m ], [ a.x, a.y, a.m ], [ 0, 1, 1 ], roll() < 0.3 ? damp : light );
		parts.quad( [ a.x, base, - a.l ], [ b.x, base, - b.l ], [ b.x, b.y, b.m ], [ a.x, a.y, a.m ], [ 0, 1, - 1 ], roll() < 0.3 ? damp : light );

	}

	// (Each end half a cone.)
	for ( const [ p, s ] of [ [ at[ 0 ], - 1 ], [ at[ N ], 1 ] ] ) {

		const K = 5, rim = Array.from( { length: K + 1 }, ( _, k ) => { const q = - Math.PI / 2 + Math.PI * k / K; return [ p.x + s * Math.cos( q ) * end, base, Math.sin( q ) * ( q > 0 ? p.r : p.l ) ]; } );
		for ( let k = 0; k < K; k ++ ) parts.quad( rim[ k ], rim[ k + 1 ], [ p.x, p.y, p.m ], [ p.x, p.y, p.m ], [ s, 1, ( k + 0.5 ) / K * 2 - 1 ], k % 2 ? damp : light );

	}

}

// A lattice arm from p to q ( [ along, up, across ] ), `w` wide and `h` deep, with its belt on it.
function arm( parts, p, q, w, h, hex ) {

	const dx = q[ 0 ] - p[ 0 ], dz = q[ 2 ] - p[ 2 ], l = Math.hypot( dx, dz ) || 1, sx = - dz / l * w / 2, sz = dx / l * w / 2, n = Math.max( 2, Math.round( l / 6 ) );
	const on = ( t, side, up ) => [ p[ 0 ] + dx * t + sx * side, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t + up * ( 1 - t * 0.45 ), p[ 2 ] + dz * t + sz * side ];
	for ( const side of [ - 1, 1 ] ) {

		parts.beam( on( 0, side, 0 ), on( 1, side, 0 ), 0.4, 0.4, hex );
		parts.beam( on( 0, side, h ), on( 1, side, h ), 0.35, 0.35, hex );
		for ( let i = 0; i < n; i ++ ) { parts.beam( on( i / n, side, i % 2 ? h : 0 ), on( ( i + 1 ) / n, side, i % 2 ? 0 : h ), 0.22, 0.22, hex ); }

	}

	parts.quad( on( 0, - 1, 0.35 ), on( 0, 1, 0.35 ), on( 1, 1, 0.35 ), on( 1, - 1, 0.35 ), [ 0, 1, 0 ], BELT );
	parts.quad( on( 0, - 1, 0.1 ), on( 0, 1, 0.1 ), on( 1, 1, 0.1 ), on( 1, - 1, 0.1 ), [ 0, - 1, 0 ], DARK );

}

// The machine that piles it up and digs it away: a carriage on rails over the belt, a mast, an arm out with a bucket wheel, its weight behind.
function machine( parts, { long, u, swing, wide, reach, stuff, pick } ) {

	const H = long / 2, hex = PAINTS[ pick ], g = 3.4;
	parts.box( - H, H, - 0.6, 0.35, - wide * 0.36, wide * 0.36, BALLAST, { under: false } );
	for ( const s of [ 1, - 1 ] ) parts.box( - H, H, 0.35, 0.55, s * g - 0.09, s * g + 0.09, 0x6f665e, { under: false } );
	// The belt the length of the lane, on short legs, and up into the machine.
	parts.box( - H, H, 1.1, 1.35, - 0.9, 0.9, BELT );
	for ( let x = - H + 2; x < H; x += 12 ) for ( const s of [ 1, - 1 ] ) parts.box( x - 0.12, x + 0.12, 0.3, 1.1, s * 0.85 - 0.12, s * 0.85 + 0.12, GREY, { under: false } );
	const m = parts.within( ( [ a, y, c ] ) => [ u + a, y, c ] );
	for ( const x of [ - 4.5, 4.5 ] ) for ( const s of [ 1, - 1 ] ) { m.box( x - 1.6, x + 1.6, 0.5, 1.7, s * g - 0.5, s * g + 0.5, DARK ); m.beam( [ x, 1.7, s * g ], [ x * 0.55, 6.2, s * 2 ], 0.8, 0.8, hex ); }
	m.box( - 3.6, 3.6, 6, 7.4, - 2.8, 2.8, hex );
	arm( m, [ - 26, 1.6, 0 ], [ - 2, 7.6, 0 ], 1.9, 0.9, hex );
	// (What turns: its arm at an angle over a heap, the weight the other way.)
	const c = Math.cos( swing ), n = Math.sin( swing ), out = Math.max( 24, Math.min( 38, reach / Math.abs( n ) ) ), t = m.within( ( [ a, y, b ] ) => [ a * c - b * n, y, a * n + b * c ] );
	t.box( - 3, 3, 7.4, 10.4, - 2.2, 2.2, hex );
	t.box( 0.5, 3.4, 10.4, 12.8, 2.3, 4.3, PALE ); t.box( 0.45, 3.45, 11.1, 12.3, 2.25, 4.35, GLASS );
	arm( t, [ 2.5, 9.4, 0 ], [ out, 12.4, 0 ], 2.3, 2, hex );
	arm( t, [ - 2.5, 9.8, 0 ], [ - 15, 10.6, 0 ], 2.6, 1.6, hex );
	t.box( - 18.5, - 13.5, 8.2, 12, - 2.3, 2.3, CONCRETE );
	for ( const s of [ 1, - 1 ] ) { t.beam( [ - 1.5, 10.4, s * 1.6 ], [ - 0.5, 20, s * 0.5 ], 0.5, 0.5, hex ); t.beam( [ 2, 10.4, s * 1.6 ], [ - 0.5, 20, s * 0.5 ], 0.45, 0.45, hex ); t.beam( [ - 0.5, 20, s * 0.5 ], [ out * 0.8, 13.8, s * 0.7 ], 0.16, 0.16, DARK ); t.beam( [ - 0.5, 20, s * 0.5 ], [ - 14.5, 12, s * 1.6 ], 0.16, 0.16, DARK ); }
	// The wheel on its end, its buckets round it.
	const R = 3.1, N = 12, hub = [ out + 1.2, 11.2 ], rim = ( k, r ) => [ hub[ 0 ] + Math.cos( k / N * Math.PI * 2 ) * r, hub[ 1 ] + Math.sin( k / N * Math.PI * 2 ) * r ];
	for ( let k = 0; k < N; k ++ ) {

		const [ ax, ay ] = rim( k, R ), [ bx, by ] = rim( k + 1, R ), [ px, py ] = rim( k, R * 0.72 ), [ qx, qy ] = rim( k + 1, R * 0.72 );
		t.quad( [ ax, ay, - 0.6 ], [ bx, by, - 0.6 ], [ bx, by, 0.6 ], [ ax, ay, 0.6 ], [ ax - hub[ 0 ], ay - hub[ 1 ], 0 ], ( STUFF[ stuff ] ?? STUFF.mixed )[ 1 ] );
		for ( const s of [ 1, - 1 ] ) t.quad( [ ax, ay, s * 0.6 ], [ bx, by, s * 0.6 ], [ qx, qy, s * 0.6 ], [ px, py, s * 0.6 ], [ 0, 0, s ], hex );
		if ( k % 2 === 0 ) { const [ ex, ey ] = rim( k, R + 0.7 ); t.beam( [ ax, ay, 0 ], [ ex, ey, 0 ], 0.9, 1.1, DARK ); t.beam( [ hub[ 0 ], hub[ 1 ], 0 ], [ px, py, 0 ], 0.25, 0.25, hex ); }

	}

}

// The loader on the quay: a gantry on four legs, its arm out over the hatches with the spout hung from it, tied back over its mast. The water's at - z.
function loader( parts, { reach, stuff } ) {

	const hex = stuff === 'coal' || stuff === 'iron' ? PAINTS[ 0 ] : PAINTS[ 1 ], top = 21;
	for ( const x of [ - 7, 7 ] ) for ( const z of [ - 5.5, 5.5 ] ) { parts.box( x - 2.2, x + 2.2, 0, 1.4, z - 0.6, z + 0.6, DARK ); parts.beam( [ x, 1.4, z ], [ x * 0.8, top, z * 0.8 ], 1.1, 1.1, hex ); }
	for ( const z of [ - 5.2, 5.2 ] ) { parts.beam( [ - 6.6, 9, z ], [ 6.6, 9, z ], 0.7, 0.9, hex ); parts.beam( [ - 6.6, 9, z ], [ 5.8, top, z * 0.84 ], 0.4, 0.4, hex ); }
	for ( const x of [ - 6.6, 6.6 ] ) parts.beam( [ x, 9, - 5.2 ], [ x, 9, 5.2 ], 0.7, 0.7, hex );
	parts.box( - 6.2, 6.2, top, top + 1.4, - 5, 5, hex );
	parts.box( - 3.6, 3.6, top + 1.4, top + 5.4, 0.5, 9, PALE );
	parts.box( 3.7, 6, top - 3, top - 0.2, - 7.4, - 4.6, PALE ); parts.box( 3.65, 6.05, top - 2.3, top - 0.9, - 7.45, - 4.55, GLASS );
	const tip = - reach - 5;
	arm( parts, [ 0, top + 1.6, - 3 ], [ 0, top + 3.4, tip ], 3, 2.4, hex );
	for ( const s of [ 1, - 1 ] ) { parts.beam( [ s * 2.4, top + 1.4, - 2 ], [ s * 0.8, top + 16, 0 ], 0.6, 0.6, hex ); parts.beam( [ s * 2.4, top + 1.4, 5 ], [ s * 0.8, top + 16, 0 ], 0.5, 0.5, hex ); parts.beam( [ s * 0.8, top + 16, 0 ], [ s * 1.2, top + 5, tip * 0.8 ], 0.18, 0.18, DARK ); parts.beam( [ s * 0.8, top + 16, 0 ], [ s * 1.2, top + 5, tip * 0.45 ], 0.18, 0.18, DARK ); }
	parts.upright( Array.from( { length: 8 }, ( _, k ) => [ Math.cos( k * Math.PI / 4 ) * 1, - reach + Math.sin( k * Math.PI / 4 ) * 1 ] ), top - 5, top + 2.6, GREY );
	parts.upright( Array.from( { length: 8 }, ( _, k ) => [ Math.cos( k * Math.PI / 4 ) * 1.5, - reach + Math.sin( k * Math.PI / 4 ) * 1.5 ] ), top - 6.4, top - 5, DARK );
	// The belt that feeds it, along the quay behind, up a slope to its back.
	parts.box( - 46, 46, 3.2, 5.6, 9, 12, PALE );
	for ( let x = - 44; x < 46; x += 11 ) for ( const z of [ 9.4, 11.6 ] ) parts.box( x - 0.2, x + 0.2, 0, 3.2, z - 0.2, z + 0.2, GREY, { under: false } );
	arm( parts, [ - 34, 5.6, 10.5 ], [ - 2, top + 2, 6 ], 2.2, 1.6, hex );

}

// A conveyor: a closed gallery on trestles, down to the ground at its ends. Its line's spots: [ e, n, the ground there ].
function conveyor( parts, { spots, high } ) {

	const d = [ 0 ];
	for ( let i = 1; i < spots.length; i ++ ) d.push( d[ i - 1 ] + Math.hypot( spots[ i ][ 0 ] - spots[ i - 1 ][ 0 ], spots[ i ][ 1 ] - spots[ i - 1 ][ 1 ] ) );
	const all = d.at( - 1 ), up = i => spots[ i ][ 2 ] + 1 + ( high - 1 ) * Math.min( 1, Math.min( d[ i ], all - d[ i ] ) / 40 );
	for ( let i = 1; i < spots.length; i ++ ) {

		const [ ax, ay ] = spots[ i - 1 ], [ bx, by ] = spots[ i ], l = Math.hypot( bx - ax, by - ay ) || 1, sx = - ( by - ay ) / l * 1.5, sy = ( bx - ax ) / l * 1.5, a0 = up( i - 1 ), b0 = up( i );
		const p = ( k, side, h ) => k ? [ bx + sx * side, b0 + h, by + sy * side ] : [ ax + sx * side, a0 + h, ay + sy * side ];
		for ( const s of [ 1, - 1 ] ) { parts.quad( p( 0, s, 0 ), p( 1, s, 0 ), p( 1, s, 2.1 ), p( 0, s, 2.1 ), [ sx * s, 0, sy * s ], PALE ); parts.quad( p( 0, s, 2.1 ), p( 1, s, 2.1 ), p( 1, 0, 2.9 ), p( 0, 0, 2.9 ), [ sx * s, 2, sy * s ], GREY ); }
		parts.quad( p( 0, 1, 0 ), p( 1, 1, 0 ), p( 1, - 1, 0 ), p( 0, - 1, 0 ), [ 0, - 1, 0 ], DARK );
		// (A trestle at every other spot, where it's up.)
		if ( i % 2 && a0 - spots[ i - 1 ][ 2 ] > 2.4 ) for ( const s of [ 1, - 1 ] ) parts.beam( [ ax + sx * s * 1.5, spots[ i - 1 ][ 2 ] - 0.5, ay + sy * s * 1.5 ], [ ax + sx * s * 0.8, a0, ay + sy * s * 0.8 ], 0.4, 0.4, GREY );

	}

	for ( const [ i, j ] of [ [ 0, 1 ], [ spots.length - 1, spots.length - 2 ] ] ) { const [ x, y, g ] = spots[ i ], l = Math.hypot( spots[ j ][ 0 ] - x, spots[ j ][ 1 ] - y ) || 1, c = ( spots[ j ][ 0 ] - x ) / l, s = ( spots[ j ][ 1 ] - y ) / l; parts.within( ( [ a, h, b ] ) => [ x + c * a - s * b, g + h, y + s * a + c * b ] ).box( - 3, 3, - 0.5, 5.4, - 3, 3, CONCRETE ); }

}

/** @param bulk what place.js keeps: { heaps, machines, loaders, conveyors } (each with `y`, the ground's height) */
export function buildBulk( bulk ) {

	const group = new Group(), solid = new Group(), cells = [], parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 300 );
	group.name = 'bulk'; solid.name = 'heaps to run into';
	const stood = ( { at: [ e, n ], dir: [ c, s ], y } ) => parts.within( ( [ a, h, b ] ) => [ e + c * a - s * b, y + h, n + s * a + c * b ] );
	for ( const one of bulk.heaps ?? [] ) heap( stood( one ), one );
	for ( const one of bulk.machines ?? [] ) machine( stood( one ), one );
	// (A quay's water is on the left of the way it runs.)
	for ( const one of bulk.loaders ?? [] ) loader( stood( { ...one, dir: one.dir.map( v => - v ) } ), one );
	for ( const one of bulk.conveyors ?? [] ) conveyor( parts, one );
	for ( const mesh of parts.meshes( steelPaint(), 'bulk' ) ) {

		mesh.castShadow = mesh.receiveShadow = true;
		mesh.geometry.computeBoundingSphere();
		const { center, radius } = mesh.geometry.boundingSphere;
		cells.push( { mesh, x: center.x, z: center.z, r: radius } );
		group.add( mesh );
		const hard = new Mesh( mesh.geometry, mesh.material );
		hard.name = 'bulk'; hard.visible = false;
		solid.add( hard );

	}

	return { group, solid, count: { heaps: bulk.heaps?.length ?? 0, machines: bulk.machines?.length ?? 0, loaders: bulk.loaders?.length ?? 0, conveyors: bulk.conveyors?.length ?? 0 }, update( camera ) { for ( const { mesh, x, z, r } of cells ) mesh.visible = Math.hypot( x - camera.x, z - camera.z ) < FAR + r; } };

}
