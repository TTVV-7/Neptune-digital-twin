// The halls a car can drive into (src/drive-app/city/halls.js) and the people in them (commuters.js).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { Group, PerspectiveCamera, Scene, Color, Vector3 } from 'three';
import { hallLevel, halls, hallsLight, insideOf, isHall, openHall, updateHalls } from '../src/drive-app/city/halls.js';
import { commuters, hasCommuters } from '../src/drive-app/city/commuters.js';
import { inSeaHole, seaHole } from '../src/drive-app/city/sea-hole.js';
import { ICON_PLACES } from '../src/drive-app/city/icon-places.js';

const HALL = 'grand-central-hall', WHITE = 'oculus-hall', TRAINS = 'moynihan-hall';
// The same numbers every time.
const dice = ( seed = 7 ) => () => { seed = ( seed * 16807 ) % 2147483647; return seed / 2147483647; };

describe( 'Halls to drive into', () => {

	it( 'has its model and its spot on the map', () => {

		for ( const id of [ HALL, WHITE, TRAINS ] ) {

			assert.ok( isHall( id ) && hasCommuters( id ) );
			assert.ok( ICON_PLACES.some( place => place.id === id ) );
			assert.ok( existsSync( new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url ) ) );
			assert.ok( readFileSync( new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url ) ).length < 700000 );

		}

	} );

	it( 'knows how far in a spot is, from the nearest door', () => {

		assert.equal( insideOf( HALL, - 58, 0, 0 ), - 1, 'out on 42nd Street' );
		assert.ok( Math.abs( insideOf( HALL, - 41.5, 0, 0 ) - 10 ) < 0.01 );
		assert.ok( insideOf( HALL, 13.5, 0, 0 ) > 50, 'the middle of the hall' );
		assert.ok( Math.abs( insideOf( HALL, 13.5, 0, - 50 ) - 10.5 ) < 0.01, 'the way out to Vanderbilt Avenue' );
		assert.equal( insideOf( HALL, 13.5, 0, - 64 ), - 1, 'out on Vanderbilt Avenue' );
		assert.equal( insideOf( HALL, 13.5, 60, 0 ), - 1, 'over the roof' );
		assert.equal( insideOf( WHITE, 60, 8, 0 ), - 1, 'out on Greenwich Street' );
		assert.ok( insideOf( WHITE, 40, 8, 0 ) > 11, 'the head of the ramp' );
		assert.ok( insideOf( WHITE, 0, 0.5, 0 ) > 50, 'the marble floor' );

	} );

	it( 'a way through it all joins up, door to door', () => {

		const way = [ [ - 51, 0 ], [ 0, 0 ], [ 3, - 14 ], [ 13.5, - 20 ], [ 13.5, - 60 ] ];
		for ( let i = 0; i + 1 < way.length; i ++ ) for ( let t = 0; t <= 1; t += 0.02 ) {

			const [ x, z ] = [ 0, 1 ].map( k => way[ i ][ k ] + ( way[ i + 1 ][ k ] - way[ i ][ k ] ) * t );
			assert.ok( insideOf( HALL, x, 0.5, z ) >= 0, `${ x.toFixed( 1 ) },${ z.toFixed( 1 ) }` );

		}

	} );

	// (Before any of them has been driven into: nobody's told again after that.)
	it( 'says once that its doors are open, to who drives past one down in the street', () => {

		for ( const [ id, x, z, up ] of [ [ HALL, - 80, 3, 0 ], [ WHITE, 75, 0, 8 ], [ TRAINS, 80, - 10, 0 ] ] ) {

			const scene = new Scene(), camera = new PerspectiveCamera(), model = new Group();
			scene.add( model );
			openHall( model, id );
			const past = ( dx, dy, speed = 8 ) => updateHalls( 0.016, { scene, camera, ride: { east: - ( x + dx ), north: z, y: hallLevel( id ) + up + dy, heading: 0, speed } } );
			assert.equal( past( Math.sign( x ) * 40, 0 ), null, `${ id }: too far off` );
			assert.equal( past( 0, 8 ), null, `${ id }: from the road over it` );
			assert.equal( past( 0, 0, 0 ), null, `${ id }: not under way yet` );
			assert.match( past( 0, 0 ), /drive in/, id );
			assert.equal( past( 0, 0 ), null, `${ id }: said already` );
			scene.remove( model );
			updateHalls( 0.016, { scene, camera } );

		}

	} );

	it( 'draws the hall only from close by, and lights the ride in it by lamps', () => {

		const scene = new Scene(), camera = new PerspectiveCamera(), model = new Group();
		scene.add( model );
		openHall( model, HALL );
		const lights = { sun: { intensity: 2 }, hemisphere: { intensity: 0.75, color: new Color( 0x88aaff ) } };
		scene.environmentIntensity = 0.55;
		const y = hallLevel( HALL );
		// (Its own axes are the scene's here: x along, z to the right.)
		camera.position.set( - 60, y + 2, 0 );
		updateHalls( 0.016, { scene, camera, ride: { east: 60, north: 0, y, heading: 90 } } );
		assert.equal( model.visible, true );
		assert.deepEqual( [ halls.eye, halls.ride ], [ 0, 0 ] );
		hallsLight( { lights, scene, night: 0 } );
		assert.equal( lights.hemisphere.intensity, 0.75, 'nothing changes in the street' );
		camera.position.set( 8, y + 2, 0 );
		updateHalls( 0.016, { scene, camera, ride: { east: - 13, north: 0, y, heading: 90 } } );
		assert.deepEqual( [ halls.eye, halls.ride ], [ 1, 1 ] );
		hallsLight( { lights, scene, night: 0 } );
		assert.ok( lights.hemisphere.intensity > 1.2 && scene.environmentIntensity < 0.4 );
		camera.position.set( - 400, 30, 0 );
		updateHalls( 0.016, { scene, camera } );
		assert.equal( model.visible, false );
		scene.remove( model );
		updateHalls( 0.016, { scene, camera } );

	} );

	it( 'keeps the sea out of the one that is lower than it', () => {

		const scene = new Scene(), camera = new PerspectiveCamera(), model = new Group();
		model.position.set( - 300, 3, 120 );
		model.rotation.y = 0.6;
		scene.add( model );
		openHall( model, WHITE );
		scene.updateMatrixWorld( true );
		const at = ( x, z ) => { const p = model.localToWorld( new Vector3( x, 0, z ) ); return inSeaHole( p.x, p.z ); };
		assert.equal( at( 0, 0 ), false, 'the sea is everywhere till the hall is drawn' );
		camera.position.set( - 280, 5, 100 );
		updateHalls( 0.016, { scene, camera } );
		for ( const [ x, z, inside ] of [ [ 0, 0, true ], [ 42, 5, true ], [ - 42, - 12, true ], [ 20, 19, true ], [ 45, 0, false ], [ 0, 22, false ] ] ) assert.equal( at( x, z ), inside, `${ x },${ z }` );
		camera.position.set( 500, 5, 100 );
		updateHalls( 0.016, { scene, camera } );
		assert.equal( at( 0, 0 ), false, 'far off' );
		assert.equal( seaHole.size.value.x, 0 );
		scene.remove( model );
		updateHalls( 0.016, { scene, camera } );

	} );

} );

