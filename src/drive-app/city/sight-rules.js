// City Drive's sights: the real places round you, anywhere on Earth, from Wikipedia's map of its own
// articles: which of them are worth a drive, what's said of each, what to call where you are, and the
// way there along the streets. Plain rules here, no drawing and no page, so the tests run them in node:
// sights.js asks, shows them and takes you there.

const API = 'https://en.wikipedia.org/w/api.php';
// How many are offered, how far off they may be (m; further where there's little about), and how far
// apart they stand at least.
export const MOST = 12, NEAR = 3500, FAR = 10000, APART = 110;
// This near (m) to the place itself, or to the street beside it, is there.
export const THERE = 60, BESIDE = 26;
export const PAY = 500, PAY_ALL = 3000;
const FACT = 230;

const ask = params => `${ API }?${ new URLSearchParams( { action: 'query', format: 'json', formatversion: '2', origin: '*', ...params } ) }`;

// The articles with a place on the map round a spot, the best known first.
export const aroundUrl = ( lat, lon, reach = NEAR ) => ask( {
	generator: 'geosearch', ggscoord: `${ lat.toFixed( 4 ) }|${ lon.toFixed( 4 ) }`, ggsradius: String( Math.min( FAR, Math.round( reach ) ) ), ggslimit: '50', ggssort: 'relevance',
	prop: 'coordinates|description|langlinkscount', colimit: '50',
} );
// The first words of each of these articles.
export const factsUrl = ids => ask( { pageids: ids.slice( 0, 20 ).join( '|' ), prop: 'extracts', exintro: '1', explaintext: '1', exsentences: '3', exlimit: '20' } );
export const pageUrl = id => `https://en.wikipedia.org/?curid=${ id }`;

export function readAround( json ) {

	const found = [];
	for ( const page of json?.query?.pages ?? [] ) {

		const at = page.coordinates?.[ 0 ];
		if ( ! Number.isInteger( page.pageid ) || typeof page.title !== 'string' || ! Number.isFinite( at?.lat ) || ! Number.isFinite( at?.lon ) || ( at.globe && at.globe !== 'earth' ) ) continue;
		found.push( { id: page.pageid, title: page.title, lat: at.lat, lon: at.lon, about: typeof page.description === 'string' ? page.description : '', known: Number( page.langlinkscount ) || 0 } );

	}

	return found;

}

// --- which are places to see ---------------------------------------------------------------------

const words = text => new RegExp( `^(?:${ text.trim().split( /\s+/ ).join( '|' ) })s?$`, 'i' );
// What an article's about is the last word before "in", "of" and so on: "Art Deco skyscraper" in ...
const PLACE = words( `skyscraper building tower museum church cathedral basilica chapel abbey monastery convent synagogue mosque temple shrine pagoda stupa park garden bridge
	square plaza piazza intersection theatre theater opera hall house mansion villa library hotel statue sculpture monument memorial fountain arch gate palace castle fort fortress citadel
	market mall store street avenue boulevard road lane promenade waterfront zoo aquarium mountain hill peak volcano lake river canal waterfall falls beach island bay cape cliff cave
	canyon valley forest reserve university college arena stadium venue ballpark racetrack circuit prison cemetery lighthouse observatory planetarium ruin site landmark gallery pier
	wharf harbour harbor port marina dam terminal station airport tunnel windmill tomb mausoleum pyramid obelisk column wall aqueduct amphitheatre amphitheater complex skyscraper
	courthouse attraction viewpoint wheel rollercoaster pub restaurant bar cafe nightclub embassy headquarters structure artwork mural centre center residence track` );
// Never somewhere to drive to: what happened, who or what, and the ground you're already on.
const NOT = words( `battle war siege attack bombing shooting murder killing assassination riot protest massacre crash accident collision collapse fire disaster explosion hijacking
	robbery heist event incident scandal trial election ceremony coronation festival parade marathon rally demonstration film movie series show album song single episode novel book
	play musical team club franchise league championship tournament cup game games race season match company corporation conglomerate firm brand manufacturer retailer
	bank exchange network channel newspaper magazine publisher website software agency startup subsidiary organisation organization association union party foundation charity
	government ministry department treaty agreement conference summit exhibition borough county arrondissement province state country region municipality commune city town
	capital prefecture ward division constituency electorate parish diocese archdiocese language people person politician family gang band orchestra choir ship aircraft vessel
	meteorite earthquake flood storm hurricane tornado epidemic index service operator airline developer studio label proposal plan project code route line
	microstate parliament legislature assembly senate chain attempt coup` );
