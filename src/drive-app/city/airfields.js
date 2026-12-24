// The airports of a place, from the open map: its runways whole (the map has them in pieces, cut at its tiles' edges), its
// taxiways, aprons and helipads, the ground under them made level, and where planes stand at the gates. place.js reads
// them into the city's record ( city.airport ); airfield-shapes.js lays the pavement and its paint, airport.js puts out the
// planes, lights and signs, and airfield-flight.js is the taking off and landing. Everything's in metres east and north of the
// square's middle, and worked out so that two squares side by side, each built by itself, come to the same runway and the
// same ground. Plain JS, tested in node (scripts/test-city-airports.mjs).
//
// city.airport: { name, runways: [ { a, b, width, names, shift, kind } ], strips: [ [ line dm, width, kind ] ],
//   aprons: [ [ ring dm, kind ] ], pads: [ [ e, n, r ] ], planes: [ [ e, n, heading, type, seed, bridge? ] ], tower: [ e, n, high ] | null }
// a and b are the runway's ends, names[ 0 ] the number painted at a (for taking off from a toward b), shift[ 0 ] how far in from a
// it may be landed on. kind: PAVED.

export const PAVED = { asphalt: 0, concrete: 1, grass: 2, dirt: 3 };
const TAU = Math.PI * 2;
// How far from a runway's edge, a taxiway's and an apron's the grass is kept short and clear of trees (m).
const CLEAR = { runway: 150, strip: 75, apron: 12 };
// How far out past each end of a runway nothing tall grows, and how wide (m each side of its middle).
const APPROACH = [ 420, 75 ];
// The ground's levelling: heights are read this far apart, the middle one taken of those within REACH of each spot, and it's
// eased back to the lie of the land over EASE (m).
const STEP = 60, REACH = 4, EASE = 60;
export const LEVEL_MARGIN = STEP * ( REACH + 4 );

