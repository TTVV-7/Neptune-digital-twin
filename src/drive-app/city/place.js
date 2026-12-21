import { PMTiles } from 'pmtiles';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';

// A place built where it's asked for, in the browser, from open map tiles: what scripts/make-city.py
// makes ahead of time for a listed city (the same record: buildings, roads, the ground and what each
// spot of it is, trees and street furniture), for a square round any latitude and longitude. The map
// is Overture Maps' own tiles (OpenStreetMap's roads, land and water, and its buildings with
// Microsoft's and others' where OSM has none), read a tile at a time by range request; the ground's
// heights are the open Terrarium elevation tiles. Nothing here needs a server of ours.
// Plain JS but for the elevation picture's decoding, which the caller hands in (a canvas in the
// browser, a PNG reader in node: scripts/make-place.mjs), so the same code is tested in node.

const R = 6371008.8;
const FLOOR = 3.2;
const BUCKET = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com';
const ELEVATION = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
export const PLACE_CREDIT = 'Map data © OpenStreetMap contributors, Overture Maps Foundation (ODbL, CDLA) · Elevation: Mapzen Terrain Tiles (SRTM, NED and others)';
const KINDS = [ 'land', 'sea', 'green', 'sand', 'lake', 'forest', 'scrub', 'meadow', 'crop', 'rock', 'snow', 'tundra', 'marsh', 'bare', 'frost' ];
const LAND = 0, SEA = 1, GREEN = 2, SAND = 3, LAKE = 4, FOREST = 5, SCRUB = 6, MEADOW = 7, CROP = 8, ROCK = 9, SNOW = 10, TUNDRA = 11, MARSH = 12, BARE = 13, FROST = 14;
// The open map's land cover (its `land_cover` layer, read from satellite pictures: what grows on
// the ground where nobody has drawn a park or a wood), as the ground's kinds.
const COVER = { forest: FOREST, mangrove: FOREST, shrub: SCRUB, grass: MEADOW, crop: CROP, barren: BARE, snow: SNOW, moss: TUNDRA, wetland: MARSH };
const SEA_BED = - 3;

// How high the snow starts (m above the sea) at a latitude, today: the year-round snow line (about
// 5,000 m in the tropics, 2,900 m at the Alps' 46°, 500 m at 70°), and in that hemisphere's winter
// up to 1,300 m lower outside the tropics, half that in the months either side. A rule of thumb.
export function snowLineAt( lat, date = new Date() ) {

	const far = Math.abs( lat );
	const always = far <= 25 ? 5000 : far <= 70 ? 5000 - ( far - 25 ) * 100 : Math.max( 0, 500 - ( far - 70 ) * 50 );
	const month = ( date.getMonth() + ( lat < 0 ? 6 : 0 ) ) % 12;
	const season = month === 11 || month <= 1 ? 1 : month === 10 || month === 2 ? 0.75 : month === 9 || month === 3 ? 0.35 : 0;
	return always - 1300 * season * Math.max( 0, Math.min( 1, ( far - 15 ) / 25 ) );

}

// As make-city.py: widths (m), typical heights, styles and colours.
const ROADS = { motorway: 14, trunk: 13, primary: 12, secondary: 11, tertiary: 10, unclassified: 8, residential: 8, living_street: 6, service: 5, pedestrian: 7, track: 4, unknown: 6 };
const PATHS = { footway: 2.5, cycleway: 3, path: 2.5, bridleway: 2.5, steps: 2.5 };
const TYPICAL = { house: 7, detached: 7, semidetached_house: 7, terrace: 8, garage: 3, garages: 3, shed: 3, hut: 3, kiosk: 3, cabin: 4, roof: 0, carport: 0, canopy: 0, apartments: 12, commercial: 12, retail: 8, office: 20, hotel: 25, industrial: 9, warehouse: 9, church: 15, school: 10 };
const STYLES = [ 'glass_teal', 'glass_blue', 'glass_dark', 'balcony_tower', 'concrete_office', 'stucco_apartments', 'brick_red', 'brick_brown', 'shopfront', 'house_siding', 'house_stucco', 'industrial', 'civic', 'shed' ];
const TINTS = {
	house_siding: [ '#f1efe8', '#d9dcd6', '#9fb0b8', '#7d8f86', '#c9c09a', '#3f4f5f', '#b9a58a', '#e6dcc4', '#8a6f5a', '#5d6b74' ],
	house_stucco: [ '#efe8da', '#e4dccb', '#d8d4cc', '#f3efe6', '#cfc3ad' ],
	stucco_apartments: [ '#efe9dc', '#e2dccf', '#d9d3c6', '#f2efe8', '#cdbfa8', '#bfc5c6' ],
	concrete_office: [ '#d6d4cf', '#c8c6c1', '#bdbab3', '#e0ddd6', '#aeb0b0' ],
	shopfront: [ '#e9e2d3', '#c7b9a0', '#9fb1ad', '#d8c3a5', '#b8846e', '#efece6', '#7f8c8d' ],
	civic: [ '#d9cfbd', '#cbbfa8', '#e3dccd' ],
	industrial: [ '#b9bdbf', '#9ea7a9', '#c4c0b6', '#7f8c8a' ],
	shed: [ '#d8d2c4', '#a99b86', '#b8c0bf', '#8c7462' ],
	balcony_tower: [ '#f2f2ef', '#e6e7e4', '#d9dcdc' ],
};
const ROOF_TINTS = [ '#4a4d52', '#3d3f43', '#5a554f', '#6b5a4c', '#3f4a45', '#7a4a3a', '#55595e' ];
const LOW = [ '#b9b2a6', '#a89f92', '#c8c1b4', '#9c8f80', '#8f7f70', '#b5a48c', '#a06a52', '#c4b49a', '#9fa3a6' ];
const TALL = [ '#7f99a8', '#6f8a99', '#8ea3ad', '#5f7684', '#9aaab2', '#a3adb3', '#b6bcbf' ];
const HOUSES = new Set( [ 'house', 'detached', 'semidetached_house', 'terrace', 'townhouse', 'bungalow', 'cabin', 'houseboat', 'static_caravan', 'farm' ] );
const SHEDS = new Set( [ 'garage', 'garages', 'shed', 'carport', 'hut', 'kiosk', 'greenhouse', 'service', 'storage_tank', 'container', 'barn', 'farm_auxiliary' ] );
const INDUSTRY = new Set( [ 'industrial', 'warehouse', 'hangar', 'manufacture', 'boathouse', 'parking', 'transportation' ] );
const CIVIC = new Set( [ 'church', 'school', 'civic', 'university', 'college', 'hospital', 'public', 'government', 'train_station', 'museum', 'cathedral', 'chapel', 'fire_station', 'library' ] );
const ROOF_SHAPES = { gabled: 'gabled', hipped: 'hipped', half_hipped: 'hipped', pyramidal: 'pyramidal', saltbox: 'gabled', gambrel: 'gabled', mansard: 'hipped', skillion: 'skillion', dome: 'dome', onion: 'dome', round: 'dome' };
const GREEN_USE = new Set( [ 'park', 'recreation', 'golf', 'cemetery', 'horticulture', 'agriculture' ] );
const GREEN_LAND = new Set( [ 'forest', 'grass', 'shrub', 'wetland', 'crater' ] );

