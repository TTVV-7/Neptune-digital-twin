// The way in at the foot of an office block, a tower of flats or a walk-up (entries-plan.js says where): a glazed lobby under a
// steel, stone or concrete canopy, a timber-lined portal, a cloth awning over a double door; and the path out to the sidewalk.
// Copies of a few shapes, drawn only near by (front-kit.js); the glass is lit from inside after dark.
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import { roadGrid, roadIndex } from './build.js';
import { buildingTest } from './district.js';
import { doorsteps, planEntries } from './entries-plan.js';
import { FrontCopies, litMaterial, Shape, showCells } from './front-kit.js';
import { groundsTest } from './grounds-plan.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SEEN = TOUCH ? 130 : 300, NEAR = TOUCH ? 40 : 75;
const DARK = 0x24272a, STEEL = 0x8d9397, WOOD = 0x8a5a34, GLOW = 0xffe2b0, STONE = 0xa9a69e, EARTH = 0x3a2c20, GREENS = [ 0x3c5a2c, 0x4a6b33, 0x2f4a26 ], WHITE = 0xffffff;
const FOOT = - 0.6;

// What's seen through the glass: the sky in the top of it, and behind, dimly, a pale floor, a timber wall, a desk and lamps.
function room( lit, fine, x0, x1, y0, y1, z ) {

	const wide = x1 - x0, flat = ( a, b, lo, hi, k, hex ) => lit.face( [ [ x0 + wide * a, lo, z + k * 0.004 ], [ x0 + wide * b, lo, z + k * 0.004 ], [ x0 + wide * b, hi, z + k * 0.004 ], [ x0 + wide * a, hi, z + k * 0.004 ] ], hex ), head = Math.min( y1, 2.9 );
	flat( 0, 1, y0, y1, 0, [ 0x4b4a45, 0x64767f ] );
	flat( 0, 1, y0, y0 + 0.42, 1, [ 0x8b8678, 0x5f5b52 ] );
	if ( ! fine ) { flat( 0.2, 0.62, y0 + 0.42, head - 0.5, 2, [ 0x7a5c3c, 0x5d4a38 ] ); return; }
	flat( 0.2, 0.62, y0 + 0.42, head - 0.45, 2, [ 0x7a5c3c, 0x5d4a38 ] );
	for ( let i = 1; i < 6; i ++ ) flat( 0.2 + i * 0.07 - 0.002, 0.2 + i * 0.07 + 0.002, y0 + 0.42, head - 0.45, 3, 0x46331f );
	flat( 0.28, 0.52, y0 + 0.3, y0 + 1.05, 4, [ 0xa39c8c, 0xc9c2b2 ] );
	flat( 0.74, 0.93, y0 + 0.28, y0 + 0.62, 4, 0x39434a );
	flat( 0.74, 0.77, y0 + 0.28, y0 + 0.85, 5, 0x2c343a );
	flat( 0.78, 0.9, y0 + 1.25, y0 + 1.95, 4, 0x8d9a8a );
	if ( wide > 4 ) for ( const a of [ 0.3, 0.4, 0.5 ] ) { flat( a - 0.001, a + 0.001, head - 0.5, y1, 4, 0x26292b ); flat( a - 0.014, a + 0.014, head - 0.62, head - 0.45, 5, GLOW ); }

}
// A lobby's glass from x0 to x1, `h` high, in `bays`, with a bar across at the doors' head and the doors in its middle.
function lobby( s, lit, fine, x0, x1, h, bays, doors = 2, z = 0.1 ) {

	room( lit, fine, x0, x1, 0, h, z );
	s.own = true;
	s.block( x0, x1, FOOT, 0.06, 0, z + 0.12, STONE );
	for ( let i = 0; i <= bays; i ++ ) { const x = x0 + ( x1 - x0 ) * i / bays; s.block( x - 0.045, x + 0.045, 0, h, z, z + 0.1, DARK, { sides: fine ? 'lrf' : 'f' } ); }
	s.block( x0, x1, 2.42, 2.52, z, z + 0.1, DARK, { sides: fine ? 'btf' : 'f' } );
	s.block( x0, x1, h - 0.1, h, z, z + 0.1, DARK, { sides: 'f' } );
	for ( let k = 0; k < doors; k ++ ) {

		const x = ( k - ( doors - 1 ) / 2 ) * 1.05;
		for ( const side of [ - 1, 1 ] ) s.block( x + side * 0.5 - 0.04, x + side * 0.5 + 0.04, 0.05, 2.42, z + 0.02, z + 0.14, STEEL, { sides: fine ? 'lrf' : 'f' } );
		if ( fine ) { s.block( x - 0.5, x + 0.5, 0.06, 0.24, z + 0.02, z + 0.12, STEEL, { sides: 'f' } ); const hand = x + ( k < doors / 2 ? 0.36 : - 0.36 ); s.bar( [ hand, 0.85, z + 0.2 ], [ hand, 1.5, z + 0.2 ], 0.04, 0.04, 0xd8dbdc ); }

	}
	s.own = false;

}
// A planter with something green in it.
function planter( s, fine, x0, x1, z0, z1, h, hex = WHITE, seed = 1 ) {

	s.block( x0, x1, FOOT, h, z0, z1, hex, { sides: 'lrtfn', stone: 0.5 } );
	s.own = true;
	if ( ! fine ) { s.block( x0 + 0.08, x1 - 0.08, h, h + 0.42, z0 + 0.08, z1 - 0.08, GREENS[ 0 ], { sides: 'lrtf' } ); s.own = false; return; }
	s.block( x0 + 0.07, x1 - 0.07, h - 0.02, h + 0.01, z0 + 0.07, z1 - 0.07, EARTH, { sides: 't' } );
	const long = x1 - x0, deep = z1 - z0, many = Math.max( 1, Math.round( Math.max( long, deep ) / 0.7 ) );
	for ( let i = 0; i < many; i ++ ) { const t = ( i + 0.5 ) / many; s.leaves( long > deep ? x0 + long * t : ( x0 + x1 ) / 2, h - 0.05, long > deep ? ( z0 + z1 ) / 2 : z0 + deep * t, 0.4, 0.5, 0.24, 22, GREENS, seed + i ); }
	s.own = false;

}
// Small round lamps in the underside of a canopy.
function lamps( lit, xs, zs, y, r = 0.09 ) { for ( const x of xs ) for ( const z of zs ) lit.face( [ [ x - r, y, z - r ], [ x + r, y, z - r ], [ x + r, y, z + r ], [ x - r, y, z + r ] ], GLOW ); }

