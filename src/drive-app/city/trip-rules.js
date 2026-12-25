// City Drive's trips, from one place to another by road, anywhere on Earth: which map tiles to ask for,
// the roads in them as a graph, the quickest way through it, and the turns along a way. Plain rules here,
// no page and no fetching, so the tests run them in node: trips.js asks, shows and guides.
//
// The roads are OpenStreetMap's, from the same OpenFreeMap tiles the big map is drawn from (free, no key).
// A short trip is worked out on every street; a long one on every street near its two ends and the bigger
// roads between, and again on every street as the car gets further along.
import { createHeap } from './sight-rules.js';

const EARTH = 40075016.686;
// A tile's own units to a side.
const EXTENT = 4096;
// How fast each kind of road is taken (km/h), which is what makes one way quicker than another.
const SPEEDS = { motorway: 100, trunk: 80, primary: 55, secondary: 48, tertiary: 42, minor: 32, service: 14 };
const TOP = 100 / 3.6;
// Up a street the wrong way counts as this many times as long: taken only where there's nothing else.
export const WRONG_WAY = 6;
// Every street as far as this (m), and round each end of a longer trip.
const ALL_STREETS = 15000, ROUND_ENDS = 5000;
// The bigger roads between, by how long the trip is (m), and the zoom that has them.
const BETWEEN = [ [ 120000, 10 ], [ 700000, 8 ], [ Infinity, 6 ] ];
// Further than this in a straight line (m) isn't worked out by road: it's a point to fly or sail to.
export const FURTHEST = 50000;
const FINE = 12;

export function metresApart( a, b ) {

	const r = Math.PI / 180, s = Math.sin( ( b.lat - a.lat ) * r / 2 ) ** 2 + Math.cos( a.lat * r ) * Math.cos( b.lat * r ) * Math.sin( ( b.lon - a.lon ) * r / 2 ) ** 2;
	return 2 * 6371008.8 * Math.asin( Math.min( 1, Math.sqrt( s ) ) );

}

// The world as a square, 0 to 1 each way (Web Mercator).
const flat = ( { lat, lon } ) => ( { x: ( lon + 180 ) / 360, y: ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 } );
const round = ( x, y ) => ( { lat: Math.atan( Math.sinh( Math.PI * ( 1 - 2 * y ) ) ) * 180 / Math.PI, lon: x * 360 - 180 } );
// Metres to one of it, at a height on it.
const metresAt = y => EARTH / Math.cosh( Math.PI * ( 1 - 2 * y ) );

const offLine = ( px, py, ax, ay, bx, by ) => {

	const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.min( 1, Math.max( 0, ( ( px - ax ) * dx + ( py - ay ) * dy ) / l ) ) : 0;
	return { t, d: Math.hypot( px - ax - dx * t, py - ay - dy * t ) };

};

// The tiles a trip's worked out on: [ { z, x, y } ]. `wide` (1, 2...): the wider search, where the first
// found no way through.
export function tilesFor( from, to, wide = 1 ) {

	const a = flat( from ), b = flat( to ), far = metresApart( from, to ), scale = metresAt( ( a.y + b.y ) / 2 ), found = new Map();
	const along = ( z, p, q, reach ) => {

		const n = 2 ** z, by = reach / scale;
		for ( let x = Math.floor( ( Math.min( p.x, q.x ) - by ) * n ); x <= Math.floor( ( Math.max( p.x, q.x ) + by ) * n ); x ++ ) for ( let y = Math.max( 0, Math.floor( ( Math.min( p.y, q.y ) - by ) * n ) ); y <= Math.min( n - 1, Math.floor( ( Math.max( p.y, q.y ) + by ) * n ) ); y ++ ) {

			// (Near enough to the straight line there: a tile's half across, and the reach.)
			if ( offLine( ( x + 0.5 ) / n, ( y + 0.5 ) / n, p.x, p.y, q.x, q.y ).d > by + 0.71 / n ) continue;
			const tile = { z, x: ( x % n + n ) % n, y };
			found.set( `${ z }/${ tile.x }/${ y }`, tile );

		}

	};

	if ( far <= ALL_STREETS ) along( FINE, a, b, Math.max( 1500, far * 0.15 ) * wide );
	else {

		along( FINE, a, a, ROUND_ENDS * wide );
		along( FINE, b, b, ROUND_ENDS * wide );
		along( BETWEEN.find( ( [ most ] ) => far <= most )[ 1 ], a, b, Math.max( 8000, far * 0.15 ) * wide );

	}

	return [ ...found.values() ];

}

