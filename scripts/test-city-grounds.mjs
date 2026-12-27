// City Drive's gravestones and electricity substations (grounds-plan.js, grounds.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAVES, graveStyle, groundsTest, layOf, planGraves, planSubstations } from '../src/drive-app/city/grounds-plan.js';
import { buildGrounds, groundModel } from '../src/drive-app/city/grounds.js';

const grave = ( tags = {} ) => ( { subtype: 'cemetery', class: 'cemetery', source_tags: JSON.stringify( tags ) } );
const station = ( tags = {} ) => ( { subtype: 'power', class: 'substation', source_tags: JSON.stringify( { power: 'substation', ...tags } ) } );
// A field turned a fifth of a right angle.
const field = ( long, wide, turn = 0.3, x = 0, y = 0 ) => [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ a, b ] ) => [ x + a * long / 2 * Math.sin( turn ) + b * wide / 2 * Math.cos( turn ), y + a * long / 2 * Math.cos( turn ) - b * wide / 2 * Math.sin( turn ) ] );

test( 'graves are as their part of the world has them', () => {

	const at = ( lat, lon, tags ) => graveStyle( grave( tags ), lat, lon );
	assert.equal( at( 44.65, - 63.6 ), 'lawn' );
	assert.equal( at( 51.5, - 0.1 ), 'lawn' );
	assert.equal( at( 48.86, 2.39 ), 'slab' );
	assert.equal( at( - 34.59, - 58.39 ), 'slab' );
	assert.equal( at( 35.66, 139.72 ), 'pillar' );
	assert.equal( at( 41, 29.02 ), 'muslim' );
	assert.equal( at( 41, 29.02, { religion: 'christian' } ), 'slab' );
	assert.equal( at( 50.13, 14.45, { religion: 'jewish' } ), 'jewish' );
	assert.equal( at( 38.88, - 77.07, { name: 'Arlington National Cemetery' } ), 'war' );
	assert.equal( at( 28.6, 77.2, { religion: 'hindu' } ), null );

} );

test( 'rows run along their ground, inside it, off the paths, and only so many', () => {

	const ring = field( 120, 60 );
	assert.ok( Math.abs( Math.sin( layOf( ring ) - 0.3 ) ) < 0.01 );
	const plan = planGraves( [ [ 3, ring, grave() ] ], { half: 500, lat: 45, lon: - 75, free: ( x, y, by ) => Math.abs( x ) > 1.5 + by } );
	assert.equal( plan.length, 1 );
	const { list } = plan[ 0 ];
	assert.ok( list.length / 4 > 150 && list.length / 4 < 120 * 60 / GRAVES.lawn.apart / GRAVES.lawn.piece );
	for ( let i = 0; i < list.length; i += 4 ) {

		const [ x, y ] = [ list[ i ], list[ i + 1 ] ], u = x * Math.sin( 0.3 ) + y * Math.cos( 0.3 ), v = x * Math.cos( 0.3 ) - y * Math.sin( 0.3 );
		assert.ok( Math.abs( u ) < 58 && Math.abs( v ) < 29 && Math.abs( x ) > 2.9 );

	}

	const vast = planGraves( [ [ 3, field( 1900, 1900, 0 ), grave( { cemetery: 'war_cemetery' } ) ] ], { half: 1000, lat: 45, lon: - 75 } );
	assert.ok( vast[ 0 ].list.length / 4 > 5000 && vast[ 0 ].list.length / 4 < 12000 );
	assert.equal( planGraves( [ [ 3, field( 120, 60 ), { subtype: 'park', class: 'park' } ] ], { half: 500, lat: 45, lon: - 75 } ).length, 0 );

} );

test( 'a substation has its transformers, portals and fence inside its ground; a little one is a box', () => {

	const ring = field( 110, 70 ), plan = planSubstations( [ [ 3, ring, station( { voltage: '230000;60000' } ) ] ], { half: 500 } ), kinds = new Set( plan.parts.map( p => p[ 0 ] ) );
	for ( const kind of [ 'transformer', 'portal', 'switches', 'mast' ] ) assert.ok( kinds.has( kind ), kind );
	assert.equal( plan.solids.length, plan.parts.filter( p => p[ 0 ] === 'transformer' ).length );
	const long = plan.fences.reduce( ( sum, f ) => sum + f[ 3 ], 0 );
	assert.ok( Math.abs( long - 360 ) < 1 );
	const on = groundsTest( { rings: plan.rings.map( r => r.flatMap( q => [ q[ 0 ] * 10, q[ 1 ] * 10 ] ) ) } );
	for ( const [ , x, y ] of plan.parts ) assert.ok( on( x, y ) );
	assert.ok( ! on( 100, 0 ) );
	assert.deepEqual( planSubstations( [ [ 1, [ 5, 6 ], station() ] ], { half: 500 } ).parts.map( p => p[ 0 ] ), [ 'kiosk' ] );
	assert.equal( planSubstations( [ [ 1, [ 5, 6 ], station( { location: 'indoor' } ) ], [ 1, [ 9, 6 ], station( { location: 'underground' } ) ] ], { half: 500 } ), null );
	assert.equal( planSubstations( [ [ 3, ring, station() ] ], { half: 500, free: () => false } ), null );
	assert.equal( groundsTest( null ), null );

} );

test( 'they are built where they are planned, small enough to have by the thousand', () => {

	const faces = g => g.attributes.position.count / 3;
	for ( const [ style, { kinds } ] of Object.entries( GRAVES ) ) for ( let k = 0; k < kinds; k ++ ) { const n = faces( groundModel( style, k ) ); assert.ok( n < 360, `${ style } ${ k }: ${ n }` ); }
	for ( const kind of [ 'portal', 'switches', 'transformer', 'mast', 'kiosk', 'fence' ] ) { const n = faces( groundModel( kind ) ); assert.ok( n < 1000, `${ kind }: ${ n }` ); }
	const built = buildGrounds( { graves: [ { style: 'lawn', list: [ 100, 200, 0, 1, 150, 200, 0, 12 ] } ], parts: [ [ 'portal', 500, 500, 10, 100 ] ], fences: [ 0, 0, 0, 50 ] }, ( e, n ) => n / 10 );
	assert.equal( built.count, 4 );
	// (On this slope of one in ten a stone's foot follows the ground, and the stone still stands straight up.)
	const m = built.group.children[ 0 ].instanceMatrix.array;
	assert.ok( Math.abs( m[ 4 ] ) < 1e-6 && Math.abs( m[ 6 ] ) < 1e-6 && Math.abs( m[ 9 ] - 0.1 ) < 1e-3, `${ m.slice( 0, 12 ) }` );
	built.update( { x: - 10, y: 5, z: 20 } );
	assert.ok( built.group.children.some( c => c.visible ) );
	built.update( { x: 9000, y: 5, z: 20 } );
	assert.ok( built.group.children.every( c => ! c.visible ) );

} );

test( 'the sea keeps the snow off Norway\'s west coast, and nowhere else', async () => {

	const { snowLineAt } = await import( '../src/drive-app/city/place.js' ), winter = new Date( 2026, 11, 27 ), summer = new Date( 2026, 6, 1 );
	assert.ok( snowLineAt( 60.4, winter, 5.3 ) - 200 > 200, 'Bergen\'s quay is bare' );
	assert.equal( snowLineAt( 60.2, winter, 24.9 ), snowLineAt( 60.2, winter ), 'Helsinki has its winter' );
	assert.equal( snowLineAt( 60.4, summer, 5.3 ), snowLineAt( 60.4, summer ) );

} );
