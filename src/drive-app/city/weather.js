import { Color, MathUtils, Vector3 } from 'three';
import { lookOf, windOf } from '../weather-rules.js';
import { flakes, splashes, streaks } from '../weather.js';
import { RISE, VALUES } from './lighting.js';
import { visitNote } from './visit.js';
import { SNOWFALL } from './snow.js';

// City Drive's weather: the main game's looks (weather-rules.js: the same skies, fog, light, rain
// and snow, and the same falling streaks and flakes from weather.js) on a city we light ourselves,
// so here the sun really dims, the clouds close over, the streets darken when wet or whiten under
// snow, and the tyres hold less (`surface`, read by drive.js's gripOf). Picked by hand from WEATHERS,
// for the visit (visit.js: a new one starts clear);
// Live asks the Worker what it's doing there now (/api/weather, which answers only who may have it).

// grip: the share of the ride's own it holds; oversteer: how readily a held turn swings the tail
// (drive-surface.js); wet, white: how much the ground darkens or whitens.
export const WEATHERS = [
	{ id: 'clear', name: 'Clear' },
	{ id: 'clouds', name: 'Overcast', answer: { kind: 'clouds', cloud: 1, wind: 3, windFrom: 250 } },
	{ id: 'rain', name: 'Rain', answer: { kind: 'rain', strength: 'moderate', cloud: 1, wind: 6, windFrom: 240 } },
	{ id: 'storm', name: 'Thunderstorm', answer: { kind: 'storm', cloud: 1, wind: 15, windFrom: 230 } },
	{ id: 'snow', name: 'Snow', answer: { kind: 'snow', strength: 'moderate', cloud: 1, wind: 3, windFrom: 320 } },
	{ id: 'fog', name: 'Fog', answer: { kind: 'fog', cloud: 1, wind: 1, windFrom: 270 } },
	{ id: 'live', name: 'Live' },
];

// What each kind does to the road.
const ROAD = {
	rain: { light: { grip: 0.8, oversteer: 0.4, wet: 0.7 }, moderate: { grip: 0.68, oversteer: 0.6, wet: 1 }, heavy: { grip: 0.58, oversteer: 0.8, wet: 1 } },
	storm: { grip: 0.58, oversteer: 0.8, wet: 1 },
	snow: { light: { grip: 0.55, oversteer: 0.9, white: 0.5 }, moderate: { grip: 0.44, oversteer: 1.2, white: 0.85 }, heavy: { grip: 0.36, oversteer: 1.4, white: 1 } },
	fog: { grip: 0.92, oversteer: 0.2, wet: 0.35 },
};
export function roadOf( answer ) {

	const entry = answer ? ROAD[ answer.kind ] : null;
	if ( ! entry ) return { grip: 1, oversteer: 0, wet: 0, white: 0 };
	return { wet: 0, white: 0, ...( entry.grip ? entry : entry[ answer.strength ] ?? entry.moderate ) };

}

// The drops light up where they fall through a lamp's light or the ride's headlights (lighting.js's numbers).
function rainInLight( material ) {

	Object.assign( material.uniforms, Object.fromEntries( [ 'cityLamps', 'cityLampAt', 'cityNight', 'cityBeamAt', 'cityBeamTo' ].map( key => [ key, { value: VALUES[ key ] } ] ) ) );
	material.vertexShader = material.vertexShader
		.replace( '#include <common>', /* glsl */`#include <common>
uniform sampler2D cityLamps;
uniform vec4 cityLampAt;
uniform vec4 cityNight;
uniform vec3 cityBeamAt;
uniform vec3 cityBeamTo;
varying vec3 vCaught;` )
		.replace( 'vec3 along =', /* glsl */`vCaught = vec3( 0.0 );
				if ( cityNight.x > 0.01 ) {
					vec4 lamps = textureLod( cityLamps, ( p.xz - cityLampAt.xy ) * cityLampAt.w + 0.5, 0.0 );
					// (Narrower the higher: only near under the lamp itself, up by its head.)
					float up = p.y - cityLampAt.z - ( lamps.a - 0.5 ) * ${ ( RISE * 2 ).toFixed( 1 ) }, most = max( lamps.r, lamps.b );
					vCaught = lamps.rgb * smoothstep( 0.0, 0.25, most - 0.25 - 0.07 * max( up, 0.0 ) ) * ( 1.0 - smoothstep( 7.0, 8.6, up ) ) * 1.1;
					vec3 toP = p - cityBeamAt;
					float far = length( toP ), ahead = dot( toP / max( far, 0.01 ), cityBeamTo );
					vCaught += vec3( 1.0, 0.95, 0.84 ) * cityNight.z * smoothstep( 0.93, 0.99, ahead ) * 1.8 / ( 1.0 + far * far / 160.0 );
					// (Not the few right at the eye, which are as long as the picture.)
					vCaught *= min( 1.0, cityNight.x * 1.6 ) * smoothstep( 3.0, 16.0, distance( p, cameraPosition ) );
				}
				vec3 along =` );
	material.fragmentShader = material.fragmentShader
		.replace( 'uniform float day;', 'uniform float day;\nvarying vec3 vCaught;' )
		.replace( /\}\s*$/, '\tgl_FragColor.rgb += vCaught;\n\tgl_FragColor.a = min( 1.0, gl_FragColor.a * ( 1.0 + 1.0 * max( vCaught.r, vCaught.b ) ) );\n}\n' );

}

