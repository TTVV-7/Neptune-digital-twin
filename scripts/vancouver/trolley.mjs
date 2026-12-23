// The streets with trolleybus wires over them, for street-character.js: the map has the streets but not the wires,
// so which ones is written here (Vancouver's trolley routes: 3 to 10, 14, 16, 17, 19 and 20).
//   . ~/.cache/vancouver/env.sh; node scripts/vancouver/trolley.mjs [vancouver or san-francisco]
// Writes src/drive-app/city/looks/<city>-trolley.js: lines of [ lat, lon, ... ].
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { keepFetches } from '../new-york/common.mjs';
const require = createRequire( import.meta.url );
const { PMTiles } = await import( require.resolve( 'pmtiles' ).replace( /dist\/.*/, 'dist/esm/index.js' ) );
const { VectorTile } = await import( require.resolve( '@mapbox/vector-tile' ) );
const Pbf = ( await import( require.resolve( 'pbf' ) ) ).default;

// Its name, and how far along it (south, west, north, east) where that's not all of it in the city.
const CITIES = {
	vancouver: { all: [ 49.2, - 123.225, 49.295, - 123.0235 ], streets: [
		[ /^Robson Street$/ ], [ /^Denman Street$/ ], [ /^Davie Street$/ ], [ /^Granville (Street|Bridge|Street Bridge)$/ ], [ /^Main Street$/, [ 49.205, - 123.11, 49.2845, - 123.09 ] ],
		[ /^(West |East )?Pender Street$/, [ 49.279, - 123.125, 49.29, - 123.0995 ] ], [ /^West Georgia Street$/, [ 49.287, - 123.14, 49.296, - 123.1245 ] ], [ /^(West |East )?Hastings Street$/, [ 49.28, - 123.117, 49.29, - 123.0235 ] ],
		[ /^Powell Street$/ ], [ /^(West |East )?Cordova Street$/, [ 49.28, - 123.111, 49.29, - 123.085 ] ], [ /^Dundas Street$/ ], [ /^Kingsway$/ ], [ /^Fraser Street$/ ], [ /^(West |East )?Broadway$/, [ 49.25, - 123.187, 49.27, - 123.0235 ] ],
		[ /^West 4th Avenue$/ ], [ /^Commercial Drive$/ ], [ /^Victoria Drive$/, [ 49.22, - 123.07, 49.253, - 123.06 ] ], [ /^Nanaimo Street$/ ], [ /^Oak Street$/ ], [ /^West 10th Avenue$/, [ 49.25, - 123.225, 49.27, - 123.185 ] ], [ /^Dunbar Street$/ ], [ /^Arbutus Street$/, [ 49.2, - 123.16, 49.264, - 123.14 ] ],
	] },
	// (Muni's 1, 5, 6, 14, 21, 22, 24, 30, 31, 33, 41, 45 and 49, and the F line's old streetcars along Market Street. Not the cable cars', whose cable's under the street.)
	'san-francisco': { all: [ 37.705, - 122.515, 37.812, - 122.386 ], streets: [
		[ /^Market Street$/, [ 37.761, - 122.436, 37.796, - 122.39 ] ], [ /^Mission Street$/ ], [ /^(South )?Van Ness Avenue$/, [ 37.773, - 122.43, 37.807, - 122.415 ] ], [ /^Haight Street$/ ], [ /^Hayes Street$/ ], [ /^Fillmore Street$/ ],
		[ /^Church Street$/, [ 37.7685, - 122.431, 37.7715, - 122.427 ] ], [ /^16th Street$/ ], [ /^18th Street$/, [ 37.76, - 122.447, 37.763, - 122.406 ] ], [ /^Divisadero Street$/, [ 37.769, - 122.443, 37.793, - 122.436 ] ], [ /^Castro Street$/, [ 37.748, - 122.437, 37.77, - 122.433 ] ],
		[ /^Potrero Avenue$/ ], [ /^Stockton Street$/, [ 37.785, - 122.412, 37.801, - 122.405 ] ], [ /^Kearny Street$/, [ 37.787, - 122.406, 37.7955, - 122.403 ] ], [ /^Columbus Avenue$/ ], [ /^Union Street$/, [ 37.796, - 122.447, 37.802, - 122.407 ] ],
		[ /^Chestnut Street$/, [ 37.799, - 122.447, 37.804, - 122.424 ] ], [ /^North Point Street$/, [ 37.804, - 122.4255, 37.807, - 122.412 ] ], [ /^Sacramento Street$/, [ 37.788, - 122.4345, 37.796, - 122.396 ] ], [ /^Clay Street$/, [ 37.788, - 122.4345, 37.797, - 122.396 ] ],
		[ /^California Street$/, [ 37.78, - 122.495, 37.79, - 122.433 ] ], [ /^McAllister Street$/, [ 37.776, - 122.4465, 37.783, - 122.411 ] ], [ /^Fulton Street$/, [ 37.77, - 122.512, 37.778, - 122.446 ] ], [ /^Balboa Street$/ ], [ /^Turk Street$/ ], [ /^Eddy Street$/ ],
	] },
};
const CITY = process.argv[ 2 ] ?? 'vancouver', { all: ALL, streets: STREETS } = CITIES[ CITY ], ACROSS = 111195 * Math.cos( ALL[ 0 ] * Math.PI / 180 );

