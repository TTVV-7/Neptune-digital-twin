// What stands out from New York's old street fronts (src/drive-app/city/street-fronts.js: stoops.js, fire-escapes.js,
// cornices.js, front-canopies.js; laid out by front-walls.js): on the sidewalk's side of the kerb, on the right wall and in line with
// the door and windows drawn there, clear of the houses beside, and nowhere but in the parts of the world that ask for it.
// Run: npm run test:city-street-fronts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? () => ( { width: 10 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => ( t[ k ] = v, true ) } );
globalThis.document = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };
const { Matrix4, Raycaster, Vector3 } = await import( 'three' );
const { buildCity, roadGrid } = await import( '../src/drive-app/city/build.js' );
const { buildingTest } = await import( '../src/drive-app/city/district.js' );
const { whole } = await import( '../src/drive-app/city/slices.js' );
const { frontParts } = await import( '../src/drive-app/city/street-fronts.js' );
const { DOORS, ESCAPE_BAY, WALK_UP } = await import( '../src/drive-app/city/front-walls.js' );
const { furnishSquare } = await import( '../src/drive-app/city/dress.js' );
const { startSmash } = await import( '../src/drive-app/city/smash.js' );
const { Group } = await import( 'three' );
const { useFastRaycast } = await import( '../src/raycast.js' );

// Three streets running east, each with a row either side of it: brownstones, walk-ups, and big apartment houses. The front walls
// are 6 m back from the brownstones' kerb, 4 m from the others'. In dm; the ground falls 1 m in 50 toward the east.
const STYLES = [ 'brownstone', 'tenement', 'prewar', 'terrace' ], ROWS = [ [ - 1500, 0, 110, 65, 60 ], [ 0, 1, 170, 80, 40 ], [ 1500, 2, 420, 300, 40 ], [ 3000, 3, 90, 55, 60 ] ];
function town( region ) {

	const buildings = [], roads = [];
	for ( const [ n, style, high, wide, back ] of ROWS ) {

		roads.push( [ [ - 3000, n, 3000, n ], 10, 'minor', 0 ] );
		for ( const side of [ 1, - 1 ] ) for ( let e = - 2400; e + wide <= 2400; e += wide ) {

			const near = n + side * ( 50 + back ), far = near + side * 140, ring = side > 0 ? [ e, near, e + wide, near, e + wide, far, e, far ] : [ e, far, e + wide, far, e + wide, near, e, near ];
			buildings.push( [ ring, 0, high, '#8d5a48', style, 0, side > 0 ? 0 : 2 ] );

		}

	}
	const heights = new Float32Array( 81 * 81 );
	for ( let i = 0; i < heights.length; i ++ ) heights[ i ] = 20 - ( i % 81 ) * 10 / 50;
	return {
		id: 'place', name: 'Town', origin: [ 40.72, - 73.98 ], size: [ 800, 800 ], region, styles: STYLES, props: {}, landmarks: [], bridges: [], crosswalks: [], rails: [], roads, lanes: {}, buildings,
		ground: { columns: 81, rows: 81, spacing: 10, west: - 400, north: 400, kinds_names: [ 'land', 'sea', 'green', 'sand', 'lake' ], heights, kinds: new Uint8Array( 81 * 81 ) },
	};

}

const city = town( 'nyc' ), built = buildCity( city ), smash = startSmash( new Group(), built.heightAt );
// (Everything there is to knock over, for looking through.)
smash.kept = [];
const fronts = whole( frontParts( city, built.footprints, built.heightAt ) );
const onRoad = roadGrid( city ), inBuilding = buildingTest( built.footprints ), doors = built.footprints.filter( f => f.front?.door );
// Every copy of everything set out: [ its mesh, its shape's box's corners where they stand (east, up, north) ].
const m = new Matrix4(), copies = [];
for ( const { mesh, list, count, matrices } of fronts.cells ) if ( list ) for ( let i = 0; i < count; i ++ ) {

	m.fromArray( matrices, i * 16 );
	const shape = mesh.geometry, p = shape.attributes.position, sort = list[ i * 10 + 9 ], spots = [];
	// (Only what's seen of this sort of copy: front-kit.js.)
	for ( let k = 0; k < p.count; k ++ ) { const mask = shape.attributes.stone.array[ k * 2 + 1 ] % 128; if ( mask && ! ( mask >> sort & 1 ) ) continue; const v = new Vector3().fromBufferAttribute( p, k ).applyMatrix4( m ); spots.push( [ - v.x, v.y, v.z ] ); }
	copies.push( { mesh, spots, range: list, i } );

}

