// The bridges of a city with a river through it (regions.js's `bank`): a row of arches between stone piers, a footway
// each side of the road, a parapet and lamps, where the open map has only lines. The map draws one as many short pieces,
// often two carriageways side by side with a footpath either side: riverSpans() finds which go together, where the whole
// thing leaves one bank and meets the other, how wide it is and how high it should run; place.js lays its roads so,
// riverWorks() draws the rest of it (landmarks.js: it can be bumped into), and bridges.js the lamps over its piers. (A bridge with a model of its own isn't one of these, nor one hung from towers.)
//
// Plain JS, positions in metres (east, north), so it's tested in node (scripts/test-city-river-bridges.mjs).

const PORTLAND = 0xd9d5c8, GREY = 0xb3aea2, PARIS = 0xd3c6a8, TRAVERTINE = 0xdacdb2, BRICK = 0xb98a68, SANDSTONE = 0x9a8d75, PIETRA = 0xc7ac80, MARBLE = 0xe9e4d8;

// What some well-known ones are: how many arches, what they're made of ( iron: the colour of their ribs and parapet ), the stone of their piers.
// (beam: no arches, a straight girder from pier to pier; rail: an iron railing of that colour for a parapet; wall: a parapet with no gaps in it; saints: so many statues a side; thick: from the arch's crown to the road, m.)
const KNOWN = [
	[ /westminster bridge/i, { arches: 7, iron: 0x5f8f6b, stone: GREY } ],
	[ /lambeth bridge/i, { arches: 5, iron: 0x9b3a38, stone: PORTLAND } ],
	[ /vauxhall bridge/i, { arches: 5, iron: 0xb4502f, stone: PORTLAND } ],
	[ /waterloo bridge/i, { arches: 5, stone: PORTLAND, plain: true } ],
	[ /blackfriars/i, { arches: 5, iron: 0xa8403a, stone: GREY } ],
	[ /southwark bridge/i, { arches: 5, iron: 0x5c7f72, stone: PORTLAND } ],
	[ /london bridge/i, { arches: 3, stone: 0xcac7be, plain: true } ],
	[ /battersea bridge/i, { arches: 5, iron: 0x3f6650, stone: GREY } ],
	[ /putney bridge/i, { arches: 5, stone: PORTLAND } ],
	[ /alexandre/i, { arches: 1, iron: 0x9aa49c, stone: PARIS } ],
	// (Rome's. Its angels: so many a side, on the parapets of the bridge to the castle.)
	[ /ponte sant.angelo/i, { arches: 5, stone: TRAVERTINE, angels: 5 } ],
	[ /ponte (vittorio|umberto|principe|giuseppe mazzini|margherita|regina|duca|sublicio)/i, { arches: 3, stone: TRAVERTINE } ],
	[ /ponte cavour/i, { arches: 5, stone: TRAVERTINE } ],
	[ /ponte (garibaldi|palatino)/i, { arches: 4, iron: 0x6d7a74, stone: TRAVERTINE } ],
	[ /ponte (sisto|cestio|fabricio|milvio)/i, { arches: 3, stone: 0xcbb28f, ring: BRICK } ],
	// (Prague's, Florence's, Berlin's, Vienna's, Budapest's, Amsterdam's.)
	[ /karl[uů]v most/i, { arches: 16, stone: SANDSTONE, wall: true, saints: 15, thick: 1.5 } ],
	[ /m[aá]nes[uů]v|jir[aá]sk[uů]v/i, { arches: 4, stone: 0xb7ad99 } ],
	[ /most legi[ií]/i, { arches: 9, stone: 0xbcae95 } ],
	[ /palack[eé]ho/i, { arches: 7, stone: 0xb3a083 } ],
	[ /[cč]ech[uů]v/i, { arches: 3, iron: 0x3f5a52, stone: 0xbfb49e } ],
	[ /ponte (a )?santa trinita/i, { arches: 3, stone: PIETRA, wall: true, thick: 1.1, saints: 2, white: true } ],
	[ /ponte alla carraia/i, { arches: 5, stone: PIETRA, wall: true } ],
	[ /ponte alle grazie/i, { arches: 4, stone: 0xb9ab94, plain: true } ],
	[ /schlo[sß]+br[uü]cke/i, { arches: 3, stone: 0xb89f86, rail: 0x2c3a35, saints: 4, white: true } ],
	[ /margit h[ií]d/i, { arches: 6, iron: 0xc9b56a, stone: 0xcfc4ac } ],
	[ /hohenzollernbr/i, { arches: 3, iron: 0x5f7d6b, stone: 0xb7ab92 } ],
	[ /o'connell bridge/i, { arches: 3, stone: 0xb0ab9e } ],
	[ /(annunciation|anichkov|аничков|благовещенск)/i, { arches: 3, stone: 0x9a7f78, rail: 0x1c2422 } ],
	[ /blauwbrug/i, { arches: 3, stone: 0xb7a98f, rail: 0x3f5f7a } ],
	[ /erasmus ?(brug|bridge)/i, { arches: 1, beam: true, stone: 0xd3dadd, cope: 0xe2e6e7, rail: 0xc9d1d4, thick: 2 } ],
	[ /willems ?(brug|bridge)/i, { arches: 3, beam: true, iron: 0xb23a2c, stone: 0xb9b8b2, thick: 2.6 } ],
	[ /pont (de )?bir|pont de grenelle|pont mirabeau/i, { arches: 3, iron: 0x7d9480, stone: PARIS } ],
];

// What the bridges of each part of the world are built of, but for those known by name.
//   bay: about how long an arch is (m); floor: the colour of its footways.
const STYLES = {
	paris: { stone: PARIS }, rome: { stone: TRAVERTINE }, prague: { stone: 0xb0a48c }, florence: { stone: PIETRA, wall: true }, vienna: { stone: 0xc6bba4, plain: true }, budapest: { stone: 0xcfc4ac }, berlin: { stone: 0xb39a80, rail: 0x2c3a35, bay: 17 },
	// (Amsterdam's: brown brick with a ring of pale stone round the arch, an iron railing; Venice's: brick and white stone.)
	amsterdam: { stone: 0x7a5446, ring: 0xcdbf9f, cope: 0xc3b799, rail: 0x1e2a27, floor: 0x7d5a4a, bay: 9, thick: 0.62 }, venice: { stone: 0xab7560, ring: MARBLE, cope: MARBLE, floor: 0x9d978b, bay: 16, thick: 0.6 },
	dresden: { stone: 0xb59f78, bay: 17 }, strasbourg: { stone: 0xb98d78, cope: 0xc9a08c, rail: 0x2f3a36, bay: 11 }, riga: { stone: 0xa39a90, rail: 0x3c4844, bay: 18 }, frankfurt: { stone: 0xa5715a, cope: 0xb98a72, rail: 0x3c4844, bay: 20 }, helsinki: { stone: 0xa39a90, rail: 0x2c3a35, bay: 15 }, oslo: { stone: 0xa39d95, rail: 0x2c3a35, bay: 15 }, salzburg: { stone: 0xa8a294, rail: 0x3a4a44, bay: 18 }, lucerne: { stone: 0xa9a496, rail: 0x3c4844, bay: 17 }, bern: { stone: 0xa9a692, rail: 0x3c4844, bay: 22 }, geneva: { stone: 0xb9b4a6, rail: 0x3c4844, bay: 20 }, rotterdam: { beam: true, stone: 0x9a948a, rail: 0x3c4a50, bay: 20 }, zurich: { stone: 0xaaa492, rail: 0x2c3230, bay: 16 }, york: { stone: 0xb5a98c, cope: 0xc6ba9c, rail: 0x35564c, bay: 24 }, mostar: { stone: 0xbdb39f, cope: 0xc9c0ad, bay: 16 }, avignon: { stone: 0xc4b491, cope: 0xd0c19f, bay: 24 }, carcassonne: { stone: 0xbfa67c, cope: 0xcdb78f, bay: 14 }, bath: { stone: 0xc9b285, cope: 0xd8c59b, rail: 0x2c3a35, bay: 16 }, gdansk: { stone: 0x97705a, cope: 0xb3a48c, rail: 0x2c3a35, bay: 14 }, flanders: { stone: 0x8f6a52, ring: 0xc2b59b, cope: 0xb7ab92, bay: 9, thick: 0.62 },
	hamburg: { stone: 0x8a4f3c, ring: 0xc2b59b, cope: 0xb7ab92, bay: 16 }, copenhagen: { stone: 0x9a938a, rail: 0x26332f, bay: 14 }, stockholm: { stone: 0xa0978b, rail: 0x2c3a35, bay: 17 }, dublin: { stone: 0xaaa598, bay: 15 }, munich: { stone: 0xbfb296 },
	heidelberg: { stone: 0xa9695a, rail: 0x3f4a46, bay: 24 }, nuremberg: { stone: 0xa5806a, cope: 0xb99a80, wall: true, bay: 14 }, krumlov: { beam: true, stone: 0x8a7258, rail: 0x5f4a36, bay: 16 }, toledo: { stone: 0xa58a68, cope: 0xb79c78, wall: true, bay: 20 }, lyon: { stone: 0xcabda2, rail: 0x3c4844, bay: 24 }, pisa: { stone: PIETRA, wall: true }, verona: { stone: 0xbfae93, cope: 0xd9cfba, bay: 14 }, moscow: { stone: 0xa79d90, rail: 0x2c3230 }, petersburg: { stone: 0x9d8f86, rail: 0x1c2422, bay: 18 }, edinburgh: { stone: 0x8f836f }, porto: { stone: 0x9a9284 }, turin: { stone: 0xa39d92, rail: 0x2c4a3c, bay: 24 },
};
const known = ( name, region ) => ( { ...STYLES[ region ], ...KNOWN.find( ( [ test ] ) => test.test( name ) )?.[ 1 ] } );

// How wide its footways are (m), between the road's edge and the parapet, where its region doesn't say.
const FOOTWAY = 2.7;

const median = list => [ ...list ].sort( ( a, b ) => a - b )[ list.length >> 1 ];

/**
 * @param pieces the decks: [ { points: [ [ e, n ], ... ], heights (m), width, path, name } ]
 * @param wet ( e, n ) => whether there's water there
 * @returns [ { name, at: [ e, n ], dir: [ ue, un ], from, to (m along, bank to bank), left, right (its road's edges, m to the right of the line), ends: [ height, height ], bend: [ m to the right ] if it isn't straight, roads: [ piece ], paths: [ piece ] } ]
 */
export function riverSpans( pieces, wet ) {

	const length = p => p.points.reduce( ( sum, q, i ) => i ? sum + Math.hypot( q[ 0 ] - p.points[ i - 1 ][ 0 ], q[ 1 ] - p.points[ i - 1 ][ 1 ] ) : 0, 0 );
	const over = p => p.points.some( q => wet( ...q ) );
	const taken = new Set(), found = [];
	const main = pieces.map( ( p, k ) => ( { p, k, long: length( p ) } ) ).filter( o => ! o.p.path && over( o.p ) && o.long > 6 ).sort( ( a, b ) => b.long - a.long );
	for ( const seed of main ) {

		if ( taken.has( seed.k ) ) continue;
		// Its line: through the longest piece, then through all that run with it.
		let at = seed.p.points[ 0 ], end = seed.p.points[ seed.p.points.length - 1 ], dir = null, group = [], paths = [];
		for ( let pass = 0; pass < 3; pass ++ ) {

			const l = Math.hypot( end[ 0 ] - at[ 0 ], end[ 1 ] - at[ 1 ] ) || 1;
			dir = [ ( end[ 0 ] - at[ 0 ] ) / l, ( end[ 1 ] - at[ 1 ] ) / l ];
			const own = q => [ ( q[ 0 ] - at[ 0 ] ) * dir[ 0 ] + ( q[ 1 ] - at[ 1 ] ) * dir[ 1 ], ( q[ 0 ] - at[ 0 ] ) * dir[ 1 ] - ( q[ 1 ] - at[ 1 ] ) * dir[ 0 ] ];
			group = [ { k: seed.k, own: seed.p.points.map( own ) } ];
			// (Joined on to it end to end, or side by side with no room between.)
			for ( let more = true; more; ) {

				more = false;
				for ( const [ k, p ] of pieces.entries() ) {

					if ( p.path || taken.has( k ) || group.some( g => g.k === k ) ) continue;
					const line = p.points.map( own ), a = line[ 0 ], b = line[ line.length - 1 ];
					if ( Math.abs( b[ 1 ] - a[ 1 ] ) > 0.22 * Math.abs( b[ 0 ] - a[ 0 ] ) + 0.5 ) continue;
					const lo = Math.min( a[ 0 ], b[ 0 ] ), hi = Math.max( a[ 0 ], b[ 0 ] ), z = ( a[ 1 ] + b[ 1 ] ) / 2;
					if ( ! group.some( g => { const s = g.own.map( q => q[ 0 ] ), y = median( g.own.map( q => q[ 1 ] ) ); return Math.max( ...s ) > lo - 3 && Math.min( ...s ) < hi + 3 && Math.abs( y - z ) < ( pieces[ g.k ].width + p.width ) / 2 + 5; } ) ) continue;
					group.push( { k, own: line } );
					more = true;

				}

			}

			const all = group.flatMap( g => g.own ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] ), some = Math.max( 1, all.length >> 2 );
			const mean = list => list.reduce( ( m, q ) => [ m[ 0 ] + q[ 0 ] / list.length, m[ 1 ] + q[ 1 ] / list.length ], [ 0, 0 ] );
			if ( pass < 2 ) {

				const p = mean( all.slice( 0, some ) ), q = mean( all.slice( - some ) ), out = ( [ s, z ] ) => [ at[ 0 ] + dir[ 0 ] * s + dir[ 1 ] * z, at[ 1 ] + dir[ 1 ] * s - dir[ 0 ] * z ];
				[ at, end ] = [ out( p ), out( q ) ];

			} else paths = pieces.map( ( p, k ) => ( { k, own: p.points.map( own ) } ) ).filter( g => pieces[ g.k ].path && ! taken.has( g.k ) );

		}

		for ( const g of group ) taken.add( g.k );
		const along = group.flatMap( g => g.own.map( q => q[ 0 ] ) ), first = Math.min( ...along ), last = Math.max( ...along );
		// From bank to bank: the longest stretch over water, islands no longer than a pier's across it or not.
		const water = s => wet( at[ 0 ] + dir[ 0 ] * s, at[ 1 ] + dir[ 1 ] * s );
		let best = null, open = null, dry = 0;
		for ( let s = first; s <= last; s += 1 ) {

			if ( water( s ) ) { open ??= [ s, s ]; open[ 1 ] = s; dry = 0; if ( ! best || open[ 1 ] - open[ 0 ] > best[ 1 ] - best[ 0 ] ) best = open; } else if ( ( dry ++ ) > 16 ) open = null;

		}

		if ( ! best || best[ 1 ] - best[ 0 ] < 8 ) continue;
		const from = Math.max( first, best[ 0 ] - 4 ), to = Math.min( last, best[ 1 ] + 4 );
		const inside = group.map( g => ( { ...g, own: g.own.filter( q => q[ 0 ] > from - 12 && q[ 0 ] < to + 12 ) } ) ).filter( g => g.own.length );
		if ( ! inside.length ) continue;
		const left = Math.min( ...inside.map( g => Math.min( ...g.own.map( q => q[ 1 ] ) ) - pieces[ g.k ].width / 2 ) ), right = Math.max( ...inside.map( g => Math.max( ...g.own.map( q => q[ 1 ] ) ) + pieces[ g.k ].width / 2 ) );
		// (Too crooked to be one bridge, or wider than any: a road along the river, a junction over it.)
		if ( right - left > 46 || inside.some( g => { const z = g.own.map( q => q[ 1 ] ); return Math.max( ...z ) - Math.min( ...z ) > 5; } ) ) continue;
		// How high it is at each bank, by the carriageway that's higher there.
		const height = s => Math.max( ...group.map( g => {

			const line = pieces[ g.k ].points.length === g.own.length ? g.own : [], h = pieces[ g.k ].heights;
			for ( let i = 1; i < line.length; i ++ ) { const a = line[ i - 1 ][ 0 ], b = line[ i ][ 0 ]; if ( ( s - a ) * ( s - b ) <= 0 && a !== b ) return h[ i - 1 ] + ( h[ i ] - h[ i - 1 ] ) * ( s - a ) / ( b - a ); }
			return - Infinity;

		} ) );
		const ends = [ height( from ), height( to ) ], usual = Math.max( ...inside.flatMap( g => pieces[ g.k ].heights ).filter( Number.isFinite ) );
		for ( const i of [ 0, 1 ] ) if ( ! Number.isFinite( ends[ i ] ) ) ends[ i ] = Number.isFinite( ends[ 1 - i ] ) ? ends[ 1 - i ] : usual;
		const named = group.map( g => pieces[ g.k ].name ).filter( Boolean ), bend = bendOf( inside.map( g => ( { line: g.own, half: pieces[ g.k ].width / 2 } ) ), from, to );
		found.push( { ...bend, name: named.find( n => /bridge|pont|br[uü]cke|ponte|puente|brug|most|híd/i.test( n ) ) ?? named[ 0 ] ?? '', at, dir, from, to, left: bend?.left ?? left, right: bend?.right ?? right, ends, roads: group.map( g => g.k ),
			paths: paths.filter( g => g.own.some( q => q[ 0 ] > from && q[ 0 ] < to ) && g.own.every( q => q[ 1 ] > left - 8 && q[ 1 ] < right + 8 ) ).map( g => g.k ) } );

	}

	return found;

}

