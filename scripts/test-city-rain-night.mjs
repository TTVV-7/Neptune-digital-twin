// npm run test:city-rain-night: City Drive's light beams in the rain (src/drive-app/city/beams.js), the lamps
// they're under (lighting.js) and the weather that shows them (weather.js), with nothing drawn.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene } from 'three';

const store = new Map();
globalThis.sessionStorage = { getItem: k => store.get( k ) ?? null, setItem: ( k, v ) => void store.set( k, v ), removeItem: k => void store.delete( k ) };
const any = new Proxy( () => any, { get: ( _, k ) => k === Symbol.toPrimitive ? () => 0 : any, set: () => true } );
globalThis.window = any;
globalThis.document = { createElement: () => ( { getContext: () => any } ), createElementNS: () => ( {} ) };
const { MOST, REACH, lightBeams } = await import( '../src/drive-app/city/beams.js' );
const { cityLights, NIGHT } = await import( '../src/drive-app/city/lighting.js' );
const { startWeather } = await import( '../src/drive-app/city/weather.js' );

const street = ( count, more = {} ) => Array.from( { length: count }, ( _, i ) => ( { e: 0, n: i * 5, heading: Math.PI / 2, ...more } ) );
const camera = new PerspectiveCamera();
camera.position.set( 0, 3, 0 );
function lit( lamps ) {

	NIGHT.value = 1;
	const lights = cityLights( { lamps, at: () => 2 } );
	lights.update( camera, 1 );
	return lights;

}

beforeEach( () => store.clear() );

test( 'the lamps nearest the camera, nearest first, and how far they go', () => {

	const lights = lit( street( 80 ) ), found = lights.closest( 0, 0, 10, 130 );
	assert.equal( found.length, 10 );
	assert.ok( found.every( ( lamp, i ) => ! i || lamp.away >= found[ i - 1 ].away ) );
	assert.ok( found.reach > found[ 9 ].away && found.reach < 130, 'they fade out by the first that\'s left out' );
	assert.equal( found[ 0 ].foot, 2 );
	assert.equal( lights.closest( 0, 0, 10, 12 ).reach, 12 );
	lights.dispose();

} );

test( 'no beam under a lamp that\'s knocked over, unseen or a floodlight', () => {

	const lights = lit( [ ...street( 1, { down: true } ), ...street( 1, { unseen: true } ), ...street( 1, { flood: true, top: 20 } ), ...street( 1 ) ] );
	assert.equal( lights.closest( 0, 0, 10, 130 ).length, 1 );
	lights.dispose();

} );

test( 'beams by night in the rain, none by day or in clear air, and never more than there\'s room for', () => {

	const lights = lit( street( 300 ) ), beams = lightBeams();
	const frame = ( air, night ) => {

		beams.begin( camera, air, night, 1 );
		beams.car( 0, 0, 2, 0, 0, 2, 1.8, 0.7, 1, true );
		for ( let i = 0; i < 90; i ++ ) beams.car( 3, i, 2, 0, 0, 2, 1.8 );
		beams.lamps( lights );
		beams.end();
		return beams.count;

	};
	assert.equal( frame( 0, 1 ), 0 );
	assert.equal( frame( 1, 0 ), 0 );
	assert.equal( beams.mesh.visible, false );
	const count = frame( 1, 1 );
	assert.ok( count > 20 && count <= MOST, `${ count } of ${ MOST }` );
	assert.equal( beams.mesh.visible, true );
	const { from, tint } = beams.mesh.geometry.attributes;
	for ( let i = 0; i < count; i ++ ) assert.ok( Math.hypot( from.getX( i ), from.getZ( i ) ) <= REACH + 5 && tint.getW( i ) > 0 );
	lights.dispose();

} );

test( 'rain and fog show a beam, clear and cloudy air don\'t', () => {

	const uniforms = {};
	for ( const k of [ 'zenith', 'horizon', 'cloudLight', 'cloudDark' ] ) uniforms[ k ] = { value: new Color() };
	for ( const k of [ 'cover', 'sunShare' ] ) uniforms[ k ] = { value: 0 };
	const scene = new Scene();
	scene.fog = new Fog( 0, 800, 2200 );
	const weather = startWeather( { scene, camera, lights: { sun: new DirectionalLight(), hemisphere: new HemisphereLight() }, sky: { dome: { material: { uniforms } } }, driver: {}, fog: { near: 800, far: 2200, colour: new Color() }, where: () => [ 0, 0 ] } );
	const thick = id => { weather.pick( id ); weather.settle(); weather.update( 1 / 60 ); return weather.thick; };
	assert.equal( weather.thick, 0 );
	for ( const id of [ 'rain', 'storm', 'snow', 'fog' ] ) assert.ok( thick( id ) > 0.5, id );
	for ( const id of [ 'clouds', 'clear' ] ) assert.equal( thick( id ), 0, id );

} );
