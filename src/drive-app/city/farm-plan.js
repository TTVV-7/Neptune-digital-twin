import { clearOf, roundsBy } from './round-fields.js';

// Farms, by what's grown on them. The open map draws a farm's outline and often says more: a vineyard, an orchard and
// of which trees, glasshouses, and a field's crop ( crop=rice ). place.js marks each spot of the ground with its kind of
// farm and which way its rows run; build.js colours it from here, and farms.js sets the rows out close by, from
// rowsIn(). Where the map says only "farmland", it's a plain field: nothing is made up about what grows there.
//
// Plain data and sums: asked in the page, its workers and node ( scripts/test-city-farms.mjs ).

// name: what it's called on screen. ground: its earth's colour, seen from far. gap: metres between rows; step: along one.
// closed: it hides the ground, which past where it's set out is the crop's own colour (ground-materials.js).
// shape: farms.js's. tint: the plant's colour ( and `flower` what's on it ). meadow: the ground is grass, not tilled.
export const FARMS = [ null,
	{ id: 'field', name: 'Farm field', ground: 0x788851, gap: 3.6, step: 5, shape: 'furrow', tint: 0x86964a, closed: true },
	{ id: 'pasture', name: 'Pasture', ground: 0x93b05c, gap: 34, step: 30, shape: 'bale', tint: 0xcdb568, meadow: true, sparse: 0.22 },
	{ id: 'farmyard', name: 'Farmyard', ground: 0xa5906c, gap: 17, step: 17, shape: 'yard', sparse: 0.45 },
	{ id: 'vineyard', name: 'Vineyard', ground: 0xb29a6b, gap: 2.8, step: 3.3, shape: 'vine', tint: 0x4f7a2e },
	{ id: 'orchard', name: 'Orchard', ground: 0x8fa255, gap: 5.5, step: 4.5, shape: 'tree', tint: 0x4f7d34 },
	{ id: 'olives', name: 'Olive grove', ground: 0xb7a678, gap: 7, step: 6.5, shape: 'tree', tint: 0x8a9a6e },
	{ id: 'apples', name: 'Apple orchard', ground: 0x8aa352, gap: 5, step: 3.6, shape: 'tree', tint: 0x4b7a33, flower: 0xc4342c },
	{ id: 'citrus', name: 'Citrus grove', ground: 0xa99c62, gap: 6, step: 4.5, shape: 'tree', tint: 0x2f662c, flower: 0xf09a1f },
	{ id: 'cherries', name: 'Cherry orchard', ground: 0x8aa352, gap: 5.5, step: 4.5, shape: 'tree', tint: 0x45732f, flower: 0x8e1426 },
	{ id: 'nuts', name: 'Nut orchard', ground: 0xae9b6e, gap: 7, step: 6, shape: 'tree', tint: 0x66893b },
	{ id: 'palms', name: 'Palm plantation', ground: 0x8d8a50, gap: 8.5, step: 8, shape: 'palm', tint: 0x3f7a2c },
	{ id: 'bananas', name: 'Banana plantation', ground: 0x86904e, gap: 4, step: 3.2, shape: 'banana', tint: 0x6ca338 },
	{ id: 'greenhouses', name: 'Greenhouses', ground: 0xb4ada0, gap: 9.5, step: 8, shape: 'house' },
	{ id: 'nursery', name: 'Plant nursery', ground: 0xa9976c, gap: 2.6, step: 4.68, shape: 'bush', tint: 0x4c8a3c },
	{ id: 'rice', name: 'Rice paddies', ground: 0x969247, gap: 2.4, step: 3, shape: 'tuft', tint: 0x93c24a, closed: true },
	{ id: 'grain', name: 'Grain field', ground: 0xd2ab5c, gap: 2.2, step: 5, shape: 'crop', tint: 0xdcbc55, closed: true },
	{ id: 'corn', name: 'Corn field', ground: 0x7f9649, gap: 2.4, step: 3, shape: 'corn', tint: 0x5f8f2c, flower: 0xd8c16a, closed: true },
	{ id: 'canola', name: 'Canola field', ground: 0xd3c63c, gap: 2.2, step: 4, shape: 'crop', tint: 0x7d9a2e, flower: 0xf6dc12, closed: true },
	{ id: 'sunflowers', name: 'Sunflower field', ground: 0x93893f, gap: 2.4, step: 3, shape: 'sunflower', tint: 0x55802a, flower: 0xf7c515 },
	{ id: 'lavender', name: 'Lavender field', ground: 0xb3a083, gap: 2.4, step: 4, shape: 'bush', tint: 0x8763b8 },
	{ id: 'flowers', name: 'Flower fields', ground: 0x8f8a54, gap: 2.2, step: 4, shape: 'crop', tint: 0x55822f, flower: 0xffffff, bands: [ 0xd8343c, 0xf2c31b, 0xd9559a, 0x7d4bc0, 0xf5f0e8, 0xee7a22 ], closed: true },
	{ id: 'vegetables', name: 'Vegetable field', ground: 0x8e7350, gap: 2.2, step: 4.2, shape: 'bush', tint: 0x6f9a44 },
	{ id: 'berries', name: 'Berry farm', ground: 0xa48d64, gap: 3, step: 4.8, shape: 'bush', tint: 0x4a7446 },
	{ id: 'hops', name: 'Hop yard', ground: 0xa08a60, gap: 3.4, step: 3.4, shape: 'hop', tint: 0x5c8c34 },
	{ id: 'tea', name: 'Tea garden', ground: 0x8a7a4c, gap: 1.9, step: 4.8, shape: 'hedge', tint: 0x3f8234 },
	{ id: 'coffee', name: 'Coffee farm', ground: 0x9a7248, gap: 3, step: 4.4, shape: 'bush', tint: 0x2f6a30 },
	{ id: 'sugarcane', name: 'Sugar cane', ground: 0x86993f, gap: 2.2, step: 2.4, shape: 'corn', tint: 0x86a83a, flower: 0x9fb656, closed: true },
	{ id: 'cotton', name: 'Cotton field', ground: 0xa3855c, gap: 2.4, step: 4.08, shape: 'bush', tint: 0xd9dccb },
	{ id: 'soybeans', name: 'Soybean field', ground: 0x617944, gap: 2.2, step: 5, shape: 'furrow', tint: 0x5a8c34, closed: true },
	{ id: 'potatoes', name: 'Potato field', ground: 0x617949, gap: 2.2, step: 4.2, shape: 'bush', tint: 0x4f7f3a, closed: true },
	{ id: 'pulses', name: 'Pea, bean and lentil field', ground: 0x77895d, gap: 2.2, step: 5, shape: 'furrow', tint: 0x86a24a, closed: true },
	{ id: 'mustard', name: 'Mustard field', ground: 0xc4b23c, gap: 2.2, step: 4, shape: 'crop', tint: 0x87982f, flower: 0xe8c814, closed: true },
	{ id: 'flax', name: 'Flax field', ground: 0x8796a8, gap: 2.2, step: 4, shape: 'crop', tint: 0x6f8f45, flower: 0x7f9fe0, closed: true },
	{ id: 'hay', name: 'Hay field', ground: 0xa9ad5e, gap: 20, step: 18, shape: 'bale', tint: 0xc4a956, sparse: 0.4 },
];

