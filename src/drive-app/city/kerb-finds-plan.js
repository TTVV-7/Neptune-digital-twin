// The small things of the street where the open map has them, in place of guessed ones: bicycle racks with as many hoops as there are,
// drinks machines, ticket and parking machines, post boxes in the country's own shape and colour, bins, bottle banks and dumpsters,
// parcel lockers, public toilets, drinking fountains, power cabinets, bollards, blocks, rows of parked motor scooters, boards and maps to read, signposts, and lookouts with a railing and a viewer. streetlife.js draws them;
// where the map has a kind, street-things.js makes up no more of it.

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const tagsOf = p => { if ( ! p.source_tags ) return p; try { return { ...JSON.parse( p.source_tags ), ...p }; } catch { return p; } };
const WHITE = 0xffffff, MOST = 3200;
const DRINKS = [ 0xc8281e, 0xf2f2ee, 0x2a5fa8, 0xf2f2ee ], CABINET = [ 0x77806f, 0x8f9491, 0x5f6f62, 0xa8a69a ];
export const SCOOTERS = [ 0xb5282a, 0x26282b, 0xe4e4df, 0x2f5f94, 0x5a6166, 0x3f6b52 ];
// Which of street-things.js's own each kind stands in for.
export const INSTEAD = { rack: [ 'bikehoops' ], bin: [ 'bin' ], post: [ 'letterbox', 'pillarbox', 'usmail', 'mailbox' ], meter: [ 'paypost' ], bank: [ 'recycle' ], cabinet: [ 'cabinet' ], drinks: [ 'drinks' ] };

/** The post box of a country: [ model, colour ]. */
export function postOf( lat, lon ) {

	if ( lon < - 30 && lon > - 170 ) return ( lat > 49 && lon > - 141 || [ [ 48.3, 49, - 125.5, - 123.2 ], [ 45, 49, - 75.5, - 69.5 ], [ 43, 49, - 67.4, - 52 ], [ 42.95, 45.4, - 82.4, - 78.95 ], [ 43.6, 45.4, - 79, - 76.6 ], [ 45, 49, - 84, - 75 ] ].some( ( [ s, n, w, e ] ) => lat > s && lat < n && lon > w && lon < e ) ) ? [ 'mailbox', WHITE ] : lat > 24 ? [ 'usmail', WHITE ] : [ 'letterbox', 0xe8b818 ];
	if ( lat > 51.4 && lat < 55.5 && lon < - 5.9 && lon > - 11 && ! ( lat > 54 && lon > - 8 ) ) return [ 'pillarbox', 0x1f7a44 ];
	if ( lat > 49.8 && lat < 61 && lon < 1.8 && lon > - 9 ) return [ 'pillarbox', 0xc2201f ];
	// (Red in the far east's islands, Australia, Italy, Poland, Portugal, Denmark, Norway and Belgium; green in China; yellow in the rest.)
	const red = [ [ 24, 46, 124, 147 ], [ - 45, - 10, 110, 180 ], [ 36, 47, 7.5, 13.6 ], [ 49.3, 55, 14.6, 24 ], [ 36.9, 42.1, - 9.6, - 6.9 ], [ 54.8, 57.8, 8, 12.68 ], [ 57.8, 71, 4.5, 11.5 ], [ 49.5, 51.45, 2.55, 6.2 ] ].some( ( [ s, n, w, e ] ) => lat > s && lat < n && lon > w && lon < e );
	return [ 'letterbox', red ? 0xc8281e : lat > 20 && lat < 54 && lon > 75 && lon < 123 ? 0x2f7a4a : 0xe8b818 ];

}

// What goes in a street container, by its lid: green for glass, blue for paper, brown for scraps, yellow for cartons and cans, grey for the rest.
const LIDS = [ [ /^recycling:glass/, 0x2f7a4a ], [ /^recycling:(paper|cardboard|magazines|newspaper)/, 0x2c62a0 ], [ /^recycling:(PET|plastic|cans|beverage_cartons|scrap_metal)/, 0xe0b52a ], [ /^recycling:(organic|green_waste)/, 0x7a5232 ], [ /^recycling:waste/, 0x565c60 ], [ /^recycling:(clothes|shoes)/, 0xd8d8d2 ] ];
const lidOf = tags => { const all = Object.keys( tags ).filter( key => tags[ key ] === 'yes' ); return LIDS.find( ( [ test ] ) => all.some( key => test.test( key ) ) )?.[ 1 ] ?? ( tags.waste === 'organic' ? 0x7a5232 : null ); };

