// Storage tanks, silos, water towers, masts and lighthouses, wherever the map has one (works-plan.js), and their models (works.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { isLighthouse, paintOf, planWorks } from '../src/drive-app/city/works-plan.js';
import { KINDS, buildWorks } from '../src/drive-app/city/works.js';

const ring = ( x, y, r, n = 12 ) => Array.from( { length: n }, ( _, i ) => [ x + Math.cos( i / n * 6.2832 ) * r, y - Math.sin( i / n * 6.2832 ) * r ] );
const thing = ( kind, shape, tags = {}, subtype = 'utility' ) => [ Array.isArray( shape[ 0 ] ) ? 3 : 1, shape, { class: kind, subtype, source_tags: JSON.stringify( tags ) } ];
const plan = ( things, options = {} ) => planWorks( things, { half: 1000, ...options } );

test( 'a tank farm\'s tanks, as wide as they\'re drawn, each once', () => {

	const list = plan( [ thing( 'storage_tank', ring( 0, 0, 15 ) ), thing( 'storage_tank', ring( 50, 0, 20 ), { height: '18' } ), thing( 'storage_tank', ring( 0, 0, 15 ) ), thing( 'storage_tank', [ 2, 1 ] ) ] );
	assert.deepEqual( list.map( w => [ w[ 0 ], Math.round( w[ 3 ] ), Math.round( w[ 4 ] ) ] ), [ [ 'tank', 15, 14 ], [ 'tank', 20, 18 ] ] );

} );

test( 'not a square one, one underground, one in somebody\'s building, or past the square', () => {

	assert.equal( plan( [ thing( 'storage_tank', [ [ 0, 0 ], [ 0, 10 ], [ 40, 10 ], [ 40, 0 ] ] ) ] ).length, 0 );
	assert.equal( plan( [ thing( 'storage_tank', ring( 0, 0, 10 ), { location: 'underground' } ) ] ).length, 0 );
	assert.equal( plan( [ thing( 'storage_tank', ring( 0, 0, 10 ) ) ], { inside: () => ( { area: 5000, high: 9 } ) } ).length, 0 );
	assert.equal( plan( [ thing( 'silo', [ 1200, 0 ] ) ] ).length, 0 );
	assert.equal( plan( [ thing( 'storage_tank', ring( 0, 0, 10 ) ) ], { inside: () => ( { area: 300, high: 9 } ) } )[ 0 ][ 4 ], 9 );

} );

test( 'water towers are each part of the world\'s own, and heights in feet are read', () => {

	const tower = [ thing( 'water_tower', [ 5, 5 ], { height: '120 ft' } ) ];
	const [ kind, , , , h ] = plan( tower, { americas: true } )[ 0 ];
	assert.match( kind, /^water(ball|legs)$/ );
	assert.ok( Math.abs( h - 36.6 ) < 0.1 );
	assert.equal( plan( tower )[ 0 ][ 0 ], 'waterbowl' );
	// (Beside a famous sight, one the map knows nothing else of isn't a modern one.)
	assert.equal( plan( [ thing( 'water_tower', [ 5, 5 ], {} ) ], { bySight: () => true } ).length, 0 );
	assert.equal( plan( tower, { bySight: () => true } ).length, 1 );

} );

test( 'masts, floodlights, and the lights by the sea by how far they carry', () => {

	const of = ( cls, tags, subtype = 'tower' ) => plan( [ thing( cls, [ 0, 0 ], tags, subtype ) ] )[ 0 ];
	assert.equal( of( 'mobile_phone_tower', {}, 'communication' )[ 0 ], 'monopole' );
	assert.deepEqual( of( 'communication_tower', { height: '120' }, 'communication' ).slice( 0, 5 ), [ 'lattice', 0, 0, 1.6, 120 ] );
	assert.equal( of( 'lighting', {} )[ 0 ], 'floodlight' );
	assert.equal( of( 'lighting', { 'seamark:type': 'light_major', 'seamark:light:range': '18' } )[ 0 ], 'lighthouse' );
	assert.deepEqual( [ of( 'lighting', { 'seamark:type': 'light_minor', 'seamark:light:colour': 'red' } )[ 0 ], of( 'lighting', { 'seamark:type': 'light_minor', 'seamark:light:colour': 'red' } )[ 5 ] ], [ 'beacon', 1 ] );

} );

test( 'a lighthouse is known by its name, not a church or a hotel called after one', () => {

	for ( const name of [ 'Peggy\'s Point Lighthouse', 'Phare de Cordouan', 'Faro de Punta Mogotes', 'Slettnes fyr', '犬吠埼灯台' ] ) assert.ok( isLighthouse( { '@name': name }, 90 ), name );
	for ( const name of [ 'Lighthouse Church', 'Lighthouse Inn', 'Faroe House', '' ] ) assert.ok( ! isLighthouse( { '@name': name }, 90 ), name );
	assert.ok( ! isLighthouse( { '@name': 'Lighthouse' }, 2000 ) );

} );

test( 'every model stands on the ground at its own size, and is light enough', () => {

	for ( const kind of KINDS ) {

		const { group, count, update } = buildWorks( [ [ kind, 100, 200, 8, 30, 1 ], [ kind, 900, 200, 8, 30, 2 ] ], () => 5 );
		assert.equal( Object.values( count )[ 0 ], 2, kind );
		update( { x: - 10, z: 20 } );
		const mesh = group.children[ 0 ], box = mesh.geometry.boundingBox ?? ( mesh.geometry.computeBoundingBox(), mesh.geometry.boundingBox );
		assert.ok( mesh.visible && box.min.y < 0.2 && box.min.y > - 2.1, `${ kind } from ${ box.min.y }` );
		assert.ok( mesh.geometry.attributes.position.count / 3 < 2600, `${ kind }: ${ mesh.geometry.attributes.position.count / 3 } triangles` );
		update( { x: 9000, z: 0 } );
		assert.equal( mesh.visible, false );

	}

	assert.ok( paintOf( 'tank', 10, 10, 1 ) > 0 );

} );