// Not on their own, though a square or a crossing that's the quarter's name too is.
const QUARTER = words( 'neighborhood neighbourhood quarter district suburb village hamlet community area settlement locality' );
const HAPPENED = /^(?:list of|timeline of|history of|\d{4} |death of|murder of|killing of|assassination of|liberation of|siege of|battle of|fall of|treaty of|operation )|\b(?:attacks?|bombings?|shooting|massacre|riots?|protests?|plane crash|train crash|derailment|air disaster|election|coup|incident|flight \d+)\b/i;

// How much an article's worth as somewhere to go: 0, not a place to see.
export function worth( { title, about } ) {

	if ( HAPPENED.test( title ) ) return 0;
	if ( ! about ) return 0.3;
	const head = about.split( /,| (?:in|of|at|on|for|from|near|by|to|with|that|which|within|between|along|serving|located|housing|containing)\b/ )[ 0 ].trim();
	const said = head.split( /[\s/]+/ ), last = said.at( - 1 ) ?? '', place = said.some( word => PLACE.test( word ) );
	// (Gone: "palace in Paris (1564–1883)". And a house of parliament, or a chain's stores, is no house or store.)
	if ( /\(\d{4}s?\s?[–-]\s?\d{4}s?\)/.test( about ) || /\b(?:lower|upper) house\b|\bchain\b/i.test( head ) ) return 0;
	if ( /^(?:former|defunct|proposed|demolished|unbuilt|planned|cancelled)\b/i.test( head ) || /\b(?:demolished|proposed|unbuilt)\b/i.test( head ) ) return 0;
	if ( NOT.test( last ) ) return 0;
	if ( QUARTER.test( last ) && ! place ) return 0;
	if ( /\bstations?$/i.test( head ) ) return /metro|subway|underground|tram|bus|light rail|rapid transit|skytrain|tube/i.test( head ) ? 0.12 : 0.5;
	if ( /\buniversit(?:y|ies)$/i.test( head ) ) return 0.5;
	if ( /\b(?:school|academy|hospital|clinic)$/i.test( head ) ) return 0.3;
	return place ? 1 : 0.35;

}

// The name to show: without what sets it apart from its namesakes ("Flatiron Building (Manhattan)").
export const shortName = title => title.replace( /\s*\([^)]*\)\s*$/, '' ).trim() || title;

// The ones whose doors are open to a car (halls.js): what the article's called, whereabouts it says it is, and the spot in the
// street before the door, for the way there to end at.
export const DRIVE_IN = [
	{ title: /^Grand Central Terminal$/, lat: 40.75265, lon: - 73.97727, door: [ 40.752175, - 73.977617 ] },
	{ title: /^(?:Moynihan Train Hall|James A\. Farley Building)$/, lat: 40.75129, lon: - 73.99532, door: [ 40.7518, - 73.994865 ] },
	{ title: /^(?:World Trade Center (?:station|Transportation Hub)|Westfield World Trade Center)/, lat: 40.71153, lon: - 74.01143, door: [ 40.71192, - 74.012112 ] },
	{ title: /^American Museum of Natural History$/, lat: 40.78121, lon: - 73.97408, door: [ 40.780759, - 73.972646 ] },
	{ title: /^Madison Square Garden$/, lat: 40.75052, lon: - 73.99347, door: [ 40.750859, - 73.994459 ] },
	{ title: /^(?:The )?Metropolitan Museum of Art$/, lat: 40.7791, lon: - 73.96266, door: [ 40.778966, - 73.962283 ] },
];
export const driveIn = ( { title, lat, lon } ) => DRIVE_IN.find( hall => hall.title.test( title ) && Math.abs( lat - hall.lat ) < 0.003 && Math.abs( lon - hall.lon ) < 0.004 ) ?? null;

function doorOf( hall, spotOf ) {

	if ( ! hall ) return null;
	const [ lat, lon ] = hall.door, [ east, north ] = spotOf( lat, lon );
	return { door: { lat, lon }, beside: { east, north } };

}

