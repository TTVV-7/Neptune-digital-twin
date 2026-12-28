// What stands round and in the open map's small grounds: its fences, garden walls, hedges and retaining walls and roads' guard rails along their real lines;
// community gardens (raised beds in the Americas, allotments with a hut each elsewhere); dog parks behind their wire; and the posts
// electric cars charge at. What each is and where; plots.js draws them.
import { boxOf } from './roofs-plan.js';

// The kinds of line, each in pieces of about 3 m. (The last is a guard rail on its road's own edge, drop-rails-plan.js: how far it is from the road's middle in place of how high.)
export const RAILS = 0, WALL = 1, HEDGE = 2, WIRE = 3, WOOD = 4, CONCRETE = 5, BRICK = 6, JERSEY = 7, GUARD = 8, ROADSIDE = 9;
export const LINES = [ 'plotRails', 'plotWall', 'plotHedge', 'plotWire', 'plotWood', 'plotConcrete', 'plotBrick', 'plotJersey', 'plotGuard', 'plotGuard' ];
const HIGH = [ 1.25, 1.25, 1.2, 1.5, 1.7, 1.1, 1.5, 0.82, 0.76 ];
// The kinds of thing in a garden.
export const BED = 0, HUT = 1, BIN = 2, TAP = 3, SEAT = 4, STRIP = 5, GATE = 6, CHARGER = 7;

const PIECE = 3, MOST = { lines: 6000, things: 6500 };
const area2 = ring => ring.reduce( ( sum, [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ]; return sum + ( x * v - u * y ) / 2; }, 0 );
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) hit = ! hit; } return hit; };
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
// (The map's own words for one, a string of JSON.)
const said = ( p, key ) => ( p.source_tags ?? '' ).match( new RegExp( `"${ key }\\\\?":\\\\?"([^"\\\\]*)` ) )?.[ 1 ] ?? '';

/** What a barrier of the map's is drawn as, and how high: [ kind, metres ], or null for one that isn't. */
export function lineOf( p, { dry = false } = {} ) {

	const type = said( p, 'fence_type' ) || said( p, 'wall' ) || said( p, 'material' );
	let kind;
	if ( p.class === 'fence' ) kind = /chain|wire|mesh|metal_grid/.test( type ) ? WIRE : /wood|split|picket|panel|slat|board/.test( type ) ? WOOD : /concrete/.test( type ) ? CONCRETE : RAILS;
	else if ( p.class === 'hedge' ) kind = HEDGE;
	else if ( p.class === 'jersey_barrier' ) kind = JERSEY;
	else if ( p.class === 'guard_rail' ) kind = GUARD;
	else if ( p.class === 'retaining_wall' ) kind = /stone|gabion|dry/.test( type ) ? WALL : /brick/.test( type ) ? BRICK : CONCRETE;
	else if ( p.class === 'wall' ) kind = /brick/.test( type ) ? BRICK : /concrete|block|noise/.test( type ) || dry && ! type ? CONCRETE : WALL;
	else return null;
	const told = parseFloat( said( p, 'height' ) ), high = told > 0.3 && told < 9 ? Math.min( 4, told ) : HIGH[ kind ] * ( dry && p.class === 'wall' ? 1.5 : 1 );
	return [ kind, Math.round( high * 100 ) / 100 ];

}

/** A line cut in pieces that touch end to end: [ [ x, y, heading (from north, clockwise), how long ] ]. */
export function piecesOf( line, least = 0.5 ) {

	const out = [];
	for ( let i = 0; i + 1 < line.length; i ++ ) {

		const [ ax, ay ] = line[ i ], [ bx, by ] = line[ i + 1 ], d = Math.hypot( bx - ax, by - ay );
		if ( d < least ) continue;
		const n = Math.max( 1, Math.round( d / PIECE ) ), turn = Math.atan2( bx - ax, by - ay );
		for ( let k = 0; k < n; k ++ ) out.push( [ ax + ( bx - ax ) * ( k + 0.5 ) / n, ay + ( by - ay ) * ( k + 0.5 ) / n, turn, d / n ] );

	}
	return out;

}

/**
 * The beds and huts of one garden, along its own longest side.
 * @param plots whether each has a plot and a hut of their own (Europe's allotments), or they share rows of raised beds
 */
