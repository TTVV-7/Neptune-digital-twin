import { ACESFilmicToneMapping, Color, Fog, PerspectiveCamera, Raycaster, Scene, Timer, Vector3, WebGLRenderer } from 'three';
import { skyEnvironment } from './sky.js';
import { addLights } from '../../world.js';
import { ModelManager } from '../../models.js';
import { Driver } from '../../drive.js';
import { useFastRaycast } from '../../raycast.js';
import { createDriveHud } from '../../drive-hud.js';
import { loadVehicle, loadVehicles, rideLocked, specOf } from '../vehicles.js';
import { loadHero } from './hero.js';
import { buildCity, loadCity, roadGrid, roadIndex } from './build.js';
import { buildProps, loadProps } from './props.js';
import { buildLandmarks, loadLandmarks } from './landmarks.js';
import { CITIES } from './cities.js';

// City Drive (/city/, drive/city/index.html): World Drive's cars in a whole city built from
// OpenStreetMap (build.js, scripts/make-city.py) instead of Google's tiles: nothing to pay per
// visit, no daily cap, no sign-in. Pick a city, where to start and a ride, and drive: the same
// driving as World Drive (drive.js: boost, drift, stunts, R back on the road, T to fly), with Esc
// back to the menu. Rides locked in World Drive stay locked here.

const $ = id => document.getElementById( id );
const SKY = new Color( 0xdde8ef );

const renderer = new WebGLRenderer( { antialias: true, logarithmicDepthBuffer: true } );
renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$( 'app' ).append( renderer.domElement );

const scene = new Scene();
scene.background = SKY;
scene.fog = new Fog( SKY, 800, 6500 );
const lights = addLights( scene );
lights.hemisphere.intensity = 0.9;
lights.sun.intensity = 2.6;
// Keep the shadow pass local and leave touch devices their texture budget.
const shadows = navigator.maxTouchPoints === 0;
const sunOffset = lights.sun.position.clone().normalize().multiplyScalar( 100 );
if ( shadows ) {

	renderer.shadowMap.enabled = lights.sun.castShadow = true;
	scene.add( lights.sun.target );
	const shadow = lights.sun.shadow;
	shadow.mapSize.set( 1024, 1024 );
	Object.assign( shadow.camera, { left: - 40, right: 40, bottom: - 40, top: 40, far: 200 } );
	shadow.camera.updateProjectionMatrix();
	shadow.normalBias = 0.08;

}

// The sky the glass towers (and everything else a little) reflect.
const sky = skyEnvironment( renderer, { horizon: SKY, sun: sunOffset.toArray() } );
scene.environment = sky.texture;
scene.add( sky.dome );
scene.environmentIntensity = 0.55;
const camera = new PerspectiveCamera( 60, window.innerWidth / window.innerHeight, 0.5, 30000 );
camera.position.set( 0, 400, 600 );
camera.lookAt( 0, 0, 0 );

let city = null; // { spec, group, colliders }
const grounds = () => city ? [ city.colliders ] : [];
const models = new ModelManager( { getGround: grounds, renderer } );
scene.add( models.group );
const hud = createDriveHud( $( 'hud' ) );
// drive.js hands the view back to a walk controller when you get out; there's none here.
const walker = { keys: new Set(), enabled: false, yaw: 0, pitch: 0, setPose() {}, setMode() {} };
const driver = new Driver( {
	camera, models, controls: walker, getColliders: grounds, hud, onStop: () => showMenu( true ),
	fly: false, booster: true, drift: true, crash: 'launch', plane: true, effects: { detail: 1, calm: false },
} );

const state = { vehicle: null, entry: null, start: null };

// --- the menu ---------------------------------------------------------------------------

const vehicles = ( await loadVehicles() ).filter( v => ! rideLocked( v ) );
fill( $( 'city' ), CITIES.map( c => [ c.id, c.name ] ) );
fill( $( 'ride' ), vehicles.map( v => [ v.id, v.name ] ) );
$( 'city' ).addEventListener( 'change', () => openCity( $( 'city' ).value ) );
$( 'go' ).addEventListener( 'click', () => drive() );
$( 'resume' ).addEventListener( 'click', () => resume() );

function fill( select, options ) {

	select.replaceChildren( ...options.map( ( [ value, label ] ) => Object.assign( document.createElement( 'option' ), { value, textContent: label } ) ) );

}

function showMenu( paused = false ) {

	$( 'menu' ).hidden = false;
	$( 'resume' ).hidden = ! paused || ! state.entry;
	$( 'go' ).textContent = paused ? 'Start again' : 'Drive';

}