// A bridge that isn't straight (Prague's Charles Bridge sways 7 m on its way over): how far its road's middle is off the line, at even
// steps from bank to bank, and its edges from there. Nothing for one that's as good as straight, or whose road isn't the same width all along.
function bendOf( parts, from, to ) {

	const steps = Math.max( 4, Math.round( ( to - from ) / 14 ) ), mids = [], wide = [];
	for ( let i = 0; i <= steps; i ++ ) {

		const s = from + ( to - from ) * i / steps;
		let lo = Infinity, hi = - Infinity;
		for ( const { line, half } of parts ) for ( let k = 1; k < line.length; k ++ ) {

			const [ a, za ] = line[ k - 1 ], [ b, zb ] = line[ k ];
			if ( ( s - a ) * ( s - b ) > 0 || a === b ) continue;
			const z = za + ( zb - za ) * ( s - a ) / ( b - a );
			lo = Math.min( lo, z - half ); hi = Math.max( hi, z + half );

		}
		mids.push( hi < lo ? null : ( lo + hi ) / 2 );
		if ( hi >= lo ) wide.push( hi - lo );

	}
	if ( wide.length < steps - 1 || Math.max( ...wide ) - Math.min( ...wide ) > 1.5 ) return null;
	for ( let i = 0; i <= steps; i ++ ) mids[ i ] ??= mids[ i - 1 ] ?? mids[ i + 1 ] ?? null;
	if ( mids.includes( null ) || Math.max( ...mids ) - Math.min( ...mids ) < 1.2 ) return null;
	const half = Math.max( ...wide ) / 2;
	return { bend: mids.map( z => + z.toFixed( 2 ) ), left: - half, right: half };

}

