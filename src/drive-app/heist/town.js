import earcut from 'earcut';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { archiveOf, release, steadily } from '../city/place.js';
import { BIT, DAY, PAT, PROPS, roofColour, roofsAt } from './look.js';

// Any town as a flat picture you can drive on (Hometown Heist, the 2D game): the same open map City Drive
// is built from (Overture's tiles of OpenStreetMap, place.js), a tile at a time as you reach it, made
// into cells of ground, buildings, shadows and things to hit. No three.js here: it runs in a Worker
// (town-worker.js) and hands typed arrays back. East is x, north is y, in metres from where you began.

const R = 6371008.8, Z = 14, FLOOR = 3.2;
export const CELLS = 8;	// a map tile's cells, along each side
export const GRID = 2;	// the ground's grid of what's where (m)
const WIDTHS = { motorway: 16, trunk: 15, primary: 13, secondary: 12, tertiary: 10.5, unclassified: 9, residential: 9, living_street: 7, service: 5, pedestrian: 7, track: 4.5, unknown: 7 };
const PATHS = { footway: 2.2, cycleway: 2.6, path: 2, bridleway: 2, steps: 2.4 };
const LOW = { garage: 3, garages: 3, shed: 3, hut: 3, kiosk: 3, roof: 5, carport: 3, canopy: 5, house: 7, detached: 7, church: 15, cathedral: 26, office: 20, hotel: 24, apartments: 14 };
const GREEN = new Set( [ 'park', 'garden', 'grass', 'grassland', 'village_green', 'golf_course', 'cemetery', 'meadow', 'dog_park', 'recreation_ground', 'allotments', 'playground', 'nature_reserve', 'fairway', 'green', 'rough', 'tee', 'orchard', 'plant_nursery', 'vineyard' ] );
const WOOD = new Set( [ 'forest', 'wood', 'scrub', 'shrub', 'heath' ] );
const THINGS = { fire_hydrant: 'hydrant', waste_basket: 'bin', recycling: 'bin', bench: 'bench', street_lamp: 'lamp', post_box: 'post', bicycle_parking: 'cycle', bollard: 'bollard', traffic_signals: 'signal', bus_stop: 'stop' };

export function hash( text ) {

	let h = 2166136261;
	for ( let i = 0; i < text.length; i ++ ) h = Math.imul( h ^ text.charCodeAt( i ), 16777619 );
	return ( h ^ h >>> 13 ) >>> 0;

}

// Where things are, in metres round a first point.
export function frame( lat, lon ) {

	const cos = Math.cos( lat * Math.PI / 180 ), k = Math.PI / 180 * R;
	const tx = lo => ( lo + 180 ) / 360 * 2 ** Z, ty = la => ( 1 - Math.asinh( Math.tan( la * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** Z;
	const lonOf = x => x / 2 ** Z * 360 - 180, latOf = y => Math.atan( Math.sinh( Math.PI * ( 1 - 2 * y / 2 ** Z ) ) ) * 180 / Math.PI;
	return {
		lat, lon,
		toMap: ( x, y ) => [ tx( lon + x / ( k * cos ) ), ty( lat + y / k ) ],	// tiles
		fromMap: ( x, y ) => [ ( lonOf( x ) - lon ) * k * cos, ( latOf( y ) - lat ) * k ],
		toLatLon: ( x, y ) => [ lat + y / k, lon + x / ( k * cos ) ],
	};

}

const area2 = ring => {

	let a = 0;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) a += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ];
	return a / 2;

};

function clipRing( ring, [ x0, y0, x1, y1 ] ) {

	let out = ring;
	for ( const [ axis, at, sign ] of [ [ 0, x0, 1 ], [ 0, x1, - 1 ], [ 1, y0, 1 ], [ 1, y1, - 1 ] ] ) {

		const from = out;
		out = [];
		for ( let i = 0; i < from.length; i ++ ) {

			const a = from[ i ], b = from[ ( i + 1 ) % from.length ];
			const ina = ( a[ axis ] - at ) * sign >= 0, inb = ( b[ axis ] - at ) * sign >= 0;
			if ( ina ) out.push( a );
			if ( ina !== inb ) { const t = ( at - a[ axis ] ) / ( b[ axis ] - a[ axis ] ); out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] ); }

		}

		if ( out.length < 3 ) return [];

	}

	return out;

}

function clipLine( line, [ x0, y0, x1, y1 ] ) {

	const pieces = [];
	let piece = null;
	for ( let i = 0; i < line.length - 1; i ++ ) {

		const [ ax, ay ] = line[ i ], [ bx, by ] = line[ i + 1 ], dx = bx - ax, dy = by - ay;
		let t0 = 0, t1 = 1, ok = true;
		for ( const [ p, q ] of [ [ - dx, ax - x0 ], [ dx, x1 - ax ], [ - dy, ay - y0 ], [ dy, y1 - ay ] ] ) {

			if ( p === 0 ) { if ( q < 0 ) ok = false; continue; }
			const r = q / p;
			if ( p < 0 ) { if ( r > t1 ) ok = false; else if ( r > t0 ) t0 = r; } else if ( r < t0 ) ok = false; else if ( r < t1 ) t1 = r;

		}

		if ( ! ok ) { piece = null; continue; }
		if ( ! piece || t0 > 0 ) pieces.push( piece = [ [ ax + dx * t0, ay + dy * t0 ] ] );
		piece.push( [ ax + dx * t1, ay + dy * t1 ] );
		if ( t1 < 1 ) piece = null;

	}

	return pieces.filter( p => p.length > 1 );

}

