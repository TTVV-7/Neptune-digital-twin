import { BufferAttribute, BufferGeometry, Color, Group, MeshLambertMaterial } from 'three';
import { Copies, Solid } from './district.js';
import { whole } from './slices.js';
import { GUIDEWAYS, guidewayParts, bricked } from './guideway.js';

// The railways that run over the streets on a steel structure, as New York's El and Chicago's L do: place.js
// brings where their tracks run, their platforms and how many storeys up (city.el), and this works out the
// structure from that and draws it.
// - The tracks side by side share one structure: a cross girder every 15 m on two columns, which stand at the
//   kerbs where the street under it is as wide as that, and never in a street that crosses. Along it a deep
//   girder at each edge and a pair of stringers under each track.
// - The deck is open: ties with daylight between them, so the street under it lies in stripes of sun.
// - A station has its platforms where the map has them, half of each under a roof, and stairs down to the
//   sidewalk where there's room for them.
// - A track that comes down to one on the ground, or into a tunnel, comes down over 200 m between walls.
// The trains on them are metro.js's.

export const STEP = 5;	// m between a track's points
const BAY = 3;	// and points to a bay
const OVER = 6.6, CROSSED = 45, FALL = 0.06;	// the rails over a street they cross on their way down, how long a crossing may be (m), and how steeply they go on down
const CLEAR = 7.4, STOREY = 4.8;	// the rails over the street (m), and each storey more
const EDGE = 2.1;	// from an outer track's middle to the edge girder's
const PANEL = 2.4;	// one length of deck
const KERB = 0.6;	// how far in from the kerb a column stands
const RISE = 1.05;	// a platform over its rails

const STYLES = {
	newyork: { steel: 0x64796f, dark: 0x4a5a52, roof: 0x3c5245, wall: 0xc9c6b4, train: 0xc4cacd, cars: 6 },
	chicago: { steel: 0x8c8674, dark: 0x6a6557, roof: 0x5c4a3c, wall: 0xc4b99a, train: 0xc9ced1, cars: 4 },
	// (On concrete, or brick arches: guideway.js.)
	...GUIDEWAYS,
};

// ( u: the way along; right of it is ( u.n, - u.e ) )
export const side = ( p, lat, along = 0 ) => [ p.e + p.un * lat + p.ue * along, p.n - p.ue * lat + p.un * along ];
export const latOf = ( p, e, n ) => ( e - p.e ) * p.un - ( n - p.n ) * p.ue;
export const alongOf = ( p, e, n ) => ( e - p.e ) * p.ue + ( n - p.n ) * p.un;

/**
 * Where everything of it goes, without drawing it (tested in node).
 * @param el place.js's: { style, tracks: [ [ line (dm), storeys up, which ends come down (1 its start, 2 its end), its heights (dm) where they're known, null where not ] ], halls: [ ring (dm) ], bay }
 * @param at the ground's height at (east, north)
 * @param onStreet whether a spot's on a street at ground level (build.js's streetGrid): one that comes down stays clear of those it crosses
 * @returns { tracks: [ { points: [ { e, n, h, ue, un, s } ] } ], runs: [ [ section ] ], platforms, over( e, n, margin ) }
 */