const EASE = 2.5;
const LIGHTNING = [ 6, 16 ];
const SNOW = new Color( 0xf2f5fa );
const _c = new Color();
const _centre = new Vector3();

// scene, camera, lights ({ sun, hemisphere }), sky (sky.js's: its dome's material takes the clouds),
// driver; fog: { near, far, colour } as the city draws on a clear day (main.js keeps it current);
// where(): [ lat, lon ] of the city, for Live; small: a phone (fewer drops).
export function startWeather( { scene, camera, lights, sky, driver, fog, where, small = false, onNone = null } ) {

	const base = { sun: lights.sun.intensity, sky: lights.hemisphere.intensity, env: scene.environmentIntensity, zenith: sky.dome.material.uniforms.zenith.value.clone(), horizon: sky.dome.material.uniforms.horizon.value.clone(), cloud: new Color( 0xffffff ), shade: new Color( 0xc7ccd6 ), dim: 1 };
	const note = visitNote( 'weather' );
	let id = note.read() ?? 'clear', noted = 0;
	if ( ! WEATHERS.some( w => w.id === id ) || id === 'live' ) id = 'clear';
	let live = null;
	// The answer wanted, and the one drawn (it fades out before the next fades in).
	let drawn = null, look = null, road = roadOf( null ), shown = 0, time = 0;
	let nextFlash = LIGHTNING[ 0 ], flash = 0;
	const parts = {};
	// The ground's materials (roads, sidewalks, land) and their own colours.
	let grounds = [], sheltered = false;
	const wanted = () => id === 'live' ? live : WEATHERS.find( w => w.id === id )?.answer ?? null;

	async function ask() {

		live = null;
		try {

			const [ lat, lon ] = where();
			const res = await fetch( `/api/weather?lat=${ lat.toFixed( 4 ) }&lon=${ lon.toFixed( 4 ) }`, { credentials: 'same-origin' } );
			const body = res.status === 200 ? await res.json() : null;
			live = body?.kind ? body : null;

		} catch { /* none to be had */ }

		if ( id === 'live' && ! live ) onNone?.();

	}

	function make() {

		if ( parts.rain ) return;
		parts.rain = streaks();
		// (Drops catch what light there is: faint streaks after dark, not white ones.)
		parts.rain.material.uniforms.day = { value: 1 };
		parts.rain.material.fragmentShader = parts.rain.material.fragmentShader.replace( '#include <common>', 'uniform float day;\n#include <common>' ).replace( /gl_FragColor = .*;/, 'gl_FragColor = vec4( vec3( 0.89, 0.92, 0.94 ) * mix( 0.45, 1.0, day ), 0.42 * mix( 0.5, 1.0, day ) * vFade );' );
		rainInLight( parts.rain.material );
		parts.snow = flakes();
		parts.splash = splashes();
		scene.add( parts.rain, parts.snow, parts.splash );

	}

	const keep = () => { noted = 0; note.write( id === 'live' ? 'clear' : id ); };

	function update( dt ) {

		time += dt;
		if ( ( noted += dt ) > 10 ) keep();
		const want = wanted();
		// One weather fades out before the next comes in.
		const same = want === drawn;
		const goal = same && want ? 1 : 0;
		shown += Math.sign( goal - shown ) * Math.min( Math.abs( goal - shown ), dt / EASE );
		if ( ! same && shown <= 0 ) {

			drawn = want;
			look = lookOf( drawn );
			road = roadOf( drawn );

		}

		const uniforms = sky.dome.material.uniforms;
		if ( ! look || shown <= 0 ) {

			if ( parts.rain ) parts.rain.visible = parts.snow.visible = parts.splash.visible = false;
			lights.sun.intensity = base.sun;
			lights.hemisphere.intensity = base.sky;
			scene.environmentIntensity = base.env;
			scene.fog.color.copy( fog.colour );
			scene.background?.isColor && scene.background.copy( fog.colour );
			scene.fog.near = fog.near;
			scene.fog.far = fog.far;
			uniforms.zenith.value.copy( base.zenith );
			uniforms.horizon.value.copy( base.horizon );
			uniforms.cover.value = 0;
			uniforms.sunShare.value = 1;
			uniforms.cloudLight.value.copy( base.cloud );
			uniforms.cloudDark.value.copy( base.shade );
			paint( 0, 0 );
			driver.wind = null;
			return;

		}

		make();
		// Lightning. (Only once the storm's all here: the reflections aren't drawn in a flash, and would fall behind a sky that's still changing.)
		const settled = same && shown === 1;
		if ( look.flash && settled ) {

			nextFlash -= dt;
			if ( nextFlash <= 0 ) {

				flash = 0.35;
				nextFlash = MathUtils.randFloat( ...LIGHTNING );

			}

		}

		flash = settled ? Math.max( 0, flash - dt ) : 0;
		const lit = flash > 0 ? 1 + 2.2 * Math.abs( Math.sin( flash * 40 ) ) : 1;
		const cover = look.clouds.cover * shown;
		// The sun itself goes behind the clouds (its shadows with it); the sky's own light holds up.
		lights.sun.intensity = base.sun * MathUtils.lerp( 1, look.light * ( 1 - 0.82 * look.clouds.cover ), shown );
		lights.hemisphere.intensity = base.sky * MathUtils.lerp( 1, look.light * ( 1 + 1.5 * look.clouds.cover ), shown ) * lit;
		scene.environmentIntensity = base.env * MathUtils.lerp( 1, look.light, shown );
		// The air: its colour at the horizon, and how far it's seen through.
		// (The looks' colours are a day's: dimmer as it gets dark.)
		_c.set( look.fog.colour ).multiplyScalar( base.dim );
		scene.fog.color.copy( fog.colour ).lerp( _c, shown );
		scene.background?.isColor && scene.background.copy( scene.fog.color );
		scene.fog.near = MathUtils.lerp( fog.near, Math.min( fog.near, look.fog.near ), shown );
		scene.fog.far = MathUtils.lerp( fog.far, Math.min( fog.far, look.fog.far ), shown );
		uniforms.horizon.value.copy( base.horizon ).lerp( _c, shown );
		uniforms.zenith.value.copy( base.zenith ).lerp( _c.set( look.sky[ 0 ] ).multiplyScalar( base.dim ), shown ).multiplyScalar( lit );
		uniforms.cover.value = cover;
		uniforms.sunShare.value = 1 - cover;
		uniforms.cloudLight.value.copy( base.cloud ).lerp( _c.set( look.clouds.light ).multiplyScalar( base.dim ), shown ).multiplyScalar( lit );
		uniforms.cloudDark.value.copy( base.shade ).lerp( _c.set( look.clouds.dark ).multiplyScalar( base.dim ), shown );
		// Rain and snow round the camera, slanted by the wind; rings on the road round the car.
		const centre = camera.getWorldPosition( _centre );
		const wind = windOf( drawn, time ) ?? { east: 0, north: 0 };
		// (None of it under a roof.)
		const share = sheltered ? 0 : shown * ( small ? 0.5 : 1 );
		for ( const kind of [ 'rain', 'snow' ] ) {

			const batch = parts[ kind ];
			const count = Math.round( ( look[ kind ] ?? 0 ) * share );
			batch.visible = count > 0;
			const u = batch.material.uniforms;
			u.time.value = time;
			u.centre.value.copy( centre );
			u.wind.value.set( - wind.east, wind.north );
			if ( kind === 'rain' ) batch.geometry.instanceCount = count, u.day.value = base.dim;
			else batch.geometry.setDrawRange( 0, count );

		}

		const rings = look.splash ? Math.round( 260 * Math.min( 1, look.rain / 4000 ) * share ) : 0;
		parts.splash.visible = rings > 0 && !! driver.entry?.pivot;
		parts.splash.geometry.instanceCount = rings;
		parts.splash.material.uniforms.time.value = time;
		if ( driver.entry?.pivot ) driver.entry.pivot.getWorldPosition( parts.splash.position ).y += 0.05;
		paint( road.wet * shown, road.white * shown );
		driver.wind = shown > 0.5 && ! sheltered ? windOf( drawn, time ) : null;

	}

	function settle() {

		drawn = wanted();
		look = lookOf( drawn );
		road = roadOf( drawn );
		shown = drawn ? 1 : 0;

	}

	// The ground: darker wet, whiter under snow.
	let painted = '';
	function paint( wet, white ) {

		const key = `${ wet.toFixed( 2 ) },${ white.toFixed( 2 ) },${ grounds.length },${ base.dim.toFixed( 2 ) }`;
		if ( key === painted ) return;
		painted = key;
		// (Open ground and roofs are covered by it: snow.js.)
		SNOWFALL.snowLaid.value = white;
		for ( const g of grounds ) {

			g.material.color.copy( g.colour ).multiplyScalar( 1 - 0.28 * wet * g.wets ).lerp( SNOW, g.snows ? 0 : white * 0.55 );
			g.material.emissive?.copy( SNOW ).multiplyScalar( g.snows ? 0 : white * 0.2 * base.dim );
			// (A wet street shines: it mirrors the sky, and at night the lamps, lighting.js's.)
			if ( g.rough !== undefined && g.wets === 1 ) g.material.roughness = MathUtils.lerp( g.rough, 0.32, wet );

		}

	}

	// (Already there as a place opens, when it carries on from the last.)
	if ( id !== 'clear' ) settle();
	return {
		update,
		// In a tunnel, or out of it.
		shelter( yes ) { sheltered = yes; },
		get sheltered() { return sheltered; },
		// The clear sky's numbers, for the time of day (daytime.js) to change.
		base,
		// Whether lightning's lighting the sky just now.
		get flashing() {

			return shown > 0 && flash > 0;

		},
		// How wet the streets are, 0 to 1.
		get wet() {

			return road.wet * shown;

		},
		// How much the air itself shows a light's beam: rain, snow and fog do, clear air doesn't. 0 to 1.
		get thick() {

			return look ? shown * ( { fog: 1, rain: 0.8, storm: 1, snow: 0.7 }[ drawn?.kind ] ?? 0 ) : 0;

		},
		// How white with snow, 0 to 1.
		get white() {

			return road.white * shown;

		},
		// The road as the tyres find it: null when dry.
		surface() {

			if ( sheltered || shown <= 0.05 || road.grip >= 0.99 ) return null;
			return { grip: MathUtils.lerp( 1, road.grip, shown ), oversteer: road.oversteer * shown };

		},
		// The city's ground meshes (their materials shared by its tiles).
		ground( meshes ) {

			const seen = new Set();
			grounds = [];
			for ( const mesh of meshes ) for ( const material of [ mesh.material ].flat() ) {

				if ( ! material?.color || seen.has( material ) ) continue;
				seen.add( material );
				grounds.push( { material, colour: material.color.clone(), rough: material.roughness, wets: mesh.name === 'land' ? 0.35 : 1, snows: material.userData.snows === true } );

			}

			painted = '';

		},
		pick( next ) {

			if ( ! WEATHERS.some( w => w.id === next ) ) return;
			id = next;
			keep();
			if ( id === 'live' ) ask();

		},
		next() {

			this.pick( WEATHERS[ ( WEATHERS.findIndex( w => w.id === id ) + 1 ) % WEATHERS.length ].id );
			return this.name;

		},
		// At once, without the fade (the pictures' and tests' way in).
		settle,
		get id() {

			return id;

		},
		get name() {

			return WEATHERS.find( w => w.id === id ).name;

		},
		get state() {

			return { id, shown, kind: drawn?.kind ?? null, grip: this.surface()?.grip ?? 1, rain: parts.rain?.visible ? parts.rain.geometry.instanceCount : 0, snow: parts.snow?.visible ? parts.snow.geometry.drawRange.count : 0, grounds: grounds.length };

		},
	};

}