export function layGarden( ring, { plots = false, free = () => true } = {} ) {

	const area = Math.abs( area2( ring ) ), things = [];
	let plot = [ 0, 0 ];	// (which plot it's on)
	if ( ring.length < 3 || area < 25 ) return things;
	const { at: [ cx, cy ], ux, uy, halfL, halfS } = boxOf( ring ), turn = Math.atan2( ux, uy ), spot = ( a, b ) => [ cx + ux * a - uy * b, cy + uy * a + ux * b ];
	const fits = ( a, b, l, w ) => [ [ 0, 0 ], [ l, w ], [ l, - w ], [ - l, w ], [ - l, - w ] ].every( ( [ u, v ] ) => { const q = spot( a + u, b + v ); return inside( ring, ...q ) && free( ...q ); } );
	const within = ( a, b, l, w ) => [ [ 0, 0 ], [ l, w ], [ l, - w ], [ - l, w ], [ - l, - w ] ].every( ( [ u, v ] ) => inside( ring, ...spot( a + u, b + v ) ) );
	const put = ( what, a, b, l, w, way = turn ) => { const [ x, y ] = spot( a, b ); things.push( [ what, x, y, way, l, w, ...plot ] ); };
	if ( plots ) {

		// (Rows of plots back to back, a path between two rows: each a hut at its far end and strips of what's grown.)
		const wide = 9, deep = 17, path = 1.8;
		for ( let b = - halfS + deep / 2 + 0.6, row = 0; b < halfS; b += deep + ( row ++ % 2 ? path : 0.4 ) ) for ( let a = - halfL + wide / 2 + 0.6; a < halfL; a += wide + 0.5 ) {

			if ( ! within( a, b, wide / 2 - 0.4, deep / 2 - 0.6 ) ) continue;
			plot = [ Math.round( a + cx ), Math.round( b + cy ) ];
			// (Somebody's hut may stand there already, off the map: then only what's grown goes round it.)
			const back = row % 2 ? - 1 : 1, own = hash( a + cx, b + cy ), side = own < 0.5 ? - 1 : 1, bare = fits( a, b, wide / 2 - 0.4, deep / 2 - 0.6 );
			if ( bare ) put( HUT, a + side * 2.2, b + back * ( deep / 2 - 2.4 ), 1.45, 1.2, turn + ( back > 0 ? Math.PI : 0 ) );
			if ( own > 0.3 && ( bare || fits( a - side * 2.8, b + back * ( deep / 2 - 1.6 ), 0.7, 0.7 ) ) ) put( BIN, a - side * 2.8, b + back * ( deep / 2 - 1.6 ), 0.6, 0.6 );
			for ( let k = 0; k < 5; k ++ ) if ( hash( own * 97, k ) > 0.16 ) {

				const v = b - back * ( deep / 2 - 1.6 - k * 1.95 ), half = wide / 2 - 0.7;
				if ( bare || fits( a, v, half, 0.62 ) ) put( STRIP, a, v, half, 0.62 );
				else for ( const u of [ - half / 2, half / 2 ] ) if ( fits( a + u, v, half / 2 - 0.1, 0.62 ) ) put( STRIP, a + u, v, half / 2 - 0.1, 0.62 );

			}

		}

	} else {

		// (Beds end to end with room for a barrow between, in rows across the ground.)
		const long = 3, wide = 1.2, ends = 1, aisle = 1.05;
		const shed = area > 160 && [ [ 1, 1 ], [ - 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ 1, 0 ], [ - 1, 0 ] ].map( ( [ s, t ] ) => [ s * ( halfL - 3 ), t * ( halfS - 2.6 ) ] ).find( ( [ a, b ] ) => fits( a, b, 1.7, 1.7 ) );
		if ( shed ) { put( HUT, ...shed, 1.45, 1.2, turn + ( shed[ 1 ] > 0 ? Math.PI : 0 ) ); }
		const clear = ( a, b ) => ! shed || Math.abs( a - shed[ 0 ] ) > 3.6 || Math.abs( b - shed[ 1 ] ) > 2.6;
		let n = 0;
		for ( let b = - halfS + 1.4; b < halfS - 0.8; b += wide + aisle ) for ( let a = - halfL + 2.4; a < halfL - 1.6; a += long + ends ) {

			plot = [ Math.round( a + cx ), Math.round( b + cy ) ];
			if ( ! fits( a, b, long / 2 + 0.3, wide / 2 + 0.3 ) || ! clear( a, b ) ) continue;
			// (One in every so many isn't a bed: the compost, the tap, somewhere to sit.)
			const k = n ++;
			if ( k % 37 === 9 ) { put( BIN, a - 0.8, b, 0.6, 0.6 ); put( BIN, a + 0.6, b, 0.6, 0.6 ); } else if ( k % 53 === 20 ) put( TAP, a, b, 0.3, 0.3 ); else if ( k % 41 === 30 ) put( SEAT, a, b, 0.9, 0.9 ); else put( BED, a, b, long / 2, wide / 2 );

		}

	}
	return things;

}

