// Bike lanes, bus lanes, cycleways and the raised railways for the ready-made cities, whose own files have none: places built on demand get
// them as they're built (lane-records.js, elevated.js). Run it after anything that remakes a city's roads or its lanes. Safe to run again.
//   node scripts/patch-lanes.mjs vancouver losangeles [--dry]
// It finds each street on the open map by where it runs, and takes what's said of the OpenStreetMap way that one is. It writes
// drive/public/cities/<name>.lanes.json, and the raised railways into <name>.json (`el`).
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import sharp from 'sharp';
import { PMTiles } from 'pmtiles';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { site } from './site-files.mjs';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const { streetLanes } = await import( '../src/drive-app/city/lane-records.js' );
const { sectionFor } = await import( '../src/drive-app/city/street-section.js' );
const { drivesOn } = await import( '../src/drive-app/city/driving-side.js' );
const { buildPlace } = await import( '../src/drive-app/city/place.js' );

const BUCKET = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com', R = 6371000, Z = 14, DRY = process.argv.includes( '--dry' );
// Where the railways run up on a viaduct in each: the middles of the squares to look in.
const RAISED = { vancouver: [ [ 49.2745, - 123.1 ], [ 49.2745, - 123.07 ] ] };
const listed = await ( await fetch( `${ BUCKET }/?list-type=2&prefix=tiles/&delimiter=/` ) ).text();
const version = [ ...listed.matchAll( /tiles\/([^<\/]+)\//g ) ].map( m => m[ 1 ] ).at( - 1 );

for ( const name of process.argv.slice( 2 ).filter( a => ! a.startsWith( '-' ) ) ) {

	const at = file => new URL( `../drive/public/cities/${ name }${ file }.json`, import.meta.url );
	const city = JSON.parse( readFileSync( at( '' ) ) ), lanes = JSON.parse( readFileSync( at( '.lanes' ) ) ), [ lat, lon ] = city.origin, cos = Math.cos( lat * Math.PI / 180 ), rad = Math.PI / 180;
	const project = ( la, lo ) => [ ( lo - lon ) * rad * R * cos, ( la - lat ) * rad * R ], [ wide, deep ] = city.size;
	const tileX = lo => Math.floor( ( lo + 180 ) / 360 * 2 ** Z ), tileY = la => Math.floor( ( 1 - Math.asinh( Math.tan( la * rad ) ) / Math.PI ) / 2 * 2 ** Z );
	const dLat = deep / 2 / R / rad, dLon = wide / 2 / R / rad / cos, tiles = [];
	for ( let x = tileX( lon - dLon ); x <= tileX( lon + dLon ); x ++ ) for ( let y = tileY( lat + dLat ); y <= tileY( lat - dLat ); y ++ ) tiles.push( [ Z, x, y ] );
	const laneOf = await streetLanes( tiles, site ) ?? ( () => null );

	// Every stretch of the open map's streets, by where it is.
	const archive = new PMTiles( `${ BUCKET }/tiles/${ version }/transportation.pmtiles` ), CELL = 40, cells = new Map();
	await Promise.all( tiles.map( async ( [ z, x, y ] ) => {

		const tile = await archive.getZxy( z, x, y );
		if ( ! tile ) return;
		const layer = new VectorTile( new Pbf( new Uint8Array( tile.data ) ) ).layers.segment;
		for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

			const feature = layer.feature( i ), p = feature.properties;
			if ( p.subtype !== 'road' ) continue;
			const { geometry } = feature.toGeoJSON( x, y, z ), said = laneOf( p );
			for ( const line of geometry.type === 'LineString' ? [ geometry.coordinates ] : geometry.coordinates ) for ( let k = 1; k < line.length; k ++ ) {

				const a = project( line[ k - 1 ][ 1 ], line[ k - 1 ][ 0 ] ), b = project( line[ k ][ 1 ], line[ k ][ 0 ] ), long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1e-6;
				const one = { a, u: [ ( b[ 0 ] - a[ 0 ] ) / long, ( b[ 1 ] - a[ 1 ] ) / long ], long, kind: p.class, said }, seen = new Set();
				for ( let d = 0; d <= long + CELL / 2; d += CELL / 2 ) { const e = Math.min( d, long ), key = `${ Math.floor( ( a[ 0 ] + one.u[ 0 ] * e ) / CELL ) },${ Math.floor( ( a[ 1 ] + one.u[ 1 ] * e ) / CELL ) }`; if ( seen.has( key ) ) continue; seen.add( key ); if ( ! cells.has( key ) ) cells.set( key, [] ); cells.get( key ).push( one ); }

			}

		}

	} ) );

	// The one a point of a street lies on, running the same way as it or straight back.
	const PATHS = new Set( [ 'cycleway', 'footway', 'path', 'pedestrian', 'steps', 'bridleway' ] );
	const under = ( x, y, ux, uy, path ) => {

		let best = null, least = path ? 2.5 : 5;
		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const one of cells.get( `${ Math.floor( x / CELL ) + i },${ Math.floor( y / CELL ) + j }` ) ?? [] ) {

			if ( PATHS.has( one.kind ) !== path ) continue;
			const dx = x - one.a[ 0 ], dy = y - one.a[ 1 ], along = dx * one.u[ 0 ] + dy * one.u[ 1 ], off = Math.abs( dx * one.u[ 1 ] - dy * one.u[ 0 ] ), same = ux * one.u[ 0 ] + uy * one.u[ 1 ];
			if ( along < - 1 || along > one.long + 1 || off > least || Math.abs( same ) < 0.94 ) continue;
			least = off;
			best = { ...one, same: same > 0 };

		}

		return best;

	};

	let streets = 0, cycleways = 0;
	// (Run before: as if it hadn't been.)
	for ( const [ key, entry ] of Object.entries( lanes ) ) { if ( entry[ 7 ] ) lanes[ key ] = entry[ 7 ]; if ( entry[ 3 ] === 32 && entry.length === 4 ) delete lanes[ key ]; }
	for ( const [ line, width, kind, , , , tunnel, highway ] of city.roads ) {

		const path = kind === 'path', key = line.slice( 0, 4 ).join();
		if ( line.length < 4 || tunnel || highway || ! path && width < 6 ) continue;
		const found = new Map();
		let count = 0;
		for ( let i = 2; i < line.length; i += 2 ) {

			const ax = line[ i - 2 ] / 10, ay = line[ i - 1 ] / 10, bx = line[ i ] / 10, by = line[ i + 1 ] / 10, long = Math.hypot( bx - ax, by - ay ) || 1e-6;
			for ( let d = Math.min( 4, long / 2 ); d < long; d += 8 ) {

				count ++;
				const one = under( ax + ( bx - ax ) * d / long, ay + ( by - ay ) * d / long, ( bx - ax ) / long, ( by - ay ) / long, path );
				if ( ! one || ! ( path ? one.kind === 'cycleway' : one.said ) ) continue;
				const what = `${ JSON.stringify( one.said ) }${ one.same }`, had = found.get( what ) ?? { one, times: 0 };
				had.times ++;
				found.set( what, had );

			}

		}

		const best = [ ...found.values() ].sort( ( a, b ) => b.times - a.times )[ 0 ];
		if ( ! best || best.times < count * 0.5 ) continue;
		if ( path ) { lanes[ key ] = [ 0, 0, 0, 32 ]; cycleways ++; continue; }
		const was = lanes[ key ] ?? [ 0, 0, 0, 0 ], oneway = !! ( was[ 3 ] & 16 );
		if ( was[ 3 ] & 1 ) continue;
		const section = sectionFor( best.one.said, width, { along: best.one.same, oneway, hand: drivesOn( city.origin ) } );
		if ( ! /[BKT]/.test( section ) ) continue;
		// (What was there before is kept at the end, for the next time.)
		lanes[ key ] = [ was[ 0 ], 0, 0, oneway ? 16 : 0, '', '', section, was ];
		streets ++;

	}

	// The railways up on their viaducts: as a place built there has them, moved into the city's own frame.
	const tracks = [], halls = [];
	let style = null;
	for ( const [ la, lo ] of RAISED[ name ] ?? [] ) {

		const decodeElevation = async url => { const { data, info } = await sharp( Buffer.from( await ( await fetch( url ) ).arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } ); return { width: info.width, height: info.height, data, bytes: data.length }; };
		const { city: place } = await buildPlace( { lat: la, lon: lo, name: 'Here', decodeElevation, site } ), [ dx, dy ] = project( la, lo ).map( v => v * 10 );
		if ( ! place.el ) continue;
		( { style } = place.el );
		const inside = ( x, y ) => Math.abs( x ) < wide * 5 - 20 && Math.abs( y ) < deep * 5 - 20, moved = line => line.map( ( v, i ) => Math.round( v + ( i % 2 ? dy : dx ) ) );
		for ( const [ line, level, low ] of place.el.tracks ) {

			const all = moved( line );
			let run = [];
			const done = end => { if ( run.length >= 4 && ! tracks.some( ( [ other ] ) => near( other, run ) ) ) tracks.push( [ run, level, ( low & 1 && run[ 0 ] === all[ 0 ] && run[ 1 ] === all[ 1 ] ? 1 : 0 ) + ( low & 2 && end ? 2 : 0 ) ] ); run = []; };
			for ( let i = 0; i < all.length; i += 2 ) if ( inside( all[ i ], all[ i + 1 ] ) ) run.push( all[ i ], all[ i + 1 ] ); else done( false );
			done( true );

		}

		for ( const hall of place.el.halls ) { const all = moved( hall ); if ( inside( all[ 0 ], all[ 1 ] ) && ! halls.some( other => Math.hypot( other[ 0 ] - all[ 0 ], other[ 1 ] - all[ 1 ] ) < 30 ) ) halls.push( all ); }

	}

	// (Whether a run's already there from the square before: its middle lies on another.)
	function near( line, run ) {

		const k = ( run.length >> 2 ) * 2, x = run[ k ], y = run[ k + 1 ];
		for ( let i = 2; i < line.length; i += 2 ) { const ex = line[ i ] - line[ i - 2 ], ey = line[ i + 1 ] - line[ i - 1 ], t = Math.max( 0, Math.min( 1, ( ( x - line[ i - 2 ] ) * ex + ( y - line[ i - 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ); if ( Math.hypot( line[ i - 2 ] + ex * t - x, line[ i - 1 ] + ey * t - y ) < 8 ) return true; }
		return false;

	}

	console.log( `${ name }: ${ streets } streets with bike or bus lanes, ${ cycleways } cycleways, ${ tracks.length } raised tracks, ${ halls.length } platforms` );
	if ( DRY ) continue;
	writeFileSync( at( '.lanes' ), JSON.stringify( lanes ) );
	if ( tracks.length ) { city.el = { style, tracks, halls }; writeFileSync( at( '' ), JSON.stringify( city ) ); }

}
