// How high every bridge stands (place.js asks it once the ground is final). The bridges, and the
// streets that lead up to them, are one net, joined only where the map joins them: two streets that
// cross on the map without sharing a point pass over and under each other. Along that net a height
// is found that
// - meets the ground where a bridge meets a street on it (never where it merely passes over one),
//   and is the same for every way that meets at a point, so a slip road leaves a bridge at the
//   bridge's own height;
// - rises over water, or along a viaduct, by how long it is;
// - leaves room (CLEAR) over whatever passes under it, the higher `level` above the lower;
// - never climbs steeper than a street can: where a short bridge can't get up in its own length,
//   the street before it rises toward it on a ramp.
// Plain JS, positions in metres, so it's tested in node (scripts/test-city-bridges.mjs).

export const CLEAR = 5.8;	// m from a street up to the top of the deck over it (the deck is 1 m deep)
const OVER_PATH = 3.6, OVER_RAIL = 6.8;
const GRADE = 0.085, FOOT_GRADE = 0.16;
const STEP = 8;	// a point at least every so many metres
const OVERPASS = 320;	// a bridge over land shorter than this is an overpass: level but for what it crosses
const LAND = 7;	// m that a viaduct over land stands up, at most
const SPAN = 0.04, RIVER = 400, SEAS = 0.12, DOWN = 0.04;	// m a bridge may stand above that for each metre its water is wide (a river's), and for each metre past a river's (ships' water), and come down again for each metre away from it
const SETTLED = 4;	// after so many turns of lifting one bridge over another, those still at it go round in a ring
const STOREYS = 7;	// m that a bridge may have been lifted for another on its own level to climb over it still
const RINGS = 10;	// and those of different levels do if what's under one still rises after so many
const AFLOAT = 0.3;	// m over a street that a walkway no bridge has to be for it to pass over it
const MOST = 0.5, CREST = 1.5;	// m that rounding the overpasses off may add to how high one had to be: to one over another, and to an overpass itself
const NEAR = 170;	// how far from a bridge its streets are looked at (a ramp is never longer)

/**
 * @param ways [ { line: [ [ x, y ], ... ], deck: is it a bridge, level, path: a footway, rail, tram: rails in a street, quay: in a city whose quays are level: a footpath on the ground, or a street's bridge (one along the river is a street over a low quay, no higher than the rest), width, rise: its known height over the water, most: how high any there is over it,
 *   pier: whether it's one that ends out over the water; pin: ( x, y ) => its height there, for a bridge whose every height is known (own-bridges.js): what joins it comes to it } ]
 * @param ground ( x, y ) => the ground's height, 0 on water
 * @param wet ( x, y ) => whether that's sea
 * @param open ( x, y ) => whether the map goes on past there unseen (a bridge cut off there isn't at its end)
 * @param storey how far apart one level's bridges are from the next's, where so many cross that each lifting the next would carry the whole town up ( Hong Kong ); 0: no limit
 * @returns { heights: [ per way: { line, y } or null where it lies on the ground ], tight: crossings with less than 4 m left }
 */