test( 'a street of brownstones has its steps, a street of walk-ups its fire escapes, the big houses their canopies', () => {

	assert.ok( fronts.count.stoops > 50, `${ fronts.count.stoops } flights of steps` );
	assert.ok( fronts.count.escapes > 40, `${ fronts.count.escapes } fire escapes` );
	assert.ok( fronts.count.canopies > 5, `${ fronts.count.canopies } canopies` );
	assert.ok( fronts.count.cornices > 500, `${ fronts.count.cornices } m of cornice` );
	// Not every one: no street has them all the same.
	assert.ok( fronts.count.escapes < built.footprints.filter( f => f.front?.style === 'tenement' ).length * 0.95 );

} );

test( 'nothing of it stands in the road, and steps leave a way past to the kerb', () => {

	for ( const { spots } of copies ) for ( const [ e, , n ] of spots ) assert.ok( ! onRoad( e, n, 0 ), `something at ${ e.toFixed( 1 ) }, ${ n.toFixed( 1 ) } is over the street` );
	for ( const f of doors ) { const { e, n, heading, out, kind } = f.front.door; if ( kind === 'high' ) assert.ok( ! onRoad( e + Math.sin( heading ) * ( out + 0.2 ), n + Math.cos( heading ) * ( out + 0.2 ), 1.4 ) ); }

} );

test( 'nothing goes into a house, its own or the next', () => {

	for ( const { spots } of copies ) for ( const [ e, y, n ] of spots ) {

		if ( ! inBuilding( e, n ) ) continue;
		// (A hand into the wall it's fixed to; or over the roof's edge, a ladder and a cornice.)
		const f = built.footprints.find( f => { const x = f.p.map( v => v.x ), z = f.p.map( v => v.y ); return e > Math.min( ...x ) && e < Math.max( ...x ) && n > Math.min( ...z ) && n < Math.max( ...z ); } );
		const deep = Math.min( ...[ f.p.map( v => v.y ) ].map( z => Math.min( n - Math.min( ...z ), Math.max( ...z ) - n ) ) );
		assert.ok( deep < 0.16 || y > f.eave, `${ deep.toFixed( 2 ) } m inside a ${ f.front?.style } at ${ e.toFixed( 1 ) }, ${ n.toFixed( 1 ) }` );

	}

} );

test( 'the steps come up to the door that is drawn on the wall', () => {

	// The door's tile on each brownstone's front, from the walls themselves: its middle and its sill.
	const walls = [];
	built.group.traverse( o => { if ( o.isMesh && o.geometry.attributes.cell ) walls.push( o.geometry.attributes ); } );
	const spec = DOORS.brownstone, middle = ( spec.door[ 0 ] + spec.door[ 1 ] ) / 2 / 3.6;
	let seen = 0;
	for ( const f of doors.filter( f => f.front.door.kind === 'high' && f.front.style === 'brownstone' ) ) {

		const { e, n, sill, heading } = f.front.door;
		let best = Infinity;
		for ( const { position: p, cell, facade } of walls ) for ( let i = 0; i < p.count; i += 6 ) {

			// (Two triangles: a, b, c and a, c, d. A ground floor laid with the door's tile, on this wall.)
			if ( facade.getZ( i ) !== spec.tile || cell.getY( i ) !== 0 || Math.abs( p.getZ( i ) - n ) > 0.05 ) continue;
			const x0 = - p.getX( i ), x1 = - p.getX( i + 1 ), u0 = cell.getX( i ), u1 = cell.getX( i + 1 );
			if ( e < Math.min( x0, x1 ) || e > Math.max( x0, x1 ) ) continue;
			const u = u0 + ( u1 - u0 ) * ( e - x0 ) / ( x1 - x0 ), y0 = p.getY( i ), y1 = p.getY( i + 2 );
			best = Math.min( best, Math.abs( ( ( u % 1 ) + 1 ) % 1 - middle ) * 3.6 );
			assert.ok( Math.abs( y0 + ( y1 - y0 ) * spec.sill - sill ) < 0.03, 'its sill is where the door is drawn' );

		}
		if ( best === Infinity ) continue;
		seen ++;
		assert.ok( best < 0.05, `the door's drawn ${ best.toFixed( 2 ) } m off` );
		// And there are steps there, their top at its sill.
		const steps = copies.find( c => Math.abs( c.range[ c.i * 10 ] - e ) < 1e-6 && Math.abs( c.range[ c.i * 10 + 2 ] - n ) < 1e-6 );
		assert.ok( steps, `steps at ${ e.toFixed( 1 ) }` );
		assert.ok( steps.spots.some( ( [ , y ] ) => Math.abs( y - sill ) < 0.03 ) );
		const rise = sill - built.heightAt( e, n ) - WALK_UP;
		assert.ok( rise > 0.8 && rise < 2, `${ rise.toFixed( 2 ) } m up` );
		assert.ok( Math.abs( Math.sin( heading ) ) < 0.01 );

	}

	assert.ok( seen > 40, `${ seen } doors looked at` );

} );

