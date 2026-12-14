// Builds ride mode's set routes (src/drive-app/ride-routes.json) from OpenStreetMap roads and the
// Copernicus 30 m elevation map: each route's road, its line every STEP m and its height there.
//
//   node scripts/build-ride-routes.mjs <osm folder> <dem folder>
//
// The OSM extracts are BBBike's (download.bbbike.org/osm/bbbike/<City>/<City>.osm.pbf; Overpass
// won't answer from the cloud) and the heights Copernicus GLO-30's 1° tiles
// (copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_<N37_00_W123_00>_DEM/...tif).
// Licences (both allow commercial use, with credit, shown on the ride sheet):
// - the roads are © OpenStreetMap contributors, ODbL 1.0 (openstreetmap.org/copyright); the route
//   file is a derived database, so it's under the ODbL too (see the file's own "licence").
// - the heights: Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH
//   2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
//
// A route is waypoints along the roads a rider would take: between each two, the shortest way by
// the roads a bike may ride (no motorways, no footpaths unless bikes are allowed on them).

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromArrayBuffer } from 'geotiff';
import parse from 'tiny-osmpbf';

const STEP = 10;
const R = 6371008.8;

export const ROUTES = [
	{
		id: 'twin-peaks', name: 'Twin Peaks', place: 'San Francisco', osm: 'SanFrancisco', dem: 'N37_00_W123_00',
		blurb: 'From the Castro up the twisting road to the top of the city, with all of San Francisco below.',
		via: [ [ 37.76235, -122.43515 ], [ 37.76170, -122.44170 ], [ 37.75960, -122.44610 ], [ 37.75620, -122.44670 ], [ 37.75290, -122.44770 ] ],
	},
	{
		id: 'golden-gate-hawk-hill', name: 'Golden Gate to Hawk Hill', place: 'San Francisco', osm: 'SanFrancisco', dem: 'N37_00_W123_00',
		blurb: 'Across the Golden Gate Bridge and up Conzelman Road to Hawk Hill, the bridge and the city behind you.',
		via: [ [ 37.80800, -122.47665 ], [ 37.82854, -122.47972 ], [ 37.83324, -122.48349 ], [ 37.82952, -122.48692 ], [ 37.83337, -122.49431 ], [ 37.82699, -122.49927 ] ],
	},
	{
		id: 'lions-gate', name: 'Lions Gate Bridge', place: 'Vancouver', osm: 'Vancouver', dem: 'N49_00_W124_00',
		blurb: 'From the West End through Stanley Park, up the causeway and over the Lions Gate Bridge to the North Shore.',
		via: [ [ 49.29633, - 123.13605 ], [ 49.30920, - 123.14393 ], [ 49.31200, - 123.14159 ], [ 49.32376, - 123.13081 ] ],
	},
	{
		id: 'cypress', name: 'Cypress Mountain', place: 'West Vancouver', osm: 'Vancouver', dem: 'N49_00_W124_00',
		// Its hairpins are cut into a steep, wooded slope, as Flagstaff's are.
		ease: 250,
		blurb: 'Vancouver\'s big climb: Cypress Bowl Road from the highway up to the ski hill, the city and the sea below.',
		via: [ [ 49.34984, - 123.22397 ], [ 49.35168, - 123.20437 ], [ 49.35995, - 123.21109 ], [ 49.39276, - 123.20077 ] ],
	},
	{
		id: 'flagstaff', name: 'Flagstaff Mountain', place: 'Boulder, Colorado', osm: 'Boulder', dem: 'N39_00_W106_00',
		blurb: 'Boulder\'s famous climb: Flagstaff Road from Baseline, hairpins and all, up past Realization Point.',
		// Its hairpins are cut into a steep slope, where the 30 m map mixes in the slope beside them.
		ease: 250,
		via: [ [ 39.99960, -105.28200 ], [ 40.00007, -105.28777 ], [ 39.99973, -105.29073 ], [ 39.99720, -105.30890 ], [ 39.98003, -105.33248 ] ],
	},
];

const ROADS = new Set( [ 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'cycleway', 'road' ] );
const rideable = tags => tags?.highway && ( ROADS.has( tags.highway ) || [ 'yes', 'designated', 'permissive' ].includes( tags.bicycle ) && [ 'footway', 'path', 'pedestrian', 'track' ].includes( tags.highway ) ) && tags.bicycle !== 'no' && tags.access !== 'private' && tags.area !== 'yes';

export function metres( a, b ) {

	const k = Math.cos( ( a[ 0 ] + b[ 0 ] ) / 2 * Math.PI / 180 );
	return Math.hypot( ( b[ 0 ] - a[ 0 ] ) * Math.PI / 180 * R, ( b[ 1 ] - a[ 1 ] ) * Math.PI / 180 * R * k );

}

