import { Color, MathUtils, Vector2, Vector3, Vector4 } from 'three';
import { beamUniforms } from './daylight.js';
import { CALM, WAVE_COUNT, extremeOf, foamOf, seaAt, seaWords, sheltered, shelterOf, surfaceAt, wavesOf } from './feeds-rules.js';
import { stormSeaOf } from './events-rules.js';
import { waterAtNow } from './sea.js';

// Live waves on the open sea (docs/world-drive.md, "Live planes and waves"): sea.js's surface, out
// where Google's tiles are only the sea bed, moves with the waves that are really there now, as
// NOAA's WaveWatch III wave model has them this hour (the Worker's GET /api/waves, live-feeds.js):
// their height, their period and the way they come from, the swell and the wind's waves apart. Each
// is a few Gerstner waves (feeds-rules.js's wavesOf), summed in the surface's shader, which lifts the
// water round the car (fading out by FADE m, where its rings are too far apart to draw them) and
// shades all of it to the horizon from the waves' slopes: the sky in it (more of it the flatter you
// look), the sun's glitter (the moon's at night), and foam on the crests in a fresh breeze. The
// vehicle rides them: rays at the surface (the Driver's, and anything else's) meet the water where the
// waves have it (surfaceAt, the same sum), not where the still sea would be. A sea calmer than a
// light chop (deep in a bay) has feeds-rules.js's CALM; with no answer (a lake, a feed that's down)
// the water's still.

// Short waves lift the water fully out to FADE[ 0 ] m from the car, none past FADE[ 1 ] (a long
// swell reaches farther: wvWaves). The car's raycast goes by FADE alone; it's always well inside it.
const FADE = [ 140, 360 ];
// A long swell's lift reaches out to this (m), where sea.js's rings are still 64 m apart.
const REACH = 1600;
// No waves: CALM's, each with no height.
const STILL = wavesOf( CALM ).map( w => ( { ...w, amp: 0 } ) );
const EXTREME_STORAGE = 'world-drive.extreme-waves';
// (Storage can be off: private windows, a full disk.)
function stored( key ) {

	try {

		return localStorage.getItem( key );

	} catch {

		return null;

	}

}
function store( key, value ) {

	try {

		localStorage.setItem( key, value );

	} catch {}

}
// Asked again this often (ms), and when the car is in another of the Worker's 1° cells.
const AGAIN = 10 * 60e3;
// After no answer, asked again this soon (ms).
const RETRY = 2 * 60e3;
// A new sea eases in over this long (s).
const EASE = 6;
// The water's own colour, deep (linear), by day.
const DEEP = new Color( 0x0b2a45 );
const SHALLOW = new Color( 0x1d6f7e );
const NIGHT_SKY = new Color( 0x05080f );

const uniforms = {
	wvTime: { value: 0 },
	// Each wave: its way (x, z), its wave number (rad/m), its angular frequency (rad/s); its amplitude
	// (m) and steepness.
	wvWay: { value: Array.from( { length: WAVE_COUNT }, () => new Vector4() ) },
	wvAmp: { value: Array.from( { length: WAVE_COUNT }, () => new Vector2() ) },
	// The car (scene x, z), the wind's ripples' way (x, z).
	wvCar: { value: new Vector4() },
	wvSun: { value: new Vector3( 0, 1, 0 ) },
	wvSunColour: { value: new Vector3( 1, 1, 1 ) },
	wvSky: { value: new Vector3( 0.6, 0.75, 0.9 ) },
	// x how much day (0..1), y the foam, z the sea's height (m), w the glitter's strength.
	wvLook: { value: new Vector4( 1, 0, 0, 1 ) },
	// How much of the sea is ice (seaice.js's concentration, 0..1).
	wvIce: { value: 0 },
};

