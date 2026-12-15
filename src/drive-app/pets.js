import { BoxGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PETS, WEAR, petAge } from './coins-rules.js';
import { storage } from './places.js';
import { loadArt } from './rides/art.js';

// Pets (docs/world-drive.md, "Coins and your garage"; Tom, 2026-12-10): they live by your garage on
// the Moon (home-garage.js builds them with it) and grow up as your level does (coins-rules.js's
// PET_AGES: a baby to level 10, young to 25, grown to 40, then a legend with a gold ring under it).
// The pup is free, the cat and the robo-pup cost coins, and so does what they wear (WEAR), bought
// once and put on any of them. Which pet wears what, and their names, are kept in this browser
// (KEY): nobody else sees them, so there's nothing to check.
//
// They're Blender models (scripts/blender/pets.py, drive/public/rides/pets.glb: petsArt), each moving
// part a node turned where the code's was; till that's loaded, or if it can't be, little models made
// here. The pup trots round the pad and runs out to the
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

// The pets of `owned` (ids bought) at `level`, standing in the garage's frame (W, D, H its size;
// roof: where on it the cat sits, [ x, y, z ], if not the shed's flat roof), and a function to move
// them each frame: tick( dt, car ), car the car's place in that frame or null.
export function makePets( owned, level, { W, D, H, roof = null }, art = null ) {

	const group = new Group();
	group.name = 'pets';
	const age = petAge( level );
	// The yard is out in front of the door, wherever that is (YARD is for the 14 m shed).
	const dz = - ( D / 2 - 7 );
	const settings = petSettings();
	const movers = [];
	let seed = 1;
	for ( const pet of PETS ) {

		if ( ! owned.has( pet.id ) ) continue;
		const { name, wear } = settings[ pet.kind ];
		const body = ( art && artPet( art, pet.kind, age ) ) || ( { pup: makePup, cat: makeCat, bot: makeBot } )[ pet.kind ]( age );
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
			holder.position.set( ...( roof ?? [ W / 4, H + 0.4, - D / 2 + 1.2 ] ) );
			holder.rotation.y = Math.PI;
			movers.push( { kind: 'cat', holder, body, t: 0 } );

		} else {

			holder.position.set( pet.kind === 'pup' ? - 3 : 3, 0, - 11 + dz );
			movers.push( { kind: pet.kind, holder, body, t: seed * 1.7, goal: pick( seed ++, dz ), wait: 0, speed: pet.kind === 'pup' ? 2.2 : 1.4 } );

		}

	}

	function tick( dt, car ) {

		for ( const mover of movers ) {

			mover.t += dt;
			if ( mover.kind === 'cat' ) {

				// The tip of the tail flicks; now and then the head tilts.
				mover.body.tail.rotation.y = Math.sin( mover.t * 2.2 ) * 0.5;
				mover.body.head.rotation.z = Math.sin( mover.t * 0.6 ) * 0.12;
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
				if ( mover.kind === 'bot' ) for ( const wheel of mover.body.legs ) wheel.rotation.x += step / 0.07;
				else for ( const [ i, leg ] of mover.body.legs.entries() ) leg.rotation.x = Math.sin( mover.t * 10 + ( i === 1 || i === 3 ? Math.PI : 0 ) ) * 0.5;

			} else {

				mover.body.model.position.y = 0;
				if ( mover.kind !== 'bot' ) for ( const leg of mover.body.legs ) leg.rotation.x = 0;
				if ( goal === mover.goal ) {

					mover.wait -= dt;
					if ( mover.wait <= 0 ) {

						mover.goal = pick( seed ++, dz );
						mover.wait = 1 + ( seed * 0.37 % 1 ) * 3;

					}

				}

			}

			// The robo-pup blinks every few seconds.
			if ( mover.body.eyes ) mover.body.eyes.scale.y = ( mover.t % 3.7 ) < 0.12 ? 0.1 : 1;
			if ( mover.body.tail ) mover.body.tail.rotation.y = Math.sin( mover.t * ( far > stop ? 14 : 5 ) ) * 0.6;

		}

	}

	return { group, tick };

}