const boxOf = ring => {

	let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
	for ( const [ x, y ] of ring ) { if ( x < x0 ) x0 = x; if ( x > x1 ) x1 = x; if ( y < y0 ) y0 = y; if ( y > y1 ) y1 = y; }
	return [ x0, y0, x1, y1 ];

};
const meets = ( a, b ) => a[ 0 ] < b[ 2 ] && a[ 2 ] > b[ 0 ] && a[ 1 ] < b[ 3 ] && a[ 3 ] > b[ 1 ];

// Triangles, growing: position, colour, and what pattern with where on it ( u, v ).
class Tris {

	constructor() { this.n = 0; this.room = 0; this.grow( 3072 ); }
	grow( room ) {

		const old = this;
		const pos = new Float32Array( room * 3 ), col = new Uint8Array( room * 4 ), uv = new Float32Array( room * 3 );
		if ( old.pos ) { pos.set( old.pos ); col.set( old.col ); uv.set( old.uv ); }
		this.pos = pos; this.col = col; this.uv = uv; this.room = room;

	}
	at( x, y, z, c, pat, u = x, v = y, shade = 1 ) {

		if ( this.n === this.room ) this.grow( this.room * 2 );
		const n = this.n ++;
		this.pos[ n * 3 ] = x; this.pos[ n * 3 + 1 ] = y; this.pos[ n * 3 + 2 ] = z;
		this.col[ n * 4 ] = c[ 0 ] * shade; this.col[ n * 4 + 1 ] = c[ 1 ] * shade; this.col[ n * 4 + 2 ] = c[ 2 ] * shade; this.col[ n * 4 + 3 ] = 255;
		this.uv[ n * 3 ] = u; this.uv[ n * 3 + 1 ] = v; this.uv[ n * 3 + 2 ] = pat;

	}
	quad( a, b, c, d, z, col, pat ) { for ( const p of [ a, b, c, a, c, d ] ) this.at( p[ 0 ], p[ 1 ], z, col, pat ); }
	poly( rings, z, col, pat, ux = 1, uy = 0, shade = 1 ) {

		const flat = [], holes = [];
		rings.forEach( ( ring, i ) => { if ( i ) holes.push( flat.length / 2 ); for ( const [ x, y ] of ring ) flat.push( x, y ); } );
		for ( const i of earcut( flat, holes.length ? holes : undefined ) ) { const x = flat[ i * 2 ], y = flat[ i * 2 + 1 ]; this.at( x, y, z, col, pat, x * ux + y * uy, - x * uy + y * ux, shade ); }

	}
	// A line with a width, round at its corners and ends.
	ribbon( line, half, z, col, pat, round = true ) {

		for ( let i = 0; i < line.length; i ++ ) {

			const a = line[ i ], b = line[ i + 1 ];
			if ( b ) {

				const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], l = Math.hypot( dx, dy ) || 1, nx = - dy / l * half, ny = dx / l * half;
				this.quad( [ a[ 0 ] + nx, a[ 1 ] + ny ], [ a[ 0 ] - nx, a[ 1 ] - ny ], [ b[ 0 ] - nx, b[ 1 ] - ny ], [ b[ 0 ] + nx, b[ 1 ] + ny ], z, col, pat );

			}

			if ( ! round || half < 0.6 ) continue;
			const n = half > 5 ? 14 : 9;
			for ( let k = 0; k < n; k ++ ) {

				const s = k / n * Math.PI * 2, e = ( k + 1 ) / n * Math.PI * 2;
				this.at( a[ 0 ], a[ 1 ], z, col, pat ); this.at( a[ 0 ] + Math.cos( s ) * half, a[ 1 ] + Math.sin( s ) * half, z, col, pat ); this.at( a[ 0 ] + Math.cos( e ) * half, a[ 1 ] + Math.sin( e ) * half, z, col, pat );

			}

		}

	}
	done() { const n = this.n; return { pos: this.pos.slice( 0, n * 3 ), col: this.col.slice( 0, n * 4 ), uv: this.uv.slice( 0, n * 3 ) }; }

}

const vector = async ( version, theme, z, x, y ) => {

	const tile = await steadily( () => archiveOf( version, theme ).getZxy( z, x, y ) );
	return tile?.data ? new VectorTile( new Pbf( new Uint8Array( tile.data ) ) ).layers : {};

};

const tunnelled = flags => {

	if ( ! flags?.includes( 'is_tunnel' ) ) return false;
	try { return JSON.parse( flags ).reduce( ( sum, r ) => sum + ( r.values?.includes( 'is_tunnel' ) ? r.between ? r.between[ 1 ] - r.between[ 0 ] : 1 : 0 ), 0 ) > 0.5; } catch { return true; }

};