function hash( text ) {

	let h = 2166136261;
	for ( let i = 0; i < text.length; i ++ ) h = Math.imul( h ^ text.charCodeAt( i ), 16777619 );
	return h >>> 0;

}

// The facade kit's style for a building, from what it is, how tall and how big (make-city.py's).
function styleOf( kind, subtype, material, top, area, h ) {

	if ( SHEDS.has( kind ) || subtype === 'outbuilding' ) return 'shed';
	if ( HOUSES.has( kind ) || ( ( ! kind || kind === 'residential' ) && top <= 11 && area < 260 ) ) return h % 10 < 3 ? 'house_stucco' : 'house_siding';
	if ( material === 'brick' ) return h % 3 === 0 ? 'brick_brown' : 'brick_red';
	if ( material === 'glass' ) return h % 4 === 0 ? 'glass_dark' : h % 2 ? 'glass_teal' : 'glass_blue';
	if ( material === 'stone' ) return 'civic';
	if ( material === 'metal' ) return 'industrial';
	if ( material === 'wood' ) return 'house_siding';
	if ( CIVIC.has( kind ) || subtype === 'civic' || subtype === 'religious' || subtype === 'education' ) return 'civic';
	if ( INDUSTRY.has( kind ) || subtype === 'industrial' ) return 'industrial';
	const lives = kind === 'apartments' || kind === 'dormitory' || subtype === 'residential';
	const works = kind === 'office' || kind === 'commercial' || kind === 'hotel';
	if ( top >= 40 ) {

		if ( works ) return [ 'glass_teal', 'glass_blue', 'glass_dark', 'glass_teal', 'glass_blue' ][ h % 5 ];
		if ( lives ) return 'balcony_tower';
		return [ 'balcony_tower', 'glass_teal', 'balcony_tower', 'glass_blue', 'balcony_tower', 'glass_dark' ][ h % 6 ];

	}

	if ( ( kind === 'retail' || kind === 'supermarket' || subtype === 'commercial' ) && top <= 16 ) return 'shopfront';
	if ( lives || kind === 'hotel' ) return top < 24 || h % 3 ? 'stucco_apartments' : 'balcony_tower';
	if ( kind === 'office' ) return h % 2 ? 'concrete_office' : 'glass_blue';
	if ( top <= 14 ) return [ 'shopfront', 'stucco_apartments', 'concrete_office', 'shopfront' ][ h % 4 ];
	return [ 'concrete_office', 'stucco_apartments', 'balcony_tower', 'glass_blue' ][ h % 4 ];

}

const area2 = ring => {

	let a = 0;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) a += ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( ring[ j ][ 1 ] + ring[ i ][ 1 ] );
	return a / 2;

};

// A ring cut to a box (Sutherland–Hodgman).
function clipRing( ring, x0, y0, x1, y1 ) {

	const edges = [ [ 0, x0, 1 ], [ 0, x1, - 1 ], [ 1, y0, 1 ], [ 1, y1, - 1 ] ];
	let out = ring;
	for ( const [ axis, at, sign ] of edges ) {

		const from = out;
		out = [];
		for ( let i = 0; i < from.length; i ++ ) {

			const a = from[ i ], b = from[ ( i + 1 ) % from.length ];
			const ina = ( a[ axis ] - at ) * sign >= 0, inb = ( b[ axis ] - at ) * sign >= 0;
			if ( ina ) out.push( a );
			if ( ina !== inb ) {

				const t = ( at - a[ axis ] ) / ( b[ axis ] - a[ axis ] );
				out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] );

			}

		}

		if ( out.length < 3 ) return [];

	}

	return out;

}

// A line cut to a box: its pieces inside.
function clipLine( line, x0, y0, x1, y1 ) {

	const pieces = [];
	let piece = null;
	for ( let i = 0; i < line.length - 1; i ++ ) {

		let [ ax, ay ] = line[ i ], [ bx, by ] = line[ i + 1 ];
		let t0 = 0, t1 = 1;
		const dx = bx - ax, dy = by - ay;
		let ok = true;
		for ( const [ p, q ] of [ [ - dx, ax - x0 ], [ dx, x1 - ax ], [ - dy, ay - y0 ], [ dy, y1 - ay ] ] ) {

			if ( p === 0 ) { if ( q < 0 ) ok = false; continue; }
			const r = q / p;
			if ( p < 0 ) { if ( r > t1 ) ok = false; else if ( r > t0 ) t0 = r; } else if ( r < t0 ) ok = false; else if ( r < t1 ) t1 = r;

		}

		if ( ! ok ) { piece = null; continue; }
		const a = [ ax + dx * t0, ay + dy * t0 ], b = [ ax + dx * t1, ay + dy * t1 ];
		if ( ! piece || t0 > 0 ) pieces.push( piece = [ a ] );
		piece.push( b );
		if ( t1 < 1 ) piece = null;

	}

	return pieces.filter( p => p.length >= 2 );

}