// The pets' Blender art if it's loaded (else null, and it's on its way: onLoad is called once it is,
// so the garage builds them again with it).
let petArt = null;
let petAsked = false;
export function petsArt( onLoad ) {

	if ( petArt ) return petArt;
	if ( ! petAsked && globalThis.document ) {

		petAsked = true;
		loadArt( 'pets' ).then( scene => {

			if ( ! scene ) return;
			scene.traverse( o => { o.userData.shared = true; } );
			petArt = scene;
			onLoad();

		} );

	}

	return null;

}

// A pet from the art, as makePup/makeCat/makeBot give one: { model, head, legs, tail, eyes }. Each
// node's a copy, at its pivot; the eyes and the antenna ride on the head, as the code's do.
function artPet( art, kind, age ) {

	const part = name => art.getObjectByName( `${ kind }-${ name }` )?.clone() ?? null;
	const body = part( 'body' );
	const head = part( 'head' );
	if ( ! body || ! head ) return null;
	const model = new Group();
	model.add( body, head );
	const onHead = object => {

		if ( ! object ) return null;
		object.position.sub( head.position );
		head.add( object );
		return object;

	};
	head.scale.setScalar( headSize( age ) );
	const legs = [];
	for ( let i = 0; i < 6; i ++ ) {

		const leg = part( kind === 'bot' ? `wheel-${ i }` : `leg-${ i }` );
		if ( ! leg ) break;
		model.add( leg );
		legs.push( leg );

	}

	let tail = null;
	let eyes = null;
	if ( kind === 'bot' ) {

		tail = onHead( part( 'antenna' ) );
		eyes = onHead( part( 'eyes' ) );

	} else {

		tail = part( 'tail' );
		model.add( tail );

	}

	return { model, head, legs, tail, eyes };

}

// A spot in the yard, from a seed (dz: how much further out the front of a bigger garage is).
function pick( seed, dz = 0 ) {

	const r = n => ( Math.sin( seed * 12.9898 + n * 78.233 ) * 43758.5453 ) % 1;
	const a = Math.abs( r( 1 ) );
	const b = Math.abs( r( 2 ) );
	return new Vector3( YARD.x[ 0 ] + a * ( YARD.x[ 1 ] - YARD.x[ 0 ] ), 0, dz + YARD.z[ 0 ] + b * ( YARD.z[ 1 ] - YARD.z[ 0 ] ) );

}

const mat = ( color, extra = {} ) => new MeshStandardMaterial( { color, roughness: 0.7, ...extra } );
const glossy = color => mat( color, { roughness: 0.15, metalness: 0.05 } );

// A soft fur texture: the base colour with fine speckle, and stripes for a tabby. Made once each.
const furs = new Map();
function fur( base, { stripes = null, belly = null } = {} ) {

	const key = `${ base }/${ stripes }/${ belly }`;
	if ( furs.has( key ) ) return furs.get( key );
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = `#${ base.toString( 16 ).padStart( 6, '0' ) }`;
	ctx.fillRect( 0, 0, 128, 128 );
	let seed = 7;
	const rand = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	if ( belly !== null ) {

		// Lighter underneath: the bottom of the texture is the underside of a lathe or sphere.
		const fade = ctx.createLinearGradient( 0, 70, 0, 128 );
		fade.addColorStop( 0, 'rgba( 0, 0, 0, 0 )' );
		fade.addColorStop( 1, `#${ belly.toString( 16 ).padStart( 6, '0' ) }` );
		ctx.fillStyle = fade;
		ctx.fillRect( 0, 70, 128, 58 );

	}

	if ( stripes !== null ) {

		ctx.strokeStyle = `#${ stripes.toString( 16 ).padStart( 6, '0' ) }`;
		ctx.lineCap = 'round';
		for ( let y = 8; y < 100; y += 13 ) {

			ctx.lineWidth = 3 + rand() * 3;
			ctx.beginPath();
			ctx.moveTo( 0, y );
			for ( let x = 0; x <= 128; x += 16 ) ctx.lineTo( x, y + Math.sin( x / 9 + y ) * 3 + ( rand() - 0.5 ) * 3 );
			ctx.stroke();

		}

	}

	// Little strokes of hair, lighter and darker.
	for ( let i = 0; i < 900; i ++ ) {

		const light = rand() > 0.5;
		ctx.strokeStyle = light ? 'rgba( 255, 255, 255, 0.10 )' : 'rgba( 0, 0, 0, 0.10 )';
		ctx.lineWidth = 1;
		const x = rand() * 128;
		const y = rand() * 128;
		ctx.beginPath();
		ctx.moveTo( x, y );
		ctx.lineTo( x + ( rand() - 0.5 ) * 2, y + 2 + rand() * 3 );
		ctx.stroke();

	}

	const map = new CanvasTexture( canvas );
	map.colorSpace = SRGBColorSpace;
	map.wrapS = map.wrapT = RepeatWrapping;
	const material = new MeshStandardMaterial( { map, roughness: 0.9 } );
	furs.set( key, material );
	return material;

}