describe( 'The people in the hall', () => {

	const solid = ( x, z ) => {

		// The desk in the middle, and the two flights of stairs to the balconies.
		if ( Math.hypot( x - 13.5, z ) < 3.4 ) return 'the desk';
		if ( Math.abs( z ) > 25 && Math.abs( z ) < 35 && Math.abs( x - 13.5 ) > 6.2 && Math.abs( x - 13.5 ) < 10 ) return 'a stair';
		return null;

	};
	// The white hall's posts, and its ramps' sides.
	const foot = x => 2 + 15.6 * Math.max( 0, 1 - x * x / 3080 ) ** 0.45;
	const white = ( x, z, up ) => {

		const far = Math.abs( x ), off = Math.abs( z );
		if ( up < 7 && far < 42 && off > foot( x ) - 3.6 && off < foot( x ) - 3.2 && Math.abs( ( x + 50.5 + 1.295 ) % 2.59 - 1.295 ) < 0.2 ) return 'a post';
		if ( far > 15.5 && far < 40 && Math.abs( off - 4.4 ) < 0.3 ) return 'a side of a ramp';
		if ( up > 7 && off > 4.6 && far < 34.9 ) return 'the air off a balcony';
		if ( far > 49.5 && far < 52.5 && off > 3.7 ) return 'the wall by a door';
		return null;

	};

	it( 'in the white hall too, down its ramps and along its balconies', () => {

		const { folk, step } = commuters( WHITE, 80, dice( 5 ) ), off = new Map();
		let looks = 0, low = 0, high = 0, steep = 0;
		for ( let t = 0; t < 300; t += 0.1 ) {

			const before = folk.map( who => [ who.up, who.x, who.z ] );
			step( 0.1 );
			for ( const [ i, { x, z, up } ] of folk.entries() ) {

				looks ++;
				if ( up < 0.1 ) low ++; else if ( up > 7.9 ) high ++;
				const what = white( x, z, up ), [ was, wx, wz ] = before[ i ];
				if ( what ) off.set( what, ( off.get( what ) ?? 0 ) + 1 );
				if ( Math.hypot( x - wx, z - wz ) < 1 ) steep = Math.max( steep, Math.abs( up - was ) );

			}

		}

		const bad = [ ...off.values() ].reduce( ( a, b ) => a + b, 0 );
		assert.ok( bad / looks < 0.004, JSON.stringify( [ ...off, looks ] ) );
		assert.ok( low / looks > 0.4 && high / looks > 0.08, `${ ( low / looks ).toFixed( 2 ) } on the floor, ${ ( high / looks ).toFixed( 2 ) } up at the street` );
		assert.ok( steep < 0.2, `one went ${ steep.toFixed( 2 ) } m up or down in a tenth of a second` );

	} );

	it( 'walk about for five minutes without going through anything', () => {

		const { folk, step } = commuters( HALL, 60, dice() ), off = new Map();
		let looks = 0;
		for ( let t = 0; t < 300; t += 0.1 ) {

			step( 0.1 );
			for ( const { x, z } of folk ) {

				looks ++;
				const what = solid( x, z );
				if ( what ) off.set( what, ( off.get( what ) ?? 0 ) + 1 );
				else if ( insideOf( HALL, x, 0.5, z ) < 0 && x > - 50 && z > - 60 && x < 33.6 && Math.abs( z ) < 42 ) off.set( `the walls at ${ Math.round( x ) },${ Math.round( z ) }`, 1 );
				assert.ok( Number.isFinite( x + z ) );

			}

		}

		const bad = [ ...off.values() ].reduce( ( a, b ) => a + b, 0 );
		assert.ok( bad / looks < 0.002, JSON.stringify( [ ...off ] ) );

	} );

	it( 'in the train hall, down its moving stairs and round them', () => {

		const { folk, step } = commuters( TRAINS, 90, dice( 3 ) ), off = new Map();
		const wells = [ - 25.4, - 8.1, 9.1, 26.4 ].flatMap( x => [ - 6.6, 19.2 ].map( z => [ x, z ] ) );
		let looks = 0, down = 0;
		for ( let t = 0; t < 300; t += 0.1 ) {

			step( 0.1 );
			for ( const { x, z, up } of folk ) {

				looks ++;
				if ( up < - 0.5 ) down ++;
				const by = wells.find( ( [ a, b ] ) => Math.abs( x - a ) < 4.8 && Math.abs( Math.abs( z - b ) - 1.45 ) < 0.2 );
				const what = by ? 'a rail' : up < - 4.2 ? 'too far down' : Math.abs( x ) > 38 && Math.abs( x ) < 57 && Math.abs( z - 6.2 ) > 5.9 ? 'a wall' : null;
				if ( what ) off.set( what, ( off.get( what ) ?? 0 ) + 1 );

			}

		}

		const bad = [ ...off.values() ].reduce( ( a, b ) => a + b, 0 );
		assert.ok( bad / looks < 0.004, JSON.stringify( [ ...off, looks ] ) );
		assert.ok( down / looks > 0.01 && down / looks < 0.2, `${ ( down / looks ).toFixed( 3 ) } on the stairs` );

	} );

	it( 'some of them stand, most of them walk, at a walk', () => {

		const { folk, step } = commuters( HALL, 150, dice( 11 ) );
		for ( let t = 0; t < 60; t += 0.1 ) step( 0.1 );
		const standing = folk.filter( who => who.speed < 0.3 ).length;
		assert.ok( standing > 15 && standing < 90, `${ standing } stand` );
		assert.ok( folk.filter( who => who.speed > 2.6 ).length < 12 );

	} );

	it( 'step out of a car\'s way on a ramp, to whichever side there is room, and leave it be from over or under it', () => {

		const { folk, step } = commuters( WHITE, 170, dice( 31 ) ), car = { x: 47, z: 2.2, dx: - 1, dz: 0, long: 2.3, wide: 0.95, speed: 6, up: 8 };
		for ( let t = 0; t < 7; t += 1 / 30 ) {

			car.x -= car.speed / 30;
			car.up = car.x > 40 ? 8 : Math.max( 0, ( car.x - 15 ) / 25 * 8 );
			step( 1 / 30, car );
			for ( const who of folk ) if ( Math.abs( who.up - car.up ) < 1.2 ) assert.ok( Math.abs( who.x - car.x ) >= car.long || Math.abs( who.z - car.z ) >= car.wide, `at ${ who.x.toFixed( 1 ) },${ who.z.toFixed( 1 ) }` );

		}

	} );

	it( 'step out of a car\'s way, and none ends up in it', () => {

		const { folk, step } = commuters( HALL, 150, dice( 23 ) ), car = { x: - 50, z: 0, dx: 1, dz: 0, long: 2.3, wide: 0.95, speed: 9 };
		for ( let t = 0; t < 7; t += 1 / 30 ) {

			car.x += car.speed / 30;
			step( 1 / 30, car );
			const hit = folk.find( who => Math.abs( who.x - car.x ) < car.long && Math.abs( who.z - car.z ) < car.wide );
			assert.ok( ! hit, hit && `at ${ hit.x.toFixed( 1 ) },${ hit.z.toFixed( 1 ) }` );

		}

	} );

} );
