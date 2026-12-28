// The car parks of a place built on the spot (car-parks.js, car-park-shapes.js), without a browser: which of the map's areas
// are ones, stalls along their aisles or in rows, none over another or over a lane, few cars, and the tarmac lying on the ground.
//   npm run test:city-car-parks
import assert from 'node:assert/strict';
import test from 'node:test';
import { DEEP, STALL, carParks, carsIn, postsIn, inRing, layStalls, lotTest } from '../src/drive-app/city/car-parks.js';
import { LOT_LIFT, layLots } from '../src/drive-app/city/car-park-shapes.js';

const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ], flat = ring => ring.flatMap( ( [ x, y ] ) => [ x * 10, y * 10 ] );
const area = ( ring, tags = {}, holes = [], more = {} ) => [ 3, ring, { class: 'parking', source_tags: JSON.stringify( tags ), ...more }, holes ];
const all = ring => ring, none = () => false;
// Each stall of the rows as its four corners.
const stalls = rows => { const out = []; for ( let k = 0; k < rows.length; k += 4 ) { const x = rows[ k ] / 10, y = rows[ k + 1 ] / 10, t = rows[ k + 2 ] / 50 * Math.PI / 180, ix = Math.sin( t ), iy = Math.cos( t ); for ( let i = 0; i < rows[ k + 3 ]; i ++ ) out.push( [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ].map( ( [ a, b ] ) => [ x + iy * ( i + a ) * STALL + ix * b * DEEP, y - ix * ( i + a ) * STALL + iy * b * DEEP ] ) ); } return out; };
const middle = ring => [ ( ring[ 0 ][ 0 ] + ring[ 2 ][ 0 ] ) / 2, ( ring[ 0 ][ 1 ] + ring[ 2 ][ 1 ] ) / 2 ];
const clear = list => { for ( let i = 0; i < list.length; i ++ ) { const [ x, y ] = middle( list[ i ] ); for ( let j = 0; j < list.length; j ++ ) if ( i !== j && Math.abs( list[ j ][ 0 ][ 0 ] - x ) < 9 && Math.abs( list[ j ][ 0 ][ 1 ] - y ) < 9 && inRing( list[ j ], x, y ) ) return false; } return true; };

test( 'What stands in the open is one; a garage, a basement and the bays along a street are not', () => {

	const found = carParks( [ area( box( 0, 0, 60, 40 ) ), area( box( 0, 0, 60, 40 ), { parking: 'surface', surface: 'gravel' } ), area( box( 0, 0, 60, 40 ), {}, [ box( 10, 10, 20, 20 ) ], { surface: 'concrete' } ), ...[ 'multi-storey', 'underground', 'street_side', 'lane', 'rooftop' ].map( parking => area( box( 0, 0, 60, 40 ), { parking } ) ), area( box( 0, 0, 60, 40 ), { building: 'yes' } ), area( box( 0, 0, 5, 5 ) ) ], all, none );
	assert.deepEqual( found.map( lot => lot[ 0 ] ), [ 0, 3, 1 ] );
	assert.equal( found[ 2 ].length, 3, 'its hole kept' );
	assert.equal( carParks( [ area( box( 0, 0, 60, 40 ) ) ], all, e => e < 40 ).length, 0, 'one under a building is that building' );
	const on = lotTest( found.slice( 2 ) );
	assert.ok( on( 30, 30 ) && ! on( 15, 15 ) && ! on( 61, 20 ) );
	assert.equal( lotTest( [] ), null );

} );

test( 'With aisles: stalls down both sides of each, none on a lane, over another or over the edge', () => {

	const lots = [ [ 0, flat( box( 0, 0, 100, 60 ) ) ] ], aisle = y => [ [ 50, y * 10, 950, y * 10 ], 5.5, 'lane' ], cross = [ [ 500, - 200, 500, 800 ], 5.5, 'lane' ], street = [ [ - 200, - 80, 1200, - 80 ], 11, 'major' ];
	const rows = layStalls( lots, [ aisle( 10 ), aisle( 28 ), aisle( 46 ), cross, street ] ), list = stalls( rows );
	assert.ok( list.length > 140 && list.length < 200, `${ list.length } stalls` );
	assert.ok( list.flat().every( ( [ x, y ] ) => x > - 0.2 && x < 100.2 && y > - 0.2 && y < 60.2 ) );
	assert.ok( list.every( ring => ! inRing( ring, 50, middle( ring )[ 1 ] ) && [ 10, 28, 46 ].every( y => ! inRing( ring, middle( ring )[ 0 ], y ) ) ) );
	assert.ok( clear( list ) );
	// (Driven into from the aisle: its front line is the nearer one.)
	for ( const ring of list ) { const near = Math.min( Math.abs( 50 - ( ring[ 0 ][ 0 ] + ring[ 1 ][ 0 ] ) / 2 ), ...[ 10, 28, 46 ].map( y => Math.abs( y - ( ring[ 0 ][ 1 ] + ring[ 1 ][ 1 ] ) / 2 ) ) ); assert.ok( near < 3.4, `${ near } m from its aisle` ); }

} );

test( 'With none: rows along its longest side, round its hole and what is built in it', () => {

	const turn = 0.5, c = Math.cos( turn ), s = Math.sin( turn ), spin = ring => ring.map( ( [ x, y ] ) => [ x * c - y * s, x * s + y * c ] );
	const lots = [ [ 1, flat( spin( box( 0, 0, 80, 36 ) ) ), flat( spin( box( 30, 10, 40, 20 ) ) ) ] ], list = stalls( layStalls( lots, [], { built: ( e, n ) => inRing( spin( box( 60, 0, 80, 12 ) ), e, n ) } ) );
	assert.ok( list.length > 60 && list.length < 125, `${ list.length } stalls` );
	assert.ok( clear( list ) );
	const outer = spin( box( - 0.2, - 0.2, 80.2, 36.2 ) ), hole = spin( box( 30.2, 10.2, 39.8, 19.8 ) );
	for ( const ring of list ) for ( const [ x, y ] of ring ) assert.ok( inRing( outer, x, y ) && ! inRing( hole, x, y ) );
	assert.equal( layStalls( [ [ 0, flat( box( 0, 0, 12, 10 ) ) ] ], [] ).length, 0, 'too small for any' );

} );

