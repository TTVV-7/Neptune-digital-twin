// City Drive's day, night and weather hold steady (daytime.js, weather.js, reflections.js, visit.js): a whole
// day run frame by frame with nothing drawn, looking for anything that changes in one step.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';

const store = new Map();
globalThis.sessionStorage = { getItem: k => store.get( k ) ?? null, setItem: ( k, v ) => void store.set( k, v ), removeItem: k => void store.delete( k ) };
// (The flakes' and drops' pictures aren't looked at.)
const any = new Proxy( () => any, { get: ( _, k ) => k === Symbol.toPrimitive ? () => 0 : any, set: () => true } );
globalThis.window = any;
globalThis.document = { createElement: () => ( { getContext: () => any } ), createElementNS: () => ( {} ) };
const { startDaytime } = await import( '../src/drive-app/city/daytime.js' );
const { startWeather } = await import( '../src/drive-app/city/weather.js' );
const { startReflections } = await import( '../src/drive-app/city/reflections.js' );
const { visitNote } = await import( '../src/drive-app/city/visit.js' );

const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
function page() {

	const uniforms = {};
	for ( const k of [ 'zenith', 'horizon', 'cloudLight', 'cloudDark' ] ) uniforms[ k ] = { value: new Color() };
	for ( const k of [ 'cover', 'sunShare', 'night', 'glow' ] ) uniforms[ k ] = { value: 0 };
	for ( const k of [ 'sunDir', 'moonDir' ] ) uniforms[ k ] = { value: new Vector3() };
	const sky = { dome: { material: { uniforms } } }, scene = new Scene(), toward = new Vector3();
	scene.fog = new Fog( 0, 800, 2200 );
	const lights = { sun: new DirectionalLight(), hemisphere: new HemisphereLight() };
	const fog = { near: 800, far: 2200, colour: new Color() };
	const weather = startWeather( { scene, camera: new PerspectiveCamera(), lights, sky, driver: {}, fog, where: () => [ 0, 0 ] } );
	const daytime = startDaytime( { lights, sky, toward, base: weather.base, fog: fog.colour, air: new Color() } );
	const reflections = startReflections( uniforms );
	let map = null, draws = 0;
	return { weather, daytime, toward, lights, get draws() { return draws; }, frame( dt = 1 / 30 ) {

		weather.update( dt );
		daytime.update( dt, true );
		const { again, share } = reflections.update( dt, daytime.state.hour, weather.flashing );
		if ( again ) { map = ( lum( uniforms.zenith.value ) + 0.3 * lum( uniforms.horizon.value ) ) * ( 1 - uniforms.cover.value ) + 0.6 * lum( uniforms.cloudLight.value ) * uniforms.cover.value; draws ++; }
		return {
			sun: lights.sun.intensity * lum( lights.sun.color ), sky: lights.hemisphere.intensity * lum( lights.hemisphere.color ),
			map: map * share * scene.environmentIntensity, warmth: daytime.state.warmth, sunlit: daytime.state.sunlit, night: daytime.state.night,
			toward: toward.clone(),
		};

	} };

}

beforeEach( () => store.clear() );

test( 'a whole day goes by with nothing changing in one step', () => {

	const p = page(), hours = [];
	let last = null, t = 0;
	for ( ; t < 45 * 60; t += 1 / 30 ) {

		const now = p.frame();
		hours.push( p.daytime.state.hour );
		if ( last ) {

			for ( const k of [ 'sun', 'sky', 'warmth', 'sunlit', 'night' ] ) assert.ok( Math.abs( now[ k ] - last[ k ] ) < 0.02, `${ k } jumps ${ last[ k ] } to ${ now[ k ] } at ${ p.daytime.state.hour }` );
			// What the map shows of the sky, as strongly as it's shown.
			assert.ok( Math.abs( now.map / last.map - 1 ) < 0.08, `the reflections jump ${ now.map / last.map } at ${ p.daytime.state.hour }` );
			// The light's way only swings over to the moon with none of it, nor its warmth, showing.
			if ( now.toward.angleTo( last.toward ) > 0.05 ) assert.ok( now.sun < 0.01 && last.warmth < 0.02 && last.sunlit < 0.01, `the light swings round lit at ${ p.daytime.state.hour }` );

		}

		last = now;

	}

	assert.ok( p.draws < 90, `${ p.draws } drawings of the reflections in a day` );
	const dusk = hours.findIndex( h => h > 18.6 ) / 30 / 60;
	assert.ok( dusk > 7 && dusk < 10, `${ dusk } minutes of day before the sun gets low` );
	const round = hours.findIndex( ( h, i ) => i > 60000 && h >= 14.9 && hours[ i - 1 ] < 14.9 ) / 30 / 60;
	assert.ok( round > 38 && round < 45, `a day takes ${ round } minutes` );

} );

test( 'a picked time is glided to, forwards', () => {

	const p = page();
	p.frame();
	p.daytime.set( 'dawn' );
	let last = p.daytime.state.hour;
	for ( let i = 0; i < 90; i ++ ) {

		p.frame();
		const step = ( p.daytime.state.hour - last + 24 ) % 24;
		assert.ok( step < 0.6, `${ step } hours in a frame` );
		last = p.daytime.state.hour;

	}

	assert.equal( last, 6.85 );
	assert.equal( p.daytime.name, 'Dawn' );

} );

test( 'the hour and the picks carry on to the next place, and a new visit starts on a clear afternoon', () => {

	const p = page();
	for ( let i = 0; i < 30 * 60 * 12; i ++ ) p.frame();
	const was = p.daytime.state.hour;
	assert.ok( was > 19 );
	let next = page();
	assert.ok( Math.abs( next.daytime.state.hour - was ) < 0.1, `${ next.daytime.state.hour } after ${ was }` );
	next.daytime.set( 'night' );
	next.weather.pick( 'rain' );
	next = page();
	assert.equal( next.daytime.state.hour, 22.5 );
	assert.equal( next.daytime.name, 'Night' );
	assert.equal( next.weather.id, 'rain' );
	assert.equal( next.weather.state.shown, 1, 'raining already, not coming on again' );
	// Left alone for an hour.
	for ( const [ k, v ] of store ) store.set( k, JSON.stringify( { ...JSON.parse( v ), at: Date.now() - 3600000 } ) );
	next = page();
	assert.equal( next.daytime.state.hour, 14.9 );
	assert.equal( next.weather.id, 'clear' );
	assert.equal( visitNote( 'x', { storage: null } ).read(), null );

} );

test( 'weather coming on and going, and lightning, leave the reflections in step', () => {

	const p = page();
	for ( let i = 0; i < 60; i ++ ) p.frame();
	for ( const kind of [ 'storm', 'snow', 'clear' ] ) {

		p.weather.pick( kind );
		let last = p.frame(), draws = p.draws;
		for ( let i = 0; i < 30 * 40; i ++ ) {

			const now = p.frame();
			if ( ! p.weather.flashing ) assert.ok( Math.abs( now.map / last.map - 1 ) < 0.12, `${ kind } frame ${ i }: ${ now.map / last.map } draws ${ p.draws - draws } shown ${ p.weather.state.shown }` );
			if ( p.weather.flashing ) assert.equal( p.draws, draws, 'not drawn in a flash' );
			draws = p.draws;
			last = now;

		}

	}

} );
