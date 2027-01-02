// The fairgrounds of a ready-made city (Vancouver's Playland, Santa Monica's Pacific Park) and their roller coasters, as a place built
// on the spot finds them for itself (place.js's fairground()). Run it again after anything that remakes the city.
//   node scripts/make-fairs.mjs [vancouver|losangeles] [--dry]
import { coasterNamed, joinTracks } from '../src/drive-app/city/coasters.js';
import { planFair } from '../src/drive-app/city/fair-plan.js';
import { NO_RIDES } from '../src/drive-app/city/place.js';
import { dm, inside, openCity } from './ready-map.mjs';

const id = process.argv.slice( 2 ).find( a => ! a.startsWith( '-' ) ) ?? 'vancouver', { city, lat, lon, half, mapped, save } = openCity( id );
const nameOf = p => { try { return JSON.parse( p.names ?? '{}' ).primary ?? ''; } catch { return ''; } };
const [ parks, pieces, waters ] = await Promise.all( [
	mapped( 'base', 'land_use', 13, ( p, type ) => type === 3 && p.class === 'theme_park' && ! NO_RIDES.test( nameOf( p ) ) ),
	mapped( 'base', 'infrastructure', 13, ( p, type ) => type === 2 && p.class === 'roller_coaster', { pieces: true } ),
	mapped( 'base', 'water', 13, ( p, type ) => type === 3 ),
] );
const rings = parks.map( ( [ , ring ] ) => ring ), kx = 111195 * Math.cos( lat * Math.PI / 180 ), middle = ( line, k ) => ( Math.min( ...line.map( q => q[ k ] ) ) + Math.max( ...line.map( q => q[ k ] ) ) ) / 2;
// (A pond's in the park; the sea a pier stands over isn't.)
const wet = waters.filter( ( [ , ring ] ) => ring.length > 2 && rings.some( park => ring.some( q => inside( park, ...q ) ) ) && Math.max( ...ring.map( q => q[ 0 ] ) ) - Math.min( ...ring.map( q => q[ 0 ] ) ) < 400 ).map( ( [ , ring ] ) => dm( ring ) );
const coasters = joinTracks( pieces.map( ( [ , line, p ] ) => ( { name: nameOf( p ), line } ) ) ).filter( ( { line } ) => Math.abs( middle( line, 0 ) ) < half && Math.abs( middle( line, 1 ) ) < half && line.length > 3 )
	.map( ( { name, closed, line } ) => [ name || coasterNamed( lat + middle( line, 1 ) / 111195, lon + middle( line, 0 ) / kx ), closed ? 1 : 0, dm( line ) ] );
if ( rings.length || coasters.length ) city.fair = { rings: rings.map( dm ), coasters, ...wet.length && { wet } }; else delete city.fair;
const plan = city.fair ? planFair( city ) : null;
console.log( `${ id }: ${ rings.length } fairgrounds; coasters ${ coasters.map( ( [ name, closed, line ] ) => `${ name || '(no name)' } ${ closed ? 'loop' : 'open' } ${ line.length / 2 }` ).join( ', ' ) }; ${ plan?.rides.map( r => `${ r.kind } ${ Math.round( r.e ) },${ Math.round( r.n ) }` ).join( '; ' ) }; ${ plan?.stalls.length } stalls` );
if ( ! process.argv.includes( '--dry' ) ) save();