/** The nearest street's side of a spot, out of place.js's roads: ( x, y ) => { far (m, from its edge), turn (toward it, from north, clockwise) }, or null with none by. */
export function wayTo( roads ) {

	const C = 40, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
	for ( const [ line, width, kind ] of roads ) if ( kind !== 'path' ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 3 ) );
		for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n, at = key( x, y ), list = cells.get( at ), spot = [ x, y, width / 2 ]; if ( list ) list.push( spot ); else cells.set( at, [ spot ] ); }

	}
	return ( x, y ) => {

		let far = Infinity, turn = 0;
		for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const q of cells.get( key( x + a * C, y + b * C ) ) ?? [] ) { const d = Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) - q[ 2 ]; if ( d < far ) { far = d; turn = Math.atan2( q[ 0 ] - x, q[ 1 ] - y ); } }
		return far < Infinity ? { far, turn } : null;

	};

}

/** Whether a spot is on a path or right beside it: ( x, y ) => bool. No bed stands there. */
export function onPathOf( roads ) {

	const C = 8, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
	for ( const [ line, width, kind ] of roads ) if ( kind === 'path' ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 0.8 ) );
		for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n, at = key( x, y ), list = cells.get( at ), spot = [ x, y, Math.min( 5, width ) / 2 + 0.3 ]; if ( list ) list.push( spot ); else cells.set( at, [ spot ] ); }

	}
	return ( x, y ) => { for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const q of cells.get( key( x + a * C, y + b * C ) ) ?? [] ) if ( Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < q[ 2 ] ) return true; return false; };

}

/** Whether a piece of fence lies across a path: ( x, y, turn ) => true, as there's a way through it there. One that stands along a path, on its paving (the map's a metre out, and a path's width is a guess): the spot at that path's edge, [ x, y ]. */
export function pathThrough( roads ) {

	const C = 12, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
	for ( const [ line, width, kind ] of roads ) if ( kind === 'path' ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], l = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, Math.ceil( l / 1.5 ) );
		if ( l > 0.1 ) for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n, at = key( x, y ), list = cells.get( at ), spot = [ x, y, ( bx - ax ) / l, ( by - ay ) / l, Math.min( 5, width ) / 2 + 0.12 ]; if ( list ) list.push( spot ); else cells.set( at, [ spot ] ); }

	}
	return ( x, y, turn ) => {

		for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const q of cells.get( key( x + a * C, y + b * C ) ) ?? [] ) if ( Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < 1.8 && Math.abs( Math.sin( turn ) * q[ 3 ] - Math.cos( turn ) * q[ 2 ] ) > 0.5 ) return true;
		let best = null, deep = 0.05;
		for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const q of cells.get( key( x + a * C, y + b * C ) ) ?? [] ) {

			const dx = x - q[ 0 ], dy = y - q[ 1 ], along = dx * q[ 2 ] + dy * q[ 3 ], side = dx * q[ 3 ] - dy * q[ 2 ], into = q[ 4 ] - Math.abs( side );
			if ( Math.abs( along ) < 0.8 && into > deep ) { deep = into; best = [ x + q[ 3 ] * into * ( side < 0 ? - 1 : 1 ), y - q[ 2 ] * into * ( side < 0 ? - 1 : 1 ) ]; }

		}
		return best;

	};

}

