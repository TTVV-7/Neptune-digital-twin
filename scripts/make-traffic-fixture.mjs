// node scripts/make-traffic-fixture.mjs <osm.pbf> <lat> <lon> <out folder>: the road tiles round
// ( lat, lon ) (traffic-rules.js's zoom, those within 700 m) as OpenFreeMap would serve them, made
// from an OpenStreetMap extract (e.g. BBBike's Vancouver.osm.pbf), for the made-up traffic's pictures
// (shots-traffic.mjs), where the page can't reach OpenFreeMap. OpenStreetMap's highway tags read as
// OpenMapTiles reads them (motorway, trunk, primary, secondary, tertiary and their links; residential,
// unclassified and living streets as "minor"), one-way and tunnels too. Data © OpenStreetMap
// contributors (ODbL).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { roadTile } from './lib/road-tile.mjs';
import { tilesNear } from '../src/drive-app/traffic-rules.js';

const [ file, lat, lon, out ] = process.argv.slice( 2 );
const at = { lat: Number( lat ), lon: Number( lon ) };
const parse = createRequire( import.meta.url )( 'tiny-osmpbf' );
const box = { s: at.lat - 0.03, n: at.lat + 0.03, w: at.lon - 0.045, e: at.lon + 0.045 };
const CLASS = { motorway: 'motorway', motorway_link: 'motorway', trunk: 'trunk', trunk_link: 'trunk', primary: 'primary', primary_link: 'primary', secondary: 'secondary', secondary_link: 'secondary', tertiary: 'tertiary', tertiary_link: 'tertiary', residential: 'minor', unclassified: 'minor', living_street: 'minor' };
const nodes = new Map();
const ways = [];
parse( readFileSync( file ), element => {

	if ( element.type === 'node' ) {

		if ( element.lat >= box.s && element.lat <= box.n && element.lon >= box.w && element.lon <= box.e ) nodes.set( element.id, [ element.lat, element.lon ] );

	} else if ( element.type === 'way' && CLASS[ element.tags?.highway ] ) ways.push( element );

} );
const roads = [];
for ( const way of ways ) {

	const points = way.nodes.map( id => nodes.get( id ) ).filter( Boolean );
	if ( points.length < 2 ) continue;
	const oneway = way.tags.oneway === 'yes' || way.tags.oneway === '1' || way.tags.highway.startsWith( 'motorway' ) ? 1 : way.tags.oneway === '-1' ? - 1 : 0;
	roads.push( { kind: CLASS[ way.tags.highway ], oneway, brunnel: way.tags.tunnel === 'yes' ? 'tunnel' : way.tags.bridge === 'yes' ? 'bridge' : undefined, points } );

}

mkdirSync( out, { recursive: true } );
for ( const tile of tilesNear( at.lat, at.lon, 700 ) ) {

	// (Each tile holds the roads with a point in it, as a served tile holds those crossing it.)
	const n = 2 ** tile.z;
	const inTile = ( [ la, lo ] ) => {

		const x = ( lo + 180 ) / 360 * n;
		const y = ( 1 - Math.log( Math.tan( la * Math.PI / 180 ) + 1 / Math.cos( la * Math.PI / 180 ) ) / Math.PI ) / 2 * n;
		return x >= tile.x - 0.02 && x <= tile.x + 1.02 && y >= tile.y - 0.02 && y <= tile.y + 1.02;

	};
	const here = roads.filter( road => road.points.some( inTile ) );
	writeFileSync( join( out, `${ tile.z }-${ tile.x }-${ tile.y }.pbf` ), roadTile( here, tile ) );
	console.log( `${ tile.z }/${ tile.x }/${ tile.y }: ${ here.length } roads` );

}
