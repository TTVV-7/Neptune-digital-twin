// Splash pads, and the skate parks of odd shapes, for the ready-made cities, whose own files have none: places built on demand get them as they're
// built (sports-plan.js). Run it after make-extras.py. Safe to run again.
//   node scripts/patch-splash.mjs vancouver losangeles
import { readFileSync, writeFileSync } from 'node:fs';
import { PMTiles } from 'pmtiles';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { planSports } from '../src/drive-app/city/sports-plan.js';

const BUCKET = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com', R = 6371000, rad = Math.PI / 180;
const listed = await ( await fetch( `${ BUCKET }/?list-type=2&prefix=tiles/&delimiter=/` ) ).text();
const version = [ ...listed.matchAll( /tiles\/([^<\/]+)\//g ) ].map( m => m[ 1 ] ).at( - 1 );
const archive = new PMTiles( `${ BUCKET }/tiles/${ version }/base.pmtiles` );
const Z = ( await archive.getHeader() ).maxZoom;

for ( const name of process.argv.slice( 2 ) ) {

	const at = file => new URL( `../drive/public/cities/${ name }${ file }.json`, import.meta.url );
	const city = JSON.parse( readFileSync( at( '' ) ) ), extras = JSON.parse( readFileSync( at( '.extras' ) ) ), [ lat, lon ] = city.origin, cos = Math.cos( lat * rad ), [ wide, deep ] = city.size;
	const tileX = lo => Math.floor( ( lo + 180 ) / 360 * 2 ** Z ), tileY = la => Math.floor( ( 1 - Math.asinh( Math.tan( la * rad ) ) / Math.PI ) / 2 * 2 ** Z );
	const dLat = deep / 2 / R / rad, dLon = wide / 2 / R / rad / cos, tiles = [], uses = [];
	for ( let x = tileX( lon - dLon ); x <= tileX( lon + dLon ); x ++ ) for ( let y = tileY( lat + dLat ); y <= tileY( lat - dLat ); y ++ ) tiles.push( [ Z, x, y ] );
	await Promise.all( tiles.map( async ( [ z, x, y ] ) => {

		const tile = await archive.getZxy( z, x, y );
		if ( ! tile ) return;
		const { layers } = new VectorTile( new Pbf( new Uint8Array( tile.data ) ) );
		for ( const layer of [ layers.land_use, layers.infrastructure ] ) for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

			const feature = layer.feature( i ), p = feature.properties;
			if ( feature.type !== 3 || layer === layers.infrastructure && p.class !== 'fountain' ) continue;
			const { geometry } = feature.toGeoJSON( x, y, z );
			for ( const rings of geometry.type === 'Polygon' ? [ geometry.coordinates ] : geometry.coordinates ) uses.push( [ 3, rings[ 0 ].map( ( [ lo, la ] ) => [ ( lo - lon ) * rad * R * cos, ( la - lat ) * rad * R ] ), p ] );

		}

	} ) );
	const found = planSports( uses, Math.max( wide, deep ) / 2 ).pitches.filter( ( [ e, n, , , , sport ] ) => /^(splash|skateboard)$/.test( sport ) && Math.abs( e ) < wide * 5 && Math.abs( n ) < deep * 5 );
	const fresh = found.filter( f => ! extras.pitches.some( p => ! ( p[ 5 ] === 'splash' && f[ 5 ] === 'splash' ) && Math.hypot( p[ 0 ] - f[ 0 ], p[ 1 ] - f[ 1 ] ) < ( p[ 2 ] + f[ 2 ] ) * 6 ) );
	extras.pitches = [ ...extras.pitches.filter( p => p[ 5 ] !== 'splash' ), ...fresh ];
	writeFileSync( at( '.extras' ), JSON.stringify( extras ) );
	console.log( name, found.length, 'found,', fresh.length, 'new:', JSON.stringify( fresh.map( f => [ f[ 5 ], + ( lat + f[ 1 ] / 10 / R / rad ).toFixed( 5 ), + ( lon + f[ 0 ] / 10 / R / rad / cos ).toFixed( 5 ), f[ 2 ], f[ 3 ] ] ) ) );

}
