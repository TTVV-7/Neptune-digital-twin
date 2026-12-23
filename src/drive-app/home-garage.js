import { Box3, CanvasTexture, CircleGeometry, Color, ConeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { box, cylinder } from './hardware.js';
import { placeOn } from './world-hardware.js';
import { loadArt } from './rides/art.js';
import { HOME, HOME_FRONT, PLAIN_PAINT, DECOR, homeOf } from './coins-rules.js';
import { distance } from './finds-rules.js';
import { WORLDS } from './worlds.js';
import { makePets, petSettings, petsArt } from './pets.js';
import { petAge } from './coins-rules.js';

// Your garage on the Moon (docs/world-drive.md, "Coins and your garage"): a building near
// Tranquility Base (coins-rules.js's HOME) on the Moon, which is free to drive any time (Tom,
// 2026-12-10: a garage on the Earth would be out of reach once a free player's Earth drive is used).
// Everyone's is at the same place, and each sees their own: what's on it is what this browser's
// player has bought (coins.js), drawn from DECOR: a name sign, a flag, paint, a neon strip, a dish,
// landing lights, a gold door. It's built once the car is within NEAR m of it and let go past FAR.
//
// Its walls are boxes the car hits (colliders, which main.js adds to what the Driver raycasts, as
// world-hardware.js's are), and its front is open: drive in, and once the car is inside and slow
// the coin shop opens (onArrive), once each time in (it opens again after the car has been REARM m
// away). Nothing on the roof is a collider, so nothing there can be taken for the ground.

const NEAR = 3000;
const FAR = 4000;
// The building (m): its width across the door, depth and height; the walls' thickness.
const W = 12;
const D = 14;
const H = 5.5;
const T = 0.5;
// Inside: the car within INSIDE m of the floor's middle, slower than SLOW m/s, opens the shop.
const INSIDE = 5;
const SLOW = 4;
const REARM = 25;
const _car = new Vector3();
const SHED = { W, D, H };

// The upgrades (coins-rules.js's HOMES): models made with hi3D (Tom, 2026-12-10), baked by
// scripts/add-garage-model.mjs to their size in m, door facing −Z, standing on y = 0 round x = z = 0.
// eave: the height of the roof's edge (the sign goes on it); roof: where the cat sits; door: how far
// along x the middle of its door is (the sign goes over it, a gold door's sill under it), and its width. Each is loaded the first time it's wanted; till then the shed stands.
export const SHELLS = {
	'home-garage': { file: 'garages/lunar-garage.glb', eave: 8.9, roof: [ 3.5, 8.55, - 3.5 ], door: - 1.4, doorWidth: 6 },
	'home-hangar': { file: 'garages/dome-hangar.glb', eave: 16, roof: [ - 2.9, 16.2, - 8.6 ], door: - 9.3, doorWidth: 12.9 },
};
const shells = new Map();
let loader = null;

// The model for upgrade `id` if it's loaded (else null, and it's on its way): onLoad is called once
// it is.
function shellOf( id, onLoad ) {

	const meta = SHELLS[ id ];
	if ( ! meta ) return null;
	const had = shells.get( id );
	if ( had ) return had.scene ?? null;
	const entry = {};
	shells.set( id, entry );
	loader ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder );
	loader.loadAsync( new URL( `/${ meta.file }`, document.baseURI ).href ).then( gltf => {

		// Shared by every garage built from it: drop() leaves its geometry and pictures be.
		gltf.scene.traverse( child => { child.userData.shared = true; } );
		entry.scene = gltf.scene;
		onLoad();

	} ).catch( error => {

		// The shed stands in for it; tried again next time the page loads.
		console.warn( `The ${ id } model didn't load:`, error );

	} );
	return null;

}

