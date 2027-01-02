// The halls a car can drive into (src/drive-app/city/halls.js) and the people in them (commuters.js).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { Group, PerspectiveCamera, Scene, Color, Vector3 } from 'three';
import { hallLevel, halls, hallsLight, insideOf, isHall, openHall, updateHalls } from '../src/drive-app/city/halls.js';
import { arenaGame } from '../src/drive-app/city/hall-arena.js';
import { COURT, courtThings } from '../src/drive-app/city/court-kit.js';
import { EXHIBITS, exhibits } from '../src/drive-app/city/museum-kit.js';
import { commuters, hasCommuters } from '../src/drive-app/city/commuters.js';
import { inSeaHole, seaHole } from '../src/drive-app/city/sea-hole.js';
import { STAIRS } from '../src/drive-app/city/icon-art.js';
import { ICON_PLACES, inYard, onBare } from '../src/drive-app/city/icon-places.js';

const HALL = 'grand-central-hall', WHITE = 'oculus-hall', TRAINS = 'moynihan-hall', BONES = 'dinosaur-hall', WHALE = 'whale-hall', ARENA = 'garden-hall', GREAT = 'met-hall', TEMPLE = 'dendur-hall';
// The same numbers every time.
const dice = ( seed = 7 ) => () => { seed = ( seed * 16807 ) % 2147483647; return seed / 2147483647; };

