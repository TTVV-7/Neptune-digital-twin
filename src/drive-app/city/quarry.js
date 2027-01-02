import { Group, MeshBasicMaterial } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';
import { HEAP, LOADER, PLANT, TRUCK } from './quarry-plan.js';

// Quarries and gravel pits (quarry-plan.js says where): the crusher and its hopper, the screens it feeds, the belts that carry each size
// of stone out to a heap of its own, more heaps about, and the haul trucks and loaders between them.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const STEEL = 0x9aa0a0, DARK = 0x33373a, BELT = 0x26282a, TYRE = 0x232526, GLASS = 0x2b3a44, PALE = 0xd5d7d2, RAIL = 0xd8b53a, WHITE = 0xffffff;
// What's dug, in the light and damp; what the plant and the trucks are painted.
const DUG = [ [ 0x9a978f, 0x86847d ], [ 0xbfa47a, 0xa88f68 ], [ 0x5d5d60, 0x4d4d50 ], [ 0xc6c1b2, 0xb3ae9f ] ];
const PLANTS = [ 0x3f6f8f, 0xc9a02c, 0x6c7f72, 0xb9bcb6 ], TRUCKS = [ 0xe0a51f, 0xe0a51f, 0xd8d8d2, 0xcf6a24 ];

const box = ( s, x, y, z, w, h, l, hex, sides = 'lrtfn' ) => s.block( x - w / 2, x + w / 2, y, y + h, z - l / 2, z + l / 2, hex, { sides } );
const roll = k => { const v = Math.sin( k * 91.7 + 3.1 ) * 43758.5453; return v - Math.floor( v ); };

// A heap as it falls off a belt: a cone with a soft top and a rough foot, its foot well down for a slope; smooth, darker in streaks where it's damp.
function cone( s, x, z, r, h, [ light ], sides, seed = 1 ) {

	const LEVELS = sides > 10 ? [ [ 1.5, - 0.5 ], [ 1.02, 0 ], [ 0.77, 0.25 ], [ 0.5, 0.52 ], [ 0.22, 0.82 ], [ 0.07, 0.97 ] ] : [ [ 1.5, - 0.5 ], [ 1.02, 0 ], [ 0.5, 0.52 ], [ 0.1, 0.95 ] ];
	const spot = ( k, i ) => { i %= sides; const t = i / sides * Math.PI * 2, [ f, up ] = LEVELS[ k ], out = r * f * ( 1 + ( roll( seed * 17 + i ) - 0.5 ) * 0.12 + ( roll( seed * 5 + i * 7 + k * 40 ) - 0.5 ) * 0.07 ); return [ x + Math.sin( t ) * out, h * up, z + Math.cos( t ) * out ]; };
	const slant = Math.hypot( r, h ), facing = i => { const t = i % sides / sides * Math.PI * 2; return [ Math.sin( t ) * h / slant, r / slant, Math.cos( t ) * h / slant ]; }, tone = ( k, i ) => 0.84 + 0.1 * roll( seed * 3 + i % sides ) + 0.1 * roll( seed + i % sides * 13 + k * 29 ) + 0.06 * k / LEVELS.length;
	for ( let k = 0; k + 1 < LEVELS.length; k ++ ) for ( let i = 0; i < sides; i ++ ) {

		const four = [ [ k, i ], [ k, i + 1 ], [ k + 1, i + 1 ], [ k + 1, i ] ], from = s.normal.length;
		s.face( four.map( q => spot( ...q ) ), light );
		[ 0, 1, 2, 0, 2, 3 ].forEach( ( q, n ) => { const [ a, b ] = four[ q ], out = facing( b ), shade = tone( a, b ); for ( let d = 0; d < 3; d ++ ) { s.normal[ from + n * 3 + d ] = out[ d ]; s.colour[ from + n * 3 + d ] *= shade; } } );

	}
	s.face( Array.from( { length: sides }, ( _, i ) => spot( LEVELS.length - 1, i ) ), light );

}

