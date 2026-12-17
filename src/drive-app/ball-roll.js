import { CanvasTexture, CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import './ball-roll.css';
import { BALL, BALL_WORLD, KEEP, ballAhead, hitByCar, hitTricks, kickStep, latLonOf, localOf, newTally, stepBall } from './ball-rules.js';
import { placeOn } from './world-hardware.js';
import { WORLDS } from './worlds.js';

// The giant ball on Ceres (docs/world-drive.md, "The giant ball on Ceres"; ball-rules.js has its
// physics and points): put down ahead of the car on every drop-in on Ceres, pushed and knocked
// anywhere across its real ground (body.js's heights, craters and all), and brought back ahead of
// the car if it's left KEEP.leash m behind. Its model is made in Blender (scripts/blender/
// ceres-ball.py, packed to rides/ceres-ball.glb), fetched the first time it's needed; a plain
// sphere stands in until then. Hits are stunt tricks (driver.payTricks). Nothing here talks to the
// Worker: it costs nothing to run. The longest kick is kept in this browser.

export const BALL_FILE = 'rides/ceres-ball.glb';
const KEY = 'world-drive.ball-longest';
const _q = new Quaternion();
const _axis = new Vector3();

let loading = null;
function loadBall() {

	loading ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder )
		.loadAsync( new URL( `/${ BALL_FILE }`, document.baseURI ).href )
		.then( gltf => {

			gltf.scene.traverse( o => {

				if ( ! o.isMesh ) return;
				o.castShadow = true;
				// (Not something a car's rays stand on.)
				o.raycast = () => {};

			} );
			return gltf.scene;

		} )
		.catch( error => {

			loading = null;
			throw error;

		} );
	return loading;

}

function saved() {

	try {

		return Number( localStorage.getItem( KEY ) ) || 0;

	} catch {

		return 0;

	}

}

function save( metres ) {

	try {

		localStorage.setItem( KEY, String( Math.round( metres ) ) );

	} catch {}

}