// Rows north and south, as North America's land survey lies: a farmTurn, in steps of 2 degrees from east.
export const NORTH = 45;

const AT = Object.fromEntries( FARMS.map( ( f, i ) => [ f?.id, i ] ) );
export const farmId = name => AT[ name ] ?? 0;

// What a tag's words ( crop, produce or trees ) say is grown.
const WORDS = [
	[ /grape|vine/, 'vineyard' ], [ /olive/, 'olives' ], [ /apple|pear/, 'apples' ], [ /orange|citrus|lemon|lime|mandarin|clementine|grapefruit/, 'citrus' ],
	[ /cherr/, 'cherries' ], [ /almond|walnut|hazel|pecan|pistachio|cashew|macadamia|nut/, 'nuts' ], [ /palm|coconut|date/, 'palms' ], [ /banana|plantain/, 'bananas' ],
	[ /rice|paddy|padi/, 'rice' ], [ /wheat|barley|cereal|grain|oat|rye|millet|sorghum/, 'grain' ], [ /corn|maize/, 'corn' ], [ /rape|canola/, 'canola' ], [ /sunflower/, 'sunflowers' ],
	[ /lavender|lavandin/, 'lavender' ], [ /flower|tulip|bulb|rose/, 'flowers' ], [ /blueberr|strawberr|raspberr|cranberr|blackberr|currant|berr|kiwi/, 'berries' ], [ /^hops?\b/, 'hops' ],
	[ /^tea\b|tea_plant/, 'tea' ], [ /coffee/, 'coffee' ], [ /sugar_?cane/, 'sugarcane' ], [ /cotton/, 'cotton' ], [ /soy/, 'soybeans' ],
	[ /vegetable|potato|onion|cabbage|carrot|lettuce|tomato|pepper|beet|garlic|melon|pumpkin|asparagus/, 'vegetables' ], [ /grass|hay|fodder|alfalfa|clover|pasture/, 'pasture' ],
];
const grown = text => { const word = String( text ?? '' ).toLowerCase().split( /[;,]/ )[ 0 ].trim(); return word ? WORDS.find( ( [ test ] ) => test.test( word ) )?.[ 1 ] ?? null : null; };

