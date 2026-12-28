// The open-air car parks the open map has round a place built on the spot: which of its areas are ones, what they're
// surfaced with, and where the stalls are painted: along both sides of the aisles that are mapped through them, or, in one
// with none, in rows along its longest side. (car-park-shapes.js lays them on the ground; extras.js parks the cars.)
export const STALL = 2.6, DEEP = 5;
const AISLE = 6.2;
// The most stalls in a square, and the least a car park has to be (m²) to be drawn, and to have stalls.
const MOST = 16000, LEAST = 90, ROOM = 150;
// Surfaces, as airfields.js's PAVED: 0 asphalt, 1 concrete, 2 grass, 3 dirt or gravel.
const SURFACE = { concrete: 1, 'concrete:plates': 1, 'concrete:lanes': 1, paving_stones: 1, sett: 1, grass: 2, grass_paver: 2, unpaved: 3, gravel: 3, fine_gravel: 3, compacted: 3, dirt: 3, ground: 3, earth: 3, pebblestone: 3, sand: 3 };
// (Not one with a roof over it or a floor under it, and not the bays along a street, which the street has.)
const ELSEWHERE = /^(multi-storey|underground|rooftop|carports|sheds|garage|garage_boxes|street_side|lane|on_kerb|half_on_kerb|shoulder|layby|depot)$/;

const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };

export const inRing = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit;
	return hit;

};
const areaOf = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return Math.abs( sum / 2 ); };
const boxOf = ring => ring.reduce( ( b, [ x, y ] ) => [ Math.min( b[ 0 ], x ), Math.min( b[ 1 ], y ), Math.max( b[ 2 ], x ), Math.max( b[ 3 ], y ) ], [ Infinity, Infinity, - Infinity, - Infinity ] );
const rounded = ring => ring.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
const corners = flat => Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] );

/**
 * The car parks among the map's areas: [ what it's surfaced with, its ring, any holes in it... ], rings in decimetres.
 * @param areas place.js's polygons: [ 3, ring (m), properties, holes ]; cut( ring ) the part of one inside the square
 * @param built( e, n ) whether a spot's in a building
 */
export function carParks( areas, cut, built ) {

	const found = [];
	for ( const [ , whole, p, holes ] of areas ) {

		const tags = tagsOf( p );
		if ( ELSEWHERE.test( tags.parking ?? '' ) || tags.building || p.is_underground || p.level < 0 ) continue;
		const ring = cut( whole ), area = ring.length > 2 ? areaOf( ring ) : 0;
		if ( area < LEAST ) continue;
		// (One nobody has said what kind it is, with a building all over it: that building's garage.)
		const [ x0, y0, x1, y1 ] = boxOf( ring );
		let inside = 0, roofed = 0;
		for ( let i = 0; i < 7; i ++ ) for ( let j = 0; j < 7; j ++ ) { const x = x0 + ( x1 - x0 ) * ( i + 0.5 ) / 7, y = y0 + ( y1 - y0 ) * ( j + 0.5 ) / 7; if ( inRing( ring, x, y ) ) { inside ++; if ( built( x, y ) ) roofed ++; } }
		if ( roofed > inside * 0.45 ) continue;
		found.push( [ SURFACE[ p.surface ?? tags.surface ] ?? 0, rounded( ring ), ...( holes ?? [] ).map( cut ).filter( hole => hole.length > 2 && areaOf( hole ) > 4 ).map( rounded ) ] );

	}

	return found;

}

const LOTS = 32;
// Whether a spot's on one of them ( e, n, within ): `within` m or more in from its edge's box is not asked, only the ring.
export function lotTest( lots ) {

	if ( ! lots?.length ) return null;
	const all = lots.map( ( [ , ring, ...holes ] ) => { const r = corners( ring ); return { ring: r, box: boxOf( r ), holes: holes.map( corners ) }; } );
	// (By 32 m squares: it's asked hundreds of thousands of times, and a big town has a thousand of them.)
	const near = new Map(), key = ( x, y ) => ( x + 32768 ) * 65536 + y + 32768;
	for ( const lot of all ) for ( let x = Math.floor( lot.box[ 0 ] / LOTS ); x <= Math.floor( lot.box[ 2 ] / LOTS ); x ++ ) for ( let y = Math.floor( lot.box[ 1 ] / LOTS ); y <= Math.floor( lot.box[ 3 ] / LOTS ); y ++ ) {

		const list = near.get( key( x, y ) );
		if ( list ) list.push( lot ); else near.set( key( x, y ), [ lot ] );

	}

	return ( e, n ) => {

		const list = near.get( key( Math.floor( e / LOTS ), Math.floor( n / LOTS ) ) );
		if ( list ) for ( const { ring, box, holes } of list ) if ( e > box[ 0 ] && n > box[ 1 ] && e < box[ 2 ] && n < box[ 3 ] && inRing( ring, e, n ) && ! holes.some( hole => inRing( hole, e, n ) ) ) return true;
		return false;

	};

}