// A belt on its frame from a to b, its sides latticed, rollers under it and a drum at each end.
function belt( s, a, b, fine ) {

	const dx = b[ 0 ] - a[ 0 ], dz = b[ 2 ] - a[ 2 ], l = Math.hypot( dx, dz ), ax = dz / l, az = - dx / l, n = Math.max( 3, Math.round( l / ( fine ? 2.4 : 5 ) ) );
	const on = ( t, side, up ) => [ a[ 0 ] + dx * t + ax * side, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t + up, a[ 2 ] + dz * t + az * side ];
	s.own = false;
	for ( const side of [ - 0.75, 0.75 ] ) {

		s.bar( on( 0, side, 0 ), on( 1, side, 0 ), 0.12, 0.16, WHITE );
		s.bar( on( 0.04, side, - 0.8 ), on( 0.94, side, - 0.8 ), 0.1, 0.12, WHITE );
		for ( let i = 0; i < n; i ++ ) { s.angle( on( i / n, side, i % 2 ? 0 : - 0.8 ), on( ( i + 1 ) / n, side, i % 2 ? - 0.8 : 0 ), 0.07, 0.07, WHITE ); if ( fine ) s.angle( on( i / n, side, - 0.8 ), on( i / n, side, 0 ), 0.07, 0.07, WHITE ); }

	}
	s.own = true;
	// (The belt dips in its middle and has stone on it.)
	for ( const [ p, q, up, vp ] of [ [ - 0.62, - 0.22, 0.28, 0.12 ], [ - 0.22, 0.22, 0.12, 0.12 ], [ 0.22, 0.62, 0.12, 0.28 ] ] ) s.face( [ on( 0, p, up ), on( 0, q, vp ), on( 1, q, vp ), on( 1, p, up ) ], BELT );
	s.face( [ on( 0, - 0.55, - 0.3 ), on( 0, 0.55, - 0.3 ), on( 1, 0.55, - 0.3 ), on( 1, - 0.55, - 0.3 ) ], BELT );
	for ( const t of [ 0, 1 ] ) s.bar( on( t, - 0.7, - 0.06 ), on( t, 0.7, - 0.06 ), 0.42, 0.42, DARK );

}

// A wheel, its axle across (x): a drum with a hub on its outer side.
function wheel( s, x, y, z, r, w, sides, hub = PALE ) {

	const at = ( k, f = 1 ) => { const t = ( k + 0.5 ) / sides * Math.PI * 2; return [ y + Math.cos( t ) * r * f, z + Math.sin( t ) * r * f ]; };
	for ( let k = 0; k < sides; k ++ ) { const p = at( k ), q = at( k + 1 ); s.face( [ [ x - w / 2, ...p ], [ x + w / 2, ...p ], [ x + w / 2, ...q ], [ x - w / 2, ...q ] ], TYRE ); }
	for ( const side of [ - 1, 1 ] ) { s.face( Array.from( { length: sides }, ( _, k ) => [ x + side * w / 2, ...at( k ) ] ), TYRE ); if ( Math.sign( x ) === side || ! x ) s.face( Array.from( { length: sides }, ( _, k ) => [ x + side * ( w / 2 + 0.03 ), ...at( k, 0.5 ) ] ), hub ); }

}

// Where the plant's three belts go: the way each points from the screens, and where its heap stands.
const ARMS = [ - 1.25, 0, 1.25 ], HEAPS = 28.5;

