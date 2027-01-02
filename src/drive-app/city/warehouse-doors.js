// The doors of warehouses and works sheds (warehouse-doors-plan.js says where): truck docks in their black pads, with bumpers, a
// number and a lamp over each; roll-up doors between bollards; small works' units; a glazed corner for the offices; side doors.
// Copies of a few shapes, drawn only near by (front-kit.js); the lamps and the offices' glass are lit after dark.
import { Group } from 'three';
import { roadGrid, roadIndex } from './build.js';
import { buildingTest } from './district.js';
import { entryGlow } from './entries.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';
import { isWarehouse, planWarehouseDoors } from './warehouse-doors-plan.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SEEN = TOUCH ? 150 : 340, NEAR = TOUCH ? 40 : 80, FOOT = - 0.5;
const WHITE = 0xffffff, DARK = 0x24272a, RUBBER = 0x1c1d1f, PAD = 0x2b2d30, STEEL = 0x8d9397, YELLOW = 0xe3b32c, GLOW = 0xffe9c4, GLASS = [ 0x3f4b52, 0x7390a0 ], GAP = 0x6b7074, CONCRETE = 0xa7a49c;
// Doors' colours, a building's all one: mostly white and grey.
const PAINTS = [ 0xf1f1ee, 0xe4e5e3, 0xcfd3d4, 0xf1f1ee, 0xb9c0c4, 0x9aa7b0, 0x5d7f9c, 0xe9e3d3, 0x6f8a76, 0xa05a48 ];
// A dock's number, in strokes of a clock's seven: top, its two sides, middle, its two sides, foot.
const STROKES = [ 0b1110111, 0b0100100, 0b1011101, 0b1101101, 0b0101110, 0b1101011 ];

// A door of panels from x0 to x1 and y0 to y1, its face `z` out from the wall, a dark line at each joint, and windows along one.
function panels( s, fine, x0, x1, y0, y1, z, many, lights = null ) {

	if ( ! fine ) { s.face( [ [ x0, y0, z ], [ x1, y0, z ], [ x1, y1, z ], [ x0, y1, z ] ], WHITE, 0.3 ); return; }
	const high = ( y1 - y0 ) / many;
	for ( let i = 0; i < many; i ++ ) s.face( [ [ x0, y0 + high * i, z ], [ x1, y0 + high * i, z ], [ x1, y0 + high * ( i + 1 ) - 0.03, z ], [ x0, y0 + high * ( i + 1 ) - 0.03, z ] ], [ 0xffffff, 0xeeeeee ], 0.3 );
	s.own = true;
	s.face( [ [ x0, y0, z - 0.012 ], [ x1, y0, z - 0.012 ], [ x1, y1, z - 0.012 ], [ x0, y1, z - 0.012 ] ], GAP );
	if ( lights !== null ) { const y = y0 + high * ( lights + 0.28 ), wide = ( x1 - x0 ) / 4; for ( let i = 0; i < 4; i ++ ) { const a = x0 + wide * ( i + 0.2 ), b = a + wide * 0.6; s.face( [ [ a, y, z + 0.008 ], [ b, y, z + 0.008 ], [ b, y + high * 0.45, z + 0.008 ], [ a, y + high * 0.45, z + 0.008 ] ], [ 0x39434a, 0x5d717d ] ); } }
	s.own = false;

}
// A lamp on the wall, its face down and out.
function lamp( s, lit, x, y ) {

	s.own = true; s.block( x - 0.17, x + 0.17, y, y + 0.2, 0, 0.2, DARK, { sides: 'lrtf' } ); s.own = false;
	lit.block( x - 0.14, x + 0.14, y - 0.05, y, 0.02, 0.19, GLOW, { sides: 'lrfb' } );

}
function bollard( s, x, z ) { s.own = true; s.turned( x, z, [ [ 0.09, FOOT ], [ 0.09, 1.02 ], [ 0, 1.09 ] ], YELLOW ); s.own = false; }
// A steel door, 0.95 m by 2.1, at `x`, its foot `y` up.
function steelDoor( s, fine, x, hex = 0x6c7a84, y = 0.04 ) {

	s.own = true;
	s.block( x - 0.54, x + 0.54, y, y + 2.2, 0, 0.06, 0xd6d8d7, { sides: fine ? 'lrtf' : 'f' } );
	s.face( [ [ x - 0.47, y, 0.07 ], [ x + 0.47, y, 0.07 ], [ x + 0.47, y + 2.12, 0.07 ], [ x - 0.47, y + 2.12, 0.07 ] ], hex );
	if ( fine ) { s.block( x + 0.32, x + 0.4, y + 0.98, y + 1.12, 0.07, 0.14, STEEL, { sides: 'lrtf' } ); s.face( [ [ x - 0.25, y + 1.4, 0.078 ], [ x + 0.05, y + 1.4, 0.078 ], [ x + 0.05, y + 1.85, 0.078 ], [ x - 0.25, y + 1.85, 0.078 ] ], GLASS ); }
	s.block( x - 0.75, x + 0.75, FOOT, y, 0, 0.9, CONCRETE, { sides: 'lrtf', stone: 0.4 } );
	s.own = false;

}

