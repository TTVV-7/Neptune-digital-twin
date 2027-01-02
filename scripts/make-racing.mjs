// The horse racecourses of a ready-made city (Vancouver's Hastings Racecourse), which a place built on the spot finds for itself
// (place.js): their rails, posts and boards kept in its plan as `racing` (racing-plan.js).
//   node scripts/make-racing.mjs [vancouver|losangeles] [--dry]
// Run again after its plan is remade.
import { planRacing } from '../src/drive-app/city/racing-plan.js';
import { openCity } from './ready-map.mjs';

const id = process.argv.slice( 2 ).find( a => ! a.startsWith( '-' ) ) ?? 'vancouver', { city, mapped, here, modelled, save } = openCity( id );
const uses = await mapped( 'base', 'land_use', 13, ( p, type ) => type === 3 && p.class === 'track', { holes: true } );
const wide = Math.max( ...city.size ) / 2, racing = planRacing( uses, { american: true, half: wide, free: ( x, y ) => here( x, y ) && ! modelled( x, y ) } );
console.log( `${ id }: ${ racing?.courses.length ?? 0 } courses, ${ racing?.rails.length ?? 0 } pieces of rail`, JSON.stringify( racing?.things ?? [] ) );
if ( ! process.argv.includes( '--dry' ) && ( racing || city.racing ) ) { if ( racing ) city.racing = racing; else delete city.racing; save(); }
process.exit( 0 );
