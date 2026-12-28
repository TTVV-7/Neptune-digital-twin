// The guard rails nobody put on the map: drop-rails-plan.js.
import { strict as assert } from 'node:assert';
import test from 'node:test';
import { planDropRails } from '../src/drive-app/city/drop-rails-plan.js';
import { ROADSIDE } from '../src/drive-app/city/plots-plan.js';

const road = ( pts, kind = 'major', ...more ) => [ pts.map( v => v * 10 ), 8, kind, ...more ];
// (North up the middle: flat to the east, falling away to the west.)
const cliff = x => x > - 5 ? 0 : Math.max( - 20, ( x + 5 ) * 0.9 ), north = road( [ 0, - 100, 0, 100 ] );
const six = flat => Array.from( { length: flat.length / 6 }, ( _, i ) => flat.slice( i * 6, i * 6 + 6 ) );

test( 'a rail runs along the side with the drop, and only there', () => {

	const list = six( planDropRails( [ north ], { lie: cliff } ) );
	assert.ok( list.length > 60 && list.length < 70, `${ list.length } pieces` );
	assert.ok( list.every( q => q[ 0 ] === ROADSIDE && q[ 1 ] === 385 && q[ 2 ] === - 38 ) );
	assert.equal( planDropRails( [ north ], { lie: () => 0 } ).length, 0 );

} );

test( 'its pieces meet end to end, round a bend too', () => {

	const bend = Array.from( { length: 13 }, ( _, i ) => [ Math.cos( i / 12 * Math.PI ) * 40, Math.sin( i / 12 * Math.PI ) * 40 ] ).flat();
	const list = six( planDropRails( [ road( bend ) ], { lie: ( x, y ) => Math.hypot( x, y ) < 45 ? 0 : - 10 } ) );
	assert.ok( list.length > 30 );
	for ( const [ i, q ] of list.entries() ) if ( i ) { const p = list[ i - 1 ]; assert.ok( Math.hypot( q[ 2 ] - p[ 2 ], q[ 3 ] - p[ 3 ] ) / 10 < ( q[ 5 ] + p[ 5 ] ) / 20 + 0.35, `a gap before piece ${ i }` ); }

} );

test( 'its beam faces the road, whichever way the road was drawn', () => {

	for ( const line of [ [ 0, - 100, 0, 100 ], [ 0, 100, 0, - 100 ] ] ) for ( const [ , , x, , turn ] of six( planDropRails( [ road( line ) ], { lie: cliff } ) ) ) {

		// (As planPlots turns one the map has, and where plots.js looks for the road's middle.)
		const toRoad = x < 0 ? Math.PI / 2 : - Math.PI / 2;
		assert.ok( Math.sin( turn / 100 - toRoad ) >= - 0.01 );
		assert.ok( Math.abs( x / 10 - Math.cos( turn / 100 ) * 3.85 ) < 0.2 );

	}

} );

test( 'none on a bridge, a highway or a path, in a side road\'s mouth, by a house or beside another rail', () => {

	const count = ( roads, more = {} ) => planDropRails( roads, { lie: cliff, ...more } ).length / 6, all = count( [ north ] );
	assert.equal( count( [ [ ...north, [ 9, 9 ] ] ] ), 0 );
	assert.equal( count( [ [ ...north, null, null, 0, 0, 1 ] ] ), 0 );
	assert.equal( count( [ road( [ 0, - 100, 0, 100 ], 'path' ) ] ), 0 );
	assert.equal( count( [ north ], { near: () => true } ), 0 );
	assert.equal( count( [ north ], { open: () => false } ), 0 );
	assert.equal( count( [ north ], { town: () => true } ), 0 );
	const mouth = count( [ north ], { street: ( x, y ) => Math.abs( y ) < 4 } );
	assert.ok( mouth < all && mouth > all - 6 );

} );

test( 'by water a low bank is enough, and a quiet street needs a cliff', () => {

	const bank = x => x > - 5 ? 0 : - 1.2, slope = x => x > - 5 ? 0 : Math.max( - 3.6, ( x + 5 ) * 0.6 );
	assert.equal( planDropRails( [ north ], { lie: bank } ).length, 0 );
	assert.ok( planDropRails( [ north ], { lie: bank, wet: x => x < - 7 } ).length > 0 );
	const quiet = road( [ 0, - 100, 0, 100 ], 'minor' );
	assert.ok( planDropRails( [ north ], { lie: x => slope( x ) * 1 } ).length > 0 );
	assert.equal( planDropRails( [ quiet ], { lie: slope } ).length, 0 );
	assert.ok( planDropRails( [ quiet ], { lie: cliff } ).length > 0 );

} );
