import { CanvasTexture, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3 } from 'three';
import { PETS, WEAR, petAge } from './coins-rules.js';
import { storage } from './places.js';

// Pets (docs/world-drive.md, "Coins and your garage"; Tom, 2026-12-10): they live by your garage on
// the Moon (home-garage.js builds them with it) and grow up as your level does (coins-rules.js's
// PET_AGES: a baby to level 10, young to 25, grown to 40, then a legend with a gold ring under it).
// The pup is free, the cat and the robo-pup cost coins, and so does what they wear (WEAR), bought
// once and put on any of them. Which pet wears what, and their names, are kept in this browser
// (KEY): nobody else sees them, so there's nothing to check.
//
// They're little models made here, nothing to load. The pup trots round the pad and runs out to the
// car when it comes near; the robo-pup trundles about; the cat sits on the roof, its tail going.

const KEY = 'world-drive.pets';
// Where they wander, in the garage's frame (m: x across, z out of the door is −).
const YARD = { x: [ - 9, 9 ], z: [ - 18, - 9 ] };
// The pup runs to the car within MEET m of the door, and stops this far from it.
const MEET = 40;
const SHY = 3.5;

// { [ kind ]: { name, wear } } for each pet: what this browser keeps.
export function petSettings() {

	const saved = storage( () => JSON.parse( localStorage.getItem( KEY ) ) );
	const out = {};
	for ( const pet of PETS ) {

		const one = saved?.[ pet.kind ];
		out[ pet.kind ] = {
			name: typeof one?.name === 'string' && one.name.trim() ? one.name.trim().slice( 0, 16 ) : defaultName( pet.kind ),
			wear: typeof one?.wear === 'string' && WEAR.some( w => w.id === one.wear ) ? one.wear : '',
		};

	}

	return out;

}

export function setPet( kind, change ) {

	const all = petSettings();
	all[ kind ] = { ...all[ kind ], ...change };
	storage( () => localStorage.setItem( KEY, JSON.stringify( all ) ) );

}

function defaultName( kind ) {

	return { pup: 'Biscuit', cat: 'Comet', bot: 'Bolt' }[ kind ] ?? 'Pet';

}

