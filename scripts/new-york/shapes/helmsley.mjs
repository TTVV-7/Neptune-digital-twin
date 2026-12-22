import { box, dome, loft, round, spire } from '../shape.mjs';

// The Helmsley (New York Central) Building, across the end of Park Avenue: limestone wings round a tower with a
// row of columns under its cornice, a steep green copper roof with gilded ridges and windows in it, and a
// gilded lantern on top. The avenue's two ramps go in through arches on the north side.
const wall = '#cabfa6', gold = { finish: 'metal', wall: '#d0a545' }, copper = { finish: 'ribs', wall: '#86a390' }, pale = { finish: 'stone', wall: '#d3c9b3' };
const brick = { style: 'granite', wall, glass: 'smoke', floor: 3.65, bay: 3.1 };
const X = 5.3, Z = 24.6, low = [ [ - 15.6, 7 ], [ 26.2, 7 ], [ 26.2, 42.2 ], [ - 15.6, 42.2 ] ], high = [ [ 0.6, 19.9 ], [ 10, 19.9 ], [ 10, 29.3 ], [ 0.6, 29.3 ] ];
const lerp = ( a, b, t ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ];
const foot = 131.6, top = 152;
// A dark arched way in on the north side.
const way = z => loft( [ [ 4.4, 0 ], [ 4.4, 7 ], [ 3.8, 9.2 ], [ 2.4, 10.8 ], [ 0.1, 11.6 ] ].map( ( [ w, y ] ) => [ box( 26, z - w, 28.3, z + w ), y ] ), { finish: 'stone', wall: '#25272a' } );
const round8 = r => round( X, Z, r, r, 8 );
export default {
	id: 'helmsley', at: [ 40.754453, - 73.97628 ], heading: 29.6, pieces: [
		{ ring: [ [ - 28.4, 68.4 ], [ - 28.5, - 35.7 ], [ 31.6, - 36.1 ], [ 31.8, 1.7 ], [ 28, 3.4 ], [ 27.3, 5.4 ], [ 27.7, 43 ], [ 29.3, 45.8 ], [ 31.8, 47.5 ], [ 31.7, 68.4 ] ], y: [ 0, 14.6 ], ...brick, style: 'rockefeller', floor: 7.3, bay: 5 },
		{ ring: [ [ - 28.4, 68.2 ], [ - 28.4, - 35.7 ], [ 31.5, - 36 ], [ 31.5, 1.8 ], [ 27.2, 5.4 ], [ 27.2, 43 ], [ 31.5, 47.3 ], [ 31.5, 68.2 ] ], y: [ 14.6, 21.9 ], ...brick },
		// The wings, round two light courts.
		{ ring: box( - 28.3, - 35.6, - 7.3, 6 ), y: [ 21.9, 65.7 ], ...brick },
		{ ring: [ [ 10.4, - 35.9 ], [ 31.4, - 35.9 ], [ 31.4, 1.8 ], [ 27.1, 5.4 ], [ 10.4, 5.4 ] ], y: [ 21.9, 65.7 ], ...brick },
		{ ring: box( - 28.2, 6, - 16.8, 43 ), y: [ 21.9, 65.7 ], ...brick },
		{ ring: box( - 28.3, 43, - 8.8, 68.1 ), y: [ 21.9, 65.7 ], ...brick },
		{ ring: [ [ 11.8, 43.1 ], [ 27.1, 43.1 ], [ 31.4, 47.3 ], [ 31.4, 68.1 ], [ 11.8, 68.1 ] ], y: [ 21.9, 65.7 ], ...brick },
		{ ring: box( - 8.8, 43, 11.8, 54 ), y: [ 21.9, 65.7 ], ...brick },
		// The tower: its columned top, a deep cornice.
		{ ring: box( - 16.9, 6, 27.3, 43.2 ), y: [ 21.9, 116.8 ], ...brick },
		{ ring: box( - 17.4, 5.5, 27.8, 43.7 ), y: [ 116.8, 117.8 ], ...pale },
		{ ring: box( - 16.7, 6.2, 27.1, 43 ), y: [ 117.8, 129.6 ], style: 'civic', wall, glass: 'smoke', floor: 5.9, bay: 3.4 },
		{ ring: box( - 17.8, 5.1, 28.2, 44.1 ), y: [ 129.6, foot ], ...pale },
		// The roof, its ridges, and two rows of windows on each side.
		{ ring: low, y: [ foot, top ], top: high, ...copper },
		...low.map( ( q, i ) => {

			const out = [ Math.sign( q[ 0 ] - X ), Math.sign( q[ 1 ] - Z ) ], w = 0.7, h = high[ i ], put = ( [ x, z ], a, b ) => [ x + a * out[ 0 ], z + b * out[ 1 ] ];
			return { ring: [ put( q, 0.35, 0.35 ), put( q, 0.35, - w * 2 ), put( q, - 1.5, - 1.5 ), put( q, - w * 2, 0.35 ) ], y: [ foot, top ], top: [ put( h, 0.35, 0.35 ), put( h, 0.35, - w * 2 ), put( h, - 1.5, - 1.5 ), put( h, - w * 2, 0.35 ) ], ...gold };

		} ),
		...low.flatMap( ( q, i ) => [ [ 0.3, 0.04, 3.6, 1.5 ], [ 0.7, 0.04, 3.6, 1.5 ], [ 0.5, 0.36, 2.8, 1.2 ] ].map( ( [ along, up, tall, half ] ) => {

			const r = low[ ( i + 1 ) % 4 ], a = lerp( q, high[ i ], up ), b = lerp( r, high[ ( i + 1 ) % 4 ], up ), m = lerp( a, b, along ), l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), ux = ( b[ 0 ] - a[ 0 ] ) / l, uz = ( b[ 1 ] - a[ 1 ] ) / l;
			const put = ( s, out ) => [ m[ 0 ] + ux * s + uz * out, m[ 1 ] + uz * s - ux * out ], y = foot + ( top - foot ) * up;
			return { ring: [ put( - half, 0.3 ), put( half, 0.3 ), put( half, - 4 ), put( - half, - 4 ) ], y: [ y, y + tall ], top: [ put( - half * 0.3, 0.3 ), put( half * 0.3, 0.3 ), put( half * 0.3, - 4 ), put( - half * 0.3, - 4 ) ], ...gold };

		} ) ),
		{ ring: box( 0, 19.3, 10.6, 29.9 ), y: [ top, top + 1.2 ], ...gold },
		{ ring: round8( 3.6 ), y: [ top + 1.2, 159.2 ], finish: 'glow', wall: '#a88a48' },
		...[ 0, 1, 2, 3 ].map( i => { const a = ( i + 0.5 ) * Math.PI / 2, x = X + Math.cos( a ) * 3.7, z = Z + Math.sin( a ) * 3.7; return { ring: box( x - 0.8, z - 0.8, x + 0.8, z + 0.8 ), y: [ top + 1.2, 159.2 ], ...gold }; } ),
		{ ring: round8( 4.9 ), y: [ 159.2, 160 ], ...gold },
		...dome( round8( 4 ), 160, 4.2, gold, 3 ),
		spire( round8( 0.9 ).filter( ( _, i ) => i % 2 ), 163.8, 172.2, gold ),
		...way( 9.4 ), ...way( 35 ),
	],
};
