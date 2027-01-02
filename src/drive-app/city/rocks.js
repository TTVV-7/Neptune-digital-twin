import { Color, Group, MeshBasicMaterial, SRGBColorSpace } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// Rocks (rocks-plan.js says where): each a ball cut flat by a dozen planes, so it has faces and edges as broken stone has; paler on top,
// with moss where it's wet enough, and dark to the tide's line by the sea. A copy's colour is the country's own stone.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 22 : 48, SEEN = TOUCH ? 130 : 300;
const luckOf = seed => { let n = 0; return () => { const v = Math.sin( ++ n * 91.7 + seed * 47.3 ) * 43758.5453; return v - Math.floor( v ); }; };

// A ball's faces, each of a twenty-sided one's cut in four `deep` times: [ [ p, q, r ] ] on the unit ball.
const G = ( 1 + Math.sqrt( 5 ) ) / 2, unit = p => { const l = Math.hypot( ...p ); return p.map( v => v / l ); };
const TWENTY = ( () => { const v = [ [ - 1, G, 0 ], [ 1, G, 0 ], [ - 1, - G, 0 ], [ 1, - G, 0 ], [ 0, - 1, G ], [ 0, 1, G ], [ 0, - 1, - G ], [ 0, 1, - G ], [ G, 0, - 1 ], [ G, 0, 1 ], [ - G, 0, - 1 ], [ - G, 0, 1 ] ].map( unit ); return [ [ 0, 11, 5 ], [ 0, 5, 1 ], [ 0, 1, 7 ], [ 0, 7, 10 ], [ 0, 10, 11 ], [ 1, 5, 9 ], [ 5, 11, 4 ], [ 11, 10, 2 ], [ 10, 7, 6 ], [ 7, 1, 8 ], [ 3, 9, 4 ], [ 3, 4, 2 ], [ 3, 2, 6 ], [ 3, 6, 8 ], [ 3, 8, 9 ], [ 4, 9, 5 ], [ 2, 4, 11 ], [ 6, 2, 10 ], [ 8, 6, 7 ], [ 9, 8, 1 ] ].map( f => f.map( k => v[ k ] ) ); } )();
const ball = deep => { let all = TWENTY; for ( let k = 0; k < deep; k ++ ) all = all.flatMap( ( [ a, b, c ] ) => { const ab = unit( a.map( ( v, i ) => v + b[ i ] ) ), bc = unit( b.map( ( v, i ) => v + c[ i ] ) ), ca = unit( c.map( ( v, i ) => v + a[ i ] ) ); return [ [ a, ab, ca ], [ ab, b, bc ], [ ca, bc, c ], [ ab, bc, ca ] ]; } ); return all; };