// A tile's roads: [ { p: [ x, y, ... ] in the tile's units, kind, ramp, way (1 one way, -1 the other way
// round, 0 both), over: on a bridge or in a tunnel } ]. layer: a vector tile's `transportation`.
export function roadsIn( layer ) {

	const roads = [];
	for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

		const feature = layer.feature( i ), { class: kind, subclass, ramp, oneway, brunnel, service, access } = feature.properties;
		if ( feature.type !== 2 || ! SPEEDS[ kind ] || access === 'no' || service === 'parking_aisle' || subclass === 'pedestrian' ) continue;
		const k = EXTENT / layer.extent;
		for ( const line of feature.loadGeometry() ) if ( line.length > 1 ) roads.push( { p: line.flatMap( ( { x, y } ) => [ x * k, y * k ] ), kind, ramp: !! ramp, way: Number( oneway ) || 0, over: brunnel === 'bridge' || brunnel === 'tunnel' } );

	}

	return roads;

}

// A line cut to its own tile (each tile's run on a little into the next).
function* within( p ) {

	let piece = null;
	for ( let i = 0; i + 3 < p.length; i += 2 ) {

		const ax = p[ i ], ay = p[ i + 1 ], dx = p[ i + 2 ] - ax, dy = p[ i + 3 ] - ay;
		let t0 = 0, t1 = 1;
		for ( const [ d, q ] of [ [ - dx, ax ], [ dx, EXTENT - ax ], [ - dy, ay ], [ dy, EXTENT - ay ] ] ) {

			if ( d === 0 ) { if ( q < 0 ) t1 = - 1; } else if ( d < 0 ) t0 = Math.max( t0, q / d ); else t1 = Math.min( t1, q / d );

		}

		if ( t0 >= t1 ) { if ( piece ) yield piece; piece = null; continue; }
		if ( piece && t0 > 0 ) { yield piece; piece = null; }
		piece ??= [ ax + dx * t0, ay + dy * t0 ];
		piece.push( ax + dx * t1, ay + dy * t1 );
		if ( t1 < 1 ) { yield piece; piece = null; }

	}

	if ( piece ) yield piece;

}

