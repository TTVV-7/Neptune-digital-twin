// What the open map (Overture) has round a spot, for making a wonder: node scripts/wonders/map.mjs <lat> <lon> <half, m> [themes, "base"] > out.json
// [ layer, shape (1 spot, 2 line, 3 area), points (m east and north), properties ], areas cut at their tiles' edges.
import Pbf from 'pbf';
import { VectorTile } from '@mapbox/vector-tile';
import { archiveOf, release } from '../../src/drive-app/city/place.js';

const [ lat, lon, half ] = process.argv.slice( 2, 5 ).map( Number ), R = 6371008.8, m = R * Math.PI / 180, cos = Math.cos( lat * Math.PI / 180 );
const version = await release( fetch ), out = [];
for ( const theme of ( process.argv[ 5 ] ?? 'base' ).split( ',' ) ) {

	const archive = archiveOf( version, theme ), z = Math.min( ( await archive.getHeader() ).maxZoom, 14 ), n = 2 ** z;
	const X = lo => ( lo + 180 ) / 360 * n, Y = la => ( 1 - Math.asinh( Math.tan( la * Math.PI / 180 ) ) / Math.PI ) / 2 * n;
	const jobs = [];
	for ( let x = Math.floor( X( lon - half / m / cos ) ); x <= X( lon + half / m / cos ); x ++ ) for ( let y = Math.floor( Y( lat + half / m ) ); y <= Y( lat - half / m ); y ++ ) jobs.push( [ x, y ] );
	await Promise.all( jobs.map( async ( [ x, y ] ) => {

		const tile = await archive.getZxy( z, x, y );
		if ( ! tile ) return;
		const layers = new VectorTile( new Pbf( new Uint8Array( tile.data ) ) ).layers;
		for ( const [ name, L ] of Object.entries( layers ) ) for ( let i = 0; i < L.length; i ++ ) {

			const f = L.feature( i );
			for ( const ring of f.loadGeometry() ) out.push( [ name, f.type, ring.map( p => [ ( ( x + p.x / L.extent ) / n * 360 - 180 - lon ) * m * cos, ( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + p.y / L.extent ) / n ) ) ) * 180 / Math.PI - lat ) * m ].map( v => + v.toFixed( 1 ) ) ), f.properties ] );

		}

	} ) );

}
console.log( JSON.stringify( out ) );