function sphere( r, material, x, y, z, sx = 1, sy = 1, sz = 1 ) {

	const mesh = new Mesh( new SphereGeometry( r, 32, 24 ), material );
	mesh.position.set( x, y, z );
	mesh.scale.set( sx, sy, sz );
	return mesh;

}

function capsule( r, length, material ) {

	return new Mesh( new CapsuleGeometry( r, length, 8, 16 ), material );

}

// A tube along points (each [ x, y, z ]), r its radius, thinning to `tip` × r at the end.
function tube( points, r, material, tip = 0.5 ) {

	const curve = new CatmullRomCurve3( points.map( p => new Vector3( ...p ) ) );
	const geometry = new TubeGeometry( curve, 24, r, 12, false );
	// Taper it: scale each ring by how far along it is.
	const position = geometry.attributes.position;
	const rings = 25;
	const around = 13;
	for ( let i = 0; i < rings; i ++ ) {

		const centre = curve.getPointAt( i / ( rings - 1 ) );
		const k = 1 - ( 1 - tip ) * ( i / ( rings - 1 ) );
		for ( let j = 0; j < around; j ++ ) {

			const n = i * around + j;
			const v = new Vector3().fromBufferAttribute( position, n ).sub( centre ).multiplyScalar( k ).add( centre );
			position.setXYZ( n, v.x, v.y, v.z );

		}

	}

	geometry.computeVertexNormals();
	// A round end, so the tip isn't open.
	const group = new Group();
	group.add( new Mesh( geometry, material ) );
	group.add( sphere( r * tip, material, ...points.at( - 1 ) ) );
	return group;

}

// An eye: dark and glossy, with a light in it (and a slit for a cat).
function eye( r, color, slit = false ) {

	const group = new Group();
	group.add( sphere( r, glossy( color ), 0, 0, 0, 1, 1.1, 0.7 ) );
	if ( slit ) group.add( sphere( r * 0.35, glossy( 0x0b0b0b ), 0, 0, r * 0.55, 0.6, 2.4, 0.5 ) );
	group.add( sphere( r * 0.3, new MeshBasicMaterial( { color: 0xffffff } ), r * 0.3, r * 0.35, r * 0.62 ) );
	return group;

}

// A leg pivoted at the hip, so it swings, with a paw on the end.
function leg( material, pawMaterial, x, z, h, r ) {

	const hip = new Group();
	hip.position.set( x, h, z );
	const upper = capsule( r, h - r * 2, material );
	upper.position.y = - h / 2 + r * 0.4;
	hip.add( upper );
	hip.add( sphere( r * 1.2, pawMaterial, 0, - h + r * 0.75, r * 0.4, 1, 0.65, 1.35 ) );
	return hip;

}

// A baby's head is bigger for its body, as a puppy's is.
const headSize = age => ( age.word === 'baby' ? 1.3 : age.word === 'young' ? 1.12 : 1 );