const SUM = `
	uniform float wvTime;
	uniform vec4 wvWay[ ${ WAVE_COUNT } ];
	uniform vec2 wvAmp[ ${ WAVE_COUNT } ];
	uniform vec4 wvCar;
	// The waves at xz: (the water's sideways shift x, z; its height) and its slope (d/dx, d/dz). Seen
	// from \`far\` m, a wave shorter than a 20th to a 60th of that is left out of the slope (it would only
	// shimmer: a pixel there is wider than it).
	// \`lifted\` is how far xz is from the car (m), or a negative number for no fading: a wave lifts
	// the water out to two and a half of its lengths (FADE[ 0 ] to REACH m), so a long swell rolls
	// to the horizon while a short chop is only drawn where the rings are fine enough for it.
	void wvWaves( vec2 xz, float far, float lifted, out vec3 shift, out vec2 slope ) {
		shift = vec3( 0.0 );
		slope = vec2( 0.0 );
		for ( int i = 0; i < ${ WAVE_COUNT }; i ++ ) {
			vec4 w = wvWay[ i ];
			float phase = w.z * dot( w.xy, xz ) - w.w * wvTime;
			float s = sin( phase );
			float c = cos( phase );
			float seen = 1.0 - smoothstep( 20.0, 60.0, far * w.z / 6.2832 );
			float out1 = clamp( 2.5 * 6.2832 / w.z, ${ FADE[ 1 ].toFixed( 1 ) }, ${ REACH.toFixed( 1 ) } );
			float near = lifted < 0.0 ? 1.0 : 1.0 - smoothstep( max( ${ FADE[ 0 ].toFixed( 1 ) }, out1 * 0.4 ), out1, lifted );
			shift.xy += wvAmp[ i ].y * wvAmp[ i ].x * w.xy * c * near;
			shift.z += wvAmp[ i ].x * s * near;
			slope += wvAmp[ i ].x * w.z * c * w.xy * seen;
		}
	}`;

const VERTEX_DECLARE = `
	#include <common>
	varying vec3 wvWorld;
	varying float wvLift;
	${ SUM }`;
const VERTEX = `
	#include <begin_vertex>
	{
		vec3 shift;
		vec2 slope;
		wvWaves( transformed.xz, 0.0, distance( transformed.xz, wvCar.xy ), shift, slope );
		wvWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
		wvLift = shift.z;
		transformed += vec3( shift.x, shift.z, shift.y );
	}`;
const FRAGMENT_DECLARE = `
	#include <common>
	varying vec3 wvWorld;
	varying float wvLift;
	uniform vec3 wvSun;
	uniform vec3 wvSunColour;
	uniform vec3 wvSky;
	uniform vec4 wvLook;
	uniform float wvIce;
	uniform vec4 dnBeam;
	uniform vec3 dnAhead;
	float wvHash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
	float wvNoise( vec2 p ) {
		vec2 i = floor( p );
		vec2 f = fract( p );
		f = f * f * ( 3.0 - 2.0 * f );
		return mix( mix( wvHash( i ), wvHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( wvHash( i + vec2( 0.0, 1.0 ) ), wvHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
	}
	${ SUM }`;