// The shed's Blender art (scripts/blender/home-shed.py, drive/public/rides/home-shed.glb): its scene
// if it's loaded (else null, and it's on its way: onLoad is called once it is). Till then, or if it
// can't be had, the shed is drawn in code (makeGarage), the same size.
let shed = null;
let shedAsked = false;
function shedArt( onLoad ) {

	if ( shed ) return shed;
	if ( ! shedAsked ) {

		shedAsked = true;
		loadArt( 'home-shed' ).then( scene => {

			if ( ! scene ) return;
			scene.traverse( child => { child.userData.shared = true; } );
			shed = scene;
			onLoad();

		} );

	}

	return null;

}

// bodyOf( id ): a world's body ({ group, ellipsoid, heightAt }); owned(): the ids bought (coins.js);
// name(): the player's nickname or ''; level(): the player's level (the pets' age, pets.js);
// carAt( target ): the car's place in the scene into target (a Vector3), or null; onArrive(): the
// car's in.
export function createHomeGarage( { bodyOf, owned = () => new Set(), name = () => '', level = () => 1, carAt = () => null, onArrive = () => {} } ) {

	let world = null;
	let built = null;
	let key = '';
	let armed = true;
	let since = 0;
	let want = '';
	// How many upgrade models have loaded: a new one changes the key, so it's built.
	let loaded = 0;
	const colliders = new Group();
	colliders.name = 'home-garage-colliders';

	function setWorld( id ) {

		if ( id === world ) return;
		drop();
		world = id;
		armed = true;

	}

	// Every frame: `car` { lat, lon, above } while driving on the world, else null; speed (m/s).
	function update( dt, car, speed = 0 ) {

		if ( world !== HOME.world || ! car ) return;
		const body = bodyOf( world );
		if ( body?.heightAt( HOME.lat, HOME.lon ) == null ) return;
		const radius = WORLDS[ world ].radius;
		const d = distance( car, HOME, radius );
		// What's bought, its name and its pets' age and names, looked at twice a second.
		since += dt;
		if ( since >= 0.5 || ! want ) {

			since = 0;
			want = lookKey();

		}

		if ( d < NEAR && ( ! built || key !== want ) ) build( body, want );
		else if ( d > FAR && built ) drop();
		// The pets (pets.js), with the car's place in the garage's frame.
		if ( built?.pets ) built.pets.tick( Math.min( dt, 0.1 ), carAt( _car ) ? built.model.worldToLocal( _car ) : null );
		if ( d > REARM ) armed = true;
		// The shed's open: drive in. An upgrade's door is shut: pull up at it.
		else if ( armed && d < ( built?.size.shell ? built.size.D / 2 + 6 : INSIDE ) && Math.abs( speed ) < SLOW && ( car.above ?? 0 ) < 2 ) {

			armed = false;
			onArrive();

		}

	}

	function lookKey() {

		return [ ...owned() ].filter( id => /^(decor|home|pet|wear)-/.test( id ) ).sort().join( ',' ) + `|${ name() }|${ petAge( level() ).word }|${ JSON.stringify( petSettings() ) }|${ loaded }`;

	}

	function build( body, want ) {

		drop();
		key = want;
		const has = new Set( want.split( '|' )[ 0 ].split( ',' ) );
		const home = homeOf( has );
		const shell = home ? shellOf( home.id, () => { loaded ++; want = ''; } ) : null;
		const art = home ? null : shedArt( () => { loaded ++; want = ''; } );
		const { model, walls, size } = makeGarage( has, name(), shell && { scene: shell.clone(), ...SHELLS[ home.id ] }, art?.clone() );
		placeOn( body, model, HOME.lat, HOME.lon, HOME_FRONT, - 0.05 );
		placeOn( body, walls, HOME.lat, HOME.lon, HOME_FRONT, - 0.05 );
		model.name = 'home-garage';
		const pets = makePets( has, level(), size, petsArt( () => { loaded ++; want = ''; } ) );
		model.add( pets.group );
		body.group.add( model );
		colliders.add( walls );
		body.group.add( colliders );
		built = { model, walls, pets, size };

	}

	function drop() {

		if ( ! built ) return;
		for ( const object of [ built.model, built.walls ] ) {

			object.removeFromParent();
			object.traverse( child => {

				if ( child.userData.shared ) return;
				child.geometry?.dispose();
				if ( child.material?.map ) child.material.map.dispose();

			} );

		}

		colliders.removeFromParent();
		built = null;
		key = '';

	}

	return {
		setWorld,
		update,
		colliders,
		// Its model now, or null (moon-base.js: for its shadow).
		get model() {

			return built?.model ?? null;

		},
		// Built now (the tests).
		get built() {

			return !! built;

		},
		// Has it again with what's bought now (a buy, from the shop while parked inside).
		refresh() {

			key = '';
			want = '';

		},
	};

}