function makePup( age ) {

	const coat = fur( 0xc8925a, { belly: 0xf3dcb8 } );
	const cream = fur( 0xf3dcb8 );
	const dark = fur( 0x5a3a22 );
	const nose = glossy( 0x1d1410 );
	const model = new Group();
	// A body lying along z, a lighter chest, a neck.
	const body = capsule( 0.23, 0.4, coat );
	body.rotation.x = Math.PI / 2;
	body.position.set( 0, 0.5, - 0.02 );
	model.add( body );
	model.add( sphere( 0.2, cream, 0, 0.47, 0.22, 0.85, 1, 0.75 ) );
	model.add( sphere( 0.15, coat, 0, 0.66, 0.3, 1, 1.2, 1 ) );
	// A red collar with a gold tag.
	const collar = new Mesh( new TorusGeometry( 0.135, 0.025, 10, 28 ), mat( 0xd8312c, { roughness: 0.5 } ) );
	collar.position.set( 0, 0.66, 0.33 );
	collar.rotation.x = Math.PI / 2 - 0.5;
	model.add( collar );
	model.add( sphere( 0.035, mat( 0xffc83a, { metalness: 0.9, roughness: 0.2 } ), 0, 0.55, 0.44, 1, 1, 0.4 ) );

	const head = new Group();
	head.position.set( 0, 0.84, 0.42 );
	head.scale.setScalar( headSize( age ) );
	head.add( sphere( 0.2, coat, 0, 0, 0, 1, 0.95, 1 ) );
	// Cheeks and a muzzle, a nose, a tongue out.
	head.add( sphere( 0.1, cream, - 0.06, - 0.07, 0.13, 1, 0.8, 1 ), sphere( 0.1, cream, 0.06, - 0.07, 0.13, 1, 0.8, 1 ) );
	head.add( sphere( 0.1, cream, 0, - 0.04, 0.17, 0.9, 0.75, 1.1 ) );
	head.add( sphere( 0.042, nose, 0, 0.0, 0.28, 1.35, 0.95, 0.9 ) );
	head.add( sphere( 0.045, mat( 0xe86a7a, { roughness: 0.4 } ), 0, - 0.13, 0.22, 0.75, 0.35, 1 ) );
	// Eyes with a tan dot over each, and a dark patch round one.
	head.add( sphere( 0.07, dark, 0.085, 0.05, 0.13, 1, 1, 0.5 ) );
	for ( const side of [ - 1, 1 ] ) {

		const one = eye( 0.035, 0x1a1008 );
		one.position.set( side * 0.085, 0.05, 0.165 );
		head.add( one );
		head.add( sphere( 0.018, cream, side * 0.085, 0.11, 0.16, 1.4, 0.8, 0.6 ) );
		// Floppy ears, hinged at the top so they can flap.
		const hinge = new Group();
		hinge.position.set( side * 0.16, 0.1, - 0.02 );
		hinge.rotation.z = side * 0.35;
		hinge.add( sphere( 0.085, dark, side * 0.02, - 0.09, 0, 0.42, 1.35, 0.95 ) );
		head.add( hinge );

	}

	model.add( head );
	const legs = [ [ - 0.13, 0.2 ], [ 0.13, 0.2 ], [ 0.13, - 0.24 ], [ - 0.13, - 0.24 ] ].map( ( [ x, z ] ) => leg( coat, cream, x, z, 0.42, 0.06 ) );
	model.add( ...legs );
	const tail = new Group();
	tail.position.set( 0, 0.6, - 0.42 );
	tail.add( tube( [ [ 0, 0, 0 ], [ 0, 0.1, - 0.08 ], [ 0, 0.24, - 0.1 ], [ 0, 0.33, - 0.04 ] ], 0.04, coat, 0.6 ) );
	tail.children[ 0 ].children[ 1 ].material = cream;
	model.add( tail );
	return { model, head, legs, tail };

}

