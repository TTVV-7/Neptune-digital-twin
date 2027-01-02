import { Group } from 'three';
import { LOT_LIFT } from './car-park-shapes.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// The car parks' furniture (lot-things-plan.js says where): each a shape with a plainer one for further off. +z is the way a car
// drives into the stall.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 24 : 50, SEEN = TOUCH ? 110 : 240;
const WHITE = 0xffffff, KERB = 0xb5b2a9, STEEL = 0xa6abae, BLUE = 0x1f5fa8, YELLOW = 0xd9a91f;
const flat = ( s, x0, x1, z0, z1, y, hex ) => s.face( [ [ x0, y, z0 ], [ x0, y, z1 ], [ x1, y, z1 ], [ x1, y, z0 ] ], hex, 0, [ 0, 1, 0 ] );
// A wheelchair and who's in it, as it's painted: bars laid flat in a plane. at( u, v ) is where a point of it goes.
function badge( s, at, up, hex, fine ) {

	const bar = ( u0, v0, u1, v1, w ) => { const l = Math.hypot( u1 - u0, v1 - v0 ), a = - ( v1 - v0 ) / l * w / 2, b = ( u1 - u0 ) / l * w / 2; s.face( [ at( u0 + a, v0 + b ), at( u1 + a, v1 + b ), at( u1 - a, v1 - b ), at( u0 - a, v0 - b ) ], hex, 0, up ); };
	const n = fine ? 10 : 5, arc = k => { const t = 0.4 + k / n * 4.4; return [ - 0.04 - Math.cos( t ) * 0.23 * - 1, - 0.18 - Math.sin( t ) * 0.23 ]; };
	for ( let k = 0; k < n; k ++ ) bar( ...arc( k ), ...arc( k + 1 ), 0.055 );
	bar( - 0.06, 0.24, - 0.03, - 0.06, 0.08 ); bar( - 0.04, - 0.06, 0.18, - 0.06, 0.075 ); bar( 0.17, - 0.06, 0.28, - 0.36, 0.07 ); bar( - 0.05, 0.1, 0.14, 0.1, 0.05 );
	s.face( Array.from( { length: 7 }, ( _, k ) => at( - 0.07 + Math.cos( k / 7 * Math.PI * 2 ) * 0.065, 0.36 + Math.sin( k / 7 * Math.PI * 2 ) * 0.065 ) ), hex, 0, up );

}
// A shopping cart, its handle to -z.
function cart( s, x, z, fine, seat ) {

	const b = [ [ x - 0.22, 0.45, z - 0.36 ], [ x + 0.22, 0.45, z - 0.36 ], [ x + 0.16, 0.5, z + 0.42 ], [ x - 0.16, 0.5, z + 0.42 ] ], t = [ [ x - 0.28, 0.95, z - 0.42 ], [ x + 0.28, 0.95, z - 0.42 ], [ x + 0.2, 0.84, z + 0.48 ], [ x - 0.2, 0.84, z + 0.48 ] ];
	s.face( b, 0x8e9497, 0, [ 0, 1, 0 ] );
	for ( let i = 0; i < 4; i ++ ) { const j = ( i + 1 ) % 4; if ( fine ) { s.angle( t[ i ], t[ j ], 0.025, 0.025, STEEL ); s.angle( b[ i ], t[ i ], 0.02, 0.02, STEEL ); for ( let k = 1; k < 5; k ++ ) { const mix = ( p, q ) => p.map( ( v, a ) => v + ( q[ a ] - v ) * k / 5 ); s.angle( mix( b[ i ], b[ j ] ), mix( t[ i ], t[ j ] ), 0.01, 0.01, STEEL ); } } else s.face( [ b[ i ], b[ j ], t[ j ], t[ i ] ], 0x9aa0a3 ); }
	if ( ! fine ) return;
	s.bar( [ x - 0.28, 1, z - 0.5 ], [ x + 0.28, 1, z - 0.5 ], 0.04, 0.04, seat ); for ( const e of [ - 0.24, 0.24 ] ) { s.angle( [ x + e, 0.1, z - 0.3 ], [ x + e, 1, z - 0.5 ], 0.03, 0.03, STEEL ); s.angle( [ x + e, 0.14, z - 0.35 ], [ x + e * 0.7, 0.14, z + 0.4 ], 0.03, 0.03, STEEL ); for ( const w of [ - 0.33, 0.38 ] ) s.block( x + e * ( w > 0 ? 0.7 : 1 ) - 0.015, x + e * ( w > 0 ? 0.7 : 1 ) + 0.015, 0, 0.12, z + w - 0.06, z + w + 0.06, 0x2a2c2e, { sides: 'lrnf' } ); }

}