// The tiles' roads as one graph: tiles is [ { z, x, y, roads: roadsIn()'s } ]. Answers route( from, to ).
export function createRoads( tiles ) {

	const at = [], links = [];
	const add = ( x, y ) => { links.push( [] ); return at.push( { x, y } ) - 1; };
	const metres = ( a, b ) => Math.hypot( at[ a ].x - at[ b ].x, at[ a ].y - at[ b ].y ) * metresAt( ( at[ a ].y + at[ b ].y ) / 2 );
	const levels = [ ...new Set( tiles.map( tile => tile.z ) ) ].sort( ( a, b ) => b - a ).map( z => {

		const unit = 1 / 2 ** z / EXTENT, nodes = new Map(), segs = [], ends = [], cells = new Map(), side = unit * 96;
		const node = ( x, y ) => {

			const key = Math.round( x / unit ) * 2 ** 27 + Math.round( y / unit );
			let i = nodes.get( key );
			if ( i === undefined ) nodes.set( key, i = add( x, y ) );
			return i;

		};
		// (Each piece of road is in every cell its box touches.)
		const cellsOf = function* ( x0, y0, x1, y1 ) {

			for ( let i = Math.floor( Math.min( x0, x1 ) / side ); i <= Math.floor( Math.max( x0, x1 ) / side ); i ++ ) for ( let j = Math.floor( Math.min( y0, y1 ) / side ); j <= Math.floor( Math.max( y0, y1 ) / side ); j ++ ) yield i * 2 ** 26 + j;

		};
		let line = 0;
		for ( const tile of tiles ) if ( tile.z === z ) for ( const { p, kind, ramp, way, over } of tile.roads ) for ( const piece of within( p ) ) {

			line ++;
			let last = - 1;
			for ( let i = 0; i < piece.length; i += 2 ) {

				const here = node( ( tile.x + piece[ i ] / EXTENT ) / 2 ** z, ( tile.y + piece[ i + 1 ] / EXTENT ) / 2 ** z );
				if ( i === 0 || i === piece.length - 2 ) ends.push( [ here, line ] );
				if ( last >= 0 && last !== here ) segs.push( { a: last, b: here, kind, ramp, way, over, line, cuts: null } );
				last = here;

			}

		}

		segs.forEach( ( seg, i ) => {

			for ( const cell of cellsOf( at[ seg.a ].x, at[ seg.a ].y, at[ seg.b ].x, at[ seg.b ].y ) ) { const list = cells.get( cell ); if ( list ) list.push( i ); else cells.set( cell, [ i ] ); }

		} );
		const cut = ( seg, t, k ) => { if ( k !== seg.a && k !== seg.b ) ( seg.cuts ??= [] ).push( [ t, k ] ); };
		// The pieces of road within `by` of a spot, nearest first: [ { seg, t, d } ].
		const near = ( x, y, by, fits = () => true ) => {

			const seen = new Set(), list = [];
			for ( const cell of cellsOf( x - by, y - by, x + by, y + by ) ) for ( const i of cells.get( cell ) ?? [] ) {

				if ( seen.has( i ) ) continue;
				seen.add( i );
				const seg = segs[ i ];
				if ( ! fits( seg ) ) continue;
				const { t, d } = offLine( x, y, at[ seg.a ].x, at[ seg.a ].y, at[ seg.b ].x, at[ seg.b ].y );
				if ( d <= by ) list.push( { seg, t, d } );

			}

			return list.sort( ( a, b ) => a.d - b.d );

		};

		// Two streets that cross, where neither goes over or under the other, meet there. (Far out, the map leaves
		// out which go over and the slip roads too: a motorway's got onto there, for a minute's time.)
		const crossed = ( one, two, cell ) => {

			if ( one.line === two.line || one.over || two.over || one.a === two.a || one.a === two.b || one.b === two.a || one.b === two.b ) return;
			const motorway = ( one.kind === 'motorway' && ! one.ramp ) !== ( two.kind === 'motorway' && ! two.ramp );
			if ( motorway && z >= 10 ) return;
			const A = at[ one.a ], B = at[ one.b ], C = at[ two.a ], D = at[ two.b ];
			const rx = B.x - A.x, ry = B.y - A.y, sx = D.x - C.x, sy = D.y - C.y, k = rx * sy - ry * sx;
			if ( ! k ) return;
			const t = ( ( C.x - A.x ) * sy - ( C.y - A.y ) * sx ) / k, u = ( ( C.x - A.x ) * ry - ( C.y - A.y ) * rx ) / k;
			if ( t < 0 || t > 1 || u < 0 || u > 1 ) return;
			const x = A.x + rx * t, y = A.y + ry * t;
			// (Both in several cells together: counted in the one it's in.)
			if ( Math.floor( x / side ) * 2 ** 26 + Math.floor( y / side ) !== cell ) return;
			const here = add( x, y );
			cut( one, t, here );
			if ( ! motorway ) return cut( two, u, here );
			const there = add( x, y );
			cut( two, u, there );
			links[ here ].push( there, 60 );
			links[ there ].push( here, 60 );

		};
		for ( const [ cell, list ] of cells ) for ( let i = 1; i < list.length; i ++ ) for ( let j = 0; j < i; j ++ ) crossed( segs[ list[ j ] ], segs[ list[ i ] ], cell );

		// A street's end on another's side (the map keeps no point there once it's simplified), or a tile's edge.
		const degree = new Map();
		for ( const [ k ] of ends ) degree.set( k, ( degree.get( k ) ?? 0 ) + 1 );
		for ( const [ k, own ] of ends ) if ( degree.get( k ) === 1 ) for ( const { seg, t } of near( at[ k ].x, at[ k ].y, unit * 9, s => s.line !== own && s.a !== k && s.b !== k ).slice( 0, 2 ) ) {

			const end = t < 0.02 ? seg.a : t > 0.98 ? seg.b : null;
			if ( end === null ) cut( seg, t, k );
			else { const time = metres( k, end ) / 8; links[ k ].push( end, time ); links[ end ].push( k, time ); }

		}

		return { z, unit, segs, near };

	} );

	// A long trip's streets joined to the bigger roads between: the same road, on both.
	for ( let i = 1; i < levels.length; i ++ ) {

		const fine = levels[ i - 1 ], coarse = levels[ i ], seen = new Set();
		for ( const seg of fine.segs ) {

			if ( seg.ramp || ! /motorway|trunk|primary|secondary/.test( seg.kind ) || seen.has( seg.a ) ) continue;
			seen.add( seg.a );
			const { x, y } = at[ seg.a ], [ same ] = coarse.near( x, y, coarse.unit * 12, s => s.kind === seg.kind && ! s.ramp && ( ! seg.way || ! s.way || facing( s, seg ) ) );
			if ( ! same ) continue;
			const here = add( x, y );
			( same.seg.cuts ??= [] ).push( [ same.t, here ] );
			links[ here ].push( seg.a, 1 );
			links[ seg.a ].push( here, 1 );

		}

	}

	function facing( s, seg ) {

		const way = ( { a, b, way } ) => [ ( at[ b ].x - at[ a ].x ) * way, ( at[ b ].y - at[ a ].y ) * way ], [ px, py ] = way( s ), [ qx, qy ] = way( seg );
		return px * qx + py * qy > 0;

	}

	// The spots a trip starts and ends at, on the streets round them: getting to one's at a walk.
	function step( spot, levels ) {

		const { x, y } = flat( spot ), here = add( x, y ), { near } = levels[ 0 ], scale = metresAt( y );
		let list = [];
		for ( const reach of [ 250, 1000, 3000 ] ) if ( ( list = near( x, y, reach / scale, seg => ! seg.over && ( seg.kind !== 'motorway' ) ) ).length ) break;
		for ( const { seg, t, d } of list.slice( 0, 6 ) ) {

			const on = add( at[ seg.a ].x + ( at[ seg.b ].x - at[ seg.a ].x ) * t, at[ seg.a ].y + ( at[ seg.b ].y - at[ seg.a ].y ) * t ), time = d * scale / 1.5 + 0.1;
			( seg.cuts ??= [] ).push( [ t, on ] );
			links[ here ].push( on, time );
			links[ on ].push( here, time );

		}

		return list.length ? here : - 1;

	}

	// The quickest way: { line: [ { lat, lon } ], metres, seconds, sure: how far along it (m) it's by every
	// street }, or { why: 'from' | 'to' (no road near it) | 'way' (none between them) }. Once a graph.
	function route( from, to ) {

		const start = step( from, levels ), end = step( to, levels );
		if ( start < 0 || end < 0 ) return { why: start < 0 ? 'from' : 'to' };
		const fine = links.length;
		for ( const level of levels ) for ( const { a, b, kind, ramp, way, cuts } of level.segs ) {

			const speed = SPEEDS[ kind ] / 3.6 * ( ramp ? 0.6 : 1 );
			let last = a;
			for ( const [ , k ] of [ ...( cuts?.sort( ( p, q ) => p[ 0 ] - q[ 0 ] ) ?? [] ), [ 1, b ] ] ) {

				const time = metres( last, k ) / speed;
				links[ last ].push( k, way < 0 ? time * WRONG_WAY : time );
				links[ k ].push( last, way > 0 ? time * WRONG_WAY : time );
				last = k;

			}

		}

		const cost = new Float64Array( fine ).fill( Infinity ), back = new Int32Array( fine ).fill( - 1 ), done = new Uint8Array( fine ), heap = createHeap();
		const left = k => metres( k, end ) / TOP * 0.98;
		cost[ start ] = 0;
		heap.push( start, left( start ) );
		while ( heap.size ) {

			const k = heap.pop();
			if ( done[ k ] ) continue;
			done[ k ] = 1;
			if ( k === end ) break;
			for ( let n = 0; n < links[ k ].length; n += 2 ) {

				const next = links[ k ][ n ], there = cost[ k ] + links[ k ][ n + 1 ];
				if ( there >= cost[ next ] ) continue;
				cost[ next ] = there;
				back[ next ] = k;
				heap.push( next, there + left( next ) );

			}

		}

		if ( ! done[ end ] ) return { why: 'way' };
		// (Without the walk at either end.)
		const spots = [];
		for ( let k = back[ end ]; k !== start && k >= 0; k = back[ k ] ) spots.push( k );
		spots.reverse();
		let long = 0;
		const line = [];
		spots.forEach( ( k, i ) => {

			if ( i ) { const d = metres( spots[ i - 1 ], k ); long += d; if ( d < 0.5 && i < spots.length - 1 ) return; }
			line.push( round( at[ k ].x, at[ k ].y ) );

		} );
		return { line, metres: long, seconds: cost[ end ], sure: levels.length > 1 ? ROUND_ENDS : Infinity };

	}

	return { route, get size() { return at.length; } };

}