function makeCat( age ) {

	const tabby = fur( 0x8d8f99, { stripes: 0x4b4d57, belly: 0xe9e9ee } );
	const white = fur( 0xeeeef2 );
	const pink = mat( 0xf0a0b0, { roughness: 0.5 } );
	const model = new Group();
	// Sitting: a pear of a body turned on a lathe, so the stripes ring it.
	const outline = [ [ 0, 0 ], [ 0.17, 0.01 ], [ 0.25, 0.08 ], [ 0.27, 0.18 ], [ 0.24, 0.32 ], [ 0.18, 0.44 ], [ 0.12, 0.54 ], [ 0.09, 0.6 ], [ 0, 0.62 ] ].map( ( [ r, y ] ) => new Vector2( r, y ) );
	const body = new Mesh( new LatheGeometry( outline, 32 ), tabby );
	body.scale.set( 1, 1, 0.9 );
	model.add( body );
	// A white bib, haunches, front legs with white socks.
	model.add( sphere( 0.11, white, 0, 0.36, 0.17, 1, 1.4, 0.55 ) );
	for ( const side of [ - 1, 1 ] ) {

		model.add( sphere( 0.14, tabby, side * 0.17, 0.12, - 0.04, 0.75, 0.95, 1.25 ) );
		model.add( sphere( 0.06, white, side * 0.2, 0.03, 0.12, 0.9, 0.55, 1.4 ) );
		const front = capsule( 0.045, 0.26, tabby );
		front.position.set( side * 0.075, 0.2, 0.25 );
		front.rotation.x = - 0.12;
		model.add( front );
		model.add( sphere( 0.055, white, side * 0.075, 0.035, 0.27, 1, 0.6, 1.35 ) );

	}

	const head = new Group();
	head.position.set( 0, 0.74, 0.05 );
	head.scale.setScalar( headSize( age ) );
	head.add( sphere( 0.17, tabby, 0, 0, 0, 1.1, 0.95, 1 ) );
	// Fluffy cheeks, a white muzzle, a pink nose.
	head.add( sphere( 0.08, tabby, - 0.09, - 0.06, 0.08, 1.1, 0.8, 0.9 ), sphere( 0.08, tabby, 0.09, - 0.06, 0.08, 1.1, 0.8, 0.9 ) );
	head.add( sphere( 0.045, white, - 0.03, - 0.065, 0.14, 1, 0.8, 0.9 ), sphere( 0.045, white, 0.03, - 0.065, 0.14, 1, 0.8, 0.9 ) );
	head.add( sphere( 0.022, pink, 0, - 0.03, 0.17, 1.3, 0.8, 0.8 ) );
	const whisker = mat( 0xffffff, { roughness: 0.3 } );
	for ( const side of [ - 1, 1 ] ) {

		const one = eye( 0.036, 0x8bd24a, true );
		one.position.set( side * 0.07, 0.03, 0.135 );
		one.rotation.z = side * - 0.15;
		head.add( one );
		// Ears: a tabby cone with pink inside.
		const ear = new Group();
		ear.position.set( side * 0.1, 0.14, - 0.01 );
		ear.rotation.z = side * - 0.3;
		const outer = new Mesh( new ConeGeometry( 0.065, 0.14, 24 ), tabby );
		outer.scale.z = 0.55;
		const inner = new Mesh( new ConeGeometry( 0.042, 0.1, 24 ), pink );
		inner.scale.z = 0.4;
		inner.position.set( 0, - 0.01, 0.016 );
		ear.add( outer, inner );
		head.add( ear );
		// Three whiskers a side.
		for ( let i = 0; i < 3; i ++ ) {

			const hair = new Mesh( new CylinderGeometry( 0.0025, 0.0015, 0.17, 4 ), whisker );
			hair.rotation.z = side * ( Math.PI / 2 + ( i - 1 ) * 0.18 );
			hair.rotation.y = side * - 0.35;
			hair.position.set( side * 0.12, - 0.055 + ( i - 1 ) * 0.012, 0.13 );
			head.add( hair );

		}

	}

	model.add( head );
	// The tail curls round on the roof; its tip flicks.
	model.add( tube( [ [ 0, 0.06, - 0.2 ], [ 0.17, 0.04, - 0.22 ], [ 0.28, 0.035, - 0.04 ], [ 0.26, 0.035, 0.12 ] ], 0.045, tabby, 0.8 ) );
	const tail = new Group();
	tail.position.set( 0.26, 0.035, 0.12 );
	tail.add( tube( [ [ 0, 0, 0 ], [ - 0.03, 0.04, 0.08 ], [ - 0.08, 0.12, 0.1 ] ], 0.036, tabby, 0.6 ) );
	model.add( tail );
	return { model, head, legs: [], tail };

}