const MAKE = {
	// (Its sill 1.2 m up, at a trailer's floor. Sorts 0 to 5: its number, and a pad of foam or a deeper hood of cloth.)
	dock( s, lit, fine ) {

		s.only(); lit.only();
		panels( s, fine, - 1.25, 1.25, 1.2, 3.95, 0.05, 5, 3 );
		s.own = true;
		// The pads round it, the leveller's lip, and bumpers at its foot.
		for ( const k of [ - 1, 1 ] ) { s.only( 0, 1, 2 ); s.block( k < 0 ? - 1.62 : 1.25, k < 0 ? - 1.25 : 1.62, 1.1, 4.3, 0, 0.3, PAD, { sides: 'lrf' } ); if ( fine ) for ( const y of [ 1.9, 2.7, 3.5 ] ) s.block( k < 0 ? - 1.64 : 1.25, k < 0 ? - 1.25 : 1.64, y, y + 0.09, 0.3, 0.31, YELLOW, { sides: 'f' } ); s.only( 3, 4, 5 ); s.block( k < 0 ? - 1.7 : 1.5, k < 0 ? - 1.5 : 1.7, 1.1, 4.45, 0, 0.62, PAD, { sides: 'lrf' } ); }
		s.only( 0, 1, 2 ); s.block( - 1.62, 1.62, 3.92, 4.35, 0, 0.34, PAD, { sides: 'lrtfb' } );
		s.only( 3, 4, 5 ); s.face( [ [ - 1.7, 4.3, 0.64 ], [ 1.7, 4.3, 0.64 ], [ 1.7, 4.62, 0 ], [ - 1.7, 4.62, 0 ] ], 0x3a3d40 ); s.block( - 1.7, 1.7, 3.85, 4.3, 0.58, 0.64, PAD, { sides: 'fnb' } );
		s.only();
		s.block( - 1.25, 1.25, 1.02, 1.2, 0, 0.14, STEEL, { sides: 'tf' } );
		s.block( - 1.25, 1.25, FOOT, 1.02, 0, 0.03, 0x53575a, { sides: 'f' } );
		for ( const k of [ - 1, 1 ] ) s.block( k * 0.95 - 0.14, k * 0.95 + 0.14, 0.72, 1.1, 0, 0.2, RUBBER, { sides: 'lrtf' } );
		if ( fine ) STROKES.forEach( ( on, k ) => {

			s.only( k ); s.block( - 0.26, 0.26, 4.72, 5.38 - 0.06, 0, 0.03, WHITE, { sides: 'f' } );
			const bar = ( x0, x1, y0, y1 ) => s.face( [ [ x0, y0, 0.04 ], [ x1, y0, 0.04 ], [ x1, y1, 0.04 ], [ x0, y1, 0.04 ] ], DARK );
			if ( on & 1 ) bar( - 0.12, 0.12, 5.17, 5.23 );
			if ( on & 2 ) bar( - 0.14, - 0.07, 5.02, 5.23 );
			if ( on & 4 ) bar( 0.07, 0.14, 5.02, 5.23 );
			if ( on & 8 ) bar( - 0.12, 0.12, 4.99, 5.05 );
			if ( on & 16 ) bar( - 0.14, - 0.07, 4.81, 5.02 );
			if ( on & 32 ) bar( 0.07, 0.14, 4.81, 5.02 );
			if ( on & 64 ) bar( - 0.12, 0.12, 4.81, 4.87 );

		} );
		s.only(); s.own = false;
		if ( fine ) lamp( s, lit, 2.02, 4.1 );

	},
	// (At the ground: 0 shut, 1 up, with the dim inside to be seen.)
	roll( s, lit, fine ) {

		s.only( 0 ); panels( s, fine, - 1.8, 1.8, 0.02, 3.3, 0.05, 6, 3 );
		s.only( 1 ); panels( s, fine, - 1.8, 1.8, 2.75, 3.3, 0.05, 1 );
		s.own = true;
		s.face( [ [ - 1.8, 0.02, 0.03 ], [ 1.8, 0.02, 0.03 ], [ 1.8, 2.75, 0.03 ], [ - 1.8, 2.75, 0.03 ] ], [ 0x3b3a37, 0x191a1b ] );
		// (What's in there: racks with boxes on, a stripe of floor.)
		if ( fine ) { s.face( [ [ - 1.8, 0.02, 0.034 ], [ 1.8, 0.02, 0.034 ], [ 1.5, 0.4, 0.034 ], [ - 1.5, 0.4, 0.034 ] ], 0x5c5a55 ); for ( const [ x, y, w, h, hex ] of [ [ - 1.4, 0.4, 0.8, 0.5, 0x7d6242 ], [ - 0.5, 0.4, 0.6, 0.4, 0x6a5238 ], [ 0.6, 0.4, 0.9, 0.62, 0x57616b ], [ - 1.4, 1.2, 0.7, 0.4, 0x5d4c39 ], [ 0.5, 1.25, 0.8, 0.5, 0x7d6242 ] ] ) s.face( [ [ x, y, 0.036 ], [ x + w, y, 0.036 ], [ x + w, y + h, 0.036 ], [ x, y + h, 0.036 ] ], hex ); for ( const y of [ 1.12, 1.17 ] ) s.face( [ [ - 1.5, y, 0.038 ], [ 1.5, y, 0.038 ], [ 1.5, y + 0.04, 0.038 ], [ - 1.5, y + 0.04, 0.038 ] ], 0xb5622a ); }
		s.only();
		for ( const k of [ - 1, 1 ] ) s.block( k < 0 ? - 1.96 : 1.8, k < 0 ? - 1.8 : 1.96, FOOT, 3.3, 0, 0.1, STEEL, { sides: fine ? 'lrf' : 'f' } );
		s.block( - 1.96, 1.96, 3.3, 3.62, 0, 0.26, STEEL, { sides: 'lrtfb' } );
		s.block( - 2.1, 2.1, FOOT, 0.02, 0, 0.7, CONCRETE, { sides: 'lrtf', stone: 0.4 } );
		s.own = false;
		for ( const x of [ - 2.1, 2.1 ] ) bollard( s, x, 0.45 );
		if ( fine ) lamp( s, lit, 0, 3.78 );

	},
	// (A small works': its roll-up door, its own door and a window beside it, under one plain band.)
	unit( s, lit, fine ) {

		s.only(); lit.only();
		panels( s, fine, - 3.3, - 0.1, 0.02, 3.3, 0.05, 6, 3 );
		s.own = true;
		s.block( - 3.44, - 3.3, FOOT, 3.3, 0, 0.1, STEEL, { sides: fine ? 'lrf' : 'f' } ); s.block( - 0.1, 0.04, FOOT, 3.3, 0, 0.1, STEEL, { sides: fine ? 'lrf' : 'f' } );
		s.block( - 3.44, 0.04, 3.3, 3.42, 0, 0.12, STEEL, { sides: 'tfb' } );
		lit.face( [ [ 0.6, 0.06, 0.05 ], [ 1.6, 0.06, 0.05 ], [ 1.6, 2.5, 0.05 ], [ 0.6, 2.5, 0.05 ] ], [ 0x4b4a45, 0x64767f ] );
		lit.face( [ [ 1.7, 0.95, 0.05 ], [ 3.4, 0.95, 0.05 ], [ 3.4, 2.5, 0.05 ], [ 1.7, 2.5, 0.05 ] ], [ 0x565750, 0x6d828d ] );
		if ( fine ) { for ( let y = 1.75; y < 2.45; y += 0.11 ) s.block( 1.74, 3.36, y, y + 0.03, 0.055, 0.06, 0xcfd2d0, { sides: 'f' } ); s.bar( [ 1.45, 0.95, 0.16 ], [ 1.45, 1.35, 0.16 ], 0.035, 0.035, STEEL ); }
		for ( const x of [ 0.58, 1.64, 3.42 ] ) s.block( x - 0.05, x + 0.05, x > 3 ? 0.9 : 0.02, 2.55, 0.02, 0.12, DARK, { sides: fine ? 'lrf' : 'f' } );
		s.block( 0.53, 3.47, 2.5, 2.6, 0.02, 0.12, DARK, { sides: 'btf' } ); s.block( 1.6, 3.47, 0.86, 0.96, 0.02, 0.14, DARK, { sides: 'tf' } );
		s.block( 0.4, 1.8, FOOT, 0.03, 0, 1, CONCRETE, { sides: 'lrtf', stone: 0.4 } );
		s.own = false;
		// (A little roof of sheet over the door, in the doors' colour.)
		s.only( 0 ); s.face( [ [ 0.3, 2.95, 0.02 ], [ 3.6, 2.95, 0.02 ], [ 3.6, 2.72, 1.05 ], [ 0.3, 2.72, 1.05 ] ], WHITE ); s.block( 0.3, 3.6, 2.6, 2.73, 1.02, 1.06, WHITE, { sides: 'fn' } );
		s.only( 1 ); s.block( 0.3, 3.6, 2.72, 3.3, 0, 0.14, WHITE, { sides: 'lrtfb' } );
		s.only();
		bollard( s, 0.2, 0.4 );
		if ( fine ) lamp( s, lit, - 1.7, 3.6 );

	},
	// (Glass from end to end under a thin canopy; a second row of it over that in a higher wall.)
	office( s, lit, fine ) {

		s.only( 0, 1 ); lit.only( 0, 1 );
		const pane = ( y0, y1 ) => lit.face( [ [ - 3.9, y0, 0.05 ], [ 3.9, y0, 0.05 ], [ 3.9, y1, 0.05 ], [ - 3.9, y1, 0.05 ] ], [ 0x4b4f4c, 0x6a828f ] );
		const bars = ( y0, y1 ) => { s.own = true; for ( let i = 0; i <= 6; i ++ ) s.block( - 3.95 + 1.3 * i, - 3.85 + 1.3 * i, y0, y1, 0.03, 0.16, DARK, { sides: fine ? 'lrf' : 'f' } ); for ( const y of [ y0, y1 - 0.1 ] ) s.block( - 3.95, 3.95, y, y + 0.1, 0.03, 0.16, DARK, { sides: 'tfb' } ); s.own = false; };
		s.block( - 4.2, 4.2, FOOT, 3.5, 0, 0.04, WHITE, { sides: 'lrtf', stone: 0.2 } );
		pane( 0.1, 3 ); bars( 0.05, 3.05 );
		s.own = true;
		for ( const x of [ 0, 1.3 ] ) { s.block( x - 0.07, x + 0.07, 0.05, 2.3, 0.05, 0.2, STEEL, { sides: fine ? 'lrf' : 'f' } ); } s.block( - 1.3, 1.3, 2.28, 2.38, 0.05, 0.2, STEEL, { sides: 'tf' } );
		if ( fine ) { for ( const x of [ - 0.22, 0.22 ] ) s.bar( [ x, 0.95, 0.24 ], [ x, 1.5, 0.24 ], 0.04, 0.04, 0xd8dbdc ); for ( const [ x0, x1, y0, y1, hex ] of [ [ - 3.6, - 2.1, 0.15, 0.95, 0x6b5237 ], [ 2, 3.5, 0.15, 0.8, 0x394650 ] ] ) lit.face( [ [ x0, y0, 0.056 ], [ x1, y0, 0.056 ], [ x1, y1, 0.056 ], [ x0, y1, 0.056 ] ], hex ); }
		s.block( - 2, 2, FOOT, 0.04, 0, 2.2, CONCRETE, { sides: 'lrtf', stone: 0.4 } );
		s.own = false;
		s.block( - 2.1, 2.1, 3.1, 3.3, 0, 1.9, WHITE, { sides: 'lrtfb' } );
		s.own = true; s.block( - 2.14, 2.14, 3.06, 3.12, 0, 1.94, DARK, { sides: 'lrf' } ); s.own = false;
		for ( const x of [ - 1.2, 0, 1.2 ] ) lit.face( [ [ x - 0.1, 3.05, 0.9 ], [ x + 0.1, 3.05, 0.9 ], [ x + 0.1, 3.05, 1.1 ], [ x - 0.1, 3.05, 1.1 ] ], GLOW );
		s.only( 1 ); lit.only( 1 );
		s.block( - 4.2, 4.2, 3.5, 6.7, 0, 0.04, WHITE, { sides: 'lrtf', stone: 0.2 } );
		pane( 4, 6.2 ); bars( 3.95, 6.25 );
		// Low green beds at either side of the way in.
		s.only( 0, 1 ); s.own = true;
		for ( const k of [ - 1, 1 ] ) { s.block( k < 0 ? - 4 : 2.3, k < 0 ? - 2.3 : 4, FOOT, 0.16, 0.25, 1.35, CONCRETE, { sides: 'lrtf', stone: 0.4 } ); if ( fine ) for ( let i = 0; i < 3; i ++ ) s.leaves( k * ( 2.6 + i * 0.52 ), 0.1, 0.8, 0.42, 0.5, 0.26, 18, [ 0x3c5a2c, 0x4a6b33, 0x2f4a26 ], 5 + i + k ); else s.block( k < 0 ? - 3.9 : 2.4, k < 0 ? - 2.4 : 3.9, 0.16, 0.55, 0.35, 1.25, 0x3c5a2c, { sides: 'lrtf' } ); }
		s.own = false; s.only(); lit.only();

	},
	side( s, lit, fine ) { s.only(); steelDoor( s, fine, 0 ); if ( fine ) lamp( s, lit, 0, 2.5 ); },
};
let made = null;
export function warehouseShapes() {

	return made ??= Object.fromEntries( Object.entries( MAKE ).map( ( [ kind, make ] ) => [ kind, Object.fromEntries( [ true, false ].map( fine => { const s = new Shape(), lit = new Shape(); make( s, lit, fine ); return [ fine ? 'near' : 'far', { s: s.geometry(), lit: lit.geometry(), triangles: s.triangles + lit.triangles } ]; } ) ) ] ) );

}
const sortOf = ( { kind, seed, paint, high }, k ) => kind === 'dock' ? k % 3 + ( paint > 0.6 ? 3 : 0 ) : kind === 'roll' ? seed > 0.72 ? 1 : 0 : kind === 'office' ? high > 7.1 ? 1 : 0 : kind === 'unit' ? paint > 0.5 ? 1 : 0 : 0;