function office( s, lit, fine ) {

	for ( const q of [ s, lit ] ) q.only( 0, 1, 2 );
	lobby( s, lit, fine, - 4.5, 4.5, 4.3, 6, 2 );
	// A steel canopy hung out from the wall, and a revolving door.
	for ( const q of [ s, lit ] ) q.only( 0 );
	s.block( - 5.2, 5.2, 4.42, 4.78, 0, 2.7, WHITE, { sides: 'lrtfb' } );
	s.own = true;
	s.block( - 5.24, 5.24, 4.38, 4.46, 0, 2.74, DARK, { sides: 'lrf' } );
	s.own = false;
	lamps( lit, [ - 4, - 2, 0, 2, 4 ], [ 0.9, 2 ], 4.41 );
	if ( fine ) for ( const x of [ - 4.2, 4.2 ] ) s.bar( [ x, 4.78, 2.4 ], [ x, 6.1, 0.05 ], 0.06, 0.06, WHITE );
	planter( s, fine, - 5.7, - 4.7, 0.3, 1.3, 0.55, STONE, 3 );
	planter( s, fine, 4.7, 5.7, 0.3, 1.3, 0.55, STONE, 7 );
	// A stone frame standing out round it.
	for ( const q of [ s, lit ] ) q.only( 1 );
	for ( const k of [ - 1, 1 ] ) s.block( k < 0 ? - 5.5 : 4.5, k < 0 ? - 4.5 : 5.5, FOOT, 5.5, 0, 0.95, WHITE, { stone: 0.6 } );
	s.block( - 5.5, 5.5, 4.3, 5.5, 0, 0.95, WHITE, { sides: 'bf', stone: 0.6 } );
	s.block( - 5.6, 5.6, 5.5, 5.66, 0, 1.05, WHITE, { stone: 0.4, sides: 'lrtfb' } );
	lamps( lit, [ - 3.4, - 1.2, 1.2, 3.4 ], [ 0.55 ], 4.28 );
	for ( const x of [ - 5, 5 ] ) lit.block( x - 0.09, x + 0.09, 2.5, 3.5, 0.95, 1.07, GLOW, { sides: fine ? 'lrf' : 'f' } );
	// A deep slab on two round columns.
	for ( const q of [ s, lit ] ) q.only( 2 );
	s.block( - 5.3, 5.3, 4.4, 5.05, 0, 3.3, WHITE, { sides: 'lrtfb', stone: 0.25 } );
	for ( const x of [ - 3.9, 3.9 ] ) s.turned( x, 2.6, [ [ 0.3, FOOT ], [ 0.3, 4.42 ] ], WHITE, { sides: fine ? 10 : 5, stone: 0.25 } );
	lamps( lit, [ - 2.6, 0, 2.6 ], [ 1, 2.3 ], 4.39 );
	s.block( - 5.6, - 3.1, 0.38, 0.5, 0.45, 0.95, STONE, { sides: 'lrtfn' } );
	for ( const x of [ - 5.3, - 3.4 ] ) s.block( x - 0.12, x + 0.12, FOOT, 0.38, 0.5, 0.9, STONE );

}

