// What a real city's streets have of their own (street-character.js): canopies over the shops, lamp posts by quarter,
// trolleybus wires, brick underfoot. Run: npm run test:city-streets-own
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Group, Vector2 } from 'three';

const { CHARACTER, characterOf, loadCharacter } = await import( '../src/drive-app/city/street-character.js' );
const { buildCanopies, planCanopies } = await import( '../src/drive-app/city/canopies.js' );
const { isLamp, lampFor, lampParts, TOPS } = await import( '../src/drive-app/city/lamp-posts.js' );
const { buildTrolleyWires } = await import( '../src/drive-app/city/trolley-wires.js' );
const { kindOf, laidUniforms, setLaid } = await import( '../src/drive-app/city/laid-streets.js' );
const { REGIONS } = await import( '../src/drive-app/city/regions.js' );

const vancouver = { region: 'vancouver', origin: [ 49.2827, - 123.1207 ] };
await loadCharacter( 'vancouver' );
const own = characterOf( vancouver ), spot = ( lat, lon ) => [ ( lon + 123.1207 ) * 111195 * Math.cos( 49.2827 * Math.PI / 180 ), ( lat - 49.2827 ) * 111195 ];

test( 'every city named is a region, and every lamp named is one there is', () => {

	for ( const [ name, { lamp, areas = [] } ] of Object.entries( CHARACTER ) ) {

		assert.ok( REGIONS[ name ], name );
		for ( const post of [ lamp, ...areas.map( area => area.lamp ) ] ) if ( post && post !== 'lamp' ) {

			for ( const [ e, n ] of [ [ 0, 0 ], [ 170, 0 ], [ 330, 0 ] ] ) assert.ok( lampParts( lampFor( post, e, n ) )?.length, post );
			assert.ok( isLamp( post ) );

		}

	}

	for ( const name of [ 'lamp_cobra', 'lamp_crook' ] ) assert.ok( lampParts( name ) );

} );

test( 'a lamp post stands on the ground, no taller than a real one, its light where it says', () => {

	for ( const name of [ 'lamp_banner', 'lamp_globes', 'lamp_dragon', 'lamp_acorn', 'lamp_cobra', 'lamp_crook', 'lamp_dome', 'lamp_dome_red', 'lamp_lantern', 'lamp_crown', 'lamp_gracia', 'lamp_venice', 'lamp_berlin', 'lamp_three' ] ) {

		const { geometry } = lampParts( name )[ 0 ];
		geometry.computeBoundingBox();
		const { min, max } = geometry.boundingBox;
		assert.ok( Math.abs( min.y ) < 0.05 && max.y > 3.5 && max.y < 9, `${ name } ${ min.y } to ${ max.y }` );
		assert.ok( ( TOPS[ name ] ?? 8.25 ) < max.y + 0.05, name );
		assert.ok( geometry.attributes.position.count < 9000, `${ name } ${ geometry.attributes.position.count }` );

	}

} );

test( 'each quarter has its own', () => {

	assert.equal( own.lampAt( ...spot( 49.2842, - 123.1080 ) ), 'lamp_globes' );
	assert.equal( own.lampAt( ...spot( 49.2805, - 123.1000 ) ), 'lamp_dragon' );
	// (The North Shore's villages, each at a shop of its own.)
	for ( const [ lat, lon, lamp ] of [ [ 49.3372, - 123.1015, 'lamp_dome_red' ], [ 49.3283, - 122.9500, 'lamp_dome' ], [ 49.32525, - 123.14298, 'lamp_lantern' ], [ 49.32803, - 123.1547, 'lamp_banner' ], [ 49.33450, - 123.1850, 'lamp_acorn' ], [ 49.3205, - 123.0725, 'lamp_banner' ] ] ) assert.equal( own.lampAt( ...spot( lat, lon ) ), lamp, `${ lat },${ lon }` );
	assert.equal( own.lampAt( ...spot( 49.2830, - 123.1207 ) ), 'lamp_banner' );
	assert.equal( own.lampAt( ...spot( 49.2400, - 123.1000 ) ), 'lamp' );
	assert.equal( characterOf( { region: 'jp', origin: [ 35.68, 139.76 ] } ), null );
	assert.equal( characterOf( {} ), null );

} );

// A wall 30 m long facing south, with shops all along it but one gap.
const wall = ( e, n, long = 30 ) => ( { p: [ new Vector2( e, n ), new Vector2( e + long, n ), new Vector2( e + long, n + 15 ), new Vector2( e, n + 15 ) ], ccw: true, foot: 0, low: 0, top: 20 } );
const fronts = f => [ [ 0.5, 5 ], [ 5.1, 10 ], [ 10.1, 15 ], [ 22, 27 ] ].map( ( [ t0, t1 ] ) => ( { f, j: 0, t0, t1, tall: 20, out: [ 0, - 1 ], right: [ 1, 0 ], g: 0 } ) );

