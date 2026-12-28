import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { BED, bedAt, buildTracks } from '../src/drive-app/city/tracks.js';

const mesh = ( made, name ) => made.group.children.find( o => o.name === name );
const trianglesOf = m => { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, out = []; for ( let i = 0; i < p.count; i += 3 ) { const [ a, b, c ] = [ 0, 1, 2 ].map( k => new Vector3().fromBufferAttribute( p, i + k ) ); out.push( { mid: a.clone().add( b ).add( c ).divideScalar( 3 ), faces: b.clone().sub( a ).cross( c.clone().sub( a ) ).normalize(), said: new Vector3().fromBufferAttribute( n, i ) } ); } return out; };

test( 'a bed of gravel with ties 0.6 m apart, pale ones of concrete or dark ones of timber', () => {

	const light = ( ...q ) => bedAt( ...q ).reduce( ( a, b ) => a + b ), mean = ( x, timber ) => { let sum = 0; for ( let i = 0; i < 40; i ++ ) sum += light( - 0.5 + i * 0.025, x, timber ); return sum / 40; };
	assert.ok( mean( 0.3 ) > mean( 0 ) * 1.15 && mean( 0.9 ) > mean( 0.6 ) * 1.15 );
	assert.ok( mean( 0.3, true ) < mean( 0, true ) * 0.85 );
	assert.ok( Math.abs( mean( 1.2 ) - mean( 0 ) ) < 40 );

} );

test( 'the bed and the rails lie on the ground, all of it facing up, round bends and either way along', () => {

	for ( const line of [ [ 0, 0, 0, 2000 ], [ 0, 2000, 0, 0 ], [ 0, 0, 1000, 0, 1500, 800 ] ] ) {

		const made = buildTracks( [ line ], e => 5 + e * 0.01 );
		for ( const name of [ 'track beds', 'rails' ] ) for ( const { mid, faces, said } of trianglesOf( mesh( made, name ) ) ) {

			assert.ok( faces.y > 0.05 && faces.dot( said ) > 0.3, `${ name } ${ faces.toArray() } ${ said.toArray() }` );
			const over = mid.y - 5 + mid.x * 0.01;
			assert.ok( over > BED.low - 0.05 && over < 0.35, `${ over }` );

		}

	}

} );

test( 'no gravel where a street crosses, and nothing on a square', () => {

	const made = buildTracks( [ [ 0, 0, 0, 2000 ] ], () => 0, { street: ( e, n ) => Math.abs( n - 100 ) < 5, skip: ( e, n ) => n > 160 } );
	const at = name => trianglesOf( mesh( made, name ) ).map( t => t.mid.z );
	assert.ok( at( 'track beds' ).every( z => Math.abs( z - 100 ) > 4 ) && at( 'rails' ).some( z => Math.abs( z - 100 ) < 3 ) );
	assert.ok( at( 'rails' ).every( z => z < 170 ) );
	assert.equal( buildTracks( [], () => 0 ), null );

} );