export function planElevated( el, at, onStreet = null ) {

	const bay = el?.bay ?? BAY;
	const tracks = ( el?.tracks ?? [] ).map( ( [ line, level, low, heights ], id ) => {

		const raw = [], along = [ 0 ];
		for ( let i = 0; i < line.length; i += 2 ) raw.push( [ line[ i ] / 10, line[ i + 1 ] / 10 ] );
		for ( let i = 1; i < raw.length; i ++ ) along.push( along[ i - 1 ] + Math.hypot( raw[ i ][ 0 ] - raw[ i - 1 ][ 0 ], raw[ i ][ 1 ] - raw[ i - 1 ][ 1 ] ) );
		const long = along[ along.length - 1 ], count = Math.max( 1, Math.round( long / STEP ) ), points = [];
		for ( let k = 0, i = 1; k <= count; k ++ ) {

			const s = long * k / count;
			while ( i < along.length - 1 && along[ i ] < s ) i ++;
			const t = Math.min( 1, ( s - along[ i - 1 ] ) / ( along[ i ] - along[ i - 1 ] || 1 ) );
			points.push( { e: raw[ i - 1 ][ 0 ] + ( raw[ i ][ 0 ] - raw[ i - 1 ][ 0 ] ) * t, n: raw[ i - 1 ][ 1 ] + ( raw[ i ][ 1 ] - raw[ i - 1 ][ 1 ] ) * t, s, track: id, i: k, next: [], ...heights && heights[ i - 1 ] !== null && heights[ i ] !== null && { up: ( heights[ i - 1 ] + ( heights[ i ] - heights[ i - 1 ] ) * t ) / 10 } } );

		}

		points.forEach( ( p, k ) => {

			const a = points[ Math.max( 0, k - 1 ) ], b = points[ Math.min( count, k + 1 ) ], l = Math.hypot( b.e - a.e, b.n - a.n ) || 1;
			p.ue = ( b.e - a.e ) / l;
			p.un = ( b.n - a.n ) / l;
			if ( k ) { p.next.push( points[ k - 1 ] ); points[ k - 1 ].next.push( p ); }

		} );
		if ( low & 1 ) points[ 0 ].low = 0;
		if ( low & 2 ) points[ count ].low = 0;
		return { id, long, level, points };

	} ).filter( track => track.long > 4 );

	// Where they meet end to end, as one.
	const ends = tracks.flatMap( ( { points } ) => [ points[ 0 ], points[ points.length - 1 ] ] );
	for ( const a of ends ) for ( const b of ends ) if ( a !== b && ! a.next.includes( b ) && Math.hypot( a.e - b.e, a.n - b.n ) < 1 ) { a.next.push( b ); b.next.push( a ); ( a.twins ??= [] ).push( b ); ( b.twins ??= [] ).push( a ); }

	// How far each point is along from where its track comes down.
	const heads = ends.filter( p => p.low === 0 );
	for ( let k = 0; k < heads.length; k ++ ) for ( const q of heads[ k ].next ) {

		const d = heads[ k ].low + Math.hypot( q.e - heads[ k ].e, q.n - heads[ k ].n );
		if ( d < 260 && d < ( q.low ?? Infinity ) - 0.01 ) { q.low = d; heads.push( q ); }

	}

	// The heights: over the street, evened out along the track.
	const nodes = tracks.flatMap( track => track.points );
	for ( const { points, level } of tracks ) for ( const p of points ) {

		p.g = at( p.e, p.n );
		const up = CLEAR + Math.max( 0, level - 2 ) * STOREY;
		p.h = p.up ?? Math.max( p.g, 0 ) + ( p.low === undefined ? up : Math.min( up, 0.4 + p.low * 0.042 ) );

	}

	// (From one that's known they come to that no steeper than a railway can.)
	const known = nodes.filter( p => p.up !== undefined );
	if ( known.length && known.length < nodes.length ) {

		for ( const p of known ) p.off = 0;
		for ( let k = 0; k < known.length; k ++ ) for ( const q of known[ k ].next ) {

			const p = known[ k ], d = p.off + Math.hypot( q.e - p.e, q.n - p.n );
			if ( q.up !== undefined || d > 400 || d >= ( q.off ?? Infinity ) - 0.01 ) continue;
			q.off = d;
			q.from = p.from ?? p.up;
			known.push( q );

		}

		for ( const p of known ) if ( p.up === undefined ) p.h = Math.min( p.from + p.off * 0.045, Math.max( p.from - p.off * 0.045, p.h ) );

	}

	for ( let round = 0; round < 60; round ++ ) {

		for ( const p of nodes ) p.to = p.up ?? ( p.low === 0 ? p.h : ( p.h + p.next.reduce( ( sum, q ) => sum + q.h, 0 ) / p.next.length ) / 2 );
		for ( const p of nodes ) p.h = p.to;

	}

	for ( const p of ends ) if ( p.twins ) { const all = [ p, ...p.twins ], h = all.reduce( ( sum, q ) => sum + q.h, 0 ) / all.length; for ( const q of all ) q.h = h; }

	// Coming down, they stay clear of the streets they cross (along the middle of one, they may land in it).
	const held = [];
	if ( onStreet && heads.length ) for ( const { points } of tracks ) for ( let k = 0, from = - 1; k <= points.length; k ++ ) {

		const p = points[ k ], on = !! p && [ - 1.6, 1.6 ].some( lat => onStreet( ...side( p, lat ) ) );
		if ( on && from < 0 ) from = k;
		if ( on || from < 0 ) continue;
		const cross = points.slice( Math.max( 0, from - 1 ), k + 1 );
		from = - 1;
		if ( cross.length * STEP > CROSSED ) continue;
		for ( const q of cross ) if ( q.h < Math.max( q.g, 0 ) + OVER ) { q.h = Math.max( q.g, 0 ) + OVER; held.push( q ); }

	}

	for ( let k = 0; k < held.length; k ++ ) for ( const q of held[ k ].next ) {

		const h = held[ k ].h - FALL * Math.hypot( q.e - held[ k ].e, q.n - held[ k ].n );
		if ( q.h < h - 0.01 ) { q.h = h; held.push( q ); }

	}

	// The points by where they are.
	const CELL = 24, grid = new Map(), cellOf = ( e, n ) => `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
	const file = ( map, e, n, what ) => { const key = cellOf( e, n ); if ( ! map.has( key ) ) map.set( key, [] ); map.get( key ).push( what ); };
	const about = ( map, e, n ) => { const found = []; for ( let x = - 1; x <= 1; x ++ ) for ( let y = - 1; y <= 1; y ++ ) found.push( ...map.get( `${ Math.floor( e / CELL ) + x },${ Math.floor( n / CELL ) + y }` ) ?? [] ); return found; };
	for ( const p of nodes ) file( grid, p.e, p.n, p );
	const byId = new Map( tracks.map( track => [ track.id, track ] ) );

	// The tracks side by side at a point: { track: [ how far to its right, height ] }, no gap over 6.5 m.
	const abreast = p => {

		const found = new Map( [ [ p.track, [ 0, p.h ] ] ] );
		for ( const q of about( grid, p.e, p.n ) ) {

			if ( q.track === p.track ) continue;
			const r = byId.get( q.track ).points[ q.i + 1 ];
			if ( ! r || Math.abs( q.ue * p.ue + q.un * p.un ) < 0.85 || Math.abs( q.h - p.h ) > 2 ) continue;
			const a = alongOf( p, q.e, q.n ), b = alongOf( p, r.e, r.n );
			if ( a * b > 0 || a === b ) continue;
			const t = a / ( a - b ), lat = latOf( p, q.e + ( r.e - q.e ) * t, q.n + ( r.n - q.n ) * t );
			if ( Math.abs( lat ) < Math.abs( found.get( q.track )?.[ 0 ] ?? 22 ) ) found.set( q.track, [ lat, q.h + ( r.h - q.h ) * t ] );

		}

		const row = [ ...found ].sort( ( a, b ) => a[ 1 ][ 0 ] - b[ 1 ][ 0 ] );
		let i = row.findIndex( ( [ id ] ) => id === p.track ), j = i;
		while ( i > 0 && row[ i ][ 1 ][ 0 ] - row[ i - 1 ][ 1 ][ 0 ] < 6.5 ) i --;
		while ( j < row.length - 1 && row[ j + 1 ][ 1 ][ 0 ] - row[ j ][ 1 ][ 0 ] < 6.5 ) j ++;
		return new Map( row.slice( i, j + 1 ) );

	};

	// The structure: along the longest track, then along whichever the ones before don't carry.
	const runs = [], sections = new Map();
	const carried = p => about( sections, p.e, p.n ).some( s => Math.abs( s.h - p.h ) < 2.5 && Math.abs( s.ue * p.ue + s.un * p.un ) > 0.8 && Math.abs( alongOf( s, p.e, p.n ) ) < STEP * bay * 0.62 && latOf( s, p.e, p.n ) > s.lo - 1.2 && latOf( s, p.e, p.n ) < s.hi + 1.2 );
	const sectionAt = ( p, hung ) => {

		const offs = hung ? new Map( [ [ p.track, [ 0, p.h ] ] ] ) : abreast( p ), all = [ ...offs.values() ];
		return { e: p.e, n: p.n, ue: p.ue, un: p.un, g: p.g, h: all.reduce( ( sum, [ , h ] ) => sum + h, 0 ) / all.length, lo: Math.min( ...all.map( ( [ lat ] ) => lat ) ), hi: Math.max( ...all.map( ( [ lat ] ) => lat ) ), offs, hung, low: p.low };

	};
	for ( const { points } of [ ...tracks ].sort( ( a, b ) => b.long - a.long ) ) {

		let run = [], before = null;
		const done = () => { if ( run.length > 1 ) { runs.push( run ); for ( const s of run ) if ( ! s.hung ) file( sections, s.e, s.n, s ); } run = []; };
		for ( let k = 0; ; k = Math.min( points.length - 1, k + bay ) ) {

			const p = points[ k ];
			if ( carried( p ) ) { if ( run.length ) run.push( sectionAt( p, true ) ); done(); before = p; }
			else { if ( ! run.length && before ) run.push( sectionAt( before, true ) ); run.push( sectionAt( p, false ) ); }
			if ( k === points.length - 1 ) break;

		}

		done();

	}

	// The platforms: along the track each lies by, from edge to edge every 5 m.
	const platforms = [];
	for ( const flat of el?.halls ?? [] ) {

		const ring = [];
		for ( let i = 0; i < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
		const cx = ring.reduce( ( sum, p ) => sum + p[ 0 ], 0 ) / ring.length, cy = ring.reduce( ( sum, p ) => sum + p[ 1 ], 0 ) / ring.length;
		const reach = Math.max( ...ring.map( ( [ x, y ] ) => Math.hypot( x - cx, y - cy ) ) ) + 10;
		let best = null;
		for ( const track of tracks ) {

			const strip = [];
			for ( const p of track.points ) {

				if ( Math.hypot( p.e - cx, p.n - cy ) > reach ) continue;
				const cuts = [];
				for ( let i = 0; i < ring.length; i ++ ) {

					const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ ( i + 1 ) % ring.length ], a = alongOf( p, ax, ay ), b = alongOf( p, bx, by );
					if ( a > 0 !== b > 0 ) { const t = a / ( a - b ); cuts.push( latOf( p, ax + ( bx - ax ) * t, ay + ( by - ay ) * t ) ); }

				}

				if ( cuts.length < 2 ) continue;
				cuts.sort( ( a, b ) => a - b );
				const lo = cuts[ 0 ], hi = cuts[ cuts.length - 1 ], sign = lo + hi > 0 ? 1 : - 1, near = sign > 0 ? lo : - hi, far = sign > 0 ? hi : - lo;
				if ( near < 4.5 && far > 2.4 ) strip.push( { ...p, sign, near, far } );

			}

			const mostly = strip.filter( p => p.sign > 0 ).length * 2 > strip.length ? 1 : - 1, kept = strip.filter( p => p.sign === mostly );
			const gap = kept.reduce( ( sum, p ) => sum + Math.abs( p.near - 1.6 ), 0 ) / ( kept.length || 1 ), worth = kept.length - gap * 3;
			if ( kept.length > 5 && ( ! best || worth > best.worth ) ) best = { track: track.id, sign: mostly, strip: kept, worth };

		}

		if ( ! best ) continue;
		// (Its far edge evened out; nothing wider than a platform is. Whether a track runs beyond it too.)
		const { strip, sign } = best;
		const wide = Math.max( 4.2, Math.min( 8.5, strip.map( p => p.far ).sort( ( a, b ) => a - b )[ strip.length >> 1 ] ) );
		const mid = strip[ strip.length >> 1 ], lats = [ ...abreast( mid ).values() ].map( ( [ lat ] ) => lat * sign ).filter( lat => lat > wide - 1 );
		if ( platforms.some( p => p.strip.some( q => Math.hypot( ...side( q, p.sign * ( 1.6 + p.wide ) / 2 ).map( ( v, i ) => v - side( mid, sign * ( 1.6 + wide ) / 2 )[ i ] ) ) < 2.5 ) ) ) continue;
		platforms.push( { track: best.track, sign, strip, near: 1.6, wide: lats.length ? Math.max( 4, Math.min( ...lats ) - 1.6 ) : wide, island: lats.length > 0 } );

	}

	const over = ( e, n, margin = 1 ) => about( grid, e, n ).some( p => ( p.low === undefined || p.low < 40 ) && Math.abs( alongOf( p, e, n ) ) < STEP * 0.7 && Math.abs( latOf( p, e, n ) ) < EDGE + 0.9 + margin );
	return { style: el?.style, tracks, runs, platforms, over, carried: el?.carried };

}

/**
 * What metro.js runs its trains on: the tracks and where they stop.
 * @param plan planElevated()'s
 */
export const elevatedRails = plan => ( {
	tracks: plan.tracks.map( ( { points } ) => [ points.flatMap( p => [ p.e * 10, p.n * 10 ] ), points.map( p => p.h * 10 ) ] ),
	halls: plan.platforms.map( ( { strip } ) => { const p = strip[ strip.length >> 1 ]; return { line: [ p.e * 10, p.n * 10 ], y: [ p.h * 10 ] }; } ),
} );
export const elevatedTrains = plan => { const { train, trains = [ train ], cars } = STYLES[ plan.style ] ?? STYLES.newyork; return { liveries: trains, form: [ [ 'subwayend', false ], ...Array.from( { length: cars - 2 }, () => [ 'subwaycar', false ] ), [ 'subwayend', true ] ], lit: 0.25, name: 'elevated-train' }; };

// One length of deck: ties, rails, a guard timber and the third rail's cover. Its rails' tops on y = 0, along z.
// (On a guideway's own floor there are only the rails, on their pads.)
const panels = {};
export function deckPanel( slab = false ) {

	if ( panels[ slab ] ) return panels[ slab ];
	const position = [], normal = [], color = [], c = new Color();
	const box = ( x0, x1, y0, y1, z0, z1, hex, ends ) => {

		const faces = [
			[ [ x0, y1, z0 ], [ x0, y1, z1 ], [ x1, y1, z1 ], [ x1, y1, z0 ], [ 0, 1, 0 ], 1 ], [ [ x0, y0, z0 ], [ x1, y0, z0 ], [ x1, y0, z1 ], [ x0, y0, z1 ], [ 0, - 1, 0 ], 0.7 ],
			[ [ x1, y0, z0 ], [ x1, y1, z0 ], [ x1, y1, z1 ], [ x1, y0, z1 ], [ 1, 0, 0 ], 0.9 ], [ [ x0, y0, z0 ], [ x0, y0, z1 ], [ x0, y1, z1 ], [ x0, y1, z0 ], [ - 1, 0, 0 ], 0.9 ],
			...ends ? [ [ [ x0, y0, z1 ], [ x1, y0, z1 ], [ x1, y1, z1 ], [ x0, y1, z1 ], [ 0, 0, 1 ], 0.9 ], [ [ x0, y0, z0 ], [ x0, y1, z0 ], [ x1, y1, z0 ], [ x1, y0, z0 ], [ 0, 0, - 1 ], 0.9 ] ] : [],
		];
		for ( const [ p, q, r, s, face, shade ] of faces ) for ( const corner of [ p, q, r, p, r, s ] ) { position.push( ...corner ); normal.push( ...face ); c.setHex( hex ).multiplyScalar( shade ); color.push( c.r * 255, c.g * 255, c.b * 255 ); }

	};

	if ( slab ) for ( const x of [ - 0.92, 0.51 ] ) box( x, x + 0.41, - 0.3, - 0.16, - PANEL / 2, PANEL / 2, 0xa9a69c, false );
	else for ( let k = 0; k < 4; k ++ ) box( - 1.35, 1.35, - 0.38, - 0.16, - 1.01 + k * 0.6, - 0.79 + k * 0.6, k % 2 ? 0x63574a : 0x574c41, true );
	for ( const x of [ - 0.75, 0.68 ] ) box( x, x + 0.07, - 0.16, 0, - PANEL / 2, PANEL / 2, 0x7d7468, false );
	if ( ! slab ) box( 1.12, 1.27, - 0.16, - 0.02, - PANEL / 2, PANEL / 2, 0x6a5d4d, false );
	if ( ! slab ) box( - 1.34, - 1.12, - 0.02, 0.06, - PANEL / 2, PANEL / 2, 0x9c8a62, false );
	const panel = panels[ slab ] = new BufferGeometry();
	panel.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	panel.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	panel.setAttribute( 'color', new BufferAttribute( new Uint8Array( color ), 3, true ) );
	return panel;

}

/**
 * @param plan planElevated()'s
 * @param at the ground's height at (east, north)
 * @param built whether a spot's in a building; roadsNear whether it's on a street; nearestRoad build.js's roadIndex
 */
export const buildElevated = ( ...args ) => whole( elevatedParts( ...args ) );

// The same, a part at a time (slices.js).
export function* elevatedParts( plan, at, { built = () => false, roadsNear = () => false, nearestRoad = () => null, sheltered = () => false } = {} ) {

	const group = new Group(), cells = [], style = STYLES[ plan.style ] ?? STYLES.newyork, { steel, dark } = style;
	group.name = 'elevated';
	// (A mesh every 120 m, to be sent and culled a piece at a time.)
	const solids = new Map(), posts = [], count = { bents: 0, columns: 0, platforms: 0, stairs: 0, metres: 0 };
	let solid;
	const at120 = ( e, n ) => { const key = `${ Math.floor( e / 120 ) },${ Math.floor( n / 120 ) }`; if ( ! solids.has( key ) ) solids.set( key, new Solid() ); solid = solids.get( key ); };

	// A beam between two spots ([ east, north, its middle's height ]), wide across and deep up.
	const beam = ( a, b, wide, deep, hex, bottom = true ) => {

		const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], flat = Math.hypot( dx, dy ) || 1e-6, sx = - dy / flat * wide / 2, sy = dx / flat * wide / 2, d = deep / 2;
		const P = ( p, s, h ) => [ - ( p[ 0 ] + sx * s ), p[ 2 ] + h * d, p[ 1 ] + sy * s ], ox = sx / wide * 2, oy = sy / wide * 2;
		solid.quad( P( a, - 1, 1 ), P( b, - 1, 1 ), P( b, 1, 1 ), P( a, 1, 1 ), [ 0, 1, 0 ], hex );
		if ( bottom ) solid.quad( P( a, - 1, - 1 ), P( b, - 1, - 1 ), P( b, 1, - 1 ), P( a, 1, - 1 ), [ 0, - 1, 0 ], hex, 0.8 );
		solid.quad( P( a, 1, - 1 ), P( b, 1, - 1 ), P( b, 1, 1 ), P( a, 1, 1 ), [ - ox, 0, oy ], hex, 0.95 );
		solid.quad( P( a, - 1, - 1 ), P( b, - 1, - 1 ), P( b, - 1, 1 ), P( a, - 1, 1 ), [ ox, 0, - oy ], hex, 0.95 );

	};

	// A sheet between two spots, from one height to another, seen from both sides.
	const sheet = ( a, b, y0a, y1a, y0b, y1b, hex, shade = 1 ) => {

		const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], l = Math.hypot( dx, dy ) || 1e-6, corners = [ [ - a[ 0 ], y0a, a[ 1 ] ], [ - b[ 0 ], y0b, b[ 1 ] ], [ - b[ 0 ], y1b, b[ 1 ] ], [ - a[ 0 ], y1a, a[ 1 ] ] ];
		solid.quad( ...corners, [ dy / l, 0, dx / l ], hex, shade );
		solid.quad( ...corners, [ - dy / l, 0, - dx / l ], hex, shade );

	};

	// A floor: four spots round it with their heights, seen from above and from below.
	const floor = ( a, b, c, d, hex, under = 0.7 ) => {

		const corners = [ a, b, c, d ].map( p => [ - p[ 0 ], p[ 2 ], p[ 1 ] ] );
		solid.quad( ...corners, [ 0, 1, 0 ], hex );
		if ( under ) solid.quad( ...corners, [ 0, - 1, 0 ], hex, under );

	};

	const ground = ( e, n ) => { const g = at( e, n ); return g < 0.1 ? - 1.5 : g; };
	const up = ( p, lat, y, along = 0 ) => [ ...side( p, lat, along ), y ];
	// Whether a platform lies along that side there.
	const platformBy = ( e, n ) => plan.platforms.some( ( { strip, sign, wide } ) => strip.some( p => Math.abs( alongOf( p, e, n ) ) < STEP * 0.8 && latOf( p, e, n ) * sign > 0 && latOf( p, e, n ) * sign < wide + 1.5 ) );

	const column = ( e, n, top, s ) => {

		const g = ground( e, n ), dir = { x: s.ue, y: s.un };
		for ( const k of [ - 1, 1 ] ) solid.box( e + s.ue * 0.19 * k, n + s.un * 0.19 * k, g - 0.4, top, dir, 0.03, 0.22, steel );
		solid.box( e, n, g - 0.4, top, dir, 0.17, 0.03, dark );
		solid.box( e, n, g - 0.4, g + 0.62, dir, 0.4, 0.4, 0x9a9992 );
		posts.push( { e, n, y: g, r: 0.42 } );
		count.columns ++;

	};

	if ( style.guideway ) yield* guidewayParts( plan, style, EDGE, { solid: () => solid, move: at120, sheet, floor, ground, side, up, latOf, platformBy, posts, count, built, roadsNear, nearestRoad, sheltered } );
	else for ( const run of plan.runs ) {

		for ( const [ k, b ] of run.entries() ) {

			at120( b.e, b.n );
			yield;
			const low = b.h - Math.max( b.g, 0 ) < 3.4;
			if ( ! b.hung && ! low ) bent( b, k > 0 ? run[ k - 1 ] : null );
			if ( ! k ) continue;
			const a = run[ k - 1 ], A = ( lat, y ) => up( a, lat, a.h + y ), B = ( lat, y ) => up( b, lat, b.h + y );
			count.metres += Math.hypot( b.e - a.e, b.n - a.n );
			if ( low || a.h - Math.max( a.g, 0 ) < 3.4 ) {

				// Coming down: between walls, on a bed of ballast.
				for ( const [ la, lb ] of [ [ a.lo - EDGE, b.lo - EDGE ], [ a.hi + EDGE, b.hi + EDGE ] ] ) { const p = A( la, 0 ), q = B( lb, 0 ); sheet( p, q, ground( p[ 0 ], p[ 1 ] ) - 0.4, a.h + 0.5, ground( q[ 0 ], q[ 1 ] ) - 0.4, b.h + 0.5, 0xa5a29a, 0.95 ); }
				floor( A( a.lo - EDGE, - 0.4 ), A( a.hi + EDGE, - 0.4 ), B( b.hi + EDGE, - 0.4 ), B( b.lo - EDGE, - 0.4 ), 0x7a756c, 0 );
				continue;

			}

			for ( const [ sign, la, lb ] of [ [ - 1, a.lo - EDGE, b.lo - EDGE ], [ 1, a.hi + EDGE, b.hi + EDGE ] ] ) {

				// The edge girder: a deep plate with stiffeners up it, its flanges top and bottom.
				const p = A( la, 0 ), q = B( lb, 0 );
				sheet( p, q, a.h - 1.5, a.h - 0.02, b.h - 1.5, b.h - 0.02, steel );
				beam( A( la, - 1.5 ), B( lb, - 1.5 ), 0.42, 0.08, steel );
				beam( A( la, 0 ), B( lb, 0 ), 0.36, 0.06, steel );
				for ( let j = 0; j < 6; j ++ ) {

					const t = ( j + 0.5 ) / 6, e = p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, n = p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t, h = a.h + ( b.h - a.h ) * t;
					sheet( [ e, n ], [ e + b.un * 0.17 * sign, n - b.ue * 0.17 * sign ], h - 1.46, h - 0.03, h - 1.46, h - 0.03, steel, 0.9 );

				}

				// A walkway outside it, unless there's a platform.
				if ( platformBy( ( p[ 0 ] + q[ 0 ] ) / 2 + b.un * sign, ( p[ 1 ] + q[ 1 ] ) / 2 - b.ue * sign ) ) continue;
				floor( A( la, 0.03 ), A( la + 0.85 * sign, 0.03 ), B( lb + 0.85 * sign, 0.03 ), B( lb, 0.03 ), 0x6e6457 );
				for ( const y of [ 0.55, 1.08 ] ) beam( A( la + 0.82 * sign, y ), B( lb + 0.82 * sign, y ), 0.05, 0.05, dark, false );
				for ( let j = 0; j < 5; j ++ ) { const t = j / 5, r = A( la + 0.82 * sign, 0 ), s = B( lb + 0.82 * sign, 0 ); solid.box( r[ 0 ] + ( s[ 0 ] - r[ 0 ] ) * t, r[ 1 ] + ( s[ 1 ] - r[ 1 ] ) * t, r[ 2 ] + ( s[ 2 ] - r[ 2 ] ) * t, r[ 2 ] + ( s[ 2 ] - r[ 2 ] ) * t + 1.08, { x: b.ue, y: b.un }, 0.025, 0.025, dark ); }

			}

			// A pair of stringers under each track, floor beams across under them, and a cross brace.
			for ( const [ id, [ lb, hb ] ] of b.offs ) {

				const was = a.offs.get( id );
				if ( was ) for ( const s of [ - 0.72, 0.72 ] ) beam( up( a, was[ 0 ] + s, was[ 1 ] - 0.68 ), up( b, lb + s, hb - 0.68 ), 0.26, 0.58, dark );

			}

			for ( const t of [ 1 / 3, 2 / 3 ] ) {

				const mix = ( la, lb, y ) => { const p = A( la, y ), q = B( lb, y ); return p.map( ( v, i ) => v + ( q[ i ] - v ) * t ); };
				beam( mix( a.lo - EDGE, b.lo - EDGE, - 1.15 ), mix( a.hi + EDGE, b.hi + EDGE, - 1.15 ), 0.24, 0.42, dark );

			}

			beam( A( a.lo - EDGE, - 1.42 ), B( b.hi + EDGE, - 1.42 ), 0.16, 0.05, dark );
			beam( A( a.hi + EDGE, - 1.42 ), B( b.lo - EDGE, - 1.42 ), 0.16, 0.05, dark );

		}

	}

	// A cross girder and its two columns, moved along a little where a street crosses there.
	function bent( s ) {

		for ( const shift of [ 0, 3, - 3, 5.5, - 5.5 ] ) {

			const p = { ...s, e: s.e + s.ue * shift, n: s.n + s.un * shift }, eL = s.lo - EDGE + 0.1, eR = s.hi + EDGE - 0.1, middle = side( p, ( eL + eR ) / 2 );
			let cL = eL, cR = eR, inStreet = null;
			const road = nearestRoad( ...middle, 14 );
			if ( road && Math.abs( road[ 3 ] * s.ue + road[ 4 ] * s.un ) > 0.93 * Math.hypot( road[ 3 ], road[ 4 ] ) ) {

				// (At the kerbs, if the structure's as wide as the street, near enough; under its edges if not.)
				const ro = latOf( p, road[ 0 ], road[ 1 ] ), kL = ro - road[ 2 ] / 2 - KERB, kR = ro + road[ 2 ] / 2 + KERB;
				if ( kL > eL - 4.5 && kL < s.lo + 1.5 ) cL = kL; else inStreet = road;
				if ( kR < eR + 4.5 && kR > s.hi - 1.5 ) cR = kR; else inStreet = road;

			}

			const spots = [ cL, cR ].map( lat => side( p, lat ) ).map( ( [ e, n ] ) => {

				if ( built( e, n ) ) return 'in';
				if ( ! roadsNear( e, n, 0.2 ) ) return 'ok';
				const by = inStreet && nearestRoad( e, n, 16 );
				return by && Math.abs( by[ 3 ] * s.ue + by[ 4 ] * s.un ) > 0.93 * Math.hypot( by[ 3 ], by[ 4 ] ) && ! crossing( e, n, s ) ? 'ok' : 'no';

			} );
			if ( spots.includes( 'no' ) || ! spots.includes( 'ok' ) ) continue;
			const l = Math.min( cL, eL ) - 0.25, r = Math.max( cR, eR ) + 0.25, top = s.h - 1.52, y = top - 0.55;
			sheet( side( p, l ), side( p, r ), top - 1.05, top, top - 1.05, top, steel );
			for ( const h of [ top - 1.05, top ] ) beam( up( p, l, h ), up( p, r, h ), 0.46, 0.08, steel );
			for ( let lat = l + 1.3; lat < r - 1; lat += 1.7 ) { const [ e, n ] = side( p, lat ); solid.box( e, n, y - 0.48, y + 0.5, { x: s.ue, y: s.un }, 0.17, 0.025, steel ); }
			for ( const [ i, lat ] of [ cL, cR ].entries() ) {

				if ( spots[ i ] !== 'ok' ) continue;
				const [ e, n ] = side( p, lat ), inward = i ? - 1 : 1;
				column( e, n, top - 1.05, s );
				// (A curved plate in the corner.)
				const w = 1.25, corner = [ [ 0.2, - 1.05 ], [ w, - 1.05 ], [ w * 0.52, - 1.4 ], [ 0.2, - 2.35 ] ].map( ( [ out, h ] ) => { const [ x, z ] = side( p, lat + inward * out ); return [ - x, top + h, z ]; } );
				for ( const f of [ 1, - 1 ] ) solid.quad( ...corner, [ - s.ue * f, 0, s.un * f ], steel, 0.95 );

			}

			count.bents ++;
			return;

		}

	}

	// Whether a street that crosses this one runs through a spot.
	function crossing( e, n, s ) {

		for ( const k of [ - 7, 7 ] ) {

			const by = nearestRoad( e + s.un * k, n - s.ue * k, 5 );
			if ( by && Math.abs( by[ 3 ] * s.ue + by[ 4 ] * s.un ) < 0.8 * Math.hypot( by[ 3 ], by[ 4 ] ) && Math.abs( alongOf( { e, n, ue: s.ue, un: s.un }, by[ 0 ], by[ 1 ] ) ) < by[ 2 ] / 2 + 0.5 ) return true;

		}

		return false;

	}

	for ( const { strip, sign, near, wide, island } of plan.platforms ) {

		count.platforms ++;
		const last = strip.length - 1;
		for ( let k = 0; k < last; k ++ ) {

			const a = strip[ k ], b = strip[ k + 1 ], t = ( k + 0.5 ) / last, y = RISE;
			if ( Math.hypot( a.e - b.e, a.n - b.n ) > STEP * 2.5 ) continue;
			at120( a.e, a.n );
			yield;
			// (Under a station's own great roof it needs none, nor a screen: sheds.js.)
			const indoors = sheltered( ...side( a, sign * ( near + wide ) / 2 ) );
			const A = ( lat, h ) => up( a, sign * lat, a.h + h ), B = ( lat, h ) => up( b, sign * lat, b.h + h );
			// The slab, its yellow edge, and what carries it (in a station the floor does, its sides go down to that).
			const under = indoors ? - 0.5 : y - 0.32;
			floor( A( near, y ), A( wide, y ), B( wide, y ), B( near, y ), 0xaeaba1 );
			for ( const [ p, q ] of island ? [ [ near, near + 0.55 ], [ wide, wide - 0.55 ] ] : [ [ near, near + 0.55 ] ] ) floor( A( p + 0.01, y + 0.015 ), A( q, y + 0.015 ), B( q, y + 0.015 ), B( p + 0.01, y + 0.015 ), 0xd9ab25, 0 );
			for ( const lat of [ near, wide ] ) sheet( A( lat, 0 ), B( lat, 0 ), a.h + under, a.h + y, b.h + under, b.h + y, lat === near ? 0x8f8c84 : steel );
			if ( ! indoors ) beam( A( Math.min( near, 1 ), y - 0.6 ), A( wide, y - 0.6 ), 0.2, 0.5, dark );
			if ( ! indoors ) sheet( A( 2.2, 0 ), A( wide, 0 ), a.h - 1.3, a.h + y - 0.6, a.h + y - 0.9, a.h + y - 0.6, steel, 0.9 );
			if ( ! island && ! indoors ) {

				// Behind it a windscreen, or at its ends a railing.
				if ( t > 0.12 && t < 0.88 ) {

					sheet( A( wide - 0.06, 0 ), B( wide - 0.06, 0 ), a.h + y, a.h + y + 1.1, b.h + y, b.h + y + 1.1, steel );
					sheet( A( wide - 0.06, 0 ), B( wide - 0.06, 0 ), a.h + y + 1.1, a.h + y + 2.35, b.h + y + 1.1, b.h + y + 2.35, style.wall, 0.95 );
					beam( A( wide - 0.06, y + 2.38 ), B( wide - 0.06, y + 2.38 ), 0.12, 0.08, dark, false );
					if ( k % 3 === 1 ) for ( const lat of [ wide - 0.12, wide + 0.02 ] ) {

						// The station's name: black, a white line along the top.
						const from = A( lat, 0 ), to = B( lat, 0 ), cut = f => from.map( ( v, i ) => v + ( to[ i ] - v ) * f );
						sheet( cut( 0.12 ), cut( 0.88 ), a.h + y + 1.42, a.h + y + 1.98, b.h + y + 1.42, b.h + y + 1.98, 0x16171a );
						sheet( cut( 0.12 ), cut( 0.88 ), a.h + y + 1.9, a.h + y + 1.94, b.h + y + 1.9, b.h + y + 1.94, 0xf1f1ee );

					}

				} else for ( const h of [ 0.55, 1.1 ] ) beam( A( wide - 0.05, y + h ), B( wide - 0.05, y + h ), 0.05, 0.05, dark, false );
				const [ e, n ] = A( wide - 0.06, 0 );
				solid.box( e, n, a.h + y, a.h + y + ( t > 0.12 && t < 0.88 ? 2.4 : 1.1 ), { x: a.ue, y: a.un }, 0.05, 0.05, dark );

			}

			if ( t < 0.2 || t > 0.8 || indoors ) continue;
			// The roof over its middle, on a post every 5 m.
			const inner = near + 0.25, outer = wide + ( island ? - 0.25 : 0.35 ), middle = island ? ( near + wide ) / 2 : wide - 0.9;
			floor( A( inner, y + 3.35 ), A( outer, y + 3.05 ), B( outer, y + 3.05 ), B( inner, y + 3.35 ), style.roof, 0.85 );
			sheet( A( inner, 0 ), B( inner, 0 ), a.h + y + 3.1, a.h + y + 3.38, b.h + y + 3.1, b.h + y + 3.38, style.roof );
			beam( A( inner, y + 3.18 ), A( outer, y + 2.95 ), 0.12, 0.16, dark );
			const [ e, n ] = A( middle, 0 );
			solid.box( e, n, a.h + y, a.h + y + 3.1, { x: a.ue, y: a.un }, 0.08, 0.08, dark );

		}

		if ( ! island ) stairs( { strip, sign, near, wide } );

	}

	// Down to the sidewalk from a platform's far side, one or two of them, where there's room.
	function stairs( { strip, sign, near, wide } ) {

		const made = new Set();
		for ( const f of [ 0.25, 0.75, 0.4, 0.6, 0.1, 0.9 ] ) for ( const way of f < 0.5 ? [ 1, - 1 ] : [ - 1, 1 ] ) {

			// (One in each half of it.)
			if ( made.has( f < 0.5 ) ) continue;
			const top = strip[ Math.round( f * ( strip.length - 1 ) ) ], y = top.h + RISE, road = nearestRoad( top.e, top.n, 16 );
			const kerb = road ? sign * latOf( top, road[ 0 ], road[ 1 ] ) + road[ 2 ] / 2 : 0, lat = Math.max( wide + 1.05, kerb + 1.5 );
			if ( lat > wide + 5 || sheltered( ...side( top, sign * ( near + wide ) / 2 ) ) ) continue;
			const spot = ( along, out = 0 ) => side( top, sign * ( lat + out ), along * way );
			const long = ( y - at( ...spot( 13 ) ) ) * 1.62;
			let clear = true;
			for ( let s = - 0.8; clear && s < long + 1; s += 1.4 ) for ( const out of [ - 0.8, 0.8 ] ) if ( built( ...spot( s, out ) ) || s > long * 0.55 && roadsNear( ...spot( s, out ), 0 ) ) clear = false;
			if ( ! clear ) continue;
			at120( top.e, top.n );
			// The landing out to it, and the flight: treads, a parapet each side, a roof that comes down with it.
			const foot = at( ...spot( long ) ), P = ( along, out, h ) => [ ...spot( along, out ), h ];
			floor( [ ...side( top, sign * ( wide - 0.1 ), - 1.7 * way ), y ], [ ...side( top, sign * ( wide - 0.1 ), 0 ), y ], P( 0, 0.85, y ), P( - 1.7, 0.85, y ), 0x8d8a82 );
			sheet( P( - 1.7, 0.85 ), P( 0, 0.85 ), y - 0.3, y + 1.15, y - 0.3, y + 1.15, steel );
			sheet( [ ...side( top, sign * wide, - 1.7 * way ) ], P( - 1.7, 0.85 ), y - 0.3, y + 1.15, y - 0.3, y + 1.15, steel );
			const steps = Math.max( 6, Math.round( ( y - foot ) / 0.36 ) );
			for ( let i = 0; i < steps; i ++ ) {

				const s0 = long * i / steps, s1 = long * ( i + 1 ) / steps, h0 = y + ( foot - y ) * ( i + 1 ) / steps, h1 = h0 + ( y - foot ) / steps;
				floor( P( s0, - 0.8, h0 ), P( s0, 0.8, h0 ), P( s1, 0.8, h0 ), P( s1, - 0.8, h0 ), 0x7f7c75, 0.6 );
				sheet( P( s0, - 0.8 ), P( s0, 0.8 ), h0, h1, h0, h1, 0x6d6a63 );

			}

			for ( const out of [ - 0.85, 0.85 ] ) {

				sheet( P( 0, out ), P( long, out ), y - 0.45, y + 1.1, foot - 0.1, foot + 1.1, steel );
				beam( P( 0, out, y + 1.12 ), P( long, out, foot + 1.12 ), 0.1, 0.07, dark, false );
				for ( const t of [ 0.02, 0.34, 0.66, 0.96 ] ) { const h = y + ( foot - y ) * t, [ e, n ] = spot( long * t, out ); solid.box( e, n, h, h + 2.45, { x: top.ue, y: top.un }, 0.045, 0.045, dark ); }

			}

			floor( P( - 1.7, - 1.05, y + 2.62 ), P( - 1.7, 1.05, y + 2.62 ), P( 0, 1.05, y + 2.62 ), P( 0, - 1.05, y + 2.62 ), style.roof, 0.85 );
			floor( P( 0, - 1.05, y + 2.62 ), P( 0, 1.05, y + 2.62 ), P( long, 1.05, foot + 2.62 ), P( long, - 1.05, foot + 2.62 ), style.roof, 0.85 );
			for ( const out of [ - 1.05, 1.05 ] ) sheet( P( 0, out ), P( long, out ), y + 2.42, y + 2.66, foot + 2.42, foot + 2.66, dark );
			// (Over its foot, the sign: black with a green lamp each side.)
			sheet( P( long + 0.02, - 1.05 ), P( long + 0.02, 1.05 ), foot + 2.2, foot + 2.75, foot + 2.2, foot + 2.75, 0x16171a );
			for ( const out of [ - 0.95, 0.95 ] ) { const [ e, n ] = spot( long, out ); solid.box( e, n, foot + 1.1, foot + 1.75, { x: top.ue, y: top.un }, 0.05, 0.05, dark ); solid.shell( e, n, foot + 1.72, foot + 1.88, 0.1, 0.17, 0x2f8f56, 8 ); solid.shell( e, n, foot + 1.88, foot + 2.06, 0.17, 0.06, 0x37a865, 8 ); }
			for ( const t of [ 0.12, 0.5 ] ) for ( const out of [ - 0.85, 0.85 ] ) { const [ e, n ] = spot( long * t, out ), h = y + ( foot - y ) * t - 0.4; if ( ! roadsNear( e, n, 0 ) ) { solid.box( e, n, ground( e, n ) - 0.3, h, { x: top.ue, y: top.un }, 0.09, 0.09, steel ); posts.push( { e, n, y: ground( e, n ), r: 0.15 } ); } }
			for ( const t of [ 0.72, 0.82, 0.92, 0.99 ] ) { const [ e, n ] = spot( long * t ); posts.push( { e, n, y: foot, r: 0.85 } ); }
			made.add( f < 0.5 );
			count.stairs ++;

		}

	}

	const material = style.arches ? bricked( new MeshLambertMaterial( { vertexColors: true } ) ) : new MeshLambertMaterial( { vertexColors: true } );
	for ( const part of solids.values() ) {

		if ( ! part.position.length ) continue;
		const mesh = part.mesh( material, 'elevated' );
		mesh.receiveShadow = mesh.castShadow = true;
		group.add( mesh );
		yield;

	}

	// The decks.
	const decks = new Copies( deckPanel( !! style.guideway ), new MeshLambertMaterial( { vertexColors: true } ), 120 );
	for ( const { points, long } of plan.tracks ) {

		const many = Math.max( 1, Math.round( long / PANEL ) ), each = long / many;
		const where = s => { const k = Math.min( points.length - 2, Math.floor( s / long * ( points.length - 1 ) ) ), a = points[ k ], b = points[ k + 1 ], t = ( s - a.s ) / ( b.s - a.s || 1 ); return [ a.e + ( b.e - a.e ) * t, a.n + ( b.n - a.n ) * t, a.h + ( b.h - a.h ) * t ]; };
		for ( let i = 0; i < many; i ++ ) {

			const p = where( i * each ), q = where( ( i + 1 ) * each );
			decks.add( ( p[ 0 ] + q[ 0 ] ) / 2, ( p[ 2 ] + q[ 2 ] ) / 2, ( p[ 1 ] + q[ 1 ] ) / 2, Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), Math.atan2( q[ 2 ] - p[ 2 ], each ), 1, 1, each / PANEL, 0xffffff );

		}

	}

	yield* decks.building( group, cells, true, 520 );
	return {
		group, posts, count, hold: columnsHold( posts ),
		// (The decks only near by: from farther off the girders hide them.)
		update( camera ) { for ( const { mesh, x, z, half, range } of cells ) mesh.visible = Math.hypot( camera.x - x, camera.z - z ) < range + half; },
	};

}

/**
 * What stops a ride at the columns: call it each frame with the ride; it answers how fast it hit one (m/s), or 0.
 * @param posts [ { e, n, y, r } ]
 */
export function columnsHold( posts ) {

	const CELL = 12, grid = new Map(), tile = x => Math.floor( x / CELL );
	for ( const post of posts ) { const key = `${ tile( post.e ) },${ tile( post.n ) }`; if ( ! grid.has( key ) ) grid.set( key, [] ); grid.get( key ).push( post ); }
	return car => {

		if ( ! grid.size || ! car.active || ! Number.isFinite( car.east + car.north ) ) return 0;
		const x = tile( car.east ), z = tile( car.north );
		let hit = 0;
		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const post of grid.get( `${ x + i },${ z + j }` ) ?? [] ) {

			if ( Math.abs( car.y - post.y ) > 3 ) continue;
			const turn = car.heading * Math.PI / 180, sin = Math.sin( turn ), cos = Math.cos( turn ), de = post.e - car.east, dn = post.n - car.north;
			const along = de * sin + dn * cos, across = de * cos - dn * sin, half = ( car.width || 1.9 ) / 2 + post.r;
			const front = ( car.front || 2.2 ) + post.r - along, rear = ( car.rear || 2.2 ) + post.r + along, beside = half - Math.abs( across );
			if ( front <= 0 || rear <= 0 || beside <= 0 ) continue;
			if ( beside < Math.min( front, rear ) && beside < half * 0.45 ) {

				// Clipped with a corner, or scraped along: put past it to the side.
				const away = across > 0 ? - 1 : 1;
				car.east += cos * away * beside;
				car.north -= sin * away * beside;
				hit = Math.max( hit, Math.abs( car.speed ) * 0.25 );
				car.speed *= 0.93;

			} else {

				// Met head on: stopped dead, and thrown back a little.
				const back = front < rear ? - front : rear;
				car.east += sin * back;
				car.north += cos * back;
				if ( car.speed * ( front < rear ? 1 : - 1 ) > 0 ) { hit = Math.max( hit, Math.abs( car.speed ) ); car.speed *= - 0.18; }

			}

		}

		return hit;

	};

}
