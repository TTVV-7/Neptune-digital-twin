// The corners between a street's straight pieces, eased into short curves (src/drive-app/city/bends.js).   node scripts/test-city-bends.mjs
import assert from 'node:assert/strict';
import { easeBends, sharedSpots } from '../src/drive-app/city/bends.js';

const turns = line => line.slice( 1, - 1 ).map( ( q, i ) => {

	const a = Math.atan2( q[ 1 ] - line[ i ][ 1 ], q[ 0 ] - line[ i ][ 0 ] ), b = Math.atan2( line[ i + 2 ][ 1 ] - q[ 1 ], line[ i + 2 ][ 0 ] - q[ 0 ] );
	return Math.abs( ( ( b - a ) * 180 / Math.PI + 540 ) % 360 - 180 );

} );
const off = ( [ x, y ], line ) => Math.min( ...line.slice( 1 ).map( ( b, i ) => {

	const a = line[ i ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * dx + ( y - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy ) ) );
	return Math.hypot( x - a[ 0 ] - dx * t, y - a[ 1 ] - dy * t );

} ) );

const bend = [ [ 0, 0 ], [ 40, 0 ], [ 75, 20 ], [ 95, 55 ], [ 95, 95 ] ], eased = easeBends( bend );
assert.ok( Math.max( ...turns( eased ) ) < 9 && Math.max( ...turns( bend ) ) > 29 );
assert.ok( Math.max( ...eased.map( q => off( q, bend ) ) ) < 0.71 && Math.max( ...bend.map( q => off( q, eased ) ) ) < 0.75 );
assert.deepEqual( [ eased[ 0 ], eased.at( - 1 ) ], [ bend[ 0 ], bend.at( - 1 ) ] );
console.log( 'ok   a bend in four straight pieces goes round smoothly, within 0.75 m of the map\'s line' );

const straight = [ [ 0, 0 ], [ 40, 0.5 ], [ 80, 0 ] ], corner = [ [ 0, 0 ], [ 40, 0 ], [ 40, 40 ] ];
assert.equal( easeBends( straight ), straight );
assert.equal( easeBends( corner ), corner );
console.log( 'ok   straight streets and street corners stay as they are' );

const side = [ [ 75, 20 ], [ 110, - 10 ] ], joins = sharedSpots( [ bend, side ] ), kept = easeBends( bend, joins );
assert.ok( kept.some( q => q[ 0 ] === 75 && q[ 1 ] === 20 ) && ! kept.some( q => q[ 0 ] === 40 && q[ 1 ] === 0 ) );
console.log( 'ok   where another street joins, the street still goes through the same spot' );

const close = easeBends( [ [ 0, 0 ], [ 3, 0 ], [ 5, 1 ], [ 6, 3 ], [ 6, 6 ] ] );
assert.ok( close.slice( 1 ).every( ( q, i ) => Math.hypot( q[ 0 ] - close[ i ][ 0 ], q[ 1 ] - close[ i ][ 1 ] ) > 0.05 ) );
console.log( 'ok   tight bends make no pieces of no length' );

// Two streets that end facing each other 7 m apart, one half a metre up: the asphalt between them goes evenly from one to the other.
{

	const { streetField } = await import( '../src/drive-app/city/pavement.js' );
	const field = streetField( [ [ [ - 300, 0, 300, 0 ], 8, 'minor' ], [ [ - 300, 110, 300, 110 ], 8, 'minor' ] ], ( e, n ) => n > 7 ? 0.5 : 0 );
	const high = [ 4.1, 4.6, 5.1, 5.4, 5.6, 5.9, 6.4, 6.9 ].map( n => field.filled( field.near( 0, n ).s, 0, n ) );
	assert.ok( high.every( ( h, i ) => ! i || h >= high[ i - 1 ] - 1e-6 && h - high[ i - 1 ] < 0.2 ), high.map( h => h.toFixed( 2 ) ).join() );
	assert.ok( Math.abs( high.at( - 1 ) - high[ 0 ] - 0.5 ) < 0.02 );
	assert.ok( Math.abs( field.filled( field.near( 0, 2 ).s, 0, 2 ) - 0.18 ) < 1e-9 );
	console.log( 'ok   the asphalt between two streets has no step in it' );

}

// A traffic light: off the asphalt where there's room, further back than usual if need be, and still there where there's none.
{

	const { signalSpots } = await import( '../src/drive-app/city/signals.js' );
	const posts = [ { e: 0, n: 0, ue: 0, un: 1, half: 5, cross: 8, back: 6, approach: { edge: {} } } ], net = { posts, hand: 1 }, road = e => Math.abs( e ) < 5.3;
	const [ usual ] = signalSpots( net, { roadsNear: road } ), [ back ] = signalSpots( net, { roadsNear: road, laid: e => Math.abs( e ) < 8 } ), [ still ] = signalSpots( net, { roadsNear: road, laid: () => true } );
	assert.ok( usual.e < 7 && back.e >= 8 && back.e < 10 );
	assert.deepEqual( [ still.e, still.n ], [ usual.e, usual.n ] );
	console.log( 'ok   a traffic light stands off the asphalt between streets' );

}
