// The squares past a built place's first, dressed as it is (src/drive-app/city/dress.js): what's
// particular to them. Run: npm run test:city-dress
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';

// (Pictures and the like, which Vite serves: only their address is asked for here.)
registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const { Group } = await import( 'three' );
const { rideIn } = await import( '../src/drive-app/city/dress.js' );
const { smashing, smashWith, startSmash } = await import( '../src/drive-app/city/smash.js' );
const { cityLights } = await import( '../src/drive-app/city/lighting.js' );

const thing = ( e, n, name = 'bin' ) => ( { e, n, y: 0, name, hide() {}, make: () => null } );

test( 'a square sees the ride in its own metres, and what it does to it is done to the ride', () => {

	const driver = { east: 1700, north: - 20, speed: 12, heading: 90, length: 4.6, active: true };
	const ride = rideIn( driver, 1500, - 100 );
	assert.deepEqual( [ ride.east, ride.north, ride.length ], [ 200, 80, 4.6 ] );
	ride.speed = 3;
	ride.east = 190;
	assert.deepEqual( [ driver.speed, driver.east ], [ 3, 1690 ] );
	// (What the Workshop's put on its front counts out there too.)
	driver.power = { loss: 0.1 };
	assert.equal( ride.power, driver.power );

} );

test( "a square's things to hit are its own, not the first square's", () => {

	const core = startSmash( new Group(), () => 0 );
	let outer;
	smashWith( null, () => { outer = startSmash( new Group(), () => 0 ); } );
	assert.equal( smashing(), core );
	smashWith( outer, () => smashing().add( thing( 5, 5 ) ) );
	assert.deepEqual( [ core.count, outer.count, smashing() === core ], [ 0, 1, true ] );
	assert.throws( () => smashWith( outer, () => { throw new Error( 'broken' ); } ) );
	assert.equal( smashing(), core );

} );

test( "what's put away again can't be hit, and what stays can", () => {

	const smash = startSmash( new Group(), () => 0 );
	smash.add( thing( 1, 1 ) );
	smash.kept = [];
	smash.add( thing( 2, 2, 'newsbox' ) );
	smash.add( thing( 40, 2, 'newsbox' ) );
	const near = smash.kept;
	smash.kept = null;
	smash.forget( near );
	assert.deepEqual( smash.near( 0, 0, 100 ).map( item => item.name ), [ 'bin' ] );
	assert.equal( smash.count, 1 );

} );

test( "a square's lamps join the city's lights and leave them", () => {

	const lamp = ( e, n ) => ( { e, n, heading: 0 } );
	const lights = cityLights( { lamps: [ lamp( 0, 0 ) ], shops: [], at: () => 0 } );
	const joined = lights.join( { lamps: [ lamp( 10, 0 ), lamp( 20, 0 ) ], at: () => 0, dx: 1500, dy: 0 } );
	assert.equal( lights.glowing.length, 2 );
	// (Its glows are in the square's own metres: they stand in its group.)
	assert.ok( Math.abs( joined.heads.geometry.attributes.position.getX( 0 ) ) < 20 );
	joined.leave();
	assert.deepEqual( lights.glowing, [ lights.heads ] );

} );
