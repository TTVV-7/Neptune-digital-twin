// What makes a highway a highway: which of a city's roads are one (road[ 7 ]: 1 a motorway's carriageway, 2 a
// slip road of one), how its lanes and shoulders lie across it, and what runs along it: a concrete barrier
// between two carriageways, guard rails over a drop. Nothing a town's street has belongs beside one: no
// sidewalk, no hydrants, no street trees, nobody out walking.
// Plain JS, positions in metres (east, north), so it's tested in node (scripts/test-city-highways.mjs).

export const HIGHWAY = 1, SLIP = 2;
export const highwayOf = road => road[ 7 ] ?? 0;
export const streetsOnly = roads => roads.filter( road => ! road[ 7 ] );

// How wide each kind of link is (m): the map gives a slip road the class of the road it leaves, and drawn as wide
// as that one it was a second motorway laid across the first.
export const LINKS = { motorway: 7, trunk: 7, primary: 6.5, secondary: 6.5, tertiary: 6 };
// Lanes each way where a place's highway has other than three: [ south, west, north, east, lanes ].
// (The Upper Levels Highway, along the North Shore.)
const LANES = [ [ 49.303, - 123.3, 49.42, - 122.97, 2 ] ];
export const highwayWidth = ( lat, lon ) => { const own = LANES.find( ( [ s, w, n, e ] ) => lat > s && lat < n && lon > w && lon < e ); return own ? own[ 4 ] * 3.65 + 3.5 : 14; };

/**
 * How a highway `width` m wide is laid out, m right of its middle going along it.
 * @returns { lanes: [ each lane's middle ], back: [ those coming the other way, right of the middle going their way ],
 *   edges: [ the left edge line, the right ], dashes: [ the lines between lanes going the same way ], middle: whether two ways meet at 0 }
 */
export function layout( width, oneway = true ) {

	if ( ! oneway ) {

		const side = width / 2 - ( width >= 9 ? 1 : 0.4 ), count = Math.max( 1, Math.round( side / 3.7 ) ), each = side / count;
		const lanes = Array.from( { length: count }, ( _, k ) => each * ( k + 0.5 ) );
		return { lanes, back: lanes, edges: [ - side, side ], dashes: lanes.slice( 1 ).flatMap( ( _, k ) => [ each * ( k + 1 ), - each * ( k + 1 ) ] ), middle: true };

	}

	const inner = width >= 9 ? 0.9 : 0.7, outer = width >= 9 ? 2.4 : 1.6, count = Math.max( 1, Math.round( ( width - inner - outer ) / 3.65 ) ), each = Math.min( 4, ( width - inner - outer ) / count );
	const left = - width / 2 + inner;
	return { lanes: Array.from( { length: count }, ( _, k ) => left + each * ( k + 0.5 ) ), back: [], edges: [ left, left + each * count ], dashes: Array.from( { length: count - 1 }, ( _, k ) => left + each * ( k + 1 ) ), middle: false };

}

/**
 * The highways by where they are.
 * @param heightAt( road's index, k, t, x, y ) its surface (m) t of the way from its line's point k to the next, which is at ( x, y )
 * @returns { at( x, y, but ): the others there, [ { road, kind, off: m left of its middle, half, ux, uy, up } ] }
 */
export function highwayGrid( roads, heightAt ) {

	const S = 24, cells = new Map(), PAST = 16;
	for ( const [ road, record ] of roads.entries() ) {

		const [ line, width, , , , , bored ] = record, kind = highwayOf( record );
		if ( ! kind || bored ) continue;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const x = line[ k ] / 10, y = line[ k + 1 ] / 10, ex = line[ k + 2 ] / 10 - x, ey = line[ k + 3 ] / 10 - y, long = Math.hypot( ex, ey );
			if ( long < 0.05 ) continue;
			// (A height every 12 m along: the ground between isn't straight.)
			const steps = Math.max( 1, Math.ceil( long / 12 ) ), ups = Array.from( { length: steps + 1 }, ( _, i ) => heightAt( road, k / 2, i / steps, x + ex * i / steps, y + ey * i / steps ) );
			const piece = { road, kind, x, y, ux: ex / long, uy: ey / long, long, half: width / 2, ups }, pad = width / 2 + PAST;
			for ( let c = Math.floor( ( Math.min( x, x + ex ) - pad ) / S ); c <= Math.floor( ( Math.max( x, x + ex ) + pad ) / S ); c ++ ) for ( let r = Math.floor( ( Math.min( y, y + ey ) - pad ) / S ); r <= Math.floor( ( Math.max( y, y + ey ) + pad ) / S ); r ++ ) {

				const key = c * 65536 + r;
				if ( ! cells.has( key ) ) cells.set( key, [] );
				cells.get( key ).push( piece );

			}

		}

	}

	return {
		some: cells.size > 0,
		at: ( x, y, but = - 1 ) => {

			const found = [];
			for ( const p of cells.get( Math.floor( x / S ) * 65536 + Math.floor( y / S ) ) ?? [] ) {

				if ( p.road === but ) continue;
				const dx = x - p.x, dy = y - p.y, t = dx * p.ux + dy * p.uy;
				if ( t < - 0.3 || t > p.long + 0.3 ) continue;
				const off = dy * p.ux - dx * p.uy;
				if ( Math.abs( off ) >= p.half + PAST ) continue;
				const steps = p.ups.length - 1, s = Math.max( 0, Math.min( 1, t / p.long ) ) * steps, i = Math.min( steps - 1, Math.floor( s ) );
				found.push( { road: p.road, kind: p.kind, off, half: p.half, ux: p.ux, uy: p.uy, up: p.ups[ i ] + ( p.ups[ i + 1 ] - p.ups[ i ] ) * ( s - i ) } );

			}

			return found;

		},
	};

}