const surfaceOf = ( p, fallback = PAVED.asphalt ) => {

	const s = String( p.surface ?? tagsOf( p ).surface ?? '' );
	return /grass|turf/.test( s ) ? PAVED.grass : /dirt|gravel|ground|earth|sand|unpaved|compacted|clay|coral|soil|snow|ice/.test( s ) ? PAVED.dirt : /concrete|paving/.test( s ) ? PAVED.concrete : /asphalt|paved|tarmac|bitum/.test( s ) ? PAVED.asphalt : fallback;

};
const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
const metres = v => { const m = /^\s*([\d.]+)\s*(ft|feet|')?/.exec( String( v ?? '' ) ); return m ? Number( m[ 1 ] ) * ( m[ 2 ] ? 0.3048 : 1 ) : NaN; };
const between = ( [ ax, ay ], [ bx, by ] ) => Math.hypot( bx - ax, by - ay );
export const headingOf = ( a, b ) => ( Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) * 180 / Math.PI + 360 ) % 360;
const turnOf = ( a, b ) => Math.abs( ( a - b + 540 ) % 360 - 180 );
export const seedOf = ( e, n ) => { const v = Math.sin( Math.round( e ) * 12.9898 + Math.round( n ) * 78.233 ) * 43758.5453; return v - Math.floor( v ); };

// Whether the map's features have an airport among them worth laying out.
export const hasAirfield = features => ( features ?? [] ).some( ( [ , , p ] ) => p.subtype === 'airport' && /^(runway|taxiway|taxilane|apron|helipad)$/.test( p.class ) );

/**
 * The runways, whole. pieces: [ { line, p } ] of class runway, as the map's tiles cut them.
 * Pieces that lie in one line, end to end, are one runway.
 */
export function joinRunways( pieces ) {

	const made = [];
	for ( const { line, p } of pieces ) {

		const a = line[ 0 ], b = line[ line.length - 1 ], long = between( a, b );
		if ( long < 1 ) continue;
		const tags = tagsOf( p );
		// (Off a seaplane's stretch of water nothing's paved.)
		if ( /water/.test( String( p.surface ?? tags.surface ?? '' ) ) ) continue;
		made.push( { ends: [ a, b ], long, ref: String( tags.ref ?? p[ '@name' ] ?? '' ), width: metres( tags.width ), kind: surfaceOf( p, null ), pieces: [ { a, b, displaced: tags.runway === 'displaced_threshold', closed: /blast|stopway|closed/.test( tags.runway ?? '' ) } ] } );

	}

	made.sort( ( p, q ) => q.long - p.long );
	const runways = [];
	for ( let left = made; left.length; ) {

		const one = left.shift();
		for ( let more = true; more; ) {

			more = false;
			left = left.filter( other => {

				const [ a, b ] = one.ends, l = between( a, b ), ux = ( b[ 0 ] - a[ 0 ] ) / l, uy = ( b[ 1 ] - a[ 1 ] ) / l;
				const at = other.ends.map( ( [ x, y ] ) => [ ( x - a[ 0 ] ) * ux + ( y - a[ 1 ] ) * uy, ( y - a[ 1 ] ) * ux - ( x - a[ 0 ] ) * uy ] );
				// (A short piece at the end can lie a touch askew.)
				if ( at.some( ( [ , off ] ) => Math.abs( off ) > 9 ) || Math.min( at[ 0 ][ 0 ], at[ 1 ][ 0 ] ) > l + 25 || Math.max( at[ 0 ][ 0 ], at[ 1 ][ 0 ] ) < - 25 ) return true;
				const spots = [ ...one.ends, ...other.ends ].map( q => [ ( q[ 0 ] - a[ 0 ] ) * ux + ( q[ 1 ] - a[ 1 ] ) * uy, q ] ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
				one.ends = [ spots[ 0 ][ 1 ], spots[ 3 ][ 1 ] ];
				one.pieces.push( ...other.pieces );
				one.ref ||= other.ref;
				if ( ! ( one.width > 0 ) ) one.width = other.width;
				one.kind ??= other.kind;
				more = true;
				return false;

			} );

		}

		runways.push( one );

	}

	return runways.map( ( { ends, ref, width, kind, pieces } ) => {

		// (Always from its south or west end, so that every square has it the same way round.)
		let [ a, b ] = ends;
		if ( headingOf( a, b ) >= 180 ) [ a, b ] = [ b, a ];
		const long = between( a, b ), ux = ( b[ 0 ] - a[ 0 ] ) / long, uy = ( b[ 1 ] - a[ 1 ] ) / long, along = q => ( q[ 0 ] - a[ 0 ] ) * ux + ( q[ 1 ] - a[ 1 ] ) * uy;
		const shift = [ 0, 0 ];
		for ( const piece of pieces ) if ( piece.displaced || piece.closed ) {

			const [ d0, d1 ] = [ along( piece.a ), along( piece.b ) ].sort( ( p, q ) => p - q );
			if ( d1 - d0 > long * 0.4 ) continue;
			if ( d0 < 30 ) shift[ 0 ] = Math.max( shift[ 0 ], d1 ); else if ( d1 > long - 30 ) shift[ 1 ] = Math.max( shift[ 1 ], long - d0 );

		}

		return { a, b, long, width: width > 5 && width < 100 ? width : long > 2300 ? 45 : long > 1200 ? 30 : kind === PAVED.grass ? 24 : 20, names: namesOf( ref, headingOf( a, b ) ), shift: shift.map( Math.round ), kind: kind ?? PAVED.asphalt };

	} ).filter( r => r.long > 120 );

}

// The numbers at a runway's ends, from what the map calls it ("08L/26R") or else from the way it lies.
export function namesOf( ref, heading ) {

	const said = [ ...String( ref ).toUpperCase().matchAll( /(?<!\d)(\d{1,2})\s*([LCR])?(?![\dA-Z])/g ) ].map( m => [ Number( m[ 1 ] ), m[ 2 ] ?? '' ] ).filter( ( [ n ] ) => n >= 1 && n <= 36 );
	const other = { L: 'R', R: 'L', C: 'C', '': '' }, back = n => ( n + 17 ) % 36 + 1, name = ( [ n, side ] ) => String( n ).padStart( 2, '0' ) + side;
	let first = said.find( ( [ n ] ) => turnOf( n * 10, heading ) < 90 ), second = said.find( s => s !== first && turnOf( s[ 0 ] * 10, heading + 180 ) < 90 );
	if ( ! first && second ) first = [ back( second[ 0 ] ), other[ second[ 1 ] ] ];
	first ??= [ Math.round( heading / 10 ) || 36, '' ];
	second ??= [ back( first[ 0 ] ), other[ first[ 1 ] ] ];
	return [ name( first ), name( second ) ];

}

// Which map tiles more ( [ x, y ] ) are wanted to have the runways whole: where one runs out at the edge of a tile read
// already ( have: Set of 'x,y'; tileAt( e, n ) => [ x, y ] ).
export function tilesPast( runways, have, tileAt ) {

	const more = new Map();
	for ( const { a, b, long } of runways ) for ( const [ from, to ] of [ [ b, a ], [ a, b ] ] ) {

		const reach = ( long + 12 ) / long, tile = tileAt( from[ 0 ] + ( to[ 0 ] - from[ 0 ] ) * reach, from[ 1 ] + ( to[ 1 ] - from[ 1 ] ) * reach ), key = tile.join();
		if ( ! have.has( key ) ) more.set( key, tile );

	}

	return [ ...more.values() ];

}

/**
 * What the map has of airports, as a city's record.
 * @param features [ [ 1 point | 2 line | 3 ring, shape, properties ] ], the map's `infrastructure`
 * @param half the square's half side (m)
 */
export function readAirfield( features, half ) {

	const own = features.filter( ( [ , , p ] ) => p.subtype === 'airport' ), dm = line => line.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
	const reaches = ( line, by ) => { let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity; for ( const [ x, y ] of line ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); } return x0 < half + by && x1 > - half - by && y0 < half + by && y1 > - half - by; };
	const runways = joinRunways( own.filter( ( [ type, , p ] ) => type === 2 && p.class === 'runway' ).map( ( [ , line, p ] ) => ( { line, p } ) ) ).filter( r => reaches( [ r.a, r.b ], 150 ) );
	const longest = runways.reduce( ( most, r ) => Math.max( most, r.long ), 0 );
	const strips = own.filter( ( [ type, line, p ] ) => type === 2 && ( p.class === 'taxiway' || p.class === 'taxilane' ) && ! /water/.test( p.surface ?? '' ) && reaches( line, 100 ) ).map( ( [ , line, p ] ) => {

		const width = metres( tagsOf( p ).width );
		return [ dm( line ), width >= 4 && width < 70 ? width : longest > 2300 ? 23 : longest > 1400 ? 15 : 9, surfaceOf( p ) ];

	} );
	const aprons = own.filter( ( [ type, ring, p ] ) => type === 3 && p.class === 'apron' && reaches( ring, 100 ) ).map( ( [ , ring, p ] ) => [ dm( ring ), surfaceOf( p, PAVED.concrete ) ] );
	const pads = own.filter( ( [ type, , p ] ) => p.class === 'helipad' && ( type === 1 || type === 3 ) ).map( ( [ type, shape ] ) => {

		if ( type === 1 ) return [ ...shape, 9 ];
		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( const [ x, y ] of shape ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		return [ ( x0 + x1 ) / 2, ( y0 + y1 ) / 2, Math.max( 5, Math.min( 14, Math.min( x1 - x0, y1 - y0 ) / 2 ) ) ];

	} ).filter( ( [ x, y ], i, all ) => Math.abs( x ) < half && Math.abs( y ) < half && all.findIndex( q => between( q, [ x, y ] ) < 12 ) === i );
	const grounds = own.filter( ( [ type, , p ] ) => type === 3 && /airport|airfield|aerodrome/.test( p.class ) );
	const named = grounds.find( ( [ , , p ] ) => p[ '@name' ] ) ?? own.find( ( [ , , p ] ) => /airport|airfield/.test( p.class ) && p[ '@name' ] );
	if ( ! runways.length && ! strips.length && ! aprons.length && ! pads.length ) return null;
	return {
		record: { name: named?.[ 2 ][ '@name' ] ?? '', runways: runways.map( ( { long, ...r } ) => ( { ...r, a: r.a.map( v => + v.toFixed( 2 ) ), b: r.b.map( v => + v.toFixed( 2 ) ) } ) ), strips, aprons, pads: pads.map( p => p.map( v => + v.toFixed( 1 ) ) ), planes: [], tower: null },
		gates: own.filter( ( [ type, at, p ] ) => type === 1 && p.class === 'airport_gate' && Math.abs( at[ 0 ] ) < half + 80 && Math.abs( at[ 1 ] ) < half + 80 ).map( ( [ , at ] ) => at ),
		grounds: grounds.map( ( [ , ring ] ) => ring ),
	};

}

// --- what's where ----------------------------------------------------------------------------
const pointsOf = ring => Array.from( { length: ring.length / 2 }, ( _, i ) => [ ring[ 2 * i ] / 10, ring[ 2 * i + 1 ] / 10 ] );
const inside = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit;
	return hit;

};
const offLine = ( x, y, ax, ay, bx, by ) => { const ex = bx - ax, ey = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ); return Math.hypot( ax + ex * t - x, ay + ey * t - y ); };