// The pets of `owned` (ids bought) at `level`, standing in the garage's frame (W, D, H its size),
// and a function to move them each frame: tick( dt, car ), car the car's place in that frame or null.
export function makePets( owned, level, { W, D, H } ) {

	const group = new Group();
	group.name = 'pets';
	const age = petAge( level );
	const settings = petSettings();
	const movers = [];
	let seed = 1;
	for ( const pet of PETS ) {

		if ( ! owned.has( pet.id ) ) continue;
		const { name, wear } = settings[ pet.kind ];
		const body = ( { pup: makePup, cat: makeCat, bot: makeBot } )[ pet.kind ]( age );
		const holder = new Group();
		holder.add( body.model );
		if ( wear && owned.has( wear ) ) body.head.add( makeWear( wear, pet.kind ) );
		if ( age.word === 'legend' ) {

			const ring = new Mesh( new TorusGeometry( 0.55, 0.04, 6, 32 ), new MeshBasicMaterial( { color: 0xffd23f } ) );
			ring.rotation.x = Math.PI / 2;
			ring.position.y = 0.03;
			holder.add( ring );

		}

		const tag = nameTag( `${ name } · ${ age.word }` );
		// In the holder's own units (the holder is scaled by age), above any hat.
		const worn = wear && owned.has( wear );
		tag.position.y = 1.3 + ( pet.kind === 'bot' ? 0.4 : 0 ) + ( worn ? 0.45 : 0 );
		holder.add( tag );
		holder.scale.setScalar( age.size );
		group.add( holder );
		if ( pet.kind === 'cat' ) {

			// On the roof, by the front edge, looking out.
			holder.position.set( W / 4, H + 0.4, - D / 2 + 1.2 );
			holder.rotation.y = Math.PI;
			movers.push( { kind: 'cat', holder, body, t: 0 } );

		} else {

			holder.position.set( pet.kind === 'pup' ? - 3 : 3, 0, - 11 );
			movers.push( { kind: pet.kind, holder, body, t: seed * 1.7, goal: pick( seed ++ ), wait: 0, speed: pet.kind === 'pup' ? 2.2 : 1.4 } );

		}

	}

	function tick( dt, car ) {

		for ( const mover of movers ) {

			mover.t += dt;
			if ( mover.kind === 'cat' ) {

				mover.body.tail.rotation.z = Math.sin( mover.t * 2 ) * 0.5;
				continue;

			}

			const { holder } = mover;
			// The pup runs out to the car when it's near the garage.
			let goal = mover.goal;
			let speed = mover.speed;
			if ( mover.kind === 'pup' && car && Math.hypot( car.x, car.z + D / 2 ) < MEET ) {

				goal = new Vector3( car.x, 0, car.z );
				speed = 5;

			}

			const to = new Vector3( goal.x - holder.position.x, 0, goal.z - holder.position.z );
			const far = to.length();
			const stop = goal === mover.goal ? 0.3 : SHY;
			if ( far > stop ) {

				const step = Math.min( far - stop, speed * dt );
				holder.position.addScaledVector( to.normalize(), step );
				holder.rotation.y = Math.atan2( to.x, to.z );
				// A trot: a little bounce, the legs going.
				mover.body.model.position.y = Math.abs( Math.sin( mover.t * 10 ) ) * 0.06;
				for ( const [ i, leg ] of mover.body.legs.entries() ) leg.rotation.x = Math.sin( mover.t * 10 + ( i % 2 ) * Math.PI ) * 0.5;

			} else {

				mover.body.model.position.y = 0;
				for ( const leg of mover.body.legs ) leg.rotation.x = 0;
				if ( goal === mover.goal ) {

					mover.wait -= dt;
					if ( mover.wait <= 0 ) {

						mover.goal = pick( seed ++ );
						mover.wait = 1 + ( seed * 0.37 % 1 ) * 3;

					}

				}

			}

			if ( mover.body.tail ) mover.body.tail.rotation.y = Math.sin( mover.t * ( far > stop ? 14 : 5 ) ) * 0.6;

		}

	}

	return { group, tick };

}

// A spot in the yard, from a seed.
function pick( seed ) {

	const r = n => ( Math.sin( seed * 12.9898 + n * 78.233 ) * 43758.5453 ) % 1;
	const a = Math.abs( r( 1 ) );
	const b = Math.abs( r( 2 ) );
	return new Vector3( YARD.x[ 0 ] + a * ( YARD.x[ 1 ] - YARD.x[ 0 ] ), 0, YARD.z[ 0 ] + b * ( YARD.z[ 1 ] - YARD.z[ 0 ] ) );

}

const mat = ( color, extra = {} ) => new MeshStandardMaterial( { color, roughness: 0.7, ...extra } );

function sphere( r, material, x, y, z, sx = 1, sy = 1, sz = 1 ) {

	const mesh = new Mesh( new SphereGeometry( r, 16, 12 ), material );
	mesh.position.set( x, y, z );
	mesh.scale.set( sx, sy, sz );
	return mesh;

}

function leg( material, x, z, h = 0.3, r = 0.06 ) {

	// Pivoted at the hip, so it swings.
	const hip = new Group();
	hip.position.set( x, h, z );
	const mesh = new Mesh( new CylinderGeometry( r, r * 0.9, h, 8 ), material );
	mesh.position.y = - h / 2;
	hip.add( mesh );
	return hip;

}

// A baby's head is bigger for its body, as a puppy's is.
const headSize = age => ( age.word === 'baby' ? 1.3 : age.word === 'young' ? 1.12 : 1 );