/**
 * Whether a line between lanes, `off` m left of its own carriageway's middle, is painted where other highways lie over it
 * (highwayGrid.at's): each is painted by the carriageway whose middle's nearer, or two that run together cross each other's;
 * and where a line of each would lie side by side, less than half a lane apart, only the first road's.
 */
export function laneKept( off, ux, uy, others, road = - 1, hand = 1 ) {

	for ( const o of others ) {

		const dot = o.ux * ux + o.uy * uy, far = Math.abs( o.off );
		if ( o.kind !== HIGHWAY || far > o.half - 0.15 || Math.abs( dot ) < 0.8 ) continue;
		if ( far < Math.abs( off ) - 0.3 ) return false;
		if ( o.road < road && layout( o.half * 2 ).dashes.some( dash => { const d = - dash * hand - o.off; return Math.abs( d ) < 1.8 && Math.abs( off + d * Math.sign( dot ) ) >= Math.abs( dash ) - 0.3; } ) ) return false;

	}

	return true;

}

/**
 * Of an edge line `lost` in other roads here and there (one for each metre, true where it is), what's left between that's too
 * short to be a line: [ [ from, to ] ], m. (Left alone where it's lost nowhere, or all of a road that short.)
 */
export function edgeScraps( lost, least = 12 ) {

	const found = [];
	if ( lost.length < least + 2 || ! lost.includes( true ) ) return found;
	for ( let i = 0; i < lost.length; i ++ ) {

		if ( lost[ i ] ) continue;
		const from = i;
		while ( i < lost.length && ! lost[ i ] ) i ++;
		if ( i - from < least ) found.push( [ from, i ] );

	}

	return found;

}

/**
 * The barriers down the middle and the rails at the edges of one carriageway.
 * @param points its line, [ x, y, surface height ], `half` its half width; `kind` its road[ 7 ], `road` its index
 * @param grid highwayGrid()'s; ground( x, y ); street( x, y, m ) whether any road's within m; sea( x, y )
 * @param decked( i ) whether it's up on a deck with sides of its own there (point i to the next)
 * @returns { barriers, rails }: lists of runs, each of [ x, y, foot, top ]
 */
export function besideHighway( { points, half, kind, road }, { grid, ground, street, decked = () => false, hand = 1 } ) {

	const STEP = 4, stations = [];
	for ( let i = 0; i + 1 < points.length; i ++ ) {

		const [ ax, ay, ah ] = points[ i ], [ bx, by, bh ] = points[ i + 1 ], long = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, Math.ceil( long / STEP ) );
		if ( long < 0.05 ) continue;
		for ( let k = i ? 1 : 0; k <= n; k ++ ) stations.push( { x: ax + ( bx - ax ) * k / n, y: ay + ( by - ay ) * k / n, h: ah + ( bh - ah ) * k / n, ux: ( bx - ax ) / long, uy: ( by - ay ) / long, deck: decked( i ) } );

	}

	const barriers = [], rails = [], runs = ( into, least, spotAt ) => {

		let run = [];
		const end = () => { if ( run.length * STEP > least ) into.push( run ); run = []; };
		for ( const s of stations ) { const spot = spotAt( s ); if ( spot ) run.push( spot ); else end(); }
		end();

	};
	const between = new Set();
	if ( kind === HIGHWAY ) runs( barriers, 10, s => {

		// (Left of it, or right where they drive on the left, the carriageway that comes the other way: the barrier's halfway between their edges, once for the two.)
		let other = null, gap = Infinity;
		const lx = - s.uy * hand, ly = s.ux * hand, px = s.x + lx * ( half + 1 ), py = s.y + ly * ( half + 1 );
		for ( const o of grid.at( px, py, road ) ) {

			if ( o.kind !== HIGHWAY || o.ux * s.ux + o.uy * s.uy > - 0.9 || Math.abs( o.up - s.h ) > 2.2 ) continue;
			// (Both see the other on the same side.)
			const g = o.off * hand - o.half + 1;
			if ( g > - 1.5 && g < gap ) { gap = g; other = o; }

		}

		if ( ! other || gap > 10 ) return null;
		between.add( s );
		if ( other.road < road || s.deck && gap > 0.6 ) return null;
		const x = s.x + lx * ( half + gap / 2 ), y = s.y + ly * ( half + gap / 2 );
		// (Not where a street or a slip road comes through it.)
		if ( gap > 1 && street( x, y, - 0.2 ) ) return null;
		const foot = gap > 2.5 && ! s.deck ? Math.min( ground( x, y ), s.h, other.up ) : Math.min( s.h, other.up );
		return [ x, y, foot - 0.25, Math.max( gap > 2.5 ? ground( x, y ) : 0, s.h, other.up ) + 0.86 ];

	} );
	for ( const side of [ - 1, 1 ] ) runs( rails, 14, s => {

		if ( s.deck || side * hand > 0 && between.has( s ) ) return null;
		const out = m => [ s.x - s.uy * side * ( half + m ), s.y + s.ux * side * ( half + m ) ], [ x, y ] = out( 0.55 );
		if ( Math.min( ground( ...out( 4 ) ), ground( ...out( 7 ) ) ) > s.h - 1.5 || street( x, y, 0.4 ) || street( ...out( 5 ), 0 ) ) return null;
		return [ x, y, Math.min( s.h, ground( x, y ) ) - 0.3, s.h + 0.78 ];

	} );
	return { barriers, rails };

}

