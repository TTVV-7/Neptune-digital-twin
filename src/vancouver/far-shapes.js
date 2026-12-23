// The country from afar: the whole map's ground on a coarse grid, coloured by what's there, in
// blocks, and its bigger buildings as boxes. Where nearer tiles are loaded the page doesn't draw it.

import { heightsOf } from './tile-data.js';
import { bridgesOf } from './landmarks.js';
import { MeshBuilder, chance, rgb, shade } from './mesh-builder.js';

// What the file's numbers say is there: nothing said, homes, works, grass, woods, sand, rock, lake, sea.
const COLOURS = [ 0x8a8f74, 0x84886c, 0x95948c, 0x7c9553, 0x4a5a36, 0xc9bb97, 0x8c8a85, 0x3d5f6b, 0x3d5f6b ].map( rgb );
const LAKE = 7, SEA = 8;
const BLOCK = 72; // points of the grid a side

export function farOf( data ) {

	const { west, north, spacing, columns, rows } = data;
	const h = heightsOf( data.ground, rows, columns, 10 );
	const every = 2;
	const at = ( c, r ) => {

		const k = Math.min( r, rows - 1 ) * columns + Math.min( c, columns - 1 );
		return data.kinds[ k ] === SEA ? - 0.4 : h[ k ];

	};
	const blocks = [];
	for ( let r0 = 0; r0 < rows - 1; r0 += BLOCK ) for ( let c0 = 0; c0 < columns - 1; c0 += BLOCK ) {

		const w = Math.min( BLOCK, columns - 1 - c0 ), t = Math.min( BLOCK, rows - 1 - r0 );
		const nc = Math.ceil( w / every ) + 1, nr = Math.ceil( t / every ) + 1;
		const position = new Float32Array( nc * nr * 3 ), normal = new Int8Array( nc * nr * 4 ), colour = new Uint8Array( nc * nr * 4 );
		for ( let r = 0, v = 0; r < nr; r ++ ) for ( let c = 0; c < nc; c ++, v ++ ) {

			const cc = Math.min( c0 + c * every, columns - 1 ), rr = Math.min( r0 + r * every, rows - 1 );
			position.set( [ - ( west + cc * spacing ), at( cc, rr ), north - rr * spacing ], v * 3 );
			const dx = ( at( cc + 1, rr ) - at( Math.max( cc - 1, 0 ), rr ) ) / ( 2 * spacing ), dy = ( at( cc, Math.max( rr - 1, 0 ) ) - at( cc, rr + 1 ) ) / ( 2 * spacing );
			const l = 127 / Math.hypot( dx, dy, 1 );
			normal.set( [ dx * l, l, - dy * l, 0 ], v * 4 );
			const kind = data.kinds[ rr * columns + cc ];
			colour.set( [ ...shade( COLOURS[ kind ], kind === SEA || kind === LAKE ? 1 : 0.88 + 0.24 * chance( cc, rr ) ), 255 ], v * 4 );

		}

		const index = [];
		for ( let r = 0; r < nr - 1; r ++ ) for ( let c = 0; c < nc - 1; c ++ ) {

			const a = r * nc + c;
			index.push( a, a + nc, a + 1, a + 1, a + nc, a + nc + 1 );

		}

		blocks.push( { position, normal, colour, index: new Uint16Array( index ) } );

	}

	const towers = new MeshBuilder();
	for ( const [ x, y, l, w, angle, bottom, top, kind ] of data.blocks ) {

		const a = angle * Math.PI / 180;
		const c = shade( rgb( kind === 3 ? 0x8d979c : kind === 5 ? 0xb9bab4 : 0xb8b8b1 ), 0.85 + 0.25 * chance( x, y ) );
		towers.box( x, y, bottom - 3, top, l / 2, w / 2, Math.cos( a ), Math.sin( a ), c, shade( c, 0.92 ) );

	}

	return { blocks, towers: towers.done(), bridges: bridgesOf( data ) };

}