function flats( s, lit, fine ) {

	for ( const q of [ s, lit ] ) q.only( 0, 1, 2 );
	lobby( s, lit, fine, - 2.7, 2.7, 3.1, 4, 2 );
	// A thin concrete slab on two slim posts, hedges either side.
	for ( const q of [ s, lit ] ) q.only( 0 );
	s.block( - 3.3, 3.3, 3.2, 3.48, 0, 3.2, WHITE, { sides: 'lrtfb', stone: 0.2 } );
	for ( const x of [ - 2.7, 2.7 ] ) s.turned( x, 2.8, [ [ 0.12, FOOT ], [ 0.12, 3.22 ] ], WHITE, { sides: fine ? 8 : 4 } );
	lamps( lit, [ - 1.4, 1.4 ], [ 0.9, 2.2 ], 3.19 );
	planter( s, fine, - 3.7, - 3, 0.3, 3, 0.5, STONE, 11 );
	planter( s, fine, 3, 3.7, 0.3, 3, 0.5, STONE, 17 );
	// A square portal lined with timber.
	for ( const q of [ s, lit ] ) q.only( 1 );
	for ( const k of [ - 1, 1 ] ) {

		s.block( k < 0 ? - 3.25 : 2.85, k < 0 ? - 2.85 : 3.25, FOOT, 3.95, 0, 1.7, WHITE );
		s.own = true;
		s.face( [ [ k * 2.84, 0, 0.1 ], [ k * 2.84, 0, 1.68 ], [ k * 2.84, 3.5, 1.68 ], [ k * 2.84, 3.5, 0.1 ] ], WOOD );
		if ( fine ) for ( let i = 1; i < 11; i ++ ) s.block( k < 0 ? - 2.84 : 2.82, k < 0 ? - 2.82 : 2.84, i * 0.32, i * 0.32 + 0.02, 0.1, 1.68, 0x5d3a20, { sides: k < 0 ? 'r' : 'l' } );
		s.own = false;

	}
	s.block( - 3.25, 3.25, 3.52, 3.95, 0, 1.7, WHITE, { sides: 'tf' } );
	s.own = true;
	s.face( [ [ - 2.85, 3.51, 0 ], [ 2.85, 3.51, 0 ], [ 2.85, 3.51, 1.69 ], [ - 2.85, 3.51, 1.69 ] ], WOOD );
	s.block( - 2.85, 2.85, 3.1, 3.51, 0.05, 0.16, WOOD, { sides: 'f' } );
	s.own = false;
	lamps( lit, [ - 1.8, 0, 1.8 ], [ 0.95 ], 3.49 );
	planter( s, fine, 3.3, 3.8, 0.2, 1.5, 0.6, STONE, 23 );
	// A sheet of glass on steel arms, between stone piers.
	for ( const q of [ s, lit ] ) q.only( 2 );
	for ( const k of [ - 1, 1 ] ) {

		s.block( k < 0 ? - 3.5 : 2.7, k < 0 ? - 2.7 : 3.5, FOOT, 3.7, 0, 0.4, WHITE, { stone: 0.5 } );
		lit.block( k * 3.1 - 0.1, k * 3.1 + 0.1, 1.9, 2.4, 0.4, 0.54, GLOW, { sides: fine ? 'lrf' : 'f' } );
		s.own = true;
		s.bar( [ k * 2.3, 3.2, 0.1 ], [ k * 2.3, 3.5, 2.5 ], 0.07, 0.12, STEEL );
		if ( fine ) s.bar( [ k * 2.3, 3.5, 2.1 ], [ k * 2.3, 4.7, 0.05 ], 0.035, 0.035, STEEL );
		s.own = false;

	}
	s.own = true;
	s.block( - 3.1, 3.1, 3.54, 3.58, 0.05, 2.65, 0x9db6ba, { sides: 'lrtfb' } );
	s.block( - 3.1, 3.1, 3.5, 3.62, 2.6, 2.68, STEEL, { sides: 'lrtfb' } );
	s.own = false;

}

