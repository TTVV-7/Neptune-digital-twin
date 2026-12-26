import { ROADS, roadsOf, tileOf, tilesNear } from './traffic-rules.js';

// The Earth's road lines (OpenStreetMap's, in OpenFreeMap's vector tiles), fetched by the page itself,
// each tile once a visit, for what goes along them over Google's 3D ground: the made-up traffic
// (traffic.js), and the sights and goals and the line on the road to them (earth-tour.js).

const TILEJSON = 'https://tiles.openfreemap.org/planet';
const TEST = import.meta.env?.DEV ? window.worldDriveTrafficTest ?? null : null;
const M_PER_DEG = 111320;
const RAD = Math.PI / 180;

export function createEarthRoads() {

	// Each tile's roads by "z/x/y" (traffic-rules.js's roadsOf), or null while it's being fetched.
	const tiles = new Map();
	// The tiles themselves, for what else is in them (earth-stunts.js's parks and lanes), till they're
	// taken; the last few only.
	const whole = new Map();
	let template = null, came = 0;

	async function fetchTile( key, { x, y, z } ) {

		tiles.set( key, null );
		try {

			let bytes;
			if ( TEST?.tile ) bytes = await TEST.tile( { x, y, z } );
			else {

				template ??= ( await ( await fetch( TILEJSON ) ).json() ).tiles[ 0 ];
				const res = await fetch( template.replace( '{z}', z ).replace( '{x}', x ).replace( '{y}', y ) );
				if ( ! res.ok ) throw new Error( `${ res.status }` );
				bytes = new Uint8Array( await res.arrayBuffer() );

			}

			tiles.set( key, bytes ? roadsOf( bytes, { x, y, z } ) : [] );
			if ( bytes ) whole.set( key, bytes );
			if ( whole.size > 8 ) whole.delete( whole.keys().next().value );

		} catch {

			// (None there, as far as this visit goes.)
			tiles.set( key, [] );

		}

		came ++;

	}

	return {
		tiles,
		// How many have come: a new number when there are more.
		get came() { return came; },
		// One that's come and hasn't been taken: { key, bytes }, or null.
		take() {

			const [ first ] = whole;
			if ( ! first ) return null;
			whole.delete( first[ 0 ] );
			return { key: first[ 0 ], bytes: first[ 1 ] };

		},
		// Those within `reach` m of a spot, fetched if they haven't been: their keys.
		want( lat, lon, reach ) {

			return tilesNear( lat, lon, reach ).map( tile => {

				const key = `${ tile.z }/${ tile.x }/${ tile.y }`;
				if ( ! tiles.has( key ) ) fetchTile( key, tile );
				return key;

			} );

		},
		// Whether the one a spot's in has come.
		has( lat, lon ) {

			const { x, y, z } = tileOf( lat, lon );
			return !! tiles.get( `${ z }/${ x }/${ y }` );

		},
	};

}

// The spots along the way from one place to another ( { lat, lon } ) to ask for the roads round: every
// `step` m, both ends too, `most` at the most.
export function between( from, to, step = 700, most = 24 ) {

	const north = ( to.lat - from.lat ) * M_PER_DEG, east = ( to.lon - from.lon ) * M_PER_DEG * Math.cos( from.lat * RAD );
	const count = Math.min( most - 1, Math.max( 1, Math.ceil( Math.hypot( east, north ) / step ) ) );
	return Array.from( { length: count + 1 }, ( _, i ) => ( { lat: from.lat + ( to.lat - from.lat ) * i / count, lon: from.lon + ( to.lon - from.lon ) * i / count } ) );

}

// A tile's roads as sight-rules.js's createWays takes a square of streets: { i, j, dx, dy, roads:
// [ [ flat points (0.1 m from the square's middle), width (m), kind ] ], lanes (the one-way ones) }.
// spotOf( lat, lon ) -> [ east, north ] (m); middle: its middle, { lat, lon }.
const WIDTH = { motorway: 14, trunk: 13, primary: 12, secondary: 10, tertiary: 8, minor: 6 };
const MAJOR = new Set( [ 'motorway', 'trunk', 'primary', 'secondary' ] );
export function squareOf( roads, key, middle, spotOf ) {

	const [ , i, j ] = key.split( '/' ).map( Number );
	const [ dx, dy ] = spotOf( middle.lat, middle.lon ).map( v => Math.round( v ) );
	const lanes = {}, out = [];
	for ( const { kind, oneway, points } of roads ) {

		if ( ! ROADS[ kind ] ) continue;
		const flat = [];
		for ( const [ lat, lon ] of oneway < 0 ? points.toReversed() : points ) {

			const [ east, north ] = spotOf( lat, lon );
			const x = Math.round( ( east - dx ) * 10 ), y = Math.round( ( north - dy ) * 10 );
			if ( flat.length && flat.at( - 2 ) === x && flat.at( - 1 ) === y ) continue;
			flat.push( x, y );

		}

		if ( flat.length < 4 ) continue;
		out.push( [ flat, WIDTH[ kind ], MAJOR.has( kind ) ? 'major' : 'street' ] );
		// (createWays knows a one-way street by its first two points, with 16 in the lanes' marks.)
		if ( oneway ) lanes[ flat.slice( 0, 4 ).join() ] = [ 0, 0, 0, 16 ];

	}

	return { i, j, dx, dy, roads: out, lanes, names: null };

}