// The shed's inside as its lamps light it: whatever's in it (walls, floor, bench) glows warm, brightest
// by the roof, so the open door reads as a lit room from across the yard. (The Moon's sun and its
// shadow light everything else: by those alone it was a black hole.) A sum in the shader, by where the
// point is in the shed, so it costs no light.
function lampLit( model ) {

	const shedView = { value: new Matrix4() };
	const inverse = new Matrix4();
	const lit = new Map();
	model.traverse( child => {

		if ( ! child.isMesh || ! child.material.isMeshStandardMaterial ) return;
		if ( ! lit.has( child.material ) ) {

			const material = child.material.clone();
			lit.set( child.material, material );
			material.onBeforeCompile = shader => {

				shader.uniforms.shedView = shedView;
				shader.fragmentShader = shader.fragmentShader
					.replace( '#include <common>', '#include <common>\nuniform mat4 shedView;' )
					.replace( '#include <opaque_fragment>', `
						vec3 inShed = ( shedView * vec4( - vViewPosition, 1.0 ) ).xyz;
						vec3 shedEdge = smoothstep( vec3( 0.02 ), vec3( 0.12 ), vec3( ${ ( W / 2 - T ).toFixed( 2 ) } + 0.14, ${ H.toFixed( 2 ) } + 0.02, ${ ( D / 2 - T ).toFixed( 2 ) } + 0.14 ) - abs( inShed ) );
						float byLamp = mix( 0.42, 1.25, clamp( inShed.y / ${ H.toFixed( 2 ) }, 0.0, 1.0 ) );
						outgoingLight += ( diffuseColor.rgb * 2.4 + 0.16 ) * vec3( 1.0, 0.72, 0.42 ) * byLamp * shedEdge.x * shedEdge.y * shedEdge.z;
						#include <opaque_fragment>
					` );

			};
			material.customProgramCacheKey = () => 'lamplitshed';

		}

		child.material = lit.get( child.material );
		child.onBeforeRender = ( renderer, scene, camera ) => {

			shedView.value.multiplyMatrices( inverse.copy( model.matrixWorld ).invert(), camera.matrixWorld );

		};

	} );

}