function makePup( age ) {

	const fur = mat( 0xc8925a );
	const dark = mat( 0x5a3a22 );
	const model = new Group();
	model.add( sphere( 0.32, fur, 0, 0.48, 0, 1, 0.8, 1.5 ) );
	const head = new Group();
	head.position.set( 0, 0.78, 0.45 );
	head.scale.setScalar( headSize( age ) );
	head.add( sphere( 0.22, fur, 0, 0, 0 ) );
	head.add( sphere( 0.1, fur, 0, - 0.05, 0.2, 1, 0.8, 1.2 ) );
	head.add( sphere( 0.04, dark, 0, - 0.02, 0.32 ) );
	head.add( sphere( 0.03, dark, - 0.08, 0.06, 0.19 ), sphere( 0.03, dark, 0.08, 0.06, 0.19 ) );
	head.add( sphere( 0.08, dark, - 0.17, 0.08, - 0.02, 0.5, 1.4, 0.8 ), sphere( 0.08, dark, 0.17, 0.08, - 0.02, 0.5, 1.4, 0.8 ) );
	model.add( head );
	const legs = [ leg( fur, - 0.15, 0.25 ), leg( fur, 0.15, 0.25 ), leg( fur, 0.15, - 0.25 ), leg( fur, - 0.15, - 0.25 ) ];
	model.add( ...legs );
	const tail = new Group();
	tail.position.set( 0, 0.6, - 0.45 );
	const tip = new Mesh( new CylinderGeometry( 0.03, 0.05, 0.3, 6 ), fur );
	tip.rotation.x = - 0.8;
	tip.position.set( 0, 0.1, - 0.1 );
	tail.add( tip );
	model.add( tail );
	return { model, head, legs, tail };

}

function makeCat( age ) {

	const fur = mat( 0x8d8f99 );
	const dark = mat( 0x2c2d33 );
	const model = new Group();
	// Sitting: a pear of a body, front paws.
	model.add( sphere( 0.28, fur, 0, 0.3, 0, 1, 1.1, 1 ) );
	const head = new Group();
	head.position.set( 0, 0.7, 0.08 );
	head.scale.setScalar( headSize( age ) );
	head.add( sphere( 0.18, fur, 0, 0, 0 ) );
	for ( const side of [ - 1, 1 ] ) {

		const ear = new Mesh( new ConeGeometry( 0.06, 0.13, 4 ), fur );
		ear.position.set( side * 0.1, 0.16, 0 );
		head.add( ear );
		head.add( sphere( 0.025, mat( 0x9be35a ), side * 0.07, 0.03, 0.16 ) );

	}

	head.add( sphere( 0.025, dark, 0, - 0.03, 0.18 ) );
	model.add( head );
	model.add( sphere( 0.06, fur, - 0.1, 0.06, 0.2 ), sphere( 0.06, fur, 0.1, 0.06, 0.2 ) );
	const tail = new Group();
	tail.position.set( 0, 0.12, - 0.22 );
	const tip = new Mesh( new CylinderGeometry( 0.03, 0.04, 0.45, 6 ), fur );
	tip.rotation.z = Math.PI / 2;
	tip.position.x = 0.2;
	tail.add( tip );
	model.add( tail );
	return { model, head, legs: [], tail };

}

