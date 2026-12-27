// Cemeteries and electricity substations, wherever the world map has their ground: rows of gravestones in the way of their part of the
// world, turned with the ground's own long side and kept off its paths; and a substation's portals, switches, transformers and fence.
// What stands where; grounds.js draws them. Plain sums.

import { zoneOf } from './worship-plan.js';

const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
const hash = ( x, y ) => { let h = Math.imul( Math.round( x * 10 ), 73856093 ) ^ Math.imul( Math.round( y * 10 ), 19349663 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return Math.abs( sum / 2 ); };
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };

/** The heading (rad, clockwise from north) most of a ring's sides run along, one way or the other. */
export function layOf( ring ) {

	// (Each side's say is its length; four ways round are one.)
	let e = 0, n = 0;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const dx = ring[ i ][ 0 ] - ring[ j ][ 0 ], dy = ring[ i ][ 1 ] - ring[ j ][ 1 ], l = Math.hypot( dx, dy ), a = Math.atan2( dx, dy ) * 4; e += Math.sin( a ) * l; n += Math.cos( a ) * l; }
	const one = Math.atan2( e, n ) / 4, wide = turn => { let lo = Infinity, hi = - Infinity; for ( const [ x, y ] of ring ) { const u = x * Math.sin( turn ) + y * Math.cos( turn ); lo = Math.min( lo, u ); hi = Math.max( hi, u ); } return hi - lo; };
	return wide( one ) >= wide( one + Math.PI / 2 ) ? one : one + Math.PI / 2;

}

const MECCA = [ 21.4225, 39.8262 ];
function towardMecca( lat, lon ) {

	const r = Math.PI / 180, d = ( MECCA[ 1 ] - lon ) * r;
	return Math.atan2( Math.sin( d ) * Math.cos( MECCA[ 0 ] * r ), Math.cos( lat * r ) * Math.sin( MECCA[ 0 ] * r ) - Math.sin( lat * r ) * Math.cos( MECCA[ 0 ] * r ) * Math.cos( d ) );

}

/** How a cemetery's graves are, from its tags and where it is: 'lawn', 'war', 'slab', 'pillar', 'muslim', 'jewish', or null (none known). */
export function graveStyle( p, lat, lon ) {

	const tags = tagsOf( p ), name = `${ p[ '@name' ] ?? '' } ${ tags.name ?? '' } ${ tags[ 'name:en' ] ?? '' } ${ tags.cemetery ?? '' }`, faith = tags.religion ?? '';
	const at = ( s, n, w, e ) => lat > s && lat < n && lon > w && lon < e;
	if ( /\b(war|military|soldiers?|veterans?|commonwealth)\b|national cemetery|guerra|militair|soldaten|militaire/i.test( name ) ) return 'war';
	if ( /pet|animal/i.test( tags.animal ?? '' ) || /crematori/i.test( name ) ) return null;
	if ( faith === 'muslim' ) return 'muslim';
	if ( faith === 'jewish' ) return 'jewish';
	if ( faith === 'hindu' ) return null;
	if ( faith !== 'christian' && ( at( 24, 46, 129.6, 146 ) || at( 33, 43, 124.5, 129.7 ) || at( 18, 45, 97, 129.6 ) || at( - 9, 7.4, 103, 120 ) && /china|chinese|tionghoa/i.test( name ) ) ) return 'pillar';
	const zone = zoneOf( lat, lon );
	if ( zone.faith === 'mosque' && faith !== 'christian' ) return 'muslim';
	// Stone laid over the whole grave: France to Greece, and all of Latin America.
	if ( at( 34.5, 51.2, - 10, 30 ) && ! at( 49.9, 52, - 7, 1.5 ) || at( 49.4, 53.6, 2.5, 7.2 ) || at( - 56, 32, - 118, - 34 ) && ! at( 24.4, 32, - 106, - 60 ) || at( 5, 19.5, 116.9, 127 ) ) return 'slab';
	return 'lawn';

}

// Each kind's rows: how far apart (m), how long a piece of row is, how many different pieces there are (grounds.js), a walk after so many rows and pieces, and how near a path they come.
export const GRAVES = { lawn: { apart: 3.4, piece: 4.8, kinds: 4, rows: 9, along: 10 }, war: { apart: 3.4, piece: 4.8, kinds: 1, rows: 14, along: 14 }, slab: { apart: 3.1, piece: 4.2, kinds: 4, rows: 2, along: 9 }, pillar: { apart: 2.5, piece: 4.2, kinds: 3, rows: 2, along: 6 }, muslim: { apart: 3, piece: 4.2, kinds: 2, rows: 8, along: 9 }, jewish: { apart: 2.7, piece: 4.2, kinds: 3, rows: 8, along: 9 } };
const MOST = 9000;