// app: bodyOf( id ), driver, root (#drive-ui), toast( text, ms ), stats, busy() (a challenge's run:
// no ball then).
export function createBallRoll( { bodyOf, driver, root, toast = () => {}, stats = null, busy = () => false } ) {

	let world = null;
	let body = null;
	// The ball, in its frame: { x, y, z, vx, vy, vz, grounded }, and the frame's origin { lat, lon }.
	let ball = null;
	let origin = null;
	let tally = newTally( saved() );
	// What's drawn: { group (the ball, turning), spin (its turn so far), shadow }.
	let drawn = null;
	let last = null;
	// A new place dropped into: the ball's put ahead of the car again.
	let fresh = true;
	const hud = makeHud( root );

	function setWorld( id ) {

		if ( id === world ) return;
		remove();
		world = id;
		fresh = true;

	}

	const radius = () => WORLDS[ BALL_WORLD ].radius;
	const groundIn = () => ( x, y ) => body.heightAt( ...latLonOf( origin, radius(), x, y ) ) ?? 0;

	// Every frame: car { lat, lon, above } while driving on the world (else null).
	function update( dt, car, { paused = false } = {} ) {

		if ( paused ) return;
		dt = Math.min( dt, 0.1 );
		if ( world !== BALL_WORLD || ! car || busy() ) {

			hud.hide();
			last = null;
			return;

		}
		body = bodyOf( world );
		if ( ! body || body.heightAt( car.lat, car.lon ) == null ) return;
		if ( fresh || ! ball ) put( car );
		const ground = groundIn();
		let { x, y } = localOf( origin, radius(), car.lat, car.lon );
		const z = body.heightAt( car.lat, car.lon ) + car.above;
		// Left far behind (or lost): back ahead of the car.
		if ( Math.hypot( ball.x - x, ball.y - y ) > KEEP.leash ) {

			put( car );
			( { x, y } = localOf( origin, radius(), car.lat, car.lon ) );
			toast( '⚪ Your ball rolled back to you.', 3000 );

		}
		// The frame kept near the ball.
		if ( Math.hypot( ball.x, ball.y ) > KEEP.reframe ) {

			const [ lat, lon ] = latLonOf( origin, radius(), ball.x, ball.y );
			if ( tally.kick ) {

				tally.kick.x -= ball.x;
				tally.kick.y -= ball.y;

			}
			x -= ball.x;
			y -= ball.y;
			if ( last ) {

				last.x -= ball.x;
				last.y -= ball.y;

			}
			origin = { lat, lon };
			ball.x = 0;
			ball.y = 0;

		}
		// The car's velocity, from where it was (none on a jump of more than 30 m: a reset).
		const carNow = { x, y, z, heading: driver.heading ?? 0, half: driver.half?.z ?? 2, vx: 0, vy: 0, vz: 0 };
		if ( last && Math.hypot( x - last.x, y - last.y, z - last.z ) < 30 ) {

			const k = 1 / Math.max( dt, 1e-3 );
			carNow.vx = ( x - last.x ) * k;
			carNow.vy = ( y - last.y ) * k;
			carNow.vz = ( z - last.z ) * k;

		}
		last = { x, y, z };

		tally.time += dt;
		stepBall( ball, dt, ground, 9.81 * ( WORLDS[ world ].gravity ?? 1 ) );
		let hitNow = false;
		if ( driver.active && ! driver.aircraft?.on ) {

			const hit = hitByCar( ball, carNow );
			if ( hit && hit.speed > 0 ) {

				hitNow = hit.speed >= 1;
				touched( hit, carNow, ground );

			}

		}
		const kicked = kickStep( tally, ball, hitNow );
		if ( kicked != null && kicked >= tally.longest && kicked > 20 ) {

			save( tally.longest );
			hud.flash( `Longest kick: ${ Math.round( kicked ) } m!` );

		} else if ( kicked != null && kicked > 30 && ! hitNow ) {

			hud.flash( `Kick: ${ Math.round( kicked ) } m` );

		}
		draw( dt, ground );
		hud.show( { away: Math.max( 0, Math.hypot( ball.x - x, ball.y - y ) - BALL.radius ), touches: tally.touches, longest: tally.longest } );

	}

	function touched( hit, car, ground ) {

		if ( hit.carSlow > 0 && Math.abs( driver.speed ) > 0 ) driver.speed = Math.sign( driver.speed ) * Math.max( 0, Math.abs( driver.speed ) - hit.carSlow );
		const above = ball.z - BALL.radius - ground( ball.x, ball.y );
		const tricks = hitTricks( tally, hit, ! driver.grounded, above );
		if ( tricks.length ) {

			driver.payTricks?.( tricks );
			stats?.add?.( 'ball', tricks[ 0 ].name === 'Big kick' ? 'kick' : 'hit' );
			// The special hits, loud.
			if ( tricks[ 0 ].points > 100 ) hud.flash( `${ tricks[ 0 ].name }! +${ tricks[ 0 ].points }` );

		}

	}

	// The ball put down ahead of the car.
	function put( car ) {

		fresh = false;
		origin = { lat: car.lat, lon: car.lon };
		last = null;
		ball = ballAhead( 0, 0, driver.heading ?? 0, groundIn() );
		tally.kick = null;
		build();

	}

	// --- drawing ---

	function build() {

		if ( drawn ) return;
		const group = new Group();
		group.name = 'ceres-ball';
		const spinner = new Group();
		// A plain sphere until the Blender model's here.
		const stand = new Mesh( new SphereGeometry( BALL.radius, 32, 20 ), new MeshStandardMaterial( { color: 0xe7eef3, roughness: 0.45 } ) );
		stand.raycast = () => {};
		spinner.add( stand );
		group.add( spinner );
		const shadow = new Mesh( new CircleGeometry( BALL.radius * 0.95, 32 ).rotateX( - Math.PI / 2 ), new MeshBasicMaterial( { map: blobPicture(), transparent: true, depthWrite: false, color: 0x000000 } ) );
		shadow.name = 'ceres-ball-shadow';
		shadow.raycast = () => {};
		drawn = { group, spinner, stand, shadow };
		loadBall().then( model => {

			if ( drawn?.group !== group ) return;
			stand.geometry.dispose();
			stand.material.dispose();
			spinner.remove( stand );
			spinner.add( model.clone() );

		} ).catch( () => {} );

	}

	function draw( dt, ground ) {

		if ( ! drawn ) return;
		const { group, spinner, shadow } = drawn;
		if ( group.parent !== body.group ) body.group.add( group, shadow );
		const [ lat, lon ] = latLonOf( origin, radius(), ball.x, ball.y );
		const under = ground( ball.x, ball.y );
		placeOn( body, group, lat, lon, 0, ball.z - under );
		// Rolling: turned about the ground's axis across its way (in the ground's frame: x east, y
		// up, z south).
		const speed = Math.hypot( ball.vx, ball.vy );
		if ( speed > 0.01 && ball.grounded ) {

			_axis.set( - ball.vy, 0, - ball.vx ).normalize();
			_q.setFromAxisAngle( _axis, speed * dt / BALL.radius );
			spinner.quaternion.premultiply( _q );

		}
		const up = Math.max( 0, ball.z - BALL.radius - under );
		placeOn( body, shadow, lat, lon, 0, 0.08 );
		shadow.scale.setScalar( 1 + up * 0.04 );
		shadow.material.opacity = 0.5 / ( 1 + up * 0.12 );

	}

	function remove() {

		if ( drawn ) {

			drawn.group.removeFromParent();
			drawn.shadow.removeFromParent();
			drawn.shadow.geometry.dispose();
			drawn.shadow.material.map?.dispose();
			drawn.shadow.material.dispose();

		}
		drawn = null;
		ball = null;
		last = null;
		hud.hide();

	}

	return {
		setWorld,
		update,
		// A drop-in somewhere new: the ball's put ahead of the car there.
		dropping() {

			fresh = true;

		},
		// The tests: the ball and the tally.
		get state() {

			return {
				ball: ball && { ...ball }, origin: origin && { ...origin }, car: last && { ...last },
				touches: tally.touches, longest: tally.longest, model: !! drawn && ! drawn.stand.parent,
			};

		},
		// The tests: the ball put somewhere near the car, going some way ({ x, y } m from the car,
		// z m over the ground, vx, vy, vz).
		place( at ) {

			if ( ! ball || ! last ) return;
			const x = last.x + ( at.x ?? 0 );
			const y = last.y + ( at.y ?? 0 );
			ball = { x, y, z: groundIn()( x, y ) + BALL.radius + ( at.z ?? 0 ), vx: at.vx ?? 0, vy: at.vy ?? 0, vz: at.vz ?? 0, grounded: false };

		},
	};

}