export function deckHeights( ways, { ground, wet = () => false, open = () => false, storey = 0 } ) {

	const none = { heights: ways.map( () => null ), tight: 0, crossings: 0 };
	if ( ! ways.some( w => w.deck ) ) return none;
	// --- the ways near a bridge, a point every STEP m -------------------------------------
	const C = 100, by = new Set(), square = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
	const reach = Math.ceil( NEAR / C );
	for ( const w of ways ) if ( w.deck ) for ( const [ x, y ] of dense( w.line, C / 2 ) ) for ( let i = - reach; i <= reach; i ++ ) for ( let j = - reach; j <= reach; j ++ ) by.add( square( x + i * C, y + j * C ) );

	const X = [], Y = [], G = [], held = new Map(), deckAt = [], groundAt = [], links = [], chains = [];
	const cells = new Map();
	// (Joined where the map has the same point: the tiles round to a few centimetres. Never where two
	// ways of different levels only happen to have a point over each other: ways are split where a
	// bridge begins, so one of the two ends there if they really meet.)
	const marks = [];
	const node = ( x, y, w, kind ) => {

		const cx = Math.round( x * 2 ), cy = Math.round( y * 2 );
		const mark = kind === 'end' ? 'end' : `${ w.level }${ w.deck }`;
		if ( kind ) for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const n of cells.get( ( cx + i ) * 1048576 + cy + j ) ?? [] ) if ( Math.hypot( X[ n ] - x, Y[ n ] - y ) < 0.35 && ( mark === 'end' || marks[ n ] === 'end' || marks[ n ] === mark ) ) return n;
		const n = X.length;
		marks.push( mark );
		X.push( x ); Y.push( y ); G.push( Math.max( 0, ground( x, y ) ) ); deckAt.push( false ); groundAt.push( false ); links.push( [] );
		if ( ! kind ) return n;
		const key = cx * 1048576 + cy;
		if ( ! cells.has( key ) ) cells.set( key, [] );
		cells.get( key ).push( n );
		return n;

	};

	const close = ways.map( w => ! w.rail && w.line.length > 1 && ( w.deck || w.line.some( ( [ x, y ], i ) => by.has( square( x, y ) ) || i && dense( [ w.line[ i - 1 ], [ x, y ] ], C ).some( p => by.has( square( ...p ) ) ) ) ) );
	const whole = junctions( ways, close );
	// (The ends first, for what runs through them to join.)
	ways.forEach( ( w, id ) => { if ( close[ id ] ) for ( const p of [ whole[ id ][ 0 ], whole[ id ][ whole[ id ].length - 1 ] ] ) node( ...p, w, 'end' ); } );
	ways.forEach( ( w, id ) => {

		if ( ! close[ id ] ) return;
		const own = new Set( whole[ id ] ), line = dense( whole[ id ], STEP ), nodes = [];
		const last = line.length - 1;
		for ( const [ i, p ] of line.entries() ) { const n = node( ...p, w, ! i || i === last ? 'end' : own.has( p ) ? 'point' : null ); if ( nodes[ nodes.length - 1 ] !== n ) nodes.push( n ); }
		if ( nodes.length < 2 ) return;
		const chain = { id, way: w, nodes };
		chains.push( chain );
		for ( let i = 0; i < nodes.length; i ++ ) {

			( w.deck ? deckAt : groundAt )[ nodes[ i ] ] = true;
			if ( w.pin ) held.set( nodes[ i ], w.pin( X[ nodes[ i ] ], Y[ nodes[ i ] ] ) );
			if ( ! i ) continue;
			const a = nodes[ i - 1 ], b = nodes[ i ], edge = { long: Math.hypot( X[ a ] - X[ b ], Y[ a ] - Y[ b ] ), grade: w.path ? FOOT_GRADE : GRADE, deck: w.deck, way: w };
			// (Down a hillside steeper than that a street goes as the hill does: held to its grade it would leave it for good.)
			// (Everywhere where the hill is steeper than the street may be: one bridge high on the cliff over Hallstatt had
			// taken the whole village up 75 m on walls.)
			const slope = Math.abs( G[ a ] - G[ b ] ) / Math.max( 1, edge.long );
			if ( storey ? ! w.deck || G[ a ] && G[ b ] : ! w.deck && slope > edge.grade ) edge.grade = Math.max( edge.grade, slope + 0.05 );
			links[ a ].push( [ b, edge ] );
			links[ b ].push( [ a, edge ] );

		}

	} );

	const N = X.length;
	// --- where bridges stand on the ground --------------------------------------------------
	const tied = new Uint8Array( N );
	// (A street along the river in a city of level quays, or on its way to a bridge there: it leaves the ground at the water.)
	const waterAt = ( x, y, reach ) => { for ( let d = 0; d <= reach; d += 14 ) for ( let k = 0; k < 12; k ++ ) if ( wet( x + Math.cos( k * Math.PI / 6 ) * d, y + Math.sin( k * Math.PI / 6 ) * d ) ) return true; return false; };
	const waterBy = ( n, reach ) => waterAt( X[ n ], Y[ n ], reach ), quays = ways.some( w => w.quay ), watery = ( x, y ) => waterAt( x, y, 28 );
	const quay = n => links[ n ].some( ( [ , e ] ) => e.deck && e.way.quay && ! e.way.path ) && waterBy( n, 70 );
	for ( let n = 0; n < N; n ++ ) {

		if ( ! deckAt[ n ] ) continue;
		if ( held.has( n ) ) { tied[ n ] = 1; continue; }
		const own = links[ n ].filter( ( [ , e ] ) => e.deck ).length;
		// (One way that joins a bridge part way along, not marked a bridge itself, climbs to it; where a
		// street runs across from one side to the other, the bridges either side come down to it.)
		if ( groundAt[ n ] && ( own < 2 || ! wet( X[ n ], Y[ n ] ) && links[ n ].filter( ( [ , e ] ) => ! e.deck && ! e.way.path ).length > 1 ) ) tied[ n ] = 1;
		// (A pier's far end, out over the water, stays as high as the rest of it.)
		else if ( own < 2 && ! open( X[ n ], Y[ n ] ) && ! ( wet( X[ n ], Y[ n ] ) && links[ n ].some( ( [ , e ] ) => e.way.pier ) ) ) tied[ n ] = 1;
		else if ( quay( n ) && ! waterBy( n, 14 ) ) tied[ n ] = 1;

	}

	// --- each bridge's own shape: from the ground at its ends, up by its length ---------------
	const rests = Float64Array.from( G, ( g, n ) => held.get( n ) ?? g );	// (Where it ends: on the ground, or on a bridge whose heights are known.)
	const H = rests.slice(), away = new Float64Array( N ).fill( Infinity ), stands = rests.slice();	// stands: how high the end nearest along it is
	const heap = new Heap();
	const root = Int32Array.from( { length: N }, ( _, n ) => n );	// (the point it leaves the ground at, which a road's ramp may have lifted)
	for ( let n = 0; n < N; n ++ ) if ( tied[ n ] ) { away[ n ] = 0; heap.push( 0, n ); }
	for ( let top; ( top = heap.pop() ); ) {

		const [ d, n ] = top;
		if ( d > away[ n ] ) continue;
		for ( const [ m, e ] of links[ n ] ) if ( e.deck && d + e.long < away[ m ] ) { away[ m ] = d + e.long; stands[ m ] = stands[ n ]; root[ m ] = root[ n ]; heap.push( away[ m ], m ); }

	}

	const seen = new Uint8Array( N ), plain = [], fixed = new Uint8Array( N );	// (plain: the overpasses, whose shape is only what passes under them)
	for ( let s = 0; s < N; s ++ ) {

		if ( ! deckAt[ s ] || seen[ s ] ) continue;
		const part = [ s ];
		seen[ s ] = 1;
		for ( let i = 0; i < part.length; i ++ ) for ( const [ m, e ] of links[ part[ i ] ] ) if ( e.deck && ! seen[ m ] ) { seen[ m ] = 1; part.push( m ); }
		let far = 0, water = 0, known = 0, most = 45, foot = true;
		const led = part.some( n => held.has( n ) );	// (To or from a known one: straight up to it or down from it.)
		for ( const n of part ) {

			if ( held.has( n ) ) continue;
			if ( away[ n ] < Infinity ) far = Math.max( far, away[ n ] );
			if ( wet( X[ n ], Y[ n ] ) ) water ++;
			for ( const [ , e ] of links[ n ] ) if ( e.deck ) { known = Math.max( known, e.way.rise ?? 0 ); most = Math.min( most, e.way.most ?? 45 ); if ( ! e.way.path ) foot = false; }

		}

		if ( ! foot && ! known && ! led && water <= 3 && far > 0 && ( far * 2 < OVERPASS || part.every( quay ) ) ) plain.push( part ); else for ( const n of part ) fixed[ n ] = 1;
		const level = between( part, tied, links, rests );
		const long = far * 2, all = led ? 0 : known || Math.min( water > 3 ? foot ? 6 : most : LAND, long * ( long > 600 ? 0.034 : 0.045 ) );
		// (Only as high as the water is wide, and down again away from it: a small river under a knot of freeways had
		// taken the whole of it up 45 m, in Miami and Houston, and the streets round about with it.)
		const rises = ! known && all > LAND ? overWater( part, all ) : null, cap = rises ? rises.most : all;
		const grade = Math.max( 0.045, Math.min( GRADE, far ? cap / far * 1.25 : GRADE ) );
		for ( const n of part ) {

			if ( held.has( n ) ) continue;
			const d = Math.min( away[ n ], far ), top = rises ? rises.at.get( n ) : cap, t = top > 0 ? Math.min( 1, d * grade / top ) : 1;
			// (Easing off toward its top, as a road does over a crest.)
			const up = top * ( t < 0.7 ? t : 0.7 + 0.3 * Math.sin( ( t - 0.7 ) / 0.3 * Math.PI / 2 ) );
			const over = known || water > 3 ? Math.max( level[ n ], Math.min( top, level[ n ] + up ) ) : level[ n ] + up;
			H[ n ] = Math.max( over, G[ n ] + Math.min( 0.5, d * 0.05 ) );

		}

	}

	// A bridge's own sidewalks and bike lanes are often mapped as ways beside it that never touch it:
	// they run at its height (Granville Street's lies where two of its lanes were, 18 m from the middle of the rest: `rise`,
	// a great bridge). [ the path's point, the roadway's stretch beside it, how far along that ]
	const beside = [], roadway = new Map(), B = 20;
	const near = ( n, visit ) => { const x = Math.floor( X[ n ] / B ), y = Math.floor( Y[ n ] / B ); for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const o of roadway.get( ( x + i ) * 65536 + y + j ) ?? [] ) visit( o ); };
	for ( const c of chains ) if ( c.way.deck && ! c.way.path ) for ( let i = 1; i < c.nodes.length; i ++ ) {

		const key = Math.floor( X[ c.nodes[ i ] ] / B ) * 65536 + Math.floor( Y[ c.nodes[ i ] ] / B );
		if ( ! roadway.has( key ) ) roadway.set( key, [] );
		roadway.get( key ).push( [ c.nodes[ i - 1 ], c.nodes[ i ], c.way ] );

	}

	for ( const c of chains ) if ( c.way.deck && c.way.path ) c.nodes.forEach( ( n, i ) => {

		if ( tied[ n ] ) return;
		const q = c.nodes[ i ? i - 1 : 1 ], px = X[ n ] - X[ q ], py = Y[ n ] - Y[ q ], long = Math.hypot( px, py ) || 1;
		let best = null, least = Infinity;
		near( n, ( [ a, b, way ] ) => {

			const ex = X[ b ] - X[ a ], ey = Y[ b ] - Y[ a ], l = Math.hypot( ex, ey ) || 1, t = Math.max( 0, Math.min( 1, ( ( X[ n ] - X[ a ] ) * ex + ( Y[ n ] - Y[ a ] ) * ey ) / l / l ) );
			const d = Math.hypot( X[ a ] + ex * t - X[ n ], Y[ a ] + ey * t - Y[ n ] );
			if ( way.level !== c.way.level || d > way.width / 2 + ( way.rise ? 15 : 5 ) || d >= least || Math.abs( px * ex + py * ey ) / l / long < 0.95 ) return;
			least = d; best = [ n, a, b, t ];

		} );
		if ( best ) beside.push( best );

	} );
	// (Round a corner of the bridge, where it's beside neither street, it goes from the one's height to the other's:
	// Neptune Terminals' overpass had 13 m of its sidewalk up at the height it would have had by itself.)
	const carried = new Set( beside.map( ( [ n ] ) => n ) ), corners = [];
	for ( const c of chains ) if ( c.way.deck && c.way.path ) for ( let i = 1, last = carried.has( c.nodes[ 0 ] ) ? 0 : - 1; i < c.nodes.length; i ++ ) {

		if ( ! carried.has( c.nodes[ i ] ) ) continue;
		const run = c.nodes.slice( last, i + 1 );
		if ( last >= 0 && i - last > 1 && run.slice( 1, - 1 ).every( n => ! tied[ n ] && links[ n ].length === 2 ) ) {

			const along = run.map( ( n, k ) => k ? Math.hypot( X[ n ] - X[ run[ k - 1 ] ], Y[ n ] - Y[ run[ k - 1 ] ] ) : 0 );
			for ( let k = 1; k < run.length; k ++ ) along[ k ] += along[ k - 1 ];
			const long = along[ run.length - 1 ];
			if ( long < 60 ) for ( let k = 1; k < run.length - 1; k ++ ) corners.push( [ run[ k ], run[ 0 ], run[ run.length - 1 ], along[ k ] / long ] );

		}

		last = i;

	}

	for ( const [ n ] of corners ) carried.add( n );
	// (No higher than it can have climbed since it left the ground: one beside a bridge's foot may be
	// on its own way somewhere else.)
	// (Once the overpasses are rounded off, `last`: from as high as the ramp it starts on has been lifted.)
	let last = false;
	const alongside = () => {

		for ( const [ n, a, b, t ] of beside ) H[ n ] = Math.max( G[ n ], Math.min( H[ a ] + ( H[ b ] - H[ a ] ) * t, Math.max( G[ n ], stands[ n ], last ? H[ root[ n ] ] : 0 ) + away[ n ] * FOOT_GRADE * 0.8 ) );
		for ( const [ n, a, b, t ] of corners ) H[ n ] = Math.max( G[ n ], H[ a ] + ( H[ b ] - H[ a ] ) * t );

	};

	// --- what passes over what ----------------------------------------------------------------
	const segments = new Map(), S = 24, crossings = [];
	const under = chains.map( c => ( { way: c.way, id: c.id, at: c.nodes.map( n => [ X[ n ], Y[ n ] ] ), nodes: c.nodes } ) );
	ways.forEach( ( w, id ) => { if ( w.rail && w.line.length > 1 ) under.push( { way: w, id, at: w.line, nodes: null } ); } );
	for ( const c of under ) for ( let i = 1; i < c.at.length; i ++ ) {

		const [ x0, y0 ] = c.at[ i - 1 ], [ x1, y1 ] = c.at[ i ];
		if ( c.way.rail && ! by.has( square( x0, y0 ) ) && ! by.has( square( x1, y1 ) ) ) continue;
		for ( let x = Math.floor( Math.min( x0, x1 ) / S ); x <= Math.floor( Math.max( x0, x1 ) / S ); x ++ ) for ( let y = Math.floor( Math.min( y0, y1 ) / S ); y <= Math.floor( Math.max( y0, y1 ) / S ); y ++ ) {

			const key = x * 65536 + y;
			if ( ! segments.has( key ) ) segments.set( key, [] );
			segments.get( key ).push( { c, i } );

		}

	}

	const met = new Set();
	for ( const list of segments.values() ) for ( const p of list ) {

		// (A walkway the map has a level up, but no bridge, is one where its neighbours have taken it up in the air: a
		// station's, over the street. Bangkok's stood 3 m over a main road, a wall across it.)
		const up = ! p.c.way.deck && p.c.way.path && p.c.way.level > 0;
		if ( ! p.c.way.deck && ! up ) continue;
		for ( const q of list ) {

			if ( up && ( q.c.way.deck || q.c.way.path || q.c.way.rail || q.c.way.level >= p.c.way.level ) ) continue;
			if ( p === q || p.c === q.c && Math.abs( p.i - q.i ) < 2 ) continue;
			// (Two bridges: asked once, from the higher.)
			if ( q.c.way.deck && ( q.c.way.level > p.c.way.level || q.c.way.level === p.c.way.level && ( q.c.id > p.c.id || q.c.id === p.c.id && q.i > p.i ) ) ) continue;
			const key = `${ p.c.id }.${ p.i }/${ q.c.id }.${ q.i }`;
			if ( met.has( key ) ) continue;
			met.add( key );
			const [ a, b, c, d ] = [ p.c.at[ p.i - 1 ], p.c.at[ p.i ], q.c.at[ q.i - 1 ], q.c.at[ q.i ] ];
			const ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], vx = d[ 0 ] - c[ 0 ], vy = d[ 1 ] - c[ 1 ], det = ux * vy - uy * vx;
			if ( Math.abs( det ) < 1e-6 ) continue;
			const t = ( ( c[ 0 ] - a[ 0 ] ) * vy - ( c[ 1 ] - a[ 1 ] ) * vx ) / det, s = ( ( c[ 0 ] - a[ 0 ] ) * uy - ( c[ 1 ] - a[ 1 ] ) * ux ) / det;
			if ( t < 0 || t > 1 || s < 0 || s > 1 ) continue;
			// (A tram's rails that wander over the edge of the bridge they run on, or off its end, aren't a railway under it.)
			if ( q.c.way.tram && ! p.c.way.rail && Math.abs( det ) < 0.5 * Math.hypot( ux, uy ) * Math.hypot( vx, vy ) ) continue;
			// (Nor does a street in a city of level quays climb over a footpath, whose own low quay isn't there.)
			if ( q.c.way.quay && q.c.way.path && ! p.c.way.path ) continue;
			// (And what the map has crossing on a bridge there, bike lanes, footways and the road, crosses on it: each climbing over the next
			// took O'Connell Bridge and half the middle of Dublin up 30 m.)
			if ( quays && ( q.c.way.path || p.c.way.path && q.c.way.level === p.c.way.level ) && ( q.c.way.deck ? watery( a[ 0 ] + ux * t, a[ 1 ] + uy * t ) : q.c.way.level > p.c.way.level ) ) continue;
			// (Nor does a bridge's own sidewalk climb over a street that joins it up there: it crosses on the deck.)
			if ( q.c.way.deck && q.c.way.level === p.c.way.level && ! p.c.way.path !== ! q.c.way.path && ! p.c.way.rail && ! q.c.way.rail ) {

				const walk = p.c.way.path ? p : q;
				if ( carried.has( walk.c.nodes[ walk.i - 1 ] ) || carried.has( walk.c.nodes[ walk.i ] ) ) continue;

			}

			const n0 = p.c.nodes[ p.i - 1 ], n1 = p.c.nodes[ p.i ], m0 = q.c.nodes?.[ q.i - 1 ], m1 = q.c.nodes?.[ q.i ];
			if ( m0 !== undefined && ( n0 === m0 || n0 === m1 || n1 === m0 || n1 === m1 ) ) continue;
			const cross = { n0, n1, t, m0, m1, s, same: q.c.way.deck && q.c.way.level === p.c.way.level, walks: !! p.c.way.path && !! q.c.way.path, x: a[ 0 ] + ux * t, y: a[ 1 ] + uy * t, top: storey ? Math.max( G[ n0 ], G[ n1 ] ) + 2 + storey * Math.max( 1, p.c.way.level ) : Infinity, room: q.c.way.rail ? OVER_RAIL : q.c.way.path ? OVER_PATH : p.c.way.path ? 5.2 : CLEAR, foot: q.c.way.path, up, stairs: !! p.c.way.path && ! q.c.way.path && ! q.c.way.deck };
			crossings.push( cross );

		}

	}

	const heightOf = c => H[ c.n0 ] + ( H[ c.n1 ] - H[ c.n0 ] ) * c.t;
	const beneath = ( c, high = H ) => c.m0 === undefined ? Math.max( 0, ground( c.x, c.y ) ) : high[ c.m0 ] + ( high[ c.m1 ] - high[ c.m0 ] ) * c.s;
	// (A walkway that isn't a bridge, and lies on the street, has nothing to clear.)
	const lies = c => c.up && heightOf( c ) - beneath( c ) < AFLOAT;
	const wanted = c => lies( c ) ? - Infinity : Math.min( beneath( c ) + c.room, c.top );
	// (A cycle ramp that winds up round and round, each turn over the last: the map has it all on one level, and each turn
	// climbing over the next, and back over the first, took the one at the Golden Ears Bridge up 75 m, its streets with it.
	// It climbs by its own length.)
	const wound = crossings.filter( c => c.same && c.walks );
	for ( const c of wound ) c.coil = wound.filter( o => Math.hypot( o.x - c.x, o.y - c.y ) < 40 ).length > 2;
	for ( const c of wound ) if ( c.coil ) c.room = - Infinity;
	for ( const c of crossings ) {

		if ( c.coil ) continue;

		// (The map says neither is higher: the one that is already.)
		if ( c.same && beneath( c ) > heightOf( c ) ) [ c.n0, c.n1, c.t, c.m0, c.m1, c.s ] = [ c.m0, c.m1, c.s, c.n0, c.n1, c.t ];
		if ( c.m0 === undefined ) continue;
		// A loop that comes round under itself has only its own length to climb in: steeper where it
		// must be, and no more room than that gives.
		const long = apart( c.n0, c.m0, 160 );
		if ( long === Infinity ) continue;
		// (A walkway over a street on the ground goes up from beside it by stairs. One with no room to crosses on the street:
		// half a metre up it was a ledge across it.)
		if ( c.stairs ) { c.room = long < 6 ? - Infinity : Math.min( c.room, long - 3 ); continue; }
		const steep = Math.min( 0.2, c.room / Math.max( 1, long - 12 ) * 1.1 );
		c.room = Math.min( c.room, Math.max( 0, long - 12 ) * 0.18 );
		if ( steep <= GRADE ) continue;
		for ( const [ n ] of reached ) for ( const [ , e ] of links[ n ] ) e.grade = Math.max( e.grade, steep );

	}

	// --- lift each to clear what's under it, and everything joined to it by no more than its grade --
	const street = Uint8Array.from( { length: N }, ( _, n ) => ! deckAt[ n ] && links[ n ].some( ( [ , e ] ) => ! e.way.path && ! e.way.deck ) ? 1 : 0 );
	// (Nor does it come down in the middle of it: it's on the ground from the kerb.)
	for ( let n = 0; n < N; n ++ ) if ( street[ n ] === 1 ) for ( const [ m, e ] of links[ n ] ) if ( e.way.path && ! e.way.deck && ! deckAt[ m ] && ! street[ m ] && e.long < 9 ) street[ m ] = 2;
	const spread = () => {

		const heap = new Heap();
		for ( let n = 0; n < N; n ++ ) if ( H[ n ] > G[ n ] + 0.05 ) heap.push( - H[ n ], n );
		for ( let top; ( top = heap.pop() ); ) {

			const h = - top[ 0 ], n = top[ 1 ];
			if ( h < H[ n ] ) continue;
			// (A walkway goes down to a street by stairs: it doesn't lift the street.)
			for ( const [ m, e ] of links[ n ] ) if ( ! held.has( m ) && ! ( e.way.path && street[ m ] ) && h - e.long * e.grade > H[ m ] + 0.02 ) { H[ m ] = h - e.long * e.grade; heap.push( - H[ m ], m ); }

		}

	};

	alongside();
	spread();
	// (Two on one level by the map that go on lifting each other, the first over the second here and the second over the
	// first further on, or that would pile up storey on storey, meet at one height instead: walkways and streets had taken
	// the middle of Chicago up 23 m.)
	const start = Float64Array.from( H );
	for ( let turn = 0; turn < 8; turn ++ ) {

		const endless = new Set(), under = new Map();
		for ( let pass = 0; pass < RINGS + 2; pass ++ ) {

			let lifted = 0;
			if ( pass === SETTLED ) for ( const c of crossings ) under.set( c, beneath( c ) );
			for ( const c of crossings ) {

				const to = wanted( c ), short = to - heightOf( c );
				if ( short < 0.1 ) continue;
				if ( c.same && ! c.flat && short > 1 && ( pass >= SETTLED || beneath( c ) - beneath( c, start ) > STOREYS ) ) endless.add( c );
				// (Of different levels, but in a ring: a lane under a bridge that it climbs to a few metres on. It gets what room there is.)
				// (One that stays short of it with nothing rising is tied to the road beside it.)
				else if ( ! c.same && c.m0 !== undefined && pass >= RINGS && short > 1 && beneath( c ) > under.get( c ) + 1 ) endless.add( c );
				// (A known one is as high as it is.)
				for ( const n of [ c.n0, c.n1 ] ) if ( ! held.has( n ) && H[ n ] < to ) { H[ n ] = to; lifted ++; }

			}

			if ( ! lifted ) break;
			spread();
			alongside();
			spread();

		}

		if ( ! endless.size || turn === 7 ) break;
		for ( const c of endless ) if ( ! c.same ) c.room = c.room > 1 ? c.room / 2 : - Infinity; else { c.flat = true; c.room = 0; crossings.push( { ...c, n0: c.m0, n1: c.m1, t: c.s, m0: c.n0, m1: c.n1, s: c.t } ); }
		H.set( start );

	}

	if ( plain.length ) {

		const before = Float64Array.from( H );
		easeOver();
		last = true;
		// (What another bridge over one of them needs is still so, as near as it can be: where streets
		// lie on streets, each lifting the next would carry the whole town up.)
		for ( const c of crossings ) { const to = Math.min( wanted( c ), Math.max( before[ c.n0 ], before[ c.n1 ] ) + MOST ); if ( to - heightOf( c ) > 0.25 ) { H[ c.n0 ] = Math.max( H[ c.n0 ], to ); H[ c.n1 ] = Math.max( H[ c.n1 ], to ); } }
		spread();
		alongside();

	}

	// --- each way's heights ---------------------------------------------------------------------
	const heights = ways.map( () => null );
	for ( const { id, way, nodes } of chains ) {

		if ( ! way.deck && ! nodes.some( n => H[ n ] > G[ n ] + 0.3 ) ) continue;
		heights[ id ] = { line: nodes.map( n => [ X[ n ], Y[ n ] ] ), y: nodes.map( n => H[ n ] ) };

	}

	return { heights, crossings: crossings.length, tight: crossings.filter( c => ! c.foot && ! c.flat && ! lies( c ) && heightOf( c ) - beneath( c ) < 4 ).length };

	// An overpass is a level road carried over another, not a hump: the ways up to it climb evenly, it runs
	// straight on over what it crosses, and one eases into the other. So each overpass, with the streets it lifts, is
	// drawn tight like a string over only what it has to clear (floor), then rounded off.
	function easeOver() {

		const inside = new Set(), reach = [];
		for ( const part of plain ) for ( const n of part ) { inside.add( n ); reach.push( [ n, 0 ] ); }
		for ( let i = 0; i < reach.length; i ++ ) {

			const [ n, past ] = reach[ i ];
			for ( const [ m, e ] of links[ n ] ) {

				if ( inside.has( m ) || fixed[ m ] || e.way.path ) continue;
				// (A few points out along the street past where it's down, for it to ease off the ground.)
				const down = H[ m ] <= G[ m ] + 0.05 ? past + 1 : 0;
				if ( down > 3 ) continue;
				inside.add( m );
				reach.push( [ m, down ] );

			}

		}

		const list = [ ...inside ].filter( n => links[ n ].every( ( [ m, e ] ) => inside.has( m ) || e.way.path ) ), floor = new Map();
		const from = Float64Array.from( H ), taut = list.filter( n => deckAt[ n ] || H[ n ] > G[ n ] + 0.05 ), apron = list.filter( n => ! deckAt[ n ] && H[ n ] <= G[ n ] + 0.05 );
		for ( const n of list ) floor.set( n, tied[ n ] || ! deckAt[ n ] ? G[ n ] : G[ n ] + Math.min( 0.5, ( away[ n ] < Infinity ? away[ n ] : 10 ) * 0.05 ) );
		const needs = crossings.map( c => [ c, wanted( c ) ] ).filter( ( [ c ] ) => floor.has( c.n0 ) || floor.has( c.n1 ) );
		for ( const [ c, to ] of needs ) for ( const n of [ c.n0, c.n1 ] ) if ( floor.has( n ) ) floor.set( n, Math.max( floor.get( n ), to ) );
		const back = taut.slice().reverse();
		const about = n => {

			let sum = 0, weight = 0;
			for ( const [ m, e ] of links[ n ] ) { if ( e.way.path && ! links[ n ].every( ( [ , o ] ) => o.way.path ) ) continue; const w = 1 / Math.max( 0.5, e.long ); sum += H[ m ] * w; weight += w; }
			return weight ? sum / weight : H[ n ];

		};
		for ( let turn = 0; turn < 9; turn ++ ) {

			for ( const n of apron ) H[ n ] = G[ n ];
			for ( let pass = 0; pass < 160; pass ++ ) {

				let moved = 0;
				for ( const n of pass % 2 ? taut : back ) { const to = Math.max( floor.get( n ), H[ n ] + ( about( n ) - H[ n ] ) * 1.6 ); moved = Math.max( moved, Math.abs( to - H[ n ] ) ); H[ n ] = to; }
				if ( moved < 0.01 ) break;

			}

			for ( let pass = 0; pass < 7; pass ++ ) { const next = list.map( n => H[ n ] + ( about( n ) - H[ n ] ) * 0.5 ); list.forEach( ( n, i ) => { H[ n ] = Math.max( G[ n ], next[ i ] ); } ); }
			let short = false;
			for ( const [ c, to ] of needs ) { const by = to - heightOf( c ); if ( by > 0.08 ) { short = true; for ( const n of [ c.n0, c.n1 ] ) if ( floor.has( n ) ) floor.set( n, floor.get( n ) + by ); } }
			if ( ! short ) break;

		}

		// (Never higher than the steepest way up would have it.)
		for ( const n of list ) H[ n ] = Math.min( H[ n ], from[ n ] + CREST );

	}

	// How wide the water is there, the shortest way over it.
	function across( x, y ) {

		let least = 720;
		for ( let k = 0; k < 8; k ++ ) {

			const ux = Math.cos( k * Math.PI / 8 ) * 12, uy = Math.sin( k * Math.PI / 8 ) * 12;
			let steps = 1;
			for ( const way of [ 1, - 1 ] ) for ( let i = way; steps * 12 < least && ( wet( x + ux * i, y + uy * i ) || open( x + ux * i, y + uy * i ) ); i += way ) steps ++;
			least = Math.min( least, steps * 12 );

		}

		return least;

	}

	// How high the points of a net of joined bridges may stand for the water under it: { most, at: by point }.
	function overWater( part, all ) {

		const at = new Map( part.map( n => [ n, LAND ] ) ), heap = new Heap(), done = new Set();
		for ( const s of part ) {

			if ( done.has( s ) || ! wet( X[ s ], Y[ s ] ) ) continue;
			const pool = [ s ];
			let x0 = X[ s ], x1 = x0, y0 = Y[ s ], y1 = y0;
			done.add( s );
			for ( let i = 0; i < pool.length; i ++ ) for ( const [ m, e ] of links[ pool[ i ] ] ) if ( e.deck && ! done.has( m ) && wet( X[ m ], Y[ m ] ) ) {

				done.add( m );
				pool.push( m );
				x0 = Math.min( x0, X[ m ] ); x1 = Math.max( x1, X[ m ] ); y0 = Math.min( y0, Y[ m ] ); y1 = Math.max( y1, Y[ m ] );

			}

			// (How wide the water is, not how far the road is over it: one along a river's bank crosses nothing.)
			let wide = 0;
			for ( let i = 0; i < pool.length; i += 4 ) wide = Math.max( wide, across( X[ pool[ i ] ], Y[ pool[ i ] ] ) );
			const long = Math.hypot( x1 - x0, y1 - y0 ) + STEP;
			wide = wide < RIVER && long > wide * 3 ? 0 : Math.min( wide, long );
			const to = Math.min( all, LAND + wide * SPAN + Math.max( 0, wide - RIVER ) * SEAS );
			for ( const n of pool ) { at.set( n, Math.max( at.get( n ), to ) ); heap.push( - to, n ); }

		}

		for ( let next; ( next = heap.pop() ); ) {

			const h = - next[ 0 ], n = next[ 1 ];
			if ( h < at.get( n ) ) continue;
			for ( const [ m, e ] of links[ n ] ) if ( e.deck && h - e.long * DOWN > at.get( m ) ) { at.set( m, h - e.long * DOWN ); heap.push( - at.get( m ), m ); }

		}

		return { most: Math.max( ...at.values() ), at };

	}

	// How far apart two points of the net are along it, up to `most` m; what was passed is in `reached`.
	function apart( from, to, most ) {

		reached = new Map( [ [ from, 0 ] ] );
		const heap = new Heap();
		heap.push( 0, from );
		for ( let top; ( top = heap.pop() ); ) {

			const [ d, n ] = top;
			if ( n === to ) return d;
			if ( d > reached.get( n ) ) continue;
			for ( const [ m, e ] of links[ n ] ) if ( d + e.long < Math.min( most, reached.get( m ) ?? Infinity ) ) { reached.set( m, d + e.long ); heap.push( d + e.long, m ); }

		}

		return Infinity;

	}

}