// The headlights' reach (m: from, to), as daylight.js's BEAM.
const BEAM = [ 3, 70 ];
const FRAGMENT = `
	{
		vec3 shift;
		vec2 slope;
		float far = distance( wvWorld.xz, cameraPosition.xz );
		wvWaves( wvWorld.xz, far, -1.0, shift, slope );
		// Small ripples on top, along the wind's way, fading with distance (they'd shimmer far off).
		float fine = 1.0 - smoothstep( 25.0, 140.0, far );
		vec2 r = wvWorld.xz;
		float t = wvTime;
		slope += fine * 0.05 * ( vec2( cos( dot( r, vec2( 0.71, 0.70 ) ) * 1.7 - t * 4.1 ), cos( dot( r, vec2( -0.42, 0.91 ) ) * 2.3 - t * 4.7 ) ) + 0.6 * vec2( cos( dot( r, vec2( 0.95, -0.31 ) ) * 3.1 - t * 5.5 ), cos( dot( r, vec2( 0.2, 0.98 ) ) * 3.7 - t * 6.0 ) ) );
		vec3 n = normalize( vec3( - slope.x, 1.0, - slope.y ) );
		vec3 v = normalize( cameraPosition - wvWorld );
		float facing = max( dot( n, v ), 0.0 );
		float fresnel = 0.02 + 0.98 * pow( 1.0 - facing, 5.0 );
		float day = wvLook.x;
		// The water's body: deep blue, greener where light comes through a crest, dark at night.
		float crest = clamp( wvLift / max( 0.3, wvLook.z ), 0.0, 1.0 );
		vec3 body = mix( ${ vec( DEEP ) }, ${ vec( SHALLOW ) }, crest * 0.45 ) * ( 0.06 + 0.94 * day );
		// (The old mottled picture, faintly: the sea still seen to move when it's calm.)
		body *= 0.88 + 0.12 * clamp( diffuseColor.b / 0.2, 0.0, 2.0 );
		vec3 sky = wvSky;
		vec3 colour = mix( body, sky, fresnel );
		// The sun's glitter (the moon's at night: wvSun is where the scene's light comes from).
		vec3 bounce = reflect( - v, n );
		float glint = pow( max( dot( bounce, wvSun ), 0.0 ), 900.0 ) * 18.0 + pow( max( dot( bounce, wvSun ), 0.0 ), 60.0 ) * 0.25;
		colour += wvSunColour * glint * wvLook.w * smoothstep( -0.02, 0.08, wvSun.y );
		// Foam on the crests in a fresh breeze, broken up by the picture's mottling.
		float foam = wvLook.y * smoothstep( 0.55, 0.95, crest ) * smoothstep( 0.35, 0.8, wvNoise( wvWorld.xz * 0.35 + vec2( t * 0.3, 0.0 ) ) * 0.6 + crest * 0.4 );
		colour = mix( colour, vec3( 0.85, 0.9, 0.92 ) * ( 0.08 + 0.92 * day ), foam * 0.8 );
		// Sea ice (seaice.js's): floes of it, as much of the sea as the ice's concentration there,
		// snow on them, their edges dark, the open water between them black; all of it at full cover.
		float iceHere = 0.0;
		if ( wvIce > 0.001 ) {
			vec2 p = wvWorld.xz * 0.035;
			float floe = wvNoise( p ) * 0.6 + wvNoise( p * 2.7 + 13.1 ) * 0.3 + wvNoise( p * 9.0 ) * 0.1;
			// (The noise is about 0.2 to 0.8: scaled so the share of floes is the concentration.)
			float cut = mix( 0.18, 0.82, wvIce );
			iceHere = max( 1.0 - smoothstep( cut - 0.012, cut + 0.012, floe ), smoothstep( 0.9, 0.98, wvIce ) );
			float crack = smoothstep( 0.0, 0.03, abs( floe - cut ) ) * ( 1.0 - smoothstep( 0.9, 0.98, wvIce ) ) + smoothstep( 0.9, 0.98, wvIce ) * smoothstep( 0.0, 0.01, abs( wvNoise( p * 5.0 ) - 0.5 ) );
			vec3 snow = mix( vec3( 0.72, 0.8, 0.88 ), vec3( 0.93, 0.96, 1.0 ), wvNoise( wvWorld.xz * 0.5 ) * 0.7 + wvNoise( wvWorld.xz * 2.1 ) * 0.3 );
			snow *= mix( 0.6, 1.0, crack );
			float lit = 0.06 + 0.94 * day;
			colour = mix( colour * ( 1.0 - 0.5 * wvIce ), snow * lit, iceHere );
		}
		// The headlights at night (daylight.js's beam, as on the road): the water ahead lit, its
		// crests and foam brightest, and their glitter where the waves face back at the car.
		if ( dnBeam.w > 0.0 ) {
			vec3 d = wvWorld - dnBeam.xyz;
			float along = dot( d, dnAhead );
			float side = length( d - dnAhead * along );
			// A rounded pool of light ahead, widening as it goes, softest at its edges.
			float width = along * 0.3 + 1.5;
			vec2 q = vec2( ( along - ${ ( BEAM[ 1 ] * 0.3 ).toFixed( 1 ) } ) / ${ ( BEAM[ 1 ] * 0.42 ).toFixed( 1 ) }, side / width );
			float beam = 1.0 - smoothstep( 0.1, 1.0, length( q ) );
			beam *= smoothstep( ${ BEAM[ 0 ].toFixed( 1 ) }, ${ ( BEAM[ 0 ] + 4 ).toFixed( 1 ) }, along );
			beam *= 1.0 - smoothstep( 2.5, 6.0, abs( d.y ) );
			// (The light thins with distance.)
			beam *= 1.0 / ( 1.0 + along * along * 0.0012 );
			vec3 toLamp = normalize( dnBeam.xyz + vec3( 0.0, 0.6, 0.0 ) - wvWorld );
			// Water is dark and glassy: lamplight shows on it mostly as glitter off the ripples
			// turned back at the car, with only a faint glow in the water and on the foam.
			float facingLamp = max( dot( n, toLamp ), 0.0 );
			float glow = 0.05 + 0.6 * smoothstep( 0.05, 0.4, facingLamp );
			float shine = pow( max( dot( reflect( - toLamp, n ), v ), 0.0 ), 24.0 );
			float sparkle = smoothstep( 0.55, 0.9, wvNoise( wvWorld.xz * 2.3 + vec2( t * 0.7, - t * 0.5 ) ) );
			vec3 water = mix( ${ vec( DEEP ) }, ${ vec( SHALLOW ) }, 0.3 + crest * 0.5 );
			vec3 warm = vec3( 1.0, 0.93, 0.8 );
			colour += ( water * warm * glow * 0.35 + warm * ( shine * 1.6 + sparkle * shine * 3.0 + sparkle * 0.06 ) + warm * foam * 0.4 ) * beam * dnBeam.w * ( 1.0 - iceHere );
			colour += vec3( 1.0, 0.93, 0.8 ) * vec3( 0.75, 0.82, 0.9 ) * beam * dnBeam.w * iceHere * 0.6;
		}
		outgoingLight = colour;
	}
	#include <opaque_fragment>`;