// One map tile, read and sorted into its cells; .cell( i, j ) then draws one. `at`: frame()'s.
export async function readTile( at, tx, ty, fetcher = fetch ) {

	const version = await release( fetcher );
	const bz = 13, bx = tx >> 1, by = ty >> 1;
	const [ built, ways, base ] = await Promise.all( [ vector( version, 'buildings', Z, tx, ty ), vector( version, 'transportation', Z, tx, ty ), vector( version, 'base', bz, bx, by ) ] );
	const [ x0, y1 ] = at.fromMap( tx, ty ), [ x1, y0 ] = at.fromMap( tx + 1, ty + 1 );
	const box = [ x0, y0, x1, y1 ], w = x1 - x0, h = y1 - y0;
	const reader = ( L, z, x, y ) => { const s = 2 ** ( Z - z ), E = L.extent; return p => at.fromMap( ( x + p.x / E ) * s, ( y + p.y / E ) * s ); };
	// Polygons as [ outer, ...holes ], cut to this tile.
	const polys = ( L, z, x, y, each ) => {

		if ( ! L ) return;
		const to = reader( L, z, x, y );
		for ( let i = 0; i < L.length; i ++ ) {

			const f = L.feature( i );
			if ( f.type !== 3 ) continue;
			let rings = null;
			const flush = () => { if ( rings?.length ) each( rings, f.properties ); rings = null; };
			for ( const raw of f.loadGeometry() ) {

				// (Outlines go round clockwise as they come, holes the other way: turned about here.)
				const ring = raw.map( to ).reverse();
				ring.pop();
				if ( ring.length < 3 ) continue;
				const outer = area2( ring ) > 0;
				if ( outer ) flush();
				else if ( ! rings ) continue;
				const cut = clipRing( ring, box );
				if ( cut.length < 3 ) continue;
				if ( outer ) rings = [ cut ]; else rings.push( cut );

			}

			flush();

		}

	};
	const lines = ( L, z, x, y, each ) => {

		if ( ! L ) return;
		const to = reader( L, z, x, y );
		for ( let i = 0; i < L.length; i ++ ) { const f = L.feature( i ); if ( f.type === 2 ) for ( const raw of f.loadGeometry() ) each( raw.map( to ), f.properties ); }

	};
	const points = ( L, z, x, y, each ) => {

		if ( ! L ) return;
		const to = reader( L, z, x, y );
		for ( let i = 0; i < L.length; i ++ ) { const f = L.feature( i ); if ( f.type === 1 ) for ( const [ raw ] of f.loadGeometry() ) { const p = to( raw ); if ( p[ 0 ] >= x0 && p[ 0 ] < x1 && p[ 1 ] >= y0 && p[ 1 ] < y1 ) each( p, f.properties ); } }

	};

	// --- the grid of what's where ---

	const gw = Math.ceil( w / GRID ), gh = Math.ceil( h / GRID ), grid = new Uint8Array( gw * gh );
	const bitsAt = ( x, y ) => { const i = Math.floor( ( x - x0 ) / GRID ), j = Math.floor( ( y - y0 ) / GRID ); return i < 0 || j < 0 || i >= gw || j >= gh ? 0 : grid[ j * gw + i ]; };
	const fill = ( rings, bit, clear = 0 ) => {

		const b = boxOf( rings[ 0 ] );
		for ( let j = Math.max( 0, Math.floor( ( b[ 1 ] - y0 ) / GRID ) ); j <= Math.min( gh - 1, Math.floor( ( b[ 3 ] - y0 ) / GRID ) ); j ++ ) {

			const y = y0 + ( j + 0.5 ) * GRID, xs = [];
			for ( const ring of rings ) for ( let i = 0, k = ring.length - 1; i < ring.length; k = i ++ ) {

				const [ ax, ay ] = ring[ i ], [ cx, cy ] = ring[ k ];
				if ( ( ay > y ) !== ( cy > y ) ) xs.push( ax + ( y - ay ) / ( cy - ay ) * ( cx - ax ) );

			}

			xs.sort( ( a, c ) => a - c );
			for ( let k = 0; k + 1 < xs.length; k += 2 ) for ( let i = Math.max( 0, Math.ceil( ( xs[ k ] - x0 ) / GRID - 0.5 ) ); i <= Math.min( gw - 1, Math.floor( ( xs[ k + 1 ] - x0 ) / GRID - 0.5 ) ); i ++ ) grid[ j * gw + i ] = grid[ j * gw + i ] & ~ clear | bit;

		}

	};
	const stroke = ( line, half, bit, clear = 0 ) => {

		for ( let s = 0; s < line.length - 1; s ++ ) {

			const [ ax, ay ] = line[ s ], [ bx, by ] = line[ s + 1 ], l = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, Math.ceil( l / 2 ) ), r = Math.max( half, 1.2 );
			for ( let k = 0; k <= n; k ++ ) {

				const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n;
				for ( let j = Math.max( 0, Math.floor( ( y - r - y0 ) / GRID ) ); j <= Math.min( gh - 1, Math.floor( ( y + r - y0 ) / GRID ) ); j ++ ) for ( let i = Math.max( 0, Math.floor( ( x - r - x0 ) / GRID ) ); i <= Math.min( gw - 1, Math.floor( ( x + r - x0 ) / GRID ) ); i ++ ) {

					if ( ( x0 + ( i + 0.5 ) * GRID - x ) ** 2 + ( y0 + ( j + 0.5 ) * GRID - y ) ** 2 <= r * r ) grid[ j * gw + i ] = grid[ j * gw + i ] & ~ clear | bit;

				}

			}

		}

	};

	// --- the ground's patches ---

	const streams = [], patches = [];	// { rings, box, z, col, pat, shore }
	const patch = ( rings, z, col, pat, bit = 0, clear = 0, shore = false ) => { patches.push( { rings, box: boxOf( rings[ 0 ] ), z, col, pat, shore } ); if ( bit || clear ) fill( rings, bit, clear ); };
	polys( base.land_cover, bz, bx, by, ( r, p ) => { if ( p.subtype === 'forest' || p.subtype === 'mangrove' ) patch( r, 0.01, DAY.forest, PAT.forest, BIT.green | BIT.wood ); else if ( p.subtype === 'grass' || p.subtype === 'shrub' ) patch( r, 0.01, DAY.grass, PAT.grass, BIT.green ); else if ( p.subtype === 'crop' ) patch( r, 0.01, DAY.farm, PAT.farm, BIT.green ); } );
	polys( base.land_use, bz, bx, by, ( r, p ) => {

		const c = p.class;
		if ( c === 'pitch' || c === 'track' || c === 'stadium' ) patch( r, 0.05, DAY.pitch, PAT.farm, BIT.green );
		else if ( GREEN.has( c ) ) patch( r, c === 'park' || c === 'golf_course' || c === 'cemetery' ? 0.03 : 0.04, DAY.grass, PAT.grass, BIT.green );
		else if ( WOOD.has( c ) ) patch( r, 0.035, DAY.forest, PAT.forest, BIT.green | BIT.wood );
		else if ( c === 'farmland' ) patch( r, 0.02, DAY.farm, PAT.farm, BIT.green );
		else if ( c === 'beach' ) patch( r, 0.03, DAY.sand, PAT.sand );
		else if ( p.subtype === 'pedestrian' ) patch( r, 0.05, DAY.plaza, PAT.walk, BIT.walk );
		else if ( c === 'railway' || c === 'industrial' || c === 'construction' || c === 'brownfield' ) patch( r, 0.015, DAY.works, PAT.plain );
		else if ( c === 'residential' || c === 'commercial' || c === 'retail' ) patch( r, 0.012, DAY.block, PAT.plain );

	} );
	polys( base.land, bz, bx, by, ( r, p ) => { if ( WOOD.has( p.class ) || p.subtype === 'forest' ) patch( r, 0.036, DAY.forest, PAT.forest, BIT.green | BIT.wood ); else if ( GREEN.has( p.class ) ) patch( r, 0.034, DAY.grass, PAT.grass, BIT.green ); else if ( p.class === 'sand' || p.class === 'beach' ) patch( r, 0.03, DAY.sand, PAT.sand ); } );
	polys( base.water, bz, bx, by, ( r, p ) => { const pool = p.subtype === 'human_made'; if ( pool && Math.abs( area2( r[ 0 ] ) ) < 24 ) return; patch( r, 0.07, pool ? DAY.pool : DAY.water, PAT.water, pool ? 0 : BIT.water, BIT.green | BIT.wood, true ); } );
	lines( base.water, bz, bx, by, ( l, p ) => {

		if ( ! /river|canal|stream/.test( p.subtype ) || p.class === 'drain' || p.class === 'ditch' ) return;
		const half = p.subtype === 'river' ? 5 : p.subtype === 'canal' ? 4 : 1.5;
		for ( const cut of clipLine( l, box ) ) { streams.push( { line: cut, half, box: boxOf( cut ) } ); }

	} );

	// --- the streets ---

	const roads = [], paths = [], rails = [], names = [];
	lines( ways.segment, Z, tx, ty, ( line, p ) => {

		if ( p.subtype === 'rail' ) {

			if ( /subway|unknown/.test( p.class ) || tunnelled( p.rail_flags ) ) return;
			for ( const cut of clipLine( line, box ) ) rails.push( { line: cut, tram: p.class === 'tram', box: boxOf( cut ) } );
			return;

		}
		if ( p.subtype !== 'road' || tunnelled( p.road_flags ) || /is_under_construction|is_indoor/.test( p.road_flags ?? '' ) ) return;
		const path = PATHS[ p.class ];
		const bridge = /is_bridge/.test( p.road_flags ?? '' );
		for ( const cut of clipLine( line, box ) ) {

			if ( path ) { paths.push( { line: cut, half: path / 2, steps: p.class === 'steps', box: boxOf( cut ) } ); continue; }
			const width = /is_link/.test( p.road_flags ?? '' ) ? 7 : WIDTHS[ p.class ] ?? 7;
			let name = - 1;
			if ( p[ '@name' ] ) { name = names.indexOf( p[ '@name' ] ); if ( name < 0 ) name = names.push( p[ '@name' ] ) - 1; }
			roads.push( { line: cut, half: width / 2, kind: p.class, name, bridge, oneway: /denied/.test( p.access_restrictions ?? '' ) && /backward/.test( p.access_restrictions ), box: boxOf( cut ) } );

		}

	} );
	for ( const s of streams ) if ( s.half > 2 ) stroke( s.line, s.half, BIT.water );
	for ( const p of paths ) stroke( p.line, p.half, BIT.walk, BIT.wood );
	for ( const r of roads ) if ( r.kind !== 'service' && r.kind !== 'track' ) stroke( r.line, r.half + 2.2, BIT.walk, BIT.wood );
	for ( const r of roads ) stroke( r.line, r.half, BIT.road | BIT.walk, BIT.wood );

	// Where streets meet: how many ways out of each corner.
	const key = p => `${ Math.round( p[ 0 ] * 2 ) },${ Math.round( p[ 1 ] * 2 ) }`;
	const corners = new Map();
	for ( const r of roads ) if ( r.kind !== 'service' ) r.line.forEach( ( p, i ) => { const k = key( p ), c = corners.get( k ) ?? { ways: 0, half: 0 }; c.ways += i && i < r.line.length - 1 ? 2 : 1; c.half = Math.max( c.half, r.half ); corners.set( k, c ); } );

	// --- the buildings ---

	const buildings = [], roofs = roofsAt( at.lat, at.lon );
	const add = ( rings, p ) => {

		if ( p.is_underground ) return;
		const ring = rings[ 0 ], area = Math.abs( area2( ring ) );
		if ( area < 7 ) return;
		const id = hash( String( p.id ?? ring[ 0 ].join() ) );
		const floor = Number.isFinite( p.min_height ) ? p.min_height : Number.isFinite( p.min_floor ) ? p.min_floor * FLOOR : 0;
		let top = Number.isFinite( p.height ) ? p.height : Number.isFinite( p.num_floors ) ? p.num_floors * FLOOR + 1 : LOW[ p.class ] ?? ( area < 60 ? 4 : area < 260 ? 7 : 9 + id % 6 );
		if ( top < floor + 1 ) return;
		const open = floor > 3 || p.class === 'roof' || p.class === 'canopy' || p.class === 'carport';
		buildings.push( { rings, area, top, id, open, part: !! p.building_id, pitched: p.roof_shape && p.roof_shape !== 'flat' || ! p.roof_shape && top < 13 && area < 330, own: p.roof_color, box: boxOf( ring ) } );

	};
	polys( built.building, Z, tx, ty, ( r, p ) => add( r, p ) );
	polys( built.building_part, Z, tx, ty, ( r, p ) => add( r, p ) );
	// A street that runs under a building (an arch, a station, a market hall) goes through it: that one is
	// drawn see-through and nothing stops at it.
	const B = 40, near = new Map();
	for ( const b of buildings ) for ( let i = Math.floor( b.box[ 0 ] / B ); i <= Math.floor( b.box[ 2 ] / B ); i ++ ) for ( let j = Math.floor( b.box[ 1 ] / B ); j <= Math.floor( b.box[ 3 ] / B ); j ++ ) { const k = `${ i },${ j }`; if ( ! near.has( k ) ) near.set( k, [] ); near.get( k ).push( b ); }
	const holds = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ring[ i ][ 0 ] + ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) * ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) ) hit = ! hit; return hit; };
	for ( const r of roads ) if ( r.kind !== 'service' && r.kind !== 'track' ) for ( let s = 0; s < r.line.length - 1; s ++ ) {

		const [ ax, ay ] = r.line[ s ], [ bx, by ] = r.line[ s + 1 ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 2.5 ) );
		for ( let k = 0; k < n; k ++ ) {

			const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n;
			for ( const b of near.get( `${ Math.floor( x / B ) },${ Math.floor( y / B ) }` ) ?? [] ) if ( ! b.open && holds( b.rings[ 0 ], x, y ) && ! b.rings.slice( 1 ).some( hole => holds( hole, x, y ) ) ) b.open = true;

		}

	}
	for ( const b of buildings ) if ( ! b.open ) fill( b.rings, BIT.building );

	// --- trees and things to hit ---

	const trees = [], props = [], parked = [];
	points( base.land, bz, bx, by, ( p, q ) => { if ( q.class === 'tree' && ! ( bitsAt( ...p ) & ( BIT.building | BIT.road ) ) ) trees.push( p[ 0 ], p[ 1 ], 1.9 + hash( q.id ?? '' ) % 100 / 70, hash( q.id ?? '' ) % 5 ); } );
	const real = trees.length / 4;
	for ( let j = 0; j < h / 7; j ++ ) for ( let i = 0; i < w / 7; i ++ ) {

		const r = hash( `${ tx },${ ty },${ i },${ j }` ), x = x0 + ( i + 0.15 + r % 70 / 100 ) * 7, y = y0 + ( j + 0.15 + ( r >>> 8 ) % 70 / 100 ) * 7, bits = bitsAt( x, y );
		if ( ! ( bits & BIT.green ) || bits & ( BIT.building | BIT.water | BIT.walk | BIT.road ) || ( r >>> 16 ) % 100 > ( bits & BIT.wood ? 62 : 9 ) ) continue;
		trees.push( x, y, 2 + ( r >>> 5 ) % 100 / 50, r % 5 );

	}
	points( base.infrastructure, bz, bx, by, ( p, q ) => { const t = THINGS[ q.class ]; if ( t && ! ( bitsAt( ...p ) & BIT.building ) ) props.push( PROPS.indexOf( t ), p[ 0 ], p[ 1 ], hash( q.id ?? '' ) % 628 / 100 ); } );
	for ( const r of roads ) {

		if ( r.kind === 'service' || r.kind === 'track' || r.kind === 'motorway' || r.bridge ) continue;
		const inner = r.kind === 'pedestrian';
		let next = 9;
		for ( let s = 0, run = 0; s < r.line.length - 1; s ++ ) {

			const [ ax, ay ] = r.line[ s ], [ bx, by ] = r.line[ s + 1 ], l = Math.hypot( bx - ax, by - ay ), ux = ( bx - ax ) / l, uy = ( by - ay ) / l, turn = Math.atan2( uy, ux );
			for ( ; next < run + l; next += 7 ) {

				const t = next - run, cx = ax + ux * t, cy = ay + uy * t, g = hash( `${ cx.toFixed( 1 ) },${ cy.toFixed( 1 ) }` );
				if ( t < 8 && corners.get( key( r.line[ s ] ) )?.ways > 2 || l - t < 9 && corners.get( key( r.line[ s + 1 ] ) )?.ways > 2 ) continue;
				for ( const side of [ - 1, 1 ] ) {

					const v = side < 0 ? g : Math.imul( g, 2654435761 ) >>> 0, out = r.half + 1.3, x = cx - uy * out * side, y = cy + ux * out * side, bits = bitsAt( x, y );
					if ( ! inner && r.half >= 4.4 && side < 0 && v % 100 < 34 ) { const o = ( r.half - 1.25 ) * side; parked.push( cx - uy * o, cy + ux * o, turn + ( r.oneway || side < 0 ? 0 : Math.PI ), v >>> 8 ); }
					if ( bits & ( BIT.building | BIT.road | BIT.water ) ) continue;
					const pick = ( v >>> 9 ) % 100;
					if ( real < 250 && r.half >= 4.4 && pick < 26 ) { trees.push( x, y, 1.8 + v % 100 / 90, v % 5 ); continue; }
					const thing = pick < 31 ? 'lamp' : pick < 40 ? 'bin' : pick < 44 ? 'cafe' : pick < 47 ? 'fruit' : pick < 50 ? 'crate' : pick < 53 ? 'hydrant' : pick < 56 ? 'cone' : null;
					if ( thing ) props.push( PROPS.indexOf( thing ), x, y, turn + ( side > 0 ? Math.PI : 0 ) );

				}

			}

			run += l;

		}

	}

	// The streets as a net, for the traffic and for where things start: pieces [ ax, ay, bx, by, half, name, flags ].
	const net = [];
	for ( const r of roads ) if ( r.kind !== 'track' && r.kind !== 'pedestrian' ) for ( let s = 0; s < r.line.length - 1; s ++ ) net.push( ...r.line[ s ], ...r.line[ s + 1 ], r.half, r.name, ( r.oneway ? 1 : 0 ) | ( r.kind === 'service' ? 2 : 0 ) );

	const cw = w / CELLS, ch = h / CELLS;
	const inCell = ( list, n, ix, iy, i, j ) => { const out = []; for ( let k = 0; k < list.length; k += n ) if ( Math.min( CELLS - 1, Math.floor( ( list[ k + ix ] - x0 ) / cw ) ) === i && Math.min( CELLS - 1, Math.floor( ( list[ k + iy ] - y0 ) / ch ) ) === j ) for ( let q = 0; q < n; q ++ ) out.push( list[ k + q ] ); return new Float32Array( out ); };

	function cell( i, j ) {

		const cb = [ x0 + i * cw, y0 + j * ch, x0 + ( i + 1 ) * cw, y0 + ( j + 1 ) * ch ], wide = [ cb[ 0 ] - 14, cb[ 1 ] - 14, cb[ 2 ] + 14, cb[ 3 ] + 14 ];
		const T = new Tris(), W = new Tris(), O = new Tris(), S = new Tris(), walls = [];
		const c4 = b => [ [ b[ 0 ], b[ 1 ] ], [ b[ 2 ], b[ 1 ] ], [ b[ 2 ], b[ 3 ] ], [ b[ 0 ], b[ 3 ] ] ];
		T.quad( ...c4( cb ), 0, DAY.land, PAT.plain );
		for ( const p of patches ) {

			if ( ! meets( p.box, cb ) ) continue;
			const rings = p.rings.map( r => clipRing( r, cb ) ).filter( r => r.length > 2 );
			if ( ! rings.length || clipRing( p.rings[ 0 ], cb ).length < 3 ) continue;
			T.poly( rings, p.z, p.col, p.pat );
			if ( p.shore ) for ( const ring of p.rings ) for ( let k = 0; k < ring.length; k ++ ) {

				const a = ring[ k ], b = ring[ ( k + 1 ) % ring.length ];
				if ( onEdge( a, b ) || ! meets( boxOf( [ a, b ] ), wide ) ) continue;
				for ( const s of clipLine( [ a, b ], cb ) ) { T.ribbon( s, 1.5, 0.074, DAY.shore, PAT.plain ); T.ribbon( s, 0.35, 0.078, DAY.ink, PAT.plain, false ); }

			}

		}

		for ( const s of streams ) if ( meets( s.box, wide ) ) for ( const l of clipLine( s.line, cb ) ) { T.ribbon( l, s.half + 0.8, 0.068, DAY.shore, PAT.plain ); T.ribbon( l, s.half, 0.071, DAY.water, PAT.water ); }
		for ( const p of paths ) if ( meets( p.box, wide ) ) for ( const l of clipLine( p.line, cb ) ) T.ribbon( l, p.half, 0.09, DAY.path, PAT.walk );
		for ( const r of rails ) if ( meets( r.box, wide ) ) for ( const l of clipLine( r.line, cb ) ) {

			if ( ! r.tram ) { T.ribbon( l, 2, 0.085, DAY.rail, PAT.plain ); along( l, 1.4, ( x, y, ux, uy ) => T.quad( [ x - uy * 1.3 - ux * 0.2, y + ux * 1.3 - uy * 0.2 ], [ x + uy * 1.3 - ux * 0.2, y - ux * 1.3 - uy * 0.2 ], [ x + uy * 1.3 + ux * 0.2, y - ux * 1.3 + uy * 0.2 ], [ x - uy * 1.3 + ux * 0.2, y + ux * 1.3 + uy * 0.2 ], 0.088, DAY.kerb, PAT.plain ) ); }
			for ( const o of [ - 0.72, 0.72 ] ) T.ribbon( aside( l, o ), 0.1, r.tram ? 0.147 : 0.092, DAY.steel, PAT.plain, false );

		}
		for ( const r of roads ) {

			if ( ! meets( r.box, wide ) ) continue;
			const small = r.kind === 'service' || r.kind === 'track', foot = r.kind === 'pedestrian';
			for ( const l of clipLine( r.line, cb ) ) {

				if ( foot ) { T.ribbon( l, r.half, 0.1, DAY.plaza, PAT.walk ); continue; }
				if ( ! small ) { T.ribbon( l, r.half + 2.5, 0.095, DAY.walk, PAT.walk ); if ( r.bridge ) T.ribbon( l, r.half + 2.9, 0.094, DAY.ink, PAT.plain ); }
				T.ribbon( l, r.half + 0.32, 0.12, DAY.kerb, PAT.plain );
				T.ribbon( l, r.half, 0.13, r.kind === 'track' ? DAY.sand : DAY.road, r.kind === 'track' ? PAT.sand : PAT.road );

			}

			if ( ! small && ! foot ) paint( T, r, cb );

		}

		for ( const b of buildings ) {

			const mx = ( b.box[ 0 ] + b.box[ 2 ] ) / 2, my = ( b.box[ 1 ] + b.box[ 3 ] ) / 2;
			if ( mx < cb[ 0 ] || mx >= cb[ 2 ] || my < cb[ 1 ] || my >= cb[ 3 ] ) continue;
			raise( b.open ? O : W, S, b );
			if ( ! b.open ) for ( const ring of b.rings ) ring.forEach( ( p, k ) => { const q = ring[ ( k + 1 ) % ring.length ]; walls.push( p[ 0 ], p[ 1 ], q[ 0 ], q[ 1 ] ); } );

		}

		return { i, j, box: cb, ground: T.done(), walls: W.done(), open: O.done(), shade: S.done().pos, edges: new Float32Array( walls ), trees: inCell( trees, 4, 0, 1, i, j ), props: inCell( props, 4, 1, 2, i, j ), parked: inCell( parked, 4, 0, 1, i, j ) };

	}

	const onEdge = ( a, b ) => [ [ 0, x0 ], [ 0, x1 ], [ 1, y0 ], [ 1, y1 ] ].some( ( [ k, v ] ) => Math.abs( a[ k ] - v ) < 0.05 && Math.abs( b[ k ] - v ) < 0.05 );

	// A street's paint: the dashes down its middle, its lanes' on a big one, and the stripes to cross at.
	function paint( T, r, cb ) {

		const { line, half } = r, inside = ( x, y ) => x >= cb[ 0 ] && x < cb[ 2 ] && y >= cb[ 1 ] && y < cb[ 3 ];
		if ( half < 4 ) return;
		const at = [ 0 ];
		for ( let k = 1; k < line.length; k ++ ) at.push( at[ k - 1 ] + Math.hypot( line[ k ][ 0 ] - line[ k - 1 ][ 0 ], line[ k ][ 1 ] - line[ k - 1 ][ 1 ] ) );
		const total = at[ at.length - 1 ], stops = [];
		line.forEach( ( p, k ) => { const c = corners.get( key( p ) ); if ( c?.ways > 2 ) stops.push( [ at[ k ], c.half + 3.4 ] ); } );
		const clear = s => stops.every( ( [ a, d ] ) => Math.abs( a - s ) > d + 1.8 );
		const spot = s => { let k = 1; while ( k < line.length - 1 && at[ k ] < s ) k ++; const a = line[ k - 1 ], b = line[ k ], l = at[ k ] - at[ k - 1 ] || 1, t = ( s - at[ k - 1 ] ) / l; return [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, ( b[ 0 ] - a[ 0 ] ) / l, ( b[ 1 ] - a[ 1 ] ) / l ]; };
		const mark = ( s, off, long, wide ) => { const [ x, y, ux, uy ] = spot( s ); if ( ! inside( x, y ) ) return; const cx = x - uy * off, cy = y + ux * off, a = ux * long / 2, b = uy * long / 2, c = - uy * wide / 2, d = ux * wide / 2; T.quad( [ cx - a + c, cy - b + d ], [ cx - a - c, cy - b - d ], [ cx + a - c, cy + b - d ], [ cx + a + c, cy + b + d ], 0.15, DAY.lane, PAT.plain ); };
		// (Not where another street lies alongside or across: a wide junction's middle is left bare.)
		const bare = ( s, more ) => { const [ x, y, ux, uy ] = spot( s ), o = half + more; return ! ( bitsAt( x - uy * o, y + ux * o ) & BIT.road ) && ! ( bitsAt( x + uy * o, y - ux * o ) & BIT.road ); };
		const rows = half > 6 ? ( r.oneway ? [ - half / 3, half / 3 ] : [ - half / 2, 0, half / 2 ] ) : [ 0 ];
		for ( let s = 3; s < total - 1; s += 6 ) if ( clear( s ) && bare( s, 1.6 ) ) for ( const o of rows ) mark( s, o, 2.8, 0.22 );
		for ( const [ a, d ] of stops ) for ( const side of [ - 1, 1 ] ) { const s = a + side * ( d - 1 ); if ( s < 2 || s > total - 2 || stops.some( ( [ b, e ] ) => b !== a && Math.abs( b - s ) < e ) || ! bare( s, 2.4 ) || ! bare( s + side * 2, 2.4 ) ) continue; for ( let o = - half + 0.9; o < half - 0.4; o += 1.25 ) mark( s, o, 2.5, 0.62 ); }

	}

	return { tx, ty, box, cw, ch, grid, gw, gh, names, net: new Float32Array( net ), cell };

	function raise( T, S, b ) {

		// (Tall ones are drawn shorter than they are, or they'd lean over the whole street.)
		const z = b.top < 20 ? b.top : Math.min( 52, 20 + ( b.top - 20 ) * 0.2 );
		const col = roofColour( roofs, b.id, b.top, b.own ), wall = [ col[ 0 ] * 0.35 + 158, col[ 1 ] * 0.35 + 140, col[ 2 ] * 0.35 + 118 ];
		const ring = b.rings[ 0 ];
		// Its long way.
		let ux = 1, uy = 0, long = 0;
		ring.forEach( ( p, k ) => { const q = ring[ ( k + 1 ) % ring.length ], l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ); if ( l > long ) { long = l; ux = ( q[ 0 ] - p[ 0 ] ) / l; uy = ( q[ 1 ] - p[ 1 ] ) / l; } } );
		let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
		for ( const [ x, y ] of ring ) { const u = x * ux + y * uy, v = - x * uy + y * ux; u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v ); }
		if ( v1 - v0 > u1 - u0 ) { [ ux, uy ] = [ - uy, ux ]; [ u0, u1, v0, v1 ] = [ v0, v1, - u1, - u0 ]; }
		for ( const r of b.rings ) for ( let k = 0; k < r.length; k ++ ) {

			const p = r[ k ], q = r[ ( k + 1 ) % r.length ], dx = q[ 0 ] - p[ 0 ], dy = q[ 1 ] - p[ 1 ], l = Math.hypot( dx, dy );
			if ( l < 0.05 || onEdge( p, q ) ) continue;
			// The sun is up in the north-west: walls that face it are pale, the others in shade.
			const lit = 0.74 + 0.26 * ( ( dy / l ) * - 0.7 + ( - dx / l ) * 0.7 );
			const lo = b.open ? z - 1.2 : 0.14;
			for ( const [ c, zz, u, v ] of [ [ p, lo, 0, 0 ], [ q, lo, l, 0 ], [ q, z, l, z ], [ p, lo, 0, 0 ], [ q, z, l, z ], [ p, z, 0, z ] ] ) T.at( c[ 0 ], c[ 1 ], zz, wall, l < 3 || z < 5 ? PAT.plain : PAT.wall, u, v, lit );
			T.ribbon( [ p, q ], 0.2, z + 0.03, DAY.ink, PAT.plain, false );
			// Its shadow, away from the sun.
			const f = b.open ? 0 : Math.min( z, 30 ) * 0.42, s = [ [ p[ 0 ], p[ 1 ] ], [ q[ 0 ], q[ 1 ] ], [ q[ 0 ] + f, q[ 1 ] - f ], [ p[ 0 ] + f, p[ 1 ] - f ] ];
			if ( f ) S.quad( ...s, 0.16, DAY.ink, 0 );

		}

		if ( ! b.open ) { const f = Math.min( z, 30 ) * 0.42; S.poly( b.rings.map( r => r.map( ( [ x, y ] ) => [ x + f, y - f ] ) ), 0.16, DAY.ink, 0 ); }
		const mid = ( v0 + v1 ) / 2, wide = v1 - v0;
		if ( b.pitched && b.rings.length === 1 && wide < 26 ) {

			// Two slopes from a ridge along it: the sunny one and the other.
			for ( const side of [ - 1, 1 ] ) {

				const half = halfOf( ring, - uy, ux, mid, side );
				if ( half.length < 3 ) continue;
				const lit = ( - uy * side * - 0.7 + ux * side * 0.7 ) > 0 ? 1.06 : 0.8;
				T.poly( [ half ], z, col, PAT.tiles, ux, uy, lit );

			}

			if ( b.area > 0.6 * ( u1 - u0 ) * wide ) { const a = [ u0 * ux - mid * uy, u0 * uy + mid * ux ], e = [ u1 * ux - mid * uy, u1 * uy + mid * ux ]; T.ribbon( [ a, e ], 0.16, z + 0.04, DAY.ink, PAT.plain, false ); }
			return;

		}

		T.poly( b.rings, z, col, PAT.flat, ux, uy );
		if ( b.open || b.area < 120 ) return;
		// A flat roof's rim, and what's up there.
		const cx = ( u0 + u1 ) / 2, spot = ( u, v ) => [ u * ux - v * uy, u * uy + v * ux ];
		const boxAt = ( u, v, a, c, tone ) => {

			const cs = [ spot( u - a, v - c ), spot( u + a, v - c ), spot( u + a, v + c ), spot( u - a, v + c ) ];
			if ( ! cs.every( ( [ x, y ] ) => holds( ring, x, y ) ) || b.rings.slice( 1 ).some( hole => holds( hole, ...spot( u, v ) ) ) ) return;
			T.quad( ...cs.map( ( [ x, y ] ) => [ x + 0.9, y - 0.9 ] ), z + 0.05, col.map( x => x * 0.62 ), PAT.plain );
			T.quad( ...cs, z + 0.08, tone, PAT.plain );
			for ( let k = 0; k < 4; k ++ ) T.ribbon( [ cs[ k ], cs[ ( k + 1 ) % 4 ] ], 0.13, z + 0.1, DAY.ink, PAT.plain, false );

		};
		const n = Math.min( 6, 1 + Math.floor( b.area / 260 ) );
		for ( let k = 0; k < n; k ++ ) {

			const r = hash( `${ b.id }/${ k }` );
			boxAt( u0 + ( u1 - u0 ) * ( 0.15 + r % 70 / 100 ), v0 + wide * ( 0.18 + ( r >>> 8 ) % 64 / 100 ), 1 + ( r >>> 16 ) % 20 / 10, 0.9 + ( r >>> 20 ) % 14 / 10, r % 3 ? [ 238, 226, 204 ] : r % 2 ? [ 74, 163, 181 ] : [ 233, 180, 76 ] );

		}

		if ( b.top > 70 && wide > 20 ) { const c = spot( cx, mid ); if ( holds( ring, ...c ) ) { T.ribbon( [ c ], 7, z + 0.12, [ 87, 82, 122 ], PAT.plain ); T.ribbon( [ c ], 6, z + 0.13, [ 240, 119, 74 ], PAT.plain ); for ( const [ a, e ] of [ [ [ - 2, - 3 ], [ - 2, 3 ] ], [ [ 2, - 3 ], [ 2, 3 ] ], [ [ - 2, 0 ], [ 2, 0 ] ] ] ) T.ribbon( [ [ c[ 0 ] + a[ 0 ], c[ 1 ] + a[ 1 ] ], [ c[ 0 ] + e[ 0 ], c[ 1 ] + e[ 1 ] ] ], 0.5, z + 0.15, DAY.lane, PAT.plain, false ); } }

	}

}

function halfOf( ring, nx, ny, at, side ) {

	const out = [], d = p => ( p[ 0 ] * nx + p[ 1 ] * ny - at ) * side;
	for ( let i = 0; i < ring.length; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], da = d( a ), db = d( b );
		if ( da >= 0 ) out.push( a );
		if ( da >= 0 !== db >= 0 ) { const t = da / ( da - db ); out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] ); }

	}

	return out;

}

function along( line, step, each ) {

	for ( let s = 0; s < line.length - 1; s ++ ) {

		const [ ax, ay ] = line[ s ], [ bx, by ] = line[ s + 1 ], l = Math.hypot( bx - ax, by - ay );
		for ( let t = step / 2; t < l; t += step ) each( ax + ( bx - ax ) * t / l, ay + ( by - ay ) * t / l, ( bx - ax ) / l, ( by - ay ) / l );

	}

}

function aside( line, off ) {

	return line.map( ( p, i ) => { const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ p[ 0 ] - ( b[ 1 ] - a[ 1 ] ) / l * off, p[ 1 ] + ( b[ 0 ] - a[ 0 ] ) / l * off ]; } );

}
