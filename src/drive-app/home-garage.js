import { CanvasTexture, CircleGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3 } from 'three';
import { box, cylinder } from './hardware.js';
import { placeOn } from './world-hardware.js';
import { HOME, HOME_FRONT, PLAIN_PAINT, DECOR } from './coins-rules.js';
import { distance } from './finds-rules.js';
import { WORLDS } from './worlds.js';
import { makePets, petSettings } from './pets.js';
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
		else if ( armed && d < INSIDE && Math.abs( speed ) < SLOW && ( car.above ?? 0 ) < 2 ) {

			armed = false;
			onArrive();

		}

	}

	function lookKey() {

		return [ ...owned() ].filter( id => /^(decor|pet|wear)-/.test( id ) ).sort().join( ',' ) + `|${ name() }|${ petAge( level() ).word }|${ JSON.stringify( petSettings() ) }`;

	}

	function build( body, want ) {

		drop();
		key = want;
		const has = new Set( want.split( '|' )[ 0 ].split( ',' ) );
		const { model, walls } = makeGarage( has, name() );
		placeOn( body, model, HOME.lat, HOME.lon, HOME_FRONT, - 0.05 );
		placeOn( body, walls, HOME.lat, HOME.lon, HOME_FRONT, - 0.05 );
		model.name = 'home-garage';
		const pets = makePets( has, level(), { W, D, H } );
		model.add( pets.group );
		body.group.add( model );
		colliders.add( walls );
		body.group.add( colliders );
		built = { model, walls, pets };

	}

	function drop() {

		if ( ! built ) return;
		for ( const object of [ built.model, built.walls ] ) {

			object.removeFromParent();
			object.traverse( child => {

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

// The garage, standing on y = 0 with its door facing −Z, and its walls' boxes (invisible). `has`:
// the decorations bought.
export function makeGarage( has, nickname = '' ) {

	const paint = DECOR.filter( item => item.paint && has.has( item.id ) ).pop()?.paint ?? PLAIN_PAINT;
	const wall = new MeshStandardMaterial( { color: paint, roughness: 0.75, metalness: 0.05 } );
	const trim = new MeshStandardMaterial( { color: 0x30343c, roughness: 0.6, metalness: 0.3 } );
	const floor = new MeshStandardMaterial( { color: 0x5b5e63, roughness: 0.95 } );
	const door = has.has( 'decor-gold' )
		? new MeshStandardMaterial( { color: 0xffc83a, roughness: 0.25, metalness: 0.85 } )
		: new MeshStandardMaterial( { color: 0x9aa0a8, roughness: 0.5, metalness: 0.4 } );
	const model = new Group();
	const z0 = - D / 2;
	// Floor, back wall, side walls and roof; the front is open but for a lintel and the rolled-up door.
	model.add( box( W, 0.12, D, floor, 0, 0.06, 0 ) );
	model.add( box( W, H, T, wall, 0, H / 2, D / 2 - T / 2 ) );
	model.add( box( T, H, D, wall, - W / 2 + T / 2, H / 2, 0 ) );
	model.add( box( T, H, D, wall, W / 2 - T / 2, H / 2, 0 ) );
	model.add( box( W + 0.6, 0.4, D + 0.6, trim, 0, H + 0.2, 0 ) );
	model.add( box( W, 1.1, T, wall, 0, H - 0.55, z0 + T / 2 ) );
	model.add( box( W - 2 * T, 0.5, 0.35, door, 0, H - 1.35, z0 + T + 0.2 ) );
	// The pad out front.
	const pad = new Mesh( new CircleGeometry( 9, 40 ), new MeshStandardMaterial( { color: 0x6c6f74, roughness: 0.9 } ) );
	pad.rotation.x = - Math.PI / 2;
	pad.position.set( 0, 0.04, z0 - 8 );
	model.add( pad );
	// A light inside, so the inside isn't black on the Moon's night side.
	const lamp = new MeshBasicMaterial( { color: 0xfff4d6 } );
	model.add( box( W * 0.6, 0.1, 0.6, lamp, 0, H - 0.08, 0 ) );

	if ( has.has( 'decor-sign' ) ) {

		const sign = new Mesh( new PlaneGeometry( 7, 1.2 ), new MeshBasicMaterial( { map: signTexture( nickname ? `${ nickname }'s garage` : 'My garage' ), transparent: true } ) );
		sign.position.set( 0, H + 1.1, z0 - 0.05 );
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
		model.add( box( W + 0.7, 0.12, 0.12, neon, 0, H + 0.45, z0 - 0.32 ) );
		model.add( box( 0.12, 0.12, D + 0.7, neon, - W / 2 - 0.32, H + 0.45, 0 ) );
		model.add( box( 0.12, 0.12, D + 0.7, neon, W / 2 + 0.32, H + 0.45, 0 ) );

	}

	if ( has.has( 'decor-dish' ) ) {

		const dish = new Mesh( new SphereGeometry( 1.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3 ), new MeshStandardMaterial( { color: 0xeeeeee, side: 2, roughness: 0.4 } ) );
		dish.rotation.x = Math.PI * 0.75;
		dish.position.set( - W / 4, H + 1.8, D / 4 );
		model.add( dish );
		const mast = cylinder( 0.08, 0.1, 1.6, trim, 8 );
		mast.position.set( - W / 4, H + 1.2, D / 4 );
		model.add( mast );
		const horn = new Mesh( new ConeGeometry( 0.12, 0.5, 8 ), trim );
		horn.position.set( - W / 4, H + 2.1, D / 4 - 0.4 );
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
	walls.add( box( W, H, T, hidden, 0, H / 2, D / 2 - T / 2 ) );
	walls.add( box( T, H, D, hidden, - W / 2 + T / 2, H / 2, 0 ) );
	walls.add( box( T, H, D, hidden, W / 2 - T / 2, H / 2, 0 ) );
	return { model, walls };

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