let reached = new Map();

// The ways' lines with a point added wherever two of them meet without one: the map's tiles thin a
// street's points, the one where a lane joins it too. A way that ends on another meets it there, and
// so do two streets on the ground that cross.
function junctions( ways, close ) {

	const S = 24, cells = new Map(), added = new Map();
	ways.forEach( ( w, id ) => {

		if ( close[ id ] ) for ( let i = 1; i < w.line.length; i ++ ) {

			const [ x0, y0 ] = w.line[ i - 1 ], [ x1, y1 ] = w.line[ i ];
			for ( let x = Math.floor( Math.min( x0, x1 ) / S ); x <= Math.floor( Math.max( x0, x1 ) / S ); x ++ ) for ( let y = Math.floor( Math.min( y0, y1 ) / S ); y <= Math.floor( Math.max( y0, y1 ) / S ); y ++ ) {

				const key = x * 65536 + y;
				if ( ! cells.has( key ) ) cells.set( key, [] );
				cells.get( key ).push( [ id, i ] );

			}

		}

	} );
	const add = ( id, i, t, x, y ) => { if ( ! added.has( id ) ) added.set( id, [] ); added.get( id ).push( [ i + t, x, y ] ); };
	const along = ( [ ax, ay ], [ bx, by ], x, y ) => { const ex = bx - ax, ey = by - ay; return ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ); };
	ways.forEach( ( w, id ) => {

		if ( close[ id ] ) for ( const [ x, y ] of [ w.line[ 0 ], w.line[ w.line.length - 1 ] ] ) for ( const [ other, i ] of cells.get( Math.floor( x / S ) * 65536 + Math.floor( y / S ) ) ?? [] ) {

			if ( other === id || w.deck !== ways[ other ].deck || w.level !== ways[ other ].level ) continue;
			const a = ways[ other ].line[ i - 1 ], b = ways[ other ].line[ i ], t = along( a, b, x, y );
			if ( t > 0 && t < 1 && Math.hypot( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t - x, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t - y ) < 0.35 ) add( other, i, t, x, y );

		}

	} );
	for ( const list of cells.values() ) for ( let m = 0; m < list.length; m ++ ) for ( let n = 0; n < m; n ++ ) {

		const [ p, i ] = list[ m ], [ q, j ] = list[ n ], v = ways[ p ], w = ways[ q ];
		if ( p === q || v.deck || w.deck || v.level !== w.level ) continue;
		const a = v.line[ i - 1 ], b = v.line[ i ], c = w.line[ j - 1 ], d = w.line[ j ];
		const ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], vx = d[ 0 ] - c[ 0 ], vy = d[ 1 ] - c[ 1 ], det = ux * vy - uy * vx;
		if ( Math.abs( det ) < 1e-6 ) continue;
		const t = ( ( c[ 0 ] - a[ 0 ] ) * vy - ( c[ 1 ] - a[ 1 ] ) * vx ) / det, s = ( ( c[ 0 ] - a[ 0 ] ) * uy - ( c[ 1 ] - a[ 1 ] ) * ux ) / det;
		if ( t <= 0 || t >= 1 || s <= 0 || s >= 1 ) continue;
		const x = a[ 0 ] + ux * t, y = a[ 1 ] + uy * t;
		add( p, i, t, x, y );
		add( q, j, s, x, y );

	}

	return ways.map( ( { line }, id ) => {

		if ( ! added.has( id ) ) return line;
		return [ ...line.map( ( [ x, y ], i ) => [ i + 1, x, y ] ), ...added.get( id ) ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).map( ( [ , x, y ] ) => [ x, y ] );

	} );

}