function makeBot( age ) {

	const shell = mat( 0xf2f3f5, { metalness: 0.25, roughness: 0.25 } );
	const trim = mat( 0xff8a1f, { metalness: 0.3, roughness: 0.35 } );
	const dark = mat( 0x2b2f37, { metalness: 0.4, roughness: 0.5 } );
	const screen = mat( 0x0c1118, { roughness: 0.08, metalness: 0.2 } );
	const glow = new MeshBasicMaterial( { color: 0x3ef0ff } );
	const model = new Group();
	// A rounded body with an orange band and a dark underside.
	const body = new Mesh( new RoundedBoxGeometry( 0.48, 0.26, 0.58, 4, 0.09 ), shell );
	body.position.y = 0.33;
	model.add( body );
	const band = new Mesh( new RoundedBoxGeometry( 0.5, 0.05, 0.6, 2, 0.02 ), trim );
	band.position.y = 0.32;
	model.add( band );
	const under = new Mesh( new RoundedBoxGeometry( 0.42, 0.08, 0.5, 2, 0.03 ), dark );
	under.position.y = 0.2;
	model.add( under );
	// Headlights, and a red light on the back.
	for ( const side of [ - 1, 1 ] ) model.add( sphere( 0.03, glow, side * 0.15, 0.36, 0.29, 1, 1, 0.5 ) );
	model.add( sphere( 0.025, new MeshBasicMaterial( { color: 0xff3a3a } ), 0, 0.38, - 0.29, 1, 1, 0.5 ) );
	// Tracks down each side, three wheels in each (the legs: they turn as it goes).
	const legs = [];
	for ( const side of [ - 1, 1 ] ) {

		const track = new Mesh( new RoundedBoxGeometry( 0.1, 0.18, 0.6, 3, 0.08 ), dark );
		track.position.set( side * 0.27, 0.11, 0 );
		model.add( track );
		for ( const z of [ - 0.2, 0, 0.2 ] ) {

			const hub = new Group();
			hub.position.set( side * 0.33, 0.1, z );
			const wheel = new Mesh( new CylinderGeometry( 0.07, 0.07, 0.03, 16 ), trim );
			wheel.rotation.z = Math.PI / 2;
			const spoke = new Mesh( new BoxGeometry( 0.032, 0.11, 0.02 ), dark );
			spoke.position.x = side * 0.012;
			hub.add( wheel, spoke );
			model.add( hub );
			legs.push( hub );

		}

	}

	// A neck, then a head with a glossy screen for a face.
	const neck = new Mesh( new CylinderGeometry( 0.05, 0.07, 0.12, 16 ), dark );
	neck.position.set( 0, 0.5, 0.1 );
	model.add( neck );
	const head = new Group();
	head.position.set( 0, 0.68, 0.12 );
	head.scale.setScalar( headSize( age ) );
	head.add( new Mesh( new RoundedBoxGeometry( 0.4, 0.3, 0.3, 4, 0.08 ), shell ) );
	const face = new Mesh( new RoundedBoxGeometry( 0.32, 0.19, 0.04, 3, 0.04 ), screen );
	face.position.z = 0.14;
	head.add( face );
	// Eyes on the screen: they blink (tick squashes them).
	const eyes = new Group();
	eyes.position.z = 0.162;
	for ( const side of [ - 1, 1 ] ) eyes.add( sphere( 0.035, glow, side * 0.07, 0.01, 0, 1, 1.3, 0.2 ) );
	head.add( eyes );
	// Ear discs with a glowing ring.
	for ( const side of [ - 1, 1 ] ) {

		const disc = new Mesh( new CylinderGeometry( 0.07, 0.07, 0.04, 20 ), trim );
		disc.rotation.z = Math.PI / 2;
		disc.position.x = side * 0.21;
		const ring = new Mesh( new TorusGeometry( 0.05, 0.008, 8, 24 ), glow );
		ring.rotation.y = Math.PI / 2;
		ring.position.x = side * 0.232;
		head.add( disc, ring );

	}

	const antenna = new Group();
	antenna.position.set( 0.08, 0.15, - 0.04 );
	const stalk = new Mesh( new CylinderGeometry( 0.012, 0.012, 0.22, 8 ), dark );
	stalk.position.y = 0.11;
	antenna.add( stalk, sphere( 0.035, new MeshBasicMaterial( { color: 0xff4a4a } ), 0, 0.24, 0 ) );
	head.add( antenna );
	model.add( head );
	return { model, head, legs, tail: antenna, eyes };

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
