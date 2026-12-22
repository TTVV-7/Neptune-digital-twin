// Hometown Heist's colours (the 2D game, src/drive-app/heist/): an illustrated street map, paper, ink and a few
// loud paints. Shared by the map's worker, which bakes them into the ground and the buildings, and
// the page.

const rgb = hex => [ hex >> 16, hex >> 8 & 255, hex & 255 ];

export const INK = 0x241d3d;
export const DAY = {
	land: rgb( 0xf0d9ae ), block: rgb( 0xeccf9c ), kerb: rgb( 0x6a5a78 ), walk: rgb( 0xfbeccb ), road: rgb( 0x57527a ), lane: rgb( 0xfff0cc ),
	path: rgb( 0xf8e3b8 ), grass: rgb( 0x9cc25f ), forest: rgb( 0x6fa552 ), sand: rgb( 0xf9df9d ), water: rgb( 0x2ea7b3 ), shore: rgb( 0xc9efe0 ),
	plaza: rgb( 0xf6dcb4 ), pitch: rgb( 0x7fb657 ), rail: rgb( 0xc9a27c ), steel: rgb( 0x463d5c ), farm: rgb( 0xd9c96f ), pool: rgb( 0x62d3d8 ), works: rgb( 0xdcc4a6 ),
	ink: rgb( INK ),
};

// Roofs, by what the towns of that part of the world mostly look like from above.
const ROOFS = {
	tile: [ 0xe8603c, 0xdb5236, 0xf0774a, 0xc9472f, 0xf28d57, 0xe8603c, 0xf4e6cf, 0xd86a45 ],
	slate: [ 0x5f7f9c, 0x4c6b88, 0x7c97ad, 0xb7553f, 0x8a5a55, 0x6a86a0, 0xe0d4c0 ],
	grid: [ 0xf4e6cf, 0xe9b44c, 0xe8603c, 0x3f8f9c, 0xd9c2a0, 0xf7f0e2, 0xc95f55, 0x7fb0a8, 0xb9a7c4 ],
	mixed: [ 0x3f8f9c, 0xf4e6cf, 0xe9b44c, 0x6f8fc0, 0xe57a5a, 0xf7f0e2, 0xa7bfa0, 0xcf6b7a ],
};
const TOWERS = [ 0x4aa3b5, 0x3b7f9f, 0xf4e6cf, 0x7a6ea8, 0xe9b44c, 0xf7f0e2, 0x55b3a4 ];

export function roofsAt( lat, lon ) {

	if ( lat > 50 && lat < 72 && lon > - 11 && lon < 32 ) return ROOFS.slate;
	if ( lat > 30 && lat <= 50 && lon > - 11 && lon < 42 ) return ROOFS.tile;
	if ( lat > - 40 && lat < 24 && lon > - 95 && lon < - 34 ) return ROOFS.tile;
	if ( lon < - 34 ) return ROOFS.grid;
	return ROOFS.mixed;

}

export function roofColour( roofs, h, top, own ) {

	if ( /^#[0-9a-f]{6}$/i.test( own ?? '' ) ) {

		// (A mapped colour, warmed towards the paper so a black roof isn't a hole in the picture. The many
		// mapped as some grey or beige get one of the town's paints instead, and a neon one is calmed.)
		const c = rgb( parseInt( own.slice( 1 ), 16 ) ), most = Math.max( ...c ), loud = most - Math.min( ...c );
		if ( loud > 60 ) { const calm = loud > 200 ? 0.6 : loud > 150 ? 0.4 : 0, grey = c[ 0 ] * 0.3 + c[ 1 ] * 0.6 + c[ 2 ] * 0.1; return [ 72, 62, 58 ].map( ( warm, i ) => ( c[ i ] + ( grey - c[ i ] ) * calm ) * 0.7 + warm ); }

	}
	const from = top > 30 ? TOWERS : roofs;
	const c = rgb( from[ h % from.length ] ), v = 0.94 + ( h >>> 7 ) % 13 / 100;
	return c.map( x => Math.min( 255, x * v ) );

}

// What each patch of the ground and the buildings is, for the shader's drawn patterns (render.js).
export const PAT = { plain: 0, grass: 1, water: 2, road: 3, walk: 4, flat: 5, wall: 6, sand: 7, tiles: 8, forest: 9, rail: 10, farm: 11 };
export const BIT = { building: 1, water: 2, road: 4, green: 8, walk: 16, wood: 32 };
// The things along a street that can be hit (town.js puts them out, sprites.js draws them).
export const PROPS = [ 'hydrant', 'bin', 'bench', 'lamp', 'cone', 'crate', 'cafe', 'fruit', 'post', 'cycle', 'bollard', 'signal', 'stop' ];
