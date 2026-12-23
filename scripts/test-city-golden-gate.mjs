// The Golden Gate Bridge's own shapes (golden-gate.js): whole, and in the pieces two squares have of it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goldenGate } from '../src/drive-app/city/golden-gate.js';

const LONG = 2069, level = d => d < 1085 ? 72 - 5 * ( ( 1085 - d ) / 985 ) ** 2 : 72 - 22 * ( ( d - 1085 ) / 984 ) ** 2;
const record = part => ( { id: 'bridge-0', name: 'Golden Gate Bridge', own: 'golden-gate', side: 343, lead: 100, part, wide: 13.7, line: [ 0, 0, 0, LONG ], length: LONG, towers: [ 443, 1726 ], tower_top: 227,
	deck: Array.from( { length: 208 }, ( _, i ) => [ i * 10, level( i * 10 ) ] ) } );
const shapes = part => { const group = goldenGate( record( part ), { at: () => 0 } ); group.updateMatrixWorld( true ); return group; };
const box = group => {

	const min = [ Infinity, Infinity, Infinity ], max = [ - Infinity, - Infinity, - Infinity ];
	let triangles = 0;
	group.traverse( o => {

		if ( ! o.isMesh ) return;
		const { position } = o.geometry.attributes;
		triangles += ( o.geometry.index?.count ?? position.count ) / 3;
		for ( let i = 0; i < position.array.length; i ++ ) { const v = position.array[ i ]; assert.ok( Number.isFinite( v ), `${ o.name } has a corner nowhere` ); min[ i % 3 ] = Math.min( min[ i % 3 ], v ); max[ i % 3 ] = Math.max( max[ i % 3 ], v ); }

	} );
	return { min, max, triangles };

};

test( 'it stands from shore to shore, as high as it is', () => {

	const { min, max, triangles } = box( shapes( [ 0, LONG ] ) );
	assert.ok( max[ 1 ] > 226 && max[ 1 ] < 232, `its top is ${ max[ 1 ] } m up` );
	assert.ok( min[ 2 ] < 10 && max[ 2 ] > LONG - 10 );
	// (Nothing but the wall round the south tower's foot is far off its middle.)
	assert.ok( max[ 0 ] < 50 && min[ 0 ] > - 50 );
	assert.ok( triangles < 90000, `${ triangles } triangles` );

} );

test( 'no mesh of it is too big to send at once', () => shapes( [ 0, LONG ] ).traverse( o => { if ( o.isMesh ) assert.ok( o.geometry.attributes.position.count < 60000, `${ o.name }: ${ o.geometry.attributes.position.count } points` ); } ) );

test( 'two squares have it between them, and neither has the other\'s', () => {

	const south = box( shapes( [ 0, 900 ] ) ), north = box( shapes( [ 900, LONG ] ) ), whole = box( shapes( [ 0, LONG ] ) );
	assert.ok( south.max[ 2 ] < 915 && north.min[ 2 ] > 885 );
	assert.ok( Math.abs( south.triangles + north.triangles - whole.triangles ) < whole.triangles * 0.02 );

} );

test( 'the road is clear from end to end', () => {

	// Nothing solid from just over the road to 5 m up, within the lanes.
	const { position } = { position: [] };
	shapes( [ 0, LONG ] ).traverse( o => { if ( o.isMesh ) position.push( o ); } );
	for ( const o of position ) {

		const p = o.geometry.attributes.position;
		for ( let i = 0; i < p.count; i ++ ) if ( Math.abs( p.getX( i ) ) < 8.8 ) { const over = p.getY( i ) - level( p.getZ( i ) ); assert.ok( over < 0.3 || over > 5, `${ o.name } in the way ${ over.toFixed( 1 ) } m over the road at ${ p.getZ( i ).toFixed() }` ); }

	}

} );