async function openCity( id ) {

	const spec = CITIES.find( c => c.id === id ) ?? CITIES[ 0 ];
	$( 'loading' ).hidden = false;
	$( 'go' ).disabled = true;
	try {

		const data = await loadCity( spec.file );
		if ( city ) {

			city.props?.dispose();
			scene.remove( city.group );
			city.group.traverse( o => o.geometry?.dispose() );

		}

		if ( state.entry ) {

			if ( driver.active ) driver.stop();
			models.remove( state.entry );
			state.entry = null;

		}

		// ?trees=0 leaves the parks' trees out (a slow computer, and the tests).
		const trees = new URLSearchParams( location.search ).get( 'trees' ) !== '0';
		const hero = await loadHero( data, shadows );
		const built = buildCity( data, { exclude: hero?.exclude } );
		if ( hero ) built.colliders.add( hero.scene );
		if ( shadows ) built.group.traverse( o => {

			if ( o.isMesh ) o.receiveShadow = true;

		} );
		useFastRaycast( built.colliders );
		scene.add( built.group );
		// Trees, lamps, signals and the rest (Blender's models), once they've loaded.
		try {

			const props = buildProps( data, await loadProps(), { at: built.heightAt, roadsNear: roadGrid( data ), nearestRoad: roadIndex( data ), trees } );
			built.group.add( props.group );
			built.props = props;

		} catch ( err ) {

			console.warn( 'City Drive: no trees or street things', err );

		}

		// The landmarks (Blender's models), solid like the buildings.
		try {

			built.colliders.add( buildLandmarks( data, await loadLandmarks(), { at: built.heightAt } ) );
			useFastRaycast( built.colliders );

		} catch ( err ) {

			console.warn( 'City Drive: no landmarks', err );

		}

		city = { spec, data, ...built };
		fill( $( 'start' ), data.starts.map( ( s, i ) => [ i, s.name ] ) );
		$( 'blurb' ).textContent = spec.blurb;
		$( 'credit' ).textContent = data.credit.replace( '(c)', '©' ).replace( ' | ', ' · ' );
		document.title = `${ spec.name } · City Drive · World Drive`;
		const query = new URLSearchParams( location.search );
		query.set( 'city', spec.id );
		history.replaceState( null, '', `?${ query }` );
		// A look over the city while the menu's up.
		const [ w, h ] = data.size;
		camera.position.set( w * 0.25, Math.max( w, h ) * 0.3, - h * 0.6 );
		camera.lookAt( 0, 0, 0 );

	} catch ( err ) {

		$( 'blurb' ).textContent = `Couldn't load ${ spec.name } (${ err.message }). Reload to try again.`;

	} finally {

		$( 'loading' ).hidden = true;
		$( 'go' ).disabled = false;

	}

}

// Put the picked ride down at the picked start (or swap rides where the car is), and drive.
async function drive() {

	if ( ! city ) return;
	const vehicle = vehicles.find( v => v.id === $( 'ride' ).value ) ?? vehicles[ 0 ];
	const start = city.data.starts[ Number( $( 'start' ).value ) || 0 ];
	const [ east, north ] = start.at;
	$( 'go' ).disabled = true;
	try {

		if ( driver.active ) driver.stop();
		if ( state.entry ) models.remove( state.entry );
		state.entry = await loadVehicle( models, vehicle, { east, north, heading: start.heading } );
		if ( shadows ) state.entry.pivot.traverse( o => {

			if ( o.isMesh ) o.castShadow = true;

		} );
		state.vehicle = vehicle;
		resume();

	} finally {

		$( 'go' ).disabled = false;

	}

}

function resume() {

	if ( ! state.entry ) return;
	$( 'menu' ).hidden = true;
	driver.start( state.entry, specOf( state.vehicle ) );

}

window.addEventListener( 'resize', () => {

	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize( window.innerWidth, window.innerHeight );

} );

const timer = new Timer();
renderer.setAnimationLoop( time => {

	timer.update( time );
	const dt = Math.min( timer.getDelta(), 0.1 );
	const { east, north } = driver;
	if ( driver.active ) driver.update( dt );
	models.update( dt );
	city?.props?.update( camera, driver, dt, east, north );
	sky.dome.position.copy( camera.position );
	if ( shadows && driver.active ) {

		const target = lights.sun.target.position;
		target.set( - driver.east, driver.y, driver.north ).multiplyScalar( 8 ).round().divideScalar( 8 );
		lights.sun.position.copy( target ).add( sunOffset );

	}
	renderer.render( scene, camera );

} );

// For the tests, and poking around from the console.
window.cityDrive = { scene, camera, driver, models, get city() {

	return city;

}, drive, openCity, groundAt };

// The height of what's driven on at (east, north): the top of a bridge's deck over the water, say.
function groundAt( east, north ) {

	const raycaster = new Raycaster( new Vector3( - east, 1000, north ), new Vector3( 0, - 1, 0 ) );
	const hit = city && raycaster.intersectObject( city.colliders, true )[ 0 ];
	return hit ? { y: hit.point.y, what: hit.object.name } : null;

}

const wanted = new URLSearchParams( location.search ).get( 'city' );
$( 'city' ).value = CITIES.some( c => c.id === wanted ) ? wanted : CITIES[ 0 ].id;
await openCity( $( 'city' ).value );
showMenu();