function graphOf( file ) {

	const { elements } = parse( readFileSync( file ) );
	const at = new Map();
	for ( const e of elements ) if ( e.type === 'node' ) at.set( e.id, [ e.lat, e.lon ] );
	const next = new Map();
	const link = ( a, b, bridge ) => {

		const d = metres( at.get( a ), at.get( b ) );
		if ( ! next.has( a ) ) next.set( a, [] );
		next.get( a ).push( [ b, d, bridge ] );

	};
	for ( const e of elements ) {

		if ( e.type !== 'way' || ! rideable( e.tags ) ) continue;
		for ( let i = 1; i < e.nodes.length; i ++ ) {

			if ( ! at.has( e.nodes[ i - 1 ] ) || ! at.has( e.nodes[ i ] ) ) continue;
			const bridge = !! e.tags.bridge && e.tags.bridge !== 'no';
			link( e.nodes[ i - 1 ], e.nodes[ i ], bridge );
			link( e.nodes[ i ], e.nodes[ i - 1 ], bridge );

		}

	}

	return { at, next };

}

function nearest( { at, next }, p ) {

	let best = null, far = Infinity;
	for ( const id of next.keys() ) {

		const d = metres( at.get( id ), p );
		if ( d < far ) [ best, far ] = [ id, d ];

	}

	if ( far > 60 ) throw new Error( `No road within 60 m of ${ p } (nearest ${ far.toFixed( 0 ) } m)` );
	return best;

}

// Dijkstra, with a plain binary heap.
function shortest( { next }, from, to ) {

	const dist = new Map( [ [ from, 0 ] ] ), prev = new Map();
	const heap = [ [ 0, from ] ];
	const push = item => {

		heap.push( item );
		for ( let i = heap.length - 1; i > 0; ) {

			const p = ( i - 1 ) >> 1;
			if ( heap[ p ][ 0 ] <= heap[ i ][ 0 ] ) break;
			[ heap[ p ], heap[ i ] ] = [ heap[ i ], heap[ p ] ];
			i = p;

		}

	};
	const pop = () => {

		const top = heap[ 0 ], last = heap.pop();
		if ( heap.length ) {

			heap[ 0 ] = last;
			for ( let i = 0; ; ) {

				const l = i * 2 + 1, r = l + 1;
				let m = i;
				if ( l < heap.length && heap[ l ][ 0 ] < heap[ m ][ 0 ] ) m = l;
				if ( r < heap.length && heap[ r ][ 0 ] < heap[ m ][ 0 ] ) m = r;
				if ( m === i ) break;
				[ heap[ m ], heap[ i ] ] = [ heap[ i ], heap[ m ] ];
				i = m;

			}

		}

		return top;

	};
	while ( heap.length ) {

		const [ d, id ] = pop();
		if ( id === to ) break;
		if ( d > dist.get( id ) ) continue;
		for ( const [ n, w ] of next.get( id ) ?? [] ) {

			if ( d + w < ( dist.get( n ) ?? Infinity ) ) {

				dist.set( n, d + w );
				prev.set( n, id );
				push( [ d + w, n ] );

			}

		}

	}

	if ( ! dist.has( to ) ) throw new Error( 'No way between two waypoints' );
	const way = [ to ];
	while ( way[ 0 ] !== from ) way.unshift( prev.get( way[ 0 ] ) );
	return way;

}

// The line every `step` m along it.
export function resample( line, step = STEP ) {

	const out = [ line[ 0 ] ];
	let carry = 0;
	for ( let i = 1; i < line.length; i ++ ) {

		const a = line[ i - 1 ], b = line[ i ];
		const d = metres( a, b );
		let s = step - carry;
		while ( s <= d ) {

			const t = s / d;
			out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, !! b[ 2 ] ] );
			s += step;

		}

		carry = d - ( s - step );

	}

	if ( metres( out.at( - 1 ), line.at( - 1 ) ) > step / 3 ) out.push( line.at( - 1 ) );
	return out;

}

async function demOf( file ) {

	const buf = readFileSync( file );
	const tiff = await fromArrayBuffer( buf.buffer.slice( buf.byteOffset, buf.byteOffset + buf.byteLength ) );
	const image = await tiff.getImage();
	const [ x0, y0 ] = image.getOrigin();
	const [ dx, dy ] = image.getResolution();
	const w = image.getWidth(), h = image.getHeight();
	const [ data ] = await image.readRasters();
	const value = ( i, j ) => data[ Math.min( h - 1, Math.max( 0, j ) ) * w + Math.min( w - 1, Math.max( 0, i ) ) ];
	// Pixel centres: the GeoTIFF's origin is the corner of its first pixel.
	return ( lat, lon ) => {

		const fx = ( lon - x0 ) / dx - 0.5, fy = ( lat - y0 ) / dy - 0.5;
		const i = Math.floor( fx ), j = Math.floor( fy ), tx = fx - i, ty = fy - j;
		return ( value( i, j ) * ( 1 - tx ) + value( i + 1, j ) * tx ) * ( 1 - ty ) + ( value( i, j + 1 ) * ( 1 - tx ) + value( i + 1, j + 1 ) * tx ) * ty;

	};

}