// The sights to offer round a spot, best first: { ...article, name, east, north, away }. spotOf( lat,
// lon ) -> [ east, north ]; here: { east, north }. One to drive into has its `door` ( lat, lon ) too, and where that is as `beside`.
export function pick( found, spotOf, here, { most = MOST, reach = NEAR } = {} ) {

	const ranked = [];
	for ( const article of found ) {

		// (One to drive into is worth two to drive past.)
		const hall = driveIn( article ), value = hall ? 2 : worth( article );
		if ( ! value ) continue;
		const [ east, north ] = spotOf( article.lat, article.lon ), away = Math.hypot( east - here.east, north - here.north );
		if ( away > reach ) continue;
		ranked.push( { ...article, name: shortName( article.title ), east, north, away, score: ( article.known + 1 ) * value / ( 1 + away / 2500 ), ...doorOf( hall, spotOf ) } );

	}

	ranked.sort( ( a, b ) => b.score - a.score || a.id - b.id );
	const chosen = [];
	for ( const sight of ranked ) {

		if ( chosen.length >= most ) break;
		if ( chosen.some( other => other.name === sight.name || Math.hypot( other.east - sight.east, other.north - sight.north ) < APART ) ) continue;
		chosen.push( sight );

	}

	return chosen;

}

// An article's first words as a fact that fits on a card: no pronunciations or other names in
// brackets, whole sentences, or cut at a word.
export function factOf( text, most = FACT ) {

	let plain = String( text ?? '' ).replace( /\s+/g, ' ' );
	for ( let was = ''; was !== plain; ) { was = plain; plain = plain.replace( /\s*\([^()]*\)/g, '' ); }
	plain = plain.replace( /\s+([,.;:])/g, '$1' ).trim();
	if ( plain.length <= most ) return plain;
	let end = 0;
	// (A full stop after a lone capital or a short word like St. isn't a sentence's end.)
	for ( const stop of plain.matchAll( /[^\s.]{3,}[.!?](?= [A-Z0-9"“])/g ) ) if ( stop.index + stop[ 0 ].length <= most ) end = stop.index + stop[ 0 ].length;
	if ( end >= 50 ) return plain.slice( 0, end );
	return `${ plain.slice( 0, plain.lastIndexOf( ' ', most ) ).replace( /[,;:\s]+$/, '' ) }…`;

}

export function readFacts( json ) {

	const facts = new Map();
	for ( const page of json?.query?.pages ?? [] ) if ( page.extract ) facts.set( page.pageid, factOf( page.extract ) );
	return facts;

}

// What to call where you are, for a spot picked off the map with no name: what most of the articles
// round it say they're in ("Skyscraper in Manhattan, New York"), or null.
export function placeName( found ) {

	const votes = new Map();
	for ( const { about } of found ) {

		const where = about.match( /\bin ((?:the )?[A-Z][^,]*(?:, [A-Z][^,]*){0,2})$/ )?.[ 1 ].replace( /^the /, '' ).split( ', ' ).slice( 0, 2 ).join( ', ' );
		if ( where && where.length <= 40 ) votes.set( where, ( votes.get( where ) ?? 0 ) + ( where.includes( ', ' ) ? 1 : 0.4 ) );

	}

	const [ name, count ] = [ ...votes ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] )[ 0 ] ?? [ null, 0 ];
	return count >= 2 ? name : null;

}

export const awayText = m => m < 995 ? `${ Math.max( 10, Math.round( m / 10 ) * 10 ) } m` : `${ ( m / 1000 ).toFixed( m < 9950 ? 1 : 0 ) } km`;

// --- the ones you've been to ---------------------------------------------------------------------

const HELD = 3000;
// store: { get() -> text or null, set( text ) }.
export function createStamps( store ) {

	let seen = new Map();
	try {

		const kept = JSON.parse( store.get() ?? '[]' );
		if ( Array.isArray( kept ) ) seen = new Map( kept.filter( row => Array.isArray( row ) && Number.isInteger( row[ 0 ] ) ) );

	} catch { /* not ours: from new */ }

	return {
		has: id => seen.has( id ),
		get size() { return seen.size; },
		// True the first time.
		add( id, name, day = new Date().toISOString().slice( 0, 10 ) ) {

			if ( seen.has( id ) ) return false;
			seen.set( id, [ name, day ].join( '|' ) );
			while ( seen.size > HELD ) seen.delete( seen.keys().next().value );
			store.set( JSON.stringify( [ ...seen ] ) );
			return true;

		},
	};

}

// --- the way there -------------------------------------------------------------------------------

// The streets as a graph, a square at a time: add( { roads, dx, dy } ), a square's roads (flat points in
// 0.1 m, width, kind, heights in 0.1 m where they're off the ground) and where its middle is (m), with its
// `lanes` (which streets are one way) and `names` (place.js's), where it has them.
const CLOSE = 9;
// Up a one-way street the wrong way is this many times as long: only where there's no other way.
const WRONG_WAY = 4;
export function createWays( squares = [] ) {

	const at = [], index = new Map(), links = [], cells = new Map();
	const cell = v => Math.floor( v / 50 );
	let count = 0, open = [];
	const join = ( a, b, cost, back = cost, name = '' ) => { links[ a ].push( b, cost, name ); links[ b ].push( a, back, name ); };
	function node( x, y, h ) {

		const key = `${ x },${ y }`;
		let i = index.get( key );
		if ( i !== undefined ) return i;
		index.set( key, i = at.length );
		at.push( { x: x / 10, y: y / 10, h: h === null ? null : h / 10, square: count } );
		links.push( [] );
		const k = `${ cell( x / 10 ) },${ cell( y / 10 ) }`, list = cells.get( k );
		if ( list ) list.push( i );
		else cells.set( k, [ i ] );
		return i;

	}

	function nearest( x, y, fits = () => true, reach = 400 ) {

		let best = - 1, least = Infinity;
		for ( let r = 0; ( r - 1 ) * 50 <= reach && ( best < 0 || ( r - 1 ) * 50 < least ); r ++ ) for ( let i = - r; i <= r; i ++ ) for ( let j = - r; j <= r; j ++ ) {

			if ( Math.max( Math.abs( i ), Math.abs( j ) ) !== r ) continue;
			for ( const k of cells.get( `${ cell( x ) + i },${ cell( y ) + j }` ) ?? [] ) {

				const d = Math.hypot( at[ k ].x - x, at[ k ].y - y );
				if ( d < least && d <= reach && fits( k ) ) { least = d; best = k; }

			}

		}

		return best;

	}

	function add( { roads, dx = 0, dy = 0, lanes = null, names = null } ) {

		const ox = Math.round( dx * 10 ), oy = Math.round( dy * 10 ), first = at.length;
		let reach = 0;
		const ends = new Set();
		for ( const [ i, [ flat, width, kind, heights ] ] of roads.entries() ) {

			if ( kind === 'path' || width < 3 ) continue;
			// (Down the main streets where it can be, not through the back lanes.)
			const each = kind === 'major' ? 1 : width >= 6 ? 1.12 : 1.7;
			// (A one-way street's line runs the way its traffic goes.)
			const wrong = ( lanes?.[ `${ flat[ 0 ] },${ flat[ 1 ] },${ flat[ 2 ] },${ flat[ 3 ] }` ]?.[ 3 ] ?? 0 ) & 16 ? WRONG_WAY : 1;
			const name = names?.streets?.[ ( names.of?.[ i ] ?? 0 ) - 1 ] ?? '';
			let last = - 1;
			for ( let i = 0; i < flat.length; i += 2 ) {

				const here = node( flat[ i ] + ox, flat[ i + 1 ] + oy, heights?.[ i / 2 ] ?? null );
				if ( last >= 0 && last !== here ) { const cost = Math.hypot( at[ last ].x - at[ here ].x, at[ last ].y - at[ here ].y ) * each; join( last, here, cost, cost * wrong, name ); }
				last = here;
				reach = Math.max( reach, Math.abs( flat[ i ] ), Math.abs( flat[ i + 1 ] ) );
				if ( i === 0 || i === flat.length - 2 ) ends.add( here );

			}

		}

		// (Two pieces of a street can end 10 cm apart, each rounded its own way: the same spot.)
		for ( const i of ends ) {

			const x = Math.round( at[ i ].x * 10 ), y = Math.round( at[ i ].y * 10 );
			for ( let ex = - 1; ex <= 1; ex ++ ) for ( let ey = - 1; ey <= 1; ey ++ ) {

				const other = ex || ey ? index.get( `${ x + ex },${ y + ey }` ) : undefined;
				if ( other !== undefined && ! links[ i ].some( ( to, n ) => n % 3 === 0 && to === other ) ) join( i, other, 0.2 );

			}

		}

		// A street cut at a square's edge goes on in the next: its end there and the nearest end here, joined.
		// (A corner so near the edge that the rest of a street past it was too short to keep is one as well.)
		for ( let i = first; i < at.length; i ++ ) if ( links[ i ].length === 3 || ( ends.has( i ) && Math.max( Math.abs( at[ i ].x - dx ), Math.abs( at[ i ].y - dy ) ) > reach / 10 - CLOSE ) ) open.push( i );
		if ( count ) open = open.filter( i => {

			const mine = at[ i ].square, other = nearest( at[ i ].x, at[ i ].y, k => at[ k ].square !== mine && ( mine === count || at[ k ].square === count ), CLOSE );
			if ( other >= 0 ) join( i, other, Math.hypot( at[ i ].x - at[ other ].x, at[ i ].y - at[ other ].y ) + 1 );
			return other < 0;

		} );
		count ++;

	}

	squares.forEach( add );

	const nameOf = ( a, b ) => { for ( let n = 0; n < links[ a ].length; n += 3 ) if ( links[ a ][ n ] === b ) return links[ a ][ n + 2 ]; return ''; };

	// From one spot to another by the streets: [ { east, north, h (m, or null on the ground), name (of the street
	// it's come along, or ''), fork: more than one way on from there } ], as
	// near to it as they get, or null if that's no nearer than here.
	// (dear( x, y ): how many times over a street that way counts, 1 or more: to keep to one way rather than another.)
	function route( from, to, dear = null ) {

		const start = nearest( from.east, from.north );
		if ( start < 0 ) return null;
		const cost = new Float64Array( at.length ).fill( Infinity ), back = new Int32Array( at.length ).fill( - 1 ), done = new Uint8Array( at.length );
		const left = k => Math.hypot( at[ k ].x - to.east, at[ k ].y - to.north );
		const heap = createHeap();
		cost[ start ] = 0;
		heap.push( start, left( start ) );
		let best = start, least = left( start );
		while ( heap.size ) {

			const k = heap.pop();
			if ( done[ k ] ) continue;
			done[ k ] = 1;
			const gap = left( k );
			if ( gap < least ) { least = gap; best = k; }
			if ( gap < 12 ) break;
			// (Near enough, and everything still to look at is a good way round from here.)
			if ( least < 80 && cost[ k ] + gap > cost[ best ] + least + 250 ) break;
			for ( let n = 0; n < links[ k ].length; n += 3 ) {

				const next = links[ k ][ n ], there = cost[ k ] + links[ k ][ n + 1 ] * ( dear ? dear( at[ next ].x, at[ next ].y ) : 1 );
				if ( there >= cost[ next ] ) continue;
				cost[ next ] = there;
				back[ next ] = k;
				heap.push( next, there + left( next ) );

			}

		}

		if ( best === start ) return null;
		const way = [];
		for ( let k = best; k >= 0; k = back[ k ] ) way.push( { east: at[ k ].x, north: at[ k ].y, h: at[ k ].h, name: back[ k ] < 0 ? '' : nameOf( back[ k ], k ), fork: links[ k ].length > 6 } );
		return way.reverse();

	}

	return { route, add, off: ( east, north, reach = 60 ) => { const k = nearest( east, north, undefined, reach ); return k < 0 ? Infinity : Math.hypot( at[ k ].x - east, at[ k ].y - north ); }, get size() { return at.length; }, get squares() { return count; } };

}

export function createHeap() {

	const items = [], costs = [];
	const swap = ( a, b ) => { [ items[ a ], items[ b ] ] = [ items[ b ], items[ a ] ]; [ costs[ a ], costs[ b ] ] = [ costs[ b ], costs[ a ] ]; };
	return {
		get size() { return items.length; },
		push( item, cost ) {

			let i = items.push( item ) - 1;
			costs.push( cost );
			while ( i > 0 ) { const up = ( i - 1 ) >> 1; if ( costs[ up ] <= costs[ i ] ) break; swap( i, up ); i = up; }

		},
		pop() {

			const top = items[ 0 ], n = items.length - 1;
			swap( 0, n );
			items.pop();
			costs.pop();
			for ( let i = 0; ; ) {

				let low = i;
				for ( const k of [ i * 2 + 1, i * 2 + 2 ] ) if ( k < n && costs[ k ] < costs[ low ] ) low = k;
				if ( low === i ) break;
				swap( i, low );
				i = low;

			}

			return top;

		},
	};

}

// Where a spot is along a way: { k: the piece it's on, s: how far along that (m), off: how far to the
// side, left: how far there is to go }. From piece `from` on, so it doesn't jump to where the way comes
// back past itself.
export function along( way, east, north, from = 0, look = 60 ) {

	let best = null;
	for ( let k = Math.max( 0, from - 3 ); k < Math.min( way.length - 1, from + look ); k ++ ) {

		const a = way[ k ], b = way[ k + 1 ], length = Math.hypot( b.east - a.east, b.north - a.north ) || 1e-6;
		const s = Math.min( length, Math.max( 0, ( ( east - a.east ) * ( b.east - a.east ) + ( north - a.north ) * ( b.north - a.north ) ) / length ) );
		const off = Math.hypot( a.east + ( b.east - a.east ) * s / length - east, a.north + ( b.north - a.north ) * s / length - north );
		if ( ! best || off < best.off - 0.01 ) best = { k, s, off, left: length - s };

	}

	if ( best ) for ( let k = best.k + 1; k < way.length - 1; k ++ ) best.left += Math.hypot( way[ k + 1 ].east - way[ k ].east, way[ k + 1 ].north - way[ k ].north );
	return best;

}

// The way's next stretch as spots every `step` m: [ { east, north, h, s (m from the start) } ].
export function stretch( way, { k, s }, length, step = 5 ) {

	const spots = [];
	let gone = 0, next = 0;
	for ( ; k < way.length - 1 && gone < length; k ++, s = 0 ) {

		const a = way[ k ], b = way[ k + 1 ], long = Math.hypot( b.east - a.east, b.north - a.north );
		for ( ; next <= gone + long - s && next <= length; next += step ) {

			const t = long ? ( s + next - gone ) / long : 0;
			spots.push( { east: a.east + ( b.east - a.east ) * t, north: a.north + ( b.north - a.north ) * t, h: a.h !== null && b.h !== null ? a.h + ( b.h - a.h ) * t : null, s: next } );

		}

		gone += long - s;

	}

	return spots;

}

// How high (m, as the roofs' own `top`) to stand at a spot to see over the buildings one way (°): over
// the ones near and ahead, less so the farther off they are, never under `least` nor over `most`.
// buildings: build.js's footprints, [ { p: [ { x: east, y: north } ], top } ], and how far off each
// square of them is.
export function heightOver( squares, { east, north }, way, least, most, reach = 260 ) {

	const ue = Math.sin( way * Math.PI / 180 ), un = Math.cos( way * Math.PI / 180 );
	let high = least;
	for ( const { footprints, dx = 0, dy = 0 } of squares ) for ( const { p, top } of footprints ?? [] ) {

		// (Its first corner's too far off for any of it to be in the way.)
		if ( top <= high - 8 || Math.hypot( p[ 0 ].x + dx - east, p[ 0 ].y + dy - north ) > reach + 160 ) continue;
		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ], cuts = Math.max( 1, Math.ceil( Math.hypot( b.x - a.x, b.y - a.y ) / 8 ) );
			for ( let n = 0; n < cuts; n ++ ) {

				const e = a.x + ( b.x - a.x ) * n / cuts + dx - east, t = a.y + ( b.y - a.y ) * n / cuts + dy - north;
				const ahead = e * ue + t * un, aside = Math.abs( e * un - t * ue );
				if ( ahead < 0 || ahead > reach || aside > 8 + ahead * 0.3 ) continue;
				high = Math.max( high, top + 8 - Math.max( 0, ahead - 60 ) * 0.12 );

			}

		}

	}

	return Math.min( high, Math.max( least, most ) );

}
