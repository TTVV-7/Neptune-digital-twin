// A mapped building as shape.mjs measures it: metres ahead along its heading and to the right of that, round a spot inside it.
//   node scripts/new-york/outline.mjs "Seagram Building" [heading] [--near 60]
// Says its spot, its size, its own outline and every mapped part's, with the heights the map has. --near: the other buildings round it too.
import { buildings, cornersOf, find, innerSpot, metres, place, spotOf } from './common.mjs';

const words = process.argv.slice( 2 ), n = words.indexOf( '--near' ), near = n < 0 ? 0 : + words.splice( n, 2 )[ 1 ];
const list = buildings(), b = find( list, words[ 0 ] );
if ( ! b ) { console.log( 'no such building' ); process.exit( 1 ); }
const at = spotOf( b );
// Its heading: along its longest wall, the way that is nearest 29 or 119 degrees (Manhattan's avenues and streets).
let heading = words[ 1 ] === undefined ? null : + words[ 1 ];
if ( heading === null ) {

	let long = 0;
	b.ring.forEach( ( p, i ) => { const q = b.ring[ ( i + 1 ) % b.ring.length ], l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ); if ( l > long ) { long = l; heading = ( Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) * 180 / Math.PI + 360 ) % 90; } } );
	heading = + heading.toFixed( 1 );

}

const s = Math.sin( heading * Math.PI / 180 ), c = Math.cos( heading * Math.PI / 180 );
const local = ring => JSON.stringify( ring.map( q => { const [ e, m ] = metres( at, q ); return [ + ( e * s + m * c ).toFixed( 1 ), + ( e * c - m * s ).toFixed( 1 ) ]; } ) );
const about = q => `${ q.min ?? 0 } to ${ q.h ?? '?' } m${ q.floors ? `, ${ q.floors } floors` : '' }${ q.mat ? `, ${ q.mat }` : '' }${ q.col ? ` ${ q.col }` : '' }${ q.roof ? `, roof ${ q.roof }` : '' }`;
console.log( `${ b.name ?? 'no name' }  id ${ b.id }\nat: [ ${ at } ], heading: ${ heading }   (x ahead: ${ heading } deg, z right: ${ + ( ( heading + 90 ) % 360 ).toFixed( 1 ) } deg)\n${ b.area } m2, ${ about( b ) }, highest ${ b.top }\noutline ${ local( cornersOf( b ) ) }` );
for ( const p of ( b.parts ?? [] ).sort( ( x, y ) => ( x.min ?? 0 ) - ( y.min ?? 0 ) || x.h - y.h ) ) console.log( `part ${ about( p ) }  ${ p.area } m2  ${ local( cornersOf( p ) ) }` );
if ( near ) for ( const o of list ) if ( o !== b && Math.hypot( o.e - b.e, o.n - b.n ) < near + 60 && o.ring.some( q => b.ring.some( p => Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) < near ) ) ) console.log( `beside: ${ o.name ?? 'no name' } id ${ o.id }, ${ o.area } m2, ${ about( o ) }  ${ local( cornersOf( o ) ) }` );
void innerSpot; void place;