function walk( s, lit, fine ) {

	for ( const q of [ s, lit ] ) q.only( 0, 1, 2 );
	room( lit, fine, - 1.25, 1.25, 0.1, 2.45, 0.07 );
	s.own = true;
	s.block( - 1.7, 1.7, FOOT, 0.12, 0, 1.3, STONE, { stone: 0.4 } );
	for ( const x of [ - 1.3, - 0.66, 0, 0.66, 1.3 ] ) s.block( x - 0.06, x + 0.06, 0.1, 2.5, 0.04, 0.14, 0xe6e3da, { sides: fine ? 'lrf' : 'f' } );
	s.block( - 1.36, 1.36, 2.42, 2.58, 0.04, 0.16, 0xe6e3da, { sides: 'btf' } );
	if ( fine ) { s.block( - 0.6, 0.6, 0.12, 0.42, 0.05, 0.12, 0xe6e3da, { sides: 'tf' } ); for ( const x of [ - 0.14, 0.14 ] ) s.bar( [ x, 0.95, 0.2 ], [ x, 1.35, 0.2 ], 0.035, 0.035, 0xb08d4c ); s.block( 1.45, 1.68, 1.15, 1.6, 0, 0.06, STEEL, { sides: 'lrtf' } ); }
	s.own = false;
	// A cloth awning with a straight valance.
	for ( const q of [ s, lit ] ) q.only( 0 );
	for ( const k of [ - 1, 1 ] ) s.face( [ [ k * 1.7, 2.62, 0.05 ], [ k * 1.7, 2.62, 1.75 ], [ k * 1.7, 3.35, 0.05 ] ], WHITE );
	s.face( [ [ - 1.7, 3.35, 0.05 ], [ 1.7, 3.35, 0.05 ], [ 1.7, 2.62, 1.75 ], [ - 1.7, 2.62, 1.75 ] ], WHITE );
	s.block( - 1.7, 1.7, 2.38, 2.63, 1.72, 1.75, WHITE, { sides: 'fn' } );
	for ( const k of [ - 1, 1 ] ) s.face( [ [ k * 1.7, 2.38, 0.05 ], [ k * 1.7, 2.38, 1.75 ], [ k * 1.7, 2.63, 1.75 ], [ k * 1.7, 2.63, 0.05 ] ], WHITE );
	planter( s, fine, - 1.86, - 1.4, 0.35, 0.85, 0.62, STONE, 31 );
	planter( s, fine, 1.4, 1.86, 0.35, 0.85, 0.62, STONE, 37 );
	// A flat slab on steel posts, with a screen of pierced blocks at one side.
	for ( const q of [ s, lit ] ) q.only( 1 );
	s.block( - 1.85, 1.85, 2.72, 2.92, 0, 2.3, WHITE, { sides: 'lrtfb' } );
	s.own = true;
	for ( const x of fine ? [ 1.65 ] : [ - 1.65, 1.65 ] ) s.turned( x, 2.1, [ [ 0.05, FOOT ], [ 0.05, 2.74 ] ], DARK, { sides: 5 } );
	if ( fine ) for ( let r = 0; r < 9; r ++ ) for ( let q = 0; q < 6; q ++ ) { const y = 0.02 + r * 0.3, z = 0.42 + q * 0.3; s.block( - 1.72, - 1.58, y, y + 0.05, z, z + 0.3, 0xd9d6cc, { sides: 'lrt' } ); s.block( - 1.72, - 1.58, y, y + 0.3, z, z + 0.05, 0xd9d6cc, { sides: 'lrfn' } ); }
	s.own = false;
	lamps( lit, [ 0 ], [ 1.1 ], 2.71, 0.14 );
	// A little gabled roof on two posts.
	for ( const q of [ s, lit ] ) q.only( 2 );
	for ( const k of [ - 1, 1 ] ) s.face( [ [ k * 1.95, 2.72, 0 ], [ k * 1.95, 2.72, 1.9 ], [ 0, 3.7, 1.9 ], [ 0, 3.7, 0 ] ], WHITE );
	s.own = true;
	s.face( [ [ - 1.7, 2.76, 1.8 ], [ 1.7, 2.76, 1.8 ], [ 0, 3.6, 1.8 ] ], 0xe2ded3 );
	s.block( - 1.75, 1.75, 2.6, 2.78, 1.66, 1.82, 0xe9e6dd, { sides: 'lrtfb' } );
	for ( const k of [ - 1, 1 ] ) s.block( k * 1.55 - 0.08, k * 1.55 + 0.08, FOOT, 2.62, 1.66, 1.82, 0xe9e6dd );
	s.own = false;
	lit.block( - 0.1, 0.1, 2.3, 2.56, 1.5, 1.66, GLOW, { sides: 'lrf' } );

}

