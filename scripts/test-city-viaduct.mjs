// Park Avenue's viaduct at Grand Central (viaducts.js, viaduct-parts.js), and the paved yards round New York's landmarks (icon-places.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { ICON_PLACES, inYard, yardOf } from '../src/drive-app/city/icon-places.js';
import { VIADUCTS, layViaduct, raiseViaduct } from '../src/drive-app/city/viaducts.js';
import { viaduct } from '../src/drive-app/city/viaduct-parts.js';

const M = 6371008.8 * Math.PI / 180;
const square = ( lat, lon ) => ( la, lo ) => [ ( lo - lon ) * M * Math.cos( lat * Math.PI / 180 ), ( la - lat ) * M ];
// The ground there: down from 15 m at 40th Street to 10 at the terminal's front, and level after.
const [ PARK ] = VIADUCTS, HERE = [ 40.75195, - 73.9776 ];
const slope = v => ( e, n ) => { const [ d ] = v.spot( e, n ); return d < - 36 ? 14.6 : d > 110 ? 10.3 : 14.6 - ( d + 36 ) / 146 * 4.3; };
const laid = ( at = HERE, half = 480 ) => { const flat = layViaduct( PARK, square( ...at ), 1e6, () => 0 ); return layViaduct( PARK, square( ...at ), half, slope( flat ) ); };
const dm = list => list.flatMap( ( [ e, n ] ) => [ Math.round( e * 10 ), Math.round( n * 10 ) ] );
const road = ( v, from, to, s0, s1, kind = 'major', width = 12, h = 160 ) => { const n = Math.max( 1, Math.round( Math.hypot( to - from, s1 - s0 ) / 6 ) ), pts = Array.from( { length: n + 1 }, ( _, i ) => v.place( from + ( to - from ) * i / n, s0 + ( s1 - s0 ) * i / n ) ); return [ dm( pts ), width, kind, pts.map( () => h ) ]; };

test( 'its road goes up once, stays level round the terminal, and comes down once', () => {

	const v = laid(), up = [], round = [];
	for ( let d = - 36; d <= 238; d += 2 ) up.push( v.height( d ) );
	for ( let i = 1; i < up.length; i ++ ) assert.ok( up[ i ] >= up[ i - 1 ] - 1e-9 && up[ i ] - up[ i - 1 ] < 0.25, `a step at ${ - 36 + i * 2 } m` );
	assert.ok( Math.abs( up[ 0 ] - 14.6 ) < 0.1 );
	for ( const s of [ - 52, 54 ] ) for ( let d = 120; d <= 353; d += 3 ) round.push( [ d, v.height( d, s ) ] );
	assert.ok( round.every( ( [ d, h ] ) => d > 238 || Math.abs( h - v.level ) < 1e-9 ) );
	assert.ok( Math.abs( v.height( 353, 54 ) - 10.3 ) < 0.1 );

} );

test( 'a square with only some of it has it at the same height', () => {

	const whole = laid();
	// (The next squares over, with the terminal in one and 41st Street in the other.)
	for ( const [ lat, lon ] of [ [ 40.7562, - 73.9742 ], [ 40.7480, - 73.9806 ] ] ) {

		const part = laid( [ lat, lon ], 480 );
		assert.ok( part && Math.abs( part.level - whole.level ) < 1, `${ part?.level } and ${ whole.level }` );

	}

	assert.equal( layViaduct( PARK, square( 40.70, - 74.01 ), 480, () => 5 ), null );

} );