const bent = ( { bend, from, to }, s ) => {

	if ( ! bend ) return 0;
	const t = Math.min( 1, Math.max( 0, ( s - from ) / ( to - from ) ) ) * ( bend.length - 1 ), i = Math.min( bend.length - 2, Math.floor( t ) );
	return bend[ i ] + ( bend[ i + 1 ] - bend[ i ] ) * ( t - i );

};

// How high one's road runs at s m along it: from bank to bank with no dip between, a little higher in the middle.
export function spanHeight( { from, to, ends, hump = 0 }, s ) {

	const t = Math.min( 1, Math.max( 0, ( s - from ) / ( to - from ) ) ), long = to - from;
	return ends[ 0 ] + ( ends[ 1 ] - ends[ 0 ] ) * t + Math.max( Math.min( 1.1, long * 0.006 ), Math.min( hump, long * 0.03 ) ) * 4 * t * ( 1 - t );

}

// Its arches and piers: what it's known to be made of, how many arches, how long each, how thick the piers between, and where its lamps stand ( [ east, north, height ] ).
export function riverPiers( span, region = null ) {

	const { at, dir, from, to, name = '' } = span, long = to - from, own = known( name, region ), side_ = span.footway ?? FOOTWAY;
	const many = Math.max( 1, Math.min( 16, own.arches && long > own.arches * 14 ? own.arches : Math.round( long / ( own.bay ?? ( long < 60 ? 18 : 32 ) ) ) ) );
	const pier = many > 1 ? Math.min( 4.4, Math.max( long < 40 ? 1 : 1.6, long / many * 0.11 ) ) : 0, bay = ( long + pier ) / many - pier, lamps = [];
	for ( let i = 1; i < many; i ++ ) for ( const side of [ - 1, 1 ] ) {

		const s = from + i * ( bay + pier ) - pier / 2, z = bent( span, s ) + ( side < 0 ? span.left - side_ : span.right + side_ );
		lamps.push( [ at[ 0 ] + dir[ 0 ] * s + dir[ 1 ] * z, at[ 1 ] + dir[ 1 ] * s - dir[ 0 ] * z, spanHeight( span, s ) + 1.5 ] );

	}

	return { known: own, many, pier, bay, lamps: own.angels || own.saints || long < 40 ? [] : lamps };

}

