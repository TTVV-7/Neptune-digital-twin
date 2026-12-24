// A built place's ground, as City Drive has it, to a small file:
//   node scripts/dump-ground.mjs <lat,lon> <half> <out.json>
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { buildPlace } from '../src/drive-app/city/place.js';
import { site } from './site-files.mjs';
const [ at, half, out ] = process.argv.slice( 2 );
const [ lat, lon ] = at.split( ',' ).map( Number );
const decodeElevation = async url => {
	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const bytes = Buffer.from( await res.arrayBuffer() );
	const { data, info } = await sharp( bytes ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: bytes.length };
};
const { city } = await buildPlace( { lat, lon, half: Number( half ) || undefined, decodeElevation, site } );
const g = city.ground;
writeFileSync( out, JSON.stringify( { origin: city.origin, size: city.size, region: city.region, ground: { ...g, shores: undefined, heights: [ ...g.heights ].map( v => + v.toFixed( 2 ) ), kinds: [ ...g.kinds ], moved: [ ...g.moved ].map( v => + v.toFixed( 2 ) ) }, buildings: city.buildings.map( b => b ), roads: city.roads.map( r => r.slice( 0, 7 ) ) } ) );