test( 'a fire escape hangs clear of the street, under the windows, and the wall leaves out its painted one there', () => {

	for ( const f of built.footprints.filter( f => f.front?.escape ) ) {

		const { base, first, up, floors, escape } = f.front;
		assert.ok( floors >= 4 && floors <= 7 );
		assert.ok( base + first > built.heightAt( f.p[ 0 ].x, f.p[ 0 ].y ) + 2.6 );
		assert.ok( Math.abs( base + first + up * ( floors - 1 ) - f.eave ) < 0.01, 'its floors are the wall\'s' );
		for ( const { s0, s1 } of escape ) assert.ok( s1 - s0 > 2.5 && s1 - s0 < 6.5 );

	}
	let bays = 0;
	built.group.traverse( o => { const a = o.geometry?.attributes; if ( a?.facade ) for ( let i = 0; i < a.facade.count; i += 6 ) if ( ( a.facade.getZ( i ) << 16 >> 16 ) === ESCAPE_BAY ) bays ++; } );
	assert.equal( bays, built.footprints.filter( f => f.front?.style === 'tenement' ).reduce( ( sum, f ) => sum + ( f.front.escape?.length ?? 0 ), 0 ) );

} );

test( 'bins, planters, fences and canopies are knocked over, and stand again', () => {

	const found = [];
	for ( let e = - 240; e < 240; e += 25 ) for ( const [ n ] of ROWS ) for ( const thing of smash.near( e, n / 10, 30 ) ) found.push( thing.name );
	for ( const name of [ 'areafence', 'cans', 'planterbox', 'tub', 'canopypole' ] ) assert.ok( found.includes( name ), name );

} );

test( 'only what is near is drawn, each once, the full shape close by and the plain one further off', () => {

	const spots = [ new Vector3( 0, 23, - 150 ), new Vector3( 120, 25, 0 ), new Vector3( - 200, 18, 150 ), new Vector3( 5000, 0, 0 ) ];
	for ( const eye of spots ) {

		fronts.update( eye );
		for ( const { mesh, far, list, count, matrices, range, near } of fronts.cells ) {

			if ( ! list ) continue;
			let fine = 0, plain = 0;
			for ( let i = 0; i < count; i ++ ) { const d = eye.distanceTo( new Vector3( matrices[ i * 16 + 12 ], matrices[ i * 16 + 13 ], matrices[ i * 16 + 14 ] ) ); if ( d < range ) if ( ! far || d < near ) fine ++; else plain ++; }
			assert.equal( mesh.count, fine );
			assert.equal( far?.count ?? 0, plain );
			assert.equal( mesh.visible, fine > 0 );

		}

	}
	// One that's been knocked over isn't, till it stands again.
	const things = smash.near( 0, - 150, 40 ).filter( thing => thing.name === 'areafence' );
	assert.ok( things.length > 3 );
	fronts.update( spots[ 0 ] );
	const total = () => fronts.cells.reduce( ( sum, cell ) => sum + ( cell.list ? cell.mesh.count + ( cell.far?.count ?? 0 ) : 0 ), 0 ), all = total();
	const cell = fronts.cells.find( cell => cell.list && cell.near === 28 );
	const i = [ ...cell.order ].find( i => spots[ 0 ].distanceTo( new Vector3().fromArray( cell.matrices, i * 16 + 12 ) ) < 20 );
	const item = smash.kept.find( item => item.e === cell.list[ i * 10 ] && item.n === cell.list[ i * 10 + 2 ] );
	item.hide( true );
	fronts.update( spots[ 0 ] );
	assert.equal( total(), all - 1 );
	item.hide( false );
	fronts.update( spots[ 0 ] );
	assert.equal( total(), all );

} );