// The middle of a tile ( "z/x/y" ).
export function middleOf( key ) {

	const [ z, x, y ] = key.split( '/' ).map( Number ), n = 2 ** z;
	return { lat: Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + 0.5 ) / n ) ) ) / RAD, lon: ( x + 0.5 ) / n * 360 - 180 };

}

// The nearest spot on any of these squares' streets to ( east, north ), within `reach` m: { east,
// north, away }, or null.
export function nearestStreet( squares, east, north, reach = 400 ) {

	let best = null, least = reach;
	for ( const { dx, dy, roads } of squares ) for ( const [ flat ] of roads ) for ( let k = 2; k < flat.length; k += 2 ) {

		const ax = flat[ k - 2 ] / 10 + dx, ay = flat[ k - 1 ] / 10 + dy, bx = flat[ k ] / 10 + dx, by = flat[ k + 1 ] / 10 + dy;
		if ( Math.min( ax, bx ) - east > least || east - Math.max( ax, bx ) > least || Math.min( ay, by ) - north > least || north - Math.max( ay, by ) > least ) continue;
		const long = ( bx - ax ) ** 2 + ( by - ay ) ** 2;
		const t = long ? Math.min( 1, Math.max( 0, ( ( east - ax ) * ( bx - ax ) + ( north - ay ) * ( by - ay ) ) / long ) ) : 0;
		const x = ax + ( bx - ax ) * t, y = ay + ( by - ay ) * t, away = Math.hypot( x - east, y - north );
		if ( away < least ) { least = away; best = { east: x, north: y, away }; }

	}

	return best;

}

// Somewhere on a street between `least` and `most` m from ( east, north ), or null.
export function someStreet( squares, east, north, least, most, random = Math.random ) {

	const spots = [];
	for ( const { dx, dy, roads } of squares ) for ( const [ flat ] of roads ) for ( let k = 0; k < flat.length; k += 2 ) {

		const x = flat[ k ] / 10 + dx, y = flat[ k + 1 ] / 10 + dy, away = Math.hypot( x - east, y - north );
		if ( away > least && away < most ) spots.push( { east: x, north: y, away } );

	}

	return spots.length ? spots[ Math.floor( random() * spots.length ) ] : null;

}

// --- the line on the road ------------------------------------------------------------------------

// A way with a spot at least every `step` m along it, its heights still to be looked for (h: null).
export function prepareWay( way, step = 6 ) {

	const out = [];
	way.forEach( ( spot, k ) => {

		const next = way[ k + 1 ];
		out.push( { ...spot, h: null, raw: null, at: 0 } );
		if ( ! next ) return;
		const cuts = Math.ceil( Math.hypot( next.east - spot.east, next.north - spot.north ) / step );
		for ( let n = 1; n < cuts; n ++ ) out.push( { ...spot, east: spot.east + ( next.east - spot.east ) * n / cuts, north: spot.north + ( next.north - spot.north ) * n / cuts, h: null, raw: null, at: 0, fork: false } );

	} );
	return out;

}

// Lays the way on the ground a few looks at a time, from piece `from` on: each look is down from just
// over the last one's height, so it stays under bridges and trees and on the deck of a bridge. One spot
// that stands out from both beside it (a car in Google's picture) is levelled with them. look( east,
// north, top, depth ) -> height or null; y: the ride's own height; now (s). Those near the ride are
// looked for again every couple of seconds, as the ground comes in finer, and so is any not found yet
// (its height only a guess). The first is looked for at the ride's own height, so a guess made before
// the ground was there never leads the rest astray.
const CLOSE = 12, STALE = 2;
export function layWay( way, from, { look, y, now, looks = 6, ahead = 60 } ) {

	const end = Math.min( way.length, from + ahead );
	const level = k => {

		const mid = way[ k ], raws = [ way[ k - 1 ]?.raw, mid?.raw, way[ k + 1 ]?.raw ].filter( v => Number.isFinite( v ) );
		if ( mid && Number.isFinite( mid.raw ) ) mid.h = raws.length === 3 ? raws.sort( ( a, b ) => a - b )[ 1 ] : mid.raw;

	};
	for ( let k = from; k < end && looks > 0; k ++ ) {

		const spot = way[ k ];
		if ( spot.raw !== null && ( ( spot.found && k > from + CLOSE ) || now - spot.at < STALE ) ) continue;
		const before = way[ k - 1 ]?.raw ?? null, near = k > from && before !== null ? before : spot.raw ?? y;
		const seen = ( k === from ? look( spot.east, spot.north, y + 4, 16 ) : null ) ?? look( spot.east, spot.north, near + 4, 16 );
		spot.found = seen !== null;
		spot.raw = seen ?? ( k === from ? y : near );
		spot.at = now;
		looks --;
		level( k - 1 );
		level( k );

	}

}