test( 'canopies run over the shops, not past the wall, and out from it', () => {

	let walls = 0, with_ = 0;
	for ( let i = 0; i < 200; i ++ ) {

		const f = wall( ( i % 40 ) * 7.3, Math.floor( i / 40 ) * 31 ), list = fronts( f ), runs = planCanopies( list, own );
		walls ++;
		if ( ! runs.length ) { assert.ok( list.every( front => ! front.canopy ) ); continue; }
		with_ ++;
		assert.equal( runs.length, 2 );
		for ( const { e, n, right, long, y } of runs ) {

			assert.ok( e > f.p[ 0 ].x && e + right[ 0 ] * long < f.p[ 1 ].x && n === f.p[ 0 ].y && y > 3.56 && y < 4 );

		}

	}

	assert.ok( with_ / walls > 0.5 && with_ / walls < 0.85, `${ with_ } of ${ walls }` );
	assert.deepEqual( planCanopies( fronts( wall( 0, 0 ) ), null ), [] );

} );

test( 'canopies are left out where they would hang over a road', () => {

	const runs = [ { e: 0, n: 0, right: [ 1, 0 ], out: [ 0, - 1 ], long: 15, y: 3.7, solid: false, hex: 0 } ];
	const group = new Group(), squares = [];
	assert.equal( buildCanopies( runs, group, squares, { hangs: ( e, n ) => n < - 1 } ), 0 );
	assert.equal( buildCanopies( runs, group, squares, { hangs: ( e, n ) => n < - 1.8 } ), 10 );
	assert.equal( buildCanopies( runs, group, squares ), 10 );
	assert.ok( squares.length && squares.every( cell => cell.range > 100 ) );

} );

test( 'a city can have deeper ones, as far as there is room for', () => {

	const list = [];
	for ( let i = 0; i < 40; i ++ ) list.push( ...planCanopies( fronts( wall( i * 47, 0 ) ), characterOf( { region: 'sydney', origin: [ - 33.8845, 151.2270 ] } ) ) );
	assert.ok( list.length > 50 && list.every( run => run.reach === 2.9 && run.solid ), `${ list.length }` );
	// (How far out each comes: the furthest its copies reach.)
	const reach = hangs => {

		const group = new Group(), bays = buildCanopies( [ { e: 0, n: 0, right: [ 1, 0 ], out: [ 0, - 1 ], long: 15, y: 3.7, solid: true, hex: 0, reach: 2.9 } ], group, [], { hangs } ), box = new Box3();
		group.traverse( o => { if ( o.isInstancedMesh ) { o.computeBoundingBox(); box.union( o.boundingBox ); } else if ( o.isMesh ) box.expandByObject( o ); } );
		return [ bays, box.max.z - box.min.z ];

	};
	const [ all, far ] = reach( () => false ), [ some, less ] = reach( ( e, n ) => n < - 2.4 ), [ none ] = reach( ( e, n ) => n < - 1 );
	assert.ok( all === 10 && some === 10 && none === 0, `${ all }, ${ some }, ${ none }` );
	assert.ok( far > 2.6 && far < 3.1 && less > 1.6 && less < 2.1, `${ far } m, ${ less } m by the kerb` );

} );

test( 'trolley wires follow the streets that have them, and only those', () => {

	const [ e, n ] = spot( 49.2830, - 123.1207 ), nearby = own.trolley.filter( line => Math.hypot( line[ 0 ] - e, line[ 1 ] - n ) < 1500 );
	assert.ok( nearby.length > 5 );
	const line = [ 0, 0, 200, 0 ], road = pts => pts.map( v => v * 10 ), group = new Group(), squares = [];
	const roads = [ [ road( [ 0, 3, 200, 3 ] ), 14, 'major' ], [ road( [ 100, - 80, 100, 80 ] ), 14, 'major' ], [ road( [ 0, 60, 200, 60 ] ), 14, 'major' ], [ road( [ 0, 1, 200, 1 ] ), 3, 'path' ] ];
	const { wires, posts } = buildTrolleyWires( [ line ], roads, () => 5, group, squares );
	assert.equal( wires, 200 );
	assert.equal( posts, 12 );
	for ( const { mesh } of squares ) if ( mesh.isLineSegments ) for ( let i = 0, p = mesh.geometry.attributes.position; i < p.count; i ++ ) assert.ok( p.getY( i ) > 10 && p.getY( i ) < 13 && Math.abs( p.getZ( i ) - 3 ) < 9 );
	assert.deepEqual( buildTrolleyWires( [], roads, () => 0, group, squares ), { wires: 0, posts: 0 } );

} );

test( 'brick where it is laid, and nothing left of it in the next city', () => {

	setLaid( own );
	assert.ok( laidUniforms.laidCount.value > 5 );
	const [ e, n ] = spot( 49.28432, - 123.10881 ), way = laidUniforms.laidWays.value[ 0 ];
	assert.ok( Math.hypot( way.z + e, way.w - n ) < 1 );
	setLaid( null );
	assert.equal( laidUniforms.laidCount.value, 0 );
	// A whole city's own (Rio's stones, Buenos Aires' tiles), and none in the next.
	setLaid( { paving: 'mosaic' } );
	assert.equal( laidUniforms.laidCity.value, kindOf( 'mosaic' ) );
	setLaid( null );
	assert.equal( laidUniforms.laidCity.value, 0 );

} );