function blobPicture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const g = canvas.getContext( '2d' );
	const grad = g.createRadialGradient( 64, 64, 0, 64, 64, 64 );
	grad.addColorStop( 0, 'rgba( 255, 255, 255, 1 )' );
	grad.addColorStop( 1, 'rgba( 255, 255, 255, 0 )' );
	g.fillStyle = grad;
	g.fillRect( 0, 0, 128, 128 );
	return new CanvasTexture( canvas );

}

// --- the chip ---

function makeHud( root ) {

	const chip = document.createElement( 'div' );
	chip.className = 'ball-chip';
	chip.hidden = true;
	chip.setAttribute( 'role', 'status' );
	chip.innerHTML = '<span class="ball-dot"></span><span class="ball-text"></span><span class="ball-flash"></span>';
	root?.append( chip );
	const text = chip.querySelector( '.ball-text' );
	const flash = chip.querySelector( '.ball-flash' );
	let shown = '';
	let timer = null;
	return {
		show( { away, touches, longest } ) {

			chip.hidden = false;
			const where = away < 4 ? 'Ball' : `Ball · ${ away < 1000 ? `${ Math.round( away ) } m` : `${ ( away / 1000 ).toFixed( 1 ) } km` } away`;
			const line = `${ where }${ touches ? ` · ${ touches } touch${ touches === 1 ? '' : 'es' }` : ' · drive into it!' }${ longest >= 20 ? ` · Longest kick ${ Math.round( longest ) } m` : ' · 72+ km/h for a Big kick' }`;
			if ( line === shown ) return;
			shown = line;
			text.textContent = line;

		},
		hide() {

			chip.hidden = true;

		},
		flash( words ) {

			flash.textContent = words;
			flash.classList.remove( 'on' );
			void flash.offsetWidth;
			flash.classList.add( 'on' );
			clearTimeout( timer );
			timer = setTimeout( () => flash.classList.remove( 'on' ), 2200 );

		},
	};

}