// The kind of farm a piece of the map's land use is ( an index into FARMS ), or 0: not a farm.
export function farmOf( p ) {

	const use = p.class;
	if ( ! /^(farmland|farmyard|orchard|vineyard|greenhouse_horticulture|plant_nursery|paddy|meadow)$/.test( use ) ) return 0;
	if ( use === 'meadow' && p.subtype !== 'agriculture' ) return 0;
	let tags = {};
	try { tags = JSON.parse( p.source_tags ?? '{}' ); } catch { /* none we can read */ }
	if ( use === 'vineyard' ) return AT.vineyard;
	if ( use === 'greenhouse_horticulture' ) return AT.greenhouses;
	if ( use === 'plant_nursery' ) return AT.nursery;
	if ( use === 'paddy' ) return AT.rice;
	if ( use === 'meadow' ) return AT.pasture;
	if ( use === 'farmyard' ) return AT.farmyard;
	const what = grown( tags.crop ) ?? grown( tags.trees ) ?? grown( tags.produce );
	// (An orchard's an orchard: a word on it that isn't a tree's, "grass" under them, says nothing.)
	if ( use === 'orchard' ) return AT[ /^(olives|apples|citrus|cherries|nuts|palms|bananas|coffee|berries|vineyard|hops)$/.test( what ) ? what : 'orchard' ];
	return AT[ what ?? 'field' ];

}

// Which way a farm's rows run: along its longest sides, as fields are ploughed. In steps of 2 degrees from east, 0 to 89.
// (Sides running dead east or north are mostly where the map's tiles cut it, and count only where there's nothing else.)
export function turnOf( ring ) {

	for ( const cuts of [ false, true ] ) {

		const long = new Float64Array( 90 );
		let any = 0;
		for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

			const dx = ring[ i ][ 0 ] - ring[ j ][ 0 ], dy = ring[ i ][ 1 ] - ring[ j ][ 1 ], length = Math.hypot( dx, dy );
			if ( length < 4 || ! cuts && ( Math.abs( dx ) < 0.15 || Math.abs( dy ) < 0.15 ) ) continue;
			const turn = Math.round( ( ( Math.atan2( dy, dx ) + Math.PI ) % Math.PI ) * 90 / Math.PI ) % 90;
			long[ turn ] += length * length;
			any ++;

		}

		if ( ! any ) continue;
		let best = 0, most = - 1;
		for ( let t = 0; t < 90; t ++ ) { const sum = long[ ( t + 89 ) % 90 ] + long[ t ] * 2 + long[ ( t + 1 ) % 90 ]; if ( sum > most ) { most = sum; best = t; } }
		return best;

	}

	return 0;

}

const roll = ( a, b ) => ( ( Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453 ) % 1 + 1 ) % 1;

// A ground's cell at a spot ( metres east and north of its middle ), or -1 off it.
export function cellAt( ground, e, n ) {

	const c = Math.round( ( e - ground.west ) / ground.spacing ), r = Math.round( ( ground.north - n ) / ground.spacing );
	return c >= 0 && r >= 0 && c < ground.columns && r < ground.rows ? r * ground.columns + c : - 1;

}

// What's grown at a spot itself: as its cell says, but by a round field's edge as the circle runs ( round-fields.js ).
export function sownAt( ground, e, n ) {

	const moved = clearOf( ground, e, n );
	return moved ? cellAt( ground, ...moved ) : cellAt( ground, e, n );

}