/**
 * @param land the map's land use: [ kind of shape, ring (m), properties ]
 * @param free( x, y, by ) whether a spot's open: no landmark, building, road, path or water within `by` metres
 * @return [ { style, list: [ e, n (m), heading (rad), pick, ... ] } ], a piece of row each
 */
export function planGraves( land, { half, lat, lon, free = () => true } ) {

	const grounds = [];
	let whole = 0;
	for ( const [ type, ring, p ] of land ?? [] ) {

		if ( type !== 3 || p.subtype !== 'cemetery' && ! /^(cemetery|grave_yard)$/.test( p.class ?? '' ) ) continue;
		const style = graveStyle( p, lat, lon ), area = area2( ring );
		if ( ! style || area < 150 ) continue;
		grounds.push( { ring, style } );
		// (Only what's in this square, near enough.)
		const { apart, piece } = GRAVES[ style ], xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), cut = ( a, b ) => Math.max( 0, Math.min( half, b ) - Math.max( - half, a ) ) / Math.max( 1, b - a );
		whole += area * cut( Math.min( ...xs ), Math.max( ...xs ) ) * cut( Math.min( ...ys ), Math.max( ...ys ) ) * 0.72 / apart / piece;

	}

	// (More than there's room for: some of its sections are lawn still.)
	const share = Math.min( 1, MOST / Math.max( 1, whole ) ), done = [];
	for ( const { ring, style } of grounds ) {

		const { apart, piece, kinds, rows, along } = GRAVES[ style ], turn = style === 'muslim' ? towardMecca( lat, lon ) : layOf( ring ), s = Math.sin( turn ), c = Math.cos( turn ), list = [];
		let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
		for ( const [ x, y ] of ring ) { const u = x * s + y * c, v = x * c - y * s; u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v ); }
		for ( let r = Math.ceil( v0 / apart ); r * apart < v1; r ++ ) {

			if ( ( r % ( rows + 1 ) + rows + 1 ) % ( rows + 1 ) === rows ) continue;
			for ( let k = Math.ceil( u0 / piece ); k * piece < u1; k ++ ) {

				if ( ( k % ( along + 1 ) + along + 1 ) % ( along + 1 ) === along ) continue;
				const u = k * piece, v = r * apart, x = u * s + v * c, y = u * c - v * s;
				if ( x < - half || x >= half || y < - half || y >= half ) continue;
				if ( share < 1 && hash( Math.floor( u / 44 ) * 7, Math.floor( v / 38 ) * 7 ) % 1000 >= share * 1000 ) continue;
				if ( [ [ - 0.5, - 0.4 ], [ 0.5, - 0.4 ], [ 0.5, 0.4 ], [ - 0.5, 0.4 ] ].some( ( [ a, b ] ) => { const p = u + a * piece * 1.1, q = v + b * apart; return ! inside( ring, p * s + q * c, p * c - q * s ); } ) ) continue;
				if ( ! free( x, y, 1.4 ) || ! free( x + s * piece * 0.42, y + c * piece * 0.42, 1.4 ) || ! free( x - s * piece * 0.42, y - c * piece * 0.42, 1.4 ) ) continue;
				const pick = hash( x, y );
				// (Old graves: here and there a gap.)
				if ( style !== 'war' && pick % 17 === 0 ) continue;
				// (Two rows back to back look opposite ways, but where all lie one way.)
				list.push( x, y, turn + ( rows === 2 && ( r % 3 + 3 ) % 3 === 1 ? Math.PI : 0 ), pick % kinds + ( ( pick >>> 8 ) % 8 ) * 10 );

			}

		}

		if ( ! list.length ) continue;
		const same = done.find( d => d.style === style );
		if ( same ) for ( const v of list ) same.list.push( v ); else done.push( { style, list } );

	}

	return done;

}

const voltsOf = tags => Math.max( 0, ...String( tags.voltage ?? '' ).split( ';' ).map( Number ).filter( Number.isFinite ) );
const INDOORS = /indoor|underground|roof|overhead|kiosk_in/;

/**
 * @param things the map's infrastructure
 * @param free( x, y, by ) as planGraves's
 * @return null, or { parts: [ [ kind, e, n (m), heading (rad), size ] ], fences: [ [ e, n, heading, long ] ], rings: [ ring ], solids: [ [ ring, high ] ] }
 */