/**
 * How far a spot is outside an airport's pavement: ( e, n ) => { runway, strip, apron } (m; below 0 on it, at most FAR away).
 * Made once a record.
 */
const FAR = 150, CELL = 80, tests = new WeakMap();
export function airfieldTest( airport ) {

	if ( ! airport ) return null;
	if ( tests.has( airport ) ) return tests.get( airport );
	const grid = new Map(), put = ( item, x0, y0, x1, y1 ) => {

		for ( let x = Math.floor( ( x0 - FAR ) / CELL ); x <= Math.floor( ( x1 + FAR ) / CELL ); x ++ ) for ( let y = Math.floor( ( y0 - FAR ) / CELL ); y <= Math.floor( ( y1 + FAR ) / CELL ); y ++ ) {

			const key = x * 65536 + y;
			if ( grid.has( key ) ) grid.get( key ).push( item ); else grid.set( key, [ item ] );

		}

	};
	const lay = ( kind, a, b, w ) => {

		// (A long one a stretch at a time, or its box would be the whole airport.)
		const parts = Math.max( 1, Math.ceil( between( a, b ) / 200 ) ), at = k => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / parts, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / parts ];
		for ( let k = 0; k < parts; k ++ ) { const p = at( k ), q = at( k + 1 ); put( { kind, p, q, w }, Math.min( p[ 0 ], q[ 0 ] ) - w, Math.min( p[ 1 ], q[ 1 ] ) - w, Math.max( p[ 0 ], q[ 0 ] ) + w, Math.max( p[ 1 ], q[ 1 ] ) + w ); }

	};
	for ( const r of airport.runways ) lay( 'runway', r.a, r.b, r.width / 2 );
	for ( const { a, b } of airport.runways ) for ( const [ from, to ] of [ [ b, a ], [ a, b ] ] ) { const k = APPROACH[ 0 ] / between( a, b ); lay( 'approach', to, [ to[ 0 ] + ( to[ 0 ] - from[ 0 ] ) * k, to[ 1 ] + ( to[ 1 ] - from[ 1 ] ) * k ], APPROACH[ 1 ] ); }
	for ( const [ line, width ] of airport.strips ) { const p = pointsOf( line ); for ( let i = 1; i < p.length; i ++ ) lay( 'strip', p[ i - 1 ], p[ i ], width / 2 ); }
	for ( const [ ring ] of airport.aprons ) { const p = pointsOf( ring ); put( { kind: 'apron', ring: p }, ...p.reduce( ( b, [ x, y ] ) => [ Math.min( b[ 0 ], x ), Math.min( b[ 1 ], y ), Math.max( b[ 2 ], x ), Math.max( b[ 3 ], y ) ], [ Infinity, Infinity, - Infinity, - Infinity ] ) ); }
	const off = ( e, n ) => {

		const out = { runway: FAR, strip: FAR, apron: FAR, approach: FAR };
		for ( const item of grid.get( Math.floor( e / CELL ) * 65536 + Math.floor( n / CELL ) ) ?? [] ) {

			if ( item.p ) { out[ item.kind ] = Math.min( out[ item.kind ], offLine( e, n, ...item.p, ...item.q ) - item.w ); continue; }
			let near = FAR;
			for ( let i = 0, j = item.ring.length - 1; i < item.ring.length; j = i ++ ) near = Math.min( near, offLine( e, n, ...item.ring[ j ], ...item.ring[ i ] ) );
			out.apron = Math.min( out.apron, inside( item.ring, e, n ) ? - near : near );

		}

		return out;

	};
	const test = {
		off,
		// On its pavement, or within `margin` of it.
		on: ( e, n, margin = 0 ) => { const o = off( e, n ); return Math.min( o.runway, o.strip, o.apron ) < margin; },
		// Where nothing grows or stands: by a runway far further than by an apron.
		clear: ( e, n ) => { const o = off( e, n ); return o.runway < CLEAR.runway || o.strip < CLEAR.strip || o.apron < CLEAR.apron || o.approach < 0; },
	};
	tests.set( airport, test );
	return test;

}

