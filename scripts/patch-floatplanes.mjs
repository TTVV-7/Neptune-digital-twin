// The seaplane terminal in the ready-made Vancouver: takes out the plain boardwalk the map's outline of its docks gives, and the planes the city would moor
// off its two gates, and its two gangways' walks down to the last metre ashore, as its model (scripts/blender/floatplanes.py) has its own docks and planes. Run it after anything that remakes that city's piers or roads.
// Safe to run again.
//   node scripts/patch-floatplanes.mjs [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { ICON_PLACES, ownAxes } from '../src/drive-app/city/icon-places.js';

const plan = new URL( '../drive/public/cities/vancouver.json', import.meta.url ), city = JSON.parse( readFileSync( plan ) );
const file = new URL( '../drive/public/cities/vancouver.extras.json', import.meta.url ), extras = JSON.parse( readFileSync( file ) );
const icon = ICON_PLACES.find( p => p.id === 'coal-floatplanes' );
const rad = Math.PI / 180, R = 6371008.8 * rad, [ lat0, lon0 ] = city.origin, middle = [ ( icon.lon - lon0 ) * R * Math.cos( lat0 * rad ), ( icon.lat - lat0 ) * R ];
const inside = line => {

	for ( let i = 0; i < line.length; i += 2 ) {

		const [ x, z ] = ownAxes( icon, line[ i ] / 10 - middle[ 0 ], line[ i + 1 ] / 10 - middle[ 1 ] );
		if ( Math.abs( x ) > 85 || Math.abs( z ) > 90 ) return false;

	}

	return true;

};
for ( const kind of [ 'piers', 'airgates' ] ) {

	const kept = extras[ kind ].filter( line => ! inside( line ) );
	console.log( kind, extras[ kind ].length, '>', kept.length );
	extras[ kind ] = kept;

}

// (Shortened, not taken out: the streets' names go by their place in the list.)
for ( const [ i, road ] of city.roads.entries() ) {

	const [ line, , kind, deck ] = road;
	if ( kind !== 'path' || ! Array.isArray( deck ) || line.length < 4 || ! inside( line ) || deck[ 0 ] > 3 ) continue;
	const [ x0, y0, x1, y1 ] = line.slice( - 4 ), far = Math.hypot( x1 - x0, y1 - y0 );
	road[ 0 ] = [ Math.round( x1 + ( x0 - x1 ) / far * 10 ), Math.round( y1 + ( y0 - y1 ) / far * 10 ), x1, y1 ];
	road.length = 3;
	console.log( i, 'gangway shortened' );

}

if ( ! process.argv.includes( '--dry' ) ) { writeFileSync( file, JSON.stringify( extras ) ); writeFileSync( plan, JSON.stringify( city ) ); }
