// The signs before the highways' exits of a ready-made city (Vancouver, Los Angeles), as a place built on the spot finds them for itself:
// looked up in the world map, fitted to the city's own streets, and kept in its plan. Run it again after anything that remakes its streets.
//   node scripts/make-exits.mjs [vancouver|losangeles] [--dry]
import { planExits } from '../src/drive-app/city/exits-plan.js';
import { drivesOn } from '../src/drive-app/city/driving-side.js';
import { openCity } from './ready-map.mjs';

const id = process.argv.slice( 2 ).find( a => ! a.startsWith( '-' ) ) ?? 'vancouver', dry = process.argv.includes( '--dry' );
const { city, half, over, wet, here, modelled, mapped, save } = openCity( id );
const [ ways, junctions ] = await Promise.all( [
	mapped( 'transportation', 'segment', 14, p => p.subtype === 'road' && ( p.class === 'motorway' || p.class === 'trunk' || !! p.destinations ) ),
	mapped( 'base', 'infrastructure', 13, p => p.class === 'motorway_junction' ),
] );
const list = planExits( ways, junctions, city.roads, { hand: drivesOn( city.origin ), half, free: ( x, y ) => here( x, y ) && ! modelled( x, y ) && ! wet( x, y ) && ! over( x, y ).length } );
if ( list.length ) city.exits = list; else delete city.exits;
console.log( `${ id }: ${ list.length } exit signs` );
for ( const [ x, y, turn, , , ref, names, routes ] of list ) console.log( `  ${ x / 10 },${ y / 10 } heading ${ Math.round( turn / 100 * 180 / Math.PI ) }: ${ ref } ${ names.join( ' / ' ) } [${ routes.join( ' ' ) }]` );
if ( ! dry ) save();