// How wide a narrow shape is, near enough (m): its area over its longest reach.
export function slender( ring, area ) {

	let most = 1;
	for ( const p of ring ) for ( const q of ring ) most = Math.max( most, between( p, q ) );
	return area / most;

}

// --- level ground ----------------------------------------------------------------------------
/**
 * The lie of the land at an airport without the elevation's bumps (its hangars' and terminals' roofs, a parked jumbo's back):
 * ( e, n ) => m above the sea. The same whichever square asks: worked out on points `STEP` apart that lie at the same places on the
 * Earth for each.
 * @param heightAt ( e, n ) => m, as the elevation has it
 * @param from where the square's middle is on that grid: [ east, north ] in m from anywhere that's the same for all of them
 */
export function levelGround( heightAt, [ e0, n0 ] ) {

	const raw = new Map(), level = new Map(), key = ( i, j ) => ( i + 4194304 ) * 8388608 + j + 4194304;
	const kept = ( store, i, j, make ) => { const k = key( i, j ); let v = store.get( k ); if ( v === undefined ) store.set( k, v = make() ); return v; };
	const read = ( i, j ) => kept( raw, i, j, () => { const h = heightAt( i * STEP - e0, j * STEP - n0 ); return Number.isFinite( h ) ? h : 0; } );
	const middle = ( i, j ) => kept( level, i, j, () => {

		const list = [];
		for ( let x = - REACH; x <= REACH; x ++ ) for ( let y = - REACH; y <= REACH; y ++ ) if ( x * x + y * y <= REACH * REACH + 1 ) list.push( read( i + x, j + y ) );
		list.sort( ( a, b ) => a - b );
		// (The middle third's average: a middle one alone goes in steps.)
		const from = Math.floor( list.length * 0.3 ), to = Math.ceil( list.length * 0.65 );
		let sum = 0;
		for ( let k = from; k < to; k ++ ) sum += list[ k ];
		return sum / ( to - from );

	} );
	// (Between the points a smooth curve near them, not through them: cubic B-splines.)
	const shares = t => [ ( 1 - t ) ** 3 / 6, ( 3 * t ** 3 - 6 * t * t + 4 ) / 6, ( - 3 * t ** 3 + 3 * t * t + 3 * t + 1 ) / 6, t ** 3 / 6 ];
	return ( e, n ) => {

		const x = ( e + e0 ) / STEP, y = ( n + n0 ) / STEP, i = Math.floor( x ), j = Math.floor( y ), sx = shares( x - i ), sy = shares( y - j );
		let h = 0;
		for ( let a = 0; a < 4; a ++ ) for ( let b = 0; b < 4; b ++ ) h += middle( i + a - 1, j + b - 1 ) * sx[ a ] * sy[ b ];
		return h;

	};

}