export function planSubstations( things, { half, free = () => true } ) {

	const here = ( x, y ) => x >= - half && x < half && y >= - half && y < half, parts = [], fences = [], rings = [], solids = [];
	const block = ( x, y, turn, long, wide, high ) => { const s = Math.sin( turn ), c = Math.cos( turn ); solids.push( [ [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ a, b ] ) => [ x + a * long / 2 * s + b * wide / 2 * c, y + a * long / 2 * c - b * wide / 2 * s ] ), high ] ); };
	const kiosk = ( x, y, turn ) => { if ( parts.length < 900 && here( x, y ) && free( x, y, 1.6 ) ) { parts.push( [ 'kiosk', x, y, turn, 1 ] ); } };
	for ( const [ type, shape, p ] of things ?? [] ) {

		if ( p.subtype !== 'power' || p.class !== 'substation' && p.class !== 'sub_station' ) continue;
		const tags = tagsOf( p );
		if ( INDOORS.test( tags.location ?? '' ) || tags.building !== undefined && tags.building !== 'no' || tags.indoor === 'yes' || tags.disused === 'yes' ) continue;
		if ( type === 1 ) { kiosk( shape[ 0 ], shape[ 1 ], hash( ...shape ) % 4 * Math.PI / 2 ); continue; }
		if ( type !== 3 ) continue;
		const area = area2( shape ), turn = layOf( shape ), s = Math.sin( turn ), c = Math.cos( turn );
		let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
		for ( const [ x, y ] of shape ) { const u = x * s + y * c, v = x * c - y * s; u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v ); }
		const spot = ( u, v ) => [ u * s + v * c, u * c - v * s ], um = ( u0 + u1 ) / 2, vm = ( v0 + v1 ) / 2;
		if ( area < 320 || v1 - v0 < 13 ) { if ( area < 900 ) kiosk( ...spot( um, vm ), turn ); continue; }
		const mid = spot( um, vm );
		if ( mid.some( v => Math.abs( v ) > half * 1.6 ) ) continue;
		rings.push( shape );
		const volts = voltsOf( tags ), size = volts >= 300000 ? 1.35 : volts >= 100000 || ! volts && area > 6000 ? 1 : 0.72, BAY = 12 * size, DEEP = 9 * size;
		// Across it, one line of kit behind another: portals with the switches between them, the transformers along one side.
		const lines = Math.max( 1, Math.floor( ( v1 - v0 - 8 ) / DEEP ) ), bays = Math.max( 1, Math.floor( ( u1 - u0 - 8 ) / BAY ) ), clear = ( u, v, a, b ) => [ [ 0, 0 ], [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].every( ( [ i, j ] ) => { const q = spot( u + i * a, v + j * b ); return inside( shape, ...q ) && free( ...q, 0.5 ); } );
		for ( let j = 0; j < lines; j ++ ) for ( let i = 0; i < bays; i ++ ) {

			const u = um + ( i - ( bays - 1 ) / 2 ) * BAY, v = vm + ( j - ( lines - 1 ) / 2 ) * DEEP, [ x, y ] = spot( u, v );
			if ( ! here( x, y ) || parts.length > 1500 ) continue;
			const kind = lines === 1 ? i % 2 ? 'switches' : 'transformer' : j === 0 ? i % 2 ? null : 'transformer' : j % 3 === 1 ? 'portal' : j % 3 === 2 ? 'switches' : 'portal';
			if ( ! kind || i % 5 === 4 && bays > 9 || j % 7 === 6 || ! clear( u, v, BAY * 0.5, DEEP * 0.46 ) ) continue;
			parts.push( [ kind, x, y, turn, size ] );
			if ( kind === 'transformer' ) block( x, y, turn, 4.4 * size, 2.2 * size, 3.1 * size );

		}

		for ( const [ a, b ] of [ [ u0 + 7, v0 + 7 ], [ u1 - 7, v1 - 7 ] ] ) if ( clear( a, b, 1, 1 ) && here( ...spot( a, b ) ) ) parts.push( [ 'mast', ...spot( a, b ), turn, size ] );
		for ( let i = 0, j = shape.length - 1; i < shape.length; j = i ++ ) {

			const [ ax, ay ] = shape[ j ], [ bx, by ] = shape[ i ], l = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, Math.round( l / 5 ) );
			for ( let k = 0; k < n && l > 0.8 && fences.length < 4000; k ++ ) { const t = ( k + 0.5 ) / n, x = ax + ( bx - ax ) * t, y = ay + ( by - ay ) * t; if ( here( x, y ) && free( x, y, 0.3 ) ) fences.push( [ x, y, Math.atan2( bx - ax, by - ay ), l / n ] ); }

		}

	}

	return parts.length + fences.length ? { parts, fences, rings, solids } : null;

}

/** ( east, north ) => whether a substation's ground is there (so no tree grows in it), or null with none. */
export function groundsTest( grounds ) {

	const rings = ( grounds?.rings ?? [] ).map( flat => { const ring = []; for ( let i = 0; i + 1 < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] ); const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ); return { ring, x0: Math.min( ...xs ) - 1, x1: Math.max( ...xs ) + 1, y0: Math.min( ...ys ) - 1, y1: Math.max( ...ys ) + 1 }; } );
	return rings.length ? ( e, n ) => rings.some( r => e > r.x0 && e < r.x1 && n > r.y0 && n < r.y1 && inside( r.ring, e, n ) ) : null;

}