function vec( colour ) {

	return `vec3( ${ colour.r.toFixed( 4 ) }, ${ colour.g.toFixed( 4 ) }, ${ colour.b.toFixed( 4 ) } )`;

}

// The sea's material (sea.js's MeshBasicMaterial) drawn with the waves (once).
export function patchSea( material ) {

	if ( material.userData.waves ) return;
	material.userData.waves = true;
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, uniforms, beamUniforms );
		shader.vertexShader = shader.vertexShader.replace( '#include <common>', VERTEX_DECLARE ).replace( '#include <begin_vertex>', VERTEX );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', FRAGMENT_DECLARE ).replace( '#include <opaque_fragment>', FRAGMENT );

	};
	material.needsUpdate = true;

}

const _sun = new Vector3();

// sea: sea.js's; lights ({ sun }): the scene's; daylight: daylight.js's (how much day, the sky); api:
// fetches the Worker's answer for ( lat, lon ), null for none (api.js); chip: its element (the sea's
// words while out on it), or null; extremeBox: the pause menu's "Extreme waves" switch, or null.
export function createWaves( { sea, lights, daylight, api, chip = null, extremeBox = null } ) {

	patchSea( sea.mesh.material );
	// The waves now, the ones being eased to, and how far that's gone.
	let shown = STILL.map( w => ( { ...w } ) );
	let from = shown.map( w => ( { ...w } ) );
	let to = shown;
	// The waves as they are under the sea ice there is (seaice.js's: it smothers them), as the
	// surface is drawn and ridden.
	let felt = shown;
	let ice = 0;
	let eased = 1;
	// (storm: events.js's stormHere round the car, or null, and stormKey what it was last used as.)
	let state = { sea: null, cell: null, at: 0, asking: false, words: '', storm: null, stormKey: '', stormSea: false };
	let time = 0;
	// Extreme waves: kept on this device, off till it's switched on.
	let extreme = stored( EXTREME_STORAGE ) === 'on';
	if ( extremeBox ) {

		extremeBox.checked = extreme;
		extremeBox.addEventListener( 'change', () => {

			extreme = extremeBox.checked;
			store( EXTREME_STORAGE, extreme ? 'on' : 'off' );
			use( state.sea );

		} );

	}

	// The rays at the surface meet the waves (the same sum as the shader's, at the time it draws).
	const flat = sea.mesh.raycast.bind( sea.mesh );
	sea.mesh.raycast = ( raycaster, intersects ) => {

		const first = intersects.length;
		// A ray going down starts as far back as the waves can rise over the still sea, so that one
		// from a trough under it (a vehicle down between big waves) still meets it; what it meets is
		// kept only from where the ray really starts, out to as far as it goes.
		const { ray } = raycaster;
		const rise = felt.reduce( ( sum, w ) => sum + w.amp, 0 ) + 0.5;
		const back = ray.direction.y < - 0.3 ? rise / - ray.direction.y : 0;
		const start = ray.origin.clone();
		const far = raycaster.far;
		if ( back > 0 ) {

			ray.origin.addScaledVector( ray.direction, - back );
			raycaster.far = far + back;

		}
		try {

			flat( raycaster, intersects );

		} finally {

			ray.origin.copy( start );
			raycaster.far = far;

		}
		const car = uniforms.wvCar.value;
		for ( let i = first; i < intersects.length; i ++ ) {

			const hit = intersects[ i ];
			const near = 1 - MathUtils.smoothstep( Math.hypot( hit.point.x - car.x, hit.point.z - car.y ), ...FADE );
			if ( near > 0 ) {

				const { y, sx, sz } = surfaceAt( felt, hit.point.x, hit.point.z, time );
				hit.point.y += y * near;
				if ( hit.face ) hit.face = { ...hit.face, normal: new Vector3( - sx * near, 1, - sz * near ).normalize() };

			}
			hit.distance = hit.point.distanceTo( start );
			// (Over where the ray starts, or past its end: not met.)
			if ( ( back > 0 && hit.point.y > start.y ) || hit.distance > far ) {

				intersects.splice( i, 1 );
				i --;

			}

		}

		// (Nearest first, as three.js keeps them: the waves may have moved one past another.)
		if ( intersects.length - first > 1 ) {

			const mine = intersects.splice( first ).sort( ( a, b ) => a.distance - b.distance );
			intersects.push( ...mine );

		}

	};

	function setWaves( waves ) {

		from = shown.map( w => ( { ...w } ) );
		to = waves;
		eased = 0;

	}

	function ask( lat, lon, lake ) {

		const cell = `${ Math.floor( lat ) },${ Math.floor( lon ) }`;
		if ( state.asking || ( cell === state.cell && performance.now() - state.at < AGAIN ) ) return;
		state.cell = cell;
		state.at = performance.now();
		// (A big lake's surface: no wave model there, still water.)
		if ( lake ) {

			use( null );
			return;

		}

		state.asking = true;
		// (No answer at all, a feed that's down for a while or a lookup that failed: the sea there was
		// (here, or in the cell next door) stays as it is, rather than going still under the car and
		// coming back on the next ask; asked again after RETRY.)
		const keep = () => {

			state.at = performance.now() - AGAIN + RETRY;
			if ( ! state.sea ) use( null );

		};
		api( lat, lon ).then( answer => {

			state.asking = false;
			if ( ! answer ) return keep();
			// (Out in the open sea as the model has it, or sheltered in a bay: shelterOf.)
			const found = seaAt( answer.points, lat, lon );
			use( found && sheltered( found, shelterOf( found, lat, lon, waterAtNow ) ) );

		}, () => {

			state.asking = false;
			keep();

		} );

	}

	function use( found ) {

		// (A sea calmer than CALM, deep in a bay: CALM's chop, which a breeze there raises anyway. With
		// no answer at all, a lake or a feed that's down, the water stays still, as it was before.)
		// Extreme waves: whatever the sea, extremeOf's.
		// Inside a real tropical storm (events.js's): the sea it raises (stormSeaOf), over the model's.
		// (stormSeaOf hands the sea back as it was on a storm's faint edge: no storm waves there.)
		const raised = ! extreme && state.storm ? stormSeaOf( found, state.storm ) : null;
		const stormy = raised && raised !== found ? raised : null;
		state.stormSea = !! stormy;
		const next = extreme ? extremeOf( found ) : stormy ?? ( found && found.height >= CALM.height ? found : CALM );
		const moving = extreme || !! found || !! stormy;
		state.sea = found;
		state.words = extreme ? `🌊 Extreme waves${ found ? ` · real ${ seaWords( found ).slice( 3 ) }` : '' }` : stormy ? `🌊 Storm waves: ${ seaWords( stormy ).slice( 3 ) }` : found ? seaWords( found ) : '';
		uniforms.wvLook.value.y = moving ? foamOf( next ) : 0;
		uniforms.wvLook.value.z = moving ? next.height : 0;
		setWaves( moving ? wavesOf( next ) : STILL );

	}

	return {

		// Every frame on the Earth. dt (s); car: { lat, lon, x, z } (the vehicle, while driving; else
		// null); sky: the sky's colour now (null at night); storm: events.js's stormHere round the car,
		// or null (its sea taken again as its strength there changes by a tenth).
		update( dt, { car, sky, storm = null, ice: cover = 0 } ) {

			time += dt;
			// (Eased: ice comes and goes over a few seconds as a floe's edge is crossed.)
			ice += MathUtils.clamp( ( car ? cover : 0 ) - ice, - dt / 3, dt / 3 );
			const here = car ? storm : null;
			const key = here ? `${ here.storm[ 0 ] }:${ Math.round( here.strength * 10 ) }:${ Math.round( here.from / 15 ) }` : '';
			if ( key !== state.stormKey ) {

				state.stormKey = key;
				state.storm = here;
				use( state.sea );

			}

			uniforms.wvTime.value = time;
			if ( car ) uniforms.wvCar.value.set( car.x, car.z, 0, 0 );
			if ( eased < 1 ) {

				eased = Math.min( 1, eased + dt / EASE );
				const e = MathUtils.smoothstep( eased, 0, 1 );
				// Each wave's height eased; its length, speed and way taken at once halfway (a wave
				// half as high as it was, then the new one growing: no jump in the water).
				shown = to.map( ( w, i ) => {

					const old = from[ i ] ?? { ...w, amp: 0 };
					const which = e < 0.5 ? old : w;
					return { ...which, amp: e < 0.5 ? old.amp * ( 1 - e * 2 ) : w.amp * ( e * 2 - 1 ) };

				} );

			}

			// (Pack ice all but stills the sea: a wave's height falls with the open water left.)
			const damp = ( 1 - ice ) ** 2;
			felt = damp < 1 ? shown.map( w => ( { ...w, amp: w.amp * damp } ) ) : shown;
			uniforms.wvIce.value = ice;
			felt.forEach( ( w, i ) => {

				uniforms.wvWay.value[ i ].set( w.x, w.z, 2 * Math.PI / w.length, w.speed );
				uniforms.wvAmp.value[ i ].set( w.amp, w.q );

			} );
			const { day, on } = daylight.sun;
			uniforms.wvLook.value.x = on ? day : 1;
			_sun.copy( lights.sun.position ).normalize();
			uniforms.wvSun.value.copy( _sun );
			uniforms.wvSunColour.value.set( lights.sun.color.r, lights.sun.color.g, lights.sun.color.b ).multiplyScalar( lights.sun.intensity * 0.5 );
			// (At night the moon's glitter is dimmer.)
			uniforms.wvLook.value.w = on ? MathUtils.lerp( 0.35, 1, day ) : 1;
			const tint = sky ?? NIGHT_SKY;
			uniforms.wvSky.value.set( tint.r, tint.g, tint.b ).multiplyScalar( 0.85 );

			if ( car && sea.shown ) ask( car.lat, car.lon, sea.lake );
			if ( chip ) {

				const words = car && sea.shown ? state.words : '';
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

		},

		// Whether a storm's sea is up (events.js's storm round the car).
		get stormy() {

			return state.stormSea && ! extreme;

		},
		// Whether Extreme waves is on.
		get extreme() {

			return extreme;

		},
		// The sea now (seaAt's; null for a calm sea with no answer) and the waves (wavesOf's).
		get sea() {

			return state.sea;

		},
		get waves() {

			return felt;

		},
		// Whether the waves have eased all the way onto the last answer's (for tests).
		get settled() {

			return eased >= 1;

		},
		// Where the water's surface is over ( x, z ) in the scene now (m over the still sea), for tests.
		heightAt( x, z ) {

			return surfaceAt( felt, x, z, time ).y;

		},

	};

}
