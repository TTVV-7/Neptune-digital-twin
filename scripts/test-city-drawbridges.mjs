// City Drive's bridges that open (src/drive-app/city/drawbridges-plan.js, drawbridges.js): npm run test:city-drawbridges
import assert from 'node:assert/strict';
import test from 'node:test';
import { isDutch, planDrawbridges } from '../src/drive-app/city/drawbridges-plan.js';
import { buildDrawbridges } from '../src/drive-app/city/drawbridges.js';

const line = ( y0, y1, tags, x = 0 ) => [ 2, [ [ x, y0 ], [ x, y1 ] ], { class: 'movable', source_tags: JSON.stringify( { bridge: 'movable', ...tags } ) } ];
const road = ( width, kind = 'residential', x = 0, high = 20 ) => [ [ x * 10, - 600, x * 10, 600 ], width, kind, [ high, high ] ];
const plan = ( features, roads, more ) => planDrawbridges( features, { half: 500, roads, dutch: true, ...more } );

test( 'a narrow street over a Dutch canal gets a balance beam, as wide as its road and footways', () => {

	const got = plan( [ line( - 4, 4, { highway: 'residential' } ), line( - 4, 4, { highway: 'footway' }, 4 ) ], [ road( 5 ), road( 2, 'path', 4 ) ] );
	assert.equal( got.length, 1 );
	const [ kind, e, , high, , long, wide ] = got[ 0 ];
	assert.deepEqual( [ kind, high, long, wide ], [ 'beam', 20, 80, 75 ] );
	assert.equal( e, 13 );	// (Its middle's between the road's far side and the footway's.)

} );

test( 'one cut by a tile\'s edge is one bridge', () => assert.equal( plan( [ line( - 5, 0, { highway: 'residential' } ), line( 0, 5, { highway: 'residential' } ) ], [ road( 5 ) ] )[ 0 ][ 5 ], 100 ) );

test( 'swing and lift bridges, railways, and big roads have none', () => {

	for ( const tags of [ { highway: 'residential', 'bridge:movable': 'swing' }, { railway: 'rail' }, { highway: 'primary' } ] ) assert.equal( plan( [ line( - 4, 4, tags ) ], [ road( 6 ) ] ).length, 0 );
	// (Nor one with no deck in the game.)
	assert.equal( plan( [ line( - 4, 4, { highway: 'residential' } ) ], [ road( 6 ).slice( 0, 3 ) ] ).length, 0 );

} );

test( 'elsewhere only one that says it is; a wide one has its bridge tender\'s houses, over water only', () => {

	assert.ok( isDutch( 52.37, 4.9 ) && ! isDutch( 41.88, - 87.63 ) );
	assert.equal( plan( [ line( - 4, 4, { highway: 'residential' } ) ], [ road( 6 ) ], { dutch: false } ).length, 0 );
	assert.equal( plan( [ line( - 4, 4, { highway: 'residential', 'bridge:movable': 'drawbridge' } ) ], [ road( 6 ) ], { dutch: false } )[ 0 ][ 0 ], 'beam' );
	const wide = [ line( - 30, 30, { highway: 'primary', 'bridge:movable': 'bascule' } ) ], houses = plan( wide, [ road( 16, 'primary' ) ], { dutch: false } );
	assert.deepEqual( [ houses[ 0 ][ 0 ], houses[ 0 ][ 8 ] ], [ 'houses', 15 ] );
	assert.equal( plan( wide, [ road( 16, 'primary' ) ], { dutch: false, wet: () => false } ).length, 0 );
	// (Its ends over land: nearer its middle.)
	assert.deepEqual( plan( wide, [ road( 16, 'primary' ) ], { dutch: false, wet: ( x, y ) => Math.abs( y ) < 26 } )[ 0 ].slice( 8 ), [ 15, 480 ] );

} );

test( 'a wide bridge\'s carriageways and footways are one bridge', () => {

	const at = [ - 18, - 8, 8, 18 ], got = plan( at.map( x => line( - 30, 30, { highway: Math.abs( x ) > 10 ? 'footway' : 'primary' }, x ) ), at.map( x => road( Math.abs( x ) > 10 ? 3 : 10, Math.abs( x ) > 10 ? 'path' : 'primary', x ) ) );
	assert.deepEqual( got.map( row => row[ 6 ] ), [ 390 ] );
	// (Footways marked so all the way across, as Fremont's in Seattle, make the part that lifts no longer.)
	const fremont = plan( [ line( - 80, 80, { highway: 'footway' }, 12 ), line( - 24, 24, { highway: 'secondary', 'bridge:movable': 'bascule' } ) ], [ road( 14, 'secondary' ), road( 3, 'path', 12 ) ] );
	assert.deepEqual( [ fremont.length, fremont[ 0 ][ 0 ], fremont[ 0 ][ 5 ] ], [ 1, 'houses', 480 ] );

} );

test( 'what is drawn leaves the way through clear, and stays light', () => {

	const group = buildDrawbridges( [ [ 'beam', 0, 0, 20, 0, 80, 60, 1 ], [ 'beam', 1000, 0, 20, 70, 200, 60, 2 ], [ 'houses', 0, 3000, 60, 0, 600, 160, 3, 15 ] ] );
	let points = 0, low = 0;
	for ( const mesh of group.children ) {

		const at = mesh.geometry.attributes.position;
		points += at.count;
		// (The first: along the north, its middle at 0; nothing but the joint between 0.2 and 4 m over its deck.)
		for ( let i = 0; i < at.count; i ++ ) if ( Math.abs( at.getX( i ) ) < 2.4 && Math.abs( at.getZ( i ) ) < 20 && at.getY( i ) > 2.2 && at.getY( i ) < 6 ) low ++;

	}
	assert.equal( low, 0 );
	assert.ok( points < 12000, `${ points } points` );

} );