// The level a bridge runs at between the places it stands on the ground: straight from one to the
// next, and shared out where three or more meet.
function between( part, tied, links, G ) {

	const level = {}, forks = [];
	for ( const n of part ) {

		const decks = links[ n ].filter( ( [ , e ] ) => e.deck );
		if ( tied[ n ] ) level[ n ] = G[ n ]; else if ( decks.length !== 2 ) forks.push( n );

	}

	const ends = part.filter( n => tied[ n ] ), mean = ends.length ? ends.reduce( ( a, n ) => a + G[ n ], 0 ) / ends.length : 0;
	for ( const n of forks ) level[ n ] = mean;
	// The runs between them: [ from, to, [ nodes between ], their distances, length ].
	const runs = [], from = n => runs.filter( r => r.a === n || r.b === n );
	const done = new Set();
	for ( const n of [ ...ends, ...forks ] ) for ( const [ first, e0 ] of links[ n ] ) {

		if ( ! e0.deck ) continue;
		const nodes = [], along = [];
		let last = n, here = first, d = e0.long;
		while ( level[ here ] === undefined && nodes.length < 1e5 ) {

			nodes.push( here ); along.push( d );
			const next = links[ here ].find( ( [ m, e ] ) => e.deck && m !== last );
			if ( ! next ) break;
			last = here; here = next[ 0 ]; d += next[ 1 ].long;

		}

		const key = [ n, here ].sort().join() + ':' + Math.round( d );
		if ( done.has( key ) ) continue;
		done.add( key );
		runs.push( { a: n, b: here, nodes, along, long: d } );

	}

	const near = forks.map( n => from( n ) );
	for ( let pass = 0; pass < 200; pass ++ ) {

		let moved = 0;
		forks.forEach( ( n, i ) => {

			let sum = 0, weight = 0;
			for ( const r of near[ i ] ) { const o = r.a === n ? r.b : r.a; if ( o === n || level[ o ] === undefined ) continue; sum += level[ o ] / r.long; weight += 1 / r.long; }
			if ( ! weight ) return;
			moved = Math.max( moved, Math.abs( sum / weight - level[ n ] ) );
			level[ n ] = sum / weight;

		} );
		if ( moved < 0.01 ) break;

	}

	for ( const { a, b, nodes, along, long } of runs ) nodes.forEach( ( n, i ) => { level[ n ] = level[ a ] + ( ( level[ b ] ?? level[ a ] ) - level[ a ] ) * along[ i ] / long; } );
	for ( const n of part ) level[ n ] ??= mean;
	return level;

}