const MAKE = {
	// A bed inside a kerb: bark, and shrubs or tall grass at both ends of it.
	bed( s, fine ) {

		const w = 1.1, a = 2.3, c = 0.5, rim = ( x, z, r ) => [ [ x - c, z ], [ x, z - c ], [ x, - z + c ], [ x - c, - z ], [ - x + c, - z ], [ - x, - z + c ], [ - x, z - c ], [ - x + c, z ] ].map( ( [ u, v ] ) => [ u * r, v * ( 1 - ( 1 - r ) * 0.5 ) ] );
		const outer = rim( w, a, 1 ), inner = rim( w, a, 0.86 );
		for ( let i = 0; i < 8; i ++ ) { const j = ( i + 1 ) % 8, [ p, q, r, o ] = [ outer[ i ], outer[ j ], inner[ j ], inner[ i ] ], m = [ ( p[ 0 ] + q[ 0 ] ) / 2, ( p[ 1 ] + q[ 1 ] ) / 2 ]; s.face( [ [ p[ 0 ], - 0.1, p[ 1 ] ], [ q[ 0 ], - 0.1, q[ 1 ] ], [ q[ 0 ], 0.14, q[ 1 ] ], [ p[ 0 ], 0.14, p[ 1 ] ] ], KERB, 0.6, [ m[ 0 ], 0, m[ 1 ] ] ); s.face( [ [ p[ 0 ], 0.14, p[ 1 ] ], [ q[ 0 ], 0.14, q[ 1 ] ], [ r[ 0 ], 0.14, r[ 1 ] ], [ o[ 0 ], 0.14, o[ 1 ] ] ], KERB, 0.5, [ 0, 1, 0 ] ); }
		s.face( inner.map( ( [ x, z ] ) => [ x, 0.125, z ] ), 0x5b4433, 0.9, [ 0, 1, 0 ] );
		const many = fine ? 34 : 9, size = fine ? 0.24 : 0.42;
		s.only( 0 ); for ( const z of [ - 1.4, 1.35 ] ) s.leaves( 0, 0.1, z, 0.62, 0.62, size, many, [ 0x3f6b35, 0x4f7d3e, 0x355c33 ], 3 + z );
		s.only( 1 ); for ( const z of [ - 1.5, - 0.8, 0.9, 1.6 ] ) for ( let k = 0; k < ( fine ? 11 : 4 ); k ++ ) { const t = k * 2.4 + z, r = 0.16 + ( k % 3 ) * 0.1, x = Math.sin( t ), u = Math.cos( t ); s.face( [ [ x * 0.06 + u * 0.05, 0.12, z + u * 0.06 - x * 0.05 ], [ x * 0.06 - u * 0.05, 0.12, z + u * 0.06 + x * 0.05 ], [ x * r * 1.9, 0.75 + ( k % 4 ) * 0.1, z + u * r * 1.9 ] ], [ 0x8a8f4a, 0xa59a58, 0x6f8143 ][ k % 3 ], 0, [ x * 0.5, 1, u * 0.5 ] ); }
		s.only( 2 ); for ( const [ x, z ] of [ [ 0.3, - 1.5 ], [ - 0.3, 1.4 ], [ 0.1, 0.9 ] ] ) s.leaves( x, 0.1, z, 0.4, 0.38, size * 0.85, Math.ceil( many * 0.6 ), [ 0x4f7d3e, 0xb8456a, 0x5c8a48, 0xd9d4e6 ], 7 + z );
		s.only();

	},
	// Two strokes of blue, the chair painted on it, and its sign on a post at the head.
	access( s, fine ) {

		flat( s, - 1.18, 1.18, - 2.45, 2.3, 0.018, BLUE );
		badge( s, ( u, v ) => [ - u * 2, 0.026, - 0.5 + v * 2 ], [ 0, 1, 0 ], 0xeef0ee, fine );
		s.angle( [ 0, 0, 2.62 ], [ 0, 2.1, 2.62 ], 0.06, 0.06, STEEL );
		s.block( - 0.19, 0.19, 1.55, 2.1, 2.56, 2.58, BLUE, { sides: 'nf' } );
		if ( fine ) { badge( s, ( u, v ) => [ - u * 0.5, 1.84 + v * 0.5, 2.552 ], [ 0, 0, - 1 ], 0xffffff, true ); s.face( [ [ 0.15, 1.58, 2.553 ], [ - 0.15, 1.58, 2.553 ], [ - 0.15, 1.63, 2.553 ], [ 0.15, 1.63, 2.553 ] ], 0xffffff, 0, [ 0, 0, - 1 ] ); }

	},
	// Where the carts go back: rails down both sides, a sign over the way in, and a line of carts pushed together.
	corral( s, fine ) {

		for ( const x of [ - 1.05, 1.05 ] ) { for ( const y of [ 0.45, 0.95 ] ) s.bar( [ x, y, - 2.2 ], [ x, y, 2.2 ], 0.05, 0.05, STEEL ); for ( const z of [ - 2.2, 0, 2.2 ] ) s.angle( [ x, 0, z ], [ x, z < - 1 ? 2.3 : 0.98, z ], 0.06, 0.06, STEEL ); }
		for ( const y of [ 0.45, 0.95 ] ) s.bar( [ - 1.05, y, 2.2 ], [ 1.05, y, 2.2 ], 0.05, 0.05, STEEL );
		s.block( - 1.05, 1.05, 1.95, 2.35, - 2.24, - 2.18, 0x2f6b4a, { sides: 'lrtbnf' } );
		if ( fine ) for ( const e of [ - 2.245, - 2.175 ] ) { s.face( [ [ - 0.85, 2.1, e ], [ 0.35, 2.1, e ], [ 0.35, 2.2, e ], [ - 0.85, 2.2, e ] ], 0xf2f2ee, 0, [ 0, 0, e + 2.21 ] ); s.face( [ [ 0.5, 2.05, e ], [ 0.85, 2.15, e ], [ 0.5, 2.25, e ] ], 0xf2f2ee, 0, [ 0, 0, e + 2.21 ] ); }
		for ( const [ x, from, many ] of [ [ - 0.5, 1.6, 7 ], [ 0.45, 1.6, 4 ] ] ) for ( let k = 0; k < ( fine ? many : Math.ceil( many / 2 ) ); k ++ ) cart( s, x, from - k * ( fine ? 0.3 : 0.6 ), fine && ( k === many - 1 || k === 0 ), 0x2f6b4a );
		if ( fine ) for ( const [ x, from, many ] of [ [ - 0.5, 1.3, 5 ], [ 0.45, 1.3, 2 ] ] ) for ( let k = 0; k < many; k ++ ) s.bar( [ x - 0.28, 1, from - k * 0.3 - 0.5 ], [ x + 0.28, 1, from - k * 0.3 - 0.5 ], 0.04, 0.04, 0x2f6b4a );

	},
	// Two bins for clothes, each with its chute under a little hood.
	donate( s, fine ) {

		for ( const [ x, hex ] of [ [ - 0.68, 0x2f6f9c ], [ 0.68, 0xe9e7e0 ] ] ) {

			s.block( x - 0.6, x + 0.6, 0.06, 1.75, 0.6, 1.8, hex, { sides: 'lrnf', stone: 0.35 } );
			s.face( [ [ x - 0.62, 1.75, 0.55 ], [ x + 0.62, 1.75, 0.55 ], [ x + 0.62, 2, 1.2 ], [ x - 0.62, 2, 1.2 ] ], hex, 0.3, [ 0, 1, - 0.5 ] ); s.face( [ [ x - 0.62, 1.75, 1.85 ], [ x + 0.62, 1.75, 1.85 ], [ x + 0.62, 2, 1.2 ], [ x - 0.62, 2, 1.2 ] ], hex, 0.3, [ 0, 1, 0.5 ] );
			for ( const e of [ - 0.6, 0.6 ] ) s.face( [ [ x + e, 1.75, 0.6 ], [ x + e, 1.75, 1.8 ], [ x + e, 1.99, 1.2 ] ], hex, 0.3, [ e, 0, 0 ] );
			if ( ! fine ) continue;
			s.block( x - 0.42, x + 0.42, 1.2, 1.55, 0.53, 0.6, 0x3a3f43, { sides: 'lrtbn' } ); s.bar( [ x - 0.25, 1.28, 0.5 ], [ x + 0.25, 1.28, 0.5 ], 0.03, 0.03, STEEL );
			s.face( [ [ x - 0.4, 0.5, 0.595 ], [ x + 0.4, 0.5, 0.595 ], [ x + 0.4, 0.95, 0.595 ], [ x - 0.4, 0.95, 0.595 ] ], x < 0 ? 0xf2f2ee : 0xb5483a, 0, [ 0, 0, - 1 ] );

		}
		if ( fine ) { s.turned( 0.1, 0.25, [ [ 0.24, 0 ], [ 0.28, 0.16 ], [ 0.08, 0.36 ], [ 0.05, 0.42 ], [ 0, 0.42 ] ], 0x2a2c2e, { sides: 7 } ); s.block( - 1.2, - 0.8, 0, 0.3, 0.15, 0.5, 0xb08a5c ); }

	},
	stop( s, fine ) {

		if ( ! fine ) { s.block( - 0.85, 0.85, 0, 0.12, - 0.07, 0.07, WHITE, { sides: 'ntf' } ); return; }
		for ( const e of [ - 1, 1 ] ) s.face( [ [ - 0.88, 0, e * 0.085 ], [ 0.88, 0, e * 0.085 ], [ 0.84, 0.125, e * 0.055 ], [ - 0.84, 0.125, e * 0.055 ] ], WHITE, 0.7, [ 0, 0.3, e ] );
		for ( const e of [ - 1, 1 ] ) s.face( [ [ e * 0.88, 0, - 0.085 ], [ e * 0.88, 0, 0.085 ], [ e * 0.84, 0.125, 0.055 ], [ e * 0.84, 0.125, - 0.055 ] ], WHITE, 0.7, [ e, 0.3, 0 ] );
		flat( s, - 0.84, 0.84, - 0.055, 0.055, 0.125, WHITE );

	},
};
const KNOCKS = { corral: 'lot-corral', donate: 'lot-donate' };
let kit = null;
/** @returns { kind: { near, far, triangles: [ near, far ] } } */
export const lotShapes = () => kit ??= Object.fromEntries( Object.entries( MAKE ).map( ( [ kind, make ] ) => {

	const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); make( s, fine ); return s; } );
	return [ kind, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } ];

} ) );