/** @returns (a part at a time) { group, count, update( camera ) }, or null */
export function* warehouseDoorParts( list ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], shapes = warehouseShapes(), count = {};
	group.name = 'warehouse doors';
	for ( const kind of Object.keys( MAKE ) ) {

		const some = list.filter( one => one.kind === kind ), { near, far } = shapes[ kind ];
		if ( ! some.length ) continue;
		count[ kind ] = some.length;
		const shells = new FrontCopies( near.s, { plain: far.s, near: NEAR } ), lights = new FrontCopies( near.lit, { paint: entryGlow() } );
		some.forEach( ( one, k ) => {

			const { at: [ e, n ], out: [ ox, oy ], y, paint } = one;
			// (A dock's number and its lamp come off a low wall's top: squeezed a little under it.)
			const tall = kind === 'dock' ? Math.min( 1, one.high / 5.6 ) : 1;
			for ( const copies of [ shells, lights ] ) copies.add( e + ox * 0.03, y, n + oy * 0.03, Math.atan2( ox, oy ), 0, 1, tall, 1, copies === shells ? PAINTS[ Math.floor( paint * 997 ) % PAINTS.length ] : WHITE, sortOf( one, k ) );

		} );
		yield* shells.building( group, cells, 'near', SEEN );
		if ( near.lit.attributes.position.count ) yield* lights.building( group, cells, false, SEEN );

	}
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	return { group, count, update( camera ) { showCells( cells, camera ); } };

}