/** Draws one: piers, arches, footways, parapets. ( solid: district.js's Solid. ) */
export function riverWorks( span, solid, region ) {

	const { at, dir, from, to, open = [] } = span, long = to - from, { known, many, pier, bay } = riverPiers( span, region );
	const z0 = span.left - ( span.footway ?? FOOTWAY ), z1 = span.right + ( span.footway ?? FOOTWAY ), masonry = known.stone ?? PORTLAND, iron = known.iron ?? null, cope = known.cope ?? masonry, thick = known.thick ?? ( known.plain ? 1.5 : 1.25 );
	const P = ( s, y, off ) => { const z = off + bent( span, s ); return [ - ( at[ 0 ] + dir[ 0 ] * s + dir[ 1 ] * z ), y, at[ 1 ] + dir[ 1 ] * s - dir[ 0 ] * z ]; };
	// (A direction in its own axes, in the scene's.)
	const N = ( s, y, z ) => [ - ( dir[ 0 ] * s + dir[ 1 ] * z ), y, dir[ 1 ] * s - dir[ 0 ] * z ];
	const deck = s => spanHeight( span, s );
	const box = ( s0, s1, y0, y1, a, b, hex, shade = 1 ) => {

		solid.quad( P( s0, y0, b ), P( s1, y0, b ), P( s1, y1, b ), P( s0, y1, b ), N( 0, 0, 1 ), hex, shade );
		solid.quad( P( s0, y0, a ), P( s1, y0, a ), P( s1, y1, a ), P( s0, y1, a ), N( 0, 0, - 1 ), hex, shade );
		solid.quad( P( s0, y0, a ), P( s0, y0, b ), P( s0, y1, b ), P( s0, y1, a ), N( - 1, 0, 0 ), hex, shade * 0.88 );
		solid.quad( P( s1, y0, a ), P( s1, y0, b ), P( s1, y1, b ), P( s1, y1, a ), N( 1, 0, 0 ), hex, shade * 0.88 );
		solid.quad( P( s0, y1, a ), P( s1, y1, a ), P( s1, y1, b ), P( s0, y1, b ), [ 0, 1, 0 ], hex, shade );

	};

	const face = iron ?? masonry, rail = iron ?? known.rail ?? cope, fine = iron ?? known.rail;
	for ( let i = 0; i < many; i ++ ) {

		const s0 = from + i * ( bay + pier ), s1 = s0 + bay, crown = deck( ( s0 + s1 ) / 2 ) - thick, foot = Math.min( crown - 0.8, Math.max( crown < 3 ? 0.25 : 0.6, crown - bay * ( known.plain ? 0.16 : 0.3 ) ) );
		const steps = Math.max( 8, Math.min( 18, Math.round( bay / 2.4 ) ) ), arch = [];
		for ( let j = 0; j <= steps; j ++ ) { const u = 1 - j / steps * 2, s = s0 + bay * j / steps; arch.push( [ s, known.beam ? deck( s ) - thick : foot + ( crown - foot ) * Math.sqrt( Math.max( 0, 1 - u * u * 0.98 ) ) ] ); }
		for ( let j = 0; j < steps; j ++ ) {

			const [ a, ya ] = arch[ j ], [ b, yb ] = arch[ j + 1 ], ta = deck( a ) - 0.2, tb = deck( b ) - 0.2;
			for ( const side of [ - 1, 1 ] ) {

				const z = side < 0 ? z0 : z1, out = N( 0, 0, side );
				// The wall over the arch, and the arch's own ring standing out a little from it.
				solid.quad( P( a, ya, z ), P( b, yb, z ), P( b, tb, z ), P( a, ta, z ), out, face, 0.94 );
				if ( known.beam ) continue;
				const deep = Math.min( 0.75, thick * 0.68 ), p = z + side * Math.min( 0.16, thick * 0.13 );
				solid.quad( P( a, ya, p ), P( b, yb, p ), P( b, yb + deep, p ), P( a, ya + deep, p ), out, iron ?? known.ring ?? masonry, iron ? 1.12 : 1.05 );
				solid.quad( P( a, ya + deep, z ), P( b, yb + deep, z ), P( b, yb + deep, p ), P( a, ya + deep, p ), [ 0, 1, 0 ], iron ?? masonry );
				solid.quad( P( a, ya, z ), P( b, yb, z ), P( b, yb, p ), P( a, ya, p ), [ 0, - 1, 0 ], iron ?? masonry, 0.7 );

			}

			// Under it.
			solid.quad( P( a, ya, z0 ), P( b, yb, z0 ), P( b, yb, z1 ), P( a, ya, z1 ), N( ya < yb ? 0.5 : - 0.5, - 0.8, 0 ), iron ?? masonry, 0.62 );

		}

		// Iron ones: uprights over the arch, open to look at.
		if ( iron && ! known.beam ) for ( let j = 1; j < steps; j ++ ) for ( const side of [ - 1, 1 ] ) { const [ s, y ] = arch[ j ], top = deck( s ) - 0.35; if ( top - y > 1.2 ) box( s - 0.11, s + 0.11, y + 0.7, top, side < 0 ? z0 - 0.13 : z1, side < 0 ? z0 : z1 + 0.13, iron, 1.16 ); }
		if ( i === many - 1 ) continue;
		// A pier: a block across, pointed up and down the stream, to the parapet, where it carries a lamp.
		const a = s1, b = s1 + pier, m = ( a + b ) / 2, top = deck( m );
		box( a, b, - 3, top - 0.2, z0, z1, masonry, 0.97 );
		for ( const side of [ - 1, 1 ] ) {

			const z = side < 0 ? z0 : z1, tip = z + side * pier * 0.85, high = Math.min( top - 1.6, foot + 1.9 );
			for ( const [ s, e ] of [ [ a, - 1 ], [ b, 1 ] ] ) {

				solid.quad( P( s, - 3, z ), P( m, - 3, tip ), P( m, high, tip ), P( s, high, z ), N( e, 0, side ), masonry );
				solid.quad( P( s, high, z ), P( m, high, tip ), P( m, high + 1.1, z ), P( m, high + 1.1, z ), N( e, 1, side ), masonry, 1.05 );

			}

			box( m - pier * 0.3, m + pier * 0.3, high, top - 0.2, side < 0 ? z - 0.5 : z, side < 0 ? z : z + 0.5, masonry );
			const half = long < 40 ? 0.34 : 0.7;
			box( m - half, m + half, top - 0.2, top + ( long < 40 ? 1.52 : 1.5 ), side < 0 ? z - 0.45 : z - 0.35, side < 0 ? z + 0.35 : z + 0.45, long < 40 ? cope : masonry, 1.03 );

		}

	}

	// Angels on the parapets, looking across at each other: a plinth, a gown to the ground, two wings held up behind.
	if ( known.angels ) for ( let i = 0; i < known.angels; i ++ ) for ( const side of [ - 1, 1 ] ) angel( from + long * ( i + 0.5 ) / known.angels, side < 0 ? z0 : z1, side );
	// (Saints in the same way, without the wings: one over each pier if there are as many.)
	if ( known.saints ) for ( let i = 0; i < known.saints; i ++ ) for ( const side of [ - 1, 1 ] ) angel( known.saints === many - 1 ? from + ( i + 1 ) * ( bay + pier ) - pier / 2 : from + long * ( i + 0.5 ) / known.saints, side < 0 ? z0 : z1, side, known.white ? 0xe9e4d8 : 0x85796a );

	function angel( s, z, side, stone = null ) {

		const foot = deck( s ) + 0.4, y = foot + 2.35, round = ( y0, y1, r0, r1, ds = 0, dz = 0, n = 8 ) => {

			for ( let k = 0; k < n; k ++ ) {

				const a = k / n * Math.PI * 2, b = ( k + 1 ) / n * Math.PI * 2, m = ( a + b ) / 2, at = ( w, r, h ) => P( s + ds + Math.cos( w ) * r, h, z + dz + Math.sin( w ) * r );
				solid.quad( at( a, r0, y0 ), at( b, r0, y0 ), at( b, r1, y1 ), at( a, r1, y1 ), N( Math.cos( m ), ( r0 - r1 ) / ( y1 - y0 ), Math.sin( m ) ), stone ?? 0xeae4d6, 0.93 + 0.07 * Math.cos( m * 3 ) );

			}

		};
		box( s - 0.72, s + 0.72, foot - 0.3, foot + 0.3, z - 0.72, z + 0.72, masonry );
		box( s - 0.58, s + 0.58, foot + 0.3, foot + 2.1, z - 0.58, z + 0.58, stone ? masonry : 0xe3dac6 );
		box( s - 0.7, s + 0.7, foot + 2.1, foot + 2.35, z - 0.7, z + 0.7, masonry, 1.05 );
		round( y, y + 0.7, 0.48, 0.34 ); round( y + 0.7, y + 1.35, 0.34, 0.25 ); round( y + 1.35, y + 1.85, 0.25, 0.3 ); round( y + 1.85, y + 2.02, 0.3, 0.09 );
		round( y + 2.02, y + 2.2, 0.09, 0.155, 0, - side * 0.03 ); round( y + 2.2, y + 2.42, 0.155, 0.03, 0, - side * 0.03 );
		for ( const w of stone ? [] : [ - 1, 1 ] ) {

			// (A wing: up and out from the shoulder, then the long feathers down behind. Seen from both sides.)
			const back = z + side * 0.24, wing = [ [ 0.1, 1.75 ], [ 0.62, 2.55 ], [ 0.86, 2.2 ], [ 0.62, 0.75 ] ].map( ( [ a, h ], k ) => [ s + w * a, y + h, back + side * ( k === 1 || k === 2 ? 0.22 : 0.08 ) ] );
			for ( const f of [ 1, - 1 ] ) solid.quad( ...wing.map( ( [ a, h, c ] ) => P( a, h, c + f * 0.03 ) ), N( 0, 0.1, f ), 0xf0ebe0, f * side < 0 ? 1 : 0.94 );
			// An arm, held before it.
			solid.quad( P( s + w * 0.27, y + 1.72, z - side * 0.05 ), P( s + w * 0.2, y + 1.55, z - side * 0.2 ), P( s + w * 0.05, y + 1.5, z - side * 0.45 ), P( s + w * 0.05, y + 1.62, z - side * 0.45 ), N( w, 0.5, - side ), 0xe6dfd0 );

		}

	}

	// From end to end: the road's bed, the footways with their kerbs, a moulding and a parapet each side.
	const cuts = Math.max( 2, Math.ceil( long / 7 ) );
	for ( let i = 0; i < cuts; i ++ ) {

		const a = from + long * i / cuts, b = from + long * ( i + 1 ) / cuts, ya = deck( a ), yb = deck( b );
		solid.quad( P( a, ya - 0.25, z0 ), P( b, yb - 0.25, z0 ), P( b, yb - 0.25, z1 ), P( a, ya - 0.25, z1 ), [ 0, 1, 0 ], 0x6f6e6b );
		for ( const side of [ - 1, 1 ] ) {

			const z = side < 0 ? z0 : z1, kerb = side < 0 ? span.left : span.right, up = 0.4, inner = z - side * 0.3, outer = z + side * 0.22;
			solid.quad( P( a, ya + up, kerb ), P( b, yb + up, kerb ), P( b, yb + up, z ), P( a, ya + up, z ), [ 0, 1, 0 ], known.floor ?? 0xb9b5aa );
			solid.quad( P( a, ya - 0.25, kerb ), P( b, yb - 0.25, kerb ), P( b, yb + up, kerb ), P( a, ya + up, kerb ), N( 0, 0, - side ), known.floor ? 0x9a958b : 0xc9c6bd );
			// (The moulding under the parapet.)
			solid.quad( P( a, ya - 0.45, outer ), P( b, yb - 0.45, outer ), P( b, yb + 0.12, outer ), P( a, ya + 0.12, outer ), N( 0, 0, side ), cope, 1.06 );
			solid.quad( P( a, ya - 0.45, z ), P( b, yb - 0.45, z ), P( b, yb - 0.45, outer ), P( a, ya - 0.45, outer ), [ 0, - 1, 0 ], masonry, 0.7 );
			solid.quad( P( a, ya + 0.12, z ), P( b, yb + 0.12, z ), P( b, yb + 0.12, outer ), P( a, ya + 0.12, outer ), [ 0, 1, 0 ], cope );
			const h0 = up + ( fine ? 0.18 : 0.3 ), h1 = up + 1.05;
			// Its foot and its top rail; the balusters between, thinner than they stand apart.
			for ( const [ y0, y1, p, q ] of [ [ 0.1, h0, inner, z ], [ h1 - 0.2, h1, inner - side * 0.05, z + side * 0.05 ] ] ) {

				solid.quad( P( a, ya + y0, q ), P( b, yb + y0, q ), P( b, yb + y1, q ), P( a, ya + y1, q ), N( 0, 0, side ), rail );
				solid.quad( P( a, ya + y0, p ), P( b, yb + y0, p ), P( b, yb + y1, p ), P( a, ya + y1, p ), N( 0, 0, - side ), rail );
				solid.quad( P( a, ya + y1, p ), P( b, yb + y1, p ), P( b, yb + y1, q ), P( a, ya + y1, q ), [ 0, 1, 0 ], rail, 1.05 );
				solid.quad( P( a, ya + y0, p ), P( b, yb + y0, p ), P( b, yb + y0, q ), P( a, ya + y0, q ), [ 0, - 1, 0 ], rail, 0.7 );

			}

			const posts = known.plain || known.wall ? 0 : Math.round( ( b - a ) / ( fine ? 0.55 : 0.62 ) ), wide = fine ? 0.07 : 0.15, mid = z - side * 0.15;
			for ( let j = 0; j < posts; j ++ ) {

				const s = a + ( b - a ) * ( j + 0.5 ) / posts, y = ya + ( yb - ya ) * ( j + 0.5 ) / posts;
				// (Two sheets crossed: they're seen from beside.)
				solid.quad( P( s - wide, y + h0, mid ), P( s + wide, y + h0, mid ), P( s + wide, y + h1 - 0.2, mid ), P( s - wide, y + h1 - 0.2, mid ), N( 0, 0, side ), rail );
				solid.quad( P( s - wide, y + h0, mid - side * 0.02 ), P( s + wide, y + h0, mid - side * 0.02 ), P( s + wide, y + h1 - 0.2, mid - side * 0.02 ), P( s - wide, y + h1 - 0.2, mid - side * 0.02 ), N( 0, 0, - side ), rail );

			}

			if ( known.plain || known.wall ) for ( const [ q, n ] of [ [ z - side * 0.02, side ], [ inner + side * 0.05, - side ] ] ) solid.quad( P( a, ya + h0, q ), P( b, yb + h0, q ), P( b, yb + h1 - 0.2, q ), P( a, ya + h1 - 0.2, q ), N( 0, 0, n ), rail, 0.97 );

		}

	}

	// The abutments: a block of stone at each bank, down past the waterline. (Where the square ends over the water, half a pier: the next one has the other half.)
	for ( const [ i, s0, s1 ] of [ [ 0, from - 2.5, from + 0.05 ], [ 1, to - 0.05, to + 2.5 ] ] ) open[ i ] ? box( i ? to - pier / 2 : from, i ? to : from + pier / 2, - 3, deck( s0 ) - 0.25, z0, z1, masonry, 0.96 ) : box( s0, s1, - 3, deck( s0 ) - 0.25, z0 - 0.7, z1 + 0.7, masonry, 0.96 );

}