// The plant, its crusher behind ( - z ), the screens at its middle, the belts fanned out ahead.
function plant( fine, dug ) {

	const s = new Shape(), sides = fine ? 14 : 8;
	// The crusher on its legs, the hopper over it that a loader tips into, its motor at one side.
	s.own = false;
	for ( const x of [ - 1.7, 1.7 ] ) for ( const z of [ - 33.4, - 27.6 ] ) box( s, x, - 5, z, 0.35, 6.4, 0.35, WHITE );
	box( s, 0, 1.4, - 30.5, 3.9, 0.45, 7.4, WHITE, 'lrtbfn' );
	box( s, 0, 1.85, - 28.6, 2.5, 1.9, 2.6, WHITE );
	for ( const [ p, q ] of [ [ [ - 1.3, - 34 ], [ 1.3, - 34 ] ], [ [ 1.3, - 34 ], [ 1.3, - 30 ] ], [ [ 1.3, - 30 ], [ - 1.3, - 30 ] ], [ [ - 1.3, - 30 ], [ - 1.3, - 34 ] ] ] ) { const out = ( [ x, z ] ) => [ x * 1.9, 4.5, - 32 + ( z + 32 ) * 1.35 ]; s.face( [ [ p[ 0 ], 1.85, p[ 1 ] ], [ q[ 0 ], 1.85, q[ 1 ] ], out( q ), out( p ) ], WHITE ); }
	s.own = true;
	s.face( [ [ - 2.2, 4.05, - 34.4 ], [ - 2.2, 4.05, - 29.6 ], [ 2.2, 4.05, - 29.6 ], [ 2.2, 4.05, - 34.4 ] ], dug[ 1 ] );
	for ( const x of [ - 1.45, 1.45 ] ) for ( let k = 0, n = fine ? 12 : 6; k < n; k ++ ) { const at = i => { const t = i / n * Math.PI * 2; return [ 2.8 + Math.cos( t ) * 0.95, - 28.6 + Math.sin( t ) * 0.95 ]; }; s.face( [ [ x, 2.8, - 28.6 ], [ x, ...at( k ) ], [ x, ...at( k + 1 ) ] ], DARK ); }
	// Up to the screens: a steel tower, three sloping decks in it, stairs up its side and a rail round its top.
	belt( s, [ 0, 0.9, - 26.4 ], [ 0, 10.6, - 1.2 ], fine );
	for ( const [ z, y ] of [ [ - 12, 5.6 ], [ - 19, 2.9 ] ] ) for ( const x of [ - 0.75, 0.75 ] ) { s.own = false; s.bar( [ x * 1.9, - 5, z ], [ x, y, z ], 0.18, 0.18, WHITE ); }
	for ( const x of [ - 2.6, 2.6 ] ) for ( const z of [ - 3, 3 ] ) box( s, x, - 5, z, 0.34, 13.4, 0.34, WHITE );
	for ( const y of [ 3.6, 8.1 ] ) { for ( const x of [ - 2.6, 2.6 ] ) box( s, x, y, 0, 0.26, 0.34, 6, WHITE, 'lrtb' ); for ( const z of [ - 3, 3 ] ) box( s, 0, y, z, 5.2, 0.34, 0.26, WHITE, 'fntb' ); }
	for ( const x of [ - 2.6, 2.6 ] ) { s.bar( [ x, 0, - 3 ], [ x, 3.6, 3 ], 0.14, 0.14, WHITE ); if ( fine ) s.bar( [ x, 0, 3 ], [ x, 3.6, - 3 ], 0.14, 0.14, WHITE ); }
	s.own = true;
	box( s, 0, 8.44, 0, 6.4, 0.1, 7.2, STEEL, 'lrtbfn' );
	s.own = false;
	for ( const [ y, h ] of [ [ 5.1, 0.7 ], [ 6.1, 0.7 ], [ 7.1, 0.7 ] ] ) for ( const x of [ - 1.9, 1.9 ] ) s.face( [ [ x, y + 0.5, - 3.4 ], [ x, y - 0.5, 3.6 ], [ x, y - 0.5 + h, 3.6 ], [ x, y + 0.5 + h, - 3.4 ] ], WHITE );
	s.own = true;
	for ( const y of [ 5.3, 6.3, 7.3 ] ) s.face( [ [ - 1.9, y + 0.5, - 3.4 ], [ 1.9, y + 0.5, - 3.4 ], [ 1.9, y - 0.5, 3.6 ], [ - 1.9, y - 0.5, 3.6 ] ], dug[ 0 ] );
	// (The head box the belt tips into, and the bins under that let it out onto the belts.)
	box( s, 0, 8.54, - 0.4, 2.4, 2.9, 2.8, 0xb7bab4 );
	for ( const [ a, b, c, d ] of [ [ - 2.2, - 2.6, 2.2, - 2.6 ], [ 2.2, - 2.6, 2.2, 2.6 ], [ 2.2, 2.6, - 2.2, 2.6 ], [ - 2.2, 2.6, - 2.2, - 2.6 ] ] ) s.face( [ [ a * 0.35, 2.1, b * 0.35 ], [ c * 0.35, 2.1, d * 0.35 ], [ c, 4.3, d ], [ a, 4.3, b ] ], STEEL );
	for ( const y of fine ? [ 9.05, 9.6 ] : [ 9.6 ] ) for ( const [ p, q ] of [ [ [ - 3.1, - 3.5 ], [ - 3.1, 3.5 ] ], [ [ - 3.1, 3.5 ], [ 3.1, 3.5 ] ], [ [ 3.1, 3.5 ], [ 3.1, - 3.5 ] ] ] ) s.bar( [ p[ 0 ], y, p[ 1 ] ], [ q[ 0 ], y, q[ 1 ] ], 0.06, 0.06, RAIL );
	for ( const x of [ - 3.1, 3.1 ] ) for ( const z of fine ? [ - 3.5, - 1.2, 1.2, 3.5 ] : [ - 3.5, 3.5 ] ) s.angle( [ x, 8.5, z ], [ x, 9.6, z ], 0.06, 0.06, RAIL );
	for ( const [ x, z0, z1, y0, y1 ] of [ [ 3.7, 3.4, - 3.2, 0, 4.2 ], [ 4.7, - 3.2, 3.2, 4.2, 8.5 ] ] ) {

		for ( const side of [ - 0.42, 0.42 ] ) { s.bar( [ x + side, y0, z0 ], [ x + side, y1, z1 ], 0.07, 0.25, STEEL ); s.bar( [ x + side, y0 + 1, z0 ], [ x + side, y1 + 1, z1 ], 0.05, 0.05, RAIL ); }
		for ( let i = 0, n = fine ? 14 : 5; i < n; i ++ ) { const t = ( i + 0.5 ) / n, y = y0 + ( y1 - y0 ) * t, z = z0 + ( z1 - z0 ) * t; s.face( [ [ x - 0.42, y, z - 0.14 ], [ x + 0.42, y, z - 0.14 ], [ x + 0.42, y, z + 0.14 ], [ x - 0.42, y, z + 0.14 ] ], STEEL ); }

	}
	box( s, 4.2, 4.1, - 3.8, 2.1, 0.1, 1.2, STEEL, 'lrtbfn' ); box( s, 4.9, 8.44, 3.5, 3.4, 0.1, 1, STEEL, 'lrtbfn' );
	for ( const x of [ 3.3, 5.1 ] ) box( s, x, - 5, - 4.2, 0.14, 9.1, 0.14, STEEL );
	// The belts out to their heaps, each on a pair of raking legs with wheels under.
	ARMS.forEach( ( a, k ) => {

		const ux = Math.sin( a ), uz = Math.cos( a ), on = ( r, side, y ) => [ ux * r + uz * side, y, uz * r - ux * side ], foot = 2.1, head = 9.2 - k * 0.5, r0 = 1.4, r1 = 26.6, high = r => foot + ( head - foot ) * ( r - r0 ) / ( r1 - r0 );
		belt( s, on( r0, 0, foot ), on( r1, 0, head ), fine );
		for ( const side of [ - 1, 1 ] ) { s.own = false; s.bar( on( 13, side * 1.5, - 0.2 ), on( 18.5, side * 0.75, high( 18.5 ) - 0.85 ), 0.16, 0.16, WHITE ); s.bar( on( 13, side * 1.5, 0.5 ), on( 10, side * 0.75, high( 10 ) - 0.85 ), 0.13, 0.13, WHITE ); }
		s.own = false; s.bar( on( 13, - 1.9, 0.5 ), on( 13, 1.9, 0.5 ), 0.2, 0.2, WHITE );
		s.own = true;
		for ( const side of [ - 1.9, 1.9 ] ) { const n = fine ? 9 : 6, at = i => { const t = i / n * Math.PI * 2; return [ 13 + Math.sin( t ) * 0.55, 0.5 + Math.cos( t ) * 0.55 ]; }; for ( const w of [ - 0.16, 0.16 ] ) s.face( Array.from( { length: n }, ( _, i ) => on( at( i )[ 0 ], side + w, at( i )[ 1 ] ) ), TYRE ); for ( let i = 0; i < n; i ++ ) { const p = at( i ), q = at( i + 1 ); s.face( [ on( p[ 0 ], side - 0.16, p[ 1 ] ), on( p[ 0 ], side + 0.16, p[ 1 ] ), on( q[ 0 ], side + 0.16, q[ 1 ] ), on( q[ 0 ], side - 0.16, q[ 1 ] ) ], TYRE ); } }
		s.bar( on( 13, 0, - 4.5 ), on( 13, 0, - 0.04 ), 3.2, 3.2, 0xa8a59b ); s.face( [ on( 11.4, - 1.6, - 0.04 ), on( 14.6, - 1.6, - 0.04 ), on( 14.6, 1.6, - 0.04 ), on( 11.4, 1.6, - 0.04 ) ], 0xa8a59b );
		cone( s, ux * HEAPS, uz * HEAPS, 9.2 - k * 0.5, head - 1.6, k === 1 ? dug.map( h => h - 0x0c0c0c ) : dug, sides, k + 2 );

	} );
	// The cabin that runs it, up on a steel box with a window all round, and the generator's.
	box( s, - 7.5, - 4, - 12, 3.1, 4.05, 6.8, 0xa8a59b ); box( s, - 7.5, 0.05, - 12, 2.5, 2.55, 6.1, 0x5f7583 );
	box( s, - 7.5, 2.6, - 11, 2.4, 2.5, 3.4, PALE ); box( s, - 7.5, 3.5, - 11, 2.46, 1.05, 3.46, GLASS, 'lrfn' ); box( s, - 7.5, 5.1, - 11, 2.7, 0.14, 3.7, STEEL, 'lrtbfn' );
	box( s, 7.5, - 4, - 13, 3.1, 4.05, 6.8, 0xa8a59b ); box( s, 7.5, 0.05, - 13, 2.5, 2.65, 6.1, 0xc7c9c2 ); box( s, 7.5, 2.7, - 15, 0.3, 1.1, 0.3, DARK );
	if ( fine ) for ( const z of [ - 15.2, - 13.9, - 12.6, - 11.3 ] ) for ( const x of [ 6.22, 8.78 ] ) s.face( [ [ x, 0.8, z ], [ x, 0.8, z + 1 ], [ x, 2.2, z + 1 ], [ x, 2.2, z ] ], 0x8d918c );
	const g = s.geometry();
	g.userData.triangles = s.triangles;
	return g;

}