// Over a bridge the elevation map has the water or the valley under it: the deck's height runs
// straight between its ends' instead.
export function bridged( heights, bridge ) {

	const h = heights.slice();
	for ( let i = 0; i < h.length; i ++ ) {

		if ( ! bridge[ i ] ) continue;
		let j = i;
		while ( j < h.length && bridge[ j ] ) j ++;
		const a = h[ Math.max( 0, i - 1 ) ], b = h[ Math.min( h.length - 1, j ) ];
		for ( let k = i; k < j; k ++ ) h[ k ] = a + ( b - a ) * ( k - i + 1 ) / ( j - i + 1 );
		i = j;

	}

	return h;

}

// Metres climbed, counting a rise only once it's more than `gap` m (the map's last few metres of
// noise aren't climbing).
export function climbOf( heights, gap = 3 ) {

	let up = 0, low = heights[ 0 ], high = heights[ 0 ];
	for ( const h of heights ) {

		if ( h > high ) high = h;
		if ( h < high - gap ) {

			if ( high - low > gap ) up += high - low;
			low = high = h;

		}

		if ( h < low ) low = high = h;

	}

	return up + Math.max( 0, high - low > gap ? high - low : 0 );

}

// Heights eased along the road: the elevation map is the surface's (its trees and roofs too), so a
// moving average over `span` m (twice) leaves the road's own rise and fall.
export function smooth( heights, span = 120, step = STEP ) {

	const n = Math.max( 1, Math.round( span / step / 2 ) );
	// First a running median (over 70 m) for the spikes: a roof, a tree, a cliff's edge by a hairpin.
	let h = heights.map( ( _, i ) => heights.slice( Math.max( 0, i - 3 ), i + 4 ).sort( ( a, b ) => a - b )[ Math.floor( Math.min( heights.length, i + 4 ) - Math.max( 0, i - 3 ) ) >> 1 ] );
	for ( let pass = 0; pass < 2; pass ++ ) h = h.map( ( _, i ) => {

		let sum = 0, count = 0;
		for ( let k = - n; k <= n; k ++ ) if ( h[ i + k ] !== undefined ) [ sum, count ] = [ sum + h[ i + k ], count + 1 ];
		return sum / count;

	} );
	return h;

}

async function build( osmDir, demDir ) {

	const graphs = new Map(), dems = new Map();
	const routes = [];
	for ( const route of ROUTES ) {

		if ( ! graphs.has( route.osm ) ) graphs.set( route.osm, graphOf( join( osmDir, `${ route.osm }.osm.pbf` ) ) );
		if ( ! dems.has( route.dem ) ) dems.set( route.dem, await demOf( join( demDir, `${ route.dem }.tif` ) ) );
		const graph = graphs.get( route.osm ), height = dems.get( route.dem );
		const stops = route.via.map( p => nearest( graph, p ) );
		let ids = [ stops[ 0 ] ];
		for ( let i = 1; i < stops.length; i ++ ) ids = ids.concat( shortest( graph, stops[ i - 1 ], stops[ i ] ).slice( 1 ) );
		// Each node with whether the road to it from the one before is a bridge.
		const line = resample( ids.map( ( id, i ) => [ ...graph.at.get( id ), i > 0 && graph.next.get( ids[ i - 1 ] ).find( ( [ n ] ) => n === id )?.[ 2 ] ] ) );
		const ele = smooth( bridged( line.map( ( [ lat, lon ] ) => height( lat, lon ) ), line.map( p => p[ 2 ] ) ), route.ease );
		const points = line.map( ( [ lat, lon ], i ) => [ + lat.toFixed( 6 ), + lon.toFixed( 6 ), + ele[ i ].toFixed( 1 ) ] );
		const climb = climbOf( ele );
		const { via, osm, dem, ease, ...about } = route;
		routes.push( { ...about, km: + ( ( points.length - 1 ) * STEP / 1000 ).toFixed( 2 ), climb: Math.round( climb ), step: STEP, points } );
		console.log( `${ route.name }: ${ ( ( points.length - 1 ) * STEP / 1000 ).toFixed( 2 ) } km, ${ Math.round( climb ) } m up, ${ ele[ 0 ].toFixed( 0 ) } to ${ ele.at( - 1 ).toFixed( 0 ) } m, ${ Math.round( Math.max( ...ele ) ) } m top` );

	}

	return {
		licence: 'Roads © OpenStreetMap contributors (openstreetmap.org/copyright), this data under the Open Database License 1.0; heights from Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA. Built by scripts/build-ride-routes.mjs.',
		routes,
	};

}

if ( import.meta.url === `file://${ process.argv[ 1 ] }` ) {

	const [ osmDir, demDir ] = process.argv.slice( 2 );
	const out = await build( osmDir, demDir );
	writeFileSync( new URL( '../src/drive-app/ride-routes.json', import.meta.url ), JSON.stringify( out ) + '\n' );

}
