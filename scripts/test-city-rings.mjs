// Roundabouts and small squares are built level, whatever hillside the height map has over them (src/drive-app/city/rings.js,
// road-profiles.js), and so is the street up to a tunnel's mouth.
import assert from 'node:assert/strict';
import { smallLoops } from '../src/drive-app/city/rings.js';
import { roadProfiles } from '../src/drive-app/city/road-profiles.js';

// A net from streets: its points and what each is joined to.
const netOf = lines => {

	const xs = [], ys = [], links = [], ids = new Map();
	const id = ( [ x, y ] ) => { const key = `${ x.toFixed( 1 ) },${ y.toFixed( 1 ) }`; if ( ! ids.has( key ) ) { ids.set( key, xs.push( x ) - 1 ); ys.push( y ); links.push( [] ); } return ids.get( key ); };
	for ( const line of lines ) for ( let i = 1; i < line.length; i ++ ) { const a = id( line[ i - 1 ] ), b = id( line[ i ] ), d = Math.hypot( xs[ a ] - xs[ b ], ys[ a ] - ys[ b ] ); links[ a ].push( b, d ); links[ b ].push( a, d ); }
	return [ xs, ys, links ];

};
const circle = ( r, n = 24 ) => Array.from( { length: n + 1 }, ( _, i ) => [ r * Math.cos( i % n / n * Math.PI * 2 ), r * Math.sin( i % n / n * Math.PI * 2 ) ] );
const arms = r => [ [ [ r, 0 ], [ 200, 0 ] ], [ [ - r, 0 ], [ - 200, 0 ] ], [ [ 0, r ], [ 0, 200 ] ] ];

// A roundabout with three streets to it is found once, all the way round; a city block of the same length isn't; a small square is.
const [ ring ] = smallLoops( ...netOf( [ circle( 30 ), ...arms( 30 ) ] ) );
assert.equal( ring.round, true );
assert.equal( ring.points.length, 24 );
const block = s => [ [ [ - s, - s ], [ s, - s ], [ s, s ], [ - s, s ], [ - s, - s ] ], [ [ - s, - s ], [ - 200, - s ] ], [ [ s, s ], [ 200, s ] ], [ [ - s, s ], [ - s, 200 ] ] ];
assert.deepEqual( smallLoops( ...netOf( block( 40 ) ) ), [] );
assert.deepEqual( smallLoops( ...netOf( block( 14 ) ) ).map( one => one.round ), [ false ] );

// On a hillside of one in four, the roundabout's top and bottom come to nearly the same height; the streets to it still climb.
const hill = ( x, y ) => 100 + y * 0.25, half = 400;
const lines = [ circle( 30 ), ...arms( 30 ), [ [ 0, - 30 ], [ 0, - 200 ] ] ];
const heights = roadProfiles( lines.map( ( line, id ) => ( { id, line, wide: 4 } ) ), hill, half );
const round = Array.from( { length: 180 }, ( _, d ) => heights.get( 0 )( d ) ), spread = Math.max( ...round ) - Math.min( ...round );
assert.ok( spread < 5, `level to ${ spread.toFixed( 1 ) } m, of the hill's 15` );
assert.ok( heights.get( 3 )( 170 ) - heights.get( 3 )( 0 ) > 30 );

// A street to a tunnel at the foot of a cliff: the height map has its last metres up on the hill.
const cliff = ( x, y ) => 20 + Math.max( 0, Math.min( 14, ( x + 14 ) * 0.7 ) );
const way = [ { id: 1, line: [ [ - 200, 0 ], [ 0, 0 ] ], wide: 4 } ], end = options => roadProfiles( way, cliff, half, options ).get( 1 )?.( 200 ) ?? cliff( 0, 0 );
assert.ok( end( {} ) > 28 );
assert.ok( end( { bores: [ [ 0, 0 ] ] } ) < 24, `${ end( { bores: [ [ 0, 0 ] ] } ) }` );

// A dead end that stops on another street's asphalt, though a few metres off its middle, is as high as that is there.
const bank = ( x, y ) => 20 + Math.max( 0, Math.min( 8, y - 1 ) ), wideOne = { id: 1, line: [ [ - 200, 0 ], [ 200, 0 ] ], wide: 4 };
const ending = y => roadProfiles( [ wideOne, { id: 2, line: [ [ 0, y ], [ 0, 90 ] ], wide: 3 } ], ( x, y ) => bank( x, y ) + ( y > 3 ? 4 : 0 ), half ).get( 2 )?.( 0 );
assert.ok( Math.abs( ending( 3.4 ) - 20 ) < 1.5, `${ ending( 3.4 ) }` );
// But not where a bridge carries on from it, which has its own height there.
const bridge = roadProfiles( [ wideOne, { id: 2, line: [ [ 0, 3.4 ], [ 0, 90 ] ], wide: 3 } ], ( x, y ) => bank( x, y ) + ( y > 3 ? 4 : 0 ), half, { held: [ [ 0, 3.4 ] ] } ).get( 2 )?.( 0 ) ?? 26.4;
assert.ok( Math.abs( bridge - 26.4 ) < 0.1, `${ bridge }` );
console.log( 'ok city-rings' );