test( 'Few cars: a fifth of a small place, and no crowd in a huge one', () => {

	const small = layStalls( [ [ 0, flat( box( 0, 0, 90, 60 ) ) ] ], [] ), huge = layStalls( [ [ 0, flat( box( 0, 0, 500, 400 ) ) ] ], [] );
	const count = rows => stalls( rows ).length, a = carsIn( small ).length / count( small ), b = carsIn( huge ).length;
	assert.ok( a > 0.1 && a < 0.33, `${ a } of the small one's` );
	assert.ok( count( huge ) > 5000 && b > 60 && b < 260, `${ b } cars in ${ count( huge ) } stalls` );
	const list = stalls( small );
	for ( const [ e, n, turn ] of carsIn( small ) ) { const own = list.find( ring => inRing( ring, e, n ) ); assert.ok( own && Math.abs( ( own[ 3 ][ 0 ] - own[ 0 ][ 0 ] ) / DEEP - Math.sin( turn ) ) < 0.02, 'in a stall, square in it' ); }
	assert.deepEqual( carsIn( null ), [] );

} );

test( 'The tarmac lies on the ground, all of it and 0.6 m under the sidewalks round it, and grass and gravel have no lines', () => {

	const ground = { spacing: 12, west: - 120, north: 120 }, at = ( e, n ) => e * 0.02 - n * 0.01;
	const drawn = lots => {

		const sheet = { faces: [], fan( ring ) { for ( let i = 1; i + 1 < ring.length; i ++ ) this.faces.push( [ ring[ 0 ], ring[ i ], ring[ i + 1 ] ] ); } }, lines = [];
		layLots( lots, layStalls( lots, [] ), { ground, at, sheet, white: ( ...q ) => lines.push( q ) } );
		return { faces: sheet.faces, lines };

	};
	const lot = [ 0, flat( box( - 40, - 30, 45, 33 ) ), flat( box( 0, 0, 10, 10 ) ) ], { faces, lines } = drawn( [ lot ] );
	let sum = 0;
	for ( const [ a, b, c ] of faces ) { sum += ( ( b[ 0 ] - a[ 0 ] ) * ( c[ 2 ] - a[ 2 ] ) - ( b[ 2 ] - a[ 2 ] ) * ( c[ 0 ] - a[ 0 ] ) ) / 2; for ( const p of [ a, b, c ] ) assert.ok( Math.abs( p[ 1 ] - at( - p[ 0 ], p[ 2 ] ) - LOT_LIFT ) < 1e-6 && p[ 3 ] === 0 ); }
	assert.ok( Math.abs( Math.abs( sum ) - ( 86.2 * 64.2 - 8.8 * 8.8 ) ) < 1, `${ sum } m², all the same way up` );
	assert.ok( lines.length > 100 );
	assert.equal( drawn( [ [ 3, lot[ 1 ] ] ] ).lines.length, 0 );

} );

test( 'Its lamps stand between the stalls, at their far ends, well apart, and none by a few places at a house', () => {

	const rows = layStalls( [ [ 0, flat( box( 0, 0, 200, 150 ) ) ] ], [] ), posts = postsIn( rows ), list = stalls( rows );
	assert.ok( posts.length > 18 && posts.length < 50, `${ posts.length } posts` );
	posts.forEach( ( [ e, n ], i ) => {

		assert.ok( posts.every( ( p, j ) => j === i || Math.hypot( p[ 0 ] - e, p[ 1 ] - n ) > 25.9 ), 'apart' );
		// (On a line between two stalls: 1.3 m from the middles of both.)
		const off = Math.min( ...list.map( ring => { const mx = ( ring[ 0 ][ 0 ] + ring[ 2 ][ 0 ] ) / 2, my = ( ring[ 0 ][ 1 ] + ring[ 2 ][ 1 ] ) / 2; return Math.hypot( mx - e, my - n ); } ) );
		assert.ok( Math.abs( off - Math.hypot( 1.3, DEEP / 2 - 0.15 ) ) < 0.15, `${ off }` );

	} );
	assert.equal( postsIn( layStalls( [ [ 0, flat( box( 0, 0, 14, 12 ) ) ] ], [] ) ).length, 0 );
	assert.ok( postsIn( layStalls( [ [ 0, flat( box( 0, 0, 600, 500 ) ) ] ], [] ) ).length <= 320 );
	assert.deepEqual( postsIn( null ), [] );

} );

test( 'Stalls under a roof on posts fill first, but not where a post stands', () => {

	const rows = layStalls( [ [ 0, flat( box( 0, 0, 200, 150 ) ) ] ], [] ), on = ( e, n ) => e > 20 && e < 60, bare = carsIn( rows ).filter( ( [ e, n ] ) => on( e, n ) ).length;
	const cool = carsIn( rows, 150, { on, posts: [] } ).filter( ( [ e, n ] ) => on( e, n ) );
	assert.ok( cool.length > bare && cool.length <= 60, `${ cool.length } against ${ bare }` );
	const [ e, n ] = cool[ 0 ];
	assert.ok( ! carsIn( rows, 150, { on, posts: [ [ e, n, 0 ] ] } ).some( car => Math.hypot( car[ 0 ] - e, car[ 1 ] - n ) < 0.1 ) );

} );