/**
 * @param lands the map's land use, things its infrastructure: [ type (1 a spot, 2 a line, 3 a ring), points (m), properties ]
 * @param free( x, y, room ) whether something can stand there: off the streets and tracks, out of the buildings and the water
 * @param way( x, y ) which way the nearest street or stall is from there (from north, clockwise), or null
 * @param across( x, y, turn ) pathThrough()'s: true where a path goes through a piece of fence there, or where it stands off a path's paving
 * @param onPath( x, y ) whether a path runs there
 * @param known lines of fence a city has already (dm, flat): a garden with one of its own gets no second
 * @param mapped false where a city has its own fences and walls already
 * @returns { lines: [ kind, how high (cm), x, y (dm), turn (hundredths), how long (dm), ... ], things: [ kind, x, y, turn, half long, half wide (dm), ... ], rings: the gardens' grounds, dm, runs: the dog parks' (which have their trees and grass) }, or null
 */
export function planPlots( lands, things, { half = Infinity, free = () => true, way = () => null, across = () => null, onPath = () => false, lon = 0, dry = false, known = [], mapped = true } = {} ) {

	const lines = [], stood = [], rings = [], runs = [], ringOf = shape => { const ring = Array.isArray( shape[ 0 ]?.[ 0 ] ) ? shape[ 0 ] : shape, a = ring[ 0 ], z = ring.at( - 1 ); return ring.length > 1 && Math.hypot( a[ 0 ] - z[ 0 ], a[ 1 ] - z[ 1 ] ) < 0.05 ? ring.slice( 0, - 1 ) : ring; }, here = ( x, y ) => Math.abs( x ) < half && Math.abs( y ) < half;
	const r = Math.round, dm = ring => ring.flatMap( ( [ x, y ] ) => [ r( x * 10 ), r( y * 10 ) ] ), seen = new Set();
	const run = ( line, kind, high, but = null ) => { for ( const [ x0, y0, turn, long ] of piecesOf( line ) ) {

		const cut = across( x0, y0, turn ), [ x, y ] = cut?.length ? cut : [ x0, y0 ];
		// (The same one's in two tiles by their edge, and two gardens share a fence.)
		if ( lines.length / 6 >= MOST.lines || ! here( x, y ) || ! free( x, y, 0.15 ) || cut === true || cut && across( x, y, turn ) === true || but?.( x, y ) ) continue;
		const key = `${ r( x / 1.2 ) },${ r( y / 1.2 ) },${ r( turn / Math.PI * 4 + 8 ) % 4 }`;
		if ( seen.has( key ) ) continue;
		seen.add( key );
		// (A guard rail's beam is on its road's side of the posts.)
		const road = kind === GUARD ? way( x, y )?.turn : null, faced = road != null && Math.sin( turn - road ) < 0 ? turn + Math.PI : turn;
		lines.push( kind, r( high * 100 ), r( x * 10 ), r( y * 10 ), r( faced * 100 ), r( long * 10 ) );

	} };
	if ( mapped ) for ( const [ type, shape, p ] of things ) {

		const one = type !== 1 && lineOf( p, { dry } );
		// (A court's or a substation's own fence is drawn with it.)
		if ( ! one || type === 3 && /pitch|substation/.test( said( p, 'leisure' ) + said( p, 'power' ) ) ) continue;
		const line = type === 3 ? ringOf( shape ) : Array.isArray( shape[ 0 ]?.[ 0 ] ) ? shape[ 0 ] : shape;
		run( type === 3 ? [ ...line, line[ 0 ] ] : line, ...one );

	}
	// The gardens and the dog parks, each with its fence and a way in on the side its street's on.
	const gardens = [], americas = lon < - 30 && lon > - 170, done = new Set(), walls = new Set(), cell = ( x, y ) => `${ Math.floor( x / 3 ) },${ Math.floor( y / 3 ) }`;
	for ( let i = 0; i < lines.length; i += 6 ) walls.add( cell( lines[ i + 2 ] / 10, lines[ i + 3 ] / 10 ) );
	for ( const flat of known ) for ( const [ x, y ] of piecesOf( Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] ) ) ) walls.add( cell( x, y ) );
	const walled = ( x, y ) => { for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) if ( walls.has( cell( x + a * 3, y + b * 3 ) ) ) return true; return false; };
	for ( const [ type, shape, p ] of lands ) {

		const dogs = p.class === 'dog_park';
		if ( type !== 3 || ! dogs && p.class !== 'allotments' || p.id && done.has( p.id ) ) continue;
		done.add( p.id );
		const ring = ringOf( shape ), area = Math.abs( area2( ring ) );
		if ( ring.length < 3 || area < 25 || area > 4e5 || ! ring.some( q => here( ...q ) ) ) continue;
		const edge = piecesOf( [ ...ring, ring[ 0 ] ] ).filter( q => here( q[ 0 ], q[ 1 ] ) && free( q[ 0 ], q[ 1 ], 0.15 ) );
		if ( ! edge.length ) continue;
		// (A great off-leash beach or hillside isn't fenced in.)
		const fenced = dogs ? area < 16000 : true, [ gx, gy, turn ] = edge.map( q => [ ...q, way( q[ 0 ], q[ 1 ] )?.far ?? 99 ] ).sort( ( a, b ) => a[ 4 ] - b[ 4 ] )[ 0 ];
		( dogs ? runs : rings ).push( dm( ring ) );
		if ( fenced ) {

			run( [ ...ring, ring[ 0 ] ], WIRE, dogs ? 1.35 : 1.15, ( x, y ) => Math.hypot( x - gx, y - gy ) < 1.4 || walled( x, y ) );
			stood.push( [ GATE, gx, gy, turn, 1.5, 0.1 ] );

		}
		if ( dogs ) {

			const { at: [ cx, cy ], ux, uy, halfL, halfS } = boxOf( ring );
			for ( const [ a, b, what ] of [ [ 0.35, 0.2, SEAT ], [ - 0.4, - 0.25, SEAT ], [ 0.05, 0.4, TAP ] ] ) { const x = cx + ux * a * halfL - uy * b * halfS, y = cy + uy * a * halfL + ux * b * halfS; if ( inside( ring, x, y ) && free( x, y, 1 ) && here( x, y ) ) stood.push( [ what, x, y, hash( x, y ) * 6.28, 0.9, 0.9 ] ); }

		} else gardens.push( ...layGarden( ring, { plots: ! americas && area > 900, free: ( x, y ) => here( x, y ) && ! onPath( x, y ) && free( x, y, 0.5 ) } ) );

	}
	// (More than a phone can hold, in Berlin's miles of them: some plots all over are lawn, not the last gardens bare.)
	const share = MOST.things / Math.max( MOST.things, gardens.length );
	for ( const one of gardens ) if ( share === 1 || hash( one[ 6 ], one[ 7 ] ) < share ) stood.push( one.slice( 0, 6 ) );
	// Where electric cars charge: a post or a few, side by side, facing the street or the stall by them.
	const posts = [];
	for ( const [ type, at, p ] of things ) {

		if ( type !== 1 || p.class !== 'charging_station' ) continue;
		const [ x, y ] = Array.isArray( at[ 0 ] ) ? at[ 0 ] : at;
		if ( ! here( x, y ) || posts.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < 1.2 ) ) continue;
		posts.push( [ x, y ] );
		const near = way( x, y ), turn = near?.turn ?? hash( x, y ) * 6.28, alone = ! things.some( ( [ t, q, o ] ) => t === 1 && o !== p && o.class === 'charging_station' && Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < 9 ), n = alone ? Math.max( 1, Math.min( 6, Math.ceil( ( parseInt( said( p, 'capacity' ) ) || 2 ) / 2 ) ) ) : 1;
		for ( let k = 0; k < n; k ++ ) {

			// (Each serves the two stalls it stands between.)
			const off = ( k - ( n - 1 ) / 2 ) * 5.4, a = x + Math.cos( turn ) * off, b = y - Math.sin( turn ) * off;
			for ( const back of [ 0, 0.8, 1.6, 2.6 ] ) { const u = a - Math.sin( turn ) * back, v = b - Math.cos( turn ) * back; if ( here( u, v ) && free( u, v, 0.35 ) ) { stood.push( [ CHARGER, u, v, turn, 0.3, 0.2 ] ); break; } }

		}

	}
	if ( ! lines.length && ! stood.length ) return null;
	return { lines, things: stood.flatMap( ( [ what, x, y, turn, l, w ] ) => [ what, r( x * 10 ), r( y * 10 ), r( turn * 100 ), r( l * 10 ), r( w * 10 ) ] ), rings, ...runs.length && { runs } };

}
