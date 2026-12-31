// The tall thin things of the ready-made cities (`works` in the city's file): floodlight masts over the port's yards, radio and phone
// masts, as places built on demand have them (works-plan.js). Their tanks and silos they have already (extras.json). Run it after
// make-city.py and make-extras.py. Safe to run again.
//   node scripts/patch-works.mjs vancouver losangeles
import { planWorks } from '../src/drive-app/city/works-plan.js';
import { openCity } from './ready-map.mjs';

const THIN = new Set( [ 'floodlight', 'monopole', 'lattice', 'siren' ] );
for ( const id of process.argv.slice( 2 ) ) {

	const { city, half, here, modelled, over, toWay, wet, mapped, save } = openCity( id );
	const list = planWorks( await mapped( 'base', 'infrastructure', 13, () => true ), { half, americas: true, free: ( x, y ) => here( x, y ) && ! modelled( x, y ) && ! wet( x, y ) } )
		// (Not through a roof, nor in the road.)
		.filter( ( [ kind, x, y ] ) => THIN.has( kind ) && ! over( x, y ).length && toWay( x, y ) > 0.8 );
	delete city.works;
	if ( list.length ) city.works = list.map( ( [ kind, x, y, r, h, pick ] ) => [ kind, Math.round( x * 10 ), Math.round( y * 10 ), Math.round( r * 10 ) / 10, Math.round( h * 10 ) / 10, pick ] );
	save();
	console.log( id, Object.entries( list.reduce( ( n, [ kind ] ) => ( { ...n, [ kind ]: ( n[ kind ] ?? 0 ) + 1 } ), {} ) ).map( q => q.join( ' ' ) ).join( ', ' ) || 'none' );

}
process.exit();