/** What colour a country's signposts have their arms: orange in Switzerland, white in Germany (Zermatt's, Freiburg's), yellow round them, brown elsewhere. */
export const armsOf = ( lat, lon ) => lat > 45.7 && lat < 47.75 && lon > 5.9 && lon < 10.5 && ! ( lat > 47.6 && lon < 8.4 ) ? 0xf2a02c : lat > 47.6 && lat < 55 && lon > 6.2 && lon < ( lat < 50.3 ? 12.3 : 14.7 ) ? 0xf1efe8 : lat > 42 && lat < 55 && lon > - 5 && lon < 24 ? 0xf0cb4e : 0x7d5a3a;

/** What one of the map's spots is: { kind, n (how many), covered, colour (a container's lid) }, or null for none of these. */
export function kindOf( p, { americas = false } = {} ) {

	const tags = tagsOf( p ), many = parseInt( tags.capacity ) || 0, covered = tags.covered === 'yes';
	if ( /indoor|underground/.test( tags.location ?? '' ) || tags.indoor === 'yes' ) return null;
	switch ( p.class ) {

		case 'bicycle_parking': return /lockers|building|shed/.test( tags.bicycle_parking ?? '' ) ? null : { kind: 'rack', n: Math.max( 1, Math.min( 10, Math.round( ( many || 4 ) / 2 ) ) ), covered };
		case 'motorcycle_parking': return { kind: 'scooter', n: Math.max( 2, Math.min( 12, many || 5 ) ) };
		case 'vending_machine': {

			const sells = tags.vending ?? '';
			if ( /parking/.test( sells ) ) return { kind: 'meter', n: 1 };
			if ( /public_transport|admission/.test( sells ) ) return { kind: 'ticket', n: 1 };
			if ( /parcel/.test( sells ) ) return { kind: 'locker', n: 1 };
			if ( /newspaper/.test( sells ) ) return { kind: 'news', n: 1 };
			return /drink|beverage|coffee|water|food|ice_cream|sweets|snack/.test( sells ) ? { kind: 'drinks', n: 1 } : null;

		}
		case 'parcel_locker': return { kind: 'locker', n: 1 };
		case 'post_box': return { kind: 'post', n: 1 };
		case 'waste_basket': return { kind: 'bin', n: 1 };
		case 'waste_disposal': return americas ? { kind: 'dumpster', n: 1 } : { kind: 'bank', n: 1, colour: lidOf( tags ) ?? 0x565c60 };
		case 'recycling': return tags.recycling_type === 'centre' ? null : { kind: 'bank', n: 1, colour: lidOf( tags ) };
		case 'toilets': return tags.access === 'customers' || tags.building ? null : { kind: 'toilet', n: 1 };
		case 'drinking_water': return { kind: 'tap', n: 1 };
		case 'street_cabinet': return { kind: 'cabinet', n: 1 };
		// (What it's of, and one that folds down or lifts out is painted to be seen.)
		case 'bollard': return { kind: 'bollard', n: 1, of: /stone|granite|concrete/.test( tags.material ?? '' ) ? 'stonepost' : /foldable|removable|flexible/.test( tags.bollard ?? '' ) || /red/.test( tags.colour ?? '' ) ? 'foldpost' : 'steelpost' };
		case 'block': return { kind: 'block', n: 1, of: /stone|rock/.test( tags.material ?? '' ) ? 'boulder' : 'roadblock' };

		// (A map or a board to read; a signpost where trails meet. Not an office, nor a mark painted on a rock.)
		case 'information': return /guidepost/.test( tags.information ?? '' ) ? { kind: 'guide', n: 1 } : /board|map/.test( tags.information ?? '' ) && ! /tactile/.test( tags.information ) ? { kind: 'board', n: 1, of: /map/.test( tags.information ) || /transport|notice|sport|ad$/.test( tags.board_type ?? '' ) ? 'mapboard' : 'viewboard' } : null;

		// (One on a tower or inside a museum isn't a spot to stand at.)
		case 'viewpoint': return tags.level && tags.level !== '0' || tags.building ? null : { kind: 'lookout', n: 1, faces: facingOf( tags.direction ) };

	}
	return null;

}

