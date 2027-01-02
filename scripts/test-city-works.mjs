// Storage tanks, silos, water towers, masts and lighthouses, wherever the map has one (works-plan.js), and their models (works.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { siloOf, isLighthouse, paintOf, planWorks, stackOf } from '../src/drive-app/city/works-plan.js';
import { KINDS, buildWorks } from '../src/drive-app/city/works.js';
import { REFINERY } from '../src/drive-app/city/refinery.js';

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

test( 'lookout towers of wood, steel or stone, and not one that\'s been taken down', () => {

	const of = ( tags, cls = 'observation' ) => plan( [ thing( cls, [ 0, 0 ], tags, 'tower' ) ] )[ 0 ];
	assert.equal( of( { 'tower:construction': 'wood', height: '10' } )[ 0 ], 'lookoutwood' );
	assert.deepEqual( of( { height: '33.3' } ).slice( 0, 5 ), [ 'lookoutsteel', 0, 0, 3, 33.3 ] );
	assert.equal( of( { ruins: 'military' } )[ 0 ], 'lookoutstone' );
	assert.equal( of( {}, 'watchtower' )[ 0 ], 'lookoutwood' );
	assert.equal( of( { 'demolished:man_made': 'tower' } ), undefined );
	assert.equal( of( { height: '114' } ), undefined );
	assert.equal( of( {}, 'siren' )[ 0 ], 'siren' );

} );

test( 'great cooling towers, and gasholders where they held gas: elsewhere tanks', () => {

	const tower = thing( 'cooling', ring( 0, 0, 45 ), { height: '110' }, 'tower' ), holder = tags => thing( 'gasometer', ring( 0, 0, 20 ), tags );
	assert.deepEqual( plan( [ tower ], { inside: () => ( { area: 6300, high: 110 } ) } )[ 0 ].slice( 0, 5 ).map( v => typeof v === 'number' ? Math.round( v ) : v ), [ 'cooling', 0, 0, 45, 110 ] );
	assert.equal( plan( [ thing( 'cooling', ring( 0, 0, 5 ), {}, 'tower' ) ] ).length, 0 );
	assert.equal( plan( [ holder( { content: 'gas' } ) ] )[ 0 ][ 0 ], 'gasholder' );
	assert.equal( plan( [ holder( { content: 'jet_fuel' } ) ] )[ 0 ][ 0 ], 'tank' );
	assert.equal( plan( [ holder( {} ) ], { americas: true } )[ 0 ][ 0 ], 'tank' );

} );

test( 'a round, nameless building many times as tall as it\'s wide is a chimney', () => {

	const area = r => Math.PI * r * r * 0.95, of = ( r, tall, p = {}, n = 16 ) => stackOf( ring( 5, 5, r, n ), area( r ), p, tall );
	assert.ok( Math.abs( of( 12, 199 ) - 12 ) < 0.01 );
	assert.ok( of( 2, 40, { subtype: 'industrial' } ) );
	assert.equal( of( 12, 60 ), 0 );
	assert.equal( of( 12, 199, { '@name': 'Marina Tower' } ), 0 );
	assert.equal( of( 12, 199, { num_floors: 50 } ), 0 );
	assert.equal( of( 12, 199, { subtype: 'residential' } ), 0 );
	assert.equal( of( 12, 199, {}, 4 ), 0 );

} );

test( 'a lighthouse is known by its name, not a church or a hotel called after one', () => {

	for ( const name of [ 'Peggy\'s Point Lighthouse', 'Phare de Cordouan', 'Faro de Punta Mogotes', 'Slettnes fyr', '犬吠埼灯台' ] ) assert.ok( isLighthouse( { '@name': name }, 90 ), name );
	for ( const name of [ 'Lighthouse Church', 'Lighthouse Inn', 'Faroe House', '' ] ) assert.ok( ! isLighthouse( { '@name': name }, 90 ), name );
	assert.ok( ! isLighthouse( { '@name': 'Lighthouse' }, 2000 ) );

} );

test( 'every model stands on the ground at its own size, and is light enough', () => {

	for ( const kind of KINDS.filter( k => ! ( k in REFINERY ) ) ) {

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

test( 'a round nameless building as tall as a silo is taken for one, and nothing else is', () => {

	const area = r => Math.PI * r * r * 0.95, of = ( r, tall, p = {}, n = 16 ) => siloOf( ring( 5, 5, r, n ), area( r ), p, tall );
	assert.ok( Math.abs( of( 4, 15 ) - 4 ) < 0.1 );
	assert.equal( of( 4, 15, { num_floors: 4 } ), 0 );
	assert.equal( of( 4, 15, { '@name': 'Martello Tower' } ), 0 );
	assert.equal( of( 4, 15, { class: 'apartments', subtype: 'residential' } ), 0 );
	assert.equal( of( 4, 4 ), 0, 'a gazebo' );
	assert.equal( of( 20, 15 ), 0, 'a hall' );
	assert.equal( of( 4, 15, {}, 4 ), 0, 'a square one' );

} );