// How far the ground at a spot is brought to the airport's level, 0 to 1: all of it on the pavement and beside it.
export function levelShare( test, e, n ) {

	const { runway, strip, apron } = test.off( e, n ), t = Math.max( 0, Math.min( 1, ( Math.min( runway, strip, apron ) - 8 ) / ( EASE - 8 ) ) );
	return 1 - t * t * ( 3 - 2 * t );

}

// --- planes ----------------------------------------------------------------------------------
// The kinds that stand about (plane-art.js's): length and span (m), and how far back from its nose the front door is.
export const PLANES = { heavy: [ 63, 60, 8 ], jet: [ 38, 35, 5 ], regional: [ 32, 25, 4.5 ], small: [ 23, 27, 0 ], light: [ 8.3, 11, 0 ], heli: [ 13, 11, 0 ] };
export const TYPES = Object.keys( PLANES );

/**
 * Where planes stand, nose in at the gates and in rows on small airfields' aprons.
 * @param airport the record; gates: [ [ e, n ] ]; buildings the city's; half the square's half side
 * @returns planes as the record has them; the last number there is where its jet bridge leaves the building
 */
export function parkPlanes( airport, gates, buildings, half ) {

	const test = airfieldTest( airport ), planes = [], cells = new Map(), stands = [];
	// The buildings by where they are.
	const rings = [];
	for ( const [ ring, base ] of buildings ) {

		if ( base > 60 ) continue;
		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( let i = 0; i < ring.length; i += 2 ) { x0 = Math.min( x0, ring[ i ] ); x1 = Math.max( x1, ring[ i ] ); y0 = Math.min( y0, ring[ i + 1 ] ); y1 = Math.max( y1, ring[ i + 1 ] ); }
		const item = { points: null, ring, box: [ x0 / 10, y0 / 10, x1 / 10, y1 / 10 ] };
		// (Only by the pavement do they matter.)
		if ( ! test.on( ( x0 + x1 ) / 20, ( y0 + y1 ) / 20, 69 ) && x1 - x0 < 1000 && y1 - y0 < 1000 ) continue;
		rings.push( item );
		for ( let x = Math.floor( x0 / 500 ); x <= Math.floor( x1 / 500 ); x ++ ) for ( let y = Math.floor( y0 / 500 ); y <= Math.floor( y1 / 500 ); y ++ ) { const k = x * 65536 + y; if ( cells.has( k ) ) cells.get( k ).push( item ); else cells.set( k, [ item ] ); }

	}

	const within = item => item.points ??= pointsOf( item.ring );
	const built = ( e, n ) => ( cells.get( Math.floor( e / 50 ) * 65536 + Math.floor( n / 50 ) ) ?? [] ).some( item => e > item.box[ 0 ] && e < item.box[ 2 ] && n > item.box[ 1 ] && n < item.box[ 3 ] && inside( within( item ), e, n ) );
	const wide = spot => PLANES[ spot[ 3 ] ];
	// Room for one: on the pavement, clear of the runways, the buildings and the others.
	const room = ( e, n, way, type, gate = false ) => {

		const [ long, span ] = PLANES[ type ], ux = Math.sin( way ), uy = Math.cos( way );
		if ( Math.abs( e ) > half || Math.abs( n ) > half ) return false;
		for ( const [ along, side ] of [ [ 0, 0 ], [ 0.5, 0 ], [ - 0.5, 0 ], [ 0, 0.5 ], [ 0, - 0.5 ], [ 0.25, 0.25 ], [ 0.25, - 0.25 ], [ - 0.3, 0.3 ], [ - 0.3, - 0.3 ], [ - 0.5, 0.18 ], [ - 0.5, - 0.18 ] ] ) {

			const x = e + ux * long * along + uy * span * side, y = n + uy * long * along - ux * span * side, off = test.off( x, y );
			if ( off.runway < 12 || built( x, y ) || Math.abs( side ) < 0.3 && Math.min( off.apron, off.strip ) > ( gate ? 16 : 1 ) ) return false;

		}

		return planes.every( other => {

			const d = Math.hypot( other[ 0 ] - e, other[ 1 ] - n ), [ l2, s2 ] = wide( other );
			if ( d > ( Math.hypot( long, span ) + Math.hypot( l2, s2 ) ) / 2 ) return true;
			if ( d < ( Math.min( long, span ) + Math.min( l2, s2 ) ) / 2 ) return false;
			// (Side by side at a pier: as far apart as their wings are wide.)
			const across = Math.abs( ( other[ 0 ] - e ) * uy - ( other[ 1 ] - n ) * ux ), ahead = Math.abs( ( other[ 0 ] - e ) * ux + ( other[ 1 ] - n ) * uy );
			return across > ( span + s2 ) / 2 + 2 || ahead > ( long + l2 ) / 2 + 3;

		} );

	};

	const big = airport.runways.some( r => between( r.a, r.b ) > 1900 );
	const sorted = gates.map( at => [ seedOf( ...at ), at ] ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
	for ( const [ seed, [ e, n ] ] of sorted ) {

		// The building it's a gate of: the nearest wall, and which way is out.
		let best = null;
		for ( const item of rings ) {

			const [ x0, y0, x1, y1 ] = item.box;
			if ( e < x0 - 45 || e > x1 + 45 || n < y0 - 45 || n > y1 + 45 || ( x1 - x0 ) * ( y1 - y0 ) < 500 ) continue;
			const p = within( item );
			for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) {

				const [ ax, ay ] = p[ j ], [ bx, by ] = p[ i ], l = Math.hypot( bx - ax, by - ay ), d = offLine( e, n, ax, ay, bx, by );
				if ( l < 6 || d > 45 || best && d >= best.d ) continue;
				const t = Math.max( 0, Math.min( 1, ( ( e - ax ) * ( bx - ax ) + ( n - ay ) * ( by - ay ) ) / ( l * l ) ) ), x = ax + ( bx - ax ) * t, y = ay + ( by - ay ) * t;
				let ox = - ( by - ay ) / l, oy = ( bx - ax ) / l;
				if ( inside( p, x + ox * 1.5, y + oy * 1.5 ) ) ox = - ox, oy = - oy;
				if ( built( x + ox * 3, y + oy * 3 ) ) continue;
				best = { d, x, y, ox, oy };

			}

		}

		if ( ! best ) continue;
		// (Its stand is paved up to the wall: the map's aprons often stop short of it.)
		stands.push( [ [ [ 24, - 3 ], [ 24, 52 ], [ - 24, 52 ], [ - 24, - 3 ] ].flatMap( ( [ side, out ] ) => [ Math.round( ( best.x + best.ox * out + best.oy * side ) * 10 ), Math.round( ( best.y + best.oy * out - best.ox * side ) * 10 ) ] ), PAVED.concrete ] );
		if ( seed > 0.86 ) continue;
		const way = Math.atan2( - best.ox, - best.oy ), kinds = ! big ? [ 'small', 'light' ] : seed < 0.2 ? [ 'heavy', 'jet', 'regional' ] : seed < 0.66 ? [ 'jet', 'regional' ] : [ 'regional', 'small' ];
		find: for ( const type of kinds ) for ( const gap of [ 7, 14 ] ) for ( const slide of [ 0, 9, - 9, 18, - 18 ] ) {

			const out = gap + PLANES[ type ][ 0 ] / 2, x = best.x + best.ox * out + best.oy * slide, y = best.y + best.oy * out - best.ox * slide;
			if ( ! room( x, y, way, type, true ) ) continue;
			const spot = [ x, y, way, type, seed ];
			// (A bridge to its door, on its left, for the ones that have them.)
			if ( PLANES[ type ][ 2 ] && gap < 14 ) {

				// It leaves the wall straight ahead of where it bends, or, where that wall's set back, at the gate's own.
				const nose = PLANES[ type ][ 0 ] / 2, from = [ x - best.ox * nose + best.oy * 13, y - best.oy * nose - best.ox * 13 ];
				let door = [ best.x, best.y ];
				for ( let t = 0; t < 20; t ++ ) if ( built( from[ 0 ] - best.ox * t, from[ 1 ] - best.oy * t ) ) { door = [ from[ 0 ] - best.ox * t, from[ 1 ] - best.oy * t ]; break; }
				spot.push( door );

			}

			planes.push( spot );
			break find;

		}

	}

	// Aprons with no gates: light planes in rows on a small airfield, the odd bigger one on a big airport's.
	let lights = big ? 20 : 170;
	for ( const [ ring ] of airport.aprons ) {

		const p = pointsOf( ring );
		let area = 0, most = 0, way = 0;
		for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) { area += p[ j ][ 0 ] * p[ i ][ 1 ] - p[ i ][ 0 ] * p[ j ][ 1 ]; const l = between( p[ j ], p[ i ] ); if ( l > most ) most = l, way = Math.atan2( p[ i ][ 0 ] - p[ j ][ 0 ], p[ i ][ 1 ] - p[ j ][ 1 ] ); }
		area = Math.abs( area / 2 );
		if ( area < 700 || gates.some( ( [ x, y ] ) => { let near = Infinity; for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) near = Math.min( near, offLine( x, y, ...p[ j ], ...p[ i ] ) ); return near < 60; } ) ) continue;
		const own = seedOf( p[ 0 ][ 0 ] / 10, area ), type = ! big ? 'light' : area > 45000 ? ( own < 0.5 ? 'heavy' : 'jet' ) : area > 14000 ? 'jet' : area > 5000 ? 'regional' : 'light';
		const [ long, span ] = PLANES[ type ], du = span + ( type === 'light' ? 3 : 9 ), dv = long * 2 + ( type === 'light' ? 9 : 26 ), ux = Math.sin( way ), uy = Math.cos( way );
		let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
		for ( const [ x, y ] of p ) { const u = x * ux + y * uy, v = x * uy - y * ux; u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v ); }
		let put = 0;
		for ( let v = v0 + long * 0.65 + 2, row = 0; v < v1 - long * 0.5 && put < 70; v += dv, row ++ ) for ( let u = u0 + span * 0.65; u < u1 - span / 2 && put < 70; u += du ) for ( const back of [ 0, 1 ] ) {

			const x = ux * u + uy * ( v + back * ( long + 2 ) ), y = uy * u - ux * ( v + back * ( long + 2 ) ), seed = seedOf( x, y );
			if ( seed > ( type === 'light' ? 0.62 : 0.4 ) || ! inside( p, x, y ) || test.off( x, y ).strip < span / 2 + 3 ) continue;
			// (Tails in, back to back.)
			const facing = way + ( back ? Math.PI / 2 : - Math.PI / 2 );
			if ( type === 'light' && lights < 1 || ! room( x, y, facing, type ) ) continue;
			if ( type === 'light' ) lights --;
			planes.push( [ x, y, facing, type, seed ] );
			put ++;

		}

	}

	for ( const [ e, n ] of airport.pads ) { const seed = seedOf( e, n ); if ( seed < 0.55 && ! built( e, n ) && test.off( e, n ).runway > 20 ) planes.push( [ e, n, seed * TAU * 1.8, 'heli', seed ] ); }
	airport.aprons.push( ...stands );
	return planes.map( ( [ e, n, way, type, seed, door ] ) => [ + e.toFixed( 1 ), + n.toFixed( 1 ), + way.toFixed( 3 ), TYPES.indexOf( type ), + seed.toFixed( 3 ), ...door ? door.map( v => + v.toFixed( 1 ) ) : [] ] );

}