/**
 * Their stalls, in rows: four numbers a row, [ e, n (dm) where its first stall's front left corner is, which way a car
 * drives into them (degrees x 50), how many ]. The row runs to the right of that way, a stall every STALL m, each DEEP m long.
 * @param roads the record's (dm); built( e, n ) whether a spot's in a building; keep( e, n ) whether one may be there at all
 */
export function layStalls( lots, roads, { built = () => false, keep = () => true } = {} ) {

	const rows = [], own = lots.map( lot => { const ring = corners( lot[ 1 ] ); return { ring, box: boxOf( ring ), area: areaOf( ring ), holes: lot.slice( 2 ).map( corners ) }; } ).filter( lot => lot.area > ROOM );
	if ( ! own.length ) return rows;
	// Every street and path by 16 m squares, with how far out it goes.
	const CELL = 16, ways = new Map(), put = ( map, x, y, thing ) => { const key = Math.floor( x / CELL ) * 65536 + Math.floor( y / CELL ); const list = map.get( key ); if ( list ) list.push( thing ); else map.set( key, [ thing ] ); };
	const near = ( map, x, y ) => map.get( Math.floor( x / CELL ) * 65536 + Math.floor( y / CELL ) ) ?? [];
	const inLot = own.map( lot => lot.box ), aisles = own.map( () => [] );
	for ( const [ line, width, kind, bridge, , , bored ] of roads ) {

		if ( bored || bridge ) continue;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const ax = line[ k ] / 10, ay = line[ k + 1 ] / 10, bx = line[ k + 2 ] / 10, by = line[ k + 3 ] / 10, long = Math.hypot( bx - ax, by - ay );
			if ( long < 0.2 ) continue;
			const x0 = Math.min( ax, bx ), x1 = Math.max( ax, bx ), y0 = Math.min( ay, by ), y1 = Math.max( ay, by ), pad = width / 2 + 1;
			const touching = [];
			for ( let i = 0; i < inLot.length; i ++ ) { const b = inLot[ i ]; if ( x1 + pad > b[ 0 ] && x0 - pad < b[ 2 ] && y1 + pad > b[ 1 ] && y0 - pad < b[ 3 ] ) touching.push( i ); }
			if ( ! touching.length ) continue;
			const way = { ax, ay, ux: ( bx - ax ) / long, uy: ( by - ay ) / long, long, half: width / 2 + ( kind !== 'path' && width >= 6 ? 3 : 0 ) };
			for ( let x = Math.floor( ( x0 - pad ) / CELL ); x <= Math.floor( ( x1 + pad ) / CELL ); x ++ ) for ( let y = Math.floor( ( y0 - pad ) / CELL ); y <= Math.floor( ( y1 + pad ) / CELL ); y ++ ) put( ways, ( x + 0.5 ) * CELL, ( y + 0.5 ) * CELL, way );
			// (An aisle: a lane through it, not the street beside it.)
			if ( kind !== 'path' && width < 7.5 && long > STALL * 2 ) for ( const i of touching ) aisles[ i ].push( { ...way, half: width / 2 } );

		}

	}

	const stalls = new Map();
	let count = 0;
	const offWays = ( x, y, by ) => ! near( ways, x, y ).some( w => { const dx = x - w.ax, dy = y - w.ay, t = Math.max( 0, Math.min( w.long, dx * w.ux + dy * w.uy ) ); return Math.hypot( dx - w.ux * t, dy - w.uy * t ) < w.half + by; } );
	// (Two stalls overlap unless one of their four sides' directions has them apart.)
	const apart = ( a, b ) => {

		const dx = b.x - a.x, dy = b.y - a.y, s = STALL / 2 - 0.1, d = DEEP / 2 - 0.1, c = Math.abs( a.ux * b.ux + a.uy * b.uy ), q = Math.abs( a.ux * b.uy - a.uy * b.ux );
		return Math.abs( dx * a.ux + dy * a.uy ) > d + d * c + s * q || Math.abs( dx * a.uy - dy * a.ux ) > s + s * c + d * q || Math.abs( dx * b.ux + dy * b.uy ) > d + d * c + s * q || Math.abs( dx * b.uy - dy * b.ux ) > s + s * c + d * q;

	};
	// A row from ( x, y ) on along ( ux, uy ), cars driven in along ( ix, iy ): the runs of stalls there's room for.
	const row = ( lot, x, y, ux, uy, ix, iy, places ) => {

		let from = null, got = 0;
		const done = to => { if ( from !== null && to - from > 1 ) { got += to - from; const first = right ? from : to; rows.push( Math.round( ( x + ux * first * STALL ) * 10 ), Math.round( ( y + uy * first * STALL ) * 10 ), Math.round( Math.atan2( ix, iy ) * 180 / Math.PI * 50 ), to - from ); } from = null; };
		// (To the right of the way in: that's how a row's kept.)
		const right = ux * iy - uy * ix > 0;
		let run = [];
		const flush = to => { if ( from !== null && to - from < 2 ) for ( const s of run ) s.off = true; run = []; done( to ); };
		for ( let i = 0; i < places; i ++ ) {

			const spot = ( a, d ) => [ x + ux * ( i + a ) * STALL + ix * d, y + uy * ( i + a ) * STALL + iy * d ], [ mx, my ] = spot( 0.5, DEEP / 2 );
			const stall = { x: mx, y: my, ux: ix, uy: iy, off: false };
			const free = count < MOST && [ [ 0.04, 0.1 ], [ 0.96, 0.1 ], [ 0.04, DEEP - 0.1 ], [ 0.96, DEEP - 0.1 ], [ 0.5, DEEP / 2 ] ].every( ( [ a, d ] ) => { const [ px, py ] = spot( a, d ); return inRing( lot.ring, px, py ) && ! lot.holes.some( hole => inRing( hole, px, py ) ) && offWays( px, py, 0.05 ) && ! built( px, py ) && keep( px, py ); } )
				&& ! [ [ 0, 0 ], [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ], [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ], [ - 1, - 1 ] ].some( ( [ a, b ] ) => near( stalls, mx + a * CELL, my + b * CELL ).some( other => ! other.off && Math.abs( other.x - mx ) < 7 && Math.abs( other.y - my ) < 7 && ! apart( stall, other ) ) );
			if ( ! free ) { flush( i ); continue; }
			from ??= i;
			run.push( stall );
			put( stalls, mx, my, stall );
			count ++;

		}

		flush( places );
		return got;

	};
	own.forEach( ( lot, i ) => {

		let laid = 0;
		for ( const a of aisles[ i ].sort( ( p, q ) => q.long - p.long ) ) for ( const side of [ 1, - 1 ] ) {

			const out = Math.max( a.half + 0.15, 2.9 ), ix = a.uy * side, iy = - a.ux * side, places = Math.floor( a.long / STALL ), spare = ( a.long - places * STALL ) / 2;
			laid += row( lot, a.ax + a.ux * spare + ix * out, a.ay + a.uy * spare + iy * out, a.ux, a.uy, ix, iy, places );

		}

		if ( laid * STALL * DEEP > lot.area * 0.1 ) return;
		// No aisles to go by: rows along its longest side, from that side in, a lane between each two.
		let most = 0, at = null;
		lot.ring.forEach( ( [ ax, ay ], k ) => { const [ bx, by ] = lot.ring[ ( k + 1 ) % lot.ring.length ], long = Math.hypot( bx - ax, by - ay ); if ( long > most ) most = long, at = { x: ax, y: ay, ux: ( bx - ax ) / long, uy: ( by - ay ) / long }; } );
		let nx = - at.uy, ny = at.ux;
		const mid = [ at.x + at.ux * most / 2, at.y + at.uy * most / 2 ];
		if ( ! inRing( lot.ring, mid[ 0 ] + nx * 0.5, mid[ 1 ] + ny * 0.5 ) ) nx = - nx, ny = - ny;
		const along = lot.ring.map( ( [ x, y ] ) => ( x - at.x ) * at.ux + ( y - at.y ) * at.uy ), deep = Math.max( ...lot.ring.map( ( [ x, y ] ) => ( x - at.x ) * nx + ( y - at.y ) * ny ) ), u0 = Math.min( ...along ), places = Math.floor( ( Math.max( ...along ) - u0 ) / STALL );
		// (Cars go in with their backs to the lane, away from it.)
		const line = ( v, inward ) => row( lot, at.x + at.ux * u0 + nx * v, at.y + at.uy * u0 + ny * v, at.ux, at.uy, nx * inward, ny * inward, places );
		for ( let v = 0.3; v + DEEP < deep; v += DEEP * 2 + AISLE ) {

			line( v + DEEP, - 1 );
			if ( v + DEEP * 2 + AISLE < deep + 0.1 ) line( v + DEEP + AISLE, 1 );

		}

	} );
	return rows;

}