const heapShape = ( fine, dug ) => { const s = new Shape(); s.own = true; cone( s, 0, 0, 8, 5.4, dug, fine ? 15 : 9, 5 ); const g = s.geometry(); g.userData.triangles = s.triangles; return g; };

// A rigid haul truck, looking down +z: the steep-sided body with its lip out over the cab, six tall tyres, the ladder up its nose.
function truck( fine, dug ) {

	const s = new Shape(), sides = fine ? 14 : 8;
	s.own = true;
	for ( const x of [ - 1.75, 1.75 ] ) { wheel( s, x, 1, 2.5, 1, 0.75, sides, RAIL ); wheel( s, x, 1, - 1.9, 1, 1.15, sides, RAIL ); }
	box( s, 0, 0.9, 0.3, 1.5, 0.7, 7.6, DARK, 'lrtbfn' );
	s.own = false;
	box( s, 0, 1.2, 3.75, 3.9, 1.15, 1, WHITE, 'lrtbfn' );
	box( s, 0, 2.35, 3, 4.2, 0.2, 2.5, WHITE, 'lrtbfn' );
	box( s, 1.05, 2.55, 2.95, 1.6, 1.5, 1.7, WHITE );
	// (The body: its floor slopes up to the back, its front wall leans, a canopy off it over the cab.)
	const floor = [ [ 1.65, 1.85 ], [ - 4.4, 2.5 ] ], top = [ [ 2.05, 3.75 ], [ - 4.5, 3.55 ] ];
	for ( const x of [ - 2.1, 2.1 ] ) { s.face( [ [ x * 0.85, floor[ 0 ][ 1 ], floor[ 0 ][ 0 ] ], [ x * 0.85, floor[ 1 ][ 1 ], floor[ 1 ][ 0 ] ], [ x, top[ 1 ][ 1 ], top[ 1 ][ 0 ] ], [ x, top[ 0 ][ 1 ], top[ 0 ][ 0 ] ] ], WHITE ); if ( fine ) for ( let i = 0; i < 5; i ++ ) { const z = 1.1 - i * 1.15; s.bar( [ x * 0.88, 2.15 + i * 0.08, z ], [ x * 1.02, 3.6, z ], 0.16, 0.14, WHITE ); } s.bar( [ x, 3.75, 2.05 ], [ x, 3.55, - 4.5 ], 0.2, 0.16, WHITE ); }
	s.face( [ [ - 1.78, 1.85, 1.65 ], [ 1.78, 1.85, 1.65 ], [ 2.1, 3.75, 2.05 ], [ - 2.1, 3.75, 2.05 ] ], WHITE );
	s.face( [ [ - 1.78, 1.85, 1.65 ], [ 1.78, 1.85, 1.65 ], [ 1.78, 2.5, - 4.4 ], [ - 1.78, 2.5, - 4.4 ] ], WHITE );
	s.block( - 2.1, 2.1, 4.2, 4.32, 1.9, 4.3, WHITE, { sides: 'lrtbfn' } ); s.face( [ [ - 2.1, 3.75, 2.05 ], [ 2.1, 3.75, 2.05 ], [ 2.1, 4.2, 2.05 ], [ - 2.1, 4.2, 2.05 ] ], WHITE );
	s.own = true;
	box( s, 1.05, 3.05, 2.95, 1.66, 0.8, 1.76, GLASS, 'lrfn' );
	box( s, 0, 1.4, 4.27, 2, 0.75, 0.06, DARK, 'f' );
	for ( const x of [ - 1.5, 1.5 ] ) box( s, x, 1.45, 4.27, 0.5, 0.3, 0.05, 0xf3efdc, 'f' );
	if ( fine ) { for ( const x of [ - 2, - 1.2 ] ) s.bar( [ x, 0.6, 4.45 ], [ x, 3.3, 4.2 ], 0.05, 0.05, RAIL ); s.bar( [ - 2, 3.35, 4.2 ], [ 0.1, 3.35, 4.2 ], 0.05, 0.05, RAIL ); for ( let y = 0.8; y < 2.4; y += 0.32 ) s.bar( [ - 2, y, 4.42 ], [ - 1.2, y, 4.42 ], 0.06, 0.06, RAIL ); }
	// (And its load.)
	for ( const [ a, b ] of [ [ [ - 2, 3.55, 1.9 ], [ 2, 3.55, 1.9 ] ], [ [ 2, 3.55, 1.9 ], [ 2, 3.4, - 3.9 ] ], [ [ 2, 3.4, - 3.9 ], [ - 2, 3.4, - 3.9 ] ], [ [ - 2, 3.4, - 3.9 ], [ - 2, 3.55, 1.9 ] ] ] ) s.face( [ a, b, [ 0, 4.5, - 0.6 ] ], dug[ 0 ] );
	const g = s.geometry();
	g.userData.triangles = s.triangles;
	return g;

}