// Which way a viewpoint looks (from north, clockwise), from "135", "SE" or "90-270", or null: all round, or not said.
const POINTS = [ 'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW' ];
export function facingOf( said ) {

	const ends = String( said ?? '' ).trim().split( /\s*[-–]\s*/ ).map( v => POINTS.includes( v.toUpperCase() ) ? POINTS.indexOf( v.toUpperCase() ) * 22.5 : /^\d+(\.\d+)?$/.test( v ) ? + v : NaN );
	if ( ! ends.length || ends.length > 2 || ends.some( Number.isNaN ) ) return null;
	const [ a, b = a ] = ends, wide = ( b - a + 720 ) % 360;
	return ends.length > 1 && ( wide === 0 || wide > 270 ) ? null : ( a + wide / 2 ) % 360 * Math.PI / 180;

}

/** Which way there's something to see from a spot: over the water, or down the hill. Null where it's neither. */
export function viewFrom( x, y, { land, wet } ) {

	const here = land( x, y );
	let best = null, most = 2.2;
	for ( let i = 0; i < 16; i ++ ) {

		const turn = i * Math.PI / 8, a = Math.sin( turn ), b = Math.cos( turn ), sees = d => wet( x + a * d, y + b * d ) ? 6 : 0;
		const drop = Math.max( - 2, Math.min( 12, here - land( x + a * 14, y + b * 14 ) ) ) + 0.6 * Math.max( - 4, Math.min( 25, here - land( x + a * 38, y + b * 38 ) ) ) + Math.max( sees( 14 ), sees( 38 ) );
		if ( drop > most + 0.01 ) { most = drop; best = turn; }

	}
	return best;

}

/** Whether a wall or a fence stands within half a metre of a spot, out of plots-plan.js's lines: ( x, y ) => bool. */
export function barredBy( lines = [] ) {

	const by = new Set(), key = ( x, y ) => `${ Math.floor( x * 2 ) },${ Math.floor( y * 2 ) }`;
	for ( let i = 0; i + 5 < lines.length; i += 6 ) {

		const x = lines[ i + 2 ] / 10, y = lines[ i + 3 ] / 10, turn = lines[ i + 4 ] / 100, long = lines[ i + 5 ] / 10;
		for ( let s = - long / 2; s <= long / 2 + 0.01; s += 0.35 ) by.add( key( x + Math.sin( turn ) * s, y + Math.cos( turn ) * s ) );

	}
	return ( x, y ) => by.has( key( x, y ) );

}

// How much room each needs round its middle (m), how far apart a row of them stands, and the most of it a square gets.
const ROOM = { rack: [ 0.75, 0.95, 900 ], scooter: [ 0.8, 0.9, 320 ], meter: [ 0.3, 0, 200 ], ticket: [ 0.45, 0, 60 ], locker: [ 1.1, 0, 60 ], news: [ 0.35, 0, 80 ], drinks: [ 0.5, 0, 500 ], post: [ 0.4, 0, 160 ], bin: [ 0.35, 0, 500 ], dumpster: [ 0.9, 0, 200 ], bank: [ 0.9, 0, 300 ], toilet: [ 1.6, 0, 40 ], tap: [ 0.35, 0, 80 ], cabinet: [ 0.6, 0, 160 ], bollard: [ 0.14, 0, 900 ], block: [ 0.5, 0, 160 ], lookout: [ 0.5, 0, 120 ], board: [ 0.6, 0, 260 ], guide: [ 0.2, 0, 260 ] };
const NEAR = [ [ 0, 0 ], ...[ 0.6, 1.2, 1.9, 2.7 ].flatMap( r => Array.from( { length: 8 }, ( _, i ) => [ r * Math.sin( i * Math.PI / 4 ), r * Math.cos( i * Math.PI / 4 ) ] ) ) ];