/** One rock, 1 across: w, h, d how wide, high and deep; `look` 'moss' | 'bare' | 'tide'. */
function rock( s, seed, { w = 1, h = 0.75, d = 0.9, x = 0, y = 0, z = 0, size = 1, look = 'bare', deep = 2, cuts = 12 } = {} ) {

	const luck = luckOf( seed ), planes = Array.from( { length: cuts }, ( _, k ) => { const up = 1 - 2 * ( k + 0.5 ) / cuts + ( luck() - 0.5 ) * 0.3, t = k * 2.4 + luck() * 1.3, q = Math.sqrt( Math.max( 0, 1 - up * up ) ); return [ unit( [ Math.cos( t ) * q, up, Math.sin( t ) * q ] ), 0.33 + 0.15 * luck() ]; } );
	const spot = v => { let r = 0.5; for ( const [ n, far ] of planes ) { const c = v[ 0 ] * n[ 0 ] + v[ 1 ] * n[ 1 ] + v[ 2 ] * n[ 2 ]; if ( c > 0.05 ) r = Math.min( r, far / c ); } return [ x + v[ 0 ] * r * w * size * 1.15, y + ( v[ 1 ] * r + 0.28 ) * h * size * 1.15, z + v[ 2 ] * r * d * size * 1.15 ]; };
	const faces = ball( deep ).map( face => face.map( spot ) ), key = q => q.map( v => Math.round( v * 1e4 ) ).join(), round = new Map(), c = new Color();
	const square = p => { const u = p[ 1 ].map( ( v, i ) => v - p[ 0 ][ i ] ), v = p[ 2 ].map( ( q, i ) => q - p[ 0 ][ i ] ); return [ u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ]; };
	for ( const p of faces ) { const n = square( p ); for ( const q of p ) { const k = key( q ), sum = round.get( k ) ?? [ 0, 0, 0 ]; round.set( k, sum.map( ( v, i ) => v + n[ i ] ) ); } }
	const wave = ( q, f, k ) => Math.sin( q[ 0 ] * f + seed + k ) * Math.sin( q[ 1 ] * f * 1.3 + k * 2.1 ) * Math.sin( q[ 2 ] * f * 0.9 + seed * 0.7 ), ease = ( a, b, v ) => { const t = Math.max( 0, Math.min( 1, ( v - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };
	for ( const p of faces ) {

		// (What's under the ground isn't drawn.)
		if ( p.every( q => q[ 1 ] < y - 0.16 * size ) ) continue;
		const n = unit( square( p ) ), at = s.position.length;
		s.face( p, 0xffffff, 0.55 );
		p.forEach( ( q, i ) => {

			// (A broken face is flat and its edges are worn: each corner's lit part way between.)
			const r = unit( round.get( key( q ) ) ), m = unit( n.map( ( v, k ) => v * 0.5 + r[ k ] * 0.5 ) ), up = r[ 1 ], high = ( q[ 1 ] - y ) / size, grain = wave( q, 9, 1 ) * 0.07 + wave( q, 23, 2 ) * 0.06, t = 0.86 + 0.1 * up + grain;
			let rgb = [ t, t * 0.985, t * 0.96 ];
			const over = ( [ a, b, d ], much ) => { rgb = [ rgb[ 0 ] + ( a * t - rgb[ 0 ] ) * much, rgb[ 1 ] + ( b * t - rgb[ 1 ] ) * much, rgb[ 2 ] + ( d * t - rgb[ 2 ] ) * much ]; };
			if ( look === 'moss' ) over( [ 0.5, 0.57, 0.3 ], 0.85 * ease( 0.35, 0.8, up + wave( q, 6, 3 ) * 0.7 ) );
			if ( look === 'tide' ) { over( [ 0.86, 0.85, 0.72 ], ease( 0.44, 0.34, high + grain ) ); over( [ 0.33, 0.35, 0.3 ], ease( 0.33, 0.22, high + grain ) ); } else over( [ 0.66, 0.63, 0.56 ], ease( 0.14, 0, high + grain ) );
			c.setRGB( ...rgb.map( v => Math.min( 1, v ) ), SRGBColorSpace );
			for ( const [ k, v ] of [ c.r, c.g, c.b ].entries() ) { s.colour[ at + i * 3 + k ] = v; s.normal[ at + i * 3 + k ] = m[ k ]; }

		} );

	}

}
// A shape for each of them, not sorts of one: there are thousands, and a sort that isn't seen still has to be gone through.
const MADE = {
	moss: ( s, fine ) => rock( s, 3, { h: 0.74, d: 0.88, look: 'moss', deep: fine ? 2 : 1 } ),
	bare: ( s, fine ) => rock( s, 5, { h: 0.76, d: 0.86, deep: fine ? 2 : 1 } ),
	tide: ( s, fine ) => rock( s, 23, { h: 0.68, d: 0.84, look: 'tide', deep: fine ? 2 : 1 } ),
	mossledge: ( s, fine ) => ledge( s, fine, 'moss' ), ledge: ( s, fine ) => ledge( s, fine, 'bare' ),
	stones( s, fine ) { const luck = luckOf( 13.2 ); for ( let i = 0; i < ( fine ? 15 : 7 ); i ++ ) { const r = Math.sqrt( luck() ) * 0.46, t = luck() * 6.283; rock( s, 60 + i * 3, { size: 0.09 + 0.15 * luck() ** 2, h: 0.7, x: Math.cos( t ) * r, z: Math.sin( t ) * r, deep: fine && i < 4 ? 1 : 0, cuts: 7 } ); } },
};
// Stepped down its front.
function ledge( s, fine, look ) {

	rock( s, 41, { w: 1, h: 0.3, d: 0.62, z: - 0.14, look, deep: fine ? 2 : 1, cuts: 9 } );
	rock( s, 43, { w: 0.62, h: 0.24, d: 0.5, x: 0.2, z: 0.22, look, deep: fine ? 1 : 0, cuts: 9 } );
	rock( s, 47, { w: 0.34, h: 0.22, d: 0.3, x: - 0.34, z: 0.26, look, deep: fine ? 1 : 0, cuts: 8 } );

}
let kit = null;
/** @returns { moss, bare, tide, mossledge, ledge, stones: { near, far, triangles } } */
export const rockShapes = () => kit ??= Object.fromEntries( Object.entries( MADE ).map( ( [ name, make ] ) => { const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); make( s, fine ); return s; } ); return [ name, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } ]; } ) );

/** @param list planRocks()'s, [ hex, mossy ] rockOf()'s. @returns (a part at a time) { group, solid (the big ones, to run into), count, update( camera ) }, or null */
export function* rockParts( list, [ hex, mossy ] ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], kit = rockShapes(), solid = new Solid(), sets = new Map(), setOf = name => { if ( ! sets.has( name ) ) sets.set( name, new FrontCopies( kit[ name ].near, { plain: kit[ name ].far, near: NEAR } ) ); return sets.get( name ); };
	let hard = 0;
	group.name = 'rocks';
	for ( const { kind, at: [ e, n ], size, y, heading, pitch, seed, wet } of list ) {

		// (Each squeezed and stretched its own way.)
		const tone = 0.9 + 0.2 * ( seed * 29 % 1 ), colour = [ 16, 8, 0 ].reduce( ( sum, k ) => sum + ( Math.min( 255, Math.round( ( hex >> k & 255 ) * tone ) ) << k ), 0 ), long = 0.88 + 0.3 * ( seed * 17 % 1 );
		if ( kind === 'boulder' ) setOf( wet ? 'tide' : mossy ? 'moss' : 'bare' ).add( e, y, n, heading, 0, size * long, size * ( 0.8 + 0.4 * ( seed * 7 % 1 ) ), size / long, colour );
		else setOf( kind === 'stones' ? kind : mossy ? 'mossledge' : 'ledge' ).add( e, y, n, heading, pitch, size * long, size, size / long, colour );
		if ( kind === 'boulder' && size > 1.3 ) { solid.box( e, n, y - 0.5, y + size * 0.5, { x: Math.sin( heading ), y: Math.cos( heading ) }, size * 0.33, size * 0.36, 0xffffff ); hard ++; }

	}
	for ( const [ name, set ] of sets ) yield* set.building( group, cells, /ledge|stones/.test( name ) ? false : 'near', SEEN );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	let walls = null;
	if ( hard ) { walls = new Group(); const mesh = solid.mesh( new MeshBasicMaterial(), 'rocks' ); mesh.visible = false; walls.add( mesh ); }
	return { group, solid: walls, count: list.length, update( camera ) { showCells( cells, camera ); } };

}