// A wheeled loader, looking down +z at its heap, its bucket low and full.
function loader( fine, dug ) {

	const s = new Shape(), sides = fine ? 14 : 8;
	s.own = true;
	for ( const x of [ - 1.15, 1.15 ] ) for ( const z of [ - 1.75, 1.6 ] ) wheel( s, x, 0.9, z, 0.9, 0.7, sides, RAIL );
	box( s, 0, 0.75, 0, 1.3, 0.6, 5, DARK, 'lrtbfn' );
	s.own = false;
	box( s, 0, 1.3, - 2.3, 2, 1.25, 2.6, WHITE, 'lrtbfn' ); box( s, 0, 0.8, - 3.75, 2.4, 1.1, 0.5, WHITE, 'lrtbfn' );
	box( s, 0, 1.3, 1.4, 1.2, 0.9, 1.3, WHITE, 'lrtbfn' ); box( s, 0, 3.35, - 0.3, 1.75, 0.16, 1.9, WHITE, 'lrtbfn' );
	for ( const x of [ - 0.5, 0.5 ] ) { s.bar( [ x, 2.05, 1.3 ], [ x, 0.9, 3.5 ], 0.2, 0.4, WHITE ); }
	for ( const x of [ - 1.2, 1.2 ] ) for ( const z of [ - 1.75, 1.6 ] ) s.block( x - 0.4, x + 0.4, 1.86, 1.95, z - 0.85, z + 0.85, WHITE, { sides: 'lrtbfn' } );
	s.own = true;
	box( s, 0, 1.9, - 0.3, 1.55, 1.45, 1.6, GLASS ); for ( const x of [ - 0.78, 0.78 ] ) for ( const z of [ - 1.1, 0.5 ] ) box( s, x, 1.9, z, 0.1, 1.46, 0.1, DARK );
	s.bar( [ 0, 1.9, 1.6 ], [ 0, 1.5, 3.3 ], 0.16, 0.3, DARK ); box( s, 0.6, 2.55, - 2.6, 0.16, 0.8, 0.16, DARK );
	const lip = [ [ 1.45, 3.55 ], [ 0.35, 3.45 ], [ 0.12, 3.8 ], [ 0.12, 4.75 ] ];
	for ( let i = 0; i < 3; i ++ ) s.face( [ [ - 1.45, ...lip[ i ] ], [ 1.45, ...lip[ i ] ], [ 1.45, ...lip[ i + 1 ] ], [ - 1.45, ...lip[ i + 1 ] ] ], 0x55585a );
	for ( const x of [ - 1.45, 1.45 ] ) s.face( [ ...lip.map( q => [ x, ...q ] ), [ x, 0.7, 4.5 ] ], 0x55585a );
	s.face( [ [ - 1.4, 1.35, 3.6 ], [ 1.4, 1.35, 3.6 ], [ 1.4, 0.25, 4.7 ], [ - 1.4, 0.25, 4.7 ] ], dug[ 0 ] );
	const g = s.geometry();
	g.userData.triangles = s.triangles;
	return g;

}

