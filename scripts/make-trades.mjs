// The car dealers, garages, drive-throughs, car washes and self-storage of a ready-made city (Vancouver, Los Angeles), which a place built
// on the spot reads for itself (place-shops.js): kept in its plan as `trades`, [ east, north (m), kind, how sure, name ]. Which building is
// whose is worked out as the city opens (trade-plan.js), so this needs no second run when its buildings change.
//   node scripts/make-trades.mjs [vancouver|losangeles] [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { ICON_PLACES } from '../src/drive-app/city/icon-places.js';
import { findShops } from '../src/drive-app/city/place-shops.js';

const id = process.argv.slice( 2 ).find( a => ! a.startsWith( '-' ) ) ?? 'vancouver', file = new URL( `../drive/public/cities/${ id }.json`, import.meta.url ), city = JSON.parse( readFileSync( file ) );
const [ lat0, lon0 ] = city.origin, R = 6371008.8 * Math.PI / 180, kx = R * Math.cos( lat0 * Math.PI / 180 ), { columns, rows, spacing, west, north } = city.ground;
const { trades } = await findShops( { lat: lat0, lon: lon0, reach: Math.hypot( ...city.size ) / 2 + 100, megabytes: 20, most: 10 } );
// (Not where a landmark's own model stands.)
const models = ICON_PLACES.map( icon => [ ( icon.lon - lon0 ) * kx, ( icon.lat - lat0 ) * R, ( icon.reach ?? 30 ) + 10 ] );
const list = trades.filter( ( [ e, n ] ) => e > west && e < west + columns * spacing && n < north && n > north - rows * spacing && ! models.some( m => Math.hypot( m[ 0 ] - e, m[ 1 ] - n ) < m[ 2 ] ) );
const count = {}; for ( const t of list ) count[ t[ 2 ] ] = ( count[ t[ 2 ] ] ?? 0 ) + 1;
console.log( `${ id }: ${ trades.length } on the map, ${ list.length } kept`, JSON.stringify( count ), `${ JSON.stringify( list ).length } bytes` );
if ( ! process.argv.includes( '--dry' ) ) { city.trades = list; writeFileSync( file, JSON.stringify( city ) ); }
process.exit( 0 );