// Where to put a ride down at an airport: on the runway, just in from the end nearest a spot, facing down it; null if none of an end is in the square.
export function runwayStart( airport, [ e, n ], half ) {

	let best = null;
	for ( const r of airport.runways ) for ( const [ from, to, shift ] of [ [ r.a, r.b, r.shift[ 0 ] ], [ r.b, r.a, r.shift[ 1 ] ] ] ) {

		const long = between( from, to ), inTo = Math.min( long * 0.2, Math.min( shift, 200 ) + 14 ), x = from[ 0 ] + ( to[ 0 ] - from[ 0 ] ) * inTo / long, y = from[ 1 ] + ( to[ 1 ] - from[ 1 ] ) * inTo / long;
		// (One that ends beyond the square: from where it comes in, if there's a good way of it ahead.)
		let at = [ x, y ], less = 0;
		if ( Math.max( Math.abs( x ), Math.abs( y ) ) > half - 20 ) {

			const ux = ( to[ 0 ] - from[ 0 ] ) / long, uy = ( to[ 1 ] - from[ 1 ] ) / long;
			for ( ; less < long - 700 && Math.max( Math.abs( x + ux * less ), Math.abs( y + uy * less ) ) > half - 40; ) less += 10;
			at = [ x + ux * less, y + uy * less ];
			if ( Math.max( Math.abs( at[ 0 ] ), Math.abs( at[ 1 ] ) ) > half - 40 ) continue;
			less += 1500;

		}

		const d = Math.hypot( at[ 0 ] - e, at[ 1 ] - n ) + less - Math.min( long, 3000 ) * 0.35;
		if ( ! best || d < best.d ) best = { d, at: at.map( v => + v.toFixed( 1 ) ), heading: + headingOf( from, to ).toFixed( 1 ) };

	}

	return best && { at: best.at, heading: best.heading };

}

