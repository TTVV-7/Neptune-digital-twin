// Bus stops' and picnic shelters, and the stops in a bus station, for the ready-made cities: their files have a shelter as a building with walls, and
// main.js stands it on posts instead (`shelters`, the rings of theirs; `busbays`, dm). Places built on demand do so by themselves (place.js).
// Run it after make-city.py. Safe to run again.
//   node scripts/patch-shelters.mjs vancouver losangeles
import { readFileSync, writeFileSync } from 'node:fs';
import { PMTiles } from 'pmtiles';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';

const BUCKET = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com', R = 6371000, rad = Math.PI / 180;
const listed = await ( await fetch( `${ BUCKET }/?list-type=2&prefix=tiles/&delimiter=/` ) ).text();
const version = [ ...listed.matchAll( /tiles\/([^<\/]+)\//g ) ].map( m => m[ 1 ] ).at( - 1 );
const inside = ( flat, x, y ) => { let hit = false; for ( let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2 ) if ( flat[ i + 1 ] > y !== flat[ j + 1 ] > y && x < ( flat[ j ] - flat[ i ] ) * ( y - flat[ i + 1 ] ) / ( flat[ j + 1 ] - flat[ i + 1 ] ) + flat[ i ] ) hit = ! hit; return hit; };
const area = flat => { let sum = 0; for ( let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2 ) sum += ( flat[ j ] * flat[ i + 1 ] - flat[ i ] * flat[ j + 1 ] ) / 200; return Math.abs( sum ); };

for ( const name of process.argv.slice( 2 ) ) {

	const file = new URL( `../drive/public/cities/${ name }.json`, import.meta.url ), text = readFileSync( file, 'utf8' ), city = JSON.parse( text ), [ lat, lon ] = city.origin, cos = Math.cos( lat * rad ), [ wide, deep ] = city.size;
	const all = new Map();
	for ( const theme of [ 'buildings', 'base' ] ) {

		const archive = new PMTiles( `${ BUCKET }/tiles/${ version }/${ theme }.pmtiles` ), Z = ( await archive.getHeader() ).maxZoom, tiles = [];
		const tileX = lo => Math.floor( ( lo + 180 ) / 360 * 2 ** Z ), tileY = la => Math.floor( ( 1 - Math.asinh( Math.tan( la * rad ) ) / Math.PI ) / 2 * 2 ** Z ), dLat = deep / 2 / R / rad, dLon = wide / 2 / R / rad / cos;
		for ( let x = tileX( lon - dLon ); x <= tileX( lon + dLon ); x ++ ) for ( let y = tileY( lat + dLat ); y <= tileY( lat - dLat ); y ++ ) tiles.push( [ Z, x, y ] );
		await Promise.all( tiles.map( async ( [ z, x, y ] ) => {

			const tile = await archive.getZxy( z, x, y );
			if ( ! tile ) return;
			const { layers } = new VectorTile( new Pbf( new Uint8Array( tile.data ) ) );
			for ( const layer of [ layers.building, layers.infrastructure ] ) for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

				const feature = layer.feature( i ), { id, class: kind } = feature.properties;
				if ( feature.type !== 3 || kind !== ( layer === layers.building ? 'shelter' : 'bus_station' ) ) continue;
				const { geometry } = feature.toGeoJSON( x, y, z ), ring = geometry.type === 'Polygon' ? geometry.coordinates[ 0 ] : geometry.coordinates[ 0 ][ 0 ];
				all.set( id, { kind, flat: ring.flatMap( ( [ lo, la ] ) => [ ( lo - lon ) * rad * R * cos * 10, ( la - lat ) * rad * R * 10 ] ) } );

			}

		} ) );

	}

	const found = [ ...all.values() ], middle = flat => [ 0, 1 ].map( k => { let sum = 0; for ( let i = k; i < flat.length; i += 2 ) sum += flat[ i ]; return sum / flat.length * 2; } );
	// (Its own outline in the city's file: about as big as the map's, its middle in it.)
	const shelters = found.filter( f => f.kind === 'shelter' ).flatMap( ( { flat } ) => city.buildings.filter( ( [ ring ] ) => { const size = area( ring ) / area( flat ); return inside( flat, ...middle( ring ) ) && size > 0.6 && size < 1.6; } ).slice( 0, 1 ).map( ( [ ring ] ) => ring ) );
	const depots = found.filter( f => f.kind === 'bus_station' ).map( f => f.flat ), stops = city.props.stop ?? [], busbays = [];
	for ( let i = 0; i + 1 < stops.length; i += 2 ) if ( depots.some( flat => inside( flat, stops[ i ], stops[ i + 1 ] ) || Array.from( { length: flat.length / 2 }, ( _, k ) => Math.hypot( flat[ k * 2 ] - stops[ i ], flat[ k * 2 + 1 ] - stops[ i + 1 ] ) ).some( d => d < 80 ) ) ) busbays.push( stops[ i ], stops[ i + 1 ] );
	delete city.shelters; delete city.busbays;
	writeFileSync( file, JSON.stringify( { ...city, ...shelters.length && { shelters }, ...busbays.length && { busbays } } ) + ( text.endsWith( '\n' ) ? '\n' : '' ) );
	console.log( name, shelters.length, 'shelters,', busbays.length / 2, 'stops in bus stations', JSON.stringify( busbays.slice( 0, 24 ) ), JSON.stringify( shelters.map( r => r.slice( 0, 2 ) ) ) );

}