/**
 * How high the ground's cut along the highways: smoothed along each, whatever bumps the height map has (it often has
 * the overpasses themselves in it), and let down a little where a street passes over, as they're dug.
 * @param roads the roads on the ground that are one: [ { line: [ [ x, y ] ], id } ]
 * @param over [ { x, y, short: how much more room the road over it wants there } ]
 * @returns Map( id => ( d m along it ) => height )
 */
export function highwayProfiles( roads, ground, over = [] ) {

	const STEP = 8, WINDOW = 7, key = ( [ x, y ] ) => `${ Math.round( x * 5 ) },${ Math.round( y * 5 ) }`;
	const starts = new Map(), ends = new Set(), profiles = new Map(), used = new Set();
	for ( const r of roads ) { const k = key( r.line[ 0 ] ); if ( ! starts.has( k ) ) starts.set( k, r ); }
	for ( const r of roads ) ends.add( key( r.line[ r.line.length - 1 ] ) );
	// (Each run of pieces end to end, from one that nothing leads into; a ring's from wherever.)
	for ( const first of [ ...roads.filter( r => ! ends.has( key( r.line[ 0 ] ) ) ), ...roads ] ) {

		if ( used.has( first ) ) continue;
		const chain = [];
		for ( let r = first; r && ! used.has( r ); r = starts.get( key( r.line[ r.line.length - 1 ] ) ) ) { used.add( r ); chain.push( r ); }
		const at = [];
		let from = 0;
		for ( const r of chain ) { r.from = from; for ( let i = 1; i < r.line.length; i ++ ) { const [ ax, ay ] = r.line[ i - 1 ], [ bx, by ] = r.line[ i ], long = Math.hypot( bx - ax, by - ay ); for ( let d = Math.ceil( from / STEP ) * STEP; d < from + long; d += STEP ) at[ d / STEP ] = [ ax + ( bx - ax ) * ( d - from ) / long, ay + ( by - ay ) * ( d - from ) / long ]; from += long; } }
		if ( at.length < 3 ) continue;
		const raw = at.map( p => ground( ...p ) );
		const smooth = list => list.map( ( _, i ) => {

			// (At its ends, only as far either way as it goes: they stay as they are.)
			const reach = Math.min( WINDOW, i, list.length - 1 - i );
			let sum = 0, weight = 0;
			for ( let k = - reach; k <= reach; k ++ ) { const w = reach + 1 - Math.abs( k ); sum += list[ i + k ] * w; weight += w; }
			return sum / weight;

		} );
		let level = smooth( raw ).map( ( h, i ) => Math.max( raw[ i ] - 3, Math.min( raw[ i ] + 3, h ) ) );
		const dip = at.map( ( [ x, y ] ) => { let most = 0; for ( const o of over ) { const d = Math.hypot( o.x - x, o.y - y ); if ( d < 90 ) most = Math.max( most, o.short * ( 1 - Math.max( 0, d - 22 ) / 68 ) ); } return most; } );
		level = smooth( level.map( ( h, i ) => h - dip[ i ] ) );
		for ( const r of chain ) profiles.set( r.id, d => { const t = Math.max( 0, Math.min( level.length - 1, ( r.from + d ) / STEP ) ), i = Math.min( level.length - 2, Math.floor( t ) ); return level[ i ] + ( level[ i + 1 ] - level[ i ] ) * ( t - i ); } );

	}

	return profiles;

}