keepFetches();
const file = new PMTiles( 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-12-16.0/transportation.pmtiles' );
const Z = 14, N = 2 ** Z, tx = lon => ( lon + 180 ) / 360 * N, ty = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * N;
const spotOf = ( x, y ) => [ Math.atan( Math.sinh( Math.PI * ( 1 - 2 * y / N ) ) ) * 180 / Math.PI, x / N * 360 - 180 ];
const metres = ( a, b ) => Math.hypot( ( b[ 0 ] - a[ 0 ] ) * 111195, ( b[ 1 ] - a[ 1 ] ) * ACROSS );
const lines = [], found = {};
for ( let x = Math.floor( tx( ALL[ 1 ] ) ); x <= tx( ALL[ 3 ] ); x ++ ) for ( let y = Math.floor( ty( ALL[ 2 ] ) ); y <= ty( ALL[ 0 ] ); y ++ ) {

	const tile = await file.getZxy( Z, x, y );
	if ( ! tile ) continue;
	const layer = new VectorTile( new Pbf( new Uint8Array( tile.data ) ) ).layers.segment;
	for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

		const f = layer.feature( i ), p = f.properties;
		if ( p.subtype !== 'road' || /footway|steps|path|cycleway|service|pedestrian/.test( p.class ) ) continue;
		let name = '';
		try { name = JSON.parse( p.names ?? '{}' ).primary ?? ''; } catch { /* (None.) */ }
		const street = STREETS.find( ( [ is ] ) => is.test( name ) );
		if ( ! street ) continue;
		const [ s, w, n, e ] = street[ 1 ] ?? ALL;
		for ( const line of f.loadGeometry() ) {

			const spots = line.map( q => spotOf( x + q.x / layer.extent, y + q.y / layer.extent ) ).filter( ( [ lat, lon ] ) => lat >= s && lat <= n && lon >= w && lon <= e );
			// (Only where it bends, or every 200 m.)
			const kept = spots.filter( ( q, k ) => {

				if ( ! k || k === spots.length - 1 ) return true;
				const [ a, b ] = [ spots[ k - 1 ], spots[ k + 1 ] ], way = v => Math.atan2( ( v[ 1 ][ 1 ] - v[ 0 ][ 1 ] ) * ACROSS, ( v[ 1 ][ 0 ] - v[ 0 ][ 0 ] ) * 111195 );
				const turn = Math.abs( way( [ q, b ] ) - way( [ a, q ] ) );
				return Math.min( turn, Math.PI * 2 - turn ) > 0.02;

			} );
			if ( kept.length < 2 || metres( kept[ 0 ], kept.at( - 1 ) ) < 4 ) continue;
			lines.push( kept );
			found[ name ] = ( found[ name ] ?? 0 ) + metres( kept[ 0 ], kept.at( - 1 ) );

		}

	}

}

// Pieces that go on from one another joined, straight on.
for ( let i = 0; i < lines.length; i ++ ) for ( let j = i + 1; j < lines.length; j ++ ) {

	const a = lines[ i ], b = lines[ j ], close = ( p, q ) => metres( p, q ) < 1.5;
	const next = close( a.at( - 1 ), b[ 0 ] ) ? [ ...a, ...b.slice( 1 ) ] : close( a.at( - 1 ), b.at( - 1 ) ) ? [ ...a, ...b.toReversed().slice( 1 ) ] : close( a[ 0 ], b.at( - 1 ) ) ? [ ...b, ...a.slice( 1 ) ] : close( a[ 0 ], b[ 0 ] ) ? [ ...b.toReversed(), ...a.slice( 1 ) ] : null;
	if ( ! next ) continue;
	lines[ i ] = next;
	lines.splice( j, 1 );
	j = i;

}

// (A corner nearly in line with its neighbours adds nothing: within 1.2 m.)
const thinner = line => {

	if ( line.length < 3 ) return line;
	const [ a, b ] = [ line[ 0 ], line.at( - 1 ) ], X = q => ( q[ 1 ] - a[ 1 ] ) * ACROSS, Y = q => ( q[ 0 ] - a[ 0 ] ) * 111195, long = Math.hypot( X( b ), Y( b ) ) || 1;
	let far = 0, at = 0;
	line.forEach( ( q, k ) => { const d = Math.abs( X( q ) * Y( b ) - Y( q ) * X( b ) ) / long; if ( d > far ) { far = d; at = k; } } );
	return far < 1.2 ? [ a, b ] : [ ...thinner( line.slice( 0, at + 1 ) ), ...thinner( line.slice( at ) ).slice( 1 ) ];

};
const text = `// Made by scripts/vancouver/trolley.mjs${ CITY === 'vancouver' ? '' : ` ${ CITY }` }: the streets with trolleybus wires over them, [ lat, lon, ... ] (street-character.js).\nexport default [\n${ lines.map( line => `\t${ JSON.stringify( thinner( line ).flatMap( q => [ + q[ 0 ].toFixed( 5 ), + q[ 1 ].toFixed( 5 ) ] ) ) },` ).join( '\n' ) }\n];\n`;
writeFileSync( new URL( `../../src/drive-app/city/looks/${ CITY }-trolley.js`, import.meta.url ), text );
console.log( lines.length, 'lines,', Math.round( text.length / 1024 ), 'KB', Object.entries( found ).map( ( [ k, v ] ) => `${ k } ${ ( v / 1000 ).toFixed( 1 ) } km` ).join( ', ' ) );