const dice = ( a, b, c = 0 ) => { const v = Math.sin( a * 12.9898 + b * 78.233 + c * 37.719 ) * 43758.5453; return v - Math.floor( v ); };

/**
 * The cars standing in those rows: [ e, n (m) of the stall's middle, which way a car drives in (radians), a number of its own ].
 * A few, the same ones each time: a fifth of a small place's stalls, and no more than about `most` in all, which in a big
 * empty lot stand together here and there as people leave them, not one by one all over it.
 */
export function carsIn( rows, most = 150, shade = null ) {

	const cars = [];
	let all = 0, shaded = 0;
	for ( let k = 3; k < ( rows?.length ?? 0 ); k += 4 ) all += rows[ k ];
	if ( ! all ) return cars;
	const share = Math.min( 0.2, most / all ), thick = Math.min( 0.4, Math.max( 0.2, share * 4 ) ), some = share / thick;
	for ( let k = 0; k + 3 < rows.length; k += 4 ) {

		const x = rows[ k ] / 10, y = rows[ k + 1 ] / 10, turn = rows[ k + 2 ] / 50 * Math.PI / 180, ix = Math.sin( turn ), iy = Math.cos( turn );
		for ( let i = 0; i < rows[ k + 3 ]; i ++ ) {

			const along = ( i + 0.5 ) * STALL, e = x + iy * along + ix * DEEP / 2, n = y - ix * along + iy * DEEP / 2;
			// (The shaded stalls, under a roof on posts, fill first; none where a post stands.)
			const cool = !! shade?.on( e, n );
			if ( cool ? shaded >= most * 0.4 || dice( rows[ k ], rows[ k + 1 ], i ) > 0.55 || shade.posts.some( ( [ px, py ] ) => Math.abs( ( px - e ) * ix + ( py - n ) * iy ) < 2.7 && Math.abs( ( px - e ) * iy - ( py - n ) * ix ) < 1.15 ) : dice( Math.floor( e / 34 ), Math.floor( n / 34 ) ) > some || dice( rows[ k ], rows[ k + 1 ], i ) > thick ) continue;
			if ( cool ) shaded ++;
			cars.push( [ e, n, turn, k * 31 + i ] );

		}

	}

	return cars;

}