/**
 * What stands in a box of a ground's farms: a plant, a length of row or a building at a time. Rows are counted from the
 * ground's middle, so two boxes side by side share them out with none twice.
 * @param ground with farm and farmTurn ( place.js ); box [ e0, n0, e1, n1 ]; loose how much further apart than the real thing ( a phone )
 * @returns [ { farm, e, n, angle ( radians from east ), along ( m ), across ( the row's number ), roll ( 0 to 1 ) } ]
 */
export function rowsIn( ground, [ e0, n0, e1, n1 ], { loose = 1 } = {} ) {

	const { farm, farmTurn, columns, rows, spacing, west, north } = ground;
	const out = [];
	if ( ! farm ) return out;
	const here = new Set();
	// (The round fields whose edge comes through the box, or none.)
	const near = { ...ground, rounds: roundsBy( ground.rounds, [ e0, n0, e1, n1 ] ) }, more = near.rounds.length ? 1 : 0;
	const c0 = Math.max( 0, Math.round( ( e0 - west ) / spacing ) - more ), c1 = Math.min( columns - 1, Math.round( ( e1 - west ) / spacing ) + more );
	const r0 = Math.max( 0, Math.round( ( north - n1 ) / spacing ) - more ), r1 = Math.min( rows - 1, Math.round( ( north - n0 ) / spacing ) + more );
	for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) { const i = r * columns + c; if ( farm[ i ] ) here.add( farm[ i ] * 100 + farmTurn[ i ] ); }
	for ( const key of here ) {

		const id = Math.floor( key / 100 ), turn = key % 100, type = FARMS[ id ];
		const angle = turn * Math.PI / 90, dx = Math.cos( angle ), dy = Math.sin( angle );
		const gap = type.gap * loose, step = type.step;
		const corners = [ [ e0, n0 ], [ e1, n0 ], [ e0, n1 ], [ e1, n1 ] ];
		const us = corners.map( ( [ x, y ] ) => x * dx + y * dy ), vs = corners.map( ( [ x, y ] ) => y * dx - x * dy );
		const mine = ( e, n ) => { const i = sownAt( near, e, n ); return i >= 0 && farm[ i ] === id && farmTurn[ i ] === turn; };
		for ( let k = Math.ceil( Math.min( ...vs ) / gap ); k * gap <= Math.max( ...vs ); k ++ ) for ( let j = Math.floor( Math.min( ...us ) / step ); j * step <= Math.max( ...us ); j ++ ) {

			const u = ( j + 0.5 ) * step, v = k * gap;
			const e = u * dx - v * dy, n = u * dy + v * dx;
			if ( e < e0 || e >= e1 || n < n0 || n >= n1 || ! mine( e, n ) ) continue;
			// (A row stops short of its farm's edge, not past it.)
			if ( ! mine( e - dx * step * 0.4, n - dy * step * 0.4 ) || ! mine( e + dx * step * 0.4, n + dy * step * 0.4 ) ) continue;
			const chance = roll( j + id * 13, k );
			if ( type.sparse && chance > type.sparse ) continue;
			out.push( { farm: id, e, n, angle, along: step, across: k, roll: roll( k + 7, j ) } );

		}

	}

	return out;

}

// A government's crop map ( crop-map.js ) on a ground's farms: it names the crop of a plain field, and of tilled ground
// the open map draws no farm on. A farm the open map names stands as it is. `tilled( i )`: whether the ground there is
// bare of anything else ( 2: field or bare earth, 1: grass, 0: not to be sown ).
export function sow( farm, farmTurn, crops, tilled ) {

	const field = AT.field, pasture = AT.pasture;
	let n = 0;
	for ( let i = 0; i < farm.length; i ++ ) {

		const id = crops[ i ];
		if ( ! id || farm[ i ] && farm[ i ] !== field ) continue;
		if ( ! farm[ i ] ) {

			// (Grass that's only grass to look at isn't made a pasture, in a town's parks and verges.)
			const open = tilled( i );
			if ( ! open || id === pasture && open < 2 ) continue;
			farmTurn[ i ] = NORTH;

		}

		farm[ i ] = id;
		n ++;

	}

	return n;

}
