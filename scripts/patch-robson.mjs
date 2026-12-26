// The footways under Robson Square in the ready-made Vancouver, taken out where its model (icon-places.js, scripts/blender/robsonsquare.py) has the
// sunken plaza itself: their ramps came up through its pavement. Run it after anything that remakes that city's tunnels. Safe to run again.
//   node scripts/patch-robson.mjs [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { ICON_PLACES, ownAxes } from '../src/drive-app/city/icon-places.js';

const file = new URL( '../drive/public/cities/vancouver.under.json', import.meta.url ), under = JSON.parse( readFileSync( file ) );
const [ lat0, lon0 ] = JSON.parse( readFileSync( new URL( '../drive/public/cities/vancouver.json', import.meta.url ) ) ).origin;
const icon = ICON_PLACES.find( p => p.id === 'robson-square' ), rad = Math.PI / 180, R = 6371008.8 * rad, middle = [ ( icon.lon - lon0 ) * R * Math.cos( lat0 * rad ), ( icon.lat - lat0 ) * R ];
// (In the plaza, or by the street in front of it.)
const inside = ( [ x, y ] ) => { const [ a, b ] = ownAxes( icon, x - middle[ 0 ], y - middle[ 1 ] ); return a > 38 && a < 92 && b > - 36 && b < 36; };
const pairs = line => Array.from( { length: line.length / 2 }, ( _, i ) => [ line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ] );
const footways = under.roads.filter( ( [ line, , kind ] ) => kind === 'path' && pairs( line ).some( inside ) );
// (A ramp goes with the footway it starts from.)
const ends = footways.flatMap( ( [ line ] ) => { const p = pairs( line ); return [ p[ 0 ], p.at( - 1 ) ]; } );
const ramps = under.ramps.filter( ( { kind, line } ) => kind === 'path' && ( line.some( inside ) || [ line[ 0 ], line.at( - 1 ) ].some( a => ends.some( b => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) < 1 ) ) ) );
under.roads = under.roads.filter( r => ! footways.includes( r ) );
under.ramps = under.ramps.filter( r => ! ramps.includes( r ) );
console.log( `${ footways.length } footways and ${ ramps.length } ramps taken out` );
if ( ! process.argv.includes( '--dry' ) ) writeFileSync( file, JSON.stringify( under ) );