// The lit glass of every square's, one material: main.js turns it up after dark.
let glow = null;
export const entryGlow = () => glow ??= litMaterial();

const MAKE = { office, flats, walk };
let kit = null;
// Each sort's shapes: near by and further off, and the lit part of both.
export function entryShapes() {

	return kit ??= Object.fromEntries( Object.entries( MAKE ).map( ( [ kind, make ] ) => {

		const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(), lit = new Shape(); make( s, lit, fine ); return { s: s.geometry(), lit: lit.geometry(), triangles: s.triangles + lit.triangles }; } );
		return [ kind, { near, far } ];

	} ) );

}

// What each is painted: steel and stone for offices, pale concrete for towers of flats, cloth or roofing for walk-ups.
const TINTS = { office: [ [ 0x3b4045, 0x7e858a, 0x5a4f46 ], [ 0x8f8a82, 0x6f6c6a, 0xb5ab9a, 0x55504c ], [ 0xb9b6ae, 0xa39f97, 0x8b8f92 ] ], flats: [ [ 0xc9c6bd, 0xb7b4ab, 0xd8d5cd ], [ 0xdedbd3, 0x3c4043, 0x9a958b ], [ 0xa8a094, 0x8b857c, 0x6d6862 ] ], walk: [ [ 0x1f4a34, 0x5a1c24, 0x1f3357, 0x3a3a3d, 0x7a2f22 ], [ 0xd6d3c9, 0xbfbab0, 0x8a9a94 ], [ 0x4b4741, 0x5d3b30, 0x3c4a46 ] ] };