// The garage, standing on y = 0 with its door facing −Z, its walls' boxes (invisible) and its size
// ({ W, D, H, roof, shell }, for the pets). `has`: what's bought. `shell`: an upgrade's model
// ({ scene, eave, roof }) to stand instead of the shed, or null for the shed. `art`: the shed's
// Blender model (a copy of shedArt's), or null to draw the shed in code.
export function makeGarage( has, nickname = '', shell = null, art = null ) {

	const size = shell ? { ...sizeOf( shell.scene ), roof: shell.roof, shell: true } : { ...SHED, roof: null, shell: false };
	const { W, D } = size;
	// The roof's edge: what goes on the roof goes on that.
	const H = shell?.eave ?? size.H;

	const paint = DECOR.filter( item => item.paint && has.has( item.id ) ).pop()?.paint ?? PLAIN_PAINT;
	const wall = new MeshStandardMaterial( { color: paint, roughness: 0.75, metalness: 0.05 } );
	const trim = new MeshStandardMaterial( { color: 0x30343c, roughness: 0.6, metalness: 0.3 } );
	const floor = new MeshStandardMaterial( { color: 0x5b5e63, roughness: 0.95 } );
	const door = has.has( 'decor-gold' )
		? new MeshStandardMaterial( { color: 0xffc83a, roughness: 0.25, metalness: 0.85 } )
		: new MeshStandardMaterial( { color: 0x9aa0a8, roughness: 0.5, metalness: 0.4 } );
	const model = new Group();
	const z0 = - D / 2;
	if ( shell ) {

		// An upgrade: its own model, painted (its white panels take the colour) and with a gold door
		// a gold sill across its front.
		if ( paint !== PLAIN_PAINT ) {

			const tint = new Color( paint ).lerp( new Color( 0xffffff ), 0.25 );
			shell.scene.traverse( child => {

				if ( ! child.isMesh ) return;
				child.material = child.material.clone();
				child.material.color.multiply( tint );

			} );

		}

		model.add( shell.scene );
		if ( has.has( 'decor-gold' ) ) model.add( box( shell.doorWidth, 0.35, 0.6, door, shell.door, 0.18, z0 - 0.3 ) );

	} else if ( art ) {

		// The Blender shed: its walls in the garage's paint, its door's drum gold with the gold door.
		art.traverse( child => {

			if ( ! child.isMesh ) return;
			const name = child.material.name.replace( /\.\d+$/, '' );
			if ( name === 'paint' ) {

				child.material = child.material.clone();
				child.material.color.set( paint );

			} else if ( name === 'door' && has.has( 'decor-gold' ) ) child.material = door;

		} );
		model.add( art );

	} else {

		// Floor, back wall, side walls and roof; the front is open but for a lintel and the rolled-up door.
		model.add( box( W, 0.12, D, floor, 0, 0.06, 0 ) );
		model.add( box( W, H, T, wall, 0, H / 2, D / 2 - T / 2 ) );
		model.add( box( T, H, D, wall, - W / 2 + T / 2, H / 2, 0 ) );
		model.add( box( T, H, D, wall, W / 2 - T / 2, H / 2, 0 ) );
		model.add( box( W + 0.6, 0.4, D + 0.6, trim, 0, H + 0.2, 0 ) );
		model.add( box( W, 1.1, T, wall, 0, H - 0.55, z0 + T / 2 ) );
		model.add( box( W - 2 * T, 0.5, 0.35, door, 0, H - 1.35, z0 + T + 0.2 ) );

	}

	// The pad out front.
	const pad = new Mesh( new CircleGeometry( 9, 40 ), new MeshStandardMaterial( { color: 0x6c6f74, roughness: 0.9 } ) );
	pad.rotation.x = - Math.PI / 2;
	pad.position.set( 0, 0.04, z0 - 8 );
	model.add( pad );
	// A light inside, so the inside isn't black on the Moon's night side.
	const lamp = new MeshBasicMaterial( { color: 0xfff4d6 } );
	if ( ! shell && ! art ) model.add( box( W * 0.6, 0.1, 0.6, lamp, 0, H - 0.08, 0 ) );
	if ( ! shell ) lampLit( model );

	if ( has.has( 'decor-sign' ) ) {

		const sign = new Mesh( new PlaneGeometry( 7, 1.2 ), new MeshBasicMaterial( { map: signTexture( nickname ? `${ nickname }'s garage` : 'My garage' ), transparent: true } ) );
		sign.position.set( shell?.door ?? 0, H + 1.1, z0 - 0.05 );
		sign.rotation.y = Math.PI;
		model.add( sign );

	}

	if ( has.has( 'decor-flag' ) ) {

		const pole = cylinder( 0.06, 0.06, 6, trim, 8 );
		pole.position.set( W / 2 + 2, 3, z0 - 1 );
		model.add( pole );
		const flag = new Mesh( new PlaneGeometry( 2.4, 1.5 ), new MeshStandardMaterial( { color: 0xd81e2c, side: 2, roughness: 0.8 } ) );
		flag.position.set( W / 2 + 3.2, 5.1, z0 - 1 );
		model.add( flag );
		// (No wind on the Moon: Apollo's flags had a rod along the top. This one does too.)
		const rod = cylinder( 0.03, 0.03, 2.4, trim, 6 );
		rod.rotation.z = Math.PI / 2;
		rod.position.set( W / 2 + 3.2, 5.85, z0 - 1 );
		model.add( rod );

	}

	if ( has.has( 'decor-neon' ) ) {

		const neon = new MeshBasicMaterial( { color: 0x3ef0ff } );
		// Round the shed's flat roof; round an upgrade's foot (its roof isn't flat).
		const y = shell ? 0.1 : H + 0.45;
		model.add( box( W + 0.7, 0.12, 0.12, neon, 0, y, z0 - 0.32 ) );
		model.add( box( 0.12, 0.12, D + 0.7, neon, - W / 2 - 0.32, y, 0 ) );
		model.add( box( 0.12, 0.12, D + 0.7, neon, W / 2 + 0.32, y, 0 ) );

	}

	if ( has.has( 'decor-dish' ) ) {

		// On the shed's roof, or on a mast of its own beside an upgrade (whose roof has its own).
		const [ x, y, z ] = shell ? [ W / 2 + 3, 4, D / 4 ] : [ - W / 4, H, D / 4 ];
		if ( shell ) {

			const pole = cylinder( 0.12, 0.16, 4, trim, 8 );
			pole.position.set( x, 2, z );
			model.add( pole );

		}

		const dish = new Mesh( new SphereGeometry( 1.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3 ), new MeshStandardMaterial( { color: 0xeeeeee, side: 2, roughness: 0.4 } ) );
		dish.rotation.x = Math.PI * 0.75;
		dish.position.set( x, y + 1.8, z );
		model.add( dish );
		const mast = cylinder( 0.08, 0.1, 1.6, trim, 8 );
		mast.position.set( x, y + 1.2, z );
		model.add( mast );
		const horn = new Mesh( new ConeGeometry( 0.12, 0.5, 8 ), trim );
		horn.position.set( x, y + 2.1, z - 0.4 );
		model.add( horn );

	}

	if ( has.has( 'decor-pad' ) ) {

		const light = new MeshBasicMaterial( { color: 0x7dff9a } );
		for ( let i = 0; i < 16; i ++ ) {

			const a = i / 16 * Math.PI * 2;
			const bulb = new Mesh( new SphereGeometry( 0.18, 8, 6 ), light );
			bulb.position.set( Math.cos( a ) * 9, 0.15, z0 - 8 + Math.sin( a ) * 9 );
			model.add( bulb );

		}

	}

	// The walls the car hits: the back and the two sides (and the corners of the front, either side of
	// the door), each a box with nothing to see.
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.name = 'home-garage-walls';
	if ( shell ) walls.add( box( W, H, D, hidden, 0, H / 2, 0 ) );
	else {

		walls.add( box( W, H, T, hidden, 0, H / 2, D / 2 - T / 2 ) );
		walls.add( box( T, H, D, hidden, - W / 2 + T / 2, H / 2, 0 ) );
		walls.add( box( T, H, D, hidden, W / 2 - T / 2, H / 2, 0 ) );

	}

	return { model, walls, size };

}

// A model's size (m): across (x), deep (z) and tall.
function sizeOf( scene ) {

	const bounds = new Box3().setFromObject( scene );
	return { W: bounds.max.x - bounds.min.x, D: bounds.max.z - bounds.min.z, H: bounds.max.y };

}

function signTexture( text ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 1024;
	canvas.height = 176;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = 'rgba( 12, 16, 28, 0.9 )';
	ctx.beginPath();
	ctx.roundRect( 4, 4, 1016, 168, 28 );
	ctx.fill();
	ctx.lineWidth = 8;
	ctx.strokeStyle = '#ffd23f';
	ctx.stroke();
	ctx.fillStyle = '#ffd23f';
	ctx.font = '900 italic 92px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText( text.length > 26 ? `${ text.slice( 0, 25 ) }…` : text, 512, 92, 960 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}