/** Where a square's go, a part at a time. fronts: the shops' and businesses' own ({ at, width }); skip( e, n ) whether something else has the ground. */
export function* placeWarehouseDoors( city, footprints, at, { fronts = [], skip = null, small = TOUCH } = {} ) {

	const sheds = footprints.map( f => isWarehouse( f ) ? { ring: f.p.map( v => [ v.x, v.y ] ), high: f.top - f.foot, area: f.area } : null );
	if ( ! sheds.some( Boolean ) ) return [];
	const roads = city.roads.filter( road => road[ 2 ] !== 'path' && ! road[ 3 ] && road[ 1 ] >= 5.5 ), nearest = roads.length ? roadIndex( { roads } ) : null, onRoad = roadGrid( city ), built = buildingTest( footprints );
	const edge = ( e, n ) => { const near = nearest?.( e, n, 60, true ); return near ? Math.hypot( near[ 0 ] - e, near[ 1 ] - n ) - near[ 2 ] / 2 : Infinity; };
	const grid = new Map(), key = ( x, y ) => Math.floor( x / 20 ) * 65536 + Math.floor( y / 20 );
	for ( const front of fronts ) { const k = key( ...front.at ); if ( grid.has( k ) ) grid.get( k ).push( front ); else grid.set( k, [ front ] ); }
	yield;
	const shop = ( e, n, margin ) => { for ( const dx of [ 0, - 20, 20 ] ) for ( const dy of [ 0, - 20, 20 ] ) for ( const { at: [ a, b ], width } of grid.get( key( e + dx, n + dy ) ) ?? [] ) if ( Math.hypot( e - a, n - b ) < width / 2 + margin ) return true; return false; };
	return yield* planWarehouseDoors( sheds, { edge, shop, lie: at, half: Math.max( ...city.size ) / 2 - 10, most: small ? 500 : 3000, free: ( e, n ) => ! built( e, n ) && ! onRoad( e, n, 0.2 ) && ! skip?.( e, n ) } );

}