test( 'only its own roads are moved, and only those the arches carry lose their sides', () => {

	const v = laid(), ring = ( [ d0, s0 ], [ d1, s1 ] ) => { const p = [ v.place( d0, s0 ), v.place( d1, s0 ), v.place( d1, s1 ), v.place( d0, s1 ) ]; return dm( p ); };
	const roads = [ road( v, - 50, 0, 0, 0 ), road( v, 0, 109, 0, 0 ), road( v, 109, 124, 0, 20 ), road( v, 124, 300, 54, 54 ), road( v, 135, 220, - 53, - 56, 'minor', 5 ),
		road( v, 99, 99, - 60, 60 ).slice( 0, 3 ), road( v, 40, 40, - 300, 300 ), road( v, 0, 109, 0, 0, 'path', 3 ) ];
	const before = structuredClone( roads ), cafe = [ ring( [ 26, - 4.8 ], [ 86, 4.8 ] ), 0, 40 ], shop = [ ring( [ 33, 18 ], [ 82, 50 ] ), 0, 150 ];
	const { gone, shut, drawn } = raiseViaduct( v, roads, [ cafe, shop ] );
	assert.deepEqual( gone, [ cafe ] );
	// (The post office's ramp, down through the terrace; not a street through the arches.)
	assert.deepEqual( shut, [ roads[ 4 ] ] );
	assert.deepEqual( roads.map( r => r[ 4 ] ?? 0 ), [ 2, 2, 0, 0, 0, 0, 0, 0 ] );
	for ( const i of [ 4, 5, 6, 7 ] ) assert.deepEqual( roads[ i ], before[ i ] );
	assert.ok( roads[ 2 ][ 3 ].every( h => h === Math.round( v.level * 10 ) ) );
	assert.deepEqual( JSON.parse( JSON.stringify( drawn ) ), drawn );
	assert.deepEqual( raiseViaduct( v, [ road( v, 40, 40, - 300, 300 ) ], [ cafe ] ).gone, [] );

} );

test( 'its arches clear the streets under them, and nothing of it stands in those beside it', () => {

	const v = laid(), { drawn } = raiseViaduct( v, [ road( v, 0, 109, 0, 0 ) ], [] ), at = slope( v );
	const group = viaduct( drawn, { at, half: 480 } );
	let points = 0;
	const low = new Map();
	group.traverse( o => {

		if ( ! o.isMesh ) return;
		const p = o.geometry.attributes.position;
		points += p.count;
		assert.ok( p.count < 60000 );
		for ( let i = 0; i < p.count; i ++ ) {

			const e = - p.getX( i ), n = p.getZ( i ), y = p.getY( i ), [ d, s ] = v.spot( e, n );
			assert.ok( Number.isFinite( y ) && Math.abs( s ) < 7.8 && d > - 37 && d < 117, `${ d }, ${ s }` );
			// (Up to where a truck's roof is, no further out than its pillars.)
			if ( y < at( e, n ) + 4 ) assert.ok( Math.abs( s ) < 7.25, `${ s } at ${ d }` );
			for ( const [ name, mid, wide, tall ] of [ [ '41st', 16.6, 4.6, 3.6 ], [ '42nd', 99.4, 5.2, 4.6 ] ] ) if ( Math.abs( d - mid ) < wide ) { low.set( name, Math.min( low.get( name ) ?? 99, y - at( e, n ) ) ); assert.ok( y - at( e, n ) > tall, `${ ( y - at( e, n ) ).toFixed( 2 ) } m over ${ name } Street` ); }

		}

	} );
	assert.equal( low.size, 2 );
	assert.ok( points > 4000 && points < 90000, `${ points } points` );

} );

test( 'New York\'s landmarks: each model is there, no bigger than it may be, and its yard is its own ground', () => {

	const ids = [ 'the-met', 'columbus-circle', 'rockefeller-rink', 'atlas', 'charging-bull', 'pulitzer-fountain', 'sherman-monument', 'george-washington', 'washington-square-fountain', 'bethesda-fountain', 'unisphere' ];
	for ( const id of ids ) {

		const icon = ICON_PLACES.find( i => i.id === id ), file = new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url );
		assert.ok( icon?.yard, id );
		assert.ok( existsSync( file ) && statSync( file ).size < 400e3, id );
		const marks = [ { ...icon, at: [ 30, - 20 ] } ], ring = yardOf( icon, 30, - 20 );
		const mid = [ 0, 1 ].map( k => ring.reduce( ( sum, q ) => sum + q[ k ], 0 ) / ring.length );
		assert.ok( inYard( marks, ...mid ), `${ id }: its middle` );
		for ( const q of ring ) for ( const [ k, own ] of [ [ 0.97, true ], [ 1.03, false ] ] ) assert.equal( inYard( marks, mid[ 0 ] + ( q[ 0 ] - mid[ 0 ] ) * k, mid[ 1 ] + ( q[ 1 ] - mid[ 1 ] ) * k ), own, `${ id }: a corner` );

	}

	assert.equal( inYard( [ { id: 'x', at: [ 0, 0 ], heading: 0 } ], 0, 0 ), false );
	assert.equal( inYard( undefined, 0, 0 ), false );

} );