function makeBot( age ) {

	const shell = mat( 0xc9cdd4, { metalness: 0.5, roughness: 0.35 } );
	const dark = mat( 0x30343c, { metalness: 0.3 } );
	const glow = new MeshBasicMaterial( { color: 0x3ef0ff } );
	const model = new Group();
	const bodyBox = new Mesh( new CylinderGeometry( 0.3, 0.34, 0.35, 16 ), shell );
	bodyBox.position.y = 0.38;
	model.add( bodyBox );
	const head = new Group();
	head.position.set( 0, 0.72, 0.05 );
	head.scale.setScalar( headSize( age ) );
	head.add( sphere( 0.2, shell, 0, 0, 0, 1.2, 0.8, 1 ) );
	head.add( sphere( 0.05, glow, - 0.09, 0.02, 0.17 ), sphere( 0.05, glow, 0.09, 0.02, 0.17 ) );
	const antenna = new Group();
	antenna.position.set( 0, 0.15, 0 );
	const stalk = new Mesh( new CylinderGeometry( 0.015, 0.015, 0.25, 6 ), dark );
	stalk.position.y = 0.12;
	antenna.add( stalk, sphere( 0.04, mat( 0xff4a4a ), 0, 0.26, 0 ) );
	head.add( antenna );
	model.add( head );
	// Wheels for legs, turned as it goes.
	const legs = [];
	for ( const [ x, z ] of [ [ - 0.3, 0.18 ], [ 0.3, 0.18 ], [ 0.3, - 0.18 ], [ - 0.3, - 0.18 ] ] ) {

		const hub = new Group();
		hub.position.set( x, 0.12, z );
		const wheel = new Mesh( new CylinderGeometry( 0.12, 0.12, 0.07, 12 ), dark );
		wheel.rotation.z = Math.PI / 2;
		hub.add( wheel );
		model.add( hub );
		legs.push( hub );

	}

	return { model, head, legs, tail: antenna };

}

// What a pet wears, on its head.
function makeWear( id, kind ) {

	const group = new Group();
	const top = kind === 'cat' ? 0.17 : kind === 'bot' ? 0.16 : 0.2;
	if ( id === 'wear-party' ) {

		const hat = new Mesh( new ConeGeometry( 0.1, 0.26, 12 ), mat( 0xff4fa3 ) );
		hat.position.y = top + 0.11;
		hat.rotation.z = 0.2;
		group.add( hat, sphere( 0.035, mat( 0xffd23f ), - 0.03, top + 0.25, 0 ) );

	} else if ( id === 'wear-crown' ) {

		const gold = mat( 0xffc83a, { metalness: 0.85, roughness: 0.25 } );
		const band = new Mesh( new CylinderGeometry( 0.11, 0.11, 0.07, 12, 1, true ), gold );
		band.position.y = top + 0.02;
		group.add( band );
		for ( let i = 0; i < 5; i ++ ) {

			const a = i / 5 * Math.PI * 2;
			const spike = new Mesh( new ConeGeometry( 0.025, 0.07, 4 ), gold );
			spike.position.set( Math.sin( a ) * 0.1, top + 0.09, Math.cos( a ) * 0.1 );
			group.add( spike );

		}

	} else if ( id === 'wear-helmet' ) {

		const bubble = new Mesh( new SphereGeometry( 0.3, 20, 14 ), new MeshStandardMaterial( { color: 0xbfe8ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1 } ) );
		group.add( bubble );
		const rim = new Mesh( new TorusGeometry( 0.25, 0.03, 6, 24 ), mat( 0xe9e9e4 ) );
		rim.rotation.x = Math.PI / 2;
		rim.position.y = - 0.18;
		group.add( rim );

	} else if ( id === 'wear-bow' ) {

		const red = mat( 0xd81e2c );
		for ( const side of [ - 1, 1 ] ) {

			const wing = new Mesh( new ConeGeometry( 0.06, 0.12, 4 ), red );
			wing.rotation.z = side * Math.PI / 2;
			wing.position.set( side * 0.06, - 0.2, 0.1 );
			group.add( wing );

		}

		group.add( sphere( 0.03, red, 0, - 0.2, 0.11 ) );

	}

	return group;

}

function nameTag( text ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 512;
	canvas.height = 96;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = 'rgba( 12, 16, 28, 0.75 )';
	ctx.beginPath();
	ctx.roundRect( 8, 14, 496, 68, 34 );
	ctx.fill();
	ctx.fillStyle = '#ffffff';
	ctx.font = '800 40px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText( text, 256, 50, 470 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	const sprite = new Sprite( new SpriteMaterial( { map: texture, depthWrite: false } ) );
	sprite.scale.set( 1.6, 0.3, 1 );
	return sprite;

}
