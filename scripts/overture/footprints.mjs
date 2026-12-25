// A town's building outlines from Overture (the map the game builds it from), as scripts/vancouver/trees.py wants them,
// so no roof is taken for a tree where the town has no open data of its own: <folder>/buildings.json.
//   node scripts/overture/footprints.mjs <folder> south,west,north,east lat,lon
import { writeFileSync } from 'node:fs';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { archiveOf, release, steadily } from '../../src/drive-app/city/place.js';

const [ folder, box, origin ] = process.argv.slice( 2 ), [ south, west, north, east ] = box.split( ',' ).map( Number ), [ LAT, LON ] = origin.split( ',' ).map( Number );
const Z = 14, R = 6371008.8, COS = Math.cos( LAT * Math.PI / 180 );
const tx = lon => Math.floor( ( lon + 180 ) / 360 * 2 ** Z ), ty = lat => Math.floor( ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** Z );
const version = await release( fetch ), out = [];
for ( let x = tx( west ); x <= tx( east ); x ++ ) for ( let y = ty( north ); y <= ty( south ); y ++ ) {

	const tile = await steadily( () => archiveOf( version, 'buildings' ).getZxy( Z, x, y ) );
	if ( ! tile?.data ) continue;
	const layer = new VectorTile( new Pbf( new Uint8Array( tile.data ) ) ).layers.building;
	for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

		const g = layer.feature( i ).toGeoJSON( x, y, Z ).geometry;
		for ( const rings of g.type === 'Polygon' ? [ g.coordinates ] : g.type === 'MultiPolygon' ? g.coordinates : [] ) {

			const q = rings[ 0 ].slice( 0, - 1 );
			if ( q.length < 3 ) continue;
			const lon = q.reduce( ( s, p ) => s + p[ 0 ], 0 ) / q.length, lat = q.reduce( ( s, p ) => s + p[ 1 ], 0 ) / q.length;
			out.push( { ring: q.map( ( [ a, b ] ) => [ + ( ( a - LON ) * Math.PI / 180 * R * COS ).toFixed( 2 ), + ( ( b - LAT ) * Math.PI / 180 * R ).toFixed( 2 ) ] ), lat: + lat.toFixed( 6 ), lon: + lon.toFixed( 6 ) } );

		}

	}

}
writeFileSync( folder + '/buildings.json', JSON.stringify( out ) );
console.log( out.length, 'buildings' );