/**
 * Where a big airport's control tower goes, for the map seldom has one that's marked: near its largest terminal, off the
 * pavement, the roads and the buildings. null at a small airfield.
 * @returns [ east, north, how high (m) ]
 */
export function towerSpot( airport, gates, buildings, roads, half ) {

	if ( gates.length < 8 || ! airport.runways.length ) return null;
	const test = airfieldTest( airport ), near = [];
	const gx = gates.reduce( ( s, g ) => s + g[ 0 ], 0 ) / gates.length, gy = gates.reduce( ( s, g ) => s + g[ 1 ], 0 ) / gates.length;
	const rings = buildings.map( ( [ ring ] ) => pointsOf( ring ) ).filter( p => Math.hypot( p[ 0 ][ 0 ] - gx, p[ 0 ][ 1 ] - gy ) < 1300 );
	for ( const [ line, width ] of roads ) for ( let i = 2; i < line.length; i += 2 ) if ( Math.hypot( line[ i ] / 10 - gx, line[ i + 1 ] / 10 - gy ) < 1300 ) near.push( [ line[ i - 2 ] / 10, line[ i - 1 ] / 10, line[ i ] / 10, line[ i + 1 ] / 10, width / 20 ] );
	let best = null;
	for ( let r = 60; r < 900 && ! best; r += 30 ) for ( let k = 0; k < 24; k ++ ) {

		const x = gx + Math.sin( k / 24 * TAU ) * r, y = gy + Math.cos( k / 24 * TAU ) * r;
		if ( Math.abs( x ) > half - 30 || Math.abs( y ) > half - 30 ) continue;
		const off = test.off( x, y );
		if ( off.runway < 69 || off.strip < 28 || off.apron < 14 ) continue;
		if ( rings.some( p => { if ( inside( p, x, y ) ) return true; for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) if ( offLine( x, y, ...p[ j ], ...p[ i ] ) < 14 ) return true; return false; } ) ) continue;
		if ( near.some( ( [ ax, ay, bx, by, w ] ) => offLine( x, y, ax, ay, bx, by ) < w + 13 ) ) continue;
		best = [ + x.toFixed( 1 ), + y.toFixed( 1 ), gates.length > 40 ? 52 : 34 ];
		break;

	}

	return best;

}