export const longText = m => m < 995 ? `${ Math.max( 10, Math.round( m / 10 ) * 10 ) } m` : `${ ( m / 1000 ).toFixed( m < 9950 ? 1 : 0 ) } km`;
export function timeText( seconds ) {

	const minutes = Math.max( 1, Math.round( seconds / 60 ) );
	return minutes < 60 ? `${ minutes } min` : `${ Math.floor( minutes / 60 ) } h${ minutes % 60 ? ` ${ minutes % 60 } min` : '' }`;

}

// --- the turns ---------------------------------------------------------------------------------------

// The way it goes at piece k of a way (radians, from north), over the `reach` m before or after its start.
function bearing( way, k, reach ) {

	const from = way[ k ], sign = Math.sign( reach );
	let gone = 0, i = k;
	while ( way[ i + sign ] && gone < Math.abs( reach ) ) { gone += Math.hypot( way[ i + sign ].east - way[ i ].east, way[ i + sign ].north - way[ i ].north ); i += sign; }
	return Math.atan2( ( way[ i ].east - from.east ) * sign, ( way[ i ].north - from.north ) * sign );

}

const turnBy = ( a, b ) => Math.atan2( Math.sin( b - a ), Math.cos( b - a ) ) * 180 / Math.PI;

// The turns along a way of createWays()'s: [ { k: which of its spots, side: 'left' | 'right', how: 'turn' |
// 'bear' | 'back', onto: the street's name or '' } ]. A street that bends with nowhere else to go is no turn.
export function turnsOn( way ) {

	const turns = [];
	for ( let k = 1; k < way.length - 1; k ++ ) {

		if ( ! way[ k ].fork ) continue;
		const by = turnBy( bearing( way, k, - 14 ), bearing( way, k, 16 ) ), size = Math.abs( by );
		const was = way[ k ].name, onto = way[ k + 1 ].name;
		if ( size < 22 || ( size < 42 && ( ! onto || onto === was ) ) ) continue;
		const last = turns.at( - 1 );
		let since = 0;
		if ( last ) for ( let i = last.k; i < k; i ++ ) since += Math.hypot( way[ i + 1 ].east - way[ i ].east, way[ i + 1 ].north - way[ i ].north );
		const turn = { k, side: by > 0 ? 'right' : 'left', how: size > 150 ? 'back' : size < 42 ? 'bear' : 'turn', onto, by };
		// (A corner cut in two, or both sides of a divided street: the one turn.)
		if ( last && since < 16 ) {

			if ( Math.sign( last.by ) === Math.sign( by ) ) { if ( since < 12 ) Object.assign( last, { onto: onto || last.onto, how: last.how === 'back' || turn.how === 'back' ? 'turn' : size > Math.abs( last.by ) ? turn.how : last.how } ); else turns.push( turn ); }
			else if ( Math.abs( last.by + by ) < 22 ) turns.pop();
			else turns.push( turn );
			continue;

		}

		turns.push( turn );

	}

	return turns;

}

export function turnText( { side, how, onto } ) {

	return `${ how === 'back' ? 'Turn round' : how === 'bear' ? `Bear ${ side }` : `Turn ${ side }` }${ onto ? ` onto ${ onto }` : '' }`;

}

// --- in the address ------------------------------------------------------------------------------------

// Where a trip goes to, from City Drive's address (?to=lat,lon&toname=...), or null.
export function tripIn( search ) {

	const query = new URLSearchParams( search ), pair = ( query.get( 'to' ) ?? '' ).match( /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/ );
	if ( ! pair ) return null;
	const lat = Number( pair[ 1 ] ), lon = Number( pair[ 2 ] );
	return Math.abs( lat ) <= 85 && Math.abs( lon ) <= 180 ? { lat, lon, name: ( query.get( 'toname' ) ?? '' ).trim().slice( 0, 60 ) || 'Your destination' } : null;

}