/**
 * @param things the map's infrastructure: [ type (1 a spot), point (m), properties ]
 * @param free( x, y, room ) whether something can stand there: off the streets, out of the buildings and the water
 * @param way( x, y ) the nearest street: { far, turn (toward it, from north, clockwise) }, or null
 * @param housed( x, y ) whether a building's there
 * @param americas whether what's thrown out goes in a dumpster (elsewhere, in a container with a coloured lid)
 * @param trod( x, y ) whether it's on a path; barred( x, y ) whether a wall or fence is there; land( x, y ) how high the ground is; wet( x, y ) whether it's water
 * @param iron whether its bollards are Britain's, of cast iron
 * @param arms what colour its signposts' arms are
 * @param basins whether its drinking fountains are stone troughs
 * @param skip kinds the city has its own of
 * @returns { put: { model: [ x, y (dm), turn (hundredths), colour, ... ] }, kinds: { kind: how many } }, or null
 */
export function planFinds( things, { half = Infinity, free = () => true, way = () => null, housed = () => false, americas = false, post = [ 'letterbox', 0xe8b818 ], skip = [], trod = () => false, barred = () => false, basins = false, iron = false, arms = WHITE, land = () => 0, wet = () => false } = {} ) {

	const r = Math.round, put = {}, kinds = {}, stood = new Map(), key = ( x, y ) => Math.floor( x / 4 ) * 65536 + Math.floor( y / 4 );
	let all = 0;
	const clear = ( x, y, room ) => { for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const q of stood.get( key( x + a * 4, y + b * 4 ) ) ?? [] ) if ( Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < q[ 2 ] + room - 0.05 ) return false; return true; };
	const stand = ( model, x, y, turn, colour, room ) => {

		( put[ model ] ??= [] ).push( r( x * 10 ), r( y * 10 ), r( turn * 100 ), colour );
		const k = key( x, y ), list = stood.get( k );
		if ( list ) list.push( [ x, y, room ] ); else stood.set( k, [ [ x, y, room ] ] );
		all ++;

	};
	const wanted = [];
	for ( const [ type, at, p ] of things ) {

		if ( type !== 1 ) continue;
		const [ x, y ] = Array.isArray( at[ 0 ] ) ? at[ 0 ] : at, what = Math.abs( x ) < half && Math.abs( y ) < half ? kindOf( p, { americas } ) : null;
		if ( what && ! skip.includes( what.kind ) ) wanted.push( [ x, y, what ] );

	}
	// (More of a kind than a phone can draw, in Amsterdam or Osaka: some of them all over, not the first tiles' alone.)
	const total = {};
	for ( const [ , , { kind, n } ] of wanted ) total[ kind ] = ( total[ kind ] ?? 0 ) + n;
	for ( const [ x0, y0, { kind, n, covered, colour, of, faces } ] of wanted ) {

		const [ room, step, most ] = ROOM[ kind ], share = most / total[ kind ], own = hash( x0, y0 );
		if ( share < 1 && own > share || all >= MOST ) continue;
		if ( kind === 'lookout' ) {

			// (A railing across the view, off the path, and what to look through behind it; a board of what's in view by some.)
			const face = faces ?? viewFrom( x0, y0, { land, wet } );
			if ( face === null ) continue;
			const a = Math.sin( face ), b = Math.cos( face ), at = ( out, side ) => [ x0 + a * out + b * side, y0 + b * out - a * side ];
			// (With a wall there already, that's what's looked over.)
			const wall = Array.from( { length: 16 }, ( _, i ) => 0.2 + i * 0.4 ).find( d => barred( ...at( d, 0 ) ) );
			const out = wall ?? [ 1.2, 2, 3, 4.2, 5.5 ].find( d => [ - 2.1, - 1, 0, 1, 2.1 ].every( s => { const q = at( d, s ); return free( ...q, 0.3 ) && ! trod( ...q ) && clear( ...q, 0.3 ) && ! barred( ...q ); } ) );
			if ( ! out ) continue;
			if ( wall === undefined ) stand( 'lookrail', ...at( out, 0 ), face, WHITE, 0.3 );
			kinds.lookout = ( kinds.lookout ?? 0 ) + 1;
			// (Each as near what's in front as leaves it clear of any wall, whichever way that runs.)
			const behind = ( side, from, room ) => [ 0, 0.3, 0.6, 1, 1.4 ].map( back => at( out - from - back, side ) ).find( ( [ x, y ] ) => free( x, y, 0.3 ) && NEAR.slice( 0, 17 ).every( ( [ u, v ] ) => ! barred( x + u * room, y + v * room ) ) );
			const spy = behind( wall === undefined ? - 0.7 : 0, 0.75, 0.32 ), board = spy && own * 7 % 1 < 0.55 && behind( wall === undefined ? 0.95 : 1.5, 0.5, 0.65 );
			if ( spy ) stand( 'spyglass', ...spy, face, [ 0xaab1b5, 0xaab1b5, 0x3a5a78, 0x2f5a46 ][ Math.floor( own * 97 ) % 4 ], 0.3 );
			if ( board ) stand( 'viewboard', ...board, face, WHITE, 0.3 );
			continue;

		}
		if ( kind === 'board' || kind === 'guide' ) {

			// (By the path or the street it's read from, off the paving and facing it. Out of town it's a board under a little roof.)
			const spot = NEAR.find( ( [ a, b ] ) => free( x0 + a, y0 + b, room ) && clear( x0 + a, y0 + b, room ) && ! trod( x0 + a, y0 + b ) && ! barred( x0 + a, y0 + b ) );
			if ( ! spot ) continue;
			const x = x0 + spot[ 0 ], y = y0 + spot[ 1 ], round = d => Array.from( { length: 16 }, ( _, i ) => i * Math.PI / 8 ).filter( t => trod( x + Math.sin( t ) * d, y + Math.cos( t ) * d ) );
			const paths = [ 0.8, 1.6, 2.6, 4 ].map( round ).find( all => all.length ), road = way( x, y ), town = [ 12, 28 ].some( d => [ 0, 1, 2, 3, 4, 5, 6, 7 ].some( i => housed( x + Math.sin( i * Math.PI / 4 ) * d, y + Math.cos( i * Math.PI / 4 ) * d ) ) );
			// (The middle of the run of ways that lead to paving.)
			const face = paths ? Math.atan2( paths.reduce( ( sum, t ) => sum + Math.sin( t ), 0 ), paths.reduce( ( sum, t ) => sum + Math.cos( t ), 0 ) ) : road?.turn ?? own * 6.28;
			kinds[ kind ] = ( kinds[ kind ] ?? 0 ) + 1;
			if ( kind === 'guide' ) stand( iron ? 'fingerpost' : 'guidepost', x, y, face + ( own - 0.5 ), arms, room );
			else if ( town ) stand( of, x, y, of === 'viewboard' ? face + Math.PI : face, WHITE, room );
			else stand( 'infohut', x, y, face, WHITE, 0.9 );
			continue;

		}
		const road = way( x0, y0 ), to = road?.turn ?? own * 6.28;
		// (Against a wall, its back to it: as near as 1.4 m, on whichever side it is.)
		let wall = null;
		if ( /drinks|ticket|locker/.test( kind ) ) for ( const d of [ 0.7, 1.4 ] ) for ( let i = 0; i < 8 && wall === null; i ++ ) if ( housed( x0 + Math.sin( i * Math.PI / 4 ) * d, y0 + Math.cos( i * Math.PI / 4 ) * d ) ) wall = i * Math.PI / 4;
		// (The map's spot is a metre or two out as often as not: the nearest there's room at. One well inside a building stays there, unseen.)
		const spot = ( kind === 'bollard' ? NEAR.slice( 0, 9 ) : NEAR ).find( ( [ a, b ] ) => free( x0 + a, y0 + b, room ) && clear( x0 + a, y0 + b, room ) );
		if ( ! spot ) continue;
		const x = x0 + spot[ 0 ], y = y0 + spot[ 1 ], out = to + Math.PI, near = road && road.far < 6;
		kinds[ kind ] = ( kinds[ kind ] ?? 0 ) + 1;
		if ( kind === 'rack' || kind === 'scooter' ) {

			// (A row along the street, each square to it; out in a square or a park, whichever way.)
			const sx = Math.cos( to ), sy = - Math.sin( to );
			let done = 0, first = 0, last = 0;
			for ( let k = 0; k < n * 3 && done < n; k ++ ) {

				const off = ( k % 2 ? 1 : - 1 ) * Math.ceil( k / 2 ) * step, a = x + sx * off, b = y + sy * off;
				if ( k && ( ! free( a, b, room * 0.8 ) || ! clear( a, b, step / 2 - 0.02 ) ) ) { if ( k > n + 2 ) break; continue; }
				const roll = hash( a * 3, b * 7 );
				if ( kind === 'rack' ) stand( roll < 0.36 ? 'bikehoops' : roll < 0.7 ? 'bikehoops2' : 'barehoop', a, b, to, WHITE, step / 2 );
				else if ( roll < 0.85 ) stand( 'scooter', a, b, to + Math.PI + ( roll - 0.4 ) * 0.2, SCOOTERS[ Math.floor( roll * 97 ) % SCOOTERS.length ], step / 2 );
				done ++; first = Math.min( first, off ); last = Math.max( last, off );

			}
			if ( covered && done > 2 ) for ( let off = first + 1; off <= last - 0.5; off += 2.4 ) ( put.bikeroof ??= [] ).push( r( ( x + sx * off ) * 10 ), r( ( y + sy * off ) * 10 ), r( to * 100 ), WHITE );

		} else if ( kind === 'post' ) stand( post[ 0 ], x, y, near ? out : to, post[ 1 ], room );
		else if ( kind === 'drinks' ) stand( 'drinks', x, y, wall === null ? to : wall + Math.PI, DRINKS[ Math.floor( own * 97 ) % 4 ], room );
		else if ( kind === 'cabinet' ) stand( 'cabinet', x, y, near ? out : to, CABINET[ Math.floor( own * 97 ) % 4 ], room );
		else if ( kind === 'bank' ) stand( 'bottlebank', x, y, near ? out : to, colour ?? [ 0x2f7a4a, 0x2c62a0, 0xe0b52a ][ Math.floor( own * 97 ) % 3 ], room );
		else if ( kind === 'dumpster' ) stand( 'dumpster', x, y, near ? out : to, [ 0x33553f, 0x4a5056, 0x2f4f7a, 0x33553f ][ Math.floor( own * 97 ) % 4 ], room );
		else if ( kind === 'news' ) stand( 'newsbox', x, y, near ? out : to, [ 0x2f6f9f, 0xd9483b, 0xe0a030, 0x3a7a55 ][ Math.floor( own * 97 ) % 4 ], room );
		else if ( kind === 'tap' && basins && [ - 0.9, 0.9 ].every( s => free( x + Math.cos( to ) * s, y - Math.sin( to ) * s, 0.4 ) ) ) stand( 'trough', x, y, wall === null ? ( near ? out : to ) : wall + Math.PI, WHITE, 1 );
		else if ( of === 'steelpost' && iron ) stand( hash( Math.floor( x0 / 60 ), Math.floor( y0 / 60 ) ) < 0.2 ? 'ironpostwhite' : 'ironpost', x, y, to, WHITE, room );
		else if ( of ) stand( of, x, y, to, WHITE, room );
		else if ( kind === 'ticket' ) stand( 'ticketpost', x, y, wall === null ? ( near ? out : to ) : wall + Math.PI, [ 0xe9a91e, 0x1f5f8f, 0xb9bfc2, 0xb8352a ][ Math.floor( own * 97 ) % 4 ], room );
		else if ( kind === 'locker' ) stand( 'parcels', x, y, wall === null ? ( near ? out : to ) : wall + Math.PI, [ 0xf1f1ec, 0xe6b92a, 0xf1f1ec, 0xd9dde0 ][ Math.floor( own * 97 ) % 4 ], room );
		else stand( { meter: 'paypost', bin: 'bin', toilet: 'toiletbox', tap: 'watertap' }[ kind ], x, y, wall === null ? ( near ? out : to ) : wall + Math.PI, WHITE, room );

	}
	return all ? { put, kinds } : null;

}