/** @param at( e, n ) the ground's height. @returns (a part at a time) { group, update( camera ), count, paving (for grass.js), before( e, n ) whether a spot's on a doorstep or a path }, or null */
export function* entryParts( list, at ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], shapes = entryShapes(), count = {}, path = [], paving = [];
	group.name = 'ways in';
	for ( const kind of Object.keys( MAKE ) ) {

		const some = list.filter( one => one.kind === kind ), { near, far } = shapes[ kind ];
		count[ kind ] = some.length;
		if ( ! some.length ) continue;
		const shells = new FrontCopies( near.s, { plain: far.s, near: NEAR } ), lights = new FrontCopies( near.lit, { paint: entryGlow() } );
		for ( const { sort, at: [ e, n ], out: [ ox, oy ], y, seed, room } of some ) {

			const tints = TINTS[ kind ][ sort ], hex = tints[ Math.floor( seed * 977 ) % tints.length ], deep = Math.min( 1, ( room - 0.6 ) / 3.2 );
			for ( const copies of [ shells, lights ] ) copies.add( e, y + 0.03, n, Math.atan2( ox, oy ), 0, 1, 1, deep, copies === shells ? hex : WHITE, sort );
			// (The path: as far as the sidewalk, which it meets.)
			const half = kind === 'walk' ? 0.95 : 1.5, to = Math.min( room - 2.2, 16 ), steps = Math.ceil( to / 0.9 );
			if ( to > 0.5 ) paving.push( [ e + ox * to / 2, n + oy * to / 2, Math.atan2( ox, oy ), half * 2, to ] );
			if ( to > 0.5 ) for ( let k = 0; k < steps; k ++ ) { const q = ( u, t ) => { const z = to * t / steps, a = e - oy * u + ox * z, b = n + ox * u + oy * z; return [ - a, at( a, b ) + 0.09, b ]; }, c = [ q( - half, k ), q( half, k ), q( half, k + 1 ), q( - half, k + 1 ) ]; for ( const i of [ 0, 2, 1, 0, 3, 2 ] ) path.push( ...c[ i ] ); }

		}
		yield* shells.building( group, cells, 'near', SEEN );
		yield* lights.building( group, cells, false, SEEN );

	}
	if ( path.length ) {

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( path ), 3 ) );
		g.setAttribute( 'normal', new BufferAttribute( new Int8Array( path.length ).map( ( _, i ) => i % 3 === 1 ? 127 : 0 ), 3, true ) );
		const mesh = new Mesh( g, new MeshLambertMaterial( { color: 0x9f9c94 } ) );
		mesh.receiveShadow = true;
		group.add( mesh );

	}
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	return { group, count, paving, before: groundsTest( doorsteps( list ) ), update( camera ) { showCells( cells, camera ); } };

}

/**
 * Where a square's go, a part at a time: to be drawn by entryParts.
 * @param footprints build.js's; shops where the real shops' fronts are ({ at, width }); skip( e, n ) whether something else has the ground
 */
export function* placeEntries( city, footprints, at, { shops = [], skip = null, small = TOUCH } = {} ) {

	const roads = city.roads.filter( road => road[ 2 ] !== 'path' && ! road[ 3 ] && road[ 1 ] >= 5.5 );
	if ( ! roads.length ) return [];
	const nearest = roadIndex( { roads } ), onRoad = roadGrid( city ), built = buildingTest( footprints );
	const edge = ( e, n ) => { const near = nearest( e, n, 40, true ); return near ? Math.hypot( near[ 0 ] - e, near[ 1 ] - n ) - near[ 2 ] / 2 : Infinity; };
	const grid = new Map(), key = ( x, y ) => Math.floor( x / 20 ) * 65536 + Math.floor( y / 20 );
	for ( const shop of shops ) { const k = key( ...shop.at ); if ( grid.has( k ) ) grid.get( k ).push( shop ); else grid.set( k, [ shop ] ); }
	yield;
	const shop = ( e, n, margin ) => { for ( const dx of [ 0, - 20, 20 ] ) for ( const dy of [ 0, - 20, 20 ] ) for ( const { at: [ a, b ], width } of grid.get( key( e + dx, n + dy ) ) ?? [] ) if ( Math.hypot( e - a, n - b ) < width / 2 + margin ) return true; return false; };
	return yield* planEntries( footprints.map( f => f.raised || f.wet || f.parkade || f.sacred || f.trade || f.doored || f.front ? null : { ring: f.p.map( v => [ v.x, v.y ] ), style: f.style, high: f.top - f.foot, area: f.area, house: f.house } ), {
		region: city.region, edge, shop, lie: at, half: Math.max( ...city.size ) / 2 - 10, most: small ? 700 : 4000, free: ( e, n ) => ! built( e, n ) && ! onRoad( e, n, 0.2 ) && ! skip?.( e, n ),
	} );

}