const dm = points => points.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );

// Corners nearer than `least` m to the one before go, so a wall isn't cut into slivers.
function tidy( ring, least = 0.15 ) {

	const out = [];
	for ( const p of ring ) {

		const last = out[ out.length - 1 ];
		if ( ! last || Math.hypot( p[ 0 ] - last[ 0 ], p[ 1 ] - last[ 1 ] ) >= least ) out.push( p );

	}

	while ( out.length > 3 && Math.hypot( out[ 0 ][ 0 ] - out[ out.length - 1 ][ 0 ], out[ 0 ][ 1 ] - out[ out.length - 1 ][ 1 ] ) < least ) out.pop();
	return out;

}

let latest = null;
// The newest release of Overture's tiles (they keep a few months of them).
async function release( fetcher ) {

	if ( latest ) return latest;
	try {

		const text = await ( await fetcher( `${ BUCKET }/?list-type=2&prefix=tiles/&delimiter=/` ) ).text();
		const all = [ ...text.matchAll( /tiles\/(\d{4}-\d{2}-\d{2}\.\d+)\//g ) ].map( m => m[ 1 ] ).sort();
		if ( all.length ) latest = all[ all.length - 1 ];

	} catch { /* the one known when this was written */ }

	return latest ??= '2026-12-16.0';

}

// lat, lon: the middle; half: the square's half side (m); decodeElevation( url ) -> { width, height,
// data } (RGBA bytes); progress( share, label ). Answers the city as loadCity gives it (the ground
// read: heights in m and each spot's kind), and how long each part took.
// For an area joined to one already built (the next square over, main.js's outskirts): `cos`, the
// first one's own east-west scale, so both lie on one flat map and their streets meet; and `shift`,
// how far the first one's ground was moved down ({ columns, rows, spacing, half, values, dx, dy }:
// its grid, and where its middle is from this one's, m), so the heights meet at the join.
export async function buildPlace( { lat, lon, half: asked, name = 'Somewhere', decodeElevation, progress = () => {}, fetcher = fetch, cos = null, shift = null } ) {

	const began = Date.now();
	const cos0 = cos ?? Math.cos( lat * Math.PI / 180 );
	const project = ( la, lo ) => [ ( lo - lon ) * Math.PI / 180 * R * cos0, ( la - lat ) * Math.PI / 180 * R ];
	// The square's half side: as asked, or (below) by how built-up the place is.
	let half = asked ?? 1100, south, north, west, east;
	const frame = () => {

		south = lat - half / R * 180 / Math.PI; north = lat + half / R * 180 / Math.PI;
		west = lon - half / ( R * cos0 ) * 180 / Math.PI; east = lon + half / ( R * cos0 ) * 180 / Math.PI;

	};

	frame();
	const tileX = ( lo, z ) => ( lo + 180 ) / 360 * 2 ** z;
	const tileY = ( la, z ) => ( 1 - Math.asinh( Math.tan( la * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** z;
	const lonOf = ( x, z ) => x / 2 ** z * 360 - 180;
	const latOf = ( y, z ) => Math.atan( Math.sinh( Math.PI * ( 1 - 2 * y / 2 ** z ) ) ) * 180 / Math.PI;
	const tilesOver = z => {

		const list = [];
		for ( let x = Math.floor( tileX( west, z ) ); x <= Math.floor( tileX( east, z ) ); x ++ ) for ( let y = Math.floor( tileY( north, z ) ); y <= Math.floor( tileY( south, z ) ); y ++ ) list.push( [ z, x, y ] );
		return list;

	};

	progress( 0.02, 'Finding the map' );
	const version = await release( fetcher );
	// A small town gets a wider square than a city's middle: about 11,000 buildings' worth, from
	// 2.2 to 6 km across, by the most built-up of the nine map tiles around the spot.
	if ( ! asked ) try {

		const archive = new PMTiles( `${ BUCKET }/tiles/${ version }/buildings.pmtiles` );
		const z = 14, x = Math.floor( tileX( lon, z ) ), y = Math.floor( tileY( lat, z ) );
		const counts = await Promise.all( [ - 1, 0, 1 ].flatMap( dx => [ - 1, 0, 1 ].map( async dy => {

			const tile = await archive.getZxy( z, x + dx, y + dy );
			return tile?.data ? new VectorTile( new Pbf( new Uint8Array( tile.data ) ) ).layers.building?.length ?? 0 : 0;

		} ) ) );
		const side = 2 * Math.PI * R * cos0 / 2 ** z / 1000;
		const density = Math.max( 1, Math.max( ...counts ) / ( side * side ) );
		half = Math.round( Math.max( 1100, Math.min( 3000, Math.sqrt( 11000 / density ) * 500 ) ) / 100 ) * 100;
		frame();

	} catch { /* the usual size */ }

	// Each theme's layers, a tile at a time: features as [ kind of shape, rings or lines in m, properties ],
	// polygons cut to their own tile so the halves of one that crosses a tile's edge meet without overlap.
	async function read( theme, most ) {

		const archive = new PMTiles( `${ BUCKET }/tiles/${ version }/${ theme }.pmtiles` );
		const header = await archive.getHeader();
		const z = Math.min( header.maxZoom, most );
		const layers = {};
		let bytes = 0;
		await Promise.all( tilesOver( z ).map( async ( [ , x, y ] ) => {

			const tile = await archive.getZxy( z, x, y );
			if ( ! tile?.data ) return;
			bytes += tile.data.byteLength;
			const vt = new VectorTile( new Pbf( new Uint8Array( tile.data ) ) );
			for ( const layer in vt.layers ) {

				const L = vt.layers[ layer ], E = L.extent;
				const toMetres = p => project( latOf( y + p.y / E, z ), lonOf( x + p.x / E, z ) );
				const [ bx0, by1 ] = project( latOf( y, z ), lonOf( x, z ) ), [ bx1, by0 ] = project( latOf( y + 1, z ), lonOf( x + 1, z ) );
				const into = layers[ layer ] ??= [];
				for ( let i = 0; i < L.length; i ++ ) {

					const f = L.feature( i );
					const shapes = f.loadGeometry().map( ring => ring.map( toMetres ) );
					if ( f.type === 3 ) {

						for ( const ring of shapes ) {

							// (Closed rings come with their first point again; outer rings only: a hole is positive here.)
							ring.pop();
							if ( ring.length < 3 || area2( ring ) > 0 ) continue;
							const cut = clipRing( ring, bx0, by0, bx1, by1 );
							if ( cut.length >= 3 ) into.push( [ 3, cut, f.properties ] );

						}

					} else if ( f.type === 2 ) for ( const line of shapes ) for ( const piece of clipLine( line, bx0, by0, bx1, by1 ) ) into.push( [ 2, piece, f.properties ] );
					else for ( const [ p ] of shapes ) if ( p[ 0 ] >= bx0 && p[ 0 ] < bx1 && p[ 1 ] >= by0 && p[ 1 ] < by1 ) into.push( [ 1, p, f.properties ] );

				}

			}

		} ) );
		return { layers, bytes };

	}

	progress( 0.06, 'Reading the map' );
	const t0 = Date.now();
	const [ built, ways, base, elevation ] = await Promise.all( [ read( 'buildings', 14 ), read( 'transportation', 14 ), read( 'base', 13 ), readElevation() ] );
	const fetched = Date.now() - t0;
	progress( 0.5, 'Raising the buildings' );
	const inFrame = ( x, y ) => Math.abs( x ) <= half && Math.abs( y ) <= half;

	// Buildings: a building mapped as parts is drawn as its parts.
	const buildings = [];
	const push = ( ring, p, part ) => {

		let cx = 0, cy = 0;
		for ( const q of ring ) { cx += q[ 0 ]; cy += q[ 1 ]; }
		cx /= ring.length; cy /= ring.length;
		if ( ! inFrame( cx, cy ) ) return;
		ring = tidy( ring );
		const area = Math.abs( area2( ring ) );
		if ( ring.length < 3 || area < 4 ) return;
		if ( p.is_underground ) return;
		const kind = p.class ?? '';
		let top = Number.isFinite( p.height ) ? p.height : Number.isFinite( p.num_floors ) ? p.num_floors * FLOOR + ( p.num_floors >= 1 ? 1 : 0 ) : TYPICAL[ kind ] ?? ( area < 60 ? 4 : area < 260 ? 7 : 10 );
		const floor = Number.isFinite( p.min_height ) ? p.min_height : Number.isFinite( p.min_floor ) ? p.min_floor * FLOOR : 0;
		if ( top <= 0 || top <= floor + 0.5 ) return;
		top = Math.min( top, 830 );
		const h = hash( String( p.id ?? `${ cx.toFixed( 1 ) },${ cy.toFixed( 1 ) }` ) );
		const material = { brick: 'brick', glass: 'glass', stone: 'stone', metal: 'metal', wood: 'wood', concrete: '' }[ p.facade_material ] ?? '';
		const style = styleOf( kind, p.subtype ?? '', material, top, area, h );
		const tints = TINTS[ style ];
		const fill = /^#[0-9a-f]{6}$/i.test( p.facade_color ?? '' ) ? p.facade_color.toLowerCase() : tints ? tints[ h % tints.length ] : ( top > 40 ? TALL : LOW )[ h % ( top > 40 ? TALL : LOW ).length ];
		// A pitched roof where it's mapped, or on a house whose footprint is near enough a rectangle.
		let roof = 0;
		let shape = ROOF_SHAPES[ p.roof_shape ];
		if ( ! shape && p.roof_shape !== 'flat' && ( style === 'house_siding' || style === 'house_stucco' || ( style === 'shed' && h % 3 === 0 ) ) ) shape = ( h >>> 4 ) % 20 < 9 ? 'hipped' : 'gabled';
		if ( shape && ! part ) {

			const [ long, short, box ] = bounds( ring );
			if ( shape === 'dome' || area >= 0.72 * box ) {

				let high = Number.isFinite( p.roof_height ) ? p.roof_height : shape === 'dome' ? short * 0.5 : shape === 'skillion' ? Math.min( 2.5, short * 0.2 ) : Math.min( 4.5, short * 0.34 );
				high = Math.min( high, ( top - floor ) * 0.6 );
				roof = [ shape, Math.round( high * 10 ), /^#[0-9a-f]{6}$/i.test( p.roof_color ?? '' ) ? p.roof_color.toLowerCase() : ROOF_TINTS[ ( h >>> 8 ) % ROOF_TINTS.length ] ];
				void long;

			}

		}

		buildings.push( [ dm( ring ), Math.round( floor * 10 ), Math.round( top * 10 ), fill, STYLES.indexOf( style ), roof ] );

	};

	for ( const [ , ring, p ] of built.layers.building ?? [] ) if ( ! p.has_parts ) push( ring, p, false );
	for ( const [ , ring, p ] of built.layers.building_part ?? [] ) push( ring, p, true );

	// The walls that stand on the ground, by 20 m squares, to ask how far a street's middle is from the nearest.
	const CELL = 20, walls = new Map();
	for ( const [ ring, floor ] of buildings ) {

		if ( floor > 30 ) continue;
		for ( let i = 0; i < ring.length; i += 2 ) {

			const j = ( i + 2 ) % ring.length;
			const x0 = ring[ i ] / 10, y0 = ring[ i + 1 ] / 10, x1 = ring[ j ] / 10, y1 = ring[ j + 1 ] / 10;
			const edge = [ x0, y0, x1, y1 ];
			for ( let cx = Math.floor( Math.min( x0, x1 ) / CELL ); cx <= Math.floor( Math.max( x0, x1 ) / CELL ); cx ++ ) for ( let cy = Math.floor( Math.min( y0, y1 ) / CELL ); cy <= Math.floor( Math.max( y0, y1 ) / CELL ); cy ++ ) {

				const key = cx * 4096 + cy;
				let list = walls.get( key );
				if ( ! list ) walls.set( key, list = [] );
				list.push( edge );

			}

		}

	}

	// How far ( x, y ) is from the nearest wall, up to 20 m.
	const clear = ( x, y ) => {

		let best = CELL;
		const cx = Math.floor( x / CELL ), cy = Math.floor( y / CELL );
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const [ x0, y0, x1, y1 ] of walls.get( ( cx + dx ) * 4096 + cy + dy ) ?? [] ) {

			const ex = x1 - x0, ey = y1 - y0, l2 = ex * ex + ey * ey;
			const t = l2 ? Math.max( 0, Math.min( 1, ( ( x - x0 ) * ex + ( y - y0 ) * ey ) / l2 ) ) : 0;
			const d = Math.hypot( x - x0 - ex * t, y - y0 - ey * t );
			if ( d < best ) best = d;

		}

		return best;

	};

	// A street cut into runs of about 50 m, so a pinch between two houses narrows only its own run.
	const runs = line => {

		const out = [];
		let run = [ line[ 0 ] ], length = 0;
		for ( let i = 1; i < line.length; i ++ ) {

			run.push( line[ i ] );
			length += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			if ( length >= 50 && i < line.length - 1 ) { out.push( run ); run = [ line[ i ] ]; length = 0; }

		}

		out.push( run );
		return out;

	};

	// The least room along a run: its middle's distance to a wall, asked every 5 m or so.
	const room = run => {

		let least = CELL;
		for ( let i = 1; i < run.length; i ++ ) {

			const [ x0, y0 ] = run[ i - 1 ], [ x1, y1 ] = run[ i ];
			const steps = Math.max( 1, Math.ceil( Math.hypot( x1 - x0, y1 - y0 ) / 5 ) );
			for ( let k = 0; k <= steps; k ++ ) least = Math.min( least, clear( x0 + ( x1 - x0 ) * k / steps, y0 + ( y1 - y0 ) * k / steps ) );

		}

		return least;

	};

	progress( 0.62, 'Laying the streets' );
	const roads = [];
	let nearest = null;
	for ( const [ type, line, p ] of ways.layers.segment ?? [] ) {

		if ( type !== 2 || p.subtype !== 'road' ) continue;
		const kind = p.class ?? 'unknown';
		const path = PATHS[ kind ];
		let width = path ?? ROADS[ kind ];
		if ( ! width ) continue;
		if ( /is_tunnel|is_under_construction|is_indoor/.test( p.road_flags ?? '' ) ) continue;
		// (A sidewalk or a crossing mapped as its own line: the street already brings its own.)
		if ( p.subclass === 'sidewalk' || p.subclass === 'crosswalk' || p.subclass === 'cycle_crossing' ) continue;
		const mapped = width;
		for ( const whole of clipLine( line, - half, - half, half, half ) ) for ( const piece of runs( whole ) ) {

			// An old town's lane is as wide as its houses leave it, whatever its class says: with
			// sidewalks (2.5 m a side from 6 m up) where they fit, without where they don't.
			const free = room( piece );
			width = mapped;
			if ( path ) width = Math.max( 1.4, Math.min( mapped, 2 * ( free - 0.2 ) ) );
			else if ( mapped >= 6 && mapped / 2 + 2.7 > free ) width = 2 * ( free - 2.7 ) >= 6 ? Math.floor( 2 * ( free - 2.7 ) * 2 ) / 2 : Math.max( 3, Math.min( 5.5, Math.floor( 2 * ( free - 0.3 ) * 2 ) / 2 ) );
			else if ( mapped < 6 ) width = Math.max( 3, Math.min( mapped, Math.floor( 2 * ( free - 0.3 ) * 2 ) / 2 ) );

			let length = 0;
			for ( let i = 1; i < piece.length; i ++ ) length += Math.hypot( piece[ i ][ 0 ] - piece[ i - 1 ][ 0 ], piece[ i ][ 1 ] - piece[ i - 1 ][ 1 ] );
			if ( length < 1 ) continue;
			const cls = path ? 'path' : kind === 'motorway' || kind === 'trunk' || kind === 'primary' || kind === 'secondary' ? 'major' : 'minor';
			roads.push( [ dm( piece ), width, cls ] );
			// Where a drive starts: on the street nearest the middle.
			if ( ! path && kind !== 'motorway' && kind !== 'service' ) for ( let i = 1; i < piece.length; i ++ ) {

				const mx = ( piece[ i ][ 0 ] + piece[ i - 1 ][ 0 ] ) / 2, my = ( piece[ i ][ 1 ] + piece[ i - 1 ][ 1 ] ) / 2, d = Math.hypot( mx, my );
				if ( ! nearest || d < nearest.d ) nearest = { d, at: [ + mx.toFixed( 1 ), + my.toFixed( 1 ) ], heading: Math.round( Math.atan2( piece[ i ][ 0 ] - piece[ i - 1 ][ 0 ], piece[ i ][ 1 ] - piece[ i - 1 ][ 1 ] ) * 180 / Math.PI ) };

			}

		}

	}

	progress( 0.72, 'Shaping the ground' );
	// The ground: a height every `spacing` m, rows from the north, and what each spot is.
	const spacing = 10;
	const columns = Math.round( 2 * half / spacing ) + 1, rows = columns;
	const heights = new Float32Array( columns * rows ), kinds = new Uint8Array( columns * rows );
	const unproject = ( x, y ) => [ lat + y / R * 180 / Math.PI, lon + x / ( R * cos0 ) * 180 / Math.PI ];
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const [ la, lo ] = unproject( - half + c * spacing, half - r * spacing );
		heights[ r * columns + c ] = elevation.at( la, lo );

	}

	// How high the place is (m above the sea), before its waters are brought to 0: for its climate.
	let raised = 0;
	for ( let i = 0; i < heights.length; i ++ ) raised += ( Number.isFinite( heights[ i ] ) ? heights[ i ] : 0 ) / heights.length;
	// Each spot's real height above the sea (the ground is moved down to its waters further on): the snow's.
	const real = heights.slice();

	// A row or column of the model that's far off both its neighbours 30 m either side, which agree
	// with each other, is a fault in it: it takes their middle.
	for ( const [ dr, dc ] of [ [ 3, 0 ], [ 0, 3 ] ] ) {

		const from = heights.slice();
		for ( let r = dr; r < rows - dr; r ++ ) for ( let c = dc; c < columns - dc; c ++ ) {

			const a = from[ ( r - dr ) * columns + c - dc ], b = from[ ( r + dr ) * columns + c + dc ], mid = ( a + b ) / 2;
			if ( Math.abs( from[ r * columns + c ] - mid ) > 60 + Math.abs( a - b ) * 1.5 ) heights[ r * columns + c ] = mid;

		}

	}

	// (The model's steps and the roofs it sometimes keeps, smoothed a little.)
	for ( let pass = 0; pass < 2; pass ++ ) {

		const from = heights.slice();
		for ( let r = 1; r < rows - 1; r ++ ) for ( let c = 1; c < columns - 1; c ++ ) {

			const i = r * columns + c;
			heights[ i ] = ( from[ i ] * 4 + from[ i - 1 ] + from[ i + 1 ] + from[ i - columns ] + from[ i + columns ] ) / 8;

		}

	}

	const counts = {};
	const wood = new Uint8Array( columns * rows );
	const paint = ( ring, kind, into = kinds ) => {

		let y0 = Infinity, y1 = - Infinity;
		for ( const p of ring ) { y0 = Math.min( y0, p[ 1 ] ); y1 = Math.max( y1, p[ 1 ] ); }
		const r0 = Math.max( 0, Math.ceil( ( half - y1 ) / spacing ) ), r1 = Math.min( rows - 1, Math.floor( ( half - y0 ) / spacing ) );
		for ( let r = r0; r <= r1; r ++ ) {

			const y = half - r * spacing;
			const xs = [];
			for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

				const a = ring[ i ], b = ring[ j ];
				if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) ) xs.push( a[ 0 ] + ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) * ( b[ 0 ] - a[ 0 ] ) );

			}

			xs.sort( ( a, b ) => a - b );
			for ( let k = 0; k + 1 < xs.length; k += 2 ) {

				const c0 = Math.max( 0, Math.ceil( ( xs[ k ] + half ) / spacing ) ), c1 = Math.min( columns - 1, Math.floor( ( xs[ k + 1 ] + half ) / spacing ) );
				for ( let c = c0; c <= c1; c ++ ) into[ r * columns + c ] = kind;

			}

		}

	};

	const polygons = ( layer, test ) => ( base.layers[ layer ] ?? [] ).filter( ( [ type, , p ] ) => type === 3 && test( p ) );
	for ( const [ , ring ] of polygons( 'land_use', p => GREEN_USE.has( p.subtype ) || p.class === 'grass' || p.class === 'meadow' || p.class === 'garden' ) ) paint( ring, GREEN );
	for ( const [ , ring ] of polygons( 'land', p => GREEN_LAND.has( p.subtype ) ) ) paint( ring, GREEN );
	for ( const [ , ring ] of polygons( 'land', p => p.subtype === 'sand' ) ) paint( ring, SAND );
	for ( const [ , ring ] of polygons( 'land_use', p => p.class === 'beach' ) ) paint( ring, SAND );
	for ( const [ , ring ] of polygons( 'water', p => p.subtype !== 'ocean' && p.class !== 'swimming_pool' && p.class !== 'fountain' ) ) paint( ring, LAKE );
	for ( const [ , ring ] of polygons( 'water', p => p.subtype === 'ocean' ) ) paint( ring, SEA );
	for ( const [ , ring ] of polygons( 'land', p => p.subtype === 'forest' ) ) paint( ring, 1, wood );
	for ( const [ , ring ] of polygons( 'land_use', p => p.class === 'forest' ) ) paint( ring, 1, wood );
	// What covers the ground nobody mapped (the big patches first, so a clearing in a forest stays).
	const cover = new Uint8Array( columns * rows );
	{

		const span = ring => { let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity; for ( const q of ring ) { x0 = Math.min( x0, q[ 0 ] ); x1 = Math.max( x1, q[ 0 ] ); y0 = Math.min( y0, q[ 1 ] ); y1 = Math.max( y1, q[ 1 ] ); } return ( x1 - x0 ) * ( y1 - y0 ); };
		const patches = polygons( 'land_cover', q => COVER[ q.subtype ] ).map( ( [ , ring, q ] ) => [ span( ring ), ring, COVER[ q.subtype ] ] ).sort( ( a, b ) => b[ 0 ] - a[ 0 ] );
		for ( const [ , ring, kind ] of patches ) paint( ring, kind, cover );

	}

	// A lake or a wide river is water to sail like the sea. The game's water lies at height 0, so
	// the ground is lowered to bring each big water there: by the level of the nearest one, spread
	// smoothly between them (a river's fall along its valley goes with it; the hills beside keep
	// their height above their water). A pond stays a painted patch.
	const before = heights.slice();
	if ( shift ) {

		// Joined to an area already built: moved down as that one was at its nearest spot, so the two
		// meet. A water that comes out at its level is sailed like its own; one higher up stays a patch.
		const { columns: sc, rows: sr, spacing: ss, half: sh, values, dx, dy } = shift;
		for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

			const x = - half + c * spacing - dx, y = half - r * spacing - dy;
			const cc = Math.min( sc - 1, Math.max( 0, Math.round( ( x + sh ) / ss ) ) ), rr = Math.min( sr - 1, Math.max( 0, Math.round( ( sh - y ) / ss ) ) );
			const i = r * columns + c;
			heights[ i ] -= values[ rr * sc + cc ];
			if ( kinds[ i ] === LAKE && heights[ i ] < 1.2 ) kinds[ i ] = SEA;

		}

	} else {

		const level = new Float32Array( columns * rows ).fill( NaN ), seen = new Uint8Array( columns * rows );
		const queue = new Int32Array( columns * rows );
		let any = false;
		for ( let i = 0; i < kinds.length; i ++ ) {

			if ( seen[ i ] ) continue;
			if ( kinds[ i ] === SEA ) { level[ i ] = 0; any = true; continue; }
			if ( kinds[ i ] !== LAKE || seen[ i ] ) continue;
			// One water: its cells, flood-filled.
			let head = 0, tail = 0;
			queue[ tail ++ ] = i; seen[ i ] = 1;
			while ( head < tail ) {

				const k = queue[ head ++ ], r = ( k / columns ) | 0, c = k - r * columns;
				for ( const [ dr, dc ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

					const rr = r + dr, cc = c + dc;
					if ( rr < 0 || cc < 0 || rr >= rows || cc >= columns ) continue;
					const j = rr * columns + cc;
					if ( kinds[ j ] === LAKE && ! seen[ j ] ) { seen[ j ] = 1; queue[ tail ++ ] = j; }

				}

			}

			if ( tail < 150 ) continue;
			const cells = Array.from( queue.subarray( 0, tail ) );
			const sorted = cells.map( k => heights[ k ] ).sort( ( a, b ) => a - b );
			const middle = sorted[ sorted.length >> 1 ], still = sorted[ Math.floor( sorted.length * 0.9 ) ] - sorted[ Math.floor( sorted.length * 0.1 ) ] < 4;
			for ( const k of cells ) { level[ k ] = still ? middle : heights[ k ]; kinds[ k ] = SEA; }
			any = true;

		}

		if ( any ) {

			// Every spot takes its nearest water's level, then the levels are blurred over 400 m.
			let head = 0, tail = 0;
			for ( let i = 0; i < level.length; i ++ ) if ( ! Number.isNaN( level[ i ] ) ) queue[ tail ++ ] = i;
			while ( head < tail ) {

				const k = queue[ head ++ ], r = ( k / columns ) | 0, c = k - r * columns;
				for ( const [ dr, dc ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

					const rr = r + dr, cc = c + dc;
					if ( rr < 0 || cc < 0 || rr >= rows || cc >= columns ) continue;
					const j = rr * columns + cc;
					if ( Number.isNaN( level[ j ] ) ) { level[ j ] = level[ k ]; queue[ tail ++ ] = j; }

				}

			}

			const reach = 20, line = new Float32Array( Math.max( columns, rows ) );
			for ( let pass = 0; pass < 2; pass ++ ) for ( const across of [ true, false ] ) {

				const count = across ? columns : rows, lines = across ? rows : columns;
				for ( let l = 0; l < lines; l ++ ) {

					const at = k => across ? l * columns + k : k * columns + l;
					for ( let k = 0; k < count; k ++ ) line[ k ] = level[ at( k ) ];
					let sum = 0, n = 0;
					for ( let k = 0; k < Math.min( count, reach ); k ++ ) { sum += line[ k ]; n ++; }
					for ( let k = 0; k < count; k ++ ) {

						if ( k + reach < count ) { sum += line[ k + reach ]; n ++; }
						if ( k - reach - 1 >= 0 ) { sum -= line[ k - reach - 1 ]; n --; }
						level[ at( k ) ] = sum / n;

					}

				}

			}

			for ( let i = 0; i < heights.length; i ++ ) heights[ i ] -= level[ i ];

		} else {

			// No water to sail: the ground keeps its shape, lowered so its lowest spot is just above 0.
			let low = Infinity;
			for ( const h of heights ) low = Math.min( low, h );
			if ( low > 2 ) for ( let i = 0; i < heights.length; i ++ ) heights[ i ] -= low - 2;

		}

	}

	// How far each spot was moved down: an area joined to this one later is moved the same.
	const moved = new Float32Array( heights.length );
	for ( let i = 0; i < heights.length; i ++ ) moved[ i ] = before[ i ] - heights[ i ];
	for ( let i = 0; i < heights.length; i ++ ) heights[ i ] = kinds[ i ] === SEA ? SEA_BED : Math.max( heights[ i ], 0.4 );

	// Outside the town the ground is what covers it: a mapped wood is forest, and land nobody mapped,
	// 20 m and more from any building, takes the land cover's kind (forest, scrub, meadow, fields,
	// bare ground, snow, tundra, marsh). A slope too steep to hold soil is rock whatever grows round it.
	// props.js plants each kind; build.js colours it.
	{

		const tally = {};
		const snowLine = snowLineAt( lat );
		counts.snowLine = Math.round( snowLine );
		for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

			const i = r * columns + c;
			const was = kinds[ i ];
			if ( was !== LAND && was !== GREEN ) continue;
			const x = - half + c * spacing, y = half - r * spacing;
			if ( wood[ i ] ) kinds[ i ] = FOREST;
			else if ( was === LAND && cover[ i ] && clear( x, y ) >= CELL ) kinds[ i ] = cover[ i ];
			if ( r > 0 && c > 0 && r < rows - 1 && c < columns - 1 && ( kinds[ i ] !== LAND || clear( x, y ) >= CELL ) ) {

				const slope = Math.hypot( heights[ i + 1 ] - heights[ i - 1 ], heights[ i + columns ] - heights[ i - columns ] ) / ( 2 * spacing );
				if ( slope > 1.05 ) kinds[ i ] = ROCK;

			}
			// Above the snow line: snow, in patches over its lowest 200 m; a forest there is a snowy one,
			// and a cliff stays bare rock.
			if ( kinds[ i ] !== ROCK && real[ i ] > snowLine - 200 ) {

				const patch = ( hash( `${ Math.floor( x / 40 ) },${ Math.floor( y / 40 ) }s` ) % 1000 ) / 1000;
				if ( real[ i ] > snowLine - 200 * patch ) kinds[ i ] = kinds[ i ] === FOREST ? FROST : SNOW;

			}
			if ( kinds[ i ] !== was ) tally[ KINDS[ kinds[ i ] ] ] = ( tally[ KINDS[ kinds[ i ] ] ] ?? 0 ) + 1;

		}

		counts.cover = tally;
		// How much of the open country is bare ground: a dry place's sign (looks.js).
		const open = Object.values( tally ).reduce( ( a, b ) => a + b, 0 );
		counts.dry = open > 2000 ? + ( ( ( tally.bare ?? 0 ) + ( tally.scrub ?? 0 ) * 0.4 ) / open ).toFixed( 2 ) : 0;

	}

	progress( 0.82, 'Planting the trees' );
	const props = { bench: [], hydrant: [], lamp: [], signal: [], stop: [], tree: [] };
	const put = ( kind, [ x, y ] ) => inFrame( x, y ) && props[ kind ].push( Math.round( x * 10 ), Math.round( y * 10 ) );
	for ( const [ type, at, p ] of base.layers.land ?? [] ) if ( type === 1 && p.class === 'tree' ) put( 'tree', at );
	for ( const [ type, at, p ] of base.layers.infrastructure ?? [] ) {

		if ( type !== 1 ) continue;
		const kind = { street_lamp: 'lamp', traffic_signals: 'signal', bus_stop: 'stop', bench: 'bench', picnic_table: 'bench', fire_hydrant: 'hydrant' }[ p.class ];
		if ( kind ) put( kind, at );

	}

	const start = nearest ?? { at: [ 0, 0 ], heading: 0 };
	const city = {
		id: 'place', name, credit: PLACE_CREDIT, origin: [ lat, lon ], size: [ 2 * half, 2 * half ], raised: Math.round( raised ), dry: counts.dry ?? 0, cos: cos0,
		starts: [ { name, at: start.at, heading: start.heading } ],
		ground: { columns, rows, spacing, west: - half, north: half, kinds_names: KINDS, heights, kinds, moved },
		styles: STYLES, buildings, roads, landmarks: [], props, named_roads: {}, bridges: [],
	};
	progress( 0.9, 'Nearly there' );
	return { city, took: { all: Date.now() - began, fetched }, counts: { ...counts, buildings: buildings.length, roads: roads.length, trees: props.tree.length / 2, bytes: built.bytes + ways.bytes + base.bytes + elevation.bytes, release: version } };

	// The elevation tiles over the square, and the height (m) at a latitude and longitude between
	// their points.
	async function readElevation() {

		const z = 14;
		const tiles = new Map();
		let bytes = 0;
		await Promise.all( tilesOver( z ).map( async ( [ , x, y ] ) => {

			try {

				const picture = await decodeElevation( `${ ELEVATION }/${ z }/${ x }/${ y }.png` );
				tiles.set( `${ x },${ y }`, picture );
				bytes += picture.bytes ?? 0;

			} catch { /* flat there */ }

		} ) );
		const sample = ( px, py ) => {

			const tx = Math.floor( px / 256 ), ty = Math.floor( py / 256 );
			const t = tiles.get( `${ tx },${ ty }` );
			if ( ! t ) return null;
			const i = ( ( py - ty * 256 ) * t.width + ( px - tx * 256 ) ) * 4;
			const h = t.data[ i ] * 256 + t.data[ i + 1 ] + t.data[ i + 2 ] / 256 - 32768;
			// (Some tiles carry a row of nonsense, kilometres down: no land is below the Dead Sea's shore.)
			return h < - 450 || h > 8900 ? null : h;

		};

		return {
			bytes,
			at( la, lo ) {

				const fx = tileX( lo, z ) * 256 - 0.5, fy = tileY( la, z ) * 256 - 0.5;
				const x0 = Math.floor( fx ), y0 = Math.floor( fy ), ax = fx - x0, ay = fy - y0;
				const a = sample( x0, y0 ), b = sample( x0 + 1, y0 ), c = sample( x0, y0 + 1 ), d = sample( x0 + 1, y0 + 1 );
				const fallback = a ?? b ?? c ?? d ?? 1;
				return ( ( a ?? fallback ) * ( 1 - ax ) + ( b ?? fallback ) * ax ) * ( 1 - ay ) + ( ( c ?? fallback ) * ( 1 - ax ) + ( d ?? fallback ) * ax ) * ay;

			},
		};

	}

}

// A ring's longer and shorter side and the area of the upright box round it at its best turn (a
// coarse stand-in for the smallest box: tried every 7.5°).
function bounds( ring ) {

	let best = null;
	for ( let a = 0; a < 90; a += 7.5 ) {

		const c = Math.cos( a * Math.PI / 180 ), s = Math.sin( a * Math.PI / 180 );
		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( const [ x, y ] of ring ) {

			const u = x * c + y * s, v = - x * s + y * c;
			x0 = Math.min( x0, u ); x1 = Math.max( x1, u ); y0 = Math.min( y0, v ); y1 = Math.max( y1, v );

		}

		const w = x1 - x0, h = y1 - y0;
		if ( ! best || w * h < best[ 2 ] ) best = [ Math.max( w, h ), Math.min( w, h ), w * h ];

	}

	return best;

}