describe( 'Halls to drive into', () => {

	it( 'has its model and its spot on the map', () => {

		for ( const id of [ HALL, WHITE, TRAINS, BONES, WHALE, ARENA, GREAT, TEMPLE ] ) {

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

		// (The museum's two halls are one building: either will do.)
		for ( const [ ids, ...ways ] of [
			[ [ HALL ], [ [ - 51, 0 ], [ 0, 0 ], [ 3, - 14 ], [ 13.5, - 20 ], [ 13.5, - 60 ] ] ],
			[ [ BONES, WHALE ], [ [ 102, - 14.5 ], [ 95, - 14.5 ], [ 91, - 7.5 ], [ 68, - 7.5 ], [ 62, - 14.5 ], [ 53, - 14.5 ], [ 48, - 7 ], [ 40, - 26 ], [ 40, - 54 ] ], [ [ 48, - 7 ], [ 20, - 4 ], [ 20, 15 ], [ 12, 32 ], [ - 6.5, 58 ], [ - 6.5, 100 ] ] ],
			[ [ GREAT, TEMPLE ], [ [ 0.2, 0 ], [ - 53, 0 ] ], [ [ 0.2, 0 ], [ - 11.6, 6 ], [ - 11.6, 61 ] ], [ [ - 11.6, 0 ], [ - 11.6, - 106 ], [ - 40, - 106 ], [ - 44, - 127 ], [ - 40, - 147 ] ] ],
			[ [ ARENA ], [ [ 0, - 75 ], [ 0, 0 ], [ 63, 0 ] ], [ [ - 63, 0 ], [ 0, 0 ], [ 8, 14 ] ] ],
		] ) for ( const way of ways ) for ( let i = 0; i + 1 < way.length; i ++ ) for ( let t = 0; t <= 1; t += 0.02 ) {

			const [ x, z ] = [ 0, 1 ].map( k => way[ i ][ k ] + ( way[ i + 1 ][ k ] - way[ i ][ k ] ) * t );
			assert.ok( ids.some( id => insideOf( id, x, 0.5, z ) >= 0 ), `${ ids[ 0 ] } ${ x.toFixed( 1 ) },${ z.toFixed( 1 ) }` );

		}

	} );

	// (Before any of them has been driven into: nobody's told again after that.)
	it( 'says once that its doors are open, to who drives past one down in the street', () => {

		for ( const [ id, x, z, up ] of [ [ HALL, - 80, 3, 0 ], [ WHITE, 75, 0, 8 ], [ TRAINS, 80, - 10, 0 ], [ BONES, 125, - 30, - 2.4 ], [ WHALE, 5, 125, 0 ] ] ) {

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

	it( 'is dry, but in the street\'s own light, under the glass round the planets', () => {

		const scene = new Scene(), camera = new PerspectiveCamera(), model = new Group(), y = hallLevel( BONES );
		scene.add( model );
		openHall( model, BONES );
		for ( const [ x, z, dry, dark ] of [ [ 40, - 70, true, false ], [ 40, - 14, false, true ], [ 40, - 110, false, false ] ] ) {

			camera.position.set( x, y + 3, z );
			updateHalls( 0.016, { scene, camera, ride: { east: - x, north: z, y, heading: 0, speed: 5 } } );
			assert.deepEqual( [ halls.glazed, halls.eye > 0.5 ], [ dry, dark ], `${ x },${ z }` );

		}

		scene.remove( model );
		updateHalls( 0.016, { scene, camera } );

	} );

	it( 'has paved ground at each of the museum\'s doors, and no trees in its halls', () => {

		const place = id => ( { ...ICON_PLACES.find( p => p.id === id ), at: [ 0, 0 ] } ), outside = place( 'natural-history' ), inside = place( BONES );
		assert.ok( Array.isArray( outside.yard[ 0 ] ), 'a yard may be a list of boxes' );
		const at = ( { heading }, x, z ) => { const h = heading * Math.PI / 180; return [ x * Math.sin( h ) + z * Math.cos( h ), x * Math.cos( h ) - z * Math.sin( h ) ]; };
		for ( const [ x, z ] of [ [ 112, - 14 ], [ 40, - 110 ], [ - 6, 120 ] ] ) assert.ok( inYard( [ outside ], ...at( outside, x, z ) ), `${ x },${ z }` );
		assert.ok( ! inYard( [ outside ], ...at( outside, 116, 60 ) ), 'the lawn beside the steps' );
		for ( const [ x, z ] of [ [ 80, - 14 ], [ 40, - 70 ], [ 0, 40 ] ] ) assert.ok( onBare( [ inside ], ...at( inside, x, z ) ), `${ x },${ z }` );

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

	it( 'in the museum, round the bones, the elephants and under the whale', () => {

		const oval = ( x, z, a, b ) => ( px, pz ) => Math.hypot( ( px - x ) / a, ( pz - z ) / b ) < 1, bones = oval( 79.6, - 14.5, 11, 3.6 ), herd = ( x, z ) => x > 24 && x < 46.6 && Math.abs( z + 14.5 ) < 3.2;
		for ( const [ id, count, seed ] of [ [ BONES, 90, 13 ], [ WHALE, 60, 17 ] ] ) {

			const { folk, step } = commuters( id, count, dice( seed ) ), off = new Map();
			let looks = 0, up = 0;
			for ( let t = 0; t < 240; t += 0.1 ) {

				step( 0.1 );
				for ( const who of folk ) {

					const { x, z, fixed } = who;
					looks ++;
					if ( fixed ) { up ++; assert.ok( who.up > 5, 'those who only look are up on the gallery' ); continue; }
					const indoors = [ BONES, WHALE ].some( hall => insideOf( hall, x, 0.5, z ) >= 0 ) || x > 102.5 || z < - 53.8 || z > 100;
					const what = bones( x, z ) ? 'the bones' : herd( x, z ) ? 'the elephants' : ! indoors ? `a wall at ${ Math.round( x ) },${ Math.round( z ) }` : null;
					if ( what ) off.set( what, ( off.get( what ) ?? 0 ) + 1 );

				}

			}

			const bad = [ ...off.values() ].reduce( ( a, b ) => a + b, 0 );
			assert.ok( bad / looks < 0.004, id + JSON.stringify( [ ...off, looks ] ) );
			assert.ok( up / looks > 0.05 && up / looks < 0.5, `${ id }: ${ ( up / looks ).toFixed( 2 ) } on the gallery` );

		}

	} );

	it( 'in the museum on Fifth Avenue, through its doors and round the water', () => {

		const temple = ( x, z ) => x > - 82 && x < - 69.6 && Math.abs( z + 127 ) < 3.8, pool = ( x, z ) => x > - 79.4 && x < - 44 && z < - 108.2 && z > - 112.8 || x > - 52 && x < - 44 && z < - 113 && z > - 142.6;
		for ( const [ id, count, seed ] of [ [ GREAT, 100, 23 ], [ TEMPLE, 90, 29 ] ] ) {

			const { folk, step } = commuters( id, count, dice( seed ) ), off = new Map();
			let looks = 0, up = 0, steep = 0;
			for ( let t = 0; t < 300; t += 0.1 ) {

				const before = folk.map( who => [ who.up, who.x, who.z ] );
				step( 0.1 );
				for ( const [ i, who ] of folk.entries() ) {

					const { x, z, fixed } = who, [ was, wx, wz ] = before[ i ];
					looks ++;
					if ( who.up > 0.5 ) up ++;
					if ( Math.hypot( x - wx, z - wz ) < 0.8 ) steep = Math.max( steep, Math.abs( who.up - was ) );
					if ( fixed ) continue;
					const indoors = [ GREAT, TEMPLE ].some( hall => insideOf( hall, x, 0.5, z ) >= 0 ) || x > - 0.5 && ( x > 7 || Math.abs( z ) < 4.3 ) || z < - 147;
					const what = Math.hypot( x + 11.6, z ) < 2.4 ? 'the desk' : temple( x, z ) ? 'the temple' : pool( x, z ) ? 'the water' : ! indoors ? `a wall at ${ Math.round( x ) },${ Math.round( z ) }`
						: x < - 24.4 && x > - 43.4 && Math.abs( Math.abs( z ) - 4.6 ) < 0.3 ? 'the side of the stairs' : Math.abs( x + 11.6 ) > 2.8 && Math.abs( x + 11.6 ) < 6 && ( Math.abs( z + 63 ) < 0.8 || Math.abs( Math.abs( z ) - 27 ) < 0.8 ) ? `a wall by a door at ${ Math.round( z ) }` : null;
					if ( what ) off.set( what, ( off.get( what ) ?? 0 ) + 1 );

				}

			}

			const bad = [ ...off.values() ].reduce( ( a, b ) => a + b, 0 );
			assert.ok( bad / looks < 0.004, id + JSON.stringify( [ ...off, looks ] ) );
			assert.ok( up / looks > 0.05 && up / looks < 0.6, `${ id }: ${ ( up / looks ).toFixed( 2 ) } up the stairs or the steps` );
			assert.ok( steep < 0.45, `${ id }: one went ${ steep.toFixed( 2 ) } m up or down in a tenth of a second` );

		}

	} );

	it( 'what stands about in it is on its own floors, and its ground is the street\'s', () => {

		assert.deepEqual( exhibits( { landmarks: [] } ), [] );
		const things = exhibits( { landmarks: [ { id: GREAT, at: [ 50, - 20 ], heading: 118.9 } ] } );
		assert.equal( things.length, EXHIBITS.length );
		EXHIBITS.forEach( ( [ kind, x, z, , , up = 0 ], i ) => {

			assert.deepEqual( things[ i ].base, [ 50, - 20 ] );
			assert.ok( Math.abs( things[ i ].up - 4 - up ) < 0.05 );
			assert.ok( [ GREAT, TEMPLE ].some( id => insideOf( id, x, up + 0.5, z ) >= 0 ), `${ kind } at ${ x },${ z }` );
			// (Up the stairs, or on the temple's own platform; and nothing in the water, or in the ways from room to room.)
			assert.equal( up, x < - 43.4 && z > - 20 ? 7.2 : x > - 92 && x < - 53 && z < - 113 ? 1 : 0, kind );
			assert.ok( ! [ 27, - 27, - 63, - 101 ].some( door => Math.abs( z - door ) < 1.4 ), kind );

		} );

	} );

	it( 'at the arena, round the court and out of the way in', () => {

		const { folk, step } = commuters( ARENA, 110, dice( 19 ) ), off = new Map();
		let looks = 0, fixed = 0;
		for ( let t = 0; t < 240; t += 0.1 ) {

			step( 0.1 );
			for ( const who of folk ) {

				const { x, z } = who, ramp = Math.sign( x ) * - z;
				looks ++;
				if ( who.fixed ) fixed ++;
				const indoors = insideOf( ARENA, x, 0.5, z ) >= 0 || z < - 75 || Math.abs( x ) > 63;
				const what = Math.abs( x ) < 7 && Math.abs( z ) < 14 ? 'the court' : Math.abs( x ) > 11.6 && Math.abs( x ) < 17.2 && ramp > 0.95 && ramp < 4.1 ? 'a ramp' : ! indoors ? `a wall at ${ Math.round( x ) },${ Math.round( z ) }` : null;
				if ( what ) off.set( what, ( off.get( what ) ?? 0 ) + 1 );

			}

		}

		const bad = [ ...off.values() ].reduce( ( a, b ) => a + b, 0 );
		assert.ok( bad / looks < 0.004, JSON.stringify( [ ...off, looks ] ) );
		assert.ok( fixed / looks > 0.15 && fixed / looks < 0.45, `${ ( fixed / looks ).toFixed( 2 ) } only watch` );

	} );

	it( 'the arena\'s crowd gets up for a car on the court, and for one in the air', () => {

		const play = { x: 0.15, y: 58, z: 55, w: 431 }, game = arenaGame( play, dice( 3 ) ), on = ( up = 0, speed = 0 ) => ( { x: 0, z: 0, up, speed } );
		const after = ( seconds, ride ) => { for ( let t = 0; t < seconds; t += 0.05 ) game.step( 0.05, ride ); return play.x; };
		const quiet = after( 3, null );
		assert.ok( quiet < 0.2, `${ quiet } before anybody comes` );
		assert.ok( after( 1.5, on() ) > 0.8, 'up on its feet for whoever drives in' );
		const settled = after( 8, on() );
		assert.ok( settled < 0.6, `${ settled }: sat down again` );
		assert.ok( after( 1.2, on( 1.6, 14 ) ) > 0.8, 'and up for a jump' );
		// (Nothing in here may go off its range: it's what the lights are drawn by. The clock runs down and round, the scores up.)
		const before = play.y + play.z;
		for ( let i = 0; i < 400; i ++ ) { after( 2, i % 3 ? on( i % 2, i % 40 ) : null ); assert.ok( play.x >= 0 && play.x <= 1 && play.y < 100 && play.z < 100 && play.w > 0 && play.w <= 720 ); }
		assert.notEqual( play.y + play.z, before );

	} );

	it( 'what stands on the court is where it is in the model, however that is turned', () => {

		assert.deepEqual( courtThings( { landmarks: [] } ), [] );
		const things = courtThings( { landmarks: [ { id: ARENA, at: [ 100, 200 ], heading: 24.5 } ] } ), h = 24.5 * Math.PI / 180;
		assert.equal( things.length, COURT.length );
		COURT.forEach( ( [ kind, x, z, fx, fz ], i ) => {

			const { e, n, heading } = things[ i ], de = e - 100, dn = n - 200;
			assert.equal( things[ i ].kind, kind );
			assert.ok( Math.abs( de * Math.sin( h ) + dn * Math.cos( h ) - x ) < 1e-6 && Math.abs( de * Math.cos( h ) - dn * Math.sin( h ) - z ) < 1e-6, kind );
			// (It looks the way it's said to: the baskets at each other, the seats at the court.)
			const lx = Math.sin( heading ) * Math.sin( h ) + Math.cos( heading ) * Math.cos( h ), lz = Math.sin( heading ) * Math.cos( h ) - Math.cos( heading ) * Math.sin( h ), l = Math.hypot( fx, fz );
			assert.ok( Math.abs( lx - fx / l ) < 1e-6 && Math.abs( lz - fz / l ) < 1e-6, `${ kind } looks ${ lx.toFixed( 2 ) },${ lz.toFixed( 2 ) }` );
			// (Off the ramps and out of the ways in.)
			assert.ok( insideOf( ARENA, x, 0.5, z ) >= 0 && ! ( Math.abs( x ) > 11 && Math.abs( z ) < 5 ), `${ kind } at ${ x },${ z }` );

		} );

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

describe( 'Steps a car drives up', () => {

	const materials = id => { const glb = readFileSync( new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url ) ); return JSON.parse( glb.subarray( 20, 20 + glb.readUInt32LE( 12 ) ).toString() ).materials.map( m => m.name ); };

	it( 'are the Metropolitan Museum\'s front steps and grand staircase, and no other model\'s', () => {

		assert.deepEqual( materials( 'the-met' ).filter( n => STAIRS.test( n ) ), [ 'granite_tread' ] );
		assert.deepEqual( materials( 'met-hall' ).filter( n => STAIRS.test( n ) ), [ 'me_tread_indoor' ] );
		assert.ok( ! STAIRS.test( 'bl_tread' ), 'the Brooklyn library\'s are as they were' );

	} );

} );

describe( 'a landmark\'s windows at night', () => {

	it( 'gives each pane one chance, a bent one too, and a wall of glass none of its own', async () => {

		const { chanceOf } = await import( '../src/drive-app/city/icon-art.js' );
		const quad = ( x0, x1, z0, z1, y0 = 0, y1 = 2 ) => [ x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0 ];
		const { BufferGeometry, Float32BufferAttribute } = await import( 'three' );
		const of = ( ...all ) => chanceOf( new BufferGeometry().setAttribute( 'position', new Float32BufferAttribute( all.flat(), 3 ) ) );
		const two = of( quad( 0, 2, 0, 0 ), quad( 5, 7, 0, 0 ) );
		assert.equal( new Set( two.slice( 0, 6 ) ).size, 1 );
		assert.equal( new Set( two ).size, 2 );
		assert.ok( two.every( v => v >= 0 && v < 1 ) );
		assert.equal( new Set( of( quad( 0, 1, 0, 0 ), quad( 1, 1.8, 0, 0.5 ) ) ).size, 1, 'bent round a corner' );
		assert.ok( of( quad( 0, 20, 0, 0 ) ).every( v => v === - 1 ) );

	} );

} );