// A line with a point at least every `step` m.
export function dense( line, step ) {

	const out = [ line[ 0 ] ];
	for ( let i = 1; i < line.length; i ++ ) {

		const [ x0, y0 ] = line[ i - 1 ], [ x1, y1 ] = line[ i ], n = Math.ceil( Math.hypot( x1 - x0, y1 - y0 ) / step );
		for ( let k = 1; k < n; k ++ ) out.push( [ x0 + ( x1 - x0 ) * k / n, y0 + ( y1 - y0 ) * k / n ] );
		if ( n ) out.push( line[ i ] );

	}

	return out;

}

// The smallest first.
class Heap {

	constructor() { this.list = []; }

	push( key, value ) {

		const { list } = this;
		let i = list.length;
		list.push( [ key, value ] );
		while ( i ) { const up = ( i - 1 ) >> 1; if ( list[ up ][ 0 ] <= key ) break; list[ i ] = list[ up ]; i = up; }
		list[ i ] = [ key, value ];

	}

	pop() {

		const { list } = this;
		if ( ! list.length ) return null;
		const top = list[ 0 ], last = list.pop();
		if ( ! list.length ) return top;
		let i = 0;
		for ( ;; ) {

			let k = i * 2 + 1;
			if ( k >= list.length ) break;
			if ( k + 1 < list.length && list[ k + 1 ][ 0 ] < list[ k ][ 0 ] ) k ++;
			if ( list[ k ][ 0 ] >= last[ 0 ] ) break;
			list[ i ] = list[ k ]; i = k;

		}

		list[ i ] = last;
		return top;

	}

}
