// Where the open map's ferries come in (ferries.js says where): for one that takes cars a steel ramp hung between two towers, with
// clusters of piles that guide the boat in; for the others a floating stage held by piles, with a shelter on it and a gangway up to
// the shore. All of it solid: the ramp and the gangway can be driven on.
import { Group, Mesh, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';

const FAR = 900;
const STEEL = 0x8f9a9e, DECK = 0x6d7276, PILE = 0x5b4a3a, CAP = 0xd9dcda, YELLOW = 0xe2b22b, PAINT = 0x2f5d7c, PALE = 0xe9ebe6, GLASS = 0x34454f, WOOD = 0x9a8a70, BLACK = 0x202325;

const round = ( x, z, r, n = 8 ) => Array.from( { length: n }, ( _, k ) => [ x + Math.cos( ( k + 0.5 ) / n * Math.PI * 2 ) * r, z + Math.sin( ( k + 0.5 ) / n * Math.PI * 2 ) * r ] );
function pile( parts, x, z, r, y, hex = PILE ) { parts.upright( round( x, z, r ), - 5, y, hex, false ); parts.upright( round( x, z, r + 0.08 ), y, y + 0.35, CAP ); }
// A cluster of piles tied at the top, with a black fender on the side the boat comes by.
function dolphin( parts, x, z, inward ) {

	for ( const [ a, b ] of [ [ - 1, - 1 ], [ 1, - 1 ], [ - 1, 1 ], [ 1, 1 ] ] ) parts.upright( round( x + a, z + b, 0.42, 7 ), - 5, 4.4, PILE, false );
	parts.box( x - 1.7, x + 1.7, 4.2, 5, z - 1.7, z + 1.7, CAP );
	parts.box( x - 0.9, x + 0.9, 0.2, 4.1, z + inward * 1.5 - 0.25, z + inward * 1.5 + 0.25, BLACK );

}

// A slope up from the ground ( `foot` ) to `y` at x, `w` to each side.
function climb( parts, x, y, foot, w, hex ) {

	const rise = Math.min( 3, y - foot );
	if ( rise < 0.2 ) return;
	const a = x - Math.max( 3, rise * 9 ), low = y - rise + 0.15, n = w * 0.72;
	parts.quad( [ a, low, - n ], [ a, low, n ], [ x, y, w ], [ x, y, - w ], [ 0, 1, 0 ], hex );
	for ( const s of [ 1, - 1 ] ) parts.quad( [ a, low - 0.6, s * n ], [ a, low, s * n ], [ x, y, s * w ], [ x, low - 0.6, s * w ], [ 0, 0, s ], hex );

}

// Both: x from the shore's edge (0) out to the boat's bow (at `long`), the shore's height `y`.
function carRamp( parts, { long, y, foot, piles } ) {

	const w = 4.2, tip = 2.7, run = Math.min( long, 36 ), x0 = long - run, at = x => x < x0 ? y : y + ( tip - y ) * ( x - x0 ) / run;
	// (A long way out, the first of it's a trestle.)
	if ( x0 > 1 ) { parts.box( 0, x0, y - 0.6, y, - w - 0.6, w + 0.6, DECK ); for ( let x = 4; x <= x0; x += 9 ) for ( const s of [ 1, - 1 ] ) pile( parts, x, s * ( w - 0.4 ), 0.4, y - 0.95 ); }
	parts.box( - 5, x0 + 0.4, y - 0.7, y + 0.03, - w - 0.6, w + 0.6, DECK );
	// (Up onto it from the road, if that lies lower.)
	climb( parts, - 5, y + 0.03, foot, w + 0.6, DECK );
	parts.quad( [ x0, at( x0 ), - w ], [ x0, at( x0 ), w ], [ long, tip, w ], [ long, tip, - w ], [ 0, 1, 0 ], DECK );
	parts.quad( [ x0, at( x0 ) - 0.6, - w ], [ x0, at( x0 ) - 0.6, w ], [ long, tip - 0.6, w ], [ long, tip - 0.6, - w ], [ 0, - 1, 0 ], BLACK );
	parts.quad( [ long, tip, - w ], [ long, tip, w ], [ long, tip - 0.6, w ], [ long, tip - 0.6, - w ], [ 1, 0, 0 ], YELLOW );
	// Its two trusses.
	const n = Math.max( 2, Math.round( run / 4.5 ) );
	for ( const s of [ 1, - 1 ] ) {

		const p = ( i, up ) => { const x = x0 + run * i / n; return [ x, at( x ) + up * ( i === 0 || i === n ? 0.9 : 1.9 ), s * ( w + 0.25 ) ]; };
		for ( let i = 0; i < n; i ++ ) { parts.beam( p( i, 1 ), p( i + 1, 1 ), 0.3, 0.3, STEEL ); parts.beam( p( i, 0 ), p( i + 1, 0 ), 0.35, 0.6, STEEL ); parts.beam( p( i, i % 2 ), p( i + 1, i % 2 ? 0 : 1 ), 0.22, 0.22, STEEL ); }
		for ( let i = 0; i <= n; i ++ ) parts.beam( p( i, 0 ), p( i, 1 ), 0.22, 0.22, STEEL );
		if ( x0 > 1 ) { parts.beam( [ 0, y + 1, s * ( w + 0.5 ) ], [ x0, y + 1, s * ( w + 0.5 ) ], 0.12, 0.12, PALE ); for ( let x = 0; x <= x0; x += 3 ) parts.beam( [ x, y, s * ( w + 0.5 ) ], [ x, y + 1, s * ( w + 0.5 ) ], 0.1, 0.1, PALE ); }

	}

	// The towers it's lifted from, their beam across, the weights in them.
	const t = long - Math.min( 5, run * 0.3 );
	for ( const s of [ 1, - 1 ] ) {

		const z = s * ( w + 2 );
		pile( parts, t - 0.9, z, 0.45, 2.4 ); pile( parts, t + 0.9, z, 0.45, 2.4 );
		for ( const x of [ - 0.95, 0.95 ] ) for ( const q of [ - 0.7, 0.7 ] ) parts.box( t + x - 0.16, t + x + 0.16, 2.6, 13, z + q - 0.16, z + q + 0.16, PAINT );
		for ( let k = 0; k < 4; k ++ ) for ( const q of [ - 0.7, 0.7 ] ) parts.beam( [ t - 0.95, 2.8 + k * 2.5, z + q ], [ t + 0.95, 5.3 + k * 2.5, z + q ], 0.14, 0.14, PAINT );
		parts.box( t - 0.6, t + 0.6, 6, 8.6, z - 0.45, z + 0.45, 0xa7a59c );
		parts.box( t - 1.3, t + 1.3, 13, 13.5, z - 1.1, z + 1.1, PAINT );
		parts.beam( [ t, 13, s * ( w + 0.6 ) ], [ t, at( t ) + 1.5, s * ( w + 0.3 ) ], 0.12, 0.12, BLACK );

	}

	parts.box( t - 0.5, t + 0.5, 13.5, 14.6, - w - 3, w + 3, PAINT );
	// A stop light for the cars, and the piles the boat comes in between.
	parts.box( - 1.1, - 0.9, y, y + 3.4, w + 1, w + 1.2, STEEL ); parts.box( - 1.3, - 0.7, y + 3.4, y + 4.6, w + 0.8, w + 1.4, BLACK ); parts.box( - 1.35, - 1.28, y + 4.05, y + 4.4, w + 0.95, w + 1.25, 0xd23a2c );
	for ( const [ x, z ] of piles ) dolphin( parts, long + x, z, - Math.sign( z ) );

}

function stage( parts, { long, y, foot, small } ) {

	const L = small ? 7 : 11, W = small ? 5 : 8, end = Math.max( 2, long - L ), top = 0.9;
	// The stage: a float, its edge black, planks on it.
	parts.box( end, long - 0.6, - 0.4, top - 0.12, - W / 2, W / 2, BLACK );
	parts.box( end + 0.05, long - 0.65, top - 0.12, top, - W / 2 + 0.05, W / 2 - 0.05, WOOD, { under: false } );
	for ( const s of [ 1, - 1 ] ) for ( const x of [ end + 1.2, long - 1.8 ] ) pile( parts, x, s * ( W / 2 + 0.45 ), 0.35, 4.6, STEEL );
	// The gangway down to it, after a pier if it's far out.
	const run = Math.min( end + 1.6, 20 ), x0 = end + 1.6 - run;
	if ( x0 > 0.5 ) { parts.box( - 2, x0 + 0.2, y - 0.4, y, - 1.7, 1.7, WOOD ); for ( let x = 3; x <= x0; x += 6 ) for ( const s of [ 1, - 1 ] ) pile( parts, x, s * 1.4, 0.24, y - 0.75 ); }
	else parts.box( - 2, 0.3, y - 0.5, y + 0.02, - 1.7, 1.7, CAP );
	climb( parts, - 2, y + 0.02, foot, 1.7, CAP );
	parts.quad( [ x0, y, - 1.2 ], [ x0, y, 1.2 ], [ x0 + run, top + 0.12, 1.2 ], [ x0 + run, top + 0.12, - 1.2 ], [ 0, 1, 0 ], DECK );
	parts.quad( [ x0, y - 0.25, - 1.2 ], [ x0, y - 0.25, 1.2 ], [ x0 + run, top - 0.1, 1.2 ], [ x0 + run, top - 0.1, - 1.2 ], [ 0, - 1, 0 ], BLACK );
	const n = Math.max( 3, Math.round( run / 2 ) );
	for ( const s of [ 1, - 1 ] ) {

		const p = ( i, up ) => [ x0 + run * i / n, y + ( top + 0.12 - y ) * i / n + up * 1.1, s * 1.25 ];
		for ( let i = 0; i < n; i ++ ) { parts.beam( p( i, 1 ), p( i + 1, 1 ), 0.12, 0.12, PALE ); parts.beam( p( i, 0 ), p( i + 1, 0 ), 0.14, 0.24, PALE ); parts.beam( p( i, i % 2 ), p( i + 1, i % 2 ? 0 : 1 ), 0.08, 0.08, PALE ); }
		if ( x0 > 0.5 ) { parts.beam( [ - 1, y + 1, s * 1.65 ], [ x0, y + 1, s * 1.65 ], 0.1, 0.1, PALE ); for ( let x = - 1; x <= x0; x += 2 ) parts.beam( [ x, y, s * 1.65 ], [ x, y + 1, s * 1.65 ], 0.08, 0.08, PALE ); }

	}

	// The shelter on it: glass on three sides, a roof, a bench; a lamp; a ring.
	if ( ! small ) {

		const a = long - 6.4, b = long - 2.6, z = W / 2 - 0.5, q = 0.9;
		for ( const x of [ a, b ] ) for ( const s of [ z, q ] ) parts.box( x - 0.07, x + 0.07, top, top + 2.5, s - 0.07, s + 0.07, PAINT );
		parts.box( a, b, top + 0.5, top + 2.2, z - 0.03, z + 0.03, GLASS );
		for ( const x of [ a, b ] ) parts.box( x - 0.03, x + 0.03, top + 0.5, top + 2.2, q + 0.5, z, GLASS );
		parts.box( a - 0.5, b + 0.5, top + 2.5, top + 2.72, q - 0.7, z + 0.4, PAINT );
		parts.box( a + 0.4, b - 0.4, top + 0.42, top + 0.5, z - 0.6, z - 0.15, WOOD );

	}

	parts.box( long - 1.6, long - 1.46, top, top + 3.8, - W / 2 + 0.4, - W / 2 + 0.54, STEEL );
	parts.box( long - 1.9, long - 1.16, top + 3.8, top + 4, - W / 2 + 0.2, - W / 2 + 0.75, PALE );
	parts.box( long - 1.66, long - 1.4, top + 0.9, top + 1.6, - W / 2 + 0.55, - W / 2 + 0.68, 0xd9661f );

}

/** @param ferries the routes, as place.js keeps them: { boat, landings: [ { shore: [ e, n ], bow: [ e, n ], y } ] } */
export function buildLandings( ferries ) {

	const parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 200 ), done = [], count = { ramps: 0, stages: 0 };
	// (The cars' first; two routes to one landing share it.)
	const all = ferries.flatMap( ( { boat, landings } ) => ( landings ?? [] ).map( one => ( { ...one, boat } ) ) ).sort( ( a, b ) => ( b.boat === 'car' ) - ( a.boat === 'car' ) );
	for ( const { boat, shore: [ x, y ], bow, y: up, foot = up, piles = [] } of all ) {

		if ( boat === 'orange' || done.some( q => Math.hypot( q[ 0 ] - bow[ 0 ], q[ 1 ] - bow[ 1 ] ) < 16 || Math.hypot( q[ 0 ] - bow[ 0 ], q[ 1 ] - bow[ 1 ] ) < 32 && boat === 'car' ) ) continue;
		done.push( bow );
		const long = Math.hypot( bow[ 0 ] - x, bow[ 1 ] - y ), c = ( bow[ 0 ] - x ) / long, s = ( bow[ 1 ] - y ) / long, here = parts.within( ( [ a, h, b ] ) => [ x + c * a - s * b, h, y + s * a + c * b ] );
		if ( boat === 'car' ) { carRamp( here, { long, y: up, foot, piles } ); count.ramps ++; } else { stage( here, { long, y: up, foot, small: boat === 'small' || boat === 'hopper' } ); count.stages ++; }

	}

	if ( ! done.length ) return null;
	const group = new Group(), solid = new Group(), cells = [];
	group.name = 'landings'; solid.name = 'landings to drive on';
	for ( const mesh of parts.meshes( steelPaint(), 'landing' ) ) {

		mesh.castShadow = mesh.receiveShadow = true;
		mesh.geometry.computeBoundingSphere();
		const { center, radius } = mesh.geometry.boundingSphere;
		cells.push( { mesh, x: center.x, z: center.z, r: radius } );
		group.add( mesh );
		const hard = new Mesh( mesh.geometry, mesh.material );
		hard.name = 'landing'; hard.visible = false;
		solid.add( hard );

	}

	return { group, solid, count, update( camera ) { for ( const { mesh, x, z, r } of cells ) mesh.visible = Math.hypot( x - camera.x, z - camera.z ) < FAR + r; } };

}