const made = new Map(), once = ( key, make ) => made.get( key ) ?? made.set( key, make() ).get( key );
const MAKE = { [ PLANT ]: plant, [ HEAP ]: heapShape, [ TRUCK ]: truck, [ LOADER ]: loader };
const shapeOf = ( what, dug ) => ( { near: once( `${ what }/${ dug }`, () => MAKE[ what ]( ! TOUCH, DUG[ dug ] ) ), far: once( `${ what }/${ dug }/far`, () => MAKE[ what ]( false, DUG[ dug ] ) ) } );
/** One of each, to look at. */
export const quarryShapes = ( dug = 0 ) => ( { plant: shapeOf( PLANT, dug ), heap: shapeOf( HEAP, dug ), truck: shapeOf( TRUCK, dug ), loader: shapeOf( LOADER, dug ) } );

/** @param list planQuarries()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, solid, count, update( camera ) }, or null */
export function* quarryParts( list, at ) {

	if ( ! list?.length ) return null;
	const group = new Group(), cells = [], solid = new Solid(), count = { plants: 0, heaps: 0, trucks: 0, loaders: 0 }, copies = new Map();
	group.name = 'quarries';
	for ( const [ x, y, turn, what, pick, dug ] of list ) {

		const e = x / 10, n = y / 10, heading = turn / 100, dir = { x: Math.sin( heading ), y: Math.cos( heading ) }, spot = ( l, s ) => [ e + dir.x * l + dir.y * s, n + dir.y * l - dir.x * s ];
		const feet = ( what === PLANT ? [ [ 0, 0 ], [ - 30, 0 ], [ 28, 0 ], [ 9, 27 ], [ 9, - 27 ] ] : what === HEAP ? [ [ 0, 0 ], [ 7, 0 ], [ - 7, 0 ], [ 0, 7 ], [ 0, - 7 ] ] : [ [ 3, 1.5 ], [ 3, - 1.5 ], [ - 3, 1.5 ], [ - 3, - 1.5 ] ] ).map( q => at( ...spot( ...q ) ) ), high = Math.max( ...feet ), mean = feet.reduce( ( sum, h ) => sum + h, 0 ) / feet.length;
		if ( high - Math.min( ...feet ) > ( what === PLANT ? 4.5 : what === HEAP ? 4.5 : 1.6 ) ) continue;
		const key = `${ what }/${ dug }`, k = copies.get( key ) ?? copies.set( key, new FrontCopies( shapeOf( what, dug ).near, { plain: shapeOf( what, dug ).far, near: what === PLANT ? 160 : 90 } ) ).get( key );
		const size = what === HEAP ? 0.8 + 0.45 * ( pick % 10 ) / 9 : what === TRUCK ? 1.12 : 1, foot = what === PLANT ? mean : what === HEAP ? mean : ( high + mean ) / 2;
		k.add( e, foot, n, heading, 0, size, size, size, what === PLANT ? PLANTS[ pick % PLANTS.length ] : TRUCKS[ Math.floor( pick / 7 ) % TRUCKS.length ] );
		const block = ( l, s, tall, long, wide, way = dir ) => solid.box( ...spot( l, s ), foot - 2, foot + tall, way, long, wide, 0xffffff );
		if ( what === PLANT ) {

			block( - 30.5, 0, 4.4, 4, 2.2 ); block( 0, 0, 8.5, 3.2, 3 ); block( - 12, - 7.5, 5, 3.05, 1.25 ); block( - 12.5, 7.5, 3, 3.3, 1.25 );
			for ( const a of ARMS ) { const way = { x: Math.sin( heading + a ), y: Math.cos( heading + a ) }; for ( const [ half, tall ] of [ [ 5.6, 2.5 ], [ 2.8, 5 ] ] ) solid.box( e + way.x * HEAPS, n + way.y * HEAPS, foot - 2, foot + tall, way, half, half, 0xffffff ); solid.box( e + way.x * 13, n + way.y * 13, foot - 1, foot + 4, way, 0.5, 2, 0xffffff ); }
			count.plants ++;

		} else if ( what === HEAP ) { block( 0, 0, 1.8 * size, 5 * size, 5 * size ); block( 0, 0, 3.8 * size, 2.3 * size, 2.3 * size ); count.heaps ++; }
		else if ( what === TRUCK ) { block( 0, 0, 4 * size, 4.4 * size, 2.1 * size ); count.trucks ++; }
		else { block( 0, 0, 3.3, 4.2, 1.4 ); count.loaders ++; }
		yield;

	}
	if ( ! copies.size ) return null;
	for ( const k of copies.values() ) yield* k.building( group, cells, 'near', TOUCH ? 800 : 1600 );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, clear: true } );
	const hard = new Group(), walls = solid.mesh( new MeshBasicMaterial(), 'quarries' );
	hard.name = 'quarries'; walls.visible = false; hard.add( walls );
	return { group, solid: hard, count, update( camera ) { showCells( cells, camera ); } };

}