// How far apart the lamps of a car park stand (m), and the most of them in a square.
const BETWEEN = 26, POSTS = 320;

/**
 * The lamp posts of those rows: [ e, n (m), heading (as props.js's: which way +x points, from east round to north) ], each
 * between two cars at the far end of their stalls, where two rows meet nose to nose, its two heads over the lanes either side.
 */
export function postsIn( rows ) {

	const posts = [], squares = new Map(), at = ( x, y, a = 0, b = 0 ) => ( Math.floor( x / BETWEEN ) + a ) * 65536 + Math.floor( y / BETWEEN ) + b;
	for ( let k = 0; k + 3 < ( rows?.length ?? 0 ) && posts.length < POSTS; k += 4 ) {

		// (Not for a few places by a house.)
		if ( rows[ k + 3 ] < 6 ) continue;
		const x = rows[ k ] / 10, y = rows[ k + 1 ] / 10, turn = rows[ k + 2 ] / 50 * Math.PI / 180, ix = Math.sin( turn ), iy = Math.cos( turn );
		for ( let i = 2; i < rows[ k + 3 ] - 1 && posts.length < POSTS; i ++ ) {

			const e = x + iy * i * STALL + ix * ( DEEP - 0.15 ), n = y - ix * i * STALL + iy * ( DEEP - 0.15 );
			let near = false;
			for ( let a = - 1; a < 2; a ++ ) for ( let b = - 1; b < 2; b ++ ) near ||= ( squares.get( at( e, n, a, b ) ) ?? [] ).some( p => Math.hypot( p[ 0 ] - e, p[ 1 ] - n ) < BETWEEN );
			if ( near ) continue;
			const post = [ e, n, Math.atan2( iy, ix ) ], key = at( e, n );
			posts.push( post );
			if ( squares.has( key ) ) squares.get( key ).push( post ); else squares.set( key, [ post ] );

		}

	}

	return posts;

}