/** @param list planLotThings()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, count, update( camera ) }, or null */
export function* lotThingParts( list, at ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], shapes = lotShapes(), count = {};
	group.name = 'car park things';
	for ( const kind of Object.keys( MAKE ) ) {

		const some = list.filter( one => one.kind === kind );
		if ( ! some.length ) continue;
		count[ kind ] = some.length;
		const copies = new FrontCopies( shapes[ kind ].near, { plain: shapes[ kind ].far, near: kind === 'stop' ? NEAR / 2 : NEAR, smash: KNOCKS[ kind ] ?? null } );
		for ( const { at: [ e, n ], heading, seed } of some ) {

			const r = kind === 'stop' ? 0 : 2.2, ue = Math.sin( heading ), un = Math.cos( heading ), a = at( e - ue * r, n - un * r ), b = at( e + ue * r, n + un * r );
			copies.add( e, ( a + b ) / 2 + LOT_LIFT + 0.01, n, heading, r ? Math.atan2( b - a, r * 2 ) : 0, 1, 1, 1, kind === 'stop' ? seed < 0.12 ? YELLOW : 0xbdbab1 : WHITE, kind === 'bed' ? Math.floor( seed * 3 ) : 0 );

		}
		yield* copies.building( group, cells, kind === 'stop' ? false : 'near', kind === 'stop' ? SEEN / 2 : SEEN );

	}
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	return { group, count, update( camera ) { showCells( cells, camera ); } };

}
