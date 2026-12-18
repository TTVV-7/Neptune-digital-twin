import { BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DoubleSide, EdgesGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import './ball-roll.css';
import { BALL, BALL_WORLD, DOME, KEEP, ballAhead, domeAt, edgeAt, footAt, hitByCar, hitTricks, inDome, keepCar, kickStep, latLonOf, localOf, newTally, stepBall } from './ball-rules.js';
import { placeOn } from './world-hardware.js';
import { WORLDS } from './worlds.js';

// The giant ball on Ceres (docs/world-drive.md, "The giant ball on Ceres"; ball-rules.js has its
// physics and points): put down ahead of the car on every drop-in on Ceres, pushed and knocked
// anywhere across its real ground (body.js's heights, craters and all), and brought back ahead of
// the car if it's left KEEP.leash m behind. It plays in a glass dome (DOME) put down round it, which
// it bounces off and never leaves; the car drives in and out by its doors, and under it the car's
// gravity is heavier (gravity(), which main.js gives the Driver). The ball cam (Y, or the chip's
// button) keeps the chase camera looking at the ball while it's near (FOCUS_NEAR m). Its model is made in Blender (scripts/blender/
// ceres-ball.py, packed to rides/ceres-ball.glb), fetched the first time it's needed; a plain
// sphere stands in until then. Hits are stunt tricks (driver.payTricks). Nothing here talks to the
// Worker: it costs nothing to run. The longest kick is kept in this browser.

export const BALL_FILE = 'rides/ceres-ball.glb';
const KEY = 'world-drive.ball-longest';
const CAM_KEY = 'world-drive.ball-cam';
// The ball cam looks at the ball only while it's this near (m), so it never swings the view round
// to a ball left kilometres away.
const FOCUS_NEAR = 350;
const _ball = new Vector3();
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

function camSaved() {

	try {

		return localStorage.getItem( CAM_KEY ) !== 'off';

	} catch {

		return true;

	}

}

// app: bodyOf( id ), driver, root (#drive-ui), toast( text, ms ), stats, busy() (a challenge's run:
// no ball then).
export function createBallRoll( { bodyOf, driver, root, toast = () => {}, stats = null, busy = () => false } ) {

	let world = null;
	let body = null;
	// The ball, in its frame: { x, y, z, vx, vy, vz, grounded }, and the frame's origin { lat, lon }.
	let ball = null;
	let origin = null;
	// Its dome, in the same frame: { x, y, z }, and what's drawn of it ({ group, walls }).
	let dome = null;
	let domeDrawn = null;
	// The car under the dome now (its gravity: gravity()).
	let carIn = false;
	// The ball cam: wanted (kept in this browser), and on now (wanted, with the ball near).
	let cam = camSaved();
	let camNow = false;
	// The dome's walls the car hits (main.js adds this to what the Driver raycasts).
	const colliders = new Group();
	colliders.name = 'ball-dome-colliders';
	let tally = newTally( saved() );
	// What's drawn: { group (the ball, turning), spin (its turn so far), shadow }.
	let drawn = null;
	let last = null;
	// A new place dropped into: the ball's put ahead of the car again.
	let fresh = true;
	const hud = makeHud( root, () => setCam( ! cam ) );
	// The ball cam's camera: the Driver asks where to look (the ball's middle, in the scene's frame).
	driver.focus = () => drawn?.group.parent ? drawn.group.getWorldPosition( _ball ) : null;

	function setCam( on ) {

		cam = on;
		try {

			localStorage.setItem( CAM_KEY, on ? 'on' : 'off' );

		} catch {}
		hud.flash( on ? 'Ball cam on' : 'Ball cam off' );

	}

	// Y: the ball cam on or off, while the ball's about.
	addEventListener( 'keydown', event => {

		if ( event.code !== 'KeyY' || event.repeat || event.ctrlKey || event.metaKey || event.altKey ) return;
		if ( /^(INPUT|TEXTAREA|SELECT)$/.test( event.target?.tagName ?? '' ) || event.target?.isContentEditable ) return;
		if ( world !== BALL_WORLD || ! ball || chipHidden() ) return;
		setCam( ! cam );

	} );
	const chipHidden = () => !! root?.querySelector( '.ball-chip' )?.hidden;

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
			carIn = false;
			focus( false );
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
			if ( dome ) {

				dome.x -= ball.x;
				dome.y -= ball.y;

			}
			ball.x = 0;
			ball.y = 0;

		}
		// The car's velocity, from where it was (none on a jump of more than 30 m: a reset).
		let was = last && Math.hypot( x - last.x, y - last.y, z - last.z ) < 30 ? last : null;
		// Through the dome's glass but not a door: back on the side it came from, bounced back off it.
		const back = driver.active && ! driver.aircraft?.on ? keepCar( dome, was, { x, y }, dome ? z - dome.z - footAt( dome, Math.atan2( x - dome.x, y - dome.y ) ) : 0 ) : null;
		if ( back && driver.moveBy?.( back.x - x, back.y - y, driver.heading ) ) {

			driver.speed = - ( driver.speed ?? 0 ) * 0.3;
			( { x, y } = back );
			was = null;

		}
		const carNow = { x, y, z, heading: driver.heading ?? 0, half: driver.half?.z ?? 2, vx: 0, vy: 0, vz: 0 };
		if ( was ) {

			const k = 1 / Math.max( dt, 1e-3 );
			carNow.vx = ( x - last.x ) * k;
			carNow.vy = ( y - last.y ) * k;
			carNow.vz = ( z - last.z ) * k;

		}
		last = { x, y, z };

		tally.time += dt;
		stepBall( ball, dt, ground, BALL.gravity, dome );
		carIn = inDome( dome, x, y );
		let hitNow = false;
		if ( driver.active && ! driver.aircraft?.on ) {

			// Met along the way it came this frame (a few cm at a time), not only where it is now: a
			// slow frame on a phone moves a fast car a metre or two, deep into the ball, and a touch
			// that deep points up through it.
			const steps = was ? Math.min( 10, Math.ceil( Math.hypot( x - was.x, y - was.y, z - was.z ) / 0.3 ) ) : 1;
			let hit = null;
			for ( let i = 1; i <= steps && ! hit; i ++ ) {

				const k = i / steps;
				hit = hitByCar( ball, was ? { ...carNow, x: was.x + ( x - was.x ) * k, y: was.y + ( y - was.y ) * k, z: was.z + ( z - was.z ) * k } : carNow );

			}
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
		const away = Math.max( 0, Math.hypot( ball.x - x, ball.y - y ) - BALL.radius );
		// Under the dome, the ball cam's always looking at the ball; with no dome, while it's near.
		focus( cam && ( dome ? carIn : away < FOCUS_NEAR ) );
		hud.show( { away, touches: tally.touches, longest: tally.longest, cam } );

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
		const ground = groundIn();
		ball = ballAhead( 0, 0, driver.heading ?? 0, ground );
		dome = domeAt( ball.x, ball.y, ground, driver.heading ?? 0 );
		tally.kick = null;
		build();
		buildDome( driver.heading ?? 0 );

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

	// The ball cam on or off in the Driver.
	function focus( on ) {

		camNow = on;
		driver.focusOn = on;

	}

	// The dome: glass panels on a steel frame, its doors open (domeShape), and its walls as the
	// car's colliders. Turned so its doors are at DOME.doors from the way the car faced.
	function buildDome( heading ) {

		removeDome();
		if ( ! body || ! dome ) return;
		const { group, walls } = domeShape( dome );
		const [ lat, lon ] = latLonOf( origin, radius(), dome.x, dome.y );
		placeOn( body, group, lat, lon, heading, 0 );
		placeOn( body, walls, lat, lon, heading, 0 );
		group.name = 'ball-dome';
		body.group.add( group );
		colliders.add( walls );
		body.group.add( colliders );
		domeDrawn = { group, walls };

	}

	function removeDome() {

		if ( ! domeDrawn ) return;
		for ( const object of [ domeDrawn.group, domeDrawn.walls ] ) {

			object.removeFromParent();
			object.traverse( child => {

				child.geometry?.dispose();
				if ( child.material && ! child.material.userData.shared ) child.material.dispose();

			} );

		}
		colliders.removeFromParent();
		domeDrawn = null;

	}

	function remove() {

		removeDome();
		dome = null;
		carIn = false;
		focus( false );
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
		colliders,
		// The car's gravity under the dome (a share of the Earth's), or null (the world's own).
		gravity() {

			return carIn && world === BALL_WORLD && ! busy() ? DOME.carGravity : null;

		},
		// The ball cam on or off (the chip's button, Y).
		setCam,
		// Whether a place (degrees) is under the dome: finds.js leaves out a Discovery's beacon there.
		covers( lat, lon ) {

			if ( ! dome || ! origin || world !== BALL_WORLD ) return false;
			const { x, y } = localOf( origin, radius(), lat, lon );
			return inDome( dome, x, y );

		},
		// A drop-in somewhere new: the ball's put ahead of the car there.
		dropping() {

			fresh = true;

		},
		// The tests: the ball and the tally.
		get state() {

			return {
				ball: ball && { ...ball }, origin: origin && { ...origin }, car: last && { ...last },
				touches: tally.touches, longest: tally.longest, model: !! drawn && ! drawn.stand.parent,
				dome: dome && { ...dome }, domeShown: !! domeDrawn?.group.parent, carIn, cam, camNow,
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

// The dome, in its own frame (y up, its middle on the floor, the car's way -z at heading 0, so
// the doors at DOME.doors are ±x): { group (glass, frame, door arches, floor ring), walls (the
// car's colliders: the glass up to DOME.wallHigh and the skirt, doors left open) }.
// (Rows low enough that the bottom one, cut away for the doors, is under the ball: 58 m high in
// 20 rows, 4.5 m.)
const ROUND = 96;
const ROWS = 20;
const glassLook = new MeshStandardMaterial( { color: 0xbfe9f2, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false } );
const frameLook = new LineBasicMaterial( { color: 0xd9e4ea, transparent: true, opacity: 0.55 } );
const steelLook = new MeshStandardMaterial( { color: 0xc8d2d8, roughness: 0.35, metalness: 0.8 } );
const lampLook = new MeshBasicMaterial( { color: 0x2fe6c8 } );
const hiddenLook = new MeshBasicMaterial( { visible: false, side: DoubleSide } );
for ( const look of [ glassLook, frameLook, steelLook, lampLook, hiddenLook ] ) look.userData.shared = true;

// Whether a panel with its middle at angle `a` (radians round from +x toward -z... as SphereGeometry
// lays them) and height y is a door's.
function inDoor( x, z, y ) {

	if ( y > DOME.doorHigh + 0.5 ) return false;
	return DOME.doors.some( heading => {

		const h = heading * Math.PI / 180;
		// The door's way out, in this frame (heading 0 is -z, 90 is +x).
		const [ ox, oz ] = [ Math.sin( h ), - Math.cos( h ) ];
		const along = x * ox + z * oz;
		const across = Math.abs( - x * oz + z * ox );
		return along > 0 && across < DOME.door / 2;

	} );

}

// The triangles of `geometry` (scaled) not in a door, as a plain (unindexed) geometry; `top`: only
// those under this height.
function cutDoors( geometry, top = Infinity ) {

	const flat = geometry.toNonIndexed();
	const p = flat.attributes.position;
	const kept = [];
	for ( let i = 0; i < p.count; i += 3 ) {

		let [ x, y, z ] = [ 0, 0, 0 ];
		for ( let k = 0; k < 3; k ++ ) {

			x += p.getX( i + k ) / 3;
			y += p.getY( i + k ) / 3;
			z += p.getZ( i + k ) / 3;

		}
		if ( y > top || inDoor( x, z, y ) ) continue;
		for ( let k = 0; k < 3; k ++ ) kept.push( p.getX( i + k ), p.getY( i + k ), p.getZ( i + k ) );

	}
	flat.dispose();
	const out = new BufferGeometry();
	out.setAttribute( 'position', new Float32BufferAttribute( kept, 3 ) );
	out.computeVertexNormals();
	return out;

}

// The dome's shape fitted to the ground round its foot (ball-rules.js's domeAt): each point of
// `geometry` (in the dome's frame) lifted by the foot's rise at its bearing, less the higher it is,
// none at the top; under the floor (the skirt), all of it.
function fitFoot( geometry, dome ) {

	const p = geometry.attributes.position;
	const turn = ( dome.heading ?? 0 ) * Math.PI / 180;
	for ( let i = 0; i < p.count; i ++ ) {

		const [ x, y, z ] = [ p.getX( i ), p.getY( i ), p.getZ( i ) ];
		const lift = footAt( dome, turn + Math.atan2( x, - z ) );
		p.setY( i, y + lift * ( y > 0 ? Math.max( 0, 1 - y / DOME.height ) : 1 ) );

	}
	p.needsUpdate = true;
	geometry.computeVertexNormals();
	geometry.computeBoundingSphere();
	return geometry;

}

// A steel tube `thick` m round, along the oval a m across (x) and b m along (z), at the floor.
function ovalRing( a, b, thick ) {

	const points = [];
	for ( let i = 0; i < ROUND * 2; i ++ ) {

		const t = i / ( ROUND * 2 ) * Math.PI * 2;
		points.push( new Vector3( Math.sin( t ) * a, 0.2, - Math.cos( t ) * b ) );

	}
	return new TubeGeometry( new CatmullRomCurve3( points, true ), ROUND * 2, thick, 6, true );

}

function domeShape( dome ) {

	const { height: h, skirt } = DOME;
	// (Its oval: width across, x; length along, z.)
	const [ a, b ] = [ DOME.width / 2, DOME.length / 2 ];
	const shell = new SphereGeometry( 1, ROUND, ROWS, 0, Math.PI * 2, 0, Math.PI / 2 ).scale( a, h, b );
	const skirtShape = new CylinderGeometry( 1, 1, skirt, ROUND, 1, true ).scale( a, 1, b ).translate( 0, - skirt / 2, 0 );
	const fit = geometry => fitFoot( geometry, dome );
	const group = new Group();
	const glass = new Mesh( fit( cutDoors( shell ) ), glassLook );
	glass.renderOrder = 2;
	const sides = new Mesh( fit( cutDoors( skirtShape ) ), glassLook );
	const frame = new LineSegments( new EdgesGeometry( fit( cutDoors( shell ) ), 5 ), frameLook );
	const lowFrame = new LineSegments( new EdgesGeometry( fit( cutDoors( skirtShape ) ), 5 ), frameLook );
	group.add( glass, sides, frame, lowFrame );
	// A steel ring round its foot and the doors' arches, lit along the top.
	const ring = new Mesh( fit( ovalRing( a, b, 0.35 ) ), steelLook );
	group.add( ring );
	for ( const heading of DOME.doors ) {

		const arch = new Group();
		// (Its posts reach a couple of metres into the ground, for the slope across the door.)
		const post = new BoxGeometry( 0.6, DOME.doorHigh + 2, 0.6 );
		for ( const side of [ - 1, 1 ] ) {

			const leg = new Mesh( post, steelLook );
			leg.position.set( side * DOME.door / 2, DOME.doorHigh / 2 - 1, 0 );
			arch.add( leg );

		}
		const top = new Mesh( new BoxGeometry( DOME.door + 0.6, 0.6, 0.6 ), steelLook );
		top.position.y = DOME.doorHigh;
		const lamp = new Mesh( new BoxGeometry( DOME.door - 1, 0.18, 0.7 ), lampLook );
		lamp.position.y = DOME.doorHigh - 0.35;
		arch.add( top, lamp );
		const turn = heading * Math.PI / 180;
		// At the wall (where it's the door's height), square to the way out.
		const out = edgeAt( turn ) * Math.sqrt( Math.max( 0, 1 - ( DOME.doorHigh / h ) ** 2 ) );
		// (On the ground at the door: the foot's rise there.)
		arch.position.set( Math.sin( turn ) * out, footAt( dome, ( dome.heading ?? 0 ) * Math.PI / 180 + turn ), - Math.cos( turn ) * out );
		arch.rotation.y = - turn;
		group.add( arch );

	}
	group.traverse( o => {

		o.raycast = () => {};

	} );
	// The car's walls: the glass up to wallHigh and the skirt, unseen.
	const walls = new Group();
	walls.add( new Mesh( fit( cutDoors( shell, DOME.wallHigh ) ), hiddenLook ), new Mesh( fit( cutDoors( skirtShape ) ), hiddenLook ) );
	shell.dispose();
	skirtShape.dispose();
	return { group, walls };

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

function makeHud( root, onCam ) {

	const chip = document.createElement( 'div' );
	chip.className = 'ball-chip';
	chip.hidden = true;
	chip.setAttribute( 'role', 'status' );
	chip.innerHTML = '<span class="ball-dot"></span><span class="ball-text"></span><button type="button" class="ball-cam" title="Ball cam: the camera keeps the ball in view (Y)">Ball cam</button><span class="ball-flash"></span>';
	root?.append( chip );
	const text = chip.querySelector( '.ball-text' );
	const camButton = chip.querySelector( '.ball-cam' );
	camButton.addEventListener( 'click', event => {

		event.stopPropagation();
		camButton.blur();
		onCam();

	} );
	// (A touch on it isn't a touch on the drive's controls under it.)
	for ( const type of [ 'pointerdown', 'touchstart' ] ) camButton.addEventListener( type, event => event.stopPropagation(), { passive: true } );
	const flash = chip.querySelector( '.ball-flash' );
	let shown = '';
	let timer = null;
	return {
		show( { away, touches, longest, cam } ) {

			chip.hidden = false;
			camButton.classList.toggle( 'on', cam );
			camButton.setAttribute( 'aria-pressed', String( cam ) );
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