test( 'the ground before the houses is paved, and grass and flower beds keep off it', () => {

	assert.ok( fronts.paving.length > 100 );
	const f = doors[ 10 ], { e, n, heading } = f.front.door;
	assert.ok( fronts.before( e + Math.sin( heading ), n + Math.cos( heading ) ) );
	assert.ok( ! fronts.before( e - Math.sin( heading ) * 3, n - Math.cos( heading ) * 3 ) );

} );

test( 'the paving is there to stand on: a car, and what is set out on it', () => {

	useFastRaycast( fronts.solid );
	const ray = new Raycaster( new Vector3(), new Vector3( 0, - 1, 0 ) ), top = ( e, n ) => { ray.ray.origin.set( - e, 200, n ); return ray.intersectObject( fronts.solid, true )[ 0 ]?.point.y - built.heightAt( e, n ); };
	let steps = 0;
	for ( const f of doors.slice( 0, 60 ) ) {

		const { e, n, heading } = f.front.door, x = Math.sin( heading ), y = Math.cos( heading ), on = [ e + x * 0.6, n + y * 0.6 ];
		assert.ok( fronts.paved( ...on ) );
		if ( top( ...on ) > 0.6 ) steps ++;
		// (Beside the door, clear of its steps.)
		const beside = [ on[ 0 ] + y * 2.2, on[ 1 ] - x * 2.2 ];
		if ( fronts.paved( ...beside ) ) assert.ok( Math.abs( top( ...beside ) - 0.342 ) < 0.03, `${ top( ...beside ) } up` );
		// (Nor out in the street.)
		assert.ok( ! fronts.paved( e + x * 9, n + y * 9 ) );

	}
	assert.ok( steps > 10 );

} );

test( 'a shop keeps its front: no steps over it', () => {

	const f = doors.find( f => f.front.door.kind === 'high' ), { e, n, heading } = f.front.door, out = [ Math.sin( heading ), Math.cos( heading ) ];
	const other = whole( frontParts( city, built.footprints, built.heightAt, { shops: [ { at: [ e, n ], out, right: [ - out[ 1 ], out[ 0 ] ], width: 4 } ] } ) );
	assert.equal( other.count.stoops, fronts.count.stoops - 1 );

} );

test( 'the squares past the first have them too, and put them away', async () => {

	const parent = new Group(), own = startSmash( new Group(), built.heightAt ), { warn, info } = console;
	// (Only what this is about: the square's other things have no models here, are left out, and say so.)
	console.warn = console.info = () => {};
	const work = { built: inBuilding, onWalk: null, roadsNear: onRoad, nearestRoad: () => null, nearestStreet: () => null, skip: null, net: null };
	const made = await furnishSquare( { city, footprints: built.footprints, at: built.heightAt, town: null }, { work, smash: own, yards: { carCells: [], paving: [] } }, { models: null, crowd: null, look: null, pause: async () => true, parent } );
	Object.assign( console, { warn, info } );
	assert.deepEqual( made.fronts.count, fronts.count );
	assert.ok( made.fronts.solid && own.count > 100 );
	made.fronts.update( new Vector3( 0, 23, - 150 ) );
	let drawn = 0;
	parent.traverse( o => { if ( o.isInstancedMesh && o.visible ) drawn ++; } );
	assert.ok( drawn > 3 && drawn < 14, `${ drawn } drawn` );
	made.dispose();
	assert.equal( own.count, 0 );
	assert.equal( parent.children.length, 0 );

} );

test( 'anywhere else has none, and its walls are as they were', () => {

	for ( const region of [ 'us', 'eu', 'any' ] ) {

		const elsewhere = town( region ), there = buildCity( elsewhere );
		assert.ok( there.footprints.every( f => ! f.front ) );
		assert.equal( whole( frontParts( elsewhere, there.footprints, there.heightAt ) ), null );

	}

} );
