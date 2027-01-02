import { Group } from 'three';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// Community mailboxes (mail-boxes-plan.js says where): grey cabinets of small locked doors, a parcel door or two at the foot of each and
// the slot for letters going out, on legs on a slab. +z is where you stand to open them.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 22 : 45, SEEN = TOUCH ? 100 : 200;
const CASE = 0x8b8a83, DOOR = 0xb9b8b1, LINE = 0x4b4c4a, LOCK = 0x2c2d2e, SLAB = 0xa9a79f, WIDE = 0.52, DEEP = 0.24;

// (Sorts 0 to 3 have two to five cabinets.)
function boxes( s, fine ) {

	for ( let many = 2; many <= 5; many ++ ) {

		const w = many * WIDE / 2;
		s.only( many - 2 );
		s.own = true;
		s.block( - w - 0.25, w + 0.25, - 0.25, 0.07, - 0.55, 0.75, SLAB, { sides: 'lrtnf' } );
		for ( let k = 0; k < many; k ++ ) {

			const x0 = - w + k * WIDE, x1 = x0 + WIDE;
			s.own = true;
			s.block( x0 + 0.17, x1 - 0.17, 0.07, 0.42, - 0.12, 0.12, LINE, { sides: 'lrnf' } );
			s.own = false;
			s.block( x0 + 0.005, x1 - 0.005, 0.42, 1.6, - DEEP, DEEP, CASE, { sides: k === 0 ? 'ltnfb' : k === many - 1 ? 'rtnfb' : 'tnfb' } );
			s.face( [ [ x0 - 0.01, 1.66, - DEEP - 0.03 ], [ x1 + 0.01, 1.66, - DEEP - 0.03 ], [ x1 + 0.01, 1.6, DEEP + 0.05 ], [ x0 - 0.01, 1.6, DEEP + 0.05 ] ], 0x75746e, 0, [ 0, 1, 0.1 ] );
			s.own = true;
			const pane = ( a, b, y0, y1, hex, z = DEEP + 0.006 ) => s.face( [ [ a, y0, z ], [ b, y0, z ], [ b, y1, z ], [ a, y1, z ] ], hex, 0, [ 0, 0, 1 ] );
			if ( ! fine ) { pane( x0 + 0.03, x1 - 0.03, 0.46, 1.55, DOOR ); continue; }
			// One has the slot and a door less; each has its parcel doors below.
			const parcels = ( k + many ) % 2 ? 1 : 2, from = 0.46 + ( parcels === 2 ? 0.48 : 0.34 );
			for ( let p = 0; p < parcels; p ++ ) { const y0 = 0.46 + p * 0.24, y1 = y0 + ( parcels === 2 ? 0.22 : 0.32 ); pane( x0 + 0.025, x1 - 0.025, y0, y1, DOOR ); pane( x1 - 0.07, x1 - 0.045, ( y0 + y1 ) / 2 - 0.013, ( y0 + y1 ) / 2 + 0.013, LOCK, DEEP + 0.01 ); }
			const rows = parcels === 2 ? 5 : 6, high = ( 1.55 - from ) / rows;
			for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < 2; c ++ ) {

				const a = x0 + 0.025 + c * 0.238, b = a + 0.228, y0 = from + r * high + 0.006, y1 = y0 + high - 0.012;
				if ( k === 0 && r === rows - 1 ) { if ( ! c ) { pane( a, a + 0.466, y0, y1, 0x9c2b2b ); pane( a + 0.06, a + 0.406, y1 - 0.06, y1 - 0.03, LOCK, DEEP + 0.01 ); } continue; }
				pane( a, b, y0, y1, DOOR ); pane( b - 0.045, b - 0.022, ( y0 + y1 ) / 2 - 0.011, ( y0 + y1 ) / 2 + 0.011, LOCK, DEEP + 0.01 ); pane( a + 0.03, a + 0.09, y1 - 0.045, y1 - 0.02, 0x5b5c59, DEEP + 0.01 );

			}

		}

	}
	s.only(); s.own = false;

}
let kit = null;
/** @returns { mail: { near, far, triangles: [ near, far ] } } */
export const mailShapes = () => kit ??= ( () => { const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); boxes( s, fine ); return s; } ); return { mail: { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } }; } )();

/** @param list planMailBoxes()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, count, update( camera ) }, or null */
export function* mailBoxParts( list, at ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], { mail } = mailShapes();
	group.name = 'community mailboxes';
	const copies = new FrontCopies( mail.near, { plain: mail.far, near: NEAR, smash: 'mail-boxes' } );
	for ( const { at: [ e, n ], heading, many } of list ) {

		const ue = Math.cos( heading ), un = - Math.sin( heading ), w = many * WIDE / 2;
		copies.add( e, Math.max( at( e, n ), at( e + ue * w, n + un * w ), at( e - ue * w, n - un * w ) ), n, heading, 0, 1, 1, 1, 0xffffff, many - 2 );

	}
	yield* copies.building( group, cells, 'near', SEEN );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	return { group, count: list.length, update( camera ) { showCells( cells, camera ); } };

}
