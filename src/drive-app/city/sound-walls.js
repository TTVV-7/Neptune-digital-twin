import { Group, MeshBasicMaterial } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// A motorway's sound walls (sound-walls-plan.js says where): panels four metres long between posts, ribbed concrete in North America,
// boards in Britain and the north, perforated steel with a clear strip along the top on the Continent and in Japan. Each panel
// stands on its own bit of ground, so a wall steps down a hill. Hard: a car stops at one.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CONCRETE = 0xbdb5a4, DEEP = 0xa39b8b, POST = 0xaaa291, BOARD = 0x8f7352, BOARD_DEEP = 0x7c6246, STEEL = 0x8b9a92, STEEL_DEEP = 0x78867f, CLEAR = 0x9fc0c6;

// (Made one metre high and four long: a copy's stretched to its own. The road is on its +x side; its ribs are on both.)
const MAKE = {
	concrete( s, fine ) {

		s.block( - 0.09, 0.09, 0, 1, - 2, 2, CONCRETE, { sides: 'lrtnf', stone: 0.9 } ); s.block( - 0.14, 0.14, 0.965, 1.01, - 2, 2, POST, { sides: 'lrt', stone: 0.7 } ); s.block( - 0.2, 0.2, 0, 1.035, - 2.17, - 1.83, POST, { sides: 'lrtnf', stone: 0.8 } );
		// (Rough blocks between smooth bands, a lower course of a darker one.)
		for ( const x of [ - 1, 1 ] ) { const on = ( y0, y1, z0, z1, hex ) => s.face( [ [ x * 0.096, y0, z0 ], [ x * 0.096, y0, z1 ], [ x * 0.096, y1, z1 ], [ x * 0.096, y1, z0 ] ], hex, 1, [ x, 0, 0 ] ); on( 0, 0.12, - 1.83, 2, DEEP ); on( 0.72, 0.78, - 1.83, 2, DEEP ); if ( fine ) for ( let z = - 1.66; z < 1.9; z += 0.3 ) on( 0.14, 0.7, z, z + 0.1, DEEP ); }

	},
	timber( s, fine ) {

		s.block( - 0.05, 0.05, 0, 1, - 2, 2, BOARD, { sides: 'lrtnf', stone: 0.8 } ); s.block( - 0.11, 0.11, 0, 1.03, - 2.1, - 1.9, BOARD_DEEP, { sides: 'lrtnf', stone: 0.6 } );
		if ( fine ) for ( const x of [ - 1, 1 ] ) for ( let z = - 1.85; z < 1.95; z += 0.24 ) s.face( [ [ x * 0.056, 0, z ], [ x * 0.056, 0, z + 0.05 ], [ x * 0.056, 0.98, z + 0.05 ], [ x * 0.056, 0.98, z ] ], BOARD_DEEP, 0.8, [ x, 0, 0 ] );
		s.block( - 0.09, 0.09, 0.97, 1.01, - 2, 2, BOARD_DEEP, { sides: 'lrt' } );

	},
	steel( s, fine ) {

		s.block( - 0.07, 0.07, 0, 0.7, - 2, 2, STEEL, { sides: 'lrtnf' } ); s.block( - 0.025, 0.025, 0.72, 0.99, - 1.9, 2, CLEAR, { sides: 'lrt' } ); s.block( - 0.06, 0.06, 0.985, 1.01, - 2, 2, STEEL_DEEP, { sides: 'lrt' } ); s.block( - 0.12, 0.12, 0, 1.03, - 2.09, - 1.91, 0x5f6b66, { sides: 'lrtnf' } );
		for ( const x of [ - 1, 1 ] ) for ( const y of fine ? [ 0.02, 0.15, 0.28, 0.41, 0.54, 0.66 ] : [ 0.15, 0.41, 0.66 ] ) s.face( [ [ x * 0.076, y, - 1.9 ], [ x * 0.076, y, 2 ], [ x * 0.076, y + 0.025, 2 ], [ x * 0.076, y + 0.025, - 1.9 ] ], STEEL_DEEP, 0, [ x, 0, 0 ] );

	},
};
// A wall's own colour, the same all along it.
const TINTS = { concrete: [ 0xffffff, 0xf2e6d2, 0xe2e4e2, 0xead9c4 ], timber: [ 0xffffff, 0xe6ddd0 ], steel: [ 0xffffff, 0xcfe0d2, 0xd9dde4 ] };

const kits = new Map();
export function wallShapes( sort ) {

	if ( ! kits.has( sort ) ) { const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); MAKE[ sort ]( s, fine ); return s; } ); kits.set( sort, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } ); }
	return kits.get( sort );

}

/** @param list planSoundWalls()'s, at( e, n ) the ground's height, sort wallSort()'s. @returns (a part at a time) { group, solid, count, update( camera ) }, or null */
export function* soundWallParts( list, at, sort = 'concrete' ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], { near, far } = wallShapes( sort ), solid = new Solid(), tints = TINTS[ sort ];
	group.name = 'sound walls';
	const copies = new FrontCopies( near, { plain: far, near: TOUCH ? 25 : 55 } );
	for ( const [ i, { at: [ x, y ], heading, long, high } ] of list.entries() ) {

		const ue = Math.sin( heading ), un = Math.cos( heading ), low = Math.min( at( x - ue * long / 2, y - un * long / 2 ), at( x, y ), at( x + ue * long / 2, y + un * long / 2 ) ) - 0.25;
		copies.add( x, low, y, heading, 0, 1, high + 0.25, long / 4, tints[ Math.floor( Math.abs( Math.floor( x / 900 ) * 7 + Math.floor( y / 900 ) * 3 ) % tints.length ) ] );
		solid.box( x, y, low, low + high + 0.25, { x: ue, y: un }, long / 2, 0.16, 0xffffff );
		if ( i % 300 === 299 ) yield;

	}
	yield* copies.building( group, cells, 'near', TOUCH ? 300 : 700 );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	const hard = new Group(), mesh = solid.mesh( new MeshBasicMaterial(), 'sound walls' );
	hard.name = 'sound walls'; mesh.visible = false; hard.add( mesh );
	return { group, solid: hard, count: list.length, update( camera ) { showCells( cells, camera ); } };

}
